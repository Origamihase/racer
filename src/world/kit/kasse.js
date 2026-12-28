// Der Supermarkt mit Kasse 2 an der Parklücke von Königsbrunn (#576). Am 03.11.2024 und am 23.02.2026 saß Adam dort in einem echten
// Supermarkt an der Kasse (youtu.be/Y9PHiBktB7o, youtu.be/1id6oxNrd5k). Was hier passiert, spielt game/erlebnis.js
// (data-erlebnis-kasse.js).
//
// Den Markt haben wir uns ausgedacht, auch die Farben und das Schild: Er heißt nur SUPERMARKT. Zum Platz und zur Straße ist er
// offen, damit man die Kasse schon vom Wagen aus sieht. Hinten steht ein Regal, rechts die Getränke, davor das Band, die Kasse und
// darüber das Schild „Kasse 2“.
//
// Laufband, Kassenbon, Geldlade und der Kunde kommen aus world/xxl/kasse.js: Sie bewegen sich.
import { PAL, mix } from './citycore.js';
import { leuchtschrift } from './leuchtschrift.js';
import { einkaufswagen } from './marktware.js';
import { frei } from './stil.js';

/**
 * Maße (m): Ursprung in der Mitte der Grundfläche auf dem Platz, die Front schaut nach +z, zum heranfahrenden Wagen, die linke Seite
 * zur Straße. Der Tresen steht quer: oben – seine Oberkante, z – seine Mitte, t – so tief, von x0 (hier liegt, was bezahlt ist) bis x1
 * (hier legt der Kunde auf). band: das Laufband von … bis, breit: so breit ist es, scan: Mitte des Scanners (x, z), so nah,
 * dass Mini Adams kurze Arme hinkommen.
 */
export const KASSE = { w: 5.4, d: 3.6, boden: 0.12, h: 2.74, x0: -1.5, x1: 1.98, z: 0.12, t: 0.56, oben: 0.88, band: [-0.05, 1.9], breit: 0.4, scan: [-0.25, 0.02] };
const K = KASSE;

export const KASSE_FARBEN = frei({
  wand: PAL.chalk, tuerkis: PAL.door[0], hell: PAL.frame, boden: PAL.concrete, tresen: PAL.birch, band: PAL.ink, metall: PAL.steel, dunkel: PAL.darkMetal, licht: PAL.brass, regal: PAL.steel, rot: PAL.red,
});
const C = KASSE_FARBEN;
/** Wo das Schild „Kasse 2“ hängt: Mitte und Unterkante. */
export const SCHILD = { x: -0.25, y: 2.08, z: -0.3, w: 1.06, h: 0.36 };
/** Wo der Kassenbon herauskommt, und wo die Lade aufgeht. */
export const DRUCKER = { x: -0.93, y: K.oben + 0.13, z: -0.03 };
export const LADE = { x: -0.72, y: K.oben - 0.17, z: K.z - K.t / 2 };
/** Mini Adams Stuhl: Mitte und Oberkante der Sitzfläche. */
export const STUHL = { x: -0.25, y: 0.79, z: -0.36 };

// Bunte Packungen im Regal: nur Farben, keine Marke
const PACKUNG = [PAL.awning[0], PAL.awning[1], PAL.awning[2], PAL.awning[3], PAL.wall[1], PAL.wall[5], PAL.chalk, PAL.door[2], PAL.crown[1], PAL.orange, PAL.lavendel[1]];
const wuerfel = (i) => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};

function huelle(b) {
  const { F, G, L } = b;
  const near = !b.lod;
  const { w, d, h, boden } = K;
  const [X, Z] = [w / 2, d / 2];
  F.box(0, 0, 0, w, boden, d, C.boden, { skip: 'b' });
  if (near) {
    // Fliesen: helle Fugen
    for (let i = 1; i < 9; i++) F.box(-X + (i * w) / 9, boden, 0, 0.016, 0.003, d - 0.02, C.hell, { skip: 'b' });
    for (let i = 1; i < 6; i++) F.box(0, boden, -Z + (i * d) / 6, w - 0.02, 0.0036, 0.016, C.hell, { skip: 'b' });
  }
  // hinten und rechts eine Wand (alles ein Stück versetzt: Zwei Flächen in derselben Ebene flimmern)
  F.box(0, boden, -Z + 0.06, w - 0.06, h - boden, 0.08, C.wand, { skip: 'b' });
  F.box(X - 0.06, boden, 0.05, 0.08, h - boden, d - 0.16, C.wand, { skip: 'b' });
  G.rect(-0.05, boden, -Z + 0.106, w - 0.24, h - boden - 0.05, C.wand, { licht: true });
  b.at(X - 0.106, 0, 0.05, -Math.PI / 2, () => G.rect(0, boden, 0, d - 0.24, h - boden - 0.05, C.wand, { licht: true, k: 0.95 }));
  for (const [x, z] of [[-X + 0.065, Z - 0.065], [X - 0.065, Z - 0.065], [-X + 0.065, -Z + 0.065]]) F.box(x, 0, z, 0.16, h, 0.16, C.hell, { skip: 'tb' });
  // Blende mit der Schrift, vorn und zur Straße, darüber ein flaches Dach
  const blende = 0.66;
  F.box(0, h - 0.02, Z - 0.03, w + 0.08, blende, 0.13, C.tuerkis, { skip: 't' });
  F.box(-X + 0.03, h - 0.02, -0.06, 0.13, blende, d - 0.12, C.tuerkis, { skip: 't' });
  F.box(X - 0.03, h - 0.02, -0.06, 0.13, blende, d - 0.12, C.tuerkis, { skip: 't' });
  F.box(0, h - 0.02, -Z + 0.055, w - 0.1, blende, 0.1, C.tuerkis, { skip: 't' });
  F.box(0, h + blende - 0.02, 0.02, w + 0.16, 0.07, d + 0.04, C.hell);
  leuchtschrift(b, 'SUPERMARKT', 0, h + 0.13, Z + 0.047, 0.4, C.hell, { dick: 0.1 });
  b.at(-X - 0.047, 0, 0, -Math.PI / 2, () => leuchtschrift(b, 'SUPERMARKT', 0, h + 0.17, 0, 0.3, C.hell, { dick: 0.1 }));
  F.box(0, h - 0.05, 0, w - 0.1, 0.05, d - 0.1, C.hell, { skip: 'tfkrl' });
  tresen(b);
  if (!near) {
    F.box(-0.1, boden, -Z + 0.3, w - 0.7, 1.7, 0.36, mix(PAL.awning[3], PAL.awning[2], 0.4), { skip: 'bk' });
    F.box(X - 0.3, boden, -0.1, 0.36, 1.7, d - 1.2, mix(PAL.awning[1], C.hell, 0.4), { skip: 'br' });
    return masse(blende);
  }
  for (const x of [-1.5, 0.3, 1.9]) L.box(x, h - 0.1, -0.2, 1.2, 0.045, 0.1, PAL.haze, { flat: true });
  regal(b);
  getraenke(b);
  schild(b);
  b.at(2.05, boden, 1.28, 0.35, () => einkaufswagen(b));
  return masse(blende);
}
const masse = (blende) => ({
  w: K.w, d: K.d, h: K.h + blende + 0.06, steht: { breit: K.w, tief: K.d, rand: 0.6 },
  regendach: { halb: K.w / 2 + 0.06, hinten: -K.d / 2, vorn: K.d / 2 + 0.04, h: K.h }, fleck: [K.w + 0.4, K.d + 0.4],
});

/** Das Regal an der Rückwand: vier Böden, darauf Packungen in Gruppen, davor die Preisschiene. */
function regal(b) {
  const { F } = b;
  const [von, bis] = [-2.5, 2.05];
  const [z, t] = [-K.d / 2 + 0.29, 0.34];
  const mitte = (von + bis) / 2;
  F.box(mitte, K.boden, z - 0.02, bis - von, 0.12, t - 0.04, C.dunkel, { skip: 'b' });
  for (const x of [von, mitte, bis]) F.box(x, K.boden, z - 0.155, 0.045, 2.02, 0.03, C.metall, { skip: 'b' });
  for (let e = 0; e < 4; e++) {
    const y = K.boden + 0.12 + e * 0.47;
    F.box(mitte, y, z, bis - von + 0.02, 0.03, t, C.regal);
    F.box(mitte, y - 0.012, z + t / 2 + 0.006, bis - von + 0.02, 0.05, 0.012, e % 2 ? C.rot : C.tuerkis);
    let x = von + 0.06;
    for (let i = 0; x < bis - 0.16; i++) {
      const s = i + e * 31;
      const [b1, h1, n] = [0.09 + 0.09 * wuerfel(s), 0.17 + 0.2 * wuerfel(s + 7), 2 + Math.floor(wuerfel(s + 3) * 3)];
      const col = PACKUNG[Math.floor(wuerfel(s + 11) * PACKUNG.length)];
      const dose = wuerfel(s + 19) > 0.7;
      for (let k = 0; k < n && x < bis - b1; k++, x += b1 + 0.012) {
        if (dose) {
          F.cyl(x + b1 / 2, y + 0.03, z + 0.03, b1 * 0.48, b1 * 0.48, h1 * 0.75, col, { seg: 9 });
          F.cyl(x + b1 / 2, y + 0.03 + h1 * 0.25, z + 0.03, b1 * 0.49, b1 * 0.49, h1 * 0.22, C.hell, { seg: 9 });
        } else {
          F.box(x + b1 / 2, y + 0.03, z + 0.03, b1, h1, 0.2, col, { skip: 'bk' });
          F.rect(x + b1 / 2, y + 0.03 + h1 * 0.52, z + 0.1315, b1 * 0.7, h1 * 0.26, mix(col, C.hell, 0.75));
        }
      }
      x += 0.045;
    }
  }
}

/** Rechts die Getränke: drei Böden mit Flaschen hinter einer hellen Rückwand. */
function getraenke(b) {
  const { F, G } = b;
  const [von, bis] = [-1.2, 1.0];
  b.at(K.w / 2 - 0.29, 0, 0, -Math.PI / 2, () => {
    const mitte = (von + bis) / 2;
    F.box(mitte, K.boden, 0, bis - von, 0.16, 0.34, C.dunkel, { skip: 'b' });
    G.rect(mitte, K.boden + 0.16, -0.155, bis - von - 0.06, 1.72, PAL.skyHorizon, { licht: true });
    for (const x of [von, bis]) F.box(x, K.boden, 0, 0.05, 1.94, 0.35, C.tuerkis, { skip: 'b' });
    F.box(mitte, K.boden + 1.88, 0, bis - von + 0.05, 0.12, 0.36, C.tuerkis);
    for (let e = 0; e < 3; e++) {
      const y = K.boden + 0.16 + e * 0.57;
      F.box(mitte, y, 0, bis - von - 0.04, 0.025, 0.3, C.regal);
      const n = 15;
      for (let i = 0; i < n; i++) {
        const x = von + 0.12 + (i * (bis - von - 0.24)) / (n - 1);
        const col = PACKUNG[Math.floor(wuerfel(Math.floor(i / 3) + e * 5 + 40) * PACKUNG.length)];
        F.cyl(x, y + 0.025, 0.03, 0.052, 0.052, 0.24, col, { seg: 9 });
        F.cyl(x, y + 0.265, 0.03, 0.052, 0.02, 0.09, mix(col, C.hell, 0.35), { seg: 9 });
        F.cyl(x, y + 0.355, 0.03, 0.022, 0.022, 0.03, C.hell, { seg: 7 });
      }
    }
  });
}

/** Der Tresen: rechts das Band, in der Mitte der Scanner, links die Mulde für alles, was bezahlt ist, und die Kasse. */
function tresen(b) {
  const { F, L } = b;
  const { x0, x1, z, t, oben, boden } = K;
  const mitte = (x0 + x1) / 2;
  const lang = x1 - x0;
  F.box(mitte, boden, z + 0.03, lang - 0.12, 0.1, t - 0.16, C.dunkel, { skip: 'b' });
  F.box(mitte, boden + 0.09, z + 0.02, lang - 0.02, oben - boden - 0.15, t - 0.06, C.tresen, { skip: 'b' });
  if (b.lod) {
    F.box(mitte, oben - 0.07, z, lang, 0.07, t, C.hell);
    F.box((K.band[0] + K.band[1]) / 2, oben - 0.01, z + 0.03, K.band[1] - K.band[0], 0.012, K.breit, C.band, { skip: 'b' });
    return;
  }
  F.box(mitte, boden + 0.42, z + t / 2 - 0.006, lang - 0.02, 0.11, 0.012, C.tuerkis, { skip: 'k' });
  // Deckplatte: ein Rahmen um das Band
  const [bz0, bz1] = [z + 0.03 - K.breit / 2, z + 0.03 + K.breit / 2];
  const [vz0, vz1] = [z - t / 2, z + t / 2];
  const platte = (x, zz, w, d) => F.box(x, oben - 0.07, zz, w, 0.07, d, C.hell);
  platte((K.band[0] + x1) / 2 + 0.001, (vz0 + bz0) / 2, x1 - K.band[0] + 0.02, bz0 - vz0);
  platte((K.band[0] + x1) / 2 + 0.001, (bz1 + vz1) / 2, x1 - K.band[0] + 0.02, vz1 - bz1);
  platte((K.band[1] + x1) / 2, (bz0 + bz1) / 2, x1 - K.band[1], K.breit);
  platte((x0 + K.band[0]) / 2, z, K.band[0] - x0, t);
  F.box((K.band[0] + K.band[1]) / 2, oben - 0.05, (bz0 + bz1) / 2, K.band[1] - K.band[0], 0.044, K.breit, C.band, { skip: 'b' });
  for (const x of [K.band[0] + 0.012, K.band[1] - 0.012]) F.rod([x, oben - 0.012, bz0], [x, oben - 0.012, bz1], 0.014, C.metall, { seg: 7 });
  // Scanner: eine Scheibe mit rotem Licht
  const [sx, sz] = K.scan;
  F.box(sx, oben - 0.002, sz, 0.32, 0.012, 0.29, C.metall, { skip: 'b' });
  F.box(sx, oben + 0.009, sz, 0.26, 0.003, 0.23, C.band, { skip: 'b' });
  for (const r of [-0.5, 0.5]) b.xf([sx, oben + 0.0135, sz], [0, r, 0], 1, () => L.box(0, 0, 0, 0.2, 0.002, 0.008, C.rot, { flat: true }));
  // die Mulde links: ein Rand rundherum
  const [mx0, mx1] = [x0 + 0.02, -0.98];
  for (const s of [-1, 1]) F.box((mx0 + mx1) / 2, oben, z + s * (t / 2 - 0.02), mx1 - mx0, 0.05, 0.03, C.metall, { skip: 'b' });
  F.box(mx0, oben, z, 0.03, 0.05, t - 0.02, C.metall, { skip: 'b' });
  // Kasse: Bildschirm auf einem Fuß, zu Mini Adam gedreht, daneben der Drucker für den Kassenbon
  b.at(-0.72, 0, -0.04, -0.94, () => {
    F.rbox(0, oben, 0, 0.2, 0.03, 0.15, 0.01, C.dunkel, { seg: 1 });
    F.cyl(0, oben + 0.03, 0, 0.018, 0.018, 0.14, C.dunkel, { seg: 8 });
    b.xf([0, oben + 0.25, 0], [0.18, Math.PI, 0], 1, () => {
      F.rbox(0, -0.1, 0, 0.29, 0.2, 0.035, 0.015, C.dunkel, { seg: 2, bottom: true });
      L.box(0, -0.082, 0.0185, 0.255, 0.164, 0.002, PAL.skyHorizon, { flat: true });
      for (let i = 0; i < 5; i++) F.box(-0.035, 0.05 - i * 0.027, 0.0205, 0.15 - (i % 3) * 0.03, 0.011, 0.001, C.dunkel, { skip: 'k' });
      F.box(0.082, -0.066, 0.0205, 0.065, 0.045, 0.001, PAL.signGreen, { skip: 'k' });
    });
  });
  F.rbox(DRUCKER.x, oben, DRUCKER.z - 0.02, 0.16, 0.12, 0.17, 0.02, C.dunkel, { seg: 2 });
  F.box(DRUCKER.x, oben + 0.119, DRUCKER.z, 0.1, 0.004, 0.012, C.band, { skip: 'b' });
  // der Drehstuhl
  const S = STUHL;
  F.rbox(S.x, S.y - 0.055, S.z, 0.34, 0.055, 0.32, 0.025, C.tuerkis, { seg: 2, bottom: true });
  F.cyl(S.x, boden + 0.05, S.z, 0.024, 0.024, S.y - boden - 0.1, C.metall, { seg: 9 });
  for (let i = 0; i < 5; i++) F.rod([S.x, boden + 0.055, S.z], [S.x + Math.sin(i * 1.2566) * 0.21, boden + 0.02, S.z + Math.cos(i * 1.2566) * 0.21], 0.016, C.dunkel, { seg: 6, caps: true });
  F.rod([S.x, S.y - 0.03, S.z - 0.14], [S.x, S.y + 0.14, S.z - 0.2], 0.016, C.dunkel, { seg: 6 });
  F.rbox(S.x, S.y + 0.1, S.z - 0.2, 0.3, 0.2, 0.045, 0.02, C.tuerkis, { seg: 2, bottom: true });
  // die Schiene für die Warentrenner, auf Mini Adams Seite neben dem Band
  for (const zz of [bz0 - 0.012, vz0 + 0.012]) F.rod([K.band[0] + 0.06, oben + 0.012, zz], [K.band[1] - 0.1, oben + 0.012, zz], 0.009, C.metall, { seg: 6, caps: true });
}

/** Das Schild über der Kasse, an zwei Stangen von der Decke; es leuchtet: Kasse 2 ist offen. */
function schild(b) {
  const { F, L } = b;
  const { x, y, z, w, h } = SCHILD;
  for (const s of [-1, 1]) F.rod([x + s * w * 0.36, y + h - 0.02, z], [x + s * w * 0.36, K.h - 0.04, z], 0.014, C.metall, { seg: 6 });
  F.rbox(x, y, z, w, h, 0.1, 0.03, C.tuerkis, { seg: 2, bottom: true });
  L.box(x + w * 0.34, y + 0.045, z + 0.046, 0.24, h - 0.09, 0.012, C.licht, { flat: true });
  leuchtschrift(b, 'KASSE', x - w * 0.142, y + 0.112, z + 0.056, 0.137, C.hell, { dick: 0.105 });
  leuchtschrift(b, '2', x + w * 0.34, y + 0.075, z + 0.063, 0.21, C.dunkel, { dick: 0.11 });
}

/** Parkschild vor der Lücke, unter dem P: ein Einkaufswagen (platzladen.js parkschild). */
export function kasseZeichen(b, y) {
  const { F } = b;
  const blau = PAL.signBlue;
  F.extrude([[-0.13, y + 0.16], [0.14, y + 0.16], [0.18, y + 0.33], [-0.17, y + 0.33]], 0.045, 0.062, blau, { caps: 'f' });
  if (b.lod) return;
  // Griff, Gestell und zwei Räder
  F.extrude([[-0.25, y + 0.35], [-0.19, y + 0.35], [-0.115, y + 0.1], [0.15, y + 0.1], [0.15, y + 0.075], [-0.14, y + 0.075], [-0.21, y + 0.325], [-0.25, y + 0.325]], 0.045, 0.062, blau, { caps: 'f' });
  for (const x of [-0.09, 0.1]) F.extrude(Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * Math.PI * 2) * 0.026, y + 0.045 + Math.sin((i / 12) * Math.PI * 2) * 0.026]), 0.045, 0.062, blau, { caps: 'f' });
}

/** Meldet den Markt mit prop(name, kind, make, o) im Baukasten der Straße an (platzladen.js). */
export const kasse2 = (prop) => prop('platzKasse', 'market', huelle, { tints: [0xffffff] });
