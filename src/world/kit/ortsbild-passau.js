// Passau, der Residenzplatz, wie man ihn hinter dem Wittelsbacherbrunnen sieht: die Neue Bischöfliche Residenz mit ihren zwei
// gleichen Portalen, den dunklen Engeln darüber und den Statuen auf dem Dach.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz, die Vorderwand steht bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch, flag } from './haus-bau.js';
import { circle, grow, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { beidseits, flach, oval, raute } from './ortsbild-landsberg.js';

const FARBE = {
  blau: mix(mix(LACK.himmel, LACK.kornblume, 0.4), FASSADE.frost, 0.42), hell: mix(FASSADE.weiss, FASSADE.frost, 0.75), putz: mix(FASSADE.weiss, FASSADE.frost, 0.5), bogen: mix(FASSADE.kiesel, FASSADE.nebel, 0.4), matt: mix(FASSADE.kiesel, FASSADE.zink, 0.35), attika: mix(FASSADE.kiesel, FASSADE.frost, 0.5),
  sockel: mix(STEIN.granit, STEIN.bruch, 0.3), bank: mix(FASSADE.rosenstein, STEIN.bruch, 0.45), marmor: mix(mix(FASSADE.rosenstein, FASSADE.kiesel, 0.62), STEIN.tufflicht, 0.15), nische: mix(FASSADE.rosenstein, FASSADE.muschel, 0.55),
  weiss: FASSADE.weiss, grund: mix(FASSADE.kiesel, FASSADE.nebel, 0.2), glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), tief: mix(DUNKEL, P.ink, 0.15), gitter: mix(FASSADE.blech, P.darkMetal, 0.35), blech: mix(P.darkMetal, P.ink, 0.35), bronze: mix(FASSADE.stahl, P.ink, 0.35), rippe: mix(FASSADE.blech, FASSADE.stahl, 0.5),
  tor: mix(HOLZ.dunkel, HOLZ.ochsenblut, 0.3), torhell: mix(HOLZ.laerche, HOLZ.ochsenblut, 0.3), dach: mix(DECKE.zinn, DECKE.blech, 0.4), kupfer: mix(DECKE.kupfer, FASSADE.frost, 0.12), figur: mix(FASSADE.weiss, FASSADE.kalk, 0.45), holz: mix(HOLZ.schwarz, HOLZ.grau, 0.3),
  gelb: mix(LACK.sonne, LACK.ocker, 0.25), fahne: mix(LACK.kornblume, HOLZ.blau, 0.5),
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Der Grundriss und die Höhen -------------------------------------------------------------------------------------------------
const A = 4.2; // Abstand der Fensterachsen
const HALB = 7 * A + 0.62; // halbe Länge des Hauses, 14 Achsen
const D = 17.2;
const PORTAL = 4.5 * A; // die Portale stehen in der dritten Achse von außen
const TUER = 1.5 * A; // dazwischen zwei einfache Türen
const [SOCKEL, GURT, SIMS, ATTIKA] = [2.1, 6.62, 18.28, 19.95];
const achse = i => (i - 6.5) * A;
const pfeilerX = i => (i - 7) * A;
/** Umriss des ganzen Hauses, vorn und an den Seiten um v vorgezogen. */
const haus = v => [[-HALB - v, -D], [HALB + v, -D], [HALB + v, v], [-HALB - v, v]];
/** Umlaufendes Gesims: profil sind Stufen [Vorsprung, Höhe] von unten nach oben. */
const gesims = (b, profil, farbe) => loft(b.F, profil.map(([v, y]) => [haus(v), y]), farbe, { bottom: true });

// ---- Die Fenster -----------------------------------------------------------------------------------------------------------------
/** Weißer Rahmen mit Glas, einem Pfosten und zwei Riegeln. */
function scheibe(b, x, y, w, h, z, wo) {
  const { F, G, lod } = b;
  const { weiss, glas } = FARBE;
  F.rect(x, y, z, w, h, weiss);
  G.rect(x, y + 0.07, z + 0.012, w - 0.14, h - 0.14, glas, { licht: b.brennt(wo, y) });
  F.rect(x, y + 0.05, z + 0.026, lod ? 0.14 : 0.1, h - 0.1, weiss);
  if (!lod) for (let i = 1; i <= 2; i++) F.rect(x, y + (h * i) / 3 - 0.03, z + 0.03, w - 0.1, 0.06, weiss);
}
/** Oberes Fenster: gerades Gesims mit dunklem Blech, rötliche Bank, darunter zwei Konsolen und eine Girlande. */
function oben(b, x, wo) {
  const { F, lod } = b;
  const { hell, bank, blech } = FARBE;
  F.box(x, 12.46, 0.04, 2, 2.98, 0.1, hell, { skip: 'kb' });
  scheibe(b, x, 12.66, 1.34, 2.3, 0.1, wo);
  F.box(x, 15.4, 0.17, 2.46, 0.3, 0.36, hell, VORN);
  F.box(x, 15.7, 0.18, 2.54, 0.05, 0.42, blech, { skip: 'kblr' });
  F.box(x, 12.26, 0.14, 2.3, 0.2, 0.3, bank, VORN);
  if (lod) return;
  F.box(x, 15.2, 0.1, 2.14, 0.2, 0.2, hell, VORN);
  flach(b, beidseits([[1.06, 15.76], [0.92, 15.86], [0.8, 16]]), x, 0, 0.05, hell);
  for (const s of [-1, 1]) F.box(x + s * 0.9, 11.74, 0.1, 0.28, 0.52, 0.2, hell, { skip: 'kt', bottom: true });
  const bogen = [-1, -0.6, -0.2, 0.2, 0.6, 1].map(t => [t * 0.72, 11.98 - 0.42 * (1 - t * t)]);
  flach(b, [...bogen, ...bogen.map(([p, q]) => [p, q - 0.15]).reverse()], x, 0, 0.05, hell);
  flach(b, raute(0.24, 0.5), x, 11.26, 0.052, hell);
}
/** Unteres Fenster: Schlussstein und Schnörkel, darüber ein geschwungener Aufsatz mit Oval, darunter ein Feld. */
function mitte(b, x, wo) {
  const { F, lod } = b;
  const { hell, matt, bank, blech } = FARBE;
  F.box(x, 7.5, 0.04, 2, 2.58, 0.1, hell, { skip: 'kb' });
  scheibe(b, x, 7.68, 1.34, 1.8, 0.1, wo);
  F.box(x, 10.04, 0.17, 2.46, 0.26, 0.36, hell, VORN);
  F.box(x, 10.3, 0.18, 2.54, 0.05, 0.42, blech, { skip: 'kblr' });
  F.box(x, 7.32, 0.14, 2.3, 0.18, 0.3, bank, VORN);
  F.box(x, GURT, 0.03, 2.1, 0.7, 0.08, hell, { skip: 'kb' });
  flach(b, beidseits(lod ? [[1.02, 10.35], [0.3, 11]] : [[1.1, 10.35], [0.78, 10.46], [0.58, 10.66], [0.5, 10.88], [0.24, 11]]), x, 0, 0.05, hell);
  if (lod) return;
  flach(b, oval(0.34, 0.16, 8), x, 10.72, 0.062, matt);
  flach(b, oval(0.29, 0.12, 8), x, 10.72, 0.074, hell);
  F.box(x, 9.56, 0.14, 0.28, 0.48, 0.16, hell, { skip: 'kt', bottom: true });
  for (const s of [-1, 1]) flach(b, [[0, 9.9], [0.2, 9.8], [0.24, 9.56], [0.1, 9.42], [0.22, 9.3], [0.1, 9.14], [0, 9.2]].map(([p, q]) => [s * (1 + p), q]), x, 0, 0.05, hell);
  F.rect(x, GURT + 0.12, 0.075, 1.56, 0.44, matt);
  F.rect(x, GURT + 0.15, 0.087, 1.5, 0.38, hell);
}
/** Rautengitter in einem Rechteck, w breit und h hoch ab y. */
function gitter(b, x, y, w, h, vorn) {
  const { F } = b;
  const { gitter: eisen } = FARBE;
  const n = Math.round((w + h) / 0.5);
  for (const s of [-1, 1]) {
    const z = vorn + (s > 0 ? 0.012 : 0); // die beiden Richtungen liegen knapp voreinander
    for (let i = 1; i < n; i++) {
      const c = ((w + h) * i) / n; // auf dieser Linie ist u + v = c
      const [u0, u1] = [Math.max(0, c - h), Math.min(w, c)];
      const [p, q] = [[u0, c - u0], [u1, c - u1]].map(([u, v]) => [x + s * (u - w / 2), y + v]);
      const e = 0.035;
      F.quad(...(s > 0 ? [[q[0] - e, q[1] - e, z], [q[0] + e, q[1] + e, z], [p[0] + e, p[1] + e, z], [p[0] - e, p[1] - e, z]] : [[p[0] - e, p[1] + e, z], [q[0] - e, q[1] + e, z], [q[0] + e, q[1] - e, z], [p[0] + e, p[1] - e, z]]), eisen);
    }
  }
}
/** Fenster im Erdgeschoss, tief in seinem Bogen, mit Gitter. */
function unten(b, x) {
  const { F, lod } = b;
  const { hell, tief } = FARBE;
  F.box(x, 2.44, 0.03, 2, 2.62, 0.08, hell, { skip: 'k', bottom: true });
  F.rect(x, 2.74, 0.082, 1.46, 2.06, tief);
  if (lod) return;
  gitter(b, x, 2.76, 1.38, 2, 0.096);
  F.box(x, 5.04, 0.09, 0.3, 0.46, 0.18, hell, VORN);
  F.box(x, 5.34, 0.11, 0.46, 0.16, 0.24, hell, VORN);
}
/** Einfache Tür im Bogen, darüber ein Fenster mit Gitter. */
function tuer(b, x) {
  const { F, lod } = b;
  const { nische, tief, tor, torhell, hell, sockel } = FARBE;
  F.box(x, 0, 0.16, 2.44, 5, 0.34, nische, { skip: 'kb' });
  F.box(x, 0, 0.3, 2.2, 0.3, 0.7, sockel, { skip: 'kb' });
  F.rect(x, 0.34, 0.342, 1.9, 3.2, tor);
  F.rect(x, 3.86, 0.342, 1.9, 0.9, tief);
  if (lod) return;
  gitter(b, x, 3.88, 1.82, 0.86, 0.356);
  F.rect(x, 0.34, 0.356, 0.06, 3.2, tief);
  for (const s of [-1, 1]) for (const [y, h] of [[0.6, 1.1], [1.95, 1.4]]) F.rect(x + s * 0.48, y, 0.356, 0.62, h, torhell);
  F.box(x, 5.04, 0.09, 0.3, 0.46, 0.18, hell, VORN);
}

// ---- Die Wände -------------------------------------------------------------------------------------------------------------------
/** Flacher Pfeiler über zwei Stockwerke: Sockel, Schaft, oben zwei Schnecken mit herabhängenden Blüten. */
function pfeiler(b, x) {
  const { F, lod } = b;
  const { hell, attika } = FARBE;
  F.box(x, GURT, 0.14, 1.36, 0.98, 0.3, hell, { skip: 'kb' });
  F.box(x, 7.88, 0.09, 1.04, 7.42, 0.2, hell, { skip: 'kb' });
  if (lod) return void F.box(x, 15.3, 0.16, 1.4, 0.66, 0.34, attika, VORN);
  F.box(x, 7.6, 0.16, 1.46, 0.14, 0.34, hell, VORN);
  F.box(x, 15.3, 0.13, 0.9, 0.5, 0.28, attika, VORN);
  F.box(x, 15.8, 0.17, 1.44, 0.18, 0.36, attika, VORN);
  for (const s of [-1, 1]) {
    F.extrude(circle(0.28, 6).map(([p, q]) => [x + s * 0.48 + p, 15.52 + q]), 0.16, 0.38, attika, { caps: 'f' });
    flach(b, raute(0.17, 0.8), x + s * 0.26, 14.92, 0.205, attika);
  }
}
/** Der Vorsatz des Erdgeschosses: glatte Wand mit einem Bogen um jedes Fenster; achsen sind die Mitten der Bögen. */
function bogenwand(b, halb, achsen) {
  const { F, lod } = b;
  const bogen = x => flachbogen(x, 3.1, SOCKEL + 0.02, 3.6, 1.24, lod ? 4 : 8);
  F.extrude([[-halb, SOCKEL], [halb, SOCKEL], [halb, 6.2], [-halb, 6.2]], 0, 0.17, FARBE.putz, { caps: 'f', holes: achsen.map(bogen) });
  for (const x of achsen) F.extrude(bogen(x), 0, 0.014, FARBE.bogen, FLACH);
}
/** Längliches Feld mit runden Enden zwischen zwei Bögen. */
function kapsel(b, x, y, w, h, z, farben) {
  const r = w / 2;
  const n = 3;
  const pts = e => beidseits(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI / 2; return [Math.sin(a) * (r - e), y + h - r + Math.cos(a) * (r - e)]; }).concat(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI / 2; return [Math.cos(a) * (r - e), y + r - Math.sin(a) * (r - e)]; }))).filter(([p], i, l) => Math.abs(p) > 1e-9 || i < l.length / 2);
  flach(b, pts(0), x, 0, z, farben[0]);
  flach(b, pts(0.045), x, 0, z + 0.012, farben[1]);
}
/** Kleine Klötze unter dem Dachgesims und die Rillen im Fries, auf einer Länge l um x = 0. */
function zahnschnitt(b, l) {
  const { F } = b;
  const { attika, matt } = FARBE;
  const n = Math.round(l / 0.72);
  for (let i = 0; i < n; i++) F.box(((i + 0.5) / n - 0.5) * l, 17.44, 0.36, 0.34, 0.26, 0.24, attika, { skip: 'ktb' });
  const m = Math.round(l / 2.1);
  for (let i = 0; i <= m; i++) {
    const x = (i / m - 0.5) * (l - 0.9);
    F.box(x, 16.84, 0.23, 0.56, 0.56, 0.08, attika, { skip: 'ktb' });
    for (const s of [-1, 1]) F.rect(x + s * 0.12, 16.9, 0.275, 0.07, 0.44, matt);
  }
}
/** Eine Schmalseite: vier Achsen wie auf der Rückseite, an den Ecken ein Pfeiler, oben die geschlossene Wand vor dem Dach. */
function seite(b, wo) {
  const { F, lod } = b;
  const { attika, tief, blech, matt } = FARBE;
  const achsen = [-5.5, -1.75, 1.75, 5.5];
  bogenwand(b, D / 2, achsen);
  for (const [i, x] of achsen.entries()) { oben(b, x, wo + i); mitte(b, x, wo + i + 4); unten(b, x); }
  for (const s of [-1, 1]) pfeiler(b, s * (D / 2 - 0.62));
  F.box(0, SIMS, -0.3, D - 1.6, 1.42, 0.5, attika, { skip: 'b' });
  F.box(0, SIMS + 1.42, -0.3, D - 1.6, 0.14, 0.66, attika, { bottom: true });
  for (const x of [-4, 0, 4]) F.rect(x, SIMS + 0.62, -0.035, 0.34, 0.34, tief);
  F.box(3.62, 0.2, 0.36, 0.18, 6, 0.18, blech, { skip: 'k' });
  F.box(3.62, GURT + 0.14, 0.12, 0.18, 10.6, 0.18, blech, { skip: 'k' });
  if (lod) return;
  for (const x of [-3.62, 0, 3.62]) kapsel(b, x, 2.6, 0.9, 2.96, 0.182, [matt, FARBE.putz]);
  zahnschnitt(b, D - 0.4);
}

// ---- Auf dem Dach ----------------------------------------------------------------------------------------------------------------
/** Vase mit einem Strauß aus Stein. */
function vase(b, x, z) {
  const { F, lod } = b;
  const { figur: stein } = FARBE;
  const y = ATTIKA + 0.12;
  if (lod) return void loft(F, [[circle(0.3, 4, x, z), y], [circle(0.42, 4, x, z), y + 1.5]], stein);
  const ring = (r, h) => [circle(r, 6, x, z), y + h];
  loft(F, [ring(0.36, 0), ring(0.14, 0.3), ring(0.42, 0.72), ring(0.42, 0.92), ring(0.28, 1.04), ring(0.46, 1.22), ring(0.36, 1.52), ring(0.12, 1.66)], stein);
}
/** Stehende Figur aus Stein, ein Arm hebt etwas an den Mund. */
function statue(b, x, y, z, h, s) {
  const { F, lod } = b;
  const { figur: stein } = FARBE;
  if (lod) return void F.frust(x, y, z, h * 0.34, h * 0.28, h * 0.22, h * 0.2, h, stein, { skip: 'b' });
  F.box(x, y, z, h * 0.36, h * 0.07, h * 0.34, stein, { skip: 'b' });
  F.frust(x + s * h * 0.03, y + h * 0.06, z, h * 0.22, h * 0.2, h * 0.26, h * 0.22, h * 0.44, stein, { skip: 'b' });
  F.frust(x, y + h * 0.5, z, h * 0.2, h * 0.16, h * 0.3, h * 0.2, h * 0.3, stein, { bottom: true });
  loft(F, [[circle(h * 0.055, 5, x, z), y + h * 0.78], [circle(h * 0.095, 5, x, z), y + h * 0.88], [circle(h * 0.05, 5, x, z), y + h]], stein, { bottom: true });
  F.rod([x + s * h * 0.15, y + h * 0.74, z], [x + s * h * 0.26, y + h * 0.62, z + h * 0.1], h * 0.045, stein, { seg: 3, caps: true });
  F.rod([x + s * h * 0.26, y + h * 0.62, z + h * 0.1], [x + s * h * 0.08, y + h * 0.84, z + h * 0.14], h * 0.04, stein, { seg: 3, caps: true });
  F.rod([x - s * h * 0.15, y + h * 0.76, z], [x - s * h * 0.17, y + h * 0.44, z + h * 0.06], h * 0.045, stein, { seg: 3, caps: true });
}
/** Durchbrochenes Geländer zwischen zwei Pfosten: fünf Öffnungen mit rundem Kopf. */
function gelaender(b, x) {
  const { F, lod } = b;
  const w = A - 1.1;
  if (lod) {
    F.box(x, SIMS, -0.28, w, 0.4, 0.34, FARBE.attika, { skip: 'blr' });
    F.box(x, 19.62, -0.28, w, 0.28, 0.34, FARBE.attika, { skip: 'lr', bottom: true });
    for (let i = 1; i < 4; i++) F.box(x + (i / 4 - 0.5) * w, 18.68, -0.28, 0.26, 0.94, 0.2, FARBE.attika, { skip: 'tb' });
    return;
  }
  const loch = i => arch(x + ((i + 0.5) / 5 - 0.5) * (w - 0.1), 0.38, 18.6, 0.94, 3);
  F.extrude([[x - w / 2, SIMS], [x + w / 2, SIMS], [x + w / 2, 19.7], [x - w / 2, 19.7]], -0.4, -0.16, FARBE.attika, { caps: 'f', holes: [0, 1, 2, 3, 4].map(loch) });
  F.box(x, 19.68, -0.28, w, 0.22, 0.42, FARBE.attika, { skip: 'lr', bottom: true });
}
/** Geschlossenes Feld mit einem Relief aus kleinen Figuren. */
function relief(b, x) {
  const { F, lod } = b;
  const { attika, hell, matt, grund } = FARBE;
  const w = A - 1.1;
  F.box(x, SIMS, -0.28, w, 1.62, 0.36, attika, { skip: 'blr' });
  F.rect(x, 18.58, -0.088, 2.6, 1, matt);
  if (lod) return;
  F.rect(x, 18.64, -0.076, 2.48, 0.88, hell);
  for (const [p, q, u, v] of [[-1, 18.94, 0.16, 0.26], [-0.86, 19.24, 0.1, 0.1], [-0.6, 18.84, 0.26, 0.13], [-0.36, 19.02, 0.13, 0.22], [0.02, 19.06, 0.27, 0.25], [0.44, 18.98, 0.13, 0.24], [0.5, 19.28, 0.1, 0.1], [0.74, 18.84, 0.24, 0.12], [1, 19.02, 0.13, 0.3]]) flach(b, oval(u, v, 6), x + p, q, -0.062, grund);
}
/** Der hohe Bogen über dem Portal: Relief mit Baum und Schafen, darauf Wappen, Mantel und Krone, an den Seiten sitzen Figuren. */
function giebel(b, x) {
  const { F, lod } = b;
  const { attika, hell, matt, figur: stein, gelb, grund } = FARBE;
  const n = lod ? 4 : 10;
  const rund = Array.from({ length: n + 1 }, (_, i) => { const a = 0.32 + (i / n) * (Math.PI - 0.64); return [Math.cos(a) * 1.86, 20.24 + Math.sin(a) * 1.8]; });
  F.extrude(outward([[-1.52, SIMS], [1.52, SIMS], [1.52, ATTIKA + 0.12], [2.7, ATTIKA + 0.12], [2.2, 20.42], ...rund, [-2.2, 20.42], [-2.7, ATTIKA + 0.12], [-1.52, ATTIKA + 0.12]]).map(([p, q]) => [x + p, q]), -0.62, 0.06, attika);
  F.extrude(arch(x, 2.86, SIMS + 0.12, 3.24, n), 0.07, 0.082, matt, FLACH);
  F.extrude(arch(x, 2.1, SIMS + 0.24, 2.76, n), 0.08, 0.2, hell, { caps: 'f' });
  if (!lod) {
    F.extrude(arch(x, 1.72, SIMS + 0.42, 2.4, n), 0.2, 0.212, matt, FLACH);
    F.extrude(arch(x, 1.64, SIMS + 0.46, 2.32, n), 0.212, 0.224, hell, FLACH);
    F.rect(x + 0.06, 19.3, 0.236, 0.08, 0.8, grund);
    for (const [p, q, u, v] of [[-0.3, 20.2, 0.32, 0.2], [0.36, 20.12, 0.34, 0.22], [0.02, 20.44, 0.36, 0.22], [-0.42, 20.6, 0.2, 0.12], [0.5, 20.54, 0.18, 0.11], [-0.44, 19.2, 0.26, 0.17], [-0.68, 19.38, 0.1, 0.1], [0.16, 19.12, 0.27, 0.18], [0.42, 19.34, 0.1, 0.1], [0.62, 19.02, 0.18, 0.13]]) flach(b, oval(u, v, 6), x + p, q, 0.24, grund);
  }
  // Wappen unter Mantel und Krone
  const y = 22;
  F.extrude(outward(beidseits(lod ? [[1.1, y - 0.1], [0.62, y + 1.2], [0.3, y + 1.9]] : [[1.2, y - 0.16], [0.94, y + 0.3], [0.74, y + 0.8], [0.72, y + 1.2], [0.36, y + 1.42], [0.4, y + 1.86], [0.2, y + 1.98]])).map(([p, q]) => [x + p, q]), -0.5, 0.073, stein); // knapp vor dem Bogen dahinter
  if (lod) return;
  flach(b, oval(0.4, 0.5, 9), x, y + 0.66, 0.088, matt);
  flach(b, oval(0.33, 0.43, 9), x, y + 0.66, 0.101, stein);
  for (const s of [-1, 1]) {
    loft(F, [[circle(0.06, 5, x + s * 0.72, -0.2), y + 1.06], [circle(0.2, 5, x + s * 0.72, -0.2), y + 1.24], [circle(0.06, 5, x + s * 0.72, -0.2), y + 1.44]], stein, { bottom: true });
    // sitzende Figur auf der Schulter des Bogens
    b.at(x + s * 2.16, 0, 0, 0, () => {
      F.extrude(outward([[-0.5, 20.6], [-0.42, 21.5], [-0.24, 21.96], [0.06, 21.94], [0.2, 21.5], [0.32, 21.2], [0.66, 21], [0.9, 20.5], [1.06, 20.2], [0.5, 20.26]].map(([p, q]) => [s * p, q])), -0.48, 0.02, stein);
      loft(F, [[circle(0.07, 5, -s * 0.1, -0.2), 21.9], [circle(0.19, 5, -s * 0.1, -0.2), 22.12], [circle(0.06, 5, -s * 0.1, -0.2), 22.34]], stein, { bottom: true });
      F.rod([s * 0.16, 21.7, -0.1], [s * 0.52, 21.3, 0.06], 0.08, stein, { seg: 3, caps: true });
    });
  }
  F.box(x, y + 1.96, -0.22, 0.05, 0.44, 0.05, gelb, { skip: 'b' });
  F.box(x, y + 2.18, -0.22, 0.26, 0.05, 0.05, gelb, { bottom: true });
}
/** Schornstein wie ein kleines weißes Haus: Fenster im Bogen, darauf eine grüne Haube. */
function kamin(b, x, z, dunkel) {
  const { F, lod } = b;
  const { hell, tief, kupfer, holz } = FARBE;
  F.box(x, SIMS + 0.4, z, 1.6, 2.7, 1.3, dunkel ? holz : hell, { skip: 'b' });
  F.extrude(arch(x, 0.6, SIMS + 1.7, 1.06, lod ? 3 : 6), z + 0.66, z + 0.672, tief, FLACH);
  const r = (u, y) => [[[x - u, z - u * 0.86], [x + u, z - u * 0.86], [x + u, z + u * 0.86], [x - u, z + u * 0.86]], SIMS + y];
  b.dach(() => loft(F, lod ? [r(1, 3.1), r(0.1, 4)] : [r(1, 3.1), r(0.98, 3.18), r(0.62, 3.6), r(0.3, 3.86), r(0.06, 4.3)], kupfer, { bottom: true }));
}
/** Alles hinter und auf dem Dachgesims. */
function dachkranz(b) {
  const { F, lod } = b;
  const { attika: stein, matt, dach, blech } = FARBE;
  b.dach(() => loft(F, [[[[-HALB + 0.5, -D + 0.1], [HALB - 0.5, -D + 0.1], [HALB - 0.5, -0.5], [-HALB + 0.5, -0.5]], SIMS + 0.1], [[[-HALB + 8, -D / 2 - 0.5], [HALB - 8, -D / 2 - 0.5], [HALB - 8, -D / 2 + 0.5], [-HALB + 8, -D / 2 + 0.5]], SIMS + 1.5]], dach));
  F.box(0, SIMS, -D + 0.2, 2 * HALB - 1, 1.5, 0.4, stein, { skip: 'b' });
  for (let i = 0; i <= 14; i++) {
    const x = pfeilerX(i);
    F.box(x, SIMS, -0.28, 1.1, ATTIKA - SIMS, 0.8, stein, { skip: 'b' });
    F.box(x, ATTIKA, -0.28, 1.28, 0.12, 0.98, stein, { bottom: true });
    if (!lod) { F.rect(x, SIMS + 0.26, 0.135, 0.76, 1.16, matt); F.rect(x, SIMS + 0.29, 0.147, 0.7, 1.1, stein); }
  }
  for (const i of [0, 4, 5, 6, 7, 8, 9, 13]) gelaender(b, achse(i));
  for (const i of [1, 3, 10, 12]) relief(b, achse(i));
  for (const s of [-1, 1]) giebel(b, s * PORTAL);
  for (const i of [1, 4, 6, 8, 10, 13]) vase(b, pfeilerX(i), -0.28);
  for (const i of [5, 7, 9]) statue(b, pfeilerX(i), ATTIKA + 0.12, -0.28, 1.9, i === 7 ? 1 : -1);
  for (const s of [-1, 1]) {
    const x = s * 7 * A;
    F.frust(x, ATTIKA + 0.12, -0.28, 1.16, 0.86, 0.8, 0.7, 0.5, FARBE.figur, { skip: 'b' });
    statue(b, x + 0.24, ATTIKA + 0.6, -0.4, 1.5, 1);
    if (!lod) statue(b, x - 0.24, ATTIKA + 0.6, -0.12, 1.1, -1);
  }
  kamin(b, -10.2, -8); kamin(b, 1.6, -9, true); kamin(b, 11.4, -7.4);
  for (const [x, farben] of [[-16.2, ['gelb', 'weiss']], [2.1, ['weiss', 'fahne']], [21.6, ['gelb', 'weiss']]]) flag(b, x, SIMS + 0.4, -1.6, 7.6, farben.map(f => FARBE[f]), 2.2);
  for (const s of [-1, 1]) { F.box(s * 11.86, GURT + 0.14, 0.13, 0.2, 9.1, 0.2, blech, { skip: 'k' }); F.box(s * 11.86, 15.86, 0.36, 0.2, 1.6, 0.2, blech, { bottom: true }); }
}

// ---- Das Portal ------------------------------------------------------------------------------------------------------------------
/** Kind aus dunklem Blei, das sich vorbeugt; s sagt, nach welcher Seite. */
function kind(b, x, y, z, h, s) {
  const { F, lod } = b;
  const { bronze } = FARBE;
  if (lod) return void F.frust(x, y, z, h * 0.5, h * 0.4, h * 0.3, h * 0.3, h, bronze, { bottom: true });
  F.rod([x + s * h * 0.26, y, z], [x + s * h * 0.12, y + h * 0.44, z], h * 0.11, bronze, { seg: 3, caps: true });
  F.rod([x + s * h * 0.02, y, z + h * 0.08], [x + s * h * 0.08, y + h * 0.44, z + h * 0.06], h * 0.11, bronze, { seg: 3, caps: true });
  F.rod([x + s * h * 0.12, y + h * 0.4, z], [x - s * h * 0.12, y + h * 0.76, z + h * 0.06], h * 0.17, bronze, { seg: 5, caps: true });
  F.rod([x - s * h * 0.1, y + h * 0.7, z + h * 0.12], [x - s * h * 0.46, y + h * 0.5, z + h * 0.12], h * 0.07, bronze, { seg: 3, caps: true });
  loft(F, [[circle(h * 0.07, 5, x - s * h * 0.2, z + h * 0.08), y + h * 0.78], [circle(h * 0.15, 5, x - s * h * 0.2, z + h * 0.08), y + h * 0.92], [circle(h * 0.06, 5, x - s * h * 0.2, z + h * 0.08), y + h * 1.06]], bronze, { bottom: true });
}
/** Der große Engel aus dunklem Blei auf seiner Wolke, kranz: er hält einen Kranz hoch. */
function engel(b, x, y, z, kranz) {
  const { F, lod } = b;
  const { bronze } = FARBE;
  const wolke = [[-1.15, -0.5], [-0.6, -0.66], [-0.2, -0.1], [0.5, 0.1], [0.42, 0.56], [-0.2, 0.72], [-0.7, 0.56], [-0.86, 0.1]];
  F.extrude(outward(wolke).map(([p, q]) => [x + p, y + q]), z - 0.3, z + 0.1, bronze);
  F.frust(x + 0.06, y + 0.1, z + 0.14, 0.62, 0.4, 0.44, 0.34, 1.1, bronze, { bottom: true });
  F.frust(x + 0.02, y + 1.14, z + 0.14, 0.36, 0.3, 0.56, 0.32, 0.66, bronze, { bottom: true });
  for (const s of [-1, 1]) F.extrude(outward([[0.12, 1.1], [0.5, 1.14], [1.1, 1.42], [1.42, 1.86], [0.9, 1.84], [0.3, 1.66]].map(([p, q]) => [x + s * p, y + q])), z - 0.12, z - 0.02, bronze);
  if (lod) return;
  loft(F, [[circle(0.08, 6, x, z + 0.16), y + 1.8], [circle(0.18, 6, x, z + 0.16), y + 2.02], [circle(0.08, 6, x, z + 0.16), y + 2.26]], bronze, { bottom: true });
  F.rod([x - 0.24, y + 1.66, z + 0.16], [x - 0.5, y + (kranz ? 2.3 : 1.36), z + 0.3], 0.07, bronze, { seg: 3, caps: true });
  F.rod([x + 0.24, y + 1.66, z + 0.16], [x + 0.62, y + (kranz ? 1.3 : 2.1), z + 0.3], 0.07, bronze, { seg: 3, caps: true });
  for (const [p, q] of [[-0.12, -0.5], [0.24, -0.7]]) F.rod([x + 0.06 + p * 0.6, y + 0.16, z + 0.2], [x + 0.1 + p, y + q, z + 0.36], 0.09, bronze, { seg: 3, caps: true });
  if (kranz) F.extrude(circle(0.26, 8).map(([p, q]) => [x - 0.54 + p, y + 2.52 + q]), z + 0.24, z + 0.32, bronze, { holes: [circle(0.17, 8).map(([p, q]) => [x - 0.54 + p, y + 2.52 + q])] });
}
/** Rechter Rand des Balkons von der Mitte bis zur Wand: vorn der runde Bauch, außen der Sockel mit dem Säulenstumpf. */
const BALKON = [[0, 3.02], [0.7, 2.94], [1.4, 2.66], [2, 2.24], [2.5, 2.2], [3.2, 2.1], [3.6, 1.5], [3.66, 0.14]];
/** Der Pfeiler neben der Tür: Grundriss rechts, nach vorn schräg. */
const PFEILER = [[1.42, 0.14], [1.42, 0.86], [1.78, 1.86], [2.72, 2.02], [3.22, 1.1], [3.22, 0.14]];
const spiegel = (pts, s) => outward(pts.map(([p, q]) => [s * p, q]));

/** Unten: die Stufen, das Tor im Bogen und zwei kräftige Pfeiler aus rötlichem Marmor. */
function torbogen(b) {
  const { F, lod } = b;
  const { marmor, nische, tor, torhell, tief, gitter: eisen, bank } = FARBE;
  for (let i = 0; i < 3; i++) F.box(0, i * 0.3, 1.1 - i * 0.3, 2.84, 0.3, 2.2 - i * 0.6, bank, { skip: 'kb' });
  F.extrude([[-1.5, 0.9], [1.5, 0.9], [1.5, 6.3], [-1.5, 6.3]], 0.17, 0.62, nische, { caps: 'f', holes: [flachbogen(0, 2.3, 0.92, 4.7, 0.9, lod ? 4 : 8)] });
  F.rect(0, 0.9, 0.2, 2.4, 3.4, tor);
  F.extrude(flachbogen(0, 2.4, 4.3, 1.4, 0.9, lod ? 4 : 8), 0.19, 0.202, tief, FLACH);
  for (const s of [-1, 1]) {
    const plan = spiegel(PFEILER, s);
    const ring = (e, y) => [grow(plan, e), y];
    loft(F, lod ? [ring(0.1, 0), ring(0.1, 2.3), ring(0, 2.4), ring(0, 5), ring(0.2, 6.3)] : [ring(0.12, 0), ring(0.12, 2.2), ring(0, 2.34), ring(0, 4.8), ring(0.1, 4.9), ring(0.16, 5.06), ring(0.02, 5.16), ring(0.04, 5.7), ring(0.24, 6.3)], marmor);
    if (lod) continue;
    // helles Feld vorn auf dem Pfeiler, Schnecke darüber
    const [p, q] = [[s * 1.78, 1.86], [s * 2.72, 2.02]];
    b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, -s * Math.atan2(0.16, 0.94), () => kapsel(b, 0, 2.6, 0.62, 2, 0.02, [nische, marmor]));
    b.at(s * 1.86, 0, 2.16, Math.PI / 2, () => F.extrude(circle(0.34, 8).map(([u, v]) => [u, v + 5.86]), -0.26, 0.26, marmor));
    for (const x of [2.44, 2.9]) {
      b.at(s * x, 0, 2.06, Math.PI / 2, () => F.extrude(circle(0.26, 7).map(([u, v]) => [u, v + 5.8]), -0.16, 0.16, marmor));
      F.box(s * x, 5.36, 2.36, 0.2, 0.72, 0.1, FARBE.bronze, { bottom: true });
    }
  }
  if (lod) return;
  F.rect(0, 0.9, 0.212, 0.07, 3.4, tief);
  F.rect(0, 4.24, 0.216, 2.36, 0.14, torhell);
  for (const s of [-1, 1]) for (const [y, h] of [[1.16, 1.2], [2.66, 1.4]]) { F.rect(s * 0.58, y, 0.212, 0.84, h, tief); F.rect(s * 0.58, y + 0.05, 0.224, 0.74, h - 0.1, torhell); }
  for (const a of [0.5, 0.96, Math.PI / 2, Math.PI - 0.96, Math.PI - 0.5]) F.quad([-0.04 * Math.sin(a), 4.4, 0.214], [0.04 * Math.sin(a), 4.4, 0.214], [Math.cos(a) * 1.04 + 0.04, 4.4 + Math.sin(a) * 1.14, 0.214], [Math.cos(a) * 1.04 - 0.04, 4.4 + Math.sin(a) * 1.14, 0.214], eisen);
  // die dunkle Girlande vor dem Bogen
  for (const s of [-1, 1]) {
    const seil = Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [s * (0.1 + t * 1.66), 5.98 - 0.52 * Math.sin(Math.PI * t) - 0.1 * t]; });
    flach(b, [...seil, ...seil.map(([p, q]) => [p, q - 0.14]).reverse()], 0, 0, 2.5, FARBE.bronze);
  }
}
/** Der Balkon mit seinem Geländer aus Ringen, daneben die Säulenstümpfe mit den Kindern. */
function balkon(b) {
  const { F, lod } = b;
  const { marmor, nische, bank } = FARBE;
  const rand = outward([...BALKON, ...BALKON.slice(1).map(([p, q]) => [-p, q]).reverse()]);
  const ring = (e, y) => [grow(rand, e), y];
  loft(F, lod ? [ring(-0.3, 6.3), ring(0, 6.98)] : [ring(-0.36, 6.26), ring(-0.3, 6.46), ring(-0.1, 6.54), ring(-0.08, 6.74), ring(0.04, 6.82), ring(0.04, 7.02)], marmor, { bottom: true });
  // Geländer: drei Felder zwischen vier Pfosten
  const ecken = [[-2.04, 2.02], [-0.86, 2.66], [0.86, 2.66], [2.04, 2.02]];
  for (const [i, p] of ecken.entries()) {
    F.box(p[0], 7, p[1], 0.3, 1.16, 0.3, marmor, { skip: 'b' });
    if (i === 3) continue;
    const q = ecken[i + 1];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, -Math.atan2(q[1] - p[1], q[0] - p[0]), () => {
      F.box(0, 7, 0, l, 0.16, 0.26, marmor, { skip: 'blr' });
      F.box(0, 8, 0, l, 0.16, 0.34, marmor, { skip: 'lr', bottom: true });
      const n = i === 1 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) / n - 0.5) * (l - 0.3);
        if (lod) F.box(x, 7.14, 0, 0.3, 0.88, 0.14, marmor, { skip: 'tb' });
        else F.extrude(circle(0.45, 8).map(([u, v]) => [x + u * 0.82, 7.58 + v]), -0.07, 0.07, marmor, { caps: 'f', holes: [circle(0.3, 8).map(([u, v]) => [x + u * 0.82, 7.58 + v])] });
      }
    });
  }
  for (const s of [-1, 1]) {
    const [x, z] = [s * 2.9, 1.42];
    F.box(x, 7, z, 1.06, 1.1, 1.06, marmor, { skip: 'b' });
    F.box(x, 8.1, z, 1.2, 0.14, 1.2, marmor, { bottom: true });
    F.cyl(x, 8.24, z, 0.44, 0.34, 0.3, nische, { seg: lod ? 5 : 8 });
    F.cyl(x, 8.54, z, 0.33, 0.24, 1.1, marmor, { seg: lod ? 5 : 8 });
    F.cyl(x, 9.62, z, 0.34, 0.34, 0.16, nische, { seg: lod ? 5 : 8, bottom: true });
    kind(b, x, 9.76, z, 0.86, s);
    if (lod) continue;
    kind(b, x - s * 0.66, 8.22, z + 0.34, 0.96, -s);
    F.rod([x - 0.2, 8.6, z + 0.36], [x + 0.26, 9.66, z + 0.3], 0.06, FARBE.bronze, { seg: 3, caps: true });
    F.box(x, 6.98, z + 0.56, 0.86, 0.1, 0.06, bank, { skip: 'kb' });
  }
}
/** Das Fenster über dem Portal zwischen zwei Pfeilern, unter einem Bogen mit dunklem Dach. */
function aufsatz(b, wo, kranz) {
  const { F, lod } = b;
  const { marmor, nische, blech, bronze, rippe } = FARBE;
  const n = lod ? 5 : 10;
  F.extrude(arch(0, 2.6, 7, 4, n), 0.1, 0.5, marmor, { caps: 'f', holes: [arch(0, 1.5, 7.02, 3.26, n)] });
  F.extrude(arch(0, 1.6, 7, 3.32, n), 0.1, 0.112, nische, FLACH);
  scheibe(b, 0, 7.1, 1.36, 2.2, 0.13, wo);
  F.extrude(arch(0, 1.4, 9.3, 0.9, n), 0.13, 0.142, bronze, FLACH);
  // das dunkle Blech oben auf dem Bogen und auf den Pfeilern
  const bogen = r => Array.from({ length: n + 1 }, (_, i) => { const a = 0.2 + (i / n) * (Math.PI - 0.4); return [Math.cos(a) * r, 9.7 + Math.sin(a) * r]; });
  F.extrude(outward([...bogen(1.42), ...bogen(1.31).reverse()]), 0.04, 0.6, blech);
  for (const s of [-1, 1]) {
    F.box(s * 1.42, 7, 0.36, 0.68, 3.1, 0.62, marmor, { skip: 'kb' });
    F.box(s * 1.46, 10.08, 0.42, 0.96, 0.36, 0.8, marmor, VORN);
    F.box(s * 1.46, 10.44, 0.42, 1.04, 0.07, 0.88, blech, VORN);
    if (lod) continue;
    F.rect(s * 1.42, 7.3, 0.682, 0.4, 2.6, nische);
    for (const i of [-1, 0, 1]) F.rect(s * 1.42 + i * 0.12, 7.34, 0.694, 0.07, 2.5, marmor);
    F.box(s * 1.84, 8.3, 0.36, 0.14, 1.5, 0.16, bronze, { skip: s > 0 ? 'l' : 'r', bottom: true });
  }
  if (!lod) for (const a of [0.42, 0.98, Math.PI / 2, Math.PI - 0.98, Math.PI - 0.42]) flach(b, [[Math.cos(a) * 0.2, 9.38 + Math.sin(a) * 0.12], [Math.cos(a - 0.16) * 0.54, 9.4 + Math.sin(a - 0.16) * 0.64], [Math.cos(a + 0.16) * 0.54, 9.4 + Math.sin(a + 0.16) * 0.64]], 0, 0, 0.156, rippe);
  engel(b, 0, 11.1, 0.72, kranz);
}
/** Laterne an einem Arm aus Schmiedeeisen. */
function laterne(b, x) {
  const { F } = b;
  const { blech, gelb } = FARBE;
  F.box(x, 4.78, 0.56, 0.07, 0.07, 0.82, blech, { bottom: true });
  F.box(x, 4.4, 0.24, 0.07, 0.6, 0.1, blech, { bottom: true });
  F.frust(x, 4.2, 0.92, 0.26, 0.26, 0.42, 0.42, 0.52, gelb, { bottom: true });
  for (const s of [-1, 1]) F.box(x + s * 0.17, 4.2, 1.1, 0.05, 0.52, 0.06, blech, { skip: 'tb' });
  F.frust(x, 4.72, 0.92, 0.56, 0.56, 0.1, 0.1, 0.3, blech, { bottom: true });
}

/** Das ganze Haus. */
function residenz(b) {
  const { F, lod } = b;
  const { blau, putz, hell, attika: stein, matt, blech, sockel } = FARBE;
  loft(F, [[haus(0), 0], [haus(0), 6.3]], putz, { top: false });
  loft(F, [[haus(0), 6.3], [haus(0), 16.3]], blau, { top: false });
  const reihe = Array.from({ length: 14 }, (_, i) => i);
  const amPortal = i => i === 2 || i === 11;
  bogenwand(b, HALB + 0.17, reihe.filter(i => !amPortal(i)).map(achse));
  for (const [l, r] of [[-HALB - 0.25, -PORTAL - 1.45], [1.45 - PORTAL, PORTAL - 1.45], [PORTAL + 1.45, HALB + 0.25]]) F.box((l + r) / 2, 0, 0.12, r - l, SOCKEL, 0.26, sockel, { skip: 'kb' }); // (offen vor den Portalen)
  for (const s of [-1, 1]) F.box(s * (HALB + 0.12), 0, -D / 2 - 0.01, 0.26, SOCKEL, D, sockel, { skip: s > 0 ? 'lbf' : 'rbf' });
  for (const i of reihe) {
    const x = achse(i);
    oben(b, x, i);
    if (amPortal(i)) continue;
    mitte(b, x, i + 14);
    if (Math.abs(Math.abs(x) - TUER) < 0.1) tuer(b, x); else unten(b, x);
  }
  for (let i = 0; i <= 14; i++) {
    pfeiler(b, pfeilerX(i));
    if (!lod && i > 0 && i < 14 && !amPortal(i) && !amPortal(i - 1)) kapsel(b, pfeilerX(i), 2.6, 0.9, 2.96, 0.182, [matt, putz]);
  }
  // die Gesimse: über dem Erdgeschoss mit dunklem Blech, oben Balken, Fries und die weite Dachkante
  gesims(b, lod ? [[0.2, 6.1], [0.36, 6.5]] : [[0.21, 5.98], [0.21, 6.06], [0.18, 6.06], [0.18, 6.18], [0.3, 6.26], [0.36, 6.5]], hell);
  gesims(b, [[0.42, 6.5], [0.42, 6.6], [0.02, GURT]], blech);
  gesims(b, lod ? [[0.2, 16], [0.2, 17.4], [0.9, 17.9], [0.9, 18.2]] : [[0.19, 16], [0.19, 16.36], [0.25, 16.36], [0.25, 16.7], [0.38, 16.76], [0.38, 16.84], [0.2, 16.84], [0.2, 17.42], [0.26, 17.42], [0.26, 17.7], [0.62, 17.76], [0.7, 17.94], [0.9, 18.02], [0.92, 18.2]], stein);
  gesims(b, [[0.98, 18.2], [0.98, SIMS]], blech);
  b.at(HALB, 0, -D / 2, Math.PI / 2, () => seite(b, 30));
  b.at(-HALB, 0, -D / 2, -Math.PI / 2, () => seite(b, 40));
  if (!lod) { zahnschnitt(b, 2 * HALB); for (const s of [-1, 1]) { laterne(b, s * 2 * A); F.box(s * 11.86, 0.2, 0.36, 0.2, 5.9, 0.2, blech, { skip: 'k' }); } }
  dachkranz(b);
  for (const s of [-1, 1]) b.at(s * PORTAL, 0, 0, 0, () => { torbogen(b); balkon(b); aufsatz(b, 50 + s, s < 0); });
}

const S = 46.7 / (2 * HALB + 2); // so passt die lange Front in die Häuserzeile
export const residenzPassau = bauwerk(46.7, 13.4, 20, b => b.xf([0, 0, 0], [0, 0, 0], S, () => residenz(b)));
