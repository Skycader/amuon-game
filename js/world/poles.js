// столбы ЛЭП: опора ~8.5 м (≈ 3 этажа), шаг ~32 м, толщина ~0.28 м у основания
const poles = [];
const poleH = Math.round(8.5 * CITY_PX_PER_M);
const poleStep = Math.round(32 * CITY_PX_PER_M);
for (let x = Math.round(14 * CITY_PX_PER_M); x < WORLD_W; x += poleStep) {
  poles.push({
    x,
    h: poleH + ((x * 17) % Math.round(0.8 * CITY_PX_PER_M)),
    lean: ((x * 13) % 7) - 3,
    kind: "pole",
    w: Math.max(4, 0.3 * CITY_PX_PER_M),
    top: 0,
    head: true, // траверсы и провода на месте
    cut: false,
    dmg: 0,
    shake: 0,
    cd: 0,
  });
  poles[poles.length - 1].top = poles[poles.length - 1].h;
}
