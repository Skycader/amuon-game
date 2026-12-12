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

// звёздное небо: рисуется в экранных px (не масштабируется зумом), очень
// далёкий параллакс, мерцает, у горизонта тускнеет. Луны нет.
function drawStars() {
  const horizon = (GROUND_Y() - camera.y) * zoom;
  if (horizon < 4) return;
  const fadeLen = Math.max(120, H * 0.45);
  const px = camera.x * 0.03 * zoom;
  const py = camera.y * 0.03 * zoom;
  const t = performance.now() * 0.001;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    let x = (s.u * W - px * s.depth) % W;
    if (x < 0) x += W;
    let y = (s.v * H - py * s.depth) % H;
    if (y < 0) y += H;
    if (y > horizon) continue;
    const fade = Math.min(1, (horizon - y) / fadeLen);
    const tw = 0.65 + 0.35 * Math.sin(t * s.speed + s.phase);
    const a = s.a * tw * fade;
    if (a < 0.03) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = s.tint;
    ctx.fillRect(x - s.r / 2, y - s.r / 2, s.r, s.r);
    if (s.big) {
      // яркие звёзды: маленький крест-блик
      ctx.globalAlpha = a * 0.45;
      ctx.fillRect(x - s.r * 2.2, y - 0.4, s.r * 4.4, 0.8);
      ctx.fillRect(x - 0.4, y - s.r * 2.2, 0.8, s.r * 4.4);
    }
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
        ctx.globalAlpha = (b.deep ? 0.25 : 0.4) + 0.45 * flicker;
        ctx.fillStyle = L.hue ? "#ff6eb5" : "#ffe08a";
        if (!lowZoom) {
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = b.deep ? 4 : 8;
        }
        ctx.fillRect(lx - sz / 2, ly - sz / 2, sz, sz);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }
}

function drawPoles() {
  const gy = GROUND_Y();
  ctx.save();
  for (const p of poles) {
    const sx = p.x - camera.x;
    const baseY = gy - camera.y;
    const topY = baseY - p.h;
    if (sx < -80 || sx > VW + 80) continue;

    ctx.strokeStyle = "#1a3a42";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.lineTo(sx + p.lean, topY);
    ctx.stroke();

    // поперечина
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + p.lean - 22, topY + 10);
    ctx.lineTo(sx + p.lean + 22, topY + 10);
    ctx.stroke();

    // изоляторы
    ctx.fillStyle = "#2a5560";
    ctx.fillRect(sx + p.lean - 20, topY + 8, 4, 8);
    ctx.fillRect(sx + p.lean + 16, topY + 8, 4, 8);
  }

  // провода между столбами
  ctx.strokeStyle = "rgba(46, 230, 214, 0.18)";
  ctx.lineWidth = 1;
  for (let i = 0; i < poles.length - 1; i++) {
    const a = poles[i];
    const b = poles[i + 1];
    const ax = a.x + a.lean - camera.x;
    const bx = b.x + b.lean - camera.x;
    const ay = gy - a.h + 12 - camera.y;
    const by = gy - b.h + 12 - camera.y;
    const midX = (ax + bx) / 2;
    const sag = 28;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(midX, Math.max(ay, by) + sag, bx, by);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGround() {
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
}
