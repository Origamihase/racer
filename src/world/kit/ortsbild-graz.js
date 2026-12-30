// Graz, das Rathaus am Hauptplatz, wie man es hinter dem Erzherzog-Johann-Brunnen sieht: in der Mitte die Halle mit den vier
// weißen Figuren, der Balkon, die Uhr und die große Kuppel, an den Ecken zwei kleinere, rechts die Laube und der runde Erker.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zur Straße, bei z = 0 endet der Balkon.
import { DECKE, FASSADE, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { figur } from './ortsbild-muenster.js';

const S = 0.86;
const SOCKEL = mix(mix(FASSADE.creme, FASSADE.kalk, 0.55), FASSADE.zink, 0.12); // die Quader unten
const FARBE = {
  wand: mix(FASSADE.creme, STEIN.kalk, 0.22), hell: mix(FASSADE.creme, FASSADE.weiss, 0.6), nische: mix(FASSADE.kalk, FASSADE.muschel, 0.45), figur: FASSADE.weiss,
  holz: mix(FASSADE.nussbaum, P.ink, 0.35), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(DUNKEL, FASSADE.muschel, 0.25), marmor: mix(mix(FASSADE.zink, LACK.taube, 0.35), FASSADE.weiss, 0.25), roetlich: mix(STEIN.tuff, STEIN.kalk, 0.4),
  schiefer: mix(DECKE.schiefer, P.ink, 0.45), rippe: mix(FASSADE.zink, FASSADE.weiss, 0.25), blech: mix(FASSADE.blech, FASSADE.zink, 0.5), eisen: mix(P.darkMetal, P.ink, 0.3), laden: mix(LACK.tanne, P.ink, 0.15), schild: mix(LACK.tanne, DECKE.gras, 0.25), panther: FASSADE.weiss, rot: mix(LACK.weinrot, P.ink, 0.1),
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss und die Höhen -----------------------------------------------------------------------------------------------
const [MITTE, ECKE, FLUEGEL, HINTEN] = [-1.9, -3.1, -3.5, -14]; // Wände von vorn nach hinten: Mittelbau, Ecktürme, Flügel, Rückseite
const [HM, HE, XE] = [5.95, 2.5, 18.9]; // halbe Breite des Mittelbaus und eines Eckturms, Mitte der Ecktürme
const RAND = XE + HE;
const [BAND, GURT, SOHL, TRAUFE] = [4.7, 7.4, 11.7, 14.6]; // Gesimse über dem Erdgeschoss, dem Halbgeschoss und dem Hauptgeschoss, Dach
const ACHSEN = [7.3, 9.95, 12.6, 15.25];
const ZWISCHEN = [8.62, 11.27, 13.92]; // hier sitzen die Muschelnischen, darüber die Gauben

/** Achteck mit der Schlüsselweite 2·a um die Achse (x, z), eine Seite zeigt nach vorn. */
const acht = (a, x = 0, z = 0) => ngon(8, a / Math.cos(Math.PI / 8), Math.PI / 8, 0, 0, x, z);

/** Bogenfenster: helles Gewände, dunkelbraune Sprossen. sprossen: Zahl der Querriegel. */
function bogenfenster(b, x, y, w, h, wo, { rahmen = 0.16, sprossen = 1 } = {}) {
  const { F, G, lod } = b;
  const { hell, holz, glas } = FARBE;
  const n = lod ? 4 : 8;
  F.extrude(arch(x, w + 2 * rahmen, y, h + rahmen, n), 0, lod ? 0.04 : 0.09, hell, { caps: 'f', sides: !lod });
  if (!lod) F.extrude(arch(x, w, y, h, n), 0.09, 0.105, holz, FLACH);
  G.extrude(arch(x, w - 0.12, y + 0.06, h - 0.12, n), 0.11, 0.12, glas, { ...FLACH, licht: b.brennt(wo, y) });
  if (lod) return;
  F.rect(x, y, 0.135, 0.07, h - 0.02, holz);
  for (let i = 1; i <= sprossen; i++) F.rect(x, y + ((h - w / 2) * i) / sprossen, 0.14, w, 0.07, holz);
}
/** Zwei schmale Bogenfenster nebeneinander, dazwischen eine rötliche Säule. */
function paar(b, x, y, w, h, wo) {
  const { F, lod } = b;
  for (const s of [-1, 1]) bogenfenster(b, x + s * w * 0.27, y, w * 0.4, h, wo, { rahmen: 0.1 });
  if (!lod) F.cyl(x, y, 0.12, 0.085, 0.075, h - w * 0.22, FARBE.roetlich, { seg: 5 });
  F.box(x, y - 0.2, 0.06, w + 0.3, 0.18, 0.2, FARBE.hell, { skip: 'k', bottom: true });
}
/** Rechteckiges Fenster des Halbgeschosses. */
function eckfenster(b, x, y, w, h, wo) {
  const { F, G, lod } = b;
  const { hell, holz, glas } = FARBE;
  F.box(x, y - 0.12, 0.03, w + 0.36, h + 0.3, 0.1, hell, { skip: 'k', bottom: true });
  F.rect(x, y, 0.095, w, h, holz);
  G.rect(x, y + 0.07, 0.11, w - 0.14, h - 0.14, glas, { licht: b.brennt(wo, y) });
  if (lod) return;
  F.rect(x, y, 0.125, 0.08, h, holz);
  F.rect(x, y + h * 0.62, 0.13, w, 0.08, holz);
}
/** Hauptgeschoss: zwei Bögen unter einem kleinen Giebel. */
function hauptfenster(b, x, wo) {
  const { F, lod } = b;
  const { hell } = FARBE;
  F.box(x, 8.1, 0.02, 1.76, 2.62, 0.08, hell, { skip: 'k', bottom: true });
  b.at(x, 0, 0.055, 0, () => paar(b, 0, 8.35, 1.3, 2.05, wo));
  F.box(x, 10.66, 0.12, 2.1, 0.14, 0.32, hell, { skip: 'k', bottom: true });
  F.extrude([[x - 1.02, 10.8], [x + 1.02, 10.8], [x, 11.28]], 0, 0.26, hell, { caps: 'f' });
  if (!lod) for (const s of [-1, 1]) F.box(x + s * 0.78, 7.72, 0.1, 0.16, 0.38, 0.22, hell, { skip: 'k', bottom: true });
}
/** Nische mit Muschel im Bogen, darunter eine Konsole. */
function muschelnische(b, x, y, w, h) {
  const { F, lod } = b;
  const { hell, nische } = FARBE;
  const n = lod ? 4 : 8;
  F.extrude(arch(x, w + 0.2, y, h + 0.1, n), 0, 0.05, hell, { caps: 'f', sides: !lod });
  F.extrude(arch(x, w, y, h, n), 0.05, 0.065, nische, FLACH);
  if (lod) return;
  F.frust(x, y - 0.44, 0.08, w * 0.4, 0.1, w * 1.05, 0.3, 0.44, hell, { skip: 'k', bottom: true });
  const m = y + h - w / 2;
  for (const a of [-0.9, -0.3, 0.3, 0.9]) F.extrude(outward([[x, m], [x + Math.sin(a - 0.13) * w * 0.46, m + Math.cos(a - 0.13) * w * 0.46], [x + Math.sin(a + 0.13) * w * 0.46, m + Math.cos(a + 0.13) * w * 0.46]]), 0.065, 0.08, hell, FLACH);
}
/** Brüstung aus Stein von x0 bis x1 in der Ebene z: Sockel, durchbrochene Felder, Handlauf. */
function bruestung(b, x0, x1, y, z, h = 1.05) {
  const { F, lod } = b;
  const { hell } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  if (lod) { F.box(m, y, z, l, h, 0.24, hell, { skip: 'b' }); return; }
  F.box(m, y, z, l, 0.16, 0.26, hell, { skip: 'b' });
  F.box(m, y + h - 0.16, z, l + 0.02, 0.16, 0.3, hell, { bottom: true });
  const n = Math.max(2, Math.round(l / 0.44));
  for (let i = 0; i < n; i++) F.box(x0 + ((i + 0.5) / n) * l, y + 0.15, z, i % 5 === 2 ? 0.3 : 0.17, h - 0.3, 0.16, hell, { skip: 'tb' });
}
/** Gesims in der Wandebene, breit um x. */
function gesims(b, x, y, breit, vor, h = 0.3, farbe = FARBE.hell) {
  const { F, lod } = b;
  F.box(x, y - h, vor / 2 - 0.02, breit, h, vor + 0.04, farbe, { skip: 'k', bottom: true });
  if (!lod) F.box(x, y - h * 1.7, 0.02, breit - vor, h * 0.7, vor * 0.6, farbe, { skip: 'k', bottom: true });
}
/** Kleine Konsolen unter dem Dachgesims. */
function konsolen(b, x, y, breit, z, abstand) {
  if (b.lod) return;
  const n = Math.round(breit / abstand);
  for (let i = 0; i <= n; i++) b.F.box(x + (i / n - 0.5) * breit, y, z, 0.2, 0.24, 0.34, FARBE.hell, { skip: 'kt', bottom: true });
}
/** Großer Bogen im Erdgeschoss mit Schlussstein: Schaufenster oder Tor. */
function ladenbogen(b, x, w, h, wo) {
  const { F, G, lod } = b;
  const { hell, holz, glas } = FARBE;
  const n = lod ? 5 : 10;
  F.extrude(arch(x, w + 0.44, 0, h + 0.22, n), 0, 0.08, hell, { caps: 'f', sides: !lod });
  F.extrude(arch(x, w, 0, h, n), 0.08, 0.095, holz, FLACH);
  G.extrude(arch(x, w - 0.2, 0.5, h - 0.6, n), 0.1, 0.11, glas, { ...FLACH, licht: b.brennt(wo, 1) });
  F.box(x, h - 0.12, 0.07, 0.34, 0.5, 0.2, hell, { skip: 'k', bottom: true });
  if (lod) return;
  F.rect(x, 0.5, 0.125, 0.09, h - 0.62, holz);
  F.rect(x, h - w / 2 - 0.1, 0.13, w - 0.16, 0.1, holz);
}
/** Wetterfahne auf der Stange. */
function fahne(b, x, y, z, h, s = 1) {
  const { F, lod } = b;
  F.rod([x, y, z], [x, y + h, z], 0.05, FARBE.eisen, { seg: lod ? 3 : 4, caps: true });
  F.box(x, y + h * 0.62, z, s * 0.9, s * 0.3, 0.05, FARBE.eisen, { bottom: true });
  if (!lod) F.ball(x, y + h * 0.3, z, s * 0.16, FARBE.eisen, { ws: 5, hs: 4 });
}
/** Helle Rippen über die Kanten einer achteckigen Kuppel. ringe: [halbe Schlüsselweite, Höhe] wie beim loft. */
function rippen(b, x, z, ringe, r) {
  for (let i = 0; i < 8; i++) {
    const w = ((i + 0.5) * Math.PI) / 4;
    if (Math.cos(w) < (b.lod ? -0.1 : -0.8)) continue; // hinten sieht sie niemand
    const p = ([a, y]) => [x + (Math.sin(w) * a) / Math.cos(Math.PI / 8), y, z + (Math.cos(w) * a) / Math.cos(Math.PI / 8)];
    for (let k = 0; k + 1 < ringe.length; k++) b.F.rod(p(ringe[k]), p(ringe[k + 1]), r, FARBE.rippe, { seg: 3, caps: true });
  }
}
/** Achteckige Laterne: Pfosten an den Kanten, dazwischen dunkle Bögen. */
function laterne(b, x, z, a, y0, y1, farbe) {
  const { F, lod } = b;
  loft(F, [[acht(a, x, z), y0], [acht(a, x, z), y1]], farbe);
  const w = 2 * a * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i += lod ? 2 : 1) if (i !== 4) b.at(x + a * Math.sin((i * Math.PI) / 4), 0, z + a * Math.cos((i * Math.PI) / 4), (i * Math.PI) / 4, () => F.extrude(arch(0, w * 0.62, y0 + 0.12, y1 - y0 - 0.3, lod ? 3 : 6), 0, 0.02, FARBE.tief, FLACH));
}

// ---- Die Flügel ----------------------------------------------------------------------------------------------------------------
/** Eine Achse eines Flügels: Laden, Halbgeschoss, Hauptgeschoss und oben zwei Bögen. */
function achse(b, x, wo) {
  ladenbogen(b, x, 2, 3.4, wo);
  eckfenster(b, x, 5, 1.2, 1.65, wo + 1);
  hauptfenster(b, x, wo + 2);
  paar(b, x, SOHL + 0.24, 1.45, 1.62, wo + 3);
}
function gaube(b, x, z) {
  const { F, lod } = b;
  const { hell, laden, blech, eisen } = FARBE;
  F.box(x, TRAUFE + 0.6, z - 0.5, 0.92, 1.25, 1.1, hell, { skip: 'tk' });
  F.rect(x, TRAUFE + 0.8, z + 0.065, 0.5, 0.86, laden);
  b.dach(() => loft(F, [[[-0.6, 0.6].flatMap(q => (q < 0 ? [[x + q, z + 0.2], [x + q, z - 1.4]] : [[x + q, z - 1.4], [x + q, z + 0.2]])), TRAUFE + 1.84], [[[x - 0.44, z + 0.1], [x - 0.44, z - 1.4], [x + 0.44, z - 1.4], [x + 0.44, z + 0.1]], TRAUFE + 2.14], [[[x - 0.1, z - 0.2], [x - 0.1, z - 1.4], [x + 0.1, z - 1.4], [x + 0.1, z - 0.2]], TRAUFE + 2.36]], blech, { bottom: true }));
  if (!lod) F.rod([x, TRAUFE + 2.3, z - 0.5], [x, TRAUFE + 3.1, z - 0.5], 0.04, eisen, { seg: 4, caps: true });
}
/** Flügel, s = -1 links, s = 1 rechts vom Mittelbau. */
function fluegel(b, s) {
  const { F } = b;
  const { schiefer, hell } = FARBE;
  const [x0, x1] = [HM - 0.2, XE - HE + 0.2];
  const xm = (s * (x0 + x1)) / 2;
  const breit = x1 - x0;
  F.box(xm, 0, (FLUEGEL + HINTEN) / 2, breit, GURT - 0.1, FLUEGEL - HINTEN, SOCKEL, { skip: 'tb' });
  F.box(xm, GURT - 0.1, (FLUEGEL + HINTEN) / 2, breit, TRAUFE - GURT + 0.1, FLUEGEL - HINTEN, FARBE.wand, { skip: 'tb' });
  b.at(0, 0, FLUEGEL, 0, () => {
    for (const [i, x] of ACHSEN.entries()) achse(b, s * x, 10 * i + 3 * s);
    gesims(b, xm, BAND + 0.1, breit, 0.14, 0.2);
    gesims(b, xm, GURT + 0.15, breit, 0.24, 0.24);
    gesims(b, xm, SOHL, breit, 0.16, 0.2);
    for (const x of ZWISCHEN) muschelnische(b, s * x, SOHL + 0.3, 0.7, 1.7);
    gesims(b, xm, TRAUFE + 0.12, breit, 0.56, 0.3);
    konsolen(b, xm, TRAUFE - 0.42, breit - 0.6, 0.2, 0.75);
  });
  F.box(xm, TRAUFE + 0.1, (FLUEGEL + HINTEN) / 2, breit, 0.24, FLUEGEL - HINTEN + 0.8, hell, { bottom: true });
  b.dach(() => loft(F, [[[[xm - breit / 2, HINTEN - 0.1], [xm + breit / 2, HINTEN - 0.1], [xm + breit / 2, FLUEGEL + 0.2], [xm - breit / 2, FLUEGEL + 0.2]], TRAUFE + 0.34], [[[xm - breit / 2, HINTEN + 3], [xm + breit / 2, HINTEN + 3], [xm + breit / 2, FLUEGEL - 3], [xm - breit / 2, FLUEGEL - 3]], TRAUFE + 3]], schiefer));
  for (const x of ZWISCHEN) gaube(b, s * x, FLUEGEL - 0.25);
}

// ---- Die Ecktürme --------------------------------------------------------------------------------------------------------------
/** Austritt im Hauptgeschoss: Tür zwischen zwei Säulen unter einem Giebel, davor der kleine Balkon. */
function austritt(b, wo) {
  const { F, lod } = b;
  const { hell, marmor } = FARBE;
  F.box(0, 7.62, 0.45, 2.9, 0.26, 0.94, hell, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) {
    F.frust(s * 1.1, 6.75, 0.14, 0.26, 0.2, 0.3, 0.7, 0.88, hell, { skip: 'k', bottom: true });
    F.box(s * 1.1, 7.88, 0.42, 0.42, 0.86, 0.42, hell, { skip: 'b' });
    F.cyl(s * 1.1, 8.74, 0.42, 0.16, 0.14, 1.5, marmor, { seg: lod ? 5 : 8 });
    F.box(s * 1.1, 10.22, 0.3, 0.46, 0.22, 0.66, hell, { skip: 'k', bottom: true });
    b.at(s * 1.42, 0, 0.42, Math.PI / 2, () => bruestung(b, -0.4, 0.4, 7.88, 0, 0.86));
  }
  bruestung(b, -0.9, 0.9, 7.88, 0.76, 0.86);
  paar(b, 0, 8, 1.36, 2.2, wo);
  F.box(0, 10.44, 0.36, 2.9, 0.2, 0.8, hell, { skip: 'k', bottom: true });
  F.extrude(outward([[-1.45, 10.64], [1.45, 10.64], [1.1, 10.95], [0.5, 11.3], [0, 11.42], [-0.5, 11.3], [-1.1, 10.95]]), 0, 0.68, hell, { caps: 'f' });
  if (!lod) F.extrude(arch(0, 1.5, 10.7, 0.56, 6), 0.68, 0.7, FARBE.nische, FLACH);
}
/** Offenes Geschoss über einer Ecke, eine Seite: in der Mitte ein Fenster zwischen Säulen, daneben zwei offene Bögen. */
function ausblick(b, breit, wo) {
  const { F, lod } = b;
  const { wand, hell } = FARBE;
  if (lod) {
    F.box(0, 15.75, -0.15, breit, 2.86, 0.3, wand, { skip: 'tb' });
    for (const s of [-1, 1]) F.extrude(arch(s * 1.52, 0.95, 15.8, 2.25, 4), 0, 0.02, FARBE.nische, FLACH);
  } else nischenwand(b, breit, 15.75, 18.6, [-1.52, 1.52], 0.95, 2.3, 0.3, wand, false, 'fb');
  bogenfenster(b, 0, 15.85, 0.95, 2.15, wo, { rahmen: 0.12 });
  if (!lod) for (const s of [-1, 1]) {
    F.box(s * 0.82, 15.35, 0.12, 0.42, 0.44, 0.36, hell, { skip: 'k', bottom: true });
    F.cyl(s * 0.82, 15.78, 0.16, 0.15, 0.13, 2.35, hell, { seg: 7 });
    F.box(s * 0.82, 18.1, 0.12, 0.4, 0.2, 0.36, hell, { skip: 'k', bottom: true });
  }
  // der Giebel mit der Muschel
  F.box(0, 18.3, 0.16, 2.2, 0.32, 0.5, hell, { skip: 'k', bottom: true });
  const bogen = r => arch(0, 2 * r, 18.96, r, lod ? 5 : 10);
  F.extrude(bogen(0.92), -0.3, 0.3, hell);
  F.extrude(bogen(0.68), 0.3, 0.315, FARBE.nische, FLACH);
  if (!lod) for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) F.extrude(outward([[0, 18.98], [Math.sin(a - 0.17) * 0.62, 18.98 + Math.cos(a - 0.17) * 0.62], [Math.sin(a + 0.17) * 0.62, 18.98 + Math.cos(a + 0.17) * 0.62]]), 0.315, 0.33, hell, FLACH);
  F.box(0, 19.82, 0, 0.5, 0.3, 0.5, hell, { skip: 'b' });
}
function eckturm(b, s) {
  const { F, lod } = b;
  const { wand, hell, schiefer, rippe, blech } = FARBE;
  const x = s * XE;
  const zm = ECKE - HE + 0.1; // Mitte des Aufbaus
  F.box(x, 0, (ECKE + HINTEN) / 2, 2 * HE, GURT - 0.1, ECKE - HINTEN, SOCKEL, { skip: 'tb' });
  F.box(x, GURT - 0.1, (ECKE + HINTEN) / 2, 2 * HE, TRAUFE - GURT + 0.1, ECKE - HINTEN, wand, { skip: 'tb' });
  b.at(x, 0, ECKE, 0, () => {
    ladenbogen(b, 0, 2.7, 3.75, 60 + s);
    eckfenster(b, 0, 4.98, 1.2, 1.6, 62 + s);
    austritt(b, 64 + s);
    paar(b, 0, SOHL + 0.24, 1.45, 1.62, 66 + s);
    gesims(b, 0, BAND + 0.1, 2 * HE + 0.02, 0.14, 0.2);
    gesims(b, 0, GURT + 0.15, 2 * HE + 0.1, 0.24, 0.24);
    gesims(b, 0, SOHL, 2 * HE + 0.04, 0.16, 0.2);
    konsolen(b, 0, TRAUFE - 0.42, 2 * HE - 0.5, 0.2, 0.75);
    gesims(b, 0, TRAUFE + 0.12, 2 * HE + 0.3, 0.56, 0.3);
  });
  F.box(x, TRAUFE + 0.1, (ECKE + HINTEN) / 2, 2 * HE + 0.9, 0.36, ECKE - HINTEN + 0.86, hell, { bottom: true });
  // der Aufbau: Brüstung, offene Bögen um den Kern, Gesims, Kuppel
  F.box(x, TRAUFE + 0.4, zm, 4.8, 15.77 - TRAUFE - 0.4, 4.8, wand, { skip: 'b' });
  F.box(x, 15.7, zm, 1.5, 2.95, 1.5, wand, { skip: 'tb' });
  for (const [dx, dz, w] of [[0, 1, 0], [s, 0, (s * Math.PI) / 2], [-s, 0, (-s * Math.PI) / 2], [0, -1, Math.PI]]) {
    if (dz < 0) { F.box(x, 15.75, zm - 2.12, 4.5, 2.86, 0.26, wand, { skip: 'tb' }); continue; }
    b.at(x + dx * 2.3, 0, zm + dz * 2.3, w, () => ausblick(b, dz ? 4.6 : 4.58, 70 + 3 * dx));
  }
  F.box(x, 18.6, zm, 5.3, 0.36, 5.3, hell, { bottom: true });
  const haube = [[1.98, 20.1], [1.95, 20.55], [1.72, 21], [1.28, 21.38], [0.8, 21.6]];
  b.dach(() => {
    loft(F, [[acht(2.25, x, zm), 18.95], [acht(2.08, x, zm), 19.86]], schiefer);
    loft(F, haube.map(([a, y]) => [acht(a, x, zm), y]), schiefer);
  });
  loft(F, [[acht(2.18, x, zm), 19.84], [acht(2.18, x, zm), 20.12]], rippe, { bottom: true });
  rippen(b, x, zm, lod ? [haube[0], haube[2], haube[4]] : haube, 0.09);
  // die steinerne Laterne und die Spitze
  loft(F, [[acht(0.92, x, zm), 21.55], [acht(0.92, x, zm), 22.1]], hell, { bottom: true });
  laterne(b, x, zm, 0.66, 22.1, 23.1, hell);
  loft(F, [[acht(0.98, x, zm), 23.08], [acht(0.98, x, zm), 23.24]], hell, { bottom: true });
  b.dach(() => loft(F, [[acht(0.84, x, zm), 23.24], [acht(0.5, x, zm), 23.6], [acht(0.08, x, zm), 26]], blech));
  fahne(b, x, 25.9, zm, 2.3);
  if (!lod) for (const v of [-1, 1]) fahne(b, x + v * 2.3, 18.96, zm + 2.3, 1.5, 0.6);
}

/** Die rechte Seite zur Herrengasse: Fenster in der Wand, davor die Laube mit der Terrasse. */
function herrengasse(b) {
  const { F } = b;
  const { wand, hell, tief } = FARBE;
  const [z0, z1] = [-5.5, -10.7]; // die Laube
  const [zl, l, x1] = [(z0 + z1) / 2, z0 - z1, RAND + 1.7];
  b.at(RAND, 0, ECKE - 1.2, Math.PI / 2, () => {
    ladenbogen(b, 0, 1.5, 3.2, 80);
    eckfenster(b, 0, 5, 1, 1.65, 81);
    hauptfenster(b, 0, 82);
  });
  b.at(RAND, 0, (ECKE + HINTEN) / 2, Math.PI / 2, () => {
    const breit = ECKE - HINTEN - 0.1;
    for (const [i, x] of [4.25, 0.9, -1.6].entries()) paar(b, x, SOHL + 0.24, 1.45, 1.62, 84 + i);
    muschelnische(b, 2.6, SOHL + 0.3, 0.7, 1.7);
    for (const [y, v, h] of [[BAND + 0.1, 0.13, 0.2], [GURT + 0.15, 0.22, 0.24], [SOHL, 0.15, 0.2]]) gesims(b, 0, y, breit, v, h);
    konsolen(b, 0, TRAUFE - 0.42, breit - 0.5, 0.2, 0.75);
    gesims(b, 0, TRAUFE + 0.1, breit, 0.4, 0.3);
  });
  F.box((RAND + x1) / 2 - 0.1, 0, zl, x1 - RAND + 0.2, GURT, l, SOCKEL, { skip: 'tb' });
  F.box((RAND + x1) / 2 - 0.1, GURT, zl, x1 - RAND + 0.3, 0.5, l + 0.1, hell, { bottom: true });
  F.box((RAND + x1) / 2 - 0.1, 11, zl, x1 - RAND + 0.36, 0.34, l + 0.16, hell, { bottom: true });
  F.box(RAND + 0.05, 7.9, zl, 0.14, 3.1, l - 0.2, tief, { skip: 'tb' });
  b.at(x1, 0, zl, Math.PI / 2, () => {
    for (const v of [-1.3, 1.3]) { ladenbogen(b, v, 1.9, 3.4, 90 + v); eckfenster(b, v, 5, 1.2, 1.65, 92 + v); }
    gesims(b, 0, BAND + 0.1, l, 0.12, 0.2);
    nischenwand(b, l, 7.9, 11.02, [-1.92, -0.64, 0.64, 1.92], 1.02, 2.7, 0.34, wand, false, 'fb');
    bruestung(b, -l / 2 + 0.3, l / 2 - 0.2, 7.9, -0.16, 0.8);
    bruestung(b, -l / 2 + 0.1, l / 2, 11.34, -0.1, 0.8);
  });
  for (const [z, w] of [[z0, 0], [z1, Math.PI]]) b.at((RAND + x1) / 2, 0, z, w, () => {
    nischenwand(b, x1 - RAND - 0.02, 7.9, 11.02, [0], 1, 2.7, 0.3, wand, false, 'fb');
    if (!w) { bruestung(b, -0.75, 0.7, 11.34, -0.1, 0.8); eckfenster(b, 0, 5, 0.8, 1.65, 96); }
  });
}
/** Der runde Erker am Ende der Seite: rötliche Säulen zwischen den Fenstern, schwarzes Kegeldach mit zwei Gauben. */
function erker(b) {
  const { F, lod } = b;
  const { wand, hell, roetlich, schiefer, blech, eisen, tief } = FARBE;
  const [x, z, r] = [RAND + 1, -12.3, 1.75];
  const seg = lod ? 8 : 18;
  const ring = (rr, n = seg) => circle(rr, n, x, z);
  loft(F, [[ring(r + 0.04), 0], [ring(r + 0.04), GURT]], SOCKEL, { smooth: 0.7, top: false });
  loft(F, [[ring(r), GURT], [ring(r), TRAUFE]], wand, { smooth: 0.7, top: false });
  for (const [y, v, h] of [[BAND + 0.1, 0.16, 0.2], [GURT + 0.15, 0.24, 0.3], [SOHL, 0.18, 0.44], [TRAUFE - 0.3, 0.16, 0.2], [TRAUFE + 0.5, 0.4, 0.5]].slice(lod ? 2 : 0)) loft(F, [[ring(r + v), y - h], [ring(r + v), y]], hell, { smooth: 0.7, bottom: true });
  for (const [i, w] of [-0.35, 0.45, 1.25, 2.05].entries()) {
    b.at(x + r * Math.sin(w), 0, z + r * Math.cos(w), w, () => {
      eckfenster(b, 0, 5, 0.7, 1.65, 100 + i);
      bogenfenster(b, 0, 8, 0.85, 2.5, 104 + i, { rahmen: 0.1 });
      bogenfenster(b, 0, SOHL + 0.2, 0.85, 1.95, 108 + i, { rahmen: 0.1 });
    });
    const v = w + 0.4;
    if (i < 3 && !lod) for (const [y, h] of [[8, 2.1], [SOHL + 0.05, 1.7]]) F.cyl(x + (r + 0.1) * Math.sin(v), y, z + (r + 0.1) * Math.cos(v), 0.13, 0.11, h, roetlich, { seg: 6, bottom: true });
  }
  b.dach(() => loft(F, [[ring(r + 0.1), TRAUFE + 0.5], [ring(0.42), 19.4]], schiefer, { smooth: 0.7 }));
  loft(F, [[ring(0.62, 8), 19.3], [ring(0.66, 8), 19.55], [ring(0.34, 8), 19.8], [ring(0.28, 8), 20.2], [ring(0.06, 8), 21.3]], blech, { bottom: true });
  fahne(b, x, 21.2, z, 1.9, 0.8);
  for (const w of [0.25, 1.45]) b.at(x + 1.5 * Math.sin(w), TRAUFE + 0.5, z + 1.5 * Math.cos(w), w, () => {
    F.box(0, 0, -0.2, 0.7, 1.05, 0.8, hell, { skip: 'tb' });
    F.extrude(arch(0, 0.34, 0.2, 0.7, lod ? 3 : 6), 0.2, 0.215, tief, FLACH);
    b.dach(() => loft(F, [[ngon(6, 0.52, 0), 1.04], [ngon(6, 0.46, 0), 1.3], [ngon(6, 0.2, 0), 1.55]], blech, { bottom: true }));
    F.rod([0, 1.5, 0], [0, 2.1, 0], 0.04, eisen, { seg: 4, caps: true });
  });
}

// ---- Der Mittelbau -------------------------------------------------------------------------------------------------------------
/** Grundriss des Balkons, e nach innen: vorn runde Ecken. */
function balkonrand(e) {
  const [x, z, r, n] = [7.35 - e, -e, 1.15, 3];
  const ecke = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [x - r + r * Math.cos(a), z - r + r * Math.sin(a)]; });
  return outward([[x, FLUEGEL], ...ecke, ...[...ecke].reverse().map(([px, pz]) => [-px, pz]), [-x, FLUEGEL]]);
}
/** Die Halle mit drei Bögen, davor vier Säulen, die weißen Figuren und der Balkon. */
function halle(b) {
  const { F, lod } = b;
  const { hell, marmor, tief, figur: weiss, nische } = FARBE;
  F.box(0, 0, MITTE - 2.25, 2 * HM - 0.06, BAND, 1.2, tief, { skip: 'tb' });
  b.at(0, 0, MITTE, 0, () => {
    nischenwand(b, 2 * HM, 0, BAND, [-3.4, 0, 3.4], 1.95, 3.8, 1.7, SOCKEL);
    for (const x of [-3.4, 0, 3.4]) {
      eckfenster(b, x, 5.05, 1.7, 1.85, 120 + x);
      F.box(x, 3.62, 0.06, 0.4, 0.62, 0.24, hell, { skip: 'k', bottom: true });
      if (!lod) F.extrude(outward([...arch(x, 2.3, 2.6, 1.375, 10).slice(1), arch(x, 2.3, 2.6, 1.375, 10)[0], arch(x, 1.95, 2.6, 1.2, 10)[0], ...arch(x, 1.95, 2.6, 1.2, 10).slice(1).reverse()]), 0, 0.09, hell, { caps: 'f' });
    }
    gesims(b, 0, BAND + 0.12, 2 * HM + 0.1, 0.2, 0.26);
    for (const x of [-5.15, -1.7, 1.7, 5.15]) {
      F.box(x, 0, 0.62, 0.92, 0.95, 0.92, hell, { skip: 'b' });
      if (!lod) F.box(x, 0.24, 1.09, 0.5, 0.5, 0.04, nische, { skip: 'k', bottom: true });
      F.cyl(x, 0.95, 0.62, 0.34, 0.29, 2.95, marmor, { seg: lod ? 6 : 10 });
      if (!lod) F.cyl(x, 1.55, 0.62, 0.37, 0.36, 0.16, hell, { seg: 10, bottom: true });
      F.frust(x, 3.86, 0.62, 0.56, 0.56, 0.84, 0.84, 0.38, hell, { bottom: true });
      F.box(x, 4.24, 0.53, 0.94, 0.62, 1.1, hell, { skip: 'k', bottom: true });
      figur(b, x, 4.86, 0.6, 2.15, weiss);
      F.frust(x, 7.02, 0.2, 0.4, 0.4, 0.6, 1.3, 0.9, hell, { skip: 'k', bottom: true });
    }
  });
  loft(F, [[balkonrand(1.3), 7.3], [balkonrand(0.35), 8.05], [balkonrand(0), 8.2], [balkonrand(0), 8.5]], hell, { bottom: true });
  // die Brüstung läuft um die runden Ecken bis zur Wand der Flügel
  bruestung(b, -6.1, 6.1, 8.5, -0.2);
  for (const s of [-1, 1]) {
    b.at(s * 7.15, 0, (FLUEGEL - 1.3) / 2, Math.PI / 2, () => bruestung(b, -1.1, 1.05, 8.5, 0));
    b.at(s * 6.74, 0, -0.62, (s * Math.PI) / 4, () => bruestung(b, -0.68, 0.68, 8.5, 0));
    for (const [x, z] of [[6.12, -0.2], [7.15, -1.28]]) F.box(s * x, 8.5, z, 0.42, 1.18, 0.42, hell, { skip: 'b' });
  }
}
/** Hohes Maßwerkfenster über dem Balkon: drei Bahnen, oben zwei kleine Kreise. */
function saalfenster(b, x, wo) {
  const { F, G, lod } = b;
  const { hell, holz, glas } = FARBE;
  const [y, w, h] = [11.05, 1.76, 3.6];
  const n = lod ? 5 : 10;
  F.extrude(arch(x, w + 0.56, y, h + 0.28, n), 0, 0.1, hell, { caps: 'f', sides: !lod });
  F.extrude(arch(x, w, y, h, n), 0.1, 0.115, holz, FLACH);
  G.extrude(arch(x, w - 0.12, y + 0.06, h - 0.12, n), 0.12, 0.13, glas, { ...FLACH, licht: b.brennt(wo, y) });
  for (const s of [-1, 1]) F.rect(x + s * 0.3, y, 0.145, lod ? 0.14 : 0.1, h - 0.3, hell);
  if (lod) return;
  for (const q of [0.95, 1.85, 2.7]) F.rect(x, y + q, 0.15, w, 0.09, hell);
  for (const s of [-1, 0, 1]) F.extrude(circle(0.21, 8).map(([px, py]) => [x + s * 0.56 + px, y + (s ? 2.98 : 3.24) + py]), 0.15, 0.165, hell, { ...FLACH, holes: [circle(0.12, 8).map(([px, py]) => [x + s * 0.56 + px, y + (s ? 2.98 : 3.24) + py])] });
  F.box(x, y + h + 0.02, 0.1, 0.32, 0.5, 0.2, hell, { skip: 'k', bottom: true });
}
/** Die Uhr: dunkles Blatt mit hellen Strichen und Zeigern im hellen Ring. */
function uhr(b, y) {
  const { F, lod } = b;
  const { hell, tief, figur: weiss, nische } = FARBE;
  const kreis = (r, n) => circle(r, n).map(([px, py]) => [px, y + py]);
  const n = lod ? 10 : 20;
  F.box(0, y - 1.16, 0.03, 2.32, 2.32, 0.1, hell, { skip: 'k', bottom: true });
  F.rect(0, y - 1.04, 0.09, 2.08, 2.08, nische);
  F.extrude(kreis(0.96, n), 0.08, 0.16, hell, { caps: 'f' });
  F.extrude(kreis(0.78, n), 0.16, 0.175, tief, FLACH);
  if (!lod) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.at(0.66 * Math.sin(a), y + 0.66 * Math.cos(a), 0.19, 0, () => F.rect(0, -0.05, 0, 0.06, 0.12, weiss)); }
  F.extrude(outward([[-0.05, y - 0.12], [0.05, y - 0.12], [0.28, y + 0.54], [0.2, y + 0.58]]), 0.175, 0.2, weiss, FLACH);
  F.extrude(outward([[-0.1, y - 0.05], [0.4, y - 0.1], [0.4, y - 0.02], [-0.08, y + 0.06]]), 0.175, 0.21, weiss, FLACH);
}
/** Der Giebel vor der Kuppel: grüner Schild mit dem weißen Panther, darüber die Muschel und der Ritter. */
function wappengiebel(b) {
  const { F, lod } = b;
  const { hell, wand, nische, schild, panther, rot } = FARBE;
  const y = 20.8;
  F.extrude(outward([[-1.45, 0], [1.45, 0], [1.45, 2.7], [-1.45, 2.7]].map(([px, py]) => [px, y + py])), -0.7, 0, wand);
  for (const s of [-1, 1]) {
    // die Schnecken zu beiden Seiten und die Pilaster
    F.extrude(outward([[1.4, 0], [2.4, 0], [2.42, 0.5], [2, 0.72], [1.84, 1.3], [1.72, 2.1], [1.4, 2.3]].map(([px, py]) => [s * px, y + py])), -0.55, -0.1, hell);
    if (!lod) F.extrude(circle(0.36, 8).map(([px, py]) => [s * 2.02 + px, y + 0.36 + py]), -0.1, 0.02, hell, { caps: 'f' });
    F.box(s * 1.22, y + 0.1, 0.05, 0.34, 2.5, 0.22, hell, { skip: 'k', bottom: true });
  }
  F.box(0, y + 2.62, -0.28, 3.3, 0.3, 1.1, hell, { bottom: true });
  // der Schild: unten spitz, darauf der aufgerichtete Panther mit roter Flamme
  const form = k => outward([[-0.72, 1.98], [0.72, 1.98], [0.7, 1], [0.42, 0.5], [0, 0.22], [-0.42, 0.5], [-0.7, 1]].map(([px, py]) => [px * k, y + 1.14 + (py - 1.14) * k]));
  F.extrude(form(1.14), 0, 0.1, hell, { caps: 'f' });
  F.extrude(form(1), 0.1, 0.13, schild, { caps: 'f' });
  // aufgerichtet nach links: Hinterläufe, Vorderläufe, Kopf mit Hörnern, der Schweif steht hinter dem Rücken hoch
  const weiss = (pts, z = 0.17) => F.extrude(outward(pts.map(([px, py]) => [px, y + py])), 0.13, z, panther, FLACH);
  weiss([[-0.06, 0.62], [0.16, 0.6], [0.3, 0.84], [0.2, 1.24], [0.06, 1.5], [-0.14, 1.52], [-0.18, 1.2]]);
  weiss([[-0.12, 1.42], [0.06, 1.46], [0.02, 1.74], [-0.14, 1.8], [-0.36, 1.66], [-0.34, 1.54]], 0.175);
  if (!lod) {
    for (const [px, py] of [[-0.5, 1.36], [-0.46, 1.08]]) weiss([[-0.12, py - 0.02], [-0.12, py + 0.12], [px, py + 0.12], [px - 0.04, py]], 0.18);
    for (const [px, q] of [[-0.3, -0.1], [0.12, 0.06]]) weiss([[px + 0.26, 0.86], [px + 0.1, 0.8], [px + q - 0.02, 0.44], [px + q + 0.14, 0.44]], 0.18);
    weiss([[0.22, 0.8], [0.44, 0.94], [0.36, 1.26], [0.52, 1.6], [0.38, 1.62], [0.24, 1.26], [0.3, 1]], 0.165);
    F.extrude(outward([[-0.36, 1.6], [-0.6, 1.72], [-0.56, 1.52]].map(([px, py]) => [px, y + py])), 0.13, 0.17, rot, FLACH);
  }
  const bogen = r => arch(0, 2 * r, y + 2.9, r * 0.92, lod ? 5 : 10);
  F.extrude(bogen(1.12), -0.5, 0.06, hell);
  F.extrude(bogen(0.84), 0.06, 0.075, nische, FLACH);
  if (!lod) for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) F.extrude(outward([[0, y + 2.94], [Math.sin(a - 0.17) * 0.74, y + 2.94 + Math.cos(a - 0.17) * 0.68], [Math.sin(a + 0.17) * 0.74, y + 2.94 + Math.cos(a + 0.17) * 0.68]]), 0.075, 0.09, hell, FLACH);
  F.box(0, y + 3.86, -0.22, 0.56, 0.34, 0.5, hell, { skip: 'b' });
  figur(b, 0, y + 4.2, -0.22, 1.35, FARBE.figur);
  if (!lod) F.rod([0.34, y + 4.2, -0.1], [0.34, y + 5.75, -0.1], 0.035, FARBE.eisen, { seg: 4, caps: true }); // die Lanze
}
/** Steinernes Türmchen neben der Kuppel. */
function tuermchen(b, x, z) {
  const { F, lod } = b;
  const { hell, wand } = FARBE;
  F.box(x, 20.8, z, 1.7, 0.7, 1.7, wand, { skip: 'b' });
  F.box(x, 21.4, z, 1.86, 0.18, 1.86, hell, { bottom: true });
  laterne(b, x, z, 0.62, 21.58, 23.3, wand);
  loft(F, [[acht(0.86, x, z), 23.25], [acht(0.86, x, z), 23.48]], hell, { bottom: true });
  loft(F, lod ? [[acht(0.52, x, z), 23.48], [acht(0.6, x, z), 24.3], [acht(0.12, x, z), 25.1]] : [[acht(0.5, x, z), 23.48], [acht(0.5, x, z), 24.2], [acht(0.66, x, z), 24.24], [acht(0.66, x, z), 24.38], [acht(0.42, x, z), 24.8], [acht(0.12, x, z), 25.1]], hell);
  if (!lod) F.ball(x, 25.3, z, 0.2, hell, { ws: 6, hs: 5 });
  F.rod([x, lod ? 25 : 25.4, z], [x, 26.3, z], 0.05, hell, { seg: 4, caps: true });
}
/** Die große Kuppel: acht Seiten mit hellen Rippen und Rundfenstern, Galerie, Laterne und Spitze. */
function kuppel(b, z) {
  const { F, lod } = b;
  const { schiefer, rippe, tief, blech, hell, eisen } = FARBE;
  const ringe = [[3.72, 21.5], [3.68, 22.6], [3.36, 23.9], [2.72, 25.05], [2, 25.8], [1.4, 26.2]];
  loft(F, [[acht(3.9, 0, z), 20.75], [acht(3.9, 0, z), 21.3], [acht(3.78, 0, z), 21.5]], hell);
  b.dach(() => loft(F, ringe.map(([a, y]) => [acht(a, 0, z), y]), schiefer));
  rippen(b, 0, z, lod ? [ringe[0], ringe[2], ringe[4]] : ringe, 0.13);
  for (let i = 0; i < 8; i++) {
    const w = (i * Math.PI) / 4;
    if (Math.cos(w) < (lod ? 0.1 : -0.1)) continue;
    b.at(3.4 * Math.sin(w), 23.55, z + 3.4 * Math.cos(w), w, () => {
      const kreis = (r, n) => circle(r, n);
      F.extrude(kreis(0.62, lod ? 6 : 10), -0.5, 0.34, rippe, { caps: 'f' });
      F.extrude(kreis(0.42, lod ? 6 : 10), 0.34, 0.355, tief, FLACH);
    });
  }
  // die Galerie, darüber die Laternen
  loft(F, [[acht(1.45, 0, z), 26.15], [acht(1.62, 0, z), 26.7], [acht(1.86, 0, z), 26.9], [acht(1.86, 0, z), 27.05]], rippe, { bottom: true });
  const w = 2 * 1.72 * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i++) if (!lod || i !== 4) b.at(1.72 * Math.sin((i * Math.PI) / 4), 0, z + 1.72 * Math.cos((i * Math.PI) / 4), (i * Math.PI) / 4, () => {
    F.box(0, 27.62, 0, w + 0.06, 0.12, 0.14, rippe, { bottom: true });
    for (const q of lod ? [0] : [-0.34, 0, 0.34]) F.box(q * w, 27.04, 0, lod ? 0.4 : 0.14, 0.6, 0.1, rippe, { skip: 'tb' });
  });
  laterne(b, 0, z, 1.1, 27.05, 29.3, blech);
  b.dach(() => loft(F, [[acht(1.4, 0, z), 29.25], [acht(1.4, 0, z), 29.5], [acht(1.12, 0, z), 29.95], [acht(0.72, 0, z), 30.5]], blech, { bottom: true }));
  laterne(b, 0, z, 0.62, 30.5, 31.8, blech);
  b.dach(() => loft(F, [[acht(0.88, 0, z), 31.76], [acht(0.84, 0, z), 32], [acht(0.42, 0, z), 32.6], [acht(0.07, 0, z), 34.8]], blech, { bottom: true }));
  F.ball(0, 34.9, z, 0.24, eisen, { ws: lod ? 5 : 8, hs: lod ? 3 : 5 });
  fahne(b, 0, 35, z, 2.3, 1.1);
}
function mittelbau(b) {
  const { F, lod } = b;
  const { wand, hell, tief, nische } = FARBE;
  const zb = -10.6; // Rückseite des hohen Teils
  halle(b);
  F.box(0, BAND, (MITTE + zb) / 2, 2 * HM, GURT - BAND, MITTE - zb, SOCKEL, { skip: 'tb' });
  F.box(0, GURT, (MITTE + zb) / 2, 2 * HM, 16.1 - GURT, MITTE - zb, wand, { skip: 'tb' });
  b.at(0, 0, MITTE, 0, () => {
    for (const x of [-3.4, 3.4]) { F.box(x, 9.6, 0.03, 1.9, 0.76, 0.1, hell, { skip: 'k', bottom: true }); F.rect(x, 9.7, 0.09, 1.6, 0.56, tief); }
    F.box(0, 9.72, 0.03, 1.9, 0.62, 0.1, hell, { skip: 'k', bottom: true });
    gesims(b, 0, 10.92, 2 * HM + 0.12, 0.2, 0.24);
    for (const x of [-3.4, 0, 3.4]) saalfenster(b, x, 130 + x);
    for (const x of [-5.1, -1.7, 1.7, 5.1]) {
      muschelnische(b, x, 12.1, 0.78, 2.5);
      F.box(x, 11.02, 0.05, 1, 0.56, 0.16, hell, { skip: 'k', bottom: true });
      F.box(x, 14.95, 0.05, 0.9, 0.5, 0.16, hell, { skip: 'k', bottom: true });
    }
    konsolen(b, 0, 15.86, 2 * HM - 0.3, 0.26, 0.6);
  });
  for (const s of [-1, 1]) b.at(s * HM, 0, (MITTE + FLUEGEL) / 2, (s * Math.PI) / 2, () => muschelnische(b, 0, 12.1, 0.7, 2.5));
  F.box(0, 16.08, (MITTE + zb) / 2 + 0.2, 2 * HM + 1, 0.32, MITTE - zb + 0.9, hell, { bottom: true });
  F.box(0, 16.4, (MITTE + zb) / 2 + 0.2, 2 * HM + 1.4, 0.38, MITTE - zb + 1.2, hell, { bottom: true });
  // das Uhrgeschoss
  const [zu, hu] = [MITTE - 0.35, 5.7];
  F.box(0, 16.78, (zu + zb) / 2, 2 * hu, 3.7, zu - zb, wand, { skip: 'tb' });
  b.at(0, 0, zu, 0, () => {
    F.box(0, 16.76, 0.06, 2 * hu + 0.06, 0.56, 0.2, hell, { skip: 'k', bottom: true });
    uhr(b, 18.75);
    for (const s of [-1, 1]) {
      for (const x of [1.52, 2.1, 4.6, 5.4]) {
        F.box(s * x, 17.3, 0.07, 0.36, 2.72, 0.2, hell, { skip: 'k', bottom: true });
        if (!lod) F.box(s * x, 19.86, 0.1, 0.48, 0.2, 0.28, hell, { skip: 'k', bottom: true });
      }
      for (const v of [-0.55, 0.55]) {
        F.extrude(arch(s * 3.35 + v, 0.92, 17.32, 2.5, lod ? 4 : 8), 0, 0.05, hell, { caps: 'f', sides: !lod });
        F.extrude(arch(s * 3.35 + v, 0.72, 17.32, 2.38, lod ? 4 : 8), 0.05, 0.065, v * s < 0 ? tief : nische, FLACH);
      }
    }
  });
  for (const s of [-1, 1]) b.at(s * hu, 0, zu - 2, (s * Math.PI) / 2, () => { for (const v of [-1.1, 1.1]) muschelnische(b, v, 17.6, 0.8, 2.1); });
  F.box(0, 20.1, (zu + zb) / 2 + 0.1, 2 * hu + 0.44, 0.34, zu - zb + 0.5, hell, { bottom: true });
  F.box(0, 20.44, (zu + zb) / 2 + 0.1, 2 * hu + 0.8, 0.36, zu - zb + 0.8, hell, { bottom: true });
  b.at(0, 0, zu - 0.1, 0, () => wappengiebel(b));
  for (const s of [-1, 1]) tuermchen(b, s * 4.75, zu - 0.95);
  kuppel(b, (zu + zb) / 2);
}

export const rathausGraz = quader(bauwerk(42, 12.6, 32.2, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  mittelbau(b);
  for (const s of [-1, 1]) { fluegel(b, s); eckturm(b, s); }
  herrengasse(b);
  erker(b);
})), SOCKEL);
