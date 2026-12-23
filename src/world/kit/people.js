// Stadt-Baukasten, Teil Menschen: wen es im Ort gibt, in welchen Haltungen, dazu Hund, Tauben, Rad und Gitarrenkoffer.
// Name = Art_Haltung, z. B. 'oma_sit'. Ein Plan (layout.js) stellt sie hin wie jeden anderen Baustein, gezeichnet werden sie
// aber nicht von hier: Der Ort nimmt sie aus dem Plan und lässt sie leben (leben.js), jeden mit eigener Kleidung. Was hier
// gebaut wird, ist dieselbe Figur (figur.js, garderobe.js) in einer festen Haltung (haltung.js): für Prüfstände, für Walte
// hinter dem Zielbrunnen und für alles, was ohne leben.js auskommt.
// Oberteil im Eimer T (Instanzfarbe), alles andere in F, Schilder in G. Ursprung: Boden zwischen den Füßen (sitzend:
// Boden unter der Hüfte, die Sitzfläche liegt in 0,475 m Höhe wie bei der Bank), Blick nach +z.
import { CITY, PAL, mix, makeKit, Bau } from './citycore.js';
import { FIGUR } from '../../curve.js';
import { bike } from './parts.js';
import { masse } from './mensch.js';
import { FACH, GELENK, armNetz, figurNetz, gelenkig, koerper } from './figur.js';
import * as HA from './haltung.js';
import { faecher } from './garderobe.js';
import { besetze, stellung, stelleAuf, TUT } from './leben.js';
import { DOG_AT, STREET } from './layout.js';

const CLOTH = CITY.cloth;
const SKIN = CITY.skin;

// --- Arten ----------------------------------------------------------------------------------------------------------
// tints: Farben der Oberbekleidung (die erste ist die Vorgabe), poses: erlaubte Haltungen. statur, s (Größe, 1 =
// Erwachsener) und hut (Höhe über dem Kopf) geben die Maße, mit denen ein Plan rechnet (platz): Sie gelten für jeden dieser
// Art, was immer er gerade trägt.
const KINDS = {
  mann: { tints: [CLOTH[1], CLOTH[3], CLOTH[2], CLOTH[0], CLOTH[8]], poses: ['stand', 'walk', 'wave', 'cheer', 'sit'], statur: 1.1 },
  frau: { tints: [CLOTH[0], CLOTH[7], CLOTH[6], CLOTH[4], CLOTH[3]], poses: ['stand', 'walk', 'wave', 'cheer', 'sit'], statur: 0.94 },
  frau2: { tints: [CLOTH[5], CLOTH[6], CLOTH[1], CLOTH[7]], poses: ['stand', 'walk', 'wave'], statur: 0.96 },
  opa: { tints: [0xb5523b, 0x6b7fa8, 0x7a8f5a], poses: ['stand', 'walk', 'sit'], statur: 1.08, hut: 0.08 },
  oma: { tints: [0xb07cc6, 0xf4a6c0, 0x5fbfb0], poses: ['stand', 'walk', 'wave', 'sit'], statur: 1.1 },
  kind: { tints: [CLOTH[3], CLOTH[0], CLOTH[1], CLOTH[2], CLOTH[7]], poses: ['stand', 'walk', 'wave', 'cheer'], s: 0.66 },
  radler: { tints: [CLOTH[2], CLOTH[5], CLOTH[1]], poses: ['stand'], hut: 0.14, mit: 'bikeLean' },
  gassi: { tints: [CLOTH[6], CLOTH[8], CLOTH[0]], poses: ['stand', 'walk'], mit: 'dog' },
  markt: { tints: [CLOTH[2], CLOTH[0], CLOTH[1]], poses: ['stand', 'wave'], statur: 1.12, hut: 0.24 },
  musik: { tints: [CLOTH[4], CLOTH[8], CLOTH[0]], poses: ['play'], hut: 0.12, mit: 'guitarCase' },
  polizei: { tints: [0x3f5f9a], poses: ['stand', 'wave'], statur: 1.1, hut: 0.26 },
  fan: { tints: [CLOTH[0], CLOTH[3], CLOTH[1], CLOTH[2], CLOTH[7]], poses: ['cheer', 'wave', 'film', 'signHallo', 'signDanke', 'signEhre', 'signLive'] },
  fan2: { tints: [CLOTH[7], CLOTH[6], CLOTH[4], CLOTH[0]], poses: ['cheer', 'wave', 'film', 'signHallo', 'signDanke'] },
};
// Auf dem Weihnachtsmarkt (weihnachtsmarkt-plan.js): Gäste mit Mütze und Schal, in der Haltung „tasse“ mit einem Becher in
// der Hand, dazu wer hinter dem Tresen steht. Eigene Liste und eigene Art (kind 'advent', wie Walte), damit sie außerhalb
// der Adventszeit niemand unter die Passanten mischt.
const ADVENT = {
  adventwirt: { tints: [0x3f7d55, 0x8a4a3a, 0x3f5f8a], poses: ['stand', 'wave'], statur: 1.12, hut: 0.32 },
  adventmann: { tints: [0x4f6f9a, 0x6b5a4a, 0x3f7d55, 0x5a5f69], poses: ['stand', 'tasse'], statur: 1.12, hut: 0.14 },
  adventfrau: { tints: [0xb5523b, 0x8f5f9a, 0xd9b36a, 0x4f7f8f], poses: ['stand', 'tasse'], statur: 0.98, hut: 0.14 },
  adventkind: { tints: [CLOTH[3], CLOTH[0], CLOTH[1], CLOTH[7]], poses: ['stand', 'wave'], s: 0.66, hut: 0.14 },
};
/** Schilder der Fans (Atlas-Felder, schilder.js wählt je Ort eine andere Aufschrift). */
export const SIGNS = { signHallo: 'f:hallo', signDanke: 'f:danke', signEhre: 'f:ehre', signLive: 'f:live' };

/** Grundfläche w × d und Höhe h einer Art in einer Haltung, rein rechnerisch: Ein Plan fragt danach, bevor es sie gibt. */
function platz(K, pose) {
  const s = K.s ?? 1;
  const M = masse(s, K.statur ?? 1);
  const sit = pose === 'sit';
  const schild = !!SIGNS[pose];
  const dip = { stand: 0.012, tasse: 0.012, walk: 0.03 }[pose] ?? 0;
  const dy = sit ? 0.56 * s - M.hipY : -dip * s * M.schritt;
  const kopf = M.yN + dy + M.hals + M.hr * 1.94 + ((K.hut ?? 0.06) * M.hr) / 0.26;
  // so hoch reichen die Hände beim Jubeln
  const hand = pose === 'cheer' ? M.yS + (0.95 * 0.86 * M.arm) / Math.hypot(0.46, 0.86, 0.14) + 0.1 : 0;
  return {
    w: Math.max(0.62 * s, 2 * (M.schulter + 0.12 * s)),
    d: (sit ? 0.75 * Math.max(1, M.schritt * 0.9) : 0.5) * s,
    // (Schilder ragen über den Kopf: die Höhe zählt bis zur Oberkante des Schilds)
    h: Math.max(kopf, hand, schild ? 2.2 : 0),
    sit,
    // weicher Bodenfleck unter den Füßen (citycore.js compose); wer sitzt, sitzt auf etwas mit eigenem
    fleck: sit ? undefined : [0.8 * s, 0.7 * s],
  };
}


// --- Bauen ------------------------------------------------------------------------------------------------------------
/** Fester Zufall je Art: So sieht ihr Baustein immer gleich aus. */
const SEED = { mann: 4, frau: 6, frau2: 11, opa: 3, oma: 5, kind: 9, radler: 2, gassi: 8, markt: 7, musik: 12, polizei: 1, fan: 14, fan2: 15, adventwirt: 1, adventmann: 2, adventfrau: 3, adventkind: 4 };
const RUHIG = { x: 0, u: 0, yaw: 0, p: 0, geht: 0, dreht: 0 };

/** Baut den Darsteller w (leben.js besetze) in der Haltung stell(h, o) als Baustein. */
function stelle(b, w, stell, wie) {
  const h = HA.neueHaltung();
  const o = { ...RUHIG };
  stell(h, o);
  setzeAuf(b, w.look, stelleAuf(w, h, o, 0, HA.neueGelenke()), wie);
}
/**
 * Die Ecken der Figur look mit den Gelenken G in die Eimer: Das Fach tint (das Oberteil) bekommt die Instanzfarbe und liegt
 * weiß in T, alles andere in F. nur(g): bloß, was an diesen Gelenken hängt.
 */
function setzeAuf(b, look, G, { nur = null, tint = FACH.oben } = {}) {
  const farben = faecher(look.farben);
  b.organisch(() => {
    for (const t of figurNetz(look, b.lod).teile) {
      const P = new Float64Array(t.n * 3);
      const N = new Float64Array(t.n * 3);
      gelenkig(t, G, P, N);
      const gelenk = new Uint8Array(t.n);
      for (const [g, von, bis] of t.zuege) gelenk.fill(g, von, bis);
      // je Farbfach (und je Fläche ohne Schatten: Augen, Mund) eine Liste Dreiecke
      const listen = new Map();
      for (let i = 0; i < t.i.length; i += 3) {
        const e = t.i[i];
        if (nur && !nur(gelenk[e])) continue;
        const key = t.f[e] * 2 + t.flach[e];
        if (!listen.has(key)) listen.set(key, []);
        listen.get(key).push(e, t.i[i + 1], t.i[i + 2]);
      }
      for (const [key, idx] of listen) {
        const f = key >> 1;
        (f === tint ? b.T : b.F).mesh(P, N, idx, f === tint ? 0xffffff : farben[f], key & 1 ? { flat: true } : undefined, null, t.k);
      }
    }
  }, FIGUR);
}

/** Gelenke des Hunds und die Leine: Der Hund ist ein eigener Baustein und sitzt neben seinem Menschen (DOG_AT). */
const amHund = (g) => g >= GELENK.hund && g <= GELENK.schwanz;
const RASSE = 'mischling';

function person(b, art, haltung) {
  const w = { art, x: STREET.lane, u: 10, yaw: 0, tut: TUT[haltung], seed: SEED[art] };
  besetze(w, ADVENT[art] ? 2 : 17, { telefon: haltung === 'film', becher: haltung === 'tasse' });
  w.gross = 1;
  w.winkt = false;
  if (w.look.hund) w.look.hund = RASSE;
  // (als käme der Wagen von vorn: So winkt und jubelt er mit den Armen oben und schaut geradeaus)
  stelle(b, w, (h, o) => stellung(w, 1.3, 0, 0, h, o), { nur: (g) => !amHund(g) });
  // das Schild steht fest über den Händen (leben.js tafelLage)
  if (SIGNS[haltung]) {
    const [y, z] = HA.schildOrt(w.K);
    b.at(0, y - 0.02, z + 0.018, 0, () => tafel(b, SIGNS[haltung]));
  }
}
/** Pappschild, die Unterkante im Ursprung; key = Atlas-Feld der Fanschilder. */
function tafel(b, key) {
  b.F.box(0, 0, -0.012, 0.86, 0.54, 0.02, 0xc9a477, { skip: 'b' });
  b.G.sign(0, 0.02, 0.002, 0.8, key);
}

const defs = {};
const STEHT = { far: true, fade: 0.9, low: 0.84 };
for (const [liste, kind] of [[KINDS, 'person'], [ADVENT, 'advent']]) {
  for (const [art, K] of Object.entries(liste)) {
    for (const haltung of K.poses) {
      const dims = { ...platz(K, haltung), pose: haltung, person: art, with: K.mit };
      defs[art + '_' + haltung] = { ...STEHT, kind, tints: K.tints, dims, make: (b) => (person(b, art, haltung), dims) };
    }
  }
}
/** Die Schilder allein: Wer sie hält, bewegt sich (leben.js), das Schild gehört zum Ortsstück. */
for (const [haltung, key] of Object.entries(SIGNS)) {
  defs['tafel_' + haltung] = { ...STEHT, kind: 'part', make: (b) => (tafel(b, key), { w: 0.86, d: 0.03, h: 0.54 }) };
}

/** Jemand mit eigenem Steckbrief, den keine Zufallswahl unter die Leute mischt: eigene Art (kind), feste Kleidung. */
function einzeln(kind, K, haltung, tint, look, stell) {
  const dims = { ...platz(K, haltung), pose: haltung, person: kind };
  return {
    ...STEHT, kind, tints: [tint], dims,
    make(b) {
      const w = { look, K: koerper(look), gross: 1, seed: 1 };
      stelle(b, w, (h) => stell(h, w.K));
      return dims;
    },
  };
}
// Walte (Memes, „Wo ist Walte?“): versteckt sich in manchen Folgen hinter dem Zielbrunnen und filmt mit dem Handy – gelbe
// Mütze, grüne Jacke. Der Ort baut ihn als verstecktes Stück (city.js group.walte), das nur BrunnenTV zeigt (scenes/tv.js)
defs.walte = einzeln('walte', { hut: 0.12 }, 'film', 0x2f8f5b, {
  s: 1, statur: 1, art: 'm', haar: 'kurz', hut: 'muetze', oben: 'jacke', unten: 'hose', schuh: 'sneaker', telefon: true,
  farben: { haut: SKIN[1], haar: CITY.hair[1], hut: 0xf2c230, hut2: PAL.frame, zweit: PAL.frame, hose: 0x5a5f69, schuh: CITY.woodDark },
}, (h) => HA.filmen(HA.stehen(h, 1.3, 1, { neugier: 0.15 }), 1.3, 1, 1));

/**
 * Der Hausmeister von La Famila (Wunsch des Eigentümers, 22.12.2026; world/xxl/lafamila.js): Blaumann, Schiebermütze und
 * Schürze („Ich kenne Hausmeister … auch immer so eine Schürze“, youtu.be/pybrIitrUk8?t=4428). Eine freundliche
 * Spielfigur, kein Abbild: Der echte ist eine Privatperson. Seine Arme bewegt die Welt (armGeometries).
 */
export const HAUSMEISTER = { tint: 0x2f6fc0, skin: SKIN[1], s: 1.08, statur: 1.12 };
const BLAUMANN = {
  s: HAUSMEISTER.s, statur: HAUSMEISTER.statur, art: 'm', bauch: 0.4, haar: 'kurz', bart: 'schnauz', braue: 0.16, hut: 'schieber', oben: 'uniform', unten: 'hose', schuh: 'schuh', schuerze: true, arme: false,
  farben: { haut: HAUSMEISTER.skin, haar: 0x9a9a96, hut: 0x5f6670, hose: 0x2b4f86, schuh: CITY.woodDark, schuerze: 0xd8c79c },
};
defs.hausmeister = einzeln('hausmeister', { ...HAUSMEISTER, hut: 0.08 }, 'stand', HAUSMEISTER.tint, BLAUMANN, (h) => HA.ruhe(h));

let armGeos = null;
/**
 * Ein Arm (Erwachsener) hängt am Schultergelenk im Ursprung gestreckt nach unten (−y): Ärmel und Hand, weiß für die
 * Instanzfarbe. Größe und Schulter je Figur: armMass.
 */
export function armGeometries() {
  if (armGeos) return armGeos;
  const { teil: t, fuss } = armNetz({ art: 'm', oben: 'uniform' });
  const P = new Float64Array(t.n * 3);
  for (const [g, von, bis] of t.zuege) for (let e = von; e < bis; e++) for (let a = 0; a < 3; a++) P[e * 3 + a] = t.p[e * 3 + a] + t.fuss[g][a] - fuss[a];
  const stueck = (aermel) => {
    // weich wie die Figur, ohne Schatten am Boden (der Ursprung ist die Schulter)
    const b = new Bau({ fuss: 0 });
    const idx = [];
    for (let i = 0; i < t.i.length; i += 3) if ((t.f[t.i[i]] === FACH.oben) === aermel) idx.push(t.i[i], t.i[i + 1], t.i[i + 2]);
    b.organisch(() => b.T.mesh(P, t.nn, idx, 0xffffff, undefined, null, t.k), FIGUR);
    return b.done({}).tint;
  };
  return (armGeos = { sleeve: stueck(true), hand: stueck(false) });
}
/** Schultergelenk (x, y) des Hausmeisters und Maßstab k seines Arms gegenüber armGeometries. */
export function armMass(p) {
  const K = koerper({ ...BLAUMANN, s: p.s, statur: p.statur });
  const h = HA.ruhe(HA.neueHaltung());
  return { x: K.schulterX, y: K.yS + h[HA.H.py] * HA.beinMass(K), k: K.arm / koerper({}).arm };
}

// --- Begleiter: eigene kleine Bausteine, ihr Platz neben der Figur steht in info.at (in Figur-Koordinaten) -------------
defs.dog = {
  kind: 'animal', tints: [0xc9a477, 0x8a5a3c, 0xf2f0ea, 0x3a3f47], far: true, fade: 0.5, low: 0.86,
  make(b) {
    // er sitzt wie der neben „gassi“; sein Fell ist die Instanzfarbe
    const G = HA.hundGelenke(HA.neueGelenke(), RASSE, 0, 0, 0, 0, { sitz: 1, seed: SEED.gassi });
    setzeAuf(b, { hund: RASSE, farben: { haut: SKIN[0], haar: CITY.hair[0], fell2: PAL.chalk } }, G, { nur: amHund, tint: FACH.fell });
    return { w: 0.4, d: 0.7, h: 0.6, at: DOG_AT, fleck: [0.6, 0.85] };
  },
};
/** Taube: rundlicher Körper, Köpfchen mit Schnabel, Schwanzfächer; pickt (o.peck) oder schaut geradeaus. */
function pigeon(b, peck) {
  b.organisch(() => taube(b, peck), FIGUR);
}
function taube(b, peck) {
  const { F, G } = b;
  const grey = 0x9aa3b5;
  F.ball(0, 0.1, 0, 0.075, grey, { ws: 8, hs: 4, sz: 1.45, sy: 0.9 });
  F.ball(0, 0.135, 0.05, 0.06, mix(grey, 0x6f8f9f, 0.4), { ws: 7, hs: 3, sz: 1.1 });
  const hy = peck ? 0.1 : 0.2;
  const hz = peck ? 0.16 : 0.1;
  F.ball(0, hy, hz, 0.042, mix(grey, 0x5a6f8a, 0.3), { ws: 7, hs: 4 });
  b.xf([0, hy - 0.005, hz + 0.035], [Math.PI / 2 + (peck ? 0.5 : 0), 0, 0], 1, () => F.cyl(0, 0, 0, 0.012, 0.002, 0.035, 0xe0a46a, { seg: 4, top: false }));
  for (const sx of [-1, 1]) G.disc(sx * 0.03, hy + 0.012, hz + 0.022, 0.009, PAL.ink, { seg: 5 });
  b.xf([0, 0.11, -0.1], [0.35, 0, 0], 1, () => F.extrude([[-0.035, 0], [0.035, 0], [0.05, -0.1], [-0.05, -0.1]], -0.006, 0.006, mix(grey, CITY.ink, 0.35), { crease: 0.4 }));
  for (const sx of [-1, 1]) F.rod([sx * 0.025, 0.04, 0.01], [sx * 0.025, 0, 0.02], 0.006, 0xe08a7a, { seg: 3 });
}

defs.pigeon = { kind: 'animal', far: false, fade: 0.2, make: (b) => (pigeon(b, false), { w: 0.16, d: 0.3, h: 0.25 }) };
defs.pigeonPeck = { kind: 'animal', far: false, fade: 0.2, make: (b) => (pigeon(b, true), { w: 0.16, d: 0.3, h: 0.2 }) };
defs.bikeLean = { kind: 'small', far: true, fade: 0.6, make: (b) => (bike(b, 0, 0, 0x4fae6a), { w: 0.6, d: 1.4, h: 1.05, at: [0.62, 0, 0.1] }) };
/** Offener Gitarrenkoffer mit ein paar Münzen auf dem Boden vor der Figur. */
function guitarCase(b) {
  const { F, G } = b;
  b.at(0, 0, 0, 0.3, () => {
    F.rbox(0, 0, 0, 0.42, 0.1, 0.95, 0.12, CITY.ink, { seg: 3 });
    F.rbox(0, 0.08, 0, 0.34, 0.03, 0.86, 0.1, 0xb5523b, { seg: 3 });
    for (let i = 0; i < 5; i++) G.disc(-0.08 + (i % 3) * 0.08, 0.115, -0.2 + i * 0.09, 0.025, CITY.gold, { up: true, seg: 6 });
  });
}

defs.guitarCase = { kind: 'small', far: false, fade: 0.2, make: (b) => (guitarCase(b), { w: 0.6, d: 1.0, h: 0.12, at: [0.25, 0, 0.75] }) };

/**
 * Die Fans am Zielbrunnen: zwei, drei lockere Reihen auf 7 × 3 m, vorn die Kleinen, zwei mit Schild. Je Fan [quer, nach
 * hinten, Drehung, Art, Haltung], von der Mitte der ersten Reihe aus, Blick nach +z.
 */
export const FANS = [
  [-3.3, -0.02, 0.24, 'frau', 'cheer'], [-2.38, -1.06, -0.17, 'fan', 'wave'], [-1.81, -2.24, -0.13, 'fan', 'signHallo'], [-1.15, -0.07, 0.02, 'fan2', 'wave'], [-0.21, -1.16, 0.21, 'kind', 'cheer'],
  [0.23, -2.19, -0.07, 'mann', 'cheer'], [1.01, -0.03, -0.18, 'fan2', 'signHallo'], [1.79, -1.08, -0.23, 'fan', 'film'], [2.34, -2.13, 0.07, 'fan2', 'cheer'], [3.16, -0.2, -0.25, 'kind', 'wave'],
];

/** Menschen. kit.pick(rnd, { kinds, poses }) wählt einen passenden Namen. */
export function createPeopleKit(F) {
  const kit = makeKit(F, defs);
  kit.kinds = Object.keys(KINDS);
  kit.posesOf = (kind) => KINDS[kind].poses.slice();
  kit.pick = (rnd, { kinds = null, poses = null } = {}) => {
    const all = kit.list('person').filter((n) => {
      const [k, p] = n.split('_');
      return (!kinds || kinds.includes(k)) && (!poses || poses.includes(p));
    });
    return all[Math.floor(rnd() * all.length)];
  };
  return kit;
}
