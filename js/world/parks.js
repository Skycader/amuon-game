// ---- парки и дворы: деревья, кусты, скамейки, фонари ----
// Деревья и скамейки разрушаемы: у дерева есть top (текущая высота ствола),
// crown (жива ли крона), dmg/shake/cd; у скамейки — dead/dmg/shake.
const BENCH_W = Math.round(1.7 * CITY_PX_PER_M);
const BENCH_H = Math.round(0.46 * CITY_PX_PER_M);
const TREE_TW = Math.max(5, 0.35 * CITY_PX_PER_M); // толщина ствола
const benchList = []; // скамейки (ходить можно по сиденью, пока целы)
const treeList = []; // все деревья
const lampList = []; // фонари
const mkLamp = (x, h) => {
  const lamp = { t: "lamp", z: 3, x, h, kind: "lamp", w: 6, top: h, head: true, cut: false, dmg: 0, shake: 0, cd: 0 };
  lampList.push(lamp);
  return lamp;
};

// кроны только зелёные: [тёмный слой, светлый слой]
const TREE_CROWN = [
  ["#0c3b2e", "#14563f"],
  ["#0f4a38", "#1c7a55"],
];
// цвета отдельных листьев при разлёте кроны
const TREE_LEAF = [
  ["#14563f", "#0c3b2e", "#1c7a55", "#226b49"],
  ["#1c7a55", "#0f4a38", "#2a9a62", "#2f8a52"],
];
// шары кроны: [dx, dy, радиус] в долях радиуса кроны
const TREE_BLOBS = [
  [0, -0.1, 1],
  [-0.75, 0.3, 0.72],
  [0.75, 0.3, 0.72],
  [0.1, -0.8, 0.68],
];

{
  const rnd = facadeRand(SETTINGS.city.zones.seed + 99);
  const u = CITY_PX_PER_M;
  const rr = (a, b) => a + rnd() * (b - a);
  const mkTree = (x) => {
    const odd = rnd() < 0.22;
    const tone = odd ? 1 : Math.floor(rnd() * 2);
    for (let i = 0; i < 18; i++) rnd(); // раскладка парков остаётся прежней
    const h = rr(4.5, 8) * u;
    const tree = {
      t: "tree",
      z: 0,
      x,
      h,
      top: h,
      crown: true,
      cut: false,
      r: rr(1.7, 2.7) * u,
      tone,
      seed: Math.floor(x) % 1000,
      dmg: 0,
      shake: 0,
      cd: 0,
    };
    treeList.push(tree);
    return tree;
  };
  const mkBench = (x) => {
    const bench = { t: "bench", z: 2, x, dir: rnd() < 0.5 ? 1 : -1, dead: false, dmg: 0, shake: 0 };
    benchList.push(bench);
    return bench;
  };
  for (const g of greens) {
    const items = g.items;
    if (g.kind === "park") {
      for (let x = g.x + 2.5 * u; x < g.x + g.w - 2.5 * u; x += rr(6, 11) * u) {
        items.push(mkTree(x));
        if (rnd() < 0.45) {
          items.push({ t: "bush", z: 1, x: x + rr(-3, 3) * u, r: rr(0.5, 0.9) * u });
        }
      }
      const nb = Math.max(2, Math.floor(g.w / (22 * u)));
      for (let i = 0; i < nb; i++) {
        items.push(mkBench(g.x + (g.w * (i + 0.5)) / nb + rr(-2, 2) * u));
      }
      for (let x = g.x + 6 * u; x < g.x + g.w - 4 * u; x += rr(14, 20) * u) {
        items.push(mkLamp(x, 4.2 * u));
      }
    } else {
      const n = g.w > 14 * u ? 2 : 1;
      for (let i = 0; i < n; i++) {
        items.push(mkTree(g.x + (g.w * (i + 0.5)) / n + rr(-0.8, 0.8) * u));
      }
      if (g.w > 10 * u && rnd() < 0.45) {
        items.push(mkBench(g.x + g.w / 2 + rr(-1.5, 1.5) * u));
      }
      if (rnd() < 0.3) items.push(mkLamp(g.x + g.w * 0.15, 4.2 * u));
    }
    items.sort((p, q) => p.z - q.z);
    // травинки
    g.tufts = [];
    const nt = Math.floor(g.w / 28);
    for (let i = 0; i < nt; i++) g.tufts.push({ x: g.x + rnd() * g.w, h: rr(4, 10) });
  }
}

// все столбы: фонари и опоры ЛЭП (общая рубка)
const postList = poles.concat(lampList);

// поверхности скамеек: на сидение можно встать (разбитые не в счёт)
function benchSurfaces() {
  const gy = GROUND_Y();
  const list = [];
  for (let i = 0; i < benchList.length; i++) {
    if (benchList[i].dead) continue;
    list.push({
      x: benchList[i].x - BENCH_W / 2,
      y: gy - BENCH_H,
      w: BENCH_W,
      h: 10,
      kind: "bench",
    });
  }
  return list;
}
