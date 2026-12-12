// ---- отрисовка парков и дворов ----

function drawTree(sx, gy, it, far) {
  const tw = TREE_TW;
  const top = it.top;
  const pal = TREE_CROWN[it.tone];
  // раскачка после удара: затухающее колебание кроны
  const shk = it.shake > 0 ? Math.sin(it.shake * 42) * it.shake * 5 : 0;
  if (!far) {
    ctx.fillStyle = "#2a1c14";
    ctx.beginPath();
    ctx.moveTo(sx - tw / 2, gy);
    ctx.lineTo(sx - tw / 2 + shk * 0.4, gy - top);
    ctx.lineTo(sx + tw / 2 + shk * 0.4, gy - top);
    ctx.lineTo(sx + tw / 2, gy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(46, 230, 214, 0.12)";
    ctx.fillRect(sx - tw / 2, gy - top, 2, top);
    if (it.cut) {
      // рваный свежий срез: светлая древесина с зазубринами
      const y = gy - top;
      const x0 = sx - tw / 2 + shk * 0.4;
      ctx.fillStyle = "#b98a57";
      ctx.beginPath();
      ctx.moveTo(x0, y + 6);
      const n = 6;
      for (let k = 0; k <= n; k++) {
        const j = ((it.seed + k * 37 + Math.floor(top)) % 11) / 11;
        ctx.lineTo(x0 + (tw * k) / n, y - 2 - j * 9 * (k % 2 ? 1 : 0.45));
      }
      ctx.lineTo(x0 + tw, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(60, 34, 14, 0.55)";
      ctx.fillRect(x0 + 2, y + 2, tw - 4, 2);
    }
  }
  if (!it.crown) return;
  const cy = gy - it.h;
  const cx = sx + shk;
  ctx.fillStyle = pal[0];
  for (let i = 0; i < TREE_BLOBS.length; i++) {
    const bl = TREE_BLOBS[i];
    ctx.beginPath();
    ctx.arc(cx + bl[0] * it.r, cy + bl[1] * it.r, it.r * bl[2], 0, Math.PI * 2);
    ctx.fill();
  }
  if (far) return;
  ctx.fillStyle = pal[1];
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < TREE_BLOBS.length; i++) {
    const bl = TREE_BLOBS[i];
    ctx.beginPath();
    ctx.arc(
      cx + bl[0] * it.r - it.r * 0.18,
      cy + bl[1] * it.r - it.r * 0.2,
      it.r * bl[2] * 0.62,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBush(sx, gy, it) {
  ctx.fillStyle = "#0f4a38";
  ctx.beginPath();
  ctx.arc(sx, gy - it.r * 0.6, it.r, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "rgba(70, 230, 150, 0.3)";
  ctx.fillRect(sx - it.r * 0.6, gy - it.r * 1.3, it.r * 0.6, 2);
}

function drawBench(sx, gy, it) {
  const w = BENCH_W;
  const h = BENCH_H;
  const jx = it && it.shake > 0 ? Math.sin(it.shake * 42) * it.shake * 2 : 0;
  const x0 = sx - w / 2 + jx;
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
  const top = gy - it.top;
  const jit = it.shake > 0 ? Math.sin(it.shake * 42) * it.shake * 2 : 0;
  ctx.fillStyle = "#1a3a42";
  ctx.beginPath();
  ctx.moveTo(sx - 2.5, gy);
  ctx.lineTo(sx - 2.5 + jit, top);
  ctx.lineTo(sx + 2.5 + jit, top);
  ctx.lineTo(sx + 2.5, gy);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(sx - 6, gy - 4, 12, 4);
  if (it.cut) drawStumpTop(sx + jit, top, 5, "#9fb4ba");
  if (!it.head) return;
  ctx.fillStyle = "rgba(255, 224, 138, 0.12)";
  ctx.beginPath();
  ctx.arc(sx + jit, top, 1.6 * CITY_PX_PER_M, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe08a";
  ctx.fillRect(sx - 6 + jit, top - 3, 12, 6);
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
      else if (it.t === "bench") {
        if (!it.dead) drawBench(sx, gy, it);
      } else if (it.t === "lamp") drawLamp(sx, gy, it);
    }
  }
}
