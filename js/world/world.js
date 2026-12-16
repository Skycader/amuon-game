// ---- мир / масштаб ----
const WORLD_W = SETTINGS.worldWidth; // ширина города (x = 0..WORLD_W)
// полный мир: лес слева и справа, каждый размером с город
const WORLD_L = -SETTINGS.forest.widthPx;
const WORLD_R = WORLD_W + SETTINGS.forest.widthPx;
const GROUND_Y = () => H - SETTINGS.groundHeight;

// масштаб 1:1 от роста героя (38px = 1.7м)
const M_PER_PX = SETTINGS.city.personHeightM / SETTINGS.character.height;
const PX_PER_M = 1 / M_PER_PX; // масштаб по росту героя (баки, копьё)
// масштаб города: здания, окна, столбы и скорость в м/с
const CITY_PX_PER_M = PX_PER_M * SETTINGS.city.scale;
const CITY_M_PER_PX = 1 / CITY_PX_PER_M;
const FLOOR_H = Math.round(SETTINGS.city.floorHeightM * CITY_PX_PER_M);
const WIN_W = Math.round(SETTINGS.city.windowWidthM * CITY_PX_PER_M);
const WIN_H = Math.round(SETTINGS.city.windowHeightM * CITY_PX_PER_M);
const WIN_SILL = Math.round(SETTINGS.city.windowSillM * CITY_PX_PER_M);
const CITY_GAP = Math.round(SETTINGS.city.gapM * CITY_PX_PER_M);

// поверхности, по которым можно ходить
function solidSurfaces() {
  const gy = GROUND_Y();
  // городская земля: только x = 0..WORLD_W (в лесу земля — рельеф)
  const list = [{ x: 0, y: gy, w: WORLD_W, h: 400, kind: "ground" }];
  for (const b of buildings) {
    // крыша
    list.push({ x: b.x, y: b.y, w: b.w, h: 14, kind: "roof" });
    // балконы: плита на уровне подоконника (см. drawWindowCell)
    for (let i = 0; i < b.balconies.length; i++) {
      const bl = b.balconies[i];
      list.push({
        x: bl.x,
        y: gy - bl.fl * FLOOR_H - WIN_SILL + 3,
        w: bl.w,
        h: 12,
        kind: "balcony",
      });
    }
  }
  // скамейки в парках
  for (const s of benchSurfaces()) list.push(s);
  // лес: рельеф под героем и мосты
  const ts = terrainSurface();
  if (ts) list.push(ts);
  for (const s of bridgeSurfaces()) list.push(s);
  return list;
}

// крышки баков: на них можно встать (только на целые и неподвижные)
function binTopSurfaces() {
  const list = [];
  for (let i = 0; i < props.length; i++) {
    const b = props[i];
    if (b.type !== "bin" || !b.asleep) continue;
    const tilt = Math.abs(Math.atan2(Math.sin(b.rot), Math.cos(b.rot)));
    if (tilt > 0.3) continue; // лежит на боку — не опора
    list.push({
      x: b.x - b.w / 2 - 2,
      y: b.y - b.h / 2,
      w: b.w + 4,
      h: 10,
      kind: "bin",
      prop: b,
    });
  }
  return list;
}

// всё, по чему ходит игрок
function walkSurfaces() {
  return solidSurfaces().concat(binTopSurfaces());
}

// ближайшая опора не выше ног (даже если герой в воздухе): на неё рой
// приземляется и подушка не должна «проваливаться» на землю под балконом
function supportBelowFeet() {
  const footX = player.x + player.w * 0.5;
  const footY = player.y + player.h;
  const surfaces = walkSurfaces();
  let bestY = groundYAt(footX);
  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    if (footX < s.x + 2 || footX > s.x + s.w - 2) continue;
    if (s.y >= footY - 12 && s.y < bestY) bestY = s.y;
  }
  return bestY;
}

function surfaceAtFeet() {
  const footX = player.x + player.w * 0.5;
  const footY = player.y + player.h;
  const surfaces = walkSurfaces();
  let best = null;
  let bestDist = 10;
  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    if (footX < s.x + 2 || footX > s.x + s.w - 2) continue;
    const d = Math.abs(footY - s.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best || { kind: "ground", x: footX - 40, y: groundYAt(footX), w: 80 };
}
