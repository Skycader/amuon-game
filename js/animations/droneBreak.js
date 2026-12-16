// Анимация: сбитый дрон разлетается на запчасти (корпус, лучи, моторы,
// лопасти, шасси, подвес с камерой). Без огня и взрыва — только мелкие
// холодные искры короткого замыкания и пластиковая крошка.

const DRONE_SPARKS = ["#dff6ff", "#9fe3ff", "#ffffff", "#bfeaff"];
const DRONE_SILVER = ["#b9c0c4", "#a8b0b5", "#c6ccd0"];

// описание запчастей в долях size; координаты локальные (y вниз)
function droneParts(s) {
  const dark = "#23282c";
  const mid = "#3a4146";
  const list = [];
  const rod = (x1, y1, x2, y2, th, color) =>
    list.push({
      shape: "rod",
      lx: (x1 + x2) / 2,
      ly: (y1 + y2) / 2,
      a: Math.atan2(y2 - y1, x2 - x1),
      w: Math.hypot(x2 - x1, y2 - y1) * s,
      h: th * s,
      color,
    });
  const rect = (x, y, w, h, color) =>
    list.push({ shape: "rect", lx: x, ly: y, a: 0, w: w * s, h: h * s, color });

  // корпус: серебристая «магниевая» оболочка + тёмный верх и низ
  rect(0, 0, 0.36, 0.1, brPick(DRONE_SILVER));
  rect(0, -0.07, 0.2, 0.05, dark);
  rect(0, 0.06, 0.3, 0.04, mid);
  // лучи, моторы, лопасти (по две на ротор)
  const arms = [
    [-1, 0.14, -0.02, 0.36, -0.1, 1],
    [1, 0.14, -0.02, 0.36, -0.1, 1],
    [-1, 0.1, -0.04, 0.26, -0.15, 0.8],
    [1, 0.1, -0.04, 0.26, -0.15, 0.8],
  ];
  for (const [sg, x0, y0, x1, y1, k] of arms) {
    rod(sg * x0, y0, sg * x1, y1, 0.03, mid);
    rect(sg * x1, y1 - 0.005, 0.05 * k, 0.06 * k, dark);
    for (let b = 0; b < 2; b++) {
      list.push({
        shape: "blade",
        lx: sg * x1,
        ly: y1 - 0.04,
        a: brRange(-0.3, 0.3),
        w: 0.15 * s * k,
        h: 0.03 * s,
        color: "#15191c",
      });
    }
  }
  // шасси
  rod(-0.1, 0.04, -0.19, 0.17, 0.02, dark);
  rod(0.1, 0.04, 0.19, 0.17, 0.02, dark);
  // подвес с камерой
  rect(0, 0.13, 0.1, 0.08, dark);
  list.push({
    shape: "lens",
    lx: 0,
    ly: 0.14,
    a: 0,
    w: 0.05 * s,
    h: 0.05 * s,
    color: "#5fd4ff",
  });
  return list;
}

// Пробитие копьём: дрон распадается на 3–5 крупных деталей, которые
// уносит по ходу копья (корпус, два луча с моторами, подвес, винт).
// микродетали: 10-15 мелочей (пружинки, винтики, шестерёнки, пропеллеры,
// проводки) выпадают из дрона, падают и лежат microLife секунд
const DRONE_MICRO = ["spring", "bolt", "cog", "prop", "wire", "chip"];
const DRONE_MICRO_COL = ["#b9c0c4", "#8d979c", "#5d666b", "#d0a85a", "#2d3338", "#3fae8f", "#c6ccd0"];

function spawnDroneMicro(d, hx, hy, push) {
  const D = SETTINGS.drones;
  const n = brInt(D.micro);
  for (let i = 0; i < n; i++) {
    const shape = brPick(DRONE_MICRO);
    const a = Math.random() * Math.PI * 2;
    const m = 60 + Math.random() * 420;
    const w =
      shape === "prop" ? 13 + Math.random() * 6
      : shape === "spring" ? 8 + Math.random() * 5
      : shape === "wire" ? 9 + Math.random() * 8
      : shape === "cog" ? 5 + Math.random() * 3
      : 3.5 + Math.random() * 3;
    const h = shape === "prop" ? 3 : shape === "spring" ? 3.5 : shape === "wire" ? 2 : w;
    junk.push({
      kind: "part",
      shape,
      w,
      h,
      x: d.x + (Math.random() - 0.5) * 20,
      y: d.y + (Math.random() - 0.5) * 12,
      vx: d.vx * 0.6 + Math.cos(a) * m + hx * push * 0.4,
      vy: d.vy * 0.6 + Math.sin(a) * m - 80 - Math.random() * 200,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 30,
      r: w / 2,
      rb: Math.max(1.5, h / 2),
      color: brPick(DRONE_MICRO_COL),
      life: D.microLife * (0.9 + Math.random() * 0.2),
      fade: 6,
      grounded: false,
      culled: false,
    });
  }
}

function destroyDroneChunks(d, nx, ny) {
  spawnDroneMicro(d, nx, ny, 300);
  sfx.droneBreak(d.x);
  const D = SETTINGS.drones;
  const S = SETTINGS.spear;
  const J = SETTINGS.props.junk;
  const s = D.size;
  const c = Math.cos(d.rot);
  const sn = Math.sin(d.rot);
  const ang = d.rot;
  // крупные куски: форма, смещение, размер, цвет
  const all = [
    { shape: "rect", lx: 0, ly: -0.01, w: 0.36, h: 0.13, a: 0, color: "#b9c0c4", keep: true },
    { shape: "rod", lx: -0.25, ly: -0.06, w: 0.4, h: 0.04, a: -0.3, color: "#3a4146" },
    { shape: "rod", lx: 0.25, ly: -0.06, w: 0.4, h: 0.04, a: 0.3, color: "#3a4146" },
    { shape: "rect", lx: 0, ly: 0.14, w: 0.12, h: 0.1, a: 0, color: "#23282c" },
    { shape: "blade", lx: 0.36, ly: -0.15, w: 0.3, h: 0.035, a: 0.2, color: "#15191c" },
  ];
  const n = brInt(S.chunks);
  const pick = [all[0]];
  const rest = all.slice(1).sort(() => Math.random() - 0.5);
  for (let i = 0; pick.length < n && i < rest.length; i++) pick.push(rest[i]);

  for (let i = 0; i < pick.length; i++) {
    const q = pick[i];
    const lx = q.lx * s;
    const ly = q.ly * s;
    const side = (Math.random() - 0.5) * 2;
    const m = S.chunkPush * (0.7 + Math.random() * 0.6);
    let vx = d.vx * 0.4 + nx * m - ny * side * 90 + (lx > 0 ? 60 : -60);
    let vy = d.vy * 0.4 + ny * m + nx * side * 90 - 80 - Math.random() * 120;
    junk.push({
      kind: "part",
      shape: q.shape,
      w: q.w * s,
      h: q.h * s,
      x: d.x + c * lx - sn * ly,
      y: d.y + sn * lx + c * ly,
      vx,
      vy,
      rot: ang + q.a,
      spin: d.spin + (Math.random() - 0.5) * 18,
      r: (Math.max(q.w, q.h) * s) / 2,
      rb: Math.max(2, (Math.min(q.w, q.h) * s) / 2),
      color: q.color,
      life: J.life,
      fade: J.fadeTail,
      grounded: false,
      culled: false,
    });
  }
  // пара искр в месте пробоя
  for (let k = 0; k < 4; k++) {
    const life = 0.2 + Math.random() * 0.3;
    junk.push({
      kind: "spark",
      x: d.x,
      y: d.y,
      vx: nx * 300 + (Math.random() - 0.5) * 300,
      vy: ny * 300 + (Math.random() - 0.5) * 300,
      rot: 0,
      spin: 0,
      r: 1,
      rb: 1,
      color: brPick(DRONE_SPARKS),
      life,
      fade: life,
      grounded: false,
      culled: false,
    });
  }
  trimJunk();
}

function destroyDrone(d) {
  sfx.droneBreak(d.x);
  const D = SETTINGS.drones;
  const J = SETTINGS.props.junk;
  const s = D.size;
  const c = Math.cos(d.rot);
  const sn = Math.sin(d.rot);
  const hs = Math.hypot(d.hitVX, d.hitVY);
  const hx = hs > 1 ? d.hitVX / hs : 0;
  const hy = hs > 1 ? d.hitVY / hs : 0;
  const push = Math.min(1500, hs) * 0.45;
  spawnDroneMicro(d, hx, hy, push);

  const parts = droneParts(s);
  for (let i = 0; i < parts.length; i++) {
    const q = parts[i];
    const lx = q.lx * s;
    const ly = q.ly * s;
    const wx = d.x + c * lx - sn * ly;
    const wy = d.y + sn * lx + c * ly;
    let rx = wx - d.x;
    let ry = wy - d.y;
    const rl = Math.hypot(rx, ry) || 1;
    rx /= rl;
    ry /= rl;
    const m = (0.4 + Math.random() * 0.9) * D.burst;
    let vx = d.vx + rx * m + hx * push + (Math.random() - 0.5) * 160;
    let vy = d.vy + ry * m + hy * push - Math.random() * 260;
    const sp = Math.hypot(vx, vy);
    if (sp > J.maxSpeed) {
      vx *= J.maxSpeed / sp;
      vy *= J.maxSpeed / sp;
    }
    const fast = q.shape === "blade";
    junk.push({
      kind: "part",
      shape: q.shape,
      w: q.w,
      h: q.h,
      x: wx,
      y: wy,
      vx,
      vy,
      rot: d.rot + q.a,
      spin: d.spin + (Math.random() - 0.5) * (fast ? 70 : 34),
      r: Math.max(q.w, q.h) / 2,
      rb: Math.max(1.5, Math.min(q.w, q.h) / 2),
      color: q.color,
      life: J.life,
      fade: J.fadeTail,
      grounded: false,
      culled: false,
    });
  }

  // искры: короткоживущие светящиеся точки
  const ns = brInt(D.sparks);
  for (let k = 0; k < ns; k++) {
    const a = Math.random() * Math.PI * 2;
    const m = 120 + Math.random() * 380;
    const life = 0.25 + Math.random() * 0.4;
    const r = 0.8 + Math.random() * 1.0;
    junk.push({
      kind: "spark",
      x: d.x + Math.cos(a) * 6,
      y: d.y + Math.sin(a) * 6,
      vx: d.vx * 0.5 + Math.cos(a) * m + hx * push * 0.5,
      vy: d.vy * 0.5 + Math.sin(a) * m - 120,
      rot: 0,
      spin: 0,
      r,
      rb: r,
      color: brPick(DRONE_SPARKS),
      life,
      fade: life,
      grounded: false,
      culled: false,
    });
  }
  // мелкая серая крошка
  for (let k = 0; k < 8; k++) {
    const a = Math.random() * Math.PI * 2;
    const m = 120 + Math.random() * 520;
    pushDot(d.x, d.y, { vx: d.vx + Math.cos(a) * m, vy: d.vy + Math.sin(a) * m - 100 });
  }

  trimJunk();
}
