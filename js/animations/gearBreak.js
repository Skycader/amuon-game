// Анимация: оборудование на крыше ломается в два этапа.
// 1) Пока копится урон — кренится, искрит, из него сыплются обломки поменьше.
// 2) Добит — разваливается на свои настоящие детали (панели, штыри, чаша,
//    листы корпуса), они падают на крышу и лежат; на месте остаётся
//    покорёженный остов (см. drawGearWreck), а не пустое место.
const GEAR_SHARD = ["#9fb4ba", "#7d949b", "#c4d2d6", "#5e747b", "#47595f"];

function gearSpark(x, y, n, speed) {
  for (let k = 0; k < n; k++) {
    const life = 0.15 + Math.random() * 0.3;
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.3 + Math.random() * 0.8);
    junk.push({
      kind: "spark",
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 100,
      rot: 0,
      spin: 0,
      r: 0.9 + Math.random() * 1.2,
      rb: 1.2,
      color: brPick(DRONE_SPARKS),
      life,
      fade: life,
      grounded: false,
      culled: false,
    });
  }
}

// скорость обломка: разлёт от точки удара
function gearVelocity(g, wx, wy, power) {
  const J = SETTINGS.props.junk;
  const hasHit = g.hitX !== 0 || g.hitY !== 0;
  const ox = hasHit ? g.hitX : g.b.x + g.ox;
  const oy = hasHit ? g.hitY : g.b.y - g.h / 2;
  let dx = wx - ox;
  let dy = wy - oy;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d;
  dy /= d;
  const m = (0.3 + Math.random() * 0.7) * J.burst * power;
  let vx = dx * m + (Math.random() - 0.5) * 120;
  let vy = dy * m - 90 - Math.random() * 220;
  const sp = Math.hypot(vx, vy);
  if (sp > J.maxSpeed) {
    vx *= J.maxSpeed / sp;
    vy *= J.maxSpeed / sp;
  }
  return { vx, vy };
}

// промежуточная поломка: срывается одна деталь, предмет кренится сильнее
function gearDamageStage(g) {
  if (!g.parts) g.parts = gearParts(g);
  const gx = g.b.x + g.ox;
  const cy = g.b.y - g.h * 0.6;
  gearSpark(gx, cy, 6, 380);
  sfx.hit("gear", gx, 0.8);
  const n = Math.min(2, g.parts.length - 3);
  for (let k = 0; k < n; k++) {
    const i = (Math.random() * g.parts.length) | 0;
    const q = g.parts.splice(i, 1)[0];
    const wx = gx + q.lx * g.flip;
    const wy = g.b.y - q.ly;
    gearEmitPart(g, q, gearVelocity(g, wx, wy, 0.8), false);
  }
}

function breakGear(g) {
  g.dead = true;
  const u = CITY_PX_PER_M;
  const gx = g.b.x + g.ox;
  const cy = g.b.y - g.h / 2;
  sfx.gearBreak(gx);
  if (!g.parts) g.parts = gearParts(g);

  // все оставшиеся детали отлетают целыми кусками
  for (const q of g.parts) {
    const wx = gx + q.lx * g.flip;
    const wy = g.b.y - q.ly;
    gearEmitPart(g, q, gearVelocity(g, wx, wy, 0.9), true);
  }
  g.parts = null;

  // осколки поменьше: оборванные куски жести и металла
  const nTri = brInt(SETTINGS.roofGear.shards);
  for (let k = 0; k < nTri; k++) {
    const wx = gx + brRange(-g.w * 0.45, g.w * 0.45);
    const wy = g.b.y - Math.random() * g.h;
    const s = brRange(0.07, 0.16) * u;
    const a0 = Math.random() * Math.PI * 2;
    const pts = [];
    for (let q = 0; q < 3; q++) {
      const a = a0 + (q * Math.PI * 2) / 3 + brRange(-0.5, 0.5);
      const rr = s * brRange(0.55, 1);
      pts.push(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    pushTri(wx, wy, pts, Math.random() * Math.PI * 2, gearVelocity(g, wx, wy, 1), brPick(GEAR_SHARD));
  }
  gearSpark(gx, cy, 14, 480);
  trimJunk();
}
