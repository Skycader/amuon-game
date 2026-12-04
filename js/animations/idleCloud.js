// Анимация: обычное облако вокруг героя (cling / escort / orbit),
// сжатие при заряде прыжка.

function idleCloudTarget(p, a, sw, out) {
  const formX = sw.leadX + Math.cos(a) * sw.r * p.radiusFrac + p.jitterX;
  const formY = sw.leadY + Math.sin(a) * sw.r * p.radiusFrac + p.jitterY;

  let cloudX, cloudY, cloudStiff;
  if (p.role === "cling") {
    cloudX = formX;
    cloudY = formY;
    cloudStiff = SETTINGS.stiffness * 3.2;
  } else if (p.role === "escort") {
    cloudX = formX;
    cloudY = formY;
    cloudStiff = SETTINGS.stiffness * 2.0;
  } else {
    const chaseX = sw.leadX + p.scatterX;
    const chaseY = sw.leadY + p.scatterY;
    cloudX = chaseX + (formX - chaseX) * cohesion;
    cloudY = chaseY + (formY - chaseY) * cohesion;
    cloudStiff = SETTINGS.stiffness * (sw.charging ? 2.4 : 0.75);
  }
  if (sw.charging) cloudStiff *= 1.15;

  out.x = cloudX;
  out.y = cloudY;
  out.stiff = cloudStiff;
}
