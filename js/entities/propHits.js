// удары частиц роя по предметам: импульс + урон
function propParticleHits() {
  const P = SETTINGS.props;
  for (let bi = 0; bi < props.length; bi++) {
    const b = props[bi];
    if (Math.abs(b.x - player.x) > 3600) continue;
    const c = P[b.type];
    const cs = Math.cos(b.rot);
    const sn = Math.sin(b.rot);
    const reach = b.r + 6;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.mode !== "follow") continue;
      const dx = p.x - b.x;
      if (dx > reach || dx < -reach) continue;
      const dy = p.y - b.y;
      if (dy > reach || dy < -reach) continue;
      let inside;
      if (b.type === "bin") {
        const lx = cs * dx + sn * dy;
        const ly = -sn * dx + cs * dy;
        inside =
          Math.abs(lx) <= b.w / 2 + p.size && Math.abs(ly) <= b.h / 2 + p.size;
      } else {
        inside = dx * dx + dy * dy <= (b.r + p.size) * (b.r + p.size);
      }
      if (!inside) continue;

      const rvx = p.vx - b.vx;
      const rvy = p.vy - b.vy;
      const sp = Math.hypot(rvx, rvy);
      if (sp < P.minHitSpeed) continue;

      const dvx = rvx * c.kick;
      const dvy = rvy * c.kick;
      b.vx += dvx;
      b.vy += dvy;
      b.spin += ((dx * dvy - dy * dvx) / b.rg2) * 0.5;
      p.vx -= rvx * P.particleRecoil;
      p.vy -= rvy * P.particleRecoil;
      b.asleep = false;
      b.sleepT = 0;
      b.hitX = p.x;
      b.hitY = p.y;
      b.hitN = 1;
      if (sp > c.dmgMinSpeed) b.dmg += (sp - c.dmgMinSpeed) * c.dmgK;
    }
  }
}
