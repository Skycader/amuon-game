// Общее изменяемое состояние ввода и игры.
const keys = {
  left: false,
  right: false,
  jump: false,
  down: false,
  sprint: false,
  dense: false, // F — плотная сфера
  pulse: false, // SPACE — взмах купола
};
let settingsModalOpen = false; // открыта модалка настроек — ввод игры игнорируется
let currentWeapon = "blob"; // blob (сгусток) | spear (копьё) | katana (катана)
let jumpWasDown = false;
let jumpCharge = 0; // 0..1
let jumpHoldT = 0; // сек удержания пробела на земле
let jumpStartedGround = false; // нажатие началось на земле
let wasAirborne = false;
let dropWasDown = false;
let dropThrough = 0; // сек игнора one-way платформ после S
let chuteOpen = 0; // 0..1 визуал/физика
let chuteTimer = 0; // сек удержания ЛКМ в падении
let parachuting = false;
let densifyBlend = 0; // 0..1 плавное втягивание в тело на спринте
let denseBlend = 0; // 0..1 ЛКМ: плотная сфера (радиус / 3)
let jellyT = 0; // 0 = нет, (0..1] = прогресс взмаха
let chuteAng = -Math.PI / 2; // ось купола (угол): вверх, при взмахе — к курсору
let chuteTilt = 0; // наклон тела героя в полёте, рад
let flapMom = 0; // 0..1: «инерция взмаха» — снимает ограничение скорости и сопротивление
let pulseWasDown = false;
let landFx = { phase: "idle", t: 0, impact: 0 }; // idle|burst|spiral

const pointer = {
  screenX: 0, // координаты в единицах вида (= экран / zoom)
  screenY: 0,
  rawX: 0, // экранные px курсора
  rawY: 0,
  down: false, // ЛКМ — шквал ударов
  aiming: false, // ПКМ — вихрь / удар
  aimHold: 0, // сек удержания ПКМ
  aimAnchorX: 0,
  aimAnchorY: 0,
};
