function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// smootherstep: мягкий старт/финиш для u в 0..1
function smootherstep(u) {
  return u * u * u * (u * (u * 6 - 15) + 10);
}
