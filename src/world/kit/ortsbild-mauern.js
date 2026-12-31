// Mauern und Höfe, vor denen in echt der Brunnen steht, den das Spiel schon hat: das Stadttor von Valletta hinter dem Tritonenbrunnen
// und der zweite Hof der Prager Burg mit der Heilig-Kreuz-Kapelle hinter der Kohlova kašna.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, outward } from './wahrzeichen-formen.js';
import { kreuzfenster } from './ortsbild-schauseiten.js';

const viertel = Math.PI / 2;
const TAU = Math.PI * 2;

/** Rundbogen als flacher Rahmen auf der Wand, darin die dunkle Öffnung: w und h außen, iw und ih innen, z ist die Vorderseite. */
function bogen(b, x, y, z, [w, h], [iw, ih], rahmen, innen) {
  const n = b.lod ? 5 : 9;
  b.F.extrude(arch(x, w, y, h, n), z - 0.3, z, rahmen, { caps: 'f' });
  b.F.extrude(arch(x, iw, y + 0.1, ih, n), z - 0.02, z + 0.03, innen, { caps: 'f' });
}

// Valletta, das neue Stadttor hinter dem Tritonenbrunnen: zwei Blöcke aus Kalkstein mit schrägen Wänden, dazwischen die offene
// Straße in die Stadt, Klingen aus Stahl und zwei hohe dünne Masten. Links die alte Mauer und darüber ein Palazzo mit grünen
// Holzerkern, rechts das Parlament. In Originalgröße, der Graben unter der Brücke und die Treppen in ihn hinab fehlen.
// Auf Malta fährt man links, und das Spiel spiegelt dort die ganze Welt: Hier steht deshalb alles seitenverkehrt.
const kalkstein = mix(STEIN.kalk, FASSADE.sand, 0.5);
const VALLETTA = {
  kalk: kalkstein, hell: mix(kalkstein, FASSADE.weiss, 0.35), alt: mix(mix(STEIN.kalk, STEIN.bruch, 0.62), STEIN.gelbsand, 0.25), palast: mix(STEIN.gelbsand, STEIN.kalk, 0.35), sims: mix(STEIN.kalk, FASSADE.creme, 0.4),
  weg: mix(FASSADE.travertin, FASSADE.kiesel, 0.4), stahl: mix(FASSADE.blech, FASSADE.stahl, 0.35), schatten: mix(FASSADE.stahl, FASSADE.blech, 0.3), gruen: mix(HOLZ.gruen, P.ink, 0.35), mast: FASSADE.alu, tief: mix(STEIN.bruch, P.ink, 0.45), glas: P.glassDark,
};
export const stadttorValletta = bruchstein(quader(bauwerk(46, 16.8, 25.2, b => {
  const { F, G, lod } = b;
  const { kalk, hell, alt, palast, sims, weg, stahl, schatten, gruen, mast, tief, glas } = VALLETTA;
  const hinten = -16.7;
  const [vorn, mauer] = [-4.8, -5.3];
  const hoch = 9.6;

  // Platten: davor breit, durch das Tor als Straße
  F.box(0, 0, vorn / 2 - 0.1, 45.8, 0.07, -vorn - 0.2, weg, { skip: 'b' });
  F.box(0, 0.01, (vorn + hinten) / 2 - 0.1, 9.4, 0.05, vorn - hinten - 0.3, weg, { skip: 'b' });

  for (const k of [-1, 1]) {
    // Torblock: zur Straße und nach vorn schräg
    const block = (x0, x1, neigung, z1) => {
      const unten = [[k * x0, vorn], [k * x1, vorn], [k * x1, z1], [k * x0, z1]];
      const oben = [[k * (x0 + neigung), vorn - 0.45], [k * x1, vorn - 0.45], [k * x1, z1], [k * (x0 + neigung), z1]];
      loft(F, [[outward(unten), 0], [outward(oben), hoch]], kalk, { top: true, capCol: hell });
    };
    block(4.15, 12, 1.75, -10.6);
    // die vordere untere Ecke läuft in einen schmalen Fuß aus
    loft(F, [[outward([[k * 3.75, vorn - 0.3], [k * 4.6, vorn - 0.3], [k * 4.6, vorn - 1.7], [k * 3.75, vorn - 1.7]]), 0], [outward([[k * 4.2, vorn - 0.35], [k * 4.6, vorn - 0.35], [k * 4.6, vorn - 1.65], [k * 4.2, vorn - 1.65]]), 1.5]], hell, { top: true });

    // Klinge aus Stahl neben dem Block, oben nach hinten abfallend
    const klinge = (x, spitze = 12.3) => b.at(k * x, 0, 0, -viertel, () => F.extrude(outward([[vorn + 0.5, 0], [vorn + 0.3, spitze], [vorn - 0.1, spitze], [-10.4, 9.9], [-10.4, 0]]), -0.13, 0.13, stahl));
    klinge(12.2);
    if (k < 0) {
      // die Nische mit dem Zugang zur Treppe, dahinter die zweite und dritte Klinge
      F.box(-14.05, 0, -8.7, 3.4, 11.2, 0.3, schatten, { skip: 'b' });
      F.box(-13.9, 0, -8.4, 1.5, 2.9, 0.3, stahl, { skip: 'kb' });
      G.rect(-13.9, 0.1, -8.24, 1.1, 2.3, glas, { licht: b.brennt(3, 0) });
      F.box(-13.9, 2.9, -8, 1.9, 0.14, 1, FASSADE.alu);
      klinge(15.8, 12.1);
      loft(F, [[outward([[-16, vorn - 0.1], [-21.3, vorn - 0.1], [-21.3, -10.6], [-16, -10.6]]), 0], [outward([[-16, vorn - 0.5], [-21.3, vorn - 0.5], [-21.3, -10.6], [-16, -10.6]]), 9.3]], kalk, { top: true, capCol: hell });
      klinge(21.5, 11.8);
    }

    // Mast mit seinen Streben am Block
    const [mx, mz] = [k * 4.5, vorn + 0.35];
    F.cyl(mx, 0.05, mz, lod ? 0.19 : 0.16, lod ? 0.15 : 0.13, 13, mast, { seg: lod ? 4 : 8 });
    F.cyl(mx, 13, mz, lod ? 0.15 : 0.13, lod ? 0.08 : 0.05, 12.2, mast, { seg: lod ? 4 : 8 });
    const arme = [[[k * 6.1, hoch - 0.1, vorn - 0.5], 11.6], [[k * 6.1, hoch - 0.1, vorn - 0.5], 7.6], [[k * 5.7, 7.4, vorn - 0.35], 6.4]];
    for (const [p, y] of lod ? arme.slice(0, 1) : arme) F.rod(p, [mx, y, mz], 0.07, mast, { seg: 5 });

    // Geländer der Brücke: senkrechte Stäbe, darauf ein Handlauf aus Holz
    const [g0, g1] = [-0.3, vorn + 0.9];
    F.box(k * 5.6, 0.07, (g0 + g1) / 2, 0.12, 0.12, g0 - g1, stahl, { skip: 'b' });
    F.box(k * 5.6, 1.12, (g0 + g1) / 2, 0.2, 0.09, g0 - g1, HOLZ.eiche, { bottom: true });
    if (lod) F.box(k * 5.6, 0.19, (g0 + g1) / 2, 0.05, 0.93, g0 - g1, stahl, { skip: 'tb' });
    else for (let i = 0; i <= 18; i++) F.box(k * 5.6, 0.19, g1 + 0.04 + (i * (g0 - g1 - 0.08)) / 18, 0.05, 0.93, 0.05, stahl, { skip: 'tb' });
  }

  // Alte Stadtmauer: unten Fels, darüber verwittertes Mauerwerk
  for (const [x0, x1] of [[12.4, 22.9], [-22.9, -21.7]]) {
    const [m, w] = [(x0 + x1) / 2, x1 - x0];
    loft(F, [[[[x0, mauer + 0.35], [x1, mauer + 0.35], [x1, -10.6], [x0, -10.6]], 0], [[[x0, mauer], [x1, mauer], [x1, -10.6], [x0, -10.6]], 3.6]], mix(alt, tief, 0.12), { top: true });
    F.box(m, 3.5, (mauer - 0.12 - 10.6) / 2, w, hoch - 0.6 - 3.5, 10.6 + mauer - 0.12, alt, { skip: 'b' });
    F.box(m, hoch - 0.6, (mauer - 10.6) / 2, w, 0.32, 10.6 + mauer + 0.16, kalk, { bottom: true });
  }

  // Palazzo hinter der alten Mauer
  const [px0, px1, pz, traufe] = [8.9, 22.9, -11.2, 15.2];
  const pm = (px0 + px1) / 2;
  F.box(pm, 0, (pz + hinten) / 2, px1 - px0, traufe, pz - hinten, palast, { skip: 'tb' });
  const erker = (x, y, w = 2.5) => {
    F.box(x, y, 0.42, w, 1.75, 0.84, gruen, { skip: 'kt', bottom: true });
    b.dach(() => F.box(x, y + 1.75, 0.44, w + 0.2, 0.14, 1, gruen, { skip: 'k', bottom: true }));
    F.box(x, y - 0.18, 0.4, w + 0.1, 0.18, 0.74, sims, { skip: 'k', bottom: true });
    if (lod) return void G.rect(x, y + 0.85, 0.85, w - 0.3, 0.75, glas);
    for (let i = 0; i < 4; i++) G.rect(x + (i - 1.5) * ((w - 0.2) / 4), y + 0.85, 0.85, (w - 0.2) / 4 - 0.12, 0.75, glas, { licht: b.brennt(Math.round(x), i) });
    for (const s of [-1, 1]) b.at(x + (s * w) / 2, 0, 0.42, s * viertel, () => G.rect(0, y + 0.85, 0.01, 0.6, 0.75, glas));
  };
  const kante = (w, y) => {
    F.box(0, y, 0.1, w + 0.4, 0.26, 0.6, sims, { skip: 'k', bottom: true });
    F.box(0, y + 0.26, 0, w + 0.12, 0.62, 0.4, palast, { skip: 'b' });
    F.box(0, y + 0.86, 0.02, w + 0.3, 0.14, 0.5, sims, { bottom: true });
  };
  b.at(pm, 0, pz, 0, () => {
    const w = px1 - px0;
    for (const x of [5.2, 1.9, -1.4]) for (const y of [9.95, 12.55]) erker(x, y);
    // neben den Erkern zum Tor hin: ein Fenster mit Balkon, darunter ein kleines
    F.box(-5, 12.35, 0.5, 1.9, 0.14, 1, sims, { skip: 'k', bottom: true });
    if (lod) F.box(-5, 12.49, 0.92, 1.9, 0.7, 0.1, sims, { skip: 'b' });
    else for (let i = 0; i < 7; i++) F.box(-5 + (i - 3) * 0.28, 12.49, 0.88, 0.12, 0.62, 0.12, sims, { skip: 'tb' });
    if (!lod) F.box(-5, 13.11, 0.88, 1.9, 0.1, 0.2, sims, { bottom: true });
    kreuzfenster(b, -5, 12.6, 0.9, 1.7, 2, [1.1], sims, { rand: 0.14, licht: b.brennt(5, 1) });
    kreuzfenster(b, -5, 10, 0.9, 1.1, 2, [], sims, { rand: 0.14, licht: b.brennt(5, 0) });
    for (const x of [w / 2 - 0.35, -3.4, -6.65]) F.box(x, 9.4, 0.05, 0.6, traufe - 9.4, 0.1, sims, { skip: 'kb' });
    kante(w, traufe);
  });
  // seine Seite an der Straße
  b.at(px0, 0, (pz + hinten) / 2, -viertel, () => {
    const w = pz - hinten;
    for (const x of [-1.45, 1.45]) {
      bogen(b, x, 0, 0.1, [1.7, 3.2], [1.3, 2.9], sims, P.walnut);
      kreuzfenster(b, x, 5, 1, 1.9, 2, [1.2], sims, { rand: 0.14, licht: b.brennt(9 + Math.round(x), 2) });
      kreuzfenster(b, x, 12.6, 1, 1.6, 2, [1], sims, { rand: 0.14, licht: b.brennt(9 + Math.round(x), 4) });
    }
    erker(0, 8.8, 3.6);
    kante(w - 0.2, traufe - 0.02);
  });
  // die andere Seite, in echt angebaut: Fenster wie vorn
  b.at(px1, 0, (pz + hinten) / 2, viertel, () => {
    const w = pz - hinten;
    for (const x of [-1.35, 1.35]) for (const [y, h, o] of [[1.6, 1.9, [1.2]], [5.6, 1.9, [1.2]], [9.6, 1.7, [1.1]], [12.6, 1.5, [1]]]) kreuzfenster(b, x, y, 0.95, h, 2, o, sims, { rand: 0.14, licht: b.brennt(13 + Math.round(x), Math.round(y / 3)) });
    for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) F.box(x, 0, 0.05, 0.6, traufe, 0.1, sims, { skip: 'kb' });
    F.box(0, 4.6, 0.09, w, 0.2, 0.18, sims, { skip: 'k', bottom: true });
    kante(w - 0.2, traufe - 0.02);
  });

  // Parlament auf der anderen Seite: ein schräger Block, daneben die Wand mit den vielen kleinen Steinblenden, darüber ein Geschoss aus Glas
  const mz = -11.2;
  loft(F, [[outward([[-7.7, mz], [-14.6, mz], [-14.6, hinten], [-7.7, hinten]]), 0], [outward([[-9.3, mz - 0.3], [-14.6, mz - 0.3], [-14.6, hinten], [-9.3, hinten]]), 14.6]], hell, { top: true });
  F.box(-18.7, 0, (mz - 0.5 + hinten) / 2, 8.2, 12.3, mz - 0.5 - hinten, kalk, { skip: 'b' });
  const reihen = lod ? 0 : 4;
  for (let i = 0; i < reihen; i++) for (let j = 0; j < 13; j++) {
    if ((i * 5 + j * 3) % 7 === 0) continue; // (die Blenden stehen locker, nicht in geschlossenen Reihen)
    F.box(-15.15 - j * 0.6 - (i % 2) * 0.12, 9.75 + i * 0.58, mz - 0.4, 0.34, 0.26, 0.2, hell, { skip: 'k', bottom: true });
    G.rect(-15.15 - j * 0.6 - (i % 2) * 0.12, 9.6 + i * 0.58, mz - 0.49, 0.34, 0.15, tief);
  }
  if (lod) for (let i = 0; i < 3; i++) G.rect(-18.7, 9.8 + i * 0.8, mz - 0.48, 7.2, 0.3, mix(kalk, tief, 0.3));
  b.at(-18.5, 12.3, (mz + hinten) / 2 - 0.4, 0, () => {
    F.box(0, 0, 0, 7.4, 1.6, 4, schatten, { skip: 'b' });
    for (let i = 0; i < 5; i++) G.rect((i - 2) * 1.44, 0.15, 2.02, 1.28, 1.3, glas, { licht: b.brennt(20 + i, 3) });
    F.box(-0.2, 1.6, 0.35, 8.8, 0.2, 5.2, stahl, { bottom: true });
  });
}), VALLETTA.kalk, VALLETTA.hell, VALLETTA.palast), VALLETTA.alt);

// Prag, der zweite Hof der Burg hinter der Kohlova kašna: die runde Heilig-Kreuz-Kapelle mit ihrem blauen Dach und dem Türmchen,
// dahinter der lange Flügel mit den Lisenen, davor links der alte Brunnen unter seinem Käfig aus Eisen. Maßstab etwa drei Viertel. Der
// Flügel an der rechten Seite des Hofs fehlt: Er stünde dem Betrachter mit einer Schnittkante gegenüber.
const PRAG = {
  weiss: mix(FASSADE.weiss, FASSADE.frost, 0.65), putz: mix(FASSADE.creme, FASSADE.kiesel, 0.3), wand: mix(STEIN.kalk, FASSADE.creme, 0.3), lisene: mix(FASSADE.weiss, FASSADE.creme, 0.5), dach: mix(DECKE.schiefer, P.signBlue, 0.18), kante: mix(DECKE.kupfer, DECKE.schiefer, 0.35),
  bronze: mix(FASSADE.nussbaum, P.ink, 0.25), eisen: mix(FASSADE.stahl, P.ink, 0.5), brunnen: mix(STEIN.sandstein, STEIN.bruch, 0.4), pflaster: mix(STEIN.granit, FASSADE.kiesel, 0.4), tuer: HOLZ.dunkel, turm: mix(DECKE.schiefer, P.ink, 0.35),
};
export const burghofPrag = bauwerk(46, 16.8, 21.6, b => {
  const { F, G, lod } = b;
  const { weiss, putz, wand, lisene, dach, kante, bronze, eisen, brunnen, pflaster, tuer, turm } = PRAG;
  const hinten = -16.7;
  const zug = { g: [0.94, 1.03] };
  F.box(0, 0, hinten / 2, 45.6, 0.07, -hinten - 0.2, pflaster, { skip: 'b' });

  // Der lange Flügel: vier Geschosse zwischen hellen Lisenen. An den Enden biegt er in echt um die Ecke, deshalb dort dieselbe Wand
  const [fz, traufe] = [-12, 12.2];
  const schauseite = (w, achsen, keim) => {
    F.box(0, 0.05, 0.08, w, 0.8, 0.16, putz, { skip: 'kb' });
    for (const [y, h, d] of [[2.75, 0.2, 0.12], [9.35, 0.26, 0.2], [traufe - 0.5, 0.3, 0.4], [traufe - 0.2, 0.24, 0.7]]) F.box(0, y, d / 2, w, h, d, lisene, { skip: 'k', bottom: true });
    const s = w / achsen;
    for (let i = 0; i <= achsen; i++) for (const k of i % achsen ? [-1, 1] : [i ? -1 : 1]) {
      F.box(-w / 2 + i * s + k * 0.3, 2.95, 0.05, 0.42, 6.4, 0.1, lisene, { skip: 'ktb' });
      if (!lod) F.box(-w / 2 + i * s + k * 0.3, 9.6, 0.05, 0.42, 2.1, 0.1, lisene, { skip: 'ktb' });
    }
    for (let i = 0; i < achsen; i++) {
      const x = -w / 2 + (i + 0.5) * s;
      const an = j => b.brennt(keim + i, j);
      kreuzfenster(b, x, 1.15, 0.85, 1.05, 2, [], lisene, { rand: 0.12, licht: an(0) });
      kreuzfenster(b, x, 3.45, 1.02, 2.1, 2, [1.35], lisene, { rand: 0.13, licht: an(1) });
      kreuzfenster(b, x, 6.7, 1.02, 1.65, 2, [1.05], lisene, { rand: 0.13, licht: an(2) });
      kreuzfenster(b, x, 10.05, 0.95, 1, 2, [], lisene, { rand: 0.12, licht: an(3) });
      if (!lod) F.box(x, 5.75, 0.14, 1.5, 0.12, 0.28, lisene, { skip: 'k', bottom: true });
    }
  };
  // aussen: die Seite, an der er endet (die andere steckt in der Kapelle)
  const fluegel = (innen, aussen, achsen, farbe) => {
    const [m, w, k] = [(innen + aussen) / 2, Math.abs(aussen - innen), Math.sign(aussen)];
    const mz = (fz + hinten) / 2;
    F.box(m, 0, mz, w, traufe, fz - hinten, farbe, { ...zug, skip: 'tb' });
    b.at(m, 0, fz, 0, () => schauseite(w, achsen, Math.round(m)));
    b.at(aussen, 0, mz, k * viertel, () => schauseite(fz - hinten, 2, 40 + k * 3));
    const ring = (x, z0, z1) => outward([[innen, z0], [x, z0], [x, z1], [innen, z1]]);
    b.dach(() => loft(F, [[ring(aussen + k * 0.72, fz + 0.75, hinten), traufe], [ring(aussen + k * 0.72, fz + 0.75, hinten), traufe + 0.14], [ring(aussen - k * 2.6, -14.9, -15.3), 16.2]], dach, { top: true, bottom: true }));
  };
  fluegel(-2.6, 22.1, 8, wand);
  fluegel(-15.4, -22.1, 2, mix(wand, P.ink, 0.1));
  // Schornsteine: zwei breite, zwei schmale
  for (const [x, w] of [[1.4, 1.9], [8.6, 0.6], [10, 0.6], [16.4, 1.9], [-17, 0.7]]) {
    F.box(x, 14.4, -13.9, w, 2.7, 0.9, putz, { skip: 'b' });
    F.box(x, 17.1, -13.9, w + 0.2, 0.16, 1.1, lisene, { bottom: true });
  }

  // Die Kapelle: vorn rund, dahinter gerade bis in den Flügel hinein
  const [kx, kz, r] = [-9, -9.2, 6.2];
  const n = lod ? 12 : 28;
  const grund = (rr, z1 = hinten) => [[kx - rr, z1], ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [kx + rr * Math.cos(a), kz + rr * Math.sin(a)]; }), [kx + rr, z1]];
  const koerper = (r0, r1, y0, y1, farbe, o = {}) => loft(F, [[grund(r0), y0], [grund(r1), y1]], farbe, { smooth: 0.8, top: false, ...o });
  koerper(r, r, 0, 12.1, weiss);
  koerper(r + 0.22, r + 0.22, 0, 0.9, putz, { top: true });
  koerper(r + 0.1, r + 0.1, 0.9, 5, weiss, { top: true });
  koerper(r + 0.3, r + 0.3, 5, 5.3, putz, { top: true, bottom: true });
  koerper(r + 0.16, r + 0.16, 10.7, 10.95, putz, { top: true, bottom: true });
  koerper(r + 0.2, r + 0.75, 11.6, 12.1, weiss, { bottom: true });
  koerper(r + 0.8, r + 0.8, 12.1, 12.36, putz, { top: true });
  b.dach(() => loft(F, [[grund(r + 0.85), 12.36], [grund(r * 0.62, -15.6), 14.9], [grund(r * 0.12, -14.2), 17]], dach, { smooth: 0.6, top: true, bottom: true }));
  // Fenster und Nischen im Halbkreis: vorn das große Fenster, daneben die zwei Apostel aus dunkler Bronze
  const rund = (grad, fn) => { const a = (grad * Math.PI) / 180; b.at(kx + Math.sin(a) * (r + 0.02), 0, kz + Math.cos(a) * (r + 0.02), a, fn); };
  const bogenfenster = (y, w, h, licht) => {
    bogen(b, 0, y - 0.1, 0.2, [w + 0.36, h + 0.3], [w, h], putz, P.glassDark);
    G.rect(0, y + 0.1, 0.24, w - 0.12, h - w / 2 - 0.1, P.glassDark, { licht });
    if (lod) return;
    for (const x of [-w / 6, w / 6]) G.rect(x, y, 0.26, 0.07, h - 0.12, weiss);
    for (let i = 1; i < 4; i++) G.rect(0, y + (i * h) / 4.6, 0.265, w - 0.1, 0.07, weiss);
  };
  for (const [i, grad] of [-60, 0, 60].entries()) {
    rund(grad, () => bogenfenster(6.3, 1.7, 3.8, b.brennt(30 + i, 1)));
    rund(grad, () => bogenfenster(1.9, 1.15, 2, b.brennt(30 + i, 0)));
  }
  for (const grad of [-30, 30, 86]) rund(grad, () => {
    if (grad > 80) return bogenfenster(6.3, 1.4, 3.6, false);
    bogen(b, 0, 6.2, 0.16, [1.55, 2.9], [1.25, 2.6], putz, mix(putz, P.ink, 0.35));
    F.box(0, 6.3, 0.34, 0.7, 0.5, 0.4, bronze, { skip: 'k', bottom: true });
    F.frust(0, 6.8, 0.34, 0.62, 0.36, 0.46, 0.32, 1.2, bronze, { skip: 'b' });
    F.box(0, 7.7, 0.34, 0.66, 0.3, 0.36, bronze, { bottom: true });
    F.ball(0, 8.2, 0.36, 0.17, bronze, { ws: 6, hs: 4 });
    // die vergoldete Inschrift darüber
    if (!lod) for (let i = 0; i < 4; i++) G.rect(0, 9.45 + i * 0.22, 0.02, 0.95 - (i % 2) * 0.2, 0.09, mix(P.gold, putz, 0.35));
  });
  // Pilaster zwischen den Feldern
  for (const grad of [-75, -45, -15, 15, 45, 75]) rund(grad, () => F.box(0, 5.3, 0.06, 0.5, 5.4, 0.2, weiss, { skip: 'ktb' }));
  // über der Mitte der gestufte Aufsatz mit dem goldenen Stern
  b.at(kx, 0, kz + r - 0.2, 0, () => {
    F.box(0, 12.3, 0, 3.4, 0.45, 1.2, putz, { skip: 'b' });
    F.box(0, 12.75, -0.1, 2.3, 0.4, 0.9, weiss, { skip: 'b' });
    F.box(0, 13.15, -0.1, 0.9, 0.4, 0.6, bronze, { skip: 'b' });
    F.cyl(0, 13.5, -0.1, 0.05, 0.05, 0.9, P.gold, { seg: 5 });
    for (let i = 0; i < (lod ? 2 : 4); i++) b.xf([0, 14.55, -0.1], [0, 0, (i * Math.PI) / (lod ? 2 : 4)], 1, () => F.box(0, -0.06, 0, 1.15, 0.12, 0.1, P.gold, { bottom: true }));
  });
  // Türmchen mit offenen Fenstern, Kupferhaube, Kugel und Kreuz
  b.at(kx, 0, -13.1, 0, () => {
    F.box(0, 15.6, 0, 1.75, 3.1, 1.75, turm, { skip: 'b' });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * viertel, () => { bogen(b, 0, 16.9, 0.93, [0.95, 1.4], [0.7, 1.15], kante, i ? P.ink : mix(FASSADE.dunkelrot, P.ink, 0.2)); });
    F.box(0, 18.7, 0, 2.15, 0.2, 2.15, kante, { bottom: true });
    F.frust(0, 18.9, 0, 2, 2, 0.7, 0.7, 0.75, kante, { skip: 'b' });
    F.frust(0, 19.65, 0, 0.62, 0.62, 0.2, 0.2, 0.45, kante, { skip: 'b' });
    F.ball(0, 20.25, 0, 0.2, kante, { ws: 6, hs: 4 });
    F.box(0, 20.4, 0, 0.09, 1.2, 0.09, eisen, { skip: 'b' });
    F.box(0, 21, 0, 0.62, 0.09, 0.09, eisen, { bottom: true });
  });
  // Tür mit Stufen an der rechten Seite
  b.at(kx + r, 0, -10.6, viertel, () => {
    for (let i = 0; i < 3; i++) F.box(0, 0.05 + i * 0.2, 0.9 - i * 0.28, 2.6 - i * 0.3, 0.2, 1.8 - i * 0.56, brunnen, { skip: 'kb' });
    F.box(0, 0.65, 0.16, 1.9, 3, 0.32, brunnen, { skip: 'kb' });
    G.rect(0, 0.7, 0.33, 1.25, 2.5, tuer);
    F.box(0, 3.65, 0.24, 2.3, 0.26, 0.48, brunnen, { skip: 'k', bottom: true });
  });

  // Der alte Brunnen links: runder Sockel, darüber der Käfig mit seiner Krone
  b.at(-18.6, 0.07, -4.6, 0, () => {
    const seg = lod ? 8 : 16;
    F.cyl(0, 0, 0, 2.15, 2.15, 0.16, brunnen, { seg });
    F.cyl(0, 0.16, 0, 1.5, 1.42, 1.05, brunnen, { seg });
    F.cyl(0, 1.21, 0, 1.62, 1.62, 0.2, brunnen, { seg, bottom: true });
    const stab = (a, [r0, y0], [r1, y1], d) => F.rod([Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(a) * r1, y1, Math.cos(a) * r1], d, eisen, { seg: 4 });
    const staebe = 8;
    for (let i = 0; i < staebe; i++) {
      const a = (i / staebe) * TAU;
      for (const [p, q] of [[[1.3, 1.4], [1.3, 3.9]], [[1.3, 3.9], [1.05, 4.75]], [[1.05, 4.75], [0.28, 5.55]]]) stab(a, p, q, lod ? 0.07 : 0.05);
      if (lod) continue;
      // Schnörkel der Krone
      stab(a, [0.28, 5.55], [0.62, 6], 0.035);
      stab(a, [0.62, 6], [0.16, 6.5], 0.035);
      stab(a + TAU / 16, [1.3, 1.4], [1.3, 3.9], 0.025);
    }
    for (const y of lod ? [3.9] : [2.6, 3.9]) for (let i = 0; i < staebe; i++) {
      const [a, c] = [(i / staebe) * TAU, ((i + 1) / staebe) * TAU];
      F.rod([Math.sin(a) * 1.3, y, Math.cos(a) * 1.3], [Math.sin(c) * 1.3, y, Math.cos(c) * 1.3], 0.05, eisen, { seg: 4 });
    }
    F.cyl(0, 5.5, 0, 0.12, 0.06, 1.5, eisen, { seg: 6, bottom: true });
    F.ball(0, 7.05, 0, 0.18, eisen, { ws: 6, hs: 4 });
  });
});
