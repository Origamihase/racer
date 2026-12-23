// Stadt-Baukasten, Teil Menschen: Plüschfiguren wie aus Mini Adams Welt – großer runder Kopf, Knopfaugen mit
// Glanzpunkt, rosige Wangen, weicher Bohnen-Körper, Fäustlinge, kurze Beine. Klar Spielzeug, klar freundlich.
// Jede Figur gibt es in mehreren Haltungen (stehen, gehen, winken, jubeln, sitzen …) als Instanz-Geometrie:
// Name = Art_Haltung, z. B. 'oma_sit'. Die Kleidung oben liegt im Eimer T (Instanzfarbe), Haut, Haare, Hose und
// Zubehör in F, Augen, Wangen und Schilder in G. Ursprung: Boden zwischen den Füßen (sitzend: Boden unter der
// Hüfte, die Sitzfläche liegt in 0,475 m Höhe wie bei der Bank), Blick nach +z.
// Dazu die belebte „Fangruppe“ (kit.build('fanGroup')): Körper verschmolzen, nur die Arme winken.
import * as THREE from 'three';
import { PAL, CITY, mix, rng, makeKit, compose, Bau } from './citycore.js';
import { bike } from './parts.js';
import { masse, tube, glatt, ik, dreh, sub, add as vadd, norm as vnorm } from './mensch.js';
import { DOG_AT } from './layout.js';
import { amStueck } from '../../util.js';

const TAU = Math.PI * 2;
const INK = 0x3b3537;
const CHEEK = 0xf29a9a;
const SHOE = [0x5a4a42, 0x3a3f47, 0xf2f0ea, 0x8a5a3c];
const PANTS = [0x4f6f9a, 0x5a5f69, 0x7a6a5a, 0x3f5f8a, 0x8a7f6f];
const SKIN = CITY.skin;
const HAIR = CITY.hair;

const _m = new THREE.Matrix4();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** fn in einem Rahmen ausführen, dessen +z entlang dir zeigt und der bei p liegt (für Augen, Wangen, Mund). */
function facing(b, p, dir, fn) {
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
  walk: { ar: [0.18, -0.9, -0.36], al: [-0.18, -0.88, 0.4], fr: [0.1, ANK, 0.2], fl: [-0.1, ANK + 0.012, -0.2], dip: 0.03 },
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
 * Die Plüschfigur (Kopf 1 : 3,2), seit Paket B11 nur noch für die Standbilder der Brunnen (brunnenfiguren.js); die
 * Menschen im Ort stehen auf dem Grundkörper aus mensch.js (figurNeu). p: s (Größe, 1 = Erwachsener), skin, hair:
 * { style, col }, pants, shoe, dress (Rock statt Hose), hat, pose, arms (false: ohne Arme), extra(b, P) für Zubehör
 * (P: Gelenkpunkte).
 */
function figure(b, p) {
  const { F, G, T } = b;
  const near = b.lod === 0;
  // eine Haltung ist ein Name aus POSES oder gleich ihre Angaben (die Schritte der Gehenden, walkFrames)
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
      T.lathe(0, y0 - 0.2 * s, 0, [[0.27 * s, 0], [0.25 * s, 0.1 * s], [0.21 * s, 0.32 * s]], 0xffffff, { seg: near ? 10 : 6, top: false, bottom: near, ks: [0.86, 0.93, 1] });
    } else {
      F.lathe(0, y0, 0, [[0.18 * s, 0], [0.212 * s, 0.17 * s]], pants, { seg: near ? 10 : 6, top: false, bottom: near, ks: [0.86, 1] });
    }
    T.lathe(0, y0 + 0.12 * s, 0, near ? [[0.212 * s, 0], [0.226 * s, 0.18 * s], [0.18 * s, 0.39 * s], [0.07 * s, 0.47 * s]] : [[0.212 * s, 0], [0.222 * s, 0.22 * s], [0.07 * s, 0.47 * s]], 0xffffff, { seg: near ? 10 : 6, top: false, ks: near ? [0.92, 1.02, 1.06, 1] : [0.92, 1.03, 1] });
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

// --- Grundkörper der Menschen (Paket B10, ausgerollt in B11; mensch.js) --------------------------------------------
// Entspannter Stand statt Stramm-Stehen: Arme leicht vom Körper weg (B11: 3,5° näher als im Prototyp) und angewinkelt, ein Fuß etwas vor und außen,
// die Knie weich (dip). Alle anderen Haltungen ziehen mit ihren Richtungen um; reach = wie weit die Hand von der
// Schulter weg ist (Anteil der Armlänge), so beugen sich die Ellbogen.
const NEU_POSES = {
  stand: { ar: [0.283, -0.949, 0.12], al: [-0.242, -0.957, 0.14], fr: [0.1, ANK, -0.01], fl: [-0.13, ANK, 0.09], dip: 0.012, reach: 0.88 },
  walk: { ...POSES.walk, reach: 0.92 },
  wave: { ...POSES.wave, reach: 0.9 },
  cheer: { ...POSES.cheer, reach: 0.95 },
  sit: { ...POSES.sit, reach: 0.86 },
  sign: { ...POSES.sign, ar: [0.22, 0.92, 0.36], al: [-0.22, 0.92, 0.36], reach: 0.97 }, // die Hände höher als die Haare: Das Gesicht bleibt frei
  film: { ...POSES.film, reach: 0.62 },
  play: { ...POSES.play, reach: 0.78 },
  // Becher vor der Brust, der andere Arm hängt (Weihnachtsmarkt)
  tasse: { ar: [-0.34, -0.28, 0.9], al: [-0.242, -0.957, 0.14], fr: [0.1, ANK, -0.01], fl: [-0.13, ANK, 0.09], dip: 0.012, reach: 0.55 },
};

/**
 * Eine Figur auf dem Grundkörper (mensch.js, Kopf 1 : 4,5). Dieselben Angaben wie figure (s, skin,
 * hair, pants, shoe, dress, hat, pose, arms, extra) und statur (1 schmal … 1,12 kräftig). Gesicht, Frisuren und Hüte
 * wie bei den Plüschfiguren, ihre Maße hängen am Kopf. P wie bei figure, dazu P.rumpf (Höhen und Querschnitte des
 * Rumpfs für Schürze und Weste). fein: von nahem doppelt so viele Ecken und ein runder Ellbogen (die Verkäufer auf dem
 * Weihnachtsmarkt: Beim Einkauf stehen sie einen Meter vor der Kamera, scenes/marktkauf.js). Die Beine nicht, die verdeckt
 * dort der Tresen.
 */
function figurNeu(b, p) {
  const { F, G, T } = b;
  const near = b.lod === 0;
  const fein = (b.fein = near && !!p.fein);
  const pname = p.pose ?? 'stand';
  const pose = typeof pname === 'object' ? { reach: 0.92, ...pname } : NEU_POSES[pname] ?? POSES[pname];
  const s = p.s ?? 1;
  const M = masse(s, p.statur ?? 1);
  const skin = p.skin ?? SKIN[0];
  const pants = p.pants ?? PANTS[0];
  const R = M.rumpf;
  const sit = !!pose.sit;
  const L1 = M.bein / 2;
  const hipY = sit ? 0.56 * s : M.hipY - (pose.dip ?? 0) * s * M.schritt;
  const dy = hipY - M.hipY; // um so viel liegt der Oberkörper tiefer (Sitzen, Schritt)
  // Gegendrehung des Oberkörpers, wenn die Arme beim Gehen gegeneinander schwingen
  const tw = pose.ar[1] < 0 && pose.al[1] < 0 && !sit ? -(pose.ar[2] - pose.al[2]) * 0.2 : 0;
  const seg = near ? 5 : 4;
  const P = {};
  const q = M.hr / 0.26; // Maßstab für Gesicht, Frisur und Hut (die Plüschfigur hat 0,26 m Kopfradius)
  b.organisch(() => b.at(0, 0, 0, 0, () => {
    // Beine: Hüfte – Knie – Knöchel als eine Röhre je Bein, Knie nach vorn gebeugt
    const feet = [];
    for (const [i, sx] of [[0, 1], [1, -1]]) {
      const hj = [sx * M.hipX, hipY, 0];
      let knee;
      let ankle;
      if (sit) {
        // Oberschenkel nach vorn, so tief, dass der Fuß den Boden erreicht; zu kurze Beine baumeln (Plüsch)
        const kneeY = Math.max(M.ANK + L1, hipY - L1 * 0.7);
        const dz = Math.sqrt(Math.max(0, L1 * L1 - (hipY - kneeY) ** 2));
        knee = [hj[0], kneeY, dz];
        ankle = [hj[0] * 1.05, Math.max(M.ANK, kneeY - L1), dz + 0.03 * s];
      } else {
        const f = i === 0 ? pose.fr : pose.fl;
        const t = [sx * M.hipX * (Math.abs(f[0]) / 0.1), f[1] * s, f[2] * s * M.schritt];
        const r = ik(hj, t, L1, L1, [0, 0, 1]);
        knee = r.mid;
        ankle = r.end;
      }
      const top = [hj[0], hj[1] + 0.05 * s, hj[2] - 0.01 * s];
      if (p.dress && !sit) {
        // unter dem Rock nur die Unterschenkel (Strumpf in Hautfarbe)
        tube(F, [vadd(knee, [0, 0.06 * s, 0]), ankle], [M.knie * 0.85, M.knoechel * 0.85], skin, { seg });
      } else if (p.dress) {
        tube(T, [top, knee], [M.oberschenkel * 1.12, M.knie * 1.12], 0xffffff, { seg, capB: near });
        tube(F, [knee, ankle], [M.knie * 0.8, M.knoechel * 0.85], skin, { seg });
      } else if (near || sit) {
        tube(F, [top, knee, ankle], [M.oberschenkel * 1.1, M.knie, M.knoechel], pants, { seg }); // oben etwas kräftiger: schließt an den Hüftring an (B11)
      } else {
        // fern: ein gerades Stück je Bein
        tube(F, [top, ankle], [M.oberschenkel, M.knoechel], pants, { seg });
      }
      feet.push(ankle);
    }
    // Keilschuhe: vorn flach, hinten etwas höher, die Sohle (unterster Ring bei lat −0,25) genau auf dem Boden
    const sohle = M.schuh * 0.6 * Math.sin(0.25);
    for (const f of feet) F.ball(f[0], f[1] - M.ANK + sohle, f[2] + 0.05 * s, M.schuh, p.shoe ?? SHOE[0], { ws: 4, hs: near ? 2 : 1, sz: 1.5, sy: 0.6, lat: [-0.25, Math.PI / 2] });
    // Rumpf: Becken (Hose) und Oberkörper (Instanzfarbe) mit ovalem Querschnitt und echten Schultern
    const span = M.yS - M.hipY;
    const yB = hipY - span * 0.07;
    const yH = hipY + span * 0.06;
    const yT = hipY + span * 0.4;
    const yBr = hipY + span * 0.74;
    const ySc = M.yS + dy + (M.yN - M.yS) * 0.2;
    const yK = M.yN + dy;
    const rs = fein ? 16 : near ? 8 : 6;
    if (p.dress && !sit) {
      // Rock von der Taille bis über das Knie, unten weiter (eine Bahn, Instanzfarbe)
      const kneeY = M.ANK + L1 + 0.04 * s;
      const sz = R.huefte[1] / R.huefte[0];
      T.lathe(0, kneeY, 0, [[R.huefte[0] * 1.42, 0], [R.huefte[0] * 1.08, yH - kneeY], [R.taille[0] * 1.02, yT - kneeY]], 0xffffff, { seg: rs, top: false, sz, ks: [0.86, 0.95, 1] });
    } else {
      // Becken: zwei Ringe (Hüfte, Taille), unten eine flache Spitze als Schritt
      if (near) tube(p.dress ? T : F, [[0, (yB + yH) / 2, 0], [0, yT, 0]], [R.huefte, R.taille], p.dress ? 0xffffff : pants, { seg: rs, side: [1, 0, 0], capA: 0.3, ks: [0.94, 1] });
      else tube(p.dress ? T : F, [[0, yB, 0], [0, yT, 0]], [R.huefte, R.taille], p.dress ? 0xffffff : pants, { seg: rs, side: [1, 0, 0], ks: [0.88, 1] });
    }
    if (near) tube(T, [[0, yT, 0], [0, yBr, 0], [0, ySc, 0], [0, yK, 0]], [R.taille, R.brust, R.schulter, R.kragen], 0xffffff, { seg: rs, side: [1, 0, 0], rot: [tw * 0.25, tw * 0.65, tw, tw], ks: [1, 1.02, 1.04, 1], capB: 0.3 });
    else tube(T, [[0, yT, 0], [0, ySc, 0], [0, yK, 0]], [R.taille, R.schulter, R.kragen], 0xffffff, { seg: rs, side: [1, 0, 0], rot: [tw * 0.3, tw, tw] });
    // Hals (nur die natürliche Fassung hat einen sichtbaren)
    const hc = [0, yK + M.hals + M.hr * 0.94, pose.tilt ? 0.01 * s : 0];
    if (near && M.hals > 0.02) tube(F, [[0, yK - 0.03 * s, 0], [0, hc[1] - M.hr * 0.6, 0]], [R.kragen[0] * 0.52, R.kragen[0] * 0.5], skin, { seg: fein ? 10 : 5, side: [1, 0, 0] });
    P.head = hc;
    P.hr = M.hr;
    const hr = M.hr;
    F.ball(hc[0], hc[1], hc[2], hr, skin, { ws: rs, hs: fein ? 10 : near ? 5 : 3, sy: 0.96 });
    if (near) {
      const mal = fein ? 2 : 1;
      // Gesicht wie bei den Plüschfiguren (Knopfaugen mit Glanzpunkt, Wangen, Näschen, Lächeln), am Kopf gemessen
      for (const sx of [-1, 1]) {
        const de = norm([sx * 0.34, 0.08, 0.94]);
        facing(b, add(hc, de, hr * 0.985), de, () => {
          G.disc(0, 0, 0.004, 0.05 * q, INK, { seg: 6 * mal });
          G.disc(-0.015 * q, 0.017 * q, 0.009, 0.016 * q, PAL.frame, { seg: 4 * mal, flat: true });
        });
        const dc = norm([sx * 0.56, -0.17, 0.81]);
        facing(b, add(hc, dc, hr * 0.99), dc, () => G.disc(0, 0, 0.002, 0.048 * q, mix(skin, CHEEK, 0.55), { seg: 6 * mal, flat: true }));
      }
      F.ball(hc[0], hc[1] - 0.03 * q, hc[2] + hr * 0.97, 0.036 * q, mix(skin, 0xb5523b, 0.18), { ws: 4 * mal, hs: 2 * mal, lat: [-0.6, Math.PI / 2] });
      const dm = norm([0, -0.33, 0.94]);
      facing(b, add(hc, dm, hr * 0.985), dm, () => {
        const pts = [];
        for (let i = 0; i <= 4 * mal; i++) {
          const a = Math.PI + (i / (4 * mal)) * Math.PI;
          pts.push([Math.cos(a) * 0.045 * q, Math.sin(a) * 0.03 * q + 0.008 * q, 0.003]);
        }
        G.poly(pts, mix(INK, 0xb5523b, 0.35), { flat: true });
      });
    }
    if (p.hair) hair(b, p.hair, hc, hr, q, true, near ? rs : 5);
    if (p.hat) p.hat(b, hc, hr, q);
    // Arme: Schulter – Ellbogen – Handgelenk als eine Röhre (Ärmel, Instanzfarbe), Fäustling in Hautfarbe
    const sh = [dreh([M.schulter, M.yS + dy, 0], tw), dreh([-M.schulter, M.yS + dy, 0], tw)];
    P.shoulders = sh;
    P.hands = [];
    for (const [i, q0] of sh.entries()) {
      const sx = i === 0 ? 1 : -1;
      const d = vnorm(i === 0 ? pose.ar : pose.al);
      const t = vadd(q0, d, M.arm * (pose.reach ?? 0.92));
      const { mid, end } = ik(q0, t, M.arm * 0.5, M.arm * 0.5, [sx * 0.45, -0.15, -1]);
      P.hands.push(end);
      if (p.arms === false) continue;
      // der Ärmel beginnt im Rumpf (keine offene Kante an der Schulter, auch nicht bei erhobenem Arm)
      const wrist = vadd(end, vnorm(sub(mid, end)), M.hand * 0.75);
      // Ansatz knapp innerhalb des Schultergelenks, mit kurzer runder Kuppe (runde Schulter statt offener Kante)
      const ansatz = vadd(q0, vnorm(sub(mid, q0)), -M.oberarm * 0.25);
      const [arm, dick] = [[ansatz, mid, wrist], [M.oberarm, M.ellbogen, M.handgelenk]];
      if (fein) tube(T, ...glatt(arm, dick), 0xffffff, { seg: 10, capA: 0.7 });
      else if (near || Math.abs(pose.reach ?? 0.92) < 0.85) tube(T, arm, dick, 0xffffff, { seg: near ? 5 : 4, capA: near ? 0.7 : false });
      else tube(T, [ansatz, wrist], [M.oberarm, M.handgelenk], 0xffffff, { seg: 4 });
      F.ball(end[0], end[1], end[2], M.hand, skin, { ws: fein ? 10 : near ? 5 : 4, hs: fein ? 6 : near ? 3 : 2, sx: 0.85 });
    }
    P.neckY = yK;
    P.s = s;
    P.rumpf = { yB, yH, yT, yBr, ySc, yK, R };
    if (p.extra) p.extra(b, P);
  }));
  const top = P.head[1] + P.hr + (p.hatH ?? 0.06) * q;
  const w = Math.max(0.62 * s, 2 * (M.schulter + 0.12 * s));
  return { w, d: (sit ? 0.75 : 0.5) * s * (sit ? Math.max(1, M.schritt * 0.9) : 1), h: Math.max(top, P.hands[0][1] + 0.1, P.hands[1][1] + 0.1), P };
}

/**
 * Frisuren: eine Kappe aus einer Teilkugel, die genau auf dem Kopf sitzt (gleicher Mittelpunkt, etwas größer) und
 * nach hinten gekippt ist: vorn bleibt die Stirn frei, hinten reicht sie tief in den Nacken. So entsteht kein
 * Schnitt zweier Kugeln mit zackiger Haarlinie.
 */
function hair(b, { style, col }, c, r, s, lean = false, wsNeu = 0) {
  const { F } = b;
  const near = b.lod === 0;
  // wsNeu: Teilung für den neuen Körper (B10), sonst wie bisher
  const ws = wsNeu || (near ? (lean ? 10 : 12) : 6);
  const ort = near && wsNeu > 0; // die Leute im Ort von nahem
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
      // Haarkranz unter dem Hut (nur mit Hut): Band um den Hinterkopf, von nahem mit denselben Kanten wie der Kopf (wsNeu:
      // acht Seiten, sonst klafft es bis 3 cm) und vorn an den Ohren auch von innen
      if (ort) for (const [a0, a1] of [[Math.PI / 2, Math.PI * 1.5], [Math.PI * 0.75, Math.PI / 2], [Math.PI * 1.5, Math.PI * 1.25]]) {
        F.ball(c[0], c[1], c[2], r * 1.04, col, { ws: a1 > a0 ? wsNeu / 2 : wsNeu / 8, hs: 2, lat: [-0.32, 0.4], top: false, a0, a1, facet: a1 < a0 });
      } else F.ball(c[0], c[1], c[2], r * 1.04, col, { ws: near ? 6 : 4, hs: 2, lat: [-0.32, 0.4], top: false, a0: 1.9, a1: TAU - 1.9 });
      break;
    case 'bob': {
      cap(0.02, 0.32, 1.07);
      // Vorhang bis zum Kinn an Seiten und Hinterkopf, vorn für das Gesicht offen
      const prof = [[r * 0.94, -r * 0.7], [r * 1.1, -r * 0.52], [r * 1.12, -r * 0.1], [r * 1.04, r * 0.3]];
      if (ort) prof.splice(1, 2, [r * 1.12, -r * 0.42]); // ein Ring weniger, dafür mit Innenseite (gleich viele Dreiecke)
      const seg = ort ? 8 : near ? 9 : 5;
      F.lathe(c[0], c[1], c[2], prof, col, { seg, a0: 0.95, a1: TAU - 0.95, top: false, ks: ort ? [0.8, 0.92, 1] : [0.8, 0.9, 1, 1] });
      // von nahem auch von innen: an Brunnenfiguren ganz (von unten sieht man neben dem Hals auf die Rückseite), im Ort
      // nur die zwei Seiten neben dem Gesicht (von vorn sah man dort durch die Haare auf den Hintergrund)
      const innen = (von, bis, n) => F.lathe(c[0], c[1], c[2], prof, col, { seg: n, a0: bis, a1: von, top: false, facet: true, k: 0.8 });
      const seite = ((TAU - 1.9) * 3) / 8;
      if (b.zu) innen(0.95, TAU - 0.95, seg);
      else if (ort) for (const von of [0.95, TAU - 0.95 - seite]) innen(von, von + seite, 3);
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

// --- Hüte und Zubehör ---------------------------------------------------------------------------------------------
const flatCap = (col) => (b, c, r, s) => {
  b.F.ball(c[0], c[1] + r * 0.18, c[2] - 0.01 * s, r * 1.08, col, { ws: 9, hs: 2, lat: [0.25, Math.PI / 2], sy: 0.85 });
  b.xf([c[0], c[1] + r * 0.42, c[2] + r * 0.82], [0.25, 0, 0], 1, () => b.F.cyl(0, 0, 0, r * 0.55, r * 0.6, 0.03 * s, col, { seg: 6, a0: -1.2, a1: 1.2, bottom: true }));
};
const policeCap = (b, c, r, s) => {
  const blue = 0x2f4f86;
  b.F.lathe(c[0], c[1] + r * 0.45, c[2] - 0.02 * s, [[r * 0.98, 0], [r * 1.12, 0.2 * s], [0, 0.25 * s]], blue, { seg: 10, bottom: true });
  b.F.lathe(c[0], c[1] + r * 0.42, c[2] - 0.02 * s, [[r * 1.0, 0], [r * 1.0, 0.07 * s]], PAL.frame, { seg: 10, top: false });
  b.xf([c[0], c[1] + r * 0.46, c[2] + r * 0.8], [0.35, 0, 0], 1, () => b.F.cyl(0, 0, 0, r * 0.5, r * 0.55, 0.025 * s, CITY.ink, { seg: 4, a0: -1.1, a1: 1.1, bottom: true }));
  b.G.disc(c[0], c[1] + r * 0.62, c[2] + r * 1.06, 0.045 * s, CITY.gold, { seg: 6 });
};
const helmet = (col) => (b, c, r, s) => {
  b.F.ball(c[0], c[1] + r * 0.12, c[2] - 0.02 * s, r * 1.14, col, { ws: 10, hs: 3, lat: [0.2, Math.PI / 2] });
  for (let i = -1; i <= 1; i++) b.G.box(c[0] + i * 0.08 * s, c[1] + r * 1.1, c[2] - 0.05 * s, 0.04 * s, 0.02 * s, 0.3 * s, PAL.frame);
};
// (rolle: der Umschlag schließt oben und unten an, für Gäste, neben denen man auf dem Platz steht)
const beanie = (col, rolle = false) => (b, c, r, s) => {
  // Mütze und Umschlag sitzen über den Augen (Augenoberkante bei etwa 0,28 r)
  b.F.ball(c[0], c[1], c[2], r * 1.08, col, { ws: 9, hs: 3, lat: [0.3, Math.PI / 2], sy: 1.08 });
  const rand = rolle && b.lod === 0 ? [[r, 0], [r * 1.12, 0.02 * s], [r * 1.1, 0.06 * s], [r * 0.86, 0.08 * s]] : [[r * 1.1, 0], [r * 1.1, 0.07 * s]];
  b.F.lathe(c[0], c[1] + r * 0.3, c[2], rand, mix(col, 0xffffff, 0.3), { seg: 9, top: false });
  b.F.ball(c[0], c[1] + r * 1.2, c[2], 0.07 * s, PAL.frame, { ws: 5, hs: 3 });
};
/** Rote Zipfelmütze mit weißem Saum, der Zipfel fällt zur Seite (die Verkäufer auf dem Weihnachtsmarkt). */
const zipfelmuetze = (b, c, r, s) => {
  const y = c[1] + r * 0.36;
  const spitze = [c[0] + r * 1.12, y + r * 0.52, c[2] - r * 0.1];
  const zipfel = [[c[0], y, c[2]], [c[0] + r * 0.06, y + r * 0.7, c[2]], [c[0] + r * 0.5, y + r * 1.1, c[2] - r * 0.05], spitze];
  const dick = [r * 1.02, r * 0.72, r * 0.4, r * 0.16];
  if (b.fein) tube(b.F, ...glatt(zipfel, dick), PAL.red, { seg: 14 });
  else tube(b.F, zipfel, dick, PAL.red, { seg: b.lod === 0 ? 7 : 5 });
  const saum = b.fein ? [[r * 1.02, 0], [r * 1.14, r * 0.05], [r * 1.18, r * 0.15], [r * 1.13, r * 0.26], [r * 1.0, r * 0.31]] : [[r * 1.04, 0], [r * 1.18, r * 0.14], [r * 1.04, r * 0.3]];
  b.F.lathe(c[0], y - r * 0.12, c[2], saum, PAL.frame, { seg: b.fein ? 16 : b.lod === 0 ? 8 : 5, top: false });
  b.F.ball(spitze[0], spitze[1], spitze[2], 0.08 * s, PAL.frame, { ws: b.fein ? 10 : 5, hs: b.fein ? 6 : 3 });
};
const strawHat = (b, c, r, s) => {
  const straw = 0xe9cf8a;
  b.F.lathe(c[0], c[1] + r * 0.5, c[2] - 0.02 * s, [[r * 1.7, 0], [r * 0.95, 0.05 * s], [r * 0.9, 0.2 * s], [0, 0.23 * s]], straw, { seg: 10, bottom: true, ks: [0.85, 0.95, 1, 1.05] });
  b.F.lathe(c[0], c[1] + r * 0.5 + 0.05 * s, c[2] - 0.02 * s, [[r * 0.935, 0], [r * 0.93, 0.05 * s]], PAL.red, { seg: 10, top: false });
};

/**
 * Maße des Hundes (dog) in seinen eigenen Koordinaten, für die Leine und ihre Prüfung (tools/leine-test.mjs): Rumpf
 * und Kopf als Ellipsoid (Mitte, Halbachsen), Halsband (Ring um die Mitte, Radius, Höhe), wohin die Leine am Halsband
 * greift (seitlich, zum Menschen hin, wo der Ring außerhalb des Fells liegt) und wie weit er sich im Sitzen dreht.
 */
export const HUND = {
  rumpf: { c: [0, 0.26, 0], r: [0.17, 0.17 * 0.85, 0.17 * 1.35] },
  kopf: { c: [0, 0.42, 0.2], r: [0.13, 0.13, 0.13] },
  schnauze: { c: [0, 0.38, 0.32], r: [0.06, 0.06, 0.072] },
  // das Schlappohr zum Menschen hin (b.xf im Hund: Kugel 0,055 m, hoch 1,6, flach 0,5, um 0,5 gekippt), großzügig
  ohr: { c: [-0.124, 0.436, 0.17], r: [0.075, 0.09, 0.035] },
  halsband: { c: [0, 0.3, 0.17], r: 0.1, h: 0.04 },
  griff: [-0.1, 0.33, 0.17],
  anflug: [-0.06, 0.02, 0],
  sitzDreh: 0.4,
};

/** Hund an der Leine (Plüsch, sitzt bei p, schaut nach +z). */
function dog(b, col = 0xc9a477, trot = null) {
  const { F, G } = b;
  const { rumpf, kopf, halsband } = HUND;
  // sitzend schaut er ein wenig zur Seite, trabend geradeaus; Plüsch wie die Figuren (organisch, curve.js WEICH)
  b.organisch(() => b.at(0, 0, 0, trot === null ? HUND.sitzDreh : 0, () => {
    F.ball(...rumpf.c, 0.17, col, { ws: 9, hs: 5, sz: 1.35, sy: 0.85 });
    F.ball(...kopf.c, kopf.r[0], col, { ws: 9, hs: 5 });
    F.ball(0, 0.38, 0.32, 0.06, mix(col, 0xffffff, 0.35), { ws: 6, hs: 3, sz: 1.2 });
    F.ball(0, 0.4, 0.38, 0.025, INK, { ws: 5, hs: 3 });
    for (const sx of [-1, 1]) {
      b.xf([sx * 0.1, 0.48, 0.17], [0, 0, sx * 0.5], 1, () => F.ball(0, -0.05, 0, 0.055, mix(col, 0x5a3a2a, 0.45), { ws: 6, hs: 3, sy: 1.6, sz: 0.5 }));
      G.disc(sx * 0.055, 0.46, 0.305, 0.022, INK, { seg: 6 });
      // trot (0 … 1, ein Doppelschritt): die Beine schwingen um die Hüfte, diagonal paarweise wie beim Traben
      for (const z of [0.12, -0.12]) {
        if (trot === null) F.cyl(sx * 0.08, 0, z, 0.045, 0.05, 0.2, col, { seg: 5 });
        else b.xf([sx * 0.08, 0.2, z], [0.42 * Math.sin((trot + (sx * z > 0 ? 0 : 0.5)) * TAU), 0, 0], 1, () => F.cyl(0, -0.2, 0, 0.045, 0.05, 0.2, col, { seg: 5 }));
      }
    }
    b.xf([0, 0.32, -0.2], [-0.8, 0, 0], 1, () => F.cyl(0, 0, 0, 0.035, 0.02, 0.2, col, { seg: 5 }));
    F.lathe(halsband.c[0], halsband.c[1], halsband.c[2], [[halsband.r, 0], [halsband.r, halsband.h]], PAL.red, { seg: 8, top: false });
  }));
}

// Wo der Hund neben seinem Menschen sitzt und wo das Fahrrad lehnt (Ursprung der Figur)
const BIKE_AT = [0.62, 0, 0.1];

/**
 * Die Leine von der Hand (Figur-Koordinaten) bis zum Halsband des Hundes bei DOG_AT (sitzend gedreht wie in dog, sonst
 * geradeaus): Punkte eines leicht durchhängenden Bogens. Michael 17.12.2026 („Clippingfehler“, Bild einer Passantin mit
 * Hund): Sie endete in der Mitte des Halsbands, also im Hals, und hing davor unter das Halsband durch den Rücken. Jetzt
 * greift sie seitlich außen am Ring (HUND.griff), und kein Punkt des Bogens liegt in Rumpf, Kopf, Schnauze oder Ohr: Wo er
 * hineinhinge, wird er nach außen geschoben (Abstand: Dicke der Leine und zwei Zentimeter Luft).
 */
export function leinePunkte(hand, sitzt) {
  const winkel = sitzt ? HUND.sitzDreh : 0;
  const c = Math.cos(winkel);
  const sn = Math.sin(winkel);
  // Hund-Koordinaten -> Figur-Koordinaten (b.at: Drehung um y, dann DOG_AT) und zurück
  const welt = ([x, y, z]) => [DOG_AT[0] + x * c + z * sn, y, DOG_AT[2] - x * sn + z * c];
  const lokal = ([x, y, z]) => {
    const dx = x - DOG_AT[0];
    const dz = z - DOG_AT[2];
    return [dx * c - dz * sn, y, dx * sn + dz * c];
  };
  // die letzten Zentimeter kommen von der Seite ans Halsband (HUND.anflug), unter dem Schlappohr durch; sonst striche
  // die Leine über die Flanke: Die Hand ist hinter dem Hund, der Ring sitzt dicht am Fell
  const end = welt(HUND.griff);
  const vor = welt(HUND.griff.map((v, i) => v + HUND.anflug[i]));
  const n = LEINE_TEILE - 1;
  const len = Math.hypot(vor[0] - hand[0], vor[1] - hand[1], vor[2] - hand[2]);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // durchhängen: ein Zwanzigstel der Länge in der Mitte (drei Stücke: so viele Dreiecke wie die Plüschfigur, B10)
    const p = [hand[0] + (vor[0] - hand[0]) * t, hand[1] + (vor[1] - hand[1]) * t - 0.05 * len * 4 * t * (1 - t), hand[2] + (vor[2] - hand[2]) * t];
    pts.push(i === 0 ? p : welt(ausDemHund(lokal(p), LEINE_R + 0.02)));
  }
  pts.push(end);
  return pts;
}
const LEINE_TEILE = 3;
const LEINE_R = 0.012;
/** Punkt (Hund-Koordinaten) aus Rumpf, Kopf, Schnauze und Ohr heraus: je Ellipsoid, um rand vergrößert, auf seine Hülle. */
function ausDemHund(p, rand) {
  let q = p;
  for (let k = 0; k < 3; k++) {
    for (const e of [HUND.rumpf, HUND.kopf, HUND.schnauze, HUND.ohr]) {
      const r = e.r.map((v) => v + rand);
      const d = [0, 1, 2].map((i) => (q[i] - e.c[i]) / r[i]);
      const m = Math.hypot(...d);
      if (m < 1 && m > 1e-6) q = [0, 1, 2].map((i) => e.c[i] + (d[i] / m) * r[i] * 1.001);
    }
  }
  return q;
}

/** Luftballon an der Schnur ab der Hand: Herzform aus zwei Kugeln und einer Spitze. */
function balloon(b, hand, col = PAL.red) {
  const { F, T } = b;
  const top = [hand[0] + 0.15, hand[1] + 0.95, hand[2] + 0.05];
  F.rod(hand, top, 0.012, CITY.ink, { seg: 4 });
  b.at(top[0], top[1] + 0.02, top[2], 0, () => {
    T.ball(-0.09, 0.22, 0, 0.13, col, { ws: 9, hs: 6, sz: 0.75, k: 1.08 });
    T.ball(0.09, 0.22, 0, 0.13, col, { ws: 9, hs: 6, sz: 0.75, k: 1.08 });
    T.lathe(0, 0.0, 0, [[0.0, 0], [0.12, 0.13], [0.16, 0.22]], col, { seg: 9, sz: 0.62, top: false, k: 1.04 });
    T.ball(0, 0.0, 0, 0.025, col, { ws: 5, hs: 3 });
  });
}

/** Gitarre quer vor dem Bauch (rechte Hand am Schallloch, linke am Hals): ausgestochene Achter-Silhouette. */
function guitar(b, P) {
  const { F, G } = b;
  const s = P.s;
  const [hr, hl] = P.hands;
  const body = [hr[0] - 0.02, hr[1] - 0.02, hr[2] + 0.02];
  const dir = norm([hl[0] - body[0], hl[1] - body[1], hl[2] - body[2]]);
  const pts = [];
  // (zehn Punkte: Mit Vorder- und Rückseite bleibt die Figur so unter den 500 Dreiecken der Plüschfigur)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    // zwei Bäuche: unten groß, oben klein, dazwischen die Taille
    const r = (Math.cos(a) > 0 ? 0.17 : 0.13) * s * (1 - 0.18 * Math.sin(a) ** 2);
    pts.push([Math.cos(a) * r + (Math.cos(a) > 0 ? 0.06 : -0.06) * s, Math.sin(a) * r * 0.95]);
  }
  facing(b, body, [0.12, 0.05, 1], () => {
    b.xf([0, 0, 0], [0, 0, Math.atan2(dir[1], dir[0]) + Math.PI], 1, () => {
      // mit Rückseite: Der Korpus ist breiter als der Bauch, von hinten sah man sonst durch ihn hindurch (Code-Audit 6)
      F.extrude(pts, -0.06 * s, 0.0, 0xd08a4a, { crease: 0.5 });
      G.disc(-0.01 * s, 0, 0.002, 0.05 * s, CITY.ink, { seg: 8 });
    });
  });
  F.rod(add(body, dir, 0.08), add(hl, dir, 0.12), 0.025 * s, CITY.wood, { seg: 5, caps: 'end' });
}

/** Offener Gitarrenkoffer mit ein paar Münzen auf dem Boden vor der Figur. */
function guitarCase(b) {
  const { F, G } = b;
  b.at(0, 0, 0, 0.3, () => {
    F.rbox(0, 0, 0, 0.42, 0.1, 0.95, 0.12, CITY.ink, { seg: 3 });
    F.rbox(0, 0.08, 0, 0.34, 0.03, 0.86, 0.1, 0xb5523b, { seg: 3 });
    for (let i = 0; i < 5; i++) G.disc(-0.08 + (i % 3) * 0.08, 0.115, -0.2 + i * 0.09, 0.025, CITY.gold, { up: true, seg: 6 });
  });
}

/**
 * Pappschild über dem Kopf, beide Hände greifen die Unterkante; key = Atlas-Feld der Fanschilder. (Bis zum 22.12.2026
 * hing es an einer Latte, die niemand hielt: Sie stand mitten vor dem Gesicht, die Hände leer daneben.)
 */
function fanSign(key) {
  return (b, P) => {
    const { F, G } = b;
    const [hr, hl] = P.hands;
    b.at((hr[0] + hl[0]) / 2, (hr[1] + hl[1]) / 2 - 0.02, (hr[2] + hl[2]) / 2 + 0.03, 0, () => {
      F.box(0, 0, -0.012, 0.86, 0.54, 0.02, 0xc9a477, { skip: 'b' });
      G.sign(0, 0.02, 0.002, 0.8, key);
    });
  };
}
/** Handy in beiden Händen vor dem Gesicht, Bildschirm zur Figur, Rückseite mit Kamera nach vorn. */
function phone(b, P) {
  const { F, G } = b;
  const [hr, hl] = P.hands;
  const mid = [(hr[0] + hl[0]) / 2, (hr[1] + hl[1]) / 2 + 0.08, (hr[2] + hl[2]) / 2 + 0.03];
  F.box(mid[0], mid[1] - 0.09, mid[2], 0.1, 0.18, 0.02, CITY.ink, { skip: 'b' });
  G.disc(mid[0] - 0.025, mid[1] + 0.05, mid[2] + 0.011, 0.012, mix(PAL.glassDark, 0xffffff, 0.3), { seg: 6 });
  G.disc(mid[0] + 0.02, mid[1] + 0.055, mid[2] + 0.011, 0.007, PAL.red, { seg: 5, flat: true });
}

// --- Arten ----------------------------------------------------------------------------------------------------------
// tints: Farben der Oberbekleidung (die erste ist die Vorgabe), poses: erlaubte Haltungen, p: Merkmale der Figur.
const CLOTH = CITY.cloth;
const KINDS = {
  mann: { tints: [CLOTH[1], CLOTH[3], CLOTH[2], CLOTH[0], CLOTH[8]], poses: ['stand', 'walk', 'wave', 'cheer', 'sit'], p: { statur: 1.1, skin: SKIN[1], hair: { style: 'short', col: HAIR[0] }, pants: PANTS[0] } },
  frau: { tints: [CLOTH[0], CLOTH[7], CLOTH[6], CLOTH[4], CLOTH[3]], poses: ['stand', 'walk', 'wave', 'cheer', 'sit'], p: { statur: 0.94, skin: SKIN[0], hair: { style: 'pony', col: HAIR[2] }, pants: PANTS[1], shoe: SHOE[1] } },
  frau2: { tints: [CLOTH[5], CLOTH[6], CLOTH[1], CLOTH[7]], poses: ['stand', 'walk', 'wave'], p: { statur: 0.96, skin: SKIN[3], hair: { style: 'curly', col: HAIR[1] }, dress: true, shoe: SHOE[3], lean: true } },
  opa: { tints: [0xb5523b, 0x6b7fa8, 0x7a8f5a], poses: ['stand', 'walk', 'sit'], p: { statur: 1.08, skin: SKIN[0], hair: { style: 'bald', col: HAIR[3] }, pants: PANTS[2], hat: flatCap(0x8a7f6f), hatH: 0.08, stick: true, lean: true } },
  oma: { tints: [0xb07cc6, 0xf4a6c0, 0x5fbfb0], poses: ['stand', 'walk', 'wave', 'sit'], p: { statur: 1.1, skin: SKIN[1], hair: { style: 'bun', col: HAIR[3] }, dress: true, shoe: SHOE[0], bag: true, lean: true } },
  kind: { tints: [CLOTH[3], CLOTH[0], CLOTH[1], CLOTH[2], CLOTH[7]], poses: ['stand', 'walk', 'wave', 'cheer'], p: { s: 0.66, skin: SKIN[2], hair: { style: 'curly', col: HAIR[4] }, pants: PANTS[3], shoe: SHOE[2], balloon: true, lean: true } },
  radler: { tints: [CLOTH[2], CLOTH[5], CLOTH[1]], poses: ['stand'], p: { skin: SKIN[1], hair: null, pants: PANTS[1], hat: helmet(0x3f8fd0), hatH: 0.14, bike: true } },
  gassi: { tints: [CLOTH[6], CLOTH[8], CLOTH[0]], poses: ['stand', 'walk'], p: { skin: SKIN[2], hair: { style: 'bob', col: HAIR[0] }, pants: PANTS[4], dog: true, lean: true } },
  markt: { tints: [CLOTH[2], CLOTH[0], CLOTH[1]], poses: ['stand', 'wave'], p: { statur: 1.12, skin: SKIN[1], hair: { style: 'bald', col: HAIR[4] }, pants: PANTS[2], hat: strawHat, hatH: 0.24, apron: true, lean: true } },
  musik: { tints: [CLOTH[4], CLOTH[8], CLOTH[0]], poses: ['play'], p: { skin: SKIN[3], hair: null, hat: beanie(0xe5483a), hatH: 0.12, pants: PANTS[1], guitar: true, lean: true } },
  polizei: { tints: [0x3f5f9a], poses: ['stand', 'wave'], p: { statur: 1.1, skin: SKIN[0], hair: { style: 'bald', col: HAIR[0] }, pants: 0x2f4f86, shoe: SHOE[1], hat: policeCap, hatH: 0.26, vest: true, lean: true } },
  fan: { tints: [CLOTH[0], CLOTH[3], CLOTH[1], CLOTH[2], CLOTH[7]], poses: ['cheer', 'wave', 'film', 'signHallo', 'signDanke', 'signEhre', 'signLive'], p: { skin: SKIN[0], hair: { style: 'short', col: HAIR[0] }, pants: PANTS[3] } },
  fan2: { tints: [CLOTH[7], CLOTH[6], CLOTH[4], CLOTH[0]], poses: ['cheer', 'wave', 'film', 'signHallo', 'signDanke'], p: { skin: SKIN[2], hair: { style: 'pony', col: HAIR[0] }, pants: PANTS[1] } },
};
/** Schürze vorn über dem ovalen Rumpf, von unter der Hüfte bis zur Brust. */
const schuerze = (farbe) => (b, P) => {
  const s = P.s;
  const { yB, yH, yT, yBr, R } = P.rumpf;
  const sz = R.huefte[1] / R.huefte[0];
  const prof = [[R.huefte[0] * 1.08, yB - 0.1 * s - yB], [R.huefte[0] * 1.07, yH - yB], [R.taille[0] * 1.07, yT - yB], [R.brust[0] * 1.06, yBr - yB]];
  b.F.lathe(0, yB, 0, prof, farbe, { seg: b.fein ? 12 : 6, a0: -0.95, a1: 0.95, top: false, sz, ks: [0.9, 1, 1.02, 1] });
};
/**
 * Der Hausmeister von La Famila (Wunsch des Eigentümers, 22.12.2026; world/xxl/lafamila.js): Blaumann, Schiebermütze und
 * Schürze („Ich kenne Hausmeister … auch immer so eine Schürze“, youtu.be/pybrIitrUk8?t=4428). Eine freundliche
 * Spielfigur, kein Abbild: Der echte ist eine Privatperson. Seine Arme bewegt die Welt (armGeometries).
 */
export const HAUSMEISTER = { tint: 0x2f6fc0, skin: SKIN[1], s: 1.08, statur: 1.12, schuerze: 0xd8c79c, grau: 0x9a9a96 };
/** Buschige graue Brauen und ein Schnauzer, nur aus der Nähe. */
const brauenUndBart = (farbe) => (b, P) => {
  if (b.lod !== 0) return;
  const q = P.hr / 0.26;
  const auf = (d, fn) => facing(b, add(P.head, norm(d), P.hr * 0.97), norm(d), fn);
  for (const sx of [-1, 1]) {
    auf([sx * 0.35, 0.3, 0.9], () => b.xf([0, 0, 0], [0, 0, sx * -0.14], 1, () => b.F.rbox(0, -0.02 * q, 0.006 * q, 0.13 * q, 0.04 * q, 0.035 * q, 0.015 * q, farbe, { seg: 1 })));
    auf([sx * 0.15, -0.2, 0.96], () => b.xf([0, 0, 0], [0, 0, sx * -0.3], 1, () => b.F.ball(0, 0, 0.004 * q, 0.05 * q, farbe, { ws: 6, hs: 4, sx: 1.35, sy: 0.55, sz: 0.6 })));
  }
};

// Auf dem Weihnachtsmarkt (weihnachtsmarkt-plan.js): Gäste mit Bommelmütze und Schal, in der Haltung „tasse“ mit einem
// Becher in der Hand, dazu wer hinter dem Tresen steht. Eigene Liste und eigene Art (kind 'advent', wie Walte), damit sie
// außerhalb der Adventszeit niemand unter die Passanten mischt.
const ADVENT = {
  adventwirt: { tints: [0x3f7d55, 0x8a4a3a, 0x3f5f8a], poses: ['stand', 'wave'], p: { statur: 1.12, skin: SKIN[1], hair: { style: 'bald', col: HAIR[4] }, pants: PANTS[2], hat: zipfelmuetze, hatH: 0.32, apron: true, lean: true, fein: true } },
  adventmann: { tints: [0x4f6f9a, 0x6b5a4a, 0x3f7d55, 0x5a5f69], poses: ['stand', 'tasse'], p: { statur: 1.12, skin: SKIN[0], hair: null, pants: PANTS[1], hat: beanie(0x3f7d55, true), hatH: 0.14, schal: PAL.red, becher: 0x3f6fa8 } },
  adventfrau: { tints: [0xb5523b, 0x8f5f9a, 0xd9b36a, 0x4f7f8f], poses: ['stand', 'tasse'], p: { statur: 0.98, skin: SKIN[2], hair: { style: 'bob', col: HAIR[2] }, dress: true, shoe: SHOE[3], hat: beanie(PAL.red, true), hatH: 0.14, schal: 0xf6e3b8, becher: PAL.red } },
  adventkind: { tints: [CLOTH[3], CLOTH[0], CLOTH[1], CLOTH[7]], poses: ['stand', 'wave'], p: { s: 0.66, skin: SKIN[0], hair: null, pants: PANTS[3], shoe: SHOE[2], hat: beanie(0x3f8fd0, true), hatH: 0.14, schal: PAL.red } },
};
const SIGNS = { signHallo: 'f:hallo', signDanke: 'f:danke', signEhre: 'f:ehre', signLive: 'f:live' };

function makePerson(b, kind, poseName, o = {}) {
  const K = KINDS[kind] ?? ADVENT[kind];
  const sign = SIGNS[poseName];
  const pose = sign ? 'sign' : poseName;
  const p = { ...K.p, pose, arms: o.arms };
  const extras = [];
  if (sign) extras.push(fanSign(sign));
  if (poseName === 'film') extras.push(phone);
  if (K.p.guitar) extras.push(guitar);
  if (K.p.stick && pose !== 'sit') {
    extras.push((bb, P) => bb.F.rod(P.hands[0], [P.hands[0][0] + 0.05, 0, P.hands[0][2] + 0.12], 0.022, CITY.woodDark, { seg: 5, caps: true }));
  }
  if (K.p.bag && pose !== 'sit') {
    extras.push((bb, P) => {
      const h = P.hands[1];
      bb.F.rod([h[0], h[1] - 0.02, h[2]], [h[0], h[1] - 0.08, h[2] + 0.06], 0.014, CITY.woodDark, { seg: 4 });
      bb.F.rod([h[0], h[1] - 0.02, h[2]], [h[0], h[1] - 0.08, h[2] - 0.06], 0.014, CITY.woodDark, { seg: 4 });
      bb.F.rbox(h[0], h[1] - 0.28, h[2], 0.12, 0.22, 0.26, 0.05, 0xb5523b, { seg: 1 });
    });
  }
  if (K.p.apron) extras.push(schuerze(PAL.frame));
  if (K.p.schal) {
    // Schal um den Hals, ein Ende hängt vorn über die Brust
    extras.push((bb, P) => {
      const s = P.s;
      const { yK, yBr, R } = P.rumpf;
      const r = R.kragen[0];
      bb.F.lathe(0, yK - 0.05 * s, 0, [[r * 0.95, 0], [r * 1.62, 0.045 * s], [r * 0.5, 0.11 * s]], K.p.schal, { seg: bb.lod === 0 ? 8 : 5, top: false });
      bb.xf([0.055 * s, yK, r * 1.35], [-0.12, 0, 0.12], 1, () => bb.F.box(0, yBr - yK - 0.1 * s, 0, 0.085 * s, yK - yBr + 0.1 * s, 0.03 * s, K.p.schal));
    });
  }
  if (poseName === 'tasse') extras.push((bb, P) => bb.F.lathe(P.hands[0][0], P.hands[0][1] - 0.02, P.hands[0][2] + 0.045, [[0.042, 0], [0.052, 0.12]], K.p.becher, { seg: 6, bottom: true }));
  if (K.p.vest) {
    extras.push((bb, P) => {
      const s = P.s;
      const near = bb.lod === 0;
      // Gürtel um die Taille, Schnalle vorn, Stern auf der Brust
      const { yT, yBr, R } = P.rumpf;
      const sz = R.taille[1] / R.taille[0];
      bb.F.lathe(0, yT - 0.035 * s, 0, [[R.taille[0] * 1.04, 0], [R.taille[0] * 1.04, 0.06 * s]], CITY.ink, { seg: near ? 8 : 6, top: false, sz });
      if (!near) return;
      bb.F.box(0, yT - 0.027 * s, R.taille[1] * 1.04 - 0.004, 0.07 * s, 0.045 * s, 0.022 * s, CITY.gold, { skip: 'kb' });
      const a = -0.32;
      const rx = R.brust[0] * 0.98;
      const rz = R.brust[1] * 0.98;
      const pz = [Math.sin(a) * rx, yBr, Math.cos(a) * rz + 0.004];
      facing(bb, pz, norm([Math.sin(a) / rx, 0.05, Math.cos(a) / rz]), () => {
        const pts = [[0, 0, 0]];
        for (let i = 0; i <= 10; i++) {
          const u = Math.PI / 2 + (i / 10) * TAU;
          const rr = (i % 2 ? 0.017 : 0.038) * s;
          pts.push([Math.cos(u) * rr, Math.sin(u) * rr, 0]);
        }
        bb.G.poly(pts, CITY.gold, { flat: true });
      });
    });
  }
  const extra = (bb, P) => extras.forEach((fn) => fn(bb, P));
  const info = figurNeu(b, { ...p, extra });
  // Leine bis zum Halsband des Hundes, der als eigener Baustein daneben sitzt (dogFor)
  // (o.trabt: der Hund trabt mit, walkFrames; sonst sitzt er als eigener Baustein, gedreht wie in dog)
  if (K.p.dog && b.lod === 0) {
    const pts = leinePunkte(info.P.hands[0], !o.trabt);
    if (o.leine) o.leine.push(pts);
    for (let i = 1; i < pts.length; i++) b.F.rod(pts[i - 1], pts[i], LEINE_R, PAL.red, { seg: 3 });
  }
  const balloonPose = K.p.balloon && (pose === 'stand' || pose === 'walk');
  // Schilder ragen über den Kopf: die Höhe zählt bis zur Oberkante des Schilds (Sichtprüfung, Schattenhülle)
  const h = sign ? Math.max(info.h, 2.2) : info.h;
  // weicher Bodenfleck unter den Füßen (citycore.js compose, B3); wer sitzt, sitzt auf etwas mit eigenem
  const fleck = pose === 'sit' ? undefined : [0.8 * (K.p.s ?? 1), 0.7 * (K.p.s ?? 1)];
  return { w: info.w, d: info.d, h, pose: poseName, person: kind, sit: pose === 'sit', with: K.p.dog ? 'dog' : K.p.bike ? 'bikeLean' : K.p.guitar ? 'guitarCase' : balloonPose ? 'balloon_' + pose : undefined, fleck };
}

/** Die Figuren-Bausteine: Art_Haltung, Walte, Luftballons. */
function figurDefs() {
  const defs = {};
  const fig = figurNeu;
  for (const [kind, K] of Object.entries(KINDS)) {
    for (const pose of K.poses) {
      defs[kind + '_' + pose] = {
        kind: 'person', tints: K.tints, far: true, fade: 0.9, low: 0.84,
        make: (b) => makePerson(b, kind, pose),
      };
    }
  }
  for (const [art, K] of Object.entries(ADVENT)) {
    for (const pose of K.poses) defs[art + '_' + pose] = { kind: 'advent', tints: K.tints, far: true, fade: 0.9, low: 0.84, make: (b) => makePerson(b, art, pose) };
  }
  // Walte (Memes, „Wo ist Walte?“): versteckt sich in manchen Folgen hinter dem Zielbrunnen und filmt mit dem Handy –
  // gelbe Mütze, grüne Jacke. Eine eigene Art (kind 'walte'), damit ihn keine Zufallswahl unter die Leute mischt; der
  // Ort baut ihn als verstecktes Stück (city.js group.walte), das nur BrunnenTV zeigt (scenes/tv.js)
  defs.walte = {
    kind: 'walte', tints: [0x2f8f5b], far: true, fade: 0.9, low: 0.84,
    make: (b) => {
      const info = fig(b, { skin: SKIN[1], hair: { style: 'bald', col: HAIR[1] }, pants: PANTS[1], hat: beanie(0xf2c230), hatH: 0.12, pose: 'film', extra: phone });
      return { w: info.w, d: info.d, h: info.h, pose: 'film', person: 'walte', fleck: [0.8, 0.7] };
    },
  };
  // Der Hausmeister von La Famila, ohne Arme und als eigene Art wie Walte: keine Zufallswahl mischt ihn unter die Leute
  defs.hausmeister = {
    kind: 'hausmeister', tints: [HAUSMEISTER.tint], far: true, fade: 0.9, low: 0.84,
    make: (b) => {
      const { s, statur, skin } = HAUSMEISTER;
      const zubehoer = (bb, P) => {
        schuerze(HAUSMEISTER.schuerze)(bb, P);
        brauenUndBart(HAUSMEISTER.grau)(bb, P);
      };
      const info = fig(b, { s, statur, skin, hair: { style: 'bald', col: HAIR[3] }, pants: 0x2b4f86, shoe: SHOE[1], hat: flatCap(0x5f6670), hatH: 0.08, pose: 'stand', arms: false, extra: zubehoer });
      return { w: info.w, d: info.d, h: info.h, pose: 'stand', person: 'hausmeister', fleck: [0.8, 0.7] };
    },
  };
  // Luftballon des Kindes: Ursprung wie die Figur (gleiche Lage), die Schnur beginnt in ihrer Hand
  for (const pose of ['stand', 'walk']) {
    defs['balloon_' + pose] = {
      kind: 'small', tints: [PAL.red], far: true, fade: 0.1,
      make: (b) => {
        const P = fig(new Bau(), { ...KINDS.kind.p, pose }).P;
        balloon(b, P.hands[0], 0xffffff);
        return { w: 0.5, d: 0.4, h: P.hands[0][1] + 1.25, at: [0, 0, 0] };
      },
    };
  }
  return defs;
}
const defs = figurDefs();
// (die Luftballons stehen in der Liste wie früher hinter dem Rad: dieselbe Reihenfolge der Bausteine wie vor B10)
const BALLONS = { balloon_stand: defs.balloon_stand, balloon_walk: defs.balloon_walk };
delete defs.balloon_stand;
delete defs.balloon_walk;

// Begleiter als eigene kleine Bausteine; ihr Platz neben der Figur steht in info.at (in Figur-Koordinaten)
defs.dog = { kind: 'animal', tints: [0xc9a477, 0x8a5a3c, 0xf2f0ea, 0x3a3f47], far: true, fade: 0.5, low: 0.86, make: (b) => (dog(b, 0xffffff), { w: 0.4, d: 0.7, h: 0.6, at: DOG_AT, fleck: [0.6, 0.85] }) };
/** Taube: rundlicher Körper, Köpfchen mit Schnabel, Schwanzfächer; pickt (o.peck) oder schaut geradeaus. */
function pigeon(b, peck) {
  b.organisch(() => taube(b, peck));
}
function taube(b, peck) {
  const { F, G } = b;
  const grey = 0x9aa3b5;
  F.ball(0, 0.1, 0, 0.075, grey, { ws: 8, hs: 4, sz: 1.45, sy: 0.9 });
  F.ball(0, 0.135, 0.05, 0.06, mix(grey, 0x6f8f9f, 0.4), { ws: 7, hs: 3, sz: 1.1 });
  const hy = peck ? 0.1 : 0.2;
  const hz = peck ? 0.16 : 0.1;
  F.ball(0, hy, hz, 0.042, mix(grey, 0x5a6f8a, 0.3), { ws: 7, hs: 4 });
  b.xf([0, hy - 0.005, hz + 0.035], [Math.PI / 2 + (peck ? 0.5 : 0), 0, 0], 1, () => F.cyl(0, 0, 0, 0.012, 0.002, 0.035, 0xe0a46a, { seg: 4, top: false }));
  for (const sx of [-1, 1]) G.disc(sx * 0.03, hy + 0.012, hz + 0.022, 0.009, INK, { seg: 5 });
  b.xf([0, 0.11, -0.1], [0.35, 0, 0], 1, () => F.extrude([[-0.035, 0], [0.035, 0], [0.05, -0.1], [-0.05, -0.1]], -0.006, 0.006, mix(grey, CITY.ink, 0.35), { crease: 0.4 }));
  for (const sx of [-1, 1]) F.rod([sx * 0.025, 0.04, 0.01], [sx * 0.025, 0, 0.02], 0.006, 0xe08a7a, { seg: 3 });
}
defs.pigeon = { kind: 'animal', far: false, fade: 0.2, make: (b) => (pigeon(b, false), { w: 0.16, d: 0.3, h: 0.25 }) };
defs.pigeonPeck = { kind: 'animal', far: false, fade: 0.2, make: (b) => (pigeon(b, true), { w: 0.16, d: 0.3, h: 0.2 }) };
defs.bikeLean = { kind: 'small', far: true, fade: 0.6, make: (b) => (bike(b, 0, 0, 0x4fae6a), { w: 0.6, d: 1.4, h: 1.05, at: BIKE_AT }) };
Object.assign(defs, BALLONS);
defs.guitarCase = { kind: 'small', far: false, fade: 0.2, make: (b) => (guitarCase(b), { w: 0.6, d: 1.0, h: 0.12, at: [0.25, 0, 0.75] }) };

// --- Die Fangruppe: Körper verschmolzen, Arme als Instanzen, die winken ---------------------------------------------
const ARM_FANS = ['fan', 'fan2', 'mann', 'frau', 'kind'];
let armGeos = null;
/**
 * Ein Arm des Grundkörpers (mensch.js, Erwachsener) hängt am Schultergelenk im Ursprung gestreckt nach unten (−y):
 * Ärmel (weiß, für die Instanzfarbe) und Fäustling. Kinder und Staturen skaliert die Instanz (armMass).
 */
export function armGeometries() {
  if (armGeos) return armGeos;
  const M = masse();
  // weich wie die Figur, ohne Kontakt-AO (der Ursprung ist die Schulter, nicht der Boden)
  const sleeve = new Bau({ fuss: 0 });
  sleeve.organisch(() => tube(sleeve.T, [[0, M.oberarm * 0.25, 0], [0, -M.arm * 0.5, 0], [0, -M.arm + M.hand * 0.75, 0]], [M.oberarm, M.ellbogen, M.handgelenk], 0xffffff, { seg: 6, capA: 0.7 }));
  const hand = new Bau({ fuss: 0 });
  hand.organisch(() => hand.T.ball(0, -M.arm, 0, M.hand, 0xffffff, { ws: 6, hs: 4, sx: 0.85 }));
  armGeos = { sleeve: sleeve.done({}).tint, hand: hand.done({}).tint };
  return armGeos;
}
/** Schultergelenk (x, y) des stehenden Körpers ohne Arme (body:Art) und Maßstab k des Arms gegenüber armGeometries. */
export function armMass(p) {
  const s = p.s ?? 1;
  const M = masse(s, p.statur ?? 1);
  const dip = NEU_POSES.stand.dip * s * M.schritt;
  return { x: M.schulter, y: M.yS - dip, k: M.arm / masse().arm };
}
defs.fanGroup = {
  kind: 'people',
  info: { w: 8, d: 3.5, h: 2.0, animated: true },
  /**
   * o: n (Zahl der Fans, 4 … 16), seed, w/d (Fläche), signs (true: einige halten Schilder), schild (schild(fan, grundfeld)
   * → Atlas-Feld, das der Fan statt seines Grundfelds hochhält, schilder.js; ohne: seines)
   */
  build(kit, o = {}) {
    const n = Math.max(4, Math.min(16, o.n ?? 9));
    const rnd = rng(o.seed ?? 7);
    const W = o.w ?? 8;
    const D = o.d ?? 3.5;
    const items = [];
    const arms = [];
    const signs = ['signHallo', 'signDanke', 'signEhre', 'signLive'];
    // Zwei, drei lockere Reihen; vorne die Kleinen
    for (let i = 0; i < n; i++) {
      const row = i % 3;
      const x = -W / 2 + ((i + 0.5) / n) * W + (rnd() - 0.5) * 0.3;
      const z = -row * (D / 3) - rnd() * 0.25;
      const ry = (rnd() - 0.5) * 0.5;
      let kind = ARM_FANS[Math.floor(rnd() * ARM_FANS.length)];
      if (row === 0 && i % 4 === 1) kind = 'kind';
      // Jeder Vierte hält ein Schild hoch, und das tun nur die beiden Fans mit eigener Haltung dafür
      const holdSign = o.signs !== false && i % 4 === 2;
      if (holdSign && !KINDS[kind].poses.includes('signHallo')) kind = i % 8 === 2 ? 'fan' : 'fan2';
      const K = KINDS[kind];
      const tint = K.tints[Math.floor(rnd() * K.tints.length)];
      const film = !holdSign && i % 5 === 3 && KINDS[kind].poses.includes('film');
      if (holdSign || film) {
        const pose = holdSign ? signs[Math.floor(rnd() * 4) % (kind === 'fan' ? 4 : 2)] : 'film';
        items.push({ g: kit.geo(kind + '_' + pose), x, z, ry, tint, schild: o.schild ? (grundfeld) => o.schild(i, grundfeld) : null });
        continue;
      }
      items.push({ g: kit.geo('body:' + kind), x, z, ry, tint });
      const A = armMass(K.p);
      for (const side of [1, -1]) {
        arms.push({ x, z, ry, s: A.k, side, sy: A.y, sx: A.x, tint, skin: K.p.skin ?? SKIN[0], ph: rnd() * TAU, both: i % 2 === 0, speed: 5 + rnd() * 3 });
      }
    }
    const g = compose(kit.core, items);
    const A = armGeometries();
    const sleeves = new THREE.InstancedMesh(A.sleeve, kit.matte, arms.length);
    const hands = new THREE.InstancedMesh(A.hand, kit.matte, arms.length);
    const c = new THREE.Color();
    arms.forEach((a, k) => {
      sleeves.setColorAt(k, c.setHex(a.tint));
      hands.setColorAt(k, c.setHex(a.skin));
    });
    for (const m of [sleeves, hands]) {
      m.castShadow = true;
      m.receiveShadow = true;
      // Die Arme bleiben in der Hülle der Gruppe, die Instanzen selbst haben keine eigene
      m.frustumCulled = false;
      g.add(m);
    }
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const set = (t) => {
      arms.forEach((a, k) => {
        // Winken: Arm schräg nach oben, schwingt um die Blickachse; wer nicht mit beiden winkt, lässt links hängen
        const up = a.side > 0 || a.both;
        const sw = Math.sin(t * a.speed + a.ph + (a.side > 0 ? 0 : 1.3));
        const roll = up ? a.side * (2.45 + 0.35 * sw) : a.side * 0.27;
        e.set(up ? 0.15 : 0.06, a.ry, roll, 'YXZ');
        q.setFromEuler(e);
        const cs = Math.cos(a.ry);
        const sn = Math.sin(a.ry);
        pos.set(a.x + a.side * a.sx * cs, a.sy, a.z - a.side * a.sx * sn);
        scl.setScalar(a.s);
        _m.compose(pos, q, scl);
        sleeves.setMatrixAt(k, _m);
        hands.setMatrixAt(k, _m);
      });
      sleeves.instanceMatrix.needsUpdate = true;
      hands.instanceMatrix.needsUpdate = true;
    };
    set(0);
    g.userData.update = set;
    g.userData.info = { w: W + 1, d: D + 0.6, h: 2.0, n, animated: true };
    return g;
  },
};
for (const kind of ARM_FANS) {
  defs['body:' + kind] = { kind: 'part', tints: KINDS[kind].tints, far: true, fade: 0.9, low: 0.84, make: (b) => figurNeu(b, { ...KINDS[kind].p, pose: 'stand', arms: false }) };
}

// --- Gehende: Schritte zum Abspielen (kit/walkers.js) -----------------------------------------------------------
// Wer im Ort den Gehweg entlanggeht, geht wirklich: dieselbe Figur in WALK_FRAMES Bildern eines Doppelschritts und
// einmal stehend (am Ende des Wegs, beim Umdrehen). Alle Bilder einer Art haben dieselben Ecken in derselben
// Reihenfolge, so lassen sie sich Ecke für Ecke überblenden. Ein Fuß steht die erste Hälfte des Doppelschritts auf
// dem Boden und gleitet dabei gleichmäßig um STRIDE · s nach hinten – geht die Figur genau so schnell voran (walkers.js),
// bleibt er am Boden stehen; die zweite Hälfte schwingt er in einem flachen Bogen nach vorn.
export const WALK_FRAMES = 10;
const STEP_Z = 0.2; // halbe Schrittlänge (Knöchel vor und hinter der Hüfte), wie die alte Haltung 'walk'
const LIFT = 0.07; // so hoch hebt der schwingende Fuß ab
/** Länge eines Doppelschritts eines Erwachsenen (m): zweimal von vorn nach hinten. */
export const STRIDE = 4 * STEP_Z;
/** Arten, die gehen können (die alten Haltungen kind_walk usw.). */
export const WALK_KINDS = Object.keys(KINDS).filter((k) => KINDS[k].poses.includes('walk'));

function footAt(p) {
  if (p < 0.5) return [STEP_Z - 4 * STEP_Z * p, 0];
  const q = (p - 0.5) * 2;
  return [-STEP_Z + 2 * STEP_Z * q * q * (3 - 2 * q), LIFT * Math.sin(Math.PI * q)];
}
/**
 * Haltung im Doppelschritt g (0 … 1): rechter Fuß setzt bei 0 vorn auf, der linke bei 0,5. Die Arme schwingen gegen
 * die Beine; wer rechts etwas hält (Stock, Leine), schwingt den Arm nur wenig. Am tiefsten ist der Körper, wenn beide
 * Füße am Boden sind.
 */
function walkPose(g, hold) {
  const [zr, yr] = footAt(g % 1);
  const [zl, yl] = footAt((g + 0.5) % 1);
  const sw = Math.cos(g * TAU);
  return {
    ar: [0.18, -0.9, -0.38 * sw * (hold ? 0.3 : 1)],
    al: [-0.18, -0.9, 0.38 * sw],
    fr: [0.1, ANK + yr, zr],
    fl: [-0.1, ANK + yl, zl],
    dip: 0.03 * (0.5 + 0.5 * Math.cos(g * 2 * TAU)),
  };
}
const STAND_POSE = { ...POSES.stand, dip: 0 };

/**
 * Die Bilder einer gehenden Art: { walk: [Geometrien je Bild], stand, s (Größe), hold, dog (Platz des Hundes in
 * Figur-Koordinaten oder null) }; jede Geometrie wie kit.geo() (tint, fixed, gloss …). dogCol: Fell des Hundes (nur
 * 'gassi': er trabt an der Leine mit).
 */
export const walkFrames = (kind, dogCol) => amStueck(schrittRaten(kind, dogCol));
/** walkFrames in Teilen (xxl/raten.js), je Teil ein Bild. */
export function* schrittRaten(kind, dogCol = 0xc9a477) {
  const K = KINDS[kind];
  const hold = !!(K.p.stick || K.p.dog);
  const leine = [];
  const make = (pose, trot) => {
    const b = new Bau({ lod: 0, fade: 0.9, low: 0.84 });
    makePerson(b, kind, pose, { trabt: true, leine });
    if (K.p.dog) b.at(DOG_AT[0], 0, DOG_AT[2], 0, () => dog(b, dogCol, trot));
    return b.done({ name: kind + '_gehend', kind: 'person', tints: K.tints });
  };
  const walk = [];
  for (let i = 0; i < WALK_FRAMES; i++) {
    walk.push(make(walkPose(i / WALK_FRAMES, hold), (i / WALK_FRAMES * 2) % 1));
    yield;
  }
  // längere Beine als die Plüschfigur, längere Schritte (mensch.js masse().schritt); der Fuß am Boden gleitet mit
  const s = K.p.s ?? 1;
  const schritt = masse(s, K.p.statur ?? 1).schritt;
  const stand = make(STAND_POSE, 0);
  // leine: Punkte der Leine je Bild (die Schritte, dann der Stand), für tools/leine-test.mjs
  return { walk, stand, s, stride: STRIDE * s * schritt, hold, dog: K.p.dog ? DOG_AT : null, leine };
}

/** Punkte der Leine einer stehenden Art mit Hund (Baustein art_haltung), der Hund sitzt daneben: für die Prüfung. */
export function leineVon(name) {
  const [kind, pose] = name.split('_');
  const leine = [];
  makePerson(new Bau({ lod: 0 }), kind, pose, { leine });
  return leine[0] ?? null;
}

/** Menschen. kit.pick(rnd, { kinds, poses }) wählt einen passenden Namen. */
export function createPeopleKit(F) {
  const kit = makeKit(F, defs);
  kit.kinds = Object.keys(KINDS);
  kit.posesOf = (kind) => KINDS[kind].poses.slice();
  kit.pick = (rnd, { kinds = null, poses = null } = {}) => {
    const all = kit.list('person').filter((n) => {
      const [k, p] = n.split('_');
      return (!kinds || kinds.includes(k)) && (!poses || poses.includes(p));
    });
    return all[Math.floor(rnd() * all.length)];
  };
  return kit;
}

// Für die Brunnenfiguren (brunnenfiguren.js): dieselbe Plüschfigur als Standbild, mit Hüten und dem Blick-Rahmen
export { figure as plushFigure, flatCap, helmet, strawHat, beanie, facing, POSES };
