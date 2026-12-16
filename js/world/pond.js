// ---- омут: водный слой под картой (виден только после нырка) ----
// Два слоя одного мира: верхний (город) и нижний (вода ниже линии pond.top).
const pond = {
  on: false, // герой в воде
  top: 0, // мировой Y глади
  t: 0,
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
function diveIntoWater(surfY, impact) {
  const P = SETTINGS.pond;
  if (pond.on || pond.cool > 0) return false;
  pond.on = true;
  pond.top = surfY;
  pond.t = 0;
  pond.sub = false;
  pond.ang = Math.PI / 2;
  pond.climbT = 0;
  const x = player.x + player.w / 2;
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
  pond.cool = P.exitCool;
  pond.climbT = P.climbTime;
  player.y = pond.top - player.h;
  player.vy = P.exitVy;
  player.vx *= 0.4;
  player.onGround = false;
  wasAirborne = true;
  jumpCharge = 0;
  spawnSplash(x, pond.top, 600, 0.45);
  sfx.splash(0.3);
}

function updatePond(dt) {
  const P = SETTINGS.pond;
  const want = pond.on ? 1 : 0;
  const rate = want ? P.revealIn : P.revealOut;
  pond.reveal += (want - pond.reveal) * (1 - Math.exp(-rate * dt));
  if (!want && pond.reveal < 0.004) pond.reveal = 0;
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
