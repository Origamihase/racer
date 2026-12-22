// Die Server-Farm der SkylineTV-LIVE-Stadt. Michael am 22.12.2026: „Was mir noch fehlt ist die Server-Farm, die Skyline TV
// Live ermöglicht. Dort sind die Streaming Server.“ Sie nimmt das Wort beim Wort: eine rote Scheune voller Serverschränke,
// davor ein Acker voller Modems, daneben Silos als Speicher. Steht wie jede Szene (modellstadt-szenen.js): Front bei z = 0,
// +z zeigt zur Straße, x läuft längs, der Wagen kommt von −x. Woher was kommt (ausführlich in INSIDER.md,
// „SkylineTV-LIVE-Stadt“):
// - die große Tafel: „So viele Rechner brauchen wir, um den Livestream zu ermöglichen.“ (https://youtu.be/XRwjv__9TuI?t=8001)
// - der Acker: „Ich zum Beispiel selbst benutze 28 von diesen Dingern. Ups, Hälfte wieder kaputt.“ (C5ClUjzA9pI, 3:15)
// - der Lüfter mit den blauen Lichtern aus seinem Rucksack: „der zieht auch, das ist nicht nur Deko“ (XuR-yL3Ily0, 3:17:20)
// - das gelbe Kabel: „müsste eigentlich nicht raushängen … das geht wieder rein, aber es sieht einfach geil aus“ (3:19:24)
// - in der Scheune wohnen die Bots des Live-Bereichs (Wiki), vorn Nora, die Server-Bot; im großen Schrank daneben: „Für den
//   Live-Bereich … werden die oberen zwei von den Dingern verwendet. Die anderen sind für die Einblendungen und den Stream
//   selbst verantwortlich.“ (C5ClUjzA9pI, 4:39)
// - der Kochtopf: „da kommen alle Tools zusammen. Das wird einmal umgerührt.“ (MxbZsz6V8Lo, 25:28)
// - der Empfang auf einem Server: „Wo ist denn da der Empfang?“ „Der Empfang ist auf dem Server.“ (hsQVikM5sw8, 10:12)
// - die Tafel hinter dem Acker und das Eichhörnchen: „Wie ich das mit dem Internet mache? … Oh, guck mal. Ein
//   Eichhörnchen.“ (8L9Rw61VUUk und Hy8dqfKvJkU, 13:12)
// - die Silos: „Ich habe tausende von lustigen Momenten archiviert und markiert und der Server kennt sie alle.“
//   (Podcast, ptA5QyqOMfQ, 1:44:40)
// Lüfter, Löffel, Eichhörnchen und die blinkenden Lämpchen bewegt modellstadt-leben.js.
import { PAL, CITY, mix, rng } from './citycore.js';
import { circle, rrect } from './wahrzeichen-formen.js';
import { brett, schriftAspekt } from './modellstadt-schrift.js';
import { bogen, eck, platten, rahmen, schlauch, standtafel, treppe } from './modellstadt-szenen.js';

const ROT = CITY.falu;
const WEISS = PAL.frame;
const DACH = CITY.slateDark;
const HOLZ = mix(PAL.wood, CITY.sand, 0.45);
const ERDE = mix(PAL.earth, PAL.walnut, 0.35);
const GEHAEUSE = mix(PAL.ink, PAL.petrol, 0.3);
const BLENDE = [mix(PAL.darkMetal, PAL.petrol, 0.35), mix(PAL.darkMetal, PAL.ink, 0.45)];
// Lichter (Eimer L, leuchten immer gleich hell)
const LICHT = PAL.chalk;
const LED = { gruen: mix(PAL.grass[0], PAL.chalk, 0.15), blau: mix(PAL.skyTop, PAL.chalk, 0.2), gelb: PAL.signYellow, rot: PAL.red };
const ABENDS = { licht: true };

/** So viele Modems benutzte er, die Hälfte davon war „wieder kaputt“: vier Reihen zu sieben, 1 = kaputt. */
export const MODEMS = [
  [0, 1, 0, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 1, 0],
  [0, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 1, 0, 1, 0],
];
/** Die Bots des Live-Bereichs, je einer in seinem Schrank (Feld im Schriftbild), mit der Farbe seiner Lichter. */
export const BOTS = [
  ['nora', LED.blau], ['james', LED.gelb], ['claudia', PAL.orange], ['hugo', LED.gruen],
  ['victoria', PAL.awning[3]], ['elise', PAL.blossom[0]], ['volker', PAL.water], ['guenther', CITY.cloth[4]],
];

// Lage im Rahmen der Szene. Scheune: x0 der Giebel zum Wagen, der kommt, z0 die offene Front, z1 die Rückwand; Mansarddach
// mit Traufe, Knick (so weit eingezogen) und First
const ACKER = { x0: -28.8, x1: -14.4, z0: -1.5, z1: -12.6 };
const HOF = { x0: -14.4, x1: 29, d: 17.6 };
const S = { x0: -13, x1: 17.4, z0: -4.4, z1: -15.2, traufe: 5.3, knick: 8.4, ein: 1.75, first: 11 };
const ZM = (S.z0 + S.z1) / 2;
const HALB = (S.z0 - S.z1) / 2;
// (vier weite Felder, in jedem zwei Schränke: Aus dem Wagen schaut man zwischen den Pfosten auf die Server)
const JOCHE = 4;
const JOCH = (S.x1 - S.x0) / JOCHE;
const BODEN = 0.2;
const TOPF = { x: S.x0 + 2.5 * JOCH, z: -2.4, y: 0.72, r: 1.28, h: 1.35 };
/** Was sich bewegt (modellstadt-leben.js): Mitte des Lüfters im Giebel, Suppe im Topf, das Eichhörnchen auf seiner Trommel. */
export const FARM_LEBEN = {
  luefter: [S.x0 - 0.3, 7.72, ZM],
  topf: [TOPF.x, TOPF.y + TOPF.h - 0.16, TOPF.z],
  hoernchen: [-13.2, 1.12, -1.75],
  /** Dorthin schaut es: zum Wagen, der kommt. sicht: Weiter weg wird nichts davon gezeichnet (dort steht die Fernform). */
  blick: -0.7,
  sicht: 236,
  /** Ursprung der Lichtgruppen: die Mitte des Grundrisses, wie bei jedem Baustein ohne Vorderkante. */
  lichter: [0, 0, -HOF.d / 2],
  /** Lichtgruppen: [Takt in Sekunden, davon so lange an, versetzt um]. Die ersten beiden sind auch die Funkwellen der Modems. */
  takte: [[1.6, 0.75, 0], [1.6, 0.45, 0.3], [0.37, 0.6, 0], [2.3, 0.5, 0.9]],
};

// --- Blockschrift ------------------------------------------------------------------------------------------------------
// Buchstaben aus Strichen, jeder 1 hoch: [Breite, Striche]; ein Strich ist [x, y, b, h] oder ein Vieleck. Keiner liegt auf
// einem anderen
const d = 0.2;
const BLOCK = {
  S: [0.64, [[0, 0, 0.64, d], [0.44, d, d, 0.2], [0, 0.4, 0.64, d], [0, 0.6, d, 0.2], [0, 0.8, 0.64, d]]],
  E: [0.58, [[0, 0, d, 1], [d, 0, 0.38, d], [d, 0.4, 0.32, d], [d, 0.8, 0.38, d]]],
  R: [0.66, [[0, 0, d, 1], [d, 0.8, 0.46, d], [0.46, 0.55, d, 0.25], [d, 0.35, 0.46, d], [[0.4, 0], [0.66, 0], [0.52, 0.35], [0.28, 0.35]]]],
  V: [0.7, [[[0.24, 0], [0.35, 0], [0.35, 0.32], [0.21, 1], [0, 1]], [[0.35, 0], [0.46, 0], [0.7, 1], [0.49, 1], [0.35, 0.32]]]],
  F: [0.56, [[0, 0, d, 1], [d, 0.8, 0.36, d], [d, 0.4, 0.3, d]]],
  A: [0.66, [[0, 0, d, 1], [0.46, 0, d, 1], [d, 0.8, 0.26, d], [d, 0.3, 0.26, d]]],
  M: [0.84, [[0, 0, d, 1], [0.64, 0, d, 1], [[d, 0.68], [0.42, 0.3], [0.42, 0.62], [d, 1]], [[0.42, 0.3], [0.64, 0.68], [0.64, 1], [0.42, 0.62]]]],
  L: [0.56, [[0, 0, d, 1], [d, 0, 0.36, d]]],
  I: [d, [[0, 0, d, 1]]],
  '-': [0.36, [[0, 0.4, 0.36, d]]],
};
const SPERRE = 0.17; // Luft zwischen zwei Buchstaben
/** Breite eines Worts in Buchstabenhöhen. */
const wortBreite = (wort) => [...wort].reduce((a, c) => a + BLOCK[c][0] + SPERRE, -SPERRE);
/** Leuchtbuchstaben: Mitte x, Fuß y, Rückseite bei z, h hoch, tief dick; die Vorderseite leuchtet. */
function leuchtschrift(b, wort, x, y, z, h, tief) {
  const { F, L } = b;
  let cx = x - (wortBreite(wort) * h) / 2;
  for (const c of wort) {
    const [breite, striche] = BLOCK[c];
    for (const s of striche) {
      const pts = (typeof s[0] === 'number' ? [[s[0], s[1]], [s[0] + s[2], s[1]], [s[0] + s[2], s[1] + s[3]], [s[0], s[1] + s[3]]] : s).map(([px, py]) => [cx + px * h, y + py * h]);
      L.poly(pts.map(([px, py]) => [px, py, z + tief]), LICHT);
      if (!b.lod) F.extrude(pts, z, z + tief, mix(PAL.steel, PAL.chalk, 0.3), { caps: '' });
    }
    cx += (breite + SPERRE) * h;
  }
}

// --- Die Schränke --------------------------------------------------------------------------------------------------------
// Jeder [x, z, ry, w, h, Fächer, Farbe der Lichtleisten]; die acht der Bots stehen schräg wie Parkbuchten: So schaut jeder den
// Wagen an, der kommt
const SCHRAG = -0.74;
const SCHRAENKE = [
  ...BOTS.map(([, farbe], i) => ({ x: S.x0 + (i + 0.5) * (JOCH / 2), z: -7.25, ry: SCHRAG, w: 3.3, h: 4.0, faecher: 8, farbe })),
  // der große neben dem Tor: vier Fächer mit Aufschrift
  { x: -11.2, z: -12.15, ry: -Math.PI / 2, w: 3.6, h: 3.9, faecher: 4, farbe: LED.rot, gross: true },
  // die lange Reihe an der Rückwand
  ...Array.from({ length: 6 }, (_, i) => ({ x: -6.6 + i * 4.3, z: -14.05, ry: 0, w: 4.2, h: 3.3, faecher: 5, farbe: null })),
];
const TIEF = 0.85;
/** Fach j eines Schranks: Unterkante und Höhe. */
const fach = (s, j) => {
  const h = (s.h - 0.3) / s.faecher;
  return [0.15 + j * h, h];
};
function schrank(b, s) {
  const { F, L } = b;
  const nah = !b.lod;
  F.box(0, 0, -TIEF / 2, s.w, s.h, TIEF, GEHAEUSE, { skip: s.farbe === null ? 'bk' : 'b' });
  for (let j = 0; j < s.faecher; j++) {
    const [y, h] = fach(s, j);
    F.box(0, y + 0.035, 0.03, s.w - 0.34, h - 0.07, 0.06, BLENDE[j % 2], { skip: nah ? 'k' : 'klrtb' });
    if (!nah) continue;
    // Lüftungsschlitze rechts, zwei Griffe
    // (die große Reihe hat oben ihre Aufschrift: dort sitzen Schlitze und Lämpchen darunter)
    const [y0, y1] = s.gross ? [0.12, 0.28] : [0.24, 0.74];
    for (let k = 0; k < 3; k++) F.rect(s.w * 0.27, y + h * (y0 + ((y1 - y0) * k) / 2) - 0.015, 0.066, s.w * 0.3, 0.035, PAL.ink);
    for (const g of [-1, 1]) F.box(g * (s.w / 2 - 0.25), y + h * 0.28, 0.08, 0.05, h * 0.44, 0.05, PAL.steel, { skip: 'k' });
  }
  if (s.farbe !== null) for (const g of [-1, 1]) L.box(g * (s.w / 2 - 0.075), 0.1, 0.02, 0.07, s.h - 0.2, 0.06, s.farbe, { skip: 'kb' });
}
/**
 * Lämpchen in allen Schränken: gruppe 0 leuchtet immer (steckt im Ortsstück), 1 bis 4 blinken (FARM_LEBEN.takte). Fern
 * leuchten alle, wenige und größere.
 */
function schrankLichter(b, gruppe) {
  const { L } = b;
  const nah = !b.lod || gruppe > 0;
  SCHRAENKE.forEach((s, i) => {
    const rnd = rng(71 + i * 13);
    b.at(s.x, BODEN, s.z, s.ry, () => {
      for (let j = 0; j < s.faecher; j++) {
        const [y, h] = fach(s, j);
        const n = nah ? (s.farbe === null ? 7 : 9) : 3;
        const x0 = -s.w / 2 + 0.42;
        const w = s.gross ? s.w * 0.5 : s.w * 0.44;
        for (let k = 0; k < n; k++) {
          const [a, c] = [rnd(), rnd()];
          const g = a < 0.42 ? 0 : 1 + Math.floor(((a - 0.42) / 0.58) * 4);
          if (nah && (g !== gruppe || a > 0.96)) continue;
          const col = c < 0.55 ? LED.gruen : c < 0.82 ? LED.blau : c < 0.94 ? LED.gelb : LED.rot;
          const lw = nah ? 0.1 : 0.26;
          const ly = s.gross ? y + h * 0.2 : y + h * 0.5 - 0.045;
          L.rect(x0 + (k / (n - 1)) * w, ly, 0.075, lw, nah ? 0.09 : 0.12, col);
        }
      }
    });
  });
}

// --- Der Acker mit den Modems ---------------------------------------------------------------------------------------------
/** Platz des Modems in Reihe r, Spalte c: [x, z, ry]. */
const beet = (r, c) => {
  const k = ((c * 5 + r * 3) % 7) / 7 - 0.43;
  return [ACKER.x0 + 1.5 + c * 1.95 + (r % 2) * 0.35, -3.0 - r * 2.65, -0.62 + k * 0.5];
};
/** Ein Modem, gesteckt wie eine Pflanze: unten zwei Blätter, oben der Stecker. Ein kaputtes hängt schief und hat aufgegeben. */
function modem(b, kaputt, i) {
  const { F, L } = b;
  const nah = !b.lod;
  const blatt = kaputt ? PAL.hay : PAL.crown[3];
  for (const s of [-1, 1]) {
    F.quad([0, 0, 0.12], [s * 0.42, 0.34, 0.2], [s * 0.78, 0.36, 0], [s * 0.36, 0.22, -0.12], blatt, { beide: true });
    if (nah) F.quad([0, 0, -0.1], [s * 0.2, 0.34, -0.28], [s * 0.42, 0.52, -0.34], [s * 0.3, 0.2, -0.1], blatt, { beide: true, k: 0.88 });
  }
  const seite = i % 2 ? 1 : -1;
  b.xf([0, 0, 0], kaputt ? [0.18 * seite, 0, seite * (0.42 + ((i * 7) % 5) * 0.11)] : [0, 0, 0], 1, () => {
    F.rbox(0, 0.06, 0, 0.66, 1.02, 0.28, 0.12, kaputt ? mix(PAL.steel, PAL.darkMetal, 0.35) : PAL.chalk, { seg: nah ? 3 : 1, bottom: !!kaputt });
    F.box(0, 1.08, 0, 0.42, 0.36, 0.17, PAL.steel, { skip: 'b' });
    if (nah) {
      for (const s of [-1, 1]) F.rect(s * 0.1, 1.2, 0.089, 0.1, 0.1, PAL.ink);
      F.rect(0, 0.24, 0.144, 0.36, 0.2, kaputt ? PAL.darkMetal : PAL.signBlue);
      // das Pflaster, das nichts geholfen hat
      if (kaputt && i % 3 === 0) for (const a of [0.7, -0.7]) b.xf([0.02, 0.52, 0.15 + (a > 0 ? 0.004 : 0)], [0, 0, a], 1, () => F.rect(0, -0.055, 0, 0.44, 0.11, CITY.skin[0]));
    }
    L.rect(0, 0.72, 0.145, 0.2, 0.11, kaputt ? LED.rot : LED.gruen);
  });
}
/** Funkwellen über den heilen Modems: ring 0 klein, 1 groß. */
function funkwellen(b, ring) {
  const { L } = b;
  MODEMS.forEach((reihe, r) => reihe.forEach((kaputt, c) => {
    if (kaputt) return;
    const [x, z, ry] = beet(r, c);
    b.xf([x, 1.62, z], [0, ry, 0], 1, () => {
      const R = 0.3 + ring * 0.24;
      const n = 5;
      const P = (i, q) => {
        const a = Math.PI / 2 + ((i / n) * 2 - 1) * 0.8;
        return [Math.cos(a) * q, Math.sin(a) * q, 0];
      };
      for (let i = 0; i < n; i++) L.quad(P(i, R), P(i + 1, R), P(i + 1, R + 0.09), P(i, R + 0.09), LED.gruen, { beide: true });
    });
  }));
}
function acker(b) {
  const { F } = b;
  const nah = !b.lod;
  const { x0, x1, z0, z1 } = ACKER;
  const [xm, zm, w, t] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z0 - z1];
  // (die Wiese reicht bis an den Hof)
  F.box((HOF.x0 - 29) / 2, 0, -7, HOF.x0 + 29, 0.1, 14, PAL.grass[1], { skip: 'br' });
  F.box(xm, 0.1, zm, w, 0.06, t, ERDE, { skip: 'b' });
  for (let r = 0; r < 4; r++) F.frust(xm, 0.16, -3.0 - r * 2.65, w - 0.3, 1.7, w - 0.9, 0.8, 0.22, mix(ERDE, PAL.earth, 0.7), { skip: 'b' });
  // Einfassung aus Brettern
  for (const s of [-1, 1]) {
    F.box(xm, 0.1, zm + s * (t / 2 + 0.05), w + 0.2, 0.26, 0.1, HOLZ, { skip: 'b' });
    F.box(xm + s * (w / 2 + 0.05), 0.1, zm, 0.1, 0.26, t, HOLZ, { skip: 'bfk' });
  }
  let i = 0;
  MODEMS.forEach((reihe, r) => reihe.forEach((kaputt, c) => {
    const [x, z, ry] = beet(r, c);
    b.at(x, 0.36, z, ry, () => modem(b, !!kaputt, i));
    i++;
  }));
  // Zaun hinten und an der Seite
  const pfosten = (x, z) => F.box(x, 0.1, z, 0.14, 1.1, 0.14, WEISS, { skip: 'b' });
  for (let k = 0; k <= 6; k++) pfosten(x0 - 0.3 + (k / 6) * (w + 0.3), -13.7);
  for (let k = 1; k <= 4; k++) pfosten(x0 - 0.3, -13.7 + k * 2.9);
  for (const y of nah ? [0.5, 0.92] : [0.7]) {
    F.box(xm - 0.15, y, -13.62, w + 0.3, 0.13, 0.05, WEISS);
    F.box(x0 - 0.22, y, -7.9, 0.05, 0.13, 11.6, WEISS);
  }
  const schrift = [
    standtafel(b, 'sfModems', x0 + 2.0, 1.12, z0 + 0.7, 3.7, { rand: PAL.signGreen, pfosten: PAL.timber, dick: 0.12, ry: -0.5 }),
  ];
  // die Tafel, auf der er erklärt, wie er das mit dem Internet macht: hoch hinter dem Acker
  const h = 6.6 / schriftAspekt('sfInternet');
  const y = 2.35 + h / 2;
  schrift.push(...rahmen(b, x0 + 6.3, 0, -15.1, -0.36, () => {
    for (const s of [-1, 1]) {
      F.box(s * 2.5, 0, -0.22, 0.24, y + h / 2 + 0.1, 0.24, PAL.timber, { skip: 'b' });
      F.rod([s * 2.5, 2.6, -0.3], [s * 2.5, 0.05, -1.9], 0.08, PAL.timber, { seg: 5 });
    }
    F.box(0, y - h / 2 - 0.26, 0.02, 6.4, 0.1, 0.34, PAL.steel);
    // zwei Stifte auf der Ablage
    if (nah) for (const [px, col] of [[-1.6, PAL.red], [-0.9, PAL.signBlue]]) b.xf([px, y - h / 2 - 0.08, 0.08], [0, 0.2, Math.PI / 2], 1, () => F.cyl(0, 0, 0, 0.07, 0.07, 0.55, col, { seg: 6, bottom: true }));
    return { schrift: [brett(b, 'sfInternet', 0, y, 0, 6.6, { rand: PAL.steel, tief: 0.16 })] };
  }).schrift);
  return schrift;
}

// --- Das Eichhörnchen --------------------------------------------------------------------------------------------------------
/** Kabeltrommel als Tisch, darauf sitzt es. */
function trommel(b) {
  const { F } = b;
  const seg = b.lod ? 10 : 20;
  const [x, y, z] = FARM_LEBEN.hoernchen;
  b.at(x, 0.12, z, 0.3, () => {
    F.cyl(0, 0, 0, 0.98, 0.98, 0.12, HOLZ, { seg });
    // (nah in runden Windungen)
    const windung = b.lod ? [[0.74, 0], [0.74, 0.76]] : Array.from({ length: 31 }, (_, i) => [0.68 + 0.09 * Math.sqrt(Math.abs(Math.sin((i / 6) * Math.PI))), (i / 30) * 0.76]);
    F.lathe(0, 0.12, 0, windung, PAL.signBlue, { seg, top: false });
    F.cyl(0, y - 0.24, 0, 0.98, 0.98, 0.12, HOLZ, { seg, bottom: true });
    // das lose Ende mit Stecker
    if (!b.lod) schlauch(F, [[0.7, 0.4, 0.2], [0.98, 0.25, 0.5], [1.1, 0.07, 0.85], [1.45, 0.07, 1.0]], 0.05, PAL.signBlue, { seg: 6 });
  });
}
/** Das Eichhörnchen, sitzt auf y = 0 und schaut nach +z, rund einen Meter hoch. */
function hoernchen(b) {
  const { F } = b;
  const fell = mix(PAL.roof[0], PAL.walnut, 0.25);
  const hell = mix(CITY.sand, PAL.chalk, 0.5);
  const kugel = (x, y, z, r, col, o = {}) => F.ball(x, y, z, r, col, { ws: 12, hs: 8, ...o });
  b.organisch(() => {
    kugel(0, 0.32, 0, 0.27, fell, { sy: 1.2, sz: 0.95 });
    kugel(0, 0.3, 0.1, 0.2, hell, { sy: 1.25, sz: 0.9 });
    kugel(0, 0.76, 0.07, 0.21, fell, { sz: 1.08 });
    kugel(0, 0.69, 0.23, 0.095, hell, { sy: 0.8 });
    for (const s of [-1, 1]) {
      kugel(s * 0.17, 0.15, 0.1, 0.15, fell, { sz: 1.25, sy: 0.95 });
      kugel(s * 0.14, 0.045, 0.24, 0.07, fell, { sy: 0.6, sz: 1.7, ws: 8, hs: 5 });
      F.rod([s * 0.2, 0.5, 0.12], [s * 0.06, 0.43, 0.32], 0.05, fell, { seg: 6, caps: true });
      // Pinselohren
      F.lathe(s * 0.125, 0.92, 0.03, [[0.075, 0], [0.06, 0.1], [0.012, 0.25]], fell, { seg: 7, top: false });
    }
    // der Schweif: ein S aus immer dickeren Kugeln
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      kugel(0, 0.14 + t * 0.92, -0.26 - Math.sin(t * Math.PI * 0.9) * 0.24 + t * t * t * -0.12, 0.1 + 0.13 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62), i > 6 ? mix(fell, hell, 0.25) : fell, { ws: 10, hs: 6 });
    }
  });
  for (const s of [-1, 1]) {
    kugel(s * 0.115, 0.8, 0.235, 0.034, PAL.ink, { ws: 7, hs: 5 });
    kugel(s * 0.107, 0.812, 0.262, 0.011, PAL.chalk, { ws: 5, hs: 4 });
  }
  kugel(0, 0.715, 0.32, 0.028, PAL.ink, { ws: 6, hs: 4 });
  // die Nuss
  kugel(0, 0.4, 0.36, 0.085, PAL.wood, { ws: 9, hs: 6, sy: 1.15 });
  F.lathe(0, 0.42, 0.36, [[0.096, 0], [0.085, 0.06], [0.02, 0.1]], CITY.woodDark, { seg: 9, bottom: true });
  return { w: 0.8, d: 0.9, h: 1.2 };
}

// --- Die Scheune ----------------------------------------------------------------------------------------------------------------
/** Umriss des Giebels in seiner Ebene (Mitte 0), um e nach innen gerückt. */
const giebelUmriss = (e = 0) => {
  const [hw, hk] = [HALB - e, HALB - S.ein - e * 0.7];
  return [[-hw, 0], [hw, 0], [hw, S.traufe], [hk, S.knick - e * 0.6], [0, S.first - e * 1.2], [-hk, S.knick - e * 0.6], [-hw, S.traufe]];
};
/** Höhe der Giebelwand bei x (Mitte 0). */
const giebelHoch = (x) => {
  const a = Math.abs(x);
  const k = HALB - S.ein;
  return a > k ? S.traufe + ((HALB - a) / S.ein) * (S.knick - S.traufe) : S.knick + ((k - a) / k) * (S.first - S.knick);
};
/** Fugen zwischen den Brettern einer Giebelwand; frei: Kästen [x0, x1, y0, y1], über die keine läuft. */
function fugen(b, frei) {
  if (b.lod) return;
  for (let x = -HALB + 0.75; x < HALB - 0.5; x += 0.55) {
    let stuecke = [[0.5, giebelHoch(x) - 0.3]];
    for (const [x0, x1, y0, y1] of frei) {
      if (x < x0 || x > x1) continue;
      stuecke = stuecke.flatMap(([a, c]) => [[a, Math.min(c, y0)], [Math.max(a, y1), c]]).filter(([a, c]) => c - a > 0.15);
    }
    for (const [a, c] of stuecke) b.F.rect(x, a, 0.012, 0.05, c - a, ROT, { k: 0.72 });
  }
}
/** Weiße Bretter am Ortgang, Eckbretter und Sockel einer Giebelwand (Wandebene z = 0). */
function giebelRahmen(b) {
  const { F } = b;
  const u = giebelUmriss();
  for (const [p, q] of [[2, 3], [3, 4], [4, 5], [5, 6]]) {
    const [[x0, y0], [x1, y1]] = [u[p], u[q]];
    const l = Math.hypot(x1 - x0, y1 - y0);
    b.xf([(x0 + x1) / 2, (y0 + y1) / 2, 0.06], [0, 0, Math.atan2(y1 - y0, x1 - x0)], 1, () => F.box(0, 0, 0, l + 0.1, 0.3, 0.12, WEISS, { skip: 'k' }));
  }
  for (const s of [-1, 1]) F.box(s * (HALB - 0.15), 0.3, 0.05, 0.3, S.traufe - 0.3, 0.1, WEISS, { skip: 'k' });
}
/** Scheunentor: rotes Blatt, weißer Rahmen, weißes Kreuz. Mitte unten bei (x, y, z). */
function torblatt(b, x, y, z, w, h) {
  const { F } = b;
  F.box(x, y, z, w, h, 0.1, ROT);
  const r = 0.17;
  const v = z + 0.075;
  for (const s of [-1, 1]) {
    F.box(x + s * (w / 2 - r / 2), y, v, r, h, 0.05, WEISS, { skip: 'k' });
    F.box(x, y + (s > 0 ? h - r : 0), v, w - 2 * r, r, 0.05, WEISS, { skip: 'klr' });
  }
  const [iw, ih] = [w - 2 * r, h - 2 * r];
  const l = Math.hypot(iw, ih);
  for (const s of [-1, 1]) b.xf([x, y + h / 2, v + (s > 0 ? 0.006 : 0)], [0, 0, s * Math.atan2(ih, iw)], 1, () => F.box(0, -r / 2, 0, l - r * 0.9, r, 0.03, WEISS, { skip: 'klr' }));
}
/** Der Lüfter aus dem Rucksack, groß im Giebel: Gehäuse, Lichtring und Gitter; die Flügel dreht leben.js. */
function luefterGehaeuse(b, y) {
  const { F, L } = b;
  const nah = !b.lod;
  const n = nah ? 32 : 14;
  const loch = circle(1.52, n, 0, y);
  F.rect(0, y - 1.6, 0.03, 3.2, 3.2, PAL.ink);
  F.extrude(rrect(3.6, 3.6, 0.42, nah ? 4 : 1, 0, y), 0.02, 0.5, GEHAEUSE, { holes: [loch], caps: 'f' });
  // blauer Ring in der Öffnung
  for (let i = 0; i < n; i++) {
    const p = (k, r) => [Math.cos((k / n) * Math.PI * 2) * r, y + Math.sin((k / n) * Math.PI * 2) * r, 0.53];
    L.quad(p(i, 1.52), p(i, 1.68), p(i + 1, 1.68), p(i + 1, 1.52), LED.blau);
  }
  if (!nah) return;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.xf([sx * 1.55, y + sy * 1.55, 0.5], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.1, 0.09, 0.05, PAL.steel, { seg: 8 }));
  for (const r of [0.62, 1.08]) b.xf([0, y, 0.48], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, r, 0.022, PAL.steel, { seg: 28, tube: 4 }));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    F.rod([Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, 0.48], [Math.cos(a) * 1.52, y + Math.sin(a) * 1.52, 0.48], 0.022, PAL.steel, { seg: 4 });
  }
}
/** Die Flügel des Lüfters, Mitte im Ursprung, drehen sich um z. */
function luefterFluegel(b) {
  const { F, L } = b;
  const blau = mix(PAL.signBlue, PAL.skyTop, 0.55);
  const n = 7;
  for (let i = 0; i < n; i++) {
    b.xf([0, 0, 0], [0, 0, (i / n) * Math.PI * 2], 1, () => {
      const P = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
      const [i0, i1, m0, m1, a0, a1] = [P(0.28, 0, 0.08), P(0.28, 0.75, -0.08), P(0.85, 0.12, 0.1), P(0.85, 0.78, -0.1), P(1.42, 0.22, 0.12), P(1.42, 0.86, -0.12)];
      F.quad(i0, m0, m1, i1, blau, { beide: true });
      F.quad(m0, a0, a1, m1, mix(blau, PAL.chalk, 0.15), { beide: true });
      L.quad(P(1.34, 0.24, 0.125), P(1.43, 0.24, 0.125), P(1.43, 0.8, -0.1), P(1.34, 0.8, -0.1), LED.blau, { beide: true });
    });
  }
  b.xf([0, 0, -0.14], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.36, 0.33, 0.26, PAL.ink, { seg: 16 }));
  L.disc(0, 0, 0.125, 0.2, LICHT, { seg: 14 });
  return { w: 3, d: 0.4, h: 3 };
}

/** Umriss des Dachs in der Ebene (−z, y): beide Seiten mit Knick, d dick, unten übersteht es um e. */
function dachUmriss(e, dick) {
  const k = S.knick + 0.06;
  const f = S.first + 0.06;
  const [tx, ty] = [S.ein, S.knick - S.traufe];
  const l = Math.hypot(tx, ty);
  // halber Querschnitt von der Traufe zum First: innen, dann außen (um dick nach außen versetzt)
  const innen = [[HALB + (tx / l) * e, S.traufe + 0.06 - (ty / l) * e], [HALB - S.ein, k], [0, f]];
  const oben = HALB - S.ein;
  const l2 = Math.hypot(oben, f - k);
  const aussen = [[innen[0][0] + (ty / l) * dick, innen[0][1] + (tx / l) * dick], [oben + (ty / l) * dick * 0.75, k + dick * 1.02], [0, f + (dick * l2) / oben]];
  const m = (pts, s) => pts.map(([x, y]) => [-ZM + s * x, y]);
  return [...m(aussen, -1), ...m(aussen, 1).reverse().slice(1), ...m(innen, 1), ...m(innen, -1).reverse().slice(1)];
}

function scheune(b) {
  const { F, G, L } = b;
  const nah = !b.lod;
  const schrift = [];
  const { x0, x1, z0, z1, traufe } = S;
  const [xm, w] = [(x0 + x1) / 2, x1 - x0];
  // der Giebel zum Wagen: großes Tor, darüber der Name in Leuchtbuchstaben und der Lüfter
  const TOR = { w: 7.4, h: 3.95 };
  schrift.push(...rahmen(b, x0, 0, ZM, -Math.PI / 2, () => {
    F.extrude(giebelUmriss(), -0.24, 0, ROT, { holes: [eck(0, 0, TOR.w, TOR.h)], g: [0.9, 1.03] });
    const y = FARM_LEBEN.luefter[1];
    fugen(b, [[-TOR.w / 2 - 0.3, TOR.w / 2 + 0.3, 0, TOR.h + 0.3], [-1.8, 1.8, y - 1.8, y + 1.8], [-4.7, 4.7, 4.55, 5.85], [1.8, 4.1, 5.95, 7.35]]);
    giebelRahmen(b);
    for (const s of [-1, 1]) F.box(s * (TOR.w / 2 + 0.13), 0.12, 0.06, 0.26, TOR.h - 0.12, 0.12, WEISS, { skip: 'kb' });
    F.box(0, TOR.h, 0.07, TOR.w + 0.52, 0.26, 0.14, WEISS, { skip: 'k' });
    // (die Torblätter sind zur Seite geschoben, vor der Wand)
    for (const s of [-1, 1]) torblatt(b, s * (TOR.w / 2 + 0.98), 0.16, 0.16, 1.4, TOR.h - 0.2);
    leuchtschrift(b, 'SERVER-FARM', 0, 4.66, 0.02, 1.06, 0.12);
    luefterGehaeuse(b, y);
    return { schrift: [brett(b, 'sfLuefter', 2.92, 6.62, 0.1, 2.0, { rand: PAL.signBlue, tief: 0.08 })] };
  }).schrift);
  // der andere Giebel, die Rückwand
  b.at(x1, 0, ZM, Math.PI / 2, () => {
    F.extrude(giebelUmriss(), -0.24, 0, ROT, { g: [0.9, 1.03] });
    fugen(b, [[-1.5, 1.5, 0, 3.4], [-0.95, 0.95, 6.2, 8.4]]);
    giebelRahmen(b);
    torblatt(b, 0, 0.12, 0.05, 2.6, 3.0);
    F.box(0, 6.35, 0.05, 1.7, 1.9, 0.1, WEISS, { skip: 'k' });
    G.rect(0, 6.5, 0.106, 1.4, 1.6, PAL.glass, { g: [0.8, 1.1], licht: true });
    F.box(0, 6.5, 0.12, 0.09, 1.6, 0.04, WEISS, { skip: 'k' });
    F.box(0, 7.26, 0.12, 1.4, 0.09, 0.04, WEISS, { skip: 'klr' });
  });
  b.at(xm, 0, z1, Math.PI, () => {
    F.rect(0, 0, 0, w, traufe + 0.1, ROT, { g: [0.9, 1.03] });
    for (const s of [-1, 1]) F.box(s * (w / 2 - 0.15), 0.1, 0.05, 0.3, traufe - 0.1, 0.1, WEISS, { skip: 'k' });
  });
  // Front: Sockel, Sturz und Pfosten, dazwischen offen (das Glas bleibt weg: man sieht hinein)
  // (alles 3 cm vor den Kanten der Giebelwände und so viel kürzer: nirgends zwei Flächen in einer Ebene)
  const kurz = w - 0.06;
  F.box(xm, 0, z0 - 0.1, kurz, 0.5, 0.26, PAL.stone, { skip: 'b' });
  F.box(xm, 0.5, z0 - 0.1, kurz + 0.02, 0.08, 0.34, WEISS);
  F.box(xm, 4.5, z0 - 0.09, kurz, traufe - 4.4, 0.24, ROT);
  F.box(xm, 4.38, z0 - 0.07, kurz + 0.02, 0.16, 0.32, WEISS);
  for (let i = 0; i <= JOCHE; i++) {
    const x = x0 + i * JOCH + (i === 0 ? 0.22 : i === JOCHE ? -0.22 : 0);
    F.box(x, 0.58, z0 - 0.09, 0.34, 3.8, 0.24, WEISS, { skip: 'tb' });
    F.box(x, 0.58, z0 + 0.05, 0.16, 3.8, 0.06, ROT, { skip: 'tbk' });
  }
  // innen: heller Boden, Decke mit Balken und Leuchten, Wände in Petrol; abends brennt Licht
  // (1 cm vor den Giebelwänden, sonst flimmern sie gegen deren Rückseite)
  const [i0, i1, k0, k1] = [x0 + 0.25, x1 - 0.25, z0 - 0.26, z1 + 0.05];
  const wand = mix(PAL.petrol, PAL.water, 0.3);
  G.quad([i0, BODEN, z0], [i1, BODEN, z0], [i1, BODEN, k1], [i0, BODEN, k1], mix(PAL.concrete, PAL.stone, 0.75), ABENDS);
  G.rect((i0 + i1) / 2, BODEN, k1, i1 - i0, 5.0, wand, ABENDS);
  G.quad([i1, BODEN, k1], [i1, BODEN, k0], [i1, 5.2, k0], [i1, 5.2, k1], wand, ABENDS);
  G.quad([i0, BODEN, k0], [i0, BODEN, ZM + TOR.w / 2], [i0, 5.2, ZM + TOR.w / 2], [i0, 5.2, k0], wand, ABENDS);
  G.quad([i0, 5.2, k1], [i1, 5.2, k1], [i1, 5.2, k0], [i0, 5.2, k0], PAL.chalk, ABENDS);
  for (let i = 1; i < JOCHE; i++) F.box(x0 + i * JOCH, 4.92, (k0 + k1) / 2, 0.24, 0.28, k0 - k1, HOLZ, { skip: 'tfk' });
  for (let i = 0; i < JOCHE; i++) L.box(x0 + (i + 0.5) * JOCH, 5.06, -7.4, 3.2, 0.1, 0.22, LICHT, { skip: 't' });
  // die Schränke mit den Namen der Bots, die Reihe dahinter, der große neben dem Tor
  SCHRAENKE.forEach((s, i) => {
    if (b.lod && s.farbe === null && i % 2) return;
    schrift.push(...rahmen(b, s.x, BODEN, s.z, s.ry, () => {
      schrank(b, b.lod && s.farbe === null ? { ...s, w: 8.4 } : s);
      const out = [];
      if (s.gross) {
        ['sfLive', 'sfLive', 'sfEinblendungen', 'sfStream'].reverse().forEach((key, j) => {
          const [y, h] = fach(s, j);
          out.push(brett(b, key, 0, y + h * 0.65, 0.1, 2.85, { rand: PAL.ink, tief: 0.05, luft: 0.03 }));
        });
      }
      return { schrift: out };
    }).schrift);
  });
  schrankLichter(b, 0);
  // vor jedem Schrank der Name seines Bots, wie über den Boxen im Stall: an einem Arm unter der Traufe, dem Wagen zugedreht
  BOTS.forEach(([name], i) => {
    const { x } = SCHRAENKE[i];
    F.rod([x, 4.74, z0], [x, 4.74, z0 + 0.95], 0.04, PAL.darkMetal, { seg: 5, caps: true });
    if (nah) F.box(x, 4.56, z0 + 0.7, 0.08, 0.16, 0.06, PAL.darkMetal, { skip: 'tb' });
    schrift.push(brett(b, 'sf-' + name, x, 4.36, z0 + 0.75, 2.0, { rand: GEHAEUSE, tief: 0.1, ry: -0.6 }));
  });
  // Kabelbahn unter der Decke, von dort in jeden Schrank
  if (nah) {
    const farben = [PAL.signYellow, PAL.signBlue, PAL.orange];
    farben.forEach((col, i) => F.rod([i0 + 1, 4.72, -7.7 - i * 0.2], [i1 - 0.5, 4.72, -7.7 - i * 0.2], 0.075, col, { seg: 6, caps: true }));
    BOTS.forEach((_, i) => {
      const s = SCHRAENKE[i];
      const zk = -7.7 - (i % 3) * 0.2;
      schlauch(F, [[s.x - 0.5, 4.72, zk], [s.x - 0.2, 4.68, zk], [s.x, 4.5, zk - 0.03], [s.x + 0.05, BODEN + s.h, zk - 0.03]], 0.06, farben[i % 3], { seg: 6 });
    });
  }
  // Dach aus Blech, Mansardform; nah mit Stehfalzen
  const dach = dachUmriss(0.62, 0.2);
  b.at(0, 0, 0, Math.PI / 2, () => F.extrude(dach, x0 - 0.55, x1 + 0.55, DACH, { g: [0.88, 1.06], crease: 2, down: mix(HOLZ, PAL.walnut, 0.35) }));
  if (nah) {
    // (auf beiden Flächen jeder Seite, knapp in das Blech gesetzt)
    const aussen = [dach[0], dach[1], dach[2], dach[3], dach[4]];
    for (let i = 0; i <= 26; i++) {
      const x = x0 - 0.45 + (i / 26) * (w + 0.9);
      for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 4]]) {
        const [[a0, y0], [a1, y1]] = [aussen[p], aussen[q]];
        const l = Math.hypot(a1 - a0, y1 - y0);
        b.xf([x, (y0 + y1) / 2, -(a0 + a1) / 2], [Math.atan2(y1 - y0, a1 - a0), 0, 0], 1, () => F.box(0, -0.02, 0, 0.05, 0.075, l - 0.05, DACH, { k: 0.86, skip: 'bfk' }));
      }
    }
  }
  F.rod([x0 - 0.6, S.first + 0.3, ZM], [x1 + 0.6, S.first + 0.3, ZM], 0.13, DACH, { seg: 6, caps: true, k: 0.8 });
  // Dachreiter mit Wetterfahne: Funkwellen statt Hahn
  b.at(9.6, S.first - 0.25, ZM, 0, () => {
    // (reicht bis unter die Schräge: Das Dach fällt vom First weg)
    F.box(0, -0.6, 0, 1.9, 2.35, 1.9, WEISS, { skip: 'tb' });
    if (nah) b.at(0, 0, 0.95, 0, () => b.sides(1.9, 1.9, () => { for (let i = 0; i < 5; i++) F.box(0, 0.62 + i * 0.19, 0.012, 1.3, 0.1, 0.05, DACH, { skip: 'k' }); }));
    F.frust(0, 1.75, 0, 2.5, 2.5, 0.14, 0.14, 1.15, ROT, { skip: '' });
    F.rod([0, 2.85, 0], [0, 4.5, 0], 0.045, PAL.ink, { seg: 5 });
    b.at(0, 4.2, 0, -0.55, () => {
      F.ball(0, 0, 0, 0.13, CITY.gold, { ws: 8, hs: 6 });
      for (const r of [0.38, 0.66, 0.94]) {
        const n = nah ? 7 : 4;
        const P = (i, q) => [Math.cos(Math.PI * (0.25 + (i / n) * 0.5)) * q, Math.sin(Math.PI * (0.25 + (i / n) * 0.5)) * q, 0];
        for (let i = 0; i < n; i++) F.quad(P(i + 1, r), P(i, r), P(i, r + 0.13), P(i + 1, r + 0.13), CITY.gold, { beide: true });
      }
    });
  });
  // läuft die Farm, leuchtet LIVE
  b.at(-10.85, 6.02, z0 + 0.42, 0, () => {
    F.box(0, 0, -0.16, 3.5, 1.7, 0.32, PAL.ink);
    L.rect(0, 0.1, 0.012, 3.3, 1.5, PAL.red);
    leuchtschrift(b, 'LIVE', 0, 0.35, 0.02, 1.0, 0.05);
    for (const s of [-1, 1]) F.box(s * 1.3, -0.95, -0.2, 0.12, 1.0, 0.12, PAL.darkMetal, { skip: 'bt' });
  });
  // die große Tafel über der Front, auf Stützen vor dem Dach
  const tw = 20;
  const th = tw / schriftAspekt('sfRechner');
  const ty = traufe + 0.42 + th / 2;
  const tx = 1.7;
  schrift.push(brett(b, 'sfRechner', tx, ty, z0 + 0.42, tw, { rand: PAL.signYellow, tief: 0.18, luft: 0.1 }));
  for (let i = 0; i < 6; i++) {
    const x = tx - tw / 2 + 0.9 + (i / 5) * (tw - 1.8);
    F.rod([x, ty + th / 2 - 0.3, z0 + 0.26], [x, S.knick - 0.2, z0 - S.ein + 0.05], 0.06, PAL.darkMetal, { seg: 5 });
    F.box(x, traufe - 0.35, z0 + 0.22, 0.12, 1.0, 0.12, PAL.darkMetal, { skip: 'b' });
  }
  return schrift;
}

// --- Vor der Scheune: das gelbe Kabel, der Kochtopf, der Empfang --------------------------------------------------------------
/** Glatte Kurve (Catmull-Rom) durch die Punkte, n Stücke je Abschnitt. */
function kurve(pts, n) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, p, q, c] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n;
      out.push([0, 1, 2].map((m) => 0.5 * (2 * p[m] + (q[m] - a[m]) * t + (2 * a[m] - 5 * p[m] + 4 * q[m] - c[m]) * t * t + (3 * p[m] - a[m] - 3 * q[m] + c[m]) * t * t * t)));
    }
  }
  return out;
}
function gelbesKabel(b) {
  const { F } = b;
  const m = S.x0 + 1.5 * JOCH - 0.4;
  // Es kommt von der Kabelbahn unter der Decke, hängt unter dem Sturz heraus und geht wieder hinein, „in sich
  // geschlossen“. Die Schlaufe steht schräg zur Straße, rechts weiter vorn: So schaut sie den Wagen an, der kommt
  const weg = [[-3.6, 4.7, -7.6], [-3.5, 4.64, -6.5], [-3.2, 4.25, -5.3], [-2.8, 3.8, -4.55], [-2.4, 3.1, -4.2], [-1.9, 1.9, -3.93], [-0.1, 0.8, -3.25], [1.85, 1.85, -2.55], [2.38, 3.1, -2.7], [2.6, 3.8, -3.5], [2.8, 4.12, -4.6], [3.1, 4.5, -6], [3.3, 4.7, -7.6]].map(([x, y, z]) => [m + x, y, z]);
  schlauch(F, kurve(b.lod ? weg.slice(2, -2) : weg, b.lod ? 2 : 5), 0.17, PAL.signYellow, { seg: b.lod ? 5 : 9 });
  // darin spannt sein Schild, an allen vier Ecken ans Kabel gebunden
  const [w, y, z, ry] = [3.15, 2.42, -3.24, -0.47];
  const h = w / schriftAspekt('sfKabel');
  const [c, t] = [Math.cos(ry), Math.sin(ry)];
  if (!b.lod) for (const [u, v, x1, y1, z1] of [[-1, 1, -2.4, 3.25, -4.25], [-1, -1, -1.75, 1.7, -3.85], [1, 1, 2.3, 3.2, -2.72], [1, -1, 1.7, 1.75, -2.58]]) {
    F.rod([m + u * (w / 2) * c, y + v * (h / 2), z - u * (w / 2) * t], [m + x1, y1, z1], 0.025, PAL.darkMetal, { seg: 4 });
  }
  return [brett(b, 'sfKabel', m, y, z, w, { rand: PAL.signYellow, tief: 0.1, ry })];
}
function kochtopf(b) {
  const { F, L } = b;
  const nah = !b.lod;
  const seg = nah ? 24 : 12;
  const { x, y, z, r, h } = TOPF;
  const blau = PAL.signBlue;
  b.at(x, 0, z, 0, () => {
    // Herd aus Backstein, darin die Glut
    F.lathe(0, 0.12, 0, [[r + 0.34, 0], [r + 0.34, 0.52], [r + 0.2, y - 0.12]], PAL.brick, { seg: nah ? 16 : 10, facet: true });
    for (let i = 0; i < 4; i++) {
      b.at(0, 0, 0, -0.9 + i * 0.62, () => {
        F.extrude(bogen(0, 0.14, 0.42, 0.14, nah ? 5 : 3), 0, r + 0.33, PAL.ink, { sides: false, caps: 'f' });
        L.rect(0, 0.14, r + 0.335, 0.3, 0.13, PAL.orange);
      });
    }
    // der Topf: blaues Emaille mit weißem Rand, zwei Henkel
    F.lathe(0, y, 0, [[r * 0.84, 0], [r, 0.22], [r, h - 0.12], [r + 0.09, h - 0.07], [r + 0.09, h], [r - 0.07, h], [r - 0.07, h - 0.3]], [blau, blau, WEISS, WEISS, WEISS, mix(blau, PAL.ink, 0.35)], { seg, top: false });
    for (const s of [-1, 1]) b.xf([s * (r + 0.02), y + h * 0.66, 0], [0, 0, s * 0.35], 1, () => F.torus(0, 0, 0, 0.3, 0.06, WEISS, { a0: s > 0 ? 0 : Math.PI, a1: s > 0 ? Math.PI : 2 * Math.PI, seg: nah ? 10 : 5, tube: nah ? 6 : 4 }));
    F.disc(0, y + h - 0.17, 0, r - 0.05, mix(PAL.crown[3], PAL.signYellow, 0.35), { up: true, seg });
  });
  // aus der Scheune kommen alle Kabel hierher und hängen am Rand in den Topf: In der Mitte rührt der Löffel
  const farben = [PAL.red, PAL.orange, PAL.signGreen, PAL.water, PAL.chalk];
  farben.forEach((col, i) => {
    if (b.lod && i % 2) return;
    const a = -0.9 + i * 0.45;
    const [ex, ez] = [x + Math.sin(a) * (r - 0.18), z - Math.cos(a) * (r - 0.18)];
    const sx = x - 2.5 + i * 1.25;
    const weg = [[sx, 3.95, S.z0 - 0.7], [sx, 3.9, S.z0 + 0.12], [(sx + ex) / 2, 3.55 - Math.abs(i - 2) * 0.12, (S.z0 + ez) / 2 + 0.2], [ex, 2.9, ez], [ex, y + h - 0.3, ez]];
    schlauch(F, kurve(weg, nah ? 4 : 1), 0.085, col, { seg: nah ? 7 : 4 });
  });
  return [standtafel(b, 'sfTopf', x - 3.2, 1.18, -3.2, 3.35, { rand: blau, pfosten: PAL.steel, dick: 0.1, ry: -0.5 })];
}
/** Löffel und was in der Suppe schwimmt, Mitte im Ursprung, dreht sich um y (y = 0: Oberfläche der Suppe). */
function kochloeffel(b) {
  const { F } = b;
  F.rod([-0.75, -0.35, 0], [0.5, 2.75, 0], 0.09, HOLZ, { seg: 8, caps: true });
  b.xf([-0.8, -0.44, 0], [0, 0, 0.38], 1, () => F.ball(0, 0, 0, 0.32, HOLZ, { ws: 10, hs: 6, sy: 1.3, sz: 0.4 }));
  // Zahnräder und Bausteine
  for (const [x, z, r, col] of [[0.5, 0.45, 0.24, PAL.steel], [-0.35, -0.68, 0.19, CITY.gold]]) {
    b.xf([x, 0.03, z], [-Math.PI / 2 + 0.16, 0, 0.4], 1, () => {
      const pts = [];
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const q = i % 4 < 2 ? r : r * 0.76;
        pts.push([Math.cos(a) * q, Math.sin(a) * q]);
      }
      F.extrude(pts, -0.05, 0.05, col, { holes: [circle(r * 0.34, 8)] });
    });
  }
  for (const [x, z, col, ry] of [[-0.75, 0.3, PAL.red, 0.4], [0.72, -0.3, PAL.signYellow, 1.1], [0.05, 0.79, PAL.chalk, 0.2], [0.16, -0.78, PAL.orange, 0.7]]) b.xf([x, -0.05, z], [0.15, ry, 0.1], 1, () => F.box(0, 0, 0, 0.26, 0.17, 0.2, col));
  return { w: 2.2, d: 2.2, h: 2.8 };
}
/** „Der Empfang ist auf dem Server.“: ein mannshoher Server, oben drauf die Theke, dazu eine Treppe. */
function empfang(b) {
  const { F, L } = b;
  const nah = !b.lod;
  const Y = 2.15;
  return rahmen(b, 14.7, 0.12, -2.35, 0, () => {
    const [w, t] = [2.7, 2.2];
    F.box(0, 0, 0, w, Y, t, GEHAEUSE, { skip: 'b' });
    // vier Einschübe rundum, zur Straße und zum Wagen hin mit Lämpchen
    for (let j = 0; j < 4; j++) {
      const y = 0.12 + j * 0.49;
      F.box(0, y, 0, w + 0.08, 0.42, t + 0.08, BLENDE[j % 2], { skip: nah ? '' : 'tb' });
      for (const [ry, dist, br] of [[0, t / 2, w], [-Math.PI / 2, w / 2, t]]) {
        b.at(0, 0, 0, ry, () => {
          const n = nah ? 6 : 2;
          for (let k = 0; k < n; k++) L.rect(-br / 2 + 0.28 + k * (nah ? 0.17 : 0.4), y + 0.17, dist + 0.052, nah ? 0.1 : 0.25, 0.09, [LED.gruen, LED.gruen, LED.blau, LED.gruen, LED.gelb][(k + j * 2) % 5]);
          if (nah) for (let k = 0; k < 3; k++) F.rect(br * 0.24, y + 0.1 + k * 0.1, dist + 0.046, br * 0.34, 0.03, PAL.ink);
        });
      }
    }
    // Theke mit Klingel und Lampe, Geländer
    F.box(0, Y, 0, w + 0.1, 0.06, t + 0.1, HOLZ);
    b.at(-0.25, Y + 0.06, 0.35, -0.35, () => {
      F.box(0, 0, 0, 1.7, 0.92, 0.5, mix(PAL.walnut, PAL.wood, 0.35), { skip: 'b' });
      F.box(0, 0.92, 0.02, 1.86, 0.08, 0.66, PAL.chalk);
      if (nah) {
        F.ball(0.45, 1.0, 0.1, 0.12, CITY.gold, { ws: 10, hs: 5, lat: [0, Math.PI / 2] });
        F.ball(0.45, 1.13, 0.1, 0.03, CITY.gold, { ws: 5, hs: 4 });
        F.cyl(-0.6, 1.0, 0, 0.13, 0.1, 0.05, PAL.ink, { seg: 8 });
        F.rod([-0.6, 1.03, 0], [-0.55, 1.42, 0.05], 0.022, PAL.ink, { seg: 4 });
        F.lathe(-0.52, 1.36, 0.08, [[0.2, 0], [0.09, 0.2]], PAL.signGreen, { seg: 10, bottom: true });
      }
    });
    for (const [a, c] of [[[-w / 2, -t / 2], [-w / 2, t / 2]], [[-w / 2, t / 2], [w / 2, t / 2]], [[-w / 2, -t / 2], [w / 2, -t / 2]]]) {
      F.rod([a[0], Y + 1.0, a[1]], [c[0], Y + 1.0, c[1]], 0.035, PAL.chalk, { seg: 5, caps: true });
      if (nah) F.rod([a[0], Y + 0.55, a[1]], [c[0], Y + 0.55, c[1]], 0.022, PAL.chalk, { seg: 4 });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.rod([sx * w / 2, Y, sz * t / 2], [sx * w / 2, Y + 1.02, sz * t / 2], 0.035, PAL.chalk, { seg: 5, caps: true });
    // die Treppe an der abgewandten Seite, zwischen zwei Wangen
    b.at(w / 2, 0, 0, Math.PI / 2, () => treppe(b, 0, 1.2, 0, 1.5, Y, 0.05, 8, HOLZ));
    for (const s of [-1, 1]) {
      const [x0, x1, z] = [w / 2 + 0.05, w / 2 + 1.56, s * 0.63];
      F.extrude([[x0, 0], [x1, 0], [x1, 0.3], [x0 + 0.1, Y + 0.05], [x0, Y + 0.05]], z - 0.03, z + 0.03, PAL.steel);
      F.rod([x1 - 0.06, 1.12, z], [x0, Y + 1.0, z], 0.035, PAL.chalk, { seg: 5, caps: true });
      F.rod([x1 - 0.06, 0, z], [x1 - 0.06, 1.14, z], 0.035, PAL.chalk, { seg: 5 });
    }
    // das Schild über der Theke
    const sh = 3.3 / schriftAspekt('sfEmpfang');
    const sy = Y + 2.35 + sh / 2;
    const c = Math.cos(-0.5);
    const s0 = Math.sin(-0.5);
    for (const s of [-1, 1]) F.box(s * 1.2 * c - 0.1 * s0, Y, -0.75 - s * 1.2 * s0 - 0.1 * c, 0.09, 2.35 + sh, 0.09, PAL.darkMetal, { skip: 'b' });
    return {
      schrift: [brett(b, 'sfEmpfang', 0, sy, -0.75, 3.3, { rand: PAL.signBlue, ry: -0.5 })],
      zutaten: [['frau_stand', -0.3, Y + 0.06, -0.45, -0.4], ['opa_stand', -1.95, 0, 1.45, 2.5]],
    };
  });
}

// --- Die Silos und der Sendemast --------------------------------------------------------------------------------------------------
// Name und Füllstand schauen den Wagen an, der kommt
const SILO_RY = -0.82;
/** Silo aus Wellblech mit Kuppel, Leiter und Füllstand (0 … 1). */
function silo(b, x, z, r, h, voll) {
  const { F, L } = b;
  const nah = !b.lod;
  const seg = nah ? 24 : 12;
  const blech = mix(PAL.steel, PAL.chalk, 0.35);
  b.at(x, 0, z, 0, () => {
    F.cyl(0, 0, 0, r + 0.18, r + 0.18, 0.4, PAL.concrete, { seg });
    F.lathe(0, 0.4, 0, [[r, 0], [r, h]], blech, { seg, top: false, g: [0.9, 1.05] });
    // Ringe
    for (let y = 1.6; y < h; y += nah ? 1.5 : 3) F.lathe(0, 0.4 + y, 0, [[r, -0.06], [r + 0.06, -0.04], [r + 0.06, 0.04], [r, 0.06]], PAL.steel, { seg, top: false });
    F.lathe(0, 0.4 + h, 0, [[r + 0.12, 0], [r + 0.02, 0.18], [r * 0.72, r * 0.42], [r * 0.3, r * 0.62], [0.32, r * 0.66]], PAL.steel, { seg, bottom: true, crease: 0.5 });
    F.cyl(0, 0.4 + h + r * 0.64, 0, 0.32, 0.3, 0.3, PAL.darkMetal, { seg: 8 });
    // Füllstand unter dem Namen: ein Schlitz, darin leuchtet blau, was schon da ist
    b.at(0, 0, 0, SILO_RY, () => {
      const [y0, l] = [1.4, h - 3.2];
      F.box(0, y0, r, 0.5, l, 0.16, PAL.ink, { skip: 'k' });
      L.rect(0, y0 + 0.12, r + 0.085, 0.3, (l - 0.24) * voll, LED.blau);
      if (nah) for (let i = 1; i < 6; i++) F.rect(0, y0 + 0.12 + (i / 6) * (l - 0.24), r + 0.09, 0.3, 0.05, PAL.ink);
    });
    // Leiter
    if (nah) {
      b.at(0, 0, 0, 0.75, () => {
        for (const s of [-1, 1]) F.rod([s * 0.24, 0.3, r + 0.16], [s * 0.24, h + 0.6, r + 0.16], 0.03, PAL.darkMetal, { seg: 4 });
        for (let y = 0.7; y < h + 0.4; y += 0.5) F.box(0, y, r + 0.16, 0.48, 0.04, 0.04, PAL.darkMetal, { skip: 'lr' });
      });
    }
  });
}
function speicher(b) {
  const { F } = b;
  const nah = !b.lod;
  // (gestaffelt: Vom Wagen, der kommt, verdeckt keiner den Namen des anderen)
  const SILOS = [['sfSchule', 21.5, -6.1, 1.95, 9.4, 0.95], ['sfFeuerwehr', 26.3, -3.9, 2.05, 10.8, 0.86], ['sfBrunnen', 24.3, -11.0, 2.3, 13.2, 0.98]];
  const schrift = [];
  for (const [key, x, z, r, h, voll] of SILOS) {
    silo(b, x, z, r, h, voll);
    // das Thema steht rund um den Bauch (r: leben.js schriftNetz)
    schrift.push({ key, x, y: h - 0.95, z, ry: SILO_RY, w: r * 1.5, r: r + 0.075 });
  }
  // Rohre zur Scheune und zwischen den vorderen beiden (keins läuft vor einem Namen vorbei)
  F.rod([21.5, 10.7, -6.5], [16.2, S.knick + 1.2, -8.6], 0.22, PAL.steel, { seg: nah ? 10 : 6 });
  F.rod([23.3, 13.9, -11.2], [16.4, S.knick + 1.5, -10.8], 0.18, PAL.steel, { seg: nah ? 8 : 5 });
  F.rod([25.7, 12.1, -4.2], [21.8, 11.0, -5.9], 0.16, PAL.steel, { seg: nah ? 8 : 5 });
  schrift.push(standtafel(b, 'sfSpeicher', 22.2, 2.45, -0.95, 6.0, { rand: PAL.signBlue, pfosten: PAL.steel, dick: 0.14, ry: -0.42 }));
  return schrift;
}
/** Gittermast mit zwei Schüsseln, oben das rote Licht (blinkt, leben.js). */
const MAST = { x: 27.4, z: -14.6, h: 17.5 };
function sendemast(b) {
  const { F } = b;
  const nah = !b.lod;
  const { x, z, h } = MAST;
  b.at(x, 0, z, 0.4, () => {
    F.box(0, 0, 0, 2.4, 0.5, 2.4, PAL.concrete, { skip: 'b' });
    const R = (y) => 0.95 - 0.68 * (y / h);
    const ecke = (i, y) => {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      return [Math.sin(a) * R(y), y, Math.cos(a) * R(y)];
    };
    const n = nah ? 9 : 4;
    for (let i = 0; i < 3; i++) {
      F.rod(ecke(i, 0.4), ecke(i, h), 0.06, PAL.chalk, { seg: nah ? 5 : 4 });
      for (let k = 0; k < n; k++) {
        const [y0, y1] = [0.5 + (k / n) * (h - 0.6), 0.5 + ((k + 1) / n) * (h - 0.6)];
        F.rod(ecke(i, y0), ecke(i + 1, y1), 0.032, k % 2 ? PAL.red : PAL.chalk, { seg: 3 });
        if (nah) F.rod(ecke(i, y1), ecke(i + 1, y1), 0.032, k % 2 ? PAL.red : PAL.chalk, { seg: 3 });
      }
    }
    F.rod([0, h - 0.2, 0], [0, h + 1.6, 0], 0.05, PAL.steel, { seg: 5, caps: true });
    for (const [y, ry, r] of [[9.2, -1.2, 1.15], [12.6, 0.35, 0.9]]) {
      b.at(0, y, 0, ry, () => {
        F.rod([0, 0, 0], [0, 0, R(y) + 0.35], 0.06, PAL.steel, { seg: 5 });
        b.xf([0, 0, R(y) + 0.5], [Math.PI / 2 - 0.12, 0, 0], 1, () => {
          F.lathe(0, 0, 0, [[0.1, -0.3 * r], [0.62 * r, -0.18 * r], [r, 0.1 * r]], PAL.chalk, { seg: nah ? 18 : 9, top: false, bottom: true });
          F.lathe(0, 0, 0, [[r, 0.1 * r], [0.6 * r, -0.18 * r + 0.02], [0, -0.26 * r + 0.02]], PAL.chalk, { seg: nah ? 18 : 9, top: false, k: 0.86 });
          F.rod([0, -0.26 * r, 0], [0, 0.55 * r, 0], 0.03, PAL.darkMetal, { seg: 4, caps: true });
        });
      });
    }
  });
}

function serverfarm(b) {
  b.at((HOF.x0 + HOF.x1) / 2, 0, 0, 0, () => platten(b, HOF.x1 - HOF.x0, HOF.d, 0.12, 2.9, mix(PAL.sidewalk, CITY.sand, 0.5)));
  const schrift = [...acker(b), ...scheune(b), ...gelbesKabel(b), ...kochtopf(b), ...speicher(b)];
  trommel(b);
  sendemast(b);
  const auf = empfang(b);
  schrift.push(...auf.schrift);
  // fern leuchtet der Mast immer, nah blinkt er (leben.js)
  if (b.lod) b.L.ball(MAST.x, MAST.h + 1.7, MAST.z, 0.3, LED.rot, { ws: 6, hs: 4 });
  return {
    w: 58, d: HOF.d, h: MAST.h + 1.9, schrift,
    zutaten: [
      ...auf.zutaten,
      // der Bauer mit Strohhut zwischen seinen Modems, vorn jemand, der das Eichhörnchen entdeckt hat
      ['markt_stand', -19.4, 0.16, -4.35, -0.5],
      ['kind_cheer', -14.9, 0.1, -0.75, 2.6],
      ['frau2_stand', -16.1, 0.1, -0.7, 2.2],
      ['mann_stand', -6.4, BODEN, -5.6, -2.4],
    ],
  };
}

/** Eine Lichtgruppe (FARM_LEBEN.takte) für alle Schränke; die ersten beiden sind auch die Funkwellen, die letzte der Mast. */
const lichtgruppe = (i) => (b) => {
  const [x, y, z] = FARM_LEBEN.lichter;
  b.at(-x, -y, -z, 0, () => {
    schrankLichter(b, i + 1);
    if (i < 2) funkwellen(b, i);
    if (i === 3) b.L.ball(MAST.x, MAST.h + 1.7, MAST.z, 0.26, LED.rot, { ws: 8, hs: 6 });
  });
  return { w: 58, d: HOF.d, h: MAST.h + 2 };
};

export const SERVERFARM_BAU = {
  msServerfarm: ['region', {}, serverfarm],
  msSfLuefter: ['bahn', { fade: 0.2, low: 1 }, luefterFluegel],
  msSfLoeffel: ['bahn', { fade: 0.2, low: 1 }, kochloeffel],
  msSfHoernchen: ['bahn', { fade: 0.2, low: 1 }, hoernchen],
  ...Object.fromEntries(FARM_LEBEN.takte.map((_, i) => ['msSfLicht' + i, ['bahn', { fade: 0.2, low: 1 }, lichtgruppe(i)]])),
};
