// Анимация: попадания «кулаков» шквала по предметам. Кулак — комок частиц,
// у которого скорость при выбросе огромная, но смазана в позицию, поэтому
// обычная проверка по скорости частиц его не видит. Здесь удар считается
// напрямую: путь кончика кулака за кадр (с шагами, без туннелирования) против
// баков, мешков, дронов и оборудования на крышах. Каждый кулак бьёт цель
// один раз за выброс — с сильным импульсом, вращением и большим уроном.

function barrageStrike(f, dirX, dirY) {
  const B = SETTINGS.barrage;
  const R = B.hitR;
  const x0 = f.px;
  const y0 = f.py;
  const x1 = f.tipX;
  const y1 = f.tipY;
  let hit = false;

  // точки вдоль пути кончика за кадр
  const steps = 4;
  const hx = [];
  const hy = [];
  for (let s = 1; s <= steps; s++) {
    hx.push(x0 + ((x1 - x0) * s) / steps);
    hy.push(y0 + ((y1 - y0) * s) / steps);
  }
  const touch = (test) => {
    for (let s = 0; s < steps; s++) if (test(hx[s], hy[s])) return s;
    return -1;
  };

  // хлам и обломки (даже лежащие): выбиваются прочь веером, без флага hit
  for (let i = 0; i < junk.length; i++) {
    const j = junk[i];
    if (j.kind === "spark" || j.kind === "log" || Math.abs(j.x - x1) > 300) continue;
    const rr = R + j.r;
    const s = touch((x, y) => (x - j.x) * (x - j.x) + (y - j.y) * (y - j.y) <= rr * rr);
    if (s < 0) continue;
    const m = B.punchJunk * (0.6 + Math.random() * 0.7);
    kickJunk(j, dirX * m + (Math.random() - 0.5) * 300, dirY * m - 120 - Math.random() * 320, hx[s], hy[s]);
  }

  // деревья и скамейки
  if (parkBarrageStrike(touch, hx, hy, x1, dirX, dirY, R)) hit = true;

  // баки, мешки, смятые баки
  for (let i = 0; i < props.length; i++) {
    const b = props[i];
    if (Math.abs(b.x - x1) > 400) continue;
    if (b.type === "bin" && playerStandsOn(b)) continue;
    const rr = b.r * 0.92 + R;
    const s = touch((x, y) => (x - b.x) * (x - b.x) + (y - b.y) * (y - b.y) <= rr * rr);
    if (s < 0) continue;
    hit = true;
    const c = SETTINGS.props[b.type];
    b.vx += dirX * B.punchProp * (b.type === "bag" ? 1.1 : 1);
    b.vy += dirY * B.punchProp - B.punchLift;
    b.spin += (((hx[s] - b.x) * dirY - (hy[s] - b.y) * dirX) / b.rg2) * B.punchProp * 0.35;
    b.asleep = false;
    b.sleepT = 0;
    b.hitX = hx[s];
    b.hitY = hy[s];
    b.hitN = 1;
    if (b.type !== "wreck") b.dmg += c.hp * B.dmgFrac;
    sfx.hit(b.type, b.x, 1);
  }

  // дроны
  const D = SETTINGS.drones;
  const da = D.size * D.hitRadius * 1.1 + R;
  const db = D.size * D.hitRadius * 0.44 + R;
  for (let i = 0; i < drones.length; i++) {
    const d = drones[i];
    if (d.dead || Math.abs(d.x - x1) > 400) continue;
    const s = touch((x, y) => {
      const ex = (x - d.x) / da;
      const ey = (y - d.y) / db;
      return ex * ex + ey * ey <= 1;
    });
    if (s < 0) continue;
    hit = true;
    d.vx += dirX * B.punchDrone;
    d.vy += dirY * B.punchDrone - 120;
    d.spin += (((hx[s] - d.x) * dirY - (hy[s] - d.y) * dirX) / 900) * 2.2;
    d.spin = Math.max(-D.maxSpin, Math.min(D.maxSpin, d.spin));
    d.hitN = 1;
    d.dmg += D.hp * B.dmgFrac;
    d.hitVX += (dirX * 1400 - d.hitVX) * 0.5;
    d.hitVY += (dirY * 1400 - d.hitVY) * 0.5;
    sfx.hit("drone", d.x, 1);
  }

  // оборудование на крышах
  for (let i = 0; i < roofGear.length; i++) {
    const g = roofGear[i];
    if (g.dead) continue;
    const gx = g.b.x + g.ox;
    if (Math.abs(gx - x1) > 400) continue;
    const top = g.b.y - g.h - R;
    const bot = g.b.y + R;
    const hw = g.w / 2 + R;
    const s = touch((x, y) => x > gx - hw && x < gx + hw && y > top && y < bot);
    if (s < 0) continue;
    hit = true;
    const c = SETTINGS.roofGear[g.type];
    g.dmg += c.hp * B.dmgFrac * B.gearMult;
    g.hitX = hx[s];
    g.hitY = hy[s];
    g.shake = 1;
    g.kick = (g.kick || 0) + dirX * 0.5;
    gearSpark(hx[s], hy[s], 3, 420);
    sfx.hit("gear", gx, 1);
  }
  return hit;
}
