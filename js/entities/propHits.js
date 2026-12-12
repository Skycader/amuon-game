function playerStandsOn(b) {
  if (player.vy < -50) return false;
  const lid = b.y - b.h / 2;
  const cx = player.x + player.w / 2;
  return (
    Math.abs(cx - b.x) <= b.w / 2 + 6 &&
    Math.abs(player.y + player.h - lid) < 14
  );
}

// удары частиц роя по предметам: импульс + урон
function propParticleHits() {
  const P = SETTINGS.props;
  for (let bi = 0; bi < props.length; bi++) {
    const b = props[bi];
    if (Math.abs(b.x - player.x) > 3600) continue;
    const c = P[b.type];
    // бак, на котором стоит игрок, рой не трогает (иначе выбьет опору)
    if (b.type === "bin" && playerStandsOn(b)) continue;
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
      if (b.type === "bin" || b.type === "wreck") {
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
      sfx.hit(b.type, b.x, sp / 2200);
      if (sp > c.dmgMinSpeed) b.dmg += (sp - c.dmgMinSpeed) * c.dmgK;
    }
  }
}
