// ---- ветер в лицо: полосы скорости + смазывание по краям ----
function drawSpeedFx() {
  const k = speedFx.wind;
  if (k < 0.01) return;
  const vx = player.vx;
  const vy = player.vy;
  const sp = Math.hypot(vx, vy) || 1;
  const ux = vx / sp;
  const uy = vy / sp;
  const base = (60 + 160 * k) * k;

  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#e9ffff";
  ctx.lineWidth = 1.2;
  for (const l of speedFx.lines) {
    const len = base * l.len;
    ctx.globalAlpha = l.a * k * 0.55;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(l.x - ux * len, l.y - uy * len);
    ctx.stroke();
  }
  // смазывание по краям экрана: тёмная виньетка, сильнее на скорости
  const cx = VW / 2;
  const cy = VH / 2;
  const g = ctx.createRadialGradient(cx, cy, Math.min(VW, VH) * 0.35, cx, cy, Math.max(VW, VH) * 0.8);
  g.addColorStop(0, "rgba(120,230,230,0)");
  g.addColorStop(1, "rgba(120,230,230," + (0.22 * k).toFixed(3) + ")");
  ctx.globalAlpha = 1;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
  ctx.restore();
}
