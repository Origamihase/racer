// Das Bällebad in Leuna (kit/baellebad.js), soweit es sich bewegt: die Bälle in beiden Becken, der Bällemeister und der Gast. Alles
// steht im Rahmen des Stands (Ursprung in der Mitte der Grundfläche auf dem Platz). Gespielt wird es von scenes/baellebad.js, sonst
// steht der Bällemeister am Beckenrand, und der Gast freut sich im Becken.
//
// Zu sehen sind zwei Lagen Bälle: die oberste und darunter eine, die durch die Lücken schaut. Jeder Ball hat seinen Platz. Steht jemand
// im Becken, rücken sie zur Seite, und zwar so weit, dass sie zusammen genauso viel Platz haben wie vorher. Springt jemand hinein,
// fliegen sie hoch und fallen zurück an ihren Platz, ein paar landen draußen. Beim Sortieren rollt jeder in die Ecke seiner Farbe.
import * as THREE from 'three';
import { STREET } from '../kit/layout.js';
import { Bau, PAL } from '../kit/citycore.js';
import { BAD as M, BALLFARBEN } from '../kit/baellebad.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { koerper } from '../kit/figur.js';
import * as HA from '../kit/haltung.js';
import { clamp, ohneWurf, smoothstep } from '../../util.js';

/** Wo der Bällemeister aufpasst, und wo der Gast steht: im Becken und an der Kasse. Im Becken steht er tiefer als der Boden, das sieht keiner. */
export const MEISTER = { x: -1.62, z: -0.92, ry: 0.75 };
export const GAST = { x: 2.02, y: -0.3, z: -1.02, ry: -0.6 };
export const AN_DER_KASSE = { x: 1.6, y: M.boden, z: 1.86, ry: Math.PI + 0.12 };
/** So viele Bälle fliegen beim ersten Sprung über den Rand. */
const DRAUSSEN = 16;
const TIEF = 0.094; // so weit liegt die zweite Lage unter der ersten
const G = 9.81;

/** Fester Zufall: 0 … 1. */
const wuerfel = (i) => {
  const v = Math.sin(i * 91.7 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};

/** Die Plätze aller Bälle: dichte Reihen, jede ein halbes Stück versetzt, und keiner liegt ganz genau. */
function plaetze() {
  const alle = [];
  const [dx, dz] = [M.r * 2.03, M.r * 1.77];
  for (const [name, B] of [['gross', M.gross], ['klein', M.klein]]) {
    for (const lage of [0, 1]) {
      const nz = Math.floor((B.z1 - B.z0 - 2 * M.r) / dz) + 1;
      for (let k = 0; k < nz; k++) {
        const z = B.z0 + M.r + (k * (B.z1 - B.z0 - 2 * M.r)) / (nz - 1);
        const nx = Math.floor((B.x1 - B.x0 - 2 * M.r - dx / 2) / dx) + 1;
        const breit = (B.x1 - B.x0 - 2 * M.r - dx / 2) / (nx - 1);
        for (let i = 0; i < nx; i++) {
          const w = [0, 1, 2].map((j) => wuerfel(alle.length * 3 + j) - 0.5);
          alle.push({
            becken: name, lage,
            x: B.x0 + M.r + i * breit + ((k + lage) % 2) * (dx / 2) + w[0] * 0.018, z: z + (lage && k < nz - 1 ? dz * 0.3 : 0) + w[1] * 0.018,
            y: B.y - lage * TIEF + w[2] * 0.034 - 0.012,
          });
        }
      }
    }
  }
  return alle;
}

/**
 * Welche Farbe wo liegt, vorher und sortiert. Vorher: gemischt. Sortiert: vier Farben in den vier Ecken (Gelb hinten, 0V_p1Y-0-hQ 14:23),
 * die fünfte bleibt in der Mitte übrig. Ergebnis je Ball des großen Beckens: seine Farbe und sein Platz nach dem Sortieren.
 */
function sortieren(baelle) {
  const { x0, x1, z0, z1 } = M.gross;
  const ecken = [[x0, z1], [x1, z0], [x0, z0], [x1, z1]];
  for (const lage of [0, 1]) {
    const hier = baelle.filter((b) => b.becken === 'gross' && b.lage === lage);
    // zu jeder Ecke gehört das Fünftel der Plätze, das ihr am nächsten liegt: der Reihe nach verteilt
    const frei = new Set(hier);
    const anteil = Math.floor(hier.length / BALLFARBEN.length);
    const ziel = [[], [], [], [], []];
    for (let i = 0; i < anteil; i++) {
      for (const [f, [x, z]] of ecken.entries()) {
        let best = null;
        let weit = Infinity;
        for (const b of frei) {
          const d = Math.hypot(b.x - x, (b.z - z) * 1.25);
          if (d < weit) [best, weit] = [b, d];
        }
        frei.delete(best);
        ziel[f].push(best);
      }
    }
    ziel[4] = [...frei];
    // vorher liegen sie gemischt: wie ein Kartenspiel, dessen Reihenfolge ein fester Zufall bestimmt
    const plaetze1 = ziel.flatMap((l, f) => l.map((b) => ({ f, b })));
    const gemischt = hier.map((b, i) => [wuerfel(i * 7 + lage * 1000 + 3), b]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    gemischt.forEach((b, i) => {
      b.farbe = plaetze1[i].f;
      b.ziel = plaetze1[i].b;
    });
  }
  for (const [i, b] of baelle.entries()) b.farbe ??= Math.floor(wuerfel(i * 5 + 1) * BALLFARBEN.length);
}

/** Alle Bälle als ein Netz je Stufe, dieselben Orte und Farben. Ergebnis: { netze, stelle(dt, t, drin), platsch, sortiert, ruhe, orte }. */
function baelleNetz(core) {
  const baelle = plaetze();
  sortieren(baelle);
  const n = baelle.length;
  const alle = n + DRAUSSEN;
  const farbe = [...baelle.map((b) => b.farbe), ...Array.from({ length: DRAUSSEN }, (_, i) => i % BALLFARBEN.length)];
  const kugel = (ws, hs) => {
    const b = new Bau({ fade: 1, low: 1 });
    b.G.ball(0, 0, 0, M.r, 0xffffff, { ws, hs });
    return b.done({}).gloss;
  };
  const netze = [kugel(14, 10), kugel(7, 5)].map((geo) => {
    const m = new THREE.InstancedMesh(geo, core.glossy, alle);
    m.name = 'Bälle';
    m.frustumCulled = false;
    m.receiveShadow = true;
    return m;
  });
  const [fein, grob] = netze;
  const c = new THREE.Color();
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < alle; i++) {
    fein.setMatrixAt(i, matrix);
    // (die untere Lage liegt im Schatten der oberen)
    fein.setColorAt(i, c.setHex(BALLFARBEN[farbe[i]]).multiplyScalar(baelle[i]?.lage ? 0.5 : 1));
  }
  fein.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  grob.instanceMatrix = fein.instanceMatrix;
  grob.instanceColor = fein.instanceColor;

  // Ort jetzt, Flug: Beginn, Dauer, wohin er dabei ausschlägt; draussen: von wo, wohin, wann
  const P = new Float32Array(alle * 3);
  const flug = baelle.map(() => null);
  const draussen = Array.from({ length: DRAUSSEN }, () => null);
  let sort = 0;
  const heim = (b, i) => {
    // Jeder rollt los, wenn er dran ist: erst die obere Lage, dann unter ihr die untere, sonst sähe man dazwischen den Boden
    const dran = b.lage ? clamp((sort - 0.55) / 0.45, 0, 1) : clamp(sort / 0.7, 0, 1);
    const k = b.ziel && sort > 0 ? smoothstep(0, 1, clamp(dran * 2 - wuerfel(i + 77), 0, 1)) : 0;
    if (!k) return [b.x, b.y, b.z];
    return [b.x + (b.ziel.x - b.x) * k, b.y + (b.ziel.y - b.y) * k + (b.lage ? 0 : 0.07) * Math.sin(k * Math.PI), b.z + (b.ziel.z - b.z) * k];
  };
  /** Ein Bild weiter. drin: wer im Becken steckt, [{ x, z, r – so breit, wild – so sehr strampelt er }], dt = null: sofort. */
  function stelle(dt, t, drin = []) {
    const weich = dt === null ? 1 : 1 - Math.exp(-dt * 14);
    const E = fein.instanceMatrix.array;
    for (const [i, b] of baelle.entries()) {
      let [x, y, z] = heim(b, i);
      const B = M[b.becken];
      for (const { x: kx, z: kz, r, wild = 0 } of drin) {
        if (r < 0.01 || kx < B.x0 || kx > B.x1 || kz < B.z0 || kz > B.z1) continue;
        let [dx, dz] = [x - kx, z - kz];
        let d = Math.hypot(dx, dz);
        if (d < 1e-3) [dx, dz, d] = [0.001, 0, 0.001];
        const neu = Math.sqrt(d * d + r * r);
        x = kx + (dx / d) * neu;
        z = kz + (dz / d) * neu;
        const nah = Math.exp(-(((neu - r) / 0.16) ** 2));
        y += (b.lage ? 0 : 0.035 * Math.min(1, r / 0.2)) * nah + wild * 0.045 * Math.exp(-(((neu - r) / 0.4) ** 2)) * Math.sin(t * 13 + i * 2.4);
      }
      x = clamp(x, B.x0 + M.r, B.x1 - M.r);
      z = clamp(z, B.z0 + M.r, B.z1 - M.r);
      const j = i * 3;
      P[j] += (x - P[j]) * weich;
      P[j + 1] += (y - P[j + 1]) * weich;
      P[j + 2] += (z - P[j + 2]) * weich;
      let [ox, oy, oz] = [0, 0, 0];
      const f = flug[i];
      if (f) {
        const s = t - f.ab;
        if (s > f.dauer || s < -1) flug[i] = null;
        else if (s > 0) {
          const k = s / f.dauer;
          oy = 0.5 * G * s * (f.dauer - s);
          ox = f.x * Math.sin(k * Math.PI);
          oz = f.z * Math.sin(k * Math.PI);
        }
      }
      E[i * 16 + 12] = P[j] + ox;
      E[i * 16 + 13] = P[j + 1] + oy;
      E[i * 16 + 14] = P[j + 2] + oz;
    }
    for (const [i, f] of draussen.entries()) {
      const o = (n + i) * 16;
      const s = f ? t - f.ab : -1;
      // (wer noch drin ist, liegt unter den anderen)
      let ort = [0.4 + 0.05 * i, M.boden + 0.06, -0.6];
      if (s > 0) {
        // ein Bogen über den Rand, dann hüpft er noch zweimal
        const T = f.dauer;
        const k = Math.min(1, s / T);
        const [hoch, runter] = [f.von[1], f.nach[1]];
        const v = (runter - hoch + 0.5 * G * T * T) / T;
        let y = hoch + v * s - 0.5 * G * s * s;
        if (s > T) {
          const h = s - T;
          y = runter + (h < 0.34 ? 0.5 * G * h * (0.34 - h) : h < 0.52 ? 0.5 * G * (h - 0.34) * (0.52 - h) : 0);
        }
        const rollt = 0.16 * smoothstep(T, T + 0.9, s);
        ort = [f.von[0] + (f.nach[0] - f.von[0]) * (k + rollt), y, f.von[2] + (f.nach[2] - f.von[2]) * (k + rollt)];
      }
      E.set(ort, o + 12);
    }
    fein.instanceMatrix.needsUpdate = true;
  }
  /** Jemand springt bei (x, z) hinein: Die Bälle fliegen hoch, k: so sehr. raus: Ein paar fliegen über den Rand. */
  function platsch(x, z, t, k = 1, raus = false) {
    for (const [i, b] of baelle.entries()) {
      if (b.lage) continue;
      const [dx, dz] = [P[i * 3] - x, P[i * 3 + 2] - z];
      const d = Math.hypot(dx, dz);
      const w = 1 - d / (0.95 * k);
      if (w <= 0 || wuerfel(i * 3 + 9) > 0.35 + w) continue;
      const dauer = (0.32 + 0.5 * w * (0.5 + 0.5 * wuerfel(i + 31))) * Math.sqrt(k);
      const quer = (0.1 + 0.25 * wuerfel(i + 51)) * k / Math.max(0.1, d);
      flug[i] = { ab: t + d * 0.16, dauer, x: dx * quer, z: dz * quer };
    }
    if (!raus) return;
    for (let i = 0; i < DRAUSSEN; i++) {
      const [a, q] = [wuerfel(i * 2 + 200), wuerfel(i * 2 + 201)];
      // vor dem großen Becken: auf dem Boden des Stands und auf dem Platz davor (nicht im kleinen, nicht in der Kasse)
      const nach = i % 3 === 2 ? [-0.75 + 1.7 * a, M.r, 2.15 + 0.75 * q] : [(i % 2 ? 0.95 : -0.78) + 0.5 * a * (i % 2 ? 0.7 : 1), M.boden + M.r, 0.95 + 0.75 * q];
      draussen[i] = { ab: t + 0.05 + 0.15 * q, dauer: 0.62 + 0.3 * a, von: [x + 0.2 * (a - 0.5), M.gross.y, z + 0.2 * (q - 0.5)], nach };
    }
  }
  const ruhe = () => {
    sort = 0;
    flug.fill(null);
    draussen.fill(null);
  };
  return {
    netze, stelle, platsch, ruhe,
    /** So weit ist nach Farben sortiert (0 … 1). */
    sortiert(k) {
      sort = k;
    },
    /** Alle Bälle: Ort (x, y, z im Rahmen), Farbe, Lage und Becken (tools/erlebnisse-test.mjs). */
    orte: () => baelle.map((b, i) => ({ ...b, ort: [...fein.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15)], farbe: b.farbe })),
  };
}

/** Ein einzelner Ball für die Hand (Farbe: Nummer in BALLFARBEN). */
export function einBall(core, farbe) {
  const b = new Bau({ fade: 1, low: 1 });
  b.G.ball(0, 0, 0, M.r, BALLFARBEN[farbe], { ws: 16, hs: 12 });
  const m = new THREE.Mesh(b.done({}).gloss, core.glossy);
  m.name = 'Ball';
  return m;
}

/**
 * Baut alles in Teilen für den Stand bei haus (plan.markt.huetten[0]): { group, meister und gast – je { fig, K, wo({ x, y, z, ry }), spiele(fn)
 * – fn(h, t) stellt die Haltung, null: wie sonst }, baelle (baelleNetz), ruhe() – alles wie vor dem Besuch, spielt(an) – die Szene
 * stellt die Bälle selbst, update(t, u des Wagens), dispose }.
 */
export function* baellebadRaten(kit, haus) {
  const { core } = kit;
  const leute = [];
  for (const [art, seed, was] of [
    ['mann', 14, { oben: 'tshirt', unten: 'shorts', hut: 'kappe', haar: 'kurz', farben: { oben: BALLFARBEN[1], zweit: BALLFARBEN[1], hose: BALLFARBEN[0], hut: BALLFARBEN[0] } }],
    ['mann', 27, { oben: 'tshirt', unten: 'shorts', haar: 'locken', farben: { oben: BALLFARBEN[2], haar: PAL.trunk } }],
  ]) {
    // (in der Halle ist es warm)
    const look = kleide(art, seed, 24);
    for (const weg of ['tasche', 'umhaenge', 'rucksack', 'stock', 'schirm', 'telefon', 'gitarre', 'hund', 'brille', 'bart', 'hut', 'rockLang', 'eng', 'schal']) delete look[weg];
    Object.assign(look, was, { aermel: 'kurz', schuh: 'sneaker', farben: { ...look.farben, ...was.farben } });
    leute.push([look, yield* einzelnerRaten(core, look)]);
  }
  return ohneWurf(() => bauen(core, haus, leute));
}

function bauen(core, haus, leute) {
  const group = new THREE.Group();
  group.name = 'Das Bällebad';
  group.position.set(haus.x, STREET.top, haus.z);
  group.rotation.y = haus.ry;
  const baelle = baelleNetz(core);
  const [meister, gast] = leute.map(([look, fig], i) => {
    fig.name = ['Bällemeister', 'Badegast'][i];
    const wer = {
      fig, K: koerper(look), spiel: null, h: HA.neueHaltung(),
      wo({ x, y = M.boden, z, ry }) {
        fig.position.set(x, y, z);
        fig.rotation.y = ry;
      },
      spiele(fn) {
        wer.spiel = fn;
      },
    };
    return wer;
  });
  group.add(...baelle.netze, meister.fig, gast.fig);
  let spielt = false;
  let gestellt = false;
  const ruhe = () => {
    baelle.ruhe();
    meister.wo(MEISTER);
    gast.wo(GAST);
    gast.fig.visible = true;
    meister.spiele(null);
    gast.spiele(null);
    spielt = false;
    baelle.stelle(null, 0, [{ ...GAST, r: 0.2 }]);
  };
  ruhe();
  let war = 0;
  const update = (t, u, nah = false) => {
    const weg = nah ? 0 : Math.abs(-haus.z - u);
    const da = weg < 170;
    const [fein, grob] = baelle.netze;
    fein.visible = da && weg < 16;
    grob.visible = da && !fein.visible;
    meister.fig.visible = da;
    // (ob der Gast noch da ist, bestimmt in der Szene sie)
    if (!spielt) gast.fig.visible = da;
    if (!da) return;
    for (const [i, wer] of [meister, gast].entries()) {
      HA.stehen(wer.h, t, 3 + i * 8, { neugier: wer.spiel ? 0.15 : 0.5 });
      if (wer.spiel) wer.spiel(wer.h, t);
      else if (i) HA.jubeln(wer.h, t, 0.75 * smoothstep(0.2, 0.7, Math.sin(t * 0.55)), 2);
      wer.fig.userData.zeige(wer.h, wer.spiel ? 0 : Math.max(0, weg - 8), 0);
    }
    if (!spielt && (weg < 40 || !gestellt)) baelle.stelle(gestellt ? clamp(t - war, 0, 0.1) : null, t, [{ ...GAST, r: 0.2, wild: 0.35 * smoothstep(0.2, 0.7, Math.sin(t * 0.55)) }]);
    gestellt = true;
    war = t;
  };
  update(0, -1e4);
  return {
    group, haus, core, meister, gast, baelle, ruhe,
    spielt: (an) => (spielt = an),
    update,
    dispose() {
      for (const m of baelle.netze) {
        m.geometry.dispose();
        m.dispose();
      }
    },
  };
}
