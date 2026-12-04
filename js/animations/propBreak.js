// Анимация: разрушение бака (32-40 треугольников + мусор) и разрыв мешка
// (лоскуты плёнки + россыпь серых кружков).

const BIN_COLORS = [
  "#2c3b40",
  "#364850",
  "#25323a",
  "#42565e",
  "#1f2b30",
  "#4a5a60",
  "#5c4a3c",
];
const BAG_COLORS = ["#10171b", "#18222a", "#1f2b33", "#26343d"];
const TRASH_COLORS = [
  "#8a9296",
  "#6b7377",
  "#9aa2a6",
  "#565d61",
  "#b0b6b9",
  "#767e82",
];

function brPick(arr) {
  return arr[(Math.random() * arr.length) | 0];
}
function brRange(a, b) {
  return a + Math.random() * (b - a);
}
function brInt(range) {
  return range[0] + ((Math.random() * (range[1] - range[0] + 1)) | 0);
}

// скорость обломка в мировой точке: скорость тела + вращение + разлёт от удара
function brVelocity(b, wx, wy, power) {
  const J = SETTINGS.props.junk;
  const bx = b.vx - b.spin * (wy - b.y);
  const by = b.vy + b.spin * (wx - b.x);
  const ox = b.hitN > 0 ? b.hitX : b.x;
  const oy = b.hitN > 0 ? b.hitY : b.y;
  let dx = wx - ox;
  let dy = wy - oy;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d;
  dy /= d;
  const m = (0.35 + Math.random() * 0.9) * J.burst * power;
  let vx = bx + dx * m + (Math.random() - 0.5) * 120;
  let vy = by + dy * m - Math.random() * 180;
  const sp = Math.hypot(vx, vy);
  if (sp > J.maxSpeed) {
    vx *= J.maxSpeed / sp;
    vy *= J.maxSpeed / sp;
  }
  return { vx, vy };
}

function pushTri(wx, wy, pts, rot, v, color) {
  const J = SETTINGS.props.junk;
  let r = 0;
  for (let k = 0; k < 3; k++) r = Math.max(r, Math.hypot(pts[k * 2], pts[k * 2 + 1]));
  junk.push({
    kind: "tri",
    x: wx,
    y: wy,
    vx: v.vx,
    vy: v.vy,
    rot,
    spin: (Math.random() - 0.5) * 36,
    pts,
    r,
    rb: r * 0.55,
    color,
    life: J.life,
    fade: J.fadeTail,
    grounded: false,
    culled: false,
  });
}

function pushDot(wx, wy, v) {
  const J = SETTINGS.props.junk;
  const r = 1.4 + Math.random() * 2.2;
  junk.push({
    kind: "dot",
    x: wx,
    y: wy,
    vx: v.vx,
    vy: v.vy,
    rot: 0,
    spin: 0,
    r,
    rb: r,
    color: brPick(TRASH_COLORS),
    life: J.life,
    fade: J.fadeTail,
    grounded: false,
    culled: false,
  });
}

// локальная точка тела -> мировая
function brWorld(b, lx, ly) {
  const c = Math.cos(b.rot);
  const s = Math.sin(b.rot);
  return { x: b.x + c * lx - s * ly, y: b.y + s * lx + c * ly };
}

function brEmitTri(b, A, B, C, color) {
  const cx = (A[0] + B[0] + C[0]) / 3;
  const cy = (A[1] + B[1] + C[1]) / 3;
  const w = brWorld(b, cx, cy);
  const v = brVelocity(b, w.x, w.y, 1);
  pushTri(
    w.x,
    w.y,
    [A[0] - cx, A[1] - cy, B[0] - cx, B[1] - cy, C[0] - cx, C[1] - cy],
    b.rot,
    v,
    color,
  );
}

function shatterBin(b) {
  const cfg = SETTINGS.props.bin;
  const cols = brInt(cfg.cols);
  const rows = cfg.rows;
  const gw = b.w / cols;
  const gh = b.h / rows;
  const grid = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      let x = -b.w / 2 + i * gw;
      let y = -b.h / 2 + j * gh;
      if (i > 0 && i < cols) x += brRange(-0.32, 0.32) * gw;
      if (j > 0 && j < rows) y += brRange(-0.32, 0.32) * gh;
      grid.push([x, y]);
    }
  }
  const at = (i, j) => grid[j * (cols + 1) + i];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const A = at(i, j);
      const B = at(i + 1, j);
      const C = at(i + 1, j + 1);
      const D = at(i, j + 1);
      if (Math.random() < 0.5) {
        brEmitTri(b, A, B, C, brPick(BIN_COLORS));
        brEmitTri(b, A, C, D, brPick(BIN_COLORS));
      } else {
        brEmitTri(b, A, B, D, brPick(BIN_COLORS));
        brEmitTri(b, B, C, D, brPick(BIN_COLORS));
      }
    }
  }
  // мусор, что был внутри
  const n = brInt(cfg.dots);
  for (let k = 0; k < n; k++) {
    const w = brWorld(
      b,
      brRange(-b.w * 0.4, b.w * 0.4),
      -b.h / 2 + Math.random() * b.h * 0.35,
    );
    pushDot(w.x, w.y, brVelocity(b, w.x, w.y, 1.1));
  }
}

function shatterBag(b) {
  const cfg = SETTINGS.props.bag;
  const nv = b.verts.length;
  // лоскуты: веер треугольников из центра, часть пропускаем
  const order = [];
  for (let k = 0; k < nv; k++) order.push(k);
  for (let k = nv - 1; k > 0; k--) {
    const j = (Math.random() * (k + 1)) | 0;
    const t = order[k];
    order[k] = order[j];
    order[j] = t;
  }
  const shreds = Math.min(nv, brInt(cfg.shreds));
  for (let s = 0; s < shreds; s++) {
    const k = order[s];
    const P = b.verts[k];
    const Q = b.verts[(k + 1) % nv];
    brEmitTri(b, [0, 0], [P.x, P.y], [Q.x, Q.y], brPick(BAG_COLORS));
  }
  // содержимое вываливается
  const n = brInt(cfg.dots);
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * b.r * 0.8;
    const w = brWorld(b, Math.cos(a) * rad, Math.sin(a) * rad);
    pushDot(w.x, w.y, brVelocity(b, w.x, w.y, 1.25));
  }
}

function shatterProp(b) {
  if (b.type === "bin") shatterBin(b);
  else shatterBag(b);
  trimJunk();
}

// лишние обломки не удаляем рывком — они быстро испаряются
function trimJunk() {
  const max = SETTINGS.props.junk.max;
  let live = 0;
  for (let i = 0; i < junk.length; i++) if (!junk[i].culled) live++;
  let over = live - max;
  for (let i = 0; i < junk.length && over > 0; i++) {
    const j = junk[i];
    if (j.culled) continue;
    j.culled = true;
    j.fade = 1.2;
    j.life = Math.min(j.life, 1.2);
    over--;
  }
}
