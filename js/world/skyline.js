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

// звёзды: u,v ∈ [0,1) — доли экрана; depth — глубина параллакса
const stars = [];
for (let i = 0; i < 380; i++) {
  const big = Math.random() < 0.06;
  const m = Math.random();
  stars.push({
    u: Math.random(),
    v: Math.random(),
    depth: 0.4 + Math.random() * 1.2,
    r: big ? 2 + Math.random() * 0.8 : 0.8 + Math.random() * 1.1,
    a: big ? 0.95 : 0.3 + Math.random() * 0.55,
    speed: 0.8 + Math.random() * 2.6,
    phase: Math.random() * 6.28,
    big,
    tint: m < 0.7 ? "#e6f4ff" : m < 0.85 ? "#bfe9ff" : "#ffe9c8",
  });
}
