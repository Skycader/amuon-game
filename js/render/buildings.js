function drawBuildings() {
  const tones = ["#0d2228", "#102830", "#0b1c22"];
  const accent = ["#1a8f85", "#2ee6d6", "#ff3ec9"];
  const gy = GROUND_Y();
  const pad = Math.round(0.7 * PX_PER_M);
  const winGap = Math.round(0.55 * PX_PER_M);

  for (const b of buildings) {
    const sx = b.x - camera.x;
    const sy = b.y - camera.y;
    if (sx + b.w < -40 || sx > VW + 40) continue;
    if (sy > VH + 40 || sy + b.h < -40) continue;

    ctx.fillStyle = tones[b.tone % 3];
    ctx.fillRect(sx, sy, b.w, b.h);

    ctx.fillStyle = "rgba(46, 230, 214, 0.07)";
    ctx.fillRect(sx, sy, Math.max(3, 0.15 * PX_PER_M), b.h);

    // окна 1:1 — реальный размер относительно этажа и героя
    const cols = Math.max(
      2,
      Math.floor((b.w - pad * 2 + winGap) / (WIN_W + winGap)),
    );
    const rowInner = cols * WIN_W + (cols - 1) * winGap;
    const startX = sx + (b.w - rowInner) / 2;

    for (let fl = 0; fl < b.floors; fl++) {
      const floorBottom = sy + (b.floors - fl) * FLOOR_H;
      const floorTop = floorBottom - FLOOR_H;

      ctx.strokeStyle = "rgba(46, 230, 214, 0.05)";
      ctx.beginPath();
      ctx.moveTo(sx + 2, floorTop);
      ctx.lineTo(sx + b.w - 2, floorTop);
      ctx.stroke();

      for (let c = 0; c < cols; c++) {
        const lit = (b.x * 3 + fl * 7 + c * 11) % 10 > 2;
        if (!lit) {
          // тёмная рама всё равно читается
          ctx.globalAlpha = 0.2;
          ctx.fillStyle = "#071418";
        } else {
          const flicker =
            0.7 + 0.3 * Math.sin(performance.now() * 0.0025 + b.x + fl + c * 2);
          ctx.globalAlpha = 0.55 * flicker;
          ctx.fillStyle = accent[(fl + c + b.tone) % 3];
        }
        const wx = startX + c * (WIN_W + winGap);
        const wy = floorBottom - WIN_SILL - WIN_H;
        ctx.fillRect(wx, wy, WIN_W, WIN_H);
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = "rgba(205, 238, 240, 0.25)";
        ctx.strokeRect(wx + 0.5, wy + 0.5, WIN_W - 1, WIN_H - 1);
      }
    }
    ctx.globalAlpha = 1;

    // террасы ~4.5 м
    for (let ti = 0; ti < b.terraces.length; ti++) {
      const fl = b.terraces[ti];
      const ty = gy - fl * FLOOR_H - camera.y;
      const { lx: wlx, ledgeW } = terraceLedge(b, ti);
      const lx = wlx - camera.x;
      ctx.fillStyle = "#1a3a44";
      ctx.fillRect(lx, ty, ledgeW, Math.round(0.35 * PX_PER_M));
      ctx.fillStyle = "rgba(46, 230, 214, 0.4)";
      ctx.fillRect(lx, ty, ledgeW, 2);
    }

    // карниз крыши
    ctx.fillStyle = "#1c4a56";
    ctx.fillRect(sx - 3, sy, b.w + 6, Math.round(0.3 * PX_PER_M));
    ctx.fillStyle = "rgba(46, 230, 214, 0.35)";
    ctx.fillRect(sx - 3, sy, b.w + 6, 2);

    ctx.font = `${Math.max(12, Math.round(0.55 * PX_PER_M))}px JetBrains Mono, monospace`;
    ctx.fillStyle = "rgba(46, 230, 214, 0.5)";
    ctx.fillText(b.floors + "F", sx + 10, sy + Math.round(0.9 * PX_PER_M));
  }
}
