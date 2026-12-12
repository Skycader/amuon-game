// палитры комнат (стена сверху / снизу) и цветы штор
const ROOM_WALL = [
  ["#6b4a2a", "#3e2a18"], // тёплая лампа
  ["#52606a", "#2a3238"], // холодный свет
  ["#6a3a52", "#3a1f2c"], // розовая комната
  ["#2c4f5c", "#17303a"], // с ТВ
];
const CURTAIN_COL = ["#c98a4a", "#8fd0c8", "#d070a8", "#9aa8d8"];
const FLOWER_COL = ["#ff6eb5", "#ffe08a", "#e9ffff"];

function drawWallCell(wx, wy, ww, cell) {
  // голая стена: чуть темнее фасада, иногда блок кондиционера
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = "#071418";
  ctx.fillRect(wx, wy + WIN_H * 0.1, ww, WIN_H * 0.8);
  ctx.globalAlpha = 1;
  if (cell.ac) {
    const aw = ww * 0.62;
    const ah = WIN_H * 0.32;
    const ax = wx + (ww - aw) / 2;
    const ay = wy + WIN_H * 0.3;
    ctx.fillStyle = "#16323a";
    ctx.fillRect(ax, ay, aw, ah);
    ctx.strokeStyle = "rgba(205, 238, 240, 0.25)";
    ctx.strokeRect(ax + 0.5, ay + 0.5, aw - 1, ah - 1);
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      ctx.moveTo(ax + 3, ay + (ah / 4) * i);
      ctx.lineTo(ax + aw - 3, ay + (ah / 4) * i);
    }
    ctx.stroke();
  }
}

function drawDoorCell(wx, floorBottom, ww, cell) {
  const dh = FLOOR_H * 0.72;
  const dw = Math.min(ww, 1.5 * CITY_PX_PER_M);
  const dx = wx + (ww - dw) / 2;
  const dy = floorBottom - dh;
  ctx.fillStyle = "#0a1a20";
  ctx.fillRect(dx - 3, dy - 3, dw + 6, dh + 3);
  ctx.fillStyle = cell.lit ? "rgba(255, 190, 110, 0.55)" : "#06121a";
  ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = "rgba(205, 238, 240, 0.35)";
  ctx.strokeRect(dx + 0.5, dy + 0.5, dw - 1, dh - 1);
  ctx.beginPath();
  ctx.moveTo(dx + dw / 2, dy);
  ctx.lineTo(dx + dw / 2, dy + dh);
  ctx.stroke();
  ctx.fillStyle = "#e9ffff";
  ctx.fillRect(dx + dw / 2 - 5, dy + dh * 0.5, 2, 8);
  ctx.fillRect(dx + dw / 2 + 3, dy + dh * 0.5, 2, 8);
  // козырёк
  ctx.fillStyle = "#1a3a44";
  ctx.fillRect(dx - 6, dy - 7, dw + 12, 4);
}

function drawWindowCell(wx, wy, ww, cell, b, fl, c, tNow, accent) {
  const lit = cell.lit;
  const hh = WIN_H;

  // балкон: плита под окном и перила с стеклянной дверью
  const bal = cell.balcony;
  const ty = wy + (bal ? hh * 0.22 : 0);
  const th = bal ? hh * 0.78 : hh;

  // стекло
  if (lit) {
    const wall = ROOM_WALL[cell.room];
    const g = ctx.createLinearGradient(0, ty, 0, ty + th);
    g.addColorStop(0, wall[0]);
    g.addColorStop(1, wall[1]);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = g;
  } else {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = "#071218";
  }
  ctx.fillRect(wx, ty, ww, th);
  ctx.globalAlpha = 1;

  if (lit) {
    const fy = ty + th; // пол
    // пол
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(wx, fy - th * 0.14, ww, th * 0.14);
    // мебель по типу комнаты
    if (cell.room === 0) {
      // лампа с ореолом и тумба
      const lx = wx + ww * 0.28;
      ctx.fillStyle = "rgba(255, 224, 138, 0.28)";
      ctx.beginPath();
      ctx.arc(lx, ty + th * 0.35, th * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe08a";
      ctx.fillRect(lx - 3, ty + th * 0.3, 6, 6);
      ctx.fillStyle = "#2a1a10";
      ctx.fillRect(lx - 5, fy - th * 0.38, 10, th * 0.26);
    } else if (cell.room === 1) {
      // шкаф с книгами
      const sw = Math.min(ww * 0.5, WIN_W * 0.55);
      const sx2 = wx + ww - sw - ww * 0.08;
      ctx.fillStyle = "#1c2a30";
      ctx.fillRect(sx2, ty + th * 0.18, sw, th * 0.64);
      for (let i = 0; i < 3; i++) {
        const sy2 = ty + th * 0.18 + (th * 0.64 * (i + 1)) / 3;
        ctx.fillStyle = "#0a1418";
        ctx.fillRect(sx2, sy2 - 2, sw, 2);
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = accent[(i + k + cell.room) % 3];
          ctx.fillRect(sx2 + 3 + k * (sw / 4.3), sy2 - th * 0.14, 4, th * 0.12);
        }
      }
    } else if (cell.room === 2) {
      // стол + силуэт человека
      const px = wx + ww * 0.55;
      ctx.fillStyle = "#0e1a1e";
      ctx.beginPath();
      ctx.arc(px, ty + th * 0.4, th * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px - th * 0.12, ty + th * 0.5, th * 0.24, th * 0.4);
      ctx.fillStyle = "#3a2a22";
      ctx.fillRect(wx + ww * 0.1, fy - th * 0.3, ww * 0.34, 3);
      ctx.fillRect(wx + ww * 0.12, fy - th * 0.3, 2, th * 0.2);
    } else {
      // ТВ: синее мерцание на стене
      const fl2 = 0.55 + 0.45 * Math.sin(tNow * 0.006 + b.x + fl * 3 + c);
      const tw = Math.min(ww * 0.5, WIN_W * 0.6);
      const tx = wx + (ww - tw) / 2;
      ctx.fillStyle = "#05090c";
      ctx.fillRect(tx, ty + th * 0.28, tw, th * 0.34);
      ctx.globalAlpha = 0.5 + 0.4 * fl2;
      ctx.fillStyle = fl2 > 0.7 ? "#8fe8ff" : "#4a9ac8";
      ctx.fillRect(tx + 2, ty + th * 0.28 + 2, tw - 4, th * 0.34 - 4);
      ctx.globalAlpha = 1;
    }
  } else {
    // нет света: слабый блик на стекле
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = "#8fd0e8";
    ctx.beginPath();
    ctx.moveTo(wx + ww * 0.15, ty + th);
    ctx.lineTo(wx + ww * 0.45, ty);
    ctx.lineTo(wx + ww * 0.62, ty);
    ctx.lineTo(wx + ww * 0.32, ty + th);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // шторы
  if (cell.curtain) {
    const cc = CURTAIN_COL[(cell.room + fl + c) % 4];
    ctx.globalAlpha = lit ? 0.85 : 0.55;
    ctx.fillStyle = cc;
    const cw = ww * (cell.curtain === 2 ? 0.5 : 0.22);
    ctx.fillRect(wx, ty, cw, th * (cell.curtain === 2 ? 0.85 : 1));
    if (cell.curtain === 1) ctx.fillRect(wx + ww - cw, ty, cw, th);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = "#000";
    for (let i = 1; i < 4; i++) {
      ctx.fillRect(wx + (cw / 4) * i, ty, 1, th);
    }
    ctx.globalAlpha = 1;
  }

  // рама + ставни
  ctx.strokeStyle = "rgba(205, 238, 240, 0.32)";
  ctx.lineWidth = 1;
  ctx.strokeRect(wx + 0.5, ty + 0.5, ww - 1, th - 1);
  ctx.beginPath();
  const mid = cell.span === 2 ? 2 : 1;
  for (let i = 1; i <= mid; i++) {
    const mx = wx + (ww * i) / (mid + 1);
    ctx.moveTo(mx, ty);
    ctx.lineTo(mx, ty + th);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(205, 238, 240, 0.22)";
  ctx.fillRect(wx - 3, wy + hh, ww + 6, 3);

  // отблеск света на фасаде от окна
  if (lit) {
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = "#ffd28a";
    ctx.fillRect(wx - 4, wy - 4, ww + 8, hh + 8);
    ctx.globalAlpha = 1;
  }

  // балкон: плита и перила
  if (bal) {
    const bw = ww + WIN_W * 0.5;
    const bx = wx - WIN_W * 0.25;
    const by = wy + hh + 3;
    ctx.fillStyle = "#1c4a56";
    ctx.fillRect(bx, by, bw, 5);
    ctx.fillStyle = "rgba(46, 230, 214, 0.45)";
    ctx.fillRect(bx, by, bw, 1.5);
    ctx.strokeStyle = "rgba(205, 238, 240, 0.55)";
    ctx.lineWidth = 1.2;
    const top = by - 24;
    ctx.beginPath();
    ctx.moveTo(bx, top);
    ctx.lineTo(bx + bw, top);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, top);
    ctx.moveTo(bx + bw, by);
    ctx.lineTo(bx + bw, top);
    const n = Math.max(3, Math.floor(bw / 9));
    for (let i = 1; i < n; i++) {
      const px = bx + (bw * i) / n;
      ctx.moveTo(px, by);
      ctx.lineTo(px, top);
    }
    ctx.stroke();
    // вещи на балконе: большая кадка с растением
    if ((b.x + fl * 5 + c) % 3 !== 0) {
      const kx = bx + bw * 0.62;
      ctx.fillStyle = "#3a2418";
      ctx.fillRect(kx, by - 11, 12, 11);
      ctx.fillStyle = "#2f8f5a";
      ctx.beginPath();
      ctx.arc(kx + 6, by - 16, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = FLOWER_COL[cell.flower];
      ctx.fillRect(kx + 3, by - 20, 3, 3);
      ctx.fillRect(kx + 8, by - 17, 3, 3);
    }
  }

  // ящик с цветами на подоконнике
  if (cell.planter) {
    const px = wx + 2;
    const pw = ww - 4;
    const py = wy + hh + 3;
    ctx.fillStyle = "#3a2418";
    ctx.fillRect(px, py, pw, 9);
    ctx.fillStyle = "#2f8f5a";
    ctx.fillRect(px, py - 4, pw, 5);
    ctx.fillStyle = FLOWER_COL[cell.flower];
    const n = Math.max(3, Math.floor(pw / 10));
    for (let i = 0; i < n; i++) {
      ctx.fillRect(px + 3 + (i * (pw - 8)) / n, py - 7 - (i % 2) * 3, 3, 3);
    }
  }
}

function drawBuildings() {
  const tones = ["#0d2228", "#102830", "#0b1c22"];
  const accent = ["#1a8f85", "#2ee6d6", "#ff3ec9"];
  const gy = GROUND_Y();

  for (const b of buildings) {
    const sx = b.x - camera.x;
    const sy = b.y - camera.y;
    if (sx + b.w < -40 || sx > VW + 40) continue;
    if (sy > VH + 40 || sy + b.h < -40) continue;

    ctx.fillStyle = tones[b.tone % 3];
    ctx.fillRect(sx, sy, b.w, b.h);

    ctx.fillStyle = "rgba(46, 230, 214, 0.07)";
    ctx.fillRect(sx, sy, Math.max(3, 0.15 * CITY_PX_PER_M), b.h);

    // фасад: окна / сдвоенные окна / голые стены / балконы / подъезд
    const detail = zoom >= 0.45;
    const tNow = performance.now();
    for (let fl = 0; fl < b.floors; fl++) {
      const floorBottom = sy + (b.floors - fl) * FLOOR_H;
      const floorTop = floorBottom - FLOOR_H;
      if (floorBottom < -20 || floorTop > VH + 20) continue;

      ctx.strokeStyle = "rgba(46, 230, 214, 0.05)";
      ctx.beginPath();
      ctx.moveTo(sx + 2, floorTop);
      ctx.lineTo(sx + b.w - 2, floorTop);
      ctx.stroke();

      const row = b.facade[fl];
      for (let c = 0; c < b.cols; c++) {
        const cell = row[c];
        if (!cell || cell.k === "cont") continue;
        const wx = sx + b.colX0 + c * (WIN_W + b.colGap);
        const ww = cell.span * WIN_W + (cell.span - 1) * b.colGap;
        const wy = floorBottom - WIN_SILL - WIN_H;
        if (!detail) {
          if (cell.k !== "wall" && cell.lit) {
            ctx.fillStyle = "rgba(255, 200, 120, 0.35)";
            ctx.fillRect(wx, wy, ww, WIN_H);
          }
          continue;
        }
        if (cell.k === "wall") drawWallCell(wx, wy, ww, cell);
        else if (cell.k === "door") drawDoorCell(wx, floorBottom, ww, cell);
        else drawWindowCell(wx, wy, ww, cell, b, fl, c, tNow, accent);
      }
    }
    ctx.globalAlpha = 1;

    // террасы ~4.5 м
    for (let ti = 0; ti < b.terraces.length; ti++) {
      const fl = b.terraces[ti];
      const ty = gy - fl * FLOOR_H - camera.y;
      const { lx: wlx, ledgeW } = terraceLedge(b, ti);
      const lx = wlx - camera.x;
      ctx.fillStyle = "#1a3a44";
      ctx.fillRect(lx, ty, ledgeW, Math.round(0.35 * CITY_PX_PER_M));
      ctx.fillStyle = "rgba(46, 230, 214, 0.4)";
      ctx.fillRect(lx, ty, ledgeW, 2);
    }

    // карниз крыши
    ctx.fillStyle = "#1c4a56";
    ctx.fillRect(sx - 3, sy, b.w + 6, Math.round(0.3 * CITY_PX_PER_M));
    ctx.fillStyle = "rgba(46, 230, 214, 0.35)";
    ctx.fillRect(sx - 3, sy, b.w + 6, 2);

    ctx.font = `${Math.max(12, Math.round(0.55 * CITY_PX_PER_M))}px JetBrains Mono, monospace`;
    ctx.fillStyle = "rgba(46, 230, 214, 0.5)";
    ctx.fillText(b.floors + "F", sx + 10, sy + Math.round(0.9 * CITY_PX_PER_M));
  }
}
