// Анимация: вихрь при удержании ПКМ. Раскручивается постепенно:
// сначала облако лишь слегка дрожит и расширяется, затем закручивается
// в спиральные рукава. При отпускании вихрь быстро гаснет, а частицы
// вылетают импульсом (см. attack.js).

let vortexRamp = 0; // 0..1 линейный прогресс раскрутки
let vortexBlend = 0; // сглаженный вес вихря
let vortexAngle = 0; // общий угол вращения
let vortexSpinNow = 0; // текущая угловая скорость

function updateVortex(dt, active) {
  const v = SETTINGS.vortex;
  if (active) {
    vortexRamp = Math.min(1, vortexRamp + dt / v.rampTime);
  } else {
    // отпустили рано — спокойно расходимся; после удара — быстро
    const calm = pointer.aimHold < v.minHold;
    vortexRamp = Math.max(
      0,
      vortexRamp - dt * (calm ? v.calmDecayRate : v.decayRate),
    );
  }
  vortexBlend = smootherstep(vortexRamp);
  // вращение нарастает вместе с формой, чуть отставая — «раскручивается»
  const targetSpin = v.spinMax * Math.sqrt(vortexBlend);
  vortexSpinNow += (targetSpin - vortexSpinNow) * (1 - Math.exp(-6 * dt));
  vortexAngle += vortexSpinNow * dt;
  return vortexBlend;
}

// вес сжатия 0..1 для частицы: у каждой свой порог, поэтому сжимаются
// хаотично, волнами (часть -> вторая -> третья), а не все разом
function denseWeight(p, blend) {
  const s = SETTINGS;
  if (p.denseTh === undefined) {
    const wave = Math.floor(Math.random() * s.denseWaves);
    const slot = s.denseWaveSpan / s.denseWaves;
    p.denseTh = wave * slot + Math.random() * slot * 0.9;
  }
  const u = (blend - p.denseTh) / s.denseWaveRamp;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return smootherstep(u);
}

// подмешивает вихревую цель к текущей (idle) цели out
function vortexTarget(p, sw, vb, out) {
  const v = SETTINGS.vortex;
  const depth = Math.min(1, p.radiusFrac);
  // радиус не меняется: тот же, что у обычного облака
  const rr = sw.r * p.radiusFrac;
  // спираль: внутренние чуть опережают внешних
  const ang = p.angle + vortexAngle - (1 - depth) * v.twist * vb;
  const vx = sw.leadX + Math.cos(ang) * rr + p.jitterX;
  const vy = sw.leadY + Math.sin(ang) * rr + p.jitterY;
  out.x += (vx - out.x) * vb;
  out.y += (vy - out.y) * vb;
  const vs = SETTINGS.stiffness * v.stiffMult;
  out.stiff += (vs - out.stiff) * vb;
}

// держит частицу на её исходном радиусе: гасит центробежный разлёт
function vortexRadialHold(p, dt, sw, vb) {
  const dx = p.x - sw.leadX;
  const dy = p.y - sw.leadY;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  const dk = 1 - (1 - SETTINGS.denseRadiusFactor) * (p.denseW || 0);
  const want = (sw.r * p.radiusFrac + Math.hypot(p.jitterX, p.jitterY) * 0.5) * dk;
  const k = Math.min(1, 14 * dt) * vb;
  const nx = dx / d;
  const ny = dy / d;
  const corr = (want - d) * k;
  p.x += nx * corr;
  p.y += ny * corr;
  // убираем радиальную составляющую скорости
  const vr = p.vx * nx + p.vy * ny;
  p.vx -= nx * vr * k;
  p.vy -= ny * vr * k;
}
