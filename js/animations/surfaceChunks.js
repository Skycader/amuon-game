// Анимация: осколки асфальта / крыши при сильном прыжке и приземлении.
const ASPHALT_COLORS = [
  "#1a2226",
  "#242c30",
  "#30383c",
  "#151b1e",
  "#2a3236",
  "#3a4448",
  "#1c4a56",
];
const ROOF_COLORS = [
  "#0d2228",
  "#1a3a44",
  "#1c4a56",
  "#102830",
  "#245a63",
  "#0b1c22",
  "#2ee6d6",
];

function spawnSurfaceChunks(surfaceKind, hx, hy, strength, nx, ny, mode) {
  const cfg = SETTINGS.surfaceBreak;
  const t = Math.max(0, Math.min(1, strength));
  const count =
    mode === "takeoff"
      ? cfg.takeoffMin + Math.round((cfg.takeoffMax - cfg.takeoffMin) * t)
      : cfg.landMin + Math.round((cfg.landMax - cfg.landMin) * t);
  const isRoof =
    surfaceKind === "roof" ||
    surfaceKind === "terrace" ||
    surfaceKind === "balcony" ||
    surfaceKind === "bench";
  const palette = isRoof ? ROOF_COLORS : ASPHALT_COLORS;
  const dirX = nx || 0;
  const dirY = ny || -1;
  const burst = mode === "takeoff" ? 1.15 : 1;

  for (let i = 0; i < count; i++) {
    const spread = (Math.random() - 0.5) * 1.8;
    const cosA = Math.cos(spread);
    const sinA = Math.sin(spread);
    const rx = dirX * cosA - dirY * sinA;
    const ry = dirX * sinA + dirY * cosA;
    const size = 0.9 + Math.random() * (1.4 + t * 1.2);
    const mag =
      (40 + t * 90 + Math.random() * 55) * burst * (mode === "land" ? 0.85 : 1);
    debris.push({
      x: hx + (Math.random() - 0.5) * (12 + t * 16),
      y: hy - 1 - Math.random() * 3,
      vx: rx * mag + (Math.random() - 0.5) * 45,
      vy: ry * mag * 0.45 - 35 - Math.random() * (50 + t * 70),
      size,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * (8 + t * 12),
      color: palette[(Math.random() * palette.length) | 0],
      edge: isRoof ? "#2ee6d6" : "#5a6568",
      grounded: false,
      kind: "chunk",
      surface: isRoof ? "roof" : "asphalt",
      life: cfg.life * (0.85 + Math.random() * 0.3),
      maxLife: cfg.life,
    });
  }
  trimDebris();
}
