function drawAimArrow() {
  if (!pointer.aiming) return;
  const mx = pointer.screenX + camera.x;
  const my = pointer.screenY + camera.y;
  const ax = pointer.aimAnchorX;
  const ay = pointer.aimAnchorY;
  const dx = mx - ax;
  const dy = my - ay;
  const dist = Math.hypot(dx, dy);
  if (dist <= 1) return;
  if (currentWeapon === "katana") {
    drawKatanaAim(ax, ay, dx / dist, dy / dist, dist);
    return;
  }

  const len = Math.min(dist, SETTINGS.attackArrowMaxLength);
  const nx = dx / dist,
    ny = dy / dist;
  const ex = ax + nx * len;
  const ey = ay + ny * len;
  const angle = Math.atan2(ny, nx);
  const headLen = 12;
  const sx0 = ax - camera.x;
  const sy0 = ay - camera.y;
  const sx1 = ex - camera.x;
  const sy1 = ey - camera.y;

  ctx.save();
  ctx.strokeStyle = SETTINGS.attackArrowColor;
  ctx.fillStyle = SETTINGS.attackArrowColor;
  ctx.shadowColor = SETTINGS.attackArrowColor;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 2;
  // тусклая, пока удержание < minHold (удар ещё не «заряжен»)
  const ready = pointer.aimHold >= attackMinHold();
  ctx.globalAlpha =
    (0.4 + 0.5 * Math.min(dist / SETTINGS.attackMinDragDistance, 1)) *
    (ready ? 1 : 0.35);

  ctx.beginPath();
  ctx.moveTo(sx0, sy0);
  ctx.lineTo(sx1, sy1);
  ctx.stroke();

  // у копья конуса разброса нет — вместо него пунктир траектории броска
  if (currentWeapon === "spear") {
    const S = SETTINGS.spear;
    const tp = spearThrowParams(dist);
    const mid = S.offset + S.length * 0.5;
    const pts = spearTrace(ax + nx * mid, ay + ny * mid, nx, ny, tp, 140);
    ctx.save();
    ctx.globalAlpha *= 0.9;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(pts[0].x - camera.x, pts[0].y - camera.y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x - camera.x, pts[i].y - camera.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else {
    const { spreadAngle } = attackParamsForDrag(dist);
    const coneLen = len * 0.92;
    const leftAngle = angle - spreadAngle / 2;
    const rightAngle = angle + spreadAngle / 2;
    ctx.globalAlpha *= 0.4;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(
      sx0 + Math.cos(leftAngle) * coneLen,
      sy0 + Math.sin(leftAngle) * coneLen,
    );
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(
      sx0 + Math.cos(rightAngle) * coneLen,
      sy0 + Math.sin(rightAngle) * coneLen,
    );
    ctx.stroke();
    ctx.globalAlpha /= 0.4;
  }

  ctx.beginPath();
  ctx.moveTo(sx1, sy1);
  ctx.lineTo(
    sx1 - headLen * Math.cos(angle - Math.PI / 7),
    sy1 - headLen * Math.sin(angle - Math.PI / 7),
  );
  ctx.lineTo(
    sx1 - headLen * Math.cos(angle + Math.PI / 7),
    sy1 - headLen * Math.sin(angle + Math.PI / 7),
  );
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(sx0, sy0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
