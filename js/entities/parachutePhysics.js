// ---- физика парашюта (купол из роя) ----

// возвращает chutePhys 0..1 — степень включения торможения
function updateParachuteState(dt, jumpHeld) {
  const chute = SETTINGS.parachute;
  const chuteIntent = !player.onGround && jumpHeld;
  // после сбора купола парение держим и на лёгком подъёме (взмах)
  parachuting =
    chuteIntent && (player.vy > chute.deployVy || chuteTimer >= chute.formTime);
  if (player.onGround) {
    chuteTimer = 0;
    chuteOpen = 0;
  } else if (chuteIntent) {
    // таймер с первого кадра ЛКМ в воздухе
    chuteTimer = Math.min(chute.formTime, chuteTimer + dt);
    const u = Math.min(1, chuteTimer / chute.formTime);
    chuteOpen = smootherstep(u);
  } else {
    // отпускание ЛКМ — сразу сбрасываем таймер (без обратного морфа вниз)
    chuteTimer = 0;
    chuteOpen = 0;
  }

  if (chuteIntent) recallSwarm();

  // торможение включается мягко в хвосте сборки — без удара в конце
  const formU = Math.min(1, chuteTimer / Math.max(0.001, chute.formTime));
  let chutePhys = 0;
  if (parachuting) {
    if (formU >= 1) chutePhys = 1;
    else if (formU > 0.55) {
      const w = (formU - 0.55) / 0.45;
      chutePhys = w * w * (3 - 2 * w);
    }
  }
  // SPACE при готовом куполе — взмах
  const canopyReady = chuteIntent && formU >= 1;
  if (canopyReady && keys.pulse && !pulseWasDown && jellyT <= 0) {
    jellyT = 0.0001;
    sfx.flap();
  }
  pulseWasDown = keys.pulse;
  if (!chuteIntent || player.onGround) jellyT = 0;
  return chutePhys;
}

function applyVerticalForces(dt, ix, chutePhys) {
  const ch = SETTINGS.character;
  const chute = SETTINGS.parachute;

  if (chutePhys > 0.001) {
    const gMix = ch.gravity * (1 - (1 - chute.gravityScale) * chutePhys);
    player.vy += gMix * dt;
    if (player.vy > 0) {
      player.vy *= Math.exp(-chute.fallDrag * chutePhys * dt);
      if (player.vy > chute.maxFallSpeed) {
        player.vy +=
          (chute.maxFallSpeed - player.vy) *
          (1 - Math.exp(-10 * chutePhys * dt));
      }
    }
    if (ix !== 0) {
      player.vx += ix * chute.glideAccel * chutePhys * dt;
    } else {
      player.vx *= Math.exp(-chute.airFriction * chutePhys * dt);
    }
    player.vx += Math.cos(player.aimAngle) * 160 * chutePhys * dt;
    const gMax =
      chute.glideMax * chutePhys + Math.abs(player.vx) * (1 - chutePhys);
    if (Math.abs(player.vx) > gMax) {
      player.vx = Math.sign(player.vx) * gMax;
    }
    // взмах купола — подъём персонажа
    if (jellyT > 0) {
      const jt = Math.min(1, jellyT);
      const strokePh =
        jt > 0.32 ? Math.sin(Math.min(1, (jt - 0.32) / 0.68) * Math.PI) : 0;
      player.vy -= chute.pulseLift * strokePh * dt;
      jellyT += dt / Math.max(0.05, chute.pulseTime);
      if (jellyT >= 1) jellyT = 0;
    }
  } else {
    player.vy += ch.gravity * dt;
    if (jellyT > 0) {
      jellyT += dt / Math.max(0.05, chute.pulseTime);
      if (jellyT >= 1) jellyT = 0;
    }
  }
  // предельная скорость падения: без неё герой разгонялся быстрее частиц
  // (SETTINGS.maxSpeed), подушка отставала и рассыпалась
  if (player.vy > ch.terminalVy) {
    player.vy += (ch.terminalVy - player.vy) * (1 - Math.exp(-14 * dt));
  }
}
