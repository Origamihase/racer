// Vier Wahrzeichen aus Stahl, Glas und Gips nach ihren Fotos (#680, Runde 7): der Doppelbock von Zollverein in Essen, der Riesendonut in
// Inglewood, das gläserne Segel in Molde und der Pier von Santa Monica. Bis zum 1.1.2027 standen dort ein Rad auf vier Stützen, ein Ring,
// ein Segelboot und ein Karussellrad aus dem Baukasten. Firmennamen und Schriftzüge fehlen mit Absicht. Vorbilder und was fehlt:
// plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEIN, RINDE, STOFFDACH } from '../../curve.js';
import { BACKSTEINE, BLUMEN, DECKE, FASSADE, HAFEN, HOLZ, LACK, PAL as P, STEIN, UFER } from './palette.js';
import { mix } from './citycore.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch, findling, zufall } from './ortsbild-fels.js';
import { loft, rrect } from './wahrzeichen-formen.js';

const { cos, sin, min, max, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const dunkel = mix(P.ink, P.glassDark, 0.35);

// ==== Zeche Zollverein, Schacht 12, Essen =================================================================================================
const zollrot = mix(mix(HAFEN.rot, FASSADE.dunkelrot, 0.6), P.ink, 0.14);
const zollklinker = mix(BACKSTEINE.klinker[2], BACKSTEINE.gracht[3], 0.4);
const zollglas = mix(FASSADE.zink, P.glassDark, 0.3);

/** Halle aus Ziegeln in einem Raster aus roten Stahlprofilen, oben ein roter Rand. baender: [Höhe, Dicke] der Fensterbänder. */
function zollhalle(b, x0, x1, z0, z1, h, feld, baender = []) {
  const { F, G, lod } = b;
  const [w, d, m, zm] = [x1 - x0, z0 - z1, (x0 + x1) / 2, (z0 + z1) / 2];
  b.mauerwerk([zollklinker], () => F.box(m, 0, zm, w, h, d, zollklinker, { skip: 'tb' }), BACKSTEIN);
  F.box(m, h - 0.06, zm, w + 0.24, 0.34, d + 0.24, zollrot, { bottom: true });
  b.dach(() => F.box(m, h + 0.28, zm, w - 0.3, 0.06, d - 0.3, DECKE.pech, { skip: 'b' }), STOFFDACH);
  const wand = (breit, fenster) => {
    const n = max(1, Math.round(breit / feld));
    for (let i = 0; i <= n; i++) F.box(-breit / 2 + i * breit / n, 0, 0.03, 0.16, h - 0.06, 0.1, zollrot, { skip: 'kb' });
    for (let y = 2.5; y < h - 1; y += lod ? 5 : 2.5) F.box(0, y, 0.02, breit, 0.13, 0.08, zollrot, { skip: 'k', bottom: true });
    for (const [y, t] of fenster) for (let i = 0; i < n; i++) {
      const u = -breit / 2 + (i + 0.5) * breit / n;
      G.rect(u, y, 0.07, breit / n - 0.3, t, zollglas, { licht: b.brennt(u, y) });
      if (!lod) for (let k = 1; k < 5; k++) F.box(u - (breit / n - 0.3) / 2 + k * (breit / n - 0.3) / 5, y, 0.08, 0.06, t, 0.05, zollrot, { skip: 'kb' });
    }
  };
  b.at(m, 0, z0, 0, () => wand(w, baender));
  b.at(x1, 0, zm, PI / 2, () => wand(d, baender));
  b.at(x0, 0, zm, -PI / 2, () => wand(d, baender));
}

export const doppelbockZollverein = davorFrei(teil(44, 18, 46, b => {
  const { F, lod } = b;
  // Zwei Böcke hintereinander: unten spreizen sich die Beine, darüber stehen sie senkrecht und tragen den breiten Rahmen
  const [z, tief] = [-10.6, 2.5];
  b.organisch(() => {
    beide(k => {
      const [za, ze] = [z + k * tief - 0.5, z + k * tief + 0.5];
      beide(s => {
        F.extrude([[16.9, 0], [15.3, 0], [5.1, 24.6], [4.6, 27.4], [4.3, 30.5], [4.3, 43.2], [6, 43.2], [6, 31], [6.4, 27.6], [7.1, 24.6]].map(([x, y]) => [s * x, y]), za, ze, zollrot);
        F.extrude([[5.9, 44.3], [10.2, 44.3], [10.2, 43.3], [7.2, 41.9], [6, 40.3]].map(([x, y]) => [s * x, y]), za, ze, zollrot);
        // die runden Ecken der oberen Öffnung
        for (const [y, k2] of [[42.2, -1], [31.2, 1]]) F.extrude([[4.35, y], [4.35, y + k2 * 1.9], [3.75, y + k2 * 0.6], [2.4, y]].map(([x, q]) => [s * x, q]), za + 0.06, ze - 0.06, zollrot);
      });
      // Querträger: unten die Bühne der tieferen Seilscheiben, darüber der hohe Träger mit seinem Bogen, oben der Rahmen
      F.box(0, 18.9, z + k * tief, 15.8, 0.9, 0.9, zollrot, { bottom: true });
      const n = lod ? 4 : 8;
      F.extrude([[-5.3, 31.2], [-5.3, 24.6], ...Array.from({ length: n + 1 }, (_, i) => [-4.9 + 9.8 * i / n, 24.4 + 2.9 * sin(PI * i / n)]), [5.3, 24.6], [5.3, 31.2]], za + 0.06, ze - 0.06, zollrot);
      F.box(0, 42.2, z + k * tief, 12, 2.08, 0.9, zollrot, { bottom: true });
    });
    beide(s => { F.box(s * 9.7, 43.3, z, 0.9, 1, 2 * tief, zollrot, { bottom: true }); F.box(s * 5.15, 43.3, z, 1, 1, 2 * tief, zollrot, { bottom: true }); F.box(s * 5.2, 29.6, z, 1.1, 1, 2 * tief, zollrot, { bottom: true }); });
    // Zwischen den Beinen Sprossen und Streben, wie bei einer Leiter
    beide(s => {
      const am = y => 16.1 - y * 0.4065;
      for (let i = 0; i < 5; i++) {
        const [y0, y1] = [1.2 + i * 4.6, 5.8 + i * 4.6];
        F.box(s * am(y1), y1 - 0.25, z, 0.6, 0.5, 2 * tief, zollrot, { bottom: true });
        if (!lod || i % 2) F.rod([s * am(y0), y0, z + (i % 2 ? 1 : -1) * tief], [s * am(y1), y1, z + (i % 2 ? -1 : 1) * tief], 0.22, zollrot, { seg: 4 });
      }
    });
  }, STOFFDACH);
  const gelaender = (y, hw, t) => {
    for (const h of [0.55, 1.05]) { beide(k => F.box(0, y + h, z + k * t, 2 * hw, 0.07, 0.07, zollrot, { bottom: true })); beide(s => F.box(s * hw, y + h, z, 0.07, 0.07, 2 * t, zollrot, { bottom: true })); }
    for (let i = 0; i <= 10; i++) beide(k => F.box((i / 5 - 1) * hw, y, z + k * t, 0.07, 1.1, 0.07, zollrot, { skip: 'b' }));
  };
  if (!lod) { gelaender(44.28, 10.1, tief + 0.4); gelaender(19.8, 7.5, tief + 0.35); }
  F.box(0, 19.1, z, 15, 0.3, 2 * tief, mix(zollrot, P.ink, 0.35), { bottom: true });
  // Vier Seilscheiben in zwei Höhen, je zwei hintereinander
  for (const y of [22.6, 32.9]) beide(k => b.xf([0, y, z + k * 1.15], [PI / 2, 0, 0], 1, () => {
    F.torus(0, 0, 0, 2.5, 0.15, mix(zollrot, P.ink, 0.3), { seg: lod ? 14 : 28, tube: lod ? 3 : 5 });
    F.cyl(0, -0.3, 0, 0.34, 0.34, 0.6, mix(zollrot, P.ink, 0.4), { seg: 8, top: true, bottom: true });
    for (let i = 0; i < (lod ? 8 : 14); i++) { const a = i * 2 * PI / (lod ? 8 : 14); F.rod([0, 0, 0], [cos(a) * 2.45, 0, sin(a) * 2.45], 0.07, mix(zollrot, P.ink, 0.3), { seg: 4 }); }
  }));
  for (const y of [22.6, 32.9]) F.box(0, y - 0.2, z, 0.4, 0.4, 2 * tief, mix(zollrot, P.ink, 0.35), { bottom: true });
  // Die Seile laufen schräg hinab zur Maschinenhalle
  for (const [k, y] of [[-1, 22.6], [1, 32.9]]) F.rod([-1.9, y + 1.7, z + k * 1.15], [-19.6, 7, z + k * 1.15], 0.06, LACK.graphit, { seg: 3 });
  // Die Schachthalle steht genau in der Mitte: vorn niedriger, hinten höher, rechts der lange Flügel
  zollhalle(b, -4.4, 4.4, -8.6, -12.9, 18.6, 2.9, [[14.2, 2.2]]);
  zollhalle(b, -4.9, 4.9, -2.6, -8.58, 14.4, 2.45, [[10.3, 2.2]]);
  zollhalle(b, 4.92, 20.6, -3.2, -7.4, 9.4, 3.1, [[3.1, 1.5], [6.1, 1.5]]);
  zollhalle(b, -21.6, -16.9, -4.4, -14.4, 7.4, 2.4, [[4.2, 1.6]]);
  b.at(0, 0, -2.6, 0, () => {
    // unter der Halle das hohe rote Tor zwischen zwei schmalen Fensterstreifen
    F.box(0, 0, 0.06, 2.3, 3.4, 0.14, zollrot, { skip: 'kb' });
    for (const u of [-3.1, 3.1]) { b.G.rect(u, 1.2, 0.09, 0.9, 7.6, zollglas, { licht: true }); if (!lod) for (let i = 1; i < 6; i++) F.box(u, 1.2 + i * 1.27, 0.09, 0.9, 0.08, 0.06, zollrot, { skip: 'k', bottom: true }); }
  });
  // Rasen im Ehrenhof links, dort steht das Bein frei auf seinem Fundament
  b.organisch(() => F.box(-10.9, 0, -8.4, 11.6, 0.28, 12.4, P.grass[1], { skip: 'b' }), RINDE);
  beide(k => beide(s => F.box(s * 16.1, 0, z + k * tief, 2.6, 0.5, 2, FASSADE.beton, { skip: 'b' })));
}));

// ==== Der Riesendonut, Inglewood ==========================================================================================================
const donutteig = mix(HOLZ.honig, FASSADE.sandstein, 0.35);
const donutbraun = mix(FASSADE.lehm, P.rust, 0.25);
const donutdach = mix(FASSADE.ziegel, HOLZ.braun, 0.45);

export const donutInglewood = davorFrei(teil(28, 15, 17, b => {
  const { F, G, lod } = b;
  // Der Kiosk: ein flaches Dach mit runden Ecken weit über den schräg nach außen stehenden Scheiben
  const [cx, cz] = [1, -6.6];
  F.box(cx, 0, cz, 12.4, 0.24, 10.4, mix(donutbraun, P.rust, 0.5), { skip: 'b' });
  F.box(cx, 0.2, cz - 1.6, 10, 4.4, 5.4, FASSADE.weiss, { skip: 'tb' });
  F.box(cx, 0.2, cz - 1.6, 10.1, 1.3, 5.5, donutbraun, { skip: 'b' });
  const glas = (e, v) => [[cx - 4.7 - e, cz + 1], [cx - 4.1 - e, cz + 3.6 + e], [cx + 4.1 + e, cz + 3.6 + e], [cx + 4.7 + e, cz + 1]].map(([x, z]) => [x, z + v]);
  loft(F, [[glas(0, 0), 0.2], [glas(0, 0), 1.45]], donutbraun, { smooth: 0.2 });
  loft(F, [[glas(0.06, 0.04), 1.4], [glas(0.06, 0.04), 1.56]], FASSADE.weiss, { smooth: 0.2, bottom: true });
  loft(G, [[glas(-0.04, 0), 1.5], [glas(0.5, 0), 4.5]], mix(P.glass, P.glassDark, 0.6), { smooth: 0.2, top: false, licht: true });
  // Rahmen, Preistafeln ohne Schrift und die Theken der beiden Schalter
  const vorn = (u, y) => [cx + u, y, cz + 3.6 + 0.54 * (y - 1.5) / 3];
  for (const u of [-4.2, -2.1, 0, 2.1, 4.2]) F.rod(vorn(u * 0.98, 1.5), vorn(u * 1.08, 4.5), 0.07, FASSADE.alu, { seg: 4 });
  beide(s => F.rod([cx + s * 4.75, 1.5, cz + 1.1], [cx + s * 5.2, 4.5, cz + 1.1], 0.09, FASSADE.weiss, { seg: 4 }));
  const tafel = (u, y, w, h, farbe) => { const [[x, , z0], [, , z1]] = [vorn(u, y), vorn(u, y + h)]; F.quad([x - w / 2, y, z0 + 0.05], [x + w / 2, y, z0 + 0.05], [x + w / 2, y + h, z1 + 0.05], [x - w / 2, y + h, z1 + 0.05], farbe, { beide: true }); };
  for (const [u, y, w, h, f] of [[-1, 1.9, 0.7, 1.9, FASSADE.weiss], [1.2, 2.3, 1.1, 1, FASSADE.weiss], [3, 1.8, 0.9, 1.2, BLUMEN.gelb], [-3, 2, 0.9, 1.1, FASSADE.frost], [-1, 3.95, 2.4, 0.42, BLUMEN.orange]]) tafel(u, y, w, h, f);
  for (const u of [-1, 2.6]) F.box(cx + u, 1.5, cz + 4, 1.3, 0.12, 0.7, FASSADE.alu, { bottom: true });
  // runde Ecke des Daches, unten hell, am Rand braun
  const dach = e => rrect(13.8 + e, 11.4 + e, 2.2, lod ? 2 : 5, cx, cz);
  loft(F, [[dach(-0.5), 4.5], [dach(0), 4.66], [dach(0), 5.2], [dach(-0.4), 5.26]], donutdach, { smooth: 0.5, bottom: true });
  F.box(cx + 5.3, 0.2, cz + 3.4, 0.42, 4.4, 0.42, FASSADE.weiss, { skip: 'tb' });
  F.box(cx - 5.3, 0.2, cz + 3.4, 0.42, 4.4, 0.42, FASSADE.weiss, { skip: 'tb' });
  if (!lod) for (const u of [-3.6, 3.9]) F.cyl(cx + u, 0.22, cz + 4.5, 0.34, 0.38, 1.1, FASSADE.beton, { seg: 9 });
  // Der Donut steht hochkant auf dem Dach, leicht zur Straße gedreht, zwischen zwei weißen Pfosten
  const [R, r] = [3.85, 1.95];
  b.at(cx, 5.1 + R + r - 0.1, cz - 0.4, 0.3, () => {
    b.organisch(() => b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, R, r, donutteig, { seg: lod ? 22 : 40, tube: lod ? 10 : 18 })), true);
    // Beulen im Teig, nur wenige Zentimeter hoch
    if (!lod) for (let i = 0; i < 230; i++) {
      const [a, t] = [zufall(i, 3) * 2 * PI, (zufall(i, 7) - 0.5) * 1.5 * PI];
      const [q, g] = [R + (r - 0.16) * cos(t) * (zufall(i, 5) < 0.6 ? 1 : -1), 0.21 + 0.03 * zufall(i, 11)];
      b.xf([cos(a) * q, sin(a) * q, (r - 0.16) * sin(t)], [0, 0, 0], 1, () => F.ball(0, 0, 0, g, mix(donutteig, zufall(i, 13) < 0.5 ? HOLZ.honig : FASSADE.sandstein, 0.35), { ws: 5, hs: 3 }));
    }
    beide(s => F.box(s * 4.5, -R - r - 0.1, -0.2, 0.55, 2.6, 0.55, FASSADE.weiss, { skip: 'b' }));
    F.rod([-4.5, -R - r + 1.6, -0.6], [4.5, -R - r + 1.6, -0.6], 0.16, FASSADE.weiss, { seg: 5 });
  });
  // Links die bunt gestreifte Mauer und der gelb-rote Schuppen, dahinter zwei dunkle Nadelbäume
  for (const [y, h, f] of [[0, 0.5, BLUMEN.rot], [0.5, 0.34, BLUMEN.gelb], [0.84, 0.34, HAFEN.stahlblau], [1.18, 0.3, BLUMEN.rot]]) F.box(-9.6, y, -9.2, 7.8, h, 0.4, f, { skip: 'b' });
  for (const [y, h, f] of [[0, 0.5, BLUMEN.rot], [0.5, 0.34, BLUMEN.gelb], [0.84, 0.34, HAFEN.stahlblau], [1.18, 0.3, BLUMEN.rot]]) F.box(10.9, y, -9.2, 5.4, h, 0.4, f, { skip: 'b' });
  F.box(-7.4, 0, -10.9, 3, 3.2, 2.6, BLUMEN.gelb, { skip: 'tb' }); F.box(-7.4, 3.2, -10.9, 3.5, 0.34, 3.1, BLUMEN.rot, { bottom: true }); F.box(-7.4, 0, -9.58, 1.1, 2.3, 0.08, HAFEN.stahlblau, { skip: 'kb' });
  for (const [x, zz, h, w] of [[-10.6, -12, 12.5, 1.9], [9.6, -12.2, 9.6, 1.6]]) b.organisch(() => {
    F.cyl(x, 0, zz, 0.26, 0.2, 2, P.trunk, { seg: 6 });
    for (let i = 0; i < (lod ? 3 : 7); i++) { const n = lod ? 3 : 7; F.cyl(x + (zufall(i, 2) - 0.5) * 0.3, 1.4 + i * (h - 2) / n, zz, w * (1 - 0.86 * i / n), w * (i === n - 1 ? 0.03 : 0.5 * (1 - (i + 1) / n) + 0.06), (h - 1.4) / n * (i === n - 1 ? 1 : 1.2), mix(P.conifer[1], P.conifer[0], i / n), { seg: lod ? 6 : 9, bottom: true }); }
  }, true);
  for (const [x, zz, g] of [[-12.4, -6.9, 0.9], [-10.8, -7.3, 0.7], [12.4, -7, 0.8]]) busch(b, x, g * 0.55, zz, g);
}));

// ==== Seilet, Molde =======================================================================================================================
const segelglas = mix(P.glass, P.glassDark, 0.38);
const sprosse = mix(FASSADE.alu, P.glassDark, 0.25);
const stadionweiss = mix(FASSADE.nebel, FASSADE.weiss, 0.4);
const stadiondach = mix(DECKE.anthrazit, DECKE.zinn, 0.35);
const fjord = mix(UFER.glas, P.water, 0.25);
const ufersteine = mix(STEIN.grauwacke, STEIN.bruch, 0.4);

export const seiletMolde = davorFrei(teil(46, 18, 46.8, b => {
  const { F, G, W, lod } = b;
  // Vorn der Fjord hinter einer niedrigen Kaimauer
  const [kai, pegel] = [0.62, 0.36];
  F.box(0, 0, -0.4, 45.6, kai, 0.8, FASSADE.beton, { skip: 'b' });
  beide(s => F.box(s * 22.4, 0, -2.9, 0.8, kai, 4.2, FASSADE.beton, { skip: 'bfk' }));
  F.box(0, 0, -2.9, 44, 0.08, 4.2, mix(fjord, P.ink, 0.4), { skip: 'bfklr' });
  W.poolRect(0, pegel, -2.9, 44, 4.2, fjord, { rings: 0.08 });
  // Das Ufer: aufgeschüttete Blöcke, darüber der Rasen
  F.box(0, 0, -11.4, 45.6, 1.1, 12.8, ufersteine, { skip: 'b' });
  b.organisch(() => { F.box(13.2, 1.06, -7.1, 18.6, 0.3, 3.2, P.grass[1], { skip: 'b' }); F.box(-18.8, 1.06, -7.1, 7.6, 0.3, 3.2, P.grass[1], { skip: 'b' }); }, RINDE);
  for (let i = 0; i < (lod ? 16 : 34); i++) { const x = -21.8 + i * 43.6 / (lod ? 15 : 33); if (x < -13.6 || x > 8.4) findling(b, [x, 0.5 + 0.35 * zufall(i, 4), -5 - 0.25 * zufall(i, 6)], 0.62 + 0.3 * zufall(i, 2), mix(ufersteine, zufall(i, 8) < 0.5 ? STEIN.schiefer : STEIN.gelbsand, 0.3), i); }
  // Der Holzsteg vor dem Turm steht auf Pfählen im Wasser
  F.box(-2.6, 1.02, -4.6, 22.8, 0.3, 3.4, mix(HOLZ.schwarz, HOLZ.grau, 0.3), { bottom: true });
  for (let i = 0; i < (lod ? 6 : 12); i++) F.cyl(-13.4 + i * 21.6 / (lod ? 5 : 11), 0.06, -3.2, 0.17, 0.17, 1, HOLZ.teer, { seg: 6 });
  // Das Segel: links steigt die Kante über einem niedrigen Sockel schräg auf, rechts steht sie senkrecht, das Dach fällt nach rechts ab
  const y0 = 1.3;
  const [hinten, vorn] = [-14.6, -6];
  const links = y => -13.2 + 10.8 * max(0, y - 2.4) / 29.2;
  const rechts = 8;
  const first = x => 31.6 - 0.34 * (x + 2.4);
  const gestalt = [[rechts - 3, y0], [rechts - 3, y0 + first(rechts - 3)], [links(31.6), y0 + 31.6], [links(0), y0 + 2.4], [links(0), y0]];
  G.extrude(gestalt, hinten, vorn, segelglas, { caps: 'fb', g: [0.86, 1.12] });
  // Geschosse und Fugen vor dem Glas, dazwischen einzelne helle Zimmer
  for (let i = 1; i < (lod ? 8 : 16); i++) { const y = i * 31 / (lod ? 8 : 16); const a = links(y); const c = min(rechts - 3, (31.6 - y) / 0.34 - 2.8); if (c > a + 0.4) F.box((a + c) / 2, y0 + y, vorn + 0.03, c - a - 0.1, 0.13, 0.1, sprosse, { skip: 'k', bottom: true }); }
  for (let x = -11.5; x < rechts - 3.2; x += lod ? 3 : 1.5) F.box(x, y0, vorn + 0.02, 0.09, min(2.4 + (x + 13.1) * 29.2 / 10.8, first(x) - 0.2), 0.08, sprosse, { skip: 'kb' });
  for (let i = 0; i < 15; i++) for (let k = 0; k < 11; k++) { const [x, y] = [-11.1 + k * 1.5, 1.94 * i + 0.34]; if (x - 0.5 > links(y + 1.4) && x < rechts - 3.5 && y + 1.5 < first(x) && (!lod || zufall(i, k) < 0.4)) G.rect(x, y0 + y, vorn + 0.05, lod ? 0.6 : 0.42, 1.15, mix(segelglas, zufall(i, k) < 0.25 ? P.ink : P.glassDark, 0.6), { licht: zufall(k, i) < 0.5 }); }
  // Nach rechts läuft das Haus spitz auf den Mast zu. An der vorderen schrägen Seite liegen die Balkone vor dunklen Zimmern
  const [spitze, mitte] = [rechts - 0.4, (vorn + hinten) / 2];
  const keil = (e, x0 = rechts - 3.2) => [[x0, vorn + e], [rechts - 3 + e * 0.2, vorn + e], [spitze + e, mitte], [rechts - 3 + e * 0.2, hinten - e], [x0, hinten - e]];
  const dachhoehe = d => x => y0 + first(x) + d;
  loft(F, [[keil(-0.02), y0], [keil(-0.02), dachhoehe(-0.06)]], mix(segelglas, FASSADE.stahl, 0.3), { top: false });
  const [schraeg, breite] = [Math.atan2(mitte - vorn, spitze - rechts + 3), Math.hypot(mitte - vorn, spitze - rechts + 3)];
  const etagen = lod ? 7 : 14;
  for (let i = 1; i <= etagen; i++) {
    const y = y0 + i * 28.2 / (etagen + 0.4) - 0.9;
    const [xv, xs] = [rechts - 1.9, spitze + 1];
    loft(F, [[[[rechts - 2.98, vorn], [xv, vorn], [xs, mitte], [spitze - 0.1, mitte]], y], [[[rechts - 2.98, vorn], [xv, vorn], [xs, mitte], [spitze - 0.1, mitte]], y + 0.16]], FASSADE.alu, { bottom: true });
    b.at((rechts - 3 + spitze) / 2, 0, (vorn + mitte) / 2, -schraeg, () => {
      G.rect(0, y + 0.18, 0.04, breite - 0.7, 1.45, dunkel, { licht: b.brennt(rechts, y) });
      if (!lod) for (const u of [-0.8, 0.8]) F.box(u, y + 0.16, 0.05, 0.1, 1.5, 0.06, FASSADE.alu, { skip: 'kb' });
    });
    b.at((rechts - 3 + spitze) / 2, 0, (hinten + mitte) / 2, PI + schraeg, () => F.box(0, y, 0.03, breite - 0.15, 0.13, 0.1, sprosse, { skip: 'k', bottom: true }));
    if (!lod) { F.rod([xv - 0.05, y + 1.05, vorn - 0.05], [xs - 0.06, y + 1.05, mitte], 0.04, FASSADE.alu, { seg: 4 }); F.rod([rechts - 3, y + 1.05, vorn - 0.05], [xv - 0.05, y + 1.05, vorn - 0.05], 0.04, FASSADE.alu, { seg: 4 }); for (const t of [0.02, 0.5, 0.98]) { const [x, z] = [xv + t * (xs - xv) - 0.06, vorn + t * (mitte - vorn) - 0.04]; F.box(x, y + 0.1, z, 0.06, 0.95, 0.06, FASSADE.alu, { skip: 'tb' }); } }
  }
  // Das Dach fällt zum Mast hin ab und steht ringsum wenig über
  const dachring = keil(0.16, links(31.6) - 0.2);
  b.dach(() => loft(F, [[dachring, dachhoehe(-0.03)], [dachring, dachhoehe(0.24)]], FASSADE.stahl, { bottom: true }), STOFFDACH);
  F.cyl(rechts + 1, 1, mitte, 0.36, 0.12, 45.7, FASSADE.weiss, { seg: lod ? 6 : 9 });
  for (const [y, w] of [[33, 1.9], [34.4, 1.7], [35.8, 1.4], [37.1, 1.1], [38.4, 0.8]]) F.box(rechts + 1 - w / 2, y, mitte, w, 0.12, 0.12, FASSADE.weiss, { bottom: true });
  // Links die niedrigen Flügel: ein graues Haus und der schräge Glasbau mit weißem Rahmen
  F.box(-12.5, 1, -11.5, 7, 5.2, 7, mix(FASSADE.zink, FASSADE.blech, 0.35), { skip: 'b' });
  F.box(-12.5, 6.2, -11.5, 7.3, 0.24, 7.3, FASSADE.alu, { bottom: true });
  for (let i = 0; i < 2; i++) b.glasband(-13.9, 2.1 + i * 2.1, -7.95, 3.6, 1, segelglas, 3);
  F.box(-19.2, 1, -12.6, 6.4, 6.4, 6.6, stadionweiss, { skip: 'b' });
  G.extrude([[-22.2, 1.2], [-16.5, 1.2], [-15.7, 7.3], [-22.2, 7.3]], -9.3, -8.7, mix(segelglas, FASSADE.frost, 0.25));
  for (let i = 0; i <= 5; i++) F.rod([-22.2 + i * 1.14, 1.2, -8.65], [-22.2 + i * 1.3, 7.3, -8.65], 0.06, FASSADE.weiss, { seg: 4 });
  for (const y of [1.15, 4.2, 7.2]) F.box(-19.1, y, -8.7, 6.4, 0.16, 0.24, FASSADE.weiss, { bottom: true });
  // Rechts, etwas weiter hinten, das Stadion: weiße Pfeiler, gewölbtes graues Dach, in der Mitte der hohe Rahmen
  const [s0, s1, sz] = [10.2, 22.6, -10.2];
  F.box((s0 + s1) / 2, 1, sz - 3.6, s1 - s0, 4.5, 6.4, stadionweiss, { skip: 'b' });
  for (let i = 0; i <= (lod ? 4 : 8); i++) F.box(s0 + 0.3 + i * (s1 - s0 - 0.6) / (lod ? 4 : 8), 1.3, sz + 0.1, 0.42, 4.3, 0.6, stadionweiss, { skip: 'b' });
  for (const y of [1.7, 3.9]) G.rect((s0 + s1) / 2, y, sz - 0.36, s1 - s0 - 0.4, 1.5, dunkel, { licht: y > 3 });
  F.box((s0 + s1) / 2, 5.3, sz - 0.1, s1 - s0 + 0.3, 0.4, 1.1, stadionweiss, { bottom: true });
  const bahn = lod ? 4 : 8;
  b.dach(() => b.at(s0 - 0.3, 0, sz, PI / 2, () => F.extrude([...Array.from({ length: bahn + 1 }, (_, i) => { const a = PI * i / bahn; return [3.3 - 4 * cos(a), 5.8 + 2.5 * sin(a)]; })], 0, s1 - s0 + 0.5, stadiondach)), STOFFDACH);
  const [mx, mh] = [18.2, 9.2];
  F.box(mx, 1, sz - 1.05, 3.9, mh - 1, 4.7, stadionweiss, { skip: 'b' });
  G.rect(mx, 1.4, sz + 1.32, 2.3, 6, dunkel, { licht: true });
  if (!lod) for (let i = 1; i < 4; i++) F.box(mx, 1.4 + i * 1.5, sz + 1.33, 2.3, 0.1, 0.08, FASSADE.stahl, { skip: 'k', bottom: true });
  for (const [x, z, g] of [[11.6, -7, 0.8], [15.2, -6.7, 0.6], [21.2, -7.2, 0.9], [-20.6, -6.9, 0.8]]) busch(b, x, 1.3 + g * 0.5, z, g);
}));

// ==== Santa Monica Pier ===================================================================================================================
const piergelb = mix(BLUMEN.gold, BLUMEN.orange, 0.25);
const pierblau = mix(HAFEN.marine, BLUMEN.blau, 0.35);
const pierlila = mix(BLUMEN.lila, BLUMEN.rosa, 0.25);
const pierholz = mix(HOLZ.schwarz, HOLZ.braun, 0.35);
const pierweiss = mix(FASSADE.weiss, P.tuenche[0], 0.5);

export const pierSantaMonica = davorFrei(teil(46, 18.4, 31, b => {
  // (etwas kleiner und nach rechts gerückt: Die linken Schirme der Gondeln standen 1,2 m über die Breite hinaus)
  b.xf([0.61, 0, 0], [0, 0, 0], 0.97, () => pier(b));
}));
function pier(b) {
  const { F, G, L, lod } = b;
  // Der Strand, darüber der Pier auf dunklen Pfählen
  b.organisch(() => { F.box(0, 0, -2.1, 45.8, 0.3, 4.2, UFER.sand, { skip: 'b' }); F.box(0, 0, -10.6, 45.7, 0.2, 13, mix(UFER.sand, STEIN.bruch, 0.55), { skip: 'bf' }); }, RINDE);
  const deck = 3.8;
  F.box(0, deck - 0.5, -10.6, 45.8, 0.5, 14, pierholz, { bottom: true });
  F.box(0, deck - 1, -3.9, 45.8, 0.5, 0.4, mix(pierholz, P.ink, 0.35), { bottom: true });
  for (const z of lod ? [-4.1, -12] : [-4.1, -8.6, -13.4]) for (let i = 0; i < (lod ? 12 : 20); i++) F.cyl(-22 + i * 44 / (lod ? 11 : 19), 0.1, z, 0.24, 0.22, deck - 0.6, mix(pierholz, P.ink, 0.25), { seg: lod ? 4 : 6 });
  F.box(0, 0.1, -17.3, 45.8, deck - 0.6, 0.2, mix(pierholz, P.ink, 0.5), { skip: 'b' });
  // rechts die rötliche Bretterwand mit der Treppe zum Strand
  F.box(15.4, 0.1, -3.7, 14.8, deck - 0.15, 0.5, mix(HOLZ.laerche, HOLZ.falun, 0.35), { skip: 'b' });
  const stufen = lod ? 5 : 11;
  for (let i = 0; i < stufen; i++) F.box(12.6 + (i + 0.5) * 5.4 / stufen, 0.2, -2.8, 5.4 / stufen, (deck - 0.25) * (1 - i / stufen), 1.3, FASSADE.beton, { skip: 'b' });
  if (!lod) { F.rod([12.7, deck + 1, -2.2], [18, 1.35, -2.2], 0.05, FASSADE.zink, { seg: 4 }); for (let i = 0; i < 6; i++) F.box(12.8 + i * 1.02, 0.28, -2.2, 0.07, deck + 0.68 - i * 0.664, 0.07, FASSADE.zink, { skip: 'tb' }); }
  const gelaender = (a, c) => { F.box((a + c) / 2, deck + 1, -3.75, c - a, 0.1, 0.12, pierholz, { bottom: true }); F.box((a + c) / 2, deck + 0.5, -3.75, c - a, 0.07, 0.07, pierholz, { bottom: true }); for (let x = a; x <= c + 0.01; x += (c - a) / Math.round((c - a) / 2)) F.box(x, deck, -3.75, 0.13, 1.05, 0.13, pierholz, { skip: 'b' }); };
  if (!lod) { gelaender(-22.8, 12.3); gelaender(13.8, 22.8); }
  // Das Riesenrad: doppelter weißer Kranz, viele dünne Speichen, abwechselnd rote und gelbe Gondeln unter dunklen Schirmen
  const [rx, ry, rz, R] = [-11.4, deck + 14, -12.4, 12];
  b.at(rx, ry, rz, 0, () => {
    const m = lod ? 10 : 20;
    beide(k => {
      b.xf([0, 0, k * 0.95], [PI / 2, 0, 0], 1, () => { F.torus(0, 0, 0, R, lod ? 0.17 : 0.13, pierweiss, { seg: lod ? 24 : 48, tube: 4 }); if (!lod) F.torus(0, 0, 0, R - 1.1, 0.07, pierweiss, { seg: 40, tube: 3 }); });
      for (let i = 0; i < m; i++) { const a = i * 2 * PI / m; F.rod([cos(a) * 0.9, sin(a) * 0.9, k * 1.25], [cos(a) * R, sin(a) * R, k * 0.95], lod ? 0.1 : 0.06, pierweiss, { seg: 3 }); }
      // Stützen wie ein großes A
      beide(s => F.rod([0, 0, k * 1.9], [s * 5.4, 0.1 - 14, k * 2.6], 0.34, pierweiss, { seg: 6 }));
      F.box(0, -9, k * 2.25, 7, 0.35, 0.35, pierweiss, { bottom: true });
    });
    b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => F.cyl(0, -2.1, 0, 1.15, 1.15, 4.2, pierweiss, { seg: lod ? 8 : 14, top: true, bottom: true }));
    b.xf([0, 0, 2.12], [PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 1.7, 1.7, 0.12, mix(FASSADE.frost, pierblau, 0.3), { seg: lod ? 8 : 16, top: true, bottom: true }));
    for (let i = 0; i < 20; i++) {
      const a = (i + 0.5) * 2 * PI / 20;
      const [x, y] = [cos(a) * R, sin(a) * R];
      const farbe = i % 2 ? BLUMEN.rot : BLUMEN.gelb;
      F.cyl(x, y - 1.35, 0, 0.5, 0.78, 0.62, farbe, { seg: lod ? 5 : 8, bottom: true, top: true });
      F.cyl(x, y - 0.2, 0, 0.9, 0.1, 0.42, mix(farbe, P.ink, 0.62), { seg: lod ? 5 : 8, bottom: true });
      if (!lod) { F.rod([x, y - 0.8, 0], [x, y + 0.1, 0], 0.05, pierweiss, { seg: 4 }); F.rod([x, y, -0.95], [x, y, 0.95], 0.05, pierweiss, { seg: 4 }); }
      if (!lod || i % 2) L.ball(cos(a) * (R + 0.02), sin(a) * (R + 0.02), 1.12, 0.12, FASSADE.licht, { ws: 4, hs: 2, flat: true });
    }
  });
  // Die Achterbahn: gelbe Schienen auf weißen Stützen, vorn der Aufzug, die Kuppen, dann zwei Lagen Kurven
  const weg = [[-3.4, 5.4, -6.4], [-0.6, 10.6, -6.4], [2.2, 15.8, -6.4], [4.6, 20.4, -6.4], [6, 21.6, -6.4], [7.3, 20.6, -6.4], [9.4, 17.4, -6.4], [11.6, 17.5, -6.4], [13.6, 20, -6.4], [15.6, 20.9, -6.5], [18, 20.6, -6.7], [20.4, 19.8, -7.8], [21.7, 18.7, -10.4], [20.6, 17.5, -13.2], [17.6, 16.6, -14.4], [14, 16.9, -13.6], [12.2, 16, -11.4], [13.2, 14.8, -9.2], [16.2, 13.9, -8.6], [19, 13, -9.6], [19.8, 12, -12], [17.4, 10.8, -14.2], [13, 10, -14.8], [8.6, 10.8, -14.8], [4.4, 9.6, -14.6], [0.4, 7.6, -13.2], [-1.6, 6.2, -10.4], [-3.4, 5.4, -7.6]];
  const kurve = t => { const i = min(weg.length - 2, Math.floor(t)); const u = t - i; const [p, q, r, s] = [weg[max(0, i - 1)], weg[i], weg[i + 1], weg[min(weg.length - 1, i + 2)]]; return [0, 1, 2].map(k => 0.5 * (2 * q[k] + (r[k] - p[k]) * u + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * u * u + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * u ** 3)); };
  const teile = (weg.length - 1) * (lod ? 1 : 3);
  const bahn = Array.from({ length: teile + 1 }, (_, i) => kurve(i * (weg.length - 1) / teile));
  const quer = i => { const [a, c] = [bahn[max(0, i - 1)], bahn[min(teile, i + 1)]]; const l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1; return [(c[2] - a[2]) / l, -(c[0] - a[0]) / l]; };
  for (let i = 0; i < teile; i++) {
    const [a, c] = [bahn[i], bahn[i + 1]];
    const [[ux, uz], [vx, vz]] = [quer(i), quer(i + 1)];
    const hub = i * (weg.length - 1) / teile < 3.4;
    F.rod(a, c, lod ? 0.3 : 0.2, hub ? pierweiss : piergelb, { seg: lod ? 4 : 5 });
    if (lod) continue;
    beide(s => F.rod([a[0] + s * ux * 0.55, a[1] + 0.42, a[2] + s * uz * 0.55], [c[0] + s * vx * 0.55, c[1] + 0.42, c[2] + s * vz * 0.55], 0.1, piergelb, { seg: 4 }));
    if (hub) beide(s => { const p = (q, x, z, h) => [q[0] + s * x * 0.95, q[1] + h, q[2] + s * z * 0.95]; F.rod(p(a, ux, uz, 1.25), p(c, vx, vz, 1.25), 0.07, pierweiss, { seg: 4 }); F.rod(p(a, ux, uz, -0.35), p(c, vx, vz, -0.35), 0.1, pierweiss, { seg: 4 }); F.rod(p(a, ux, uz, -0.35), p(a, ux, uz, 1.25), 0.05, pierweiss, { seg: 3 }); F.rod(p(a, ux, uz, -0.35), p(c, vx, vz, 1.25), 0.04, pierweiss, { seg: 3 }); });
    F.rod([a[0] - ux * 0.55, a[1] + 0.42, a[2] - uz * 0.55], [a[0], a[1], a[2]], 0.07, piergelb, { seg: 3 }); F.rod([a[0] + ux * 0.55, a[1] + 0.42, a[2] + uz * 0.55], [a[0], a[1], a[2]], 0.07, piergelb, { seg: 3 });
  }
  const sockel = [pierlila, piergelb, HAFEN.tannengruen, pierblau];
  for (const [i, t] of [2, 4.6, 6, 7.6, 9.4, 11.4, 13.4, 15.4, 17.4, 19.6, 21.4, 23.4].entries()) {
    const [x, y, z] = kurve(t);
    F.cyl(x, deck, z, 0.3, 0.3, y - deck - 0.1, pierweiss, { seg: lod ? 5 : 8 });
    F.cyl(x, deck, z, 0.36, 0.36, 3.4, sockel[i % 4], { seg: lod ? 5 : 8, top: true });
  }
  // Der Aufzug ruht auf einem Bock mit Kreuzstreben
  beide(s => F.rod([5.8 + s * 0.3, 21, -6.4 + s * 0.2], [5.8 + s * 1.5, deck, -6.4 + s * 1.2], 0.2, pierweiss, { seg: 5 }));
  F.rod([5.8, 21.6, -6.4], [5.8, 25, -6.4], 0.06, pierweiss, { seg: 4 });
  // Buden: links die blaue Halle unter dem hellen Solardach, in der Mitte lila Segel, rechts blaue Stände
  F.box(-13.8, deck, -6.9, 8.4, 3.9, 4, pierblau, { skip: 'b' });
  F.box(-13.8, deck + 3.88, -6.9, 8.8, 0.2, 4.4, mix(pierblau, P.ink, 0.3), { bottom: true });
  b.dach(() => F.extrude([[-16.8, deck + 5], [-8, deck + 7.2], [-8, deck + 7.45], [-16.8, deck + 5.25]], -8.6, -5.2, FASSADE.alu), STOFFDACH);
  for (const [x, h] of [[-16.4, 1.05], [-8.5, 7]]) for (const z of [-8.2, -5.6]) F.box(x, x < -10 ? deck + 4 : deck, z, 0.16, h, 0.16, pierweiss, { skip: 'b' });
  b.at(-13.8, 0, -4.9, 0, () => { for (const u of [-2.9, 0, 2.9]) { F.box(u, deck + 0.9, 0.02, 2.2, 1.7, 0.08, pierweiss, { skip: 'k', bottom: true }); G.rect(u, deck + 1.05, 0.08, 1.9, 1.4, dunkel, { licht: true }); F.quad([u - 1.3, deck + 2.6, 0.95], [u + 1.3, deck + 2.6, 0.95], [u + 1.3, deck + 3.2, 0.02], [u - 1.3, deck + 3.2, 0.02], u ? BLUMEN.gelb : BLUMEN.rot, { beide: true }); } });
  for (const [x, z, w, f] of [[9, -8.8, 5, pierlila], [13.4, -9.6, 4.6, mix(pierlila, FASSADE.weiss, 0.25)]]) {
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.rod([x + a * w / 2, deck, z + c * 1.7], [x + a * w / 2, deck + 3.1, z + c * 1.7], 0.08, pierweiss, { seg: 4 });
    const s = [x, deck + 4.7, z]; const E = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, c]) => [x + a * (w / 2 + 0.3), deck + 3, z + c * 2]);
    for (let i = 0; i < 4; i++) F.tri(E[i], E[(i + 1) % 4], s, f, { beide: true });
  }
  F.box(18.6, deck, -6.6, 6.6, 2.7, 3, mix(HAFEN.seeblau, pierblau, 0.3), { skip: 'b' });
  b.dach(() => F.frust(18.6, deck + 2.7, -6.6, 7.2, 3.6, 6.4, 0.3, 1.5, mix(HAFEN.tuerkis, DECKE.kupfer, 0.5)));
  b.at(18.6, 0, -5.1, 0, () => { for (const u of [-2, 0, 2]) G.rect(u, deck + 0.9, 0.05, 1.5, 1.3, dunkel, { licht: u !== 0 }); });
  F.box(-2, deck, -5.6, 3.4, 2.2, 2, BLUMEN.rot, { skip: 'b' }); F.box(-2, deck + 2.2, -5.6, 3.8, 0.2, 2.5, pierweiss, { bottom: true }); G.rect(-2, deck + 0.9, -4.55, 2.4, 1, dunkel, { licht: true });
  // Der blaue Fallturm vor dem Rad (auf dessen Ebene lief die Felge mitten hindurch)
  F.box(-20.9, deck, -8.7, 1.1, 15.2, 1.1, pierblau, { skip: 'b' });
  F.box(-20.9, deck + 15.2, -8.7, 1.7, 1.5, 1.7, BLUMEN.gelb, { bottom: true });
  F.box(-20.9, deck + 9.6, -8.7, 2.9, 0.9, 2.9, mix(pierblau, P.ink, 0.3), { bottom: true });
  // Laternen am Geländer
  for (const x of [-21.6, -6, 7.6, 21.8]) { F.cyl(x, deck, -4.3, 0.09, 0.07, 4.3, LACK.graphit, { seg: 5 }); L.ball(x, deck + 4.4, -4.3, 0.24, FASSADE.licht, { ws: 6, hs: 4 }); }
}
