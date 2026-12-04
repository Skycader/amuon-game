// Оружие «Копьё»: при зажатом ПКМ в линию-копьё вытягивается лишь малая доля
// роя (остальные остаются при герое, вихря нет). При отпускании копьё летит
// жёсткой линией на большой скорости и пробивает дроны насквозь.

let spearActive = false;
let spearForm = 0; // 0..1 плавная сборка копья
const spearDir = { x: 1, y: 0 };
const spearSet = [];

// сколько держать ПКМ до готовности удара
function attackMinHold() {
  return currentWeapon === "spear"
    ? SETTINGS.spear.minHold
    : SETTINGS.vortex.minHold;
}

function spearSelect() {
  const S = SETTINGS.spear;
  const fol = [];
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.mode === "follow" && !(p.atkPhase >= 0) && !(p.spearLife > 0)) {
      fol.push(p);
    }
  }
  const cnt = Math.min(fol.length, S.count);
  for (let k = 0; k < cnt; k++) {
    const j = k + Math.floor(Math.random() * (fol.length - k));
    const t = fol[k];
    fol[k] = fol[j];
    fol[j] = t;
  }
  spearSet.length = 0;
  for (let k = 0; k < cnt; k++) {
    const p = fol[k];
    p.spearOn = true;
    p.spearS = cnt > 1 ? k / (cnt - 1) : 1; // 0 — хвост, 1 — остриё
    p.spearSide = 0;
    p.spearSign = k % 2 ? 1 : -1;
    spearSet.push(p);
  }
}

function spearClear() {
  for (let i = 0; i < spearSet.length; i++) spearSet[i].spearOn = false;
  spearSet.length = 0;
  spearActive = false;
  spearForm = 0;
}

function updateSpear(dt, aiming) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.spearLife > 0) p.spearLife -= dt;
  }
  if (!aiming) {
    if (spearActive) spearClear();
    return;
  }
  if (!spearActive) {
    spearActive = true;
    spearSelect();
  }
  spearForm = Math.min(1, spearForm + dt / SETTINGS.spear.formTime);
  const dx = pointer.screenX + camera.x - pointer.aimAnchorX;
  const dy = pointer.screenY + camera.y - pointer.aimAnchorY;
  const d = Math.hypot(dx, dy);
  if (d > 6) {
    spearDir.x = dx / d;
    spearDir.y = dy / d;
  }
}

// цель частицы копья: точка на линии от героя к курсору
function spearTarget(p, sw, out) {
  const S = SETTINGS.spear;
  const s = p.spearS;
  const dist = S.offset + s * S.length;
  // древко — прямая линия; наконечник чуть расширяется и сходит на острие
  const h0 = 1 - S.headLen;
  const side =
    s > h0
      ? ((k) => (p.spearSign || 1) * S.headWidth * Math.sin(Math.PI * k))(
          (s - h0) / S.headLen,
        )
      : 0;
  const x = sw.leadX + spearDir.x * dist - spearDir.y * side;
  const y = sw.leadY + spearDir.y * dist + spearDir.x * side;
  p.spearTx = x;
  p.spearTy = y;
  const f = spearForm;
  out.x += (x - out.x) * f;
  out.y += (y - out.y) * f;
  out.stiff += (SETTINGS.stiffness * S.stiffMult - out.stiff) * f;
}

function fireSpear(nx, ny) {
  const S = SETTINGS.spear;
  for (let i = 0; i < spearSet.length; i++) {
    const p = spearSet[i];
    p.spearOn = false;
    if (p.mode !== "follow") continue;
    // вылет строго из ровной линии, вдоль направления выстрела
    if (p.spearTx !== undefined) {
      const dist = S.offset + p.spearS * S.length;
      p.x = pointer.aimAnchorX + nx * dist;
      p.y = pointer.aimAnchorY + ny * dist;
    }
    p.prevX = p.x;
    p.prevY = p.y;
    const sp = S.speed;
    p.vx = nx * sp;
    p.vy = ny * sp;
    attackInertiaStart(p);
    p.atkFlightMax = S.flight;
    p.spearLife = S.life;
  }
  spearSet.length = 0;
  spearActive = false;
  spearForm = 0;
}
