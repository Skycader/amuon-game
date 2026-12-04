// ---- рой: частицы и их количество ----
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
let currentRadiusScale = 1;
let diskAngleOffset = 0;
let cohesion = 1;

function rotationDirection(p) {
  if (SETTINGS.rotationMode === "circular") return 1;
  if (SETTINGS.rotationMode === "reversive") return -1;
  const layer = Math.min(
    SETTINGS.reversalLayers - 1,
    Math.floor(p.radiusFrac * SETTINGS.reversalLayers),
  );
  return layer % 2 === 0 ? 1 : -1;
}

class Particle {
  constructor(rank, total) {
    this.jitterX = (Math.random() * 2 - 1) * SETTINGS.positionJitter;
    this.jitterY = (Math.random() * 2 - 1) * SETTINGS.positionJitter;
    this.setRank(rank, total);
    this.x = player.x + player.w / 2;
    this.y = player.y + player.h / 2;
    this.vx = 0;
    this.vy = 0;
    this.prevX = this.x;
    this.prevY = this.y;
    this.size =
      SETTINGS.sizeMin + Math.random() * (SETTINGS.sizeMax - SETTINGS.sizeMin);
    this.twinklePhase = Math.random() * Math.PI * 2;
    this.agility =
      SETTINGS.agilityMin +
      Math.random() * (SETTINGS.agilityMax - SETTINGS.agilityMin);
    this.scatterX = (Math.random() * 2 - 1) * SETTINGS.scatterJitter;
    this.scatterY = (Math.random() * 2 - 1) * SETTINGS.scatterJitter;
    // follow | ground
    this.mode = "follow";
    this.role = "orbit"; // cling | escort | orbit
    this.homeX = 0;
    this.homeY = 0;
    this.chuteFromX = 0;
    this.chuteFromY = 0;
    this.chuteAnchored = false;
  }
  setRank(rank, total) {
    this.angle = rank * GOLDEN_ANGLE;
    this.radiusFrac = Math.sqrt((rank + 0.5) / total);
    const f = total <= 1 ? 0 : rank / total;
    if (f < SETTINGS.clingFrac) this.role = "cling";
    else if (f < SETTINGS.clingFrac + SETTINGS.escortFrac) this.role = "escort";
    else this.role = "orbit";
  }
}

let particles = [];
function reindexRanks() {
  const n = particles.length;
  for (let i = 0; i < n; i++) particles[i].setRank(i, n);
}
function spawnParticles(target) {
  target = Math.max(SETTINGS.minCount, Math.min(SETTINGS.maxCount, target | 0));
  const current = particles.length;
  if (target > current) {
    for (let i = current; i < target; i++) {
      particles.push(new Particle(i, target));
    }
  } else if (target < current) {
    particles.length = target;
  }
  reindexRanks();
}
