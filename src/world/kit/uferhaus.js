// Stadt-Baukasten, Teil Flussufer: die Häuser an Main, Rhein und Elbe (Eigentümer, 24.12.2026: „Frankfurt am Main und andere
// Großstädte müssen mehr nach Großstadt aussehen“ und „Wenn du Städte optimierst, sieh dir bitte vorher das Original an“).
// Von der Brücke aus war die Stadt ein schmaler Streifen Häuser, links und rechts davon Wiese. Jetzt steht am Wasser, was auf
// Fotos dieser Ufer zu sehen ist (Wikimedia Commons, angesehen am 24.12.2026; gebaut ist kein bestimmtes Wohnhaus):
//   Frankfurt, Mainkai: helle Putzhäuser mit Mansarden aus Schiefer, dazwischen roter Sandstein mit Treppengiebeln und
//     schlichte Häuser der fünfziger Jahre; dahinter der rote Turm des Kaiserdoms.
//   Köln, Rheingarten: schmale Giebelhäuser in Rosa, Hellblau, Beige, Weiß und Schiefergrau, eines aus Fachwerk, eines mit
//     Zinnen und rot-weißen Läden, unten Markisen; dahinter der Turm von Groß St. Martin.
//   Hamburg, Hafenrand: Speicher aus Backstein mit Kupferdächern, Ladeluken und Windengiebeln, Kontorhäuser aus Klinker,
//     weiße Gründerzeithäuser, Büros aus Glas.
// Maße der Türme: de.wikipedia.org/wiki/Kaiserdom_St._Bartholomäus und de.wikipedia.org/wiki/Groß_St._Martin (plan/ORTE.md).
//
// Regeln wie in town.js: Mitte der Vorderkante im Ursprung, schaut nach +z (zum Wasser), reicht nach −z. T trägt die Farbe der
// Wand, R die des Dachs. Man sieht diese Häuser aus 20 bis 400 m, deshalb gibt es nah und fern dieselbe Form. Die Seiten
// sind Brandmauern; in der Fassung mit „-frei“ am Namen haben sie Fenster (am Ende eines Blocks).
import { FENSTER, PAL, mix } from './citycore.js';
import { DOORS, WHITE } from './haus-bau.js';
import { BACKSTEINE, FASSADE } from './palette.js';
import { fenster } from './siedlung.js';
import { gaube } from './siedlung-haus.js';

const WEISS = FASSADE.weiss;
const STEIN = FASSADE.sandstein;
const SCHIEFER = 0x4f555c;
const KUPFER = 0x86ac9e;
const ROT = 0x9b6350; // roter Sandstein vom Main
const TUFF = 0xbdb5a4; // heller Tuff und Trachyt der Kölner Kirchen
const reihe = (n, von, schritt) => Array.from({ length: n }, (_, i) => von + i * schritt);

// --- Bauteile ------------------------------------------------------------------------------------------------------

/** Gesims quer über die Front: Unterkante y, Höhe h, Ausladung t vor z (dahinter liegt die Wand). */
const gesims = (b, w, y, h, t, col = WEISS, z = 0) => b.F.box(0, y, z + t / 2, w, h, t, col, { skip: 'k', g: [0.7, 1.05] });

/** Beide Seitenflächen über dem Umriss pts = [[z, y], …], von vorn unten über den First nach hinten unten. */
function seiten(P, w, pts, col = WHITE, k = 0.98) {
  P.poly(pts.map(([z, y]) => [w / 2, y, z]).reverse(), col, { k });
  P.poly(pts.map(([z, y]) => [-w / 2, y, z]), col, { k });
}

/** Dachflächen quer über das ganze Haus, dieselben Punkte wie seiten. */
function haut(b, w, pts, P = b.R, col = WHITE) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[z0, y0], [z1, y1]] = [pts[i], pts[i + 1]];
    P.quad([-w / 2, y0, z0], [w / 2, y0, z0], [w / 2, y1, z1], [-w / 2, y1, z1], col, { g: [0.88, 1.04] });
  }
}

/** Mansarde: vorn und hinten steil, darüber flach zum First; davor gauben Stück, in den Achsen xs. Gibt die Firsthöhe zurück. */
function mansarde(b, w, d, H, xs, { hoch = 3, rh = 1.5, breit = 1.5 } = {}) {
  gesims(b, w, H - 0.3, 0.3, 0.42);
  const pts = [[0.12, H], [-1.1, H + hoch], [-d / 2, H + hoch + rh], [1.1 - d, H + hoch], [-d, H]];
  haut(b, w, pts);
  seiten(b.T, w, pts);
  for (const x of xs) gaube(b, x, H + 0.45, -0.12, breit, 2.1, 1.7); // (der Fuß steckt im Dach)
  return H + hoch + rh;
}

/** Satteldach, die Traufe zum Wasser; davor Gauben in den Achsen xs. */
function sattel(b, w, d, H, rh, xs = [], breit = 1.6) {
  gesims(b, w, H - 0.26, 0.26, 0.4);
  const pts = [[0.4, H], [-d / 2, H + rh], [-d, H]];
  haut(b, w, pts);
  seiten(b.T, w, pts);
  const steil = rh / (d / 2 + 0.4);
  for (const x of xs) gaube(b, x, H + 0.7, 0.4 - 0.85 / steil, breit, 1.9, Math.min(3.4, 1.9 / steil));
  return H + rh;
}

/** Giebel zum Wasser: steiles Dach dahinter, die Wand davor glatt ('spitz'), mit Stufen ('treppe') oder mit Zinnen. */
function giebel(b, w, d, H, rh, form, ort = WEISS) {
  const { T, F, R } = b;
  const q = w / 2;
  const vorn = form === 'spitz' ? 0 : -0.4;
  for (const s of [-1, 1]) {
    const [a, c] = [[s * q, H, vorn], [s * q, H, -d]];
    const [e, f] = [[0, H + rh, -d], [0, H + rh, vorn]];
    if (s > 0) R.quad(a, c, e, f, WHITE, { g: [0.88, 1.04] });
    else R.quad(c, a, f, e, WHITE, { g: [0.88, 1.04] });
  }
  T.tri([q, H, -d], [-q, H, -d], [0, H + rh, -d], WHITE, { k: 0.96 });
  if (form === 'spitz') {
    T.tri([-q, H, 0], [q, H, 0], [0, H + rh, 0], WHITE, { k: 1.02 });
    // Ortgang: ein heller Streifen an beiden Schrägen
    for (const s of [-1, 1]) {
      const pts = [[s * q, H - 0.05], [s * q, H + 0.24], [0, H + rh + 0.24], [0, H + rh - 0.05]];
      F.extrude(s > 0 ? pts : pts.reverse(), 0, 0.14, ort);
    }
    return H + rh + 0.24;
  }
  // Stufen: n auf jeder Seite, jede ragt über die Schräge des Dachs
  const n = 5;
  const rechts = [];
  for (let i = 0; i < n; i++) {
    const x = q * (1 - i / (n + 0.4));
    const y = H + rh * ((i + 1) / (n + 0.4)) + 0.3;
    rechts.push([x, i ? H + rh * (i / (n + 0.4)) + 0.3 : H], [x, y]);
  }
  T.extrude([...rechts, ...rechts.map(([x, y]) => [-x, y]).reverse()], -0.4, 0, WHITE, { crease: 0.3 });
  return rechts.at(-1)[1];
}

/** Markise vor dem Erdgeschoss: Mitte x, Breite w, oben an der Wand bei y (vor z), t weit heraus. */
function markise(b, x, w, y, t, col, z = 0) {
  const { F } = b;
  const [l, r] = [x - w / 2, x + w / 2];
  F.quad([l, y - 0.6, z + t], [r, y - 0.6, z + t], [r, y, z], [l, y, z], col, { k: 1.03 });
  F.quad([l, y - 0.02, z], [r, y - 0.02, z], [r, y - 0.62, z + t], [l, y - 0.62, z + t], col, { k: 0.66 });
  F.box(x, y - 0.86, z + t - 0.03, w, 0.27, 0.06, col, { skip: 't', k: 0.96 });
}

/**
 * Der Baukörper: Erdgeschoss (eg hoch, in Stein oder verputzt), darüber floors Geschosse mit n Achsen. Gibt { H, x } zurück:
 * die Traufe und die Lage der Achsen. tuer: Achse der Haustür. laden: Schaufenster statt Fenster. laeden: Farben der
 * Fensterläden, abwechselnd oben und unten. zu: Achsen, die leer bleiben (dort sitzt etwas anderes).
 */
function koerper(b, p) {
  const { w, d, n, floors, fh = 3.3, eg = 4, ww = 1.15, wh = 1.8, brust = 0.8, stein, laden = true, tuer = Math.floor(n / 2), sprossen = 0, rahmen = WEISS, laeden, stoff, zu = [], frei, rand = 0.45 } = p;
  const { T, F, G } = b;
  const H = eg + floors * fh;
  const v = stein === undefined ? 0 : 0.06; // so weit steht der Stein vor dem Putz
  if (stein === undefined) T.box(0, 0, -d / 2, w, H, d, WHITE, { skip: 'bt', g: [0.93, 1.03] });
  else {
    F.box(0, 0, (v - d) / 2, w, eg, d + v, stein, { skip: 'b', g: [0.86, 1.04] });
    T.box(0, eg, -d / 2, w, H - eg, d, WHITE, { skip: 'bt', g: [0.95, 1.03] });
  }
  const sp = (w - 2 * rand) / n;
  const x = (i) => (i - (n - 1) / 2) * sp;
  for (let i = 0; i < n; i++) {
    if (!zu.includes(i)) for (let f = 0; f < floors; f++) {
      const y = eg + f * fh + brust;
      fenster(b, x(i), y, ww, wh, { rahmen, sprossen });
      if (laeden) for (const s of [-1, 1]) laeden.forEach((col, k) => G.rect(x(i) + s * (ww / 2 + 0.36), y + (k * wh) / laeden.length, 0.03, 0.46, wh / laeden.length, col));
    }
    if (i === tuer) {
      G.rect(x(i), 0.12, v + 0.03, 1.75, Math.min(3.05, eg - 0.5), FASSADE.kalk);
      G.rect(x(i), 0.12, v + 0.06, 1.25, 2.2, p.haustuer ?? DOORS[floors % DOORS.length], { g: [0.86, 1.05] });
      G.rect(x(i), 2.42, v + 0.06, 1.25, Math.min(0.65, eg - 3.1), FENSTER.glas, { licht: true });
    } else if (laden) G.rect(x(i), 0.55, v + 0.045, sp - 0.75, eg - 1.5, FENSTER.glas, { g: [1.18, 0.74], licht: true, glas: b.fensterWahl(x(i), 0.55) });
    else fenster(b, x(i), 1.3, ww, eg - 2.1, { rahmen, z: v });
  }
  gesims(b, w, eg - 0.3, 0.3, 0.2, stein === undefined ? rahmen : mix(stein, 0xffffff, 0.35), v);
  // Markisen über den Achsen links und rechts der Haustür
  if (stoff !== undefined) for (const [i, j] of [[0, tuer - 1], [tuer + 1, n - 1]]) if (j >= i) markise(b, (x(i) + x(j)) / 2, sp * (j - i + 1) - 0.3, eg - 0.36, 1.7, stoff, v);
  if (frei) {
    b.sides(w, d, () => {
      for (const q of [-d / 4, d / 4]) {
        fenster(b, q, 1.3, ww, eg - 2.1, { rahmen });
        for (let f = 0; f < floors; f++) fenster(b, q, eg + f * fh + brust, ww, wh, { rahmen });
      }
    }, 'rl');
  }
  return { H, x };
}

// --- Frankfurt -----------------------------------------------------------------------------------------------------

/** Putzhaus mit Mansarde; balkon: in der Mitte vor den oberen Geschossen, turm: Zwerchgiebel über der Mitte. */
function mainhaus(b, p) {
  const { F, G } = b;
  const { H, x } = koerper(b, p);
  const achsen = reihe(p.n, 0, 1);
  const mitte = (p.n - 1) / 2;
  let h = mansarde(b, p.w, p.d, H, achsen.filter((i) => (p.zwerch ? Math.abs(i - mitte) > 1 : p.n < 5 || (i + p.n) % 2)).map(x), { hoch: p.hoch });
  if (p.zwerch) {
    // Zwerchhaus: die Mitte der Front läuft über die Traufe hinauf, darauf ein Giebel
    const w = 2.6 * (x(1) - x(0));
    b.T.box(0, H, -1.6, w, 3, 3.2, WHITE, { skip: 'kbt' });
    b.gable(0, H + 3, -1.6, w, 3.2, w * 0.42, WHITE, { axis: 'z', part: b.R, oe: 0.16, og: 0.14, ridge: false });
    // (die Rückseite ragt über den First des Hauses)
    b.T.tri([-w / 2, H + 3, 0], [w / 2, H + 3, 0], [0, H + 3 + w * 0.42, 0], WHITE, { k: 1.01 });
    b.T.tri([w / 2, H + 3, -3.2], [-w / 2, H + 3, -3.2], [0, H + 3 + w * 0.42, -3.2], WHITE, { k: 0.96 });
    h = Math.max(h, H + 3.1 + w * 0.42);
    for (const s of [-1, 1]) fenster(b, s * w * 0.22, H + 0.8, 1.15, 1.7);
    fenster(b, 0, H + 3.25, 0.8, 0.9);
  }
  if (p.balkon) for (let f = 1; f < p.floors; f++) {
    const y = p.eg + f * p.fh;
    F.box(0, y - 0.1, 0.55, 2.5, 0.16, 1.1, STEIN, { skip: 'k', g: [0.66, 1.03] });
    F.box(0, y + 0.92, 1.06, 2.5, 0.07, 0.07, PAL.darkMetal, { skip: 'k' });
    for (const q of reihe(9, -1.2, 0.3)) G.rect(q, y + 0.06, 1.06, 0.05, 0.86, PAL.darkMetal, { beide: true });
  }
  return { w: p.w, d: p.d, h, eaves: H, rh: Math.min(h - H, (p.hoch ?? 3) + 1.5), over: 1.8 };
}

/** Roter Sandstein: die Wand in der Farbe des Steins, Treppengiebel, hohe Fenster mit Kreuzstock. */
function sandsteinhaus(b, p) {
  const { H } = koerper(b, p);
  const rh = p.w * 0.56;
  const h = giebel(b, p.w, p.d, H, rh, 'treppe');
  for (const q of [-p.w * 0.17, 0, p.w * 0.17]) fenster(b, q, H + 0.75, 1.05, 1.6, { rahmen: p.rahmen, sprossen: 1 });
  fenster(b, 0, H + 3.4, 1, 1.4, { rahmen: p.rahmen });
  gesims(b, p.w, H - 0.14, 0.2, 0.16, p.rahmen);
  return { w: p.w, d: p.d, h, eaves: H, rh, over: 0.3 };
}

/** Haus der fünfziger Jahre: breite Fenster dicht an dicht, flach geneigtes Dach. */
function nachkriegshaus(b, p) {
  const { H } = koerper(b, p);
  const h = sattel(b, p.w, p.d, H, 2.6);
  return { w: p.w, d: p.d, h, eaves: H, rh: 2.6, over: 0.45 };
}

// --- Köln ----------------------------------------------------------------------------------------------------------

/** Schmales Haus der Altstadt: Giebel zum Rhein oder Traufe mit Gauben, unten Markisen. fachwerk: dunkle Balken auf Weiß. */
function rheinhaus(b, p) {
  const { F, G } = b;
  const { H, x } = koerper(b, p);
  const rh = p.rh ?? p.w * 0.82;
  let h;
  if (p.form === 'traufe') h = sattel(b, p.w, p.d, H, 4.4, [x(0) + 0.3, x(p.n - 1) - 0.3]);
  else if (p.form === 'zinnen') {
    // Zinnen: eine Brüstung ringsum, darauf Zähne, das Dach liegt dahinter
    F.box(0, H, -p.d / 2, p.w, 0.7, p.d, WEISS, { skip: 'b', g: [0.86, 1.04] });
    for (const q of reihe(5, -p.w / 2 + 0.55, (p.w - 1.1) / 4)) F.box(q, H + 0.7, -0.3, 1.1, 0.8, 0.6, WEISS, { skip: 'b' });
    h = H + 1.5;
  } else {
    h = giebel(b, p.w, p.d, H, rh, p.form, p.ort);
    // Luken: unten so viele, wie zwischen die Schrägen passen, darüber eine
    const breit = p.w > 7 ? [-1.05, 1.05] : [0];
    for (const q of breit) fenster(b, q, H + 0.7, 0.9, 1.25, { rahmen: p.rahmen });
    fenster(b, 0, H + (p.w > 7 ? 2.9 : 2.6), 0.62, 0.85, { rahmen: p.rahmen });
  }
  if (p.fachwerk !== undefined) {
    // Ständer zwischen den Fenstern, Riegel über und unter jedem Geschoss, Streben an den Ecken
    const col = p.fachwerk;
    const sp = x(1) - x(0);
    for (let i = 0; i <= p.n; i++) G.rect(x(0) + (i - 0.5) * sp, p.eg, 0.032, 0.2, H - p.eg, col);
    for (let f = 0; f <= p.floors; f++) G.rect(0, Math.min(p.eg + f * p.fh, H - 0.24), 0.036, p.w - 0.04, 0.24, col);
    for (let f = 0; f < p.floors; f++) for (const s of [-1, 1]) {
      const y = p.eg + f * p.fh + 0.24;
      const [q0, q1] = [s * (p.w / 2 - 0.1), s * (p.w / 2 - 0.62)];
      const e = [[q0, y, 0.034], [q0 - s * 0.18, y, 0.034], [q1 - s * 0.18, y + p.fh - 0.3, 0.034], [q1, y + p.fh - 0.3, 0.034]];
      if (p.w > 7.5) G.quad(...(s > 0 ? e.reverse() : e), col);
    }
  }
  return { w: p.w, d: p.d, h, eaves: H, ...(p.form === 'zinnen' ? {} : { rh: h - H }), over: p.stoff === undefined ? 0.45 : 1.8 };
}

// --- Hamburg -------------------------------------------------------------------------------------------------------

/** Speicher: kleine Fenster in Backstein, dazwischen Ladeluken übereinander, oben Windengiebel; das Dach aus Kupfer. */
function speicher(b, p) {
  const { T, F, G, R } = b;
  const { w, d, n, floors, fh, eg, luken } = p;
  const { H, x } = koerper(b, { ...p, zu: luken, laden: false });
  const rh = 5.4;
  const h = sattel(b, w, d, H, rh);
  for (const i of luken) {
    for (let f = 0; f < floors; f++) {
      const y = eg + f * fh + 0.25;
      G.rect(x(i), y, 0.03, 2.1, 2.6, FASSADE.sandstein);
      G.rect(x(i), y, 0.06, 1.7, 2.35, FASSADE.tanne, { g: [0.86, 1.08] });
    }
    // Windengiebel vor der Traufe, darunter der Balken mit dem Haken. Wände und Dach laufen nach hinten ins Dach des Hauses
    const k = 3.4;
    T.box(x(i), H - 0.6, -1.5, k, 3.4, 4.6, WHITE, { skip: 'kt' });
    b.gable(x(i), H + 2.8, -3, k, 7.6, 2.1, WHITE, { axis: 'z', part: R, oe: 0.2, og: 0.25, ridge: false });
    T.tri([x(i) - k / 2, H + 2.8, 0.8], [x(i) + k / 2, H + 2.8, 0.8], [x(i), H + 4.9, 0.8], WHITE);
    b.at(x(i), 0, 0.8, 0, () => fenster(b, 0, H + 0.5, 1.3, 1.9, { rahmen: FASSADE.sandstein }));
    F.box(x(i), H + 2.75, 1.25, 0.26, 0.3, 0.9, FASSADE.anthrazit, { skip: 'k' });
  }
  for (let f = 1; f <= floors; f += 2) gesimsband(b, w, eg + f * fh - 0.12, luken.map((i) => [x(i) - 1.1, x(i) + 1.1]));
  return { w, d, h, eaves: H, rh, over: 1.75, n };
}

/** Heller Streifen im Backstein, unterbrochen an den Ladeluken. */
function gesimsband(b, w, y, luecken) {
  let von = -w / 2 + 0.03;
  for (const [a, e] of [...luecken, [w / 2 - 0.03, w / 2]]) {
    b.G.rect((von + a) / 2, y, 0.02, a - von, 0.22, FASSADE.sandstein);
    von = e;
  }
}

/** Kontorhaus: Klinker, viele weiße Fenster, die beiden obersten Geschosse treten zurück. */
function kontorhaus(b, p) {
  const { T, F } = b;
  const { H, x } = koerper(b, p);
  F.box(0, H, 0.1 - p.d / 2, p.w, 0.34, p.d + 0.2, KUPFER, { skip: b.lod ? 'b' : '', g: [0.8, 1.05] });
  let [y, z] = [H + 0.34, 0];
  for (const k of [1, 2]) {
    const w = p.w - 2.4 * k;
    z -= 1.9;
    T.box(0, y, z - (p.d - 2 + z) / 2, w, 3, p.d - 2 + z, WHITE, { skip: 'bt' });
    b.at(0, 0, z, 0, () => { for (let i = 1; i < p.n - 1; i++) if (Math.abs(x(i)) < w / 2 - 1) fenster(b, x(i), y + 0.75, p.ww, 1.6); });
    F.box(0, y + 3, z - (p.d - 2 + z) / 2 + 0.12, w + 0.3, 0.26, p.d - 2 + z + 0.3, KUPFER, { g: [0.8, 1.05] });
    y += 3.26;
  }
  return { w: p.w, d: p.d, h: y, eaves: H, over: 0.35 };
}
/** Bürohaus am Hafen: Glas in Bändern zwischen hellen Decken, oben ein zurückgesetztes Geschoss. */
function hafenbuero(b, { w, d, floors, fh = 3.6 }) {
  const { F, G } = b;
  const H = floors * fh + 0.6;
  F.box(0, 0, -d / 2 - 0.175, w - 0.7, H, d - 1.05, FASSADE.stahl, { skip: 'bt', g: [0.8, 1.05] });
  for (let f = 0; f <= floors; f++) F.box(0, f ? f * fh : 0, -d / 2, w, f === floors ? 0.6 : f ? 0.55 : 0.4, d, FASSADE.nebel, { skip: f ? '' : 'b', g: [0.78, 1.04] });
  for (let f = 0; f < floors; f++) {
    const [y, h] = [f * fh + (f ? 0.55 : 0.4), fh - (f ? 0.55 : 0.4)];
    b.at(0, 0, -0.7, 0, () => {
      b.glasband(0, y, 0.03, w - 0.8, h, FENSTER.glas, 8, { zeile: f, g: [1.12, 0.74] });
      b.sides(w - 0.7, d - 0.7, () => G.rect(0, y, 0.03, d - 1, h, FENSTER.glas, { g: [1.1, 0.76], licht: false, glas: 3 + (f % 4) }), 'rl');
    });
  }
  F.box(0, H, -d / 2, w - 5, 3, d - 5, FASSADE.anthrazit, { skip: 'b' });
  return { w, d, h: H + 3, eaves: H, over: 0.3 };
}

// --- Türme hinter der ersten Reihe -----------------------------------------------------------------------------------

/** Spitzbogenfenster aus dunklem Glas auf der Wandebene: Mitte x, Unterkante y, Breite w, Höhe h. */
function bogenfenster(b, x, y, w, h, col = FENSTER.raum, licht = false) {
  const q = w / 2;
  b.G.poly([[x - q, y, 0.04], [x + q, y, 0.04], [x + q, y + h - q * 1.3, 0.04], [x, y + h, 0.04], [x - q, y + h - q * 1.3, 0.04]], col, { licht, glas: 1 });
}

/**
 * Der Westturm des Kaiserdoms in Frankfurt, roter Sandstein, 94,75 m hoch: zwei quadratische Geschosse (bis 24 und bis 42 m), darüber
 * das Achteck mit der Plattform bei 66 m und die Kuppel mit Rippen und Laterne; dahinter die Dächer von Lang- und Querhaus.
 */
function domturm(b) {
  const { F } = b;
  b.licht = 0; // nachts angestrahlt, vom Boden aus
  const a = 15;
  const z = -a / 2;
  const fase = { g: [0.88, 1.04] };
  for (const [y0, y1, w] of [[0, 24, a], [24.5, 42, a - 1]]) {
    F.box(0, y0, z, w, y1 - y0, w, ROT, { skip: 'bt', ...fase });
    F.box(0, y1, z, w + 0.9, y0 ? 0.9 : 0.5, w + 0.9, mix(ROT, 0xffffff, 0.12), { g: [0.75, 1.05] });
  }
  // Strebepfeiler an den Ecken, oben eine Fiale
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [px, pz] = [sx * (a / 2 - 0.4), z + sz * (a / 2 - 0.4)];
    F.box(px, 0, pz, 2.6, 46, 2.6, ROT, { skip: 'b', g: [0.86, 1.06] });
    F.lathe(px, 46, pz, [[1.5, 0], [1.1, 4], [1.45, 4.3], [0, 11]], ROT, { seg: 4, facet: true, a0: Math.PI / 4, bottom: true });
  }
  // Fenster an allen vier Seiten
  b.sides(a, a, () => { for (const x of [-2.9, 2.9]) bogenfenster(b, x, 5, 2.4, 14); }, 'frl');
  b.at(0, 0, -0.5, 0, () => b.sides(a - 1, a - 1, () => { for (const x of [-2.8, 2.8]) bogenfenster(b, x, 27, 2.6, 12); }, 'frl'));
  // Achteck mit hohen Fenstern, Plattform, Kuppel aus acht Kappen und die Laterne
  const r = 6.1;
  F.lathe(0, 42.9, z, [[r, 0], [r, 23.1], [r + 0.7, 23.5], [r + 0.7, 24.6]], ROT, { seg: 8, facet: true, a0: Math.PI / 8 });
  const ap = r * Math.cos(Math.PI / 8);
  for (let k = 0; k < 8; k++) b.at(0, 0, z, (k * Math.PI) / 4, () => b.at(0, 0, ap, 0, () => bogenfenster(b, 0, 46, 2.5, 17)));
  F.kuppel(0, 67.5, z, [[r - 0.6, 0], [r - 0.7, 3], [r - 1.5, 8], [r - 3, 12.4], [1.7, 15.2]], mix(ROT, FASSADE.schiefer, 0.35), { seg: 8, facet: true, a0: Math.PI / 8, bottom: true });
  b.dach(() => F.lathe(0, 82.6, z, [[1.75, 0], [1.6, 5.2], [2.1, 5.6], [0, 12.15]], ROT, { seg: 8, facet: true, a0: Math.PI / 8 }));
  // Langhaus und Querhaus: Dächer aus Schiefer (First und Traufe geschätzt nach den Fotos)
  F.box(0, 0, -a - 24, 21, 21, 48, ROT, { skip: 'btf', g: [0.88, 1.03] });
  F.box(0, 0, -a - 28, 64, 21, 13, ROT, { skip: 'bt', g: [0.88, 1.03] });
  b.gable(0, 21, -a - 24, 21, 48, 13, SCHIEFER, { axis: 'z', oe: 0.4, og: 0.05, rueckgiebel: ROT, ridge: false });
  b.gable(0, 21, -a - 28, 64, 13, 12, SCHIEFER, { axis: 'x', oe: 0.4, og: 0.2, giebel: ROT, ridge: false });
  return { w: 64.6, d: a + 48.5, h: 94.8, eaves: 21.2, over: 0.6, material: true };
}

/**
 * Groß St. Martin in Köln: der Vierungsturm, 75,2 m hoch, mit vier achteckigen Ecktürmen und steilem Helm, davor die drei
 * Konchen, dahinter das Langhaus (First 29,3 m, Traufe 21,1 m, die Kirche 55,5 m lang).
 */
function martinsturm(b) {
  const { F } = b;
  b.licht = 0;
  const a = 14;
  const mz = -16; // Mitte der Vierung
  const hell = mix(TUFF, 0xffffff, 0.22);
  // Konchen: halbrund nach vorn, links und rechts, oben die Zwerggalerie (ein dunkles Band) und ein Kegeldach
  for (const dreh of [0, Math.PI / 2, -Math.PI / 2]) b.at(0, 0, mz, dreh, () => {
    F.box(0, 0, a / 2 + 1, 12.4, 17, 2, TUFF, { skip: 'btkf', g: [0.88, 1.03] });
    F.lathe(0, 0, a / 2 + 2, [[6.2, 0], [6.2, 12.2], [5.9, 12.4], [5.9, 14.6], [6.5, 14.9], [6.5, 17]], [TUFF, hell, FASSADE.anthrazit, hell, TUFF], { seg: 9, a0: -Math.PI / 2, a1: Math.PI / 2, top: false, g: [0.9, 1.03] });
    b.dach(() => {
      F.lathe(0, 17, a / 2 + 2, [[6.9, 0], [0, 5.4]], SCHIEFER, { seg: 9, a0: -Math.PI / 2, a1: Math.PI / 2, bottom: true });
      F.quad([-6.9, 17, a / 2 + 2], [0, 22.4, a / 2 + 2], [0, 22.4, a / 2 - 0.1], [-6.9, 17, a / 2 - 0.1], SCHIEFER);
      F.quad([0, 22.4, a / 2 + 2], [6.9, 17, a / 2 + 2], [6.9, 17, a / 2 - 0.1], [0, 22.4, a / 2 - 0.1], SCHIEFER);
    });
  });
  // Vierungsturm: zwei Geschosse mit gekuppelten Bogenfenstern
  F.box(0, 0, mz, a, 47, a, TUFF, { skip: 'bt', g: [0.88, 1.04] });
  for (const y of [22.6, 34.4]) F.box(0, y, mz, a + 0.5, 0.5, a + 0.5, hell, { g: [0.8, 1.05] });
  b.at(0, 0, mz + a / 2, 0, () => b.sides(a, a, () => {
    for (const y of [24.4, 36.2]) for (const x of [-2.9, 0, 2.9]) bogenfenster(b, x, y, 2, 8.4);
  }, 'frlk'));
  F.box(0, 47, mz, a + 0.8, 0.7, a + 0.8, hell, { g: [0.75, 1.05] });
  // Ecktürme: achteckig, mit spitzen Helmen
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [px, pz] = [sx * (a / 2 + 0.3), mz + sz * (a / 2 + 0.3)];
    F.lathe(px, 0, pz, [[2.1, 0], [2.1, 50], [2.45, 50.4], [2.45, 51]], hell, { seg: 8, facet: true, a0: Math.PI / 8, top: false, g: [0.84, 1.05] });
    b.dach(() => F.lathe(px, 51, pz, [[2.55, 0], [0, 10.4]], SCHIEFER, { seg: 8, facet: true, a0: Math.PI / 8, bottom: true }));
  }
  // der steile Helm, oben die goldene Spitze
  b.dach(() => F.lathe(0, 47.7, mz, [[7.2, 0], [5.4, 5], [0, 27.5]], SCHIEFER, { seg: 8, facet: true, a0: Math.PI / 8, bottom: true }));
  F.lathe(0, 74.4, mz, [[0.45, 0], [0.5, 0.6], [0, 3]], 0xe0b04a, { seg: 5, bottom: true });
  // Langhaus
  F.box(0, 0, mz - a / 2 - 14.5, 12.6, 21.1, 29, TUFF, { skip: 'btf', g: [0.88, 1.03] });
  b.gable(0, 21.1, mz - a / 2 - 14.5, 12.6, 29, 8.2, SCHIEFER, { axis: 'z', oe: 0.4, og: 0.05, rueckgiebel: TUFF, ridge: false });
  return { w: 2 * (a / 2 + 9), d: 52.4, h: 77.4, eaves: 21.1, over: 0.6, material: true };
}

// --- Bausteine -----------------------------------------------------------------------------------------------------

const MAIN = { d: 12.5, fh: 3.4, eg: 4.2, ww: 1.2, wh: 1.95 };
const RHEIN = { d: 11, fh: 2.85, eg: 3.5, ww: 1, wh: 1.45, brust: 0.75, sprossen: 1 };
const ELBE = { d: 15, fh: 3.15, eg: 3.8, ww: 0.95, wh: 1.55, brust: 0.8 };
const HELL = [FASSADE.weiss, FASSADE.creme, 0xf0dfbd, FASSADE.sand];
const HAEUSER = {
  uferMain1: [mainhaus, { ...MAIN, w: 16, n: 5, floors: 4, stein: FASSADE.rosenstein, balkon: true }, HELL],
  uferMain2: [mainhaus, { ...MAIN, w: 12.4, n: 4, floors: 4, tuer: 0, hoch: 3.4 }, HELL],
  uferMain3: [sandsteinhaus, { ...MAIN, w: 14, n: 5, floors: 3, sprossen: 1, stein: mix(ROT, 0x000000, 0.12), rahmen: 0xd8b49c }, [ROT, 0xa66c56, 0x95604c]],
  uferMain4: [nachkriegshaus, { ...MAIN, w: 19.6, n: 7, floors: 5, fh: 2.95, ww: 1.75, wh: 1.5 }, [FASSADE.weiss, FASSADE.sand, 0xe8d3a6, FASSADE.kiesel]],
  uferMain5: [mainhaus, { ...MAIN, w: 18, n: 7, floors: 4, stein: ROT, zwerch: true, tuer: 1 }, HELL],
  uferRhein1: [rheinhaus, { ...RHEIN, w: 6.3, n: 3, floors: 4, form: 'spitz', stoff: 0xb5443a, tuer: 2 }],
  uferRhein2: [rheinhaus, { ...RHEIN, w: 7.8, n: 3, floors: 3, form: 'treppe', stoff: FASSADE.weiss, tuer: 2 }],
  uferRhein3: [rheinhaus, { ...RHEIN, w: 9.2, n: 4, floors: 4, form: 'traufe', stoff: 0x3f6f55, tuer: 3 }],
  uferRhein4: [rheinhaus, { ...RHEIN, w: 7.6, n: 3, floors: 3, form: 'spitz', stoff: 0x6f4a35, tuer: 2, fachwerk: 0x5a3a28, rahmen: 0x6b4630, ort: 0x5a3a28 }, [FASSADE.creme]],
  uferRhein5: [rheinhaus, { ...RHEIN, w: 10.4, n: 4, floors: 4, form: 'zinnen', laeden: [0xc0392f, FASSADE.weiss] }, [FASSADE.weiss]],
  uferRhein6: [rheinhaus, { ...RHEIN, w: 5.6, n: 2, floors: 4, form: 'spitz', tuer: 1, rh: 5.6 }],
  uferElbe1: [speicher, { ...ELBE, w: 27, n: 11, floors: 6, luken: [2, 8], rahmen: FASSADE.sandstein }, [0xa95640, 0x9c4f3b, 0xb65c42]],
  uferElbe2: [speicher, { ...ELBE, w: 19.5, n: 8, floors: 5, luken: [3], tuer: 6, rahmen: FASSADE.sandstein }, [BACKSTEINE.klinker[3], 0xa95640]],
  uferElbe3: [kontorhaus, { ...ELBE, w: 24, n: 9, floors: 6, fh: 3.3, ww: 1.5, wh: 1.7, stein: FASSADE.dunkelrot }, BACKSTEINE.klinker.slice(0, 3)],
  uferElbe4: [mainhaus, { ...MAIN, w: 14.6, n: 5, floors: 4, fh: 3.5, balkon: true }, [FASSADE.weiss, FASSADE.frost, FASSADE.creme]],
  uferElbe5: [hafenbuero, { w: 23, d: 15, floors: 6 }, [WHITE]],
};
// (Rosa, Hellblau, Beige, Weiß, Rotbraun, Schiefergrau)
const BUNT = [0xe3aa9a, 0xb9cfdb, 0xe6d3ae, 0xf1ece0, 0xb3705a, 0x8d979f, 0xe9c98f];

export const UFERHAEUSER = {};
for (const [name, [bau, p, tints = BUNT]] of Object.entries(HAEUSER)) for (const frei of [false, true]) {
  UFERHAEUSER[name + (frei ? '-frei' : '')] = { kind: 'town', tints, make: (b) => bau(b, { ...p, frei }) };
}
UFERHAEUSER.uferDomturm = { kind: 'town', make: domturm };
UFERHAEUSER.uferMartin = { kind: 'town', make: martinsturm };
