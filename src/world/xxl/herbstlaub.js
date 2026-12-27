// Rotbuche und Hänge-Birke im Herbst und im Winter, nach Fotos (Quellen in #474). Jede Funktion liefert zur Stufe 0 (ganz nah), 1 (nah),
// 2 (mittel), 3 (fern) eine Geometrie mit geteilten Ecken; so teuer wie der Sommerbaum. Einbau mit zweigStart in pflanzen.js.
import { PAL } from '../kit/palette.js';
import * as THREE from 'three';
import { formWert, RINDE } from '../../curve.js';
import { mulberry32 } from '../../util.js';
const FOOT = 0.3, TAU = Math.PI * 2, GOLD = 2.39996, LAUB = 0.94;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = new THREE.Color();
const lin = (h) => C.setHex(h).toArray();
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
const kurve = (pts) => new THREE.CatmullRomCurve3(pts);
const AUF = V(0, 1, 0);

// Nur beim Bau. Jeder Teil beginnt an seiner ersten Ecke und läuft bis zum nächsten Teil.
// So können dieselben Leitäste, Gabeln und Blattkissen in beiden Netzen einander folgen.
const plaene = new WeakMap();
// Für die feinen Zweige an einem Ast mit einem zusätzlichen Knick (Buche und Birke).
const anteile = new WeakMap();

/**
 * Startlage der feinsten Form am Übergang von nah zu ganz nah. Die feinen Dreiecke
 * bilden dort die Nahform nach. Überzählige Zweige haben anfangs keine Fläche.
 * Das vierte Feld ist die Windstärke am Ziel plus eins, damit eine zusammengelegte
 * Spitze auch bei einer Böe auf ihrem Fuß bleibt. Null kennzeichnet alle anderen Formen.
 */
export function zweigStart(g, nah, fein) {
  const { position: p, cwWind: wind } = g.attributes;
  const start = new THREE.BufferAttribute(new Float32Array(p.count * 4), 4);
  // formen legt nah zuerst ab. Die erste Ecke des feinen Stamms ist Index 0 in fein.
  const basis = g.index.getX(g.userData.fein.start);
  const ziel = (i, j) => start.setXYZW(basis + i, p.getX(j), p.getY(j), p.getZ(j), 1 + wind.getX(j));
  const frei = new Set(plaene.get(fein));
  const knicke = new Map();
  for (const a of plaene.get(nah)) {
    // Bleiben weniger Reiser, wähle den mit dem ähnlichsten Ansatz und Ende am selben Ast.
    let b, min = Infinity;
    for (const t of frei) {
      if (t.art !== a.art || t.ast !== a.ast || t.seite) continue;
      // Der Fuß soll seinen Abschnitt nicht verlassen. An der Weide kann
      // die Spitze unten fast auf gleicher Höhe wie die des Nachbarzweigs liegen.
      const d = 16 * t.p.distanceToSquared(a.p) + t.q.distanceToSquared(a.q);
      if (d < min) { b = t; min = d; }
      if (!min) break;
    }
    if (!b) throw new Error('Zweig fehlt in der Feinansicht: ' + a.art + ' ' + a.ast);
    frei.delete(b);
    b.ziel = a;
    if (a.seg) {
      // Buche und Birke haben grob einen Knick, fein zwei. Die neuen
      // Zweige sitzen in jeder Zwischenlage auf demselben Stück des Astes.
      const ring = i => i === b.ringe ? a.ringe : Math.round(i * (a.ringe - 1) / Math.max(1, b.ringe - 1));
      if (a.art === 'Leitast' && a.ringe !== b.ringe)
        knicke.set(b.ast, b.achse.map((_, i) => a.achse[ring(i)]));
      // Bei mehr Punkten längs oder ringsum zwei benachbarte auf denselben legen.
      for (let i = 0; i < b.ringe; i++) {
        const h = ring(i);
        for (let j = 0; j < b.seg; j++)
          ziel(b.i + i * b.seg + j, a.i + h * a.seg + Math.round(j * a.seg / b.seg) % a.seg);
      }
      if (a.n > a.seg * a.ringe) ziel(b.i + b.n - 1, a.i + a.n - 1);
    } else if (b.seg) {
      // Kegel auf ein beidseitiges Reis abplatten. Bei der Lärche ist der erste
      // Abschnitt des Leitastes in der Nahform ebenfalls ein solches Reis.
      for (let j = 0; j < b.n; j++) ziel(b.i + j, a.i + (j < 3 ? Math.min(j, 1) : 2));
      // Die zweite Hälfte liegt zunächst als Linie unter dem zweiten Reis.
      // Sonst wächst sie vom Knick aus, während ihre Kinder schon am Ende sitzen.
      if (a.weiter) ziel(b.i + b.n - 1, a.weiter.i + 2);
    } else {
      for (let j = 0; j < a.n; j++) ziel(b.i + j, a.i + j);
      // Schulter eines Blattkissens zunächst auf seiner Kuppe.
      if (b.schultern) b.schultern.forEach((k, j) => ziel(b.i + a.n + j, a.i + k));
    }
  }
  for (const b of frei) {
    // Neue Reiser wachsen aus ihrem Fuß. Alle ihre Ecken schwingen dort gleich.
    let fuss = b.p;
    // Die Reiser eines Seitenasts folgen ihm. Wenn der ganze Ast erst wächst,
    // beginnen auch seine Reiser am Ansatz, sonst schweben sie vor ihm in der Luft.
    if (b.seite) {
      const { p: von, q, ziel: z } = b.seite;
      fuss = z ? z.p.clone().lerp(z.q, von.distanceTo(b.p) / von.distanceTo(q)) : von;
    }
    const achse = knicke.get(b.ast);
    if (achse && anteile.has(fuss)) fuss = aufAst(achse, anteile.get(fuss));
    const w = 1 + wind.getX(basis + (b.seite ?? b).i);
    for (let j = 0; j < b.n; j++) {
      if (b.blatt != null) start.copyAt(basis + b.i + j, start, basis + b.blatt);
      else start.setXYZW(basis + b.i + j, fuss.x, fuss.y, fuss.z, w);
    }
  }
  g.setAttribute('cwZweig', start);
  return g;
}

function sammler(stufe) {
  const pos = [], nrm = [], col = [], idx = [], f = [];
  const teile = [];
  return {
    ast: -1,
    teil(art, p, q = p, extras) {
      if (stufe > 1) return;
      const t = { art, ast: this.ast, i: f.length, p, q, seite: this.seite, blatt: this.blatt, ...extras };
      teile.push(t);
      return t;
    },
    ecke(p, n, c, w) { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); col.push(...c); f.push(formWert(null, w)); return pos.length / 3 - 1; },
    tri(a, b, c) { idx.push(a, b, c); },
    geo() {
      const g = new THREE.BufferGeometry();
      for (const [j, t] of teile.entries()) t.n = (teile[j + 1]?.i ?? f.length) - t.i;
      plaene.set(g, teile);
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('cwForm', new THREE.Float32BufferAttribute(f, 1)); g.setIndex(idx); return g;
    },
  };
}
/** Ast als kantiger Schlauch durch pts mit Radien r je Punkt (0: Spitze), seg Kanten, geteilte Ecken. */
function ast(S, pts, r, seg, farbe, w = RINDE) {
  const teil = S.teil(S.ast < 0 ? 'Stamm' : pts.length > 2 ? 'Leitast' : 'Reis', pts[0], pts.at(-1), { seg, achse: pts, ringe: pts.length - (r.at(-1) === 0 ? 1 : 0) });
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
  return teil;
}
/** Reis: ein schmales Dreieck von p nach q, am Fuß b breit, die Vorderseite nach aus. */
function reis(S, p, q, b, aus, c0, c1, dreh, w, weichN = 0.7, art = 'Reis') {
  const teil = S.teil(art, p, q);
  const d = q.clone().sub(p).normalize();
  let quer = aus.clone().cross(d);
  if (quer.lengthSq() < 1e-3) quer = V(d.z, 0, -d.x);
  quer.normalize().applyAxisAngle(d, dreh);
  const n = d.clone().cross(quer);
  const s = n.dot(aus) < 0 ? -1 : 1;
  const N = n.multiplyScalar(s * (1 - weichN)).addScaledVector(aus, weichN).normalize();
  const u = S.ecke(p.clone().addScaledVector(quer, (-b / 2) * s), N, c0, w);
  const v = S.ecke(p.clone().addScaledVector(quer, (b / 2) * s), N, c0, w);
  const spitze = S.ecke(q, N, c1, w);
  S.tri(u, v, spitze);
  // Die Hauptäste tragen Zweige auf beiden Seiten. Beim Blick von hinten
  // darf der Ast nicht verschwinden und der Zweig frei in der Luft hängen.
  if (w !== LAUB) S.tri(v, u, spitze);
  return teil;
}
/**
 * Zweiglein: eine Gabel aus n + 1 Reisern, die sich die beiden Ecken am Fuß teilen (je Spitze eine Ecke mehr), von beiden Seiten zu
 * sehen (dieselben Ecken, zweimal im Index). d: Richtung, l: Länge, spreiz: so weit gehen die Reiser auseinander, hang: Spitzen sinken.
 */
function zweiglein(S, p, d, l, n, b, aus, c0, c1, rnd, { hang = 0, spreiz = 0.55 } = {}) {
  // Die gleiche Folge auswürfeln, auch wenn nur jede dritte Gabel gezeichnet wird.
  S?.teil('Gabel', p, p.clone().addScaledVector(d, l));
  const quer = aus.clone().cross(d); if (quer.lengthSq() < 1e-3) quer.set(d.z, 0, -d.x);
  quer.normalize().applyAxisAngle(d, (rnd() - 0.5) * 1.8);
  const N = aus.clone().multiplyScalar(0.8).addScaledVector(d, 0.2).normalize();
  const u = S?.ecke(p.clone().addScaledVector(quer, -b / 2), N, c0, false), v = S?.ecke(p.clone().addScaledVector(quer, b / 2), N, c0, false);
  for (let i = 0; i <= n; i++) {
    const s = i === 0 ? (rnd() - 0.5) * 0.12 : (i % 2 ? 1 : -1) * spreiz * (0.55 + 0.6 * rnd());
    const q = p.clone().addScaledVector(d, l * (i === 0 ? 1 : 0.6 + 0.3 * rnd())).addScaledVector(quer, s * l); q.y -= hang * l * (1 + Math.abs(s));
    if (!S) continue;
    const z = S.ecke(q, N, c1, false);
    S.tri(u, v, z); S.tri(v, u, z);
  }
}
/** Strähne: hängt im Bogen von p nach q, in der Mitte b breit (drei Ecken), von beiden Seiten zu sehen. aussen: so weit dreht sie sich nach d. */
function straehne(S, p, q, b, d, bauch, aus, c0, c1) {
  S.teil('Strähne', p, q);
  const quer = AUF.clone().cross(aus).normalize().addScaledVector(d, bauch).normalize(), m = p.clone().lerp(q, 0.45);
  const N = aus.clone().add(V(0, 0.25, 0)).normalize();
  const a = S.ecke(p, N, c0, false), k = S.ecke(m.addScaledVector(quer, b), N, c0, false), z = S.ecke(q, N, c1, false);
  S.tri(a, k, z); S.tri(k, a, z);
}
const inK = (K, x, y, z, k = 1) => V(K.m.x + x * K.R.x * k, K.m.y + y * K.R.y * k, K.m.z + z * K.R.z * k);
function bisKuppel(K, p, d) {
  const o = p.clone().sub(K.m).divide(K.R), e = d.clone().divide(K.R);
  const a = e.dot(e), b = o.dot(e), c = o.dot(o) - 1, q = b * b - a * c;
  return q <= 0 ? 0 : (-b + Math.sqrt(q)) / a;
}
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
  // Die gröberen Gitter schließen die Lücken zwischen den Blattkissen mit einer etwas größeren Hülle.
  if (stufe >= 2) {
    const f = form, faktor = (K === KU ? [1.046, 1.095] : [1.073, 1.118])[stufe - 2];
    form = (d, k) => f(d, k * faktor);
  }
  const schultern = [];
  S.ast = -1;
  S.teil('Laub', K.m, K.m, { schultern });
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
      schultern.push(a);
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
    S.blatt = b.i;
    reis(S, p, p.clone().addScaledVector(d, l), l * schmal, aus, c, c, (rnd() - 0.5) * 3, LAUB, 0.9);
  }
}

// Flacher Leitast der Mittelform, vorne und hinten zu sehen. Der Knick und damit
// auch der Ansatz der Seitenzweige bleiben an der gleichen Stelle wie aus der Nähe.
function leitast(S, [p, m, q], b, c0, c1, band = false) {
  const aus = V(q.z - p.z, 0, p.x - q.x).normalize();
  if (!band) {
    reis(S, p, m, b, aus, c0, c1, 0.1, RINDE);
    reis(S, m, q, b * 0.56, aus, c0, c1, -0.15, RINDE);
    return;
  }
  const quer = aus.clone().cross(q.clone().sub(p)).normalize();
  const paar = (v, r, c) => [-1, 1].map(s => S.ecke(v.clone().addScaledVector(quer, r * s), aus, c, RINDE));
  const [a, d] = paar(p, b / 2, c0), [e, f] = paar(m, b * 0.29, mix(c0, c1, 0.55));
  const z = S.ecke(q, aus, c1, RINDE);
  for (const [i, j, k] of [[a, d, e], [e, d, f], [e, f, z]]) {
    S.tri(i, j, k);
    S.tri(j, i, k);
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
    const q = kurve([p, m, ziel]);
    const zweige = [];
    for (let j = 0; j < 4; j++) {
      const s = 0.36 + 0.16 * j;
      const v = q.getPointAt(s), tg = q.getTangentAt(s);
      const seite = tg.clone().cross(AUF).normalize().multiplyScalar(j % 2 ? 1 : -1);
      const d = tg.clone().multiplyScalar(0.7).addScaledVector(seite, 0.8).add(V(0, 0.25 + rnd() * 0.45, 0)).normalize();
      const l = Math.max(0.5, bisKuppel(BU, v, d) * 0.68);
      zweige.push({ p: v, e: v.clone().addScaledVector(d, l), r: 0.04 - j * 0.004 });
    }
    aeste.push({ p, m, e: ziel, r: 0.135 - 0.06 * t, zweige });
  }
  return { stamm, aeste };
})();
const G_BU = [lin(0x7f8184), lin(0x9d9e9b)];
const rindeBuche = (y) => mix(G_BU[0], G_BU[1], Math.min(1, Math.max(0, y / 4)));
const dickBuche = (p, t) => 0.35 * (1 - t) ** 0.75 * (1 + 0.5 * Math.max(0, 1 - (p.y + FOOT) / 0.9));

// Am tatsächlich gezeichneten Holz ansetzen. Die Hilfskurve der Nahform
// liegt teils weit neben dem geraden Ast der Fern- und Schattenform.
function aufAst(punkte, anteil) {
  const x = anteil * (punkte.length - 1);
  const i = Math.min(Math.floor(x), punkte.length - 2);
  const p = punkte[i].clone().lerp(punkte[i + 1], x - i);
  if (punkte.length > 3) anteile.set(p, anteil);
  return p;
}
function ansatz(sp, h) {
  const i = sp.findIndex((v) => v.y >= h);
  if (i <= 0) return sp[i < 0 ? sp.length - 1 : 0];
  return sp[i - 1].clone().lerp(sp[i], (h - sp[i - 1].y) / (sp[i].y - sp[i - 1].y));
}
function buche(stufe, laub, schatten = false) {
  const knick = stufe === 2 && !schatten;
  const S = sammler(stufe);
  const { stamm, aeste } = BUCHE_G;
  const k = kurve(stamm);
  const reisA = lin(0x4d4643), reisB = mix(reisA, lin(PAL.rindeTot[0]), [0.26, 0.41, 0.71, 0.92][stufe]);
  const [seg, n] = [[7, 7], [5, 4], [4, 2], [3, 1]][stufe];
  const oben = laub ? 0.84 : 1;
  const sp = Array.from({ length: n + 1 }, (_, i) => k.getPointAt((i / n) * oben));
  ast(S, sp, sp.map((p, i) => (i === n && !laub ? 0 : dickBuche(p, (i / n) * oben))), seg, rindeBuche);
  const wer = laub ? aeste.slice(0, [6, 4, 0, 0][stufe]) : aeste;
  const abschnitte = [];
  for (const A of wer) {
    S.ast++;
    const wurzel = laub ? A.p : ansatz(sp, A.p.y);
    const q = kurve([wurzel, A.m, A.e]);
    const astteile = stufe === 0 ? [0, 0.33, 0.66, 1].map((s) => q.getPointAt(s)) : stufe === 1 || knick ? [wurzel, q.getPointAt(0.5), A.e] : [wurzel, A.e];
    abschnitte.push(astteile);
    if (stufe === 0) ast(S, astteile, [A.r, A.r * 0.75, A.r * 0.45, 0], 3, (y, t) => mix(rindeBuche(y), reisA, t * 0.7));
    else if (stufe === 1) ast(S, astteile, [A.r * 1.05, A.r * 0.65, 0], 3, (y, t) => mix(rindeBuche(y), reisA, t * 0.7));
    else if (knick) leitast(S, astteile, A.r * 3.45, rindeBuche(3), reisA);
    else reis(S, wurzel, A.e, A.r * [0, 0, 2.6, 4.3][stufe], nachAussen(BU, A.e).setY(0.1).normalize(), rindeBuche(3), reisA, 0.4, RINDE);
  }
  if (laub) return S;
  const rnd = mulberry32(77);
  const ausduennen = stufe >= 2 && !schatten;
  const Z = [{ n: 2, jeZweig: 3.2, jeAst: 4, oben: 8, b: 0.045 }, { n: 2, jeZweig: 0, jeAst: 3.2, oben: 3, b: 0.09 }, { n: 2, jeZweig: 0, jeAst: 0.8, oben: 2, b: 0.24 }][ausduennen ? 1 : stufe];
  let rest = 0;
  const faecher = (z, zahl, von) => {
    rest += zahl; const m = Math.floor(rest); rest -= m;
    const zug = z.e.clone().sub(z.p).normalize();
    for (let i = 0; i < m; i++) {
      const s = von + (1 - von) * ((i + 0.55 + rnd() * 0.45) / m);
      const p = z.holz ? aufAst(z.holz, s) : z.p.clone().lerp(z.e, s);
      const aus = nachAussen(BU, p);
      const d = zug.clone().multiplyScalar(0.55).addScaledVector(aus, 0.55).add(V((rnd() - 0.5) * 1.0, (rnd() - 0.25) * 0.8, (rnd() - 0.5) * 1.0)).normalize();
      const l = Math.min(stufe ? 2.9 : 2.1, Math.max(0.6, bisKuppel(BU, p, d) * (0.9 + rnd() * 0.16)));
      const behalten = !ausduennen || (i === 1 && (stufe === 2 || S.ast % 4 === 2));
      const b = ausduennen ? stufe === 2 ? 0.30 : S.ast === aeste.length ? 0.97 : 0.61 : Z.b;
      zweiglein(behalten ? S : null, p, d, l, Z.n, b * (0.85 + rnd() * 0.3), aus, reisA, reisB, rnd);
    }
  };
  for (const [i, A] of aeste.entries()) {
    S.ast = i;
    const holz = abschnitte[i];
    for (const [j, zweig] of A.zweige.entries()) {
      const z = { ...zweig, p: aufAst(holz, 0.36 + 0.16 * j) };
      if (stufe === 0) {
        S.seite = ast(S, [z.p, z.e], [z.r, 0], 3, (y, t) => mix(G_BU[0], reisA, 0.4 + t * 0.6));
        faecher(z, Z.jeZweig, 0.45);
        S.seite = null;
      }
    }
    faecher({ p: A.m, e: A.e, holz }, Z.jeAst, stufe ? 0.48 : 0.65);
  }
  S.ast = aeste.length;
  faecher({ p: ansatz(sp, 7.2), e: sp[n] }, Z.oben, 0.0);
  return S.geo();
}
export const bucheWinter = (stufe, schatten) => buche(stufe, false, schatten);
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
  const S = buche(schatten ? 3 : stufe, true);
  const B = laubkrone(S, KU, { form: formBuche, detail: 1, tief: 0.26, haengt: 0.6, seed: 5, arten: ruhig(ART_BU, 0.3) }, stufe);
  if (!stufe) spitzen(S, KU, B, 240, 0.34, 5, { hang: 0.35, schmal: 0.75 });
  return S.geo();
}

// ================================================================= Hänge-Birke
const BI = { m: V(0.05, 5.6, 0.05), R: V(2.15, 3.7, 2.1) };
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
    aeste.push({ p, m: p.clone().addScaledVector(d, w * 0.42).add(V(0, auf * 0.72, 0)), e: p.clone().addScaledVector(d, w).add(V(0, auf, 0)), d, r: 0.056 - 0.024 * t, t });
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
    S.teil('Rinde', p);
    const R = dickBirke(t) * 1.05, a = i * GOLD, w = (0.5 + rnd() * 0.45) * (1.2 - t), h = 0.022 + 0.05 * (1 - t) * rnd() ** 2;
    const q = (b, y) => { const v = V(Math.sin(b), 0, Math.cos(b)); return S.ecke(p.clone().addScaledVector(v, R).add(V(0, y, 0)), v, dunkel, false); };
    const l = q(a - w, 0), u = q(a, -h), re = q(a + w, 0), o = q(a, h);
    S.tri(l, u, o); S.tri(u, re, o);
  }
}
function holzBirke(S, stufe, laub, knick = false) {
  const { stamm, aeste } = BIRKE_G;
  const k = kurve(stamm);
  const [seg, n] = [[7, 7], [5, 4], [3, 2], [3, 1]][stufe], oben = laub ? 0.8 : 1;
  const sp = Array.from({ length: n + 1 }, (_, i) => k.getPointAt((i / n) * oben));
  ast(S, sp, sp.map((p, i) => (i === n ? 0 : dickBirke((i / n) * oben) * (1 + 0.5 * Math.max(0, 1 - (p.y + FOOT) / 0.7)))), seg, rindeBirke, false);
  if (stufe < 2) striche(S, k, stufe ? 7 : 16);
  const abschnitte = [];
  const ziel = lin(0x6b5a54);
  for (const A of stufe < 2 ? (laub ? aeste.slice(0, stufe ? 4 : 7) : aeste) : laub ? [] : aeste) {
    S.ast++;
    const wurzel = laub ? A.p : ansatz(sp, A.p.y);
    const q = kurve([wurzel, A.m, A.e]);
    const f = (y, t) => mix(WEISS[1], ziel, 0.1 + t * 0.75);
    const astteile = stufe === 0 ? [0, 0.35, 0.7, 1].map((s) => q.getPointAt(s)) : stufe === 1 || knick ? [wurzel, A.m, A.e] : [wurzel, A.e];
    abschnitte.push(astteile);
    if (stufe === 0) ast(S, astteile, [A.r, A.r * 0.72, A.r * 0.42, 0], 3, f);
    else if (stufe === 1) ast(S, astteile, [A.r * 1.1, A.r * 0.7, 0], 3, f);
    else if (knick) leitast(S, astteile, A.r * 3.4, WEISS[1], ziel);
    else reis(S, wurzel, A.e, A.r * (stufe === 3 ? 2.1 + A.t * 4.8 : 3), A.d, WEISS[1], ziel, 0.5, false);
  }
  return abschnitte;
}
export function birkeWinter(stufe, schatten = false) {
  const S = sammler(stufe), rnd = mulberry32(91);
  const abschnitte = holzBirke(S, stufe, false, stufe === 2 && !schatten);
  const a0 = lin(PAL.rindeStrich), b0 = mix(a0, lin(PAL.rindeBuche[0]), [0.25, 0.39, 0.63, 0.82][stufe]);
  const ausduennen = stufe >= 2 && !schatten;
  const Z = [{ je: 24, b: 0.026, hoch: 3, n: 2 }, { je: 7, b: 0.05, hoch: 0.7, n: 2 }, { je: 1.6, b: 0.13, hoch: 0.25, n: 2 }][ausduennen ? 1 : stufe];
  const b = ausduennen ? stufe === 2 ? 0.174 : 0.58 : Z.b;
  let rest = 0, rest2 = 0;
  for (const [j, A] of BIRKE_G.aeste.entries()) {
    S.ast = j;
    const holz = abschnitte[j], seite = V(-A.d.z, 0, A.d.x);
    rest += Z.je; const n = Math.floor(rest); rest -= n;
    for (let i = 0; i < n; i++) { // Schleier: über den Ast hinaus und im Bogen fast senkrecht herunter, unten verschieden lang
      const s = 0.3 + 0.7 * ((i + 0.4 + rnd() * 0.6) / n), p = aufAst(holz, Math.min(1, s)), quer = (rnd() - 0.5) * 2;
      const aus = nachAussen(BI, p).setY(0).addScaledVector(seite, quer * 0.3).normalize();
      const l = Math.min(p.y - 1.55 - rnd() * 0.7, (1.25 + rnd() * 1.5) * (1.1 - 0.3 * A.t));
      const e = p.clone().addScaledVector(A.d, 0.16 + rnd() * 0.36).addScaledVector(seite, quer * 0.42).add(V(0, -l, 0));
      const breite = b * (0.8 + rnd() * 0.5), bauch = rnd() - 0.5;
      if (!ausduennen || (i === 5 && (stufe === 2 || j % 2 === 0)) || (i === 2 && stufe === 2))
        straehne(S, p, e, breite, aus, bauch, aus, a0, b0);
    }
    rest2 += Z.hoch * (0.7 + A.t); const m = Math.floor(rest2); rest2 -= m;
    for (let i = 0; i < m; i++) { // feine Spitzen nach außen oben: sie runden den Umriss
      const p = aufAst(holz, 0.55 + 0.45 * ((i + 0.6 + 0.4 * rnd()) / m));
      const d = A.d.clone().multiplyScalar(0.6).addScaledVector(seite, (rnd() - 0.5) * 1.3).add(V(0, 0.45 + rnd() * 0.5, 0)).normalize();
      const behalten = !ausduennen || (j === 12 || j === 9 && stufe === 2) && i === 0;
      zweiglein(behalten ? S : null, p, d, 0.6 + rnd() * 0.45, Z.n, b, nachAussen(BI, p), a0, b0, rnd, { hang: 0.18, spreiz: 0.6 });
    }
  }
  return S.geo();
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
  const S = sammler(stufe);
  holzBirke(S, stufe, true);
  const B = laubkrone(S, KI, { form: formBirke, detail: 1, tief: 0.34, haengt: 0.95, seed: 23, arten: ART_BI }, stufe);
  if (!stufe) spitzen(S, KI, B, 240, 0.32, 8, { hang: 0.9, schmal: 0.6 });
  return S.geo();
}
// Aus demselben Gerüst entstehen alle vier Ansichten, bis zum letzten Zweig.
// Die Lärche verliert die Nadeln, behält aber ihre schmalen Quirle.
const braun = (t) => mix(lin(PAL.walnut), lin(PAL.rindeKiefer[0]), t);
const HOLZ = {
  // Höhen von Stamm und Spitze, Breite, Stammfuß, Zahl der Leitäste, Farbe
  decid: [2.4, 8, 3.32, 0.34, 11, braun(0.35)],
  saeule: [1.1, 10.3, 1.24, 0.2, 13, lin(PAL.rindeOlive[0])],
  obst: [1.26, 4.15, 2.13, 0.16, 8, braun(0.16)],
  weide: [1.9, 7.8, 4, 0.46, 11, braun(0.12)],
  kopfweide: [2.14, 4.69, 1.35, 0.46, 12, braun(0.32)],
  laerche: [1.82, 9.56, 1.87, 0.26, 19, braun(0.15)],
};
// Breite der stehenbleibenden Äste und Reiser. Bei weniger Zweigen oben oder
// unten gleicht der Verlauf mit der Asthöhe t auch dort den Verlust an Fläche aus.
// Messung in der Bildgröße am Wechsel, aus sechs Richtungen (herbstwald-test).
const BREITE = {
  weide:     { mittel: () => 1.92,            fern: t => 0.59 + 2.84 * t, reis: [0.12, 0.15] },
  saeule:    { mittel: () => 3.58,            fern: t => 1.1 + 1.69 * t,  reis: [0.18, 0.24] },
  kopfweide: { mittel: t => 7.35 - 5.9 * t,  fern: t => 1.58 + 0.55 * t, reis: [0.108, 0.24] },
  laerche:   { mittel: () => 3.59,            fern: () => 1.65,           reis: [0.18, 0.24] },
};
function winterholz(art, stufe, schatten = false) {
  const bogen = BREITE[art];
  const knick = stufe === 2 && !schatten;
  const [basis, h, r, dick, n, haut] = HOLZ[art];
  const nadel = art === 'laerche', schmal = art === 'saeule', kopf = art === 'kopfweide', hang = art === 'weide';
  const S = sammler(stufe), k = lin(PAL.rindePalme[0]);
  const aussen = mix(haut, k, [0.2, 0.32, 0.45, 0.6][stufe]);
  const rinde = (_, t) => mix(haut, k, t * 0.34);
  const ebenen = kopf ? [0, 0.46, 0.82, 0.91, 1] : hang ? [0, 0.19, 0.41, 0.65, 0.82, 1] : [0, 0.34, 0.64, 1];
  const sp = (stufe >= 2 && !kopf ? [0, 1] : ebenen).map(t =>
    V((kopf ? -0.05 : Math.sin(t * 7) * 0.09) * t, t ? t * (kopf ? basis + 0.28 : h) : -FOOT, 0.04 * t));
  const breite = sp.map((p, i) => kopf ? dick * [1, 0.74, 0.92, 1.22, 0][i] :
    i === sp.length - 1 ? 0 : dick * (1 - (i ? p.y / h : 0)) * (i ? 1 : 1.14));
  ast(S, sp, breite, [7, 5, 3, 3][stufe], rinde);
  const rand = mulberry32(2317 + n);
  for (let i = 0; i < n; i++) {
    S.ast = i;
    const t = (i + 0.25) / n, d = GOLD * i + 0.24 * rand(), e = V(Math.cos(d), 0, Math.sin(d));
    const links = V(-e.z, 0, e.x);
    const y = basis + (h - basis) * (kopf ? 0 : t * (nadel ? 0.985 : schmal ? 0.71 : 0.58));
    const p = ansatz(sp, y);
    const weit = r * (0.84 + rand() * 0.24) * (nadel ? 1 - t * 0.96 : Math.sqrt(1 - t ** 2));
    const hoch = nadel ? y + (0.18 + rand() * 0.25) :
      Math.min(h, h - (h - basis) * (1 - t) ** 1.65 * (schmal ? 0.57 : 0.47) + (rand() - 0.6) * (h - basis) * 0.24);
    const q = p.clone().addScaledVector(e, weit).setY(hoch);
    const mitte = p.clone().lerp(q, 0.51).addScaledVector(links, (rand() - 0.5) * 0.27 * r);
    mitte.y += (hang ? 0.86 : nadel ? -0.15 : (rand() - 0.65) * 0.83) * weit / r;
    const a = (kopf ? 0.068 : dick * (nadel ? 0.2 : 0.37)) * (1 - 0.54 * t);
    const abschnitte = stufe < 2 || knick ? [p, mitte, q] : [p, q];
    if (stufe < 2 && !(nadel && stufe === 1)) ast(S, abschnitte, [a, a * 0.58, 0], 3, rinde);
    else if (knick) leitast(S, abschnitte, a * bogen.mittel(t), haut, aussen, hang);
    else if (stufe >= 2) ast(S, abschnitte, [a * (schatten ? 1.45 : bogen.fern(t)), 0], 3, rinde);
    else {
      const quer = e.clone().addScaledVector(links, 0.38).setY(0.52).normalize();
      const anfang = reis(S, p, mitte, a * 3.1, quer, haut, aussen, 0.35, RINDE, 0.7, 'Leitast');
      anfang.weiter = reis(S, mitte, q, a * 1.8, quer, haut, aussen, 0.35, RINDE);
    }
    // Bei schmalen Kronen liegen die feinen Zweige in der Ferne dicht übereinander.
    const mittel = nadel ? i % 2 : schmal || (kopf && knick) ? 1 : 2;
    const fern = nadel || i % (schmal ? 7 : 3) ? 0 : 1;
    const viele = [nadel ? 4 : 6, nadel ? 2 : 3, mittel, fern][stufe];
    const zuf = mulberry32(248 + i);
    const nah = nadel ? 2 : 3;
    const anzahl = viele && stufe >= 2 && !schatten ? nah : viele;
    for (let j = 0; j < anzahl; j++) {
      const s = 0.31 + 0.66 * ((j + zuf()) / anzahl);
      const an = aufAst(abschnitte, s);
      const l = (0.66 + 0.54 * zuf()) * (1 - t * 0.45);
      const ende = an.clone().addScaledVector(links, (j % 2 ? -1 : 1) * l * r * (nadel ? 0.11 : 0.18))
        .addScaledVector(e, l * r * 0.14);
      ende.y += hang ? -l * Math.max(0, an.y - 1.9) * 0.88 : Math.min(h - an.y, l * (nadel ? 0.34 : (h - basis) * 0.23));
      if (viele < anzahl && (viele === 1 ? j !== i % nah : j === 1)) continue;
      const b = (schatten ? 0.11 : stufe < 2 ? [0.039, 0.072][stufe] : bogen.reis[stufe - 2]) * (nadel || kopf ? 0.7 : 1);
      const aus = e.clone().addScaledVector(links, j % 2 ? 0.3 : -0.3).setY(0.32).normalize();
      if (!stufe && (!nadel || j % 2)) {
        S.seite = ast(S, [an, ende], [b, 0], 3, rinde);
        for (const seite of [-1, 1]) {
          const von = an.clone().lerp(ende, 0.54 + 0.17 * seite);
          const bis = von.clone().lerp(ende, 0.74).addScaledVector(links, 0.091 * seite * l).addScaledVector(e, 0.19 * l);
          reis(S, von, bis, 0.032, aus, haut, aussen, 0.58 * seite, RINDE);
        }
        S.seite = null;
      } else reis(S, an, ende, b, aus, haut, aussen, 0.74 * j, RINDE);
    }
  }
  return S.geo();
}
/**
 * Runde Winterkrone (Laubbaum und Obst): Die Spitzen der Leitäste und je zweier Seitenäste verteilen sich gleichmäßig über
 * die Kuppel K, vom flachen untersten Ast bis zur Mitte oben.
 */
function rundholz(art, stufe, schatten = false) {
  const [basis, h, r, dick, n, haut] = HOLZ[art];
  const H = h - basis, S = sammler(stufe), k = lin(PAL.rindePalme[0]), rand = mulberry32(2317 + n);
  const K = { m: V(0.03, basis + H * 0.44, 0.04), R: V(r, H * 0.56, r) };
  const aussen = mix(haut, k, [0.2, 0.32, 0.45, 0.6][stufe]);
  const rinde = (y, t) => (art === 'obst' && y < 0.89 ? lin(PAL.birch) : mix(haut, k, t * 0.34));
  const sp = (stufe >= 2 ? [0, 1] : [0, 0.19, 0.41, 0.65, 0.82, 1]).map((t) => V(Math.sin(t * 7) * 0.1 * t, t ? t * h * 0.94 : -FOOT, 0.05 * t));
  ast(S, sp, sp.map((p, i) => (i === sp.length - 1 ? 0 : dick * (1 - (i ? p.y / h : 0)) * (i ? 1 : 1.14))), [7, 5, 3, 3][stufe], rinde);
  const breit = [0.036, 0.075, 0.094, 0.23][stufe];
  // Punkt auf der Kuppel: Richtung rundum, Sinus der Höhe, Anteil des Radius
  const kuppel = (dreh, hoch, anteil) => {
    const y = Math.min(0.98, hoch), w = Math.sqrt(1 - y * y);
    return inK(K, Math.cos(dreh) * w, y, Math.sin(dreh) * w, anteil);
  };
  // feine Reiser am äußeren Teil eines Astes, nach allen Seiten, zur Spitze hin mehr
  const reiser = (von, bis, zuf) => {
    const zug = bis.clone().sub(von).normalize();
    // Aus der Entfernung bleibt das mittlere Reis an derselben Stelle.
    for (const j of [2, 0, 1, 3, 4]) {
      const an = von.clone().lerp(bis, 0.42 + 0.55 * ((j + 0.7 * zuf()) / 5)), aus = nachAussen(K, an);
      const d = zug.clone().multiplyScalar(0.75).addScaledVector(aus, 0.25).add(V(zuf() - 0.5, zuf() * 0.8 - 0.25, zuf() - 0.5).multiplyScalar(1.25)).normalize();
      reis(S, an, an.clone().addScaledVector(d, r * (0.15 + 0.13 * zuf())), breit, aus.setY(aus.y + 0.3).normalize(), haut, aussen, 0.74 * j, RINDE);
      if (stufe === 1) break;
    }
  };
  for (let i = 0; i < n; i++) {
    S.ast = i;
    const t = (i + 0.5) / n, dreh = GOLD * i + 0.3 * rand();
    // Die Seitenäste behalten in allen Entfernungen ihre Spitzen, auch wenn feine Reiser entfallen.
    const zuf = mulberry32(248 + i), fein = mulberry32(721 + i);
    // (gleich viel Kuppel je Ast: Der Sinus der Höhe steigt gleichmäßig)
    const hoch = -0.46 + 1.38 * t + 0.1 * (rand() - 0.5), quer = V(-Math.sin(dreh), 0, Math.cos(dreh));
    const p = ansatz(sp, basis + H * 0.52 * t), q = kuppel(dreh, hoch, 0.9 + 0.12 * rand());
    const m = p.clone().lerp(q, 0.5).addScaledVector(quer, (rand() - 0.5) * 0.2 * r);
    m.y += (0.11 - 0.16 * t) * r; // unten erst hinauf, dann hinaus, oben umgekehrt
    const knick = stufe === 2 && !schatten;
    const a = dick * 0.37 * (1 - 0.5 * t), holz = stufe < 2 || knick ? [p, m, q] : [p, q];
    if (knick) leitast(S, holz, a * 1.95, haut, aussen, true);
    else ast(S, holz, stufe < 2 ? [a, a * 0.62, 0] : [a * (schatten ? 1.45 : art === 'obst' ? 0.85 + 1.87 * t : 1.47), 0], 3, rinde);
    if (schatten) continue;
    if (stufe < 2) reiser(m, q, fein);
    for (const seite of [-1, 1]) {
      const winkel = (0.5 + 0.25 * zuf()) / Math.max(0.55, Math.sqrt(1 - hoch * hoch));
      const bis = kuppel(dreh + seite * winkel, hoch + 0.1 + 0.26 * zuf(), 0.86 + 0.12 * zuf());
      if (stufe === 3 && (i % 2 || seite < 0)) continue;
      const an = aufAst(holz, 0.44 + 0.09 * seite);
      if (stufe === 0) {
        S.seite = ast(S, [an, bis], [a * 0.5, 0], 3, rinde);
        reiser(an, bis, fein);
        S.seite = null;
      } else reis(S, an, bis, breit * 1.15, nachAussen(K, bis).setY(0.4).normalize(), haut, aussen, 0.5 * seite, RINDE);
    }
  }
  return S.geo();
}
export const WINTER = { birkeWinter, bucheWinter };
for (const name in HOLZ) {
  WINTER[name + 'Winter'] = name === 'decid' || name === 'obst'
    ? (stufe, schatten) => rundholz(name, stufe, schatten)
    : (stufe, schatten) => winterholz(name, stufe, schatten);
}
