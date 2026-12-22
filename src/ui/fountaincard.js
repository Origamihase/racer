// Gezeichnete Karte einer BrunnenTV-Folge, wo kein Standbild gespeichert ist (Album, Abspann): Himmel, eine Häuserzeile
// in den Farben des Orts, Pflaster und der Brunnen der Folge von vorn – in der Gestalt und den Steinfarben seiner Art
// (world/kit/layout.js, gebaut in world/kit/fountains.js) –, unten der Ort, oben rechts die Nummer der Folge. Zwei
// Karten sehen nur gleich aus, wenn Art, Ort und Nummer gleich sind.

import { MODELLSTADT } from '../world/kit/ortsprofil.js';
import { vorOrt } from '../ortsform.js';

export const CARD = { w: 288, h: 162 };

const WATER = '#45bdda';
const JET = 'rgba(238, 249, 255, 0.95)';
const GOLD = '#f0c04a';
const WOOD = '#8a5a3c';
const GREEN = '#5fb84a';
const PATINA = '#78ab8f';
const INK = '#0e3a63';
const CAST = '#3f6b4f';
const AZUL = '#2f6fb8';
const TERRA = '#d28a5c';
const BAMBOO = '#b8c46a';
const COPPER = '#7fc4ae';
const FONT = '"Trebuchet MS", "Segoe UI", "DejaVu Sans", Arial, sans-serif';
// Stein und Gestalt je Art (wie die Bausteine: Sandstein, roter Sandstein, Kalkstein, Feldstein, Granit, Basalt)
const LOOK = {
  fountainTrough: { stone: '#e8cfa0', shape: 'trough' },
  fountainWell: { stone: '#aea18f', shape: 'well' },
  fountainFrog: { stone: '#ddd3be', shape: 'frog' },
  fountainGoose: { stone: '#d5a48e', shape: 'goose' },
  fountainFish: { stone: '#b0b2b2', shape: 'fish' },
  fountainLion: { stone: '#ddc192', shape: 'lion' },
  fountainMarket: { stone: '#e8cfa0', shape: 'market' },
  fountainCube: { stone: '#66717d', shape: 'cube' },
  fountainBowls: { stone: '#c98a6e', shape: 'bowls' },
  fountainRing: { stone: '#ddd3be', shape: 'ring' },
  fountainJets: { stone: '#d3cbbd', shape: 'jets' },
  fountainPond: { stone: '#bdb3a2', shape: 'pond' },
  fountainGrand: { stone: '#efddbc', shape: 'grand' },
  fountainOrigin: { stone: '#e4dfd4', shape: 'origin' },
  fountainBoss: { stone: '#eed9b8', shape: 'boss' },
  fountainGothic: { stone: '#efdcb4', shape: 'gothic' },
  fountainPump: { stone: '#8f959b', shape: 'pump' },
  fountainSphere: { stone: '#66717d', shape: 'sphere' },
  fountainCascade: { stone: '#f0e0c0', shape: 'cascade' },
  fountainObelisk: { stone: '#ebe0c8', shape: 'obelisk' },
  fountainPilz: { stone: '#c9c2b2', shape: 'pilz' },
  fountainWood: { stone: '#9a6a44', shape: 'wood' },
  fountainTempel: { stone: '#f6f1e6', shape: 'tempel' },
  fountainWallace: { stone: '#2f5e45', shape: 'wallace' },
  fountainDolphin: { stone: '#ebe0c8', shape: 'dolphin' },
  fountainStar: { stone: '#f6f0e2', shape: 'star' },
  fountainBamboo: { stone: '#9a9f96', shape: 'bamboo' },
  fountainWall: { stone: '#e8cfa0', shape: 'lion' },
  fountainDrink: { stone: '#bdb3a2', shape: 'cube' },
};

/** Gestalt einer Brunnenart auf der Karte (unbekannte Arten: die Schalen). */
export const cardShape = (kind) => (LOOK[kind] ?? LOOK.fountainBowls).shape;

/** Farbe hex heller (k > 1) oder dunkler (k < 1). */
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `rgb(${ch((n >> 16) & 255)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
}

function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill, r = 0) {
  ctx.beginPath();
  if (r > 0 && ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Stein mit Rundung: dunkler an den Rändern. */
function stoneFill(ctx, x, w, stone) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, shade(stone, 0.78));
  g.addColorStop(0.35, shade(stone, 1.06));
  g.addColorStop(0.7, stone);
  g.addColorStop(1, shade(stone, 0.8));
  return g;
}

/** Rundes (oder achteckiges) Becken von vorn: Wand, Rand und Wasser; gy = Boden, Rückgabe: Höhe der Wasserfläche. */
function basin(ctx, cx, gy, w, h, stone, o = {}) {
  const ry = w * 0.085;
  rect(ctx, cx - w / 2, gy - h, w, h, stoneFill(ctx, cx - w / 2, w, stone), Math.min(6, h / 3));
  if (o.oct) {
    ctx.strokeStyle = shade(stone, 0.72);
    ctx.lineWidth = 1.2;
    for (const k of [-0.3, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(cx + k * w, gy - h + 2);
      ctx.lineTo(cx + k * w, gy - 1);
      ctx.stroke();
    }
  }
  // Sockelband und Rand
  rect(ctx, cx - w / 2 - 2, gy - 4, w + 4, 4, shade(stone, 0.7), 2);
  ellipse(ctx, cx, gy - h, w / 2 + 2, ry + 2, shade(stone, 1.12));
  ellipse(ctx, cx, gy - h, w / 2 - 4, ry - 1, o.water ?? WATER);
  ellipse(ctx, cx - w * 0.12, gy - h - ry * 0.25, w * 0.14, ry * 0.3, 'rgba(255, 255, 255, 0.45)');
  return gy - h;
}

/** Säule mit Fuß und Kapitell von yb (unten) bis yt (oben). */
function column(ctx, cx, yb, yt, w, stone) {
  rect(ctx, cx - w / 2, yt, w, yb - yt, stoneFill(ctx, cx - w / 2, w, stone));
  rect(ctx, cx - w * 0.8, yb - 4, w * 1.6, 4, shade(stone, 0.85), 1.5);
  rect(ctx, cx - w * 0.85, yt - 3, w * 1.7, 4, shade(stone, 1.1), 1.5);
}

/** Wasserbogen von (x0, y0) nach (x1, y1), lift: so hoch über dem höheren Ende. */
function arc(ctx, x0, y0, x1, y1, lift, wd = 2.2) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - lift, x1, y1);
  ctx.strokeStyle = JET;
  ctx.lineWidth = wd;
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, x1, y1, 3.2, 1.2, 'rgba(255, 255, 255, 0.85)');
}

/** Strahl senkrecht nach oben mit Sprühkrone. */
function jetUp(ctx, x, y, h, wd = 2) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.strokeStyle = JET;
  ctx.lineWidth = wd;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const [dx, dy] of [[-3, 2], [3, 1], [-1.5, -1.5], [1.6, -2.2]]) ellipse(ctx, x + dx, y - h + dy, 1.2, 1.2, JET);
}

function bear(ctx, x, y, s) {
  ellipse(ctx, x, y - 6 * s, 5 * s, 6.5 * s, GOLD);
  ellipse(ctx, x, y - 15 * s, 4.2 * s, 3.8 * s, GOLD);
  ellipse(ctx, x - 3.4 * s, y - 18 * s, 1.6 * s, 1.6 * s, GOLD);
  ellipse(ctx, x + 3.4 * s, y - 18 * s, 1.6 * s, 1.6 * s, GOLD);
  ellipse(ctx, x, y - 14 * s, 1.8 * s, 1.3 * s, shade(GOLD, 1.25));
  ellipse(ctx, x - 1.5 * s, y - 16 * s, 0.6 * s, 0.6 * s, '#5a3e14');
  ellipse(ctx, x + 1.5 * s, y - 16 * s, 0.6 * s, 0.6 * s, '#5a3e14');
}

function frog(ctx, x, y, s) {
  ellipse(ctx, x, y - 7 * s, 10 * s, 7.5 * s, GREEN);
  ellipse(ctx, x, y - 5 * s, 6 * s, 4.5 * s, '#c4e79c');
  for (const k of [-1, 1]) {
    ellipse(ctx, x + k * 5.5 * s, y - 14 * s, 3.4 * s, 3.4 * s, GREEN);
    ellipse(ctx, x + k * 5.5 * s, y - 14.3 * s, 2.2 * s, 2.2 * s, '#ffffff');
    ellipse(ctx, x + k * 5.5 * s, y - 14 * s, 1.1 * s, 1.1 * s, '#1d2a38');
  }
  ctx.beginPath();
  ctx.arc(x, y - 10.5 * s, 4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = '#2f6a2a';
  ctx.lineWidth = 1.1 * s;
  ctx.stroke();
}

function gooseGirl(ctx, x, y, s) {
  // Kleid, Kopf mit Haube, Arm um die Gans
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y);
  ctx.lineTo(x + 6 * s, y);
  ctx.lineTo(x + 2.4 * s, y - 15 * s);
  ctx.lineTo(x - 2.4 * s, y - 15 * s);
  ctx.closePath();
  ctx.fillStyle = PATINA;
  ctx.fill();
  ellipse(ctx, x, y - 18.5 * s, 3.4 * s, 3.6 * s, shade(PATINA, 1.15));
  ellipse(ctx, x, y - 20.5 * s, 3.8 * s, 1.8 * s, shade(PATINA, 0.85));
  // die Gans unter dem Arm, ihr Schnabel spuckt
  ellipse(ctx, x + 5.5 * s, y - 9.5 * s, 4.6 * s, 3 * s, '#f6f6f2');
  ctx.beginPath();
  ctx.moveTo(x + 8.5 * s, y - 10.5 * s);
  ctx.quadraticCurveTo(x + 11 * s, y - 16 * s, x + 9 * s, y - 17 * s);
  ctx.strokeStyle = '#f6f6f2';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ellipse(ctx, x + 9 * s, y - 17.3 * s, 1.8 * s, 1.6 * s, '#f6f6f2');
  ellipse(ctx, x + 11 * s, y - 17 * s, 1.3 * s, 0.6 * s, '#f08a2c');
}

function fish(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.55);
  ellipse(ctx, 0, 0, 9 * s, 4.6 * s, '#f08a2c');
  ctx.beginPath();
  ctx.moveTo(-8 * s, 0);
  ctx.lineTo(-14 * s, -4.5 * s);
  ctx.lineTo(-14 * s, 4.5 * s);
  ctx.closePath();
  ctx.fillStyle = '#e0702a';
  ctx.fill();
  ellipse(ctx, 5 * s, -1.2 * s, 1.3 * s, 1.3 * s, '#ffffff');
  ellipse(ctx, 5.3 * s, -1.2 * s, 0.7 * s, 0.7 * s, '#1d2a38');
  ctx.restore();
}

function lionMask(ctx, x, y, s) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ellipse(ctx, x + Math.cos(a) * 4.6 * s, y + Math.sin(a) * 4.6 * s, 2.4 * s, 2.4 * s, '#d59d44');
  }
  ellipse(ctx, x, y, 4.6 * s, 4.6 * s, '#d59d44');
  ellipse(ctx, x, y + 0.4 * s, 3.3 * s, 3.1 * s, '#f0c879');
  ellipse(ctx, x - 1.3 * s, y - 0.8 * s, 0.55 * s, 0.55 * s, '#5a3e14');
  ellipse(ctx, x + 1.3 * s, y - 0.8 * s, 0.55 * s, 0.55 * s, '#5a3e14');
  ellipse(ctx, x, y + 0.9 * s, 0.9 * s, 0.6 * s, '#8a5a2c');
}

/** Der Brunnen einer Gestalt, Mitte cx, Boden gy, Steinfarbe stone. */
function drawFountain(ctx, shape, cx, gy, stone) {
  switch (shape) {
    case 'trough': {
      column(ctx, cx - 30, gy, gy - 48, 8, stone);
      ellipse(ctx, cx - 30, gy - 50, 5, 3.5, shade(stone, 1.1));
      rect(ctx, cx - 26, gy - 34, 9, 2.6, '#4a4f57', 1);
      rect(ctx, cx - 24, gy - 24, 58, 24, stoneFill(ctx, cx - 24, 58, stone), 4);
      rect(ctx, cx - 22, gy - 26, 54, 4, WATER, 2);
      arc(ctx, cx - 17, gy - 33, cx - 8, gy - 24, 2, 2.4);
      for (let i = 0; i < 5; i++) ellipse(ctx, cx + 2 + i * 6, gy - 27 - (i % 2) * 2, 3, 2.6, ['#e5483a', '#ffd23f', '#f4a6c0', '#f08a2c', '#b07cc6'][i]);
      break;
    }
    case 'well': {
      const top = basin(ctx, cx, gy, 44, 26, stone, { water: '#3d6f8f' });
      for (const k of [-1, 1]) rect(ctx, cx + k * 19 - 2.5, gy - 64, 5, 40, WOOD, 1);
      ctx.beginPath();
      ctx.moveTo(cx - 32, gy - 60);
      ctx.lineTo(cx, gy - 80);
      ctx.lineTo(cx + 32, gy - 60);
      ctx.closePath();
      ctx.fillStyle = '#c84a3a';
      ctx.fill();
      rect(ctx, cx - 17, gy - 52, 34, 3, shade(WOOD, 1.2), 1);
      ctx.beginPath();
      ctx.moveTo(cx + 2, gy - 50);
      ctx.lineTo(cx + 2, gy - 38);
      ctx.strokeStyle = '#6b5a44';
      ctx.lineWidth = 1;
      ctx.stroke();
      rect(ctx, cx - 2, gy - 38, 8, 7, '#9a6a3c', 1.5);
      ellipse(ctx, cx, top, 4, 1, 'rgba(255, 255, 255, 0.4)');
      break;
    }
    case 'frog': {
      const wy = basin(ctx, cx, gy, 92, 20, stone);
      ellipse(ctx, cx, wy - 8, 9, 9, shade(stone, 0.95));
      frog(ctx, cx, wy - 15, 1.35);
      arc(ctx, cx + 4, wy - 29, cx + 34, wy - 2, 10);
      frog(ctx, cx - 36, wy + 1, 0.55);
      frog(ctx, cx + 38, wy + 1, 0.55);
      break;
    }
    case 'goose': {
      const wy = basin(ctx, cx, gy, 96, 22, stone, { oct: true });
      column(ctx, cx, wy - 2, wy - 26, 9, stone);
      ellipse(ctx, cx, wy - 24, 14, 3.5, shade(stone, 1.1));
      ellipse(ctx, cx, wy - 24, 11, 2.2, WATER);
      gooseGirl(ctx, cx, wy - 27, 1.25);
      arc(ctx, cx + 14, wy - 48, cx + 30, wy - 23, 4);
      break;
    }
    case 'fish': {
      const wy = basin(ctx, cx, gy, 94, 20, stone);
      for (const [dx, r] of [[-7, 7], [5, 8], [0, 10]]) ellipse(ctx, cx + dx, wy - 4, r, r * 0.8, '#9aa0a6');
      fish(ctx, cx + 2, wy - 20, 1.25);
      jetUp(ctx, cx + 11, wy - 26, 22, 2.4);
      for (const k of [-1, 1]) {
        ellipse(ctx, cx + k * 38, wy - 1, 4, 2.2, '#f08a2c');
        arc(ctx, cx + k * 36, wy - 2, cx + k * 22, wy, 3, 1.6);
      }
      break;
    }
    case 'lion': {
      const w = 92;
      rect(ctx, cx - w / 2, gy - 58, w, 58, stoneFill(ctx, cx - w / 2, w, stone), 3);
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 - 3, gy - 58);
      ctx.lineTo(cx, gy - 74);
      ctx.lineTo(cx + w / 2 + 3, gy - 58);
      ctx.closePath();
      ctx.fillStyle = shade(stone, 1.08);
      ctx.fill();
      ellipse(ctx, cx, gy - 76, 3.4, 3.4, GOLD);
      for (const k of [-1, 0, 1]) {
        rect(ctx, cx + k * 28 - 10, gy - 52, 20, 26, shade(stone, 0.88), 9);
        lionMask(ctx, cx + k * 28, gy - 42, 1.35);
      }
      rect(ctx, cx - w / 2 - 4, gy - 20, w + 8, 20, stoneFill(ctx, cx - w / 2 - 4, w + 8, stone), 3);
      rect(ctx, cx - w / 2, gy - 22, w, 4, WATER, 2);
      for (const k of [-1, 0, 1]) arc(ctx, cx + k * 28, gy - 38, cx + k * 28 + 3, gy - 21, 1, 1.8);
      break;
    }
    case 'market': {
      const wy = basin(ctx, cx, gy, 110, 22, stone);
      column(ctx, cx, wy - 2, wy - 56, 10, stone);
      bear(ctx, cx, wy - 60, 1.15);
      for (const k of [-1, 1]) arc(ctx, cx + k * 6, wy - 30, cx + k * 34, wy - 1, 6);
      break;
    }
    case 'cube': {
      rect(ctx, cx - 54, gy - 6, 108, 6, shade(stone, 0.8), 2);
      rect(ctx, cx - 50, gy - 8, 100, 3, WATER, 1.5);
      rect(ctx, cx - 40, gy - 40, 80, 33, stone, 3);
      const g = ctx.createLinearGradient(0, gy - 40, 0, gy - 8);
      g.addColorStop(0, 'rgba(160, 214, 240, 0.85)');
      g.addColorStop(1, 'rgba(124, 200, 236, 0.55)');
      rect(ctx, cx - 39, gy - 38, 78, 30, g, 2);
      ellipse(ctx, cx, gy - 40, 41, 4, shade(WATER, 1.15));
      for (const dx of [-18, 4, 20]) jetUp(ctx, cx + dx, gy - 41, 10 + ((dx + 30) % 7), 1.6);
      break;
    }
    case 'mikrofon': {
      const wy = basin(ctx, cx, gy, 142, 20, stone);
      column(ctx, cx, wy, wy - 48, 10, WOOD);
      ellipse(ctx, cx, wy - 47, 14, 6, WOOD);
      ellipse(ctx, cx, wy - 49, 13, 3, WATER);
      rect(ctx, cx - 5, wy - 73, 10, 25, '#2a2a30', 3);
      rect(ctx, cx - 12, wy - 94, 24, 30, '#2a2a30', 7);
      ctx.fillStyle = '#f4efe4';
      ctx.textAlign = 'center';
      ctx.font = 'bold 7px ' + FONT;
      ctx.fillText('LIVE', cx, wy - 75);
      for (const k of [-1, 1]) {
        for (let j = 0; j < 3; j++) arc(ctx, cx + 7 * k, wy - 49, cx + k * (12 + j * 7), wy - 12, 12 + j * 4, 1.6);
        for (let j = 0; j < 4; j++) {
          const x = cx + k * (10 + 9 * j);
          const h = [12, 28, 19, 34][k < 0 ? j : 3 - j];
          rect(ctx, x - 4, wy - 8 - h, 8, h, [TERRA, INK, WOOD, PATINA][j]);
          for (let y = 5; y < h; y += 5) rect(ctx, x - 2, wy - 8 - y, 4, 1, '#f4efe4');
        }
        arc(ctx, cx + k * 36, wy - 6, cx + k * 56, wy - 1, 11);
        rect(ctx, cx + k * 23 - 4, wy - 8, 8, 11, JET, 2);
      }
      rect(ctx, cx - 15, gy - 15, 30, 12, WOOD, 3);
      ctx.fillStyle = GOLD;
      ctx.fillText('ON AIR', cx, gy - 6);
      break;
    }
    case 'bowls': {
      const wy = basin(ctx, cx, gy, 104, 22, stone);
      column(ctx, cx, wy - 2, wy - 50, 7, stone);
      for (const [y, w] of [[wy - 26, 50], [wy - 46, 30]]) {
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, y);
        ctx.quadraticCurveTo(cx, y + 12, cx + w / 2, y);
        ctx.closePath();
        ctx.fillStyle = shade(stone, 1.05);
        ctx.fill();
        ellipse(ctx, cx, y, w / 2, 3, WATER);
        for (const k of [-1, 1]) arc(ctx, cx + (k * w) / 2, y, cx + k * (w / 2 + 5), y + (y === wy - 26 ? 24 : 18), 1, 1.8);
      }
      jetUp(ctx, cx, wy - 50, 12);
      break;
    }
    case 'ring': {
      const wy = basin(ctx, cx, gy, 136, 16, stone);
      ellipse(ctx, cx, wy - 1, 7, 3.5, 'rgba(255, 255, 255, 0.9)');
      for (const k of [-1, -0.55, 0.55, 1]) arc(ctx, cx + k * 62, wy - 1, cx + k * 6, wy - 2, 20, 1.8);
      break;
    }
    case 'jets': {
      ellipse(ctx, cx, gy - 4, 74, 9, shade(stone, 0.92));
      ellipse(ctx, cx, gy - 5, 66, 7, 'rgba(124, 200, 236, 0.6)');
      for (let i = 0; i < 9; i++) jetUp(ctx, cx - 56 + i * 14, gy - 6 + (i % 2) * 2, 18 + ((i * 7) % 4) * 9, 1.8);
      break;
    }
    case 'pond': {
      ellipse(ctx, cx, gy - 4, 92, 13, '#7fb36a');
      ellipse(ctx, cx, gy - 5, 82, 9, WATER);
      jetUp(ctx, cx, gy - 6, 64, 3);
      for (const k of [-1, 1]) ellipse(ctx, cx + k * 60, gy - 9, 8, 6, '#4a8f4a');
      break;
    }
    case 'grand': {
      const wy = basin(ctx, cx, gy, 150, 22, stone);
      column(ctx, cx, wy - 2, wy - 40, 14, stone);
      ellipse(ctx, cx, wy - 40, 32, 5, shade(stone, 1.1));
      ellipse(ctx, cx, wy - 40, 28, 3, WATER);
      column(ctx, cx, wy - 42, wy - 62, 8, stone);
      ellipse(ctx, cx, wy - 64, 6, 6, GOLD);
      for (const k of [-1, 1]) {
        bear(ctx, cx + k * 58, wy - 2, 0.75);
        arc(ctx, cx + k * 30, wy - 40, cx + k * 46, wy - 1, 4);
      }
      jetUp(ctx, cx, wy - 70, 14);
      break;
    }
    case 'origin': {
      const wy = basin(ctx, cx, gy, 112, 22, stone, { oct: true });
      column(ctx, cx, wy - 2, wy - 46, 11, stone);
      rect(ctx, cx - 3, wy - 39, 6, 14, GOLD, 1);
      rect(ctx, cx - 4, wy - 63, 8, 17, CAST, 3);
      ellipse(ctx, cx, wy - 67, 5, 5, CAST);
      for (let i = 0; i < 4; i++) ellipse(ctx, cx + 4 + i * 1.7, wy - 60 - i * 2.6, 1.9, 2.2, CAST);
      for (const k of [-1, 1]) {
        arc(ctx, cx + k * 6, wy - 24, cx + k * 35, wy - 1, 4);
        for (const y of [wy - 7, wy + 4]) ellipse(ctx, cx + k * 44, y, 7, 3.5, CAST);
      }
      break;
    }
    case 'boss': {
      const wy = basin(ctx, cx, gy, 150, 26, stone);
      column(ctx, cx, wy - 2, wy - 60, 16, stone);
      ellipse(ctx, cx, wy - 64, 9, 9, GOLD);
      for (const k of [-1, 1]) arc(ctx, cx + k * 8, wy - 52, cx + k * 60, wy - 1, 14, 2.6);
      break;
    }
    case 'gothic': {
      const wy = basin(ctx, cx, gy, 116, 22, stone, { oct: true });
      rect(ctx, cx - 9, wy - 18, 18, 18, stoneFill(ctx, cx - 9, 18, stone), 2);
      // zwei Geschosse mit bunten Figürchen, Fialen, goldene Spitze
      for (const [y, h, w] of [[wy - 18, 24, 22], [wy - 46, 18, 15]]) {
        rect(ctx, cx - w / 2, y - h, w, h, shade(stone, 0.92), 1);
        for (let i = 0; i < 3; i++) rect(ctx, cx - w / 2 + 2 + i * ((w - 4) / 3), y - h + 4, (w - 4) / 3 - 2, h - 6, ['#3f6fb8', '#d8453a', '#f2c230'][(i + (w > 20 ? 0 : 1)) % 3], 1.5);
        rect(ctx, cx - w / 2 - 2, y - h - 3, w + 4, 3, shade(stone, 1.08), 1);
        for (const k of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + (k * w) / 2 - 2, y - h - 3);
          ctx.lineTo(cx + (k * w) / 2, y - h - 11);
          ctx.lineTo(cx + (k * w) / 2 + 2, y - h - 3);
          ctx.fillStyle = shade(stone, 1.05);
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.moveTo(cx - 6, wy - 67);
      ctx.lineTo(cx, wy - 92);
      ctx.lineTo(cx + 6, wy - 67);
      ctx.fillStyle = stone;
      ctx.fill();
      ellipse(ctx, cx, wy - 93, 2.2, 2.2, GOLD);
      for (const k of [-1, 1]) arc(ctx, cx + k * 9, wy - 12, cx + k * 30, wy - 1, 3);
      break;
    }
    case 'pump': {
      rect(ctx, cx - 22, gy - 18, 44, 18, stoneFill(ctx, cx - 22, 44, stone), 3);
      rect(ctx, cx - 19, gy - 20, 38, 4, WATER, 2);
      column(ctx, cx - 4, gy - 16, gy - 70, 7, CAST);
      ellipse(ctx, cx - 4, gy - 74, 2.6, 4, GOLD);
      rect(ctx, cx - 4, gy - 42, 14, 3, CAST, 1.5);
      arc(ctx, cx + 10, gy - 41, cx + 12, gy - 19, 0, 1.8);
      ctx.beginPath();
      ctx.moveTo(cx, gy - 54);
      ctx.lineTo(cx + 34, gy - 40);
      ctx.strokeStyle = CAST;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ellipse(ctx, cx + 35, gy - 40, 2.6, 2.6, CAST);
      break;
    }
    case 'sphere': {
      const wy = basin(ctx, cx, gy, 96, 14, stone);
      rect(ctx, cx - 10, wy - 12, 20, 12, shade(stone, 0.85), 2);
      ellipse(ctx, cx, wy - 28, 18, 18, '#c48e80');
      ellipse(ctx, cx - 6, wy - 34, 6, 4, 'rgba(255, 255, 255, 0.35)');
      for (const k of [-1, -0.4, 0.4, 1]) arc(ctx, cx + k * 12, wy - 12, cx + k * 15, wy - 1, 1, 1.4);
      break;
    }
    case 'cascade': {
      // Rückwand mit Bogen und Maske, drei Becken, Schleier
      ctx.beginPath();
      ctx.moveTo(cx - 30, gy - 30);
      ctx.lineTo(cx - 30, gy - 70);
      ctx.quadraticCurveTo(cx, gy - 92, cx + 30, gy - 70);
      ctx.lineTo(cx + 30, gy - 30);
      ctx.closePath();
      ctx.fillStyle = shade(stone, 0.92);
      ctx.fill();
      lionMask(ctx, cx, gy - 66, 1.1);
      for (const [y, w, h] of [[gy, 140, 16], [gy - 16, 104, 15], [gy - 31, 74, 15]]) {
        rect(ctx, cx - w / 2, y - h, w, h, stoneFill(ctx, cx - w / 2, w, stone), 2);
        rect(ctx, cx - w / 2 + 6, y - h - 2, w - 12, 3, WATER, 1.5);
      }
      for (const [y, w] of [[gy - 18, 92], [gy - 33, 62]]) rect(ctx, cx - w / 2, y, w, 17, 'rgba(170, 220, 245, 0.85)', 1);
      arc(ctx, cx, gy - 60, cx + 2, gy - 47, 1, 1.8);
      break;
    }
    case 'obelisk': {
      const wy = basin(ctx, cx, gy, 120, 20, stone);
      rect(ctx, cx - 14, wy - 24, 28, 24, stoneFill(ctx, cx - 14, 28, stone), 2);
      lionMask(ctx, cx, wy - 13, 0.9);
      ctx.beginPath();
      ctx.moveTo(cx - 9, wy - 24);
      ctx.lineTo(cx - 6, wy - 84);
      ctx.lineTo(cx + 6, wy - 84);
      ctx.lineTo(cx + 9, wy - 24);
      ctx.closePath();
      ctx.fillStyle = '#d9a493';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 6, wy - 84);
      ctx.lineTo(cx, wy - 93);
      ctx.lineTo(cx + 6, wy - 84);
      ctx.fillStyle = GOLD;
      ctx.fill();
      for (const k of [-1, 1]) arc(ctx, cx + k * 12, wy - 10, cx + k * 34, wy - 1, 4);
      break;
    }
    case 'pilz': {
      const wy = basin(ctx, cx, gy, 140, 16, stone);
      for (let i = 0; i < 9; i++) rect(ctx, cx - 60 + i * 14, gy - 11, 9, 4, ['#2fa8b8', '#f08a2c', '#f2c230', '#2f6fb8'][i % 4], 1);
      for (const [dx, h, w] of [[-38, 26, 26], [0, 46, 40], [36, 32, 30]]) {
        rect(ctx, cx + dx - 3, wy - h, 6, h, shade(stone, 0.95));
        ctx.beginPath();
        ctx.moveTo(cx + dx - w / 2, wy - h);
        ctx.quadraticCurveTo(cx + dx, wy - h - 9, cx + dx + w / 2, wy - h);
        ctx.closePath();
        ctx.fillStyle = shade(stone, 1.08);
        ctx.fill();
        for (const k of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + dx + (k * w) / 2, wy - h);
          ctx.lineTo(cx + dx + (k * w) / 2 + k, wy - 1);
          ctx.strokeStyle = JET;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
      break;
    }
    case 'wood': {
      rect(ctx, cx - 40, gy - 8, 8, 8, '#9a958c', 1);
      rect(ctx, cx + 24, gy - 8, 8, 8, '#9a958c', 1);
      ctx.beginPath();
      ctx.moveTo(cx - 48, gy - 30);
      ctx.lineTo(cx + 40, gy - 30);
      ctx.quadraticCurveTo(cx + 40, gy - 6, cx - 4, gy - 6);
      ctx.quadraticCurveTo(cx - 48, gy - 6, cx - 48, gy - 30);
      ctx.fillStyle = stone;
      ctx.fill();
      rect(ctx, cx - 45, gy - 32, 82, 4, WATER, 2);
      rect(ctx, cx - 60, gy - 58, 10, 58, shade(stone, 0.9), 1);
      ctx.beginPath();
      ctx.moveTo(cx - 64, gy - 56);
      ctx.lineTo(cx - 55, gy - 64);
      ctx.lineTo(cx - 46, gy - 56);
      ctx.fillStyle = '#6b5a4c';
      ctx.fill();
      ellipse(ctx, cx - 56.5, gy - 44, 2.2, 2.2, '#e5483a');
      ellipse(ctx, cx - 53.5, gy - 44, 2.2, 2.2, '#e5483a');
      ctx.beginPath();
      ctx.moveTo(cx - 58.5, gy - 43.5);
      ctx.lineTo(cx - 55, gy - 39);
      ctx.lineTo(cx - 51.5, gy - 43.5);
      ctx.fillStyle = '#e5483a';
      ctx.fill();
      rect(ctx, cx - 50, gy - 39, 12, 2.6, '#4a4f57', 1);
      arc(ctx, cx - 38, gy - 38, cx - 32, gy - 31, 1, 2);
      for (let i = 0; i < 6; i++) ellipse(ctx, cx - 26 + i * 10, gy - 20, 3.4, 3, ['#e5483a', '#f4a6c0'][i % 2]);
      break;
    }
    case 'tempel': {
      rect(ctx, cx - 60, gy - 6, 120, 6, shade(stone, 0.85), 2);
      rect(ctx, cx - 54, gy - 11, 108, 6, shade(stone, 0.95), 2);
      for (const dx of [-44, -15, 15, 44]) column(ctx, cx + dx, gy - 11, gy - 62, 7, stone);
      rect(ctx, cx - 56, gy - 70, 112, 8, shade(stone, 1.04), 2);
      ctx.beginPath();
      ctx.ellipse(cx, gy - 70, 54, 26, 0, Math.PI, 2 * Math.PI);
      ctx.fillStyle = COPPER;
      ctx.fill();
      rect(ctx, cx - 5, gy - 104, 10, 9, stone, 1);
      ellipse(ctx, cx, gy - 106, 6, 4, COPPER);
      ellipse(ctx, cx, gy - 111, 2.2, 2.2, GOLD);
      ellipse(ctx, cx, gy - 22, 16, 3, WATER);
      jetUp(ctx, cx, gy - 22, 9, 1.6);
      break;
    }
    case 'wallace': {
      rect(ctx, cx - 14, gy - 18, 28, 18, stoneFill(ctx, cx - 14, 28, stone), 2);
      for (const dx of [-9, -3, 3, 9]) {
        rect(ctx, cx + dx - 2.4, gy - 46, 4.8, 28, shade(stone, dx % 2 ? 1.25 : 1.1), 2);
        ellipse(ctx, cx + dx, gy - 48, 2.4, 2.6, shade(stone, 1.3));
      }
      ctx.beginPath();
      ctx.ellipse(cx, gy - 52, 19, 14, 0, Math.PI, 2 * Math.PI);
      ctx.fillStyle = stone;
      ctx.fill();
      for (let i = 0; i < 7; i++) ellipse(ctx, cx - 18 + i * 6, gy - 52, 2.2, 2.2, shade(stone, 1.3));
      ellipse(ctx, cx, gy - 68, 2.2, 4, stone);
      ctx.beginPath();
      ctx.moveTo(cx, gy - 52);
      ctx.lineTo(cx, gy - 19);
      ctx.strokeStyle = JET;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      break;
    }
    case 'dolphin': {
      const wy = basin(ctx, cx, gy, 132, 22, stone);
      ellipse(ctx, cx, wy - 4, 18, 9, '#b9b19c');
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + k * 20, wy - 6);
        ctx.quadraticCurveTo(cx + k * 32, wy - 40, cx + k * 4, wy - 50);
        ctx.strokeStyle = '#5f8f7a';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.stroke();
        ellipse(ctx, cx + k * 20, wy - 10, 7, 6, '#5f8f7a');
        ellipse(ctx, cx + k * 22, wy - 12, 1.6, 1.6, '#ffffff');
        arc(ctx, cx + k * 22, wy - 5, cx + k * 44, wy - 1, 4, 1.8);
      }
      ctx.beginPath();
      ctx.moveTo(cx - 30, wy - 52);
      ctx.quadraticCurveTo(cx, wy - 38, cx + 30, wy - 52);
      ctx.closePath();
      ctx.fillStyle = shade(stone, 1.06);
      ctx.fill();
      ellipse(ctx, cx, wy - 52, 30, 4, WATER);
      jetUp(ctx, cx, wy - 53, 18);
      for (const k of [-1, 1]) arc(ctx, cx + k * 30, wy - 52, cx + k * 36, wy - 1, 1, 1.6);
      break;
    }
    case 'star': {
      for (const k of [-1, 1]) {
        rect(ctx, cx + k * 44 - 9, gy - 22, 18, 20, TERRA, 3);
        rect(ctx, cx + k * 44 - 1.5, gy - 40, 3, 18, '#8a5a3c');
        ellipse(ctx, cx + k * 44, gy - 48, 14, 13, '#3f7a3c');
        for (const [dx, dy] of [[-6, -3], [5, -8], [3, 4], [-3, -12]]) ellipse(ctx, cx + k * 44 + dx, gy - 48 + dy, 2.2, 2.2, '#f08a2c');
      }
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) ctx.lineTo(cx - 66 + i * 11, gy - (i % 2 ? 18 : 12));
      ctx.lineTo(cx + 66, gy);
      ctx.lineTo(cx - 66, gy);
      ctx.closePath();
      ctx.fillStyle = AZUL;
      ctx.fill();
      for (let i = 0; i < 12; i++) ellipse(ctx, cx - 60 + i * 11, gy - 7, 1.6, 1.6, '#ffffff');
      ellipse(ctx, cx, gy - 15, 58, 4, WATER);
      rect(ctx, cx - 5, gy - 32, 10, 18, AZUL, 1);
      ctx.beginPath();
      ctx.moveTo(cx - 18, gy - 34);
      ctx.quadraticCurveTo(cx, gy - 26, cx + 18, gy - 34);
      ctx.closePath();
      ctx.fillStyle = stone;
      ctx.fill();
      jetUp(ctx, cx, gy - 35, 8, 1.6);
      break;
    }
    case 'bamboo': {
      ellipse(ctx, cx, gy - 3, 70, 8, '#dcd8cc');
      // Laterne, Ahorn, Becken, Rohr
      rect(ctx, cx - 50, gy - 36, 5, 30, stone);
      rect(ctx, cx - 54, gy - 46, 13, 10, stone, 1);
      rect(ctx, cx - 51, gy - 44, 7, 5, '#ffe2a0');
      ctx.beginPath();
      ctx.moveTo(cx - 60, gy - 46);
      ctx.lineTo(cx - 47.5, gy - 55);
      ctx.lineTo(cx - 35, gy - 46);
      ctx.fillStyle = shade(stone, 0.85);
      ctx.fill();
      rect(ctx, cx + 42, gy - 40, 3, 34, '#8a5a3c');
      for (const [dx, dy, r] of [[0, -44, 13], [9, -38, 9], [-8, -36, 9]]) ellipse(ctx, cx + 43 + dx, gy + dy, r, r * 0.8, '#d9553a');
      ellipse(ctx, cx + 8, gy - 12, 20, 12, stone);
      ellipse(ctx, cx + 8, gy - 20, 12, 3, WATER);
      rect(ctx, cx - 24, gy - 32, 3.4, 26, BAMBOO);
      rect(ctx, cx - 24, gy - 33, 30, 3.4, BAMBOO, 1.5);
      arc(ctx, cx + 6, gy - 31, cx + 9, gy - 20, 0, 1.4);
      break;
    }
    default:
      basin(ctx, cx, gy, 100, 22, stone);
  }
}

/** Der Platz hinter dem Brunnen, h ist der Hash aus Ort und Brunnenart. */
function squareScene(ctx, h) {
  const box = (...a) => rect(ctx, ...a),
    dot = (...a) => ellipse(ctx, ...a);
  const grad = (y, b, a, z) => {
    const g = ctx.createLinearGradient(0, y, 0, b);
    g.addColorStop(0, a);
    g.addColorStop(1, z);
    return g;
  };
  const poly = (paint, ...v) => {
    ctx.beginPath();
    for (let i = 0; i < v.length; i += 2) ctx.lineTo(v[i], v[i + 1]);
    ctx.closePath();
    ctx.fillStyle = paint;
    ctx.fill();
  };
  const line = (paint, th, ...v) => {
    ctx.beginPath();
    for (let i = 0; i < v.length; i += 2) ctx.lineTo(v[i], v[i + 1]);
    ctx.lineWidth = th;
    ctx.strokeStyle = paint;
    ctx.stroke();
  };
  const tree = (x, y, n) => {
    dot(x + 10 * n, y + 1, 19 * n, 3 * n, '#47342d36');
    box(x - 1.6 * n, y - 34 * n, 3.8 * n, 35 * n, '#674533', 1);
    line('#654125', 2 * n, x, y - 10 * n, x - 7 * n, y - 24 * n);
    line('#68472b', 1.8 * n, x, y - 12 * n, x + 7 * n, y - 22 * n);
    for (const [a, b, r] of [
      [-8, 28, 10],
      [4, 32, 12],
      [11, 28, 7],
      [-2, 40, 9],
      [0, 30, 9],
      [-6, 35, 7],
      [6, 42, 6],
    ]) {
      const X = x + a * n,
        Y = y - b * n,
        R = r * n;
      const g = ctx.createRadialGradient(X - R * 0.39, Y - R * 0.53, 0, X, Y, R);
      g.addColorStop(0, '#c9d562');
      g.addColorStop(0.5, '#8eac45');
      g.addColorStop(1, '#426233');
      dot(X, Y, R, R, g);
    }
  };
  box(0, 0, 288, 162, grad(0, 74, '#57b6eb', '#fef3cf'));
  for (const [x, y, s] of [
    [48, 25, 0.66],
    [185, 30, 0.4],
    [234, 19, 0.9],
  ]) {
    for (const [b, z, r] of [
      [-20, 1, 7],
      [-11, 0, 10],
      [0, -3, 14],
      [14, 2, 9],
      [22, 4, 4],
    ])
      dot(x + b * s, y + z * s, r * s, r * 0.8 * s, grad(y - 12 * s, y + 8 * s, '#fffdf3', '#f9f2df'));
  }
  // Hügellandschaft in drei Ebenen
  for (let n = 0; n < 3; n++) {
    ctx.beginPath();
    ctx.moveTo(0, 112);
    for (let x = 0; x <= 288; x += 2) ctx.lineTo(x, 70 + n * 6 + 8 * Math.sin(0.037 * x + n * 3) + 5 * Math.cos(0.09 * x));
    ctx.lineTo(288, 112);
    ctx.fillStyle = ['#a5bac1', '#8bb1a5', '#829e6b'][n];
    ctx.fill();
  }
  // Farben und Breiten der Häuser sind pro Ort fest.
  const walls = ['#df8866', '#eab661', '#e5c28a', '#82b0a7', '#efa88a', '#f7dcad', '#eda365'];
  for (let x = -13, i = 0; x < 300; i++) {
    const w = 32 + ((h >>> (i * 3)) % 13),
      top = 55 + ((h >>> (i * 2)) % 18);
    const c = walls[(i * 3 + (h % 7)) % 7];
    box(x, top, w, 114 - top, grad(top, 112, shade(c, 1.28), c));
    box(x + w - 4, top, 4, 112 - top, '#593d332b');
    box(x + 6, top - 16, 5, 14, '#b5614a');
    box(x + 5, top - 17, 7, 2, '#763f35');
    poly('#984939', x - 2, top, x + 2, top - 12, x + w * 0.75, top - 12, x + w + 1, top);
    poly('#c85d3e', x - 2, top, x + 2, top - 12, x + w * 0.73, top - 12, x + w * 0.78, top);
    for (let j = 1; j < 4; j++) line('#f499654d', 0.8, x + 2, top - j * 3, x + w - j * 2, top - j * 3);
    box(x, top, w, 2, '#864a3b');
    box(x, top + 2, w, 2, '#63383722');
    for (let u = x + 6; u < x + w - 6; u += 12)
      for (let y = top + 7; y < 100; y += 14) {
        box(u - 1, y - 1, 8, 11, '#ffefd6', 0.4);
        box(u, y, 6, 9, grad(y, y + 9, '#354f5a', '#71949b'));
        box(u - 1.5, y + 9, 9, 1.5, '#fce5ba');
        box(u + 2.6, y, 0.7, 9, '#e2d7b4');
        box(u, y + 3, 6, 0.7, '#e2d7b4');
        if (y === top + 7) {
          box(u - 1, y + 8, 8, 2, '#b65343');
          for (let j = 0; j < 4; j++) dot(u + 2 * j, y + 7, 1.4, 1.5, ['#63924d', '#c53330', '#e04e46', '#799541'][j]);
        }
      }
    box(x + 6, 98, w - 12, 16, '#5d5050');
    box(x + 7, 99, w - 15, 13, '#38596b');
    for (let u = x + 3; u < x + w - 5; u += 4) box(u, 96, 4, 5, (u - x - 3) % 8 ? '#fbf2cc' : i % 2 ? '#d95d39' : '#eaa63c', 1.4);
    x += w;
  }
  // Pflaster, Bäume, Laternen und Beete vor den Häusern
  box(0, 112, 288, 50, grad(112, 162, '#c6af96', '#ffdfb1'));
  for (let i = 0; i < 6; i++) line('#9c72443d', 0.7, 0, 113 + i * i * 2, 288, 113 + i * i * 2);
  for (let i = -16; i < 17; i++) line('#8a653d30', 0.65, 144 + 11 * i, 112, 144 + 23 * i, 162);
  dot(148, 130, 103, 17, '#81563342');
  dot(144, 128, 100, 16, '#fce8bc');
  dot(144, 128, 96, 14, '#dbbd9b');
  tree(62, 115, 0.83);
  tree(237, 116, 0.87);
  tree(25, 126, 1.55);
  tree(267, 128, 1.56);
  for (const x of [51, 247]) {
    box(x - 1, 76, 2, 44, '#273b3a');
    box(x - 2, 111, 4, 10, '#273b3a', 1);
    box(x - 4, 73, 8, 10, '#273b3a', 1);
    box(x - 3, 74, 6, 7, '#ffe9a7', 1);
    poly('#273b3a', x - 6, 73, x, 67, x + 6, 73);
  }
  for (const x of [4, 278])
    for (let i = 0; i < 22; i++) {
      const a = 15 * Math.sin(i * 8),
        b = 131 + Math.cos(i * 3) * 4;
      dot(x + a, b, 7, 5, '#59803e');
      dot(x + a, b - 3, 2, 1.6, ['#fbd045', '#fcebd5', '#d84e3c'][i % 3]);
    }
  dot(155, 132, 58, 7, '#87675658');
}

/** Kürzt text mit „…“, bis er in w Pixel passt. */
function fitText(ctx, text, w) {
  if (ctx.measureText(text).width <= w) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

/**
 * Zeichnet die Karte einer Folge auf canvas (CARD.w × CARD.h): kind = Brunnenart, place = Name des Orts, n = Nummer
 * der Folge. Die Ortskarte und der Abspann setzen ihre Beschriftung separat (plain).
 */
export function drawFountainCard(canvas, { kind, place = '', n = 0, plain = false, scale = 1 }) {
  canvas.width = CARD.w * scale;
  canvas.height = CARD.h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const look = LOOK[kind] ?? LOOK.fountainBowls;
  const h = hash(place + '|' + kind);
  if (scale !== 1) ctx.scale(scale, scale);
  squareScene(ctx, h);
  ctx.save();
  ctx.shadowOffsetX = 2 * scale;
  ctx.shadowOffsetY = 2 * scale;
  ctx.shadowBlur = 3 * scale;
  ctx.shadowColor = '#40301b40';
  drawFountain(ctx, place === MODELLSTADT && kind === 'fountainBowls' ? 'mikrofon' : look.shape, CARD.w / 2, 132, look.stone);
  ctx.restore();
  if (plain) return canvas;
  // der Ort unten links, die Nummer oben rechts
  ctx.font = `800 15px ${FONT}`;
  const label = fitText(ctx, place, CARD.w - 24);
  const lw = ctx.measureText(label).width;
  rect(ctx, 6, CARD.h - 27, lw + 14, 21, 'rgba(255, 255, 255, 0.86)', 7);
  ctx.fillStyle = INK;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 13, CARD.h - 16);
  if (n > 0) {
    ctx.font = `800 14px ${FONT}`;
    const tag = '#' + n;
    const tw = ctx.measureText(tag).width;
    rect(ctx, CARD.w - tw - 18, 6, tw + 12, 20, 'rgba(255, 255, 255, 0.86)', 7);
    ctx.fillStyle = INK;
    ctx.fillText(tag, CARD.w - tw - 12, 16.5);
  }
  return canvas;
}

/** Neue Leinwand mit der Karte (siehe drawFountainCard), Klasse cls. */
export function fountainCard(o, cls = 'ep-card') {
  const canvas = document.createElement('canvas');
  canvas.className = cls;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `BrunnenTV Folge ${o.n} ${vorOrt('in', o.place)} (gezeichnet)`);
  return drawFountainCard(canvas, o);
}

// So weit vor dem Rand der Liste entsteht eine Karte. Album und Abspann rollen in ihrer eigenen Karte (.card, overflow):
// Dort gilt nur scrollMargin, rootMargin allein meint das Fenster – jede neue Zeile kam mit leeren dunklen Rahmen ins
// Bild (Code-Audit 11, R59-O8). Browser ohne scrollMargin zeichnen wie bisher erst im Bild.
const VORLAUF = '300px 0px';

/**
 * Ein Beobachter pro Bilderleiste. Erst kurz vor dem Scrollen ins Bild zeichnen.
 * So belegen auch lange Reisen beim Öffnen nur die Leinwände der sichtbaren Folgen.
 */
export class FountainCards {
  reset() {
    this.watch?.disconnect();
  }

  append(frame, options) {
    if (typeof IntersectionObserver === 'undefined') {
      frame.append(fountainCard(options));
      return;
    }
    this.watch ??= new IntersectionObserver((seen) => {
      for (const { target, isIntersecting } of seen) {
        if (!isIntersecting || !target.cardOf) continue;
        this.watch.unobserve(target);
        target.append(fountainCard(target.cardOf));
        target.cardOf = null;
      }
    }, { rootMargin: VORLAUF, scrollMargin: VORLAUF });
    frame.cardOf = options;
    this.watch.observe(frame);
  }
}
