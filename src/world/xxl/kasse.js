// Kasse 2 in Königsbrunn (kit/kasse.js), soweit sie sich bewegt: die Nähte des Laufbands, der Kassenbon, die Geldlade, das Schild
// PAUSE, das Mikrofon für die Durchsagen und der Kunde. Alles steht im Rahmen des Markts (Ursprung in der Mitte der Grundfläche
// auf dem Platz). Gespielt wird es von scenes/kasse.js, sonst steht das Band, und der Kunde wartet.
//
// Der Kassenbon ist ein Streifen Papier, der aus dem Drucker wächst: über die Kante des Tresens bis auf den Boden, je nach Länge.
import * as THREE from 'three';
import { STREET } from '../kit/layout.js';
import { Bau, PAL, compose } from '../kit/citycore.js';
import { DRUCKER, KASSE as M, KASSE_FARBEN as C, LADE } from '../kit/kasse.js';
import { leuchtschrift } from '../kit/leuchtschrift.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { koerper } from '../kit/figur.js';
import * as HA from '../kit/haltung.js';
import { formWert } from '../../curve.js';
import { clamp, ohneWurf } from '../../util.js';

/** Wo der Kunde steht: vor dem Band, zu Mini Adam gedreht. */
export const KUNDE = { x: 0.98, z: 0.8, ry: Math.atan2(-1.2, -1.1) };
/** Das Mikrofon: Fuß auf dem Tresen, und wo er hineinspricht. */
export const MIKRO = { fuss: [-0.5, M.oben, -0.06], kopf: [-0.4, 1.13, -0.13] };
/** Die Nähte des Laufbands: Abstand (m). */
const NAHT = 0.115;
/** Der Kassenbon: Breite, so lang wird er höchstens, Reihen seines Netzes. */
const BON = { b: 0.082, max: 2.5, reihen: 160 };

/** Der Weg des Kassenbons ab dem Schlitz: hoch, nach vorn, über die Kante, hinunter und in Falten über den Boden. */
const WEG = (() => {
  const [x, y, z] = [DRUCKER.x, DRUCKER.y, DRUCKER.z];
  const kante = M.z + M.t / 2;
  const punkte = [[x, y - 0.01, z], [x, y + 0.07, z + 0.015], [x + 0.005, y + 0.09, z + 0.075], [x + 0.01, y - 0.02, z + 0.17], [x + 0.01, M.oben + 0.056, z + 0.25], [x + 0.01, M.oben + 0.056, kante - 0.03], [x + 0.01, M.oben + 0.03, kante + 0.03], [x + 0.005, M.oben - 0.12, kante + 0.045], [x, 0.5, kante + 0.05], [x, M.boden + 0.1, kante + 0.055], [x + 0.005, M.boden + 0.02, kante + 0.12]];
  // auf dem Boden wirft er Falten
  for (let i = 1; i <= 9; i++) punkte.push([x + 0.005 + 0.012 * i, M.boden + (i % 2 ? 0.05 : 0.012), kante + 0.12 + i * 0.085]);
  const kurve = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  kurve.arcLengthDivisions = 400;
  return kurve;
})();

/** Derselbe Weg in kleinen Schritten: Ort und Richtung, damit der Drucker nicht in jedem Bild rechnet. */
const SCHRITTE = 500;
const TABELLE = Array.from({ length: SCHRITTE + 1 }, (_, i) => ({ p: WEG.getPointAt(i / SCHRITTE), t: WEG.getTangentAt(i / SCHRITTE) }));
const LANG = WEG.getLength();

/** Papier, oben und unten je ein Netz, und auf der Oberseite die gedruckten Zeilen: links die Ware, rechts der Preis. */
function bonNetz(material) {
  const { reihen, b, max } = BON;
  // Ecken: Abstand vom Anfang des Papiers, quer (−1 … 1), so weit über dem Papier, Farbe
  const ecken = [];
  const idx = [];
  const [papier, druck] = [new THREE.Color(PAL.frame).toArray(), new THREE.Color(PAL.asphalt).toArray()];
  for (const seite of [1, -1]) {
    const n = ecken.length;
    for (let i = 0; i <= reihen; i++) {
      for (const quer of [-1, 1]) ecken.push([(i / reihen) * max, quer, seite, 0, papier]);
      if (i === reihen) continue;
      const [a, c, d, e] = [n + i * 2, n + i * 2 + 1, n + i * 2 + 3, n + i * 2 + 2];
      idx.push(...(seite > 0 ? [a, d, c, a, e, d] : [a, c, d, a, d, e]));
    }
  }
  const zeile = (s, von, bis) => {
    const n = ecken.length;
    for (const [q, d] of [[von, 0], [bis, 0], [bis, 0.0062], [von, 0.0062]]) ecken.push([s + d, q, 1, 0.0009, druck]);
    idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  };
  for (let i = 0; i < Math.floor(max / 0.0135) - 1; i++) {
    // (alle paar Zeilen eine Lücke, dort fängt der nächste Einkauf an)
    if (i % 17 === 16) continue;
    const s = 0.012 + i * 0.0135;
    zeile(s, -0.8, -0.8 + 0.45 + 0.5 * Math.abs(Math.sin(i * 2.3)));
    zeile(s, 0.52 + 0.1 * (i % 3 === 1), 0.8);
  }
  const n = ecken.length;
  const P = new Float32Array(n * 3);
  const N = new Float32Array(n * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ecken.flatMap((e) => e[4])), 3));
  g.setAttribute('cwForm', new THREE.BufferAttribute(new Float32Array(n).fill(formWert(null, 1)), 1));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(DRUCKER.x, 0.6, 0.5), 1.3);
  const netz = new THREE.Mesh(g, material);
  netz.name = 'Kassenbon';
  let war = -1;
  /** So viele Meter schauen aus dem Drucker. */
  netz.userData.laenge = (l) => {
    netz.visible = l > 0.02;
    if (l === war) return;
    war = l;
    for (const [i, [ab, quer, seite, hoch]] of ecken.entries()) {
      // (was noch im Drucker steckt, liegt im Schlitz aufeinander)
      const { p, t } = TABELLE[Math.round((clamp(l - ab, 0, LANG) / LANG) * SCHRITTE)];
      // die Oberseite: quer zur Richtung, erst zu Mini Adam, auf dem Tresen nach oben, davor zum Kunden
      const [ny, nz] = [t.z, -t.y];
      P.set([p.x + (quer * b) / 2, p.y + ny * hoch, p.z + nz * hoch], i * 3);
      N.set([0, seite * ny, seite * nz], i * 3);
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return netz;
}

/**
 * Baut alles in Teilen für den Markt bei haus (plan.markt.huetten[0]): { group, er – der Kunde: { fig, K, spiele(fn) – fn(h, t) stellt
 * seine Haltung, null: wie sonst }, band(m) – so weit ist das Laufband schon gelaufen, bon(m), lade(0 … 1), pause(an), mikro, ruhe() –
 * alles wie vor dem Besuch, probe(), update(t, u des Wagens), dispose }.
 */
export function* kasseRaten(kit, haus, grad) {
  const { core } = kit;
  const look = kleide('opa', 23, Math.max(16, grad));
  for (const weg of ['tasche', 'stock', 'schirm', 'telefon', 'gitarre', 'hund']) delete look[weg];
  const fig = yield* einzelnerRaten(core, look);
  return ohneWurf(() => bauen(core, haus, look, fig));
}

function bauen(core, haus, look, fig) {
  const teil = (name, fn) => {
    const b = new Bau({ fade: 1, low: 1 });
    fn(b);
    const g = compose(core, [{ g: b.done({}) }]);
    g.name = name;
    return g;
  };
  const group = new THREE.Group();
  group.name = 'Kasse 2';
  group.position.set(haus.x, STREET.top, haus.z);
  group.rotation.y = haus.ry;

  const [b0, b1] = [M.band[0] + 0.03, M.band[1] - 0.03];
  const naehte = teil('Laufband', (b) => {
    for (let x = b0; x < b1 - NAHT; x += NAHT) b.F.box(x, M.oben - 0.0065, M.z + 0.03, 0.007, 0.002, M.breit - 0.02, PAL.darkMetal, { skip: 'b' });
  });
  const lade = teil('Geldlade', (b) => {
    const { F } = b;
    const [w, h, t] = [0.32, 0.075, 0.27];
    // hinten im Tresen: offen nach oben, vorn die Blende mit dem Griff
    F.box(0, -h / 2, t / 2, w, 0.008, t, C.dunkel);
    for (const s of [-1, 1]) F.box(s * (w / 2 - 0.006), -h / 2, t / 2, 0.012, h, t, C.dunkel, { skip: 'b' });
    F.box(0, -h / 2 - 0.005, 0, w + 0.03, h + 0.02, 0.016, C.metall);
    F.box(0, -0.005, -0.014, 0.12, 0.014, 0.014, C.dunkel);
    for (let i = 1; i < 5; i++) F.box(-w / 2 + (i * w) / 5, -h / 2, t * 0.32, 0.006, h * 0.8, t * 0.5, C.metall, { skip: 'b' });
    for (let i = 0; i < 5; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / 5;
      const farbe = [PAL.orange, PAL.roof[2], PAL.brass, PAL.brass, PAL.steel][i];
      for (let k = 0; k < 5; k++) F.cyl(x + 0.012 * Math.sin(k * 2.4), -h / 2 + 0.008 + k * 0.004, t * (0.16 + 0.06 * k), 0.015, 0.015, 0.006, farbe, { seg: 9 });
      F.box(x, -h / 2 + 0.008, t * 0.77, 0.05, 0.012, t * 0.36, [PAL.crown[1], PAL.awning[1], PAL.awning[0], PAL.orange, PAL.haze][i], { skip: 'b' });
    }
  });
  lade.position.set(LADE.x, LADE.y, LADE.z);
  const pause = teil('PAUSE', (b) => {
    const { F } = b;
    // ein Aufsteller auf dem Scanner, die Schrift zur Kundschaft
    F.box(0, 0, 0, 0.36, 0.012, 0.1, C.dunkel);
    b.xf([0, 0.01, 0.01], [-0.16, 0, 0], 1, () => {
      F.box(0, 0, 0, 0.35, 0.16, 0.014, C.tuerkis);
      F.rect(0, 0.012, 0.0078, 0.326, 0.136, C.hell);
      leuchtschrift(b, 'PAUSE', 0, 0.042, 0.0092, 0.076, C.rot, { teil: F, dick: 0.1 });
    });
  });
  pause.position.set(M.scan[0] + 0.02, M.oben + 0.012, M.scan[1] + 0.06);
  const mikro = teil('Mikrofon', (b) => {
    const { F } = b;
    const [f, k] = [MIKRO.fuss, MIKRO.kopf];
    F.cyl(f[0], f[1], f[2], 0.05, 0.042, 0.022, C.dunkel, { seg: 16 });
    F.box(f[0], f[1] + 0.02, f[2] + 0.024, 0.022, 0.008, 0.014, C.rot, { skip: 'b' });
    // der Schwanenhals
    const p = Array.from({ length: 8 }, (_, i) => {
      const a = i / 7;
      return [f[0] + (k[0] - f[0]) * a * a, f[1] + 0.02 + (k[1] - f[1] - 0.02) * Math.sin((a * Math.PI) / 2), f[2] + (k[2] - f[2]) * a * a];
    });
    for (let i = 0; i < 7; i++) F.rod(p[i], p[i + 1], 0.0065, C.metall, { seg: 7, caps: i === 6 });
    F.ball(k[0], k[1], k[2], 0.026, C.dunkel, { ws: 12, hs: 9 });
  });
  const bon = bonNetz(core.matte);
  fig.name = 'Kunde';
  fig.position.set(KUNDE.x, M.boden, KUNDE.z);
  fig.rotation.y = KUNDE.ry;
  group.add(naehte, lade, pause, mikro, bon, fig);

  const h = HA.neueHaltung();
  const er = { fig, K: koerper(look), spiel: null, spiele: (fn) => (er.spiel = fn) };
  const ding = {
    band(m) {
      naehte.position.x = NAHT - (((m % NAHT) + NAHT) % NAHT);
    },
    bon: bon.userData.laenge,
    lade(k) {
      lade.position.z = LADE.z + 0.012 - 0.21 * k;
    },
    pause(an) {
      pause.visible = an;
    },
  };
  const ruhe = () => {
    ding.band(0);
    ding.bon(0.09);
    ding.lade(0);
    ding.pause(false);
    er.spiele(null);
  };
  ruhe();
  const update = (t, u, nah = false) => {
    const weg = nah ? 0 : Math.abs(-haus.z - u);
    fig.visible = weg < 170;
    if (!fig.visible) return;
    HA.stehen(h, t, 9, { neugier: er.spiel ? 0.15 : 0.6 });
    er.spiel?.(h, t);
    fig.userData.zeige(h, er.spiel ? 0 : Math.max(0, weg - 8), 0);
  };
  update(0, -1e4);
  return { group, haus, er, ...ding, mikro, ruhe, probe: () => ding.pause(true), update, dispose: () => bon.geometry.dispose() };
}
