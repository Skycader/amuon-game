function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, "#02080c");
  g.addColorStop(0.45, "#061820");
  g.addColorStop(0.75, "#0a2430");
  g.addColorStop(1, "#0c1c22");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);

  // дальние огни / дымка горизонта
  const horizon = GROUND_Y() - camera.y - 20;
  const hg = ctx.createLinearGradient(0, horizon - 120, 0, horizon + 40);
  hg.addColorStop(0, "rgba(255, 80, 140, 0)");
  hg.addColorStop(0.55, "rgba(255, 90, 120, 0.08)");
  hg.addColorStop(1, "rgba(46, 230, 214, 0.05)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, horizon - 120, VW, 180);
}

// звёздное небо: крошечные холодные точки, медленно вращающиеся вокруг
// центра экрана; мерцает только яркость. Рисуется в экранных px
// (зум не трогает), у горизонта гаснут. Луны нет.
function drawStars() {
  const horizon = (GROUND_Y() - camera.y) * zoom;
  if (horizon < 4) return;
  const cx0 = W / 2;
  const cy0 = H / 2;
  const diag = Math.sqrt(cx0 * cx0 + cy0 * cy0) * 1.05;
  const fadeLen = Math.max(120, H * 0.45);
  const t = performance.now() * 0.001;
  const ca = Math.cos(t * STAR_ROT_SPEED);
  const sa = Math.sin(t * STAR_ROT_SPEED);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const lx = Math.cos(s.ang) * s.r * diag;
    const ly = Math.sin(s.ang) * s.r * diag;
    const x = cx0 + lx * ca - ly * sa;
    const y = cy0 + lx * sa + ly * ca;
    if (x < 0 || x > W || y < 0 || y > horizon) continue;
    const fade = Math.min(1, (horizon - y) / fadeLen);
    const fl = 0.3 + 0.7 * Math.abs(Math.sin(t * s.tw + s.ph));
    ctx.fillStyle = "rgba(160,220,255," + (fl * 0.55 * fade).toFixed(3) + ")";
    ctx.fillRect(x, y, s.sz, s.sz);
  }
  ctx.restore();
}

function drawSkyline() {
  // база силуэтов — всегда линия земли на экране: раньше их Y сдвигался
  // параллаксом camera.y, и при отдалении город отрывался от земли
  const groundScr = GROUND_Y() - camera.y;
  // пока земля в кадре — город стоит на неё. Когда земля ушла ниже края экрана (герой
  // в небе), слои почти перестают опускаться: верхушки долго видны у низа,
  // дальний план уходит ещё медленнее (параллакс по высоте)
  const edge = VH * 0.97;
  const excess = Math.max(0, groundScr - edge);
  const baseNear = Math.min(groundScr, edge) + excess * 0.035;
  const baseDeep = Math.min(groundScr, edge) + excess * 0.018;
  // период повтора слоя: при сильном отдалении город продолжается за края мира
  const span = SKY_SPAN;
  const skyA = forestCityK();
  if (skyA < 0.01) return;
  ctx.globalAlpha = skyA;
  const lowZoom = zoom < 0.7;
  const noLights = zoom < 0.3;
  for (const b of skyline) {
    const parallax = b.deep ? 0.22 : 0.4;
    const lo = camera.x * parallax;
    const k0 = Math.floor((lo - b.x - b.w) / span) + 1;
    const k1 = Math.floor((lo + VW - b.x) / span);
    for (let k = k0; k <= k1; k++) {
      const sx = b.x + k * span - lo;
      if (sx + b.w < -40 || sx > VW + 40) continue;
      const sy = (b.deep ? baseDeep : baseNear) - b.h;

      ctx.fillStyle = b.deep ? "#040c12" : "#07141c";
      ctx.fillRect(sx, sy, b.w, b.h + 50);

      // мягкое свечение фасада
      if (!b.deep) {
        ctx.fillStyle = "rgba(46, 230, 214, 0.03)";
        ctx.fillRect(sx, sy, b.w, b.h);
      }
      if (noLights) continue; // далеко: окна всё равно не различить

      for (const L of b.lights) {
        if (!L.on) continue;
        const lx = sx + L.u * b.w;
        const ly = sy + L.v * b.h;
        const flicker =
          0.5 + 0.5 * Math.sin(performance.now() * 0.0035 + lx * 0.15 + ly);
        const sz = L.size || 3;
        ctx.globalAlpha = ((b.deep ? 0.25 : 0.4) + 0.45 * flicker) * skyA;
        ctx.fillStyle = L.hue ? "#ff6eb5" : "#ffe08a";
        if (!lowZoom) {
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = b.deep ? 4 : 8;
        }
        ctx.fillRect(lx - sz / 2, ly - sz / 2, sz, sz);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = skyA;
    }
  }
  ctx.globalAlpha = 1;
}

// рваный срез столба или ствола: зубцы вверх — tx, y центр верха
function drawStumpTop(tx, y, w, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tx - w / 2, y + 5);
  const n = 5;
  for (let k = 0; k <= n; k++) {
    ctx.lineTo(tx - w / 2 + (w * k) / n, y - 2 - (((k * 37 + Math.floor(y)) % 7) / 7) * 8 * (k % 2 ? 1 : 0.4));
  }
  ctx.lineTo(tx + w / 2, y + 5);
  ctx.closePath();
  ctx.fill();
}

function drawPoles() {
  const gy = GROUND_Y();
  const u = CITY_PX_PER_M; // пикселей в метре
  const bw = Math.max(4, 0.3 * u); // толщина у основания
  const tw = Math.max(3, 0.18 * u); // у вершины
  const arm = 0.95 * u; // полудлина траверсы
  ctx.save();
  for (const p of poles) {
    const sx = p.x - camera.x;
    const baseY = gy - camera.y;
    const topY = baseY - p.top;
    if (sx < -arm - 80 || sx > VW + arm + 80) continue;
    if (baseY < -40 || topY > VH + 40) continue;
    const jit = p.shake > 0 ? Math.sin(p.shake * 42) * p.shake * 3 : 0;
    const tx = sx + p.lean * (p.top / p.h) + jit;

    // сужающаяся опора
    ctx.fillStyle = "#1a3a42";
    ctx.beginPath();
    ctx.moveTo(sx - bw / 2, baseY);
    ctx.lineTo(sx + bw / 2, baseY);
    ctx.lineTo(tx + tw / 2, topY);
    ctx.lineTo(tx - tw / 2, topY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(46, 230, 214, 0.12)";
    ctx.fillRect(Math.min(sx, tx) - bw / 2, topY, 2, baseY - topY);

    if (p.cut) drawStumpTop(tx, topY, bw * (1 - 0.4 * (p.top / p.h)), "#9fb4ba");

    // траверсы (две), изоляторы на концах
    for (let k = 0; k < (p.head ? 2 : 0); k++) {
      const cy = topY + (0.25 + k * 0.45) * u;
      const half = arm * (k === 0 ? 1 : 0.7);
      ctx.fillStyle = "#244650";
      ctx.fillRect(tx - half, cy, half * 2, Math.max(3, 0.1 * u));
      ctx.fillStyle = "#2a5560";
      for (const sgn of [-1, 1]) {
        const ix = tx + sgn * (half - 0.15 * u);
        ctx.fillRect(ix - 2, cy - 0.22 * u, 4, 0.24 * u);
      }
    }
  }

  // провода между столбами (два яруса, провисание пропорционально пролёту)
  ctx.strokeStyle = "rgba(46, 230, 214, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 0; i < poles.length - 1; i++) {
    const a = poles[i];
    const b = poles[i + 1];
    if (!a.head || !b.head) continue; // провода оборваны
    const ax0 = a.x + a.lean - camera.x;
    const bx0 = b.x + b.lean - camera.x;
    if (bx0 < -arm - 80 || ax0 > VW + arm + 80) continue;
    const sag = 0.7 * u;
    for (let k = 0; k < 2; k++) {
      const off = (arm - 0.15 * u) * (k === 0 ? 1 : 0.7) - 0.0;
      for (const sgn of [-1, 1]) {
        const dy = (0.25 + k * 0.45) * u - 0.22 * u;
        const ay = gy - a.h + dy - camera.y;
        const by = gy - b.h + dy - camera.y;
        const ax = ax0 + sgn * off;
        const bx = bx0 + sgn * off;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + sag, bx, by);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawGround() {
  const gx0 = Math.max(0, -camera.x);
  const gx1 = Math.min(VW, WORLD_W - camera.x);
  if (gx1 <= gx0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(gx0, 0, gx1 - gx0, VH + 100);
  ctx.clip();
  const gy = GROUND_Y() - camera.y;
  ctx.fillStyle = "#071418";
  ctx.fillRect(0, gy, VW, VH - gy + 40);

  ctx.fillStyle = "#0e2a30";
  ctx.fillRect(0, gy, VW, 10);

  ctx.strokeStyle = "rgba(46, 230, 214, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, gy + 1);
  ctx.lineTo(VW, gy + 1);
  ctx.stroke();

  // разметка дороги — в мировых координатах (едет вместе с камерой)
  ctx.strokeStyle = "rgba(205, 238, 240, 0.18)";
  ctx.setLineDash([18, 22]);
  ctx.lineDashOffset = camera.x;
  ctx.beginPath();
  ctx.moveTo(0, gy + 28);
  ctx.lineTo(VW, gy + 28);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
  ctx.restore();
}
