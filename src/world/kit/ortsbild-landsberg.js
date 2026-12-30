// Landsberg am Lech, der Hauptplatz, wie man ihn hinter dem Marienbrunnen sieht: das Historische Rathaus mit seiner Stuckfassade,
// links das schmale blaugraue und das braune Haus, rechts das rosa Haus.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { fenster, gaube, haus } from './ortsbild-goerlitz.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const S = 1.08;
const FARBE = {
  weiss: FASSADE.weiss, putz: mix(FASSADE.weiss, FASSADE.kalk, 0.22), rot: mix(LACK.lachs, PUTZ.irisch[5], 0.22), stuck: mix(FASSADE.zink, FASSADE.blech, 0.75), gelb: mix(PUTZ.land[1], FASSADE.creme, 0.3), tuerkis: mix(LACK.tuerkis, FASSADE.weiss, 0.42), ocker: mix(LACK.ocker, PUTZ.land[1], 0.45),
  haut: mix(LACK.lachs, PUTZ.ocker[5], 0.45), rosig: mix(LACK.lachs, PUTZ.irisch[5], 0.5), gold: P.gold, tafel: mix(LACK.weinrot, P.ink, 0.45), holz: mix(HOLZ.eiche, LACK.oliv, 0.35), glas: mix(P.glassDark, P.ink, 0.5), scheibe: mix(P.glassDark, FASSADE.anthrazit, 0.25), tief: mix(DUNKEL, STEIN.bruch, 0.12),
  kupfer: mix(mix(P.patina, LACK.tanne, 0.5), P.ink, 0.2), blech: mix(DECKE.zinn, P.ink, 0.25), obelisk: mix(DECKE.zinn, STEIN.bruch, 0.3), eisen: mix(P.darkMetal, P.ink, 0.4), kamin: mix(FASSADE.stahl, HOLZ.schwarz, 0.5), stein: mix(STEIN.granit, STEIN.kalk, 0.3),
  braun: mix(FASSADE.lehm, FASSADE.rosenstein, 0.55), blau: mix(mix(FASSADE.alu, PUTZ.baltisch[2], 0.4), LACK.kornblume, 0.14), rosa: mix(PUTZ.irisch[5], LACK.lachs, 0.16), gewaende: mix(FASSADE.muschel, STEIN.bruch, 0.55), fluegel: mix(FASSADE.weiss, FASSADE.nebel, 0.5), biber: mix(DECKE.braun, DECKE.schindel, 0.3), ziegel: mix(DECKE.hellrot, DECKE.rot, 0.35), giebel: mix(DECKE.dunkelrot, P.ink, 0.25),
};
const FLACH = { caps: 'f', sides: false };

/** Waagerechte Leiste vor der Wand, Unterkante bei y. */
export const leiste = (b, x, y, w, h, vor, farbe) => b.F.box(x, y, vor / 2 - 0.005, w, h, vor + 0.01, farbe, { skip: 'k', bottom: true });
/** Aufgemaltes oder flaches Stück Stuck: die Punkte pts um (x, y), seine Fläche liegt bei z. */
export const flach = (b, pts, x, y, z, farbe) => b.F.extrude(outward(pts.map(([p, q]) => [x + p, y + q])), z - 0.012, z, farbe, FLACH);
/** Dasselbe erhaben: es steht von der Wand bis z vor. */
const erhaben = (b, pts, x, y, z, farbe) => b.F.extrude(outward(pts.map(([p, q]) => [x + p, y + q])), 0, z, farbe, { caps: 'f', bottom: true });
/** Punkte rechts der Mitte an der Achse x = 0 spiegeln und zu einem Umriss schließen. */
export const beidseits = pts => [...pts, ...pts.map(([x, y]) => [-x, y]).reverse()];
export const oval = (rx, ry, n) => circle(1, n).map(([p, q]) => [p * rx, q * ry]);
/**
 * Rankenwerk aus Stuck in einem Feld: ein Stiel mit Blattpaaren, w breit und h hoch, unten bei y. Von weitem nur ein Umriss.
 * o: { z: so weit vor der Wand, paare, farbe }
 */
function ranke(b, x, y, w, h, o) {
  const { z, paare, farbe } = o;
  if (b.lod) return flach(b, beidseits([[w * 0.1, 0], [w * 0.42, h * 0.3], [w * 0.3, h * 0.75], [w * 0.08, h]]), x, y, z, farbe);
  flach(b, beidseits([[0.03, 0], [0.03, h]]), x, y, z, farbe);
  for (let i = 0; i < paare; i++) {
    const v = (h * (i + 0.15)) / paare;
    const g = w * (0.5 - 0.22 * ((i + (paare % 2)) % 2)); // breite und schmale Paare wechseln
    const t = (h / paare) * 0.9;
    const auf = q => (i % 2 ? q : t * 0.8 - q); // jedes zweite Paar rollt sich nach unten ein
    for (const s of [-1, 1]) {
      flach(b, [[0, 0], [s * g * 0.55, t * 0.04], [s * g * 0.95, t * 0.3], [s * g * 0.98, t * 0.62], [s * g * 0.7, t * 0.5], [s * g * 0.4, t * 0.42], [0, t * 0.4]].map(([p, q]) => [p, auf(q)]), x, y + v, z, farbe);
      flach(b, circle(w * 0.1, 7), x + s * g * 0.74, y + v + auf(t * 0.64), z + 0.016, farbe);
    }
    flach(b, raute(w * 0.24, t * 0.5), x, y + v + t * 0.62, z + 0.016, farbe);
  }
}
export const raute = (w, h) => [[w / 2, 0], [0, h / 2], [-w / 2, 0], [0, -h / 2]];

// ---- Das Historische Rathaus -------------------------------------------------------------------------------------------------------
const R = 6.5; // halbe Breite
const TIEF = 14;
const ACHSEN = [-4.74, -2.36, 0, 2.36, 4.74]; // die Fenster
const PILASTER = [-5.93, -3.55, -1.18, 1.18, 3.55, 5.93]; // dazwischen Pilaster, darunter die Putten
const TRAUFE = 18.02;

/** Hohes Fenster mit dunklen Bleiglasscheiben und braunen Rahmen in einem weißen Rand. kreuz: Höhe des Querholzes als Anteil. */
function bleifenster(b, x, y, h, kreuz) {
  const { F, G, lod } = b;
  const { weiss, holz, glas } = FARBE;
  const w = 1.37;
  F.box(x, y - 0.12, 0.02, w + 0.28, h + 0.26, 0.06, weiss, { skip: 'k', bottom: true });
  F.rect(x, y, 0.068, w, h, holz);
  const licht = b.brennt(x, y);
  const teile = lod ? [[0.07, h - 0.14]] : [[0.07, h * kreuz - 0.1], [h * kreuz + 0.05, h * (1 - kreuz) - 0.12]];
  for (const s of [-1, 1]) for (const [v, hh] of teile) G.rect(x + s * w * 0.235, y + v, 0.084, w * 0.395, hh, glas, { licht });
  if (!lod) leiste(b, x, y - 0.17, w + 0.36, 0.08, 0.13, FARBE.stuck);
}
/** Pilaster mit gelbem Feld und grauen Ranken, oben ein Kapitell. */
function pilaster(b, x) {
  const { F, lod } = b;
  const { stuck, gelb } = FARBE;
  F.box(x, 9.13, 0.075, 0.92, 0.42, 0.17, stuck, { skip: 'k' });
  F.box(x, 9.55, 0.02, 0.68, 6.42, 0.08, stuck, { skip: 'ktb' });
  F.rect(x, 9.66, 0.075, 0.52, 6.2, gelb);
  F.frust(x, 15.95, 0.05, 0.66, 0.14, 0.96, 0.3, 0.6, stuck, { skip: 'k' });
  F.box(x, 16.55, 0.09, 1, 0.16, 0.24, stuck, { skip: 'k', bottom: true });
  if (lod) return void F.rect(x, 9.9, 0.095, 0.2, 5.7, stuck);
  F.rect(x, 9.8, 0.09, 0.05, 5.9, stuck);
  for (let i = 0; i < 6; i++) {
    const y = 10.2 + i * 0.98;
    flach(b, raute(i % 2 ? 0.4 : 0.3, 0.42), x, y, 0.105, stuck);
    for (const s of [-1, 1]) flach(b, [[0, 0], [s * 0.2, 0.16], [s * 0.21, 0.3], [s * 0.1, 0.22]], x, y + 0.34, 0.105, stuck);
  }
}
/** Rundbild zwischen den oberen Fenstern: grauer Rahmen, roter Ring, darin ein Kopf vor Türkis. */
function rundbild(b, x) {
  const { lod } = b;
  const { stuck, tuerkis, rosig } = FARBE;
  const y = 12.62;
  flach(b, [[-0.78, -0.84], [0.78, -0.84], [0.78, -0.4], [-0.78, -0.4]], x, y, 0.02, tuerkis);
  erhaben(b, beidseits(lod ? [[0.2, -0.84], [0.8, -0.5], [0.72, 0.6], [0.2, 0.68]] : [[0.1, -0.84], [0.2, -0.72], [0.5, -0.66], [0.62, -0.78], [0.8, -0.7], [0.78, -0.5], [0.58, -0.44], [0.55, -0.05], [0.66, 0.16], [0.8, 0.2], [0.82, 0.42], [0.7, 0.5], [0.66, 0.66], [0.5, 0.7], [0.4, 0.58], [0.2, 0.62], [0.1, 0.7]]), x, y, 0.05, stuck);
  flach(b, oval(0.43, 0.54, lod ? 8 : 14), x, y, 0.068, rosig);
  flach(b, oval(0.34, 0.45, lod ? 8 : 14), x, y, 0.086, tuerkis);
  if (!lod) { flach(b, oval(0.12, 0.16, 8), x, y + 0.12, 0.104, stuck); flach(b, [[-0.24, -0.34], [0.24, -0.34], [0.16, -0.08], [-0.16, -0.08]], x, y, 0.104, stuck); }
}
/** Der Fries über dem ersten Stock: türkise Muscheln über den Fenstern, dazwischen Putten vor goldenem Grund. */
function putten(b) {
  const { F, lod } = b;
  const { stuck, tuerkis, ocker, haut, putz } = FARBE;
  leiste(b, 0, 8.98, 2 * R, 0.16, 0.2, stuck);
  F.rect(0, 7.72, 0.02, 2 * R - 0.06, 1.26, stuck);
  for (const [i, x] of ACHSEN.entries()) {
    flach(b, beidseits([[0.24, 0.1], [0.6, 0.42], [0.72, 1.14], [0.26, 1.2]]), x, 7.74, 0.04, tuerkis);
    if (lod) flach(b, beidseits([[0.12, 0.3], [0.3, 0.8]]), x, 7.74, 0.058, stuck);
    else if (i % 2) { // Vase mit Blumen
      flach(b, beidseits([[0.16, 0.2], [0.06, 0.32], [0.24, 0.5], [0.2, 0.66]]), x, 7.74, 0.058, stuck);
      for (const [u, v, r] of [[0, 0.9, 0.16], [-0.24, 0.82, 0.14], [0.24, 0.82, 0.14], [-0.44, 0.96, 0.09], [0.44, 0.96, 0.09]]) flach(b, circle(r, 7), x + u, 7.74 + v, 0.074, stuck);
    } else { // Büste auf einer Wolke
      flach(b, oval(0.12, 0.15, 8), x, 7.74 + 0.94, 0.074, stuck);
      flach(b, beidseits([[0.16, 0.36], [0.42, 0.4], [0.46, 0.56], [0.26, 0.62], [0.12, 0.82]]), x, 7.74, 0.058, stuck);
      for (const s of [-1, 1]) flach(b, raute(0.26, 0.2), x + s * 0.5, 7.74 + 0.94, 0.058, stuck);
    }
    flach(b, beidseits([[0.62, 0], [0.4, 0.09]]), x, 7.74, 0.04, putz);
  }
  for (const [i, x] of PILASTER.entries()) {
    const rand = i === 0 ? 1 : i === 5 ? -1 : 0; // an den Hausecken ist das Feld halb
    const halb = p => p.map(([u, v]) => [rand > 0 ? Math.max(u, -0.5) : rand < 0 ? Math.min(u, 0.5) : u, v]);
    flach(b, halb(beidseits([[0.44, 0.28], [0.36, 0.7], [0.26, 1.2]])), x, 7.74, 0.04, ocker);
    if (lod) { flach(b, raute(0.34, 1), x, 8.45, 0.058, haut); continue; }
    flach(b, oval(0.11, 0.12, 8), x + 0.02, 8.6, 0.075, haut);
    flach(b, [[-0.13, 0.42], [0.13, 0.42], [0.12, 0.78], [-0.12, 0.78]], x, 7.74, 0.07, haut);
    for (const s of [-1, 1]) {
      flach(b, [[s * 0.1, 0.78], [s * 0.1, 0.66], [s * 0.3, 0.98], [s * 0.26, 1.14], [s * 0.2, 1.12]], x, 7.74, 0.062, haut);
      flach(b, [[0, 0.44], [s * 0.14, 0.44], [s * 0.16, 0.2], [s * 0.1, 0.06], [s * 0.05, 0.08]], x, 7.74, 0.062, haut);
      if (rand !== -s) F.extrude(circle(0.17, 8).map(([p, q]) => [x + s * 0.56 + p, 7.9 + q]), 0, 0.075, stuck, { caps: 'f' });
    }
  }
}
/** Hängendes Rankenstück zwischen den Fenstern des ersten Stocks. */
function gehaenge(b, x) {
  const { lod } = b;
  const { stuck, gelb } = FARBE;
  flach(b, beidseits([[0.02, 3.95], [0.1, 4.6], [0.12, 5.1], [0.27, 5.6], [0.18, 6], [0.29, 6.6], [0.29, 7.3], [0.16, 7.7]]), x, 0, 0.02, stuck);
  flach(b, beidseits([[0.02, 5.95], [0.16, 6.45], [0.16, 7.15], [0.05, 7.4]]), x, 0, 0.038, gelb);
  if (lod) return;
  flach(b, raute(0.3, 0.55), x, 5.55, 0.038, gelb);
  flach(b, raute(0.16, 0.5), x, 6.75, 0.056, stuck);
}
/** Rosa Feld im goldenen Rahmen, w breit; Mitte bei (x, y). */
function kartusche(b, x, y, w, zapfen) {
  const { ocker, rosig } = FARBE;
  const k = w / 1.6;
  const pts = [[0.05, -0.62], [0.42, -0.42], [0.62, -0.05], [0.82, 0.22], [0.7, 0.48], [0.3, 0.4], [0.05, 0.5]].map(([p, q]) => [p * k, q * k]);
  flach(b, beidseits(pts), x, y, 0.03, ocker);
  flach(b, beidseits([[0.05, -0.42], [0.36, -0.28], [0.5, 0.05], [0.52, 0.3], [0.2, 0.18]].map(([p, q]) => [p * k, q * k])), x, y, 0.048, rosig);
  if (zapfen && !b.lod) flach(b, raute(0.26, 0.6), x, y - 0.82 * k, 0.03, ocker);
}
/** Eingang unter einem flachen Bogen mit rotem Rand, darin eine gläserne Tür. */
function eingang(b, x, w, h, stich) {
  const { F, G, lod } = b;
  const { rot, tief, scheibe } = FARBE;
  const n = lod ? 4 : 10;
  F.extrude(flachbogen(x, w + 0.36, 0, h + 0.2, stich + 0.06, n), 0, 0.1, rot, { caps: 'f' });
  F.extrude(flachbogen(x, w, 0.02, h - 0.02, stich, n), 0.1, 0.112, tief, FLACH);
  const t = h - stich - 0.1; // Unterkante des Oberlichts
  G.extrude(flachbogen(x, w - 0.2, t + 0.12, h - t - 0.22, stich * 0.9, n), 0.112, 0.128, scheibe, { ...FLACH, licht: true });
  for (const s of [-1, 1]) G.rect(x + s * w * 0.24, 0.12, 0.128, w * 0.4, t - 0.14, scheibe, { licht: true });
}
function fassade(b) {
  const { F, lod } = b;
  const { putz, weiss, stuck, rot, gelb, tuerkis, tafel, eisen } = FARBE;
  F.rect(0, 0, 0, 2 * R, TRAUFE, putz);
  for (const x of ACHSEN) {
    bleifenster(b, x, 5.46, 1.93, 0.6);
    bleifenster(b, x, 9.27, 2.32, 0.62);
    bleifenster(b, x, 13.46, 3, 0.6);
    rundbild(b, x);
    kartusche(b, x, 4.86, 1.6, true);
  }
  for (const x of PILASTER) { pilaster(b, x); gehaenge(b, x); }
  putten(b);
  // der rote Fries unter dem Gesims: über den Fenstern 1, 3 und 5 ein Bogen, über den anderen ein gelbes Feld
  F.rect(0, 16.74, 0.03, 2 * R - 0.06, 0.8, rot);
  for (const [i, x] of ACHSEN.entries()) {
    if (i % 2) { flach(b, [[-0.86, 0], [0.86, 0], [0.86, 0.36], [-0.86, 0.36]], x, 17.1, 0.048, gelb); if (!lod) for (const s of [-0.5, 0, 0.5]) flach(b, raute(0.44, 0.22), x + s, 17.28, 0.066, stuck); continue; }
    flach(b, beidseits([[0.66, 0], [0.3, 0.2], [0.14, 0.44]]), x, 16.74, 0.048, weiss);
    if (!lod) flach(b, beidseits([[0.4, 0.02], [0.2, 0.2], [0.07, 0.4]]), x, 16.74, 0.066, stuck);
    for (const s of [-1, 1]) flach(b, [[s * 0.86, 0.36], [s * 0.42, 0.74], [s * 0.86, 0.74]], x, 16.74, 0.048, tuerkis);
  }
  for (const x of PILASTER) F.box(x, 17.06, 0.05, 0.62, 0.46, 0.12, stuck, { skip: 'k', bottom: true });
  leiste(b, 0, 17.5, 2 * R + 0.1, 0.26, 0.24, rot);
  leiste(b, 0, 17.76, 2 * R + 0.3, 0.26, 0.42, rot);
  eingang(b, 0, 2.16, 4, 0.95);
  for (const s of [-1, 1]) { eingang(b, s * 4.15, 1.87, 3.16, 0.56); kartusche(b, s * 4.12, 3.62, 0.72, false); }
  if (lod) return;
  flach(b, oval(0.3, 0.4, 12), -2.12, 2.15, 0.04, tafel);
  for (const s of [-1, 1]) F.rod([s * 6.42, 0, 0.1], [s * 6.42, 17.4, 0.1], 0.06, eisen, { seg: 4 });
}
/** Die große Nische im Giebel: zwei Figuren halten einen Kranz über das Kreuz. */
function nische(b) {
  const { F, lod } = b;
  const { stuck, gelb, tief, gold, haut, tafel, weiss } = FARBE;
  F.box(0, TRAUFE, 0.09, 4.1, 0.34, 0.2, stuck, { skip: 'kb' });
  for (const s of [-1, 1]) {
    for (const x of [1.24, 1.7]) {
      F.box(s * x, 18.36, 0.05, 0.42, 3.7, 0.08, stuck, { skip: 'kbt' });
      F.rect(s * x, 18.5, 0.105, 0.26, 3.45, gelb);
      if (!lod) for (let i = 0; i < 5; i++) flach(b, raute(0.2, 0.4), s * x, 18.9 + i * 0.66, 0.123, stuck);
    }
    F.box(s * 1.47, 22.06, 0.09, 1, 0.6, 0.24, stuck, { skip: 'k', bottom: true });
  }
  // die Nische selbst, oben die Muschel
  const bogen = flachbogen(0, 1.86, 20.18, 2.66, 0.7, lod ? 4 : 10);
  F.extrude(bogen, 0.02, 0.04, mix(stuck, tief, 0.55), FLACH);
  F.extrude(outward([[-0.93, 22.05], ...bogen.filter(([, y]) => y > 22.1).sort((p, q) => p[0] - q[0]), [0.93, 22.05], [0.4, 21.95], [-0.4, 21.95]]), 0.04, 0.1, mix(stuck, weiss, 0.25), { caps: 'f', bottom: true });
  F.box(0, 20.06, 0.1, 2, 0.14, 0.26, stuck, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) {
    F.frust(s * 0.62, 20.2, 0.16, 0.5, 0.24, 0.36, 0.2, 1.1, stuck, { skip: 'kb' });
    F.frust(s * 0.6, 21.28, 0.16, 0.36, 0.2, 0.3, 0.16, 0.42, stuck, { skip: 'kb' });
    if (!lod) { F.ball(s * 0.55, 21.84, 0.17, 0.13, haut, { ws: 7, hs: 5 }); F.rod([s * 0.42, 21.6, 0.26], [s * 0.24, 22.3, 0.26], 0.05, haut, { seg: 4, caps: true }); }
  }
  F.frust(0, 20.2, 0.13, 0.7, 0.2, 0.2, 0.12, 0.46, mix(stuck, weiss, 0.3), { skip: 'kb' });
  F.box(0, 20.66, 0.26, 0.11, 1.3, 0.06, gold, { bottom: true });
  F.box(0, 21.5, 0.265, 0.66, 0.11, 0.07, gold, { bottom: true });
  if (!lod) F.extrude(oval(0.26, 0.15, 10).map(([p, q]) => [p, q + 22.4]), 0.2, 0.26, mix(gold, LACK.oliv, 0.45), { holes: [oval(0.16, 0.07, 10).map(([p, q]) => [p, q + 22.4])] });
  // darunter die dunkle Tafel im grauen Rankenrahmen
  erhaben(b, beidseits(lod ? [[0.4, -0.52], [0.84, -0.2], [0.8, 0.4], [0.3, 0.58]] : [[0.1, -0.56], [0.26, -0.46], [0.5, -0.54], [0.66, -0.4], [0.86, -0.38], [0.82, -0.12], [0.66, -0.04], [0.7, 0.16], [0.86, 0.24], [0.84, 0.46], [0.62, 0.5], [0.5, 0.42], [0.28, 0.5], [0.1, 0.62]]), 0, 19.42, 0.05, stuck);
  flach(b, oval(0.3, 0.38, lod ? 8 : 14), 0, 19.42, 0.068, tafel);
}
/** Grüne Vase mit goldener Spitze auf dem Eckpfeiler. */
function vase(b, x, y, z) {
  const { F, lod } = b;
  const { kupfer, gold } = FARBE;
  b.dach(() => {
    F.frust(x, y, z, 0.5, 0.5, 0.2, 0.2, 0.36, kupfer, { skip: 'b' });
    F.frust(x, y + 0.34, z, 0.22, 0.22, 0.5, 0.5, 0.52, kupfer, { bottom: true });
    F.frust(x, y + 0.86, z, 0.78, 0.78, 0.3, 0.3, 0.22, kupfer, { bottom: true });
    F.frust(x, y + 1.08, z, 0.3, 0.3, 0.2, 0.2, 0.22, kupfer, { skip: 'b' });
  });
  F.ball(x, y + 1.44, z, 0.16, gold, { ws: lod ? 5 : 7, hs: lod ? 3 : 5 });
  if (!lod) F.box(x, y + 1.56, z, 0.05, 0.34, 0.05, gold);
}
function giebel(b) {
  const { F, lod } = b;
  const { rot, putz, weiss, stuck, gelb, tief, obelisk, gold, blech, rosig } = FARBE;
  const vorn = -0.02;
  const teil = pts => F.extrude(outward(beidseits(pts)), -0.5, vorn, rot);
  // unten die hohe Stufe mit den geschwungenen Seiten
  teil([[5.2, TRAUFE], [5.2, 21.02], [4.9, 21.08], [4.52, 21.32], [4.1, 21.82], [3.8, 22.42], [3.62, 23.14]]);
  for (const s of [-1, 1]) {
    flach(b, [[s * 3.48, 18.3], [s * 4.94, 18.3], [s * 4.94, 20.76], [s * 4.36, 21.02], [s * 3.88, 21.47], [s * 3.48, 22.04]], 0, 0, 0, putz);
    flach(b, [[s * 2.18, 18.3], [s * 3.24, 18.3], [s * 3.24, 23.06], [s * 2.18, 23.06]], 0, 0, 0, putz);
    // Rankenwerk in den Seitenfeldern, daneben Muschel, Blütenzopf und rundes Loch
    ranke(b, s * 4.2, 18.5, 1.22, 2.05, { z: 0.02, paare: 3, farbe: stuck });
    flach(b, circle(0.46, lod ? 8 : 14).map(([p, q]) => [p, Math.max(q, 0)]).filter(([, q], i, a) => q > 0 || a[(i + 1) % a.length][1] > 0 || a[(i + a.length - 1) % a.length][1] > 0), s * 2.71, 22.2, 0.02, stuck);
    if (!lod) for (const t of [-1, 1]) flach(b, [[0, 22.72], [t * 0.2, 22.7], [t * 0.44, 22.86], [t * 0.36, 23], [t * 0.16, 22.92], [0, 22.98]], s * 2.71, 0, 0.02, stuck);
    ranke(b, s * 2.71, 20.4, 0.84, 1.78, { z: 0.02, paare: 4, farbe: stuck });
    flach(b, oval(0.38, 0.38, lod ? 8 : 14), s * 2.71, 19.66, 0.02, stuck);
    flach(b, oval(0.24, 0.24, lod ? 6 : 12), s * 2.71, 19.66, 0.038, tief);
    if (!lod) for (const t of [-1, 1]) flach(b, [[t * 0.06, 18.42], [t * 0.3, 18.5], [t * 0.46, 18.84], [t * 0.4, 19.16], [t * 0.28, 18.84]], s * 2.71, 0, 0.02, stuck);
    // die Eckpfeiler mit ihren Vasen
    const x = s * 5.72;
    F.box(x, TRAUFE, -0.3, 0.9, 3.36, 0.8, putz, { skip: 'b' });
    F.rect(x, 18.3, 0.115, 0.4, 2.05, gelb);
    F.rect(x, 20.62, 0.115, 0.4, 0.62, gelb);
    if (!lod) for (let i = 0; i < 3; i++) flach(b, raute(0.26, 0.5), x, 18.7 + i * 0.62, 0.133, stuck);
    F.box(x, 20.4, -0.3, 1.04, 0.12, 0.94, stuck, { bottom: true });
    b.dach(() => F.box(x, 21.38, -0.3, 1.1, 0.12, 1, blech, { bottom: true }));
    vase(b, x, 21.5, -0.3);
  }
  F.rect(0, 18.3, 0, 3.88, 4.76, weiss);
  nische(b);
  F.box(0, 23.14, -0.14, 7.8, 0.32, 0.76, rot, { bottom: true });
  // die zweite Stufe mit den Schnecken und dem Wappen
  teil([[3.72, 23.46], [3.86, 23.78], [3.72, 24.08], [3.42, 24.16], [3.1, 24.04], [2.66, 23.88], [2.32, 23.98], [2.06, 24.32], [1.94, 24.8]]);
  flach(b, beidseits([[3.1, 23.52], [3.06, 23.78], [2.62, 23.66], [2.2, 23.8], [1.9, 24.2], [1.88, 24.78]]), 0, 0, 0, weiss);
  for (const s of [-1, 1]) {
    erhaben(b, circle(0.33, lod ? 7 : 12), s * 3.5, 23.8, 0.06, rosig);
    if (!lod) flach(b, circle(0.13, 8), s * 3.5, 23.8, 0.078, rot);
    F.box(s * 1.66, 23.48, 0.01, 0.46, 1.3, 0.06, stuck, { skip: 'kbt' });
    F.rect(s * 1.66, 23.58, 0.058, 0.28, 1.1, gelb);
  }
  flach(b, beidseits(lod ? [[0.3, -0.5], [0.66, 0.1], [0.3, 0.45]] : [[0.06, -0.58], [0.2, -0.46], [0.42, -0.48], [0.5, -0.34], [0.66, -0.3], [0.6, -0.12], [0.46, -0.06], [0.52, 0.1], [0.66, 0.16], [0.64, 0.34], [0.46, 0.4], [0.34, 0.34], [0.14, 0.42], [0.06, 0.5]]), 0, 24.12, 0.03, stuck);
  flach(b, oval(0.3, 0.36, lod ? 8 : 12), 0, 24.12, 0.048, mix(LACK.kornblume, P.ink, 0.15));
  if (!lod) { flach(b, [[0, -0.34], [0.26, -0.16], [0.26, 0], [0, 0]], 0, 24.12, 0.066, weiss); flach(b, [[0, 0], [0, 0.34], [-0.26, 0.16], [-0.26, 0]], 0, 24.12, 0.066, gold); }
  F.box(0, 24.8, -0.14, 4.54, 0.34, 0.8, rot, { bottom: true });
  // ganz oben der gesprengte Bogen, dazwischen der Obelisk mit dem Stern
  const n = lod ? 4 : 9;
  const bogen = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [0.5 + 1.6 * Math.cos(a), 25.14 + 1.52 * Math.sin(a)]; });
  teil([...bogen, [0.44, 26.5], [0.66, 26.26], [0.72, 25.96], [0.58, 25.68], [0.34, 25.58]]);
  flach(b, beidseits([[1.52, 25.2], [1.44, 25.62], [1.22, 25.98], [0.96, 26.14], [0.9, 25.86], [0.7, 25.54], [0.4, 25.42]]), 0, 0, 0, putz);
  b.dach(() => {
    F.frust(0, 25.5, -0.26, 0.8, 0.5, 0.52, 0.46, 0.86, obelisk, { skip: 'b' });
    F.box(0, 26.36, -0.26, 0.64, 0.1, 0.56, obelisk, { bottom: true });
    F.frust(0, 26.46, -0.26, 0.5, 0.46, 0.1, 0.1, 1.8, obelisk, { skip: 'b' });
  });
  F.box(0, 28.24, -0.26, 0.05, 0.4, 0.05, gold);
  F.extrude(outward(circle(1, 16).map(([p, q], i) => [p * (i % 2 ? 0.15 : 0.4), q * (i % 2 ? 0.15 : 0.4) + 28.96])), -0.29, -0.23, gold);
}
function rathaus(b) {
  const { F } = b;
  const { putz, biber } = FARBE;
  fassade(b);
  giebel(b);
  // dahinter das Haus mit seinem Dach, der First läuft nach hinten
  const [t, f] = [17.6, 23.3];
  for (const s of [-1, 1]) b.at(s * R, 0, -TIEF / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF, t, putz));
  b.at(0, 0, -TIEF, Math.PI, () => F.poly([[-R, 0, 0], [R, 0, 0], [R, t, 0], [0, f - 0.03, 0], [-R, t, 0]], putz));
  b.dach(() => {
    F.quad([R + 0.1, t - 0.05, -0.3], [R + 0.1, t - 0.05, -TIEF - 0.2], [0, f, -TIEF - 0.2], [0, f, -0.3], biber);
    F.quad([-R - 0.1, t - 0.05, -TIEF - 0.2], [-R - 0.1, t - 0.05, -0.3], [0, f, -0.3], [0, f, -TIEF - 0.2], biber);
  });
}

// ---- Das schmale blaugraue Haus links ----------------------------------------------------------------------------------------------
function blauesHaus(b) {
  const { F, G, lod } = b;
  const { blau, weiss, fluegel, tief, scheibe, blech, biber } = FARBE;
  const r = 3.27;
  const M = 0.28; // Mitte des Giebels
  const reihe = (y, h, w = 1.12) => { for (const x of [-1.95, 0.26, 2.3]) fenster(b, x, y, w, h, { rahmen: weiss, rand: 0.2, holz: fluegel, quer: 2 }); };
  // unten der Laden unter einem breiten flachen Bogen
  b.at(0, 0, -0.14, 0, () => {
    F.rect(0, 0, 0, 2 * r, 7, blau);
    F.extrude(flachbogen(0.35, 5.04, 0, 3.32, 1, lod ? 4 : 10), 0, 0.08, weiss, { caps: 'f' });
    F.extrude(flachbogen(0.35, 4.74, 0.02, 3.14, 0.94, lod ? 4 : 10), 0.08, 0.095, tief, FLACH);
    for (const [x, w, h] of [[-1.1, 1.3, 2.3], [0.35, 1.2, 2.75], [1.75, 1.2, 2.3]]) G.rect(x, 0.2, 0.112, w, h - 0.2, scheibe, { licht: true });
    reihe(4.43, 1.6);
  });
  // darüber springt die Wand auf vier Konsolen ein Stück vor
  const oben = [[r, 6.95], [r, 17.42], [2.42, 17.42], [2.24, 17.28], [2.02, 17.55], [1.86, 18.05], [M + 1.5, 18.76], [M - 1.5, 18.76], [-1.3, 18.05], [-1.46, 17.55], [-1.66, 17.28], [-1.78, 17.42], [-2.48, 17.42], [-2.48, 16.44], [-r, 16.44], [-r, 6.95]];
  F.extrude(outward(oben), -0.4, -0.04, blau, { bottom: true });
  b.dach(() => { for (const [x, w, y] of [[2.86, 0.86, 17.42], [-2.12, 0.76, 17.42], [-2.9, 0.78, 16.44]]) F.box(x, y, -0.21, w, 0.07, 0.44, blech, { bottom: true }); });
  b.at(0, 0, -0.04, 0, () => {
    leiste(b, 0, 6.9, 2 * r - 0.02, 0.12, 0.07, weiss);
    for (const x of [-3.06, -0.9, 1.4, 3.06]) F.box(x, 6.24, -0.02, 0.24, 0.68, 0.12, weiss, { skip: 'k', bottom: true });
    reihe(7.69, 1.6);
    reihe(10.9, 1.26);
    leiste(b, 0, 13.16, 2 * r - 0.02, 0.24, 0.16, weiss);
    reihe(13.64, 1, 0.96);
    fenster(b, M, 15.72, 1.16, 1.3, { rahmen: weiss, rand: 0.18, holz: fluegel, quer: 2 });
    flach(b, circle(0.36, lod ? 8 : 14), M, 18.3, 0.03, weiss);
    flach(b, circle(0.2, lod ? 6 : 10), M, 18.3, 0.048, tief);
  });
  // der weiße Dreiecksgiebel
  F.box(M, 18.74, -0.16, 3.9, 0.44, 0.6, weiss, { bottom: true });
  F.extrude(outward([[M - 2, 19.18], [M + 2, 19.18], [M, 20.36]]), -0.4, 0.12, weiss);
  F.extrude(outward([[M - 1.28, 19.26], [M + 1.28, 19.26], [M, 20.02]]), 0.12, 0.135, blau, FLACH);
  b.dach(() => {
    F.quad([r, 13.9, -0.38], [r, 13.9, -TIEF], [0, 18.6, -TIEF], [0, 18.6, -0.38], biber);
    F.quad([-r, 13.9, -TIEF], [-r, 13.9, -0.38], [0, 18.6, -0.38], [0, 18.6, -TIEF], biber);
  });
  b.at(0, 0, -TIEF + 0.02, Math.PI, () => F.poly([[-r, 0, 0], [r, 0, 0], [r, 13.87, 0], [0, 18.57, 0], [-r, 13.87, 0]], blau));
}

// ---- Das braune Haus ganz links ----------------------------------------------------------------------------------------------------
function braunesHaus(b) {
  const { F, G, lod } = b;
  const { braun, weiss, fluegel, stein, tief, scheibe, blech, biber, giebel: rand, kamin, eisen } = FARBE;
  const zeile = (x, y, h) => { fenster(b, x, y, 1.36, h, { rahmen: weiss, rand: 0.19, holz: fluegel, quer: 2 }); if (!lod) leiste(b, x, y - 0.25, 1.86, 0.09, 0.14, weiss); };
  haus(b, { x0: -21.4, x1: -10.87, traufe: 13.2, first: 23.5, wand: braun, dach: biber, sims: weiss, rinne: blech, tief: TIEF }, (r, y) => {
    const X = [-3.45, -1.15, 1.2, 3.7];
    for (const x of X) for (const [yy, h] of [[3.99, 1.7], [6.99, 1.7], [10.15, 1.75]]) zeile(x, yy, h);
    // unten Fenster und Tür des Ladens in grauen Rahmen
    leiste(b, 0, 2.98, 2 * r - 0.02, 0.12, 0.1, stein);
    for (const [i, x] of X.entries()) {
      F.box(x, 0, 0.02, 1.56, 2.9, 0.08, stein, { skip: 'kb' });
      F.rect(x, i ? 0.7 : 0.02, 0.075, 1.3, i ? 2.08 : 2.76, i ? weiss : tief);
      G.rect(x, i ? 0.8 : 0.3, 0.092, 1.08, i ? 1.88 : 2.3, scheibe, { licht: true });
    }
    // zwei Gauben mit weißem Giebel, Dachfenster, Schneefang und die Kamine
    const steil = y(0) - y(1);
    const z = h => (y(0) - h) / steil; // Tiefe, in der das Dach die Höhe h erreicht
    for (const x of [-1.75, 2.35]) {
      gaube(b, x, 14.35, z(14.35), 1.24, 1.3, { wand: braun, dach: biber, giebel: 0.62, holz: weiss });
      b.at(x, 0, z(14.35) + 0.19, 0, () => flach(b, [[-0.78, 15.6], [0.78, 15.6], [0, 16.2]], 0, 0, 0.01, weiss));
    }
    if (!lod) for (const [x, h] of [[-3.6, 20.3], [0.1, 19.6], [2.4, 20.1], [2.5, 17.4], [-3.9, 17.2]]) b.dach(() => F.quad([x - 0.24, h, z(h) + 0.05], [x + 0.24, h, z(h) + 0.05], [x + 0.24, h + 0.6, z(h + 0.6) + 0.05], [x - 0.24, h + 0.6, z(h + 0.6) + 0.05], scheibe));
    if (!lod) for (const h of [13.7, 18.5]) F.rod([-r + 0.3, h + 0.16, z(h)], [r - 0.3, h + 0.16, z(h)], 0.04, eisen, { seg: 3 });
    for (const x of [-0.6, 4.5]) F.box(x, 23.2, -TIEF / 2, 0.7, 0.95, 0.7, kamin, { skip: 'b' });
    // über dem Nachbarhaus ist der Giebel dunkelrot verkleidet
    F.poly([[r + 0.03, 14.6, -0.42], [r + 0.03, 14.6, -TIEF + 0.42], [r + 0.03, 23.38, -TIEF / 2]], rand);
    // links laufen die Fensterreihen der Vorderseite weiter
    b.at(-r, 0, -TIEF / 2, -Math.PI / 2, () => { for (const x of [-3.4, 0, 3.4]) for (const [yy, h] of [[3.99, 1.7], [6.99, 1.7], [10.15, 1.75]]) zeile(x, yy, h); });
  });
}

// ---- Das rosa Haus rechts ----------------------------------------------------------------------------------------------------------
function rosaHaus(b) {
  const { F, G, lod } = b;
  const { rosa, gewaende, fluegel, stein, tief, scheibe, blech, ziegel, kamin, ocker } = FARBE;
  /** Fenster im grauen Gewände. art: 0 nur ein Gesims, 1 Dreiecksgiebel, 2 flacher Bogen darüber. */
  const zeile = (x, y, h, art) => {
    fenster(b, x, y, 1.1, h, { rahmen: gewaende, rand: 0.15, holz: fluegel, quer: 2 });
    if (!art) return void leiste(b, x, y + h + 0.13, 1.66, 0.2, 0.2, gewaende);
    const o = y + h + 0.13;
    leiste(b, x, o, 1.4, 0.42, 0.08, gewaende);
    leiste(b, x, o + 0.4, 1.74, 0.12, 0.22, gewaende);
    const form = (w, hh, yy) => (art === 1 ? [[x - w / 2, yy], [x + w / 2, yy], [x, yy + hh]] : flachbogen(x, w, yy, hh, hh - 0.02, lod ? 3 : 7));
    const hoch = art === 1 ? 0.56 : 0.4;
    F.extrude(outward(form(1.74, hoch, o + 0.52)), 0, 0.18, gewaende, { caps: 'f' });
    F.extrude(outward(form(1.16, hoch * 0.62, o + 0.56)), 0.18, 0.194, rosa, FLACH);
    if (!lod) flach(b, circle(0.09, 7), x, o + 0.2, 0.1, stein);
  };
  const baender = (w, u) => {
    for (const [y, h] of [[11.16, 0.2], [7.84, 0.2]]) leiste(b, u, y, w, h, 0.07, gewaende);
    leiste(b, u, 3.62, w, 0.44, 0.12, gewaende);
  };
  haus(b, { x0: 8.72, x1: 21.4, traufe: 13.85, first: 21.6, wand: rosa, dach: ziegel, sims: gewaende, rinne: blech, tief: TIEF }, (r, y) => {
    const X = [-5.5, -3.5, -1.5, 0.86, 2.94, 5.04];
    baender(2 * r - 0.02, 0);
    for (const [i, x] of X.entries()) {
      zeile(x, 11.42, 1.36, 0);
      zeile(x, 8.1, 1.46, 1);
      zeile(x, 4.62, 1.46, i && i < 5 ? 2 : 1);
    }
    if (!lod) { F.box(-0.3, 4.85, 0.02, 0.62, 0.8, 0.06, gewaende, { skip: 'k', bottom: true }); F.rect(-0.3, 4.93, 0.062, 0.48, 0.64, mix(ocker, gewaende, 0.4)); }
    // unten drei Läden zwischen grauen Pfeilern
    const laden = (x, tuer) => {
      F.rect(x, 0.02, 0.03, 3.6, 3.2, tief);
      for (const s of [-1.17, 0, 1.17]) G.rect(x + s, s || !tuer ? 0.5 : 0.1, 0.046, 1.06, s || !tuer ? 2.1 : 2.5, scheibe, { licht: true });
    };
    F.rect(0, 0, 0.012, 2 * r - 0.02, 3.62, stein);
    for (const x of [-4.2, 0, 4.2]) laden(x, true);
    const steil = y(0) - y(1);
    const z = h => (y(0) - h) / steil;
    F.box(-r + 0.42, 18, -4.6, 0.6, 4.1, 0.9, kamin, { skip: 'b' });
    F.box(5.3, 21, -TIEF / 2 + 0.6, 1.05, 1.5, 0.7, kamin, { skip: 'b' });
    if (!lod) for (const [x, h] of [[-2.1, 15.2], [-0.6, 17.6]]) b.at(x, h, z(h), 0, () => F.extrude([[-0.34, 0], [0.34, 0], [0, 0.34]], -0.4, 0.16, gewaende));
    // die Seite zur Straße: Fenster, Bänder und Schaufenster wie vorn
    b.at(r, 0, -TIEF / 2, Math.PI / 2, () => {
      baender(TIEF - 0.02, 0);
      F.rect(0, 0, 0.012, TIEF - 0.02, 3.62, stein);
      for (const x of [-4.4, 0, 4.4]) laden(x, false);
      for (const x of [-4.4, 0, 4.4]) { zeile(x, 11.42, 1.36, 0); zeile(x, 8.1, 1.46, 1); zeile(x, 4.62, 1.46, 2); }
      for (const x of [-1.6, 1.6]) zeile(x, 15.4, 1.36, 0);
    });
  });
}

export const hauptplatzLandsberg = bauwerk(46.4, 15.6, 31.9, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  braunesHaus(b);
  b.at(-7.57, 0, 0, 0, () => blauesHaus(b));
  b.at(2.2, 0, 0.1, 0, () => rathaus(b));
  rosaHaus(b);
}));
