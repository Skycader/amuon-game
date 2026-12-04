// Анимация: вихрь при удержании ПКМ. Раскручивается постепенно:
// сначала облако лишь слегка дрожит и расширяется, затем закручивается
// в спиральные рукава. При отпускании вихрь быстро гаснет, а частицы
// вылетают импульсом (см. attack.js).

let vortexRamp = 0; // 0..1 линейный прогресс раскрутки
let vortexBlend = 0; // сглаженный вес вихря
let vortexAngle = 0; // общий угол вращения
let vortexSpinNow = 0; // текущая угловая скорость

let vortexDir = 1; // сглаженное направление вращения -1..1
let vortexDirWant = 1;
let sprintRamp = 0; // 0..1 прогресс вихря при Shift
let sprintVortexBlend = 0; // сглаженный вес спринт-вихря

function updateVortex(dt, active, sprintActive) {
  const v = SETTINGS.vortex;
  // Shift: тот же вихрь, но вокруг героя и без удара
  sprintRamp = sprintActive
    ? Math.min(1, sprintRamp + dt / v.rampTime)
    : Math.max(0, sprintRamp - dt * v.sprintDecayRate);
  sprintVortexBlend = smootherstep(sprintRamp);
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
  // направление вращения: на спринте — туда, куда бежит игрок
  // (вправо — по часовой, влево — против); иначе по часовой
  if (sprintActive && !active) {
    const inp = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (inp !== 0) vortexDirWant = inp;
    else if (Math.abs(player.vx) > 20) vortexDirWant = Math.sign(player.vx);
  } else {
    vortexDirWant = 1;
  }
  // плавный разворот через ноль — вращение тормозит и раскручивается обратно
  vortexDir += (vortexDirWant - vortexDir) * (1 - Math.exp(-9 * dt));
  const targetSpin =
    v.spinMax *
    Math.sqrt(Math.max(vortexBlend, sprintVortexBlend)) *
    vortexDir;
  vortexSpinNow += (targetSpin - vortexSpinNow) * (1 - Math.exp(-6 * dt));
  vortexAngle += vortexSpinNow * dt;
  return vortexBlend;
}

// вес сжатия 0..1 для частицы: у каждой свой порог, поэтому сжимаются
// хаотично, волнами (часть -> вторая -> третья), а не все разом
function denseWeight(p, blend) {
  const s = SETTINGS;
  if (p.denseTh === undefined) {
    // равномерно случайный порог: без «ступеней», все успевают к концу
    p.denseTh = Math.random() * (1 - s.denseWaveRamp);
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
  const ang =
    p.angle + vortexAngle - (1 - depth) * v.twist * vb * Math.sign(vortexDir || 1);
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
