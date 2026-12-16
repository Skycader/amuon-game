// ---- пловец и выход на берег ----
// Тело вытянуто вдоль pond.ang (голова — куда смотрит курсор), ноги бьют
// вразнобой, руки гребут. Локальная ось -Y = «вперёд».
function drawSwimmer(cx, cy) {
  const ph = pond.stroke;
  const moving = Math.hypot(player.vx, player.vy) > 40;
  const amp = moving ? 1 : 0.35;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pond.ang + Math.PI / 2);
  ctx.rotate(Math.sin(ph * 0.5) * 0.06 * amp);
  ctx.shadowBlur = 14;
  ctx.shadowColor = "#2ee6d6";
  const col = "#1a8f85";
  // ноги вытянуты назад, бьют поочерёдно
  drawLimb(-3.5, 8, 15, Math.sin(ph * 2) * 0.35 * amp, 5, col);
  drawLimb(3.5, 8, 15, -Math.sin(ph * 2) * 0.35 * amp, 5, col);
  // руки: гребок от головы к бёдрам, поочерёдно
  const aL = Math.PI - 0.15 - (0.5 + 0.5 * Math.sin(ph)) * 0.9 * amp;
  const aR = Math.PI + 0.15 + (0.5 + 0.5 * Math.sin(ph + Math.PI)) * 0.9 * amp;
  drawLimb(-7, -6, 12, aL + Math.PI, 4, col);
  drawLimb(7, -6, 12, aR + Math.PI, 4, col);
  ctx.fillStyle = "#2ee6d6";
  ctx.beginPath();
  ctx.roundRect(-7, -11, 14, 20, 5);
  ctx.fill();
  // голова смотрит вперёд
  ctx.fillStyle = "#2ee6d6";
  ctx.beginPath();
  ctx.arc(0, -17, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "#ff3ec9";
  ctx.fillStyle = "#ff3ec9";
  ctx.beginPath();
  ctx.arc(0, -21, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// вылезает на берег: руки хватаются за край, подтягивается, ноги подгребают
function drawClimber(cx, cy) {
  const u = 1 - pond.climbT / SETTINGS.pond.climbTime; // 0..1
  const bodyFacing = player.facing;
  const pull = Math.sin(Math.min(1, u * 1.4) * Math.PI);
  ctx.save();
  ctx.translate(cx, cy + 2);
  ctx.scale(bodyFacing, 1);
  ctx.rotate((1 - u) * 0.25);
  ctx.shadowBlur = 14;
  ctx.shadowColor = "#2ee6d6";
  const col = "#1a8f85";
  const kick = Math.sin(u * 14) * 0.5 * (1 - u);
  drawLimb(-4, 6, 13, 0.5 * (1 - u) + kick, 5, col);
  drawLimb(4, 6, 13, 0.3 * (1 - u) - kick, 5, col);
  // руки тянутся вверх к краю и отталкиваются
  const up = Math.PI - 0.2 * pull;
  drawLimb(-7, -6, 12, up + 0.1, 4, col);
  drawLimb(7, -6, 12, up - 0.1 + (1 - pull) * 0.5, 4, col);
  ctx.fillStyle = "#2ee6d6";
  ctx.beginPath();
  ctx.roundRect(-8, -11, 16, 20, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -17 + pull * 2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "#ff3ec9";
  ctx.fillStyle = "#ff3ec9";
  ctx.beginPath();
  ctx.arc(2, -18 + pull * 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
