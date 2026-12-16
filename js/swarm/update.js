// ---- обновление роя: выбирает анимацию-цель и интегрирует физику ----
const _target = { x: 0, y: 0, stiff: 0 };
const _catch = { stiffMult: 1, dampMult: 1, refK: 0, refVx: 0, refVy: 0 };
const _atk = { stiffMult: 1, dampMult: 1, wobble: 0 };
const _ff = { stiffMult: 1, dampMult: 1, refK: 0 };
let _lastPX = null;
let _lastPY = null;

function updateSwarm(dt) {
  const charging = keys.jump && player.onGround && jumpCharge > 0.01;
  // Shift = вихрь + плотная сфера вокруг героя (как ЛКМ+ПКМ), без удара.
  // Старое втягивание в силуэт отключено.
  const densifyHeld = false;
  const chute = SETTINGS.parachute;
  const chuteIntent = !player.onGround && keys.jump && !pond.on;
  // купол только пока SPACE зажат — иначе морф назад к якорю на земле
  const underChute = chuteIntent;
  const gatherU = Math.min(1, chuteTimer / Math.max(0.001, chute.formTime));
  // smootherstep: без рывка на входе/выходе дуги
  const gatherT = smootherstep(gatherU);
  const feet = feetPos();
  const bodyX = player.x + player.w / 2;
  const bodyY = player.y + player.h * 0.35;
  const speed = Math.hypot(player.vx, player.vy);

  updateLandFxPhase(dt, charging, underChute);
  const ffBlend = updateFreefall(dt, underChute, charging);
  const ffShift = freefallTargetShift();
  if (pointer.aiming) {
    pointer.aimHold += dt;
    // центр вихря и начало стрелки едут за героем (иначе рой остаётся на месте)
    pointer.aimAnchorX = bodyX;
    pointer.aimAnchorY = bodyY;
  }
  const sprintOn = keys.sprint && !underChute && !charging;
  const vBlend = updateVortex(
    dt,
    pointer.aiming && !underChute && !charging && currentWeapon === "blob",
    sprintOn,
  );
  const vbAny = Math.max(vBlend, sprintVortexBlend);
  // ЛКМ: шквал ударов (не при прицеливании ПКМ, не в парашюте/заряде)
  updateBarrage(
    dt,
    pointer.down && !pointer.aiming && !underChute && !charging && currentWeapon !== "katana",
    bodyX,
    bodyY,
  );
  updateKatana(
    dt,
    currentWeapon === "katana" && !underChute && !charging,
    pointer.down && !pointer.aiming,
    bodyX,
    bodyY,
  );
  // жёсткий перенос: на спринте частицы едут вместе с героем без отставания
  let pdx = 0,
    pdy = 0;
  if (_lastPX !== null) {
    pdx = player.x - _lastPX;
    pdy = player.y - _lastPY;
    if (Math.abs(pdx) > 400 || Math.abs(pdy) > 400) pdx = pdy = 0;
  }
  _lastPX = player.x;
  _lastPY = player.y;
  // с первого кадра Shift: перенос сохраняет относительные смещения, рывка нет
  const carryK = sprintOn ? 1 : Math.min(1, sprintVortexBlend * 3);
  // ПКМ: центр вихря едет с героем — сдвигаем только позицию, скорости
  // (орбитальное вращение) не трогаем, иначе вихрь превращается в дёрганье
  const aimShift = pointer.aiming && carryK < 0.001;
  if (ffBlend > 0.001) freefallParams(_ff);
  const inLandFx = landFx.phase === "burst" || landFx.phase === "spiral";
  const cushionY = supportBelowFeet();

  if (!chuteIntent) {
    for (let i = 0; i < particles.length; i++) {
      particles[i].chuteAnchored = false;
    }
  }

  // плавный blend 0→1: цели едут из облака в тело, без рывка
  const densifyWant = densifyHeld && !underChute ? 1 : 0;
  const densifyRate = densifyWant
    ? SETTINGS.densifyInSpeed
    : SETTINGS.densifyOutSpeed;
  densifyBlend += (densifyWant - densifyBlend) * (1 - Math.exp(-densifyRate * dt));
  const dBlend = densifyBlend;
  const densify = dBlend > 0.02;

  const denseWant = (keys.dense || keys.sprint) && !underChute ? 1 : 0;
  // линейный прогресс: волны сжатия растянуты по времени равномерно
  const denseStep =
    dt / (denseWant ? SETTINGS.denseInTime : SETTINGS.denseOutTime);
  denseBlend = denseWant
    ? Math.min(1, denseBlend + denseStep)
    : Math.max(0, denseBlend - denseStep);

  let targetScale = 1;
  if (charging) {
    targetScale = 1 - (1 - SETTINGS.chargeRadiusMin) * jumpCharge;
  } else if (underChute) {
    targetScale = chute.canopyRadius / SETTINGS.idleRadius;
  }
  if (densify && !underChute) {
    targetScale *= 1 - (1 - SETTINGS.holdRadiusFactor) * dBlend;
  }

  // плотная сфера (ЛКМ) применяется к каждой частице отдельно — см. denseWeight

  const radiusLerp = underChute
    ? 20
    : densify
      ? SETTINGS.densifyRadiusLerp
      : SETTINGS.radiusLerpSpeed;
  currentRadiusScale +=
    (targetScale - currentRadiusScale) * (1 - Math.exp(-radiusLerp * dt));

  const rotSpeed = underChute
    ? chute.spinSpeed * gatherT * (0.35 + 0.65 * (1 - gatherT))
    : charging || densify
      ? SETTINGS.holdRotationSpeed
      : SETTINGS.idleRotationSpeed;
  diskAngleOffset += rotSpeed * dt;

  const cohesionTarget =
    densify || charging || underChute || sprintOn
      ? 1
      : speed > 420
        ? 0.28
        : 1;
  const cohesionRate =
    cohesionTarget < cohesion
      ? SETTINGS.cohesionFallSpeed
      : SETTINGS.cohesionRiseSpeed;
  cohesion += (cohesionTarget - cohesion) * (1 - Math.exp(-cohesionRate * dt));

  const r = SETTINGS.idleRadius * currentRadiusScale;

  let leadX, leadY;
  if (charging) {
    leadX = feet.x;
    leadY = feet.y;
  } else if (underChute) {
    leadX = bodyX;
    // ещё выше: купол свисает вниз от макушки/шеи
    leadY = player.y + player.h * 0.02;
  } else if (pointer.aiming) {
    leadX = pointer.aimAnchorX;
    leadY = pointer.aimAnchorY;
  } else {
    leadX = bodyX;
    leadY = bodyY;
  }

  const catchK = underChute
    ? Math.min(1, 10 * dt)
    : densify
      ? Math.min(1, SETTINGS.densifyCatchUp * dBlend * dt)
      : 0;

  // общий контекст кадра для файлов-анимаций
  const sw = {
    r,
    bodyX,
    bodyY,
    leadX,
    leadY,
    gatherT,
    gatherU,
    cushionY,
    charging,
  };

  spearFlightStep();
  updateSpear(
    dt,
    currentWeapon === "spear" && pointer.aiming && !underChute && !charging,
  );

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.twinklePhase += SETTINGS.twinkleSpeed * dt;

    let tx, ty, stiff;

    if (p.mode === "ground" && !underChute && !inLandFx) {
      slingGroundTick(p, dt);
    }

    if (p.mode === "ground" && !underChute) {
      tx = p.homeX;
      ty = p.homeY;
      stiff = SETTINGS.stiffness * 0.55;
    } else {
      if (underChute && p.mode === "ground") p.mode = "follow";

      const a = p.angle + diskAngleOffset * rotationDirection(p);

      if (underChute) {
        parachuteTarget(p, a, sw, _target);
      } else if (landFx.phase === "burst" && !p.catching) {
        // цели не нужны — разлёт в ветке физики ниже
        _target.x = p.x;
        _target.y = p.y;
        _target.stiff = 0;
      } else if (landFx.phase === "spiral") {
        landSpiralTarget(p, a, sw, _target);
      } else {
        idleCloudTarget(p, a, sw, _target);
        if (dBlend > 0.001) {
          densifyBlendTarget(p, dBlend, _target.stiff, _target);
        }
        if (vbAny > 0.001 && p.mode === "follow") {
          vortexTarget(p, sw, vbAny, _target);
        }
        // ЛКМ: хаотичное сжатие сферы волнами (у каждой частицы свой порог)
        p.denseW = denseWeight(p, denseBlend);
        if (p.denseW > 0.001 && p.mode === "follow" && !underChute) {
          const k = 1 - (1 - SETTINGS.denseRadiusFactor) * p.denseW;
          _target.x = sw.leadX + (_target.x - sw.leadX) * k;
          _target.y = sw.leadY + (_target.y - sw.leadY) * k;
        }
        if (ffBlend > 0.001 && p.mode === "follow") _target.y += ffShift;
        if (p.spearOn && p.mode === "follow") spearTarget(p, sw, _target);
        if (p.katOn && p.mode === "follow") katanaTarget(p, sw, _target);
        if (p.mode === "follow" && !p.spearOn && !p.katOn) barrageTarget(p, _target);
        else p.fistOn = false;
      }
      tx = _target.x;
      ty = _target.y;
      stiff = _target.stiff;
    }

    if (underChute) {
      parachuteStep(p, tx, ty);
    } else if (landFx.phase === "burst" && !p.catching) {
      landBurstStep(p, dt, sw);
    } else {
      const atk =
        p.mode === "follow" &&
        !inLandFx &&
        attackInertiaParams(p, dt, _atk);
      if (catchK > 0 && p.mode !== "ground" && !inLandFx && !atk) {
        p.vx += (player.vx - p.vx) * catchK;
        p.vy += (player.vy - p.vy) * catchK;
      }

      let damp =
        landFx.phase === "spiral" ? SETTINGS.damping * 1.15 : SETTINGS.damping;
      let refK = 0;
      if (p.catching && p.mode === "follow") {
        slingCatchParams(p, dt, _catch);
        stiff *= _catch.stiffMult;
        damp *= _catch.dampMult;
        refK = _catch.refK;
      }
      const dw = p.denseW || 0;
      const denseOn = dw > 0.001 && p.mode === "follow" && !atk;
      if (denseOn) stiff *= 1 + (SETTINGS.denseStiffMult - 1) * dw;
      if (atk) {
        stiff *= _atk.stiffMult;
        damp *= _atk.dampMult;
      } else if (ffBlend > 0.001 && p.mode === "follow") {
        stiff *= _ff.stiffMult;
        damp *= _ff.dampMult;
        refK = Math.max(refK, _ff.refK);
      }
      const carry = carryK > 0.001 && p.mode === "follow" && !atk;
      if (carry) {
        // скорость роя = скорость героя (иначе позиция считается дважды)
        p.vx += (player.vx - p.vx) * carryK;
        p.vy += (player.vy - p.vy) * carryK;
        // если герой сместился сильнее, чем скорость успела отдать (разгон,
        // упор в стену) — докладываем остаток позиции
        p.x += pdx - player.vx * dt * carryK;
        p.y += pdy - player.vy * dt * carryK;
        refK = Math.max(refK, carryK);
      }
      if (aimShift && p.mode === "follow" && !atk) {
        p.x += pdx;
        p.y += pdy;
      }
      const refVx = player.vx * refK;
      const refVy = player.vy * refK;
      // летящее копьё — жёсткая палка: никаких сил, строго по прямой
      const rigid = p.spearLife > 0;
      const fx = rigid ? 0 : (tx - p.x) * stiff * p.agility - (p.vx - refVx) * damp;
      const fy = rigid ? 0 : (ty - p.y) * stiff * p.agility - (p.vy - refVy) * damp;

      p.vx += fx * dt;
      p.vy += fy * dt;
      const sp = Math.hypot(p.vx, p.vy);
      // потолок роя растёт вместе с героем: на гиперзвуке рой не отстаёт
      const capV = Math.max(SETTINGS.maxSpeed, speed * 1.35);
      if (sp > capV) {
        const s = capV / sp;
        p.vx *= s;
        p.vy *= s;
      }
      if (rigid && p.spearG) p.vy += p.spearG * dt;
      p.prevX = p.x;
      p.prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (rigid && spearCollide(p)) continue;

      if (p.spearOn && p.mode === "follow") {
        // жёсткая посадка на линию копья: едет с героем, без разброса
        const k = Math.min(1, 28 * dt * spearForm);
        p.x += (p.spearTx - p.x) * k;
        p.y += (p.spearTy - p.y) * k;
        p.vx = player.vx;
        p.vy = player.vy;
      }
      if (p.katLive && p.mode === "follow" && !atk && !rigid && katForm > 0.01) {
        p.katLive = false;
        // ножны едут с героем; острие почти жёстко идёт по разрезу
        const kk = Math.min(1, p.katSnap * katForm * dt);
        p.x += (p.katTx - p.x) * kk;
        p.y += (p.katTy - p.y) * kk;
        p.vx = player.vx;
        p.vy = player.vy;
      }
      if (p.fistOn && !atk && !rigid && barrageBlend > 0.02) {
        // комок-кулак резко догоняет цель
        const bk = Math.min(1, SETTINGS.barrage.snap * barrageBlend * dt);
        p.x += (tx - p.x) * bk;
        p.y += (ty - p.y) * bk;
        // скорость = реальное смещение за кадр: иначе удар «беззвучный» для
        // баков и дронов (они считают урон по скорости частицы)
        const mxs = SETTINGS.maxSpeed * 1.2;
        let svx = (p.x - p.prevX) / dt;
        let svy = (p.y - p.prevY) / dt;
        const ssp = Math.hypot(svx, svy);
        if (ssp > mxs) {
          svx *= mxs / ssp;
          svy *= mxs / ssp;
        }
        p.vx = svx;
        p.vy = svy;
      }
      if (denseOn && dw > 0.05) {
        const sk = Math.min(1, SETTINGS.denseSnap * dw * dt);
        p.x += (tx - p.x) * sk;
        p.y += (ty - p.y) * sk;
      }
      if (vbAny > 0.001 && p.mode === "follow" && !atk) {
        vortexRadialHold(p, dt, sw, vbAny);
      }
      if (rigid) {
        // без покачивания
      } else if (atk) {
        attackInertiaWobble(p, dt, tx, ty, _atk.wobble);
      } else if (ffBlend > 0.001 && p.mode === "follow") {
        freefallLagClamp(p, dt, tx, ty);
      }
      if (landFx.phase === "spiral" && p.mode !== "ground") {
        landSpiralPull(p, dt, tx, ty);
      }
      if (dBlend > 0.35 && p.mode !== "ground") {
        densifyPull(p, dt, dBlend, tx, ty);
      }
    }
  }
}
