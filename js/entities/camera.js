function updateZoom(dt) {
  // плавно стремимся к цели; центр кадра при этом на месте
  const oldVW = VW;
  const oldVH = VH;
  const k = Math.min(1, 12 * dt);
  zoom *= Math.pow(zoomTarget / zoom, k);
  if (Math.abs(Math.log(zoomTarget / zoom)) < 0.0005) zoom = zoomTarget;
  VW = W / zoom;
  VH = H / zoom;
  camera.x += (oldVW - VW) / 2;
  camera.y += (oldVH - VH) / 2;
  // курсор хранится в экранных px, а игра ждёт единицы вида
  pointer.screenX = pointer.rawX / zoom;
  pointer.screenY = pointer.rawY / zoom;
}

function updateCamera(dt) {
  updateZoom(dt);
  // dead square: внутри квадрата камера стоит, снаружи — двигаем,
  // чтобы герой оказался на ближайшей стороне квадрата
  const px = player.x + player.w * 0.5;
  const py = player.y + player.h * 0.5;
  const zone = {
    left: VW * 0.44,
    right: VW * 0.56,
    top: VH * 0.42,
    bottom: VH * 0.58,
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

  camera.x = Math.max(0, Math.min(Math.max(0, WORLD_W - VW), camera.x));
  // низ кадра не опускается ниже H (земля всегда видна при любом зуме).
  // Верхнего предела нет: раньше камера обрывалась на 30 этажах и герой улетал.
  // в омуте камера следует за героем вглубь без предела
  if (!pond.on) camera.y = Math.min(H - VH, camera.y);
}
