// обломки: треугольники и кружки, живут junk.life сек и плавно испаряются
function updateJunk(dt, surfaces) {
  const J = SETTINGS.props.junk;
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
