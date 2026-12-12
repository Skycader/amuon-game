function drawDebris() {
  const fadeTail = SETTINGS.surfaceBreak.fadeTail;
  for (const p of debris) {
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -40 || sx > VW + 40 || sy < -40 || sy > VH + 40) continue;

    let alpha = 1;
    if (p.life != null) {
      alpha = p.life < fadeTail ? Math.max(0, p.life / fadeTail) : 1;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sx, sy + (p.settle ? p.settle * 2.5 : 0));
    ctx.rotate(p.rot);
    if (p.kind === "chunk") {
      // без shadow/stroke — крошка почти точка
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
    } else {
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
    }
    ctx.restore();
  }
}
