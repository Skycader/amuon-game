// ---- лесные массивы слева и справа от города ----
// Город лежит в x = 0..WORLD_W. Лес — по FOREST_W px с каждой стороны:
// холмы (рельеф меняет высоту земли), реки с мостами, ели. Горы — только фон.
const FOREST_W = SETTINGS.forest.widthPx;
const rivers = []; // { cx, hw, depth, flatH }
const bridges = []; // { x, w, flatH }
const firs = []; // ели, по возрастанию x (для быстрого поиска видимых)

function tsm(t) {
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
}

// базовая высота холмов (px над уровнем города); у границ города — плоско
function hillBase(x) {
  const d = x < 0 ? -x : x - WORLD_W;
  const amp = tsm((d - 600) / 2500);
  if (amp <= 0) return 0;
  const h =
    260 +
    150 * Math.sin(x * 0.0009 + 1.3) +
    80 * Math.sin(x * 0.0021 + 0.4) +
    25 * Math.sin(x * 0.0053 + 2.1);
  return Math.max(0, h) * amp;
}

// высота земли над уровнем города с учётом рек: берега ровные (под мост),
// посередине русло
function terrainH(x) {
  let h = hillBase(x);
  for (let i = 0; i < rivers.length; i++) {
    const r = rivers[i];
    const d = Math.abs(x - r.cx);
    if (d > r.hw + 600) continue;
    const t = tsm((d - (r.hw + 60)) / 500);
    h = r.flatH + (h - r.flatH) * t;
    if (d < r.hw) h -= r.depth * 0.5 * (1 + Math.cos((Math.PI * d) / r.hw));
  }
  return h;
}

// мировой Y земли в точке x (в городе — прежняя плоская земля)
function groundYAt(x) {
  if (x >= 0 && x <= WORLD_W) return GROUND_Y();
  return GROUND_Y() - terrainH(x);
}

// мировой Y уровня воды реки (чуть ниже берега)
function riverWaterY(r) {
  return GROUND_Y() - r.flatH + 38;
}

// земля под героем в лесу: «поверхность» для коллизий (в городе — null)
function terrainSurface() {
  const fx = player.x + player.w * 0.5;
  if (fx >= 0 && fx <= WORLD_W) return null;
  // над настилом моста рельеф (русло) не нужен: героя держит мост
  const feet = player.y + player.h;
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    if (fx > b.x && fx < b.x + b.w && feet <= GROUND_Y() - b.flatH + 14) return null;
  }
  return {
    x: player.x - 12,
    y: groundYAt(fx),
    w: player.w + 24,
    h: 400,
    kind: "ground",
    terrain: true,
  };
}

// настилы мостов: на них можно ходить (kind: bridge — S спрыгивает, а не ныряет)
function bridgeSurfaces() {
  const list = [];
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    list.push({ x: b.x, y: GROUND_Y() - b.flatH, w: b.w, h: 12, kind: "bridge" });
  }
  return list;
}

{
  const F = SETTINGS.forest;
  const rnd = seededRandom(F.seed);
  // реки с мостами: по F.riversPerSide с каждой стороны
  for (const side of [-1, 1]) {
    for (let i = 0; i < F.riversPerSide; i++) {
      const d = 6000 + i * 8000 + rnd() * 2500;
      const cx = side < 0 ? -d : WORLD_W + d;
      const hw = 330 + rnd() * 120;
      const depth = 100 + rnd() * 30;
      const flatH = hillBase(cx);
      rivers.push({ cx, hw, depth, flatH });
      bridges.push({ x: cx - hw - 70, w: hw * 2 + 140, flatH });
    }
  }
  const nearRiver = (x) => {
    for (let i = 0; i < rivers.length; i++) {
      if (Math.abs(x - rivers[i].cx) < rivers[i].hw + 150) return true;
    }
    return false;
  };
  // ели: полосы с полянами, три слоя глубины
  const gen = (a, b) => {
    for (let x = a; x < b; x += 38 + rnd() * 90) {
      const clearing =
        Math.sin(x * 0.0006 + 2) * Math.sin(x * 0.0011 + 0.5) > 0.55;
      if (clearing && rnd() < 0.8) continue;
      if (nearRiver(x)) continue;
      const depth = (rnd() * 3) | 0;
      const h = (260 + rnd() * 320) * (depth === 2 ? 0.72 : 1);
      firs.push({
        x,
        h,
        w: h * (0.38 + rnd() * 0.12),
        tone: (rnd() * 3) | 0,
        depth,
      });
    }
  };
  gen(-FOREST_W + 400, -500);
  gen(WORLD_W + 500, WORLD_W + FOREST_W - 400);
}
