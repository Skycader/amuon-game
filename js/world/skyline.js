// фон: плотный город с огнями (два слоя глубины)
const skyline = [];
function pushSkyBand(startGap, heightScale, lightChance) {
  for (
    let x = -120;
    x < WORLD_W + 260;
    x += startGap + ((Math.abs(x) * 7) % 36)
  ) {
    const h =
      (40 + ((Math.abs(Math.sin(x * 0.011)) * 220 * heightScale) | 0)) | 0;
    const w = 18 + ((Math.abs(x) * 11) % 42);
    const lights = [];
    const cols = 2 + ((Math.abs(x) * 3) % 5);
    const rows = 4 + ((Math.abs(x) * 5) % 10);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.random() > lightChance) {
          lights.push({
            u: (c + 0.35 + Math.random() * 0.3) / cols,
            v: (r + 0.25 + Math.random() * 0.3) / rows,
            on: Math.random() > 0.12,
            hue: Math.random() > 0.62 ? 1 : 0,
            size: 2 + Math.random() * 2.5,
          });
        }
      }
    }
    skyline.push({ x, w, h, lights, deep: heightScale < 1 });
  }
}
pushSkyBand(22, 1.15, 0.32);
pushSkyBand(34, 0.75, 0.45);
// период тайлинга слоёв города (для сильного отдаления)
const SKY_SPAN = WORLD_W + 380;

// звёзды в полярных координатах вокруг центра экрана (как в perk-tree):
// все медленно вращаются с одной скоростью — небесная сфера
const STAR_ROT_SPEED = 0.008; // рад/с
const stars = (() => {
  let seed = 0xcafe1234;
  const rnd = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: 160 }, () => ({
    r: 0.05 + rnd() * 0.95, // доля диагонали экрана
    ang: rnd() * Math.PI * 2,
    sz: rnd() < 0.14 ? 1.5 : 1,
    ph: rnd() * Math.PI * 2,
    tw: 0.28 + rnd() * 0.48,
  }));
})();
