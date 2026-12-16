// ---- эффекты скорости (>80 км/ч): грунт вылетает из-под ног + ветер ----
const speedFx = { k: 0, acc: 0, lines: [] };

function playerKmh() {
  return Math.hypot(player.vx, player.vy) * CITY_M_PER_PX * 3.6;
}

function updateSpeedFx(dt) {
  const S = SETTINGS.speedFx;
  const kmh = playerKmh();
  const want = audioCfg.speedFx
    ? Math.max(0, Math.min(1, (kmh - S.fromKmh) / (S.fullKmh - S.fromKmh)))
    : 0;
  speedFx.k += (want - speedFx.k) * (1 - Math.exp(-6 * dt));
  if (speedFx.k < 0.01) {
    speedFx.lines.length = 0;
    return;
  }

  // грунт или асфальт выдёргивается из-под ног (только на земле, не в воде)
  if (player.onGround && !pond.on && Math.abs(player.vx) > 50) {
    speedFx.acc += dt * S.chunkRate * speedFx.k;
    const surf = surfaceAtFeet();
    const feet = feetPos();
    const dir = Math.sign(player.vx) || 1;
    while (speedFx.acc >= 1) {
      speedFx.acc -= 1;
      spawnSurfaceChunks(surf.kind, feet.x - dir * 6, surf.y, 0.5 + 0.5 * speedFx.k, -dir * 0.8, -1, "takeoff");
    }
  }

  // линии ветра (экранное пространство): летят против движения
  const L = speedFx.lines;
  const vx = player.vx;
  const vy = player.vy;
  const sp = Math.hypot(vx, vy) || 1;
  const want_n = Math.round(S.lines * speedFx.k);
  while (L.length < want_n) {
    L.push({ x: Math.random() * VW, y: Math.random() * VH, len: 0.5 + Math.random(), a: 0.3 + Math.random() * 0.5, v: 0.7 + Math.random() * 0.8 });
  }
  if (L.length > want_n) L.length = want_n;
  const dx = -vx / sp;
  const dy = -vy / sp;
  const mv = (900 + sp * 0.8) * dt;
  for (const l of L) {
    l.x += dx * mv * l.v;
    l.y += dy * mv * l.v;
    if (l.x < -200) l.x += VW + 400;
    else if (l.x > VW + 200) l.x -= VW + 400;
    if (l.y < -200) l.y += VH + 400;
    else if (l.y > VH + 200) l.y -= VH + 400;
  }
}
