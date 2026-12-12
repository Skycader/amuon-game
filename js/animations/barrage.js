// Анимация: «шквал ударов» при зажатой ЛКМ. Часть роя собирается в плотные
// сгустки-«кулаки» (не буквальные — просто комки частиц со смазанным следом),
// которые по очереди с огромной частотой выстреливают в сторону курсора и
// возвращаются — герой мутузит воздух (ora-ora). Остальной рой остаётся облаком.

let barrageRamp = 0; // 0..1 линейный прогресс
let barrageBlend = 0; // сглаженный вес режима
const barrageDir = { x: 1, y: 0 };
const barrageFists = [];

function barrageInitFists() {
  const B = SETTINGS.barrage;
  barrageFists.length = 0;
  for (let k = 0; k < B.fists; k++) {
    barrageFists.push({
      freq: B.freqMin + Math.random() * (B.freqMax - B.freqMin),
      ph: Math.random(),
      u: 0,
      // полоса: кулаки веером «по ширине», чередуясь как левая/правая рука
      lane: B.fists > 1 ? (k / (B.fists - 1)) * 2 - 1 : 0,
      ang: (Math.random() - 0.5) * B.fan,
      reach: B.rest,
      tipX: 0,
      tipY: 0,
      px: 0,
      py: 0,
      hit: false,
      primed: false,
    });
  }
}

function updateBarrage(dt, active, bodyX, bodyY) {
  const B = SETTINGS.barrage;
  barrageRamp = active
    ? Math.min(1, barrageRamp + dt / B.rampTime)
    : Math.max(0, barrageRamp - dt / B.outTime);
  barrageBlend = smootherstep(barrageRamp);
  if (barrageBlend <= 0.001) return;
  if (!barrageFists.length) barrageInitFists();

  // направление — к курсору, слегка сглажено
  const dx = pointer.screenX + camera.x - bodyX;
  const dy = pointer.screenY + camera.y - bodyY;
  const d = Math.hypot(dx, dy);
  if (d > 8) {
    const k = 1 - Math.exp(-18 * dt);
    barrageDir.x += (dx / d - barrageDir.x) * k;
    barrageDir.y += (dy / d - barrageDir.y) * k;
    const n = Math.hypot(barrageDir.x, barrageDir.y) || 1;
    barrageDir.x /= n;
    barrageDir.y /= n;
  }
  const perpX = -barrageDir.y;
  const perpY = barrageDir.x;

  for (let k = 0; k < barrageFists.length; k++) {
    const f = barrageFists[k];
    const prevU = f.u;
    f.ph += f.freq * dt * barrageBlend;
    f.u = f.ph - Math.floor(f.ph);
    const e = B.extFrac;
    let r;
    if (f.u < e) {
      const s = f.u / e;
      r = 1 - (1 - s) * (1 - s) * (1 - s); // резкий выброс
    } else {
      const s = (f.u - e) / (1 - e);
      r = 1 - s * s * (3 - 2 * s); // возврат плавнее
    }
    f.reach = B.rest + B.reach * r;
    const c = Math.cos(f.ang);
    const sn = Math.sin(f.ang);
    const dirX = barrageDir.x * c - barrageDir.y * sn;
    const dirY = barrageDir.x * sn + barrageDir.y * c;
    const side = f.lane * B.lane;
    f.tipX = bodyX + dirX * f.reach + perpX * side;
    f.tipY = bodyY + dirY * f.reach + perpY * side;
    // прямой удар по предметам: один раз за выброс, по пути кончика за кадр
    if (!f.primed) {
      f.px = f.tipX;
      f.py = f.tipY;
      f.primed = true;
    }
    if (f.u >= e) f.hit = false;
    else if (!f.hit && barrageBlend > 0.5 && barrageStrike(f, dirX, dirY)) {
      f.hit = true;
    }
    f.px = f.tipX;
    f.py = f.tipY;
    // в верхней точке удара — короткая вспышка искр
    if (prevU < e && f.u >= e && barrageBlend > 0.5) sfx.punch();
    if (prevU < e && f.u >= e && Math.random() < B.sparkChance) {
      const th = Math.atan2(dirY, dirX) + (Math.random() - 0.5) * 1.2;
      const sp = 180 + Math.random() * 380;
      const life = 0.15 + Math.random() * 0.2;
      junk.push({
        kind: "spark",
        x: f.tipX,
        y: f.tipY,
        vx: Math.cos(th) * sp,
        vy: Math.sin(th) * sp,
        rot: 0,
        spin: 0,
        r: 0.9 + Math.random() * 1.2,
        rb: 1.2,
        color: brPick(DRONE_SPARKS),
        life,
        fade: life,
        grounded: false,
        culled: false,
      });
    }
  }
}

// цель частицы-«кулака»; false — частица остаётся в облаке
function barrageTarget(p, out) {
  const B = SETTINGS.barrage;
  p.fistOn = false;
  if (barrageBlend <= 0.001 || !barrageFists.length) return false;
  if (p.fistId === undefined) {
    p.fistIn = Math.random() < B.fraction;
    p.fistId = Math.floor(Math.random() * B.fists);
    const a = Math.random() * Math.PI * 2;
    const rr = Math.sqrt(Math.random()) * B.clump;
    p.fistDx = Math.cos(a) * rr;
    p.fistDy = Math.sin(a) * rr;
  }
  if (!p.fistIn) return false;
  const f = barrageFists[p.fistId % barrageFists.length];
  // комок слегка вытягивается вдоль удара — быстрый «смазанный» кулак
  const w = barrageBlend;
  const x = f.tipX + p.fistDx;
  const y = f.tipY + p.fistDy;
  out.x += (x - out.x) * w;
  out.y += (y - out.y) * w;
  out.stiff += (SETTINGS.stiffness * B.stiffMult - out.stiff) * w;
  p.fistOn = true;
  return true;
}
