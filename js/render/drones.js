// ---- отрисовка дронов DJI Inspire 2 и вспышек взрыва ----

function droneRotor(x, y, rx, phase) {
  // диск размытия + лопасть, «вращающаяся» (длина по косинусу фазы)
  ctx.fillStyle = "rgba(190, 215, 225, 0.16)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  const k = Math.cos(phase);
  ctx.strokeStyle = "rgba(20, 26, 30, 0.9)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - rx * k, y);
  ctx.lineTo(x + rx * k, y);
  ctx.stroke();
}

function drawDroneBody(d, s) {
  const dark = "#23282c";
  const mid = "#3a4146";
  const rod = (x1, y1, x2, y2, th, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = th * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1 * s, y1 * s);
    ctx.lineTo(x2 * s, y2 * s);
    ctx.stroke();
  };
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect((x - w / 2) * s, (y - h / 2) * s, w * s, h * s);
  };

  // задние лучи и роторы (тусклее)
  ctx.globalAlpha *= 0.6;
  for (const sg of [-1, 1]) {
    rod(sg * 0.1, -0.04, sg * 0.26, -0.15, 0.025, mid);
    rect(sg * 0.26, -0.155, 0.04, 0.05, dark);
    droneRotor(sg * 0.26 * s, -0.195 * s, 0.12 * s, d.rotor * sg + 1.3);
  }
  ctx.globalAlpha /= 0.6;

  // шасси (Inspire 2 — поднимающееся, здесь опущено)
  for (const sg of [-1, 1]) {
    rod(sg * 0.1, 0.04, sg * 0.19, 0.17, 0.02, dark);
    rod(sg * 0.17, 0.175, sg * 0.23, 0.175, 0.016, dark);
  }
  // подвес и камера X5S
  rect(0, 0.075, 0.03, 0.04, mid);
  rect(0, 0.135, 0.1, 0.08, dark);
  ctx.fillStyle = "#0b0e10";
  ctx.beginPath();
  ctx.arc(0, 0.14 * s, 0.032 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5fd4ff";
  ctx.beginPath();
  ctx.arc(0, 0.14 * s, 0.017 * s, 0, Math.PI * 2);
  ctx.fill();

  // корпус
  ctx.fillStyle = "#b9c0c4";
  ctx.beginPath();
  ctx.moveTo(-0.18 * s, 0.03 * s);
  ctx.lineTo(-0.15 * s, -0.045 * s);
  ctx.lineTo(0.15 * s, -0.045 * s);
  ctx.lineTo(0.18 * s, 0.03 * s);
  ctx.lineTo(0.12 * s, 0.055 * s);
  ctx.lineTo(-0.12 * s, 0.055 * s);
  ctx.closePath();
  ctx.fill();
  rect(0, -0.07, 0.2, 0.05, dark); // верхний купол антенн
  rect(0, 0.04, 0.26, 0.025, mid);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(-0.14 * s, -0.04 * s, 0.28 * s, 0.012 * s);

  // передние лучи, моторы, роторы
  for (const sg of [-1, 1]) {
    rod(sg * 0.14, -0.02, sg * 0.36, -0.1, 0.032, mid);
    rect(sg * 0.36, -0.105, 0.05, 0.06, dark);
    droneRotor(sg * 0.36 * s, -0.15 * s, 0.15 * s, d.rotor * sg);
  }
  // навигационные огни
  const blink = Math.sin(d.t * 7) > 0.2 ? 1 : 0.25;
  ctx.fillStyle = "rgba(255, 60, 50, " + blink + ")";
  ctx.beginPath();
  ctx.arc(-0.34 * s, -0.07 * s, 0.014 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(70, 255, 130, " + blink + ")";
  ctx.beginPath();
  ctx.arc(0.34 * s, -0.07 * s, 0.014 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawDrones() {
  const s = SETTINGS.drones.size;
  for (let i = 0; i < drones.length; i++) {
    const d = drones[i];
    if (d.dead || !d.placed) continue;
    const sx = d.x - camera.x;
    const sy = d.y - camera.y;
    if (sx < -s || sx > VW + s || sy < -s || sy > VH + s) continue;
    ctx.save();
    ctx.globalAlpha = d.born;
    ctx.translate(sx, sy);
    ctx.rotate(d.rot);
    drawDroneBody(d, s);
    ctx.restore();
  }
}

