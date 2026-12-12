// ---- HUD: поле количества частиц, FPS ----
const countInput = document.getElementById("countInput");
countInput.value = SETTINGS.particleCount;
countInput.min = SETTINGS.minCount;
countInput.max = SETTINGS.maxCount;
let inputDebounce = null;
countInput.addEventListener("input", () => {
  clearTimeout(inputDebounce);
  inputDebounce = setTimeout(() => {
    let v = parseInt(countInput.value, 10);
    if (isNaN(v)) return;
    v = Math.max(SETTINGS.minCount, Math.min(SETTINGS.maxCount, v));
    spawnParticles(v);
  }, 80);
});
["countPanel", "controlsPanel", "fpsPanel"].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("mousedown", (e) => e.stopPropagation());
  el.addEventListener("mouseup", (e) => e.stopPropagation());
});

const fpsValueEl = document.getElementById("fpsValue");
const activeCountEl = document.getElementById("activeCount");
const zoomValueEl = document.getElementById("zoomValue");
let zoomShown = "";
let fpsFrames = 0,
  fpsAccum = 0;

function updateHud(dt) {
  // зум: обновляем DOM только при изменении текста
  const zt = (zoom < 1 ? zoom.toFixed(2) : zoom.toFixed(1)) + "x";
  if (zt !== zoomShown) {
    zoomShown = zt;
    zoomValueEl.textContent = zt;
  }
  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    fpsValueEl.innerHTML =
      Math.round(fpsFrames / fpsAccum) + "<span>fps</span>";
    fpsFrames = 0;
    fpsAccum = 0;
    activeCountEl.textContent = particles.length + debris.length;
  }
}
