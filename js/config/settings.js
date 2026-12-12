// Все настройки симуляции в одном месте.
const SETTINGS = {
  particleCount: 280,
  minCount: 20,
  maxCount: 4000,

  particleColor: "#f5fbfb",
  particleCoreAlpha: 0.92,
  sizeMin: 1.0,
  sizeMax: 2.4,
  glowBlur: 8,
  glowColor: "rgba(210,250,250,0.85)",
  twinkleSpeed: 2.2,
  twinkleAmount: 0.35,

  // рой — круг вокруг персонажа
  idleRadius: 72,
  holdRadiusFactor: 0.08, // спринт: рой почти точка (позиции вручную в теле)
  densifyCoreFactor: 0.08,
  // ЛКМ: та же сфера вокруг героя, но в 3 раза плотнее (радиус / 3)
  denseRadiusFactor: 1 / 3,
  denseInTime: 0.83, // сек на всё сжатие; частицы вжимаются хаотично
  denseOutTime: 0.5, // сек на расслабление
  denseStiffMult: 3, // пружина к цели при сжатии
  denseSnap: 10, // доп. подтяжка позиции к цели (1/с)
  denseWaveRamp: 0.2, // длительность сжатия одной частицы (доля denseInTime)
  densifyInSpeed: 3.2, // плавный вход в тело (~0.9с)
  densifyOutSpeed: 4.0,
  chargeRadiusMin: 0.22, // сжатие роя у ног в момент прыжка / удержания
  radiusLerpSpeed: 8,
  densifyRadiusLerp: 10,
  positionJitter: 2.5,
  idleRotationSpeed: 0.35,
  holdRotationSpeed: 1.15,
  rotationMode: "reversal",
  reversalLayers: 12,

  stiffness: 9.5,
  damping: 4.2,
  maxSpeed: 5200,
  cohesionRiseSpeed: 2.2,
  cohesionFallSpeed: 5.0,
  scatterJitter: 10,
  agilityMin: 0.6,
  agilityMax: 1.5,
  densifyCatchUp: 14,

  // жёсткое приземление: разлёт частиц → спираль обратно в сферу
  landCushion: {
    burstMinImpact: 780, // ниже — мягкая посадка без разлёта (хоп ≈ 640 не триггерит)
    burstTime: 0.4,
    spiralTime: 1.3,
    burstSpeed: 620,
  },

  // прыжок-рогатка: при полном заряде 90% на земле, 10% с героем
  slingStayAtFullCharge: 0.9,
  slingGroundHold: 1.5, // сек лежат на земле, потом догоняют героя
  slingHoldJitter: 0.4, // разброс времени старта погони (волной, не рывком)
  slingCatchRamp: 1.0, // сек плавного нарастания силы притяжения
  slingCatchStiffMult: 4, // во сколько раз пружина сильнее на пике погони
  slingCatchDampMult: 2.5, // демпфирование на пике (без раскачки)

  // сопровождение в падении: рой разгоняется вместе с героем
  freefall: {
    minFallSpeed: 350, // с этой скорости падения начинается эффект
    fullFallSpeed: 900, // полный эффект
    blendRate: 9, // скорость включения
    stiffMult: 3.5, // сильнее пружина к герою
    dampMult: 2.2, // демпфирование относительно скорости героя
    cushionShift: 0.06, // сдвиг облака под ноги на px за px/с падения
    cushionMax: 70,
    maxLag: 140, // макс. отставание от цели, px
    lagPull: 14, // сила подтяжки сверх maxLag
  },

  // доли роя в ОДНОМ облаке (не отдельные кольца)
  clingFrac: 0.14,
  escortFrac: 0.28,

  // удар ПКМ — импульс скорости, пружина тянет обратно
  forceHit: 0.5,
  attackMinDragDistance: 10,
  attackMaxDragDistance: 260,
  attackArrowMaxLength: 120,
  attackImpulseStrength: 950,
  attackMinImpulseMult: 0.55,
  attackMaxImpulseMult: 2.4,
  attackSpreadAngleWide: Math.PI / 3.2,
  attackSpreadAngleNarrow: Math.PI / 22,
  attackDistanceMultiplier: 3,
  attackArrowColor: "#ff3ec9",
  // вихрь при удержании ПКМ
  vortex: {
    rampTime: 0.9, // секунд до полной раскрутки
    decayRate: 6, // скорость гашения после удара (1/с)
    sprintDecayRate: 3, // гашение вихря при отпускании Shift (1/с)
    calmDecayRate: 1.1, // спокойное затухание, если ПКМ отпущен раньше minHold
    // готовность удара = время полной раскрутки вихря (rampTime)
    get minHold() {
      return this.rampTime;
    },
    denseSpreadDiv: 4, // ЛКМ + ПКМ: конус удара уже в 4 раза (плотность x4)
    denseLaunchFrac: 1, // ЛКМ + ПКМ: доля роя, вылетающая в удар
    spinMax: 5.5, // рад/с при полной раскрутке
    twist: 2.4, // закрутка рукавов (рад)
    stiffMult: 5,
    launchFracMax: 0.9, // доля роя, вылетающая при полном вихре
  },
  // инерция частиц после удара: полёт -> болтанка -> медленный возврат
  attackInertia: {
    flightStiff: 0.04, // пружина в полёте (почти нет)
    flightDamp: 0.9, // слабое торможение — летят по инерции
    flightMin: 0.3, // мин. время полёта, с
    flightMax: 1.0, // макс. время полёта, с
    coastSpeed: 260, // ниже этой скорости энергия «кончилась»
    driftStiff: 0.1, // пружина в фазе болтанки
    driftDamp: 0.45,
    driftHold: 0.5, // сколько болтаются перед возвратом, с
    returnTime: 2.6, // время плавного возврата, с
    wobble: 1400, // амплитуда покачивания
    wobbleFreq: 5.5,
  },

  character: {
    speed: 280,
    sprintMult: 1.7,
    width: 22,
    height: 38, // = 1.7 м → масштаб мира
    gravity: 1800,
    terminalVy: 3400, // предел скорости падения; ниже maxSpeed роя, иначе подушка отстаёт
    jumpMin: 480,
    // ~5 этажей почти вертикально (этаж ≈ 140 px при city.scale 2.2)
    jumpMax: 1700,
    chargeTime: 0.5,
    // короткое нажатие пробела (≤ tapTime) — обычный прыжок как в платформере
    tapTime: 0.16,
    hopSpeed: 640, // вертикальный импульс хопа, px/с (≈ 114 px высоты)
    airControl: 0.55,
  },

  // ЛКМ в падении — амюоны как парашют / парение
  parachute: {
    deployVy: 60,
    gravityScale: 0.18,
    fallDrag: 7.5,
    maxFallSpeed: 120,
    glideAccel: 520,
    glideMax: 340,
    airFriction: 1.8,
    canopyRadius: 96,
    canopyLift: 0, // якорь на плечах
    formTime: 0.85,
    closeSpeed: 4,
    spinSpeed: 0.7,
    overshoot: 72,
    pulseTime: 0.45,
    pulseLift: 2340,
    pulseOpen: 18,
    pulseStroke: 30,
  },

  // 1px = character.height_m / character.height_px
  city: {
    personHeightM: 1.7,
    // город и скорость в HUD считаются в более крупном масштабе, чем рост героя:
    // окно 1.4 м ≈ весь герой выглядело «двухэтажкой». 1 = как раньше.
    scale: 2.2,
    floorHeightM: 2.85, // типовой жилой этаж
    windowWidthM: 1.2,
    windowHeightM: 1.4,
    windowSillM: 0.85,
    // ширина секции дома, метры
    widthM: { 2: 11, 5: 14, 10: 16, 20: 20, 30: 24 },
    // зоны города (размеры в метрах). floors: [этажей, вес]
    zones: {
      seed: 7731,
      startPark: [55, 65], // старт игры — в парке
      cycle: ["dense", "park", "mid", "sparse", "dense", "sparse", "park", "mid"],
      dense: { gapM: [2, 3], lenM: [130, 210], floors: [[5, 2], [10, 3], [20, 3], [30, 2]] },
      mid: { gapM: [3.6, 5], lenM: [100, 150], floors: [[2, 2], [5, 3], [10, 3], [20, 1]] },
      sparse: { gapM: [9, 20], lenM: [100, 170], floors: [[2, 5], [5, 3], [10, 1]] },
      park: { lenM: [45, 80] },
    },
    gapM: 3.6, // проулок между домами
  },

  worldWidth: 30000,
  groundHeight: 96,

  debris: {
    gravity: 1600,
    bounce: 0.28,
    friction: 0.86,
  },

  // сильный прыжок / приземление рвёт асфальт и крыши
  surfaceBreak: {
    jumpChargeMin: 0.42,
    landSpeedMin: 540,
    life: 30,
    fadeTail: 8, // последние N сек — плавное исчезновение
    takeoffMin: 4,
    takeoffMax: 10,
    landMin: 5,
    landMax: 12,
    maxChunks: 120,
  },

  // мусорные баки и мешки: твёрдые тела, которые бьёт и ломает рой
  props: {
    gravity: 1700,
    maxSpeed: 4200,
    maxSpin: 32,
    airDrag: 0.06,
    friction: 0.6, // трение о поверхность
    bounceMinSpeed: 140, // ниже этой скорости отскока нет
    rollDrag: 0.6, // торможение скольжения при контакте (1/с)
    spinDrag: 2.2, // гашение вращения при контакте (1/с)
    sleepSpeed: 40, // ниже — предмет засыпает
    minHitSpeed: 160, // частица слабее этой скорости не толкает
    particleRecoil: 0.4, // доля скорости, которую частица теряет при ударе

    // расстановка по миру
    layout: {
      seed: 20240611,
      first: 360,
      stepMin: 220,
      stepMax: 480,
      binChance: 0.7,
      bagsMax: 3,
    },

    bin: {
      wM: 1.1,
      hM: 1.5,
      restitution: 0.22,
      kick: 0.014, // доля относительной скорости частицы -> скорость бака
      hp: 100,
      dmgMinSpeed: 900, // удар частицы слабее — не ломает
      dmgK: 0.0022, // урон с одной частицы (их в ударе сотни)
      impactMin: 1000, // удар о землю слабее — не ломает
      impactK: 0.06,
      stompSpeed: 560, // скорость падения игрока, при которой он разбивает бак
      stompKeep: 0.65, // доля скорости, что остаётся у игрока после пролома
      stompSide: 900, // боковой разлёт мусора (влево и вправо)
      cols: [4, 5], // сетка треугольников: cols*rows*2 = 32..40
      rows: 4,
      dots: [8, 14], // мусор из бака
    },

    // смятый бак: остаётся твёрдым телом, пинается, не ломается дальше
    wreck: {
      crushTime: 0.3,
      restitution: 0.12,
      kick: 0.02,
      hp: 1e9,
      dmgMinSpeed: 1e9,
      dmgK: 0,
      impactMin: 1e9,
      impactK: 0,
    },

    bag: {
      rM: 0.5,
      restitution: 0.38,
      kick: 0.022,
      hp: 100,
      dmgMinSpeed: 600,
      dmgK: 0.0014,
      impactMin: 700,
      impactK: 0.08,
      shreds: [5, 8], // лоскуты плёнки (треугольники)
      dots: [16, 26], // серые кружки мусора
    },

    // обломки: треугольники и серые кружки
    junk: {
      life: 60, // сек до полного исчезновения
      fadeTail: 6, // последние N сек — плавное испарение
      gravity: 1600,
      bounce: 0.3,
      friction: 0.8,
      max: 700, // общий лимит; лишние быстро испаряются
      burst: 520, // сила разлёта от точки удара
      maxSpeed: 2600,
      hitMinSpeed: 220, // частица быстрее — выбивает обломок из покоя
      hitKick: 0.9, // доля относительной скорости, переходящая обломку
    },
  },

  // деревья и скамейки в парках: ломаются от роя, кулаков и копья
  parks: {
    tree: { hp: 100, dmgMinSpeed: 1000, dmgK: 0.0014 }, // рой: мало-помалу, копьё рубит сразу
    bench: { hp: 100, dmgMinSpeed: 800, dmgK: 0.0022 },
    post: { hp: 100, dmgMinSpeed: 1100, dmgK: 0.0014 }, // фонари и опоры ЛЭП
    fistTreeMult: 3.4, // кулак: всего 2 попадания — ствол разлетается щепой
    fistPostMult: 3, // кулак: 3 попадания перерубают столб
    shatterChipsPerM: 9, // щепок на метр ствола при разлете в щепу
    postChips: [8, 14],
    fistBenchMult: 2.2, // кулак: скамейка ~3 удара
    minStumpM: 0.7, // пень не ниже, м
    minLogM: 1.2, // отрубленная часть не короче, м
    chopCooldown: 0.25, // пауза между рубкой одного дерева
    chopPower: 900, // потолок импульса падающего бревна
    chips: [18, 28], // щепок и опилок при рубке
    benchChips: [10, 16],
    chipSpeed: 620,
    leafPerR: 75, // листьев в облаке на метр радиуса кроны
    leafRainRate: 60, // листьев/с из падающей кроны
    leafFall: 105, // скорость парения листа, px/с
    leafDrag: 2.4,
    leafHitMinSpeed: 90, // лист сдувается даже слабым роем
  },

  // оборудование на крышах: тарелки, антенны, вентвыходы с паром. Размеры в «городских» метрах
  roofGear: {
    perFloors: { 2: 1, 5: 2, 10: 3, 20: 3, 30: 4 }, // слотов на крыше
    skip: 0.15, // шанс оставить слот пустым
    wVent: 0.4,
    wDish: 0.3, // остальное — антенны
    fanSpeed: 1.1, // рад/с, медленное вращение
    steamHM: 2.6, // высота столбика пара
    steamPuffs: 7, // клубов в каждом столбике
    shards: [8, 14], // мелких осколков при развале (плюс крупные детали)
    stages: [0.35, 0.7], // доли прочности, при которых срывается деталь и сильнее крен
    maxLean: 0.42, // макс. наклон перед развалом, рад
    dish: { wM: 0.6, hM: 0.85, hp: 90, dmgMinSpeed: 800, dmgK: 0.0022 },
    antenna: { wM: 1.2, hM: [1.0, 1.8], hp: 60, dmgMinSpeed: 700, dmgK: 0.0022 },
    // виды антенн: рыбья кость, УВЧ, сетка, сотовая мачта, кластер из трёх мачт
    antennaSubs: [
      { wM: 1.7, hM: [1.2, 1.6] },
      { wM: 1.5, hM: [1.3, 1.7] },
      { wM: 1.2, hM: [1.0, 1.5] },
      { wM: 1.1, hM: [2.0, 2.7] },
      { wM: 2.8, hM: [2.1, 2.9] },
    ],
    vent: { wM: 1.7, hM: 1.05, hp: 140, dmgMinSpeed: 900, dmgK: 0.0022 },
  },

  // «шквал ударов» (удержание ЛКМ): комки частиц бьют воздух к курсору
  barrage: {
    fists: 9, // сколько «кулаков»-комков
    fraction: 0.62, // доля роя, участвующая в шквале
    freqMin: 6.5, // ударов/с на кулак (мин)
    freqMax: 10.5, // ударов/с на кулак (макс)
    extFrac: 0.3, // доля цикла на выброс (остальное — возврат)
    rest: 16, // расстояние комка от героя в исходном положении, px
    reach: 95, // досягаемость удара, px
    lane: 30, // разброс кулаков по ширине, px
    fan: 0.3, // разброс углов ударов, рад
    clump: 7, // радиус комка, px
    rampTime: 0.18, // сборка шквала, с
    outTime: 0.25, // расслабление, с
    stiffMult: 4, // жёсткость пружины к цели
    snap: 26, // доп. подтяжка позиции к цели (1/с)
    sparkChance: 0.5, // вероятность искры в точке удара
    hitR: 18, // радиус контакта кулака, px
    dmgFrac: 0.16, // доля прочности за один удар (~6 ударов — в хлам)
    gearMult: 1.3, // оборудование на крышах ломается ещё легче
    punchProp: 1700, // импульс удара по баку/мешку, px/с
    punchLift: 260, // плюс подброс вверх
    punchDrone: 1100, // импульс по дрону
    punchJunk: 1500, // импульс по обломкам и хламу
    streak: 1.7, // длина смазанного следа (× смещение за кадр)
  },

  // оружие «копьё»: малая часть роя летит жёсткой линией и пробивает дроны
  spear: {
    count: 70, // частиц в копье (плотная палка)
    lengthM: 1.5, // длина копья, метры
    get length() {
      return this.lengthM * PX_PER_M;
    },
    offset: 14, // отступ от героя до хвоста, px
    headWidth: 1.6, // раздув наконечника, px
    headLen: 0.2, // доля длины, занятая наконечником
    shaftWidth: 2.6, // толщина древка, px
    shaftColor: "#dffcff",
    formTime: 0.25, // сборка копья, с
    stiffMult: 7, // жёсткость сборки
    minHold: 0.4, // сколько держать ПКМ до готовности
    speed: 4300, // скорость прямого броска (курсор далеко)
    minSpeed: 650, // скорость слабого броска (курсор у героя)
    gravity: 1700, // гравитация слабого броска (баллистика)
    straightAt: 0.85, // с этой доли дистанции прицела бросок прямой, без дуги
    ballisticLife: 2.4, // время жизни копья при слабом броске, с
    breakOnBuildings: true, // тумблер: копьё разбивается о боковые стены зданий
    flight: 1.0, // макс. время полёта по инерции, с
    life: 0.7, // сколько летит жёсткой палкой и пробивает, с
    shatterSpeed: 1500, // скорость разлёта частиц при ударе о землю
    shatterFlight: 0.8, // сколько частицы летят врассыпную, с
    shatterSparks: 36, // искры/крошка в точке удара
    chunks: [3, 5], // на сколько крупных деталей разлетается пробитый дрон
    chunkPush: 420, // скорость деталей по ходу копья
  },

  // летающие дроны (DJI Inspire 2): патрулируют город, сбиваются ударом роя
  drones: {
    count: 9,
    seed: 7771,
    size: 84, // ширина корпуса с лучами, px
    altMin: 150, // высота полёта над землёй
    altMax: 560,
    rangeMin: 160, // полуразмах патруля по X
    rangeMax: 520,
    hitRadius: 0.5, // радиус попадания (доля size)
    hp: 100,
    minHitSpeed: 160, // слабее — частица дрона не трогает
    dmgMinSpeed: 650, // слабее — не ломает, только толкает
    dmgK: 0.004, // урон с одной частицы
    kick: 0.012, // доля относительной скорости частицы -> скорость дрона
    recoil: 0.25, // доля скорости, которую частица теряет при ударе
    maxSpeed: 1600,
    maxSpin: 14,
    spring: 5, // возврат на маршрут
    damp: 3,
    regen: 6, // урона в секунду «зарастает»
    burst: 600, // сила разлёта запчастей
    sparks: [5, 9], // мелкие холодные искры короткого замыкания
    respawn: 14, // сек до нового дрона
    respawnFar: 900, // новый дрон появляется, только если игрок дальше
  },
};
