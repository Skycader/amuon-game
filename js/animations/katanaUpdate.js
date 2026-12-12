// Катана: покадровое обновление (шквал, линия прицела, рез), цели частиц.

// один взмах острия: выброс по кривой, затем возврат к рукояти
function katanaSwing(T, dt, bodyX, bodyY) {
  const K = SETTINGS.katana;
  const e = K.barrage.extFrac;
  const prevU = T.u;
  T.ph += T.freq * dt * katBlend;
  T.u = T.ph - Math.floor(T.ph);
  if (!T.sl || T.u < prevU) {
    T.sl = katanaNewSlash(bodyX, bodyY);
    T.sl.dur = e / T.freq;
    T.prevSe = 0;
  }
  const strike = katBlend > 0.5;
  if (T.u < e) {
    const s = T.u / e;
    const se = 1 - (1 - s) * (1 - s) * (1 - s);
    const q = katanaBez(T.sl, se);
    T.x = q[0];
    T.y = q[1];
    if (strike && se > T.prevSe) {
      katanaHitCurve(T.sl, T.prevSe, se, K.dmgFrac);
      T.prevSe = se;
    }
    return;
  }
  if (strike && T.prevSe < 1) {
    katanaHitCurve(T.sl, T.prevSe, 1, K.dmgFrac);
    T.prevSe = 1;
  }
  const r = (T.u - e) / (1 - e);
  const k = r * r * (3 - 2 * r);
  const q = katanaBez(T.sl, 1);
  T.x = q[0] + (katGeo.hx - q[0]) * k;
  T.y = q[1] + (katGeo.hy - q[1]) * k;
}

// геометрия ножен: рукоять впереди у пояса, клинок вниз-назад
function katanaSheath(bodyX) {
  const S = SETTINGS.katana.sheath;
  const running = player.onGround && Math.abs(player.vx) > 25;
  const air = !player.onGround;
  const ft = running || (air && Math.abs(player.vx) > 40) ? (player.vx >= 0 ? 1 : -1) : player.facing;
  const g = katGeo;
  g.hx = bodyX + katFace * S.hiltX;
  g.hy = player.y + player.h * S.beltY - 1;
  g.ux = -katFace * Math.cos(S.drop);
  g.uy = Math.sin(S.drop);
  g.tx = g.hx + g.ux * S.len;
  g.ty = g.hy + g.uy * S.len;
  return ft;
}

function updateKatana(dt, weaponOn, barrageActive, bodyX, bodyY) {
  const K = SETTINGS.katana;
  for (let i = katSlashes.length - 1; i >= 0; i--) {
    katSlashes[i].age += dt;
    if (katSlashes[i].age >= katSlashes[i].life) {
      katSlashes[i] = katSlashes[katSlashes.length - 1];
      katSlashes.pop();
    }
  }
  if (!weaponOn) {
    if (katSet.length) katanaClear();
    return;
  }
  if (katN !== particles.length) katanaClear();
  if (!katSet.length) katanaSelect();
  katForm = Math.min(1, katForm + dt * K.formRate);
  katFace += (katanaSheath(bodyX) - katFace) * (1 - Math.exp(-22 * dt));

  const dx = pointer.screenX + camera.x - bodyX;
  const dy = pointer.screenY + camera.y - bodyY;
  const d = Math.hypot(dx, dy);
  if (d > 8) {
    const k = 1 - Math.exp(-18 * dt);
    katDir.x += (dx / d - katDir.x) * k;
    katDir.y += (dy / d - katDir.y) * k;
    const n = Math.hypot(katDir.x, katDir.y) || 1;
    katDir.x /= n;
    katDir.y /= n;
  }

  const B = K.barrage;
  katRamp = barrageActive ? Math.min(1, katRamp + dt / B.rampTime) : Math.max(0, katRamp - dt / B.outTime);
  katBlend = smootherstep(katRamp);
  katAimW = Math.max(0, Math.min(1, katAimW + (pointer.aiming ? dt : -dt) / 0.25));

  if (katCut) {
    katCut.t += dt;
    katCut.head = K.cut.speed * katCut.t;
    if (katCut.head >= katCut.endD) katCut.hold -= dt;
    if (katCut.hold <= 0) katCut = null;
  }
  katanaTips(dt, bodyX, bodyY);
}

// позиции острий: рез ПКМ > линия прицела > шквал
function katanaTips(dt, bodyX, bodyY) {
  const K = SETTINGS.katana;
  const n = katTips.length;
  for (let i = 0; i < n; i++) {
    const T = katTips[i];
    const f = n > 1 ? i / (n - 1) : 0;
    if (katCut) {
      const dd = Math.max(0, Math.min(katCut.endD, katCut.head) - f * K.cut.trail);
      T.x = katCut.x0 + katCut.nx * dd;
      T.y = katCut.y0 + katCut.ny * dd;
      T.w = 1;
    } else if (katAimW > 0.001) {
      const dd = K.cut.startOff + f * K.aimBlade;
      T.x = bodyX + katDir.x * dd;
      T.y = bodyY + katDir.y * dd;
      T.w = katAimW;
    } else if (katBlend > 0.001) {
      katanaSwing(T, dt, bodyX, bodyY);
      T.w = katBlend;
    } else {
      T.w = 0;
      T.sl = null;
    }
  }
}

// цель частицы катаны: точка ножен, острие — по разрезу / линии
function katanaTarget(p, sw, out) {
  const K = SETTINGS.katana;
  const g = katGeo;
  const s = p.katS;
  let x = g.hx + (g.tx - g.hx) * s - g.uy * p.katSide;
  let y = g.hy + (g.ty - g.hy) * s + g.ux * p.katSide;
  let snap = K.snap;
  p.katW = 0;
  if (p.katTip) {
    const T = katTips[p.katTipIdx];
    if (T && T.w > 0.001) {
      x += (T.x - x) * T.w;
      y += (T.y - y) * T.w;
      snap += (K.tipSnap - snap) * T.w;
      p.katW = T.w;
    }
  }
  p.katLive = true;
  p.katTx = x;
  p.katTy = y;
  p.katSnap = snap;
  const f = katForm;
  out.x += (x - out.x) * f;
  out.y += (y - out.y) * f;
  out.stiff += (SETTINGS.stiffness * K.stiffMult - out.stiff) * f;
}

// ПКМ отпущен: клинок проходит всю линию и рубит всё на ней
function fireKatanaCut(nx, ny, dist) {
  const C = SETTINGS.katana.cut;
  const len = Math.max(C.minM * CITY_PX_PER_M, dist);
  const x0 = pointer.aimAnchorX + nx * C.startOff;
  const y0 = pointer.aimAnchorY + ny * C.startOff;
  const x1 = x0 + nx * len;
  const y1 = y0 + ny * len;
  katanaHitSeg(x0, y0, x1, y1, C.dmgFrac);
  katSlashes.push({
    x0,
    y0,
    x1,
    y1,
    cx: (x0 + x1) / 2,
    cy: (y0 + y1) / 2,
    age: 0,
    dur: Math.max(0.03, len / C.speed),
    life: C.life,
    big: true,
  });
  katCut = { x0, y0, nx, ny, t: 0, head: 0, endD: Math.min(len, C.maxTravel), hold: C.tipHold };
  sfx.katanaCut(len);
}
