// Arme für Mini Adam im Maßstab 1:87 (modellstadt-leben.js modellbauer). Am Kleinen biegt sich der Arm um drei Knochen und
// hat zehn Ringe (models/miniAdam.js); so groß wie ein Kirchturm wäre das am Ellbogen ein geknickter Schlauch. Hier
// bekommt dasselbe Netz mehr Ringe und eine Kette von Knochen: Der Ellbogen liegt als Bogen, und die Drehung der Hand
// verteilt sich über den ganzen Unterarm. Die Haltung kommt weiter von miniAdam.js, update() liest sie nur ab.
import * as THREE from 'three';
import { ADAM_DIM } from '../../models/miniAdam.js';
import { buildAdamGeometry } from '../../models/adamSculpt.js';
import { amStueck } from '../../util.js';

// Maße in Arm-Koordinaten (Ursprung Schulter, gestreckt nach −y) wie in adamSculpt.js
const E = -ADAM_DIM.upperArm;
const HAND = E - ADAM_DIM.foreArm;
const BOGEN = 0.055; // so weit vor dem Ellbogen beginnt der Bogen, so weit dahinter endet er (der Ärmel reicht bis −0,082)
const OBEN = E + BOGEN; // erster und letzter Knochen der Kette, dahinter der Knochen der Hand
const UNTEN = HAND + 0.05;
const KETTE = 12;
const RINGE = 24;
const hoehe = (i) => OBEN + ((UNTEN - OBEN) * i) / (KETTE - 1);
const weich = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Dasselbe Netz, zwischen OBEN und UNTEN in Ringe geschnitten, mit Hautgewichten für die Kette. */
export const feinerArm = (geo) => amStueck(armRaten(geo));
/** feinerArm in Teilen, je Teil ein Ring. */
function* armRaten(geo) {
  const namen = Object.keys(geo.attributes).filter((n) => !n.startsWith('skin'));
  const neu = namen.map((n) => Array.from(geo.attributes[n].array));
  const teil = namen.map((n) => geo.attributes[n].itemSize);
  const iP = namen.indexOf('position');
  const y = (v) => neu[iP][v * 3 + 1];
  const schnitte = new Map();
  // der Punkt der Kante a–b in der Höhe h: Position und alle Angaben des Netzes dazwischen gemittelt
  const schneide = (a, b, h) => {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    let v = schnitte.get(key);
    if (v !== undefined) return v;
    v = neu[iP].length / 3;
    const t = (h - y(a)) / (y(b) - y(a));
    namen.forEach((n, k) => {
      const s = teil[k];
      const w = Array.from({ length: s }, (_, i) => neu[k][a * s + i] * (1 - t) + neu[k][b * s + i] * t);
      const l = n === 'normal' ? Math.hypot(...w) || 1 : 1;
      for (const x of w) neu[k].push(x / l);
    });
    schnitte.set(key, v);
    return v;
  };
  let flaechen = [];
  for (let i = 0; i < geo.index.count; i += 3) flaechen.push([0, 1, 2].map((k) => geo.index.getX(i + k)));
  for (let r = 0; r <= RINGE; r++) {
    const h = OBEN + ((UNTEN - OBEN) * r) / RINGE;
    schnitte.clear();
    const weiter = [];
    for (const f of flaechen) {
      const oben = f.filter((v) => y(v) > h + 1e-5);
      const unten = f.filter((v) => y(v) < h - 1e-5);
      if (!oben.length || !unten.length) {
        weiter.push(f);
        continue;
      }
      for (const seite of [1, -1]) {
        const p = [];
        f.forEach((a, i) => {
          const b = f[(i + 1) % f.length];
          const [da, db] = [seite * (y(a) - h), seite * (y(b) - h)];
          if (da >= -1e-5) p.push(a);
          if ((da > 1e-5 && db < -1e-5) || (da < -1e-5 && db > 1e-5)) p.push(schneide(a, b, h));
        });
        for (let i = 2; i < p.length; i++) weiter.push([p[0], p[i - 1], p[i]]);
      }
    }
    flaechen = weiter;
    yield;
  }
  const n = neu[iP].length / 3;
  const knochen = new Uint16Array(n * 4);
  const gewicht = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const c = Math.min(KETTE - 1, Math.max(0, ((OBEN - y(v)) / (OBEN - UNTEN)) * (KETTE - 1)));
    const i = Math.min(KETTE - 2, Math.floor(c));
    const hand = weich(HAND + 0.065, HAND + 0.025, y(v));
    knochen.set([i, i + 1, KETTE, 0], v * 4);
    gewicht.set([(1 - hand) * (i + 1 - c), (1 - hand) * (c - i), hand, 0], v * 4);
  }
  const g = new THREE.BufferGeometry();
  namen.forEach((name, k) => g.setAttribute(name, new THREE.Float32BufferAttribute(neu[k], teil[k])));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(knochen, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(gewicht, 4));
  g.setIndex(flaechen.flat());
  g.boundingSphere = geo.boundingSphere;
  g.boundingBox = geo.boundingBox;
  return g;
}

// Netz des Kleinen (Faust oder offene Hand) → feines Netz. Die Netze gehören allen Mini Adams (adamSculpt.js), also auch
// die feinen: Jeder Besuch der Stadt baut einen neuen Modellbauer, aber kein neues Netz
const FEIN = new Map();
const fein = (g) => {
  if (!FEIN.has(g)) FEIN.set(g, feinerArm(g));
  return FEIN.get(g);
};
/** Die feinen Netze (Faust und offene Hand, links und rechts) vor dem ersten Besuch bauen, in Teilen. */
export function* armVorrat() {
  const G = buildAdamGeometry();
  for (const g of [G.armL, G.armR, G.armOpenL, G.armOpenR]) {
    if (!FEIN.has(g)) FEIN.set(g, yield* armRaten(g));
  }
}

const Y = new THREE.Vector3(0, 1, 0);
const v3 = () => new THREE.Vector3();
const tmp = { q: new THREE.Quaternion(), unter: new THREE.Quaternion(), oben: v3(), vorn: v3(), achse: v3(), quer: v3() };

/**
 * Die Kette eines Arms (adam.armL oder adam.armR): blendet das Netz des Kleinen aus und legt das feine an seine Stelle.
 * Gibt { haut, update } zurück.
 */
function armKette(adam, arm) {
  const { elbow, hand, skin } = arm.userData;
  const knochen = Array.from({ length: KETTE + 1 }, (_, i) => {
    const k = new THREE.Bone();
    k.position.copy(arm.position);
    k.position.y += i < KETTE ? hoehe(i) : HAND;
    adam.body.add(k);
    return k;
  });
  const haut = new THREE.SkinnedMesh(fein(skin.geometry), skin.material);
  haut.name = skin.name + ' fein';
  haut.position.copy(skin.position);
  adam.body.add(haut);
  // Ruhelage: der Arm gestreckt nach unten, so wie die Knochen jetzt liegen
  adam.root.updateMatrixWorld(true);
  haut.bind(new THREE.Skeleton(knochen));
  skin.visible = false;
  let dreh = 0;
  const update = () => {
    haut.geometry = fein(skin.geometry);
    const { q, unter, oben, vorn, achse, quer } = tmp;
    unter.copy(arm.quaternion).multiply(elbow.quaternion);
    oben.copy(Y).negate().applyQuaternion(arm.quaternion);
    vorn.copy(Y).negate().applyQuaternion(unter);
    const beuge = oben.angleTo(vorn);
    const gebeugt = beuge > 1e-3;
    if (gebeugt) achse.crossVectors(oben, vorn).normalize();
    else achse.set(1, 0, 0);
    quer.crossVectors(achse, oben);
    // was nach dem Beugen noch an Drehung um den Unterarm fehlt; nah am letzten Wert, damit sie nicht umspringt
    q.setFromAxisAngle(achse, gebeugt ? beuge : 0).multiply(arm.quaternion).invert().multiply(unter);
    const d = 2 * Math.atan2(q.y, q.w);
    dreh = d - 2 * Math.PI * Math.round((d - dreh) / (2 * Math.PI));
    if (Math.abs(dreh) > 1.5 * Math.PI) dreh = d;
    const radius = gebeugt ? BOGEN / Math.tan(beuge / 2) : 0;
    knochen.forEach((k, i) => {
      if (i === KETTE) {
        k.position.copy(arm.position).addScaledVector(oben, -E).addScaledVector(vorn, E - HAND);
        k.quaternion.copy(unter).multiply(hand.quaternion);
        return;
      }
      const y = hoehe(i);
      const s = Math.min(1, (OBEN - y) / (2 * BOGEN));
      const a = s * beuge;
      k.position.copy(arm.position);
      if (s >= 1) k.position.addScaledVector(oben, -E).addScaledVector(vorn, E - y);
      else if (gebeugt) k.position.addScaledVector(oben, radius * Math.sin(a) - OBEN).addScaledVector(quer, radius * (1 - Math.cos(a)));
      else k.position.addScaledVector(oben, -y);
      k.quaternion.setFromAxisAngle(achse, gebeugt ? a : 0).multiply(arm.quaternion).multiply(q.setFromAxisAngle(Y, dreh * weich(OBEN, UNTEN, y)));
    });
  };
  return { haut, update };
}

/**
 * Feine Arme für diesen Mini Adam: { update, dispose }. update() nach jedem adam.animate aufrufen; dispose() gibt frei,
 * was ihm allein gehört (die Knochentexturen seiner beiden Ketten).
 */
export function feineArme(adam) {
  const ketten = [adam.armL, adam.armR].map((arm) => armKette(adam, arm));
  const update = () => ketten.forEach((k) => k.update());
  // die offene Hand zum Winken gleich mit bauen, nicht erst beim ersten Gruß
  adam.animate(0, { wave: 1 });
  update();
  adam.animate(0);
  update();
  return { update, dispose: () => ketten.forEach((k) => k.haut.skeleton.dispose()) };
}
