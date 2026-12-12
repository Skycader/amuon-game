// ---- ввод ----
function mapKey(code, key) {
  if (code === "KeyA" || code === "ArrowLeft") return "left";
  if (code === "KeyD" || code === "ArrowRight") return "right";
  if (code === "KeyS" || code === "ArrowDown") return "down";
  if (code === "Space") return "jump"; // прыжок / парашют
  if (code === "KeyW" || code === "ArrowUp") return "pulse"; // взмах купола
  if (code === "KeyF") return "dense"; // плотная сфера
  if (code === "ShiftLeft" || code === "ShiftRight") return "sprint";
  const k = (key || "").toLowerCase();
  if (k === "a" || k === "ф") return "left";
  if (k === "d" || k === "в") return "right";
  if (k === "s" || k === "ы") return "down";
  if (k === "f" || k === "а") return "dense";
  if (k === "w" || k === "ц") return "pulse";
  if (k === " ") return "jump";
  return null;
}

window.addEventListener("keydown", (e) => {
  if (settingsModalOpen) return;
  if (e.code === "Digit1" || e.code === "Numpad1") setWeapon("blob");
  if (e.code === "Digit2" || e.code === "Numpad2") setWeapon("spear");
  if (e.code === "Digit3" || e.code === "Numpad3") setWeapon("katana");
  const dir = mapKey(e.code, e.key);
  if (!dir) return;
  keys[dir] = true;
  if (dir === "down" || dir === "pulse" || dir === "jump") e.preventDefault();
});
window.addEventListener("keyup", (e) => {
  const dir = mapKey(e.code, e.key);
  if (!dir) return;
  keys[dir] = false;
  if (dir === "down" || dir === "pulse" || dir === "jump") e.preventDefault();
});
window.addEventListener("blur", () => {
  keys.left =
    keys.right =
    keys.jump =
    keys.down =
    keys.sprint =
    keys.dense =
    keys.pulse =
      false;
  pointer.down = false;
  pointer.aiming = false;
});

// отпускание ПКМ: удар (если держали достаточно) и выход из режима прицела
function releaseAim() {
  if (!pointer.aiming) return;
  pointer.aiming = false;
  const mx = pointer.screenX + camera.x;
  const my = pointer.screenY + camera.y;
  const dx = mx - pointer.aimAnchorX;
  const dy = my - pointer.aimAnchorY;
  const dist = Math.hypot(dx, dy);
  // удар только после достаточного удержания; иначе вихрь просто затухает
  if (
    dist >= SETTINGS.attackMinDragDistance &&
    pointer.aimHold >= attackMinHold()
  ) {
    triggerAttack(dx / dist, dy / dist, dist);
  }
}

// страховка от потерянного mouseup (например, при ЛКМ+ПКМ). Работает только
// спустя 0.2 с после нажатия, чтобы случайное событие сразу после mousedown
// не сбрасывало прицел.
function syncButtons(e) {
  if (typeof e.buttons !== "number") return;
  if (pointer.aiming && pointer.aimHold > 0.2 && !(e.buttons & 2)) {
    releaseAim();
  }
  if (pointer.down && !(e.buttons & 1)) pointer.down = false;
}

window.addEventListener("mousemove", (e) => {
  pointer.rawX = e.clientX;
  pointer.rawY = e.clientY;
  pointer.screenX = e.clientX / zoom;
  pointer.screenY = e.clientY / zoom;
  syncButtons(e);
});
window.addEventListener("mousedown", (e) => {
  if (settingsModalOpen) return;
  pointer.rawX = e.clientX;
  pointer.rawY = e.clientY;
  pointer.screenX = e.clientX / zoom;
  pointer.screenY = e.clientY / zoom;
  if (e.button === 0) {
    pointer.down = true;
  } else if (e.button === 2) {
    pointer.aiming = true;
    pointer.aimHold = 0;
    pointer.aimAnchorX = player.x + player.w / 2;
    pointer.aimAnchorY = player.y + player.h * 0.35;
  }
});
window.addEventListener("mouseup", (e) => {
  pointer.rawX = e.clientX;
  pointer.rawY = e.clientY;
  pointer.screenX = e.clientX / zoom;
  pointer.screenY = e.clientY / zoom;
  if (e.button === 0) {
    pointer.down = false;
  } else if (e.button === 2) {
    releaseAim();
  }
});
// pointerup приходит надёжнее, когда зажаты несколько кнопок
window.addEventListener("pointerup", (e) => {
  if (e.button === 2) releaseAim();
  if (e.button === 0) pointer.down = false;
});

window.addEventListener("contextmenu", (e) => e.preventDefault());

// колёсико: зум 0.1x..10x (мультипликативно, плавно добирается в updateZoom)
window.addEventListener(
  "wheel",
  (e) => {
    if (settingsModalOpen) return;
    e.preventDefault();
    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 33; // строки -> px
    else if (e.deltaMode === 2) dy *= 400; // страницы -> px
    zoomTarget *= Math.exp(-dy * 0.0015);
    zoomTarget = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoomTarget));
  },
  { passive: false },
);
