// Kern des Stadt-Baukastens (Häuser, Straßenmöbel, Menschen, Wahrzeichen).
// Ein kleiner Modellbau-Werkzeugkasten: Der „Bau“ sammelt Dreiecke in drei Eimern und liefert daraus die
// Geometrien eines Bausteins:
//   T (tint)  – Flächen, die mit der Instanzfarbe multipliziert werden (Wände, Kleidung); fast weiß,
//   F (fixed) – alles Übrige in matter Farbe (Dächer, Schornsteine, Pfosten …),
//   G (gloss) – Scheiben, Rahmen, Türen, Schilder: leicht glänzend, mit dem Schilder-Atlas als Textur und mit
//               Polygon-Offset, damit flache Aufsätze auch in 800 m Entfernung nicht gegen die Wand flimmern,
//   W (water) – Wasser der Brunnen: Flächen, Strahlen, Tropfen und Ringe, die der Shader bewegt,
//   L (light) – was selbst leuchtet (Ampellicht, Lichterketten, Warnlampen): unbeleuchtetes Material.
// Alle Farben stecken in den Eckpunkten, samt weicher „Umgebungsschatten“ (unten und unter Traufen dunkler).
// Text von Läden und Schildern kommt aus einem einzigen Atlas, deshalb kostet Schrift keinen eigenen Draw Call.
import * as THREE from 'three';
import { FAR_LAYER } from '../farshadow.js';
import { PAL, BACKSTEINE, REET } from './palette.js';
import { stil, frei, abgeleitet } from './stil.js';
import { GRUNDFELDER, MARKT_FELD, SCHILD_FELDER } from './schilder.js';
import { schildSprache, wort } from '../../aufschriften/sprachen.js';
import { Schilderblaetter } from './schilder-sprachen.js';
import { LAEDEN } from '../../data-aufschriften.js';
import { schildLeinwand, schriftTextur, sammleFelder } from '../../schrift.js';
import { css } from '../../models/piktogramme.js';
import { weich, formWert, weichheit, rundmauer, verband, STANDBILD, DACH, STOFFDACH, REETDACH, KUPPEL, BACKSTEIN, BRUCHSTEIN, GROSS, ECKE, STEINE, RINDE, CLOUD, CURVE_KOERPER, CURVE_FUSS } from '../../curve.js';
import { contactShadowTexture } from '../../textures.js';
import { waterMaterial, flaechenFlow } from './brunnenwasser.js';
import { pflanze } from './winterblumen.js';
import { pluesch } from './pluesch.js';
import { merkeStab, merkeKugel, schliesseKnie } from './knie.js';
import { amStueck, ohneWurf, keinWuerfel } from '../../util.js';

export { PAL };

/**
 * Ergänzende Farben nur für die Stadt (die gemeinsame Palette bleibt, wie sie ist). sRGB-Hex. Wie PAL kuratiert: Der
 * Stilfilter (stil.js) lässt sie unverändert.
 */
export const CITY = {
  sand: 0xe8cfa0,
  sandDark: 0xc9a877,
  redStone: 0xc98a6e,
  brickDark: 0xa5553f,
  brickYellow: 0xdcb878,
  falu: 0xb5443a,
  slate: 0x8795a6,
  slateDark: 0x66727f,
  copper: 0x7fc4ae,
  gold: 0xf0c04a,
  ivory: PAL.frame,
  ink: 0x3a3f47,
  wood: 0xb98a5a,
  woodDark: 0x8a5a3c,
  leaf: PAL.crown[1],
  leafDark: PAL.crown[2],
  skin: [0xf2c9a0, 0xe0ac7e, 0xc98b62, 0x9a6a48],
  hair: [0x4a3324, 0x2f2a28, 0xc9a24e, 0xb5b0a8, 0x8a4a2a],
  cloth: [0xe5483a, 0x3f8fd0, 0x4fae6a, 0xf2b632, 0xb07cc6, 0xf08a2c, 0x5fbfb0, 0xf4a6c0, 0x6b7fa8, PAL.frame],
};
frei(CITY);

/**
 * Was der Shader auf ein Dach in dieser Farbe (sRGB-Hex) legt: Ziegel oder Schiefer auf Rot bis Braun und Grau (curve.js
 * DACH), Halme auf Reet (sie sehen aus wie die Furchen der RINDE). Kupfer, Schnee, heller Stein, Blech und Zeltstoff in Weiß,
 * Gelb, Grün oder Blau bleiben glatt (0).
 */
export function dachart(hex) {
  if (hex === REET) return RINDE;
  const [r, g, b] = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  const hell = Math.max(r, g, b);
  const ziegel = hell - Math.min(r, g, b) < 0.3 * hell ? hell < 180 && !(g > b && g > 1.1 * r) : r > g && g < 0.72 * r;
  return ziegel ? DACH : 0;
}

/**
 * Ist das die Farbe eines Dachs aus Ziegeln oder Schiefer? Rot, Rotbraun oder Braun wie gebrannter Ton, oder ein dunkles Grau.
 * Helles Grau ist an den echten Bauwerken Blei oder Zink, Grün ist Kupfer: Die bleiben glatt.
 */
export function gedeckt(hex) {
  const [r, g, b] = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  if (Math.max(r, g, b) <= 108 && dachart(hex) === DACH) return true;
  return g >= b - 8 && (r < 150 ? g < 0.86 * r && r - b > 0.2 * r : g < 0.74 * r && r - b > 0.32 * r);
}

/** Erst beim Bauen oder Einfärben steht fest, dass die Farbe zu einem Dach gehört.
 * Auch glattes Blech trägt Schnee. Die Halme auf Reet behalten ihre Maserung. */
export function dachbelag(hex, glatt = false) {
  const art = glatt ? 0 : dachart(hex);
  return art === RINDE ? REETDACH : art || STOFFDACH;
}

const RASENTON = new Map();
/** Ist das ein Grasgrün, wie Rasen es hat (PAL.grass und seine Nachbarn, auch etwas trocken)? Laub ist dunkler oder kälter. */
export function rasenton(hex) {
  let ist = RASENTON.get(hex);
  if (ist === undefined) {
    const [r, g, b] = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
    const satt = g - b;
    RASENTON.set(hex, (ist = g > 130 && g < 204 && satt > 0.3 * g && r - b > 0.13 * satt && r - b < 0.84 * satt));
  }
  return ist;
}
const BACKSTEINTON = new Set([PAL.brick, CITY.brickYellow, ...Object.values(BACKSTEINE).flat()]);
/** Trägt die Wand eines Bausteins (info aus kit.geo) in dieser Farbe Steine (curve.js BACKSTEIN)? */
const gemauert = (info, farbe) => (BAUTEN.has(info.kind) || info.kind === 'shop') && (info.backstein ?? BACKSTEINTON.has(farbe));

const TAU = Math.PI * 2;
// Dreiecke eines Vierecks: nur die Vorderseite, oder beide Seiten (die Rückseite mit umgekehrtem Umlaufsinn)
const VORN = [0, 1, 2, 0, 2, 3];
const BEIDE = [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2];
const _c = new THREE.Color();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _e = new THREE.Euler();
const linCache = new Map();

/** sRGB-Hex → lineare Komponenten [r, g, b] (Eckpunktfarben sind linear). */
export function lin(hex) {
  if (typeof hex !== 'number') return hex;
  let v = linCache.get(hex);
  if (!v) {
    _c.setHex(hex);
    v = [_c.r, _c.g, _c.b];
    linCache.set(hex, v);
  }
  return v;
}

// Farben, die Glas sind: die beiden der Palette und jede Mischung, in der sie überwiegen. In G spiegeln solche Flächen
// (scheiben), egal in welchem Baustein sie stehen.
const GLAS = new Set([PAL.glass, PAL.glassDark]);

/** Mischt zwei sRGB-Farben (t = 0 … 1) und gibt wieder Hex zurück. */
export function mix(a, b, t) {
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const r = Math.round(ar + (((b >> 16) & 255) - ar) * t);
  const g = Math.round(ag + (((b >> 8) & 255) - ag) * t);
  const bl = Math.round(ab + ((b & 255) - ab) * t);
  const farbe = (r << 16) | (g << 8) | bl;
  if ((GLAS.has(a) && (t <= 0.5 || GLAS.has(b))) || (GLAS.has(b) && t >= 0.5)) GLAS.add(farbe);
  return abgeleitet(farbe, a, b);
}

/** Zufallszahlen mit festem Startwert (Bausteine sehen bei jedem Laden gleich aus). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Schilder-Atlas: alle festen Schriftzüge und Zeichen auf einer 2048er-Textur. Oben links (1024 × 1024) liegen die
// Grundfelder, die Zeichen und die Schriftzüge großer Häuser; der Rest gehört den Aufschriften aus dem Wissensarchiv
// (schilder.js), die beim Zusammensetzen eines Orts an die Stelle der Grundfelder rücken (composeGeo).
const ATLAS = 2048;
const ATLAS_ALT = 1024;
const FONT = '"Trebuchet MS", "Segoe UI", "DejaVu Sans", Arial, sans-serif';

/** Kleine Zeichnungen für Ladenschilder (einfarbig, im Quadrat s um die Mitte cx, cy). */
const ICONS = {
  bell(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.36, cy + s * 0.2);
    ctx.quadraticCurveTo(cx - s * 0.3, cy - s * 0.42, cx, cy - s * 0.42);
    ctx.quadraticCurveTo(cx + s * 0.3, cy - s * 0.42, cx + s * 0.36, cy + s * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.3, s * 0.1, 0, TAU);
    ctx.fill();
  },
  cone(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.16, s * 0.24, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.2, cy + s * 0.02);
    ctx.lineTo(cx + s * 0.2, cy + s * 0.02);
    ctx.lineTo(cx, cy + s * 0.44);
    ctx.closePath();
    ctx.fill();
  },
  heart(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.36);
    ctx.bezierCurveTo(cx - s * 0.6, cy - s * 0.05, cx - s * 0.3, cy - s * 0.5, cx, cy - s * 0.18);
    ctx.bezierCurveTo(cx + s * 0.3, cy - s * 0.5, cx + s * 0.6, cy - s * 0.05, cx, cy + s * 0.36);
    ctx.fill();
  },
  cross(ctx, cx, cy, s) {
    ctx.fillRect(cx - s * 0.12, cy - s * 0.38, s * 0.24, s * 0.76);
    ctx.fillRect(cx - s * 0.38, cy - s * 0.12, s * 0.76, s * 0.24);
  },
  book(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.26);
    ctx.quadraticCurveTo(cx - s * 0.2, cy - s * 0.4, cx - s * 0.42, cy - s * 0.3);
    ctx.lineTo(cx - s * 0.42, cy + s * 0.28);
    ctx.quadraticCurveTo(cx - s * 0.2, cy + s * 0.18, cx, cy + s * 0.32);
    ctx.quadraticCurveTo(cx + s * 0.2, cy + s * 0.18, cx + s * 0.42, cy + s * 0.28);
    ctx.lineTo(cx + s * 0.42, cy - s * 0.3);
    ctx.quadraticCurveTo(cx + s * 0.2, cy - s * 0.4, cx, cy - s * 0.26);
    ctx.fill();
  },
  pig(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.02, s * 0.4, s * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.3, cy - s * 0.18);
    ctx.lineTo(cx - s * 0.2, cy - s * 0.42);
    ctx.lineTo(cx - s * 0.06, cy - s * 0.24);
    ctx.fill();
    ctx.fillRect(cx - s * 0.26, cy + s * 0.22, s * 0.12, s * 0.2);
    ctx.fillRect(cx + s * 0.12, cy + s * 0.22, s * 0.12, s * 0.2);
    ctx.fillRect(cx + s * 0.32, cy - s * 0.08, s * 0.16, s * 0.18);
  },
  flower(ctx, cx, cy, s) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * s * 0.24, cy + Math.sin(a) * s * 0.24, s * 0.17, 0, TAU);
      ctx.fill();
    }
  },
  cup(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.34, cy - s * 0.2);
    ctx.lineTo(cx + s * 0.2, cy - s * 0.2);
    ctx.quadraticCurveTo(cx + s * 0.2, cy + s * 0.34, cx - s * 0.07, cy + s * 0.34);
    ctx.quadraticCurveTo(cx - s * 0.34, cy + s * 0.34, cx - s * 0.34, cy - s * 0.2);
    ctx.fill();
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    ctx.arc(cx + s * 0.24, cy + s * 0.02, s * 0.14, -1.3, 1.5);
    ctx.stroke();
  },
  cloud(ctx, cx, cy, s) {
    for (const [dx, dy, r] of [[-0.24, 0.08, 0.2], [0, -0.08, 0.28], [0.26, 0.08, 0.2], [0, 0.12, 0.2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, TAU);
      ctx.fill();
    }
  },
  star(ctx, cx, cy, s) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2;
      const r = s * (i % 2 ? 0.2 : 0.44);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  },
  phone(ctx, cx, cy, s) {
    // Hörer: zwei runde Muscheln, dazwischen ein gebogener Griff
    ctx.lineCap = 'round';
    ctx.lineWidth = s * 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.34, s * 0.42, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + d * s * 0.33, cy + s * 0.02, s * 0.15, s * 0.1, d * 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.fillRect(cx - s * 0.3, cy + s * 0.2, s * 0.6, s * 0.2);
  },
  plug(ctx, cx, cy, s) {
    ctx.fillRect(cx - s * 0.14, cy - s * 0.44, s * 0.08, s * 0.22);
    ctx.fillRect(cx + s * 0.06, cy - s * 0.44, s * 0.08, s * 0.22);
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.26, cy - s * 0.24);
    ctx.lineTo(cx + s * 0.26, cy - s * 0.24);
    ctx.lineTo(cx + s * 0.26, cy);
    ctx.quadraticCurveTo(cx + s * 0.26, cy + s * 0.24, cx + s * 0.05, cy + s * 0.26);
    ctx.lineTo(cx + s * 0.05, cy + s * 0.46);
    ctx.lineTo(cx - s * 0.05, cy + s * 0.46);
    ctx.lineTo(cx - s * 0.05, cy + s * 0.26);
    ctx.quadraticCurveTo(cx - s * 0.26, cy + s * 0.24, cx - s * 0.26, cy);
    ctx.closePath();
    ctx.fill();
  },
};

function fitFont(ctx, text, size, maxW, weight = 'bold') {
  let s = size;
  ctx.font = `${weight} ${s}px ${FONT}`;
  while (ctx.measureText(text).width > maxW && s > 10) {
    s -= 1;
    ctx.font = `${weight} ${s}px ${FONT}`;
  }
  return s;
}

/** Ladenschild: farbige Tafel mit feinem Rand, optional kleiner Zeichnung links. */
function drawSign(ctx, x, y, w, h, { text, bg, fg, icon = null, line = fg }) {
  ctx.fillStyle = bg;
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.strokeStyle = line;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  ctx.globalAlpha = 1;
  ctx.fillStyle = fg;
  ctx.strokeStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const iw = icon ? h * 0.72 : 0;
  fitFont(ctx, text, h * 0.56, w - 34 - iw - (icon ? 10 : 0));
  const tw = ctx.measureText(text).width;
  const x0 = x + (w - tw - iw - (icon ? 10 : 0)) / 2;
  if (icon) ICONS[icon](ctx, x0 + iw / 2, y + h / 2, iw);
  ctx.textAlign = 'left';
  ctx.fillText(text, x0 + iw + (icon ? 10 : 0), y + h / 2 + 2);
}

function drawSymbol(ctx, x, y, w, h, kind) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const fill = (c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  };
  const letter = (text, c, size = h * 0.66) => {
    const t = wort(text);
    ctx.fillStyle = c;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(ctx, t, size, w - 12);
    ctx.fillText(t, cx, cy + 2);
  };
  switch (kind) {
    case 'white':
      fill('#ffffff');
      break;
    case 'bus': // Haltestelle: gelbe Scheibe, grüner Rand, grünes H
      fill('#fdfbf5');
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(cx, cy, h * 0.46, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#2f8f4e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, h * 0.4, 0, TAU);
      ctx.stroke();
      letter('H', '#2f8f4e', h * 0.58);
      break;
    case 'park':
      fill('#1f5fae');
      letter('P', '#fdfbf5', h * 0.78);
      break;
    case 'charge':
      fill('#2f8f4e');
      ctx.fillStyle = '#fdfbf5';
      ctx.strokeStyle = '#fdfbf5';
      ICONS.plug(ctx, cx, cy, h * 0.8);
      break;
    case 'mail':
      fill('#ffd23f');
      ctx.strokeStyle = '#3a3f47';
      ctx.lineWidth = 4;
      ctx.strokeRect(cx - 20, cy - 13, 40, 26);
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy - 13);
      ctx.lineTo(cx, cy + 4);
      ctx.lineTo(cx + 20, cy - 13);
      ctx.stroke();
      break;
    case 'info':
      fill('#1f5fae');
      letter('i', '#fdfbf5', h * 0.8);
      break;
    case 'live': // das Logo des Streams als kleines Schild
      fill('#33363c');
      ctx.strokeStyle = '#fdfbf5';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 6, y + 16, w - 12, h - 32);
      letter('LIVE', '#fdfbf5', h * 0.34);
      break;
    case 'heart':
      fill('#fdfbf5');
      ctx.fillStyle = '#e5483a';
      ICONS.heart(ctx, cx, cy, h * 0.9);
      break;
    case 'euro':
      fill('#e5483a');
      letter('€', '#fdfbf5', h * 0.74);
      break;
    case 'tram':
      fill('#fdfbf5');
      letter('Tram', '#1f5fae', h * 0.4);
      break;
    case 'taxi':
      fill('#ffd23f');
      letter('TAXI', '#3a3f47', h * 0.36);
      break;
    case 'glass':
      fill('#4fae6a');
      letter('Glas', '#fdfbf5', h * 0.4);
      break;
    case 'paper':
      fill('#3f8fd0');
      letter('Papier', '#fdfbf5', h * 0.32);
      break;
    case 'ticket':
      fill('#f08a2c');
      letter('Karten', '#fdfbf5', h * 0.32);
      break;
    case 'phone': // Telefonzelle: dunkler Hörer auf Gelb
      fill('#ffd23f');
      ctx.fillStyle = '#3a3f47';
      ctx.strokeStyle = '#3a3f47';
      ICONS.phone(ctx, cx, cy, h * 0.78);
      break;
    case 'phoneRed': // rote Zelle: weißer Hörer auf dunklem Leuchtband
      fill('#3a3f47');
      ctx.fillStyle = '#fdfbf5';
      ctx.strokeStyle = '#fdfbf5';
      ICONS.phone(ctx, cx, cy, h * 0.78);
      break;
    case 'open':
      fill('#4fae6a');
      letter('offen', '#fdfbf5', h * 0.36);
      break;
    default: { // Tempo-Schilder: '30', '50'
      fill('#fdfbf5');
      ctx.strokeStyle = '#e5483a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, h * 0.4, 0, TAU);
      ctx.stroke();
      letter(kind, '#3a3f47', h * 0.44);
    }
  }
}

/** Plakate für Litfaßsäule und Wartehäuschen. */
function drawPoster(ctx, x, y, w, h, kind) {
  const cx = x + w / 2;
  const P = {
    fest: ['#ffd98a', '#e5483a', 'Stadtfest', 'am Brunnen'],
    floh: ['#d8ecf5', '#3f6fa8', 'Flohmarkt', 'jeden Sonntag'],
    live: ['#3a3f47', '#fdfbf5', 'Mini Adam', 'heute LIVE!'],
  }[kind].map(wort);
  ctx.fillStyle = P[0];
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = P[1];
  ctx.strokeStyle = P[1];
  if (kind === 'fest') {
    // Wimpelkette
    const cols = ['#e5483a', '#3f8fd0', '#4fae6a', '#f2b632'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath();
      ctx.moveTo(x + 8 + i * 19, y + 16);
      ctx.lineTo(x + 26 + i * 19, y + 16);
      ctx.lineTo(x + 17 + i * 19, y + 40);
      ctx.fill();
    }
    ctx.fillStyle = '#3f8fd0';
    ICONS.star(ctx, cx, y + 86, 56);
  } else if (kind === 'floh') {
    ICONS.cup(ctx, cx - 26, y + 62, 46);
    ICONS.book(ctx, cx + 26, y + 62, 46);
  } else {
    ICONS.heart(ctx, cx, y + 62, 70);
  }
  ctx.fillStyle = P[1];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, P[2], 26, w - 14);
  ctx.fillText(P[2], cx, y + h - 62);
  fitFont(ctx, P[3], 17, w - 14, 'normal');
  ctx.fillText(P[3], cx, y + h - 32);
}

/** Pappschilder der Fans. */
function drawFan(ctx, x, y, w, h, texte) {
  const [a, b, bg, fg] = texte.map(wort);
  ctx.fillStyle = bg;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, a, 34, w - 16);
  ctx.fillText(a, x + w / 2, y + h * (b ? 0.34 : 0.5));
  if (b === '♥') {
    ctx.fillStyle = '#e5483a';
    ICONS.heart(ctx, x + w / 2, y + h * 0.72, h * 0.4);
  } else if (b) {
    fitFont(ctx, b, 30, w - 16);
    ctx.fillText(b, x + w / 2, y + h * 0.7);
  }
}

const TINTE = '#3a3f47'; // Schrift der Fan-Schilder
const NACHTBLAU = '#34466b';
const S = (text, bg, fg, icon) => (ctx, x, y, w, h) => drawSign(ctx, x, y, w, h, { text: wort(text), bg, fg, icon });
// [Schlüssel, Breite, Höhe, Zeichenfunktion]; die Reihenfolge bestimmt die Lage im Atlas (Regalverfahren).
const ATLAS_ITEMS = [
  // lange Ladenschilder
  ['inn', 512, 64, S('Gasthof Zum Goldenen Mikro', '#2f5f43', '#f0c04a')],
  ['books', 512, 64, S('Buchhandlung Lesezeichen', '#2d5d6b', '#fff3d6', 'book')],
  ['travel', 512, 64, S('Reisebüro Immer Woanders', '#3f8fd0', '#fdfbf5', 'cloud')],
  ['hotel', 512, 64, S('Hotel Goldener Brunnen', NACHTBLAU, '#f0c04a')],
  ['toys', 512, 64, S('Spielwaren Plüsch & Co.', '#f08a2c', '#fdfbf5', 'heart')],
  ['doner', 512, 64, S('Döner · Imbiss · Pommes', '#e5483a', '#ffd98a')],
  ['market', 512, 64, S('Frischemarkt Wolke 7', '#3f8fd0', '#fdfbf5', 'cloud')],
  ['driving', 512, 64, S('Fahrschule Linke Spur', '#fdfbf5', '#1f5fae')],
  // mittlere Ladenschilder (je zwei) und daneben ein kurzes
  ['bakery', 384, 64, S('Bäckerei Bimmel', '#8a5a3c', '#fff3d6', 'bell')],
  ['ice', 384, 64, S('Eiscafé Elsa', '#f4a6c0', '#fdfbf5', 'cone')],
  ['s:hotel', 256, 64, S('HOTEL', NACHTBLAU, '#f0c04a')],
  ['kiosk', 384, 64, S('Kiosk Ehrenmensch', '#2f8f4e', '#fdfbf5', 'heart')],
  ['pharmacy', 384, 64, S('Apotheke am Brunnen', '#fdfbf5', '#2f8f4e', 'cross')],
  ['s:kino', 256, 64, S('KINO', '#b5523b', '#ffd98a', 'star')],
  ['bank', 384, 64, S('Sparschwein-Kasse', '#e5483a', '#fdfbf5', 'pig')],
  ['flowers', 384, 64, S('Blumen Efeu', '#e6f2d5', '#2f8f4e', 'flower')],
  ['s:rathaus', 256, 64, S('RATHAUS', '#fff3d6', '#6b4a36')],
  ['veg', 384, 64, S('Obst & Gemüse Dachs', '#ffe1a8', '#2f8f4e')],
  ['cafe', 384, 64, S('Café Bananensaft', '#ffd23f', '#6b4a36', 'cup')],
  ['s:bahnhof', 256, 64, S('BAHNHOF', '#fdfbf5', NACHTBLAU)],
  ['hair', 384, 64, S('Friseur Haarmonie', '#b07cc6', '#fdfbf5')],
  ['cinema', 384, 64, S('Skyline-Lichtspiele', '#b5523b', '#ffd98a', 'star')],
  ['s:schule', 256, 64, S('SCHULE', '#fff3d6', '#3f6fa8')],
  ['electro', 384, 64, S('Elektro Funkloch', '#3f6fa8', '#fdfbf5', 'plug')],
  ['pizza', 384, 64, S('Pizzeria Bella Navi', '#fff3d6', '#e5483a')],
  ['s:feuerwehr', 256, 64, S('FEUERWEHR', '#e5483a', '#fdfbf5')],
];
// Unterer Teil des Atlas (ab y = 640) von Hand gesetzt: kurze Schriftzüge, drei Plakate, vier Fan-Schilder, dazwischen die
// Zeichen.
const SYMBOLS = ['white', 'bus', 'park', 'charge', 'mail', 'info', 'live', 'heart', 'euro', 'tram', 'taxi', 'glass', 'paper', 'ticket', 'open', '30', '50', 'phone', 'phoneRed'];
const ATLAS_FIXED = [
  // kurze Schriftzüge für große Häuser; rechts daneben (ab x = 768) liegt ein Fan-Schild (schilder.js PLAETZE)
  ['s:kaufhaus', 0, 640, 256, 64, S('KAUFHAUS', '#fdfbf5', '#e5483a')],
  ['s:parkhaus', 256, 640, 256, 64, S('PARKHAUS', '#1f5fae', '#fdfbf5')],
  ['s:messe', 512, 640, 256, 64, S('MESSE', '#fdfbf5', '#3f6fa8')],
  ['s:ladepark', 0, 704, 256, 64, S('LADEPARK', '#2f8f4e', '#fdfbf5', 'plug')],
  ['s:ramen', 256, 704, 256, 64, S('RAMEN', '#fdfbf5', '#e5483a')],
  ['s:cafe', 512, 704, 256, 64, S('CAFÉ', '#fff3d6', '#8a5a3c', 'cup')],
  ['p:fest', 0, 768, 128, 192, (c, x, y, w, h) => drawPoster(c, x, y, w, h, 'fest')],
  ['p:floh', 128, 768, 128, 192, (c, x, y, w, h) => drawPoster(c, x, y, w, h, 'floh')],
  ['p:live', 256, 768, 128, 192, (c, x, y, w, h) => drawPoster(c, x, y, w, h, 'live')],
  ['f:hallo', 384, 768, 160, 96, (c, x, y, w, h) => drawFan(c, x, y, w, h, ['Hallo', 'Mini Adam!', '#fff3d6', TINTE])],
  ['f:danke', 544, 768, 160, 96, (c, x, y, w, h) => drawFan(c, x, y, w, h, ['Danke Adam', '♥', '#fdfbf5', TINTE])],
  ['f:ehre', 384, 864, 160, 96, (c, x, y, w, h) => drawFan(c, x, y, w, h, ['Ehrenmensch!', '', '#ffd23f', TINTE])],
  ['f:live', 544, 864, 160, 96, (c, x, y, w, h) => drawFan(c, x, y, w, h, ['LIVE', '♥', TINTE, '#fdfbf5'])],
  // Unter dem Schriftzug der Großfamilie nutzt die Inschrift die letzten 128 × 32 Pixel.
  ['s:kurhaus', 1920, 1632, 128, 32, (ctx, x, y, w, h) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - PAD, y - PAD, w + 2 * PAD, h + 2 * PAD);
    ctx.fillStyle = css(PAL.walnut);
    ctx.save();
    ctx.font = '19px sans-serif';
    ctx.letterSpacing = '4px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AQUIS MATTIACIS', x + w / 2, y + h / 2, w - 4);
    ctx.restore();
  }],
  ['s:markthalle', 0, 960, 256, 64, S('MARKTHALLE', '#fff3d6', '#b5523b')],
  ['s:zoo', 256, 960, 128, 64, S('ZOO', '#4fae6a', '#fdfbf5')],
  ['s:hafen', 384, 960, 256, 64, S('HAFEN', NACHTBLAU, '#fdfbf5')],
  // Kleine Sonnenkachel im letzten freien Quadrat neben dem Hafenschild.
  ['sonne', 640, 960, 64, 64, (ctx, x, y, w, h) => {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.fillStyle = 'rgb(246,219,153)';
    ctx.fillRect(-32, -32, 64, 64);
    ctx.fillStyle = 'rgb(44,94,119)';
    ctx.fillRect(-26, -26, 52, 52);
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI / 8);
      ctx.beginPath();
      ctx.moveTo(-2, 11);
      ctx.lineTo(0, i % 2 ? 18 : 23);
      ctx.lineTo(2, 11);
      ctx.fillStyle = i % 2 ? 'rgb(255,230,171)' : 'rgb(246,169,66)';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(255,199,79)';
    ctx.fill();
  }],
  // Freies Feld neben dem letzten Symbol. Acht lackierte Lamellen mit Schattenfuge und Lichtkante.
  ['lamellen', 960, 960, 64, 64, (ctx, x, y, w, h) => {
    for (let i = 0; i < 8; i++) {
      const t = y + i * h / 8;
      const g = ctx.createLinearGradient(0, t, 0, t + h / 8);
      g.addColorStop(0, 'rgb(135,145,152)');
      g.addColorStop(0.35, 'rgb(200,212,220)');
      g.addColorStop(1, 'white');
      ctx.fillStyle = g;
      ctx.fillRect(x, t, w, h / 8);
    }
  }],
  // Zeichen: 5 × 4 rechts
  ...SYMBOLS.map((k, i) => ['y:' + k, 704 + (i % 5) * 64, 768 + Math.floor(i / 5) * 64, 64, 64, (c, x, y, w, h) => drawSymbol(c, x, y, w, h, k)]),
];

// Lage aller Felder; 4 px Rand um jedes Feld (gegen Ausbluten in den Mip-Stufen)
const PAD = 4;
const cells = new Map();
const drawers = new Map();
{
  // Ladenschilder: Regale von links nach rechts, 64 px hoch
  let x = 0;
  let y = 0;
  for (const [key, w, h, draw] of ATLAS_ITEMS) {
    if (x + w > ATLAS_ALT) {
      x = 0;
      y += h;
    }
    cells.set(key, { x: x + PAD, y: y + PAD, w: w - 2 * PAD, h: h - 2 * PAD });
    drawers.set(key, draw);
    x += w;
  }
  for (const [key, cx, cy, w, h, draw] of [...ATLAS_FIXED, MARKT_FELD, ...SCHILD_FELDER]) {
    cells.set(key, { x: cx + PAD, y: cy + PAD, w: w - 2 * PAD, h: h - 2 * PAD });
    drawers.set(key, draw);
  }
}

const FELDER = [...cells];
/** Alle Felder des Atlas: [Schlüssel, x, y, w, h] in Pixeln, samt dem Rand um jedes. */
export const atlasFelder = () => FELDER.map(([key, c]) => [key, c.x - PAD, c.y - PAD, c.w + 2 * PAD, c.h + 2 * PAD]);
/** UV-Rechteck [u0, v0, u1, v1] eines Atlas-Felds (v0 = Unterkante). */
export function atlasUV(key) {
  const c = cells.get(key);
  if (!c) throw new Error('Atlas-Feld fehlt: ' + key);
  return [c.x / ATLAS, 1 - (c.y + c.h) / ATLAS, (c.x + c.w) / ATLAS, 1 - c.y / ATLAS];
}
/** Seitenverhältnis (Breite : Höhe) eines Atlas-Felds. */
export function atlasAspect(key) {
  const c = cells.get(key);
  return c.w / c.h;
}
/** Der Pixel (x, y) des Atlas als Anteil seines Felds key von links oben: [0 … 1, 0 … 1]. */
export function feldAnteil(key, x, y) {
  const c = cells.get(key);
  return [(x - c.x) / c.w, (y - c.y) / c.h];
}
const WHITE = cells.get('y:white');
const WHITE_U = (WHITE.x + WHITE.w / 2) / ATLAS;
const WHITE_V = 1 - (WHITE.y + WHITE.h / 2) / ATLAS;
// Derselbe weiße Atlasfleck, zwölf Pixel rechts vom Mittelpunkt. Nur ausgewählte
// Scheiben und Laternen haben diese UV-Koordinate. Rahmen und Gardinen liegen weiter davor.
export const FENSTER_U = WHITE_U + 12 / ATLAS;
// Sechs Pixel rechts: Stoff vor einer hellen Scheibe (Gardine, Rollo). Das Licht dahinter scheint gedämpft und wärmer hindurch
export const SCHEIN_U = WHITE_U + 6 / ATLAS;
// Glas liegt im selben weißen Fleck fünf bis zwölf Pixel höher. Welcher der acht es ist, sagt, wie die Scheibe im Rahmen
// steht (scheiben): In einer Häuserzeile hängt keine genau wie die nächste.
const GLAS_AB = 5;
const GLAS_ARTEN = 8;
/** Bildkoordinate V einer Glasfläche; art: beliebige ganze Zahl, gleiche Zahl = gleich gehängte Scheibe. */
export const glasV = (art) => WHITE_V + (GLAS_AB + (((art % GLAS_ARTEN) + GLAS_ARTEN) % GLAS_ARTEN)) / ATLAS;
/**
 * Felder des Atlas, die nachts selbst leuchten: die Leuchtkästen von Kino und Hotel, auch mit den Aufschriften, die sich dort
 * abwechseln (schilder.js). Nachts brannte nur ihr Rahmen, und die Schrift stand schwarz darin.
 */
export const LEUCHTFELDER = ['s:kino', 's:hotel', 'cinema', 'hotel', ...LAEDEN.flatMap((f, i) => (f.an === 'cinema' || f.an === 'hotel' ? ['laden:' + i] : []))];
/** Steht die Ecke in einem dieser Felder? (GLSL, so genau wie grundfelder) */
const imLeuchtfeld = () => LEUCHTFELDER.map((key) => {
  const [u0, v0, u1, v1] = atlasUV(key).map((x, i) => x + (i < 2 ? -0.25 : 0.25) / ATLAS).map((x) => x.toFixed(7));
  return `( uv.x > ${u0} && uv.x < ${u1} && uv.y > ${v0} && uv.y < ${v1} )`;
}).join('\n || ');
const LEUCHTKASTEN = 0.85; // so hell brennt ein Leuchtkasten, im Verhältnis zu seiner Farbe
function fensterlicht(mat) {
  return patch(mat, 'fensterlicht', (shader) => {
    if (!shader.uniforms.uLampe) return;
    // (je Ecke entschieden, an allen drei gleich: So kostet es im Bildpunkt nichts)
    shader.vertexShader = 'varying float vLeuchtfeld;\n' + shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vLeuchtfeld = ${imLeuchtfeld()} ? 1.0 : 0.0;`);
    shader.fragmentShader = 'varying float vLeuchtfeld;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      if (uLampe > 0.0 && abs(vMapUv.y - ${WHITE_V + 6 / ATLAS}) < ${8 / ATLAS}) {
        vec3 ckLicht = abs(vMapUv.x - ${FENSTER_U}) < 0.0001 ? vec3(1.0, 0.49, 0.155) : abs(vMapUv.x - ${SCHEIN_U}) < 0.0001 ? vec3(0.345, 0.157, 0.015) : vec3(0.0);
        totalEmissiveRadiance += ckLicht * (uLampe * (0.50 + diffuseColor.b));
      }
      if (uLampe > 0.0 && vLeuchtfeld > 0.999) totalEmissiveRadiance += diffuseColor.rgb * (uLampe * ${LEUCHTKASTEN});
    `);
  });
}

/**
 * Glas spiegelt: oben den Himmel mit seinen Wolken, darunter die Häuserzeile gegenüber, je flacher der Blick, desto mehr
 * (steil bis 1). Nichts davon wird gezeichnet: Der gespiegelte Strahl trifft gasse Meter vor der Fassade eine gedachte
 * Zeile, und aus dem Treffpunkt folgen Haus, Dach und Fenster. Er wandert mit dem Vorbeifahren wie ein echtes Spiegelbild.
 * Jede Scheibe hängt ein wenig anders im Rahmen (kipp). Ab nah Metern verschwimmen die Einzelheiten, ab fern bleibt nur
 * Himmel oben, Häuser unten: Dort sind die Scheiben wenige Bildpunkte groß und flimmerten sonst. Glaskuppeln und andere
 * schräge Scheiben sind gewölbt: Darin steht nur Himmel, und die Wolken verlaufen.
 */
export const SCHEIBE = { steil: 0.2, raum: 0.7, gasse: 17, haus: 11, kipp: [0.06, 0.045], nah: 60, fern: 140, rund: [0.003, 0.012] };
const SCHEIBEN_VERT = /* glsl */ `#include <begin_vertex>
#ifdef USE_INSTANCING
  vScheibe = ( instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
#else
  vScheibe = transformed;
#endif
`;
// Farben im Verhältnis zum Dunst (fogColor), so folgen sie Tageszeit und Wetter. klar: 1 blauer Himmel, 0 bedeckt
const SCHEIBEN_BILD = /* glsl */ `varying vec3 vScheibe;
#if defined( CW_SUN ) && defined( USE_FOG )
// Spiegelbild (rgb) und sein Anteil (a). n: Normale, v: zum Auge, s: zur Sonne; ort: wo auf der Scheibe; art: welche der
// acht; licht: Sonne; sicht: 1 besonnt … 0 im Schatten; fern: 0 nah … 1 fern; rund: 1, wo sich das Glas so stark wölbt,
// dass die ganze Häuserzeile auf wenige Bildpunkte schrumpft (enge Rundungen): dort standen Streifen und Karos
vec4 cwScheibe( vec3 n, vec3 v, vec3 s, vec3 ort, float art, vec3 licht, vec3 sicht, float klar, float fern, float rund ) {
  vec3 q = normalize( vec3( n.z + 1e-4, 0.0, - n.x ) );
  vec2 k = ( fract( art * vec2( 0.618, 0.382 ) + 0.1 ) - 0.5 ) * vec2( ${SCHEIBE.kipp.map((x) => x.toFixed(3)).join(', ')} );
  vec3 m = normalize( n + q * k.x + vec3( 0.0, k.y, 0.0 ) );
  float f = 1.0 - saturate( dot( m, v ) );
  f *= f;
  f = mix( ${SCHEIBE.steil.toFixed(2)}, 1.0, f * f );
  vec3 r = reflect( - v, m );
  float schraeg = smoothstep( 0.35, 0.6, n.y );
  // Himmel: derselbe Verlauf wie an der Kuppel
  float auf = max( r.y, 0.0 );
  vec3 bild = mix( vec3( 0.41, 0.90, 1.39 ), vec3( 0.10, 0.34, 0.78 ), smoothstep( 0.0, 0.35, auf ) );
  bild = mix( bild, vec3( 0.04, 0.18, 0.47 ), 0.6 * smoothstep( 0.25, 0.9, auf ) );
  bild = mix( bild, vec3( 1.0 ), exp( - 13.0 * auf ) );
  vec2 o = r.xz / ( auf + 0.22 ) * 0.42 + ort.xz * 0.004;
  float weich = 1.0 + 4.5 * schraeg;
  float wolke = max( textureLod( uCloudTex, o, weich ).r, 0.8 * textureLod( uCloudTex, o.yx * 1.7 + 0.4, weich ).r );
  wolke = mix( wolke, 0.2, max( fern, 0.55 * schraeg ) );
  bild = mix( bild, vec3( 2.8, 2.15, 1.38 ), 0.9 * smoothstep( 0.05, 0.55, wolke ) );
  bild = fogColor * mix( vec3( 0.95 ), bild, klar );
  // gegenüber: Häuser von 8 bis 13 m Traufe, Giebel oder Traufe zur Straße
  float weg = ${SCHEIBE.gasse.toFixed(1)} / max( dot( r, n ), 0.06 );
  vec2 p = vec2( dot( ort.xz, q.xz ) + weg * dot( r.xz, q.xz ), ort.y + weg * r.y );
  float nr = p.x * ${(1 / SCHEIBE.haus).toFixed(5)};
  vec2 h = fract( sin( floor( nr ) * vec2( 127.1, 311.7 ) ) * 43758.5453 );
  float traufe = 8.0 + 4.5 * h.x;
  float first = traufe + ( h.y > 0.45 ? 3.4 * ( 1.0 - abs( 2.0 * fract( nr ) - 1.0 ) ) : 2.3 );
  float rand = 0.08 + 0.008 * weg;
  float grob = max( fern, rund );
  float haus = mix( 1.0 - smoothstep( first - rand, first + rand, p.y ), 1.0 - smoothstep( 6.0, 16.0, p.y ), grob ) * ( 1.0 - schraeg );
  vec2 g = abs( fract( vec2( p.x / 2.75, p.y / 3.1 ) ) - 0.5 );
  float offen = ( 1.0 - smoothstep( 0.2, 0.2 + rand * 0.3, g.x ) ) * ( 1.0 - smoothstep( 0.24, 0.24 + rand * 0.3, g.y ) );
  // (fern und bei sehr flachem Blick ist eine Scheibe wenige Bildpunkte breit: Fenster, die hindurchhuschen, flackerten)
  offen = mix( offen, 0.25, max( grob, smoothstep( 45.0, 100.0, weg ) ) );
  vec3 wand = mix( vec3( 0.66, 0.48, 0.29 ), vec3( 0.52, 0.55, 0.50 ), h.y ) * ( 1.0 - 0.62 * offen );
  wand = mix( wand, vec3( 0.36, 0.16, 0.09 ), ( 1.0 - grob ) * smoothstep( traufe - rand, traufe + rand, p.y ) );
  wand = mix( wand, vec3( 0.2 ), 1.0 - smoothstep( - 0.3, 0.3, p.y ) );
  bild = mix( bild, wand * ( fogColor * 0.3 + licht * ( 0.26 * saturate( - dot( n, s ) ) ) ), haus );
  // die Sonne selbst blitzt auf, wenn man genau in ihrem Spiegelbild steht
  bild += sicht * ( 24.0 * ( 1.0 - haus ) * pow( saturate( dot( r, s ) ), 900.0 ) );
  return vec4( bild, f );
}
#endif
`;
const SCHEIBEN_GLSL = /* glsl */ `
#if defined( CW_SUN ) && defined( USE_FOG ) && NUM_DIR_LIGHTS > 0
float ckRund = length( fwidth( vNormal ) ); // Wölbung je Bildpunkt (hier draußen: In einer Verzweigung ist fwidth nicht verlässlich)
vec2 ckW = ( vMapUv - vec2( ${WHITE_U}, ${WHITE_V} ) ) * ${ATLAS}.0;
if ( ckW.y > ${(GLAS_AB - 0.5).toFixed(1)} && ckW.y < ${(GLAS_AB + GLAS_ARTEN - 0.5).toFixed(1)} && abs( ckW.x ) < 13.0 ) {
  vec4 ckBild = cwScheibe( inverseTransformDirection( normal, viewMatrix ), inverseTransformDirection( normalize( vViewPosition ), viewMatrix ),
    inverseTransformDirection( directionalLights[0].direction, viewMatrix ), vScheibe, floor( ckW.y - ${(GLAS_AB - 0.5).toFixed(1)} ),
    directionalLights[0].color * cwSunK, directLight.color, uCloud.z * ${(1 / CLOUD.strength).toFixed(3)},
    smoothstep( ${SCHEIBE.nah.toFixed(1)}, ${SCHEIBE.fern.toFixed(1)}, vViewPosition.z ), smoothstep( ${SCHEIBE.rund.map((x) => x.toFixed(4)).join(', ')}, ckRund ) );
  outgoingLight = totalDiffuse * ( ${SCHEIBE.raum.toFixed(2)} * ( 1.0 - ckBild.a ) ) + totalEmissiveRadiance + ckBild.rgb * ckBild.a;
}
#endif
`;
function scheiben(mat) {
  return patch(mat, 'scheiben', (shader) => {
    if (!shader.uniforms.uCloudTex) return;
    shader.vertexShader = 'varying vec3 vScheibe;\n' + shader.vertexShader.replace('#include <begin_vertex>', SCHEIBEN_VERT);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', () => SCHEIBEN_BILD + 'void main() {').replace('#include <opaque_fragment>', () => SCHEIBEN_GLSL + '#include <opaque_fragment>');
  });
}

/**
 * Grundfelder der Schilder in einem Baustein (geo: seine glänzenden Flächen), oder null, wenn er keines trägt:
 * { nr: je Ecke die Nummer in GRUNDFELDER, von 1 an gezählt (0: keines), folge: die Nummern in der Reihenfolge der Ecken,
 * lagen: wo sie in seinem eigenen Rahmen hängen, je Nummer { x, y, z (Mitte), w, h } in Metern }. Einmal je Baustein
 * gerechnet und an seiner Geometrie gemerkt (wie teilung).
 */
function grundfelder(geo) {
  if (geo.userData.grundfelder !== undefined) return geo.userData.grundfelder;
  const uv = geo.attributes.uv.array;
  const P = geo.attributes.position.array;
  const rand = 0.25 / ATLAS;
  const felder = GRUNDFELDER.map(atlasUV);
  const nr = new Uint8Array(uv.length / 2);
  const box = [];
  const folge = [];
  let k = 0;
  for (let i = 0; i < nr.length; i++) {
    const u = uv[i * 2];
    const v = uv[i * 2 + 1];
    // (Scheiben, Rahmen und Türen: Ecke um Ecke derselbe weiße Fleck des Atlas)
    if (!i || u !== uv[i * 2 - 2] || v !== uv[i * 2 - 1]) k = felder.findIndex((f) => u > f[0] - rand && u < f[2] + rand && v > f[1] - rand && v < f[3] + rand) + 1;
    if (!k) continue;
    nr[i] = k;
    if (!box[k]) {
      box[k] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      folge.push(k);
    }
    const b = box[k];
    for (let a = 0; a < 3; a++) {
      b[a] = Math.min(b[a], P[i * 3 + a]);
      b[a + 3] = Math.max(b[a + 3], P[i * 3 + a]);
    }
  }
  const lagen = box.map(([x0, y0, z0, x1, y1, z1]) => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: y1 - y0 }));
  geo.userData.grundfelder = folge.length ? { nr, folge, lagen } : null;
  return geo.userData.grundfelder;
}
const KINO = GRUNDFELDER.indexOf('cinema') + 1;
/**
 * Verschiebung im Atlas je Grundfeld eines Bausteins (gf: grundfelder): [du, dv] zu dem Feld, das schild(grundfeld, film,
 * lage) nennt. Alle Felder einer Gruppe sind gleich groß, deshalb genügt eine Verschiebung. Plakate an einem Haus mit
 * Kinoschild kündigen Filme an.
 */
function schildVersatz(gf, schild) {
  const out = [];
  const film = gf.folge.includes(KINO);
  for (const k of gf.folge) {
    const alt = cells.get(GRUNDFELDER[k - 1]);
    const neu = cells.get(schild(GRUNDFELDER[k - 1], film, gf.lagen[k]));
    out[k] = [(neu.x - alt.x) / ATLAS, (alt.y - neu.y) / ATLAS];
  }
  return out;
}
/**
 * Was ein Baustein (g: Ergebnis von kit.geo) zum Verschmelzen braucht, vorab rechnen, in Teilen: seine geteilten Ecken
 * (teilung), seine Hülle (koerper) und, wenn sie sich tauschen lassen (schilder), die Grundfelder seiner Schilder.
 * composeGeo kopiert dann nur noch.
 */
export function* vorrechnen(g, schilder = true) {
  for (const t of [g.tint, g.fixed, g.gloss, g.water, g.light, g.roof]) {
    if (!t) continue;
    yield* teilungRaten(t);
    if (!t.boundingBox) t.computeBoundingBox();
    if (schilder && t === g.gloss) grundfelder(t);
    yield;
  }
}

/** Das Feld Nummer i (in der Reihenfolge von atlasFelder) malen. */
function maleFeld(ctx, i) {
  const [key, c] = FELDER[i];
  drawers.get(key)(ctx, c.x, c.y, c.w, c.h, ICONS);
}
// was zwischen und neben den Schildern liegt: Aus der Ferne mischt es sich in ihren Rand
const ATLAS_GRUND = '#fdfbf5';
let atlasTex = null;
function atlasTexture() {
  if (atlasTex) return atlasTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = ATLAS;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = ATLAS_GRUND;
  ctx.fillRect(0, 0, ATLAS, ATLAS);
  const felder = atlasFelder().map(([, ...feld]) => feld);
  felder.forEach(([x, y, w, h], i) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    maleFeld(ctx, i);
    ctx.restore();
  });
  // im Linksverkehr dreht sich jedes Feld an seinem Platz zurück (schrift.js)
  atlasTex = schriftTextur(new THREE.CanvasTexture(cv), felder);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 8;
  return atlasTex;
}

// Flächen vor einer Wand: um ein paar Tiefenstufen nach vorne gezogen, damit sie auch in 800 m Entfernung nicht
// gegen die Wand flimmern. Bewusst ohne den Steigungsanteil (Factor) wie bei FRONT in scenery.js: Der zieht fast
// von der Kante gesehene Flächen (Oberseiten von Rahmenleisten) so weit vor, dass sie durch die Dachkante davor
// stechen. Alle Aufsätze haben hier echten Abstand zur Wand, dafür genügt der feste Anteil.
// Nur zwei Stufen: Eine Stufe wächst mit dem Quadrat der Entfernung (in 550 m sind es 36 mm), und mit sechs schob sich das Glas
// der Hochhäuser zwischen 350 und 760 m vor die Pfeiler, die davor stehen (am Gerät gemessen, 31.12.2026). Was vor dem Glas
// steht, braucht in der Fernform deshalb GLAS_FERN (tools/tiefe-test.mjs).
export const FRONT = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 };
/** So weit (m) steht in der Fernform eine matte Fläche vor dem Glas, damit sie bis in den Dunst davor bleibt. */
export const GLAS_FERN = 0.46;

/** Hängt einen weiteren Shader-Eingriff an ein Material der Fabrik (deren eigener Eingriff, die Weltkrümmung, bleibt). */
export function patch(mat, key, fn) {
  const before = mat.onBeforeCompile;
  const cacheKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    before.call(mat, shader, renderer);
    fn(shader);
  };
  mat.customProgramCacheKey = () => cacheKey.call(mat) + '|' + key;
  return mat;
}

// Weiches Gegenlicht: Die Sonne steht rechts hinter dem Fahrer, also läge jede Fassade der rechten Straßenseite im
// Schatten und liefe mit dem bloßen Himmelslicht grau zu. In einer echten Straße werfen Pflaster und Nachbarhäuser
// Sonnenlicht zurück: Dieses Licht kommt hier aus der Gegenrichtung der Sonne, flach von unten, und hängt an der
// Stärke der Sonne (im Regen verschwindet es von selbst). Dazu kommt das Licht, das der sonnige Boden senkrecht nach
// oben wirft: Unterseiten von Balkonen, Markisen und Traufen bekämen sonst nur das schwache Bodenlicht des Himmels.
const SOFT_GLSL = /* glsl */ `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  vec3 ckUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 ckSun = directionalLights[0].direction;
  vec3 ckFill = normalize(ckUp * (dot(ckSun, ckUp) + 0.3) - ckSun);
  float ckDown = max(-dot(normal, ckUp), 0.0);
  vec3 ckSunColor = directionalLights[0].color;
  #ifdef CW_SUN
    ckSunColor *= cwSunK; // unter einer Wolke wirft auch der Boden weniger Sonne zurück
  #endif
  reflectedLight.indirectDiffuse += ckSunColor * (0.41 * max(dot(normal, ckFill), 0.0) + 0.18 * ckDown) * BRDF_Lambert(material.diffuseColor);
}
#endif
`;
export function soften(mat) {
  return patch(mat, 'soft', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', SOFT_GLSL);
  });
}

/**
 * Der Stoff der Menschen und Tiere (pluesch.js). Alle Orte teilen sich core.pluesch; einen eigenen braucht nur, was in Instanzen
 * dasteht (die Rehe, xxl/forest.js), sonst suchte three.js bei jedem Wechsel dessen Programm neu. ohneWurf: Das Material kommt
 * zum Bisherigen dazu.
 */
export const plueschStoff = (F) => ohneWurf(() => pluesch(soften(Object.assign(F.lambert({ vertexColors: true }), { shadowSide: THREE.FrontSide }))));

const cores = new WeakMap();
/** Gemeinsame Materialien aller Stadt-Bausteine einer Material-Fabrik (ein Satz für alle Baukästen). */
export function cityCore(F) {
  let c = cores.get(F);
  if (!c) {
    const uWater = { value: new THREE.Vector2(0, 0) };
    // Wasserspiel: Stärke 0 … 1, Zeit der Show (BrunnenTV Spezial, scenes/tv.js)
    const uShow = { value: new THREE.Vector2(0, 0) };
    // Bodenflecken: Material erst beim ersten Ort (siehe fleck), bis dahin nur die Regenstärke
    let fleck = null;
    let regen = 0;
    // Scheiben, Rahmen und Schilder; map: der deutsche Atlas oder das Blatt einer anderen Sprache (schilder-sprachen.js)
    const glanz = (map) => scheiben(fensterlicht(soften(F.std({ vertexColors: true, map, roughness: 0.42, metalness: 0, envMapIntensity: 0.8, ...FRONT }))));
    c = {
      F,
      // Schatten von den Vorderseiten: mit dem großen Bias der Sonne (≈ 0,2 m) bliebe sonst unter jedem Dachüberstand
      // ein heller Streifen stehen (die Rückseite der dünnen Dachplatte liegt zu nah an der Wand darunter)
      // weich (curve.js): Kronen, Büsche und Figuren mit weichem Lichtübergang und Kantenlicht, Kontakt-AO am Fuß
      matte: weich(soften(Object.assign(F.lambert({ vertexColors: true }), { shadowSide: THREE.FrontSide })), { aussen: true }),
      pluesch: plueschStoff(F),
      glossy: glanz(atlasTexture()),
      blaetter: new Schilderblaetter({ groesse: ATLAS, grund: ATLAS_GRUND, felder: atlasFelder().map(([, ...feld]) => feld), zeichne: maleFeld, stoff: glanz }),
      water: waterMaterial(F, uWater, uShow),
      // Leuchtendes (Ampel, Lichterketten): ohne Licht und Schatten, damit es auch im Schatten leuchtet
      glow: F.basic({ vertexColors: true }),
      // weiche Bodenflecken (compose, flecken): wie der Bodenschatten der Autos (dieselbe Textur, dasselbe Programm).
      // Angelegt erst, wenn ein Ort sie braucht: Die Textur legt beim Laden wie bisher der Tesla an, mit vier Zahlen aus
      // der Zufallsfolge des Spiels für ihre Kennung. Legte der Baukasten sie an, der vor dem Regen entsteht, zögen die
      // Regenstriche ihre Plätze vier Zahlen später und lägen anders (tools/PRUEFEN.md, „Zufall“).
      get fleck() {
        if (!fleck) fleck = fleckMaterial(F, regen);
        return fleck;
      },
      uWater,
      textMats: new Map(),
      // je Seite (vorn / beidseitig) das zuletzt freigegebene Textmaterial, ohne Leinwand (siehe release)
      textKeep: new Map(),
      // Stärke des Schauers, ob Regen oder Schnee: Danach gehen die Schirme auf (leben.js)
      schauer: 0,
      /** Wasser bewegen: t = Zeit in Sekunden (steht sie, steht das Wasser), rain = Schauer 0 … 1, davon flocken Schnee. */
      setWater(t, rain = 0, flocken = 0) {
        uWater.value.set(t % 3600, rain * (1 - flocken));
        this.schauer = rain;
        // die Bodenflecken werden bei Regen kräftiger, wie die der Autos (dort fehlt der Schatten der Sonne)
        regen = rain;
        if (fleck) fleck.opacity = fleckDeckung(rain);
      },
      /** Wasserspiel der Brunnen (BrunnenTV Spezial): k = Stärke 0 … 1, t = Zeit der Show in Sekunden. */
      setShow(k, t = 0) {
        uShow.value.set(k, t % 3600);
      },
    };
    cores.set(F, c);
  }
  return c;
}

/**
 * Material mit frei gewähltem Text (Ortsschild, Wegweiser, Banner …): draw(ctx, w, h) malt einmal, danach liegt
 * das Material unter key im Cache. Jeder Aufruf zählt einen Nutzer; gibt release() den letzten frei, gehen Material,
 * Textur und Leinwand (die Schilder jedes Orts, an dem der Stream vorbeikommt, blieben sonst bis zum Ende im Speicher).
 */
export function textMaterial(core, schluessel, w, h, draw, { side = THREE.FrontSide } = {}) {
  // (an einem Ort im Ausland zeichnet draw seine Wörter in der Landessprache: aufschriften/sprachen.js wort)
  const lang = schildSprache();
  const key = lang === 'de' ? schluessel : schluessel + '|' + lang;
  let m = core.textMats.get(key);
  if (!m) {
    const cv = schildLeinwand(w, h);
    // Linksverkehr (schrift.js): meldet die Zeichnung Schriftfelder (Wegweiser mit Pfeilen), drehen nur die sich
    // zurück, sonst die ganze Tafel
    const felder = sammleFelder(() => draw(cv.getContext('2d'), w, h));
    const t = schriftTextur(new THREE.CanvasTexture(cv), felder.length ? felder : null);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    m = soften(core.F.lambert({ map: t, side, ...FRONT }));
    Object.assign(m.userData, { textKey: key, textMats: core.textMats, textKeep: core.textKeep, users: 0 });
    core.textMats.set(key, m);
  }
  m.userData.users++;
  return m;
}
const panelGeos = new Map();
/**
 * Tafel mit freiem Text als eigenes Mesh: w × h Meter, Mitte im Ursprung, schaut nach +z. draw(ctx, W, H) malt sie
 * einmal je key auf eine Leinwand mit px Bildpunkten Breite.
 */
export function textPanel(core, key, w, h, px, draw, o) {
  const gk = w + 'x' + h;
  let geo = panelGeos.get(gk);
  if (!geo) {
    geo = new THREE.PlaneGeometry(w, h);
    panelGeos.set(gk, geo);
  }
  const mesh = new THREE.Mesh(geo, textMaterial(core, key, px, Math.max(16, Math.round((px * h) / w)), draw, o));
  mesh.receiveShadow = true;
  return mesh;
}
export { fitFont, FONT };

// ---------------------------------------------------------------------------
// Profil (Radius, Höhe) → Bänder mit Normalen in der Profilebene. Knicke über etwa 44° bleiben scharf,
// flachere Übergänge werden weich gerechnet.
function profBands(prof, crease) {
  const n = prof.length - 1;
  const sn = [];
  for (let j = 0; j < n; j++) {
    const dr = prof[j + 1][0] - prof[j][0];
    const dy = prof[j + 1][1] - prof[j][1];
    const l = Math.hypot(dr, dy) || 1;
    sn.push([dy / l, -dr / l]);
  }
  const avg = (p, q) => {
    const x = p[0] + q[0];
    const y = p[1] + q[1];
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  const out = [];
  for (let j = 0; j < n; j++) {
    let a = sn[j];
    let b = sn[j];
    if (j > 0 && sn[j - 1][0] * sn[j][0] + sn[j - 1][1] * sn[j][1] > crease) a = avg(sn[j - 1], sn[j]);
    if (j < n - 1 && sn[j + 1][0] * sn[j][0] + sn[j + 1][1] * sn[j][1] > crease) b = avg(sn[j + 1], sn[j]);
    out.push({ j, a, b });
  }
  return out;
}

/** Umriss eines Rechtecks mit runden Ecken: [x, z, nx, nz] je Punkt, vorne links beginnend im Uhrzeigersinn von oben. */
function roundRing(w, d, r, seg) {
  const out = [];
  const hx = Math.max(w / 2 - r, 0);
  const hz = Math.max(d / 2 - r, 0);
  const C = [[-hx, hz, -Math.PI / 2], [hx, hz, 0], [hx, -hz, Math.PI / 2], [-hx, -hz, Math.PI]];
  for (const [cx, cz, a0] of C) {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      const s = Math.sin(a);
      const c = Math.cos(a);
      out.push([cx + r * s, cz + r * c, s, c]);
    }
  }
  return out;
}

/**
 * Länge des Vektors (x, y, z), Bit für Bit wie Math.hypot in V8 (durch die größte Seite geteilt, mit Ausgleich summiert),
 * nur ohne dessen Zwischenliste: Beim Bau der Bausteine kostete sie mehr Zeit als alles andere.
 */
function laenge(x, y, z) {
  const a = Math.abs(x);
  const b = Math.abs(y);
  const c = Math.abs(z);
  const max = a > b ? (a > c ? a : c) : b > c ? b : c;
  if (!(max > 0)) return x + y + z; // 0 oder NaN
  const u = a / max;
  const v = b / max;
  const w = c / max;
  const uv = u * u + v * v;
  return Math.sqrt(uv + (w * w - (uv - u * u - v * v))) * max;
}

/**
 * Dreiecke eines ebenen Vielecks (Nummern seiner Ecken): der Fächer um die erste Ecke. An einspringenden Ecken kann er über den
 * Umriss hinausgreifen, dann wird das Vieleck zerlegt (die Dachplatte eines Hochhauses mit kreuzförmigem Grundriss lag sonst auch
 * über seinen vier offenen Ecken).
 */
function vieleck(pts) {
  const normale = ([a, b, c]) => {
    const [p, q, r] = [pts[a], pts[b], pts[c]];
    const [ux, uy, uz, vx, vy, vz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2], r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  const faecher = [];
  for (let i = 1; i < pts.length - 1; i++) faecher.push([0, i, i + 1]);
  const N = faecher.map(normale);
  const summe = [0, 1, 2].map((k) => N.reduce((s, n) => s + n[k], 0));
  const l = laenge(...summe) || 1;
  const vorn = (n) => (n[0] * summe[0] + n[1] * summe[1] + n[2] * summe[2]) / l;
  if (N.every((n) => vorn(n) > -0.002)) return faecher;
  // in die Ebene gelegt, auf die es am größten fällt
  const weg = [0, 1, 2].reduce((a, k) => (Math.abs(summe[k]) > Math.abs(summe[a]) ? k : a), 0);
  const [i, j] = [0, 1, 2].filter((k) => k !== weg);
  const flach = pts.map((p) => new THREE.Vector2(p[i], p[j]));
  return THREE.ShapeUtils.triangulateShape(flach, []).map((d) => (vorn(normale(d)) < 0 ? [d[0], d[2], d[1]] : d));
}

/**
 * Kasten und Hüllkugel der Geometrie g, dieselben wie computeBoundingBox und computeBoundingSphere von three.js, in einem
 * Zug über die Ecken.
 */
export function huelle(g) {
  const P = g.attributes.position.array;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) {
    const v = P[i];
    const a = i % 3;
    if (v < lo[a]) lo[a] = v;
    if (v > hi[a]) hi[a] = v;
  }
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi));
  const c = g.boundingBox.getCenter(new THREE.Vector3());
  let r2 = 0;
  for (let i = 0; i < P.length; i += 3) {
    const x = c.x - P[i];
    const y = c.y - P[i + 1];
    const z = c.z - P[i + 2];
    const d = x * x + y * y + z * z;
    if (d > r2) r2 = d;
  }
  g.boundingSphere = new THREE.Sphere(c, Math.sqrt(r2));
}

// Listen eines Eimers und ihre Zahlen je Ecke: Ort, Normale, Farbe, cwForm, Atlas, Strömung und ihre Art. Ist ein Bau
// fertig, nimmt der nächste sie wieder (VORRAT, je Art des Eimers; die ganz großen nicht), statt neue wachsen zu lassen
const LISTEN = { p: 3, n: 3, c: 3, f: 1, uv: 2, fl: 4, kd: 1 };
const VORRAT = {};
const VORRAT_ECKEN = 24000;

// Ecken eines Achtflachs, zugleich ihre Normalen (Part.kugel)
const ACHTFLACH = [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1];

const KASTENLAUB = mix(CITY.leaf, CITY.leafDark, 0.55); // Laub der Geranien am Fenster
// Farben des Laubs: Eine Kugel in einer davon (Part.ball) ist ein Busch oder eine Baumkrone, kein Stein
const LAUB = new Set([CITY.leaf, CITY.leafDark, ...PAL.crown]);

/** Eine Zahl 0 … 1 zu einem Ort und einer Nummer, immer dieselbe (Streuung ohne die Zufallsfolge des Spiels). */
export const wurfAn = (x, z, i) => {
  const s = Math.sin(x * 127.1 + z * 311.7 + i * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Einheitsvektor in Richtung (x, y, z). */
export const einheit = (x, y, z) => {
  const l = laenge(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/**
 * Halbmesser (m) einer Wand, die sich von der Ecke a zur Ecke b um eine senkrechte Achse dreht: Abstand der Ecken geteilt
 * durch den Unterschied ihrer Normalen, beides waagerecht. 0, wo sie eben ist, auch an einem Bogen oder einem First. P, N:
 * Orte und Normalen, e, q: Lage und Drehung des Teils.
 */
function rundung(P, N, e, q, a, b) {
  const [n, m] = [a, b].map((i) => einheit(...[0, 1, 2].map((k) => q[k] * N[i] + q[k + 3] * N[i + 1] + q[k + 6] * N[i + 2])));
  if (Math.abs(n[0] * m[2] - n[2] * m[0]) < 1e-3) return 0;
  const [x, y, z] = [0, 1, 2].map((k) => P[b + k] - P[a + k]);
  return laenge(e[0] * x + e[4] * y + e[8] * z, 0, e[2] * x + e[6] * y + e[10] * z) / laenge(m[0] - n[0], 0, m[2] - n[2]);
}

/** Ein Eimer: sammelt Dreiecke (Ort, Normale, Farbe, bei G auch Atlas-Koordinaten, bei W die Angaben zur Bewegung). */
class Part {
  constructor(bau, withUv, withFlow = false, gefiltert = false, matt = false) {
    this.bau = bau;
    // Farben dieses Eimers laufen durch den Stilfilter (nicht bei T und R: dort steht Weiß als Faktor der
    // Instanzfarbe; nicht bei W und L: Wasser und Lichter behalten ihre Farbe)
    this.stil = gefiltert;
    this.ecken = 0;
    // Kleinteile (ohneSchatten): von welcher bis vor welche Ecke
    this.klein = [];
    // was das matte Material zeichnet (T, F, R), trägt cwForm (curve.js WEICH): Höhe über dem Fuß in Bandbreiten des
    // Kontakt-AO (Bau.band) und das Kennzeichen organischer Formen (Bau.weich)
    this.vorrat = VORRAT[`${withUv} ${withFlow} ${matt}`] ??= [];
    const leer = new Float32Array(0);
    // platz: so viele Ecken passen hinein, ehe sie wachsen (raum); Orte doppelt genau (vorbau misst an ihnen)
    this.roh = this.vorrat.pop() ?? { platz: 0, p: new Float64Array(0), n: leer, c: leer, f: matt ? leer : null, uv: withUv ? leer : null, fl: withFlow ? leer : null, kd: withFlow ? leer : null };
  }

  /** Fertig (Bau.done): Die Listen gehen zurück in den Vorrat. */
  gib() {
    if (this.roh.platz <= VORRAT_ECKEN) this.vorrat.push(this.roh);
    this.roh = null;
  }

  /** Eine Liste (LISTEN), so weit sie gefüllt ist, oder null. */
  liste(k) {
    return this.roh[k] && this.roh[k].subarray(0, this.ecken * LISTEN[k]);
  }
  get p() {
    return this.liste('p');
  }
  get c() {
    return this.liste('c');
  }
  get uv() {
    return this.liste('uv');
  }

  /** Platz für n weitere Ecken schaffen; Ergebnis: die Listen. */
  raum(n) {
    const { roh } = this;
    if (this.ecken + n > roh.platz) {
      roh.platz = Math.max(this.ecken + n, 2 * roh.platz, 1500);
      for (const k in LISTEN) {
        const alt = this.liste(k);
        if (!alt) continue;
        roh[k] = new alt.constructor(roh.platz * LISTEN[k]);
        roh[k].set(alt);
      }
    }
    return roh;
  }

  /**
   * Dreiecke ablegen. P: Orte, N: Normalen oder null (dann flach je Dreieck), idx: Dreiecksliste, K: Helligkeit je
   * Eckpunkt oder null, UV: Atlas-Koordinaten je Eckpunkt oder null. o.k: Helligkeit, o.g: [unten, oben] als Verlauf.
   * Nur Wasser: o.kind (Art der Bewegung), o.flow ([x, y, z, w] für alle Eckpunkte) oder FL (je Eckpunkt vier Werte).
   */
  _tris(P, N, idx, col, o, K, UV, FL) {
    // b.recol: Farben beim Bauen umfärben (Ortsbrunnen: Stein der Gegend, Figur in Bronze oder Gold; nie das Wasser)
    const rc = this.bau.recol;
    const c = rc && !this.roh.fl && typeof col === 'number' ? rc(col) : col;
    // Schrift und Zeichen aus dem Atlas (UV) bleiben, wie sie sind: Weiß ist dort der Faktor der Textur
    const rgb = lin(this.stil && !UV ? stil(c) : c);
    const B = this.bau;
    const e = B.m.elements;
    const q = B.nm.elements;
    const k0 = o && o.k !== undefined ? o.k : 1;
    let g0 = 1;
    let g1 = 1;
    let ya = 0;
    let yd = 0;
    if (o && o.g) {
      [g0, g1] = o.g;
      let lo = Infinity;
      let hi = -Infinity;
      if (o.gy) [lo, hi] = o.gy;
      else {
        for (let i = 1; i < P.length; i += 3) {
          if (P[i] < lo) lo = P[i];
          if (P[i] > hi) hi = P[i];
        }
      }
      ya = lo;
      yd = hi > lo ? 1 / (hi - lo) : 0;
    }
    const flip = B.flip;
    const kind = (o && o.kind) || 0;
    const flow = o && o.flow;
    const L = this.raum(idx.length);
    // Glas (o.glas: welche Scheibe; false: keins; sonst sagt es die Farbe)
    const glas = L.uv && !L.fl && !UV && o?.glas !== false && (o?.glas !== undefined || GLAS.has(col)) ? glasV(o?.glas ?? Math.round((P[0] + e[12]) * 3.7) + Math.round((P[1] + e[13]) * 2.3)) : WHITE_V;
    const noShade = !!(o && o.flat);
    // An gemauerten Giebeln gehören die senkrechten Stirnflächen zum Mauerwerk.
    const mauer = L.f && (!B.weich || B.weich === STOFFDACH) && B.steine?.get(c);
    const rasen = L.f && !N && !B.weich && typeof c === 'number' && rasenton(c);
    const ziegel = L.f && B.ziegeldach && B.weich === STOFFDACH && typeof c === 'number' && gedeckt(c);
    let r = 0;
    let ecke = this.ecken;
    for (let t = 0; t < idx.length; t += 3) {
      const ia = idx[t] * 3;
      let ib = idx[t + 1] * 3;
      let ic = idx[t + 2] * 3;
      const ux = P[ib] - P[ia];
      const uy = P[ib + 1] - P[ia + 1];
      const uz = P[ib + 2] - P[ia + 2];
      const vx = P[ic] - P[ia];
      const vy = P[ic + 1] - P[ia + 1];
      const vz = P[ic + 2] - P[ia + 2];
      let fx = uy * vz - uz * vy;
      let fy = uz * vx - ux * vz;
      let fz = ux * vy - uy * vx;
      const fl = laenge(fx, fy, fz);
      if (fl < 1e-10) continue; // entartet (z. B. Spitze eines Kegels)
      fx /= fl;
      fy /= fl;
      fz /= fl;
      let aussen = 1;
      if (N && !(o && o.umlauf) && fx * N[ia] + fy * N[ia + 1] + fz * N[ia + 2] < 0) {
        // Umlaufsinn nach den mitgegebenen Normalen richten (Röhren, Ringe; umlauf: true, wenn er schon stimmt)
        const sw = ib;
        ib = ic;
        ic = sw;
        aussen = -1;
      }
      let art = B.weich;
      // Mauerwerk (Bau.steine), wo die Wand steht; Bruchstein und Quader auch, wo sie sich zurücklehnt wie an einer Bastion
      // (o.schwung: auch Backstein, die Normalen bekommt er dann fast waagerecht mit, sonst lässt ihn der Shader glatt). Ist
      // sie rund, zählt für alle ihre Flächen derselbe Halbmesser, und eine Säule, dünner als vier halbe Steine, bleibt glatt
      let eck = null;
      if (mauer && Math.abs(einheit(q[0] * fx + q[3] * fy + q[6] * fz, q[1] * fx + q[4] * fy + q[7] * fz, q[2] * fx + q[5] * fy + q[8] * fz)[1]) < (o?.schwung ? 0.86 : mauer > BACKSTEIN ? 0.45 : 0.1)) {
        const rund = N ? rundung(P, N, e, q, ia, ib) || rundung(P, N, e, q, ia, ic) : 0;
        r ||= rund;
        if (!rund) art = mauer;
        else if (r > verband(mauer).breit / Math.PI) art = rundmauer(r, mauer);
        eck = o?.eck;
      }
      // Rasen: jede größere Fläche in Grasgrün, die nach oben schaut (Vorgarten, Park, Spielfeld), trägt Halme wie Reet. o.rasen: Auch
      // kleine Dreiecke, wo sie zu einer Wiese gehören (Fächer zu runden Ecken): Sonst laufen glatte Streifen durchs Gras
      if (rasen && (fl > 8 || o?.rasen) && einheit(q[0] * fx + q[3] * fy + q[6] * fz, q[1] * fx + q[4] * fy + q[7] * fz, q[2] * fx + q[5] * fy + q[8] * fz)[1] > 0.7) art = RINDE;
      // Ziegel und Schiefer (Bau.ziegeldach): jede größere schräge Dachfläche in ihrer Farbe, First und Gauben bleiben glatt
      if (ziegel && fl > 1.2) {
        const ny = aussen * einheit(q[0] * fx + q[3] * fy + q[6] * fz, q[1] * fx + q[4] * fy + q[7] * fz, q[2] * fx + q[5] * fy + q[8] * fz)[1];
        if (ny > 0.12 && ny < 0.97) art = DACH;
      }
      for (let s = 0; s < 3; s++) {
        const i = s === 0 ? ia : (s === 1) !== flip ? ib : ic;
        const x = P[i];
        const y = P[i + 1];
        const z = P[i + 2];
        const nx = N ? N[i] : fx;
        const ny = N ? N[i + 1] : fy;
        const nz = N ? N[i + 2] : fz;
        const Y = e[1] * x + e[5] * y + e[9] * z + e[13];
        const NX = q[0] * nx + q[3] * ny + q[6] * nz;
        const NY = q[1] * nx + q[4] * ny + q[7] * nz;
        const NZ = q[2] * nx + q[5] * ny + q[8] * nz;
        const nl = laenge(NX, NY, NZ) || 1;
        let k = noShade ? k0 : k0 * B.shade(Y);
        if (L.f) L.f[ecke] = formWert(noShade || !B.band ? null : (Y - (B.licht ?? 0)) / B.band, eck?.[i / 3] ? art + ECKE : art, B.licht !== null);
        // Flächen, die nach unten schauen, bekommen nur Bodenlicht (Himmelslicht von unten und das Licht vom
        // sonnigen Pflaster, siehe SOFT_GLSL): etwas aufhellen, damit Balkone, Markisen und Traufen nicht absaufen
        // (Laub nicht, o.laub: Unter einem Busch und in einer Krone soll es dunkel sein, wie bei den Bäumen, geometrie)
        if (NY < -0.5 * nl && !noShade && !o?.laub) k *= 1 + 1.1 * (-NY / nl - 0.5);
        if (K) k *= K[i / 3];
        if (yd) k *= g0 + (g1 - g0) * Math.min(1, Math.max(0, (y - ya) * yd));
        const a = ecke * 3;
        L.p[a] = e[0] * x + e[4] * y + e[8] * z + e[12];
        L.p[a + 1] = Y;
        L.p[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        L.n[a] = NX / nl;
        L.n[a + 1] = NY / nl;
        L.n[a + 2] = NZ / nl;
        L.c[a] = rgb[0] * k;
        L.c[a + 1] = rgb[1] * k;
        L.c[a + 2] = rgb[2] * k;
        if (L.uv) {
          L.uv[ecke * 2] = UV ? UV[(i / 3) * 2] : o?.licht ? FENSTER_U : o?.schein ? SCHEIN_U : WHITE_U;
          L.uv[ecke * 2 + 1] = UV ? UV[(i / 3) * 2 + 1] : glas;
        }
        if (L.fl) {
          const f = FL || flow;
          const fo = FL ? (i / 3) * 4 : 0;
          const b = ecke * 4;
          if (!f) L.fl.fill(0, b, b + 4);
          else {
            // Geschwindigkeiten (kind ab 2) drehen sich mit dem Bauteil
            const dreht = kind >= 2;
            for (let j = 0; j < 3; j++) L.fl[b + j] = dreht ? e[j] * f[fo] + e[4 + j] * f[fo + 1] + e[8 + j] * f[fo + 2] : f[fo + j];
            L.fl[b + 3] = f[fo + 3];
          }
          L.kd[ecke] = kind;
        }
        ecke++;
      }
    }
    this.ecken = ecke;
    return this;
  }

  /**
   * Fertige Geometrie mit eigenen Farben je Ecke (linear) und Normalen ablegen, mit oder ohne Index: die Laubkronen und
   * Fichten der Orte (kit/baeume.js polsterKrone, fichteKrone). Lage und Normalen folgen der Lage des Bauteils, die
   * Farben bekommen den Bodenschatten wie alle; Stilfilter und Umfärben nicht (die Farben sind schon die der Palette),
   * auch nicht das Aufhellen nach unten (die dunklen Unterseiten der Polster sind gewollt). Organisch (weich); eine
   * Geometrie kann in userData.form selbst mitbringen, was sie ist (Nadeln: kit/baeume.js).
   */
  geometrie(g, form = g.userData.form ?? true) {
    const B = this.bau;
    const e = B.m.elements;
    const q = B.nm.elements;
    const P = g.attributes.position.array;
    const N = g.attributes.normal.array;
    const C = g.attributes.color.array;
    const n = g.index ? g.index.count : g.attributes.position.count;
    const L = this.raum(n);
    let ecke = this.ecken;
    for (let t = 0; t < n; t += 3) {
      for (let s = 0; s < 3; s++) {
        const k = t + (s === 0 ? 0 : (s === 1) !== B.flip ? 1 : 2);
        const i = (g.index ? g.index.getX(k) : k) * 3;
        const x = P[i];
        const y = P[i + 1];
        const z = P[i + 2];
        const Y = e[1] * x + e[5] * y + e[9] * z + e[13];
        const NX = q[0] * N[i] + q[3] * N[i + 1] + q[6] * N[i + 2];
        const NY = q[1] * N[i] + q[4] * N[i + 1] + q[7] * N[i + 2];
        const NZ = q[2] * N[i] + q[5] * N[i + 1] + q[8] * N[i + 2];
        const nl = laenge(NX, NY, NZ) || 1;
        const sh = B.shade(Y);
        const a = ecke * 3;
        L.p[a] = e[0] * x + e[4] * y + e[8] * z + e[12];
        L.p[a + 1] = Y;
        L.p[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        L.n[a] = NX / nl;
        L.n[a + 1] = NY / nl;
        L.n[a + 2] = NZ / nl;
        for (let j = 0; j < 3; j++) L.c[a + j] = C[i + j] * sh;
        if (L.f) L.f[ecke] = formWert(B.band ? (Y - (B.licht ?? 0)) / B.band : null, form, B.licht !== null);
        if (L.uv) {
          L.uv[ecke * 2] = WHITE_U;
          L.uv[ecke * 2 + 1] = WHITE_V;
        }
        if (L.fl) {
          L.fl.fill(0, ecke * 4, ecke * 4 + 4);
          L.kd[ecke] = 0;
        }
        ecke++;
      }
    }
    this.ecken = ecke;
    return this;
  }

  /** Was fn ablegt, wirft keinen Schatten: Kleinteile, deren Schatten man nicht sähe. */
  ohneSchatten(fn) {
    const von = this.ecken;
    fn();
    if (this.ecken > von) this.klein.push([von, this.ecken]);
    return this;
  }

  /** Eine ebene Fläche ablegen. Gehört sie zu einem Dach (Bau.dach), merkt es sich, wo sie liegt: Es gibt ihr eine Unterseite. */
  _flach(P, idx, col, o) {
    const von = this.ecken;
    this._tris(P, null, idx, col, o);
    if (this.bau.haut && !o?.beide && this.ecken > von) this.bau.haut.push([this, von, this.ecken]);
    return this;
  }

  tri(a, b, c, col, o) {
    return this._flach([...a, ...b, ...c], o && o.beide ? [0, 1, 2, 0, 2, 1] : [0, 1, 2], col, o);
  }

  /**
   * Freie Dreiecke: P Orte, N Normalen (oder null), idx Dreiecksliste, UV Atlas-Koordinaten je Eckpunkt (oder null),
   * K Helligkeit je Eckpunkt (oder null).
   */
  mesh(P, N, idx, col, o, UV = null, K = null) {
    return this._tris(P, N, idx, col, o, K, UV);
  }

  /** Viereck a → b → c → d (gegen den Uhrzeigersinn von vorne gesehen). o.beide: auch von hinten sichtbar. */
  quad(a, b, c, d, col, o) {
    return this._flach([...a, ...b, ...c, ...d], o && o.beide ? BEIDE : VORN, col, o);
  }

  /** Ebenes Vieleck, auch mit einspringenden Ecken (vieleck). o.beide: auch von hinten sichtbar. */
  poly(pts, col, o) {
    const P = [];
    const idx = [];
    for (const p of pts) P.push(p[0], p[1], p[2]);
    for (const [a, b, c] of vieleck(pts)) {
      idx.push(a, b, c);
      if (o?.beide) idx.push(a, c, b);
    }
    return this._flach(P, idx, col, o);
  }

  /**
   * Rechteck in der Ebene z, schaut nach +z: x = Mitte, y = Unterkante. o.uv = Atlas-Feld [u0, v0, u1, v1].
   * o.beide: auch von hinten sichtbar (Latten, Bleche, Planen, die frei stehen; zwei Dreiecke mehr).
   */
  rect(x, y, z, w, h, col, o) {
    const P = [x - w / 2, y, z, x + w / 2, y, z, x + w / 2, y + h, z, x - w / 2, y + h, z];
    let UV = null;
    if (o && o.uv) {
      const [u0, v0, u1, v1] = o.uv;
      UV = [u0, v0, u1, v0, u1, v1, u0, v1];
    }
    return this._tris(P, null, o && o.beide ? BEIDE : VORN, col, o, null, UV);
  }

  /** Scheibe um (x, y, z), schaut nach +z (o.up: nach oben). */
  disc(x, y, z, r, col, o = {}) {
    const seg = o.seg ?? 16;
    const P = [x, y, z];
    const idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      if (o.up) P.push(x + Math.sin(a) * r, y, z + Math.cos(a) * r);
      else P.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
      if (i < seg) idx.push(0, i + 1, i + 2);
    }
    return this._tris(P, null, idx, col, o);
  }

  /**
   * Pyramidenstumpf: unten w0 × d0, oben w1 × d1, Mitte (x, z), Fuß bei y. o.skip: Seiten weglassen
   * (f vorne +z, k hinten −z, l links −x, r rechts +x, t oben, b unten). Hoch oben an Wahrzeichen bleibt die Unterseite trotz 'b'
   * (hochOben), außer mit o.unten: Dann zeichnet sie der Aufrufer selbst, oder der Kasten steckt mit dem Fuß im nächsten Teil.
   */
  frust(x, y, z, w0, d0, w1, d1, h, col, o) {
    const a = w0 / 2;
    const b = d0 / 2;
    const c = w1 / 2;
    const e = d1 / 2;
    const Y = y + h;
    const P = [
      x - a, y, z - b, x + a, y, z - b, x + a, y, z + b, x - a, y, z + b,
      x - c, Y, z - e, x + c, Y, z - e, x + c, Y, z + e, x - c, Y, z + e,
    ];
    let skip = (o && o.skip) || '';
    if (skip.includes('b') && !o.unten && this.hochOben(x, y, z)) skip = skip.replace('b', '');
    const breit = this.eckquader(col);
    if (breit && Math.max(Math.min(w0, w1), Math.min(d0, d1)) > 2 * breit) return this._mauerkasten(P, breit, skip, col, o);
    const idx = [];
    const face = (ch, i, j, k, l) => {
      if (!skip.includes(ch)) idx.push(i, j, k, i, k, l);
    };
    face('f', 3, 2, 6, 7);
    face('r', 2, 1, 5, 6);
    face('k', 1, 0, 4, 5);
    face('l', 0, 3, 7, 4);
    face('t', 7, 6, 5, 4);
    face('b', 0, 1, 2, 3);
    return this._tris(P, null, idx, col, o);
  }

  /**
   * Beginnt ein Körper mit dem Fuß bei (x, y, z) über Augenhöhe? An Wahrzeichen (Bau.hoch) bekommt er dann aus der Nähe immer eine
   * Unterseite: Was auf einer schmaleren Mauer steht oder auskragt, war von der Straße aus sonst unten offen, und der Himmel schien durch.
   * Glas nicht: Fensterbänder und Scheiben sitzen vor einer Wand, und nachts leuchtete ihre Unterseite im Haus.
   */
  hochOben(x, y, z) {
    const { hoch, m: { elements: e } } = this.bau;
    const glas = this.roh.uv && !this.roh.fl;
    return hoch < Infinity && !glas && e[5] > 0.9 * laenge(e[4], e[5], e[6]) && e[1] * x + e[5] * y + e[9] * z + e[13] > hoch;
  }

  /** Woraus eine Mauer in dieser Farbe besteht (Bau.steine: BACKSTEIN, BRUCHSTEIN …, curve.js), 0: Sie ist glatt. */
  mauerart(col) {
    const B = this.bau;
    if (!this.roh.f || B.weich || !B.steine) return 0;
    return B.steine.get(B.recol && typeof col === 'number' ? B.recol(col) : col) ?? 0;
  }

  /**
   * So breit ist der Streifen mit den Eckquadern an einer Mauer in dieser Farbe (curve.js ECKE), 0: Sie hat keine. In den
   * Maßen des Bauteils: Steine sind auch an einem verkleinerten Bau (berge.js verkleinert) so groß wie überall.
   */
  eckquader(col) {
    const art = this.mauerart(col);
    const { elements: e } = this.bau.m;
    return art === BRUCHSTEIN || art === BRUCHSTEIN + GROSS ? (STEINE.ecke.saum * verband(art).breit) / laenge(e[0], e[1], e[2]) : 0;
  }

  /**
   * Kasten aus Bruchstein (frust, P seine acht Ecken): Jede Seite, die breit genug ist, hat links und rechts einen Streifen
   * für die Eckquader. Deckel und Boden haben dieselben Ecken wie die Seiten, sonst sähe man in der gebogenen Welt durch
   * feine Spalte.
   */
  _mauerkasten(P, breit, skip, col, o) {
    const Q = [];
    const idx = [];
    const eck = [];
    const punkt = (i, j, m) => {
      // m Meter von der Ecke i auf dem Weg zur Ecke j
      const [a, b] = [i * 3, j * 3];
      const t = m ? m / laenge(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]) : 0;
      return [0, 1, 2].map((k) => P[a + k] + (P[b + k] - P[a + k]) * t);
    };
    // unten und oben rundum, von oben gesehen gegen den Uhrzeigersinn
    const ringe = [[], []];
    for (const [ch, i, j] of [['f', 3, 2], ['r', 2, 1], ['k', 1, 0], ['l', 0, 3]]) {
      const lang = Math.min(...[0, 4].map((h) => laenge(P[(j + h) * 3] - P[(i + h) * 3], 0, P[(j + h) * 3 + 2] - P[(i + h) * 3 + 2])));
      const reihen = [0, 4].map((h) => (lang > 2 * breit ? [punkt(i + h, j + h, 0), punkt(i + h, j + h, breit), punkt(j + h, i + h, breit), punkt(j + h, i + h, 0)] : [punkt(i + h, j + h, 0), punkt(j + h, i + h, 0)]));
      reihen.forEach((r, h) => ringe[h].push(...r.slice(0, -1)));
      if (skip.includes(ch)) continue;
      const n = reihen[0].length;
      const von = Q.length / 3;
      reihen.forEach((r) => r.forEach((p, k) => {
        Q.push(...p);
        eck.push(n === 4 && (k === 0 || k === 3) ? 1 : 0);
      }));
      for (let k = 0; k < n - 1; k++) idx.push(von + k, von + k + 1, von + n + k + 1, von + k, von + n + k + 1, von + n + k);
    }
    ringe.forEach((ring, h) => {
      if (skip.includes(h ? 't' : 'b')) return;
      const von = Q.length / 3;
      Q.push(...[0, 1, 2].map((k) => (P[h * 12 + k] + P[h * 12 + 6 + k]) / 2));
      eck.push(0);
      for (const p of ring) {
        Q.push(...p);
        eck.push(0);
      }
      ring.forEach((_, k) => {
        const [a, b] = [von + 1 + k, von + 1 + ((k + 1) % ring.length)];
        idx.push(von, ...(h ? [a, b] : [b, a]));
      });
    });
    return this._tris(Q, null, idx, col, { ...o, eck });
  }

  /** Quader: Mitte (x, z), Fuß bei y. */
  box(x, y, z, w, h, d, col, o) {
    return this.frust(x, y, z, w, d, w, d, h, col, o);
  }

  /**
   * Rotationskörper um die Senkrechte durch (x, z): prof = [[Radius, Höhe], …] von unten nach oben.
   * o.seg Teilung, o.sx / o.sz elliptisch, o.a0 / o.a1 Teilbogen (0 = vorne, wächst nach rechts; nur a0: voller
   * Umlauf ab a0), o.ks Helligkeit
   * je Profilpunkt, o.top / o.bottom Deckel (oben standardmäßig zu, unten offen; an Wahrzeichen aus der Nähe auch unten zu sind
   * Dächer, denn sie stehen über ihre Mauer hinaus, siehe Bau.dach, und was hoch oben beginnt, hochOben). col darf je Band eine
   * Farbe sein.
   * o.facet: ebene Flächen statt runder Schattierung (Achtecke). Türme aus Naturstein haben immer eine Ecke genau links und
   * rechts, denn dort kehren die Reihen ihrer Steine um (curve.js WEICH_BEGIN).
   */
  lathe(x, y, z, prof, col, o = {}) {
    // je Profilpunkt eine Helligkeit, je Band eine Farbe: Fehlt eine, wird die Ecke NaN (Audit 8, Befund BK-1,
    // 16.12.2026: der Eimer des Ziehbrunnens, ks mit 7 statt 8 Werten, 84 Ecken mit Farbe NaN in 22 Ortsbrunnen)
    if (o.ks && o.ks.length < prof.length) throw new Error(`lathe: ${o.ks.length} Werte in ks für ${prof.length} Profilpunkte`);
    if (Array.isArray(col) && col.length < prof.length - 1) throw new Error(`lathe: ${col.length} Farben für ${prof.length - 1} Bänder`);
    const natur = !o.facet && o.a1 === undefined && (Array.isArray(col) ? col : [col]).some((c) => this.mauerart(c) > BACKSTEIN);
    const seg = natur ? 4 * Math.ceil((o.seg ?? 10) / 4) : o.seg ?? 10;
    const a0 = o.a0 ?? 0;
    // ohne a1 ein voller Umlauf ab a0 (gedrehte Achtecke, Pyramiden): früher endete er bei 2π, dann fehlte ein Keil
    // der Breite a0 und die Seiten wurden ungleich – an Mühlen und Türmen sah man durch den Spalt (Code-Audit 6)
    const a1 = o.a1 ?? a0 + TAU;
    const sx = o.sx ?? 1;
    const sz = o.sz ?? 1;
    const sn = [];
    const cs = [];
    const hx = [];
    const hz = [];
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg;
      const s = Math.sin(a);
      const c = Math.cos(a);
      sn.push(s * sx);
      cs.push(c * sz);
      const l = Math.hypot(s / sx, c / sz);
      hx.push(s / sx / l);
      hz.push(c / sz / l);
    }
    const oo = { ...o, gy: o.g ? [y + prof[0][1], y + prof[prof.length - 1][1]] : undefined };
    for (const b of profBands(prof, o.crease ?? 0.72)) {
      const [r0, y0] = prof[b.j];
      const [r1, y1] = prof[b.j + 1];
      const P = [];
      const N = [];
      const K = o.ks ? [] : null;
      const idx = [];
      for (let i = 0; i <= seg; i++) {
        P.push(x + r0 * sn[i], y + y0, z + r0 * cs[i], x + r1 * sn[i], y + y1, z + r1 * cs[i]);
        N.push(hx[i] * b.a[0], b.a[1], hz[i] * b.a[0], hx[i] * b.b[0], b.b[1], hz[i] * b.b[0]);
        if (K) K.push(o.ks[b.j], o.ks[b.j + 1]);
        if (i < seg) {
          const p = i * 2;
          idx.push(p, p + 2, p + 3, p, p + 3, p + 1);
        }
      }
      this._tris(P, o.facet ? null : N, idx, Array.isArray(col) ? col[b.j] : col, oo, K);
    }
    const cap = (j, up) => {
      const [r, yy] = prof[j];
      if (r < 1e-6) return;
      const P = [x, y + yy, z];
      const idx = [];
      for (let i = 0; i <= seg; i++) {
        P.push(x + r * sn[i], y + yy, z + r * cs[i]);
        if (i < seg) {
          if (up) idx.push(0, i + 1, i + 2);
          else idx.push(0, i + 2, i + 1);
        }
      }
      const c = Array.isArray(col) ? col[Math.min(j, col.length - 1)] : col;
      this._tris(P, null, idx, c, { ...oo, k: (o.k ?? 1) * (o.ks ? o.ks[j] : 1) });
    };
    if (o.top !== false) cap(prof.length - 1, true);
    // (was von oben nach unten läuft, ist eine Innenwand und bekommt keinen Deckel)
    const auf = prof.at(-1)[1] > prof[0][1];
    if (o.bottom ?? (auf && (this.bau.haut || (prof[0][0] > 0.2 && this.hochOben(x, y + prof[0][1], z))))) cap(0, false);
    return this;
  }

  /** Kuppel oder Turmhaube mit glatter Dachhaut. Pfosten und Verzierungen bleiben eigene Bauteile. */
  kuppel(x, y, z, prof, col, o) {
    this.bau.dach(() => this.lathe(x, y, z, prof, col, o), KUPPEL);
    return this;
  }

  /** Zylinder oder Kegelstumpf: Fuß bei y, unten r0, oben r1. */
  cyl(x, y, z, r0, r1, h, col, o) {
    const von = this.ecken;
    this.lathe(x, y, z, [[r0, 0], [r1, h]], col, this.bau.zu && o?.top !== false ? { bottom: true, ...o } : o);
    // schlank wie ein Stab (Pfosten, Rohr): auch er hat ein Knie
    if (this.bau.zu && h > 2 * Math.max(r0, r1) && !(o?.a1 || o?.sx || o?.sz)) merkeStab(this, von, [x, y, z], [x, y + h, z], r0, r1, col, o?.seg ?? 10);
    return this;
  }

  /**
   * Rundum geschlossenes Netz aus Ringen: f(k, j) → [x, y, z, Helligkeit] für Ecke k (0 … ws − 1) in Ring j (0 unten …
   * hs oben), im Kreis nach rechts. Die Normalen folgen der Form, zum Anteil o.kugel denen der Kugel um o.mitte: So
   * liest sich ein Haufen Laub als eine weiche Masse. Organisch.
   */
  netz(ws, hs, f, col, { mitte, kugel = 0.5, k = 1, form = true }) {
    const P = [];
    const K = [];
    for (let j = 0; j <= hs; j++) {
      for (let i = 0; i < ws; i++) {
        const [x, y, z, h] = f(i, j);
        P.push(x, y, z);
        K.push(h);
      }
    }
    const N = new Array(P.length).fill(0);
    const idx = [];
    const drei = (a, b, c) => {
      const u = [0, 1, 2].map((i) => P[b * 3 + i] - P[a * 3 + i]);
      const v = [0, 1, 2].map((i) => P[c * 3 + i] - P[a * 3 + i]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (laenge(...n) < 1e-9) return; // am Pol
      idx.push(a, b, c);
      for (const e of [a, b, c]) for (let i = 0; i < 3; i++) N[e * 3 + i] += n[i];
    };
    for (let j = 0; j < hs; j++) {
      for (let i = 0; i < ws; i++) {
        const a = j * ws + i;
        const b = j * ws + ((i + 1) % ws);
        drei(a, b, b + ws);
        drei(a, b + ws, a + ws);
      }
    }
    for (let i = 0; i < P.length; i += 3) {
      const n = laenge(N[i], N[i + 1], N[i + 2]) || 1;
      const g = [0, 1, 2].map((s) => P[i + s] - mitte[s]);
      const gl = laenge(...g) || 1;
      for (let s = 0; s < 3; s++) N[i + s] = (N[i + s] / n) * (1 - kugel) + (g[s] / gl) * kugel;
    }
    this.bau.organisch(() => this._tris(P, N, idx, col, { umlauf: true, laub: true, k }, K), form);
    return this;
  }

  /**
   * Blüte um p auf der Achse n (Einheitsvektor), Radius r: fünf Blätter um eine Mitte. stufe 2: runde Blätter, dazwischen
   * Kerben, eine erhabene Mitte in eigener Farbe (26 Dreiecke; am Brunnen, Bau.zu, 20 mehr für die Unterseite, sonst sähe
   * man von unten durch sie hindurch). 1: ein gezackter Kranz (10; Geranien am Fenster, davon stehen Hunderte im Bild).
   * 0: ein Fünfeck (5, in der Ferne). art: ihre Weichheit (curve.js), Vorgabe wie jede Pflanze.
   */
  bluete(p, n, r, col, dreh = 0, stufe = this.bau.lod > 0 ? 0 : 2, art = true) {
    const quer = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const t = einheit(quer[1] * n[2] - quer[2] * n[1], quer[2] * n[0] - quer[0] * n[2], quer[0] * n[1] - quer[1] * n[0]);
    const u = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    // Fächer um eine Mitte auf der Achse. Ecken [Winkel, Abstand, Höhe (beides in Radien), wie weit die Normale nach
    // außen kippt, Helligkeit, Winkel der Normalen]; seite −1: von unten gesehen
    const faecher = (mitte, rand, farbe, seite = 1) => {
      const P = [];
      const N = [];
      const K = [];
      for (const [a, rr, h, neig, k, an = a] of [mitte, ...rand]) {
        const [c, s, cn, sn] = [Math.cos(a), Math.sin(a), Math.cos(an), Math.sin(an)];
        for (let i = 0; i < 3; i++) P.push(p[i] + (t[i] * c + u[i] * s) * rr * r + n[i] * h * r);
        N.push(...einheit(...[0, 1, 2].map((i) => n[i] * seite + (t[i] * cn + u[i] * sn) * neig)));
        K.push(k);
      }
      const idx = [];
      for (let i = 0; i < rand.length; i++) idx.push(0, 1 + i, 1 + ((i + 1) % rand.length));
      this.bau.organisch(() => this.mesh(P, N, idx, farbe, null, null, K), art);
    };
    const w = TAU / 5;
    const fuenf = [0, 1, 2, 3, 4].map((j) => dreh + j * w);
    if (stufe === 0) faecher([0, 0, 0.14, 0, 0.75], fuenf.map((a) => [a, 0.95, 0.05, 0.5, 1]), col);
    if (stufe === 1) faecher([0, 0, 0.4, 0, 1.14], fuenf.flatMap((a) => [[a - w / 2, 0.72, 0.02, 0.8, 0.62], [a, 1.04, -0.06, 1.2, 1.02]]), col);
    if (stufe < 2) return this;
    const rand = fuenf.flatMap((a) => [[a - w / 2, 0.6, -0.02, 0.15, 0.6], [a - w * 0.3, 0.95, 0.1, 0.8, 1, a - 1.1], [a, 1.05, 0.06, 0.55, 1.08], [a + w * 0.3, 0.95, 0.1, 0.8, 1, a + 1.1]]);
    faecher([0, 0, 0.14, 0, 0.7], rand, col);
    if (this.bau.zu) faecher([0, 0, -0.14, 0, 0.5], rand.map(([a, rr, h, , k]) => [a, rr, h, 0.3, k * 0.72]), col, -1);
    // die Mitte: gelb, in gelben und orangen Blüten braun
    const [rot, gruen, blau] = [(col >> 16) & 255, (col >> 8) & 255, col & 255];
    const mitte = rot > 200 && gruen > 110 && blau < 0.62 * gruen ? 0x7a4a22 : PAL.signYellow;
    faecher([0, 0, 0.32, 0, 1.12], [0, 1, 2, 3, 4, 5].map((j) => [dreh + (j / 6) * TAU, 0.29, 0.14, 1.1, 0.8]), mitte);
    return this;
  }

  /**
   * Kugel um (x, y, z); o.sy staucht, o.lat = [von, bis] (Breitengrade in rad) schneidet Kuppeln aus. In einer Farbe des
   * Laubs (LAUB, oder o.laub) ist sie ein Busch oder eine Baumkrone: aus kleinen Büscheln statt glatt wie ein Stein, oben
   * heller als unten, mit der Blattstruktur der Bäume, nirgends größer als die Kugel und mit gleich vielen Dreiecken.
   * An einem Standbild aus Bronze oder Stein (Bau.recol) bleibt sie glatt. o.mitte: der Ballen, zu dem ein Büschel
   * gehört (kit/blumen.js krone), sein Licht läuft über beide.
   */
  ball(x, y, z, r, col, o = {}) {
    if (this.bau.zu) merkeKugel(this, x, y, z, r, o);
    if (o.laub ?? LAUB.has(this.bau.recol?.(col) ?? col)) {
      const { hs = 6, ws = 10, sx = 1, sy = 1, sz = 1 } = o;
      const [l0, l1] = o.lat ?? [-Math.PI / 2, Math.PI / 2];
      const dreh = wurfAn(x + y, z, 3) * TAU;
      return this.netz(ws, hs, (k, j) => {
        const lat = l0 + ((l1 - l0) * j) / hs;
        const a = dreh + ((k + (j % 2) * 0.5) / ws) * TAU;
        const pol = Math.abs(lat) > 1.57;
        const v = pol ? 0.6 : wurfAn(x + k, z + y + j, 5);
        const rr = r * (0.86 + 0.14 * v);
        const cl = Math.cos(lat);
        const sl = Math.sin(lat);
        return [x + Math.sin(a) * cl * rr * sx, y + sl * rr * sy, z + Math.cos(a) * cl * rr * sz, (0.62 + 0.46 * (sl * 0.5 + 0.5)) * (0.82 + 0.34 * v)];
      }, col, { mitte: o.mitte ?? [x, y, z], kugel: 0.45, k: o.k, form: o.form });
    }
    const hs = o.hs ?? 6;
    const [l0, l1] = o.lat ?? [-Math.PI / 2, Math.PI / 2];
    const sy = o.sy ?? 1;
    const prof = [];
    for (let i = 0; i <= hs; i++) {
      const a = l0 + ((l1 - l0) * i) / hs;
      prof.push([Math.max(0, r * Math.cos(a)), r * Math.sin(a) * sy]);
    }
    return this.lathe(x, y, z, prof, col, { seg: o.ws ?? 10, crease: -1, top: l1 < Math.PI / 2 - 1e-3, bottom: this.bau.zu && l0 > 1e-3 - Math.PI / 2, ...o });
  }

  /** Stab von p0 nach p1 mit Radius r (o.r1: Radius am Ende, o.caps: Enden schließen, 'end': nur bei p1). */
  rod(p0, p1, r, col, o = {}) {
    _v1.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const len = _v1.length();
    if (len < 1e-6) return this;
    _q.setFromUnitVectors(_v2.set(0, 1, 0), _v1.divideScalar(len));
    _m.compose(_v2.set(p0[0], p0[1], p0[2]), _q, _v1.set(1, 1, 1));
    this.bau.push(_m);
    const caps = o.caps ?? this.bau.zu;
    const von = this.ecken;
    this.lathe(0, 0, 0, [[r, 0], [o.r1 ?? r, len]], col, { seg: 6, ...o, top: !!caps, bottom: caps === true });
    this.bau.pop();
    if (this.bau.zu) merkeStab(this, von, p0, p1, r, o.r1 ?? r, col, o.seg ?? 6);
    return this;
  }

  /**
   * Körper mit runden senkrechten Kanten: Grundriss w × d um (x, z), Eckradius r, Höhe h ab y.
   * o.prof = [[Einzug, Höhe], …] für Fasen und Absätze, o.ks Helligkeit je Profilpunkt, o.seg Teilung der Ecken,
   * o.sides: false lässt die Mantelfläche weg (nur die Deckel, etwa eine Untersicht unter einem Körper ohne Boden).
   */
  rbox(x, y, z, w, h, d, r0, col, o = {}) {
    const seg = o.seg ?? 3;
    // Eckradius höchstens halb so groß wie die schmale Seite, sonst würde der Körper dicker als d
    const r = Math.min(r0, w / 2, d / 2);
    const prof = o.prof ?? [[0, 0], [0, h]];
    const rings = prof.map(([ins]) => roundRing(w - 2 * ins, d - 2 * ins, Math.max(r - ins, 0), seg));
    const n = rings[0].length;
    const oo = { ...o, gy: o.g ? [y + prof[0][1], y + prof[prof.length - 1][1]] : undefined };
    for (const b of o.sides === false ? [] : profBands(prof.map(([ins, yy]) => [-ins, yy]), o.crease ?? 0.72)) {
      const A = rings[b.j];
      const B = rings[b.j + 1];
      const y0 = y + prof[b.j][1];
      const y1 = y + prof[b.j + 1][1];
      const P = [];
      const N = [];
      const K = o.ks ? [] : null;
      const idx = [];
      for (let i = 0; i <= n; i++) {
        const p = A[i % n];
        const t = B[i % n];
        P.push(x + p[0], y0, z + p[1], x + t[0], y1, z + t[1]);
        N.push(p[2] * b.a[0], b.a[1], p[3] * b.a[0], t[2] * b.b[0], b.b[1], t[3] * b.b[0]);
        if (K) K.push(o.ks[b.j], o.ks[b.j + 1]);
        if (i < n) {
          const q = i * 2;
          idx.push(q, q + 2, q + 3, q, q + 3, q + 1);
        }
      }
      this._tris(P, N, idx, Array.isArray(col) ? col[b.j] : col, oo, K);
    }
    const cap = (j, up) => {
      const R = rings[j];
      const yy = y + prof[j][1];
      const P = [x, yy, z];
      const idx = [];
      for (let i = 0; i <= n; i++) {
        P.push(x + R[i % n][0], yy, z + R[i % n][1]);
        if (i < n) {
          if (up) idx.push(0, i + 1, i + 2);
          else idx.push(0, i + 2, i + 1);
        }
      }
      const c = Array.isArray(col) ? col[Math.min(j, col.length - 1)] : col;
      this._tris(P, null, idx, c, { ...oo, k: (o.k ?? 1) * (o.ks ? o.ks[j] : 1) });
    };
    if (o.top !== false) cap(prof.length - 1, true);
    const auf = prof.at(-1)[1] > prof[0][1]; // (von oben nach unten laufen nur Innenwände: Ihr Deckel verschlösse den Hof)
    if (o.bottom ?? ((this.bau.zu && o.top !== false) || (auf && this.hochOben(x, y + prof[0][1], z)))) cap(0, false);
    return this;
  }

  /**
   * Vieleck pts = [[x, y], …] in der xy-Ebene, von z0 bis z1 gezogen (z1 > z0; Deckel bei z1 schaut nach +z).
   * o.holes: Löcher, o.caps: 'fb' (vorne/hinten), o.sides: false lässt die Mantelfläche weg, o.down: Farbe der Flächen, die nach
   * unten schauen, o.downTo: Teil für sie (Standard dieses; die Dachflächen in b.R lassen ihre Untersicht ungefärbt in b.F).
   */
  extrude(pts, z0, z1, col, o = {}) {
    const area = (p) => {
      let a = 0;
      for (let i = 0; i < p.length; i++) {
        const q = p[(i + 1) % p.length];
        a += p[i][0] * q[1] - q[0] * p[i][1];
      }
      return a;
    };
    const outer = area(pts) < 0 ? [...pts].reverse() : pts;
    const holes = (o.holes || []).map((h) => (area(h) > 0 ? [...h].reverse() : h));
    const caps = o.caps ?? 'fb';
    if (caps) {
      const all = [outer, ...holes].flat();
      const v2 = (p) => new THREE.Vector2(p[0], p[1]);
      const faces = THREE.ShapeUtils.triangulateShape(outer.map(v2), holes.map((h) => h.map(v2)));
      for (const front of [true, false]) {
        if (!caps.includes(front ? 'f' : 'b')) continue;
        const z = front ? z1 : z0;
        const P = [];
        for (const p of all) P.push(p[0], p[1], z);
        const idx = [];
        for (const [a, b, c] of faces) {
          const ccw = (all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) - (all[c][0] - all[a][0]) * (all[b][1] - all[a][1]) > 0;
          if (ccw === front) idx.push(a, b, c);
          else idx.push(a, c, b);
        }
        this._tris(P, null, idx, col, o);
      }
    }
    if (o.sides !== false) {
      const crease = o.crease ?? 0.8;
      // Reicht ein Loch bis an den Rand der Wand (ein Tor bis zum Boden), ist sie dort offen, ohne Schwelle und ohne
      // Unterseite: Die Schwelle läge in der Ebene dessen, worauf die Wand steht, und flimmerte mit ihm.
      const rand = [...outer];
      const offen = new Set();
      const auf = (a, b, r) => {
        const [ex, ey, x, y] = [b[0] - a[0], b[1] - a[1], r[0] - a[0], r[1] - a[1]];
        const l = Math.hypot(ex, ey) || 1;
        const t = (ex * x + ey * y) / l;
        return Math.abs(ex * y - ey * x) < 1e-4 * l && t > -1e-4 && t < l + 1e-4;
      };
      for (const h of holes) h.forEach((p, i) => {
        const q = h[(i + 1) % h.length];
        const k = rand.findIndex((a, j) => auf(a, rand[(j + 1) % rand.length], p) && auf(a, rand[(j + 1) % rand.length], q));
        if (k < 0) return;
        rand.splice(k + 1, 0, q, p);
        offen.add(p);
      });
      for (const loop of [rand, ...holes]) {
        const n = loop.length;
        const en = [];
        for (let i = 0; i < n; i++) {
          const q = loop[(i + 1) % n];
          const dx = q[0] - loop[i][0];
          const dy = q[1] - loop[i][1];
          const l = Math.hypot(dx, dy) || 1;
          en.push([dy / l, -dx / l]);
        }
        const P = [];
        const N = [];
        const idx = [];
        const D = [];
        const dIdx = [];
        for (let i = 0; i < n; i++) {
          const p = loop[i];
          const q = loop[(i + 1) % n];
          if (offen.has(loop === rand ? q : p)) continue;
          if (o.down !== undefined && en[i][1] < -0.5) {
            // Untersicht (z. B. unter dem Dachüberstand) in eigener, heller Farbe
            const base = D.length / 3;
            D.push(p[0], p[1], z0, q[0], q[1], z0, q[0], q[1], z1, p[0], p[1], z1);
            dIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
            continue;
          }
          const prev = en[(i + n - 1) % n];
          const next = en[(i + 1) % n];
          let a = en[i];
          let b = en[i];
          if (prev[0] * a[0] + prev[1] * a[1] > crease) a = [prev[0] + a[0], prev[1] + a[1]];
          if (next[0] * en[i][0] + next[1] * en[i][1] > crease) b = [next[0] + en[i][0], next[1] + en[i][1]];
          const base = P.length / 3;
          P.push(p[0], p[1], z0, q[0], q[1], z0, q[0], q[1], z1, p[0], p[1], z1);
          N.push(a[0], a[1], 0, b[0], b[1], 0, b[0], b[1], 0, a[0], a[1], 0);
          idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
        this._tris(P, N, idx, o.sideCol ?? col, o);
        if (D.length) (o.downTo ?? this)._tris(D, null, dIdx, o.down, { k: o.k });
      }
    }
    return this;
  }

  /**
   * Ring (Torus) um die Senkrechte durch (x, y, z): großer Radius R, Rohrradius r. o.a0 / o.a1 Teilbogen, o.sx / o.sz wie bei
   * lathe ein Oval (das Rohr wird mit gedehnt): ein Halstuch um einen flachen Leib, ein Reif um einen ovalen Sockel.
   */
  torus(x, y, z, R, r, col, o = {}) {
    const seg = o.seg ?? 20;
    const tube = o.tube ?? 6;
    const a0 = o.a0 ?? 0;
    const a1 = o.a1 ?? a0 + TAU; // (wie lathe: ohne a1 ein voller Umlauf ab a0)
    const sx = o.sx ?? 1;
    const sz = o.sz ?? 1;
    const P = [];
    const N = [];
    const idx = [];
    for (let i = 0; i <= seg; i++) {
      const u = a0 + ((a1 - a0) * i) / seg;
      const su = Math.sin(u) * sx;
      const cu = Math.cos(u) * sz;
      // (nach außen zeigt im Oval die Senkrechte auf seinen Rand; im Kreis ist sie su, cu selbst)
      const l = sx === sz ? sx : Math.hypot(Math.sin(u) / sx, Math.cos(u) / sz);
      const nx = sx === sz ? su / l : Math.sin(u) / sx / l;
      const nz = sx === sz ? cu / l : Math.cos(u) / sz / l;
      for (let j = 0; j <= tube; j++) {
        const v = (j / tube) * TAU;
        const cv = Math.cos(v);
        const sv = Math.sin(v);
        P.push(x + (R + r * cv) * su, y + r * sv, z + (R + r * cv) * cu);
        N.push(cv * nx, sv, cv * nz);
        if (i < seg && j < tube) {
          const p = i * (tube + 1) + j;
          const q = p + tube + 1;
          idx.push(p, q, q + 1, p, q + 1, p + 1);
        }
      }
    }
    if (this.bau.zu && Math.abs(a1 - a0) < TAU - 1e-6) {
      // Bogen: seine beiden Enden
      for (const [u, d] of [[a0, -1], [a1, 1]]) {
        const m = P.length / 3;
        for (let j = 0; j < tube; j++) {
          const v = (j / tube) * TAU;
          P.push(x + (R + r * Math.cos(v)) * Math.sin(u) * sx, y + r * Math.sin(v), z + (R + r * Math.cos(v)) * Math.cos(u) * sz);
          N.push(d * Math.cos(u), 0, -d * Math.sin(u));
          if (j > 1) idx.push(m, ...(d > 0 ? [m + j - 1, m + j] : [m + j, m + j - 1]));
        }
      }
    }
    return this._tris(P, N, idx, col, o);
  }

  /** Tafel mit Atlas-Schrift: Mitte x, Unterkante y, schaut nach +z; die Höhe folgt aus dem Feld. */
  sign(x, y, z, w, key, o) {
    const h = w / atlasAspect(key);
    this.rect(x, y, z, w, h, 0xffffff, { ...o, uv: atlasUV(key) });
    return h;
  }

  /**
   * Dieselbe Tafel bündig in ihrem Rand: das Bild und ringsum ein Streifen (rand: Breite in Metern, oder [links, rechts,
   * unten, oben]) in einer Ebene, ohne Überdeckung und ohne Spalt. Bild vor Platte flackerte von weitem, denn 15 mm trennt
   * die Tiefe der Grafikkarte nur auf rund 250 m (Portland, 31.12.2026). In der Fernform liegt stattdessen das Bild mit
   * größerem Abstand vor der Platte, das spart acht Dreiecke.
   */
  tafel(x, y, z, w, key, rand, farbe, o) {
    const h = this.sign(x, y, z, w, key, o);
    const [x0, x1, y0, y1] = [x - w / 2, x + w / 2, y, y + h];
    const [l, r, u, ob] = Array.isArray(rand) ? rand : [rand, rand, rand, rand];
    const innen = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    const aussen = [[x0 - l, y0 - u, z], [x1 + r, y0 - u, z], [x1 + r, y1 + ob, z], [x0 - l, y1 + ob, z]];
    [u, r, ob, l].forEach((breit, i) => breit && this.quad(aussen[i], aussen[(i + 1) % 4], innen[(i + 1) % 4], innen[i], farbe));
    return h;
  }

  // --- Wasser (nur im Eimer W) --------------------------------------------------------------------------------

  /**
   * Stehende Wasserfläche: Scheibe oder Ring (o.r0 … r) um (x, z) in Höhe y. o.hit = Radius, an dem Strahlen
   * auftreffen (von dort laufen Ringe), o.rings = Stärke der Ringe (0 … 1), o.c = [x, z]: Mitte der Wellenringe (wo mehrere
   * Flächen ein Becken bilden, überall dieselbe Stelle, sonst springt das Muster an der Naht).
   */
  pool(x, y, z, r, col, o = {}) {
    const seg = o.seg ?? 20;
    const r0 = o.r0 ?? 0;
    const sx = o.sx ?? 1;
    const sz = o.sz ?? 1;
    const [cx, cz] = o.c ?? [0, 0];
    const a0 = o.a0 ?? 0;
    const a1 = o.a1 ?? a0 + TAU; // (wie lathe: ohne a1 ein voller Umlauf ab a0)
    const breit = (r - r0) * Math.sqrt(sx * sz); // (Oval: zwischen beiden Halbachsen)
    const flow = (rand) => flaechenFlow(o.hit ?? 0, o.rings ?? 0.6, rand, r0 > 0 ? breit - rand : null, breit);
    const P = [];
    const UV = [];
    const K = [];
    const FL = [];
    const idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg;
      const s = Math.sin(a);
      const c = Math.cos(a);
      P.push(x + s * r0 * sx, y, z + c * r0 * sz, x + s * r * sx, y, z + c * r * sz);
      UV.push(s * r0 * sx - cx, c * r0 * sz - cz, s * r * sx - cx, c * r * sz - cz);
      K.push(0.9, 1.08);
      FL.push(...flow(breit), ...flow(0));
      if (i < seg) {
        const q = i * 2;
        idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
      }
    }
    return this._tris(P, null, idx, col, { flat: true, kind: 0 }, K, UV, FL);
  }

  /**
   * Wasserfläche in Höhe y aus Ecken [x, z, Meter bis zum Beckenrand] und Dreiecken (gegen den Uhrzeigersinn von oben), breite =
   * von der Mitte bis zum Rand; o.c = [x, z]: Mitte der Wellenringe. Eine Kante, an der gleich hohes Wasser anschließt, ist
   * kein Rand: Ihre Ecken bekommen den Abstand zum nächsten, sonst liefe dort ein heller Saum quer übers Wasser.
   */
  poolNetz(x, y, z, ecken, idx, breite, col, o = {}, K = null) {
    const [cx, cz] = o.c ?? [0, 0];
    const FL = ecken.flatMap(([, , rand]) => flaechenFlow(o.hit ?? 0, o.rings ?? 0.5, rand, null, breite));
    return this._tris(ecken.flatMap(([ex, ez]) => [x + ex, y, z + ez]), null, idx, col, { flat: true, kind: 0 }, K, ecken.flatMap(([ex, ez]) => [ex - cx, ez - cz]), FL);
  }

  /**
   * Rechteckige Wasserfläche w × d um (x, z) in Höhe y (Tröge, Kanäle). Wie ein Walmdach gebaut, damit der Abstand zum Rand
   * überall stimmt: vier Ecken am Rand, zwei Punkte auf der Mittellinie. o.offen: An den beiden kurzen Seiten geht das Wasser
   * weiter (ein Trog mit runden Enden).
   */
  poolRect(x, y, z, w, d, col, o = {}) {
    const h = Math.min(w, d) / 2;
    const [fx, fz] = w >= d ? [w / 2 - (o.offen ? 0 : h), 0] : [0, d / 2 - (o.offen ? 0 : h)];
    const ecken = [[-w / 2, d / 2, 0], [w / 2, d / 2, 0], [w / 2, -d / 2, 0], [-w / 2, -d / 2, 0], [-fx, fz, h], [fx, -fz, h]];
    // (4 und 5 sind links und rechts, bei einer hohen Fläche unten und oben; die beiden letzten Dreiecke sind die Walme)
    const idx = w >= d ? [0, 1, 5, 0, 5, 4, 2, 3, 4, 2, 4, 5, 1, 2, 5, 3, 0, 4] : [1, 2, 5, 1, 5, 4, 3, 0, 4, 3, 4, 5, 0, 1, 4, 2, 3, 5];
    return this.poolNetz(x, y, z, ecken, o.offen ? idx.slice(0, 12) : idx, h, col, o);
  }

  /**
   * Wasserstrahl: Röhre entlang der Wurfparabel ab p0 mit der Anfangsgeschwindigkeit v0 (m/s), bis sie auf die Höhe
   * yEnd gefallen ist (o.apex: nur bis zum Scheitel). r = Radius am Anfang, o.r1 am Ende. Gibt Auftreffpunkt und
   * Flugdauer zurück: [x, y, z, T]. bau.kraft: So viel kräftiger läuft der ganze Brunnen (brunnen-ankunft.js), am Rohr
   * höchstens um ein Viertel, sonst wäre der Strahl dicker als das Rohr.
   */
  jet(p0, v0, yEnd, r, col, o = {}) {
    const g = 9.81;
    const kraft = this.bau.kraft ?? 1;
    const T = o.apex ? v0[1] / g : (v0[1] + Math.sqrt(Math.max(0, v0[1] * v0[1] + 2 * g * (p0[1] - yEnd)))) / g;
    const n = o.n ?? 8;
    const seg = o.seg ?? 5;
    const r1 = (o.r1 ?? r * 1.5) * kraft;
    r *= Math.min(kraft, 1.25);
    const hs = Math.hypot(v0[0], v0[2]);
    // feste Querachse (waagrecht, quer zur Flugebene)
    const sxv = hs > 1e-4 ? -v0[2] / hs : 1;
    const szv = hs > 1e-4 ? v0[0] / hs : 0;
    const P = [];
    const N = [];
    const UV = [];
    const FL = [];
    const idx = [];
    const tempo = o.speed ?? Math.max(0.6, Math.hypot(v0[0], v0[1], v0[2]) * 0.5);
    let len = 0;
    let px = p0[0];
    let py = p0[1];
    let pz = p0[2];
    for (let i = 0; i <= n; i++) {
      // (bis zum Scheitel in gleichen Stücken des Wegs: Nach der Zeit lägen oben alle Ringe auf den letzten Zentimetern)
      const t = o.apex ? T * (1 - Math.sqrt(1 - i / n)) : (T * i) / n;
      const cx = p0[0] + v0[0] * t;
      const cy = p0[1] + v0[1] * t - 0.5 * g * t * t;
      const cz = p0[2] + v0[2] * t;
      len += Math.hypot(cx - px, cy - py, cz - pz);
      px = cx;
      py = cy;
      pz = cz;
      let tx = v0[0];
      let ty = v0[1] - g * t;
      let tz = v0[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl;
      ty /= tl;
      tz /= tl;
      // zweite Querachse in der Flugebene: s × t
      const ux = -szv * ty;
      const uy = szv * tx - sxv * tz;
      const uz = sxv * ty;
      const rr = r + ((r1 - r) * i) / n;
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * TAU;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const nx = sxv * ca + ux * sa;
        const ny = uy * sa;
        const nz = szv * ca + uz * sa;
        P.push(cx + nx * rr, cy + ny * rr, cz + nz * rr);
        N.push(nx, ny, nz);
        UV.push(j / seg, len);
        FL.push(tempo, r * (o.pulse ?? 0.28), o.ph ?? 0, o.apex ? len : -len);
        if (i < n && j < seg) {
          const q = i * (seg + 1) + j;
          idx.push(q, q + seg + 1, q + seg + 2, q, q + seg + 2, q + 1);
        }
      }
    }
    for (let i = 3; i < FL.length; i += 4) FL[i] /= len; // Anteil des Wegs
    this._tris(P, N, idx, col, { flat: true, kind: 1, k: o.k }, null, UV, FL);
    // für die Wertung von BrunnenTV (game/wertung.js): wie hoch das Wasser dieses Strahls über dem Boden steht (höchster
    // Punkt seiner Bahn, in den Maßen des fertigen Bausteins) – done() trägt Zahl und Höhe der Strahlen in die info
    const ta = Math.min(T, Math.max(0, v0[1] / g));
    const e = this.bau.m.elements;
    const ax = p0[0] + v0[0] * ta;
    const ay = p0[1] + v0[1] * ta - 0.5 * g * ta * ta;
    const az = p0[2] + v0[2] * ta;
    this.bau.jets.push(e[1] * ax + e[5] * ay + e[9] * az + e[13]);
    // Gischt, wo er auftrifft (Bau.done; von Weitem wäre sie kleiner als ein Bildpunkt)
    if (!o.apex && this.bau.lod === 0) this.bau.gischt.push({ p: new THREE.Vector3(px, py, pz).applyMatrix4(this.bau.m), r: r1 * this.bau.m.getMaxScaleOnAxis(), col, o });
    return [px, py, pz, T];
  }

  /** Tropfen oder Gischt: ein Achtflach um (x, y, z), s breit und h hoch, gezeichnet als Kugel (brunnenwasser.js); u für uv.x */
  kugel(x, y, z, s, h, col, o, u) {
    const P = [];
    for (let i = 0; i < 18; i += 3) P.push(x + ACHTFLACH[i] * s, y + ACHTFLACH[i + 1] * h, z + ACHTFLACH[i + 2] * s);
    const oben = [0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0];
    // (von der Gischt nur die obere Hälfte: Die untere läge im Wasser)
    return this._tris(P, ACHTFLACH, o.kind === 4 ? oben : [...oben, 4, 3, 0, 1, 3, 4, 5, 3, 1, 0, 3, 5], col, o, null, [u, 0, u, 0, u, 1, u, -1, u, 0, u, 0]);
  }

  /**
   * n Tropfen ab p0: Anfangsgeschwindigkeit v0, gestreut um o.spread (m/s), fliegen bis zur Höhe yEnd und beginnen
   * dann von vorn. o.size = Radius eines Tropfens, o.duese = [Höhe, Radius] der Düse unter ihnen, rnd = Zufallsquelle.
   */
  drops(p0, v0, yEnd, n, col, rnd, o = {}) {
    if (this.bau.lod > 0) return this;
    const g = 9.81;
    const sp = o.spread ?? 0.3;
    const size = o.size ?? 0.035;
    for (let k = 0; k < n; k++) {
      const vx = v0[0] + (rnd() - 0.5) * 2 * sp;
      const vy = v0[1] * (1 - rnd() * (o.spreadY ?? 0.18));
      const vz = v0[2] + (rnd() - 0.5) * 2 * sp;
      const dauer = (y) => (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (p0[1] - y)))) / g;
      // (was so nah herabfällt, dass dort die Düse steht, endet schon auf ihr: Sonst blitzen die Tropfen durch den Stein)
      const T = dauer(o.duese && Math.hypot(vx, vz) * dauer(o.duese[0]) < o.duese[1] ? o.duese[0] : yEnd);
      const s = size * 1.2 * (0.7 + rnd() * 0.6); // (gezeichnet wird die Kugel im Achtflach, brunnenwasser.js ckTropfen)
      this.kugel(p0[0], p0[1], p0[2], s, s * 1.5, col, { flat: true, kind: 2, flow: [vx, vy, vz, rnd()] }, T);
    }
    return this;
  }

  /** Ring, der sich auf der Wasserfläche von r0 auf r1 ausbreitet und dabei zur Wasserfarbe verblasst (col). */
  splash(x, y, z, r0, r1, col, o = {}) {
    if (this.bau.lod > 0) return this;
    const seg = o.seg ?? 14;
    const wd = o.w ?? 0.03;
    const T = o.T ?? 1.5;
    const ph = o.ph ?? 0;
    const P = [];
    const UV = [];
    const FL = [];
    const idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      const s = Math.sin(a);
      const c = Math.cos(a);
      P.push(x + s * (r0 - wd), y, z + c * (r0 - wd), x + s * (r0 + wd), y, z + c * (r0 + wd));
      UV.push(T, -1, T, 1);
      FL.push(s * (r1 - r0), 0, c * (r1 - r0), ph, s * (r1 - r0), 0, c * (r1 - r0), ph);
      if (i < seg) {
        const q = i * 2;
        idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
      }
    }
    return this._tris(P, null, idx, col, { flat: true, kind: 3 }, null, UV, FL);
  }

  geometry() {
    if (!this.ecken) return null;
    const g = new THREE.BufferGeometry();
    for (const [name, k] of [['position', 'p'], ['normal', 'n'], ['color', 'c'], ['cwForm', 'f'], ['uv', 'uv'], ['aFlow', 'fl'], ['aKind', 'kd']]) {
      if (this.roh[k]) g.setAttribute(name, new THREE.Float32BufferAttribute(this.kleinZuletzt(k), LISTEN[k]));
    }
    if (this.klein.length) g.userData.huelle = this.klein.reduce((n, [a, b]) => n - (b - a), this.ecken);
    huelle(g);
    return g;
  }

  /** Eine Liste (LISTEN) mit den Kleinteilen am Ende. */
  kleinZuletzt(k) {
    const alle = this.liste(k);
    if (!this.klein.length) return alle;
    const [aus, je] = [new alle.constructor(alle.length), LISTEN[k]];
    let ziel = 0;
    const nimm = (a, b) => {
      aus.set(alle.subarray(a * je, b * je), ziel);
      ziel += (b - a) * je;
    };
    let ab = 0;
    for (const [a, b] of this.klein) {
      nimm(ab, a);
      ab = b;
    }
    nimm(ab, this.ecken);
    for (const [a, b] of this.klein) nimm(a, b);
    return aus;
  }
}

/**
 * Steht an der Stelle eines Eimers, solange ein Bau erst merkt, was er zeichnen soll (Bau.zeichne): Was Flächen ablegt (ZEICHNET),
 * kommt samt der Lage des Bauteils auf den Zettel. Was dem make etwas sagt (GLEICH: die Höhe einer Tafel, wo ein Strahl auftrifft,
 * woraus eine Mauer ist), rechnet er sofort. Wird schon gezeichnet, reicht er alles durch: Dann sprechen ihn die Formen an, die
 * selbst auf dem Zettel standen (Bau.danach).
 */
class Merkzettel {
  constructor(bau, eimer) {
    this.bau = bau;
    this.eimer = eimer;
    this.roh = eimer.roh;
  }

  ohneSchatten(fn) {
    const { bau, eimer } = this;
    let von = 0;
    bau.danach(() => (von = eimer.ecken));
    fn();
    bau.danach(() => eimer.ecken > von && eimer.klein.push([von, eimer.ecken]));
    return this;
  }

  /**
   * Eine große Fläche (kit/berge.js) in mehreren Zügen. Nur an rundem Mauerwerk nicht: Dort zählt ein Halbmesser für alle Dreiecke.
   * (Alle Werte mit Namen: Hinter ...rest sähe tools/optionen-test.mjs nicht mehr, welche Optionen gelesen werden.)
   */
  _tris(P, N, idx, col, o, K, UV, FL) {
    const { bau, eimer } = this;
    const je = bau.steine ? idx.length : ECKEN_TEIL;
    if (idx.length <= je) bau.danach(() => eimer._tris(P, N, idx, col, o, K, UV, FL));
    else for (let i = 0; i < idx.length; i += je) bau.danach(() => eimer._tris(P, N, idx.slice(i, i + je), col, o, K, UV, FL));
    return this;
  }
}
// So viele Ecken zeichnet ein Bau in einem Teil (Bau.zeichne), ein bis zwei Millisekunden
const ECKEN_TEIL = 3000;
const ZEICHNET = ['_flach', 'geometrie', 'tri', 'mesh', 'quad', 'poly', 'rect', 'disc', 'frust', 'box', 'lathe', 'kuppel', 'cyl', 'netz', 'bluete', 'ball', 'rod', 'rbox', 'extrude', 'torus', 'pool', 'poolNetz', 'poolRect', 'kugel', 'splash'];
const GLEICH = ['sign', 'tafel', 'jet', 'drops', 'hochOben', 'mauerart', 'eckquader'];
for (const was of ZEICHNET) {
  Merkzettel.prototype[was] = function (...a) {
    const { bau, eimer } = this;
    bau.danach(() => eimer[was](...a));
    return this;
  };
}
for (const was of GLEICH) Merkzettel.prototype[was] = Part.prototype[was];
const EIMER = ['T', 'F', 'G', 'W', 'L', 'R'];

const PANE = mix(PAL.glass, PAL.glassDark, 0.3);
// Häuser (Ausbaustufe „Stylized 3D“, Pakete B8/B9): nah Fenster mit Tiefe nach Variante A (winA), Dächer mit
// 58 cm Traufe, 40 cm Ortgang, Traufbrett und dunkler Untersicht (Michael 13.12.: dunkel trennt Dachüberstand und
// Fassade sauberer). Variante A: dunkleres blaugraues Glas mit Verlauf, die Füllungen dahinter, Schattenstreifen der Laibung
const PANE_A = mix(PAL.glassDark, 0x4a5868, 0.35);
const GARDINE = 0xeee6d6;
const ROLLO = 0xd9cdb4;
const RAUM = mix(PAL.glassDark, 0x1c222b, 0.6);
GLAS.add(RAUM);
const LAIBUNG = 0x3b3a3c;
const LICHT_AN = 3; // nachts brennt Licht in Fenstern mit fensterWahl darunter (drei von sieben), dazu in jedem Schaufenster
const SOFFIT_DACH = 0x7d7064; // Untersicht der Haus-Dächer (Sattel- und Walmdach)
const TRAUFBRETT = mix(CITY.woodDark, CITY.ink, 0.6);
// für die schlanke Hinterhaus-Form (haus-bau.js hinterhaus): dieselben Farben wie die Fenster der Häuser vorn
export const FENSTER = { glas: PANE_A, raum: RAUM, gardine: GARDINE, rollo: ROLLO, laibung: LAIBUNG, untersicht: SOFFIT_DACH };

// Bausteine, deren Instanzfarbe eine Fassade ist: der Stilfilter hält sie unter den weißen Fensterrahmen (stil.js)
const BAUTEN = new Set(['town', 'city', 'village', 'rest', 'landmark']);

/**
 * Der Bau: drei Eimer, ein Stapel von Verschiebungen/Drehungen und die Bauteile, die fast jedes Haus braucht
 * (Fenster, Türen, Dächer). lod 0 = nah (volle Details), 1 = fern (nur was die Silhouette und die Farbflächen trägt).
 * fade/low: bis zur Höhe fade wird alles zum Boden hin auf low abgedunkelt (weicher Bodenschatten in den Farben).
 * fuss: Bandbreite (m) des schmalen, kräftigen Kontakt-AO darüber (curve.js WEICH), Vorgabe ein Zehntel von fade;
 * 0 (und Vorgabe bei low = 1, ohne Bodenschatten) heißt ohne. weich (Eigenschaft, beim Bauen umzuschalten):
 * organische Form (Kronen, Büsche, Figuren) mit weichem Lichtübergang und Kantenlicht. licht (ebenso): Höhe der Strahler,
 * die das Gebaute nachts von unten anleuchten (curve.js STRAHLER), null: keine. steine (ebenso): welche Farben gemauert
 * sind, wo die Wand steht, und woraus (Map: Farbe → BACKSTEIN, BRUCHSTEIN, QUADER … aus curve.js), null: keine. Nur für
 * Wahrzeichen, die Häuser der Orte bekommen ihre Farbe erst beim Verschmelzen (geoRaten).
 * zu: Stäbe, Zylinder, Kugelkappen und runde Kästen haben ohne weitere Angabe auch unten und an den Enden eine Fläche
 * (Brunnen aus der Nähe: Mini Adam und die Kameras der Folge schauen von unten zu ihnen hinauf).
 * hoch: Was über dieser Höhe beginnt, bekommt aus der Nähe eine Unterseite, und alle Dächer (Wahrzeichen, siehe hochOben und dach).
 * merken: Er zeichnet erst in zeichne(), in Teilen; bis dahin merkt er sich nur, was wohin soll (Merkzettel).
 */
export class Bau {
  constructor({ lod = 0, fade = 2.4, low = 0.8, fuss, zu = false, hoch = Infinity, merken = false } = {}) {
    this.lod = lod;
    this.fade = fade;
    this.low = low;
    this.band = fuss ?? (low < 1 ? fade * 0.1 : 0);
    this.weich = false;
    this.ziegeldach = false; // auch glatt angelegte Dächer tragen Ziegel oder Schiefer, wenn ihre Farbe danach ist (bauwerk, ortsbild-bau.js)
    this.haut = null; // Flächen des Dachs, das gerade entsteht (dach): [Eimer, von, bis vor welche Ecke]
    this.licht = null;
    this.steine = null;
    this.m = new THREE.Matrix4();
    this.nm = new THREE.Matrix3();
    this.flip = false;
    this.stack = [];
    this.recol = null;
    this.zu = zu;
    this.hoch = lod ? Infinity : hoch;
    // Knie (knie.js): die Enden aller Stäbe und die Kugeln, gemerkt, solange zu gilt
    this.enden = [];
    this.kugeln = [];
    this.nebenher = false; // baut gerade Beiwerk
    this.jets = [];
    this.gischt = [];
    this.neben = [];
    this.T = new Part(this, false, false, false, true);
    this.F = new Part(this, false, false, true, true);
    this.G = new Part(this, true, false, true);
    this.W = new Part(this, true, true);
    this.L = new Part(this, false);
    // Dachflächen in Weiß (nur Schattierung): ihre Farbe kommt beim Verschmelzen dazu, je Haus die Dachfarbe seines
    // Orts (Steckbrief) oder sonst info.roofCol – so braucht nicht jede Dachfarbe eine eigene Geometrie
    this.R = new Part(this, false, false, false, true);
    // was noch zu zeichnen ist (danach): [Lage, fn, baut fn selbst etwas?]; null: Jeder Aufruf zeichnet sofort
    this.zettel = merken ? [] : null;
    if (merken) for (const e of EIMER) this[e] = new Merkzettel(this, this[e]);
  }

  /** Wo und wie gerade gebaut wird: alles, wonach sich ein Aufruf richtet, der Flächen ablegt. */
  lage() {
    const { m, nm, flip, lod, zu, hoch, licht, steine, ziegeldach, haut, recol, nebenher } = this;
    return { m, nm, flip, lod, zu, hoch, weich: this.weich, licht, steine, ziegeldach, haut, recol, nebenher };
  }

  /**
   * fn kommt an die Reihe, sobald alles gezeichnet ist, was davor dran war, in der Lage, die jetzt gilt: in einem gewöhnlichen
   * Bau sofort, beim Merken erst in zeichne(). Für Formen, die viel rechnen, ehe sie etwas ablegen (loft, fensterband), und für
   * alles, was wissen muss, wie viele Ecken schon liegen.
   */
  danach(fn) {
    if (this.zettel) this.zettel.push([this.lage(), fn, false]);
    else fn();
  }

  /**
   * fn(b) baut ein Stück des Bausteins, das beim Merken einen eigenen Teil bekommt: für Wahrzeichen, deren make selbst lange
   * rechnet. Was fn ausrechnet, darf niemand brauchen, der danach kommt.
   */
  teil(fn) {
    if (this.zettel) this.zettel.push([this.lage(), () => fn(this), true]);
    else fn(this);
  }

  /**
   * Zeichnet, was auf dem Zettel steht, in Teilen (xxl/raten.js): dieselben Aufrufe in derselben Reihenfolge und Lage, also Ecke
   * für Ecke dasselbe wie in einem Zug. (Code-Audit 11, R84-A191, 1.1.2027: Ein großes Wahrzeichen hat 60.000 Ecken. Beim ersten
   * Mal, mit Code, der noch nie lief, entstand es in bis zu 33 ms am Stück, zwei Bilder lang)
   */
  *zeichne() {
    const eimer = EIMER.map((e) => this[e].eimer);
    const ecken = () => eimer.reduce((n, e) => n + e.ecken, 0);
    const amEnde = this.lage();
    const liste = this.zettel.reverse(); // (der Nächste steht hinten)
    let ab = ecken();
    while (liste.length) {
      const [lage, fn, baut] = liste.pop();
      Object.assign(this, lage);
      this.zettel = baut ? [] : null;
      fn();
      if (baut) for (const z of this.zettel.reverse()) liste.push(z);
      if (!baut && ecken() - ab < ECKEN_TEIL) continue;
      yield;
      ab = ecken();
    }
    this.zettel = null;
    Object.assign(this, amEnde);
    EIMER.forEach((e, i) => (this[e] = eimer[i]));
  }

  /**
   * fn als organische Form bauen (weich, siehe oben); danach gilt wieder, was vorher galt. art: true, eine Pflanze, ihr Grün
   * bekommt die Struktur von Blättern; FIGUR, ein Mensch oder ein Tier; sonst ein Standbild und alles andere Runde (curve.js).
   */
  organisch(fn, art = STANDBILD) {
    const w = this.weich;
    this.weich = art;
    fn();
    this.weich = w;
    return this;
  }

  /** fn baut Wände, die in diesen Farben gemauert sind, art: woraus (BACKSTEIN, BRUCHSTEIN, QUADER … aus curve.js). */
  mauerwerk(farben, fn, art = BACKSTEIN) {
    const alt = this.steine;
    this.steine = new Map([...(alt ?? []), ...farben.map((f) => [f, art])]);
    fn();
    this.steine = alt;
    return this;
  }

  /**
   * fn baut ein Dach. Ohne Belag bleibt es glatt, mit 0 entscheidet später die Ortsfarbe. An Wahrzeichen (hoch) bekommt seine Haut
   * eine Unterseite: Man schaut von der Straße zu ihr hinauf und sähe sonst zwischen Traufe und Mauer durch das Dach in den Himmel.
   * Die Häuser der Orte haben dort alle ihr Gesims.
   */
  dach(fn, art = STOFFDACH) {
    const schon = this.haut;
    const haut = this.hoch < Infinity ? [] : null;
    this.haut = haut;
    // Auch ein glattes Satteldach kann von außen schon gedeckt sein.
    // So bleiben die Ziegel der Turmgiebel und das Gras auf dem Stabbur erhalten.
    if (art && !(art === STOFFDACH && this.weich)) this.organisch(fn, art);
    else fn();
    this.haut = schon;
    if (haut) this.danach(() => haut.length && this.untersicht(haut));
    return this;
  }

  /**
   * Die Flächen einer Dachhaut (haut) noch einmal, andersherum und glatt. Sie liegen genau aufeinander und flimmern nicht:
   * Zu sehen ist immer nur die Seite, die zum Betrachter zeigt. Was senkrecht steht oder nach unten schaut, bekommt keine, und
   * auch nicht, worunter fn schon selbst eine gezeichnet hat.
   */
  untersicht(haut) {
    const da = new Set();
    const oben = [];
    // Ein Mantel (loft, lathe) kommt in einem Stück: Jede ebene Fläche zählt für sich, Dreiecke ohne Inhalt (an einer Spitze) nicht
    const flaeche = (p, steil) => {
      if (Math.abs(steil) < 0.02) return;
      const ecken = new Set();
      for (let i = 0; i < p.length; i += 3) ecken.add([p[i], p[i + 1], p[i + 2]].map((v) => Math.round(v * 200)).join());
      const wo = [...ecken].sort().join(' ');
      if (steil < 0) da.add(wo);
      else oben.push([p, wo]);
    };
    for (const [eimer, von, bis] of haut) {
      let p = [];
      let n = null;
      for (let i = von * 3; i < bis * 3; i += 9) {
        const d = eimer.p.slice(i, i + 9);
        const [ux, uy, uz, vx, vy, vz] = [d[3] - d[0], d[4] - d[1], d[5] - d[2], d[6] - d[0], d[7] - d[1], d[8] - d[2]];
        const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const l = laenge(x, y, z);
        if (l < 1e-7) continue;
        if (n && (n[0] * x + n[1] * y + n[2] * z) / l < 0.9999) {
          flaeche(p, n[1]);
          p = [];
          n = null;
        }
        n ??= [x / l, y / l, z / l];
        p.push(...d);
      }
      if (n) flaeche(p, n[1]);
    }
    const vorher = this.weich;
    this.push(_m.copy(this.m).invert());
    this.weich = false;
    for (const [p, wo] of oben) {
      if (da.has(wo)) continue;
      const idx = [];
      for (let i = 0; i < p.length / 3; i += 3) idx.push(i, i + 2, i + 1);
      this.F._tris(p, null, idx, SOFFIT_DACH);
    }
    this.weich = vorher;
    this.pop();
  }

  /**
   * fn baut Beiwerk: Kübel, Bank, Tauben, Moos, Blumen. Es steht an oder auf einem Brunnen, ist aber keiner – seine Wertung
   * misst die Symmetrie ohne diese Ecken (info.beiwerk: [Teil, von, bis], tools/brunnen-messen.mjs).
   */
  beiwerk(fn) {
    const teile = [['tint', this.T], ['fixed', this.F], ['gloss', this.G]].map(([name, e]) => [name, e.eimer ?? e]);
    let von;
    this.danach(() => (von = teile.map(([, e]) => e.ecken)));
    const schon = this.nebenher;
    this.nebenher = true;
    fn();
    this.nebenher = schon;
    this.danach(() => teile.forEach(([name, e], i) => e.ecken > von[i] && this.neben.push([name, von[i], e.ecken])));
    return this;
  }

  shade(y) {
    const t = Math.min(1, Math.max(0, y / this.fade));
    return this.low + (1 - this.low) * t * (2 - t);
  }

  push(mat) {
    this.stack.push([this.m, this.nm, this.flip]);
    // (neue Matrizen statt derselben: Was auf dem Zettel steht, behält die alten)
    this.m = this.m.clone().multiply(mat);
    this.nm = new THREE.Matrix3().getNormalMatrix(this.m);
    this.flip = this.m.determinant() < 0;
  }

  pop() {
    [this.m, this.nm, this.flip] = this.stack.pop();
  }

  /** fn mit verschobenem und um die Senkrechte gedrehtem Ursprung ausführen. */
  at(x, y, z, ry, fn) {
    this.push(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z));
    fn();
    this.pop();
    return this;
  }

  /** Beliebige Lage: Ort, Drehung (Euler XYZ) und Maßstab (Zahl oder [x, y, z]). */
  xf(pos, rot, scale, fn) {
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
    this.push(new THREE.Matrix4().compose(new THREE.Vector3(...pos), _q, new THREE.Vector3(...s)));
    fn();
    this.pop();
    return this;
  }

  /** fn(1) und gespiegelt an der Ebene x = 0 noch einmal fn(−1) – für alles Paarige. */
  mirror(fn) {
    fn(1);
    this.push(new THREE.Matrix4().makeScale(-1, 1, 1));
    fn(-1);
    this.pop();
    return this;
  }

  /** Die vier Wandseiten eines Körpers w × d (Ursprung vorne Mitte): fn(Wandbreite, Name) mit z = 0 als Wandebene. */
  sides(w, d, fn, which = 'frkl') {
    if (which.includes('f')) this.at(0, 0, 0, 0, () => fn(w, 'f'));
    if (which.includes('r')) this.at(w / 2, 0, -d / 2, Math.PI / 2, () => fn(d, 'r'));
    if (which.includes('k')) this.at(0, 0, -d, Math.PI, () => fn(w, 'k'));
    if (which.includes('l')) this.at(-w / 2, 0, -d / 2, -Math.PI / 2, () => fn(d, 'l'));
    return this;
  }

  // --- Fassadenteile (Wandebene z = 0, schauen nach +z) -------------------------------------------------------

  /**
   * Fenster: x = Mitte, y = Unterkante der Scheibe. o: frame (Farbe), cross (0 keine, 1 senkrechte, 2 Kreuz-Sprosse),
   * sill (Fensterbank), shutter (Farbe der Läden), shutterW (Breite eines Ladens, sonst die halbe Scheibe),
   * flowers (Farbe der Blüten im Kasten), arch (Rundbogen), flat (nur flacher Rahmen), pane (Scheibenfarbe).
   */
  win(x, y, w, h, o = {}) {
    const G = this.G;
    const fc = o.frame ?? PAL.frame;
    const pc = o.pane ?? PANE;
    const fw = o.fw ?? 0.09;
    const out = 0.06;
    const far = this.lod > 0 || o.flat;
    if (o.arch) {
      // Rundbogen: Scheibe als Vieleck, Rahmen als flaches Band (nah mit Tiefe)
      const n = far ? 6 : 10;
      const r = w / 2;
      const yc = y + h - r;
      const inner = [[-r, y], [r, y]];
      const outer = [[-r - fw, y - fw], [r + fw, y - fw]];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI;
        inner.push([Math.cos(a) * r, yc + Math.sin(a) * r]);
        outer.push([Math.cos(a) * (r + fw), yc + Math.sin(a) * (r + fw)]);
      }
      this.at(x, 0, 0, 0, () => {
        G.extrude(inner, 0.014, 0.015, pc, { caps: 'f', sides: false, g: [1.12, 0.7] });
        G.extrude(outer, 0, far ? 0.03 : out, fc, { caps: 'f', holes: [inner], sides: !far });
        if (!far && o.cross) G.rect(0, y, 0.035, 0.05, h, fc);
      });
      return this;
    }
    if (this.lod === 0) return this.winA(x, y, w, h, o);
    // Fernform: Scheibe und flacher Rahmen aus vier Streifen (überlappt die Scheibe nicht, also flimmert nichts)
    G.rect(x, y, 0.015, w, h, pc, { g: [1.12, 0.7], licht: o.shop || this.brennt(x, y), glas: this.fensterWahl(x, y) });
    G.rect(x, y + h, 0.015, w + 2 * fw, fw, fc);
    G.rect(x, y - fw, 0.015, w + 2 * fw, fw, fc);
    G.rect(x - w / 2 - fw / 2, y, 0.015, fw, h, fc);
    G.rect(x + w / 2 + fw / 2, y, 0.015, fw, h, fc);
    if (o.shutter) {
      const sw = o.shutterW ?? w / 2;
      for (const s of [-1, 1]) G.rect(x + s * (w / 2 + fw + sw / 2 + 0.03), y - fw, 0.015, sw, h + 2 * fw, o.shutter);
    }
    return this;
  }

  /**
   * Was in einem Fenster ist, nach seinem Ort im Haus: 0 … 6. Darunter LICHT_AN: Nachts brennt Licht. Nah wie fern
   * dieselbe Wahl, sonst gingen in einer ganzen Häuserzeile die Lichter um, sobald sie ihre Form wechselt (260 m).
   */
  fensterWahl(x, y) {
    const e = this.m.elements;
    return (((Math.round((e[12] + x) * 7.3) * 73856093) ^ (Math.round(y * 5.1) * 19349663) ^ (Math.round(e[14] * 7.3) * 83492791)) >>> 0) % 7;
  }

  /** Brennt nachts Licht im Fenster bei (x, y), im Feld x der Zeile y einer Fassade? In drei von sieben. */
  brennt(x, y) {
    return this.fensterWahl(x, y) < LICHT_AN;
  }

  /**
   * Fensterband aus n Feldern, z vor der Wand: Mitte x, Unterkante y, w × h. Nachts brennt in drei von sieben Feldern
   * Licht; nebeneinander gleiche sind eine Fläche. o.zeile (sonst y) nennt das Geschoss: Fasst die Fernform zwei zu einem
   * Band zusammen, haben nah beide dieselbe Zeile, sonst gingen beim Näherkommen andere Lichter an. o.licht: false bleibt
   * dunkel.
   */
  glasband(x, y, z, w, h, col, n, o = {}) {
    const an = (i) => o.licht !== false && this.brennt(i, o.zeile ?? y);
    let i = 0;
    while (i < n) {
      const a = i;
      do i++;
      while (i < n && an(i) === an(a));
      this.G.rect(x - w / 2 + ((a + i) / 2) * (w / n), y, z, ((i - a) * w) / n, h, col, { g: o.g, licht: an(a) });
    }
    return this;
  }

  /**
   * Fenster Variante A (B8): breitere, 11 cm vorstehende Fasche; in der Scheibe ein dunkler Schattenstreifen oben und
   * an der Seite (Laibung); dunkleres Glas mit Verlauf; je Fenster eine Füllung (Gardine, halbes Rollo, dunkler Raum
   * oder nichts) nach seinem Ort; tiefere Bank mit dunkler Unterseite. o.shop: Schaufenster (Sprossen, dunkler
   * Innenraum, Auslage als Schattenriss). Alles in den vorhandenen Eimern: keine Textur, kein Aufruf mehr. Von der Scheibe
   * nach vorn je 1,2 cm: Mit 4 mm sprangen Gardinen und Rollos ab 100 m vor und zurück (31.12.2026, tools/tiefe-test.mjs).
   */
  winA(x, y, w, h, o = {}) {
    const G = this.G;
    const fc = o.frame ?? PAL.frame;
    const fw = o.fw ?? 0.11;
    const out = 0.11;
    const wahl = this.fensterWahl(x, y);
    const hell = wahl < LICHT_AN;
    const dunkel = o.shop || wahl === 3;
    // große Fassaden (o.flat, Büro- und Wohnblöcke): ruhiger (Michael 13.12.), weniger Füllungen, weicher im Kontrast
    const ruhig = o.flat && !o.shop;
    const fuellt = ruhig ? wahl === 0 || wahl === 1 : true;
    const raum = ruhig ? mix(RAUM, o.pane ?? PANE_A, 0.5) : RAUM;
    const rollo = ruhig ? mix(ROLLO, o.pane ?? PANE_A, 0.35) : ROLLO;
    const gardine = ruhig ? mix(GARDINE, o.pane ?? PANE_A, 0.35) : GARDINE;
    G.rect(x, y, 0.012, w, h, dunkel ? raum : (o.pane ?? PANE_A), { g: o.shop ? [0.52, 1.65] : [1.5, 0.52], licht: o.shop || hell, glas: wahl });
    if (o.shop) {
      // Auslage: Regalbrett und drei Schattenrisse (Gläser, Tüten, Kisten) vor dem dunklen Raum
      G.rect(x, y + 0.42, 0.024, w - 0.1, 0.05, mix(fc, RAUM, 0.5), { glas: wahl });
      const n = Math.max(2, Math.round(w / 0.9));
      const ware = o.auslage;
      for (let i = 0; i < n; i++) {
        const sx = x - w / 2 + ((i + 0.5) / n) * w;
        const k = (wahl + i * 3) % 4;
        const sh = ware ? ware[1] * (0.85 + k * 0.1) : 0.18 + k * 0.07;
        const farbe = ware ? mix(ware[2], CITY.woodDark, 0.12 + k * 0.1) : mix(PAL.awning[(i + wahl) % 4], CITY.woodDark, 0.38);
        G.rect(sx, y + 0.47, 0.024, ware ? ware[0] : 0.32, sh, farbe, { g: [0.58, 1.3], glas: wahl });
      }
      const k = Math.max(1, Math.round(w / 1.2));
      for (let i = 1; i < k; i++) G.rect(x - w / 2 + (i / k) * w, y, 0.05, 0.06, h, fc);
    } else if (fuellt && (wahl === 0 || wahl === 4)) {
      // Gardinen links und rechts, bis an den Rahmen: Daneben stand nachts ein Spalt Licht von einem Zentimeter, aus der
      // Ferne eine Reihe heller Punkte. Brennt im Zimmer Licht, scheint es gedämpft durch den Stoff (wie durch das Rollo)
      for (const sg of [-1, 1]) G.rect(x + sg * (w * 0.365), y + 0.04, 0.024, w * 0.27, h - 0.12, gardine, { g: [0.9, 1.04], glas: wahl, schein: hell });
    } else if (fuellt && (wahl === 1 || wahl === 5)) {
      // halb herabgelassenes Rollo
      G.rect(x, y + h * 0.55 + 0.01, 0.024, w, h * 0.45 - 0.01, rollo, { g: [0.94, 1.02], glas: wahl, schein: hell });
      G.rect(x, y + h * 0.55 - 0.03, 0.024, w, 0.04, mix(rollo, LAIBUNG, ruhig ? 0.2 : 0.4), { glas: wahl });
    }
    // Schattenstreifen der Laibung: oben und an der Seite, zu der das Licht nicht fällt
    G.rect(x, y + h - 0.09, 0.036, w, 0.09, LAIBUNG, { k: 0.9, glas: wahl });
    if (!o.flat) G.rect(x - w / 2 + 0.035, y, 0.036, 0.07, h - 0.09, LAIBUNG, { k: 0.95, glas: wahl });
    if (o.flat) {
      // große Häuser: flacher Rahmen wie bisher (Dreiecksbudget), aber Glas, Füllung und Laibungsschatten wie oben. Er
      // steht vor allem, was in der Scheibe liegt: Dahinter schien nachts neben Rollo und Laibung Licht in Punkten durch
      const fwf = o.fw ?? 0.09;
      G.rect(x, y + h, 0.048, w + 2 * fwf, fwf, fc);
      G.rect(x, y - fwf, 0.048, w + 2 * fwf, fwf, fc);
      G.rect(x - w / 2 - fwf / 2, y, 0.048, fwf, h, fc);
      G.rect(x + w / 2 + fwf / 2, y, 0.048, fwf, h, fc);
      const swf = o.shutterW ?? w / 2;
      if (o.shutter) for (const s of [-1, 1]) G.rect(x + s * (w / 2 + fwf + swf / 2 + 0.03), y - fwf, 0.015, swf, h + 2 * fwf, o.shutter);
      return this;
    }
    // Fasche: vier Leisten
    G.box(x, y + h, out / 2, w + 2 * fw, fw, out, fc, { skip: 'klr' });
    G.box(x, y - fw, out / 2, w + 2 * fw, fw, out, fc, { skip: 'klr' });
    G.box(x - w / 2 - fw / 2, y - fw, out / 2, fw, h + 2 * fw, out, fc, { skip: 'ktb' });
    G.box(x + w / 2 + fw / 2, y - fw, out / 2, fw, h + 2 * fw, out, fc, { skip: 'ktb' });
    const cross = o.shop ? 0 : o.cross ?? 2;
    if (cross >= 1) G.rect(x, y, 0.05, 0.055, h, fc);
    if (cross >= 2) G.rect(x, y + h * 0.58, 0.05, w, 0.055, fc);
    if (o.sill !== false) {
      // tiefere Bank mit dunkler Unterseite
      const sc = o.sillCol ?? PAL.stone;
      G.box(x, y - fw - 0.065, 0.11, w + 2 * fw + 0.16, 0.065, 0.22, sc, { skip: 'klrb', unten: true });
      G.quad([x - w / 2 - fw - 0.08, y - fw - 0.065, 0.22], [x - w / 2 - fw - 0.08, y - fw - 0.065, 0], [x + w / 2 + fw + 0.08, y - fw - 0.065, 0], [x + w / 2 + fw + 0.08, y - fw - 0.065, 0.22], mix(sc, LAIBUNG, 0.6));
    }
    if (o.shutter) {
      const sw = o.shutterW ?? w / 2;
      for (const s of [-1, 1]) {
        const sx = x + s * (w / 2 + fw + sw / 2 + 0.03);
        G.box(sx, y - fw, 0.025, sw, h + 2 * fw, 0.05, o.shutter, { skip: s > 0 ? 'ktbl' : 'ktbr' });
        G.rect(sx, y - fw + 0.1, 0.056, sw - 0.12, h + 2 * fw - 0.2, o.shutter, { uv: atlasUV('lamellen') });
      }
    }
    if (o.flowers) this.flowerBox(x, y - fw - 0.065, w + 0.1, o.flowers);
    return this;
  }

  /** Blumenkasten vor der Wand: Oberkante bei y, Blüten in der Farbe col. */
  flowerBox(x, y, w, col = PAL.red, seed = 7) {
    this.G.frust(x, y - 0.2, 0.2, w - 0.06, 0.16, w, 0.22, 0.2, PAL.earth, { skip: 'kt', g: [0.67, 1.2] });
    return this.bewuchs(this.G, x - w / 2 + 0.01, x + w / 2 - 0.01, y, 0.2, 0.25, [col, mix(col, PAL.blossom[2], 0.35)], { seed });
  }

  /**
   * Was in einem Blumenkasten wächst, von x0 bis x1 (beides 1 cm vor seinen Enden, sonst sieht man dort von unten in das
   * Laub hinein), Rand des Kastens bei y, seine Tiefe t um z (Eimer P): Laub, das in Zacken über den vorderen Rand hängt,
   * darauf Blüten vom Radius rb im Abstand s, abwechselnd oben zum Himmel und unten zur Straße geneigt. Vorher waren es
   * Rauten aus zehn Dreiecken auf einem grünen Balken.
   */
  bewuchs(P, x0, x1, y, z, t, cols, { s = 0.29, rb = 0.145, seed = 7 } = {}) {
    const w = x1 - x0;
    const n = Math.max(3, Math.round(w / s));
    const [O, N, K, idx] = [[], [], [], []];
    const ecke = (q, m, k) => {
      O.push(...q);
      N.push(...m);
      return K.push(k) - 1;
    };
    // vorn eine Zacke je Blüte (unten, oben), hinten an der Wand genügt eine Ecke für vier; an beiden Enden läuft es flach aus
    const hinten = Math.max(1, Math.round(n / 4));
    const H = Array.from({ length: hinten + 1 }, (_, i) => ecke([x0 + (w * i) / hinten, y + (i % hinten ? 0.13 : -0.01), z - t * 0.5], [0, 1, 0], 0.7));
    let [u0, o0, h0] = [0, 0, 0];
    for (let i = 0; i <= n; i++) {
      const x = x0 + (w * i) / n;
      const v = wurfAn(x + seed, y + z, 1);
      const u = i % 2;
      const flach = i % n === 0;
      const unten = ecke([x, flach ? y - 0.04 : y - 0.05 - 0.08 * u - 0.04 * v, z + t * (flach ? 0.45 : 0.62)], [0, 0.05, 1], 0.6 + 0.2 * u);
      const oben = ecke(flach ? [x, y + 0.02, z + t * 0.2] : [x + (v - 0.5) * 0.05, y + 0.1 + 0.08 * v, z + t * (0.36 + 0.16 * u)], [(v - 0.5) * 0.8, 0.7, 0.7], 0.95 + 0.3 * v);
      const h = Math.round((i / n) * hinten);
      if (i) idx.push(u0, unten, oben, u0, oben, o0, o0, oben, H[h0]);
      if (h > h0) idx.push(oben, H[h], H[h0]);
      [u0, o0, h0] = [unten, oben, h];
    }
    this.organisch(() => P.mesh(O, N, idx, this.winter ? PAL.fir : KASTENLAUB, null, null, K), true);
    for (let i = 0; i < n; i++) {
      const v = (j) => wurfAn(x0 + i * 0.7 + seed, y + z, 10 + j);
      const x = x0 + 0.12 + ((i + 0.5 + (v(1) - 0.5) * 0.5) / n) * (w - 0.24); // (an den Enden ist das Laub flach)
      const auf = i % 2 === 0;
      // (man sieht sie von der Straße, also schräg von der Seite und oft von unten)
      const quer = (Math.floor(i / 2) % 2 ? 1 : -1) * (0.35 + 0.4 * v(2));
      pflanze(P, auf ? [x, y + 0.14 + 0.05 * v(3), z + t * 0.25] : [x, y + 0.02 + 0.05 * v(3), z + t * 0.6], einheit(quer, auf ? 0.45 : 0.1, 0.9), rb * (0.86 + 0.28 * v(4)), cols[Math.floor(i / 2) % cols.length], v(5) * TAU, i, this.lod > 0 ? 0 : 1);
    }
    return this;
  }

  /**
   * Tür: x = Mitte, Schwelle bei o.y (0). o: frame, light (Oberlicht), glass (verglast), steps (Stufe davor),
   * panels (Kassetten, Standard 2), knob.
   */
  door(x, w, h, col, o = {}) {
    const G = this.G;
    const y = o.y ?? 0;
    const fc = o.frame ?? PAL.frame;
    const fw = o.fw ?? 0.1;
    const out = 0.07;
    const far = this.lod > 0;
    const top = h + (o.light ? 0.42 : 0);
    if (far) {
      G.rect(x, y, 0.015, w, h, col, { g: [0.9, 1.04] });
      if (o.light) G.rect(x, y + h + 0.05, 0.015, w, 0.37, PANE);
      return this;
    }
    G.box(x, y + top, out / 2, w + 2 * fw, fw, out, fc, { skip: 'k' });
    G.box(x - w / 2 - fw / 2, y, out / 2, fw, top, out, fc, { skip: 'ktb' });
    G.box(x + w / 2 + fw / 2, y, out / 2, fw, top, out, fc, { skip: 'ktb' });
    if (o.glass) {
      G.rect(x, y + 0.28, 0.015, w - 0.16, h - 0.36, PANE, { g: [1.12, 0.74] });
      G.rect(x, y, 0.015, w, 0.28, col);
      G.rect(x, y + h - 0.08, 0.015, w, 0.08, col);
      G.rect(x - w / 2 + 0.04, y + 0.28, 0.015, 0.08, h - 0.36, col);
      G.rect(x + w / 2 - 0.04, y + 0.28, 0.015, 0.08, h - 0.36, col);
    } else {
      G.rect(x, y, 0.015, w, h, col, { g: [0.9, 1.04] });
      const n = o.panels ?? 2;
      const ph = (h - 0.3) / n;
      for (let i = 0; i < n; i++) G.rect(x, y + 0.14 + i * (ph + 0.02), 0.03, w - 0.28, ph - 0.1, col, { k: 0.84 });
    }
    if (o.light) {
      G.rect(x, y + h + 0.06, 0.015, w, 0.36, PANE, { g: [1.1, 0.8] });
      G.rect(x, y + h, 0.02, w, 0.06, fc);
    }
    if (o.knob !== false) G.ball(x + w / 2 - 0.16, y + h * 0.48, 0.07, 0.045, CITY.gold, { ws: 6, hs: 4 });
    // (Stufe 1 cm unter der Schwelle: Auf gleicher Höhe flimmerte sie mit der Oberkante des Sockels, der 5 cm vorsteht)
    if (o.steps) this.F.box(x, 0, 0.2, w + 0.5, y > 0.05 ? y - 0.01 : 0.14, 0.4, PAL.stone, { skip: 'kb' });
    return this;
  }

  /**
   * Gestreifte Markise: Oberkante an der Wand bei y, ragt depth vor und fällt um drop; Unterseite ist geschlossen. innen: an
   * welchen Seiten man die Wange auch von innen sieht (-1 links, 1 rechts), nicht dort, wo die nächste Markise anschließt.
   */
  awning(x, y, w, depth, drop, colA, colB = PAL.frame, { innen = [-1, 1] } = {}) {
    const F = this.F;
    const n = this.lod > 0 ? 1 : Math.max(3, Math.round(w / 0.42) | 1);
    const sw = w / n;
    const val = 0.26;
    for (let i = 0; i < n; i++) {
      const x0 = x - w / 2 + i * sw;
      const x1 = x0 + sw;
      const c = i % 2 ? colB : colA;
      this.dach(() => F.quad([x0, y - drop, depth], [x1, y - drop, depth], [x1, y, 0.02], [x0, y, 0.02], c), STOFFDACH);
      F.quad([x0, y - drop - val, depth], [x1, y - drop - val, depth], [x1, y - drop, depth], [x0, y - drop, depth], c, { g: [0.83, 1.2] });
    }
    // Unterseite und Wangen
    F.quad([x - w / 2, y, 0.02], [x + w / 2, y, 0.02], [x + w / 2, y - drop, depth], [x - w / 2, y - drop, depth], mix(colA, colB, 0.5), { k: 0.62 });
    F.quad([x - w / 2, y - drop - val, depth], [x - w / 2, y - drop, depth], [x + w / 2, y - drop, depth], [x + w / 2, y - drop - val, depth], colA, { k: 0.6 });
    for (const s of [-1, 1]) {
      const xx = x + (s * w) / 2;
      const a = [xx, y, 0.02];
      const b = [xx, y - drop, depth];
      const c = [xx, y - drop - val, depth];
      const d = [xx, y - drop - val, 0.02];
      // (nach außen: Bis zum Code-Audit 11, R62-L2, zeigten beide Wangen nach innen – von der Seite fehlten sie)
      const [e, f] = s > 0 ? [b, c] : [c, b];
      F.tri(a, e, f, colA, { k: 0.8 });
      if (this.lod > 0) continue;
      // und von innen: Neben dem Laden sieht man unter der nahen Wange hindurch auf die ferne (R84-A196)
      if (innen.includes(s)) F.tri(a, f, e, colA, { k: 0.6 });
      F.rod(d, c, 0.02, PAL.darkMetal);
    }
    return this;
  }

  /** Ladenschild aus dem Atlas auf einer vorstehenden Tafel; gibt die Höhe zurück. */
  board(x, y, w, key, o = {}) {
    const h = w / atlasAspect(key);
    const out = o.out ?? 0.09;
    const rim = o.rim ?? PAL.darkMetal;
    if (this.lod === 0) {
      this.G.box(x, y - 0.03, out / 2, w + 0.06, h + 0.06, out, rim, { skip: 'kf' + (o.skip ?? '') });
    }
    if (this.lod) {
      this.G.rect(x, y - 0.03, out, w + 0.06, h + 0.06, rim);
      this.G.sign(x, y, out + 0.03, w, key);
    } else this.G.tafel(x, y, out, w, key, 0.03, rim);
    return h;
  }

  // --- Dächer -----------------------------------------------------------------------------------------------

  /**
   * Satteldach über dem Rechteck w × d um (x, z), Traufe bei y, Firsthöhe rh. o.axis: 'x' First parallel zur
   * Straße, 'z' Giebel zur Straße. o.oe / o.og Überstand an Traufe / Giebel, o.t Dicke.
   * o.giebel färbt und schließt beide Stirnseiten. Für nur eine Seite o.vordergiebel (+z bzw. +x)
   * oder o.rueckgiebel (−z bzw. −x) angeben, etwa hinter einer eigenen Treppenfassade.
   * Ziegel oder Reet bekommt es nach seiner Farbe (dachart); o.glatt: keine, es ist aus Blei oder Stoff. In b.R entscheidet
   * das die Farbe des Orts (geoRaten).
   */
  gable(x, y, z, w, d, rh, col, o = {}) {
    const alongX = (o.axis ?? 'x') === 'x';
    const span = (alongX ? d : w) / 2;
    const len = (alongX ? w : d) / 2;
    const neu = this.lod === 0 && o.ridge !== false;
    // nah: Traufe 58 cm, Ortgang 40 cm, wo der Aufrufer nichts anderes verlangt
    const oe = o.oe ?? (neu ? 0.58 : 0.4);
    const og = o.og ?? (neu ? 0.4 : 0.3);
    const t = o.t ?? 0.24;
    const sl = rh / span;
    const lift = 0.07;
    const ye = y - oe * sl + lift;
    const yr = y + rh + lift;
    const prof = [[-span - oe, ye], [0, yr], [span + oe, ye], [span + oe, ye - t], [0, yr - t * 1.1], [-span - oe, ye - t]];
    // o.part: Teil, in das die Dachfläche kommt (b.R: Farbe erst beim Verschmelzen, col ist dann Weiß)
    const P = o.part ?? this.F;
    const art = P === this.R ? 0 : dachbelag(col, o.glatt);
    this.at(x, 0, z, alongX ? Math.PI / 2 : 0, () => {
      // Die Wand endet unter der Dachhaut. Der Überstand bleibt frei.
      for (const s of [-1, 1]) {
        const wand = (s > 0 ? o.vordergiebel : o.rueckgiebel) ?? o.giebel;
        // (4 cm über der Unterseite der Dachplatte wie die Giebel der Häuser, haus-bau.js giebeldreieck)
        const luft = Math.max(0, t - 0.11);
        const xe = span * (1 - luft / rh);
        if (wand != null) this.F.tri([-s * xe, y, s * len], [s * xe, y, s * len], [0, y + rh - luft, s * len], wand);
      }
      this.dach(() => P.extrude(prof, -len - og, len + og, col, { g: [0.84, 1.05], crease: 2, down: o.soffit ?? SOFFIT_DACH, downTo: this.F }), art);
      if (neu) this.dach(() => P.rod([0, yr - 0.02, -len - og - 0.03], [0, yr - 0.02, len + og + 0.03], 0.09, col, { seg: 6, caps: true, k: 0.86 }), P === this.R ? 0 : STOFFDACH);
      if (neu) {
        // Traufbrett vor der Stirn beider Traufen, dunkles Holz (dunkler als Fass und Bank: Unter Schiefer und Steinplatten
        // leuchtete es rostorange wie eine Kante aus Ziegeln)
        for (const sg of [-1, 1]) {
          const xs = sg * (span + oe + 0.015);
          this.F.box(xs, ye - t - 0.04, 0, 0.05, t + 0.06, 2 * (len + og) + 0.04, TRAUFBRETT, { skip: 't', g: [0.9, 1.02] });
        }
        // glatt: drei leichte Helligkeitsbänder je Dachseite, knapp über der Fläche
        if (art === STOFFDACH) this.dach(() => {
          for (const sg of [-1, 1]) {
            for (const f of [0.25, 0.5, 0.75]) {
              const x0 = sg * (span + oe) * (1 - f);
              const x1 = sg * (span + oe) * (1 - f - 0.05);
              const y0 = ye + (yr - ye) * f + 0.012;
              const y1 = ye + (yr - ye) * (f + 0.05) + 0.012;
              const a = [x0, y0, -len - og], bb = [x0, y0, len + og], c = [x1, y1, len + og], d2 = [x1, y1, -len - og];
              if (sg < 0) P.quad(a, bb, c, d2, col, { k: 0.93 });
              else P.quad(bb, a, d2, c, col, { k: 0.93 });
            }
          }
        }, STOFFDACH);
      }
    });
    return this;
  }

  /** Walmdach (bei quadratischem Grundriss ein Zeltdach) über w × d um (x, z), Traufe bei y. */
  hip(x, y, z, w, d, rh, col, o = {}) {
    const F = o.part ?? this.F;
    const oe = o.oe ?? (this.lod === 0 ? 0.58 : 0.4);
    const t = o.t ?? 0.22;
    const a = w / 2 + oe;
    const b = d / 2 + oe;
    const ye = y + 0.05;
    const yr = y + rh;
    const rl = Math.max(0, (Math.max(w, d) - Math.min(w, d)) / 2) * (o.ridge ?? 1);
    const rx = w >= d ? rl : 0;
    const rz = w >= d ? 0 : rl;
    const A = [x - a, ye, z + b];
    const B = [x + a, ye, z + b];
    const C = [x + a, ye, z - b];
    const D = [x - a, ye, z - b];
    const R1 = [x - rx, yr, z + rz];
    const R2 = [x + rx, yr, z + rz];
    const R3 = [x + rx, yr, z - rz];
    const R4 = [x - rx, yr, z - rz];
    const g = { g: [0.84, 1.05] };
    this.dach(() => {
      F.quad(A, B, R2, R1, col, g);
      F.quad(B, C, R3, R2, col, g);
      F.quad(C, D, R4, R3, col, g);
      F.quad(D, A, R1, R4, col, g);
    }, F === this.R ? 0 : dachbelag(col, o.glatt));
    // Traufbrett rundum und Untersicht
    const lo = (p) => [p[0], p[1] - t, p[2]];
    F.quad(lo(A), lo(B), B, A, col, { k: 0.8 });
    F.quad(lo(B), lo(C), C, B, col, { k: 0.8 });
    F.quad(lo(C), lo(D), D, C, col, { k: 0.8 });
    F.quad(lo(D), lo(A), A, D, col, { k: 0.8 });
    this.F.quad(lo(A), lo(D), lo(C), lo(B), o.soffit ?? SOFFIT_DACH);
    return this;
  }

  /** Schornstein mit Kragen. */
  chimney(x, y, z, h, col = PAL.brick) {
    this.F.box(x, y, z, 0.5, h, 0.5, col, { skip: 'b', g: [0.9, 1.05] });
    this.F.box(x, y + h, z, 0.64, 0.12, 0.64, PAL.stone);
    if (this.lod === 0) this.F.cyl(x, y + h + 0.12, z, 0.14, 0.12, 0.26, mix(col, 0x000000, 0.25), { seg: 6 });
    return this;
  }

  /** Geometrien und Maße des fertigen Bausteins; danach ist der Bau zu Ende (Part.gib). */
  done(info) {
    if (this.zu) schliesseKnie(this);
    // Gischt (Part.jet), als Letztes vom Wasser: Ihr weicher Rand schreibt in die Tiefe, danach fehlten dort die Ringe
    for (const { p, r, col, o } of this.gischt) this.W.kugel(p.x, p.y, p.z, r * 4, r * 3, col, { flat: true, kind: 4, k: o.k, flow: [0, 0, 0, o.ph ?? 0] }, 0);
    const tint = this.T.geometry();
    const fixed = this.F.geometry();
    const gloss = this.G.geometry();
    const water = this.W.geometry();
    const light = this.L.geometry();
    const roof = this.R.geometry();
    const tris = (this.T.ecken + this.F.ecken + this.G.ecken + this.W.ecken + this.L.ecken + this.R.ecken) / 3;
    // Strahlen (Part.jet): wie viele, und wie hoch das Wasser am höchsten steht (Meter über dem Boden des Bausteins)
    const jets = this.jets.length ? { n: this.jets.length, top: Math.max(...this.jets) } : null;
    const vor = VOR_KINDS.has(info.kind) ? this.vorbau() : null;
    for (const eimer of [this.T, this.F, this.G, this.W, this.L, this.R]) eimer.gib();
    return { tint, fixed, gloss, water, light, roof, info: { ...info, tris, ...(jets ? { jets } : {}), ...(vor ? { vor } : {}), ...(this.neben.length ? { beiwerk: this.neben } : {}) } };
  }

  /**
   * Was vor der Hauswand am Boden steht (Hydrant-Clipping 17.12.: der Kleinkram am Gehweg stand in Türstufen, Erkern,
   * Treppen, Auslagen): je VOR.step Meter der Front (x von x0 an) die größte Tiefe vor der Wand (z > VOR.z) all dessen,
   * was tiefer als VOR.h[0] beginnt (z), und all dessen, was tiefer als VOR.h[1] beginnt (hoch: Markisen, Vordächer,
   * Schilder, für Litfaßsäule und Telefonzelle), dazu das unter VOR.schirm (dach: Markisen, unter denen man den Regenschirm
   * zuklappt, stadtleben.js gehweg). Gemessen an den Dreiecken selbst, so gilt es für jede Hausart, auch für künftige.
   * null: nichts davor.
   */
  vorbau() {
    let x0 = Infinity;
    let x1 = -Infinity;
    const tris = [];
    for (const part of [this.T, this.F, this.G, this.W, this.L, this.R]) {
      const p = part.p;
      for (let i = 0; i < p.length; i += 9) {
        const zMax = Math.max(p[i + 2], p[i + 5], p[i + 8]);
        const yMin = Math.min(p[i + 1], p[i + 4], p[i + 7]);
        if (zMax <= VOR.z || yMin >= VOR.h[1]) continue;
        const a = Math.min(p[i], p[i + 3], p[i + 6]);
        const b = Math.max(p[i], p[i + 3], p[i + 6]);
        tris.push(a, b, zMax, yMin);
        if (a < x0) x0 = a;
        if (b > x1) x1 = b;
      }
    }
    if (!tris.length) return null;
    x0 = Math.floor(x0 / VOR.step) * VOR.step;
    const n = Math.max(1, Math.ceil((x1 - x0) / VOR.step));
    const z = new Array(n).fill(0);
    const hoch = new Array(n).fill(0);
    const dach = new Array(n).fill(0);
    for (let i = 0; i < tris.length; i += 4) {
      const k1 = Math.min(n - 1, Math.floor((tris[i + 1] - x0) / VOR.step - 1e-9));
      for (let k = Math.max(0, Math.floor((tris[i] - x0) / VOR.step)); k <= k1; k++) {
        hoch[k] = Math.max(hoch[k], tris[i + 2]);
        if (tris[i + 3] < VOR.schirm) dach[k] = Math.max(dach[k], tris[i + 2]);
        if (tris[i + 3] < VOR.h[0]) z[k] = Math.max(z[k], tris[i + 2]);
      }
    }
    const r = (v) => Math.ceil(v * 100) / 100;
    return { x0: Math.round(x0 * 100) / 100, step: VOR.step, h: VOR.h[0], z: z.map(r), hoch: hoch.map(r), dach: dach.map(r) };
  }
}

/** Häuser (layout.js HOUSE_KINDS): ihr Vorbau am Boden (Bau.vorbau) bis VOR.h Höhe, ab VOR.z vor der Wand, in VOR.step. */
const VOR_KINDS = new Set(['village', 'shop', 'town', 'city', 'region']);
const VOR = { h: [1.75, 4.2], schirm: 2.2, z: 0.05, step: 0.1 };


// ---------------------------------------------------------------------------
const ONE = [1, 1, 1];

/** Ist ein Baustein (mit Maßstab s) ein Körper, der als Ganzes sinkt und schrumpft (curve.js KOERPER)? */
function koerper(geo, s) {
  if (!geo.boundingBox) geo.computeBoundingBox();
  const b = geo.boundingBox;
  const r = Math.max(Math.hypot(b.min.x, b.min.z), Math.hypot(b.min.x, b.max.z), Math.hypot(b.max.x, b.min.z), Math.hypot(b.max.x, b.max.z));
  return r * s <= CURVE_KOERPER;
}
// cwFussA: x um CURVE_FUSS versetzt (curve.js), 0 heißt „kein Körper“
const FUSS_AB = CURVE_FUSS / 2;
const TEIL_ATTR = ['position', 'normal', 'color', 'cwForm', 'uv', 'aFlow', 'aKind'];
// So viele Ecken nimmt sich ein Teil beim Teilen (teilungRaten) und beim Verschmelzen (geoRaten). Mit 12.000 rechnete der Laptop vier bis fünf Millisekunden am Stück
const ECKEN_RATE = 5000;

/**
 * Geteilte Ecken eines Bausteins (Ausbaustufe „Stylized 3D“, Paket B9; Michaels Regel vom 12.12.: der Adreno rechnet
 * jede Ecke im Vertex-Shader). Der Bau legt jedes Dreieck mit drei eigenen Ecken an; Ecken, die in allen Attributen
 * Bit für Bit gleich sind (Lage, Normale, Farbe, Form, Atlas, Strömung), zeichnen genau gleich und werden eine.
 * uniq: Nummern der behaltenen Ecken der Quelle, ecke: je Ecke eines Dreiecks ihr Platz in uniq. Einmal je Baustein
 * gerechnet (der Baukasten teilt seine Geometrien) und an ihr gemerkt.
 */
export const teilung = (geo) => geo.userData.teil ?? amStueck(teilungRaten(geo));
/** teilung in Teilen (xxl/raten.js): ein großer Brunnen hat bis zu 100.000 Ecken. */
export function* teilungRaten(geo) {
  if (geo.userData.teil) return geo.userData.teil;
  const n = geo.attributes.position.count;
  let teil;
  if (geo.index) {
    teil = { uniq: Int32Array.from({ length: n }, (_, i) => i), ecke: Uint32Array.from(geo.index.array) };
  } else {
    const bits = TEIL_ATTR.filter((k) => geo.attributes[k]).map((k) => {
      const at = geo.attributes[k];
      return [new Uint32Array(at.array.buffer, at.array.byteOffset, at.array.length), at.itemSize];
    });
    // offene Hash-Tafel über die Bits aller Attribute (ohne Zeichenketten: ein Baustein in rund 1 ms)
    const cap = 1 << Math.ceil(Math.log2(n * 2 + 2));
    const tafel = new Int32Array(cap).fill(-1);
    const uniq = new Int32Array(n);
    const ecke = new Uint32Array(n);
    const gleich = (i, j) => {
      for (const [u, sz] of bits) for (let k = 0; k < sz; k++) if (u[i * sz + k] !== u[j * sz + k]) return false;
      return true;
    };
    // die Ecken von i bis ende; nu: so viele sind schon behalten
    const suche = (i, ende, nu) => {
      for (; i < ende; i++) {
        let h = 2166136261;
        for (const [u, sz] of bits) for (let k = 0; k < sz; k++) h = Math.imul(h ^ u[i * sz + k], 16777619);
        let slot = (h >>> 0) & (cap - 1);
        for (;;) {
          const p = tafel[slot];
          if (p < 0) {
            tafel[slot] = nu;
            uniq[nu] = i;
            ecke[i] = nu++;
            break;
          }
          if (gleich(uniq[p], i)) {
            ecke[i] = p;
            break;
          }
          slot = (slot + 1) & (cap - 1);
        }
      }
      return nu;
    };
    let nu = 0;
    for (let i = 0; i < n; i += ECKEN_RATE) {
      if (i) yield;
      nu = suche(i, Math.min(n, i + ECKEN_RATE), nu);
    }
    teil = { uniq: uniq.slice(0, nu), ecke };
  }
  geo.userData.teil = teil;
  return teil;
}

/**
 * Viele gesetzte Bausteine zu höchstens vier Geometrien verschmelzen: matt, glänzend, Wasser und Leuchtendes.
 * items: [{ g: Ergebnis von kit.geo(), x, y, z, ry, s, tint, roof, schild }] (tint und roof als sRGB-Hex; roof färbt die
 * Dachflächen, Standard info.roofCol; schild(grundfeld, film) → Atlas-Feld, das statt eines Grundfelds am Baustein
 * hängt, schilder.js). Die Farbe sagt auch, woraus es ist (curve.js STEINE): Ein Dach bekommt Ziegel oder Halme (dachart), die
 * Wand eines Hauses Backsteine, wenn sie einen Ton davon hat (BACKSTEINTON); info.backstein: true immer, false nie, sie
 * ist aus Holz oder Beton. Fehlt eine Art, ist sie null. Seit Paket B9 mit Index und geteilten Ecken
 * (teilung), dieselben Dreiecke in derselben Reihenfolge; teilen: false baut wie vorher ohne Index (zum Vergleich,
 * tools/haeuser-test.mjs).
 */
export const composeGeo = (items, opts) => amStueck(geoRaten(items, opts));
/**
 * composeGeo in Teilen: ein Generator, der zwischendurch das Bild weiterlaufen lässt (xxl/raten.js) und dasselbe ergibt.
 * Kleinteile (Part.ohneSchatten) stehen im Index alle am Ende, ab userData.huelle: Der Schatten lässt sie aus (composeRaten).
 */
export function* geoRaten(items, { teilen = true } = {}) {
  const ecken = (g) => (g ? (teilen ? teilung(g).uniq.length : g.attributes.position.count) : 0);
  const spitzen = (g) => (g ? (teilen ? teilung(g).ecke.length : g.attributes.position.count) : 0);
  const zahl = { M: [0, 0], G: [0, 0], W: [0, 0], L: [0, 0] };
  const zu = (z, g) => {
    z[0] += ecken(g);
    z[1] += spitzen(g);
  };
  for (const it of items) {
    zu(zahl.M, it.g.tint);
    zu(zahl.M, it.g.fixed);
    zu(zahl.M, it.g.roof);
    zu(zahl.G, it.g.gloss);
    zu(zahl.W, it.g.water);
    zu(zahl.L, it.g.light);
  }
  const buf = ([n, ni], uv, flow, form = false) => ({
    p: new Float32Array(n * 3), n: new Float32Array(n * 3), c: new Float32Array(n * 3),
    uv: uv ? new Float32Array(n * 2) : null, fl: flow ? new Float32Array(n * 4) : null, kd: flow ? new Float32Array(n) : null,
    f: form ? new Float32Array(n) : null, a: new Float32Array(n * 2), i: 0,
    ix: teilen ? new Uint32Array(ni) : null, ii: 0, ie: ni,
  });
  // das matte Material liest cwForm (curve.js weich): jede seiner Geometrien trägt es
  const M = buf(zahl.M, false, false, true);
  const G = buf(zahl.G, true, false);
  const Wt = buf(zahl.W, true, true);
  const L = buf(zahl.L, false, false);
  const put = (dst, geo, it, tint, art = 0) => {
    if (!geo) return;
    const s = it.s ?? 1;
    const cs = Math.cos(it.ry ?? 0);
    const sn = Math.sin(it.ry ?? 0);
    const x = it.x ?? 0;
    const y = it.y ?? 0;
    const z = it.z ?? 0;
    const P = geo.attributes.position.array;
    const N = geo.attributes.normal.array;
    const C = geo.attributes.color.array;
    const teil = teilen ? teilung(geo) : null;
    const src = teil ? teil.uniq : null;
    const n = src ? src.length : P.length / 3;
    const UV = dst.uv ? geo.attributes.uv.array : null;
    const gf = dst === G && it.schild ? grundfelder(geo) : null;
    const GF = gf ? gf.nr : null;
    const versatz = gf ? schildVersatz(gf, it.schild) : null;
    const CF = dst.f && geo.attributes.cwForm ? geo.attributes.cwForm.array : null;
    const leer = dst.f && !CF ? formWert(null, false) : 0;
    const belag = 1000 * Math.round(100 * art); // (curve.js formWert)
    const FL = dst.fl ? geo.attributes.aFlow.array : null;
    const KD = dst.fl ? geo.attributes.aKind.array : null;
    // Fuß des Körpers (curve.js KOERPER): schon verschmolzen (die Stadttiefe) mitgedreht aus dessen Füßen, sonst der
    // Ursprung des Bausteins, wenn er klein genug ist (große wie Plätze biegen sich weiter je Punkt mit dem Boden)
    const FA = geo.attributes.cwFussA ? geo.attributes.cwFussA.array : null;
    const starr = !FA && koerper(geo, s);
    for (let k = 0; k < n; k++) {
      const q = src ? src[k] : k;
      const a = q * 3;
      const o = (dst.i + k) * 3;
      dst.p[o] = x + (P[a] * cs + P[a + 2] * sn) * s;
      dst.p[o + 1] = y + P[a + 1] * s;
      dst.p[o + 2] = z + (-P[a] * sn + P[a + 2] * cs) * s;
      dst.n[o] = N[a] * cs + N[a + 2] * sn;
      dst.n[o + 1] = N[a + 1];
      dst.n[o + 2] = -N[a] * sn + N[a + 2] * cs;
      dst.c[o] = C[a] * tint[0];
      dst.c[o + 1] = C[a + 1] * tint[1];
      dst.c[o + 2] = C[a + 2] * tint[2];
      if (UV) {
        const v = GF && GF[q] ? versatz[GF[q]] : null;
        dst.uv[(dst.i + k) * 2] = UV[q * 2] + (v ? v[0] : 0);
        dst.uv[(dst.i + k) * 2 + 1] = UV[q * 2 + 1] + (v ? v[1] : 0);
      }
      if (dst.f) {
        const f = CF ? CF[q] : leer;
        dst.f[dst.i + k] = belag && !weichheit(f) ? f + belag : f;
      }
      if (FA ? FA[q * 2] > FUSS_AB : starr) {
        const fx = FA ? FA[q * 2] - CURVE_FUSS : 0;
        const fz = FA ? FA[q * 2 + 1] : 0;
        dst.a[(dst.i + k) * 2] = CURVE_FUSS + x + (fx * cs + fz * sn) * s;
        dst.a[(dst.i + k) * 2 + 1] = z + (-fx * sn + fz * cs) * s;
      }
      if (FL) {
        const b = q * 4;
        const o4 = (dst.i + k) * 4;
        if (KD[q] >= 2) {
          // Geschwindigkeiten mitdrehen und mitskalieren (die Schwerkraft im Shader bleibt, wie sie ist)
          dst.fl[o4] = (FL[b] * cs + FL[b + 2] * sn) * s;
          dst.fl[o4 + 1] = FL[b + 1] * s;
          dst.fl[o4 + 2] = (-FL[b] * sn + FL[b + 2] * cs) * s;
        } else {
          dst.fl[o4] = FL[b];
          dst.fl[o4 + 1] = FL[b + 1] * s;
          dst.fl[o4 + 2] = FL[b + 2];
        }
        dst.fl[o4 + 3] = FL[b + 3];
        dst.kd[dst.i + k] = KD[q];
      }
    }
    if (teil) {
      // Kleinteile kommen ans Ende der Liste: Der Schatten zeichnet nur, was davor steht (composeRaten)
      const E = teil.ecke;
      const h = geo.userData.huelle ?? E.length;
      for (let t = 0; t < h; t++) dst.ix[dst.ii + t] = dst.i + E[t];
      dst.ii += h;
      dst.ie -= E.length - h;
      for (let t = h; t < E.length; t++) dst.ix[dst.ie + t - h] = dst.i + E[t];
    }
    dst.i += n;
  };
  yield;
  let stand = 0;
  for (const it of items) {
    const { info } = it.g;
    const wand = it.tint ?? (info.tints ? info.tints[0] : 0xffffff);
    const dach = it.roof ?? info.roofCol ?? 0xffffff;
    put(M, it.g.tint, it, lin(stil(wand, BAUTEN.has(info.kind))), gemauert(info, wand) ? BACKSTEIN : 0);
    put(M, it.g.fixed, it, ONE);
    // (info.glatt: kein Dach, sondern die bunten Balkone eines flachen Hauses, siedlung.js)
    put(M, it.g.roof, it, lin(stil(dach)), info.glatt ? 0 : dachbelag(dach));
    put(G, it.g.gloss, it, ONE);
    put(Wt, it.g.water, it, ONE);
    put(L, it.g.light, it, ONE);
    const n = M.i + G.i + Wt.i + L.i;
    if (n - stand < ECKEN_RATE) continue;
    stand = n;
    yield;
  }
  const geo = (d) => {
    if (!d.i) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(d.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(d.n, 3));
    g.setAttribute('color', new THREE.BufferAttribute(d.c, 3));
    if (d.f) g.setAttribute('cwForm', new THREE.BufferAttribute(d.f, 1));
    g.setAttribute('cwFussA', new THREE.BufferAttribute(d.a, 2));
    if (d.uv) g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2));
    if (d.fl) {
      g.setAttribute('aFlow', new THREE.BufferAttribute(d.fl, 4));
      g.setAttribute('aKind', new THREE.BufferAttribute(d.kd, 1));
    }
    if (d.ix) g.setIndex(new THREE.BufferAttribute(d.ix, 1));
    if (d.ix && d.ii < d.ix.length) g.userData.huelle = d.ii;
    huelle(g);
    // eigens für diesen Aufruf verschmolzen (anders als die geteilten Bausteine): siehe release()
    g.userData.merged = true;
    return g;
  };
  const water = geo(Wt);
  if (water) {
    // Tropfen fliegen über ihren Ruheort hinaus: Hülle für das Aussortieren großzügig fassen
    water.boundingSphere.radius += 6;
  }
  const tris = (zahl.M[1] + zahl.G[1] + zahl.W[1] + zahl.L[1]) / 3;
  yield;
  const matte = geo(M);
  yield;
  const gloss = geo(G);
  yield;
  return { matte, gloss, water, light: geo(L), tris };
}

// Weiche Bodenflecken (Stylized 3D, Paket B3, Kontakt-AO): unter Figuren, Bänken, Kübeln und Stämmen ein Fleck mit
// der Textur des Bodenschattens der Autos (textures.js), info.fleck = [Breite, Tiefe] in m des Bausteins, mit ihm
// gedreht und skaliert, 2,5 cm über seinem Fuß. Alle Flecken eines verschmolzenen Stücks liegen in einem Netz: je nahem
// Ortsstück ein Zeichenaufruf. Bei Regen kräftiger (setWater). Material, Netze und Geometrien der Flecken entstehen in
// ohneWurf (util.js): Sie kommen zum Bisherigen dazu, eine Fahrt mit festem Keim verläuft wie ohne sie.
// Die Höhe y teilt sich keine Fläche des Baukastens: Türstufen, Bahnhofsvorplatz und Ladesäulensockel stehen 2 cm über
// dem Gehweg; ein Fleck genau darauf (Gehende gehen darüber) zeichnete mit ihnen um die Wette und flimmerte
// (koplanar-test).
export const FLECK = { y: 0.025, klar: 0.38, regen: 0.6 };
const fleckDeckung = (rain) => FLECK.klar + (FLECK.regen - FLECK.klar) * Math.min(1, Math.max(0, rain));
function fleckMaterial(F, rain) {
  // die Textur gab es schon (Bodenschatten der Autos): außerhalb von ohneWurf holen (im Spiel steht sie längst, der
  // Tesla hat sie angelegt). In ohneWurf angelegt, fehlten der Zufallsfolge des Spiels die vier Zahlen ihrer Kennung.
  const map = contactShadowTexture();
  const m = ohneWurf(() => F.basic({ color: 0x000000, map, transparent: true, opacity: fleckDeckung(rain), depthWrite: false }));
  return m;
}
/** n Normalen nach oben (Bodenflecken). */
export function fleckNormalen(n) {
  const a = new Float32Array(n * 3);
  for (let i = 1; i < a.length; i += 3) a[i] = 1;
  return a;
}

/** Netz der Bodenflecken der Bausteine in items (null, wenn keiner einen hat). */
export function fleckGeo(items) {
  const P = [];
  const U = [];
  const I = [];
  for (const it of items) {
    const f = it.g && it.g.info && it.g.info.fleck;
    if (!f) continue;
    const s = it.s ?? 1;
    const cs = Math.cos(it.ry ?? 0);
    const sn = Math.sin(it.ry ?? 0);
    const x = it.x ?? 0;
    const y = (it.y ?? 0) + FLECK.y;
    const z = it.z ?? 0;
    const n = P.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      // gedreht wie composeGeo die Bausteine dreht
      const lx = (u - 0.5) * f[0] * s;
      const lz = (v - 0.5) * f[1] * s;
      P.push(x + lx * cs + lz * sn, y, z - lx * sn + lz * cs);
      U.push(u, v);
    }
    I.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  // Normalen braucht das Material nicht, aber three.js übersetzt ohne sie ein eigenes Programm (vertexNormals): mit
  // ihnen ist es das des Bodenschattens der Autos
  g.setAttribute('normal', new THREE.Float32BufferAttribute(fleckNormalen(P.length / 3), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  g.userData.merged = true;
  return g;
}

/**
 * Wie composeGeo, aber gleich als Group mit höchstens vier Meshes: so kostet ein ganzer Straßenzug zwei Draw Calls
 * (einen mehr, wenn ein Brunnen darin steht, und einen für Leuchtendes). flecken: dazu die weichen Bodenflecken
 * (fleckGeo, ein Netz mehr; nur für nahe Stufen). fleckItems: die Stücke für die Flecken, wenn items vorab Verschmolzenes
 * enthält (city.js, Stadttiefe), sonst items.
 */
export const compose = (core, items, opts) => amStueck(composeRaten(core, items, opts));
/**
 * Das Netz m wirft nur den Schatten seiner Hülle: Die Kleinteile, die in g hinter userData.huelle stehen, überspringt es in
 * beiden Schattenkarten der Sonne, ihren Schatten sähe man nicht.
 */
function schattenDerHuelle(m, g) {
  const nurHuelle = () => g.setDrawRange(0, g.userData.huelle);
  const ganz = () => g.setDrawRange(0, Infinity);
  m.onBeforeShadow = nurHuelle;
  m.onAfterShadow = ganz;
  // (die weite Karte, world/farshadow.js, zeichnet die Szene als gewöhnliches Bild mit ihrer eigenen Kamera)
  m.onBeforeRender = (renderer, scene, camera) => {
    if (camera.userData.rowLod === 'weit') nurHuelle();
  };
  m.onAfterRender = ganz;
}

/** compose in Teilen (geoRaten). */
export function* composeRaten(core, items, { shadows = true, flecken = false, fleckItems = null } = {}) {
  const geo = yield* geoRaten(items);
  const group = new THREE.Group();
  const mesh = (g, mat, cast) => {
    if (!g) return;
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast;
    if (cast) m.layers.enable(FAR_LAYER);
    m.receiveShadow = shadows;
    if (cast && g.userData.huelle !== undefined) schattenDerHuelle(m, g);
    group.add(m);
  };
  mesh(geo.matte, core.matte, shadows);
  // Scheiben, Rahmen und Schilder stehen nur Zentimeter vor: ihre Schatten wären nur Flimmern auf der Wand.
  // Wasser bewegt sich im Shader, sein Schatten bliebe stehen.
  mesh(geo.gloss, core.glossy, false);
  mesh(geo.water, core.water, false);
  mesh(geo.light, core.glow, false);
  const fm = flecken ? ohneWurf(() => {
    const fg = fleckGeo(fleckItems ?? items);
    if (!fg) return null;
    const m = new THREE.Mesh(fg, core.fleck);
    m.name = 'Bodenflecken';
    // wie der Bodenschatten der Autos: vor allem anderen Durchsichtigen
    m.renderOrder = -1;
    return m;
  }) : null;
  if (fm) group.add(fm);
  group.userData.tris = geo.tris + (fm ? fm.geometry.index.count / 3 : 0);
  return group;
}

/**
 * Gibt frei, was compose() für ein Objekt eigens verschmolzen hat. Geteilte Geometrien (Bausteine, Texttafeln),
 * Materialien und Texturen bleiben: sie gehören dem Baukasten – nur ein Textmaterial (textMaterial), das kein
 * anderes Objekt mehr nutzt, geht mit. Für eine spätere Freigabe sammelt spaeter nur die eigenen Geometrien,
 * keine Objekte mit Verweisen auf den ganzen Ort.
 */
export function release(obj, spaeter) {
  obj.traverse((o) => {
    if (o.geometry && o.geometry.userData.merged) {
      if (spaeter) spaeter.add(o.geometry);
      else o.geometry.dispose();
    }
    // Fangruppe, Riesenrad: die Puffer der Instanzen (Lage, Farbe) gibt three.js nur beim dispose frei; die
    // Geometrie selbst teilen sie mit allen anderen
    if (o.isInstancedMesh) o.dispose();
    // ein Wahrzeichen weniger in der Welt (kit.build): beim letzten verlässt es den Cache des Baukastens
    if (o.userData.unref) {
      const unref = o.userData.unref;
      o.userData.unref = null;
      unref();
    }
    const m = o.material;
    if (!m || !m.userData || !m.userData.textMats || o.userData.textFreed) return;
    o.userData.textFreed = true;
    if (--m.userData.users > 0) return;
    if (m.userData.textMats.get(m.userData.textKey) === m) m.userData.textMats.delete(m.userData.textKey);
    m.map.dispose();
    // Das Programm der Texttafeln (lambert + Bild + Kurve) nutzt sonst keiner: Ginge das letzte Material, warfe
    // three.js es weg und übersetzte es im nächsten Ort mitten in der Fahrt neu. Eins je Seite bleibt deshalb,
    // mit einem leeren Bild statt der Leinwand (dasselbe Programm, kein Speicher).
    const keep = m.userData.textKeep;
    if (keep && !keep.has(m.side)) {
      m.map = KEEP_MAP;
      keep.set(m.side, m);
      return;
    }
    m.dispose();
  });
}
const KEEP_MAP = new THREE.Texture();

/**
 * Bausteine, die in fn zum ersten Mal gebaut werden, ziehen nicht aus der Zufallsfolge des Spiels (three.js würfelt die
 * Kennungen der Geometrien). Für Bausteine, die früher als gewohnt gebaut werden (Stadttiefe B9b, die Fernfassungen
 * beim Planen in Raten, city.js planTown) oder die es ohne die Stadttiefe nicht gäbe: Die Würfe holt der erste
 * gewöhnliche Abruf dieser Fassung nach, die Folge läuft also an derselben Stelle weiter wie vorher (Verkehr, Chat und
 * Bilder der Rundfahrt bleiben vergleichbar).
 */
let STUMM = 0;
let STUNDUNG = 0;
export function stumm(fn, nurStunden = false) {
  // nurStunden: neu Gebautes zieht wie gewohnt, nur offene Würfe stumm gebauter Fassungen bleiben offen (Abrufe, die es
  // ohne Schalter nicht gäbe, zum Beispiel die Angaben der hinteren Reihen im restlichen Plan des Orts)
  if (nurStunden) STUNDUNG++;
  else STUMM++;
  try {
    return fn();
  } finally {
    if (nurStunden) STUNDUNG--;
    else STUMM--;
  }
}

/** Zählt die geplanten Orte (city.js planOrt): Danach weiß ein Baukasten, was lange keiner mehr gebraucht hat (raeumen). */
let ortszeit = 0;
export const naechsterOrt = () => ++ortszeit;
/** Die Formen eines Bausteins (geo) von der Grafikkarte nehmen, falls eine dort liegt. */
function freigeben(g) {
  for (const form of [g, g.winter]) if (form) for (const x of Object.values(form)) if (x?.isBufferGeometry) x.dispose();
}

/**
 * Baukasten aus einer Tabelle von Bausteinen. defs[name] = { kind, tints, weight, far, fade, low, fuss, zu (siehe Bau;
 * Schilder, kind 'sign', ohne Fuß; Brunnen, kind 'fountain', immer zu), make(b, lod) → info, build(kit, opts) → Group (nur
 * für Einzelstücke mit Text oder beweglichen Teilen), statt: Es ist eine Spielart dieses Bausteins und zieht aus der
 * Zufallsfolge des Spiels genau das, was er an seiner Stelle zöge }.
 */
export function makeKit(F, defs) {
  const core = cityCore(F);
  const cache = new Map();
  const zuletzt = new Map(); // Fassung → Zählerstand der Orte (naechsterOrt), als sie zuletzt gebraucht wurde
  const angaben = new Map(); // weggeräumter Baustein → seine Angaben (info): Nach Maßen fragen baut ihn nicht wieder
  const schuld = new Map(); // stumm gebaute Fassung → Zahl der Würfe, die ihr Bau aus der Zufallsfolge gezogen hätte
  const halb = new Map(); // Fassung → { b, info }, in Teilen gebaut und noch nicht abgeholt (vorbauen)
  /** Einen Baustein bauen; ist make ein Generator (kit/berge.js), in Teilen. merken: Auch das Zeichnen geschieht in Teilen (Bau.zeichne). */
  function* bauen(def, lod, winter = false, merken = false) {
    // (Schilder ohne Kontakt-AO: sie bleiben, wie sie sind)
    const b = new Bau({ lod, fade: def.fade ?? 2.4, low: def.low ?? 0.8, fuss: def.fuss ?? (def.kind === 'sign' ? 0 : undefined), zu: (def.zu ?? def.kind === 'fountain') && !lod, hoch: def.hoch, merken });
    b.winter = winter;
    const erst = def.make(b, lod) || {};
    const info = typeof erst.next === 'function' ? yield* erst : erst;
    if (merken) {
      yield;
      yield* b.zeichne();
    }
    return { b, info };
  }
  const wuerfe = new Map(); // Fassung → die Zahlen, die ihr Bau gewürfelt hat
  // Vorbereitete und sofort gebaute Teile durchlaufen denselben Abschluss, auch im Winter.
  const abholen = (key, def, lod, winter = false) => {
    const form = halb.get(key) ?? amStueck(bauen(def, lod, winter));
    halb.delete(key);
    return form;
  };
  /**
   * bau ausführen und merken, was er würfelt. Beim zweiten Mal (raeumen) bekommt er dieselben Zahlen wieder: Der Baustein
   * steht genauso da wie beim ersten Mal, und die Zufallsfolge des Spiels merkt nichts davon.
   */
  const wuerfle = (key, bau) => {
    const w = Math.random;
    const alt = wuerfe.get(key);
    const neu = [];
    let i = 0;
    Math.random = keinWuerfel(() => {
      const x = alt && i < alt.length ? alt[i++] : w();
      if (!alt) neu.push(x);
      return x;
    });
    try {
      const form = bau();
      if (!alt) wuerfe.set(key, Float64Array.from(neu));
      return form;
    } finally {
      Math.random = w;
    }
  };
  /** Die gestundeten Würfe einer stumm gebauten Fassung nachziehen (stumm). */
  const zahle = (key) => {
    if (STUMM || STUNDUNG || !schuld.has(key)) return;
    for (let i = schuld.get(key); i > 0; i--) Math.random();
    schuld.delete(key);
  };
  const refs = new Map(); // Wahrzeichen → Zahl der gebauten, noch nicht freigegebenen Stücke (build / release)
  const kit = {
    core,
    matte: core.matte,
    glossy: core.glossy,
    water: core.water,
    glow: core.glow,
    /**
     * Instanz-Geometrien { tint, fixed, gloss, water, light, info } (jede darf null sein); far = true liefert die sparsame
     * Fernfassung, wenn es eine gibt. tint und fixed zeichnet kit.matte, gloss kit.glossy, water kit.water, light kit.glow.
     */
    geo(name, far = false, winter = false) {
      const def = defs[name];
      if (!def) throw new Error('Baustein fehlt: ' + name);
      if (!def.make) return null;
      const lod = far && def.far ? 1 : 0;
      const key = name + '|' + lod;
      if (def.statt) kit.geo(def.statt, far);
      let g = cache.get(key);
      if (!g) {
        const bau = () => {
          const { b, info } = abholen(key, def, lod);
          const form = b.done({ name, kind: def.kind, tints: def.tints ?? [0xffffff], weight: def.weight ?? 1, far: !!def.far, ...info });
          if (b.bepflanzt) form.bepflanzt = true;
          return form;
        };
        const erstmals = !wuerfe.has(key);
        g = STUMM || def.statt || !erstmals ? ohneWurf(() => wuerfle(key, bau)) : wuerfle(key, bau);
        // (stumm: ohne Wurf gebaut; wie viele Zahlen der Bau gezogen hätte, zieht der erste gewöhnliche Abruf nach)
        if (STUMM && erstmals && !def.statt && wuerfe.get(key).length) schuld.set(key, wuerfe.get(key).length);
        cache.set(key, g);
      }
      zahle(key);
      zuletzt.set(key, ortszeit);
      // Nur bei betroffenen Bausteinen eine zweite Form. Normaler Bau und Würfe bleiben auch im
      // Winter gleich. So kann dieselbe Fahrt erst durch einen kalten, dann einen warmen Ort führen.
      if (winter && g.bepflanzt) {
        const k = key + '|winter';
        g.winter ??= ohneWurf(() => wuerfle(k, () => abholen(k, def, lod, true).b.done(g.info)));
        return g.winter;
      }
      return g;
    },
    info(name) {
      const def = defs[name];
      if (!def) throw new Error('Baustein fehlt: ' + name);
      if (!def.make) return { name, kind: def.kind, ...def.info };
      // bekannte Maße (Wahrzeichen, landmark-dims.js): dieselben Angaben wie nach dem Bau, ohne zu bauen
      if (def.dims) return { name, kind: def.kind, tints: def.tints ?? [0xffffff], weight: def.weight ?? 1, far: !!def.far, ...def.dims };
      if (angaben.has(name) && !cache.has(name + '|0')) {
        if (def.statt) zahle(def.statt + '|0');
        zahle(name + '|0');
        return angaben.get(name);
      }
      return kit.geo(name).info;
    },
    /**
     * geo vorbereiten, in Teilen: Ein großer Berg kostet beim ersten Mal 40 ms, ein Bild hat 16. Zwischen den Teilen darf
     * das Bild weiterlaufen (xxl/raten.js), geo holt den fertigen Baustein dann ab. Ein make in Teilen würfelt nicht.
     */
    *vorbauen(name, far = false, winter = false) {
      const def = defs[name];
      const lod = far && def.far ? 1 : 0;
      const key = name + '|' + lod;
      const gruen = cache.get(key);
      if (!def.make || (winter ? !gruen?.bepflanzt || gruen.winter : gruen)) return;
      const k = winter ? key + '|winter' : key;
      if (halb.has(k)) return;
      const form = yield* bauen(def, lod, winter, true);
      // Während einer Pause kann der zweite Ort dieselbe Form schon abgeholt haben.
      if (cache.get(key) === gruen && !gruen?.winter && !halb.has(k)) halb.set(k, form);
    },
    /** Ist die Fassung schon gebaut (im Cache)? */
    built(name, far = false) {
      const def = defs[name];
      return cache.has(name + '|' + (far && def && def.far ? 1 : 0));
    },
    /** Namen aller Bausteine einer Art (ohne Angabe: alle). */
    list(kind) {
      return Object.keys(defs).filter((n) => !kind || defs[n].kind === kind);
    },
    /** Einzelstück als Group (ein Mesh je Material, Texttafeln extra); opts.tint färbt die tint-Flächen, opts.far wählt die Fernfassung. */
    build(name, opts = {}) {
      const def = defs[name];
      if (!def) throw new Error('Baustein fehlt: ' + name);
      let group;
      if (def.build) group = def.build(kit, opts);
      else {
        const g = kit.geo(name, !!opts.far, opts.winter);
        group = compose(core, [{ g, tint: opts.tint, roof: opts.roof }]);
        group.userData.info = g.info;
        for (const m of kit.extras(name, opts)) group.add(m);
      }
      group.name = name;
      group.userData.info = { name, kind: def.kind, ...group.userData.info };
      if (def.kind === 'landmark') {
        refs.set(name, (refs.get(name) || 0) + 1);
        group.userData.unref = () => kit.unref(name);
      }
      return group;
    },
    /**
     * Ein Stück des Wahrzeichens name freigegeben (release): Steht keins mehr in der Welt, gehen seine Fassungen
     * (nah, fern, drehende Teile) aus dem Cache. Ein Wahrzeichen gehört einem Ort, die nächste Gegend braucht es nicht
     * (Frankfurt allein hält rund 2 MB); kommt man wieder hin, entsteht es neu und zieht seine Würfe dabei selbst (schuld).
     */
    unref(name) {
      const n = (refs.get(name) || 0) - 1;
      if (n > 0) {
        refs.set(name, n);
        return;
      }
      refs.delete(name);
      for (const m of [cache, halb, zuletzt, wuerfe, schuld]) for (const key of [...m.keys()]) if (key.startsWith(name + '|') || key.startsWith(name + ':spin')) m.delete(key);
    },
    /**
     * Bausteine wegräumen, die zuletzt vor dem Ort Nummer vor gebraucht wurden (naechsterOrt), und ihre Namen nennen. Bis zum
     * 29.12.2026 blieb jeder für immer: nach 30 Orten 380 MB. Was in der Welt steht, ist verschmolzen und braucht sie nicht
     * mehr; ein Ort, der noch weiterbaut, hat eine höhere Nummer (city.js). Braucht ein späterer Ort einen davon, entsteht er
     * neu, in Teilen und mit denselben Würfen (wuerfle), also genau wie beim ersten Mal.
     */
    raeumen(vor) {
      const weg = [];
      for (const [key, g] of cache) {
        if (zuletzt.get(key) >= vor) continue;
        const name = key.slice(0, key.lastIndexOf('|'));
        if (refs.has(name.split(':spin')[0])) continue; // (Wahrzeichen, Ortsbrunnen: Die gehen mit unref)
        if (key.endsWith('|0')) {
          angaben.set(name, g.info);
          weg.push(name);
        }
        for (const m of [cache, zuletzt]) m.delete(key);
        freigeben(g);
      }
      return weg;
    },
    /** Ein Stück eines Bausteins mehr in der Welt, das unref wieder freigibt (Ortsbrunnen: je Ort ein eigener). */
    hold(name) {
      refs.set(name, (refs.get(name) || 0) + 1);
    },
    /** Zusätzliche Meshes eines Bausteins (Tafeln mit freiem Text), in dessen eigenen Koordinaten. */
    extras(name, opts = {}) {
      const def = defs[name];
      return def && def.extras ? def.extras(kit, opts) : [];
    },
  };
  return kit;
}
