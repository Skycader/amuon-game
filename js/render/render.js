function render() {
  ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
  drawSky();
  drawStars();
  drawMountains();
  drawSkyline();
  drawForestLand();
  drawPoles();
  drawBuildings();
  drawRoofGear();
  drawGround();
  drawParks();
  drawDebris();
  drawProps();
  drawDrones();
  drawJunk();
  drawPuddles();
  drawPondWater();
  drawSwarm();
  drawPlasma();
  drawKatana();
  drawJumpAim();
  drawPlayer();
  drawAimArrow();
  drawSpeedFx();
  drawPondFilter();
  drawPondFx();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
