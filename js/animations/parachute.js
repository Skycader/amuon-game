// Анимация: парашют — рой по дуге собирается в купол над героем.

// цель частицы под куполом; также считает инерционную скорость p._chuteVx/Vy
function parachuteTarget(p, a, sw, out) {
  const chute = SETTINGS.parachute;
  const { bodyX, bodyY, leadX, leadY, gatherT, gatherU } = sw;

  const cu = Math.cos(a) * p.radiusFrac;
  const cv = Math.sin(a) * p.radiusFrac;
  const spread = chute.canopyRadius;
  const dome =
    Math.abs(cv) * spread * 0.18 + (cu * cu + cv * cv) * spread * 0.12;
  const wave =
    Math.sin(a * 3 + diskAngleOffset * 2) * 1.1 * gatherT * (1 - gatherT);
  let canopyX, canopyY;
  if (p.role === "cling") {
    canopyX = bodyX + cu * spread * 0.22 + p.jitterX * 0.12;
    canopyY = leadY + Math.abs(cv) * 8 + wave * 0.2 + p.jitterY * 0.12;
  } else {
    canopyX = leadX + cu * spread + p.jitterX * 0.2;
    canopyY =
      leadY + dome + wave - (1 - p.radiusFrac) * 8 + p.jitterY * 0.15;
  }
  // взмах купола
  if (jellyT > 0 && gatherT > 0.85) {
    const jt = Math.min(1, jellyT);
    const openPh = Math.sin(Math.min(1, jt / 0.38) * Math.PI);
    const strokePh =
      jt > 0.32 ? Math.sin(Math.min(1, (jt - 0.32) / 0.68) * Math.PI) : 0;
    let lx = canopyX - leadX;
    let ly = canopyY - leadY;
    const rad = Math.hypot(lx, ly);
    const rim = Math.min(1, rad / Math.max(1, spread));
    const rMul = 1 + openPh * 0.2 * rim - strokePh * 0.15 * rim;
    ly +=
      -openPh * (1 - rim) * chute.pulseOpen +
      strokePh * rim * chute.pulseStroke;
    canopyX = leadX + lx * rMul;
    canopyY = leadY + ly;
  }
  // ось купола: при взмахе вбок / под углом весь купол поворачивается вокруг
  // героя к курсору (chuteAng = -PI/2 — обычное положение над головой)
  const axisRot = wrapPi(chuteAng + Math.PI / 2) * gatherT;
  if (Math.abs(axisRot) > 0.002) {
    const cr = Math.cos(axisRot);
    const sr = Math.sin(axisRot);
    const rx = canopyX - bodyX;
    const ry = canopyY - bodyY;
    canopyX = bodyX + rx * cr - ry * sr;
    canopyY = bodyY + rx * sr + ry * cr;
  }
  const toX = canopyX - bodyX;
  const toY = canopyY - bodyY;
  if (!p.chuteAnchored) {
    p.chuteFromX = p.x - bodyX;
    p.chuteFromY = p.y - bodyY;
    p.chuteAnchored = true;
  }
  const fromX = p.chuteFromX;
  const fromY = p.chuteFromY;
  const apexX = (fromX + toX) * 0.5 + Math.cos(a) * (18 + p.radiusFrac * 36);
  const apexY =
    Math.min(fromY, toY) - chute.overshoot - p.radiusFrac * 28;
  const bt = gatherT;
  const bu = 1 - bt;
  out.x = bodyX + bu * bu * fromX + 2 * bu * bt * apexX + bt * bt * toX;
  out.y = bodyY + bu * bu * fromY + 2 * bu * bt * apexY + bt * bt * toY;
  const dsx = 2 * bu * (apexX - fromX) + 2 * bt * (toX - apexX);
  const dsy = 2 * bu * (apexY - fromY) + 2 * bt * (toY - apexY);
  const dsdu =
    30 * gatherU * gatherU * (1 - gatherU) * (1 - gatherU);
  const speedT = dsdu / Math.max(0.001, chute.formTime);
  const settle = gatherT * gatherT;
  p._chuteVx = player.vx + dsx * speedT * (1 - settle);
  p._chuteVy = player.vy + dsy * speedT * (1 - settle);
  out.stiff = SETTINGS.stiffness * (4 + 4 * gatherT);
}

// позиции по дуге за formTime; скорость — касательная (инерция)
function parachuteStep(p, tx, ty) {
  p.prevX = p.x;
  p.prevY = p.y;
  p.x = tx;
  p.y = ty;
  p.vx = p._chuteVx != null ? p._chuteVx : player.vx;
  p.vy = p._chuteVy != null ? p._chuteVy : player.vy;
}
