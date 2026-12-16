// ---- точка входа: инициализация и игровой цикл ----
spawnParticles(SETTINGS.particleCount);

let lastTime = performance.now();

function frame(now) {
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  dt = Math.min(dt, 0.05);

  syncBuildingTops();
  updatePlayer(dt);
  updatePond(dt);
  updateSpeedFx(dt);
  updateSwarm(dt);
  updateProps(dt);
  updateRoofGear(dt);
  updateParks(dt);
  updateDrones(dt);
  updateDebris(dt);
  updateCamera(dt);
  render();
  updateHud(dt);
  updateAudio(dt);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
