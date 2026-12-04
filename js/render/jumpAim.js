function drawJumpAim() {
  if (!(pointer.down && player.onGround && jumpCharge > 0.02)) return;

  const ang = player.aimAngle;
  const power =
    SETTINGS.character.jumpMin +
    (SETTINGS.character.jumpMax - SETTINGS.character.jumpMin) * jumpCharge;
  // та же баллистика, что у персонажа (центр тела)
  const g = SETTINGS.character.gravity;
  const simDt = 1 / 60;
  const steps = 90;
  let px = player.x + player.w / 2;
  let py = player.y + player.h * 0.5;
  let vx = Math.cos(ang) * power;
  let vy = Math.sin(ang) * power;
  const gy = GROUND_Y();

  const sx0 = px - camera.x;
  const sy0 = py - camera.y;

  ctx.save();
  ctx.strokeStyle = "rgba(46, 230, 214, 0.55)";
  ctx.fillStyle = "rgba(46, 230, 214, 0.75)";
  ctx.shadowColor = "#2ee6d6";
  ctx.shadowBlur = 8;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(sx0, sy0);
  for (let i = 0; i < steps; i++) {
    vy += g * simDt;
    px += vx * simDt;
    py += vy * simDt;
    ctx.lineTo(px - camera.x, py - camera.y);
    // обрыв у земли / далеко за экраном
    if (py >= gy - 4) break;
    if (py - camera.y < -80 || px - camera.x < -80 || px - camera.x > W + 80)
      break;
  }
  ctx.stroke();
  ctx.setLineDash([]);

  const len = 28 + jumpCharge * 36;
  const ex = sx0 + Math.cos(ang) * len;
  const ey = sy0 + Math.sin(ang) * len;
  ctx.beginPath();
  ctx.moveTo(sx0, sy0);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ex, ey, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
