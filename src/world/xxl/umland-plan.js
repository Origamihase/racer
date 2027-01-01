// Das Umland von Warstein, wie man es aus dem Korb des Ballons sieht (#631): Nebenstraßen mit Häusern, Gärten und Kirche, dahinter Felder,
// Hecken und Wege, rundum bewaldete Hügel. Von der Straße aus genügt die Häuserzeile, von oben war sie eine Kulisse: dahinter lag nur Wiese.
//
// Warstein liegt im Naturpark Arnsberger Wald an der Wäster (https://de.wikipedia.org/wiki/Warstein). Wo hier welches Haus, welches Feld und welcher Baum steht, ist erfunden, es sind die
// Häuser, Wälder und Feldfrüchte des Sauerlands (dorf.js, gegend.js, flur.js), nach dem Tag des Jahres.
//
// Rein rechnerisch, läuft auch unter Node (tools/umland-test.mjs). Gerechnet wird im Rahmen des Orts: x quer (rechts der Straße positiv), u
// Meter die Straße entlang. Der Korb steigt bei AUGE auf, die Kameras schauen in Fahrtrichtung (+u): Gebaut ist nur, was sie sehen.
import { mulberry32 } from '../../util.js';
import { auswahl, garten, straeucher, waldAmTag } from './bestand.js';
import { PUTZ, dorfVon, grundriss, lueckeZu, mass } from './dorf.js';
import { CROPS, bestandVon, crop, ton } from './flur.js';
import { waehle } from './gegend.js';
import { wiesenTon } from './bodenfarbe.js';
import { GARTENFARBEN } from '../kit/palette.js';
import { stil } from '../kit/stil.js';
import { hofPlanRaten, monatVon } from './umland-hof.js';

const KEY = 'sauerland';
/** Die Felder und Wälder: der Wurf, der aus dem Korb am schönsten aussah. */
const KEIM = 8;
/** Höhe über dem Meer (m), für Wald und Felder im Jahr. */
const LAGE = 330;
/** Von hier schaut man hinaus: der Korb ganz oben. */
export const AUGE = { x: 20, u: 322, y: 27 };
/** So weit reicht das Land: ab der Straße nach beiden Seiten und die Straße entlang (m). waldrand: Daneben steht der Wald
 *  der Straße (forest.js). riegel: Ab hier macht ein Hügel das Tal zu. */
export const LAND = { innen: 22, aussen: 582, u0: 282, u1: 962, zelle: 10, waldrand: 52, riegel: 852 };
/** Bis hier (m neben der Straße, die Straße entlang) stehen Häuser. */
export const ORT = { breit: 142, ende: 520 };

const klemme = (v, a, b) => (v < a ? a : v > b ? b : v);
const weich = (v) => {
  const t = klemme(v, 0, 1);
  return t * t * (3 - 2 * t);
};
const wurf = (i, j, k) => {
  const h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return h - Math.floor(h);
};
/** Sanftes Auf und Ab, 0 … 1, mit Zellen der Größe 1. */
function rausch(x, z, k = 0) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [a, b] = [weich(x - i), weich(z - j)];
  const o = wurf(i, j, k) * (1 - a) + wurf(i + 1, j, k) * a;
  const p = wurf(i, j + 1, k) * (1 - a) + wurf(i + 1, j + 1, k) * a;
  return o * (1 - b) + p * b;
}

/** Höhe des Bodens (m) bei (x, u): in der Mitte das Tal, rundum steigen die Hänge an, am Weg der Straße bleibt ein Einschnitt. */
export function hoehe(x, u) {
  const quer = weich((Math.abs(x - AUGE.x) - 215) / 300);
  const laengs = weich((u - AUGE.u - 285) / 270);
  const hang = 1 - (1 - quer) * (1 - laengs);
  // (Rücken und Mulden laufen den Hang hinab, oben wechseln Kuppen und Sättel)
  const falte = 0.8 + 0.4 * rausch(x / 95 + 3, u / 95, 1);
  const kuppe = 44 + 30 * rausch(x / 210, u / 210 + 7, 2);
  // (nach hinten rücken die Hänge an die Straße heran, und ganz am Ende macht ein Riegel das Tal zu: Dort biegt sie ab)
  const eng = weich((u - 560) / 260);
  const einschnitt = weich((Math.abs(x) - LAND.waldrand) / (125 - 45 * eng));
  const riegel = (25 + 9 * rausch(x / 60, 4, 6)) * weich((u - LAND.riegel) / 90) * weich((240 - Math.abs(x)) / 120);
  const flur = 1.6 * rausch(x / 70, u / 70, 3) * weich((Math.abs(x) - 130) / 60);
  return Math.max(kuppe * weich(hang * falte) * einschnitt, riegel) + flur;
}

// --- Das Netz der Felder -------------------------------------------------------------------------------------------------------------------
/** Eine Stelle (p, q) des geraden Netzes in der Landschaft: Die Grenzen laufen nicht schnurgerade, an Straße und Ort aber eben. */
function lage(seite, p, q) {
  const a = 15 * weich((p - 90) / 90);
  return [seite * (p + a * (2 * rausch(q / 85, p / 160 + 11, seite + 5) - 1)), q + a * (2 * rausch(p / 85, q / 160 + 23, seite + 8) - 1)];
}

/** Am äußeren Rand hört der Boden auf: Dort steht nichts, sonst hinge es daneben in der Luft. */
const amEnde = (p, q) => p > LAND.aussen - 4 || q < LAND.u0 + 4 || q > LAND.u1 - 4;
/** Das Netz eines Schlags, alle LAND.zelle Meter eine Ecke: { nx, nu, ecken: [[x, u, Höhe], …] }. Genau so wird er gebaut (umland.js). */
function raster({ seite, p0, q0, p1, q1 }) {
  const [nx, nu] = [Math.round((p1 - p0) / LAND.zelle), Math.round((q1 - q0) / LAND.zelle)];
  const ecken = [];
  for (let j = 0; j <= nu; j++) for (let i = 0; i <= nx; i++) {
    const [p, q] = [p0 + ((p1 - p0) * i) / nx, q0 + ((q1 - q0) * j) / nu];
    const [x, u] = lage(seite, p, q);
    ecken.push([x, u, hoehe(x, u)]);
  }
  return { nx, nu, ecken };
}
/** Höhe des gebauten Bodens an der Stelle (p, q) eines Schlags: Am steilen Hang liegen zwischen zwei Ecken leicht zwei Meter bis zu hoehe. */
function gebaut({ p0, q0, p1, q1, netz: { nx, nu, ecken } }, p, q) {
  const [f, g] = [klemme(((p - p0) / (p1 - p0)) * nx, 0, nx), klemme(((q - q0) / (q1 - q0)) * nu, 0, nu)];
  const [i, j] = [Math.min(nx - 1, Math.floor(f)), Math.min(nu - 1, Math.floor(g))];
  const h = (a, b) => ecken[(j + b) * (nx + 1) + i + a][2];
  const [t, r] = [f - i, g - j];
  return t > r ? h(0, 0) + t * (h(1, 0) - h(0, 0)) + r * (h(1, 1) - h(1, 0)) : h(0, 0) + r * (h(0, 1) - h(0, 0)) + t * (h(1, 1) - h(0, 1));
}

/** Zerlegt das Land einer Seite in Schläge: Rechtecke im Netz, mal lang und schmal, mal fast quadratisch. */
function schlaege(rnd, seite) {
  const { innen, aussen, u0, u1, zelle: z } = LAND;
  const out = [];
  const teile = (p0, q0, p1, q1) => {
    const [b, l] = [p1 - p0, q1 - q0];
    const gross = 60 + rnd() * 70;
    if (b <= gross && l <= gross * 1.5) {
      out.push({ seite, p0, q0, p1, q1 });
      return;
    }
    const schnitt = (a, c) => a + z * Math.round(((c - a) * (0.36 + 0.28 * rnd())) / z);
    if (b > l * (0.7 + 0.5 * rnd())) {
      const p = schnitt(p0, p1);
      teile(p0, q0, p, q1);
      teile(p, q0, p1, q1);
    } else {
      const q = schnitt(q0, q1);
      teile(p0, q0, p1, q);
      teile(p0, q, p1, q1);
    }
  };
  const rand = innen + z * Math.round((ORT.breit - innen) / z);
  teile(innen, u0, rand, ORT.ende - ((ORT.ende - u0) % z));
  teile(innen + z * 3, ORT.ende - ((ORT.ende - u0) % z), rand + z * 3, u1);
  teile(rand, u0, aussen, ORT.ende - ((ORT.ende - u0) % z));
  teile(rand + z * 3, ORT.ende - ((ORT.ende - u0) % z), aussen, u1);
  out.push({ seite, p0: 0, q0: LAND.riegel, p1: innen + z * 3, q1: u1 }); // (der Riegel)
  return out;
}

const WALDBODEN = [0.27, 0.4, 0.22];
/** Was im Wald eines Schlags wächst (bestand.js ART), wie dicht (m) und wie groß. */
const WAELDER = {
  fichtenforst: [{ fichte: 1 }, 8.2, [1.5, 1.85]],
  buchenhalle: [{ buche: 12, eiche: 2 }, 10, [1.45, 1.95]],
  mischwald: [{ fichte: 5, laub: 4, buche: 4, birke: 1, laerche: 2 }, 9.4, [1.35, 1.9]],
  christbaeume: [{ christbaum: 1 }, 4.4, [1.1, 1.5]],
  kahlschlag: [{ jungfichte: 4, birke: 1 }, 9, [1, 1.7]],
};

/** Was auf einem Schlag liegt: { art: 'garten' | 'feld' | 'wiese' | 'wald', muster, rgb, reihe, laengs, wald }. */
function nutzung(s, rnd, kalender) {
  const [x, u] = lage(s.seite, (s.p0 + s.p1) / 2, (s.q0 + s.q1) / 2);
  const h = hoehe(x, u);
  // (wo es steil ist, steht Wald, und der Riegel am Ende auch)
  const steil = Math.hypot(hoehe(x + 12, u) - hoehe(x - 12, u), hoehe(x, u + 12) - hoehe(x, u - 12)) / 24;
  const r = s.p0 ? rnd() * (1.4 - 2 * Math.max(0.2, steil)) : 0;
  const laengs = s.q1 - s.q0 > s.p1 - s.p0;
  const f = { side: s.seite, s0: s.q0, s1: s.q1, d0: s.p0, d1: s.p1, key: KEY, hoehe: LAGE };
  const gras = (wiese) => {
    const C = bestandVon({ ...f, wiese }, kalender);
    return { muster: C.muster, rgb: ton({ rgb: wiesenTon(C, KEY, kalender) }, s.q0, s.p0), reihe: C.row, wolken: C.wolken ?? 0.05, kuehe: !!C.tiere && !C.stall };
  };
  if (s.p0 < ORT.breit - 1 && s.q0 < ORT.ende - 1) return { art: 'garten', laengs, ...gras('weide') };
  if (h > 15 ? r < 0.84 : h > 5 && r < 0.42) {
    const wald = waehle({ fichtenforst: 3.4, buchenhalle: 3, kahlschlag: h > 34 || steil > 0.32 ? 0 : 0.8, christbaeume: h > 34 || steil > 0.32 ? 0 : 1, mischwald: 2 }, rnd());
    return { art: 'wald', wald, laengs, muster: 'rasen', rgb: wald === 'christbaeume' || wald === 'kahlschlag' ? [0.45, 0.58, 0.3] : WALDBODEN, reihe: 17, wolken: 0 };
  }
  if (h > 5 || r < 0.42) return { art: 'wiese', laengs, ...gras(waehle({ weide: 3, mahd: 2, blumenwiese: 1 }, rnd())) };
  const frucht = crop(waehle({ weizen: 3, gerste: 3, hafer: 2, raps: 2, mais: 3, kartoffel: 1, klee: 1, stoppel: 1 }, rnd()));
  const C = bestandVon({ ...f, crop: frucht }, kalender);
  return { art: 'feld', laengs, muster: C.muster, rgb: ton(C, s.q0, s.p0), reihe: C.row, wolken: 0, frucht: CROPS[frucht].name };
}

// --- Straßen und Häuser ----------------------------------------------------------------------------------------------------------------------
const ASPHALT = [0.47, 0.48, 0.52];
const SCHOTTER = [0.78, 0.7, 0.56];
const PFLASTER = [0.72, 0.69, 0.66];
const BEETERDE = [0.55, 0.4, 0.29];
const [BLUETEN, LAUB, HOLZ] = ['blumen', 'laub', 'jaeger'].map((n) => GARTENFARBEN[n].map((hex) => stil(hex)));
/** So lang ist ein Stück Zaun (kit/dorfgarten.js). */
const ZAUNSTUECK = { hecke: 2.9, jaegerzaun: 2.8 };
/** Auf den Weiden des Sauerlands (weide.js): Schwarzbunte und Rotes Höhenvieh. */
const HERDEN = [['schwarzbunt', 0xffffff], ['rind', 0xa05232], ['rind', 0x93492b]];
/** Die Nebenstraßen: { pts: [[x, u], …], breit, haus: Hier stehen Häuser an [links, rechts] }. */
const GASSEN = [
  // rechts der Straße: zwei Wohnstraßen, dazwischen Gassen
  { pts: [[79, 282], [80, 330], [76, 372], [79, 420], [84, 468], [74, 498], [48, 511], [9, 514]], breit: 5.4, haus: [1, 1] },
  { pts: [[124, 282], [122, 322], [126, 368], [121, 412], [118, 452], [84, 468]], breit: 5, haus: [1, 1] },
  { pts: [[80, 341], [123, 345], [150, 352]], breit: 4.6, haus: [1, 1] },
  { pts: [[78, 409], [121, 407]], breit: 4.6, haus: [1, 1] },
  // links: ebenso
  { pts: [[-59, 282], [-57, 318], [-62, 356], [-59, 402], [-63, 446], [-58, 480], [-42, 497], [-9, 503]], breit: 5.4, haus: [1, 1] },
  { pts: [[-107, 282], [-104, 330], [-109, 378], [-104, 424], [-63, 446]], breit: 5, haus: [1, 1] },
  { pts: [[-60, 352], [-108, 356], [-140, 362]], breit: 4.6, haus: [1, 1] },
];
/** Landstraßen und Feldwege hinaus ins Tal. */
const WEGE = [
  { pts: [[150, 352], [186, 366], [226, 392], [262, 440], [284, 500], [330, 560], [360, 640], [350, 730]], breit: 5, allee: true },
  { pts: [[118, 452], [150, 486], [170, 540], [160, 610], [172, 680], [150, 760]], breit: 3.4, feld: true },
  { pts: [[-140, 362], [-182, 380], [-214, 430], [-262, 470], [-300, 540], [-292, 620], [-330, 720]], breit: 5, allee: true },
  { pts: [[-104, 424], [-132, 470], [-142, 540], [-128, 610], [-150, 690]], breit: 3.4, feld: true },
  { pts: [[-214, 430], [-206, 500], [-226, 570], [-214, 640]], breit: 3.2, feld: true },
  { pts: [[262, 440], [246, 520], [232, 600], [246, 670]], breit: 3.2, feld: true },
];
/** Die Kirche: Mitte und wohin ihr Eingang schaut. Um sie herum bleibt Platz für ihren Rasen und die Bäume. */
export const KIRCHE = { name: 'schieferkirche', x: 99.5, u: 436, zu: [-0.55, -0.83] };

/** Eine Linie, alle schritt Meter eine Stelle, die Ecken weich: [[x, u, Richtung x, Richtung u], …]. */
export function linie(pts, schritt = 5) {
  const L = [];
  const P = (i) => pts[klemme(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / schritt));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n;
      L.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)));
    }
  }
  return L.map(([x, u], i) => {
    const [a, b] = [L[Math.max(0, i - 1)], L[Math.min(L.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [x, u, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
}
/** Drehung eines Baus (dorf.js grundriss), dessen Front in die Richtung (fx, fu) schaut. */
const drehZu = (fx, fu) => Math.atan2(-fu, -fx);

/**
 * Der ganze Plan. belegt: Grundrisse [x, u, Radius] der Häuser und Bäume, die der Ort selbst schon hat, ort: alle seine Stücke (layout.js
 * items) für ihre Rückseiten und Gärten (umland-hof.js), schnee: wie viel dort liegt, 0 … 1. Ergebnis: { hof, schlaege: [{ …, art, muster,
 * rgb, netz, … }], linien: [{ L, breit, rgb }], dinge: [[Form (forest.js PROP), x, u, y, breit, hoch, tief, Drehung, Farbe]], wald: ebenso, bauten: [Grundriss] }.
 */
export function umlandPlan(kalender = null, belegt = [], ort = [], schnee = 0) {
  const gen = umlandPlanRaten(kalender, belegt, ort, schnee);
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}
/** Dasselbe in Teilen, damit beim Fahren nichts stockt (raten.js). */
export function* umlandPlanRaten(kalender = null, belegt = [], ort = [], schnee = 0) {
  // (Häuser, Gärten und Felder würfeln jedes für sich: Ein Haus mehr an der Hauptstraße verschiebt so keinen Wald)
  let rnd = mulberry32(9092023); // (der Tag der Montgolfiade)
  const g = waldAmTag(kalender, KEY, LAGE);
  const dinge = [];
  const wald = [];
  const linien = [];
  const { haus, neben, putz } = dorfVon(KEY);
  const farben = PUTZ[putz];
  const zwischen = ([a, b]) => a + rnd() * (b - a);

  const gassen = GASSEN.map((s) => ({ ...s, L: linie(s.pts) }));
  // (Wo es steil wird, verschwindet ein Weg zwischen den Bäumen: Weiter oben sähe man nur noch einzelne graue Stücke)
  const wege = WEGE.map((s) => {
    const L = linie(s.pts, 7);
    const steil = L.findIndex(([x, u]) => hoehe(x, u) > 11);
    return { ...s, L: steil < 0 ? L : L.slice(0, steil) };
  });
  for (const s of gassen) linien.push({ L: s.L, breit: s.breit, rgb: ASPHALT });
  for (const s of wege) linien.push({ L: s.L, breit: s.breit, rgb: s.feld ? SCHOTTER : ASPHALT, erde: s.feld });
  // (die Punkte der Straßen in Kästchen von 16 m: So weit weg zählt keine mehr)
  const kasten = new Map();
  const feldNr = (x, u) => Math.floor(x / 16) * 1000 + Math.floor(u / 16);
  for (const s of [...gassen, ...wege]) for (const [x, u] of s.L) {
    if (!kasten.has(feldNr(x, u))) kasten.set(feldNr(x, u), []);
    kasten.get(feldNr(x, u)).push([x, u, s.breit / 2 + 1.5]);
  }
  /** Abstand vom Rand der nächsten Straße (bis 10 m genau, sonst 10). */
  const zurStrasse = (x, u) => {
    let d = 10;
    for (const a of [-16, 0, 16]) for (const b of [-16, 0, 16]) for (const [px, pu, r] of kasten.get(feldNr(x + a, u + b)) ?? []) d = Math.min(d, Math.hypot(x - px, u - pu) - r);
    return d;
  };

  // --- Häuser ---------------------------------------------------------------------------------------------------------------------------------
  const bauten = [];
  const stelle = (name, x, u, dreh, { eng = 3, strasse = 1.2 } = {}) => {
    const o = grundriss(x, u, ...mass(name), dreh);
    const [w, t] = mass(name);
    const r = Math.hypot(w, t) / 2;
    if (belegt.some(([bx, bu, br]) => Math.hypot(x - bx, u - bu) < br + r * 0.8 + 1)) return null;
    if (!bauten.every((q) => lueckeZu(q, o) >= eng)) return null;
    // (keine Ecke auf einer Straße)
    for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (zurStrasse(x + a * o.a[0] + b * o.b[0], u + a * o.a[1] + b * o.b[1]) < strasse) return null;
    }
    bauten.push(o);
    dinge.push([name, x, u, hoehe(x, u), 1, 1, 1, dreh - Math.PI / 2, farben[Math.floor(rnd() * farben.length)]]);
    return o;
  };
  const kirche = stelle(KIRCHE.name, KIRCHE.x, KIRCHE.u, drehZu(...KIRCHE.zu), { strasse: 0 });
  if (kirche) bauten.push(grundriss(KIRCHE.x, KIRCHE.u, 40, 24, drehZu(...KIRCHE.zu))); // (der Kirchhof bleibt frei)
  const baum = (liste, arten, x, u, k, y = hoehe(x, u)) => {
    const [art, farbe, form] = auswahl(arten, rnd, g);
    const m = Math.min(k, art.max);
    liste.push([form, x, u, y, m * art.b, m * art.h * (0.92 + rnd() * 0.2), m * art.b, rnd() * 6.3, farbe]);
  };
  for (const [dx, du] of [[-15, -9], [-17, 6], [12, 14], [19, 3], [4, -15], [-6, 15]]) baum(dinge, { linde: 3, ahorn: 1 }, KIRCHE.x + dx, KIRCHE.u + du, 1 + rnd() * 0.35);

  const gaerten = [];
  const beete = []; // (dort wächst kein Baum)
  const zaeune = []; // [[x, u], [x, u], woraus]
  for (const s of gassen) {
    for (const seite of [1, -1]) {
      yield;
      let vorige = '';
      let letzter = -9;
      for (let i = 1 + Math.floor(rnd() * 2); i < s.L.length - 1; ) {
        const [x, u, tx, tu] = s.L[i];
        const [nx, nu] = [tu * seite, -tx * seite]; // von der Straße weg
        let name = waehle(haus, rnd());
        if (name === vorige) name = waehle(haus, rnd());
        const quer = rnd() < 0.3;
        const [w, t] = mass(name);
        const [breit, tief] = quer ? [t, w] : [w, t];
        const vor = s.breit / 2 + 4 + rnd() * 3.5 + tief / 2;
        const [hx, hu] = [x + nx * vor, u + nu * vor];
        const dreh = drehZu(-nx, -nu) + (quer ? Math.PI / 2 : 0) + (rnd() - 0.5) * 0.16;
        const o = u > LAND.u0 && Math.abs(hx) > 34 && stelle(name, hx, hu, dreh);
        if (!o) {
          i++;
          continue;
        }
        vorige = name;
        // Einfahrt von der Straße bis zum Haus
        const e = (rnd() < 0.5 ? -1 : 1) * (breit / 2 - 2);
        linien.push({ L: [[x + tx * e, u + tu * e, nx, nu], [hx + tx * e - nx * 1, hu + tu * e - nu * 1, nx, nu]], breit: 3, rgb: rnd() < 0.5 ? PFLASTER : ASPHALT });
        gaerten.push([hx + nx * (tief / 2 + 7), hu + nu * (tief / 2 + 7), tx, tu, breit]);
        const vorn = (q, a) => [x + tx * a + nx * q, u + tu * a + nu * q];
        // Zaun oder Hecke: vorn an der Straße mit einer Lücke für die Einfahrt, und zum Nachbarn hinüber bis hinter das Haus
        const zaun = rnd() < 0.62 ? 'hecke' : 'jaegerzaun';
        const [rand, halb] = [s.breit / 2 + 1, breit / 2 + 2.4];
        for (const [a, b] of [[-halb, e - 2.2], [e + 2.2, halb]]) if (b - a > 2) zaeune.push([vorn(rand, a), vorn(rand, b), zaun]);
        if (i - letzter < 7) zaeune.push([vorn(rand, -halb), vorn(vor + tief / 2 + 11, -halb), zaun]);
        letzter = i;
        // Blumen vor dem Haus, eine Terrasse und ein Gemüsebeet dahinter
        for (const a of [-0.3, 0.3]) if (rnd() < 0.6 && Math.abs(a * breit - e) > 3) {
          const [px, pu] = vorn(vor - tief / 2 - 0.9, a * breit);
          const farbe = BLUETEN[Math.floor(rnd() * BLUETEN.length)];
          if (Math.abs(px) > 34) dinge.push(['beet', px, pu, hoehe(px, pu), 1.1, 1, 1, drehZu(-nx, -nu) - Math.PI / 2, farbe]);
        }
        const hinten = (q, a) => [...vorn(vor + tief / 2 + q, a), nx, nu];
        beete.push(hinten(1.6, -breit * 0.18), hinten(7.7, breit * 0.2));
        if (rnd() < 0.7) linien.push({ L: [hinten(-0.5, -breit * 0.18), hinten(3.4, -breit * 0.18)], breit: 5, rgb: PFLASTER });
        if (rnd() < 0.5) linien.push({ L: [hinten(6, breit * 0.2), hinten(9.5, breit * 0.2)], breit: 5.5, rgb: BEETERDE, erde: true });
        if (rnd() < 0.24) stelle(waehle(neben, rnd()), hx + nx * (tief / 2 + 13), hu + nu * (tief / 2 + 13), dreh + (rnd() < 0.5 ? Math.PI / 2 : 0), { strasse: 2 });
        i += Math.max(1, Math.round((breit + 4.5 + rnd() * 6) / 5));
      }
    }
  }
  yield;
  // Die Häuser, die der Ort schon hatte: Fenster an ihren Seiten, Gärten, der Gartenweg
  const hof = yield* hofPlanRaten(ort, { bauten, linien, monat: monatVon(kalender), schnee });
  linien.push(...hof.linien);
  for (const [was, x, u, lang, dreh, farbe] of hof.zaun) dinge.push([was, x, u, hoehe(x, u), lang / ZAUNSTUECK[was], was === 'hecke' ? 1.1 : 1, 1, dreh - Math.PI / 2, farbe ?? LAUB[Math.round(x) % 3]]);
  yield;
  const frei = (x, u, r) => bauten.every((o) => {
    const l = Math.hypot(o.a[0], o.a[1]);
    const m = Math.hypot(o.b[0], o.b[1]);
    const a = Math.abs(((x - o.d) * o.a[0] + (u - o.s) * o.a[1]) / l) - l;
    const b = Math.abs(((x - o.d) * o.b[0] + (u - o.s) * o.b[1]) / m) - m;
    return Math.hypot(Math.max(0, a), Math.max(0, b)) > r;
  }) && belegt.every(([bx, bu, br]) => Math.hypot(x - bx, u - bu) > br * 0.75 + r) && beete.every(([bx, bu]) => Math.hypot(x - bx, u - bu) > 3 + r * 0.4) && hof.sperr.every(([bx, bu, br]) => Math.hypot(x - bx, u - bu) > br + r * 0.7) && zurStrasse(x, u) > r * 0.5;
  for (const [i, [[x0, u0], [x1, u1], was]] of zaeune.entries()) {
    if (i % 24 === 0) yield;
    const l = Math.hypot(x1 - x0, u1 - u0);
    const [tx, tu] = [(x1 - x0) / l, (u1 - u0) / l];
    const n = Math.max(1, Math.round(l / ZAUNSTUECK[was]));
    for (let k = 0; k < n; k++) {
      const [x, u] = [x0 + (tx * l * (k + 0.5)) / n, u0 + (tu * l * (k + 0.5)) / n];
      if (Math.abs(x) > 34 && frei(x, u, 1)) dinge.push([was, x, u, hoehe(x, u), l / n / ZAUNSTUECK[was], was === 'hecke' ? 1.1 : 1, 1, Math.atan2(tx, -tu) - Math.PI / 2, (was === 'hecke' ? LAUB : HOLZ)[k % 3]]);
    }
  }
  rnd = mulberry32(1092023);
  // Gärten: Obstbäume, ein großer Baum, eine Hecke nach hinten
  for (const [nr, [x, u, tx, tu, breit]] of gaerten.entries()) {
    if (nr % 14 === 0) yield;
    for (let i = 0; i < 3; i++) {
      const [a, b] = [(rnd() - 0.5) * (breit + 6), (rnd() - 0.4) * 10];
      const [px, pu] = [x + tx * a - tu * b, u + tu * a + tx * b];
      const k = 0.55 + rnd() * 0.65;
      if (Math.abs(px) > 40 && frei(px, pu, 2.6 * k)) baum(dinge, garten(g), px, pu, k);
    }
    if (rnd() < 0.6) for (let a = -breit / 2 - 3; a < breit / 2 + 3; a += 2.3) {
      const [px, pu] = [x + tx * a + tu * 7, u + tu * a - tx * 7];
      if (Math.abs(px) > 40 && frei(px, pu, 1.3)) baum(dinge, straeucher(g), px, pu, 0.95);
    }
  }

  // und in den Lücken dazwischen, auch hinter den Häusern der Hauptstraße, noch mehr Grün
  for (const seite of [-1, 1]) for (let x = 38; x < ORT.breit; x += 8) for (let u = LAND.u0 + 6; u < ORT.ende - 6; u += 8) {
    if (u === LAND.u0 + 6) yield;
    const [px, pu] = [seite * (x + (rnd() - 0.5) * 6), u + (rnd() - 0.5) * 6];
    const was = rnd();
    if (was > 0.75 || Math.abs(px) < 37 || !frei(px, pu, 3.4)) continue;
    if (was < 0.45) baum(dinge, garten(g), px, pu, 0.65 + rnd() * 0.5);
    else for (let i = 0; i < 3; i++) baum(dinge, straeucher(g), px + Math.sin(i * 2.1 + x) * 1.4, pu + Math.cos(i * 2.1 + x) * 1.4, 0.8 + rnd() * 0.4);
  }

  // --- Felder, Wiesen, Wald -----------------------------------------------------------------------------------------------------------------------
  yield;
  rnd = mulberry32(KEIM);
  const felder = [];
  for (const [i, s] of [-1, 1].flatMap((seite) => schlaege(rnd, seite)).entries()) {
    if (i % 6 === 0) yield;
    felder.push({ ...s, ...nutzung(s, rnd, kalender), netz: raster(s) });
  }
  const [bx, bu] = [Math.sin, Math.cos];
  for (const [i, s] of felder.entries()) {
    if (i % 3 === 0) yield;
    const mitte = lage(s.seite, (s.p0 + s.p1) / 2, (s.q0 + s.q1) / 2);
    if (s.art === 'wald') {
      const [arten, a, k] = WAELDER[s.wald];
      const reihen = s.wald === 'christbaeume';
      for (let p = s.p0 + a / 2; p < s.p1; p += a) for (let q = s.q0 + a / 2 + (reihen ? 0 : ((Math.round(p / a) % 2) * a) / 2); q < s.q1; q += a) {
        const st = reihen ? 0.15 : 0.55;
        const [pp, qq] = [p + (rnd() - 0.5) * a * st, q + (rnd() - 0.5) * a * st];
        if (amEnde(pp, qq)) continue;
        const [x, u] = lage(s.seite, pp, qq);
        if (zurStrasse(x, u) < 2.5) continue;
        baum(wald, arten, x, u, zwischen(k), gebaut(s, pp, qq) - 0.8);
      }
      continue;
    }
    if (s.art === 'garten') continue;
    // an den Rändern: Hecken mit Bäumen, eine Baumreihe oder nur Gras
    for (const [p0, q0, p1, q1] of [[s.p0, s.q0, s.p1, s.q0], [s.p1, s.q0, s.p1, s.q1]]) {
      const was = rnd();
      if (was > 0.72) continue;
      const l = Math.hypot(p1 - p0, q1 - q0);
      for (let t = 1.5; t < l; t += was < 0.42 ? 2.6 : 9 + rnd() * 5) {
        const [p, q] = [p0 + ((p1 - p0) * t) / l + (rnd() - 0.5), q0 + ((q1 - q0) * t) / l + (rnd() - 0.5)];
        if (amEnde(p, q)) continue;
        const [x, u] = lage(s.seite, p, q);
        if (Math.abs(x) < LAND.waldrand || zurStrasse(x, u) < 1.5) continue;
        if (was < 0.42 && rnd() < 0.88) baum(wald, straeucher(g), x, u, 1.05 + rnd() * 0.5, gebaut(s, p, q) - 0.15);
        else baum(wald, g.frei, x, u, 1 + rnd() * 0.6, gebaut(s, p, q) - 0.4);
      }
    }
    // auf der Weide Kühe und einzelne Bäume
    if (s.kuehe && Math.hypot(mitte[0] - AUGE.x, mitte[1] - AUGE.u) < 380) {
      const [form, farbe] = HERDEN[Math.floor(rnd() * HERDEN.length)];
      for (const a of [0.6, 2.9, 4.8]) {
        const [x, u] = [mitte[0] + 13 * bx(a), mitte[1] + 13 * bu(a)];
        if (zurStrasse(x, u) > 6) dinge.push([form, x, u, hoehe(x, u), 1.15, 1.15, 1.15, rnd() * 6.3, farbe]);
      }
    }
    if (s.art === 'wiese' && rnd() < 0.7) for (let k = 0; k < 3; k++) {
      const [x, u] = [mitte[0] + 22 * bx(k * 2.4) * rnd(), mitte[1] + 22 * bu(k * 2.4) * rnd()];
      if (zurStrasse(x, u) > 4) baum(wald, g.frei, x, u, 1.3 + rnd() * 0.5, hoehe(x, u) - 0.3);
    }
  }
  // Allee an den Landstraßen
  for (const s of wege) if (s.allee) for (let i = 3; i < s.L.length; i += 2) for (const seite of [-1, 1]) {
    const [x, u, tx, tu] = s.L[i];
    const v = seite * (s.breit / 2 + 3.4);
    if (rnd() < 0.8 && hoehe(x, u) < 14) baum(wald, { [g.allee[0]]: 1 }, x + tu * v, u - tx * v, 1 + rnd() * 0.25, hoehe(x + tu * v, u - tx * v) - 0.3);
  }
  // (hinter dem Korb, wo das Land aufhört, steht nichts daneben in der Luft; sein Rand schwankt dort wie die Grenzen der Felder, lage)
  const hatBoden = (x, u) => u > LAND.u0 + 3 + 15 * weich((Math.abs(x) - 80) / 90);
  return { hof, schlaege: felder, linien, dinge: dinge.filter(([, x, u]) => hatBoden(x, u)), wald, bauten: bauten.filter(({ d, s }) => hatBoden(d, s)) };
}
