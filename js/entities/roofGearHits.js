// удары роя по оборудованию на крышах: урон от быстрых частиц, как у баков
function updateRoofGear(dt) {
  roofGearTime += dt;
  const P = SETTINGS.props;
  for (let gi = 0; gi < roofGear.length; gi++) {
    const g = roofGear[gi];
    if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 4);
    if (g.dead) continue;
    const gx = g.b.x + g.ox;
    if (Math.abs(gx - player.x) > 3600) continue;
    const c = SETTINGS.roofGear[g.type];
    const top = g.b.y - g.h;
    const bot = g.b.y;
    const hw = g.w / 2;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.mode !== "follow") continue;
      const dx = p.x - gx;
      if (dx > hw + p.size || dx < -hw - p.size) continue;
      if (p.y < top - p.size || p.y > bot + p.size) continue;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp < P.minHitSpeed) continue;
      p.vx -= p.vx * P.particleRecoil;
      p.vy -= p.vy * P.particleRecoil;
      g.hitX = p.x;
      g.hitY = p.y;
      g.shake = 1;
      sfx.hit("gear", gx, sp / 2200);
      if (sp > c.dmgMinSpeed) g.dmg += (sp - c.dmgMinSpeed) * c.dmgK;
    }
    if (g.dmg >= c.hp) breakGear(g);
  }
}
