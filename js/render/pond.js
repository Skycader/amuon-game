// ---- рендер омута: водный слой, зеркало глади, подводный фильтр, брызги ----
function pondSurfaceScreenY() {
  return pond.top - camera.y;
}

// слой воды под гладью + отражение верхнего слоя (город, деревья, скамейки)
function drawPondWater() {
  const a = pond.reveal;
  if (a < 0.004) return;
  const ys = pondSurfaceScreenY();
  if (ys > VH) return;
  const y0 = Math.max(0, ys);
  const tm = performance.now() * 0.001;

  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 1.1);
  const g = ctx.createLinearGradient(0, y0, 0, VH);
  g.addColorStop(0, "#0b6f86");
  g.addColorStop(0.18, "#0a4560");
  g.addColorStop(0.55, "#06233b");
  g.addColorStop(1, "#020a1a");
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, VW, VH - y0 + 2);

  // бесконечная глубина: чем глубже камера, тем темнее
  const depth = camera.y + VH / 2 - pond.top;
  const dark = Math.min(0.72, Math.max(0, depth) / 3200);
  ctx.fillStyle = "rgba(0,3,12," + dark.toFixed(3) + ")";
  ctx.fillRect(0, y0, VW, VH - y0 + 2);

  // лучи света сверху вниз от глади
  ctx.globalAlpha = a;
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 331 + tm * 14 + camera.x * 0.15) % (VW + 300)) - 150;
    const w = 26 + (i % 3) * 18;
    const len = Math.min(VH - y0, 520);
    const rg = ctx.createLinearGradient(0, y0, 0, y0 + len);
    rg.addColorStop(0, "rgba(150,255,240," + (0.1 * (1 - dark)).toFixed(3) + ")");
    rg.addColorStop(1, "rgba(150,255,240,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(bx, y0);
    ctx.lineTo(bx + w, y0);
    ctx.lineTo(bx + w + 90, y0 + len);
    ctx.lineTo(bx + 40, y0 + len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // зеркало: верхний слой, перевёрнутый срезами с рябью
  const sy = Math.round(ys * zoom);
  const maxH = Math.min(sy, Math.round(H * 0.45), H - sy);
  if (sy > 6 && maxH > 6) {
    const sh = 3;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < maxH; i += sh) {
      const wob = Math.sin(i * 0.09 + tm * 2.2) * (1.5 + i * 0.035) * zoom;
      ctx.globalAlpha = a * 0.42 * (1 - i / maxH);
      ctx.drawImage(canvas, 0, sy - i - sh, W, sh, wob, sy + i, W, sh);
    }
    ctx.restore();
  }

  // глянцевая линия глади
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = "rgba(200,255,250,0.85)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#2ee6d6";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  for (let x = 0; x <= VW + 12; x += 12) {
    const y = ys + Math.sin((x + camera.x) * 0.03 + tm * 2) * 1.5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

// подводный фильтр: дымка + виньетка + мягкие полосы; поверх героя и роя
function drawPondFilter() {
  const a = pond.reveal;
  if (a < 0.004) return;
  const ys = pondSurfaceScreenY();
  if (ys > VH) return;
  const y0 = Math.max(0, ys);
  const tm = performance.now() * 0.001;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0, VW, VH - y0);
  ctx.clip();
  ctx.globalAlpha = a;
  ctx.fillStyle = "rgba(10,90,115,0.2)";
  ctx.fillRect(0, y0, VW, VH - y0);
  // колышущиеся световые полосы
  for (let i = 0; i < 5; i++) {
    const y = y0 + ((i * 97 + tm * 22) % Math.max(60, VH - y0));
    ctx.fillStyle = "rgba(120,240,230,0.035)";
    ctx.fillRect(0, y + Math.sin(tm * 1.3 + i) * 6, VW, 14);
  }
  // виньетка по краям
  const cx = VW / 2;
  const cy = VH / 2;
  const vg = ctx.createRadialGradient(cx, cy, VH * 0.25, cx, cy, Math.max(VW, VH) * 0.75);
  vg.addColorStop(0, "rgba(0,12,26,0)");
  vg.addColorStop(1, "rgba(0,8,20,0.6)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, y0, VW, VH - y0);
  ctx.restore();
}

// круги на глади, пузыри и брызги
function drawPondFx() {
  const ys = pondSurfaceScreenY();
  const tm = performance.now() * 0.001;
  ctx.save();
  ctx.lineWidth = 1.5;
  for (const r of pond.ripples) {
    if (r.t < 0) continue;
    const u = r.t / r.life;
    const rx = r.max * (1 - (1 - u) * (1 - u));
    ctx.strokeStyle = "rgba(200,255,250," + (0.8 * (1 - u)).toFixed(3) + ")";
    ctx.beginPath();
    ctx.ellipse(r.x - camera.x, ys, rx, rx * 0.16 + 1, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (pond.reveal > 0.05) {
    ctx.strokeStyle = "rgba(190,255,250,0.6)";
    ctx.beginPath();
    for (const b of pond.bubbles) {
      const sx = b.x - camera.x;
      const sy = b.y - camera.y;
      if (sx < -10 || sx > VW + 10 || sy < -10 || sy > VH + 10) continue;
      ctx.moveTo(sx + b.r, sy);
      ctx.arc(sx, sy, b.r, 0, Math.PI * 2);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(215,252,255,0.85)";
  for (const d of pond.drops) {
    const sx = d.x - camera.x;
    const sy = d.y - camera.y;
    if (sx < -6 || sx > VW + 6 || sy < -6 || sy > VH + 6) continue;
    ctx.fillRect(sx - d.s / 2, sy - d.s / 2, d.s, d.s * (1 + Math.min(1.5, Math.abs(d.vy) * 0.0012)));
  }
  ctx.restore();
}
