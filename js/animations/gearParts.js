// Детали оборудования на крыше: из них предмет разваливается по-настоящему.
// Координаты локальные: lx — вправо от центра, ly — вверх от крыши (px).
const GP_AL = ["#b4c3c8", "#9fb0b5", "#c8d4d8", "#8ea3a9"];
const GP_PANEL = ["#e3eaec", "#d3dde0"];
const GP_DARK = ["#1d2a30", "#24343b"];
const GP_VENT = ["#22414b", "#2f5966", "#2a4d59", "#183039"];

function gpPart(lx, ly, w, h, shape, colors) {
  return { lx, ly, w, h, shape, color: colors[(Math.random() * colors.length) | 0] };
}

// список деталей предмета (крупные узнаваемые куски)
function gearParts(g) {
  const u = CITY_PX_PER_M;
  const w = g.w;
  const h = g.h;
  const L = [];
  const R = (a, b) => a + Math.random() * (b - a);
  if (g.type === "dish") {
    L.push(gpPart(0, h * 0.6, w * 0.95, w * 0.5, "bowl", ["#d3dde0", "#aebdc2"]));
    L.push(gpPart(0, h * 0.25, 0.42 * u, 4, "rod", GP_AL));
    L.push(gpPart(w * 0.3, h * 0.7, 0.34 * u, 3, "rod", GP_AL));
    L.push(gpPart(0, 2, w * 0.9, 4, "rect", ["#3b4f56"]));
    L.push(gpPart(w * 0.4, h * 0.7, 6, 6, "rect", GP_DARK));
  } else if (g.type === "vent") {
    L.push(gpPart(-w * 0.2, h * 0.7, w * 0.55, h * 0.4, "rect", GP_VENT));
    L.push(gpPart(w * 0.25, h * 0.6, w * 0.45, h * 0.5, "rect", GP_VENT));
    L.push(gpPart(0, h * 0.2, w * 0.6, h * 0.3, "rect", GP_VENT));
    L.push(gpPart(0, h + 2, w * 1.1, 5, "rect", ["#2f5966"]));
    for (let k = 0; k < 3; k++) {
      L.push(gpPart(R(-w * 0.2, w * 0.2), h * 0.5, h * 0.38, 4, "rod", ["#6fa3ae"]));
    }
    L.push(gpPart(0, h * 0.5, 6, 6, "lens", ["#c4d2d6"]));
    L.push(gpPart(w * 0.4, h * 0.5, w * 0.15, 3, "rect", ["#183039"]));
  } else if (g.sub >= 3) {
    // сотовые мачты: панели, поперечины, блоки, трубы
    const nm = g.sub === 4 ? 3 : 1;
    for (let m = 0; m < nm; m++) {
      const mx = nm === 1 ? 0 : (m - 1) * w * 0.36;
      L.push(gpPart(mx - 0.3 * u, h * R(0.5, 0.85), 0.12 * u, 0.58 * u, "rect", GP_PANEL));
      L.push(gpPart(mx + 0.3 * u, h * R(0.5, 0.85), 0.12 * u, 0.58 * u, "rect", GP_PANEL));
      L.push(gpPart(mx, h * R(0.45, 0.8), 0.6 * u, 3, "rod", GP_AL));
      L.push(gpPart(mx, h * R(0.2, 0.4), 4, h * 0.45, "rod", ["#8ea3a9"]));
      L.push(gpPart(mx + 0.1 * u, h * 0.4, 0.15 * u, 0.2 * u, "rect", GP_DARK));
    }
    if (g.sub === 4) {
      L.push(gpPart(0, h * 0.6, w * 0.7, 3, "rod", ["#7d949b"]));
      L.push(gpPart(w * 0.55, h * 0.4, 0.28 * u, 0.28 * u, "lens", ["#aebdc2"]));
    }
  } else if (g.sub === 2) {
    // сетка: рамка в кусках, труба, вибратор
    L.push(gpPart(-w * 0.3, h * 0.65, w * 0.45, 3, "rod", ["#d3dde0"]));
    L.push(gpPart(w * 0.3, h * 0.65, w * 0.45, 3, "rod", ["#d3dde0"]));
    L.push(gpPart(-w * 0.38, h * 0.62, 3, h * 0.55, "rod", ["#d3dde0"]));
    L.push(gpPart(w * 0.38, h * 0.62, 3, h * 0.55, "rod", ["#d3dde0"]));
    L.push(gpPart(0, h * 0.62, w * 0.5, h * 0.4, "mesh", ["#9db0b5"]));
    L.push(gpPart(0, h * 0.3, 4, h * 0.6, "rod", ["#8ea3a9"]));
    L.push(gpPart(0, h * 0.62, 0.14 * u, 0.12 * u, "rect", GP_DARK));
  } else {
    // «рыбья кость» и УВЧ: стрела, штыри, мачта, рефлектор, блок
    L.push(gpPart(-w * 0.3, h * 0.8, w * 0.6, 3.4, "rod", ["#b4c3c8"]));
    L.push(gpPart(-w * 0.6, h * 0.82, w * 0.5, 3.4, "rod", ["#b4c3c8"]));
    for (let k = 0; k < 5; k++) {
      L.push(gpPart(R(-w * 0.9, 0), h * 0.82, 0.3 * u, 2.4, "rod", GP_AL));
    }
    L.push(gpPart(0, h * 0.4, 4.4, h * 0.8, "rod", ["#8ea3a9"]));
    L.push(gpPart(w * 0.2, h * 0.75, 0.4 * u, 0.6 * u, "mesh", ["#d3dde0"]));
    L.push(gpPart(-w * 0.2, h * 0.75, 0.2 * u, 0.13 * u, "rect", GP_DARK));
  }
  return L;
}

// одна деталь становится летящим обломком
function gearEmitPart(g, q, v, big) {
  const J = SETTINGS.props.junk;
  const c = Math.cos(g.tilt * 0);
  const gx = g.b.x + g.ox + q.lx * g.flip * c;
  const gy = g.b.y - q.ly;
  const rod = q.shape === "rod";
  junk.push({
    kind: "part",
    shape: q.shape,
    w: q.w,
    h: q.h,
    x: gx,
    y: gy,
    vx: v.vx,
    vy: v.vy,
    rot: rod ? (q.w >= q.h ? 0 : Math.PI / 2) + (Math.random() - 0.5) * 0.4 : (Math.random() - 0.5) * 0.5,
    spin: (Math.random() - 0.5) * (big ? 14 : 22),
    r: Math.max(q.w, q.h) / 2,
    rb: Math.max(2, Math.min(q.w, q.h) / 2),
    color: q.color,
    life: J.life,
    fade: J.fadeTail,
    grounded: false,
    culled: false,
  });
}
