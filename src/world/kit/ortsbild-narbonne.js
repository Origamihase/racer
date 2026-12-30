// Narbonne, der Palast der Erzbischöfe, heute Rathaus: links der Donjon von Gilles Aycelin mit seinen Ecktürmchen, in der Mitte die Front
// von Viollet-le-Duc mit Glocken und Uhr, daneben der Turm Saint-Martial, der Durchgang in die Ankergasse
// und der Turm der Magdalena mit dem großen Maßwerkfenster.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S verkleinert am Ende alles. +z zeigt zum Platz, die Vorderwand des Donjons steht bei z = −0,2.
import { FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { SURF } from './brunnen-formen.js';
import { bauwerk, davorFrei, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon } from './wahrzeichen-formen.js';
import { zufall } from './ortsbild-fels.js';
import { flach } from './ortsbild-landsberg.js';

const { PI, floor } = Math;
const S = 0.79;
const FARBE = {
  donjon: mix(mix(STEIN.gelbsand, STEIN.sandstein, 0.3), STEIN.kalk, 0.22), hell: mix(STEIN.gelbsand, STEIN.kalk, 0.55), front: mix(mix(STEIN.kalk, STEIN.tufflicht, 0.25), FASSADE.creme, 0.25), rippe: mix(STEIN.kalk, FASSADE.creme, 0.5),
  turm: mix(STEIN.hellsand, STEIN.tufflicht, 0.4), gasse: mix(STEIN.hellsand, STEIN.gelbsand, 0.5), grau: mix(STEIN.kalk, STEIN.bruch, 0.5), dunkel: mix(HOLZ.schwarz, FASSADE.schiefer, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.5),
  tor: mix(HOLZ.schwarz, HOLZ.dunkel, 0.4), eisen: mix(P.darkMetal, HOLZ.schwarz, 0.4), glocke: mix(P.brass, HOLZ.dunkel, 0.45), blau: mix(LACK.kornblume, LACK.graphit, 0.45), rot: mix(LACK.geranie, LACK.weinrot, 0.3), tafel: mix(HOLZ.dunkel, LACK.weinrot, 0.4),
};
const FRONT = -1.5; // Vorderwand der mittleren Front
const beide = fn => { fn(-1); fn(1); };

// ==== Einzelteile ==========================================================================================================================
/** Bei Tag sind die Scheiben auf den Fotos fast schwarz. Nur wo abends Licht brennt, sitzt Glas. */
const scheibe = (b, x, y, fn) => (b.brennt(x, y) ? fn(b.G, FARBE.glas, { licht: true }) : fn(b.F, FARBE.dunkel));
/** Dunkles Fenster in einem Steinrahmen: x Mitte, y Unterkante; kreuz: Steinkreuz davor, spitz: mit Spitzbogen. */
function fenster(b, x, y, w, h, z, { kreuz, spitz, rahmen = FARBE.rippe } = {}) {
  const { F, lod } = b;
  const n = lod ? 4 : 8;
  if (spitz) {
    if (!lod) F.extrude(arch(x, w + 0.36, y - 0.16, h + 0.36, n, true), z, z + 0.09, rahmen, { caps: 'f', holes: [arch(x, w, y, h, n, true)] });
    scheibe(b, x, y, (T, farbe, o) => T.extrude(arch(x, w, y, h, n, true), z + 0.02, z + 0.03, farbe, { caps: 'f', sides: false, ...o }));
  } else {
    if (!lod) F.box(x, y - 0.2, z + 0.02, w + 0.4, h + 0.42, 0.1, rahmen, { skip: 'k', bottom: true });
    scheibe(b, x, y, (T, farbe, o) => T.rect(x, y, z + (lod ? 0.03 : 0.085), w, h, farbe, o));
  }
  if (!kreuz || lod) return;
  const v = z + (spitz ? 0.05 : 0.1);
  F.rect(x, y, v, 0.14, h * 0.98, rahmen);
  F.rect(x, y + h * 0.6, v + 0.002, w, 0.14, rahmen);
}
/** Zinnen über einer Wand von x0 bis x1 an der Stelle z. */
function zinnen(b, x0, x1, y, z, n, farbe, { h = 1.05, d = 0.7 } = {}) {
  const w = (x1 - x0) / (2 * n - 1);
  for (let i = 0; i < n; i++) b.F.box(x0 + w * (2 * i + 0.5), y, z, w, h, d, farbe, { skip: 'b' });
}
/** Geländer aus Stein mit lauter kleinen Pfosten. */
function gelaender(b, x0, x1, y, z, n) {
  const { F, lod } = b;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y, z, w, 0.22, 0.42, FARBE.rippe, { bottom: true });
  F.box(m, y + 0.86, z, w + 0.06, 0.2, 0.46, FARBE.rippe, { bottom: true });
  F.box(m, y + 0.22, z - 0.05, w - 0.1, 0.64, lod ? 0.2 : 0.06, lod ? FARBE.front : FARBE.dunkel, { skip: 'b' });
  if (!lod) for (let i = 0; i <= n; i++) F.box(x0 + 0.14 + (w - 0.28) * i / n, y + 0.22, z, i % 5 ? 0.13 : 0.26, 0.64, i % 5 ? 0.2 : 0.3, FARBE.rippe, { skip: 'btk' });
}

// ==== Der Donjon ===========================================================================================================================
function donjon(b) {
  const { F, lod } = b;
  const { donjon: stein, hell, dunkel, grau } = FARBE;
  const [x, z, w, d] = [-15.1, -9, 17.6, 17.6];
  F.box(x, 0, z, w + 0.5, 1.6, d + 0.5, grau, { skip: 'b' });
  F.box(x, 1.6, z, w, 37.6, d, stein, { skip: 'b' });
  F.box(x, 25.2, z, w + 0.24, 0.3, d + 0.24, hell, { bottom: true });
  // Zwischen den Ecktürmchen eine Brüstung mit schmalen Schlitzen
  for (const [s, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) F.box(x + q * (w / 2 - 0.35), 39.2, z + s * (d / 2 - 0.35), s ? w - 5 : 0.7, 0.8, s ? 0.7 : d - 5, hell, { skip: 'b' });
  if (!lod) for (let i = 0; i < 9; i++) { const u = x - 5.2 + i * 1.3; F.rect(u, 39.3, -0.185, 0.12, 0.7, dunkel); }
  // Vier achteckige Türmchen, unten laufen sie in Ringen in die Ecke aus
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [u, v] = [x + sx * (w / 2 - 1.78), z + sz * (d / 2 - 1.78)];
    const acht = r => ngon(8, r, PI / 8).map(([p, q]) => [p + u, q + v]);
    loft(F, [[acht(1.75), 32.1], [acht(1.98), 32.6], [acht(1.98), 32.9], [acht(2.3), 33.4]], hell, { top: false, bottom: true });
    loft(F, [[acht(2.22), 33.4], [acht(2.22), 42.3]], stein, { top: true });
    if (!lod && sz > 0) for (const y of [34.8, 38.6]) F.rect(u, y, v + 2.22 * 0.924 + 0.012, 0.13, 1.6, dunkel);
  }
  // Fenster, Schlitze und die leere Nische
  fenster(b, -15.2, 27.8, 1.15, 1.15, -0.2, { rahmen: hell });
  F.box(-14.6, 22.5, -0.12, 2.6, 0.24, 0.42, hell, { skip: 'k', bottom: true });
  fenster(b, -14.6, 18.1, 1.7, 4.3, -0.2, { kreuz: true, rahmen: hell });
  fenster(b, -14.65, 5.8, 1.15, 2.4, -0.2, { rahmen: hell });
  if (!lod) {
    for (const [u, y, h] of [[-19.5, 25.7, 2.6], [-10.8, 25.7, 2.6], [-18.1, 6.8, 5.4], [-13.7, 6.6, 5.4], [-9.2, 6.6, 5.4]]) F.rect(u, y, -0.188, 0.1, h, dunkel);
    F.box(-14.7, 9.8, 0, 0.9, 2.3, 0.5, hell, { skip: 'k', bottom: true });
    F.rect(-14.7, 10.2, 0.262, 0.5, 1.3, grau);
    // Einzelne hellere und dunklere Quader, damit die große Wand nicht glatt wirkt
    const farben = [mix(stein, STEIN.kalk, 0.4), mix(stein, STEIN.bruch, 0.3), mix(stein, STEIN.rotsand, 0.22), hell];
    for (let k = 0; k < 44; k++) for (let i = 0; i < 12; i++) {
      const [p, q] = [zufall(i + 11, k * 3.7), zufall(k + 5, i * 5.3)];
      const [u, y] = [-23.1 + i * 1.44 + (k % 2) * 0.7, 2.1 + k * 0.82];
      const frei = [[-15.2, 27.8, 1], [-14.6, 18.3, 1.6], [-14.6, 21.6, 1.8], [-14.6, 7, 1.4], [-14.7, 10.8, 1.2], [-14.6, 3, 3.4]].every(([a, c, r]) => Math.abs(u - a) > r + 0.6 || Math.abs(y - c) > 2.6);
      if (p < 0.17 && frei && Math.abs(y - 25.3) > 0.8 && u < -7.2) F.rect(u, y, -0.192, 1.1, 0.5, farben[floor(q * 4)]);
    }
  }
  wandbrunnen(b, -14.6);
}
/** Der Wandbrunnen von 1728 am Fuß des Donjons: Muschelnische zwischen zwei Pfeilern, davor das Becken. */
function wandbrunnen(b, x) {
  const { F, W, lod } = b;
  const { hell, grau, rippe } = FARBE;
  const z = 0.05;
  F.box(x, 0, z + 0.2, 3.7, 4.4, 0.7, hell, { skip: 'kb' });
  beide(s => F.box(x + s * 1.6, 0, z + 0.34, 0.66, 4.4, 0.72, rippe, { skip: 'kb' }));
  F.box(x, 4.4, z + 0.3, 4.3, 0.26, 1.1, grau, { skip: 'k', bottom: true });
  F.extrude(arch(x, 3.2, 4.66, 0.85, lod ? 4 : 8), z - 0.2, z + 0.5, hell, { caps: 'f' });
  F.extrude(arch(x, 1.7, 1.3, 2.7, lod ? 5 : 10), z + 0.55, z + 0.58, grau, { caps: 'f' });
  if (!lod) {
    for (let i = 0; i < 7; i++) { const a = PI * (i + 0.5) / 7; F.rod([x, 3.05, z + 0.6], [x + Math.cos(a) * 0.76, 3.05 + Math.sin(a) * 0.76, z + 0.64], 0.09, rippe, { seg: 4 }); }
    for (const [u, y, r] of [[-0.3, 1.75, 0.24], [0.3, 1.75, 0.24], [0, 2.2, 0.26]]) F.ball(x + u, y, z + 0.62, r, rippe, { ws: 6, hs: 5 });
  }
  F.box(x, 0, z + 1.5, 5.2, 0.86, 2, grau, { skip: 'kb', top: false });
  F.box(x, 0.86, z + 2.36, 5.4, 0.16, 0.36, hell, { bottom: true });
  beide(s => F.box(x + s * 2.52, 0.86, z + 1.36, 0.36, 0.16, 1.64, hell, { bottom: true }));
  W.poolRect(x, 0.92, z + 1.36, 4.66, 1.64, mix(SURF, LACK.see, 0.2), { rings: 0.05 });
}

// ==== Die Front von Viollet-le-Duc =========================================================================================================
const ACHSEN = [-5.1, -1.6, 2.45, 6.4, 9.55];
const RIPPEN = [-7, -3.4, 0.25, 4.85, 8.15, 11.1];
function front(b) {
  const { F, lod } = b;
  const { front: putz, rippe, grau, dunkel, tor, tafel } = FARBE;
  const n = lod ? 6 : 12;
  const [x0, x1, m] = [-7.2, 11.3, 2.05];
  // Unten fünf hohe Spitzbögen vor der zurückgesetzten Wand
  F.box(m, 0, FRONT - 5, x1 - x0, 24.4, 9, putz, { skip: 'b' });
  F.extrude([[x0, 0], [x1, 0], [x1, 12.2], [x0, 12.2]], FRONT - 0.5, FRONT, rippe, { caps: 'f', holes: ACHSEN.map((x, i) => arch(x, i === 2 ? 3.9 : 2.7, 0, 11.4, n, true)) });
  F.box(m, 12.2, FRONT + 0.2, x1 - x0 + 0.1, 0.34, 1.2, rippe, { skip: 'k', bottom: true });
  gelaender(b, x0, x1, 12.54, FRONT + 0.52, 40);
  for (const [i, x] of ACHSEN.entries()) {
    beide(s => { fenster(b, x + s * 0.36, 8.7, 0.52, 1.5, FRONT - 0.5); if (i !== 2) fenster(b, x + s * 0.36, 2.9, 0.52, 1.95, FRONT - 0.5); });
    if (i !== 2 && !lod) { F.box(x, 1.25, FRONT - 0.42, 2.5, 0.95, 0.12, tafel, { skip: 'k', bottom: true }); F.rect(x, 1.36, FRONT - 0.35, 2.3, 0.72, FASSADE.weiss); }
    fenster(b, x, 13.9, 1.75, 2.2, FRONT - 0.5, { kreuz: true });
    F.extrude(arch(x, 2.2, 15.9, 0.6, lod ? 3 : 6), FRONT - 0.5, FRONT - 0.34, rippe, { caps: 'f', bottom: true });
  }
  for (const [i, x] of RIPPEN.entries()) {
    const mitte = i === 2 || i === 3;
    F.box(x, 0, FRONT + 0.16, 0.66, 12.2, 0.5, rippe, { skip: 'kb' });
    F.box(x, 12.5, FRONT - 0.1, 0.5, mitte ? 12.5 : 8.4, 0.9, rippe, { skip: 'kb' });
    if (!mitte) F.frust(x, 20.9, FRONT - 0.1, 0.5, 0.9, 0.3, 0.1, 0.7, rippe, { skip: 'b' });
  }
  // Das Portal: Spitzbogen mit Relief über der dunklen Tür, davor Stufen
  F.extrude(arch(2.45, 3.3, 0, 8, n, true), FRONT - 0.5, FRONT - 0.22, rippe, { caps: 'f', holes: [arch(2.45, 2.7, 0.02, 7.5, n, true)] });
  flach(b, arch(2.45, 2.7, 4.6, 2.9, n, true), 0, 0, FRONT - 0.46, grau);
  if (!lod) for (let i = 0; i < 9; i++) F.box(2.45 + (i % 3 - 1) * 0.62 * (1.3 - floor(i / 3) * 0.35), 4.85 + floor(i / 3) * 0.72, FRONT - 0.42, 0.42, 0.52, 0.16, i % 2 ? rippe : putz, { skip: 'k', bottom: true });
  F.box(2.45, 4.3, FRONT - 0.36, 2.7, 0.3, 0.28, rippe, { skip: 'k', bottom: true });
  F.rect(2.45, 0.5, FRONT - 0.44, 2.3, 3.8, tor);
  if (!lod) F.rect(2.45, 0.5, FRONT - 0.43, 0.05, 3.8, dunkel);
  for (let i = 0; i < (lod ? 1 : 3); i++) F.box(2.45, 0, FRONT + 0.9 - i * 0.4, 6.4 - i * 0.7, 0.2 + i * 0.17, 1.9 - i * 0.2, grau, { skip: 'kb' });
  // Darüber Gesimse, der kleine Balkon mit Wappen, ganz oben das Band aus schmalen Fenstern
  for (const y of [16.75, 21.1, 23.9]) F.box(m, y, FRONT - 0.42, x1 - x0 + 0.04, 0.24, 0.42, rippe, { skip: 'k', bottom: true });
  F.box(2.45, 17, FRONT - 0.1, 4.5, 0.24, 1.3, rippe, { skip: 'k', bottom: true });
  gelaender(b, 0.45, 4.5, 17.2, FRONT + 0.26, 12);
  fenster(b, 2.45, 17.5, 0.95, 2, FRONT - 0.5, { spitz: true });
  flach(b, [[-0.34, 0.8], [-0.34, 0.3], [0, 0], [0.34, 0.3], [0.34, 0.8]], 2.45, 19.95, FRONT - 0.46, FARBE.rot);
  const oben = [];
  for (const u of [-5.35, -2.15, 6.7, 9.65]) for (const k of [-1, 0, 1]) oben.push(u + k * 0.98);
  for (const u of [0.75, 1.95, 2.95, 4.2]) oben.push(u);
  for (const u of oben) scheibe(b, u, 21, (T, farbe, o) => T.rect(u, 21.5, FRONT - 0.475, 0.62, 2.1, farbe, o));
  if (!lod) for (const u of oben) F.box(u + 0.49, 21.4, FRONT - 0.46, 0.2, 2.4, 0.14, rippe, { skip: 'ktb' });
  for (const [u, w] of [[-3.5, 7.3], [8.05, 6.4]]) F.box(u, 24.4, FRONT - 0.7, w, 0.84, 0.36, putz, { bottom: true });
  if (!lod) for (let i = 0; i < 16; i++) { const u = i < 8 ? -6.7 + i * 0.92 : 5.3 + (i - 8) * 0.8; F.rect(u, 24.62, FRONT - 0.51, 0.4, 0.42, dunkel); }
  glockengiebel(b, 2.45);
  // Fahnen am Balkon
  for (const [u, farbe] of [[-1.6, FARBE.blau], [2.45], [6.4, FARBE.rot]]) {
    F.rod([u, 13.4, FRONT + 0.7], [u, 17.6, FRONT + 1.5], 0.05, FASSADE.weiss, { seg: 4 });
    const bahn = [[0.02, 14.3, 17.4], [0.3, 14.15, 17], [0.58, 14.05, 16.6], [0.86, 13.95, 16.2]];
    for (let i = 0; i < 3; i++) { const [[p, q, h], [c, d, e]] = [bahn[i], bahn[i + 1]]; F.quad([u + p, q, FRONT + 0.92], [u + c, d, FRONT + 0.94], [u + c, e, FRONT + 1.3], [u + p, h, FRONT + 1.44], farbe ?? [FARBE.blau, FASSADE.weiss, FARBE.rot][i], { beide: true }); }
  }
}
/** Die Uhr und darüber der offene Giebel mit drei Glocken zwischen zwei Pfeilern mit Fialen. */
function glockengiebel(b, x) {
  const { F, lod } = b;
  const { rippe, front: putz, dunkel, glocke, eisen } = FARBE;
  const n = lod ? 5 : 10;
  const z = FRONT - 0.55;
  F.box(x, 24.4, z, 4.7, 2.5, 1, putz, { skip: 'b' });
  F.box(x, 26.7, z, 4.9, 0.24, 1.2, rippe, { bottom: true });
  F.extrude([[x - 2.3, 26.94], [x + 2.3, 26.94], [x + 2.3, 28.6], [x + 1.5, 28.9], [x, 31.7], [x - 1.5, 28.9], [x - 2.3, 28.6]], z - 0.4, z + 0.4, rippe, { caps: 'fb', holes: [arch(x, 1.9, 27.1, 2.9, n, true), arch(x - 1.72, 0.62, 27.1, 1.35, n, true), arch(x + 1.72, 0.62, 27.1, 1.35, n, true)] });
  beide(s => {
    F.box(x + s * 2.32, 24.9, z + 0.1, 0.56, 4, 1.2, rippe, { skip: 'b' });
    F.frust(x + s * 2.32, 28.9, z + 0.1, 0.56, 0.6, 0.04, 0.04, 1.5, rippe, { skip: 'b' });
    F.rod([x + s * 1.6, 28.95, z], [x, 31.75, z], 0.16, rippe, { seg: 4 });
  });
  F.cyl(x, 31.6, z, 0.12, 0.03, 0.8, rippe, { seg: 5 });
  F.extrude(circle(1.02, lod ? 8 : 18).map(([p, q]) => [p + x, q + 25.55]), z + 0.5, z + 0.62, rippe, { caps: 'f' });
  F.extrude(circle(0.84, lod ? 8 : 18).map(([p, q]) => [p + x, q + 25.55]), z + 0.62, z + 0.64, FASSADE.weiss, { caps: 'f', sides: false });
  if (lod) return;
  for (let i = 0; i < 12; i++) b.at(x, 25.55, z + 0.65, 0, () => { const a = (i * PI) / 6; F.rod([Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0], [Math.sin(a) * 0.76, Math.cos(a) * 0.76, 0], 0.03, dunkel, { seg: 3 }); });
  F.rod([x, 25.55, z + 0.67], [x + 0.38, 25.8, z + 0.67], 0.04, dunkel, { seg: 3 });
  F.rod([x, 25.55, z + 0.67], [x - 0.12, 26.2, z + 0.67], 0.03, dunkel, { seg: 3 });
  for (const [u, y, r] of [[0, 28.5, 0.36], [-0.42, 27.5, 0.27], [0.42, 27.5, 0.27]]) {
    F.lathe(x + u, y, z, [[r, 0], [r * 0.8, r * 0.3], [r * 0.6, r], [r * 0.3, r * 1.3], [0.02, r * 1.4]], glocke, { seg: 8, bottom: true });
    F.rod([x - 0.9 + (y > 28 ? 0.3 : 0), y + r * 1.45, z], [x + 0.9 - (y > 28 ? 0.3 : 0), y + r * 1.45, z], 0.05, eisen, { seg: 4 });
  }
}

// ==== Turm Saint-Martial und der Durchgang =================================================================================================
function saintMartial(b) {
  const { F, lod } = b;
  const { turm, hell, eisen } = FARBE;
  const [x, w, v] = [14.8, 7, -0.95];
  F.box(x, 0, v - 5, w, 29.4, 10, turm, { skip: 'b' });
  // Wehrgang auf Kragsteinen mit kleinen Bögen dazwischen
  F.box(x, 30.4, v - 5, w + 0.9, 1.5, 10.9, hell, { bottom: true });
  F.box(x, 29.4, v - 5, w + 0.3, 1, 10.3, turm, { skip: 'b' });
  for (let i = 0; i <= (lod ? 0 : 5); i++) F.box(x - 3.3 + i * 1.32, 29.2, v + 0.26, 0.42, 1.2, 0.44, hell, { skip: 'kt', bottom: true });
  if (!lod) for (let i = 0; i < 5; i++) flach(b, arch(x - 2.64 + i * 1.32, 0.8, 29.5, 0.86, 5), 0, 0, v + 0.166, FARBE.dunkel);
  if (!lod) for (let i = 0; i <= 7; i++) F.box(x + 3.62, 29.2, v - 0.6 - i * 1.3, 0.3, 1.2, 0.42, hell, { skip: 't', bottom: true });
  zinnen(b, x - 3.95, x + 3.95, 31.9, v + 0.1, 5, hell);
  beide(s => b.at(x + s * 3.6, 0, v - 5, PI / 2, () => zinnen(b, -5.1, 5.1, 31.9, 0, 6, hell)));
  // Dahinter ragt links der ältere Teil mit seinen Zinnen über die Front
  F.box(9.3, 0, -11.3, 4.4, 28.4, 6.6, hell, { skip: 'b' });
  zinnen(b, 7.1, 11.3, 28.4, -8.3, 3, hell);
  beide(s => fenster(b, x + s * 0.55, 26.5, 0.66, 2, v, { spitz: true }));
  fenster(b, x + 0.1, 18.4, 1.3, 4.3, v, { kreuz: true, spitz: true });
  fenster(b, x + 0.1, 13.3, 1.3, 2.7, v, { kreuz: true });
  for (const u of [-0.75, 0.1, 0.95]) fenster(b, x + u, 9.9, 0.55, 1.45, v);
  if (!lod) for (const [u, y, s] of [[-2.2, 17, 1], [2.2, 17.2, -1], [2.1, 11.4, 1]]) F.rod([x + u - 0.6, y - 0.8 * s, v + 0.06], [x + u + 0.6, y + 0.8 * s, v + 0.06], 0.07, eisen, { seg: 4 }); // Zuganker
  F.box(x, 0, v + 0.1, w + 0.1, 1.1, 0.4, FARBE.grau, { skip: 'kb' });
}
function durchgang(b) {
  const { F, lod } = b;
  const { gasse, rippe, dunkel, grau, front: putz } = FARBE;
  const [x, w, v] = [21.15, 5.7, -1.35];
  const n = lod ? 6 : 12;
  F.box(x, 7.4, v - 4.5, w, 16.4, 9, gasse, { bottom: true });
  F.extrude([[x - w / 2, 0], [x + w / 2, 0], [x + w / 2, 7.4], [x - w / 2, 7.4]], v - 5, v, gasse, { caps: 'f', holes: [arch(x - 0.1, 4, 0, 6.9, n)] });
  F.extrude(arch(x - 0.1, 4.7, 0, 7.25, n), v, v + 0.12, rippe, { caps: 'f', holes: [arch(x - 0.1, 4, 0, 6.9, n)] });
  // Am Ende der dunklen Gasse ist es wieder hell
  F.rect(x, 0, v - 6.6, w, 7.4, dunkel);
  flach(b, arch(x - 0.1, 2.2, 0, 4.6, n), 0, 0, v - 6.5, putz);
  F.box(x + w / 2 - 0.2, 0, v - 6, 0.4, 7.4, 6, gasse, { skip: 'bt' });
  for (const y of [7.4, 12.9, 17.6]) F.box(x, y, v + 0.04, w + 0.06, 0.26, 0.3, rippe, { skip: 'k', bottom: true });
  for (const u of [-1.75, -0.95, 0.75, 1.55]) { fenster(b, x + u, 9.2, 0.5, 2.3, v, { spitz: true }); fenster(b, x + u, 13.6, 0.5, 2.7, v); }
  for (const u of [-1.3, 1.2]) fenster(b, x + u, 18.4, 1.25, 3, v, { kreuz: true });
  F.box(x, 22.9, v - 4.4, w + 0.3, 0.3, 9.4, rippe, { bottom: true });
  F.box(x, 23.2, v - 4.4, w + 0.1, 0.9, 9.2, gasse, { skip: 'b' });
  zinnen(b, x - w / 2, x + w / 2, 24.1, v - 0.1, 4, rippe, { h: 0.8, d: 0.6 });
  b.at(x + w / 2 - 0.25, 0, v - 4.5, PI / 2, () => zinnen(b, -4.4, 4, 24.1, 0, 5, rippe, { h: 0.8, d: 0.5 }));
  F.extrude([[x - 2.6, 24.1], [x - 0.7, 24.1], [x - 1.65, 26.7]], v - 0.9, v - 0.5, rippe, { caps: 'fb' });
  // Die rechte Seite zeigt die Fenster zur Gasse
  b.at(x + w / 2, 0, v - 4.5, PI / 2, () => { for (const [u, y] of [[-2.4, 9.4], [0.4, 9.4], [2.8, 9.4], [-2.4, 13.8], [0.4, 13.8], [2.8, 13.8], [-1, 18.6], [2.2, 18.6]]) fenster(b, u, y, 0.95, 2.4, 0, { kreuz: y > 18 }); F.box(0, 0, 0.06, 9.1, 1, 0.24, grau, { skip: 'kb' }); });
}

/** Der Turm der Magdalena: helle alte Mauer mit Zinnen, zwei Kreuzfenster, darunter das große Fenster mit Maßwerk. */
function magdalena(b) {
  const { F, lod } = b;
  const { hell, rippe, grau, dunkel, gasse } = FARBE;
  const [x, w, v] = [27.4, 7.1, -2.5];
  F.box(x, 0, v - 5.5, w, 25.4, 11, hell, { skip: 'b' });
  F.box(x, 25.4, v - 5.5, w + 0.24, 0.3, 11.24, rippe, { bottom: true });
  for (const [u, k, s, q] of [[x, v - 0.35, w, 0.7], [x + w / 2 - 0.35, v - 5.5, 0.7, 11], [x - w / 2 + 0.35, v - 5.5, 0.7, 11]]) F.box(u, 25.7, k - (s > 1 ? 0 : 0.02), s - (s > 1 ? 1.44 : 0), 0.9, q - (s > 1 ? 0 : 0.04), hell, { skip: 'b' });
  zinnen(b, x - w / 2 + 0.04, x + w / 2 - 0.04, 26.6, v - 0.35, 4, hell, { h: 1.1 });
  beide(s => b.at(x + s * (w / 2 - 0.35), 0, v - 5.5, PI / 2, () => zinnen(b, -5.4, 5.4, 26.6, 0, 6, hell, { h: 1.1 })));
  for (const u of [-1.6, 1.7]) fenster(b, x + u, 17.4, 1.15, 2.3, v, { kreuz: true, spitz: true });
  // Drei Bahnen, darüber ein Vierpass
  const [m, y] = [x + 0.1, 9.4];
  fenster(b, m, y, 2.9, 5.6, v, { spitz: true });
  if (!lod) {
    for (const u of [-0.5, 0.5]) F.box(m + u, y, v + 0.05, 0.14, 3.6, 0.1, rippe, { skip: 'kb' });
    for (const u of [-1, 0, 1]) F.extrude(arch(m + u, 0.98, y + 2.6, 1.3, 6, true), v + 0.04, v + 0.1, rippe, { caps: 'f', holes: [arch(m + u, 0.74, y + 2.6, 1.12, 6, true)] });
    for (const [p, q, k] of [[-0.42, 4.2, 0.34], [0.42, 4.2, 0.34], [0, 4.78, 0.32]]) F.extrude(circle(k, 10).map(([a, c]) => [a + m + p, c + y + q]), v + 0.04, v + 0.1, rippe, { caps: 'f', holes: [circle(k - 0.12, 8).map(([a, c]) => [a + m + p, c + y + q])] });
    fenster(b, m, 6.2, 1.2, 1.3, v, { rahmen: grau });
    const farben = [mix(hell, STEIN.kalk, 0.5), mix(hell, STEIN.bruch, 0.35), gasse];
    for (let k = 0; k < 27; k++) for (let i = 0; i < 6; i++) { // geflickte Quader
      const [p, q] = [zufall(i + 31, k * 2.9), zufall(k + 9, i * 4.1)];
      const [u, h] = [x - 3 + i * 1.1 + (k % 2) * 0.45, 1.4 + k * 0.86];
      if (p < 0.26 && !(Math.abs(u - m) < 2.3 && h > 5.4 && h < 15.6) && !(h > 16.4 && h < 20.4)) F.rect(u, h, v + 0.012, 0.94, 0.5, farben[floor(q * 3)]);
    }
  }
  F.box(x, 0, v + 0.12, w + 0.1, 1.2, 0.4, grau, { skip: 'kb' });
  b.at(x + w / 2, 0, v - 5.5, PI / 2, () => { for (const u of [-3.2, 0.2, 3.4]) { fenster(b, u, 17.4, 1.05, 2.2, 0, { kreuz: true, spitz: true }); fenster(b, u, 9.6, 1.05, 3.2, 0, { spitz: true }); } F.box(0, 0, 0.08, 11, 1.2, 0.3, grau, { skip: 'kb' }); if (!lod) for (const u of [-4.8, 4.9]) F.rect(u, 14, 0.012, 0.12, 2.4, dunkel); });
}

export const palastNarbonne = davorFrei(quader(bauwerk(44, 14.6, 34, b => b.xf([-3.5 * S, 0, 0], [0, 0, 0], S, () => {
  donjon(b);
  front(b);
  saintMartial(b);
  durchgang(b);
  magdalena(b);
})), [FARBE.donjon, FARBE.front, FARBE.turm, FARBE.gasse, FARBE.hell]));
