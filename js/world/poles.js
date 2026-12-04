// столбы ЛЭП ~12 м
const poles = [];
const poleH = Math.round(12 * PX_PER_M);
for (let x = 120; x < WORLD_W; x += Math.round(18 * PX_PER_M)) {
  poles.push({
    x,
    h: poleH + ((x * 17) % Math.round(3 * PX_PER_M)),
    lean: ((x * 13) % 7) - 3,
  });
}
