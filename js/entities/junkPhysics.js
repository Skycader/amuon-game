// удары роя по лежащему и летящему хламу: быстрая частица будит обломок
// (grounded снимается) и передаёт ему импульс и вращение
function kickJunk(j, vx, vy, hx, hy) {
  const J = SETTINGS.props.junk;
  j.grounded = false;
  j.vx = vx;
  j.vy = vy;
  const arm = j.x - hx;
  j.spin = Math.max(-40, Math.min(40, (arm * vy - (j.y - hy) * vx) * 0.002 + (Math.random() - 0.5) * 14));
  const sp = Math.hypot(j.vx, j.vy);
  if (sp > J.maxSpeed) {
    j.vx *= J.maxSpeed / sp;
    j.vy *= J.maxSpeed / sp;
  }
}

function junkParticleHits() {
  const J = SETTINGS.props.junk;
  const minSp = J.hitMinSpeed;
  for (let i = 0; i < junk.length; i++) {
    const j = junk[i];
    if (j.kind === "spark" || Math.abs(j.x - player.x) > 900) continue;
    const rr = j.r + 5;
    for (let k = 0; k < particles.length; k++) {
      const p = particles[k];
      if (p.mode !== "follow") continue;
      const dx = p.x - j.x;
      if (dx > rr || dx < -rr) continue;
      const dy = p.y - j.y;
      if (dy > rr || dy < -rr) continue;
      const sp = Math.hypot(p.vx - j.vx, p.vy - j.vy);
      if (sp < minSp) continue;
      kickJunk(
        j,
        j.vx + (p.vx - j.vx) * J.hitKick,
        j.vy + (p.vy - j.vy) * J.hitKick - 60,
        p.x,
        p.y,
      );
      break;
    }
  }
}

// обломки: треугольники и кружки, живут junk.life сек и плавно испаряются
function updateJunk(dt, surfaces) {
  const J = SETTINGS.props.junk;
  junkParticleHits();
  const gy = GROUND_Y();
  for (let i = junk.length - 1; i >= 0; i--) {
    const p = junk[i];
    p.life -= dt;
    if (p.life <= 0) {
      junk[i] = junk[junk.length - 1];
      junk.pop();
      continue;
    }
    if (p.grounded) continue;

    const prevBottom = p.y + p.rb;
    p.vy += J.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;

    if (p.x < 10 || p.x > WORLD_W - 10) {
      p.x = Math.max(10, Math.min(WORLD_W - 10, p.x));
      p.vx *= -0.4;
    }

    let land = null;
    if (p.y + p.rb >= gy) {
      land = gy;
    } else if (p.vy > 0) {
      for (let s = 1; s < surfaces.length; s++) {
        const f = surfaces[s];
        if (p.x < f.x || p.x > f.x + f.w) continue;
        if (p.y + p.rb >= f.y && prevBottom <= f.y + 3) {
          land = f.y;
          break;
        }
      }
    }
    if (land !== null) {
      p.y = land - p.rb;
      p.vy *= -J.bounce;
      p.vx *= J.friction;
      p.spin *= 0.6;
      if (Math.abs(p.vy) < 60 && Math.abs(p.vx) < 40) {
        p.vx = p.vy = p.spin = 0;
        p.grounded = true;
      }
    }
  }
}
