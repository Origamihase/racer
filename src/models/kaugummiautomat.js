// Der Kaugummiautomat an der Ortsdurchfahrt (Plan: world/xxl/kaugummi.js): ein Gehäuse aus lackiertem Blech mit einer
// Kammer je Sorte nebeneinander – oben das Sichtfenster voller Kaugummis, darüber das Preisschild, in der Mitte
// Münzschlitz und Drehgriff, unten die Ausgabeklappe –, unter einem gemeinsamen Dach mit dem Schild „Kaugummi“, auf
// einer verzinkten Rückwand an einem Pfosten (beim Siebenfachen an zweien). Dazu der Karton, auf den Mini Adam steigt,
// um an den Griff zu kommen.
//
// Rahmen des Automaten: Fuß des Pfostens im Ursprung (auf dem Streifen), +z vorn (zum heranfahrenden Wagen), die
// Kammern laufen von links nach rechts (von vorn gesehen) entlang +x. Teile, die sich bewegen (Drehgriff und Klappe je
// Kammer), sind eigene Netze; alles andere ist je Material zu einem Netz verschmolzen (wenige Zeichenaufrufe).
import * as THREE from 'three';
import { schriftTextur } from '../schrift.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W } from '../curve.js';
import { AUTOMAT, KAMMER, BALL } from '../world/xxl/kaugummi.js';

/** Maße im Rahmen einer Kammer (Mitte der Kammer bei x = 0, Unterkante des Gehäuses bei y = 0, Front bei z = d/2). */
export const TEIL = {
  win: { y0: 0.27, y1: 0.55, inset: 0.022 }, // Sichtfenster
  label: { y0: 0.565, y1: 0.605 }, // Preisschild
  slot: { y: 0.255, w: 0.05, h: 0.03 }, // Münzschlitz
  knob: { y: 0.17, r: 0.05, bar: 0.088 }, // Drehgriff (Scheibe und Griff)
  flap: { y: 0.03, h: 0.07, w: 0.085 }, // Ausgabeklappe (hängt an ihrer Oberkante)
  roof: 0.075, // Höhe des Dachs mit dem Schild
  post: 0.04, // so weit unter der Oberkante des Dachs endet der Pfosten
  ball: 0.012, // Halbmesser eines Kaugummis
};

/** Farben der Kaugummis und Spielzeuge (FARBE in kaugummi.js). */
const GEHAEUSE = { rot: 0xc0251f, blau: 0x1f56b0, gruen: 0x1d7a3c, gelb: 0xe0b21e };
const KINDS = Object.keys(KAMMER);

// --- Atlas: Fenster und Schild je Sorte, das Dachschild ------------------------------------------------------------
// 1024 × 512: Fenster je Sorte 256 × 256 in der oberen Hälfte, darunter die Schilder (256 × 64), dann das Dachschild
// (512 × 64)
const ATLAS = { w: 1024, h: 512, win: 256, label: [256, 64], roof: [0, 320, 512, 64] };
const winRect = (k) => [KINDS.indexOf(k) * 256, 0, 256, 256];
const labelRect = (k) => [KINDS.indexOf(k) * 256, 256, 256, 64];

/** Verschmelzen, auch wenn manche Teile Indizes haben und andere nicht (mergeGeometries verlangt eins von beiden). */
function merge(list) {
  return mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Eine Farbe aus den Gewichten einer Sorte (r: Zufallszahl 0 … 1). */
export function farbeAus(farben, r) {
  let acc = 0;
  const keys = Object.keys(farben);
  for (const k of keys) {
    acc += farben[k];
    if (r < acc) return k;
  }
  return keys[keys.length - 1];
}

function shade(hex, f) {
  const c = new THREE.Color(hex);
  if (f > 0) c.lerp(new THREE.Color(1, 1, 1), f);
  else c.multiplyScalar(1 + f);
  return '#' + c.getHexString();
}

/** Eine glänzende Kugel (Kaugummi) mit Licht von links oben. */
function gum(ctx, x, y, r, col) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, shade(col, 0.55));
  g.addColorStop(0.35, col);
  g.addColorStop(1, shade(col, -0.45));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Eine durchsichtige Kapsel mit einem Ding darin (Glibber-Spielzeug, Kleinspielzeug). */
function capsule(ctx, x, y, r, col, what, rnd) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rnd() - 0.5) * 1.2);
  // das Ding
  ctx.fillStyle = col;
  if (what === 'hand') {
    // Glibberhand: Handfläche mit fünf Fingern, durchscheinend
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.15, r * 0.36, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.45, r * 0.15 + Math.sin(a) * r * 0.45, r * 0.09, r * 0.2, a + Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (what === 'ring') {
    ctx.strokeStyle = col;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8473f';
    ctx.beginPath();
    ctx.arc(0, -r * 0.24, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (what === 'figur') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.3, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.2, -r * 0.12, r * 0.4, r * 0.5);
  } else {
    gum(ctx, 0, 0, r * 0.45, col);
  }
  // die Kapsel: oben klar, unten farbig getönt, mit Naht und Glanz
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.42, -r * 0.45, r * 0.22, r * 0.1, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const caps0 = (k) => k === 'glibber' || k === 'spielzeug';

/** Inhalt eines Fensters: dicht gepackte Kugeln oder Kapseln bis knapp unter die Oberkante, dahinter dunkles Innenblech. */
function drawWindow(ctx, kind, [x0, y0, w, h]) {
  const K = KAMMER[kind];
  const rnd = rng(31 + KINDS.indexOf(kind) * 97);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.fillStyle = caps0(kind) ? '#5d5a55' : '#3a3530';
  ctx.fillRect(x0, y0, w, h);
  const caps = kind === 'glibber' || kind === 'spielzeug';
  const r = caps ? 25 : 14;
  // gefüllt bis top (von oben gemessen), Reihen von unten, versetzt, mit etwas Unordnung
  const top = y0 + h * 0.16;
  const rows = [];
  for (let y = y0 + h - r * 0.9; y > top; y -= r * 1.72) rows.push(y);
  rows.forEach((y, j) => {
    for (let x = x0 + (j % 2 ? r * 1.9 : r * 0.9); x < x0 + w + r; x += r * 2.02) {
      const jx = (rnd() - 0.5) * r * 0.35;
      const jy = (rnd() - 0.5) * r * 0.3;
      const f = farbeAus(K.farben, rnd());
      if (caps) capsule(ctx, x + jx, y + jy, r, BALL[f], kind === 'glibber' ? 'hand' : f, rnd);
      else gum(ctx, x + jx, y + jy, r, BALL[f]);
    }
  });
  // Oberfläche der Füllung: ein paar lose Kugeln obenauf
  for (let i = 0; i < 4; i++) {
    const f = farbeAus(K.farben, rnd());
    const x = x0 + r + rnd() * (w - 2 * r);
    const y = rows[rows.length - 1] - r * (1.2 + rnd() * 0.4);
    if (caps) capsule(ctx, x, y, r, BALL[f], kind === 'glibber' ? 'hand' : f, rnd);
    else gum(ctx, x, y, r, BALL[f]);
  }
  // Glas: Spiegelung in einem schrägen Streifen, Rand dunkler
  const g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
  g.addColorStop(0, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.32)');
  g.addColorStop(0.26, 'rgba(255,255,255,0.05)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  g.addColorStop(0.76, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10);
  ctx.strokeStyle = '#d9dcdf';
  ctx.lineWidth = 4;
  ctx.strokeRect(x0 + 2, y0 + 2, w - 4, h - 4);
  ctx.restore();
}

/** Schild einer Kammer: „10 Cent“ groß, darunter die Sorte. */
function drawLabel(ctx, kind, [x0, y0, w, h]) {
  const K = KAMMER[kind];
  ctx.fillStyle = '#f6f3ea';
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#c0251f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 30px Arial, "Liberation Sans", sans-serif';
  ctx.fillText(`${Math.round(K.preis * 100)} Cent`, x0 + w / 2, y0 + 33);
  ctx.fillStyle = '#222';
  ctx.font = 'bold 19px Arial, "Liberation Sans", sans-serif';
  ctx.fillText(K.name, x0 + w / 2, y0 + 56, w - 12);
  ctx.strokeStyle = '#999';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);
}

let atlasTex = null;
function atlas() {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas');
  c.width = ATLAS.w;
  c.height = ATLAS.h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#777';
  ctx.fillRect(0, 0, ATLAS.w, ATLAS.h);
  for (const k of KINDS) {
    drawWindow(ctx, k, winRect(k));
    drawLabel(ctx, k, labelRect(k));
  }
  // Dachschild: weiß mit roter Schrift
  const [rx, ry, rw, rh] = ATLAS.roof;
  ctx.fillStyle = '#f6f3ea';
  ctx.fillRect(rx, ry, rw, rh);
  ctx.fillStyle = '#c0251f';
  ctx.font = 'bold italic 50px Arial, "Liberation Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Kaugummi', rx + rw / 2, ry + rh / 2 + 3);
  // Linksverkehr: die Schilder drehen sich an ihrem Platz zurück (schrift.js)
  atlasTex = schriftTextur(new THREE.CanvasTexture(c), [...KINDS.map((k) => labelRect(k)), ATLAS.roof]);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 8;
  return atlasTex;
}

/** Ebene w × h mit den UV eines Rechtecks im Atlas, Mitte bei (x, y, z), Front +z. */
function printPlane(w, h, rect, x, y, z) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  const [ax, ay, aw, ah] = rect;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (ax + uv.getX(i) * aw) / ATLAS.w, 1 - (ay + (1 - uv.getY(i)) * ah) / ATLAS.h);
  }
  g.translate(x, y, z);
  return g;
}

let shared = null;
function parts() {
  if (shared) return shared;
  // Chrom und Zink als kleiner Akzent: ausdrücklich mehr Metall, als die Welt sonst hat (curve.js METALL_MAX)
  const chrome = W.std({ color: 0xd2d6da, metalness: 0.85, roughness: 0.28, glanz: true });
  const zinc = W.std({ color: 0x9aa1a6, metalness: 0.6, roughness: 0.5, glanz: true });
  const dark = W.std({ color: 0x141414, roughness: 0.8 });
  const print = W.std({ map: atlas(), roughness: 0.22, metalness: 0.05 });
  const paint = {};
  for (const [k, c] of Object.entries(GEHAEUSE)) paint[k] = W.std({ color: c, metalness: 0.35, roughness: 0.38 });
  // Drehgriff: Nabe und Griffbalken (dreht um z), Klappe: hängt an ihrer Oberkante (dreht um x)
  const T = TEIL;
  const hub = new THREE.CylinderGeometry(0.016, 0.018, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0, 0.015);
  const bar = new RoundedBoxGeometry(T.knob.bar, 0.022, 0.024, 2, 0.008).translate(0, 0, 0.034);
  const knob = merge([hub, bar]);
  const flap = new RoundedBoxGeometry(T.flap.w, T.flap.h, 0.012, 2, 0.004).translate(0, -T.flap.h / 2, 0.006);
  const ball = new THREE.SphereGeometry(T.ball, 16, 12);
  const cap = new THREE.SphereGeometry(T.ball * 1.55, 16, 12);
  shared = { chrome, zinc, dark, print, paint, knob, flap, ball, cap, balls: new Map(), capMat: null };
  return shared;
}

/** Material für ein gezogenes Ding (Kaugummi oder Kapsel) in der Farbe f. */
function ballMat(f) {
  const P = parts();
  let m = P.balls.get(f);
  if (!m) {
    m = W.std({ color: new THREE.Color(BALL[f]).convertSRGBToLinear(), roughness: 0.25 });
    P.balls.set(f, m);
  }
  return m;
}

/**
 * Baut den Automaten a (automatOf in kaugummi.js). Ergebnis: { group, kammer(i) → { x, knob (Mesh), flap (Mesh),
 * front: z der Front, y: Unterkante }, ball(i, f, caps) → Mesh in der Ausgabe von Kammer i, breite, hoehe }.
 */
export function buildAutomat(a) {
  const P = parts();
  const T = TEIL;
  const n = a.kammern.length;
  const w = a.w;
  const h = AUTOMAT.h;
  const d = AUTOMAT.d;
  const y0 = AUTOMAT.y;
  const width = n * w;
  const group = new THREE.Group();
  group.name = 'Kaugummiautomat';
  const geo = { paint: [], chrome: [], zinc: [], dark: [], print: [] };
  const front = d / 2;
  const kammern = [];
  for (let i = 0; i < n; i++) {
    const k = a.kammern[i];
    const x = (i - (n - 1) / 2) * w;
    // Gehäuse der Kammer (eine schmale Fuge zur nächsten)
    geo.paint.push(new RoundedBoxGeometry(w - 0.006, h, d, 2, 0.012).translate(x, y0 + h / 2, 0));
    // Fenster, Schild
    const ww = w - 2 * T.win.inset;
    geo.print.push(printPlane(ww, T.win.y1 - T.win.y0, winRect(k), x, y0 + (T.win.y0 + T.win.y1) / 2, front + 0.0015));
    geo.print.push(printPlane(ww, T.label.y1 - T.label.y0, labelRect(k), x, y0 + (T.label.y0 + T.label.y1) / 2, front + 0.0015));
    // Münzschlitz: Chromplättchen mit dunklem Schlitz
    geo.chrome.push(new RoundedBoxGeometry(T.slot.w, T.slot.h, 0.008, 2, 0.003).translate(x, y0 + T.slot.y, front + 0.004));
    geo.dark.push(new THREE.BoxGeometry(0.026, 0.0045, 0.004).translate(x, y0 + T.slot.y, front + 0.0085));
    // Scheibe hinter dem Griff
    geo.chrome.push(new THREE.CylinderGeometry(T.knob.r, T.knob.r, 0.012, 28).rotateX(Math.PI / 2).translate(x, y0 + T.knob.y, front + 0.006));
    // Ausgabe: dunkle Öffnung mit Chromrahmen, davor die Klappe
    geo.chrome.push(new RoundedBoxGeometry(T.flap.w + 0.016, T.flap.h + 0.016, 0.01, 2, 0.004).translate(x, y0 + T.flap.y + T.flap.h / 2, front + 0.002));
    geo.dark.push(new THREE.BoxGeometry(T.flap.w, T.flap.h, 0.004).translate(x, y0 + T.flap.y + T.flap.h / 2, front + 0.0075));
    const knob = new THREE.Mesh(P.knob, P.chrome);
    knob.position.set(x, y0 + T.knob.y, front + 0.012);
    knob.castShadow = true;
    const flap = new THREE.Mesh(P.flap, P.chrome);
    flap.position.set(x, y0 + T.flap.y + T.flap.h, front + 0.009);
    group.add(knob, flap);
    kammern.push({ x, kind: k, knob, flap, front, y: y0 });
  }
  // Dach mit Schild, Rückwand, Pfosten (das Siebenfache an zweien) mit Schellen
  const roofY = y0 + h + T.roof / 2;
  geo.paint.push(new RoundedBoxGeometry(width + 0.024, T.roof, d + 0.028, 2, 0.012).translate(0, roofY, 0.002));
  geo.print.push(printPlane(Math.min(width - 0.02, 0.52), T.roof * 0.74, ATLAS.roof, 0, roofY, front + 0.0175));
  geo.zinc.push(new THREE.BoxGeometry(width + 0.03, h * 0.92, 0.012).translate(0, y0 + h * 0.48, -d / 2 - 0.007));
  const posts = n > 4 ? [-width * 0.3, width * 0.3] : [0];
  const postH = roofY + T.roof / 2 - T.post;
  for (const px of posts) {
    geo.zinc.push(new THREE.CylinderGeometry(0.03, 0.032, postH, 16).translate(px, postH / 2, -d / 2 - 0.045));
    geo.zinc.push(new THREE.SphereGeometry(0.031, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(px, postH, -d / 2 - 0.045));
    for (const sy of [y0 + 0.12, y0 + h - 0.1]) geo.zinc.push(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 16).translate(px, sy, -d / 2 - 0.045));
  }
  const mats = { paint: P.paint[a.farbe] || P.paint.rot, chrome: P.chrome, zinc: P.zinc, dark: P.dark, print: P.print };
  for (const [k, list] of Object.entries(geo)) {
    if (!list.length) continue;
    const g = merge(list);
    for (const x of list) x.dispose();
    const mesh = new THREE.Mesh(g, mats[k]);
    mesh.castShadow = k !== 'print' && k !== 'dark';
    mesh.receiveShadow = true;
    mesh.name = 'Kaugummiautomat ' + k;
    mesh.userData.own = true;
    group.add(mesh);
  }
  return {
    group,
    breite: width,
    hoehe: roofY + T.roof / 2,
    kammer: (i) => kammern[i],
    /** Ein Ding in der Ausgabe von Kammer i (Kaugummi oder Kapsel in der Farbe f); der Aufrufer stellt es hin. */
    ball(f, caps = false) {
      const m = new THREE.Mesh(caps ? P.cap : P.ball, caps ? capMat(f) : ballMat(f));
      m.castShadow = true;
      group.add(m);
      return m;
    },
    /** Eigene Geometrien freigeben (die geteilten Teile bleiben). */
    dispose() {
      for (const c of group.children) if (c.userData.own) c.geometry.dispose();
    },
  };
}

/** Kapsel: halb durchsichtig in der Farbe ihres Inhalts. */
function capMat(f) {
  const P = parts();
  const key = 'cap:' + f;
  let m = P.balls.get(key);
  if (!m) {
    m = W.std({ color: new THREE.Color(BALL[f]).convertSRGBToLinear().lerp(new THREE.Color(1, 1, 1), 0.35), roughness: 0.15, transparent: true, opacity: 0.88 });
    P.balls.set(key, m);
  }
  return m;
}

// --- Der Karton ---------------------------------------------------------------------------------------------------
/** Maße des Kartons (Mitte der Grundfläche im Ursprung). */
export const KARTON = { w: 0.46, h: 0.4, d: 0.36 };
let kartonParts = null;
/**
 * Der Karton, auf den Mini Adam steigt: brauner Wellpappkarton mit Klebeband, etwas mitgenommen – der aus der
 * Karton-Action in Alsfeld (12.02.2022), den Adam laut Wiki mit nach Hause nahm, um ihn wiederzuverwenden.
 */
export function buildKarton() {
  if (!kartonParts) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b98a55';
    ctx.fillRect(0, 0, 256, 256);
    const rnd = rng(7);
    // Wellen der Pappe, Flecken, geknickte Ecke
    for (let i = 0; i < 256; i += 3) {
      ctx.fillStyle = `rgba(90,60,30,${0.05 + rnd() * 0.05})`;
      ctx.fillRect(0, i, 256, 1);
    }
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(70,45,20,${0.06 + rnd() * 0.08})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * 256, rnd() * 256, 8 + rnd() * 26, 5 + rnd() * 14, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(60,40,20,0.35)';
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(206, 0);
    ctx.lineTo(256, 44);
    ctx.fill();
    // Klebeband quer, ein zweites Stück schief (zum Flicken, wie Pascal es in Alsfeld mitbrachte)
    ctx.fillStyle = 'rgba(205,180,120,0.9)';
    ctx.fillRect(0, 112, 256, 30);
    ctx.save();
    ctx.translate(70, 200);
    ctx.rotate(-0.5);
    ctx.fillRect(-50, -10, 100, 20);
    ctx.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const mat = W.std({ map: t, roughness: 0.92 });
    const K = KARTON;
    const g = new RoundedBoxGeometry(K.w, K.h, K.d, 2, 0.01).translate(0, K.h / 2, 0);
    // die Deckel oben leicht offen gedrückt: zwei flache Klappen
    const lid = new THREE.BoxGeometry(K.w * 0.98, 0.006, K.d * 0.48);
    const l1 = lid.clone().rotateX(0.06).translate(0, K.h + 0.004, -K.d * 0.25);
    const l2 = lid.clone().rotateX(-0.08).translate(0, K.h + 0.006, K.d * 0.25);
    kartonParts = { geo: merge([g, l1, l2]), mat };
  }
  const m = new THREE.Mesh(kartonParts.geo, kartonParts.mat);
  m.name = 'Karton';
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
