// Анимация: рогатка — при прыжке часть роя остаётся на земле,
// остальные уходят вслед за героем.
// cling (~10%) всегда с героем вплотную.
function splitSwarmOnJump(charge, jx, jy) {
  const stayFrac = SETTINGS.slingStayAtFullCharge * charge;
  const n = particles.length;
  const feet = feetPos();
  const groundR = SETTINGS.idleRadius * SETTINGS.chargeRadiusMin * 1.4;

  const stayPool = [];
  for (let i = 0; i < n; i++) {
    const p = particles[i];
    p.mode = "follow";
    p.catching = false;
    // cling никогда не оставляем на земле
    if (p.role !== "cling") stayPool.push(i);
  }

  let stayCount = Math.min(stayPool.length, Math.round(n * stayFrac));
  for (let i = 0; i < stayCount; i++) {
    const j = i + Math.floor(Math.random() * (stayPool.length - i));
    const tmp = stayPool[i];
    stayPool[i] = stayPool[j];
    stayPool[j] = tmp;
  }

  for (let i = 0; i < stayCount; i++) {
    const p = particles[stayPool[i]];
    p.mode = "ground";
    p.groundT = 0;
    p.holdFor =
      SETTINGS.slingGroundHold + Math.random() * SETTINGS.slingHoldJitter;
    p.catching = false;
    p.fallTriggered = false;
    p.catchT = 0;
    const a = p.angle;
    p.homeX = feet.x + Math.cos(a) * groundR * p.radiusFrac + p.jitterX;
    p.homeY = feet.y + Math.sin(a) * groundR * p.radiusFrac * 0.55 + p.jitterY;
    const kick = 90 + Math.random() * 140;
    p.vx -= jx * kick;
    p.vy -= jy * kick;
  }

  for (let i = 0; i < n; i++) {
    const p = particles[i];
    if (p.mode !== "follow") continue;
    const boost =
      p.role === "cling"
        ? 40 + Math.random() * 60
        : 180 + Math.random() * 260 * charge;
    p.vx += jx * boost;
    p.vy += jy * boost;
  }
}
