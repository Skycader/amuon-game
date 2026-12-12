// Физика дронов: патруль по лиссажу, удары частиц роя толкают и бьют,
// при достаточном уроне дрон разлетается на запчасти (см. droneBreak.js).

function droneRoute(d) {
  const gy = GROUND_Y();
  const tt = d.t;
  return {
    x: d.homeX + Math.sin(tt * d.fx + d.ph1) * d.ax,
    y: gy - d.alt + Math.sin(tt * d.fy + d.ph2) * d.ay,
  };
}

function droneParticleHits(d) {
  const D = SETTINGS.drones;
  const a = D.size * D.hitRadius * 1.1;
  const b = D.size * D.hitRadius * 0.44;
  const inertia = (D.size * 0.3) * (D.size * 0.3);
  let sparks = 0;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.mode !== "follow") continue;
    if (p.spearLife > 0) {
      // копьё: быстрая частица — проверяем отрезок пути за кадр (без туннелирования)
      const ax = (p.prevX - d.x) / (a + p.size);
      const ay = (p.prevY - d.y) / (b + p.size);
      const bx = (p.x - d.x) / (a + p.size);
      const by = (p.y - d.y) / (b + p.size);
      const sx = bx - ax;
      const sy = by - ay;
      const l2 = sx * sx + sy * sy;
      let t = l2 > 1e-9 ? -(ax * sx + ay * sy) / l2 : 0;
      t = Math.max(0, Math.min(1, t));
      const qx = ax + sx * t;
      const qy = ay + sy * t;
      if (qx * qx + qy * qy <= 1) {
        const sp = Math.hypot(p.vx, p.vy) || 1;
        d.pierce = { x: p.vx / sp, y: p.vy / sp };
        return;
      }
      continue;
    }
    const dx = p.x - d.x;
    if (dx > a + 4 || dx < -a - 4) continue;
    const dy = p.y - d.y;
    if (dy > b + 4 || dy < -b - 4) continue;
    const ex = dx / (a + p.size);
    const ey = dy / (b + p.size);
    if (ex * ex + ey * ey > 1) continue;

    const rvx = p.vx - d.vx;
    const rvy = p.vy - d.vy;
    const sp = Math.hypot(rvx, rvy);
    if (sp < D.minHitSpeed) continue;

    const dvx = rvx * D.kick;
    const dvy = rvy * D.kick;
    d.vx += dvx;
    d.vy += dvy;
    d.spin += ((dx * dvy - dy * dvx) / inertia) * 0.5;
    d.spin = Math.max(-D.maxSpin, Math.min(D.maxSpin, d.spin));
    p.vx -= rvx * D.recoil;
    p.vy -= rvy * D.recoil;
    d.hitN = 1;
    sfx.hit("drone", d.x, sp / 2200);
    if (sp > D.dmgMinSpeed) {
      d.dmg += (sp - D.dmgMinSpeed) * D.dmgK;
      d.hitVX += (rvx - d.hitVX) * 0.15;
      d.hitVY += (rvy - d.hitVY) * 0.15;
      if (sparks < 2 && Math.random() < 0.12) {
        sparks++;
        const life = 0.3 + Math.random() * 0.4;
        junk.push({
          kind: "spark",
          x: p.x,
          y: p.y,
          vx: d.vx + (Math.random() - 0.5) * 500,
          vy: d.vy - Math.random() * 300,
          rot: 0,
          spin: 0,
          r: 1.2 + Math.random() * 1.4,
          rb: 1.2,
          color: brPick(DRONE_SPARKS),
          life,
          fade: life,
          grounded: false,
          culled: false,
        });
      }
    }
  }
}

function updateDrones(dt) {
  const D = SETTINGS.drones;
  const gy = GROUND_Y();
  for (let i = 0; i < drones.length; i++) {
    const d = drones[i];
    if (d.dead) {
      d.timer -= dt;
      // новый дрон появляется вдали от игрока, чтобы не возникать на глазах
      if (d.timer <= 0 && Math.abs(player.x - d.homeX) > D.respawnFar) {
        d.dead = false;
        d.dmg = 0;
        d.placed = false;
        d.born = 0;
        d.hitVX = d.hitVY = 0;
      }
      continue;
    }
    d.t += dt;
    d.rotor += dt * (46 + (d.alt % 7));
    const r = droneRoute(d);
    if (!d.placed) {
      d.x = r.x;
      d.y = r.y;
      d.vx = d.vy = d.spin = d.rot = 0;
      d.placed = true;
    }
    d.born = Math.min(1, d.born + dt * 1.2);

    if (Math.abs(d.x - player.x) < 2600) droneParticleHits(d);

    d.vx += ((r.x - d.x) * D.spring - d.vx * D.damp) * dt;
    d.vy += ((r.y - d.y) * D.spring - d.vy * D.damp) * dt;
    const sp = Math.hypot(d.vx, d.vy);
    if (sp > D.maxSpeed) {
      d.vx *= D.maxSpeed / sp;
      d.vy *= D.maxSpeed / sp;
    }
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.x = Math.max(20, Math.min(WORLD_W - 20, d.x));

    // наклон по ходу движения; после удара — раскачка и возврат
    const lean = Math.max(-0.3, Math.min(0.3, d.vx * 0.0007));
    d.spin += ((lean - d.rot) * 42 - d.spin * 5) * dt;
    d.rot += d.spin * dt;

    d.hitN = Math.max(0, d.hitN - dt * 5);
    d.dmg = Math.max(0, d.dmg - D.regen * dt);

    // сильно выбитый вниз — разбивается о землю
    if (d.y > gy - D.size * 0.2 && d.vy > 350) d.dmg = D.hp;
    if (d.pierce) {
      // пробит копьём насквозь: 3–5 крупных деталей, без толчка и каши
      destroyDroneChunks(d, d.pierce.x, d.pierce.y);
      d.pierce = null;
      d.dead = true;
      d.timer = D.respawn;
    } else if (d.dmg >= D.hp) {
      destroyDrone(d);
      d.dead = true;
      d.timer = D.respawn;
    }
  }
}
