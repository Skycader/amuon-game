// 2 / 5 / 10 / 20 / 30 этажей в реальном масштабе
function facadeRand(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// раскладка фасада: каждая ячейка — окно / сдвоенное окно / голая стена / подъезд.
// Столбцы-балконы идут друг над другом, комнаты с мебелью, шторами и цветами.
function buildFacade(b) {
  const rnd = facadeRand(b.x * 7 + b.floors * 131 + 17);
  const pad = Math.round(0.7 * CITY_PX_PER_M);
  const gap = Math.round(0.55 * CITY_PX_PER_M);
  const cols = Math.max(2, Math.floor((b.w - pad * 2 + gap) / (WIN_W + gap)));
  b.cols = cols;
  b.colGap = gap;
  b.colX0 = (b.w - (cols * WIN_W + (cols - 1) * gap)) / 2;
  const balconyCol = [];
  for (let c = 0; c < cols; c++) balconyCol.push(rnd() < 0.22);
  const doorCol = Math.floor(cols / 2);
  b.balconies = [];
  const rows = [];
  for (let fl = 0; fl < b.floors; fl++) {
    const row = [];
    let c = 0;
    while (c < cols) {
      if (fl === 0 && c === doorCol) {
        row.push({ k: "door", lit: rnd() < 0.7, span: 1 });
        c++;
        continue;
      }
      const r = rnd();
      const cell = {
        k: "win",
        span: 1,
        lit: rnd() < 0.6,
        room: Math.floor(rnd() * 4),
        curtain: rnd() < 0.38 ? (rnd() < 0.4 ? 2 : 1) : 0,
        planter: false,
        balcony: false,
        ac: false,
        flower: Math.floor(rnd() * 3),
      };
      const canWide = c + 1 < cols && !(fl === 0 && c + 1 === doorCol);
      if (r < 0.13) {
        cell.k = "wall";
        cell.ac = rnd() < 0.3;
      } else if (canWide && r < 0.3) {
        cell.span = 2;
      } else if (fl > 0 && balconyCol[c] && rnd() < 0.85) {
        cell.balcony = true;
      } else if (rnd() < 0.2) {
        cell.planter = true;
      }
      row.push(cell);
      if (cell.balcony) {
        // та же плита, что рисуется в render/buildings.js — на неё можно встать
        const bwx = b.x + b.colX0 + c * (WIN_W + gap);
        b.balconies.push({ x: bwx - WIN_W * 0.25, w: WIN_W * 1.5, fl });
      }
      if (cell.span === 2) row.push({ k: "cont", span: 0 });
      c += cell.span;
    }
    rows.push(row);
  }
  b.facade = rows;
}

function makeBuilding(x, floors, tone) {
  const widthM = SETTINGS.city.widthM[floors] || 16;
  const terraces = [];
  for (
    let f = SETTINGS.city.terraceEvery;
    f < floors;
    f += SETTINGS.city.terraceEvery
  ) {
    terraces.push(f);
  }
  const b = {
    x,
    floors,
    w: Math.round(widthM * CITY_PX_PER_M),
    h: floors * FLOOR_H,
    tone,
    terraces,
    y: 0,
    top: 0,
  };
  buildFacade(b);
  return b;
}

const buildings = [];
// зелёные зоны: парки и дворы в разрывах между домами: { x, w, kind, items }
const greens = [];
{
  const Z = SETTINGS.city.zones;
  const rnd = facadeRand(Z.seed);
  const u = CITY_PX_PER_M;
  const range = (r) => r[0] + rnd() * (r[1] - r[0]);
  const pickFloors = (list) => {
    let sum = 0;
    for (const e of list) sum += e[1];
    let r = rnd() * sum;
    for (const e of list) {
      r -= e[1];
      if (r <= 0) return e[0];
    }
    return list[0][0];
  };
  const endX = WORLD_W - Math.round(10 * u);
  let x = 0;
  const addPark = (lenM) => {
    const w = Math.round(lenM * u);
    greens.push({ x, w, kind: "park", items: [] });
    x += w;
  };
  addPark(range(Z.startPark));
  let zi = 0;
  while (x < endX - 20 * u) {
    const kind = Z.cycle[zi++ % Z.cycle.length];
    if (kind === "park") {
      addPark(Math.min(range(Z.park.lenM), (endX - x) / u));
      continue;
    }
    const def = Z[kind];
    const zEnd = Math.min(endX, x + Math.round(range(def.lenM) * u));
    while (x < zEnd) {
      const floors = pickFloors(def.floors);
      const w = Math.round((SETTINGS.city.widthM[floors] || 16) * u);
      if (x + w > endX) {
        x = endX;
        break;
      }
      const b = makeBuilding(x, floors, Math.floor(rnd() * 3));
      buildings.push(b);
      const gap = Math.round(range(def.gapM) * u);
      if (gap >= 8 * u && x + b.w + gap <= endX) {
        greens.push({ x: x + b.w, w: gap, kind: "yard", items: [] });
      }
      x += b.w + gap;
    }
  }
  if (WORLD_W - x > 12 * u) {
    greens.push({ x, w: WORLD_W - x - 40, kind: "park", items: [] });
  }
}

function syncBuildingTops() {
  const gy = GROUND_Y();
  for (const b of buildings) {
    b.h = b.floors * FLOOR_H;
    b.y = gy - b.h;
    b.top = b.y;
  }
}
syncBuildingTops();
