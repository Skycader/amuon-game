// ---- эффекты скорости (>80 км/ч): грунт вылетает из-под ног + ветер ----
const speedFx = { k: 0, wind: 0, acc: 0, bigAcc: 0, slideAcc: 0, lines: [] };

const BIG_ASPHALT = ["#2a3236", "#30383c", "#3a4448", "#1f282c", "#454f53"];
const BIG_SOIL = ["#4a3524", "#5a432d", "#3b2a1c", "#6a5038", "#33401f"];

// крупный кусок асфальта (город) или почвы (парк), выбитый из-под ног
function spawnBigChunk(park, x, y, dir, k) {
  const S = SETTINGS.speedFx;
  const pal = park ? BIG_SOIL : BIG_ASPHALT;
  const size = S.bigSize[0] + Math.random() * (S.bigSize[1] - S.bigSize[0]);
  const m = 180 + Math.random() * 380 * (0.5 + 0.5 * k);
  debris.push({
    x: x + (Math.random() - 0.5) * 8,
    y: y - 2,
    vx: -dir * m * 0.7 + player.vx * 0.35 + (Math.random() - 0.5) * 60,
    vy: -(220 + Math.random() * 420),
    size,
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 22,
    color: pal[(Math.random() * pal.length) | 0],
    edge: park ? "#6b5238" : "#5a6568",
    grounded: false,
    kind: "chunk",
    surface: park ? "soil" : "asphalt",
    life: SETTINGS.surfaceBreak.life * (0.85 + Math.random() * 0.3),
    maxLife: SETTINGS.surfaceBreak.life,
  });
  trimDebris();
}

function playerKmh() {
  return Math.hypot(player.vx, player.vy) * CITY_M_PER_PX * 3.6;
}

// стоит ли герой в парке (грунт и дым) или в городе (асфальт и искры)
function onParkGround(x) {
  if (x < 0 || x > WORLD_W) return true; // лес: грунт, не асфальт
  for (let i = 0; i < greens.length; i++) {
    const g = greens[i];
    if (g.kind === "park" && x >= g.x && x <= g.x + g.w) return true;
  }
  return false;
}

// искры об асфальт или дым об грунт при скольжении после отпускания Shift
function slideFx(dt, S, kmh) {
  // искры / пыль идут и при обычном беге (в том числе со Shift), и при скольжении
  const sliding =
    audioCfg.speedFx &&
    player.onGround &&
    !pond.on &&
    Math.abs(player.vx) > 40 &&
    kmh > S.slideFromKmh;
  if (!sliding) {
    speedFx.slideAcc = 0;
    return;
  }
  const k = Math.min(1, (kmh - S.slideFromKmh) / (S.fullKmh - S.slideFromKmh));
  speedFx.slideAcc += dt * S.slideRate * (0.25 + 0.75 * k);
  const feet = feetPos();
  const dir = Math.sign(player.vx) || 1;
  const park = onParkGround(feet.x);
  const surfY = surfaceAtFeet().y;
  while (speedFx.slideAcc >= 1) {
    speedFx.slideAcc -= 1;
    if (park) {
      // дым: серо-бурые клубы, поднимаются и растворяются
      // пыль: взлетает, расползается, потом медленно оседает на грунт (10+ сек)
      if (Math.random() < 0.4) {
        const life = S.dustLife[0] + Math.random() * (S.dustLife[1] - S.dustLife[0]);
        const r = 4 + Math.random() * 5;
        junk.push({
          kind: "smoke",
          x: feet.x - dir * 8 + (Math.random() - 0.5) * 12,
          y: surfY - 3,
          vx: -dir * (30 + Math.random() * 110) * k + player.vx * 0.15,
          vy: -(30 + Math.random() * 80),
          rot: 0,
          spin: 0,
          r,
          rMax: r + 6 + Math.random() * 7,
          rb: r,
          floor: surfY - 1,
          color: Math.random() < 0.5 ? "#7a6a58" : "#9a8c7a",
          life,
          fade: 4,
          grounded: false,
          culled: false,
        });
      }
    } else if (kmh >= S.sparkFromKmh) {
      // искры: яркие, быстрые, летят назад от ног (только на 60+ км/ч)
      const life = 0.3 + Math.random() * 0.5;
      junk.push({
        kind: "streak",
        x: feet.x - dir * 6,
        y: surfY - 1 - Math.random() * 2,
        vx: -dir * (150 + Math.random() * 480) * (0.4 + k) + (Math.random() - 0.5) * 80,
        vy: -(80 + Math.random() * 300),
        rot: 0,
        spin: 0,
        r: 2.2 + Math.random() * 2,
        rb: 1,
        color: Math.random() < 0.5 ? "#ffb347" : "#fff3c4",
        life,
        fade: life,
        grounded: false,
        culled: false,
      });
    }
  }
  trimJunk();
}

function updateSpeedFx(dt) {
  const S = SETTINGS.speedFx;
  const kmh = playerKmh();
  slideFx(dt, S, kmh);
  // ветер: плавное нарастание с windFromKmh
  const wantWind = audioCfg.speedFx
    ? Math.max(0, Math.min(1, (kmh - S.windFromKmh) / (S.windFullKmh - S.windFromKmh)))
    : 0;
  speedFx.wind += (wantWind - speedFx.wind) * (1 - Math.exp(-S.windBlend * dt));
  const want = audioCfg.speedFx
    ? Math.max(0, Math.min(1, (kmh - S.fromKmh) / (S.fullKmh - S.fromKmh)))
    : 0;
  speedFx.k += (want - speedFx.k) * (1 - Math.exp(-6 * dt));
  if (speedFx.wind < 0.01) {
    speedFx.lines.length = 0;
  }

  // грунт или асфальт выдёргивается из-под ног (только на земле, не в воде)
  if (speedFx.k >= 0.01 && player.onGround && !pond.on && Math.abs(player.vx) > 50) {
    speedFx.acc += dt * S.chunkRate * speedFx.k;
    const surf = surfaceAtFeet();
    const feet = feetPos();
    const dir = Math.sign(player.vx) || 1;
    while (speedFx.acc >= 1) {
      speedFx.acc -= 1;
      spawnSurfaceChunks(surf.kind, feet.x - dir * 6, surf.y, 0.5 + 0.5 * speedFx.k, -dir * 0.8, -1, "takeoff");
    }
    // крупные куски асфальта / почвы (с 80 км/ч), вылетают назад и вверх
    speedFx.bigAcc += dt * S.bigRate * speedFx.k;
    while (speedFx.bigAcc >= 1) {
      speedFx.bigAcc -= 1;
      spawnBigChunk(onParkGround(feet.x), feet.x - dir * 8, surf.y, dir, speedFx.k);
    }
  }

  // линии ветра (экранное пространство): летят против движения
  const L = speedFx.lines;
  const vx = player.vx;
  const vy = player.vy;
  const sp = Math.hypot(vx, vy) || 1;
  const want_n = Math.round(S.lines * speedFx.wind);
  while (L.length < want_n) {
    L.push({ x: Math.random() * VW, y: Math.random() * VH, len: 0.5 + Math.random(), a: 0.3 + Math.random() * 0.5, v: 0.7 + Math.random() * 0.8 });
  }
  if (L.length > want_n) L.length = want_n;
  const dx = -vx / sp;
  const dy = -vy / sp;
  const mv = (900 + sp * 0.8) * dt;
  for (const l of L) {
    l.x += dx * mv * l.v;
    l.y += dy * mv * l.v;
    if (l.x < -200) l.x += VW + 400;
    else if (l.x > VW + 200) l.x -= VW + 400;
    if (l.y < -200) l.y += VH + 400;
    else if (l.y > VH + 200) l.y -= VH + 400;
  }
}
