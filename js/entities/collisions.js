// вертикаль + коллизии с платформами
function resolvePlayerCollisions(dt) {
  const ch = SETTINGS.character;
  const prevY = player.y;
  const airborneBefore = !player.onGround;
  let landedImpact = 0;
  player.y += player.vy * dt;
  player.onGround = false;

  const surfaces = walkSurfaces();
  for (const s of surfaces) {
    // во время dropThrough игнорируем крыши (и баки)
    if (dropThrough > 0 && s.kind !== "ground") continue;

    // рельеф леса: на склоне поверхность передвигается вверх/вниз вместе с героем
    const tr = !!s.terrain;
    const wasAbove = prevY + player.h <= s.y + (tr ? 90 : 2);
    const nowOverlaps =
      player.x + player.w > s.x + 4 &&
      player.x < s.x + s.w - 4 &&
      player.y + player.h >= s.y - (tr && !airborneBefore ? 40 : 0) &&
      player.y + player.h <= s.y + Math.max(tr ? 120 : 18, Math.abs(player.vy) * dt + 10) &&
      player.vy >= 0;

    if (wasAbove && nowOverlaps) {
      const impact = player.vy;

      // S удерживается в падении: амортизации нет, поверхность — гладь воды
      if (keys.down && s.kind === "ground" && diveIntoWater(s.y, impact)) {
        player.y = s.y - player.h + 2;
        return;
      }

      // быстрое падение на бак — разбиваем в хлам, игрок пролетает дальше
      if (s.prop) {
        if (impact >= SETTINGS.props.bin.stompSpeed) {
          stompBin(s.prop, impact);
          player.vy *= SETTINGS.props.bin.stompKeep;
          continue;
        }
      }
      landedImpact = Math.max(landedImpact, impact);

      if (impact >= SETTINGS.surfaceBreak.landSpeedMin) {
        const footX = player.x + player.w * 0.5;
        const t = Math.min(
          1,
          (impact - SETTINGS.surfaceBreak.landSpeedMin) / (ch.jumpMax * 0.85),
        );
        spawnSurfaceChunks(s.kind, footX, s.y, 0.35 + t * 0.65, 0, -1, "land");
        player.landFlash = Math.max(player.landFlash, 0.25 + t * 0.25);
      }

      player.y = s.y - player.h;
      player.vy = 0;
      player.onGround = true;
    }
  }

  // если упали сквозь мир
  const gyHere = groundYAt(player.x + player.w * 0.5);
  if (player.y > gyHere + 200) {
    player.y = gyHere - player.h;
    player.vy = 0;
    player.onGround = true;
  }

  // приземление — разлёт при сильном ударе, потом спираль в сферу
  if (player.onGround && (airborneBefore || wasAirborne)) {
    sfx.land(landedImpact);
    beginLandBurst(landedImpact);
    wasAirborne = false;
  }
}
