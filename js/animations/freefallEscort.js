// Анимация: сопровождение в свободном падении / полёте.
// Рой разгоняется вместе с героем, не отстаёт и подныривает под ноги,
// чтобы принять удар при приземлении.

let freefallBlend = 0; // 0..1, плавно

function updateFreefall(dt, underChute, charging) {
  const f = SETTINGS.freefall;
  const falling =
    !player.onGround && !underChute && !charging && player.vy > f.minFallSpeed;
  const want = falling
    ? Math.min(
        1,
        (player.vy - f.minFallSpeed) /
          Math.max(1, f.fullFallSpeed - f.minFallSpeed),
      )
    : 0;
  // быстро вверх, медленнее вниз — без рывков
  const rate = want > freefallBlend ? f.blendRate : f.blendRate * 0.5;
  freefallBlend += (want - freefallBlend) * (1 - Math.exp(-rate * dt));
  return freefallBlend;
}

// сдвиг цели под ноги: чем быстрее падение, тем ниже подушка
function freefallTargetShift() {
  const f = SETTINGS.freefall;
  return Math.min(f.cushionMax, player.vy * f.cushionShift) * freefallBlend;
}

// усиление пружины и относительное демпфирование
function freefallParams(out) {
  const f = SETTINGS.freefall;
  const k = freefallBlend;
  out.stiffMult = 1 + (f.stiffMult - 1) * k;
  out.dampMult = 1 + (f.dampMult - 1) * k;
  out.refK = k;
}

// страховка: частица не может отстать дальше maxLag (плавная подтяжка)
function freefallLagClamp(p, dt, tx, ty) {
  const f = SETTINGS.freefall;
  if (freefallBlend < 0.05) return;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const lim = f.maxLag;
  if (d <= lim) return;
  const excess = d - lim;
  const k = Math.min(1, f.lagPull * freefallBlend * dt);
  p.x += (dx / d) * excess * k;
  p.y += (dy / d) * excess * k;
}
