// Der Bullenring in Fort Worth (kit/bullenring.js), soweit er sich bewegt: der Bulle, der Cowboy am Hebel, die Hüte zum Aussuchen, der
// Haftungsausschluss und die Anzeige mit den Sekunden. Alles steht im Rahmen des Rings (Ursprung in der Mitte der Grundfläche auf dem
// Platz). Gespielt wird es von scenes/bulle.js, sonst dreht sich der Bulle gemächlich und schaut, wer vorbeifährt.
import * as THREE from 'three';
import { STREET } from '../kit/layout.js';
import { Bau, PAL, compose, mix } from '../kit/citycore.js';
import { ANZEIGE, BALLEN, BRETT, BULLE_Y, LEDER, PULT, RING, RING_FARBEN as C } from '../kit/bullenring.js';
import { HUTNAMEN, HUTPLATZ, baueBulle, baueHut } from '../kit/bulle.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { GELENK, koerper } from '../kit/figur.js';
import * as HA from '../kit/haltung.js';
import { clamp, ohneWurf } from '../../util.js';

/** Wo der Cowboy steht: am Hebel, und bei den Hüten. */
export const COWBOY = { x: 1.86, z: 0.3, ry: -0.75 };
export const COWBOY_HUT = { x: 1.12, z: -1.3, ry: 0.55 };
/** Wo ein Hut liegt, bis ihn jemand nimmt: auf dem Brett (die drei zum Aussuchen). */
export const AUF_DEM_BRETT = { nachschub: [BRETT.x[0], BRETT.y, BRETT.z], neutral: [BRETT.x[1], BRETT.y, BRETT.z], ballon: [BRETT.x[2], BRETT.y, BRETT.z] };
/** Der Haftungsausschluss auf dem Heuballen: der Stapel und das Blatt zum Unterschreiben. 80 Seiten (12:44), dick wie ein Telefonbuch. */
export const PAPIER = { stapel: [BALLEN.x - 0.27, 0.05 + BALLEN.h, BALLEN.z], hoch: 0.34, blatt: [BALLEN.x + 0.13, 0.05 + BALLEN.h, BALLEN.z + 0.02] };
/** So passt ein Hut für Mini Adam auf den Kopf des Cowboys. */
const HUT_COWBOY = 0.94;

const SACHEN = {
  stapel({ F }) {
    const [b, t] = [0.3, 0.38];
    F.box(0, 0, 0, b, PAPIER.hoch, t, C.weiss);
    // (Blatt für Blatt, ein paar stehen vor)
    for (let i = 0; i < 17; i++) {
      const y = 0.012 + (i * PAPIER.hoch) / 17;
      F.box(0.006 * Math.sin(i * 2.3), y, 0.006 * Math.sin(i * 1.7), b + 0.008, 0.004, t + 0.008, mix(C.weiss, C.metall, 0.35));
    }
    F.box(0, PAPIER.hoch, 0, b * 0.96, 0.002, t * 0.96, C.weiss);
    for (let i = 0; i < 9; i++) F.box(i ? -0.01 * (i % 3) : 0, PAPIER.hoch + 0.002, -0.15 + i * 0.036, i ? b * 0.74 : b * 0.5, 0.001, i ? 0.009 : 0.02, C.schwarz, { skip: 'b' });
  },
  blatt({ F }) {
    F.box(0, 0, 0, 0.27, 0.003, 0.34, C.weiss);
    for (let i = 0; i < 6; i++) F.box(-0.005 * (i % 3), 0.003, -0.13 + i * 0.03, 0.2, 0.001, 0.008, C.schwarz, { skip: 'b' });
    F.box(0.04, 0.003, 0.12, 0.13, 0.001, 0.004, C.schwarz, { skip: 'b' });
  },
  // was er unterschrieben hat: ein Krakel
  krakel({ F }) {
    const p = Array.from({ length: 16 }, (_, i) => [-0.02 + i * 0.0075, 0.0055, 0.105 + 0.016 * Math.sin(i * 1.9) * (1 - i / 22)]);
    for (let i = 0; i < 15; i++) F.rod(p[i], p[i + 1], 0.0024, PAL.signBlue, { seg: 4 });
  },
  stift({ F }) {
    F.rod([0, 0.012, 0], [0, 0.13, 0], 0.0075, C.rot, { seg: 9, caps: true });
    F.rod([0, 0, 0], [0, 0.014, 0], 0.002, C.schwarz, { seg: 7, r1: 0.0075 });
  },
  hebel({ F }) {
    F.rod([0, 0, 0], [0, 0.2, 0], 0.012, C.metall, { seg: 9 });
    F.ball(0, 0.215, 0, 0.032, PAL.red, { ws: 14, hs: 10 });
  },
};
/** Eine Seite, die durch die Luft segelt (von beiden Seiten weiß). */
const seite = ({ F }) => {
  const n = 5;
  const y = (i) => 0.02 * Math.sin((i / n) * Math.PI);
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [i, i + 1].map((k) => -0.17 + (k * 0.34) / n);
    F.quad([-0.13, y(i), z0], [-0.13, y(i + 1), z1], [0.13, y(i + 1), z1], [0.13, y(i), z0], C.weiss, { beide: true });
  }
};
export const SEITEN = 6;

/** Die sieben Striche einer Ziffer: Mitte x, y, waagrecht? (Feld 0,17 × 0,3 m) und welche bei 0 … 9 leuchten. */
const STRICHE = [[0, 0.3, 1], [0.075, 0.225, 0], [0.075, 0.075, 0], [0, 0, 1], [-0.075, 0.075, 0], [-0.075, 0.225, 0], [0, 0.15, 1]];
const ZIFFERN = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];

/**
 * Baut alles in Teilen für den Ring bei haus (plan.markt.huetten[0]): { group, bulle (kit/bulle.js), cowboy – { fig, K, wo({ x, y, z, ry }),
 * frei – Matrix statt Ort und Blick (er reitet, er fliegt), spiele(fn) – fn(h, t) stellt die Haltung }, huete – { Name: Hut }, hutAuf(Name,
 * 'cowboy' | 'bulle' | null) – wer ihn trägt (null: die Szene führt ihn), sachen – { stapel, blatt, krakel, stift, hebel, seiten: […] }, zeigt(Sekunden | null) – die
 * Anzeige, ruhe() – alles wie vor dem Besuch, spielt(an), probe() – einmal alles zeigen, update(t, u des Wagens), dispose }.
 */
export function* bullenringRaten(kit, haus) {
  const { core } = kit;
  const look = kleide('mann', 23, 22);
  for (const weg of ['tasche', 'umhaenge', 'rucksack', 'stock', 'schirm', 'telefon', 'gitarre', 'hund', 'hut', 'rockLang', 'eng', 'schal', 'jacke', 'schuerze', 'brille']) delete look[weg];
  Object.assign(look, { oben: 'hemd', aermel: 'lang', unten: 'hose', schuh: 'stiefel', haar: 'stoppel', bart: 'schnauz' });
  Object.assign(look.farben, { oben: LEDER, zweit: PAL.frame, hose: mix(PAL.marine, PAL.steel, 0.25), schuh: PAL.timber, sohle: PAL.walnut });
  const fig = yield* einzelnerRaten(core, look);
  const bulle = ohneWurf(() => baueBulle(core));
  yield;
  const huete = {};
  for (const name of HUTNAMEN) {
    huete[name] = ohneWurf(() => baueHut(core, name));
    yield;
  }
  return ohneWurf(() => bauen(core, haus, look, fig, bulle, huete));
}

function bauen(core, haus, look, fig, bulle, huete) {
  const teil = (name, fn) => {
    const b = new Bau({ fade: 1, low: 1 });
    fn(b);
    const g = compose(core, [{ g: b.done({}) }]);
    g.name = name;
    return g;
  };
  const group = new THREE.Group();
  group.name = 'Der Bullenring';
  group.position.set(haus.x, STREET.top, haus.z);
  group.rotation.y = haus.ry;
  const sachen = Object.fromEntries(Object.entries(SACHEN).map(([n, fn]) => [n, teil(n, fn)]));
  sachen.seiten = Array.from({ length: SEITEN }, () => teil('Seite', seite));
  sachen.blatt.add(sachen.krakel);
  const { stapel, blatt, krakel, stift, hebel, seiten } = sachen;
  hebel.position.set(PULT.x + 0.07, PULT.h + 0.03, PULT.z);
  bulle.root.position.set(RING.x, BULLE_Y, RING.z);

  // die Anzeige: zwei Ziffern aus Strichen
  const strich = [0, 1].map((quer) => {
    const b = new Bau({ fade: 1, low: 1 });
    b.L.rbox(0, 0, 0, quer ? 0.115 : 0.026, quer ? 0.026 : 0.115, 0.006, 0.01, PAL.signYellow, { seg: 1, flat: true });
    return b.done({}).light;
  });
  const striche = [];
  for (const [i, x] of ANZEIGE.ziffern.entries()) {
    for (const [sx, sy, quer] of STRICHE) {
      const o = new THREE.Mesh(strich[quer], core.glow);
      o.name = 'Ziffer';
      o.position.set(ANZEIGE.x + x + sx, ANZEIGE.y + 0.05 + sy - (quer ? 0.013 : 0.0575), ANZEIGE.z + 0.012);
      group.add(o);
      striche.push([o, i]);
    }
  }
  /** Sekunden (abgerundet), null: aus. */
  const zeigt = (sek) => {
    const n = sek === null ? null : clamp(Math.floor(sek), 0, 99);
    for (const [k, [o, i]] of striche.entries()) {
      const z = n === null ? null : i ? n % 10 : Math.floor(n / 10);
      o.visible = z !== null && ZIFFERN[z][k % 7] === '1' && !(i === 0 && z === 0);
    }
  };

  fig.name = 'Cowboy';
  group.add(stapel, blatt, stift, hebel, ...seiten, bulle.root, fig, ...Object.values(huete));

  // Wer trägt welchen Hut: am Kopf des Bullen, am Kopf des Cowboys, sonst liegt er auf dem Brett oder die Szene führt ihn
  const traeger = {};
  const hutAuf = (name, wer) => {
    traeger[name] = wer;
    const h = huete[name];
    h.scale.setScalar(1);
    if (wer === 'bulle') {
      bulle.kopf.add(h);
      h.position.set(...HUTPLATZ);
      h.rotation.set(-0.12, 0, 0.06);
    } else {
      (wer === 'cowboy' ? fig : group).add(h);
      if (wer === 'brett') {
        h.position.set(...AUF_DEM_BRETT[name]);
        h.rotation.set(0, name === 'ballon' ? 0.5 : -0.25, 0);
      }
    }
  };

  const h = HA.neueHaltung();
  const B = HA.neueGelenke();
  const K = koerper(look);
  const cowboy = {
    fig, K, spiel: null,
    wo({ x, y = RING.boden, z, ry }) {
      fig.position.set(x, y, z);
      fig.rotation.set(0, ry, 0);
    },
    spiele: (fn) => (cowboy.spiel = fn),
  };
  // Der Hut sitzt auf seinem Kopf, wie immer er ihn hält (er hängt an ihm: Sonst blieb er zurück, wenn der Bulle ihn abwirft)
  const M = new THREE.Matrix4();
  const kopfHut = (q) => {
    const o = GELENK.kopf * 12;
    for (const name of HUTNAMEN) {
      if (traeger[name] !== 'cowboy') continue;
      HA.gelenke(K, q, B);
      M.set(B[o], B[o + 1], B[o + 2], B[o + 9], B[o + 3], B[o + 4], B[o + 5], B[o + 10], B[o + 6], B[o + 7], B[o + 8], B[o + 11], 0, 0, 0, 1);
      const hut = huete[name];
      hut.position.set(0, K.kopfY + K.hr * 0.36, 0.004).applyMatrix4(M);
      hut.quaternion.setFromRotationMatrix(M);
      hut.scale.setScalar(HUT_COWBOY);
    }
  };

  let spielt = false;
  let gestohlen = false;
  const ruhe = () => {
    spielt = false;
    for (const n of ['nachschub', 'neutral', 'ballon']) hutAuf(n, 'brett');
    // (Mini Adams Hut hat der Bulle behalten, wenn er schon einmal hier war)
    hutAuf('amerika', gestohlen ? 'bulle' : null);
    hutAuf('cowboy', 'cowboy');
    hutAuf('cowboyBallon', null);
    for (const n of HUTNAMEN) huete[n].visible = traeger[n] !== null;
    stapel.position.set(...PAPIER.stapel);
    stapel.rotation.set(0, 0.12, 0);
    blatt.position.set(...PAPIER.blatt);
    blatt.rotation.set(0, -0.08, 0);
    krakel.visible = false;
    stift.position.set(BALLEN.x + 0.36, RING.boden + BALLEN.h + 0.008, BALLEN.z + 0.05);
    stift.rotation.set(Math.PI / 2, 0, 0.5);
    for (const s of seiten) s.visible = false;
    hebel.rotation.set(0, 0, 0.35);
    zeigt(null);
    cowboy.wo(COWBOY);
    cowboy.spiele(null);
    bulle.stelle();
  };
  ruhe();

  const update = (t, u, nah = false) => {
    const weg = nah ? 0 : Math.abs(-haus.z - u);
    const da = weg < 170;
    fig.visible = bulle.root.visible = da;
    for (const n of HUTNAMEN) if (!spielt && traeger[n]) huete[n].visible = weg < 90;
    for (const o of [stapel, blatt, stift, hebel]) if (!spielt) o.visible = weg < 50;
    if (!da) return;
    HA.stehen(h, t, 7, { neugier: cowboy.spiel ? 0.15 : 0.6 });
    if (!cowboy.spiel) HA.hand(h, 1, 0.35, -0.24, 0.62, 0.8, -0.6, -0.1);
    cowboy.spiel?.(h, t);
    // (geht seine Haltung gerade weich hinüber, zeigt er eine andere als h: scenes/hinueber.js)
    kopfHut(fig.userData.zeige(h, cowboy.spiel ? 0 : Math.max(0, weg - 8), 0) ?? h);
    if (spielt) return;
    // ohne Reiter dreht er sich gemächlich und schaut dem Wagen nach
    const dreht = -0.35 + 0.55 * Math.sin(t * 0.5);
    const quer = Math.atan2(-3 - RING.x, clamp(-u - haus.z, -6, 14) - RING.z) - dreht;
    bulle.stelle({ dreht, nickt: 0.07 * Math.sin(t * 1.3), schau: [Math.atan2(Math.sin(quer), Math.cos(quer)), 0.05], schwanz: Math.sin(t * 1.7) * 0.6, zu: 0.3 + 0.7 * Math.max(0, Math.sin(t * 0.8) - 0.985) * 60 });
  };
  update(0, -1e4);
  return {
    group, bulle, cowboy, huete, hutAuf, sachen, zeigt, ruhe, update, core,
    traegt: (name) => traeger[name],
    /** Hat er Mini Adam den Hut geklaut? Dann trägt er ihn, bis der ihn sich wiederholt. */
    behaelt: (an) => (gestohlen = an),
    spielt: (an) => (spielt = an),
    /** Einmal alles auf einmal (für das Bild im Dunkeln, scenes/erlebnis.js). */
    probe() {
      for (const o of [...Object.values(huete), stapel, blatt, krakel, stift, ...seiten]) o.visible = true;
      zeigt(88);
    },
    dispose() {
      // (alles gehört dem Baukasten: core)
    },
  };
}
