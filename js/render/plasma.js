// ---- плазма на крыльях: как у корабля при входе в атмосферу ----
// Зависит только от скорости (м/с). Рисуется аддитивно поверх роя.
function plasmaK() {
  if (!audioCfg.speedFx) return 0;
  const P = SETTINGS.plasma;
  const ms = Math.hypot(player.vx, player.vy) * CITY_M_PER_PX;
  const u = Math.max(0, Math.min(1, (ms - P.fromMs) / (P.fullMs - P.fromMs)));
  return u * u * (3 - 2 * u);
}

function drawPlasma() {
  const k = plasmaK();
  if (k < 0.01 || pond.on) return;
  const sp = Math.hypot(player.vx, player.vy) || 1;
  const ux = player.vx / sp;
  const uy = player.vy / sp;
  const tm = performance.now() * 0.001;
  const cx = player.x + player.w / 2 - camera.x;
  const cy = player.y + player.h / 2 - camera.y;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";

  // хвост плазмы от каждой частицы крыла: белое ядро -> оранжевый -> фиолетовый
  const tail = (40 + 160 * k) * (0.7 + 0.3 * Math.sin(tm * 40));
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -200 || sx > VW + 200 || sy < -200 || sy > VH + 200) continue;
    const l = tail * (0.45 + 0.55 * ((i * 37) % 11) / 11);
    const ex = sx - ux * l;
    const ey = sy - uy * l;
    const g = ctx.createLinearGradient(sx, sy, ex, ey);
    g.addColorStop(0, "rgba(255,250,235," + (0.85 * k).toFixed(3) + ")");
    g.addColorStop(0.35, "rgba(255,150,60," + (0.5 * k).toFixed(3) + ")");
    g.addColorStop(1, "rgba(150,60,255,0)");
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.6 + 2.2 * k;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // ударная волна: яркий светящийся «нос» перед героем и длинный шлейф сзади
  const R = 60 + 90 * k;
  const nx = cx + ux * R * 0.55;
  const ny = cy + uy * R * 0.55;
  const ng = ctx.createRadialGradient(nx, ny, 2, nx, ny, R);
  ng.addColorStop(0, "rgba(255,255,255," + (0.8 * k).toFixed(3) + ")");
  ng.addColorStop(0.25, "rgba(255,190,110," + (0.55 * k).toFixed(3) + ")");
  ng.addColorStop(0.6, "rgba(255,70,150," + (0.25 * k).toFixed(3) + ")");
  ng.addColorStop(1, "rgba(120,40,255,0)");
  ctx.fillStyle = ng;
  ctx.beginPath();
  ctx.arc(nx, ny, R, 0, Math.PI * 2);
  ctx.fill();

  const L = 260 + 420 * k;
  const ax = cx - ux * L;
  const ay = cy - uy * L;
  const tg = ctx.createLinearGradient(cx, cy, ax, ay);
  tg.addColorStop(0, "rgba(255,200,130," + (0.55 * k).toFixed(3) + ")");
  tg.addColorStop(0.4, "rgba(255,90,120," + (0.28 * k).toFixed(3) + ")");
  tg.addColorStop(1, "rgba(110,60,255,0)");
  ctx.strokeStyle = tg;
  ctx.lineWidth = 26 + 40 * k;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.lineWidth = 8 + 12 * k;
  ctx.strokeStyle = "rgba(255,245,225," + (0.35 * k).toFixed(3) + ")";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - ux * L * 0.7, cy - uy * L * 0.7);
  ctx.stroke();
  ctx.restore();
}
