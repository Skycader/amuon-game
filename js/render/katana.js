// Отрисовка катаны: светящиеся дуги разрезов воздуха и линия прицела реза.

// каждый разрез — заострённый полумесяц: у головы (где сейчас клинок) ярко и
// толсто, к хвосту истончается и гаснет; хвост «съедает» дугу вслед клинку
function drawKatana() {
  if (!katSlashes.length) return;
  const S = SETTINGS.katana.slash;
  ctx.save();
  for (let i = 0; i < katSlashes.length; i++) {
    const sl = katSlashes[i];
    const k = sl.age / sl.life;
    if (k >= 1) continue;
    const sx0 = sl.x0 - camera.x;
    const sx1 = sl.x1 - camera.x;
    if (Math.max(sx0, sx1) < -60 || Math.min(sx0, sx1) > VW + 60) continue;
    const u = Math.min(1, sl.age / sl.dur);
    const head = 1 - (1 - u) * (1 - u) * (1 - u);
    const after = Math.max(0, sl.age - sl.dur * 0.35) / Math.max(0.001, sl.life - sl.dur * 0.35);
    const tail = Math.min(head - 0.02, after * after * (3 - 2 * after));
    if (tail >= head) continue;
    const W = S.width * (sl.big ? 3.2 : 4.2) * (1 - k * 0.5);
    const N = sl.big ? 2 : 10;
    const L = [];
    const R = [];
    for (let j = 0; j <= N; j++) {
      const t = tail + ((head - tail) * j) / N;
      const q = katanaBez(sl, t);
      const e = 0.01;
      const q2 = katanaBez(sl, Math.min(1, t + e));
      const q1 = katanaBez(sl, Math.max(0, t - e));
      let tx = q2[0] - q1[0];
      let ty = q2[1] - q1[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      // толщина: острые концы, пузо ближе к голове
      const f = N ? j / N : 0;
      const w = W * Math.pow(Math.sin(Math.PI * Math.min(1, f * 0.92 + 0.04)), 0.9) * (0.35 + 0.65 * f);
      const px = q[0] - camera.x;
      const py = q[1] - camera.y;
      L.push(px - ty * w, py + tx * w);
      R.push(px + ty * w, py - tx * w);
    }
    ctx.beginPath();
    ctx.moveTo(L[0], L[1]);
    for (let j = 2; j < L.length; j += 2) ctx.lineTo(L[j], L[j + 1]);
    for (let j = R.length - 2; j >= 0; j -= 2) ctx.lineTo(R[j], R[j + 1]);
    ctx.closePath();
    const a = Math.pow(1 - k, 1.2);
    ctx.shadowBlur = sl.big ? 16 : 7;
    ctx.shadowColor = "rgba(46,230,214," + a.toFixed(3) + ")";
    ctx.fillStyle = "rgba(233,255,255," + (0.95 * a).toFixed(3) + ")";
    ctx.fill();
  }
  ctx.restore();
}

// ПКМ с катаной: линия будущего реза от героя до курсора
function drawKatanaAim(ax, ay, nx, ny, dist) {
  const K = SETTINGS.katana;
  const len = Math.max(K.cut.minM * CITY_PX_PER_M, dist);
  const x0 = ax + nx * K.cut.startOff - camera.x;
  const y0 = ay + ny * K.cut.startOff - camera.y;
  const x1 = ax + nx * (K.cut.startOff + len) - camera.x;
  const y1 = ay + ny * (K.cut.startOff + len) - camera.y;
  const ready = pointer.aimHold >= K.cut.minHold;
  ctx.save();
  ctx.strokeStyle = SETTINGS.attackArrowColor;
  ctx.fillStyle = SETTINGS.attackArrowColor;
  ctx.shadowColor = SETTINGS.attackArrowColor;
  ctx.shadowBlur = 12;
  ctx.globalAlpha = ready ? 0.9 : 0.35;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  // засечка конца реза (поперёк линии)
  const px = -ny * 9;
  const py = nx * 9;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1 - px, y1 - py);
  ctx.lineTo(x1 + px, y1 + py);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0, y0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
