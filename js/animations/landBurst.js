// Анимация: жёсткое приземление — разлёт (burst) → спираль (spiral) → сфера.

function beginLandBurst(impact) {
  const lc = SETTINGS.landCushion;
  // мягкое приземление — просто обратно в сферу
  if (impact < lc.burstMinImpact) {
    recallSwarm();
    landFx.phase = "idle";
    landFx.t = 0;
    landFx.impact = 0;
    return;
  }
  const t = Math.min(1, Math.max(0, (impact - lc.burstMinImpact) / 700));
  landFx.phase = "burst";
  landFx.t = 0;
  landFx.impact = Math.max(0.35, t);
  const power = lc.burstSpeed * (0.55 + 0.6 * landFx.impact);
  const feet = feetPos();
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.chuteAnchored = false;
    // ещё лежали на земле: не взрываем, а плавно подтягиваем к герою
    if (p.mode === "ground") {
      p.mode = "follow";
      p.catching = true;
      p.catchT = 0;
      continue;
    }
    p.mode = "follow";
    p.catching = false;
    // удар: разлёт от ног наружу и вверх
    const dx = p.x - feet.x;
    const side =
      Math.abs(dx) < 4 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dx);
    const theta =
      -Math.PI * 0.55 +
      side * (0.35 + Math.random() * 0.85) +
      (Math.random() - 0.5) * 0.35;
    const sp = power * (0.7 + Math.random() * 0.65);
    p.vx = Math.cos(theta) * sp + player.vx * 0.25;
    p.vy = Math.sin(theta) * sp * 0.92 - 40 - Math.random() * 80;
  }
}

// парашют / заряд прерывают эффект; фазы: burst → spiral → idle
function updateLandFxPhase(dt, charging, underChute) {
  const lc = SETTINGS.landCushion;
  if (
    (underChute || charging) &&
    (landFx.phase === "burst" || landFx.phase === "spiral")
  ) {
    landFx.phase = "idle";
    landFx.t = 0;
    landFx.impact = 0;
  }
  if (landFx.phase === "burst" || landFx.phase === "spiral") {
    landFx.t += dt;
    if (landFx.phase === "burst" && landFx.t >= lc.burstTime) {
      landFx.phase = "spiral";
      landFx.t = 0;
    } else if (landFx.phase === "spiral" && landFx.t >= lc.spiralTime) {
      landFx.phase = "idle";
      landFx.t = 0;
      landFx.impact = 0;
    }
  }
}

// цель частицы в фазе spiral
function landSpiralTarget(p, a, sw, out) {
  const lc = SETTINGS.landCushion;
  const su = Math.min(1, landFx.t / Math.max(0.05, lc.spiralTime));
  const ease = smootherstep(su);
  const spin = a + ease * Math.PI * 2.4 * (1.1 - p.radiusFrac * 0.4);
  const startR =
    sw.r * (1.35 + landFx.impact * 0.9) * (0.55 + p.radiusFrac);
  const endR = sw.r * p.radiusFrac;
  const rr = startR * (1 - ease) + endR * ease;
  const padY = sw.cushionY - 6 - p.radiusFrac * 10;
  const rise = sw.bodyY * ease + padY * (1 - ease);
  out.x = sw.bodyX + Math.cos(spin) * rr + p.jitterX * (1 - ease);
  out.y =
    rise +
    Math.sin(spin) * rr * (0.35 + 0.65 * ease) +
    p.jitterY * (1 - ease) * 0.4;
  out.y += (sw.bodyY - rise) * ease * 0.15;
  out.stiff = SETTINGS.stiffness * (1.2 + 3.5 * ease);
}

// свободный разлёт + лёгкая гравитация (фаза burst)
function landBurstStep(p, dt, sw) {
  p.vy += 1100 * dt;
  p.vx *= Math.exp(-1.4 * dt);
  p.vy *= Math.exp(-0.55 * dt);
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > SETTINGS.maxSpeed * 1.35) {
    const s = (SETTINGS.maxSpeed * 1.35) / sp;
    p.vx *= s;
    p.vy *= s;
  }
  p.prevX = p.x;
  p.prevY = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  // не проваливаться под поверхность
  if (p.y > sw.cushionY - 2) {
    p.y = sw.cushionY - 2 - Math.random() * 4;
    p.vy *= -0.35;
    p.vx *= 0.85;
  }
}

// подтягивание к орбите в конце спирали, чтобы сомкнулась сфера
function landSpiralPull(p, dt, tx, ty) {
  const lc = SETTINGS.landCushion;
  const su = Math.min(1, landFx.t / Math.max(0.05, lc.spiralTime));
  const sk = Math.min(1, (2.5 + 10 * su * su) * dt);
  p.x += (tx - p.x) * sk;
  p.y += (ty - p.y) * sk;
}
