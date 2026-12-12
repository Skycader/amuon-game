// Анимация: удар ПКМ — часть роя получает импульс по направлению прицела.

function attackParamsForDrag(dist) {
  const span = SETTINGS.attackMaxDragDistance - SETTINGS.attackMinDragDistance;
  const t =
    span > 0
      ? Math.max(
          0,
          Math.min(1, (dist - SETTINGS.attackMinDragDistance) / span),
        )
      : 1;
  // ЛКМ (уплотнение) при ударе: конус сужается -> поток плотнее в 3-5 раз
  const dense = 1 + (SETTINGS.vortex.denseSpreadDiv - 1) * denseBlend;
  return {
    impulseMult:
      SETTINGS.attackMinImpulseMult +
      (SETTINGS.attackMaxImpulseMult - SETTINGS.attackMinImpulseMult) * t,
    spreadAngle:
      (SETTINGS.attackSpreadAngleWide +
        (SETTINGS.attackSpreadAngleNarrow - SETTINGS.attackSpreadAngleWide) *
          t) /
      dense,
  };
}

const attackIndexPool = [];
function triggerAttack(nx, ny, dist) {
  if (currentWeapon === "katana") {
    fireKatanaCut(nx, ny, dist);
    return;
  }
  if (currentWeapon === "spear") {
    fireSpear(nx, ny, dist);
    sfx.spear(spearThrowParams(dist).straight);
    return;
  }
  // бьют только частицы, следующие за героем
  const followers = [];
  for (let i = 0; i < particles.length; i++) {
    if (particles[i].mode === "follow") followers.push(i);
  }
  const n = followers.length;
  // чем сильнее раскручен вихрь, тем больше частиц вылетает
  const baseFrac =
    SETTINGS.forceHit +
    (SETTINGS.vortex.launchFracMax - SETTINGS.forceHit) * vortexBlend;
  const frac =
    baseFrac + (SETTINGS.vortex.denseLaunchFrac - baseFrac) * denseBlend;
  const hitCount = Math.min(n, Math.round(n * frac));
  if (hitCount <= 0) return;

  sfx.blob(dist, frac);
  const { impulseMult, spreadAngle } = attackParamsForDrag(dist);
  if (attackIndexPool.length !== n) {
    attackIndexPool.length = n;
    for (let i = 0; i < n; i++) attackIndexPool[i] = i;
  }
  for (let i = 0; i < hitCount; i++) {
    const j = i + Math.floor(Math.random() * (n - i));
    const tmp = attackIndexPool[i];
    attackIndexPool[i] = attackIndexPool[j];
    attackIndexPool[j] = tmp;
  }

  for (let i = 0; i < hitCount; i++) {
    const p = particles[followers[attackIndexPool[i]]];
    const spread = (Math.random() - 0.5) * spreadAngle;
    const cosA = Math.cos(spread),
      sinA = Math.sin(spread);
    const rx = nx * cosA - ny * sinA;
    const ry = nx * sinA + ny * cosA;
    const mag =
      SETTINGS.attackImpulseStrength *
      impulseMult *
      SETTINGS.attackDistanceMultiplier *
      (0.7 + Math.random() * 0.6);
    p.vx += rx * mag;
    p.vy += ry * mag;
    attackInertiaStart(p);
  }
}
