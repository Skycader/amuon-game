// Анимация: спринт — рой втягивается в силуэт тела (голова + торс + ноги).

// точка частицы внутри силуэта героя
function bodySilhouettePoint(p, out) {
  const rank = p.angle / GOLDEN_ANGLE;
  const u = (((rank * 0.61803398875) % 1) + 1) % 1;
  const v = (((rank * 0.38196601125) % 1) + 1) % 1;
  const cx = player.x + player.w * 0.5;
  if (u < 0.22) {
    // голова
    const ang = v * Math.PI * 2;
    const rr = Math.sqrt(u / 0.22) * 6;
    out.x = cx + Math.cos(ang) * rr * 0.85;
    out.y = player.y + 8 + Math.sin(ang) * rr * 0.75;
  } else if (u < 0.62) {
    // торс
    out.x = cx - 6 + v * 12;
    out.y = player.y + 12 + ((u - 0.22) / 0.4) * (player.h * 0.42);
  } else {
    // ноги — равномерно, без 80%
    const left = v < 0.5;
    out.x = cx + (left ? -4 : 4) + (v - 0.5) * 3;
    out.y = player.y + player.h * 0.55 + ((u - 0.62) / 0.38) * (player.h * 0.42);
  }
}

const _bodyPt = { x: 0, y: 0 };

// смешивает облачную цель (out) с телом по dBlend
function densifyBlendTarget(p, dBlend, cloudStiff, out) {
  bodySilhouettePoint(p, _bodyPt);
  const s = dBlend * dBlend * (3 - 2 * dBlend);
  out.x = out.x + (_bodyPt.x - out.x) * s;
  out.y = out.y + (_bodyPt.y - out.y) * s;
  out.stiff = cloudStiff + (SETTINGS.stiffness * 7 - cloudStiff) * s;
}

// дополнительная подтяжка позиции при сильном уплотнении
function densifyPull(p, dt, dBlend, tx, ty) {
  const sk = Math.min(1, 8 * dBlend * dt);
  p.x += (tx - p.x) * sk;
  p.y += (ty - p.y) * sk;
}
