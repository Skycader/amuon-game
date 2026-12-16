// ---- физика персонажа: движение, прыжок, спрыгивание ----
function updatePlayer(dt) {
  if (pond.on) {
    updateSwim(dt);
    jumpWasDown = keys.jump;
    dropWasDown = keys.down;
    if (player.landFlash > 0) player.landFlash -= dt;
    return;
  }
  updateAimFromCursor();

  let ix = 0;
  if (keys.left) ix -= 1;
  if (keys.right) ix += 1;
  // facing задаёт курсор; A/D только двигают

  const jumpHeld = keys.jump; // SPACE = прыжок / парашют

  updateRunMovement(dt, ix);
  updateJump(dt, jumpHeld);
  updateDropThrough(dt);
  const chutePhys = updateParachuteState(dt, jumpHeld);
  applyVerticalForces(dt, ix, chutePhys);

  player.x += player.vx * dt;
  player.x = Math.max(WORLD_L + 8, Math.min(WORLD_R - player.w - 8, player.x));

  if (!pond.on) resolvePlayerCollisions(dt);
  if (player.landFlash > 0) player.landFlash -= dt;
}

function updateRunMovement(dt, ix) {
  const ch = SETTINGS.character;
  const baseSpeed = ch.speed * (keys.sprint ? ch.sprintMult : 1);
  const moveSpeed = keys.sprint ? boostedSpeed(baseSpeed) : baseSpeed;
  const targetVx = ix * moveSpeed;

  // В воздухе НЕ тянем vx к 0 — иначе парабола «ломается».
  // При парашюте горизонталь ниже отдельно.
  if (player.onGround) {
    // на скорости выше обычного спринта — накат: тормозим плавно, а не мгновенно
    const cruise = ch.speed * ch.sprintMult * 1.05;
    let rate = 14;
    if (Math.abs(player.vx) > cruise && Math.abs(targetVx) < Math.abs(player.vx)) {
      rate = 0.9; // инерция
      if (ix !== 0 && Math.sign(ix) !== Math.sign(player.vx)) rate += 1.8; // упор в обратную сторону
      if (keys.down) rate += 0.8;
    }
    player.vx += (targetVx - player.vx) * Math.min(1, rate * dt);
  } else if (ix !== 0 && chuteTimer < SETTINGS.parachute.formTime) {
    player.vx += ix * moveSpeed * ch.airControl * 2.2 * dt;
  }

  // фаза бега
  if (player.onGround && Math.abs(player.vx) > 25 && Math.abs(ix) > 0) {
    player.runPhase += dt * (10 + Math.abs(player.vx) * 0.045);
  } else if (player.onGround) {
    const snap = Math.round(player.runPhase / Math.PI) * Math.PI;
    player.runPhase += (snap - player.runPhase) * Math.min(1, 12 * dt);
  }
}

function updateJump(dt, jumpHeld) {
  const ch = SETTINGS.character;

  if (jumpHeld && !jumpWasDown) {
    jumpHoldT = 0;
    jumpStartedGround = player.onGround;
  }
  // заряд прыжка: пробел на земле. Первые tapTime сек заряда нет — это тап
  // (обычный небольшой прыжок), а не прицельный выстрел роем
  if (jumpHeld && player.onGround && jumpStartedGround) {
    jumpHoldT += dt;
    if (jumpHoldT > ch.tapTime) {
      jumpCharge = Math.min(1, (jumpHoldT - ch.tapTime) / ch.chargeTime);
    }
  }

  // тап: отпустили до tapTime — хоп вверх, горизонталь сохраняется
  if (
    jumpWasDown &&
    !jumpHeld &&
    player.onGround &&
    jumpStartedGround &&
    jumpCharge <= 0.02
  ) {
    sfx.jump(0.12);
    landFx.phase = "idle";
    landFx.t = 0;
    landFx.impact = 0;
    player.vy = -ch.hopSpeed;
    player.onGround = false;
    wasAirborne = true;
    chuteOpen = 0;
    jumpCharge = 0;
  }

  // отпускание — баллистический прыжок по прицелу
  if (jumpWasDown && !jumpHeld && player.onGround && jumpCharge > 0.02) {
    const charge = jumpCharge;
    const power = ch.jumpMin + (ch.jumpMax - ch.jumpMin) * charge;
    const jx = Math.cos(player.aimAngle);
    const jy = Math.sin(player.aimAngle);
    if (charge >= SETTINGS.surfaceBreak.jumpChargeMin) {
      const surf = surfaceAtFeet();
      const feet = feetPos();
      spawnSurfaceChunks(
        surf.kind,
        feet.x,
        surf.y,
        charge,
        -jx * 0.35,
        -1,
        "takeoff",
      );
    }
    sfx.jump(charge);
    splitSwarmOnJump(charge, jx, jy);
    player.vx = jx * power;
    player.vy = jy * power;
    player.onGround = false;
    wasAirborne = true;
    jumpCharge = 0;
    chuteOpen = 0;
  }
  if (!jumpHeld) jumpHoldT = 0;
  if (!jumpHeld && player.onGround) jumpCharge = 0;
  jumpWasDown = jumpHeld;
}

// S / ↓ — спрыгнуть с one-way крыши (земля не пропускается)
function updateDropThrough(dt) {
  if (keys.down && !dropWasDown && player.onGround) {
    // S на твёрдой поверхности: она превращается в гладь омута, герой ныряет
    const surf = surfaceAtFeet();
    if (surf.kind === "ground" && diveIntoWater(surf.y, 0, true)) {
      dropWasDown = keys.down;
      return;
    }
    dropThrough = 0.28;
    player.onGround = false;
    player.vy = Math.max(player.vy, 220);
    jumpCharge = 0;
  }
  dropWasDown = keys.down;
  if (dropThrough > 0) dropThrough -= dt;
}
