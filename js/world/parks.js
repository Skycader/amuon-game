// ---- парки и дворы: деревья, кусты, скамейки, фонари ----
const BENCH_W = Math.round(1.7 * CITY_PX_PER_M);
const BENCH_H = Math.round(0.46 * CITY_PX_PER_M);
const benchList = []; // { x } центры скамеек (ходить можно по сиденью)
{
  const rnd = facadeRand(SETTINGS.city.zones.seed + 99);
  const u = CITY_PX_PER_M;
  const rr = (a, b) => a + rnd() * (b - a);
  const mkTree = (x) => {
    const tone = rnd() < 0.22 ? 2 : Math.floor(rnd() * 2);
    const dots = [];
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd());
      dots.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d });
    }
    return {
      t: "tree",
      z: 0,
      x,
      h: rr(4.5, 8) * u,
      r: rr(1.7, 2.7) * u,
      tone,
      dots,
    };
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
        const x = g.x + (g.w * (i + 0.5)) / nb + rr(-2, 2) * u;
        items.push({ t: "bench", z: 2, x, dir: rnd() < 0.5 ? 1 : -1 });
        benchList.push({ x });
      }
      for (let x = g.x + 6 * u; x < g.x + g.w - 4 * u; x += rr(14, 20) * u) {
        items.push({ t: "lamp", z: 3, x, h: 4.2 * u });
      }
    } else {
      const n = g.w > 14 * u ? 2 : 1;
      for (let i = 0; i < n; i++) {
        items.push(mkTree(g.x + (g.w * (i + 0.5)) / n + rr(-0.8, 0.8) * u));
      }
      if (g.w > 10 * u && rnd() < 0.45) {
        const x = g.x + g.w / 2 + rr(-1.5, 1.5) * u;
        items.push({ t: "bench", z: 2, x, dir: rnd() < 0.5 ? 1 : -1 });
        benchList.push({ x });
      }
      if (rnd() < 0.3) items.push({ t: "lamp", z: 3, x: g.x + g.w * 0.15, h: 4.2 * u });
    }
    items.sort((p, q) => p.z - q.z);
    // травинки
    g.tufts = [];
    const nt = Math.floor(g.w / 28);
    for (let i = 0; i < nt; i++) g.tufts.push({ x: g.x + rnd() * g.w, h: rr(4, 10) });
  }
}

// поверхности скамеек: на сидение можно встать
function benchSurfaces() {
  const gy = GROUND_Y();
  const list = [];
  for (let i = 0; i < benchList.length; i++) {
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
