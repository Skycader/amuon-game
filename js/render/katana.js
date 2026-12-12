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
    const head = sl.big ? u : 1 - (1 - u) * (1 - u) * (1 - u);
    const t0 = sl.big ? sl.dur : sl.dur * 0.35;
    const after = Math.max(0, sl.age - t0) / Math.max(0.001, sl.life - t0);
    // большой рез: хвост тянется за головой всё время хода, потом догоняет
    const lag = sl.big && u < 1 ? Math.max(0, head - SETTINGS.katana.cut.keep) : 0;
    const tail = Math.min(head - 0.02, Math.max(lag, after * after * (3 - 2 * after)));
    if (tail >= head) continue;
    const W = S.width * (sl.big ? 2.2 : 4.2) * (1 - k * 0.5);
    const N = 10;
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

// большой рез ПКМ: две близкие тонкие линии (туда и обратно), сходящиеся на
// конце в острый угол; ярче и толще к голове, к хвосту гаснут
function drawKatanaBlade(sl, tail, head, k) {
  const N = 80;
  const a = Math.pow(1 - k, 1.1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  let prev = katanaBez(sl, tail);
  for (let j = 1; j <= N; j++) {
    const f = j / N;
    const q = katanaBez(sl, tail + (head - tail) * f);
    ctx.beginPath();
    ctx.moveTo(prev[0] - camera.x, prev[1] - camera.y);
    ctx.lineTo(q[0] - camera.x, q[1] - camera.y);
    ctx.shadowBlur = 9;
    ctx.shadowColor = "rgba(46,230,214," + a.toFixed(3) + ")";
    ctx.strokeStyle = "rgba(233,255,255," + (a * (0.3 + 0.7 * f)).toFixed(3) + ")";
    ctx.lineWidth = 0.9 + 1.6 * f;
    ctx.stroke();
    prev = q;
  }
}
