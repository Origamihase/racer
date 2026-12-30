// Bacharach-Neurath, was hinter dem Laufbrunnen steht: das alte Backhaus mit dem gemalten Sämann, links dahinter das Fachwerkhaus unter dem
// Schieferdach, rechts die Terrasse mit der Weinpresse.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz, das Backhaus steht mit der Front bei z = 0.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ } from './palette.js';
import { DACH } from '../../curve.js';
import { mix } from './citycore.js';
import { bauwerk, platzpflaster } from './ortsbild-bau.js';
import { schrift } from './ortsbild-bauwerke.js';
import { outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flach, leiste } from './ortsbild-landsberg.js';

const FARBE = {
  weiss: mix(FASSADE.weiss, FASSADE.frost, 0.25), sockel: mix(FASSADE.nebel, FASSADE.beton, 0.3), blau: mix(LACK.taube, FASSADE.nebel, 0.42), latte: mix(LACK.taube, FASSADE.anthrazit, 0.45),
  ziegel: mix(HOLZ.teer, DECKE.pech, 0.3), first: mix(DECKE.zinn, DECKE.braun, 0.35), zink: mix(FASSADE.zink, FASSADE.blech, 0.4), rinne: mix(DECKE.anthrazit, FASSADE.schiefer, 0.4),
  tuer: mix(HOLZ.dunkel, HOLZ.ochsenblut, 0.3), fuellung: mix(HOLZ.dunkel, HOLZ.schwarz, 0.6), schrift: mix(HOLZ.schwarz, HOLZ.ochsenblut, 0.3), vers: mix(HOLZ.grau, FASSADE.anthrazit, 0.5),
  hut: mix(HOLZ.laerche, HOLZ.dunkel, 0.4), haut: mix(HOLZ.hell, FASSADE.sandstein, 0.4), hemd: mix(HOLZ.hell, FASSADE.creme, 0.45), ocker: mix(HOLZ.honig, LACK.ocker, 0.35),
  ofen: BACKSTEINE.backstein[2], haube: mix(DECKE.anthrazit, P.ink, 0.45), mast: mix(FASSADE.zink, FASSADE.stahl, 0.35), eisen: DUNKEL,
  kasten: mix(LACK.sonne, LACK.ocker, 0.3), kiste: mix(LACK.taube, FASSADE.zink, 0.5), mauer: mix(FASSADE.creme, PUTZ.land[1], 0.45), beton: mix(FASSADE.kiesel, FASSADE.nebel, 0.4),
  pfosten: mix(HOLZ.ochsenblut, LACK.weinrot, 0.25), seil: mix(HOLZ.grau, FASSADE.kalk, 0.3), daube: mix(HOLZ.braun, HOLZ.honig, 0.35), fuge: mix(HOLZ.dunkel, P.ink, 0.4), reif: mix(LACK.tanne, P.ink, 0.35), schale: mix(FASSADE.zink, LACK.salbei, 0.25),
  schirm: mix(DECKE.pech, HOLZ.schwarz, 0.45), rippe: mix(HOLZ.grau, HOLZ.hell, 0.3),
  balken: mix(HOLZ.schwarz, HOLZ.ochsenblut, 0.22), pfoste: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.3), gefach: mix(FASSADE.creme, PUTZ.hell[0], 0.4), linie: mix(LACK.ocker, FASSADE.creme, 0.35), quader: mix(FASSADE.creme, FASSADE.sand, 0.35),
  laden: mix(LACK.oliv, LACK.graphit, 0.35), rahmen: FASSADE.weiss, glas: mix(LACK.graphit, P.ink, 0.5), gewaende: mix(LACK.weinrot, HOLZ.ochsenblut, 0.4), rollo: mix(FASSADE.nebel, FASSADE.travertin, 0.4), schiefer: mix(DECKE.schiefer, DECKE.zinn, 0.35),
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const STAB = { seg: 4, caps: true };

/** Satteldach mit dem First längs zum Platz: von x0 bis x1, die Wände bei z = 0 und z = -t. aus: so weit steht es vorn über. */
function satteldach(b, x0, x1, t, traufe, first, aus, dicke, farbe, belag) {
  const k = (first - traufe) / (t / 2);
  const unten = traufe - aus * k;
  // Umriss von der Seite: außen über den First, innen darunter zurück
  const p = [[-aus, unten], [t / 2, first], [t + aus, unten], [t + aus, unten - dicke], [t / 2, first - dicke], [-aus, unten - dicke]];
  b.at(0, 0, 0, Math.PI / 2, () => b.dach(() => b.F.extrude(outward(p), x0, x1, farbe, { caps: 'fb', bottom: true }), belag));
}
/** Hauskörper unter einem Satteldach, die Giebel links und rechts. */
function koerper(b, x0, x1, t, z, traufe, first, farbe) {
  const p = [[-z, 0], [t, 0], [t, traufe], [t / 2, first], [-z, traufe + ((first - traufe) / (t / 2)) * -z]];
  b.at(0, 0, 0, Math.PI / 2, () => b.F.extrude(outward(p), x0, x1, farbe, { caps: 'fb' }));
}

// ---- Das Backhaus ----------------------------------------------------------------------------------------------------------------
const L = 8.8; // Länge der Front
const T = 5.8; // Tiefe
const [TRAUFE, FIRST] = [3, 6.35];
const TUER = 2.6;
/** Flacher Bogen über der Tür: Mitte x, Breite w, bis zur Höhe h. */
const bogen = (x, w, y, h, n = 6) => [[x - w / 2, y], [x + w / 2, y], ...Array.from({ length: n + 1 }, (_, i) => { const t = 1 - (2 * i) / n; return [x + (t * w) / 2, y + h - 0.2 + (1 - t * t) * 0.2]; })];
/** Der Sämann mit Hut, der rechts die Saat aus dem Tuch nimmt und sie nach links auswirft, so wie er an der Wand steht. */
function saemann(b) {
  const { hut, haut, hemd, ocker, tuer } = FARBE;
  const m = (pts, farbe, z) => flach(b, pts, 4.05, 0.74, z, farbe);
  if (b.lod) { m([[-0.12, 0], [0.1, 0], [0.18, 0.9], [0.05, 1.44], [-0.1, 1.4], [-0.18, 0.86]], ocker, 0.014); return; }
  m([[-0.3, -0.02], [0.02, -0.08], [0.36, 0], [0.3, 0.12], [-0.02, 0.18], [-0.24, 0.12]], ocker, 0.014);
  m([[-0.14, 0.02], [-0.02, 0.02], [0.02, 0.46], [0.06, 0.8], [-0.12, 0.8], [-0.12, 0.46]], hemd, 0.02);
  m([[0.02, 0.06], [0.13, 0.06], [0.13, 0.44], [0.17, 0.8], [0, 0.8], [0, 0.5]], ocker, 0.024);
  m([[-0.13, 0.78], [0.17, 0.78], [0.22, 1.04], [0.12, 1.2], [-0.08, 1.2], [-0.18, 1.08]], hemd, 0.03);
  m([[0.02, 0.76], [0.19, 0.76], [0.23, 1.04], [0.13, 1.19], [0.06, 1.1]], ocker, 0.036);
  m([[-0.12, 1.12], [-0.06, 1.02], [-0.22, 0.86], [-0.34, 0.76], [-0.38, 0.8], [-0.24, 0.96]], haut, 0.042);
  m([[0.16, 1.1], [0.23, 1.04], [0.34, 0.92], [0.18, 0.78], [0.14, 0.84], [0.24, 0.94]], haut, 0.042);
  m([[-0.03, 1.18], [0.07, 1.18], [0.08, 1.33], [-0.05, 1.33]], haut, 0.042);
  m([[-0.12, 1.32], [0.14, 1.32], [0.08, 1.36], [0.06, 1.46], [-0.02, 1.47], [-0.05, 1.36]], hut, 0.048);
  for (const [x, y] of [[-0.42, 0.66], [-0.36, 0.52], [-0.46, 0.42], [-0.38, 0.3], [-0.3, 0.4]]) m([[x, y], [x + 0.03, y], [x + 0.015, y + 0.05]], tuer, 0.016);
}
/** Die Wand zum Brunnen: Tür in ihrer Nische, Schrift, Sämann und Spruch, davor Briefkasten und Kiste. */
function backwand(b) {
  const { F, G, lod } = b;
  const { weiss, sockel, tuer, fuellung, schrift: dunkel, vers, kasten, kiste, eisen, mast, rahmen } = FARBE;
  const n = lod ? 3 : 6;
  F.extrude([[0, 0], [L, 0], [L, TRAUFE - 0.05], [0, TRAUFE - 0.05]], -0.3, 0, weiss, { holes: [bogen(TUER + 0.08, 0.98, 0.14, 1.98, n)], caps: 'f' });
  F.rect(1.04, 0, 0.012, 2.04, 0.62, sockel);
  F.rect(TUER + 0.08, 0.14, -0.29, 0.98, 1.98, tuer);
  F.box(TUER + 0.06, 0, 0.16, 1.3, 0.19, 0.34, sockel, { skip: 'kb' });
  if (!lod) {
    // die Türfüllungen: oben eine Raute, unten die liegenden Bretter
    flach(b, [[0, 0.42], [0.3, 0], [0, -0.42], [-0.3, 0]], TUER + 0.08, 1.4, -0.27, fuellung);
    flach(b, [[0, 0.22], [0.16, 0], [0, -0.22], [-0.16, 0]], TUER + 0.08, 1.4, -0.255, tuer);
    for (const y of [0.22, 0.42, 0.62]) F.rect(TUER + 0.08, y, -0.275, 0.72, 0.13, fuellung);
    F.rect(TUER + 0.08, 0.86, -0.275, 0.9, 0.05, fuellung);
    G.box(TUER + 0.42, 1.06, -0.24, 0.05, 0.05, 0.08, rahmen, { skip: 'k' });
  }
  const zeile = (x, y, h) => (u, v) => [x + u * h, y + v * h, 0.014];
  if (lod) F.rect(2.72, 2.2, 0.012, 1.1, 0.24, dunkel);
  else schrift(F, 'Backes', zeile(2.72, 2.18, 0.4), dunkel, 0.2);
  saemann(b);
  // vom Spruch stehen nur die Zeilen da
  if (lod) F.rect(5.12, 1, 0.012, 0.95, 0.62, mix(weiss, vers, 0.45));
  else for (const [i, woerter] of [[0.18, 0.14, 0.17, 0.3], [0.17, 0.14, 0.3, 0.14, 0.21], [0.12, 0.32, 0.34, 0.12], [0.24, 0.14, 0.28, 0.2]].entries()) {
    let x = 4.6;
    for (const w of woerter) { F.rect(x + w / 2, 1.5 - i * 0.19, 0.012, w, 0.055, vers); F.rect(x + 0.02, 1.5 - i * 0.19, 0.016, 0.03, 0.11, vers); x += w + 0.05; }
  }
  // der gelbe Briefkasten auf seinem Fuß und die graue Kiste
  F.box(6, 0, 0.3, 0.09, 0.96, 0.09, mast, { skip: 'tb' });
  F.box(6, 0.94, 0.32, 0.56, 0.46, 0.4, kasten, { bottom: true });
  b.dach(() => F.box(6, 1.4, 0.32, 0.6, 0.05, 0.44, mix(kasten, FASSADE.weiss, 0.2), { bottom: true }));
  F.rect(6, 1.28, 0.532, 0.36, 0.045, eisen);
  F.rect(5.95, 1.04, 0.532, 0.2, 0.18, rahmen);
  F.box(6.55, 0, 0.72, 0.6, 0.46, 0.44, kiste, { skip: 'b' });
  F.box(6.55, 0.46, 0.72, 0.66, 0.07, 0.5, mix(kiste, eisen, 0.35), { bottom: true });
  if (!lod) F.rect(6.55, 0.36, 0.953, 0.1, 0.1, eisen);
}
/** Links am Backhaus: unten blaugrauer Putz mit einer schmalen Öffnung, darüber senkrechte Bretter, ganz oben eine dunkle Luke. */
function brettergiebel(b) {
  const { F, lod } = b;
  const { blau, latte, eisen, weiss } = FARBE;
  const m = T / 2;
  const k = (FIRST - TRAUFE) / m;
  const breit = y => m - Math.max(0, y - TRAUFE) / k - 0.16; // halbe Breite des Giebels in dieser Höhe
  b.at(0, 0, -m, -Math.PI / 2, () => {
    F.rect(0, 0, 0.012, T - 0.04, 2.6, blau);
    F.rect(m - 1.5, 0.35, 0.026, 0.62, 1.8, eisen);
    F.extrude(outward([[-breit(2.7), 2.7], [breit(2.7), 2.7], [breit(4.3), 4.3], [-breit(4.3), 4.3]]), 0, 0.03, mix(blau, FASSADE.nebel, 0.25), FLACH);
    leiste(b, 0, 2.56, T - 0.06, 0.16, 0.06, latte);
    leiste(b, 0, 4.26, 2 * breit(4.26), 0.14, 0.07, latte);
    if (!lod) for (let i = -5; i <= 5; i++) { const x = i * 0.46; const h = Math.min(4.26, TRAUFE + (m - 0.2 - Math.abs(x)) * k); if (h > 2.9) F.box(x, 2.72, 0.04, 0.06, h - 2.74, 0.06, latte, { skip: 'kb' }); }
    F.extrude(outward([[-breit(4.42), 4.42], [breit(4.42), 4.42], [0, FIRST - 0.24]]), 0, 0.03, weiss, FLACH);
    F.extrude(outward([[-breit(4.42) * 0.1, 4.44], [breit(4.42) * 0.86, 4.44], [0, FIRST - 0.42]]), 0.03, 0.045, eisen, FLACH);
  });
}
/** Der Schornstein aus Backstein unter seiner gebogenen Haube, daneben der Mast. */
function schornstein(b) {
  const { F, lod } = b;
  const { ofen, haube, mast, eisen, sockel } = FARBE;
  b.at(5.4, 0, -T / 2, 0, () => {
    b.mauerwerk([ofen], () => F.box(0, FIRST - 0.7, 0, 1.02, 1.42, 0.72, ofen, { skip: 'tb' }));
    b.dach(() => F.box(0, FIRST + 0.7, 0, 1.08, 0.08, 0.78, sockel, { bottom: true }));
    for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) if (!lod || z > 0) F.box(s * 0.4, FIRST + 0.76, z, 0.05, 0.28, 0.05, eisen, { skip: 'tb' });
    const n = lod ? 3 : 7;
    const rund = (q, y) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * q, FIRST + y + Math.sin(a) * q * 0.44]; });
    b.dach(() => F.extrude(outward([...rund(0.62, 1), ...rund(0.57, 0.98).reverse()]), -0.46, 0.46, haube, { caps: 'fb', bottom: true }));
  });
  F.box(6.95, FIRST - 0.4, -T / 2 - 0.2, 0.1, 3.2, 0.1, mast, { skip: 'b' });
}
/** Rechts am Giebel: der eiserne Stab mit seinen Schnörkeln und der Fahne, darunter der Balken. */
function giebelschmuck(b) {
  const { F, lod } = b;
  const { eisen, balken, zink } = FARBE;
  b.at(L, 0, -T / 2, Math.PI / 2, () => {
    F.box(0.5, 4.02, 0.34, 0.06, 3.5, 0.06, eisen, { bottom: true });
    F.box(0.5, 4, 0.2, 0.22, 0.12, 0.4, balken, VORN);
    F.box(0.72, 3.02, 0.03, 0.12, 0.66, 0.1, balken, VORN);
    F.box(0.72, 3.26, 0.34, 0.2, 0.24, 0.68, balken, VORN);
    // die Fahne oben, sie zeigt nach rechts
    F.extrude(outward([[0.5, 7.36], [0.94, 7.3], [0.84, 7.42], [0.94, 7.54], [0.5, 7.5]]), 0.33, 0.35, eisen, { caps: 'fb' });
    if (lod) return;
    const ring = (y, r) => { for (let i = 0; i < 6; i++) { const [p, q] = [i, i + 1].map(j => (j / 6) * Math.PI * 2); for (const s of [-1, 1]) F.rod([0.5 + s * (0.09 + Math.cos(p) * r), y + Math.sin(p) * r, 0.34], [0.5 + s * (0.09 + Math.cos(q) * r), y + Math.sin(q) * r, 0.34], 0.018, eisen, { seg: 3 }); } };
    ring(6.62, 0.09); ring(7.06, 0.07);
    for (const s of [-1, 1]) F.rod([0.5 + s * 0.02, 6.7, 0.34], [0.5 + s * 0.12, 6.86, 0.34], 0.018, eisen, STAB);
    for (const s of [-1, 1]) F.rod([0.5 + s * 0.12, 6.86, 0.34], [0.5 + s * 0.02, 7, 0.34], 0.018, eisen, STAB);
    F.box(0.5, 5.5, 0.2, 0.1, 0.08, 0.36, zink, VORN);
  });
}
function backhaus(b) {
  const { F, lod } = b;
  const { weiss, ziegel, zink, rinne, first } = FARBE;
  koerper(b, 0.004, L - 0.004, T, -0.3, TRAUFE, FIRST - 0.06, weiss);
  F.box(0, 0, -0.15, 0.01, TRAUFE - 0.05, 0.3, weiss, { skip: 'fktb' });
  backwand(b);
  brettergiebel(b);
  satteldach(b, -0.2, L + 0.16, T, TRAUFE + 0.12, FIRST + 0.12, 0.22, 0.14, ziegel, DACH);
  // Bleche an den Giebelkanten, die Reihe der Firstziegel, Dachrinne und Rohre
  for (const [x0, x1] of [[-0.26, -0.18], [L + 0.14, L + 0.22]]) satteldach(b, x0, x1, T, TRAUFE + 0.15, FIRST + 0.15, 0.24, 0.24, zink);
  b.dach(() => F.box(L / 2, FIRST + 0.05, -T / 2, L + 0.32, 0.14, 0.24, first));
  if (!lod) b.dach(() => { for (let i = 0; i < 22; i++) F.box(0.1 + i * 0.4, FIRST + 0.1, -T / 2, 0.08, 0.13, 0.28, first, { skip: 'b' }); });
  b.dach(() => F.box(L / 2, TRAUFE - 0.3, 0.3, L + 0.4, 0.1, 0.13, rinne, { bottom: true }));
  F.box(7.45, 0, 0.05, 0.08, TRAUFE - 0.28, 0.1, weiss, { skip: 'ktb' });
  F.rod([-0.1, TRAUFE - 0.3, 0.26], [-0.12, TRAUFE - 0.52, -0.2], 0.055, zink, { seg: lod ? 3 : 5 });
  F.rod([-0.12, TRAUFE - 0.5, -0.18], [-0.12, 0.02, -0.18], 0.055, zink, { seg: lod ? 3 : 5 });
  schornstein(b);
  giebelschmuck(b);
}

// ---- Die Terrasse mit der Weinpresse -----------------------------------------------------------------------------------------------
const HOCH = 1.12; // so hoch liegt sie über der Straße
const RAND = [7.6, 13.7, 1.9]; // von links nach rechts, so weit vor
/** Runder Körper aus Dauben: innen dunkel, davor die Hölzer mit ihren Fugen, drei grüne Reifen. */
function presse(b) {
  const { F, lod } = b;
  const { daube, fuge, reif, schale, eisen, schirm, rippe } = FARBE;
  const seg = lod ? 8 : 16;
  for (const a of [0.5, 2.1, 3.7, 5.3]) {
    const [x, z] = [Math.sin(a), Math.cos(a)];
    F.rod([x * 0.52, HOCH + 0.1, z * 0.52], [x * 0.42, HOCH + 0.56, z * 0.42], 0.06, eisen, { seg: lod ? 3 : 5 });
    if (!lod) F.box(x * 0.53, HOCH + 0.1, z * 0.53, 0.2, 0.07, 0.2, eisen);
  }
  F.lathe(0, HOCH + 0.52, 0, [[0.56, 0], [0.64, 0.05], [0.68, 0.14]], reif, { seg, bottom: true });
  F.lathe(0, HOCH + 0.655, 0, [[0.69, 0], [0.69, 0.035]], schale, { seg, bottom: true });
  F.lathe(0, HOCH + 0.68, 0, [[0.49, 0], [0.49, 0.74]], lod ? daube : fuge, { seg });
  if (!lod) for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; b.at(Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5, a, () => F.box(0, HOCH + 0.68, 0, 0.13, 0.78, 0.05, daube, { skip: 'kb' })); }
  for (const y of [0.74, 1.02, 1.3]) F.lathe(0, HOCH + y, 0, [[0.545, 0], [0.545, 0.08]], reif, { seg, bottom: true });
  // die Druckhölzer, die Spindel und das Querstück
  F.box(0, HOCH + 1.42, 0, 0.72, 0.16, 0.72, eisen);
  F.box(0, HOCH + 1.58, 0, 0.62, 0.14, 0.4, eisen);
  F.box(0, HOCH + 1.72, 0, 0.5, 0.1, 0.5, eisen, { bottom: true });
  F.lathe(0, HOCH + 1.82, 0, [[0.3, 0], [0.32, 0.08], [0.12, 0.14], [0.08, 0.5]], eisen, { seg: lod ? 5 : 8 });
  if (!lod) for (const s of [-1, 1]) F.box(s * 0.38, HOCH + 1.8, 0, 0.14, 0.2, 0.18, eisen, { bottom: true });
  // das kleine Dach
  b.dach(() => F.lathe(0, HOCH + 2.22, 0, [[0.98, 0], [0.98, 0.05], [0.04, 0.4]], schirm, { seg: 8, facet: true, bottom: true }));
  if (!lod) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.dach(() => F.rod([Math.sin(a) * 0.98, HOCH + 2.275, Math.cos(a) * 0.98], [Math.sin(a) * 0.05, HOCH + 2.63, Math.cos(a) * 0.05], 0.025, rippe, STAB)); }
}
function terrasse(b) {
  const { F, lod } = b;
  const { mauer, beton, rinne, pfosten, seil, sockel } = FARBE;
  const [x0, x1, z] = RAND;
  const [m, l, t] = [(x0 + x1) / 2, x1 - x0, z + T];
  F.box(m, 0, z - t / 2, l, HOCH - 0.1, t, mauer, { skip: 'bt' });
  F.box(m, HOCH - 0.14, z - t / 2 + 0.03, l + 0.1, 0.1, t + 0.06, rinne, { skip: 't', bottom: true });
  F.box(m, HOCH - 0.06, z - t / 2 + 0.05, l + 0.16, 0.17, t + 0.1, beton, { bottom: true });
  const stellen = [[x0 + 0.16, z - 0.2], [x0 + 0.24, 0.42], [x0 + 2.55, z - 0.2], [x1 - 0.2, z - 0.2]];
  for (const [x, zz] of stellen) F.box(x, HOCH + 0.1, zz, 0.14, 0.72, 0.14, pfosten, { skip: 'b' });
  // das Seil hängt zwischen den Pfosten durch
  for (const [i, j] of [[1, 0], [0, 2], [2, 3]]) {
    const [p, q] = [stellen[i], stellen[j]];
    const n = lod ? 2 : 6;
    const punkt = k => { const u = k / n; return [p[0] + (q[0] - p[0]) * u, HOCH + 0.68 - 4 * u * (1 - u) * 0.3, p[1] + (q[1] - p[1]) * u]; };
    for (let k = 0; k < n; k++) F.rod(punkt(k), punkt(k + 1), 0.026, seil, { seg: 3 });
  }
  F.box(L + 0.3, HOCH + 0.1, -0.5, 0.26, 0.26, 0.26, sockel, { skip: 'b' });
  b.at(L + 1.85, 0, -0.1, 0, () => presse(b));
}

// ---- Das Fachwerkhaus ------------------------------------------------------------------------------------------------------------
const FW = 7.6; // Breite
const FT = 7.6; // Tiefe
const [EG, FTRAUFE, FFIRST] = [2.5, 5.02, 8.9];
const FENSTER = [[1.44, 'lr'], [3.34, ''], [5.16, 'lr'], [6.73, 'l']]; // Mitte und auf welcher Seite ein Laden hängt
/** Helles Feld zwischen den Balken mit der gelben Linie darin. */
function gefach(b, x0, x1, y0, y1) {
  const { F, lod } = b;
  F.rect((x0 + x1) / 2, y0, 0.014, x1 - x0, y1 - y0, FARBE.gefach);
  const e = 0.05;
  if (lod || x1 - x0 < 0.2) return;
  for (const y of [y0 + e, y1 - e - 0.02]) F.rect((x0 + x1) / 2, y, 0.02, x1 - x0 - 2 * e, 0.02, FARBE.linie);
  for (const x of [x0 + e, x1 - e]) F.rect(x, y0 + e, 0.02, 0.02, y1 - y0 - 2 * e, FARBE.linie);
}
function scheibe(b, x, y, w, h, z, wo) {
  const { F, G } = b;
  F.box(x, y, z, w, h, 0.06, FARBE.rahmen, VORN);
  G.rect(x, y + 0.08, z + 0.042, w - 0.16, h - 0.16, FARBE.glas, { licht: b.brennt(wo, y) });
}
function obergeschoss(b) {
  const { F, lod } = b;
  const { pfoste, laden, balken } = FARBE;
  let links = 0.14;
  for (const [i, [x, seiten]] of FENSTER.entries()) {
    // Fensterpfosten, Riegel und Brüstung
    F.box(x, 3.36, 0.02, 0.94, 1.56, 0.06, pfoste, VORN);
    scheibe(b, x, 3.48, 0.7, 1.26, 0.05, 10 + i);
    for (const [s, c] of [[-1, 'l'], [1, 'r']]) if (seiten.includes(c)) {
      F.box(x + s * 0.62, 3.44, 0.06, 0.42, 1.34, 0.06, laden, VORN);
      if (!lod) for (const y of [3.52, 4.14]) { F.rect(x + s * 0.62, y, 0.094, 0.32, 0.54, mix(laden, HOLZ.schwarz, 0.4)); for (let k = 0; k < 4; k++) F.rect(x + s * 0.62, y + 0.06 + k * 0.12, 0.1, 0.3, 0.05, laden); }
    }
    // zwischen den Fenstern oben ein hohes, darunter niedrige Felder
    if (x - 0.47 - links > 0.1) { gefach(b, links, x - 0.47, 3.52, 4.86); gefach(b, links, x - 0.47, 2.98, 3.4); }
    gefach(b, x - 0.39, x + 0.39, 2.98, 3.32);
    links = x + 0.47;
  }
  if (FW - 0.14 - links > 0.1) { gefach(b, links, FW - 0.14, 3.52, 4.86); gefach(b, links, FW - 0.14, 2.98, 3.4); }
  // die Strebe neben dem zweiten Fenster und die kurzen Hölzer zwischen den Schwellen
  for (const [p, q] of [[3.98, 4.34], [2.62, 2.28]]) flach(b, [[p, 4.86], [p + 0.15, 4.86], [q + 0.15, 2.96], [q, 2.96]], 0, 0, 0.034, balken);
  const n = lod ? 5 : 12;
  for (let i = 0; i < n; i++) F.rect(0.1 + ((i + 0.5) / n) * (FW - 0.2), 2.64, 0.014, (FW - 0.2) / n - 0.16, 0.14, FARBE.gefach);
}
function erdgeschoss(b) {
  const { F, lod } = b;
  const { quader, gewaende, tuer, fuellung, rollo, sockel, linie } = FARBE;
  F.rect(FW / 2, 0, 0.012, FW, EG, quader);
  if (!lod) {
    // Fugen zwischen den Steinen
    for (const y of [0.36, 0.78, 1.2, 1.62, 2.04, 2.3]) F.rect(FW / 2, y, 0.018, FW - 0.02, 0.018, linie);
  }
  const rund = (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1 - 0.12], [x + w * 0.25, y1 - 0.03], [x, y1], [x - w * 0.25, y1 - 0.03], [x - w / 2, y1 - 0.12]];
  // Gewände aus rotem Sandstein um Tür und Fenster
  F.extrude(rund(3.3, 1.3, 0, 2.26), 0, 0.08, gewaende, { caps: 'f' });
  F.extrude(rund(3.3, 0.92, 0.16, 2.06), 0.08, 0.092, tuer, FLACH);
  F.box(3.3, 0, 0.2, 1.5, 0.16, 0.42, sockel, { skip: 'kb' });
  if (!lod) for (const y of [0.3, 0.86, 1.42]) for (const s of [-1, 1]) F.rect(3.3 + s * 0.22, y, 0.1, 0.32, 0.46, fuellung);
  for (const [i, x] of [1.5, 5.26, 6.86].entries()) {
    F.extrude(rund(x, 0.96, 0.72, 2.22), 0, 0.08, gewaende, { caps: 'f', bottom: true });
    scheibe(b, x, 0.92, 0.64, 1.08, 0.07, 20 + i);
    F.rect(x, 1.6, 0.118, 0.56, 0.32, rollo);
  }
}
function fachwerkhaus(b) {
  const { F } = b;
  const { balken, gefach: putz, schiefer, rinne, ofen, sockel } = FARBE;
  koerper(b, 0, FW, FT, 0, FTRAUFE, FFIRST - 0.1, putz);
  F.rect(FW / 2, EG, 0.006, FW, FTRAUFE - EG, balken);
  erdgeschoss(b);
  obergeschoss(b);
  leiste(b, FW / 2, EG, FW + 0.04, 0.1, 0.05, balken);
  leiste(b, FW / 2, 2.82, FW + 0.04, 0.13, 0.05, balken);
  leiste(b, FW / 2, 4.88, FW + 0.02, 0.14, 0.04, balken);
  satteldach(b, -0.22, FW + 0.22, FT, FTRAUFE + 0.12, FFIRST, 0.24, 0.16, schiefer, DACH);
  b.dach(() => F.box(FW / 2, FTRAUFE - 0.2, 0.32, FW + 0.46, 0.1, 0.13, rinne, { bottom: true }));
  b.mauerwerk([ofen], () => F.box(5.9, FFIRST - 0.5, -FT / 2 - 0.1, 0.5, 0.95, 0.5, ofen, { skip: 'tb' }));
  b.dach(() => F.box(5.9, FFIRST + 0.45, -FT / 2 - 0.1, 0.56, 0.07, 0.56, sockel, { bottom: true }));
  F.box(4.02, 0, 0.12, 0.08, FTRAUFE - 0.16, 0.08, FARBE.zink, { skip: 'tb' });
}

const S = 1.45;
export const backesNeurath = bauwerk(35.4, 12.2, 13.6, b => {
  platzpflaster(b.F, -17.6, 17.6, 2.7, -13.2);
  b.xf([0, 0, -0.16], [0, 0, 0], S, () => {
    b.at(-11.85, 0, -1.3, 0, () => fachwerkhaus(b));
    b.at(-2.1, 0, 0, 0, () => { backhaus(b); terrasse(b); });
  });
});
