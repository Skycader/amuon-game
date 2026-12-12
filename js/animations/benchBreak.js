// Анимация: скамейка разваливается на доски, рейки и стойки (kind "plank"),
// летят щепки. Доски падают и ложатся плашмя.

const BENCH_SEAT = ["#6b4a2a", "#5f4125", "#7a5532"];
const BENCH_RAIL = ["#4a2e1a", "#573823"];
const BENCH_IRON = "#1a2a30";

function pkPlank(wx, wy, len, w, rot, color, vx, vy) {
  pkPush({
    kind: "plank",
    x: wx,
    y: wy,
    len,
    w,
    r: Math.max(len, w) / 2,
    rb: Math.max(len, w) / 2,
    rot,
    spin: (Math.random() - 0.5) * 16,
    vx,
    vy,
    color,
  });
}

function breakBench(b, dirX, dirY, speed) {
  const P = SETTINGS.parks;
  const gy = GROUND_Y();
  const w = BENCH_W;
  const h = BENCH_H;
  const x0 = b.x - w / 2;
  const y = gy - h;
  const power = Math.min(P.chopPower, 240 + speed * 0.3);
  const part = (cx, cy, len, th, rot, color) => {
    pkPlank(
      cx,
      cy,
      len,
      th,
      rot,
      color,
      dirX * power * (0.3 + Math.random() * 0.7) + (Math.random() - 0.5) * 360,
      dirY * power * 0.3 - 180 - Math.random() * 420,
    );
  };
  const half = Math.PI / 2;
  // спинка: длинная рейка и переломленная вторая
  part(b.x, y - 17.5, w - 6, 5, 0, brPick(BENCH_RAIL));
  part(b.x - w * 0.12, y - 8.5, (w - 6) * 0.55, 5, 0, brPick(BENCH_RAIL));
  part(b.x + w * 0.3, y - 8.5, (w - 6) * 0.3, 5, 0, brPick(BENCH_RAIL));
  // сиденье тремя досками
  for (let k = 0; k < 3; k++) part(x0 + w * (0.17 + k * 0.33), y + 2.5, w * 0.3, 5, 0, brPick(BENCH_SEAT));
  // стойки спинки и ножки
  part(x0 + 5, y - 10, 20, 4, half, BENCH_IRON);
  part(x0 + w - 5, y - 10, 20, 4, half, BENCH_IRON);
  part(x0 + 8, y + 4 + (h - 4) / 2, h - 4, 4, half, BENCH_IRON);
  part(x0 + w - 8, y + 4 + (h - 4) / 2, h - 4, 4, half, BENCH_IRON);
  // щепки
  const n = P.benchChips[0] + ((Math.random() * (P.benchChips[1] - P.benchChips[0] + 1)) | 0);
  for (let i = 0; i < n; i++) {
    pkSplinter(
      b.x + (Math.random() - 0.5) * w,
      y + (Math.random() - 0.5) * 18,
      dirX + (Math.random() - 0.5) * 1.2,
      -0.7 + (Math.random() - 0.5),
      P.chipSpeed * 0.8,
      1.8,
    );
  }
  b.dead = true;
  b.dmg = 0;
  sfx.benchBreak(b.x);
  trimJunk();
}
