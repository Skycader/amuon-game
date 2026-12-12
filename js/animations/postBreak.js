// Анимация: фонари и опоры ЛЭП. Столб перерубается на высоте попадания:
// верхняя часть (с траверсами или лампой) падает вокруг пня и ложится,
// нижняя остаётся стоять. Летят искры и металлические щепки.

const POST_CHIPS = ["#1a3a42", "#244650", "#2a5560", "#9fb4ba", "#7d949b"];

function chopPost(q, hCut, dirX, dirY, speed) {
  const P = SETTINGS.parks;
  const u = CITY_PX_PER_M;
  const gy = GROUND_Y();
  const minStump = P.minStumpM * u;
  const minLog = Math.min(P.minLogM * u, q.top * 0.35);
  hCut = Math.min(hCut, q.top - minLog);
  hCut = Math.max(hCut, minStump);
  const len = q.top - hCut;
  if (len < minLog * 0.8) return false;
  const cutY = gy - hCut;
  const side = dirX >= 0 ? 1 : -1;

  pushFallingLog(q.x, cutY, len, q.w, side, "#1a3a42", "#9fb4ba", q.head ? q.kind : null, 0.45);

  const power = Math.min(P.chopPower, 300 + speed * 0.25);
  const n = P.postChips[0] + ((Math.random() * (P.postChips[1] - P.postChips[0] + 1)) | 0);
  for (let i = 0; i < n; i++) {
    pkSplinter(
      q.x + (Math.random() - 0.5) * q.w,
      cutY - Math.random() * 6,
      -dirX * 0.4 + (Math.random() - 0.5) * 1.6,
      -0.5 + (Math.random() - 0.5) * 1.4,
      power,
      1.6,
      0.9,
      POST_CHIPS,
    );
  }
  gearSpark(q.x, cutY, 14, 460);
  if (q.head) gearSpark(q.x, gy - q.top, q.kind === "pole" ? 16 : 8, 380);
  q.head = false;
  q.cut = true;
  q.top = hCut;
  q.dmg = 0;
  q.cd = P.chopCooldown;
  q.shake = 1;
  sfx.postBreak(q.x);
  trimJunk();
  return true;
}
