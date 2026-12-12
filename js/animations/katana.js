// Оружие «Катана» (ближний бой). Часть роя выстраивается в ножны на поясе
// героя (рукоять впереди, устье у бедра, цуба из поперечной цепочки частиц).
//  • ЛКМ — шквал: «остриё»-частицы сотни раз в секунду рисуют разрезы воздуха
//    в секторе ±60° вокруг прицела (вверх и вниз), каждый разрез виден в мире
//    короткой светящейся дугой, а невидимый клинок рубит всё на пути.
//  • ПКМ — прицел линии реза: от героя к курсору; длина = расстояние до
//    курсора, но не короче katana.cut.minM. Отпустил — клинок пролетает
//    линию целиком и рубит всё на ней (деревья, столбы, скамейки, дронов…).
// Здесь: состояние, выбор частиц и геометрия разрезов. Обновление — katanaUpdate.js.

let katForm = 0; // 0..1 сборка ножен
let katN = -1; // сколько было частиц при выборе набора
let katFace = 1; // сглаженное направление взгляда (-1..1)
let katRamp = 0;
let katBlend = 0; // вес шквала
let katAimW = 0; // вес линии прицела
let katCut = null; // идущий рез ПКМ
const katSet = [];
const katTips = [];
const katSlashes = [];
const katGeo = { hx: 0, hy: 0, tx: 0, ty: 0, ux: 1, uy: 0 };
const katDir = { x: 1, y: 0 };
let katFlip = 1; // чередование направления взмахов

function katanaClear() {
  for (let i = 0; i < katSet.length; i++) {
    katSet[i].katOn = false;
    katSet[i].katW = 0;
  }
  katSet.length = 0;
  katTips.length = 0;
  katForm = 0;
  katCut = null;
  katRamp = katBlend = katAimW = 0;
}

function katanaSelect() {
  const K = SETTINGS.katana;
  const S = K.sheath;
  const fol = [];
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.mode === "follow" && !(p.atkPhase >= 0) && !(p.spearLife > 0) && !p.spearOn) fol.push(p);
  }
  const cnt = Math.min(fol.length, K.count);
  for (let k = 0; k < cnt; k++) {
    const j = k + Math.floor(Math.random() * (fol.length - k));
    const t = fol[k];
    fol[k] = fol[j];
    fol[j] = t;
  }
  const guards = Math.min(S.guardN, Math.floor(cnt / 3));
  const tips = Math.max(0, Math.min(K.tips, cnt - guards - 4));
  katSet.length = 0;
  katTips.length = 0;
  for (let k = 0; k < cnt; k++) {
    const p = fol[k];
    p.katOn = true;
    p.katW = 0;
    p.katTip = k < tips;
    p.katTipIdx = k;
    p.katS = 0.04 + 0.96 * Math.random();
    p.katSide = (Math.random() * 2 - 1) * 1.4;
    if (k >= cnt - guards) {
      const g = k - (cnt - guards);
      p.katS = S.guardAt;
      p.katSide = guards > 1 ? ((g / (guards - 1)) * 2 - 1) * S.guardW : 0;
    }
    if (p.katTip) {
      katTips.push({
        freq: K.barrage.freqMin + Math.random() * (K.barrage.freqMax - K.barrage.freqMin),
        ph: Math.random(),
        u: 0,
        sl: null,
        prevSe: 1,
        x: 0,
        y: 0,
        w: 0,
      });
    }
    katSet.push(p);
  }
  katN = particles.length;
}

// квадратичная кривая разреза
function katanaBez(sl, t) {
  if (sl.pts) return katanaPathPt(sl, t);
  const u = 1 - t;
  return [
    u * u * sl.x0 + 2 * u * t * sl.cx + t * t * sl.x1,
    u * u * sl.y0 + 2 * u * t * sl.cy + t * t * sl.y1,
  ];
}

// кусок кривой от a до b: невидимый клинок рубит предметы на этом участке
function katanaHitCurve(sl, a, b, frac) {
  let prev = katanaBez(sl, a);
  let hits = 0;
  const n = Math.max(3, Math.min(60, Math.ceil(((b - a) * (sl.tot || sl.len || 120)) / 30)));
  for (let i = 1; i <= n; i++) {
    const q = katanaBez(sl, a + ((b - a) * i) / n);
    hits += katanaHitSeg(prev[0], prev[1], q[0], q[1], frac);
    prev = q;
  }
  return hits;
}

// новый разрез в секторе вокруг прицела
function katanaNewSlash(bodyX, bodyY) {
  const B = SETTINGS.katana.barrage;
  const S = SETTINGS.katana.slash;
  const th = Math.atan2(katDir.y, katDir.x) + (Math.random() * 2 - 1) * B.fan;
  const rc = B.reach * (0.55 + 0.45 * Math.random());
  const cx = bodyX + Math.cos(th) * rc;
  const cy = bodyY + Math.sin(th) * rc;
  // взмах по касательной к кругу вокруг героя, под диагональным наклоном
  // (как настоящие косые рубящие), направление чередуется вперёд/назад
  katFlip = -katFlip;
  const tilt = (0.3 + Math.random() * 0.7) * (Math.random() < 0.5 ? -1 : 1);
  const ang = th + Math.PI / 2 + tilt + (katFlip > 0 ? 0 : Math.PI);
  const L = B.reach * (0.85 + 0.5 * Math.random());
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  // дуга всегда выгнута от героя: полумесяц, а не петля
  let nxk = -uy;
  let nyk = ux;
  if (nxk * (cx - bodyX) + nyk * (cy - bodyY) < 0) {
    nxk = -nxk;
    nyk = -nyk;
  }
  const bend = L * (0.28 + Math.random() * 0.22);
  const sl = {
    x0: cx - (ux * L) / 2,
    y0: cy - (uy * L) / 2,
    x1: cx + (ux * L) / 2,
    y1: cy + (uy * L) / 2,
    cx: cx + nxk * bend,
    cy: cy + nyk * bend,
    age: 0,
    dur: 0.05,
    life: S.life,
    len: L,
    big: false,
  };
  if (katSlashes.length < S.max) katSlashes.push(sl);
  sfx.katanaSlash();
  return sl;
}

// точка на ломаной по доле длины t (0..1)
function katanaPathPt(sl, t) {
  const c = sl.cum;
  const d = Math.max(0, Math.min(1, t)) * sl.tot;
  let i = 1;
  while (i < c.length - 1 && c[i] < d) i++;
  const seg = c[i] - c[i - 1] || 1;
  const k = (d - c[i - 1]) / seg;
  const a = sl.pts[i - 1];
  const b = sl.pts[i];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

// траектория реза ПКМ: клинок идёт почти прямо вперёд, но сперва чуть вверх
// (верхняя линия), на конце — узкая шпилька-дуга и возврат обратно по нижней
// линии. Общая для прицела и самого реза.
//   ----------------\
//   ----------------/
function katanaCutPath(ax, ay, nx, ny, dist) {
  const C = SETTINGS.katana.cut;
  const len = Math.max(C.minM * CITY_PX_PER_M, dist);
  // «вверх» — перпендикуляр к линии, смотрящий в небо (при отвесе — по взгляду)
  let px = ny;
  let py = -nx;
  if (py > 0.05 || (Math.abs(py) <= 0.05 && px * player.facing < 0)) {
    px = -px;
    py = -py;
  }
  const w = Math.max(C.loopMin, Math.min(C.loopMax, len * C.loopW));
  const x0 = ax + nx * C.startOff;
  const y0 = ay + ny * C.startOff;
  const at = (u, v) => [x0 + nx * u + px * v, y0 + ny * u + py * v];
  const ease = (z) => {
    z = Math.max(0, Math.min(1, z));
    return z * z * (3 - 2 * z);
  };
  // линия над осью на расстоянии u: взлёт вверх, дальше параллельно, а в
  // последней части сходится к острию (острый угол, без полукруга)
  const tipL = Math.max(8, len * C.tip);
  const vAt = (u) => {
    const r = w * ease(u / (len * C.rise));
    return r * (1 - Math.max(0, (u - (len - tipL)) / tipL));
  };
  const us = [];
  for (let i = 0; i <= 16; i++) us.push((len * i) / 16);
  us.push(len - tipL);
  us.sort((p, q) => p - q);
  const pts = [];
  for (let i = 0; i < us.length; i++) pts.push(at(us[i], vAt(us[i])));
  const outEnd = pts.length - 1; // острие: конец хода вперёд
  for (let i = us.length - 2; i >= 0; i--) pts.push(at(us[i], -vAt(us[i])));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const a = at(0, 0);
  const b = at(len, 0);
  return {
    pts,
    cum,
    tot: cum[cum.length - 1],
    outFrac: cum[outEnd] / cum[cum.length - 1],
    chord: [a[0], a[1], b[0], b[1]],
    x0: a[0],
    y0: a[1],
    x1: b[0],
    y1: b[1],
    len,
    w,
  };
}
