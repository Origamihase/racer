// Stadt-Baukasten, Teil SkylineTV-LIVE-Stadt: was nur diese Stadt hat (modellstadt-plan.js sagt, was wo steht und
// woher es kommt, die Fundstellen stehen in INSIDER.md). Hochbahn auf Stelzen, Züge, die beiden aufgeschnittenen Berge mit
// dem Schattenbahnhof und die großen Tafeln; die Szenen am Straßenrand in modellstadt-szenen.js. Wie jeder Baustein:
// make(b, lod) baut in die Eimer des Baus (citycore.js), info.schrift nennt die Tafeln des Stücks (modellstadt-schrift.js
// brett).
import { makeKit, PAL, CITY, mix, rng } from './citycore.js';
import { loft, terrain, rrect } from './wahrzeichen-formen.js';
import { BAHN, SCHILD } from './modellstadt-plan.js';
import { schriftAspekt, brett } from './modellstadt-schrift.js';
import { SZENEN_BAU } from './modellstadt-szenen.js';
import { SERVERFARM_BAU } from './modellstadt-serverfarm.js';
import { NADEL, HANG } from '../../curve.js';

// Anstrich der Hochbahn (blaugrün wie die alten Hamburger Viadukte), ihr Schotter, das helle Holz des Modellbaus
const STAHL = mix(PAL.petrol, PAL.water, 0.32);
const STAHL_HELL = mix(PAL.petrol, PAL.water, 0.5);
const SCHOTTER = mix(PAL.stone, PAL.darkMetal, 0.3);
const HOLZ = mix(PAL.wood, CITY.sand, 0.45);

const defs = {};
const def = (name, kind, o, make) => {
  defs[name] = { kind, tints: [0xffffff], far: true, ...o, make };
};

// --- Die Hochbahn auf Stelzen ------------------------------------------------------------------------------------
// Querschnitt: zwei Blechträger (Unterkante 5,5, Oberkante 7,15 m), dazwischen der Trog mit Schotter, Schwellen und Gleis
const T = { u: BAHN.y - 1.2, o: BAHN.y + 0.45, z: BAHN.halb - 0.16 };

/** Voute am Träger: Bogenblech von der Stütze (x = 0) nach +x, Oberkante bei y. */
function voute(b, x, y, z, w, h, sg) {
  const pts = [[0, 0], [sg * w, 0], [sg * w, -0.12]];
  const n = b.lod ? 3 : 6;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    pts.push([sg * (0.12 + (w - 0.12) * (1 - Math.sin(a))), -h + (h - 0.12) * Math.cos(a)]);
  }
  pts.push([0, -h]);
  b.at(x, y, z, 0, () => b.F.extrude(pts, -0.07, 0.07, STAHL));
}

/** Ein Joch bei x (quer zum Gleis): zwei genietete Stützen auf Steinsockeln, Querriegel, Kreuz dazwischen. */
function joch(b, x, { weit = 1.7, vouten = 2.4 } = {}) {
  const { F } = b;
  const nah = !b.lod;
  for (const s of [-1, 1]) {
    const z = s * weit;
    F.frust(x, 0, z, 1.15, 1.15, 0.86, 0.86, 0.62, PAL.stone, { skip: 'b' });
    if (nah) {
      F.box(x, 0.62, z, 0.62, 0.08, 0.62, STAHL, { skip: 'b' });
      // I-Profil: zwei Flansche und ein Steg, dazu das Kopfstück
      F.box(x - 0.17, 0.7, z, 0.07, T.u - 1.0, 0.44, STAHL, { skip: 'tb' });
      F.box(x + 0.17, 0.7, z, 0.07, T.u - 1.0, 0.44, STAHL, { skip: 'tb' });
      F.box(x, 0.7, z, 0.28, T.u - 1.0, 0.1, STAHL_HELL, { skip: 'tblr' });
      for (let y = 1.5; y < 4.6; y += 0.95) F.box(x, y, z, 0.3, 0.07, 0.4, STAHL, { skip: 'lr' });
    } else F.box(x, 0.62, z, 0.42, T.u - 0.9, 0.44, STAHL, { skip: 'tb' });
    voute(b, x + 0.2, T.u, s * T.z, vouten, 1.35, 1);
    voute(b, x - 0.2, T.u, s * T.z, vouten, 1.35, -1);
  }
  F.box(x, T.u - 0.42, 0, 0.44, 0.42, 2 * T.z + 0.3, STAHL, { skip: nah ? '' : 'b' });
  if (nah) {
    F.rod([x, 1.1, -weit + 0.1], [x, T.u - 0.5, weit - 0.1], 0.05, STAHL_HELL, { seg: 5 });
    F.rod([x, 1.1, weit - 0.1], [x, T.u - 0.5, -weit + 0.1], 0.05, STAHL_HELL, { seg: 5 });
    F.box(x, 0.95, 0, 0.12, 0.14, 2 * weit - 0.3, STAHL, { skip: 'fk' });
  }
}

/**
 * Gerades Stück Träger von x0 bis x1 (ohne Stützen), Gleis obendrauf; die Stirnseiten bleiben offen (dort schließt das
 * nächste Stück an oder der Tunnel). In Abschnitten: So biegt sich ein langer Träger mit der Straße.
 */
function traeger(b, x0, x1) {
  const { F } = b;
  const L = x1 - x0;
  const xm = (x0 + x1) / 2;
  const nah = !b.lod;
  const n = Math.max(1, Math.round(L / (nah ? 4 : 12)));
  const w = L / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    for (const s of [-1, 1]) {
      const z = s * T.z;
      F.box(x, T.u, z, w, T.o - T.u, 0.14, STAHL, { skip: nah ? 'lrtb' : 'lrb' });
      if (nah) {
        F.box(x, T.o, z, w, 0.09, 0.4, STAHL_HELL, { skip: 'lr' });
        F.box(x, T.u - 0.09, z, w, 0.09, 0.4, STAHL_HELL, { skip: 'lr' });
      }
    }
    F.box(x, T.u + 0.3, 0, w, 0.22, 2 * T.z - 0.14, STAHL, { skip: 'lrfk', k: 0.92 });
    F.frust(x, T.u + 0.52, 0, w, 3.9, w, 3.0, 0.42, SCHOTTER, { skip: 'lrb' });
  }
  if (!nah) {
    for (const s of [-1, 1]) F.box(xm, BAHN.y - 0.2, s * 0.75, L, 0.2, 0.12, PAL.steel, { skip: 'lrb' });
    return;
  }
  // Steifen an den Trägern (innen und außen dieselben), Querrippen darunter, Schwellen, Schienen, Geländer
  const m = Math.round(L / 2);
  for (let i = 0; i < m; i++) {
    const x = x0 + ((i + 0.5) / m) * L;
    for (const s of [-1, 1]) F.box(x, T.u, s * (T.z + 0.12), 0.09, T.o - T.u, 0.12, STAHL_HELL, { skip: 'tb' + (s > 0 ? 'k' : 'f') });
    if (i % 2 === 0) F.box(x + L / m / 2, T.u + 0.02, 0, 0.14, 0.28, 2 * T.z - 0.14, STAHL_HELL, { skip: 'tfk' });
  }
  const k = Math.round(L / 1.2);
  for (let i = 0; i < k; i++) F.box(x0 + ((i + 0.5) / k) * L, BAHN.y - 0.27, 0, 0.26, 0.12, 2.5, CITY.woodDark, { skip: 'b' });
  for (const s of [-1, 1]) {
    F.box(xm, BAHN.y - 0.16, s * 0.75, L, 0.16, 0.09, PAL.steel, { skip: 'lrb' });
    const z = s * (T.z + 0.02);
    const p = Math.round(L / 3);
    for (let i = 0; i < p; i++) F.box(x0 + ((i + 0.5) / p) * L, T.o + 0.09, z, 0.07, 0.86, 0.07, STAHL, { skip: 'b' });
    for (const y of [0.5, 0.92]) F.box(xm, T.o + 0.09 + y, z, L, 0.055, 0.055, STAHL_HELL, { skip: 'lr' });
  }
}

// (w mit den Vouten des Jochs, die unter das Feld davor greifen)
const FELD_INFO = { w: BAHN.feld + 5.2, d: 2 * BAHN.halb + 0.2, h: T.o + 1.05 };
def('msFeld', 'bahn', {}, (b) => {
  joch(b, -BAHN.feld / 2);
  traeger(b, -BAHN.feld / 2, BAHN.feld / 2);
  return FELD_INFO;
});
def('msJoch', 'bahn', {}, (b) => {
  joch(b, 0);
  return { w: 5.4, d: FELD_INFO.d, h: T.u };
});
// Viertelbogen um den Ursprung: vom Punkt (0, r) auf +z zum Punkt (−r, 0) auf −x
def('msBogen', 'bahn', {}, (b) => {
  const { F } = b;
  const nah = !b.lod;
  const R = BAHN.r;
  const o = { a0: -Math.PI / 2, a1: 0, seg: nah ? 14 : 6, top: false };
  const ring = (r0, r1, y0, y1, col, opt) => F.lathe(0, 0, 0, [[r1, y0], [r1, y1], [r0, y1], [r0, y0], [r1, y0]], col, { ...o, ...opt });
  for (const s of [-1, 1]) {
    const r = R + s * T.z;
    ring(r - 0.07, r + 0.07, T.u, T.o, STAHL);
    if (nah) {
      ring(r - 0.2, r + 0.2, T.o, T.o + 0.09, STAHL_HELL);
      ring(r - 0.2, r + 0.2, T.u - 0.09, T.u, STAHL_HELL);
      for (const y of [0.59, 1.01]) ring(r - 0.0275, r + 0.0275, T.o + y, T.o + y + 0.055, STAHL_HELL);
    }
    ring(R + s * 0.75 - 0.045, R + s * 0.75 + 0.045, BAHN.y - 0.16, BAHN.y, PAL.steel);
  }
  ring(R - T.z + 0.07, R + T.z - 0.07, T.u + 0.3, T.u + 0.52, STAHL, { k: 0.92 });
  F.lathe(0, 0, 0, [[R + 1.95, T.u + 0.52], [R + 1.5, T.u + 0.94], [R - 1.5, T.u + 0.94], [R - 1.95, T.u + 0.52]], SCHOTTER, o);
  const L = (Math.PI / 2) * R;
  const am = (s, fn) => {
    const a = s / R;
    b.at(-R * Math.sin(a), 0, R * Math.cos(a), Math.PI - a, () => fn(a));
  };
  for (const f of [1 / 3, 2 / 3]) am(L * f, () => joch(b, 0, { vouten: 1.5 }));
  if (nah) {
    const k = Math.round(L / 1.2);
    for (let i = 0; i < k; i++) am(((i + 0.5) / k) * L, () => F.box(0, BAHN.y - 0.27, 0, 0.26, 0.12, 2.5, CITY.woodDark, { skip: 'b' }));
    const m = Math.round(L / 2);
    for (let i = 0; i < m; i++) {
      am(((i + 0.5) / m) * L, () => {
        for (const s of [-1, 1]) {
          F.box(0, T.u, s * (T.z + 0.12), 0.09, T.o - T.u, 0.12, STAHL_HELL, { skip: 'tb' });
          if (i % 2) F.box(0, T.o + 0.09, s * T.z, 0.07, 0.86, 0.07, STAHL, { skip: 'b' });
        }
        if (i % 2 === 0) F.box(0, T.u + 0.02, 0, 0.14, 0.28, 2 * T.z - 0.14, STAHL_HELL, { skip: 'tfk' });
      });
    }
  }
  return { w: 2 * (R + BAHN.halb), d: 2 * (R + BAHN.halb), h: FELD_INFO.h };
});
// Über die Straße: x wie in der Welt (Ursprung auf x = 0), die Joche stehen hinter den Gehwegen; rechts liegt der Träger
// ein Stück weit im Tunnelmund auf
const QUER = { x0: BAHN.x + BAHN.r, x1: BAHN.tunnel + 2.2, joche: [-2.7, 17.6] };
def('msBruecke', 'bahn', {}, (b) => {
  for (const x of QUER.joche) joch(b, x, { vouten: 2.6 });
  traeger(b, QUER.x0, QUER.x1);
  return { w: 2 * QUER.x1, d: FELD_INFO.d, h: FELD_INFO.h };
});

// --- Die großen Tafeln an den beiden Brücken ---------------------------------------------------------------------
const TAFEL = { w: 19.4, x: (QUER.joche[0] + QUER.joche[1]) / 2, y: 6.55, z: BAHN.halb + 0.34 };
function brueckentafel(b, key) {
  const { F } = b;
  const { w, x, y, z } = TAFEL;
  const h = w / schriftAspekt(key);
  const s = brett(b, key, x, y, z, w, { rand: PAL.darkMetal, tief: 0.16, luft: 0.09 });
  // Halterungen zum Träger, oben fünf Lampen, die die Tafel anstrahlen
  for (let i = 0; i < 6; i++) F.box(x - w / 2 + ((i + 0.5) / 6) * w, y - 0.5, z - 0.3, 0.12, 0.9, 0.34, STAHL, { skip: 'fk' });
  for (let i = 0; i < 5; i++) {
    const lx = x - w / 2 + ((i + 0.5) / 5) * w;
    if (!b.lod) F.rod([lx, y + h / 2 + 0.05, z - 0.08], [lx, y + h / 2 + 0.42, z + 0.42], 0.03, PAL.darkMetal, { seg: 5 });
    b.xf([lx, y + h / 2 + 0.42, z + 0.46], [0.75, 0, 0], 1, () => {
      const seg = b.lod ? 5 : 8;
      F.lathe(0, 0, 0, [[0.2, -0.12], [0.08, 0.06], [0, 0.08]], PAL.darkMetal, { seg, top: false });
      // (das Licht füllt den Schirm bis an den Rand und schaut heraus: disc zeigt nach +z)
      b.xf([0, -0.12, 0], [Math.PI / 2, 0, 0], 1, () => b.L.disc(0, 0, 0, 0.2, PAL.haze, { seg }));
    });
  }
  return { w: 2 * (x + w / 2), d: 2 * z + 0.4, h: y + h / 2 + 0.6, schrift: [s] };
}
def('msTafelAnfang', 'bahn', {}, (b) => brueckentafel(b, 'anfang'));
def('msTafelEnde', 'bahn', {}, (b) => brueckentafel(b, 'ende'));

// --- Straßenschilder und Wegweiser --------------------------------------------------------------------------------
// Pfosten am Haus (Ursprung), der Arm ragt über den Gehweg zur Straße: +z zeigt zur Straße (beide Seiten), die Tafel steht
// quer zur Straße. Beidseitig beschriftet; welche Straße, sagt der Plan (it.strasse)
def('msSchild', 'sign', { fade: 3 }, (b) => {
  const { F } = b;
  const { w, h, y } = SCHILD;
  const pf = mix(PAL.darkMetal, PAL.steel, 0.25);
  F.cyl(0, 0, 0, 0.055, 0.05, y + h / 2 + 0.16, pf, { seg: b.lod ? 5 : 8 });
  if (!b.lod) {
    F.cyl(0, 0, 0, 0.11, 0.09, 0.16, pf, { seg: 8 });
    F.ball(0, y + h / 2 + 0.2, 0, 0.09, PAL.gold, { ws: 8, hs: 5 });
    F.rod([0, y + h / 2 + 0.08, 0], [0, y + h / 2 + 0.08, 0.2 + w], 0.028, pf, { seg: 6, caps: 'end' });
    for (const z of [0.5, w - 0.1]) F.rod([0, y + h / 2 + 0.08, z], [0, y + h / 2, z], 0.018, pf, { seg: 5 });
  }
  F.box(0, y - h / 2 - 0.03, 0.2 + w / 2, 0.06, h + 0.06, w + 0.06, PAL.steel);
  F.box(0, y - h / 2 - 0.03 - 0.25, 0.2 + w / 2, 0.05, 0.25, 2.06, PAL.steel, { skip: 't' });
  // (arm: So weit ragt es über den Gehweg, darunter ist frei)
  return { w: 0.22, d: 0.22, h: y + h / 2 + 0.3, arm: 0.23 + w };
});
/** Die Schriftfelder eines Straßenschilds: Name und Nummer, vorn und hinten. ry wie das Stück. */
export function schildSchrift(k) {
  const { w, h, y } = SCHILD;
  const out = [];
  for (const s of [-1, 1]) {
    out.push({ key: 'strasse' + k, x: s * 0.045, y, z: 0.2 + w / 2, ry: (s * Math.PI) / 2, w });
    out.push({ key: 'nummer' + k, x: s * 0.04, y: y - h / 2 - 0.16, z: 0.2 + w / 2, ry: (s * Math.PI) / 2, w: 2 });
  }
  return out;
}
// „Zahlreiche Wegweiser weisen den Weg zum nächsten Wegweiser“: Tafel quer zur Straße, der Pfeil zeigt schräg über sie
function wegweiser(b, key) {
  const { F } = b;
  F.cyl(0, 0, 0, 0.06, 0.055, 3.1, PAL.steel, { seg: b.lod ? 5 : 8 });
  if (!b.lod) F.ball(0, 3.12, 0, 0.075, PAL.steel, { ws: 6, hs: 4 });
  const w = 2.6;
  const h = w / schriftAspekt(key);
  // die Tafel hängt vor dem Pfosten
  F.box(0, 2.66 - h / 2 - 0.03, 0.1, w + 0.06, h + 0.06, 0.07, PAL.darkMetal);
  return { w: 0.24, d: 0.24, h: 3.2, schrift: [{ key, x: 0, y: 2.66, z: 0.15, ry: 0, w }] };
}
def('msWegweiserR', 'sign', { fade: 3 }, (b) => wegweiser(b, 'wegweiserR'));
def('msWegweiserL', 'sign', { fade: 3 }, (b) => wegweiser(b, 'wegweiserL'));

// --- Züge ---------------------------------------------------------------------------------------------------------
// +x zeigt nach vorn, Ursprung in der Mitte auf der Schienenoberkante. Querschnitt [z, y]: senkrechte Wände (darauf liegen
// Fensterband und Schriftband), oben und unten gerundet
const ZUG = { halb: 1.36, u: 0.42, o: 3.45, fenster: [1.72, 2.62], band: [1.2, 1.5] };
const QUERSCHNITT = [
  [-1.12, 0.42], [1.12, 0.42], [1.36, 0.72], [1.36, 2.75], [1.24, 3.1], [0.9, 3.36], [0.3, 3.45],
  [-0.3, 3.45], [-0.9, 3.36], [-1.24, 3.1], [-1.36, 2.75], [-1.36, 0.72],
];
/** Körper längs x aus Querschnitten: ringe = [[x, sz, y0, y1], …] (Breite ×sz, Höhe auf y0 … y1 gestaucht). */
function zugkoerper(b, ringe, farbe, { hinten = false, vorn = false } = {}) {
  // loft zieht nach +y: eine Drehung um z um −90° legt +y nach vorn (+x), sein x zeigt dann nach unten
  b.xf([0, 0, 0], [0, 0, -Math.PI / 2], 1, () => {
    loft(b.F, ringe.map(([x, sz, y0, y1]) => [QUERSCHNITT.map(([z, y]) => [-(y0 + ((y - ZUG.u) / (ZUG.o - ZUG.u)) * (y1 - y0)), z * sz]), x]), farbe, { smooth: 0.72, top: vorn, bottom: hinten });
  });
}
/** Drehgestell bei x; offen: Der Wagenboden liegt höher, man sieht von oben hinein. */
function drehgestell(b, x, offen = false) {
  const { F } = b;
  F.box(x, 0.3, 0, 2.5, 0.34, 2.0, PAL.darkMetal, { skip: offen ? '' : 't' });
  if (b.lod) return;
  for (const dx of [-0.85, 0.85]) for (const s of [-1, 1]) {
    b.xf([x + dx, 0.42, s * 0.78], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, -0.07, 0, 0.42, 0.42, 0.14, CITY.ink, { seg: 12, bottom: true }));
  }
}
/** Seitenteile eines Wagens: Fenster, Türen, Zierband; schrift und ziel: wo der Name auf dem Band und das Zugziel im Fenster stehen (x). */
function zugseiten(b, x0, x1, farbe, { tueren = [], schrift = 0, ziel = 0 } = {}) {
  const { G } = b;
  const out = [];
  const glas = mix(PAL.glassDark, PAL.ink, 0.3);
  for (const s of [1, -1]) {
    b.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      const [a, e] = s > 0 ? [x0, x1] : [-x1, -x0];
      const z = ZUG.halb;
      const xm = (a + e) / 2;
      // Fensterband mit Stegen
      G.rect(xm, ZUG.fenster[0], z + 0.012, e - a, ZUG.fenster[1] - ZUG.fenster[0], glas, { g: [1.25, 0.75], licht: true });
      if (!b.lod) {
        const n = Math.round((e - a) / 1.5);
        for (let i = 0; i <= n; i++) G.rect(a + (i / n) * (e - a), ZUG.fenster[0], z + 0.02, 0.12, ZUG.fenster[1] - ZUG.fenster[0], farbe.wagen);
      }
      G.rect(xm, ZUG.band[0], z + 0.014, e - a, ZUG.band[1] - ZUG.band[0], farbe.band);
      for (const t of tueren) {
        const x = s * t;
        G.rect(x, 0.62, z + 0.03, 1.15, 2.12, farbe.band);
        for (const dx of [-0.28, 0.28]) G.rect(x + dx, 1.5, z + 0.042, 0.42, 1.0, glas, { licht: true });
        if (!b.lod) G.rect(x, 0.62, z + 0.045, 0.04, 2.12, PAL.ink);
      }
    });
    const ry = s > 0 ? 0 : Math.PI;
    out.push({ key: 'zugseite', x: schrift, y: (ZUG.band[0] + ZUG.band[1]) / 2, z: s * (ZUG.halb + 0.035), ry, w: 4.35 });
    out.push({ key: 'zugziel', x: ziel, y: ZUG.fenster[1] - 0.17, z: s * (ZUG.halb + 0.035), ry, w: 1.9 });
  }
  return out;
}
const ZUGFARBE = { wagen: PAL.chalk, band: PAL.red };
// Die Nase, x Meter ab ihrem Anfang: so breit (Anteil), so tief und so hoch ist der Zug dort noch
const NASE = {
  l: 3.4,
  breit: (x) => 0.42 + 0.58 * (1 - (x / 3.4) ** 3.2) ** 0.55,
  unten: (x) => ZUG.u + 0.3 * (x / 3.4) ** 5,
  oben: (x) => 1.2 + (ZUG.o - 1.2) * (1 - (x / 3.4) ** 2.2) ** 0.75,
};
/** Punkt auf der Nase: k geht um QUERSCHNITT herum (auch zwischen zwei Ecken). */
function nasenpunkt(x, k) {
  const n = QUERSCHNITT.length;
  const [i, t] = [Math.floor(k), k - Math.floor(k)];
  const [p, q] = [QUERSCHNITT[((i % n) + n) % n], QUERSCHNITT[(((i + 1) % n) + n) % n]];
  const [u, o] = [NASE.unten(x), NASE.oben(x)];
  const y = p[1] + (q[1] - p[1]) * t;
  return [x, u + ((y - ZUG.u) / (ZUG.o - ZUG.u)) * (o - u), (p[0] + (q[0] - p[0]) * t) * NASE.breit(x)];
}
/** Stück der Nase: Ringe xs, Ecken ks (wie in QUERSCHNITT, ganze Zahlen: so liegt alles aufeinander); dy: so weit davor. */
function nasenhaut(part, x0, xs, ks, dy, col, o) {
  const n = ks.length;
  const P = [];
  const N = [];
  const I = [];
  xs.forEach((x, r) => {
    ks.forEach((k, j) => {
      const p = nasenpunkt(x, k);
      // Normale aus den Nachbarn: glatt über die Ringe und um den Querschnitt
      const [a, b] = [nasenpunkt(Math.max(0, x - 0.04), k), nasenpunkt(Math.min(NASE.l - 1e-4, x + 0.04), k)];
      const [c, d] = [nasenpunkt(x, k - 0.5), nasenpunkt(x, k + 0.5)];
      const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const [vx, vy, vz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      const m = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = Math.hypot(...m) || 1;
      N.push(m[0] / l, m[1] / l, m[2] / l);
      P.push(x0 + p[0] + (m[0] / l) * dy, p[1] + (m[1] / l) * dy, p[2] + (m[2] / l) * dy);
      if (r && j) {
        const [f, g] = [(r - 1) * n + j, r * n + j];
        I.push(f - 1, g, f, f - 1, g - 1, g);
      }
    });
  });
  part.mesh(P, N, I, col, o);
}
/**
 * Kopf eines Zugs von x0 (hinten) bis x1 (Nase vorn), mit Frontscheibe und den beiden runden „Eisenbahnaugen“ (Hamburg
 * 4:09:24: „Das lässt meine kleinen Eisenbahnaugen glühen“). augen: ihr Licht; null: Er schläft, die Lider sind zu.
 */
function zugkopf(b, x0, x1, farbe, augen = PAL.haze) {
  const { F, G, L } = b;
  const nah = !b.lod;
  const N = x1 - NASE.l; // hier beginnt die Nase
  zugkoerper(b, [[x0, 1, ZUG.u, ZUG.o], [N, 1, ZUG.u, ZUG.o]], farbe.wagen, { hinten: true });
  const xs = nah ? [0, 0.5, 1, 1.45, 1.85, 2.2, 2.5, 2.76, 2.98, 3.15, 3.28, 3.36, NASE.l - 1e-4] : [0, 1.2, 2.2, 2.9, 3.28, NASE.l - 1e-4];
  nasenhaut(F, N, xs, [...QUERSCHNITT.keys(), QUERSCHNITT.length], 0, farbe.wagen);
  // die Schnauze vorn zu
  const vorn = QUERSCHNITT.map((_, k) => [N + NASE.l, ...nasenpunkt(NASE.l - 1e-4, k).slice(1)]);
  for (let k = 1; k + 1 < vorn.length; k++) F.tri(vorn[0], vorn[k + 1], vorn[k], farbe.wagen);
  // Frontscheibe: liegt oben auf der Haut
  nasenhaut(G, N, nah ? xs.slice(2, 8) : xs.slice(1, 4), [4, 5, 6, 7, 8, 9], 0.02, mix(PAL.glassDark, PAL.ink, 0.55), { g: [1.3, 0.8], licht: true });
  // das Band läuft an der Nase spitz aus, hinter der Schnauze
  const band = nah ? [0, 0.5, 1, 1.45, 1.85, 2.2, 2.5, 2.8] : [0, 1.2, 2.2, 2.8];
  const ym = (ZUG.band[0] + ZUG.band[1]) / 2;
  for (const s of [-1, 1]) {
    const rand = (x) => {
      const h = ((ZUG.band[1] - ZUG.band[0]) / 2) * Math.min(1, (2.8 - x) / 1.3);
      const z = s * (ZUG.halb * NASE.breit(x) + 0.014);
      return [[N + x, ym - h, z], [N + x, ym + h, z]];
    };
    for (let i = 0; i + 1 < band.length; i++) {
      const [[a, d], [c, e]] = s > 0 ? [rand(band[i]), rand(band[i + 1])] : [rand(band[i + 1]), rand(band[i])];
      F.quad(a, c, e, d, farbe.band);
    }
    b.xf([N + NASE.l - 0.32, 1.2, s * 0.62], [0, Math.PI / 2 - s * 0.2, 0], 1, () => {
      // Gehäuse, Ring und Licht schauen nach +z; schläft er, sind es die Lider mit ihrem Wimpernbogen
      const seg = nah ? 16 : 8;
      b.xf([0, 0, 0], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.27, 0.27, 0.44, augen ? PAL.darkMetal : mix(farbe.wagen, PAL.ink, 0.12), { seg, top: true }));
      if (augen) L.disc(0, 0, 0.452, 0.205, augen, { seg });
      else if (nah) {
        const bogen = (i, r) => [Math.cos(Math.PI * (1.12 + 0.152 * i)) * r, 0.05 + Math.sin(Math.PI * (1.12 + 0.152 * i)) * r, 0.452];
        for (let i = 0; i < 5; i++) F.quad(bogen(i, 0.185), bogen(i + 1, 0.185), bogen(i + 1, 0.145), bogen(i, 0.145), PAL.ink);
      }
    });
  }
}
const WAGEN = 12;
// der erste und der letzte Wagen: vorn weißes Licht, am Schluss rotes
for (const [name, augen] of [['msZugKopf', PAL.haze], ['msZugSchluss', PAL.red]]) {
  def(name, 'bahn', { fade: 0.2, low: 1 }, (b) => {
    zugkopf(b, -WAGEN / 2, WAGEN / 2, ZUGFARBE, augen);
    const s = zugseiten(b, -WAGEN / 2 + 0.25, WAGEN / 2 - 3.6, ZUGFARBE, { tueren: [-WAGEN / 2 + 1.2], schrift: -0.7, ziel: -2.6 });
    drehgestell(b, -4);
    drehgestell(b, 2.2);
    return { w: WAGEN, d: 2.8, h: ZUG.o, schrift: s };
  });
}
def('msZugWagen', 'bahn', { fade: 0.2, low: 1 }, (b) => {
  zugkoerper(b, [[-WAGEN / 2, 1, ZUG.u, ZUG.o], [WAGEN / 2, 1, ZUG.u, ZUG.o]], ZUGFARBE.wagen, { hinten: true, vorn: true });
  const s = zugseiten(b, -WAGEN / 2 + 0.25, WAGEN / 2 - 0.25, ZUGFARBE, { tueren: [-3.9, 3.9] });
  drehgestell(b, -4);
  drehgestell(b, 4);
  return { w: WAGEN, d: 2.8, h: ZUG.o, schrift: s };
});
// Flachwagen: seine Ladung sind Papphaufen (street.js papphaufen, gesetzt in modellstadt-leben.js)
def('msZugFlach', 'bahn', { fade: 0.2, low: 1 }, (b) => {
  const { F } = b;
  F.box(0, 0.78, 0, 10, 0.3, 2.7, PAL.darkMetal);
  F.box(0, 1.08, 0, 9.9, 0.08, 2.6, HOLZ);
  for (const s of [-1, 1]) for (let x = -4.4; x <= 4.5; x += 2.2) F.box(x, 0.9, s * 1.36, 0.1, 0.8, 0.08, PAL.red);
  drehgestell(b, -3.4, true);
  drehgestell(b, 3.4, true);
  return { w: 10, d: 2.8, h: 1.7 };
});

// --- Der Berg mit dem Schattenbahnhof ------------------------------------------------------------------------------
// Ursprung am Tunnelmund (x wie in der Welt nach rechts, +z dem Wagen entgegen). Vorn ist der Berg aufgeschnitten wie ein
// Modell am Anlagenrand: Gras, Gips, Fliegengitter, Holzspanten, dahinter die Regale mit den ruhenden Zügen
const BERG = { vorn: 12, hinten: -23, breit: 42, h: 16 };
const berghoehe = (x, z) => {
  const r = ((x - 14) / 28) ** 2 + ((z + 2) / 21) ** 2;
  return r >= 1 ? 0 : BERG.h * (1 - r) ** 0.8;
};
/** Streifen unter der Schnittkante des Bergs in der Ebene z, von o0 bis o1 Meter unter dem Gras, zwischen xa und xb. */
function schnitt(b, z, o0, o1, col, xa = 0, xb = BERG.breit, opt) {
  const n = b.lod ? 10 : 24;
  const y = (x, o) => Math.max(0, berghoehe(x, BERG.vorn) - o);
  for (let i = 0; i < n; i++) {
    const x0 = xa + ((xb - xa) * i) / n;
    const x1 = xa + ((xb - xa) * (i + 1)) / n;
    if (y(x0, o0) < 0.01 && y(x1, o0) < 0.01) continue;
    b.F.quad([x0, y(x0, o1), z], [x1, y(x1, o1), z], [x1, y(x1, o0), z], [x0, y(x0, o0), z], col, opt);
  }
}
const RUHEZUEGE = [
  { wagen: PAL.chalk, band: PAL.red }, { wagen: PAL.gold, band: PAL.signBlue }, { wagen: PAL.awning[1], band: PAL.chalk },
  { wagen: PAL.red, band: PAL.chalk }, { wagen: PAL.awning[2], band: PAL.chalk }, { wagen: PAL.chalk, band: PAL.signBlue },
  { wagen: PAL.orange, band: PAL.chalk }, { wagen: PAL.chalk, band: PAL.signGreen },
];
function berg(b, offen) {
  const { F } = b;
  const nah = !b.lod;
  const schrift = [];
  const { vorn, hinten, breit } = BERG;
  const xs = Array.from({ length: nah ? 19 : 11 }, (_, i) => (i / (nah ? 18 : 10)) * breit);
  const zs = Array.from({ length: nah ? 15 : 9 }, (_, i) => vorn + (i / (nah ? 14 : 8)) * (hinten - vorn));
  const gras = [PAL.grass[1], PAL.grass[0], mix(PAL.grass[1], PAL.grass[2], 0.6)];
  b.organisch(() => terrain(b, xs, zs, berghoehe,
    (x, z) => gras[Math.floor(Math.abs(Math.sin(x * 1.7 + z * 2.3) * 2.99))],
    (x, z) => 0.97 + 0.06 * Math.sin(x * 0.4 + z * 0.3), { closed: ['front', 'left'] }), HANG);
  // Tannen und Büsche auf dem Berg
  const rnd = rng(offen ? 41 : 43);
  for (const [x, z, s] of [[33, -6, 1], [29, -14, 0.8], [20, -15, 0.9], [8, -13, 0.75], [35, 3, 0.7], [24, 2, 0.85], [6, 3, 0.7], [14, -3, 0.95]]) {
    const y = berghoehe(x, z) - 0.25;
    const h = 6.2 * s;
    const c = PAL.conifer[Math.floor(rnd() * 2)];
    b.organisch(() => {
      F.cyl(x, y, z, 0.24, 0.18, 1.2, PAL.trunk, { seg: 6, top: false });
      const n = nah ? 4 : 2;
      for (let i = 0; i < n; i++) F.lathe(x, y + 0.8 + (i / n) * h * 0.78, z, [[(1.9 - i * (1.3 / n)) * s, 0], [0.05, (h * 1.15) / n + 0.5]], c, { seg: nah ? 9 : 6, top: false, bottom: true, g: [0.82, 1.1] });
    }, NADEL);
  }
  // Seite zur Straße: Stützmauer mit dem Tunnelportal; b.at dreht die xy-Ebene des Umrisses auf die Ebene x = 0
  // (sie endet 2 cm hinter der Schnittfläche: Mit ihr in einer Ebene flimmerten Stein und Holz ineinander)
  b.at(0, 0, 0, -Math.PI / 2, () => {
    const n = nah ? 20 : 10;
    const ende = vorn - 0.02;
    const rand = [];
    for (let i = 0; i <= n; i++) {
      const z = hinten + ((ende - hinten) * i) / n;
      const h = berghoehe(0, z);
      if (h > 0.05) rand.push([z, h + 0.28]);
    }
    const pts = [[rand[0][0], 0], [ende, 0], ...rand.reverse()];
    const tor = [[-2.75, 5.3], [2.75, 5.3], [2.75, 9.4]];
    const k = nah ? 8 : 4;
    for (let i = 1; i < k; i++) tor.push([Math.cos((i / k) * Math.PI) * 2.75, 9.4 + Math.sin((i / k) * Math.PI) * 1.9]);
    tor.push([-2.75, 9.4]);
    const stein = mix(PAL.stone, CITY.redStone, 0.25);
    F.extrude(pts, -0.5, 0.35, stein, { holes: [tor], g: [0.86, 1.04] });
    // Bogensteine um den Tunnelmund und ein paar Quader in der Mauer
    const m = nah ? 13 : 7;
    for (let i = 0; i < m; i++) {
      const a = ((i + 0.5) / m) * Math.PI;
      b.xf([Math.cos(a) * 3.12, 9.4 + Math.sin(a) * 2.28, 0.35], [0, 0, a - Math.PI / 2], 1, () => F.box(0, -0.4, 0.09, 0.66, 0.8, 0.2, i === (m - 1) / 2 ? PAL.stone : mix(PAL.stone, PAL.chalk, 0.4), { skip: 'k' }));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) F.box(s * 3.14, 5.3 + i * 0.82, 0.44, i % 2 ? 0.66 : 0.9, 0.8, 0.2, mix(PAL.stone, PAL.chalk, 0.4), { skip: 'k' });
    if (nah) {
      const da = []; // [z, y, Breite] der Quader, die schon liegen: Zwei übereinander flimmern
      for (let i = 0; i < 46; i++) {
        const z = hinten + 3 + rnd() * (vorn - hinten - 4);
        const y = rnd() * 11;
        if (y + 0.9 > berghoehe(0, z) || (Math.abs(z) < 4.2 && y > 4.2)) continue;
        const w = 0.9 + rnd() * 0.7;
        const farbe = mix(stein, rnd() < 0.5 ? PAL.chalk : PAL.granite, 0.25);
        if (da.some(([z1, y1, w1]) => Math.abs(z - z1) < (w + w1) / 2 && Math.abs(y - y1) < 0.42)) continue;
        da.push([z, y, w]);
        F.rect(z, y, 0.362, w, 0.42, farbe);
      }
    }
  });
  // Tunnelröhre: innen dunkel, nach 14 m zu (die Wagen verschwinden dahinter); sie beginnt hinter der Mauer (0,5)
  const D = PAL.ink;
  F.quad([0.5, 5.3, -2.75], [14, 5.3, -2.75], [14, 11.3, -2.75], [0.5, 11.3, -2.75], D, { flat: true });
  F.quad([14, 5.3, 2.75], [0.5, 5.3, 2.75], [0.5, 11.3, 2.75], [14, 11.3, 2.75], D, { flat: true });
  F.quad([14, 5.3, -2.75], [14, 5.3, 2.75], [14, 11.3, 2.75], [14, 11.3, -2.75], D, { flat: true });
  F.quad([0.5, 11.3, -2.75], [14, 11.3, -2.75], [14, 11.3, 2.75], [0.5, 11.3, 2.75], D, { flat: true });
  F.quad([0.5, 5.3, 2.75], [14, 5.3, 2.75], [14, 5.3, -2.75], [0.5, 5.3, -2.75], D, { flat: true });
  if (!offen) {
    schnitt(b, vorn, 0, 20, mix(PAL.stone, CITY.redStone, 0.25));
    return { w: 2 * breit, d: 46, h: BERG.h + 6 };
  }
  // Schnittkante: Grasnarbe, Gips, Fliegengitter, Holz
  const zf = vorn;
  schnitt(b, zf + 0.02, 0, 0.3, PAL.grass[2]);
  schnitt(b, zf + 0.02, 0.3, 0.85, PAL.chalk);
  // (das Gitter reicht ein Stück vor die Platte: Bündig sähe man schräg von der Seite durch den Spalt)
  schnitt(b, zf + 0.02, 0.85, 1.4, PAL.steel);
  // Platte des Anlagenrands mit den beiden Regalen
  const n = nah ? 24 : 10;
  const pts = [[0, 0]];
  const oben = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * breit;
    const y = berghoehe(x, vorn) - 1.1;
    if (y > 0.05) oben.push([x, y]);
  }
  pts.push([oben[oben.length - 1][0] + 0.8, 0], ...oben.reverse());
  const loch = (x0, x1, y0, y1) => {
    const e = nah ? 3 : 1;
    return rrect(x1 - x0, y1 - y0, 0.5, e, (x0 + x1) / 2, (y0 + y1) / 2);
  };
  const U = { x0: 6.6, x1: 28.6, y0: 0.55, y1: 4.35 };
  const O = { x0: 8.4, x1: 20.4, y0: 4.95, y1: 8.5 };
  F.extrude(pts, zf - 0.45, zf, HOLZ, { holes: [loch(U.x0, U.x1, U.y0, U.y1), loch(O.x0, O.x1, O.y0, O.y1)], g: [0.92, 1.03] });
  for (const [q, zuege, tief] of [[U, [0, 1, 2, 3, 4], 8.2], [O, [5, 6, 7], 8.2]]) {
    const z0 = zf - tief;
    const xm = (q.x0 + q.x1) / 2;
    const w = q.x1 - q.x0 + 0.6;
    // Regal hinter der Platte: Boden, Rückwand, Decke, Seiten (nach innen gewandt)
    const zr = zf - 0.45;
    F.quad([xm - w / 2, q.y0, zr], [xm + w / 2, q.y0, zr], [xm + w / 2, q.y0, z0], [xm - w / 2, q.y0, z0], HOLZ, { k: 0.82 });
    F.quad([xm - w / 2, q.y1, z0], [xm + w / 2, q.y1, z0], [xm + w / 2, q.y1, zr], [xm - w / 2, q.y1, zr], HOLZ, { k: 0.5 });
    F.quad([xm - w / 2, q.y0, z0], [xm + w / 2, q.y0, z0], [xm + w / 2, q.y1, z0], [xm - w / 2, q.y1, z0], HOLZ, { k: 0.62 });
    F.quad([xm - w / 2, q.y0, zr], [xm - w / 2, q.y0, z0], [xm - w / 2, q.y1, z0], [xm - w / 2, q.y1, zr], HOLZ, { k: 0.6 });
    F.quad([xm + w / 2, q.y0, z0], [xm + w / 2, q.y0, zr], [xm + w / 2, q.y1, zr], [xm + w / 2, q.y1, z0], HOLZ, { k: 0.6 });
    const schritt = (q.x1 - q.x0) / zuege.length;
    zuege.forEach((f, i) => {
      const x = q.x0 + (i + 0.5) * schritt;
      for (const s of [-1, 1]) F.box(x + s * 0.75, q.y0, (z0 + zf - 0.6) / 2, 0.09, 0.1, tief - 0.7, PAL.steel, { skip: 'kb' });
      // die Nasen schauen nach vorn heraus
      b.at(x, q.y0 + 0.02, zf - 4.2, -Math.PI / 2, () => zugkopf(b, -4, 3.3, RUHEZUEGE[f], null));
      // Lämpchen darüber
      b.L.ball(x, q.y1 - 0.12, zf - 0.75, 0.09, PAL.haze, { ws: 6, hs: 4 });
    });
  }
  // links daneben: ein Fenster ins Fliegengitter und das Schildchen dazu
  F.box(3.2, 1.35, zf, 4.3, 2.7, 0.14, PAL.chalk, { skip: 'k' });
  for (const [x, y] of [[2.2, 1.5], [4.2, 1.5]]) schrift.push({ key: 'gitter', x, y: y + 1.2, z: zf + 0.18, ry: 0, w: 2, h: 2.4 });
  schrift.push(brett(b, 'berg', 3.25, 4.75, zf + 0.12, 4.6, { rand: PAL.darkMetal, tief: 0.12 }));
  // die große Tafel auf dem Grat
  const tx = 15;
  const ty = 12.35;
  for (const dx of [-3.6, 3.6]) F.box(tx + dx, berghoehe(tx + dx, vorn) - 0.9, zf - 0.32, 0.32, ty - berghoehe(tx + dx, vorn) + 1.4, 0.32, PAL.timber);
  schrift.push(brett(b, 'schattenbahnhof', tx, ty, zf, 10.6, { rand: PAL.timber, tief: 0.18, luft: 0.12 }));
  return { w: 2 * breit, d: 46, h: BERG.h + 6, schrift };
}
def('msBerg', 'bahn', {}, (b) => berg(b, true));
def('msBergEnde', 'bahn', {}, (b) => {
  let info;
  b.xf([0, 0, 0], [0, 0, 0], [1, 1, -1], () => {
    info = berg(b, false);
  });
  return info;
});

// --- Die Szenen am Straßenrand, das Heft, die Baustelle -------------------------------------------------------------
for (const [name, [kind, o, make]] of Object.entries({ ...SZENEN_BAU, ...SERVERFARM_BAU })) def(name, kind, o, make);

/** Baukasten der SkylineTV-LIVE-Stadt für eine Material-Fabrik (city.js). */
export function createModellstadtKit(F) {
  return makeKit(F, defs);
}
