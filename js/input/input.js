// ---- ввод ----
function mapKey(code, key) {
  if (code === "KeyA" || code === "ArrowLeft") return "left";
  if (code === "KeyD" || code === "ArrowRight") return "right";
  if (code === "KeyS" || code === "ArrowDown") return "down";
  if (code === "Space") return "pulse";
  if (code === "ShiftLeft" || code === "ShiftRight") return "sprint";
  const k = (key || "").toLowerCase();
  if (k === "a" || k === "ф") return "left";
  if (k === "d" || k === "в") return "right";
  if (k === "s" || k === "ы") return "down";
  if (k === " ") return "pulse";
  return null;
}

window.addEventListener("keydown", (e) => {
  const dir = mapKey(e.code, e.key);
  if (!dir) return;
  keys[dir] = true;
  if (dir === "down" || dir === "pulse") e.preventDefault();
});
window.addEventListener("keyup", (e) => {
  const dir = mapKey(e.code, e.key);
  if (!dir) return;
  keys[dir] = false;
  if (dir === "down" || dir === "pulse") e.preventDefault();
});
window.addEventListener("blur", () => {
  keys.left =
    keys.right =
    keys.jump =
    keys.down =
    keys.sprint =
    keys.pulse =
      false;
  pointer.down = false;
  pointer.aiming = false;
});

window.addEventListener("mousemove", (e) => {
  pointer.screenX = e.clientX;
  pointer.screenY = e.clientY;
});
window.addEventListener("mousedown", (e) => {
  if (e.button === 0) {
    pointer.down = true;
  } else if (e.button === 2) {
    pointer.aiming = true;
    pointer.aimAnchorX = player.x + player.w / 2;
    pointer.aimAnchorY = player.y + player.h * 0.35;
  }
});
window.addEventListener("mouseup", (e) => {
  if (e.button === 0) {
    pointer.down = false;
  } else if (e.button === 2) {
    if (pointer.aiming) {
      const mx = pointer.screenX + camera.x;
      const my = pointer.screenY + camera.y;
      const dx = mx - pointer.aimAnchorX;
      const dy = my - pointer.aimAnchorY;
      const dist = Math.hypot(dx, dy);
      if (dist >= SETTINGS.attackMinDragDistance) {
        triggerAttack(dx / dist, dy / dist, dist);
      }
    }
    pointer.aiming = false;
  }
});
window.addEventListener("contextmenu", (e) => e.preventDefault());
