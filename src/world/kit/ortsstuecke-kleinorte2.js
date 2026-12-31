// Kleine Stücke am Platz, Orte mit fünf bis neun Gags im Archiv, erster Teil. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster,
// Schauseite nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-kleinorte2.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { ring, schlaufe, vier, pinselzahl, weicheBahn, LEUCHTGRUEN } from './feinbau.js';
import { augen, korn, leicht, rohr } from './ortsstuecke-kleinorte.js';

const tinte = PAL.ink;
const weiss = PAL.marking;
const rot = PAL.red;
const senf = PAL.awning[3];
const blau = PAL.awning[1];
const gruen = PAL.awning[2];
const chrom = PAL.steel;
const holz = PAL.trunk;
const hellholz = PAL.wood;
const rosa = PAL.blossom[0];
const rund = { ws: 8, hs: 5 };
const klein = { ws: 5, hs: 3 };
const stab = { seg: 5, caps: true };
const schein = { flat: true, k: 0.82 };
const TAU = Math.PI * 2;
// Stoff und Teig brauchen eine feste Zahl an Teilen, sonst werden große weiche Körper teuer
const stoff = (lod, ws = 18) => ({ ws: lod ? 8 : ws, hs: lod ? 5 : Math.round(ws * 0.55), fest: true });

// Gründau. Das grüne Rutschauto wurde einen Euro billiger, weil die Hupe schwieg. Sie liegt daneben.
function hupenauto(b) {
  const { F, L, lod } = b;
  // die Decke des Standes, mit Fransen
  F.rbox(0, 0, 0, 1.56, 0.014, 1.06, 0.03, PAL.wall[2]);
  for (const z of [-0.38, 0.38]) F.box(0, 0.012, z, 1.52, 0.006, 0.07, weiss);
  for (const x of [-0.6, 0.6]) F.box(x, 0.0125, 0, 0.07, 0.008, 1.02, weiss);
  if (!lod) for (let i = 0; i < 13; i++) for (const s of [-1, 1]) F.box(s * 0.81, 0, -0.48 + i * 0.08, 0.07, 0.008, 0.02, weiss, { skip: 'b' });
  b.organisch(() => b.xf([-0.12, 0, -0.06], [0, Math.PI + 0.62, 0], 1.08, () => {
    // Räder
    for (const x of [-0.34, 0.36]) for (const s of [-1, 1]) {
      F.rod([x, 0.13, s * 0.15], [x, 0.13, s * 0.27], 0.13, tinte, { seg: lod ? 9 : 20, caps: true });
      F.rod([x, 0.13, s * 0.265], [x, 0.13, s * 0.28], 0.066, senf, { seg: lod ? 7 : 14, caps: true });
      F.ball(x, 0.13, s * 0.28, 0.022, weiss, klein);
    }
    // die Wanne: vorn die runde Haube, in der Mitte der Sattel, hinten hoch
    const lack = gruen;
    F.ball(0.33, 0.31, 0, 0.25, lack, { ...stoff(lod), sx: 1.05, sy: 0.82, sz: 0.9 });
    F.ball(-0.03, 0.27, 0, 0.225, lack, { ...stoff(lod), sx: 1.75, sy: 0.74, sz: 0.94 });
    F.ball(-0.4, 0.33, 0, 0.21, lack, { ...stoff(lod), sx: 0.95, sy: 0.92, sz: 0.95 });
    F.ball(-0.1, 0.405, 0, 0.125, PAL.fir, { ...stoff(lod, 14), sx: 1.45, sy: 0.32, sz: 0.95, laub: false });
    // Gesicht an der Haube
    for (const s of [-1, 1]) {
      L.ball(0.52, 0.38, s * 0.125, 0.055, PAL.brass, { ...rund, sx: 0.55, flat: true });
      if (!lod) F.ball(0.552, 0.385, s * 0.122, 0.022, tinte, { ...klein, sx: 0.5 });
      F.ball(0.5, 0.29, s * 0.17, 0.034, rosa, { ...klein, sx: 0.5 });
    }
    rohr(F, [[0.535, 0.285, -0.1], [0.578, 0.25, -0.05], [0.588, 0.24, 0], [0.578, 0.25, 0.05], [0.535, 0.285, 0.1]], 0.011, tinte, 5, 2);
    // Lenkrad auf der schrägen Säule, in der Mitte klebt ein Pflaster, wo die Hupe war
    F.rod([0.2, 0.46, 0], [0.09, 0.68, 0], 0.028, tinte, { seg: 8, caps: true });
    b.xf([0.085, 0.69, 0], [0, 0, 0.46], 1, () => {
      F.torus(0, 0, 0, 0.15, 0.024, tinte, { seg: lod ? 9 : 22, tube: lod ? 4 : 7 });
      F.lathe(0, -0.02, 0, [[0.07, 0], [0.075, 0.02], [0.06, 0.035]], senf, { seg: lod ? 7 : 14 });
      for (let i = 0; i < 3; i++) F.rod([0, 0, 0], [Math.cos((i * TAU) / 3) * 0.14, 0, Math.sin((i * TAU) / 3) * 0.14], 0.013, tinte, stab);
      if (!lod) for (const w of [0.7, -0.7]) F.bau.xf([0, 0.014, 0], [0, w, 0], 1, () => F.rbox(0, 0, 0, 0.13, 0.008, 0.032, 0.012, PAL.wall[0]));
    });
    // die Prüfplakette hinten an der Seite ist abgelaufen
    F.rod([-0.42, 0.36, -0.204], [-0.42, 0.36, -0.196], 0.075, weiss, { seg: lod ? 8 : 18, caps: true });
    F.rod([-0.42, 0.36, -0.209], [-0.42, 0.36, -0.2], 0.05, PAL.orange, { seg: lod ? 7 : 14, caps: true });
    if (!lod) for (let i = 0; i < 12; i++) F.ball(-0.42 + Math.sin((i / 12) * TAU) * 0.062, 0.36 + Math.cos((i / 12) * TAU) * 0.062, -0.205, 0.006, tinte, { ws: 4, hs: 2, fest: true });
    for (const s of [-1, 1]) F.rod([-0.46, 0.36 - s * 0.04, -0.211], [-0.38, 0.36 + s * 0.04, -0.211], 0.007, rot, stab);
  }), FIGUR);
  // die Hupe: Ballhupe mit einem Riss, daneben auf der Decke
  b.xf([0.02, 0.09, 0.42], [0, 0.3, 0.06], 1.15, () => {
    F.ball(-0.12, 0, 0, 0.07, rot, { ...rund, sx: 1.15 });
    F.rod([-0.05, 0, 0], [0.1, 0.0, 0], 0.017, PAL.brass, { seg: 7, caps: true });
    F.bau.xf([0.08, 0, 0], [0, 0, -Math.PI / 2], 1, () => F.lathe(0, 0, 0, [[0.018, 0], [0.026, 0.05], [0.07, 0.12], [0.075, 0.13], [0.055, 0.115]], PAL.brass, { seg: lod ? 7 : 14, top: true }));
    if (!lod) rohr(F, [[-0.16, 0.055, 0.03], [-0.13, 0.05, 0.05], [-0.14, 0.02, 0.068], [-0.1, 0.0, 0.07]], 0.005, tinte, 4);
  });
  // Preisschild: erst fünf, dann vier Euro
  b.xf([0.57, 0.004, -0.14], [0, -0.28, 0], 1.04, () => {
    b.xf([0, 0, 0], [-0.13, 0, 0], 1, () => {
      F.rbox(0, 0.02, 0, 0.42, 0.96, 0.024, 0.02, PAL.wood);
      F.rbox(0, 0.34, 0.012, 0.37, 0.6, 0.014, 0.015, weiss);
      pinselzahl(F, '5 €', 0, 0.76, 0.026, 0.13, 0.009, PAL.granite);
      F.rod([-0.13, 0.77, 0.033], [0.13, 0.89, 0.033], 0.012, rot, stab);
      pinselzahl(F, '4 €', 0, 0.45, 0.028, 0.18, 0.016, rot);
    });
    F.rod([0, 0.014, -0.34], [0, 0.74, -0.11], 0.014, PAL.wood, stab);
  });
  // der rosa Plüschhund vom Nachbarstand sitzt dabei
  b.organisch(() => b.xf([0.52, 0.012, 0.32], [0, -0.35, 0], 1, () => {
    F.ball(0, 0.13, 0, 0.115, rosa, { ...stoff(lod, 14), sy: 1.12 });
    F.ball(0, 0.32, 0.03, 0.115, rosa, { ...stoff(lod, 16), sy: 0.94 });
    F.ball(0, 0.295, 0.125, 0.05, weiss, { ...rund, sy: 0.8 });
    F.ball(0, 0.318, 0.168, 0.018, tinte, klein);
    for (const s of [-1, 1]) {
      F.ball(s * 0.11, 0.31, 0.02, 0.052, PAL.roeschen[1], { ...rund, sx: 0.5, sy: 1.5 });
      F.ball(s * 0.075, 0.035, 0.085, 0.045, weiss, { ...rund, sy: 0.75, sz: 1.3 });
    }
    augen(b, 0.045, 0.355, 0.128, 0.015);
    F.torus(0, 0.225, 0.015, 0.075, 0.013, blau, { seg: lod ? 7 : 14, tube: 5 });
  }), FIGUR);
  return { w: 1.72, d: 1.2, h: 1.04, fleck: [1.5, 1.0] };
}

// Siegen. Der Spruch der Stadt als Treppchen: Oben steht der Sieger und weint.
function siegerpodest(b) {
  const { F, lod } = b;
  // drei Stufen mit Kante
  const stufe = (x, h, farbe, zahl) => {
    F.rbox(x, 0, -0.04, 0.52, h - 0.05, 0.6, 0.03, farbe);
    F.rbox(x, h - 0.06, -0.04, 0.55, 0.06, 0.64, 0.025, weiss);
    F.rod([x, h * 0.5 - 0.02, 0.25], [x, h * 0.5 - 0.02, 0.272], Math.min(0.17, h * 0.42), weiss, { seg: lod ? 10 : 24, caps: true });
    const k = Math.min(0.2, h * 0.5);
    pinselzahl(F, zahl, x - (zahl === '1' ? k * 0.06 : 0), h * 0.5 - 0.02 - k / 2, 0.282, k, k * 0.085, farbe);
  };
  stufe(0, 0.66, rot, '1');
  stufe(-0.535, 0.44, blau, '2');
  stufe(0.535, 0.32, gruen, '3');
  // ein Pokal mit Gesicht
  const pokal = (x, y, k, farbe, traurig) => b.organisch(() => b.xf([x, y, -0.02], [0, 0, 0], k, () => {
    F.rbox(0, 0, 0, 0.3, 0.09, 0.26, 0.03, tinte);
    F.lathe(0, 0.09, 0, [[0.11, 0], [0.09, 0.025], [0.035, 0.06], [0.035, 0.11], [0.07, 0.15]], farbe, { seg: lod ? 8 : 16 });
    F.lathe(0, 0.22, 0, [[0.06, 0], [0.16, 0.05], [0.215, 0.15], [0.225, 0.28], [0.24, 0.36], [0.25, 0.375], [0.235, 0.385], [0.2, 0.35]], farbe, { seg: lod ? 9 : 22, top: true });
    for (const s of [-1, 1]) rohr(F, [[s * 0.215, 0.54, 0], [s * 0.33, 0.56, 0], [s * 0.36, 0.45, 0], [s * 0.29, 0.36, 0], [s * 0.18, 0.35, 0]], 0.022, farbe, 6, 2);
    // Augen groß auf dem Kelch
    for (const s of [-1, 1]) {
      F.ball(s * 0.082, 0.47, 0.205, 0.042, weiss, { ...rund, sy: 1.15, sz: 0.5 });
      F.ball(s * 0.078, 0.462 - (traurig ? 0.012 : 0), 0.222, 0.024, tinte, { ...klein, sz: 0.5 });
      F.ball(s * 0.15, 0.4, 0.165, 0.028, rosa, { ws: 7, hs: 3, fest: true, sz: 0.5 });
      if (traurig) F.rod([s * 0.13, 0.528, 0.19], [s * 0.05, 0.556, 0.215], 0.009, tinte, stab);
    }
    const m = traurig ? -1 : 1;
    rohr(F, [[-0.06, 0.39 + 0.012 * m, 0.2], [-0.03, 0.39 - 0.014 * m, 0.214], [0.03, 0.39 - 0.014 * m, 0.214], [0.06, 0.39 + 0.012 * m, 0.2]], 0.009, tinte, 5, 3);
  }), FIGUR);
  pokal(0, 0.66, 1.22, PAL.gold, true);
  pokal(-0.535, 0.44, 0.92, PAL.concrete, false);
  pokal(0.535, 0.32, 0.8, PAL.roof[2], false);
  // Tränen laufen herunter und stehen als Pfütze auf der Stufe
  for (const [x, y, z, r] of [[-0.135, 1.12, 0.215, 0.026], [0.128, 1.06, 0.2, 0.022], [-0.14, 0.99, 0.18, 0.02]]) {
    F.ball(x, y, z, r, PAL.water, { ...rund, sy: 1.35 });
    if (!lod) F.lathe(x, y + r * 0.7, z, [[r * 0.72, 0], [0, r * 1.9]], PAL.water, { seg: 7 });
  }
  F.ball(-0.12, 0.66, 0.2, 0.1, PAL.water, { ...rund, sy: 0.1, sz: 0.6, lat: [0, 1.571] });
  // der Siegerkranz liegt am Boden, Konfetti ringsum
  b.xf([0.6, 0.026, 0.44], [-Math.PI / 2, 0, 0.5], 1, () => {
    const n = lod ? 9 : 18;
    for (let i = 0; i < n; i++) {
      const w = (i / n) * TAU;
      F.ball(Math.cos(w) * 0.115, Math.sin(w) * 0.115, (i % 2) * 0.016, 0.044, i % 2 ? PAL.fir : gruen, { ws: 5, hs: 2, fest: true, sz: 0.55, laub: false });
    }
    for (const s of [-1, 1]) vier(F, [s * 0.01, -0.105, 0.036], [s * 0.035, -0.1, 0.036], [s * 0.1, -0.148, 0.05], [s * 0.06, -0.15, 0.05], rot);
    F.ball(0, -0.1, 0.034, 0.026, rot, klein);
  });
  if (!lod) for (const [x, z, w, c] of [[-0.7, 0.42, 0.3, rot], [-0.46, 0.5, 1.1, senf], [-0.24, 0.4, -0.5, blau], [0.02, 0.48, 0.8, gruen], [0.2, 0.38, 0.1, senf], [-0.08, 0.36, 1.4, rosa], [0.8, 0.44, 0.6, blau], [-0.6, 0.34, 0.9, gruen]])
    F.bau.xf([x, 0, z], [0, w, 0], 1, () => F.box(0, 0, 0, 0.05, 0.008, 0.032, c));
  return { w: 1.78, d: 1.24, h: 1.45, fleck: [1.6, 0.9] };
}

// Baunatal. Der Kaktus plappert alles nach und tanzt dazu. Nur billiger macht er sich nicht.
function tanzkaktus(b) {
  const { F, L, lod } = b;
  const farbe = PAL.kaktus[1];
  // Lautsprecher als Tanzboden
  F.rbox(0, 0, -0.04, 0.86, 0.26, 0.6, 0.05, PAL.walnut);
  for (const s of [-1, 1]) {
    F.rod([s * 0.22, 0.13, 0.255], [s * 0.22, 0.13, 0.272], 0.105, chrom, { seg: lod ? 9 : 22, caps: true });
    F.bau.xf([s * 0.22, 0.13, 0.27], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.088, 0], [0.085, 0.008], [0.04, 0.004], [0.034, 0.014], [0, 0.02]], [tinte, PAL.darkMetal, chrom, chrom], { seg: lod ? 8 : 18 }));
  }
  L.box(0, 0.19, 0.258, 0.1, 0.022, 0.008, LEUCHTGRUEN, schein);
  // Blumentopf
  F.lathe(0, 0.26, -0.04, [[0.17, 0], [0.22, 0.17], [0.25, 0.17], [0.255, 0.25], [0.235, 0.255], [0.225, 0.22]], [PAL.roof[0], PAL.roof[0], PAL.roof[2], PAL.roof[2], PAL.roof[2]], { seg: lod ? 9 : 22, top: false });
  F.lathe(0, 0.44, -0.04, [[0.23, 0], [0.2, 0.03]], PAL.earth, { seg: lod ? 9 : 18 });
  b.organisch(() => {
    // der Körper: ein dicker Schwung nach rechts und wieder zurück
    const leib = [[0, 0.44, -0.04], [0.07, 0.66, -0.04], [0.09, 0.9, -0.03], [0.0, 1.12, -0.02], [-0.07, 1.3, -0.02]];
    rohr(F, leib, (t) => 0.165 + 0.03 * Math.sin(t * Math.PI), farbe, lod ? 7 : 16, 4);
    F.ball(-0.075, 1.31, -0.02, 0.166, farbe, { ...stoff(lod, 16), lat: [-0.2, 1.571], laub: false });
    // Rippen aus Plüschnaht
    if (!lod) for (const w of [-1.25, -0.62, 0.62, 1.25]) {
      const naht = weicheBahn(leib, 3).map(([x, y, z], i, a) => {
        const r = 0.17 + 0.03 * Math.sin((i / (a.length - 1)) * Math.PI);
        return [x + Math.sin(w) * r, y, z + Math.cos(w) * r];
      });
      rohr(F, naht, 0.009, PAL.kaktus[0], 4, 1);
    }
    // Arme: einer winkt, einer hält das Schild
    rohr(F, [[0.2, 0.82, 0], [0.38, 0.84, 0.03], [0.46, 0.94, 0.05], [0.47, 1.1, 0.06]], 0.075, farbe, lod ? 6 : 11, 4);
    rohr(F, [[-0.08, 0.76, 0], [-0.25, 0.72, 0.05], [-0.37, 0.78, 0.09], [-0.4, 0.9, 0.1]], 0.075, farbe, lod ? 6 : 11, 4);
    // Gesicht
    const [gx, gy, gz] = [-0.035, 1.17, 0.165];
    b.xf([gx, gy, 0], [0, 0, 0.18], 1, () => {
      for (const s of [-1, 1]) {
        F.ball(s * 0.075, 0.03, gz - 0.005, 0.048, weiss, { ...rund, sy: 1.15, sz: 0.5 });
        F.ball(s * 0.07, 0.026, gz + 0.016, 0.027, tinte, { ...klein, sz: 0.5 });
        F.ball(s * 0.128, -0.045, gz - 0.035, 0.03, rosa, { ...klein, sz: 0.6 });
      }
      F.ball(0, -0.072, gz - 0.006, 0.052, tinte, { ...rund, sy: 0.85, sz: 0.4 });
      F.ball(0, -0.09, gz + 0.004, 0.03, rot, { ...klein, sy: 0.7, sz: 0.5 });
    });
    // Blüte auf dem Kopf
    F.bluete([-0.1, 1.475, -0.0], [-0.2, 0.75, 0.63], 0.13, PAL.roeschen[1], 0, lod ? 1 : 2);
    F.bluete([-0.215, 1.41, 0.02], [-0.6, 0.6, 0.5], 0.08, rosa, 0.4, lod ? 1 : 2);
  }, FIGUR);
  // Stacheln aus Garn
  if (!lod) for (const [x, y, z] of [[0.18, 0.62, 0.115], [-0.05, 0.6, 0.135], [0.06, 0.72, 0.162], [0.19, 0.95, 0.125], [0.02, 0.92, 0.17], [0.5, 0.98, 0.11], [0.42, 0.88, 0.1], [-0.42, 0.82, 0.165]]) for (const w of [0, 1.05, 2.1])
    F.rod([x - Math.cos(w) * 0.022, y - Math.sin(w) * 0.022, z], [x + Math.cos(w) * 0.022, y + Math.sin(w) * 0.022, z], 0.004, weiss, { seg: 3, caps: true });
  // das Schild: Der Preis steht
  b.xf([-0.46, 0.98, 0.2], [0, 0.12, 0.08], 1, () => {
    F.rod([0.055, -0.22, -0.02], [0.02, 0.1, -0.02], 0.014, holz, stab);
    F.rbox(0, 0.02, 0, 0.5, 0.3, 0.03, 0.03, weiss);
    F.rbox(0, 0.005, -0.012, 0.53, 0.33, 0.02, 0.03, rot);
    pinselzahl(F, '15 €', 0, 0.08, 0.025, 0.18, 0.014, tinte);
  });
  // Noten tanzen mit
  for (const [x, y, z, k, c] of [[0.62, 1.22, 0.04, 1, PAL.marine], [0.34, 1.44, 0, 0.85, rot]]) {
    F.ball(x, y, z, 0.05 * k, c, { ...rund, sy: 0.8 });
    F.rod([x + 0.043 * k, y + 0.01, z], [x + 0.043 * k, y + 0.21 * k, z], 0.011 * k, c, stab);
    rohr(F, [[x + 0.043 * k, y + 0.21 * k, z], [x + 0.09 * k, y + 0.16 * k, z], [x + 0.115 * k, y + 0.09 * k, z]], 0.012 * k, c, 5, 3);
  }
  // die Noten hängen an dünnen Drähten hinter dem Arm
  F.rod([0.62, 1.2, 0.02], [0.49, 1.08, 0.04], 0.005, chrom, { seg: 3, caps: true });
  F.rod([0.34, 1.42, -0.02], [0.05, 1.3, -0.04], 0.005, chrom, { seg: 3, caps: true });
  return { w: 1.52, d: 0.74, h: 1.68, fleck: [1.1, 0.8] };
}

// Alsfeld. Im hohen Karton steckt jemand, angelehnt an die Laterne, und hätte gern einen Kaffee.
function kartonmann(b) {
  b.xf([-0.2, 0, -0.03], [0, 0, 0], 1, () => karton(b));
  return { w: 1.24, d: 1.0, h: 1.9, fleck: [1.2, 0.85] };
}
function karton(b) {
  const { F, L, lod } = b;
  const pappe = PAL.hay;
  const pappe2 = PAL.duerr[2];
  // die Laterne der Altstadt
  const lx = 0.5;
  F.lathe(lx, 0, -0.12, [[0.17, 0], [0.17, 0.06], [0.1, 0.12], [0.08, 0.3], [0.05, 0.36], [0.042, 1.4], [0.07, 1.43], [0.07, 1.46]], PAL.petrol, { seg: lod ? 7 : 14 });
  L.lathe(lx, 1.46, -0.12, [[0.075, 0], [0.13, 0.24]], PAL.brass, { seg: 6, facet: true, flat: true, k: 0.9 });
  for (let i = 0; i < 6; i++) F.rod([lx + Math.sin((i / 6) * TAU) * 0.078, 1.46, -0.12 + Math.cos((i / 6) * TAU) * 0.078], [lx + Math.sin((i / 6) * TAU) * 0.134, 1.7, -0.12 + Math.cos((i / 6) * TAU) * 0.134], 0.01, PAL.petrol, { seg: 4, caps: true });
  F.lathe(lx, 1.69, -0.12, [[0.165, 0], [0.13, 0.05], [0.05, 0.11], [0.02, 0.13], [0.024, 0.16], [0, 0.18]], PAL.petrol, { seg: lod ? 6 : 12, bottom: true });
  // der Karton lehnt mit der oberen Kante am Mast
  b.xf([-0.12, 0.3, 0.02], [0, 0.16, -0.235], 1, () => {
    F.rbox(0, 0, 0, 0.5, 1.16, 0.44, 0.012, pappe);
    // Deckelklappen stehen offen, innen ist es dunkel
    F.box(0, 1.155, 0, 0.47, 0.012, 0.41, PAL.walnut);
    for (const [x, z, rx, rz, w, d] of [[0, 0.22, 0.75, 0, 0.48, 0.17], [0, -0.22, -0.5, 0, 0.48, 0.17], [-0.25, 0, 0, 0.65, 0.17, 0.42]]) b.xf([x, 1.16, z], [rx, 0, rz], 1, () => F.box(Math.sign(x) * w * 0.5, 0, Math.sign(z) * d * 0.5, w, 0.014, d, pappe2));
    // Klebeband, die Pfeile nach oben
    F.box(0, 0.78, 0.219, 0.52, 0.06, 0.008, PAL.wood);
    F.box(0.12, 0, 0.2205, 0.07, 1.15, 0.008, PAL.wood);
    for (const x of [-0.17, -0.09]) {
      F.rod([x, 0.12, 0.226], [x, 0.25, 0.226], 0.01, tinte, stab);
      for (const s of [-1, 1]) F.rod([x, 0.262, 0.226], [x + s * 0.028, 0.215, 0.226], 0.01, tinte, stab);
    }
    if (!lod) F.rod([-0.2, 0.09, 0.226], [-0.06, 0.09, 0.226], 0.009, tinte, stab);
    // Sehschlitz: zwei Augen im Dunkeln
    F.rbox(-0.02, 0.9, 0.217, 0.36, 0.13, 0.014, 0.03, tinte);
    for (const s of [-1, 1]) {
      F.ball(-0.02 + s * 0.08, 0.965, 0.226, 0.042, weiss, { ...rund, sz: 0.4 });
      F.ball(-0.02 + s * 0.08 + 0.008, 0.978, 0.24, 0.022, tinte, { ...klein, sz: 0.4 });
    }
    // aus dem Loch darunter kommt eine Hand mit dem leeren Becher
    F.rod([-0.12, 0.56, 0.214], [-0.12, 0.56, 0.226], 0.085, tinte, { seg: lod ? 8 : 16, caps: true });
  });
  b.organisch(() => {
    rohr(F, [[-0.06, 0.88, 0.17], [-0.12, 0.86, 0.32], [-0.13, 0.94, 0.41]], 0.048, blau, lod ? 6 : 10);
    F.ball(-0.13, 0.975, 0.42, 0.058, PAL.wall[2], rund);
    // Beine in Jeans und rote Turnschuhe
    for (const [x, z, fx] of [[-0.24, 0.0, -0.29], [-0.02, 0.04, 0.0]]) {
      rohr(F, [[x, 0.4, z], [(x + fx) / 2, 0.22, z + 0.015], [fx, 0.08, z + 0.01]], 0.07, PAL.marine, lod ? 6 : 11, 3);
      F.torus(fx, 0.105, z + 0.01, 0.066, 0.02, PAL.glassDark, { seg: lod ? 7 : 14, tube: 5 });
      F.ball(fx, 0.05, z + 0.055, 0.082, rot, { ...rund, sy: 0.62, sz: 1.45, lat: [-0.75, 1.571] });
      F.rbox(fx, 0, z + 0.055, 0.15, 0.03, 0.25, 0.06, weiss);
      if (!lod) for (const k of [0, 1]) F.rod([fx - 0.035, 0.09 - k * 0.012, z + 0.1 + k * 0.035], [fx + 0.035, 0.09 - k * 0.012, z + 0.1 + k * 0.035], 0.006, weiss, stab);
    }
  }, FIGUR);
  // der Becher in der Hand
  F.lathe(-0.13, 1.0, 0.43, [[0.05, 0], [0.068, 0.14], [0.074, 0.145], [0.07, 0.155], [0.058, 0.15]], [weiss, weiss, weiss, weiss], { seg: lod ? 7 : 14, bottom: true, top: false });
  F.lathe(-0.13, 1.04, 0.43, [[0.0575, 0], [0.065, 0.06]], hellholz, { seg: lod ? 7 : 14, top: false });
  F.lathe(-0.13, 1.02, 0.43, [[0.04, 0], [0.04, 0.002]], PAL.walnut, { seg: 7 });
  // eine Kanne Kaffee steht bereit
  b.xf([0.62, 0, 0.36], [0, -0.5, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.11, 0], [0.13, 0.05], [0.12, 0.16], [0.075, 0.26], [0.085, 0.3], [0.075, 0.31]], rot, { seg: lod ? 8 : 18 });
    F.ball(0, 0.32, 0, 0.055, rot, { ...rund, sy: 0.5 });
    F.ball(0, 0.355, 0, 0.018, tinte, klein);
    rohr(F, [[-0.1, 0.1, 0], [-0.17, 0.17, 0], [-0.19, 0.27, 0]], (t) => 0.026 - 0.01 * t, rot, 7);
    rohr(F, [[0.08, 0.27, 0], [0.17, 0.26, 0], [0.19, 0.16, 0], [0.12, 0.09, 0]], 0.016, tinte, 6);
    if (!lod) for (const [x, y] of [[-0.05, 0.17], [0.05, 0.12], [0.02, 0.21]]) F.ball(x, y, 0.105 - Math.abs(y - 0.12) * 0.3, 0.017, weiss, { ...klein, sz: 0.5 });
  });
}

// Béziers. Überraschungsgast im Geschenkkarton. Er hält sich für unkenntlich.
function falscherbart(b) {
  const { F, lod } = b;
  // das Paket mit Streifen und Schleife
  F.rbox(0, 0, -0.06, 0.96, 0.52, 0.74, 0.02, PAL.wall[3]);
  if (!lod) for (let i = 0; i < 5; i++) if (i !== 2) F.box(-0.38 + i * 0.19, 0.01, 0.311, 0.07, 0.49, 0.008, weiss);
  F.rbox(0, 0, -0.06, 0.13, 0.525, 0.765, 0.01, rot);
  F.rbox(0, 0.47, -0.06, 1.02, 0.09, 0.8, 0.02, PAL.wall[3], { skip: 't' });
  F.box(0, 0.555, -0.06, 0.92, 0.008, 0.7, PAL.marine);
  F.rbox(0, 0.468, -0.06, 0.14, 0.094, 0.815, 0.01, rot);
  // Seidenpapier quillt heraus
  for (let i = 0; i < (lod ? 8 : 14); i++) {
    const w = (i / (lod ? 8 : 14)) * TAU;
    b.xf([Math.sin(w) * 0.38, 0.54, -0.06 + Math.cos(w) * 0.28], [Math.cos(w) * 0.4, w, 0], 1, () => F.lathe(0, 0, 0, [[0.085, 0], [0.07, 0.07], [0, 0.19 + (i % 3) * 0.03]], i % 2 ? weiss : PAL.wall[5], { seg: 4, facet: true, sz: 0.3 }));
  }
  // der Deckel lehnt an der Seite, mit der Schleife
  b.xf([0.68, 0.02, 0.18], [0, -0.3, 0.3], 1, () => {
    F.rbox(0, 0, 0, 0.08, 0.72, 0.62, 0.02, PAL.wall[3]);
    F.rbox(0, 0.0, 0, 0.095, 0.725, 0.1, 0.01, rot);
  });
  b.xf([-0.6, 0.1, 0.36], [0, 0.4, 0], 1, () => {
    for (const s of [-1, 1]) schlaufe(F, Array.from({ length: lod ? 6 : 14 }, (_, i, a) => {
      const w = (i / (lod ? 6 : 14)) * TAU;
      return [s * (0.085 - 0.075 * Math.cos(w)), 0.075 * Math.sin(w) + 0.01, 0.02 * Math.sin(w)];
    }), 0.034, rot, 7);
    F.ball(0, 0.005, 0.012, 0.054, rot, rund);
    for (const s of [-1, 1]) rohr(F, [[0, 0, 0], [s * 0.06, -0.06, 0.04], [s * 0.15, -0.078, 0.06]], 0.021, rot, 6, 3);
  });
  // der Bär
  const fell = PAL.roof[4];
  const hell = PAL.wall[1];
  b.organisch(() => b.xf([0, 0.5, -0.06], [0, 0.1, -0.05], 1, () => {
    F.ball(0, 0.12, 0, 0.27, fell, { ...stoff(lod), sy: 1.1 });
    F.ball(0, 0.57, 0.02, 0.27, fell, { ...stoff(lod, 20), sy: 0.92 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.2, 0.79, 0, 0.095, fell, { ...stoff(lod, 12), sz: 0.65 });
      F.ball(s * 0.2, 0.79, 0.04, 0.06, hell, { ...rund, sz: 0.5 });
      // Arme in der Luft: Überraschung!
      rohr(F, [[s * 0.22, 0.22, 0.04], [s * 0.38, 0.3, 0.1], [s * 0.45, 0.46, 0.12]], (t) => 0.085 - 0.01 * t, fell, lod ? 6 : 9, 3);
      F.ball(s * 0.455, 0.48, 0.125, 0.088, fell, stoff(lod, 12));
      F.ball(s * 0.455, 0.485, 0.19, 0.045, hell, { ...rund, sz: 0.4 });
    }
    F.ball(0, 0.53, 0.225, 0.115, hell, { ...stoff(lod, 14), sy: 0.8, sz: 0.75 });
    F.ball(0, 0.575, 0.305, 0.04, tinte, { ...rund, sy: 0.75, sz: 0.7 });
    augen(b, 0.105, 0.64, 0.235, 0.03);
    if (!lod) for (const s of [-1, 1]) rohr(F, [[s * 0.15, 0.71, 0.205], [s * 0.105, 0.728, 0.222], [s * 0.06, 0.715, 0.24]], 0.011, PAL.walnut, 5, 3);
    // der Bart: ein Watteberg in Schwarzbraun, verrutscht, mit Gummiband
    b.xf([0.045, 0.45, 0.2], [0.1, 0, -0.2], 1, () => {
      const bart = PAL.walnut;
      for (const [x, y, z, r] of [[-0.15, 0.03, 0, 0.075], [-0.08, -0.03, 0.05, 0.09], [0.02, -0.05, 0.06, 0.1], [0.11, -0.02, 0.03, 0.09], [0.17, 0.05, -0.02, 0.07], [-0.06, -0.14, 0.04, 0.085], [0.04, -0.17, 0.045, 0.09], [0.1, -0.12, 0.02, 0.08], [0.0, -0.26, 0.035, 0.07], [0.03, -0.33, 0.03, 0.045]])
        F.ball(x, y, z, r, bart, { ws: lod ? 5 : 9, hs: lod ? 3 : 5, fest: true });
      // der Schnurrbart darüber
      for (const s of [-1, 1]) rohr(F, [[0.02, 0.075, 0.12], [0.02 + s * 0.08, 0.07, 0.115], [0.02 + s * 0.14, 0.085, 0.085], [0.02 + s * 0.165, 0.11, 0.06]], (t) => 0.04 - 0.024 * t, bart, lod ? 5 : 8, 3);
    });
    for (const s of [-1, 1]) rohr(F, [[s * 0.15 + 0.05, 0.46 - s * 0.03, 0.2], [s * 0.235, 0.54, 0.12], [s * 0.255, 0.66, 0.02]], 0.007, weiss, 4, 3);
  }), FIGUR);
  // Luftschlangen
  if (!lod) for (const [x, z, c, k] of [[-0.3, 0.46, senf, 1], [0.34, 0.5, gruen, -1]]) rohr(F, Array.from({ length: 13 }, (_, i) => [x + k * (i - 6) * 0.02, 0.03 + 0.02 * Math.cos(i * 1.4), z + 0.03 * Math.sin(i * 1.4)]), 0.008, c, 4, 1);
  return { w: 1.72, d: 1.18, h: 1.45, fleck: [1.4, 0.9] };
}

// Geiselwind. Adam wollte nicht wissen, ob er erschreckt wird, sondern wann. Die Uhr des Gespensts sagt es ihm nicht.
function schreckgespenst(b) {
  const { F, L, lod } = b;
  const tuch = PAL.chalk;
  // unter dem Saum steht es auf einer Scheibe, sonst schwebte es
  F.lathe(-0.12, 0, -0.2, [[0.36, 0], [0.34, 0.06]], PAL.darkMetal, { seg: lod ? 8 : 18, sz: 0.86 });
  b.organisch(() => b.xf([-0.12, 0.012, -0.2], [0, 0.16, 0.05], 1, () => {
    // das Laken: unten Falten, oben rund
    const n = lod ? 12 : 30;
    const profil = [[0.4, 0.03], [0.37, 0.2], [0.33, 0.45], [0.31, 0.75], [0.3, 0.98], [0.265, 1.17], [0.17, 1.3], [0.05, 1.35]];
    const P = [];
    const N = [];
    const idx = [];
    profil.forEach(([r, y], j) => {
      const tief = Math.max(0, 1 - j / 4) * 0.13;
      for (let k = 0; k <= n; k++) {
        const w = (k / n) * TAU;
        const f = 1 + tief * Math.cos(w * 6);
        P.push(Math.sin(w) * r * f, y + (j === 0 ? 0.025 * Math.cos(w * 6) : 0), Math.cos(w) * r * f * 0.86);
        const h = j > 4 ? (j - 4) * 0.3 : 0.05;
        const l = Math.hypot(1, h);
        N.push(Math.sin(w) / l, h / l, Math.cos(w) / l);
      }
    });
    for (let j = 0; j < profil.length - 1; j++) for (let k = 0; k < n; k++) {
      const a = j * (n + 1) + k;
      idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
    F.mesh(P, N, idx, tuch);
    F.ball(0, 1.335, 0, 0.06, tuch, { ...klein, sy: 0.4 });
    // Arme: einer hoch, einer am Mund (psst)
    rohr(F, [[-0.24, 0.86, 0.05], [-0.44, 0.95, 0.12], [-0.52, 1.14, 0.14]], (t) => 0.1 - 0.02 * t, tuch, lod ? 6 : 12);
    F.ball(-0.525, 1.16, 0.14, 0.082, tuch, stoff(lod, 12));
    rohr(F, [[0.24, 0.82, 0.08], [0.36, 0.78, 0.24], [0.2, 0.85, 0.36], [0.07, 0.93, 0.36]], (t) => 0.095 - 0.035 * t, tuch, lod ? 6 : 11);
    // Gesicht: große Augen, rote Backen, der Mund ein O
    for (const s of [-1, 1]) {
      F.ball(s * 0.105, 1.1, 0.215, 0.062, tinte, { ...rund, sy: 1.35, sz: 0.4 });
      if (!lod) F.ball(s * 0.105 - 0.02, 1.135, 0.24, 0.018, weiss, klein);
      F.ball(s * 0.185, 1.0, 0.195, 0.045, rosa, { ...rund, sy: 0.7, sz: 0.4 });
    }
    F.ball(0, 0.975, 0.248, 0.034, tinte, { ...rund, sy: 1.1, sz: 0.4 });
  }), FIGUR);
  // der Wecker: rot, zwei Glocken, statt Zeigern ein Fragezeichen
  b.xf([0.42, 0, 0.18], [0, -0.22, 0], 1, () => {
    const r = 0.3;
    const y = 0.37;
    F.bau.xf([0, y, -0.08], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[r * 0.86, 0], [r, 0.03], [r, 0.17], [r * 0.93, 0.19]], rot, { seg: lod ? 14 : 30, bottom: true }));
    F.rod([0, y, 0.1], [0, y, 0.118], r * 0.87, weiss, { seg: lod ? 14 : 30, caps: true });
    for (let i = 0; i < 12; i++) {
      const w = (i / 12) * TAU;
      const k = i % 3 ? 0.012 : 0.02;
      F.rod([Math.sin(w) * r * 0.74, y + Math.cos(w) * r * 0.74, 0.117], [Math.sin(w) * r * 0.74, y + Math.cos(w) * r * 0.74, 0.124], k, tinte, { seg: 6, caps: true });
    }
    pinselzahl(F, '?', 0, y - 0.125, 0.128, 0.25, 0.021, rot);
    for (const s of [-1, 1]) {
      F.rod([s * 0.15, 0.13, 0], [s * 0.21, 0.02, 0.02], 0.024, chrom, { seg: 7, caps: true });
      F.ball(s * 0.21, 0.024, 0.02, 0.03, chrom, { ...klein, sy: 0.8 });
      b.xf([s * 0.15, y + 0.26, 0.01], [0, 0, -s * 0.5], 1, () => {
        F.rod([0, 0, 0], [0, 0.06, 0], 0.012, chrom, stab);
        F.ball(0, 0.05, 0, 0.1, PAL.brass, { ...rund, sy: 0.85, lat: [0, 1.571] });
        F.lathe(0, 0.045, 0, [[0.1, 0], [0.102, 0.008]], PAL.brass, { seg: lod ? 8 : 16, bottom: true });
      });
    }
    F.rod([0, y + 0.29, 0.01], [0, y + 0.37, 0.01], 0.01, chrom, stab);
    F.ball(0, y + 0.385, 0.01, 0.026, chrom, { ...klein, sx: 1.5 });
    // er zittert schon
    if (!lod) for (const s of [-1, 1]) for (const k of [0, 1]) rohr(F, [[s * (0.36 + k * 0.05), y + 0.08 + k * 0.02, 0.02], [s * (0.385 + k * 0.05), y, 0.02], [s * (0.36 + k * 0.05), y - 0.08 - k * 0.02, 0.02]], 0.006, tinte, 4);
  });
  // die Zitterstriche hält je ein Draht
  if (!lod) b.xf([0.42, 0, 0.18], [0, -0.22, 0], 1, () => { for (const s of [-1, 1]) F.rod([s * 0.28, 0.37, 0.02], [s * 0.44, 0.37, 0.02], 0.004, chrom, { seg: 3, caps: true }); });
  // ein Kürbis leuchtet
  b.organisch(() => {
    for (let i = 0; i < (lod ? 5 : 7); i++) {
      const w = (i / (lod ? 5 : 7)) * TAU;
      F.ball(-0.62 + Math.sin(w) * 0.07, 0.13, 0.28 + Math.cos(w) * 0.07, 0.115, PAL.kuerbis[i % 2 ? 0 : 1], { ws: lod ? 5 : 11, hs: lod ? 3 : 7, fest: true, sy: 1.1 });
    }
    rohr(F, [[-0.62, 0.23, 0.28], [-0.62, 0.3, 0.28], [-0.59, 0.34, 0.29]], 0.02, PAL.fir, 6);
  }, FIGUR);
  for (const s of [-1, 1]) L.tri([-0.62 + s * 0.055 - 0.028, 0.15, 0.473], [-0.62 + s * 0.055 + 0.028, 0.15, 0.473], [-0.62 + s * 0.055, 0.2, 0.466], PAL.brass, { flat: true, beide: true });
  for (let i = 0; i < 3; i++) L.box(-0.665 + i * 0.045, 0.082 + (i % 2) * 0.012, 0.47, 0.034, 0.03, 0.01, PAL.brass, { flat: true });
  return { w: 1.72, d: 1.18, h: 1.4, fleck: [1.4, 0.95] };
}

// Kassel. Konfetti im ganzen Wagen, und nach dreißig Sekunden Saugen kleben immer noch ein paar an der Scheibe.
function konfettischeibe(b) {
  const { F, L, lod } = b;
  // das Armaturenbrett, von den Sitzen aus gesehen
  F.rbox(0, 0, -0.16, 1.46, 0.46, 0.42, 0.06, PAL.darkMetal);
  F.rbox(0, 0.42, -0.2, 1.54, 0.1, 0.58, 0.05, tinte);
  F.rbox(0, 0.3, 0.056, 1.34, 0.055, 0.02, 0.015, PAL.wood);
  // die Frontscheibe, dahinter der Winterhimmel
  b.xf([0, 0.5, -0.36], [-0.3, 0, 0], 1, () => {
    F.quad([-0.68, 0, 0], [0.68, 0, 0], [0.56, 0.72, 0], [-0.56, 0.72, 0], PAL.skyHorizon, { beide: true });
    schlaufe(F, [...weicheBahn([[-0.7, 0], [0.7, 0]], lod ? 1 : 2).slice(0, -1), [0.7, 0], [0.64, 0.4], [0.57, 0.71], [0.45, 0.75], [-0.45, 0.75], [-0.57, 0.71], [-0.64, 0.4]].map(([x, y]) => [x, y, 0]), 0.03, tinte, 6);
    // Spiegel
    F.rod([0, 0.74, 0.02], [0, 0.66, 0.05], 0.012, tinte, stab);
    F.rbox(0, 0.57, 0.06, 0.28, 0.09, 0.03, 0.03, tinte);
    F.rbox(0, 0.583, 0.078, 0.25, 0.064, 0.012, 0.025, PAL.glass);
    // hier klebt das Konfetti fest
    const farben = [rot, senf, blau, gruen, PAL.roeschen[1], PAL.orange];
    for (let i = 0; i < (lod ? 14 : 34); i++) {
      const [u, v] = [(i * 0.618) % 1, (i * 0.371 + 0.13) % 1];
      const y = 0.06 + v * v * 0.56;
      const x = (u - 0.5) * (1.2 - y * 0.3);
      F.bau.xf([x, y, 0.003 + (i % 4) * 0.003], [0, 0, i * 1.3], 1, () => F.box(0, -0.018, 0.002, 0.05, 0.036, 0.004, farben[i % 6]));
    }
  });
  // das Lenkrad
  b.xf([-0.38, 0.52, 0.2], [-0.35, 0, 0], 1, () => {
    F.rod([0, 0, -0.2], [0, 0, 0], 0.045, tinte, { seg: 8, caps: true });
    ring(F, 0, 0, 0.02, 0.21, 0.03, tinte, 12);
    F.rbox(0, -0.065, 0.0, 0.17, 0.13, 0.05, 0.04, PAL.darkMetal);
    for (const [x, y] of [[-0.2, 0], [0.2, 0], [0, -0.2]]) F.rod([0, 0, 0.02], [x, y, 0.02], 0.026, PAL.darkMetal, { seg: 6, caps: true });
    F.rod([0, 0, 0.045], [0, 0, 0.056], 0.034, rot, { seg: lod ? 7 : 14, caps: true });
  });
  // der große Bildschirm zählt die dreißig Sekunden
  b.xf([0.2, 0.53, 0.06], [-0.12, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 0.5, 0.33, 0.03, 0.025, tinte);
    L.box(0, 0.02, 0.013, 0.46, 0.29, 0.008, PAL.petrol, { flat: true });
    pinselzahl(L, '30 s', -0.01, 0.1, 0.024, 0.15, 0.012, weiss);
    L.box(-0.0, 0.05, 0.021, 0.36, 0.02, 0.006, PAL.darkMetal, { flat: true });
    L.box(-0.13, 0.048, 0.022, 0.102, 0.024, 0.014, rot, { flat: true });
  });
  // Konfettihaufen auf dem Brett und auf dem Boden
  const farben = [rot, senf, blau, gruen, rosa, PAL.orange, weiss];
  const streu = (x0, y, z0, bx, bz, n, s) => {
    for (let i = 0; i < n; i++) {
      const w = i * 2.399;
      const r = Math.sqrt((i + 0.5) / n);
      const x = x0 + Math.cos(w) * r * bx;
      const z = z0 + Math.sin(w) * r * bz;
      F.bau.xf([x, y + (1 - r) * s, z], [0.5 * Math.sin(i * 2.1) * (s ? 1 : 0), i * 1.7, 0], 1, () => F.box(0, 0, 0, 0.058, 0.008, 0.04, farben[i % 7]));
    }
  };
  F.ball(-0.02, 0.515, -0.12, 0.13, PAL.wall[5], { ...rund, sy: 0.35, sz: 0.7, lat: [0, 1.571] });
  streu(-0.02, 0.52, -0.12, 0.17, 0.1, lod ? 10 : 26, 0.04);
  streu(0.56, 0.52, -0.08, 0.1, 0.1, lod ? 4 : 9, 0);
  streu(-0.1, 0, 0.36, 0.6, 0.2, lod ? 12 : 30, 0);
  // der Schlauch vom Staubsauger der Tankstelle schnuppert über das Brett
  const schlauch = weicheBahn([[0.76, 0.06, 0.42], [0.62, 0.062, 0.5], [0.5, 0.2, 0.5], [0.62, 0.5, 0.42], [0.72, 0.84, 0.28], [0.68, 1.08, 0.08], [0.5, 1.12, -0.12]], lod ? 1 : 5);
  rohr(F, schlauch, 0.042, PAL.granite, lod ? 6 : 10, 1);
  if (!lod) for (let i = 1; i < schlauch.length - 2; i++) {
    const [p, q] = [schlauch[i], schlauch[i + 1]];
    const d = q.map((v, k) => v - p[k]);
    const l = Math.hypot(...d);
    F.rod(p, p.map((v, k) => v + (d[k] / l) * 0.016), 0.05, PAL.darkMetal, { seg: 10, caps: true });
  }
  b.xf([0.5, 1.12, -0.12], [0.9, 0, -1.0], 1, () => {
    F.lathe(0, -0.13, 0, [[0.105, 0], [0.115, 0.01], [0.09, 0.07], [0.05, 0.12], [0.05, 0.16]], senf, { seg: lod ? 8 : 16, sz: 0.62, bottom: true });
    F.ball(0, 0.02, 0, 0.055, senf, rund);
  });
  return { w: 1.7, d: 1.24, h: 1.26, fleck: [1.5, 0.95] };
}

// Nizza. Orangensaft in einer Pyramide. Wo der Strohhalm hinein soll, musste sich Adam erklären lassen.
function saftpyramide(b) {
  const { F, lod } = b;
  // Kiesstrand
  b.organisch(() => F.lathe(0, 0, 0, [[0.8, 0], [0.76, 0.035], [0.5, 0.07], [0.1, 0.08]], PAL.concrete, { seg: lod ? 10 : 26, sz: 0.7 }), true);
  for (let i = 0; i < (lod ? 16 : 46); i++) {
    const w = i * 2.399;
    const r = 0.36 + 0.42 * Math.sqrt((i % 23) / 23);
    const k = 0.045 + 0.022 * Math.sin(i * 1.7);
    F.ball(Math.cos(w) * r, Math.max(k * 0.6, 0.05 - (r - 0.36) * 0.05), Math.sin(w) * r * 0.7, k, [PAL.stone, weiss, PAL.granite, PAL.wall[6]][i % 4], { ws: lod ? 5 : 7, hs: lod ? 3 : 4, fest: true, sy: 0.6, sx: 1.2 });
  }
  // der Karton: vier gleiche Dreiecke, die Kanten geschweißt
  const s = 0.56;
  const unten = [0.09, 0.09];
  const A = [-s * 1.04, unten[0], 0.3];
  const B = [s * 1.04, unten[0], 0.3];
  const C = [0, unten[0], -0.5];
  const S = [0, 1.2, -0.02];
  F.tri(A, B, S, PAL.orange);
  F.tri(B, C, S, PAL.kuerbis[0]);
  F.tri(C, A, S, PAL.kuerbis[1]);
  F.tri(A, C, B, PAL.orange);
  for (const [p, q] of [[A, B], [B, C], [C, A], [A, S], [B, S], [C, S]]) F.rod(p, q, 0.017, PAL.haze, { seg: lod ? 4 : 8, caps: true });
  for (const p of [A, B, C, S]) F.ball(...p, 0.024, PAL.haze, klein);
  // auf der Vorderseite: weißes Feld, eine Orange mit Gesicht
  const neig = Math.atan2(0.32, 1.11);
  b.xf([0, unten[0], 0.3], [-neig, 0, 0], 1, () => {
    F.extrude([[-0.44, 0.07], [0.44, 0.07], [0.36, 0.23], [-0.36, 0.23]], 0.002, 0.01, weiss);
    if (!lod) for (let i = 0; i < 6; i++) F.ball(-0.3 + i * 0.12, 0.15, 0.012, 0.034, i % 2 ? gruen : PAL.orange, { ...klein, sz: 0.2, laub: false });
    b.organisch(() => {
      F.ball(0, 0.47, 0.0, 0.2, senf, { ...stoff(lod, 22), sz: 0.42 });
      for (const k of [-1, 1]) F.ball(k * 0.115, 0.425, 0.066, 0.032, rot, { ...klein, sz: 0.3 });
      augen(b, 0.07, 0.49, 0.078, 0.026);
      rohr(F, [[-0.05, 0.425, 0.082], [-0.02, 0.405, 0.086], [0.02, 0.405, 0.086], [0.05, 0.425, 0.082]], 0.009, tinte, 5);
      F.rod([0, 0.66, 0.02], [0.01, 0.71, 0.03], 0.014, holz, stab);
      b.xf([0.05, 0.69, 0.03], [0, 0, 0.4], 1, () => F.ball(0, 0, 0, 0.065, PAL.fir, { ...rund, sy: 0.5, sz: 0.3, laub: false }));
    }, FIGUR);
  });
  // der richtige Platz für den Halm: das Loch oben an der Kante
  const halm = [[0.115, 0.93, 0.055], [0.23, 1.14, 0.16], [0.28, 1.25, 0.2], [0.4, 1.3, 0.24]];
  F.rod(halm[0], halm[1], 0.021, weiss, { seg: lod ? 5 : 10, caps: true });
  rohr(F, [halm[1], [0.25, 1.19, 0.18], halm[2]], 0.023, rot, lod ? 5 : 10);
  F.rod(halm[2], halm[3], 0.021, weiss, { seg: lod ? 5 : 10, caps: true });
  if (!lod) for (let i = 0; i < 5; i++) {
    const p = halm[0].map((v, k) => v + (halm[1][k] - v) * (0.2 + i * 0.17));
    const q = halm[0].map((v, k) => v + (halm[1][k] - v) * (0.26 + i * 0.17));
    F.rod(p, q, 0.0225, rot, { seg: 10, caps: true });
  }
  F.ball(0.115, 0.925, 0.055, 0.045, chrom, { ...rund, sy: 0.6 });
  // zwei Fehlversuche: geknickt
  for (const [x, z, w] of [[-0.56, 0.38, 0.5], [0.42, 0.46, -0.4]]) b.xf([x, 0.09, z], [0, w, 0], 1, () => {
    F.rod([-0.14, 0, 0], [0.02, 0, 0], 0.018, weiss, { seg: lod ? 5 : 9, caps: true });
    F.ball(0.02, 0, 0, 0.018, rot, klein);
    F.rod([0.02, 0, 0], [0.09, 0.09, 0.03], 0.018, weiss, { seg: lod ? 5 : 9, caps: true });
  });
  return { w: 1.76, d: 1.24, h: 1.36, fleck: [1.4, 1.0] };
}

// Èze. Im Zug nach Nizza hatte ein Hase seinen eigenen Sitzplatz, mit Gras darauf.
function hasensitz(b) {
  const { F, lod } = b;
  const polster = PAL.petrol;
  // Boden des Wagens und die Wand mit Fenster zum Meer
  F.rbox(0, 0, -0.05, 1.5, 0.05, 0.98, 0.03, PAL.granite);
  F.rbox(0, 0.05, -0.48, 1.46, 1.5, 0.07, 0.04, PAL.frame);
  F.rbox(0, 0.76, -0.456, 1.16, 0.66, 0.04, 0.08, PAL.glassDark);
  // von außen ist es ein Wagen: Fenster und Farbband
  F.box(0, 0.24, -0.512, 1.4, 0.2, 0.012, PAL.petrol);
  F.box(0, 0.48, -0.512, 1.4, 0.05, 0.01, PAL.signYellow);
  F.rbox(0, 0.76, -0.514, 1.16, 0.62, 0.02, 0.08, PAL.glassDark);
  if (!lod) for (const x of [-0.24, 0.02]) F.extrude([[x, 0.86], [x + 0.08, 0.86], [x + 0.26, 1.28], [x + 0.18, 1.28]], -0.5275, -0.52, PAL.glass);
  const f = -0.42;
  F.rbox(0, 0.79, f - 0.02, 1.08, 0.6, 0.034, 0.06, PAL.skyHorizon);
  F.box(0, 0.8, f, 1.0, 0.24, 0.012, blau);
  F.box(0, 0.815, f + 0.004, 0.985, 0.07, 0.012, PAL.water);
  F.rod([0.3, 1.24, f - 0.006], [0.3, 1.24, f + 0.004], 0.075, PAL.signYellow, { seg: lod ? 9 : 20, caps: true });
  // ein Hügel an der Küste mit Häusern, ein Segel
  F.extrude([[-0.485, 1.0], [-0.12, 1.0], [-0.18, 1.1], [-0.3, 1.2], [-0.42, 1.24], [-0.485, 1.23]], f - 0.004, f + 0.011, PAL.olive[0]);
  if (!lod) for (const [x, y, c] of [[-0.44, 1.12, PAL.wall[1]], [-0.35, 1.07, PAL.wall[2]], [-0.27, 1.03, PAL.wall[0]], [-0.36, 1.16, weiss]]) {
    F.box(x, y, f + 0.008, 0.055, 0.045, 0.012, c);
    F.extrude([[x - 0.034, y + 0.045], [x + 0.034, y + 0.045], [x, y + 0.07]], f + 0.004, f + 0.017, PAL.roof[0]);
  }
  F.extrude([[0.02, 0.94], [0.1, 0.94], [0.05, 1.08]], f + 0.002, f + 0.012, weiss);
  // die Sitzbank: ein Platz frei, einer besetzt
  for (const s of [-1, 1]) {
    const x = s * 0.36;
    F.rbox(x, 0.05, -0.06, 0.12, 0.26, 0.34, 0.03, PAL.darkMetal);
    F.rbox(x, 0.3, -0.02, 0.66, 0.15, 0.56, 0.07, polster);
    b.xf([x, 0.42, -0.3], [-0.1, 0, 0], 1, () => {
      F.rbox(0, 0, 0, 0.64, 0.6, 0.12, 0.06, polster);
      F.rbox(0, 0.46, 0.02, 0.4, 0.16, 0.12, 0.05, senf);
      if (!lod) for (const [u, v] of [[-0.2, 0.1], [0, 0.18], [0.2, 0.1], [-0.1, 0.3], [0.12, 0.32]]) F.rod([u - 0.03, v, 0.06], [u + 0.03, v + 0.03, 0.06], 0.011, blau, stab);
    });
    F.rbox(s * 0.7, 0.3, -0.06, 0.07, 0.34, 0.46, 0.03, PAL.darkMetal);
    F.rbox(s * 0.7, 0.62, -0.04, 0.09, 0.05, 0.42, 0.02, tinte);
  }
  // Gras auf dem Fensterplatz
  F.rbox(0.34, 0.44, 0.0, 0.58, 0.035, 0.46, 0.06, PAL.grass[1]);
  const halme = lod ? 12 : 34;
  for (let i = 0; i < halme; i++) {
    const w = i * 2.399;
    const r = Math.sqrt((i + 0.5) / halme);
    const [x, z] = [0.34 + Math.cos(w) * r * 0.27, 0.0 + Math.sin(w) * r * 0.21];
    const h = 0.07 + 0.04 * Math.sin(i * 2.3);
    F.tri([x - 0.016, 0.47, z], [x + 0.016, 0.47, z], [x + 0.025 * Math.sin(i), 0.47 + h, z + 0.02], PAL.grass[i % 3], { beide: true });
  }
  if (!lod) for (const [x, z] of [[0.5, 0.18], [0.14, 0.16], [0.56, 0.02]]) {
    F.rod([x, 0.47, z], [x, 0.555, z], 0.005, gruen, stab);
    F.bluete([x, 0.56, z], [0, 0.7, 0.71], 0.036, weiss);
  }
  // ein paar Halme liegen schon auf dem Boden
  if (!lod) for (const [x, z, w] of [[0.2, 0.36, 0.3], [0.44, 0.33, -0.6], [-0.05, 0.38, 1.2]]) F.bau.xf([x, 0.05, z], [0, w, 0], 1, () => F.box(0, 0, 0, 0.1, 0.006, 0.014, PAL.grass[0]));
  // der Hase
  const fell = PAL.wall[6];
  b.organisch(() => b.xf([0.32, 0.46, 0.02], [0, -0.18, 0], 1, () => {
    F.ball(0, 0.16, -0.03, 0.18, fell, { ...stoff(lod), sy: 1.05, sz: 1.1 });
    F.ball(0, 0.14, 0.085, 0.115, weiss, { ...stoff(lod, 14), sy: 1.15, sz: 0.75 });
    F.ball(0, 0.4, 0.05, 0.15, fell, { ...stoff(lod, 18), sy: 0.95 });
    for (const s of [-1, 1]) {
      // lange Ohren, eines knickt um
      const o = s > 0 ? [[0.06, 0.5, 0.02], [0.09, 0.64, 0.0], [0.12, 0.76, 0.03], [0.2, 0.74, 0.08]] : [[-0.06, 0.5, 0.02], [-0.08, 0.64, 0.0], [-0.1, 0.78, -0.01], [-0.11, 0.85, 0.0]];
      rohr(F, o, (t) => 0.034 + 0.026 * Math.sin(t * Math.PI), fell, lod ? 6 : 12);
      if (!lod) rohr(F, o.slice(0, 3).map(([x, y, z]) => [x, y + 0.02, z + 0.037]), (t) => 0.014 + 0.014 * Math.sin(t * Math.PI), rosa, 7);
      F.ball(s * 0.05, 0.365, 0.175, 0.052, weiss, { ...rund, sy: 0.85, sz: 0.7 });
      F.ball(s * 0.105, 0.37, 0.145, 0.026, rosa, { ...klein, sz: 0.5 });
      F.ball(s * 0.1, 0.03, 0.12, 0.06, fell, { ...stoff(lod, 11), sy: 0.65, sz: 1.5 });
      F.ball(s * 0.07, 0.2, 0.15, 0.045, fell, { ...rund, sy: 1.2 });
    }
    F.ball(0, 0.395, 0.205, 0.02, PAL.roeschen[0], { ...klein, sx: 1.2 });
    augen(b, 0.075, 0.445, 0.17, 0.024);
    // er kaut
    rohr(F, [[0.0, 0.345, 0.21], [0.05, 0.33, 0.25], [0.11, 0.35, 0.27]], 0.007, gruen, 4);
    rohr(F, [[0.0, 0.345, 0.21], [0.03, 0.31, 0.25], [0.07, 0.29, 0.28]], 0.007, PAL.grass[2], 4);
    F.ball(0, 0.14, -0.23, 0.06, weiss, rund);
  }), FIGUR);
  // seine Fahrkarte steckt am freien Platz
  b.xf([-0.36, 0.455, 0.08], [0, 0.3, 0], 1, () => {
    F.rbox(0, 0, 0, 0.24, 0.012, 0.13, 0.01, PAL.haze);
    F.box(-0.02, 0.011, 0.03, 0.16, 0.004, 0.014, tinte);
    F.box(-0.02, 0.011, -0.01, 0.12, 0.004, 0.014, tinte);
    F.rod([0.09, 0.008, -0.03], [0.09, 0.016, -0.03], 0.018, rot, { seg: 8, caps: true });
  });
  return { w: 1.56, d: 1.08, h: 1.58, fleck: [1.5, 1.0] };
}

// Elmshorn. Die Wette: mehr als zwei Euro? Das Los sagt genau zwei. Die Münze rubbelt noch.
function rubbellos(b) {
  const { F, lod } = b;
  // das große Los auf einem Ständer
  F.rod([-0.42, 0.012, -0.4], [-0.2, 1.0, -0.14], 0.02, holz, stab);
  F.rod([0.14, 0.012, -0.4], [-0.02, 1.0, -0.14], 0.02, holz, stab);
  b.xf([-0.14, 0, 0.08], [-0.2, 0.0, 0], 1, () => {
    const [w, h] = [1.16, 1.32];
    for (const s of [-1, 1]) F.rod([s * 0.4, 0.02, -0.02], [s * 0.4, 1.2, -0.03], 0.022, holz, stab);
    F.rbox(0, 0.1, 0, w, h - 0.12, 0.03, 0.05, PAL.roeschen[0]);
    F.rbox(0, 0.13, 0.012, w - 0.07, h - 0.18, 0.016, 0.04, PAL.wall[5]);
    // oben ein Kleeblatt in der Sonne
    F.rod([0, 1.06, 0.02], [0, 1.06, 0.03], 0.15, PAL.signYellow, { seg: lod ? 10 : 24, caps: true });
    if (!lod) for (let i = 0; i < 12; i++) {
      const v = (i / 12) * TAU;
      F.rod([Math.sin(v) * 0.165, 1.06 + Math.cos(v) * 0.165, 0.026], [Math.sin(v) * 0.2, 1.06 + Math.cos(v) * 0.2, 0.026], 0.009, PAL.signYellow, stab);
    }
    for (let i = 0; i < 4; i++) {
      const v = Math.PI / 4 + (i * Math.PI) / 2;
      for (const [d, k, q] of [[-0.42, 0.082, 0.034], [0.42, 0.082, 0.034], [0, 0.05, 0.034]]) F.ball(Math.sin(v + d) * k, 1.07 + Math.cos(v + d) * k, 0.034, q, PAL.fir, { ...klein, sz: 0.35, laub: false });
    }
    rohr(F, [[0, 1.06, 0.036], [0.02, 0.98, 0.036], [0.05, 0.94, 0.034]], 0.01, PAL.fir, 5);
    for (const s of [-1, 1]) for (const k of [0, 1]) F.ball(s * (0.33 + k * 0.12), 1.06, 0.024, 0.032 - k * 0.008, rot, { ...klein, sz: 0.4 });
    // das Rubbelfeld: links frei, rechts noch grau
    F.rbox(0, 0.3, 0.02, 0.92, 0.5, 0.012, 0.03, weiss);
    pinselzahl(F, '2 €', -0.13, 0.4, 0.034, 0.3, 0.024, rot);
    const rand = weicheBahn([[0.45, 0.31], [0.24, 0.31], [0.2, 0.37], [0.29, 0.41], [0.22, 0.47], [0.3, 0.53], [0.23, 0.59], [0.31, 0.64], [0.24, 0.7], [0.3, 0.79], [0.45, 0.79]], lod ? 1 : 2);
    // Zacken der Farbe als Streifen, jeder bis zum rechten Rand
    for (let i = 0; i < rand.length - 1; i++) {
      const [[x0, y0], [x1, y1]] = [rand[i], rand[i + 1]];
      if (Math.abs(y1 - y0) < 0.004) continue;
      F.quad([x0, y0, 0.0345], [0.452, y0, 0.0345], [0.452, y1, 0.0345], [x1, y1, 0.0345], PAL.granite, { beide: true });
    }
    for (const x of [-0.42, -0.36]) F.rod([x, 0.36, 0.034], [x + 0.03, 0.74, 0.034], 0.007, PAL.granite, stab);
    // unten die Schnittkante
    if (!lod) for (let i = 0; i < 11; i++) F.box(-0.45 + i * 0.09, 0.19, 0.022, 0.055, 0.02, 0.008, PAL.roeschen[0]);
  });
  // die Münze mit Gesicht rubbelt
  const gold = PAL.gold;
  b.organisch(() => b.xf([0.5, 0, 0.26], [0, -0.3, 0], 1, () => {
    const y = 0.36;
    F.rod([0, y, -0.035], [0, y, 0.035], 0.26, gold, { seg: lod ? 14 : 34, caps: true });
    F.bau.xf([0, y, 0], [Math.PI / 2, 0, 0], 1, () => {
      for (const s of [-1, 1]) F.torus(0, s * 0.034, 0, 0.235, 0.019, PAL.brass, { seg: lod ? 12 : 30, tube: 5 });
    });
    augen(b, 0.085, y + 0.05, 0.045, 0.034);
    for (const s of [-1, 1]) F.ball(s * 0.145, y - 0.015, 0.04, 0.034, PAL.orange, { ...klein, sz: 0.3 });
    rohr(F, [[-0.07, y - 0.035, 0.044], [-0.03, y - 0.075, 0.046], [0.03, y - 0.075, 0.046], [0.07, y - 0.035, 0.044]], 0.011, tinte, 5);
    // Beine und Arme
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.09, 0.14, 0], [s * 0.1, 0.07, 0.01], [s * 0.1, 0.035, 0.02]], 0.022, tinte, 6);
      F.ball(s * 0.105, 0.032, 0.045, 0.05, rot, { ...rund, sy: 0.64, sz: 1.35 });
    }
    rohr(F, [[0.24, y - 0.02, 0], [0.33, y - 0.08, 0.06], [0.29, y - 0.16, 0.1]], 0.02, tinte, 6);
    F.ball(0.28, y - 0.17, 0.105, 0.036, weiss, rund);
    rohr(F, [[-0.23, y + 0.08, 0], [-0.33, y + 0.18, -0.01], [-0.36, y + 0.27, -0.06]], 0.02, tinte, 6);
    F.ball(-0.36, y + 0.285, -0.07, 0.04, weiss, rund);
  }), FIGUR);
  // Rubbelkrümel, am Boden zu einem Häufchen gefegt
  for (let i = 0; i < (lod ? 8 : 30); i++) {
    const w = i * 2.399;
    const r = 0.03 + 0.17 * Math.sqrt(i / 30);
    korn(F, 0.02 + Math.cos(w) * r * 1.5, 0.012, 0.3 + Math.sin(w) * r * 0.8, 0.016, i % 3 ? PAL.granite : PAL.darkMetal, { sx: 1.7, sy: 0.7 });
  }
  return { w: 1.72, d: 1.0, h: 1.36, fleck: [1.4, 0.9] };
}

// Gersfeld. Auf der Wasserkuppe stürzt das Modellflugzeug bei jedem Versuch ab, und kein einziger kleiner Stuhl bleibt stehen.
function windversuche(b) {
  const { F, lod } = b;
  // Wiese auf der Kuppe
  b.organisch(() => F.lathe(0, 0, 0, [[0.82, 0], [0.78, 0.04], [0.5, 0.08], [0.1, 0.09]], PAL.grass[1], { seg: lod ? 10 : 26, sz: 0.68 }), true);
  // die Holzbank mit dem Tisch
  b.xf([0.3, 0.06, -0.2], [0, -0.14, 0], 0.98, () => {
    for (const z of [-0.16, 0, 0.16]) F.rbox(0, 0.5, z, 0.86, 0.045, 0.14, 0.02, z ? hellholz : PAL.wall[0]);
    for (const x of [-0.32, 0.32]) {
      for (const s of [-1, 1]) F.rod([x, 0, s * 0.24], [x, 0.51, -s * 0.12], 0.03, holz, { seg: 4, caps: true });
      F.rbox(x, 0.45, 0, 0.06, 0.05, 0.42, 0.01, holz);
    }
    // Spielbrett, das der Wind schon verschoben hat
    b.xf([-0.1, 0.547, 0.0], [0, 0.3, 0], 1, () => {
      F.rbox(0, 0, 0, 0.42, 0.012, 0.32, 0.01, blau);
      const n = lod ? 7 : 14;
      for (let i = 0; i < n; i++) {
        const t = (i / (n - 1)) * 5.2;
        F.box(-0.16 + i * (0.32 / (n - 1)), 0.0115, 0.08 * Math.sin(t), lod ? 0.044 : 0.026, 0.006, 0.04, [weiss, senf, rot, gruen][i % 4]);
      }
    });
    // die kleinen Stühle liegen durcheinander
    const stuhl = (x, y, z, dreh, farbe) => b.xf([x, y, z], dreh, 1, () => {
      F.rbox(0, 0.1, 0, 0.12, 0.016, 0.12, 0.006, farbe);
      F.rbox(0, 0.115, -0.055, 0.12, 0.12, 0.014, 0.006, farbe);
      for (const u of [-0.05, 0.05]) for (const v of [-0.05, 0.05]) F.rod([u, 0, v], [u, 0.105, v], 0.008, farbe, { seg: 4, caps: true });
    });
    stuhl(0.24, 0.602, 0.05, [0, 0.6, Math.PI / 2], rot);
    stuhl(0.33, 0.61, -0.14, [-Math.PI / 2, 0, -0.4], PAL.signYellow);
    stuhl(-0.34, 0.602, 0.12, [0.0, -0.4, -Math.PI / 2], gruen);
  });
  // Spielgeld und Figuren sind im Gras gelandet
  if (!lod) for (const [x, z, w, c] of [[-0.62, 0.3, 0.4, PAL.wall[4]], [-0.12, 0.46, -0.7, PAL.wall[5]], [0.66, 0.2, 1.1, PAL.wall[3]], [-0.66, 0.06, 0.1, PAL.wall[1]]]) F.bau.xf([x, 0.075 - Math.hypot(x, z / 0.68) * 0.03, z], [0.1, w, 0.08], 1, () => F.box(0, 0, 0, 0.13, 0.007, 0.07, c));
  // das Flugzeug steckt mit der Nase in der Wiese
  b.organisch(() => b.xf([-0.32, 0.33, 0.06], [0.1, 0.24, -0.62], 1.15, () => {
    // Rumpf entlang x, die Nase bei +x
    F.ball(0, 0, 0, 0.13, weiss, { ...stoff(lod), sx: 2.7 });
    F.ball(0.0, -0.028, 0, 0.115, PAL.wall[3], { ...stoff(lod), sx: 2.7, sz: 0.96 });
    F.extrude([[-0.36, 0.05], [-0.24, 0.07], [-0.33, 0.27], [-0.41, 0.27]], -0.013, 0.013, blau);
    for (const s of [-1, 1]) {
      vier(F, [-0.34, 0.03, s * 0.03], [-0.25, 0.03, s * 0.04], [-0.33, 0.045, s * 0.19], [-0.38, 0.045, s * 0.19], chrom);
      if (!lod) for (let i = 0; i < 6; i++) F.ball(-0.2 + i * 0.065, 0.035, s * (0.122 - Math.abs(i - 3) * 0.003), 0.015, PAL.glassDark, klein);
      F.ball(0.245, 0.055, s * 0.062, 0.03, PAL.glassDark, { ...klein, sz: 0.7 });
    }
    // nur ein Flügel ist noch dran, das Triebwerk hängt
    F.poly([[0.1, -0.03, 0.09], [-0.08, -0.03, 0.09], [-0.2, 0.03, 0.44], [-0.12, 0.03, 0.44]], chrom, { beide: true });
    F.rod([0.06, -0.06, 0.24], [-0.08, -0.05, 0.24], 0.036, blau, { seg: lod ? 6 : 12, caps: true });
    F.rod([0.0, -0.04, -0.125], [0.0, -0.04, -0.1], 0.03, tinte, stab);
  }), FIGUR);
  // aufgeworfene Erde an der Nase
  for (let i = 0; i < (lod ? 4 : 9); i++) korn(F, 0.02 + Math.cos(i * 0.75) * 0.12, 0.085, 0.0 + Math.sin(i * 0.75) * 0.1, 0.038, PAL.earth);
  // der andere Flügel liegt daneben, mit Pflasterstreifen
  b.xf([0.26, 0.095, 0.36], [0, 0.2, 0], 1.2, () => {
    F.bau.xf([0, 0, 0], [-Math.PI / 2, 0, 0], 1, () => F.extrude([[-0.2, -0.08], [0.16, 0.03], [0.16, 0.09], [-0.2, 0.07]], -0.008, 0.012, chrom));
    F.rod([-0.06, 0.03, 0.05], [0.05, 0.03, 0.05], 0.034, blau, { seg: lod ? 6 : 12, caps: true });
  });
  // der Windsack steht waagerecht
  F.rod([-0.62, 0.02, -0.3], [-0.62, 1.5, -0.3], 0.02, weiss, { seg: 7, caps: true });
  F.ball(-0.62, 1.51, -0.3, 0.03, rot, klein);
  F.bau.xf([-0.58, 1.38, -0.3], [0, 0, 1.571], 1, () => F.torus(0, 0, 0, 0.115, 0.012, chrom, { seg: lod ? 8 : 18, tube: 5 }));
  F.rod([-0.62, 1.44, -0.3], [-0.58, 1.48, -0.3], 0.01, chrom, stab);
  F.rod([-0.62, 1.3, -0.3], [-0.58, 1.27, -0.3], 0.01, chrom, stab);
  const sack = Array.from({ length: 6 }, (_, i) => [-0.58 + i * 0.145, 1.38 + 0.02 * Math.sin(i * 1.4) + i * 0.004, -0.3 + 0.02 * Math.sin(i * 1.9)]);
  for (let i = 0; i < 5; i++) F.rod(sack[i], sack[i + 1], 0.112 - i * 0.013, i % 2 ? weiss : PAL.orange, { r1: 0.112 - (i + 1) * 0.013, seg: lod ? 7 : 16, caps: i > 0 });
  if (!lod) for (let i = 1; i < 5; i++) F.ball(...sack[i], 0.112 - i * 0.013, i % 2 ? weiss : PAL.orange, { ws: 16, hs: 6 }); // schließt die Knicke zwischen den Ringen
  F.rod([-0.575, 1.38, -0.3], [-0.565, 1.38, -0.3], 0.105, PAL.rust, { seg: lod ? 7 : 16, caps: true });
  return { w: 1.72, d: 1.22, h: 1.56, fleck: [1.4, 0.95] };
}

// Großpösna. „Das war nur die Spitze des Eisberges“, sagte Adam am Eisstand. Als Eis am Stiel sieht man auch den Rest.
function eisbergeis(b) {
  const { F, lod } = b;
  // Trockeneis: Nebelschwaden am Fuß
  b.organisch(() => {
    for (let i = 0; i < (lod ? 9 : 17); i++) {
      const w = (i / (lod ? 9 : 17)) * TAU;
      const r = 0.13 + 0.045 * Math.sin(i * 2.3);
      F.ball(Math.sin(w) * 0.6, r * (lod ? 0.52 : 0.45), Math.cos(w) * 0.32, r * (lod ? 1.25 : 1), PAL.chalk, { ...stoff(lod, 11), sy: 0.72, sx: 1.15, lat: [-0.6, 1.571] });
    }
  }, FIGUR);
  // der Stiel steckt im Block
  F.rbox(0, 0, 0, 0.5, 0.18, 0.36, 0.04, PAL.skyHorizon);
  F.rbox(0, 0.1, 0, 0.15, 0.24, 0.05, 0.02, PAL.wall[0]);
  // das Eis: unten Meer, oben Himmel
  const [w, y0, y1] = [0.42, 0.28, 1.2];
  const naht = 0.94;
  const rundung = weicheBahn([[-w, naht], [-w, 1.0], [-w * 0.92, y1 - 0.06], [-w * 0.6, y1 + 0.03], [0, y1 + 0.07], [w * 0.6, y1 + 0.03], [w * 0.92, y1 - 0.06], [w, 1.0], [w, naht]], lod ? 1 : 3);
  F.extrude(rundung, -0.1, 0.1, PAL.brass);
  F.rbox(0, y0, 0, w * 2, naht - y0, 0.2, 0.05, blau);
  F.rbox(0, y0 + 0.01, 0.0, w * 1.86, 0.3, 0.215, 0.05, PAL.marine);
  // Wellenkante
  rohr(F, Array.from({ length: lod ? 6 : 13 }, (_, i) => [-w + (i / (lod ? 5 : 12)) * w * 2, naht + (i % 2 ? 0.014 : -0.012), 0.1]), 0.022, PAL.water, 6);
  // der Eisberg: unter Wasser riesig, oben nur die Spitze, mit Kanten wie geschlagen
  const berg = (pts, tief, farben) => {
    const m = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      F.tri([p[0], p[1], 0.104], [q[0], q[1], 0.104], [m[0], m[1], 0.104 + tief], farben[i % farben.length], { beide: true });
    });
  };
  const [A, B, C, D, E, G, H, I, J] = [[-0.2, naht - 0.02], [-0.34, 0.84], [-0.37, 0.66], [-0.25, 0.47], [-0.03, 0.34], [0.2, 0.46], [0.35, 0.61], [0.36, 0.8], [0.21, naht - 0.02]].map(([x, y]) => [x, y, 0.108]);
  const [U, V, W] = [[-0.12, 0.73, 0.18], [0.15, 0.7, 0.2], [0.0, 0.52, 0.17]];
  [[A, B, U], [B, C, U], [C, D, U], [D, W, U], [D, E, W], [E, G, W], [G, V, W], [G, H, V], [H, I, V], [I, J, V], [J, U, V], [J, A, U], [U, W, V]].forEach(([p, q, t], i) => F.tri(p, q, t, [weiss, PAL.wall[3], PAL.skyHorizon, PAL.wall[3], PAL.skyHorizon, PAL.wall[3], PAL.skyHorizon, PAL.water, PAL.wall[3], weiss, PAL.skyHorizon, weiss, weiss][i], { beide: true }));
  berg([[-0.21, naht + 0.02], [-0.13, 1.07], [-0.07, 1.08], [0.02, 1.2], [0.1, 1.11], [0.21, naht + 0.02]].reverse(), 0.07, [weiss, PAL.skyHorizon, weiss, PAL.concrete]);
  // obenauf sitzt ein kleiner Eisbär
  const bx = 0.05;
  b.organisch(() => b.xf([bx, y1 + 0.03, 0.0], [0, 0.12, 0], 1, () => {
    F.ball(0, 0.12, 0, 0.14, weiss, { ...stoff(lod, 16), sy: 1.0 });
    F.ball(0, 0.32, 0.03, 0.135, weiss, { ...stoff(lod, 18), sy: 0.92 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.1, 0.43, 0.02, 0.045, weiss, { ...rund, sz: 0.7 });
      F.ball(s * 0.1, 0.43, 0.043, 0.026, rosa, { ...klein, sz: 0.5 });
      F.ball(s * 0.1, 0.02, 0.13, 0.055, weiss, { ...rund, sz: 1.2 });
      F.ball(s * 0.1, 0.02, 0.19, 0.03, PAL.concrete, { ...klein, sz: 0.4 });
      rohr(F, [[s * 0.11, 0.17, 0.05], [s * 0.15, 0.13, 0.13], [s * 0.06, 0.16, 0.19]], 0.042, weiss, lod ? 5 : 9);
    }
    F.ball(0, 0.29, 0.14, 0.058, PAL.chalk, { ...rund, sy: 0.8 });
    F.ball(0, 0.312, 0.19, 0.022, tinte, { ...klein, sx: 1.25 });
    augen(b, 0.052, 0.355, 0.148, 0.016);
    // er schleckt selbst an einem Eis
    F.rod([0.0, 0.14, 0.22], [0.0, 0.2, 0.225], 0.01, PAL.wall[0], stab);
    F.rbox(0.0, 0.19, 0.225, 0.07, 0.1, 0.035, 0.012, rosa);
    F.torus(0, 0.225, 0.01, 0.088, 0.02, rot, { seg: lod ? 7 : 16, tube: 6 });
  }), FIGUR);
  return { w: 1.66, d: 1.1, h: 1.73, fleck: [1.5, 0.95] };
}

const stuecke = { hupenauto, siegerpodest, tanzkaktus, kartonmann, falscherbart, schreckgespenst, konfettischeibe, saftpyramide, hasensitz, rubbellos, windversuche, eisbergeis };
export const ortsstueckeKleinorte2 = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(bau)]));
