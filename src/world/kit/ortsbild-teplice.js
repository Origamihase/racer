// Teplice, das Kaiserbad (Císařské lázně) von der Gartenseite, wie man es vom Brunnen Pampeliška davor sieht: unten der Säulengang mit der
// Terrasse, darüber der helle Mittelbau mit seinen Balkonen und dem Aufsatz, rechts und links die rosa Flügel unter dem Schieferdach.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Wände der Flügel stehen bei z = 0, der Säulengang davor.
import { FASSADE, HOLZ, LACK, DECKE, PAL as P, STEIN } from './palette.js';
import { DACH } from '../../curve.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { schrift } from './ortsbild-bauwerke.js';
import { arch } from './haus-bau.js';
import { circle, grow, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flach, leiste, oval } from './ortsbild-landsberg.js';

const rosa = mix(FASSADE.weiss, LACK.rosa, 0.17);
const FARBE = {
  wand: mix(rosa, STEIN.tufflicht, 0.16), mitte: mix(FASSADE.weiss, rosa, 0.45), weiss: FASSADE.weiss, hell: mix(FASSADE.weiss, FASSADE.nebel, 0.45), matt: mix(rosa, FASSADE.kiesel, 0.5),
  fuss: mix(mix(LACK.lachs, LACK.rosa, 0.35), FASSADE.nebel, 0.42), lachs: mix(STEIN.tufflicht, LACK.lachs, 0.18), fuge: mix(rosa, STEIN.granit, 0.42),
  sprosse: mix(FASSADE.weiss, FASSADE.frost, 0.5), glas: mix(LACK.graphit, LACK.himmel, 0.34), tief: mix(LACK.graphit, P.ink, 0.35), halle: mix(LACK.graphit, P.ink, 0.2), platte: mix(FASSADE.kiesel, STEIN.granit, 0.4),
  schiefer: mix(DECKE.schiefer, LACK.taube, 0.3), kante: mix(DECKE.anthrazit, P.ink, 0.45), haube: mix(DECKE.anthrazit, P.ink, 0.25), eisen: DUNKEL,
  holz: mix(HOLZ.honig, LACK.ocker, 0.3), gold: P.gold, lampe: FASSADE.nebel,
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const WAND = { skip: 'kb' };

// ---- Der Grundriss und die Höhen -------------------------------------------------------------------------------------------------
const H = 22.1; // halbe Länge der Gartenfront
const D = 16.5; // so weit steht das Haus im Spiel nach hinten, in echt ist es 38 m tief
const R = 12.4; // halbe Breite des Mittelbaus
const RZ = 0.4; // so weit springt er vor
const SR = 12.4; // ab hier springt an den Seiten der mittlere Teil vor
const SV = 0.4;
const LOGGIA = 3.75; // halbe Breite der offenen Mitte
const TIEFE = -1; // ihre Rückwand
const [B1, B2, OBEN] = [11.2, 15.6, 19]; // Böden der beiden Balkone, Decke der Loggia
const TRAUFE = 20.4;
const FLUEGEL = [14.2, 17.35, 20.5]; // die Achsen der Flügel
const MITTE = [5.2, 7.8, 10.45]; // die Achsen des Mittelbaus
const SEITE = [2, 4.9, 7.8, 10.7]; // die Achsen der Schmalseiten, gemessen von der Ecke
const KZ = 5.5; // Vorderkante des Säulengangs
const KX = 18.38; // sein Ende
const haus = v => grow([[-H - SV, -D], [H + SV, -D], [H + SV, -SR], [H, -SR], [H, 0], [R, 0], [R, RZ], [-R, RZ], [-R, 0], [-H, 0], [-H, -SR], [-H - SV, -SR]], v).map(([x, z]) => [x, Math.max(z, -D - 0.15 * v)]);
const gesims = (b, profil, farbe, o) => loft(b.F, profil.map(([v, y]) => [haus(v), y]), farbe, { bottom: true, ...o });
/** An beiden Schmalseiten dasselbe: x läuft an der Wand entlang, x = 0 ist die Ecke zur Gartenfront, s zählt nach hinten. */
function schmalseiten(b, fn) {
  b.at(H, 0, 0, Math.PI / 2, () => fn(1));
  b.at(-H, 0, 0, -Math.PI / 2, () => fn(-1));
}

// ---- Fenster und Schmuck ---------------------------------------------------------------------------------------------------------
/** Fensterflügel mit Pfosten und Querholz; y ist die Unterkante der Öffnung. */
function scheibe(b, x, y, w, h, z, wo) {
  const { F, G, lod } = b;
  F.rect(x, y, z, w, h, FARBE.sprosse);
  G.rect(x, y + 0.07, z + 0.015, w - 0.16, h - 0.14, FARBE.glas, { licht: b.brennt(wo, y) });
  F.rect(x, y + 0.06, z + 0.03, 0.12, h - 0.12, FARBE.sprosse);
  if (!lod) F.rect(x, y + h * 0.66, z + 0.034, w - 0.1, 0.11, FARBE.sprosse);
}
/** Fenster mit weißem Rahmen und Bank. art: Dreiecksgiebel 'spitz', runder Giebel 'rund', flacher Giebel 'flach', gerade 'gerade'. */
function fenster(b, x, y, w, h, wo, art, breit) {
  const { F, lod } = b;
  const { weiss, hell, matt } = FARBE;
  const o = y + h;
  if (lod) F.rect(x, y - 0.12, 0.08, w + 0.5, h + 0.34, weiss);
  else F.box(x, y - 0.02, 0.04, w + 0.46, h + 0.24, 0.1, weiss, WAND);
  scheibe(b, x, y, w, h, 0.095, wo);
  if (!lod) F.box(x, y - 0.2, 0.12, w + 0.72, 0.17, 0.26, weiss, VORN);
  if (breit && !lod) for (const s of [-1, 1]) {
    // schmale Pilaster rechts und links
    F.box(x + s * (w / 2 + 0.48), y - 0.02, 0.05, 0.3, h - 0.1, 0.12, weiss, WAND);
    F.box(x + s * (w / 2 + 0.48), o - 0.12, 0.08, 0.4, 0.3, 0.2, hell, VORN);
  }
  if (art === 'gerade') {
    F.box(x, o + 0.2, 0.05, w + 0.46, 0.3, 0.12, weiss, WAND);
    F.box(x, o + 0.5, 0.14, w + 0.76, 0.13, 0.3, weiss, VORN);
    return;
  }
  const r = w / 2 + (breit ? 0.78 : 0.52);
  const n = lod ? 3 : 7;
  if (!lod) F.box(x, o + 0.22, 0.05, 2 * r - 0.3, 0.3, 0.12, weiss, WAND);
  F.box(x, o + 0.52, 0.2, 2 * r, 0.13, 0.42, weiss, VORN);
  const bogen = (q, k) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return [-t * q, (1 - t * t) * k]; });
  const giebel = art === 'rund' ? (q, k) => [[-q, 0], [q, 0], ...bogen(q, k - 0.1).map(([p, v]) => [p, v + 0.1])] : (q, k) => [[-q, 0], [q, 0], [q, 0.07], [0, k], [-q, 0.07]];
  const k = { rund: 0.56, flach: 0.5, spitz: 0.72 }[art];
  F.extrude(outward(giebel(r, k).map(([p, q]) => [x + p, o + 0.65 + q])), 0, 0.4, weiss, { caps: 'f' });
  if (!lod) flach(b, giebel(r - 0.3, k - 0.24), x, o + 0.71, 0.413, matt);
}
/** Bogenfenster mit breitem weißem Band und Schlussstein. */
function bogenfenster(b, x, y, w, h, wo, o = {}) {
  const { F, G, lod } = b;
  const { weiss, hell, sprosse } = FARBE;
  const n = lod ? 5 : 10;
  const rand = o.rand ?? 0.34;
  F.extrude(arch(x, w + 2 * rand, y - 0.02, h + rand, n), 0, 0.09, o.farbe ?? weiss, { caps: 'f', sides: !lod, bottom: true });
  F.extrude(arch(x, w, y, h, n), 0.09, 0.105, sprosse, FLACH);
  G.extrude(arch(x, w - 0.16, y + 0.08, h - 0.16, n), 0.105, 0.12, o.glas ?? FARBE.glas, { ...FLACH, licht: b.brennt(wo, y) });
  if (lod) return;
  const k = y + h - w / 2;
  F.rect(x, y + 0.06, 0.135, 0.11, h - 0.16, sprosse);
  F.rect(x, k - 0.06, 0.14, w - 0.1, 0.12, sprosse);
  for (const s of [-1, 1]) F.quad([x + s * 0.05 + 0.04, k, 0.137], [x + s * w * 0.33 + 0.05, k + w * 0.32, 0.137], [x + s * w * 0.33 - 0.05, k + w * 0.34, 0.137], [x + s * 0.05 - 0.04, k + 0.06, 0.137], sprosse);
  if (!o.glatt) F.frust(x, y + h - 0.04, 0.12, 0.28, 0.24, 0.42, 0.32, 0.56, hell, { skip: 'k', bottom: true });
}
/** Steinernes Geländer von x0 bis x1, seine Vorderseite bei z; pfeiler: die Stellen der kleinen Pfeiler. */
function gelaender(b, x0, x1, y, z, h, pfeiler = []) {
  const { F, lod } = b;
  const { weiss, hell, matt } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y, z - 0.14, l, 0.18, 0.28, weiss, { skip: 'b' });
  F.box(m, y + h - 0.15, z - 0.14, l + 0.02, 0.15, 0.34, weiss, { bottom: true });
  for (const x of pfeiler) F.box(x, y, z - 0.14, 0.42, h - 0.04, 0.33, weiss, { skip: 'b' });
  if (lod) return void F.box(m, y + 0.18, z - 0.14, l, h - 0.33, 0.12, matt, { skip: 'tb' });
  const n = Math.max(3, Math.round(l / 0.31));
  for (let i = 0; i < n; i++) F.frust(x0 + ((i + 0.5) / n) * l, y + 0.18, z - 0.14, 0.2, 0.2, 0.1, 0.1, h - 0.33, hell, { skip: 'tbk' });
}
/** Reihe kleiner Konsolen unter dem Dachgesims, von x0 bis x1. */
function konsolen(b, x0, x1, y, h, z, vor) {
  if (b.lod) return;
  const n = Math.round((x1 - x0) / 0.68);
  for (let i = 0; i < n; i++) b.F.box(x0 + ((i + 0.5) / n) * (x1 - x0), y, z + vor / 2, 0.24, h, vor, FARBE.hell, { skip: 'kt', bottom: true });
}
/** Hoher Pilaster über zwei Stockwerke; quader: mit tiefen Fugen wie an den Ecken. */
function pilaster(b, x, w, quader) {
  const { F, lod } = b;
  const { weiss, hell } = FARBE;
  F.box(x, B1, 0.1, w + 0.3, 1.02, 0.26, weiss, WAND);
  F.box(x, 12.22, 0.08, w + 0.18, 0.2, 0.22, hell, VORN);
  if (quader && !lod) for (let i = 0; i < 11; i++) F.box(x, 12.44 + i * 0.57, 0.07, w, 0.51, 0.18, weiss, VORN);
  F.box(x, 12.4, 0.03, w - (quader ? 0.12 : 0), 6.4, quader ? 0.09 : 0.13, quader ? hell : weiss, WAND);
  F.box(x, 18.62, 0.07, w + 0.1, 0.22, 0.2, hell, VORN);
  F.box(x, 18.84, 0.09, w + 0.22, 0.32, 0.26, weiss, VORN);
}
/** Große Konsole unter einem Balkon mit Schnecke und Maske, Oberkante bei y. */
function balkonkonsole(b, x, y, z, vor) {
  const { F, lod } = b;
  const { weiss, hell } = FARBE;
  const profil = lod ? [[0, -1.75], [0.3, -1.7], [vor, -0.4], [vor, 0], [0, 0]] : [[0, -1.8], [0.3, -1.8], [0.4, -1.5], [0.3, -1.2], [0.46, -0.86], [vor * 0.72, -0.66], [vor, -0.34], [vor, 0], [0, 0]];
  b.at(x, y, z, -Math.PI / 2, () => F.extrude(outward(profil), -0.2, 0.2, weiss, { bottom: true }));
  if (lod) return;
  F.box(x, y - 1.36, z + 0.42, 0.32, 0.5, 0.24, hell, VORN);
  F.box(x, y - 0.56, z + vor * 0.86, 0.5, 0.34, 0.28, hell, VORN);
}

// ---- Die Flügel und die Schmalseiten ---------------------------------------------------------------------------------------------
/** Eine Fensterachse der rosa Wände, vom ersten Stock bis unters Dach. */
function achse(b, x, wo, spitz) {
  fenster(b, x, 6.95, 1.2, 2.4, wo, 'spitz', true);
  fenster(b, x, 11.86, 1.2, 2.45, wo + 0.3, spitz ? 'flach' : 'rund', true);
  fenster(b, x, 16.4, 1.16, 2.1, wo + 0.6, 'gerade');
}
/** Dachfenster unter runder schwarzer Haube, seine Vorderseite steht senkrecht über der Traufe. */
function gaube(b, x, wo) {
  const { F, G, lod } = b;
  const { haube, kante, sprosse, glas } = FARBE;
  const n = lod ? 4 : 8;
  const rund = (r, y, h) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * h]; });
  F.box(x, 20.6, -1.1, 1.36, 1.75, 1.9, haube, { skip: 'kbt' });
  b.dach(() => F.extrude(rund(0.96, 22.2, 0.78), -2.3, 0, kante, { caps: 'fb', bottom: true }));
  F.extrude(arch(x, 0.86, 20.9, 1.5, n), -0.15, -0.125, sprosse, FLACH);
  G.extrude(arch(x, 0.7, 20.98, 1.34, n), -0.125, -0.11, glas, { ...FLACH, licht: b.brennt(wo, 21) });
  if (lod) return;
  F.rect(x, 20.96, -0.095, 0.09, 1.3, sprosse);
  F.box(x, 22.05, -0.02, 1.7, 0.16, 0.3, kante, VORN);
}
/** Flaches rundes Dachfenster, eine „Fledermaus“ aus Schiefer. */
function auge(b, x, z, w, wo) {
  const { F, G, lod } = b;
  const n = lod ? 4 : 8;
  const rund = (r, h) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [x + Math.cos(a) * r, 21.1 + Math.sin(a) * h]; });
  b.dach(() => F.extrude(rund(w, w * 0.95), z - 2, z, FARBE.kante, { caps: 'f' }));
  G.extrude(rund(w * 0.66, w * 0.6), z, z + 0.015, FARBE.glas, { ...FLACH, licht: b.brennt(wo, 21) });
}
function fluegel(b, s) {
  const { F, lod } = b;
  const { weiss, fuss, lachs, tief, wand } = FARBE;
  for (const [i, x] of FLUEGEL.entries()) {
    achse(b, s * x, s * (20 + i), i === 1);
    if (i < 2) { gaube(b, s * x, s * (60 + i)); bogenfenster(b, s * x, 1.5, 1.25, 3, s * (10 + i), { glas: tief, farbe: fuss, rand: 0.2, glatt: true }); }
  }
  auge(b, s * 20.5, -0.16, 0.7, s * 63);
  // Unter dem Säulengang ist die Wand lachsfarben, daneben ein hohes Bogenfenster in Weiß
  F.rect(s * (R + KX - 0.7) / 2, 1.2, 0.016, KX - 0.7 - R, 4.1, lachs);
  bogenfenster(b, s * 20.5, 1.6, 1.5, 3.2, s * 12, { rand: 0.24 });
  leiste(b, s * (H + R) / 2, 16.02, H - R - 0.02, 0.16, 0.09, weiss);
  konsolen(b, s > 0 ? R + 0.8 : -H - 0.6, s > 0 ? H + 0.6 : -R - 0.8, 19.62, 0.3, 0.04, 0.5);
  if (lod) return;
  // Felder in der Brüstung unter dem ersten Stock und die Fugen im Putz daneben
  F.box(s * 20.4, 6.16, 0.09, 2.5, 0.52, 0.06, wand, WAND);
  for (let i = 0; i < 9; i++) for (const [x0, x1] of [[KX + 0.1, 19.4], [21.6, H]]) F.rect(s * (x0 + x1) / 2, 1.62 + i * 0.44, 0.012, x1 - x0, 0.06, FARBE.fuge);
}
/** Eine Schmalseite: vier Achsen, dahinter der Anfang des vorspringenden Mittelteils. */
function schmalseite(b, s) {
  const { F, lod } = b;
  const { weiss, fuge, wand } = FARBE;
  const zu = x => (s > 0 ? x : -x); // rechts läuft x von der Ecke nach hinten, links umgekehrt
  for (const [i, x] of SEITE.entries()) {
    achse(b, zu(x), s * (30 + i), i % 2 === 1);
    bogenfenster(b, zu(x), 1.6, 1.4, 3.2, s * (36 + i), { rand: 0.24 });
    if (i) gaube(b, zu(x), s * (66 + i));
    else auge(b, zu(x), -0.16, 0.7, s * 66);
    if (!lod) gelaender(b, zu(x) - 0.75, zu(x) + 0.75, 6.02, 0.12, 0.86);
  }
  leiste(b, zu(SR / 2), 16.02, SR - 0.02, 0.16, 0.09, weiss);
  konsolen(b, s > 0 ? -0.6 : -SR + 0.5, s > 0 ? SR - 0.5 : 0.6, 19.62, 0.3, 0.04, 0.5);
  if (!lod) for (let i = 0; i < 9; i++) for (const [x0, x1] of [[0.02, 0.96], [3.04, 3.86], [5.94, 6.76], [8.84, 9.66], [11.74, SR]]) F.rect(zu((x0 + x1) / 2), 1.62 + i * 0.44, 0.012, x1 - x0, 0.06, fuge);
  // der Mittelteil: rustizierte Ecke, eine Achse, oben das Geländer
  b.at(0, 0, SV, 0, () => {
    pilaster(b, zu(SR + 0.5), 0.84, true);
    bogenfenster(b, zu(15.1), 6.95, 1.3, 3, s * 40);
    bogenfenster(b, zu(15.1), 1.6, 1.4, 3.2, s * 41, { rand: 0.24 });
    fenster(b, zu(15.1), 12.2, 1.2, 2.2, s * 42, 'rund');
    fenster(b, zu(15.1), 16.3, 1.16, 2.1, s * 43, 'gerade');
    F.box(zu(SR + 0.5), 6.9, 0.05, 0.9, 3.3, 0.14, weiss, WAND);
    F.box(zu(SR + 0.5), 1.3, 0.05, 0.9, 4.2, 0.16, wand, WAND);
    konsolen(b, s > 0 ? SR : -D, s > 0 ? D : -SR, 19.62, 0.3, 0.04, 0.5);
    gelaender(b, s > 0 ? SR + 0.1 : -D, s > 0 ? D : -SR - 0.1, TRAUFE, 0.42, 0.9, [zu(SR + 0.34)]);
  });
}

// ---- Der Mittelbau ---------------------------------------------------------------------------------------------------------------
/** Balkon der Loggia: Platte, vier Konsolen, Geländer mit Pfeilern. */
function mittelbalkon(b, y, innen) {
  const { F } = b;
  const { weiss, hell } = FARBE;
  const [r, z] = [4.3, RZ + 1.35];
  const plan = v => [[-innen, TIEFE - 0.02], [innen, TIEFE - 0.02], [innen, RZ + 0.012], [r + v, RZ + 0.012], [r + v, z + v], [-r - v, z + v], [-r - v, RZ + 0.012], [-innen, RZ + 0.012]];
  loft(F, [[plan(-0.12), y - 0.44], [plan(-0.12), y - 0.24], [plan(0.06), y - 0.2], [plan(0.06), y + 0.02]], weiss, { bottom: true });
  for (const x of [-3.95, -1.32, 1.32, 3.95]) balkonkonsole(b, x, y - 0.42, Math.abs(x) > 2 ? RZ : RZ - 0.02, 1.1);
  gelaender(b, -r, r, y + 0.02, z, 0.92, [-r + 0.2, -1.32, 1.32, r - 0.2]);
  for (const s of [-1, 1]) b.at(s * r, 0, (RZ + z) / 2 - 0.12, s * Math.PI / 2, () => gelaender(b, -0.55, 0.55, y + 0.02, 0, 0.92));
  if (!b.lod) F.box(0, y - 0.62, TIEFE + 0.1, 2 * innen, 0.18, 0.2, hell, VORN);
}
/** Kleiner runder Balkon vor der mittleren Achse, darunter die Muschel. */
function seitenbalkon(b, x) {
  const { F, lod } = b;
  const { weiss, hell } = FARBE;
  const plan = v => [[-1.6 - v, 0.02], [1.6 + v, 0.02], [1.56 + v, 0.6 + v], [0.95 + v / 2, 1.12 + v], [-0.95 - v / 2, 1.12 + v], [-1.56 - v, 0.6 + v]];
  b.at(x, 0, RZ, 0, () => {
    loft(F, [[plan(-0.7).map(([p, q]) => [p, Math.max(0.02, q)]), B1 - 0.62], [plan(-0.16).map(([p, q]) => [p, Math.max(0.02, q)]), B1 - 0.3], [plan(0.06).map(([p, q]) => [p, Math.max(0.02, q)]), B1 - 0.22], [plan(0.06).map(([p, q]) => [p, Math.max(0.02, q)]), B1 + 0.02]], weiss, { bottom: true });
    F.lathe(0, B1 - 1.3, 0.02, lod ? [[0.1, 0], [0.62, 0.7]] : [[0.08, 0], [0.24, 0.14], [0.5, 0.42], [0.64, 0.7]], hell, { seg: lod ? 4 : 8, a0: -Math.PI / 2, a1: Math.PI / 2, sz: 0.9 });
    gelaender(b, -0.98, 0.98, B1 + 0.02, 1.14, 0.9, [-0.96, 0.96]);
    for (const s of [-1, 1]) {
      const [p, q] = [[s * 1.58, 0.58], [s * 1.02, 1.06]];
      b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, s * Math.atan2(0.48, 0.56), () => gelaender(b, -0.34, 0.34, B1 + 0.02, 0.03, 0.88));
      b.at(s * 1.6, 0, 0.3, s * Math.PI / 2, () => gelaender(b, -0.26, 0.28, B1 + 0.02, 0, 0.88));
    }
  });
}
/** Eine Seite des Mittelbaus: drei Achsen zwischen Pilastern. */
function mittelseite(b, s) {
  const { F, lod } = b;
  const { weiss, hell, matt, lachs, fuss, tief } = FARBE;
  b.at(0, 0, RZ, 0, () => {
    for (const [i, x] of MITTE.entries()) {
      bogenfenster(b, s * x, 6.96, 1.36, 2.9, s * (50 + i));
      fenster(b, s * x, 11.9, 1.2, 2.45, s * (53 + i), i === 1 ? 'flach' : 'rund');
      fenster(b, s * x, 16.3, 1.16, 2.15, s * (56 + i), 'gerade');
      // das Feld mit dem Kreis unter dem Fenster
      if (i !== 1 && !lod) { leiste(b, s * x, 11.28, 1.7, 0.4, 0.04, hell); flach(b, circle(0.13, 7), s * x, 11.48, 0.055, matt); }
    }
    for (const x of [7.8, 10.45]) bogenfenster(b, s * x, 1.5, 1.25, 3, s * (13 + x), { glas: tief, farbe: fuss, rand: 0.2, glatt: true });
    F.rect(s * (R + 5.5) / 2, 1.2, 0.016, R - 5.5 - 0.04, 4.1, lachs);
    for (const [x, w, q] of [[4.16, 0.8, true], [6.5, 0.62], [9.13, 0.62], [11.84, 0.96, true]]) {
      pilaster(b, s * x, w, q);
      F.box(s * x, 6.9, 0.05, w, 3.16, 0.14, weiss, WAND);
      F.box(s * x, 9.72, 0.08, w + 0.16, 0.3, 0.24, hell, VORN);
    }
  });
  seitenbalkon(b, s * 7.8);
  konsolen(b, s > 0 ? 0 : -R - 0.6, s > 0 ? R + 0.6 : 0, 19.62, 0.3, RZ + 0.04, 0.5);
  // Geländer auf dem Dach des Mittelbaus
  b.at(0, 0, RZ + 0.42, 0, () => gelaender(b, s > 0 ? 6.75 : -R - 0.42, s > 0 ? R + 0.42 : -6.75, TRAUFE, 0, 0.95, [s * (R + 0.22), s * 9.6]));
  b.at(s * (R + 0.42), 0, RZ - 0.36, s * Math.PI / 2, () => gelaender(b, -0.6, 0.5, TRAUFE, 0, 0.93));
}
/** Die offene Mitte: hinten in zwei Stockwerken je drei Fenster, davor die Balkone. */
function loggia(b) {
  const { F, lod } = b;
  const { weiss, matt } = FARBE;
  b.at(0, 0, TIEFE, 0, () => {
    for (const [i, x] of [-1.95, 0, 1.95].entries()) {
      F.box(x, B1 + 0.02, 0.03, 1.5, 2.75, 0.08, weiss, WAND);
      scheibe(b, x, B1 + 0.24, 1.12, 2.4, 0.075, 80 + i);
      F.box(x, B2 + 0.02, 0.03, 1.5, 2.75, 0.08, weiss, WAND);
      scheibe(b, x, B2 + 0.24, 1.12, 2.4, 0.075, 84 + i);
    }
  });
  mittelbalkon(b, B1, LOGGIA - 0.01);
  mittelbalkon(b, B2, LOGGIA - 0.01);
  // darunter im ersten Stock drei schmale Fenster, das Feld darüber
  b.at(0, 0, RZ, 0, () => {
    for (const [i, x] of [-2.05, 0, 2.05].entries()) {
      F.box(x, 6.94, 0.04, 1.66, 2.3, 0.1, weiss, WAND);
      scheibe(b, x, 6.98, 1.2, 2.05, 0.095, 88 + i);
      if (!lod) leiste(b, x, 9.34, 1.3, 0.5, 0.04, matt);
    }
  });
}
/** Der Aufsatz über der Mitte mit seinen Bogenfenstern, dem runden Giebel und den Vasen. */
function aufsatz(b) {
  const { F, lod } = b;
  const { mitte, weiss, hell } = FARBE;
  const [r, y0, y1] = [6.6, TRAUFE, 23.6];
  const z = RZ + 0.3;
  F.box(0, y0, (z - 4) / 2, 2 * r, y1 - y0 + 0.1, z + 4, mitte, { skip: 'bt' });
  const plan = v => [[-r - v, -4], [r + v, -4], [r + v, z + v], [-r - v, z + v]];
  loft(F, lod ? [[plan(0.1), y1], [plan(0.44), 23.9], [plan(0.44), 24.12]] : [[plan(0.06), 23.42], [plan(0.1), 23.6], [plan(0.12), 23.74], [plan(0.42), 23.84], [plan(0.46), 24.12]], weiss, { bottom: true });
  b.at(0, 0, z, 0, () => {
    for (const [i, x] of [-5.2, -1.6, 0, 1.6, 5.2].entries()) {
      const [w, h] = i === 2 ? [1.3, 2.3] : i % 4 ? [0.92, 2.06] : [1.2, 2.2];
      bogenfenster(b, x, 20.66, w, h, 90 + i, { rand: 0.16, glatt: true });
    }
    for (const x of [6.22, 3.98, 2.5]) for (const s of [-1, 1]) {
      F.box(s * x, y0, 0.05, 0.5, 3.04, 0.14, weiss, WAND);
      if (!lod) F.box(s * x, 23.02, 0.08, 0.62, 0.18, 0.22, hell, VORN);
    }
    for (const s of [-1, 1]) {
      if (!lod) { leiste(b, s * 3.24, 21, 0.76, 0.96, 0.04, hell); leiste(b, s * 3.24, 22.2, 0.76, 0.56, 0.04, hell); }
      // Vasen auf dem Gesims
      for (const x of [6.3, 3.6]) F.lathe(s * x, 24.12, 0.1, lod ? [[0.24, 0], [0.12, 0.3], [0.3, 0.6], [0.05, 0.95]] : [[0.24, 0], [0.24, 0.16], [0.1, 0.26], [0.28, 0.5], [0.3, 0.66], [0.14, 0.78], [0.12, 0.88], [0.02, 1.02]], weiss, { seg: lod ? 4 : 7 });
    }
    // der runde Giebel mit dem Wappen zwischen Ranken
    const n = lod ? 5 : 12;
    const bogen = (q, k, y) => [[-q, y], [q, y], ...Array.from({ length: n + 1 }, (_, i) => { const t = 1 - (i / n) * 2; return [t * q, y + 0.12 + Math.sqrt(Math.max(0, 1 - (t * 0.92) ** 2)) * k - 0.39 * k]; })];
    F.extrude(outward([[-2.76, 23], [2.76, 23], [2.76, 24.06], ...bogen(2.86, 1.7, 24).slice(2), [-2.76, 24.06]]), -1.2, 0.54, weiss, { caps: 'fb', bottom: true });
    F.extrude(outward([[-2.42, 23.14], [2.42, 23.14], ...bogen(2.42, 1.42, 24).slice(2)]), 0.54, 0.552, lod ? hell : FARBE.fuge, FLACH);
    F.lathe(0, 25.1, 0, lod ? [[0.26, 0], [0.12, 0.3], [0.3, 0.52], [0.02, 0.96]] : [[0.26, 0], [0.26, 0.22], [0.12, 0.3], [0.3, 0.52], [0.24, 0.72], [0.02, 0.96]], weiss, { seg: lod ? 4 : 7 });
    if (lod) return void flach(b, oval(1.7, 0.42, 6), 0, 24.02, 0.57, weiss);
    F.extrude(outward(oval(0.36, 0.5, 9).map(([p, q]) => [p, q + 24.12])), 0.55, 0.66, weiss, { caps: 'f' });
    flach(b, oval(0.22, 0.32, 8), 0, 24.12, 0.675, hell);
    for (const s of [-1, 1]) for (const [x, y, p, q] of [[0.62, 24.3, 0.22, 0.34], [1.02, 24.14, 0.24, 0.27], [1.44, 24.02, 0.22, 0.2], [1.84, 23.92, 0.17, 0.15], [0.74, 23.74, 0.3, 0.13], [1.28, 23.66, 0.22, 0.1]]) flach(b, oval(p, q, 6), s * x, y, 0.575, weiss);
  });
}

// ---- Das Dach --------------------------------------------------------------------------------------------------------------------
function dach(b) {
  const { F } = b;
  const { schiefer, kante } = FARBE;
  const ring = (x, z0, z1, y) => [[[-x, z1], [x, z1], [x, z0], [-x, z0]], y];
  // ebenso über der Mitte der Schmalseiten
  const eck = (s, x0, x1, z, y, z0 = -D) => [[[s * x0, z0], [s * x1, z0], [s * x1, z], [s * x0, z]], y];
  b.dach(() => {
    loft(F, [ring(H + 0.2, 0.2, -D, TRAUFE - 0.06), ring(H - 2, -2, -D, 23.7)], schiefer, { top: false });
    // über der Mitte steigt es höher
    loft(F, [ring(R + 0.05, RZ + 0.12, -12.2, TRAUFE - 0.02), ring(R - 2, -1.9, -10.4, 25)], schiefer, { top: false });
    for (const s of [-1, 1]) loft(F, [eck(s, 15, H + SV - 0.12, -SR - 0.1, TRAUFE - 0.03), eck(s, 15, H - 1.9, -SR - 1.5, 25)], schiefer, { top: false });
  }, DACH);
  // oben ein dunkler Rand aus Blech
  b.dach(() => {
    loft(F, [ring(H - 1.84, -1.84, -D, 23.6), ring(H - 1.84, -1.84, -D, 23.9), ring(H - 7, -7, -D, 24.9)], kante, { bottom: true });
    loft(F, [ring(R - 1.8, -1.7, -10.6, 24.9), ring(R - 1.8, -1.7, -10.6, 25.34)], kante, { bottom: true });
    for (const s of [-1, 1]) loft(F, [eck(s, 14.9, H - 1.7, -SR - 1.3, 24.9, -D - 0.08), eck(s, 14.9, H - 1.7, -SR - 1.3, 25.34, -D - 0.08)], kante, { bottom: true });
  });
  b.at(0, 0, RZ, 0, () => { for (const x of [-9, 7.6, 9.2]) auge(b, x, 0, 0.6, 70 + x); });
}

// ---- Der Säulengang mit der Terrasse ---------------------------------------------------------------------------------------------
/** Pfeiler mit rosa Fuß, tiefen Fugen und weißem Kopf. */
function eckpfeiler(b, x, z) {
  const { F, lod } = b;
  const { fuss, wand, weiss, hell } = FARBE;
  F.box(x, 0, z, 1.28, 1.02, 1.1, fuss, { skip: 'b' });
  F.box(x, 0.98, z, 0.94, 3.72, 0.84, hell, { skip: 'tb' });
  if (lod) F.box(x, 1.06, z, 1.04, 3.5, 0.94, wand, { skip: 'tb' });
  else for (let i = 0; i < 8; i++) F.box(x, 1.08 + i * 0.45, z, 1.06, 0.38, 0.96, wand, { bottom: true });
  F.box(x, 4.68, z, 1.18, 0.4, 1.02, weiss, { bottom: true });
}
function saeule(b, x, z) {
  const { F, lod } = b;
  const { fuss, weiss, hell } = FARBE;
  F.box(x, 0, z, 0.98, 0.5, 0.98, fuss, { skip: 'b' });
  F.box(x, 0.5, z, 0.66, 4.3, 0.66, weiss, { skip: 'tb' });
  F.box(x, 4.72, z, 0.92, 0.36, 0.92, weiss, { bottom: true });
  if (!lod) { F.box(x, 0.5, z, 0.82, 0.18, 0.82, hell, { skip: 'b' }); F.box(x, 4.46, z, 0.76, 0.1, 0.76, hell, { bottom: true }); }
}
/** Der verglaste Eingang mit seinem Rahmen aus hellem Holz. */
function eingang(b) {
  const { F, G, lod } = b;
  const { halle, holz, sprosse, tief, eisen, glas } = FARBE;
  const z = KZ - 0.95;
  G.box(0, 0.2, z / 2, 12.1, 4.9, z, halle, { skip: 'kbt' });
  b.at(0, 0, z, 0, () => {
    for (const x of [-6, -4.6, -3.1, -1.72, 1.72, 3.1, 4.6, 6]) F.box(x, 0.21, 0.02, 0.07, 4.87, 0.06, eisen, { skip: 'kbt' });
    if (!lod) for (const s of [-1, 1]) F.box(s * 3.85, 2.3, 0.02, 4.2, 0.07, 0.06, eisen, VORN);
    F.box(0, 0.21, 0.1, 2.9, 3.67, 0.3, holz, WAND);
    F.rect(0, 0.21, 0.262, 2.36, 3.33, sprosse);
    G.rect(0, 2.72, 0.275, 2.2, 0.72, glas);
    G.rect(0, 0.21, 0.275, 1.06, 2.07, tief);
    for (const s of [-1, 1]) G.rect(s * 0.86, 0.24, 0.275, 0.46, 2.04, glas);
    if (!lod) schrift(F, 'CÍSAŘSKÉ LÁZNĚ', (u, v) => [u * 0.19, 2.4 + v * 0.19, 0.28], eisen, 0.16);
  });
}
function saeulengang(b) {
  const { F, G, lod } = b;
  const { weiss, hell, matt, eisen, lampe, fuss, gold } = FARBE;
  const z = KZ - 0.55;
  const abstand = (KX - 0.55 - 3.1) / 5;
  for (const s of [-1, 1]) {
    eckpfeiler(b, s * 3.1, z);
    for (let i = 1; i < 5; i++) saeule(b, s * (3.1 + i * abstand), z);
    eckpfeiler(b, s * (KX - 0.55), z);
    // an der Wand und dazwischen steht noch je ein Pfeiler
    saeule(b, s * (KX - 0.5), 2.5);
    F.box(s * (KX - 0.5), 0, 0.16, 0.8, 5.1, 0.34, weiss, WAND);
    F.box(s * (KX - 0.5), 0, 0.2, 0.96, 0.96, 0.42, fuss, WAND);
  }
  // Gebälk und Gesims laufen an drei Seiten um, oben liegt die Terrasse
  F.box(0, 0, (KZ - 0.3) / 2, 2 * KX - 0.6, 0.21, KZ - 0.3, FARBE.platte, { skip: 'kb' });
  const plan = v => [[-KX - v, 0.01], [KX + v, 0.01], [KX + v, KZ + v], [-KX - v, KZ + v]];
  loft(F, [[plan(-0.1), 5.06], [plan(-0.1), 5.34], [plan(-0.04), 5.38], [plan(-0.04), 5.6], [plan(0.14), 5.72], [plan(0.18), 5.92]].filter((_, i) => !lod || i !== 1), weiss, { bottom: true });
  const l = 2 * KX;
  F.box(0, 5.9, KZ - 0.2, l, 0.94, 0.36, hell, { skip: 'b' });
  F.box(0, 6.78, KZ - 0.2, l + 0.12, 0.14, 0.5, weiss, { bottom: true });
  for (const s of [-1, 1]) {
    F.box(s * (KX - 0.18), 5.9, (KZ - 0.36) / 2, 0.36, 0.94, KZ - 0.4, hell, { skip: 'kfb' });
    F.box(s * (KX - 0.18), 6.78, (KZ - 0.44) / 2, 0.5, 0.14, KZ - 0.46, weiss, { skip: 'kf', bottom: true });
  }
  const stellen = [3.1, ...[1, 2, 3, 4].map(i => 3.1 + i * abstand), KX - 0.4];
  b.at(0, 0, KZ, 0, () => {
    for (const s of [-1, 1]) for (const [i, x] of stellen.entries()) {
      F.box(s * x, 5.93, 0, 0.7, 0.86, 0.1, weiss, WAND);
      if (i < 5 && !lod) leiste(b, s * (x + (stellen[i + 1] - x) / 2), 6.1, stellen[i + 1] - x - 1, 0.5, 0.03, matt);
    }
    if (!lod) { leiste(b, 0, 6.1, 5.2, 0.5, 0.03, matt); flach(b, circle(0.2, 9), 0, 6.35, 0.045, weiss); }
  });
  // das Eisengeländer der Terrasse und die Kugellampen
  if (!lod) {
    for (const y of [7.2, 7.5]) {
      F.box(0, y, KZ - 0.2, l - 0.2, 0.05, 0.05, eisen, { bottom: true });
      for (const s of [-1, 1]) F.box(s * (KX - 0.2), y, KZ / 2 - 0.12, 0.05, 0.05, KZ - 0.3, eisen, { bottom: true });
    }
    for (let i = 0; i <= 14; i++) F.box((i / 14 - 0.5) * (l - 0.4), 6.92, KZ - 0.2, 0.05, 0.6, 0.05, eisen, { skip: 'b' });
  }
  for (const x of [-17.2, -12.9, -8.6, -4.3, 0, 4.3, 8.6, 12.9, 17.2]) {
    F.box(x + 0.9 * Math.sign(-x), 6.92, KZ - 0.2, 0.08, 0.86, 0.08, eisen, { skip: 'b' });
    G.ball(x + 0.9 * Math.sign(-x), 7.92, KZ - 0.2, 0.17, lampe, { ws: lod ? 4 : 7, hs: lod ? 2 : 4, licht: true });
  }
  // an der Seite steht der Name in goldenen Buchstaben
  for (const s of [-1, 1]) b.at(s * KX, 0, KZ / 2, s * Math.PI / 2, () => {
    if (lod) return void F.rect(0, 6.22, 0.012, 3.6, 0.36, gold);
    schrift(F, 'CÍSAŘSKÉ LÁZNĚ', (u, v) => [u * 0.4, 6.18 + v * 0.4, 0.014], gold);
  });
}

/** Das ganze Haus. */
function kaiserbad(b) {
  const { F, lod } = b;
  const { wand, mitte, weiss, hell, fuss } = FARBE;
  const [i, t] = [LOGGIA, TIEFE];
  const offen = [[-H - SV, -D], [H + SV, -D], [H + SV, -SR], [H, -SR], [H, 0], [R, 0], [R, RZ], [i, RZ], [i, t], [-i, t], [-i, RZ], [-R, RZ], [-R, 0], [-H, 0], [-H, -SR], [-H - SV, -SR]];
  loft(F, [[haus(0), 0], [haus(0), B1]], wand, { top: false });
  loft(F, [[offen, B1], [offen, OBEN]], wand, { top: false });
  loft(F, [[haus(0), OBEN], [haus(0), TRAUFE - 0.08]], wand, { bottom: true });
  // der Mittelbau ist fast weiß
  for (const s of [-1, 1]) F.rect(s * (R + i) / 2, B1, RZ + 0.008, R - i, OBEN - B1, mitte);
  F.rect(0, OBEN, RZ + 0.008, 2 * R - 0.02, 0.4, mitte);
  F.rect(0, 6.9, RZ + 0.008, 2 * R - 0.02, B1 - 6.9, mitte);
  gesims(b, [[0.14, 0], [0.14, 1.1], [0.04, 1.2]], fuss, { bottom: false, top: false });
  gesims(b, lod ? [[0.04, 5.5], [0.26, 5.86], [0.06, 6.02]] : [[0.04, 5.46], [0.08, 5.6], [0.26, 5.76], [0.3, 5.92], [0.06, 6]], weiss, { top: false });
  gesims(b, [[0.05, 6.76], [0.14, 6.82], [0.14, 6.92], [0.02, 6.94]], weiss, { top: false });
  gesims(b, lod ? [[0.05, 10.74], [0.34, 11.02], [0.05, 11.18]] : [[0.04, 10.3], [0.06, 10.74], [0.2, 10.86], [0.34, 10.98], [0.36, 11.1], [0.05, 11.18]].slice(1), weiss, { top: false });
  gesims(b, lod ? [[0.04, 19.22], [0.1, 19.6], [0.7, 19.98], [0.76, TRAUFE]] : [[0.04, 19.2], [0.1, 19.26], [0.1, 19.4], [0.04, 19.44], [0.04, 19.92], [0.6, 19.96], [0.66, 20.12], [0.78, 20.24], [0.8, TRAUFE]], hell);
  for (const s of [-1, 1]) { fluegel(b, s); mittelseite(b, s); }
  schmalseiten(b, s => schmalseite(b, s));
  loggia(b);
  aufsatz(b);
  dach(b);
  saeulengang(b);
  eingang(b);
}

export const kaiserbadTeplice = bauwerk(46.6, 18.4, 26.1, b => b.at(0, 0, -3.05, 0, () => kaiserbad(b)));
