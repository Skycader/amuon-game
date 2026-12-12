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
  if (b.smash) {
    // раздавлен сверху: в стороны от центра, чуть вверх
    const side = wx === b.x ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(wx - b.x);
    const m = SETTINGS.props.bin.stompSide * (0.25 + Math.random() * 0.85) * power;
    return {
      vx: side * m,
      vy: -(80 + Math.random() * 420) * power,
    };
  }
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

// Бак не исчезает: остаётся твёрдым телом в props (type "wreck"), которое
// можно пинать. Его вершины за ~0,3 с переходят от целого корпуса к смятому
// контуру: зазубренный перекошенный верх, вмятины, корпус раздаётся вширь.
function bendIntoWreck(b) {
  const J = SETTINGS.props.junk;
  const W = SETTINGS.props.wreck;
  const w = b.w;
  const h = b.h;
  const hf = h * brRange(0.28, 0.4);
  const top = h / 2 - hf;
  const sx = brRange(1.08, 1.25);
  const hw = (w / 2) * sx;
  b.from = [
    [-w / 2, -h / 2],
    [-w / 6, -h / 2],
    [w / 6, -h / 2],
    [w / 2, -h / 2],
    [w / 2, 0],
    [w / 2, h / 2],
    [w / 6, h / 2],
    [-w / 6, h / 2],
    [-w / 2, h / 2],
    [-w / 2, 0],
  ];
  // вмятина: одна из верхних точек уходит глубоко вниз
  const dent = (Math.random() * 4) | 0;
  const topY = (k) =>
    top + hf * (k === dent ? brRange(0.55, 0.85) : brRange(0, 0.4));
  b.to = [
    [-hw, topY(0)],
    [-w * brRange(0.1, 0.26), topY(1)],
    [w * brRange(0.1, 0.26), topY(2)],
    [hw, topY(3)],
    [hw * brRange(1.0, 1.08), top + hf * brRange(0.6, 0.85)],
    [hw, h / 2],
    [w / 6, h / 2],
    [-w / 6, h / 2],
    [-hw, h / 2],
    [-hw * brRange(1.0, 1.08), top + hf * brRange(0.6, 0.85)],
  ];
  b.verts = b.from.map((p) => ({ x: p[0], y: p[1] }));
  b.type = "wreck";
  b.crush = 0;
  b.e = W.restitution;
  b.dmg = 0;
  b.life = J.life;
  b.fade = J.fadeTail;
  b.asleep = false;
  b.sleepT = 0;
  if (b.smash) {
    // раздавлен сверху — гасим скорость, груда оседает на месте
    b.vx *= 0.3;
    b.vy = 0;
    b.spin *= 0.3;
  }
}

// сминание: интерполяция вершин; по завершении — пересчёт центра масс
function advanceCrush(b, dt) {
  if (b.crush >= 1) return;
  b.crush = Math.min(1, b.crush + dt / SETTINGS.props.wreck.crushTime);
  const u = 1 - b.crush;
  const e = 1 - u * u * u; // быстрый старт, мягкое оседание
  for (let k = 0; k < b.verts.length; k++) {
    const a = b.from[k];
    const t = b.to[k];
    b.verts[k].x = a[0] + (t[0] - a[0]) * e;
    b.verts[k].y = a[1] + (t[1] - a[1]) * e;
  }
  if (b.crush < 1) return;

  let minX = 1e9;
  let maxX = -1e9;
  let minY = 1e9;
  let maxY = -1e9;
  for (const v of b.verts) {
    minX = Math.min(minX, v.x);
    maxX = Math.max(maxX, v.x);
    minY = Math.min(minY, v.y);
    maxY = Math.max(maxY, v.y);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  for (const v of b.verts) {
    v.x -= cx;
    v.y -= cy;
  }
  const c = Math.cos(b.rot);
  const s = Math.sin(b.rot);
  b.x += c * cx - s * cy;
  b.y += s * cx + c * cy;
  b.w = maxX - minX;
  b.h = maxY - minY;
  b.r = Math.hypot(b.w, b.h) / 2;
  b.rg2 = (b.w * b.w + b.h * b.h) / 12;
  b.asleep = false;
  b.sleepT = 0;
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

// игрок прыгнул на бак сверху: бак в хлам, мусор летит влево и вправо
function stompBin(b, impact) {
  b.smash = true;
  sfx.binBreak(b.x);
  b.hitN = 1;
  b.hitX = player.x + player.w / 2;
  b.hitY = b.y - b.h / 2;
  shatterBin(b);
  bendIntoWreck(b);
  trimJunk();
  player.landFlash = Math.max(player.landFlash, 0.3);
  spawnSurfaceChunks("ground", b.hitX, b.hitY, 0.6, 0, -1, "land");
}

// бак остаётся в props смятым телом, мешок исчезает (рвётся в клочья)
function shatterProp(b) {
  if (b.type === "bin") sfx.binBreak(b.x);
  else sfx.bagBreak(b.x);
  if (b.type === "bin") {
    shatterBin(b);
    bendIntoWreck(b);
  } else {
    const i = props.indexOf(b);
    if (i >= 0) props.splice(i, 1);
    shatterBag(b);
  }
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
