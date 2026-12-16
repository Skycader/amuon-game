// ---- омут: водный слой под картой (виден только после нырка) ----
// Два слоя одного мира: верхний (город) и нижний (вода ниже линии pond.top).
const pond = {
  on: false, // герой в воде
  top: 0, // мировой Y глади
  t: 0,
  px: 0, // X центра проёма в земле
  open: 0, // 0..1 раскрытие проёма (гладь только в месте нырка)
  full: 0, // 0..1 толща воды на всю ширину под нормальной поверхностью
  swamp: false, // медленное затягивание (нырок с земли без падения)
  sinkT: 0, // сек затягивания
  baseY: 0, // Y героя в начале затягивания
  puddles: [], // лужи, остающиеся на месте нырка
  sub: false, // герой уже погрузился целиком
  reveal: 0, // 0..1 видимость водного слоя
  ang: Math.PI / 2, // угол тела пловца
  stroke: 0, // фаза гребка
  climbT: 0, // анимация выхода (сек, убывает)
  cool: 0,
  drops: [],
  ripples: [],
  bubbles: [],
};

// ---- разгон на Shift ----
let boostRamp = 0; // 0..1, нарастает при удержании Shift

function boostMaxPx() {
  return (SETTINGS.boost.maxKmh / 3.6) * CITY_PX_PER_M;
}

// 0..1: насколько далеко курсор от героя
function boostDistK() {
  const m = cursorWorld();
  const d = Math.hypot(
    m.x - (player.x + player.w / 2),
    m.y - (player.y + player.h / 2),
  );
  return Math.min(1, d / SETTINGS.boost.farDist);
}

// потолок скорости со Shift: от базового спринта до maxKmh
function boostedSpeed(base) {
  return base + (boostMaxPx() - base) * boostRamp * boostDistK();
}

function updateBoostRamp(dt) {
  const B = SETTINGS.boost;
  const active =
    keys.sprint &&
    (pond.on || (player.onGround && (keys.left || keys.right)));
  const step = dt / (active ? B.rampIn : B.rampOut);
  boostRamp = active ? Math.min(1, boostRamp + step) : Math.max(0, boostRamp - step);
}

function addRipple(x, max, delay) {
  if (pond.ripples.length > 40) return;
  pond.ripples.push({ x, max, t: -(delay || 0), life: 0.9 + max / 160 });
}

function addBubble(x, y, r) {
  if (pond.bubbles.length > 260) return;
  pond.bubbles.push({
    x,
    y,
    r,
    vy: -(50 + Math.random() * 70),
    ph: Math.random() * 6.28,
  });
}

// брызги: чем быстрее удар, тем больше и выше; scale — множитель (выход = меньше)
function spawnSplash(x, y, impact, scale) {
  const P = SETTINGS.pond;
  const v = Math.min(3400, Math.max(0, impact));
  let n = Math.round((P.dropsBase + v * P.dropsPerImpact) * scale);
  n = Math.min(n, P.dropsMax - pond.drops.length);
  for (let i = 0; i < n; i++) {
    const jet = Math.random() < 0.3; // центральная струя
    const ang = jet
      ? -Math.PI / 2 + (Math.random() - 0.5) * 0.45
      : -Math.PI / 2 + (Math.random() - 0.5) * 2.3;
    const r = Math.random();
    const sp = jet
      ? (120 + r * (200 + v * 0.5)) * Math.sqrt(scale)
      : (60 + r * r * (260 + v * 0.3)) * Math.sqrt(scale);
    pond.drops.push({
      x: x + (Math.random() - 0.5) * 36,
      y: y - Math.random() * 4,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      s: 0.8 + Math.random() * 2.2,
      life: 3,
    });
  }
  // расходящиеся круги по глади
  const k = Math.min(1, 0.25 + v / 2000) * scale;
  for (let i = 0; i < 4; i++) addRipple(x, (60 + i * 36) * (0.5 + k), i * 0.11);
  // пузыри вслед за уходящим под воду героем
  const nb = Math.round(n / 3);
  for (let i = 0; i < nb; i++) {
    addBubble(
      x + (Math.random() - 0.5) * 40,
      y + 6 + Math.random() * 70,
      1 + Math.random() * 3,
    );
  }
}

// нырнуть: surfY — мировой Y поверхности под ногами, impact — скорость падения
function diveIntoWater(surfY, impact, swamp) {
  const P = SETTINGS.pond;
  if (pond.on || pond.cool > 0) return false;
  pond.on = true;
  pond.top = surfY;
  pond.t = 0;
  pond.sub = false;
  pond.ang = Math.PI / 2;
  pond.climbT = 0;
  const x = player.x + player.w / 2;
  pond.px = x;
  // лужа остаётся на месте нырка
  pond.puddles.push({ x, y: surfY, t: 0 });
  if (pond.puddles.length > 6) pond.puddles.shift();
  pond.swamp = !!swamp;
  pond.sinkT = 0;
  pond.baseY = player.y;
  if (swamp) {
    // с земли: герой медленно уходит в трясину, без брызг и звука
    player.vy = 0;
    player.onGround = false;
    wasAirborne = false;
    jumpCharge = 0;
    chuteOpen = 0;
    chuteTimer = 0;
    landFx.phase = "idle";
    landFx.t = 0;
    landFx.impact = 0;
    recallSwarm();
    return true;
  }
  player.vy = Math.min(
    P.maxEntry,
    Math.max(P.minEntry, Math.max(0, impact) * P.entryKeep),
  );
  player.vx *= 0.5;
  player.onGround = false;
  wasAirborne = false;
  jumpCharge = 0;
  chuteOpen = 0;
  chuteTimer = 0;
  landFx.phase = "idle";
  landFx.t = 0;
  landFx.impact = 0;
  recallSwarm();
  spawnSplash(x, surfY, impact, 1);
  sfx.splash(Math.min(1, 0.2 + impact / 2200));
  return true;
}

// вынырнуть: герой вылезает на «берег» (с анимацией)
function exitPond() {
  const P = SETTINGS.pond;
  const x = player.x + player.w / 2;
  pond.on = false;
  pond.px = x;
  pond.cool = P.exitCool;
  pond.climbT = P.climbTime;
  player.y = pond.top - player.h;
  const B = SETTINGS.boost;
  const spd = Math.hypot(player.vx, player.vy);
  // скорость при выходе НЕ меняется рывком: вектор сохраняется как есть.
  // Только на малой скорости добавляется лёгкий подскок (плавно убывает до 0)
  const hop = P.exitVy * (1 - Math.min(1, spd / B.breachMin));
  if (player.vy > hop) player.vy = Math.max(hop, player.vy - Math.min(player.vy - hop, 120));
  const impact = Math.max(600, Math.min(3400, spd * 2));
  const scale = Math.min(1, 0.45 + spd / 1200);
  player.onGround = false;
  wasAirborne = true;
  jumpCharge = 0;
  spawnSplash(x, pond.top, impact, scale);
  sfx.splash(Math.min(1, 0.3 + impact / 3400));
}

function updatePond(dt) {
  const P = SETTINGS.pond;
  updateBoostRamp(dt);
  const want = pond.on ? 1 : 0;
  const rate = want ? (pond.swamp ? 1.6 : P.revealIn) : P.revealOut;
  pond.reveal += (want - pond.reveal) * (1 - Math.exp(-rate * dt));
  if (!want && pond.reveal < 0.004) pond.reveal = 0;
  // проём открыт, пока герой входит/выходит; под водой земля «зарастает»
  const openWant = (pond.on && !pond.sub) || pond.climbT > 0 || (!pond.on && pond.cool > 0) ? 1 : 0;
  pond.open += (openWant - pond.open) * (1 - Math.exp(-(openWant ? (pond.swamp ? 1.8 : 14) : 5) * dt));
  for (let i = pond.puddles.length - 1; i >= 0; i--) {
    pond.puddles[i].t += dt;
    if (pond.puddles[i].t >= P.puddleLife) pond.puddles.splice(i, 1);
  }
  if (!openWant && pond.open < 0.004) pond.open = 0;
  // герой под водой: поверхность снова нормальная, вода — толща под ней
  const fullWant = pond.on && pond.sub ? 1 : 0;
  pond.full += (fullWant - pond.full) * (1 - Math.exp(-(fullWant ? 4 : 6) * dt));
  if (!fullWant && pond.full < 0.004) pond.full = 0;
  if (pond.cool > 0) pond.cool -= dt;
  if (pond.climbT > 0) pond.climbT = Math.max(0, pond.climbT - dt);

  const drops = pond.drops;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.vy += P.dropGravity * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.life -= dt;
    const hit = d.vy > 0 && d.y >= pond.top;
    if (hit || d.life <= 0) {
      if (hit && d.s > 2.4 && Math.random() < 0.15) addRipple(d.x, 14 + d.s * 5, 0);
      drops[i] = drops[drops.length - 1];
      drops.pop();
    }
  }

  const rip = pond.ripples;
  for (let i = rip.length - 1; i >= 0; i--) {
    rip[i].t += dt;
    if (rip[i].t >= rip[i].life) {
      rip[i] = rip[rip.length - 1];
      rip.pop();
    }
  }

  const bub = pond.bubbles;
  for (let i = bub.length - 1; i >= 0; i--) {
    const b = bub[i];
    b.ph += dt * 4;
    b.y += b.vy * dt;
    b.x += Math.sin(b.ph) * 14 * dt;
    if (b.y <= pond.top) {
      bub[i] = bub[bub.length - 1];
      bub.pop();
    }
  }
}
