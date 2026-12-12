// удары роя по лежащему и летящему хламу: быстрая частица будит обломок
// (grounded снимается) и передаёт ему импульс и вращение
function kickJunk(j, vx, vy, hx, hy, spinLim) {
  const J = SETTINGS.props.junk;
  const lim = spinLim || (j.kind === "plank" ? 14 : 40);
  j.grounded = false;
  j.settleTo = undefined;
  j.vx = vx;
  j.vy = vy;
  const arm = j.x - hx;
  j.spin = Math.max(-lim, Math.min(lim, (arm * vy - (j.y - hy) * vx) * 0.002 + (Math.random() - 0.5) * 14));
  const sp = Math.hypot(j.vx, j.vy);
  if (sp > J.maxSpeed) {
    j.vx *= J.maxSpeed / sp;
    j.vy *= J.maxSpeed / sp;
  }
}

function junkParticleHits(dt) {
  const J = SETTINGS.props.junk;
  const P = SETTINGS.parks;
  for (let i = 0; i < junk.length; i++) {
    const j = junk[i];
    if (j.kcd > 0) j.kcd -= dt;
    if (j.kind === "spark" || j.kind === "log" || Math.abs(j.x - player.x) > 900) continue;
    const leaf = j.kind === "leaf";
    const minSp = leaf ? P.leafHitMinSpeed : J.hitMinSpeed;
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
      const kk = leaf ? 1.25 : J.hitKick;
      kickJunk(
        j,
        j.vx + (p.vx - j.vx) * kk + (leaf ? (Math.random() - 0.5) * 220 : 0),
        j.vy + (p.vy - j.vy) * kk - (leaf ? 40 + Math.random() * 160 : 60),
        p.x,
        p.y,
      );
      break;
    }
  }
}

// брёвна и доски: прямоугольник len × w, длина вдоль локальной оси X.
// Нижняя точка зависит от угла: стоя — половина длины, лёжа — половина толщины
function logBottom(p) {
  return (p.len / 2) * Math.abs(Math.sin(p.rot)) + (p.w / 2) * Math.abs(Math.cos(p.rot));
}

// ближайший «лежачий» угол — кратный PI (длина горизонтально)
function flatTarget(p) {
  return Math.round(p.rot / Math.PI) * Math.PI;
}

// спиленный ствол падает как дерево: поворот вокруг пня (pivot), ускорение от
// тяжести, одно-два глухих касания земли и покой. Рой и частицы его не трогают.
function stepLog(p, dt, gy) {
  const L = p.len;
  const maxA = Math.PI * 0.98;
  p.om += Math.min(40, (SETTINGS.props.junk.gravity * 1.5 * Math.sin(p.ang)) / L + 1.2) * dt;
  p.om = Math.min(p.om, 7);
  p.ang += p.om * dt;
  const cosEnd = (p.py - gy + p.w / 2) / L; // конец касается земли
  if (cosEnd < 1 && p.ang > Math.acos(Math.max(-1, cosEnd)) || p.ang > maxA) {
    p.ang = Math.min(maxA, Math.acos(Math.max(-1, Math.min(1, cosEnd))));
    if (p.om > 2.4) {
      p.om *= -0.2;
      p.hits = (p.hits || 0) + 1;
      if (p.hits === 1) logThud(p);
    } else {
      p.om = 0;
      p.grounded = true;
    }
  }
  const dx = p.side * Math.sin(p.ang);
  const dy = -Math.cos(p.ang);
  p.x = p.px + (dx * L) / 2;
  p.y = p.py + (dy * L) / 2;
  p.rot = Math.atan2(dy, dx);
}

// лист планирует: падает с небольшой предельной скоростью, дрейфует и покачивается
function stepLeaf(p, dt, surfaces, gy) {
  const P = SETTINGS.parks;
  p.t += dt;
  const k = Math.exp(-P.leafDrag * dt);
  p.vx *= k;
  p.vy = P.leafFall + (p.vy - P.leafFall) * k;
  const ph = p.t * 4.5 + p.ph;
  const prevBottom = p.y + p.rb;
  p.x += (p.vx + Math.sin(ph) * p.fl) * dt;
  p.y += p.vy * (0.78 + 0.22 * Math.cos(ph * 1.7)) * dt;
  p.rot = p.rot0 + Math.sin(ph) * 0.9;
  if (p.x < 10 || p.x > WORLD_W - 10) {
    p.x = Math.max(10, Math.min(WORLD_W - 10, p.x));
    p.vx *= -0.4;
  }
  let land = null;
  if (p.y + p.rb >= gy) {
    land = gy;
  } else {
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
    p.vx = p.vy = p.spin = 0;
    p.grounded = true;
  }
}

// обломки: треугольники и кружки, живут junk.life сек и плавно испаряются
function updateJunk(dt, surfaces) {
  const J = SETTINGS.props.junk;
  junkParticleHits(dt);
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
    if (p.kind === "leaf") {
      stepLeaf(p, dt, surfaces, gy);
      continue;
    }
    if (p.kind === "log") {
      stepLog(p, dt, gy);
      continue;
    }

    const flat = p.kind === "log" || p.kind === "plank";
    const prevBottom = p.y + p.rb;
    p.vy += J.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.settleTo !== undefined) p.spin = (p.settleTo - p.rot) * 10;
    p.rot += p.spin * dt;
    if (flat) p.rb = logBottom(p);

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
      if (flat) {
        // доски и брёвна ложатся плашмя
        if (p.settleTo === undefined) p.settleTo = flatTarget(p);
      } else {
        p.spin *= 0.6;
      }
      const settled = p.settleTo === undefined || Math.abs(p.settleTo - p.rot) < 0.06;
      if (Math.abs(p.vy) < 60 && Math.abs(p.vx) < 40 && settled) {
        p.vx = p.vy = p.spin = 0;
        if (p.settleTo !== undefined) {
          p.rot = p.settleTo;
          p.rb = logBottom(p);
          p.y = land - p.rb;
        }
        p.grounded = true;
      }
    }
  }
}
