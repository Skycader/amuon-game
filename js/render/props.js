// ---- отрисовка баков, мешков и обломков ----
const BIN_BODY = ["#1d3a42", "#223f3a", "#2a3a4a"];
const BAG_BODY = ["#10171b", "#141d22", "#0f1a1e", "#1a2127"];

function drawProps() {
  for (let i = 0; i < props.length; i++) {
    const b = props[i];
    const sx = b.x - camera.x;
    const sy = b.y - camera.y;
    if (sx < -60 || sx > VW + 60 || sy < -60 || sy > VH + 60) continue;
    ctx.save();
    // смятый бак плавно испаряется в конце жизни
    if (b.type === "wreck" && b.life < b.fade) {
      ctx.globalAlpha = Math.max(0, b.life / b.fade);
    }
    ctx.translate(sx, sy);
    ctx.rotate(b.rot);
    if (b.type === "bin") drawBin(b);
    else if (b.type === "wreck") drawWreck(b);
    else drawBag(b);
    ctx.restore();
  }
}

function drawBin(b) {
  const w = b.w;
  const h = b.h;
  const top = -h / 2;
  const inset = w * 0.08;
  // корпус — чуть сужается книзу
  ctx.fillStyle = BIN_BODY[b.tone % BIN_BODY.length];
  ctx.beginPath();
  ctx.moveTo(-w / 2, top + h * 0.12);
  ctx.lineTo(w / 2, top + h * 0.12);
  ctx.lineTo(w / 2 - inset, h / 2);
  ctx.lineTo(-w / 2 + inset, h / 2);
  ctx.closePath();
  ctx.fill();
  // рёбра
  ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 1; k < 4; k++) {
    const x = -w / 2 + (w * k) / 4;
    ctx.moveTo(x, top + h * 0.16);
    ctx.lineTo(x * (1 - inset / w), h / 2 - 1);
  }
  ctx.stroke();
  // контур
  ctx.strokeStyle = "rgba(46, 230, 214, 0.55)";
  ctx.beginPath();
  ctx.moveTo(-w / 2, top + h * 0.12);
  ctx.lineTo(-w / 2 + inset, h / 2);
  ctx.lineTo(w / 2 - inset, h / 2);
  ctx.lineTo(w / 2, top + h * 0.12);
  ctx.stroke();
  // крышка
  ctx.fillStyle = "#2b4f57";
  ctx.fillRect(-w / 2 - 2, top, w + 4, h * 0.14);
  ctx.fillStyle = "rgba(46, 230, 214, 0.5)";
  ctx.fillRect(-w / 2 - 2, top, w + 4, 1.5);
  // следы повреждений
  if (b.dmg > 25) {
    ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, top + h * 0.2);
    ctx.lineTo(w * 0.05, top + h * 0.5);
    ctx.lineTo(-w * 0.1, top + h * 0.8);
    ctx.stroke();
  }
}

function drawBag(b) {
  ctx.fillStyle = BAG_BODY[b.tone % BAG_BODY.length];
  ctx.beginPath();
  for (let k = 0; k < b.verts.length; k++) {
    const v = b.verts[k];
    if (k === 0) ctx.moveTo(v.x, v.y);
    else ctx.lineTo(v.x, v.y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(150, 165, 170, 0.4)";
  ctx.lineWidth = 1;
  ctx.stroke();
  // блик плёнки
  ctx.strokeStyle = "rgba(200, 215, 220, 0.22)";
  ctx.beginPath();
  ctx.arc(-b.r * 0.12, -b.r * 0.1, b.r * 0.55, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
  // узел сверху
  ctx.fillStyle = BAG_BODY[b.tone % BAG_BODY.length];
  ctx.beginPath();
  ctx.moveTo(-b.r * 0.2, -b.r * 0.85);
  ctx.lineTo(0, -b.r * 1.25);
  ctx.lineTo(b.r * 0.22, -b.r * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// смятый бак: рисуем по реальным вершинам тела (они же в физике)
function drawWreck(b) {
  const v = b.verts;
  const n = v.length;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(v[0].x, v[0].y);
    for (let k = 1; k < n; k++) ctx.lineTo(v[k].x, v[k].y);
    ctx.closePath();
  };
  path();
  ctx.fillStyle = BIN_BODY[b.tone % BIN_BODY.length];
  ctx.fill();
  // складки смятия — хорды между вершинами
  ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  const pairs = [
    [0, 5],
    [3, 8],
    [1, 6],
    [2, 7],
    [9, 4],
  ];
  for (let k = 0; k < pairs.length; k++) {
    ctx.moveTo(v[pairs[k][0]].x, v[pairs[k][0]].y);
    ctx.lineTo(v[pairs[k][1]].x, v[pairs[k][1]].y);
  }
  ctx.stroke();
  // блик на рваной кромке
  ctx.strokeStyle = "rgba(46, 230, 214, 0.55)";
  ctx.beginPath();
  ctx.moveTo(v[0].x, v[0].y);
  for (let k = 1; k <= 3; k++) ctx.lineTo(v[k].x, v[k].y);
  ctx.stroke();
  path();
  ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
  ctx.stroke();
}

function drawJunk() {
  let lastAlpha = 1;
  for (let i = 0; i < junk.length; i++) {
    const p = junk[i];
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -30 || sx > VW + 30 || sy < -30 || sy > VH + 30) continue;

    // плавное испарение: в последние fade секунд падает прозрачность
    const a = p.life < p.fade ? Math.max(0, p.life / p.fade) : 1;
    if (a !== lastAlpha) {
      ctx.globalAlpha = a;
      lastAlpha = a;
    }
    ctx.fillStyle = p.color;
    if (p.kind === "smoke") {
      ctx.globalAlpha = a * 0.34;
      ctx.beginPath();
      ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = a;
      lastAlpha = -1;
    } else if (p.kind === "streak") {
      // яркая искра-чёрточка вдоль траектории: свечение + белое ядро
      const sp = Math.hypot(p.vx, p.vy) || 1;
      const len = Math.min(22, 4 + sp * 0.035);
      const ex = sx - (p.vx / sp) * len;
      const ey = sy - (p.vy / sp) * len;
      ctx.lineCap = "round";
      ctx.globalAlpha = a * 0.35;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.r * 3.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = p.r * 1.1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      lastAlpha = -1;
    } else if (p.kind === "tri") {
      const c = Math.cos(p.rot);
      const s = Math.sin(p.rot);
      const q = p.pts;
      ctx.beginPath();
      ctx.moveTo(sx + c * q[0] - s * q[1], sy + s * q[0] + c * q[1]);
      ctx.lineTo(sx + c * q[2] - s * q[3], sy + s * q[2] + c * q[3]);
      ctx.lineTo(sx + c * q[4] - s * q[5], sy + s * q[4] + c * q[5]);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === "leaf") {
      // лист: ромбик, чуть сплющенный при кувыркании
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(p.t * 5 + p.ph)));
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === "log" || p.kind === "plank") {
      // бревно / доска: длина вдоль локальной оси X
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.len / 2, -p.w / 2, p.len, p.w);
      if (p.kind === "log") {
        ctx.fillStyle = "rgba(46, 230, 214, 0.12)";
        ctx.fillRect(-p.len / 2, -p.w / 2, p.len, 2);
        ctx.fillStyle = p.cap;
        ctx.fillRect(-p.len / 2 - 1, -p.w / 2, 3, p.w);
        if (p.fixture === "pole") {
          // траверсы на вершине упавшего столба (вершина — локальный +x)
          const u = CITY_PX_PER_M;
          for (let k = 0; k < 2; k++) {
            const lx = p.len / 2 - (0.25 + k * 0.45) * u;
            const half = 0.95 * u * (k === 0 ? 1 : 0.7);
            ctx.fillStyle = "#244650";
            ctx.fillRect(lx - 1.5, -half, Math.max(3, 0.1 * u), half * 2);
            ctx.fillStyle = "#2a5560";
            ctx.fillRect(lx - 3, -half + 0.15 * u, 0.24 * u, 4);
            ctx.fillRect(lx - 3, half - 0.15 * u - 4, 0.24 * u, 4);
          }
        } else if (p.fixture === "lamp") {
          ctx.fillStyle = "#ffe08a";
          ctx.fillRect(p.len / 2 - 3, -6, 6, 12);
        }
      } else {
        ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
        ctx.lineWidth = 1;
        ctx.strokeRect(-p.len / 2, -p.w / 2, p.len, p.w);
      }
      ctx.restore();
    } else if (p.kind === "part") {
      // запчасть дрона: стержень / пластина / лопасть / линза
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.rot);
      if (p.shape === "spring") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const zn = 5;
        for (let k = 0; k <= zn; k++) {
          const zx = -p.w / 2 + (k / zn) * p.w;
          ctx.lineTo(zx, k % 2 ? p.h / 2 : -p.h / 2);
        }
        ctx.stroke();
      } else if (p.shape === "prop") {
        ctx.beginPath();
        ctx.ellipse(-p.w / 4, 0, p.w / 4, p.h / 2, 0.15, 0, Math.PI * 2);
        ctx.ellipse(p.w / 4, 0, p.w / 4, p.h / 2, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c6ccd0";
        ctx.beginPath();
        ctx.arc(0, 0, 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === "cog") {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ca = (k * Math.PI) / 2;
          ctx.moveTo(Math.cos(ca) * p.w * 0.4, Math.sin(ca) * p.w * 0.4);
          ctx.lineTo(Math.cos(ca) * p.w * 0.72, Math.sin(ca) * p.w * 0.72);
        }
        ctx.stroke();
      } else if (p.shape === "bolt") {
        ctx.fillRect(-p.w / 2, -p.h / 4, p.w, p.h / 2);
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w * 0.3, p.h);
      } else if (p.shape === "wire") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-p.w / 2, 0);
        ctx.quadraticCurveTo(0, -p.w * 0.35, p.w / 2, 0);
        ctx.stroke();
      } else if (p.shape === "chip") {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.fillStyle = "#d0d6d8";
        ctx.fillRect(-p.w / 2 - 1, -p.h / 4, 1, p.h / 2);
        ctx.fillRect(p.w / 2, -p.h / 4, 1, p.h / 2);
      } else if (p.shape === "bowl") {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.w / 2, p.h / 2, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = "#eef3f4";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.w / 2, p.h / 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === "mesh") {
        ctx.globalAlpha *= 0.35;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.globalAlpha /= 0.35;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k <= 4; k++) {
          ctx.moveTo(-p.w / 2 + (k / 4) * p.w, -p.h / 2);
          ctx.lineTo(-p.w / 2 + (k / 4) * p.w, p.h / 2);
          ctx.moveTo(-p.w / 2, -p.h / 2 + (k / 4) * p.h);
          ctx.lineTo(p.w / 2, -p.h / 2 + (k / 4) * p.h);
        }
        ctx.stroke();
      } else if (p.shape === "lens") {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === "rod") {
        ctx.beginPath();
        ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, p.h / 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        if (p.shape === "rect") {
          ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
          ctx.lineWidth = 1;
          ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
      }
      ctx.restore();
    } else if (p.kind === "spark") {
      ctx.beginPath();
      ctx.arc(sx, sy, p.r * 2.2, 0, Math.PI * 2);
      ctx.globalAlpha = a * 0.25;
      ctx.fill();
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
