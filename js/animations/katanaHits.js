// Анимация: попадания невидимого клинка катаны. Клинок — отрезок (разрез
// шквала или длинный рез ПКМ); он разрубает всё на пути: деревья и столбы —
// на высоте разреза (ствол падает, остаётся пень), скамейки, баки, дронов,
// оборудование на крышах; обломки отбрасывает. Попадание считается
// геометрией отрезка, а не скоростью частиц.

// отрезок против круга: параметр t ближайшей точки или -1
function ktSegCircle(x0, y0, x1, y1, cx, cy, r) {
  const sx = x1 - x0;
  const sy = y1 - y0;
  const l2 = sx * sx + sy * sy;
  let t = l2 > 1e-9 ? ((cx - x0) * sx + (cy - y0) * sy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  const qx = x0 + sx * t - cx;
  const qy = y0 + sy * t - cy;
  return qx * qx + qy * qy <= r * r ? t : -1;
}

// отрезок против прямоугольника (Лианг-Барски): параметр входа или -1
function ktSegRect(x0, y0, x1, y1, l, tp, r, b) {
  let t0 = 0;
  let t1 = 1;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const p = [-dx, dx, -dy, dy];
  const q = [x0 - l, r - x0, y0 - tp, b - y0];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return -1;
    } else {
      const u = q[i] / p[i];
      if (p[i] < 0) {
        if (u > t1) return -1;
        if (u > t0) t0 = u;
      } else {
        if (u < t0) return -1;
        if (u < t1) t1 = u;
      }
    }
  }
  return t0;
}

// клинок прошёл отрезок (x0,y0)->(x1,y1); frac — доля прочности за попадание.
// Возвращает число задетых целей.
function katanaHitSeg(x0, y0, x1, y1, frac) {
  const K = SETTINGS.katana;
  const R = K.hitR;
  const sx = x1 - x0;
  const sy = y1 - y0;
  const sl = Math.hypot(sx, sy);
  if (sl < 0.01) return 0;
  const dirX = sx / sl;
  const dirY = sy / sl;
  const box = {
    minX: Math.min(x0, x1) - R,
    maxX: Math.max(x0, x1) + R,
    minY: Math.min(y0, y1) - R,
    maxY: Math.max(y0, y1) + R,
  };
  const at = (t) => [x0 + sx * t, y0 + sy * t];
  const seg = { x0, y0, x1, y1, dirX, dirY, at };
  let hits = ktHitJunk(seg, box);
  hits += ktHitPark(seg, box, frac);
  hits += ktHitProps(seg, box, frac);
  return hits;
}

// хлам и обломки: отлетают по ходу клинка (hits не считаем)
function ktHitJunk(s, box) {
  const K = SETTINGS.katana;
  for (let i = 0; i < junk.length; i++) {
    const j = junk[i];
    if (j.kind === "spark" || j.kind === "log" || j.kcd > 0) continue;
    const rr = K.hitR + j.r;
    if (j.x < box.minX - rr || j.x > box.maxX + rr || j.y < box.minY - rr || j.y > box.maxY + rr) continue;
    const t = ktSegCircle(s.x0, s.y0, s.x1, s.y1, j.x, j.y, rr);
    if (t < 0) continue;
    j.kcd = 0.08;
    const m = K.junkKick * (0.6 + Math.random() * 0.7);
    const h = s.at(t);
    kickJunk(j, s.dirX * m + (Math.random() - 0.5) * 300, s.dirY * m - 100 - Math.random() * 260, h[0], h[1]);
  }
  return 0;
}
