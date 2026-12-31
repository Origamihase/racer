// Der Grüne Markt in Bamberg, wie man ihn hinter dem Gabelmann sieht: die Kirche St. Martin mit ihrer großen Schauseite aus Sandstein,
// rechts daneben das kleine Tor mit dem Löwen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';

const STEINTON = mix(STEIN.gelbsand, STEIN.bruch, 0.36);
const BAMBERG = {
  stein: STEINTON, zier: mix(STEINTON, STEIN.hellsand, 0.5), tief: mix(STEINTON, FASSADE.anthrazit, 0.3), hell: mix(FASSADE.weiss, STEIN.hellsand, 0.25), schiefer: DECKE.schiefer, blech: mix(FASSADE.stahl, P.ink, 0.3), ziegel: DECKE.dunkelrot,
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), sprosse: mix(FASSADE.stahl, P.ink, 0.25), tuer: mix(HOLZ.dunkel, P.ink, 0.5), tor: mix(FASSADE.stahl, FASSADE.weiss, 0.25), gold: P.gold, zifferblatt: mix(P.ink, FASSADE.anthrazit, 0.3), laden: mix(HOLZ.ochsenblut, FASSADE.weiss, 0.3),
};

export const martinBamberg = quader(bauwerk(30, 17, 27.2, b => {
  const { F, G, lod } = b;
  const { stein, zier, tief, hell, schiefer, blech, ziegel, glas, sprosse, tuer, tor, gold, zifferblatt, laden } = BAMBERG;
  const n = lod ? 5 : 10;

  /** Wand mit einem Bogen darin: umriss läuft außen herum gegen den Uhrzeigersinn, unten offen von w breit ab Höhe y0 bis zum Scheitel y0 + h. */
  const bogenwand = (umriss, y0, w, h, tiefe) => {
    const bogen = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [-Math.cos(a) * (w / 2), y0 + h - w / 2 + Math.sin(a) * (w / 2)]; });
    F.extrude([[w / 2, y0], ...umriss, [-w / 2, y0], ...bogen], -tiefe, 0, stein, { caps: 'f' });
  };
  /** Gesims mit Zahnschnitt über einer Wand von x0 bis x1, vor sagt, wie weit es vorsteht. */
  const gesims = (x0, x1, y, h, vor, tiefe = 0.6) => {
    const [x, w] = [(x0 + x1) / 2, x1 - x0];
    F.box(x, y, (vor * 0.25 - tiefe) / 2, w + vor * 0.5, h * 0.3, tiefe + vor * 0.25, zier, { skip: 'k', bottom: true });
    if (!lod) { const m = Math.round(w / 0.42); for (let i = 0; i < m; i++) F.box(x + ((i + 0.5) / m - 0.5) * w, y + h * 0.42, vor * 0.28, 0.2, h * 0.16, vor * 0.5, zier, { skip: 'kt', bottom: true }); }
    F.box(x, y + h * 0.58, (vor - tiefe) / 2, w + 2 * vor, h * 0.36, tiefe + vor, zier, { skip: 'k', bottom: true });
    F.box(x, y + h * 0.94, (vor - 0.05 - tiefe) / 2, w + 2 * vor - 0.1, h * 0.09, tiefe + vor - 0.05, blech, { skip: 'kb' });
  };
  /** Heller Bogen um eine Nische, von der Höhe y bis zum Scheitel, darunter ein Kämpfer auf jeder Seite. */
  const bogen = (x, y, w, h, dick, tief2 = 0.12) => {
    const [aus, inn] = [arch(x, w + 2 * dick, y, h + dick, n), arch(x, w, y, h, n)];
    F.extrude([...aus.slice(1), aus[0], ...[...inn.slice(1), inn[0]].reverse()], 0, tief2, zier, { caps: 'f', sides: !lod });
  };
  /** Brüstung mit Balustern. */
  const bruestung = (x, y, z, w, h = 0.7) => {
    F.box(x, y, z, w, h * 0.2, 0.3, zier, { bottom: true });
    F.box(x, y + h * 0.8, z, w, h * 0.2, 0.32, zier, { bottom: true });
    if (lod) { F.rect(x, y + h * 0.2, z, w, h * 0.6, tief); return; }
    const m = Math.max(2, Math.round(w / 0.36));
    for (let i = 0; i < m; i++) F.lathe(x + ((i + 0.5) / m - 0.5) * w, y + h * 0.2, z, [[0.07, 0], [0.12, h * 0.22], [0.06, h * 0.45], [0.08, h * 0.6]], zier, { seg: 5, top: false });
  };
  /** Fenster mit Gitter aus Sprossen, oben rund. */
  const bogenfenster = (x, y, w, h, z) => {
    G.extrude(arch(x, w, y, h, n), z, z + 0.03, glas, { caps: 'f', sides: false, licht: b.brennt(x, y) });
    if (lod) return;
    for (let i = 1; i < 6; i++) F.rect(x + (i / 6 - 0.5) * w, y, z + 0.045, 0.05, h - w * (Math.abs(i - 3) === 2 ? 0.24 : 0.06), sprosse);
    for (let i = 1; i < 6; i++) F.rect(x, y + (i * h) / 6, z + 0.05, w * (i > 4 ? 0.8 : 1), 0.05, sprosse);
  };
  /** Weiße Figur in ihrer Nische. */
  const figur = (x, y, h) => {
    F.extrude(arch(x, 1, y, h, lod ? 4 : 8), 0.005, 0.02, tief, { caps: 'f', sides: false });
    F.box(x, y - 0.24, 0.1, 1.05, 0.24, 0.2, zier, { skip: 'k', bottom: true });
    F.frust(x, y, 0.12, 0.62, 0.22, 0.42, 0.2, h * 0.68, hell, { bottom: true });
    if (lod) return;
    F.ball(x + 0.03, y + h * 0.77, 0.16, 0.17, hell, { ws: 6, hs: 5 });
    F.rod([x + 0.2, y + h * 0.62, 0.18], [x + 0.36, y + h * 0.4, 0.26], 0.09, hell, { seg: 5, caps: true });
    F.rod([x - 0.2, y + h * 0.62, 0.18], [x - 0.12, y + h * 0.42, 0.3], 0.09, hell, { seg: 5, caps: true });
    F.ball(x - 0.16, y + 0.2, 0.2, 0.24, hell, { ws: 6, hs: 4, sy: 1.5 });
  };
  /** Kugelvase mit goldener Flamme. */
  const vase = mix(zier, hell, 0.12); // (aus einem Stück, ohne die Quader der Mauer)
  const flamme = (x, y, z, k = 1) => {
    F.cyl(x, y, z, 0.24 * k, 0.2 * k, 0.3 * k, vase, { seg: 6 });
    F.ball(x, y + 0.58 * k, z, 0.4 * k, vase, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    for (const [q, h] of lod ? [[0, 0.85]] : [[-0.22, 0.6], [0, 0.85], [0.22, 0.6]]) F.cyl(x + q * k, y + 0.86 * k, z, 0.17 * k, 0.01, h * k, gold, { seg: 4 });
  };

  // die Kirche steht links, das Tor rechts daneben
  b.at(-1.9, 0, 0, 0, () => {
    // ================================================================ Kirchenschiff mit Schieferdach
    F.box(0, 0, -9.85, 22.6, 15.8, 14.3, stein, { skip: 'tb' });
    for (const s of [-1, 1]) b.at(s * 11.3, 0, -9.85, (s * Math.PI) / 2, () => {
      F.box(0, 0, 0.1, 14.3, 1, 0.2, zier, { skip: 'kb' });
      F.box(0, 9.6, 0.12, 14.3, 0.5, 0.24, zier, { skip: 'k', bottom: true });
      F.box(0, 15.1, 0.22, 14.4, 0.7, 0.44, zier, { skip: 'k', bottom: true });
      for (const x of [-6.6, -2.6, 2.6, 6.6]) F.box(x, 1, 0.07, 1, 14.1, 0.14, zier, { skip: 'kb' });
      // drei kleine Fenster übereinander, wie neben der Ecke
      for (const x of [-4.6, 4.6]) for (const y of [3.4, 7, 11, 13.3]) { F.box(x, y - 0.12, 0.05, 1.1, 1.34, 0.1, zier, { skip: 'k', bottom: true }); G.rect(x, y, 0.11, 0.8, 1.1, glas); }
      bogenfenster(0, 10.6, 2.2, 3.8, 0.02);
    });
    b.dach(() => loft(F, [[[[-11.75, -17], [11.75, -17], [11.75, -2.5], [-11.75, -2.5]], 15.8], [[[-0.06, -14.5], [0.06, -14.5], [0.06, -2.5], [-0.06, -2.5]], 25.4]], schiefer, { top: false, bottom: true }));
    // kleine Gauben in Reihen
    for (const s of [-1, 1]) for (const [y, zs] of [[17.6, [-5, -8.5, -12]], [20.4, [-4.4, -8, -11.6]]]) for (const z of zs) b.at(s * (11.75 - ((y - 15.8) / 9.6) * 11.7), 0, z, (s * Math.PI) / 2, () => {
      F.box(0, y, 0.05, 0.86, 0.5, 1, schiefer, { skip: 'kbt' });
      F.rect(0, y + 0.06, 0.56, 0.5, 0.38, laden);
      b.dach(() => loft(F, [[[[-0.62, -1.2], [0.62, -1.2], [0.62, 0.75], [-0.62, 0.75]], y + 0.5], [[[-0.04, -1.2], [0.04, -1.2], [0.04, 0.3], [-0.04, 0.3]], y + 0.86]], schiefer, { bottom: true }));
    });

    // ================================================================ Unten: Mitte mit der großen Portalnische
    const segment = Array.from({ length: n + 1 }, (_, i) => { const x = 7.35 - (i * 14.7) / n; return [x, 10.2 + 2.3 * Math.cos((x / 7.35) * (Math.PI / 2)) ** 0.85]; });
    bogenwand([[7.35, 0], ...segment, [-7.35, 0]], 0, 6.3, 11.05, 2.7);
    F.box(0, 0, -2.6, 6.5, 11.6, 0.2, tief, { skip: 'tbk' });
    for (const s of [-1, 1]) {
      F.box(s * 5.25, 0, 0.14, 4.3, 1.5, 0.28, stein, { skip: 'kb' });
      F.box(s * 5.25, 1.5, 0.1, 4.3, 0.16, 0.2, zier, { skip: 'k', bottom: true });
      for (const x of [3.75, 6.75]) {
        F.box(s * x, 1.66, 0.09, 1.15, 7, 0.18, stein, { skip: 'kb' });
        F.box(s * x, 8.62, 0.13, 1.3, 0.3, 0.26, zier, { skip: 'k', bottom: true });
      }
      figur(s * 5.25, 5.35, 2.4);
      figur(s * 5.25, 2.25, 2.2);
      gesims(s > 0 ? 3.15 : -7.35, s > 0 ? 7.35 : -3.15, 9.1, 1.15, 0.6);
    }
    // das Gesims darüber schwingt sich als flacher Bogen von Seite zu Seite
    const band = (u, o, z, farbe) => F.extrude([...segment.map(([x, y]) => [x * 1.05, y + o]), ...[...segment].reverse().map(([x, y]) => [x * 1.05, y + u])], -0.4, z, farbe, { caps: 'f' });
    band(-0.15, 0.4, 0.62, zier);
    band(0.4, 0.5, 0.56, blech);
    // Rahmen um den großen Bogen
    bogen(0, 7.4, 6.3, 3.65, 0.42, 0.14);
    F.box(0, 10.75, 0.14, 0.7, 0.75, 0.3, zier, { skip: 'k', bottom: true });
    // im Portal: Tür, zwei Säulen, Gebälk mit Relief, darüber das Fenster mit seinen Säulen und das helle Schild
    b.at(0, 0, -2.5, 0, () => {
      G.extrude(arch(0, 2.1, 0, 4.1, n), 0.05, 0.1, tuer, { caps: 'f', sides: false });
      F.box(0, 0, 0.115, 0.08, 4, 0.03, zifferblatt, { skip: 'kb' });
      for (const s of [-1, 1]) {
        F.box(s * 1.65, 0, 0.5, 0.75, 1.1, 1, zier, { skip: 'kb' });
        F.cyl(s * 1.65, 1.1, 0.55, 0.3, 0.25, 3.6, zier, { seg: lod ? 8 : 10 });
        F.box(s * 1.65, 4.55, 0.55, 0.72, 0.25, 0.72, zier, { bottom: true });
        F.cyl(s * 1.45, 6.3, 0.35, 0.22, 0.18, 2.4, zier, { seg: 8 });
        F.box(s * 1.45, 8.6, 0.35, 0.6, 0.24, 0.6, zier, { bottom: true });
        F.box(s * 1.45, 8.84, 0.35, 0.85, 0.4, 0.75, zier, { bottom: true });
        F.box(s * 2.75, 1.5, 0.06, 0.6, 3, 0.12, zier, { skip: 'k', bottom: true });
        F.box(s * 2.75, 6.2, 0.06, 0.6, 2.6, 0.12, zier, { skip: 'k', bottom: true });
      }
      F.box(0, 4.8, 0.5, 4.3, 0.4, 1, zier, { skip: 'k', bottom: true });
      F.extrude([[-2.2, 5.2], [2.2, 5.2], [1.9, 5.62], [1.1, 6], [0, 6.14], [-1.1, 6], [-1.9, 5.62]], 0, 1, zier, { caps: 'f' });
      F.ball(0, 5.5, 1, 0.62, hell, { ws: lod ? 6 : 10, hs: lod ? 4 : 6, sy: 0.62, sz: 0.25 });
      bogenfenster(0, 6.3, 2, 2.3, 0.03);
      F.ball(0, 9.75, 0.2, 1, hell, { ws: lod ? 7 : 12, hs: lod ? 5 : 8, sy: 0.72, sz: 0.3 });
      if (!lod) {
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI; F.ball(Math.cos(a) * 0.98, 9.75 + Math.sin(a) * 0.72, 0.24, 0.2, hell, { ws: 5, hs: 4 }); }
        for (const x of [-0.36, 0, 0.36]) F.box(x, 9.5, 0.52, 0.09, 0.56, 0.06, gold, { skip: 'k', bottom: true });
        F.box(0, 9.76, 0.52, 0.3, 0.08, 0.05, gold, { skip: 'k', bottom: true });
      }
    });

    // ================================================================ Unten und oben: die Seiten mit Türen, Nischen und Brüstungen
    for (const s of [-1, 1]) b.at(s * 9.55, 0, -0.7, 0, () => {
      const xn = -s * 0.5; // die Nische sitzt etwas näher an der Mitte
      F.box(0, 0, -1, 4.4, 4.6, 2, stein, { skip: 'b' });
      b.at(0, 0, 0, 0, () => nischenwand(b, 4.4, 4.6, 9.2, [xn], 2.5, 3.2, 1.2, stein));
      F.box(xn, 4.6, -1.25, 2.6, 3.4, 0.1, tief, { skip: 'kb' });
      F.box(0, 4.6, -1.615, 4.4, 4.6, 0.77, stein, { skip: 'b' }); // schließt die Lücke zum Kirchenschiff
      b.at(xn, 0, -1.2, 0, () => { F.box(0, 5.1, 0.05, 1.3, 1.6, 0.1, zier, { skip: 'k', bottom: true }); G.rect(0, 5.25, 0.11, 1, 1.3, glas, { licht: b.brennt(xn, 5) }); });
      bogen(xn, 6.4, 2.5, 1.4, 0.26);
      bruestung(xn, 4.12, 0.02, 2.7, 0.75);
      F.box(0, 0, 0.12, 4.5, 1.5, 0.24, stein, { skip: 'kb' });
      F.box(s * 1.65, 1.5, 0.09, 1.1, 7.1, 0.18, stein, { skip: 'kb' });
      F.box(s * 1.65, 8.6, 0.13, 1.25, 0.3, 0.26, zier, { skip: 'k', bottom: true });
      // Seitentür, darüber ein Gitter im flachen Bogen
      b.at(xn, 0, 0.24, 0, () => {
        F.box(0, 0, 0.06, 2.3, 3.2, 0.12, zier, { skip: 'kb' });
        F.box(0, 0, 0.13, 1.2, 2.35, 0.03, tuer, { skip: 'kb' });
        F.extrude(arch(0, 1.4, 2.6, 0.95, lod ? 4 : 8), 0.12, 0.15, glas, { caps: 'f', sides: false });
        F.extrude([[-1.4, 3.2], [1.4, 3.2], [1.1, 3.6], [0.6, 3.86], [0, 3.95], [-0.6, 3.86], [-1.1, 3.6]], -0.2, 0.2, zier, { caps: 'f' });
      });
      gesims(-2.2 - (s > 0 ? 0.4 : 0), 2.2 + (s < 0 ? 0.4 : 0), 9.112, 1.15, 0.58, 1.6);
    });
    for (const s of [-1, 1]) b.at(s * 9.15, 0, -1.1, 0, () => {
      const xn = -s * 0.3;
      nischenwand(b, 4.7, 10.3, 15.2, [xn], 2.4, 4.5, 1.2, stein);
      F.box(xn, 10.3, -1.25, 2.5, 4.7, 0.1, tief, { skip: 'kb', unten: true });
      F.box(0, 10.3, -1.415, 4.7, 4.9, 0.37, stein, { skip: 'b' });
      b.at(xn, 0, -1.2, 0, () => { for (const [y, h] of [[11.1, 0.95], [13.1, 0.85]]) { F.box(0, y - 0.12, 0.05, 1.2, h + 0.26, 0.1, zier, { skip: 'k', bottom: true }); G.rect(0, y, 0.11, 0.9, h, glas); } });
      bogen(xn, 13.4, 2.4, 1.4, 0.26);
      bruestung(xn, 10.36, 0.05, 2.5, 0.7);
      F.box(s * 1.8, 10.3, 0.07, 0.8, 4.6, 0.14, stein, { skip: 'kb' });
      F.box(s * 1.8, 14.7, 0.12, 0.95, 0.3, 0.24, zier, { skip: 'k', bottom: true });
      gesims(-2.35, 2.35, 15.2, 1.2, 0.7, 1.4);
      // Brüstung oben, Eckpfosten mit goldener Flamme und die geschwungene Wand dahinter
      bruestung(-s * 0.3, 16.44, 0.1, 3.4, 0.85);
      F.box(s * 1.75, 16.4, 0.1, 0.7, 1.6, 0.7, zier, { bottom: true });
      flamme(s * 1.75, 18, 0.1);
      const kurve = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [s * (1.7 - t * 4.3), 17.9 + 2.3 * t ** 1.9]; });
      const flaeche = [[s * -2.6, 16.3], [s * 1.7, 16.3], ...kurve];
      F.extrude(s > 0 ? flaeche : [...flaeche].reverse(), -0.9, -0.3, stein, { caps: 'f' });
      for (let i = 0; i < n; i++) F.rod([...kurve[i], -0.55], [...kurve[i + 1], -0.55], 0.22, blech, { seg: lod ? 4 : 6, caps: true });
    });

    // ================================================================ Oben die Mitte: großer Bogen, Uhr und Dreiecksgiebel
    b.at(0, 0, -0.5, 0, () => {
      F.box(0, 10, -0.85, 13.2, 2.95, 1.7, stein, { skip: 'kb' });
      bogenwand([[6.6, 12.9], [6.6, 22.1], [0, 25.7], [-6.6, 22.1], [-6.6, 12.9]], 12.9, 5.8, 10.1, 1.7);
      F.box(0, 12.9, -1.75, 6, 10.4, 0.12, tief, { skip: 'kb' });
      bruestung(0, 12.95, 0.05, 5.8, 0.8);
      bogen(0, 19.9, 5.8, 3.1, 0.38);
      F.box(0, 22.85, 0.12, 0.6, 0.7, 0.26, zier, { skip: 'k', bottom: true });
      for (const s of [-1, 1]) {
        F.box(s * 4.75, 12.95, 0.12, 3.75, 1.05, 0.24, stein, { skip: 'k', bottom: true });
        for (const x of [3.6, 5.95]) {
          F.box(s * x, 14, 0.1, 0.95, 5.5, 0.2, zier, { skip: 'kb' });
          // Kapitell mit Blättern
          F.frust(s * x, 19.4, 0.14, 0.95, 0.24, 1.25, 0.44, 0.95, zier, { skip: 'k', bottom: true });
          if (!lod) for (const q of [-0.4, 0, 0.4]) F.ball(s * x + q, 19.85, 0.34, 0.16, zier, { ws: 5, hs: 4 });
        }
        figur(s * 4.77, 17.2, 2.1);
        figur(s * 4.77, 14.3, 2.1);
        gesims(s > 0 ? 3.05 : -6.6, s > 0 ? 6.6 : -3.05, 20.4, 1.7, 0.55);
        // der Giebel läuft als breites Gesims die Schräge hinauf
        const auf = (u, o, z, farbe) => { const p = [[s * 7.3, 21.95 + u], [s * 7.3, 21.95 + o], [0, 25.95 + o], [0, 25.95 + u]]; F.extrude(s > 0 ? p : p.reverse(), -1.6, z, farbe, { caps: 'f' }); };
        auf(-0.3, 0.3, 0.6, zier);
        auf(0.3, 0.42, 0.52, blech);
        for (const [x, y] of [[5.5, 23.2], [3.3, 24.4]]) flamme(s * x, y, -0.4, 0.8);
      }
      flamme(0, 26.1, -0.4, 0.85);
      // hinten im Bogen: Fenster mit Giebel, Brüstung und die Uhr mit goldenen Zahlen
      b.at(0, 0, -1.69, 0, () => {
        F.box(0, 13.4, 0.08, 3.9, 0.3, 0.16, zier, { skip: 'k', bottom: true });
        for (const s of [-1, 1]) F.box(s * 1.65, 13.7, 0.1, 0.5, 2.6, 0.2, zier, { skip: 'kb' });
        F.extrude([[-2.1, 16.3], [2.1, 16.3], [1.7, 16.8], [0.9, 17.15], [0, 17.28], [-0.9, 17.15], [-1.7, 16.8]], 0, 0.42, zier, { caps: 'f' });
        bogenfenster(0, 13.7, 2.4, 2.5, 0.03);
        bruestung(0, 18.35, 0.24, 5.7, 0.65);
        F.disc(0, 20.1, 0.1, 1.24, gold, { seg: lod ? 10 : 24 });
        F.disc(0, 20.1, 0.115, 1.17, zifferblatt, { seg: lod ? 10 : 24 });
        if (!lod) for (let i = 0; i < 12; i++) b.xf([Math.sin((i * Math.PI) / 6) * 0.94, 20.1 + Math.cos((i * Math.PI) / 6) * 0.94, 0.13], [0, 0, (-i * Math.PI) / 6], [1, 1, 1], () => F.rect(0, -0.15, 0, i % 3 ? 0.13 : 0.2, 0.3, gold));
        F.rod([-0.12, 19.9, 0.16], [0.5, 20.75, 0.16], 0.055, gold, { seg: 4 });
        F.rod([0.08, 20.3, 0.16], [-0.32, 19.45, 0.16], 0.07, gold, { seg: 4 });
      });
    });
  });

  // ================================================================ Das Tor rechts neben der Kirche
  b.at(12, 0, -2.2, 0, () => {
    nischenwand(b, 4.6, 0, 6.6, [0], 3, 5.4, 0.8, stein, false, lod ? 'f' : 'fb');
    F.box(0, 6.6, -0.4, 4.7, 0.3, 1.2, zier, { bottom: true });
    b.dach(() => loft(F, [[[[-2.4, -1.15], [2.4, -1.15], [2.4, 0.35], [-2.4, 0.35]], 6.88], [[[-2.4, -1.15], [2.4, -1.15], [2.4, -1.05], [-2.4, -1.05]], 7.6]], ziegel, { bottom: true }));
    F.box(0, 0, -0.55, 3, 3.1, 0.12, tor, { skip: 'b' });
    if (!lod) for (const x of [-1, -0.5, 0.5, 1]) F.box(x, 0.1, -0.47, 0.07, 2.9, 0.05, sprosse, { skip: 'kb' });
    F.box(0, 0.1, -0.48, 0.1, 2.9, 0.04, sprosse, { skip: 'kb' });
    F.box(0, 3.1, -0.5, 3, 0.35, 0.5, zier, { bottom: true });
    // der liegende Löwe auf dem Sockel
    F.box(0, 3.45, -0.5, 1.7, 0.2, 0.5, zier, { skip: 'b' });
    F.rod([-0.5, 3.9, -0.5], [0.35, 3.95, -0.5], 0.24, hell, { seg: lod ? 5 : 8, caps: true });
    F.ball(-0.62, 4.2, -0.48, 0.28, hell, { ws: 7, hs: 5 });
    if (!lod) { F.rod([-0.55, 3.74, -0.4], [-0.95, 3.72, -0.36], 0.08, hell, { seg: 5, caps: true }); F.rod([0.33, 3.9, -0.5], [0.75, 4.1, -0.48], 0.05, hell, { seg: 4, caps: true }); }
  });
}), STEINTON, BAMBERG.zier, BAMBERG.tief);
