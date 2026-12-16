// ---- лес: горы на фоне, рельеф, реки, мосты, ели ----

// 1 — город (силуэты города видны), 0 — глубоко в лесу (видны горы)
function forestCityK() {
  const cx = camera.x + VW / 2;
  const d = cx < 0 ? -cx : cx > WORLD_W ? cx - WORLD_W : 0;
  return tsm(1 - d / 3500);
}

const MOUNT_LAYERS = [
  { par: 0.12, min: 160, a1: 520, f1: 0.0009, p1: 0.7, a2: 220, f2: 0.0023, p2: 2.2, col: "#0a2234", snowAt: 520, snow: "rgba(170,225,240,0.5)" },
  { par: 0.26, min: 90, a1: 380, f1: 0.0014, p1: 1.9, a2: 160, f2: 0.0037, p2: 0.4, col: "#071a28", snowAt: 380, snow: "rgba(190,238,246,0.38)" },
];

function mountH(L, x) {
  return (
    L.min +
    L.a1 * Math.pow(1 - Math.abs(Math.sin(x * L.f1 + L.p1)), 1.6) +
    L.a2 * Math.pow(1 - Math.abs(Math.sin(x * L.f2 + L.p2)), 2)
  );
}

function drawMountains() {
  const k = 1 - forestCityK();
  if (k < 0.01) return;
  const groundScr = GROUND_Y() - camera.y;
  const edge = VH * 0.97;
  const excess = Math.max(0, groundScr - edge);
  const base = Math.min(groundScr, edge) + excess * 0.03;
  const step = Math.max(10, VW / 160);
  ctx.save();
  ctx.globalAlpha = k;
  for (const L of MOUNT_LAYERS) {
    ctx.beginPath();
    ctx.moveTo(0, base + 80);
    for (let sx = 0; sx <= VW + step; sx += step) {
      ctx.lineTo(sx, base - mountH(L, sx + camera.x * L.par));
    }
    ctx.lineTo(VW + step, base + 80);
    ctx.closePath();
    ctx.fillStyle = L.col;
    ctx.fill();
    // снежные шапки: всё выше неровной линии снега внутри силуэта
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(0, base - L.snowAt - 3000);
    for (let sx = 0; sx <= VW + step; sx += step) {
      const wx = sx + camera.x * L.par;
      ctx.lineTo(sx, base - L.snowAt + 18 * Math.sin(wx * 0.05) + 10 * Math.sin(wx * 0.13));
    }
    ctx.lineTo(VW + step, base - L.snowAt - 3000);
    ctx.closePath();
    ctx.fillStyle = L.snow;
    ctx.fill();
    ctx.restore();
  }
  // дымка у подножия гор
  const fg = ctx.createLinearGradient(0, base - 260, 0, base);
  fg.addColorStop(0, "rgba(8,40,52,0)");
  fg.addColorStop(1, "rgba(8,40,52,0.7)");
  ctx.fillStyle = fg;
  ctx.fillRect(0, base - 260, VW, 280);
  ctx.restore();
}

// полоса рельефа мирового диапазона [wa, wb]
function drawTerrainRange(wa, wb) {
  if (wb - wa < 1) return;
  const step = Math.max(8, VW / 120);
  const bottom = VH + 60;
  ctx.beginPath();
  ctx.moveTo(wa - camera.x, bottom);
  for (let x = wa; x < wb; x += step) ctx.lineTo(x - camera.x, groundYAt(x) - camera.y);
  ctx.lineTo(wb - camera.x, groundYAt(wb) - camera.y);
  ctx.lineTo(wb - camera.x, bottom);
  ctx.closePath();
  ctx.fillStyle = "#0a1b14";
  ctx.fill();
  // трава по верхней кромке
  ctx.beginPath();
  for (let x = wa; x < wb; x += step) {
    const px = x - camera.x;
    const py = groundYAt(x) - camera.y;
    if (x === wa) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.lineTo(wb - camera.x, groundYAt(wb) - camera.y);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#14452d";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = "rgba(120,255,170,0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawRiverWater(r) {
  const x0 = r.cx - r.hw - camera.x;
  const x1 = r.cx + r.hw - camera.x;
  if (x1 < 0 || x0 > VW) return;
  const wl = riverWaterY(r) - camera.y;
  if (wl > VH + 60) return;
  const g = ctx.createLinearGradient(0, wl, 0, wl + 160);
  g.addColorStop(0, "#1c8aa0");
  g.addColorStop(1, "#073047");
  ctx.fillStyle = g;
  ctx.fillRect(x0, wl, x1 - x0, VH + 60 - wl);
}

// блики на воде: только там, где вода выше дна
function drawRiverShine(r) {
  const x0 = r.cx - r.hw;
  const x1 = r.cx + r.hw;
  if (x1 - camera.x < 0 || x0 - camera.x > VW) return;
  const wlW = riverWaterY(r);
  const tm = performance.now() * 0.001;
  ctx.strokeStyle = "rgba(190,255,250,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  let pen = false;
  for (let x = Math.max(x0, camera.x - 20); x <= Math.min(x1, camera.x + VW + 20); x += 10) {
    if (groundYAt(x) <= wlW) {
      pen = false;
      continue;
    }
    const y = wlW - camera.y + Math.sin(x * 0.04 + tm * 2.4) * 1.4;
    if (!pen) ctx.moveTo(x - camera.x, y);
    else ctx.lineTo(x - camera.x, y);
    pen = true;
  }
  ctx.stroke();
}

function drawBridge(b) {
  const sx = b.x - camera.x;
  if (sx + b.w < -20 || sx > VW + 20) return;
  const yb = GROUND_Y() - b.flatH - camera.y;
  // опоры до дна
  ctx.fillStyle = "#33454a";
  for (let px = 140; px < b.w - 100; px += 190) {
    const gy = groundYAt(b.x + px) - camera.y;
    ctx.fillRect(sx + px - 10, yb + 10, 20, Math.max(0, gy - yb) + 4);
  }
  // настил
  ctx.fillStyle = "#5a4630";
  ctx.fillRect(sx, yb, b.w, 12);
  ctx.fillStyle = "#7a6040";
  ctx.fillRect(sx, yb, b.w, 2);
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let px = 0; px <= b.w; px += 14) {
    ctx.moveTo(sx + px, yb + 2);
    ctx.lineTo(sx + px, yb + 12);
  }
  ctx.stroke();
  // перила
  ctx.fillStyle = "#4a3a28";
  for (let px = 0; px <= b.w; px += 60) ctx.fillRect(sx + px - 2, yb - 34, 4, 34);
  ctx.fillRect(sx, yb - 36, b.w, 4);
  ctx.fillRect(sx, yb - 18, b.w, 2);
}

const FIR_COL = [
  ["#0b2a1d", "#0e3624"],
  ["#0a2619", "#103d29"],
  ["#0d3022", "#154731"],
];

function drawFir(sx, base, f, alpha) {
  const h = f.h;
  const w = f.w;
  const tiers = zoom < 0.3 ? 1 : 5;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#1c130d";
  ctx.fillRect(sx - w * 0.06, base - h * 0.16, w * 0.12, h * 0.16 + 2);
  const cols = FIR_COL[f.tone];
  for (let i = 0; i < tiers; i++) {
    const bY = tiers === 1 ? base - h * 0.1 : base - h * (0.1 + 0.15 * i);
    const tY = tiers === 1 ? base - h : bY - h * 0.3;
    const hw = w * 0.5 * (tiers === 1 ? 1 : 1 - i * 0.17);
    ctx.fillStyle = cols[i & 1];
    ctx.beginPath();
    ctx.moveTo(sx - hw, bY);
    ctx.lineTo(sx + hw, bY);
    ctx.lineTo(sx, tY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFirs() {
  const a = camera.x - 300;
  const b = camera.x + VW + 300;
  let lo = 0;
  let hi = firs.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (firs[m].x < a) lo = m + 1;
    else hi = m;
  }
  const ALPHA = [1, 0.85, 0.65];
  ctx.save();
  for (let depth = 2; depth >= 0; depth--) {
    for (let i = lo; i < firs.length && firs[i].x <= b; i++) {
      const f = firs[i];
      if (f.depth !== depth) continue;
      drawFir(f.x - camera.x, groundYAt(f.x) - camera.y + 4, f, ALPHA[depth]);
    }
  }
  ctx.restore();
}

// всё, что лежит на земле в лесу: рельеф, реки, мосты, ели
function drawForestLand() {
  const wa = camera.x;
  const wb = camera.x + VW;
  if (wa >= 0 && wb <= WORLD_W) return; // весь кадр в городе
  for (let i = 0; i < rivers.length; i++) drawRiverWater(rivers[i]);
  drawTerrainRange(wa, Math.min(0, wb));
  drawTerrainRange(Math.max(WORLD_W, wa), wb);
  for (let i = 0; i < rivers.length; i++) drawRiverShine(rivers[i]);
  for (let i = 0; i < bridges.length; i++) drawBridge(bridges[i]);
  drawFirs();
}
