// 5 / 10 / 20 / 30 этажей в реальном масштабе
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
  return {
    x,
    floors,
    w: Math.round(widthM * PX_PER_M),
    h: floors * FLOOR_H,
    tone,
    terraces,
    y: 0,
    top: 0,
  };
}

const buildings = [];
{
  const plan = [
    { floors: 5, tone: 0 },
    { floors: 10, tone: 1 },
    { floors: 5, tone: 2 },
    { floors: 10, tone: 0 },
    { floors: 20, tone: 1 },
    { floors: 10, tone: 2 },
    { floors: 20, tone: 0 },
    { floors: 30, tone: 1 },
    { floors: 20, tone: 2 },
    { floors: 10, tone: 0 },
    { floors: 5, tone: 1 },
    { floors: 30, tone: 2 },
    { floors: 5, tone: 0 },
    { floors: 10, tone: 1 },
  ];
  let x = Math.round(8 * PX_PER_M);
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
