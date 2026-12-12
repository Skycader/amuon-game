// ---- модалка настроек (шестерёнка справа внизу): звук ----
const settingsBtn = document.getElementById("settingsBtn");
const settingsOverlay = document.getElementById("settingsOverlay");
const settingsClose = document.getElementById("settingsClose");
const volRange = document.getElementById("volRange");
const volVal = document.getElementById("volVal");
const soRows = settingsOverlay.querySelectorAll(".so-row");

// клики по интерфейсу не должны превращаться в ЛКМ/ПКМ игры
[settingsBtn, settingsOverlay].forEach((el) =>
  ["mousedown", "mouseup", "pointerup", "pointerdown", "contextmenu"].forEach(
    (t) => el.addEventListener(t, (e) => e.stopPropagation()),
  ),
);

function settingsRender() {
  soRows.forEach((row) =>
    row.classList.toggle("on", !!audioCfg[row.dataset.toggle]),
  );
  volRange.value = Math.round(audioCfg.volume * 100);
  volVal.textContent = Math.round(audioCfg.volume * 100) + "%";
  settingsOverlay.classList.toggle("muted", !audioCfg.on);
}

function settingsOpen(open) {
  settingsModalOpen = open;
  settingsOverlay.classList.toggle("open", open);
  if (open) {
    // руки с клавиатуры/мыши: не оставляем игру «зажатой»
    keys.left = keys.right = keys.jump = keys.down = false;
    keys.sprint = keys.dense = keys.pulse = false;
    pointer.down = false;
    pointer.aiming = false;
    settingsRender();
  }
}

settingsBtn.addEventListener("click", () => {
  audioUnlock();
  settingsOpen(!settingsModalOpen);
});
settingsClose.addEventListener("click", () => settingsOpen(false));
settingsOverlay.addEventListener("click", (e) => {
  if (e.target === settingsOverlay) settingsOpen(false);
});
window.addEventListener("keydown", (e) => {
  if (e.code === "Escape" && settingsModalOpen) settingsOpen(false);
});

soRows.forEach((row) =>
  row.addEventListener("click", () => {
    const k = row.dataset.toggle;
    audioCfg[k] = !audioCfg[k];
    audioSave();
    settingsRender();
    // короткий отклик, чтобы было слышно, что включилось
    if (audioCfg[k] && k !== "on") {
      if (k === "steps") sfx.step("ground", false);
      if (k === "jump") sfx.land(700);
      if (k === "weapon") sfx.spear(1);
      if (k === "wings") sfx.flap();
      if (k === "impact") sfx.hit("bin", player.x, 0.8);
    }
  }),
);

volRange.addEventListener("input", () => {
  audioCfg.volume = volRange.value / 100;
  audioSave();
  settingsRender();
});
volRange.addEventListener("change", () => sfx.land(600));

settingsRender();
