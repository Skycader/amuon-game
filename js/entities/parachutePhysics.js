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
  // W при готовом куполе — взмах; удержание даёт непрерывные взмахи
  const canopyReady = chuteIntent && formU >= 1;
  if (canopyReady && keys.pulse && jellyT <= 0) {
    jellyT = 0.0001;
    sfx.flap();
  }
  pulseWasDown = keys.pulse;
  if (!chuteIntent || player.onGround) jellyT = 0;

  // ось купола ВСЕГДА следует за курсором, пока купол раскрыт (не только при взмахе);
  // взмах лишь даёт тягу вдоль этой оси
  if (chuteIntent) {
    chuteAng = wrapPi(
      chuteAng + wrapPi(flapAimAngle() - chuteAng) * Math.min(1, chute.flapTurn * dt),
    );
  } else {
    // купол закрыт — в нормальное положение над головой
    chuteAng = wrapPi(
      chuteAng + wrapPi(-Math.PI / 2 - chuteAng) * Math.min(1, chute.flapReturn * 3 * dt),
    );
  }
  const tiltT = chuteIntent ? wrapPi(chuteAng + Math.PI / 2) * chute.flapTilt : 0;
  chuteTilt += (tiltT - chuteTilt) * Math.min(1, 8 * dt);
  if (!chuteIntent) flapMom = 0;
  return chutePhys;
}

// направление взмаха: куда смотрит курсор, но не сильно ниже горизонта
function flapAimAngle() {
  const lim = SETTINGS.parachute.flapDown;
  let a = wrapPi(player.aimAngle);
  if (a > lim) a = a < Math.PI / 2 ? lim : Math.PI - lim;
  return a;
}

function applyVerticalForces(dt, ix, chutePhys) {
  const ch = SETTINGS.character;
  const chute = SETTINGS.parachute;

  if (chutePhys > 0.001) {
    const gMix = ch.gravity * (1 - (1 - chute.gravityScale) * chutePhys);
    player.vy += gMix * dt;
    // после взмаха сопротивление ослаблено: набранная скорость не гасится рывком
    const free = 1 - flapMom;
    flapMom *= Math.exp(-chute.flapMomDecay * dt);
    if (player.vy > 0) {
      player.vy *= Math.exp(-chute.fallDrag * chutePhys * free * dt);
      if (player.vy > chute.maxFallSpeed && free > 0.02) {
        player.vy +=
          (chute.maxFallSpeed - player.vy) *
          (1 - Math.exp(-10 * chutePhys * free * dt));
      }
    }
    if (ix !== 0) {
      player.vx += ix * chute.glideAccel * chutePhys * dt;
    } else {
      player.vx *= Math.exp(-chute.airFriction * chutePhys * free * dt);
    }
    player.vx += Math.cos(player.aimAngle) * 160 * chutePhys * dt;
    const gMax =
      chute.glideMax * chutePhys +
      Math.abs(player.vx) * (1 - chutePhys) +
      chute.flapSpeedBoost * flapMom;
    if (Math.abs(player.vx) > gMax) {
      // мягкое поджатие к потолку, а не мгновенный срез скорости
      const over = Math.sign(player.vx) * gMax - player.vx;
      player.vx += over * Math.min(1, 2.2 * dt);
    }
    // взмах купола — подъём персонажа
    if (jellyT > 0) {
      const jt = Math.min(1, jellyT);
      const strokePh =
        jt > 0.32 ? Math.sin(Math.min(1, (jt - 0.32) / 0.68) * Math.PI) : 0;
      // тяга вдоль оси купола: вверх, вбок, под любым углом к курсору
      const thrust = chute.pulseLift * strokePh * dt;
      player.vx += Math.cos(chuteAng) * thrust;
      player.vy += Math.sin(chuteAng) * thrust;
      flapMom = Math.max(flapMom, strokePh);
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
