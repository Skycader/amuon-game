// ---- одноразовые эффекты движения и оружия (синтез на лету) ----
const sfx = {
  // шаг: тембр зависит от поверхности под ногами
  step(kind, sprint) {
    if (!aOk("steps", "step", 0.05)) return;
    const v = aRand(0.85, 1.1) * (sprint ? 1.25 : 1);
    if (kind === "ground") {
      aNoise({ filter: "lowpass", f0: aRand(900, 1300), f1: 300, dur: 0.07, vol: 0.2 * v });
      aTone({ f0: aRand(105, 135), f1: 55, dur: 0.09, vol: 0.2 * v });
    } else if (kind === "bin") {
      aTone({ type: "square", f0: aRand(330, 400), f1: 240, dur: 0.07, vol: 0.05 * v });
      aNoise({ f0: 1800, f1: 900, q: 2, dur: 0.06, vol: 0.14 * v });
      aTone({ f0: 120, f1: 70, dur: 0.08, vol: 0.14 * v });
    } else {
      // крыша / терраса: твёрже
      aNoise({ f0: aRand(2000, 2800), f1: 1200, q: 1.2, dur: 0.05, vol: 0.14 * v });
      aTone({ type: "triangle", f0: aRand(190, 240), f1: 110, dur: 0.08, vol: 0.16 * v });
    }
  },

  // прыжок: воздушный свист вверх + толчок от поверхности
  jump(charge) {
    if (!aOk("jump", "jump", 0.08)) return;
    const c = Math.max(0.1, charge);
    aTone({ f0: 150, f1: 260 + c * 520, dur: 0.16 + c * 0.1, vol: 0.12 + c * 0.1 });
    aNoise({ filter: "highpass", f0: 500, f1: 2600, q: 0.7, dur: 0.22 + c * 0.1, vol: 0.1 + c * 0.1, att: 0.03 });
    aTone({ f0: 130, f1: 45, dur: 0.14, vol: 0.18 + c * 0.2 });
  },

  // приземление: чем сильнее падение — тем глубже и с «щебнем»
  land(impact) {
    if (impact < 160 || !aOk("jump", "land", 0.1)) return;
    const k = Math.min(1, impact / 1300);
    aTone({ f0: 150, f1: 34, dur: 0.16 + k * 0.3, vol: 0.18 + k * 0.5 });
    aNoise({ filter: "lowpass", f0: 500 + k * 900, f1: 120, dur: 0.14 + k * 0.25, vol: 0.14 + k * 0.4 });
    if (k > 0.45) {
      aNoise({ filter: "highpass", f0: 1500, f1: 700, dur: 0.18, vol: 0.12 * k, at: 0.02 });
    }
  },

  // всплеск воды: k 0..1 — сила
  splash(k) {
    if (!aOk("jump", "splash", 0.1)) return;
    aNoise({ filter: "bandpass", f0: 900 + k * 1200, f1: 260, q: 0.6, dur: 0.35 + k * 0.5, vol: 0.2 + k * 0.4, att: 0.01 });
    aNoise({ filter: "highpass", f0: 3000, f1: 1200, dur: 0.25 + k * 0.3, vol: 0.1 + k * 0.15, at: 0.03 });
    aTone({ f0: 220, f1: 60, dur: 0.2 + k * 0.2, vol: 0.12 + k * 0.2 });
  },

  // взмах купола/крыльев: мягкое «фууумп» воздуха
  flap() {
    if (!aOk("wings", "flap", 0.12)) return;
    aNoise({ f0: 280, f1: 1100, q: 0.9, dur: 0.3, vol: 0.28, att: 0.07 });
    aNoise({ f0: 900, f1: 260, q: 0.7, dur: 0.22, vol: 0.12, att: 0.02, at: 0.1 });
    aTone({ f0: 70, f1: 140, dur: 0.22, vol: 0.12, att: 0.05 });
  },

  // пуск сгустка: низкий хлопок и уходящий свист; frac — доля роя
  blob(dist, frac) {
    if (!aOk("weapon", "blob", 0.1)) return;
    const k =
      Math.max(0.35, Math.min(1, frac || 0.5)) *
      (0.55 + 0.45 * Math.min(1, dist / 260));
    aNoise({ f0: 2000, f1: 220, q: 0.9, dur: 0.18 + k * 0.28, vol: 0.14 + k * 0.28, att: 0.01 });
    aTone({ f0: 240, f1: 48, dur: 0.18 + k * 0.2, vol: 0.14 + k * 0.3 });
  },

  // пуск копья: острый «вжух» с высоким звоном; straight 0..1 — сила броска
  spear(straight) {
    if (!aOk("weapon", "spear", 0.1)) return;
    const s = Math.max(0, Math.min(1, straight));
    aNoise({ filter: "highpass", f0: 2500 + s * 2500, f1: 7000, q: 0.7, dur: 0.14 + s * 0.08, vol: 0.2, att: 0.005 });
    aTone({ type: "triangle", f0: 1500 + s * 1500, f1: 280, dur: 0.2 + s * 0.12, vol: 0.12 });
    aTone({ f0: 160, f1: 60, dur: 0.12, vol: 0.22 });
  },

  // разрез воздуха катаной (шквал): сухой тонкий «вжик»
  katanaSlash() {
    if (!aOk("weapon", "kslash", 0.035)) return;
    const v = aRand(0.8, 1.2);
    aNoise({ filter: "highpass", f0: aRand(3200, 5200) * v, f1: 8500, q: 0.8, dur: 0.07, vol: 0.09, att: 0.004 });
    aTone({ type: "triangle", f0: aRand(2400, 3400), f1: 1600, dur: 0.05, vol: 0.025 });
  },

  // длинный рез ПКМ: свист клинка и звон; len — длина реза, px
  katanaCut(len) {
    if (!aOk("weapon", "kcut", 0.1)) return;
    const k = Math.min(1, len / 900);
    aNoise({ filter: "highpass", f0: 2200, f1: 9000, q: 0.6, dur: 0.16 + k * 0.12, vol: 0.22, att: 0.004 });
    aTone({ type: "triangle", f0: 3200, f1: 900, dur: 0.3 + k * 0.2, vol: 0.1 });
    aTone({ f0: 5200, f1: 5000, dur: 0.5, vol: 0.03, at: 0.04 });
    aTone({ f0: 150, f1: 55, dur: 0.12, vol: 0.14 });
  },

  // удар кулака шквала: короткий глухой «пап»
  punch() {
    if (!aOk("weapon", "punch", 0.045)) return;
    const v = aRand(0.8, 1.15);
    aNoise({ f0: aRand(700, 1300), f1: 260, q: 1.1, dur: 0.07, vol: 0.13 * v });
    aTone({ f0: aRand(120, 170), f1: 60, dur: 0.07, vol: 0.13 * v });
  },
};
