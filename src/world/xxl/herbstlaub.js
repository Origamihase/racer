// Rotbuche und Hänge-Birke im Herbst, nach den Vorlagen aus #474.
// Die vier Stufen reichen von ganz nah (0) bis fern (3). Nur die erste trägt Blattspitzen.
import * as THREE from 'three';
import { formWert, RINDE } from '../../curve.js';
import { mulberry32 } from '../../util.js';
const FOOT = 0.3, TAU = Math.PI * 2, GOLD = 2.39996, LAUB = 0.94;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = new THREE.Color();
const lin = (h) => C.setHex(h).toArray();
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
const kurve = (pts) => new THREE.CatmullRomCurve3(pts);

function sammler() {
  const pos = [], nrm = [], col = [], idx = [], f = [];
  return {
    ecke(p, n, c, w) { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); col.push(...c); f.push(formWert(null, w)); return pos.length / 3 - 1; },
    tri(a, b, c) { idx.push(a, b, c); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('cwForm', new THREE.Float32BufferAttribute(f, 1)); g.setIndex(idx); return g;
    },
  };
}
/** Ast als kantiger Schlauch durch pts mit Radien r je Punkt (0: Spitze), seg Kanten, geteilte Ecken. */
function ast(S, pts, r, seg, farbe, w = RINDE) {
  let vor = null;
  for (let i = 0; i < pts.length; i++) {
    const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const a = (Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize(), b = d.clone().cross(a);
    const c = farbe(pts[i].y, i / (pts.length - 1));
    const ring = [];
    for (let j = 0; j < (r[i] > 0 ? seg : 1); j++) {
      const t = (j / seg) * TAU;
      const q = r[i] > 0 ? a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)) : d.clone();
      ring.push(S.ecke(pts[i].clone().addScaledVector(q, r[i]), q, c, w));
    }
    if (vor) for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      if (ring.length === 1) S.tri(vor[j], vor[k], ring[0]);
      else { S.tri(vor[j], vor[k], ring[j]); S.tri(ring[j], vor[k], ring[k]); }
    }
    vor = ring;
  }
}
/** Reis: ein schmales Dreieck von p nach q, am Fuß b breit, die Vorderseite nach aus. */
function reis(S, p, q, b, aus, c, dreh) {
  const d = q.clone().sub(p).normalize();
  let quer = aus.clone().cross(d);
  if (quer.lengthSq() < 1e-3) quer = V(d.z, 0, -d.x);
  quer.normalize().applyAxisAngle(d, dreh);
  const n = d.clone().cross(quer);
  const s = n.dot(aus) < 0 ? -1 : 1;
  const weichN = 0.9;
  const N = n.multiplyScalar(s * (1 - weichN)).addScaledVector(aus, weichN).normalize();
  const u = S.ecke(p.clone().addScaledVector(quer, (-b / 2) * s), N, c, LAUB);
  const v = S.ecke(p.clone().addScaledVector(quer, (b / 2) * s), N, c, LAUB);
  const spitze = S.ecke(q, N, c, LAUB);
  S.tri(u, v, spitze);
}
const inK = (K, x, y, z, k = 1) => V(K.m.x + x * K.R.x * k, K.m.y + y * K.R.y * k, K.m.z + z * K.R.z * k);
const nachAussen = (K, p) => p.clone().sub(K.m).divide(K.R).normalize();

const ICO = new Map();
/** Eckenrichtungen und Flächen einer feinen Kugel (detail 0 … 5: 20 · (detail + 1)² Dreiecke), Ecken geteilt. */
function ico(detail) {
  if (ICO.has(detail)) return ICO.get(detail);
  const P = new THREE.IcosahedronGeometry(1, detail).attributes.position, ecken = [], idx = [], wo = new Map();
  for (let i = 0; i < P.count; i++) {
    const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 1e4)).join();
    if (!wo.has(k)) { wo.set(k, ecken.length); ecken.push(V(P.getX(i), P.getY(i), P.getZ(i)).applyAxisAngle(V(0.3, 1, 0.2).normalize(), 0.7)); }
    idx.push(wo.get(k));
  }
  const g = { ecken, idx }; ICO.set(detail, g); return g;
}
const GITTER = new Map();
/** Kugel aus Buckeln: Ecken von ico(detail) sind Kuppen, die Mitten ihrer Flächen Furchen. Je Kuppe ein Kranz von Furchen rundum. */
function buckel(detail) {
  if (GITTER.has(detail)) return GITTER.get(detail);
  const { ecken, idx } = ico(detail), furchen = [], kante = new Map(), tri = [];
  for (let i = 0; i < idx.length; i += 3) {
    furchen.push(ecken[idx[i]].clone().add(ecken[idx[i + 1]]).add(ecken[idx[i + 2]]).normalize());
    for (let j = 0; j < 3; j++) kante.set(`${idx[i + j]},${idx[i + ((j + 1) % 3)]}`, i / 3);
  }
  // je gerichtete Kante a→b: links Fläche f, rechts (b→a) Fläche g: Dreieck (Kuppe a, Furche g, Furche f)
  for (const [k, f] of kante) { const [a, b] = k.split(',').map(Number); tri.push([a, kante.get(`${b},${a}`), f]); }
  const g = { kuppen: ecken, furchen, tri }; GITTER.set(detail, g); return g;
}
/**
 * Laubkrone aus einem Stück: Buckel an Buckel, jeder in seiner Farbe, dazwischen dunkle Furchen. Verdeckte Flächen gibt es nicht. form(d): Punkt der Krone
 * in Richtung d. tief: so weit liegen die Furchen innen, haengt: so weit hängt jeder Buckel unten über (m). stufe 0: mit Schultern, 1: ohne,
 * 2: gröberes Gitter, 3: nur die Kugel.
 */
function laubkrone(S, K, { form, detail, tief, haengt = 0, seed, arten }, stufe) {
  const rnd = mulberry32(seed);
  const farbe = (art, y, w, hell) => { const [fo, fm, fr, fu] = art; let q = y > 0 ? mix(fm, fo, y * (0.4 + 0.6 * w)) : mix(fm, fu, Math.min(1, -y)); q = mix(q, fr, ((w * 5.3) % 1) * 0.5); return q.map((v) => v * hell); };
  const N = (p, eigen) => eigen.clone().multiplyScalar(0.55).addScaledVector(nachAussen(K, p), 0.45).normalize();
  if (stufe === 3) {
    const { ecken, idx } = ico(0);
    const e = ecken.map((d) => { const p = form(d, 0.95); return S.ecke(p, nachAussen(K, p), farbe(arten[Math.floor(rnd() * arten.length)], d.y, rnd(), d.y < -0.4 ? 0.62 : 0.88), LAUB); });
    for (let i = 0; i < idx.length; i += 3) S.tri(e[idx[i]], e[idx[i + 1]], e[idx[i + 2]]);
    return [];
  }
  const { kuppen, furchen, tri } = buckel(stufe === 2 ? 0 : detail);
  const wirr = (d, k) => (stufe === 2 ? d : d.clone().add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(k)).normalize());
  const B = kuppen.map((d) => ({ d: wirr(d, 0.42), k: 0.86 + 0.24 * rnd() ** 0.8, art: arten[Math.floor(rnd() * arten.length)], w: rnd() }));
  const runter = (p, d, m) => { p.y -= haengt * m * Math.sqrt(Math.max(0, 1 - d.y * d.y)); return p; };
  for (const b of B) { b.p = form(b.d, stufe ? 0.94 + (b.k - 0.98) * 0.55 : b.k); b.i = S.ecke(b.p, N(b.p, b.d), farbe(b.art, b.d.y * 0.6 + 0.35, b.w, b.d.y < -0.45 ? 0.74 : 1.06), LAUB); }
  const Fu = furchen.map((d) => { const p = runter(form(d, 1 - (stufe ? 0.45 : 1) * tief * (0.7 + 0.6 * rnd())), d, stufe ? 0.1 : 0.25); return { d, p, i: S.ecke(p, N(p, d), farbe(arten[Math.floor(rnd() * arten.length)], d.y - 0.45, rnd(), d.y < -0.45 ? 0.5 : 0.66), LAUB) }; });
  const mitte = new Map(), ort = new Map(), haut = [];
  const schulter = (a, f) => {
    const k = a * 1000 + f;
    if (!mitte.has(k)) {
      const b = B[a], d = b.d.clone().lerp(Fu[f].d, 0.56 + 0.1 * rnd()).normalize();
      const unten = Math.max(0, b.p.y - Fu[f].p.y); // die untere Hälfte des Buckels hängt über die Furche
      const p = runter(form(d, b.k * (0.965 + 0.05 * rnd())), d, Math.min(1, unten * 1.3) * (0.7 + 0.6 * rnd()));
      const n = d.clone().addScaledVector(p.clone().sub(b.p).normalize(), 0.55).normalize();
      mitte.set(k, S.ecke(p, N(p, n), farbe(b.art, b.d.y * 0.6 + (p.y > b.p.y ? 0.35 : -0.25), rnd(), (b.d.y < -0.45 ? 0.7 : 0.96) * (0.92 + 0.14 * rnd())), LAUB)); ort.set(mitte.get(k), p);
    }
    return mitte.get(k);
  };
  for (const [a, f, g] of tri) {
    if (stufe > 0) { S.tri(B[a].i, Fu[f].i, Fu[g].i); continue; }
    const x = schulter(a, f), y = schulter(a, g);
    S.tri(B[a].i, x, y); S.tri(x, Fu[f].i, Fu[g].i); S.tri(x, Fu[g].i, y);
    haut.push([B[a], ort.get(x), ort.get(y)]);
  }
  return haut;
}
/** Zweigspitzen: kleine Blattdreiecke, die auf der Haut der Krone sitzen und schräg abstehen. Von vorn sieht man sie kaum, am Rand lösen sie ihn auf. */
function spitzen(S, K, haut, n, gr, seed, { hang = 0.2, schmal = 0.7 } = {}) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const [b, x, y] = haut[(i * 37) % haut.length], u = 0.25 + 0.7 * rnd(), v = rnd();
    const p = b.p.clone().lerp(x.clone().lerp(y, v), u), aus = nachAussen(K, p); p.addScaledVector(aus, -gr * 0.15);
    const d = b.d.clone().addScaledVector(p.clone().sub(b.p).normalize(), 0.7).add(V((rnd() - 0.5) * 0.5, -hang + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.5)).normalize();
    const l = gr * (0.7 + rnd() * 0.7), c = mix(b.art[1], rnd() < 0.5 ? b.art[0] : b.art[2], rnd());
    reis(S, p, p.clone().addScaledVector(d, l), l * schmal, aus, c, (rnd() - 0.5) * 3);
  }
}

// ================================================================= Rotbuche
const BU = { m: V(0, 6.7, 0), R: V(3.45, 3.8, 3.4) };
const BUCHE_G = (() => {
  const rnd = mulberry32(41);
  const stamm = [V(0, -FOOT, 0), V(-0.07, 1.4, 0.05), V(0.05, 2.9, -0.02), V(-0.04, 4.6, 0.08), V(0.14, 6.6, -0.04), V(0.02, 8.4, 0.06)];
  const k = kurve(stamm);
  const aeste = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const p = k.getPointAt((2.45 + 3.9 * t + FOOT) / (8.4 + FOOT));
    const a = i * GOLD + 0.3 + rnd() * 0.35;
    const el = -0.18 + 1.02 * t ** 1.25 + rnd() * 0.08;
    const ziel = inK(BU, Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el), 0.76);
    const m = p.clone().lerp(ziel, 0.48); m.y -= 0.05 + 0.3 * (1 - t); m.addScaledVector(V(-Math.sin(a), 0, Math.cos(a)), (rnd() - 0.5) * 0.7);
    // Vier Würfe der kahlen Zweige in der Vorlage überspringen, damit jeder Ast seinen Winkel behält.
    for (let j = 0; j < 4; j++) rnd();
    aeste.push({ p, m, e: ziel, r: 0.135 - 0.06 * t });
  }
  return { stamm, aeste };
})();
const G_BU = [lin(0x7f8184), lin(0x9d9e9b)];
const rindeBuche = (y) => mix(G_BU[0], G_BU[1], Math.min(1, Math.max(0, y / 4)));
const dickBuche = (p, t) => 0.35 * (1 - t) ** 0.75 * (1 + 0.5 * Math.max(0, 1 - (p.y + FOOT) / 0.9));

function buche(stufe) {
  const S = sammler();
  const { stamm, aeste } = BUCHE_G;
  const k = kurve(stamm);
  const reisA = lin(0x4d4643);
  const [seg, n] = [[7, 7], [5, 4], [4, 2], [3, 1]][stufe];
  const oben = 0.84;
  const sp = Array.from({ length: n + 1 }, (_, i) => k.getPointAt((i / n) * oben));
  ast(S, sp, sp.map((p, i) => dickBuche(p, (i / n) * oben)), seg, rindeBuche);
  const wer = aeste.slice(0, [6, 4, 0, 0][stufe]);
  for (const A of wer) {
    const wurzel = A.p;
    const q = kurve([wurzel, A.m, A.e]);
    const astteile = stufe === 0 ? [0, 0.33, 0.66, 1].map((s) => q.getPointAt(s)) : [wurzel, q.getPointAt(0.5), A.e];
    if (stufe === 0) ast(S, astteile, [A.r, A.r * 0.75, A.r * 0.45, 0], 3, (y, t) => mix(rindeBuche(y), reisA, t * 0.7));
    else ast(S, astteile, [A.r * 1.05, A.r * 0.65, 0], 3, (y, t) => mix(rindeBuche(y), reisA, t * 0.7));
  }
  return S;
}

const F_BU = { hell: lin(0xe3bd48), gold: lin(0xd3a231), bern: lin(0xbb7a28), kupfer: lin(0x9c5a28), oliv: lin(0x8f9038), dunkel: lin(0x5f3b1b) };
const ART_BU = [
  [F_BU.hell, F_BU.gold, F_BU.bern, F_BU.dunkel],
  [F_BU.gold, F_BU.bern, F_BU.kupfer, F_BU.dunkel],
  [mix(F_BU.hell, F_BU.oliv, 0.55), mix(F_BU.gold, F_BU.oliv, 0.6), F_BU.gold, mix(F_BU.dunkel, F_BU.oliv, 0.35)],
  [F_BU.bern, F_BU.kupfer, F_BU.bern, F_BU.dunkel],
  [F_BU.hell, F_BU.gold, F_BU.oliv, F_BU.dunkel],
];
// Kuppel: oben rund, am breitesten auf zwei Dritteln, unten eine Schleppe, die ungleich tief hängt
const KU = { m: V(0, 6.7, 0), R: V(3.3, 3.75, 3.25) };
const formBuche = (d, k) => {
  const a = Math.atan2(d.z, d.x), u = Math.max(0, -d.y);
  const y = d.y > 0 ? d.y * 3.75 : -(u ** 1.25) * (2.35 + 0.55 * Math.sin(a * 3 + 1) + 0.3 * Math.sin(a * 5));
  const q = Math.sqrt(1 - d.y * d.y), w = (d.y > 0 ? 3.2 - 0.25 * d.y : 3.2 + 1.0 * u * (1 - u)) * (1 + 0.07 * Math.sin(a * 2 + 0.6) + 0.05 * Math.sin(a * 3 - 1 + d.y * 2));
  return V(KU.m.x + 0.22 * d.y + (d.x / (q || 1)) * w * q * k, KU.m.y + y * k, KU.m.z + (d.z / (q || 1)) * w * q * k);
};
/** Töne einer Krone zusammenrücken (k: Anteil des gemeinsamen Mittels), damit Buckel an Buckel nicht wie ein Flickenteppich aussieht. */
const ruhig = (arten, k) => {
  const mitte = arten[0].map((_, i) => [0, 1, 2].map((j) => arten.reduce((q, a) => q + a[i][j], 0) / arten.length));
  return arten.map((a) => a.map((f, i) => mix(f, mitte[i], k)));
};
// Der Schatten behält die ganze Nahkrone. Darunter genügt der gerade Stamm der Fernform.
export function bucheHerbst(stufe, schatten = false) {
  const S = buche(schatten ? 3 : stufe);
  const B = laubkrone(S, KU, { form: formBuche, detail: 1, tief: 0.26, haengt: 0.6, seed: 5, arten: ruhig(ART_BU, 0.3) }, stufe);
  if (!stufe) spitzen(S, KU, B, 240, 0.34, 5, { hang: 0.35, schmal: 0.75 });
  return S.geo();
}

// ================================================================= Hänge-Birke
const BIRKE_G = (() => {
  const rnd = mulberry32(19);
  const stamm = [V(0, -FOOT, 0), V(0.13, 2.0, 0.05), V(-0.05, 4.3, 0.13), V(0.14, 6.4, 0.02), V(0.02, 8.0, 0.1)];
  const k = kurve(stamm);
  const aeste = [];
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const p = k.getPointAt((2.3 + 5.2 * t ** 0.95 + FOOT) / (8.0 + FOOT));
    const a = i * GOLD + rnd() * 0.5, d = V(Math.cos(a), 0, Math.sin(a));
    const w = (2.0 - 0.95 * t ** 1.7) * (0.85 + rnd() * 0.25), auf = (1.7 - 0.55 * t) * (0.88 + rnd() * 0.24);
    aeste.push({ p, m: p.clone().addScaledVector(d, w * 0.42).add(V(0, auf * 0.72, 0)), e: p.clone().addScaledVector(d, w).add(V(0, auf, 0)), r: 0.056 - 0.024 * t });
  }
  return { stamm, aeste };
})();
const WEISS = [lin(0x5b544e), lin(0xd9d4c8), lin(0xe9e5da), lin(0xa89b90)];
const rindeBirke = (y) => (y < 0.45 ? mix(WEISS[0], WEISS[1], Math.max(0, y / 0.45)) : y < 5.5 ? mix(WEISS[1], WEISS[2], (y - 0.45) / 5) : mix(WEISS[2], WEISS[3], Math.min(1, (y - 5.5) / 2.5)));
const dickBirke = (t) => 0.18 * (1 - t) ** 0.85 + 0.012;
function striche(S, k, n) {
  const rnd = mulberry32(29), dunkel = lin(0x3f3936);
  for (let i = 0; i < n; i++) {
    const t = 0.05 + 0.55 * (i / n) ** 1.1, p = k.getPointAt(t);
    const R = dickBirke(t) * 1.05, a = i * GOLD, w = (0.5 + rnd() * 0.45) * (1.2 - t), h = 0.022 + 0.05 * (1 - t) * rnd() ** 2;
    const q = (b, y) => { const v = V(Math.sin(b), 0, Math.cos(b)); return S.ecke(p.clone().addScaledVector(v, R).add(V(0, y, 0)), v, dunkel, false); };
    const l = q(a - w, 0), u = q(a, -h), re = q(a + w, 0), o = q(a, h);
    S.tri(l, u, o); S.tri(u, re, o);
  }
}
function holzBirke(S, stufe) {
  const { stamm, aeste } = BIRKE_G;
  const k = kurve(stamm);
  const [seg, n] = [[7, 7], [5, 4], [3, 2], [3, 1]][stufe], oben = 0.8;
  const sp = Array.from({ length: n + 1 }, (_, i) => k.getPointAt((i / n) * oben));
  ast(S, sp, sp.map((p, i) => (i === n ? 0 : dickBirke((i / n) * oben) * (1 + 0.5 * Math.max(0, 1 - (p.y + FOOT) / 0.7)))), seg, rindeBirke, false);
  if (stufe < 2) striche(S, k, stufe ? 7 : 16);
  const ziel = lin(0x6b5a54);
  for (const A of aeste.slice(0, [7, 4, 0, 0][stufe])) {
    const wurzel = A.p;
    const q = kurve([wurzel, A.m, A.e]);
    const f = (y, t) => mix(WEISS[1], ziel, 0.1 + t * 0.75);
    const astteile = stufe === 0 ? [0, 0.35, 0.7, 1].map((s) => q.getPointAt(s)) : [wurzel, A.m, A.e];
    if (stufe === 0) ast(S, astteile, [A.r, A.r * 0.72, A.r * 0.42, 0], 3, f);
    else ast(S, astteile, [A.r * 1.1, A.r * 0.7, 0], 3, f);
  }
}
const F_BI = { hell: lin(0xf4cc4a), gold: lin(0xe6ad2c), ocker: lin(0xc98a22), gruen: lin(0xb3ab3c), dunkel: lin(0x8a641e) };
const ART_BI = [
  [F_BI.hell, F_BI.gold, F_BI.ocker, F_BI.dunkel],
  [mix(F_BI.hell, F_BI.gruen, 0.4), mix(F_BI.gold, F_BI.gruen, 0.3), F_BI.gold, F_BI.dunkel],
  [F_BI.gold, mix(F_BI.gold, F_BI.ocker, 0.35), F_BI.ocker, F_BI.dunkel],
];
// Eiförmig, unten am breitesten; jeder Buckel hängt weit über, die unterste Reihe in langen Strähnen
const KI = { m: V(0.04, 5.7, 0.06), R: V(1.95, 3.6, 1.9) };
const formBirke = (d, k) => {
  const a = Math.atan2(d.z, d.x), u = Math.max(0, -d.y), q = Math.sqrt(1 - d.y * d.y);
  const y = d.y > 0 ? d.y * 3.5 : -(u ** 1.1) * (2.4 + 0.5 * Math.sin(a * 3 + 2) + 0.35 * Math.sin(a * 4));
  const w = (d.y > 0 ? 1.85 * (1 - 0.18 * d.y) : 1.85 + 0.55 * u * (1 - u)) * (1 + 0.07 * Math.sin(a * 2));
  return V(KI.m.x + (d.x / (q || 1)) * w * q * k, KI.m.y + y * k, KI.m.z + (d.z / (q || 1)) * w * q * k);
};
export function birkeHerbst(stufe) {
  const S = sammler();
  holzBirke(S, stufe);
  const B = laubkrone(S, KI, { form: formBirke, detail: 1, tief: 0.34, haengt: 0.95, seed: 23, arten: ART_BI }, stufe);
  if (!stufe) spitzen(S, KI, B, 240, 0.32, 8, { hang: 0.9, schmal: 0.6 });
  return S.geo();
}
