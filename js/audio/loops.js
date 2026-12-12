// ---- непрерывные звуки: заряд прыжка, ветер/парение, вихрь ----
// Петли создаются один раз после первого жеста; updateAudio() каждый кадр
// подстраивает их громкость и тон, а ещё запускает шаги по фазе бега.

const audioLoops = {};
let audioStepIdx = null;

function aLoopNoise(filter, q) {
  const src = actx.createBufferSource();
  src.buffer = audioNoise;
  src.loop = true;
  const f = actx.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  const g = actx.createGain();
  g.gain.value = 0;
  src.connect(f);
  f.connect(g);
  g.connect(audioMaster);
  src.start(0, Math.random());
  return { f, g };
}

function aLoopOsc(type, freq, filterFreq) {
  const o = actx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = actx.createGain();
  g.gain.value = 0;
  if (filterFreq) {
    const f = actx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filterFreq;
    o.connect(f);
    f.connect(g);
  } else {
    o.connect(g);
  }
  g.connect(audioMaster);
  o.start();
  return { o, g };
}

function audioMakeLoops() {
  audioLoops.charge = aLoopOsc("sawtooth", 80, 500);
  audioLoops.wind = aLoopNoise("bandpass", 0.7);
  audioLoops.shimA = aLoopOsc("sine", 392, 0);
  audioLoops.shimB = aLoopOsc("sine", 396.5, 0);
  audioLoops.vortexN = aLoopNoise("bandpass", 3);
  audioLoops.vortexO = aLoopOsc("sawtooth", 60, 260);
}

function aSet(param, v) {
  param.setTargetAtTime(v, actx.currentTime, 0.06);
}

function updateAudio(dt) {
  if (!actx || actx.state !== "running") return;
  const on = audioCfg.on;
  const L = audioLoops;

  // шаги: на каждой смене полупериода фазы бега
  const idx = Math.floor(player.runPhase / Math.PI);
  if (audioStepIdx !== null && idx !== audioStepIdx) {
    if (
      player.onGround &&
      Math.abs(player.vx) > 60 &&
      (keys.left || keys.right)
    ) {
      sfx.step(surfaceAtFeet().kind, keys.sprint);
    }
  }
  audioStepIdx = idx;

  // заряд прыжка: растущий гул
  const ch =
    on && audioCfg.jump && keys.jump && player.onGround ? jumpCharge : 0;
  aSet(L.charge.g.gain, ch * 0.09);
  aSet(L.charge.o.frequency, 70 + ch * 300);

  // ветер: парение под куполом + свист при быстром падении
  const air = on && audioCfg.wings && !player.onGround;
  const fall = Math.max(0, player.vy);
  const wind = parachuting
    ? 0.07 + Math.min(0.06, fall * 0.00006)
    : Math.max(0, Math.min(1, (fall - 450) / 900)) * 0.16;
  aSet(L.wind.g.gain, air ? wind : 0);
  aSet(
    L.wind.f.frequency,
    320 + Math.min(1400, fall * (parachuting ? 0.9 : 1.6)),
  );
  // парение: тихое мерцающее биение двух тонов
  const hover = air && parachuting ? 1 : 0;
  aSet(L.shimA.g.gain, hover * 0.018);
  aSet(L.shimB.g.gain, hover * 0.018);

  // вихрь (ПКМ с «сгустком» / Shift): нарастающий свист и гул
  let vb = 0;
  if (on && audioCfg.weapon) {
    vb =
      currentWeapon === "spear"
        ? sprintVortexBlend
        : Math.max(vortexBlend, sprintVortexBlend);
  }
  aSet(L.vortexN.g.gain, vb * 0.2);
  aSet(L.vortexN.f.frequency, 350 + vb * 1500);
  aSet(L.vortexO.g.gain, vb * 0.07);
  aSet(L.vortexO.o.frequency, 50 + vb * 120);
}
