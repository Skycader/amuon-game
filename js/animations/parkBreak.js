// Анимация: разрушение деревьев.
// Дерево рубится на высоте попадания: верхняя часть ствола с кроной падает
// брёвном (kind "log"), нижняя остаётся стоять. Из кроны разлетается облако
// листьев (kind "leaf"), а следом из падающей кроны сыплется листва.

const WOOD_BARK = "#2a1c14";
const WOOD_CORE = ["#b98a57", "#c99c68", "#a97b49", "#8d6238"];

const leafRain = []; // падающие кроны: { x, y, vx, vy, r, tone, left, acc }

function pkPush(o) {
  const J = SETTINGS.props.junk;
  junk.push(
    Object.assign(
      { rot: 0, spin: 0, life: J.life, fade: J.fadeTail, grounded: false, culled: false },
      o,
    ),
  );
}

// щепка-стержень или опилочная крошка из точки (wx, wy)
function pkSplinter(wx, wy, dirX, dirY, power, spread, size, colors) {
  const rod = Math.random() < 0.55;
  const a = Math.atan2(dirY, dirX) + (Math.random() - 0.5) * spread;
  const m = (0.3 + Math.random() * 0.9) * power;
  const sz = size || 1;
  const w = (7 + Math.random() * 16) * sz;
  const h = (1.8 + Math.random() * 2.2) * sz;
  if (rod) {
    pkPush({
      kind: "part",
      shape: "rod",
      w,
      h,
      x: wx,
      y: wy,
      vx: Math.cos(a) * m,
      vy: Math.sin(a) * m - Math.random() * 220,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 38,
      r: w / 2,
      rb: Math.max(1.5, h / 2),
      color: brPick(colors || WOOD_CORE),
    });
  } else {
    const r = 1 + Math.random() * 1.8;
    pkPush({
      kind: "dot",
      x: wx,
      y: wy,
      vx: Math.cos(a) * m * 0.8,
      vy: Math.sin(a) * m * 0.8 - Math.random() * 160,
      r,
      rb: r,
      color: brPick(colors || WOOD_CORE),
    });
  }
}

function pkLeaf(wx, wy, vx, vy, tone, life) {
  const r = 3 + Math.random() * 3.6;
  pkPush({
    kind: "leaf",
    x: wx,
    y: wy,
    vx,
    vy,
    r,
    rb: r * 0.5,
    rot0: Math.random() * Math.PI * 2,
    t: 0,
    ph: Math.random() * 6.28,
    fl: 18 + Math.random() * 46,
    color: brPick(TREE_LEAF[tone]),
  });
  if (life) {
    const q = junk[junk.length - 1];
    q.life = life;
    q.fade = Math.min(q.fade, life);
  }
}

// облако листьев из кроны: расходится от центра, подхватывает направление удара
function crownBurst(t, n, dirX, dirY, power) {
  const gy = GROUND_Y();
  const cx = t.x;
  const cy = gy - t.h;
  for (let i = 0; i < n; i++) {
    const bl = TREE_BLOBS[(Math.random() * TREE_BLOBS.length) | 0];
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random()) * bl[2] * t.r;
    const lx = cx + bl[0] * t.r + Math.cos(a) * d;
    const ly = cy + bl[1] * t.r + Math.sin(a) * d;
    let ox = lx - cx;
    let oy = ly - cy;
    const od = Math.hypot(ox, oy) || 1;
    ox /= od;
    oy /= od;
    const m = 120 + Math.random() * 480;
    pkLeaf(
      lx,
      ly,
      ox * m + dirX * power * (0.2 + Math.random() * 0.5),
      oy * m + dirY * power * 0.2 - Math.random() * 220,
      t.tone,
    );
  }
}

// несколько листьев при ударе по кроне
function shedLeaves(t, n, hx, hy, vx, vy) {
  for (let i = 0; i < n; i++) {
    pkLeaf(
      hx + (Math.random() - 0.5) * t.r * 0.8,
      hy + (Math.random() - 0.5) * t.r * 0.6,
      vx * 0.12 + (Math.random() - 0.5) * 260,
      vy * 0.1 - Math.random() * 120,
      t.tone,
    );
  }
}

// спиленный ствол / столб падает вокруг пня (pivot): ровно, одним махом,
// один-два глухих удара о землю и покой. fixture: "arms" | "lamp" | null
function pushFallingLog(px, py, len, w, side, color, cap, fixture, om0) {
  pkPush({
    kind: "log",
    x: px,
    y: py - len / 2,
    px,
    py,
    side,
    ang: 0.03,
    om: om0 || 0.4,
    len,
    w,
    r: len / 2,
    rb: w / 2,
    rot: -Math.PI / 2,
    t: 0,
    color,
    cap,
    fixture,
  });
}

// глухой удар упавшего ствола о землю: пыль и щепки у конца
function logThud(p) {
  const gy = GROUND_Y();
  const ex = p.px + p.side * Math.sin(p.ang) * p.len;
  sfx.hit("wood", ex, 1);
  for (let i = 0; i < 5; i++) {
    pkSplinter(ex, gy - 4, -p.side * 0.4 + (Math.random() - 0.5), -1, 260, 1.6);
  }
}

// ствол целиком разлетается щепками: дерево превращается в пень + облако щепок
function shatterTree(t, dirX, dirY, speed) {
  const P = SETTINGS.parks;
  const gy = GROUND_Y();
  const u = CITY_PX_PER_M;
  const stump = Math.min(t.top, P.minStumpM * u * 0.6);
  const len = t.top - stump;
  const n = Math.round((len / u) * P.shatterChipsPerM);
  const power = Math.min(P.chopPower * 1.4, 500 + speed * 0.35);
  // крупные куски ствола: летят в стороны, кувыркаются и ложатся плашмя
  for (let h0 = stump; h0 < t.top - 4; ) {
    const seg = Math.min(t.top - h0, (0.55 + Math.random() * 0.6) * u);
    const mid = h0 + seg / 2;
    const m = (0.35 + Math.random() * 0.75) * power * (0.6 + 0.5 * (mid / t.top));
    pkPlank(
      t.x,
      gy - mid,
      seg,
      TREE_TW,
      Math.PI / 2 + (Math.random() - 0.5) * 0.3,
      WOOD_BARK,
      dirX * m + (Math.random() - 0.5) * 380,
      dirY * m * 0.4 - 160 - Math.random() * 420,
    );
    const q = junk[junk.length - 1];
    q.spin = (Math.random() - 0.5) * 9;
    q.cap = brPick(WOOD_CORE);
    h0 += seg;
  }
  for (let i = 0; i < n; i++) {
    const hh = stump + Math.random() * len;
    pkSplinter(
      t.x + (Math.random() - 0.5) * TREE_TW,
      gy - hh,
      dirX * 0.9 + (Math.random() - 0.5) * 1.6,
      dirY * 0.5 - 0.3 + (Math.random() - 0.5) * 1.4,
      power,
      1.8,
      1.5,
    );
  }
  if (t.crown) {
    crownBurst(t, Math.round((t.r * P.leafPerR) / CITY_PX_PER_M), dirX, dirY, power);
    t.crown = false;
  }
  t.cut = true;
  t.top = stump;
  t.dmg = 0;
  t.cd = P.chopCooldown;
  t.shake = 1;
  sfx.treeChop(t.x);
  trimJunk();
}

// рубим дерево на высоте hCut (px над землёй); dir — единичный вектор удара
function chopTree(t, hCut, dirX, dirY, speed) {
  const P = SETTINGS.parks;
  const u = CITY_PX_PER_M;
  const gy = GROUND_Y();
  const minStump = P.minStumpM * u;
  const minLog = P.minLogM * u;
  hCut = Math.min(hCut, t.top - minLog);
  hCut = Math.max(hCut, minStump);
  const len = t.top - hCut;
  if (len < minLog * 0.8) return false;

  const power = Math.min(P.chopPower, 260 + speed * 0.3);
  const cutX = t.x;
  const cutY = gy - hCut;

  // верхняя часть ствола падает брёвном
  const side = dirX >= 0 ? 1 : -1;
  const lvx = side * 90;
  const lvy = -60;
  pushFallingLog(t.x, cutY, len, TREE_TW, side, WOOD_BARK, brPick(WOOD_CORE), null, 0.5);

  // щепки и опилки из места среза
  const n = P.chips[0] + ((Math.random() * (P.chips[1] - P.chips[0] + 1)) | 0);
  for (let i = 0; i < n; i++) {
    pkSplinter(
      cutX + (Math.random() - 0.5) * TREE_TW,
      cutY - Math.random() * 6,
      -dirX * 0.4 + (Math.random() - 0.5) * 1.6,
      -0.6 + (Math.random() - 0.5) * 1.4,
      P.chipSpeed,
      1.6,
    );
  }
  pkSplinter(cutX, cutY - 4, dirX, -0.5, P.chipSpeed * 0.8, 1);

  if (t.crown) {
    // облако листьев + второй слой листвы из падающей кроны
    const n1 = Math.round((t.r * P.leafPerR) / CITY_PX_PER_M);
    crownBurst(t, n1, dirX, dirY, power);
    leafRain.push({
      x: t.x,
      y: gy - t.h,
      vx: lvx * 0.7,
      vy: lvy,
      r: t.r,
      tone: t.tone,
      left: Math.round(n1 * 0.7),
      acc: 0,
    });
    t.crown = false;
  }
  t.cut = true;
  t.top = hCut;
  t.dmg = 0;
  t.cd = P.chopCooldown;
  t.shake = 1;
  sfx.treeChop(t.x);
  trimJunk();
  return true;
}

// падающая крона роняет листву, пока не ляжет
function updateLeafRain(dt) {
  const P = SETTINGS.parks;
  const gy = GROUND_Y();
  for (let i = leafRain.length - 1; i >= 0; i--) {
    const q = leafRain[i];
    q.vy += 1400 * dt;
    q.vx *= Math.exp(-0.8 * dt);
    q.x += q.vx * dt;
    q.y = Math.min(gy - q.r * 0.35, q.y + q.vy * dt);
    q.acc += dt * P.leafRainRate;
    while (q.acc >= 1 && q.left > 0) {
      q.acc -= 1;
      q.left--;
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * q.r * 0.9;
      pkLeaf(
        q.x + Math.cos(a) * d,
        q.y + Math.sin(a) * d * 0.7,
        q.vx * 0.2 + (Math.random() - 0.5) * 120,
        Math.random() * 60,
        q.tone,
      );
    }
    if (q.left <= 0) {
      leafRain[i] = leafRain[leafRain.length - 1];
      leafRain.pop();
    }
  }
}
