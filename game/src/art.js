// Code-drawn cartography: parchment, contour ink, hatching and ~55 part kinds.
// No images, no fonts, no network — every plate is ink on a canvas sheet.
import { SHEET_W, SHEET_H, rng, hashString } from './model.js';

const INK = '#3d2c1e';
const SERIF = 'Georgia, "Times New Roman", serif';

function line(ctx, pts, close = false) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
}
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function fillStroke(ctx, fill, lw = 1.6) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
}

// ---------- sheet furniture ----------
function parchment(ctx, scene) {
  ctx.fillStyle = scene.paper; ctx.fillRect(0, 0, SHEET_W, SHEET_H);
  const rand = rng(hashString(scene.id + ':paper'));
  for (let i = 0; i < 260; i++) { // foxing + fibre speckle, identical on both panels
    ctx.fillStyle = rand() < 0.5 ? 'rgba(146,110,62,0.10)' : 'rgba(255,250,230,0.16)';
    circ(ctx, rand() * SHEET_W, rand() * SHEET_H, 0.6 + rand() * 2.2); ctx.fill();
  }
  for (let i = 0; i < 7; i++) { // age stains
    const x = rand() * SHEET_W, y = rand() * SHEET_H, r = 30 + rand() * 80;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(160,116,58,0.10)'); g.addColorStop(1, 'rgba(160,116,58,0)');
    ctx.fillStyle = g; circ(ctx, x, y, r); ctx.fill();
  }
  // lat/long graticule
  ctx.strokeStyle = 'rgba(90,70,45,0.14)'; ctx.lineWidth = 1;
  for (let x = 60; x < SHEET_W; x += 60) { line(ctx, [[x, 18], [x, SHEET_H - 18]]); ctx.stroke(); }
  for (let y = 60; y < SHEET_H; y += 60) { line(ctx, [[18, y], [SHEET_W - 18, y]]); ctx.stroke(); }
  const v = ctx.createRadialGradient(300, 225, 200, 300, 225, 430);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(84,56,24,0.20)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, SHEET_W, SHEET_H);
}

function wash(ctx, pts, colour, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; line(ctx, pts, true);
  ctx.fillStyle = colour; ctx.fill(); ctx.restore();
}
function contours(ctx, cx, cy, rings, colour) {
  ctx.strokeStyle = colour; ctx.lineWidth = 1.1;
  for (let i = 1; i <= rings; i++) {
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.35) {
      const wob = 1 + 0.13 * Math.sin(a * 3 + i * 1.7);
      const x = cx + Math.cos(a) * i * 17 * wob, y = cy + Math.sin(a) * i * 11 * wob;
      a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
function hatch(ctx, x, y, w, n, colour) {
  ctx.strokeStyle = colour; ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) { line(ctx, [[x + i * (w / n), y], [x + i * (w / n) - 6, y + 9]]); ctx.stroke(); }
}

function background(ctx, scene) {
  const A = scene.accent;
  switch (scene.bg) {
    case 'harbour':
      wash(ctx, [[0, 196], [150, 176], [330, 204], [470, 182], [600, 210], [600, 450], [0, 450]], '#7fa8a0', 0.5);
      wash(ctx, [[0, 0], [600, 0], [600, 150], [430, 196], [240, 168], [0, 200]], '#cbb279', 0.55);
      contours(ctx, 120, 96, 4, 'rgba(90,70,45,0.35)'); hatch(ctx, 30, 208, 540, 34, 'rgba(46,111,106,0.4)');
      break;
    case 'mountain':
      wash(ctx, [[0, 300], [180, 250], [380, 286], [600, 240], [600, 450], [0, 450]], '#a9b18a', 0.5);
      contours(ctx, 168, 216, 6, 'rgba(91,102,112,0.45)'); contours(ctx, 412, 204, 5, 'rgba(91,102,112,0.4)');
      contours(ctx, 532, 258, 4, 'rgba(91,102,112,0.35)');
      break;
    case 'desert':
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = 'rgba(180,98,45,0.4)'; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let x = 0; x <= 600; x += 20) {
          const y = 150 + i * 48 + Math.sin(x / 90 + i * 1.4) * 16;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      wash(ctx, [[0, 380], [600, 340], [600, 450], [0, 450]], '#dcb877', 0.55);
      break;
    case 'observatory': case 'stars':
      wash(ctx, [[0, 0], [600, 0], [600, 450], [0, 450]], '#2c3a5e', scene.bg === 'stars' ? 0.34 : 0.22);
      ctx.strokeStyle = 'rgba(61,44,30,0.5)'; ctx.lineWidth = 1.2;
      circ(ctx, 300, 232, 196); ctx.stroke(); circ(ctx, 300, 232, 150); ctx.stroke();
      ell(ctx, 300, 232, 262, 84, -0.32); ctx.stroke();
      if (scene.bg === 'observatory') wash(ctx, [[0, 368], [200, 344], [420, 366], [600, 348], [600, 450], [0, 450]], '#8a9a6a', 0.55);
      break;
    case 'botanical':
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = 'rgba(90,114,71,0.45)'; ctx.lineWidth = 1.4;
        ell(ctx, 300, 470, 120 + i * 90, 70 + i * 52); ctx.stroke();
      }
      wash(ctx, [[0, 392], [600, 392], [600, 450], [0, 450]], '#a9b18a', 0.5);
      contours(ctx, 96, 380, 3, 'rgba(90,114,71,0.4)'); contours(ctx, 520, 380, 3, 'rgba(90,114,71,0.4)');
      break;
    case 'city': case 'market': {
      ctx.strokeStyle = 'rgba(90,70,45,0.3)'; ctx.lineWidth = 7;
      for (let x = 90; x < 600; x += 104) { line(ctx, [[x, 60], [x - 24, 440]]); ctx.stroke(); }
      for (let y = 110; y < 450; y += 92) { line(ctx, [[20, y], [580, y - 18]]); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(90,70,45,0.45)'; ctx.lineWidth = 1.2;
      circ(ctx, 300, 262, 74); ctx.stroke(); circ(ctx, 300, 262, 58); ctx.stroke();
      break;
    }
    case 'river':
      ctx.lineCap = 'round';
      for (const [w, col, al] of [[64, '#7fa8a0', 0.55], [40, '#5d9186', 0.5], [16, '#3f7a6e', 0.45]]) {
        ctx.strokeStyle = col; ctx.globalAlpha = al; ctx.lineWidth = w; ctx.beginPath();
        ctx.moveTo(60, 60); ctx.bezierCurveTo(200, 150, 180, 260, 320, 300);
        ctx.bezierCurveTo(430, 332, 470, 380, 560, 430); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(63,122,110,0.5)'; ctx.lineWidth = 15; ctx.beginPath();
      ctx.moveTo(320, 300); ctx.bezierCurveTo(250, 360, 180, 390, 90, 440); ctx.stroke();
      contours(ctx, 500, 130, 3, 'rgba(90,114,71,0.4)');
      break;
    case 'coast':
      wash(ctx, [[330, 0], [600, 0], [600, 450], [430, 450], [470, 300], [410, 180], [380, 60]], '#cbb279', 0.6);
      wash(ctx, [[0, 130], [240, 170], [380, 240], [440, 450], [0, 450]], '#7fa0b4', 0.5);
      hatch(ctx, 396, 60, 150, 12, 'rgba(90,70,45,0.45)'); contours(ctx, 500, 150, 4, 'rgba(90,70,45,0.35)');
      break;
    default: break;
  }
  void A;
}

function route(ctx, scene) {
  if (!scene.route) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(166,61,47,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]);
  line(ctx, scene.route); ctx.stroke(); ctx.setLineDash([]);
  for (const [x, y] of [scene.route[0], scene.route[scene.route.length - 1]]) {
    ctx.strokeStyle = '#a63d2f'; ctx.lineWidth = 2.4;
    line(ctx, [[x - 6, y - 6], [x + 6, y + 6]]); ctx.stroke();
    line(ctx, [[x + 6, y - 6], [x - 6, y + 6]]); ctx.stroke();
  }
  ctx.restore();
}

function labels(ctx, scene) {
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  for (const [text, x, y, size] of scene.labels) {
    ctx.font = `${size >= 20 ? '700 ' : 'italic '}${size}px ${SERIF}`;
    if (size >= 20) { // letterspaced plate title
      ctx.save(); try { ctx.letterSpacing = '4px'; } catch { /* older canvas */ }
      ctx.fillText(text, x, y); ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 1;
      line(ctx, [[x - 150, y + 10], [x - 30, y + 10]]); ctx.stroke();
      line(ctx, [[x + 30, y + 10], [x + 150, y + 10]]); ctx.stroke();
      circ(ctx, x, y + 10, 3); ctx.fill();
    } else ctx.fillText(text, x, y);
  }
}

function frame(ctx) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6; ctx.strokeRect(10, 10, SHEET_W - 20, SHEET_H - 20);
  ctx.lineWidth = 0.9; ctx.strokeRect(17, 17, SHEET_W - 34, SHEET_H - 34);
  for (const [x, y] of [[10, 10], [SHEET_W - 10, 10], [10, SHEET_H - 10], [SHEET_W - 10, SHEET_H - 10]]) {
    circ(ctx, x, y, 5); ctx.fillStyle = '#c19a3d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // scale bar, bottom-left where plates keep their quietest water
  const sx = 34, sy = SHEET_H - 30;
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#efe3c2' : INK; ctx.fillRect(sx + i * 26, sy, 26, 6); }
  ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, 104, 6);
  ctx.fillStyle = INK; ctx.font = `10px ${SERIF}`; ctx.textAlign = 'center';
  ctx.fillText('0        1        2        3 leagues', sx + 52, sy - 4);
}

// ---------- parts ----------
const DRAW = {
  dot(ctx, s, c) { circ(ctx, 0, 0, s * 0.32); fillStroke(ctx, c, 0.8); },
  wave(ctx, s, c) {
    ctx.strokeStyle = c; ctx.lineWidth = 1.8; ctx.beginPath();
    ctx.arc(-s * 0.4, 0, s * 0.42, Math.PI, 0); ctx.arc(s * 0.42, 0, s * 0.42, Math.PI, 0); ctx.stroke();
  },
  tuft(ctx, s, c) {
    ctx.strokeStyle = c; ctx.lineWidth = 1.7;
    for (const dx of [-0.5, -0.18, 0.15, 0.5]) {
      ctx.beginPath(); ctx.moveTo(dx * s, s * 0.5);
      ctx.quadraticCurveTo(dx * s * 1.5, 0, dx * s * 1.9, -s * 0.55); ctx.stroke();
    }
  },
  star(ctx, s, c) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? s * 0.34 : s, a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); fillStroke(ctx, c, 1.1);
  },
  sun(ctx, s, c) {
    ctx.strokeStyle = c; ctx.lineWidth = 2.4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(ctx, [[Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72], [Math.cos(a) * s * (i % 2 ? 0.95 : 1.12), Math.sin(a) * s * (i % 2 ? 0.95 : 1.12)]]); ctx.stroke();
    }
    circ(ctx, 0, 0, s * 0.62); fillStroke(ctx, c);
    circ(ctx, -s * 0.2, -s * 0.08, s * 0.07); ctx.fillStyle = INK; ctx.fill();
    circ(ctx, s * 0.2, -s * 0.08, s * 0.07); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.3, 0.25, Math.PI - 0.25); ctx.stroke();
  },
  moon(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85, Math.PI * 0.42, Math.PI * 1.58);
    ctx.quadraticCurveTo(s * 0.55, 0, Math.cos(Math.PI * 0.42) * s * 0.85, Math.sin(Math.PI * 0.42) * s * 0.85);
    fillStroke(ctx, c);
    DRAW.star(ctx, s * 0.3, c); ctx.restore();
  },
  cloud(ctx, s, c) {
    ctx.beginPath();
    ctx.arc(-s * 0.45, s * 0.15, s * 0.42, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(-s * 0.05, -s * 0.22, s * 0.5, Math.PI, Math.PI * 1.95);
    ctx.arc(s * 0.48, s * 0.12, s * 0.4, Math.PI * 1.45, Math.PI * 0.5);
    ctx.closePath(); fillStroke(ctx, c);
  },
  compass(ctx, s, c) {
    circ(ctx, 0, 0, s); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    circ(ctx, 0, 0, s * 0.78); ctx.lineWidth = 0.8; ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, long = i % 2 === 0;
      const r = long ? s * 0.96 : s * 0.55, w = 0.16;
      line(ctx, [[Math.cos(a - w) * s * 0.14, Math.sin(a - w) * s * 0.14],
        [Math.cos(a) * r, Math.sin(a) * r],
        [Math.cos(a + w) * s * 0.14, Math.sin(a + w) * s * 0.14]], true);
      fillStroke(ctx, i % 2 ? '#efe3c2' : c, 1);
    }
    circ(ctx, 0, 0, s * 0.13); fillStroke(ctx, '#a63d2f', 1);
    ctx.fillStyle = INK; ctx.font = `700 ${s * 0.52}px ${SERIF}`; ctx.textAlign = 'center';
    ctx.fillText('N', 0, -s * 1.08);
  },
  flag(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    line(ctx, [[0, s], [0, -s]]); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.8, -s * 0.82, s * 1.25, -s * 0.55);
    ctx.quadraticCurveTo(s * 0.7, -s * 0.38, 0, -s * 0.28); ctx.closePath();
    fillStroke(ctx, c); ctx.restore();
  },
  ship(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    line(ctx, [[-s, s * 0.45], [s, s * 0.45], [s * 0.72, s * 0.95], [-s * 0.66, s * 0.95]], true);
    fillStroke(ctx, '#7a5230');
    line(ctx, [[0, s * 0.45], [0, -s * 1.05]]); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    line(ctx, [[0, -s * 1.0], [0, s * 0.3], [s * 0.78, s * 0.3]], true); fillStroke(ctx, c);
    line(ctx, [[0, -s * 0.86], [0, s * 0.3], [-s * 0.6, s * 0.3]], true); fillStroke(ctx, '#efe3c2');
    line(ctx, [[0, -s * 1.05], [s * 0.42, -s * 0.94], [0, -s * 0.8]], true); fillStroke(ctx, '#a63d2f', 1);
    ctx.restore();
  },
  boat(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, s * 0.85, s, 0);
    ctx.lineTo(s * 0.8, -s * 0.22); ctx.lineTo(-s * 0.8, -s * 0.22); ctx.closePath();
    fillStroke(ctx, c);
    line(ctx, [[0, -s * 0.2], [0, -s * 1.05]]); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    line(ctx, [[0, -s * 1.0], [s * 0.66, -s * 0.24], [0, -s * 0.24]], true); fillStroke(ctx, '#efe3c2', 1.2);
    ctx.restore();
  },
  lighthouse(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.save(); ctx.globalAlpha = 0.42; ctx.fillStyle = '#e8c96a';
    line(ctx, [[0, -s * 0.95], [s * 2.5, -s * 1.35], [s * 2.5, -s * 0.45]], true); ctx.fill();
    ctx.globalAlpha = 0.55; ctx.strokeStyle = '#c19a3d'; ctx.lineWidth = 1.2;
    line(ctx, [[0, -s * 0.95], [s * 2.5, -s * 1.35]]); ctx.stroke();
    line(ctx, [[0, -s * 0.95], [s * 2.5, -s * 0.45]]); ctx.stroke(); ctx.restore();
    line(ctx, [[-s * 0.42, s], [-s * 0.28, -s * 0.72], [s * 0.28, -s * 0.72], [s * 0.42, s]], true);
    fillStroke(ctx, '#efe3c2');
    for (const y of [-0.38, 0.16, 0.68]) {
      const w = s * (0.34 + (y + 0.72) * 0.05);
      ctx.fillStyle = c; ctx.fillRect(-w, s * y, w * 2, s * 0.3);
      ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(-w, s * y, w * 2, s * 0.3);
    }
    ctx.fillStyle = '#e8c96a'; ctx.fillRect(-s * 0.34, -s * 1.12, s * 0.68, s * 0.4);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.strokeRect(-s * 0.34, -s * 1.12, s * 0.68, s * 0.4);
    ctx.strokeStyle = 'rgba(61,44,30,0.65)'; ctx.lineWidth = 1;
    line(ctx, [[0, -s * 1.12], [0, -s * 0.72]]); ctx.stroke();
    line(ctx, [[-s * 0.46, -s * 1.12], [0, -s * 1.5], [s * 0.46, -s * 1.12]], true); fillStroke(ctx, INK);
    ctx.restore();
  },
  whale(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.beginPath(); ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(-s * 0.2, -s * 0.78, s * 0.5, -s * 0.32);
    ctx.lineTo(s * 0.92, -s * 0.85); ctx.quadraticCurveTo(s * 1.02, -s * 0.3, s * 0.88, -s * 0.08);
    ctx.quadraticCurveTo(s * 1.18, s * 0.3, s * 1.05, s * 0.62);
    ctx.quadraticCurveTo(s * 0.55, s * 0.28, s * 0.3, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.3, s * 0.78, -s * 0.72, s * 0.42);
    ctx.quadraticCurveTo(-s * 1.08, s * 0.22, -s, 0); fillStroke(ctx, c);
    ctx.strokeStyle = 'rgba(239,227,194,0.75)'; ctx.lineWidth = 1.4;
    for (const y of [0.3, 0.46]) {
      ctx.beginPath(); ctx.moveTo(-s * 0.82, s * y);
      ctx.quadraticCurveTo(-s * 0.25, s * (y + 0.22), s * 0.35, s * (y + 0.05)); ctx.stroke();
    }
    ell(ctx, -s * 0.05, s * 0.52, s * 0.34, s * 0.13, 0.5); fillStroke(ctx, c, 1.1);
    circ(ctx, -s * 0.68, -s * 0.05, s * 0.08); ctx.fillStyle = INK; ctx.fill();
    ctx.strokeStyle = '#2e6f6a'; ctx.lineWidth = 1.8;
    for (const dx of [-0.35, -0.1, 0.15]) {
      ctx.beginPath(); ctx.moveTo(dx * s, -s * 0.55);
      ctx.quadraticCurveTo(dx * s - s * 0.15, -s * 0.95, dx * s - s * 0.3, -s * 1.05); ctx.stroke();
    }
    ctx.restore();
  },
  anchor(ctx, s, c) {
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
    circ(ctx, 0, -s * 0.78, s * 0.24); ctx.stroke();
    line(ctx, [[0, -s * 0.54], [0, s * 0.8]]); ctx.stroke();
    line(ctx, [[-s * 0.55, -s * 0.3], [s * 0.55, -s * 0.3]]); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.78, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    for (const d of [-1, 1]) {
      line(ctx, [[d * s * 0.75, s * 0.28], [d * s * 0.98, s * 0.02], [d * s * 0.52, s * 0.02]], true);
      fillStroke(ctx, c, 1);
    }
  },
  buoy(ctx, s, c) {
    line(ctx, [[-s * 0.7, s * 0.7], [0, -s], [s * 0.7, s * 0.7]], true); fillStroke(ctx, c);
    ctx.fillStyle = '#efe3c2'; ctx.fillRect(-s * 0.42, s * 0.08, s * 0.84, s * 0.3);
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(-s * 0.42, s * 0.08, s * 0.84, s * 0.3);
    circ(ctx, 0, -s * 1.05, s * 0.16); fillStroke(ctx, '#e8c96a', 1);
  },
  gull(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-s * 0.55, 0, s * 0.58, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.55, 0, s * 0.58, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ell(ctx, 0, s * 0.12, s * 0.34, s * 0.2); fillStroke(ctx, '#efe3c2', 1.2);
    line(ctx, [[s * 0.3, s * 0.05], [s * 0.62, s * 0.16], [s * 0.3, s * 0.24]], true); fillStroke(ctx, '#c19a3d', 0.8);
    ctx.restore();
  },
  house(ctx, s, c) {
    ctx.fillStyle = '#efe3c2'; ctx.fillRect(-s * 0.75, -s * 0.05, s * 1.5, s * 0.95);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-s * 0.75, -s * 0.05, s * 1.5, s * 0.95);
    line(ctx, [[-s * 0.95, -s * 0.05], [0, -s * 0.85], [s * 0.95, -s * 0.05]], true); fillStroke(ctx, c);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-s * 0.18, s * 0.32, s * 0.36, s * 0.58);
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(-s * 0.18, s * 0.32, s * 0.36, s * 0.58);
    ctx.fillStyle = '#e8c96a';
    ctx.fillRect(-s * 0.58, s * 0.22, s * 0.3, s * 0.3); ctx.fillRect(s * 0.3, s * 0.22, s * 0.3, s * 0.3);
    ctx.strokeRect(-s * 0.58, s * 0.22, s * 0.3, s * 0.3); ctx.strokeRect(s * 0.3, s * 0.22, s * 0.3, s * 0.3);
  },
  cabin(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    DRAW.house(ctx, s, c);
    ctx.fillStyle = '#8a8f94'; ctx.fillRect(s * 0.42, -s * 0.95, s * 0.3, s * 0.55);
    ctx.strokeStyle = INK; ctx.strokeRect(s * 0.42, -s * 0.95, s * 0.3, s * 0.55);
    ctx.strokeStyle = 'rgba(91,102,112,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s * 0.57, -s);
    ctx.bezierCurveTo(s * 0.3, -s * 1.3, s * 0.85, -s * 1.45, s * 0.62, -s * 1.75); ctx.stroke();
    ctx.restore();
  },
  tower(ctx, s, c) {
    ctx.fillStyle = c; ctx.fillRect(-s * 0.45, -s * 0.7, s * 0.9, s * 1.7);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-s * 0.45, -s * 0.7, s * 0.9, s * 1.7);
    for (let i = -1; i <= 1; i++) { ctx.fillStyle = c; ctx.fillRect(i * s * 0.42 - s * 0.16, -s * 1.02, s * 0.32, s * 0.34); ctx.strokeStyle = INK; ctx.strokeRect(i * s * 0.42 - s * 0.16, -s * 1.02, s * 0.32, s * 0.34); }
    ctx.fillStyle = '#2c2418'; ctx.beginPath();
    ctx.arc(0, -s * 0.25, s * 0.2, Math.PI, 0); ctx.lineTo(s * 0.2, s * 0.15); ctx.lineTo(-s * 0.2, s * 0.15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8c96a'; ctx.fillRect(-s * 0.14, s * 0.45, s * 0.28, s * 0.34);
    ctx.strokeStyle = INK; ctx.strokeRect(-s * 0.14, s * 0.45, s * 0.28, s * 0.34);
  },
  church(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = '#efe3c2'; ctx.fillRect(-s * 0.9, -s * 0.1, s * 1.5, s * 1.1);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-s * 0.9, -s * 0.1, s * 1.5, s * 1.1);
    line(ctx, [[-s, -s * 0.1], [-s * 0.15, -s * 0.8], [s * 0.7, -s * 0.1]], true); fillStroke(ctx, c);
    ctx.fillStyle = '#efe3c2'; ctx.fillRect(s * 0.45, -s * 1.15, s * 0.55, s * 2.15);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(s * 0.45, -s * 1.15, s * 0.55, s * 2.15);
    line(ctx, [[s * 0.36, -s * 1.15], [s * 0.72, -s * 1.85], [s * 1.08, -s * 1.15]], true); fillStroke(ctx, c);
    circ(ctx, s * 0.72, -s * 0.72, s * 0.24); fillStroke(ctx, '#e8c96a', 1.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    line(ctx, [[s * 0.72, -s * 0.72], [s * 0.72, -s * 0.9]]); ctx.stroke();
    line(ctx, [[s * 0.72, -s * 0.72], [s * 0.86, -s * 0.64]]); ctx.stroke();
    ctx.fillStyle = '#33526e'; ctx.beginPath();
    ctx.arc(-s * 0.2, s * 0.35, s * 0.22, Math.PI, 0); ctx.lineTo(s * 0.02, s); ctx.lineTo(-s * 0.42, s); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  barrel(ctx, s, c) {
    ctx.beginPath(); ctx.moveTo(-s * 0.62, -s * 0.85);
    ctx.quadraticCurveTo(-s * 0.95, 0, -s * 0.62, s * 0.85);
    ctx.lineTo(s * 0.62, s * 0.85); ctx.quadraticCurveTo(s * 0.95, 0, s * 0.62, -s * 0.85);
    ctx.closePath(); fillStroke(ctx, c);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    for (const y of [-0.45, 0.45]) { ctx.beginPath(); ctx.moveTo(-s * 0.82, s * y); ctx.quadraticCurveTo(0, s * (y + 0.14), s * 0.82, s * y); ctx.stroke(); }
  },
  crate(ctx, s, c) {
    ctx.fillStyle = c; ctx.fillRect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6);
    ctx.strokeStyle = 'rgba(61,44,30,0.65)'; ctx.lineWidth = 1.1;
    for (const y of [-0.27, 0.27]) { line(ctx, [[-s * 0.8, s * y], [s * 0.8, s * y]]); ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    ctx.strokeRect(-s * 0.62, -s * 0.62, s * 1.24, s * 1.24);
  },
  lamp(ctx, s, c) {
    line(ctx, [[0, s], [0, -s * 0.4]]); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.save(); ctx.globalAlpha = 0.35; circ(ctx, 0, -s * 0.72, s * 0.85); ctx.fillStyle = '#e8c96a'; ctx.fill(); ctx.restore();
    circ(ctx, 0, -s * 0.72, s * 0.42); fillStroke(ctx, c);
    line(ctx, [[-s * 0.55, -s * 1.02], [0, -s * 1.4], [s * 0.55, -s * 1.02]], true); fillStroke(ctx, INK, 1);
    line(ctx, [[-s * 0.4, s], [s * 0.4, s]]); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  },
  fish(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.beginPath(); ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(-s * 0.2, -s * 0.7, s * 0.55, 0);
    ctx.quadraticCurveTo(-s * 0.2, s * 0.7, -s, 0); fillStroke(ctx, c);
    line(ctx, [[s * 0.5, 0], [s * 1.05, -s * 0.55], [s * 1.05, s * 0.55]], true); fillStroke(ctx, c);
    circ(ctx, -s * 0.62, -s * 0.12, s * 0.09); ctx.fillStyle = INK; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(-s * 0.35, 0, s * 0.34, -1, 1); ctx.stroke();
    ctx.restore();
  },
  pine(ctx, s, c) {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-s * 0.12, s * 0.55, s * 0.24, s * 0.45);
    for (let i = 0; i < 3; i++) {
      const w = s * (0.85 - i * 0.2), y = s * (0.62 - i * 0.52);
      line(ctx, [[-w, y], [0, y - s * 0.85], [w, y]], true); fillStroke(ctx, c, 1.3);
    }
  },
  tree(ctx, s, c) {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-s * 0.13, s * 0.2, s * 0.26, s * 0.8);
    ctx.strokeStyle = INK; ctx.strokeRect(-s * 0.13, s * 0.2, s * 0.26, s * 0.8);
    for (const [x, y, r] of [[-0.45, -0.25, 0.55], [0.45, -0.25, 0.55], [0, -0.65, 0.62], [0, -0.1, 0.6]]) {
      circ(ctx, x * s, y * s, r * s); fillStroke(ctx, c, 1.3);
    }
    ctx.fillStyle = '#a63d2f';
    for (const [x, y] of [[-0.4, -0.4], [0.35, -0.55], [0.05, -0.05], [-0.15, -0.8]]) { circ(ctx, x * s, y * s, s * 0.09); ctx.fill(); }
  },
  peak(ctx, s, c) {
    line(ctx, [[-s, s * 0.85], [-s * 0.25, -s * 0.9], [s * 0.35, s * 0.1], [s * 0.62, -s * 0.45], [s, s * 0.85]], true);
    fillStroke(ctx, c);
    line(ctx, [[-s * 0.25, -s * 0.9], [-s * 0.48, -s * 0.42], [-s * 0.25, -s * 0.55], [-s * 0.02, -s * 0.4]], true);
    fillStroke(ctx, '#f7f2df', 1.1);
    ctx.strokeStyle = 'rgba(61,44,30,0.55)'; ctx.lineWidth = 1.2;
    line(ctx, [[-s * 0.25, -s * 0.55], [-s * 0.1, s * 0.85]]); ctx.stroke();
    line(ctx, [[s * 0.35, s * 0.1], [s * 0.5, s * 0.85]]); ctx.stroke();
  },
  tent(ctx, s, c) {
    line(ctx, [[-s, s * 0.8], [0, -s * 0.85], [s, s * 0.8]], true); fillStroke(ctx, c);
    line(ctx, [[-s * 0.34, s * 0.8], [0, -s * 0.1], [s * 0.34, s * 0.8]], true); fillStroke(ctx, '#2c2418', 1.1);
    line(ctx, [[0, -s * 0.85], [s * 0.5, -s * 0.72], [0, -s * 0.58]], true); fillStroke(ctx, '#efe3c2', 1);
  },
  cairn(ctx, s, c) {
    for (const [y, w] of [[0.62, 0.95], [0.18, 0.72], [-0.24, 0.5], [-0.62, 0.3]]) {
      ell(ctx, 0, s * y, s * w, s * 0.3); fillStroke(ctx, c, 1.2);
    }
  },
  falls(ctx, s, c) {
    ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (const dx of [-0.5, -0.16, 0.16, 0.5]) {
      ctx.beginPath(); ctx.moveTo(dx * s, -s * 0.9);
      ctx.bezierCurveTo(dx * s * 1.3, -s * 0.2, dx * s * 0.7, s * 0.3, dx * s * 1.2, s * 0.8); ctx.stroke();
    }
    ell(ctx, 0, s * 0.9, s * 0.95, s * 0.24); fillStroke(ctx, c, 1.1);
  },
  rabbit(ctx, s, c) {
    ell(ctx, 0, s * 0.35, s * 0.78, s * 0.52); fillStroke(ctx, c);
    circ(ctx, s * 0.62, -s * 0.18, s * 0.42); fillStroke(ctx, c);
    for (const dx of [0.45, 0.78]) { ell(ctx, dx * s, -s * 0.95, s * 0.16, s * 0.55, dx - 0.6); fillStroke(ctx, c, 1.2); }
    circ(ctx, s * 0.74, -s * 0.26, s * 0.08); ctx.fillStyle = INK; ctx.fill();
    circ(ctx, -s * 0.78, s * 0.2, s * 0.24); fillStroke(ctx, '#efe3c2', 1);
  },
  goat(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ell(ctx, 0, 0, s * 0.85, s * 0.5); fillStroke(ctx, c);
    circ(ctx, s * 0.85, -s * 0.45, s * 0.36); fillStroke(ctx, c);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(s * 0.7, -s * 0.85, s * 0.34, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
    line(ctx, [[s * 1.05, -s * 0.2], [s * 0.95, s * 0.28]]); ctx.stroke();
    for (const dx of [-0.55, -0.25, 0.4, 0.65]) { line(ctx, [[dx * s, s * 0.4], [dx * s, s * 0.95]]); ctx.stroke(); }
    circ(ctx, s * 0.95, -s * 0.52, s * 0.08); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  },
  bridge(ctx, s, c) {
    ctx.beginPath(); ctx.arc(0, s * 0.55, s * 1.05, Math.PI, 0);
    ctx.lineTo(s * 1.05, s * 0.8); ctx.lineTo(-s * 1.05, s * 0.8); ctx.closePath(); fillStroke(ctx, c);
    ctx.beginPath(); ctx.arc(0, s * 0.8, s * 0.62, Math.PI, 0); ctx.closePath();
    fillStroke(ctx, '#7fa8a0', 1.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) { line(ctx, [[i * s * 0.3, s * 0.55 - Math.sqrt(Math.max(0, 1 - (i * 0.29) ** 2)) * s * 1.02], [i * s * 0.3, s * 0.55 - Math.sqrt(Math.max(0, 1 - (i * 0.29) ** 2)) * s * 1.02 - s * 0.28]]); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, s * 0.55, s * 1.22, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
  },
  camel(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ell(ctx, -s * 0.1, 0, s * 0.95, s * 0.5); fillStroke(ctx, '#c99a5b');
    ell(ctx, -s * 0.28, -s * 0.52, s * 0.42, s * 0.36); fillStroke(ctx, '#c99a5b');
    ctx.fillStyle = c; ctx.fillRect(-s * 0.62, -s * 0.62, s * 0.68, s * 0.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(-s * 0.62, -s * 0.62, s * 0.68, s * 0.5);
    ctx.strokeStyle = '#c99a5b'; ctx.lineWidth = s * 0.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.7, -s * 0.2); ctx.quadraticCurveTo(s * 1.05, -s * 0.75, s * 1.25, -s * 0.95); ctx.stroke();
    ell(ctx, s * 1.38, -s * 0.98, s * 0.34, s * 0.2, 0.3); fillStroke(ctx, '#c99a5b', 1.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    for (const dx of [-0.72, -0.4, 0.42, 0.7]) {
      ctx.beginPath(); ctx.moveTo(dx * s, s * 0.42);
      ctx.lineTo(dx * s + s * 0.08, s * 0.72); ctx.lineTo(dx * s, s); ctx.stroke();
    }
    circ(ctx, s * 1.42, -s * 1.05, s * 0.07); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  },
  palm(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = s * 0.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, s); ctx.quadraticCurveTo(s * 0.22, 0, s * 0.55, -s * 0.72); ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.05 + i * 0.15);
      ctx.beginPath(); ctx.moveTo(s * 0.55, -s * 0.72);
      ctx.quadraticCurveTo(s * 0.55 + Math.cos(a) * s * 0.85, -s * 0.72 - Math.sin(a) * s * 0.6,
        s * 0.55 + Math.cos(a) * s * 1.25, -s * 0.72 - Math.sin(a) * s * 0.25 + s * 0.35);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a5230';
    circ(ctx, s * 0.42, -s * 0.6, s * 0.14); ctx.fill(); circ(ctx, s * 0.68, -s * 0.58, s * 0.14); ctx.fill();
    ctx.restore();
  },
  cactus(ctx, s, c) {
    ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(-s * 0.26, -s, s * 0.52, s * 2, s * 0.26); ctx.fill(); ctx.stroke();
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.roundRect(d > 0 ? s * 0.26 : -s * 0.78, -s * (d > 0 ? 0.55 : 0.3), s * 0.52, s * 0.3, s * 0.15); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(d > 0 ? s * 0.52 : -s * 0.78, -s * (d > 0 ? 0.95 : 0.7), s * 0.28, s * 0.55, s * 0.14); ctx.fill(); ctx.stroke();
    }
    circ(ctx, 0, -s * 1.08, s * 0.16); fillStroke(ctx, '#c47b8a', 1);
  },
  well(ctx, s, c) {
    ctx.fillStyle = c; ctx.fillRect(-s * 0.8, s * 0.1, s * 1.6, s * 0.8);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-s * 0.8, s * 0.1, s * 1.6, s * 0.8);
    ell(ctx, 0, s * 0.1, s * 0.8, s * 0.24); fillStroke(ctx, '#33526e', 1.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    line(ctx, [[-s * 0.7, s * 0.1], [-s * 0.7, -s * 0.85]]); ctx.stroke();
    line(ctx, [[s * 0.7, s * 0.1], [s * 0.7, -s * 0.85]]); ctx.stroke();
    line(ctx, [[-s * 0.95, -s * 0.8], [0, -s * 1.3], [s * 0.95, -s * 0.8]], true); fillStroke(ctx, '#a63d2f', 1.2);
    line(ctx, [[0, -s * 0.85], [0, -s * 0.2]]); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-s * 0.2, -s * 0.2, s * 0.4, s * 0.34);
  },
  arch(ctx, s, c) {
    ctx.fillStyle = c;
    ctx.fillRect(-s * 0.95, -s * 0.9, s * 0.42, s * 1.85);
    ctx.fillRect(s * 0.53, -s * 0.9, s * 0.42, s * 1.85);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.strokeRect(-s * 0.95, -s * 0.9, s * 0.42, s * 1.85);
    ctx.strokeRect(s * 0.53, -s * 0.9, s * 0.42, s * 1.85);
    ctx.beginPath(); ctx.arc(0, -s * 0.25, s * 0.95, Math.PI, 0);
    ctx.lineTo(s * 0.53, -s * 0.25); ctx.arc(0, -s * 0.25, s * 0.53, 0, Math.PI, true);
    ctx.closePath(); fillStroke(ctx, c);
    ctx.strokeStyle = 'rgba(61,44,30,0.5)'; ctx.lineWidth = 1;
    for (const y of [-0.4, 0.1, 0.6]) { line(ctx, [[-s * 0.95, s * y], [-s * 0.53, s * y]]); ctx.stroke(); line(ctx, [[s * 0.53, s * y], [s * 0.95, s * y]]); ctx.stroke(); }
  },
  jar(ctx, s, c) {
    ctx.beginPath(); ctx.moveTo(-s * 0.34, -s * 0.95); ctx.lineTo(s * 0.34, -s * 0.95);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.2, s * 0.62, s * 0.6);
    ctx.quadraticCurveTo(s * 0.4, s, 0, s); ctx.quadraticCurveTo(-s * 0.4, s, -s * 0.62, s * 0.6);
    ctx.quadraticCurveTo(-s * 0.85, -s * 0.2, -s * 0.34, -s * 0.95); fillStroke(ctx, c);
    ctx.strokeStyle = '#efe3c2'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-s * 0.66, s * 0.05); ctx.quadraticCurveTo(0, s * 0.3, s * 0.66, s * 0.05); ctx.stroke();
  },
  scorpion(ctx, s, c) {
    ell(ctx, 0, s * 0.25, s * 0.72, s * 0.42); fillStroke(ctx, c);
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.6, s * 0.1);
    ctx.quadraticCurveTo(-s * 1.25, -s * 0.5, -s * 0.75, -s * 1.0); ctx.stroke();
    line(ctx, [[-s * 0.75, -s * 1.0], [-s * 0.45, -s * 0.72], [-s * 0.95, -s * 0.66]], true); fillStroke(ctx, c, 1);
    for (const d of [-1, 1]) {
      circ(ctx, s * 0.85, s * 0.25 + d * s * 0.42, s * 0.3); fillStroke(ctx, c, 1.1);
      ctx.strokeStyle = c; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { line(ctx, [[-s * 0.2 + i * s * 0.35, s * 0.55], [-s * 0.45 + i * s * 0.4, s * 0.95]]); ctx.stroke(); }
    }
  },
  bones(ctx, s, c) {
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.24; ctx.lineCap = 'round';
    for (const [x1, y1, x2, y2] of [[-0.8, 0.5, 0.7, -0.4], [-0.7, -0.45, 0.8, 0.5]]) {
      line(ctx, [[x1 * s, y1 * s], [x2 * s, y2 * s]]); ctx.stroke();
      for (const [x, y] of [[x1, y1], [x2, y2]]) { circ(ctx, x * s, y * s, s * 0.22); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = s * 0.24; }
    }
    circ(ctx, 0, -s * 0.62, s * 0.4); fillStroke(ctx, c, 1.2);
    circ(ctx, -s * 0.15, -s * 0.66, s * 0.1); ctx.fillStyle = INK; ctx.fill();
    circ(ctx, s * 0.15, -s * 0.66, s * 0.1); ctx.fill();
  },
  dome(ctx, s, c) {
    ctx.fillStyle = '#efe3c2'; ctx.fillRect(-s * 0.95, s * 0.25, s * 1.9, s * 0.75);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-s * 0.95, s * 0.25, s * 1.9, s * 0.75);
    ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.95, Math.PI, 0); ctx.closePath(); fillStroke(ctx, c);
    ctx.save(); ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.95, Math.PI, 0); ctx.clip();
    ctx.fillStyle = '#2c2418'; ctx.fillRect(s * 0.18, -s * 0.8, s * 0.34, s * 1.05); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    line(ctx, [[s * 0.18, -s * 0.68], [s * 0.52, -s * 0.68]]); ctx.stroke();
    ctx.fillStyle = '#e8c96a'; ctx.fillRect(-s * 0.55, s * 0.5, s * 0.3, s * 0.34);
    ctx.strokeRect(-s * 0.55, s * 0.5, s * 0.3, s * 0.34);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(s * 0.28, s * 0.45, s * 0.36, s * 0.55);
  },
  telescope(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.save(); ctx.rotate(-0.62);
    ctx.fillStyle = c; ctx.fillRect(-s * 0.25, -s * 0.2, s * 1.65, s * 0.4);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.strokeRect(-s * 0.25, -s * 0.2, s * 1.65, s * 0.4);
    ctx.fillStyle = '#33526e'; ctx.fillRect(s * 1.18, -s * 0.26, s * 0.24, s * 0.52);
    ctx.strokeRect(s * 1.18, -s * 0.26, s * 0.24, s * 0.52);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    line(ctx, [[0, s * 0.15], [-s * 0.62, s * 1.05]]); ctx.stroke();
    line(ctx, [[0, s * 0.15], [s * 0.62, s * 1.05]]); ctx.stroke();
    line(ctx, [[0, s * 0.15], [0, s * 1.05]]); ctx.stroke();
    circ(ctx, 0, s * 0.12, s * 0.16); fillStroke(ctx, '#a63d2f', 1);
    ctx.restore();
  },
  planet(ctx, s, c) {
    circ(ctx, 0, 0, s * 0.72); fillStroke(ctx, c);
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#efe3c2';
    ell(ctx, -s * 0.2, -s * 0.25, s * 0.42, s * 0.18); ctx.fill(); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ell(ctx, 0, s * 0.12, s * 1.3, s * 0.34, -0.22); ctx.stroke();
    ctx.strokeStyle = '#c19a3d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 1.3, s * 0.34, -0.22, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
  },
  comet(ctx, s, c) {
    ctx.strokeStyle = 'rgba(193,154,61,0.85)'; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.lineWidth = 2.6 - Math.abs(i) * 0.5;
      ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.1);
      ctx.quadraticCurveTo(-s * 0.7, -s * 0.5 + i * s * 0.22, -s * 1.5, -s * 0.95 + i * s * 0.3); ctx.stroke();
    }
    circ(ctx, s * 0.42, s * 0.18, s * 0.42); fillStroke(ctx, c);
    circ(ctx, s * 0.3, s * 0.05, s * 0.1); ctx.fillStyle = 'rgba(61,44,30,0.4)'; ctx.fill();
  },
  owl(ctx, s, c) {
    ell(ctx, 0, s * 0.15, s * 0.68, s * 0.85); fillStroke(ctx, c);
    line(ctx, [[-s * 0.55, -s * 0.55], [-s * 0.3, -s * 0.95], [-s * 0.05, -s * 0.6]], true); fillStroke(ctx, c, 1.1);
    line(ctx, [[s * 0.55, -s * 0.55], [s * 0.3, -s * 0.95], [s * 0.05, -s * 0.6]], true); fillStroke(ctx, c, 1.1);
    for (const d of [-1, 1]) {
      circ(ctx, d * s * 0.3, -s * 0.28, s * 0.27); fillStroke(ctx, '#efe3c2', 1.1);
      circ(ctx, d * s * 0.3, -s * 0.28, s * 0.11); ctx.fillStyle = INK; ctx.fill();
    }
    line(ctx, [[-s * 0.12, -s * 0.02], [s * 0.12, -s * 0.02], [0, s * 0.18]], true); fillStroke(ctx, '#c19a3d', 0.8);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    for (const y of [0.42, 0.62]) { ctx.beginPath(); ctx.arc(0, s * y, s * 0.34, 0.3, Math.PI - 0.3); ctx.stroke(); }
  },
  cat(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ell(ctx, 0, s * 0.4, s * 0.72, s * 0.55); fillStroke(ctx, c);
    circ(ctx, s * 0.55, -s * 0.3, s * 0.44); fillStroke(ctx, c);
    for (const dx of [0.28, 0.82]) {
      line(ctx, [[dx * s - s * 0.16, -s * 0.62], [dx * s, -s * 1.02], [dx * s + s * 0.18, -s * 0.6]], true);
      fillStroke(ctx, c, 1.1);
    }
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.65, s * 0.55);
    ctx.quadraticCurveTo(-s * 1.25, s * 0.3, -s * 1.1, -s * 0.45); ctx.stroke();
    circ(ctx, s * 0.68, -s * 0.36, s * 0.08); ctx.fillStyle = '#e8c96a'; ctx.fill();
    ctx.restore();
  },
  flower(ctx, s, c) {
    ctx.strokeStyle = '#5a7247'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, s * 0.3); ctx.quadraticCurveTo(s * 0.15, s * 0.8, 0, s * 1.15); ctx.stroke();
    ell(ctx, s * 0.34, s * 0.82, s * 0.34, s * 0.15, -0.5); fillStroke(ctx, '#5a7247', 1.1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ell(ctx, Math.cos(a) * s * 0.55, -s * 0.25 + Math.sin(a) * s * 0.55, s * 0.42, s * 0.24, a);
      fillStroke(ctx, c, 1.2);
    }
    circ(ctx, 0, -s * 0.25, s * 0.34); fillStroke(ctx, '#c19a3d', 1.2);
    ctx.fillStyle = INK;
    for (const [x, y] of [[-0.14, -0.36], [0.14, -0.36], [0, -0.14]]) { circ(ctx, x * s, y * s, s * 0.05); ctx.fill(); }
  },
  tulip(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.strokeStyle = '#5a7247'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, s * 0.25); ctx.quadraticCurveTo(-s * 0.12, s * 0.8, 0, s * 1.15); ctx.stroke();
    ell(ctx, -s * 0.38, s * 0.8, s * 0.4, s * 0.16, 0.55); fillStroke(ctx, '#5a7247', 1.1);
    ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.75);
    ctx.lineTo(-s * 0.2, -s * 0.42); ctx.lineTo(0, -s * 0.85); ctx.lineTo(s * 0.2, -s * 0.42); ctx.lineTo(s * 0.55, -s * 0.75);
    ctx.quadraticCurveTo(s * 0.6, s * 0.3, 0, s * 0.38);
    ctx.quadraticCurveTo(-s * 0.6, s * 0.3, -s * 0.55, -s * 0.75); fillStroke(ctx, c);
    ctx.strokeStyle = 'rgba(61,44,30,0.45)'; ctx.lineWidth = 1.2;
    line(ctx, [[0, -s * 0.8], [0, s * 0.34]]); ctx.stroke();
    ctx.restore();
  },
  butterfly(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    for (const d of [-1, 1]) {
      ell(ctx, d * s * 0.55, -s * 0.38, s * 0.58, s * 0.42, d * -0.5); fillStroke(ctx, c, 1.2);
      ell(ctx, d * s * 0.48, s * 0.42, s * 0.46, s * 0.36, d * 0.5); fillStroke(ctx, c, 1.2);
      circ(ctx, d * s * 0.62, -s * 0.42, s * 0.14); fillStroke(ctx, '#efe3c2', 0.8);
    }
    ell(ctx, 0, 0, s * 0.16, s * 0.72); fillStroke(ctx, INK, 1);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, -s * 0.65);
      ctx.quadraticCurveTo(d * s * 0.4, -s * 1.05, d * s * 0.62, -s * 1.0); ctx.stroke();
      circ(ctx, d * s * 0.64, -s * 1.0, s * 0.08); ctx.fillStyle = INK; ctx.fill();
    }
    ctx.restore();
  },
  bee(ctx, s, c) {
    ell(ctx, 0, s * 0.15, s * 0.72, s * 0.52); fillStroke(ctx, c);
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, s * 0.15, s * 0.72, s * 0.52, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = INK;
    ctx.fillRect(-s * 0.18, -s * 0.5, s * 0.24, s * 1.3);
    ctx.fillRect(s * 0.3, -s * 0.5, s * 0.24, s * 1.3); ctx.restore();
    ell(ctx, -s * 0.25, -s * 0.5, s * 0.5, s * 0.26, -0.45); fillStroke(ctx, 'rgba(239,227,194,0.85)', 1.1);
    ell(ctx, s * 0.35, -s * 0.52, s * 0.44, s * 0.24, 0.4); fillStroke(ctx, 'rgba(239,227,194,0.85)', 1.1);
    circ(ctx, -s * 0.55, s * 0.05, s * 0.09); ctx.fillStyle = INK; ctx.fill();
  },
  snail(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.beginPath(); ctx.moveTo(-s * 0.9, s * 0.72);
    ctx.quadraticCurveTo(s * 0.6, s * 0.45, s * 0.95, s * 0.1);
    ctx.quadraticCurveTo(s * 1.05, s * 0.72, s * 0.6, s * 0.78);
    ctx.lineTo(-s * 0.9, s * 0.78); ctx.closePath(); fillStroke(ctx, '#c9b18a');
    circ(ctx, -s * 0.28, -s * 0.05, s * 0.68); fillStroke(ctx, c);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-s * 0.28, -s * 0.05, s * 0.44, 0, Math.PI * 1.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(-s * 0.28, -s * 0.05, s * 0.22, 0, Math.PI * 1.7); ctx.stroke();
    for (const dx of [0.72, 0.95]) {
      line(ctx, [[dx * s, s * 0.05], [dx * s + s * 0.12, -s * 0.55]]); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      circ(ctx, dx * s + s * 0.13, -s * 0.6, s * 0.09); ctx.fillStyle = INK; ctx.fill();
    }
    ctx.restore();
  },
  mushroom(ctx, s, c) {
    ctx.fillStyle = '#efe3c2'; ctx.fillRect(-s * 0.3, 0, s * 0.6, s * 0.9);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.strokeRect(-s * 0.3, 0, s * 0.6, s * 0.9);
    ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.95, Math.PI, 0); ctx.closePath(); fillStroke(ctx, c);
    ctx.fillStyle = '#efe3c2';
    for (const [x, y, r] of [[-0.45, -0.35, 0.16], [0.1, -0.62, 0.2], [0.55, -0.28, 0.13]]) {
      circ(ctx, x * s, y * s, r * s); ctx.fill();
    }
  },
  fern(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      const bend = i * s * 0.34;
      ctx.beginPath(); ctx.moveTo(0, s * 0.95);
      ctx.quadraticCurveTo(bend * 0.4, -s * 0.2, bend, -s * (1.05 - Math.abs(i) * 0.13)); ctx.stroke();
      for (let j = 1; j <= 4; j++) {
        const t = j / 5, x = bend * t * t, y = s * 0.95 - t * s * 1.9;
        line(ctx, [[x, y], [x - s * 0.22 * (1 - t), y - s * 0.1]]); ctx.stroke();
        line(ctx, [[x, y], [x + s * 0.22 * (1 - t), y - s * 0.1]]); ctx.stroke();
      }
    }
    ctx.restore();
  },
  frog(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ell(ctx, 0, s * 0.3, s * 0.85, s * 0.58); fillStroke(ctx, c);
    for (const d of [-1, 1]) {
      circ(ctx, d * s * 0.42, -s * 0.38, s * 0.3); fillStroke(ctx, c, 1.2);
      circ(ctx, d * s * 0.42, -s * 0.42, s * 0.13); fillStroke(ctx, '#efe3c2', 0.8);
      circ(ctx, d * s * 0.42, -s * 0.42, s * 0.06); ctx.fillStyle = INK; ctx.fill();
      ell(ctx, d * s * 0.85, s * 0.78, s * 0.34, s * 0.16, d * 0.4); fillStroke(ctx, c, 1.1);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, s * 0.18, s * 0.45, 0.35, Math.PI - 0.35); ctx.stroke();
    ctx.restore();
  },
  leaf(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1); ctx.rotate(-0.6);
    ctx.beginPath(); ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.1, 0, s);
    ctx.quadraticCurveTo(-s * 0.85, -s * 0.1, 0, -s); fillStroke(ctx, c, 1.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    line(ctx, [[0, -s * 0.9], [0, s * 0.95]]); ctx.stroke();
    ctx.restore();
  },
  fountain(ctx, s, c) {
    ell(ctx, 0, s * 0.62, s * 1.05, s * 0.34); fillStroke(ctx, '#8a8f94');
    ell(ctx, 0, s * 0.55, s * 0.88, s * 0.25); fillStroke(ctx, c, 1.1);
    ctx.fillStyle = '#8a8f94'; ctx.fillRect(-s * 0.14, -s * 0.35, s * 0.28, s * 0.95);
    ctx.strokeStyle = INK; ctx.strokeRect(-s * 0.14, -s * 0.35, s * 0.28, s * 0.95);
    ell(ctx, 0, -s * 0.42, s * 0.5, s * 0.17); fillStroke(ctx, c, 1.1);
    ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const d of [-1, -0.45, 0, 0.45, 1]) {
      ctx.beginPath(); ctx.moveTo(0, -s * 0.85);
      ctx.quadraticCurveTo(d * s * 0.7, -s * 1.15, d * s * 0.85, s * 0.45); ctx.stroke();
    }
    circ(ctx, 0, -s * 0.92, s * 0.13); fillStroke(ctx, '#c19a3d', 1);
  },
  cart(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = c; ctx.fillRect(-s * 0.95, -s * 0.45, s * 1.7, s * 0.72);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.strokeRect(-s * 0.95, -s * 0.45, s * 1.7, s * 0.72);
    ctx.strokeStyle = 'rgba(61,44,30,0.6)'; ctx.lineWidth = 1.1;
    for (const dx of [-0.5, 0, 0.5]) { line(ctx, [[dx * s, -s * 0.45], [dx * s, s * 0.27]]); ctx.stroke(); }
    ctx.fillStyle = '#c19a3d';
    for (const dx of [-0.55, -0.1, 0.38]) { circ(ctx, dx * s, -s * 0.58, s * 0.3); fillStroke(ctx, '#c19a3d', 1.1); }
    for (const dx of [-0.6, 0.55]) {
      circ(ctx, dx * s, s * 0.62, s * 0.4); fillStroke(ctx, '#7a5230', 1.3);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI;
        line(ctx, [[dx * s - Math.cos(a) * s * 0.36, s * 0.62 - Math.sin(a) * s * 0.36],
          [dx * s + Math.cos(a) * s * 0.36, s * 0.62 + Math.sin(a) * s * 0.36]]); ctx.stroke();
      }
    }
    line(ctx, [[s * 0.75, s * 0.1], [s * 1.35, s * 0.55]]); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  },
  heron(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ell(ctx, -s * 0.1, 0, s * 0.85, s * 0.45, -0.15); fillStroke(ctx, c);
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.26; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.6, -s * 0.2);
    ctx.bezierCurveTo(s * 1.05, -s * 0.55, s * 0.75, -s * 0.95, s * 1.05, -s * 1.1); ctx.stroke();
    circ(ctx, s * 1.12, -s * 1.12, s * 0.24); fillStroke(ctx, c, 1.1);
    line(ctx, [[s * 1.3, -s * 1.12], [s * 1.85, -s * 0.98], [s * 1.3, -s * 0.94]], true); fillStroke(ctx, '#c19a3d', 0.8);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    line(ctx, [[-s * 0.15, s * 0.4], [-s * 0.15, s * 1.1]]); ctx.stroke();
    line(ctx, [[s * 0.25, s * 0.38], [s * 0.45, s * 0.72], [s * 0.3, s * 1.02]]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.85, -s * 0.15); ctx.lineTo(-s * 1.35, s * 0.18); ctx.lineTo(-s * 0.7, s * 0.3); ctx.closePath();
    fillStroke(ctx, c, 1.1);
    ctx.restore();
  },
  windmill(ctx, s, c) {
    line(ctx, [[-s * 0.62, s], [-s * 0.34, -s * 0.55], [s * 0.34, -s * 0.55], [s * 0.62, s]], true);
    fillStroke(ctx, c);
    line(ctx, [[-s * 0.5, -s * 0.55], [0, -s * 1.0], [s * 0.5, -s * 0.55]], true); fillStroke(ctx, '#a63d2f', 1.2);
    ctx.save(); ctx.translate(0, -s * 0.62); ctx.rotate(0.5);
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate((i / 4) * Math.PI * 2);
      ctx.fillStyle = '#efe3c2'; ctx.fillRect(0, -s * 0.95, s * 0.34, s * 0.95);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(0, -s * 0.95, s * 0.34, s * 0.95);
      ctx.restore();
    }
    ctx.restore();
    circ(ctx, 0, -s * 0.62, s * 0.14); fillStroke(ctx, INK, 1);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-s * 0.18, s * 0.45, s * 0.36, s * 0.55);
    ctx.strokeStyle = INK; ctx.strokeRect(-s * 0.18, s * 0.45, s * 0.36, s * 0.55);
  },
  duck(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ell(ctx, 0, s * 0.25, s * 0.9, s * 0.52); fillStroke(ctx, c);
    circ(ctx, s * 0.72, -s * 0.42, s * 0.42); fillStroke(ctx, '#2e6f6a');
    ell(ctx, s * 1.18, -s * 0.34, s * 0.34, s * 0.16); fillStroke(ctx, '#c19a3d', 1);
    ctx.beginPath(); ctx.arc(-s * 0.1, s * 0.18, s * 0.48, Math.PI * 0.95, Math.PI * 1.85);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    line(ctx, [[-s * 0.85, s * 0.05], [-s * 1.3, -s * 0.3], [-s * 0.75, s * 0.42]], true); fillStroke(ctx, c, 1.1);
    circ(ctx, s * 0.82, -s * 0.5, s * 0.08); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  },
  seal(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.beginPath(); ctx.moveTo(-s * 1.05, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.4, -s * 0.35, s * 0.45, -s * 0.42);
    ctx.quadraticCurveTo(s * 1.0, -s * 0.4, s * 1.0, s * 0.05);
    ctx.quadraticCurveTo(s * 0.9, s * 0.6, s * 0.2, s * 0.68);
    ctx.lineTo(-s * 0.7, s * 0.68); ctx.closePath(); fillStroke(ctx, c);
    circ(ctx, s * 0.78, -s * 0.38, s * 0.34); fillStroke(ctx, c);
    ell(ctx, s * 0.28, s * 0.62, s * 0.42, s * 0.16, 0.35); fillStroke(ctx, c, 1.1);
    line(ctx, [[-s * 0.95, s * 0.5], [-s * 1.4, s * 0.2], [-s * 1.32, s * 0.72]], true); fillStroke(ctx, c, 1.1);
    circ(ctx, s * 0.88, -s * 0.46, s * 0.07); ctx.fillStyle = INK; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1;
    for (const dy of [-0.28, -0.18]) { line(ctx, [[s * 1.05, s * dy], [s * 1.38, s * (dy - 0.06)]]); ctx.stroke(); }
    ctx.restore();
  },
  wreck(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1); ctx.rotate(0.16);
    ctx.beginPath(); ctx.moveTo(-s, -s * 0.1); ctx.lineTo(s * 0.9, -s * 0.3);
    ctx.lineTo(s * 0.6, s * 0.55); ctx.lineTo(-s * 0.55, s * 0.6); ctx.closePath(); fillStroke(ctx, c);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    line(ctx, [[-s * 0.1, -s * 0.2], [-s * 0.45, -s * 1.15]]); ctx.stroke();
    line(ctx, [[-s * 0.45, -s * 1.15], [s * 0.35, -s * 0.75], [-s * 0.28, -s * 0.55]], true);
    fillStroke(ctx, 'rgba(239,227,194,0.85)', 1.1);
    ctx.strokeStyle = 'rgba(61,44,30,0.6)'; ctx.lineWidth = 1.2;
    for (const y of [0.05, 0.3]) { line(ctx, [[-s * 0.85, s * y], [s * 0.75, s * (y - 0.15)]]); ctx.stroke(); }
    ctx.restore();
  },
  crab(ctx, s, c) {
    ell(ctx, 0, s * 0.15, s * 0.8, s * 0.55); fillStroke(ctx, c);
    for (const d of [-1, 1]) {
      circ(ctx, d * s * 1.0, -s * 0.42, s * 0.42); fillStroke(ctx, c, 1.2);
      line(ctx, [[d * s * 1.0, -s * 0.42], [d * s * 1.42, -s * 0.85], [d * s * 1.28, -s * 0.3]], true); fillStroke(ctx, c, 1);
      ctx.strokeStyle = c; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(d * s * 0.65, s * (0.3 + i * 0.18));
        ctx.quadraticCurveTo(d * s * 1.25, s * (0.35 + i * 0.22), d * s * 1.4, s * (0.75 + i * 0.16)); ctx.stroke();
      }
      line(ctx, [[d * s * 0.25, -s * 0.35], [d * s * 0.32, -s * 0.75]]); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
      circ(ctx, d * s * 0.33, -s * 0.8, s * 0.13); fillStroke(ctx, '#efe3c2', 0.9);
      circ(ctx, d * s * 0.33, -s * 0.8, s * 0.06); ctx.fillStyle = INK; ctx.fill();
    }
  },
  stall(ctx, s, c) {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-s * 0.85, s * 0.05, s * 1.7, s * 0.85);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.strokeRect(-s * 0.85, s * 0.05, s * 1.7, s * 0.85);
    for (const [dx, col] of [[-0.55, '#c19a3d'], [-0.12, '#a63d2f'], [0.32, '#5a7247']]) {
      circ(ctx, dx * s, -s * 0.08, s * 0.26); fillStroke(ctx, col, 1.1);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    line(ctx, [[-s * 0.85, s * 0.05], [-s * 0.85, -s * 0.55]]); ctx.stroke();
    line(ctx, [[s * 0.85, s * 0.05], [s * 0.85, -s * 0.55]]); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const x = -s * 1.05 + i * s * 0.42;
      ctx.beginPath(); ctx.moveTo(x, -s * 0.5); ctx.lineTo(x + s * 0.21, -s * 1.0); ctx.lineTo(x + s * 0.42, -s * 0.5);
      ctx.quadraticCurveTo(x + s * 0.21, -s * 0.32, x, -s * 0.5); ctx.closePath();
      fillStroke(ctx, i % 2 ? '#efe3c2' : c, 1.1);
    }
  },
  horse(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ell(ctx, 0, 0, s * 0.95, s * 0.5); fillStroke(ctx, c);
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.42; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.75, -s * 0.25); ctx.quadraticCurveTo(s * 1.1, -s * 0.8, s * 1.3, -s * 0.95); ctx.stroke();
    ell(ctx, s * 1.48, -s * 0.92, s * 0.42, s * 0.22, 0.45); fillStroke(ctx, c, 1.2);
    ctx.strokeStyle = INK; ctx.lineWidth = s * 0.18;
    ctx.beginPath(); ctx.moveTo(s * 0.62, -s * 0.5); ctx.quadraticCurveTo(s * 0.95, -s * 0.95, s * 1.22, -s * 1.12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.92, -s * 0.3); ctx.quadraticCurveTo(-s * 1.3, s * 0.25, -s * 1.15, s * 0.8); ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.2;
    for (const dx of [-0.68, -0.38, 0.45, 0.72]) { line(ctx, [[dx * s, s * 0.4], [dx * s, s * 1.02]]); ctx.stroke(); }
    ctx.fillStyle = '#2e6f6a'; ctx.fillRect(-s * 0.34, -s * 0.52, s * 0.68, s * 0.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(-s * 0.34, -s * 0.52, s * 0.68, s * 0.5);
    circ(ctx, s * 1.5, -s * 1.02, s * 0.07); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  },
  dog(ctx, s, c, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ell(ctx, 0, s * 0.15, s * 0.85, s * 0.48); fillStroke(ctx, c);
    circ(ctx, s * 0.85, -s * 0.35, s * 0.42); fillStroke(ctx, c);
    ell(ctx, s * 0.62, -s * 0.62, s * 0.18, s * 0.42, 0.35); fillStroke(ctx, '#7a5230', 1.1);
    ell(ctx, s * 1.25, -s * 0.22, s * 0.3, s * 0.18); fillStroke(ctx, c, 1.1);
    circ(ctx, s * 1.48, -s * 0.28, s * 0.09); ctx.fillStyle = INK; ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.8, 0); ctx.quadraticCurveTo(-s * 1.25, -s * 0.45, -s * 1.15, -s * 0.85); ctx.stroke();
    for (const dx of [-0.55, -0.25, 0.45, 0.7]) { line(ctx, [[dx * s, s * 0.5], [dx * s, s * 1.0]]); ctx.stroke(); }
    circ(ctx, s * 0.92, -s * 0.45, s * 0.08); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  },
};

export function drawPart(ctx, part) {
  const fn = DRAW[part.kind] || DRAW.dot;
  ctx.save();
  ctx.translate(part.x, part.y);
  // soft ink shadow so parts sit on the sheet
  if (!part.filler && part.s >= 14) {
    ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = '#3d2c1e';
    ell(ctx, 2, part.s * 0.92, part.s * 0.85, part.s * 0.2); ctx.fill(); ctx.restore();
  }
  fn(ctx, part.s, part.c, part.flip);
  ctx.restore();
}

// One full plate. opts: { rings:[{x,y,r,colour}], wrongs:[{x,y,age}], hint, crosshair, dim }
export function drawPlate(ctx, scene, parts, opts = {}) {
  ctx.clearRect(0, 0, SHEET_W, SHEET_H);
  parchment(ctx, scene);
  background(ctx, scene);
  route(ctx, scene);
  const sorted = [...parts].sort((a, b) => (a.filler === b.filler ? a.y - b.y : a.filler ? -1 : 1));
  for (const part of sorted) drawPart(ctx, part);
  labels(ctx, scene);
  frame(ctx);

  if (opts.hint) {
    const { x, y, stage } = opts.hint;
    ctx.save();
    if (stage === 0) { // zone: quadrant wash
      const qx = x < 300 ? 17 : 300, qy = y < 225 ? 17 : 225;
      ctx.fillStyle = 'rgba(193,154,61,0.20)'; ctx.fillRect(qx, qy, 283, 208);
      ctx.strokeStyle = '#a63d2f'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.strokeRect(qx, qy, 283, 208);
    } else {
      const r = stage === 1 ? 96 : 34;
      ctx.strokeStyle = '#a63d2f'; ctx.lineWidth = 3; ctx.setLineDash(stage === 1 ? [10, 7] : []);
      circ(ctx, x, y, r); ctx.stroke();
      ctx.fillStyle = 'rgba(193,154,61,0.14)'; circ(ctx, x, y, r); ctx.fill();
    }
    ctx.restore();
  }
  for (const ring of opts.rings || []) {
    ctx.save();
    ctx.strokeStyle = ring.colour; ctx.lineWidth = 3.4;
    circ(ctx, ring.x, ring.y, ring.r); ctx.stroke();
    ctx.strokeStyle = 'rgba(247,242,223,0.9)'; ctx.lineWidth = 1.2;
    circ(ctx, ring.x, ring.y, ring.r + 3.4); ctx.stroke();
    // wax-seal tick at top of ring
    circ(ctx, ring.x, ring.y - ring.r, 6); ctx.fillStyle = '#a63d2f'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#efe3c2'; ctx.font = `700 8px ${SERIF}`; ctx.textAlign = 'center';
    ctx.fillText('✓', ring.x, ring.y - ring.r + 2.8);
    ctx.restore();
  }
  for (const w of opts.wrongs || []) {
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - (w.age || 0));
    ctx.strokeStyle = '#b02a1e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    line(ctx, [[w.x - 11, w.y - 11], [w.x + 11, w.y + 11]]); ctx.stroke();
    line(ctx, [[w.x + 11, w.y - 11], [w.x - 11, w.y + 11]]); ctx.stroke();
    ctx.restore();
  }
  if (opts.crosshair) {
    const { x, y } = opts.crosshair;
    ctx.save(); ctx.strokeStyle = '#a63d2f'; ctx.lineWidth = 2;
    circ(ctx, x, y, 17); ctx.stroke();
    for (const [dx, dy] of [[-26, 0], [26, 0], [0, -26], [0, 26]]) {
      line(ctx, [[x + dx * 0.62, y + dy * 0.62], [x + dx, y + dy]]); ctx.stroke();
    }
    ctx.restore();
  }
  if (opts.dim) { ctx.fillStyle = 'rgba(44,34,24,0.30)'; ctx.fillRect(0, 0, SHEET_W, SHEET_H); }
}
