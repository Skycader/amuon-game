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
  audioLoops.charge = {
    n: aLoopNoise("lowpass", 0.6),
    o: aLoopOsc("sine", 36, 0),
  };
  audioLoops.wind = aLoopNoise("bandpass", 0.7);
  audioLoops.vortex = aMakeVortex();
}

// Вихрь: тёмный турбулентный поток. Только шум через фильтры + глубокий
// рокот. Никаких поющих тонов и быстрого вибрато — именно они звучали
// мультяшно. Едва заметные медленные «вздыхи» громкости дают ощущение вращения.
function aMakeVortex() {
  const out = actx.createGain();
  out.gain.value = 0;
  out.connect(audioMaster);

  // корпус потока: глухой шум низких-средних
  const src = actx.createBufferSource();
  src.buffer = audioNoise;
  src.loop = true;
  const lp = actx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.value = 0.5;
  lp.frequency.value = 300;
  const swell = actx.createGain();
  swell.gain.value = 0.8;
  src.connect(lp);
  lp.connect(swell);
  swell.connect(out);
  src.start(0, Math.random());

  // второй слой: тугой «вой» средних, тоже шум
  const src2 = actx.createBufferSource();
  src2.buffer = audioNoise;
  src2.loop = true;
  const bp = actx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 0.6;
  bp.frequency.value = 380;
  const midG = actx.createGain();
  midG.gain.value = 0;
  src2.connect(bp);
  bp.connect(midG);
  midG.connect(out);
  src2.start(0, Math.random());

  // очень медленный «вдох-выдох» громкости (доли герца)
  const lfoA = actx.createOscillator();
  lfoA.type = "sine";
  lfoA.frequency.value = 0.5;
  const depthA = actx.createGain();
  depthA.gain.value = 0;
  lfoA.connect(depthA);
  depthA.connect(swell.gain);
  lfoA.start();

  // рокот снизу
  const sub = actx.createOscillator();
  sub.type = "sine";
  sub.frequency.value = 40;
  const subG = actx.createGain();
  subG.gain.value = 0;
  sub.connect(subG);
  subG.connect(out);
  sub.start();

  return { out, lp, bp, swell, midG, lfoA, depthA, sub, subG };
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

  // заряд прыжка: глухое нарастающее давление — шум и глубокий рокот,
  // без ползущего вверх тона (он звучит как «павер-ап» из игры)
  const ch =
    on && audioCfg.jump && keys.jump && player.onGround ? jumpCharge : 0;
  const cs = ch * ch;
  aSet(L.charge.n.g.gain, cs * 0.14);
  aSet(L.charge.n.f.frequency, 110 + ch * 260);
  aSet(L.charge.o.g.gain, cs * 0.12);
  aSet(L.charge.o.o.frequency, 34 + ch * 10);

  // ветер: парение под куполом + свист при быстром падении
  const air = on && audioCfg.wings && !player.onGround && !pond.on;
  const fall = Math.max(0, player.vy);
  const wind = parachuting
    ? 0.07 + Math.min(0.06, fall * 0.00006)
    : Math.max(0, Math.min(1, (fall - 450) / 900)) * 0.16;
  aSet(L.wind.g.gain, air ? wind : 0);
  aSet(
    L.wind.f.frequency,
    320 + Math.min(1400, fall * (parachuting ? 0.9 : 1.6)),
  );
  // вихрь (ПКМ с «сгустком» / Shift): нарастающий свист и гул
  let vb = 0;
  if (on && audioCfg.weapon) {
    vb =
      currentWeapon !== "blob"
        ? sprintVortexBlend
        : Math.max(vortexBlend, sprintVortexBlend);
  }
  const V = L.vortex;
  // вес растёт плавно: в начале почти тишина, потом — мощный тёмный поток
  const w = vb * vb * (3 - 2 * vb);
  aSet(V.out.gain, w * 0.36);
  aSet(V.lp.frequency, 180 + w * 520);
  aSet(V.bp.frequency, 260 + w * 340);
  aSet(V.midG.gain, w * w * 0.5);
  aSet(V.lfoA.frequency, 0.45 + w * 0.7);
  aSet(V.depthA.gain, w * 0.22);
  aSet(V.sub.frequency, 38 + w * 14);
  aSet(V.subG.gain, w * 0.22);
}
