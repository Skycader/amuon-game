// ---- персонаж ----
const player = {
  x: 220,
  y: 0,
  vx: 0,
  vy: 0,
  w: SETTINGS.character.width,
  h: SETTINGS.character.height,
  onGround: false,
  facing: 1,
  aimAngle: -Math.PI / 2, // куда смотрит голова (atan2)
  runPhase: 0,
  landFlash: 0,
};
// старт: на земле прямо по центру первого здания
if (buildings.length) player.x = buildings[0].x + buildings[0].w / 2 - player.w / 2;
player.y = GROUND_Y() - player.h;

const camera = { x: 0, y: 0 };
// камера сразу на герое, без плавного пролёта через карту
camera.x = Math.max(WORLD_L, Math.min(Math.max(WORLD_L, WORLD_R - VW), player.x + player.w / 2 - VW / 2));

function feetPos() {
  return {
    x: player.x + player.w / 2,
    y: player.y + player.h - 2,
  };
}

function cursorWorld() {
  return {
    x: pointer.screenX + camera.x,
    y: pointer.screenY + camera.y,
  };
}

function updateAimFromCursor() {
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h * 0.4;
  const m = cursorWorld();
  const dx = m.x - cx;
  const dy = m.y - cy;
  if (Math.hypot(dx, dy) < 6) return;
  player.aimAngle = Math.atan2(dy, dx);
  player.facing = dx >= 0 ? 1 : -1;
}
