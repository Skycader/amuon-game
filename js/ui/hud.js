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
const speedKmhEl = document.getElementById("speedKmh");
const speedMsEl = document.getElementById("speedMs");
const speedPanelEl = document.getElementById("speedPanel");
const fpsPanelEl = document.getElementById("fpsPanel");
let speedShown = "";
// панель скорости — отдельный блок ровно под FPS (высота FPS может меняться)
function placeSpeedPanel() {
  speedPanelEl.style.boxSizing = "border-box";
  speedPanelEl.style.width = fpsPanelEl.offsetWidth + "px";
  speedPanelEl.style.top = fpsPanelEl.offsetTop + fpsPanelEl.offsetHeight + 8 + "px";
}
placeSpeedPanel();
window.addEventListener("resize", placeSpeedPanel);
let fpsFrames = 0,
  fpsAccum = 0;

function updateHud(dt) {
  // полная скорость героя (единый вектор), px/с -> м/с по масштабу мира
  const ms = Math.hypot(player.vx, player.vy) * CITY_M_PER_PX;
  const kmh = Math.round(ms * 3.6);
  const msR = Math.round(ms);
  const sk = kmh + "|" + msR;
  if (sk !== speedShown) {
    speedShown = sk;
    speedKmhEl.innerHTML = kmh + "<span>км/ч</span>";
    speedMsEl.textContent = msR + " м/с";
  }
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
    placeSpeedPanel();
  }
}
