// ---- рендер омута: водный слой, зеркало глади, подводный фильтр, брызги ----
// постоянное поле чёрточек (псевдослучайное, детерминированное)
const POND_DASHES = [];
for (let i = 0; i < 140; i++) {
  const r1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  const r2 = Math.abs(Math.sin(i * 78.233) * 12345.6789) % 1;
  const r3 = Math.abs(Math.sin(i * 39.346) * 9876.5432) % 1;
  POND_DASHES.push({
    u: r1,
    v: r2,
    len: 6 + r3 * 16,
    th: 1.6 + r1 * 1.8,
    sp: 4 + r2 * 14,
    rise: 3 + r3 * 10,
    par: 0.3 + r1 * 0.5,
  });
}

function pondSurfaceScreenY() {
  return pond.top - camera.y;
}

// слой воды под гладью + отражение верхнего слоя (город, деревья, скамейки)
// экранные границы области воды: проём в месте нырка; под водой — вся ширина
function pondSpan() {
  const hw = 70 * pond.open + pond.full * (VW + 400);
  const c = pond.px - camera.x;
  return { l: c - hw, r: c + hw, hole: 70 * pond.open, c };
}

// лужа на земле: остаётся P.puddleLife сек на месте нырка, потом усыхает
function drawPuddles() {
  const P = SETTINGS.pond;
  if (!pond.puddles.length) return;
  const tm = performance.now() * 0.001;
  ctx.save();
  for (const pd of pond.puddles) {
    const sx = pd.x - camera.x;
    const sy = pd.y - camera.y;
    if (sx < -120 || sx > VW + 120 || sy < -20 || sy > VH + 20) continue;
    const u = pd.t / P.puddleLife;
    // растёт при появлении и усыхает в конце
    const grow = Math.min(1, pd.t / 0.8);
    const dry = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
    const rx = P.puddleRx * grow * (0.5 + 0.5 * dry);
    const ry = 5 + 4 * dry;
    const alpha = Math.max(0, Math.min(1, dry * 1.2));
    // не рисуем лужу поверх проёма, пока он открыт
    ctx.globalAlpha = alpha * (1 - pond.open * 0.9);
    const g = ctx.createLinearGradient(0, sy - ry, 0, sy + ry);
    g.addColorStop(0, "rgba(120,240,230,0.55)");
    g.addColorStop(1, "rgba(10,90,115,0.75)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(210,255,250," + (0.5 * alpha).toFixed(3) + ")";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(sx + Math.sin(tm * 2 + pd.x) * 2, sy + 2, rx * 0.55, ry * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPondWater() {
  const a = pond.reveal;
  if (a < 0.004) return;
  const ys = pondSurfaceScreenY();
  if (ys > VH) return;
  const y0 = Math.max(0, ys);
  const tm = performance.now() * 0.001;
  const sp = pondSpan();
  if (sp.r <= 0 || sp.l >= VW) return;

  // проём в месте нырка + (под водой) толща воды под нормальной поверхностью
  const lip = Math.max(0, Math.min(VH, ys + 16 * pond.full));
  ctx.save();
  ctx.beginPath();
  ctx.rect(sp.c - sp.hole, y0, sp.hole * 2, VH - y0 + 2);
  if (pond.full > 0.004) ctx.rect(0, Math.max(y0, lip), VW, VH - Math.max(y0, lip) + 2);
  ctx.clip();
  ctx.globalAlpha = Math.min(1, a * 1.1);
  // градиент привязан к глубине (от глади вниз), а не к верху экрана:
  // иначе при уходе глади за кадр цвета перезапускаются скачком
  const g = ctx.createLinearGradient(0, ys, 0, ys + 3200);
  g.addColorStop(0, "#0b6f86");
  g.addColorStop(0.06, "#0a4560");
  g.addColorStop(0.3, "#06233b");
  g.addColorStop(1, "#020a1a");
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, VW, VH - y0 + 2);

  // бесконечная глубина: чем глубже камера, тем темнее
  const depth = camera.y + VH / 2 - pond.top;
  const dark = Math.min(0.8, Math.max(0, depth) / 32000); // дно глубже в 10 раз
  ctx.fillStyle = "rgba(0,3,12," + dark.toFixed(3) + ")";
  ctx.fillRect(0, y0, VW, VH - y0 + 2);

  // лучи света сверху вниз от глади
  ctx.globalAlpha = a;
  // лучи привязаны к глади (мир), а не к краю экрана; каждый плавно мерцает
  // и плавно гаснет у краёв зоны повтора — никаких скачков
  const rayLen = 720;
  const span = VW + 300;
  if (ys + rayLen > 0) {
    for (let i = 0; i < 7; i++) {
      const raw = i * 331 + tm * 14 + camera.x * 0.15;
      const u = ((raw % span) + span) % span;
      const edge = Math.sin((u / span) * Math.PI); // 0 на краях, 1 в середине
      const pulse = 0.65 + 0.35 * Math.sin(tm * 0.6 + i * 1.7);
      const alpha = 0.11 * (1 - dark) * edge * edge * pulse;
      if (alpha < 0.002) continue;
      const bx = u - 150;
      const w = 26 + (i % 3) * 18;
      const rg = ctx.createLinearGradient(0, ys, 0, ys + rayLen);
      rg.addColorStop(0, "rgba(150,255,240," + alpha.toFixed(3) + ")");
      rg.addColorStop(1, "rgba(150,255,240,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(bx, ys);
      ctx.lineTo(bx + w, ys);
      ctx.lineTo(bx + w + 90, ys + rayLen);
      ctx.lineTo(bx + 40, ys + rayLen);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // зеркало: верхний слой, перевёрнутый срезами с рябью
  const sy = Math.round(ys * zoom);
  const maxH = Math.min(sy, Math.round(H * 0.45), H - sy);
  const hx = Math.max(0, Math.round((sp.c - sp.hole) * zoom));
  const hw = Math.min(W - hx, Math.round(sp.hole * 2 * zoom));
  if (sy > 6 && maxH > 6 && hw > 2) {
    const sh = 3;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < maxH; i += sh) {
      const wob = Math.sin(i * 0.09 + tm * 2.2) * (1.5 + i * 0.035) * zoom;
      ctx.globalAlpha = a * 0.5 * (1 - i / maxH);
      ctx.drawImage(canvas, hx, sy - i - sh, hw, sh, hx + wob, sy + i, hw, sh);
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
  const gx0 = Math.max(0, sp.c - sp.hole);
  const gx1 = Math.min(VW, sp.c + sp.hole);
  for (let x = gx0; x <= gx1; x += 6) {
    const y = ys + 1 + Math.sin((x + camera.x) * 0.03 + tm * 2) * 1.5;
    if (x === gx0) ctx.moveTo(x, y);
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
  // много маленьких скруглённых горизонтальных чёрточек — «подводный» эффект
  const mw = VW + 240;
  const mh = VH + 240;
  for (let g = 0; g < 2; g++) {
    ctx.fillStyle = g ? "rgba(120,240,230,0.2)" : "rgba(120,240,230,0.1)";
    ctx.beginPath();
    for (let i = g; i < POND_DASHES.length; i += 2) {
      const d = POND_DASHES[i];
      const x = (((d.u * mw + tm * d.sp - camera.x * d.par) % mw) + mw) % mw - 120;
      const y = (((d.v * mh - tm * d.rise - camera.y * d.par) % mh) + mh) % mh - 120;
      if (y < y0) continue;
      ctx.roundRect(x, y, d.len, d.th, d.th / 2);
    }
    ctx.fill();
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
