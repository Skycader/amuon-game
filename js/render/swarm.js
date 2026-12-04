function drawSwarm() {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;

    const twinkle =
      1 - SETTINGS.twinkleAmount * (0.5 + 0.5 * Math.sin(p.twinklePhase));
    const alpha = SETTINGS.particleCoreAlpha * twinkle;

    ctx.save();
    ctx.shadowBlur = SETTINGS.glowBlur;
    ctx.shadowColor = SETTINGS.glowColor;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = SETTINGS.particleColor;
    if (p.spearLife > 0) {
      // летящее копьё: яркий след вдоль скорости
      ctx.strokeStyle = "#e9ffff";
      ctx.lineWidth = Math.max(1, p.size * 0.9);
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(sx - p.vx * 0.02, sy - p.vy * 0.02);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffffff";
    } else if (p.spearOn) {
      ctx.shadowBlur = SETTINGS.glowBlur * 1.6;
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#e9ffff";
    }
    ctx.beginPath();
    ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
