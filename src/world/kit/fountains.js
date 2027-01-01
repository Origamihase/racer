// Stadt-Baukasten, Teil Brunnen (#BrunnenTV): Kein Ort ohne Brunnen. Acht Arten vom Dorftrog bis zum
// Prachtbrunnen, dazu zwei besondere: der Ursprung (Augsburg, 04.05.2017) und der Schöne Brunnen (Nürnberg), der Endgegner.
// Ursprung jedes Brunnens: Mitte seiner Grundfläche, die Schauseite blickt nach +z; der Wandbrunnen lehnt mit dem
// Rücken (z = 0) an einer Wand. Stein und Figuren liegen im Eimer F, alles Wasser im Eimer W: Den bewegt allein der
// Shader (Strahlen pulsieren, Tropfen fliegen ihre Wurfparabel, Ringe laufen über die Fläche, im Regen tüpfeln
// Tropfen). Ein Brunnen kostet so zwei Draw Calls (Stein, Wasser), im verschmolzenen Ort gar keinen eigenen.
// Jede info trägt cam = { pos, look }: die Nahaufnahme aus 2–4 m in 1,2 m Höhe (Mini Adams Selfie-Kamera).
//
// Hier: der Ortsbrunnen (jeder Ort seinen eigenen) und der Baukasten mit Garten; die Arten stehen in brunnen-familie1.js
// bis brunnen-familie3.js, ihre Werkzeuge in brunnen-formen.js.
import { PAL, CITY, mix, rng, makeKit, compose, stumm, vorrechnen } from './citycore.js';
import { inHuelle } from '../../util.js';
import { pigeon, bench, flowerBed, BLOOM } from './parts.js';
import { buchs, wiese } from './blumen.js';
import { STILL_LOW } from './layout.js';
import { shieldPts } from './brunnenfiguren.js';
import { STONES, kleidKey } from './brunnenpass.js';
import { STONE, TAU, figureAt, segs, statueRecol, stoneRecol, setDeco } from './brunnen-formen.js';
import { BRUNNEN_1 } from './brunnen-familie1.js';
import { BRUNNEN_2 } from './brunnen-familie2.js';
import { BRUNNEN_3 } from './brunnen-familie3.js';
import { RINDE } from '../../curve.js';
import { buildZier, zierExtras } from './brunnen-zier.js';
import { vorbild } from './brunnen-vorbilder.js';
import { mikrofonbrunnen, sendeschilder } from './brunnen-mikrofon.js';
import { tritonFountain } from './brunnen-tritonen.js';
import { places } from '../../map/graph.js';

// Alle Arten in der Reihenfolge ihrer Anmeldung: die drei Familien (brunnen-familie*.js), dazu die Ortsbrunnen
// ('Ort:…', kit.forPlace) und die Gärten auf den Inseln ('Garten:…', kit.onIsland)
const defs = { ...BRUNNEN_1, ...BRUNNEN_2, ...BRUNNEN_3 };

// --- Ortsbrunnen: jeder Ort seinen eigenen (brunnenpass.js) -----------------------------------------------------------
// Der Brunnen seiner Art, aber im Stein der Gegend, mit der Figur des Orts obenauf oder am Rand und dem Wappenschild in
// seinen Farben. Gebaut wird er wie jede Art (einmal, im Cache des Baukastens), solange der Ort in der Welt steht.


// Wo die Figur einer Art steht, die oben keinen Platz hat: [x, y, z, Blick, Sockelhöhe] (auf dem Rand, links vorn)
const rimAt = (r, y, a = -0.8) => [Math.sin(a) * r, y, Math.cos(a) * r, a * 0.6, 0.14];
const RIM = {
  fountainFrog: rimAt(1.85, 0.7),
  fountainGoose: rimAt(1.88, 0.74, -Math.PI / 4),
  fountainFish: rimAt(1.95, 0.68),
  fountainRing: rimAt(3.14, 0.58),
  fountainObelisk: rimAt(2.83, 0.94),
  fountainDolphin: rimAt(2.74, 0.9),
  fountainSphere: rimAt(1.86, 0.49),
  fountainPilz: [-2.35, 0.6, 1.355, -0.6, 0.14],
  fountainStar: [-1.39, 0.49, 0.58, -0.7, 0.12],
  fountainLion: [-1.32, 2.03, -0.85, 0, 0.1],
  fountainWood: [1.75, 0.08, 0.8, 0.3, 0.55],
  fountainCube: [-2.0, 0.07, 1.55, -0.4, 0.55],
  fountainJets: [-2.69, 0.075, 2.61, -0.5, 0.6],
  fountainBamboo: [-1.25, 0.08, 1.3, -0.3, 0.35],
};
// Wappenschild auf der Vorderseite: [x, Mitte y, z, Höhe] (auf dem Becken bzw. am Trog); fehlt die Art, trägt es der Sockel
const CREST = {
  fountainMarket: [0, 0.68, 2.5, 0.4],
  fountainBowls: [0, 0.46, 2.7, 0.33],
  fountainGrand: [0, 0.59, 5.6, 0.31],
  fountainFrog: [0, 0.39, 2.0, 0.27],
  fountainGoose: [0, 0.42, 1.894, 0.3],
  fountainFish: [0, 0.38, 2.1, 0.27],
  fountainRing: [0, 0.32, 3.3, 0.2],
  fountainGothic: [0, 0.68, 2.772, 0.42],
  fountainObelisk: [0, 0.6, 3.0, 0.34],
  fountainDolphin: [0, 0.56, 2.9, 0.33],
  fountainTrough: [-0.45, 0.47, 0.52, 0.4],
  fountainLion: [0, 0.43, 0.23, 0.36],
  fountainCascade: [0, 0.4, 2.42, 0.38],
  fountainPump: [0, 0.33, 0.81, 0.26],
  fountainTempel: [0, 0.24, 3.0, 0.2],
};

/** Wappenschild, gespalten in den beiden Farben, mit goldenem Rand; Mitte (x, y, z), Blick ry, Höhe h. */
function crestAt(b, x, y, z, ry, h, [c0, c1]) {
  const rc = b.recol;
  b.recol = null;
  const w = h / 1.2;
  b.at(x, y + h / 2, z, ry, () => {
    b.F.extrude(shieldPts(w * 1.14, h * 1.1).map(([px, py]) => [px, py + h * 0.05]), 0, 0.02, CITY.gold);
    b.F.extrude(shieldPts(w, h), 0.02, 0.03, c0);
    if (b.lod === 0) {
      const half = shieldPts(w, h).filter(([px]) => px >= -1e-6);
      b.F.extrude([[0, 0], [0, -h], ...half.filter(([px]) => px > 1e-6)], 0.03, 0.034, c1);
    }
  });
  b.recol = rc;
}

/** Der Ortsbrunnen (Def 'Ort:…' im Baukasten): Art des Passes, umgefärbt, mit Figur, Wappen und Besonderheit. */
function* makeTownFountain(b, lod, pass) {
  const kind = pass.kind;
  const stone = STONES[pass.stone]?.hex ?? null;
  const robe = mix(pass.crest[0], 0xffffff, 0.15);
  const farbe = stone ? stoneRecol(stone) : null;
  const DECO = { fig: pass.fig, figOpt: pass.figOpt, statue: statueRecol(pass.mat, stone, robe), placed: false, form: pass.form, mosaik: pass.mosaik, farben: pass.crest, statur: pass.statur };
  b.kraft = pass.ankunft?.strahl ?? 1;
  // Dem ankommenden Wagen zugewandt (rad, nur eigene Aufbauten), und der Garten vor ihm bleibt frei (islandGarden)
  const ankunft = pass.ankunft ? { ankunft: { dreh: ((pass.extra && pass.ankunft.dreh ? pass.ankunft.dreh : 0) * Math.PI) / 180 } } : {};
  let info;
  if (pass.extra) {
    // Außerhalb eines Teils darf ein anderer Ort seine Figur samt eigener Steinfarbe bauen.
    // DECO.placed bleibt beim Brunnen, die Drehung gilt auch beim Fortsetzen und Abbrechen.
    const schritt = (fn) => {
      let ergebnis;
      b.recol = farbe;
      setDeco(DECO);
      try {
        b.at(0, 0, 0, ankunft.ankunft?.dreh ?? 0, () => { ergebnis = fn(); });
        return ergebnis;
      } finally {
        b.recol = null;
        setDeco(null);
      }
    };
    if (pass.extra === 'tritonen') info = schritt(() => tritonFountain(b, lod));
    else info = yield* inHuelle(schritt, pass.extra === 'mikrofon' ? mikrofonbrunnen(b, pass) : vorbild(b, pass));
    return { ...info, title: pass.name, place: true, ...ankunft };
  }
  b.recol = farbe;
  setDeco(DECO);
  try {
    info = defs[kind].make(b, lod);
    const rim = RIM[kind];
    if (DECO.fig && !DECO.placed && rim) {
      const [x, y, z, ry, ph] = rim;
      b.F.lathe(x, y, z, [[0.17, 0], [0.17, ph - 0.05], [0.21, ph - 0.02], [0.21, ph]], STONE, { seg: b.lod ? 8 : 12, ks: [0.85, 1, 1.05, 1.05] });
      figureAt(b, x, y + ph, z, ry, ph > 0.3 ? 0.9 : pass.real ? 1.15 : 0.82); // ein berühmter Brunnen zeigt seine Figur größer
      if (ph > 0.3 && !CREST[kind]) crestAt(b, x + Math.sin(ry) * 0.215, y + ph * 0.52, z + Math.cos(ry) * 0.215, ry, Math.min(0.3, ph * 0.6), pass.crest);
    }
    const cr = CREST[kind];
    // (am achteckigen Becken liegt die vordere Seite um cos 22,5° näher)
    if (cr) crestAt(b, cr[0], cr[1], cr[2] * (pass.form?.oct ? Math.cos(Math.PI / 8) : 1) + 0.012, 0, cr[3], pass.crest);
    // Zierden am Becken und auf dem Pflaster (brunnen-zier.js)
    buildZier(b, pass, stone);
  } finally {
    b.recol = null;
    setDeco(null);
  }
  return { ...info, title: pass.name ?? info.title, place: true, ...ankunft };
}

// Garten um einen Brunnen, der kleiner ist als seine Insel (die Insel richtet sich nach dem Platz des Orts, layout.js
// slotKind): ab min Metern Rand ein Rasenring mit Steinkante, runde Blumenbeete, Buchskugeln, Tauben und hinten Bänke
// mit Blick auf den Brunnen. Alles bleibt unter Kniehöhe, nur die Bänke stehen hinten: vom Wagen und aus den Kameras
// der Folge sieht man über den Garten auf den Brunnen.
export const GARDEN = { min: 1.1, bench: 1.7 };

/** Unter dieser Höhe (m) verdeckt schon ein Beet einen Brunnen: Vorn bleibt dann Rasen (30.12.2026, Durchsicht aller Orte). */
const NIEDRIG = 2;
/** Von dort kommt der Wagen: Winkel um den Brunnen, von weitem bis zum Halt (heading in xxl/plan.js: vorn ist +z). */
const ANFAHRT = [-0.62, 0.3];
/** Dasselbe für die Brunnen in brunnen-ankunft.js: Dort ist der ganze Bogen frei, den der Wagen bis zum Halt fährt. */
const ANFAHRT_GANZ = [-1.2, 0.3];

/** Garten im Ring von ri (Pflaster des Brunnens) bis ro (Insel), cam: Nahaufnahme des Brunnens (bleibt frei), offen: In
 * diesem Bogen bleibt der Blick aus dem Wagen auf den Brunnen frei. */
function* islandGarden(b, ri, ro, cam, seed, offen = null) {
  const { F } = b;
  const rnd = rng(seed);
  const a = ri + 0.06;
  const c = ro - 0.04;
  const edge = mix(PAL.stone, 0xffffff, 0.12);
  const lawn = mix(PAL.grass[1], PAL.grass[2], 0.6);
  // Steinkante außen, Rasen, Steinkante innen
  const seg = segs(c);
  F.lathe(0, 0, 0, [[c, 0], [c, 0.08], [c - 0.1, 0.08], [c - 0.1, 0.06]], edge, { seg, top: false, ks: [0.8, 1, 1, 0.92] });
  b.organisch(() => F.lathe(0, 0, 0, [[c - 0.1, 0.06], [a + 0.1, 0.06]], lawn, { seg, top: false, ks: [0.92, 0.92] }), RINDE);
  F.lathe(0, 0, 0, [[a + 0.1, 0.06], [a + 0.1, 0.08], [a, 0.08], [a, 0]], edge, { seg, top: false, ks: [0.92, 1, 1, 0.8] });
  const rm = (a + c) / 2;
  const rb = Math.min(0.85, (c - a) / 2 - 0.22);
  const n = Math.max(4, Math.floor((TAU * rm) / (2 * rb + 1.0)));
  // frei bleiben die Stelle der Nahaufnahme (info.cam) und die des tiefen Standbilds einer Folge (layout.js STILL_LOW)
  const low = ri + STILL_LOW.d;
  const spots = [[Math.sin(STILL_LOW.a) * low, Math.cos(STILL_LOW.a) * low]];
  if (cam) spots.push([cam.pos[0], cam.pos[2]]);
  const davor = (x, z, r) => {
    const w = Math.atan2(x, z);
    const breit = r / Math.hypot(x, z);
    return offen && w + breit > offen[0] && w - breit < offen[1];
  };
  const free = (x, z, r) => !davor(x, z, r) && spots.every(([sx, sz]) => Math.hypot(x - sx, z - sz) > r + 0.45);
  const seats = c - a >= GARDEN.bench;
  const besetzt = []; // Beete, Buchs, Bänke und Tauben: [x, z, Radius], dort wächst kein Gras
  for (let i = 0; i < n; i++) {
    if (i % 4 === 0) yield;
    const t = ((i + 0.5) / n) * TAU;
    const x = Math.sin(t) * rm;
    const z = Math.cos(t) * rm;
    const back = Math.cos(t) < -0.35;
    if (seats && back && i % 2 === 0) {
      // Bank am äußeren Rand, Sitz zum Brunnen
      bench(b, Math.sin(t) * (c - 0.42), 0.06, Math.cos(t) * (c - 0.42), t + Math.PI, { w: 1.5 });
      besetzt.push([Math.sin(t) * (c - 0.42), Math.cos(t) * (c - 0.42), 0.85]);
      continue;
    }
    if (free(x, z, rb)) {
      flowerBed(b, x, 0.05, z, rb, [BLOOM[i % 6], BLOOM[(i + 3) % 6], BLOOM[(i + 1) % 6]], i + seed);
      besetzt.push([x, z, rb]);
    }
    // Buchskugel zwischen zwei Beeten
    const t2 = t + Math.PI / n;
    const bx = Math.sin(t2) * rm;
    const bz = Math.cos(t2) * rm;
    if (free(bx, bz, 0.3)) {
      buchs(b, bx, 0.06 + 0.22, bz, 0.26 + rnd() * 0.05, mix(CITY.leafDark, CITY.leaf, rnd() * 0.5));
      besetzt.push([bx, bz, 0.12]);
    }
  }
  for (const [w, r, ry, col] of [[2.1, a + 0.35, 0.8], [-2.5, c - 0.3, 2.6, 0xb8bec6]]) {
    pigeon(b, Math.sin(w) * r, 0.06, Math.cos(w) * r, ry, col);
    besetzt.push([Math.sin(w) * r, Math.cos(w) * r, 0.2]);
  }
  wiese(b, a + 0.1, c - 0.1, 0.06, lawn, (x, z, r) => besetzt.every(([bx, bz, br]) => Math.hypot(x - bx, z - bz) > br + r), seed);
}

/**
 * Die Brunnen-Familie. Jede info trägt title (deutscher Name), size (dorf, klein, stadt, gross, extra, besonders) und cam.
 * kit.onIsland(kind, r): der Brunnen auf einer Insel vom Radius r, mit Garten, wo er kleiner ist (GARDEN) – in denselben
 * zwei Draw Calls (Stein und Garten verschmolzen).
 */
export function createFountainKit(F) {
  const kit = makeKit(F, defs);
  /** So hoch ist der Brunnen g ohne sein Wasser. */
  const hoehe = (g) => {
    let h = 0;
    for (const k of ['tint', 'fixed', 'gloss', 'roof']) {
      const P = g[k]?.attributes?.position.array ?? [];
      for (let i = 1; i < P.length; i += 3) h = Math.max(h, P[i]);
    }
    return h;
  };
  /** Baustein des Gartens um den Brunnen g (kit.geo) der Art kind auf der Insel vom Radius r; null: keiner. */
  const garten = (kind, r, g) => {
    // (make bleibt für immer in defs: Es darf nur die Maße festhalten, nicht g, sonst bleibt der ganze Brunnen im Speicher)
    const { r: ri, cam, special } = g.info;
    if (!(r - ri >= GARDEN.min) || special) return null;
    // der Garten hängt nur an der Art und den Radien (ein Ortsbrunnen teilt ihn mit seiner Art)
    const offen = g.info.ankunft ? ANFAHRT_GANZ : hoehe(g) < NIEDRIG ? ANFAHRT : null;
    const def = 'Garten:' + ri + '|' + r.toFixed(2) + '|' + kind + (offen ? '|offen' + offen[0] : '');
    defs[def] ??= {
      kind: 'garten',
      zu: true, // die Kameras der Folge stehen mitten darin
      *make(b) {
        yield* islandGarden(b, ri, r, cam, Math.round(r * 100) + ri * 10, offen);
        return { name: 'garden', kind: 'fountain' };
      },
    };
    return def;
  };
  kit.gartenName = garten;
  kit.onIsland = (kind, r, def = kind, winter = false) => {
    const g = kit.geo(def, false, winter);
    const gg = garten(kind, r, g);
    if (!gg) return kit.build(def, { winter });
    const group = compose(kit.core, [{ g }, { g: kit.geo(gg, false, winter) }]);
    for (const m of kit.extras(def)) group.add(m);
    group.name = def;
    group.userData.info = { name: kind, kind: 'fountain', ...g.info };
    return group;
  };
  /** Eigener Baustein des Ortsbrunnens nach seinem Pass (brunnenpass.js), 'Ort:…', im Festschmuck 'Ort:…:ostern'; null: der schlichte Brunnen seiner Art. */
  kit.ortsbrunnen = (pass, key) => {
    const plain = !pass.name && !pass.fig && !pass.extra && !STONES[pass.stone]?.hex && !CREST[pass.kind] && !pass.zier?.length;
    if (plain) return null;
    const def = 'Ort:' + kleidKey(key, pass);
    if (!defs[def]) {
      const base = defs[pass.kind];
      defs[def] = { kind: 'fountain', far: base.far, fade: base.fade, low: base.low, make: (b, lod) => makeTownFountain(b, lod, pass) };
      // beschriftete Zierden (Namenstafel, Schild „Kein Trinkwasser“) als eigene Meshes
      if (pass.extra === 'mikrofon') defs[def].extras = sendeschilder;
      else if (pass.zier?.some((z) => z === 'tafel' || z === 'trinkwasser')) {
        const name = places.find((p) => p.key === key)?.name ?? key;
        defs[def].extras = (k) => zierExtras(k, pass, name);
      }
    }
    return def;
  };
  /**
   * Der Hauptbrunnen eines Orts nach seinem Pass (brunnenpass.js) auf einer Insel vom Radius r: eigener Stein, eigene
   * Figur, Wappen. Er bleibt im Cache, solange ein Stück von ihm in der Welt steht (release gibt ihn wieder frei).
   */
  kit.forPlace = (pass, key, r, winter = false) => {
    const def = kit.ortsbrunnen(pass, key);
    if (!def) return kit.onIsland(pass.kind, r, pass.kind, winter);
    kit.hold(def);
    const group = kit.onIsland(pass.kind, r, def, winter);
    group.userData.info = { ...group.userData.info, name: pass.kind, def, pass };
    group.userData.unref = () => kit.unref(def);
    return group;
  };
  /**
   * Was onIsland(kind, r, def) zusammensetzt, vorab bauen, in Teilen (xxl/raten.js) und ohne Wurf aus der Zufallsfolge des
   * Spiels: Danach stellt es den Brunnen nur noch hin. Einen Ortsbrunnen (def 'Ort:…') hält so lange, wer ihn vorab baut
   * (hold, unref).
   */
  kit.vorab = function* (kind, r, def = kind, winter = false) {
    // (die Winterform entsteht aus der grünen, in einem eigenen Teil: In Bonn dauerten beide zusammen 27 ms)
    const form = function* (name) {
      const teilen = name.startsWith('Ort:') || defs[name].kind === 'garten';
      if (teilen) yield* kit.vorbauen(name);
      if (winter) {
        stumm(() => kit.geo(name));
        yield;
        if (teilen) yield* kit.vorbauen(name, false, true);
      }
      const g = stumm(() => kit.geo(name, false, winter));
      yield;
      yield* vorrechnen(g);
      return g;
    };
    const gg = garten(kind, r, yield* form(def));
    if (gg) yield* form(gg);
  };
  return kit;
}
