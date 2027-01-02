// Stadt-Baukasten, Teil Plüschfiguren: die Figuren der Brunnen (brunnenfiguren.js) – großer runder Kopf (1 : 3,2),
// Knopfaugen mit Glanzpunkt, rosige Wangen, weicher Bohnen-Körper, Fäustlinge, kurze Beine. Klar Spielzeug, klar
// freundlich. Bis Paket B10 (13.12.2026) sahen so auch die Menschen im Ort aus, die haben jetzt ihren eigenen Körper
// (figur.js); als Standbild ist die Plüschform geblieben.
// Die Kleidung oben liegt im Eimer T (der Brunnen färbt sie ein), Haut, Haare, Hose und Zubehör in F, Augen und Wangen in
// G. Ursprung: Boden zwischen den Füßen, Blick nach +z.
import * as THREE from 'three';
import { PAL, CITY, mix } from './citycore.js';

const TAU = Math.PI * 2;
const INK = 0x3b3537;
const CHEEK = 0xf29a9a;
const SHOE = [0x5a4a42, 0x3a3f47, 0xf2f0ea, 0x8a5a3c];
const PANTS = [0x4f6f9a, 0x5a5f69, 0x7a6a5a, 0x3f5f8a, 0x8a7f6f];
const SKIN = CITY.skin;

const _m = new THREE.Matrix4();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** fn in einem Rahmen ausführen, dessen +z entlang dir zeigt und der bei p liegt (für Augen, Wangen, Mund). */
export function facing(b, p, dir, fn) {
  _z.set(dir[0], dir[1], dir[2]).normalize();
  _x.crossVectors(UP, _z).normalize();
  _y.crossVectors(_z, _x);
  _m.makeBasis(_x, _y, _z).setPosition(p[0], p[1], p[2]);
  b.push(_m.clone());
  fn();
  b.pop();
}
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const add = (a, v, s = 1) => [a[0] + v[0] * s, a[1] + v[1] * s, a[2] + v[2] * s];

// Haltungen: Richtung der Arme (rechts, links; Figur schaut nach +z, rechts = −x aus ihrer Sicht, hier +x für die
// rechte Bildseite der Figur von vorn gesehen), Lage der Knöchel, Hüfthöhe, Sitzen.
// Knöchelhöhe: der Schuh (abgeschnittene Kugel 5 cm unter und 5 cm vor dem Knöchel) steht damit mit der Sohle auf y = 0
const ANK = 0.064;
const POSES = {
  stand: { ar: [0.26, -0.96, 0.06], al: [-0.26, -0.96, 0.06], fr: [0.1, ANK, 0.01], fl: [-0.1, ANK, 0.01] },
  wave: { ar: [0.52, 0.82, 0.22], al: [-0.26, -0.96, 0.06], fr: [0.1, ANK, 0.01], fl: [-0.1, ANK, 0.01], tilt: 0.08 },
  cheer: { ar: [0.46, 0.86, 0.14], al: [-0.46, 0.86, 0.14], fr: [0.13, ANK, 0.0], fl: [-0.13, ANK, 0.0] },
  sit: { ar: [0.14, -0.62, 0.77], al: [-0.14, -0.62, 0.77], sit: true },
  // Schild hoch über dem Kopf, mit beiden Händen
  sign: { ar: [0.2, 0.86, 0.46], al: [-0.2, 0.86, 0.46], fr: [0.12, ANK, 0.0], fl: [-0.12, ANK, 0.0], busy: true },
  // Handy vor dem Gesicht: filmt das Auto
  film: { ar: [-0.4, 0.3, 0.87], al: [0.4, 0.3, 0.87], fr: [0.11, ANK, 0.0], fl: [-0.11, ANK, 0.0], busy: true },
  // Gitarre spielen: rechte Hand am Steg, linke am Hals
  play: { ar: [0.2, -0.55, 0.81], al: [-0.66, -0.2, 0.72], fr: [0.12, ANK, 0.0], fl: [-0.12, ANK, 0.0] },
};

/**
 * Die Plüschfigur (Kopf 1 : 3,2). p: s (Größe, 1 = Erwachsener), skin, hair: { style, col }, pants, shoe, dress (Rock
 * statt Hose), hat, pose, arms (false: ohne Arme), extra(b, P) für Zubehör (P: Gelenkpunkte).
 */
export function plushFigure(b, p) {
  const { F, G, T } = b;
  const near = b.lod === 0;
  // eine Haltung ist ein Name aus POSES oder gleich ihre Angaben
  const pose = typeof p.pose === 'object' ? p.pose : POSES[p.pose ?? 'stand'];
  const s = p.s ?? 1;
  const skin = p.skin ?? SKIN[0];
  const pants = p.pants ?? PANTS[0];
  const hipY = 0.56 * s - (pose.dip ?? 0) * s;
  const P = {};
  // die ganze Figur ist eine organische Form (curve.js WEICH): weicher Lichtübergang, Kantenlicht
  b.organisch(() => b.at(0, 0, 0, 0, () => {
    // Beine und Schuhe
    const hips = [[0.1 * s, hipY, 0], [-0.1 * s, hipY, 0]];
    const legR = 0.085 * s;
    const feet = [];
    if (pose.sit) {
      // Im Rock liegt der Stoff über den Oberschenkeln (Instanzfarbe), darunter Strümpfe in Hautfarbe
      const B = p.dress ? T : F;
      const thigh = p.dress ? 0xffffff : pants;
      for (const h of hips) {
        const knee = [h[0], hipY, 0.4 * s];
        const ankle = [h[0] * 1.05, ANK * s, 0.44 * s];
        B.rod(h, knee, legR * (p.dress ? 1.12 : 1), thigh, { seg: near ? 6 : 4 });
        B.ball(knee[0], knee[1], knee[2], legR * (p.dress ? 1.12 : 1), thigh, { ws: 4, hs: 2, lat: [-0.3, Math.PI / 2] });
        if (p.dress) F.rod(knee, ankle, legR * 0.62, skin, { seg: near ? 6 : 4 });
        else F.rod(knee, ankle, legR * 0.95, pants, { seg: near ? 6 : 4 });
        feet.push(ankle);
      }
    } else {
      for (const [i, h] of hips.entries()) {
        const f = i === 0 ? pose.fr : pose.fl;
        const ankle = [f[0] * s, f[1] * s, f[2] * s];
        if (!p.dress) F.rod([h[0], h[1], h[2]], ankle, legR, pants, { seg: near ? 6 : 4 });
        else F.rod([h[0] * 0.8, h[1] - 0.12 * s, h[2]], ankle, legR * 0.62, skin, { seg: near ? 6 : 4 });
        feet.push(ankle);
      }
    }
    for (const f of feet) F.ball(f[0], f[1] - 0.05 * s, f[2] + 0.05 * s, 0.09 * s, p.shoe ?? SHOE[0], { ws: near ? 6 : 4, hs: 2, sz: 1.45, sy: 0.62, lat: [-0.25, Math.PI / 2] });
    // Hüfte (Hose oder Rock) und Oberkörper (Instanzfarbe)
    const y0 = hipY - 0.07 * s;
    if (p.dress && pose.sit) {
      T.lathe(0, y0, 0, [[0.2 * s, 0], [0.214 * s, 0.17 * s]], 0xffffff, { seg: near ? 10 : 6, top: false, bottom: near, ks: [0.86, 1] });
    } else if (p.dress) {
      // (Sein oberer Rand steckt 2 cm im Oberkörper: Endete er genau an dessen Unterkante, blieb rundum ein Spalt von 2 mm, und
      // auf dem Sockel blitzte an der Taille der Himmel durch. Audit 11, R84-A229, 2.1.2027)
      T.lathe(0, y0 - 0.2 * s, 0, [[0.27 * s, 0], [0.25 * s, 0.1 * s], [0.21 * s, 0.34 * s]], 0xffffff, { seg: near ? 10 : 6, top: false, bottom: near, ks: [0.86, 0.93, 1] });
    } else {
      F.lathe(0, y0, 0, [[0.18 * s, 0], [0.212 * s, 0.17 * s]], pants, { seg: near ? 10 : 6, top: false, bottom: near, ks: [0.86, 1] });
    }
    T.lathe(0, y0 + 0.12 * s, 0, near ? [[0.212 * s, 0], [0.226 * s, 0.18 * s], [0.18 * s, 0.39 * s], [0.07 * s, 0.47 * s]] : [[0.212 * s, 0], [0.222 * s, 0.22 * s], [0.07 * s, 0.47 * s]], 0xffffff, { seg: near ? 10 : 6, top: false, bottom: !!b.zu, ks: near ? [0.92, 1.02, 1.06, 1] : [0.92, 1.03, 1] });
    const neckY = y0 + 0.58 * s;
    // Kopf
    const hr = 0.26 * s;
    const hc = [0, neckY + hr * 0.92, pose.tilt ? 0.01 * s : 0];
    P.head = hc;
    P.hr = hr;
    // Schlichterer Kopf, wo Zubehör, Hände oder Sitzen das Dreiecksbudget brauchen
    const lean = p.lean || pose.sit || pose.busy;
    F.ball(hc[0], hc[1], hc[2], hr, skin, { ws: near ? (lean ? 10 : 12) : 6, hs: near ? (lean ? 5 : 6) : 4, sy: 0.96 });
    if (near) {
      // Gesicht: Knopfaugen mit Glanzpunkt, Wangen, Näschen, kleines Lächeln
      for (const sx of [-1, 1]) {
        const de = norm([sx * 0.34, 0.08, 0.94]);
        facing(b, add(hc, de, hr * 0.985), de, () => {
          G.disc(0, 0, 0.004, 0.05 * s, INK, { seg: 10 });
          G.disc(-0.015 * s, 0.017 * s, 0.009, 0.016 * s, PAL.frame, { seg: lean ? 4 : 6, flat: true });
        });
        const dc = norm([sx * 0.56, -0.17, 0.81]);
        facing(b, add(hc, dc, hr * 0.99), dc, () => G.disc(0, 0, 0.002, 0.048 * s, mix(skin, CHEEK, 0.55), { seg: 8, flat: true }));
      }
      F.ball(hc[0], hc[1] - 0.03 * s, hc[2] + hr * 0.97, 0.036 * s, mix(skin, 0xb5523b, 0.18), { ws: 5, hs: 2, lat: [-0.6, Math.PI / 2] });
      const dm = norm([0, -0.33, 0.94]);
      facing(b, add(hc, dm, hr * 0.985), dm, () => {
        const pts = [];
        for (let i = 0; i <= 6; i++) {
          const a = Math.PI + (i / 6) * Math.PI;
          pts.push([Math.cos(a) * 0.045 * s, Math.sin(a) * 0.03 * s + 0.008 * s, 0.003]);
        }
        G.poly(pts, mix(INK, 0xb5523b, 0.35), { flat: true });
      });
    }
    if (p.hair) hair(b, p.hair, hc, hr, s, lean);
    if (p.hat) p.hat(b, hc, hr, s);
    // Arme: Ärmel in der Instanzfarbe, Fäustlinge in Hautfarbe
    const sh = [[0.215 * s, neckY - 0.1 * s, 0], [-0.215 * s, neckY - 0.1 * s, 0]];
    P.shoulders = sh;
    P.hands = [];
    for (const [i, q] of sh.entries()) {
      const d = norm(i === 0 ? pose.ar : pose.al);
      const hand = add(q, d, 0.4 * s);
      P.hands.push(hand);
      if (p.arms === false) continue;
      // Das offene Ende des Ärmels steckt im Fäustling
      T.rod(q, add(q, d, 0.34 * s), 0.068 * s, 0xffffff, { seg: near ? 6 : 4 });
      F.ball(hand[0], hand[1], hand[2], 0.08 * s, skin, { ws: near ? 6 : 4, hs: near ? 3 : 2 });
    }
    P.neckY = neckY;
    P.s = s;
    if (p.extra) p.extra(b, P);
  }));
  const top = P.head[1] + P.hr + (p.hatH ?? 0.06) * s;
  return { w: 0.62 * s, d: (pose.sit ? 0.75 : 0.5) * s, h: Math.max(top, P.hands[0][1] + 0.1, P.hands[1][1] + 0.1), P };
}

/**
 * Frisuren: eine Kappe aus einer Teilkugel, die genau auf dem Kopf sitzt (gleicher Mittelpunkt, etwas größer) und
 * nach hinten gekippt ist: vorn bleibt die Stirn frei, hinten reicht sie tief in den Nacken. So entsteht kein
 * Schnitt zweier Kugeln mit zackiger Haarlinie.
 */
function hair(b, { style, col }, c, r, s, lean = false) {
  const { F } = b;
  const near = b.lod === 0;
  const ws = near ? (lean ? 10 : 12) : 6;
  // lat0: Rand an den Seiten (rad über dem Äquator), tilt: wie weit der Rand vorn steigt und hinten fällt
  const cap = (lat0, tilt, grow = 1.06) => b.xf(c, [-tilt, 0, 0], 1, () => F.ball(0, 0, 0, r * grow, col, { ws, hs: near ? 3 : 2, lat: [lat0, Math.PI / 2] }));
  // Pony: flache Locke am vorderen Rand, leicht zur Seite gescheitelt
  const fringe = (side, lat = 0.62) => {
    const d = [side * 0.32 * Math.cos(lat), Math.sin(lat), 0.95 * Math.cos(lat)];
    const l = Math.hypot(d[0], d[1], d[2]);
    facing(b, add(c, d, (r * 1.02) / l), [d[0] / l, d[1] / l, d[2] / l], () => F.ball(0, 0, 0, r * 0.36, col, { ws: 7, hs: 2, sy: 0.8, sz: 0.34 }));
  };
  switch (style) {
    case 'bald':
      // Haarkranz unter dem Hut (nur mit Hut): Band um den Hinterkopf
      F.ball(c[0], c[1], c[2], r * 1.04, col, { ws: near ? 6 : 4, hs: 2, lat: [-0.32, 0.4], top: false, a0: 1.9, a1: TAU - 1.9 });
      break;
    case 'bob': {
      cap(0.02, 0.32, 1.07);
      // Vorhang bis zum Kinn an Seiten und Hinterkopf, vorn für das Gesicht offen
      const prof = [[r * 0.94, -r * 0.7], [r * 1.1, -r * 0.52], [r * 1.12, -r * 0.1], [r * 1.04, r * 0.3]];
      const seg = near ? 9 : 5;
      F.lathe(c[0], c[1], c[2], prof, col, { seg, a0: 0.95, a1: TAU - 0.95, top: false, ks: [0.8, 0.9, 1, 1] });
      // am Brunnen auch von innen: Von unten sieht man neben dem Hals auf die Rückseite
      if (b.zu) F.lathe(c[0], c[1], c[2], prof, col, { seg, a0: TAU - 0.95, a1: 0.95, top: false, facet: true, k: 0.8 });
      break;
    }
    case 'pony':
      cap(0.06, 0.42);
      if (near) fringe(-1);
      b.xf([c[0], c[1] + r * 0.2, c[2] - r * 1.0], [0.5, 0, 0], 1, () => F.lathe(0, -0.42 * s, 0, [[0, 0], [0.075 * s, 0.14 * s], [0.05 * s, 0.42 * s]], col, { seg: near ? 5 : 4, top: false }));
      F.ball(c[0], c[1] + r * 0.24, c[2] - r * 1.0, 0.05 * s, PAL.red, { ws: 5, hs: 2 });
      break;
    case 'bun':
      cap(0.06, 0.36);
      F.ball(c[0], c[1] + r * 0.84, c[2] - r * 0.44, r * 0.36, col, { ws: near ? 6 : 4, hs: 3, lat: [-0.6, Math.PI / 2] });
      break;
    case 'curly':
      cap(0.02, 0.3, 1.05);
      if (near) for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + 0.6;
        F.ball(c[0] + Math.sin(a) * r * 0.58, c[1] + r * 0.72, c[2] - 0.05 * s + Math.cos(a) * r * 0.54, r * 0.32, col, { ws: 6, hs: 2, lat: [-0.5, Math.PI / 2] });
      }
      break;
    default: // 'short'
      cap(0.08, 0.42);
      if (near) fringe(1);
  }
}

// --- Hüte ---------------------------------------------------------------------------------------------------------
/** Helm der Radler, Ritter und Feuerwehrleute. */
export const helmet = (col) => (b, c, r, s) => {
  b.F.ball(c[0], c[1] + r * 0.12, c[2] - 0.02 * s, r * 1.14, col, { ws: 10, hs: 3, lat: [0.2, Math.PI / 2] });
  for (let i = -1; i <= 1; i++) b.G.box(c[0] + i * 0.08 * s, c[1] + r * 1.1, c[2] - 0.05 * s, 0.04 * s, 0.02 * s, 0.3 * s, PAL.frame);
};
/** Strohhut mit rotem Band. */
export const strawHat = (b, c, r, s) => {
  const straw = 0xe9cf8a;
  b.F.lathe(c[0], c[1] + r * 0.5, c[2] - 0.02 * s, [[r * 1.7, 0], [r * 0.95, 0.05 * s], [r * 0.9, 0.2 * s], [0, 0.23 * s]], straw, { seg: 10, bottom: true, ks: [0.85, 0.95, 1, 1.05] });
  b.F.lathe(c[0], c[1] + r * 0.5 + 0.05 * s, c[2] - 0.02 * s, [[r * 0.935, 0], [r * 0.93, 0.05 * s]], PAL.red, { seg: 10, top: false });
};
