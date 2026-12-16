let camRate = 22; // текущая скорость слежения камеры
let camLimY = null; // мягкий нижний предел камеры после омута (null = обычный)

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

  // нижний предел: в воде его нет; после выхода он плавно возвращается
  // к обычному (H - VH), а не прыгает — камера идёт вдоль него без рывков
  const lim = H - VH;
  if (pond.on) {
    camLimY = Math.max(camLimY === null ? camera.y : camLimY, camera.y, lim);
  } else if (camLimY !== null) {
    camLimY += (lim - camLimY) * (1 - Math.exp(-1.8 * dt));
    if (camLimY - lim < 0.5) camLimY = null;
  }

  // скорость слежения: в воде мягче, после — плавно возвращается к обычной
  const soft = pond.on || camLimY !== null;
  const wantRate = soft ? 5 : 22;
  camRate += (wantRate - camRate) * (1 - Math.exp(-(soft ? 3 : 1.2) * dt));
  const k = Math.min(1, camRate * dt);
  camera.x += (wantX - camera.x) * k;
  camera.y += (wantY - camera.y) * k;

  camera.x = Math.max(WORLD_L, Math.min(Math.max(WORLD_L, WORLD_R - VW), camera.x));
  // низ кадра не опускается ниже H (земля всегда видна при любом зуме).
  // Верхнего предела нет: раньше камера обрывалась на 30 этажах и герой улетал.
  if (!pond.on) camera.y = Math.min(camLimY === null ? lim : camLimY, camera.y);
}
