// ---- мусорные баки и мешки: твёрдые тела на улице ----
const props = []; // баки / мешки
const junk = []; // обломки: треугольники и серые кружочки

// детерминированный ГСЧ — одинаковая расстановка при каждой загрузке
function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeBin(cx, bottomY, rnd) {
  const c = SETTINGS.props.bin;
  const w = c.wM * PX_PER_M;
  const h = c.hM * PX_PER_M;
  return {
    type: "bin",
    x: cx,
    y: bottomY - h / 2,
    vx: 0,
    vy: 0,
    rot: 0,
    spin: 0,
    w,
    h,
    r: Math.hypot(w, h) / 2,
    // радиус инерции^2 (момент инерции на единицу массы)
    rg2: (w * w + h * h) / 12,
    verts: [
      { x: -w / 2, y: -h / 2 },
      { x: w / 2, y: -h / 2 },
      { x: w / 2, y: h / 2 },
      { x: -w / 2, y: h / 2 },
    ],
    e: c.restitution,
    tone: Math.floor(rnd() * 3),
    dmg: 0,
    asleep: true,
    sleepT: 0,
    contact: false,
    hitN: 0,
    hitX: cx,
    hitY: bottomY,
  };
}

function makeBag(cx, bottomY, rnd) {
  const c = SETTINGS.props.bag;
  const r = c.rM * PX_PER_M * (0.85 + rnd() * 0.3);
  const verts = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const rad = r * (0.9 + rnd() * 0.2);
    verts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
  }
  return {
    type: "bag",
    x: cx,
    y: bottomY - r * 1.1,
    vx: 0,
    vy: 0,
    rot: rnd() * Math.PI * 2,
    spin: 0,
    w: r * 2,
    h: r * 2,
    r: r * 1.1,
    rg2: (r * r) / 2,
    verts,
    e: c.restitution,
    tone: Math.floor(rnd() * 4),
    dmg: 0,
    asleep: false, // чуть оседает после появления
    sleepT: 0,
    contact: false,
    hitN: 0,
    hitX: cx,
    hitY: bottomY,
  };
}

function spawnProps() {
  const L = SETTINGS.props.layout;
  const rnd = seededRandom(L.seed);
  const gy = GROUND_Y();
  let x = L.first;
  while (x < WORLD_W - 200) {
    if (rnd() < L.binChance) props.push(makeBin(x, gy, rnd));
    const bags = Math.floor(rnd() * (L.bagsMax + 1));
    for (let i = 0; i < bags; i++) {
      const bx = x + (rnd() < 0.5 ? -1 : 1) * (28 + rnd() * 70);
      props.push(makeBag(bx, gy, rnd));
    }
    x += L.stepMin + rnd() * (L.stepMax - L.stepMin);
  }
}
spawnProps();
