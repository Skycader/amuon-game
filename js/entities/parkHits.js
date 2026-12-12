// удары по деревьям и скамейкам: копьё рубит дерево пополам на высоте
// пролёта, рой и кулаки копят урон и ломают дерево / скамейку

function parkTreeTest(t, x, y, pad) {
  const gy = GROUND_Y();
  if (t.crown) {
    const dx = x - t.x;
    const dy = y - (gy - t.h);
    const rr = t.r * 1.05 + pad;
    if (dx * dx + dy * dy <= rr * rr) return true;
  }
  return Math.abs(x - t.x) <= TREE_TW / 2 + pad && y >= gy - t.top - pad && y <= gy;
}

// столб (фонарь или опора ЛЭП): узкий ствол, по высоте до текущей вершины
function parkPostTest(q, x, y, pad) {
  const gy = GROUND_Y();
  const hw = Math.max(q.w, 8) / 2 + pad;
  return Math.abs(x - q.x) <= hw && y >= gy - q.top - pad && y <= gy;
}

function parkBenchTest(b, x, y, pad) {
  const gy = GROUND_Y();
  return (
    Math.abs(x - b.x) <= BENCH_W / 2 + pad &&
    y >= gy - BENCH_H - 22 - pad &&
    y <= gy + pad
  );
}

// на скамейке стоит игрок: рой её не трогает (иначе выбьет опору)
function playerStandsOnBench(b) {
  if (player.vy < -50) return false;
  const cx = player.x + player.w / 2;
  return (
    Math.abs(cx - b.x) <= BENCH_W / 2 + 6 &&
    Math.abs(player.y + player.h - (GROUND_Y() - BENCH_H)) < 14
  );
}

// копьё проходит насквозь: частица копья — отрезок пути за кадр
function parkSpearHit(p) {
  const gy = GROUND_Y();
  const dxs = p.x - p.prevX;
  const dys = p.y - p.prevY;
  const len = Math.hypot(dxs, dys);
  const steps = Math.min(10, Math.max(1, Math.ceil(len / 10)));
  const sp = len > 0 ? Math.hypot(p.vx, p.vy) : 0;
  const dirX = len > 0 ? dxs / len : 0;
  const dirY = len > 0 ? dys / len : 0;
  for (let i = 0; i < treeList.length; i++) {
    const t = treeList[i];
    if (t.cd > 0 || Math.abs(t.x - p.x) > t.r * 2 + len) continue;
    for (let s = 1; s <= steps; s++) {
      const x = p.prevX + (dxs * s) / steps;
      const y = p.prevY + (dys * s) / steps;
      if (!parkTreeTest(t, x, y, 3)) continue;
      chopTree(t, gy - y, dirX, dirY, sp);
      break;
    }
  }
  for (let i = 0; i < postList.length; i++) {
    const q = postList[i];
    if (q.cd > 0 || Math.abs(q.x - p.x) > 60 + len) continue;
    for (let s = 1; s <= steps; s++) {
      const x = p.prevX + (dxs * s) / steps;
      const y = p.prevY + (dys * s) / steps;
      if (!parkPostTest(q, x, y, 3)) continue;
      chopPost(q, gy - y, dirX, dirY, sp);
      break;
    }
  }
  for (let i = 0; i < benchList.length; i++) {
    const b = benchList[i];
    if (b.dead || Math.abs(b.x - p.x) > BENCH_W + len) continue;
    for (let s = 1; s <= steps; s++) {
      const x = p.prevX + (dxs * s) / steps;
      const y = p.prevY + (dys * s) / steps;
      if (!parkBenchTest(b, x, y, 3)) continue;
      breakBench(b, dirX, dirY, sp);
      break;
    }
  }
}

// накопленный урон: рубит дерево там, куда пришёлся последний удар
function treeDamage(t, amount, hx, hy, dirX, dirY, speed, shatter) {
  const P = SETTINGS.parks;
  if (t.cd > 0) return;
  if (shatter) {
    // кулаки: удар раз в fistTreeGap секунд, видны стадии, а не мгновенный взрыв
    if (t.hitCd > 0) return;
    t.hitCd = P.fistTreeGap;
    amount = (P.tree.hp / P.fistTreeHits) * 1.01;
    if (t.crown) shedLeaves(t, 14 + ((Math.random() * 10) | 0), hx, hy, dirX * speed, dirY * speed);
    for (let i = 0; i < 5; i++) {
      pkSplinter(t.x + (Math.random() - 0.5) * TREE_TW, hy, -dirX * 0.6 + (Math.random() - 0.5), -0.6, 380, 1.6);
    }
    sfx.hit("wood", t.x, 1);
  }
  t.dmg += amount;
  t.shake = 1;
  if (!shatter && t.crown && Math.random() < 0.6) {
    shedLeaves(t, 1 + ((Math.random() * 3) | 0), hx, hy, dirX * speed, dirY * speed);
  }
  if (t.dmg < P.tree.hp) return;
  if (shatter) shatterTree(t, dirX, dirY, speed);
  else chopTree(t, GROUND_Y() - hy, dirX, dirY, speed);
}

function postDamage(q, amount, hy, dirX, dirY, speed) {
  const P = SETTINGS.parks;
  if (q.cd > 0) return;
  q.dmg += amount;
  q.shake = 1;
  if (q.dmg >= P.post.hp) chopPost(q, GROUND_Y() - hy, dirX, dirY, speed);
}

function updateParks(dt) {
  const P = SETTINGS.parks;
  updateLeafRain(dt);
  for (let i = 0; i < treeList.length; i++) {
    const t = treeList[i];
    if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 2.4);
    if (t.cd > 0) t.cd -= dt;
    if (t.hitCd > 0) t.hitCd -= dt;
    // изредка с кроны срывается лист; только рядом с камерой
    if (t.crown && Math.abs(t.x - camera.x - VW / 2) < VW * 0.8 + 300) {
      t.leafAcc = (t.leafAcc || Math.random()) + dt * P.ambientLeafRate * (0.5 + t.r / (2.2 * CITY_PX_PER_M));
      if (t.leafAcc >= 1) {
        t.leafAcc -= 1;
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * t.r * 0.85;
        pkLeaf(
          t.x + Math.cos(a) * d,
          GROUND_Y() - t.h + Math.sin(a) * d * 0.8 + t.r * 0.2,
          (Math.random() - 0.5) * 60,
          Math.random() * 30,
          t.tone,
          P.ambientLeafLife,
        );
      }
    }
  }
  for (let i = 0; i < postList.length; i++) {
    const q = postList[i];
    if (q.shake > 0) q.shake = Math.max(0, q.shake - dt * 3);
    if (q.cd > 0) q.cd -= dt;
  }
  for (let i = 0; i < benchList.length; i++) {
    const b = benchList[i];
    if (b.shake > 0) b.shake = Math.max(0, b.shake - dt * 3);
  }

  // рой по деревьям и скамейкам
  const R = SETTINGS.props;
  for (let k = 0; k < particles.length; k++) {
    const p = particles[k];
    if (p.mode !== "follow") continue;
    if (p.spearLife > 0) {
      parkSpearHit(p);
      continue;
    }
    if (p.fistOn && barrageBlend > 0.3) continue; // кулаки бьют через parkBarrageStrike
    const sp = Math.hypot(p.vx, p.vy);
    if (sp < R.minHitSpeed) continue;
    for (let i = 0; i < treeList.length; i++) {
      const t = treeList[i];
      if (Math.abs(t.x - p.x) > t.r * 1.3) continue;
      if (!parkTreeTest(t, p.x, p.y, p.size)) continue;
      p.vx -= p.vx * R.particleRecoil;
      p.vy -= p.vy * R.particleRecoil;
      t.shake = 1;
      sfx.hit("wood", t.x, sp / 2200);
      if (sp > P.tree.dmgMinSpeed) {
        treeDamage(t, (sp - P.tree.dmgMinSpeed) * P.tree.dmgK, p.x, p.y, p.vx / sp, p.vy / sp, sp);
      }
    }
    for (let i = 0; i < postList.length; i++) {
      const q = postList[i];
      if (Math.abs(q.x - p.x) > 40 || !parkPostTest(q, p.x, p.y, p.size)) continue;
      p.vx -= p.vx * R.particleRecoil;
      p.vy -= p.vy * R.particleRecoil;
      q.shake = 1;
      sfx.hit("gear", q.x, sp / 2200);
      if (sp > P.post.dmgMinSpeed) postDamage(q, (sp - P.post.dmgMinSpeed) * P.post.dmgK, p.y, p.vx / sp, p.vy / sp, sp);
    }
    for (let i = 0; i < benchList.length; i++) {
      const b = benchList[i];
      if (b.dead || Math.abs(b.x - p.x) > BENCH_W) continue;
      if (!parkBenchTest(b, p.x, p.y, p.size) || playerStandsOnBench(b)) continue;
      p.vx -= p.vx * R.particleRecoil;
      p.vy -= p.vy * R.particleRecoil;
      b.shake = 1;
      sfx.hit("wood", b.x, sp / 2200);
      if (sp > P.bench.dmgMinSpeed) {
        b.dmg += (sp - P.bench.dmgMinSpeed) * P.bench.dmgK;
        if (b.dmg >= P.bench.hp) breakBench(b, p.vx / sp, p.vy / sp, sp);
      }
    }
  }
}

// кулаки шквала: touch(test) -> индекс точки пути, где тест сработал, или -1
function parkBarrageStrike(touch, hx, hy, x1, dirX, dirY, R) {
  const B = SETTINGS.barrage;
  const P = SETTINGS.parks;
  let hit = false;
  for (let i = 0; i < treeList.length; i++) {
    const t = treeList[i];
    if (Math.abs(t.x - x1) > t.r * 2 + 200) continue;
    const s = touch((x, y) => parkTreeTest(t, x, y, R));
    if (s < 0) continue;
    hit = true;
    sfx.hit("wood", t.x, 1);
    treeDamage(t, 0, hx[s], hy[s], dirX, dirY, B.punchProp, true);
  }
  for (let i = 0; i < postList.length; i++) {
    const q = postList[i];
    if (Math.abs(q.x - x1) > 260) continue;
    const s = touch((x, y) => parkPostTest(q, x, y, R));
    if (s < 0) continue;
    hit = true;
    sfx.hit("gear", q.x, 1);
    gearSpark(hx[s], hy[s], 3, 420);
    postDamage(q, P.post.hp * B.dmgFrac * P.fistPostMult, hy[s], dirX, dirY, B.punchProp);
  }
  for (let i = 0; i < benchList.length; i++) {
    const b = benchList[i];
    if (b.dead || Math.abs(b.x - x1) > BENCH_W + 200 || playerStandsOnBench(b)) continue;
    const s = touch((x, y) => parkBenchTest(b, x, y, R));
    if (s < 0) continue;
    hit = true;
    b.shake = 1;
    sfx.hit("wood", b.x, 1);
    b.dmg += P.bench.hp * B.dmgFrac * P.fistBenchMult;
    if (b.dmg >= P.bench.hp) breakBench(b, dirX, dirY, B.punchProp);
  }
  return hit;
}
