// ---- звук: полностью синтезируется через WebAudio, без аудиофайлов ----
// audioCore.js — настройки, запуск контекста, примитивы (тон, шум).
// sfx.js — одноразовые эффекты, loops.js — непрерывные (заряд, ветер, вихрь).

const AUDIO_KEY = "amion.audio";
const audioCfg = {
  on: true, // общий тумблер
  volume: 0.7, // 0..1
  steps: true, // шаги
  jump: true, // прыжки, заряд, приземления
  weapon: true, // пуск сгустка/копья, вихрь, шквал
  wings: true, // взмахи, парение, ветер падения
  impact: true, // удары и разрушения
  speedFx: true, // эффекты скорости: ветер, грунт из-под ног
  realFlight: false, // реалистичный полёт: без парения, держат только взмахи
};
try {
  const saved = JSON.parse(localStorage.getItem(AUDIO_KEY) || "null");
  if (saved) {
    for (const k in audioCfg) {
      if (typeof saved[k] === typeof audioCfg[k]) audioCfg[k] = saved[k];
    }
    audioCfg.volume = Math.max(0, Math.min(1, audioCfg.volume));
  }
} catch (e) {}

const AUDIO_MAX_VOICES = 36;
let actx = null;
let audioMaster = null;
let audioNoise = null;
let audioVoices = 0;
const audioLast = {};

function audioApplyMaster() {
  if (!actx) return;
  const v = audioCfg.on ? audioCfg.volume * audioCfg.volume : 0;
  audioMaster.gain.setTargetAtTime(v, actx.currentTime, 0.03);
}

function audioSave() {
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(audioCfg));
  } catch (e) {}
  audioApplyMaster();
}

// браузер разрешает звук только после жеста пользователя
function audioUnlock() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
    const comp = actx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 6;
    audioMaster = actx.createGain();
    audioMaster.gain.value = 0;
    audioMaster.connect(comp);
    comp.connect(actx.destination);
    const len = actx.sampleRate * 2;
    audioNoise = actx.createBuffer(1, len, actx.sampleRate);
    const d = audioNoise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    audioMakeLoops();
    audioApplyMaster();
  }
  if (actx.state === "suspended") actx.resume();
}
["keydown", "mousedown", "pointerdown", "touchstart"].forEach((t) =>
  window.addEventListener(t, audioUnlock, { capture: true, passive: true }),
);

function aOut(pan) {
  if (!pan || !actx.createStereoPanner) return audioMaster;
  const p = actx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(audioMaster);
  return p;
}

function aEnv(g, t, vol, att, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t + (att || 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

// тон: type, f0 -> f1 за dur, vol, att, at (задержка), pan
function aTone(o) {
  const t = actx.currentTime + (o.at || 0);
  const osc = actx.createOscillator();
  osc.type = o.type || "sine";
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1 && o.f1 !== o.f0) {
    osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
  }
  const g = actx.createGain();
  aEnv(g, t, o.vol, o.att, o.dur);
  osc.connect(g);
  const out = aOut(o.pan);
  g.connect(out);
  osc.start(t);
  osc.stop(t + o.dur + 0.05);
  audioVoices++;
  osc.onended = () => {
    audioVoices--;
    g.disconnect();
    if (out !== audioMaster) out.disconnect();
  };
}

// шум через фильтр: filter bandpass|lowpass|highpass, f0 -> f1, q
function aNoise(o) {
  const t = actx.currentTime + (o.at || 0);
  const src = actx.createBufferSource();
  src.buffer = audioNoise;
  const f = actx.createBiquadFilter();
  f.type = o.filter || "bandpass";
  f.Q.value = o.q || 0.8;
  f.frequency.setValueAtTime(o.f0, t);
  if (o.f1 && o.f1 !== o.f0) {
    f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
  }
  const g = actx.createGain();
  aEnv(g, t, o.vol, o.att, o.dur);
  src.connect(f);
  f.connect(g);
  const out = aOut(o.pan);
  g.connect(out);
  src.start(t, Math.random() * (audioNoise.duration - o.dur - 0.1));
  src.stop(t + o.dur + 0.05);
  audioVoices++;
  src.onended = () => {
    audioVoices--;
    g.disconnect();
    if (out !== audioMaster) out.disconnect();
  };
}

function aRand(a, b) {
  return a + Math.random() * (b - a);
}

// можно ли играть эффект: категория включена, не чаще gap сек
function aOk(cat, name, gap) {
  if (!actx || !audioCfg.on || !audioCfg[cat]) return false;
  if (actx.state !== "running" || audioVoices >= AUDIO_MAX_VOICES) return false;
  if (gap) {
    const t = actx.currentTime;
    if (t - (audioLast[name] || -9) < gap) return false;
    audioLast[name] = t;
  }
  return true;
}

// положение источника относительно героя: панорама и затухание
function aSpace(x) {
  if (x === undefined) return { pan: 0, g: 1 };
  const d = x - (player.x + player.w / 2);
  const g = Math.max(0, 1 - Math.abs(d) / 2400);
  return { pan: Math.max(-1, Math.min(1, d / 900)) * 0.8, g: g * g };
}
