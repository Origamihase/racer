// Zwei Gerüste, die man an ihrem Umriss erkennt: das Doppelbock-Fördergerüst über dem Bergbau-Museum in Bochum und die Kugelbake in
// Cuxhaven. Bis zum 1.1.2027 standen dort ein Rad auf vier Stützen und ein geschlossener Kasten. Vorbilder und was fehlt: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { STOFFDACH } from '../../curve.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { davorFrei, klinker, teil } from './ortsbild-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { zufall } from './ortsbild-fels.js';

const { cos, sin, PI } = Math;
const beide = fn => { fn(-1); fn(1); };

// ==== Fördergerüst des Deutschen Bergbau-Museums ==========================================================================================
const mint = mix(DECKE.kupfer, P.tuenche[0], 0.5);
const mintdunkel = mix(DECKE.kupfer, FASSADE.zink, 0.45);
const klinkerrot = mix(BACKSTEINE.backstein[3], BACKSTEINE.klinker[1], 0.5);
const scheibe = mix(P.ink, P.glassDark, 0.5);
const rahmen = mix(FASSADE.sandstein, LACK.ocker, 0.25);

/** Kastenträger zwischen zwei Punkten in der Ebene z: b breit (in der Ebene), t tief. */
function traeger(F, [x0, y0], [x1, y1], z, breit, t, farbe) {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [-(y1 - y0) / l * breit / 2, (x1 - x0) / l * breit / 2];
  F.extrude([[x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny], [x0 + nx, y0 + ny]], z - t / 2, z + t / 2, farbe);
}

export const bergbaumuseum = davorFrei(klinker(teil(42, 17, 44, b => {
  const { F, G, lod } = b;
  // Hinten das Gerüst: zwei Böcke hintereinander, jeder mit zwei schrägen Streben, die oben in senkrechte Stützen übergehen. Auf den
  // Trägern bleibt Schnee liegen (STOFFDACH)
  const [z, tief] = [-10.6, 2.1];
  b.organisch(() => beide(k => {
    const zz = z + k * tief;
    beide(s => {
      F.extrude([[s * 18.6, 0], [s * 16.7, 0], [s * 3.2, 35.3], [s * 3.2, 42.2], [s * 4.3, 42.2], [s * 4.3, 36.4]], zz - 0.55, zz + 0.55, mint);
      // Zwischen den Böcken sitzt ein zweites, schlankes Bein, dazu die Streben dazwischen
      if (k > 0) {
        const am = y => 17.2 - y * 0.388;
        traeger(F, [s * am(0), 0], [s * am(31), 31], z, 0.7, 0.5, mintdunkel);
        for (let i = 0; i < (lod ? 0 : 7); i++) {
          const [y0, y1] = [10 + i * 3, 12.6 + i * 3];
          F.rod([s * (am(y0) + 0.5), y0, z - tief], [s * (am(y1) + 0.5), y1, z + tief], 0.13, mintdunkel, { seg: 4 });
          F.rod([s * (am(y1) + 0.5), y1, z - tief], [s * (am(y1) + 0.5), y1, z + tief], 0.13, mintdunkel, { seg: 4 });
        }
      }
      // Ausleger unter der obersten Bühne
      F.extrude([[s * 4.2, 42.3], [s * 7.3, 42.3], [s * 7.3, 41.9], [s * 6.9, 40.5], [s * 6.4, 40.5], [s * 4.2, 40.9]], zz - 0.4, zz + 0.4, mint);
    });
    for (const [y, h, hw] of [[28.6, 1.9, 5.9], [35.8, 2, 3.25], [40.2, 0.7, 3.25]]) F.box(0, y, zz, 2 * hw, h, 1, mint, { bottom: true });
  }), STOFFDACH);
  b.organisch(() => F.box(0, 42.2, z, 14.8, 0.75, 2 * tief + 1.6, mint, { bottom: true }), STOFFDACH);
  const gelaender = (y, hw, t) => {
    for (const h of [0.55, 1.05]) { beide(k => F.box(0, y + h, z + k * t, 2 * hw, 0.07, 0.07, mintdunkel, { bottom: true })); beide(s => F.box(s * hw, y + h, z, 0.07, 0.07, 2 * t, mintdunkel, { bottom: true })); }
    for (let i = 0; i <= 8; i++) beide(k => F.box((i / 4 - 1) * hw, y, z + k * t, 0.07, 1.1, 0.07, mintdunkel, { skip: 'b' }));
  };
  if (!lod) { gelaender(42.95, 7.2, tief + 0.6); gelaender(30.5, 5.1, tief + 0.3); }
  // Die beiden Seilscheiben hinter dem oberen Querträger
  beide(s => b.xf([s * 2.95, 37.1, z], [PI / 2, 0, 0], 1, () => {
    F.torus(0, 0, 0, 2.3, 0.14, LACK.graphit, { seg: lod ? 14 : 26, tube: 5 });
    F.cyl(0, -0.3, 0, 0.3, 0.3, 0.6, LACK.graphit, { seg: 8 });
    for (let i = 0; i < 10; i++) F.rod([0, 0, 0], [cos(i * PI / 5) * 2.25, 0, sin(i * PI / 5) * 2.25], 0.07, LACK.graphit, { seg: 4 });
  }));
  // In der Mitte hängt der Schacht mit seiner Treppe
  F.box(0, 11, z, 2.3, 25, 2.2, mix(mint, FASSADE.zink, 0.25), { skip: 'tb' });
  if (!lod) for (let i = 0; i < 8; i++) {
    const y = 14.5 + i * 2.6;
    const s = i % 2 ? 1 : -1;
    b.at(0, 0, z + 1.45, 0, () => {
      F.quad([-s * 1.5, y, 0.25], [s * 1.5, y + 2.2, 0.25], [s * 1.5, y + 2.2, -0.3], [-s * 1.5, y, -0.3], LACK.graphit, { beide: true });
      F.rod([-s * 1.5, y + 0.9, 0.25], [s * 1.5, y + 3.1, 0.25], 0.045, LACK.graphit, { seg: 4 });
      F.box(s * 1.75, y + 2.15, 0, 0.7, 0.12, 0.6, LACK.graphit, { bottom: true });
    });
  }
  // Davor das Museum: in der Mitte der hohe Block mit fünf Öffnungen zwischen vier Pfeilern, seitlich die langen Flügel
  const [w, h, t] = [29.2, 12.6, 6];
  const offen = [-2, -1, 0, 1, 2].map(i => i * 2.72 - 1.6);
  const breit = 1.72;
  F.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], -0.9, -0.3, klinkerrot, { caps: 'f', sides: false, holes: offen.map(x => [[x - breit / 2, 1.1], [x + breit / 2, 1.1], [x + breit / 2, 10.2], [x + breit / 2 - 0.35, 10.6], [x - breit / 2 + 0.35, 10.6], [x - breit / 2, 10.2]]) });
  F.box(0, 0, -3.3, w, h, t, klinkerrot, { skip: 'fb' });
  for (const x of offen) {
    beide(s => F.quad(...[[-0.3, 1.1], [-1.3, 1.1], [-1.3, 10.6], [-0.3, 10.6]].map(([zz, y]) => [x + s * breit / 2, y, zz]), klinkerrot, { beide: true }));
    F.quad(...[[-1, -0.3], [1, -0.3], [1, -1.3], [-1, -1.3]].map(([s, zz]) => [x + s * breit / 2, 10.6, zz]), klinkerrot, { beide: true }); // Sturz: Ohne ihn sah man von unten über die Scheibe in den Himmel
    G.box(x, 1.1, -1.3, breit, 9.5, 0.1, scheibe, { skip: 'kb', licht: true });
    if (!lod) { for (const y of [3.4, 5.7, 8]) F.box(x, y, -1.2, breit, 0.1, 0.1, rahmen, { bottom: true }); F.box(x, 1.1, -1.2, 0.09, 9.5, 0.1, rahmen, { skip: 'b' }); }
  }
  F.box(-1.6, 0, 0.1, 15, 0.55, 1.3, STEIN.granit, { skip: 'b' });
  F.box(-1.6, 0.5, -0.5, 14.4, 0.6, 1.6, STEIN.granit, { skip: 'b' });
  F.box(0, h - 0.02, -3.3, w + 0.2, 0.22, t + 0.2, STEIN.bruch, { bottom: true });
  // Auf dem Dach die Halle mit dem weit überstehenden flachen Dach und der niedrigen Pyramide
  F.box(-1.4, h + 0.18, -4.1, 11.4, 1.05, 3.6, scheibe, { skip: 'b' });
  F.box(-1.4, h + 1.2, -4.1, 16.4, 0.35, 4.6, LACK.taube, { bottom: true });
  b.dach(() => F.frust(-1.4, h + 1.55, -4.1, 9.6, 4, 2.4, 0.3, 1.35, LACK.taube));
  beide(s => {
    F.box(s * 17.7, 0, -4.2, 6.2, 9.4, 5.4, klinkerrot, { skip: 'b' });
    F.box(s * 17.7, 9.4, -4.2, 6.4, 0.18, 5.6, STEIN.bruch, { bottom: true });
    b.at(s * 17.7, 0, -1.5, 0, () => { for (const u of [-1.9, 0, 1.9]) { F.box(u, 2.1, 0.02, 1, 3.4, 0.1, rahmen, { skip: 'k', bottom: true }); F.box(u, 2.25, 0.05, 0.72, 3.1, 0.1, scheibe, { skip: 'k', bottom: true }); } });
  });
}), klinkerrot));

// ==== Kugelbake ===========================================================================================================================
const balken = mix(HOLZ.schwarz, HOLZ.laerche, 0.35);
const latten = mix(HOLZ.schwarz, HOLZ.laerche, 0.16);
const hell = mix(HOLZ.eiche, HOLZ.grau, 0.4);
const scheibengelb = mix(P.gold, HOLZ.grau, 0.35);
const basalt = mix(STEIN.schiefer, LACK.graphit, 0.55);
const ufermauer = mix(STEIN.rotsand, STEIN.feldstein, 0.45);

export const kugelbake = davorFrei(teil(18, 17, 29, b => {
  const { F, lod } = b;
  const mitte = -8.3;
  const y0 = 0.9;
  // Vier Beine: Sie laufen nach oben zusammen. Zwischen je zwei gegenüberliegenden stehen die Latten, oben gerade, unten schräg
  const bein = y => 6.35 - (y - y0) * 0.29; // Abstand von der Mitte
  b.at(0, 0, mitte, 0.42, () => {
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
      const top = 20.6;
      F.extrude([[bein(0) - 0.36, 0], [bein(0) + 0.36, 0], [bein(top) + 0.28, top], [bein(top) - 0.28, top]], -0.26, 0.26, balken);
      // Strebe vom Fuß zur Mitte
      traeger(F, [bein(y0) - 1, y0], [0.35, 8.6], 0, 0.42, 0.34, balken);
      // Querholz mit dem kleinen Dreieck, das ein Stück über die Latten hinausragt
      F.box(1.45, 15.75, 0, 2.9, 0.3, 0.3, balken, { bottom: true });
      traeger(F, [2.8, 15.9], [1.9, 17], 0, 0.2, 0.2, balken);
      traeger(F, [2.8, 15.9], [2.2, 14.9], 0, 0.2, 0.2, balken);
      // Die Latten: schmale Bretter, zwischen denen der Himmel zu sehen ist, und die Querhölzer, die sie halten
      const n = lod ? 7 : 15;
      for (let k = 0; k < n; k++) {
        const x = 0.35 + (k + 0.5) * 4 / n;
        const oben = x < 2.02 ? 22.1 : y0 + (6.35 - x) / 0.29;
        if (oben < 8.8) continue;
        F.box(x, 7.9, 0.14, 4 / n * (lod ? 0.7 : 0.6), oben - 7.9, 0.07, latten, { bottom: true });
      }
      F.box((bein(8.3)) / 2, 8.1, 0.28, bein(8.3) + 0.1, 0.4, 0.24, hell, { bottom: true });
      for (const y of lod ? [13] : [10.6, 13, 18.2, 21.2]) { const r = y > 16 ? 1.95 : bein(y); F.box(r / 2, y, 0.24, r, 0.2, 0.14, balken, { bottom: true }); }
    });
    // Der Mast mit den zwei Kugeln: je zwei runde Scheiben, die sich kreuzen
    F.box(0, y0, 0, 0.5, 21.6, 0.5, balken, { skip: 'b' });
    F.box(0, 22, 0, 0.3, 6.6, 0.3, balken, { skip: 'b' });
    for (const [y, r] of [[23.8, 0.86], [27.3, 0.52]]) for (const a of [0, PI / 2]) b.at(0, 0, 0, a, () => b.xf([0, y, 0], [PI / 2, 0, 0], 1, () => F.cyl(0, -0.05, 0, r, r, 0.1, scheibengelb, { seg: lod ? 10 : 20, bottom: true })));
    if (!lod) for (let i = 0; i < 20; i++) b.at(0, 0, 0, PI / 2, () => F.box(0, 11.2 + i * 0.52, 0.42, 0.9, 0.07, 0.07, hell, { bottom: true }));
  });
  // Sie steht auf einem gepflasterten Kopf des Leitdamms: rundum Basalt, rechts die niedrige Mauer aus rotem Stein
  const umriss = (r, e = 0) => Array.from({ length: 16 }, (_, i) => { const a = i * PI / 8; return [cos(a) * (r + e * (zufall(i, 3) - 0.5)), mitte + sin(a) * (r - 0.6 + e * (zufall(i, 5) - 0.5)) * 0.94]; });
  loft(F, [[umriss(8.9, 0.3), 0], [umriss(7.9), y0]], STEIN.grauwacke, { top: true, smooth: 0.7 });
  const steine = lod ? 16 : 54;
  b.organisch(() => {
    for (let i = 0; i < steine; i++) {
      const a = (i + zufall(i, 7) * 0.6) * 2 * PI / steine;
      const r = 8.2 + 0.7 * zufall(i, 9);
      const g = 0.42 + 0.32 * zufall(i, 11);
      b.xf([cos(a) * r, 0.3 + 0.35 * zufall(i, 13), mitte + sin(a) * (r - 0.6) * 0.94], [zufall(i, 1) * 3, zufall(i, 2) * 3, 0], 1, () => F.frust(0, -g / 2, 0, g * 1.3, g * 1.1, g * 0.7, g * 0.8, g, i % 3 ? basalt : mix(basalt, STEIN.rotsand, 0.35)));
    }
  });
  const mauer = lod ? 4 : 9;
  for (let i = 0; i < mauer; i++) { const a = -0.5 + (i + 0.5) * 1.5 / mauer; b.at(cos(a) * 7.1, 0, mitte + sin(a) * 6.3, PI / 2 - a, () => F.box(0, y0 - 0.1, 0, 11 / mauer, 1.1, 0.5, ufermauer, { skip: 'b' })); }
}));
