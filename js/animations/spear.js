// Оружие «Копьё»: при зажатом ПКМ в линию-копьё вытягивается лишь малая доля
// роя (остальные остаются при герое, вихря нет). При отпускании копьё летит
// жёсткой линией на большой скорости и пробивает дроны насквозь.

let spearActive = false;
let spearForm = 0; // 0..1 плавная сборка копья
const spearDir = { x: 1, y: 0 };
const spearSet = [];

// сколько держать ПКМ до готовности удара
function attackMinHold() {
  if (currentWeapon === "katana") return SETTINGS.katana.cut.minHold;
  return currentWeapon === "spear"
    ? SETTINGS.spear.minHold
    : SETTINGS.vortex.minHold;
}

function spearSelect() {
  const S = SETTINGS.spear;
  const fol = [];
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.mode === "follow" && !(p.atkPhase >= 0) && !(p.spearLife > 0)) {
      fol.push(p);
    }
  }
  const cnt = Math.min(fol.length, S.count);
  for (let k = 0; k < cnt; k++) {
    const j = k + Math.floor(Math.random() * (fol.length - k));
    const t = fol[k];
    fol[k] = fol[j];
    fol[j] = t;
  }
  spearSet.length = 0;
  for (let k = 0; k < cnt; k++) {
    const p = fol[k];
    p.spearOn = true;
    p.spearS = cnt > 1 ? k / (cnt - 1) : 1; // 0 — хвост, 1 — остриё
    p.spearSide = 0;
    p.spearSign = k % 2 ? 1 : -1;
    spearSet.push(p);
  }
}

function spearClear() {
  for (let i = 0; i < spearSet.length; i++) spearSet[i].spearOn = false;
  spearSet.length = 0;
  spearActive = false;
  spearForm = 0;
}

function updateSpear(dt, aiming) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.spearLife > 0) p.spearLife -= dt;
  }
  if (!aiming) {
    if (spearActive) spearClear();
    return;
  }
  if (!spearActive) {
    spearActive = true;
    spearSelect();
  }
  spearForm = Math.min(1, spearForm + dt / SETTINGS.spear.formTime);
  const dx = pointer.screenX + camera.x - pointer.aimAnchorX;
  const dy = pointer.screenY + camera.y - pointer.aimAnchorY;
  const d = Math.hypot(dx, dy);
  if (d > 6) {
    spearDir.x = dx / d;
    spearDir.y = dy / d;
  }
}

// цель частицы копья: точка на линии от героя к курсору
function spearTarget(p, sw, out) {
  const S = SETTINGS.spear;
  const s = p.spearS;
  const dist = S.offset + s * S.length;
  // древко — прямая линия; наконечник чуть расширяется и сходит на острие
  const h0 = 1 - S.headLen;
  const side =
    s > h0
      ? ((k) => (p.spearSign || 1) * S.headWidth * Math.sin(Math.PI * k))(
          (s - h0) / S.headLen,
        )
      : 0;
  const x = sw.leadX + spearDir.x * dist - spearDir.y * side;
  const y = sw.leadY + spearDir.y * dist + spearDir.x * side;
  p.spearTx = x;
  p.spearTy = y;
  const f = spearForm;
  out.x += (x - out.x) * f;
  out.y += (y - out.y) * f;
  out.stiff += (SETTINGS.stiffness * S.stiffMult - out.stiff) * f;
}

// 0..1: насколько бросок «прямой». Далеко от героя — 1 (летит как луч),
// ближе — слабее бросок и баллистическая дуга
function spearStraightness(dist) {
  const S = SETTINGS.spear;
  const span = SETTINGS.attackMaxDragDistance - SETTINGS.attackMinDragDistance;
  const t = span > 0 ? (dist - SETTINGS.attackMinDragDistance) / span : 1;
  return Math.max(0, Math.min(1, t / S.straightAt));
}

// параметры броска по расстоянию курсора от героя
function spearThrowParams(dist) {
  const S = SETTINGS.spear;
  const k = spearStraightness(dist);
  const e = k * k * (3 - 2 * k);
  return {
    speed: S.minSpeed + (S.speed - S.minSpeed) * e,
    gravity: S.gravity * (1 - e),
    life: S.ballisticLife + (S.life - S.ballisticLife) * e,
    straight: e,
  };
}

// отрезок (x0,y0)->(x1,y1) пересёк поверхность сверху
function spearSurfaceSeg(x0, y0, x1, y1) {
  const list = solidSurfaces();
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (x1 < s.x || x1 > s.x + s.w) continue;
    if (y0 <= s.y && y1 >= s.y) return s;
  }
  return null;
}

// отрезок вошёл в здание сбоку: { x, y, nx } или null
function spearWallSeg(x0, y0, x1, y1) {
  if (!SETTINGS.spear.breakOnBuildings) return null;
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (y1 <= b.y) continue;
    const r = b.x + b.w;
    if (x0 < b.x && x1 >= b.x) {
      return { x: b.x, y: y1, nx: -1 };
    }
    if (x0 > r && x1 <= r) {
      return { x: r, y: y1, nx: 1 };
    }
  }
  return null;
}

function spearSurfaceHit(p) {
  return spearSurfaceSeg(p.prevX, p.prevY, p.x, p.y);
}

// копьё врезалось: все его частицы разлетаются веером от точки удара
// (nx, ny — нормаль поверхности наружу)
function spearShatter(hx, hy, nx, ny) {
  const S = SETTINGS.spear;
  sfx.spearShatter(hx);
  const base = Math.atan2(ny, nx);
  for (let i = 0; i < particles.length; i++) {
    const q = particles[i];
    if (!(q.spearLife > 0)) continue;
    q.spearLife = 0;
    q.spearG = 0;
    q.mode = "follow";
    const th = base + (Math.random() - 0.5) * 2.4;
    const sp = S.shatterSpeed * (0.35 + Math.random() * 0.9);
    q.x = hx + nx * 2 + (Math.random() - 0.5) * 14 * Math.abs(ny);
    q.y = hy + ny * 2 - Math.random() * 3 * Math.abs(ny) + (Math.random() - 0.5) * 14 * Math.abs(nx);
    q.prevX = q.x;
    q.prevY = q.y;
    q.vx = Math.cos(th) * sp;
    q.vy = Math.sin(th) * sp;
    attackInertiaStart(q);
    q.atkFlightMax = S.shatterFlight * (0.6 + Math.random() * 0.8);
  }
  for (let i = 0; i < S.shatterSparks; i++) {
    const th = base + (Math.random() - 0.5) * 2.6;
    const sp = 200 + Math.random() * 700;
    const life = 0.3 + Math.random() * 0.5;
    junk.push({
      kind: "spark",
      x: hx + nx * 2 + (Math.random() - 0.5) * 20 * Math.abs(ny),
      y: hy + ny * 2 + (Math.random() - 0.5) * 20 * Math.abs(nx),
      vx: Math.cos(th) * sp,
      vy: Math.sin(th) * sp,
      rot: 0,
      spin: 0,
      r: 1 + Math.random() * 1.6,
      rb: 1.2,
      color: brPick(DRONE_SPARKS),
      life,
      fade: life,
      grounded: false,
      culled: false,
    });
  }
}

// проверка столкновений летящей частицы копья (земля/крыши — сверху, здания — сбоку)
function spearCollide(p) {
  const surf = spearSurfaceHit(p);
  if (surf) {
    spearShatter(p.x, surf.y, 0, -1);
    return true;
  }
  const w = spearWallSeg(p.prevX, p.prevY, p.x, p.y);
  if (w) {
    spearShatter(w.x, w.y, w.nx, 0);
    return true;
  }
  return false;
}

// баллистическое копьё поворачивается вдоль вектора скорости: только позиции вокруг центра
// (скорости не трогаем — центр идёт ровно по пунктиру)
const spearGroupAng = {};
let spearGroupSeq = 0;
function spearFlightStep() {
  const g = {};
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (!(p.spearLife > 0) || !p.spearG) continue;
    const o = g[p.spearGrp] || (g[p.spearGrp] = { n: 0, x: 0, y: 0, vx: 0, vy: 0 });
    o.n++;
    o.x += p.x;
    o.y += p.y;
    o.vx += p.vx;
    o.vy += p.vy;
  }
  for (const k in spearGroupAng) if (!g[k]) delete spearGroupAng[k];
  for (const k in g) {
    const o = g[k];
    const cx = o.x / o.n;
    const cy = o.y / o.n;
    const ang = Math.atan2(o.vy, o.vx);
    const prev = spearGroupAng[k] === undefined ? ang : spearGroupAng[k];
    let da = ang - prev;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    spearGroupAng[k] = ang;
    if (Math.abs(da) < 1e-5) continue;
    const c = Math.cos(da);
    const s = Math.sin(da);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!(p.spearLife > 0) || !p.spearG || String(p.spearGrp) !== k) continue;
      const rx = p.x - cx;
      const ry = p.y - cy;
      p.x = cx + rx * c - ry * s;
      p.y = cy + rx * s + ry * c;
    }
  }
}

// траектория броска от центра копья (для превью дуги и тестов)
function spearTrace(cx, cy, nx, ny, tp, steps) {
  const pts = [{ x: cx, y: cy }];
  let x = cx, y = cy;
  let vx = nx * tp.speed;
  let vy = ny * tp.speed;
  const dt = 1 / 60;
  for (let i = 0; i < steps; i++) {
    vy += tp.gravity * dt;
    const x0 = x, y0 = y;
    x += vx * dt;
    y += vy * dt;
    const surf = spearSurfaceSeg(x0, y0, x, y);
    if (surf) {
      pts.push({ x, y: surf.y, hit: true });
      break;
    }
    const w = spearWallSeg(x0, y0, x, y);
    if (w) {
      pts.push({ x: w.x, y: w.y, hit: true });
      break;
    }
    pts.push({ x, y });
    if (i * dt > tp.life) break;
  }
  return pts;
}

function fireSpear(nx, ny, dist) {
  const S = SETTINGS.spear;
  const tp = spearThrowParams(dist === undefined ? 1e9 : dist);
  const grp = ++spearGroupSeq;
  spearGroupAng[grp] = Math.atan2(ny, nx);
  for (let i = 0; i < spearSet.length; i++) {
    const p = spearSet[i];
    p.spearOn = false;
    if (p.mode !== "follow") continue;
    // вылет строго из ровной линии, вдоль направления выстрела
    if (p.spearTx !== undefined) {
      const dist = S.offset + p.spearS * S.length;
      p.x = pointer.aimAnchorX + nx * dist;
      p.y = pointer.aimAnchorY + ny * dist;
    }
    p.prevX = p.x;
    p.prevY = p.y;
    p.vx = nx * tp.speed;
    p.vy = ny * tp.speed;
    attackInertiaStart(p);
    p.atkFlightMax = Math.max(S.flight, tp.life);
    p.spearLife = tp.life;
    p.spearG = tp.gravity;
    p.spearGrp = grp;
  }
  spearSet.length = 0;
  spearActive = false;
  spearForm = 0;
}
