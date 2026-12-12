function render() {
  ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
  drawSky();
  drawStars();
  drawSkyline();
  drawPoles();
  drawBuildings();
  drawRoofGear();
  drawGround();
  drawParks();
  drawDebris();
  drawProps();
  drawDrones();
  drawJunk();
  drawSwarm();
  drawJumpAim();
  drawPlayer();
  drawAimArrow();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
