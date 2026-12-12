// ---- эффекты ударов и разрушений: с панорамой и затуханием по расстоянию ----
Object.assign(sfx, {
  // копьё разбилось о поверхность: звон осколков
  spearShatter(x) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "spearShatter", 0.1)) return;
    aNoise({ filter: "highpass", f0: 1500, f1: 3500, q: 0.7, dur: 0.22, vol: 0.22 * sp.g, pan: sp.pan });
    aTone({ f0: 120, f1: 50, dur: 0.14, vol: 0.2 * sp.g, pan: sp.pan });
    for (let i = 0; i < 6; i++) {
      aTone({ f0: aRand(2200, 6200), dur: aRand(0.05, 0.16), vol: 0.06 * sp.g, at: aRand(0, 0.12), pan: sp.pan });
    }
  },

  // рой бьёт по предмету: kind — bin | wreck | bag | drone
  hit(kind, x, strength) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "hit" + kind, 0.07)) return;
    const s = Math.max(0.3, Math.min(1, strength || 0.6)) * sp.g;
    if (kind === "wood") {
      const f = aRand(0.8, 1.15);
      aTone({ type: "triangle", f0: 210 * f, f1: 120 * f, dur: 0.14, vol: 0.2 * s, pan: sp.pan });
      aNoise({ f0: 900, f1: 400, q: 1.2, dur: 0.07, vol: 0.2 * s, pan: sp.pan });
    } else if (kind === "bin" || kind === "wreck") {
      const f = aRand(0.85, 1.2);
      aTone({ type: "square", f0: 360 * f, f1: 300 * f, dur: 0.18, vol: 0.05 * s, pan: sp.pan });
      aTone({ f0: 590 * f, dur: 0.22, vol: 0.07 * s, pan: sp.pan });
      aNoise({ f0: 1600, f1: 700, q: 1.5, dur: 0.09, vol: 0.2 * s, pan: sp.pan });
      aTone({ f0: 110, f1: 60, dur: 0.1, vol: 0.2 * s, pan: sp.pan });
    } else if (kind === "bag") {
      aNoise({ filter: "lowpass", f0: 600, f1: 200, dur: 0.12, vol: 0.22 * s, pan: sp.pan });
      aTone({ f0: 95, f1: 55, dur: 0.1, vol: 0.18 * s, pan: sp.pan });
    } else {
      aTone({ f0: aRand(1500, 2000), f1: 1300, dur: 0.16, vol: 0.07 * s, pan: sp.pan });
      aNoise({ filter: "highpass", f0: 2500, dur: 0.06, vol: 0.12 * s, pan: sp.pan });
      aTone({ type: "square", f0: 220, f1: 140, dur: 0.08, vol: 0.05 * s, pan: sp.pan });
    }
  },

  // бак разбит в хлам
  binBreak(x) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "binBreak", 0.08)) return;
    aNoise({ f0: 1300, f1: 400, q: 0.7, dur: 0.5, vol: 0.34 * sp.g, pan: sp.pan });
    aTone({ f0: 140, f1: 38, dur: 0.3, vol: 0.4 * sp.g, pan: sp.pan });
    for (let i = 0; i < 7; i++) {
      aTone({
        type: i % 2 ? "square" : "sine",
        f0: aRand(400, 2600),
        dur: aRand(0.08, 0.22),
        vol: 0.05 * sp.g,
        at: aRand(0, 0.28),
        pan: sp.pan,
      });
    }
  },

  // оборудование на крыше разбито: лязг и звон металла
  gearBreak(x) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "gearBreak", 0.08)) return;
    aNoise({ f0: 2200, f1: 600, q: 1.1, dur: 0.38, vol: 0.3 * sp.g, pan: sp.pan });
    aTone({ f0: 180, f1: 55, dur: 0.22, vol: 0.32 * sp.g, pan: sp.pan });
    for (let i = 0; i < 6; i++) {
      aTone({
        type: i % 2 ? "triangle" : "sine",
        f0: aRand(900, 4200),
        dur: aRand(0.06, 0.2),
        vol: 0.05 * sp.g,
        at: aRand(0, 0.22),
        pan: sp.pan,
      });
    }
  },

  // дерево срублено: сухой треск, шелест листвы, глухой удар бревна
  treeChop(x) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "treeChop", 0.1)) return;
    aNoise({ f0: 1800, f1: 500, q: 1.0, dur: 0.14, vol: 0.34 * sp.g, pan: sp.pan });
    aTone({ type: "sawtooth", f0: 260, f1: 90, dur: 0.18, vol: 0.12 * sp.g, pan: sp.pan });
    aNoise({ filter: "highpass", f0: 3500, f1: 6000, q: 0.6, dur: 0.7, vol: 0.12 * sp.g, at: 0.08, pan: sp.pan });
    aTone({ f0: 90, f1: 40, dur: 0.3, vol: 0.34 * sp.g, at: 0.45, pan: sp.pan });
    aNoise({ filter: "lowpass", f0: 700, f1: 200, dur: 0.25, vol: 0.2 * sp.g, at: 0.45, pan: sp.pan });
  },

  // столб перебит: лязг металла, искры проводов
  postBreak(x) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "postBreak", 0.1)) return;
    aNoise({ f0: 2600, f1: 700, q: 1.2, dur: 0.3, vol: 0.3 * sp.g, pan: sp.pan });
    aTone({ type: "square", f0: 190, f1: 60, dur: 0.25, vol: 0.14 * sp.g, pan: sp.pan });
    aTone({ f0: 100, f1: 42, dur: 0.3, vol: 0.32 * sp.g, pan: sp.pan });
    aNoise({ filter: "highpass", f0: 4500, dur: 0.22, vol: 0.14 * sp.g, at: 0.04, pan: sp.pan });
    aTone({ f0: 80, f1: 38, dur: 0.3, vol: 0.3 * sp.g, at: 0.5, pan: sp.pan });
  },

  // скамейка разбита: треск досок
  benchBreak(x) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "benchBreak", 0.08)) return;
    aNoise({ f0: 1500, f1: 500, q: 0.9, dur: 0.3, vol: 0.3 * sp.g, pan: sp.pan });
    aTone({ f0: 150, f1: 55, dur: 0.2, vol: 0.3 * sp.g, pan: sp.pan });
    for (let i = 0; i < 5; i++) {
      aTone({ type: "triangle", f0: aRand(300, 1200), dur: aRand(0.05, 0.12), vol: 0.07 * sp.g, at: aRand(0, 0.22), pan: sp.pan });
    }
  },

  // мешок порван в клочья
  bagBreak(x) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "bagBreak", 0.08)) return;
    aNoise({ f0: 3000, f1: 800, q: 0.9, dur: 0.32, vol: 0.28 * sp.g, pan: sp.pan });
    aNoise({ filter: "lowpass", f0: 500, f1: 150, dur: 0.2, vol: 0.2 * sp.g, pan: sp.pan });
  },

  // дрон разлетелся: треск электроники, звон деталей
  droneBreak(x) {
    const sp = aSpace(x);
    if (sp.g < 0.03 || !aOk("impact", "droneBreak", 0.1)) return;
    aNoise({ filter: "highpass", f0: 4000, f1: 1200, q: 0.7, dur: 0.3, vol: 0.26 * sp.g, pan: sp.pan });
    aTone({ type: "sawtooth", f0: 1200, f1: 70, dur: 0.38, vol: 0.12 * sp.g, pan: sp.pan });
    aTone({ f0: 100, f1: 40, dur: 0.22, vol: 0.28 * sp.g, pan: sp.pan });
    for (let i = 0; i < 6; i++) {
      aTone({ f0: aRand(1200, 5200), dur: aRand(0.05, 0.14), vol: 0.06 * sp.g, at: aRand(0, 0.25), pan: sp.pan });
    }
  },
});
