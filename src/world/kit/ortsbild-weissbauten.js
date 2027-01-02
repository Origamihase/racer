// Fünf weiße Burgen und Kirchen nach ihren Fotos (#680, Runde 8): die Kurfürstliche Burg in Eltville, die Wasserburg Rückingen in Erlensee,
// die Kirche neben dem Heimatmuseum in Fränkisch-Crumbach, St. Burkard in Geiselwind und die Dorfkirche von Haverslev. Bis zum 2.1.2027
// standen dort Turm, Torbogen, Kirchenschiff und Giebelhaus aus dem Baukasten. Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt
// wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BRUCHSTEIN, QUADER, RINDE } from '../../curve.js';
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { acht, bogen, bogenfries, ecksteine, golduhr, seiten, vier } from './ortsbild-turmkirchen.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { atan2, cos, sin, hypot, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const laden = mix(HOLZ.dunkel, P.ink, 0.45);

/** Rechteckiges Fenster in einem breiten Gewände, das etwas vorsteht. Ab 1,8 m Höhe teilt ein Kreuz die Scheibe. */
function gewaendefenster(b, x, y, w, h, farbe, rand = 0.17) {
  const { F, G, lod } = b;
  F.box(x, y - rand, 0.03, w + 2 * rand, h + 2 * rand, 0.14, farbe, { skip: 'k', bottom: true });
  const an = b.brennt(x, y);
  (an ? G : F).rect(x, y, 0.115, w, h, dunkel, { licht: an });
  if (lod || h < 1.8) return;
  F.box(x, y, 0.12, 0.09, h, 0.05, farbe, { skip: 'kb' });
  F.box(x, y + h * 0.58, 0.12, w, 0.09, 0.05, farbe, { skip: 'k', bottom: true });
}
/** Giebelscheiben an beiden Enden eines Satteldachs, dessen First längs x läuft. */
const giebelscheiben = (b, x0, x1, zm, halb, traufe, first, farbe) => { for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, zm, s * PI / 2, () => b.F.extrude([[-halb, traufe - 0.1], [halb, traufe - 0.1], [0, first - 0.3]], -0.3, 0, farbe, { caps: 'f' })); };
/** Kugel und Stange auf einer Turmspitze. */
function knauf(b, x, y, z, h, farbe = LACK.graphit) {
  b.F.rod([x, y - 0.3, z], [x, y + h, z], 0.05, farbe, { seg: 4 });
  b.F.ball(x, y + h * 0.28, z, 0.22, farbe, { ws: 6, hs: 5 });
}

// ==== Kurfürstliche Burg, Eltville ========================================================================================================
const burgweiss = mix(FASSADE.weiss, PUTZ.weiss[0], 0.5);
const burgrot = mix(STEIN.rotsand, HOLZ.falun, 0.62);
const burgschiefer = mix(mix(DECKE.schiefer, DECKE.pech, 0.55), P.ink, 0.12);
const rheinmauer = mix(STEIN.gelbsand, STEIN.bruch, 0.34);

export const burgEltville = davorFrei(teil(32, 17.8, 39, b => {
  const { F, lod } = b;
  const [tx, tz, halb] = [7, -9.2, 4.7];
  b.organisch(() => F.box(0, 0, -9.2, 31.8, 0.3, 16.6, P.grass[1], { skip: 'b' }), RINDE);
  // Der Wohnturm, oben kragt das letzte Geschoss auf einem Fries aus roten Bögen vor
  F.box(tx, 0, tz, 2 * halb, 25.6, 2 * halb, burgweiss, { skip: 'tb' });
  F.box(tx, 25.2, tz, 10, 2.5, 10, burgweiss, { skip: 't', bottom: true });
  F.box(tx, 25.34, tz, 10.18, 0.17, 10.18, laden, { bottom: true });
  b.at(tx, 0, tz, 0, () => {
    seiten(b, halb, i => {
      bogenfries(b, -halb, halb, 25.24, lod ? 5 : 8, burgrot, 0.27);
      const us = i === 1 ? [1.1] : [1.4];
      for (const u of us) for (const [y, h] of [[20.4, 2.3], [15.8, 2.6], [10.2, 2.8], [4.2, 2.5]]) gewaendefenster(b, u, y, 0.85, h, burgrot);
      if (i === 1) gewaendefenster(b, 1.1, 13.5, 0.85, 1.5, burgrot);
      b.at(0, 0, 0.3, 0, () => { for (const u of i === 1 ? [-1.5, -0.2, 1.1] : [-1.9, -0.1, 1.5]) F.rect(u, 26.15, 0.02, 0.6, 1.15, dunkel); });
    });
    b.dach(() => loft(F, [[vier(5.5, 0, 0), 27.56], [vier(5.5, 0, 0), 27.76], [vier(4.3, 0, 0), 29.7], [vier(0.06, 0, 0), 37.2]], burgschiefer, { smooth: 2, bottom: true, top: false }));
    knauf(b, 0, 37.2, 0, 1.6);
    // Zwei kleine rote Gauben und dazwischen der hohe graue Kamin
    for (const u of [-2.6, 1.3]) { F.box(u, 29.4, 3.3, 0.8, 1, 1.8, burgrot, { skip: 'kb' }); b.dach(() => F.extrude([[u - 0.6, 30.3], [u + 0.6, 30.3], [u, 31]], 2, 4.3, burgschiefer)); F.rect(u, 29.75, 4.22, 0.44, 0.6, dunkel); }
    F.box(-0.7, 28.4, 3.5, 0.9, 4.7, 0.8, mix(FASSADE.beton, DECKE.schindel, 0.4), { skip: 'b' });
    // Links vorn steigt der Treppenturm vom Boden auf, rechts sitzen zwei Ecktürmchen auf dem Fries
    b.at(-4.3, 0, 4.2, 0, () => {
      loft(F, [[acht(2, 0, 0), 0], [acht(2, 0, 0), 30.3]], burgweiss, { top: false });
      loft(F, [[acht(2.13, 0, 0), 25.9], [acht(2.13, 0, 0), 26.1]], laden, { bottom: true });
      loft(F, [[acht(2.12, 0, 0), 30.02], [acht(2.12, 0, 0), 30.24]], burgrot, { bottom: true });
      b.dach(() => loft(F, [[acht(2.45, 0, 0), 30.18], [acht(2.1, 0, 0), 30.7], [acht(0.06, 0, 0), 34]], burgschiefer, { smooth: 2, bottom: true, top: false }));
      knauf(b, 0, 34, 0, 0.7, mix(FASSADE.zink, FASSADE.weiss, 0.3));
      b.at(0, 0, 2, 0, () => { for (const y of [28, 24, 20.6, 17]) gewaendefenster(b, 0, y, 0.55, 1.15, burgrot, 0.14); bogen(b, 0, 10.6, 0.9, 2.2, burgrot, { licht: true }); });
      b.at(0, 0, 0, -PI / 2, () => b.at(0, 0, 2, 0, () => { for (const y of [22.2, 13.5]) gewaendefenster(b, 0, y, 0.55, 1.15, burgrot, 0.14); }));
    });
    beide(s => b.at(3.62, 0, s * 3.62, 0, () => {
      const r = 1.5;
      loft(F, [[acht(r, 0, 0), 25.3], [acht(r, 0, 0), 30.6]], burgweiss, { top: false, bottom: true });
      b.dach(() => loft(F, [[acht(r + 0.38, 0, 0), 30.54], [acht(r + 0.1, 0, 0), 31], [acht(0.06, 0, 0), 33.7]], burgschiefer, { smooth: 2, bottom: true, top: false }));
      knauf(b, 0, 33.7, 0, 0.6);
      for (const ry of s > 0 ? [0, PI / 2, -PI / 2] : [PI / 2, -PI / 2]) b.at(0, 0, 0, ry, () => b.at(0, 0, r, 0, () => { for (const y of ry < 0 ? [28.5] : [25.9, 28.5]) bogen(b, 0, y, 0.5, 1.35, burgrot, { spitz: true, rand: 0.16, licht: true }); }));
    }));
  });
  // Links die Reste der Ringmauer: ein vorgekragter Wehrgang auf Bögen, der halbrunde Turm und zwei schräge Strebepfeiler
  b.mauerwerk([rheinmauer], () => {
    F.box(-10.8, 0, -7.9, 9.6, 9.5, 1.3, rheinmauer, { skip: 'b' });
    F.box(-10.8, 7.1, -7.08, 9.6, 2.44, 0.34, rheinmauer, { bottom: true, skip: 'k' });
    b.at(-10.8, 0, -7.25, 0, () => bogenfries(b, -4.8, 4.2, 7.14, lod ? 4 : 7, rheinmauer, 0.32));
    loft(F, [[ngon(lod ? 8 : 14, 1.7, 0, 0, 0, -5.9, -6.9), 0], [ngon(lod ? 8 : 14, 1.7, 0, 0, 0, -5.9, -6.9), 7.2]], rheinmauer, { smooth: 0.7, top: false });
    loft(F, [[ngon(lod ? 8 : 14, 2.05, 0, 0, 0, -5.9, -6.9), 7.16], [ngon(lod ? 8 : 14, 2.05, 0, 0, 0, -5.9, -6.9), 9.9]], rheinmauer, { smooth: 0.7, bottom: true });
    F.box(-3, 0, -6.4, 1.8, 10.7, 4.2, rheinmauer, { skip: 'b' });
    b.at(-0.7, 0, 0, PI / 2, () => F.extrude([[2.9, 0], [3.3, 3.4], [5.6, 8.9], [8.4, 9.2], [8.4, 0]], -0.75, 0.75, rheinmauer));
    F.box(0.9, 0, -8.4, 3.2, 6.4, 1.2, rheinmauer, { skip: 'b' });
  }, BRUCHSTEIN);
  // Dahinter das lange dunkle Dach des Ostflügels
  F.box(-6.9, 0, -13.5, 17.6, 10.4, 7, burgweiss, { skip: 'tb' });
  giebelscheiben(b, -15.7, 1.9, -13.5, 3.5, 10.4, 14.4, burgweiss);
  langdach(b, -15.9, 2.1, -13.5, 3.5, 10.4, 14.4, burgschiefer, 0.4);
  // Vorn im Rosengarten die geschnittene Hecke
  b.organisch(() => { F.box(-10.6, 0.2, -2.6, 9.4, 1.9, 1.5, P.crown[2], { skip: 'b' }); F.box(-10.4, 0.2, -1.2, 7.6, 0.75, 0.8, P.crown[0], { skip: 'b' }); }, true);
  for (const [x, z, r] of [[-4.4, -2.6, 0.9], [-1.4, -2.3, 0.7], [10.8, -2.6, 0.9], [13.6, -4, 1.1]]) busch(b, x, 0.2 + r * 0.5, z, r);
}));

// ==== Wasserburg Rückingen, Erlensee ======================================================================================================
const rueckweiss = mix(FASSADE.weiss, FASSADE.kiesel, 0.3);
const rueckrot = mix(HOLZ.falun, FASSADE.dunkelrot, 0.35);
const rueckziegel = mix(mix(DECKE.braun, DECKE.dunkelrot, 0.3), DECKE.pech, 0.25);
const scheunendach = mix(DECKE.pech, HOLZ.schwarz, 0.45);
const hofmauer = mix(STEIN.bruch, FASSADE.muschel, 0.35);

export const wasserburgRueckingen = davorFrei(teil(31, 18, 13, b => {
  const { F, G, lod } = b;
  b.at(4.3, 0, 0, 0, () => {
    // Grundriss: vorn eine gerade Wand, rechts die große runde Ecke, dann die lange Seite nach hinten
    const [cx, cz, r, n] = [4.4, -7.3, 4.2, lod ? 4 : 9];
    const ring = e => [[-1 - e, cz + r + e], ...Array.from({ length: n + 1 }, (_, i) => { const a = i * PI / 2 / n; return [cx + (r + e) * sin(a), cz + (r + e) * cos(a)]; }), [9.5 + e, -17.3], [0.9 - e, -17.3]];
    const weich = { smooth: 0.8 };
    loft(F, [[ring(0.24), 0], [ring(0.02), 1]], rueckweiss, { ...weich, top: false });
    loft(F, [[ring(0.02), 1], [ring(0), 3.9]], rueckweiss, { ...weich, top: false });
    loft(F, [[ring(0.3), 3.72], [ring(0.3), 7.25]], rueckweiss, { ...weich, top: false, bottom: true });
    loft(F, [[ring(0.42), 6.86], [ring(0.42), 7.2]], rueckrot, { ...weich, top: false, bottom: true });
    // Der Fries aus weißen Bögen auf roten Kragsteinen läuft von der Vorderseite um die Ecke bis nach hinten
    const [sl, sr] = [hypot(9.5 - cx - r, 17.3 + cz), atan2(17.3 + cz, 9.5 - cx - r)];
    const stelle = s => {
      if (s < 4.2) return [cx - 4.2 + s, cz + r, 0];
      const t = (s - 4.2) / r;
      if (t < PI / 2) return [cx + r * sin(t), cz + r * cos(t), t];
      const u = s - 4.2 - r * PI / 2;
      return [cx + r + u * cos(sr), cz - u * sin(sr), PI / 2 - (PI / 2 - sr)];
    };
    const lang = 4.2 + r * PI / 2 + sl;
    const m = lod ? 10 : 19;
    for (let i = 0; i < m; i++) {
      const w = lang / m;
      const [x, z, a] = stelle((i + 0.5) * w);
      b.at(x, 0, z, a, () => bogenfries(b, -w / 2 - 0.02, w / 2 + 0.02, 3.76, 1, rueckweiss, 0.27));
      const [x1, z1, a1] = stelle(i * w + 0.02);
      b.at(x1, 0, z1, a1, () => F.box(0, 2.74, 0.15, 0.42, 0.34, 0.42, rueckrot, { skip: 'k', bottom: true }));
    }
    const wand = (s, vor, fn) => { const [x, z, a] = stelle(s); b.at(x + sin(a) * vor, 0, z + cos(a) * vor, a, fn); };
    // Vorn das große dunkle Fenster, unten das vergitterte und die Tafel, um die Ecke das kleine rote
    b.at(1.2, 0, cz + r + 0.3, 0, () => gewaendefenster(b, 0, 4.5, 1.2, 1.85, laden, 0.2));
    b.at(2.5, 0, cz + r + 0.02, 0, () => { bogen(b, 0, 1.25, 1.1, 1.05, null, { licht: true }); if (!lod) for (const u of [-0.3, 0, 0.3]) F.box(u, 1.25, 0.1, 0.05, 0.9, 0.04, LACK.graphit, { skip: 'kb' }); F.box(2, 1.35, 0.03, 0.85, 0.55, 0.07, LACK.graphit, { skip: 'k', bottom: true }); });
    wand(7.2, 0.02, () => bogen(b, 0, 1.7, 0.4, 0.75, rueckrot, { rand: 0.14 }));
    for (const [s, w, h, farbe] of [[15, 0.6, 1, laden], [17, 0.62, 1.35, rueckrot], [19, 0.7, 1.25, rueckrot]]) wand(s, 0.3, () => gewaendefenster(b, 0, 4.6, w, h, farbe, 0.14));
    // Ganz rechts stützt ein schräger Pfeiler die lange Wand
    wand(lang - 0.9, 0, () => b.at(0, 0, 0, -PI / 2, () => F.extrude([[-0.1, 0], [1.5, 0], [0.2, 4.3], [-0.1, 4.3]], -0.55, 0.55, mix(rueckweiss, FASSADE.beton, 0.5))));
    // Das Walmdach folgt der runden Ecke, sein First knickt vorn nach links ab
    const [A, B, C] = [[1.7, 11.9, -8.3], [4.9, 12.05, -7.8], [5.1, 11.5, -14.3]];
    b.dach(() => {
      loft(F, [[ring(0.78), 7.14], [ring(0.78), 7.32]], mix(rueckziegel, LACK.graphit, 0.4), { ...weich, top: false, bottom: true });
      const eck = ring(0.78).map(([x, z]) => [x, 7.3, z]);
      const q = [A, ...Array.from({ length: n + 1 }, () => B), C, C];
      for (let i = 0; i < eck.length; i++) {
        const j = (i + 1) % eck.length;
        if (q[i] === q[j]) F.tri(eck[i], eck[j], q[i], rueckziegel); else F.quad(eck[i], eck[j], q[j], q[i], rueckziegel);
      }
      F.tri(A, B, C, rueckziegel);
    });
    F.box(5.3, 10.6, -12, 0.75, 2, 0.75, DECKE.braun, { skip: 'b' });
    F.box(1.1, 8.5, -4.95, 0.85, 0.95, 1.5, rueckrot, { skip: 'kb' });
    F.rect(1.1, 8.75, -4.19, 0.5, 0.55, dunkel);
    b.dach(() => F.extrude([[0.5, 9.38], [1.7, 9.38], [1.1, 10.05]], -6.4, -4.05, rueckziegel));
    // Links die weiße Mauer mit dem Tor, oben hängt Efeu herunter
    F.box(-7.5, 0, -4, 4.4, 4.9, 0.8, rueckweiss, { skip: 'b' });
    F.box(-3.1, 0, -4.03, 4.4, 4.2, 0.74, rueckweiss, { skip: 'b' });
    b.at(-7.7, 0, -3.6, 0, () => {
      F.extrude(arch(0, 3.1, 0, 4.1, lod ? 6 : 12, true), 0, 0.12, rueckrot, { caps: 'f' });
      F.extrude(arch(0, 2.5, 0, 3.75, lod ? 6 : 12, true), 0.12, 0.14, laden, EBEN);
      if (!lod) for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) F.box(u, 0.05, 0.14, 0.05, u ? 2.5 : 3.5, 0.04, scheunendach, { skip: 'kb' });
      F.box(2.6, 1.6, 0.03, 0.6, 0.9, 0.12, LACK.graphit, { skip: 'k', bottom: true });
    });
    b.organisch(() => { for (const [x, y, g, k] of [[-5.4, 4.75, 0.75, 0.6], [-4.3, 4.1, 0.8, 0.7], [-3, 4.05, 0.85, 0.75], [-1.8, 4.4, 0.8, 1.1], [-1.25, 5.6, 0.55, 1.5]]) F.ball(x, y, -3.75, g, P.crown[2], { sy: k, ws: lod ? 6 : 8, hs: lod ? 4 : 5 }); }, true);
    // Ganz links die niedrige Mauer aus Bruchstein, dahinter die Scheune mit dem dunklen Dach
    b.mauerwerk([hofmauer], () => { F.box(-14.5, 0, -4.3, 9.7, 2.1, 0.6, hofmauer, { skip: 'b' }); F.box(-11.6, 0, -12.2, 15, 4.2, 7, hofmauer, { skip: 'tb' }); giebelscheiben(b, -19.1, -4.1, -12.2, 3.5, 4.2, 8.3, hofmauer); }, BRUCHSTEIN);
    langdach(b, -19.3, -3.9, -12.2, 3.5, 4.2, 8.3, scheunendach, 0.45);
    // Drei Fahnenmasten ohne Fahnen
    for (const [x, h] of [[2.6, 9.6], [5, 8.9], [7.4, 8.2]]) { F.cyl(x, 0, -1.1, 0.075, 0.05, h, mix(FASSADE.zink, FASSADE.weiss, 0.5), { seg: 6 }); G.ball(x, h + 0.06, -1.1, 0.1, FASSADE.zink, { ws: 5, hs: 4 }); }
  });
}));

// ==== Evangelische Kirche und Heimatmuseum, Fränkisch-Crumbach ============================================================================
const crumbweiss = mix(FASSADE.weiss, FASSADE.frost, 0.35);
const crumbrot = mix(STEIN.rotsand, HOLZ.falun, 0.34);
const crumbziegel = mix(DECKE.hellrot, DECKE.rot, 0.45);
const museumsdach = mix(mix(DECKE.dunkelrot, DECKE.braun, 0.5), P.ink, 0.16);
const museumsstein = mix(STEIN.sandstein, FASSADE.kalk, 0.6);
const crumbschiefer = mix(DECKE.schiefer, DECKE.schieferhell, 0.35);

export const kircheFraenkischCrumbach = davorFrei(teil(37, 18.2, 27.4, b => {
  const { F, G, lod } = b;
  // Links vorn das Heimatmuseum unter seinem Zeltdach
  const [hx, hz, hw, hd, ht] = [-13.4, -6.6, 4.5, 4.3, 10.1];
  F.box(hx, 0, hz, 2 * hw, ht, 2 * hd, crumbweiss, { skip: 'tb' });
  F.box(hx, 0, hz, 2 * hw + 0.16, 3.9, 2 * hd + 0.16, mix(FASSADE.sand, FASSADE.kiesel, 0.45), { skip: 'b' });
  for (const [a, c] of [[-1, 1], [1, 1], [1, -1]]) ecksteine(b, hx + a * hw, hz + c * hd, 3.95, ht - 0.35, museumsstein, a, c);
  F.box(hx, ht - 0.35, hz, 2 * hw + 0.4, 0.34, 2 * hd + 0.4, museumsstein, { bottom: true });
  b.dach(() => {
    F.box(hx, ht - 0.03, hz, 2 * hw + 1, 0.2, 2 * hd + 1, museumsdach, { bottom: true });
    F.frust(hx, ht + 0.17, hz, 2 * hw + 1, 2 * hd + 1, 2 * hw - 1, 2 * hd - 1, 1.15, museumsdach);
    F.frust(hx, ht + 1.32, hz, 2 * hw - 1, 2 * hd - 1, 0.5, 0.5, 4.1, museumsdach);
  });
  b.mauerwerk([DECKE.rot], () => F.box(hx + 2.4, ht + 2, hz - 2.2, 0.7, 3.6, 0.7, DECKE.rot, { skip: 'b' }));
  b.at(hx, 0, hz + hd, 0, () => {
    for (const u of [-2.1, 2.1]) {
      b.win(u, 4.9, 1.5, 1.9, { frame: FASSADE.weiss, cross: 1 });
      // Oben sind die grauen Läden zu
      F.box(u, 7.7, 0.03, 2, 1.75, 0.12, mix(HOLZ.grau, FASSADE.kiesel, 0.35), { skip: 'k', bottom: true });
      if (!lod) { F.box(u, 7.7, 0.09, 0.08, 1.75, 0.05, laden, { skip: 'kb' }); for (let i = 1; i < 6; i++) F.box(u, 7.7 + i * 0.29, 0.085, 1.8, 0.05, 0.05, laden, { skip: 'k', bottom: true }); }
    }
    b.at(0, 0, 0.08, 0, () => {
      F.extrude(arch(-0.5, 2.5, 0, 2.95, lod ? 6 : 12), 0, 0.1, mix(crumbrot, museumsstein, 0.4), { caps: 'f' });
      G.extrude(arch(-0.5, 1.9, 0, 2.65, lod ? 6 : 12), 0.1, 0.12, dunkel, { ...EBEN, licht: true });
      // Die grünen Torflügel stehen offen
      beide(s => { F.box(-0.5 + s * 1.85, 0.05, 0.1, 1, 2.35, 0.08, LACK.tanne, { skip: 'kb' }); if (!lod) for (const y of [0.5, 1.9]) F.box(-0.5 + s * 1.85, y, 0.15, 0.9, 0.1, 0.05, mix(LACK.tanne, P.ink, 0.4), { skip: 'k', bottom: true }); });
      F.box(3.1, 1.5, 0.02, 1.15, 0.95, 0.1, crumbrot, { skip: 'k', bottom: true }); F.rect(3.1, 1.6, 0.08, 0.95, 0.75, FASSADE.weiss);
    });
  });
  b.at(hx + hw, 0, hz, PI / 2, () => { for (const u of [-2, 2]) for (const y of [4.9, 7.7]) b.win(u, y, 1.2, 1.7, { frame: FASSADE.weiss, cross: 1 }); });
  // Dahinter auf der Terrasse des Kirchhofs der Turm mit der spitzen Haube
  const y0 = 1.3;
  b.organisch(() => F.box(4.6, 0, -10.7, 27.2, y0, 14.6, P.grass[1], { skip: 'b' }), RINDE);
  const [tx, tz, th, tt] = [-5.6, -12.6, 2.4, 15.2];
  F.box(tx, 0, tz, 2 * th, tt, 2 * th, crumbweiss, { skip: 'tb' });
  for (const [a, c] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) ecksteine(b, tx + a * th, tz + c * th, y0, tt - 0.25, crumbrot, a, c);
  F.box(tx, tt - 0.3, tz, 2 * th + 0.3, 0.3, 2 * th + 0.3, crumbrot, { bottom: true });
  b.at(tx, 0, tz, 0, () => {
    seiten(b, th, i => {
      bogen(b, 0, 11, 1.05, 2.1, crumbrot, { rand: 0.2, laeden: 6 });
      if (!i) for (const y of [5.2, 7.8]) gewaendefenster(b, -0.4, y, 0.24, 0.7, crumbrot, 0.13);
      F.extrude(ngon(lod ? 10 : 16, 0.72, 0, 0, 0, 0, 13.85), 0, 0.12, LACK.kornblume, { caps: 'f' });
      golduhr(b, 0, 13.85, 0.68, 0.11);
    });
    b.dach(() => loft(F, [[vier(2.85, 0, 0), tt - 0.05], [vier(2.85, 0, 0), tt + 0.12], [acht(1.95, 0, 0), tt + 1.5], [acht(1.35, 0, 0), tt + 3.3], [acht(0.06, 0, 0), tt + 10.6]], crumbschiefer, { smooth: 2, bottom: true, top: false }));
    if (!lod) for (const ry of [0, PI / 2]) b.at(0, 0, 0, ry, () => { F.box(0, tt + 1.5, 1.75, 0.7, 0.7, 0.7, crumbschiefer, { skip: 'kb' }); F.rect(0, tt + 1.62, 2.12, 0.4, 0.44, dunkel); });
    knauf(b, 0, tt + 10.6, 0, 1.5);
    F.box(0, tt + 11.5, 0, 0.7, 0.08, 0.08, LACK.graphit, { bottom: true });
  });
  // Rechts das Schiff unter dem hellroten Ziegeldach, hohe Spitzbogenfenster in rotem Sandstein
  const [x0, x1, zm, halb, traufe, first] = [-3.3, 14.4, -12.4, 4.9, 8.6, 13.1];
  F.box((x0 + x1) / 2, 0, zm, x1 - x0, traufe, 2 * halb, crumbweiss, { skip: 'tb' });
  giebelscheiben(b, x0, x1, zm, halb, traufe, first, crumbweiss);
  langdach(b, x0 - 0.1, x1 + 0.3, zm, halb, traufe, first, crumbziegel, 0.45);
  for (const c of [-1, 1]) ecksteine(b, x1, zm + c * halb, y0, traufe - 0.3, crumbrot, 1, c);
  b.at(0, 0, zm + halb, 0, () => {
    for (const x of [-0.6, 3.5, 7.6, 11.7]) { bogen(b, x, y0 + 1.5, 1.1, 3.6, crumbrot, { spitz: true, rand: 0.26, licht: true }); if (!lod) F.box(x, y0 + 1.5, 0.1, 0.07, 3.2, 0.05, laden, { skip: 'kb' }); }
    F.box(0.9, traufe + 2.7, -2.9, 0.5, 0.4, 0.6, LACK.graphit, { skip: 'kb' });
  });
  // Ganz rechts schließt ein niedrigerer Chor mit drei Seiten an, auf dem Foto steht er hinter Bäumen
  const [ct, chor] = [7.4, [[x1 - 0.3, zm + 3.4], [x1 + 1.7, zm + 3.4], [x1 + 3.4, zm + 1.6], [x1 + 3.4, zm - 1.6], [x1 + 1.7, zm - 3.4], [x1 - 0.3, zm - 3.4]]];
  loft(F, [[chor, 0], [chor, ct]], crumbweiss, { top: false });
  b.dach(() => {
    const aus = chor.map(([x, z], i) => [x + [0, 0.25, 0.45, 0.45, 0.25, 0][i], ct - 0.02, z + [0.45, 0.45, 0.2, -0.2, -0.45, -0.45][i]]);
    const rand = aus.map(([x, , z]) => [x, z]);
    loft(F, [[rand, ct - 0.06], [rand, ct + 0.12]], crumbziegel, { top: false, bottom: true });
    const S = [x1 - 0.3, 11, zm];
    for (let i = 0; i < 5; i++) F.tri([aus[i][0], ct + 0.12, aus[i][2]], [aus[i + 1][0], ct + 0.12, aus[i + 1][2]], S, crumbziegel);
  });
  b.at(x1 + 3.4, 0, zm, PI / 2, () => bogen(b, 0, y0 + 1.5, 1, 3.1, crumbrot, { spitz: true, rand: 0.24, licht: true }));
  // Kirchhofmauer mit Zaun, in der Mitte führt eine Treppe hinauf
  for (const [a, c, h] of [[-8.7, -6.2, 2], [-4.6, -1.4, 2], [1.4, 18.2, 1.15]]) { F.box((a + c) / 2, 0, -3.1, c - a, h, 0.4, crumbweiss, { skip: 'b' }); F.box((a + c) / 2, h, -3.1, c - a + 0.1, 0.12, 0.54, museumsstein, { bottom: true }); }
  F.box(18.2, 0, -10.6, 0.4, 1.5, 15.2, crumbweiss, { skip: 'b' });
  F.box(18.2, 1.5, -10.6, 0.54, 0.12, 15.3, museumsstein, { bottom: true });
  F.box(-5.4, 0.1, -3.1, 1.5, 2.1, 0.1, LACK.taube, { skip: 'b' });
  for (let i = 0; i < 5; i++) F.box(0, 0, -1.9 - i * 0.32, 2.7, (i + 1) * y0 / 6, 0.33, museumsstein, { skip: 'bk' });
  if (!lod) { for (let x = 1.7; x < 18.1; x += 0.82) F.rod([x, 1.25, -3.1], [x, 2.15, -3.1], 0.03, LACK.graphit, { seg: 4 }); F.rod([1.5, 2.05, -3.1], [18.1, 2.05, -3.1], 0.035, LACK.graphit, { seg: 4 }); }
  for (const [x, z, r] of [[2.6, -5, 0.7], [6, -4.6, 0.8], [9.6, -4.8, 0.9], [13.4, -4.8, 1], [16.6, -5.6, 1.2], [-3.2, -5.2, 0.9]]) busch(b, x, y0 + r * 0.5, z, r);
  for (const [x, r] of [[5.2, 0.75], [14.6, 0.85]]) busch(b, x, r * 0.5, -1.6, r);
}));

// ==== St. Burkard, Geiselwind =============================================================================================================
const burkardweiss = mix(FASSADE.weiss, FASSADE.frost, 0.3);
const burkardgelb = mix(mix(LACK.sonne, STEIN.gelbsand, 0.3), STEIN.bruch, 0.16);
const burkardziegel = mix(mix(DECKE.dunkelrot, DECKE.rot, 0.35), DECKE.braun, 0.55);
const burkardschiefer = mix(DECKE.schiefer, DECKE.zinn, 0.4);
const burkardmauer = mix(STEIN.bruch, STEIN.gelbsand, 0.4);

export const stBurkardGeiselwind = davorFrei(teil(33, 18.4, 34, b => {
  const { F, lod } = b;
  // Die Kirche steht auf einer Terrasse, rundum eine Mauer aus Bruchstein, vorn führt die Treppe hinauf
  const y0 = 1.5;
  const mw = [[-16.3, 7.3], [10.5, 15.7]];
  b.mauerwerk([burkardmauer], () => {
    for (const [a, c] of mw) F.box((a + c) / 2, 0, -0.85, c - a, 2.25, 0.5, burkardmauer, { skip: 'b' });
    F.box(15.45, 0, -9.3, 0.5, 2.25, 16.4, burkardmauer, { skip: 'bk' });
    F.box(-16.05, 0, -9.3, 0.5, 2.25, 16.4, burkardmauer, { skip: 'bk' });
    beide(s => F.box(8.9 + s * 1.6, 0, -2, 0.4, 2.25, 1.9, burkardmauer, { skip: 'b' }));
  }, BRUCHSTEIN);
  for (const [a, c] of mw) F.box((a + c) / 2, 2.25, -0.85, c - a + 0.06, 0.12, 0.6, mix(burkardmauer, STEIN.schiefer, 0.5), { bottom: true });
  F.box(15.45, 2.24, -9.4, 0.6, 0.12, 16.5, mix(burkardmauer, STEIN.schiefer, 0.5), { bottom: true });
  F.box(-0.3, 0, -9.9, 31.2, y0, 15.4, STEIN.granit, { skip: 'b' });
  for (let i = 0; i < 7; i++) F.box(8.9, 0, -0.75 - i * 0.26, 2.8, (i + 1) * y0 / 8, 0.27, mix(STEIN.schiefer, STEIN.bruch, 0.5), { skip: 'bk' });
  b.at(0, y0, 0, 0, () => {
    // Das hohe Schiff: die lange Seite nach vorn, rechts der Giebel
    const [x0, x1, zm, halb, traufe, first] = [-13.4, 11.4, -8.7, 5.7, 7.6, 15.4];
    F.box((x0 + x1) / 2, 0, zm, x1 - x0, traufe, 2 * halb, burkardweiss, { skip: 'tb' });
    giebelscheiben(b, x0, x1, zm, halb, traufe, first, burkardweiss);
    F.box((x0 + x1) / 2, traufe - 0.62, zm, x1 - x0 - 0.1, 0.3, 2 * halb + 0.3, laden, { bottom: true });
    langdach(b, x0 - 0.15, x1 + 0.12, zm, halb, traufe, first, burkardziegel, 0.5);
    for (const [x, c] of [[x1, 1], [x1, -1], [x0, 1]]) ecksteine(b, x, zm + c * halb, 0, traufe - 0.7, burkardgelb, x > 0 ? 1 : -1, c);
    b.at(0, 0, zm + halb, 0, () => {
      for (const [x, w, y, h] of [[7.6, 1.25, 1.9, 4], [3, 1.25, 1.9, 4], [-4.6, 0.95, 2.1, 3.1], [-9.6, 0.95, 2.1, 3.1]]) { bogen(b, x, y, w, h, burkardgelb, { rand: 0.34, licht: true }); if (!lod) { F.box(x, y, 0.095, 0.06, h - 0.2, 0.05, LACK.graphit, { skip: 'kb' }); for (let i = 1; i < 4; i++) F.box(x, y + i * h * 0.22, 0.095, w - 0.06, 0.05, 0.05, LACK.graphit, { skip: 'k', bottom: true }); } }
      F.extrude(ngon(lod ? 10 : 16, 0.62, 0, 0, 0, -0.9, 5.3), 0, 0.07, burkardgelb, { caps: 'f' });
      F.extrude(ngon(lod ? 10 : 16, 0.4, 0, 0, 0, -0.9, 5.3), 0.08, 0.09, dunkel, EBEN);
      F.box(5.4, 0.5, 0.03, 0.85, 1.3, 0.1, burkardgelb, { skip: 'k', bottom: true });
      F.rod([x1 - 1.25, 0.1, 0.14], [x1 - 1.25, traufe - 0.4, 0.14], 0.07, LACK.graphit, { seg: 5 });
    });
    // Der Giebel: gelbe Bänder, zwei kleine Fenster, oben ein doppeltes unter seinem Bogen, unten das Portal
    b.at(x1, 0, zm, PI / 2, () => {
      const breit = y => halb * (1 - (y - traufe) / (first - traufe));
      F.box(0, traufe - 0.1, 0.04, 2 * halb - 0.3, 0.26, 0.24, burkardgelb, { skip: 'k', bottom: true });
      F.box(0, 11.35, 0.04, 2 * breit(11.7), 0.22, 0.22, burkardgelb, { skip: 'k', bottom: true });
      for (const u of [-1.9, 1.9]) gewaendefenster(b, u, 8.9, 0.46, 1.1, burkardgelb, 0.16);
      bogen(b, 0, 11.95, 0.78, 1.5, burkardgelb, { rand: 0.26 });
      if (!lod) F.box(0, 11.95, 0.1, 0.11, 1.25, 0.05, burkardgelb, { skip: 'kb' });
      const t = 0.9;
      beide(s => F.box(t + s * 1, 0, 0.1, 0.36, 2.9, 0.3, burkardgelb, { skip: 'kb' }));
      F.box(t, 2.85, 0.1, 2.8, 0.34, 0.42, burkardgelb, { skip: 'k', bottom: true });
      F.box(t, 0, 0.06, 1.66, 2.86, 0.12, burkardgelb, { skip: 'kb' });
      F.box(t, 0, 0.13, 1.3, 2.55, 0.06, HOLZ.braun, { skip: 'kb' });
      if (!lod) F.box(t, 0.1, 0.17, 0.06, 2.4, 0.05, laden, { skip: 'kb' });
      const k = lod ? 5 : 10;
      const bogenstueck = (r, h) => Array.from({ length: k + 1 }, (_, i) => { const a = PI * i / k; return [t + r * cos(a), 3.17 + h * sin(a)]; });
      F.extrude(bogenstueck(1.35, 1.25), 0, 0.3, burkardgelb, { caps: 'f' });
      F.extrude(bogenstueck(1.02, 0.95).map(([u, v]) => [u, v + 0.06]), 0.3, 0.32, burkardweiss, EBEN);
      F.box(t, 3.36, 0.32, 0.5, 0.58, 0.12, burkardgelb, { skip: 'k', bottom: true });
      F.box(-3.4, 1.3, 0.04, 1.3, 1, 0.1, mix(FASSADE.zink, FASSADE.weiss, 0.3), { skip: 'k', bottom: true });
    });
    // Auf dem First sitzt das Storchennest, daneben ein kleines Kreuz
    const nest = mix(HOLZ.schwarz, DECKE.schindel, 0.35);
    b.organisch(() => { F.ball(x1 - 1.5, first + 0.42, zm, 0.95, nest, { sy: 0.5, ws: lod ? 7 : 11, hs: lod ? 4 : 6 }); if (!lod) for (let i = 0; i < 12; i++) { const a = i * PI / 6; F.rod([x1 - 1.5 + cos(a) * 0.55, first + 0.35, zm + sin(a) * 0.55], [x1 - 1.5 + cos(a + 0.5) * 1.15, first + 0.7 + (i % 3) * 0.09, zm + sin(a + 0.5) * 1.15], 0.035, nest, { seg: 3 }); } }, false);
    F.rod([x1 - 0.2, first - 0.1, zm], [x1 - 0.2, first + 1.7, zm], 0.045, LACK.graphit, { seg: 4 });
    F.box(x1 - 0.2, first + 1.1, zm, 0.08, 0.08, 0.75, LACK.graphit, { bottom: true });
    // Dahinter der Turm mit der breiten Haube, der offenen Laterne und der langen Spitze
    const [tx, tz, th, tt] = [-7.8, -15, 2.65, 18.7];
    F.box(tx, 0, tz, 2 * th, tt, 2 * th, burkardweiss, { skip: 'tb' });
    F.box(tx, tt - 0.35, tz, 2 * th + 0.36, 0.36, 2 * th + 0.36, burkardgelb, { bottom: true });
    b.at(tx, tt, tz, 0, () => {
      b.at(0, -tt, 0, 0, () => seiten(b, th, () => bogen(b, 0, 15.3, 0.85, 1.9, burkardgelb, { rand: 0.24, laeden: 6 })));
      b.dach(() => loft(F, [[vier(3.05, 0, 0), -0.03], [vier(3, 0, 0), 0.3], [acht(2.95, 0, 0), 0.9], [acht(2.6, 0, 0), 1.75], [acht(1.9, 0, 0), 2.4], [acht(1.2, 0, 0), 2.75]], burkardschiefer, { smooth: lod ? 2 : 0.6, bottom: true }));
      loft(F, [[acht(1.05, 0, 0), 2.7], [acht(1.05, 0, 0), 4.75]], burkardschiefer, { top: false });
      for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * PI / 4, () => b.at(0, 0, 1.05, 0, () => F.extrude(arch(0, 0.5, 3.15, 1.3, lod ? 3 : 6), 0.02, 0.03, dunkel, EBEN)));
      loft(F, [[acht(1.32, 0, 0), 4.7], [acht(1.32, 0, 0), 4.9]], burkardgelb, { bottom: true });
      b.dach(() => loft(F, [[acht(1.45, 0, 0), 4.88], [acht(1.3, 0, 0), 5.3], [acht(0.85, 0, 0), 6], [acht(0.38, 0, 0), 6.5], [acht(0.3, 0, 0), 7], [acht(0.05, 0, 0), 9.9]], burkardschiefer, { smooth: lod ? 2 : 0.6, bottom: true }));
      F.ball(0, 10.1, 0, 0.26, P.gold, { ws: 7, hs: 5 });
      F.rod([0, 10, 0], [0, 12, 0], 0.06, LACK.graphit, { seg: 4 });
      F.box(0, 11.2, 0, 1.1, 0.1, 0.1, LACK.graphit, { bottom: true });
    });
  });
}));

// ==== Kirche von Haverslev, Himmerland ====================================================================================================
const haverweiss = mix(FASSADE.weiss, PUTZ.weiss[0], 0.6);
const haverziegel = mix(mix(DECKE.rot, DECKE.dunkelrot, 0.7), DECKE.braun, 0.15);
const porchziegel = mix(DECKE.hellrot, HOLZ.falun, 0.3);
const granitquader = mix(mix(STEIN.rotsand, STEIN.granit, 0.55), DECKE.schindel, 0.3);
const treppenrot = mix(HOLZ.falun, LACK.weinrot, 0.5);

export const kircheHaverslev = davorFrei(teil(33, 17.4, 19.4, b => {
  const { F, lod } = b;
  b.organisch(() => F.box(0, 0, -9, 32.4, 0.3, 16.2, P.grass[1], { skip: 'b' }), RINDE);
  const zm = -10.4;
  // Links der niedrige Chor, daneben das Schiff: unten Granitquader, unter der Traufe ein weißes Band
  for (const [x0, x1, halb, traufe, first] of [[-16, -8.5, 3.4, 4.5, 8], [-8.6, 4.2, 4.1, 5.3, 9.8]]) {
    const m = (x0 + x1) / 2;
    b.mauerwerk([granitquader], () => F.box(m, 0, zm, x1 - x0, traufe - 0.8, 2 * halb, granitquader, { skip: 'tb' }), QUADER);
    F.box(m, traufe - 0.82, zm, x1 - x0 + 0.06, 0.84, 2 * halb + 0.06, haverweiss, { skip: 't', bottom: true });
    b.at(x0, 0, zm, -PI / 2, () => F.extrude([[-halb, traufe - 0.1], [halb, traufe - 0.1], [0, first - 0.3]], -0.3, 0.03, haverweiss, { caps: 'f' }));
    langdach(b, x0 - 0.2, x1, zm, halb, traufe, first, haverziegel, 0.4);
  }
  for (const [x, z] of [[-12.6, zm + 3.4], [-6.9, zm + 4.1], [1.6, zm + 4.1]]) b.at(x, 0, z, 0, () => bogen(b, 0, 1.7, 0.75, 1.5, haverweiss, { rand: 0.24, licht: true }));
  // Vorn die weiße Vorhalle mit dem leuchtend roten Dach
  const [px, pz, ph] = [-3.2, -2.9, 2.6];
  F.extrude([[px - ph, 0], [px + ph, 0], [px + ph, 2.8], [px, 5.9], [px - ph, 2.8]], zm + 4, pz, haverweiss);
  b.gable(px, 2.8, (pz + zm + 4) / 2, 2 * ph, pz - zm - 4, 3.1, porchziegel, { axis: 'z', oe: 0.3, og: 0.08 });
  b.at(px, 0, pz, 0, () => {
    F.extrude(arch(0, 1.7, 0.02, 3.1, lod ? 5 : 10), 0.02, 0.03, mix(haverweiss, FASSADE.beton, 0.3), EBEN);
    F.extrude(arch(0, 1.1, 0.02, 2.2, lod ? 5 : 10), 0.045, 0.055, laden, EBEN);
    F.rect(0, 4.1, 0.03, 0.16, 0.75, dunkel);
  });
  // Rechts der schwere weiße Turm, sein First läuft in derselben Richtung wie der des Schiffs
  const [tx, tz, th, tt, tf] = [8.5, -9.9, 4.3, 13.2, 18.6];
  b.mauerwerk([granitquader], () => F.box(tx, 0, tz, 2 * th + 0.12, 1.7, 2 * th + 0.12, granitquader, { skip: 'b' }), QUADER);
  b.at(tx, 0, tz, PI / 2, () => F.extrude([[-th, 1.6], [th, 1.6], [th, tt], [0, tf], [-th, tt]], -th, th, haverweiss));
  langdach(b, tx - th - 0.1, tx + th + 0.1, tz, th, tt, tf, haverziegel, 0.22);
  const anker = (u, y) => F.box(u, y, 0.02, 0.09, 0.8, 0.08, LACK.graphit, { skip: 'k', bottom: true });
  b.at(tx, 0, tz + th, 0, () => {
    F.box(0.1, 9.75, 0.02, 1.5, 2.5, 0.06, mix(haverweiss, FASSADE.beton, 0.25), { skip: 'k', bottom: true });
    F.rect(0.1, 9.95, 0.06, 1.05, 2.1, dunkel);
    if (!lod) for (const [u, y] of [[-2.3, 9.2], [1.9, 9.4], [-1.9, 6.4], [1.7, 6.5], [1.9, 3.4]]) anker(u, y);
    // Die rote Holztreppe führt außen zur Tür im ersten Stock
    F.extrude(arch(-3, 0.95, 4.5, 1.9, lod ? 4 : 8), 0.02, 0.03, laden, EBEN);
    F.box(-3, 4.28, 0.72, 1.8, 0.16, 1.4, treppenrot, { skip: 'k', bottom: true });
    for (const [u, v] of [[-3.8, 1.34], [-2.2, 1.34]]) F.box(u, 0.3, v, 0.15, 5.1, 0.15, treppenrot, { skip: 'b' });
    for (const y of [4.95, 5.35]) { F.box(-3, y, 1.34, 1.7, 0.1, 0.08, treppenrot, { bottom: true }); F.box(-3.8, y, 0.7, 0.08, 0.1, 1.3, treppenrot, { bottom: true }); }
    for (const v of [0.35, 1.34]) { F.extrude([[-2.2, 4.44], [-2.2, 4.1], [1.5, 0.3], [1.85, 0.3]], v - 0.06, v + 0.06, treppenrot); F.extrude([[-2.2, 5.42], [-2.2, 5.28], [1.75, 1.22], [1.75, 1.36]], v - 0.04, v + 0.04, treppenrot); F.box(1.75, 0.3, v, 0.12, 1.04, 0.12, treppenrot, { skip: 'b' }); }
    const n = lod ? 6 : 12;
    for (let i = 1; i < n; i++) F.box(-2.2 + i * 3.85 / n, 4.34 - i * 4.02 / n, 0.85, 0.34, 0.07, 1.06, treppenrot, { bottom: true });
  });
  b.at(tx + th, 0, tz, PI / 2, () => {
    bogen(b, 0, 9.9, 0.75, 1.9, null, {});
    F.extrude(arch(0, 1.15, 9.7, 2.3, lod ? 5 : 10), 0, 0.03, mix(haverweiss, FASSADE.beton, 0.25), { caps: 'f' });
    if (lod) return;
    for (const [u, y] of [[-3.3, 12.4], [3.3, 12.4], [-2.4, 7.2], [0.9, 7.5], [2.6, 7], [-2.9, 4], [0.2, 4.4], [2.9, 3.7]]) anker(u, y);
    for (const u of [-1.3, 1.3]) F.rect(u, 14.6, 0.03, 0.34, 0.34, dunkel);
  });
  // Der Kirchhof: Säulenwacholder, geschnittene Kugeln und vorn die Mauer aus Feldsteinen
  b.organisch(() => {
    const nadel = (x, z, r, h, farbe) => F.ball(x, h * 0.48, z, r, farbe, { sy: h * 0.52 / r, ws: lod ? 6 : 9, hs: lod ? 5 : 8 });
    const [tief, hell] = [mix(P.conifer[1], P.ink, 0.25), mix(P.crown[3], LACK.sonne, 0.35)];
    for (const [x, z, r, h] of [[1.5, -4.2, 0.95, 7.2], [2.9, -4.5, 0.85, 6.3], [-15.2, -4.6, 0.55, 3.6], [-7.2, -4.2, 0.5, 3.1], [12, -3.6, 0.6, 3.6], [14.4, -6, 0.75, 4.6], [-0.2, -3, 0.42, 2.3]]) nadel(x, z, r, h, tief);
    nadel(1, -2.7, 0.8, 4, hell);
    for (const [x, z, r] of [[-12.4, -4.6, 0.85], [-10.6, -4, 0.7], [-14, -2.6, 0.8], [4.6, -2.8, 0.7], [13.6, -2.9, 0.85]]) F.ball(x, 0.2 + r * 0.5, z, r, P.crown[2], { sy: 0.85, ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
    for (const [x, z, r] of [[-8.6, -2.5, 1], [-6.6, -2.2, 0.85], [7.2, -2.4, 0.8], [9, -2.6, 0.65]]) F.ball(x, 0.2 + r * 0.4, z, r, hell, { sy: 0.75, ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
  }, true);
  const feld = mix(STEIN.feldstein, STEIN.granit, 0.4);
  b.mauerwerk([feld], () => { for (const [a, c] of [[-16.3, -4.9], [-1.5, 16.3]]) F.box((a + c) / 2, 0, -0.75, c - a, 0.95, 0.6, feld, { skip: 'b' }); }, BRUCHSTEIN);
}));
