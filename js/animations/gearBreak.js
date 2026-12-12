// Анимация: оборудование на крыше разбито в хлам — кусочки металла, прутья, искры.
const GEAR_METAL = [
  "#9fb4ba",
  "#7d949b",
  "#c4d2d6",
  "#5e747b",
  "#47595f",
  "#2f444b",
  "#b8c6ca",
];

function breakGear(g) {
  g.dead = true;
  const u = CITY_PX_PER_M;
  const J = SETTINGS.props.junk;
  const C = SETTINGS.roofGear;
  const gx = g.b.x + g.ox;
  const cy = g.b.y - g.h / 2;
  sfx.gearBreak(gx);
  const hasHit = g.hitX !== 0 || g.hitY !== 0;
  const ox = hasHit ? g.hitX : gx;
  const oy = hasHit ? g.hitY : cy;

  const velocity = (wx, wy, power) => {
    let dx = wx - ox;
    let dy = wy - oy;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const m = (0.35 + Math.random() * 0.9) * J.burst * power;
    let vx = dx * m + (Math.random() - 0.5) * 140;
    let vy = dy * m - 120 - Math.random() * 260;
    const sp = Math.hypot(vx, vy);
    if (sp > J.maxSpeed) {
      vx *= J.maxSpeed / sp;
      vy *= J.maxSpeed / sp;
    }
    return { vx, vy };
  };

  // кусочки металла — случайные треугольники по габариту предмета
  const nTri = brInt(C.pieces);
  for (let k = 0; k < nTri; k++) {
    const wx = gx + brRange(-g.w * 0.45, g.w * 0.45);
    const wy = g.b.y - Math.random() * g.h;
    const s = brRange(0.08, 0.2) * u;
    const a0 = Math.random() * Math.PI * 2;
    const pts = [];
    for (let q = 0; q < 3; q++) {
      const a = a0 + (q * Math.PI * 2) / 3 + brRange(-0.5, 0.5);
      const rr = s * brRange(0.55, 1);
      pts.push(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    pushTri(
      wx,
      wy,
      pts,
      Math.random() * Math.PI * 2,
      velocity(wx, wy, 1),
      brPick(GEAR_METAL),
    );
  }

  // прутья / лопасти: у антенны — звенья мачты, у остальных — пара обломков
  const nRod = g.type === "antenna" ? 6 : 3;
  for (let k = 0; k < nRod; k++) {
    const len =
      g.type === "antenna"
        ? (g.h / nRod) * brRange(0.5, 1)
        : 0.35 * u * brRange(0.6, 1);
    const wx = gx + brRange(-g.w * 0.3, g.w * 0.3);
    const wy = g.b.y - (g.type === "antenna" ? (k + 0.5) * (g.h / nRod) : Math.random() * g.h);
    const v = velocity(wx, wy, 0.9);
    junk.push({
      kind: "part",
      shape: "rod",
      w: len,
      h: g.type === "antenna" ? 4 : 5,
      x: wx,
      y: wy,
      vx: v.vx,
      vy: v.vy,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 22,
      r: len / 2,
      rb: 2.5,
      color: brPick(GEAR_METAL),
      life: J.life,
      fade: J.fadeTail,
      grounded: false,
      culled: false,
    });
  }

  // искры
  for (let k = 0; k < 10; k++) {
    const life = 0.2 + Math.random() * 0.35;
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 420;
    junk.push({
      kind: "spark",
      x: gx + brRange(-g.w * 0.3, g.w * 0.3),
      y: cy + brRange(-g.h * 0.3, g.h * 0.3),
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 120,
      rot: 0,
      spin: 0,
      r: 0.9 + Math.random() * 1.3,
      rb: 1.2,
      color: brPick(DRONE_SPARKS),
      life,
      fade: life,
      grounded: false,
      culled: false,
    });
  }
  trimJunk();
}
