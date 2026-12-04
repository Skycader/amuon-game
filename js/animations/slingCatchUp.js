// Анимация: погоня — частицы, оставленные на земле после прыжка,
// через ~1.5 с плавно догоняют героя (в том числе в воздухе)
// и собираются в обычное облако.

// возвращает true, если частица только что перешла из ground в погоню
function slingGroundTick(p, dt) {
  p.groundT += dt;
  // герой падает быстро — не ждём таймер, рой стартует волной,
  // чтобы разогнаться и подставиться под ноги до удара
  if (
    !p.fallTriggered &&
    !player.onGround &&
    player.vy > SETTINGS.freefall.minFallSpeed
  ) {
    p.fallTriggered = true;
    p.holdFor = Math.min(
      p.holdFor,
      p.groundT + Math.random() * SETTINGS.slingHoldJitter,
    );
  }
  if (p.groundT < p.holdFor) return false;
  p.mode = "follow";
  p.catching = true;
  p.catchT = 0;
  return true;
}

// усиление пружины/демпфирования и скорость цели; ramp 0..1 плавно
function slingCatchParams(p, dt, out) {
  p.catchT += dt;
  const u = Math.min(1, p.catchT / Math.max(0.05, SETTINGS.slingCatchRamp));
  const ramp = smootherstep(u);
  out.stiffMult = 1 + (SETTINGS.slingCatchStiffMult - 1) * ramp;
  out.dampMult = 1 + (SETTINGS.slingCatchDampMult - 1) * ramp;
  // демпфируем скорость относительно героя — иначе частицы отстают
  out.refK = ramp;
  out.refVx = player.vx * ramp;
  out.refVy = player.vy * ramp;
  // догнали и облако сомкнулось — обычное поведение
  if (u >= 1 && p.catchT > SETTINGS.slingCatchRamp * 2.2) p.catching = false;
}
