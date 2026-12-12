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
{
  const plan = [
    { floors: 2, tone: 1 },
    { floors: 5, tone: 0 },
    { floors: 10, tone: 1 },
    { floors: 2, tone: 2 },
    { floors: 5, tone: 2 },
    { floors: 10, tone: 0 },
    { floors: 20, tone: 1 },
    { floors: 10, tone: 2 },
    { floors: 2, tone: 0 },
    { floors: 20, tone: 0 },
    { floors: 30, tone: 1 },
    { floors: 20, tone: 2 },
    { floors: 10, tone: 0 },
    { floors: 5, tone: 1 },
    { floors: 2, tone: 1 },
    { floors: 30, tone: 2 },
    { floors: 5, tone: 0 },
    { floors: 10, tone: 1 },
  ];
  let x = Math.round(8 * CITY_PX_PER_M);
  for (let i = 0; i < plan.length; i++) {
    const b = makeBuilding(x, plan[i].floors, plan[i].tone);
    buildings.push(b);
    x += b.w + CITY_GAP;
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
