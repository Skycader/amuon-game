// ---- выбор оружия: квадратик слева внизу, меню по наведению ----
const weaponPanel = document.getElementById("weaponPanel");
const weaponCur = document.getElementById("weaponCur");
const weaponItems = weaponPanel.querySelectorAll(".wp-item");

["mousedown", "mouseup", "pointerup", "pointerdown"].forEach((t) =>
  weaponPanel.addEventListener(t, (e) => e.stopPropagation()),
);

function setWeapon(name) {
  if (name !== "blob" && name !== "spear") return;
  if (currentWeapon !== name && typeof spearClear === "function") spearClear();
  currentWeapon = name;
  const item = weaponPanel.querySelector('.wp-item[data-weapon="' + name + '"]');
  if (item) weaponCur.innerHTML = item.querySelector(".wp-icon").innerHTML;
  weaponItems.forEach((el) =>
    el.classList.toggle("active", el.dataset.weapon === name),
  );
}

weaponItems.forEach((el) =>
  el.addEventListener("click", () => setWeapon(el.dataset.weapon)),
);
setWeapon("blob");
