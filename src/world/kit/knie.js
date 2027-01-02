// Knie: Ein Stab (Part.rod, ein schlanker Part.cyl) ist an beiden Enden gerade abgeschnitten. Wo zwei im Winkel
// aneinanderstießen, klaffte außen ein Keil: Das Rohr am Nasenbrunnen in Gersfeld sah zerbrochen aus (der Besitzer am
// 24.12.2026: „Bei diesem Brunnen ist das Rohr kaputt.“), dazu Hähne, Hebel, Kurbeln, Geländer, Bögen und Ellbogen an vielen
// anderen. Am Ende eines Baus, den man aus der Nähe sieht (Bau.zu), schließt schliesseKnie sie alle. Bis SCHARF werden
// beide Stäbe auf Gehrung geschnitten, so wird aus einer Kette kurzer Stäbe ein glattes Rohr. In einen schärferen Knick,
// und wo mehr als zwei zusammenkommen, kommt eine Kugel in ihrer Farbe.
import * as THREE from 'three';

const SCHARF = 1.75; // Knick in Radiant (100°)
const SANFT = 0.72; // Kosinus des Knicks, bis zu dem das Licht rund über die Gehrung läuft (wie crease in Part.lathe)
const NAH = 0.6; // so weit (in Halbmessern) dürfen die beiden Enden auseinanderliegen
const GLEICH = 0.7; // dünner im Verhältnis: ein Zapfen an einer Welle, eine Sprosse am Reif, kein Knie

/** Beide Enden eines Stabs merken, im Maß des Bausteins. Seine Ecken im Eimer teil: ab von. */
export function merkeStab(teil, von, p0, p1, r0, r1, col, seg) {
  const { bau } = teil;
  const m = bau.m.clone();
  const mass = m.getMaxScaleOnAxis();
  const [a, b] = [p0, p1].map((p) => new THREE.Vector3(...p).applyMatrix4(m));
  const lang = a.distanceTo(b);
  if (lang < 0.2 * mass * Math.max(r0, r1)) return; // eine Scheibe
  const stab = { teil, von, bis: teil.ecken, lang, m, col, seg, recol: bau.recol, weich: bau.weich, nebenher: bau.nebenher };
  const hin = b.clone().sub(a).divideScalar(lang);
  bau.enden.push({ stab, ort: a, hin: hin.clone().negate(), r: r0, dick: r0 * mass }, { stab, ort: b, hin, r: r1, dick: r1 * mass });
}

/** Eine Kugel merken: Wo schon eine sitzt, ist das Knie zu. */
export function merkeKugel({ bau }, x, y, z, r, { sx = 1, sy = 1, sz = 1 }) {
  bau.kugeln.push({ ort: new THREE.Vector3(x, y, z).applyMatrix4(bau.m), r: r * Math.min(sx, sy, sz) * bau.m.getMaxScaleOnAxis() });
}

const v = new THREE.Vector3();
const w = new THREE.Vector3();

/**
 * Die Ecken eines Stabendes reihum (Winkel um mitte in der Ebene mit der Normalen n), jede einmal: [{ ort, licht, a }, …].
 * In jedem Eintrag von ring steht danach seine Ecke.
 */
function reihum(ring, mitte, n) {
  const ecken = [];
  const u = ring[0].ort.clone().sub(mitte).normalize();
  const q = n.clone().cross(u);
  for (const e of ring) {
    e.ecke = ecken.find((c) => c.ort.distanceToSquared(e.ort) < 1e-10);
    if (e.ecke) continue;
    v.copy(e.ort).sub(mitte);
    ecken.push((e.ecke = { ort: e.ort, licht: e.licht, a: Math.atan2(v.dot(q), v.dot(u)) }));
  }
  return ecken.sort((c, d) => c.a - d.a);
}

/** Zwei Stabenden auf der Ebene zwischen ihnen zusammenfügen, Ecke auf Ecke und dort gleich dick. */
function gehrung(a, b, knick) {
  const n = a.hin.clone().sub(b.hin).normalize();
  const mitte = a.ort.clone().lerp(b.ort, 0.5);
  const dick = (a.dick + b.dick) / 2;
  const rund = Math.cos(knick) > SANFT;
  const passt = a.stab.seg === b.stab.seg;
  // die Ecken beider Enden auf dem Schnitt
  const [ringA, ringB] = [a, b].map((e) => {
    const { stab, ort, hin } = e;
    const { p, n: N } = stab.teil.roh;
    const ring = [];
    for (let i = 3 * stab.von; i < 3 * stab.bis; i += 3) {
      const tief = v.fromArray(p, i).sub(ort).dot(hin);
      if (tief < -1e-4 * stab.lang) continue; // sein anderes Ende
      v.addScaledVector(hin, -tief).multiplyScalar(dick / e.dick).add(ort);
      v.addScaledVector(hin, (mitte.dot(n) - v.dot(n)) / hin.dot(n));
      if (Math.abs(w.fromArray(N, i).dot(hin)) > 0.95) {
        (passt ? mitte : v).toArray(p, i); // der Deckel liegt jetzt innen: auf einen Punkt zusammen
        continue;
      }
      if (rund) w.addScaledVector(n, -w.dot(n)).normalize();
      ring.push({ p, N, i, ort: v.clone(), licht: w.clone() });
    }
    return ring;
  });
  if (passt) {
    // Reihum verteilt, so dicht wie möglich beieinander. Bis zum 2.1.2027 nahm jede Ecke von b die nächste von a. Bei wenigen
    // Ecken nahmen manchmal zwei dieselbe, eine ging leer aus, und dort klaffte ein Dreieck: an der Schwinge des großen Raben in
    // Frankfurt (Oder), am Bogen in Neustadt-Glewe (Audit 11, R84-A230)
    const A = reihum(ringA, mitte, n);
    const B = reihum(ringB, mitte, n);
    const m = A.length;
    const weit = (s) => B.reduce((summe, c, j) => summe + c.ort.distanceToSquared(A[(j + s) % m].ort), 0);
    const s = A.map((_, k) => weit(k)).reduce((best, x, k, alle) => (x < alle[best] ? k : best), 0);
    B.forEach((c, j) => (c.ziel = A[(j + s) % m]));
    for (const e of ringB) {
      e.ort = e.ecke.ziel.ort;
      if (rund) e.licht = e.ecke.ziel.licht;
    }
  }
  for (const { p, N, i, ort, licht } of [...ringA, ...ringB]) {
    ort.toArray(p, i);
    licht.toArray(N, i);
  }
}

/** Alle Knie eines Baus schließen (Bau.done). */
export function schliesseKnie(bau) {
  const fertig = new Set();
  // nach x geordnet: Was zusammenkommt, steht in der Reihe nah beieinander
  const reihe = bau.enden.sort((a, b) => a.ort.x - b.ort.x);
  reihe.forEach((e, i) => (e.nr = i));
  for (const a of [...reihe].sort((x, y) => y.dick - x.dick)) {
    if (fertig.has(a)) continue;
    const { ort, dick, stab } = a;
    const nah = [];
    for (const s of [-1, 1]) for (let i = a.nr + s, e; (e = reihe[i]) && Math.abs(e.ort.x - ort.x) < NAH * dick; i += s) {
      if (e.dick >= GLEICH * dick && e.stab !== stab && !fertig.has(e) && e.ort.distanceTo(ort) < NAH * dick) nah.push(e);
    }
    if (!nah.length) continue;
    // die Enden genau an diesem Punkt, sonst die gleich daneben
    const genau = nah.filter((e) => e.ort.distanceTo(ort) < 0.05 * dick);
    const hier = genau.length ? genau : nah;
    for (const e of [a, ...hier]) fertig.add(e);
    const knick = Math.max(...hier.map((e) => Math.PI - a.hin.angleTo(e.hin)).filter((k) => k < 3));
    if (!(knick > 0.03) || bau.kugeln.some((k) => k.r > 0.9 * dick && k.ort.distanceTo(ort) < 0.7 * dick)) continue;
    const [b] = hier;
    if (hier.length === 1 && knick < SCHARF && dick * Math.tan(knick / 2) < 0.5 * Math.min(stab.lang, b.stab.lang)) {
      gehrung(a, b, knick);
      continue;
    }
    // mitten zwischen den Enden, so dick wie der Stab zwischen seinen Kanten und seinen Flächen
    const mitte = hier.reduce((m, e) => m.add(e.ort), ort.clone()).divideScalar(hier.length + 1).applyMatrix4(stab.m.clone().invert());
    const kugel = () => stab.teil.ball(...mitte, (a.r * (1 + Math.cos(Math.PI / stab.seg))) / 2, stab.col, { laub: false });
    bau.recol = stab.recol;
    bau.weich = stab.weich;
    bau.push(stab.m);
    if (stab.nebenher) bau.beiwerk(kugel);
    else kugel();
    bau.pop();
  }
}
