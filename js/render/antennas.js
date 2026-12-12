// ---- антенны на крышах: 5 типов по реальным референсам ----
// 0 «рыбья кость» на трубе с сеточным рефлектором, 1 широкая УВЧ на косой
// стреле, 2 сеточная, 3 сотовая мачта с панелями, 4 кластер из трёх мачт.
// Огней и подсветки нет — это просто железо.
const ANT_AL = "#b4c3c8";
const ANT_PIPE = "#8ea3a9";
const ANT_DARK = "#1d2a30";

function drawAntenna(g, u) {
  ctx.save();
  ctx.scale(g.flip, 1);
  const h = g.h;
  if (g.sub === 0) antYagi(g, u, h);
  else if (g.sub === 1) antUhf(g, u, h);
  else if (g.sub === 2) antGrid(g, u, h);
  else if (g.sub === 3) antMast(0, h, u, [0.86, 0.5], true);
  else antCluster(g, u, h);
  ctx.restore();
}

function antLine(x0, y0, x1, y1, w, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function antClamp(x, y, w) {
  ctx.fillStyle = "#d3dde0";
  ctx.fillRect(x - w / 2, y - 2, w, 4);
  ctx.fillStyle = "#5e747b";
  ctx.fillRect(x - w / 2, y + 1, w, 1.5);
}

function antBox(x, y, w, h) {
  ctx.fillStyle = ANT_DARK;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#3d5560";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

// опорная плита + подкос
function antBase(x, u, w) {
  ctx.fillStyle = "#3b4f56";
  ctx.fillRect(x - w / 2, -3, w, 3);
  antLine(x + w * 0.5, -3, x, -0.55 * u, 1.6, "#6f8b93");
}

// «рыбья кость»: труба-мачта, стрела вбок, штыри-директоры, сеточный рефлектор
function antYagi(g, u, h) {
  const yb = -h + 0.2 * u;
  const L = g.w * 0.92;
  antBase(0, u, 0.3 * u);
  antLine(0, 0, 0, -h, 4.2, ANT_PIPE);
  antClamp(0, yb + 0.02 * u, 8);
  antClamp(0, -h * 0.35, 8);
  // стрела слегка задрана вверх
  antLine(0.04 * u, yb, -L, yb - 0.16 * u, 3.2, ANT_AL);
  const n = 11;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.6) / n;
    const bx = -L * t;
    const by = yb - 0.16 * u * t;
    const len = 0.36 * u * (1 - 0.5 * t);
    antLine(bx + 2, by - len / 2, bx - 2, by + len / 2, 2, "#9aa9ae");
    ctx.fillStyle = "#1d2a30";
    ctx.fillRect(bx - 1.5, by - 1.5, 3, 3);
  }
  // сеточный рефлектор у мачты
  ctx.strokeStyle = "#d3dde0";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0.06 * u, yb - 0.42 * u);
  ctx.lineTo(0.46 * u, yb - 0.5 * u);
  ctx.lineTo(0.4 * u, yb + 0.22 * u);
  ctx.lineTo(0.02 * u, yb + 0.3 * u);
  ctx.closePath();
  for (let i = 1; i < 4; i++) {
    const f = i / 4;
    ctx.moveTo(0.06 * u + 0.4 * u * f, yb - 0.42 * u - 0.08 * u * f);
    ctx.lineTo(0.02 * u + 0.38 * u * f, yb + 0.3 * u - 0.08 * u * f);
  }
  ctx.stroke();
  antBox(-0.22 * u, yb - 0.09 * u, 0.2 * u, 0.13 * u);
}

// широкая УВЧ-антенна: толстые штыри поперёк косой стрелы
function antUhf(g, u, h) {
  const a = 0.5;
  const dx = -Math.cos(a);
  const dy = Math.sin(a);
  const px = Math.sin(a);
  const py = Math.cos(a);
  const L = g.w * 0.95;
  const tx = 0.07 * u;
  const ty = -h + 0.14 * u;
  antBase(0, u, 0.3 * u);
  antLine(0, 0, tx, -h, 5, ANT_PIPE);
  antClamp(tx * 0.3, -h * 0.3, 9);
  antClamp(tx * 0.8, -h * 0.75, 9);
  antLine(tx, ty, tx + dx * L, ty + dy * L, 3.4, ANT_AL);
  for (let k = 0; k < 9; k++) {
    const t = 0.12 + (k / 8) * 0.88;
    const bx = tx + dx * L * t;
    const by = ty + dy * L * t;
    const len = (k < 2 ? 0.52 : 0.5 - k * 0.018) * u;
    antLine(bx - px * len * 0.45, by - py * len * 0.45, bx + px * len * 0.55, by + py * len * 0.55, 2.8, "#aab9be");
  }
  // петля вибратора и блок посередине
  const lx = tx + dx * L * 0.42;
  const ly = ty + dy * L * 0.42;
  ctx.strokeStyle = "#c4d2d6";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(lx + dx * 0.3 * u, ly + dy * 0.3 * u);
  ctx.lineTo(lx + dx * 0.3 * u + px * 0.08 * u, ly + dy * 0.3 * u + py * 0.08 * u);
  ctx.lineTo(lx + px * 0.08 * u, ly + py * 0.08 * u);
  ctx.stroke();
  antBox(lx - 0.08 * u, ly + 0.02 * u, 0.2 * u, 0.12 * u);
}

// сеточный рефлектор на короткой трубе
function antGrid(g, u, h) {
  const pw = g.w * 0.82;
  const ph = h * 0.7;
  const cy = -h + ph / 2 + 2;
  antBase(0, u, 0.3 * u);
  antLine(0, 0, 0, -h * 0.9, 4, ANT_PIPE);
  antClamp(0, -h * 0.3, 8);
  const x0 = -pw / 2;
  const y0 = cy - ph / 2;
  ctx.strokeStyle = "#9db0b5";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 8; i++) {
    ctx.moveTo(x0 + (i / 8) * pw, y0);
    ctx.lineTo(x0 + (i / 8) * pw, y0 + ph);
  }
  for (let j = 1; j < 5; j++) {
    ctx.moveTo(x0, y0 + (j / 5) * ph);
    ctx.lineTo(x0 + pw, y0 + (j / 5) * ph);
  }
  ctx.stroke();
  ctx.strokeStyle = "#d3dde0";
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, pw, ph);
  antLine(-pw * 0.3, cy, pw * 0.3, cy, 2.2, ANT_AL);
  antBox(-0.07 * u, cy - 0.06 * u, 0.14 * u, 0.12 * u);
}
