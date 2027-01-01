// Vier Kirchen mit auffälligen Türmen nach ihren Fotos (#680, Runde 7): die Nikolaikirche mit dem Krönchen in Siegen, St. Gallus in Flörsheim
// am Main, die Alte Kirche neben dem Schloss in Romanshorn und die Liobakirche auf dem Petersberg bei Fulda. Bis zum 1.1.2027 standen dort
// Kirchenschiff und Turm aus dem Baukasten. Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil
// steht um x = 0, vorn ist +z.
import { BRUCHSTEIN, RINDE } from '../../curve.js';
import { DECKE, FASSADE, HAFEN, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { bruchstein, davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { loft, ngon, spire } from './wahrzeichen-formen.js';

const { abs, cos, sin, max, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const laden = mix(HOLZ.dunkel, P.ink, 0.45);
export const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);
/** Viereck, dessen acht Punkte zu denen von acht passen. */
export const vier = (r, x, z) => acht(1, 0, 0).map(([u, v]) => { const k = r / max(abs(u), abs(v)); return [x + u * k, z + v * k]; });
/** Dieselbe Ansicht auf drei Seiten eines Turms: vorn, rechts und links, jede halb Meter vor der Mitte. */
export const seiten = (b, halb, fn) => { for (const [i, ry] of [0, PI / 2, -PI / 2].entries()) b.at(0, 0, 0, ry, () => b.at(0, 0, halb, 0, () => fn(i))); };
/** Öffnung mit Bogen: Gewände, dahinter dunkles Glas oder (laeden) Schallläden. */
export function bogen(b, x, y, w, h, gewaende, { rand = 0.2, spitz = false, laeden = 0, licht = false, farbe = dunkel } = {}) {
  const { F, G, lod } = b;
  const k = lod ? 4 : 8;
  if (gewaende != null) F.extrude(arch(x, w + 2 * rand, y - rand * 0.8, h + rand * 1.8, k, spitz), 0, 0.07, gewaende, { caps: 'f' });
  // Alte Scheiben sind dunkel und spiegeln kaum. Nur wo nachts Licht brennt, steht Glas
  const an = licht && b.brennt(x, y);
  (an ? G : F).extrude(arch(x, w, y, h, k, spitz), 0.085, 0.09, laeden ? laden : farbe, { ...EBEN, licht: an });
  if (!lod) for (let i = 1; i < laeden; i++) F.box(x, y + i * (h - w * 0.45) / laeden, 0.09, w - 0.06, 0.07, 0.1, mix(laden, HOLZ.grau, 0.4), { skip: 'k', bottom: true });
}
/** Zifferblatt ohne Scheibe: goldener Ring, zwölf goldene Striche und zwei Zeiger vor dunklem Grund. */
export function golduhr(b, x, y, r, z = 0) {
  const { G, lod } = b;
  b.at(x, y, z, 0, () => {
    b.xf([0, 0, 0.03], [PI / 2, 0, 0], 1, () => G.torus(0, 0, 0, r * 0.94, r * 0.06, P.gold, { seg: lod ? 10 : 20, tube: lod ? 3 : 4 }));
    const strich = (a, r0, r1, t) => { const [s, c] = [sin(a), cos(a)]; G.quad([s * r0 - c * t, c * r0 + s * t, 0.05], [s * r0 + c * t, c * r0 - s * t, 0.05], [s * r1 + c * t, c * r1 - s * t, 0.05], [s * r1 - c * t, c * r1 + s * t, 0.05], P.gold); };
    for (let i = 0; i < 12; i += lod ? 3 : 1) strich(i * PI / 6, r * 0.6, r * 0.84, r * 0.07);
    strich(-PI / 3, 0, r * 0.42, r * 0.06);
    strich(PI / 3, 0, r * 0.58, r * 0.045);
  });
}
/** Ecksteine: an der Kante (x, z) wechseln lange und kurze Quader. */
function ecksteine(b, x, z, y0, y1, farbe, sx, sz) {
  if (b.lod) { b.F.box(x - sx * 0.28, y0, z - sz * 0.28, 0.66, y1 - y0, 0.66, farbe, { skip: 'tb' }); return; }
  const n = Math.round((y1 - y0) / 0.62);
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const [w, d] = i % 2 ? [0.95, 0.55] : [0.55, 0.95]; b.F.box(x + sx * (0.05 - w / 2), y0 + i * h, z + sz * (0.05 - d / 2), w, h - 0.05, d, farbe, { skip: 'b' }); }
}

// ==== Nikolaikirche, Siegen ===============================================================================================================
const siegenrot = mix(DECKE.hellrot, STEIN.rotsand, 0.3);
const siegenweiss = mix(FASSADE.weiss, P.tuenche[0], 0.4);
const siegenschiefer = mix(DECKE.schiefer, DECKE.pech, 0.35);
const braunschiefer = mix(DECKE.pech, P.ink, 0.35);
const kupfergruen = mix(DECKE.kupfer, DECKE.blechgruen, 0.35);

/** Rundbogenfries: unter dem Gesims hängen n Bögen, oben schließt die Farbe der Lisenen an. */
function bogenfries(b, x0, x1, oben, n, farbe) {
  const w = (x1 - x0) / n;
  const r = w * 0.4;
  const pts = [[x0, oben], [x0, oben - 0.72]];
  for (let i = 0; i < n; i++) {
    const m = x0 + (i + 0.5) * w;
    for (let k = 0, t = b.lod ? 2 : 6; k <= t; k++) pts.push([m - r * cos(k * PI / t), oben - 0.72 + r * 1.05 * sin(k * PI / t)]);
  }
  b.F.extrude([...pts, [x1, oben - 0.72], [x1, oben]], 0, 0.09, farbe, { caps: 'f' });
}

export const nikolaikircheSiegen = davorFrei(teil(32, 18.6, 46.8, b => {
  const { F, lod } = b;
  // Die Kirche steht auf einer Terrasse, zum Portal führen Stufen hinauf
  const y0 = 0.46;
  F.box(0, 0, -9.9, 31, y0, 17.2, STEIN.grauwacke, { skip: 'b' });
  F.box(0, 0, -0.95, 7.4, 0.24, 0.8, STEIN.granit, { skip: 'bk' });
  // Hinten das sechseckige Kirchenschiff mit seinem steilen Zeltdach
  const schiff = [[-11.2, -13.4], [-7, -9.2], [7, -9.2], [11.2, -13.4], [7.6, -18.1], [-7.6, -18.1]];
  const weiter = e => schiff.map(([x, z]) => [x * (1 + e / 10), -13.6 + (z + 13.6) * (1 + e / 5)]);
  loft(F, [[schiff, y0], [schiff, 12.9]], siegenweiss, { smooth: 0.2, top: false });
  loft(F, [[weiter(0.1), 12.35], [weiter(0.1), 12.8]], siegenrot, { smooth: 0.2, top: false, bottom: true });
  b.dach(() => { loft(F, [[weiter(0.5), 12.72], [weiter(0.5), 12.98]], siegenschiefer, { smooth: 0.2, top: false, bottom: true }); spire(F, weiter(0.5), 12.98, 25.6, siegenschiefer, { ax: 0, az: -13.6, smooth: 0.2 }); });
  F.ball(0, 25.7, -13.6, 0.3, LACK.graphit, { ws: 6, hs: 4 });
  // Schmale Fenster in den schrägen Seiten, davor die niedrigen Anbauten unter Schiefer
  beide(s => {
    b.at(s * 9.1, 0, -11.3, s * PI / 4, () => bogen(b, 0, y0 + 6, 1.2, 4.6, siegenrot, { spitz: true, licht: true }));
    F.box(s * 7.6, y0, -8.1, 6.4, 3.5, 5, siegenweiss, { skip: 'tb' });
    b.dach(() => { F.box(s * 7.6, y0 + 3.46, -8.1, 7, 0.24, 5.6, siegenschiefer, { bottom: true, skip: 't' }); F.frust(s * 7.6, y0 + 3.7, -8.1, 7, 5.6, 5, 3.4, 2, siegenschiefer); });
    b.at(s * 7.9, 0, -5.6, 0, () => { F.box(0, y0 + 0.02, 0.02, 1.5, 2.5, 0.1, laden, { skip: 'kb' }); if (!lod) F.box(0, y0 + 2.52, 0.04, 1.9, 0.2, 0.16, siegenrot, { skip: 'k', bottom: true }); });
  });
  // Der Turm: weiße Felder zwischen orangeroten Lisenen, vier Geschosse
  b.at(0, y0, -6.5, 0, () => {
    const [halb, wand, oben] = [4.7, 4.58, 30.6];
    F.box(0, 0, 0, 2 * wand, oben, 2 * wand, siegenweiss, { skip: 'tb' });
    beide(s => beide(t => F.box(s * (halb - 0.5), 0, t * (halb - 0.5), 1, oben, 1, siegenrot, { skip: 'tb' })));
    F.box(0, 6.3, 0, 9.62, 0.55, 9.62, siegenrot, { bottom: true });
    F.box(0, 6.85, 0, 9.78, 0.09, 9.78, DECKE.zinn, { bottom: true });
    for (const y of [14.6, 21.7]) { F.box(0, y, 0, 9.6, 0.26, 9.6, siegenrot, { bottom: true }); F.box(0, y + 0.26, 0, 9.74, 0.08, 9.74, DECKE.zinn, { bottom: true }); }
    seiten(b, wand, i => {
      beide(s => F.box(s * 1.33, 6.9, 0.03, 0.78, oben - 6.9, 0.18, siegenrot, { skip: 'tbk' }));
      for (const y of [14.6, 21.7, oben]) for (const [a, c] of [[-3.72, -1.72], [-0.94, 0.94], [1.72, 3.72]]) bogenfries(b, a, c, y, 3, siegenrot);
      // unten das große Maßwerkfenster, darüber ein kleines, oben die Schallöffnung über der schwarzen Uhr
      bogen(b, 0, 7.15, 1.3, 4.5, siegenrot, { spitz: true, licht: true });
      if (!lod) { F.box(0, 7.15, 0.08, 0.13, 3.3, 0.1, siegenrot, { skip: 'kb' }); b.xf([0, 10.6, 0.1], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.36, 0.07, siegenrot, { seg: 10, tube: 4 })); }
      bogen(b, 0, 15.6, 0.62, 2.9, siegenrot, { rand: 0.14, licht: true });
      bogen(b, 0, 25.1, 1.12, 2.9, siegenrot, { spitz: true, rand: 0.16, laeden: 5 });
      F.box(0, 22.75, 0.06, 1.86, 1.95, 0.16, P.ink, { skip: 'k', bottom: true });
      golduhr(b, 0, 23.72, 0.84, 0.15);
      if (i) return;
      // Portal: orangeroter Bogen, weißes Bogenfeld, dunkelbraune Tür
      F.extrude(arch(0, 2.9, 0, 4.5, lod ? 6 : 12), 0, 0.1, siegenrot, { caps: 'f' });
      F.extrude(arch(0, 2.24, 0, 4.17, lod ? 6 : 12), 0.1, 0.12, siegenweiss, EBEN);
      F.box(0, 0, 0.1, 1.96, 2.55, 0.12, laden, { skip: 'kb' });
      if (!lod) { F.box(0, 0.1, 0.17, 0.07, 2.35, 0.05, mix(laden, HOLZ.braun, 0.5), { skip: 'kb' }); F.box(0, 2.55, 0.11, 2.24, 0.16, 0.2, siegenrot, { skip: 'k', bottom: true }); }
    });
    // Umgang mit Geländer, darauf der verschieferte Aufsatz und die Haube
    F.box(0, oben, 0, 10, 0.42, 10, braunschiefer, { bottom: true });
    if (!lod) {
      for (const h of [0.55, 1.05]) { beide(s => { F.rod([-4.85, oben + 0.42 + h, s * 4.85], [4.85, oben + 0.42 + h, s * 4.85], 0.035, LACK.graphit, { seg: 4 }); F.rod([s * 4.85, oben + 0.42 + h, -4.85], [s * 4.85, oben + 0.42 + h, 4.85], 0.035, LACK.graphit, { seg: 4 }); }); }
      for (let i = 0; i < 7; i++) beide(s => { const u = -4.85 + i * 9.7 / 6; F.rod([u, oben + 0.4, s * 4.85], [u, oben + 1.5, s * 4.85], 0.04, LACK.graphit, { seg: 4 }); if (i % 6) F.rod([s * 4.85, oben + 0.4, u], [s * 4.85, oben + 1.5, u], 0.04, LACK.graphit, { seg: 4 }); });
    }
    F.box(0, 31, 0, 7.6, 2.32, 7.6, mix(DECKE.pech, DECKE.braun, 0.35), { skip: 'tb' });
    F.box(0, 33.3, 0, 8.16, 0.3, 8.16, mix(FASSADE.kalk, HOLZ.grau, 0.4), { bottom: true });
    seiten(b, 3.8, () => { F.box(0, 31.55, 0.02, 0.86, 1.3, 0.08, FASSADE.weiss, { skip: 'k', bottom: true }); b.G.rect(0, 31.65, 0.075, 0.66, 1.1, dunkel); });
    b.dach(() => loft(F, [[vier(4.2, 0, 0), 33.58], [vier(3.7, 0, 0), 34.02], [acht(3.35, 0, 0), 34.9], [acht(2.75, 0, 0), 35.8], [acht(1.9, 0, 0), 36.55], [acht(1.4, 0, 0), 36.85]], braunschiefer, { smooth: lod ? 2 : 3, bottom: true }));
    // Offene Laterne unter dem grünen Helm
    loft(F, [[acht(1.42, 0, 0), 36.84], [acht(1.42, 0, 0), 37.4]], braunschiefer, { smooth: 2 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; F.box(sin(a) * 1.22, 37.3, cos(a) * 1.22, 0.3, 2.3, 0.3, braunschiefer, { skip: 'tb' }); }
    loft(F, [[acht(1.45, 0, 0), 39.2], [acht(1.45, 0, 0), 39.6]], braunschiefer, { smooth: 2, bottom: true });
    b.dach(() => loft(F, [[acht(1.72, 0, 0), 39.58], [acht(1.5, 0, 0), 39.9], [acht(1.12, 0, 0), 40.4], [acht(0.86, 0, 0), 41], [acht(0.3, 0, 0), 41.55]], kupfergruen, { smooth: 2, bottom: true }));
    F.ball(0, 42.05, 0, 0.58, braunschiefer, { ws: lod ? 7 : 10, hs: lod ? 5 : 7 });
    // Das Krönchen: goldener Strahlenkranz, große Krone, Wetterfahne
    F.rod([0, 42.5, 0], [0, 46.3, 0], 0.07, P.gold, { seg: 5, caps: true });
    const n = lod ? 4 : 8;
    for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; for (const u of lod ? [0] : [-0.5, 0, 0.5]) F.rod([0, 43.25 + u * 0.4, 0], [cos(a) * 0.62 * (1 - abs(u) * 0.5), 43.25 + u * 1.1, sin(a) * 0.62 * (1 - abs(u) * 0.5)], 0.045, P.gold, { seg: 3 }); }
    F.torus(0, 44.5, 0, 1.02, 0.13, P.gold, { seg: lod ? 10 : 16, tube: lod ? 3 : 5 });
    for (let i = 0; i < n; i++) {
      const a = i * 2 * PI / n;
      const [c, s] = [cos(a), sin(a)];
      F.rod([0, 44.05, 0], [c, 44.45, s], 0.05, P.gold, { seg: 3 });
      F.rod([c, 44.5, s], [c * 1.32, 45.3, s * 1.32], 0.07, P.gold, { seg: 4, r1: 0.03 });
      F.ball(c * 1.32, 45.35, s * 1.32, 0.12, P.gold, { ws: 5, hs: 3 });
    }
    F.quad([-1.15, 45.82, 0], [-0.06, 45.82, 0], [-0.06, 46.12, 0], [-1.15, 46.25, 0], P.gold, { beide: true });
    F.rod([0, 45.97, 0], [0.9, 45.97, 0], 0.04, P.gold, { seg: 4 });
  });
}));

// ==== St. Gallus, Flörsheim am Main =======================================================================================================
const turmstein = mix(STEIN.gelbsand, STEIN.hellsand, 0.3);
const schiffstein = mix(mix(STEIN.bruch, DECKE.braun, 0.4), STEIN.gelbsand, 0.12);
const mainsandstein = mix(STEIN.rotsand, FASSADE.dunkelrot, 0.3);
const mainschiefer = mix(DECKE.schiefer, DECKE.pech, 0.3);
const friedhofsmauer = mix(STEIN.feldstein, STEIN.gelbsand, 0.25);

export const stGallusFloersheim = davorFrei(bruchstein(teil(36, 18, 43.6, b => {
  const { F, lod } = b;
  const zm = -10.2;
  // Rechts das lange Schiff mit seinen vier hohen Fenstern
  const [x0, x1, halb, traufe, first] = [-7.6, 17.2, 7.5, 14.8, 23.4];
  F.box((x0 + x1) / 2, 0, zm, x1 - x0, traufe, 2 * halb, schiffstein, { skip: 'tb' });
  F.box((x0 + x1) / 2, 0, zm, x1 - x0 + 0.24, 0.9, 2 * halb + 0.24, mainsandstein, { skip: 'b' });
  F.box((x0 + x1) / 2, traufe - 0.5, zm, x1 - x0 + 0.3, 0.4, 2 * halb + 0.3, mainsandstein, { bottom: true });
  const k = (first - traufe) / halb;
  for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, zm, s * PI / 2, () => F.extrude([[-halb, traufe - 0.1], [halb, traufe - 0.1], [0, first - 0.3]], -0.3, 0, schiffstein, { caps: 'f' }));
  langdach(b, x0 - 0.3, x1 + 0.35, zm, halb, traufe, first, mainschiefer, 0.55);
  for (const sx of [x0, x1]) ecksteine(b, sx, zm + halb, 0.9, traufe - 0.5, mainsandstein, sx < 0 ? -1 : 1, 1);
  b.at(0, 0, zm + halb, 0, () => {
    for (const x of [-4, 1.7, 7.4, 13.1]) bogen(b, x, 5.3, 1.5, 6.3, mainsandstein, { rand: 0.28, licht: true });
    F.box(1.7, 0, 0.06, 1.9, 3.2, 0.2, mainsandstein, { skip: 'kb' });
    F.box(1.7, 0, 0.16, 1.3, 2.75, 0.06, laden, { skip: 'kb' });
    // Kleine Gauben in zwei Reihen
    for (const [x, t] of [[-3.5, 0.24], [3, 0.24], [9.5, 0.24], [-0.5, 0.56], [6.3, 0.56], [13, 0.5]]) {
      const [y, z] = [traufe + t * (first - traufe) + 0.2, -t * halb];
      b.dach(() => F.extrude([[x - 0.6, y - 0.1], [x + 0.6, y - 0.1], [x, y + 0.95]], z - 1, z + 0.25, mainschiefer));
      F.tri([x - 0.3, y, z + 0.27], [x + 0.3, y, z + 0.27], [x, y + 0.55, z + 0.27], dunkel);
    }
  });
  b.at(x1, 0, zm, PI / 2, () => { bogen(b, 0, 5.3, 1.5, 6.3, mainsandstein, { rand: 0.28, licht: true }); F.extrude(ngon(lod ? 8 : 12, 0.95, 0, 0, 0, 0, 16.6), 0, 0.07, mainsandstein, { caps: 'f' }); F.extrude(ngon(lod ? 8 : 12, 0.62, 0, 0, 0, 0, 16.6), 0.08, 0.09, dunkel, EBEN); });
  // Dachreiter: offene achteckige Laterne unter einer kleinen Zwiebel
  const dx = 9.6;
  loft(F, [[acht(1.25, dx, zm), first - 1.2], [acht(1.25, dx, zm), first + 0.8]], mainschiefer, { smooth: 2 });
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; F.box(dx + sin(a) * 1.05, first + 0.7, zm + cos(a) * 1.05, 0.26, 1.9, 0.26, laden, { skip: 'tb' }); }
  b.dach(() => loft(F, [[acht(1.5, dx, zm), first + 2.5], [acht(1.1, dx, zm), first + 2.9], [acht(0.72, dx, zm), first + 3.2], [acht(1.15, dx, zm), first + 3.9], [acht(1.1, dx, zm), first + 4.5], [acht(0.4, dx, zm), first + 5.2], [acht(0.08, dx, zm), first + 6]], mainschiefer, { smooth: 2, bottom: true }));
  F.rod([dx, first + 5.9, zm], [dx, first + 7.6, zm], 0.05, LACK.graphit, { seg: 4 });
  F.box(dx, first + 7, zm, 0.8, 0.1, 0.1, LACK.graphit, { bottom: true });
  // Links der Turm aus hellem Bruchstein mit Ecken aus rotem Sandstein
  const tx = -11.4;
  const th = 3.7;
  const oben = 26.6;
  F.box(tx, 0, zm, 2 * th, oben, 2 * th, turmstein, { skip: 'tb' });
  F.box(tx, 6.4, zm, 2 * th + 0.34, 0.34, 2 * th + 0.34, mainsandstein, { bottom: true });
  F.box(tx, oben - 0.02, zm, 2 * th + 0.5, 0.34, 2 * th + 0.5, mainsandstein, { bottom: true });
  F.box(tx, oben + 0.32, zm, 2 * th + 0.84, 0.28, 2 * th + 0.84, mainsandstein, { bottom: true });
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) ecksteine(b, tx + sx * th, zm + sz * th, 0, oben, mainsandstein, sx, sz);
  b.at(tx, 0, zm, 0, () => {
    seiten(b, th, i => {
      for (const y of [8.6, 15, 21.2]) bogen(b, 0, y, 1.25, 2.9, mainsandstein, { rand: 0.3, laeden: 6 });
      if (i !== 2) return;
      // Links liegt der Eingang unter dem Turm
      F.extrude(arch(0, 3, 0, 4.2, lod ? 5 : 10), 0, 0.1, mainsandstein, { caps: 'f' });
      F.extrude(arch(0, 2.3, 0, 3.8, lod ? 5 : 10), 0.1, 0.12, laden, EBEN);
    });
    // Verschiefertes Uhrengeschoss: auf jeder Seite ein Giebel mit gestutzter Spitze, daneben Schalllöcher
    const g = oben + 0.6;
    F.box(0, g - 0.05, 0, 2 * th - 0.2, 2.5, 2 * th - 0.2, mainschiefer, { skip: 'tb' });
    seiten(b, th - 0.1, () => {
      F.extrude([[-1.45, g], [1.45, g], [1.45, g + 2.2], [0.85, g + 3.6], [-0.85, g + 3.6], [-1.45, g + 2.2]], -1.6, 0.22, mainschiefer);
      b.dach(() => F.box(0, g + 3.55, -0.7, 2.1, 0.14, 2.1, mainschiefer, { bottom: true }));
      beide(s => { F.box(s * 2.45, g + 0.3, 0.02, 1.35, 1.75, 0.1, laden, { skip: 'k', bottom: true }); if (!lod) for (let j = 0; j < 4; j++) F.box(s * 2.45, g + 0.45 + j * 0.42, 0.09, 1.3, 0.07, 0.08, mainschiefer, { skip: 'k', bottom: true }); });
      F.extrude(ngon(lod ? 10 : 18, 1.12, 0, 0, 0, 0, g + 1.95), 0.22, 0.26, P.ink, EBEN);
      golduhr(b, 0, g + 1.95, 1.05, 0.25);
    });
    b.dach(() => {
      loft(F, [[vier(th + 0.25, 0, 0), g + 2.42], [vier(th - 0.9, 0, 0), g + 3.3], [acht(2.15, 0, 0), g + 4.6], [acht(1.6, 0, 0), g + 5.8]], mainschiefer, { smooth: 2, bottom: true, top: false });
      loft(F, [[acht(1.6, 0, 0), g + 5.8], [acht(0.07, 0, 0), 41.2]], mix(mainschiefer, DECKE.schieferhell, 0.2), { smooth: 2, top: false });
    });
    F.rod([0, 41, 0], [0, 42.9, 0], 0.05, LACK.graphit, { seg: 4 });
    F.ball(0, 41.5, 0, 0.27, LACK.graphit, { ws: 6, hs: 5 });
    b.at(0, 42.85, 0, 0.5, () => F.extrude([[-0.62, 0.35], [-0.2, 0.02], [0.2, 0], [0.5, 0.42], [0.36, 0.5], [0.1, 0.22], [-0.3, 0.5]], -0.03, 0.03, kupfergruen));
  });
  // Vor Turm und Schiff die niedrige Seitenkapelle, ihr Dach steigt in die Ecke hinauf
  const [ka, ke, kz, kh] = [-14.2, -7.4, -2.5, 5.9];
  F.box((ka + ke) / 2, 0, (kz + zm + th) / 2, ke - ka, kh, kz - zm - th, schiffstein, { skip: 'tbk' });
  F.box((ka + ke) / 2, kh - 0.42, (kz + zm + th) / 2, ke - ka + 0.26, 0.36, kz - zm - th + 0.26, mainsandstein, { bottom: true, skip: 'k' });
  for (const sx of [ka, ke]) ecksteine(b, sx, kz, 0, kh - 0.42, mainsandstein, sx === ka ? -1 : 1, 1);
  b.dach(() => {
    const [A, B, C, S] = [[ka - 0.4, kh - 0.1, kz + 0.4], [ke + 0.3, kh - 0.1, kz + 0.4], [ka - 0.4, kh - 0.1, zm + th], [ke - 1, 11.2, zm + th]];
    const D = [ke + 0.3, kh - 0.1, zm + th];
    F.tri(A, B, S, mainschiefer); F.tri(C, A, S, mainschiefer); F.tri(B, D, S, mainschiefer);
    F.quad(C, D, B, A, mainschiefer);
  });
  b.at((ka + ke) / 2, 0, kz, 0, () => { F.box(0, 2, 0.05, 1.7, 2.5, 0.14, mainsandstein, { skip: 'k', bottom: true }); b.G.rect(0, 2.2, 0.13, 1.25, 2.1, dunkel, { licht: b.brennt(0, 2.2) }); if (!lod) { F.box(0, 2.2, 0.13, 0.07, 2.1, 0.05, laden, { skip: 'kb' }); F.box(0, 3.2, 0.13, 1.25, 0.07, 0.05, laden, { skip: 'k', bottom: true }); } });
  // Kirchhofmauer aus Bruchstein, vor der Seitentür offen
  for (const [a, c] of [[-17.8, -0.6], [4, 17.8]]) { F.box((a + c) / 2, 0, -0.75, c - a, 0.95, 0.5, friedhofsmauer, { skip: 'b' }); F.box((a + c) / 2, 0.95, -0.75, c - a, 0.14, 0.66, mix(friedhofsmauer, STEIN.schiefer, 0.4), { bottom: true }); }
  for (const [x, g] of [[-4.6, 1], [5.2, 0.85], [10.4, 1.05], [15.6, 0.9]]) busch(b, x, g * 0.55, -1.9, g * 0.8);
}), turmstein, schiffstein, friedhofsmauer));

// ==== Alte Kirche und Schloss, Romanshorn =================================================================================================
const kalkgrau = mix(FASSADE.kiesel, FASSADE.creme, 0.5);
const eckgrau = mix(STEIN.bruch, FASSADE.beton, 0.4);
const turmziegel = mix(DECKE.braun, DECKE.holzschindel, 0.3);
const schiffziegel = mix(mix(DECKE.dunkelrot, DECKE.braun, 0.5), DECKE.pech, 0.3);
const mansard = mix(DECKE.braun, DECKE.gras, 0.22);
const schlossputz = mix(FASSADE.kiesel, FASSADE.weiss, 0.35);
const torrot = mix(HAFEN.rot, FASSADE.dunkelrot, 0.5);

export const alteKircheRomanshorn = davorFrei(teil(36, 18, 23, b => {
  const { F, G, lod } = b;
  // Links das niedrige Schiff, sein Ziegeldach knickt über der Traufe etwas ab
  const [sx0, sx1, szm, sh, st, sf] = [-17.4, -5, -8.6, 4.7, 4.9, 11];
  F.box((sx0 + sx1) / 2, 0, szm, sx1 - sx0, st, 2 * sh, kalkgrau, { skip: 'tb' });
  const k = (sf - st - 0.8) / (sh - 1.3);
  const dachlinie = (e, t) => [[-sh - e, st - e * 0.45 - t], [-sh + 1.3, st + 0.8 - t], [0, sf - t * 1.35], [sh - 1.3, st + 0.8 - t], [sh + e, st - e * 0.45 - t]];
  b.at(0, 0.08, szm, PI / 2, () => b.dach(() => F.extrude([...dachlinie(0.5, 0), ...dachlinie(0.5, 0.26).reverse()], sx0 - 0.35, sx1, schiffziegel)));
  b.at(sx0, 0, szm, -PI / 2, () => { F.extrude([[-sh, st - 0.1], [sh, st - 0.1], [sh - 1.35, st + 0.62], [0, sf - 0.45], [-sh + 1.35, st + 0.62]], -0.3, 0, kalkgrau, { caps: 'f' }); bogen(b, 0, 2.2, 1.1, 3.4, eckgrau, { spitz: true, licht: true }); });
  ecksteine(b, sx0, szm + sh, 0, st - 0.1, eckgrau, -1, 1);
  b.at(0, 0, szm + sh, 0, () => {
    for (const x of [-14.6, -10.9, -7.6]) bogen(b, x, 1.5, 0.95, 2.5, eckgrau, { spitz: true, licht: true });
    for (const x of [-13.2, -8.8]) b.at(x, 0, 0, PI / 2, () => {
      F.extrude([[2, 6.6], [2, 7.3], [2.75, 7.85], [2.75, 7.6]], -0.45, 0.45, dunkel);
      b.dach(() => F.extrude([[1.82, 7.2], [1.82, 7.34], [2.8, 8.04], [2.8, 7.8]], -0.6, 0.6, schiffziegel));
    });
  });
  // In der Mitte der Turm mit Satteldach, der Giebel schaut nach vorn
  const [tx, tz, th, tt, tf] = [-1.8, -6, 3.2, 15.4, 20.2];
  F.extrude([[tx - th, 0], [tx + th, 0], [tx + th, tt], [tx, tf], [tx - th, tt]], tz - th, tz + th, kalkgrau);
  b.gable(tx, tt, tz, 2 * th, 2 * th, tf - tt, turmziegel, { axis: 'z', oe: 0.45, og: 0.12 });
  for (const [a, c] of [[-1, 1], [1, 1], [1, -1]]) ecksteine(b, tx + a * th, tz + c * th, 0, tt - 0.5, eckgrau, a, c);
  b.at(tx, 0, tz, 0, () => {
    seiten(b, th, i => {
      bogen(b, 0, 11.6, 1, 2.3, eckgrau, { rand: 0.22, laeden: 6 });
      for (const y of i ? [4.4, 8.4] : [6.2, 9.3]) { F.box(0, y, 0.01, 0.44, 1.2, 0.06, eckgrau, { skip: 'k', bottom: true }); F.rect(0, y + 0.12, 0.05, 0.22, 0.96, dunkel); }
    });
    // Rechts unter der Traufe die kleine runde Uhr
    b.at(th, 14.35, 1.9, PI / 2, () => { F.extrude(ngon(lod ? 10 : 16, 0.62), 0, 0.14, torrot, { caps: 'f' }); F.extrude(ngon(lod ? 10 : 16, 0.5), 0.14, 0.16, FASSADE.weiss, EBEN); if (!lod) { F.rect(0, 0, 0.18, 0.07, 0.38, P.ink); F.rect(0.13, -0.035, 0.18, 0.28, 0.07, P.ink); } });
    F.rod([0, tf, 0], [0, tf + 2.6, 0], 0.045, LACK.graphit, { seg: 4 });
    F.ball(0, tf + 0.75, 0, 0.24, LACK.graphit, { ws: 6, hs: 5 });
    F.quad([-0.7, tf + 1.75, 0], [-0.05, tf + 1.75, 0], [-0.05, tf + 2.1, 0], [-0.7, tf + 2.25, 0], LACK.graphit, { beide: true });
  });
  // Hinten am Turm der Anbau mit dem langen Schleppdach, an seiner rechten Seite das Vordach über der roten Tür
  const [az0, az1] = [tz - th, tz - th - 5.6];
  F.quad([tx + th - 0.02, 0, az0], [tx + th - 0.02, 0, az1], [tx + th - 0.02, 4.4, az1], [tx + th - 0.02, 11.2, az0], kalkgrau);
  F.box(tx, 0, az1 + 0.15, 2 * th - 0.04, 4.4, 0.3, kalkgrau, { skip: 'tb' });
  b.dach(() => b.at(tx, 0, 0, PI / 2, () => F.extrude([[-az0, 11.5], [-az1 + 0.4, 4.15], [-az1 + 0.4, 3.9], [-az0, 11.22]], -th - 0.25, th + 0.25, schiffziegel)));
  b.at(tx + th, 0, az0 - 1.2, PI / 2, () => {
    F.extrude(arch(0, 1.15, 0.02, 2.35, lod ? 4 : 8), 0, 0.08, torrot, { caps: 'f' });
    for (const u of [-1.15, 1.15]) F.cyl(u, 0, 1.75, 0.14, 0.12, 2.75, eckgrau, { seg: 7 });
    F.box(0, 2.72, 1, 2.8, 0.2, 2, HOLZ.dunkel, { bottom: true });
    b.dach(() => { const [A, B, C, D, S, T] = [[-1.7, 2.85, 2.3], [1.7, 2.85, 2.3], [1.7, 2.85, 0.02], [-1.7, 2.85, 0.02], [0, 4.5, 0.7], [0, 4.5, 0.02]]; F.tri(A, B, S, turmziegel); F.quad(B, C, T, S, turmziegel); F.quad(D, A, S, T, turmziegel); F.quad(D, C, B, A, turmziegel); });
  });
  // Rechts das Schloss: drei Reihen Fenster mit hellen Läden, rote Bogentore, Mansarddach mit Gauben
  const [cx0, cx1, cz0, cz1, ct] = [6, 17.6, -8.6, -17.6, 10.6];
  const [cw, cm, cd] = [cx1 - cx0, (cx0 + cx1) / 2, cz0 - cz1];
  F.box(cm, 0, (cz0 + cz1) / 2, cw, ct, cd, schlossputz, { skip: 'tb' });
  F.box(cm, 0, (cz0 + cz1) / 2, cw + 0.1, 3.1, cd + 0.1, mix(schlossputz, FASSADE.blech, 0.28), { skip: 'b' });
  F.box(cm, ct - 0.25, (cz0 + cz1) / 2, cw + 0.5, 0.3, cd + 0.5, schlossputz, { bottom: true });
  b.dach(() => { F.box(cm, ct + 0.05, (cz0 + cz1) / 2, cw + 1, 0.2, cd + 1, mansard, { bottom: true }); F.frust(cm, ct + 0.25, (cz0 + cz1) / 2, cw + 0.9, cd + 0.9, cw - 1, cd - 1, 2.7, mansard); F.frust(cm, ct + 2.95, (cz0 + cz1) / 2, cw - 0.8, cd - 0.8, cw - 5.4, 0.3, 1.8, mix(mansard, DECKE.pech, 0.35)); });
  const reihe = (us, zeilen, lade) => { for (const u of us) for (const y of zeilen) { b.win(u, y, 0.95, 1.5, { frame: FASSADE.weiss, cross: 1 }); if (lade) beide(s => F.box(u + s * 0.86, y - 0.04, 0.03, 0.56, 1.6, 0.06, mix(FASSADE.nebel, FASSADE.weiss, 0.3), { skip: 'k', bottom: true })); } };
  b.at(cm, 0, cz0, 0, () => {
    reihe([-3.9, -1.2, 2.3, 4.6], [4.4, 7.6], true);
    if (!lod) for (const u of [-3.9, -1.2, 2.3, 4.6]) F.box(u, 6.5, 0.01, 0.8, 0.72, 0.06, mix(schlossputz, FASSADE.beton, 0.35), { skip: 'k', bottom: true });
    for (const u of [-3.9, -0.4, 3.2]) { F.extrude(arch(u, 2.6, 0, 2.7, lod ? 4 : 8), 0.05, 0.1, torrot, { caps: 'f' }); F.box(u, 0.85, 0.1, 1.7, 1.25, 0.06, FASSADE.weiss, { skip: 'k', bottom: true }); G.rect(u, 0.95, 0.145, 1.5, 1.05, dunkel, { licht: true }); }
    for (const u of [-3.6, -0.9, 1.8]) { F.box(u, ct + 1, -0.35, 1.05, 1.45, 1.1, FASSADE.weiss, { skip: 'b' }); b.at(0, 0, 0.21, 0, () => b.win(u, ct + 1.15, 0.72, 1.1, { frame: FASSADE.weiss, cross: 1 })); b.dach(() => F.box(u, ct + 2.45, -0.35, 1.3, 0.14, 1.3, mansard, { bottom: true })); }
  });
  b.at(cx1, 0, (cz0 + cz1) / 2, PI / 2, () => { reihe([-3.2, -1.1, 1.1, 3.2], [4.4, 7.6], !lod); b.at(0, 0, 0.055, 0, () => reihe([-3.2, -1.1, 1.1, 3.2], [1.1], false)); });
  F.box(cm + 1.4, ct + 4.5, (cz0 + cz1) / 2, 0.5, 1.1, 0.5, DECKE.pech, { skip: 'b' });
  // Vorn Wiese und Mauer, links aus Bruchstein, dazu die dunklen Eiben und der runde Busch
  const mauer = mix(STEIN.bruch, STEIN.hellsand, 0.35);
  b.organisch(() => { F.box(-9.4, 0, -2.4, 16, 0.3, 3, P.grass[1], { skip: 'b' }); F.box(9.6, 0, -4.4, 16, 0.3, 7, P.grass[1], { skip: 'b' }); }, RINDE);
  b.mauerwerk([mauer], () => F.box(-9.7, 0, -0.7, 16.2, 0.9, 0.44, mauer, { skip: 'b' }), BRUCHSTEIN);
  F.box(9.8, 0, -0.7, 15.8, 0.8, 0.36, eckgrau, { skip: 'b' });
  b.organisch(() => { for (const [x, z, r, h] of [[-5.8, -2.4, 0.85, 4.9], [-4.6, -2, 0.7, 4.2], [-7.2, -2.3, 1, 3.4]]) F.ball(x, h * 0.52, z, r, mix(P.conifer[1], P.ink, 0.25), { sy: h * 0.5 / r, ws: lod ? 6 : 9, hs: lod ? 5 : 8 }); }, true);
  for (const [x, z, r] of [[-9.6, -2, 1], [3.6, -2, 0.7], [15.6, -2.2, 0.8]]) busch(b, x, 0.25 + r * 0.6, z, r);
}));

// ==== Liobakirche, Petersberg bei Fulda ===================================================================================================
const liobaputz = mix(FASSADE.sand, PUTZ.ocker[2], 0.3);
const liobastein = mix(STEIN.sandstein, STEIN.bruch, 0.35);
const liobaziegel = mix(DECKE.hellrot, DECKE.orange, 0.4);
const liobaschiefer = mix(DECKE.schiefer, DECKE.pech, 0.2);
const rhoenmauer = mix(STEIN.gelbsand, STEIN.bruch, 0.5);

export const liobakirchePetersberg = davorFrei(teil(44, 18.4, 34, b => {
  const { F, lod } = b;
  // Die Kirche steht oben auf der grünen Kuppe, eine Mauer aus Bruchstein hält die Kante
  const grund = (rx, rz, y) => [Array.from({ length: 16 }, (_, i) => { const a = i * 2 * PI / 16; const [c, s] = [cos(a), sin(a)]; return [Math.sign(c) * abs(c) ** 0.6 * rx, -9.9 + Math.sign(s) * abs(s) ** 0.6 * rz]; }), y];
  b.organisch(() => loft(F, [grund(21.6, 8.5, 0), grund(20.8, 8.1, 1.2), grund(20, 7.6, 2)], P.grass[1], { smooth: 0.6 }), RINDE);
  const y0 = 3.2;
  b.mauerwerk([rhoenmauer], () => { F.box(0.4, 0.8, -10.6, 38, y0 - 0.8, 13.4, rhoenmauer, { skip: 'tb' }); F.box(0.4, y0 - 0.02, -10.6, 38.2, 0.16, 13.6, mix(rhoenmauer, STEIN.hellsand, 0.3)); }, BRUCHSTEIN);
  b.at(0, y0, 0, 0, () => {
    const zm = -11.2;
    // Langhaus mit steilem rotem Dach
    const [x0, x1, halb, traufe, first] = [-10.6, 9, 5, 10.6, 19.2];
    F.box((x0 + x1) / 2, 0, zm, x1 - x0, traufe, 2 * halb, liobaputz, { skip: 'tb' });
    langdach(b, x0 - 0.1, x1 + 0.3, zm, halb, traufe, first, liobaziegel, 0.5);
    for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, zm, s * PI / 2, () => F.extrude([[-halb, traufe - 0.1], [halb, traufe - 0.1], [0, first - 0.3]], -0.3, 0, liobaputz, { caps: 'f' }));
    b.at(0, 0, zm + halb, 0, () => {
      for (const x of [-7, -2.4, 2.2]) bogen(b, x, 5, 1.05, 4.3, liobastein, { spitz: true, licht: true });
      F.extrude(arch(-9.4, 1.7, 0, 3, lod ? 4 : 8), 0, 0.1, liobastein, { caps: 'f' });
      F.extrude(arch(-9.4, 1.15, 0, 2.6, lod ? 4 : 8), 0.1, 0.12, laden, EBEN);
      if (!lod) F.box(-4.7, 0, 0.45, 0.8, 7.4, 0.9, liobastein, { skip: 'kb' });
    });
    // Links der schwere Turm unter seinem Zeltdach, davor und darunter der breitere Vorbau
    const [tx, th, tt] = [-14.6, 3.7, 16.6];
    F.box(tx, 0, zm, 2 * th, tt, 2 * th, liobaputz, { skip: 'tb' });
    for (const [a, c] of [[-1, 1], [1, 1], [-1, -1]]) ecksteine(b, tx + a * th, zm + c * th, 8, tt - 0.2, liobastein, a, c);
    F.box(tx, 0, zm + 0.6, 8.5, 7.6, 10.4, liobaputz, { skip: 'tb' });
    for (const a of [-1, 1]) ecksteine(b, tx + a * 4.25, zm + 5.8, 0, 7.5, liobastein, a, 1);
    b.dach(() => F.extrude([[tx - 4.5, 7.55], [tx + 4.5, 7.55], [tx + 3.72, 10.1], [tx - 3.72, 10.1]], zm + th - 0.1, zm + th, liobaziegel, { caps: '' }));
    b.dach(() => {
      const [v, z0, z1] = [7.5, zm + 6.2, zm + th];
      F.quad([tx - 4.6, v, z0], [tx + 4.6, v, z0], [tx + th, 10, z1], [tx - th, 10, z1], liobaziegel);
      for (const s of [-1, 1]) { const A = [tx + s * 4.6, v, z0]; const B = [tx + s * 4.6, v, zm - 4.9]; const C = [tx + s * th, 10, zm - 4.9]; const D = [tx + s * th, 10, z1]; if (s > 0) F.quad(A, B, C, D, liobaziegel); else F.quad(B, A, D, C, liobaziegel); }
      F.quad([tx - 4.6, v, zm - 4.9], [tx + 4.6, v, zm - 4.9], [tx + 4.6, v, z0], [tx - 4.6, v, z0], liobaziegel);
    });
    b.at(tx, 0, zm, 0, () => {
      seiten(b, th, i => {
        // gekuppelte Schallöffnungen: drei Bögen auf kleinen Säulen
        F.box(0, 12.5, 0.02, 3.7, 0.2, 0.18, liobastein, { skip: 'k', bottom: true });
        for (const u of [-1.05, 0, 1.05]) bogen(b, u, 12.7, 0.74, 1.9, liobastein, { rand: 0.14, laeden: 1 });
        F.box(0, tt - 0.5, 0, 2 * th + 0.14, 0.4, 0.3, liobastein, { skip: 'k', bottom: true });
        if (i === 0) { b.at(0, 0, 2.1, 0, () => { F.box(0.4, 2.6, 0.03, 1.5, 1.7, 0.12, liobastein, { skip: 'k', bottom: true }); b.G.rect(0.4, 2.8, 0.1, 1.1, 1.3, dunkel, { licht: true }); F.extrude(ngon(lod ? 10 : 16, 0.68, 0, 0, 0, 0, 6.2), 0, 0.06, P.ink, { caps: 'f' }); golduhr(b, 0, 6.2, 0.6, 0.05); }); }
      });
      b.dach(() => loft(F, [[vier(th + 0.5, 0, 0), tt - 0.06], [vier(th + 0.5, 0, 0), tt + 0.18], [vier(th - 0.5, 0, 0), tt + 1.9], [vier(0.05, 0, 0), 25]], liobaschiefer, { smooth: 2, bottom: true, top: false }));
      F.rod([0, 24.8, 0], [0, 26.4, 0], 0.05, LACK.graphit, { seg: 4 });
      F.ball(0, 25.3, 0, 0.24, P.gold, { ws: 6, hs: 5 });
    });
    // Rechts das Querhaus, sein Giebel schaut nach vorn
    const [qx, qw, qz, qt, qf] = [12, 4.8, -4.9, 8.6, 15.4];
    F.extrude([[qx - qw, 0], [qx + qw, 0], [qx + qw, qt], [qx, qf], [qx - qw, qt]], qz - 12, qz, liobaputz);
    b.gable(qx, qt, qz - 6, 2 * qw, 12, qf - qt, liobaziegel, { axis: 'z', oe: 0.5, og: 0.2 });
    for (const a of [-1, 1]) ecksteine(b, qx + a * qw, qz, 0, qt - 0.4, liobastein, a, 1);
    b.at(qx, 0, qz, 0, () => bogen(b, 0, 4.6, 1.3, 3.7, liobastein, { spitz: true, licht: true }));
    b.at(qx + qw, 0, qz - 6, PI / 2, () => { for (const u of [-3, 2.4]) bogen(b, u, 3.6, 1.1, 3.4, liobastein, { spitz: true, licht: true }); });
    // Über der Vierung das achteckige Türmchen mit geschweifter Haube, Laterne und Zwiebel
    const vx = 9.2;
    loft(F, [[acht(2.45, vx, zm), 13], [acht(2.45, vx, zm), 17.6]], liobaputz, { smooth: 0.2 });
    for (let i = 0; i < 8; i++) b.at(vx, 0, zm, i * PI / 4, () => b.at(0, 0, 2.45, 0, () => { if (lod ? i % 2 === 0 : true) bogen(b, 0, 14.9, 0.7, 1.7, liobastein, { rand: 0.14 }); }));
    b.dach(() => loft(F, [[acht(2.9, vx, zm), 17.55], [acht(2.75, vx, zm), 18], [acht(2.3, vx, zm), 18.6], [acht(1.6, vx, zm), 20], [acht(1.15, vx, zm), 21.3], [acht(1.1, vx, zm), 21.7]], liobaschiefer, { smooth: 2, bottom: true }));
    loft(F, [[acht(0.98, vx, zm), 21.7], [acht(0.98, vx, zm), 23.4]], laden, { smooth: 0.2 });
    b.dach(() => loft(F, [[acht(1.35, vx, zm), 23.35], [acht(1.3, vx, zm), 23.7], [acht(1.2, vx, zm), 24.5], [acht(0.75, vx, zm), 25.4], [acht(0.3, vx, zm), 26.1], [acht(0.08, vx, zm), 27.4]], liobaschiefer, { smooth: 2, bottom: true }));
    F.ball(vx, 27.6, zm, 0.3, P.gold, { ws: 7, hs: 5 });
    F.rod([vx, 27.6, zm], [vx, 30.4, zm], 0.06, P.gold, { seg: 4 });
    F.box(vx, 29.3, zm, 1.1, 0.12, 0.12, P.gold, { bottom: true });
  });
  for (const [x, z, r] of [[-17, -3, 1.2], [-13.6, -2.4, 0.9], [-4, -2.2, 0.8], [16.8, -3, 1.3], [19.4, -5, 1.1]]) busch(b, x, 1 + r * 0.45, z, r);
}));
