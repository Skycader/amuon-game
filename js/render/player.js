function drawLimb(ox, oy, len, angle, width, color) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-width / 2, 0, width, len, width / 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer() {
  if (pond.on && pond.swamp) {
    // затягивает: всё, что ниже поверхности, скрыто
    ctx.save();
    ctx.beginPath();
    ctx.rect(-50, -100000, VW + 100, pond.top - camera.y + 100000);
    ctx.clip();
    drawPlayerBody();
    ctx.restore();
    return;
  }
  drawPlayerBody();
}

function drawPlayerBody() {
  const x = player.x - camera.x;
  const y = player.y - camera.y;
  if (pond.on && !pond.swamp) return drawSwimmer(x + player.w / 2, y + player.h / 2);
  if (pond.climbT > 0) return drawClimber(x + player.w / 2, y + player.h / 2);
  const running = player.onGround && Math.abs(player.vx) > 25;
  const air = !player.onGround;
  // тело смотрит в сторону бега; в покое — куда курсор по X
  const bodyFacing =
    running || (air && Math.abs(player.vx) > 40)
      ? player.vx >= 0
        ? 1
        : -1
      : player.facing;
  const phase = player.runPhase;
  const swing = running ? Math.sin(phase) : air ? 0.35 : 0;
  const bob = running ? Math.abs(Math.sin(phase)) * 2.4 : 0;
  const lean = running ? swing * 0.08 : 0;

  ctx.save();
  ctx.translate(x + player.w / 2, y + player.h / 2 + 2);
  ctx.scale(bodyFacing, 1);
  ctx.translate(0, -bob);
  // в полёте под куполом тело наклоняется вместе с осью взмаха (как пловец)
  ctx.rotate(lean + (air ? chuteTilt * bodyFacing : 0));

  ctx.shadowBlur = 14;
  ctx.shadowColor = "#2ee6d6";

  // ноги (бегут в противофазе)
  const legAngL = running || air ? swing * 0.9 : 0;
  const legAngR = running || air ? -swing * 0.9 : 0;
  drawLimb(-4, 6, 13, legAngL, 5, "#1a8f85");
  drawLimb(4, 6, 13, legAngR, 5, "#1a8f85");

  // руки (против ног)
  const armAngL = running || air ? -swing * 0.75 : 0.15;
  const armAngR = running || air ? swing * 0.75 : -0.15;
  drawLimb(-7, -6, 11, armAngL, 4, "#1a8f85");
  drawLimb(7, -6, 11, armAngR, 4, "#1a8f85");

  // туловище — не крутится за курсором
  ctx.fillStyle = "#2ee6d6";
  ctx.beginPath();
  ctx.roundRect(-8, -11, 16, 20, 4);
  ctx.fill();

  // голова отдельно — только она смотрит на курсор
  ctx.save();
  ctx.translate(0, -14);
  ctx.scale(bodyFacing, 1); // снимаем зеркало → мировые углы
  ctx.rotate(player.aimAngle + Math.PI / 2 - (air ? chuteTilt : 0));
  ctx.shadowBlur = 12;
  ctx.shadowColor = "#2ee6d6";
  ctx.fillStyle = "#2ee6d6";
  ctx.beginPath();
  ctx.arc(0, -6, 7, 0, Math.PI * 2);
  ctx.fill();
  // глаз / взгляд
  ctx.shadowColor = "#ff3ec9";
  ctx.fillStyle = "#ff3ec9";
  ctx.beginPath();
  ctx.arc(0, -10, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (player.landFlash > 0) {
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#ff3ec9";
    ctx.strokeStyle = `rgba(255,62,201,${player.landFlash})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + (0.35 - player.landFlash) * 40, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
