// Monaco, das Casino von Monte-Carlo, wie man es vom Platz davor sieht: die zwei Türme mit ihren Schuppenkuppeln, dazwischen die Uhr mit
// den beiden Engeln, darunter das eiserne Vordach. Dahinter die grüne Kuppel und die hinteren Türme der Oper, der Salle Garnier.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz, die Wände der Flügel stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { schrift } from './ortsbild-bauwerke.js';
import { arch } from './haus-bau.js';
import { chamfer, circle, grow, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { beidseits, flach, leiste, oval, raute } from './ortsbild-landsberg.js';

const FARBE = {
  wand: mix(FASSADE.muschel, STEIN.gelbsand, 0.22), hell: mix(FASSADE.kalk, FASSADE.travertin, 0.45), licht: mix(FASSADE.creme, FASSADE.travertin, 0.5), matt: mix(FASSADE.kalk, STEIN.bruch, 0.42),
  marmor: mix(FASSADE.rosenstein, STEIN.granit, 0.72), rahmen: mix(FASSADE.lehm, FASSADE.rosenstein, 0.25), holz: mix(HOLZ.honig, HOLZ.laerche, 0.4), sprosse: mix(FASSADE.creme, PUTZ.frankreich[2], 0.4), glas: mix(LACK.graphit, P.ink, 0.5), tief: mix(DUNKEL, HOLZ.schwarz, 0.2), markise: mix(FASSADE.weiss, FASSADE.nebel, 0.35),
  bronze: mix(LACK.salbei, DECKE.anthrazit, 0.5), engel: mix(LACK.tanne, LACK.salbei, 0.35), eisen: mix(mix(P.marine, P.darkMetal, 0.6), P.ink, 0.3), gitter: mix(FASSADE.blech, FASSADE.frost, 0.35), scheibe: mix(FASSADE.nebel, LACK.himmel, 0.18), gold: P.gold, laterne: mix(FASSADE.licht, FASSADE.weiss, 0.5),
  schuppe: mix(FASSADE.creme, FASSADE.sand, 0.4), braun: mix(DECKE.braun, STEIN.bruch, 0.35), rippe: mix(LACK.ocker, DECKE.orange, 0.35), tuerkis: mix(LACK.see, LACK.tuerkis, 0.35), uhr: mix(FASSADE.tanne, LACK.see, 0.35), kranz: mix(DECKE.anthrazit, FASSADE.blech, 0.3), knauf: mix(FASSADE.zink, STEIN.bruch, 0.55),
  gelb: mix(LACK.sonne, PUTZ.nord[1], 0.35), gruen: mix(LACK.tanne, P.fir, 0.45), blau: mix(LACK.kornblume, HOLZ.blau, 0.35), weiss: FASSADE.weiss, weinrot: LACK.weinrot,
  kupfer: mix(LACK.tanne, DECKE.anthrazit, 0.4), kuppel: mix(DECKE.zinn, DECKE.anthrazit, 0.5), zink: mix(DECKE.blech, DECKE.zinn, 0.35), mosaik: mix(FASSADE.rosenstein, FASSADE.travertin, 0.4), stufe: mix(FASSADE.kiesel, STEIN.granit, 0.3), zifferblatt: FASSADE.weiss, tinte: P.ink,
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const STAB = { seg: 3, caps: true };

// ---- Der Grundriss und die Höhen -------------------------------------------------------------------------------------------------
const HALB = 22.3; // halbe Länge der Front
const D = 17;
const TURM = 8.12; // Mitte eines Turms
const TB = 4.15; // so breit ist er
const TZ = 1.8; // seine Vorderwand
const MZ = 1.1; // die Wand zwischen den Türmen
const [SIMS, OBEN] = [12.95, 13.6]; // das Hauptgesims
const STUFE = 1.62; // Höhe der Freitreppe
const ACHSEN = [12.74, 17.06]; // die Fenster der Flügel
const SEITE = 4.6; // so tief ist der Kopfbau, dahinter beginnt der runde Erker
const [ti, ta] = [TURM - TB / 2, TURM + TB / 2];
/** Umriss des ganzen Hauses, um v nach außen gezogen. */
const haus = v => grow([[-HALB, -D], [HALB, -D], [HALB, 0], [ta, 0], [ta, TZ], [ti, TZ], [ti, MZ], [-ti, MZ], [-ti, TZ], [-ta, TZ], [-ta, 0], [-HALB, 0]], v);
/** Umlaufendes Gesims: profil sind Stufen [Vorsprung, Höhe] von unten nach oben. */
const gesims = (b, profil, farbe, o) => loft(b.F, profil.map(([v, y]) => [haus(v), y]), farbe, { bottom: true, ...o });
/** Reihe kleiner Konsolen unter einem Gesims, von x0 bis x1. */
function konsolen(b, [x0, x1], y, h, vor, abstand, z = 0) {
  const n = Math.round((x1 - x0) / abstand);
  for (let i = 0; i < n; i++) b.F.box(x0 + ((i + 0.5) / n) * (x1 - x0), y, z + vor / 2, abstand * 0.42, h, vor, FARBE.hell, { skip: 'kt', bottom: true });
}
/** Steinernes Geländer mit bauchigen Docken von x0 bis x1, seine Vorderseite bei z. */
function gelaender(b, x0, x1, y, z, h) {
  const { F, lod } = b;
  const { hell, licht } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y, z - 0.14, l, 0.2, 0.28, hell, { skip: 'b' });
  F.box(m, y + h - 0.16, z - 0.14, l + 0.02, 0.16, 0.32, hell, { bottom: true });
  if (lod) return void F.box(m, y + 0.2, z - 0.14, l, h - 0.36, 0.14, FARBE.matt, { skip: 'tb' });
  const n = Math.max(3, Math.round(l / 0.3));
  for (let i = 0; i < n; i++) F.frust(x0 + ((i + 0.5) / n) * l, y + 0.2, z - 0.14, 0.2, 0.2, 0.1, 0.1, h - 0.36, licht, { skip: 'tbk' });
}
/** Dunkles Fenster mit hellem Rahmen, Pfosten und Querholz; y ist die Unterkante der Öffnung. */
function scheibe(b, x, y, w, h, z, wo) {
  const { F, G, lod } = b;
  F.rect(x, y, z, w, h, FARBE.sprosse);
  G.rect(x, y + 0.06, z + 0.015, w - 0.16, h - 0.14, FARBE.glas, { licht: b.brennt(wo, y) });
  F.rect(x, y + 0.05, z + 0.03, 0.11, h * 0.68, FARBE.sprosse);
  F.rect(x, y + h * 0.68, z + 0.034, w - 0.1, 0.12, FARBE.sprosse);
  if (!lod) F.rect(x, y + h * 0.68 + 0.12, z + 0.03, 0.05, h * 0.3 - 0.14, FARBE.sprosse);
}
/** Ausgefahrene Markise vor einem Fenster, Oberkante bei y. */
function markise(b, x, y, w, h, vor) {
  const { F } = b;
  b.at(x, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.08, y - 0.1], [-0.08, y], [-0.2, y], [-vor, y - h * 0.62], [-vor, y - h], [-vor + 0.03, y - h], [-vor + 0.03, y - h * 0.66], [-0.2, y - 0.1]]), -w / 2, w / 2, FARBE.markise));
}

// ---- Die Flügel ------------------------------------------------------------------------------------------------------------------
/** Oberes Fenster: breiter heller Rahmen, Schlussstein, eingerollte oder ausgefahrene Markise. */
function oben(b, x, wo, offen) {
  const { F, lod } = b;
  const { hell, licht, markise: tuch } = FARBE;
  F.box(x, 7.95, 0.05, 2.45, 3.62, 0.14, hell, { skip: 'kb' });
  scheibe(b, x, 8, 1.5, 3.1, 0.13, wo);
  if (offen) markise(b, x, 11.35, 1.95, 1.15, 0.95);
  else F.box(x, 11.08, 0.2, 1.95, 0.24, 0.22, tuch, VORN);
  if (!lod) F.box(x, 11.5, 0.1, 0.36, 0.26, 0.22, licht, VORN);
}
/** Unteres Fenster mit kleiner Markise, darüber das längliche Feld. */
function unten(b, x, wo) {
  const { F, lod } = b;
  const { hell, matt } = FARBE;
  F.box(x, 1.44, 0.05, 1.85, 3.8, 0.14, hell, { skip: 'kb' });
  scheibe(b, x, 1.78, 1.2, 3.1, 0.13, wo);
  markise(b, x, 4.92, 1.42, 1, 0.75);
  if (lod) return;
  F.box(x, 5.48, 0.04, 1.85, 0.5, 0.12, hell, VORN);
  F.rect(x, 5.56, 0.115, 1.6, 0.34, matt);
  for (const s of [-1, 1]) flach(b, oval(0.15, 0.17, 6), x + s * 1.05, 5.73, 0.08, hell);
}
/** Große Konsole unter dem Balkon: oben die Schnecke, unten ein Löwenkopf. */
function balkonkonsole(b, x) {
  const { F, lod } = b;
  const { hell, licht } = FARBE;
  b.at(x, 0, 0, -Math.PI / 2, () => F.extrude(outward(lod ? [[0, 4], [0.32, 4], [0.5, 5.4], [1.1, 6.46], [0, 6.46]] : [[0, 3.95], [0.3, 3.95], [0.42, 4.3], [0.36, 4.72], [0.42, 5.2], [0.6, 5.6], [0.98, 5.84], [1.14, 6.12], [1.06, 6.46], [0, 6.46]]), -0.26, 0.26, hell, { bottom: true }));
  if (lod) return;
  F.box(x, 4.02, 0.4, 0.4, 0.48, 0.14, licht, VORN);
  F.box(x, 6.1, 1.1, 0.62, 0.3, 0.14, licht, VORN);
}
/** Dachfenster in der Attika: zwei Pfosten, runder Giebel, Kugel. */
function gaube(b, x, wo) {
  const { F, lod } = b;
  const { hell, licht, matt, zink } = FARBE;
  const n = lod ? 4 : 8;
  const rund = (r, h) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * r, 15.98 + Math.sin(a) * h]; });
  b.at(x, 0, -0.5, 0, () => {
    F.box(0, OBEN + 0.02, -1.6, 2, 2.4, 3.2, hell, { skip: 'kbt' });
    b.dach(() => F.extrude(rund(1.14, 0.86), -3.2, 0.2, zink));
    F.extrude(rund(1.24, 0.98), 0.2, 0.36, hell);
    F.box(0, 15.72, 0.16, 2.62, 0.26, 0.44, hell, VORN);
    scheibe(b, 0, 13.74, 1.3, 1.92, 0.02, wo);
    for (const s of [-1, 1]) {
      F.box(s * 0.92, OBEN, 0.14, 0.48, 2.12, 0.32, hell, { skip: 'kb' });
      if (!lod) F.extrude(outward([[1.14, 0.03], [1.75, 0.03], [1.5, 0.5], [1.3, 1.1], [1.14, 1.5]].map(([p, q]) => [s * p, OBEN + q])), -0.2, 0.06, hell);
    }
    if (lod) return;
    F.extrude(rund(0.94, 0.7), 0.36, 0.375, matt, FLACH);
    for (const a of [-0.9, -0.3, 0.3, 0.9]) flach(b, [[0, 0], [Math.sin(a - 0.16) * 0.56, Math.cos(a - 0.16) * 0.56], [Math.sin(a + 0.16) * 0.56, Math.cos(a + 0.16) * 0.56]], 0, 16.02, 0.392, licht);
    F.lathe(0, 16.94, 0.1, [[0.2, 0], [0.12, 0.1], [0.2, 0.26], [0.02, 0.46]], licht, { seg: 5 });
  });
}
/** Zwei Putten an einem hohen steinernen Leuchter, auf dem Eck der Attika. */
function putten(b, x, z) {
  const { F, lod } = b;
  const { hell, licht } = FARBE;
  F.box(x, OBEN, z, 1.9, 1, 1.5, hell, { skip: 'b' });
  F.box(x, OBEN + 1, z, 2.1, 0.12, 1.7, hell, { bottom: true });
  F.lathe(x, 14.72, z, lod ? [[0.3, 0], [0.36, 1.9], [0.04, 2.7]] : [[0.36, 0], [0.24, 0.4], [0.2, 1.1], [0.42, 1.36], [0.36, 1.66], [0.16, 1.84], [0.28, 2.04], [0.12, 2.3], [0.02, 2.7]], licht, { seg: lod ? 4 : 7 });
  for (const s of [-1, 1]) {
    const px = x + s * 0.5;
    if (lod) { F.frust(px, 14.72, z + 0.1, 0.5, 0.4, 0.3, 0.3, 1.5, licht, { skip: 'b' }); continue; }
    for (const q of [-0.12, 0.12]) F.rod([px + q, 14.72, z + 0.16], [px + q * 0.8, 15.32, z + 0.1], 0.1, licht, STAB);
    F.rod([px, 15.24, z + 0.1], [px - s * 0.06, 15.86, z + 0.1], 0.2, licht, { seg: 5, r1: 0.16, caps: true });
    F.ball(px, 16.02, z + 0.12, 0.17, licht, { ws: 6, hs: 4 });
    F.rod([px - s * 0.1, 15.74, z + 0.14], [px - s * 0.4, 16.1, z + 0.14], 0.07, licht, STAB);
    F.rod([px + s * 0.12, 15.74, z + 0.14], [px + s * 0.3, 15.36, z + 0.2], 0.07, licht, STAB);
  }
}
/** Der Zierschild an der Ecke: Rosette, geschwungener Rahmen, Oval, unten Früchte. */
function eckschild(b, x) {
  const { F, lod } = b;
  const { hell, licht, matt } = FARBE;
  F.extrude(outward(beidseits(lod ? [[0.2, 9.4], [0.7, 11], [0.6, 12.2]] : [[0.1, 9.3], [0.3, 9.7], [0.2, 10.1], [0.5, 10.4], [0.74, 11.1], [0.62, 11.7], [0.78, 12], [0.5, 12.3], [0.3, 12.2]]).map(([p, q]) => [x + p, q])), 0.14, 0.34, hell, { caps: 'f', bottom: true });
  if (lod) return;
  flach(b, oval(0.42, 0.6, 8), x, 11.3, 0.355, matt);
  flach(b, oval(0.34, 0.5, 8), x, 11.3, 0.37, licht);
}
/** Ein Flügel; s sagt, auf welcher Seite. */
function fluegel(b, s) {
  const { F, lod } = b;
  const { wand, hell } = FARBE;
  const x = s * 15.1;
  for (const [i, a] of ACHSEN.entries()) { oben(b, s * a, 10 * s + i, s > 0); unten(b, s * a, 10 * s + i + 3); gaube(b, s * a, 10 * s + i + 6); }
  // der Balkon auf seinen vier Konsolen
  for (const k of [11.15, 14.3, 15.5, 18.85]) balkonkonsole(b, s * k);
  F.box(x, 6.46, 0.66, 8.7, 0.22, 1.36, hell, VORN);
  F.box(x, 6.68, 0.7, 8.9, 0.3, 1.44, hell, VORN);
  gelaender(b, x - 4.3, x + 4.3, 6.98, 1.34, 1.02);
  for (const k of [-4.24, 0, 4.24]) F.box(x + k, 6.98, 1.2, 0.5, 1.04, 0.34, hell, { skip: 'b' });
  for (const k of [-1, 1]) F.box(x + k * 4.22, 6.98, 0.52, 0.26, 1, 1.04, hell, { skip: 'kfb' });
  // Eckpfeiler mit dem Zierschild
  F.box(s * 21.45, 1.44, 0.06, 1.7, 10.2, 0.16, wand, { skip: 'ktb' });
  eckschild(b, s * 21.45);
  putten(b, s * 21.1, -0.86);
  // Attika
  for (const [p, l] of [[10.9, 1.4], [14.9, 2.04], [19.2, 2]]) {
    F.box(s * p, OBEN, -0.5, l, lod ? 0.98 : 0.86, 0.5, hell, { skip: 'kb' });
    if (!lod) F.box(s * p, OBEN + 0.86, -0.5, l + 0.04, 0.12, 0.66, hell, { bottom: true });
  }
  const [x0, x1] = s > 0 ? [ta + 0.1, 20.5] : [-20.5, -ta - 0.1];
  if (lod) return;
  konsolen(b, [x0, x1], 11.92, 0.96, 0.5, 0.74);
  for (let i = 0; i < 13; i++) F.box(x0 + ((i + 0.5) / 14 + 0.5 / 14) * (x1 - x0), 12.04, 0.03, 0.36, 0.56, 0.1, FARBE.matt, { skip: 'ktb' });
}

// ---- Die Türme -------------------------------------------------------------------------------------------------------------------
/** Standbild aus Bronze: ein Bein leicht vorn, Tuch um die Hüfte; arme sind Züge aus Punkten in Anteilen der Höhe. */
function standbild(b, x, y, z, h, arme) {
  const { F, lod } = b;
  const { bronze } = FARBE;
  const p = ([u, v, w]) => [x + u * h, y + v * h, z + w * h];
  if (lod) return void F.frust(x, y, z, h * 0.26, h * 0.24, h * 0.26, h * 0.2, h, bronze, { skip: 'b' });
  F.rod(p([-0.07, 0, 0.02]), p([-0.05, 0.46, 0.02]), h * 0.05, bronze, { seg: 5, r1: h * 0.07 });
  F.rod(p([0.09, 0, 0]), p([0.05, 0.46, 0.01]), h * 0.05, bronze, { seg: 5, r1: h * 0.07 });
  F.frust(x, y + h * 0.4, z + h * 0.02, h * 0.3, h * 0.2, h * 0.22, h * 0.17, h * 0.17, bronze, { bottom: true });
  F.frust(x, y + h * 0.55, z + h * 0.02, h * 0.19, h * 0.15, h * 0.3, h * 0.18, h * 0.25, bronze, { bottom: true });
  F.rod(p([0, 0.79, 0.02]), p([0, 0.86, 0.03]), h * 0.045, bronze, { seg: 5 });
  F.ball(x, y + h * 0.9, z + h * 0.035, h * 0.075, bronze, { ws: 7, hs: 5, sy: 1.25 });
  for (const zug of arme) for (let i = 0; i + 1 < zug.length; i++) F.rod(p(zug[i]), p(zug[i + 1]), h * 0.036, bronze, { seg: 4, caps: true });
}
/** Die Nische mit der Muschel und ihrem Standbild: links mit Dreizack, rechts mit einem Ruder. */
function nische(b, s) {
  const { F, lod } = b;
  const { hell, licht, matt, bronze } = FARBE;
  const n = lod ? 5 : 10;
  F.extrude(arch(0, 1.72, 8.05, 3.6, n), 0, 0.06, licht, { caps: 'f', sides: !lod });
  F.extrude(arch(0, 1.5, 8.05, 3.48, n), 0.06, 0.075, matt, FLACH);
  if (!lod) for (let i = 0; i < 7; i++) { const a = -1.32 + i * 0.44; flach(b, [[0, 0], [Math.sin(a - 0.15) * 0.68, Math.cos(a - 0.15) * 0.68], [Math.sin(a + 0.15) * 0.68, Math.cos(a + 0.15) * 0.68]], 0, 10.8, 0.092, hell); }
  F.frust(0, 7.2, 0.3, 0.7, 0.4, 1.5, 0.78, 0.92, hell, { skip: 'k', bottom: true });
  const links = s < 0;
  standbild(b, 0, 8.12, 0.36, 2.75, links ? [[[-0.14, 0.76, 0.02], [-0.25, 0.84, 0.05], [-0.23, 1.04, 0.08]], [[0.14, 0.76, 0.02], [0.24, 0.62, 0.02], [0.1, 0.54, 0.1]]] : [[[-0.12, 0.76, 0.06], [0.12, 0.76, 0.14], [0.29, 0.92, 0.12]], [[0.14, 0.74, 0.02], [0.24, 0.62, 0.06], [0.19, 0.72, 0.12]]]);
  if (links) {
    F.rod([-0.45, 8.12, 0.6], [-0.67, 12, 0.58], 0.05, bronze, STAB);
    if (!lod) { F.box(-0.67, 12, 0.58, 0.36, 0.07, 0.07, bronze, { bottom: true }); for (const q of [-0.15, 0, 0.15]) F.box(-0.67 + q, 12.07, 0.58, 0.06, q ? 0.42 : 0.55, 0.06, bronze, { skip: 'b' }); }
  } else {
    F.rod([0.12, 8.14, 0.66], [0.88, 11, 0.68], 0.05, bronze, STAB);
    F.extrude(outward([[0.8, 10.98], [0.94, 10.94], [1.34, 12.24], [1.18, 12.36]]), 0.62, 0.7, bronze);
  }
  // der Mantel, der hinter der Figur herabfällt
  F.extrude(outward((links ? [[0.3, 8.14], [0.56, 8.2], [0.5, 9.4], [0.42, 10.1], [0.1, 10.1]] : [[-0.62, 8.14], [-0.2, 8.14], [-0.1, 10], [-0.3, 10.5], [-0.66, 10.3], [-0.56, 9.6], [-0.3, 9.3]])), 0.09, 0.2, bronze, { caps: 'f' });
}
/** Bunte Kacheln im Fries: in der Mitte die Ranke um die gelbe Scheibe, daneben je ein türkises Feld. */
function kacheln(b) {
  const { F, lod } = b;
  const { tuerkis, gelb, weinrot, gruen, rippe } = FARBE;
  F.rect(0, 12.1, 0.02, 1.9, 0.44, tuerkis);
  F.rect(0, 12.16, 0.032, 1.78, 0.32, weinrot);
  for (const s of [-1, 1]) { F.rect(s * 1.4, 12.1, 0.02, 0.56, 0.44, rippe); F.rect(s * 1.4, 12.18, 0.032, 0.4, 0.28, tuerkis); }
  if (lod) return;
  flach(b, oval(0.17, 0.17, 8), 0, 12.32, 0.05, gelb);
  for (const s of [-1, 1]) for (const [p, q, farbe] of [[0.36, 0.05, gruen], [0.56, -0.05, gelb], [0.74, 0.04, gruen]]) flach(b, oval(0.12, 0.08, 6), s * p, 12.32 + q, 0.046, farbe);
}
const turmplan = (v, y) => [chamfer(TB - 0.05 + 2 * v, TB - 0.05 + 2 * v, 0.72 + v * 0.6), y];
/** Rundes Fenster im Obergeschoss des Turms; mosaik: innen ein buntes Rund statt der Scheibe. */
function rundfenster(b, mosaik, wo) {
  const { F, G, lod } = b;
  const { hell, licht, tief, glas, weinrot, blau } = FARBE;
  const kreis = (r, n) => circle(r, n).map(([p, q]) => [p, 16.02 + q]);
  const n = lod ? 8 : 16;
  if (!lod) F.box(0, 14.72, 0.02, 2.24, 2.76, 0.08, hell, { skip: 'k', bottom: true });
  F.extrude(kreis(1.06, n), 0.06, 0.2, licht, { caps: 'f', holes: [kreis(0.76, n)] });
  F.extrude(kreis(0.76, n), 0.06, 0.075, mosaik ? weinrot : tief, FLACH);
  if (mosaik) { F.extrude(kreis(0.56, n), 0.075, 0.09, blau, FLACH); F.extrude(kreis(0.3, 8), 0.09, 0.105, hell, FLACH); return; }
  F.box(0, 15.55, 0.1, 0.94, 0.94, 0.1, hell, { skip: 'k', bottom: true });
  G.rect(0, 15.69, 0.16, 0.64, 0.64, glas, { licht: b.brennt(wo, 16) });
  if (lod) return;
  F.extrude(outward(beidseits([[0.5, 16.95], [0.34, 17.2], [0.4, 17.42], [0.16, 17.6]])), 0.06, 0.26, licht, { caps: 'f', bottom: true });
  flach(b, beidseits([[0.1, 14.62], [0.5, 14.9], [0.34, 15.04]]), 0, 0, 0.12, licht);
}
/** Ecke des Turms: oben ein geflügelter Löwenkopf, nach unten schlank, am Fuß eine Schnecke. */
function eckfigur(b) {
  const { F, lod } = b;
  const { hell, licht } = FARBE;
  if (lod) return void F.frust(0, 14.75, 0.12, 0.5, 0.3, 0.8, 0.7, 2.9, hell, { skip: 'kb' });
  F.box(0, 14.72, 0.2, 0.74, 0.44, 0.44, licht, { skip: 'kb' });
  F.frust(0, 15.16, 0.1, 0.38, 0.26, 0.5, 0.36, 1.3, hell, { skip: 'kb' });
  F.frust(0, 16.46, 0.16, 0.5, 0.36, 0.8, 0.62, 0.72, licht, { skip: 'k', bottom: true });
  F.box(0, 17.18, 0.22, 0.56, 0.5, 0.6, licht, VORN);
}
/** Kuppel mit Schuppen: cremeweiß mit braunen Rauten, an den Kanten orange Rippen. Vorn ist sie breit, an den Ecken schmal. */
const KUPPEL = [[2, 19], [2, 19.9], [1.92, 20.6], [1.66, 21.2], [1.2, 21.72], [0.8, 22.05]];
const kante = r => r * 0.6; // halbe Breite der vier großen Felder
/** Drei Flecken aus dunkleren Schuppen auf einem Feld; q: Stelle in Anteilen der Feldbreite, t: Höhe im Ring j. */
const FLECKEN = [[1, 0.5, -0.56], [1, 0.5, 0.56], [2, 0.2, 0], [2, 0.95, -0.62], [2, 0.95, 0.62], [3, 0.72, 0]];
function schuppenkuppel(b) {
  const { F, lod } = b;
  const { schuppe, braun, rippe, knauf, licht, tief } = FARBE;
  const prof = lod ? [0, 2, 3, 5].map(i => KUPPEL[i]) : KUPPEL;
  const ecken = r => [[kante(r), r], [r, kante(r)]];
  b.dach(() => loft(F, prof.map(([r, y]) => [chamfer(2 * r, 2 * r, r - kante(r)), y]), schuppe));
  for (let i = 0; i < 4; i++) if (i !== 2) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.dach(() => {
    for (const k of [0, 1]) for (let j = lod ? 0 : 1; j + 1 < prof.length; j++) {
      const [[x0, z0], [x1, z1]] = [ecken(prof[j][0])[k], ecken(prof[j + 1][0])[k]];
      F.rod([x0, prof[j][1], z0], [x1, prof[j + 1][1], z1], 0.09, rippe, { seg: lod ? 3 : 4 });
    }
    if (lod) return;
    for (const [j, t, q] of FLECKEN) {
      const [[r0, y0], [r1, y1]] = [prof[j], prof[j + 1]];
      const e = Math.hypot(r0 - r1, y1 - y0);
      const x = q * kante(r0 + (r1 - r0) * t);
      const auf = (u, v) => [u, y0 + (y1 - y0) * v + ((r0 - r1) / e) * 0.02, r0 + (r1 - r0) * v + ((y1 - y0) / e) * 0.02];
      const h = 0.2 / e;
      if (t + h > 1.5 || t - h < -0.5) continue;
      F.quad(auf(x - 0.2, Math.min(1, t)), auf(x, Math.max(0, t - h)), auf(x + 0.2, Math.min(1, t)), auf(x, Math.min(1, t + h)), braun);
    }
  }));
  // kleines Fenster am Fuß der Kuppel
  F.box(0, 19.2, 1.98, 0.5, 0.9, 0.16, licht, { skip: 'kb' });
  if (!lod) F.rect(0, 19.5, 2.065, 0.2, 0.3, tief);
  F.lathe(0, 21.96, 0, lod ? [[0.9, 0], [0.5, 0.9], [0.55, 1.8], [0.2, 2.5], [0.08, 3], [0.05, 5.6]] : [[0.95, 0], [0.86, 0.22], [0.6, 0.42], [0.44, 0.86], [0.5, 1.14], [0.36, 1.34], [0.54, 1.6], [0.56, 1.92], [0.38, 2.2], [0.14, 2.44], [0.26, 2.66], [0.24, 2.82], [0.1, 3], [0.07, 5.6]], knauf, { seg: lod ? 5 : 8 });
  if (!lod) for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * Math.PI / 2 + Math.PI / 4, () => F.box(0, 22.1, 0.78, 0.4, 0.42, 0.3, knauf, { skip: 'b' }));
}
/** Ein Turm. */
function turm(b, s) {
  const { F, lod } = b;
  const { wand, hell, licht, matt, tuerkis } = FARBE;
  b.at(s * TURM, 0, TZ, 0, () => {
    for (const q of [-1, 1]) F.box(q * (TB / 2 - 0.4), 7.1, 0.03, 0.8, 4.72, 0.1, wand, { skip: 'k', bottom: true });
    leiste(b, 0, 11.82, TB + 0.1, 0.16, 0.14, hell);
    b.at(0, 0, 0.062, 0, () => kacheln(b));
    nische(b, s);
    // die Tafel für die Aushänge neben der Tür
    F.box(0, 2.02, 0.07, 1.7, 2.5, 0.16, hell, { skip: 'k', bottom: true });
    F.box(0, 4.52, 0.14, 2.1, 0.22, 0.32, hell, VORN);
    F.rect(0, 2.5, 0.155, 1.1, 1.66, licht);
    F.rect(0, 2.6, 0.17, 0.94, 1.46, FARBE.tief);
    if (!lod) flach(b, beidseits([[0.6, 4.74], [0.34, 4.86], [0.26, 5.1], [0.1, 5.2]]), 0, 0, 0.16, licht);
  });
  b.at(s * TURM, 0, TZ - TB / 2, 0, () => {
    // Sockel, das Obergeschoss mit seinen runden Fenstern, das Kranzgesims
    F.box(0, OBEN, 0, TB + 0.24, 0.98, TB + 0.24, hell, { skip: 'b' });
    if (!lod) for (const [a, w] of [[0, 2.6], [s * Math.PI / 2, 2.6]]) b.at(0, 0, 0, a, () => F.rect(0, OBEN + 0.24, TB / 2 + 0.135, w, 0.5, matt));
    loft(F, [turmplan(0, 14.58), turmplan(0, 17.8)], wand, { top: false });
    loft(F, lod ? [turmplan(0.1, 17.6), turmplan(0.75, 18.3), turmplan(0.75, 18.62)] : [turmplan(0.1, 17.6), turmplan(0.12, 17.98), turmplan(0.5, 18.08), turmplan(0.58, 18.26), turmplan(0.74, 18.36), turmplan(0.76, 18.62)], hell, { bottom: true });
    for (const a of [0, 1, 3]) b.at(0, 0, 0, a * Math.PI / 2, () => b.at(0, 0, TB / 2 - 0.02, 0, () => {
      rundfenster(b, (a === 1 && s < 0) || (a === 3 && s > 0), 40 + a + s);
      if (!lod) konsolen(b, [-1.36, 1.36], 17.68, 0.36, 0.44, 0.5);
      // die niedrige Brüstung mit den türkisen Kacheln
      F.box(0, 18.62, 0.2, 3.4, 0.6, 0.3, licht, { skip: 'b' });
      F.box(0, 18.62, 0.24, 0.62, 0.74, 0.34, licht, { skip: 'b' });
      if (!lod) for (const q of [-1.44, -1.04, -0.64, 0.64, 1.04, 1.44]) F.rect(q, 18.76, 0.365, 0.28, 0.3, tuerkis);
    }));
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, Math.PI / 4 + i * Math.PI / 2, () => {
      const r = TB * Math.SQRT1_2 - 0.5;
      b.at(0, 0, r, 0, () => {
        if (i !== 1 && i !== 2) eckfigur(b); // hinten sieht man sie nicht
        // Muschelschild mit türkisem Herz an der Ecke der Brüstung
        F.extrude(outward(beidseits(lod ? [[0.34, 18.62], [0.36, 20.1]] : [[0.3, 18.62], [0.36, 19.1], [0.3, 19.6], [0.42, 19.95], [0.2, 20.16]])), 0.12, 0.4, licht);
        if (!lod) flach(b, oval(0.19, 0.42, 7), 0, 19.42, 0.415, tuerkis);
      });
    });
    schuppenkuppel(b);
  });
}

// ---- Die Mitte -------------------------------------------------------------------------------------------------------------------
/** Hohes Fenster über dem Vordach: grauer Marmor, orangefarbener Rahmen, unten ein kurzes Geländer. */
function saalfenster(b, x, wo) {
  const { F, lod } = b;
  const { marmor, rahmen, hell, matt, licht } = FARBE;
  F.box(x, 7.2, 0.03, 2.7, 5.1, 0.1, marmor, { skip: 'kb' });
  F.box(x, 8.2, 0.08, 2.36, 3.5, 0.16, rahmen, { skip: 'kb' });
  scheibe(b, x, 8.3, 1.66, 3, 0.17, wo);
  gelaender(b, x - 1.22, x + 1.22, 7.22, 0.62, 1.04);
  for (const s of [-1, 1]) F.box(x + s * 1.2, 7.22, 0.32, 0.24, 1.06, 0.62, hell, { skip: 'kb' });
  if (lod) return;
  F.rect(x, 11.84, 0.095, 2.2, 0.36, matt);
  flach(b, beidseits([[0.5, 12.1], [0.26, 12.24], [0.18, 12.42]]), x, 0, 0.12, licht);
  F.box(x, 11, 0.24, 1.7, 0.22, 0.16, FARBE.markise, VORN);
}
/** Eine der drei Türen: Rahmen aus Holz, oben ein Feld, darunter das Oberlicht und zwei Flügel mit Scheiben. */
function tuer(b, x) {
  const { F, G, lod } = b;
  const { rahmen, holz, tief, glas } = FARBE;
  F.box(x, STUFE, 0.06, 2.8, 4.1, 0.16, rahmen, { skip: 'kb' });
  F.rect(x, STUFE, 0.155, 2.3, 3.86, holz);
  F.rect(x, 3.98, 0.17, 1.9, 0.72, tief);
  for (const s of [-1, 1]) G.rect(x + s * 0.55, STUFE + 0.46, 0.17, 0.76, 1.78, glas, { licht: true });
  if (lod) return;
  F.rect(x, STUFE + 0.02, 0.172, 0.05, 2.28, tief);
  F.rect(x, 4.84, 0.17, 1.9, 0.5, rahmen);
  flach(b, oval(0.17, 0.17, 8), x, 5.09, 0.186, holz);
}
/** Sitzender Engel aus grüner Bronze, der außen eine Fackel hochhält; s zeigt nach außen. */
function engel(b, x, s) {
  const { F, lod } = b;
  const { engel: bronze, hell } = FARBE;
  b.at(x, 0, 0.3, 0, () => {
    F.box(0, OBEN, 0, 1.06, 0.24, 1.06, hell, { skip: 'b' });
    F.frust(0, OBEN + 0.24, 0, 0.8, 0.8, 1, 0.96, 0.96, hell, { bottom: true });
    F.extrude(outward([[-0.1, 15.5], [-0.62, 15.9], [-0.66, 16.7], [-0.44, 17.62], [-0.16, 17], [-0.02, 16.3]].map(([p, q]) => [s * p, q])), -0.3, -0.18, bronze);
    F.extrude(outward([[0.1, 15.6], [0.46, 16], [0.62, 16.5], [0.7, 17.2], [0.34, 16.9], [0.1, 16.5]].map(([p, q]) => [s * p, q])), -0.3, -0.18, bronze);
    if (lod) { F.frust(0, 14.8, 0.1, 0.9, 0.8, 0.4, 0.4, 2.1, bronze, { bottom: true }); F.rod([s * 0.2, 16.3, 0.1], [s * 0.72, 17.6, 0.1], 0.1, bronze, STAB); return; }
    F.frust(0, 14.82, 0, 1, 0.8, 0.6, 0.5, 0.5, bronze, { bottom: true });
    F.frust(0, 15.24, 0.04, 0.42, 0.36, 0.6, 0.36, 0.84, bronze, { bottom: true });
    F.rod([0, 16.04, 0.06], [0, 16.24, 0.08], 0.1, bronze, { seg: 5 });
    F.ball(0, 16.38, 0.1, 0.19, bronze, { ws: 7, hs: 5, sy: 1.2 });
    // die Beine hängen über den Sockel
    for (const [p, q] of [[-0.16, -0.3], [0.18, 0.36]]) { F.rod([s * p, 15.28, 0.16], [s * (p + q * 0.5), 15.2, 0.66], 0.13, bronze, { seg: 4, caps: true }); F.rod([s * (p + q * 0.5), 15.22, 0.64], [s * (p + q), 14.34, 0.6], 0.1, bronze, { seg: 4, caps: true }); }
    F.rod([s * 0.26, 16, 0.06], [s * 0.66, 16.24, 0.1], 0.085, bronze, STAB);
    F.rod([s * 0.66, 16.24, 0.1], [s * 0.76, 17.1, 0.14], 0.075, bronze, STAB);
    F.rod([-s * 0.26, 15.98, 0.06], [-s * 0.44, 15.5, 0.2], 0.085, bronze, STAB);
    F.rod([-s * 0.44, 15.5, 0.2], [-s * 0.12, 15.24, 0.46], 0.075, bronze, STAB);
    F.lathe(s * 0.77, 17.02, 0.14, [[0.06, 0], [0.15, 0.24], [0.1, 0.36], [0.18, 0.48], [0.02, 0.78]], bronze, { seg: 5, bottom: true });
  });
}
/** Die Uhr: römische Ziffern als Striche, blaue Mitte, Kranz aus Eiern und Blättern. */
function uhr(b) {
  const { F, lod } = b;
  const { kranz, zifferblatt, uhr: kern, tinte } = FARBE;
  const y = 16;
  const n = lod ? 12 : 24;
  const ring = (r, z0, z1, farbe, k = n) => F.extrude(circle(r, k).map(([p, q]) => [p, y + q]), z0, z1, farbe, { caps: 'f' });
  ring(1.2, 0, 0.16, kranz);
  ring(1.0, 0.16, 0.175, tinte);
  ring(0.94, 0.175, 0.19, zifferblatt);
  ring(0.44, 0.19, 0.205, kern);
  const zeiger = (grad, l, w, z) => b.xf([0, y, 0], [0, 0, (-grad * Math.PI) / 180], 1, () => F.extrude([[-w / 2, -0.2], [w / 2, -0.2], [w, l * 0.72], [0, l], [-w, l * 0.72]], z - 0.012, z, tinte, FLACH));
  zeiger(-74, 0.62, 0.1, 0.232);
  zeiger(166, 0.84, 0.07, 0.245);
  F.extrude(outward(beidseits([[0.2, y + 0.98], [0.9, y + 1.02], [0.84, y + 1.2], [0.26, y + 1.46]])), 0.1, 0.3, kranz, { caps: 'f', bottom: true });
  if (lod) return;
  for (let i = 0; i < 12; i++) b.xf([0, y, 0], [0, 0, (-i / 12) * 2 * Math.PI], 1, () => { F.rect(0, 0.58, 0.206, i % 3 ? 0.09 : 0.15, 0.28, tinte); });
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 2 * Math.PI; flach(b, oval(0.07, 0.07, 5), Math.sin(a) * 1.11, y + Math.cos(a) * 1.11, 0.176, zifferblatt); }
}
/** Der Aufbau über der Mitte: das Gehäuse der Uhr unter seinem runden Giebel, links und rechts die Zierschilde. */
function aufbau(b) {
  const { F, lod } = b;
  const { hell, licht, matt } = FARBE;
  const n = lod ? 5 : 12;
  F.box(0, OBEN, -0.5, 2 * ti, 0.72, 0.5, hell, { skip: 'kb' });
  F.box(0, OBEN + 0.72, -0.5, 2 * ti - 0.02, 0.12, 0.66, hell, { bottom: true });
  b.at(0, 0, -0.1, 0, () => {
    F.box(0, OBEN, -0.4, 3.4, 0.98, 1.1, hell, { skip: 'kb' });
    F.box(0, 14.58, -0.4, 3.1, 2.76, 0.9, hell, { skip: 'kb' });
    b.at(0, 0, 0.05, 0, () => uhr(b));
    for (const s of [-1, 1]) F.box(s * 1.36, 14.58, 0.1, 0.4, 2.76, 0.24, licht, { skip: 'kb' });
    F.box(0, 17.34, -0.3, 3.6, 0.2, 1.24, hell, { bottom: true });
    F.box(0, 17.54, -0.3, 3.96, 0.24, 1.5, hell, { bottom: true });
    // runder Giebel mit Muschel
    const rund = (r, h) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * r, 17.78 + Math.sin(a) * h]; });
    F.extrude(rund(1.92, 1.12), -1, 0.34, hell);
    F.extrude(rund(1.56, 0.84), 0.34, 0.352, matt, FLACH);
    if (!lod) for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; flach(b, [[0, 0], [Math.sin(a - 0.17) * 0.84, Math.cos(a - 0.17) * 0.7], [Math.sin(a + 0.17) * 0.84, Math.cos(a + 0.17) * 0.7]], 0, 17.84, 0.37, licht); }
    F.lathe(0, 18.84, -0.2, lod ? [[0.7, 0], [0.3, 0.6], [0.02, 1.24]] : [[0.72, 0], [0.72, 0.2], [0.4, 0.34], [0.34, 0.56], [0.42, 0.72], [0.3, 0.8], [0.22, 0.98], [0.02, 1.24]], licht, { seg: lod ? 4 : 8, sz: 0.7 });
  });
  for (const s of [-1, 1]) {
    engel(b, s * 2.24, s);
    b.at(s * 4.12, 0, -0.16, 0, () => {
      F.extrude([[-1.06, OBEN], [1.06, OBEN], [1.06, 14.7], ...Array.from({ length: (lod ? 4 : 8) + 1 }, (_, i) => { const a = (i / (lod ? 4 : 8)) * Math.PI; return [Math.cos(a) * 1.06, 14.72 + Math.sin(a) * 1]; }), [-1.06, 14.7]], -0.3, 0.14, hell);
      if (lod) return;
      F.extrude(outward(beidseits([[0.16, 13.9], [0.5, 14.3], [0.62, 14.9], [0.4, 15.3], [0.2, 15.4], [0.22, 16], [0.1, 16.1]])), 0.14, 0.36, licht, { caps: 'f', bottom: true });
      flach(b, oval(0.26, 0.42, 7), 0, 14.74, 0.375, matt);
      for (const q of [-1, 1]) flach(b, oval(0.2, 0.3, 6), q * 0.74, 14.5, 0.16, licht);
    });
  }
}
/** Die Wand zwischen den Türmen. */
function mitte(b) {
  const { F, lod } = b;
  const { wand, hell, licht, matt } = FARBE;
  b.at(0, 0, MZ, 0, () => {
    for (const i of [-1, 0, 1]) { saalfenster(b, i * 4.1, 60 + i); tuer(b, i * 4.1); }
    for (const x of [-2.05, 2.05]) {
      F.box(x, 7.1, 0.06, 0.94, 4.76, 0.16, wand, { skip: 'kb' });
      F.box(x, 11.86, 0.1, 1.06, 0.14, 0.24, hell, VORN);
      F.box(x, 12, 0.18, 0.72, 0.98, 0.4, hell, { skip: 'ktb', bottom: true });
      if (!lod) { F.box(x, 12.14, 0.42, 0.44, 0.6, 0.14, licht, VORN); F.box(x, 1.66, 0.05, 1, 4.2, 0.14, wand, { skip: 'kb' }); }
    }
    leiste(b, 0, 12.36, 2 * ti - 0.02, 0.18, 0.1, matt);
    if (!lod) konsolen(b, [-ti + 0.05, ti - 0.05], 12.6, 0.34, 0.4, 0.56);
    aufbau(b);
  });
}

// ---- Vordach und Treppe ----------------------------------------------------------------------------------------------------------
const RAND = [6.6, 9.75, 6.05]; // gerade bis hier, außen, so weit vor
/** Der Rand des Vordachs von links nach rechts, um v nach innen versetzt. */
function vordachrand(v, n) {
  const [g, r, z] = RAND;
  const rechts = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI / 2; return [g + Math.sin(a) * (r - g - v), TZ + 0.02 + Math.cos(a) * (z - TZ - v)]; });
  return [...rechts.map(([x, zz]) => [-x, zz]).reverse(), ...rechts];
}
/** Laterne an ihrer Kette, darüber das goldene Zeichen am Rand. */
function laterne(b, x) {
  const { F, G, lod } = b;
  const { eisen, laterne: schein, gold } = FARBE;
  const z = RAND[2];
  F.box(x, 5.66, z + 0.05, 0.62, 1.36, 0.14, eisen, { bottom: true });
  flach(b, oval(0.15, 0.24, lod ? 5 : 8), x, 6.42, z + 0.135, gold);
  F.box(x, 4.5, z, 0.09, 1.2, 0.09, eisen, { skip: 'tb' });
  G.frust(x, 3.62, z, 0.3, 0.3, 0.5, 0.5, 0.62, schein, { bottom: true, licht: true });
  b.dach(() => F.frust(x, 4.24, z, 0.66, 0.66, 0.1, 0.1, 0.4, eisen, { bottom: true }));
  if (lod) return;
  F.frust(x, 3.22, z, 0.06, 0.06, 0.34, 0.34, 0.4, eisen, { bottom: true });
  for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.rod([x + p * 0.16, 3.62, z + q * 0.16], [x + p * 0.26, 4.24, z + q * 0.26], 0.03, eisen, STAB);
  for (const s of [-1, 1]) F.extrude(outward([[0.04, 4.8], [0.3, 4.94], [0.34, 5.2], [0.2, 5.4], [0.24, 5.2], [0.2, 5.04], [0.04, 4.94]].map(([p, q]) => [x + s * p, q])), z - 0.03, z + 0.03, eisen);
}
/** Das Vordach aus Eisen und Glas mit seinem Schild. */
function vordach(b) {
  const { F, lod } = b;
  const { eisen, gitter, scheibe: glasdach, gold } = FARBE;
  const n = lod ? 4 : 7;
  const [aussen, innen] = [vordachrand(0, n), vordachrand(0.16, n)];
  // die Glasfläche: hinten an der Mitte reicht sie bis an die Wand
  const decke = vordachrand(0.1, n);
  const plan = [...decke, [ti, TZ + 0.02], [ti, MZ + 0.12], [-ti, MZ + 0.12], [-ti, TZ + 0.02]];
  b.dach(() => loft(F, [[plan, 6.02], [plan, 6.1]], glasdach, { bottom: true }));
  for (let i = 0; i + 1 < aussen.length; i++) {
    const [p, q, u, v] = [aussen[i], aussen[i + 1], innen[i], innen[i + 1]];
    for (const [y0, y1] of [[5.86, 6.8]]) {
      F.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], eisen);
      F.quad([v[0], y0, v[1]], [u[0], y0, u[1]], [u[0], y1, u[1]], [v[0], y1, v[1]], eisen);
      F.quad([p[0], y1, p[1]], [q[0], y1, q[1]], [v[0], y1, v[1]], [u[0], y1, u[1]], eisen);
      F.quad([u[0], y0, u[1]], [v[0], y0, v[1]], [q[0], y0, q[1]], [p[0], y0, p[1]], eisen);
    }
    // das Rautengitter: Man sieht das Helle dahinter
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const m = Math.max(1, Math.round(l / (lod ? 1.3 : 0.62)));
    b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => {
      for (let j = 0; j < m; j++) flach(b, raute((l / m) * 0.8, 0.56), ((j + 0.5) / m - 0.5) * l, 6.34, 0.016, gitter);
      if (!lod) for (let j = 0; j < m; j++) F.box(((j + 0.5) / m - 0.5) * l, 6.8, -0.08, 0.06, 0.16, 0.06, eisen, { skip: 'b' });
    });
  }
  // unter dem Glas die eisernen Sprossen und die vier Träger
  if (!lod) {
    for (let i = -7; i <= 7; i++) F.box(i * 0.94, 5.93, 3.6, 0.07, 0.08, 4.5, eisen, { skip: 'tkf', bottom: true });
    for (const z of [3.2, 4.6]) F.box(0, 5.92, z, 15.4, 0.08, 0.08, eisen, { skip: 't', bottom: true });
  }
  for (const s of [-1, 1]) for (const [x, z0] of [[2.05, MZ + 0.12], [6.45, TZ + 0.02]]) {
    b.at(s * x, 0, 0, -Math.PI / 2, () => F.extrude(outward(lod ? [[z0, 3.6], [z0 + 0.3, 3.6], [5.9, 5.6], [5.9, 5.94], [z0, 5.94]] : [[z0, 3.5], [z0 + 0.2, 3.5], [z0 + 0.34, 4.3], [z0 + 0.8, 4.9], [z0 + 1.7, 5.3], [5.9, 5.62], [5.9, 5.94], [z0, 5.94]]), -0.07, 0.07, eisen, lod ? {} : { holes: [[[z0 + 0.22, 5], [z0 + 0.6, 5.26], [z0 + 1.2, 5.5], [z0 + 1.2, 5.74], [z0 + 0.22, 5.74]]] }));
    laterne(b, s * x);
  }
  // das Schild
  const z = RAND[2];
  F.extrude(outward(beidseits([[1.7, 5.84], [1.74, 6.86], [0.5, 6.94], [0.3, 7.16]])), z - 0.1, z + 0.12, eisen);
  if (lod) { F.rect(0, 6.5, z + 0.135, 1.3, 0.22, gold); F.rect(0, 6.06, z + 0.135, 2.6, 0.26, gold); return; }
  const zeile = (x, y, h) => (u, v) => [x + u * h, y + v * h, z + 0.135];
  schrift(F, 'CASINO', zeile(0, 6.47, 0.27), gold);
  schrift(F, 'MONTE', zeile(-0.74, 6.05, 0.3), gold);
  schrift(F, 'CARLO', zeile(0.8, 6.05, 0.3), gold);
  F.rect(0.02, 6.17, z + 0.135, 0.12, 0.05, gold);
}
/** Die Freitreppe: neun Stufen, seitlich rund. */
function treppe(b) {
  const { F, lod } = b;
  const { stufe } = FARBE;
  const n = lod ? 3 : 9;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const [r, z] = [7.05 + (1 - t) * 2.3, 2.8 + (1 - t) * 3.1];
    const ecke = Math.min(1.5, z - TZ - 0.1);
    const m = lod ? 2 : 4;
    const rund = Array.from({ length: m + 1 }, (_, j) => { const a = (j / m) * Math.PI / 2; return [r - ecke + Math.sin(a) * ecke, z - ecke + Math.cos(a) * ecke]; });
    const plan = [...rund.map(([p, q]) => [-p, q]).reverse(), ...rund, [r, MZ + 0.1], [-r, MZ + 0.1]];
    loft(F, [[plan, (STUFE * i) / n], [plan, (STUFE * (i + 1)) / n]], stufe);
  }
}

// ---- Die Schmalseiten ------------------------------------------------------------------------------------------------------------
/** Der Kopfbau von der Seite: ein hohes Fenster mit Balkon, oben in der Attika ein rundes Fenster unter einem Bogen. */
function kopfseite(b, s) {
  const { F, lod } = b;
  const { hell, licht, tief, rahmen, zink } = FARBE;
  b.at(s * HALB, 0, -SEITE / 2, (s * Math.PI) / 2, () => {
    oben(b, 0, 80 + s, false);
    F.box(0, 6.6, 0.44, 3.9, 0.36, 0.92, hell, VORN);
    gelaender(b, -1.86, 1.86, 6.96, 0.84, 1);
    for (const q of [-1, 1]) F.box(q * 1.8, 6.96, 0.42, 0.3, 1.02, 0.86, hell, { skip: 'kb' });
    for (const q of [-1.5, 1.5]) b.at(q, 0, 0, -Math.PI / 2, () => F.extrude(outward([[0, 4.7], [0.24, 4.7], [0.3, 5.4], [0.74, 6.1], [0.78, 6.6], [0, 6.6]]), -0.22, 0.22, hell, { bottom: true }));
    if (s > 0) { F.box(0, 4.7, 0.05, 1.9, 1.5, 0.14, hell, VORN); F.rect(0, 4.9, 0.125, 1.5, 1.1, rahmen); }
    // Attika mit dem runden Fenster
    F.box(-s * 0.1, OBEN, -0.5, SEITE - 0.4, 0.86, 0.5, hell, { skip: 'kb' });
    F.box(-s * 0.1, OBEN + 0.86, -0.5, SEITE - 0.4, 0.12, 0.66, hell, { bottom: true });
    const n = lod ? 5 : 10;
    b.dach(() => F.extrude(arch(0, 2, OBEN + 0.1, 2.02, n), -2.6, -0.2, zink));
    F.extrude(arch(0, 2.16, OBEN + 0.04, 2.2, n), -0.2, -0.02, hell);
    const kreis = r => circle(r, lod ? 8 : 14).map(([p, q]) => [p, 14.74 + q]);
    F.extrude(kreis(0.76), -0.02, 0.06, licht, { caps: 'f' });
    F.extrude(kreis(0.54), 0.06, 0.075, tief, FLACH);
    if (lod) return;
    F.lathe(0, 15.8, -0.2, [[0.26, 0], [0.16, 0.12], [0.26, 0.3], [0.02, 0.56]], licht, { seg: 6 });
    konsolen(b, [-SEITE / 2 + 0.1, SEITE / 2 - 0.1], 11.92, 0.96, 0.5, 0.74);
  });
}
/** Der runde Erker zwischen Kopfbau und Seitenflügel, oben eine Haube aus Blech. */
function erker(b, s) {
  const { F, lod } = b;
  const { wand, hell, matt, glas } = FARBE;
  const seg = lod ? 6 : 14;
  const [x, z] = [s * (HALB - 0.1), -SEITE - 1.72];
  const halb = s > 0 ? { a0: 0, a1: Math.PI } : { a0: -Math.PI, a1: 0 };
  const rund = (prof, farbe, o) => F.lathe(x, 0, z, prof, farbe, { seg, ...halb, ...o });
  rund([[1.72, 0], [1.72, 6.3]], wand, { top: false });
  rund([[1.78, 6.3], [1.78, 6.56], [1.96, 6.7], [1.96, 6.98]], hell, { bottom: true });
  rund([[1.56, 6.9], [1.56, 12.7]], wand, { top: false });
  rund([[1.6, 12.2], [1.6, 12.7], [1.92, 12.98], [1.92, 13.26]], hell, { bottom: true });
  b.dach(() => rund([[1.8, 13.26], [1.72, 13.8], [1.56, 14.1], [1.5, 14.5], [1.2, 15.1], [0.6, 15.6], [0.2, 15.74], [0.16, 16.1], [0.02, 16.3]], matt));
  // schmale Fenster rundum, dazwischen flache Pfeiler
  for (const a of [0.62, Math.PI / 2, Math.PI - 0.62]) b.at(x, 0, z, s * a, () => {
    b.at(0, 0, 1.53, 0, () => { F.box(0, 7.3, 0.04, 0.98, 4.4, 0.16, hell, { skip: 'k', bottom: true }); b.G.rect(0, 7.7, 0.135, 0.62, 3.5, glas, { licht: b.brennt(90 + s, 1) }); });
    if (s > 0 && Math.abs(a - Math.PI / 2) < 0.1) b.at(0, 0, 1.71, 0, () => bogenfenster(b, 0, 0.6, 1.3, 4.6, 95));
  });
}
/** Großes Bogenfenster im Erdgeschoss des Seitenflügels, oben eine Muschel. */
function bogenfenster(b, x, y, w, h, wo) {
  const { F, G, lod } = b;
  const { hell, licht, sprosse, glas } = FARBE;
  const n = lod ? 5 : 10;
  F.extrude(arch(x, w + 0.24, y - 0.02, h + 0.14, n), 0, 0.05, hell, { caps: 'f', sides: !lod, bottom: true });
  F.extrude(arch(x, w, y, h, n), 0.05, 0.065, sprosse, FLACH);
  G.extrude(arch(x, w - 0.14, y + 0.08, h - 0.15, n), 0.065, 0.08, glas, { ...FLACH, licht: b.brennt(wo, 1) });
  if (lod) return;
  F.rect(x, y + 0.05, 0.095, 0.07, h - 0.14, sprosse);
  F.rect(x, y + h - w / 2 - 0.1, 0.1, w - 0.1, 0.1, sprosse);
  flach(b, beidseits([[0.14, y + h - 0.1], [0.36, y + h + 0.3], [0.2, y + h + 0.5]]), x, 0, 0.12, licht);
}
/** Rechts hinter dem Erker: unten der Vorbau mit den Bögen und der Terrasse, darüber zwei Stockwerke. */
function seitenfluegel(b) {
  const { F, lod } = b;
  const { wand, hell, matt } = FARBE;
  const [z0, z1] = [-SEITE - 3.4, -D]; // vorn, hinten
  const [m, l] = [(z0 + z1) / 2, z0 - z1];
  const [TX, OX, INNEN] = [25.2, 22.75, 14];
  F.box((TX + HALB) / 2 - 0.2, 0, m, TX - HALB + 0.4, 6.4, l, wand, { skip: 'btl' });
  loft(F, [[0.02, 6.36], [0.1, 6.36], [0.14, 6.56], [0.34, 6.7], [0.34, 6.96]].slice(lod ? 2 : 0).map(([v, y]) => [[[HALB - 0.3, z1], [TX + v, z1], [TX + v, z0 + v], [HALB - 0.3, z0 + v]], y]), hell, { bottom: true });
  F.box((OX + INNEN) / 2, 6.9, m - 0.05, OX - INNEN, 11, l - 0.1, wand, { skip: 'bt' });
  const kranz = (y, v) => [[[INNEN - v, z1], [OX + v, z1], [OX + v, z0 + v - 0.1], [INNEN - v, z0 + v - 0.1]], y];
  loft(F, [kranz(12.9, 0.06), kranz(13.1, 0.4), kranz(13.42, 0.46)], hell, { bottom: true });
  loft(F, [kranz(17.3, 0.08), kranz(17.6, 0.5), kranz(17.94, 0.56)], hell, { bottom: true });
  F.box((OX + INNEN) / 2, 17.94, m - 0.05, OX - INNEN - 0.1, 1.2, l - 0.2, hell, { skip: 'b' });
  F.box((OX + INNEN) / 2, 19.14, m - 0.05, OX - INNEN + 0.12, 0.14, l, hell, { bottom: true });
  b.at(TX, 0, m, Math.PI / 2, () => {
    for (const [i, x] of [-2.3, 2.3].entries()) bogenfenster(b, x, 0.6, 2, 4.9, 100 + i);
    gelaender(b, -l / 2 + 0.1, l / 2 - 0.1, 6.96, 0.2, 1);
    for (const x of [-l / 2 + 0.26, 0, l / 2 - 0.26]) F.box(x, 6.96, 0.05, 0.5, 1.03, 0.36, hell, { skip: 'b' });
    // Fugen im Putz des Erdgeschosses
    if (!lod) for (const y of [1.2, 2, 2.8, 3.6]) for (const [x, w] of [[-l / 2 + 0.56, 1.08], [0, 2.28], [l / 2 - 0.56, 1.08]]) F.rect(x, y, 0.012, w, 0.06, matt);
  });
  b.at(HALB + 1.4, 0, z0 + 0.34, 0, () => gelaender(b, 0.1, 1.6, 6.96, 0, 1));
  b.at(OX, 0, m, Math.PI / 2, () => {
    for (const [i, x] of [-3, 0, 3].entries()) {
      F.box(x, 7, 0.05, 1.7, 3.8, 0.14, hell, { skip: 'kb' });
      F.box(x, 10.8, 0.14, 2.1, 0.26, 0.34, hell, VORN);
      scheibe(b, x, 7.1, 1.1, 3.4, 0.13, 110 + i);
      F.box(x, 13.5, 0.05, 1.5, 3.4, 0.14, hell, { skip: 'kb' });
      scheibe(b, x, 14.2, 0.94, 2.5, 0.13, 120 + i);
      F.box(x, 16.5, 0.24, 1.3, 0.24, 0.28, FARBE.markise, VORN);
      if (!lod) F.box(x, 13.6, 0.12, 1.1, 0.56, 0.16, FARBE.licht, { skip: 'k', bottom: true });
    }
  });
  // vorn über dem Dach des Kopfbaus ein Fenster des oberen Stocks
  b.at(OX - 2.4, 0, z0 - 0.1, 0, () => { F.box(0, 13.5, 0.05, 1.5, 3.4, 0.14, hell, { skip: 'kb' }); scheibe(b, 0, 14.2, 0.94, 2.5, 0.13, 125); });
}

// ---- Das Dach und die Oper dahinter ----------------------------------------------------------------------------------------------
/** Das schräge Dach mit dem Muster aus gelben, grünen, blauen und weißen Ziegeln. */
function ziegeldach(b) {
  const { F, lod } = b;
  const { gelb, gruen, blau, weiss, zink, hell } = FARBE;
  const [y0, y1, z0, z1] = [13.7, 16.9, -1.1, -2.9];
  const ring = (x, z, y) => [[[-x, -D + 0.1], [x, -D + 0.1], [x, z], [-x, z]], y];
  b.dach(() => loft(F, [ring(HALB - 0.7, z0, y0), ring(HALB - 2.6, z1, y1), ring(HALB - 4, z1 - 1.4, y1 + 0.3)], zink));
  F.box(0, y1 - 0.02, z1 - 0.02, 2 * (HALB - 2.6), 0.16, 0.24, hell, { bottom: true });
  const e = Math.hypot(y1 - y0, z1 - z0);
  const auf = (x, t, v) => [x, y0 + (y1 - y0) * t + ((z0 - z1) / e) * v, z0 + (z1 - z0) * t + ((y1 - y0) / e) * v];
  const feld = (x, t, w, h, v, farbe) => F.quad(auf(x, t - h, v), auf(x + w, t, v), auf(x, t + h, v), auf(x - w, t, v), farbe);
  b.dach(() => {
    F.quad(auf(-HALB + 0.75, 0, 0.02), auf(HALB - 0.75, 0, 0.02), auf(HALB - 2.55, 0.98, 0.02), auf(-HALB + 2.55, 0.98, 0.02), gelb);
    const n = lod ? 11 : 33; // in der Ferne jede dritte Raute
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (lod ? 3.75 : 1.25);
      const u = Math.abs(x);
      if (u > HALB - 3.2 || u < 1.6 || (u > 6.2 && u < 10.1)) continue; // hinter Uhr und Türmen sieht man nichts
      const kalt = (i + (lod ? 1 : 0)) % 2;
      feld(x, 0.52, 0.6, 0.46, 0.04, kalt ? blau : gruen);
      if (lod) continue;
      feld(x, 0.52, 0.4, 0.3, 0.06, kalt ? weiss : gelb);
      feld(x, 0.52, 0.22, 0.17, 0.08, kalt ? blau : gruen);
      for (const t of [0.1, 0.92]) F.quad(auf(x + 0.45, t - 0.06, 0.04), auf(x + 0.8, t - 0.06, 0.04), auf(x + 0.8, t + 0.05, 0.04), auf(x + 0.45, t + 0.05, 0.04), kalt ? gruen : blau);
    }
  });
}
/** Die grüne Kuppel über dem Saal der Oper mit ihrem Kranz und der Lilie. */
function opernkuppel(b) {
  const { F, lod } = b;
  const { kuppel, kupfer, tief } = FARBE;
  const ring = (k, y) => [chamfer(13.2 * k, 7.6 * (k * 0.8 + 0.2), 2.5 * k), y];
  b.at(0, 0, -12.9, 0, () => {
    b.dach(() => loft(F, lod ? [ring(1, 16.6), ring(0.98, 19.2), ring(0.82, 21.6), ring(0.6, 22.6)] : [ring(1, 16.6), ring(1, 18.8), ring(0.97, 19.8), ring(0.9, 20.8), ring(0.79, 21.7), ring(0.62, 22.6)], kuppel));
    if (!lod) for (let i = -4; i <= 4; i++) b.dach(() => {
      // die Falze im Blech
      const stufen = [[1, 18.8], [0.97, 19.8], [0.9, 20.8], [0.79, 21.7], [0.62, 22.6]];
      for (let j = 0; j < 4; j++) {
        const [[k0, y0], [k1, y1]] = [stufen[j], stufen[j + 1]];
        const [p, q] = [k0, k1].map(k => [i * 0.98 * k, 3.8 * (k * 0.8 + 0.2) + 0.03]);
        F.quad([p[0] - 0.05, y0, p[1]], [p[0] + 0.05, y0, p[1]], [q[0] + 0.05, y1, q[1]], [q[0] - 0.05, y1, q[1]], mix(kuppel, FARBE.tinte, 0.3));
      }
    });
    b.dach(() => {
      F.box(0, 22.56, 0, 8.7, 0.24, 5.2, kupfer, { bottom: true });
      F.box(0, 22.8, 0, 7.4, 1.5, 4, tief, { skip: 'tb' });
      F.box(0, 24.2, 0, 8.3, 0.36, 4.8, kupfer, { bottom: true });
      for (let i = 0; i < 6; i++) { const x = (i / 5 - 0.5) * 7.2; F.box(x, 22.8, 2.06, 0.36, 1.4, 0.3, kupfer, { skip: 'tb' }); if (!lod) F.lathe(x, 24.56, 2.1, [[0.2, 0], [0.24, 0.24], [0.05, 0.56]], kupfer, { seg: 5 }); }
      for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) F.box(s * 3.74, 22.8, z, 0.24, 1.4, 0.4, kupfer, { skip: 'tb' });
      // an den Ecken aufrechte Löwen
      for (const s of [-1, 1]) F.extrude(outward([[3.4, 22.8], [4.4, 22.8], [4.24, 23.5], [4.4, 24.4], [4.62, 25.2], [4.3, 25.9], [3.8, 26], [3.6, 25.5], [3.86, 25], [3.5, 24]].map(([p, q]) => [s * p, q])), 1.5, 2.5, kupfer);
      F.frust(0, 24.56, 0, 6.6, 3.6, 2.2, 1.6, 0.86, kuppel, { skip: 'b' });
      F.lathe(0, 25.4, 0, lod ? [[1, 0], [1.5, 1], [0.5, 1.3], [0.5, 2.3], [0.1, 2.6]] : [[1.06, 0], [1, 0.3], [1.36, 0.5], [1.52, 1.04], [1.3, 1.06], [0.6, 1.4], [0.42, 1.6], [0.62, 1.94], [0.62, 2.24], [0.2, 2.36]], kupfer, { seg: lod ? 6 : 10, sz: 0.8 });
      F.extrude(outward(beidseits([[0.12, 27.6], [0.14, 28], [0.5, 28.1], [0.5, 28.5], [0.2, 28.4], [0.14, 28.9]])), -0.1, 0.1, kupfer);
    });
    F.box(0, 28.8, 0, 0.09, 2.6, 0.09, tief, { skip: 'b' });
  });
}
/** Einer der beiden hohen Türme der Oper: oben Haube, Umgang, offene Laterne und grüne Kappe. */
function operturm(b, s) {
  const { F, lod } = b;
  const { wand, hell, licht, mosaik, weinrot, eisen, kupfer, tief } = FARBE;
  b.at(s * 10.35, 0, -14.6, 0, () => {
    F.box(0, 13.6, 0, 3.7, 10.2, 3.7, wand, { skip: 'btk' });
    // vor jeder Seite ein kleiner Balkon mit zwei Säulen und Gebälk
    for (const a of lod ? [0, 1] : [0, 1, 3]) b.at(0, 0, 0, a * Math.PI / 2, () => b.at(0, 0, 1.85, 0, () => {
      F.rect(0, 18.9, 0.015, 0.9, 2.6, tief);
      F.box(0, 21.6, 0.3, 2, 0.4, 0.62, hell, VORN);
      F.box(0, 18.4, 0.3, 2, 0.5, 0.62, hell, VORN);
      for (const q of [-0.76, 0.76]) F.box(q, 18.9, 0.42, 0.3, 2.7, 0.3, licht, { skip: 'tb' });
      F.extrude(outward(beidseits(lod ? [[0.5, 22], [0.1, 23]] : [[0.42, 22], [0.5, 22.4], [0.28, 22.7], [0.32, 23], [0.12, 23.16]])), 0.1, 0.34, licht);
      if (!lod) { F.rect(0, 23.24, 0.012, 3.4, 0.3, hell); for (const q of [-1.4, -0.94, -0.48, 0.48, 0.94, 1.4]) F.rect(q, 23.29, 0.024, 0.24, 0.2, weinrot); }
    }));
    const ring = (w, c, y) => [chamfer(w, w, c), y];
    loft(F, lod ? [ring(3.9, 0.1, 23.6), ring(4.6, 0.1, 24.2), ring(4.6, 0.1, 24.4)] : [ring(3.8, 0.1, 23.6), ring(3.86, 0.1, 23.9), ring(4.5, 0.1, 24.12), ring(4.62, 0.1, 24.42)], hell, { bottom: true });
    b.dach(() => loft(F, lod ? [ring(3.96, 1, 24.42), ring(3.8, 1, 25.8), ring(2.3, 0.6, 27)] : [ring(3.96, 1, 24.42), ring(3.98, 1, 25), ring(3.74, 0.94, 25.8), ring(3.2, 0.8, 26.5), ring(2.3, 0.6, 27)], licht));
    if (!lod) for (const a of [0, 1, 3]) b.at(0, 0, 0, a * Math.PI / 2, () => b.dach(() => F.quad([-0.86, 25.04, 2.0], [0.86, 25.04, 2.0], [0.8, 25.8, 1.885], [-0.8, 25.8, 1.885], mosaik)));
    // Hals, Umgang mit Eisengitter, Laterne, Kappe
    loft(F, lod ? [ring(1.9, 0.3, 26.9), ring(2.7, 0.2, 27.8), ring(2.7, 0.2, 28.1)] : [ring(1.9, 0.3, 26.9), ring(1.8, 0.3, 27.3), ring(2.1, 0.3, 27.6), ring(2.66, 0.2, 27.78), ring(2.7, 0.2, 28.1)], hell, { bottom: true });
    for (const a of [0, 1, 2, 3]) b.at(0, 0, 0, a * Math.PI / 2, () => {
      F.box(0, 28.1, 1.24, 2.5, 0.84, 0.07, eisen, { skip: 'b' });
      F.box(0.56, 28.1, 0.56, 0.36, 2.2, 0.36, licht, { skip: 'tb' });
    });
    F.box(0, 30.24, 0, 1.9, 0.5, 1.9, hell, { bottom: true });
    F.kuppel(0, 30.74, 0, lod ? [[0.72, 0], [0.5, 0.6], [0.05, 0.9]] : [[0.74, 0], [0.72, 0.3], [0.52, 0.66], [0.16, 0.86]], kupfer, { seg: lod ? 6 : 10 });
    b.dach(() => F.lathe(0, 31.56, 0, [[0.16, 0], [0.24, 0.2], [0.08, 0.5], [0.16, 0.7], [0.03, 1.3]], kupfer, { seg: 5 }));
    F.box(0, 32.8, 0, 0.06, 1.3, 0.06, tief, { skip: 'b' });
  });
}

/** Das ganze Haus. */
function casino(b) {
  const { F, lod } = b;
  const { wand, hell } = FARBE;
  loft(F, [[haus(0), 0], [haus(0), SIMS + 0.1]], wand, { top: false });
  gesims(b, [[0.14, 0], [0.14, 1.26], [0.2, 1.3], [0.2, 1.4], [0.02, 1.46]], hell, { bottom: false, top: false });
  // oben Fries und weite Dachkante
  gesims(b, lod ? [[0.06, 11.7], [0.1, 12.88], [0.8, 13.3], [0.84, OBEN]] : [[0.04, 11.6], [0.12, 11.64], [0.12, 11.84], [0.06, 11.88], [0.06, 12.9], [0.5, 12.96], [0.58, 13.14], [0.8, 13.26], [0.86, 13.4], [0.86, OBEN]], hell);
  for (const s of [-1, 1]) { fluegel(b, s); turm(b, s); kopfseite(b, s); erker(b, s); operturm(b, s); }
  mitte(b);
  vordach(b);
  treppe(b);
  seitenfluegel(b);
  ziegeldach(b);
  opernkuppel(b);
}

const S = 0.93;
export const casinoMonteCarlo = bauwerk(46.7, 18.6, 31.7, b => b.xf([-0.62, 0, -3.25], [0, 0, 0], S, () => casino(b)));
