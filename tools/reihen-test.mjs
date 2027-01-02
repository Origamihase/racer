// Reihen von Bäumen, Büschen und Häusern (src/world/rowcull.js) ohne Grafik: node tools/reihen-test.mjs
//
// Die Reihen sollen nur Rechenzeit sparen. Dass ein Durchgang weniger zeichnet, ändert am Bild nichts, solange keine
// Instanz fehlt, von der die Kamera etwas sehen könnte. Das hängt an einer Kette, die hier Glied für Glied nachgerechnet
// wird:
//   1. curveBound (src/curve.js): Was in einem Quader der geraden Welt liegt, liegt nach dem Biegen in der Kugel, die
//      curveBound liefert – auf erdachten Bahnen (enger und steiler als alles im Spiel, mit Stauchung innen in der
//      Kurve und Rückfaltung nach einer Schleife), auf Bahnen, deren Kurs zwischen den Stützstellen anders dreht, als
//      ihre Krümmung sagt (so schreibt course.fill sie), und auf den echten Bahnen von Fahrten über die Karte.
//   2. RowCull: Buchführung der Quader, ein Ergebnis je Durchgang (Kamera und Bild), neuer Stand der Bahn, Haken an
//      den Netzen (cullByRows); die Kugel im Sichtkörper genau so groß und so hoch, wie die Hülle sagt.
//   3. PropSet.fill (Bewuchs der XXL-Welt) und Scenery.pack (Rand der Autobahn): Nichts geht verloren, nichts steht
//      doppelt, jede Instanz liegt in ihrer Reihe, mit allen Eckpunkten in deren Quader und nach dem Biegen in
//      dessen Kugel.
//   4. Kameras wie im Spiel (Sicht, Drohne, Rückspiegel, Seitenfenster, Schattenkarten) und beliebige dazu, auf
//      echten Fahrten: Kein Eckpunkt einer weggelassenen Instanz liegt im Sichtkörper, weder hinter der letzten noch
//      vor der ersten gezeichneten Reihe. Dazu, wie viel die Reihen sparen.
// Seit Paket B1 der Ausbaustufe (Stylized 3D) zeigen Bäume und Büsche je nach Abstand eine von drei Formen. Am Bild
// soll auch das nichts ändern, was auffällt (die Formen selbst vergleicht tools/formen-test.mjs); hier wird geprüft,
// dass jede Instanz genau einmal und in der richtigen Form gezeichnet wird:
//   5. Feste Fälle auf gerader Bahn, von Hand nachgerechnet: Schwellen je Art von Durchgang, das Auge (Kamera, fremdes
//      Auge, herangeholte Ferne), große Pflanzen (ihre Reihe wechselt um ihren Maßstab später), die Stücke eines
//      Durchgangs und ihre Reihenfolge, das Zusammenlegen kleiner Stücke, Stellvertreter und ihre Sichten auf die
//      Puffer.
//   6. Der Abstand einer Reihe zum Auge gegen die wahre gebogene Welt, dicht abgetastet: nie nennenswert zu weit.
//   7. Auf den Füllungen und Fahrten aus 3. und 4.: Das Netz selbst zeichnet nichts, seine Haken genau die Stücke der
//      Regel (hier ein zweites Mal von Hand geschrieben: wantParts); unabhängig davon nachgezählt, dass jede Instanz
//      der sichtbaren Reihen genau einmal gezeichnet wird und keine in gröberer Form näher am Auge steht, als ihre
//      Schwelle erlaubt – die Schwelle mal ihrem eigenen Maßstab, aus ihrer Lage im Netz gelesen; dazu, dass jede
//      Reihe genau den Maßstab ihrer größten Pflanze führt.
//   8. Die Schattenkarte der Sonne ist von den Formen der Ferne ausgenommen (rowcull.js FORMEN, „schatten“: gemessen
//      auf dem Laptop war sie mit ihnen an einer Stelle langsamer als ohne): Sie zeichnet von jedem Netz genau, was
//      sie vor Paket B1 zeichnete – alle Instanzen von der ersten bis zum Ende der letzten Reihe, die sie sehen kann,
//      in der Nahform, in einem Aufruf (vorB1). Feste Fälle in 5., auf den Füllungen und Fahrten in 7. für jede Kamera
//      dieser Art. Bis Paket B2 hielt der Prüfstand sie dafür gegen den Prüfschalter „wie vor Paket B1“
//      (setRowLod(false)); der ist mit B2 samt dem alten Zeichenweg entfallen, die Regel steht seitdem hier.
// Den Vergleich der fertigen Bilder (mit und ohne Reihen, Punkt für Punkt) macht der Browser: __MA.rowCull,
// __MA.rowFirst und __MA.redraw() mit ?debug. Er zeigt, ob eine Reihe fehlt; die Reihenfolge der Instanzen ist in
// beiden Bildern die der Reihen. Gegenüber dem Stand vor den Reihen ist sie eine andere: Wo zwei Pflanzen ineinander
// stehen, kann an einzelnen Bildpunkten gleicher Tiefe die andere vorn liegen (siehe rowcull.js).
import * as THREE from 'three';
import * as G from '../src/map/graph.js';
import * as shapes from '../src/map/shapes.js';
import { sectionWater } from '../src/map/crossings.js';
import { Trip } from '../src/game/trip.js';
import { Player } from '../src/game/player.js';
import { Course, MapPlanner, PROBE, bendAt } from '../src/game/course.js';
import { curveTable, curveAt, curvePoint, curveBound, CURVE_N as N, CURVE_D0 as D0, CURVE_DS as DS } from '../src/curve.js';
import { limitsFor, autoTarget, autoDrive, AUTO, Arrival } from '../src/world/xxl/plan.js';
import { ROW, FORMEN, STUECK, RowCull, cullByRows, rowBox, rowStats, setRowCull } from '../src/world/rowcull.js';

let fails = 0;
const check = (ok, text) => {
  if (!ok) fails++;
  console.log((ok ? '  ✓ ' : '  ✗ ') + text);
};
/** Sammelt Verstöße einer Massenprüfung: n zählt alle, die ersten vier bleiben als Text. */
const tally = () => ({ n: 0, first: [] });
const miss = (t, text) => {
  if (t.n++ < 4) t.first.push(text());
};
const told = (t) => (t.n ? `${t.n} Verstöße, z. B. ${t.first.join(' · ')}` : 'kein Verstoß');
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f1 = (v) => v.toFixed(1);
const pct = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(0)} %`;

// --- erdachte Bahnen ------------------------------------------------------------------------------------------------
/** Stücke mit festem Wert (oft 0) und Übergängen dazwischen, höchstens ±max. */
function profile(rnd, max, hold = 60) {
  const out = new Float64Array(N);
  let j = 0;
  let v = 0;
  while (j < N) {
    const target = rnd() < 0.35 ? 0 : (rnd() * 2 - 1) * max;
    const ramp = 1 + Math.floor(rnd() * 14);
    for (let i = 1; i <= ramp && j < N; i++, j++) out[j] = v + ((target - v) * i) / ramp;
    v = target;
    for (let i = Math.floor(rnd() * hold); i > 0 && j < N; i--, j++) out[j] = v;
  }
  return out;
}
/** Bezugslinie: Autobahn (0) oder Mittellinie (7,25) und Wechsel dazwischen von einer Stützstelle zur nächsten. */
function refLine(rnd) {
  const out = new Float64Array(N);
  let j = 0;
  while (j < N) {
    const v = [0, 7.25, 7.25, -7.25, 3.5][Math.floor(rnd() * 5)];
    for (let i = 8 + Math.floor(rnd() * 150); i > 0 && j < N; i--, j++) out[j] = v;
  }
  return out;
}
/**
 * Die Tabelle aus Krümmung K, Steigung GR und Bezugslinie XR, wie course.fill sie schreibt: Kurs und Höhe aufsummiert
 * (am Spieler, d = 0, beide 0), die Lage der Linie x = 0 mit Q' = (1 − xr · kappa) · T (Simpson), am Spieler 0.
 * tilt: Rest, um den der Kurs danach noch gedreht wird, während die Lage stehen bleibt. course.fill zieht am Ende ab,
 * was die Hermite-Form am Spieler vom genauen Kurs abweicht (siehe tableTilt).
 */
function setTable(K, GR, XR, tilt = 0) {
  const TH = new Float64Array(N);
  const Y = new Float64Array(N);
  for (let j = 0; j + 1 < N; j++) {
    TH[j + 1] = TH[j] + (DS * (K[j] + K[j + 1])) / 2;
    Y[j + 1] = Y[j] + (DS * (GR[j] + GR[j + 1])) / 2;
  }
  writeTable(K, TH, Y, GR, XR, tilt);
}
/** Dasselbe mit gegebenem Kurs TH und gegebener Höhe Y an den Stützstellen (sie müssen nicht die Trapezsummen sein). */
function writeTable(K, TH, Y, GR, XR, tilt = 0) {
  const QX = new Float64Array(N);
  const QZ = new Float64Array(N);
  // Kurs am Spieler 0, in der Hermite-Form, die der Shader liest
  const u = -D0 / DS;
  const j0 = Math.floor(u);
  const t = u - j0;
  const t2 = t * t;
  const t3 = t2 * t;
  const th0 = (2 * t3 - 3 * t2 + 1) * TH[j0] + (t3 - 2 * t2 + t) * DS * K[j0] + (3 * t2 - 2 * t3) * TH[j0 + 1] + (t3 - t2) * DS * K[j0 + 1];
  for (let j = 0; j < N; j++) TH[j] -= th0;
  for (let j = 0; j + 1 < N; j++) {
    const tm = 0.5 * (TH[j] + TH[j + 1]) + (DS * (K[j] - K[j + 1])) / 8;
    const fa = 1 - XR[j] * K[j];
    const fb = 1 - XR[j + 1] * K[j + 1];
    const fm = 1 - 0.25 * (XR[j] + XR[j + 1]) * (K[j] + K[j + 1]);
    QX[j + 1] = QX[j] - (DS / 6) * (fa * Math.sin(TH[j]) + 4 * fm * Math.sin(tm) + fb * Math.sin(TH[j + 1]));
    QZ[j + 1] = QZ[j] - (DS / 6) * (fa * Math.cos(TH[j]) + 4 * fm * Math.cos(tm) + fb * Math.cos(TH[j + 1]));
  }
  for (let j = 0; j < N; j++) curveTable.set(j, QX[j], QZ[j], TH[j], Y[j], K[j], XR[j], GR[j]);
  // am Spieler Lage und Höhe 0
  const c = curveAt(0);
  const [qx, qz, y] = [c.x, c.z, c.y];
  for (let j = 0; j < N; j++) curveTable.set(j, QX[j] - qx, QZ[j] - qz, TH[j] - tilt, Y[j] - y, K[j], XR[j], GR[j]);
  curveTable.commit();
}
/**
 * Rest des Kurses in der Tabelle (rad): Um so viel ist die Linie x = 0 gegen den gespeicherten Kurs gedreht. Gemessen
 * am Spieler: Richtung der Sehne zwischen zwei Stützstellen gegen dieselbe Simpson-Summe, mit der course.fill die Lage
 * aufsummiert. curveBound rechnet mit einer Linie, die ihrem Kurs folgt; den Rest muss die Luft der Hülle tragen.
 */
function tableTilt() {
  const D = curveTable.data;
  const j = Math.floor(-D0 / DS);
  const a = j * 4;
  const b = (N + j) * 4;
  const [ta, tb, ka, kb, xa, xb] = [D[a + 2], D[a + 6], D[b], D[b + 4], D[b + 1], D[b + 5]];
  const tm = 0.5 * (ta + tb) + (DS * (ka - kb)) / 8;
  const fa = 1 - xa * ka;
  const fb = 1 - xb * kb;
  const fm = 1 - 0.25 * (xa + xb) * (ka + kb);
  const sx = -(fa * Math.sin(ta) + 4 * fm * Math.sin(tm) + fb * Math.sin(tb));
  const sz = -(fa * Math.cos(ta) + 4 * fm * Math.cos(tm) + fb * Math.cos(tb));
  const cx = D[a + 4] - D[a];
  const cz = D[a + 5] - D[a + 1];
  return Math.atan2(sx * cz - sz * cx, sx * cx + sz * cz);
}
// So viel Rest steckt in den erdachten Bahnen (±), und so viel dürfen die echten höchstens haben
const TILT = 1e-3;
const tilted = (rnd) => (rnd() * 2 - 1) * TILT;
const zeros = () => new Float64Array(N);
const BAHNEN = {
  // die Grenzen des Spiels (course.js KINDS: Landstraße bis R 110 m und 10 % Steigung)
  'wie im Spiel': (rnd) => setTable(profile(rnd, 1 / 110), profile(rnd, 0.1), refLine(rnd), tilted(rnd)),
  // doppelt so eng und steiler
  'enger und steiler': (rnd) => setTable(profile(rnd, 1 / 55), profile(rnd, 0.16), refLine(rnd), tilted(rnd)),
  // lange Bögen in eine Richtung: Schleifen, die ferne Welt fällt auf die nahe zurück (FOLD in curve.js)
  Schleifen: (rnd) => {
    const K = zeros();
    const k = (rnd() < 0.5 ? -1 : 1) / (110 + rnd() * 500);
    const from = 40 + Math.floor(rnd() * 120);
    for (let j = from; j < N; j++) K[j] = k * Math.min(1, (j - from) / 8);
    setTable(K, profile(rnd, 0.06), refLine(rnd), tilted(rnd));
  },
  gerade: () => {
    curveTable.flat();
    curveTable.commit();
  },
};

// --- 1. curveBound ---------------------------------------------------------------------------------------------------
const _s = new THREE.Sphere();
const _p = new THREE.Vector3();

/** Ein Quader der geraden Welt (Mitte cx, cy, d; halbe Kanten ex, ey, ez): Liegt nach dem Biegen jeder seiner Punkte in der Hülle? */
function boxCheck(rnd, acc, ex, ey, ez, cx, cy, d) {
  _s.center.set(cx, cy, -d);
  _s.radius = ex;
  // (ein Würfel auch in der Kurzform: curveBound(Kugel) nimmt den Würfel um sie)
  if (ex === ey && ex === ez) curveBound(_s);
  else curveBound(_s, ex, ey, ez);
  const R = _s.radius;
  const bx = _s.center.x;
  const by = _s.center.y;
  const bz = _s.center.z;
  let far = 0;
  const one = (x, y, z) => {
    curvePoint(_p.set(cx + x * ex, cy + y * ey, -d + z * ez));
    const dist = Math.hypot(_p.x - bx, _p.y - by, _p.z - bz);
    if (dist > far) far = dist;
  };
  // Mitte, Ecken, Kanten- und Flächenmitten: dort stehen die äußersten Punkte
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) one(x, y, z);
  // dazu Punkte irgendwo im Quader und auf seinen Seiten
  for (let k = 0; k < 22; k++) {
    const q = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1];
    if (k & 1) q[k % 3] = k & 2 ? 1 : -1;
    one(q[0], q[1], q[2]);
  }
  acc.n++;
  acc.points += 49;
  if (far > R + 1e-6) miss(acc.out, () => `Quader x=${f1(cx)} y=${f1(cy)} d=${f1(d)}, halbe Kanten ${f1(ex)} × ${f1(ey)} × ${f1(ez)}: Punkt ${f1(far)} m vom Mittelpunkt der Hülle, Radius ${f1(R)}`);
  acc.slack = Math.min(acc.slack, R - far);
  acc.ratio += R / Math.max(far, 1e-9);
}
/** Zufällige Quader der geraden Welt: Liegt nach dem Biegen jeder ihrer Punkte in der Hülle von curveBound? */
function hullCheck(rnd, boxes, acc) {
  for (let i = 0; i < boxes; i++) {
    // halbe Kanten quer, hoch, längs: kleine Dinge, Reihen nah an der Straße, Reihen in der Ferne (auch geschert:
    // sehr breit), große Würfel
    const kind = rnd();
    let ex;
    let ey;
    let ez;
    if (kind < 0.2) ex = ey = ez = 0.5 + rnd() * 6;
    else if (kind < 0.5) [ex, ey, ez] = [15 + rnd() * 50, 2 + rnd() * 14, 20 + rnd() * 25];
    else if (kind < 0.8) [ex, ey, ez] = [60 + rnd() * 340, 3 + rnd() * 20, 20 + rnd() * 40];
    else ex = ey = ez = 60 + rnd() * 240;
    const cx = (rnd() * 2 - 1) * (rnd() < 0.6 ? 140 : 900);
    const cy = -8 + rnd() * 50;
    // meist in der Tabelle, manchmal an ihren Enden und darüber hinaus
    const d = rnd() < 0.1 ? (rnd() < 0.5 ? D0 - 60 + rnd() * 120 : D0 + N * DS - 120 + rnd() * 300) : -420 + rnd() * 3900;
    boxCheck(rnd, acc, ex, ey, ez, cx, cy, d);
  }
}
/**
 * Breite, kurze Quader quer über einem Wechsel der Bezugslinie (xr springt dort von einer Stützstelle zur nächsten,
 * und alles, was neben der Straße steht, springt quer mit): Zufallsquader treffen diese Stellen zu selten so, dass es
 * auf den Sprung ankommt.
 */
function jumpCheck(rnd, boxes, acc) {
  const D = curveTable.data;
  const at = [];
  for (let j = 0; j + 1 < N; j++) if (D[(N + j) * 4 + 1] !== D[(N + j + 1) * 4 + 1]) at.push(j);
  for (let i = 0; at.length && i < boxes; i++) {
    const d = D0 + (at[Math.floor(rnd() * at.length)] + rnd()) * DS;
    boxCheck(rnd, acc, 60 + rnd() * 340, 3 + rnd() * 20, 0.5 + rnd() * 8, (rnd() * 2 - 1) * (rnd() < 0.6 ? 140 : 900), -8 + rnd() * 50, d);
  }
}
/**
 * Steife Körper (CURVE_STEIF: Häuser und Kirchen der Dörfer): Sie biegen sich nicht, reichen also in der Kurve weiter als
 * das, was beim Biegen aus ihrem Quader wird. Fuß irgendwo im Quader, Punkte bis weit Meter waagrecht um ihn und noch im
 * Quader: Liegt jeder in der Hülle, die von weit weiß (steif)? ohne zählt, wie viele der Quader es ohne diese Angabe täten.
 */
function steifCheck(rnd, boxes, acc) {
  for (let i = 0; i < boxes; i++) {
    const weit = 4 + rnd() * 18;
    const [ex, ey, ez] = [weit * (1 + rnd() * 4), 4 + rnd() * 30, weit * (1 + rnd() * 1.5)];
    const cx = (rnd() * 2 - 1) * (rnd() < 0.7 ? 60 : 400);
    const cy = -8 + rnd() * 40;
    const d = rnd() < 0.05 ? D0 + N * DS - 120 + rnd() * 200 : -420 + rnd() * 3900;
    _s.center.set(cx, cy, -d);
    const eng = curveBound(_s, ex, ey, ez).radius;
    _s.center.set(cx, cy, -d);
    const R = curveBound(_s, ex, ey, ez, weit).radius;
    let far = 0;
    for (let k = 0; k < 48; k++) {
      const [x, z] = [rnd() * 2 - 1, rnd() * 2 - 1];
      _f.set(cx + (k & 1 ? x : Math.sign(x)) * ex, cy - ey * rnd(), -d + (k & 2 ? z : Math.sign(z)) * ez);
      const w = k & 4 ? rnd() * 2 * Math.PI : (Math.floor(rnd() * 4) * Math.PI) / 2;
      _p.set(_f.x + Math.cos(w) * weit, cy + (rnd() * 2 - 1) * ey, _f.z + Math.sin(w) * weit);
      if (Math.abs(_p.x - cx) > ex || Math.abs(_p.z + d) > ez) continue;
      far = Math.max(far, curvePoint(_p, _f).distanceTo(_s.center));
      acc.points++;
    }
    acc.n++;
    if (far > R + 1e-6) miss(acc.out, () => `Quader x=${f1(cx)} d=${f1(d)}, halbe Kanten ${f1(ex)} × ${f1(ey)} × ${f1(ez)}, Körper bis ${f1(weit)} m um seinen Fuß: Punkt ${f1(far)} m vom Mittelpunkt, Radius ${f1(R)}`);
    if (far > eng) acc.ohne++;
    acc.slack = Math.min(acc.slack, R - far);
    acc.ratio += R / Math.max(eng, 1e-9);
  }
}
const _f = new THREE.Vector3();
const newAcc = () => ({ n: 0, points: 0, out: tally(), slack: Infinity, ratio: 0 });
const accText = (a) => `${a.n} Quader, ${a.points} Punkte: ${told(a.out)} (knappster Punkt ${a.slack.toFixed(2)} m innen, Hülle im Mittel ${(a.ratio / a.n).toFixed(2)}-mal so weit wie ihr fernster Punkt)`;

console.log('curveBound: Die Hülle enthält alles, was vor dem Biegen im Quader lag');
{
  const rnd = rng(7);
  const rndJ = rng(41);
  const jumps = newAcc();
  for (const [name, make] of Object.entries(BAHNEN)) {
    const acc = newAcc();
    const tables = name === 'gerade' ? 1 : 40;
    for (let t = 0; t < tables; t++) {
      make(rnd);
      hullCheck(rnd, 250, acc);
      jumpCheck(rndJ, 40, jumps);
    }
    check(acc.out.n === 0 && acc.slack >= 0, `Bahnen „${name}“ (${tables}): ${accText(acc)}`);
  }
  check(jumps.n > 4000 && jumps.out.n === 0 && jumps.slack >= 0, `… und quer über den Wechseln der Bezugslinie: ${accText(jumps)}`);
  const rndS = rng(53);
  for (const [name, make] of Object.entries(BAHNEN)) {
    const acc = { ...newAcc(), ohne: 0 };
    for (let t = 0; t < (name === 'gerade' ? 1 : 40); t++) {
      make(rndS);
      steifCheck(rndS, 300, acc);
    }
    check(acc.out.n === 0 && acc.slack >= 0 && (acc.ohne > 0 || name === 'gerade' || name === 'wie im Spiel'), `steife Körper, Bahnen „${name}“: ${acc.n} Quader, ${acc.points} Punkte: ${told(acc.out)} (knappster ${acc.slack.toFixed(2)} m innen, Hülle im Mittel ${(acc.ratio / acc.n).toFixed(2)}-mal so weit wie ohne sie; ohne sie ragten ${acc.ohne} heraus)`);
  }
  // (die Messung des Rests selbst: Was setTable hineindreht, findet tableTilt wieder)
  setTable(profile(rnd, 1 / 110), profile(rnd, 0.1), refLine(rnd), 0.0007);
  const found = Math.abs(tableTilt());
  setTable(profile(rnd, 1 / 110), profile(rnd, 0.1), refLine(rnd));
  check(Math.abs(found - 0.0007) < 2e-5 && Math.abs(tableTilt()) < 2e-5, `die erdachten Bahnen tragen bis ${TILT * 1000} mrad Rest im Kurs (tableTilt misst ihn: ${(found * 1000).toFixed(2)} von 0,70 mrad, ohne Rest ${(Math.abs(tableTilt()) * 1000).toFixed(2)})`);
  // die gerade Welt biegt nichts: Dort darf die Hülle kaum größer sein als die Kugel selbst
  curveTable.flat();
  curveTable.commit();
  _s.center.set(40, 6, -900);
  curveBound(_s, 45, 9, 30);
  const diag = Math.hypot(45, 9, 30);
  check(Math.abs(_s.center.x - 40) < 1e-9 && Math.abs(_s.center.y - 6) < 1e-9 && Math.abs(_s.center.z + 900) < 1e-9 && _s.radius >= diag && _s.radius < diag * 1.03 + 0.3, `gerade Welt: Ein Quader 90 × 18 × 60 m bleibt, wo er ist; Hülle ${_s.radius.toFixed(2)} m bei ${diag.toFixed(2)} m halber Diagonale`);
}

// --- Bahnen, deren Kurs nicht die Trapezsumme der Krümmung ist ---------------------------------------------------------
// course.fill schreibt den genauen Kurs des Straßenprofils in die Tabelle (course.js walk): Das Profil hat die Krümmung
// alle 5 m und verbindet sie gerade, die Tabelle tastet alle 7,5 m ab. Wo die Krümmung sich biegt (Anfang und Ende
// eines Übergangs, Spitze eines kurzen Bogens), ist der Unterschied der Kurse zweier Stützstellen nicht die Trapezsumme
// ihrer kappa: Dazwischen dreht der Kurs schneller oder langsamer, als kappa sagt, und was weit neben der Straße steht,
// wandert entsprechend weiter (curveBound: v). Die erdachten Bahnen oben kennen das nicht, und Zufallsquader treffen
// die wenigen Stellen kaum: Hier wird gezielt dort geprüft, weit draußen und mit kleinen Quadern.
const sstep = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** Schlange aus Bögen wie in course.js (bendAt): meist spitz (nur Übergänge), dicht an dicht, bis Krümmung k. */
function snake(rnd, from, to, k, t) {
  const out = [];
  let a = from;
  let sign = rnd() < 0.5 ? 1 : -1;
  while (a < to) {
    const A = sign * (rnd() < 0.6 ? k * t * (0.9 + 0.0999 * rnd()) : 0.5 + rnd() * 1.5);
    const e = bendAt(a, A, k, t);
    out.push(e);
    a = e.b + (rnd() < 0.7 ? 0 : rnd() * 30);
    if (rnd() < 0.8) sign = -sign;
  }
  return out;
}
/**
 * Tabelle aus einem Profil wie in course.js: Krümmung der Bögen alle 5 m (weiche Übergänge), gerade verbunden; der
 * Kurs ist ihr genaues Integral; abgetastet alle DS Meter ab der Weg-Stelle phase.
 */
function sampledTable(bends, phase, XR) {
  const PDS = 5;
  const n = Math.ceil((phase + N * DS) / PDS) + 2;
  const kp = new Float64Array(n);
  for (const e of bends) {
    for (let i = Math.max(0, Math.floor(e.a / PDS)); i <= Math.min(n - 1, Math.ceil(e.b / PDS)); i++) {
      const s = i * PDS;
      if (s <= e.a || s >= e.b) continue;
      kp[i] += e.k * (s - e.a < e.t ? sstep((s - e.a) / e.t) : e.b - s < e.t ? sstep((e.b - s) / e.t) : 1);
    }
  }
  const tp = new Float64Array(n);
  for (let i = 1; i < n; i++) tp[i] = tp[i - 1] + 0.5 * PDS * (kp[i - 1] + kp[i]);
  const K = zeros();
  const TH = zeros();
  for (let j = 0; j < N; j++) {
    const s = phase + j * DS;
    const i = Math.min(n - 2, Math.floor(s / PDS));
    const tau = s - i * PDS;
    const dk = kp[i + 1] - kp[i];
    K[j] = kp[i] + (dk * tau) / PDS;
    TH[j] = tp[i] + tau * (kp[i] + (dk * tau) / (2 * PDS));
  }
  writeTable(K, TH, zeros(), zeros(), XR);
}
/** Wie weit der Kurs der Tabelle zwischen zwei Stützstellen von der Trapezsumme abweicht: je Stück, in rad. */
function trapezGaps() {
  const D = curveTable.data;
  const out = new Float64Array(N - 1);
  for (let j = 0; j + 1 < N; j++) out[j] = D[(j + 1) * 4 + 2] - D[j * 4 + 2] - (DS * (D[(N + j) * 4] + D[(N + j + 1) * 4])) / 2;
  return out;
}
/**
 * Quader gezielt an den Stücken mit der größten Abweichung: klein bis reihenlang, auf der Straße, nah und sehr weit
 * daneben, innen und außen (xs: ihre Querlagen). Punkte dicht längs (der äußerste liegt zwischen den Stützstellen).
 * (Auf der Straße sind breite, lange Quader am knappsten für den Schrägfaktor: Dort sind Länge und Breite ähnlich.)
 */
const FAR_OUT = [-2000, -900, -400, -150, -40, -12, 0, 12, 40, 150, 400, 900, 2000];
function gapCheck(rnd, acc, xs = FAR_OUT) {
  const gaps = trapezGaps();
  const order = Array.from(gaps.keys()).sort((a, b) => Math.abs(gaps[b]) * (0.5 + rnd()) - Math.abs(gaps[a]) * (0.5 + rnd()));
  for (let c = 0; c < 10; c++) {
    const j = order[c];
    acc.gap = Math.max(acc.gap, Math.abs(gaps[j]));
    for (const frac of [0, 0.25, 0.5, 0.75]) {
      const d = D0 + (j + frac) * DS;
      for (const ez of [0.5, 2, 3.75, 7.5, 15, 25]) {
        for (const cx of xs) {
          const ex = [0, 3, 12][Math.floor(rnd() * 3)];
          const ey = 2;
          _s.center.set(cx, ey, -d);
          curveBound(_s, ex, ey, ez);
          const R = _s.radius;
          const [bx, by, bz] = [_s.center.x, _s.center.y, _s.center.z];
          let far = 0;
          for (let i = 0; i <= 24; i++) {
            for (let x = -1; x <= 1; x++) {
              curvePoint(_p.set(cx + x * ex, i & 1 ? 0 : 2 * ey, -(d - ez + (ez * i) / 12)));
              far = Math.max(far, Math.hypot(_p.x - bx, _p.y - by, _p.z - bz));
            }
          }
          acc.n++;
          acc.points += 75;
          if (far > R + 1e-6) miss(acc.out, () => `Quader x=${f1(cx)} d=${f1(d)}, halbe Kanten ${f1(ex)} × ${f1(ey)} × ${f1(ez)}: Punkt ${far.toFixed(2)} m vom Mittelpunkt der Hülle, Radius ${R.toFixed(2)}`);
          acc.slack = Math.min(acc.slack, R - far);
          // dasselbe ohne die Luft der Hülle (0,25 m + 2 %): wie weit die Rechnung allein trägt. Nur wo der Zuschlag der
          // Rückfaltung fehlt (mit ihm ist die Hülle 30 m weiter, daran ist nichts zu messen)
          if (R < 30) acc.raw = Math.min(acc.raw, (R - 0.25) / 1.02 - far);
          acc.ratio += R / Math.max(far, 1e-9);
        }
      }
    }
  }
}
/** Für gapCheck: dazu der größte Abstand des Kurses von der Trapezsumme und der knappste Punkt ohne die Luft der Hülle. */
const gapAcc = () => ({ ...newAcc(), gap: 0, raw: Infinity });
const rawText = (a) => `ohne die Luft der Hülle ${(a.raw * 1000).toFixed(1)} mm`;

console.log('curveBound, wo der Kurs zwischen den Stützstellen anders dreht als die Krümmung');
{
  const rnd = rng(23);
  // Grenzen der Landstraße (course.js KINDS.land: R 110 m, Übergang 45 m) und doppelt so scharf
  for (const [name, k, t] of [['wie die Landstraße (R 110 m, Übergang 45 m)', 1 / 110, 45], ['schärfer (R 55 m, Übergang 22 m)', 1 / 55, 22]]) {
    const acc = gapAcc();
    const rand = newAcc();
    for (let n = 0; n < 30; n++) {
      sampledTable(snake(rnd, 100 + rnd() * 50, N * DS + 200, k, t), rnd() * 5, refLine(rnd));
      gapCheck(rnd, acc);
      hullCheck(rnd, 120, rand);
    }
    // (die Luft der Hülle, 0,25 m + 2 %, bleibt dabei unberührt: Die Rechnung selbst trägt, auf 5 mm genau – ein
    // Faktor 1,4 statt 1,5 am Term für die Drehung des Kurses fiele hier schon auf)
    check(acc.out.n === 0 && acc.slack >= 0.24 && acc.raw >= -0.005, `Schlangen ${name}, Kurs bis ${(acc.gap * 1000).toFixed(2)} mrad neben der Trapezsumme: ${accText(acc)}, ${rawText(acc)}`);
    check(rand.out.n === 0 && rand.slack >= 0, `… und Zufallsquader dort: ${accText(rand)}`);
  }
  // Dasselbe gilt für den Abstand der Bezugslinie zur Linie x = 0 (xr): Auch er dreht mit dem Kurs. Im Spiel sind es
  // höchstens 7,25 m, das trüge die Luft der Hülle; hier steht die Bezugslinie 300 m daneben und die Quader an ihr
  {
    const rndX = rng(29);
    const acc = gapAcc();
    for (const [k, t] of [[1 / 110, 45], [1 / 55, 22]]) {
      for (let n = 0; n < 12; n++) {
        const xr = n & 1 ? 300 : -300;
        sampledTable(snake(rndX, 100 + rndX() * 50, N * DS + 200, k, t), rndX() * 5, zeros().fill(xr));
        gapCheck(rndX, acc, [xr - 40, xr - 10, xr, xr + 10, xr + 40]);
      }
    }
    check(acc.out.n === 0 && acc.slack >= 0.24 && acc.raw >= -0.005, `Bezugslinie 300 m neben der Linie x = 0, Quader an ihr: ${accText(acc)}, ${rawText(acc)}`);
  }
  // Am knappsten für den Schrägfaktor der Hülle (Länge und Breite stehen nach dem Biegen nicht mehr senkrecht
  // aufeinander) sind gleichmäßig enge Bögen, in denen der Kurs überall neben der Trapezsumme liegt, und breite, lange
  // Quader auf der Straße. Im Spiel gibt es den Rest nur an den Enden der Übergänge; hier liegt er auf jedem zweiten
  // Stück, bis zum Achtfachen (1 mrad je Meter)
  {
    const rndP = rng(31);
    const acc = gapAcc();
    for (let n = 0; n < 24; n++) {
      const K = zeros();
      const TH = zeros();
      for (let j = 0, v = 0; j < N; ) {
        const target = rndP() < 0.35 ? 0 : (rndP() * 2 - 1) / 110;
        const ramp = 1 + Math.floor(rndP() * 14);
        for (let i = 1; i <= ramp && j < N; i++, j++) K[j] = v + ((target - v) * i) / ramp;
        v = target;
        for (let i = Math.floor(rndP() * 60); i > 0 && j < N; i--, j++) K[j] = v;
      }
      for (let j = 0; j + 1 < N; j++) TH[j + 1] = TH[j] + DS * ((K[j] + K[j + 1]) / 2 + (rndP() < 0.5 ? (rndP() * 2 - 1) * 1e-3 : 0));
      writeTable(K, TH, zeros(), zeros(), zeros());
      gapCheck(rndP, acc, [-40, -12, 0, 12, 40]);
    }
    check(acc.out.n === 0 && acc.slack >= 0.24 && acc.raw >= -0.005, `gleichmäßige Bögen (R 110 m), Kurs überall bis ${(acc.gap * 1000).toFixed(2)} mrad neben der Trapezsumme, Quader auf der Straße: ${accText(acc)}, ${rawText(acc)}`);
  }
  // dasselbe mit der Tabelle, die course.fill selbst schreibt: Kurvenprobe aus Schlangen an der Grenze der Landstraße
  const saved = PROBE.splice(0, PROBE.length);
  PROBE.push({ kind: 'ab', len: 800, k: [], g: [], name: 'Start' });
  for (let sec = 0; sec < 4; sec++) PROBE.push({ kind: 'land', len: 4000, k: snake(rnd, 150, 3700, 1 / 110, 45), g: [], name: `Schlange ${sec}` });
  const course = new Course({ seed: 7 });
  course.mode = 'probe';
  const acc = gapAcc();
  for (let n = 0; n < 40; n++) {
    course.fill(null, -600 + rnd() * 12000, curveTable, 1 / 60);
    curveTable.commit();
    gapCheck(rnd, acc);
  }
  PROBE.splice(0, PROBE.length, ...saved);
  check(acc.gap > 5e-4, `course.fill schreibt solche Bahnen: Kurs bis ${(acc.gap * 1000).toFixed(2)} mrad neben der Trapezsumme`);
  check(acc.out.n === 0 && acc.slack >= 0.24 && acc.raw >= -0.005, `Schlangen aus course.fill: ${accText(acc)}, ${rawText(acc)}`);
}

// --- Fahrten über die Karte (wie tools/xxl-test.mjs: Fahrphysik, Autopilot, course.fill je Bild) ------------------------
/** Fährt metres weit und ruft alle step Meter each(s, x) mit der Bahn dieser Stelle in der Tabelle. */
function drive(trip, metres, step, each, dt = 1 / 30) {
  const p = new Player();
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  p.lawful = true;
  const course = new Course({ planner: new MapPlanner({ graph: G, shapes, water: sectionWater }) });
  const env = { kappa: 0, grade: 0 };
  course.fill(trip, p.s, curveTable, dt);
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  const arrival = new Arrival();
  const end = p.s + metres;
  let next = p.s;
  let resting = 0;
  let guard = 0;
  let kmax = 0;
  let tilt = 0;
  while (p.s < end && guard++ < 400000) {
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    const ctl = { steer: 0, throttle: 1, brake: 0 };
    let k = 0;
    for (let d = 0; d <= AUTO.ahead; d += 20) k = Math.max(k, Math.abs(curveAt(d).k));
    autoDrive(ctl, p, autoTarget(trip), lim.vmax, k);
    if (resting > 0) {
      ctl.throttle = 0;
      resting -= dt;
    }
    env.kappa = course.state.kappa;
    env.grade = course.state.grade;
    p.update(dt, ctl, env);
    const evs = trip.update(p.s, p.x);
    course.fill(trip, p.s, curveTable, dt);
    tilt = Math.max(tilt, Math.abs(tableTilt()));
    if (arrival.update(trip, evs, p.speed)) resting = 2;
    if (p.s >= next) {
      next = p.s + step;
      curveTable.commit();
      for (let j = 0; j < N; j++) kmax = Math.max(kmax, Math.abs(curveTable.data[(N + j) * 4]));
      each(p.s, p.x);
    }
  }
  return { metres: p.s - (end - metres), kmax, tilt };
}
const FAHRTEN = [
  ['Erlensee → Hanau', 'Hanau', 1, 7000],
  ['Erlensee → Bacharach', 'Bacharach', 3, 14000],
  ['Erlensee → Wiesbaden', 'Wiesbaden', 3, 9000],
];
// Für die Hülle dazu eine Fahrt über die Landstraße (Start am Knoten Stralsund): Dort sind die Bögen am engsten, und
// wo zwei Gegenbögen aufeinandertreffen, ist der Rest im Kurs der Tabelle am größten
const LANDSTRASSE = ['Stralsund → Gelbensande (Landstraße)', 'Gelbensande', 1008, 9000, 'Stralsund'];

console.log('curveBound auf den Bahnen echter Fahrten');
{
  const rnd = rng(11);
  let worstTilt = 0;
  for (const [name, target, seed, metres, from] of [...FAHRTEN, LANDSTRASSE]) {
    const start = from ? G.nodes.findIndex((n) => n.id === from) : undefined;
    const trip = new Trip({ start, rng: rng(seed) });
    trip.setTarget(G.findPlace(target));
    const acc = newAcc();
    const r = drive(trip, metres, 60, () => hullCheck(rnd, 60, acc));
    check(acc.out.n === 0 && acc.slack >= 0, `${name} (${f1(r.metres / 1000)} km, engster Bogen R ${r.kmax ? Math.round(1 / r.kmax) : '∞'} m): ${accText(acc)}`);
    worstTilt = Math.max(worstTilt, r.tilt);
  }
  // womit die Hülle rechnet: Die Tabelle des Spiels folgt ihrem Kurs (die erdachten Bahnen oben tragen mehr Rest)
  check(worstTilt < TILT, `Rest im Kurs der Tabelle auf diesen Fahrten: höchstens ${(worstTilt * 1000).toFixed(3)} mrad (erlaubt ${TILT * 1000})`);
}

// --- 2. RowCull --------------------------------------------------------------------------------------------------------
// Statt three.js: zählt die Bilder und merkt sich, was die Haken der Netze über renderBufferDirect zeichnen
const drawn = [];
const renderer = {
  info: { render: { frame: 0 } },
  renderBufferDirect(camera, scene, geometry, material, object, group) {
    drawn.push({ camera, scene, geometry, material, object, group, count: object.count, start: object.instanceMatrix ? object.instanceMatrix.offset / 16 : 0 });
  },
};
const newFrame = () => ++renderer.info.render.frame;
const SCENE = { isScene: true };
const DEPTH = { isMeshDepthMaterial: true };
/**
 * Ein Durchgang mit dieser Kamera, wie three.js ihn führt (shadow: als Schattenkarte der Sonne – die Haken heißen
 * dort onBeforeShadow und onAfterShadow, das Material ist das der Tiefe, eine Szene gibt es nicht; ohne Angabe gilt
 * jede orthografische Kamera als Schattenkarte). Gibt zurück, was gezeichnet würde: self = das Netz selbst, wie
 * three.js es zwischen den beiden Haken liest (Zahl der Instanzen, erste Instanz, Bereich der Geometrie), parts = die
 * Stücke, die seine Haken über renderBufferDirect zeichnen, in der Reihenfolge der Aufrufe.
 */
function passOf(mesh, cam, shadow = !!cam.isOrthographicCamera) {
  const geometry = mesh.geometry;
  const material = shadow ? DEPTH : mesh.material;
  drawn.length = 0;
  if (shadow) mesh.onBeforeShadow(renderer, mesh, null, cam, geometry, material, null);
  else mesh.onBeforeRender(renderer, SCENE, cam, geometry, material, null);
  const self = { count: mesh.count, start: mesh.instanceMatrix ? mesh.instanceMatrix.offset / 16 : 0, range: { ...geometry.drawRange } };
  const early = drawn.length;
  if (shadow) mesh.onAfterShadow(renderer, mesh, null, cam, geometry, material, null);
  else mesh.onAfterRender(renderer, SCENE, cam, geometry, material, null);
  return { self, parts: drawn.slice(), early, material, scene: shadow ? null : SCENE };
}
const TAN29 = Math.tan((29 * Math.PI) / 180);
/** Schwellen der Art von Durchgang dieser Kamera (FORMEN; unbekannte Art: wie das Hauptbild). null: keine Formen der Ferne. */
const formenOf = (cam) => (Object.hasOwn(FORMEN, cam.userData.rowLod) ? FORMEN[cam.userData.rowLod] : FORMEN.bild);
/** Zeichnet diese Kamera ihre Reihen wie vor Paket B1 (alle nah, ab der ersten Instanz)? Die Schattenkarte der Sonne. */
const wieVorB1 = (cam) => formenOf(cam) === null;
/**
 * Was ein Durchgang vor Paket B1 von einem Netz zeichnete, dessen Kamera die Reihen first … last sieht: [erste Instanz,
 * Zahl] – ab der ersten Instanz bis zum Ende der letzten sichtbaren Reihe, in der Nahform (nur die weite Schattenkarte
 * ließ schon damals auch hinten weg: HINTEN_VOR_B1). Bis Paket B2 lieferte das der Prüfschalter setRowLod(false), der
 * dazu den alten Zeichenweg im Spiel hielt; die Schattenkarte der Sonne zeichnet bis heute genau das.
 */
function vorB1(mesh, cam, first, last) {
  const st = mesh.userData.rowStart;
  if (last < 0 || last < first) return [0, 0];
  const from = HINTEN_VOR_B1.has(cam) ? Math.min(st[first], st[last + 1]) : 0;
  return [from, st[last + 1] - from];
}
/**
 * Auge und Schwellen eines Durchgangs, wie rowcull.js sie liest: [x, z, Mittelform ab, Fernform ab, feinste Form bis
 * (0: nie)]. Das Auge ist die
 * Kamera oder camera.userData.rowEye; die Schwellen stehen je Art von Durchgang in FORMEN und wachsen, wenn das Auge
 * die Ferne heranholt (Blickwinkel unter 58°). Sie gelten für Pflanzen bis Maßstab 1; für größere mal ihrem Maßstab.
 * Ein Durchgang ohne Formen der Ferne (FORMEN: null) hat keine Schwelle: unendlich, jede gröbere Form wäre zu nah.
 */
function eyeOf(cam) {
  const eye = cam.userData.rowEye || cam;
  const own = eye === cam || eye.parent !== null;
  const zoom = Math.max(1, eye.projectionMatrix.elements[5] * TAN29);
  const T = formenOf(cam) || [Infinity, Infinity];
  return [own ? eye.matrixWorld.elements[12] : eye.position.x, own ? eye.matrixWorld.elements[14] : eye.position.z, T[0] * zoom, T[1] * zoom, (T[2] || 0) * zoom];
}
/** Bereiche der vier Formen einer Geometrie: ganz nah (ohne eigene feinste: die nahe), nah, mittel, fern. */
const vier = (g) => [g.userData.fein || g.userData.formen[0], ...g.userData.formen];
/**
 * Die Regel der Formen der Ferne, hier noch einmal von Hand: die Stücke [erste Instanz, Zahl, Bereich der Geometrie],
 * die ein Durchgang von einem Netz zeichnen soll, dessen Kamera die Reihen first … last sieht.
 * - Jede Reihe hat die Form ihres Abstands zum Auge (cull.within: nah, mittel ab der ersten, fern ab der zweiten
 *   Schwelle, beide mal dem Maßstab ihrer größten Pflanze: cull.size, in checkSet gegen die Instanzen gehalten);
 *   zwischen zwei nahen Reihen bleibt alles nah, zwischen zwei mittleren mindestens mittel – gleich, ob die Kamera
 *   die beiden sieht: Die Form einer Reihe hängt am Ort des Auges, nicht an seinem Blick.
 * - Von den nahen Reihen zeigen die unter der dritten Schwelle (nur im Hauptbild) die feinste Form, wenn die Pflanze
 *   eine hat; auch zwischen zwei solchen bleibt alles in der feinsten.
 * - Ein Stück ist eine Folge von Instanzen derselben Form. Eine Form, die es nicht gibt, wird nicht gezeichnet;
 *   Formen mit demselben Bereich der Geometrie sind ein Stück.
 * - Spart die gröbere Form eines Stücks höchstens STUECK Dreiecke, zeichnet es der feinere Nachbar mit: erst die
 *   fernen Stücke, dann die mittleren, dann die nahen.
 * Ohne Formen: ein Stück mit allen Instanzen der sichtbaren Reihen und der ganzen Geometrie (null).
 * Ein Durchgang ohne Formen der Ferne (die Schattenkarte der Sonne): ein Stück in der Nahform, was auch immer das
 * Auge sieht und wie groß die Pflanzen sind.
 */
function wantParts(mesh, cull, cam, first, last) {
  const st = mesh.userData.rowStart;
  if (last < first) return [];
  if (!mesh.geometry.userData.formen) return st[last + 1] > st[first] ? [[st[first], st[last + 1] - st[first], null]] : [];
  // Formen hier: 0 ganz nah, 1 nah, 2 mittel, 3 fern
  const F = vier(mesh.geometry);
  if (wieVorB1(cam)) return st[last + 1] > st[first] ? [[st[first], st[last + 1] - st[first], F[1]]] : [];
  const [x, z, d1, d2, d0] = eyeOf(cam);
  // (alle Reihen der Buchführung, nicht nur die sichtbaren)
  const rows = [];
  for (let r = 0; r < cull.n; r++) rows.push(cull.within(r, x, z, d0 * cull.size[r]) ? 0 : cull.within(r, x, z, d1 * cull.size[r]) ? 1 : cull.within(r, x, z, d2 * cull.size[r]) ? 2 : 3);
  for (const f of [2, 1, 0]) {
    const a = rows.findIndex((v) => v <= f);
    const b = rows.findLastIndex((v) => v <= f);
    for (let i = a; a >= 0 && i <= b; i++) rows[i] = Math.min(rows[i], f);
  }
  const list = [];
  for (let r = first; r <= last; r++) {
    const n = st[r + 1] - st[r];
    if (!n || !F[rows[r]]) continue;
    const prev = list[list.length - 1];
    if (prev && F[prev.form] === F[rows[r]] && prev.start + prev.count === st[r]) prev.count += n;
    else list.push({ start: st[r], count: n, form: rows[r] });
  }
  for (const f of [3, 2, 1]) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.form !== f) continue;
      const to = [list[i - 1], list[i + 1]].find((q) => q && q.form < f && (q.start + q.count === p.start || p.start + p.count === q.start));
      if (!to || p.count * (F[to.form].count - F[f].count) > STUECK * 3) continue;
      to.start = Math.min(to.start, p.start);
      to.count += p.count;
      list.splice(i--, 1);
    }
  }
  return list.map((p) => [p.start, p.count, F[p.form]]);
}
// (F: die drei Bereiche der Geometrie; was keiner davon ist, ist die feinste Form: x)
const partsText = (list, F) => list.map(([a, n, g]) => `${a}+${n}${g && F ? ':' + ('nmf'[F.indexOf(g)] ?? 'x') : ''}`).join(' ') || 'nichts';
/** Was die Haken eines Durchgangs gezeichnet haben: je Stück [erste Instanz, Zahl, Bereich der Geometrie]. */
const listOf = (pass) => pass.parts.map((p) => [p.start, p.count, p.group]);
/** Ein echtes InstancedMesh mit Platz für n Instanzen; formen: die Indexbereiche seiner drei Formen (wie kit/shapes.js formen), fein: der seiner feinsten. */
function rowMesh(n, formen, fein) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  if (formen) g.userData.formen = formen;
  if (fein) g.userData.fein = fein;
  return new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), n);
}
/** Die Reihen eines Netzes: counts[row] Instanzen je Reihe, hinten zuerst. */
function setRows(mesh, counts) {
  const st = new Uint32Array(counts.length + 1);
  for (let r = 0; r < counts.length; r++) st[r + 1] = st[r] + counts[r];
  mesh.userData.rowStart = st;
  mesh.userData.rowTotal = mesh.count = st[counts.length];
}
const _fm = new THREE.Matrix4();
const _fm2 = new THREE.Matrix4();
const _fc = new THREE.Color();
function persp(fov, aspect, near, far, pos, look) {
  const c = new THREE.PerspectiveCamera(fov, aspect, near, far);
  c.position.set(...pos);
  c.lookAt(...look);
  c.updateMatrixWorld(true);
  return c;
}
/** Schattenkasten der Sonne wie world/sky.js (96 × 176 m, „oben“ ist die Fahrtrichtung), aus Richtung dir. */
function shadowBox(center, dir) {
  const c = new THREE.OrthographicCamera(-48, 48, 88, -88, 10, 400);
  c.up.set(0, 0, -1);
  c.position.set(center[0] + dir[0] * 200, center[1] + dir[1] * 200, center[2] + dir[2] * 200);
  c.lookAt(...center);
  c.updateMatrixWorld(true);
  return c;
}
// Kameras, die schon vor Paket B1 auch hinten die Reihen wegließen, die sie nicht sehen (damals allein die weite
// Schattenkarte): für die Rechnung „wie vor B1“ (vorB1)
const HINTEN_VOR_B1 = new WeakSet();
/** Kasten der weiten Schattenkarte wie world/farshadow.js (520 × 800 m, reicht 90 m hinter den Wagen), aus Richtung dir. */
function farBox(center, dir) {
  const c = new THREE.OrthographicCamera(-260, 260, 400, -400, 10, 1500);
  c.up.set(0, 0, -1);
  c.position.set(center[0] + dir[0] * 700, center[1] + dir[1] * 700, center[2] + dir[2] * 700);
  c.lookAt(...center);
  c.updateMatrixWorld(true);
  HINTEN_VOR_B1.add(c);
  return c;
}
// die Kameras von main.js am Wagen bei Querlage x, mit der Art ihres Durchgangs (userData.rowLod) wie dort
const tagged = (cam, rowLod) => ((cam.userData.rowLod = rowLod), cam);
/** Das Seitenfenster nimmt von 600 × 154 Bildpunkten nur 372 × 125, hinten und unten (main.js SIDE). */
const seitlich = (cam) => {
  cam.setViewOffset(600, 154, 0, 29, 372, 125);
  return cam;
};
const CAMS = {
  Sicht: (x) => persp(58, 16 / 9, 0.25, 3200, [x - 0.38, 1.2, 0.3], [x - 0.38, 1.05, -40]),
  Drohne: (x) => persp(58, 16 / 9, 0.25, 3200, [x, 4.2, 9.5], [x, 1.2, -12]),
  Rückspiegel: (x) => tagged(persp(21, 0.245 / 0.072, 0.6, 700, [x, 1.32, 0.9], [x, 1.05, 40]), 'spiegel'),
  Seitenfenster: (x) => tagged(seitlich(persp(51.2, 600 / 154, 0.4, 700, [x - 0.38, 1.2, 0.3], [x - 30.38, 1.2, 0.3])), 'seite'),
  Schattenkarte: (x) => tagged(shadowBox([x, 0, -48], [0.45, 0.62, 0.64]), 'schatten'),
};
const _frustum = new THREE.Frustum();
const _proj = new THREE.Matrix4();
const frustumOf = (cam) => _frustum.setFromProjectionMatrix(_proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

console.log('RowCull: Quader, Durchgänge, Stand der Bahn');
{
  curveTable.flat();
  curveTable.commit();
  const obj = { matrixWorld: new THREE.Matrix4() };
  const cull = new RowCull();
  // sechs Reihen, hinten zuerst: 400 m hinter dem Wagen, dann 100, 600, 1100, 1600 und 2100 m voraus, je links und rechts
  const dOf = (row) => 500 * row - 400;
  const fillRows = () => {
    cull.reset(6);
    for (let row = 0; row < 6; row++) for (const x of [-30, 30]) cull.add(row, x, 5, -dOf(row), 6);
  };
  fillRows();
  const front = CAMS.Sicht(0);
  const near = persp(58, 16 / 9, 0.25, 700, [0, 1.2, 0], [0, 1.2, -40]);
  const mirror = CAMS.Rückspiegel(0);
  const up = persp(40, 1, 0.3, 3000, [0, 50, 0], [0, 500, -1]);
  const last = (cam) => (newFrame(), cull.last(renderer, cam, obj));
  check(last(front) === 5, 'Blick nach vorn (3200 m weit): bis zur letzten Reihe');
  check(last(near) === 2, 'Blick nach vorn, 700 m weit: bis zur Reihe 600 m voraus');
  check(last(mirror) === 0, 'Rückspiegel: nur die Reihe hinter dem Wagen');
  check(last(up) === -1, 'Blick in den Himmel: keine Reihe');
  // Im Sichtkörper zählt genau die Kugel der Hülle: Ragt sie 3 % ihres Radius in einen schmalen Blick neben ihr, wird
  // die Reihe gezeichnet, steht sie 3 % daneben, nicht
  const [hx, hy, hz, hr] = cull.hull(rowBox(1, 30));
  const beside = (f) => {
    const c = new THREE.OrthographicCamera(0, 10, 20, -20, 0, 400);
    c.position.set(hx + f * hr, hy, hz + 200);
    c.updateMatrixWorld(true);
    return c;
  };
  check(last(beside(0.97)) === 1 && last(beside(1.03)) === -1, `Kugel der Hülle (Radius ${hr.toFixed(2)} m): 3 % im Blick zählt, 3 % daneben nicht`);
  // … und in ihrer Höhe: Was 400 m über der Straße hängt, sieht der Blick in den Himmel, der nach vorn nicht
  const high = new RowCull();
  high.reset(1);
  high.add(0, 30, 400, 0, 6);
  const highSeen = (cam) => (newFrame(), high.last(renderer, cam, obj));
  check(highSeen(up) === 0 && highSeen(front) === -1, 'Höhe der Hülle: 400 m über der Straße sieht nur der Blick in den Himmel');
  // je Seite ein eigener Quader: Ein Hof weit links macht die Reihe für den Blick nach rechts nicht sichtbar
  cull.add(5, -300, 5, 120, 8);
  const right = persp(50, 1.6, 0.3, 700, [0, 1.5, 0], [200, 1.5, 0]);
  const left = persp(50, 1.6, 0.3, 700, [0, 1.5, 0], [-200, 1.5, 0]);
  check(last(right) === -1 && last(left) === 5, 'Quader je Seite und Abstand: weit links steht nichts für den Blick nach rechts');
  check(rowBox(3, -150) === 12 && rowBox(3, -20) === 13 && rowBox(3, 20) === 14 && rowBox(3, 150) === 15, 'vier Quader je Reihe: fern links, nah links, nah rechts, fern rechts');
  // ein Ergebnis je Durchgang: dieselbe Kamera im selben Bild fragt nicht noch einmal
  fillRows();
  rowStats.bounds = 0;
  newFrame();
  const a = cull.last(renderer, mirror, obj);
  const made = rowStats.bounds;
  const b = cull.last(renderer, mirror, obj);
  // (von vorn her: zehn Quader der fünf Reihen voraus, dann der erste sichtbare hinter dem Wagen; dazu seit Paket B1
  // der zweite Quader dieser Reihe: Welche Form sie zeigt, hängt am Abstand beider zum Auge. Vorher 11, siehe unten)
  check(a === b && made === 12 && rowStats.bounds === made, `Rückspiegel: ${made} Hüllen im ersten Durchgang gerechnet, im selben Bild keine weitere`);
  // nächstes Bild, Bahn und Lage unverändert: Die Hüllen gelten weiter, auch für andere Kameras
  newFrame();
  cull.last(renderer, mirror, obj);
  cull.last(renderer, near, obj);
  check(rowStats.bounds === made, 'gleiche Bahn, gleiche Lage: keine Hülle neu gerechnet (auch nicht für die nächste Kamera)');
  // neue Bahn: alles neu
  BAHNEN['wie im Spiel'](rng(3));
  newFrame();
  cull.last(renderer, mirror, obj);
  check(rowStats.bounds > made, 'neuer Stand der Bahn: Hüllen neu gerechnet');
  // andere Lage des Netzes: ebenso
  const before = rowStats.bounds;
  obj.matrixWorld.makeTranslation(0, 0, 25);
  newFrame();
  cull.last(renderer, mirror, obj);
  check(rowStats.bounds > before, 'Netz verschoben: Hüllen neu gerechnet');
  obj.matrixWorld.identity();
  curveTable.flat();
  curveTable.commit();
  // leeren und übernehmen
  cull.clearRow(0);
  check(last(mirror) === -1 && cull.hull(0) === null && cull.hull(2) === null, 'clearRow: Die Reihe hinter dem Wagen ist leer, der Rückspiegel zeichnet nichts');
  const other = new RowCull();
  other.reset(2);
  other.take(1, cull, 1);
  check(other.hull(rowBox(1, -30)) !== null && other.hull(rowBox(1, 30)) !== null && other.hull(rowBox(0, 30)) === null, 'take: Die Quader einer Reihe wandern in eine andere Buchführung');
  check((newFrame(), other.last(renderer, near, obj)) === 1, 'take: Die übernommene Reihe 100 m voraus wird gesehen');
  // Größe einer Reihe: der Maßstab ihrer größten Pflanze mit Formen der Ferne, mindestens 1 (um so viel später
  // wechselt sie die Form, siehe „Formen der Ferne“ unten). Wer keine Formen trägt, meldet keine Größe
  const big = new RowCull();
  big.reset(3);
  const sizes = (c = big, n = 3) => Array.from(c.size.subarray(0, n)).join(' ');
  const fresh = sizes();
  big.add(0, 30, 5, -100, 6, 1.5);
  big.add(0, -30, 5, -100, 6, 1.25);
  big.add(0, 30, 5, -110, 6);
  big.add(1, 30, 5, -150, 6, 0.5);
  big.add(1, 30, 5, -160, 6, 0.75);
  big.add(2, 30, 5, -200, 9);
  check(fresh === '1 1 1' && sizes() === '1.5 1 1', `Größe je Reihe: anfangs ${fresh}; nach Pflanzen der Maßstäbe 1,5 und 1,25 in Reihe 0, 0,5 und 0,75 in Reihe 1 und einem Haus in Reihe 2: ${sizes()} (die größte zählt, kleiner als 1 wird keine Reihe)`);
  const took = new RowCull();
  took.reset(3);
  took.add(2, 30, 5, -200, 6, 1.25);
  took.take(1, big, 0);
  took.take(2, big, 1);
  const taken = sizes(took);
  big.clearRow(0);
  const cleared = sizes();
  big.add(0, 30, 5, -100, 6, 1.25);
  const again = sizes();
  big.reset(2);
  check(taken === '1 1.5 1.25' && cleared === '1 1 1' && again === '1.25 1 1' && sizes(big, 2) === '1 1', `take nimmt die Größe mit (${taken}; was die Reihe schon hat, bleibt), clearRow vergisst sie (${cleared}, danach neu: ${again}), reset auch (${sizes(big, 2)})`);
  // … auch wenn die Buchführung wächst (mehr Reihen als Platz: neue Felder)
  big.reset(200);
  big.add(199, 30, 5, -100, 6, 2);
  check(big.size.length >= 200 && big.size[199] === 2 && big.size.subarray(0, 199).every((v) => v === 1), 'gewachsene Buchführung (200 Reihen): jede Reihe beginnt bei 1');
  // ohne Reihen (Prüfbilder im Browser): jeder Durchgang alle
  fillRows();
  setRowCull(false);
  const off = last(mirror);
  setRowCull(true);
  check(off === 5 && last(mirror) === 0, 'setRowCull(false): alle Reihen in jedem Durchgang, danach wieder nur die sichtbaren');

  // Haken am Netz. Das Netz selbst zeichnet in einem Durchgang nichts (count 0); nach seinem Aufruf zeichnen seine
  // Haken die sichtbaren Reihen als Stücke. Ohne Formen der Ferne ist das ein Stück mit der ganzen Geometrie
  const mesh = cullByRows(rowMesh(32), cull);
  check(mesh.userData.rowTotal === 0 && mesh.userData.rowStart.length === 1, 'cullByRows: ein neues Netz hat keine Instanzen');
  newFrame();
  const none = passOf(mesh, mirror);
  check(none.self.count === 0 && none.parts.length === 0 && mesh.count === 0, 'leeres Netz: nichts zu zeichnen');
  setRows(mesh, [3, 4, 0, 5, 8, 1]);
  const four = () => [passOf(mesh, mirror), passOf(mesh, near), passOf(mesh, mirror, true), passOf(mesh, up)];
  const counted = () => {
    const out = { ...rowStats, forms: rowStats.forms.join() };
    rowStats.drawn = rowStats.total = rowStats.calls = 0;
    rowStats.forms.fill(0);
    return out;
  };
  counted();
  newFrame();
  const afterFirst = (passOf(mesh, mirror), mesh.count);
  const [inMirror, inNear, inShadow, inSky] = four();
  let stats = counted();
  // (Schattenkarte: die Kamera des Durchgangs ist die der Sonne, nicht die des Bilds. Sicht 700 m: Die Reihe hinter dem
  // Wagen fehlt seit Paket B1 in jedem Durchgang, bisher zeichnete die Sicht ab der ersten Instanz: 7 statt 4)
  check(partsText(listOf(inMirror)) === '0+3' && partsText(listOf(inNear)) === '3+4' && partsText(listOf(inShadow)) === '0+3' && inSky.parts.length === 0, `Zeichenaufrufe der Haken (erste Instanz + Zahl): Rückspiegel ${partsText(listOf(inMirror))}, Sicht 700 m ${partsText(listOf(inNear))}, Schatten ${partsText(listOf(inShadow))}, Himmel ${partsText(listOf(inSky))} von 21 Instanzen`);
  check([inMirror, inNear, inShadow, inSky].every((p) => p.self.count === 0 && p.early === 0) && afterFirst === 21 && mesh.count === 21, 'das Netz selbst zeichnet in keinem Durchgang (count 0), die Stücke kommen nach seinem Aufruf; danach gelten wieder alle Instanzen');
  check(inShadow.parts[0].material === DEPTH && inShadow.parts[0].scene === null && inNear.parts[0].material === mesh.material && inNear.parts[0].scene === SCENE && inNear.parts[0].camera === near && inNear.parts[0].geometry === mesh.geometry && inNear.parts[0].group === null, 'jedes Stück mit Kamera, Geometrie und Material seines Durchgangs (Schattenkarte: das Material der Tiefe, keine Szene), ohne Formen mit der ganzen Geometrie');
  // (fünf Durchgänge seit dem Zählerstand: zweimal Rückspiegel, Sicht, Schatten, Himmel)
  check(stats.drawn === 13 && stats.total === 105 && stats.calls === 4 && stats.forms === '13,0,0', `Zähler: ${stats.drawn} von ${stats.total} Instanzen in ${stats.calls} Aufrufen gezeichnet, je Form ${stats.forms}`);
}

// --- Formen der Ferne ----------------------------------------------------------------------------------------------
console.log('Formen der Ferne: Schwellen, Stücke, Zusammenlegen');
{
  curveTable.flat();
  curveTable.commit();
  // Die Werte selbst (Entscheidung E2 vom 10.12.2026 für das Hauptbild; die übrigen und STUECK sind in rowcull.js
  // hergeleitet und auf der Rundfahrt der Welt-Probe gemessen): Wer sie ändert, ändert Bild und Last
  // (schatten: bis zur Laptop-Messung vom 10.12.2026 [40, 120]; seitdem null, die Karte der Sonne zeichnet wie vor B1)
  // (bild, dritte Zahl: seit dem 24.12.2026 die feinste Form ganz nah)
  check(JSON.stringify(FORMEN) === '{"bild":[120,300,40],"schatten":null,"spiegel":[60,160],"seite":[30,80],"weit":[0,0]}' && STUECK === 6000, `Schwellen ${JSON.stringify(FORMEN)}, kleine Stücke bis ${STUECK} Dreiecke`);
  // 16 Reihen von 200 m hinter bis 600 m vor dem Nullpunkt der geraden Welt. In jeder steht rechts der Straße ein
  // Streifen: 10 bis 20 m quer, von 5 m nach dem Anfang der Reihe bis 5 m vor ihrem Ende
  const R = 16;
  const lo = (row) => -200 + ROW * row;
  const cull = new RowCull();
  cull.reset(R);
  for (let row = 0; row < R; row++) {
    cull.add(row, 10, 0, -(lo(row) + 5), 0);
    cull.add(row, 20, 3, -(lo(row) + 45), 0);
  }
  // Der Durchgang: eine Kamera hoch über der Straße, die alle Reihen sieht. Das Auge steht 150 m voraus auf der
  // Straße (wie bei den Schattenkarten: camera.userData.rowEye). Abstände der Streifen zum Auge, von Hand:
  //   Reihe  0    1    2    3    4    5    6   7   8    9   10   11   12   13   14   15
  //   Meter 305  255  205  155  105   56   11  11  56  105  155  205  255  305  355  405
  const top = persp(90, 1, 1, 3000, [0, 900, -150], [0, 0, -151]);
  const eye = persp(58, 16 / 9, 0.25, 3200, [0, 1.2, -150], [0, 1.2, -190]);
  top.userData.rowEye = eye;
  // drei Formen mit erdachten Dreieckszahlen (302, 151, 42, die des Laubbaums aus Paket B1): Die mittlere spart 151,
  // die ferne weitere 109
  const F = [{ start: 0, count: 906 }, { start: 906, count: 453 }, { start: 1359, count: 126 }];
  const mesh = cullByRows(rowMesh(2000, F), cull);
  /** Die Reihen r0 … r1 als Stück in der Form f. */
  const rows = (r0, r1, f, m = mesh) => [m.userData.rowStart[r0], m.userData.rowStart[r1 + 1] - m.userData.rowStart[r0], f === null ? null : m.geometry.userData.formen[f]];
  let lastGot = '';
  const drawnAs = (want, cam = top, m = mesh, shadow = false) => {
    newFrame();
    const pass = passOf(m, cam, shadow);
    const ok = pass.self.count === 0 && pass.early === 0 && pass.parts.length === want.length && want.every((w, i) => pass.parts[i].start === w[0] && pass.parts[i].count === w[1] && pass.parts[i].group === w[2]);
    lastGot = partsText(listOf(pass), m.geometry.userData.formen);
    return [ok, lastGot, pass];
  };
  const say = (ok, text, got) => check(ok, `${text}: ${got}`);
  const expect = (text, want, cam = top, m = mesh, shadow = false) => say(drawnAs(want, cam, m, shadow)[0], text, lastGot);
  const per = (n) => new Array(R).fill(n);

  // fünf Stücke: fern hinten, mittel hinten, nah, mittel vorn, fern vorn; gezeichnet von der feinsten Form zur gröbsten
  setRows(mesh, [60, 20, 20, 20, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  rowStats.drawn = rowStats.total = rowStats.calls = 0;
  rowStats.forms.fill(0);
  const five = [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)];
  let [ok, got, pass] = drawnAs(five);
  say(ok, 'Hauptbild (120 und 300 m): Reihen 4 bis 9 nah, 1 bis 3 und 10 bis 12 mittel, 0 und 13 bis 15 fern, die feinste Form zuerst', got);
  check(rowStats.drawn === 270 && rowStats.total === 270 && rowStats.calls === 5 && rowStats.forms.join() === '30,120,120', `Zähler: ${rowStats.drawn} von ${rowStats.total} Instanzen in ${rowStats.calls} Aufrufen, je Form ${rowStats.forms.join()}`);
  // Stellvertreter: je Stück ein eigenes Objekt, das auf das Netz zurückfällt, mit eigener negativer Nummer
  const ids = pass.parts.map((p) => p.object.id);
  check(pass.parts.every((p) => p.object !== mesh && Object.getPrototypeOf(p.object) === mesh && p.object.id < 0 && p.geometry === mesh.geometry && p.material === mesh.material) && new Set(ids).size === 5 && mesh.id >= 0, `je Stück ein Stellvertreter des Netzes mit eigener negativer Nummer (${ids.join(', ')})`);
  // Sicht auf die Puffer: derselbe Speicher, Anfang bei der ersten Instanz des Stücks
  check(pass.parts.every((p) => p.object.instanceMatrix.data === mesh.instanceMatrix.data && p.object.instanceMatrix.offset === p.start * 16 && p.object.instanceColor.data === mesh.instanceColor.data && p.object.instanceColor.offset === p.start * 3 && p.object.count === p.count) && pass.parts[3].object.instanceMatrix === mesh.instanceMatrix, 'Lagen und Farben jedes Stücks: derselbe Puffer wie das Netz, Anfang bei seiner ersten Instanz (ab Instanz 0 die Sicht des Netzes selbst)');
  check(mesh.count === 270 && mesh.instanceMatrix.offset === 0 && mesh.instanceColor.offset === 0 && mesh.geometry.drawRange.start === 0 && mesh.geometry.drawRange.count === Infinity, 'danach gilt das Netz wieder ganz: alle Instanzen, Puffer ab der ersten, ganze Geometrie');
  // nächstes Bild, nichts hat sich bewegt: dieselben Stellvertreter mit denselben Sichten (three.js bindet nicht neu)
  const views = pass.parts.map((p) => p.object.instanceMatrix);
  const again = drawnAs(five)[2];
  check(again.parts.every((p, i) => p.object === pass.parts[i].object && p.object.instanceMatrix === views[i]), 'nächstes Bild am selben Ort: dieselben Stellvertreter, dieselben Sichten auf die Puffer');
  // die Reihen wandern (alle 50 m): neue Sichten, dieselben Stellvertreter
  setRows(mesh, [61, 20, 20, 20, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  const moved = drawnAs([rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  check(moved[0] && moved[2].parts.every((p, i) => p.object === pass.parts[i].object && (p.start === 0 || p.object.instanceMatrix !== views[i]) && p.object.instanceMatrix.offset === p.start * 16), `eine Instanz mehr in der ersten Reihe: dieselben Stellvertreter, Sichten ab dem neuen Anfang (${moved[1]})`);
  // Schattenkarte: dieselben Stücke mit dem Material der Tiefe und ohne Szene
  setRows(mesh, [60, 20, 20, 20, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  [ok, got, pass] = drawnAs(five, top, mesh, true);
  say(ok && pass.parts.every((p) => p.material === DEPTH && p.scene === null), 'als Schattenkarte geführt: dieselben Stücke, Material der Tiefe, keine Szene', got);

  // Zusammenlegen: Spart die gröbere Form eines Stücks höchstens STUECK Dreiecke, zeichnet es der feinere Nachbar mit
  const farMax = Math.floor((STUECK * 3) / (F[1].count - F[2].count)); // 55 Bäume: fern statt mittel spart je 109
  const midMax = Math.floor((STUECK * 3) / (F[0].count - F[1].count)); // 39 Bäume: mittel statt nah spart je 151
  const skipMax = Math.floor((STUECK * 3) / (F[0].count - F[2].count)); // 23 Bäume: fern statt nah spart je 260
  check(farMax === 55 && midMax === 39 && skipMax === 23, `Grenzen für den Laubbaum: ${farMax} ferne zum mittleren Stück, ${midMax} mittlere zum nahen, ${skipMax} ferne direkt zum nahen`);
  setRows(mesh, [farMax, 20, 20, 20, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  expect(`${farMax} ferne Bäume hinten (sparen ${farMax * 109} Dreiecke): mit dem mittleren Stück gezeichnet`, [rows(4, 9, 0), rows(0, 3, 1), rows(10, 12, 1), rows(13, 15, 2)]);
  setRows(mesh, [farMax + 1, 20, 20, 20, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  expect(`${farMax + 1} (sparen ${(farMax + 1) * 109}): eigenes Stück`, [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  setRows(mesh, [60, 20, 20, 20, 5, 5, 5, 5, 5, 5, 13, 13, midMax - 26, 20, 20, 20]);
  expect(`${midMax} mittlere Bäume vorn (sparen ${midMax * 151}): mit dem nahen Stück gezeichnet, das ferne dahinter bleibt`, [rows(4, 12, 0), rows(1, 3, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  setRows(mesh, [60, 20, 20, 20, 5, 5, 5, 5, 5, 5, 13, 13, midMax - 25, 20, 20, 20]);
  expect(`${midMax + 1} (sparen ${(midMax + 1) * 151}): eigenes Stück`, [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  // erst die fernen, dann die mittleren: Zehn ferne machen das mittlere Stück größer, zusammen bleibt es klein
  setRows(mesh, [10, 5, 5, 5, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  expect('zehn ferne und 15 mittlere hinten: erst zum mittleren, dann beide zum nahen Stück', [rows(0, 9, 0), rows(10, 12, 1), rows(13, 15, 2)]);
  // … oder sie machen es groß genug für einen eigenen Aufruf
  setRows(mesh, [30, 5, 5, 5, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  expect('30 ferne und 15 mittlere hinten: zusammen ein mittleres Stück (45 Bäume, über der Grenze)', [rows(4, 9, 0), rows(0, 3, 1), rows(10, 12, 1), rows(13, 15, 2)]);
  // kein mittleres Stück dazwischen (leere Reihen): das ferne grenzt an das nahe
  setRows(mesh, [skipMax, 0, 0, 0, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  expect(`${skipMax} ferne direkt hinter den nahen (sparen ${skipMax * 260}): mit dem nahen Stück gezeichnet`, [rows(0, 9, 0), rows(10, 12, 1), rows(13, 15, 2)]);
  setRows(mesh, [skipMax + 1, 0, 0, 0, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  expect(`${skipMax + 1} (sparen ${(skipMax + 1) * 260}): eigenes Stück`, [rows(4, 9, 0), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  // nichts Nahes: mittel hinten und vorn sind ein Stück
  setRows(mesh, [60, 20, 20, 20, 0, 0, 0, 0, 0, 0, 20, 20, 20, 20, 20, 20]);
  expect('keine Instanz in den nahen Reihen: mittel hinten und vorn in einem Aufruf', [rows(1, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);

  // Die feinste Form (geometry.userData.fein), nur im Hauptbild und nur unter 40 m: Hier spart die nahe ihr gegenüber 272
  // Dreiecke. Reihen 6 und 7 stehen 11 m weit, 5 und 8 schon 56 m
  const FX = { start: 1485, count: 1722 };
  const fein = cullByRows(rowMesh(2000, F, FX), cull);
  const ganz = (r0, r1) => [...rows(r0, r1, 0, fein).slice(0, 2), FX];
  const nahMax = Math.floor((STUECK * 3) / (FX.count - F[0].count)); // 22 Bäume: nah statt ganz nah spart je 272
  setRows(fein, per(60));
  rowStats.drawn = rowStats.total = rowStats.calls = rowStats.fein = 0;
  rowStats.forms.fill(0);
  expect('Baum mit feinster Form: Reihen 6 und 7 in ihr, 4, 5, 8 und 9 nah, der Rest wie gehabt', [ganz(6, 7), rows(4, 5, 0, fein), rows(8, 9, 0, fein), rows(1, 3, 1, fein), rows(10, 12, 1, fein), rows(0, 0, 2, fein), rows(13, 15, 2, fein)], top, fein);
  check(rowStats.fein === 120 && rowStats.forms.join() === '360,360,240', `Zähler dabei: ${rowStats.fein} in der feinsten, je Form ${rowStats.forms.join()} (die feinsten zählen zu den nahen)`);
  setRows(fein, [60, 60, 60, 60, nahMax - 10, 10, 60, 60, nahMax - 9, 10, 60, 60, 60, 60, 60, 60]);
  expect(`${nahMax} nahe hinten (sparen ${nahMax * 272} Dreiecke): mit den feinsten gezeichnet; ${nahMax + 1} vorn (${(nahMax + 1) * 272}): eigenes Stück`, [ganz(4, 7), rows(8, 9, 0, fein), rows(1, 3, 1, fein), rows(10, 12, 1, fein), rows(0, 0, 2, fein), rows(13, 15, 2, fein)], top, fein);
  setRows(fein, per(60));
  for (const [name, want] of [['schatten', [rows(0, 15, 0, fein)]], ['spiegel', [rows(5, 8, 0, fein), rows(3, 4, 1, fein), rows(9, 10, 1, fein), rows(0, 2, 2, fein), rows(11, 15, 2, fein)]], ['seite', [rows(6, 7, 0, fein), rows(5, 5, 1, fein), rows(8, 8, 1, fein), rows(0, 4, 2, fein), rows(9, 15, 2, fein)]], ['weit', [rows(0, 15, 2, fein)]]]) {
    top.userData.rowLod = name;
    expect(`… Durchgang „${name}“: nie die feinste`, want, top, fein);
    delete top.userData.rowLod;
  }

  // Schwellen je Art von Durchgang (camera.userData.rowLod), 60 Bäume je Reihe (kein Stück ist klein)
  setRows(mesh, per(60));
  const klass = (name, want, text) => {
    top.userData.rowLod = name;
    expect(text, want);
    delete top.userData.rowLod;
  };
  klass('schatten', [rows(0, 15, 0)], 'Schattenkarte der Sonne: keine Formen der Ferne, alle Reihen nah in einem Aufruf (wie vor Paket B1)');
  klass('spiegel', [rows(5, 8, 0), rows(3, 4, 1), rows(9, 10, 1), rows(0, 2, 2), rows(11, 15, 2)], 'Rückspiegel und Rückfahrkamera (60 und 160 m): Reihen 5 bis 8 nah, bis 3 und 10 mittel');
  klass('seite', [rows(6, 7, 0), rows(5, 5, 1), rows(8, 8, 1), rows(0, 4, 2), rows(9, 15, 2)], 'Seitenfenster (30 und 80 m): Reihen 6 und 7 nah, 5 und 8 mittel');
  klass('weit', [rows(0, 15, 2)], 'weite Schattenkarte: überall die Fernform, ein Aufruf');
  klass('gibt es nicht', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)], 'unbekannte Art: wie das Hauptbild');
  // Holt das Auge die Ferne heran, wachsen die Schwellen im selben Maß: 20° Blickwinkel statt 58° sind das 3,14-Fache
  // (377 und 943 m): nah bis Reihe 14 (355 m), Reihe 15 (405 m) mittel
  const tele = persp(20, 16 / 9, 0.25, 3200, [0, 1.2, -150], [0, 1.2, -190]);
  top.userData.rowEye = tele;
  expect(`Auge mit 20° Blickwinkel (Schwellen mal ${(tele.projectionMatrix.elements[5] * TAN29).toFixed(2)}): Reihen 0 bis 14 nah, 15 mittel`, [rows(0, 14, 0), rows(15, 15, 1)]);
  // … ein weiter Blick (100°) schiebt sie nicht näher
  top.userData.rowEye = persp(100, 16 / 9, 0.25, 3200, [0, 1.2, -150], [0, 1.2, -190]);
  expect('Auge mit 100° Blickwinkel: Schwellen wie bei 58°', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  top.userData.rowEye = eye;

  // Große Pflanzen. Die Schwellen gelten für Pflanzen in der Größe ihrer Geometrie; eine Reihe wechselt die Form um
  // den Maßstab ihrer größten Pflanze später (so groß im Bild wie eine in Normgröße an der Schwelle), nie früher.
  // sized füllt die Reihen wie oben, dazu in jeder genannten Reihe eine Pflanze dieses Maßstabs.
  const sized = (sizes, c = cull) => {
    c.reset(R);
    for (let row = 0; row < R; row++) {
      c.add(row, 10, 0, -(lo(row) + 5), 0, sizes[row] || 0);
      c.add(row, 20, 3, -(lo(row) + 45), 0);
    }
  };
  const BASE = [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)];
  sized({});
  expect('alle Reihen ohne Größe (Häuser) oder in Normgröße: wie oben', BASE);
  sized({ 13: 2 });
  expect('Maßstab 2 in Reihe 13 (305 m; ihre Schwellen 240 und 600 m): mittel statt fern', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 13, 1), rows(0, 0, 2), rows(14, 15, 2)]);
  sized({ 8: 1.5 });
  expect('Maßstab 1,5 in Reihe 8 (56 m; ihre Schwelle für die feinste Form 60 m): ganz nah wie 6 und 7', [ganz(6, 8), rows(4, 5, 0, fein), rows(9, 9, 0, fein), rows(1, 3, 1, fein), rows(10, 12, 1, fein), rows(0, 0, 2, fein), rows(13, 15, 2, fein)], top, fein);
  sized({ 15: 2 });
  expect('Maßstab 2 in Reihe 15 (405 m): mittel, und die Reihen 13 und 14 davor bleiben es auch (Hülle)', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 15, 1), rows(0, 0, 2)]);
  sized({ 10: 1.5 });
  expect('Maßstab 1,5 in Reihe 10 (155 m; ihre Schwelle 180 m): nah statt mittel', [rows(4, 10, 0), rows(1, 3, 1), rows(11, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  sized({ 10: 1.25 });
  expect('Maßstab 1,25 dort (Schwelle 150 m, die Reihe steht 155 m weit): bleibt mittel', BASE);
  sized({ 0: 4 });
  expect('Maßstab 4 in Reihe 0 (305 m hinter dem Auge; 480 m): nah, mit allen Reihen bis zum Auge', [rows(0, 9, 0), rows(10, 12, 1), rows(13, 15, 2)]);
  sized({ 4: 0.5, 9: 0.25, 1: 0.5, 12: 0.5 });
  expect('Maßstab unter 1 (Reihen 1, 4, 9 und 12): keine Reihe wechselt früher', BASE);
  // die größte Pflanze der Reihe zählt, in welcher Reihenfolge sie auch kommen
  sized({ 13: 1.25 });
  cull.add(13, 15, 0, -(lo(13) + 20), 0, 2);
  cull.add(13, 15, 0, -(lo(13) + 30), 0, 1.5);
  expect('Maßstäbe 1,25, 2 und 1,5 in Reihe 13: wie Maßstab 2', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 13, 1), rows(0, 0, 2), rows(14, 15, 2)]);
  // geleert und neu gefüllt: die alte Größe ist vergessen
  cull.clearRow(13);
  cull.add(13, 10, 0, -(lo(13) + 5), 0, 1);
  cull.add(13, 20, 3, -(lo(13) + 45), 0);
  expect('Reihe 13 geleert und in Normgröße neu gefüllt: wieder fern', BASE);
  // in eine andere Buchführung übernommen (Scenery.pack): Die Größe wandert mit
  sized({ 13: 2, 10: 1.5 });
  const cull2 = new RowCull();
  cull2.reset(R);
  for (let row = 0; row < R; row++) cull2.take(row, cull, row);
  const mesh2 = cullByRows(rowMesh(2000, F), cull2);
  setRows(mesh2, per(60));
  const rows2 = (r0, r1, f) => rows(r0, r1, f, mesh2);
  expect('take: Die Reihen wechseln in der anderen Buchführung genauso (10 nah, 13 mittel)', [rows2(4, 10, 0), rows2(1, 3, 1), rows2(11, 13, 1), rows2(0, 0, 2), rows2(14, 15, 2)], top, mesh2);
  // jede Art von Durchgang mit ihren Schwellen: der Rückspiegel mit 60 und 160 m
  sized({ 9: 2, 12: 2 });
  klass('spiegel', [rows(5, 9, 0), rows(3, 4, 1), rows(10, 12, 1), rows(0, 2, 2), rows(13, 15, 2)], 'Rückspiegel mit Maßstab 2 in den Reihen 9 (105 m; 120 m) und 12 (255 m; 320 m): nah bis 9, mittel bis 12');
  // … die Schattenkarte der Sonne hat keine: auch mit großen Pflanzen alles nah
  klass('schatten', [rows(0, 15, 0)], 'Schattenkarte der Sonne mit großen Pflanzen: unverändert alle Reihen nah');
  sized({ 0: 4, 15: 4 });
  klass('weit', [rows(0, 15, 2)], 'weite Schattenkarte: auch große Pflanzen in der Fernform');
  // … und mit herangeholter Ferne: Beides wächst miteinander (20° Blickwinkel: 377 m mal 1,25 sind 471 m)
  sized({ 15: 1.25 });
  top.userData.rowEye = tele;
  expect('Auge mit 20° Blickwinkel und Maßstab 1,25 in Reihe 15 (405 m): nah', [rows(0, 15, 0)]);
  top.userData.rowEye = eye;
  sized({});

  // Was die Kamera sieht, ändert keine Form. Die Bereiche sind Hüllen über alle Reihen der Buchführung: Eine Reihe
  // außerhalb des Bilds hält, was zwischen ihr und dem Auge steht, so fein wie eine sichtbare. Sonst fiele die Hülle
  // zusammen, sobald ihre letzte Reihe aus dem Bild wandert, und baute sich mit der nächsten wieder auf: An Halt 18
  // der Rundfahrt (Schleife der Autobahn) wechselten so ferne Reihen mehrmals in der Sekunde die Form (10.12.2026).
  // fenster(r0, r1): eine Kamera von oben, die genau die Reihen r0 bis r1 sieht; das Auge bleibt, wo es ist
  const fenster = (r0, r1) => {
    const za = -(lo(r0) + 15);
    const zb = -(lo(r1) + 35);
    const c = new THREE.OrthographicCamera(-100, 100, (za - zb) / 2, (zb - za) / 2, 1, 2000);
    c.up.set(0, 0, -1);
    c.position.set(0, 900, (za + zb) / 2);
    c.lookAt(0, 0, (za + zb) / 2);
    c.updateMatrixWorld(true);
    c.userData.rowEye = eye;
    return c;
  };
  const sees = (cam) => (newFrame(), cull.plan(renderer, cam, mesh), `${cull.first(cam)} bis ${cull.last(renderer, cam, mesh)}`);
  check(sees(fenster(1, 14)) === '1 bis 14' && sees(fenster(6, 6)) === '6 bis 6' && sees(fenster(0, 15)) === '0 bis 15' && sees(fenster(13, 15)) === '13 bis 15', `Fenster von oben: Die Kamera sieht genau ihre Reihen (${sees(fenster(1, 14))}, ${sees(fenster(6, 6))}, ${sees(fenster(0, 15))}, ${sees(fenster(13, 15))})`);
  const inWindow = (text, want, r0, r1) => expect(text, want, fenster(r0, r1), mesh, false);
  inWindow('Kamera sieht nur die Reihen 1 bis 14: dieselben Formen wie im Blick auf alle', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(13, 14, 2)], 1, 14);
  sized({ 15: 2 });
  inWindow('… mit Maßstab 2 in Reihe 15, die sie nicht sieht (405 m; 600 m): 13 und 14 davor bleiben mittel', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 14, 1)], 1, 14);
  sized({ 0: 4 });
  inWindow('… mit Maßstab 4 in Reihe 0 hinter dem Bild (305 m; 480 m): nah von Reihe 1 an', [rows(1, 9, 0), rows(10, 12, 1), rows(13, 14, 2)], 1, 14);
  sized({});
  inWindow('Kamera sieht nur die Reihen 13 bis 15, jenseits aller Schwellen: alles fern', [rows(13, 15, 2)], 13, 15);
  inWindow('nur die Reihen 0 bis 2: mittel ab Reihe 1, nichts Nahes', [rows(1, 2, 1), rows(0, 0, 2)], 0, 2);
  inWindow('nur die Reihen 10 bis 12: alle mittel', [rows(10, 12, 1)], 10, 12);
  inWindow('nur die Reihen 8 bis 11: nah bis 9, dann mittel', [rows(8, 9, 0), rows(10, 11, 1)], 8, 11);
  // … und für jedes Fenster und einige Verteilungen großer Pflanzen: jede Reihe in der Form, die sie im Blick auf alle
  // Reihen hat (oben von Hand nachgerechnet), und nichts außerhalb des Fensters gezeichnet
  const formsBy = (cam) => {
    newFrame();
    const pass = passOf(mesh, cam, false);
    const st = mesh.userData.rowStart;
    const out = new Array(R).fill('-');
    let clean = pass.self.count === 0 && pass.early === 0;
    for (const p of pass.parts) {
      const f = F.indexOf(p.group);
      let hit = 0;
      for (let r = 0; r < R; r++) {
        if (st[r] < p.start || st[r + 1] > p.start + p.count) continue;
        clean &&= out[r] === '-';
        out[r] = 'nmf'[f];
        hit += st[r + 1] - st[r];
      }
      clean &&= f >= 0 && hit === p.count;
    }
    return clean ? out.join('') : 'unsauber';
  };
  const windows = tally();
  let windowsSeen = 0;
  const spreads = [{}, { 15: 2 }, { 0: 4 }, { 0: 4, 15: 2 }, { 13: 2 }, { 10: 1.5 }, { 2: 1.5, 14: 1.3 }, { 0: 1.02, 15: 1.4 }, { 14: 3 }];
  const allSeen = [];
  for (const spread of spreads) {
    sized(spread);
    const all = formsBy(top);
    allSeen.push(all);
    for (let r0 = 0; r0 < R; r0++) {
      for (let r1 = r0; r1 < R; r1++) {
        windowsSeen++;
        const got = formsBy(fenster(r0, r1));
        const want = all.split('').map((c, r) => (r >= r0 && r <= r1 ? c : '-')).join('');
        if (got !== want) miss(windows, () => `${JSON.stringify(spread)} Fenster ${r0}–${r1}: ${got} statt ${want}`);
      }
    }
  }
  check(windows.n === 0 && windowsSeen === spreads.length * 136 && allSeen.join(' ') === 'fmmmnnnnnnmmmfff fmmmnnnnnnmmmmmm nnnnnnnnnnmmmfff nnnnnnnnnnmmmmmm fmmmnnnnnnmmmmff fmmmnnnnnnnmmfff fmmmnnnnnnmmmmmf mmmmnnnnnnmmmmmm fmmmnnnnnnnnnnnf', `${windowsSeen} Fenster (jeder Ausschnitt der 16 Reihen, ${spreads.length} Verteilungen großer Pflanzen): jede Reihe in der Form, die sie im Blick auf alle hat, nichts außerhalb gezeichnet: ${told(windows)}`);
  sized({});

  // Wo das Auge steht. Ohne rowEye: die Kamera des Durchgangs (sie steht über derselben Stelle)
  delete top.userData.rowEye;
  expect('ohne rowEye zählt die Kamera des Durchgangs selbst (waagrecht: ihre Höhe spielt keine Rolle)', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  // ein fremdes Auge ohne Eltern: seine Lage (position), auch wenn seine Weltmatrix noch die alte ist (hier: Nullpunkt)
  const stale = new THREE.PerspectiveCamera(58, 16 / 9, 0.25, 3200);
  stale.position.set(0, 1.2, -150);
  top.userData.rowEye = stale;
  expect('fremdes Auge ohne Eltern: seine Lage zählt, nicht seine (alte) Weltmatrix', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  // ein Auge, das an etwas hängt: seine Weltmatrix (Lage im Elternteil −50, in der Welt −150)
  const rig = new THREE.Group();
  rig.position.set(0, 0, -100);
  const hung = new THREE.PerspectiveCamera(58, 16 / 9, 0.25, 3200);
  hung.position.set(0, 1.2, -50);
  rig.add(hung);
  rig.updateMatrixWorld(true);
  top.userData.rowEye = hung;
  expect('Auge an einem Elternteil: seine Weltmatrix zählt', [rows(4, 9, 0), rows(1, 3, 1), rows(10, 12, 1), rows(0, 0, 2), rows(13, 15, 2)]);
  top.userData.rowEye = eye;

  // Der Farn: nah und mittel dieselbe Form, in der Ferne keine. Ein Aufruf für die Reihen bis zur zweiten Schwelle
  const A = { start: 0, count: 168 };
  const fern = cullByRows(rowMesh(400, [A, A, null]), cull);
  setRows(fern, per(10));
  rowStats.drawn = rowStats.total = rowStats.calls = 0;
  rowStats.forms.fill(0);
  expect('nah und mittel dieselbe Form, fern keine (Farn): ein Aufruf für die Reihen 1 bis 12, dahinter nichts', [rows(1, 12, 0, fern)], top, fern);
  check(rowStats.drawn === 120 && rowStats.total === 160 && rowStats.calls === 1, `Zähler dabei: ${rowStats.drawn} von ${rowStats.total} in ${rowStats.calls} Aufruf`);
  top.userData.rowLod = 'weit';
  expect('… in der weiten Schattenkarte gar nicht', [], top, fern);
  delete top.userData.rowLod;
  // Häuser und alles andere ohne Formen: ein Aufruf, ganze Geometrie, in jeder Art von Durchgang
  const plain = cullByRows(rowMesh(400), cull);
  setRows(plain, per(10));
  expect('Netz ohne Formen (Häuser): ein Aufruf mit der ganzen Geometrie', [rows(0, 15, null, plain)], top, plain);

  // Die Schattenkarte der Sonne (rowLod „schatten“, FORMEN: null) zeichnet ihre Reihen wie vor Paket B1: alle in der
  // Nahform, und hinten fehlt nichts – ab der ersten Instanz bis zur letzten Reihe, die sie sieht. Hier eine Karte,
  // die nur die Reihen 5 bis 9 sieht; dieselbe Kamera als Hauptbild zeichnete nur diese, nach Abstand geformt
  const sonne = fenster(5, 9);
  sonne.userData.rowLod = 'schatten';
  check(sees(sonne) === '0 bis 9' && sees(fenster(5, 9)) === '5 bis 9', `Schattenkarte der Sonne, sieht die Reihen 5 bis 9: Ihr Durchgang beginnt bei der ersten Reihe (${sees(sonne)}), der des Hauptbilds mit demselben Ausschnitt bei der ersten sichtbaren (${sees(fenster(5, 9))})`);
  expect('… Bäume: ein Aufruf ab der ersten Instanz, alle Reihen bis 9 nah', [rows(0, 9, 0)], sonne, mesh, true);
  expect('… das Hauptbild mit demselben Ausschnitt dagegen: nur die Reihen 5 bis 9, nah bis 9', [rows(5, 9, 0)], fenster(5, 9), mesh, false);
  expect('… Farn: in allen Reihen bis 9, auch jenseits seiner Fernschwelle', [rows(0, 9, 0, fern)], sonne, fern, true);
  expect('… Häuser: ein Aufruf ab der ersten Instanz mit der ganzen Geometrie', [rows(0, 9, null, plain)], sonne, plain, true);
  // … und das sind genau die Instanzen im selben Bereich der Geometrie, die sie vor Paket B1 zeichnete (vorB1: von
  // der ersten Instanz bis zum Ende ihrer letzten sichtbaren Reihe, Nahform oder ganze Geometrie; damals zeichnete
  // das Netz selbst, heute sein Stellvertreter)
  for (const [name, m] of [['Bäume', mesh], ['Farn', fern], ['Häuser', plain]]) {
    newFrame();
    const neu = passOf(m, sonne, true);
    const Fm = m.geometry.userData.formen;
    const [a, n] = vorB1(m, sonne, 0, 9);
    const same = neu.self.count === 0 && neu.parts.length === 1 && neu.parts[0].start === a && neu.parts[0].count === n && neu.parts[0].group === (Fm ? Fm[0] : null);
    check(same && a === 0 && n > 0, `… ${name}: genau die Instanzen wie vor Paket B1 (${a}+${n}) im selben Bereich der Geometrie`);
  }
  // Sieht sie nichts, zeichnet sie nichts
  const blind = persp(40, 1, 0.3, 3000, [0, 50, 0], [0, 500, -1]);
  blind.userData.rowLod = 'schatten';
  expect('… eine Karte, die keine Reihe sieht: nichts', [], blind, mesh, true);

  // Die Sichten auf die Puffer verhalten sich für alle, die das Netz füllen, wie die Attribute von three.js
  const col = new THREE.Color(0.25, 0.5, 0.75);
  mesh.setMatrixAt(7, _fm.makeTranslation(1, 2, 3));
  mesh.setColorAt(7, col);
  mesh.getMatrixAt(7, _fm2);
  mesh.getColorAt(7, _fc);
  check(mesh.instanceMatrix.isInterleavedBufferAttribute && mesh.instanceMatrix.data.isInstancedInterleavedBuffer && mesh.instanceMatrix.data.meshPerAttribute === 1 && mesh.instanceMatrix.array.length === 2000 * 16 && mesh.instanceColor.array.length === 2000 * 3 && mesh.instanceMatrix.count === 2000 && _fm2.elements[12] === 1 && _fm2.elements[14] === 3 && _fc.g === 0.5 && mesh.instanceColor.array[0] === 1, 'instanceMatrix und instanceColor: ein Puffer je Art (16 und 3 Zahlen je Instanz), setMatrixAt, setColorAt und zurück; Farben sind weiß, bis jemand sie setzt');
  mesh.instanceMatrix.addUpdateRange(32, 16);
  mesh.instanceMatrix.needsUpdate = true;
  check(mesh.instanceMatrix.data.updateRanges.length === 1 && mesh.instanceMatrix.updateRanges === mesh.instanceMatrix.data.updateRanges && mesh.instanceMatrix.data.version === 1 && mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage) === mesh.instanceMatrix && mesh.instanceMatrix.usage === THREE.DynamicDrawUsage && mesh.instanceMatrix.data.usage === THREE.DynamicDrawUsage, 'addUpdateRange, needsUpdate und setUsage gelten dem gemeinsamen Puffer');
  mesh.instanceMatrix.clearUpdateRanges();
  check(mesh.instanceMatrix.data.updateRanges.length === 0, 'clearUpdateRanges ebenso');
  // Nummern: verworfene Netze geben ihre an das nächste mit derselben Geometrie
  const g = mesh.geometry;
  const a = cullByRows(new THREE.InstancedMesh(g, mesh.material, 400), cull);
  setRows(a, [60, 20, 20, 20, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  const idsA = drawnAs(five, top, a)[2].parts.map((p) => p.object.id);
  a.dispose();
  const b = cullByRows(new THREE.InstancedMesh(g, mesh.material, 400), cull);
  setRows(b, [60, 20, 20, 20, 5, 5, 5, 5, 5, 5, 20, 20, 20, 20, 20, 20]);
  const idsB = drawnAs(five, top, b)[2].parts.map((p) => p.object.id);
  check(idsA.every((id) => id < 0 && !ids.includes(id)) && idsA.slice().sort().join() === idsB.slice().sort().join(), `Nummern der Stellvertreter: je Netz eigene (${idsA.join(', ')}); nach dispose bekommt sie das nächste Netz derselben Geometrie (${idsB.join(', ')})`);
  // Zufall: cullByRows zieht für die Kennung des Lagenpuffers vier Zahlen wie vor Paket B1, der Farbenpuffer keine
  // (ohneWurf; tools/PRUEFEN.md „Zufall“: three.js zieht Kennungen aus Math.random, das Spiel hat es mit Saat ersetzt)
  const random = Math.random;
  let draws = 0;
  Math.random = () => (draws++, random());
  const fresh = new THREE.InstancedMesh(g, mesh.material, 8);
  const made = draws;
  cullByRows(fresh, cull);
  Math.random = random;
  check(draws - made === 4, `cullByRows zieht ${draws - made} Zufallszahlen (wie vor Paket B1: vier für die Kennung des Lagenpuffers)`);
}

// --- Abstand einer Reihe zum Auge ------------------------------------------------------------------------------------
// Welche Form eine Reihe zeigt, hängt am waagrechten Abstand des Auges zu ihrem Streifen (within, dist2): zum Viereck
// aus den vier gebogenen Ecken des Quaders, abzüglich dessen, was der Bogen der Längskante auf der Seite des Auges über
// die Sehne des Vierecks hinausragt (an drei Stellen gemessen; an einer Kante tief innen in der Kurve, wo die Welt
// gestaucht wird, unendlich: Von dort aus zählt nur die Hüllkugel). Hier gegen die Wahrheit gehalten: den Rand dessen,
// was beim Biegen aus dem Grundriss des Quaders wird, alle halbe Meter abgetastet. Der gerechnete Abstand darf unter
// dem wahren liegen (dann bleibt die Reihe länger fein), darüber nur um einen kleinen Rest (wo die Bezugslinie springt
// oder der Stich des Bogens zwischen den drei Stellen sitzt). Das Viereck allein lag für ferne Streifen in engen
// Bögen über 20 m daneben, in gestauchter Welt über 70 m.
console.log('Abstand zum Streifen einer Reihe (within, dist2) auf gebogener Bahn');
{
  const rnd = rng(53);
  const obj = { matrixWorld: new THREE.Matrix4() };
  const cam = CAMS.Sicht(0);
  const cull = new RowCull();
  const R = 64; // von 300 m hinter bis 2900 m vor dem Wagen
  const BAND = [[-600, -100.01], [-100, -0.01], [0, 99.99], [100, 600]];
  const bent = (x, d) => {
    curvePoint(_p.set(x, 0, -d));
    return [_p.x, _p.z];
  };
  /** Rand des Grundrisses x0 … x1, da … db in der gebogenen Welt (at biegt): längs alle halbe Meter, quer alle 2 m. */
  const outline = (x0, x1, da, db, at) => {
    const edge = [];
    for (let j = 0, m = Math.ceil((db - da) / 0.5); j <= m; j++) edge.push(at(x0, da + ((db - da) * j) / m), at(x1, da + ((db - da) * j) / m));
    for (let j = 0, m = Math.ceil((x1 - x0) / 2) + 1; j <= m; j++) edge.push(at(x0 + ((x1 - x0) * j) / m, da), at(x0 + ((x1 - x0) * j) / m, db));
    return edge;
  };
  // shear: das Netz hängt in einem gescherten Rahmen (Knotenpunkt, world/xxl/frames.js: x' = x + a + b · d). Aus dem
  // Quader wird ein Spat; der Streifen gilt dem Quader längs der Achsen, der ihn einschließt (liegt also eher näher)
  for (const [name, tables, shear, carMax, anyMax] of [['gerade', 1, false, 0.01, 0.01], ['wie im Spiel', 16, false, 0.3, 1], ['enger und steiler', 8, false, 0.3, 1], ['wie im Spiel', 8, true, 0.3, 1]]) {
    // größter Fehler: der gerechnete Abstand über dem wahren (früh grob), fürs Auge am Wagen und für Augen irgendwo;
    // das Viereck allein; und darunter (länger fein)
    let car = 0;
    let any = 0;
    let fine = 0;
    let fineCar = 0;
    let raw = 0;
    let squeezed = 0;
    let sieved = 0;
    let n = 0;
    const filter = tally();
    for (let t = 0; t < tables; t++) {
      BAHNEN[name](rnd);
      const sa = shear ? (rnd() - 0.5) * 400 : 0;
      const sb = shear ? (rnd() - 0.5) * 0.7 : 0;
      obj.matrixWorld.set(1, 0, -sb, sa, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
      cull.reset(R);
      const boxes = [];
      for (let row = 0; row < R; row++) {
        for (let band = 0; band < 4; band++) {
          if (rnd() < 0.35) continue;
          const [b0, b1] = BAND[band];
          const xs = [b0 + rnd() * (b1 - b0), b0 + rnd() * (b1 - b0)].sort((p, q) => p - q);
          // (die Kugeln der Instanzen ragen über die 50 m der Reihe hinaus oder füllen sie nicht)
          const lo = -300 + ROW * row;
          const da = lo - 8 + rnd() * 15;
          const db = lo + ROW + 8 - rnd() * 15;
          cull.add(row, xs[0], 0, -da, 0);
          cull.add(row, xs[1], 5, -db, 0);
          boxes.push({ row, i: rowBox(row, xs[0]) });
        }
      }
      newFrame();
      cull.plan(renderer, cam, obj);
      for (let k = 0; k < 60; k++) {
        const b = boxes[Math.floor(rnd() * boxes.length)];
        cull.hull(b.i);
        // (der Quader liegt in float32 vor: seine Kanten von dort)
        const B = cull.box.subarray(b.i * 6, b.i * 6 + 6);
        const [x0, x1, da, db] = [B[0], B[3], -B[5], -B[2]];
        const edge = outline(x0, x1, da, db, (x, d) => bent(x + sa + sb * d, d));
        for (let e = 0; e < 8; e++) {
          // Auge: am Wagen (wie die Kameras des Spiels) oder irgendwo bis 500 m um den Quader, als Punkt der geraden Welt
          const atCar = e < 3;
          const de = atCar ? (rnd() - 0.5) * 20 : (da + db) / 2 + (rnd() - 0.5) * 1000;
          const xe = atCar ? (rnd() - 0.5) * 24 : (x0 + x1) / 2 + sa + sb * de + (rnd() - 0.5) * 1000;
          const [ex, ez] = bent(xe, de);
          let truth = Infinity;
          if (xe - sa - sb * de >= x0 && xe - sa - sb * de <= x1 && de >= da && de <= db) truth = 0;
          else for (const q of edge) truth = Math.min(truth, Math.hypot(q[0] - ex, q[1] - ez));
          // (der Überstand des Bogens auf der Seite des Auges zählt mit: cull.over; unendlich, wo die Welt gestaucht
          // wird – dort entscheidet allein die Hüllkugel)
          const quad = Math.sqrt(cull.dist2(b.i, ex, ez));
          const over = cull.over;
          const got = quad - over;
          n++;
          if (over === Infinity) squeezed++;
          else {
            raw = Math.max(raw, quad - truth);
            if (atCar) fineCar = Math.max(fineCar, truth - got);
            fine = Math.max(fine, truth - got);
          }
          if (atCar) car = Math.max(car, got - truth);
          else any = Math.max(any, got - truth);
          // within: dasselbe für die ganze Reihe, davor die Hüllkugel als Filter. Sagt within ja, erreicht ein
          // Streifen der Reihe die Schwelle (nichts erfunden); sagt es nein, ist dieser wahre Streifen so weit weg
          const d = [30, 40, 60, 80, 120, 160, 300, 943][Math.floor(rnd() * 8)];
          let slow = false;
          for (let i = b.row * 4; i < b.row * 4 + 4; i++) if (cull.hull(i) && Math.sqrt(cull.dist2(i, ex, ez)) - cull.over < d) slow = true;
          const inRow = cull.within(b.row, ex, ez, d);
          if (inRow && !slow) miss(filter, () => `Reihe ${b.row}, Auge (${f1(ex)}, ${f1(ez)}), ${d} m: within sagt ja, nachgerechnet nein`);
          if (!inRow && truth < d - (atCar ? carMax : anyMax)) miss(filter, () => `Reihe ${b.row}, Auge (${f1(ex)}, ${f1(ez)}), ${d} m: within sagt nein, der wahre Streifen ist ${f1(truth)} m weg`);
          if (inRow !== slow) sieved++;
          // … und genau an der Grenze: Eine Schwelle knapp über dem wahren Abstand dieses Streifens (plus der erlaubte
          // Rest) erreicht die Reihe immer
          const edgeD = truth + (atCar ? carMax : anyMax) + 1e-3;
          if (!cull.within(b.row, ex, ez, edgeD)) miss(filter, () => `Reihe ${b.row}, Auge (${f1(ex)}, ${f1(ez)}): within sagt bei ${edgeD.toFixed(2)} m nein, der wahre Streifen ist ${truth.toFixed(2)} m weg`);
        }
      }
    }
    check(car <= carMax && any <= anyMax && filter.n === 0, `Bahnen „${name}“ (${tables})${shear ? ' im gescherten Rahmen' : ''}, ${n} Abstände: Der gerechnete Abstand liegt höchstens ${car.toFixed(2)} m über dem wahren fürs Auge am Wagen (erlaubt ${carMax}), ${any.toFixed(2)} m für Augen irgendwo (erlaubt ${anyMax}); das Viereck allein, ohne den Überstand des Bogens, bis ${raw.toFixed(1)} m; darunter (länger fein) bis ${fineCar.toFixed(1)} m am Wagen, ${fine.toFixed(1)} m irgendwo; ${squeezed}-mal steht das Auge an einer gestauchten Kante (dort zählt die Hüllkugel); within erfindet nichts und übersieht nichts (${told(filter)}; ${sieved}-mal sortiert die Hüllkugel aus, was Viereck und Überstand noch erreicht hätten)`);
  }
  obj.matrixWorld.identity();
  {
    // Ein S-Bogen innerhalb einer Reihe (25 m lang R 110 m nach der einen Seite, dann ebenso eng nach der anderen): Die
    // Längskanten kreuzen ihre Sehne bei der Mitte und ragen davor und dahinter nach je einer Seite hinaus. Der
    // Überstand gilt deshalb auch für die Stellen zwischen Mitte und Ecken (lay misst an drei Stellen); in der Mitte
    // allein gemessen wäre er hier fast null und der Abstand gut einen halben Meter zu weit.
    const K = zeros();
    for (let j = 0; j < N; j++) {
      const d = D0 + j * DS;
      K[j] = d >= 200 && d < 225 ? 1 / 110 : d >= 225 && d < 250 ? -1 / 110 : 0;
    }
    setTable(K, zeros(), zeros());
    cull.reset(1);
    cull.add(0, 20, 0, -200, 0);
    cull.add(0, 60, 5, -250, 0);
    newFrame();
    cull.plan(renderer, cam, obj);
    const i = rowBox(0, 20);
    cull.hull(i);
    const edge = outline(20, 60, 200, 250, bent);
    let worst = 0;
    let raw = 0;
    let mid = Infinity;
    let reach = true;
    for (const x of [-20, 100]) {
      for (let d = 203; d <= 247; d += 2) {
        const [ex, ez] = bent(x, d);
        let truth = Infinity;
        for (const q of edge) truth = Math.min(truth, Math.hypot(q[0] - ex, q[1] - ez));
        const quad = Math.sqrt(cull.dist2(i, ex, ez));
        worst = Math.max(worst, quad - cull.over - truth);
        raw = Math.max(raw, quad - truth);
        mid = Math.min(mid, quad - cull.over - truth);
        reach &&= cull.within(0, ex, ez, truth + 0.1);
      }
    }
    check(raw > 0.5 && worst <= 0.1 && reach && mid > -2, `S-Bogen in einer Reihe: Das Viereck allein läge bis ${raw.toFixed(2)} m über dem wahren Abstand, mit dem Überstand der Bögen höchstens ${worst.toFixed(2)} m (erlaubt 0,1; darunter bis ${(-mid).toFixed(2)} m: länger fein); within erreicht jede Schwelle 10 cm über dem wahren Abstand`);
  }
  // ein Streifen ohne Breite (eine einzige Pflanze ohne Ausdehnung): Abstand zur Strecke, auch für ein Auge auf ihrer Linie
  curveTable.flat();
  curveTable.commit();
  cull.reset(1);
  cull.add(0, 15, 0, -100, 0);
  cull.add(0, 15, 0, -140, 0);
  newFrame();
  cull.plan(renderer, cam, obj);
  cull.hull(rowBox(0, 15));
  const thin = [cull.dist2(rowBox(0, 15), 15, -340), cull.dist2(rowBox(0, 15), 15, -120), cull.dist2(rowBox(0, 15), 45, -120)].map(Math.sqrt);
  check(Math.abs(thin[0] - 200) < 1e-3 && thin[1] === 0 && Math.abs(thin[2] - 30) < 1e-3 && cull.within(0, 15, -340, 201) && !cull.within(0, 15, -340, 199) && !cull.within(0, 15, -120, 0), `Streifen ohne Breite: ${thin.map(f1).join(', ')} m für ein Auge 200 m dahinter auf seiner Linie, darauf und 30 m daneben; eine Schwelle von 0 m erreicht nichts`);
}

// --- 3. und 4.: Netze mit Reihen ------------------------------------------------------------------------------------
const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
const { Scenery, SEG } = await import('../src/world/scenery.js');
const { PropSet, TYPES, PROP, addProp } = await import('../src/world/xxl/forest.js');
const { BESTAENDE } = await import('../src/world/xxl/bestand.js');
const { GEGENDEN } = await import('../src/world/xxl/gegend.js');

const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _c = new THREE.Vector3();
const keyOf = (M, C, i) => Array.prototype.join.call(M.subarray(i * 16, i * 16 + 16), ',') + '|' + Array.prototype.join.call(C.subarray(i * 3, i * 3 + 3), ',');
/** Reihen eines Netzes: Anfänge aufsteigend, am Ende alle Instanzen; row(i) = Reihe der Instanz i. */
function rowsOf(mesh, cull, t) {
  const st = mesh.userData.rowStart;
  const total = mesh.userData.rowTotal;
  let ok = st.length === cull.n + 1 && st[0] === 0 && st[cull.n] === total && mesh.count === total;
  for (let r = 0; ok && r < cull.n; r++) ok = st[r] <= st[r + 1];
  if (!ok) miss(t, () => `rowStart ${Array.from(st).slice(0, 8)}… (${st.length}) bei ${cull.n} Reihen und ${total} Instanzen, count ${mesh.count}`);
  return ok;
}

/**
 * Ein Satz Netze mit gemeinsamer Buchführung cull, im Stand der Tabelle und ihrer Weltmatrix:
 * - jeder Eckpunkt jeder Instanz liegt im Quader ihrer Reihe (im Raum des Netzes),
 * - gebogen in dessen Hüllkugel,
 * - und für jede Kamera aus cams: kein Eckpunkt einer Instanz vor der ersten oder hinter der letzten gezeichneten
 *   Reihe liegt im Sichtkörper.
 * stride: nur jeder soundsovielte Eckpunkt wird gebogen (phase wandert, so kommen über viele Aufrufe alle dran).
 * Gezeichnet ist dabei, was three.js in einem Durchgang mit dieser Kamera zeichnen würde (passOf):
 * - das Netz selbst nichts, seine Haken genau die Stücke der Regel (wantParts), die feinste Form zuerst; danach gilt
 *   das Netz wieder ganz (hooks);
 * - unabhängig von der Regel nachgezählt: jede Instanz der sichtbaren Reihen genau einmal, keine andere; es fehlt nur,
 *   was in seiner Form nichts hat (der Farn in der Ferne); und keine steht näher am Auge, als die Schwelle ihrer Form
 *   erlaubt – für Pflanzen über Normgröße die Schwelle mal ihrem Maßstab, gelesen aus ihrer Lage im Netz –, gemessen
 *   an ihrem Fußpunkt in der gebogenen Welt (forms; acc.tol Meter Spiel, so genau rechnet dist2 in rowcull.js;
 *   acc.coarse = knappster Fall);
 * - jede Reihe führt als Größe genau den Maßstab ihres größten Baums, mindestens 1 (sizes; Büsche, Farn und Steine
 *   zählen seit dem 24.12.2026 nicht mehr mit, xxl/pflanzen.js wechsel):
 *   Zu klein hieße zu früh grob, zu groß (Häuser mitgezählt, alte Reihen nicht vergessen) kostete nur Dreiecke.
 *   acc.gone(row): Maßstab der größten Pflanze, die nach dem Bauen aus der Reihe wieder entfernt wurde (Scenery
 *   räumt unter Brücken und an Orten frei; Hülle und Größe der Reihe bleiben dabei stehen, sie zählt also mit);
 * - die Schattenkarte der Sonne (jede Kamera dieser Art): genau die Instanzen in der Nahform, die sie vor Paket B1
 *   zeichnete, in einem Stück ab der ersten Instanz (sun; vorB1).
 * acc sammelt: rows, boxes, balls, seen, hooks, forms, sizes, sun (Verstöße), verts, je Kamera total, visible, drawn,
 * calls, was sie vor Paket B1 zeichnete (before, nach vorB1 gerechnet), und von den Netzen mit Formen (plants: ihre
 * Instanzen) die Zahl je Form (forms); dazu die größte Reihe (big) und wie viele Reihen mit Pflanzen über Normgröße
 * liegen (grown von sized).
 */
function checkSet(meshes, cull, cams, acc, stride = 1, phase = 0) {
  const live = meshes.filter((m) => m && m.userData.rowTotal > 0 && rowsOf(m, cull, acc.rows));
  if (!live.length) return;
  for (const [name] of cams) (acc.cams[name] ??= { drawn: 0, total: 0, visible: 0, passes: 0, calls: 0, before: 0, plants: 0, fein: 0, forms: [0, 0, 0] }).passes++;
  const whole = (mesh) => mesh.count === mesh.userData.rowTotal && mesh.instanceMatrix.offset === 0 && mesh.instanceColor.offset === 0 && mesh.geometry.drawRange.start === 0 && mesh.geometry.drawRange.count === Infinity;

  // (last() erkennt neue Bahn und neue Lage)
  newFrame();
  const lasts = cams.map(([, cam]) => cull.last(renderer, cam, live[0]));
  const firsts = cams.map(([, cam]) => cull.first(cam));
  const eyes = cams.map(([, cam]) => eyeOf(cam));
  const planes = cams.map(([, cam]) => frustumOf(cam).planes.map((p) => [p.normal.x, p.normal.y, p.normal.z, p.constant]));
  const B = cull.box;
  // Größe jeder Reihe, hier aus den Lagen der Pflanzen selbst: das größte Maß der größten (mindestens 1)
  const grow = new Float64Array(cull.n).fill(1);
  const planted = new Uint8Array(cull.n);
  for (const mesh of live) {
    if (!mesh.geometry.userData.formen) continue;
    const st = mesh.userData.rowStart;
    const A = mesh.instanceMatrix.array;
    for (let row = 0; row < cull.n; row++) {
      for (let i = st[row]; i < st[row + 1]; i++) {
        planted[row] = 1;
        const k = wechselAt(mesh, A, i);
        if (k > grow[row]) grow[row] = k;
      }
    }
  }
  for (let row = 0; row < cull.n; row++) {
    const was = acc.gone ? acc.gone(row) : 0;
    if (was > grow[row]) {
      grow[row] = was;
      acc.cleared++;
    }
    // (das Netz hält die Lagen in float32, die Buchführung ihre Größe auch: gleich bis auf deren Rundung)
    if (Math.abs(cull.size[row] - grow[row]) > 1e-5 * grow[row]) miss(acc.sizes, () => `Reihe ${row}: Größe ${cull.size[row]}, ihre größte Pflanze hat den Maßstab ${grow[row].toFixed(5)}`);
    if (!planted[row]) continue;
    acc.sized++;
    if (grow[row] > 1) acc.grown++;
    if (grow[row] > acc.big) acc.big = grow[row];
  }
  for (const mesh of live) {
    const st = mesh.userData.rowStart;
    const total = mesh.userData.rowTotal;
    const F = mesh.geometry.userData.formen;
    const pos = mesh.geometry.attributes.position;
    const steif = mesh.geometry.attributes.cwSteifA;
    const center = mesh.geometry.boundingSphere.center;
    const W = mesh.matrixWorld;
    const visible = new Uint8Array(cams.length);
    // je Kamera: in welcher Form jede Instanz gezeichnet wird (−1: gar nicht)
    const shown = [];
    for (let c = 0; c < cams.length; c++) {
      const [name, cam] = cams[c];
      const s = acc.cams[name];
      const pass = passOf(mesh, cam);
      const want = wantParts(mesh, cull, cam, firsts[c], lasts[c]);
      // gezeichnet wird von der feinsten Form zur gröbsten, Stücke derselben Form von hinten nach vorn
      const G = F && vier(mesh.geometry);
      const order = F ? want.map((w, i) => [G.indexOf(w[2]), i, w]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).map((o) => o[2]) : want;
      if (pass.parts.length !== order.length || order.some((w, i) => pass.parts[i].start !== w[0] || pass.parts[i].count !== w[1] || pass.parts[i].group !== w[2])) miss(acc.hooks, () => `${name}: gezeichnet ${partsText(listOf(pass), F)}, nach der Regel ${partsText(order, F)}`);
      if (pass.self.count !== 0 || pass.early) miss(acc.hooks, () => `${name}: das Netz zeichnet selbst (${pass.self.count} Instanzen, ${pass.early} Stücke vor seinem Aufruf)`);
      if (pass.parts.some((p) => p.camera !== cam || p.geometry !== mesh.geometry || p.material !== pass.material || p.scene !== pass.scene || Object.getPrototypeOf(p.object) !== mesh || !(p.object.id < 0) || p.object.instanceMatrix.data !== mesh.instanceMatrix.data || p.object.instanceColor.data !== mesh.instanceColor.data || p.object.instanceColor.offset !== p.start * 3)) miss(acc.hooks, () => `${name}: ein Stück mit falscher Kamera, Geometrie, falschem Material oder falschen Puffern`);
      if (!whole(mesh)) miss(acc.hooks, () => `${name}: nach dem Durchgang gilt das Netz nicht wieder ganz (${mesh.count} von ${total} Instanzen)`);
      // was dieser Durchgang vor Paket B1 von diesem Netz zeichnete
      const [a, n] = vorB1(mesh, cam, firsts[c], lasts[c]);
      s.before += n;
      // die Schattenkarte der Sonne: genau diese Instanzen in der Nahform (damals das Netz selbst, heute ein Stück),
      // ab der ersten Reihe
      if (wieVorB1(cam)) {
        acc.sunPasses++;
        const one = n ? pass.parts.length === 1 && pass.parts[0].start === a && pass.parts[0].count === n && pass.parts[0].group === (F ? F[0] : null) : pass.parts.length === 0;
        if (!one || firsts[c] !== 0 || a !== 0) miss(acc.sun, () => `${name}: zeichnet ${partsText(listOf(pass), F)} ab Reihe ${firsts[c]}, vor Paket B1 ${a}+${n}`);
      }
      const form = new Int8Array(total).fill(-1);
      for (const p of pass.parts) {
        // (0 nah, 1 mittel, 2 fern; die feinste zählt als nah, hier steht nur, dass sie nicht zu weit reicht)
        const fein = F && p.group && p.group === mesh.geometry.userData.fein;
        const f = F && p.group && !fein ? F.indexOf(p.group) : 0;
        if (fein) {
          s.fein += p.count;
          if (!formenOf(cam)[2]) miss(acc.forms, () => `${name}: zeigt die feinste Form, das darf nur das Hauptbild`);
        }
        for (let i = p.start; i < p.start + p.count; i++) {
          if (form[i] >= 0 || i >= total) miss(acc.forms, () => `${name}: Instanz ${i} doppelt oder jenseits des Netzes gezeichnet`);
          form[i] = f;
        }
        s.drawn += p.count;
      }
      s.calls += pass.parts.length;
      s.total += total;
      if (F) s.plants += total;
      shown.push(form);
    }
    for (let row = 0; row < cull.n; row++) {
      for (let i = st[row]; i < st[row + 1]; i++) {
        mesh.getMatrixAt(i, _m);
        // Formen: am Fußpunkt der Instanz in der gebogenen Welt gemessen
        curvePoint(_o.set(_m.elements[12], _m.elements[13], _m.elements[14]).applyMatrix4(W));
        for (let c = 0; c < cams.length; c++) {
          let f = shown[c][i];
          if (row < firsts[c] || row > lasts[c]) {
            if (f >= 0) miss(acc.forms, () => `${cams[c][0]}: Instanz ${i} der Reihe ${row} gezeichnet, sichtbar sind nur die Reihen ${firsts[c]} bis ${lasts[c]}`);
            continue;
          }
          if (f < 0) {
            // fehlen darf nur, was in der Ferne keine Form hat
            if (!F || F[2] !== null) {
              miss(acc.forms, () => `${cams[c][0]}: Instanz ${i} der sichtbaren Reihe ${row} fehlt`);
              continue;
            }
            f = 2;
          }
          if (!F) continue;
          if (F[f] === F[0]) {
            acc.cams[cams[c][0]].forms[0]++;
            continue;
          }
          acc.cams[cams[c][0]].forms[f]++;
          const E = eyes[c];
          // ihre Schwelle: die des Durchgangs, für eine Pflanze über Normgröße mal ihrem Maßstab
          const limit = E[f + 1] * Math.max(1, wechselAt(mesh, mesh.instanceMatrix.array, i));
          const margin = Math.hypot(_o.x - E[0], _o.z - E[1]) - limit;
          if (margin < acc.coarse) acc.coarse = margin;
          if (margin < -acc.tol) miss(acc.forms, () => `${cams[c][0]}: Instanz ${i} der Reihe ${row} in der Form ${['nah', 'mittel', 'fern'][f]} (${shown[c][i] < 0 ? 'fehlt' : 'gezeichnet'}), ${f1(-margin)} m vor ihrer Schwelle ${f1(limit)} m`);
        }
        const b = rowBox(row, _c.copy(center).applyMatrix4(_m).x);
        const o = b * 6;
        const hull = cull.hull(b);
        if (!hull) {
          miss(acc.boxes, () => `Instanz ${i} der Reihe ${row}: ihr Quader ${b} ist leer`);
          continue;
        }
        visible.fill(0);
        for (let k = 0; k < pos.count; k++) {
          _v.fromBufferAttribute(pos, k).applyMatrix4(_m);
          // (Quader in float32, Eckpunkte hier doppelt genau: 1 mm Spiel)
          if (_v.x < B[o] - 1e-3 || _v.y < B[o + 1] - 1e-3 || _v.z < B[o + 2] - 1e-3 || _v.x > B[o + 3] + 1e-3 || _v.y > B[o + 4] + 1e-3 || _v.z > B[o + 5] + 1e-3) {
            miss(acc.boxes, () => `Instanz ${i} der Reihe ${row}: Eckpunkt ${_v.toArray().map(f1)} außerhalb des Quaders ${Array.from(B.subarray(o, o + 6)).map(f1)}`);
          }
          if ((k + i + phase) % stride) continue;
          acc.verts++;
          // (Häuser und Kirchen der Dörfer biegen sich nicht: ihr Punkt folgt ihrem Fuß)
          if (steif) acc.steif++;
          curvePoint(_v.applyMatrix4(W), steif ? _f.set(_m.elements[12], _m.elements[13], _m.elements[14]).applyMatrix4(W) : null);
          const dist = Math.hypot(_v.x - hull[0], _v.y - hull[1], _v.z - hull[2]);
          if (dist > hull[3] + 1e-6) miss(acc.balls, () => `Instanz ${i} der Reihe ${row}: gebogener Eckpunkt ${f1(dist)} m vom Mittelpunkt der Hülle, Radius ${f1(hull[3])}`);
          for (let c = 0; c < cams.length; c++) {
            if (visible[c]) continue;
            const P = planes[c];
            let inside = true;
            for (let q = 0; inside && q < 6; q++) inside = P[q][0] * _v.x + P[q][1] * _v.y + P[q][2] * _v.z + P[q][3] >= 0;
            if (!inside) continue;
            visible[c] = 1;
            acc.cams[cams[c][0]].visible++;
            if (row > lasts[c]) miss(acc.seen, () => `${cams[c][0]}: Instanz ${i} der Reihe ${row} ist zu sehen, gezeichnet wird nur bis Reihe ${lasts[c]}`);
            if (row < firsts[c]) miss(acc.seen, () => `${cams[c][0]}: Instanz ${i} der Reihe ${row} ist zu sehen, gezeichnet wird erst ab Reihe ${firsts[c]}`);
          }
        }
      }
    }
  }
}
const _o = new THREE.Vector3();
/** Maßstab der Instanz i in den Lagen A (16 Zahlen je Instanz): das größte ihrer drei Maße. */
const scaleAt = (A, i) => {
  const o = i * 16;
  return Math.sqrt(Math.max(A[o] * A[o] + A[o + 1] * A[o + 1] + A[o + 2] * A[o + 2], A[o + 4] * A[o + 4] + A[o + 5] * A[o + 5] + A[o + 6] * A[o + 6], A[o + 8] * A[o + 8] + A[o + 9] * A[o + 9] + A[o + 10] * A[o + 10]));
};
/** Um so viel wechselt die Instanz später: ein Baum um seinen Maßstab, Kleines (Busch, Farn, Stein) gar nicht (xxl/pflanzen.js wechsel). */
const wechselAt = (mesh, A, i) => (mesh.geometry.userData.klein ? 1 : scaleAt(A, i));
// So viele Meter darf der Fußpunkt einer Instanz in gröberer Form vor ihrer Schwelle stehen: so genau ist der Abstand
// einer Reihe gerechnet (Viereck aus den gebogenen Ecken ihres Streifens plus Überstand der Bögen, rowcull.js dist2;
// oben gegen die wahre gebogene Welt gemessen: höchstens 1 m zu weit für Augen irgendwo). Gemessen bleibt Luft: Der
// Streifen schließt die ganze Pflanze ein, nicht nur ihren Fußpunkt.
const TOL = 1;
// Höchster Anteil der Pflanzen am Rand der Autobahn, der auf echten Fahrten noch die Nahform zeigt (gemessen, mit Luft)
const NAH = { Sicht: 0.3, Drohne: 0.3 };
/** tol: so viele Meter darf eine Instanz in gröberer Form vor ihrer Schwelle stehen (siehe checkSet). */
const coarseText = (a) => `die knappste steht ${f1(Math.abs(a.coarse))} m ${a.coarse < 0 ? 'davor' : 'dahinter'}, erlaubt wäre ${a.tol} m davor: so genau ist der Abstand der Reihen gerechnet`;
const newSetAcc = (tol = 0) => ({ rows: tally(), boxes: tally(), balls: tally(), seen: tally(), hooks: tally(), forms: tally(), sizes: tally(), sun: tally(), sunPasses: 0, verts: 0, cams: {}, tol, coarse: Infinity, sized: 0, grown: 0, big: 1, gone: null, cleared: 0, steif: 0 });
const sizeText = (a) => `${a.sized} Reihen mit Pflanzen, davon ${pct(a.grown, a.sized)} mit einer über Normgröße, die größte im Maßstab ${a.big.toFixed(2)}: jede führt genau den Maßstab ihres größten Baums${a.gone ? ` (${a.cleared}-mal ist das eine, die später wieder weggeräumt wurde)` : ''} (${told(a.sizes)})`;
/**
 * Kameras einer Stelle: die des Spiels am Wagen bei x und ein paar beliebige. Für die Formen der Ferne wie im Spiel:
 * Das Auge der Schattenkarten ist die Kamera des Bilds (world/sky.js setzt userData.rowEye). Die beliebigen bekommen
 * irgendeine Art von Durchgang, manche ein fremdes Auge, und ihr Blickwinkel reicht von 20° (Schwellen mal 3,1) bis 100°.
 */
function camsAt(rnd, x, extra = 3) {
  const list = Object.entries(CAMS).map(([name, make]) => [name, make(x)]);
  const sicht = list[0][1];
  list.find(([name]) => name === 'Schattenkarte')[1].userData.rowEye = sicht;
  for (let i = 0; i < extra; i++) {
    const yaw = rnd() * Math.PI * 2;
    const pitch = (rnd() - 0.5) * 0.9;
    const pos = [x + (rnd() - 0.5) * 60, 0.5 + rnd() * rnd() * 70, (rnd() - 0.5) * 80];
    const look = [pos[0] + Math.sin(yaw) * Math.cos(pitch) * 50, pos[1] + Math.sin(pitch) * 50, pos[2] - Math.cos(yaw) * Math.cos(pitch) * 50];
    const cam = persp(20 + rnd() * 80, 0.5 + rnd() * 3, 0.3, 300 + rnd() * 2900, pos, look);
    const kind = Math.floor(rnd() * 7);
    if (kind < 5) cam.userData.rowLod = ['schatten', 'spiegel', 'seite', 'weit', 'bild'][kind];
    if (rnd() < 0.3) cam.userData.rowEye = rnd() < 0.5 ? sicht : list[1 + Math.floor(rnd() * (list.length - 1))][1];
    list.push(['beliebige Kamera', cam]);
  }
  // die Sonne steht mit dem Kurs der Straße überall
  const a = rnd() * Math.PI * 2;
  const h = 0.35 + rnd() * 0.5;
  const far = tagged(farBox([x * 0.5, 0, -310], [Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h)]), 'weit');
  const sun = tagged(shadowBox([x + (rnd() - 0.5) * 20, 0, -48 + (rnd() - 0.5) * 60], [Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h)]), 'schatten');
  far.userData.rowEye = sun.userData.rowEye = sicht;
  list.push(['weite Schattenkarte', far]);
  list.push(['Schattenkarte, Sonne beliebig', sun]);
  return list;
}
/**
 * Je Kamera: Anteil der gezeichneten Instanzen, der sichtbaren, und was sie vor Paket B1 zeichnete (vorB1); von den
 * Pflanzen (Netze mit Formen) der Anteil je Form; Zeichenaufrufe je Durchgang für alle Netze zusammen.
 */
const camText = (acc) =>
  Object.entries(acc.cams)
    .map(([name, s]) => `${name}: ${pct(s.drawn, s.total)} gezeichnet (vor B1 ${pct(s.before, s.total)}, zu sehen ${pct(s.visible, s.total)}), Pflanzen nah ${pct(s.forms[0], s.plants)}, mittel ${pct(s.forms[1], s.plants)}, fern ${pct(s.forms[2], s.plants)}; ${(s.calls / s.passes).toFixed(1)} Aufrufe`)
    .join('\n      ');

console.log('PropSet.fill (Bewuchs der XXL-Welt): Reihen entlang der Straße');
{
  const rnd = rng(21);
  // ein Rahmen wie world/xxl/frames.js: Scherung x' = x + a − b · z, darin die Spur (position.z = s)
  const frame = new THREE.Group();
  frame.matrixAutoUpdate = false;
  const track = new THREE.Group();
  frame.add(track);
  const ps = new PropSet(track);
  const place = (a, b, s) => {
    frame.matrix.set(1, 0, -b, a, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    track.position.z = s;
    frame.updateMatrixWorld(true);
  };
  /** Pläne wie planProps: Wald, Baumreihen, Dörfer (Häuser, Scheunen, Kirche, Zäune), Kleinigkeiten; über gut 3 km. */
  const HOF = ['hallenhaus', 'siedlungshaus', 'fachwerkscheune', 'zwiebelturm', 'hecke', 'staketen'];
  const plan = (s0) => {
    const lists = [[], [], []];
    const n = 1500 + Math.floor(rnd() * 2500);
    for (let i = 0; i < n; i++) {
      const L = lists[Math.floor(rnd() * 3)];
      const s = s0 - 300 + rnd() * 3500;
      const x = (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * (rnd() < 0.8 ? 90 : 440));
      const k = 0.6 + rnd() * 1.3;
      const what = rnd();
      if (what < 0.7) addProp(L, [PROP.conifer, PROP.decid, PROP.bush, PROP.fern, PROP.kiefer, PROP.fels][Math.floor(rnd() * 6)], x, s, k, k * (0.9 + rnd() * 0.3), k, rnd() * 6.3, 0xffffff - Math.floor(rnd() * 0x202020));
      else if (what < 0.92) {
        const name = HOF[Math.floor(rnd() * HOF.length)];
        addProp(L, PROP[name], x, s, name === 'hecke' ? 0.8 + rnd() * 0.5 : 1, 1, 1, rnd() * 6.3, 0xe8dcc8);
      } else addProp(L, [PROP.deer, PROP.hide, PROP.bench][Math.floor(rnd() * 3)], x, s, 1, 1, 1, rnd() * 6.3, 0xffffff);
    }
    return lists;
  };
  const STRIDE = 9;
  const _q = new THREE.Quaternion();
  const _y = new THREE.Vector3(0, 1, 0);
  const _sc = new THREE.Vector3();
  const _col = new THREE.Color();
  const acc = newSetAcc(TOL);
  const own = newSetAcc(TOL);
  const lost = tally();
  const order = tally();
  let fills = 0;
  let instances = 0;
  for (const [name, make] of Object.entries(BAHNEN)) {
    for (let t = 0; t < (name === 'gerade' ? 1 : 3); t++) {
      const s0 = Math.floor(rnd() * 400000);
      const sRef = Math.round(s0 + rnd() * 1500);
      const lists = plan(s0);
      ps.fill(lists, sRef);
      fills++;
      // nichts verloren, nichts doppelt: je Art dieselben Instanzen (Matrix und Farbe), in jeder Reihe in der
      // Reihenfolge der Pläne
      const want = TYPES.map(() => []);
      for (const L of lists) {
        for (let i = 0; i < L.length; i += STRIDE) {
          _m.compose(_v.set(L[i + 1], L[i + 2], -(L[i + 3] - sRef)), _q.setFromAxisAngle(_y, L[i + 7]), _sc.set(L[i + 4], L[i + 5], L[i + 6]));
          const M = new Float32Array(16);
          _m.toArray(M);
          const C = new Float32Array(3);
          _col.setHex(L[i + 8]).toArray(C);
          want[L[i]].push({ row: Math.floor(L[i + 3] / ROW), key: keyOf(M, C, 0) });
        }
      }
      for (let ty = 0; ty < TYPES.length; ty++) {
        const m = ps.meshes[ty];
        const total = m ? m.userData.rowTotal : 0;
        instances += total;
        if (total !== want[ty].length) {
          miss(lost, () => `${TYPES[ty]}: ${total} statt ${want[ty].length} Instanzen`);
          continue;
        }
        if (!m) continue;
        const row0 = Math.min(...lists.flatMap((L) => L.filter((_, i) => i % STRIDE === 3)).map((s) => Math.floor(s / ROW)));
        // stabil nach Reihen sortiert: so stehen sie im Netz
        const sorted = want[ty].map((w, i) => ({ ...w, i })).sort((p, q) => p.row - q.row || p.i - q.i);
        for (let i = 0; i < total; i++) {
          if (keyOf(m.instanceMatrix.array, m.instanceColor.array, i) !== sorted[i].key) {
            miss(order, () => `${TYPES[ty]} Instanz ${i}: nicht die erwartete (Reihe ${sorted[i].row - row0})`);
            break;
          }
          const row = sorted[i].row - row0;
          if (!(i >= m.userData.rowStart[row] && i < m.userData.rowStart[row + 1])) miss(order, () => `${TYPES[ty]} Instanz ${i}: steht nicht in ihrer Reihe ${row}`);
        }
      }
      // Lagen: der Wagen am Anfang des Bewuchses wie im Spiel (er reicht von 300 m hinter ihm bis gut 3 km voraus) im
      // Rahmen der eigenen Straße, also ohne Scherung; dann im gescherten Rahmen einer anderen Straße am Knotenpunkt;
      // dann mittendrin und mit einer Scherung jenseits des Spiels
      const lagen = [
        [own, 0, 0, s0 + rnd() * 100],
        [acc, (rnd() - 0.5) * 400, (rnd() - 0.5) * 0.7, s0 + rnd() * 100],
        [acc, (rnd() - 0.5) * 60, (rnd() - 0.5) * 2, s0 + rnd() * 2600],
      ];
      for (const [to, a, b, s] of lagen) {
        make(rnd);
        place(a, b, s);
        checkSet(ps.meshes, ps.cull, camsAt(rnd, (rnd() - 0.5) * 12), to, 5, fills);
      }
    }
  }
  for (const key of ['rows', 'boxes', 'balls', 'seen', 'hooks', 'forms', 'sizes', 'sun']) {
    acc[key].n += own[key].n;
    acc[key].first.push(...own[key].first);
  }
  acc.sunPasses += own.sunPasses;
  acc.verts += own.verts;
  acc.steif += own.steif;
  acc.coarse = Math.min(acc.coarse, own.coarse);
  acc.sized += own.sized;
  acc.grown += own.grown;
  acc.big = Math.max(acc.big, own.big);
  check(lost.n === 0 && order.n === 0, `${fills} Füllungen, ${instances} Instanzen in ${TYPES.length} Arten: jede genau einmal, in ihrer Reihe, in der Reihenfolge der Pläne (${told(lost.n ? lost : order)})`);
  check(acc.rows.n === 0, `Anfänge der Reihen aufsteigend, am Ende alle Instanzen (${told(acc.rows)})`);
  check(acc.boxes.n === 0, `jeder Eckpunkt liegt im Quader seiner Reihe (${told(acc.boxes)})`);
  check(acc.balls.n === 0 && acc.steif > 10000, `${acc.verts} gebogene Eckpunkte, auch in gescherten Rahmen, davon ${acc.steif} von Häusern, die sich nicht biegen: jeder in der Hüllkugel seines Quaders (${told(acc.balls)})`);
  check(acc.seen.n === 0, `keine Kamera sieht etwas, das nicht gezeichnet würde (${told(acc.seen)})`);
  check(acc.hooks.n === 0, `die Haken zeichnen genau die Stücke der Regel (sichtbare Reihen, Form nach Abstand, kleine Stücke beim feineren Nachbarn), das Netz selbst nichts; danach gilt es wieder ganz (${told(acc.hooks)})`);
  check(acc.forms.n === 0 && acc.coarse < 50, `nachgezählt: jede Instanz der sichtbaren Reihen genau einmal (nur der Farn fehlt in der Ferne), keine in gröberer Form näher am Auge als ihre Schwelle, die großen mal ihrem Maßstab (${coarseText(acc)}) (${told(acc.forms)})`);
  check(acc.sizes.n === 0 && acc.grown > 0 && acc.big > 1.5, sizeText(acc));
  check(acc.sun.n === 0 && acc.sunPasses > 100, `Schattenkarte der Sonne (${acc.sunPasses} Durchgänge von Netzen, auch beliebige Kameras dieser Art): genau die Instanzen in der Nahform, die sie vor Paket B1 zeichnete, in einem Stück ab der ersten Reihe (${told(acc.sun)})`);
  console.log(`    gezeichnet im Rahmen der eigenen Straße:\n      ${camText(own)}`);
  // ein geleerter Rahmen
  ps.fill([], 0);
  newFrame();
  const empty = passOf(ps.meshes.find((m) => m), CAMS.Sicht(0));
  check(ps.meshes.every((m) => !m || (m.userData.rowTotal === 0 && m.count === 0)) && ps.cull.n === 0 && empty.self.count === 0 && empty.parts.length === 0, 'fill([]): leer, kein Netz zeichnet etwas');
}

console.log('Scenery.pack (Rand der Autobahn) auf echten Fahrten, mit den Kameras des Spiels');
{
  const rnd = rng(31);
  // die Szenerie hängt im Rahmen der Autobahn (world/xxl/world.js): auf ihr ohne Scherung, auf der Rampe geschert
  const frame = new THREE.Group();
  frame.matrixAutoUpdate = false;
  const sc = new Scenery(frame);
  // alle Waldbestände und Gegenden reihum, je 200 m einer (die Arten bekommen ihr Netz erst, wenn die erste wächst)
  const [WALDE, GEGEND] = [Object.values(BESTAENDE), Object.values(GEGENDEN)];
  sc.bestand = (s, side) => {
    const n = Math.max(0, Math.floor(s / 200)) * 2 + (side > 0 ? 1 : 0);
    return { wald: WALDE[n % WALDE.length], gegend: GEGEND[n % GEGEND.length] };
  };
  const meshes = () => Object.values(sc.inst).map((d) => d.mesh);
  const acc = newSetAcc(TOL);
  const sheared = newSetAcc(TOL);
  // Die Szenerie räumt nach dem Bauen wieder frei (clearPlants: unter Brücken, an Orten). Hülle und Größe einer Reihe
  // bleiben dabei, wie sie gebaut wurden. Hier mitgeschrieben: je Reihe der Strecke (s / ROW) der Maßstab der größten
  // Pflanze, die so verschwand; wird ihr Abschnitt neu gebaut, gilt das nicht mehr
  const PER = Math.round(SEG / ROW);
  const gone = new Map();
  const plants = () => Object.entries(sc.inst).filter(([, d]) => d.mesh.geometry.userData.formen && !d.mesh.geometry.userData.klein).map(([name]) => name);
  const clearPlants = sc.clearPlants.bind(sc);
  sc.clearPlants = (...args) => {
    const da = plants();
    const before = da.map((name) => sc.inst[name].mat.slice());
    clearPlants(...args);
    da.forEach((name, t) => {
      const { mat: now, sub, cap } = sc.inst[name];
      const was = before[t];
      for (let i = 0; i < now.length / 16; i++) {
        const o = i * 16;
        if ((was[o] === 0 && was[o + 1] === 0 && was[o + 2] === 0) || !(now[o] === 0 && now[o + 1] === 0 && now[o + 2] === 0)) continue;
        // (Platz i gehört zum Abschnitt seines Fachs, sub ist seine Reihe darin: oben mit ordered() nachgemessen)
        const row = sc.slots[(i / cap) | 0].k * PER + sub[i];
        gone.set(row, Math.max(gone.get(row) || 0, scaleAt(was, i)));
      }
    });
  };
  const buildSlot = sc.buildSlot.bind(sc);
  sc.buildSlot = (slotIdx, k) => {
    for (let q = 0; q < PER; q++) gone.delete(k * PER + q);
    buildSlot(slotIdx, k);
  };
  /** Reihe row der Buchführung als Reihe der Strecke: die Abschnitte in der Reihenfolge der Strecke, je PER Reihen. */
  acc.gone = sheared.gone = (row) => {
    const ks = sc.slots.map((sl) => sl.k).filter((k) => k >= 0).sort((p, q) => p - q);
    return gone.get(ks[(row / PER) | 0] * PER + (row % PER)) || 0;
  };
  const lost = tally();
  let spots = 0;
  let instances = 0;
  let stale = 0;
  /** Was in den Netzen liegt, sind genau die besetzten Plätze der gebauten Abschnitte. */
  const sameSet = (s) => {
    for (const [name, def] of Object.entries(sc.inst)) {
      const want = [];
      for (let slot = 0; slot < sc.slots.length; slot++) {
        for (let i = slot * def.cap; i < (slot + 1) * def.cap; i++) {
          const o = i * 16;
          if (def.mat[o] === 0 && def.mat[o + 1] === 0 && def.mat[o + 2] === 0) continue;
          if (sc.slots[slot].k < 0) stale++;
          else want.push(keyOf(def.mat, def.col, i));
        }
      }
      const have = [];
      for (let i = 0; i < def.mesh.userData.rowTotal; i++) have.push(keyOf(def.mesh.instanceMatrix.array, def.mesh.instanceColor.array, i));
      instances += have.length;
      want.sort();
      have.sort();
      if (want.length !== have.length || want.some((k, i) => k !== have[i])) miss(lost, () => `${name} bei s=${f1(s)}: ${have.length} Instanzen im Netz, ${want.length} Plätze besetzt`);
    }
  };
  /** Reihen laufen mit der Strecke (Abschnitte nach k, je SEG / ROW Reihen): Jede Instanz steht mit ihrem Fußpunkt in den ROW Metern ihrer Reihe. */
  const along = tally();
  const ordered = () => {
    const per = Math.round(SEG / ROW);
    const ks = sc.slots.map((sl) => sl.k).filter((k) => k >= 0).sort((p, q) => p - q);
    if (sc.cull.n !== ks.length * per) miss(along, () => `${sc.cull.n} Reihen bei ${ks.length} Abschnitten`);
    for (const def of Object.values(sc.inst)) {
      const st = def.mesh.userData.rowStart;
      for (let row = 0; row < sc.cull.n && row + 1 < st.length; row++) {
        const lo = ks[(row / per) | 0] * SEG + (row % per) * ROW;
        for (let i = st[row]; i < st[row + 1]; i++) {
          // (im Netz relativ zum Bezugspunkt der Szenerie, scenery.js REANCHOR)
          const sAt = sc.ref - def.mesh.instanceMatrix.array[i * 16 + 14];
          if (sAt < lo - 0.01 || sAt > lo + ROW + 0.01) miss(along, () => `Instanz bei s=${f1(sAt)} in der Reihe ab ${lo}`);
        }
      }
    }
  };
  let n = 0;
  for (const [, target, seed, metres] of FAHRTEN) {
    const trip = new Trip({ rng: rng(seed) });
    trip.setTarget(G.findPlace(target));
    sc.reset();
    gone.clear();
    drive(trip, metres, 240, (s, x) => {
      n++;
      spots++;
      // auf der Autobahn ohne Scherung; jede dritte Stelle wie von der Rampe aus gesehen
      const shear = n % 3 === 0;
      const [a, b] = shear ? [(rnd() - 0.5) * 300, (rnd() - 0.5) * 0.7] : [0, 0];
      frame.matrix.set(1, 0, -b, a, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
      sc.update(s, 1 / 30);
      frame.updateMatrixWorld(true);
      sameSet(s);
      ordered();
      checkSet(meshes(), sc.cull, camsAt(rnd, x, 2), shear ? sheared : acc, 4, n);
    });
  }
  check(lost.n === 0, `${spots} Stellen, im Mittel ${Math.round(instances / spots)} Instanzen: in den Netzen liegen genau die besetzten Plätze (${told(lost)})`);
  check(along.n === 0, `die Reihen laufen mit der Strecke, hinten zuerst, jede Instanz in den ${ROW} m ihrer Reihe (${told(along)})`);
  for (const [label, a] of [['auf der Autobahn', acc], ['im gescherten Rahmen', sheared]]) {
    check(a.rows.n === 0 && a.boxes.n === 0, `${label}: Anfänge der Reihen stimmen, jeder Eckpunkt liegt im Quader seiner Reihe (${told(a.rows.n ? a.rows : a.boxes)})`);
    check(a.balls.n === 0, `${label}: ${a.verts} gebogene Eckpunkte, jeder in der Hüllkugel seines Quaders (${told(a.balls)})`);
    check(a.seen.n === 0, `${label}: keine Kamera sieht etwas, das nicht gezeichnet würde (${told(a.seen)})`);
    check(a.hooks.n === 0, `${label}: die Haken zeichnen genau die Stücke der Regel, das Netz selbst nichts (${told(a.hooks)})`);
    check(a.forms.n === 0 && a.coarse < 50, `${label}: jede Instanz der sichtbaren Reihen genau einmal, keine in gröberer Form näher am Auge als ihre Schwelle, die großen mal ihrem Maßstab (${coarseText(a)}) (${told(a.forms)})`);
    check(a.sizes.n === 0 && a.grown > 0 && a.big > 1.5 && a.cleared > 0, `${label}: ${sizeText(a)}`);
    check(a.sun.n === 0 && a.sunPasses > 100, `${label}: die Schattenkarte der Sonne (${a.sunPasses} Durchgänge von Netzen) zeichnet genau, was sie vor Paket B1 zeichnete (${told(a.sun)})`);
    console.log(`    gezeichnet:\n      ${camText(a)}`);
  }
  // Was die Reihen sparen sollen. Wie vor Paket B1 (vorB1): Die Sicht zeichnet fast alles, Rückspiegel,
  // Seitenfenster und Schattenkarte nur einen Bruchteil
  const before = (name) => acc.cams[name].before / acc.cams[name].total;
  const share = (name) => acc.cams[name].drawn / acc.cams[name].total;
  const nearOf = (name) => acc.cams[name].forms[0] / acc.cams[name].plants;
  check(before('Sicht') > 0.9, `wie vor Paket B1: Sicht nach vorn fast alles (${pct(acc.cams.Sicht.before, acc.cams.Sicht.total)})`);
  check(before('Rückspiegel') < 0.2 && before('Seitenfenster') < 0.45 && before('Schattenkarte') < 0.35, `… Rückspiegel, Seitenfenster und Schattenkarte nur einen Bruchteil: ${['Rückspiegel', 'Seitenfenster', 'Schattenkarte'].map((k) => pct(acc.cams[k].before, acc.cams[k].total)).join(', ')} der Instanzen (höchstens 20, 45 und 35 %)`);
  // Seit B1 fehlen auch in der Sicht die Reihen hinter dem Wagen, und kein Durchgang zeichnet mehr als vorher
  check(share('Sicht') > 0.8 && share('Sicht') < before('Sicht') - 0.05 && Object.values(acc.cams).every((s) => s.drawn <= s.before), `jetzt: Sicht nach vorn ohne die Reihen hinter dem Wagen (${pct(acc.cams.Sicht.drawn, acc.cams.Sicht.total)}), kein Durchgang zeichnet mehr Instanzen als vorher`);
  // … und von den Pflanzen zeigt nur ein Teil die Nahform (vorher alle): das Hauptbild bis 120 m, die übrigen weniger
  check(nearOf('Sicht') < NAH.Sicht && nearOf('Drohne') < NAH.Drohne && nearOf('weite Schattenkarte') === 0, `Pflanzen in der Nahform: Sicht ${pct(acc.cams.Sicht.forms[0], acc.cams.Sicht.plants)}, Drohne ${pct(acc.cams.Drohne.forms[0], acc.cams.Drohne.plants)} (höchstens ${Object.values(NAH).map((v) => v * 100).join(', ')} %), weite Schattenkarte keine`);
  // … die Schattenkarte der Sonne ausgenommen: so viele Instanzen wie vor Paket B1, alle in der Nahform
  const sun = acc.cams.Schattenkarte;
  check(sun.drawn === sun.before && sun.drawn > 0 && sun.forms[1] === 0 && sun.forms[2] === 0, `Schattenkarte der Sonne: ${sun.drawn} Instanzen gezeichnet, vor Paket B1 ${sun.before}; Pflanzen in gröberer Form ${sun.forms[1] + sun.forms[2]}`);
  // neue Fahrt: Was von der alten in ungebauten Abschnitten liegen blieb, wird nicht gezeichnet
  sc.reset();
  frame.matrix.identity();
  sc.update(0, 0);
  stale = 0;
  const t = tally();
  for (const def of Object.values(sc.inst)) {
    const st = def.mesh.userData.rowStart;
    for (let i = 0; i < def.mesh.userData.rowTotal; i++) {
      const sAt = sc.ref - def.mesh.instanceMatrix.array[i * 16 + 14];
      if (sAt > 18 * SEG + 60) miss(t, () => `Instanz bei s=${f1(sAt)}`);
    }
    if (st[st.length - 1] !== def.mesh.userData.rowTotal) miss(t, () => 'rowStart endet nicht bei allen Instanzen');
  }
  sameSet(0);
  check(t.n === 0 && lost.n === 0 && stale > 0, `neue Fahrt ab 0 km: nur die neu gebauten Abschnitte in den Netzen, ${stale} alte Plätze bleiben draußen (${told(t)})`);
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
