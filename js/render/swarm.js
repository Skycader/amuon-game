function drawSwarm() {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -10 || sx > VW + 10 || sy < -10 || sy > VH + 10) continue;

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
    const streakK = p.fistOn && barrageBlend > 0.3 ? SETTINGS.barrage.streak : p.katW > 0.3 ? SETTINGS.katana.streak : 0;
    if (streakK > 0) {
      // смазанный след быстрого удара
      const mx = p.x - p.prevX;
      const my = p.y - p.prevY;
      if (mx * mx + my * my > 25) {
        const k = streakK;
        ctx.strokeStyle = SETTINGS.particleColor;
        ctx.lineWidth = p.size * 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - mx * k, sy - my * k);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}


