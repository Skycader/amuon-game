// ---- сотовые антенны: мачта с секторными панелями и кластер из трёх мачт ----
function antPanel(x, y, w, h) {
  ctx.fillStyle = "#e3eaec";
  ctx.fillRect(x - w / 2, y, w, h);
  ctx.strokeStyle = "#9fb0b5";
  ctx.lineWidth = 1;
  ctx.strokeRect(x - w / 2, y, w, h);
  ctx.fillStyle = "#b9c6ca";
  ctx.fillRect(x - w / 2, y + h - 3, w, 3);
}

// мачта-труба x с поперечинами (доли высоты arms), панелями на концах,
// блоками, кабелем, подкосом и штырём сверху
function antMast(x, hh, u, arms, brace) {
  antLine(x, 0, x, -hh, 4, ANT_PIPE);
  ctx.fillStyle = "#3b4f56";
  ctx.fillRect(x - 0.15 * u, -3, 0.3 * u, 3);
  if (brace) antLine(x + 0.42 * u, -2, x, -hh * 0.42, 2, "#6f8b93");
  antClamp(x, -hh * 0.22, 8);
  for (let i = 0; i < arms.length; i++) {
    const y = -hh * arms[i];
    const aw = 0.3 * u;
    antLine(x - aw, y, x + aw, y, 2.4, ANT_AL);
    antClamp(x, y, 9);
    antPanel(x - aw, y - 0.1 * u, 0.12 * u, 0.58 * u);
    antPanel(x + aw, y - 0.1 * u, 0.12 * u, 0.58 * u);
  }
  // блоки на трубе и кабель
  antBox(x + 0.06 * u, -hh * 0.45, 0.15 * u, 0.2 * u);
  antBox(x - 0.2 * u, -hh * 0.3, 0.13 * u, 0.16 * u);
  ctx.strokeStyle = "#0e161a";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + 0.13 * u, -hh * 0.45);
  ctx.quadraticCurveTo(x + 0.3 * u, -hh * 0.6, x + 0.28 * u, -hh * arms[0]);
  ctx.moveTo(x - 0.13 * u, -hh * 0.3);
  ctx.quadraticCurveTo(x - 0.28 * u, -hh * 0.45, x - 0.28 * u, -hh * arms[arms.length - 1]);
  ctx.stroke();
  // штырь сверху
  antLine(x, -hh, x, -hh - 0.3 * u, 1, "#c4d2d6");
}

function antCluster(g, u, h) {
  const sp = g.w * 0.36;
  const hl = h * 0.84;
  const hr = h * 0.76;
  // растяжки-трубы между мачтами
  antLine(-sp, -hl * 0.38, 0, -h * 0.72, 2.4, "#7d949b");
  antLine(0, -h * 0.5, sp, -hr * 0.34, 2.4, "#7d949b");
  antLine(-sp, -hl * 0.78, sp, -hr * 0.8, 1.6, "#5e747b");
  antMast(-sp, hl, u, [0.8], true);
  antMast(0, h, u, [0.86, 0.52], false);
  antMast(sp, hr, u, [0.74], true);
  // маленькая тарелка радиорелейки на правой мачте
  const dy = -hr * 0.5;
  ctx.strokeStyle = "#d3dde0";
  ctx.fillStyle = "#aebdc2";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(sp + 0.2 * u, dy, 0.14 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  antLine(sp, dy, sp + 0.2 * u, dy, 1.6, "#6f8b93");
  // рупор-громкоговоритель на левой мачте
  ctx.fillStyle = "#c4d2d6";
  ctx.beginPath();
  ctx.moveTo(-sp, -hl * 0.58);
  ctx.lineTo(-sp - 0.2 * u, -hl * 0.58 - 0.1 * u);
  ctx.lineTo(-sp - 0.2 * u, -hl * 0.58 + 0.1 * u);
  ctx.closePath();
  ctx.fill();
}
