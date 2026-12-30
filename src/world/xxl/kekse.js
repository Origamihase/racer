// Der Stand mit den Glückskeksen in Speyer (kit/kekse.js), soweit er sich bewegt: fünf Gäste (ein Fan, ein Herr ohne Brille, eine Frau mit
// Hund und zwei aus dem Discord, bei jedem Besuch andere: keksgaeste.js), der Keks, der gerade verteilt wird, die Zettel daraus und was Mini Adam
// wegräumt. Alles steht im Rahmen des Stands (Ursprung in der Mitte der Grundfläche auf dem Platz). Gespielt wird es von scenes/kekse.js, sonst
// warten die fünf am Stand, und der Fan winkt dem Wagen.
import * as THREE from 'three';
import { STREET } from '../kit/layout.js';
import { Bau, PAL, compose, mix } from '../kit/citycore.js';
import { KEKS_FARBEN as C, THEKE, keks, kiste, schnurUmKeks, streifen } from '../kit/kekse.js';
import { ZETTEL } from '../../data-erlebnis-kekse.js';
import { DISCORD_NAMEN } from '../../data-discord.js';
import { gaesteRaten, gleicheGaeste } from './keksgaeste.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { koerper } from '../kit/figur.js';
import * as HA from '../kit/haltung.js';
import { amStueck, clamp, ohneWurf } from '../../util.js';

/** Wo sie außerhalb der Szene stehen: { x, z, ry } auf dem Platz. */
export const PLATZ_LEUTE = { keksfan: [0.12, -0.42, -0.35], keksfrau: [1.12, -0.5, -0.5], keksherr: [-2.72, 0.42, 1.9], gast1: [2.08, 0.28, -1.15], gast2: [2.5, -0.42, -1.25] };
/** Die Kiste auf der Theke: Ort ihres Bodens, Drehung. */
export const KISTE_ORT = [-1.5, THEKE.h, THEKE.z - 0.02, 0.1];
/** So breit sind der Keks und der Karton (m). */
export const KEKS = 0.2;
/** So hoch über seinen Spitzen ist der Knick: Hier hängt das Namensschild. */
export const KNICK = schnurUmKeks(KEKS)[0][1];
export const KARTON = { w: 0.62, h: 0.5, d: 0.46 };
export const KRUEMEL = 14;

const SACHEN = {
  keks: ({ F }) => keks(F, KEKS, { n: 30, rund: 18 }),
  haelfte1: ({ F }) => keks(F, KEKS, { bis: 0, n: 16, rund: 18 }),
  haelfte2: ({ F }) => keks(F, KEKS, { von: 0, n: 16, rund: 18 }),
  kiste: (b) => kiste(b),
  leer: (b) => kiste(b, 1),
  // der Spickzettel: ein Klemmbrett, die Zeilen schauen nach +z
  brett({ F }) {
    F.rbox(0, -0.15, 0, 0.22, 0.3, 0.012, 0.005, C.holz, { seg: 2, bottom: true });
    F.box(0, -0.135, 0.0065, 0.19, 0.262, 0.002, C.papier, { skip: 'k' });
    F.rbox(0, 0.118, 0.006, 0.09, 0.034, 0.014, 0.005, C.metall, { seg: 2, bottom: true });
    for (let i = 0; i < 8; i++) {
      const y = 0.088 - i * 0.027;
      F.disc(-0.075, y + 0.004, 0.0078, 0.0055, i % 4 === 1 ? C.tonne : C.linie, { seg: 10, up: false });
      F.box(0.012 - 0.008 * (i % 3), y, 0.0078, 0.13 - 0.016 * (i % 3), 0.007, 0.0008, C.schrift, { skip: 'k' });
    }
  },
  handy({ F, L }) {
    F.rbox(0, -0.075, 0, 0.076, 0.15, 0.012, 0.005, C.schwarz, { seg: 2, bottom: true });
    F.box(0, -0.068, 0.0062, 0.066, 0.136, 0.0006, C.schwarz, { skip: 'k' });
    L.box(0, -0.066, 0.0068, 0.062, 0.132, 0.0004, mix(PAL.signBlue, C.papier, 0.35), { skip: 'k', flat: true });
    F.box(-0.02, 0.045, -0.0075, 0.022, 0.022, 0.003, C.metall);
  },
  // die Schnur, an der das Namensschild (keksgaeste.js) hängt, um den ganzen Keks gelegt: ihr Ursprung ist oben in seinem Knick
  schlinge({ F }) {
    const lauf = schnurUmKeks(KEKS).map(([x, y, z]) => [x, y - KNICK, z]);
    for (const [i, p] of lauf.entries()) {
      F.rod(p, lauf[(i + 1) % lauf.length], 0.0028, C.linie, { seg: 6 });
      F.ball(...p, 0.0028, C.linie, { ws: 6, hs: 4 });
    }
  },
  // ein Keks für Hunde: ein Knochen
  knochen({ F }) {
    F.rod([-0.045, 0, 0], [0.045, 0, 0], 0.016, C.rand, { seg: 10 });
    for (const s of [-1, 1]) for (const v of [-1, 1]) F.ball(s * 0.05, v * 0.015, 0, 0.02, C.rand, { ws: 12, hs: 8 });
  },
  // der leere Karton, oben zu, mit einem Streifen Klebeband
  karton({ F }) {
    const { w, h, d } = KARTON;
    F.box(0, 0, 0, w, h, d, C.karton, { bottom: true });
    F.box(0, 0.001, 0, 0.07, h + 0.001, d + 0.004, C.band, { skip: 'b' });
    for (const s of [-1, 1]) F.box(s * 0.17, h * 0.42, 0, 0.13, 0.05, d + 0.004, C.kartonDunkel, { skip: 'tb' });
  },
};

function* leute(core) {
  const farbe = (look, f) => Object.assign(look.farben, f);
  const ohne = (look, weg) => {
    for (const k of weg) delete look[k];
    return look;
  };
  const WEG = ['tasche', 'umhaenge', 'rucksack', 'stock', 'schirm', 'telefon', 'gitarre', 'hund', 'rockLang', 'eng', 'schal', 'schuerze', 'brille', 'aermel', 'bauch', 'hut', 'bart'];
  const fan = Object.assign(ohne(kleide('mann', 41, 12), WEG), { oben: 'jacke', unten: 'hose', schuh: 'sneaker', haar: 'tolle', statur: 1, gross: 1, schal: true });
  farbe(fan, { oben: mix(PAL.signBlue, PAL.marine, 0.25), zweit: C.papier, hose: PAL.darkMetal, schuh: C.papier, sohle: C.papier, schal: PAL.signYellow, haar: mix(PAL.trunk, PAL.orange, 0.12) });
  const herr = Object.assign(ohne(kleide('opa', 23, 12), WEG), { oben: 'mantel', unten: 'hose', schuh: 'schuh', haar: 'scheitel', bart: 'schnauz', statur: 1.06, bauch: 0.45, gross: 1 });
  farbe(herr, { oben: mix(PAL.stone, PAL.fir, 0.45), zweit: C.creme, hose: mix(PAL.granite, PAL.darkMetal, 0.4), schuh: PAL.timber, haar: mix(PAL.granite, C.papier, 0.55) });
  const frau = Object.assign(ohne(kleide('frau', 37, 12), WEG), { oben: 'mantel', unten: 'hose', schuh: 'stiefel', haar: 'bob', statur: 0.95, gross: 1, hund: 'terrier' });
  farbe(frau, { oben: PAL.red, zweit: C.creme, hose: PAL.marine, schuh: PAL.timber, haar: mix(PAL.trunk, PAL.darkMetal, 0.3), fell: PAL.chalk, fell2: PAL.trunk, band: PAL.signBlue });
  const L = {};
  for (const [name, look] of [['keksfan', fan], ['keksherr', herr], ['keksfrau', frau]]) {
    L[name] = { fig: yield* einzelnerRaten(core, look), K: koerper(look), look };
    L[name].fig.name = name;
  }
  return L;
}

/**
 * Baut alles in Teilen für den Stand bei haus (plan.markt.huetten[0]): { group, leute – { keksfan, keksherr, keksfrau, gast1, gast2 }: je { fig, K,
 * wo([x, z, ry]) – dorthin, spiele(fn) – fn(h, t) stellt die Haltung, da – zu sehen, schild – das Namensschild, nur bei den beiden Gästen },
 * sachen – { Name: Ding, zettel: { Name: Streifen }, kruemel: […], blitz }, gaeste(liste) – diese beiden sind heute da, ruhe() – alles wie vor dem
 * Besuch, spielt(an), probe() – einmal alles zeigen, update(t, u des Wagens), dispose }. gaeste: [{ name, akt }] (game/erlebnis.js), ohne: die
 * ersten beiden aus der Liste.
 */
export function* keksstandRaten(kit, haus, gaeste = null) {
  const { core } = kit;
  const L = yield* leute(core);
  const da = gaeste ?? DISCORD_NAMEN.slice(0, 2).map((name) => ({ name, akt: '' }));
  const G = yield* gaesteRaten(core, da);
  const teil = (name, fn) => {
    const b = new Bau({ fade: 1, low: 1 });
    fn(b);
    const g = compose(core, [{ g: b.done({}) }], { shadows: true });
    g.name = name;
    return g;
  };
  const sachen = {};
  for (const [n, fn] of Object.entries(SACHEN)) {
    sachen[n] = ohneWurf(() => teil(n, fn));
    yield;
  }
  const zettel = {};
  for (const [n, zeilen] of Object.entries(ZETTEL)) {
    zettel[n] = ohneWurf(() => teil('Zettel: ' + n, (b) => streifen(b, zeilen)));
    yield;
  }
  return ohneWurf(() => bauen(core, haus, L, da, G, teil, sachen, zettel));
}

function bauen(core, haus, L, da, G, teil, sachen, zettel) {
  const group = new THREE.Group();
  group.name = 'Der Stand mit den Glückskeksen';
  group.position.set(haus.x, STREET.top, haus.z);
  group.rotation.y = haus.ry;
  const einer = teil('Krümel', ({ F }) => F.ball(0, 0, 0, 0.011, C.teig, { ws: 7, hs: 5, sy: 0.7 }));
  sachen.kruemel = [einer, ...Array.from({ length: KRUEMEL - 1 }, () => einer.clone())];
  // der Blitz: ein Stern, der von selbst leuchtet
  sachen.blitz = teil('Blitz', ({ L: glanz }) => {
    const stern = (k) => Array.from({ length: 16 }, (_, i) => {
      const [a, r] = [(i / 16) * Math.PI * 2, i % 2 ? 0.045 : i % 4 ? 0.12 : 0.19];
      return [k * r * Math.sin(a), k * r * Math.cos(a)];
    }).reverse();
    glanz.extrude(stern(1), -0.002, 0.002, PAL.signYellow, { caps: 'fb', flat: true });
    glanz.extrude(stern(0.62), 0.004, 0.006, C.papier, { caps: 'fb', flat: true });
  });
  sachen.zettel = zettel;
  const { kiste: voll, leer } = sachen;
  const lose = [sachen.keks, sachen.haelfte1, sachen.haelfte2, sachen.brett, sachen.handy, sachen.knochen, sachen.schlinge, sachen.karton, sachen.blitz, leer, ...sachen.kruemel, ...Object.values(zettel)];
  const [kx, ky, kz, kr] = KISTE_ORT;
  for (const o of [voll, leer]) {
    o.position.set(kx, ky, kz);
    o.rotation.y = kr;
  }
  group.add(voll, ...lose);

  const wer = {};
  const h = {};
  const kommt = (name, { fig, K, look, schild = null }) => {
    group.add(fig);
    if (schild) {
      schild.visible = false;
      group.add(schild);
    }
    h[name] = HA.neueHaltung();
    wer[name] = {
      fig, K, look, schild, spiel: null, da: true,
      wo([x, z, ry]) {
        fig.position.set(x, 0, z);
        fig.rotation.set(0, ry, 0);
      },
      spiele: (fn) => (wer[name].spiel = fn),
    };
  };
  for (const [name, l] of Object.entries(L)) kommt(name, l);
  for (const [i, g] of G.entries()) kommt(`gast${i + 1}`, g);

  let spielt = false;
  const ruhe = () => {
    spielt = false;
    for (const o of lose) {
      o.visible = false;
      o.scale.setScalar(1);
      o.rotation.set(0, 0, 0);
    }
    leer.rotation.y = kr;
    voll.visible = true;
    for (const [n, w] of Object.entries(wer)) {
      w.da = w.fig.visible = true;
      w.wo(PLATZ_LEUTE[n]);
      w.spiele(null);
      if (w.schild) w.schild.visible = false;
    }
    wer.keksfrau.fig.userData.hund = null;
  };
  ruhe();

  const update = (t, u, nah = false) => {
    const weg = nah ? 0 : Math.abs(-haus.z - u);
    if (!spielt) voll.visible = weg < 70;
    let i = 0;
    for (const [n, w] of Object.entries(wer)) {
      i++;
      w.fig.visible = w.da && weg < 170;
      if (!w.fig.visible) continue;
      const q = h[n];
      HA.stehen(q, t, 7 * i, { neugier: w.spiel ? 0.15 : 0.5 });
      if (n === 'keksfrau') HA.hand(q, 1, 0.18, -0.78, 0.25, 0.4, -0.2, -1);
      if (w.spiel) w.spiel(q, t);
      else if (n === 'keksfan') HA.winken(q, t, -1, weg < 45 ? clamp((45 - weg) / 10, 0, 1) : 0, 5);
      w.fig.userData.zeige(q, w.spiel ? 0 : Math.max(0, weg - 8), 0, t);
    }
  };
  update(0, -1e4);
  /** Meist sind es schon die, die beim Bau des Orts gemeint waren. Sonst kommen jetzt andere, am Stück gebaut. */
  const gaeste = (liste) => {
    if (gleicheGaeste(liste, da)) return;
    for (const n of ['gast1', 'gast2']) {
      for (const o of [wer[n].fig, wer[n].schild]) {
        o.removeFromParent();
        o.traverse((k) => k.geometry?.dispose());
      }
    }
    for (const [i, g] of amStueck(gaesteRaten(core, liste)).entries()) {
      const n = `gast${i + 1}`;
      kommt(n, g);
      wer[n].wo(PLATZ_LEUTE[n]);
    }
    da = liste;
  };
  return {
    group, leute: wer, sachen, gaeste, ruhe, update,
    spielt: (an) => (spielt = an),
    /** Einmal alles auf einmal (für das Bild im Dunkeln, scenes/erlebnis.js). */
    probe() {
      for (const o of [...lose, wer.gast1.schild, wer.gast2.schild]) o.visible = true;
    },
    dispose() {},
  };
}
