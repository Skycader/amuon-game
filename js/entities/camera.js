function updateCamera(dt) {
  // dead square: внутри квадрата камера стоит, снаружи — двигаем,
  // чтобы герой оказался на ближайшей стороне квадрата
  const px = player.x + player.w * 0.5;
  const py = player.y + player.h * 0.5;
  const zone = {
    left: W * 0.44,
    right: W * 0.56,
    top: H * 0.42,
    bottom: H * 0.58,
  };

  const sx = px - camera.x;
  const sy = py - camera.y;
  let wantX = camera.x;
  let wantY = camera.y;
  if (sx < zone.left) wantX = px - zone.left;
  else if (sx > zone.right) wantX = px - zone.right;
  if (sy < zone.top) wantY = py - zone.top;
  else if (sy > zone.bottom) wantY = py - zone.bottom;

  const k = Math.min(1, 22 * dt);
  camera.x += (wantX - camera.x) * k;
  camera.y += (wantY - camera.y) * k;

  camera.x = Math.max(0, Math.min(Math.max(0, WORLD_W - W), camera.x));
  // низ: земля у низа экрана; верх: небо выше 30эт, чтобы герой
  // мог оставаться внутри dead square, а не прилипать к верху
  const maxCamY = 0;
  const minCamY = GROUND_Y() - 30 * FLOOR_H - zone.top - player.h;
  camera.y = Math.max(minCamY, Math.min(maxCamY, camera.y));
}
