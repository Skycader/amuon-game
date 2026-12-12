// ---- оборудование на крышах: спутниковые тарелки, антенны, вентвыходы с паром ----
// Привязано к зданию (b) и стоит на его крыше (b.y — верх здания).
const roofGear = [];
let roofGearTime = 0; // сек, для вращения вентиляторов, пара и мигания огней

function spawnRoofGear() {
  const u = CITY_PX_PER_M;
  const C = SETTINGS.roofGear;
  for (const b of buildings) {
    const rnd = facadeRand(b.x * 13 + b.floors * 71 + 5);
    const n = C.perFloors[b.floors] || 1;
    const margin = 1.3 * u;
    const slotW = (b.w - margin * 2) / n;
    for (let k = 0; k < n; k++) {
      if (rnd() < C.skip) continue;
      const r = rnd();
      const type =
        r < C.wVent ? "vent" : r < C.wVent + C.wDish ? "dish" : "antenna";
      // антенны: 5 видов (размеры в C.antennaSubs)
      const sub = type === "antenna" ? Math.floor(rnd() * C.antennaSubs.length) : 0;
      const cfg =
        type === "antenna" ? Object.assign({}, C.antenna, C.antennaSubs[sub]) : C[type];
      const w = cfg.wM * u;
      const hM = Array.isArray(cfg.hM)
        ? cfg.hM[0] + rnd() * (cfg.hM[1] - cfg.hM[0])
        : cfg.hM;
      const free = Math.max(0, slotW - w);
      roofGear.push({
        type,
        sub,
        b,
        ox: margin + k * slotW + w / 2 + rnd() * free,
        w,
        h: hM * u,
        hp: cfg.hp,
        dmg: 0,
        seed: rnd(),
        tilt: (rnd() - 0.5) * 0.5,
        flip: rnd() < 0.5 ? -1 : 1,
        dead: false,
        shake: 0,
        hitX: 0,
        hitY: 0,
      });
    }
  }
}
spawnRoofGear();
