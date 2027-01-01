// Regensburg, der Haidplatz, wie man ihn hinter dem Justitiabrunnen sieht: das graue Goldene Kreuz mit seinen Zinnen und dem hohen Turm,
// rechts daneben das gelbe Haus mit dem geschwungenen Giebel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Vorderwand steht bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, teil } from './ortsbild-bau.js';
import { arch, clock } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { busch } from './ortsbild-fels.js';
import { SURF } from './brunnen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { fenster } from './ortsbild-goerlitz.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const FARBE = {
  grau: mix(FASSADE.kiesel, STEIN.granit, 0.4), unten: mix(FASSADE.travertin, FASSADE.kiesel, 0.5), rot: mix(LACK.weinrot, LACK.lachs, 0.4), weiss: FASSADE.weiss, stein: mix(STEIN.granit, FASSADE.beton, 0.3), sims: mix(FASSADE.beton, STEIN.bruch, 0.4),
  gelb: mix(LACK.sonne, FASSADE.creme, 0.4), pfirsich: mix(PUTZ.land[2], LACK.lachs, 0.18), streifen: mix(FASSADE.weiss, FASSADE.creme, 0.5), fuge: mix(FASSADE.kalk, FASSADE.beton, 0.3), ziegel: mix(DECKE.braun, DECKE.rot, 0.22), biber: mix(DECKE.braun, HOLZ.laerche, 0.4), kappe: mix(DECKE.rot, DECKE.braun, 0.45),
  tief: mix(DUNKEL, STEIN.bruch, 0.12), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), holz: mix(HOLZ.eiche, HOLZ.grau, 0.4), rahmen: mix(HOLZ.honig, HOLZ.braun, 0.4), eisen: mix(P.darkMetal, P.ink, 0.4), kupfer: mix(DECKE.zinn, LACK.tanne, 0.45), kamin: mix(FASSADE.stahl, HOLZ.schwarz, 0.5), relief: mix(STEIN.hellsand, FASSADE.sandstein, 0.5), schrift: mix(LACK.lachs, STEIN.bruch, 0.35), licht: FASSADE.licht,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss von links nach rechts: linker Flügel, Vorsprung, rechter Flügel, Turm, gelbes Haus -------------------------------
const [X0, E0, E1, T0, T1, G1] = [-23.2, -11.8, -9.3, 3, 10.1, 23.2];
const TIEF = 11; // Tiefe der beiden Flügel
const [BAND, SIMS, LUECKE, ZINNE] = [5.35, 16.4, 17.5, 18.5]; // Band über dem Erdgeschoss, Gesims, Boden und Oberkante der Zinnen

/** Waagerechte Leiste vor der Wand, Unterkante bei y. */
const leiste = (b, x, y, w, h, vor, farbe) => b.F.box(x, y, vor / 2 - 0.005, w, h, vor + 0.01, farbe, { skip: 'k', bottom: true });
/** Fenster des Goldenen Kreuzes: rotes Gewände, weiße Flügel. */
const rotfenster = (b, x, y, h, w = 0.78) => fenster(b, x, y, w, h, { rahmen: FARBE.rot, rand: 0.15, holz: FARBE.weiss, quer: 2 });
/**
 * Zinnen entlang der Wand von x0 bis x1, vorn bei z = 0. o: { y0, luecke, oben, n (Zahl der Zinnen), dick, kappe }
 * Die Lücken sind schmaler als die Zinnen, an beiden Enden steht eine Zinne.
 */
function zinnen(b, x0, x1, o) {
  const { F } = b;
  const { y0, luecke, oben, n, dick = 0.5, kappe } = o;
  const breit = x1 - x0;
  const [zw, lw] = [(breit / (n * 3 - 1)) * 2, breit / (n * 3 - 1)];
  F.box((x0 + x1) / 2, y0, -dick / 2, breit, luecke - y0, dick, FARBE.grau, { skip: 'b' });
  for (let i = 0; i < n; i++) {
    const x = x0 + zw / 2 + i * (zw + lw);
    F.box(x, luecke, -dick / 2, zw - 0.02, oben - luecke, dick - 0.02, FARBE.grau, { skip: 'b' });
    b.dach(() => F.box(x, oben, -dick / 2, zw + 0.1, 0.1, dick + 0.14, kappe, { bottom: true }));
  }
}
/** Bogen aus Stein mit Tür oder Fenster darin. o: { rand, tor, licht, stich } – stich: flacher Bogen statt eines runden */
function bogen(b, x, w, y, h, o) {
  const { F, G, lod } = b;
  const n = lod ? 4 : 10;
  const { rand = 0.3, farbe = FARBE.stein, tor = FARBE.tief, stich } = o;
  const form = (ww, yy, hh) => (stich ? flachbogen(x, ww, yy, hh, stich, lod ? 3 : 8) : arch(x, ww, yy, hh, n));
  if (rand) F.extrude(form(w + 2 * rand, y ? y - 0.12 : 0, h + rand + (y ? 0.12 : 0)), 0, 0.08, farbe, { caps: 'f', bottom: !!y });
  F.extrude(form(w, y + 0.02, h - 0.02), 0.08, 0.092, tor, FLACH);
  if (o.licht) G.extrude(form(w - 0.24, y + 0.16, h - 0.3), 0.092, 0.105, FARBE.glas, { ...FLACH, licht: true });
}
/** Schwarze Wandlaterne an einem Arm. */
function wandlaterne(b, x, y) {
  const { F, G, lod } = b;
  const { eisen, licht } = FARBE;
  F.rod([x, y + 0.5, 0], [x, y + 0.62, 0.62], 0.035, eisen, { seg: 4, caps: true });
  if (!lod) F.rod([x, y + 0.1, 0], [x, y + 0.56, 0.4], 0.03, eisen, { seg: 4, caps: true });
  G.frust(x, y, 0.62, 0.18, 0.18, 0.32, 0.32, 0.42, licht, { licht: true });
  F.frust(x, y + 0.42, 0.62, 0.42, 0.42, 0.08, 0.08, 0.24, eisen, { bottom: true });
}

// ---- Das Goldene Kreuz: die beiden Flügel mit ihrem Vorsprung ----------------------------------------------------------------------
function fluegel(b) {
  const { F, G, lod } = b;
  const { grau, unten, stein, sims, weiss, tief, glas, holz, rahmen, relief, kappe } = FARBE;
  const breit = T0 - X0;
  const xm = (X0 + T0) / 2;
  F.rect(xm, 0, 0, breit, BAND, unten);
  F.rect(xm, BAND, 0, breit, SIMS + 0.1 - BAND, grau);
  leiste(b, xm, BAND - 0.06, breit, 0.16, 0.12, sims);
  leiste(b, xm, SIMS, breit, 0.24, 0.18, sims);
  zinnen(b, X0, E0, { y0: SIMS + 0.1, luecke: LUECKE, oben: ZINNE, n: 7, kappe: sims });
  zinnen(b, E1, T0, { y0: SIMS + 0.1, luecke: LUECKE, oben: ZINNE, n: 7, kappe: sims });
  F.box((E0 + E1) / 2, SIMS + 0.1, -0.25, E1 - E0, LUECKE - SIMS - 0.1, 0.5, grau, { skip: 'bf' });
  // die linke Seite mit ihren Zinnen, die Rückseite und das flache Dach dahinter
  b.at(X0, 0, -TIEF / 2, -Math.PI / 2, () => {
    F.rect(0, 0, 0, TIEF, BAND, unten);
    F.rect(0, BAND, 0, TIEF, SIMS + 0.1 - BAND, grau);
    leiste(b, 0, BAND - 0.06, TIEF, 0.16, 0.12, sims);
    leiste(b, 0, SIMS, TIEF, 0.24, 0.18, sims);
    zinnen(b, -TIEF / 2, TIEF / 2 - 0.52, { y0: SIMS + 0.1, luecke: LUECKE, oben: ZINNE, n: 6, kappe: sims });
  });
  b.at(xm, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, breit, LUECKE, grau));
  F.box(xm + 0.25, SIMS + 0.4, -TIEF + 0.25, breit - 0.5, LUECKE - SIMS - 0.4, 0.5, grau, { skip: 'kb' });
  b.dach(() => F.quad([X0 + 0.5, SIMS + 0.4, -0.5], [T0, SIMS + 0.4, -0.5], [T0, SIMS + 0.4, -TIEF + 0.5], [X0 + 0.5, SIMS + 0.4, -TIEF + 0.5], sims));

  // links fünf Fenster je Stock, daneben ein ganz schmales
  for (const [y, h] of [[14.05, 1.2], [11.45, 1.2], [8.8, 1.2], [6.15, 1.35]]) {
    for (const x of [-22.1, -20.35, -18.55, -16.6, -14.5]) rotfenster(b, x, y, h);
    rotfenster(b, -12.65, y, h, 0.32);
  }
  // rechts unregelmäßig verteilt
  for (const [x, y, h] of [[-8.2, 14, 1.3], [-6, 14, 1.3], [-7.6, 10.75, 1.3], [-5.4, 10.75, 1.3], [-7.6, 8.3, 1.3], [-5.4, 8.3, 1.3], [-7.6, 5.72, 1.45], [-5.4, 5.72, 1.45], [-2.2, 14, 1.4], [0.8, 14, 1.4], [-2.2, 10.4, 1.4], [0.8, 10.4, 1.4], [-3, 5.95, 1.6], [-0.6, 5.95, 1.6], [1.8, 5.95, 1.6]]) rotfenster(b, x, y, h, 0.86);
  // das Rundbild von König Ludwig I., links und rechts davon je ein rundes Loch
  F.extrude(circle(0.42, lod ? 8 : 16).map(([p, q]) => [p - 0.65, q + 8.75]), 0, 0.1, relief, { caps: 'f' });
  if (!lod) F.extrude(circle(1, 9).map(([p, q]) => [p * 0.17 - 0.65, q * 0.25 + 8.77]), 0.1, 0.15, mix(relief, STEIN.bruch, 0.25), { caps: 'f' });
  for (const x of [-2.35, 1.05]) F.extrude(circle(0.26, lod ? 7 : 12).map(([p, q]) => [p + x, q + 8.75]), 0, 0.012, sims, FLACH);

  // unten links zwei Schaufenster und eine Tür, dann das große Steintor und eine kleine Bogentür
  const laden = (x, y, w, h, o = {}) => {
    F.rect(x, y, 0.012, w, h, o.rahmen ?? tief);
    G.rect(x, y + 0.1, 0.026, w - 0.2, h - 0.2, glas, { licht: true });
    if (!lod) for (let i = 1; i < (o.teile ?? 1); i++) F.rect(x - w / 2 + (w * i) / o.teile, y + 0.1, 0.04, 0.07, h - 0.2, o.rahmen ?? tief);
  };
  laden(-22.1, 0.55, 1.1, 2.1);
  laden(-20.5, 0.02, 1, 2.65);
  laden(-18.9, 0.55, 1, 2.1);
  bogen(b, -16.1, 2.5, 0, 3.5, { rand: 0.5, tor: holz });
  if (!lod) for (const s of [-0.8, -0.4, 0, 0.4, 0.8]) F.rect(-16.1 + s, 0.05, 0.1, s ? 0.03 : 0.07, 2.9 - Math.abs(s) * 0.6, tief);
  bogen(b, -13.3, 0.7, 0, 1.95, { rand: 0.2 });
  laden(-10.9, 0.02, 1, 2.35);
  // rechts das Fenster mit den vielen Scheiben und zwei breite flache Bögen
  laden(-7.4, 0.5, 2.5, 2.1, { teile: 4, rahmen: weiss });
  laden(-4.6, 0.02, 1.2, 2.5);
  bogen(b, -1.9, 2.3, 0, 3.4, { rand: 0, stich: 0.62, licht: true });
  bogen(b, 1.15, 2.4, 0, 3.4, { rand: 0, stich: 0.62, tor: rahmen, licht: true });
  for (const x of [-17.95, -14.2, -8.4]) wandlaterne(b, x, 3.3);
  F.box(xm, 0, 0.02, breit, 0.24, 0.08, stein, { skip: 'kb' });

  // der Vorsprung: er beginnt über dem Erdgeschoss auf einer Steinplatte und ragt oben über die Zinnen
  const [ew, em, vor] = [E1 - E0, (E0 + E1) / 2, 0.9];
  loft(F, [[[[E0 + 0.5, 0.06], [E1 - 0.5, 0.06], [E1 - 0.5, 0], [E0 + 0.5, 0]], 4.05], [[[E0 - 0.1, vor + 0.12], [E1 + 0.1, vor + 0.12], [E1 + 0.1, 0], [E0 - 0.1, 0]], 4.6], [[[E0 - 0.1, vor + 0.12], [E1 + 0.1, vor + 0.12], [E1 + 0.1, 0], [E0 - 0.1, 0]], 4.78]], stein, { bottom: true });
  b.at(em, 0, vor, 0, () => {
    F.rect(0, 4.78, 0, ew, SIMS + 0.7 - 4.78, grau);
    for (const [y, h] of [[14.05, 1.3], [11.45, 1.3], [8.8, 1.3], [6, 1.5]]) rotfenster(b, 0.1, y, h, 0.8);
    leiste(b, 0, SIMS + 0.5, ew, 0.24, 0.16, sims);
    zinnen(b, -ew / 2, ew / 2, { y0: SIMS + 0.7, luecke: LUECKE + 0.6, oben: ZINNE + 0.6, n: 2, kappe: sims });
  });
  for (const s of [-1, 1]) b.at(em + (s * ew) / 2, 0, vor / 2, (s * Math.PI) / 2, () => {
    F.rect(0, 4.78, 0, vor, LUECKE - 4.78, grau);
    for (const [y, h] of [[14.05, 1.3], [11.45, 1.3], [8.8, 1.3], [6, 1.5]]) fenster(b, 0, y, 0.5, h, { holz: weiss, quer: 2 });
  });
  b.dach(() => F.quad([E0 + 0.02, LUECKE, vor - 0.5], [E1 - 0.02, LUECKE, vor - 0.5], [E1 - 0.02, LUECKE, -0.02], [E0 + 0.02, LUECKE, -0.02], kappe));
}

// ---- Der Turm ------------------------------------------------------------------------------------------------------------------------
/** Eiserner Maueranker aus geraden Stücken, die Punkte sind [x, y]. */
const anker = (b, punkte) => { for (let i = 1; i < punkte.length; i++) b.F.rod([...punkte[i - 1], 0.05], [...punkte[i], 0.05], 0.045, FARBE.eisen, { seg: 4, caps: true }); };
function turm(b) {
  const { F, G, lod } = b;
  const { grau, unten, weiss, sims, tief, glas, rahmen, relief, schrift, kappe, stein } = FARBE;
  const [breit, tiefe] = [T1 - T0, 7.9];
  const [OBEN, RAND] = [26.6, 28.3];
  const vorn = 0.07;
  const cx = (T0 + T1) / 2;
  const cz = vorn - tiefe / 2;
  const seiten = [[0, breit, tiefe], [Math.PI / 2, tiefe, breit], [Math.PI, breit, tiefe], [-Math.PI / 2, tiefe, breit]];
  for (const [i, [a, w, t]] of seiten.entries()) b.at(cx + (Math.sin(a) * t) / 2, 0, cz + (Math.cos(a) * t) / 2, a, () => {
    F.rect(0, 0, 0, w, OBEN - 0.5, grau);
    zinnen(b, -w / 2 + (i % 2 ? 0.52 : 0), w / 2 - (i % 2 ? 0.52 : 0), { y0: OBEN - 0.5, luecke: OBEN, oben: RAND, n: 4, kappe });
    if (i === 0) {
      F.rect(0, 0, 0.012, w - 0.02, 3.3, unten);
      // oben die kleine Öffnung und das Schallfenster, darunter zwei Mal zwei spitze Bögen und zwei breite Fenster
      F.extrude(arch(0, 0.46, 24.6, 0.95, lod ? 3 : 6), 0, 0.02, tief, FLACH);
      F.extrude(arch(0, 1.2, 21.2, 1.75, lod ? 4 : 10), 0, 0.05, sims, { caps: 'f', bottom: true });
      F.extrude(arch(0, 0.92, 21.32, 1.5, lod ? 4 : 10), 0.05, 0.062, tief, FLACH);
      if (!lod) for (let k = 0; k < 6; k++) F.rect(0, 21.42 + k * 0.2, 0.075, 0.84 - (k > 4 ? 0.2 : 0), 0.08, sims);
      for (const y of [17.2, 13.75]) {
        F.box(0, y - 0.16, 0.05, 1.5, 0.14, 0.12, sims, { skip: 'k', bottom: true });
        for (const s of [-0.31, 0.31]) {
          F.extrude(arch(s, 0.5, y, 1.5, lod ? 2 : 5, true), 0, 0.02, tief, FLACH);
          G.rect(s, y + 0.1, 0.034, 0.3, 0.86, glas, { licht: b.brennt(s, y) });
        }
        F.box(0, y, 0.04, 0.1, 1, 0.08, relief, { skip: 'kb' });
      }
      for (const y of [9.9, 6.2]) {
        leiste(b, 0, y - 0.18, 1.7, 0.12, 0.12, sims);
        fenster(b, 0, y, 1.3, 1.65, { holz: weiss, quer: 2 });
        if (!lod) F.rect(0, y + 1.16, 0.1, 1.24, 0.09, weiss);
      }
      // das Bild von Don Juan de Austria zwischen zwei roten Schriftbändern
      F.box(-0.1, 4.35, 0.04, 0.84, 1, 0.1, stein, { skip: 'k', bottom: true });
      F.extrude(circle(0.32, lod ? 7 : 12).map(([p, q]) => [p - 0.1, q + 4.86]), 0.09, 0.115, relief, { caps: 'f' });
      for (const s of [-1, 1]) F.extrude(outward([[0.42, 4.6], [1.5, 4.72], [1.62, 5.2], [1.42, 5.22], [0.42, 5.12]].map(([p, q]) => [s * p - 0.1, q])), 0, 0.014, schrift, FLACH);
      F.extrude(outward([[-0.75, 3.82], [0.75, 3.82], [0.85, 4.18], [-0.85, 4.18]]), 0, 0.014, schrift, FLACH);
      // unten die kleine Bogentür und der Laden mit dem roten Stoffdach
      bogen(b, -2.35, 0.72, 0, 1.8, { rand: 0.12, farbe: rahmen, licht: true });
      F.rect(1.25, 0.02, 0.026, 2.6, 2.65, rahmen);
      for (const s of [-0.62, 0.62]) G.rect(1.25 + s, 0.14, 0.04, 1.06, 2.4, glas, { licht: true });
      b.dach(() => b.at(1.25, 0, 0, Math.PI / 2, () => F.extrude(outward([[0, 2.95], [0, 3.18], [-0.75, 2.86], [-0.75, 2.62], [-0.7, 2.62], [-0.7, 2.8]]), -1.5, 1.5, LACK.weinrot, { bottom: true })));
      if (lod) return;
      // die Maueranker in Form von Buchstaben: S, M, R
      anker(b, [[-2.32, 24.1], [-2.5, 24.3], [-2.72, 24.05], [-2.62, 23.7], [-2.42, 23.4], [-2.5, 23.05], [-2.75, 23.1]]);
      anker(b, [[-2.95, 21.6], [-2.88, 22.3], [-2.72, 22.4], [-2.6, 22.1], [-2.6, 21.65]]);
      anker(b, [[-2.6, 22.1], [-2.48, 22.4], [-2.3, 22.3], [-2.22, 21.6]]);
      anker(b, [[-2.85, 19.6], [-2.62, 20.1], [-2.4, 20.5], [-2.45, 20.9], [-2.75, 20.9], [-2.9, 20.5], [-2.62, 20.1], [-2.25, 19.6]]);
    }
    // rechts um die Ecke drei gekreuzte Anker und ein Schlitz
    if (i === 1) {
      F.rect(-1.9, 20.6, 0.012, 0.12, 1.2, tief);
      if (!lod) for (const y of [23.9, 21.7, 19.7]) for (const s of [-1, 1]) anker(b, [[2.6 - s * 0.34, y - 0.52], [2.6 + s * 0.34, y + 0.52]]);
    }
  });
  b.dach(() => F.quad([T0 + 0.5, OBEN - 0.1, cz + tiefe / 2 - 0.5], [T1 - 0.5, OBEN - 0.1, cz + tiefe / 2 - 0.5], [T1 - 0.5, OBEN - 0.1, cz - tiefe / 2 + 0.5], [T0 + 0.5, OBEN - 0.1, cz - tiefe / 2 + 0.5], sims));
}

// ---- Das gelbe Haus mit dem geschwungenen Giebel ----------------------------------------------------------------------------------------
function gelbesHaus(b) {
  const { F, lod } = b;
  const { gelb, pfirsich, streifen, fuge, stein, weiss, ziegel, biber, tief, eisen, kupfer, kamin, glas } = FARBE;
  const r = (G1 - T1) / 2;
  const [LANG, U, H, K, O] = [14.6, 4.5, 11.3, 15.1, 18.35]; // Tiefe, Band, Traufe, zweites und drittes Gesims
  const [FIRST, SPITZE] = [20.5, 21.1];
  const graufenster = (x, y, h = 1.45) => fenster(b, x, y, 0.98, h, { rahmen: stein, rand: 0.2, holz: weiss, quer: 2 });
  /** Weißer Streifen mit Fugen an der Hausecke. */
  const eckband = (x, w) => {
    F.box(x, 0.3, 0.02, w, H - 0.3, 0.08, streifen, { skip: 'kbt' });
    if (!lod) for (let y = U + 0.5; y < H - 0.3; y += 0.36) F.rect(x, y, 0.064, w - 0.1, 0.03, fuge);
  };
  b.at((T1 + G1) / 2, 0, 0.14, 0, () => {
    F.rect(0, 0, 0, 2 * r, U, pfirsich);
    F.rect(0, U, 0, 2 * r, H + 0.1 - U, gelb);
    F.box(0, 0, 0.02, 2 * r - 1.7, 0.3, 0.08, stein, { skip: 'kb' });
    // unten drei Bögen aus grauem Stein, der mittlere mit einem Gitter über der Tür
    for (const x of [-4.15, 0, 4.15]) {
      bogen(b, x, 2.05, 0, 3.1, { rand: 0.34, licht: x !== 0 });
      if (!x && !lod) for (let i = 1; i < 6; i++) { const a = (i / 6) * Math.PI; F.rod([0, 2.1, 0.12], [Math.cos(a) * 0.96, 2.1 + Math.sin(a) * 0.96, 0.12], 0.02, eisen, { seg: 4, caps: true }); }
    }
    F.box(0, 2, 0.1, 2.05, 0.12, 0.06, eisen, { skip: 'k', bottom: true });
    // zwei Stockwerke mit je vier Fenstern zwischen weißen Streifen
    for (const s of [-1, 1]) eckband(s * (r - 0.44), 0.84);
    for (const x of [-2.9, 0, 2.9]) F.box(x, U + 0.3, 0.02, 0.44, H - U - 0.3, 0.07, streifen, { skip: 'ktb' });
    leiste(b, 0, U, 2 * r - 0.03, 0.3, 0.09, streifen);
    leiste(b, 0, 7.86, 2 * r - 0.03, 0.26, 0.09, streifen);
    for (const x of [-4.35, -1.45, 1.45, 4.35]) { graufenster(x, 5.5); graufenster(x, 8.78); }

    // der Giebel: über jedem Gesims ein schmaler Streifen Ziegel
    const n = lod ? 4 : 9;
    const kehle = (x0, y0, x1, y1) => Array.from({ length: n + 1 }, (_, i) => { const t = ((i / n) * Math.PI) / 2; return [x0 + (x1 - x0) * Math.sin(t), y0 + (y1 - y0) * (1 - Math.cos(t))]; });
    const rand = (kurve, dx) => outward([...kurve, ...kurve.map(([x, y]) => [x - dx, y]).reverse()]);
    const gesims = (y, w) => {
      leiste(b, 0, y, w, 0.24, 0.2, streifen);
      leiste(b, 0, y + 0.24, w + 0.16, 0.16, 0.36, streifen);
      b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.46, y + 0.38], [-0.46, y + 0.46], [0.06, y + 0.66], [0.06, y + 0.38]]), -w / 2 - 0.1, w / 2 + 0.1, biber, { bottom: true })));
    };
    gesims(H, 2 * r - 0.02);
    gesims(K, 10.7);
    leiste(b, 0, O, 7.7, 0.22, 0.2, streifen);
    leiste(b, 0, O + 0.22, 8, 0.16, 0.36, streifen);
    // erste Stufe mit den beiden Schnecken, zweite Stufe mit Kugeln auf kleinen Sockeln
    const spiegel = p => p.map(([x, y]) => [-x, y]).reverse();
    const stufe = kurve => outward([...kurve, ...spiegel(kurve)]);
    const [a1, a2] = [[[r - 0.12, H + 0.3], [r - 0.06, H + 1.05], ...kehle(r - 0.16, H + 1.45, 5.02, K + 0.1).slice(1)], [[5.3, K + 0.3], [5.3, K + 0.98], [4.86, K + 0.98], ...kehle(4.86, K + 1, 3.66, O + 0.1)]];
    F.extrude(stufe(a1), -0.5, -0.02, gelb, { caps: 'fb' });
    F.extrude(stufe(a2), -0.5, -0.02, gelb, { caps: 'fb' });
    for (const s of [-1, 1]) {
      const seite = p => p.map(([x, y]) => [s * x, y]);
      F.extrude(outward(seite(rand(kehle(r - 0.16, H + 1.45, 5.02, K), 0.24))), -0.02, 0.05, streifen, { caps: 'f' });
      F.extrude(outward(seite(rand(kehle(4.86, K + 1, 3.66, O), 0.24))), -0.02, 0.05, streifen, { caps: 'f' });
      // die Schnecke: ein weißes Band, das sich nach innen dreht
      const [mx, my] = [r - 0.82, H + 1.24];
      if (lod) F.extrude(circle(0.56, 8).map(([px, py]) => [s * mx + px, my + py]), -0.02, 0.05, streifen, { caps: 'f' });
      else {
        const spirale = Array.from({ length: 27 }, (_, i) => { const t = i / 26; const a = -0.6 - t * 1.75 * 2 * Math.PI; return [a, 0.64 - 0.54 * t]; });
        const band = [...spirale, ...spirale.map(([a, q]) => [a, q - 0.05 - 0.09 * (q / 0.64)]).reverse()].map(([a, q]) => [mx + Math.cos(a) * q, my + Math.sin(a) * q]);
        F.extrude(outward(seite(band)), -0.02, 0.05, streifen, { caps: 'f' });
      }
      F.box(s * (r - 0.75), H + 0.42, 0.01, 1.2, 0.3, 0.09, streifen, { skip: 'kb' });
      F.box(s * 5.08, K + 0.5, 0.01, 0.36, 0.46, 0.09, streifen, { skip: 'kb' });
      F.box(s * 5.08, K + 0.96, -0.24, 0.56, 0.1, 0.62, streifen, { bottom: true });
      F.cyl(s * 5.08, K + 1.05, -0.24, 0.12, 0.09, 0.2, kupfer, { seg: 6 });
      F.ball(s * 5.08, K + 1.48, -0.24, 0.27, kupfer, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
    }
    for (const [liste, y0, y1] of [[[-4.76, -3.95, -1.33, 1.33, 3.95, 4.76], H + 0.4, K], [[-3.4, 0, 3.4], K + 0.4, O]]) for (const x of liste) F.box(x, y0, 0, 0.44, y1 - y0, 0.07, streifen, { skip: 'ktb' });
    for (const x of [-2.64, 0, 2.64]) graufenster(x, H + 1, 1.5);
    for (const x of [-1.7, 1.7]) graufenster(x, K + 0.9, 1.5);
    // das Giebeldreieck mit dem runden Fenster, obenauf die große Kugel
    const [d, y0] = [4.05, O + 0.38];
    F.extrude([[-d + 0.3, y0 - 0.1], [d - 0.3, y0 - 0.1], [0, SPITZE - 0.2]], -0.5, -0.02, gelb, { caps: 'fb' });
    for (const s of [-1, 1]) F.extrude(outward([[s * d, y0], [s * (d - 0.8), y0], [0, SPITZE - 0.5], [0, SPITZE], [s * 1.6, SPITZE - 1.18]]), -0.5, 0.2, streifen, { caps: 'fb', bottom: true });
    F.extrude(circle(0.5, lod ? 8 : 14).map(([p, q]) => [p, q * 0.86 + 19.55]), -0.02, 0.05, stein, { caps: 'f' });
    F.extrude(circle(0.34, lod ? 8 : 14).map(([p, q]) => [p, q * 0.86 + 19.55]), 0.05, 0.062, glas, FLACH);
    if (!lod) { F.rect(0, 19.27, 0.075, 0.05, 0.56, weiss); F.rect(0, 19.53, 0.075, 0.6, 0.05, weiss); }
    F.frust(0, SPITZE - 0.12, -0.2, 0.62, 0.62, 0.3, 0.3, 0.5, kupfer, {});
    F.ball(0, SPITZE + 0.72, -0.2, 0.4, kupfer, { ws: lod ? 6 : 12, hs: lod ? 4 : 8 });

    // das Dach: unten steil, oben flacher, der First läuft nach hinten
    const [xa, xk, yk] = [r + 0.2, 5, 15];
    b.dach(() => {
      for (const s of [-1, 1]) {
        const flaeche = (x1, y1, x2, y2, farbe) => { const p = [[s * x1, y1, -0.4], [s * x1, y1, -LANG], [s * x2, y2, -LANG], [s * x2, y2, -0.4]]; F.quad(...(s > 0 ? p : p.reverse()), farbe); };
        flaeche(xa, H - 0.02, xk, yk, ziegel);
        // (die Kante taucht in das steile Dach: Darüber schien der Himmel durch)
        flaeche(xk + 0.12, yk - (0.12 * (yk - H)) / (xa - xk) - 0.02, 0, FIRST, biber);
      }
    });
    const hinten = [[-r, 0], [r, 0], [r, H - 0.1], [xk, yk - 0.1], [0, FIRST - 0.1], [-xk, yk - 0.1], [-r, H - 0.1]];
    b.at(0, 0, -LANG + 0.3, Math.PI, () => F.poly(hinten.map(([x, y]) => [x, y, 0]), gelb));
    // vorn schließt sie das Dach hinter dem Giebel: Neben seinen Schnecken sah man sonst darunter hindurch
    F.poly([[xa - 0.03, H], [xk, yk - 0.03], [0, FIRST - 0.05], [-xk, yk - 0.03], [0.03 - xa, H]].map(([x, y]) => [x, y, -0.5]), gelb, { k: 0.8 });
    for (const s of [-1, 1]) {
      F.box(s * (r + 0.12), H - 0.32, -LANG / 2 - 0.1, 0.24, 0.3, LANG - 0.4, streifen, { bottom: true });
      F.box(s * (r + 0.26), H - 0.12, -LANG / 2 - 0.1, 0.14, 0.14, LANG - 0.6, eisen, { bottom: true });
    }
    b.at(-r, 0, -LANG / 2, -Math.PI / 2, () => F.rect(0.15, 0, 0, LANG - 0.3, H - 0.1, gelb)); // (vorn bis an die Vorderwand)
    // rechts um die Ecke: das Eckband, unten ein großes Bogenfenster, oben je ein Fenster, im Dach eine Gaube
    b.at(r, 0, 0, Math.PI / 2, () => {
      F.rect(LANG / 2 - 0.15, 0, 0, LANG - 0.3, H - 0.1, gelb);
      eckband(0.45, 0.84);
      bogen(b, 4.2, 2.1, 0.75, 2.5, { rand: 0.16, farbe: streifen, licht: true });
      if (!lod) for (const x of [3.7, 4.2, 4.7]) F.rect(x, 0.9, 0.12, 0.06, x === 4.2 ? 2.2 : 1.98, weiss);
      if (!lod) for (const y of [1.6, 2.3]) F.rect(4.2, y, 0.121, 1.9, 0.06, weiss);
      graufenster(4.6, 5.5);
      graufenster(4.6, 8.78);
      F.box(0.98, 0.3, 0.06, 0.13, H - 0.5, 0.13, eisen, { skip: 'k', bottom: true });
    });
    b.at(r - 0.55, 0, -5.4, Math.PI / 2, () => {
      F.box(0, 12.3, -0.7, 1.1, 1.5, 1.4, kamin, { skip: 'kbt' });
      fenster(b, 0, 12.55, 0.7, 1.05, { holz: weiss });
      b.dach(() => F.extrude([[-0.78, 13.72], [0.78, 13.72], [0.78, 13.86], [0, 14.5], [-0.78, 13.86]], -1.9, 0.2, kamin, { bottom: true }));
    });
    // der hohe dunkle Kamin mit seinem Ziegeldach
    F.box(1.5, 17, -9.2, 1.1, 5, 1.5, kamin, { skip: 'b' });
    if (!lod) for (const z of [-9.55, -8.85]) b.at(2.05, 0, z, Math.PI / 2, () => F.rect(0, 21.2, 0.012, 0.3, 0.5, tief));
    b.dach(() => b.at(1.5, 0, -9.2, 0, () => F.extrude([[-0.68, 22], [0.68, 22], [0.68, 22.1], [0, 22.55], [-0.68, 22.1]], -0.88, 0.88, ziegel, { bottom: true })));
  });
}

export const haidplatzRegensburg = bauwerk(46.6, 15, 28.4, b => {
  fluegel(b);
  turm(b);
  gelbesHaus(b);
});

// ---- Hinter dem Platz: Salzstadel, Brückturm und die Steinerne Brücke, von der Donau aus gesehen -----------------------------------------
const DONAU = {
  putz: mix(FASSADE.nebel, FASSADE.creme, 0.5), dach: mix(DECKE.braun, DECKE.terra, 0.3), turm: mix(LACK.lachs, STEIN.tufflicht, 0.45), kante: mix(STEIN.tufflicht, FASSADE.creme, 0.4),
  bruecke: mix(STEIN.kalk, STEIN.grauwacke, 0.35), kai: mix(STEIN.grauwacke, STEIN.bruch, 0.4), wasser: mix(SURF, LACK.see, 0.55), grund: mix(LACK.see, P.ink, 0.45), helm: mix(DECKE.schiefer, P.darkMetal, 0.4),
};
export const donauufer = teil(44, 16, 34, b => {
  const { F, W, lod } = b;
  const { PI } = Math;
  // Kaimauer und Fluss davor
  F.box(0, 0, -8.6, 44, 1.7, 7.2, DONAU.kai);
  F.box(0, 0, -2.5, 43.4, 0.1, 5, DONAU.grund, { skip: 'b' });
  W.poolRect(0, 0.42, -2.6, 43.2, 4.8, DONAU.wasser, { rings: 0.08 });
  F.box(0, 0, -0.06, 44, 0.7, 0.4, DONAU.kai);
  for (const s of [-1, 1]) F.box(s * 21.8, 0, -2.6, 0.4, 0.7, 4.7, DONAU.kai);
  // Salzstadel: links der weiße Giebel, darüber das riesige Dach mit den schrägen Reihen der Luken
  const [sx, sw, st, wand, first] = [-12.2, 17, 10, 8.4, 20.6];
  b.at(sx, 1.7, -5.4, 0, () => {
    F.box(0, 0, -st / 2, sw, wand, st, DONAU.putz, { skip: 'b' });
    b.gable(0, wand, -st / 2, sw, st, first - wand, DONAU.dach, { axis: 'x', og: 0.2, oe: 0.35, giebel: DONAU.putz });
    if (!lod) {
      for (const [y, n] of [[2.2, 6], [5.4, 6]]) for (let i = 0; i < n; i++) b.win((i - (n - 1) / 2) * 2.7, y, 0.62, 0.8, { flat: true });
      b.at(-sw / 2, 0, -st / 2, -PI / 2, () => { for (const [y, n] of [[2.2, 3], [5.4, 3], [9, 3], [12, 2], [15, 1]]) for (let i = 0; i < n; i++) b.win((i - (n - 1) / 2) * 2.4, y, 0.6, 0.75, { flat: true }); });
    }
    // Luken: zwei Reihen, jede läuft schräg über das Dach
    const steil = (first - wand) / (st / 2);
    for (const x of [-4.2, 2.6]) for (let i = 0; i < 4; i++) {
      const y = wand + 1.5 + i * 2.5;
      const z = -(y - wand) / steil;
      F.extrude([[x + i * 0.75 - 0.6, y - 0.1], [x + i * 0.75 + 0.6, y - 0.1], [x + i * 0.75, y + 1.1]], z - 1, z + 0.34, DONAU.putz);
    }
  });
  // Torbau und Brückturm in Lachsrosa mit weißen Ecken, Uhr und geschweifter Haube
  const [tx, tb, th] = [1.2, 5.4, 19];
  F.box(tx, 1.7, -8.4, tb, th - 1.7, tb, DONAU.turm, { skip: 'b' });
  for (const s of [-1, 1]) for (const z of [-8.4 - tb / 2 + 0.3, -8.4 + tb / 2 - 0.3]) F.box(tx + s * (tb / 2 - 0.27), 1.7, z, 0.66, th - 1.7, 0.66, DONAU.kante, { skip: 'b' });
  F.box(tx, th, -8.4, tb + 0.8, 0.5, tb + 0.8, DONAU.kante, { bottom: true });
  b.dach(() => {
    F.frust(tx, th + 0.5, -8.4, tb + 0.6, tb + 0.6, 2, 2, 2.3, DONAU.helm);
    F.lathe(tx, th + 2.8, -8.4, [[1.45, 2], [1.55, 2.2], [1.05, 2.9], [1.15, 3.5], [0.5, 4.4], [0.08, 6.4]], DONAU.helm, { seg: lod ? 8 : 14, bottom: true });
  });
  F.cyl(tx, th + 2.7, -8.4, 1.05, 1.05, 2.2, mix(DONAU.helm, P.ink, 0.4), { seg: lod ? 6 : 10 });
  for (const [dx, dz, dreh] of [[0, tb / 2, 0], [tb / 2, 0, PI / 2], [-tb / 2, 0, -PI / 2]]) b.at(tx + dx, 0, -8.4 + dz, dreh, () => {
    b.at(0, 0, 0.02, 0, () => clock(b, 0, th - 5, 1.35));
    if (!lod) for (const [x, y] of [[-1.3, th - 2.2], [1.3, th - 2.2], [0, th - 8.2], [0, th - 11.4]]) b.win(x, y, 0.6, 0.85, { frame: LACK.weinrot, flat: true });
  });
  F.box(-2.6, 1.7, -8.6, 2.4, 8.6, 4.4, DONAU.turm, { skip: 'b' });
  b.gable(-2.6, 10.3, -8.6, 2.4, 4.4, 1.6, DONAU.dach, { axis: 'x', og: -0.05, oe: 0.3 });
  // Die Brücke: ein Bogen am Ufer, zwei über dem Wasser, dazwischen Pfeiler mit spitzen Eisbrechern, rechts die Rampe ans andere Ufer
  const [x0, x1, bahn, dick] = [tx + tb / 2, 21.8, 6.9, 4.4];
  const boegen = [[6.3, 3.8, 5.2], [12.2, 5.2, 5.6], [18.6, 4.6, 5.4]].map(([x, w, hoch]) => arch(x, w, 0, hoch, lod ? 6 : 12));
  // Beide Brüstungen beginnen auf der Oberkante des Mauerwerks.
  // Sonst liegen an den Stirnseiten zwei verschieden helle Steine in derselben Ebene.
  const kante = [[x0, bahn], [12, bahn + 0.35], [x1, bahn - 0.4]];
  const bruestung = [...kante, ...kante.map(([x, y]) => [x, y + 0.95]).reverse()];
  F.extrude([[x0, 0], [x1, 0], ...kante.slice().reverse()], -7.6, -7.6 + dick, DONAU.bruecke, { holes: boegen });
  F.extrude(bruestung, -7.6 + dick - 0.35, -7.6 + dick + 0.12, DONAU.kante);
  F.extrude(bruestung, -7.72, -7.25, DONAU.kante);
  for (const x of [9, 15.6]) F.extrude([[x - 0.72, 0], [x + 0.72, 0], [x + 0.72, 2.6], [x - 0.72, 2.6]], -3.2, -1.9, DONAU.bruecke);
  // Das Ufer gegenüber mit Büschen
  F.box(21.4, 0, -5.4, 1.1, bahn - 0.6, 5.4, DONAU.kai);
  for (const [x, z, r, y] of [[20.9, -1.5, 1.2, 0.7], [21, -9, 1.6, 0.7], [-21, -2, 0.9, 0.4]]) busch(b, x, y + r * 0.6, z, r);
});
