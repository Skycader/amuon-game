// Анимация: что именно рубит катана — деревья, столбы, скамейки (парки)
// и баки, дроны, оборудование на крышах (хлам). Продолжение katanaHits.js.

function ktHitPark(s, box, frac) {
  const K = SETTINGS.katana;
  const P = SETTINGS.parks;
  const R = K.hitR;
  const gy = GROUND_Y();
  const speed = 2400;
  let hits = 0;

  // деревья: рубим на высоте разреза
  for (let i = 0; i < treeList.length; i++) {
    const t = treeList[i];
    if (t.cd > 0) continue;
    const ext = Math.max(t.r * 1.1, TREE_TW);
    if (t.x + ext < box.minX || t.x - ext > box.maxX) continue;
    let best = -1;
    if (t.crown) best = ktSegCircle(s.x0, s.y0, s.x1, s.y1, t.x, gy - t.h, t.r * 1.05 + R);
    const tt = ktSegRect(s.x0, s.y0, s.x1, s.y1, t.x - TREE_TW / 2 - R, gy - t.top - R, t.x + TREE_TW / 2 + R, gy);
    if (tt >= 0 && (best < 0 || tt < best)) best = tt;
    if (best < 0) continue;
    const h = s.at(best);
    hits++;
    t.shake = 1;
    if (t.crown) shedLeaves(t, 4, h[0], h[1], s.dirX * speed, s.dirY * speed);
    chopTree(t, gy - h[1], s.dirX, s.dirY, speed);
  }

  // фонари и опоры ЛЭП
  for (let i = 0; i < postList.length; i++) {
    const q = postList[i];
    if (q.cd > 0) continue;
    const hw = Math.max(q.w, 8) / 2 + R;
    if (q.x + hw < box.minX || q.x - hw > box.maxX) continue;
    const t = ktSegRect(s.x0, s.y0, s.x1, s.y1, q.x - hw, gy - q.top - R, q.x + hw, gy);
    if (t < 0) continue;
    const h = s.at(t);
    hits++;
    q.shake = 1;
    chopPost(q, gy - h[1], s.dirX, s.dirY, speed);
  }

  // скамейки
  for (let i = 0; i < benchList.length; i++) {
    const b = benchList[i];
    if (b.dead || playerStandsOnBench(b)) continue;
    const hw = BENCH_W / 2 + R;
    if (b.x + hw < box.minX || b.x - hw > box.maxX) continue;
    const t = ktSegRect(s.x0, s.y0, s.x1, s.y1, b.x - hw, gy - BENCH_H - 22 - R, b.x + hw, gy + R);
    if (t < 0) continue;
    hits++;
    b.shake = 1;
    sfx.hit("wood", b.x, 1);
    b.dmg += P.bench.hp * frac;
    if (b.dmg >= P.bench.hp) breakBench(b, s.dirX, s.dirY, speed);
  }
  return hits;
}

function ktHitProps(s, box, frac) {
  const K = SETTINGS.katana;
  const R = K.hitR;
  let hits = 0;

  // баки, мешки, смятые баки
  for (let i = 0; i < props.length; i++) {
    const b = props[i];
    const rr = b.r * 0.92 + R;
    if (b.x < box.minX - rr || b.x > box.maxX + rr || b.y < box.minY - rr || b.y > box.maxY + rr) continue;
    if (b.type === "bin" && playerStandsOn(b)) continue;
    const t = ktSegCircle(s.x0, s.y0, s.x1, s.y1, b.x, b.y, rr);
    if (t < 0) continue;
    const h = s.at(t);
    hits++;
    const c = SETTINGS.props[b.type];
    b.vx += s.dirX * K.propPunch;
    b.vy += s.dirY * K.propPunch - 120;
    b.spin += (((h[0] - b.x) * s.dirY - (h[1] - b.y) * s.dirX) / b.rg2) * K.propPunch * 0.3;
    b.asleep = false;
    b.sleepT = 0;
    b.hitX = h[0];
    b.hitY = h[1];
    b.hitN = 1;
    if (b.type !== "wreck") b.dmg += c.hp * frac;
    sfx.hit(b.type, b.x, 1);
  }

  // дроны: разрубаются на крупные детали
  const D = SETTINGS.drones;
  const da = D.size * D.hitRadius * 1.1 + R;
  const db = D.size * D.hitRadius * 0.44 + R;
  for (let i = 0; i < drones.length; i++) {
    const d = drones[i];
    if (d.dead || d.pierce || d.x + da < box.minX || d.x - da > box.maxX) continue;
    const t = ktSegCircle((s.x0 - d.x) / da, (s.y0 - d.y) / db, (s.x1 - d.x) / da, (s.y1 - d.y) / db, 0, 0, 1);
    if (t < 0) continue;
    hits++;
    d.pierce = { x: s.dirX, y: s.dirY };
    d.hitN = 1;
    sfx.hit("drone", d.x, 1);
  }

  // оборудование на крышах
  for (let i = 0; i < roofGear.length; i++) {
    const g = roofGear[i];
    if (g.dead) continue;
    const gx = g.b.x + g.ox;
    const hw = g.w / 2 + R;
    if (gx + hw < box.minX || gx - hw > box.maxX) continue;
    const t = ktSegRect(s.x0, s.y0, s.x1, s.y1, gx - hw, g.b.y - g.h - R, gx + hw, g.b.y + R);
    if (t < 0) continue;
    const h = s.at(t);
    hits++;
    const c = SETTINGS.roofGear[g.type];
    g.dmg += c.hp * frac * K.gearMult;
    g.hitX = h[0];
    g.hitY = h[1];
    g.shake = 1;
    g.kick = (g.kick || 0) + s.dirX * 0.5;
    gearSpark(h[0], h[1], 3, 420);
    sfx.hit("gear", gx, 1);
  }
  return hits;
}
