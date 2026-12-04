// Анимация: инерция после удара ПКМ.
// Фаза 0 — полёт: пружина почти выключена, частица летит по инерции.
// Фаза 1 — болтанка: энергия кончилась, слабое притяжение + покачивание.
// Затем пружина медленно и плавно нарастает — частица возвращается к герою.

function attackInertiaStart(p) {
  const a = SETTINGS.attackInertia;
  p.atkPhase = 0;
  p.atkAge = 0;
  p.atkT1 = 0;
  p.atkFlightMax = a.flightMax * (0.75 + Math.random() * 0.5);
  p.atkReturn = a.returnTime * (0.7 + Math.random() * 0.6);
  p.atkWobPhase = Math.random() * Math.PI * 2;
}

// true, если частица сейчас под влиянием удара; заполняет out
function attackInertiaParams(p, dt, out) {
  if (p.atkPhase === undefined || p.atkPhase < 0) return false;
  const a = SETTINGS.attackInertia;
  p.atkAge += dt;
  const sp = Math.hypot(p.vx, p.vy);

  if (p.atkPhase === 0) {
    if (
      p.atkAge >= a.flightMin &&
      (sp < a.coastSpeed || p.atkAge >= p.atkFlightMax)
    ) {
      p.atkPhase = 1;
      p.atkT1 = 0;
    } else {
      out.stiffMult = a.flightStiff;
      out.dampMult = a.flightDamp;
      out.wobble = 0;
      return true;
    }
  }

  p.atkT1 += dt;
  const hold = a.driftHold;
  const u = Math.max(0, (p.atkT1 - hold) / Math.max(0.1, p.atkReturn));
  if (u >= 1) {
    p.atkPhase = -1;
    return false;
  }
  const k = smootherstep(u);
  // болтанка затухает по мере возврата
  out.stiffMult = a.driftStiff + (1 - a.driftStiff) * k;
  out.dampMult = a.driftDamp + (1 - a.driftDamp) * k;
  out.wobble = a.wobble * (1 - k);
  return true;
}

// покачивание: слабая сила поперёк направления к цели
function attackInertiaWobble(p, dt, tx, ty, wobble) {
  if (wobble <= 0) return;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const s = Math.sin(p.atkAge * SETTINGS.attackInertia.wobbleFreq + p.atkWobPhase);
  const f = wobble * s * Math.min(1, d / 120);
  p.vx += (-dy / d) * f * dt;
  p.vy += (dx / d) * f * dt;
}
