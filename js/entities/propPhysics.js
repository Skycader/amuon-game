// ---- физика баков и мешков: твёрдые тела с вращением ----
// Тело: масса 1, момент инерции rg2. Контакты — вершины против поверхностей
// (земля / крыши / террасы) с импульсами отскока и трением.

function updateProps(dt) {
  const surfaces = solidSurfaces();
  propParticleHits();
  for (let i = props.length - 1; i >= 0; i--) {
    const b = props[i];
    if (b.type === "wreck") {
      // смятый бак живёт ограниченное время и плавно испаряется
      b.life -= dt;
      if (b.life <= 0) {
        props.splice(i, 1);
        continue;
      }
      advanceCrush(b, dt);
    }
    if (b.asleep) continue;
    const sp = Math.hypot(b.vx, b.vy) + Math.abs(b.spin) * b.r;
    const n = Math.min(6, Math.max(1, Math.ceil((sp * dt) / 10)));
    const h = dt / n;
    for (let s = 0; s < n; s++) stepProp(b, h, surfaces);
    if (b.type !== "wreck" && b.dmg >= SETTINGS.props[b.type].hp) {
      shatterProp(b);
    }
  }
  updateJunk(dt, surfaces);
}

function stepProp(b, h, surfaces) {
  const P = SETTINGS.props;
  b.vy += P.gravity * h;
  const drag = Math.exp(-P.airDrag * h);
  b.vx *= drag;
  b.vy *= drag;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > P.maxSpeed) {
    b.vx *= P.maxSpeed / sp;
    b.vy *= P.maxSpeed / sp;
  }
  b.spin = Math.max(-P.maxSpin, Math.min(P.maxSpin, b.spin));
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.rot += b.spin * h;

  // границы мира
  if (b.x < 30) {
    b.x = 30;
    b.vx = Math.abs(b.vx) * 0.4;
  } else if (b.x > WORLD_W - 30) {
    b.x = WORLD_W - 30;
    b.vx = -Math.abs(b.vx) * 0.4;
  }

  // кандидаты-поверхности рядом с телом
  const cand = [];
  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    if (s.x > b.x + b.r || s.x + s.w < b.x - b.r) continue;
    if (s.y < b.y - b.r - 40 || s.y > b.y + b.r + 80) continue;
    cand.push(s);
  }

  const hit = { contact: false, impact: 0, x: b.x, y: b.y };
  for (let iter = 0; iter < 3; iter++) resolveContacts(b, h, cand, hit);

  b.contact = hit.contact;
  if (!hit.contact) {
    b.sleepT = 0;
    return;
  }
  b.vx *= Math.exp(-P.rollDrag * h);
  b.spin *= Math.exp(-P.spinDrag * h);
  const c = P[b.type];
  if (hit.impact > c.impactMin) {
    b.dmg += (hit.impact - c.impactMin) * c.impactK;
    b.hitX = hit.x;
    b.hitY = hit.y;
    b.hitN = 1;
  }
  // засыпание: стоит и почти не двигается
  if (Math.hypot(b.vx, b.vy) < P.sleepSpeed && Math.abs(b.spin) < 1.2) {
    b.sleepT += h;
    if (b.sleepT > 0.4) {
      b.asleep = true;
      b.vx = b.vy = b.spin = 0;
    }
  } else b.sleepT = 0;
}

// вершины тела против поверхностей: импульс отскока + трение
function resolveContacts(b, h, cand, hit) {
  const P = SETTINGS.props;
  const cs = Math.cos(b.rot);
  const sn = Math.sin(b.rot);
  for (let k = 0; k < b.verts.length; k++) {
    const v = b.verts[k];
    const rx = cs * v.x - sn * v.y;
    const ry = sn * v.x + cs * v.y;
    const wx = b.x + rx;
    const wy = b.y + ry;
    for (let c = 0; c < cand.length; c++) {
      const s = cand[c];
      if (wx < s.x || wx > s.x + s.w || wy < s.y) continue;
      const ground = s.kind === "ground";
      if (!ground && wy > s.y + 26) continue;
      const vyv = b.vy + b.spin * rx;
      if (!ground && (vyv < 0 || wy - vyv * h > s.y + 6)) continue;

      hit.contact = true;
      b.y -= (wy - s.y) * 0.6;
      if (vyv <= 0) continue; // вершина уже уходит от поверхности
      const e = vyv > P.bounceMinSpeed ? b.e : 0;
      const den = 1 + (rx * rx) / b.rg2;
      const j = ((1 + e) * vyv) / den;
      b.vy -= j;
      b.spin -= (j * rx) / b.rg2;
      if (vyv > hit.impact) {
        hit.impact = vyv;
        hit.x = wx;
        hit.y = s.y;
      }
      // трение (по касательной)
      const vt = b.vx - b.spin * ry;
      let jt = -vt / (1 + (ry * ry) / b.rg2);
      const lim = P.friction * j;
      jt = Math.max(-lim, Math.min(lim, jt));
      b.vx += jt;
      b.spin -= (ry * jt) / b.rg2;
    }
  }
}
