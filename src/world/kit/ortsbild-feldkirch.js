// Feldkirch, der Marktplatz: die fünf Laubenhäuser, vor denen der Marktbrunnen steht, von links nach rechts das graue und das
// weiße Haus mit den roten Läden, das orange, das weiße mit dem Treppengiebel und das gelbe mit dem hölzernen Erker. Dazu die
// Johanneskirche am Ende des Platzes mit dem Turm des Doms.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, die Häuser stehen vorn bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch, dome } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { fenster, gaube } from './ortsbild-goerlitz.js';
import { brett } from './ortsbild-fritzlar.js';
import { klappe } from './ortsbild-riedlingen.js';

const FARBE = {
  rueck: mix(FASSADE.schieferhell, FASSADE.kiesel, 0.35), // Rückwände, eigener Ton: So merkt die Prüfung, wenn vorn eine Wand fehlt
  grau: mix(FASSADE.kalk, FASSADE.travertin, 0.3), creme: mix(FASSADE.creme, STEIN.hellsand, 0.45), nebel: mix(FASSADE.weiss, FASSADE.nebel, 0.6), orange: mix(DECKE.hellrot, DECKE.orange, 0.35), weiss: mix(PUTZ.weiss[0], FASSADE.frost, 0.75), gelb: mix(FASSADE.weiss, mix(LACK.sonne, LACK.salbei, 0.22), 0.34), kalk: FASSADE.weiss,
  stein: mix(FASSADE.muschel, STEIN.granit, 0.45), fugen: mix(STEIN.kalk, STEIN.bruch, 0.3), sockel: mix(STEIN.granit, FASSADE.schiefer, 0.35), sims: mix(FASSADE.weiss, FASSADE.kiesel, 0.5), laden: mix(LACK.weinrot, HOLZ.dunkel, 0.12), ladenbraun: mix(LACK.weinrot, HOLZ.dunkel, 0.45),
  bronze: mix(HOLZ.schwarz, P.ink, 0.3), holz: mix(FASSADE.weiss, FASSADE.frost, 0.6), balken: mix(HOLZ.schwarz, HOLZ.teer, 0.25), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), eisen: mix(P.darkMetal, P.ink, 0.4),
  dach: mix(DECKE.braun, DECKE.pech, 0.55), schindel: mix(DECKE.schindel, DECKE.schiefer, 0.4), glasur: mix(LACK.salbei, P.ink, 0.3), blech: mix(FASSADE.nussbaum, FASSADE.schiefer, 0.4), kamin: mix(DECKE.dunkelrot, STEIN.bruch, 0.25), malerei: mix(LACK.lachs, PUTZ.weiss[0], 0.22), laub: mix(LACK.salbei, STEIN.hellsand, 0.3), engel: mix(LACK.lachs, PUTZ.weiss[0], 0.55), himmel: mix(LACK.himmel, PUTZ.weiss[0], 0.35), sonne: mix(LACK.sonne, PUTZ.weiss[0], 0.3), pflaster: mix(STEIN.granit, STEIN.bruch, 0.5),
};
const S = 1.066;
const [TIEF, VOR] = [13, 0.5]; // Tiefe der Häuser, Dachüberstand
const LAUBE = 3.2; // so tief geht man unter den Häusern hindurch
const [GURT, BODEN] = [3.9, 0.11]; // Band über den Bögen, Boden der Laube
const FLACH = { caps: 'f', sides: false };
// wo jedes Haus beginnt und endet
const [X22, X20, X18, X16, XECK, ENDE] = [-21.8, -12.9, -4.5, 4.5, 12.7, 21.3];

// ---- Die Lauben -------------------------------------------------------------------------------------------------------------------------
/** Umriss eines Laubenbogens, w breit, h hoch; ab: Höhe, in der er sich zu wölben beginnt, spitz: 0 rund bis 1 dreieckig. */
function laubenbogen(b, x, w, h, ab, spitz = 0) {
  const n = b.lod ? 6 : 14;
  const pts = [[x - w / 2, 0.001], [x + w / 2, 0.001]];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; pts.push([x + (Math.cos(a) * w) / 2, ab + (h - ab) * (Math.sin(a) * (1 - spitz) + (1 - Math.abs(Math.cos(a))) * spitz)]); }
  return pts;
}
/**
 * Das Erdgeschoss eines Hauses: vorn die Pfeiler mit ihren Bögen, dahinter der Gang mit Boden, Decke und den Läden.
 * o: { x0, x1, wand, boegen: [[x, w, h, ab, spitz], …], sockel (Farbe), hoch (Höhe des Sockels) }
 */
function laube(b, o) {
  const { F, G, lod } = b;
  const { x0, x1, wand, boegen, sockel, hoch = 0.9 } = o;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  const [xa, xb] = [x0 + (x0 === X22 ? 0.01 : 0), x1 - (x1 === ENDE ? 0.01 : 0)];
  F.extrude([[xa, 0], [xb, 0], [xb, GURT], [xa, GURT]], -0.8, 0, wand, { caps: 'f', holes: boegen.map(([x, bw, h, ab, spitz]) => laubenbogen(b, x, bw, h, ab, spitz)) });
  // die Sockel der Pfeiler, auf drei Seiten sichtbar
  if (sockel) {
    const kanten = [x0, ...boegen.flatMap(([x, bw]) => [x - bw / 2, x + bw / 2]), x1];
    for (let i = 0; i < kanten.length; i += 2) {
      const [a, c] = [kanten[i] - (i ? 0.025 : 0), kanten[i + 1] + (i < kanten.length - 2 ? 0.025 : 0)];
      F.box((a + c) / 2, 0, -0.38, c - a, hoch, 0.82, sockel, { skip: 'kb' });
    }
  }
  b.at(m, 0, 0, 0, () => {
    F.quad([-w / 2, BODEN, 0], [w / 2, BODEN, 0], [w / 2, BODEN, -LAUBE], [-w / 2, BODEN, -LAUBE], FARBE.pflaster);
    F.quad([-w / 2, GURT - 0.1, -LAUBE], [w / 2, GURT - 0.1, -LAUBE], [w / 2, GURT - 0.1, -0.7], [-w / 2, GURT - 0.1, -0.7], FARBE.kalk);
    F.rect(0, 0, -LAUBE, w, GURT, FARBE.kalk);
    // an beiden Enden der Häuserreihe ist der Gang zu
    if (x0 === X22) b.at(-w / 2 + 0.02, 0, -LAUBE / 2 - 0.35, Math.PI / 2, () => F.rect(0, 0, 0, LAUBE - 0.7, GURT, FARBE.kalk));
    if (x1 === ENDE) b.at(w / 2 - 0.02, 0, -LAUBE / 2 - 0.35, -Math.PI / 2, () => F.rect(0, 0, 0, LAUBE - 0.7, GURT, FARBE.kalk));
  });
  // hinter jedem Bogen ein Laden: Schaufenster und Tür
  b.at(0, 0, -LAUBE, 0, () => {
    for (const [x, bw] of boegen) {
      F.rect(x, 0.12, 0.015, bw - 0.5, 2.75, FARBE.tief);
      G.rect(x - bw * 0.16, 0.6, 0.03, bw * 0.46, 2.1, FARBE.glas, { licht: true });
      G.rect(x + bw * 0.24, 0.25, 0.03, bw * 0.22, 2.45, FARBE.glas, { licht: true });
      if (!lod) F.rect(x - bw * 0.16, 0.24, 0.03, bw * 0.46, 0.28, FARBE.sockel);
    }
  });
}
/** Drei Häuser stehen mit der Traufe zum Platz: Wand über der Laube, Seiten, Rückwand, Gesims und Satteldach. */
function traufhaus(b, h, vorn) {
  const { F, lod } = b;
  const { x0, x1, traufe: t, first, wand } = h;
  const [r, zf] = [(x1 - x0) / 2, -TIEF / 2];
  const k = (first - t) / (VOR - zf);
  b.at((x0 + x1) / 2, 0, 0, 0, () => {
    F.rect(0, GURT, 0, 2 * r, t - GURT, wand);
    b.at(0, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, 2 * r, t + VOR * k - 0.1, FARBE.rueck));
    for (const s of [-1, 1]) {
      const p = [[0, 0], [t + VOR * k - 0.1, 0], [first - 0.1, zf], [t + VOR * k - 0.1, -TIEF], [0, -TIEF]].map(([y, z]) => [s * r, y, z]);
      F.poly(s > 0 ? p.reverse() : p, FARBE.kalk);
    }
    b.dach(() => {
      F.quad([-r, t, VOR], [r, t, VOR], [r, first, zf], [-r, first, zf], FARBE.dach);
      F.quad([r, t, -TIEF - VOR], [-r, t, -TIEF - VOR], [-r, first, zf], [r, first, zf], FARBE.dach);
    });
    // ein schmales Brett am Rand der Dachfläche, wo sie über den Nachbarn ragt
    for (const s of [-1, 1]) b.at(s * (r + 0.01), 0, 0, -Math.PI / 2, () => F.extrude(outward([[VOR, t - 0.03], [zf, first - 0.03], [-TIEF - VOR, t - 0.03], [-TIEF - VOR, t - 0.24], [zf, first - 0.24], [VOR, t - 0.24]]), -0.03, 0.03, FARBE.blech));
    // das Gesims unter der Traufe, vorn und hinten
    b.at(0, 0, 0, -Math.PI / 2, () => {
      F.extrude(outward([[-0.05, t - 0.4], [VOR - 0.04, t - 0.4], [VOR - 0.04, t - 0.07], [-0.05, t + VOR * k - 0.08]]), -r + 0.01, r - 0.01, FARBE.sims);
      F.extrude(outward([[-TIEF + 0.05, t - 0.25], [-TIEF - VOR + 0.04, t - 0.25], [-TIEF - VOR + 0.04, t - 0.07], [-TIEF + 0.05, t + VOR * k - 0.08]]), -r + 0.01, r - 0.01, FARBE.sims);
    });
    F.box(0, t - 0.06, VOR + 0.03, 2 * r - 0.02, 0.14, 0.15, FARBE.blech, { bottom: true });
    F.box(0, t - 0.06, -TIEF - VOR - 0.03, 2 * r - 0.02, 0.14, 0.15, FARBE.blech, { bottom: true });
    if (!lod) for (const x of [-r + 0.12]) F.rod([x, GURT - 0.2, 0.1], [x, t - 0.42, 0.1], 0.06, FARBE.blech, { seg: 5, caps: true });
    vorn(r);
  });
}
/** Ein Kamin aus Ziegeln. */
const kamin = (b, x, y, z, h) => { b.F.box(x, y, z, 0.75, h, 0.6, FARBE.kamin, { skip: 'b' }); b.F.box(x, y + h, z, 0.95, 0.16, 0.8, FARBE.sockel, { bottom: true }); };
const ACHSEN = [-2.7, 0, 2.7];

// ---- Nummer 22: grau, unten die Bögen aus hellem Stein, rotbraune Läden -----------------------------------------------------------------------------
function haus22(b) {
  const { F, lod } = b;
  const { grau, creme, ladenbraun, bronze, fugen, stein, balken, dach } = FARBE;
  const bogen = [[X22 + 2.35, 3.3, 3.05, 1.55], [X22 + 6.6, 3.3, 3.05, 1.55]];
  laube(b, { x0: X22, x1: X20, wand: creme, boegen: bogen });
  traufhaus(b, { x0: X22, x1: X20, traufe: 13.9, first: 19.6, wand: grau }, r => {
    F.box(0, GURT - 0.1, 0.06, 2 * r - 0.02, 0.24, 0.18, creme, { skip: 'k', bottom: true });
    // die Fugen der Steine an den Pfeilern und über den Bögen
    if (!lod) {
      for (const y of [0.6, 1.1, 1.6]) for (const [x, w] of [[-r + 0.35, 0.68], [0.02, 0.92], [r - 0.32, 0.62]]) F.rect(x, y, 0.012, w, 0.035, fugen);
      for (const m of [-2.1, 2.15]) for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI; const [c, s] = [Math.cos(a), Math.sin(a)]; F.extrude(outward([[-0.018, 0], [0.018, 0], [0.018, 0.42], [-0.018, 0.42]].map(([p, q]) => [m + c * (1.66 + q) - s * p, 1.55 + s * (1.52 + q) + c * p])), 0, 0.012, fugen, FLACH); }
      F.rect(0, 3.5, 0.012, 2 * r - 0.1, 0.035, fugen);
    }
    for (const y of [4.75, 7.95, 11.15]) for (const x of ACHSEN) {
      fenster(b, x, y, 1.16, 1.75, { rahmen: stein, rand: 0.1, holz: bronze });
      for (const s of [-1, 1]) klappe(b, x + s * 1.02, y - 0.02, 0.6, 1.8, ladenbraun);
    }
    // die breite Gaube aus dunklem Holz und daneben der Kamin
    b.at(1.9, 0, -1.6, 0, () => {
      F.box(0, 14.6, -1.6, 3.1, 2.5, 3.2, balken, { skip: 'kb' });
      for (const s of [-1, 1]) fenster(b, s * 0.68, 15.4, 0.86, 1.3, { holz: bronze });
      b.dach(() => F.extrude([[-1.85, 17.08], [1.85, 17.08], [1.85, 17.2], [0.6, 17.75], [-0.6, 17.75], [-1.85, 17.2]], -4.4, 0.35, dach));
    });
    kamin(b, -1.2, 16.4, -3.6, 2.9);
  });
}

// ---- Nummer 20: weiß mit roten Läden ------------------------------------------------------------------------------------------------------------
function haus20(b) {
  const { nebel, laden, stein, holz, dach, balken, sockel } = FARBE;
  laube(b, { x0: X20, x1: X18, wand: nebel, boegen: [[X20 + 2.3, 3.55, 3.4, 1.65], [X20 + 6.2, 3.55, 3.4, 1.65]], sockel, hoch: 0.8 });
  traufhaus(b, { x0: X20, x1: X18, traufe: 14.05, first: 19.75, wand: nebel }, r => {
    b.F.box(0, GURT - 0.05, 0.04, 2 * r - 0.02, 0.14, 0.12, stein, { skip: 'k', bottom: true });
    for (const y of [4.8, 8, 11.2]) for (const x of [-2.55, 0, 2.55]) {
      fenster(b, x, y, 1.14, 1.78, { rahmen: stein, rand: 0.12, holz, quer: 2 });
      for (const s of [-1, 1]) klappe(b, x + s * 0.98, y - 0.02, 0.54, 1.84, laden);
    }
    for (const x of [-2.6, 0, 2.6]) gaube(b, x, 15.1, -1.1, 1.35, 1.35, { wand: balken, dach, giebel: 0.42, holz: FARBE.holz });
  });
}

// ---- Nummer 18: orange, vier Fenster nebeneinander ---------------------------------------------------------------------------------------------------
function haus18(b) {
  const { orange, weiss, stein, holz, dach, balken, sockel } = FARBE;
  laube(b, { x0: X18, x1: X16, wand: weiss, boegen: [[X18 + 2.35, 3.5, 3.15, 1.3, 0.3], [X18 + 6.75, 3.5, 3.15, 1.3, 0.3]], sockel, hoch: 1.15 });
  traufhaus(b, { x0: X18, x1: X16, traufe: 13.8, first: 19.5, wand: orange }, r => {
    b.F.box(0, GURT - 0.05, 0.05, 2 * r - 0.02, 0.12, 0.14, stein, { skip: 'k', bottom: true });
    for (const y of [4.95, 8.15, 11.35]) for (const x of [-2.95, -0.98, 0.98, 2.95]) fenster(b, x, y, 1.34, 1.72, { rahmen: stein, rand: 0.14, holz, quer: 2 });
    for (const x of [-2.2, 1.1]) gaube(b, x, 14.9, -0.9, 1.5, 1.2, { wand: balken, dach, giebel: 0.5, holz: balken });
  });
}

// ---- Nummer 16: weiß, bemalt, mit Treppengiebel, Dachterrasse und Sonnenuhr ----------------------------------------------------------------------------
const DREI = [-0.8, 0, 0.8];
/** Drei schmale Fenster nebeneinander im Rahmen aus Stein. art: rund (oben Bögen), stufe (das mittlere ist höher), sonst gerade */
function drilling(b, x, y, h, art) {
  const { F, G, lod } = b;
  const { stein, holz, glas } = FARBE;
  F.box(x, y - 0.12, 0.03, 2.56, h + 0.26, 0.1, stein, { skip: 'k', bottom: true });
  if (art === 'stufe') F.box(x, y + h, 0.035, 1, 0.42, 0.11, stein, { skip: 'k', bottom: true });
  F.box(x, y - 0.22, 0.06, 2.74, 0.12, 0.2, stein, { skip: 'k', bottom: true });
  for (const [i, d] of DREI.entries()) {
    const hh = h - (art === 'stufe' && i !== 1 ? 0.06 : 0) + (art === 'stufe' && i === 1 ? 0.24 : 0);
    const licht = b.brennt(x + d, y);
    if (art === 'rund') {
      F.extrude(arch(x + d, 0.66, y, hh - 0.08, lod ? 4 : 8), 0.08, 0.092, holz, FLACH);
      G.extrude(arch(x + d, 0.52, y + 0.07, hh - 0.22, lod ? 4 : 8), 0.092, 0.105, glas, { ...FLACH, licht });
    } else {
      F.rect(x + d, y, 0.092, 0.66, hh - 0.08, holz);
      G.rect(x + d, y + 0.07, 0.105, 0.52, hh * 0.62, glas, { licht });
      G.rect(x + d, y + hh * 0.62 + 0.14, 0.105, 0.52, hh * 0.38 - 0.3, glas, { licht });
    }
  }
}
/** Gemaltes Medaillon: ein Kranz um ein Schild, darüber ein Engelskopf mit zwei Flügeln, unten hängt eine Quaste. */
function medaillon(b, x, y, r) {
  const { F, lod } = b;
  const { malerei, laub, engel } = FARBE;
  const scheibe = (q, z, farbe, n) => F.extrude(circle(q, n).map(([c, d]) => [x + c, y + d]), 0, z, farbe, FLACH);
  scheibe(r, 0.012, lod ? malerei : laub, lod ? 8 : 14);
  if (lod) return;
  scheibe(r * 0.74, 0.024, malerei, 12);
  for (const s of [-1, 1]) F.extrude(outward([[x + s * 0.08, y + r * 1.1], [x + s * r * 1.15, y + r * 1.75], [x + s * r * 1.05, y + r * 1.3], [x + s * 0.12, y + r * 1.02]]), 0, 0.012, engel, FLACH);
  F.extrude(circle(r * 0.3, 8).map(([c, d]) => [x + c, y + r * 1.42 + d]), 0, 0.024, engel, FLACH);
  F.extrude(outward([[x - r * 0.3, y - r * 1.05], [x + r * 0.3, y - r * 1.05], [x + r * 0.08, y - r * 1.45], [x, y - r * 2], [x - r * 0.08, y - r * 1.45]]), 0, 0.012, malerei, FLACH);
}
/** Die Malerei in der Mitte: ein kleines Bild aus Stein, von dem Bänder zu beiden Seiten und Blumen nach oben und unten ausgehen. */
function ranken(b, y) {
  const { F, lod } = b;
  const { malerei, laub, sockel, stein } = FARBE;
  const blatt = (pts, farbe, z = 0.012) => F.extrude(outward(pts.map(([p, q]) => [p, y + q])), 0, z, farbe, FLACH);
  for (const s of [-1, 1]) {
    // das Band, zweimal geknickt
    blatt([[s * 0.5, -0.14], [s * 0.95, -0.02], [s * 0.95, 0.24], [s * 0.5, 0.14]], malerei);
    blatt([[s * 0.95, 0.06], [s * 1.7, -0.14], [s * 1.7, 0.1], [s * 0.95, 0.3]], malerei, 0.024);
    if (lod) continue;
    blatt([[s * 1.7, -0.08], [s * 2.3, 0.02], [s * 2.15, 0.12], [s * 2.3, 0.2], [s * 1.7, 0.16]], malerei);
    for (const [p, q, g] of [[0.7, 0.42, 1], [1.1, 0.5, 1], [1.5, 0.36, 1], [1.95, 0.34, 1], [0.75, -0.34, -1], [1.2, -0.3, -1], [1.65, -0.36, -1], [2.05, -0.14, -1]]) blatt([[s * (p - 0.16), q - g * 0.12], [s * (p - 0.02), q + g * 0.03], [s * (p + 0.2), q + g * 0.14], [s * (p + 0.05), q - g * 0.07]], laub);
  }
  // nach oben ein Stiel mit Blüten, nach unten ein kleines Schild
  if (!lod) {
    F.rect(0, y + 0.5, 0.012, 0.07, 1.75, laub);
    for (const [p, q] of [[0.17, 1.35], [-0.17, 1.6], [0.17, 1.9], [-0.15, 2.12]]) blatt([[p * 0.2, q - 0.12], [p * 1.4, q - 0.06], [p * 1.5, q + 0.1], [p * 0.3, q + 0.06]], laub, 0.024);
    for (const [p, q, g] of [[0, 0.72, 0.2], [0.17, 1.15, 0.13], [-0.16, 1.42, 0.12], [0.02, 2.3, 0.13]]) F.extrude(circle(g, 7).map(([c, d]) => [p + c, y + q + d]), 0, 0.036, malerei, FLACH);
    blatt([[-0.05, -0.5], [0.05, -0.5], [0.05, -1.75], [0, -1.95], [-0.05, -1.75]], laub);
  }
  blatt([[-0.36, -1.12], [-0.2, -1.02], [0, -1.1], [0.2, -1.02], [0.36, -1.12], [0.24, -1.42], [0, -1.5], [-0.24, -1.42]], malerei, 0.024);
  F.box(0, y - 0.42, 0.02, 0.78, 0.84, 0.08, malerei, { skip: 'k', bottom: true });
  F.rect(0, y - 0.33, 0.072, 0.6, 0.66, stein);
  F.rect(0, y - 0.27, 0.084, 0.48, 0.54, sockel);
}
function haus16(b) {
  const { F, G, lod } = b;
  const { weiss, stein, holz, glas, glasur, himmel, sonne, schindel, sims, eisen, sockel, blech } = FARBE;
  const t = 13.3;
  laube(b, { x0: X16, x1: XECK, wand: weiss, boegen: [[X16 + 2.2, 3.05, 3.3, 1.75], [X16 + 6, 3.05, 3.3, 1.75]], sockel, hoch: 0.45 });
  const r = (XECK - X16) / 2;
  b.at(X16 + r, 0, 0, 0, () => {
    F.rect(0, GURT, 0, 2 * r, t - GURT, weiss);
    for (const s of [-1, 1]) b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF, t, weiss));
    b.at(0, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, 2 * r, t, FARBE.rueck));
    for (const s of [-1, 1]) { drilling(b, s * 1.98, 4.85, 1.95); drilling(b, s * 1.98, 7.75, 1.85, 'stufe'); drilling(b, s * 1.98, 10.7, 1.75, 'rund'); }
    ranken(b, 9.65);
    // der Treppengiebel: drei Stufen, jede mit einem kleinen grün glasierten Satteldach
    const STUFEN = [[2.05, 15.05], [1.44, 16.15], [0.84, 17.2]];
    const form = [[-2.05, t]];
    for (const [i, [x, y]] of STUFEN.entries()) form.push([-x, i ? STUFEN[i - 1][1] : t], [-x, y]);
    form.push([-0.34, 17.2], [-0.34, 17.95], [0, 18.6]);
    F.extrude(outward([...form, ...form.slice(0, -1).map(([x, y]) => [-x, y]).reverse()].filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1])), -0.45, 0, weiss, { caps: 'fk' });
    for (const [i, [x, y]] of STUFEN.entries()) for (const s of [-1, 1]) {
      const innen = i < 2 ? STUFEN[i + 1][0] : 0.34;
      const [m, w] = [(s * (x + 0.06 + innen)) / 2, x + 0.06 - innen];
      b.at(m, 0, 0, Math.PI / 2, () => {
        F.extrude([[-0.14, y], [0.59, y], [0.225, y + 0.76]], -w / 2 + 0.03, w / 2 - 0.03, weiss, { bottom: true });
        b.dach(() => { for (const q of [0, 1]) F.quad(...(q ? [[-0.22, y - 0.03, w / 2], [0.225, y + 0.86, w / 2], [0.225, y + 0.86, -w / 2], [-0.22, y - 0.03, -w / 2]] : [[0.67, y - 0.03, w / 2], [0.67, y - 0.03, -w / 2], [0.225, y + 0.86, -w / 2], [0.225, y + 0.86, w / 2]]), glasur); });
      });
    }
    // Fenster, Sonnenuhr und Blumen auf dem Giebel, ganz oben eine kleine Laterne mit Fahne
    F.box(0, 13.42, 0.03, 1.46, 1.96, 0.1, stein, { skip: 'k', bottom: true });
    F.box(0, 13.32, 0.06, 1.62, 0.12, 0.2, stein, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) for (const [y, h] of [[13.56, 0.98], [14.66, 0.58]]) { F.rect(s * 0.33, y, 0.092, 0.54, h, holz); G.rect(s * 0.33, y + 0.06, 0.105, 0.42, h - 0.12, glas, { licht: b.brennt(s, y) }); }
    const halb = (q, n) => [[-q, 0], ...Array.from({ length: n - 1 }, (_, i) => { const a = Math.PI + ((i + 1) / n) * Math.PI; return [Math.cos(a) * q, Math.sin(a) * q]; }), [q, 0]].map(([p, e]) => [p, 13.12 + e]);
    F.extrude(outward(halb(1.02, lod ? 6 : 14)), 0, 0.012, himmel, FLACH);
    F.extrude(outward(halb(0.42, lod ? 5 : 10)), 0.012, 0.024, sonne, FLACH);
    if (!lod) { for (let i = 1; i < 8; i++) { const a = Math.PI + (i / 8) * Math.PI; F.extrude(outward([[-0.015, 0.45], [0.015, 0.45], [0.015, 0.98], [-0.015, 0.98]].map(([p, q]) => [Math.cos(a) * q - Math.sin(a) * p, 13.12 + Math.sin(a) * q + Math.cos(a) * p])), 0.012, 0.024, weiss, FLACH); } F.rod([0, 13.05, 0.02], [0.5, 12.62, 0.34], 0.02, eisen, { seg: 4 }); }
    for (const s of [-1, 1]) medaillon(b, s * 1.4, 14.25, 0.31);
    // oben ein rotes Schild zwischen Zweigen, darüber der Pfeiler mit dem geschmiedeten Zierstück
    F.extrude(outward([[-0.2, 16.22], [0, 16.28], [0.2, 16.22], [0.2, 15.9], [0, 15.68], [-0.2, 15.9]]), 0, 0.024, FARBE.malerei, FLACH);
    if (!lod) for (const s of [-1, 1]) for (const [p, q] of [[0.3, 15.86], [0.34, 16.06], [0.5, 15.96], [0.52, 16.16]]) F.extrude(outward([[s * p, q - 0.06], [s * (p + 0.2), q], [s * (p + 0.06), q + 0.09]]), 0, 0.012, FARBE.laub, FLACH);
    F.extrude([[-0.27, 16.62], [0.27, 16.62], [0.27, 17.86], [0, 18.42], [-0.27, 17.86]], 0, 0.14, weiss, { caps: 'f' });
    F.box(0, 16.5, 0.07, 0.62, 0.12, 0.2, weiss, { skip: 'k', bottom: true });
    if (!lod) { F.box(0, 17.02, 0.15, 0.05, 0.62, 0.05, eisen, { bottom: true }); F.box(0, 17.36, 0.15, 0.32, 0.05, 0.05, eisen, { bottom: true }); }
    // die kleine Laterne: weiß, dunkler Fuß, dunkles Dach
    F.box(0, 18.2, -0.22, 0.44, 0.34, 0.44, weiss, { skip: 'b' });
    F.box(0, 18.54, -0.22, 0.58, 0.1, 0.58, eisen, { bottom: true });
    F.box(0, 18.64, -0.22, 0.42, 0.46, 0.42, weiss, { skip: 'b' });
    if (!lod) F.extrude(arch(0, 0.2, 18.7, 0.34, 6), 0, 0.012, FARBE.tief, FLACH);
    b.dach(() => { F.frust(0, 19.1, -0.22, 0.64, 0.64, 0.4, 0.4, 0.22, eisen, { bottom: true }); F.frust(0, 19.32, -0.22, 0.4, 0.4, 0.06, 0.06, 0.2, eisen, { skip: 'b' }); });
    F.rod([0, 19.45, -0.22], [0, 20.6, -0.22], 0.025, eisen, { seg: 4, caps: true });
    if (!lod) F.box(0.2, 20.2, -0.22, 0.36, 0.2, 0.03, eisen, { bottom: true });
    // hinter dem Giebel sein Dach, links und rechts die Terrasse mit Brüstung und spitzen Steinen
    b.dach(() => { for (const s of [-1, 1]) { const q = [[s * 1.9, t, -0.4], [s * 1.9, t, -TIEF], [0, 16.4, -TIEF], [0, 16.4, -0.4]]; F.quad(...(s > 0 ? q : q.reverse()), schindel); } });
    b.at(0, 0, -TIEF, Math.PI, () => F.tri([-1.9, t, 0], [1.9, t, 0], [0, 16.35, 0], FARBE.rueck));
    for (const s of [-1, 1]) {
      const [xa, xb] = [2.05, r];
      const m = (s * (xa + xb)) / 2;
      b.dach(() => F.box(m, t - 0.02, -TIEF / 2 + 0.05, xb - xa + 0.3, 0.08, TIEF - 0.1, schindel, { skip: 'klrb' }));
      F.box(m + s * 0.02, t - 0.44, 0.2, xb - xa + 0.3, 0.42, 0.5, sims, { skip: 'k', bottom: true });
      F.box(m + s * 0.02, t - 0.02, 0.22, xb - xa + 0.36, 0.1, 0.62, blech, { skip: 'k', bottom: true });
      const [ba, bb] = [Math.min(s * (xa + 0.02), s * (xb - 0.42)), Math.max(s * (xa + 0.02), s * (xb - 0.42))];
      const feld = (bb - ba) / 3;
      F.extrude([[ba, t + 0.08], [bb, t + 0.08], [bb, t + 1.02], [ba, t + 1.02]], -0.2, -0.02, weiss, lod ? {} : { holes: [0, 1, 2].map(i => arch(ba + feld * (i + 0.5), feld * 0.6, t + 0.2, 0.66, 6)) });
      F.box((ba + bb) / 2, t + 1.02, -0.11, bb - ba, 0.12, 0.3, stein, { bottom: true });
      F.box(s * (xb - 0.22), t + 0.08, 0.02, 0.44, 1.16, 0.44, stein, { skip: 'b' });
      F.frust(s * (xb - 0.22), t + 1.24, 0.02, 0.4, 0.4, 0.1, 0.1, 1.15, stein, { skip: 'b' });
      if (!lod) { F.rod([s * (xb - 0.1), t + 1.05, -0.3], [s * (xb - 0.1), t + 1.05, -7], 0.025, eisen, { seg: 4, caps: true }); for (let i = 0; i < 6; i++) F.rod([s * (xb - 0.1), t, -0.6 - i * 1.25], [s * (xb - 0.1), t + 1.05, -0.6 - i * 1.25], 0.02, eisen, { seg: 4 }); }
    }
    if (!lod) for (const s of [-1, 1]) F.rod([s * (r - 0.1), GURT - 0.6, 0.1], [s * (r - 0.1), t - 0.45, 0.1], 0.06, blech, { seg: 5, caps: true });
  });
}

// ---- Das Haus am Eck: gelb, Giebel zum Platz, davor der Erker aus Holz, rechts geht eine Gasse ab ------------------------------------------------------------------
function eckhaus(b) {
  const { F, G, lod } = b;
  const { gelb, holz, balken, weiss, glas, tief, schindel, dach, blech, sims, kalk } = FARBE;
  const r = (ENDE - XECK) / 2;
  const [t, first] = [11.3, 15.4];
  const k = (first - t) / r;
  laube(b, { x0: XECK, x1: ENDE, wand: gelb, boegen: [[XECK + 2.2, 2.95, 3.2, 1.7], [XECK + 6.3, 2.95, 3.2, 1.7]] });
  b.at(XECK + r, 0, 0, 0, () => {
    F.poly([[-r, GURT, 0], [r, GURT, 0], [r, t + 0.04, 0], [0, first + 0.04, 0], [-r, t + 0.04, 0]], gelb);
    b.at(0, 0, -TIEF, Math.PI, () => F.poly([[-r, 0, 0], [r, 0, 0], [r, t + 0.04, 0], [0, first + 0.04, 0], [-r, t + 0.04, 0]], FARBE.rueck));
    for (const s of [-1, 1]) b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF, t + 0.04, gelb));
    for (const x of [-3, -1.5, 1.25, 2.95]) fenster(b, x, 4.95, 1.12, 1.45, { rahmen: sims, rand: 0.1, holz, quer: 2 });
    for (const x of [-1.95, -0.7, 0.6, 1.85]) fenster(b, x, 11.35, 0.78, 1.35, { rahmen: sims, rand: 0.09, holz });
    for (const x of [-2.95, 2.9]) { F.box(x, 7.95, 0.02, 1, 1.5, 0.08, balken, { skip: 'k', bottom: true }); G.rect(x, 8.05, 0.075, 0.8, 1.3, glas, { licht: b.brennt(x, 8) }); }
    // der Erker: unten Balkenköpfe, weiße Felder, darüber die Fensterreihe, oben ein kleines Dach
    const [w, d, y] = [3.9, 0.95, 6.95];
    const ring = q => [[-w / 2 - q, 0], [-w / 2 + 0.55 - q * 0.5, d + q], [w / 2 - 0.55 + q * 0.5, d + q], [w / 2 + q, 0]];
    const teil = (y0, y1, q, farbe) => {
      const p = ring(q);
      for (let i = 0; i < 3; i++) F.quad([p[i][0], y0, p[i][1]], [p[i + 1][0], y0, p[i + 1][1]], [p[i + 1][0], y1, p[i + 1][1]], [p[i][0], y1, p[i][1]], farbe);
      F.quad(...[...p].reverse().map(([a, c]) => [a, y0, c]), balken);
      F.quad(...p.map(([a, c]) => [a, y1, c]), balken);
    };
    if (!lod) for (let i = 0; i < 7; i++) F.box(-1.62 + i * 0.54, y - 0.26, d / 2 + 0.08, 0.2, 0.24, d + 0.1, balken, { skip: 'k', bottom: true });
    teil(y, y + 0.2, 0.05, balken);
    teil(y + 0.2, y + 3.1, 0, balken);
    teil(y + 1.12, y + 1.26, 0.05, balken);
    /** Eine Seite des Erkers als Wandebene: n Felder nebeneinander. */
    const seite = (i, n) => {
      const [[xa, za], [xb, zb]] = [ring(0)[i], ring(0)[i + 1]];
      const l = Math.hypot(xb - xa, zb - za);
      b.at((xa + xb) / 2, 0, (za + zb) / 2, -Math.atan2(zb - za, xb - xa), () => {
        const f = l / n;
        for (let j = 0; j < n; j++) {
          const x = -l / 2 + (j + 0.5) * f;
          F.rect(x, y + 0.27, 0.014, f - 0.14, 0.8, weiss);
          F.rect(x, y + 1.32, 0.014, f - 0.14, 1.62, holz);
          for (const s of [-1, 1]) for (const [a, h] of lod ? [[1.38, 1.5]] : [[1.38, 0.68], [2.12, 0.74]]) G.rect(x + s * (f - 0.14) * 0.235, y + a, 0.028, (f - 0.14) * 0.38, h, glas, { licht: b.brennt(j, i) });
        }
      });
    };
    seite(0, 1);
    seite(1, 4);
    seite(2, 1);
    teil(y + 3.02, y + 3.14, 0.12, balken);
    b.dach(() => { const [p, q] = [ring(0.32), [[-w / 2 - 0.1, 0], [-w / 2 + 0.5, 0.02], [w / 2 - 0.5, 0.02], [w / 2 + 0.1, 0]]]; for (let i = 0; i < 3; i++) F.quad([p[i][0], y + 3.12, p[i][1]], [p[i + 1][0], y + 3.12, p[i + 1][1]], [q[i + 1][0], y + 3.72, q[i + 1][1]], [q[i][0], y + 3.72, q[i][1]], dach); });
    F.quad(...[...ring(0.32)].reverse().map(([a, c]) => [a, y + 3.12, c]), balken);
    // das Dach mit dem hellen Rand am Giebel, an der Gasse steht es über
    const [zv, zh] = [0.4, -TIEF - 0.15];
    for (const s of [-1, 1]) {
      const x = s * (r + (s > 0 ? 0.4 : 0));
      const yy = first - Math.abs(x) * k;
      const q = [[x, yy + 0.16, zv], [x, yy + 0.16, zh], [0, first + 0.16, zh], [0, first + 0.16, zv]];
      b.dach(() => F.quad(...(s > 0 ? q : [...q].reverse()), schindel));
      brett(b, [[x, yy + 0.13], [0, first + 0.13]].sort((e, f) => e[0] - f[0]), 0.62, zv - 0.1, zv + 0.03, kalk);
      const u = [[x, yy, zv - 0.1], [0, first, zv - 0.1], [0, first, -0.1], [x, yy, -0.1]];
      F.quad(...(s > 0 ? u : [...u].reverse()), tief);
      if (s < 0) continue;
      F.quad([r - 0.02, first - (r - 0.02) * k, 0], [r - 0.02, first - (r - 0.02) * k, zh], [x, yy, zh], [x, yy, 0], tief);
      F.box(x + 0.02, yy - 0.04, (zv - 0.14 + zh) / 2, 0.16, 0.18, zv - 0.14 - zh, blech, { bottom: true });
    }
    // die Seite an der Gasse: wenige kleine Fenster
    b.at(r, 0, -TIEF / 2, Math.PI / 2, () => {
      for (const x of [-3.6, 0.4, 4]) for (const y0 of [4.9, 7.95]) { F.box(x, y0 - 0.08, 0.02, 0.96, 1.36, 0.08, balken, { skip: 'k', bottom: true }); G.rect(x, y0, 0.075, 0.76, 1.2, glas, { licht: b.brennt(x, y0) }); }
    });
  });
}

export const marktFeldkirch = bauwerk(46.6, 14.6, 22.2, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  haus22(b);
  haus20(b);
  haus18(b);
  haus16(b);
  eckhaus(b);
}));

// ---- Hinten: die Johanneskirche am Ende des Platzes, links hinter ihr der Turm des Doms St. Nikolaus --------------------------------------------------
const SK = 1.3;
const KIRCHE = {
  wand: mix(FASSADE.weiss, FASSADE.frost, 0.4), nische: mix(FASSADE.kiesel, FASSADE.schieferhell, 0.18), sockel: mix(FASSADE.kiesel, STEIN.granit, 0.45), stein: mix(STEIN.granit, FASSADE.kiesel, 0.5), dach: mix(DECKE.braun, DECKE.pech, 0.35), rand: mix(DECKE.pech, P.ink, 0.35), scheibe: mix(FASSADE.frost, P.glass, 0.35), sprosse: mix(P.darkMetal, P.ink, 0.35),
  tuer: mix(HOLZ.dunkel, LACK.weinrot, 0.4), tuerhell: mix(HOLZ.dunkel, FASSADE.terra, 0.45), uhr: FASSADE.weiss, uhrmitte: mix(HOLZ.honig, FASSADE.terra, 0.4), gold: P.gold, luft: mix(LACK.himmel, FASSADE.weiss, 0.45), wiese: mix(HOLZ.honig, FASSADE.sand, 0.45), rot: mix(LACK.weinrot, LACK.lachs, 0.35), mantel: mix(HOLZ.stamm, FASSADE.terra, 0.4), tuch: FASSADE.creme, blau: mix(P.marine, FASSADE.schiefer, 0.5),
  lisene: mix(FASSADE.schieferhell, FASSADE.kiesel, 0.6), blech: mix(FASSADE.schiefer, FASSADE.schieferhell, 0.3), kupfer: mix(P.patina, FASSADE.frost, 0.45), laden: mix(HOLZ.schwarz, P.ink, 0.4), bronze: mix(FASSADE.schiefer, P.patina, 0.3),
};
const [KB, KT, KCHOR] = [5.9, 13, 5]; // halbe Breite, Länge des Schiffs, Länge des Chors
const [KF, KN] = [15.2, 1]; // First, Neigung des Dachs
/** Hohes Rundbogenfenster in der Wandebene: flache Nische, helle Scheibe, dunkle Sprossen, Bank aus Schiefer. */
function kirchenfenster(b, x, y, w, h) {
  const { F, G, lod } = b;
  const { nische, scheibe, sprosse, blech } = KIRCHE;
  const n = lod ? 6 : 12;
  F.extrude(arch(x, w + 0.62, y - 0.02, h + 0.38, n), 0, 0.012, nische, FLACH);
  F.extrude(arch(x, w + 0.14, y, h + 0.07, n), 0.012, 0.024, sprosse, FLACH);
  G.extrude(arch(x, w, y + 0.07, h - 0.07, n), 0.024, 0.036, scheibe, { ...FLACH, licht: true });
  F.box(x, y - 0.14, 0.12, w + 0.8, 0.12, 0.28, blech, { skip: 'k', bottom: true });
  if (lod) return;
  for (const s of [-1, 1]) F.rect(x + (s * w) / 6, y + 0.07, 0.048, 0.06, h - 0.22, sprosse);
  for (let i = 1; i < 4; i++) F.rect(x, y + (h * i) / 4.2, 0.048, w - 0.02, 0.06, sprosse);
}
/** Das Portal: zwei Säulen, darauf der runde Bogen aus Stein mit dem halbrunden Fenster, darunter die Tür mit ihren vier Füllungen. */
function kirchenportal(b) {
  const { F, G, lod } = b;
  const { stein, blech, tuer, tuerhell, sprosse } = KIRCHE;
  const n = lod ? 8 : 16;
  const halb = (q, y = 3.1) => arch(0, 2 * q, y, q, n);
  F.extrude(halb(1.36), 0, 0.3, stein, { caps: 'f', holes: [halb(0.92, 3.101)] });
  G.extrude(halb(0.92), 0.03, 0.05, mix(P.glassDark, FASSADE.frost, 0.25), { ...FLACH, licht: true });
  b.dach(() => F.extrude(halb(1.46), 0.02, 0.42, blech, { caps: '', holes: [halb(1.36, 3.101)] }));
  F.extrude(halb(1.46), 0.3, 0.42, blech, { caps: 'fk', holes: [halb(1.36, 3.101)] });
  F.box(0, 2.82, 0.2, 2.9, 0.3, 0.4, stein, { skip: 'k', bottom: true });
  F.rect(0, 0.08, 0.06, 1.85, 2.74, tuer);
  for (const s of [-1, 1]) {
    F.box(s * 1.16, 0, 0.17, 0.5, 0.42, 0.38, stein, { skip: 'k' });
    F.cyl(s * 1.16, 0.42, 0.2, 0.17, 0.15, 2, stein, { seg: lod ? 6 : 10, top: false });
    F.frust(s * 1.16, 2.42, 0.18, 0.32, 0.32, 0.48, 0.38, 0.4, stein, { skip: 'k', bottom: true });
    if (!lod) for (const [y, h] of [[0.3, 0.9], [1.45, 1.05]]) F.rect(s * 0.46, y, 0.075, 0.56, h, tuerhell);
    if (!lod) F.rod([s * 0.5, 3.14, 0.06], [s * 0.5, 3.85, 0.06], 0.025, sprosse, { seg: 4 });
  }
  if (!lod) F.box(0, 0.08, 0.08, 0.09, 2.72, 0.06, tuerhell, { skip: 'k' });
}
/** Das Bild über den Fenstern: Johannes der Täufer steht erhöht und spricht zu den Leuten. Dunkles Dächlein über dem geschweiften Rand. */
function taeuferbild(b, y) {
  const { F, lod } = b;
  const { stein, luft, wiese, rand, rot, mantel, tuch, blau } = KIRCHE;
  const rechts = [[0, -1.42], [0.62, -1.3], [1.15, -0.98], [1.5, -0.5], [1.52, -0.3], [1.84, -0.24], [1.84, -0.02], [1.5, 0.28], [1.22, 0.72], [1.16, 0.92], [0.78, 0.98], [0.5, 1.24], [0, 1.4]];
  const form = g => outward([...rechts, ...rechts.slice(1, -1).reverse().map(([p, q]) => [-p, q])].map(([p, q]) => [p * g, y + q * g]));
  F.extrude(form(1.07), 0, 0.05, stein, { caps: 'f' });
  F.extrude(form(0.97), 0.05, 0.062, luft, FLACH);
  const unten = rechts.filter(([, q]) => q < -0.1);
  F.extrude(outward([...unten.map(([p, q]) => [p * 0.97, y + q * 0.97]), [0.5, y - 0.02], [-0.5, y - 0.08], ...unten.slice(1).reverse().map(([p, q]) => [-p * 0.97, y + q * 0.97])]), 0.062, 0.074, wiese, FLACH);
  const oben = rechts.filter(([, q]) => q >= -0.02);
  for (const s of [-1, 1]) for (let i = 1; i < oben.length; i++) {
    const [[pa, qa], [pb, qb]] = [oben[i - 1], oben[i]];
    F.extrude(outward([[s * pa * 1.07, y + qa * 1.07], [s * pb * 1.07, y + qb * 1.07], [s * pb * 1.12, y + qb * 1.13], [s * pa * 1.14, y + qa * 1.12]]), 0, 0.17, rand);
  }
  const fleck = (x, q, rx, ry, farbe, z) => F.extrude(circle(1, lod ? 6 : 9).map(([c, d]) => [x + c * rx, y + q + d * ry]), 0.074, z, farbe, FLACH);
  F.extrude(outward([[-0.34, -0.5], [0.12, -0.5], [0.06, 0.3], [0.62, 0.36], [0.62, 0.46], [0, 0.52], [-0.26, 0.4]].map(([p, q]) => [p, y + q])), 0.074, 0.098, mantel, FLACH);
  fleck(-0.12, 0.66, 0.13, 0.16, mantel, 0.098);
  for (const [i, [x, q, rx, ry, farbe]] of [[-1.05, -0.35, 0.34, 0.32, rot], [-0.62, -0.42, 0.2, 0.3, blau], [0.36, -0.42, 0.2, 0.26, mantel], [0.78, -0.62, 0.36, 0.3, rot], [1.1, -0.2, 0.3, 0.4, mantel], [-0.1, -0.98, 0.3, 0.26, blau]].entries()) fleck(x, q, rx, ry, farbe, i % 2 ? 0.098 : 0.086);
  if (!lod) for (const [x, q] of [[-0.98, 0.0], [-0.58, -0.08], [0.72, -0.28], [0.98, 0.16]]) fleck(x, q, 0.13, 0.14, tuch, 0.11);
}
/** Die Uhr: weißer Ring mit zwölf dunklen Ziffern, in der Mitte ein bemaltes Rund mit goldenen Zeigern. */
function kirchenuhr(b, y, r) {
  const { F, lod } = b;
  const { stein, uhr, uhrmitte, gold, sprosse } = KIRCHE;
  const rund = (q, z0, z1, farbe, n) => F.extrude(circle(q, lod ? 10 : n).map(([c, d]) => [c, y + d]), z0, z1, farbe, z0 ? FLACH : { caps: 'f' });
  rund(r * 1.08, 0, 0.06, stein, 24);
  rund(r, 0.06, 0.072, uhr, 24);
  rund(r * 0.52, 0.072, 0.084, stein, 18);
  rund(r * 0.42, 0.084, 0.096, uhrmitte, 16);
  if (lod) return;
  const strich = (a, q0, q1, w, z, farbe) => { const [c, s] = [Math.cos(a), Math.sin(a)]; F.extrude(outward([[-w, q0], [w, q0], [w, q1], [-w, q1]].map(([p, q]) => [c * q - s * p, y + s * q + c * p])), z - 0.012, z, farbe, FLACH); };
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; strich(a, r * 0.6, r * 0.93, i % 3 ? 0.045 : 0.07, 0.084, sprosse); }
  strich(Math.PI * 1.22, 0, r * 0.62, 0.035, 0.12, gold);
  strich(Math.PI * 1.72, 0, r * 0.42, 0.045, 0.108, gold);
}
/** Das Glockentürmchen auf dem Giebel: vier Pfosten, spitzes Dach mit Zackenborte, in ihm die Glocke und der kleine Mann, der sie schlägt. */
function glockenstuhl(b, y) {
  const { F, lod } = b;
  const { wand, stein, blech, gold, bronze, laden } = KIRCHE;
  F.box(0, y - 1.2, -0.72, 1.84, 2.2, 1.5, wand, { skip: 'b' });
  b.dach(() => F.box(0, y + 1, -0.72, 2.12, 0.16, 1.78, blech, { bottom: true }));
  for (const s of [-1, 1]) for (const z of [-1.32, -0.12]) {
    F.box(s * 0.74, y + 1.16, z, 0.24, 1.5, 0.24, stein, { skip: 'b' });
    // Türmchen an den Ecken
    F.box(s * 0.84, y + 2.82, z + (z > -0.5 ? 0.1 : -0.1), 0.17, 0.72, 0.17, stein, { skip: 'b' });
    b.dach(() => F.frust(s * 0.84, y + 3.54, z + (z > -0.5 ? 0.1 : -0.1), 0.3, 0.3, 0.02, 0.02, 0.95, blech, { bottom: true }));
  }
  b.dach(() => F.box(0, y + 2.66, -0.72, 2, 0.16, 1.72, blech, { bottom: true }));
  for (const [z, w] of [[-0.02, 0], [-1.42, Math.PI]]) b.at(0, 0, z, w, () => {
    if (!lod) F.extrude(outward([[-0.6, y + 2.66], [0.6, y + 2.66], ...Array.from({ length: 9 }, (_, i) => [0.6 - i * 0.15, y + (i % 2 ? 2.5 : 2.36)])]), -0.05, 0, stein);
    F.extrude([[-0.72, y + 2.82], [0.72, y + 2.82], [0, y + 4.45]], -0.1, 0, stein, { caps: 'fk' });
    if (!lod) for (const [p, q] of [[0, 0.22], [-0.12, 0], [0.12, 0]]) F.extrude(circle(0.12, 8).map(([c, d]) => [p + c, y + 3.2 + q + d]), 0, 0.012, laden, FLACH);
  });
  b.dach(() => { for (const s of [-1, 1]) { const q = [[s * 0.78, y + 2.8, -0.05], [s * 0.78, y + 2.8, -1.4], [0, y + 4.55, -1.4], [0, y + 4.55, -0.05]]; F.quad(...(s > 0 ? q : q.reverse()), blech); } });
  b.dach(() => F.frust(0, y + 4.2, -0.72, 0.36, 0.36, 0.03, 0.03, 1.15, blech, { bottom: true }));
  F.box(0, y + 5.3, -0.72, 0.2, 0.2, 0.2, gold, { bottom: true });
  F.rod([0, y + 5.4, -0.72], [0, y + 6.2, -0.72], 0.03, blech, { seg: 4, caps: true });
  F.rod([-0.24, y + 5.92, -0.72], [0.24, y + 5.92, -0.72], 0.03, blech, { seg: 4, caps: true });
  F.frust(-0.12, y + 1.72, -0.72, 0.8, 0.8, 0.4, 0.4, 0.72, bronze, { bottom: true });
  if (lod) return;
  b.at(0.42, 0, -0.5, -0.5, () => { for (const s of [-1, 1]) F.box(s * 0.05, y + 1.16, 0, 0.07, 0.4, 0.08, bronze, { skip: 'b' }); F.box(0, y + 1.54, 0, 0.2, 0.4, 0.13, bronze, { bottom: true }); F.box(0, y + 1.97, 0, 0.13, 0.17, 0.13, bronze, { bottom: true }); F.rod([-0.05, y + 1.86, 0.02], [-0.36, y + 2.06, 0.1], 0.03, bronze, { seg: 4, caps: true }); });
}
function kirchenschiff(b) {
  const { F, lod } = b;
  const { wand, sockel, dach, rand } = KIRCHE;
  const oben = x => KF - Math.abs(x) * KN; // Dachfläche
  const [zv, e] = [0.32, KB + 0.42];
  F.poly([[-KB, 0, 0], [KB, 0, 0], [KB, oben(KB) - 0.1, 0], [0.8, oben(0.8) - 0.1, 0], [-0.8, oben(0.8) - 0.1, 0], [-KB, oben(KB) - 0.1, 0]], wand);
  b.at(0, 0, -KT, Math.PI, () => F.poly([[-KB, 0, 0], [KB, 0, 0], [KB, oben(KB) - 0.1, 0], [0, KF - 0.1, 0], [-KB, oben(KB) - 0.1, 0]], wand));
  F.rect(0, 0, 0.03, 2 * KB, 1.1, sockel);
  for (const s of [-1, 1]) {
    b.at(s * KB, 0, -KT / 2, (s * Math.PI) / 2, () => { F.rect(0, 0, 0, KT, oben(KB) - 0.1, wand); F.rect(0, 0, 0.03, KT, 1.1, sockel); });
    const g = q => (s > 0 ? q : q.reverse());
    b.dach(() => {
      F.quad(...g([[s * e, oben(e), zv], [s * e, oben(e), -1.6], [s * 0.93, oben(0.93), -1.6], [s * 0.93, oben(0.93), zv]]), dach);
      F.quad(...g([[s * e, oben(e), -1.6], [s * e, oben(e), -KT - 0.15], [0, KF, -KT - 0.15], [0, KF, -1.6]]), dach);
    });
    // der dunkle Rand am Giebel und das Gesims an der Traufe
    F.extrude(outward([[0, KF - 0.02], [s * e, oben(e) - 0.02], [s * e, oben(e) - 0.3], [0, KF - 0.3]]), -KT - 0.13, -KT + 0.02, rand);
    F.extrude(outward([[s * 0.93, oben(0.93) - 0.02], [s * e, oben(e) - 0.02], [s * e, oben(e) - 0.3], [s * 0.93, oben(0.93) - 0.3]]), 0, zv - 0.02, rand);
    b.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => { const [z0, z1] = s > 0 ? [-KT, -0.02] : [0.02, KT]; F.extrude(outward([[KB - 0.05, oben(e) - 0.35], [e - 0.03, oben(e) - 0.35], [e - 0.03, oben(e) - 0.07], [KB - 0.05, oben(KB) - 0.1]]), z0, z1, wand); });
    F.box(s * (e + 0.05), oben(e) - 0.1, -KT / 2 + 0.05, 0.14, 0.14, KT, rand, { bottom: true });
  }
  if (!lod) F.box(0, KF - 0.05, -KT / 2 - 0.8, 0.26, 0.14, KT - 1.3, rand, { bottom: true });
  for (const s of [-1, 1]) kirchenfenster(b, s * 2.5, 3.6, 1.6, 3.55);
  kirchenportal(b);
  taeuferbild(b, 9.1);
  kirchenuhr(b, 11.95, 1);
  glockenstuhl(b, 14.2);
  // der Chor: drei Seiten eines Achtecks, eigenes Dach mit Graten
  const [c, t1, t2] = [4.5, 2.1, KCHOR];
  const y0 = 8.75;
  const grund = q => [[c + q, 0], [c + q, -t1 - q * 0.4], [2.2 + q * 0.4, -t2 - q], [-2.2 - q * 0.4, -t2 - q], [-c - q, -t1 - q * 0.4], [-c - q, 0]].map(([x, z]) => [x, z - KT]);
  const [innen, aussen, spitze] = [grund(0), grund(0.4), [0, y0 + 0.03 + c + 0.4, -KT - 1.6]];
  for (let i = 0; i < 5; i++) {
    const [p, q] = [innen[i], innen[i + 1]];
    F.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], y0, q[1]], [p[0], y0, p[1]], wand);
    const [u, v] = [aussen[i], aussen[i + 1]];
    b.dach(() => { if (i === 0) F.quad([u[0], y0 + 0.03, u[1]], [v[0], y0 + 0.03, v[1]], spitze, [0, spitze[1], -KT], dach); else if (i === 4) F.quad([u[0], y0 + 0.03, u[1]], [v[0], y0 + 0.03, v[1]], [0, spitze[1], -KT], spitze, dach); else F.tri([u[0], y0 + 0.03, u[1]], [v[0], y0 + 0.03, v[1]], spitze, dach); });
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (i > 0 && i < 4) b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(p[1] - q[1], q[0] - p[0]), () => kirchenfenster(b, 0, 3.4, Math.min(1.3, l * 0.4), 3.6));
  }
  F.poly([...aussen].map(([x, z]) => [x, y0, z]), rand);
}
/** Der Turm des Doms: unten der glatte Schaft mit den Klangfenstern, darüber ein schmaleres Geschoss mit grauen Streifen, oben Laterne und grüne Haube. */
function domturm(b) {
  const { F, lod } = b;
  const { wand, lisene, blech, kupfer, laden, nische, gold } = KIRCHE;
  const rundum = (d, bau) => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; b.at(Math.sin(a) * d, 0, Math.cos(a) * d, a, bau); } };
  F.box(0, 0, 0, 6.4, 22, 6.4, wand, { skip: 'b' });
  rundum(3.2, () => {
    F.extrude([[-1.25, 17.1], [1.25, 17.1], [1.25, 19.6], [0.62, 20.25], [0, 19.7], [-0.62, 20.25], [-1.25, 19.6]], 0, 0.05, lisene, { caps: 'f' });
    for (const s of [-1, 1]) { F.extrude(arch(s * 0.52, 0.74, 17.35, 2.3, lod ? 5 : 10), 0.05, 0.062, laden, FLACH); if (!lod) for (let i = 0; i < 6; i++) F.box(s * 0.52, 17.5 + i * 0.32, 0.075, 0.7, 0.06, 0.06, lisene, { skip: 'k', bottom: true }); }
  });
  b.dach(() => { F.box(0, 22, 0, 6.9, 0.26, 6.9, blech, { bottom: true }); F.frust(0, 22.26, 0, 6.8, 6.8, 5, 5, 0.42, blech, { skip: 'b' }); });
  F.box(0, 22.5, 0, 4.9, 6.2, 4.9, wand, { skip: 'b' });
  rundum(2.45, () => {
    for (const s of [-1, 1]) { F.box(s * 1.72, 22.9, 0.04, 0.68, 5.8, 0.12, lisene, { skip: 'kb' }); F.box(s * 1.72, 22.62, 0.07, 0.84, 0.3, 0.2, blech, { skip: 'k' }); }
    F.extrude(arch(0, 2.05, 23.05, 5.2, lod ? 6 : 12), 0, 0.012, nische, FLACH);
    F.box(0, 22.95, 0.05, 2.15, 0.1, 0.14, blech, { skip: 'k', bottom: true });
    if (!lod) for (const s of [-1, 1]) F.box(s * 1.2, 27.2, 0.02, 0.36, 0.1, 0.08, blech, { skip: 'k', bottom: true });
    F.box(0, 28.35, 0.05, 4.98, 0.12, 0.16, blech, { skip: 'k', bottom: true });
  });
  b.dach(() => { F.box(0, 28.68, 0, 5.5, 0.34, 5.5, blech, { bottom: true }); F.frust(0, 29.02, 0, 5.4, 5.4, 2.3, 2.3, 0.45, blech, { skip: 'b' }); });
  F.box(0, 29.3, 0, 2.25, 0.75, 2.25, lisene, { skip: 'b' });
  F.box(0, 30.05, 0, 1.94, 1.65, 1.94, lisene, { skip: 'b' });
  rundum(0.97, () => { F.rect(0, 30.12, 0.012, 1.32, 1.25, laden); if (!lod) for (let i = 0; i < 4; i++) F.box(0, 30.24 + i * 0.3, 0.03, 1.3, 0.07, 0.06, lisene, { skip: 'k', bottom: true }); });
  b.dach(() => {
    F.box(0, 31.7, 0, 2.3, 0.16, 2.3, blech, { bottom: true });
    F.box(0, 31.86, 0, 2.1, 0.5, 2.1, lisene, { skip: 'b' });
    F.box(0, 32.36, 0, 2.36, 0.12, 2.36, blech, { bottom: true });
    F.lathe(0, 32.48, 0, dome(1.1, 1.05, lod ? 3 : 5), kupfer, { seg: lod ? 8 : 14 });
  });
  F.box(0, 33.48, 0, 0.26, 0.24, 0.26, gold, { bottom: true });
  F.rod([0, 33.7, 0], [0, 34.6, 0], 0.04, blech, { seg: 4, caps: true });
  F.rod([-0.3, 34.3, 0], [0.3, 34.3, 0], 0.04, blech, { seg: 4, caps: true });
}
export const johanneskircheFeldkirch = bauwerk(24.2, 27.4, 45.2, b => b.xf([2.75 * SK, 0, -0.42 * SK], [0, 0, 0], SK, () => {
  kirchenschiff(b);
  b.at(-8.45, 0, -17.35, 0, () => domturm(b));
}));
