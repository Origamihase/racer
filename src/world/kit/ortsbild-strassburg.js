// Straßburg, die Oper am Janusbrunnen, wie man sie über den Brunnen hinweg sieht: vorn die lange Seite in drei Teilen, rechts die sechs
// Säulen mit den Musen zur Place Broglie, links das Halbrund mit der Kuppel. Dahinter steht das Münster (hinten).
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Brunnen.
import { DECKE, FASSADE, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, grow, loft, ngon, prism, spire } from './wahrzeichen-formen.js';
import { DUNKEL, strebepfeiler } from './ortsbild-grossstadt.js';
import { flach, leiste, oval } from './ortsbild-landsberg.js';

const S = 0.589;
const GELB = mix(STEIN.gelbsand, STEIN.hellsand, 0.5);
const ROT = mix(mix(STEIN.rotsand, LACK.weinrot, 0.28), STEIN.bruch, 0.48);
const FARBE = {
  putz: mix(STEIN.hellsand, PUTZ.frankreich[0], 0.45), creme: mix(PUTZ.frankreich[1], STEIN.hellsand, 0.3), gelb: GELB, rot: ROT, mitte: mix(GELB, ROT, 0.36), rosa: mix(GELB, ROT, 0.62), sockel: mix(ROT, STEIN.bruch, 0.25),
  sims: mix(mix(ROT, STEIN.bruch, 0.5), P.ink, 0.35), dach: mix(DECKE.zinn, STEIN.bruch, 0.12), kuppel: mix(DECKE.holzschindel, DECKE.pech, 0.45), zink: mix(DECKE.zinn, FASSADE.zink, 0.5), blei: mix(DECKE.blechgruen, DECKE.zinn, 0.55),
  glas: mix(P.glassDark, P.ink, 0.5), weiss: FASSADE.weiss, tief: mix(DUNKEL, STEIN.bruch, 0.15), eisen: mix(P.darkMetal, P.ink, 0.35), muse: mix(mix(ROT, STEIN.bruch, 0.4), P.ink, 0.45), laden: mix(LACK.lachs, PUTZ.irisch[5], 0.45),
  laterne: mix(P.patina, DECKE.kupfer, 0.45), mast: mix(LACK.weinrot, STEIN.bruch, 0.45), kamin: mix(FASSADE.lehm, STEIN.gelbsand, 0.3), stufe: mix(STEIN.rotsand, STEIN.bruch, 0.45),
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss: Körper 59,5 × 29,5 m, die Mitte der langen Seite steht einen Meter vor -------------------------------------
const [XL, J1, J2, XR] = [-28, -9.1, 11.7, 31.5];
const [HINTEN, ZM] = [-30.5, -15.75]; // Rückwand und Mittelachse
const [VOR, SAEULEN] = [4.25, 8.9]; // so weit steht die Säulenhalle vor, so weit reicht sie nach beiden Seiten
const RUMPF = [[XL, -1], [J1, -1], [J1, 0], [J2, 0], [J2, -1], [XR, -1], [XR, HINTEN], [XL, HINTEN]];
const GESIMS = [...RUMPF.slice(0, 6), [XR, ZM + SAEULEN], [XR + VOR, ZM + SAEULEN], [XR + VOR, ZM - SAEULEN], [XR, ZM - SAEULEN], ...RUMPF.slice(6)];
const [GX, AR] = [XL + 1.6, XR - 0.5]; // dort stehen der Giebel und die rechte Wand des Obergeschosses
const ATTIKA = [[GX, -1.5], [J1, -1.5], [J1, -0.5], [J2, -0.5], [J2, -1.5], [AR, -1.5], [AR, HINTEN + 0.5], [GX, HINTEN + 0.5]];
const [TRAUFE, OBEN, FIRST] = [14.4, 18.9, 28.4]; // Hauptgesims, Dachkante, First
const TERRASSE = 1.6; // Boden der Säulenhalle

/** Immer dieselbe Zahl zwischen 0 und 1 für zwei Zähler: So liegt jeder rote Stein bei jedem Laden am selben Platz. */
const wurf = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Der gefleckte Sandstein: rote Steine in einer hellen Wand (oder helle in einer roten), Reihe für Reihe ab y. o: { hoch, reihen, farbe, anteil, samen, z } */
function flecken(b, x0, x1, y, o) {
  if (b.lod) return;
  const { hoch = 0.62, reihen, farbe = FARBE.rot, anteil = 0.42, samen = 1, z = 0.016 } = o;
  for (let j = 0; j < reihen; j++) {
    for (let x = x0, i = 0; x < x1 - 0.3; i++) {
      const w = Math.min(x1 - x, 0.8 + 1.5 * wurf(i + samen, j + 0.5));
      const t = wurf(i, j + samen);
      if (t < anteil) b.F.rect(x + w / 2, y + j * hoch, z, w, hoch, t < anteil * 0.45 ? farbe : FARBE.rosa);
      x += w;
    }
  }
}
/** Eckquader aus rotem Stein in der Wandebene an der Kante x; s: 1 nach rechts, −1 nach links in die Wand hinein. */
function ecke(b, x, s, y0, y1, breit = 0.85) {
  const { F, lod } = b;
  const { rot } = FARBE;
  F.box(x + s * (breit / 2 - 0.03), y0, 0.02, breit, y1 - y0, 0.05, rot, { skip: 'ktb' });
  const n = Math.round((y1 - y0) / 1.24);
  if (!lod) for (let i = 0; i < n; i++) F.box(x + s * (breit + 0.22), y0 + ((i + 0.1) * (y1 - y0)) / n, 0.018, 0.5, 0.6, 0.05, rot, { skip: 'k', bottom: true });
}
/** Zahnschnitt unter dem Gesims von x0 bis x1. */
function zahnschnitt(b, x0, x1, y, z) {
  if (b.lod) return;
  const n = Math.round((x1 - x0) / 0.8);
  for (let i = 0; i < n; i++) b.F.box(x0 + ((i + 0.5) * (x1 - x0)) / n, y, z, 0.3, 0.24, 0.26, FARBE.gelb, { skip: 'kt', bottom: true });
}
/** Geländer aus kleinen Säulchen, breit um x: o: { h, n, farbe, d } */
function docken(b, x, y, z, breit, o) {
  const { F, lod } = b;
  const { h, n, farbe, d = 0.24 } = o;
  if (lod) return void F.box(x, y, z, breit, h, d * 0.8, farbe, { skip: 'kb' });
  F.box(x, y, z, breit, 0.13, d, farbe, { skip: 'k', bottom: true });
  F.box(x, y + h - 0.14, z, breit, 0.14, d + 0.04, farbe, { bottom: true });
  for (let i = 0; i < n; i++) {
    const dx = x + ((i + 0.5) / n - 0.5) * (breit - 0.1);
    F.frust(dx, y + 0.13, z, 0.1, 0.1, 0.22, 0.18, (h - 0.27) * 0.4, farbe, { skip: 'ktb' });
    F.frust(dx, y + 0.13 + (h - 0.27) * 0.4, z, 0.22, 0.18, 0.09, 0.09, (h - 0.27) * 0.6, farbe, { skip: 'ktb' });
  }
}
/** Fenster mit weißem Holz in rotem Rahmen; quer: so viele Querriegel. */
function fenster(b, x, y, w, h, quer, rand = 0.34) {
  const { F, G, lod } = b;
  const { rot, weiss, glas } = FARBE;
  F.box(x, y - rand * 0.5, 0.03, w + 2 * rand, h + rand * 1.6, 0.07, rot, { skip: 'k', bottom: true });
  F.rect(x, y, 0.08, w, h, weiss);
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) G.rect(x + s * w * 0.24, y + 0.08, 0.095, w * 0.4, h - 0.16, glas, { licht });
  if (!lod) for (let i = 1; i <= quer; i++) F.rect(x, y + (h * i) / (quer + 1) - 0.03, 0.11, w - 0.08, 0.06, weiss);
}
/** Fenster im ersten Stock: unten ein kleines Geländer auf zwei Konsolen. */
function balkonfenster(b, x) {
  const { F, lod } = b;
  const { rot, gelb, sims } = FARBE;
  fenster(b, x, 9, 1.35, 2.25, 2);
  F.rect(x, 8.2, 0.075, 1.35, 0.8, FARBE.tief);
  docken(b, x, 8.2, 0.16, 1.4, { h: 0.85, n: 4, farbe: gelb });
  F.box(x, 8, 0.24, 2.3, 0.2, 0.5, sims, { skip: 'k', bottom: true });
  if (!lod) for (const s of [-1, 1]) F.frust(x + s * 0.82, 7.42, 0.12, 0.16, 0.12, 0.26, 0.4, 0.58, rot, { skip: 'kt', bottom: true });
}
/** Bogenfenster im Erdgeschoss: roter Bogen mit einzelnen Steinen, davor ein helles Gitter. */
function bogenfenster(b, x, y = 2.3, h = 3.4, w = 1.6) {
  const { F, G, lod } = b;
  const { rot, glas, weiss } = FARBE;
  const n = lod ? 5 : 8;
  F.extrude(arch(x, w + 0.8, y - 0.12, h + 0.52, n), 0, 0.06, rot, { caps: 'f', bottom: true });
  G.extrude(arch(x, w, y, h, n), 0.06, 0.075, glas, { ...FLACH, licht: b.brennt(x, y) });
  if (lod) return;
  F.box(x, y + h - 0.02, 0.05, 0.42, 0.86, 0.09, rot, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.box(x + s * (w / 2 + 0.45), y + h - w / 2 - 0.1, 0.02, 0.55, 0.5, 0.05, rot, { skip: 'k', bottom: true });
  for (let i = 1; i < 5; i++) F.rect(x + (i / 5 - 0.5) * w, y, 0.095, 0.05, h - (i % 3 === 1 ? 0.33 : 0.08), weiss);
  for (const yy of [0.05, 0.85, 1.7, h - w / 2]) F.rect(x, y + yy, 0.088, w, 0.06, weiss);
}

// ---- Die lange Seite am Brunnen ---------------------------------------------------------------------------------------------------
/** Ein Teil der langen Seite von x0 bis x1, seine Wand liegt bei z. o: { samen, luken (kleine Fenster im Fries), laeden, kanten } */
function wandteil(b, x0, x1, z, o) {
  const { F, lod } = b;
  const { rot, gelb, sockel, sims, mitte, tief, laden, creme } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  const achsen = [-2, -1, 0, 1, 2].map(i => m + i * o.schritt);
  b.at(0, 0, z, 0, () => {
    leiste(b, m, 0, l - 0.02, 1.95, 0.12, sockel);
    // der Fries: gefleckter Stein zwischen zwei schmalen Leisten, darüber der Zahnschnitt
    leiste(b, m, 12, l - 0.02, 1.62, 0.08, lod ? mitte : gelb);
    flecken(b, x0 + 0.05, x1 - 0.05, 12.02, { reihen: 1, hoch: 0.66, samen: o.samen, z: 0.095 });
    flecken(b, x0 + 0.05, x1 - 0.05, 12.9, { reihen: 1, hoch: 0.6, samen: o.samen + 7, z: 0.095, anteil: 0.5 });
    if (!lod) leiste(b, m, 12.72, l - 0.04, 0.14, 0.15, rot);
    zahnschnitt(b, x0 + 0.1, x1 - 0.1, 13.5, 0.2);
    for (const s of o.kanten) ecke(b, s < 0 ? x0 : x1, -s, 1.95, 12, o.breit);
    for (const x of achsen) {
      bogenfenster(b, x);
      balkonfenster(b, x);
      if (o.luken) { F.rect(x, 12.86, 0.11, 1.05, 0.62, tief); if (!lod) F.rect(x, 12.86, 0.12, 0.07, 0.62, creme); }
    }
  });
  // das zurückgesetzte Obergeschoss über dem Gesims
  b.at(0, 0, z - 0.5, 0, () => {
    leiste(b, m, 17.45, l - 0.02, 0.9, 0.05, lod ? mitte : gelb);
    flecken(b, x0 + 0.05, x1 - 0.05, 17.47, { reihen: 1, hoch: 0.8, samen: o.samen + 3, z: 0.066, anteil: 0.6 });
    for (const x of achsen) {
      if (!o.laeden) { fenster(b, x, 14.95, 1.05, 2.1, 2, 0.28); continue; }
      F.box(x, 14.4, 0.03, 1.7, 2.85, 0.07, rot, { skip: 'kb' });
      F.rect(x, 14.5, 0.08, 1.1, 2.5, laden);
      if (!lod) F.rect(x, 14.5, 0.095, 0.05, 2.5, sims);
    }
  });
}
/** Eisernes Geländer mit gebogenen Bügeln auf dem Hauptgesims, von x0 bis x1 in der Ebene z. */
function buegel(b, x0, x1, z) {
  const { F, lod } = b;
  const { eisen } = FARBE;
  const m = (x0 + x1) / 2;
  F.box(m, TRAUFE + 1, z, x1 - x0, 0.06, 0.05, eisen, { bottom: true });
  if (lod) return;
  F.box(m, TRAUFE + 0.5, z, x1 - x0, 0.04, 0.04, eisen, { bottom: true });
  const n = Math.round((x1 - x0) / 2.3);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    F.rod([x, TRAUFE, z], [x, TRAUFE + 2.1, z - 0.02], 0.032, eisen, { seg: 3 });
    F.rod([x, TRAUFE + 2.08, z - 0.02], [x, TRAUFE + 2.65, z - 0.42], 0.032, eisen, { seg: 3 });
    F.rod([x, TRAUFE + 2.64, z - 0.4], [x, TRAUFE + 2.75, z - 1.36], 0.032, eisen, { seg: 3 });
  }
}

// ---- Rechts die Säulenhalle -----------------------------------------------------------------------------------------------------
/** Ionische Säule aus roten und gelben Trommeln: Fuß bei y, h bis zur Oberkante des Kapitells. Die Schnecken schauen nach +z. */
function saeule(b, x, y, z, o) {
  const { F, lod } = b;
  const { h, r, nr, teile = 6, farben = [FARBE.gelb, FARBE.rot], rund = { seg: 10, top: false } } = o;
  const kopf = y + h - r * 1.05;
  const dick = t => r * (1 - 0.15 * t ** 1.6); // sie wird nach oben schlanker
  const grau = mix(farben[0], farben[1], 0.4);
  F.box(x, y, z, r * 2.6, r * 0.24, r * 2.6, farben[0], { skip: 'b' });
  if (lod) {
    F.lathe(x, 0, z, [[r, y + r * 0.24], [r * 0.85, kopf + r * 0.3]], grau, { seg: 6, top: false });
    F.box(x, kopf, z, r * 2.9, r * 0.7, r * 2, farben[0], { bottom: true });
    F.box(x, kopf + r * 0.7, z, r * 2.4, r * 0.35, r * 2.2, farben[0], { skip: 'tb' });
    return;
  }
  const schaft = Array.from({ length: teile + 1 }, (_, i) => [dick(i / teile), y + r * 0.5 + ((kopf - y - r * 0.5) * i) / teile]);
  const trommeln = schaft.slice(1).map((_, i) => mix(farben[0], farben[1], wurf(nr, i) < 0.42 ? 0.95 : 0.12 + 0.2 * wurf(i, nr)));
  F.lathe(x, 0, z, [[r * 1.24, y + r * 0.24], [r * 1.02, y + r * 0.52]], farben[1], rund);
  F.lathe(x, 0, z, schaft, trommeln, rund);
  // das Kapitell: Wulst, zwei Rollen mit ihren Schnecken und die Deckplatte
  F.lathe(x, 0, z, [[r * 0.86, kopf - r * 0.14], [r * 1.08, kopf + r * 0.3]], farben[0], rund);
  for (const s of [-1, 1]) {
    const m = [x + s * r * 1.02, kopf + r * 0.28];
    F.rod([...m, z - r * 1.05], [...m, z + r * 1.05], r * 0.42, farben[0], { seg: 7, caps: 1 });
    b.at(...m, z + r * 1.05, 0, () => { F.disc(0, 0, 0.02, r * 0.27, farben[1], { seg: 6 }); F.disc(0, 0, 0.04, r * 0.15, farben[0], { seg: 5 }); });
  }
  F.box(x, kopf + r * 0.42, z, r * 2.05, r * 0.3, r * 2, farben[0], { bottom: true });
  F.box(x, kopf + r * 0.72, z, r * 2.5, r * 0.33, r * 2.4, farben[0], { bottom: true, skip: 't' });
}
/** Muse aus dunklem Sandstein auf ihrem Sockel: langes Gewand, Schultern, Kopf, ein angewinkelter Arm. */
function muse(b, x, y, z, s) {
  const { F, lod } = b;
  const { muse: stein, sims } = FARBE;
  F.box(x, y, z, 1.15, 1.25, 1.15, stein, { skip: 'b' });
  F.box(x, y + 1.25, z, 1.35, 0.14, 1.35, sims, { bottom: true });
  const fuss = y + 1.39;
  F.lathe(x, fuss, z, lod ? [[0.46, 0], [0.34, 1.1], [0.36, 1.72], [0.1, 1.9]] : [[0.5, 0], [0.4, 0.3], [0.36, 0.95], [0.29, 1.2], [0.37, 1.55], [0.34, 1.74], [0.1, 1.88]], stein, { seg: lod ? 5 : 7, sz: 0.82 });
  F.ball(x, fuss + 2.06, z + 0.03, 0.2, stein, { ws: lod ? 4 : 7, hs: lod ? 3 : 4 });
  if (lod) return;
  F.rod([x + s * 0.34, fuss + 1.6, z], [x + s * 0.46, fuss + 1.14, z + 0.12], 0.1, stein, { seg: 5 });
  F.rod([x + s * 0.46, fuss + 1.16, z + 0.1], [x + s * 0.12, fuss + 1.3, z + 0.42], 0.09, stein, { seg: 5 });
  F.rod([x - s * 0.34, fuss + 1.6, z], [x - s * 0.44, fuss + 0.86, z + 0.1], 0.1, stein, { seg: 5 });
}
/** Kandelaber mit drei grünen Laternen. */
function kandelaber(b, x, y, z) {
  const { F, G, lod } = b;
  const { mast, laterne } = FARBE;
  if (lod) F.frust(x, y, z, 0.6, 0.6, 0.1, 0.1, 3.1, mast, { skip: 'b' });
  else F.lathe(x, y, z, [[0.42, 0], [0.2, 0.45], [0.26, 0.75], [0.09, 1], [0.075, 2.35], [0.13, 2.45], [0.05, 3.1]], mast, { seg: 6 });
  for (const [dx, dy] of [[0, 0.55], [-0.72, 0], [0.72, 0]]) {
    const fuss = y + 2.55 + dy;
    if (lod) { G.box(x + dx, fuss, z, 0.42, 0.44, 0.42, P.brass, { licht: true, skip: 'tb' }); b.dach(() => F.frust(x + dx, fuss + 0.44, z, 0.52, 0.52, 0.06, 0.06, 0.36, laterne, { bottom: true, skip: 't' })); continue; }
    if (dx) { F.rod([x, y + 2.3, z], [x + dx * 0.7, y + 2.15, z], 0.05, mast, { seg: 4 }); F.rod([x + dx * 0.7, y + 2.15, z], [x + dx, fuss, z], 0.045, mast, { seg: 4 }); }
    G.cyl(x + dx, fuss, z, 0.13, 0.24, 0.46, P.brass, { seg: 6, licht: true, bottom: true, top: false });
    b.dach(() => F.cyl(x + dx, fuss + 0.45, z, 0.29, 0.06, 0.34, laterne, { seg: 6, bottom: true }));
  }
}
function portikus(b) {
  const { F, G, lod } = b;
  const { rot, gelb, mitte, sims, weiss, glas, sockel, stufe, tief } = FARBE;
  // Die Stirnseite steht bei x = XR, von hier aus gesehen liegt der Brunnen links
  b.at(XR, 0, ZM, Math.PI / 2, () => {
    const HB = 14.75;
    // links und rechts der Säulen je eine verputzte Achse
    for (const s of [-1, 1]) {
      const [x0, x1] = s < 0 ? [-HB, -SAEULEN] : [SAEULEN, HB];
      const m = (x0 + x1) / 2;
      leiste(b, m, 0, HB - SAEULEN - 0.02, 1.95, 0.12, sockel);
      leiste(b, m, 12, HB - SAEULEN - 0.02, 1.62, 0.08, lod ? mitte : gelb);
      flecken(b, x0 + 0.05, x1 - 0.05, 12.02, { reihen: 1, hoch: 0.66, samen: 41 + s, z: 0.095, anteil: 0.7 });
      flecken(b, x0 + 0.05, x1 - 0.05, 12.9, { reihen: 1, hoch: 0.6, samen: 45 + s, z: 0.095, anteil: 0.35 });
      zahnschnitt(b, x0 + 0.1, x1 - 0.1, 13.5, 0.2);
      ecke(b, s * HB, -s, 1.95, 12);
      bogenfenster(b, m, 2.3, 3.4);
      balkonfenster(b, m);
    }
    // die rote Wand hinter den Säulen: Pfeiler, fünf Bogentüren, darüber fünf Fenster
    F.rect(0, TERRASSE, 0.05, 2 * SAEULEN, 11, lod ? mix(rot, gelb, 0.15) : rot);
    flecken(b, -SAEULEN, SAEULEN, TERRASSE, { reihen: 16, hoch: 0.68, farbe: mix(rot, gelb, 0.45), anteil: 0.3, samen: 60, z: 0.062 });
    for (let i = 0; i < 6; i++) F.box((i - 2.5) * 3.2, TERRASSE, 0.16, 1, 10, 0.2, mix(rot, gelb, 0.25), { skip: 'ktb' });
    for (let i = -2; i <= 2; i++) {
      const x = i * 3.2;
      F.extrude(arch(x, 1.9, TERRASSE + 0.02, 3.95, lod ? 5 : 8), 0.05, 0.09, mix(rot, gelb, 0.35), FLACH);
      F.extrude(arch(x, 1.5, TERRASSE + 0.02, 3.7, lod ? 5 : 8), 0.1, 0.11, weiss, FLACH);
      for (const s of [-1, 1]) G.rect(x + s * 0.34, TERRASSE + 0.9, 0.125, 0.42, 1.85, glas, { licht: true });
      G.extrude(arch(x, 1.24, TERRASSE + 2.95, 0.63, lod ? 4 : 8), 0.12, 0.125, glas, { ...FLACH, licht: true });
      if (!lod) for (const a of [-0.9, 0, 0.9]) b.xf([x, TERRASSE + 2.95, 0.14], [0, 0, a], 1, () => F.rect(0, 0.05, 0, 0.05, 0.53, weiss));
      b.at(0, 0, 0.05, 0, () => {
        fenster(b, x, 9, 1.35, 2.2, 2, 0.2);
        F.rect(x, 8.2, 0.075, 1.35, 0.8, tief);
        docken(b, x, 8.2, 0.14, 1.4, { h: 0.85, n: 4, farbe: gelb });
      });
    }
    // Gebälk auf den Säulen: heller Balken mit roten Keilsteinen, darüber Fries und Zahnschnitt; das Hauptgesims läuft außen herum
    const [z0, unten] = [VOR, TERRASSE + 9.9];
    F.box(0, unten, z0 - 0.75, 2 * SAEULEN, 13.75 - unten, 1.5, gelb, { skip: 't', bottom: true });
    for (const s of [-1, 1]) F.box(s * (SAEULEN - 0.75), unten, (z0 - 1.5) / 2, 1.5, 13.75 - unten, z0 - 1.5, gelb, { skip: 'tfk', bottom: true });
    b.xf([0, 13.1, z0 / 2], [Math.PI / 2, 0, 0], 1, () => F.rect(0, -z0 / 2 + 0.7, 0, 2 * SAEULEN - 3, z0 - 1.4, mix(gelb, rot, 0.3)));
    b.at(0, 0, z0, 0, () => {
      leiste(b, 0, unten + 0.72, 2 * SAEULEN + 0.06, 0.14, 0.08, gelb);
      if (!lod) for (let i = -2; i <= 2; i++) flach(b, [[-0.95, 0], [0.95, 0], [0.62, 1.18], [-0.62, 1.18]], (i + 0.5) * 3.2, unten + 0.9, 0.03, i % 2 ? mix(rot, gelb, 0.15) : rot);
      zahnschnitt(b, -SAEULEN + 0.1, SAEULEN - 0.1, 13.5, 0.16);
    });
    b.at(-SAEULEN, 0, z0 / 2, -Math.PI / 2, () => {
      leiste(b, 0, unten + 0.72, z0 - 0.1, 0.14, 0.08, gelb);
      zahnschnitt(b, -z0 / 2 + 0.1, z0 / 2, 13.5, 0.16);
    });
    for (let i = 0; i < 6; i++) saeule(b, (i - 2.5) * 3.2, TERRASSE, z0 - 0.85, { h: 9.9, r: 0.72, nr: i + 3 });
    // Brüstung und sechs Musen
    F.box(0, TRAUFE - 0.05, z0 - 0.35, 16.6, 1.1, 0.35, mix(gelb, sims, 0.35), { skip: 'b' });
    for (const s of [-1, 1]) F.box(s * 8.35, TRAUFE - 0.05, z0 / 2 - 0.4, 0.34, 1.08, z0 - 1, mix(gelb, sims, 0.35), { skip: 'b' });
    for (let i = 0; i < 6; i++) muse(b, (i - 2.5) * 3.2, TRAUFE - 0.05, z0 - 0.35, i % 2 ? 1 : -1);
    // Terrasse, elf Stufen (hier acht) zwischen zwei Mauern, darauf die Laternen
    F.box(0, 0, (z0 + 0.5) / 2, 27.6, TERRASSE, z0 + 0.5, stufe, { skip: 'kb' });
    for (let i = 0; i < 7; i++) F.box(0, 0, z0 + 0.5 + (i + 0.5) * 0.42, 17.4, TERRASSE - (i + 1) * 0.2, 0.42, stufe, { skip: 'kb' });
    for (const s of [-1, 1]) {
      F.box(s * 10.1, 0, z0 + 2, 2.8, TERRASSE + 0.42, 3.4, rot, { skip: 'b' });
      F.box(s * 10.1, TERRASSE + 0.42, z0 + 2, 3.1, 0.2, 3.7, sims, { bottom: true });
      F.box(s * 13.2, TERRASSE - 0.02, z0 - 0.5, 1.5, 0.5, 1.9, gelb, { skip: 'b' });
      kandelaber(b, s * 10.1, TERRASSE + 0.6, z0 + 2.3);
      kandelaber(b, s * 13.2, TERRASSE + 0.46, z0 - 0.5);
    }
    // die Wand des Obergeschosses dahinter ist ganz aus geflecktem Stein
    b.at(0, 0, AR - XR, 0, () => {
      F.rect(0, TRAUFE, 0.03, 2 * HB - 1.1, 4, lod ? mitte : gelb);
      flecken(b, -HB + 0.6, HB - 0.6, TRAUFE + 0.05, { reihen: 6, hoch: 0.65, samen: 77, z: 0.045, anteil: 0.48 });
      for (const x of [-3.2, 0, 3.2]) F.rect(x, TRAUFE + 1.2, 0.06, 1.3, 0.75, tief);
    });
  });
}

// ---- Links das Halbrund von 1888 --------------------------------------------------------------------------------------------------
const [CX, R] = [-30.4, 9.15];
/** Grundriss des Halbrunds mit dem Radius r, hinten bis zur Ebene x = bis. */
function halbrund(r, n, bis) {
  const pts = [[bis, ZM + r]];
  for (let i = 0; i <= n; i++) { const a = Math.PI * (0.5 - i / n); pts.push([CX - r * Math.cos(a), ZM + r * Math.sin(a)]); }
  return [...pts, [bis, ZM - r]];
}
const GRAD = Math.PI / 180;
/** fn an der Rundung unter dem Winkel a (0: nach links, 90: zum Brunnen), im Abstand r von der Mitte. */
const amRund = (b, a, r, fn) => b.at(CX, 0, ZM, (a - 90) * GRAD, () => b.at(0, 0, r, 0, fn));
function rundbau(b) {
  const { F, G, lod } = b;
  const { rot, gelb, creme, sims, kuppel, zink, weiss, glas, sockel, tief } = FARBE;
  const n = lod ? 12 : 24;
  const [w0, w1] = [XL + 0.4, GX + 0.1];
  const wand = mix(rot, gelb, 0.14);
  const weich = { smooth: 0.7 };
  prism(F, halbrund(R, n, w0), 0, 13.75, wand, { ...weich, top: false });
  loft(F, [[halbrund(R + 0.3, n, w0), 0], [halbrund(R + 0.3, n, w0), 0.95], [halbrund(R + 0.02, n, w0), 1.1]], mix(sockel, gelb, 0.03), { ...weich, top: false }); // (eigener Ton: ohne Quader, die liefen um die Rundung ungleich breit)
  loft(F, [[halbrund(R + 0.02, n, w0), 11.95], [halbrund(R + 0.75, n, w0), 12.05], [halbrund(R + 0.75, n, w0), 12.62], [halbrund(R + 0.6, n, w0), 12.75], [halbrund(R + 0.6, n, w0), 13.7]], mix(rot, gelb, 0.3), { ...weich, top: false });
  loft(F, [[halbrund(R + 0.6, n, w0), 13.68], [halbrund(R + 1.35, n, w0), 13.98], [halbrund(R + 1.4, n, w0), 14.5]], sims, weich);
  // oberes Geschoss mit Gesims, Zinkrand und Kuppel
  const RO = 8.5;
  prism(F, halbrund(RO, n, w1), 14.45, 17.6, creme, { ...weich, top: false });
  loft(F, [[halbrund(RO + 0.18, n, w1), 17.4], [halbrund(RO + 0.18, n, w1), 18.25], [halbrund(RO + 0.6, n, w1), 18.4], [halbrund(RO + 0.65, n, w1), 18.85]], [mix(rot, gelb, 0.25), sims, sims], { ...weich, bottom: true });
  b.dach(() => {
    loft(F, [[halbrund(RO + 0.6, n, w1), 18.83], [halbrund(RO + 0.45, n, w1), 19.5]], zink, { ...weich, top: false });
    const prof = lod ? [[8.7, 19.3], [8.1, 21.3], [6.6, 23.2], [4.6, 24.6], [2.6, 25.3]] : [[8.75, 19.3], [8.6, 20.2], [8.15, 21.4], [7.3, 22.6], [6.1, 23.7], [4.6, 24.6], [2.6, 25.3]];
    loft(F, prof.map(([r, y]) => [halbrund(r, n, w1), y]), kuppel, { ...weich, top: false });
    loft(F, [[halbrund(3.3, n / 2, w1), 25.08], [halbrund(2.7, n / 2, w1), 25.35], [halbrund(2.3, n / 2, w1), 25.4], [halbrund(2.3, n / 2, w1), 26.3], [halbrund(2.95, n / 2, w1), 26.42], [halbrund(2.95, n / 2, w1), 26.75], [halbrund(2.5, n / 2, w1), 26.95]], zink, weich);
    if (!lod) for (let i = -3; i <= 3; i++) amRund(b, i * 28, 2.86, () => { F.ball(0, 26.95, 0, 0.22, zink, { ws: 6, hs: 4 }); F.box(0, 25.45, -0.35, 0.3, 0.85, 0.45, sims, { skip: 'k' }); });
    if (!lod) for (let i = 1; i < 4; i++) { F.ball(CX + i * 1.2, 26.95, ZM + 2.86, 0.22, zink, { ws: 6, hs: 4 }); F.box(CX + i * 1.2, 25.45, ZM + 2.45, 0.3, 0.85, 0.45, sims, { skip: 'k' }); }
  });
  for (const a of [-60, -30, 0, 30, 60, 90]) {
    amRund(b, a, R, () => {
      F.box(0, 0, 0.5, 1.95, 0.5, 1.7, sockel, { skip: 'kb' });
      F.box(0, 0.5, 0.45, 1.7, 1.7, 1.5, wand, { skip: 'kb' });
      F.box(0, 2.2, 0.5, 1.95, 0.24, 1.75, mix(rot, gelb, 0.3), { skip: 'k', bottom: true });
      saeule(b, 0, 2.44, 0.42, { h: 9.55, r: 0.62, nr: a + 100, teile: 3, rund: { seg: 7, a0: -1.75, a1: 1.75, top: false }, farben: [mix(rot, gelb, 0.32), rot] });
    });
    amRund(b, a, RO, () => {
      F.box(0, 14.5, 0.05, 1.05, 3, 0.22, rot, { skip: 'kb' });
      // Löwenkopf mit Blattwerk über dem Pfeiler
      if (!lod) { F.ball(0, 16.75, 0.24, 0.34, mix(gelb, sims, 0.4), { ws: 6, hs: 3 }); F.frust(0, 15.85, 0.2, 0.3, 0.12, 0.72, 0.24, 0.7, mix(gelb, sims, 0.3), { skip: 'k', bottom: true }); F.box(0, 17.05, 0.2, 0.7, 0.35, 0.22, mix(gelb, sims, 0.3), { skip: 'k', bottom: true }); }
    });
    // Brüstung: über jeder Säule ein Pfeiler, dazwischen je zwei Felder mit Säulchen
    amRund(b, a, R + 0.95, () => F.box(0, 14.48, 0, 1.35, 1.12, 0.42, rot, { skip: 'b' }));
  }
  for (const a of [-45, -15, 15, 45, 75]) {
    amRund(b, a, R, () => {
      // unten Türen mit weißen Läden unter einem Bogen aus hellen Keilen
      F.extrude(arch(0, 2.5, 1.1, 4.1, lod ? 5 : 8), -0.1, 0.1, mix(rot, gelb, 0.45), { caps: 'f' });
      G.extrude(arch(0, 1.9, 1.2, 3.65, lod ? 5 : 8), 0.1, 0.12, glas, { ...FLACH, licht: true });
      F.box(0, 1.15, 0.14, 1.9, 2.55, 0.06, weiss, { skip: 'k' });
      F.box(0, 3.7, 0.16, 2, 0.2, 0.12, weiss, { skip: 'k', bottom: true });
      if (!lod) {
        for (const w of [-0.95, -0.35, 0.35, 0.95]) b.xf([0, 3.9, 0.135], [0, 0, w], 1, () => F.rect(0, 0.05, 0, 0.05, 0.85, weiss));
        for (const w of [-0.6, 0, 0.6]) b.xf([0, 3.9, 0.11], [0, 0, w], 1, () => F.box(0, 1.3, 0, 0.42, 0.75, 0.08, gelb, { skip: 'k', bottom: true }));
      }
      // das große Fenster mit weißen Sprossen, davor ein Geländer
      F.box(0, 7.1, 0.03, 2.9, 4.5, 0.12, mix(rot, gelb, 0.35), { skip: 'k', bottom: true });
      F.rect(0, 7.3, 0.1, 2.3, 4, weiss);
      const licht = b.brennt(a, 7);
      for (const [y, h] of lod ? [[7.4, 2.6], [10.12, 1.1]] : [[7.4, 1.25], [8.75, 1.25], [10.18, 1.05]]) for (const s of [-1, 0, 1]) G.rect(s * 0.74, y, 0.12, 0.62, h, glas, { licht });
      docken(b, 0, 6.45, 0.35, 2.7, { h: 1, n: 6, farbe: mix(rot, gelb, 0.4) });
    });
    amRund(b, a, R + 0.6, () => { F.box(0, 12.86, 0.02, 1.7, 0.72, 0.12, weiss, { skip: 'k', bottom: true }); F.rect(0, 12.93, 0.09, 1.5, 0.58, tief); if (!lod) F.rect(0, 12.93, 0.1, 0.08, 0.58, weiss); });
    amRund(b, a, RO - 0.05, () => fenster(b, 0, 15, 1.2, 2, 2, 0.34));
    for (const d of [-6.6, 6.6]) amRund(b, a + d, R + 0.95, () => docken(b, 0, 14.5, 0, 2.02, { h: 1, n: 5, farbe: mix(rot, gelb, 0.3), d: 0.3 }));
    // weiße Gauben mit ovalem Fenster in der Kuppel
    amRund(b, a, 8.05, () => {
      F.box(0, 21, -0.4, 1.35, 1.15, 1.5, weiss, { skip: 'kb' });
      flach(b, oval(0.46, 0.4, lod ? 8 : 14), 0, 21.6, 0.37, tief);
      if (!lod) { F.rect(0, 21.2, 0.385, 0.06, 0.8, weiss); F.rect(0, 21.57, 0.39, 0.92, 0.06, weiss); }
      b.dach(() => F.box(0, 22.15, -0.3, 1.65, 0.14, 1.6, zink, { skip: 'k', bottom: true }));
    });
  }
  // das kurze gerade Stück zwischen Rundung und Haus
  b.at(-29.2, 0, ZM + R, 0, () => { F.box(0.1, 1.1, 0.1, 1.2, 11, 0.24, rot, { skip: 'ktb' }); });
}

// ---- Das Dach mit dem Giebel ---------------------------------------------------------------------------------------------------------
function dach(b) {
  const { F, lod } = b;
  const { dach: schiefer, rot, gelb, creme, sims, blei, kamin, zink, eisen, mitte, tief, weiss } = FARBE;
  const [x0, x1, z0, z1] = [GX + 0.2, AR - 0.1, -1.4, HINTEN + 0.4];
  const u = OBEN - 0.06;
  const walm = x1 - (ZM - z1); // dort endet der First, rechts fällt das Dach ab
  b.dach(() => {
    F.quad([x0, u, z0], [x1, u, z0], [walm, FIRST, ZM], [x0, FIRST, ZM], schiefer, { g: [0.95, 1.05] });
    F.tri([x1, u, z0], [x1, u, z1], [walm, FIRST, ZM], schiefer);
    F.quad([x1, u, z1], [x0, u, z1], [x0, FIRST, ZM], [walm, FIRST, ZM], schiefer);
  });
  const auf = z => u + ((z0 - z) * (FIRST - u)) / (z0 - ZM); // Höhe der vorderen Dachfläche
  // der Giebel über der Kuppel: creme, am Rand gefleckter Sandstein, oben eine dunkle Leiste
  b.at(GX, 0, ZM, -Math.PI / 2, () => {
    const k = (FIRST - OBEN) / 14.3;
    const spitze = FIRST + 0.75;
    const fuss = (spitze - OBEN) / k;
    F.extrude([[-fuss + 0.2, OBEN - 0.05], [fuss - 0.2, OBEN - 0.05], [0, spitze - 0.12]], -0.5, 0, creme, { caps: 'fb' });
    const rand = (hoch, dick) => [[-fuss, OBEN + 0.02], [0, spitze], [fuss, OBEN + 0.02], [fuss - dick / k, OBEN + 0.02], [0, spitze - dick], [-fuss + dick / k, OBEN + 0.02]].map(([x, y]) => [x, y + hoch]);
    F.extrude(rand(-0.02, 1.5), 0, 0.1, lod ? mitte : gelb, { caps: 'f' });
    if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) if (wurf(i, s + 5) < 0.6) {
      const [a, e] = [0.7 + i * 1.5, 0.7 + i * 1.5 + 1.5];
      const p = [[s * a, spitze - a * k - 0.25], [s * e, spitze - e * k - 0.25], [s * e, spitze - e * k - 1.5], [s * a, spitze - a * k - 1.5]];
      F.quad(...(s < 0 ? p : [...p].reverse()).map(([x, y]) => [x, y, 0.115]), rot);
    }
    b.dach(() => F.extrude(rand(0.16, 0.34), -0.6, 0.36, sims, { caps: 'fb', bottom: true }));
    // Sockel mit dem Zierstück aus Metall: eine Leier zwischen Blättern
    F.box(0, spitze - 0.7, -0.2, 1.9, 2.1, 1.5, rot, { skip: 'b' });
    F.box(0, spitze + 1.4, -0.2, 2.5, 0.28, 2.1, sims, { bottom: true });
    b.at(0, spitze + 1.66, -0.2, 0, () => {
      F.box(0, 0, 0, 2.1, 0.4, 1.2, blei, { skip: 'b' });
      F.extrude([[-1, 0.38], [1, 0.38], [1.12, 0.9], [0.86, 1.6], [0.5, 2.25], [0, 2.55], [-0.5, 2.25], [-0.86, 1.6], [-1.12, 0.9]], -0.22, 0.22, blei);
      if (!lod) {
        for (const s of [-1, 1]) { F.rod([s * 0.28, 0.6, 0.27], [s * 0.52, 1.2, 0.27], 0.09, zink, { seg: 5 }); F.rod([s * 0.52, 1.2, 0.27], [s * 0.34, 1.85, 0.27], 0.09, zink, { seg: 5 }); F.ball(s * 0.98, 0.85, 0, 0.34, blei, { ws: 6, hs: 4 }); }
        for (const x of [-0.13, 0, 0.13]) F.box(x, 0.65, 0.26, 0.05, 1.15, 0.06, zink, { skip: 'k' });
        F.box(0, 1.76, 0.27, 0.9, 0.1, 0.1, zink, { skip: 'k', bottom: true });
      }
    });
  });
  // auf der Seite zum Brunnen: vier Blechgauben unter dem First, unten eine Gaube mit Fenster, Schornsteine, Sirene, Fahne
  for (const x of [-20.5, -15.8, -11.4, -7]) {
    const z = -10.9;
    F.box(x, auf(z) - 0.4, z - 0.35, 2.2, 0.75, 0.9, tief, { skip: 'kb' });
    b.dach(() => F.box(x, auf(z) + 0.32, z - 0.55, 2.6, 0.12, 1.5, zink, { bottom: true }));
  }
  b.at(-22.4, 0, -3.4, 0, () => {
    const y = auf(-3.4);
    F.box(0, y - 0.3, -1.1, 2, 1.7, 2.2, zink, { skip: 'kbt' });
    F.rect(0, y + 0.25, 0.02, 1.5, 0.95, weiss);
    F.rect(0, y + 0.32, 0.035, 1.3, 0.8, tief);
    b.dach(() => F.frust(0, y + 1.38, -1.3, 2.4, 3, 1.1, 1.9, 0.6, schiefer, { bottom: true }));
  });
  for (const [x, z, h, farbe, w] of [[5.6, -9.4, 2.9, kamin, 0.95], [19.5, -8, 1.1, tief, 0.7], [26.5, -5.4, 3, kamin, 1.1], [22, -17.4, 3.4, kamin, 1.1]]) {
    const y = z > ZM ? auf(z) : FIRST - 4;
    F.box(x, y - 0.6, z, w, h + 0.6, w * 0.8, farbe, { skip: 'b' });
    b.dach(() => F.box(x, y + h, z, w + 0.2, 0.16, w * 0.8 + 0.2, sims, { bottom: true }));
  }
  if (!lod) {
    for (const [x, z] of [[-1.5, -7.4], [9.4, -6.2], [13, -9.6], [1.8, -12.6]]) F.box(x, auf(z) - 0.1, z, 0.55, 0.42, 0.5, zink, { skip: 'b' });
    // die Sirene: vier Trichter auf einem Mast
    F.rod([-19, FIRST - 0.2, ZM], [-19, FIRST + 1.9, ZM], 0.07, eisen, { seg: 5 });
    for (let i = 0; i < 6; i++) b.at(-19, FIRST + 1.75, ZM, (i * Math.PI) / 3, () => F.rod([0, 0, 0.1], [0, 0.05, 0.85], 0.08, eisen, { seg: 6, r1: 0.3, caps: true }));
  }
  F.rod([walm, FIRST - 0.2, ZM], [walm, FIRST + 6.4, ZM], 0.09, zink, { seg: lod ? 4 : 6 });
  for (const [i, farbe] of [LACK.kornblume, weiss, LACK.geranie].entries()) F.box(walm + 0.55 + i * 0.75, FIRST + 4.9 - i * 0.12, ZM + 0.05 * i, 0.75, 1.35, 0.05, i ? farbe : mix(farbe, P.marine, 0.6), { bottom: true });
}

function oper(b) {
  const { F, lod } = b;
  const { putz, sims, rot, gelb, eisen, creme } = FARBE;
  prism(F, RUMPF, 0, 13.8, putz, { top: false });
  loft(F, [[grow(GESIMS, 0.05), 13.62], [grow(GESIMS, 0.42), 13.8], [grow(GESIMS, 0.92), 13.92], [grow(GESIMS, 1), TRAUFE]], [mix(gelb, rot, 0.4), sims, sims], { bottom: false });
  prism(F, ATTIKA, TRAUFE - 0.02, 18.4, creme, { top: false });
  loft(F, [[grow(ATTIKA, 0.03), 18.28], [grow(ATTIKA, 0.32), 18.45], [grow(ATTIKA, 0.4), OBEN]], sims, {});
  wandteil(b, XL, J1, -1, { schritt: 3.62, samen: 11, luken: true, laeden: true, kanten: [-1] });
  wandteil(b, J1, J2, 0, { schritt: 3.55, samen: 23, luken: true, kanten: [-1, 1], breit: 1.35 });
  wandteil(b, J2, XR, -1, { schritt: 3.6, samen: 37, kanten: [1] });
  for (const [x0, x1, z] of [[XL + 0.3, J1 - 0.4, -0.3], [J1 - 0.4, J2 + 0.4, 0.7], [J2 + 0.4, XR + 0.5, -0.3]]) buegel(b, x0, x1, z);
  // die linke Wand neben dem Halbrund: eine Achse mit Tür und Fenster
  b.at(XL, 0, ZM, -Math.PI / 2, () => {
    const m = 12;
    leiste(b, m, 0, 5.4, 1.95, 0.12, FARBE.sockel);
    leiste(b, m, 12, 5.4, 1.62, 0.08, lod ? FARBE.mitte : gelb);
    flecken(b, 9.4, 14.6, 12.02, { reihen: 1, hoch: 0.66, samen: 51, z: 0.095 });
    ecke(b, 14.75, -1, 1.95, 12);
    bogenfenster(b, m, 0.4, 4.6, 1.7);
    balkonfenster(b, m);
    b.at(0, 0, -1.6, 0, () => { F.box(11.4, 14.4, 0.03, 1.8, 2.7, 0.07, rot, { skip: 'kb' }); F.rect(11.4, 14.5, 0.08, 1.2, 2.35, FARBE.laden); });
  });
  // Regenrohre an den beiden Fugen und die kleine Eisentreppe am Gesims
  for (const x of [J1 - 0.35, J2 + 0.35]) F.rod([x, 0.2, -0.75], [x, 13.7, -0.75], 0.11, FARBE.zink, { seg: lod ? 4 : 6 });
  if (!lod) {
    F.box(J1 - 1.35, 12.1, 0.4, 0.9, 0.1, 1, eisen, { bottom: true });
    for (let i = 0; i < 7; i++) F.box(J1 - 1.7 - i * 0.3, 12.3 + i * 0.3, 0.4, 0.3, 0.06, 0.8, eisen, { bottom: true });
    for (const z of [0, 0.8]) for (const y of [0, 0.9]) F.rod([J1 - 1.4, 12.05 + y, z], [J1 - 3.7, 14.35 + y, z], 0.045, eisen, { seg: 4 });
    for (const z of [0, 0.8]) for (const x of [-1.5, -3.6]) F.rod([J1 + x, 12.05 - (x + 1.4), z], [J1 + x, 13.05 - (x + 1.4), z], 0.045, eisen, { seg: 4 });
  }
  portikus(b);
  rundbau(b);
  dach(b);
}
export const operStrassburg = quader(bauwerk(46.7, 18.2, 20.6, b => b.xf([0, 0, 0], [0, 0, 0], S, () => oper(b))), FARBE.putz, FARBE.gelb, FARBE.rot, FARBE.mitte, FARBE.rosa, FARBE.sockel);

// ---- Dahinter das Münster ---------------------------------------------------------------------------------------------------------------
// Von Norden gesehen, wie von der Oper aus: rechts das Westwerk mit dem einen Turm, links Querhaus, Vierungsturm und Chor. Die Mitte der
// Kirche liegt bei z = 0, x wächst nach Westen. Maßstab 0,345: So hoch darf ein Bauwerk hinter den Häusern sein.
const SM = 0.345;
const BRAUN = mix(mix(ROT, LACK.weinrot, 0.2), mix(STEIN.bruch, STEIN.rotsand, 0.4), 0.3);
const M = {
  stein: BRAUN, hell: mix(BRAUN, STEIN.sandstein, 0.28), dunkel: mix(BRAUN, P.ink, 0.3), kante: mix(BRAUN, STEIN.sandstein, 0.14), tief: mix(DUNKEL, BRAUN, 0.12), glas: mix(P.petrol, DUNKEL, 0.55),
  kupfer: mix(DECKE.kupfer, P.patina, 0.16), blei: mix(DECKE.zinn, DECKE.schieferhell, 0.5), schiefer: mix(DECKE.schiefer, STEIN.bruch, 0.3), blech: DECKE.blech, haus: mix(STEIN.sandstein, BRAUN, 0.3),
};
const [WEST, OST] = [55, 33.5]; // Vorderkante und Rückkante des Westwerks
const PLATTFORM = 66;
const [QX, QB] = [-35.75, 8.25]; // Mitte und halbe Breite des Querhauses
const ACHTECK = [44.2, 17.1]; // Mitte des Turms auf der Plattform
const ACHTEL = Math.PI / 8;

/** Fiale: Schaft, Kragen und eine steile Spitze mit Kreuzblume. */
function fiale(b, x, y, z, w, h) {
  const { F, lod } = b;
  const { stein, dunkel } = M;
  if (lod) return void F.frust(x, y, z, w, w, 0.1, 0.1, h, dunkel, { skip: 'bt' });
  F.box(x, y, z, w, h * 0.42, w, stein, { skip: 'tb' });
  F.box(x, y + h * 0.42, z, w * 1.35, h * 0.05, w * 1.35, stein, { bottom: true });
  F.frust(x, y + h * 0.47, z, w * 0.95, w * 0.95, 0.12, 0.12, h * 0.5, dunkel, { skip: 'bt' });
  F.box(x, y + h * 0.88, z, w * 0.55, h * 0.05, w * 0.55, dunkel, { bottom: true });
}
/** Brüstung aus Maßwerk in der Wandebene von x0 bis x1, Fuß bei y: durchbrochen, hier mit dunklen Feldern. */
function masswerkbruestung(b, x0, x1, y, z, h = 1.4) {
  const { F, lod } = b;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y, z, l, h, 0.4, M.kante, { skip: 'kb' });
  if (lod) return;
  const n = Math.round(l / 1.7);
  for (let i = 0; i < n; i++) flach(b, circle(h * 0.27, 6), x0 + ((i + 0.5) * l) / n, y + h * 0.48, z + 0.235, M.tief);
}
/** Schmales Spitzbogenfenster mit Rahmen und Stäben, dunkel wie auf den Fotos. */
function lanzette(b, x, y, w, h, bahnen) {
  const { F, lod } = b;
  F.extrude(arch(x, w + 0.9, y - 0.3, h + 0.75, lod ? 2 : 6, true), 0, 0.22, M.kante, { caps: 'f', sides: !lod });
  F.extrude(arch(x, w, y, h, lod ? 2 : 6, true), 0.22, 0.26, M.tief, FLACH);
  if (!lod) for (let i = 1; i < bahnen; i++) F.rect(x + (i / bahnen - 0.5) * w, y, 0.3, 0.22, h - w * 0.55, M.kante);
}
/** Breites Spitzbogenfenster: Stäbe, darüber ein Ring im Bogen. Dunkel wie auf den Fotos. */
function masswerkfenster(b, x, y, w, h, bahnen) {
  const { F, lod } = b;
  F.extrude(arch(x, w + 1.1, y - 0.3, h + 0.85, lod ? 4 : 8, true), 0, 0.22, M.kante, { caps: 'f', sides: !lod });
  F.extrude(arch(x, w, y, h, lod ? 4 : 8, true), 0.22, 0.26, M.glas, FLACH);
  if (lod) return;
  for (let i = 1; i < bahnen; i++) F.rect(x + (i / bahnen - 0.5) * w, y, 0.3, 0.2, h - w * 0.8, M.hell);
  const ring = rr => circle(rr, 9).map(([px, py]) => [x + px, y + h - w * 0.62 + py]);
  F.extrude(ring(w * 0.27), 0.3, 0.31, M.hell, { ...FLACH, holes: [ring(w * 0.2)] });
  F.rect(x, y + h - w * 0.94, 0.33, w * 0.9, 0.22, M.hell);
}
/** Rundes Fenster mit Speichen: r der Radius des Glases. */
function rosette(b, x, y, r, speichen) {
  const { F, lod } = b;
  const kreis = (rr, n) => circle(rr, n).map(([px, py]) => [x + px, y + py]);
  const n = lod ? 10 : 20;
  F.extrude(kreis(r * 1.34, n), 0, 0.24, M.kante, { caps: 'f', sides: !lod });
  F.extrude(kreis(r, n), 0.24, 0.28, M.glas, FLACH);
  if (lod) return;
  for (let i = 0; i < speichen; i++) b.xf([x, y, 0.32], [0, 0, (i * 2 * Math.PI) / speichen], 1, () => F.rect(0, r * 0.2, 0, r * 0.085, r * 0.8, M.hell));
  F.extrude(kreis(r * 0.26, 10), 0.3, 0.36, M.hell, FLACH);
  F.extrude(kreis(r * 0.13, 8), 0.36, 0.38, M.glas, FLACH);
}

/** Das Westwerk: drei Geschosse bis zur Plattform, Strebepfeiler, Fenster nach Norden, Osten und Westen, darauf das Wächterhaus. */
function westwerk(b) {
  const { F, lod } = b;
  const { stein, hell, kante, tief, kupfer, haus: putz } = M;
  const halb = 25.7;
  const [m, w] = [(WEST + OST) / 2, WEST - OST];
  const grund = [[OST, halb], [WEST, halb], [WEST, -halb], [OST, -halb]];
  prism(F, grund, 0, PLATTFORM, stein, {});
  for (const [y, h, vor] of [[23.4, 0.8, 0.7], [40.2, 0.9, 1], [64.6, 1.2, 0.9]]) prism(F, grow(grund, vor), y, y + h, kante, { bottom: true });
  const pfeiler = [[3.2, 0], [3.2, 21.5], [2.4, 24.4], [2.4, 38.4], [1.7, 41.6], [1.7, 60], [0.8, 63.6], [0, 63.6]];
  // nach Norden: unten ein breites Fenster, oben zwei schlanke Öffnungen über die ganze Höhe des Geschosses
  b.at(m, 0, halb, 0, () => {
    for (const s of [-1, 1]) b.at(s * (w / 2 - 1.3), 0, 0, 0, () => strebepfeiler(b, pfeiler, 2.6, stein));
    masswerkfenster(b, 0, 21.5, 5.4, 14.6, 4);
    for (const s of [-1, 1]) {
      lanzette(b, s * 2.75, 43.6, 3.1, 16.8, 2);
      F.extrude([[s * 2.75 - 2.4, 57.4], [s * 2.75 + 2.4, 57.4], [s * 2.75, 63.8]], 0.05, 0.2, kante, { caps: 'f' });
    }
    if (!lod) { F.box(0, 42, 0.5, 0.8, 21, 1, kante, { skip: 'kb' }); for (const s of [-1, 1]) F.box(s * 6.2, 42, 0.4, 0.7, 20.5, 0.8, kante, { skip: 'kb' }); }
    masswerkbruestung(b, -w / 2, w / 2, 41.1, 0.75, 1.5);
    masswerkbruestung(b, -w / 2, w / 2, PLATTFORM - 0.25, 0.65, 1.5);
  });
  // nach Osten über dem Dach des Langhauses: in der Mitte eine glatte hellere Wand mit einem Fenster, links und rechts die Türme
  b.at(OST, 0, 0, -Math.PI / 2, () => {
    F.rect(0, 41.4, 0.06, 15.8, 23, hell);
    lanzette(b, -0.6, 44, 3.4, 13, 3);
    for (const s of [-1, 1]) {
      lanzette(b, s * 17.2, 43.8, 3.4, 16.4, 3);
      for (const x of [9, 23.4]) b.at(s * x, 0, 0, 0, () => strebepfeiler(b, [[1.5, 0], [1.5, 60], [0, 63.6]], 2.4, stein));
    }
    masswerkbruestung(b, -halb, halb, PLATTFORM - 0.25, 0.65, 1.5);
  });
  // die Westfront: Rose, drei Portale mit Wimpergen, oben schlanke Fenster
  b.at(WEST, 0, 0, Math.PI / 2, () => {
    for (const x of [-24.4, -9, 9, 24.4]) b.at(x, 0, 0, 0, () => strebepfeiler(b, pfeiler, 2.6, stein));
    rosette(b, 0, 31.6, 6.2, 16);
    for (const [x, pw, ph, spitze] of [[0, 7.4, 12.4, 22.4], [-16.7, 5.8, 9.4, 17], [16.7, 5.8, 9.4, 17]]) {
      F.extrude([[x - pw * 0.72, ph * 0.72], [x + pw * 0.72, ph * 0.72], [x, spitze]], 0, 0.9, kante, { caps: 'f', bottom: true });
      F.extrude(arch(x, pw + 1.6, 0, ph + 0.8, lod ? 2 : 6, true), 0, 1.1, hell, { caps: 'f' });
      F.extrude(arch(x, pw, 0, ph, lod ? 2 : 6, true), 1.1, 1.14, tief, FLACH);
    }
    for (const s of [-1, 1]) {
      masswerkfenster(b, s * 16.7, 25.6, 5.6, 12, 4);
      for (const x of [-4.2, 0, 4.2]) lanzette(b, s * 16.7 + x, 43.4, 2.2, 17, 2);
      lanzette(b, s * 3.3, 43.6, 3.6, 12, 3);
      F.extrude([[s * 3.3 - 2.7, 54], [s * 3.3 + 2.7, 54], [s * 3.3, 60.6]], 0.05, 0.2, kante, { caps: 'f' });
    }
    masswerkbruestung(b, -halb, halb, PLATTFORM - 0.25, 0.65, 1.5);
  });
  // das Wächterhaus auf der südlichen Hälfte der Plattform
  F.box(43.4, PLATTFORM, -13.2, 12.4, 3.7, 17, putz, { skip: 'tb' });
  if (!lod) {
    for (let i = 0; i < 4; i++) F.rect(43.4 + (i - 1.5) * 2.9, PLATTFORM + 1.6, -4.66, 1.2, 1.3, tief);
    b.at(37.2, 0, -13.2, -Math.PI / 2, () => { for (let i = 0; i < 6; i++) F.rect((i - 2.5) * 2.7, PLATTFORM + 1.6, 0.04, 1.2, 1.3, tief); });
    b.at(49.6, 0, -13.2, Math.PI / 2, () => { for (let i = 0; i < 6; i++) F.rect((i - 2.5) * 2.7, PLATTFORM + 1.6, 0.04, 1.2, 1.3, tief); });
  }
  b.dach(() => F.frust(43.4, PLATTFORM + 3.6, -13.2, 14.4, 19, 3.4, 8, 2.5, kupfer, { bottom: true }));
  F.rod([43.4, PLATTFORM + 5.9, -13.2], [43.4, PLATTFORM + 9.6, -13.2], 0.16, M.schiefer, { seg: 4 });
}

/** Der Turm über der Plattform: ein offenes Achteck, vier Treppentürmchen und der durchbrochene, gestufte Helm. */
function nordturm(b) {
  const { F, lod } = b;
  const { stein, kante, dunkel, tief } = M;
  const [unten, oben] = [PLATTFORM - 0.1, 101];
  const breit = 2 * 6.9 * Math.tan(ACHTEL);
  const n = lod ? 2 : 6;
  for (let i = 0; i < 8; i++) {
    b.at(0, 0, 0, i * 2 * ACHTEL, () => {
      // hohe Öffnung, darüber ein Wimperg und eine zweite kleine
      const loecher = [arch(0, 3.2, 69, 22.6, n, true)];
      if (i % 2 === 0) loecher.push(arch(0, 2.6, 95, 4.4, n, true));
      F.extrude([[-breit / 2, unten], [breit / 2, unten], [breit / 2, oben], [-breit / 2, oben]], 5.7, 6.9, stein, { holes: loecher });
      if (i % 2) return;
      F.box(0, 69, 6.3, 0.32, 20, 0.5, kante, { skip: 'tb' });
      F.extrude([[-2.7, 89.4], [2.7, 89.4], [0, 95.4]], 6.9, 7.25, kante, { caps: 'f', holes: lod ? [] : [[[-1.1, 90.6], [1.1, 90.6], [0, 93.2]]] });
      if (!lod) for (const y of [74, 80, 86]) F.box(0, y, 6.3, 3.2, 0.3, 0.3, kante, { skip: 'lr', bottom: true });
    });
    // die Pfeiler an den Ecken
    b.at(0, 0, 0, (i * 2 + 1) * ACHTEL, () => {
      F.frust(0, unten, 7.5, 1.7, 1.9, 1.3, 1.3, 33, kante, { skip: 'b' });
      if (!lod) { F.frust(0, 98.9, 7.5, 1.1, 1.1, 0.12, 0.12, 5, dunkel, { skip: 'bt' }); F.frust(0, unten, 8.6, 1.1, 1, 0.9, 0.7, 9, stein, { skip: 'kb' }); F.frust(0, unten + 9, 8.5, 1, 0.8, 0.1, 0.1, 4, dunkel, { skip: 'bt' }); }
    });
  }
  loft(F, [[ngon(8, 7.9, ACHTEL), 99.9], [ngon(8, 8.1, ACHTEL), 100.4], [ngon(8, 8.1, ACHTEL), 101.3]], kante, { bottom: true });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * 4 + 2) * ACHTEL, () => b.at(0, 0, 9.35, 0, () => {
    // Treppentürmchen: dunkler Kern, sechs Pfosten, acht Geschosse
    F.cyl(0, unten, 0, 1.35, 1.35, 35.4, tief, { seg: 6, top: false });
    for (let k = 0; k < 6; k++) b.at(0, 0, 0, (k * Math.PI) / 3, () => {
      F.box(0, unten, 1.86, 0.4, 35.2, 0.36, stein, { skip: 'ktb' });
      if (!lod) b.at(0, 0, 0, Math.PI / 6, () => F.box(0, unten, 1.62, 0.24, 35, 0.2, kante, { skip: 'ktb' }));
    });
    for (let k = 0; k <= (lod ? 4 : 8); k++) F.cyl(0, unten + (k * 34) / (lod ? 4 : 8), 0, 2.02, 2.02, 0.6, kante, { seg: 6, bottom: true });
    F.lathe(0, 0, 0, [[2, 100.4], [2.5, 101.1], [2.5, 102.3]], kante, { seg: 6 });
  }));
  // der Helm: acht Rippen, jede eine Treppe aus kleinen Türmchen, dazwischen Stäbe und Ringe
  const stufen = lod ? [[101.2, 6], [109, 4.75], [116.4, 3.55], [123.6, 2.35], [131, 1.3]] : [[101.2, 6], [106.6, 5.15], [111.7, 4.35], [116.4, 3.55], [120.6, 2.9], [124.4, 2.3], [127.9, 1.75], [131, 1.3]];
  for (const [i, [y, r]] of stufen.slice(0, -1).entries()) {
    const [y1, r1] = stufen[i + 1];
    const dick = 0.62 + r * 0.17;
    for (let k = 0; k < 8; k++) {
      b.at(0, 0, 0, (k * 2 + 1) * ACHTEL, () => {
        F.box(0, y, r - 0.1, dick, y1 - y + 1.3, dick, k % 2 ? stein : kante, { skip: 'b' });
        if (!lod) F.frust(0, y1 + 1.3, r - 0.1, dick * 0.7, dick * 0.7, 0.1, 0.1, 1.1, dunkel, { skip: 'bt' });
      });
      if (!lod && i < 5) b.at(0, 0, 0, k * 2 * ACHTEL, () => {
        const [t, t1] = [r * 0.9, r1 * 0.9];
        for (const s of r > 4 ? [-1, 1] : [0]) F.quad([s * r * 0.13 - 0.14, y, t], [s * r * 0.13 + 0.14, y, t], [s * r1 * 0.13 + 0.12, y1, t1], [s * r1 * 0.13 - 0.12, y1, t1], kante, { beide: true });
      });
    }
    loft(F, [[ngon(8, r + 0.25, ACHTEL), y - 0.1], [ngon(8, r + 0.25, ACHTEL), y + 0.75]], kante, { bottom: true });
    // innen dunkel, damit der Himmel nur unten durchscheint
    if (i > 1) spire(F, ngon(8, r * 0.72, ACHTEL), y + 0.6, y1 + 3, tief);
  }
  F.lathe(0, 0, 0, [[1.25, 130.8], [2, 132], [2, 133], [1.1, 133.1], [0.95, 135.6], [1.45, 136.2], [1.4, 136.9], [0.6, 137.2], [0.28, 139.6]], [kante, kante, stein, dunkel, kante, kante, stein, dunkel], { seg: lod ? 5 : 8, facet: true });
  F.box(0, 139.4, 0, 0.34, 2.7, 0.34, dunkel);
  F.box(0, 140.5, 0, 1.5, 0.34, 0.33, dunkel, { bottom: true });
}

/** Das Langhaus von Norden: Obergaden, Strebebögen, Seitenschiff, unten die niedrige Galerie. */
function langhaus(b) {
  const { F, lod } = b;
  const { stein, kante, kupfer, blech } = M;
  const [x0, x1] = [QX + QB, OST];
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  const joch = l / 7;
  F.box(m, 0, 0, l, 33.2, 16, stein, { skip: 'tb' });
  b.dach(() => {
    F.quad([x0, 33.4, 8.1], [x1, 33.4, 8.1], [x1, 41.4, 0], [x0, 41.4, 0], kupfer, { g: [0.96, 1.05] });
    F.quad([x1, 33.4, -8.1], [x0, 33.4, -8.1], [x0, 41.4, 0], [x1, 41.4, 0], kupfer);
    F.quad([x0, 15.8, 18.3], [x1, 15.8, 18.3], [x1, 20, 7.95], [x0, 20, 7.95], kupfer);
    // kleine Gauben auf dem Kupferdach
    for (let i = 0; i < 7; i++) F.extrude([[-0.7, 0], [0.7, 0], [0, 2]].map(([px, py]) => [x0 + (i + 0.5) * joch + px, 36 + py]), 3.4, 5.9, mix(kupfer, P.patina, 0.3), { caps: 'f' });
  });
  F.box(m, 0, 13.35, l, 15.6, 10.9, stein, { skip: 'tbk' });
  b.at(0, 0, 8, 0, () => {
    masswerkbruestung(b, x0, x1, 33.1, 0.4, 1.5);
    for (let i = 0; i < 7; i++) masswerkfenster(b, x0 + (i + 0.5) * joch, 20.6, 6, 11.4, 4);
  });
  b.at(0, 0, 18.8, 0, () => {
    masswerkbruestung(b, x0, x1, 15.4, 0.2, 1.5);
    for (let i = 2; i < 7; i++) masswerkfenster(b, x0 + (i + 0.5) * joch, 9.6, 5.4, 5.2, 1);
  });
  for (let i = 1; i < 7; i++) {
    const x = x0 + i * joch;
    b.at(x, 0, 18.8, 0, () => {
      strebepfeiler(b, [[2.7, 0], [2.7, 14.6], [2.1, 16.6], [2.1, 19.4], [0.5, 23.6], [-1.6, 23.6], [-1.6, 16]], 2.1, stein);
      // der Strebebogen zur Wand des Obergadens, oben mit hellem Blech gedeckt
      b.at(0, 0, 0, -Math.PI / 2, () => {
        F.extrude([[-0.4, 19.6], [-0.4, 22.6], [-10.7, 29.6], [-10.7, 26.2], [-8.4, 25.2], [-4.6, 22.4]], -0.55, 0.55, stein);
      });
      b.dach(() => F.quad([-0.72, 22.75, -0.3], [0.72, 22.75, -0.3], [0.72, 29.85, -10.75], [-0.72, 29.85, -10.75], blech));
      if (!lod) F.quad([0.72, 22.55, -0.3], [-0.72, 22.55, -0.3], [-0.72, 29.65, -10.75], [0.72, 29.65, -10.75], blech);
    });
    fiale(b, x, 23.4, 18.3, 1.7, 9.4);
    if (!lod) fiale(b, x, 30.4, 8.4, 0.7, 6.2);
  }
  // die Galerie am Fuß: Spitzbögen mit Maßwerk, Brüstung, kleine Fialen
  const [g0, g1] = [-12.6, OST + 0.4];
  F.box((g0 + g1) / 2, 0, 23.4, g1 - g0, 8.4, 9.2, stein, { skip: 'kb' });
  b.at(0, 0, 28, 0, () => {
    const n = 8;
    const teil = (g1 - g0) / n;
    for (let i = 0; i < n; i++) masswerkfenster(b, g0 + (i + 0.5) * teil, 0.7, 3.5, 6.6, 3);
    masswerkbruestung(b, g0, g1, 8.2, 0.12, 1.5);
    if (!lod) for (let i = 0; i <= n; i++) { F.box(g0 + i * teil, 0, 0.3, 0.7, 8.6, 0.7, kante, { skip: 'kb' }); F.frust(g0 + i * teil, 8.6, 0.3, 0.6, 0.6, 0.1, 0.1, 3.2, M.dunkel, { skip: 'b' }); }
  });
}

/** Die Laurentiuskapelle zwischen Querhaus und Galerie, mit ihrem hohen Kupferdach. */
function kapelle(b) {
  const { F } = b;
  const { stein, kupfer } = M;
  const [x0, x1, z1] = [QX + QB, -12.6, 29.6];
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, 0, (18.8 + z1) / 2, l, 13.2, z1 - 18.8, stein, { skip: 'kb' });
  b.at(m, 0, z1, 0, () => { masswerkfenster(b, 0, 3.2, 5.6, 8.6, 4); masswerkbruestung(b, -l / 2, l / 2, 13, 0.1, 1.5); });
  b.at(x1, 0, (18.8 + z1) / 2, Math.PI / 2, () => { masswerkfenster(b, 0, 9.4, 3.6, 3.2, 1); masswerkbruestung(b, -5.4, 5.4, 13, 0.1, 1.5); });
  b.dach(() => {
    const s = [m, 24.6, 21];
    F.tri([x0 + 0.6, 13.3, z1 - 0.7], [x1 - 0.6, 13.3, z1 - 0.7], s, kupfer);
    F.quad([x1 - 0.6, 13.3, z1 - 0.7], [x1 - 0.6, 13.3, 12], [m, 24.6, 12], s, kupfer);
    F.quad([x0 + 0.6, 13.3, 12], [x0 + 0.6, 13.3, z1 - 0.7], s, [m, 24.6, 12], kupfer);
  });
}

/** Das nördliche Querhaus: romanische Schauwand mit zwei Rosen, Zwerggalerie, Giebel und zwei Türmchen, davor die Portalhalle. */
function querhaus(b) {
  const { F, lod } = b;
  const { stein, hell, kante, tief, dunkel, kupfer } = M;
  const Z = 29;
  F.box(QX, 0, Z / 2, 2 * QB, 28.4, Z, stein, { skip: 'tb' });
  b.dach(() => {
    F.quad([QX + QB, 28.3, Z - 0.6], [QX + QB, 28.3, 4], [QX, 34, 4], [QX, 34, Z - 0.6], kupfer);
    F.quad([QX - QB, 28.3, 4], [QX - QB, 28.3, Z - 0.6], [QX, 34, Z - 0.6], [QX, 34, 4], kupfer);
  });
  b.at(QX, 0, Z, 0, () => {
    // Giebel mit steigendem Bogenfries und kleinem Rundfenster
    F.extrude([[-QB, 28.2], [QB, 28.2], [0, 34.7]], -0.9, 0.1, stein, { caps: 'fb' });
    F.extrude([[-5.9, 28.8], [5.9, 28.8], [0, 33.4]], 0.1, 0.14, hell, FLACH);
    if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) F.box(s * (0.5 + i * 0.72), 33.45 - i * 0.57, 0.18, 0.5, 0.62, 0.3, kante, { skip: 'k', bottom: true });
    F.extrude([[-QB - 0.1, 28.2], [0, 34.7], [QB + 0.1, 28.2], [QB + 0.1, 28.75], [0, 35.25], [-QB - 0.1, 28.75]], -0.9, 0.4, dunkel);
    b.at(0, 0, 0.12, 0, () => rosette(b, 0, 30.4, 1.05, 6));
    F.box(0, 35, -0.2, 0.6, 1.5, 0.6, dunkel, { skip: 'b' });
    // Zwerggalerie
    F.box(0, 27.7, 0.25, 2 * QB, 0.6, 0.7, kante, { skip: 'k', bottom: true });
    F.box(0, 24.6, 0.3, 2 * QB, 0.6, 0.8, kante, { skip: 'k', bottom: true });
    F.rect(0, 25.2, 0.05, 13.4, 2.5, tief);
    const n = lod ? 6 : 12;
    for (let i = 0; i <= n; i++) F.box((i / n - 0.5) * 13.4, 25.2, 0.2, 0.3, 2.5, 0.3, hell, { skip: 'ktb' });
    if (!lod) F.box(0, 27.15, 0.18, 13.4, 0.56, 0.24, kante, { skip: 'k', bottom: true });
    // Mittelpfeiler, zwei Rosen, darunter ein Gesims und zwei Bogenfenster
    F.box(0, 0, 0.3, 2.1, 24.7, 0.6, hell, { skip: 'kb' });
    F.box(0, 15.3, 0.35, 2 * QB, 0.5, 0.8, kante, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) {
      rosette(b, s * 3.75, 20, 1.95, 10);
      if (!lod) for (let i = 0; i < 7; i++) b.xf([s * 3.75, 20, 0.2], [0, 0, (i - 3) * 0.45], 1, () => F.box(0, 2.95, 0, 1.36, 0.3, 0.3, dunkel, { skip: 'k', bottom: true }));
      b.at(s * 7.5, 0, 0, 0, () => strebepfeiler(b, [[4.6, 0], [4.6, 13], [0.6, 24.6], [0, 24.6]], 1.6, stein));
      // Türmchen an den Ecken
      F.box(s * 7.6, 24.6, -0.8, 2.5, 8.2, 2.5, kante, { skip: 'b' });
      if (!lod) for (const x of [-0.45, 0.45]) F.rect(s * 7.6 + x, 30, 0.47, 0.5, 2.1, tief);
      F.box(s * 7.6, 32.8, -0.8, 2.9, 0.5, 2.9, kante, { bottom: true });
      F.frust(s * 7.6, 33.3, -0.8, 2.3, 2.3, 0.2, 0.2, 8.6, dunkel, { skip: 'b' });
      if (!lod) for (const y of [35.4, 37.6]) F.box(s * 7.6, y, -0.8, 2.3 * (41.9 - y) / 8.6 + 0.4, 0.35, 2.3 * (41.9 - y) / 8.6 + 0.4, dunkel, { bottom: true });
    }
  });
  // links das Querhaus von Osten
  b.at(QX - QB, 0, 19.5, -Math.PI / 2, () => {
    lanzette(b, 3.4, 9, 2.6, 12.4, 1);
    F.box(0, 27.7, 0.2, 18.8, 0.6, 0.6, kante, { skip: 'k', bottom: true });
    b.at(8.3, 0, 0, 0, () => strebepfeiler(b, [[2.6, 0], [2.6, 14], [0.5, 23], [0, 23]], 1.6, stein));
  });
  // die Portalhalle St. Laurentius: spätgotisch, mit Fenstern links und rechts und einem Baldachin in der Mitte
  const [h0, hz] = [12.4, 36.4];
  F.box(QX, 0, (Z + hz) / 2, 20.6, h0, hz - Z, stein, { skip: 'kb' });
  b.at(QX, 0, hz, 0, () => {
    masswerkbruestung(b, -10.3, 10.3, h0 - 0.2, 0.1, 1.6);
    for (const s of [-1, 1]) {
      masswerkfenster(b, s * 6.9, 3, 4.4, 7.8, 4);
      if (!lod) for (const x of [3.9, 9.9]) fiale(b, s * x, 8.6, 0.35, 0.7, 7.4);
      if (!lod) F.extrude([[s * 6.9 - 2.9, 9.2], [s * 6.9 + 2.9, 9.2], [s * 6.9, 13.8]], 0.05, 0.12, kante, { caps: 'f' });
    }
    F.box(0, 0, 0.5, 6.2, h0 - 0.4, 1, kante, { skip: 'kb' });
    b.at(0, 0, 1, 0, () => {
      F.extrude(arch(0, 4.4, 0, 9.4, lod ? 2 : 6, true), 0, 0.04, tief, FLACH);
      F.extrude([[-2.9, 8.4], [2.9, 8.4], [0, 14.6]], 0.04, 0.14, hell, { caps: 'f', holes: [[[-1.5, 8.9], [1.5, 8.9], [0, 12]]] });
      F.box(0, 14.2, 0.05, 0.4, 1.8, 0.4, dunkel, { skip: 'b' });
    });
  });
}

/** Der achteckige Vierungsturm mit Doppelarkaden, Zwerggalerie und grauem Zeltdach. */
function vierungsturm(b) {
  const { F, lod } = b;
  const { stein, hell, kante, tief, blei, dunkel } = M;
  const [ru, a0] = [9.75, ACHTEL];
  const flachR = ru * Math.cos(ACHTEL);
  F.box(QX, 0, 0, 2 * QB, 33, 16.4, stein, { skip: 'b' });
  b.at(QX, 0, 0, 0, () => {
    prism(F, ngon(8, ru, a0), 28, 47.6, stein, { top: false });
    for (const [y, h, vor] of [[33.4, 0.7, 0.45], [42.6, 0.6, 0.35], [47.3, 0.9, 0.75]]) prism(F, ngon(8, ru + vor, a0), y, y + h, kante, { bottom: true });
    b.dach(() => spire(F, ngon(8, ru + 0.2, a0), 48.15, 59.2, blei));
    F.box(0, 58.4, 0, 0.35, 3.4, 0.35, dunkel, { skip: 'b' });
    if (!lod) F.ball(0, 59.6, 0, 0.6, dunkel, { ws: 6, hs: 4 });
    for (const i of [-3, -2, -1, 0, 1, 2]) b.at(0, 0, 0, i * 2 * ACHTEL, () => b.at(0, 0, flachR, 0, () => {
      for (const s of [-1, 1]) {
        F.extrude(arch(s * 1.75, 2.9, 34.4, 7, lod ? 4 : 8), 0, 0.16, hell, { caps: 'f', sides: !lod });
        F.extrude(arch(s * 1.75, 2.1, 34.6, 6.3, lod ? 4 : 8), 0.16, 0.2, tief, FLACH);
      }
      if (lod) F.rect(0, 43.9, 0.05, 6.4, 2.2, mix(tief, stein, 0.45));
      else for (let k = 0; k < 7; k++) F.extrude(arch((k - 3) * 0.98, 0.62, 43.7, 2.5, 4), 0.03, 0.06, tief, FLACH);
      if (!lod) for (let k = 0; k < 6; k++) F.rect((k - 2.5) * 1.2, 30.2, 0.05, 0.75, 2.4, mix(tief, stein, 0.3));
      // steinerne Gauben am Fuß des Dachs
      F.extrude([[-0.9, 48], [0.9, 48], [0.9, 50.1], [0, 51.6], [-0.9, 50.1]], -2.4, -0.2, hell);
      F.rect(0, 48.7, -0.17, 0.75, 1.4, tief);
    }));
  });
}

/** Der Chor mit seinem Kupferdach und den zwei runden Treppentürmen. */
function chor(b) {
  const { F, lod } = b;
  const { stein, hell, kante, tief, kupfer, dunkel } = M;
  const [x0, x1] = [-54, QX - QB];
  F.box((x0 + x1) / 2, 0, 0, x1 - x0, 27, 19, stein, { skip: 'tb' });
  b.dach(() => {
    F.quad([x0, 27, 9.6], [x1, 27, 9.6], [x1, 32, 0], [x0 + 5, 32, 0], kupfer);
    F.quad([x1, 27, -9.6], [x0, 27, -9.6], [x0 + 5, 32, 0], [x1, 32, 0], kupfer);
    F.tri([x0, 27, -9.6], [x0, 27, 9.6], [x0 + 5, 32, 0], kupfer);
  });
  F.box((x0 + x1) / 2, 26.3, 0, x1 - x0 + 0.8, 0.75, 19.8, kante, { skip: 'r', bottom: true });
  b.at((x0 + x1) / 2 + 0.6, 0, 9.5, 0, () => { F.extrude(arch(0, 3.6, 13, 7, lod ? 4 : 8), 0, 0.16, hell, { caps: 'f' }); F.extrude(arch(0, 2.6, 13.2, 6.2, lod ? 4 : 8), 0.16, 0.2, tief, FLACH); });
  b.at(x0, 0, 0, -Math.PI / 2, () => masswerkfenster(b, 0, 11, 4.6, 12, 3));
  const seg = lod ? 6 : 12;
  for (const s of [-1, 1]) {
    F.cyl(x0 + 1.4, 0, s * 10.2, 2.4, 2.2, 36, stein, { seg, top: false });
    for (const y of [27, 32, 35.6]) F.cyl(x0 + 1.4, y, s * 10.2, 2.6, 2.6, 0.6, kante, { seg, bottom: true });
    b.dach(() => F.cyl(x0 + 1.4, 36, s * 10.2, 2.55, 0.1, 6.2, dunkel, { seg, bottom: true }));
    if (!lod) for (let i = 0; i < 6; i++) b.at(x0 + 1.4, 0, s * 10.2, (i * Math.PI) / 3 - 1.9, () => F.rect(0, 32.9, 2.29, 0.6, 2.2, tief));
  }
}
export const muensterStrassburg = quader(bauwerk(39.6, 21.6, 49, b => b.xf([-0.2, 0, -37.6 * SM], [0, 0, 0], SM, () => {
  westwerk(b);
  b.at(ACHTECK[0], 0, ACHTECK[1], 0, () => nordturm(b));
  langhaus(b);
  kapelle(b);
  querhaus(b);
  vierungsturm(b);
  chor(b);
})), M.stein, M.hell, M.kante);
