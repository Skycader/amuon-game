// ---- отрисовка оборудования на крышах ----
function drawRoofGear() {
  const u = CITY_PX_PER_M;
  const steamH = SETTINGS.roofGear.steamHM * u;
  for (let i = 0; i < roofGear.length; i++) {
    const g = roofGear[i];
    const sx = g.b.x + g.ox - camera.x;
    if (sx < -150 || sx > VW + 150) continue;
    const by = g.b.y - camera.y;
    const extra = g.type === "vent" && !g.dead ? steamH : 0;
    if (by < -10 || by - g.h - extra > VH) continue;

    ctx.save();
    ctx.translate(sx + (g.shake > 0 ? (Math.random() - 0.5) * 3 * g.shake : 0), by);
    if (g.dead) drawGearWreck(g, u);
    else if (g.type === "dish") { if (g.lean) ctx.rotate(g.lean); drawDish(g, u); }
    else if (g.type === "antenna") { if (g.lean) ctx.rotate(g.lean); drawAntenna(g, u); }
    else { if (g.lean) ctx.rotate(g.lean * 0.4); drawVent(g, u, steamH); }
    ctx.restore();
  }
}

// покорёженный остов: плита, изогнутый оборванный корень, тОрчащая арматура
function drawGearWreck(g, u) {
  const rnd = facadeRand((g.seed * 1e6) | 0);
  const w = Math.min(g.w, 1.1 * u);
  ctx.fillStyle = g.type === "vent" ? "#183039" : "#3b4f56";
  ctx.fillRect(-w * 0.45, -4, w * 0.9, 4);
  if (g.type === "vent") {
    // рваный низ короба с зубцами и обнажённой пустотой
    const bw = g.w * 0.95;
    const bh = g.h * 0.38;
    ctx.fillStyle = "#22414b";
    ctx.beginPath();
    ctx.moveTo(-bw / 2, -4);
    let x = -bw / 2;
    ctx.lineTo(x, -bh);
    while (x < bw / 2) {
      x += bw / 7;
      ctx.lineTo(x, -bh * (0.45 + rnd() * 0.75));
    }
    ctx.lineTo(bw / 2, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#0b171c";
    ctx.fillRect(-bw * 0.28, -bh * 0.8, bw * 0.5, bh * 0.7);
    ctx.strokeStyle = "#6fa3ae";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.1, -bh * 0.5);
    ctx.lineTo(bw * 0.18, -bh * 0.9);
    ctx.stroke();
    return;
  }
  // стойка/мачта: изогнута и обломана на высоте трети
  const hh = g.h * (0.28 + rnd() * 0.15);
  const bend = (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.3);
  ctx.strokeStyle = "#8ea3a9";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -hh * 0.55);
  ctx.lineTo(bend * hh, -hh);
  ctx.stroke();
  ctx.strokeStyle = "#5e747b";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-0.18 * u, -4);
  ctx.lineTo(-0.04 * u, -hh * 0.4);
  ctx.moveTo(0.14 * u, -4);
  ctx.lineTo(0.22 * u, -hh * 0.3);
  ctx.lineTo(0.3 * u, -hh * 0.1);
  ctx.stroke();
  // пара оборванных прутьев на изогнутом конце
  ctx.strokeStyle = "#a9bcc1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  const ex = bend * hh;
  ctx.moveTo(ex - 0.16 * u, -hh - 0.05 * u);
  ctx.lineTo(ex + 0.12 * u, -hh + 0.04 * u);
  ctx.moveTo(ex - 0.06 * u, -hh - 0.14 * u);
  ctx.lineTo(ex + 0.04 * u, -hh + 0.1 * u);
  ctx.stroke();
}


// бытовая спутниковая тарелка ~60 см: короткая труба + кронштейн + чаша с конвертером
function drawDish(g, u) {
  const h = g.h;
  const R = g.w * 0.5;
  // основание и труба
  ctx.fillStyle = "#3b4f56";
  ctx.fillRect(-R * 0.55, -3, R * 1.1, 3);
  ctx.fillStyle = "#5e747b";
  ctx.fillRect(-1.6, -h * 0.5, 3.2, h * 0.5);
  ctx.save();
  ctx.translate(0, -h * 0.58);
  ctx.scale(g.flip, 1);
  ctx.rotate(-0.75 + g.tilt * 0.4);
  // задняя сторона чаши и крепление
  ctx.fillStyle = "#8ea3a9";
  ctx.beginPath();
  ctx.ellipse(0, 0, R * 0.34, R, 0, -Math.PI / 2, Math.PI / 2);
  ctx.ellipse(-R * 0.05, 0, R * 0.2, R, 0, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  ctx.fill();
  // внутренняя поверхность чаши
  ctx.fillStyle = "#d3dde0";
  ctx.beginPath();
  ctx.ellipse(0, 0, R * 0.2, R, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(46, 230, 214, 0.3)";
  ctx.beginPath();
  ctx.ellipse(R * 0.03, 0, R * 0.1, R * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  // опора конвертера и сам конвертер перед чашей
  ctx.strokeStyle = "#47595f";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, R * 0.7);
  ctx.lineTo(R * 0.85, 0);
  ctx.stroke();
  ctx.fillStyle = "#2b3a3f";
  ctx.beginPath();
  ctx.arc(R * 0.85, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawVent(g, u, steamH) {
  const w = g.w;
  const h = g.h;
  ctx.fillStyle = "#22414b";
  ctx.fillRect(-w / 2, -h, w, h);
  ctx.fillStyle = "#2f5966";
  ctx.fillRect(-w / 2 - 3, -h - 4, w + 6, 5);
  ctx.fillStyle = "rgba(46, 230, 214, 0.4)";
  ctx.fillRect(-w / 2 - 3, -h - 4, w + 6, 1.5);
  // боковые жалюзи
  ctx.fillStyle = "#183039";
  for (let k = 0; k < 3; k++) {
    ctx.fillRect(w * 0.3, -h * 0.8 + k * h * 0.22, w * 0.15, 2);
    ctx.fillRect(-w * 0.45, -h * 0.8 + k * h * 0.22, w * 0.15, 2);
  }
  // вентилятор за решёткой: медленно вращается
  const fr = h * 0.36;
  const cy = -h * 0.5;
  ctx.fillStyle = "#0d1c22";
  ctx.beginPath();
  ctx.arc(0, cy, fr, 0, Math.PI * 2);
  ctx.fill();
  const ang = roofGearTime * SETTINGS.roofGear.fanSpeed + g.seed * 6;
  ctx.fillStyle = "#6fa3ae";
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.translate(0, cy);
    ctx.rotate(ang + (k * Math.PI) / 2);
    ctx.beginPath();
    ctx.ellipse(fr * 0.5, 0, fr * 0.46, fr * 0.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#c4d2d6";
  ctx.beginPath();
  ctx.arc(0, cy, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#47595f";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, cy, fr, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-fr, cy);
  ctx.lineTo(fr, cy);
  ctx.moveTo(0, cy - fr);
  ctx.lineTo(0, cy + fr);
  ctx.stroke();

  // пар: два столбика, клубы поднимаются, расширяются и тают
  const N = SETTINGS.roofGear.steamPuffs;
  const topY = -h - 4;
  for (let col = 0; col < 2; col++) {
    const cx = (col === 0 ? -1 : 1) * w * 0.26;
    for (let k = 0; k < N; k++) {
      const p = (roofGearTime * 0.32 + k / N + col * 0.37 + g.seed) % 1;
      const a = 0.38 * (1 - p) * Math.min(1, p * 8);
      if (a < 0.01) continue;
      ctx.fillStyle = "rgba(214, 238, 244, " + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(
        cx + Math.sin(p * 7 + g.seed * 10 + col * 2) * (2 + p * 9),
        topY - p * steamH,
        0.1 * u * (0.6 + p * 1.7),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
}
