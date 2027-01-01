// Die Dorfkirchen am Straßenrand (24.12.2026): Bis dahin stand von der Nordsee bis Texas dieselbe. Jede Gegend bekommt ihre
// eigene (xxl/dorf.js): Feldstein mit Satteldach in der Uckermark, Zwiebelturm in Oberbayern, Treppengiebel in Dänemark,
// freistehender Campanile in der Poebene, weiße Holzkirche in Neuengland. Gebaut aus denselben Teilen wie die Häuser
// (dorfbau.js), auch hier drei Formen. Quellen zu den Bauweisen: plan/GEGENDEN.md, Abschnitt „Die Dörfer“.
//
// Der First liegt längs der Straße (x), der Turm meist links, die Mitte des Grundrisses im Ursprung. Alle Fenster einer
// Kirche tragen dieselbe Nummer: Nachts leuchten alle oder keines.
import {
  hof, teil, schmuckgiebel, geschoss, gemauert, eimer, bretter, veranda, arch, clock, onion, weathercock,
  BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, STEIN, PAL, CITY, HELL, mix,
} from './dorfbau.js';
import { dachbelag } from './citycore.js';

const { PI } = Math;
const LICHT = 41; // Nummer aller Kirchenfenster
const WEISS = HOLZ.weiss;
const [ROT, ROTBRAUN] = BACKSTEINE.backstein;
const FELDSTEIN = STEIN.feldstein;
const GRAU = STEIN.grauwacke;
const SANDSTEIN = STEIN.sandstein;
const MALTA = STEIN.kalk;
const TUFF = STEIN.tuff;
const KUPFER = CITY.copper;
const SCHIEFER = DECKE.schiefer;
const LAMELLE = mix(CITY.ink, PAL.timber, 0.5);
const GLAS = mix(PAL.glass, PAL.glassDark, 0.45);

// --- Teile -----------------------------------------------------------------------------------------------------------------
/** Kirchenfenster in der Wandebene z = 0, unten bei y; tief: so weit reicht der Rahmen nach hinten, wo die Wand sich wegkrümmt. */
function fenster(b, x, y, w, h, { spitz = false, rahmen = PAL.stone, tief = 0 } = {}) {
  const von = b.G.ecken;
  if (b.weit) b.G.rect(x, y, 0.05, w + 0.1, h - w * 0.12, mix(GLAS, rahmen, 0.25), { glas: 0 });
  else {
    const n = b.lod ? 5 : 9;
    const innen = arch(x, w, y, h, n, spitz);
    b.G.extrude(arch(x, w + 0.32, y - 0.16, h + 0.32, n, spitz), -tief, b.lod ? 0.03 : 0.07, rahmen, { caps: 'f', holes: [innen], sides: !b.lod });
    b.G.extrude(innen, 0.014, 0.015, GLAS, { caps: 'f', sides: false, g: [1.15, 0.75], glas: 0 });
    if (!b.lod) {
      b.G.rect(x, y, 0.03, 0.08, h - 0.08, rahmen);
      if (h > 2.4) b.G.rect(x, y + h * 0.42, 0.03, w, 0.08, rahmen);
    }
  }
  b.scheiben.push([von, b.G.ecken, LICHT]);
}
/** n Fenster, gleich verteilt über die Länge len; die ersten ab fallen weg (dort steht ein Turm davor). */
function reihe(b, len, n, y, w, h, o, ab = 0) {
  for (let i = ab; i < n; i++) fenster(b, -len / 2 + (len / n) * (i + 0.5), y, w, h, o);
}
/** Schallöffnung mit Lamellen; offen: die Glocke hängt im Freien. */
function schall(b, x, y, w, h, { spitz = false, rahmen = PAL.stone, offen = false } = {}) {
  const farbe = offen ? mix(CITY.ink, PAL.stone, 0.18) : LAMELLE;
  if (b.weit) {
    b.G.rect(x, y, 0.05, w, h * 0.94, farbe);
    return;
  }
  const n = b.lod ? 5 : 8;
  const innen = arch(x, w, y, h, n, spitz);
  b.G.extrude(arch(x, w + 0.36, y - 0.14, h + 0.32, n, spitz), 0, b.lod ? 0.03 : 0.07, rahmen, { caps: 'f', holes: [innen], sides: !b.lod });
  b.G.extrude(innen, 0.012, 0.013, farbe, { caps: 'f', sides: false });
  if (b.lod) return;
  if (offen) b.G.disc(x, y + h * 0.42, 0.03, w * 0.26, mix(CITY.gold, CITY.ink, 0.45), { seg: 9 });
  else for (let q = y + 0.25; q < y + h - w * 0.55; q += 0.34) b.G.rect(x, q, 0.03, w - 0.1, 0.1, mix(LAMELLE, PAL.stone, 0.35));
}
/** Portal in der Wandebene, Schwelle bei 0. */
function portal(b, x, w, h, { spitz = false, rahmen = PAL.stone, col = HOLZ.braun, stufe = true } = {}) {
  b.geht('tuer', x, w);
  if (b.weit) {
    b.G.rect(x, 0.05, 0.06, w, h * 0.93, col);
    return;
  }
  const n = b.lod ? 6 : 10;
  const innen = arch(x, w, 0.1, h, n, spitz);
  b.G.extrude(arch(x, w + 0.5, 0.05, h + 0.28, n, spitz), 0, b.lod ? 0.04 : 0.12, rahmen, { caps: 'f', holes: [innen], sides: !b.lod });
  // (aus der Nähe vor dem Sockel, der 5 cm vor die Wand ragt, wie dorfbau.js tor)
  const z = b.lod ? 0.03 : 0.07;
  b.G.extrude(innen, z - 0.01, z, col, { caps: 'f', sides: false, g: [0.86, 1.05] });
  if (b.lod) return;
  b.G.rect(x, 0.1, z + 0.005, 0.06, h - w * 0.5, mix(col, CITY.ink, 0.4));
  if (stufe) b.F.box(x, 0, 0.32, w + 0.9, 0.18, 0.64, PAL.stone, { skip: 'kb' });
}
/** Kreuz auf einer Spitze; breit genug, dass es aus der Ferne nicht flimmert, und in der Fernform weg. */
function kreuz(b, x, y, z, h = 1.5, col = CITY.gold) {
  if (b.weit) return;
  const t = b.lod ? 0.16 : 0.1;
  b.F.box(x, y, z, t, h, t, col, { skip: 'b' });
  b.F.box(x, y + h * 0.58, z, h * 0.56, t, t, col);
}

/**
 * Schiff: First längs x. p: lang, breit, hoch (Traufe), rh, wand { art, col }, n Fenster je Seite, fen { y, w, h, spitz,
 * rahmen }, form (Dach), oe, og, sockel, sockelCol, ab: so viele Fenster fallen vorn links weg, weil dort eine Vorhalle steht.
 * Zurück kommt die Höhe des Firsts.
 */
function schiff(b, x, z, { lang, breit, hoch, rh, wand = {}, n = 4, fen = {}, form, oe = 0.4, og = 0.2, sockel = 0.4, sockelCol, t, ab = 0 }) {
  teil(b, x, z, 0, () => {
    hof(b, { w: lang, d: breit, h: [hoch - sockel], sockel, sockelCol, wand: [wand], dach: { first: 'x', rh, oe, og, form, t } });
    for (const s of [0, PI]) {
      b.at(0, 0, 0, s, () => b.at(0, 0, breit / 2, 0, () => {
        reihe(b, lang - 0.8, n, fen.y ?? hoch * 0.3, fen.w ?? 1.15, fen.h ?? hoch * 0.55, fen, s ? 0 : ab);
      }));
    }
  });
  return hoch + rh;
}
/**
 * Chor am Ende x, zeigt nach +x: rund, mit facet aus seg ebenen Wänden. Drei Fenster: im eckigen Chor jedes mitten auf seiner
 * Wand, im runden so weit außen wie die Ecken des Vielecks, aus dem er besteht (sonst sticht eine durch die Scheibe).
 */
function chor(b, x, z, r, hoch, rh, { wand = {}, seg = 10, fen, facet = false } = {}) {
  const [P, c] = eimer(b, wand.col);
  const n = b.weit ? Math.min(seg, 5) : b.lod ? Math.min(seg, 7) : seg;
  gemauert(b, wand.art, c, () => P.lathe(x, 0, z, [[r, 0], [r, hoch]], c, { seg: n, a0: 0, a1: PI, top: false, g: [0.88, 1.02], facet }));
  b.R.lathe(x, hoch - 0.12, z, [[r + 0.35, 0], [0, rh]], HELL, { seg: n, a0: 0, a1: PI, top: false, g: [0.85, 1.05], facet });
  if (!fen) return;
  const q = facet ? r * Math.cos(PI / seg / 2) : r;
  for (const k of [-1, 0, 1]) {
    const a = PI * (0.5 + k * (facet ? 1 / seg : 0.28));
    b.at(x + Math.sin(a) * q, 0, z + Math.cos(a) * q, a, () => fenster(b, 0, fen.y ?? hoch * 0.3, fen.w ?? 1, fen.h ?? hoch * 0.5, { ...fen, tief: facet ? 0 : 0.1 }));
  }
}
/**
 * Turm w × w, Mitte bei (x, z), Mauer bis h, darüber helm(b, w, h). p: wand, uhr (Höhe der Uhr), luke { y, w, h, spitz,
 * offen, n }, sims [Höhen], simsCol, tuer { w, h }, schlitz (kleine Fenster), ecken (Farbe der Eckquader), schiffHoch: so hoch reicht
 * an der Seite schiffSeite (r) der First des Schiffs. Was dort in seinem Dach steckte, fällt weg: Die Uhr schaute zur Hälfte aus den
 * Ziegeln (R84-A162).
 */
function turm(b, x, z, { w, d = w, h, wand = {}, uhr, luke, sims = [], simsCol = PAL.stone, tuer, schlitz, ecken, helm, schiffHoch = 0, schiffSeite = 'r' }) {
  b.at(x, 0, z, 0, () => {
    b.at(0, 0, d / 2, 0, () => {
      geschoss(b, w, d, 0, h, { ...wand, oben: false });
      const [P, c] = eimer(b, wand.col);
      P.quad([-w / 2, h, 0], [w / 2, h, 0], [w / 2, h, -d], [-w / 2, h, -d], c, { k: 0.9 }); // Mauerkrone rings um den Helm
      if (!b.weit) for (const y of sims) b.F.box(0, y, -d / 2, w + 0.34, 0.26, d + 0.34, simsCol);
      if (ecken !== undefined && !b.lod) for (const sx of [-1, 1]) for (const sz of [0, -d]) for (let y = 0.1, i = 0; y < h - 0.6; y += 0.62, i++) b.F.box(sx * (w / 2 - (i % 2 ? 0.2 : 0.3)), y, sz + (sz ? 1 : -1) * (i % 2 ? 0.3 : 0.2), i % 2 ? 0.46 : 0.66, 0.5, i % 2 ? 0.66 : 0.46, ecken, { skip: 'tb', unten: true });
      b.sides(w, d, (len, seite) => {
        const dach = seite === schiffSeite ? schiffHoch : 0;
        const y0 = luke && (luke.y ?? h - luke.h - 0.9);
        // (die Schallluke beginnt dort über dem First; was zu niedrig würde, bleibt weg: Der First schnitt sonst in sie hinein, R84-A163)
        const tiefer = luke ? Math.max(0, (dach && dach + 0.3) - y0) : 0;
        if (luke && tiefer < luke.h * 0.4) {
          const n = luke.n ?? 1;
          for (let i = 0; i < n; i++) schall(b, (i - (n - 1) / 2) * (luke.w + 0.45), y0 + tiefer, luke.w, luke.h - tiefer, luke);
        }
        if (uhr && uhr - 0.95 > dach && (!b.lod || seite !== 'k')) {
          if (b.weit) b.G.disc(0, uhr, 0.05, 0.95, CITY.ivory, { seg: 6 });
          else clock(b, 0, uhr, 0.95);
        }
        if (schlitz && !b.lod && seite !== 'k') for (const y of schlitz) if (y > dach) b.G.rect(0, y, 0.02, 0.35, 1.1, GLAS);
      });
      if (tuer) portal(b, 0, tuer.w, tuer.h, tuer);
    });
    helm?.(b, w, h, d);
  });
}

// --- Turmhelme: (b, w, y, d) => …, Turm w × d, Mauerkrone bei y --------------------------------------------------------------
const gedeckt = (b, col, fn) => b.dach(fn, dachbelag(col));
/** Vierseitige Pyramide. */
const pyramide = (hh, col, { oe = 0.35, kreuze = true, hahn = false } = {}) => (b, w, y, d) => {
  gedeckt(b, col, () => b.F.frust(0, y, 0, w + 2 * oe, d + 2 * oe, 0.14, 0.14, hh, col, { skip: b.lod ? 'b' : '', g: [0.84, 1.06] }));
  if (hahn) weathercock(b, 0, y + hh - 0.1, 0);
  else if (kreuze) kreuz(b, 0, y + hh - 0.15, 0);
};
/** Achteckiger Spitzhelm: unten vierseitig, darüber acht Seiten bis zur Spitze. giebel: vier Giebelchen am Fuß. */
const spitze = (hh, col, { giebel, hahn = true, fuss = 0.16 } = {}) => (b, w, y) => {
  const r = w * 0.5;
  const oben = w * Math.min(0.8, 0.928 - 0.69 * fuss); // (so schmal, dass die Spitze aus dem Fuß wächst, auch aus einem hohen)
  gedeckt(b, col, () => {
    b.F.frust(0, y, 0, w + 0.6, w + 0.6, oben, oben, hh * fuss, col, { skip: b.lod ? 'bt' : 't', g: [0.8, 0.95] });
    b.F.lathe(0, y + hh * fuss * 0.35, 0, [[r * 1.02, 0], [r * 0.74, hh * 0.24], [0.07, hh * (1 - fuss * 0.35)]], col, { seg: 8, a0: PI / 8, a1: PI / 8 + 2 * PI, facet: true, g: [0.84, 1.08] });
  });
  if (giebel !== undefined) {
    const h = w * 0.72;
    // (bis hierhin verdeckt der Fuß des Helms das Giebelchen, darüber sitzt die Luke: Sie steckte zu einem Drittel darin, R84-A163)
    const fuss0 = (0.28 * hh * fuss) / (w / 2 + 0.3 - oben / 2);
    for (let i = 0; i < 4; i++) {
      b.at(0, 0, 0, (i * PI) / 2, () => {
        const [P, c] = eimer(b, giebel);
        P.tri([-w * 0.42, y, w / 2 + 0.02], [w * 0.42, y, w / 2 + 0.02], [0, y + h, w / 2 + 0.02], c);
        gedeckt(b, col, () => {
          b.F.quad([-w * 0.46, y + 0.02, w / 2 + 0.24], [0, y + h + 0.05, w / 2 + 0.24], [0, y + h + 0.05, 0.4], [-w * 0.46, y + 0.02, 0.4], col, { k: 0.94 });
          b.F.quad([0, y + h + 0.05, w / 2 + 0.24], [w * 0.46, y + 0.02, w / 2 + 0.24], [w * 0.46, y + 0.02, 0.4], [0, y + h + 0.05, 0.4], col, { k: 1.02 });
        });
        if (!b.weit) b.at(0, 0, w / 2 + 0.02, 0, () => schall(b, 0, y + fuss0 + 0.1, w * 0.2, (h - fuss0) * 0.55, { rahmen: PAL.stone }));
      });
    }
  }
  if (hahn) weathercock(b, 0, y + hh - 0.15, 0);
  else kreuz(b, 0, y + hh - 0.2, 0);
};
/** Zwiebelhaube, mit oben: eine kleine Laterne und eine zweite Zwiebel. */
const zwiebel = (hh, col, { trommel, oben = true } = {}) => (b, w, y) => {
  const [P, c] = eimer(b, trommel);
  const n = b.weit ? 8 : b.lod ? 10 : 16;
  const r = w * 0.46;
  P.lathe(0, y, 0, [[r, 0], [r, 1.3]], c, { seg: 8, a0: PI / 8, a1: PI / 8 + 2 * PI, facet: true, top: false });
  b.F.lathe(0, y + 1.3, 0, onion(r * 0.98, hh * (oben ? 0.72 : 1)), col, { seg: n, g: [0.84, 1.06] });
  if (oben) {
    const y1 = y + 1.3 + hh * 0.52;
    P.lathe(0, y1, 0, [[r * 0.34, 0], [r * 0.34, hh * 0.18]], c, { seg: 8, top: false });
    b.F.lathe(0, y1 + hh * 0.18, 0, onion(r * 0.36, hh * 0.34), col, { seg: b.weit ? 6 : 10, g: [0.86, 1.06] });
  }
  kreuz(b, 0, y + 1.3 + hh * (oben ? 1.02 : 0.98), 0);
};
/** Welsche Haube mit Laterne (Sachsen, Thüringen, Schlesien). */
const haube = (hh, col, { laterne = STEIN.grauwacke } = {}) => (b, w, y) => {
  const r = w * 0.56;
  const dreh = { seg: 8, a0: PI / 8, a1: PI / 8 + 2 * PI, facet: true };
  gedeckt(b, col, () => b.F.lathe(0, y, 0, [[r * 1.1, -0.1], [r * 1.06, 0.25], [r * 0.98, hh * 0.18], [r * 0.7, hh * 0.32], [r * 0.42, hh * 0.38], [r * 0.4, hh * 0.44]].map(([p, q]) => [p, q + 0.1]), col, { ...dreh, g: [0.84, 1.05] }));
  b.F.lathe(0, y + hh * 0.44, 0, [[r * 0.34, 0], [r * 0.34, hh * 0.2]], laterne, { ...dreh, top: false });
  if (!b.weit) for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * PI) / 2, () => b.at(0, 0, r * 0.34 * Math.cos(PI / 8), 0, () => b.G.rect(0, y + hh * 0.47, 0.02, r * 0.17, hh * 0.13, LAMELLE)));
  gedeckt(b, col, () => b.F.lathe(0, y + hh * 0.63, 0, [[r * 0.44, 0], [r * 0.36, hh * 0.07], [r * 0.14, hh * 0.15], [0.07, hh * 0.37]], col, { ...dreh, g: [0.86, 1.06] }));
  weathercock(b, 0, y + hh - 0.1, 0);
};
/** Satteldach auf dem Turm („Käsbissen“); First quer zum Schiff (z) oder längs (x). stufen: Treppengiebel. */
const kaesbissen = (rh, col, { achse = 'z', wand = {}, stufen = false, rand } = {}) => (b, w, y, d) => {
  const [P, c] = eimer(b, wand.col);
  const [S, L, ry] = achse === 'z' ? [w / 2, d / 2, 0] : [d / 2, w / 2, PI / 2];
  b.at(0, 0, 0, ry, () => {
    if (stufen) for (const s of [0, PI]) b.at(0, 0, 0, s, () => b.at(0, 0, L + 0.03, 0, () => schmuckgiebel(b, S, y, rh, 'stufen', { ...wand, t: 0.5, rand })));
    else gemauert(b, wand.art, c, () => P.extrude([[-S, y], [S, y], [0, y + rh]], 0.01 - L, L - 0.01, c, { sides: false }));
    gedeckt(b, col, () => b.gable(0, y, 0, 2 * S, 2 * L, rh, col, { axis: 'z', oe: 0.3, og: stufen ? -0.4 : 0.22, t: 0.2, glatt: true }));
    if (!b.weit) for (const s of [0, PI]) b.at(0, 0, 0, s, () => b.at(0, 0, L + 0.04, 0, () => schall(b, 0, y + rh * 0.16, 0.7, Math.min(1.7, rh * 0.42), { rahmen: PAL.stone })));
  });
  weathercock(b, 0, y + rh, 0);
};
/** Zinnenkranz mit Eckfialen (England). */
const zinnen = (col, { art = 'bruch', fialen = true } = {}) => (b, w, y) => {
  b.F.box(0, y, 0, w + 0.3, 0.3, w + 0.3, col);
  gemauert(b, art, col, () => b.F.box(0, y + 0.3, 0, w + 0.1, 0.55, w + 0.1, col, { skip: 'b', unten: true }));
  if (!b.weit) for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * PI) / 2, () => { for (const x of [-0.36, -0.12, 0.12, 0.36]) b.F.box(x * w, y + 0.85, w / 2 - 0.15, w * 0.14, 0.6, 0.4, col, { skip: 'b', unten: true }); });
  if (fialen) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.F.frust(sx * w * 0.47, y + 0.3, sz * w * 0.47, 0.6, 0.6, 0.12, 0.12, 2.6, col, { skip: 'b', unten: true });
};

// --- Kirchen ------------------------------------------------------------------------------------------------------------------
export const KIRCHEN = {
  // Oberbayern, Allgäu, Tirol, Österreich, Böhmen: weiß, steiles Ziegeldach, Turm mit doppelter Zwiebel
  zwiebelturm: {
    dach: DECKE.rot, mass: [28.5, 11],
    baue(b) {
      const schiffHoch = schiff(b, 1.6, 0, { lang: 17, breit: 10.5, hoch: 7, rh: 6.2, n: 4, fen: { y: 2.4, w: 1.2, h: 3.4, rahmen: BACKSTEINE.gelbklinker[0] } });
      chor(b, 10, 0, 4.1, 6.4, 3.6, { seg: 12, fen: { y: 2.4, w: 1, h: 2.8, rahmen: BACKSTEINE.gelbklinker[0] } });
      turm(b, -9.6, 0, { schiffHoch, w: 5, h: 17, uhr: 11.6, luke: { w: 1.1, h: 2.3, y: 13.6, rahmen: BACKSTEINE.gelbklinker[0] }, sims: [9.4, 16.8], simsCol: 0xe8d6ae, tuer: { w: 1.5, h: 2.9 }, helm: zwiebel(6.4, KUPFER) });
    },
  },
  // Niederbayern, Hallertau, Südtirol: schlanker Turm mit vier Giebeln und spitzem Helm
  spitzturm: {
    dach: DECKE.rot, mass: [27.5, 10],
    baue(b) {
      const schiffHoch = schiff(b, 1.4, 0, { lang: 17, breit: 9.6, hoch: 6.4, rh: 6.4, n: 4, fen: { y: 2, w: 1, h: 3.2, spitz: true, rahmen: FASSADE.sand } });
      chor(b, 9.8, 0, 3.8, 6, 4.2, { seg: 5, facet: true, fen: { y: 2, w: 0.9, h: 2.8, spitz: true, rahmen: FASSADE.sand } });
      turm(b, -9.2, 0, { schiffHoch, w: 4.5, h: 17.5, uhr: 13.2, luke: { w: 0.9, h: 1.9, y: 14.8, spitz: true }, sims: [6.4, 12], simsCol: FASSADE.sand, tuer: { w: 1.4, h: 2.8, spitz: true }, helm: spitze(11, SCHIEFER, { giebel: WEISS, hahn: false }) });
    },
  },
  // Mark, Uckermark, Altmark, Mecklenburg: Feldstein, breiter Westturm mit Satteldach, Ziegel an den Öffnungen
  feldsteinkirche: {
    dach: DECKE.rot, mass: [26, 10.5],
    baue(b) {
      const wand = { art: 'bruch', col: FELDSTEIN };
      const schiffHoch = schiff(b, 2.6, 0, { lang: 15, breit: 8.6, hoch: 5.2, rh: 5.2, wand, n: 4, sockel: 0.1, fen: { y: 1.9, w: 0.8, h: 2.3, rahmen: ROT } });
      schiff(b, 11.2, 0, { lang: 3.4, breit: 6.2, hoch: 4.6, rh: 3.9, wand, n: 1, sockel: 0.1, fen: { y: 1.9, w: 0.7, h: 1.9, rahmen: ROT } });
      turm(b, -7.6, 0, { schiffHoch, w: 5.6, d: 8.8, h: 10.6, wand, luke: { w: 0.8, h: 1.6, y: 8, n: 2, rahmen: ROT }, tuer: { w: 1.6, h: 2.8, rahmen: ROT }, schlitz: [4.6], helm: kaesbissen(4.8, DECKE.rot, { achse: 'z', wand: { art: 'backstein', col: ROT } }) });
    },
  },
  // Norddeutschland, Niederrhein, Flandern: Backstein, Strebepfeiler, hoher achteckiger Helm aus Kupfer oder Schiefer
  backsteinkirche: {
    dach: DECKE.dunkelrot, mass: [30.5, 12],
    baue(b) {
      const wand = { art: 'backstein', col: ROTBRAUN };
      const spitz = { spitz: true, rahmen: BACKSTEINE.klinker[1] };
      const schiffHoch = schiff(b, 2, 0, { lang: 18, breit: 10.4, hoch: 7, rh: 6.6, wand, n: 5, fen: { y: 2, w: 1.1, h: 3.9, ...spitz } });
      pfeiler(b, 2, 18, 10.4, 7, 5, ROTBRAUN);
      chor(b, 11, 0, 4.1, 6.6, 4.4, { wand, seg: 5, facet: true, fen: { y: 2, w: 1, h: 3.4, ...spitz } });
      turm(b, -9.8, 0, { schiffHoch, w: 5.6, h: 17, wand, uhr: 12, luke: { w: 0.95, h: 2.6, y: 13.4, n: 2, ...spitz }, sims: [6.8, 16.8], simsCol: BACKSTEINE.klinker[1], tuer: { w: 1.8, h: 3.4, ...spitz }, helm: spitze(14, KUPFER) });
    },
  },
  // Marsch, Ostfriesland, Groningen: Backstein, Turm mit Satteldach
  friesenkirche: {
    dach: DECKE.hellrot, mass: [30.5, 9],
    baue(b) {
      const wand = { art: 'backstein', col: ROT };
      const schiffHoch = schiff(b, 3, 0, { lang: 17, breit: 8.6, hoch: 6, rh: 5, wand, n: 5, fen: { y: 2.6, w: 0.9, h: 2.4, rahmen: FASSADE.sand } });
      chor(b, 11.5, 0, 3.7, 5.8, 3.4, { wand, seg: 10, fen: { y: 2.6, w: 0.8, h: 2.1, rahmen: FASSADE.sand } });
      turm(b, -8.6, 0, { schiffHoch, w: 5.8, h: 14, wand, uhr: 9.4, luke: { w: 0.95, h: 2, y: 11, n: 2 }, tuer: { w: 1.6, h: 2.8, rahmen: FASSADE.sand }, schlitz: [5], helm: kaesbissen(4, DECKE.hellrot, { achse: 'z', wand }) });
    },
  },
  // Hessen, Franken, Weserbergland: Mauerwerk, vierkantiger Turm, spitzer Schieferhelm
  schieferspitze: {
    dach: SCHIEFER, mass: [27.5, 10],
    baue(b) {
      const schiffHoch = schiff(b, 2, 0, { lang: 16, breit: 9.4, hoch: 6.2, rh: 5.2, n: 4, sockelCol: SANDSTEIN, fen: { y: 2, w: 1.05, h: 2.9, rahmen: SANDSTEIN } });
      chor(b, 10, 0, 3.7, 5.8, 3.8, { seg: 5, facet: true, fen: { y: 2, w: 0.9, h: 2.6, rahmen: SANDSTEIN } });
      turm(b, -8.4, 0, { schiffHoch, w: 5.2, h: 13.4, ecken: SANDSTEIN, uhr: 9.6, luke: { w: 0.95, h: 1.9, y: 10.9, rahmen: SANDSTEIN }, sims: [6.6, 13.2], simsCol: SANDSTEIN, tuer: { w: 1.6, h: 2.9, rahmen: SANDSTEIN }, helm: spitze(12.5, SCHIEFER) });
    },
  },
  // Vogelsberg, Wetterau, Nordhessen: Fachwerkkirche mit Dachreiter
  fachwerkkirche: {
    dach: SCHIEFER, mass: [16.5, 11],
    baue(b) {
      const fen = { w: 1.1, h: 1.7, rahmen: WEISS, kreuz: 2 };
      const m = hof(b, {
        w: 16, d: 10, h: [3.4, 2.9], sockel: 0.6, sockelCol: SANDSTEIN, wand: [{ col: WEISS, fach: 'mann', holz: HOLZ.dunkel }], dach: { first: 'x', form: 'walm', rh: 5.4, oe: 0.5 },
        v: ['F.FTF.F', 'F.F.F.F'], s: ['F.F', 'F.F'], k: ['F.F.F.F', 'F.F.F.F'], fen, tuer: { w: 1.5, col: HOLZ.braun, rahmen: HOLZ.dunkel },
      });
      turmreiter(b, 0, m.H + m.rh - 1.4, 0, 2.9, 3.6, SCHIEFER, haube(6.4, SCHIEFER, { laterne: WEISS }));
    },
  },
  // Mosel, Eifel, Hunsrück, Westerwald, Sauerland: weiß gekalkt, Schiefer, geknickter Helm auf massigem Turm
  schieferkirche: {
    dach: SCHIEFER, mass: [26.5, 9.5],
    baue(b) {
      const schiffHoch = schiff(b, 2, 0, { lang: 15, breit: 9, hoch: 6, rh: 5.4, n: 4, sockelCol: DECKE.zinn, fen: { y: 1.9, w: 0.95, h: 2.9, spitz: true, rahmen: FASSADE.lehm } });
      chor(b, 9.5, 0, 3.6, 5.8, 4, { seg: 5, facet: true, fen: { y: 1.9, w: 0.85, h: 2.6, spitz: true, rahmen: FASSADE.lehm } });
      turm(b, -8, 0, { schiffHoch, w: 5.4, h: 11.6, uhr: 7.9, luke: { w: 0.8, h: 1.7, y: 9.2, n: 2, rahmen: FASSADE.lehm }, sims: [5.8], simsCol: DECKE.tuffplatte, tuer: { w: 1.5, h: 2.7, rahmen: FASSADE.lehm }, helm: spitze(10.5, SCHIEFER, { fuss: 0.3 }) });
    },
  },
  // Sachsen, Thüringen, Erzgebirge, Schlesien: heller Putz, welsche Haube mit Laterne
  haubenkirche: {
    dach: SCHIEFER, mass: [28.5, 11],
    baue(b) {
      const schiffHoch = schiff(b, 2, 0, { lang: 16, breit: 10.6, hoch: 7, rh: 5, n: 4, form: 'krueppel', fen: { y: 1.8, w: 1.25, h: 4, rahmen: SANDSTEIN } });
      chor(b, 10, 0, 4.2, 6.6, 3.4, { seg: 5, facet: true, fen: { y: 1.8, w: 1.1, h: 3.4, rahmen: SANDSTEIN } });
      turm(b, -8.4, 0, { schiffHoch, w: 5.4, h: 14.6, ecken: SANDSTEIN, uhr: 10.4, luke: { w: 1, h: 2.1, y: 11.9, rahmen: SANDSTEIN }, sims: [7, 14.4], simsCol: SANDSTEIN, tuer: { w: 1.7, h: 3, rahmen: SANDSTEIN }, helm: haube(9.6, SCHIEFER) });
    },
  },
  // Schwarzwald, Baden, Württemberg, Alb, Elsass, Mittelland: weiß, Turm mit Satteldach
  kaesbissen: {
    dach: DECKE.rot, mass: [27.5, 10],
    baue(b) {
      const schiffHoch = schiff(b, 2, 0, { lang: 16, breit: 9.6, hoch: 6.2, rh: 5.6, n: 4, fen: { y: 1.9, w: 1, h: 3, rahmen: SANDSTEIN } });
      chor(b, 10, 0, 3.6, 5.8, 3.6, { seg: 5, facet: true, fen: { y: 1.9, w: 0.85, h: 2.6, rahmen: SANDSTEIN } });
      turm(b, -8, 0, { schiffHoch, w: 5, h: 14.6, ecken: SANDSTEIN, uhr: 10.8, luke: { w: 0.75, h: 1.7, y: 12.1, n: 2, rahmen: SANDSTEIN }, tuer: { w: 1.5, h: 2.8, rahmen: SANDSTEIN }, schlitz: [5.4], helm: kaesbissen(4.6, DECKE.rot, { achse: 'x' }) });
    },
  },
  // Dänemark, Schonen, Angeln: weiß gekalkt, rote Ziegel, Treppengiebel an Turm und Schiff
  treppengiebel: {
    dach: DECKE.hellrot, mass: [27.5, 16],
    baue(b) {
      const wand = { col: WEISS };
      const schiffHoch = schiff(b, 2.4, 0, { lang: 14, breit: 8.2, hoch: 5.4, rh: 5, wand, n: 3, og: -0.4, sockelCol: DECKE.zinn, fen: { y: 1.9, w: 1, h: 2.4, rahmen: WEISS }, ab: 1 });
      b.at(9.42, 0, 0, PI / 2, () => schmuckgiebel(b, 4.1, 5.4, 5, 'stufen', { col: WEISS, t: 0.5, rand: DECKE.hellrot }));
      schiff(b, 11.4, 0, { lang: 4.4, breit: 6, hoch: 4.4, rh: 3.7, wand, n: 1, og: -0.4, sockelCol: DECKE.zinn, fen: { y: 1.7, w: 0.8, h: 1.9, rahmen: WEISS } });
      b.at(13.62, 0, 0, PI / 2, () => schmuckgiebel(b, 3, 4.4, 3.7, 'stufen', { col: WEISS, t: 0.45, rand: DECKE.hellrot }));
      turm(b, -7.4, 0, { schiffHoch, w: 5.6, h: 11.4, wand, luke: { w: 0.8, h: 1.7, y: 8.6, n: 2, rahmen: WEISS }, tuer: { w: 1.4, h: 2.6, rahmen: WEISS }, schlitz: [5], helm: kaesbissen(4.4, DECKE.hellrot, { achse: 'z', wand, stufen: true, rand: DECKE.hellrot }) });
      // Waffenhaus (Vorbau) an der Straßenseite
      teil(b, -0.5, 5.4, 0, () => hof(b, { w: 3.6, d: 3.4, h: [2.6], sockel: 0.2, wand: [wand], dach: { first: 'z', rh: 2.2, oe: 0.25, og: 0.15 }, v: [''] }));
      b.at(-0.5, 0, 7.12, 0, () => portal(b, 0, 1.3, 2.3, { rahmen: WEISS }));
    },
  },
  // Poebene, Venetien, Friaul: Fassade mit Giebel zur Straße, daneben der freistehende Campanile
  campanile: {
    dach: DECKE.terra, mass: [19.5, 20.5],
    baue(b) {
      teil(b, 3.4, -1, 0, () => {
        const m = hof(b, { w: 10.6, d: 18, h: [8], sockel: 0.5, wand: [{}], dach: { first: 'z', rh: 3, oe: 0.45, og: 0.03, t: 0.2 } });
        for (const s of [-1, 1]) b.at(s * 5.3, 0, 0, (s * PI) / 2, () => reihe(b, 16, 4, 4.4, 1.1, 2.2, { rahmen: FASSADE.creme }));
        b.at(0, 0, 9, 0, () => {
          // Schauseite: Lisenen, Gesims, Giebeldreieck
          for (const x of [-4.9, -2.2, 2.2, 4.9]) b.F.box(x, 0, 0.12, 0.7, 7.6, 0.24, FASSADE.creme, { skip: 'kb' });
          b.F.box(0, 7.6, 0.2, 11, 0.5, 0.4, FASSADE.creme);
          const [P, c] = eimer(b);
          P.extrude([[-5.4, 8.1], [5.4, 8.1], [0, 8.1 + m.rh + 0.55]], -0.3, 0.12, c, { caps: 'f' });
          portal(b, 0, 1.9, 3.5, { rahmen: FASSADE.creme });
          fenster(b, 0, 4.9, 1.6, 1.9, { rahmen: FASSADE.creme });
          kreuz(b, 0, 8.1 + m.rh + 0.5, -0.1, 1.2);
        });
      });
      turm(b, -7.4, -4.6, { w: 4.4, h: 21, wand: { art: 'backstein', col: PAL.brick }, luke: { w: 1, h: 2.5, y: 17.4, n: 2, offen: true, rahmen: FASSADE.creme }, uhr: 14.6, sims: [8, 16.6, 20.8], simsCol: FASSADE.creme, schlitz: [4, 10.6], helm: pyramide(4.2, DECKE.terra) });
    },
  },
  // Toskana, Umbrien, Provence, Karst: romanisch, Bruchstein, flaches Dach, Glockengiebel
  pieve: {
    dach: DECKE.moench, mass: [20.5, 8.5],
    baue(b) {
      const wand = { art: 'bruch', col: STEIN.gelbsand };
      schiff(b, -1, 0, { lang: 16, breit: 8.4, hoch: 6.6, rh: 2.5, wand, n: 4, sockel: 0.1, t: 0.2, fen: { y: 3.6, w: 0.55, h: 1.7, rahmen: FASSADE.sand } });
      chor(b, 7, 0, 3.1, 5.2, 1.5, { wand, seg: 12, fen: { y: 2.6, w: 0.5, h: 1.5, rahmen: FASSADE.sand } });
      b.at(-9, 0, 0, -PI / 2, () => {
        portal(b, 0, 1.7, 3, { rahmen: FASSADE.sand });
        if (!b.weit) b.G.disc(0, 6, 0.03, 0.75, GLAS, { seg: b.lod ? 8 : 16 });
      });
      glockengiebel(b, -8.6, 0, 8.6, 2, wand.col, { art: 'bruch', ry: -PI / 2 });
    },
  },
  // Provence, Languedoc, Katalonien: Bruchstein, Vierkantturm mit steinerner Pyramide
  provencekirche: {
    dach: DECKE.moench, mass: [26, 9],
    baue(b) {
      const wand = { art: 'quader', col: FASSADE.sandstein };
      const schiffHoch = schiff(b, 2, 0, { lang: 15, breit: 8.8, hoch: 7, rh: 2.6, wand, n: 3, sockel: 0.1, t: 0.2, fen: { y: 3.4, w: 0.8, h: 2.2, rahmen: FASSADE.sand } });
      chor(b, 9.5, 0, 3.3, 5.8, 1.6, { wand, seg: 12, fen: { y: 2.8, w: 0.6, h: 1.8, rahmen: FASSADE.sand } });
      turm(b, -7.4, 0, { schiffHoch, w: 4.8, h: 13.6, wand, luke: { w: 0.9, h: 2.3, y: 10.4, n: 2, offen: true, rahmen: FASSADE.sand }, sims: [7, 9.8, 13.4], simsCol: FASSADE.sand, tuer: { w: 1.6, h: 2.9, rahmen: FASSADE.sand }, helm: pyramide(4.6, 0xcbb58c, { oe: 0.05 }) });
    },
  },
  // Kastilien, Galicien: Quader, wuchtiger Turm mit offenem Glockengeschoss und flachem Zeltdach
  mesetakirche: {
    dach: DECKE.terra, mass: [24.5, 12.5],
    baue(b) {
      const wand = { art: 'quader', col: 0xd3b083 };
      const schiffHoch = schiff(b, 2.8, 0, { lang: 18, breit: 11, hoch: 8.6, rh: 2.8, wand, n: 3, sockel: 0.1, t: 0.2, fen: { y: 5, w: 0.8, h: 2, rahmen: STEIN.hellsand } });
      pfeiler(b, 2.8, 18, 11, 8.6, 3, 0xd3b083);
      turm(b, -9, 0, { schiffHoch, w: 6.4, h: 16.4, wand, luke: { w: 1.25, h: 2.9, y: 12.2, n: 2, offen: true, rahmen: STEIN.hellsand }, sims: [6, 11.4, 16.2], simsCol: STEIN.hellsand, tuer: { w: 2, h: 3.4, rahmen: STEIN.hellsand }, helm: pyramide(2.4, DECKE.terra) });
    },
  },
  // Portugal, Andalusien, Kanaren: weiß gekalkt mit farbigen Bändern, geschwungener Giebel, Glockentürmchen
  weisskirche: {
    dach: DECKE.moench, mass: [16, 19.5],
    baue(b) {
      const BAND = LACK.ocker;
      const m = hof(b, { w: 9.6, d: 18, h: [7], sockel: 0.7, sockelCol: BAND, wand: [{ col: WEISS }], dach: { first: 'z', rh: 2.4, oe: 0.35, og: -0.3, t: 0.2 } });
      for (const s of [-1, 1]) b.at(s * 4.8, 0, 0, (s * PI) / 2, () => reihe(b, 16, 3, 4.2, 0.9, 1.8, { rahmen: BAND }, s > 0 ? 1 : 0));
      b.at(0, 0, 9.08, 0, () => schmuckgiebel(b, 4.8, m.H, m.rh + 0.6, 'barock', { col: WEISS, t: 0.5, rand: BAND }));
      b.at(0, 0, 9, 0, () => {
        for (const x of [-4.52, 4.52]) b.F.box(x, 0.7, 0.1, 0.55, 7, 0.2, BAND, { skip: 'b' });
        portal(b, 0, 1.8, 3.2, { rahmen: BAND, col: HOLZ.gruen });
        fenster(b, 0, 4.7, 1.2, 1.7, { rahmen: BAND });
      });
      turm(b, 6.2, 6.6, { w: 3.4, h: 11, wand: { col: WEISS }, luke: { w: 0.95, h: 2.1, y: 8.4, offen: true, rahmen: BAND }, sims: [7.8, 10.8], simsCol: BAND, helm: pyramide(3.2, FASSADE.creme, { oe: 0.05 }) });
    },
  },
  // Süditalien, Malta: Kalkstein, zwei Türme mit Hauben, große Kuppel über der Vierung
  kuppelkirche: {
    dach: DECKE.kalkplatte, mass: [17.5, 24.5],
    baue(b) {
      const wand = [{ art: 'quader', col: MALTA }];
      const hell = FASSADE.sand;
      hof(b, { w: 11, d: 23, h: [9], sockel: 0.4, wand, dach: { form: 'flach', brust: 0.8, belag: FASSADE.travertin } });
      hof(b, { w: 17, d: 7, h: [8.4], sockel: 0.4, wand, dach: { form: 'flach', brust: 0.7, belag: FASSADE.travertin } });
      const n = b.weit ? 8 : b.lod ? 12 : 20;
      b.F.lathe(0, 9.2, 0, [[3.9, 0], [3.9, 3]], MALTA, { seg: 8, a0: PI / 8, a1: PI / 8 + 2 * PI, facet: true, top: false });
      if (!b.weit) for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * PI) / 4, () => b.at(0, 0, 3.62, 0, () => fenster(b, 0, 10.3, 0.8, 1.55, { rahmen: hell }))); // (über der Brüstung)
      b.F.lathe(0, 12.2, 0, [[4.2, 0], [4.1, 0.3], [3.7, 1.7], [2.7, 3.1], [1.4, 3.9], [0.6, 4.1]], LACK.lachs, { seg: n, g: [0.84, 1.06] });
      b.F.lathe(0, 16.2, 0, [[0.6, 0], [0.6, 1.3], [0.75, 1.4], [0.35, 2], [0.05, 2.3]], hell, { seg: 8 });
      kreuz(b, 0, 18.4, 0, 1.2);
      b.at(0, 0, 11.5, 0, () => {
        for (const x of [-2.4, 2.4]) b.F.box(x, 0, 0.12, 0.7, 9.2, 0.24, hell, { skip: 'kb' });
        b.F.box(0, 9.2, 0.2, 7.4, 0.5, 0.4, hell);
        b.F.extrude([[-3.4, 9.7], [3.4, 9.7], [0, 11.6]], -0.3, 0.1, MALTA, { caps: 'f' });
        portal(b, 0, 2, 3.9, { rahmen: hell });
        fenster(b, 0, 5.6, 1.5, 2.2, { rahmen: hell });
      });
      for (const s of [-1, 1]) turm(b, s * 6.6, 9.6, { w: 4, h: 13, wand: wand[0], luke: { w: 1.1, h: 2.4, y: 9.9, offen: true, rahmen: hell }, uhr: s > 0 ? 7.6 : undefined, sims: [6, 9.2, 12.8], simsCol: hell, helm: kuppelhaube(MALTA) });
    },
  },
  // Picardie, Champagne, Loire, Belgien: Stein, Schiefer, nadelspitzer Helm auf dem Turm
  nadelturm: {
    dach: SCHIEFER, mass: [28, 10.5],
    baue(b) {
      const wand = { art: 'quader', col: FASSADE.duene };
      const schiffHoch = schiff(b, 2.4, 0, { lang: 16, breit: 9, hoch: 6, rh: 5.6, wand, n: 4, sockel: 0.2, fen: { y: 1.9, w: 1, h: 3, spitz: true, rahmen: FASSADE.creme } });
      pfeiler(b, 2.4, 16, 9, 6, 4, STEIN.hellsand);
      chor(b, 10.4, 0, 3.5, 5.8, 4, { wand, seg: 5, facet: true, fen: { y: 1.9, w: 0.9, h: 2.7, spitz: true, rahmen: FASSADE.creme } });
      turm(b, -8, 0, { schiffHoch, w: 4.8, h: 12, wand, luke: { w: 0.8, h: 2.3, y: 8.9, n: 2, spitz: true, rahmen: FASSADE.creme }, sims: [6, 8.4, 11.8], simsCol: FASSADE.creme, tuer: { w: 1.6, h: 3, spitz: true, rahmen: FASSADE.creme }, helm: spitze(13.5, SCHIEFER, { fuss: 0.1 }) });
    },
  },
  // England: Feuerstein und Kalkstein, Westturm mit Zinnen, flaches Dach, niedriger Chor
  zinnenturm: {
    dach: DECKE.schieferhell, mass: [28, 16.5],
    baue(b) {
      const wand = { art: 'bruch', col: STEIN.feldstein };
      const fen = { w: 1.5, spitz: true, rahmen: FASSADE.travertin };
      const schiffHoch = schiff(b, 0.4, 0, { lang: 13.4, breit: 9.8, hoch: 5.2, rh: 3.6, wand, n: 3, sockel: 0.1, ab: 1, fen: { y: 1.6, h: 2.7, ...fen } });
      pfeiler(b, 0.4, 13.4, 9.8, 5.2, 3, STEIN.feldstein);
      schiff(b, 10.2, 0, { lang: 7, breit: 6.4, hoch: 4.2, rh: 3.2, wand, n: 2, sockel: 0.1, fen: { y: 1.3, h: 2.1, ...fen, w: 1 } });
      b.at(13.72, 0, 0, PI / 2, () => fenster(b, 0, 1.6, 2.2, 3.4, { spitz: true, rahmen: FASSADE.travertin }));
      turm(b, -9, 0, { schiffHoch, w: 5.8, h: 13, wand, ecken: FASSADE.travertin, uhr: 8.6, luke: { w: 0.95, h: 2, y: 10, n: 2, spitz: true, rahmen: FASSADE.travertin }, sims: [5.6, 9.5], simsCol: FASSADE.travertin, tuer: { w: 1.6, h: 2.8, spitz: true, rahmen: FASSADE.travertin }, helm: zinnen(FASSADE.muschel) });
      // Vorhalle zur Straße
      teil(b, -3.4, 6, 0, () => hof(b, { w: 3.4, d: 3, h: [2.4], sockel: 0.1, wand: [wand], dach: { first: 'z', rh: 2, oe: 0.2, og: 0.1 } }));
      b.at(-3.4, 0, 7.52, 0, () => portal(b, 0, 1.4, 2.2, { spitz: true, rahmen: FASSADE.travertin }));
    },
  },
  // Irland, Schottland: grauer Bruchstein, Glockengiebel, steiles Schieferdach
  bruchsteinkirche: {
    dach: SCHIEFER, mass: [22, 8],
    baue(b) {
      const wand = { art: 'bruch', col: GRAU };
      const fen = { w: 0.7, spitz: true, rahmen: FASSADE.zink };
      schiff(b, -1.4, 0, { lang: 15, breit: 7.8, hoch: 4.4, rh: 4.8, wand, n: 4, sockel: 0.1, og: 0.05, fen: { y: 1.4, h: 2.4, ...fen } });
      schiff(b, 8.4, 0, { lang: 4.8, breit: 5.6, hoch: 3.8, rh: 3.6, wand, n: 1, sockel: 0.1, og: 0.05, fen: { y: 1.3, h: 1.9, ...fen } });
      b.at(-8.92, 0, 0, -PI / 2, () => { portal(b, 0, 1.4, 2.6, { spitz: true, rahmen: FASSADE.zink, col: HOLZ.falun }); fenster(b, 0, 4, 1.1, 2.2, { spitz: true, rahmen: FASSADE.zink }); });
      glockengiebel(b, -8.66, 0, 8.8, 1, GRAU, { art: 'bruch', ry: -PI / 2 }); // (6 cm vor der Stirn des Dachs)
    },
  },
  // Schweden: weiß verputzt, dunkles Dach, Turm mit geschweifter Haube und kleiner Laterne
  schwedenkirche: {
    dach: DECKE.pech, mass: [30.5, 10],
    baue(b) {
      const wand = { col: WEISS };
      const schiffHoch = schiff(b, 2.2, 0, { lang: 18, breit: 9.8, hoch: 6.2, rh: 5.4, wand, n: 4, fen: { y: 1.8, w: 1.4, h: 3.2, rahmen: WEISS } });
      chor(b, 11.2, 0, 3.8, 6, 3.4, { wand, seg: 12, fen: { y: 1.8, w: 1.1, h: 2.8, rahmen: WEISS } });
      turm(b, -9.4, 0, { schiffHoch, w: 5.6, h: 13.6, wand, uhr: 9.6, luke: { w: 1.1, h: 2, y: 11, rahmen: WEISS }, sims: [13.4], simsCol: WEISS, tuer: { w: 1.6, h: 2.9, rahmen: WEISS }, helm: haube(7.4, DECKE.pech, { laterne: WEISS }) });
    },
  },
  // Norwegen: weißes Holz, schwarzes Dach, der Turm sitzt auf dem First
  norwegenkirche: {
    dach: DECKE.anthrazit, mass: [23.5, 9],
    baue(b) {
      const wand = { art: 'holz', col: WEISS };
      schiff(b, -1.4, 0, { lang: 15, breit: 8.4, hoch: 5.4, rh: 5.6, wand, n: 4, sockel: 0.6, sockelCol: STEIN.grauwacke, fen: { y: 1.6, w: 1.1, h: 2.8, rahmen: FASSADE.kiesel } });
      schiff(b, 8.4, 0, { lang: 5, breit: 6, hoch: 4.6, rh: 4, wand, n: 1, sockel: 0.6, sockelCol: STEIN.grauwacke, fen: { y: 1.5, w: 1, h: 2.2, rahmen: FASSADE.kiesel } });
      for (const s of [0, PI]) b.at(-1.4, 0, 0, s, () => b.at(0, 0, 4.21, 0, () => bretter(b, 15, 0.6, 5.4, WEISS, { senkrecht: true, weit: 0.42 })));
      turmreiter(b, -5.8, 7.6, 0, 3.6, 6.4, WEISS, spitze(9, DECKE.anthrazit), { luke: true });
      teil(b, -9.8, 0, 0, () => hof(b, { w: 2.2, d: 3.4, h: [2.8], sockel: 0.6, sockelCol: STEIN.grauwacke, wand: [wand], dach: { first: 'x', rh: 2, oe: 0.3, og: 0.2 } }));
      b.at(-10.92, 0, 0, -PI / 2, () => portal(b, 0, 1.4, 2.6, { rahmen: FASSADE.kiesel }));
    },
  },
  // Finnland, Lappland: rotes Holz, Kreuzdach, der Glockenturm steht für sich
  finnenkirche: {
    dach: DECKE.holzschindel, mass: [23.5, 14],
    baue(b) {
      const ROTHOLZ = HOLZ.falun;
      const wand = [{ art: 'holz', col: ROTHOLZ, brett: 'auf' }];
      const dach = { rh: 4.4, oe: 0.5, og: 0.35 };
      teil(b, 4, 0, 0, () => {
        hof(b, { w: 15, d: 7.4, h: [4.8], sockel: 0.5, sockelCol: STEIN.grauwacke, wand, dach: { ...dach, first: 'x' }, ecken: HOLZ.weiss });
        hof(b, { w: 7.4, d: 13.4, h: [4.8], sockel: 0.5, sockelCol: STEIN.grauwacke, wand, dach: { ...dach, first: 'z' }, ecken: HOLZ.weiss });
        for (const s of [0, PI]) b.at(0, 0, 0, s, () => { b.at(0, 0, 6.72, 0, () => fenster(b, 0, 1.6, 1.4, 2.6, { rahmen: HOLZ.weiss })); for (const x of [-5.6, 5.6]) b.at(x, 0, 3.72, 0, () => fenster(b, 0, 1.6, 1.2, 2.4, { rahmen: HOLZ.weiss })); });
        turmreiter(b, 0, 8.4, 0, 2.2, 1.8, HOLZ.weiss, pyramide(3, DECKE.holzschindel));
      });
      turm(b, -8.6, 1, { w: 5, h: 5.4, wand: { art: 'holz', col: ROTHOLZ }, tuer: { w: 1.4, h: 2.4, rahmen: HOLZ.weiss } });
      b.at(-8.6, 0, 1, 0, () => {
        gedeckt(b, DECKE.holzschindel, () => b.F.frust(0, 5.4, 0, 5.8, 5.8, 3.4, 3.4, 1.6, DECKE.holzschindel, { skip: 't' }));
        turmreiter(b, 0, 7, 0, 3.4, 2.8, ROTHOLZ, zwiebel(3.6, DECKE.holzschindel, { trommel: HOLZ.weiss, oben: false }), { luke: true });
      });
    },
  },
  // Litauen, Lettland, Podlachien: Holz, bunt gestrichen, zwei kleine Türme mit Hauben
  holzkirche: {
    dach: DECKE.schieferhell, mass: [26.5, 9.5],
    baue(b) {
      const wand = { art: 'holz' };
      const schiffHoch = schiff(b, 1.4, 0, { lang: 17, breit: 9, hoch: 5.2, rh: 5, wand, n: 4, sockel: 0.5, sockelCol: STEIN.feldstein, fen: { y: 1.5, w: 1.1, h: 2.7, rahmen: HOLZ.weiss } });
      for (const s of [0, PI]) b.at(1.4, 0, 0, s, () => b.at(0, 0, 4.51, 0, () => bretter(b, 17, 0.5, 5.2, undefined, { senkrecht: true, weit: 0.42 })));
      chor(b, 9.9, 0, 3.3, 5, 3.2, { wand, seg: 5, facet: true });
      for (const z of [-2.8, 2.8]) turm(b, -8.6, z, { schiffHoch, w: 3.6, h: 9, wand, luke: { w: 0.9, h: 1.6, y: 6.6, rahmen: HOLZ.weiss }, sims: [5.2, 8.8], simsCol: HOLZ.weiss, helm: zwiebel(3.6, DECKE.schieferhell, { trommel: HOLZ.weiss, oben: false }) });
      // die Vorhalle füllt die Lücke zwischen den Türmen, das Gesims läuft durch (das Portal stand dort frei vor der Wand des Schiffs)
      const [P, c] = eimer(b);
      b.at(-8.8, 0, 0, -PI / 2, () => {
        gemauert(b, 'holz', c, () => P.rect(0, 0, 0, 2.04, 5.3, c, { g: [0.86, 1] }));
        b.F.box(0, 5.2, -0.8, 2.04, 0.26, 1.94, HOLZ.weiss, { skip: 'rlkb' });
        portal(b, 0, 1.6, 2.8, { rahmen: HOLZ.weiss });
      });
      turmreiter(b, 4, 9.4, 0, 1.4, 1.4, HOLZ.weiss, pyramide(2.4, DECKE.schieferhell));
    },
  },
  // Neuengland: weiße Bretter, Säulenvorhalle, Turm in Stufen mit schlanker Spitze
  meetinghouse: {
    dach: FASSADE.schiefer, mass: [12.5, 24],
    baue(b) {
      const m = hof(b, { w: 12, d: 19, h: [7], sockel: 0.6, sockelCol: STEIN.grauwacke, wand: [{ art: 'holz', col: WEISS, brett: 'quer' }], dach: { first: 'z', rh: 3.4, oe: 0.4, og: 0.3 }, ecken: HOLZ.weiss });
      for (const s of [-1, 1]) b.at(s * 6, 0, 0, (s * PI) / 2, () => reihe(b, 17, 4, 1.8, 1.3, 4, { rahmen: HOLZ.weiss }));
      b.at(0, 0, 9.5, 0, () => {
        b.F.box(0, 0, 1.225, 9.6, 0.6, 2.35, PAL.stone, { skip: 'kb' }); // (vor dem Sockel des Hauses)
        b.F.box(0, 6.2, 1.2, 9.8, 0.7, 2.4, HOLZ.weiss, { skip: 'k' });
        b.F.extrude([[-5.1, 6.9], [5.1, 6.9], [0, 9]], 0, 2.5, HOLZ.weiss, { caps: 'f', g: [0.96, 1.02] });
        for (const x of [-4.2, -1.4, 1.4, 4.2]) {
          if (b.lod) b.F.box(x, 0.6, 2, 0.55, 5.6, 0.55, HOLZ.weiss, { skip: 'tb' });
          else b.F.cyl(x, 0.6, 2, 0.34, 0.28, 5.6, HOLZ.weiss, { seg: 12, top: false });
        }
        b.at(0, 0.49, 0.02, 0, () => portal(b, 0, 1.7, 3.3, { rahmen: HOLZ.weiss, col: LACK.weinrot, stufe: false }));
        for (const x of [-3, 3]) fenster(b, x, 2, 1, 3, { rahmen: HOLZ.weiss });
      });
      turmreiter(b, 0, m.H + 1.4, 6.2, 4.4, 5.4, WEISS, (q, w, y) => {
        q.F.lathe(0, y, 0, [[1.55, 0], [1.55, 3]], WEISS, { seg: 8, a0: PI / 8, a1: PI / 8 + 2 * PI, facet: true, top: false });
        if (!q.weit) for (let i = 0; i < 4; i++) q.at(0, 0, 0, (i * PI) / 2, () => q.at(0, 0, 1.44, 0, () => schall(q, 0, y + 0.5, 0.75, 1.9, { rahmen: HOLZ.weiss })));
        spitze(9.6, FASSADE.schiefer, { fuss: 0.05 })(q, 3.1, y + 3);
      }, { uhr: true });
    },
  },
  // Mittlerer Westen, Texas, Südstaaten: kleine Holzkirche, Türmchen über der Tür
  landkirche: {
    dach: FASSADE.schiefer, mass: [9, 20],
    baue(b) {
      const m = hof(b, { w: 8.4, d: 15, h: [4.4], sockel: 0.5, sockelCol: STEIN.grauwacke, wand: [{ art: 'holz', brett: 'quer' }], dach: { first: 'z', rh: 4.2, oe: 0.4, og: 0.3 }, ecken: HOLZ.weiss });
      for (const s of [-1, 1]) b.at(s * 4.2, 0, 0, (s * PI) / 2, () => reihe(b, 13, 4, 1.5, 1, 2.5, { spitz: true, rahmen: HOLZ.weiss }));
      turm(b, 0, 7.6, { schiffHoch: m.H + m.rh, schiffSeite: 'k', w: 3.2, h: 10.4, wand: { art: 'holz' }, luke: { w: 0.95, h: 1.7, y: 8.2, rahmen: HOLZ.weiss }, sims: [7.7, 10.2], simsCol: HOLZ.weiss, tuer: { w: 1.5, h: 2.7, col: LACK.weinrot, rahmen: HOLZ.weiss }, helm: pyramide(5.6, FASSADE.schiefer, { oe: 0.25 }) });
      for (const x of [-2.9, 2.9]) b.at(x, 0, 7.5, 0, () => fenster(b, 0, 1.5, 0.8, 2.2, { spitz: true, rahmen: HOLZ.weiss }));
    },
  },
  // Kalifornien, Südwesten, Mexiko: Missionskirche mit geschwungenem Giebel und Glockenturm
  mission: {
    dach: DECKE.orange, mass: [19, 23.5],
    baue(b) {
      const m = hof(b, { w: 10.6, d: 22, h: [7.6], sockel: 0.5, sockelCol: FASSADE.lehm, wand: [{}], dach: { first: 'z', rh: 2.6, oe: 0.45, og: -0.3, t: 0.22 } });
      for (const s of [-1, 1]) b.at(s * 5.3, 0, 0, (s * PI) / 2, () => reihe(b, 19, 4, 4.4, 1, 1.7, { rahmen: STEIN.gelbsand }, s > 0 ? 1 : 0));
      b.at(0, 0, 11.1, 0, () => schmuckgiebel(b, 5.3, m.H, m.rh + 0.8, 'mission', { t: 0.7, rand: STEIN.gelbsand }));
      b.at(0, 0, 11, 0, () => {
        for (const x of [-3.4, 3.4]) b.F.box(x, 0, 0.17, 0.8, 7.2, 0.34, 0xe8d6ae, { skip: 'kb' });
        portal(b, 0, 2.1, 3.7, { rahmen: STEIN.gelbsand });
        fenster(b, 0, 5.3, 1.3, 1.6, { rahmen: STEIN.gelbsand });
        if (!b.weit) kreuz(b, 0, m.H + 4.2, -0.2, 1.5, HOLZ.dunkel);
      });
      turm(b, 7.2, 8.6, { w: 4.4, h: 11.4, luke: { w: 1.3, h: 2.4, y: 8.4, offen: true, rahmen: STEIN.gelbsand }, sims: [7.6, 11.2], simsCol: STEIN.gelbsand, helm: kuppelhaube() });
      // Bogengang an der Seite
      if (!b.weit) b.at(5.3, 0, -2.4, PI / 2, () => veranda(b, -7, 7, 0.1, { tief: 3, h: 3, col: FASSADE.creme, dach: DECKE.orange, felder: 5, boden: false }));
    },
  },
  // Armenien: Kreuzkuppelkirche aus Tuff, hohe Trommel mit Kegeldach
  kreuzkuppel: {
    dach: DECKE.tuffplatte, mass: [16.5, 12.5],
    baue(b) {
      const wand = [{ art: 'quader', col: TUFF }];
      const dach = { rh: 2.6, oe: 0.2, og: 0.12, t: 0.18 };
      hof(b, { w: 15, d: 7, h: [7.4], sockel: 0.4, wand, dach: { ...dach, first: 'x' } });
      hof(b, { w: 7, d: 12.4, h: [7.4], sockel: 0.4, wand, dach: { ...dach, first: 'z' } });
      hof(b, { w: 12, d: 10.4, h: [4.6], sockel: 0.4, wand, dach: { first: 'x', form: 'walm', rh: 2.2, oe: 0.2, t: 0.18 } });
      // (die vier Fenster der Trommel mitten auf einer ihrer zwölf Wände)
      const n = b.weit ? 8 : 12;
      const ecke = { seg: n, a0: PI / n, facet: true };
      gemauert(b, 'quader', TUFF, () => b.F.lathe(0, 8.6, 0, [[2.9, 0], [2.9, 5.4]], TUFF, { ...ecke, top: false, g: [0.9, 1.03] }));
      if (!b.weit) for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * PI) / 2, () => b.at(0, 0, 2.9 * Math.cos(PI / n), 0, () => fenster(b, 0, 10.6, 0.5, 2.2, { rahmen: STEIN.tufflicht })));
      b.F.lathe(0, 14, 0, [[3.2, 0], [0.06, 5.2]], DECKE.tuffplatte, { ...ecke, g: [0.82, 1.06] });
      kreuz(b, 0, 19, 0);
      for (const s of [0, PI]) b.at(0, 0, 0, s, () => b.at(0, 0, 6.21, 0, () => fenster(b, 0, 4, 0.6, 2.4, { rahmen: STEIN.tufflicht })));
      b.at(-7.52, 0, 0, -PI / 2, () => { portal(b, 0, 1.7, 3.1, { rahmen: STEIN.tufflicht }); fenster(b, 0, 4.8, 0.6, 1.8, { rahmen: STEIN.tufflicht }); });
    },
  },
  // Kap: weiß gekalkt, geschwungene Giebel, Reetdach, Turm mit spitzem Helm
  kapkirche: {
    dach: DECKE.anthrazit, mass: [21, 9.5],
    baue(b) {
      const wand = { col: WEISS };
      const schiffHoch = schiff(b, 2.4, 0, { lang: 16, breit: 9, hoch: 5.8, rh: 4.8, wand, n: 4, og: -0.3, fen: { y: 1.7, w: 1.1, h: 3, spitz: true, rahmen: FASSADE.sand } });
      b.at(10.42, 0, 0, PI / 2, () => schmuckgiebel(b, 4.5, 5.8, 4.8, 'kap', { col: WEISS, t: 0.5, rand: FASSADE.sand }));
      turm(b, -7.8, 0, { schiffHoch, w: 4.8, h: 13.4, wand, uhr: 9.4, luke: { w: 1, h: 2, y: 10.8, spitz: true, rahmen: FASSADE.sand }, sims: [5.8, 13.2], simsCol: FASSADE.sand, tuer: { w: 1.7, h: 3, spitz: true, rahmen: FASSADE.sand, col: HOLZ.gruen }, helm: spitze(9.4, DECKE.anthrazit) });
    },
  },
  // Jordanien: Moschee aus hellem Stein, Kuppel und Minarett mit Umgang
  moschee: {
    dach: DECKE.kalkplatte, mass: [17, 15.5],
    baue(b) {
      const JURA = FASSADE.duene;
      const wand = [{ art: 'quader', col: JURA }];
      teil(b, 1.6, 0, 0, () => {
        hof(b, { w: 13, d: 13, h: [6.2], sockel: 0.4, wand, dach: { form: 'flach', brust: 0.8, belag: FASSADE.travertin } });
        // (links nur zwei: Vor der dritten Achse steht das Minarett)
        for (const [s, achsen] of [[0, [-4.2, 4.2]], [PI / 2, [-4, 0, 4]], [PI, [-4, 0, 4]], [-PI / 2, [-4, 0]]]) b.at(0, 0, 0, s, () => b.at(0, 0, 6.51, 0, () => { for (const x of achsen) fenster(b, x, 1.8, 1.1, 2.9, { rahmen: FASSADE.creme }); }));
        b.at(0, 0, 6.5, 0, () => { b.F.box(0, 0, 0.3, 4.2, 6.6, 0.6, JURA, { skip: 'kb' }); b.at(0, 0, 0.6, 0, () => portal(b, 0, 2, 4, { rahmen: FASSADE.creme, col: LACK.salbei })); });
        const n = b.weit ? 9 : b.lod ? 12 : 20;
        b.F.lathe(0, 6.9, 0, [[3.7, 0], [3.7, 1.6]], JURA, { seg: 8, a0: PI / 8, a1: PI / 8 + 2 * PI, facet: true, top: false });
        b.F.lathe(0, 8.5, 0, [[3.8, 0], [3.9, 0.9], [3.4, 2.4], [2.1, 3.7], [0.9, 4.3], [0, 4.6]], DECKE.kupfer, { seg: n, g: [0.84, 1.06] });
        halbmond(b, 13.1);
      });
      // Minarett
      b.at(-7, 0, 4.4, 0, () => {
        gemauert(b, 'quader', JURA, () => b.F.box(0, 0, 0, 2.6, 8, 2.6, JURA, { skip: 'b', g: [0.88, 1.02] }));
        const n = b.weit ? 6 : 8;
        b.F.lathe(0, 8, 0, [[1.15, 0], [1.1, 7.6]], JURA, { seg: n, facet: true, top: false });
        b.F.lathe(0, 15.2, 0, [[1.1, 0], [1.9, 0.7], [1.95, 1.5]], FASSADE.creme, { seg: n, facet: true });
        b.F.lathe(0, 16.7, 0, [[0.85, 0], [0.85, 2.6]], JURA, { seg: n, facet: true, top: false });
        b.F.lathe(0, 19.3, 0, [[1.15, 0], [0.7, 1], [0.05, 2.8]], DECKE.kupfer, { seg: n, g: [0.86, 1.05] });
        halbmond(b, 22);
      });
    },
  },
  // Japan: Schrein im Dorf, geschwungenes Dach, davor das rote Torii
  schrein: {
    dach: 0x6f8f80, mass: [10.5, 16.5],
    baue(b) {
      const HOLZROT = FASSADE.dunkelrot;
      const ZINNOBER = FASSADE.signal;
      teil(b, 0, -3.4, 0, () => {
        b.F.box(0, 0, 0, 10.4, 0.9, 8.6, STEIN.grauwacke, { skip: 'b', g: [0.86, 1] });
        b.F.box(0, 0.9, -0.4, 8, 3.6, 6, HOLZROT, { skip: 'b', g: [0.86, 1.02] });
        for (const s of [0, PI / 2, -PI / 2]) b.at(0, 0, -0.4, s, () => b.at(0, 0, s ? 4.02 : 3.02, 0, () => { for (const x of [-1.9, 0, 1.9]) { b.G.rect(x, 1.2, 0.02, 1.5, 2.5, FASSADE.creme); if (!b.lod) for (const q of [-0.38, 0, 0.38]) b.G.rect(x + q, 1.2, 0.03, 0.07, 2.5, HOLZ.dunkel); } }));
        for (const x of [-3.9, -1.3, 1.3, 3.9]) if (!b.weit) b.F.box(x, 0.9, 3.7, 0.28, 3.5, 0.28, HOLZROT, { skip: 'tb' });
        // geschwungenes Dach: drei Neigungen
        const prof = [[-6.2, 4.3], [-3.6, 5.3], [-1.6, 6.9], [0, 8.6], [1.6, 6.9], [3.6, 5.3], [6.2, 4.3]];
        b.at(0, 0, 0, PI / 2, () => b.R.extrude([...prof, [6.2, 4], [3.6, 5], [0, 8.1], [-3.6, 5], [-6.2, 4]], -6, 6, HELL, { crease: 2, g: [0.86, 1.05] }));
        b.at(0, 0, 0, PI / 2, () => b.F.extrude([[-3.4, 4.5], [3.4, 4.5], [3.4, 5.3], [1.5, 6.9], [0, 8.3], [-1.5, 6.9], [-3.4, 5.3]], -4, 4, FASSADE.creme, { sides: false })); // (bis in das Dach hinein)
        // … ebenso die Wand unter beiden Traufen: Man sah dort von innen auf den Giebel gegenüber, also hindurch
        b.F.quad([-4, 4.5, 2.6], [4, 4.5, 2.6], [4, 5.95, 2.6], [-4, 5.95, 2.6], FASSADE.creme);
        b.F.quad([4, 4.5, -3.4], [-4, 4.5, -3.4], [-4, 5.3, -3.4], [4, 5.3, -3.4], FASSADE.creme);
        b.F.box(0, 8.45, 0, 12.4, 0.5, 0.7, FASSADE.nussbaum);
        if (!b.weit) for (const s of [-1, 1]) for (const q of [-1, 1]) b.F.rod([s * 5.6, 8.6, -q * 0.3], [s * 5.6, 10.3, q * 1.1], 0.11, FASSADE.nussbaum, { seg: 5, caps: true });
      });
      // Torii
      b.at(0, 0, 7.8, 0, () => {
        for (const s of [-1, 1]) {
          if (b.lod) b.F.box(s * 2.4, 0, 0, 0.5, 5.2, 0.5, ZINNOBER, { skip: 'tb' });
          else b.F.cyl(s * 2.4, 0, 0, 0.3, 0.26, 5.2, ZINNOBER, { seg: 10, top: false });
        }
        b.F.box(0, 5.2, 0, 7.4, 0.42, 0.6, ZINNOBER);
        b.F.box(0, 5.62, 0, 7.8, 0.2, 0.76, 0x3b3230);
        b.F.box(0, 4, 0, 5.9, 0.34, 0.4, ZINNOBER);
      });
    },
  },
};

/** Strebepfeiler zu beiden Seiten eines Schiffs (Mitte x, Länge lang, Breite breit, Traufe hoch, n Joche). */
function pfeiler(b, x, lang, breit, hoch, n, col) {
  if (b.weit) return;
  const len = lang - 0.8;
  for (const s of [0, PI]) {
    b.at(x, 0, 0, s, () => {
      for (let i = 0; i <= n; i++) {
        b.at(-len / 2 + (len / n) * i, 0, breit / 2, PI / 2, () => b.F.extrude([[-0.75, 0], [0, 0], [0, hoch * 0.84], [-0.35, hoch * 0.74], [-0.35, hoch * 0.56], [-0.75, hoch * 0.44]], -0.3, 0.3, col, { caps: 'fb', crease: 2, g: [0.88, 1.02] }));
      }
    });
  }
}
/** Dachreiter: ein Türmchen w × w von y bis y + h auf dem Dach. */
function turmreiter(b, x, y, z, w, h, col, helm, { luke = false, uhr = false } = {}) {
  b.at(x, 0, z, 0, () => {
    b.F.box(0, y, 0, w, h, w, col, { skip: 'tb', g: [0.92, 1.03] });
    b.F.box(0, y + h - 0.12, 0, w + 0.3, 0.2, w + 0.3, col, { skip: '' });
    if (!b.weit) for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * PI) / 2, () => b.at(0, 0, w / 2, 0, () => {
      if (luke) schall(b, 0, y + h - Math.min(2.4, h * 0.6) - 0.3, w * 0.28, Math.min(2.2, h * 0.55), { rahmen: HOLZ.weiss });
      if (uhr && (i === 0 || !b.lod)) clock(b, 0, y + h * 0.62, w * 0.24);
    }));
    helm(b, w, y + h, w);
  });
}
/** Glockengiebel (Mauer mit offenen Bögen, darin die Glocken) auf dem Westgiebel; ry: wohin er schaut. */
function glockengiebel(b, x, z, y, n, col, { art = 'putz', ry = 0 } = {}) {
  b.at(x, 0, z, ry, () => {
    const w = n * 1.5 + 0.7;
    const loecher = b.weit ? [] : Array.from({ length: n }, (_, i) => arch((i - (n - 1) / 2) * 1.5, 0.9, y + 0.6, 1.8, b.lod ? 4 : 8));
    gemauert(b, art, col, () => b.F.extrude([[-w / 2, y - 1.6], [w / 2, y - 1.6], [w / 2, y + 2.7], [0, y + 3.7], [-w / 2, y + 2.7]], -0.35, 0.35, col, { holes: loecher, caps: 'fb', crease: 2 }));
    if (!b.weit) for (let i = 0; i < n; i++) {
      // die Glocke hängt an ihrem Joch
      const q = (i - (n - 1) / 2) * 1.5;
      b.F.lathe(q, y + 1.05, 0, [[0.34, 0], [0.24, 0.3], [0.17, 0.62], [0, 0.72]], mix(CITY.gold, CITY.ink, 0.5), { seg: 8 });
      b.F.box(q, y + 1.74, 0, 0.94, 0.14, 0.14, HOLZ.dunkel, { skip: 'rl' });
    }
    kreuz(b, 0, y + 3.6, 0, 1.1, mix(CITY.gold, CITY.ink, 0.4));
  });
}
/** Kleine Kuppel mit Laterne auf einem Glockenturm (Malta, Missionen). */
function kuppelhaube(col) {
  return (b, w, y) => {
    const [P, c] = eimer(b, col);
    const n = b.weit ? 8 : b.lod ? 10 : 16;
    P.lathe(0, y, 0, [[w * 0.4, 0], [w * 0.4, 1.1]], c, { seg: 8, a0: PI / 8, a1: PI / 8 + 2 * PI, facet: true, top: false });
    b.F.lathe(0, y + 1.1, 0, [[w * 0.46, 0], [w * 0.44, 0.4], [w * 0.33, 1.2], [w * 0.16, 1.8], [w * 0.08, 1.95]], LACK.lachs, { seg: n, g: [0.84, 1.06] });
    P.lathe(0, y + 3, 0, [[w * 0.09, 0], [w * 0.09, 0.7], [0.03, 1.2]], c, { seg: 6 });
    kreuz(b, 0, y + 4.1, 0, 1);
  };
}
/** Halbmond auf Kuppel und Minarett: Er steht auf seiner Stange, die Spitzen nach oben. */
function halbmond(b, y) {
  if (b.weit) return;
  b.F.box(0, y, 0, 0.12, 0.8, 0.12, CITY.gold, { skip: 'b' });
  const n = b.lod ? 6 : 10;
  const P = [];
  // außen ein Kreis, innen ein kleinerer, der höher liegt: Oben treffen sie sich in den beiden Spitzen
  const ecke = (i, r, oben) => { const a = PI * 0.66 + (PI * 1.68 * i) / n; return [Math.cos(a) * r, y + 1.32 + oben + Math.sin(a) * r]; };
  for (let i = 0; i <= n; i++) P.push(ecke(i, 0.55, 0));
  for (let i = n - 1; i > 0; i--) P.push(ecke(i, 0.41, 0.1));
  b.F.extrude(P, -0.06, 0.06, CITY.gold, { caps: 'fb', crease: 2 });
}
