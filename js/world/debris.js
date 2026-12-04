// chunk (асфальт/крыша) — живут ~30с и гаснут
const debris = [];

function trimDebris() {
  const max = SETTINGS.surfaceBreak.maxChunks;
  if (debris.length <= max) return;
  // выкидываем самые старые chunk'и первыми
  let need = debris.length - max;
  for (let i = 0; i < debris.length && need > 0; ) {
    if (debris[i].kind === "chunk") {
      debris.splice(i, 1);
      need--;
    } else i++;
  }
  while (debris.length > max) debris.shift();
}

function updateDebris(dt) {
  const gy = GROUND_Y();
  const d = SETTINGS.debris;
  for (let i = debris.length - 1; i >= 0; i--) {
    const p = debris[i];
    if (p.life != null) {
      p.life -= dt;
      if (p.life <= 0) {
        debris.splice(i, 1);
        continue;
      }
    }

    if (!p.grounded) {
      p.vy += d.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;

      // земля
      if (p.y + p.size >= gy) {
        p.y = gy - p.size;
        p.vy *= -d.bounce;
        p.vx *= d.friction;
        p.spin *= 0.7;
        if (Math.abs(p.vy) < 40 && Math.abs(p.vx) < 30) {
          p.vy = 0;
          p.vx = 0;
          p.spin = 0;
          p.grounded = true;
        }
      }

      // крыши / террасы
      if (!p.grounded && p.vy > 0) {
        for (let bi = 0; bi < buildings.length; bi++) {
          const b = buildings[bi];
          if (p.x < b.x - 4 || p.x > b.x + b.w + 4) continue;
          if (p.y + p.size >= b.y && p.y + p.size <= b.y + 18) {
            p.y = b.y - p.size;
            p.vy *= -d.bounce;
            p.vx *= d.friction;
            p.spin *= 0.65;
            if (Math.abs(p.vy) < 35 && Math.abs(p.vx) < 28) {
              p.vy = 0;
              p.vx = 0;
              p.spin = 0;
              p.grounded = true;
            }
            break;
          }
          for (let ti = 0; ti < b.terraces.length; ti++) {
            const fl = b.terraces[ti];
            const ty = gy - fl * FLOOR_H;
            const { lx, ledgeW } = terraceLedge(b, ti);
            if (
              p.x > lx &&
              p.x < lx + ledgeW &&
              p.y + p.size >= ty &&
              p.y + p.size <= ty + 16
            ) {
              p.y = ty - p.size;
              p.vy *= -d.bounce;
              p.vx *= d.friction;
              break;
            }
          }
        }
      }
    } else if (p.kind === "chunk" && Math.abs(p.spin) > 0.01) {
      p.spin *= Math.exp(-3 * dt);
      p.rot += p.spin * dt;
    }

    if (p.kind === "chunk" && p.grounded && p.life != null) {
      const age = 1 - p.life / (p.maxLife || SETTINGS.surfaceBreak.life);
      p.settle = age;
    }
  }
}
