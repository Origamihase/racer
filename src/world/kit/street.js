// Stadt-Baukasten, Teil Straße: Laternen, Ampeln, Haltestellen, Bänke, Kübel, Bäume, Marktstände, Weihnachtsmarkt,
// Rummel, Ladesäulen, Bahnübergang, Baustelle, Wertstoffinsel, Blitzer, Ortstafeln, Wegweiser, Banner, Wimpel, Ziel-Tor
// und geparkte Wagen. Ursprung jedes Teils: Mitte seines Fußes auf dem Boden, die Schauseite blickt nach +z
// (zur Fahrbahn). Teile mit freiem Text (Ortstafel, Wegweiser, Banner, Ziel) baut kit.build(name, { text … }) mit
// einer Texttafel je Text (Leinwand einmal gemalt, im Cache); alles andere ist Instanz-Geometrie.
import * as THREE from 'three';
import { PAL, CITY, mix, makeKit, textMaterial, textPanel, fitFont, FONT, compose, Bau, atlasUV } from './citycore.js';
import { wort } from '../../aufschriften/sprachen.js';
import { bench, tub, ballTree, polster, aufKrone, spruce, lantern, flowerBed, bike, baumStamm, astZiele, kahlerBaum } from './parts.js';
import { strauss, rasen } from './blumen.js';
import { schirmstaender } from './schirmstaender.js';
import { hundeplatz } from './hundeplatz.js';
import { messedrache } from './messedrache.js';
import { ortsstuecke } from './ortsstuecke.js';
import { ortsstuecke2 } from './ortsstuecke-2.js';
import { ortsstuecke3 } from './ortsstuecke-3.js';
import { ortsstuecke4 } from './ortsstuecke-4.js';
import { ortsstueckeNorden } from './ortsstuecke-norden.js';
import { ortsstueckeUebersee } from './ortsstuecke-uebersee.js';
import { ortsstueckeSueden } from './ortsstuecke-sueden.js';
import { ortsstueckeNordwest } from './ortsstuecke-nordwest.js';
import { ortsstueckeSuedwest } from './ortsstuecke-suedwest.js';
import { ortsstueckeKleinorte } from './ortsstuecke-kleinorte.js';
import { ortsstueckeKleinorte2 } from './ortsstuecke-kleinorte2.js';
import { ortsstueckeKleinorte3 } from './ortsstuecke-kleinorte3.js';
import { ortsstueckeKleinorte4 } from './ortsstuecke-kleinorte4.js';
import { ortsstueckeKleinorte5 } from './ortsstuecke-kleinorte5.js';
import { ortsstueckeKleinorte6 } from './ortsstuecke-kleinorte6.js';
import { ortsstueckeWechsel1 } from './ortsstuecke-wechsel1.js';
import { ortsstueckeWechsel2 } from './ortsstuecke-wechsel2.js';
import { ortsstueckeWechsel3 } from './ortsstuecke-wechsel3.js';
import { fein, ring as reif, schlaufe } from './feinbau.js';
import { platzkatze } from './platzkatze.js';
import { PAVES } from './steckbrief.js';
import { RAND } from './platzrand.js';
import { schwebeFuss } from './schwebebahn.js';
import { frei } from './stil.js';
import { weihnachtsschmuck } from './weihnachtsschmuck.js';
import { weihnachtsmarkt } from './weihnachtsmarkt.js';
import { CAR_TYPES, COLORS } from '../../models/vehicles.js';
import { ohneWurf } from '../../util.js';
import { heute } from '../../game/festzeit.js';
import { NADEL, RINDE, STOFFDACH } from '../../curve.js';
import { schriftFeld } from '../../schrift.js';

const TAU = Math.PI * 2;
const IRON = PAL.darkMetal;
const POLE = mix(PAL.steel, 0xffffff, 0.15);
const GREEN_IRON = 0x2f5f4a;
// Lichter und ausgeschaltete Ampellichter behalten ihre Farbe (Stilfilter, stil.js: Lesbarkeit beim Fahren geht vor)
const LIT = frei({ red: 0xff4a3a, amber: 0xffb21a, green: 0x5cff8a, warm: 0xffe7a0 });
const DARK = frei({ red: 0x5a2420, amber: 0x5e4416, green: 0x23503a });
// Scheiben der alten Laterne: auch ein Licht
const LATERNE = frei(0xffe2a0);

// --- kleine Helfer ------------------------------------------------------------------------------------------------
/** Pfosten mit Fußring und runder Kappe. */
function post(b, x, z, h, r, col = POLE, o = {}) {
  const { F } = b;
  const seg = b.lod > 0 ? 6 : o.seg ?? 10;
  F.lathe(x, 0, z, [[r * 1.6, 0], [r * 1.6, 0.06], [r * 1.15, 0.12], [r, 0.2], [r, h]], col, { seg, top: false, ks: [0.75, 0.85, 0.9, 0.92, 1.04] });
  F.ball(x, h, z, r * 1.05, col, { ws: seg, hs: 3, lat: [0, Math.PI / 2] });
}
/** Gestreifte Röhre (Schranke, Bake): von p0 nach p1, Streifen der Länge seg in den Farben cols. */
function stripes(b, p0, p1, r, cols, len = 0.5) {
  const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
  const n = Math.max(1, Math.round(d / len));
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const e = (i + 1) / n;
    b.F.rod([p0[0] + (p1[0] - p0[0]) * a, p0[1] + (p1[1] - p0[1]) * a, p0[2] + (p1[2] - p0[2]) * a], [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e, p0[2] + (p1[2] - p0[2]) * e], r, cols[i % cols.length], { seg: b.lod > 0 ? 5 : 8, caps: i === 0 || i === n - 1 });
  }
}
// --- Textschilder ------------------------------------------------------------------------------------------------
/** Teilt einen langen Namen an der Lücke, die der Mitte am nächsten liegt, in zwei Zeilen. */
function split2(t) {
  const sp = [...t.matchAll(/[ -]/g)].map((m) => m.index);
  if (!sp.length) return [t];
  let best = sp[0];
  for (const i of sp) if (Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2)) best = i;
  return [t.slice(0, best + (t[best] === '-' ? 1 : 0)).trim(), t.slice(best + 1).trim()];
}
/** Schreibt text zentriert in die Box (cx, cy, w, h): eine Zeile, wenn sie groß genug bleibt, sonst zwei. */
function fitText(ctx, text, cx, cy, w, h, color, weight = 'bold') {
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const one = fitFont(ctx, text, Math.round(h * 0.8), w, weight);
  if (one >= h * 0.5 || !/[ -]/.test(text)) {
    ctx.font = `${weight} ${one}px ${FONT}`;
    ctx.fillText(text, cx, cy + one * 0.05);
    return;
  }
  const L = split2(text);
  const s = Math.min(fitFont(ctx, L[0], Math.round(h * 0.42), w, weight), fitFont(ctx, L[1], Math.round(h * 0.42), w, weight));
  ctx.font = `${weight} ${s}px ${FONT}`;
  ctx.fillText(L[0], cx, cy - s * 0.55);
  ctx.fillText(L[1], cx, cy + s * 0.6);
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
/** Pfeil (Wegweiser) in der Box, Spitze nach dir ('left', 'right', 'up'). */
function arrow(ctx, cx, cy, s, dir, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(dir === 'left' ? Math.PI : dir === 'up' ? -Math.PI / 2 : 0);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, -s * 0.12);
  ctx.lineTo(s * 0.05, -s * 0.12);
  ctx.lineTo(s * 0.05, -s * 0.34);
  ctx.lineTo(s * 0.48, 0);
  ctx.lineTo(s * 0.05, s * 0.34);
  ctx.lineTo(s * 0.05, s * 0.12);
  ctx.lineTo(-s * 0.45, s * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Ortstafel (Zeichen 310) und Ortsende (Zeichen 311): gelb, schwarzer Rand, schwarze Schrift; Ende mit rotem Balken. */
function drawTownSign(ctx, W, H, { name, sub, next, exit }) {
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#2d2d2b';
  ctx.lineWidth = H * 0.035;
  roundRect(ctx, H * 0.05, H * 0.05, W - H * 0.1, H * 0.9, H * 0.06);
  ctx.stroke();
  const pad = H * 0.13;
  let top = pad;
  if (exit && next) {
    // oben der nächste Ort, darunter ein feiner Strich
    fitText(ctx, next, W / 2, H * 0.21, W - 2 * pad, H * 0.2, '#2d2d2b');
    ctx.fillStyle = '#2d2d2b';
    ctx.fillRect(pad, H * 0.35, W - 2 * pad, H * 0.012);
    top = H * 0.38;
  }
  const bottom = sub ? H * 0.74 : H - pad;
  fitText(ctx, name, W / 2, (top + bottom) / 2, W - 2 * pad, bottom - top, '#2d2d2b');
  if (sub) fitText(ctx, sub, W / 2, H * 0.82, W - 2 * pad, H * 0.12, '#2d2d2b', 'normal');
  if (exit) {
    ctx.strokeStyle = '#d23a2c';
    ctx.lineWidth = H * 0.085;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(pad * 0.8, H - pad * 0.7);
    ctx.lineTo(W - pad * 0.8, top + pad * 0.1);
    ctx.stroke();
  }
}

/** Messingtafel am Sockel einer entführten Figur: eingravierte dunkle Schrift. */
function drawPlaque(ctx, W, H, { name }) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#e9c873');
  g.addColorStop(1, '#b88a3a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#7a5a24';
  ctx.lineWidth = H * 0.06;
  ctx.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84);
  fitText(ctx, name, W / 2, H / 2, W - H * 0.45, H * 0.6, '#3b2a10');
}

/** Wegweiser: blau (Autobahn) oder gelb (Landstraße); Zeilen mit Zielen, Pfeil links oder rechts. */
function drawDirSign(ctx, W, H, { lines, dir, blue }) {
  const bg = blue ? '#1f5fae' : '#ffd23f';
  const fg = blue ? '#fdfbf5' : '#2d2d2b';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = fg;
  ctx.lineWidth = H * 0.03;
  roundRect(ctx, H * 0.05, H * 0.05, W - H * 0.1, H * 0.9, H * 0.07);
  ctx.stroke();
  const aw = dir === 'up' ? 0 : H * 0.62;
  const ax = dir === 'left' ? H * 0.1 + aw / 2 : W - H * 0.1 - aw / 2;
  if (aw) arrow(ctx, ax, H / 2, aw, dir, fg);
  const x0 = dir === 'left' ? H * 0.1 + aw : H * 0.14;
  const x1 = dir === 'left' ? W - H * 0.14 : W - H * 0.1 - aw;
  const n = lines.length;
  const lh = (H * 0.78) / n;
  lines.forEach((t, i) => {
    const cy = H * 0.11 + lh * (i + 0.5);
    fitText(ctx, t, (x0 + x1) / 2, cy, x1 - x0, lh * 0.95, fg);
    // Linksverkehr: nur die Zeilen drehen sich zurück, der Pfeil zeigt im Bild wie die gespiegelte Straße (schrift.js)
    schriftFeld(ctx, x0, cy - lh / 2, x1 - x0, lh);
  });
}

/** Stoffbanner: helles Tuch, Rand in Farbe, Schrift in Dunkel, Herzen an den Enden. */
function drawBanner(ctx, W, H, { text, col = '#e5483a' }) {
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, W, H * 0.1);
  ctx.fillRect(0, H * 0.9, W, H * 0.1);
  for (const x of [H * 0.55, W - H * 0.55]) {
    ctx.beginPath();
    const s = H * 0.5;
    ctx.moveTo(x, H * 0.5 + s * 0.36);
    ctx.bezierCurveTo(x - s * 0.6, H * 0.5 - s * 0.05, x - s * 0.3, H * 0.5 - s * 0.5, x, H * 0.5 - s * 0.18);
    ctx.bezierCurveTo(x + s * 0.3, H * 0.5 - s * 0.5, x + s * 0.6, H * 0.5 - s * 0.05, x, H * 0.5 + s * 0.36);
    ctx.fill();
  }
  fitText(ctx, text, W / 2, H / 2, W - H * 2.2, H * 0.72, '#3a3f47');
}

/** Ziel-Tor: oben „ZIEL“, darunter der Name des Ziels. */
function drawGoal(ctx, W, H, { name }) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffe07a');
  g.addColorStop(1, '#ffc23a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Zielflagge als Karomuster an den Enden
  const q = H / 4;
  for (const x0 of [0, W - 2 * q]) {
    for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) {
      ctx.fillStyle = (i + k) % 2 ? '#3a3f47' : '#fdfbf5';
      ctx.fillRect(x0 + i * q, k * q, q, q);
    }
  }
  if (!name) {
    fitText(ctx, 'ZIEL', W / 2, H * 0.53, W - 5 * q, H * 0.86, '#d23a2c');
    return;
  }
  fitText(ctx, 'ZIEL', W / 2, H * 0.32, W - 5 * q, H * 0.56, '#d23a2c');
  fitText(ctx, name, W / 2, H * 0.76, W - 5 * q, H * 0.34, '#3a3f47');
}

/** Tafel mit Leinwand-Text als Mesh in einer Gruppe: Mitte (x, y, z), Drehung ry, Größe w × h. */
function panel(kit, g, key, w, h, px, draw, x, y, z, ry = 0) {
  const m = textPanel(kit.core, key, w, h, px, draw);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  g.add(m);
  return m;
}
const shapeGeos = new Map();
/** Pfeilförmiger Wegweiser (gelb): Tafel w × h, Spitze nach rechts (dir 1) oder links (−1); UV über die Hülle. */
function arrowPanel(kit, g, key, w, h, dir, draw, x, y, z) {
  const gk = w + 'x' + h + ':' + dir;
  let geo = shapeGeos.get(gk);
  if (!geo) {
    const tip = h * 0.42;
    const pts = [[-w / 2, -h / 2], [w / 2 - tip, -h / 2], [w / 2, 0], [w / 2 - tip, h / 2], [-w / 2, h / 2]].map(([px, py]) => new THREE.Vector2(px * dir, py));
    if (dir < 0) pts.reverse();
    geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    shapeGeos.set(gk, geo);
  }
  const m = new THREE.Mesh(geo, textMaterial(kit.core, key, 512, Math.round((512 * h) / w), draw));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  g.add(m);
  return m;
}

// --- Tabelle der Teile -------------------------------------------------------------------------------------------
const defs = {};
// o.shift: die Teile sind mit der Vorderseite (Theke, Schild) bei z = 0 gebaut; um o.shift nach +z verschoben liegt die
// Mitte der Grundfläche im Ursprung, wie bei allen Requisiten
const prop = (name, kind, make, o = {}) => {
  const m = o.shift ? (b, lod) => {
    let info;
    b.at(0, 0, o.shift, 0, () => {
      info = make(b, lod);
    });
    return info;
  } : make;
  defs[name] = { kind, far: o.far ?? true, fade: o.fade ?? 1.2, low: o.low ?? 0.82, tints: o.tints, make: m };
};

// --- Boden: Gehweg- und Platzkacheln (8 m), lückenlos aneinanderzulegen ------------------------------------------
// Oberkante 0,12 m über der Fahrbahn. Fugen als zwei sanft verschiedene Steintöne, damit es nach Pflaster aussieht,
// ohne eine Textur zu strecken.
const KERB = mix(PAL.stone, 0xffffff, 0.3);
const SLAB = [0xdcd5c9, 0xd0c8bb];
const COBBLE = [PAL.cobble, mix(PAL.cobble, 0x8f7f72, 0.3)];
const PLAZA = [mix(CITY.sand, 0xffffff, 0.25), mix(CITY.sand, PAL.stone, 0.55)];
const GROUND_Y = 0.12;
const STRIP = 2.2;
/** Farben des Gehwegs für den Straßenbau, der Bordstein und Gehweg der Orte selbst zieht (xxl/roadkit.js). */
export const PAVEMENT = { kerb: KERB, slab: SLAB, cobble: COBBLE };

/** Waagerechtes Rechteck x0..x1 × z0..z1 in Höhe y, schaut nach oben (ohne Bodenabdunklung). */
function flat(B, x0, z0, x1, z1, y, col) {
  B.poly([[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], col, { flat: true });
}

/**
 * Gehweg: L m lang (x −L/2 … L/2), Vorderkante = Bordsteinkante bei z = 0, reicht 5 m nach hinten bis zur Häuserflucht.
 * Bordstein mit runder Kante, 2,2 m Pflasterstreifen (Bäume, Laternen, Parkplätze), 2,8 m Plattenweg. 'pavement' ist
 * 8 m lang, 'pavement4' (4 m) schließt den Gehweg genau am Ortsende ab.
 */
function pavement(L) {
  return {
    kind: 'ground', far: true, fade: 0.2, low: 1,
    make(b) {
      const { F } = b;
      const near = b.lod === 0;
      const y = GROUND_Y;
      const h = L / 2;
      // Bordstein: Profil quer zur Straße, entlang x ausgezogen
      b.xf([0, 0, 0], [0, Math.PI / 2, 0], 1, () => F.extrude([[0, -0.06], [0, y - 0.035], [0.035, y], [0.26, y], [0.26, -0.06]], -h, h, KERB, { crease: 0.5 }));
      const rows = (near ? 2 : 0.5) * L;
      for (let i = 0; i < rows; i++) flat(F, -h + (L * i) / rows, -STRIP, -h + (L * (i + 1)) / rows, -0.26, y, COBBLE[i % 2]);
      const slabs = (near ? 1 : 0.25) * L;
      for (let i = 0; i < slabs; i++) {
        for (let j = 0; j < (near ? 3 : 1); j++) {
          const z0 = -STRIP - (2.8 * j) / (near ? 3 : 1);
          flat(F, -h + i * (L / slabs), z0 - 2.8 / (near ? 3 : 1), -h + (i + 1) * (L / slabs), z0, y, SLAB[(i + j) % 2]);
        }
      }
      // Rückseite (unter der Hauswand; von hinten sichtbar in Lücken zwischen Häusern)
      b.at(0, 0, -5, Math.PI, () => F.rect(0, -0.06, 0, L, y + 0.06, mix(PAL.stone, CITY.ink, 0.15), { flat: true }));
      return { w: L, d: 5, h: y };
    },
  };
}
defs.pavement = pavement(8);
defs.pavement4 = pavement(4);

/**
 * Platzpflaster 8 × 8 m (Ursprung in der Mitte): helle Platten im Wechsel, ein Band aus Kleinpflaster am Rand. centre sagt
 * dem Ortsplan, dass die Kachel um ihren Ursprung liegt (layout.js footprint). Ohne das rechnete er mit einem Grundriss,
 * der 4 m daneben lag: Rasen und Höfe überlappten sich, und am anderen Ende blieb eine Lücke (Code-Audit 11 R64-A17).
 */
defs.plaza = {
  kind: 'ground', far: true, fade: 0.2, low: 1,
  make(b) {
    const { F } = b;
    const near = b.lod === 0;
    const n = near ? 4 : 1;
    const q = 8 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) flat(F, -4 + i * q, -4 + j * q, -4 + (i + 1) * q, -4 + (j + 1) * q, GROUND_Y, PLAZA[(i + j) % 2]);
    return { w: 8, d: 8, h: GROUND_Y, r: 4, centre: true };
  },
};

// dasselbe Pflaster in den Tönen der Steckbriefe (steckbrief.js PAVES): 'plaza:kopf', 'plaza:klinker' … Das Pflaster
// am Brunnenplatz bleibt, wie es ist (Stilfilter, stil.js; Entscheidung D4 vom 09.12.2026); PLAZA oben ist aus
// Palettenwerten gemischt und kommt deshalb ohnehin unverändert durch.
for (const [key, P] of Object.entries(PAVES)) {
  if (key === 'platten') continue;
  const cols = frei([mix(P.slab[0], 0xffffff, 0.08), P.slab[1]]);
  defs['plaza:' + key] = {
    kind: 'ground', far: true, fade: 0.2, low: 1,
    make(b) {
      const near = b.lod === 0;
      const n = near ? 4 : 1;
      const q = 8 / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) flat(b.F, -4 + i * q, -4 + j * q, -4 + (i + 1) * q, -4 + (j + 1) * q, GROUND_Y, cols[(i + j) % 2]);
      return { w: 8, d: 8, h: GROUND_Y, r: 4, centre: true };
    },
  };
}

/**
 * Rasenstück 8 × 8 m (Ursprung in der Mitte) für Grünstreifen, Höfe und kleine Parks (blumen.js rasen). lawn:1 … lawn:3
 * blühen, jedes an anderen Stellen; lawn:r … lawn:r3 liegen mit der Seite −x am Gehweg.
 */
// (im Sommer so hell wie die Wiese daneben, ground.js: Sonst liegt das Stück mit einer Kante darin wie ein Teppich)
const LAWN = mix(PAL.grass[1], PAL.grass[2], 0.22);
for (const kante of [false, true]) for (const bluete of [0, 1, 2, 3]) {
  const name = 'lawn' + (kante || bluete ? ':' : '') + (kante ? 'r' : '') + (bluete || '');
  defs[name] = {
    kind: 'ground', far: true, fade: 0.2, low: 1, statt: name === 'lawn' ? null : 'lawn',
    make(b) {
      rasen(b, GROUND_Y, LAWN, { bluete, kante });
      return { w: 8, d: 8, h: GROUND_Y, r: 4, centre: true };
    },
  };
}

/**
 * Stadttiefe (B9b, layout.js planTiefe): Gasse eines Querstraßen-Stummels, 8 m lang (längs z, von der Straße weg) und
 * 12 m breit (die Einmündung in der Häuserzeile, QUER.stummel): 7 m Fahrbahn, links und rechts 2,5 m Gehweg. Ursprung in
 * der Mitte.
 */
defs.gasse = {
  kind: 'ground', far: true, fade: 0.2, low: 1,
  make(b) {
    flat(b.F, -3.5, -4, 3.5, 4, 0.03, PAL.asphaltTown);
    // (mit Bordstein: Ohne ihn stand zwischen Asphalt und Gehweg eine Handbreit Wiese, nachts eine leuchtend grüne Linie)
    for (const s of [-1, 1]) {
      flat(b.F, s > 0 ? 3.7 : -6, -4, s > 0 ? 6 : -3.7, 4, GROUND_Y, SLAB[s > 0 ? 0 : 1]);
      b.F.quad([s * 3.7, GROUND_Y, -4 * s], [s * 3.5, GROUND_Y, -4 * s], [s * 3.5, GROUND_Y, 4 * s], [s * 3.7, GROUND_Y, 4 * s], KERB, { flat: true });
      b.F.quad([s * 3.5, GROUND_Y, -4 * s], [s * 3.5, -0.03, -4 * s], [s * 3.5, -0.03, 4 * s], [s * 3.5, GROUND_Y, 4 * s], KERB, { flat: true, k: 0.86 });
    }
    return { w: 12, d: 8, h: GROUND_Y, r: 6, centre: true };
  },
};

// Kiesweg hinter dem Ladepark. Eine Öffnung im Zaun führt in die Gärten.
// Wie bei den Häusern ist die Vorderseite dem Wagen zugewandt.
prop('gartenPfad', 'ground', (b) => {
  const { F } = b;
  F.box(0, 0, 0, 20, 0.06, 3, mix(PAL.stone, CITY.sand, 0.6), { skip: 'b' });
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) F.box(s * (2 + 1.95 * i), 0.06, -1.3, 0.18, 1.1, 0.18, CITY.woodDark, { skip: 'b' });
    for (const y of [0.36, 0.84]) F.box(s * 5.9, y, -1.16, 8, 0.18, 0.12, CITY.wood);
  }
  return { w: 20, d: 3, h: 1.16, centre: true };
}, { low: 1, fade: 0.4 });

/** Stadttiefe (B9b): geschnittene Gartenhecke, 8 m lang längs x, 0,8 m tief, 1,2 m hoch, runde Kanten. */
prop('gartenHecke', 'ground', (b) => {
  b.organisch(() => b.F.rbox(0, 0, 0, 8, 1.2, 0.8, 0.25, 0x4f8f42, { seg: 2 }), true);
  return { w: 8, d: 0.8, h: 1.2, centre: true };
}, { low: 1, fade: 0.4 });

// --- Laternen ----------------------------------------------------------------------------------------------------
prop('lampOld', 'lamp', (b) => {
  const { F } = b;
  const near = b.lod === 0;
  // Sockel mit Kehle, schlanker Schaft, Zierring, Laternenkopf
  F.lathe(0, 0, 0, [[0.22, 0], [0.22, 0.08], [0.16, 0.14], [0.13, 0.45], [0.09, 0.62], [0.065, 0.7]], GREEN_IRON, { seg: near ? 12 : 6, ks: [0.75, 0.82, 0.86, 0.9, 0.95, 1] });
  F.cyl(0, 0.7, 0, 0.06, 0.05, 2.75, GREEN_IRON, { seg: near ? 10 : 6, top: false });
  if (near) F.torus(0, 2.2, 0, 0.065, 0.025, GREEN_IRON, { seg: 10, tube: 4 });
  F.lathe(0, 3.4, 0, [[0.05, 0], [0.1, 0.06], [0.07, 0.1]], GREEN_IRON, { seg: 8 });
  lantern(b, 0, 3.48, 0, 1.15);
  return { w: 0.5, d: 0.5, h: 4.3 };
});
// Gaslaterne (Berlin, Düsseldorf, Altstädte): kannelierter dunkler Mast, vierseitige Laterne mit Dachhaube
prop('lampGas', 'lamp', (b) => {
  const { F, G } = b;
  const near = b.lod === 0;
  const iron = 0x33383c;
  F.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.1], [0.14, 0.2], [0.11, 0.7], [0.08, 0.8]], iron, { seg: near ? 10 : 6, ks: [0.75, 0.82, 0.86, 0.9, 1] });
  F.cyl(0, 0.8, 0, 0.065, 0.05, 2.6, iron, { seg: near ? 10 : 6, top: false });
  if (near) for (const y of [1.2, 3.0]) F.torus(0, y, 0, 0.07, 0.025, iron, { seg: 10, tube: 4 });
  // Querstange (Leiterhaken) und Laterne
  F.box(0, 3.15, 0, 0.62, 0.04, 0.04, iron);
  F.frust(0, 3.38, 0, 0.12, 0.12, 0.36, 0.36, 0.09, iron);
  // Boden der Laterne: Von unten sah man sonst in den Kasten aus vier Scheiben hinein (Code-Audit 6)
  F.box(0, 3.46, 0, 0.42, 0.03, 0.42, iron);
  // jede Scheibe nach außen gedreht (G.rect schaut nach +z, von hinten unsichtbar)
  for (const [x, z, ry] of [[0, 0.2, 0], [0, -0.2, Math.PI], [0.2, 0, Math.PI / 2], [-0.2, 0, -Math.PI / 2]]) {
    b.at(x, 0, z, ry, () => G.rect(0, 3.48, 0, 0.36, 0.62, LATERNE, { k: 1.15, licht: true }));
  }
  for (const [x, z] of [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) F.box(x, 3.48, z, 0.035, 0.62, 0.035, iron);
  // (das Dach steht über die Scheiben hinaus: Es war halb so breit, man sah oben in die Laterne hinein)
  F.frust(0, 4.1, 0, 0.5, 0.5, 0.08, 0.08, 0.34, iron);
  F.ball(0, 4.47, 0, 0.05, iron, { ws: 5, hs: 3 });
  return { w: 0.5, d: 0.5, h: 4.55 };
});
// Peitschenleuchte (Ostdeutschland, Nachkriegsstraßen): grauer Betonmast, langer gebogener Arm, flacher Kopf
prop('lampDdr', 'lamp', (b) => {
  const { F, G } = b;
  const near = b.lod === 0;
  const con = 0xa9a69e;
  F.box(0, 0, 0, 0.26, 0.5, 0.26, mix(con, CITY.ink, 0.15), { skip: 'b' });
  F.frust(0, 0.5, 0, 0.11, 0.11, 0.07, 0.07, 6.4, con);
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push([0, 6.9 + Math.sin(a) * 0.8, (1 - Math.cos(a)) * 0.8]);
  }
  pts.push([0, 7.7, 2.0]);
  for (let i = 0; i < pts.length - 1; i++) F.rod(pts[i], pts[i + 1], 0.06, con, { seg: near ? 6 : 4, caps: i === pts.length - 2 });
  F.box(0, 7.46, 2.2, 0.36, 0.18, 0.8, mix(con, CITY.ink, 0.25));
  G.box(0, 7.44, 2.2, 0.3, 0.02, 0.7, LIT.warm, { licht: true, skip: 'k' });
  return { w: 0.5, d: 2.6, h: 7.9, over: 2.5 };
});
// Fahne in den Stadtfarben an einer Laterne (eigener Baustein am Platz der Laterne, Ausleger zum Gehweg hin): die
// obere Hälfte in der Tönung (tint), die untere in der zweiten Farbe (Dachkanal, roof)
defs.lampBanner = {
  kind: 'lamp', far: true, fade: 1.2, low: 0.9, tints: [0xd8332b],
  make(b) {
    const { F, T, R } = b;
    const near = b.lod === 0;
    const z0 = -0.12;
    const L = 0.75;
    // die Ausleger beginnen in der Achse des Masts (5 bis 10 cm dick, je nach Laterne)
    F.box(0, 3.75, (z0 - L) / 2, 0.035, 0.035, L - z0, PAL.darkMetal);
    F.box(0, 2.35, (z0 - L) / 2, 0.03, 0.03, L - z0, PAL.darkMetal);
    if (near) F.ball(0, 3.75, z0 - L, 0.045, PAL.gold, { ws: 5, hs: 3 });
    b.at(0, 0, z0 - L / 2, Math.PI / 2, () => {
      for (const sgn of [1, -1]) {
        b.at(0, 0, sgn * 0.012, sgn > 0 ? 0 : Math.PI, () => {
          T.rect(0, 3.05, 0, L - 0.08, 0.68, 0xffffff, { flat: true });
          R.rect(0, 2.37, 0, L - 0.08, 0.68, 0xffffff, { flat: true });
        });
      }
    });
    return { w: 0.2, d: 1.0, h: 3.8, roofCol: 0xf6f4ee };
  },
};
prop('lampModern', 'lamp', (b) => {
  const { F, G } = b;
  const near = b.lod === 0;
  // Fuß und Mast treffen sich am selben Ring.
  const seg = near ? 8 : 5;
  const radius = 0.075;
  F.lathe(0, 0, 0, [[0.16, 0], [0.16, 0.05], [0.1, 0.12], [radius, 0.4]], POLE, { seg, top: false, ks: [0.75, 0.85, 0.9, 1] });
  // Mast mit weichem Bogen über die Fahrbahn (+z)
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const a = Math.max(0, (t - 0.55) / 0.45) * (Math.PI / 2);
    pts.push([0, 0.4 + Math.min(t, 0.55) / 0.55 * 5.6 + Math.sin(a) * 0.9, (1 - Math.cos(a)) * 0.9 + Math.max(0, (t - 1)) * 0]);
  }
  pts.push([0, 6.9, 1.6]);
  for (let i = 0; i < pts.length - 1; i++) F.rod(pts[i], pts[i + 1], radius - i * 0.003, POLE, { seg, caps: i === pts.length - 2 });
  // flacher, runder Leuchtenkopf mit heller Unterseite
  F.lathe(0, 6.72, 1.75, [[0.05, 0], [0.34, 0.06], [0.36, 0.14], [0.2, 0.24], [0.04, 0.26]], POLE, { seg: near ? 14 : 8, ks: [0.9, 1, 1.04, 1, 1] });
  // (up schaut nach oben: umgedreht, sonst läge die Scheibe von der Straße aus gesehen auf ihrer unsichtbaren Rückseite)
  b.xf([0, 6.715, 1.75], [Math.PI, 0, 0], 1, () => G.disc(0, 0, 0, 0.3, LIT.warm, { licht: true, up: true, seg: near ? 14 : 8, flat: true }));
  return { w: 0.5, d: 2.2, h: 7.0, over: 2.1 };
});

// --- Ampel -------------------------------------------------------------------------------------------------------
function trafficLight(b, state) {
  const { F, G, L } = b;
  const near = b.lod === 0;
  post(b, 0, 0, 3.0, 0.07, PAL.darkMetal);
  // Gehäuse mit Blenden, drei Lichter
  F.rbox(0, 2.05, 0.12, 0.38, 1.05, 0.26, 0.08, mix(PAL.darkMetal, 0x000000, 0.2), { seg: 3, ks: [0.9, 1], prof: [[0, 0], [0, 1.05]] });
  F.box(0, 2.05 - 0.02, 0, 0.12, 0.08, 0.08, PAL.darkMetal);
  const lamps = [['red', 2.88], ['amber', 2.58], ['green', 2.28]];
  for (const [k, y] of lamps) {
    const on = state === k;
    (on ? L : G).disc(0, y, 0.255, 0.105, on ? LIT[k] : DARK[k], { seg: near ? 16 : 8, flat: on });
    if (near) b.xf([0, y + 0.02, 0.25], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.13, 0], [0.13, 0.12], [0.12, 0.12], [0.12, 0]], CITY.ink, { seg: 12, a0: -Math.PI / 2, a1: Math.PI / 2, top: false }));
  }
  // weißer Rand ums Gehäuse (Kontrasttafel)
  G.rect(0, 1.98, 0.247, 0.54, 1.19, PAL.frame, { beide: true }); // (der Rand steht frei über: auch von hinten sichtbar)
  G.rect(0, 2.04, 0.249, 0.38, 1.07, mix(PAL.darkMetal, 0x000000, 0.2));
  return { w: 0.6, d: 0.5, h: 3.1 };
}
prop('trafficLight', 'signal', (b) => trafficLight(b, 'red'));
prop('trafficLightRed', 'signal', (b) => trafficLight(b, 'red'));
prop('trafficLightAmber', 'signal', (b) => trafficLight(b, 'amber'));
prop('trafficLightGreen', 'signal', (b) => trafficLight(b, 'green'));

// --- Countdown-Ampel (Memes: Adam wünscht sich Ampeln mit Countdown; der Chat will Grün für 5 Cent kaufen) ----------
// Fußgängerampel am Bordstein, zur ankommenden Straße gedreht (+z): oben das rote, darunter das grüne Männchen, daneben
// die Anzeige mit den Sekunden bis Grün. Am Mast ein Schild mit QR-Code („Grün kaufen · 5 Cent“) und ein angeklebter
// Zettel der 0190-Tombola („Tolle Gewinne!“). Die Schrift kommt als Zusatz (extras, nur nah).
const AMPEL_CD = { h: 3.0, box: [0.3, 0.62, 0.2], y: 2.2, cd: [0.26, 0.2], qr: { y: 1.5, w: 0.34, h: 0.42 }, flyer: { y: 1.05, w: 0.21, h: 0.3 } };
prop('countdownAmpel', 'signal', (b) => {
  const { F, G, L } = b;
  const near = b.lod === 0;
  const A = AMPEL_CD;
  post(b, 0, 0, A.h, 0.06, PAL.darkMetal);
  const dark = mix(PAL.darkMetal, 0x000000, 0.2);
  const [bw, bh, bd] = A.box;
  F.rbox(0, A.y, 0.12, bw, bh, bd, 0.06, dark, { seg: 3, ks: [0.9, 1], prof: [[0, 0], [0, bh]], bottom: true });
  // rotes Männchen leuchtet, das grüne ist dunkel
  L.disc(0, A.y + bh * 0.72, 0.225, 0.1, LIT.red, { seg: near ? 16 : 8, flat: true });
  G.disc(0, A.y + bh * 0.28, 0.224, 0.1, DARK.green, { seg: near ? 16 : 8 });
  // Countdown-Kasten rechts daneben (die Ziffern als Zusatz)
  F.rbox(bw / 2 + A.cd[0] / 2 - 0.015, A.y + bh * 0.62, 0.12, A.cd[0], A.cd[1], 0.1, 0.03, dark, { seg: 2, bottom: true });
  // Rücken der Schilder am Mast
  // (box steht auf y: Fuß 1 cm unter dem Schild, nicht in seiner Mitte – sonst ragte das Schild unten heraus)
  F.box(0, A.qr.y - 0.01, 0.075, A.qr.w + 0.02, A.qr.h + 0.02, 0.012, PAL.frame);
  // Rückseite des Tombola-Zettels (Papier; der Zettel vorn ist ein Zusatz und nur von vorn zu sehen)
  b.xf([0, A.flyer.y + A.flyer.h / 2, 0.0655], [0, Math.PI, -0.08], 1, () => G.rect(0, -A.flyer.h / 2, 0, A.flyer.w, A.flyer.h, 0xfff6a8));
  return { w: 0.75, d: 0.4, h: A.h + 0.1 };
});
defs.countdownAmpel.extras = (kit) => {
  const A = AMPEL_CD;
  const out = [];
  const [bw, bh] = A.box;
  // Sekunden bis Grün: groß und rot auf Schwarz
  const cd = textPanel(kit.core, 'ampel:cd', A.cd[0] - 0.03, A.cd[1] - 0.03, 128, (c, w, h) => {
    c.fillStyle = '#111';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ff4a3a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `bold ${Math.round(h * 0.86)}px ${FONT}`;
    c.fillText('7', w / 2, h * 0.54);
  });
  cd.position.set(bw / 2 + A.cd[0] / 2 - 0.015, A.y + bh * 0.62 + A.cd[1] / 2, 0.172);
  out.push(cd);
  // QR-Schild: weiß, oben „Grün kaufen“, ein Muster wie ein QR-Code, unten „5 Cent“
  const qr = textPanel(kit.core, 'ampel:qr', A.qr.w, A.qr.h, 256, (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2e9b4f';
    c.fillRect(0, 0, w, h * 0.2);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitFont(c, wort('Grün kaufen'), Math.round(h * 0.12), w * 0.9);
    c.fillText(wort('Grün kaufen'), w / 2, h * 0.1);
    // QR-Muster aus einem festen Zufall: drei Ecken-Marken, dazwischen Punkte
    const n = 21;
    const q = (w * 0.66) / n;
    const x0 = (w - n * q) / 2;
    const y0 = h * 0.25;
    c.fillStyle = '#111';
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const corner = (i < 8 && j < 8) || (i >= n - 8 && j < 8) || (i < 8 && j >= n - 8);
      if (!corner && rnd() < 0.48) c.fillRect(x0 + i * q, y0 + j * q, q + 0.5, q + 0.5);
    }
    for (const [ci, cj] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      c.fillRect(x0 + ci * q, y0 + cj * q, 7 * q, 7 * q);
      c.fillStyle = '#fff';
      c.fillRect(x0 + (ci + 1) * q, y0 + (cj + 1) * q, 5 * q, 5 * q);
      c.fillStyle = '#111';
      c.fillRect(x0 + (ci + 2) * q, y0 + (cj + 2) * q, 3 * q, 3 * q);
    }
    c.fillStyle = '#111';
    fitFont(c, wort('5 Cent'), Math.round(h * 0.11), w * 0.9);
    c.fillText(wort('5 Cent'), w / 2, h * 0.92);
  });
  qr.position.set(0, A.qr.y + A.qr.h / 2, 0.083);
  out.push(qr);
  // Tombola-Zettel, schief an den Mast geklebt
  const fl = textPanel(kit.core, 'ampel:tombola', A.flyer.w, A.flyer.h, 192, (c, w, h) => {
    c.fillStyle = '#fff6a8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c8322b';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitFont(c, wort('TOMBOLA!'), Math.round(h * 0.15), w * 0.9);
    c.fillText(wort('TOMBOLA!'), w / 2, h * 0.13);
    c.fillStyle = '#2a2a2a';
    fitFont(c, wort('Tolle Gewinne!'), Math.round(h * 0.1), w * 0.9);
    c.fillText(wort('Tolle Gewinne!'), w / 2, h * 0.3);
    c.font = `${Math.round(h * 0.07)}px ${FONT}`;
    c.fillText(wort('Jetzt anrufen:'), w / 2, h * 0.45);
    c.font = `bold ${Math.round(h * 0.075)}px ${FONT}`;
    c.fillText('0190 …', w / 2, h * 0.55);
    // Abreißstreifen unten
    c.strokeStyle = '#888';
    c.lineWidth = 1;
    const k = 6;
    for (let i = 0; i <= k; i++) {
      c.beginPath();
      c.moveTo((i * w) / k, h * 0.68);
      c.lineTo((i * w) / k, h);
      c.stroke();
    }
    c.save();
    c.font = `${Math.round(h * 0.045)}px ${FONT}`;
    for (let i = 0; i < k; i++) {
      c.translate(((i + 0.5) * w) / k, h * 0.84);
      c.rotate(-Math.PI / 2);
      c.fillText('0190', 0, 0);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    c.restore();
  });
  fl.position.set(0.0, A.flyer.y + A.flyer.h / 2, 0.066);
  fl.rotation.z = 0.08;
  out.push(fl);
  return out;
};

// --- Haltestelle, Litfaßsäule ------------------------------------------------------------------------------------
// Der Mast (Ø 10 cm) läuft innen durch die Kästen. Die Schrift sitzt beidseitig 5 mm vor dem Rahmen.
const KASTENTIEFE = 0.12;
const SCHILD_Z = KASTENTIEFE / 2 + 0.005;
prop('busStop', 'stop', (b) => {
  const { F, G } = b;
  post(b, 0, 0, 2.95, 0.05, POLE);
  // Schild beidseitig, Fahrplankasten
  for (const s of [0, Math.PI]) b.at(0, 0, 0, s, () => G.sign(0, 2.3, SCHILD_Z, 0.6, 'y:bus'));
  F.rbox(0, 2.28, 0, 0.66, 0.64, KASTENTIEFE, 0.03, PAL.frame, { bottom: true, seg: 3, prof: [[0, 0], [0, 0.64]] });
  F.rbox(0, 1.15, 0.06, 0.42, 0.56, 0.06, 0.03, PAL.signYellow, { bottom: true, seg: 2, prof: [[0, 0], [0, 0.56]] });
  G.rect(0, 1.2, 0.092, 0.34, 0.46, PAL.frame);
  if (b.lod === 0) for (let i = 0; i < 5; i++) G.rect(0, 1.28 + i * 0.08, 0.094, 0.26, 0.025, CITY.ink, { k: 0.9 });
  return { w: 0.7, d: 0.3, h: 3.0 };
});
/**
 * Bus- und Straßenbahnhalt der Großstadt (5,6 × 1,7 m): Wartehäuschen mit gerundetem Dach, Rückwand und Seiten aus Glas, Bank,
 * Anzeige unter der Dachkante (orange Leuchtpunkte statt Schrift), am Ende der Haltestellenmast mit grünem „H“-Schild
 * und ggf. Straßenbahn-Zeichen, am anderen Ende ein Fahrkartenautomat. Die offene Seite schaut nach +z (zur Fahrbahn).
 */
function wartehaus(b, tram) {
  const { F, G, L } = b;
  const near = b.lod === 0;
  const w = 4.2;
  const z0 = -0.55;
  const glass = mix(PAL.glass, 0xffffff, 0.25);
  // Dach: flache, rund gekantete Platte mit leichtem Gefälle, Rinne vorn
  F.rbox(0, 2.5, -0.05, w + 0.5, 0.14, 1.75, 0.3, POLE, { seg: near ? 3 : 1, bottom: true, prof: [[0, 0], [0, 0.1], [0.05, 0.14]], ks: [0.9, 1, 1.05] });
  F.rbox(0, 2.42, 0.62, w + 0.3, 0.1, 0.2, 0.05, mix(POLE, CITY.ink, 0.2), { bottom: true, seg: 1 });
  // vier Pfosten, Rückwand und Seiten aus Glas mit hellen Rahmen
  for (const x of [-w / 2, w / 2]) for (const z of [z0 - 0.15, 0.55]) F.cyl(x, 0, z, 0.06, 0.06, 2.5, POLE, { seg: near ? 8 : 5 });
  b.at(0, 0, z0 - 0.16, 0, () => {
    // (Glas und Rahmen von beiden Seiten: Von hinten, vom Gehweg aus, sah man sonst durch die Wände – Code-Audit 6)
    G.rect(0, 0.18, 0.01, w - 0.12, 2.18, glass, { g: [1.08, 0.92], beide: true });
    if (near) for (const y of [0.18, 1.1, 2.33]) G.rect(0, y, 0.015, w - 0.1, 0.06, POLE, { beide: true });
  });
  // (von Pfosten zu Pfosten: Die schmaleren Scheiben hingen frei dazwischen)
  for (const s of [-1, 1]) b.at(s * (w / 2), 0, (z0 + 0.4) / 2, s * Math.PI / 2, () => {
    G.rect(0, 0.18, 0.01, 1.13, 2.18, glass, { g: [1.08, 0.92], beide: true });
    if (near) for (const y of [0.18, 1.1, 2.33]) G.rect(0, y, 0.015, 1.13, 0.06, POLE, { beide: true });
  });
  // Werbefeld rechts in der Rückwand (Plakat aus dem Atlas), Bank in der Mitte
  b.at(w / 2 - 0.75, 0, z0 - 0.14, 0, () => G.rect(0, 0.4, 0.03, 1.1, 1.65, 0xffffff, { uv: atlasUV('p:live') }));
  bench(b, -0.5, 0, z0 + 0.32, 0, { w: 1.8 });
  // Anzeige unter dem Dach: dunkler Kasten, orange Punkte als Zeilen
  F.rbox(-0.6, 2.06, 0.5, 1.5, 0.34, 0.14, 0.05, IRON, { bottom: true, seg: 1 });
  F.cyl(-1.2, 2.4, 0.5, 0.025, 0.025, 0.1, IRON, { seg: 4 });
  F.cyl(0.0, 2.4, 0.5, 0.025, 0.025, 0.1, IRON, { seg: 4 });
  if (near) {
    G.rect(-0.6, 2.1, 0.575, 1.38, 0.26, mix(CITY.ink, 0x000000, 0.3));
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) if ((i * 7 + r * 3) % 5 !== 0) L.box(-1.2 + i * 0.13, 2.15 + r * 0.1, 0.578, 0.08, 0.05, 0.004, 0xffa53a);
  }
  // Haltestellenmast mit „H“ und bei der Straßenbahn „Tram“ darunter (beidseitig), Fahrplan
  post(b, -w / 2 - 0.55, 0.45, 3.05, 0.05, POLE);
  F.rbox(-w / 2 - 0.55, 2.36, 0.45, 0.66, 0.64, KASTENTIEFE, 0.03, PAL.frame, { bottom: true, seg: 2, prof: [[0, 0], [0, 0.64]] });
  if (tram) F.rbox(-w / 2 - 0.55, 1.86, 0.45, 0.5, 0.46, KASTENTIEFE, 0.03, PAL.frame, { bottom: true, seg: 2, prof: [[0, 0], [0, 0.46]] });
  for (const s of [0, Math.PI]) b.at(-w / 2 - 0.55, 0, 0.45, s, () => {
    G.sign(0, 2.41, SCHILD_Z, 0.55, 'y:bus');
    if (tram) G.sign(0, 1.9, SCHILD_Z, 0.4, 'y:tram');
  });
  F.rbox(-w / 2 - 0.55, 1.15, 0.51, 0.4, 0.55, 0.06, 0.03, 0x2f8f4e, { bottom: true, seg: 2, prof: [[0, 0], [0, 0.55]] });
  G.rect(-w / 2 - 0.55, 1.2, 0.545, 0.32, 0.44, PAL.frame);
  // Fahrkartenautomat am rechten Ende
  F.rbox(w / 2 + 0.55, 0, 0.3, 0.55, 1.6, 0.4, 0.06, mix(PAL.steel, 0xffffff, 0.35), { top: false, seg: near ? 2 : 1 });
  F.rbox(w / 2 + 0.55, 1.6, 0.3, 0.6, 0.12, 0.45, 0.06, 0x2f8f4e, { bottom: true, seg: near ? 2 : 1 });
  if (near) {
    G.rect(w / 2 + 0.55, 1.05, 0.505, 0.36, 0.3, CITY.ink, { g: [1.15, 0.85] });
    G.rect(w / 2 + 0.55, 0.6, 0.505, 0.24, 0.1, PAL.signYellow);
  }
  return { w: 5.6, d: 1.7, h: 3.1 };
}
prop('tramStop', 'stop', (b) => wartehaus(b, true));
prop('cityBusStop', 'stop', (b) => wartehaus(b, false));
prop('adColumn', 'stop', (b) => {
  const { F, G } = b;
  const near = b.lod === 0;
  const r = 0.62;
  const seg = near ? 24 : 10;
  F.lathe(0, 0, 0, [[r + 0.12, 0], [r + 0.12, 0.2], [r + 0.04, 0.3], [r, 0.34]], GREEN_IRON, { seg, top: false, ks: [0.75, 0.85, 0.9, 1] });
  F.cyl(0, 0.34, 0, r, r, 2.66, PAL.frame, { seg, top: false, k: 0.96 });
  // Plakate rundum: drei Felder aus dem Atlas, jedes über ein Drittel des Umfangs
  const keys = ['p:fest', 'p:live', 'p:floh'];
  const y0 = 0.62;
  const y1 = 2.82;
  // Erst ab fünf Abschnitten bleibt auch die Mitte jeder Sehne vor der Säule.
  const n = near ? 8 : 5;
  for (let k = 0; k < 3; k++) {
    const [u0, v0, u1, v1] = atlasUV(keys[k]);
    const P = [];
    const N = [];
    const UV = [];
    const idx = [];
    const a0 = (k / 3) * TAU + 0.12;
    const a1 = ((k + 1) / 3) * TAU - 0.12;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const s = Math.sin(a);
      const c = Math.cos(a);
      P.push(s * (r + 0.012), y0, c * (r + 0.012), s * (r + 0.012), y1, c * (r + 0.012));
      N.push(s, 0, c, s, 0, c);
      const u = u0 + ((u1 - u0) * i) / n;
      UV.push(u, v0, u, v1);
      if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
    }
    G.mesh(P, N, idx, 0xffffff, null, UV);
  }
  // Kranz und Haube mit Knauf
  F.lathe(0, 3.0, 0, [[r, 0], [r + 0.14, 0.08], [r + 0.16, 0.22], [r + 0.04, 0.3], [r * 0.7, 0.62], [r * 0.3, 0.8], [0, 0.86]], GREEN_IRON, { seg, ks: [0.8, 0.95, 1, 0.95, 1, 1.05, 1.05] });
  F.ball(0, 3.92, 0, 0.09, CITY.gold, { ws: 8, hs: 5 });
  return { w: 1.5, d: 1.5, h: 4.0, r: 0.75 };
});
// --- Sitzen, Müll, Post, Hydrant, Poller -------------------------------------------------------------------------
// fleck: weicher Bodenfleck darunter (citycore.js compose, B3), Breite und Tiefe in m
prop('bench', 'seat', (b) => {
  bench(b, 0, 0, 0, 0);
  return { w: 2.0, d: 0.7, h: 0.95, fleck: [2.3, 1.05] };
});
// Beim Bänkezählen in Berlin fragte der Chat nach dem Sofa hinten links (21.01.2017, sczCF5oOubM?t=5018).
// Sitzhöhe und Grundfläche der Holzbank, zwei Polster und eine geknöpfte Lehne.
prop('benchSofa', 'seat', fein((b) => {
  const { F } = b;
  const nah = b.lod === 0;
  const stoff = mix(PAL.red, PAL.marine, 0.24);
  const kissen = mix(stoff, 0xffbaa1, 0.18);
  const naht = mix(stoff, PAL.ink, 0.35);
  function polsterTeil(x, y, z, w, h, d, r, farbe) {
    if (!nah) return F.box(x, y, z, w, h, d, farbe);
    F.rbox(x, y, z, w, h, d, r, farbe, {
      prof: [[0.03, 0], [0.008, 0.012], [0, 0.04], [0, h - 0.05], [0.01, h - 0.018], [0.035, h]], ks: [0.72, 0.86, 0.95, 1, 1.05, 1.08], seg: 4, bottom: true,
    });
  }
  // Unter den Knien endet das Polster 15 cm vor der Hüfte. Die Füße haben darunter Platz zum Baumeln.
  polsterTeil(0, 0.12, -0.11, 1.94, 0.22, 0.46, 0.08, stoff);
  polsterTeil(0, 0.3, -0.27, 1.86, 0.65, 0.155, 0.07, stoff);
  for (const s of [-1, 1]) {
    polsterTeil(s * 0.875, 0.26, -0.064, nah ? 0.19 : 0.245, nah ? 0.36 : 0.415, 0.48, nah ? 0.05 : 0.115, stoff);
    polsterTeil(s * 0.38, 0.325, -0.025, 0.755, 0.15, 0.35, 0.06, kissen);
    if (!nah) {
      for (const z of [-0.25, 0.055]) F.box(s * 0.83, 0, z, 0.1, 0.14, 0.1, PAL.walnut);
      continue;
    }
    // gerollte Armlehnen, vorn ein Knopf in der Mitte; gedrechselte Füße
    F.rod([s * 0.875, 0.6, -0.3], [s * 0.875, 0.6, 0.178], 0.115, stoff, { seg: 20, caps: true });
    reif(F, s * 0.875, 0.6, 0.176, 0.103, 0.011, naht, 12);
    F.ball(s * 0.875, 0.6, 0.18, 0.024, PAL.brass, { ws: 8, hs: 4, sz: 0.5 });
    for (const z of [-0.25, 0.055]) F.lathe(s * 0.83, 0, z, [[0.032, 0], [0.05, 0.03], [0.034, 0.055], [0.062, 0.1], [0.062, 0.14]], PAL.walnut, { seg: 10 });
    // Keder rings um beide Kanten des Sitzkissens
    for (const y of [0.352, 0.452]) {
      const [hx, hz, q] = [0.374, 0.167, 0.055];
      const p = [];
      for (const [ex, ez, w0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < 4; i++) {
        const w = (w0 + i / 3) * (Math.PI / 2);
        p.push([s * 0.38 + ex * (hx - q) + q * Math.cos(w), y, -0.025 + ez * (hz - q) + q * Math.sin(w)]);
      }
      schlaufe(F, p, 0.0075, naht, 5);
    }
  }
  // die Lehne ist in Rauten geheftet: oben vier Knöpfe, unten versetzt fünf, dazwischen Falten
  if (nah) {
    const reihe = (n, y) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 0.35, y]);
    const [oben, mitte] = [reihe(4, 0.8), reihe(5, 0.6)];
    for (const [x, y] of [...oben, ...mitte]) if (Math.abs(x) < 0.75) F.ball(x, y, -0.19, 0.022, PAL.brass, { ws: 8, hs: 4, sz: 0.45 });
    for (const [x, y] of oben) {
      F.rod([x, y, -0.194], [x, 0.93, -0.196], 0.006, naht, { seg: 5, caps: true });
      for (const [u, v] of mitte) if (Math.abs(u - x) < 0.2) F.rod([x, y, -0.194], [u, v, -0.194], 0.006, naht, { seg: 5, caps: true });
    }
    F.rod([-0.9, 0.905, -0.2], [0.9, 0.905, -0.2], 0.008, naht, { seg: 6, caps: true });
  }
  return { w: 2.0, d: 0.7, h: 0.95, fleck: [2.3, 1.05] };
}));
prop('benchPark', 'seat', (b) => {
  const { F } = b;
  const w = 1.8;
  for (const s of [-1, 1]) {
    // geschwungene Gusseisen-Wangen
    F.rod([s * (w / 2 - 0.15), 0, 0.22], [s * (w / 2 - 0.15), 0.42, 0.12], 0.035, GREEN_IRON, { seg: 6 });
    F.rod([s * (w / 2 - 0.15), 0, -0.22], [s * (w / 2 - 0.15), 0.42, -0.14], 0.035, GREEN_IRON, { seg: 6 });
    F.rod([s * (w / 2 - 0.15), 0.42, 0.18], [s * (w / 2 - 0.15), 0.42, -0.22], 0.03, GREEN_IRON, { seg: 6 });
    F.rod([s * (w / 2 - 0.15), 0.42, -0.2], [s * (w / 2 - 0.15), 0.86, -0.32], 0.03, GREEN_IRON, { seg: 6, caps: true });
    // Armlehne von der Rückenstrebe zur Stütze über dem Vorderbein (bis zum 22.12.2026 hing dort ein Stück von 16 cm frei)
    F.rod([s * (w / 2 - 0.15), 0.42, 0.13], [s * (w / 2 - 0.15), 0.63, 0.18], 0.025, GREEN_IRON, { seg: 6 });
    F.rod([s * (w / 2 - 0.15), 0.63, 0.18], [s * (w / 2 - 0.15), 0.63, -0.257], 0.025, GREEN_IRON, { seg: 6 });
    F.ball(s * (w / 2 - 0.15), 0.64, 0.18, 0.04, GREEN_IRON, { ws: 6, hs: 4 });
  }
  for (let i = 0; i < 4; i++) F.rbox(0, 0.42, 0.14 - i * 0.1, w, 0.04, 0.085, 0.02, CITY.wood, { seg: 2, k: 1 - (i % 2) * 0.05 });
  for (let i = 0; i < 3; i++) b.xf([0, 0.52 + i * 0.12, -0.24 - i * 0.03], [-0.26, 0, 0], 1, () => F.rbox(0, 0, 0, w, 0.085, 0.035, 0.015, CITY.wood, { seg: 2 }));
  return { w: 2.0, d: 0.7, h: 0.92, fleck: [2.2, 1.05] };
});
prop('bin', 'small', (b) => {
  const { F } = b;
  const near = b.lod === 0;
  post(b, 0, -0.18, 1.05, 0.04, POLE);
  F.lathe(0, 0.45, 0.06, [[0.2, 0], [0.24, 0.05], [0.25, 0.5], [0.27, 0.53], [0.27, 0.58], [0.2, 0.6], [0.08, 0.62]], 0x3f7d55, { seg: near ? 14 : 8, bottom: true, ks: [0.75, 0.85, 1, 1, 1.05, 1, 0.9] });
  // die Öffnung oben im Deckel (sie steckte darunter, der Eimer war zu)
  if (near) F.disc(0, 1.075, 0.06, 0.1, CITY.ink, { up: true, seg: 10 });
  return { w: 0.6, d: 0.6, h: 1.1 };
});
// Papphaufen (SkylineTV-LIVE-Stadt, modellstadt.js): ein flacher Haufen leerer Kartons, wie Adam sie anspringt – ein
// großer offener, zwei kleinere darauf und daneben, ein platt gedrückter angelehnt, Klebeband über den Deckeln. Niedrig
// (unter 0,95 m), so verdeckt er keinen Brunnen; die Schauseite (+z) liegt zur Straße
const KARTON = [0xc69c64, 0xb88d57, 0xd2ab72, 0xa98150];
const TAPE = 0xe6d7b4;
function karton(b, x, z, w, h, d, ry, col, o = {}) {
  const { F } = b;
  b.at(x, o.y ?? 0, z, ry, () => {
    F.box(0, 0, 0, w, h, d, col, { g: [0.86, 1.03] });
    if (b.lod > 0) return;
    // Klebeband über den Deckel und die Kante herunter
    F.box(0, h, 0, 0.07, 0.006, d + 0.006, TAPE);
    if (o.open) {
      // aufgeklappte Laschen vorn und hinten
      for (const s of [-1, 1]) b.xf([0, h, (s * d) / 2], [s * 1.1, 0, 0], 1, () => F.box(0, 0, (s * d) / 4, w * 0.98, 0.008, d / 2, mix(col, 0xffffff, 0.08)));
    }
  });
}
prop('papphaufen', 'small', (b) => {
  karton(b, -0.42, -0.05, 0.78, 0.5, 0.62, 0.12, KARTON[0], { open: true });
  karton(b, 0.38, 0.1, 0.62, 0.42, 0.5, -0.25, KARTON[1]);
  karton(b, -0.3, -0.08, 0.5, 0.34, 0.42, 0.45, KARTON[2], { y: 0.5 });
  karton(b, 0.42, 0.02, 0.4, 0.3, 0.36, 0.1, KARTON[3], { y: 0.42 });
  karton(b, 0.82, -0.3, 0.36, 0.28, 0.34, 0.7, KARTON[2]);
  // platt gedrückter Karton, schräg angelehnt
  b.xf([-0.05, 0, -0.42], [-0.32, 0.1, 0], 1, () => b.F.box(0, 0, 0, 1.05, 0.72, 0.02, KARTON[3], { g: [0.86, 1.02] }));
  return { w: 2.0, d: 1.25, h: 0.9 };
});
prop('postBox', 'small', (b) => {
  const { F, G } = b;
  post(b, 0, -0.1, 1.0, 0.05, PAL.signYellow);
  F.rbox(0, 0.62, 0.05, 0.56, 0.62, 0.36, 0.1, PAL.signYellow, { seg: 3, prof: [[0, 0], [0, 0.5], [0.06, 0.62]], ks: [0.86, 1, 1.05] });
  F.box(0, 1.08, 0.05, 0.62, 0.05, 0.42, mix(PAL.signYellow, 0x8a5a1c, 0.3));
  G.rect(0, 1.0, 0.232, 0.36, 0.035, CITY.ink);
  G.sign(0, 0.72, 0.232, 0.26, 'y:mail');
  return { w: 0.6, d: 0.45, h: 1.15 };
});
/**
 * Der Briefkasten anderer Länder in deren Farbe (Instanzfarbe, layout.js BRIEFKASTEN). Das gelbe Feld mit dem Umschlag
 * gehört zum deutschen Kasten; hier steht unter dem Schlitz nur das weiße Schild mit den Leerungszeiten.
 */
prop('postBoxLand', 'small', (b) => {
  const { F, G, T } = b;
  post(b, 0, -0.1, 1.0, 0.05, POLE);
  T.rbox(0, 0.62, 0.05, 0.56, 0.62, 0.36, 0.1, 0xffffff, { seg: 3, prof: [[0, 0], [0, 0.5], [0.06, 0.62]], ks: [0.86, 1, 1.05] });
  T.box(0, 1.08, 0.05, 0.62, 0.05, 0.42, 0xffffff, { k: 0.8 });
  G.rect(0, 1.0, 0.232, 0.36, 0.035, CITY.ink);
  F.rect(0, 0.74, 0.232, 0.26, 0.18, PAL.frame);
  if (!b.lod) for (const y of [0.78, 0.82, 0.86]) G.rect(0, y, 0.234, 0.2, 0.012, CITY.ink);
  return { w: 0.6, d: 0.45, h: 1.15 };
}, { tints: [0xcf2e25] });
prop('hydrant', 'small', (b) => {
  const { F } = b;
  const near = b.lod === 0;
  const red = 0xd8473a;
  F.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.06], [0.14, 0.1], [0.13, 0.62], [0.16, 0.66], [0.16, 0.72], [0.1, 0.8], [0.05, 0.86]], red, { seg: near ? 12 : 6, ks: [0.75, 0.82, 0.86, 1, 1, 1.05, 1.05, 1] });
  F.ball(0, 0.86, 0, 0.05, PAL.signYellow, { ws: 8, hs: 4 });
  for (const s of [-1, 1]) b.xf([s * 0.13, 0.48, 0], [0, 0, s * -Math.PI / 2], 1, () => F.cyl(0, 0, 0, 0.065, 0.065, 0.1, PAL.signYellow, { seg: 8 }));
  if (near) b.xf([0, 0.42, 0.13], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.08, 0.08, 0.08, red, { seg: 8 }));
  return { w: 0.45, d: 0.4, h: 0.9 };
});
prop('bollard', 'small', (b) => {
  const { F, G } = b;
  F.lathe(0, 0, 0, [[0.11, 0], [0.11, 0.78], [0.09, 0.86], [0.04, 0.9], [0, 0.91]], POLE, { seg: b.lod > 0 ? 6 : 12, ks: [0.75, 1, 1.04, 1.04, 1] });
  G.lathe(0, 0.66, 0, [[0.113, 0], [0.113, 0.07]], PAL.red, { seg: b.lod > 0 ? 6 : 12, top: false });
  return { w: 0.25, d: 0.25, h: 0.92 };
});
prop('bollards3', 'small', (b) => {
  const { F, G } = b;
  for (const x of [-1.2, 0, 1.2]) {
    F.lathe(x, 0, 0, [[0.11, 0], [0.11, 0.78], [0.09, 0.86], [0.04, 0.9], [0, 0.91]], POLE, { seg: b.lod > 0 ? 6 : 12, ks: [0.75, 1, 1.04, 1.04, 1] });
    G.lathe(x, 0.66, 0, [[0.113, 0], [0.113, 0.07]], PAL.red, { seg: b.lod > 0 ? 6 : 12, top: false });
  }
  return { w: 2.7, d: 0.25, h: 0.92 };
});

// --- Fahrräder, Parkuhr, Telefon ---------------------------------------------------------------------------------
prop('bikeStand', 'small', (b) => {
  const { F } = b;
  const near = b.lod === 0;
  // Anlehnbügel: umgedrehtes U aus Rohr (zwei Pfosten, oben ein Halbkreis), längs zur Straße
  for (const x of [-0.9, 0, 0.9]) {
    for (const z of [-0.3, 0.3]) F.cyl(x, 0, z, 0.032, 0.032, 0.52, POLE, { seg: near ? 8 : 5, top: false });
    b.xf([x, 0.52, 0], [0, 0, Math.PI / 2], 1, () => F.torus(0, 0, 0, 0.3, 0.032, POLE, { seg: near ? 10 : 6, tube: near ? 6 : 4, a0: 0, a1: Math.PI }));
  }
  if (near) {
    bike(b, -0.55, 0, 0x3f8fd0);
    bike(b, 0.45, 0, 0xe5483a);
  }
  return { w: 2.4, d: 1.4, h: 1.1 };
});
prop('parkingMeter', 'small', (b) => {
  const { F, G } = b;
  post(b, 0, 0, 1.0, 0.045, POLE);
  F.rbox(0, 0.95, 0.03, 0.34, 0.62, 0.24, 0.06, PAL.steel, { seg: 3, prof: [[0, 0], [0, 0.55], [0.04, 0.62]], ks: [0.86, 1, 1.05] });
  G.rect(0, 1.3, 0.152, 0.22, 0.14, mix(PAL.glass, PAL.glassDark, 0.5));
  G.sign(0, 1.04, 0.152, 0.16, 'y:park');
  return { w: 0.4, d: 0.3, h: 1.6 };
});
/** Telefonzelle, Mitte im Ursprung: Pfosten, Kern und Dach in der Instanzfarbe, Scheiben ringsum, Hörer-Zeichen oben. */
function phoneBooth(b, red) {
  const { F, G, T } = b;
  const w = 1.0;
  const h = red ? 2.4 : 2.25;
  const e = w / 2 - 0.05; // Ebene der Scheiben (Mitte der Eckpfosten)
  F.rbox(0, 0, 0, w + 0.16, 0.1, w + 0.16, 0.06, PAL.stone, { seg: 2 });
  T.box(0, 0.1, 0, 2 * e - 0.02, h - 0.3, 2 * e - 0.02, 0xffffff, { skip: 'bt' });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.rbox(x * e, 0.1, z * e, 0.13, h - 0.25, 0.13, 0.045, 0xffffff, { seg: 2, top: false, ks: [0.9, 1.04] });
  const pane = mix(PAL.glass, 0xffffff, 0.3);
  b.at(0, 0, e, 0, () => b.sides(2 * e, 2 * e, (len, side) => {
    if (red) {
      // viele kleine Scheiben in Sprossen (die Sprossen sind der rote Kern)
      for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) G.rect(-0.25 + k * 0.25, 0.52 + i * 0.26, 0, 0.2, 0.21, pane, { g: [1.08, 0.9] });
    } else {
      G.rect(0, 0.42, 0, len - 0.16, h - 1.0, pane, { g: [1.1, 0.85] });
      G.rect(0, 0.42 + (h - 1.0) * 0.55, 0.004, len - 0.16, 0.05, PAL.frame, { k: 0.95 });
    }
    if (side === 'f') G.box(len / 2 - 0.16, 1.05, 0.03, 0.04, 0.32, 0.05, PAL.frame);
  }, 'frkl'));
  if (red) {
    // dunkles Leuchtband mit Hörer, darüber das Gewölbe
    T.rbox(0, h - 0.2, 0, w + 0.06, 0.34, w + 0.06, 0.06, 0xffffff, { seg: 2, bottom: true });
    b.at(0, 0, w / 2 + 0.031, 0, () => b.sides(w + 0.06, w + 0.06, () => G.sign(0, h - 0.17, 0.002, 0.28, 'y:phoneRed'), 'frkl'));
    T.lathe(0, h + 0.14, 0, [[0.6, 0], [0.56, 0.08], [0.38, 0.2], [0.1, 0.28], [0, 0.29]], 0xffffff, { seg: 4, a0: Math.PI / 4, a1: Math.PI / 4 + TAU, facet: true });
    F.ball(0, h + 0.44, 0, 0.07, CITY.gold, { ws: 8, hs: 4 });
    return { w: w + 0.16, d: w + 0.16, h: h + 0.52 };
  }
  // flaches Dach, darauf ein Leuchtkasten mit dem Hörer-Zeichen
  T.rbox(0, h - 0.15, 0, w + 0.1, 0.18, w + 0.1, 0.06, 0xffffff, { seg: 2, bottom: true });
  F.rbox(0, h + 0.03, 0, 0.42, 0.36, 0.42, 0.05, PAL.frame, { seg: 2 });
  b.at(0, 0, 0.211, 0, () => b.sides(0.422, 0.422, () => G.sign(0, h + 0.07, 0.002, 0.28, 'y:phone'), 'frkl'));
  return { w: w + 0.16, d: w + 0.16, h: h + 0.4 };
}
prop('phoneBox', 'small', (b) => phoneBooth(b, false), { tints: [PAL.signYellow] });
prop('phoneBoxRed', 'small', (b) => phoneBooth(b, true), { tints: [0xd23a2c] });

// --- Grün ---------------------------------------------------------------------------------------------------------
for (const [name, bau] of Object.entries({ schirmstaender, platzkatze, hundeplatz, messedrache, ...ortsstuecke, ...ortsstuecke2, ...ortsstuecke3, ...ortsstuecke4, ...ortsstueckeNorden, ...ortsstueckeUebersee, ...ortsstueckeSueden, ...ortsstueckeNordwest, ...ortsstueckeSuedwest, ...ortsstueckeKleinorte, ...ortsstueckeKleinorte2, ...ortsstueckeKleinorte3, ...ortsstueckeKleinorte4, ...ortsstueckeKleinorte5, ...ortsstueckeKleinorte6, ...ortsstueckeWechsel1, ...ortsstueckeWechsel2, ...ortsstueckeWechsel3 })) prop(name, 'small', fein(bau));
prop('schwebeFuss', 'green', schwebeFuss);
prop('flowerTub', 'green', (b) => {
  tub(b, 0, 0, 0, 0.5);
  return { w: 1.1, d: 1.1, h: 1.0, fleck: [1.45, 1.45] };
});
prop('flowerTubSquare', 'green', (b) => {
  const { F } = b;
  F.rbox(0, 0, 0, 1.0, 0.55, 1.0, 0.1, CITY.wood, { seg: 2, prof: [[0, 0], [0, 0.5], [-0.03, 0.55]], ks: [0.8, 1, 1.05] });
  b.organisch(() => F.box(0, 0.52, 0, 0.88, 0.045, 0.88, CITY.leafDark), true); // (über dem Deckel des Kastens bei 0,55 m)
  strauss(b, 0, 0.53, 0, 0.45, 0.26, [PAL.red, PAL.signYellow, 0xf4a6c0], b.lod > 0 ? 5 : 12, 0.14, { eckig: true });
  return { w: 1.0, d: 1.0, h: 0.85, fleck: [1.4, 1.4] };
});
prop('flowerBed', 'green', (b) => {
  flowerBed(b, 0, 0, 0, 1.4);
  return { w: 2.8, d: 2.8, h: 0.45, r: 1.4 };
});
/** Straßenbaum mit Baumscheibe (Gitter neben dem Stamm) und 7 cm dicken Schutzbügeln; die Krone aus gestuften Laubpolstern (parts.js polster). */
function streetTree(b, crown, tall) {
  const near = b.lod === 0;
  grate(b);
  buegel(b);
  if (tall) {
    // Säulenbaum: schlanke, hohe Krone aus vier gegeneinander versetzten Polstern, der Stamm läuft bis hinein
    baumStamm(b, 0, 0, 0, 4.4, { r: 0.13, schwung: [0.06, 0.04] });
    polster(b, near ? [[0.1, 3.55, 0.05, 0.95, 1.2], [-0.15, 4.6, -0.1, 0.9, 1.15], [0.12, 5.55, 0.1, 0.8, 1.15], [-0.05, 6.4, -0.02, 0.55, 1.25]] : [[0, 4.6, 0, 1.0, 2.35]], crown);
    return { w: 2.2, d: 2.2, h: 7.0, r: 1.1 };
  }
  ballTree(b, 0, 0, 0, 1.9, 6.2, crown);
  return { w: 4.0, d: 4.0, h: 6.6, r: 2.0 };
}
// --- Straßenbäume der Steckbriefe (steckbrief.js TREES): jede Art mit eigener Krone, alle mit Baumscheibe und
// höchstens 2 m Kronenradius (die Regeln des Ortsplans für Sichtlinien und Gehweg gelten wie für streetTree)
const TREE_COL = {
  linde: 0x6fb352, kastanie: 0x4a8f4a, platane: 0x86bf5c, kugel: 0x5aa046, birke: 0x9ccc5a, kiefer: 0x3f7d55, obst: 0x6aa84a,
};
/**
 * Baumscheibe: Erde in einem Rahmen, darüber die Stäbe des Gusseisenrosts, um den Stamm bleibt sie offen. Sie liegt bündig im
 * Gehweg (1 bis 2 cm, unter der Höhe der Bodenflecken, citycore.js FLECK). Bis zum 30.12.2026 war sie eine 6 cm dicke
 * schwarze Platte. Im Gras: keine.
 */
const ROST = mix(IRON, 0x8a5230, 0.12);
const SCHEIBE_ERDE = mix(PAL.earth, 0x000000, 0.25);
const NUR_OBEN = { skip: 'bfrkl' };
function grate(b) {
  const { F } = b;
  if (b.wiese) return;
  F.box(0, 0, 0, 1.6, 0.01, 1.6, b.lod ? mix(ROST, SCHEIBE_ERDE, 0.45) : ROST, { skip: 'b' });
  if (b.lod) return;
  F.box(0, 0.01, 0, 1.46, 0.003, 1.46, SCHEIBE_ERDE, NUR_OBEN);
  for (const s of [-1, 1]) {
    for (const z of [0.29, 0.42, 0.55, 0.68]) F.box(0, 0.013, s * z, 1.46, 0.004, 0.06, ROST, NUR_OBEN);
    for (const z of [-0.13, 0, 0.13]) F.box(s * 0.505, 0.013, z, 0.45, 0.004, 0.06, ROST, NUR_OBEN);
  }
}
// Alle Ortsbäume wie der Laubbaum der Landschaft gebaut (parts.js baumStamm): leicht geschwungener Stamm mit
// Wurzelanlauf, der in der Krone endet, und Äste, die sichtbar in die unteren Polster laufen; die Polster gegeneinander
// versetzt (keine Torte aus gleich großen Scheiben übereinander, kein Besenstiel darunter).
// Linde: hohe, herzförmige Krone, oben spitzer
const LINDE = [[-0.75, 4.1, 0.3, 1.05, 0.8], [0.8, 4.0, -0.3, 1.05, 0.8], [0.05, 4.25, 0.85, 0.95, 0.8], [0.35, 5.25, -0.45, 1.1, 0.8], [-0.45, 5.35, 0.35, 1.0, 0.8], [0.1, 6.3, 0, 0.85, 0.95], [-0.05, 6.95, 0.05, 0.5, 1.1]];
prop('treeLinde', 'tree', (b) => {
  grate(b);
  const near = b.lod === 0;
  baumStamm(b, 0, 0, 0, 4.7, { r: 0.16, schwung: [0.12, 0.08], aeste: near ? astZiele(LINDE, 3) : [], ab: 0.66 });
  polster(b, near ? LINDE : [[0, 5.0, 0, 1.9, 1.3]], TREE_COL.linde);
  return { w: 4.0, d: 4.0, h: 7.4, r: 2.0 };
});
// Rosskastanie: breite, dichte, dunkle Kuppel; ihre weißen Blütenkerzen trägt sie nur im Mai (ortsbaum unten)
const KASTANIE = [[-0.85, 3.65, 0.35, 1.1, 0.75], [0.85, 3.6, -0.3, 1.1, 0.75], [0.15, 3.75, 0.9, 1.0, 0.75], [-0.1, 3.8, -0.9, 1.0, 0.75], [0.3, 4.75, 0.15, 1.3, 0.72], [-0.3, 5.45, -0.1, 0.8, 0.85]];
function kastanie(b, kerzen) {
  grate(b);
  const near = b.lod === 0;
  baumStamm(b, 0, 0, 0, 4.2, { r: 0.18, schwung: [-0.1, 0.08], aeste: near ? astZiele(KASTANIE, 4) : [], ab: 0.6 });
  const krone = polster(b, near ? KASTANIE : [[0, 4.2, 0, 2.0, 0.95]], TREE_COL.kastanie);
  if (near && kerzen) {
    // Blütenkerzen auf der Oberfläche der Polster (ihr Fuß 0,08 m darin), nicht auf einem gedachten Kugelradius
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39;
      const y = 3.7 + (i % 3) * 0.55;
      const p = aufKrone(krone, a, y, 0.08);
      if (p) b.F.cyl(p[0], y, p[1], 0.11, 0.02, 0.42, 0xfaf4ea, { seg: 5 });
    }
  }
  return { w: 4.0, d: 4.0, h: 6.2, r: 2.0 };
}
prop('treeKastanie', 'tree', (b) => kastanie(b, false));
/**
 * Rindenflecken und -striche auf dem geschwungenen Stamm (mitte aus baumStamm, Radius r verjüngt): Sie liegen um ihn herum und
 * laufen zu den Seiten hin aus. Als ebene Rechtecke standen sie bis zum 30.12.2026 am Rand vom Stamm ab wie Klebezettel.
 */
function rinde(b, mitte, th, r, n, y0, dy, w, hh, cols, da) {
  for (let i = 0; i < n; i++) {
    const a = i * da;
    const y = y0 + i * dy;
    const [cx, , cz] = mitte(y + hh / 2);
    const rr = r * (1 - (0.3 * y) / th) + 0.008;
    // vier Spalten um den Stamm, die äußeren kürzer, jede ein wenig versetzt
    const [P, idx] = [[], []];
    for (const [k, q] of [-1, -0.4, 0.4, 1].entries()) {
      const w0 = a + (q * w) / rr / 2;
      const kurz = k % 3 ? 0.04 * (k - 1) : 0.3;
      const u = 0.1 * Math.sin(i * 3.7 + k);
      for (const t of [kurz + u, 1 - kurz + u]) P.push(cx + Math.sin(w0) * rr, y + hh * t, cz + Math.cos(w0) * rr);
      if (k) idx.push(2 * k - 2, 2 * k, 2 * k + 1, 2 * k - 2, 2 * k + 1, 2 * k - 1);
    }
    b.F.mesh(P, null, idx, cols[i % cols.length], { flat: true });
  }
}
// Platane: gefleckter, heller Stamm, lichte, unregelmäßige Krone in hellem Grün
const PLATANE = [[0.35, 4.6, 0.25, 1.35, 0.8], [-0.85, 4.45, -0.45, 1.1, 0.85], [0.95, 5.0, -0.75, 1.0], [-0.25, 5.45, 0.8, 1.05, 0.8], [0.05, 6.0, -0.1, 0.9]];
prop('treePlatane', 'tree', (b) => {
  grate(b);
  const near = b.lod === 0;
  const bark = 0xc9bfa8;
  const mitte = baumStamm(b, 0, 0, 0, 5.0, { r: 0.17, col: bark, schwung: [0.16, -0.1], aeste: near ? astZiele(PLATANE, 4) : [], ab: 0.66 });
  if (near) rinde(b, mitte, 5.0, 0.17, 7, 0.5, 0.4, 0.17, 0.3, [0xdcd3bc, 0xa79d82], 1.7);
  polster(b, near ? PLATANE : [[0, 5.0, 0, 2.0, 0.9]], TREE_COL.platane);
  return { w: 4.0, d: 4.0, h: 7.0, r: 2.0 };
});
// Kugelahorn: gerader Stamm, kleine, kugelrunde Krone (Fußgängerzone, Wohnstraße)
const KUGEL = [[0, 3.35, 0, 1.15, 0.85], [0.45, 3.7, 0.3, 0.75, 0.9], [-0.5, 3.75, -0.25, 0.75, 0.9], [0.05, 4.15, -0.05, 0.8, 0.9]];
prop('treeKugel', 'tree', (b) => {
  grate(b);
  const near = b.lod === 0;
  baumStamm(b, 0, 0, 0, 3.4, { r: 0.12, schwung: [0.05, 0.03], aeste: near ? astZiele(KUGEL, 2) : [], ab: 0.7 });
  polster(b, near ? KUGEL : [[0, 3.55, 0, 1.3]], TREE_COL.kugel);
  return { w: 2.8, d: 2.8, h: 4.9, r: 1.4 };
});
// Birke: schlanker weißer Stamm mit dunklen Strichen, lichte, hängende Krone in Gelbgrün
const BIRKE = [[0.35, 4.2, 0.2, 0.75, 1.15], [-0.4, 4.7, -0.25, 0.75, 1.15], [0.15, 5.25, 0.35, 0.7, 1.15], [-0.05, 5.85, -0.1, 0.55, 1.3]];
prop('treeBirke', 'tree', (b) => {
  grate(b);
  const near = b.lod === 0;
  const mitte = baumStamm(b, 0, 0, 0, 5.3, { r: 0.11, col: PAL.birch, glatt: true, schwung: [0.2, 0.1], aeste: near ? astZiele(BIRKE, 2) : [], ab: 0.68 });
  if (near) rinde(b, mitte, 5.3, 0.11, 8, 0.6, 0.45, 0.12, 0.04, [0x3a3a3e], 2.2);
  polster(b, near ? BIRKE : [[0, 4.7, 0, 1.1, 1.6]], TREE_COL.birke);
  return { w: 2.4, d: 2.4, h: 6.5, r: 1.2 };
});
// Kiefer: hoher, leicht schiefer Stamm, unten graubraun, oben orange (Spiegelrinde); die Krone erst im oberen Drittel,
// aus flachen, unregelmäßig versetzten Astpolstern auf verschiedenen Höhen (Schirmkrone, kein Stapel), jedes auf
// seinem eigenen Ast (Brandenburg, Ostseebad)
const KIEFER = [[0.9, 4.95, 0.3, 0.95, 0.55], [-0.85, 5.3, -0.35, 1.0, 0.55], [0.0, 5.55, 0.8, 0.85, 0.55], [0.55, 5.9, -0.55, 0.85, 0.6], [0.3, 6.15, 0.1, 1.0, 0.6], [-0.35, 6.45, 0.2, 0.7, 0.7]];
prop('treeKiefer', 'tree', (b) => {
  grate(b);
  const near = b.lod === 0;
  baumStamm(b, 0, 0, 0, 6.1, { r: 0.15, col: 0x7c5240, col2: 0xc4703e, schwung: [0.28, 0.12], aeste: near ? astZiele(KIEFER, 4, 0.2, 0.05) : [], ab: 0.76 });
  polster(b, near ? KIEFER : [[0.1, 5.6, 0, 1.7, 0.6]], TREE_COL.kiefer, { nadel: true });
  return { w: 3.6, d: 3.6, h: 6.9, r: 1.8 };
});
// Obstbaum (Apfel): kurzer, krummer Stamm, runde Krone mit roten Äpfeln
prop('treeObst', 'tree', (b) => {
  grate(b);
  const near = b.lod === 0;
  b.organisch(() => {
    b.F.rod([0, 0, 0], [0.12, 1.5, 0.05], 0.15, PAL.trunk, { seg: 6, r1: 0.12 });
    b.F.ball(0.12, 1.5, 0.05, 0.12, PAL.trunk, { ws: 6, hs: near ? 4 : 2 }); // im Knick klaffte der Stamm auseinander
    b.F.rod([0.12, 1.5, 0.05], [0, 2.1, 0], 0.12, PAL.trunk, { seg: 6, r1: 0.1 });
  }, RINDE);
  const krone = polster(b, near ? [[0, 2.9, 0, 1.55, 0.85], [0.7, 2.7, 0.4, 0.95], [-0.7, 2.75, -0.35, 0.95], [0, 3.6, 0, 0.95]] : [[0, 3.0, 0, 1.6, 0.9]], TREE_COL.obst);
  // Äpfel zur Hälfte im Laub: ihre Mitte 0,04 m hinter der Oberfläche der Polster
  if (near) b.bepflanzt = true;
  if (near && !b.winter) for (let i = 0; i < 10; i++) {
    const a = i * 2.39;
    const y = 2.4 + (i % 4) * 0.35;
    const p = aufKrone(krone, a, y, 0.04);
    if (p) b.F.ball(p[0], y, p[1], 0.11, PAL.red, { ws: 5, hs: 3 });
  }
  return { w: 3.4, d: 3.4, h: 4.4, r: 1.7 };
});
// Palme (Süden): gebogener, geringelter Stamm, hängende Wedel, ein paar Nüsse
prop('treePalme', 'tree', (b) => {
  const { F } = b;
  const near = b.lod === 0;
  grate(b);
  const h = 6.4;
  const lean = 0.35;
  const pts = [[0, 0], [lean * 0.3, h * 0.5], [lean, h]];
  for (let i = 0; i + 1 < pts.length; i++) F.rod([pts[i][0], pts[i][1], 0], [pts[i + 1][0], pts[i + 1][1], 0], 0.2 - i * 0.04, 0xa08362, { seg: 6, r1: 0.16 - i * 0.03 });
  if (near) for (let k = 1; k < 8; k++) {
    const t = k / 8;
    F.cyl(lean * t * t, h * t, 0, 0.2 - t * 0.06, 0.2 - t * 0.06, 0.06, 0x8a6e50, { seg: 6 });
  }
  const n = near ? 8 : 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.3;
    b.xf([lean, h, 0], [0, a, 0], 1, () => b.xf([0, 0, 0], [-0.3 - (i % 2) * 0.25, 0, 0], 0.62, () => b.organisch(() => {
      F.quad([-0.05, 0, 0], [0.05, 0, 0], [0.55, -0.35, 2.0], [-0.55, -0.35, 2.0], 0x5f9a4a, { flat: false });
      F.quad([-0.55, -0.35, 2.0], [0.55, -0.35, 2.0], [0.05, 0, 0], [-0.05, 0, 0], 0x4f8a3e);
      F.quad([-0.55, -0.35, 2.0], [0.55, -0.35, 2.0], [0.12, -1.2, 3.1], [-0.12, -1.2, 3.1], 0x5f9a4a);
      F.quad([0.12, -1.2, 3.1], [0.55, -0.35, 2.0], [-0.55, -0.35, 2.0], [-0.12, -1.2, 3.1], 0x4f8a3e);
    }, NADEL)));
  }
  if (near) for (let i = 0; i < 3; i++) F.ball(lean + Math.cos(i * 2.1) * 0.2, h - 0.22, Math.sin(i * 2.1) * 0.2, 0.13, 0x7a5a3a, { ws: 6, hs: 3 });
  return { w: 4.0, d: 4.0, h: h + 0.6, r: 2.0 };
});

prop('streetTree', 'tree', (b) => streetTree(b, PAL.crown[1], false), { tints: [0xffffff] });
prop('streetTree2', 'tree', (b) => streetTree(b, PAL.crown[0], false));
prop('streetTreeTall', 'tree', (b) => streetTree(b, PAL.conifer[0], true));
// Bäume auf Rasen (Rastanlage, Parks): ohne Gitter, mit kräftigerer Krone; Fichte für Baumgürtel
// (Bäume auf Rasen mit Bodenfleck um den Stamm; die Straßenbäume stehen in ihrer dunklen Baumscheibe)
prop('parkTree', 'tree', (b) => {
  ballTree(b, 0, 0, 0, 2.3, 6.8, PAL.crown[1]);
  return { w: 4.8, d: 4.8, h: 7.3, r: 2.4, fleck: [1.5, 1.5] };
});
prop('parkTree2', 'tree', (b) => {
  ballTree(b, 0, 0, 0, 2.0, 5.9, PAL.crown[3]);
  return { w: 4.2, d: 4.2, h: 6.3, r: 2.1, fleck: [1.5, 1.5] };
});
prop('spruce', 'tree', (b) => {
  spruce(b, 0, 0, 0, 2.3, 8.5);
  return { w: 4.6, d: 4.6, h: 8.5, r: 2.3, fleck: [1.4, 1.4] };
});

// Dieselben Arten auf Rasen (Vorstädte: vorstadt-plan.js): ohne Baumscheibe und Gitter, mit Bodenfleck um den Stamm
for (const name of ['treeLinde', 'treeKastanie', 'treePlatane', 'treeKugel', 'treeBirke', 'treeKiefer', 'treeObst', 'treePalme', 'streetTree', 'streetTree2', 'streetTreeTall']) {
  const { make, tints } = defs[name];
  prop(name + 'Wiese', 'tree', (b) => {
    b.wiese = true;
    return { ...make(b), fleck: [1.5, 1.5] };
  }, { tints });
  // (im Ort steht sie für denselben Baum mit Scheibe: Die Zufallsfolge des Spiels bleibt, wie sie ist)
  defs[name + 'Wiese'].statt = name;
}

function buegel(b) {
  // (die Bügel stehen quer vor und hinter dem Stamm, beide Enden im Boden. Bis zum 22.12.2026 lagen sie um 90° gekippt:
  // ein Ende unter der Straße, das andere offen in der Luft – Code-Audit 11, R62-L4)
  if (!b.lod && !b.wiese) for (const s of [-1, 1]) b.xf([0, 0, s * 0.62], [0, Math.PI / 2, Math.PI / 2], 1, () => b.F.torus(0, 0, 0, 0.45, 0.035, POLE, { seg: 6, tube: 4, a0: 0, a1: Math.PI }));
}

// Der Standort und die Baumscheibe gehören zum Ortsplan. Nur das Holz
// oberhalb davon wechselt. Immergrüne Bäume behalten ihre normale Form.
const ORTSBAUM = {
  treeLinde: 'buche', treeKastanie: 'decid', treePlatane: 'decid', treeKugel: 'obst',
  treeBirke: 'birke', treeObst: 'obst', streetTree: 'decid', streetTree2: 'buche',
  streetTreeTall: 'saeule', parkTree: 'buche', parkTree2: 'decid',
};
const kahl = new WeakMap();
// Die Rosskastanie blüht je nach Wetter von Ende April bis Anfang Juni (de.wikipedia.org/wiki/Gewöhnliche_Rosskastanie), im
// Spiel den ganzen Mai: Es zählt der Tag, nach dem sich der Ort richtet. Ohne gestellten Tag blüht nichts.
const bluehend = new WeakMap();
const kastanienbluete = () => heute() !== null && new Date(heute()).getMonth() === 4;
// Bausteine mit eigener Form je Laub (info.laubform, rest.js): eine kahle und eine bunte, jede nur einmal.
const laubformen = new WeakMap();
function laubform(g, far, laub) {
  const art = laub.buche < 0.5 ? 'kahl' : laub.bunt >= 0.5 ? 'bunt' : null;
  if (!art) return g;
  if (!laubformen.has(g)) laubformen.set(g, {});
  return laubformen.get(g)[art] ??= ohneWurf(() => {
    const b = new Bau({ lod: far ? 1 : 0, fade: 2.4, low: 0.8 });
    b.ortslaub = laub;
    g.info.laubform(b);
    return b.done(g.info);
  });
}
export function ortsbaum(g, it, far, laub) {
  if (laub && g?.info?.laubform) return laubform(g, far, laub);
  if (!laub || g?.info?.kind !== 'tree') return g;
  const name = it.name.replace(/Wiese$/, '');
  const art = ORTSBAUM[name];
  if (!art) return g;
  const anteil = name === 'treeObst' ? laub.obst : name === 'treeBirke' ? laub.birke : laub.buche;
  // Ein festes Los aus der Position vermeidet zusätzliche Würfe im Stream.
  const wert = it.x * 0.3767 + it.z * 0.2414;
  if (wert - Math.floor(wert) < anteil) {
    if (name !== 'treeKastanie' || far || !kastanienbluete()) return g;
    if (!bluehend.has(g)) bluehend.set(g, ohneWurf(() => {
      const b = new Bau({ lod: 0, fade: 1.2, low: 0.82 });
      b.wiese = name !== it.name;
      kastanie(b, true);
      return b.done(g.info);
    }));
    return bluehend.get(g);
  }
  if (!kahl.has(g)) kahl.set(g, ohneWurf(() => {
    const b = new Bau({ lod: far ? 1 : 0, fade: 1.2, low: 0.82 });
    b.wiese = name !== it.name || name.startsWith('park');
    grate(b);
    if (name.startsWith('streetTree')) buegel(b);
    kahlerBaum(b, art, g.info.r, g.info.h);
    return b.done(g.info);
  }));
  return kahl.get(g);
}

// --- Markt ---------------------------------------------------------------------------------------------------------
/** Marktstand 3 × 2 m: Tisch, vier Stangen, gestreiftes Dach (Streifen in der Instanzfarbe), Ware nach goods. */
function stall(b, goods) {
  const { F, T } = b;
  const near = b.lod === 0;
  const w = 3.0;
  const d = 2.0;
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) F.cyl((x * w) / 2 - x * 0.08, 0, (z * d) / 2 - z * 0.08, 0.04, 0.04, 2.42, CITY.woodDark, { seg: 6 });
  F.rbox(0, 0.78, 0.2, w - 0.1, 0.08, d * 0.62, 0.04, CITY.wood, { seg: 2 });
  F.rbox(0, 0, 0.2, w - 0.2, 0.78, d * 0.6, 0.04, mix(CITY.wood, 0xffffff, 0.15), { seg: 2, prof: [[0, 0], [0, 0.78]], top: false, ks: [0.8, 1] });
  // Satteldach aus Stoff, Streifen quer, Volant vorn (von beiden Seiten: von hinten sieht man seine Innenseite)
  const n = near ? 7 : 3;
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 - 0.15 + ((w + 0.3) * i) / n;
    const x1 = -w / 2 - 0.15 + ((w + 0.3) * (i + 1)) / n;
    const part = i % 2 ? b.F : T;
    const c = i % 2 ? PAL.frame : 0xffffff;
    b.dach(() => {
      part.quad([x0, 2.35, d / 2 + 0.2], [x1, 2.35, d / 2 + 0.2], [x1, 2.75, 0], [x0, 2.75, 0], c);
      part.quad([x0, 2.75, 0], [x1, 2.75, 0], [x1, 2.35, -d / 2 - 0.2], [x0, 2.35, -d / 2 - 0.2], c, { k: 0.9 });
    }, STOFFDACH);
    part.quad([x0, 2.12, d / 2 + 0.2], [x1, 2.12, d / 2 + 0.2], [x1, 2.35, d / 2 + 0.2], [x0, 2.35, d / 2 + 0.2], c, { k: 0.95, beide: true });
  }
  // Untersicht und Giebel
  F.quad([-w / 2 - 0.15, 2.35, -d / 2 - 0.2], [w / 2 + 0.15, 2.35, -d / 2 - 0.2], [w / 2 + 0.15, 2.74, 0], [-w / 2 - 0.15, 2.74, 0], 0xf3ead8, { k: 0.8 });
  F.quad([-w / 2 - 0.15, 2.74, 0], [w / 2 + 0.15, 2.74, 0], [w / 2 + 0.15, 2.35, d / 2 + 0.2], [-w / 2 - 0.15, 2.35, d / 2 + 0.2], 0xf3ead8, { k: 0.8 });
  for (const s of [-1, 1]) {
    const x = (s * (w + 0.3)) / 2;
    const tri = [[x, 2.35, d / 2 + 0.2], [x, 2.75, 0], [x, 2.35, -d / 2 - 0.2]];
    // (Giebel von beiden Seiten: Wer unter oder vor dem Stand steht, sieht ihre Innenseite)
    if (s > 0) T.tri(tri[0], tri[2], tri[1], 0xffffff, { k: 0.85, beide: true });
    else T.tri(tri[0], tri[1], tri[2], 0xffffff, { k: 0.85, beide: true });
  }
  if (!near) return;
  goods(b);
}
const crates = (cols) => (b) => {
  for (let i = 0; i < 4; i++) {
    const x = -1.05 + i * 0.7;
    b.F.frust(x, 0.86, 0.32, 0.56, 0.42, 0.62, 0.48, 0.16, CITY.wood, { skip: 'b' });
    // Obst ist rund (keine Blüten, parts.js blossom), der Salat hat Blätter (citycore.js LAUB)
    for (let k = 0; k < 6; k++) b.F.ball(x - 0.18 + (k % 3) * 0.18, 1.04, 0.22 + Math.floor(k / 3) * 0.2, 0.1, cols[i % cols.length], { ws: 8, hs: 4, sy: 0.82 });
  }
};
prop('stallFruit', 'market', (b) => {
  stall(b, crates([PAL.red, PAL.orange, PAL.signYellow, CITY.leaf]));
  return { w: 3.4, d: 2.5, h: 2.8 };
}, { tints: [PAL.awning[0], PAL.awning[1], PAL.awning[2], PAL.awning[3]] });
prop('stallFlowers', 'market', (b) => {
  stall(b, (bb) => {
    for (let i = 0; i < 5; i++) {
      const x = -1.15 + i * 0.58;
      bb.F.cyl(x, 0.86, 0.3, 0.16, 0.2, 0.3, [PAL.darkMetal, CITY.woodDark][i % 2], { seg: 8 });
      // in jedem Eimer ein Strauß in zwei Farben
      const cols = [PAL.red, 0xf4a6c0, PAL.signYellow, 0xb07cc6, PAL.frame];
      strauss(bb, x, 1.14, 0.3, 0.22, 0.16, [cols[i], cols[(i + 2) % 5]], 7, 0.08);
    }
  });
  return { w: 3.4, d: 2.5, h: 2.8 };
}, { tints: [PAL.awning[2], PAL.awning[3], 0xf4a6c0] });
prop('stallBakery', 'market', (b) => {
  stall(b, (bb) => {
    for (let i = 0; i < 6; i++) {
      const x = -1.1 + i * 0.44;
      bb.F.ball(x, 0.92, 0.25, 0.15, CITY.sandDark, { ws: 8, hs: 4, sy: 0.6 });
      bb.F.ball(x + 0.1, 0.92, 0.55, 0.1, mix(CITY.sandDark, 0x8a5a3c, 0.4), { ws: 7, hs: 4, sy: 0.7 });
    }
    // Brezel als Zeichen über dem Tisch, an zwei Fäden unter dem Dach
    for (const s of [-1, 1]) bb.F.rod([s * 0.12, 2.18, 1.05], [s * 0.12, 2.395, 1.05], 0.008, CITY.ink, { seg: 3 });
    bb.xf([0, 2.0, 1.05], [Math.PI / 2, 0, 0], 1, () => bb.F.torus(0, 0, 0, 0.2, 0.05, 0xb8703c, { seg: 14, tube: 5 }));
  });
  return { w: 3.4, d: 2.5, h: 2.8 };
}, { tints: [PAL.awning[3], PAL.awning[0]] });
prop('cafeSet', 'market', (b) => {
  const { F, T } = b;
  const near = b.lod === 0;
  // Sonnenschirm (Instanzfarbe), runder Tisch, zwei Stühle
  F.cyl(0, 0, 0, 0.22, 0.22, 0.06, IRON, { seg: 10 });
  F.cyl(0, 0.06, 0, 0.03, 0.03, 2.44, PAL.frame, { seg: 6 });
  const n = near ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const e = ((i + 1) / n) * TAU;
    const R1 = 1.4;
    const part = i % 2 ? F : T;
    const c = i % 2 ? PAL.frame : 0xffffff;
    part.tri([0, 2.5, 0], [Math.sin(a) * R1, 2.12, Math.cos(a) * R1], [Math.sin(e) * R1, 2.12, Math.cos(e) * R1], c);
    part.tri([0, 2.49, 0], [Math.sin(e) * R1, 2.11, Math.cos(e) * R1], [Math.sin(a) * R1, 2.11, Math.cos(a) * R1], c, { k: 0.75 });
    part.quad([Math.sin(a) * R1, 2.12, Math.cos(a) * R1], [Math.sin(e) * R1, 2.12, Math.cos(e) * R1], [Math.sin(e) * R1, 1.98, Math.cos(e) * R1], [Math.sin(a) * R1, 1.98, Math.cos(a) * R1], c, { k: 0.9 });
    part.quad([Math.sin(e) * R1, 2.12, Math.cos(e) * R1], [Math.sin(a) * R1, 2.12, Math.cos(a) * R1], [Math.sin(a) * R1, 1.98, Math.cos(a) * R1], [Math.sin(e) * R1, 1.98, Math.cos(e) * R1], c, { k: 0.7 });
  }
  F.ball(0, 2.5, 0, 0.05, PAL.frame, { ws: 6, hs: 3 });
  F.lathe(0.0, 0, 0.0, [[0.25, 0], [0.04, 0.05], [0.04, 0.72], [0.38, 0.74], [0.38, 0.77], [0, 0.78]], POLE, { seg: near ? 14 : 8 });
  for (const s of [-1, 1]) {
    b.at(s * 0.68, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, () => {
      for (const [x, z] of [[-0.18, 0.18], [0.18, 0.18], [-0.18, -0.18], [0.18, -0.18]]) F.cyl(x, 0, z, 0.02, 0.02, 0.45, IRON, { seg: 4 });
      F.rbox(0, 0.45, 0, 0.44, 0.05, 0.42, 0.04, CITY.wood, { seg: 2 });
      F.rbox(0, 0.5, -0.19, 0.44, 0.42, 0.04, 0.02, CITY.wood, { seg: 2 });
    });
  }
  if (near) {
    F.lathe(0.1, 0.78, 0.05, [[0.04, 0], [0.05, 0.08], [0.04, 0.09]], PAL.frame, { seg: 8 });
    F.lathe(-0.12, 0.78, -0.06, [[0.035, 0], [0.04, 0.12], [0.01, 0.13]], 0xfff3d6, { seg: 8 });
  }
  return { w: 2.9, d: 2.9, h: 2.55, r: 1.45 };
}, { tints: [PAL.awning[0], PAL.awning[1], PAL.awning[2], PAL.awning[3]] });

// --- Weihnachtsmarkt (weihnachtsmarkt.js) ----------------------------------------------------------------------------
weihnachtsmarkt(prop);
weihnachtsschmuck(prop);

// --- Rummel --------------------------------------------------------------------------------------------------------
prop('snackBooth', 'fair', (b) => {
  const { F, G, T, L } = b;
  const near = b.lod === 0;
  const w = 4.2;
  const d = 2.6;
  T.rbox(0, 0, -d / 2, w, 2.4, d, 0.25, 0xffffff, { seg: 3, prof: [[0, 0], [0, 2.4]], top: false, ks: [0.86, 1] });
  F.rbox(0, 2.4, -d / 2, w + 0.3, 0.25, d + 0.3, 0.3, PAL.frame, { seg: 3, bottom: true });
  // Klappe, Theke, Schild mit Zuckerwatte-Wolke
  G.rect(0, 1.0, 0.004, w - 0.8, 1.15, mix(CITY.ink, PAL.glassDark, 0.3));
  F.rbox(0, 0.95, 0.15, w - 0.6, 0.08, 0.4, 0.04, PAL.frame, { seg: 2 });
  b.xf([0, 2.3, 0.1], [-0.9, 0, 0], 1, () => T.box(0, 0, 0, w - 0.6, 0.05, 1.0, 0xffffff, { k: 0.95 }));
  F.rbox(0, 2.65, -0.2, 2.8, 0.9, 0.18, 0.2, PAL.signYellow, { seg: 3, prof: [[0, 0], [0, 0.9]] });
  G.sign(0, 2.72, -0.1, 2.5, 'cafe');
  if (near) {
    // die Lämpchen an der Außenseite der Klappe, dicht unter ihrem Rand (sie hingen frei davor)
    for (let i = 0; i < 10; i++) L.ball(-1.7 + i * 0.378, 2.6, 0.39, 0.05, [LIT.warm, LIT.red][i % 2], { ws: 5, hs: 3, flat: true });
    for (let i = 0; i < 3; i++) {
      F.cyl(-1.0 + i * 0.6, 1.03, 0.2, 0.012, 0.012, 0.3, PAL.frame, { seg: 4 });
      F.ball(-1.0 + i * 0.6, 1.4, 0.2, 0.13, 0xf4a6c0, { ws: 8, hs: 5 });
    }
  }
  return { w: w + 0.3, d: 3.4, h: 3.6 };
}, { tints: [0xf4a6c0, 0xd8ecf5, 0xffe1a8], shift: 1.3 });

/** Karussell: Bodenplatte, Mittelsäule, Dach; die Pferdchen sitzen in einem eigenen Knoten, der sich dreht. */
function carouselParts(b, ring) {
  const { F, T, L } = b;
  const near = b.lod === 0;
  const R = 4.2;
  if (!ring) {
    F.lathe(0, 0, 0, [[R + 0.2, 0], [R + 0.2, 0.3], [R, 0.4], [0, 0.4]], CITY.woodDark, { seg: near ? 32 : 14, ks: [0.75, 0.9, 1, 1] });
    F.cyl(0, 0.4, 0, 0.55, 0.55, 3.4, PAL.frame, { seg: near ? 16 : 8, top: false });
    // Dach: Zeltkegel in zwölf Bahnen, Volant (von beiden Seiten: von unten sieht man seine Innenseite), Spitze mit Fahne
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const e = ((i + 1) / n) * TAU;
      const part = i % 2 ? F : T;
      const c = i % 2 ? PAL.frame : 0xffffff;
      part.tri([0, 6.2, 0], [Math.sin(a) * (R + 0.4), 4.0, Math.cos(a) * (R + 0.4)], [Math.sin(e) * (R + 0.4), 4.0, Math.cos(e) * (R + 0.4)], c, { g: [0.9, 1.05], gy: [4, 6.2] });
      part.quad([Math.sin(a) * (R + 0.4), 4.0, Math.cos(a) * (R + 0.4)], [Math.sin(e) * (R + 0.4), 4.0, Math.cos(e) * (R + 0.4)], [Math.sin(e) * (R + 0.4), 3.55, Math.cos(e) * (R + 0.4)], [Math.sin(a) * (R + 0.4), 3.55, Math.cos(a) * (R + 0.4)], c, { k: 0.92, beide: true });
    }
    b.xf([0, 3.56, 0], [Math.PI, 0, 0], 1, () => F.disc(0, 0, 0, R + 0.4, 0xf3ead8, { up: true, seg: n, k: 0.8 }));
    F.cyl(0, 6.15, 0, 0.04, 0.03, 0.9, PAL.steel, { seg: 5 });
    F.quad([0.03, 6.75, 0], [0.75, 6.65, 0], [0.75, 6.95, 0], [0.03, 7.0, 0], PAL.red);
    F.quad([0.75, 6.65, 0], [0.03, 6.75, 0], [0.03, 7.0, 0], [0.75, 6.95, 0], PAL.red, { k: 0.85 });
    // Lämpchen am Volant. Er hat zwölf Ecken: Auf einem Kreis hing jedes zweite 13 cm davor
    const rand = (a) => ((R + 0.4) * Math.cos(Math.PI / n)) / Math.cos((a % (TAU / n)) - Math.PI / n) + 0.02;
    if (near) for (let i = 0; i < 24; i++) L.ball(Math.sin((i / 24) * TAU) * rand((i / 24) * TAU), 3.6, Math.cos((i / 24) * TAU) * rand((i / 24) * TAU), 0.06, [LIT.warm, LIT.red, LIT.warm, LIT.green][i % 4], { ws: 5, hs: 3, flat: true });
    return;
  }
  // Drehender Teil: Stangen und Pferdchen
  const cols = [0xf4a6c0, 0xd8ecf5, 0xffe1a8, 0xe6f2d5, 0xffffff, 0xb07cc6];
  const n = near ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const x = Math.sin(a) * (R - 0.9);
    const z = Math.cos(a) * (R - 0.9);
    F.cyl(x, 0.4, z, 0.035, 0.035, 3.15, CITY.gold, { seg: 6, top: false });
    b.at(x, 1.1 + (i % 2) * 0.35, z, a + Math.PI / 2, () => {
      const c = cols[i % cols.length];
      F.ball(0, 0, 0, 0.36, c, { ws: 9, hs: 6, sz: 1.6, sy: 0.85 });
      F.ball(0, 0.36, 0.5, 0.2, c, { ws: 8, hs: 5, sz: 1.3 });
      F.cyl(0, 0.0, 0.42, 0.1, 0.12, 0.38, c, { seg: 6 });
      for (const [lx, lz] of [[-0.15, 0.35], [0.15, 0.35], [-0.15, -0.35], [0.15, -0.35]]) F.cyl(lx, -0.62, lz, 0.05, 0.06, 0.6, c, { seg: 5 });
      F.ball(0, 0.32, 0.1, 0.14, PAL.red, { ws: 7, hs: 4, sy: 0.4, sz: 1.4 });
      if (near) for (const s of [-1, 1]) F.ball(s * 0.12, 0.44, 0.62, 0.035, CITY.ink, { ws: 5, hs: 3 });
    });
  }
}
prop('carousel', 'fair', (b) => {
  carouselParts(b, false);
  carouselParts(b, true);
  return { w: 9.2, d: 9.2, h: 7.0, r: 4.6 };
}, { tints: [PAL.red, 0x3f8fd0, 0xf4a6c0] });

/** Farben der Gondeln am Riesenrad. */
const GONDELN = [0xe5483a, 0x3f8fd0, 0xf2b632, 0x4fae6a, 0xf4a6c0, 0xfdfbf5, 0x6b7fa8, 0xb07cc6];
/** Riesenrad: zwei Stützen-Böcke, Nabe; Speichen und Gondeln drehen sich (Gondeln bleiben senkrecht). */
const WHEEL = { R: 9, y: 11, n: 12 };
function ferrisFrame(b) {
  const { F } = b;
  const near = b.lod === 0;
  F.rbox(0, 0, 0, 7.5, 0.6, 3.6, 0.3, PAL.stone, { seg: 2, prof: [[0, 0], [0, 0.6]] });
  for (const s of [-1, 1]) {
    for (const x of [-3.2, 3.2]) F.rod([x, 0.6, s * 1.4], [0, WHEEL.y, s * 0.7], 0.16, PAL.frame, { seg: near ? 8 : 5 });
  }
  b.xf([0, WHEEL.y, 0], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, -0.9, 0, 0.32, 0.32, 1.8, PAL.steel, { seg: 10, bottom: true }));
  // Kassenhäuschen
  F.rbox(4.8, 0, 0.6, 1.6, 2.2, 1.4, 0.2, PAL.red, { seg: 3, prof: [[0, 0], [0, 2.2]] });
  F.lathe(4.8, 2.2, 0.6, [[1.1, 0], [0.1, 0.8]], PAL.frame, { seg: 4, a0: Math.PI / 4, a1: Math.PI / 4 + TAU, facet: true });
  b.G.sign(4.8, 1.3, 1.31, 1.2, 'y:ticket');
}
function ferrisWheel(b) {
  const { F, L } = b;
  const near = b.lod === 0;
  const { R, n } = WHEEL;
  // Kränze und Speichen (in der Ebene z = ±0,6), Lichter auf dem Außenkranz
  for (const z of [-0.6, 0.6]) {
    b.xf([0, 0, z], [Math.PI / 2, 0, 0], 1, () => {
      F.torus(0, 0, 0, R, 0.09, PAL.frame, { seg: near ? 40 : 20, tube: 5 });
      F.torus(0, 0, 0, R * 0.55, 0.06, PAL.frame, { seg: near ? 28 : 14, tube: 4 });
    });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      F.rod([0, 0, z], [Math.sin(a) * R, Math.cos(a) * R, z], 0.05, PAL.frame, { seg: 5 });
    }
  }
  if (near) for (let i = 0; i < n * 3; i++) {
    const a = (i / (n * 3)) * TAU;
    L.ball(Math.sin(a) * (R + 0.1), Math.cos(a) * (R + 0.1), 0.7, 0.07, [LIT.warm, LIT.red, LIT.amber][i % 3], { ws: 5, hs: 3, flat: true });
  }
}
/** Eine Gondel, hängt am Ursprung (Aufhängung), Instanzfarbe = Dachfarbe. */
function gondola(b) {
  const { F, T, G } = b;
  F.cyl(0, -0.5, 0, 0.04, 0.04, 0.5, PAL.steel, { seg: 5 });
  T.lathe(0, -0.72, 0, [[0.8, 0], [0.75, 0.08], [0.05, 0.24]], 0xffffff, { seg: 10, bottom: true });
  F.lathe(0, -1.9, 0, [[0.55, 0], [0.7, 0.12], [0.72, 0.55], [0.7, 0.6]], PAL.frame, { seg: 10, bottom: true, top: false, ks: [0.8, 0.95, 1, 1] });
  G.lathe(0, -1.3, 0, [[0.7, 0], [0.72, 0.55]], mix(PAL.glass, 0xffffff, 0.3), { seg: 10, top: false });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    F.cyl(Math.sin(a) * 0.68, -1.3, Math.cos(a) * 0.68, 0.035, 0.035, 0.6, PAL.frame, { seg: 4 });
  }
}

// --- Laden, Bahnübergang, Baustelle, Wertstoffe, Blitzer -----------------------------------------------------------
prop('chargePillar', 'charge', (b) => {
  const { F, G } = b;
  const near = b.lod === 0;
  F.rbox(0, 0, 0, 0.9, 0.14, 0.6, 0.12, PAL.curb, { seg: 2 });
  F.rbox(0, 0.14, 0, 0.5, 1.7, 0.34, 0.12, PAL.frame, { seg: 3, prof: [[0, 0], [0, 1.6], [0.04, 1.7]], ks: [0.86, 1, 1.05] });
  G.rect(0, 1.1, 0.171, 0.34, 0.42, CITY.ink);
  G.sign(0, 1.16, 0.172, 0.28, 'y:charge');
  G.rect(0, 0.36, 0.171, 0.5, 0.14, PAL.signGreen);
  if (near) {
    F.rod([0.26, 1.25, 0.02], [0.4, 0.8, 0.12], 0.025, CITY.ink, { seg: 5 });
    F.rod([0.4, 0.8, 0.12], [0.3, 0.45, 0.06], 0.025, CITY.ink, { seg: 5 });
    F.rbox(0.27, 1.22, 0.02, 0.08, 0.14, 0.08, 0.02, CITY.ink, { seg: 2 });
  }
  return { w: 0.9, d: 0.6, h: 1.9 };
});
prop('chargeCanopy', 'charge', (b) => {
  const { F, G } = b;
  const near = b.lod === 0;
  const w = 10;
  const d = 6;
  // leicht geneigtes Dach mit Solarfeldern auf vier runden Stützen, darunter vier Säulen
  for (const x of [-3.6, 3.6]) for (const z of [-2.1, 2.1]) F.cyl(x, 0, -d / 2 + z, 0.14, 0.12, 3.71 - z * 0.05, PAL.frame, { seg: near ? 10 : 6 });
  b.xf([0, 3.7, -d / 2], [0.05, 0, 0], 1, () => {
    F.rbox(0, 0, 0, w, 0.3, d, 0.3, PAL.frame, { seg: 3, bottom: true });
    for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) G.box(-4 + i * 2, 0.3, -1.9 + k * 1.9, 1.85, 0.04, 1.75, mix(PAL.glassDark, CITY.ink, 0.3));
    F.box(0, -0.06, d / 2 - 0.02, w - 0.6, 0.37, 0.1, PAL.signGreen);
  });
  for (let i = 0; i < 4; i++) {
    const x = -3.75 + i * 2.5;
    b.at(x, 0, -d / 2 - 0.2, 0, () => {
      F.rbox(0, 0, 0, 0.7, 0.14, 0.5, 0.1, PAL.curb, { seg: 2 });
      F.rbox(0, 0.14, 0, 0.42, 1.55, 0.3, 0.1, PAL.frame, { seg: 3, prof: [[0, 0], [0, 1.55]] });
      G.rect(0, 1.0, 0.151, 0.3, 0.36, CITY.ink);
      G.sign(0, 1.05, 0.152, 0.24, 'y:charge');
    });
  }
  return { w, d, h: 4.2 };
}, { shift: 3 });
prop('levelCrossing', 'rail', (b) => {
  const { F, G, L } = b;
  const near = b.lod === 0;
  // Gleisstück quer (6 m), Schwellen, Andreaskreuz mit Warnlicht, Schranke (oben)
  for (let i = 0; i < 10; i++) F.box(-2.7 + i * 0.6, 0, -2.5, 0.26, 0.12, 2.6, CITY.woodDark);
  for (const z of [-3.22, -1.78]) F.box(0, 0.12, z, 6.2, 0.14, 0.09, PAL.steel, { g: [0.8, 1.1] });
  post(b, -0.8, 0, 2.6, 0.06, POLE);
  b.at(-0.8, 0, 0.07, 0, () => {
    for (const s of [-1, 1]) b.xf([0, 2.2, 0], [0, 0, s * 0.62], 1, () => {
      F.rbox(0, -0.55, 0, 0.16, 1.1, 0.04, 0.03, PAL.frame, { seg: 2, prof: [[0, 0], [0, 1.1]] });
      for (let i = 0; i < 3; i++) G.rect(0, -0.5 + i * 0.36, 0.022, 0.14, 0.16, PAL.red);
    });
    F.rbox(0, 1.25, 0, 0.36, 0.36, 0.12, 0.06, CITY.ink, { seg: 2 });
    L.disc(0, 1.43, 0.065, 0.12, LIT.red, { seg: near ? 14 : 8, flat: true });
  });
  // Schrankenbaum, aufgerichtet
  F.rbox(0.6, 0, -0.2, 0.42, 1.1, 0.42, 0.08, PAL.frame, { seg: 2, prof: [[0, 0], [0, 1.1]] });
  stripes(b, [0.6, 1.0, -0.2], [0.75, 6.8, -0.2], 0.07, [PAL.red, PAL.frame], 0.55);
  return { w: 6.2, d: 4.0, h: 6.9 };
}, { shift: 1.9 });
prop('barrier', 'work', (b) => {
  const { F } = b;
  for (const s of [-1, 1]) {
    F.rbox(s * 0.85, 0, 0, 0.3, 0.06, 0.55, 0.05, CITY.ink, { seg: 2 });
    F.cyl(s * 0.85, 0.06, 0, 0.03, 0.03, 0.9, PAL.frame, { seg: 6 });
  }
  b.at(0, 0.62, 0.035, 0, () => {
    F.rbox(0, 0, 0, 1.9, 0.26, 0.04, 0.03, PAL.frame, { seg: 2, prof: [[0, 0], [0, 0.26]] });
    for (let i = 0; i < 5; i++) b.G.quad([-0.88 + i * 0.36, 0.025, 0.022], [-0.7 + i * 0.36, 0.025, 0.022], [-0.52 + i * 0.36, 0.235, 0.022], [-0.7 + i * 0.36, 0.235, 0.022], PAL.red);
  });
  F.ball(-0.85, 0.98, 0, 0.08, PAL.orange, { ws: 8, hs: 5 });
  return { w: 2.0, d: 0.6, h: 1.06 };
});
prop('cone', 'work', (b) => {
  const { F, G } = b;
  F.rbox(0, 0, 0, 0.42, 0.04, 0.42, 0.06, CITY.ink, { seg: 2 });
  F.lathe(0, 0.04, 0, [[0.17, 0], [0.12, 0.25], [0.085, 0.42], [0.03, 0.66], [0.02, 0.68]], PAL.orange, { seg: b.lod > 0 ? 6 : 14, ks: [0.85, 0.95, 1, 1.05, 1] });
  G.lathe(0, 0.32, 0, [[0.112, 0], [0.093, 0.13]], PAL.frame, { seg: b.lod > 0 ? 6 : 14, top: false });
  return { w: 0.42, d: 0.42, h: 0.72 };
});
prop('bake', 'work', (b) => {
  const { F, G } = b;
  F.rbox(0, 0, 0, 0.5, 0.08, 0.5, 0.06, CITY.ink, { seg: 2 });
  F.rbox(0, 0.08, 0, 0.26, 1.1, 0.06, 0.03, PAL.frame, { seg: 2, prof: [[0, 0], [0, 1.1]] });
  for (let i = 0; i < 4; i++) G.quad([-0.12, 0.18 + i * 0.26, 0.031], [0.12, 0.3 + i * 0.26, 0.031], [0.12, 0.42 + i * 0.26, 0.031], [-0.12, 0.3 + i * 0.26, 0.031], PAL.red);
  for (const s of [0, Math.PI]) b.at(0, 0, 0, s, () => b.L.disc(0, 1.12, 0.032, 0.06, LIT.amber, { seg: 10, flat: true }));
  return { w: 0.5, d: 0.5, h: 1.2 };
});
prop('recycling', 'small', (b) => {
  const { F, G } = b;
  const near = b.lod === 0;
  F.rbox(0, 0, -0.7, 5.4, 0.08, 1.8, 0.2, PAL.sidewalk, { seg: 2 });
  const cont = [['y:glass', 0x4fae6a], ['y:glass', 0x4fae6a], ['y:paper', 0x3f8fd0]];
  cont.forEach(([key, col], i) => {
    const x = -1.7 + i * 1.7;
    F.rbox(x, 0.08, -0.7, 1.4, 1.5, 1.4, 0.28, col, { seg: 3, prof: [[0, 0], [0, 1.25], [0.12, 1.45], [0.35, 1.5]], ks: [0.8, 1, 1.04, 1.04] });
    F.cyl(x, 1.58, -0.7, 0.12, 0.1, 0.22, mix(col, 0x000000, 0.25), { seg: 8 });
    F.torus(x, 1.82, -0.7, 0.12, 0.035, POLE, { seg: 10, tube: 4 });
    G.sign(x, 0.35, 0.002, 0.7, key); // Unter dem Einwurf, damit sich die Flächen nicht überlagern
    if (near) b.xf([x, 1.25, -0.0], [0, 0, 0], 1, () => F.disc(0, 0, 0.002, 0.11, CITY.ink, { seg: 12 }));
  });
  return { w: 5.4, d: 1.8, h: 1.95 };
}, { shift: 0.7 });
prop('speedCamera', 'signal', (b) => {
  const { F, G } = b;
  F.rbox(0, 0, 0, 0.7, 0.12, 0.7, 0.1, PAL.stone, { seg: 2 });
  F.rbox(0, 0.12, 0, 0.46, 3.1, 0.46, 0.14, mix(PAL.steel, 0xffffff, 0.2), { seg: 3, prof: [[0, 0], [0, 3.0], [0.06, 3.1]], ks: [0.86, 1, 1.04] });
  for (const y of [1.0, 2.1]) {
    F.rbox(0, y, 0.2, 0.32, 0.4, 0.1, 0.06, CITY.ink, { seg: 2, prof: [[0, 0], [0, 0.4]] });
    G.disc(0, y + 0.2, 0.252, 0.1, mix(PAL.glassDark, 0x000000, 0.4), { seg: 12 });
  }
  G.rect(0, 2.75, 0.231, 0.3, 0.2, PAL.signYellow);
  return { w: 0.7, d: 0.7, h: 3.25 };
});

// --- Pfosten für Textschilder (Instanz-Geometrie ohne Text) --------------------------------------------------------
prop('signPosts', 'sign', (b) => {
  for (const x of [-0.75, 0.75]) post(b, x, 0, 2.2, 0.045, POLE);
  return { w: 2.0, d: 0.2, h: 2.25 };
});

// --- Geparkte Wagen ------------------------------------------------------------------------------------------------
/**
 * Lacke geparkter Wagen, für den Plan eines Orts: Jeder steht so oft in der Liste, wie es sein Gewicht im Verkehr sagt
 * (models/vehicles.js COLORS). Nur Silber, Weiß, Grau und Graphit sind viel seltener als auf der Autobahn: Am Straßenrand
 * eines bunten Orts haben die meisten Wagen Farbe.
 */
const NEUTRAL = new Set([0xc3c8ce, 0x2b2e34, 0xf2f3f0, 0x6d747d]);
export const PARK_LACKE = COLORS.flatMap(([farbe, gewicht]) => new Array(Math.round(NEUTRAL.has(farbe) ? gewicht * 0.35 : gewicht)).fill(farbe));
/**
 * Ein geparkter Wagen: derselbe wie im Verkehr (models/autotypen.js), Front nach +z. Der Baustein selbst hat keine Flächen,
 * er sagt nur, welcher Wagen hier steht (info.wagen: Typ, Ort und Drehung im Baustein; ohne eigene Farbe in der des
 * Bausteins) und wie groß er ist. Gezeichnet werden alle Wagen eines Orts gemeinsam (standwagen.js). mehr(b, Höhe): was
 * noch auf ihm liegt.
 */
function geparkt(name, typ, o = {}, mehr = null) {
  prop(name, 'car', (b) => {
    const { L, half, H } = CAR_TYPES[typ];
    if (!b.lod) mehr?.(b, H);
    // (der weiche Bodenfleck reicht rundum über den Wagen hinaus, aber nicht über die Kante des Bordsteins, 1,15 m neben
    // seiner Mitte: kit/layout.js)
    return { w: 2 * half + 0.02, d: L + 0.12, h: H, fleck: [Math.min(2 * half + 0.42, 2.3), L + 0.8], wagen: [{ typ, x: 0, y: 0, z: 0, ry: Math.PI }] };
  }, { tints: PARK_LACKE, far: !!mehr, ...o });
}
geparkt('carSmall', 'klein');
geparkt('carCompact', 'kompakt');
geparkt('carSedan', 'limo');
geparkt('carEstate', 'kombi');
geparkt('carVan', 'suv');
geparkt('carSport', 'sport');
// (die Farbe eines Transporters bestimmt die Firma, die an ihm steht: standwagen.js)
geparkt('carDelivery', 'transporter', { tints: [0xf2f3f0] });
geparkt('carCamper', 'wohnmobil', { tints: [0xf4f4f0] });
// Der Wagen mit Surfbrett parkt nur in Küstenorten (Steckbrief x 'kueste', kit/layout.js): der Eigentümer 12.12., ein
// Surfbrett passt an die Küste (auch Miami), nicht nach Hanau. Zwei Querträger klemmen auf der Dachreling des SUV
// (models/gesicht.js), ganz auf dem Dach und nicht über der Frontscheibe, darauf liegt das Brett.
geparkt('carVanSurf', 'suv', {}, (b, top) => {
  const reling = top + 0.02; // Oberkante der Stäbe
  for (const z of [0.05, -1.13]) {
    b.F.box(0, reling + 0.005, z, 1.26, 0.035, 0.05, PAL.ink);
    for (const s of [-1, 1]) b.F.box(s * 0.622, reling - 0.03, z, 0.05, 0.065, 0.07, PAL.ink);
  }
  b.F.rbox(0, reling + 0.04, -0.51, 0.46, 0.06, 2.3, 0.23, PAL.signYellow, { seg: 4, bottom: true }); // aus dem Wagen schaut man von unten darauf
});

// --- Einzelstücke mit Text ------------------------------------------------------------------------------------------
const unique = (name, kind, info, build) => {
  defs[name] = { kind, info, build };
};
const keyOf = (o) => JSON.stringify(o);

unique('townSign', 'sign', { w: 2.0, d: 0.2, h: 2.25 }, (kit, o = {}) => {
  const g = compose(kit.core, [{ g: kit.geo('signPosts') }]);
  const W = 1.9;
  const H = 1.15;
  const t = { name: o.name ?? 'Erlensee', sub: o.sub ?? '' };
  panel(kit, g, 'ort:' + keyOf(t), W, H, 512, (c, w, h) => drawTownSign(c, w, h, t), 0, 1.6, 0.06);
  backPanel(kit, g, W, H, 0, 1.6, 0.06);
  g.userData.info = { w: 2.0, d: 0.2, h: 2.2, text: t.name };
  return g;
});
unique('townExit', 'sign', { w: 2.0, d: 0.2, h: 2.25 }, (kit, o = {}) => {
  const g = compose(kit.core, [{ g: kit.geo('signPosts') }]);
  const W = 1.9;
  const H = 1.15;
  const t = { name: o.name ?? 'Erlensee', next: o.next ?? '', exit: true };
  panel(kit, g, 'ende:' + keyOf(t), W, H, 512, (c, w, h) => drawTownSign(c, w, h, t), 0, 1.6, 0.06);
  backPanel(kit, g, W, H, 0, 1.6, 0.06);
  g.userData.info = { w: 2.0, d: 0.2, h: 2.2, text: t.name };
  return g;
});
// SkylineTV-LIVE-Stadt (modellstadt.js): der leere Sockel einer „entführten“ Figur (wie im Miniatur Wunderland).
// Steinsockel, oben nur noch die beiden Schuhe aus Bronze, vorn eine Messingtafel. Niedrig (unter 0,95 m), so verdeckt er
// keinen Brunnen
unique('figurEntfuehrt', 'small', { w: 0.62, d: 0.62, h: 0.9 }, (kit, o = {}) => {
  const b = new Bau();
  const { F } = b;
  const stone = 0xd8cfc0;
  const bronze = 0x7d6236;
  F.box(0, 0, 0, 0.62, 0.1, 0.62, mix(stone, 0x000000, 0.12));
  F.box(0, 0.1, 0, 0.5, 0.62, 0.5, stone, { g: [0.9, 1.02] });
  F.box(0, 0.72, 0, 0.58, 0.05, 0.58, mix(stone, 0xffffff, 0.15));
  // die Füße: zwei Schuhe und die abgebrochenen Knöchel
  for (const s of [-1, 1]) {
    F.rbox(s * 0.07, 0.77, 0.03, 0.08, 0.06, 0.17, 0.03, bronze, { seg: 2 });
    F.cyl(s * 0.07, 0.83, -0.01, 0.028, 0.032, 0.05, bronze, { seg: 8 });
  }
  const g = compose(kit.core, [{ g: b.done({}) }]);
  const t = { name: o.name ?? 'Entführt' };
  panel(kit, g, 'tafel:' + keyOf(t), 0.42, 0.15, 256, (c, w, h) => drawPlaque(c, w, h, t), 0, 0.46, 0.252);
  g.userData.info = { w: 0.62, d: 0.62, h: 0.9, text: t.name };
  return g;
});

/** Rückseite einer Texttafel: helles Blech mit Kante, damit von hinten nichts offen wirkt. */
function backPanel(kit, g, W, H, x, y, z) {
  const b = new Bau();
  b.F.rbox(x, y - H / 2 - 0.02, z - 0.025, W + 0.04, H + 0.04, 0.04, 0.02, mix(PAL.steel, 0xffffff, 0.3), { seg: 2, prof: [[0, 0], [0, H + 0.04]] });
  const m = compose(kit.core, [{ g: b.done({}) }]);
  for (const c of [...m.children]) g.add(c);
}
unique('signDirBlue', 'sign', { w: 3.0, d: 0.2, h: 3.6 }, (kit, o = {}) => dirSign(kit, o, true));
unique('signDirYellow', 'sign', { w: 2.4, d: 0.2, h: 2.6 }, (kit, o = {}) => dirSign(kit, o, false));
function dirSign(kit, o, blue) {
  const lines = o.lines ?? (blue ? ['Kassel', 'Frankfurt'] : ['Erlensee']);
  const dir = o.dir ?? 'right';
  const W = blue ? 2.8 : 2.0;
  const H = blue ? 0.55 + 0.42 * lines.length : 0.62 + 0.3 * (lines.length - 1);
  const top = blue ? 3.3 : 2.4;
  const b = new Bau();
  for (const x of blue ? [-W / 2 + 0.25, W / 2 - 0.25] : [0]) post(b, x, -0.06, top, blue ? 0.07 : 0.05, POLE);
  const g = compose(kit.core, [{ g: b.done({}) }]);
  const t = { lines, dir, blue };
  if (blue) {
    panel(kit, g, 'weg:' + keyOf(t), W, H, 512, (c, w, h) => drawDirSign(c, w, h, t), 0, top - H / 2, 0.02);
    backPanel(kit, g, W, H, 0, top - H / 2, 0.02);
  } else {
    const s = dir === 'left' ? -1 : 1;
    arrowPanel(kit, g, 'pfeil:' + keyOf(t), W, H, s, (c, w, h) => drawDirSign(c, w, h, { ...t, dir: 'up', arrowShape: true }), s * 0.55, top - H / 2, 0.02);
    const back = new Bau();
    back.F.extrude([[-W / 2, -H / 2], [W / 2 - H * 0.42, -H / 2], [W / 2, 0], [W / 2 - H * 0.42, H / 2], [-W / 2, H / 2]].map(([x, y]) => [s * x + s * 0.55, y + top - H / 2]), -0.04, 0.0, mix(PAL.steel, 0xffffff, 0.3), { caps: 'b' });
    for (const c of compose(kit.core, [{ g: back.done({}) }]).children) g.add(c);
  }
  g.userData.info = { w: blue ? W : W + 1.1, d: 0.2, h: top + 0.1, lines };
  return g;
}
unique('banner', 'deco', { w: 12, d: 0.4, h: 6.6 }, (kit, o = {}) => {
  const width = o.width ?? 12;
  const text = o.text ?? 'Hallo Mini Adam!';
  const b = new Bau();
  for (const s of [-1, 1]) post(b, (s * width) / 2, 0, 6.4, 0.09, POLE);
  // Spannseile oben und unten
  for (const y of [6.1, 4.9]) b.F.rod([-width / 2, y, 0], [width / 2, y, 0], 0.012, CITY.ink, { seg: 4 });
  const g = compose(kit.core, [{ g: b.done({}) }]);
  const bw = Math.min(width - 1.2, 9);
  const t = { text, col: o.col ?? '#e5483a' };
  panel(kit, g, 'banner:' + keyOf(t), bw, 1.1, 1024, (c, w, h) => drawBanner(c, w, h, t), 0, 5.5, 0.02);
  const back = panel(kit, g, 'banner:' + keyOf(t), bw, 1.1, 1024, (c, w, h) => drawBanner(c, w, h, t), 0, 5.5, -0.02);
  back.rotation.y = Math.PI;
  g.userData.info = { w: width + 0.2, d: 0.4, h: 6.5, text };
  return g;
});
const buntingGeos = new Map();
unique('bunting', 'deco', { w: 12, d: 0.2, h: 6 }, (kit, o = {}) => {
  const width = o.width ?? 12;
  const sag = o.sag ?? 0.7;
  const y = o.y ?? 5.6;
  const key = width + ':' + sag + ':' + y;
  let geo = buntingGeos.get(key);
  if (!geo) {
    const b = new Bau();
    const cols = [PAL.red, PAL.signYellow, PAL.awning[1], PAL.awning[2], 0xf4a6c0, PAL.frame];
    const n = Math.max(6, Math.round(width / 0.55));
    const at = (t) => [-width / 2 + width * t, y - sag * 4 * t * (1 - t), 0];
    for (let i = 0; i < n; i++) b.F.rod(at(i / n), at((i + 1) / n), 0.012, CITY.ink, { seg: 4 });
    for (let i = 0; i < n; i++) {
      const p = at((i + 0.5) / n);
      const q = at((i + 0.12) / n);
      const r = at((i + 0.88) / n);
      const tip = [p[0], p[1] - 0.42, 0];
      b.F.tri(q, tip, r, cols[i % cols.length]);
      b.F.tri(q, r, tip, cols[i % cols.length], { k: 0.85 });
    }
    geo = b.done({ w: width, d: 0.1, h: y });
    buntingGeos.set(key, geo);
  }
  const g = compose(kit.core, [{ g: geo }], { shadows: false });
  g.userData.info = { w: width, d: 0.1, h: y, sag };
  return g;
});
unique('finishGate', 'deco', { w: 11, d: 1.6, h: 6.4 }, (kit, o = {}) => {
  const width = o.width ?? 11;
  const name = o.name ?? '';
  const b = new Bau();
  // aufblasbarer Bogen: zwei dicke runde Säulen, oben ein Querbalken mit runden Enden, alles prall und weich
  const cols = [0xf2b632, 0xe5483a];
  for (const s of [-1, 1]) {
    const x = (s * width) / 2;
    b.F.rbox(x, 0, 0, 1.5, 0.4, 1.5, 0.5, PAL.stone, { seg: 4 });
    for (let i = 0; i < 6; i++) b.F.ball(x, 0.7 + i * 0.85, 0, 0.62, cols[i % 2], { ws: 12, hs: 8, sy: 0.75 });
  }
  // (mit Boden: Man fährt unter dem Querbalken hindurch und sieht ihn von unten)
  b.F.rbox(0, 5.0, 0, width + 1.2, 1.4, 1.2, 0.6, cols[1], { seg: 5, prof: [[0.1, 0], [0, 0.25], [0, 1.15], [0.1, 1.4]], ks: [0.85, 1, 1.05, 1.1], bottom: true });
  const g = compose(kit.core, [{ g: b.done({}) }]);
  const t = { name };
  for (const s of [1, -1]) {
    const m = panel(kit, g, 'ziel:' + keyOf(t), width - 1.5, 1.15, 1024, (c, w, h) => drawGoal(c, w, h, t), 0, 5.7, s * 0.605);
    if (s < 0) m.rotation.y = Math.PI;
  }
  g.userData.info = { w: width + 1.5, d: 1.5, h: 6.4, passage: { w: width - 1.5, h: 4.9 }, name };
  return g;
});
unique('ferrisWheel', 'fair', { w: 20, d: 4, h: 21, animated: true }, (kit, o = {}) => {
  const g = compose(kit.core, [{ g: kit.geo('ferrisFrame', !!o.far) }]);
  const rot = new THREE.Group();
  rot.position.set(0, WHEEL.y, 0);
  for (const c of compose(kit.core, [{ g: kit.geo('ferrisRing', !!o.far) }]).children) rot.add(c);
  g.add(rot);
  // Gondeln: ein Mesh je Material als InstancedMesh, Lage aus dem Drehwinkel
  const gg = kit.geo('ferrisGondola', !!o.far);
  const inst = [];
  for (const [geo, mat] of [[gg.tint, kit.matte], [gg.fixed, kit.matte], [gg.gloss, kit.glossy]]) {
    if (!geo) continue;
    const im = new THREE.InstancedMesh(geo, mat, WHEEL.n);
    im.castShadow = true;
    im.frustumCulled = false;
    if (geo === gg.tint) for (let i = 0; i < WHEEL.n; i++) im.setColorAt(i, new THREE.Color(GONDELN[i % GONDELN.length]));
    g.add(im);
    inst.push(im);
  }
  const m4 = new THREE.Matrix4();
  const set = (angle) => {
    rot.rotation.z = angle;
    for (let i = 0; i < WHEEL.n; i++) {
      const a = angle + (i / WHEEL.n) * TAU;
      m4.makeTranslation(-Math.sin(a) * WHEEL.R, WHEEL.y + Math.cos(a) * WHEEL.R, 0);
      for (const im of inst) im.setMatrixAt(i, m4);
    }
    for (const im of inst) im.instanceMatrix.needsUpdate = true;
  };
  set(0);
  /** Drehen: t = Zeit in Sekunden (eine Runde in 40 s). */
  g.userData.update = (t) => set((t * TAU) / 40);
  g.userData.info = { w: 20, d: 4, h: WHEEL.y + WHEEL.R + 1.2, animated: true };
  return g;
});
defs.ferrisFrame = { kind: 'part', far: true, make: (b) => (ferrisFrame(b), { w: 10, d: 4, h: 12 }) };
defs.ferrisRing = { kind: 'part', far: true, make: (b) => (ferrisWheel(b), { w: 19, d: 1.4, h: 19 }) };
defs.ferrisGondola = { kind: 'part', far: true, tints: GONDELN, make: (b) => (gondola(b), { w: 1.5, d: 1.5, h: 1.9 }) };
unique('carouselTurning', 'fair', { w: 9.2, d: 9.2, h: 7, animated: true }, (kit, o = {}) => {
  const g = compose(kit.core, [{ g: kit.geo('carouselBase', !!o.far), tint: o.tint }]);
  const rot = new THREE.Group();
  for (const c of compose(kit.core, [{ g: kit.geo('carouselRide', !!o.far) }]).children) rot.add(c);
  g.add(rot);
  /** Drehen (eine Runde in 12 s), die Pferdchen wippen nicht, das bleibt ruhig. */
  g.userData.update = (t) => {
    rot.rotation.y = (t * TAU) / 12;
  };
  g.userData.info = { w: 9.2, d: 9.2, h: 7, animated: true };
  return g;
});
defs.carouselBase = { kind: 'part', far: true, tints: [PAL.red, 0x3f8fd0, 0xf4a6c0], make: (b) => (carouselParts(b, false), { w: 9.2, d: 9.2, h: 7 }) };
defs.carouselRide = { kind: 'part', far: true, make: (b) => (carouselParts(b, true), { w: 8, d: 8, h: 4 }) };
// Beete, Zäune und Pflanzen am Rand des Brunnenplatzes (platzrand.js)
for (const [name, { kind, make }] of Object.entries(RAND)) prop(name, kind, make);

/** Straßenmöbel und Plätze. */
export function createStreetKit(F) {
  return makeKit(F, defs);
}
