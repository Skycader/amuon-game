// ---- плавание в омуте: тело направлено и плывёт к курсору ----
function updateSwim(dt) {
  const P = SETTINGS.pond;
  updateAimFromCursor();
  pond.t += dt;

  // плавное погружение с земли: управление остаётся, герой мягко уходит вниз
  let sinkVy = null;
  if (pond.swamp) {
    pond.sinkT += dt;
    const u = Math.min(1, pond.sinkT / P.swampTime);
    sinkVy = P.swampSpeed * (0.25 + 0.75 * smootherstep(u)); // ease-in, без брызг
    if (Math.random() < dt * 6) {
      addBubble(player.x + player.w / 2 + (Math.random() - 0.5) * 16, pond.top + 4, 1 + Math.random() * 2);
    }
  }

  // тяга: A/D, W или SPACE — плыть туда, куда смотрит курсор; S — глубже
  const thrust =
    keys.left || keys.right || keys.pulse || keys.jump || keys.sprint;
  const base = P.speed * (keys.sprint ? P.sprintMult : 1);
  const sp = keys.sprint ? boostedSpeed(base) : base;
  let tvx = 0;
  let tvy = Math.sin(pond.t * 1.7) * 8; // лёгкое покачивание
  if (thrust) {
    tvx = Math.cos(player.aimAngle) * sp;
    tvy += Math.sin(player.aimAngle) * sp;
  }
  if (keys.down) tvy += sp * 0.5;
  // при погружении вертикаль задаёт трясина; вверх выплыть нельзя, пока не ушёл
  if (sinkVy !== null) tvy = Math.max(tvy, sinkVy);
  const k = Math.min(1, P.accel * dt);
  player.vx += (tvx - player.vx) * k;
  player.vy += (tvy - player.vy) * k;

  player.x += player.vx * dt;
  player.x = Math.max(WORLD_L + 8, Math.min(WORLD_R - player.w - 8, player.x));
  player.y += player.vy * dt;

  // тело плавно разворачивается к курсору
  let da = player.aimAngle - pond.ang;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  pond.ang += da * Math.min(1, P.turnRate * dt);

  const spd = Math.hypot(player.vx, player.vy);
  pond.stroke += dt * (thrust ? 7 + spd * 0.012 : 2.2);

  // шлейф пузырей за пловцом
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  if (pond.sub && spd > 70 && Math.random() < dt * 22) {
    addBubble(
      cx - Math.cos(pond.ang) * 16 + (Math.random() - 0.5) * 6,
      cy - Math.sin(pond.ang) * 16 + (Math.random() - 0.5) * 6,
      0.8 + Math.random() * 2,
    );
  }

  // погрузился целиком → касание верхней границы = выход на берег
  if (cy > pond.top + 30) {
    pond.sub = true;
    if (pond.swamp) {
      pond.swamp = false;
      pond.ang = -Math.PI / 2; // поза без скачка: голова вверх, потом к курсору
    }
  }
  if (pond.sub && cy < pond.top + 14) exitPond();
}
