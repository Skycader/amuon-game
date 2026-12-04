// Анимация: возврат оставшихся на земле частиц к герою.
function recallSwarm() {
  const cx = player.x + player.w * 0.5;
  const cy = player.y + 8;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.mode === "ground") {
      const dx = cx - p.x;
      const dy = cy - p.y;
      const d = Math.hypot(dx, dy) || 1;
      // сразу трогаются с пола, без паузы и без резкого телепорта
      p.vx += (dx / d) * 200 + player.vx * 0.3;
      p.vy += (dy / d) * 200 + player.vy * 0.3;
    }
    p.mode = "follow";
    p.catching = false;
  }
}
