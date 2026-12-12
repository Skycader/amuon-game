// ---- отрисовка парков и дворов ----
const TREE_CROWN = [
  ["#0c3b2e", "#14563f"],
  ["#0f4a38", "#1c7a55"],
  ["#3a1f48", "#6a3a7a"], // цветущее дерево
];
const TREE_BLOBS = [
  [0, -0.1, 1],
  [-0.75, 0.3, 0.72],
  [0.75, 0.3, 0.72],
  [0.1, -0.8, 0.68],
];

function drawTree(sx, gy, it, far) {
  const tw = Math.max(5, 0.35 * CITY_PX_PER_M);
  const cy = gy - it.h;
  const pal = TREE_CROWN[it.tone];
  if (!far) {
    ctx.fillStyle = "#2a1c14";
    ctx.fillRect(sx - tw / 2, cy, tw, it.h);
    ctx.fillStyle = "rgba(46, 230, 214, 0.12)";
    ctx.fillRect(sx - tw / 2, cy, 2, it.h);
  }
  ctx.fillStyle = pal[0];
  for (let i = 0; i < TREE_BLOBS.length; i++) {
    const bl = TREE_BLOBS[i];
    ctx.beginPath();
    ctx.arc(sx + bl[0] * it.r, cy + bl[1] * it.r, it.r * bl[2], 0, Math.PI * 2);
    ctx.fill();
  }
  if (far) return;
  ctx.fillStyle = pal[1];
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < TREE_BLOBS.length; i++) {
    const bl = TREE_BLOBS[i];
    ctx.beginPath();
    ctx.arc(
      sx + bl[0] * it.r - it.r * 0.18,
      cy + bl[1] * it.r - it.r * 0.2,
      it.r * bl[2] * 0.62,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (it.tone === 2) {
    ctx.fillStyle = "#ffb4dc";
    for (let i = 0; i < it.dots.length; i++) {
      const d = it.dots[i];
      ctx.fillRect(sx + d.dx * it.r * 1.3, cy + d.dy * it.r * 1.0, 3, 3);
    }
  }
}

function drawBush(sx, gy, it) {
  ctx.fillStyle = "#0f4a38";
  ctx.beginPath();
  ctx.arc(sx, gy - it.r * 0.6, it.r, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "rgba(70, 230, 150, 0.3)";
  ctx.fillRect(sx - it.r * 0.6, gy - it.r * 1.3, it.r * 0.6, 2);
}

function drawBench(sx, gy) {
  const w = BENCH_W;
  const h = BENCH_H;
  const x0 = sx - w / 2;
  const y = gy - h;
  // спинка: на двух стойках, две рейки
  ctx.fillStyle = "#1a2a30";
  ctx.fillRect(x0 + 3, y - 20, 4, 20);
  ctx.fillRect(x0 + w - 7, y - 20, 4, 20);
  ctx.fillStyle = "#4a2e1a";
  ctx.fillRect(x0 + 3, y - 20, w - 6, 5);
  ctx.fillRect(x0 + 3, y - 11, w - 6, 5);
  // сиденье + ножки
  ctx.fillStyle = "#1a2a30";
  ctx.fillRect(x0 + 6, y + 4, 4, h - 4);
  ctx.fillRect(x0 + w - 10, y + 4, 4, h - 4);
  ctx.fillStyle = "#6b4a2a";
  ctx.fillRect(x0, y, w, 5);
  ctx.fillStyle = "rgba(46, 230, 214, 0.45)";
  ctx.fillRect(x0, y, w, 1.5);
}

function drawLamp(sx, gy, it) {
  const top = gy - it.h;
  ctx.fillStyle = "#1a3a42";
  ctx.fillRect(sx - 2.5, top, 5, it.h);
  ctx.fillRect(sx - 6, gy - 4, 12, 4);
  ctx.fillStyle = "rgba(255, 224, 138, 0.12)";
  ctx.beginPath();
  ctx.arc(sx, top, 1.6 * CITY_PX_PER_M, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe08a";
  ctx.fillRect(sx - 6, top - 3, 12, 6);
}

function drawParks() {
  const gy = GROUND_Y() - camera.y;
  const far = zoom < 0.3;
  for (let gi = 0; gi < greens.length; gi++) {
    const g = greens[gi];
    const sx0 = g.x - camera.x;
    if (sx0 + g.w < -120 || sx0 > VW + 120) continue;
    // газон
    ctx.fillStyle = "#0b2f24";
    ctx.fillRect(sx0, gy, g.w, 14);
    ctx.fillStyle = "rgba(70, 230, 150, 0.35)";
    ctx.fillRect(sx0, gy, g.w, 2);
    if (!far) {
      ctx.strokeStyle = "rgba(70, 230, 150, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < g.tufts.length; i++) {
        const t = g.tufts[i];
        const tx = t.x - camera.x;
        if (tx < -10 || tx > VW + 10) continue;
        ctx.moveTo(tx - 2, gy);
        ctx.lineTo(tx - 3, gy - t.h);
        ctx.moveTo(tx, gy);
        ctx.lineTo(tx, gy - t.h * 1.2);
        ctx.moveTo(tx + 2, gy);
        ctx.lineTo(tx + 3, gy - t.h);
      }
      ctx.stroke();
    }
    for (let i = 0; i < g.items.length; i++) {
      const it = g.items[i];
      const sx = it.x - camera.x;
      if (sx < -200 || sx > VW + 200) continue;
      if (it.t === "tree") drawTree(sx, gy, it, far);
      else if (far) continue;
      else if (it.t === "bush") drawBush(sx, gy, it);
      else if (it.t === "bench") drawBench(sx, gy);
      else if (it.t === "lamp") drawLamp(sx, gy, it);
    }
  }
}
