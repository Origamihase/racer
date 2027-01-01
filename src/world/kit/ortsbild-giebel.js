// Drei Giebel, vor denen in echt der Brunnen steht, den das Spiel schon hat: das Kornhaus am Münsterplatz in Freiburg, das Alte Rathaus
// am Marktplatz in Darmstadt und das Rathaus in Bad Hersfeld mit der Stadtkirche dahinter.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch, archWin, clock } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { achteck } from './ortsbild-kirchen.js';
import { DUNKEL, loch } from './ortsbild-grossstadt.js';
import { ringUhr } from './ortsbild-plaetze.js';
import { kreuzfenster } from './ortsbild-schauseiten.js';

const TAU = Math.PI * 2;

/** Die rechte Hälfte eines Umrisses von unten nach oben, gespiegelt zum ganzen. */
export const ganz = rand => [...rand, ...rand.filter(([x]) => x > 0).map(([x, y]) => [-x, y]).reverse()];

/** Der Linienzug pts um weit nach innen versetzt. Innen liegt links von der Laufrichtung, die beiden Enden bleiben auf ihrer Höhe. */
export function versetzt(pts, weit) {
  const quer = pts.slice(1).map(([x, y], i) => {
    const [dx, dy] = [x - pts[i][0], y - pts[i][1]];
    const l = Math.hypot(dx, dy);
    return [-dy / l, dx / l];
  });
  return pts.map(([x, y], i) => {
    if (!i || i === pts.length - 1) return [x + (i ? 1 : -1) * weit, y];
    const [[ax, ay], [bx, by]] = [quer[i - 1], quer[i]];
    const f = weit / Math.max(0.55, 1 + ax * bx + ay * by);
    return [x + (ax + bx) * f, y + (ay + by) * f];
  });
}

/** Giebelwand mit steinerner Einfassung: rand ist die rechte Hälfte des Umrisses, dick liegt hinter der Wandebene. */
export function giebelwand(b, rand, { dick = 0.6, breit = 0.3, vor = 0.07, wand, stein }) {
  const pts = ganz(rand);
  b.F.extrude(versetzt(pts, breit / 2), -dick, 0, wand);
  // (sie beginnt 1 cm tiefer als die Wand: Beide Unterseiten lägen sonst in einer Ebene und flimmerten)
  const fuss = pts.map(([x, y], i) => [x, i && i < pts.length - 1 ? y : y - 0.01]);
  b.F.extrude([...fuss, ...versetzt(fuss, breit).reverse()], -dick - 0.05, vor, stein);
}

/** Spitze aus Stein: Würfel, darauf eine schlanke Pyramide. */
function pyramide(b, x, y, z, w, h, farbe) {
  b.F.box(x, y, z, w * 1.25, h * 0.24, w * 1.25, farbe, { skip: 'b' });
  b.F.frust(x, y + h * 0.24, z, w, w, 0.03, 0.03, h * 0.76, farbe);
}

/** Eckquader: im Wechsel lange und kurze Steine, von der Ecke x nach innen (s = Seite). */
function eckquader(b, x, s, h, farbe, lang = 0.95, hoch = 0.62) {
  const n = Math.floor(h / hoch);
  if (b.lod) { b.F.box(x - s * lang * 0.36, 0.05, 0.02, lang * 0.75, h - 0.05, 0.1, farbe, { skip: 'k' }); return; }
  for (let i = 0; i < n; i++) {
    const w = i % 2 ? lang * 0.62 : lang;
    b.F.box(x - (s * w) / 2 + s * 0.02, 0.05 + (i * (h - 0.05)) / n, 0.02, w, (h - 0.05) / n - 0.012, 0.1, farbe, { skip: 'k' });
  }
}

// Freiburg, das Kornhaus am Münsterplatz, von Norden über den Fischbrunnen gesehen: der helle Staffelgiebel mit roten Kanten, links über
// die Gasse der Bau mit den Lauben, rechts das Haus mit den grünen Läden und das ockergelbe daneben. Fast in echter Größe.
// Schriftzüge, Schirme und Tische fehlen, das lange Dach nach hinten ist gekürzt.
const FREIBURG = { wand: FASSADE.weiss, rot: mix(FASSADE.ziegel, FASSADE.rosenstein, 0.42), dach: mix(DECKE.braun, DECKE.pech, 0.55), putz: mix(FASSADE.rosenstein, FASSADE.sand, 0.45), rahmen: mix(FASSADE.dunkelrot, FASSADE.nussbaum, 0.35), laden: P.fir, ocker: mix(STEIN.gelbsand, FASSADE.licht, 0.25) };
export const kornhausFreiburg = bauwerk(42, 15.5, 23.2, b => {
  const { F, G, lod } = b;
  const { wand, rot, dach, putz, rahmen, laden, ocker } = FREIBURG;
  const n = lod ? 4 : 8;
  const zug = { g: [0.97, 1.04] };

  // Das Kornhaus
  b.at(0.45, 0, -0.3, 0, () => {
    const [r, tief] = [7.75, 14.6];
    const stufen = [[r, 9.7], [r, 11.2], [6.75, 11.2], [6.75, 12.9], [5.72, 12.9], [5.72, 14.65], [4.75, 14.65], [4.75, 16.4], [3.73, 16.4], [3.73, 18.05], [2.67, 18.05], [2.67, 19.6], [1.65, 19.6], [1.65, 21]];
    const tore = [-3.95, -0.05, 3.85];
    // Erdgeschoss und Obergeschoss, die drei Spitzbögen sind durch die Wand gebrochen
    F.extrude([[-r, 0], [r, 0], [r, 9.7], [-r, 9.7]], -0.7, 0, wand, { holes: tore.map(x => arch(x, 2.7, 0, 4.3, n, true)), caps: 'f', ...zug });
    F.box(0, 0, -tief / 2 - 0.35, 2 * r, 9.7, tief - 0.7, wand, { ...zug, skip: 'tb' });
    for (const x of tore) {
      F.extrude(arch(x, 3.35, 0, 4.72, n, true), 0, 0.07, rot, { caps: 'f', holes: [arch(x, 2.7, 0, 4.3, n, true)] });
      b.at(0, 0, -0.66, 0, () => {
        loch(b, x, 0, 2.7, 4.3, true, P.glassDark);
        F.box(x, 2.45, 0.05, 2.7, 0.16, 0.1, FASSADE.nebel, { skip: 'k' });
        if (!lod) for (const d of [-0.68, 0, 0.68]) G.rect(x + d, 0, 0.05, 0.1, 2.5, FASSADE.nebel);
      });
    }
    b.dach(() => b.gable(0, 9.72, -tief / 2 - 0.3, 2 * r, tief - 0.7, 9.9, dach, { axis: 'z', og: 0, oe: 0.3, giebel: wand })); // (so breit wie das Haus, schmaler kam die Wand aus den Ziegeln)
    giebelwand(b, stufen, { dick: 0.7, breit: 0.3, vor: 0.09, wand, stein: rot });
    F.box(0, 20.9, -0.3, 0.95, 0.5, 0.95, rot, { skip: 'b' });
    F.frust(0, 21.4, -0.3, 0.8, 0.8, 0.56, 0.56, 1.05, rot, { skip: 'b' });
    F.frust(0, 22.45, -0.3, 0.72, 0.72, 0.2, 0.2, 0.7, rot);
    // Gurte: unten durchgehend, oben in der Mitte höher als an den Seiten
    F.box(0, 6.3, 0.03, 2 * r + 0.1, 0.24, 0.2, rot, { skip: 'k' });
    F.box(0, 10.75, 0.03, 10.6, 0.22, 0.2, rot, { skip: 'k' });
    for (const s of [-1, 1]) {
      F.box(s * 6.6, 9.62, 0.03, 2.4, 0.22, 0.2, rot, { skip: 'k' });
      F.box(s * 5.3, 9.68, 0.03, 0.24, 1.25, 0.18, rot, { skip: 'k' });
      eckquader(b, s * r, s, 9.6, rot, 1.5, 0.78);
    }
    const licht = (x, j) => b.brennt(x, j);
    // drei Fenster mit Steinkreuz, die mittlere Bahn höher
    for (const x of [-3.95, -0.05, 3.85]) {
      F.box(x, 6.62, 0.04, 2.5, 2.05, 0.09, rot, { skip: 'k' });
      F.box(x, 8.6, 0.04, 1.1, 0.4, 0.09, rot, { skip: 'k' });
      for (const d of [-0.76, 0, 0.76]) for (const [y, h] of [[6.85, 0.9], [7.92, d ? 0.55 : 0.85]]) G.rect(x + d, y, 0.1, 0.56, h, P.glassDark, { licht: licht(x, 1) });
    }
    const paar = (x, y, h, j) => { F.box(x, y - 0.2, 0.04, 1.95, h + 0.4, 0.09, rot, { skip: 'k' }); for (const d of [-0.38, 0.38]) G.rect(x + d, y, 0.1, 0.58, h, P.glassDark, { licht: licht(x, j) }); };
    for (const s of [-1, 1]) { paar(s * 3.15 - 0.05, 11.2, 1.35, 2); paar(s * 2.35 - 0.05, 14.2, 1.3, 3); paar(s * 1.07 - 0.05, 16.75, 1.2, 4); }
    for (const [y, h, j] of [[10.35, 2.05, 2], [13.55, 1.9, 3]]) archWin(b, -0.05, y, 1.15, h, { frame: rot, pane: P.glassDark, fw: 0.3, licht: licht(0, j), cross: 0 });
    F.box(-0.05, 18.42, 0.04, 1.1, 1.65, 0.09, rot, { skip: 'k' });
    G.rect(-0.05, 18.62, 0.1, 0.68, 1.22, P.glassDark, { licht: licht(0, 5) });
    // die Seite zur Gasse
    b.at(-r, 0, -tief / 2, -Math.PI / 2, () => { for (let i = 0; i < 5; i++) for (const y of [0.9, 4, 7]) kreuzfenster(b, (i - 2) * 2.7, y, 1.25, 1.6, 2, [], FASSADE.kiesel, { licht: b.brennt(i, y) }); });
  });

  // Links über die Gasse: der Bau mit den Lauben
  b.at(-15.25, 0, -0.6, 0, () => {
    const [w, h, tief] = [11.5, 10.6, 10.5];
    const boegen = [-3.75, 0, 3.75];
    const laube = x => [[x - 1.5, 0], [x + 1.5, 0], [x + 1.5, 2.2], [x + 1.15, 2.75], [x + 0.6, 3.02], [x, 3.12], [x - 0.6, 3.02], [x - 1.15, 2.75], [x - 1.5, 2.2]];
    const oben = h + 0.18; // (bis zum Fuß des Giebels, das Gesims endet darunter)
    F.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, oben], [-w / 2, oben]], -0.6, 0, putz, { holes: boegen.map(laube), caps: 'f', ...zug });
    F.box(0, 3.5, -tief / 2 - 0.3, w, oben - 3.5, tief - 0.6, putz, { ...zug, skip: 't' });
    F.box(0, 0, -tief / 2 - 1.5, w - 0.02, 3.5, tief - 3, mix(putz, FASSADE.nussbaum, 0.3), { skip: 'tb' });
    for (const s of [-1, 1]) F.box(s * (w / 2 - 0.3), 0, -1.8, 0.6, 3.5, 2.4, putz, { skip: 'tb' });
    if (!lod) for (const x of boegen) b.at(0, 0, -2.98, 0, () => { F.box(x, 0, 0, 1.5, 2.4, 0.1, rahmen, { skip: 'kb' }); G.rect(x, 0.5, 0.06, 1.1, 1.7, P.glassDark, { licht: b.brennt(x, 0) }); });
    for (const x of boegen) for (const d of [-0.86, 0.86]) for (const [y, j] of [[4.35, 1], [7.85, 2]]) kreuzfenster(b, x + d, y, 0.95, 1.75, 2, [1.1], rahmen, { rand: 0.13, licht: b.brennt(x + d, j) });
    F.box(0, h - 0.28, -tief / 2 + 0.05, w + 0.35, 0.3, tief + 0.35, rahmen);
    b.dach(() => b.gable(0, oben, -tief / 2, w, tief, 4.3, dach, { axis: 'x', og: 0.2, oe: 0.35, giebel: putz }));
    for (const x of boegen) b.at(x, h + 1.05, -1.15, 0, () => {
      F.box(0, 0, -0.55, 1.2, 0.75, 1.5, dach, { skip: 'b' });
      G.rect(0, 0.18, 0.21, 0.8, 0.42, P.glassDark);
      b.dach(() => F.box(0, 0.75, -0.45, 1.5, 0.1, 1.9, dach));
    });
    b.at(w / 2, 0, -tief / 2, Math.PI / 2, () => { for (const x of [-3, 0, 3]) for (const y of [4.35, 7.85]) kreuzfenster(b, x, y, 0.95, 1.75, 2, [1.1], rahmen, { rand: 0.13, licht: b.brennt(x, y) }); });
  });

  // Rechts daneben: weiß mit grünen Läden, dann ockergelb
  for (const [x0, w, h, first, farbe, art] of [[12.42, 8.2, 10, 5.6, FASSADE.creme, 'gruen'], [18.82, 4.36, 9.8, 5.9, ocker, 'ocker']]) b.at(x0, 0, art === 'gruen' ? -0.75 : -0.9, 0, () => {
    const tief = 11;
    F.box(0, 0, -tief / 2, w, h + 0.2, tief, farbe, { ...zug, skip: 'tb' });
    F.box(0, h - 0.28, -tief / 2, w - 0.3, 0.24, tief + 0.5, dach);
    b.dach(() => b.gable(0, h + 0.2, -tief / 2, w, tief, first, dach, { axis: 'x', og: 0.05, oe: 0.4, giebel: farbe }));
    const achsen = art === 'gruen' ? [-2.7, 0, 2.7] : [-1.05, 1.05];
    for (const x of achsen) {
      for (const [y, j] of [[3.55, 1], [6, 2], [8.05, 3]]) {
        if (art === 'gruen') {
          kreuzfenster(b, x, y, 1.35, 1.35, 2, [0.85], FASSADE.weiss, { rand: 0.08, licht: b.brennt(x, j) });
          for (const s of [-1, 1]) F.box(x + s * 1.05, y - 0.06, 0.05, 0.5, 1.47, 0.09, laden, { skip: 'k' });
        } else kreuzfenster(b, x, y, 1.2, 1.3, 2, [], rot, { rand: 0.13, licht: b.brennt(x, j) });
      }
      const m = art === 'gruen' ? P.walnut : rot;
      F.extrude(arch(x, 1.65, 0, 2.65, n), 0, 0.06, m, { caps: 'f' });
      b.at(0, 0, 0.055, 0, () => loch(b, x, 0, 1.35, 2.45, false, P.glassDark));
      for (const [y, z] of lod ? [[h + 1, -1.3]] : [[h + 1, -1.3], [h + 3, -3.1]]) b.at(x, y, z, 0, () => {
        F.box(0, 0, -0.5, 0.9, 0.95, 1.5, dach, { skip: 'b' });
        G.rect(0, 0.2, 0.26, 0.62, 0.62, FASSADE.weiss); G.rect(0, 0.26, 0.275, 0.5, 0.5, P.glassDark, { licht: b.brennt(x, 4) });
        b.dach(() => F.box(0, 0.95, -0.42, 1.2, 0.1, 1.95, dach));
      });
    }
    if (art === 'gruen') F.box(w / 2 - 0.5, h + first - 1.2, -tief / 2 + 0.4, 0.95, 2.6, 0.8, FASSADE.ziegelrot);
    if (art === 'ocker') b.at(w / 2, 0, -tief / 2, Math.PI / 2, () => { for (const x of [-3.2, 0, 3.2]) for (const y of [3.55, 6, 8.05]) kreuzfenster(b, x, y, 1, 1.3, 2, [], rot, { rand: 0.13, licht: b.brennt(x, y) }); });
  });
});

// Darmstadt, das Alte Rathaus am Marktplatz, von Norden über den Brunnen mit dem Obelisken gesehen: weiß mit Kanten aus rotem Sandstein,
// geschweifte Giebel vorne und an beiden Seiten, links der Treppenturm mit der Uhr, auf dem Dach der Glockenturm. Fast in echter Größe.
// Die Blumenkästen fehlen (sie blühen nur im Sommer), vom Schmuck am Portal sind Säulen, Fenster und Aufsatz da.
const DARMSTADT = { wand: FASSADE.weiss, rot: mix(FASSADE.ziegelrot, FASSADE.rosenstein, 0.32), portal: mix(FASSADE.dunkelrot, FASSADE.ziegel, 0.3), dach: mix(DECKE.schiefer, DECKE.pech, 0.35) };
export const rathausDarmstadt = bauwerk(31, 14.6, 20.2, b => {
  const { F, G, lod } = b;
  const { wand, rot, portal, dach } = DARMSTADT;
  const zug = { g: [0.97, 1.04] };
  const n = lod ? 5 : 10;
  const [zf, tief, traufe] = [-2.2, 12.2, 9.3];
  const zm = zf - tief / 2;
  const fenster = (x, y, w, h, j) => kreuzfenster(b, x, y, w, h, 2, [h * 0.62], rot, { rand: 0.15, licht: b.brennt(x, j) });
  /** Der Giebel über dem Hauptgesims: Voluten, zwei Gesimse, oben die Halbkreisform mit Rundloch, Aufsatz und Spitzen. fx streckt ihn in die Breite. */
  const giebel = (fx = 1, dy = 0) => {
    const rand = [[4.95, 9.55], [4.98, 10.1], [4.68, 10.75], [4.2, 11.4], [3.98, 12.2], [4.3, 12.35], [4.42, 13.05], [3.95, 12.88], [3.25, 13], [2.6, 13.5], [2.12, 14.05], [1.95, 14.4], [2.18, 14.5], [2.08, 15], [1.72, 15.5], [1.2, 15.85], [0.7, 16], [0.62, 16.45], [0.9, 16.6], [0, 17.25]].map(([x, y]) => [x * fx, y + dy]);
    giebelwand(b, rand, { dick: 0.6, breit: 0.26, vor: 0.08, wand, stein: rot });
    for (const [y, w] of [[12.2, 8.7], [14.32, 4.35], [16.42, 1.75]]) F.box(0, y + dy, 0.02, w * fx, 0.22, 0.3, rot, { skip: 'k' });
    for (const s of [-1, 1]) {
      F.box(s * 3.72 * fx, 9.55 + dy, 0.03, 0.36, 2.7, 0.14, rot, { skip: 'k' });
      pyramide(b, s * 3.7 * fx, 12.9 + dy, -0.28, 0.34, 1.7, rot);
      if (!lod) { b.at(s * 4.62 * fx, 10.02 + dy, 0, 0, () => F.disc(0, 0, 0.09, 0.32, rot, { seg: 12 })); b.at(s * 4.12 * fx, 12.66 + dy, 0, 0, () => F.disc(0, 0, 0.1, 0.2, rot, { seg: 10 })); }
    }
    pyramide(b, 0, 17 + dy, -0.28, 0.32, 1.5, rot);
    F.disc(0, 15.3 + dy, 0.03, 0.42, rot, { seg: lod ? 8 : 16 });
    F.disc(0, 15.3 + dy, 0.045, 0.25, DUNKEL, { seg: lod ? 8 : 14 });
  };

  // Baukörper und Dach
  F.box(0, 0, zm, 29.6, traufe, tief, wand, { ...zug, skip: 'tb' });
  F.box(0, traufe - 0.06, zm, 30.1, 0.36, tief + 0.5, rot);
  b.dach(() => b.gable(0, traufe + 0.3, zm, 28.9, tief - 0.3, 5.7, dach, { axis: 'x', og: 0, oe: 0.3, giebel: wand }));

  b.at(0, 0, zf, 0, () => {
    // rechter Giebel und der linke hinter dem Turm, jeder mit eigenem Dach
    for (const x of [8.8, -9.75]) {
      b.dach(() => b.gable(x, traufe + 0.3, -3.1, 7.7, 5, 5.3, dach, { axis: 'z', og: 0, oe: 0.05, giebel: wand }));
      b.at(x, 0, 0, 0, () => giebel());
      F.box(x, 9.55, 0.03, 0.34, 2.7, 0.13, x > 0 ? rot : wand, { skip: 'k' });
    }
    for (const x of [6.95, 10.65]) fenster(x, 10.35, 1.45, 1.35, 3);
    fenster(-12.05, 10.35, 1.35, 1.35, 3);
    G.rect(-10.55, 12.75, 0.02, 1, 0.75, rot); G.rect(-10.55, 12.87, 0.035, 0.8, 0.5, P.glassDark);
    // Fensterreihen
    for (const x of [-4.3, -0.6, 3.1, 7, 10.85]) { fenster(x, 6.75, 1.55, 1.75, 2); if (x !== 3.1) fenster(x, 3.45, 1.55, 1.75, 1); }
    for (const x of [-4.3, -0.6, 7]) fenster(x, 0.75, 1.4, 1.6, 0);
    fenster(-12.3, 6.6, 1.55, 1.6, 2); fenster(-11.75, 3.2, 1.5, 1.75, 1); fenster(-12.2, 0.75, 1.1, 1.5, 0);
    // der Bogen rechts außen
    F.extrude(arch(11.9, 3.05, 0, 2.35, n), 0, 0.05, FASSADE.kiesel, { caps: 'f' });
    b.at(0, 0, 0.045, 0, () => loch(b, 11.9, 0, 2.6, 2.12));
    // Das Portal: Säulenpaare, Gebälk, darüber das Fenster mit Voluten und Dreiecksgiebel
    b.at(3.1, 0, 0, 0, () => {
      F.box(0, 0, 0.1, 4.2, 3, 0.24, portal, { skip: 'kb' });
      b.at(0, 0, 0.215, 0, () => { F.extrude(arch(0, 2.35, 0, 2.6, n), 0, 0.06, rot, { caps: 'f' }); b.at(0, 0, 0.055, 0, () => loch(b, 0, 0, 1.8, 2.3)); });
      for (const s of [-1, 1]) for (const d of lod ? [1.7] : [1.42, 1.86]) { F.box(s * d, 0, 0.36, 0.38, 0.6, 0.38, portal, { skip: 'kb' }); F.cyl(s * d, 0.6, 0.36, 0.14, 0.12, 2.2, rot, { seg: 8, top: false }); }
      F.box(0, 2.78, 0.3, 4.6, 0.5, 0.62, portal);
      F.box(0, 3.26, 0.34, 4.8, 0.14, 0.76, rot);
      const auf = [[1.75, 3.4], [1.7, 3.75], [1.32, 4.1], [1.25, 5.15], [1.5, 5.2], [1.5, 5.4], [0, 6.25]];
      F.extrude(ganz(auf), -0.05, 0.2, portal, { caps: 'f' });
      b.at(0, 0, 0.195, 0, () => kreuzfenster(b, 0, 3.55, 1.45, 1.5, 2, [0.95], rot, { rand: 0.12, licht: b.brennt(3, 1) }));
      F.box(0, 5.12, 0.24, 2.95, 0.16, 0.3, rot, { skip: 'k' });
      for (const s of [-1, 1]) pyramide(b, s * 2, 3.4, 0.3, 0.24, 1.15, rot);
      pyramide(b, 0, 6.1, 0.08, 0.2, 0.75, rot);
    });
    // Dachgauben
    for (const x of [-3.4, -0.4, 2.6]) b.at(x, 10.55, -0.95, 0, () => {
      F.box(0, 0, -0.5, 0.85, 1.05, 1.3, dach, { skip: 'b' });
      G.rect(0, 0.18, 0.16, 0.58, 0.72, FASSADE.kiesel); G.rect(0, 0.24, 0.175, 0.44, 0.6, P.glassDark);
      b.dach(() => F.frust(0, 1.05, -0.45, 1.15, 1.6, 0.1, 0.9, 0.45, dach));
    });
  });

  // Der Treppenturm mit der Uhr
  b.at(-7.8, 0, -0.35, 0, () => {
    const [w, t] = [5.4, 4.6];
    F.box(0, 0, -t / 2, w, 11.75, t, wand, { ...zug, skip: 'tb' });
    F.box(0, 11.62, -t / 2, w + 0.45, 0.3, t + 0.45, rot);
    F.box(0, traufe - 0.05, 0.02, w + 0.14, 0.26, 0.18, rot, { skip: 'k' });
    for (const s of [-1, 1]) F.box((s * w) / 2, traufe - 0.05, -0.92, 0.16, 0.26, 1.82, rot, { skip: 'k' });
    b.dach(() => b.gable(0, 11.9, -3.6, w - 0.5, 6.4, 3.2, dach, { axis: 'z', og: 0, oe: 0.15, giebel: wand }));
    giebelwand(b, [[2.62, 11.9], [2.5, 12.3], [1.95, 12.75], [1.55, 13.3], [1.5, 14.1], [1.85, 14.2], [1.8, 14.42], [1.3, 14.6], [0.92, 15], [0.9, 15.25], [1.02, 15.35], [0.92, 15.75], [0.55, 16.05], [0, 16.2]], { dick: 0.5, breit: 0.24, vor: 0.08, wand, stein: rot });
    F.box(0, 14.12, 0.02, 3.7, 0.2, 0.28, rot, { skip: 'k' });
    F.box(0, 15.2, 0.02, 2, 0.14, 0.26, rot, { skip: 'k' });
    for (const s of [-1, 1]) pyramide(b, s * 1.62, 14.42, -0.22, 0.24, 0.9, rot);
    pyramide(b, 0, 16.05, -0.22, 0.24, 1.05, rot);
    ringUhr(b, 0, 13.1, 0.72, wand);
    fenster(0, 9.85, 1.5, 1.4, 3); fenster(0, 5.3, 1.45, 1.55, 2); fenster(0, 2.95, 1.4, 1.35, 1);
    // die Tür mit Gewände und Gesims
    F.box(-0.4, 0, 0.06, 2.1, 2.55, 0.16, mix(rot, FASSADE.sandstein, 0.5), { skip: 'kb' });
    F.box(-0.4, 2.5, 0.14, 2.4, 0.2, 0.36, rot, { skip: 'k' });
    G.rect(-0.4, 0, 0.15, 1.2, 2.1, P.walnut);
    for (const s of [-1, 1]) b.at((s * w) / 2, 0, -0.95, (s * Math.PI) / 2, () => { for (const y of [5.3, 9.85]) kreuzfenster(b, 0, y, 0.6, 1.35, 1, [0.8], rot, { rand: 0.12, licht: b.brennt(s, y) }); });
  });

  // Die beiden Seiten mit ihrem Giebel
  for (const s of [-1, 1]) b.at(s * 14.8, 0, zm, (s * Math.PI) / 2, () => {
    b.at(0, 0, 0.02, 0, () => giebel(1.18, 0.35));
    for (const x of [-3.6, 0, 3.6]) { fenster(x, 6.7, 1.5, 1.75, 2); fenster(x, 3.4, 1.5, 1.75, 1); if (x) fenster(x, 0.75, 1.3, 1.5, 0); }
    for (const x of [-2, 2]) fenster(x, 10.4, 1.4, 1.35, 3);
  });

  // Der Glockenturm auf dem Dach: offen, darüber die Zwiebelhaube
  b.at(0.35, 0, zm, 0, () => {
    const ring = (r, y) => [achteck(r), y];
    F.box(0, 14.3, 0, 1.9, 1, 1.9, dach, { skip: 'b' });
    loft(F, [ring(1.05, 15.25), ring(1.05, 15.45)], dach, { bottom: true });
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + TAU / 16; F.box(Math.sin(a) * 0.86, 15.4, Math.cos(a) * 0.86, 0.15, 1.75, 0.15, dach, { skip: 'tb' }); }
    F.ball(0, 16.2, 0, 0.36, P.darkMetal, { ws: 8, hs: 6 });
    F.rod([0, 16.4, 0], [0, 17.2, 0], 0.06, P.darkMetal, { seg: 5 });
    b.dach(() => loft(F, [ring(1.2, 17.1), ring(1.2, 17.25), ring(0.98, 17.6), ring(0.92, 18), ring(0.62, 18.5), ring(0.2, 18.85), ring(0.05, 19.4)], dach, { bottom: true }));
    F.rod([0, 19.3, 0], [0, 20.2, 0], 0.07, P.gold, { seg: 5 });
  });
});

// Bad Hersfeld, das Rathaus hinter dem Lullusbrunnen: zwei reich verzierte Giebel nebeneinander, dazwischen der offene Dachreiter. Rechts
// das Tor zum Kirchplatz und das weiße Haus mit den roten Fenstern, dahinter der Turm der Stadtkirche. Etwa drei Viertel so groß wie in
// echt, der Turm steht näher und ist kleiner. Blumenkästen, Fahnenstangen und Schriftzug fehlen, die Voluten sind vereinfacht.
const HERSFELD = { wand: FASSADE.weiss, grau: mix(STEIN.bruch, STEIN.feldstein, 0.35), rot: mix(FASSADE.dunkelrot, FASSADE.rosenstein, 0.42), dach: DECKE.rot, schiefer: mix(DECKE.schiefer, DECKE.schieferhell, 0.5), dunkel: DECKE.anthrazit, turm: mix(FASSADE.rosenstein, FASSADE.dunkelrot, 0.35), rahmen: mix(FASSADE.ziegel, FASSADE.dunkelrot, 0.3) };
export const rathausHersfeld = bauwerk(37, 16, 23.6, b => {
  const { F, G, lod } = b;
  const { wand, grau, rot, dach, schiefer, dunkel, turm, rahmen } = HERSFELD;
  const zug = { g: [0.97, 1.04] };
  const n = lod ? 5 : 10;

  b.at(-7.4, 0, -0.5, 0, () => {
    const [r, tief, traufe] = [10.9, 12.5, 12.4];
    F.box(0, 0, -tief / 2, 2 * r, traufe, tief, wand, { ...zug, skip: 'tb' });
    for (const s of [-1, 1]) eckquader(b, s * r, s, traufe - 0.1, rot, 0.85, 0.52);
    F.box(0, traufe - 0.08, -tief / 2 + 0.05, 2 * r + 0.5, 0.3, tief + 0.6, grau);
    const reihe = (x, y, w, h, bahnen, j, gitter) => {
      kreuzfenster(b, x, y, w, h, bahnen, [h * 0.6], FASSADE.weiss, { rand: 0.05, licht: b.brennt(x, j) });
      F.box(x, y - 0.24, 0.03, w + 0.62, h + 0.52, 0.06, grau, { skip: 'k' });
      if (!lod && w > 1.5) F.box(x, y - 0.02, 0.08, 0.22, h + 0.04, 0.14, grau, { skip: 'k' });
      if (!lod && gitter) { for (let i = 0; i <= w / 0.28; i++) G.rect(x - w / 2 + i * 0.28, y - 0.05, 0.2, 0.035, h + 0.1, P.darkMetal); for (const q of [0.3, 0.9, 1.5]) G.rect(x, y + q, 0.205, w + 0.1, 0.035, P.darkMetal); }
    };
    for (const x of [-7.75, -4.35, 0.2, 4.1, 7.65]) { reihe(x, 10.05, 2.1, 1.55, 2, 2); reihe(x, 6.3, 2.1, 1.75, 2, 1); }
    reihe(-0.75, 2.15, 1.05, 1.9, 1, 0, true); reihe(4.75, 2.15, 1.05, 1.9, 1, 0, true); reihe(7.75, 2.15, 2.4, 1.9, 2, 0, true);
    F.box(-5.4, 1, 0.03, 1.4, 1.75, 0.06, grau, { skip: 'k' }); G.rect(-5.4, 1.25, 0.07, 0.95, 1.2, P.glassDark, { licht: b.brennt(-5, 0) });
    // Kellertür links
    F.extrude(arch(-7.9, 2.15, 0, 2.55, n), 0, 0.07, grau, { caps: 'f' });
    b.at(0, 0, 0.065, 0, () => loch(b, -7.9, 0, 1.6, 2.25));
    // Portal: Spitzbogentür zwischen Säulen, Gebälk, Inschrifttafel und Giebelchen, davor die Stufen
    b.at(2.05, 0, 0, 0, () => {
      for (let i = 0; i < (lod ? 1 : 4); i++) F.box(0, 0, 0.25, 4.2 - i * 0.5, lod ? 0.8 : 0.2 * (i + 1), 0.5 - i * 0.02 + (3 - i) * 0.0, grau, { skip: 'kb' });
      F.box(0, 0.8, 0.09, 3, 3.35, 0.2, mix(grau, wand, 0.25), { skip: 'kb' });
      b.at(0, 0.8, 0.185, 0, () => { F.extrude(arch(0, 2.1, 0, 2.85, n, true), 0, 0.05, grau, { caps: 'f' }); b.at(0, 0, 0.045, 0, () => loch(b, 0, 0, 1.6, 2.55, true, P.walnut)); });
      for (const s of [-1, 1]) { F.box(s * 1.38, 0.8, 0.27, 0.42, 0.7, 0.36, grau, { skip: 'kb' }); F.cyl(s * 1.38, 1.5, 0.28, 0.16, 0.14, 2.3, grau, { seg: 8, top: false }); F.box(s * 1.38, 3.7, 0.27, 0.42, 0.24, 0.38, grau, { skip: 'k' }); }
      F.box(0, 3.92, 0.22, 3.5, 0.42, 0.52, grau);
      F.box(0, 4.33, 0.1, 1.9, 1.15, 0.26, grau, { skip: 'k' });
      F.box(0, 4.52, 0.13, 1.3, 0.75, 0.24, mix(grau, wand, 0.4), { skip: 'k' });
      F.box(0, 5.45, 0.16, 2.2, 0.16, 0.4, grau, { skip: 'k' });
      F.extrude([[-1.05, 5.6], [1.05, 5.6], [0, 6.2]], 0, 0.26, grau, { caps: 'f' });
      for (const s of [-1, 1]) pyramide(b, s * 1.35, 4.32, 0.16, 0.24, 0.85, grau);
    });

    // Die beiden Giebel
    for (const xg of [-5.4, 5.4]) {
      b.dach(() => b.gable(xg, traufe + 0.2, -tief / 2, 10.6, tief - 0.4, 6.4, dach, { axis: 'z', og: 0, oe: 0.05, giebel: wand }));
      b.at(xg, 0, 0, 0, () => {
        const rand = [[5.15, 12.6], [5.05, 13.3], [4.55, 13.6], [4.62, 14.4], [4.2, 14.9], [4.25, 15.5], [4.65, 15.6], [4.6, 15.95], [4.05, 16.5], [3.2, 16.75], [3, 17.5], [2.6, 17.75], [2.55, 18.1], [2.95, 18.2], [2.9, 18.5], [2.35, 18.65], [2.1, 19.05], [1.5, 19.15], [1.12, 19.65], [1.02, 20], [1.4, 20.1], [1.38, 20.35], [0.8, 20.4], [0.62, 20.85], [0, 21.15]];
        giebelwand(b, rand, { dick: 0.6, breit: 0.36, vor: 0.1, wand, stein: grau });
        for (const [y, w] of [[15.42, 9.5], [18.05, 6.1], [20.02, 2.95]]) F.box(0, y, 0.04, w, 0.26, 0.42, grau, { skip: 'k' });
        for (const [x, y, h] of [[4.4, 15.68, 1.3], [2.75, 18.3, 1], [1.2, 20.28, 0.8]]) for (const s of [-1, 1]) pyramide(b, s * x, y, -0.2, h * 0.24, h, grau);
        for (const s of [-1, 1]) {
          // Bandpfeiler, dazwischen rote Quader
          F.box(s * 3.88, 12.65, 0.04, 0.55, 2.8, 0.16, grau, { skip: 'k' });
          F.box(s * 1.42, 15.68, 0.04, 0.46, 2.4, 0.16, grau, { skip: 'k' });
          if (lod) continue;
          for (const y of [13.3, 14.4]) F.box(s * 3.88, y, 0.05, 0.62, 0.4, 0.17, rot, { skip: 'k' });
          F.box(s * 1.42, 16.5, 0.05, 0.53, 0.4, 0.17, rot, { skip: 'k' });
          // Schnecken
          for (const [x, y, q] of [[4.62, 13.1, 0.42], [4.4, 14.55, 0.3], [2.95, 16.35, 0.42], [3.85, 16.05, 0.26], [2.05, 18.75, 0.27]]) { F.disc(s * x, y, 0.115, q, grau, { seg: 12 }); F.disc(s * x, y, 0.13, q * 0.55, mix(grau, DUNKEL, 0.35), { seg: 10 }); F.disc(s * x, y, 0.145, q * 0.3, grau, { seg: 8 }); }
          F.box(s * 2.35, 16.35, 0.05, 0.36, 1.5, 0.12, grau, { skip: 'k' });
        }
        for (const [x, w, k] of [[-2.35, 1.75, 2], [0.45, 1.75, 2], [2.5, 0.75, 1]]) reihe(x, 13.45, w, 1.35, k, 3);
        reihe(0, 16.3, 1.5, 1.05, 2, 4);
        F.disc(0, 19.3, 0.06, 0.55, grau, { seg: lod ? 8 : 16 }); F.disc(0, 19.3, 0.075, 0.3, DUNKEL, { seg: lod ? 8 : 14 });
        if (!lod) for (let i = -2; i <= 2; i++) b.xf([0, 20.38, 0.11], [0, 0, i * 0.5], 1, () => G.rect(0, 0.08, 0, 0.05, 0.42, mix(grau, DUNKEL, 0.35)));
        F.ball(0, 21.2, -0.2, 0.2, grau, { ws: 8, hs: 6 });
      });
    }
    // der offene Dachreiter dazwischen, unten verschiefert
    b.at(0, 0, -1.9, 0, () => {
      const ring = (q, y) => [achteck(q), y];
      loft(F, [ring(1.15, 12.6), ring(1.15, 16.6)], schiefer, { top: false });
      loft(F, [ring(1.32, 16.5), ring(1.32, 16.75)], dunkel, { bottom: true });
      for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + TAU / 16; F.box(Math.sin(a) * 1.06, 16.7, Math.cos(a) * 1.06, 0.17, 2.7, 0.17, rot, { skip: 'tb' }); }
      F.ball(0, 17.9, 0, 0.42, P.darkMetal, { ws: 8, hs: 6 });
      F.rod([0, 18.2, 0], [0, 19.5, 0], 0.07, P.darkMetal, { seg: 5 });
      loft(F, [ring(1.28, 19.3), ring(1.36, 19.75)], rot, { bottom: true });
      b.dach(() => loft(F, [ring(1.5, 19.72), ring(1.42, 19.95), ring(1.05, 20.7), ring(0.4, 21.1), ring(0.12, 21.7), ring(0.05, 22.3)], dunkel, { bottom: true }));
      F.rod([0, 22.2, 0], [0, 23.5, 0], 0.07, P.gold, { seg: 5 });
    });
    // die beiden Seiten, von der Straße schräg zu sehen
    for (const s of [-1, 1]) b.at(s * r, 0, -tief / 2, (s * Math.PI) / 2, () => { for (const x of [-4, 0, 4]) { reihe(x, 10.05, 2.1, 1.55, 2, 2); reihe(x, 6.3, 2.1, 1.75, 2, 1); } });
  });

  // Das Tor zum Kirchplatz
  b.at(5.15, 0, -2.4, 0, () => {
    const bogen = [[-1.05, 0], [1.05, 0], [1.05, 2.5], [0.75, 2.95], [0, 3.2], [-0.75, 2.95], [-1.05, 2.5]];
    F.extrude([[-1.62, 0], [1.62, 0], [1.62, 4.3], [-1.62, 4.3]], -0.9, 0, mix(FASSADE.sandstein, STEIN.feldstein, 0.4), { holes: [bogen] });
    b.dach(() => F.frust(0, 4.28, -0.45, 3.3, 1.7, 3.3, 0.3, 0.6, schiefer, { bottom: true }));
  });

  // Das weiße Haus mit den roten Fenstern
  b.at(12.6, 0, -0.8, 0, () => {
    const [w, h, tief] = [11.6, 6.7, 9.5];
    F.box(0, 0, -tief / 2, w, h, tief, wand, { ...zug, skip: 'tb' });
    F.box(0, 4.2, 0.02, w + 0.02, 0.14, 0.1, rahmen, { skip: 'k' });
    b.dach(() => b.gable(0, h, -tief / 2, w, tief, 4.7, schiefer, { axis: 'x', og: 0.12, oe: 0.4, giebel: wand }));
    const rotes = (x, y, fw, fh, j) => kreuzfenster(b, x, y, fw, fh, 2, [fh * 0.6], rahmen, { rand: 0.16, licht: b.brennt(x, j) });
    for (let i = 0; i < 6; i++) rotes((i - 2.5) * 1.82, 4.6, 0.85, 1.3, 1);
    for (const x of [-4.4, -1.9, 4]) rotes(x, 1.35, 1.05, 1.65, 0);
    b.at(1.3, 0, 0, 0, () => {
      for (let i = 0; i < (lod ? 1 : 3); i++) F.box(0, 0, 0.3, 3.6 - i * 0.5, lod ? 0.6 : 0.2 * (i + 1), 0.6 - i * 0.03, STEIN.granit, { skip: 'kb' });
      F.box(0, 0.6, 0.06, 1.75, 3, 0.16, rahmen, { skip: 'kb' });
      G.rect(0, 0.62, 0.15, 1.15, 1.9, P.rust); G.rect(0, 2.68, 0.15, 1.15, 0.65, P.glassDark, { licht: b.brennt(1, 0) });
    });
    for (const x of [-3, 0, 3]) b.at(x, h + 1, -1.35, 0, () => {
      F.box(0, 0, -0.6, 1.15, 0.95, 1.5, schiefer, { skip: 'b' });
      G.rect(0, 0.14, 0.16, 0.85, 0.72, FASSADE.weiss); G.rect(0, 0.21, 0.175, 0.68, 0.58, P.glassDark, { licht: b.brennt(x, 2) });
      b.dach(() => F.frust(0, 0.95, -0.55, 1.6, 1.9, 0.7, 0.9, 0.5, schiefer));
    });
    b.at(w / 2, 0, -tief / 2, Math.PI / 2, () => { for (const x of [-2.6, 0, 2.6]) { rotes(x, 4.6, 0.85, 1.3, 1); rotes(x, 1.35, 1.05, 1.65, 0); } rotes(0, 7.5, 0.85, 1.15, 2); });
  });

  // Der Turm der Stadtkirche dahinter: Sandstein, zwei Geschosse mit gotischen Fenstern, Uhr, steinernes Geländer und die kurze Haube
  b.at(6.4, 0, -13.2, 0, () => {
    const w = 5.2;
    F.box(0, 0, 0, w, 18.2, w, turm, { ...zug, skip: 'tb' });
    for (const y of [9.2, 13.4]) F.box(0, y, 0, w + 0.24, 0.2, w + 0.24, turm);
    F.box(0, 18.1, 0, w + 0.5, 0.3, w + 0.5, grau);
    for (const s of [-1, 1]) { F.box((s * w) / 2, 18.4, 0, 0.2, 0.8, w + 0.2, turm, { skip: 'b' }); F.box(0, 18.4, (s * w) / 2, w - 0.2, 0.8, 0.2, turm, { skip: 'b' }); }
    b.dach(() => loft(F, [[[[-1.95, -1.95], [1.95, -1.95], [1.95, 1.95], [-1.95, 1.95]].reverse(), 18.35], [[[-1.35, -1.35], [1.35, -1.35], [1.35, 1.35], [-1.35, 1.35]].reverse(), 20.2], [[[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]].reverse(), 20.4], [[[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].reverse(), 21.6]], dunkel, { bottom: false }));
    for (const [dx, dz, ry] of [[0, w / 2, 0], [w / 2, 0, Math.PI / 2], [-w / 2, 0, -Math.PI / 2]]) b.at(dx, 0, dz, ry, () => {
      for (const s of [-1, 1]) for (const [y, h] of [[9.9, 2.9], [14.1, 3.4]]) {
        F.extrude(arch(s * 1.2, 1.5, y, h, n, true), 0, 0.06, mix(turm, grau, 0.5), { caps: 'f' });
        b.at(0, 0, 0.055, 0, () => loch(b, s * 1.2, y + 0.1, 1.05, h - 0.35, true, y > 12 ? DUNKEL : mix(turm, DUNKEL, 0.45)));
        if (!lod) F.box(s * 1.2, y + 0.1, 0.07, 0.1, h * 0.72, 0.08, mix(turm, grau, 0.5), { skip: 'k' });
      }
      if (!ry) b.at(0, 0, 0.12, 0, () => clock(b, -1.2, 15.9, 0.85));
    });
  });
});
