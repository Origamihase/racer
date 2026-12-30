// Saarbrücken, der St. Johanner Markt, wie man ihn hinter dem Marktbrunnen sieht: das schmale weiße Haus mit dem flachen Dach, das
// blaugrüne, das weiße mit dem roten Dach und das gelbe Eckhaus mit den alten Steinfenstern und seinem hohen Giebel zur Gasse.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz, die Häuser stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { fenster, gaube, haus } from './ortsbild-goerlitz.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const S = 1.22;
const FARBE = {
  creme: mix(FASSADE.weiss, FASSADE.creme, 0.6), petrol: mix(mix(LACK.see, LACK.himmel, 0.4), FASSADE.anthrazit, 0.12), hell: mix(FASSADE.nebel, FASSADE.frost, 0.4), weiss: mix(FASSADE.weiss, FASSADE.frost, 0.4), gelb: mix(FASSADE.weiss, mix(LACK.sonne, LACK.ocker, 0.45), 0.34),
  stein: mix(FASSADE.blech, FASSADE.beton, 0.55), nut: mix(FASSADE.stahl, FASSADE.beton, 0.25), laden: mix(HOLZ.ochsenblut, HOLZ.dunkel, 0.5), feld: mix(HOLZ.ochsenblut, P.ink, 0.45), sims: mix(FASSADE.kiesel, FASSADE.weiss, 0.4), sockel: mix(HOLZ.teer, STEIN.bruch, 0.4),
  rotdach: mix(mix(DECKE.rot, DECKE.dunkelrot, 0.35), DECKE.braun, 0.55), braundach: mix(DECKE.schindel, P.ink, 0.42), dunkeldach: mix(DECKE.braun, P.ink, 0.42), schiefer: mix(DECKE.schiefer, P.ink, 0.25), wange: mix(FASSADE.anthrazit, HOLZ.schwarz, 0.45), rinne: mix(FASSADE.stahl, HOLZ.schwarz, 0.4), blech: mix(FASSADE.zink, FASSADE.blech, 0.4),
  holz: mix(HOLZ.dunkel, P.ink, 0.35), brett: mix(HOLZ.ochsenblut, P.ink, 0.5), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(DUNKEL, STEIN.bruch, 0.12), eisen: mix(P.darkMetal, P.ink, 0.4), stoff: mix(FASSADE.weiss, FASSADE.creme, 0.25), schrift: mix(P.ink, HOLZ.schwarz, 0.3),
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss: wo jedes Haus beginnt und endet -----------------------------------------------------------------------------
const [X0, X1, X2, X3, X4] = [-13.5, -8.1, -2.5, 4.7, 13.5];
const TIEF = 12.6;

/** Fenster mit einem Flügel, unten bei y: Holz, Scheibe und quer waagerechte Sprossen. */
function fluegel(b, x, y, w, h, quer = 2, z = 0.065) {
  const { F, G, lod } = b;
  F.rect(x, y, z, w, h, FARBE.holz);
  G.rect(x, y + 0.07, z + 0.015, w - 0.14, h - 0.14, FARBE.glas, { licht: b.brennt(x, y) });
  if (!lod) for (let i = 1; i <= quer; i++) F.rect(x, y + (h * i) / (quer + 1) - 0.025, z + 0.03, w - 0.1, 0.05, FARBE.holz);
}
/** Fensterladen aus zwei Feldern, im oberen eine kleine Raute. */
function laden(b, x, y, w, h) {
  const { F, lod } = b;
  F.box(x, y, 0.09, w, h, 0.07, FARBE.laden, { skip: 'k', bottom: true });
  if (lod) return;
  F.rect(x, y + 0.1, 0.14, w - 0.2, h * 0.56, FARBE.feld);
  F.rect(x, y + h * 0.7, 0.14, w - 0.2, h * 0.22, FARBE.feld);
  F.extrude(outward([[x, y + h * 0.74], [x + 0.05, y + h * 0.81], [x, y + h * 0.88], [x - 0.05, y + h * 0.81]]), 0.14, 0.155, FARBE.gelb, FLACH);
}
/** Markise ohne Aufschrift: schräges Tuch, vorn der kurze Volant, seitlich offen. */
function markise(b, x, w, y0, y1, vor) {
  b.at(x, 0, 0, Math.PI / 2, () => b.F.extrude(outward([[-0.02, y0], [-0.02, y0 - 0.07], [-vor, y1 - 0.24], [-vor - 0.05, y1 - 0.24], [-vor - 0.05, y1]]), -w / 2, w / 2, FARBE.stoff, { bottom: true }));
}

// ---- Das schmale weiße Haus mit dem flachen Dach -------------------------------------------------------------------------------------
function flachesHaus(b) {
  const { F, G, lod } = b;
  const { creme, sims, weiss, blech, tief, glas, rinne } = FARBE;
  const [r, H, T] = [(X1 - X0) / 2, 13, 11];
  b.at((X0 + X1) / 2, 0, 0, 0, () => {
    // die Front, die Rückwand und die Seiten, deren Oberkante nach hinten fällt
    F.rect(0, 0, 0, 2 * r, H - 0.3, creme);
    b.at(0, 0, -T, Math.PI, () => F.rect(0, 0, 0, 2 * r, H - 1.1, creme));
    for (const s of [-1, 1]) {
      const p = [[0, 0], [H - 0.02, 0], [H - 1.12, -T], [0, -T]].map(([y, z]) => [s * r, y, z]);
      F.poly(s > 0 ? p.reverse() : p, creme);
    }
    b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.34, H], [-0.34, H + 0.16], [T + 0.16, H - 0.96], [T + 0.16, H - 1.12]]), -r - 0.12, r + 0.1, blech, { bottom: true })));
    F.box(0, H - 0.42, 0.13, 2 * r - 0.02, 0.4, 0.26, sims, { skip: 'k', bottom: true });
    F.box(0, 10.62, 0.04, 2 * r - 0.02, 0.1, 0.1, sims, { skip: 'k', bottom: true });
    // je drei Fenster, die untersten beiden Reihen hoch und schmal; an der linken Seite geht es so weiter
    const reihen = (orte, w) => {
      for (const [y, h, quer] of [[10.95, 1.15, 1], [7.85, 1.75, 3], [4.75, 1.95, 3]]) for (const x of orte) {
        fenster(b, x, y, w, h, { holz: weiss, quer });
        F.box(x, y - 0.24, 0.07, w + 0.42, 0.17, 0.2, sims, { skip: 'k', bottom: true });
      }
    };
    reihen([-1.45, 0.05, 1.55], 0.86);
    b.at(-r, 0, -T / 2, -Math.PI / 2, () => reihen([4.2], 0.86));
    // der Laden: dunkle Scheiben über Eck, darüber die Markise
    F.box(0, 3.62, 0.05, 2 * r - 0.02, 0.14, 0.14, sims, { skip: 'k', bottom: true });
    F.rect(-0.22, 0.14, 0.02, 4.1, 3.18, tief);
    for (const x of [-1.55, -0.2, 1.15]) G.rect(x, 0.5, 0.035, 1.2, 2.55, glas, { licht: true });
    if (!lod) for (const x of [-0.88, 0.48]) F.box(x, 0.13, 0.05, 0.08, 3.09, 0.06, rinne, { skip: 'k' });
    F.box(0, 0, 0.03, 2 * r - 0.02, 0.14, 0.08, rinne, { skip: 'k' });
    markise(b, -0.2, 4.3, 3.5, 2.75, 1.35);
    // das Fallrohr an der Ecke zum blaugrünen Haus
    if (!lod) F.box(r - 0.16, 0.12, 0.1, 0.12, H - 0.54, 0.12, blech, { skip: 'kt' });
  });
}

// ---- Das blaugrüne Haus ----------------------------------------------------------------------------------------------------------------
function blaugruenesHaus(b) {
  const { F, G, lod } = b;
  const { petrol, weiss, sims, dunkeldach, blech, glas, tief, sockel, wange, rinne } = FARBE;
  haus(b, { x0: X1, x1: X2, traufe: 9.1, first: 14.8, wand: petrol, dach: dunkeldach, sims, rinne, tief: TIEF }, (r, y) => {
    for (const [q, h] of [[6.86, 1.2], [4.28, 1.42]]) for (const x of [-1.95, -0.42, 1.6]) {
      fenster(b, x, q, 0.72, h, { rahmen: weiss, rand: 0.18, holz: weiss });
      F.box(x, q - 0.27, 0.07, 1.16, 0.12, 0.14, weiss, { skip: 'k', bottom: true });
    }
    // der Laden: helles Blech als Vordach, darunter zwei Schaufenster und in der Mitte die Tür
    F.box(0, 3.4, 0.34, 2 * r - 0.06, 0.18, 0.64, blech, { skip: 'k', bottom: true });
    F.box(0, 0, 0.03, 2 * r - 0.02, 0.62, 0.08, sockel, { skip: 'k' });
    for (const [x, w] of [[-1.42, 1.72], [1.55, 1.95]]) {
      F.rect(x, 0.66, 0.02, w, 2.12, weiss);
      G.rect(x, 0.76, 0.035, w - 0.2, 1.92, glas, { licht: true });
    }
    F.box(0.08, 0.1, 0.02, 0.96, 2.68, 0.14, tief, { skip: 'k', bottom: true });
    G.rect(-0.12, 0.3, 0.1, 0.42, 2.3, glas, { licht: true });
    F.box(0.08, 0, 0.2, 1.2, 0.16, 0.36, sockel, { skip: 'k' });
    if (!lod) F.box(r - 0.12, 0.62, 0.08, 0.12, 8, 0.12, blech, { skip: 'k', bottom: true });
    // zwei weiße Gauben mit dunklen Wangen
    for (const x of [-1.15, 1.25]) weisseGaube(b, x, y(-0.55) + 0.02, -0.55, 1.05, 1.32, 0.36, wange, dunkeldach);
  });
}
/** Gaube wie auf dem Foto: vorn weiß mit einem Giebel aus hellen Brettern, an den Seiten dunkel verkleidet. */
function weisseGaube(b, x, y, z, w, h, giebel, wange, dach) {
  const { F, lod } = b;
  const { weiss, nut } = FARBE;
  gaube(b, x, y, z, w, h, { wand: wange, dach, giebel, holz: weiss });
  b.at(x, 0, z, 0, () => {
    // der weiße Rahmen um das Fenster und das Giebelfeld darüber
    for (const s of [-1, 1]) F.box(s * w * 0.42, y - 0.28, 0.06, w * 0.18, h + 0.18, 0.14, weiss, { skip: 'k', bottom: true });
    F.box(0, y - 0.04, 0.06, w * 0.66, 0.26, 0.14, weiss, { skip: 'klr', bottom: true });
    F.box(0, y + h - 0.24, 0.05, w * 0.66, 0.14, 0.12, weiss, { skip: 'klr', bottom: true });
    F.extrude([[-w / 2 - 0.2, y + h - 0.09], [w / 2 + 0.2, y + h - 0.09], [w / 2 + 0.2, y + h + 0.03], [0, y + h + 0.03 + giebel], [-w / 2 - 0.2, y + h + 0.03]], 0.1, 0.23, weiss, { caps: 'f', bottom: true });
    if (!lod) for (const s of [-0.28, 0, 0.28]) F.rect(s * w, y + h + 0.01, 0.235, 0.025, giebel * (0.86 - Math.abs(s) * 1.7), nut);
  });
}

// ---- Das weiße Haus mit dem roten Dach ---------------------------------------------------------------------------------------------------
function rotesDach(b) {
  const { F, G, lod } = b;
  const { hell, weiss, rotdach, wange, rinne, glas, tief, eisen, schiefer, sims, blech } = FARBE;
  haus(b, { x0: X2, x1: X3, traufe: 10.2, first: 17.3, wand: hell, dach: rotdach, sims: weiss, rinne, tief: TIEF }, (r, y) => {
    const k = (17.3 - 10.2) / (0.4 + TIEF / 2);
    F.box(0, 9.42, 0.05, 2 * r - 0.02, 0.36, 0.1, sims, { skip: 'k', bottom: true });
    for (const [q, h] of [[7.42, 1.6], [4.3, 1.78]]) for (const x of [-2.38, 0, 2.42]) {
      // zweifach abgesetzter Rahmen, darunter die kräftige Bank
      F.box(x, q - 0.12, 0.015, 1.62, h + 0.46, 0.05, weiss, { skip: 'k', bottom: true });
      fenster(b, x, q, 0.96, h, { rahmen: sims, rand: 0.09, holz: weiss, quer: 3 });
      F.box(x, q - 0.32, 0.09, 1.86, 0.2, 0.22, weiss, { skip: 'k', bottom: true });
      if (q > 5 || lod) continue;
      // unten das niedrige Ziergitter
      F.box(x, q + 0.42, 0.13, 0.94, 0.05, 0.04, FARBE.creme, { skip: 'k', bottom: true });
      for (let i = 0; i < 4; i++) F.extrude(circle(0.115, 6).map(([px, py]) => [x - 0.345 + i * 0.23 + px, q + 0.26 + py]), 0.11, 0.14, FARBE.creme, { holes: [circle(0.065, 6).map(([px, py]) => [x - 0.345 + i * 0.23 + px, q + 0.26 + py])], caps: 'f' });
    }
    // unten drei Schaufenster unter Bögen, davor die weiße Markise
    F.box(0, 3.78, 0.05, 2 * r - 0.02, 0.12, 0.16, weiss, { skip: 'k', bottom: true });
    for (const x of [-2.2, 0, 2.2]) {
      F.extrude(flachbogen(x, 1.9, 0, 3.25, 0.62, lod ? 4 : 8), 0, 0.02, tief, FLACH);
      G.extrude(flachbogen(x, 1.62, 0.45, 2.62, 0.5, lod ? 4 : 8), 0.02, 0.035, glas, { ...FLACH, licht: true });
      if (!lod) F.rect(x, 0.05, 0.05, 0.07, 3, eisen);
    }
    markise(b, 0, 6.5, 3.72, 2.62, 1.55);
    // weiße Kanten am Dach, rechts darunter die Schieferwand über dem Nachbarn
    for (const s of [-1, 1]) for (const hinten of [0, 1]) b.at(s * (r - 0.09), 0, hinten ? -TIEF : 0, hinten ? -Math.PI / 2 : Math.PI / 2, () => F.extrude([[-0.44, 10.2], [TIEF / 2, 17.3], [TIEF / 2, 17.46], [-0.44, 10.34]], -0.1, 0.1, weiss));
    b.at(r, 0, 0, Math.PI / 2, () => F.extrude(outward([[0.02, 8.6], [TIEF - 0.02, 8.6], [TIEF - 0.02, y(0) - 0.12], [TIEF / 2, 17.18], [0.02, y(0) - 0.12]]), 0.005, 0.03, schiefer, FLACH));
    // zwei hohe weiße Gauben, darüber zwei kleine dreieckige
    for (const x of [-1.6, 1.45]) weisseGaube(b, x, y(-0.5) + 0.02, -0.5, 1.4, 1.9, 0.52, wange, wange);
    for (const x of [-1.35, 1.2]) {
      const [q, z] = [y(-3.35), -3.35];
      b.at(x, 0, z, 0, () => {
        b.dach(() => F.extrude([[-0.62, q - 0.1], [0.62, q - 0.1], [0, q + 0.62]], -0.62 / k - 0.1, 0.3, blech, { bottom: true }));
        F.extrude([[-0.36, q + 0.02], [0.36, q + 0.02], [0, q + 0.44]], 0.3, 0.32, tief, FLACH);
      });
    }
    if (!lod) {
      F.box(0, y(0.05) + 0.02, 0.05, 2 * r - 0.5, 0.2, 0.03, blech, { bottom: true }); // das Schneefanggitter
      F.box(r - 0.12, 0, 0.1, 0.12, 9.75, 0.12, blech, { skip: 'k' });
    }
    F.box(1.9, 17.05, -TIEF / 2, 0.7, 0.65, 0.5, FARBE.sockel);
  });
}

// ---- Das gelbe Eckhaus -------------------------------------------------------------------------------------------------------------------
// Das Dach von der Seite: [z, y] der Oberkante, unten flacher, darüber steil bis zum First
const DACH = [[0.55, 9.32], [-1.5, 10.75], [-TIEF / 2, 16.3]];
const dachhoehe = z => { const t = z < -TIEF / 2 ? -TIEF - z : z; const [a, m, f] = DACH; return t > m[0] ? a[1] + ((a[0] - t) * (m[1] - a[1])) / (a[0] - m[0]) : m[1] + ((m[0] - t) * (f[1] - m[1])) / (m[0] - f[0]); };

function gelbesHaus(b) {
  const { F, G, lod } = b;
  const { gelb, stein, nut, braundach, brett, rinne, glas, tief, schrift, blech, holz } = FARBE;
  const r = (X4 - X3) / 2;
  const [vorn, hinten] = [DACH, DACH.map(([z, y]) => [-TIEF - z, y]).reverse()];
  const umriss = [[0, 0], [dachhoehe(0) - 0.04, 0], ...[...vorn.slice(1), ...hinten.slice(1, 2)].map(([z, y]) => [y - 0.04, z]), [dachhoehe(0) - 0.04, -TIEF], [0, -TIEF]];
  b.at((X3 + X4) / 2, 0, 0, 0, () => {
    F.rect(0, 0, 0, 2 * r, 9.3, gelb);
    b.at(0, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, 2 * r, 9.5, gelb));
    F.poly(umriss.map(([y, z]) => [r, y, z]).reverse(), gelb);
    const kante = [...vorn, ...hinten.slice(1)];
    b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([...kante.map(([z, y]) => [-z, y + 0.1]), ...[...kante].reverse().map(([z, y]) => [-z, y - 0.12])]), -r + 0.04, r + 0.13, braundach, { bottom: true })));
    // unter der Traufe das dunkelrote Brett und davor die Rinne
    F.box(0, 8.98, 0.24, 2 * r - 0.02, 0.32, 0.46, brett, { skip: 'k', bottom: true });
    F.box(0, 9.2, 0.62, 2 * r + 0.1, 0.13, 0.14, rinne, { bottom: true });

    /** Steinernes Gewände, unten bei y; tiefe Kante innen. */
    const gewaende = (x, y, w, h) => {
      F.box(x, y, 0.02, w, h, 0.06, stein, { skip: 'k', bottom: true });
      F.box(x, y, 0.06, w + 0.08, 0.13, 0.14, stein, { skip: 'k', bottom: true });
    };
    // links je ein dreiteiliges Fenster, rechts das zweiteilige mit dem Maßwerk
    for (const [q, h, hell] of [[6.72, 2.2, 1.46], [3.6, 2.4, 1.56]]) {
      gewaende(-2.55, q, 3.1, h);
      for (const i of [-1, 0, 1]) fluegel(b, -2.55 + i * 0.93, q + 0.24, 0.76, hell);
      F.rect(-2.55, q + 0.3 + hell, 0.058, 2.7, h - hell - 0.42, nut);
      for (const s of [-1, 1]) F.box(-2.55 + s * 0.465, q + 0.13, 0.05, 0.13, h - 0.2, 0.12, stein, { skip: 'kb' });
      gewaende(1.98, q, 2.16, h);
      for (const s of [-1, 1]) {
        fluegel(b, 1.98 + s * 0.45, q + 0.24, 0.66, hell - 0.16);
        masswerk(b, 1.98 + s * 0.46, q + hell + 0.14, h - hell - 0.18);
        laden(b, 1.98 + s * 1.2, q + 0.2, 0.7, hell - 0.08);
      }
      F.box(1.98, q + 0.13, 0.05, 0.13, h - 0.2, 0.12, stein, { skip: 'kb' });
    }
    // das Erdgeschoss: links der Eingang unter dem schwarzen Vordach, in der Mitte ein kleines Fenster, rechts die Glastür
    F.box(-3.05, 2.62, 0.3, 2.5, 0.42, 0.58, schrift, { skip: 'k', bottom: true });
    F.rect(-3.1, 0, 0.02, 1.7, 2.6, tief);
    G.rect(-3.1, 0.35, 0.035, 1.2, 1.95, glas, { licht: true });
    gewaende(-0.45, 0.8, 1.36, 1.72);
    fluegel(b, -0.45, 1, 1.06, 1.34, 1);
    F.box(1.98, 0, 0.02, 2.16, 2.75, 0.06, stein, { skip: 'kb' });
    for (const s of [-1, 1]) { F.rect(1.98 + s * 0.44, 0.05, 0.055, 0.8, 2.4, holz); G.rect(1.98 + s * 0.44, 0.35, 0.07, 0.6, 1.98, glas, { licht: true }); }
    if (!lod) F.box(-r + 0.12, 0, 0.1, 0.13, 8.98, 0.13, blech, { skip: 'kt' });

    // die Giebelseite zur Gasse: a = Abstand von der vorderen Ecke
    b.at(r, 0, 0, Math.PI / 2, () => {
      const [am, ein] = [a => a, (a, y, w, h, quer = 2) => { gewaende(a, y, w, h); fluegel(b, a, y + 0.2, w - 0.42, h - 0.38, quer); }];
      for (const y of [3.94, 6.66]) {
        ein(am(2.3), y, 1.4, 1.92);
        for (const s of [-1, 1]) laden(b, 2.3 + s * 0.86, y + 0.12, 0.58, 1.68);
      }
      ein(4, 9.75, 1.22, 1.8);
      ein(TIEF / 2, 11.95, 0.92, 1.36, 1);
      ein(7.45, 3.8, 1.24, 1.82);
      ein(9.2, 3.8, 1.1, 1.75);
      ein(9.2, 6.7, 1.3, 1.62);
      ein(10.75, 6.7, 0.7, 1.5, 1);
      ein(8.6, 9.8, 0.68, 1.45, 1);
      ein(7.45, 1.2, 1.28, 1.6);
      // im zweiten Stock eines mit flachem Bogen
      F.extrude(flachbogen(7.45, 0.98, 6.64, 1.55, 0.2, lod ? 3 : 6), 0, 0.05, stein, { caps: 'f', bottom: true });
      F.extrude(flachbogen(7.45, 0.6, 6.84, 1.18, 0.14, lod ? 3 : 6), 0.05, 0.065, holz, FLACH);
      G.extrude(flachbogen(7.45, 0.46, 6.91, 1.03, 0.1, lod ? 3 : 6), 0.065, 0.08, glas, { ...FLACH, licht: b.brennt(7, 6) });
      // unten die zweiflüglige Glastür
      F.box(2.3, 0, 0.02, 1.76, 2.82, 0.06, stein, { skip: 'kb' });
      for (const s of [-1, 1]) { F.rect(2.3 + s * 0.35, 0.05, 0.055, 0.64, 2.5, nut); G.rect(2.3 + s * 0.35, 0.3, 0.07, 0.46, 2.12, glas, { licht: true }); }
      // ganz oben das runde Loch mit dem Stern
      const [m, o] = [TIEF / 2, 14.32];
      F.extrude(circle(0.3, lod ? 6 : 12).map(([px, py]) => [m + px, o + py]), 0, 0.05, stein, { caps: 'f' });
      F.extrude(Array.from({ length: 12 }, (_, i) => { const [t, q] = [(i * Math.PI) / 6, i % 2 ? 0.09 : 0.2]; return [m + q * Math.cos(t), o + q * Math.sin(t)]; }), 0.05, 0.062, tief, FLACH);
    });
    // eine Gaube mit hölzerner Front und kleinem Giebel, darüber die ganz kleine, auf dem First Rohr und Lüfter aus Blech
    const [gz, kz] = [-1.05, -3.4];
    gaube(b, -2, dachhoehe(gz) + 0.06, gz, 1.2, 1.3, { wand: gelb, dach: braundach, giebel: 0.55 });
    b.at(-2, 0, gz, 0, () => {
      F.box(0, dachhoehe(gz) - 0.1, 0.05, 1.22, 1.46, 0.09, holz, { skip: 'k', bottom: true });
      G.rect(-0.21, dachhoehe(gz) + 0.36, 0.105, 0.34, 0.8, glas, { licht: true });
      G.rect(0.21, dachhoehe(gz) + 0.36, 0.105, 0.34, 0.8, glas, { licht: true });
    });
    b.at(-2.1, 0, kz, 0, () => {
      const q = dachhoehe(kz);
      F.box(0, q - 0.1, -0.5, 0.72, 0.62, 1, gelb, { skip: 'kbt' });
      F.rect(0, q + 0.14, 0.012, 0.5, 0.36, tief);
      b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.25, q + 0.46], [-0.25, q + 0.56], [1.5, q + 1.14], [1.5, q + 1.02]]), -0.48, 0.48, braundach, { bottom: true })));
    });
    if (!lod) {
      F.cyl(-3.75, 15.9, -TIEF / 2 + 0.3, 0.16, 0.16, 1.35, blech, { seg: 7 });
      F.cyl(-3.75, 17.22, -TIEF / 2 + 0.3, 0.22, 0.12, 0.2, blech, { seg: 7, bottom: true });
      F.box(-2.75, 15.95, -TIEF / 2 + 0.2, 0.6, 0.72, 0.6, blech);
      F.box(-2.75, 16.67, -TIEF / 2 + 0.2, 0.96, 0.2, 0.96, blech, { bottom: true });
    }
  });
}
/** Das Maßwerk über einem Licht: ein dunkler Kleeblattbogen in der hellen Steinplatte. */
function masswerk(b, x, y, h) {
  const { F, lod } = b;
  const { stein, nut } = FARBE;
  F.extrude(arch(x, 0.78, y, h, lod ? 4 : 8), 0.05, 0.062, nut, FLACH);
  if (lod) return;
  F.extrude(arch(x, 0.5, y - 0.02, h - 0.2, 6), 0.062, 0.1, stein, { caps: 'f' });
  for (const s of [-1, 1]) F.extrude(circle(0.085, 6).map(([px, py]) => [x + s * 0.24 + px, y + h * 0.42 + py]), 0.062, 0.1, stein, { caps: 'f' });
}

/** Die Laterne vor dem gelben Haus: ein Mast, oben zwei Bögen, daran die Glocken. */
function laterne(b, x, z) {
  const { F, G, lod } = b;
  const { eisen } = FARBE;
  b.at(x, 0, z, 0, () => {
    F.cyl(0, 0, 0, 0.13, 0.1, 0.7, eisen, { seg: 6 });
    F.cyl(0, 0.68, 0, 0.065, 0.055, 3.6, eisen, { seg: 6 });
    for (const s of [-1, 1]) {
      const n = lod ? 3 : 7;
      const bogen = Array.from({ length: n + 1 }, (_, i) => { const t = (Math.PI * i) / n; return [s * (0.44 - 0.44 * Math.cos(t)), 4.2 + 0.52 * Math.sin(t), 0]; });
      for (let i = 0; i < n; i++) F.rod(bogen[i], bogen[i + 1], 0.045, eisen, { seg: 4, caps: true });
      b.at(s * 0.88, 0, 0, 0, () => {
        loft(F, [[ngon(lod ? 5 : 8, 0.34), 3.62], [ngon(lod ? 5 : 8, 0.26), 3.78], [ngon(lod ? 5 : 8, 0.09), 4.08], [ngon(lod ? 5 : 8, 0.05), 4.24]], eisen, { bottom: true });
        G.cyl(0, 3.52, 0, 0.12, 0.2, 0.11, FASSADE.licht, { seg: 6, licht: true, bottom: true });
      });
    }
  });
}

export const marktSaarbruecken = bauwerk(33.6, 15.8, 22, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  flachesHaus(b);
  blaugruenesHaus(b);
  rotesDach(b);
  gelbesHaus(b);
  laterne(b, X3 + 4.1, 1.75);
}));
