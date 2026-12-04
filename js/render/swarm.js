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
    ctx.beginPath();
    ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}


