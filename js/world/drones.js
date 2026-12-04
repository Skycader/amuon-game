// ---- дроны DJI Inspire 2: патрулируют город на разной высоте ----
const drones = [];

function makeDrone(rnd, homeX) {
  const D = SETTINGS.drones;
  return {
    x: homeX,
    y: 0,
    placed: false, // позиция ставится на первом кадре (высота земли известна позже)
    vx: 0,
    vy: 0,
    rot: 0,
    spin: 0,
    homeX,
    alt: D.altMin + rnd() * (D.altMax - D.altMin),
    ax: D.rangeMin + rnd() * (D.rangeMax - D.rangeMin),
    ay: 12 + rnd() * 26,
    fx: 0.22 + rnd() * 0.28,
    fy: 0.6 + rnd() * 0.5,
    ph1: rnd() * 6.28,
    ph2: rnd() * 6.28,
    t: rnd() * 20,
    rotor: rnd() * 10,
    dmg: 0,
    hitN: 0,
    hitVX: 0,
    hitVY: 0,
    dead: false,
    timer: 0,
    born: 1, // 0..1 появление после респавна
  };
}

{
  const D = SETTINGS.drones;
  const rnd = seededRandom(D.seed);
  const span = WORLD_W - 1200;
  for (let i = 0; i < D.count; i++) {
    const x = 600 + (span * (i + 0.15 + rnd() * 0.7)) / D.count;
    drones.push(makeDrone(rnd, x));
  }
}
