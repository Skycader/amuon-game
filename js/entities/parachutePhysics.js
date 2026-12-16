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
    // в реалистичном полёте крылья раскрываются быстрее — иначе герой успевает упасть
    chuteTimer = Math.min(chute.formTime, chuteTimer + dt * (audioCfg.realFlight ? 2.4 : 1));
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
  const canopyReady = chuteIntent && formU >= (audioCfg.realFlight ? 0.8 : 1);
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
  const real = audioCfg.realFlight;
  const wings = chutePhys > 0.001;
  const spd = Math.hypot(player.vx, player.vy);
  // быстрый полёт: крылья работают как планер, а не как тормозной купол
  const fast = Math.min(1, Math.max(0, (spd - chute.glideFastFrom) / chute.glideFastFrom));
  const brake = real ? 0 : 1 - Math.max(flapMom, fast);
  flapMom *= Math.exp(-chute.flapMomDecay * dt);

  // гравитация. Жёсткого потолка
  // скорости нет: дальше ускоряют только взмахи / пикирование под углом
  let g = ch.gravity;
  if (wings && !real) g = ch.gravity * (1 - (1 - chute.gravityScale) * chutePhys);
  let realLift = 0;
  if (wings && real) {
    // крылья как у планера: подъёмная сила растёт со скоростью вперёд,
    // плюс небольшая «несущая» площадь раскрытых крыльев даже на месте
    const fwd = Math.min(1, Math.abs(player.vx) / chute.realGlideSpeed);
    realLift = Math.min(
      chute.realLiftMax,
      (chute.realLiftBase + (chute.realLiftMax - chute.realLiftBase) * fwd) * chutePhys,
    );
    g = ch.gravity * (1 - realLift);
  }
  player.vy += g * dt;
  // жёсткого потолка скорости нет: лишь очень слабое квадратичное сопротивление
  // воздуха (предел падения ~ SETTINGS.airTerminal), так что можно разогнаться
  // выше скорости звука и войти в плазму
  const vv = Math.hypot(player.vx, player.vy);
  if (vv > 1) {
    const c = ch.gravity / (SETTINGS.airTerminal * SETTINGS.airTerminal);
    const k = Math.min(0.9, c * vv * dt);
    player.vx -= player.vx * k;
    player.vy -= player.vy * k;
  }

  if (wings) {
    if (real) {
      // квадратичное сопротивление раскрытых крыльев: разгон упирается в предел,
      // пикирование со сложенными крыльями (SPACE не зажат) по-прежнему без потолка
      const v = Math.hypot(player.vx, player.vy);
      const kd = Math.min(0.9, chute.realWingDrag * v * chutePhys * dt);
      player.vx -= player.vx * kd;
      player.vy -= player.vy * kd;
    }
    if (real && player.vy > 0) {
      // сопротивление раскрытых крыльев тормозит падение до скорости снижения
      player.vy *= Math.exp(-chute.realFallDrag * chutePhys * (1 - 0.6 * realLift) * dt);
      // подъёмная сила стоит энергии: небольшая потеря горизонтальной скорости
      player.vx *= Math.exp(-chute.realInduced * realLift * dt);
    }
    if (!real && player.vy > 0) {
      // купол тормозит падение (ослаблен после взмахов и на большой скорости)
      player.vy *= Math.exp(-chute.fallDrag * chutePhys * brake * dt);
      if (player.vy > chute.maxFallSpeed && brake > 0.02) {
        player.vy +=
          (chute.maxFallSpeed - player.vy) *
          (1 - Math.exp(-10 * chutePhys * brake * dt));
      }
    }
    // горизонталь: A/D и подруливание ускоряют лишь до glideMax, но скорость
    // выше НЕ срезается и почти не гасится — разогнался, значит летишь долго
    if (ix !== 0) {
      if (ix * player.vx < chute.glideMax) {
        player.vx += ix * chute.glideAccel * chutePhys * dt;
      }
    } else {
      player.vx *= Math.exp(-chute.airFriction * chute.coastFriction * chutePhys * dt);
    }
    if (!real) {
      const steer = Math.cos(player.aimAngle);
      if (steer * player.vx < chute.glideMax) {
        player.vx += steer * 160 * chutePhys * dt;
      }
    }
  }

  // взмах: тяга вдоль оси купола (к курсору)
  if (jellyT > 0) {
    const jt = Math.min(1, jellyT);
    const strokePh =
      jt > 0.32 ? Math.sin(Math.min(1, (jt - 0.32) / 0.68) * Math.PI) : 0;
    let dx = Math.cos(chuteAng);
    let dy = Math.sin(chuteAng);
    let mult = 1;
    if (real) {
      // крыло даёт подъёмную силу: к направлению к курсору всегда подмешан «вверх»,
      // поэтому при горизонтальном курсоре взмахи держат героя в воздухе
      dy -= chute.realUpBias;
      const n = Math.hypot(dx, dy) || 1;
      dx /= n;
      dy /= n;
      mult = chute.realLiftMult;
    }
    // тяга взмаха убывает с ростом скорости вдоль тяги (крылья уже не набирают воздух)
    const along = player.vx * dx + player.vy * dy;
    const eff = real ? Math.max(0.15, 1 - Math.max(0, along) / chute.realFlapMaxV) : 1;
    const thrust = chute.pulseLift * mult * eff * strokePh * dt;
    player.vx += dx * thrust;
    player.vy += dy * thrust;
    flapMom = Math.max(flapMom, strokePh);
    jellyT += dt / Math.max(0.05, real ? chute.realPulseTime : chute.pulseTime);
    if (jellyT >= 1) jellyT = 0;
  }
}
