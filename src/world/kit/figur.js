// Stadt-Baukasten, Teil Figuren: der Körper der Menschen mit Gelenken (23.12.2026, Michael: „Versuche auch die NPCs
// optisch zu verbessern, ohne dass die Leistung darunter leidet“). Aus einem Steckbrief (look: Statur, Frisur, Kleidung,
// Zubehör) entsteht ein Netz, dessen Ecken in den Koordinaten ihres Gelenks liegen. Eine Haltung (haltung.js) sagt, wo
// die Gelenke stehen; stelle() setzt daraus die stehende Figur des Baukastens (people.js), leben.js bewegt dieselben
// Ecken Bild für Bild. So gibt es für Stehende und Gehende nur einen Körper, und jede Bewegung ist nur eine Haltung.
//
// Maße und Proportion (Kopf 1 : 4,5) kommen aus mensch.js. Jede Ecke gehört zu genau einem Gelenk; an Knie und Ellbogen
// sitzt der Ring auf einem halben Gelenk (Winkel halbiert), dort knickt nichts ein. Jede Fläche nennt ihr Farbfach
// (FACH): Welche Farbe darin steht, sagt der Mensch, nicht das Netz.
import { masse } from './mensch.js';

const TAU = Math.PI * 2;
const D = Math.PI / 180;

/** Gelenke. L ist +x (die linke Hand der Figur, sie schaut nach +z), R ist −x. */
export const GELENK = {
  becken: 0, brust: 1, kopf: 2,
  oaL: 3, ebL: 4, uaL: 5, oaR: 6, ebR: 7, uaR: 8,
  osL: 9, knL: 10, usL: 11, fuL: 12, osR: 13, knR: 14, usR: 15, fuR: 16,
  rock: 17, tasche: 18, stock: 19, schirm: 20, leine: 21,
  hund: 22, hundKopf: 23, hb1: 24, hb2: 25, hb3: 26, hb4: 27, schwanz: 28,
  telefon: 29, ballon: 30, dach: 31, schoss: 32,
};
export const GELENKE = 33;
const J = GELENK;
const rund = (n, a0 = 0) => Array.from({ length: n }, (_, i) => a0 + (i / n) * TAU);

/** Farbfächer. 'oben' ist die Oberbekleidung: im Baukasten die Instanzfarbe (Eimer T). */
export const FACH = {
  oben: 0, haut: 1, haar: 2, zweit: 3, hose: 4, schuh: 5, sohle: 6, hut: 7, hut2: 8, schal: 9, tasche: 10,
  auge: 11, glanz: 12, wange: 13, mund: 14, nase: 15, braue: 16, bein: 17, dunkel: 18, holz: 19, gold: 20,
  schirm: 21, fell: 22, fell2: 23, band: 24, rad: 25, metall: 26, ballon: 27, schuerze: 28, nacht: 29,
};
const F = FACH;

/** Sammelt die Ecken einer Figur, je Gelenk in dessen Koordinaten. */
class Netz {
  constructor(fuss) {
    this.fuss = fuss; // Lage der Gelenke im geraden Stand (für Höhe und Umlaufsinn)
    this.p = [];
    this.n = [];
    this.f = [];
    this.k = [];
    this.b = [];
    this.i = [];
    this.flach = [];
  }

  /** Ecke am Gelenk b, Ort (x, y, z) und Normale in seinen Koordinaten, Farbfach f, Helligkeit k. */
  ecke(b, x, y, z, nx, ny, nz, f, k = 1, flach = false) {
    const l = Math.hypot(nx, ny, nz) || 1;
    this.p.push(x, y, z);
    this.n.push(nx / l, ny / l, nz / l);
    this.f.push(f);
    this.k.push(k);
    this.b.push(b);
    this.flach.push(flach ? 1 : 0);
    return this.b.length - 1;
  }

  /** Dreieck; der Umlaufsinn richtet sich nach den Normalen seiner Ecken. */
  drei(a, b, c) {
    const { p, n, fuss } = this;
    const [A, B, C] = [fuss[this.b[a]], fuss[this.b[b]], fuss[this.b[c]]];
    const [i, j, k] = [a * 3, b * 3, c * 3];
    const x = p[i] + A[0];
    const y = p[i + 1] + A[1];
    const z = p[i + 2] + A[2];
    const ux = p[j] + B[0] - x;
    const uy = p[j + 1] + B[1] - y;
    const uz = p[j + 2] + B[2] - z;
    const vx = p[k] + C[0] - x;
    const vy = p[k + 1] + C[1] - y;
    const vz = p[k + 2] + C[2] - z;
    const gx = uy * vz - uz * vy;
    const gy = uz * vx - ux * vz;
    const gz = ux * vy - uy * vx;
    if (gx * gx + gy * gy + gz * gz < 1e-18) return;
    const s = gx * (n[i] + n[j] + n[k]) + gy * (n[i + 1] + n[j + 1] + n[k + 1]) + gz * (n[i + 2] + n[j + 2] + n[k + 2]);
    if (s < 0) this.i.push(a, c, b);
    else this.i.push(a, b, c);
  }
  vier(a, b, c, d) {
    this.drei(a, b, c);
    this.drei(a, c, d);
  }

  /**
   * Röhre aus Ringen quer zur Achse y. ringe[i] = { b Gelenk, y, rx, rz, x, z (Mitte), k, kipp (Steigung nach +x) }, winkel: Richtungen der Ecken
   * (0 = vorn, +z; wächst nach +x), fach(i, j): Farbe des Vierecks zwischen Ring i und i + 1 ab Ecke j. o.offen: der Ring
   * schließt sich nicht (Schürze, Haarvorhang). o.unten / o.oben: Spitze als Verschluss (Abstand über den Rand hinaus,
   * Farbe o.fUnten / o.fOben). o.innen: die Innenseite, von außen nicht zu sehen. Ringe laufen von unten nach oben oder
   * umgekehrt.
   */
  rohr(ringe, winkel, fach, o = {}) {
    const m = winkel.length;
    const merk = new Map();
    const hoehe = (r) => this.fuss[r.b][1] + r.y;
    const farbe = typeof fach === 'function' ? fach : () => fach;
    const seite = o.innen ? -1 : 1;
    const ecke = (i, j, f) => {
      const jj = j % m;
      const key = (i * 64 + jj) * 64 + f;
      let e = merk.get(key);
      if (e !== undefined) return e;
      const r = ringe[i];
      const a = winkel[jj];
      const s = Math.sin(a);
      const c = Math.cos(a);
      const v = ringe[Math.max(0, i - 1)];
      const w = ringe[Math.min(ringe.length - 1, i + 1)];
      const dh = hoehe(w) - hoehe(v);
      const dr = (w.rx + w.rz - v.rx - v.rz) / 2;
      const len = Math.hypot(dh, dr) || 1;
      // Normale: quer nach außen, geneigt, wo die Röhre dicker oder dünner wird
      const hx = s / Math.max(r.rx, 1e-3);
      const hz = c / Math.max(r.rz, 1e-3);
      const hl = Math.hypot(hx, hz) || 1;
      const q = Math.abs(dh) / len;
      e = this.ecke(r.b, (r.x ?? 0) + s * r.rx, r.y + (r.kipp ?? 0) * s * r.rx, (r.z ?? 0) + c * r.rz, (seite * hx * q) / hl, ((-seite * dr) / len) * Math.sign(dh || 1), (seite * hz * q) / hl, f, (r.k ?? 1) * (o.kj ? o.kj(i, jj) : 1), o.flach);
      merk.set(key, e);
      return e;
    };
    const teile = o.offen ? m - 1 : m;
    for (let i = 0; i < ringe.length - 1; i++) {
      for (let j = 0; j < teile; j++) {
        const f = farbe(i, j);
        if (f === null) continue;
        this.vier(ecke(i, j, f), ecke(i, j + 1, f), ecke(i + 1, j + 1, f), ecke(i + 1, j, f));
      }
    }
    for (const [ende, wie, f0] of [[0, o.unten, o.fUnten], [ringe.length - 1, o.oben, o.fOben]]) {
      if (wie === undefined) continue;
      const r = ringe[ende];
      const nach = ringe[ende ? ende - 1 : 1];
      const sg = Math.sign(hoehe(r) - hoehe(nach)) || (ende ? 1 : -1);
      for (let j = 0; j < teile; j++) {
        const f = f0 ?? farbe(ende ? ende - 1 : 0, j);
        const t = merk.get('t' + ende + f) ?? this.ecke(r.b, (r.x ?? 0) + (o.xSpitze ?? 0), r.y + sg * wie, r.z ?? 0, 0, sg, 0, f, r.k ?? 1, o.flach);
        merk.set('t' + ende + f, t);
        this.drei(ecke(ende, j, f), ecke(ende, j + 1, f), t);
      }
    }
    return this;
  }

  /** Kugelstück am Gelenk b: Mitte c, Halbachsen r, Breiten lat (von … bis) in hs Stufen, ws Ecken rundum. */
  kugel(b, c, r, f, { ws = 6, hs = 3, lat = [-90, 90], k = 1, a0 = 0, flach = false } = {}) {
    const merk = [];
    for (let i = 0; i <= hs; i++) {
      const la = (lat[0] + ((lat[1] - lat[0]) * i) / hs) * D;
      const s = Math.sin(la);
      const q = Math.cos(la);
      const reihe = [];
      if (q < 1e-3) {
        const e = this.ecke(b, c[0], c[1] + s * r[1], c[2], 0, s, 0, f, k, flach);
        for (let j = 0; j < ws; j++) reihe.push(e);
      } else {
        for (let j = 0; j < ws; j++) {
          const a = a0 + (j / ws) * TAU;
          const [x, z] = [Math.sin(a) * q, Math.cos(a) * q];
          reihe.push(this.ecke(b, c[0] + x * r[0], c[1] + s * r[1], c[2] + z * r[2], x / r[0], s / r[1], z / r[2], f, k, flach));
        }
      }
      merk.push(reihe);
    }
    for (let i = 0; i < hs; i++) {
      for (let j = 0; j < ws; j++) {
        const j1 = (j + 1) % ws;
        const [a, b1, c1, d] = [merk[i][j], merk[i][j1], merk[i + 1][j1], merk[i + 1][j]];
        if (a !== b1) this.drei(a, b1, c1);
        if (c1 !== d) this.drei(a, c1, d);
      }
    }
    return this;
  }

  /** Runde Scheibe am Gelenk b: Mitte c, schaut nach v, Radius r. */
  scheibe(b, c, v, r, f, { n = 6, k = 1 } = {}) {
    const w = norm(v);
    const u = norm(Math.abs(w[1]) < 0.95 ? [w[2], 0, -w[0]] : [1, 0, 0]);
    const q = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const e = rund(n).map((a) => this.ecke(b, ...[0, 1, 2].map((i) => c[i] + (u[i] * Math.cos(a) + q[i] * Math.sin(a)) * r), ...w, f, k, true));
    for (let i = 1; i < n - 1; i++) this.drei(e[0], e[i], e[i + 1]);
    return this;
  }

  /** Kasten am Gelenk b: Mitte c, Kanten d, Drehung um = [x, y, z] (rad), Seiten ohne Buchstaben in ohne (o u l r v h). */
  kasten(b, c, d, f, { um = null, ohne = '', k = 1, spitz = 1 } = {}) {
    const R = um ? dreh([], 0, ...um) : null;
    const an = (v) => (R ? mal(R, v) : v);
    const [x, y, z] = d.map((v) => v / 2);
    const seiten = { o: [0, 1, 0], u: [0, -1, 0], r: [1, 0, 0], l: [-1, 0, 0], v: [0, 0, 1], h: [0, 0, -1] };
    for (const [nm, n] of Object.entries(seiten)) {
      if (ohne.includes(nm)) continue;
      const u = n[1] ? [1, 0, 0] : [0, 1, 0];
      const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      const nn = an(n);
      const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => {
        const q = [0, 1, 2].map((i) => n[i] + u[i] * s + w[i] * t);
        // (spitz: oben schmaler als unten, für Taschen und Tüten)
        const eng = q[1] > 0 ? spitz : 1;
        const p = an([q[0] * x * eng, q[1] * y, q[2] * z * eng]);
        return this.ecke(b, c[0] + p[0], c[1] + p[1], c[2] + p[2], nn[0], nn[1], nn[2], f, k * (nm === 'u' ? 0.8 : 1));
      });
      this.vier(...e);
    }
    return this;
  }

  /** Stab von p nach q (gleiches Gelenk), n Ecken. */
  stab(b, p, q, r, f, { n = 4, r1 = r, zu = false } = {}) {
    const t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const l = Math.hypot(...t);
    const e = t.map((v) => v / l);
    const s0 = Math.abs(e[1]) < 0.9 ? [e[2], 0, -e[0]] : [1, 0, 0];
    const d = s0[0] * e[0] + s0[1] * e[1] + s0[2] * e[2];
    const s1 = s0.map((v, i) => v - e[i] * d);
    const sl = Math.hypot(...s1);
    const s = s1.map((v) => v / sl);
    const u = [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]];
    const reihen = [[p, r], [q, r1]].map(([o, rr]) => {
      const reihe = [];
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU;
        const v = [0, 1, 2].map((i) => s[i] * Math.cos(a) + u[i] * Math.sin(a));
        reihe.push(this.ecke(b, o[0] + v[0] * rr, o[1] + v[1] * rr, o[2] + v[2] * rr, ...v, f));
      }
      return reihe;
    });
    for (let j = 0; j < n; j++) this.vier(reihen[0][j], reihen[0][(j + 1) % n], reihen[1][(j + 1) % n], reihen[1][j]);
    if (zu) {
      const t1 = this.ecke(b, ...q, ...e, f);
      for (let j = 0; j < n; j++) this.drei(reihen[1][j], reihen[1][(j + 1) % n], t1);
    }
    return this;
  }

  /** Schlauch am Gelenk b entlang der Punkte pts mit den Radien rs, n Ecken rundum; am Ende eine Spitze. */
  schlauch(b, pts, rs, f, { n = 5, spitze = 0 } = {}) {
    let quer = null;
    const reihen = pts.map((p, i) => {
      const v = pts[Math.max(0, i - 1)];
      const w = pts[Math.min(pts.length - 1, i + 1)];
      const t = norm([w[0] - v[0], w[1] - v[1], w[2] - v[2]]);
      const s0 = quer ?? (Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
      const d = s0[0] * t[0] + s0[1] * t[1] + s0[2] * t[2];
      const s = (quer = norm(s0.map((q, a) => q - t[a] * d)));
      const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
      const [ra, rb] = Array.isArray(rs[i]) ? rs[i] : [rs[i], rs[i]];
      return { t, e: rund(n).map((a) => {
        const [c, q] = [Math.cos(a), Math.sin(a)];
        return this.ecke(b, ...[0, 1, 2].map((k) => p[k] + u[k] * q * ra + s[k] * c * rb), ...[0, 1, 2].map((k) => u[k] * q * rb + s[k] * c * ra), f);
      }) };
    });
    for (let i = 0; i < reihen.length - 1; i++) for (let j = 0; j < n; j++) this.vier(reihen[i].e[j], reihen[i].e[(j + 1) % n], reihen[i + 1].e[(j + 1) % n], reihen[i + 1].e[j]);
    const { t, e } = reihen.at(-1);
    const q = this.ecke(b, ...pts.at(-1).map((v, k) => v + t[k] * spitze), ...t, f);
    for (let j = 0; j < n; j++) this.drei(e[j], e[(j + 1) % n], q);
    return this;
  }

  /** Fertige Listen, die Ecken nach Gelenken geordnet (leben.js rechnet je Gelenk einen Zug: zuege, [Gelenk, von, bis]). */
  fertig() {
    const { b, fuss } = this;
    const n = b.length;
    const ab = new Uint32Array(GELENKE + 1); // Platz der ersten Ecke jedes Gelenks
    for (let e = 0; e < n; e++) ab[b[e] + 1]++;
    for (let g = 0; g < GELENKE; g++) ab[g + 1] += ab[g];
    const zuege = [];
    for (let g = 0; g < GELENKE; g++) if (ab[g + 1] > ab[g]) zuege.push([g, ab[g], ab[g + 1]]);
    const neu = new Uint16Array(n);
    const p = new Float32Array(n * 3);
    const nn = new Float32Array(n * 3);
    const f = new Uint8Array(n);
    const k = new Float32Array(n);
    const y = new Float32Array(n);
    const flach = new Uint8Array(n);
    for (let e = 0; e < n; e++) {
      const i = (neu[e] = ab[b[e]]++);
      for (let a = 0; a < 3; a++) {
        p[i * 3 + a] = this.p[e * 3 + a];
        nn[i * 3 + a] = this.n[e * 3 + a];
      }
      f[i] = this.f[e];
      k[i] = this.k[e];
      flach[i] = this.flach[e];
      y[i] = fuss[b[e]][1] + this.p[e * 3 + 1];
    }
    const i = Uint16Array.from(this.i);
    for (let e = 0; e < i.length; e++) i[e] = neu[i[e]];
    return { n, p, nn, f, k, y, flach, zuege, zug: Uint16Array.from(zuege.flatMap(([g, , bis]) => [g * 12, bis])), i, fuss };
  }
}

/**
 * Runde Fassung eines Teils: Jedes gewölbte Dreieck wird in vier geteilt. Die neuen Ecken liegen auf den Kanten und stehen
 * ab, wie die Normalen an deren Enden es verlangen (Hälfte einer Kurve durch beide, „PN-Dreieck“): Aus dem Neuneck des
 * Kopfs wird ein rundes Achtzehneck, aus dem sechseckigen Ärmel ein Zylinder. Gerechnet wird das erst in der fertigen Haltung
 * (gelenkig), deshalb reißt an keinem Gelenk etwas auf. Ebene Flächen (Taschen, Augen) bleiben, wie sie sind.
 * eigen: so viele Ecken hat das Teil selbst, n: samt den neuen. kanten: je neuer Ecke ihre beiden Enden und die Ecke, deren
 * Ort sie übernimmt (sie selbst, wenn sie ihn ausrechnet): An einer Farbgrenze oder einem Knick liegen mehrere Ecken
 * übereinander und wölben sich nur gemeinsam, sonst klaffte dort ein Spalt.
 */
function rundung(t) {
  const { p, nn, i: alt, flach, zuege, fuss, n } = t;
  const m = alt.length;
  const folgt = (e) => (e % 3 === 2 ? e - 2 : e + 1); // die nächste Ecke im selben Dreieck
  // Ecken am selben Ort (und Gelenk): ort ist die erste von ihnen
  const ort = new Uint16Array(n);
  const lage = new Float32Array(n * 3); // im geraden Stand
  const fein = Int32Array.from(p, (v) => Math.round(v * 1e5));
  for (const [g, von, bis] of zuege) {
    for (let e = von; e < bis; e++) {
      const k = e * 3;
      let o = von;
      while (o < e && (fein[o * 3] !== fein[k] || fein[o * 3 + 1] !== fein[k + 1] || fein[o * 3 + 2] !== fein[k + 2])) o++;
      ort[e] = o;
      for (let a = 0; a < 3; a++) lage[k + a] = p[k + a] + fuss[g][a];
    }
  }
  /** Nummer der Strecke zwischen a und b in liste, in der Reihenfolge, in der sie kommen. */
  const nummer = (liste, a, b) => {
    const key = a < b ? a * n + b : b * n + a;
    let nr = liste.get(key);
    if (nr === undefined) liste.set(key, (nr = liste.size));
    return nr;
  };
  // Welche Dreiecke geteilt werden: die gewölbten, und was an ein geteiltes grenzt, teilt sich mit. kante: je Ecke eines
  // Dreiecks die Nummer der Kante, die dort beginnt
  const kanten = new Map();
  const kante = new Uint16Array(m);
  for (let e = 0; e < m; e++) kante[e] = nummer(kanten, ort[alt[e]], ort[alt[folgt(e)]]);
  const punkt = (a, b) => nn[a * 3] * nn[b * 3] + nn[a * 3 + 1] * nn[b * 3 + 1] + nn[a * 3 + 2] * nn[b * 3 + 2];
  const gewoelbt = (a, b, c) => !flach[a] && Math.min(punkt(a, b), punkt(b, c), punkt(a, c)) <= 0.9998;
  const geteilt = new Uint8Array(m); // je Kante
  const teilt = new Uint8Array(m / 3); // je Dreieck
  for (let mehr = true, erst = true; mehr; erst = false) {
    mehr = false;
    for (let d = 0, e = 0; e < m; d++, e += 3) {
      if (teilt[d] || !(geteilt[kante[e]] || geteilt[kante[e + 1]] || geteilt[kante[e + 2]] || (erst && gewoelbt(alt[e], alt[e + 1], alt[e + 2])))) continue;
      geteilt[kante[e]] = geteilt[kante[e + 1]] = geteilt[kante[e + 2]] = teilt[d] = 1;
      mehr = true;
    }
  }
  // Je Kante so viele neue Ecken, wie es dort Farben und Normalen gibt; den Ort gibt die vor, die am weitesten absteht (weit)
  const neu = [];
  const strecken = new Map();
  const mitte = new Uint16Array(m); // je Ecke eines Dreiecks die neue auf der Kante, die dort beginnt
  const weit = [];
  for (let e = 0; e < m; e++) {
    if (!teilt[Math.floor(e / 3)]) continue;
    const u = alt[e];
    const v = alt[folgt(e)];
    mitte[e] = nummer(strecken, u, v);
    if (mitte[e] < neu.length) continue;
    const [i, k] = [u * 3, v * 3];
    const [dx, dy, dz] = [lage[k] - lage[i], lage[k + 1] - lage[i + 1], lage[k + 2] - lage[i + 2]];
    const au = dx * nn[i] + dy * nn[i + 1] + dz * nn[i + 2];
    const av = dx * nn[k] + dy * nn[k + 1] + dz * nn[k + 2];
    const absteht = Math.hypot(av * nn[k] - au * nn[i], av * nn[k + 1] - au * nn[i + 1], av * nn[k + 2] - au * nn[i + 2]);
    const q = { u, v, k: kante[e], absteht, nr: 0 };
    neu.push(q);
    if (!(weit[q.k]?.absteht >= absteht)) weit[q.k] = q;
  }
  // (zuerst die, die ihren Ort selbst ausrechnen)
  let nr = n;
  for (const selbst of [true, false]) for (const q of neu) if ((weit[q.k] === q) === selbst) q.nr = nr++;
  const i = [];
  for (let d = 0, e = 0; e < m; d++, e += 3) {
    const [a, b, c] = [alt[e], alt[e + 1], alt[e + 2]];
    if (!teilt[d]) i.push(a, b, c);
    else {
      const [ab, bc, ca] = [neu[mitte[e]].nr, neu[mitte[e + 1]].nr, neu[mitte[e + 2]].nr];
      i.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
  }
  const laenger = (feld) => {
    const q = new feld.constructor(nr);
    q.set(feld);
    return q;
  };
  const r = { ...t, eigen: n, n: nr, i: Uint16Array.from(i), kanten: new Uint16Array(neu.length * 3), f: laenger(t.f), k: laenger(t.k), y: laenger(t.y), flach: laenger(flach) };
  for (const { u, v, k, nr: e } of neu) {
    r.kanten.set([u, v, weit[k].nr], (e - n) * 3);
    r.f[e] = t.f[u];
    r.flach[e] = flach[u];
    r.k[e] = (t.k[u] + t.k[v]) / 2;
    r.y[e] = (t.y[u] + t.y[v]) / 2;
  }
  return r;
}

/** Drehmatrix (Zeilen) R = Ry · Rx · Rz nach B ab Platz o: erst kippen (z), dann nicken (x), dann drehen (y). */
export function dreh(B, o, x, y, z) {
  const cx = Math.cos(x);
  const sx = Math.sin(x);
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cz = Math.cos(z);
  const sz = Math.sin(z);
  B[o] = cy * cz + sy * sx * sz;
  B[o + 1] = sy * sx * cz - cy * sz;
  B[o + 2] = sy * cx;
  B[o + 3] = cx * sz;
  B[o + 4] = cx * cz;
  B[o + 5] = -sx;
  B[o + 6] = cy * sx * sz - sy * cz;
  B[o + 7] = sy * sz + cy * sx * cz;
  B[o + 8] = cy * cx;
  return B;
}
const norm = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((q) => q / l);
};
const mal = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];

const grad = (...a) => a.map((v) => v * D);
// Teilung rundum (Grad, 0 = vorn). Kopf und Haare teilen sich eine: So liegt die Frisur überall gleich weit auf dem Kopf.
const KOPF = grad(0, 38, 76, 114, 157, 203, 246, 284, 322);
const KOPF_FERN = grad(0, 60, 120, 180, 240, 300);
// Rumpf: vorn ein schmales Feld (die offene Jacke, der Latz), hinten ein breites
const misch = (a, b, t) => a + (b - a) * t;
/** Wo der Ring am Schoß zwischen Hüfte (0) und Rocksaum (1) liegt. */
export const SCHOSS = 0.36;
const RUMPF = grad(-17, 17, 58, 105, 152, 208, 255, 302);
const RUMPF_FERN = grad(-28, 28, 105, 180, 255);

/** Maße einer Figur mit diesem Steckbrief: die des Grundkörpers, dazu die Form des Rumpfs (Frau, Mann, Kind, Bauch). */
export function koerper(look) {
  const s = look.s ?? 1;
  const st = look.statur ?? 1;
  const M = masse(s, st);
  const w = st * (M.H / 1.6);
  const span = M.yS - M.hipY;
  const frau = look.art === 'f';
  const kind = s < 0.9;
  const bauch = look.bauch ?? 0;
  // Ringe des Rumpfs [quer, tief]: Hüfte, Taille, Brust, Schulter, Kragen
  const R = kind
    ? { huefte: [0.166, 0.128], taille: [0.158, 0.122], brust: [0.166, 0.12], schulter: [0.146, 0.1], kragen: [0.082, 0.074] }
    : frau
      ? { huefte: [0.18, 0.126], taille: [0.137, 0.1], brust: [0.163, 0.122], schulter: [0.142, 0.096], kragen: [0.074, 0.068] }
      : { huefte: [0.17, 0.12], taille: [0.16, 0.11], brust: [0.184, 0.126], schulter: [0.166, 0.106], kragen: [0.086, 0.078] };
  const ring = (k, bx = 0, bz = 0) => [R[k][0] * w * (1 + bx * bauch), R[k][1] * w * (1 + bz * bauch)];
  // Rock, Kleid und Mantel: der Saum, lang = so weit unter der Hüfte, rx und rz = so weit; hx, hz und hy = der Ring an der
  // Hüfte, mx und mz = der am Schoß dazwischen
  const mantel = look.oben === 'mantel';
  const huefte = ring('huefte', 0.08, 0.2);
  const weit = mantel ? 1.12 : look.eng ? 1.05 : 1.34;
  const saum = look.unten === 'rock' || look.oben === 'kleid' || mantel
    ? { lang: ((look.rockLang ?? (mantel ? 0.52 : 0.9)) * M.bein) / 2, rx: huefte[0] * weit, rz: huefte[1] * (weit + 0.1), hx: huefte[0] * (mantel ? 1.113 : 1.06), hz: huefte[1] * (mantel ? 1.134 : 1.08), hy: span * 0.04, mx: 0, mz: 0 }
    : null;
  if (saum) [saum.mx, saum.mz] = [misch(saum.hx, saum.rx, SCHOSS), misch(saum.hz, saum.rz, SCHOSS)];
  // Sonst endet das Oberteil knapp unter der Hüfte (tief), sein Saum gibt beim Gehen den Oberschenkeln nach (haltung.js)
  const o = look.oben;
  const tief = saum ? -0.03 : o === 'jacke' || o === 'weste' ? 0.045 : o === 'hoodie' || o === 'pulli' ? 0.032 : 0.02;
  return {
    ...M, w, span, frau, kind, bauch, look, saum, tief: tief * s - span * 0.02,
    hipX: M.hipX * 0.92,
    L1: M.bein / 2,
    A1: M.arm / 2,
    yTaille: M.hipY + span * (frau ? 0.42 : 0.36),
    yBrust: M.hipY + span * 0.74,
    yKragen: M.yN,
    schulterX: (frau ? 0.158 : kind ? 0.152 : 0.174) * w,
    // so weit reicht der Schuh vor und hinter den Knöchel (schuh)
    spitze: 1.585 * M.schuh,
    ferse: 0.735 * M.schuh,
    R: { huefte, taille: ring('taille', 0.16, 0.42), brust: ring('brust', 0.05, 0.12), schulter: ring('schulter'), kragen: ring('kragen') },
    kopfY: M.hals + M.hr * 0.94, // Kopfmitte über dem Halsansatz
  };
}

/** Ein Arm allein, hängt am Gelenk oaL (Ort fuss): für jemanden, dessen Arme jemand anders bewegt (people.js armGeometries). */
export function armNetz(look) {
  const K = koerper(look);
  const N = new Netz(stand(K));
  arm(N, K, 1, 0, J.oaL, J.ebL, J.uaL);
  return { teil: N.fertig(), fuss: N.fuss[J.oaL] };
}

/** Lage der Gelenke im geraden Stand. */
function stand(K) {
  const g = Array.from({ length: GELENKE }, () => [0, 0, 0]);
  g[J.becken] = [0, K.hipY, 0];
  g[J.brust] = [0, K.yTaille, 0];
  g[J.kopf] = [0, K.yN, 0];
  for (const [sx, oa, eb, ua, os, kn, us, fu] of [[1, J.oaL, J.ebL, J.uaL, J.osL, J.knL, J.usL, J.fuL], [-1, J.oaR, J.ebR, J.uaR, J.osR, J.knR, J.usR, J.fuR]]) {
    g[oa] = [sx * K.schulterX, K.yS, 0];
    g[eb] = [sx * K.schulterX, K.yS - K.A1, 0];
    g[ua] = g[eb];
    g[os] = [sx * K.hipX, K.hipY, 0];
    g[kn] = [sx * K.hipX, K.hipY - K.L1, 0];
    g[us] = g[kn];
    g[fu] = [sx * K.hipX, K.ANK, 0];
  }
  // was an der Hand hängt oder in ihr steckt (nur für die Höhe: unten am Boden ist alles etwas dunkler)
  for (const [b, y] of [[J.tasche, 0.7], [J.stock, 0.8], [J.schirm, 1.1], [J.dach, 1.96], [J.telefon, 1.1], [J.ballon, 0.8], [J.leine, 0.7]]) g[b] = [0, y * K.H / 1.68, 0];
  return g;
}

// Eine Figur besteht aus vier Teilen: Beine, Rumpf mit Armen, Kopf, Zubehör. Jeder Teil hängt nur an den genannten Angaben
// des Steckbriefs und wird einmal gebaut: So kleidet sich eine ganze Stadt aus ein paar Dutzend Teilen verschieden an.
const MASSE = ['s', 'statur', 'art', 'bauch'];
const TEILE = {
  beine: { bau: beine, von: [...MASSE, 'oben', 'unten', 'schuh', 'rockLang', 'eng', 'weit'] },
  rumpf: { bau: (N, K, nah) => (rumpf(N, K, nah), arme(N, K, nah)), von: [...MASSE, 'oben', 'unten', 'aermel', 'handschuh', 'arme', 'rockLang', 'eng'] },
  kopf: { bau: kopf, von: ['s', 'haar', 'hut', 'bart', 'brille', 'braue', 'bommel'] },
  zubehoer: { bau: zubehoer, von: [...MASSE, 'schal', 'rucksack', 'umhaenge', 'schuerze', 'guertel', 'stern', 'tasche', 'stock', 'schirm', 'telefon', 'gitarre', 'ballon'] },
  hund: { bau: hund, von: ['hund'] },
};
/** Dieselbe Figur für weit weg (lod 3): ein Drittel der Dreiecke, ohne Gesicht und Finger. */
const TEILE_WEIT = {
  koerperWeit: { bau: koerperWeit, von: [...MASSE, 'oben', 'unten', 'aermel', 'handschuh', 'rockLang', 'eng', 'weit', 'schuerze'] },
  kopfWeit: { bau: kopfWeit, von: ['s', 'haar', 'hut'] },
  dabeiWeit: { bau: dabeiWeit, von: [...MASSE, 'rucksack', 'tasche', 'schirm', 'ballon'] },
  hund: TEILE.hund,
};
// (höchstens MERKEN Teile: Eine lange Fahrt sieht Tausende Menschen. Wer steht, hält seine Teile selbst fest)
const FERTIG = new Map();
const MERKEN = 1200;
/** Wie genau die Bauteile bauen (nah), je Form: 0 sparsam, 1 voll, 2 so, dass alles auf dem runden Kopf aufliegt. */
const STUFE = [1, 0, 2, 0];
/** Steckbrief so, dass ein Teil nur die Angaben sieht, an denen er hängen darf (von). */
const auszug = (look, von) => Object.fromEntries(von.filter((k) => look[k] !== undefined).map((k) => [k, look[k]]));
/**
 * Die Netze einer Figur (Netz.fertig, geteilt von allen, die gleich aussehen) und ihre Maße K. look: { s, statur, art ('m',
 * 'f'), bauch, haar, hut, bart, brille, oben, aermel, unten, schuh, schal, rucksack, umhaenge, tasche, stock, hund, schirm … }
 * (garderobe.js), lod 0 nah, 1 fern, 2 rund (für die paar Leute direkt neben dem Wagen, siehe rundung), 3 weit weg (ab 60 m,
 * dort ist ein Mensch keine 30 Bildpunkte hoch). Welche Farbe in welchem Fach steht, gehört nicht dazu (FACH).
 */
export function figurNetz(look, lod = 0) {
  const gen = figurRaten(look, lod);
  let r = gen.next();
  while (!r.done) r = gen.next();
  return r.value;
}
/** figurNetz in Teilen: nach jedem Körperteil, das es noch nicht gab, darf das Bild weiterlaufen. */
export function* figurRaten(look, lod = 0) {
  const teile = [];
  for (const [name, { bau, von }] of Object.entries(lod === 3 ? TEILE_WEIT : TEILE)) {
    if (name === 'hund' && !look.hund) continue;
    const q = auszug(look, von);
    const steckbrief = JSON.stringify(q);
    let t = FERTIG.get(name + lod + steckbrief);
    if (!t) {
      // (rund: Nur der Kopf ist dafür anders gebaut, alles Übrige ist das volle Teil mit geteilten Dreiecken)
      if (lod === 2 && name !== 'kopf') t = FERTIG.get(`${name}0${steckbrief}`);
      if (!t) {
        const K = koerper(q);
        const N = new Netz(stand(K));
        bau(N, K, STUFE[lod]);
        t = N.fertig();
        if (lod === 2) yield;
      }
      if (lod === 2) t = rundung(t);
      if (FERTIG.size >= MERKEN) for (const alt of [...FERTIG.keys()].slice(0, MERKEN / 4)) FERTIG.delete(alt);
      FERTIG.set(name + lod + steckbrief, t);
      yield;
    }
    if (t.n) teile.push(t);
  }
  return { teile, K: koerper(look), n: teile.reduce((a, t) => a + t.n, 0), ecken: teile.reduce((a, t) => a + t.i.length, 0) };
}

function beine(N, K, nah) {
  const { look, s, R, L1 } = K;
  const mantel = look.oben === 'mantel';
  const rock = K.saum && !mantel;
  const kurz = look.unten === 'shorts';
  const seg = nah ? 6 : 4;
  const wi = rund(seg, nah ? 0 : TAU / 8);
  const stiefel = nah && look.schuh === 'stiefel'; // (von weitem reicht die Hose bis zum Schuh)
  // Becken: Hüfte und Bund, unten eine flache Spitze als Schritt (unter Rock und Kleid entfällt es). Vorn liegt es ein Stück
  // hinter den Beinen, hinten ist es voll. Unter dem Saum des Oberteils liegt ein weicher Schatten (k)
  if (!rock) {
    N.rohr([
      { b: J.becken, y: -K.span * 0.1, rx: K.hipX + K.oberschenkel * 0.8, rz: K.oberschenkel * 0.86, z: -0.2 * K.oberschenkel, k: 0.92 },
      { b: J.becken, y: K.span * 0.12, rx: R.huefte[0] * 0.88, rz: R.huefte[1] * 0.86, k: 0.8 },
    ], nah ? RUMPF : RUMPF_FERN, F.hose, { unten: 0.06 * s });
  }
  for (const [sx, os, kn, us, fu] of [[1, J.osL, J.knL, J.usL, J.fuL], [-1, J.osR, J.knR, J.usR, J.fuR]]) {
    const dick = K.kind ? 1.05 : K.frau ? 0.96 : 1;
    const ob = [K.oberschenkel * dick, K.oberschenkel * 1.06 * dick];
    const saum = (look.weit ?? 1.12) * K.knoechel;
    if (rock || kurz) {
      // Rock und kurze Hose: das Bein ab ein Stück über dem Knie (Haut oder Strumpf). Der oberste Ring geht mit dem
      // Oberschenkel, am Unterschenkel stach er bei gebeugtem Knie vorn durch den Rock
      const wade = [
        { b: os, y: -L1 + 0.135 * s, rx: K.knie * 0.88, rz: K.knie * 0.92 },
        { b: kn, y: 0, rx: K.knie * 0.8, rz: K.knie * 0.88 },
        { b: us, y: -L1 * 0.4, rx: K.knie * 0.74, rz: K.knie * 0.84, z: -0.008 * s },
        { b: us, y: -L1 + (stiefel ? 0.03 : -0.012) * s, rx: K.knoechel * 0.72, rz: K.knoechel * 0.78 },
      ];
      if (!nah) wade.splice(1, 2);
      N.rohr(wade, wi, F.bein);
      if (kurz) {
        N.rohr([
          { b: os, y: -0.01 * s, rx: ob[0] * 0.93, rz: ob[1] * 0.94 },
          { b: os, y: -L1 + 0.05 * s, rx: K.knie * 1.2, rz: K.knie * 1.26 },
        ], wi, F.hose);
      }
    } else {
      const bein = [
        { b: os, y: mantel ? -L1 * 0.3 : -0.01 * s, rx: ob[0] * (nah ? 0.93 : 0.84), rz: ob[1] * (nah ? 0.94 : 0.86) },
        { b: kn, y: 0, rx: K.knie * 0.98, rz: K.knie * 1.04, z: 0.004 * s },
        { b: us, y: -L1 + (stiefel ? 0.07 : -0.022) * s, rx: stiefel ? K.knoechel * 0.98 : saum, rz: (stiefel ? K.knoechel : saum) * 1.08 },
      ];
      N.rohr(bein, wi, F.hose);
    }
    schuh(N, K, fu, sx, nah);
    if (stiefel) {
      N.rohr([
        { b: us, y: -L1 + 0.115 * s, rx: K.knoechel * 1.16, rz: K.knoechel * 1.26 },
        { b: us, y: -L1 - 0.02 * s, rx: K.knoechel * 1.0, rz: K.knoechel * 1.12 },
      ], rund(6), F.schuh, {});
    }
  }
  if (!K.saum) return;
  // Rock, Kleid und Mantel: ein Mantel um die Oberschenkel, unten am Gelenk 'rock' (es folgt den Knien)
  const f = look.unten === 'rock' ? F.hose : F.oben;
  N.fuss[J.rock] = [0, K.hipY - K.saum.lang, 0];
  N.fuss[J.schoss] = [0, K.hipY + misch(K.saum.hy, -K.saum.lang, SCHOSS), 0];
  const d = mantel ? 1.05 : 1;
  N.rohr([
    { b: J.rock, y: 0, rx: K.saum.rx, rz: K.saum.rz, k: 0.93 },
    // (der Schoß: im Stehen liegt dieser Ring auf der geraden Linie, wer sitzt, der sitzt auf ihm)
    ...(nah ? [{ b: J.schoss, y: 0, rx: K.saum.mx, rz: K.saum.mz, k: 0.96 }] : []),
    { b: J.becken, y: K.saum.hy, rx: K.saum.hx, rz: K.saum.hz, k: 0.98 },
    ueberRock(look)
      ? { b: J.becken, y: 0.075 * s, rx: R.huefte[0] * 0.8, rz: R.huefte[1] * 0.8 }
      : { b: J.becken, y: K.yTaille - K.hipY + 0.012 * s, rx: R.taille[0] * (look.unten === 'rock' ? 1.075 : 1.03) * d, rz: R.taille[1] * (look.unten === 'rock' ? 1.085 : 1.04) * d, z: K.bauch * 0.03 * s },
  ], nah ? RUMPF : RUMPF_FERN, (i, j) => (mantel && j === 0 ? F.zweit : f));
  saumZu(N, K, nah ? RUMPF : RUMPF_FERN, f, nah);
}

/** Der Rock ist von unten zu (im Sitzen sieht man von vorn hinein), im Schatten. */
function saumZu(N, K, wi, f, nah) {
  const e = wi.map((a) => N.ecke(J.rock, Math.sin(a) * K.saum.rx, 0, Math.cos(a) * K.saum.rz, 0, -1, 0, f, 0.42));
  if (nah) {
    const m = N.ecke(J.rock, 0, 0.05 * K.s, 0, 0, -1, 0, f, 0.3);
    e.forEach((q, i) => N.drei(q, e[(i + 1) % e.length], m));
  } else for (let i = 2; i < e.length; i++) N.drei(e[0], e[i - 1], e[i]);
}

/** Hängt das Oberteil über dem Rock (Pullover, Jacke), statt darin zu stecken? */
const ueberRock = (look) => look.unten === 'rock' && /^(pulli|hoodie|jacke|weste)$/.test(look.oben);

function schuh(N, K, b, sx, nah) {
  const { look } = K;
  const q = K.schuh / 0.079; // Maßstab: Schuh eines Erwachsenen
  const y0 = -K.ANK;
  if (!nah) {
    const e = [[-0.036, -0.055], [0.036, -0.055], [0.04, 0.08], [0, 0.128], [-0.04, 0.08]].map(([x, z]) => N.ecke(b, x * q, y0, z * q, x, 0.2, z, F.schuh, 0.95));
    const t = N.ecke(b, 0, y0 + 0.085 * q, -0.012 * q, 0, 1, 0, F.schuh);
    e.forEach((v, i) => N.drei(v, e[(i + 1) % e.length], t));
    // (hebt sich die Ferse, sieht man von hinten die Sohle)
    const u = [e[0], e[1], e[3]].map((v) => N.ecke(b, N.p[v * 3], y0, N.p[v * 3 + 2], 0, -1, 0, F.schuh, 0.6));
    N.drei(...u);
    return;
  }
  // Umriss der Sohle: Ferse, Ballen, Spitze (leicht nach innen)
  const um = [[-0.03, -0.06], [0.03, -0.06], [0.043, 0.045], [0.026 - 0.006 * sx, 0.122], [-0.026 - 0.006 * sx, 0.122], [-0.043, 0.045]];
  const hoch = [0.078, 0.078, 0.066, 0.036, 0.036, 0.066];
  const innen = [[-0.026, -0.05], [0.026, -0.05], [0.032, 0.02], [0.019, 0.096], [-0.019, 0.096], [-0.032, 0.02]];
  const sohle = look.schuh !== 'schuh' ? 0.024 : 0.014;
  const reihe = (pts, y, f, dy, k = 1) => pts.map(([x, z], i) => N.ecke(b, x * q, y0 + (typeof y === 'number' ? y : y[i]) * q, z * q, x / 0.04, dy, z / 0.1, f, k));
  const band = (A, B) => A.forEach((_, i) => N.vier(A[i], A[(i + 1) % 6], B[(i + 1) % 6], B[i]));
  band(reihe(um, 0, F.sohle, 0), reihe(um, sohle, F.sohle, 0));
  const o1 = reihe(um, sohle, F.schuh, 0.25, 0.96);
  const o2 = reihe(innen, hoch, F.schuh, 0.9);
  band(o1, o2);
  N.vier(o2[1], o2[2], o2[5], o2[0]);
  N.vier(o2[2], o2[3], o2[4], o2[5]);
  // Unterseite: beim Abrollen sieht man von hinten darunter
  const u = um.map(([x, z]) => N.ecke(b, x * q, y0, z * q, 0, -1, 0, F.sohle, 0.75));
  N.vier(u[0], u[1], u[2], u[5]);
  N.vier(u[5], u[2], u[3], u[4]);
}

function rumpf(N, K, nah) {
  const { look, s, R } = K;
  const wi = nah ? RUMPF : RUMPF_FERN;
  const b = J.brust;
  const y = (v) => v - K.yTaille; // Höhe über dem Boden → Koordinate am Gelenk 'brust'
  const o = look.oben;
  const jacke = o === 'jacke' || o === 'mantel' || o === 'weste';
  const locker = o === 'hoodie' || o === 'pulli';
  const rock = !!K.saum;
  const dick = jacke ? 1.05 : locker ? 1.02 : 1;
  const X = (k, f = 1) => ({ rx: R[k][0] * dick * f, rz: R[k][1] * dick * f });
  // Oberteil von unten nach oben: Saum über dem Hosenbund (unter Rock und Mantel verschwindet er darin), Taille, Brust,
  // Schulter, Kragen
  // (Pullover und Jacke hängen über dem Rock, Bluse und T-Shirt stecken darin: Sonst lägen beide Stoffe gleich weit außen, und
  // der eine schaute in Zacken durch den anderen)
  const drueber = ueberRock(look);
  if (!rock) N.fuss[J.rock] = [0, K.hipY - K.tief, 0];
  const vorn = K.frau ? 0.014 * s : 0;
  const ringe = [
    rock
      ? { b: J.becken, y: drueber ? 0.012 * s : -K.tief, ...X('huefte', drueber ? 1.13 : 0.86), k: 0.95 }
      : { b: J.rock, y: 0, ...X('huefte', (locker ? 1.05 : 1.06) * (K.kind ? 1.05 : 1)), k: 0.95 },
    { b, y: 0, ...X('taille', drueber ? 1.12 : locker ? 1.06 : 1), z: K.bauch * 0.03 * s },
    { b, y: y(K.yBrust), ...X('brust'), z: vorn + K.bauch * 0.008 * s, k: 1.01 },
    { b, y: y(K.yS + (K.yN - K.yS) * 0.34), ...X('schulter'), k: 1.03 },
    { b, y: y(K.yN), rx: R.kragen[0] * (jacke ? 1.1 : 1), rz: R.kragen[1] * (jacke ? 1.1 : 1) },
  ];
  if (!nah) ringe.splice(3, 1);
  const n = ringe.length;
  // Vorn das schmale Feld: offene Jacke (was darunter getragen wird), beim geschlossenen Mantel die Knopfleiste
  const fach = (i, j) => {
    if (jacke && j === 0 && i < n - 1) return F.zweit;
    if (o === 'latz' && (i < n - 3 || (i === n - 3 && (j < 2 || j === 7)))) return F.hose;
    if (o === 'streifen' && i === n - 3) return F.zweit;
    return F.oben;
  };
  N.rohr(ringe, wi, fach, { oben: nah ? 0.012 * s : 0, fOben: jacke || o === 'hemd' ? F.zweit : F.oben });
  const yk = y(K.yN);
  const [kx, kz] = R.kragen;
  // Hals
  N.rohr([
    { b, y: yk - 0.02 * s, rx: kx * 0.64, rz: kz * 0.7, k: 0.8 },
    { b: J.kopf, y: K.kopfY - K.hr * 0.66, rx: kx * 0.58, rz: kz * 0.64, k: 0.9 },
  ], rund(nah ? 6 : 4), F.haut);
  if (!nah) return;
  if (o === 'hoodie') {
    // Kapuze im Nacken: ein Wulst, der zu den Schlüsselbeinen hin flach ausläuft
    const wk = grad(48, 92, 134, 180, 226, 268, 312);
    const voll = [0, 0.7, 1, 1, 1, 0.7, 0];
    const R3 = [[-0.075, 1.24, 1.42, -0.35, 0.9], [0.002, 1.62, 1.95, 0.35, 1], [0.042, 1.04, 1.12, 1, 0.86]].map(([dy, fx, fz, ny, k]) => wk.map((w, i) => {
      const t = voll[i];
      const [sn, cs] = [Math.sin(w), Math.cos(w)];
      const r = (f) => 1.1 + (f - 1.1) * t;
      return N.ecke(b, sn * kx * r(fx), yk - 0.012 * s + (dy + 0.012) * t * s, cs * kz * r(fz) - 0.016 * s * t, sn, ny, cs, F.oben, k);
    }));
    for (let i = 0; i < 2; i++) for (let j = 0; j < wk.length - 1; j++) N.vier(R3[i][j], R3[i][j + 1], R3[i + 1][j + 1], R3[i + 1][j]);
  } else if (jacke || o === 'hemd' || o === 'uniform') {
    // Umgelegter Kragen: innen am Hals, außen auf der Schulter, vorn zwei Spitzen
    const spitz = o === 'mantel' ? 0.13 : jacke ? 0.1 : 0.06;
    const wk = grad(13, 58, 120, 180, 240, 302, 347);
    const d = jacke ? 1.12 : 1.04;
    const f = o === 'hemd' ? F.zweit : F.oben;
    const inn = [];
    const aus = [];
    wk.forEach((w, i) => {
      const [sn, cs] = [Math.sin(w), Math.cos(w)];
      const ende = i === 0 || i === wk.length - 1;
      const innen = [sn * kx * d * 1.03, yk + (ende ? 0.006 : 0.03) * s, cs * kz * d * 1.03];
      const weit = ende ? 1.62 : 1.5;
      const aussen = [sn * kx * d * (ende ? 2.6 : weit), yk - (ende ? spitz : 0.026) * s, cs * kz * d * weit * (ende ? 1.08 : 1) + (ende ? 0.004 : 0)];
      inn.push(N.ecke(b, ...innen, sn, 0.9, cs, f, 1.04));
      aus.push(N.ecke(b, ...aussen, sn, 0.7, cs, f, 1.0));
    });
    for (let i = 0; i < wk.length - 1; i++) N.vier(inn[i], inn[i + 1], aus[i + 1], aus[i]);
  }
}

function arme(N, K, nah) {
  if (K.look.arme === false) return;
  arm(N, K, nah, 1, J.oaL, J.ebL, J.uaL);
  arm(N, K, nah, -1, J.oaR, J.ebR, J.uaR);
}
/** Ein Arm an seinen drei Gelenken, sx: +1 links, −1 rechts (0: spiegelgleich, armNetz). */
function arm(N, K, nah, sx, oa, ebg, ua) {
  const { look, A1 } = K;
  const wi = rund(nah ? 6 : 4, nah ? 0 : TAU / 8);
  const o = look.oben;
  const dick = o === 'jacke' || o === 'mantel' ? 1.1 : o === 'hoodie' || o === 'pulli' ? 1.04 : 0.98;
  const schmal = K.frau ? 0.88 : 1;
  const kurz = look.aermel === 'kurz';
  const aermel = o === 'weste' || o === 'latz' ? F.zweit : F.oben;
  const ob = K.oberarm * dick * schmal;
  const eb = K.ellbogen * dick * schmal;
  const hg = K.handgelenk * dick * schmal;
  const haut = schmal * 0.84;
  // Schulter: der oberste Ring steht schräg (innen höher), die Kuppe liegt im Rumpf. So läuft die Schulter rund aus
  const schulter = { b: oa, y: 0, rx: ob * 0.97, rz: ob * 1.04, kipp: -sx * 0.4 };
  const kuppe = { oben: ob * 0.72, xSpitze: -sx * ob * 0.34 };
  if (kurz) {
    N.rohr([
      { b: oa, y: -A1 * 0.62, rx: ob * 1.02, rz: ob * 1.1, k: 0.97 },
      schulter,
    ], wi, aermel, kuppe);
    N.rohr([
      { b: ua, y: -A1 + K.hand * 0.5, rx: K.handgelenk * haut * 0.94, rz: K.handgelenk * haut },
      { b: ebg, y: 0, rx: K.ellbogen * haut, rz: K.ellbogen * haut * 1.05 },
      { b: oa, y: -A1 * 0.52, rx: K.ellbogen * haut * 1.06, rz: K.ellbogen * haut * 1.12, k: 0.86 },
    ], wi, F.haut);
  } else {
    N.rohr([
      { b: ua, y: -A1 + K.hand * 0.78, rx: hg * 1.02, rz: hg * 1.1, k: 0.97 },
      { b: ebg, y: 0, rx: eb, rz: eb * 1.05 },
      schulter,
    ], wi, aermel, kuppe);
  }
  hand(N, K, ua, sx, nah);
}

/** Fäustling: flach, länger als breit, die Handfläche zum Körper, der Daumen liegt vorn an. */
function hand(N, K, b, sx, nah) {
  const h = K.hand * (K.frau ? 0.9 : 1);
  const y = -K.A1;
  const f = K.look.handschuh ? F.schal : F.haut;
  if (!nah) {
    N.kugel(b, [0, y, 0], [h * 0.75, h * 1.0, h * 0.85], f, { ws: 4, hs: 2 });
    return;
  }
  N.rohr([
    { b, y: y - h * 0.8, rx: h * 0.4, rz: h * 0.56, k: 0.96 },
    { b, y: y - h * 0.08, rx: h * 0.56, rz: h * 0.84 },
    { b, y: y + h * 1.1, rx: h * 0.42, rz: h * 0.5, k: 0.86 },
  ], rund(6), f, { unten: h * 0.2 });
  N.schlauch(b, [[-sx * h * 0.02, y + h * 0.3, h * 0.42], [-sx * h * 0.12, y - h * 0.18, h * 0.84]], [h * 0.26, h * 0.2], f, { n: 4, spitze: h * 0.22 });
}

// --- Kopf, Gesicht, Haare --------------------------------------------------------------------------------------------
/** Punkt auf dem Kopf (Koordinaten am Gelenk 'kopf'): Richtung az, Breite la (Grad), auf = Abstand (Anteil des Radius). */
const LAT = [-56, -22, 14, 48]; // Breiten der Ringe des Kopfs
const LAT_FERN = [-42, 14];
// Wangen etwas voller, zum Kinn schmaler
const wange = (la) => 1 + 0.035 * Math.exp(-(((la + 22) / 20) ** 2)) - 0.05 * Math.max(0, (-la - 40) / 50);
function amKopf(K, az, la, auf = 1) {
  const a = la * D;
  const c = Math.cos(a);
  const y = Math.sin(a);
  // (das Kinn ein wenig vor)
  const voll = wange(la);
  const r = K.hr * auf;
  const x = Math.sin(az) * c * voll;
  const z = Math.cos(az) * c * voll * 0.98 + (la < 0 ? 0.05 * (la / -60) : 0);
  return { p: [x * r, K.kopfY + y * r * 0.97, z * r], n: [x, y, z] };
}

function kopf(N, K, nah) {
  const { look } = K;
  const b = J.kopf;
  const wi = nah ? KOPF : KOPF_FERN;
  const lat = nah ? LAT : LAT_FERN;
  const e = lat.map((la) => wi.map((az) => {
    const q = amKopf(K, az, la);
    return N.ecke(b, ...q.p, ...q.n, F.haut, la < -40 ? 0.93 : 1);
  }));
  const pol = [-90, 90].map((la) => {
    const q = amKopf(K, 0, la);
    return N.ecke(b, 0, q.p[1], la < 0 ? 0.05 * K.hr : 0, 0, Math.sign(la), 0, F.haut, la < 0 ? 0.86 : 1);
  });
  const m = wi.length;
  for (let j = 0; j < m; j++) {
    const j1 = (j + 1) % m;
    N.drei(e[0][j], e[0][j1], pol[0]);
    N.drei(e.at(-1)[j], e.at(-1)[j1], pol[1]);
    for (let i = 0; i < lat.length - 1; i++) N.vier(e[i][j], e[i][j1], e[i + 1][j1], e[i + 1][j]);
  }
  K.fein = nah === 2;
  if (nah) gesicht(N, K);
  haare(N, K, nah);
  if (look.hut) HUETE[look.hut]?.(N, K, nah);
}

/**
 * Fläche dicht am Kopf bei az, la (Grad): Punkte [x, y] in ihrer Ebene (Anteil des Kopfradius). mitte: Farbe des
 * Mittelpunkts (Fächer), sonst liegt der Umriss allein; rund: Normalen wie die Haut darunter (für die weichen Wangen).
 * Auf dem runden Kopf (K.fein) liegt sie ein Stück weiter außen und folgt seiner Wölbung.
 */
function auflage(N, K, az, la, auf, f, pts, { mitte = null, k = 1, kippen = 0, rund: wieHaut = false, band = false } = {}) {
  const { fein } = K;
  if (fein && auf < 1.04) auf += 0.024;
  if (fein && mitte === null && !band && auf < 1.04) mitte = f;
  const { p, n } = amKopf(K, az * D, la, auf);
  const l = Math.hypot(...n);
  const w = n.map((v) => v / l);
  const u0 = [w[2], 0, -w[0]];
  const ul = Math.hypot(...u0);
  const u = u0.map((v) => v / ul);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const c = Math.cos(kippen);
  const s = Math.sin(kippen);
  const r = K.hr;
  const e = (x, y, ff) => {
    const X = (x * c - y * s) * r;
    const Y = (x * s + y * c) * r;
    // (am Rand folgt die Fläche der Rundung des Kopfs)
    const tief = wieHaut || (fein && auf < 1.04) ? (x * x + y * y) * (fein ? 0.5 : 0.42) * r : 0;
    const q = [0, 1, 2].map((i) => p[i] + u[i] * X + v[i] * Y - w[i] * tief);
    const nn = wieHaut ? [q[0], q[1] - K.kopfY, q[2]] : w;
    return N.ecke(J.kopf, ...q, ...nn, ff, k, !wieHaut);
  };
  const R = pts.map(([x, y]) => e(x, y, f));
  if (mitte !== null) {
    const m = e(0, 0, mitte);
    R.forEach((q, i) => N.drei(q, R[(i + 1) % R.length], m));
  } else if (band) {
    // Streifen zwischen zwei gleich langen Reihen (die Mundwinkel laufen spitz zu)
    const m = R.length / 2;
    for (let i = 0; i < m - 1; i++) N.vier(R[i], R[i + 1], R[m + i + 1], R[m + i]);
  } else for (let i = 1; i < R.length - 1; i++) N.drei(R[0], R[i], R[i + 1]);
}
const ellipse = (rx, ry, n, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + (i / n) * TAU) * rx, Math.sin(a0 + (i / n) * TAU) * ry]);
/** Lächeln: eine Sichel, in der Mitte am dicksten. */
const sichel = (breit, tief, dick, n = 4) => {
  const reihe = (f) => Array.from({ length: n + 1 }, (_, i) => {
    const x = (i / n) * 2 - 1;
    return [x * breit, tief * x * x - (1 - x * x) * f];
  });
  return [...reihe(0), ...reihe(dick)];
};

function gesicht(N, K) {
  const { look, kind, fein } = K;
  const oval = (rx, ry, n, a0) => ellipse(rx, ry, fein ? n * 2 : n, a0);
  for (const sx of [-1, 1]) {
    // Knopfaugen mit Glanzpunkt, die Braue darüber, weich auslaufende Wangen
    auflage(N, K, sx * 20.5, 3, 0.985, F.auge, oval(kind ? 0.16 : 0.145, kind ? 0.195 : 0.178, 8, TAU / 16));
    auflage(N, K, sx * 20.5 - 3.6, 7.4, 1.0, F.glanz, oval(0.05, 0.056, 5, 0.3));
    const schraeg = look.braue ?? 0.1;
    auflage(N, K, sx * 21, kind ? 24 : 22, 1.0, F.braue, [[-0.135, -0.02], [0.135, -0.02], [0.11, 0.028], [-0.11, 0.028]], { kippen: sx * -schraeg });
    auflage(N, K, sx * 38, -17, 1.0, F.haut, oval(0.21, 0.17, 6), { mitte: F.wange, rund: true });
    // Ohren (wo die Frisur sie frei lässt; am runden Kopf wölbt sich auch das Haar, dort liegen sie weiter außen)
    if (!FRISUR[look.haar ?? 'kurz'].ohrZu && look.hut !== 'helm') {
      const q = amKopf(K, sx * 93 * D, -4, fein ? 1.03 : 0.98).p;
      N.kugel(J.kopf, q, [K.hr * 0.1, K.hr * 0.19, K.hr * 0.14], F.haut, { ws: 4, hs: 2, a0: TAU / 8, k: 0.95 });
    }
  }
  // Näschen
  const n = amKopf(K, 0, -8, fein ? 1.01 : 0.99);
  N.kugel(J.kopf, n.p, [K.hr * 0.11, K.hr * 0.09, K.hr * 0.13], F.nase, { ws: 4, hs: 2, lat: [-40, 90] });
  if (look.bart !== 'voll') auflage(N, K, 0, -27, 0.995, F.mund, sichel(kind ? 0.17 : 0.19, 0.075, 0.062, fein ? 8 : 4), { band: true });
  if (look.brille) {
    // Brille: zwei Gläser mit dunklem Rand, ein Steg
    const g = look.brille === 'sonne';
    for (const sx of [-1, 1]) {
      auflage(N, K, sx * 21, 3, 1.05, g ? F.auge : F.dunkel, oval(0.232, 0.215, 8, TAU / 16));
      if (!g) {
        auflage(N, K, sx * 21, 3, 1.06, F.haut, oval(0.192, 0.176, 8, TAU / 16), { k: 1.1 });
        auflage(N, K, sx * 21, 3, 1.07, F.auge, oval(0.12, 0.14, 6));
      }
    }
    auflage(N, K, 0, 5, 1.06, F.dunkel, [[-0.15, -0.02], [0.15, -0.02], [0.15, 0.025], [-0.15, 0.025]]);
  }
}

/**
 * Schale um den Kopf: reihen[i](az in Grad) → [Radius, Höhe, nach vorn] als Anteil des Kopfradius (Höhe ab Kopfmitte).
 * da(i, j): Gibt es das Viereck über Reihe i ab Ecke j? (langes Haar lässt das Gesicht frei)
 */
function schale(N, K, wi, reihen, f, { oben = null, fOben = null, offen = false, ks = null, da = null, unterseite = false } = {}) {
  const b = J.kopf;
  const farbe = typeof f === 'function' ? f : () => f;
  const P = reihen.map((fn) => wi.map((a) => {
    let g = a / D;
    if (g > 180) g -= 360;
    const [r, y, dz = 0] = fn(g);
    return [Math.sin(a) * r * K.hr, K.kopfY + y * K.hr, (Math.cos(a) * r * 0.99 + dz) * K.hr];
  }));
  const m = wi.length;
  const Q = P.map((reihe, i) => reihe.map((p, j) => {
    // Normale aus den Nachbarn: längs (Reihen) und quer (Ringe)
    const j0 = (j - 1 + m) % m;
    const a = i > 0 && (!da || da(i - 1, j) || da(i - 1, j0)) ? P[i - 1][j] : p;
    const c = P[Math.min(P.length - 1, i + 1)][j];
    const l = (offen && j === 0) || (da && !da(i, j0)) ? p : reihe[j0];
    const r = (offen && j === m - 1) || (da && !da(i, j)) ? p : reihe[(j + 1) % m];
    const u = [r[0] - l[0], r[1] - l[1], r[2] - l[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    // (nach außen, vom Kopf weg)
    const innen = unterseite ? n[1] > 0 : n[0] * p[0] + n[1] * (p[1] - K.kopfY) * 0.5 + n[2] * p[2] < 0;
    const l2 = (innen ? -1 : 1) / (Math.hypot(...n) || 1);
    return n.map((q) => q * l2);
  }));
  const merk = new Map();
  const ecke = (i, j, ff) => {
    const key = (i * 32 + j) * 64 + ff;
    let e = merk.get(key);
    if (e === undefined) merk.set(key, (e = N.ecke(b, ...P[i][j], ...Q[i][j], ff, ks ? ks[i] : 1)));
    return e;
  };
  const t = offen ? m - 1 : m;
  // (wo eine Reihe auf der nächsten liegt, ist dazwischen nichts, am Übergang ein Dreieck)
  const eins = (i, j) => P[i][j].every((v, k) => v === P[i + 1][j][k]);
  const weit = (p, q) => Math.hypot(p[0] + q[0], p[2] + q[2]);
  for (let i = 0; i < P.length - 1; i++) {
    for (let j = 0; j < t; j++) {
      if (da && !da(i, j)) continue;
      const k = (j + 1) % m;
      const [zu, weg] = [eins(i, j), eins(i, k)];
      if (zu && weg) continue;
      const ff = farbe(i, j);
      const [u, v] = [ecke(i + 1, j, ff), ecke(i + 1, k, ff)];
      const [a, c] = [zu ? u : ecke(i, j, ff), weg ? v : ecke(i, k, ff)];
      // (geteilt wird entlang der Diagonale, die weiter außen liegt: Die andere schnitte in den Kopf)
      if (weit(P[i][j], P[i + 1][k]) > weit(P[i][k], P[i + 1][j]) - 1e-6) N.vier(a, c, v, u);
      else N.vier(c, v, u, a);
    }
  }
  if (oben !== null) {
    // Deckel: Wo die Schale oben überhängt (Hut), bekommt er eine eigene Kante
    const i = P.length - 1;
    const kante = Q[i][0][1] < 0.25;
    const spitze = new Map();
    const rand = new Map();
    for (let j = 0; j < t; j++) {
      const ff = fOben ?? farbe(i, j);
      if (!spitze.has(ff)) spitze.set(ff, N.ecke(b, 0, K.kopfY + oben[0] * K.hr, (oben[1] ?? 0) * K.hr, 0, 1, 0, ff, 1.04));
      const an = (jj) => {
        if (!kante) return ecke(i, jj, ff);
        const key = jj * 64 + ff;
        if (!rand.has(key)) rand.set(key, N.ecke(b, ...P[i][jj], P[i][jj][0] * 1.5, K.hr, P[i][jj][2] * 1.5, ff, 1.02));
        return rand.get(key);
      };
      N.drei(an(j), an((j + 1) % m), spitze.get(ff));
    }
  }
  return { P };
}
/** Radius einer runden Schale um den Kopf in der Höhe y (Anteil des Radius). */
const rk = (y) => Math.sqrt(Math.max(0, 1 - (y / 0.97) ** 2));
/** Radius des Kopfs selbst (ein Vieleck aus den Ringen LAT, in der runden Form der Bogen): So liegt ein Haaransatz überall gleich dicht an. */
const profil = (lat) => [[-0.97, 0], ...lat.map((la) => [Math.sin(la * D) * 0.97, Math.cos(la * D) * wange(la)]), [0.97, 0]];
const PROFIL = [profil(LAT), profil(LAT_FERN)];
const rp = (y, nah) => {
  if (nah === 2) return rk(y) * wange(Math.asin(Math.max(-1, Math.min(1, y / 0.97))) / D);
  const P = PROFIL[nah ? 0 : 1];
  for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (y - P[i - 1][0])) / (P[i][0] - P[i - 1][0]);
  return 0;
};
const OHR = Math.sin(14 * D) * 0.97; // Höhe des Kopfrings über den Ohren
const UNTER = Math.sin(-22 * D) * 0.97; // … und die des Rings darunter
const weich = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/**
 * Haaransatz (Höhe) rundum: vorn die Stirn, an der Seite vor dem Ohr, hinten der Nacken. Er liegt dort, wo der Hals beginnt:
 * Darüber sähe man von hinten nackte Haut, unter einer Mütze sähe das Haar aus wie eine Augenbinde. (Der einfache Kopf hat
 * unter LAT_FERN keine Seiten mehr.)
 */
const ansatz = (stirn, seite, nacken, nah = 1) => (g) => {
  const a = Math.abs(g);
  const tief = nah ? nacken : Math.max(nacken, Math.sin(LAT_FERN[0] * D) * 0.97);
  return a < 90 ? stirn + (seite - stirn) * weich(34, 78, a) : seite + (tief - seite) * weich(88, nah ? 142 : 175, a);
};
/**
 * So weit steht das Haar am Ansatz (Höhe y) vom Kopf ab: über der Stirn und im Nacken knapp, an der Schläfe und hinter dem Ohr
 * läuft es schräg über die Kanten des Kopfs hinweg.
 */
const saum = (g, y, nah, fuelle) => (Math.abs(g) < 30 ? 0.035 : !nah ? 0.1 : y < UNTER - 0.05 ? 0.02 : 0.07 + 0.12 * fuelle);
/**
 * Reihe zwischen Haaransatz und nächster Reihe darüber, auf dem Kopfring unter den Ohren: Dort hat der Kopf eine Kante, die
 * sonst durch das Haar im Nacken käme. Wo der Ansatz höher liegt, fällt sie mit ihm zusammen (schale zeichnet dort nichts).
 */
const nackenring = (rand, nah, auf) => (g) => {
  const [r, y] = rand(g);
  return y < UNTER - 0.05 ? [rp(UNTER, nah) + auf, UNTER] : [r, y];
};
/**
 * Frisur aus einer Schale: vom Haaransatz über die Fülle (Anteil des Radius) bis zum Scheitel. tolle: vorn aufgestellt,
 * scheitel: zur Seite gekämmt, welle: Locken am Umriss. lang: Das Haar fällt an den Seiten und hinten bis zur Höhe
 * lang.bis, ab dem Ohr (offen ist nur das Gesicht); lang.weit Abstand, lang.nach nach hinten, lang.spitz schmaler unten.
 */
const schopf = ({ stirn = 0.5, seite = 0.02, nacken = -0.72, fuelle = 0.1, oben = 0.13, tolle = 0, scheitel = 0, welle = 0, lang = null }) => (N, K, nah) => {
  const wi = nah ? KOPF : KOPF_FERN;
  const [ab, bis] = nah ? [2, 7] : [1, 5]; // so weit herum reicht langes Haar (Ecken von … bis)
  const m = wi.length;
  const kurz = ansatz(stirn, seite, nacken, nah);
  const rand = lang ? (g) => (Math.abs(g) < 59 ? stirn - 0.06 * weich(20, 38, Math.abs(g)) : 0.24) : kurz;
  const vorn = (g) => weich(75, 0, Math.abs(g));
  const seit = (g) => scheitel * Math.sin(g * D);
  const w = (g, k) => welle * Math.sin(g * D * (nah ? 4.5 : 3) + k);
  const y1 = (g) => (lang ? 0.52 : Math.max(rand(g) + 0.14, Math.max(-0.42, rand(g)) * 0.45 + 0.4));
  const y2 = 0.8;
  const reihen = [
    (g) => [lang && Math.abs(g) > 59 ? rk(rand(g)) + lang.weit * 0.9 : rp(rand(g), nah) + saum(g, rand(g), nah, fuelle), rand(g)],
    (g) => [rk(y1(g)) + fuelle + tolle * 0.9 * vorn(g) + seit(g) * 0.4 + w(g, 0), y1(g)],
  ];
  if (nah) reihen.push((g) => [rk(y2) + oben * 0.9 + tolle * 0.7 * vorn(g) + w(g, 1.6), y2 + oben * 0.45 + tolle * 0.75 * vorn(g) + seit(g)]);
  const ks = nah ? [0.88, 0.98, 1.03] : [0.9, 1];
  if (nah && !lang) {
    reihen.splice(1, 0, nackenring(reihen[0], nah, 0.055 + fuelle * 0.5));
    ks.unshift(0.84);
  }
  let von = 0;
  if (lang) {
    const { bis: tief, weit, nach = 0, spitz = 0 } = lang;
    const mitte = Math.min(-0.3, tief * 0.45);
    reihen.unshift(
      (g) => [0.84 + weit - spitz, tief + 0.14 * weich(125, 76, Math.abs(g)), -nach],
      (g) => [0.99 + weit + w(g, 0.8), mitte, -nach * 0.35],
    );
    ks.unshift(0.8, 0.9);
    von = 2;
  }
  const { P } = schale(N, K, wi, reihen, F.haar, {
    oben: [0.99 + oben, scheitel ? 0.05 : 0],
    ks,
    da: (i, j) => i >= von || (j >= ab && j < bis),
  });
  if (!lang) return;
  // Die Kante neben dem Gesicht: vom Rand des Haars an den Kopf zurück, sonst sähe man unter das Haar
  for (const j of [ab, bis]) {
    const sx = j === ab ? 1 : -1;
    const n = [-sx * 0.3, 0, 1];
    const A = [];
    const B = [];
    for (let i = 0; i <= von; i++) {
      const [x, y, z] = P[i][j];
      const h = (y - K.kopfY) / K.hr;
      const r = Math.max(0.4, rk(Math.max(-0.85, h))) * 0.94;
      A.push(N.ecke(J.kopf, x, y, z, ...n, F.haar, 0.86));
      B.push(N.ecke(J.kopf, sx * Math.sin(100 * D) * r * K.hr, y, Math.min(z, Math.cos(100 * D) * r * K.hr) - 0.01, ...n, F.haar, 0.62));
    }
    // … und weiter die Schläfe hinauf bis zur Stirn
    const vor = P[von][j === ab ? j - 1 : (j + 1) % m];
    const y = (vor[1] - K.kopfY) / K.hr;
    const a = wi[j === ab ? j - 1 : (j + 1) % m];
    A.push(N.ecke(J.kopf, ...vor, ...n, F.haar, 0.86));
    B.push(N.ecke(J.kopf, Math.sin(a) * rk(y) * 0.95 * K.hr, vor[1], Math.cos(a) * rk(y) * 0.95 * K.hr, ...n, F.haar, 0.7));
    for (let i = 0; i <= von; i++) N.vier(A[i], A[i + 1], B[i + 1], B[i]);
  }
};
/** Haarkranz um den kahlen Kopf, vorn offen. */
const kranz = (N, K, nah) => {
  const wi = nah ? KOPF.slice(2, 8) : KOPF_FERN.slice(1, 6);
  const tief = ansatz(0.02, 0.02, -0.7, nah);
  const oben = (g) => 0.36 + 0.08 * weich(80, 150, Math.abs(g));
  const rand = (g) => [rp(tief(g), nah) + (nah ? 0.025 : 0.05), tief(g)];
  schale(N, K, wi, [
    rand,
    ...(nah ? [nackenring(rand, nah, 0.07)] : []),
    () => [rp(OHR, nah) + 0.1, OHR],
    (g) => [rp(oben(g), nah) + (nah ? 0.035 : 0.07), oben(g)],
  ], F.haar, { offen: true, ks: nah ? [0.82, 0.88, 1, 1.02] : [0.86, 1, 1.02] });
};
/** Pferdeschwanz mit Haargummi, am Hinterkopf in der Höhe hoch: unter einem Hut tiefer, sonst stäche er hindurch. */
const zopf = (hoch, lang) => (N, K, nah) => {
  const h = K.hr;
  const [y, z] = [K.kopfY + hoch * h, -1.0 * h];
  N.kugel(J.kopf, [0, y, z], [h * 0.19, h * 0.19, h * 0.15], F.band, { ws: nah ? 5 : 4, hs: 2 });
  N.schlauch(J.kopf, [[0, y + 0.02 * h, z - 0.08 * h], [0, y - 0.18 * h, z - 0.34 * h], [0, y - lang * h, z - 0.36 * h]], [0.12 * h, [0.2 * h, 0.19 * h], [0.16 * h, 0.13 * h]], F.haar, { n: nah ? 5 : 4, spitze: 0.6 * lang * h });
};
const zoepfe = (N, K, nah) => {
  for (const sx of [-1, 1]) {
    const h = K.hr;
    const c = [sx * 0.98 * h, K.kopfY - 0.06 * h, -0.28 * h];
    N.kugel(J.kopf, c, [h * 0.15, h * 0.12, h * 0.15], F.band, { ws: 4, hs: 2 });
    N.kugel(J.kopf, [c[0] + sx * 0.12 * h, c[1] - 0.42 * h, c[2]], [h * 0.19, h * 0.42, h * 0.19], F.haar, { ws: nah ? 5 : 4, hs: 3 });
  }
};
const dutt = (N, K, nah) => N.kugel(J.kopf, [0, K.kopfY + 0.92 * K.hr, -0.5 * K.hr], [K.hr * 0.42, K.hr * 0.38, K.hr * 0.42], F.haar, { ws: nah ? 7 : 5, hs: 3, k: 1.02 });
/** Unter einem Hut sieht man nur den Rand der Haare: vom Ansatz bis unter die Krempe. */
const unterHut = (seite = 0, nacken = -0.72, fuelle = 0.06) => (N, K, nah) => {
  const rand = ansatz(0.44, seite, nacken, nah);
  const unten = (g) => [rp(rand(g), nah) + saum(g, rand(g), nah, fuelle), rand(g)];
  schale(N, K, nah ? KOPF : KOPF_FERN, [
    unten,
    ...(nah ? [nackenring(unten, nah, 0.055 + fuelle * 0.5)] : []),
    (g) => [rp(Math.max(OHR, rand(g)), nah) + (rand(g) < OHR ? fuelle : 0.036), Math.max(OHR, rand(g))],
    (g) => [rp(0.46, nah) + fuelle * 0.8, 0.46 + 0.01 * (Math.abs(g) < 40)],
  ], F.haar, { ks: nah ? [0.84, 0.88, 0.98, 1] : [0.88, 0.98, 1] });
};
const LANG = {
  lang: { bis: -1.7, weit: 0.12, nach: 0.2, spitz: 0.1 },
  wellen: { bis: -1.35, weit: 0.24, nach: 0.08 },
  bob: { bis: -0.8, weit: 0.17, nach: 0 },
};

/** Frisuren: teile, ohrZu (die Ohren liegen darunter), hut: was unter einem Hut davon bleibt. */
const FRISUR = {
  kurz: { teile: [schopf({ stirn: 0.52, scheitel: 0.05 })], hut: [unterHut()] },
  scheitel: { teile: [schopf({ stirn: 0.44, seite: -0.04, nacken: -0.71, fuelle: 0.13, oben: 0.17, scheitel: 0.1 })], hut: [unterHut(-0.05, -0.71, 0.08)] },
  tolle: { teile: [schopf({ stirn: 0.56, seite: 0.1, nacken: -0.67, fuelle: 0.06, oben: 0.15, tolle: 0.2 })], hut: [unterHut(0.08, -0.67)] },
  stoppel: { teile: [schopf({ stirn: 0.6, seite: 0.12, nacken: -0.65, fuelle: 0.06, oben: 0.05 })], hut: [unterHut(0.1, -0.65, 0.05)] },
  locken: { teile: [schopf({ stirn: 0.46, seite: -0.08, nacken: -0.7, fuelle: 0.18, oben: 0.2, welle: 0.05 })], hut: [unterHut(-0.05, -0.7, 0.13)] },
  afro: { teile: [schopf({ stirn: 0.46, seite: -0.3, nacken: -0.7, fuelle: 0.38, oben: 0.42, welle: 0.04 })], ohrZu: true, hut: [unterHut(-0.2, -0.7, 0.2)] },
  glatze: { teile: [kranz], hut: [kranz] },
  kahl: { teile: [], hut: [] },
  lang: { teile: [schopf({ stirn: 0.5, fuelle: 0.12, oben: 0.14, scheitel: 0.06, lang: LANG.lang })], ohrZu: true, hut: [schopf({ stirn: 0.44, fuelle: 0.04, oben: 0.02, lang: LANG.lang })] },
  wellen: { teile: [schopf({ stirn: 0.48, fuelle: 0.15, oben: 0.18, scheitel: -0.07, welle: 0.04, lang: LANG.wellen })], ohrZu: true, hut: [schopf({ stirn: 0.44, fuelle: 0.04, oben: 0.02, lang: LANG.wellen })] },
  bob: { teile: [schopf({ stirn: 0.38, fuelle: 0.13, oben: 0.14, lang: LANG.bob })], ohrZu: true, hut: [schopf({ stirn: 0.44, fuelle: 0.04, oben: 0.02, lang: LANG.bob })] },
  zopf: { teile: [schopf({ stirn: 0.55, seite: 0.05, nacken: -0.64, fuelle: 0.07, oben: 0.09 }), zopf(0.42, 0.8)], hut: [unterHut(0.02, -0.66), zopf(0.04, 0.64)] },
  zoepfe: { teile: [schopf({ stirn: 0.46, seite: -0.05, nacken: -0.68, fuelle: 0.09, oben: 0.11 }), zoepfe], hut: [unterHut(), zoepfe] },
  dutt: { teile: [schopf({ stirn: 0.52, seite: 0.0, nacken: -0.66, fuelle: 0.08, oben: 0.1 }), dutt], hut: [unterHut()] },
  bubi: { teile: [schopf({ stirn: 0.34, seite: -0.12, nacken: -0.7, fuelle: 0.12, oben: 0.14 })], ohrZu: true, hut: [unterHut(-0.1, -0.7, 0.09)] },
};
export const FRISUREN = Object.keys(FRISUR);

function haare(N, K, nah) {
  const { look } = K;
  const H = FRISUR[look.haar ?? 'kurz'];
  for (const teil of look.hut ? H.hut : H.teile) teil(N, K, nah);
  if (look.bart && nah) bart(N, K, look.bart);
}

function bart(N, K, art) {
  if (art === 'voll') {
    // Vollbart: eine Schale um Kinn und Wangen, unter dem Mund offen
    const wi = grad(-92, -64, -36, 0, 36, 64, 92);
    const e = [[-14, 1.03], [-34, 1.09], [-66, 1.13]].map(([la, auf], i) => wi.map((a) => {
      const vorn = Math.abs(a / D) < 40;
      const rand = Math.abs(a / D) > 80; // (vor dem Ohr läuft er an der Wange aus)
      const q = amKopf(K, a, i === 0 && vorn ? -31 : la, rand ? 0.97 : i === 0 ? 1.02 : auf);
      return N.ecke(J.kopf, ...q.p, ...q.n, F.haar, i === 2 ? 0.86 : 1);
    }));
    const q = amKopf(K, 0, -90, 1.12);
    const t = N.ecke(J.kopf, 0, q.p[1], 0.12 * K.hr, 0, -1, 0.3, F.haar, 0.8);
    for (let j = 0; j < wi.length - 1; j++) {
      for (let i = 0; i < 2; i++) N.vier(e[i][j], e[i][j + 1], e[i + 1][j + 1], e[i + 1][j]);
      N.drei(e[2][j], e[2][j + 1], t);
    }
    auflage(N, K, 0, -26, 1.03, F.mund, [[-0.13, 0.02], [0, -0.05], [0.13, 0.02]]);
  }
  // Schnauzer: zwei Bögen unter der Nase
  for (const sx of [-1, 1]) auflage(N, K, sx * 7, -17, 1.045, F.haar, [[-0.13, -0.06], [0.13, -0.06], [0.1, 0.055], [-0.1, 0.055]], { kippen: sx * -0.32 });
}

// --- Hüte ------------------------------------------------------------------------------------------------------------
const runde = (nah) => (nah ? KOPF : KOPF_FERN);
const kuppel = (N, K, nah, { y0 = 0.34, dick = 0.15, hoch = 1.18, f = F.hut, vor = 0 }) => {
  schale(N, K, runde(nah), [
    () => [rk(y0) + dick * 0.9, y0, vor],
    () => [rk(0.62) + dick * 1.05, 0.68, vor],
    ...(nah ? [() => [rk(0.86) + dick * 1.0, 0.98, vor]] : []),
  ], f, { oben: [hoch, vor], ks: nah ? [0.92, 1, 1.03] : [0.94, 1.02] });
};
/** Schirm einer Mütze: von der Stirn (Höhe y) nach vorn und unten, breit herum. */
const schirmchen = (N, K, f, { y = 0.38, lang = 0.55, tief = 0.2, breit = 60, r = 1.02 }) => {
  const h = K.hr;
  const rand = grad(-breit, -breit * 0.5, 0, breit * 0.5, breit);
  for (const [ny, k] of [[1, 1], [-1, 0.6]]) {
    const [A, B] = [0, 1].map((aus) => rand.map((a) => {
      const c = Math.cos((a / (breit * D)) * 1.35);
      const q = aus * lang * c;
      return N.ecke(J.kopf, Math.sin(a) * r * h, K.kopfY + (y - aus * tief * (0.45 + 0.55 * c)) * h, (Math.cos(a) * r + q) * h, Math.sin(a) * 0.5 * ny, ny, 0.45, f, k);
    }));
    for (let i = 0; i < 4; i++) N.vier(A[i], A[i + 1], B[i + 1], B[i]);
  }
};
const HUETE = {
  /** Strickmütze mit Umschlag und Bommel. */
  muetze(N, K, nah) {
    kuppel(N, K, nah, { y0: 0.4, dick: 0.14, hoch: 1.22 });
    schale(N, K, runde(nah), [
      () => [rk(0.3) + 0.1, 0.27],
      () => [rk(0.42) + 0.23, 0.36],
      ...(nah ? [() => [rk(0.5) + 0.2, 0.58]] : []),
      () => [rk(0.55) + 0.1, 0.62],
    ], F.hut2, { ks: nah ? [0.86, 1, 1.02, 1.0] : [0.86, 1, 1] });
    if (K.look.bommel !== false) N.kugel(J.kopf, [0, K.kopfY + 1.32 * K.hr, 0], [K.hr * 0.27, K.hr * 0.26, K.hr * 0.27], F.hut2, { ws: 6, hs: 3 });
  },
  /** Baseballkappe, vorn ein helles Feld. */
  kappe(N, K, nah) {
    schale(N, K, runde(nah), [
      () => [rk(0.34) + 0.105, 0.34],
      () => [rk(0.62) + 0.13, 0.7],
      ...(nah ? [() => [rk(0.86) + 0.1, 0.96]] : []),
    ], nah ? (i, j) => (j === 0 || j === 8 ? F.hut2 : F.hut) : F.hut, { oben: [1.12], fOben: F.hut, ks: [0.92, 1, 1.03] });
    schirmchen(N, K, F.hut, { y: 0.4, lang: 0.62, tief: 0.26 });
  },
  /** Schiebermütze: flach, nach vorn gezogen. */
  schieber(N, K, nah) {
    schale(N, K, runde(nah), [
      () => [rk(0.36) + 0.09, 0.36],
      (g) => [1.14 + 0.1 * Math.cos(g * D), 0.6 - 0.05 * Math.cos(g * D), 0.02],
      (g) => [0.86, 0.94 - 0.12 * Math.cos(g * D), 0.02],
    ], F.hut, { oben: [1.07, -0.05], ks: [0.82, 1, 1.03] });
    schirmchen(N, K, F.hut, { y: 0.47, lang: 0.36, tief: 0.17, breit: 54, r: 1.06 });
  },
  /** Strohhut mit Band. */
  stroh(N, K, nah) {
    const wi = runde(nah);
    schale(N, K, wi, [() => [1.72, 0.44], () => [rk(0.46) + 0.12, 0.52]], F.hut, { ks: [1, 0.94] });
    schale(N, K, wi, [() => [rk(0.4) + 0.1, 0.42], () => [1.7, 0.42]], F.hut, { ks: [0.6, 0.74], unterseite: true });
    schale(N, K, wi, [() => [rk(0.46) + 0.14, 0.5], () => [rk(0.5) + 0.12, 0.72], () => [0.86, 1.12]], (i) => (i ? F.hut : F.hut2), { oben: [1.2] });
  },
  /** Fahrradhelm mit hellen Streifen. */
  helm(N, K, nah) {
    schale(N, K, runde(nah), [
      () => [rk(0.3) + 0.17, 0.3, 0.03],
      () => [rk(0.6) + 0.22, 0.72, 0.03],
      ...(nah ? [() => [rk(0.86) + 0.16, 1.04, 0.03]] : []),
    ], nah ? (i, j) => (i > 0 && j % 2 ? F.hut2 : F.hut) : F.hut, { oben: [1.24, 0.03], ks: nah ? [0.9, 1, 1.03] : [0.92, 1.02] });
  },
  /** Dienstmütze der Polizei. */
  polizei(N, K, nah) {
    schale(N, K, runde(nah), [() => [rk(0.36) + 0.1, 0.38], () => [rk(0.36) + 0.11, 0.62], (g) => [1.3, 0.94 + 0.08 * Math.cos(g * D)]], (i) => (i ? F.hut : F.hut2), { oben: [1.08], ks: [0.96, 0.92, 1] });
    schirmchen(N, K, F.dunkel, { y: 0.44, lang: 0.36, tief: 0.2, breit: 58, r: 1.05 });
    if (nah) auflage(N, K, 0, 43, 1.3, F.gold, ellipse(0.16, 0.16, 6));
  },
  /** Zipfelmütze mit hellem Saum, der Zipfel fällt zur Seite. */
  zipfel(N, K, nah) {
    const h = K.hr;
    const y = K.kopfY;
    schale(N, K, runde(nah), [() => [rk(0.4) + 0.1, 0.42], () => [0.78, 0.94]], F.hut, { ks: [0.95, 1] });
    N.schlauch(J.kopf, [[0, y + 0.72 * h, 0], [0.05 * h, y + 1.18 * h, 0], [0.5 * h, y + 1.5 * h, -0.06 * h], [0.98 * h, y + 1.12 * h, -0.13 * h]], [0.84 * h, 0.6 * h, 0.32 * h, 0.14 * h], F.hut, { n: nah ? 7 : 5 });
    N.kugel(J.kopf, [1.06 * h, y + 0.92 * h, -0.15 * h], [0.24 * h, 0.24 * h, 0.24 * h], F.hut2, { ws: 6, hs: 3 });
    schale(N, K, runde(nah), [() => [rk(0.3) + 0.08, 0.28], () => [rk(0.4) + 0.27, 0.38], () => [rk(0.4) + 0.12, 0.58]], F.hut2, { ks: [0.9, 1, 1] });
  },
};

// --- Zubehör ---------------------------------------------------------------------------------------------------------
function zubehoer(N, K, nah) {
  const { look, s, R } = K;
  const y = (v) => v - K.yTaille;
  if (look.schal) {
    // Schal: ein dicker Ring um den Hals, ein Ende hängt vorn herab
    N.rohr([
      { b: J.brust, y: y(K.yN) - 0.035 * s, rx: R.kragen[0] * 1.15, rz: R.kragen[1] * 1.2, k: 0.85 },
      { b: J.brust, y: y(K.yN) + 0.004 * s, rx: R.kragen[0] * 1.56, rz: R.kragen[1] * 1.66 },
      { b: J.brust, y: y(K.yN) + 0.05 * s, rx: R.kragen[0] * 1.16, rz: R.kragen[1] * 1.24, k: 0.92 },
    ], rund(nah ? 7 : 5), F.schal);
    if (nah) N.kasten(J.brust, [0.045 * s, y(K.yN) - 0.13 * s, R.brust[1] * 1.05 + 0.012 * s], [0.075 * s, 0.22 * s, 0.034 * s], F.schal, { um: [-0.13, 0, 0.08], ohne: 'ho' });
  }
  // Querschnitt [rx, rz] des Rumpfs in der Höhe py (am Gelenk 'brust'): Hüfte, Taille, Brust, Schulter, Kragen
  const quer = (py) => {
    const h = [[y(K.hipY), R.huefte], [0, R.taille], [y(K.yBrust), R.brust], [y(K.yS) + 0.02 * s, R.schulter], [y(K.yN), R.kragen]];
    let i = 1;
    while (i < 4 && h[i][0] < py) i++;
    const w = Math.min(1, Math.max(0, (py - h[i - 1][0]) / (h[i][0] - h[i - 1][0])));
    return [0, 1].map((k) => h[i - 1][1][k] + (h[i][1][k] - h[i - 1][1][k]) * w);
  };
  /** Gurt über den Punkten [x, y, vorn (+1) oder hinten (−1), Abstand] dicht am Rumpf, breit quer zu seinem Lauf. */
  const gurt = (pts, breit, f) => {
    const E = pts.map(([px, py, v, auf = 1.13]) => {
      const [rx, rz] = quer(py).map((r) => r * auf);
      return [px, py, v ? v * rz * Math.sqrt(Math.max(0.05, 1 - (px / rx) ** 2)) : 0, rx, v];
    });
    const Q = E.map(([px, py, pz, rx, v], i) => {
      const [a, c] = [E[Math.max(0, i - 1)], E[Math.min(E.length - 1, i + 1)]];
      const [dx, dy, dz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = norm(v ? [px / rx, 0.15, v] : [0.3 * Math.sign(px), 1, 0]);
      const q = norm([dy * n[2] - dz * n[1], dz * n[0] - dx * n[2], dx * n[1] - dy * n[0]]);
      return [-1, 1].map((m) => N.ecke(J.brust, px + q[0] * m * breit, py + q[1] * m * breit, pz + q[2] * m * breit, ...n, f, 0.9));
    });
    for (let i = 0; i < Q.length - 1; i++) N.vier(Q[i][0], Q[i][1], Q[i + 1][1], Q[i + 1][0]);
  };
  if (look.rucksack) {
    // weicher Beutel mit Außentasche, die Gurte laufen über die Schultern bis unter die Arme
    const t = R.brust[1];
    const m = y(K.yBrust) - 0.05 * s;
    const wi = nah ? grad(27, 63, 117, 153, 207, 243, 297, 333) : grad(45, 135, 225, 315);
    const beutel = (z, tief, rx, rz, unten, oben, k) => N.rohr([
      { b: J.brust, y: m + unten * s, rx: rx * 0.86 * s, rz: rz * 0.8 * s, z, k: k * 0.92 },
      ...(nah ? [{ b: J.brust, y: m + (unten + tief) * s, rx: rx * s, rz: rz * s, z, k }] : []),
      { b: J.brust, y: m + (oben - tief * 1.3) * s, rx: rx * 0.97 * s, rz: rz * 0.94 * s, z, k },
      { b: J.brust, y: m + oben * s, rx: rx * 0.66 * s, rz: rz * 0.6 * s, z, k: k * 1.04 },
    ], wi, F.tasche, { unten: 0.006 * s, oben: 0.01 * s });
    beutel(-t - 0.044 * s, 0.04, 0.142, 0.1, -0.175, 0.17, 1);
    if (nah) {
      beutel(-t - 0.122 * s, 0.03, 0.098, 0.052, -0.165, 0.0, 1.1);
      for (const sx of [-1, 1]) gurt([[sx * 0.075 * s, y(K.yBrust) + 0.09 * s, -1], [sx * 0.088 * s, y(K.yS) + 0.03 * s, -1], [sx * 0.094 * s, y(K.yN) - 0.012 * s, 0], [sx * 0.096 * s, y(K.yS) + 0.012 * s, 1], [sx * 0.1 * s, y(K.yBrust) - 0.01 * s, 1], [sx * 0.135 * s, y(K.yBrust) - 0.135 * s, 1]], 0.018 * s, F.tasche);
    }
  }
  if (look.umhaenge) {
    // Umhängetasche: Riemen schräg über Brust und Rücken (mit Luft für eine Jacke darunter), Tasche an der Hüfte
    if (nah) {
      const [xa, xe] = [-0.085 * s, R.huefte[0] * 0.96];
      const [ya, ye] = [y(K.yS) + 0.052 * s, y(K.hipY) + 0.02 * s];
      for (const v of [1, -1]) gurt([0, 0.3, 0.62, 1].map((t) => [xa + (xe - xa) * t, ya + (ye - ya) * t, v, 1.17]), 0.02 * s, F.tasche);
    }
    N.kasten(J.becken, [R.huefte[0] + 0.05 * s, -0.03 * s, 0.01 * s], [0.085 * s, 0.17 * s, 0.24 * s], F.tasche, { spitz: 0.9 });
  }
  if (look.schuerze) {
    const wi = grad(-56, -20, 20, 56);
    const latz = [
      { b: J.becken, y: -0.16 * s, rx: R.huefte[0] * 1.2, rz: R.huefte[1] * 1.42, k: 0.9 },
      { b: J.becken, y: 0.02 * s, rx: R.huefte[0] * 1.16, rz: R.huefte[1] * 1.24 },
      { b: J.brust, y: 0, rx: R.taille[0] * 1.14, rz: R.taille[1] * 1.2, z: K.bauch * 0.03 * s },
      { b: J.brust, y: y(K.yBrust), rx: R.brust[0] * 1.1, rz: R.brust[1] * 1.15, z: K.frau ? 0.012 * s : 0, k: 1.03 },
    ];
    N.rohr(latz, wi, (i, j) => (i === 2 && j !== 1 ? null : F.schuerze), { offen: true });
    // (von hinten sieht man zwischen den Beinen ihre Rückseite)
    N.rohr(latz.slice(0, 2).map((q) => ({ ...q, k: 0.6 })), wi, F.schuerze, { offen: true, innen: true });
  }
  if (look.guertel) {
    N.rohr([
      { b: J.brust, y: -0.04 * s, rx: R.taille[0] * 1.07, rz: R.taille[1] * 1.08 },
      { b: J.brust, y: 0.022 * s, rx: R.taille[0] * 1.07, rz: R.taille[1] * 1.08 },
    ], nah ? RUMPF : RUMPF_FERN, F.dunkel);
    if (nah) N.kasten(J.brust, [0, -0.01 * s, R.taille[1] * 1.08], [0.07 * s, 0.045 * s, 0.02 * s], F.gold, { ohne: 'h' });
  }
  if (look.stern && nah) {
    const x = 0.075 * s;
    const yy = y(K.yBrust) + 0.02 * s;
    const z = R.brust[1] * 0.98 + 0.004;
    const m = N.ecke(J.brust, x, yy, z, 0.3, 0, 1, F.gold);
    const e = Array.from({ length: 10 }, (_, i) => {
      const u = Math.PI / 2 + (i / 10) * TAU;
      const r = (i % 2 ? 0.018 : 0.04) * s;
      return N.ecke(J.brust, x + Math.cos(u) * r, yy + Math.sin(u) * r, z - Math.cos(u) * r * 0.3, 0.3, 0, 1, F.gold);
    });
    e.forEach((q, i) => N.drei(q, e[(i + 1) % 10], m));
  }
  // was an der Hand hängt, hängt senkrecht: eigenes Gelenk in der Hand
  if (look.tasche === 'hand') {
    N.kasten(J.tasche, [0, -0.2 * s, 0], [0.11 * s, 0.19 * s, 0.26 * s], F.tasche, { spitz: 0.8 });
    if (nah) for (const m of [-1, 1]) N.stab(J.tasche, [0, 0, 0], [0, -0.115 * s, m * 0.075 * s], 0.012 * s, F.tasche, { n: 3 });
  } else if (look.tasche === 'tuete') {
    N.kasten(J.tasche, [0, -0.24 * s, 0], [0.12 * s, 0.27 * s, 0.22 * s], F.tasche, {});
    if (nah) for (const m of [-1, 1]) N.stab(J.tasche, [0, 0, 0], [0, -0.11 * s, m * 0.05 * s], 0.008 * s, F.dunkel, { n: 3 });
  }
  if (look.tasche === 'becher') {
    N.rohr([{ b: J.tasche, y: 0, rx: 0.034, rz: 0.034, z: 0.05 }, { b: J.tasche, y: 0.1, rx: 0.045, rz: 0.045, z: 0.05 }], rund(nah ? 6 : 4), F.tasche, { unten: 0 });
  }
  if (look.stock) {
    // Gehstock: Länge 1 am Gelenk (die Haltung streckt ihn bis zum Boden), Griff quer
    N.stab(J.stock, [0, 0, 0], [0, -1, 0], 0.017 * s, F.holz, { n: nah ? 5 : 3, r1: 0.012 * s });
    if (nah) N.kasten(J.stock, [0, 0.004, 0.01 * s], [0.032 * s, 0.03, 0.13 * s], F.holz, {});
  }
  if (look.telefon) N.kasten(J.telefon, [0, 0.05 * s, 0.012 * s], [0.085 * s, 0.17 * s, 0.018 * s], F.nacht, {});
  if (look.gitarre) gitarre(N, K, nah);
  if (look.ballon) {
    // Luftballon an der Schnur, das Gelenk ist die Hand
    N.stab(J.ballon, [0, 0, 0], [0.05, 0.92, 0], 0.006, F.dunkel, { n: 3 });
    N.kugel(J.ballon, [0.05, 1.12, 0], [0.155, 0.19, 0.155], F.ballon, { ws: nah ? 8 : 6, hs: nah ? 5 : 3 });
    N.kugel(J.ballon, [0.05, 0.925, 0], [0.026, 0.02, 0.026], F.ballon, { ws: 4, hs: 2 });
  }
  if (look.schirm) schirm(N, K, nah);
}

/** Gitarre vor dem Bauch: zwei Bäuche, das Schallloch, der Hals nach links oben. */
function gitarre(N, K, nah) {
  const { s, R } = K;
  const b = J.brust;
  const z = R.taille[1] + 0.075 * s;
  const y = 0.05 * s;
  const d = [0.93, 0.36];
  const an = (l, q = 0) => [-0.13 * s + (d[0] * l - d[1] * q) * s, y + (d[1] * l + d[0] * q) * s];
  N.kugel(b, [...an(0), z], [0.165 * s, 0.15 * s, 0.05 * s], F.holz, { ws: nah ? 9 : 6, hs: 4 });
  N.kugel(b, [...an(0.16), z], [0.125 * s, 0.115 * s, 0.048 * s], F.holz, { ws: nah ? 8 : 6, hs: 4 });
  N.stab(b, [...an(0.2), z + 0.03 * s], [...an(0.66), z + 0.02 * s], 0.024 * s, F.tasche, { n: 4, zu: true });
  if (!nah) return;
  N.scheibe(b, [...an(0.08), z + 0.052 * s], [0, 0, 1], 0.048 * s, F.dunkel, { n: 8 });
  N.kasten(b, [...an(0.7), z + 0.02 * s], [0.12 * s, 0.05 * s, 0.03 * s], F.tasche, { um: [0, 0, 0.37] });
}

/**
 * Hund (Rasse look.hund): Rumpf, Kopf, vier Beine und Rute mit eigenen Gelenken, dazu die Leine. Maße: HUNDE.
 */
export const HUNDE = {
  // l Länge, h Höhe des Rückens, d Dicke, ohr (haengt, spitz), rute (hoch, rolle, lang), schnauze
  mischling: { l: 1, h: 0.33, d: 1, ohr: 'haengt', rute: 'hoch', schnauze: 1 },
  dackel: { l: 1.12, h: 0.215, d: 0.82, ohr: 'haengt', rute: 'lang', schnauze: 1.2 },
  spitz: { l: 0.82, h: 0.29, d: 1.12, ohr: 'spitz', rute: 'rolle', schnauze: 0.8 },
  terrier: { l: 0.8, h: 0.28, d: 0.86, ohr: 'spitz', rute: 'hoch', schnauze: 1 },
};
/** Lage der Gelenke des stehenden Hunds in seinen Koordinaten (Ursprung am Boden, Blick nach +z). */
export function hundStand(rasse) {
  const H = HUNDE[rasse];
  const m = [0, H.h - 0.1 * H.d, 0]; // Mitte des Rumpfs
  const beinY = m[1] - 0.03;
  return {
    H, rumpf: m,
    hals: [0, m[1] + 0.05, 0.19 * H.l],
    beine: [[0.07 * H.d, beinY, 0.16 * H.l], [-0.07 * H.d, beinY, 0.16 * H.l], [0.07 * H.d, beinY, -0.17 * H.l], [-0.07 * H.d, beinY, -0.17 * H.l]],
    rute: [0, m[1] + 0.05, -0.24 * H.l],
  };
}
function hund(N, K, nah) {
  const { look } = K;
  const S = hundStand(look.hund);
  const { H } = S;
  const g = [S.rumpf, S.hals, ...S.beine, S.rute];
  g.forEach((p, i) => (N.fuss[J.hund + i] = p));
  const L = H.l;
  const d = H.d;
  const n = nah ? 7 : 5;
  N.schlauch(J.hund, [[0, 0.03, -0.265 * L], [0, 0.02, -0.2 * L], [0, 0.012, -0.02 * L], [0, 0, 0.13 * L], [0, 0.03, 0.225 * L]].filter((_, i) => nah || i !== 2),
    [[0.05 * d, 0.05 * d], [0.095 * d, 0.1 * d], [0.09 * d, 0.092 * d], [0.105 * d, 0.125 * d], [0.07 * d, 0.085 * d]].filter((_, i) => nah || i !== 2), F.fell, { n, spitze: 0.03 });
  // Kopf am Halsgelenk
  const b = J.hundKopf;
  const v = H.schnauze;
  N.schlauch(b, [[0, -0.03, -0.03], [0, 0.12, 0.07]], [0.075 * d, 0.062], F.fell, { n: nah ? 6 : 4 });
  N.kugel(b, [0, 0.15, 0.09], [0.078, 0.074, 0.088], F.fell, { ws: nah ? 8 : 5, hs: nah ? 4 : 3 });
  N.schlauch(b, [[0, 0.125, 0.13], [0, 0.118, 0.13 + 0.09 * v]], [0.05, [0.034, 0.036]], F.fell2, { n: nah ? 6 : 4, spitze: 0.016 });
  for (const sx of [-1, 1]) {
    if (H.ohr === 'haengt') N.kugel(b, [sx * 0.078, 0.142, 0.075], [0.018, 0.062, 0.04], F.fell2, { ws: 4, hs: nah ? 3 : 2, k: 0.9 });
    else N.schlauch(b, [[sx * 0.045, 0.2, 0.07], [sx * 0.05, 0.215, 0.07]], [[0.026, 0.016], [0.024, 0.014]], F.fell, { n: 4, spitze: 0.055 });
    if (nah) N.scheibe(b, [sx * 0.036, 0.172, 0.166], [sx * 0.35, 0.25, 1], 0.0135, F.auge, { n: 6 });
  }
  if (nah) N.kugel(b, [0, 0.132, 0.14 + 0.1 * v], [0.017, 0.014, 0.014], F.dunkel, { ws: 5, hs: 2 });
  // Halsband
  if (nah) N.schlauch(b, [[0, 0.028, 0.004], [0, 0.056, 0.022]], [0.076, 0.074], F.band, { n: 7 });
  // Beine (die Pfoten hell)
  S.beine.forEach((p, i) => {
    const q = J.hb1 + i;
    const r = 0.036 * Math.sqrt(d);
    N.rohr([{ b: q, y: -p[1] + 0.002, rx: r * 0.92, rz: r * 1.15, z: 0.008, k: 0.95 }, { b: q, y: -p[1] * 0.72, rx: r * 0.74, rz: r * 0.8 }, { b: q, y: 0.02, rx: r * 1.15, rz: r * 1.5 }], rund(nah ? 5 : 3), (j) => (j ? F.fell : F.fell2));
  });
  const rute = {
    hoch: [[0, 0, 0], [0, 0.06, -0.07], [0, 0.15, -0.09]],
    lang: [[0, 0, 0], [0, 0.0, -0.1], [0, 0.04, -0.19]],
    rolle: [[0, 0, 0], [0, 0.09, -0.04], [0, 0.12, 0.05]],
  }[H.rute];
  const dick = H.rute === 'rolle' ? 1.7 : 1;
  N.schlauch(J.schwanz, rute, [0.028 * dick, 0.026 * dick, 0.016 * dick], F.fell, { n: nah ? 5 : 3, spitze: 0.03 });
  // Leine: Länge 1 am Gelenk, von der Hand (0) zum Halsband (−1), hängt in der Mitte durch (z ist oben)
  const m = nah ? [0, 0.3, 0.6, 1] : [0, 1];
  N.schlauch(J.leine, m.map((t) => [0, -t, -0.16 * t * (1 - t)]), m.map(() => 0.009), F.band, { n: 3 });
}

/** Regenschirm (m, Erwachsener): So lang ist der Stiel über der Hand, so weit reicht das Dach um ihn herum. */
export const SCHIRM = { stiel: 0.86, weit: 0.56 };
/**
 * Aufgespannter Regenschirm: der Stiel am Gelenk 'schirm' (Ursprung: die Hand), das Dach am Gelenk 'dach' an seinem Ende (haltung.js
 * schirmen klappt es auf und zu).
 */
function schirm(N, K, nah) {
  const { s } = K;
  const n = nah ? 8 : 6;
  const r = SCHIRM.weit * s;
  N.stab(J.schirm, [0, -0.09 * s, 0], [0, SCHIRM.stiel * s, 0], 0.011 * s, F.metall, { n: 3 });
  for (const [sg, k] of [[1, 1], [-1, 0.62]]) {
    const top = N.ecke(J.dach, 0, 0.03 * s, 0, 0, sg, 0, F.schirm, k);
    const ra = rund(n).map((a) => N.ecke(J.dach, Math.sin(a) * r, -0.2 * s, Math.cos(a) * r, Math.sin(a) * 0.9 * sg, sg * 0.6, Math.cos(a) * 0.9 * sg, F.schirm, k * 0.94));
    // (von unten spannt er sich weiter weg gerade vom Rand zur Spitze: zu, mit einem Drittel der Dreiecke)
    const mi = nah || sg > 0 ? rund(n).map((a) => N.ecke(J.dach, Math.sin(a) * r * 0.58, -0.05 * s, Math.cos(a) * r * 0.58, Math.sin(a) * 0.5 * sg, sg, Math.cos(a) * 0.5 * sg, F.schirm, k)) : null;
    for (let j = 0; j < n; j++) {
      const j1 = (j + 1) % n;
      N.drei((mi ?? ra)[j], (mi ?? ra)[j1], top);
      if (mi) N.vier(mi[j], mi[j1], ra[j1], ra[j]);
    }
  }
}

// --- Weit weg --------------------------------------------------------------------------------------------------------
/** Beine, Rumpf und Arme für weit weg: Beine und Arme dreieckig, der Rumpf mit den fünf Ecken der fernen Form. */
function koerperWeit(N, K) {
  const { look, s, R, L1, A1 } = K;
  const o = look.oben;
  const mantel = o === 'mantel';
  const rock = K.saum && !mantel;
  const nackt = rock || look.unten === 'shorts';
  const drei = rund(3);
  for (const [sx, os, kn, us, fu] of [[1, J.osL, J.knL, J.usL, J.fuL], [-1, J.osR, J.knR, J.usR, J.fuR]]) {
    const knie = K.knie * (nackt ? 1.02 : 1.16);
    const unten = K.knoechel * (nackt ? 0.95 : (look.weit ?? 1.12) * 1.12);
    N.rohr([
      { b: os, y: mantel ? -L1 * 0.3 : -0.01 * s, rx: K.oberschenkel, rz: K.oberschenkel * 1.06 },
      { b: kn, y: 0, rx: knie, rz: knie * 1.06 },
      { b: us, y: -L1, rx: unten, rz: unten * 1.1 },
    ], drei, (i) => (nackt && (rock || i) ? F.bein : F.hose));
    // Schuh: ein Keil, von oben und von der Seite zu sehen
    const [h, b, l] = [K.ANK, K.knoechel * 1.15, 0.13 * s];
    const e = [[0, 0.02 * s, -0.02 * s, 0, 1, 0], [-b, -h, -b, -1, 0.3, -0.4], [b, -h, -b, 1, 0.3, -0.4], [sx * 0.01 * s, -h, l, 0, 0.6, 1]].map(([x, y, z, ...n]) => N.ecke(fu, x, y, z, ...n, F.schuh));
    N.drei(e[0], e[1], e[2]);
    N.drei(e[0], e[2], e[3]);
    N.drei(e[0], e[3], e[1]);
  }
  const b = J.brust;
  const y = (v) => v - K.yTaille;
  const dick = /^(jacke|mantel|weste)$/.test(o) ? 1.05 : 1;
  if (K.saum) {
    N.fuss[J.rock] = [0, K.hipY - K.saum.lang, 0];
    const f = look.unten === 'rock' ? F.hose : F.oben;
    N.rohr([{ b: J.rock, y: 0, rx: K.saum.rx, rz: K.saum.rz, k: 0.93 }, { b: J.becken, y: 0.06 * s, rx: K.saum.hx * 0.94, rz: K.saum.hz * 0.94 }], RUMPF_FERN, f);
    saumZu(N, K, RUMPF_FERN, f);
  } else N.fuss[J.rock] = [0, K.hipY - K.tief, 0];
  N.rohr([
    K.saum ? { b: J.becken, y: 0, rx: R.huefte[0] * 0.98, rz: R.huefte[1] * 0.98, k: 0.95 } : { b: J.rock, y: 0, rx: R.huefte[0] * 1.08, rz: R.huefte[1] * 1.08, k: 0.95 },
    { b, y: y(K.yBrust), rx: R.brust[0] * dick, rz: R.brust[1] * dick },
    { b, y: y(K.yN), rx: R.kragen[0] * 1.2, rz: R.kragen[1] * 1.2, k: 1.02 },
  ], RUMPF_FERN, (i, j) => (o === 'latz' && i === 0 ? F.hose : /^(jacke|weste)$/.test(o) && i === 0 && j === 0 ? F.zweit : F.oben));
  if (look.schuerze) {
    const latz = [
      { b: J.becken, y: -0.16 * s, rx: R.huefte[0] * 1.24, rz: R.huefte[1] * 1.5, k: 0.92 },
      { b, y: y(K.yBrust), rx: R.brust[0] * 1.14, rz: R.brust[1] * 1.22 },
    ];
    for (const innen of [false, true]) N.rohr(latz, grad(-48, 0, 48), F.schuerze, { offen: true, innen });
  }
  const aermel = look.aermel === 'kurz' ? F.haut : o === 'weste' || o === 'latz' ? F.zweit : F.oben;
  for (const [sx, oa, ua] of [[1, J.oaL, J.uaL], [-1, J.oaR, J.uaR]]) {
    N.rohr([
      { b: ua, y: -A1 + K.hand * 0.7, rx: K.handgelenk * 1.1, rz: K.handgelenk * 1.2 },
      { b: oa, y: 0.01 * s, rx: K.oberarm * 1.02, rz: K.oberarm * 1.12, x: -sx * 0.012 * s },
    ], drei, aermel, { unten: K.hand * 1.7, fUnten: look.handschuh ? F.schal : F.haut, oben: 0.03 * s });
  }
}

/** Kopf für weit weg: Er sitzt mit einer Spitze auf dem Kragen, hinten ist er Haar, darüber Haar oder Hut. */
function kopfWeit(N, K) {
  const { look } = K;
  const b = J.kopf;
  const wi = grad(-34, 34, 103, 180, 257);
  const kahl = /^(glatze|kahl)$/.test(look.haar ?? '');
  const haar = kahl ? F.haut : F.haar;
  const lang = /^(lang|wellen|bob|zopf|afro)$/.test(look.haar ?? '');
  const ring = (la, auf, f) => wi.map((az, j) => {
    const q = amKopf(K, az, typeof la === 'function' ? la(j) : la, auf);
    return N.ecke(b, ...q.p, ...q.n, f);
  });
  const hinten = (j) => j === 2 || j === 3;
  // (jede Farbe hat ihre eigenen Ecken)
  const unten = [F.haut, haar].map((f) => ring(-36, 1.02, f));
  const mitte = [F.haut, haar].map((f) => ring(24, 1.03, f));
  const hals = [F.haut, haar].map((f) => N.ecke(b, 0, 0, 0, 0, -1, 0, f, 0.86));
  const deckel = look.hut ? F.hut : haar;
  const rand = ring(look.hut ? 20 : (j) => (j < 2 ? 34 : hinten(j) || j === 3 ? (lang ? -58 : -6) : lang ? -30 : 8), look.hut ? 1.16 : lang ? 1.2 : 1.1, deckel);
  const oben = ring(60, look.hut ? 1.16 : 1.12, deckel);
  const spitze = N.ecke(b, 0, amKopf(K, 0, 90, look.hut ? 1.26 : 1.12).p[1], 0, 0, 1, 0, deckel, 1.02);
  for (let j = 0; j < 5; j++) {
    const j1 = (j + 1) % 5;
    const h = hinten(j) ? 1 : 0;
    N.drei(unten[h][j], unten[h][j1], hals[h]);
    N.vier(unten[h][j], unten[h][j1], mitte[h][j1], mitte[h][j]);
    N.vier(rand[j], rand[j1], oben[j1], oben[j]);
    N.drei(oben[j], oben[j1], spitze);
  }
}

/** Was jemand weit weg dabeihat: nur, was man dort noch sieht. */
function dabeiWeit(N, K) {
  const { look, s, R } = K;
  if (look.rucksack) N.kasten(J.brust, [0, K.yBrust - K.yTaille - 0.05 * s, -R.brust[1] - 0.06 * s], [0.27 * s, 0.34 * s, 0.17 * s], F.tasche, { ohne: 'v' });
  if (look.tasche === 'hand' || look.tasche === 'tuete') N.kasten(J.tasche, [0, -0.2 * s, 0], [0.11 * s, 0.22 * s, 0.24 * s], F.tasche, { spitz: 0.8, ohne: 'u' });
  if (look.ballon) N.kugel(J.ballon, [0.05, 1.12, 0], [0.16, 0.2, 0.16], F.ballon, { ws: 5, hs: 2 });
  if (look.schirm) schirm(N, K, 0);
}

/**
 * Setzt die Ecken eines Teils mit den Gelenken B (je Gelenk 12 Zahlen: Zeilen der Drehung, dann der Ort) nach P (Orte) ab
 * Platz o (Ecke). Q: Normalen, je Ecke breit Zahlen der Länge lang
 * (127 für Bytes, 1 für Kommazahlen).
 */
export function gelenkig(teil, B, P, Q, o = 0, breit = 3, lang = 1) {
  const { p, nn, zug } = teil;
  let e = 0;
  let a = o * 3;
  let q = o * breit;
  for (let z = 0; z < zug.length; z += 2) {
    const m = zug[z];
    const bis = zug[z + 1] * 3;
    const B0 = B[m];
    const B1 = B[m + 1];
    const B2 = B[m + 2];
    const B3 = B[m + 3];
    const B4 = B[m + 4];
    const B5 = B[m + 5];
    const B6 = B[m + 6];
    const B7 = B[m + 7];
    const B8 = B[m + 8];
    const X = B[m + 9];
    const Y = B[m + 10];
    const Z = B[m + 11];
    // (gestreckte Achsen: am Knie, am Saum; die Normale wird dort entsprechend kürzer, länger als 1 darf sie nie sein)
    const g0 = lang / Math.max(1, B0 * B0 + B3 * B3 + B6 * B6);
    const g1 = lang / Math.max(1, B1 * B1 + B4 * B4 + B7 * B7);
    const g2 = lang / Math.max(1, B2 * B2 + B5 * B5 + B8 * B8);
    for (; e < bis; e += 3) {
      const x = p[e];
      const y = p[e + 1];
      const w = p[e + 2];
      P[a] = B0 * x + B1 * y + B2 * w + X;
      P[a + 1] = B3 * x + B4 * y + B5 * w + Y;
      P[a + 2] = B6 * x + B7 * y + B8 * w + Z;
      const u = nn[e] * g0;
      const v = nn[e + 1] * g1;
      const t = nn[e + 2] * g2;
      Q[q] = B0 * u + B1 * v + B2 * t;
      Q[q + 1] = B3 * u + B4 * v + B5 * t;
      Q[q + 2] = B6 * u + B7 * v + B8 * t;
      a += 3;
      q += breit;
    }
  }
  if (teil.kanten) runden(teil, P, Q, o, a, q, breit, lang);
}
/** Die neuen Ecken der runden Form (rundung): Mitte zweier Ecken, nach außen gewölbt, wie ihre Normalen es verlangen. */
function runden({ kanten, eigen }, P, Q, o, a, q, breit, lang) {
  const g = 1 / lang;
  for (let k = 0, nr = eigen; k < kanten.length; k += 3, nr++) {
    const m = (o + kanten[k]) * breit;
    const n = (o + kanten[k + 1]) * breit;
    const Ax = Q[m] * g;
    const Ay = Q[m + 1] * g;
    const Az = Q[m + 2] * g;
    const Cx = Q[n] * g;
    const Cy = Q[n + 1] * g;
    const Cz = Q[n + 2] * g;
    if (kanten[k + 2] === nr) {
      const i = (o + kanten[k]) * 3;
      const j = (o + kanten[k + 1]) * 3;
      const dx = P[j] - P[i];
      const dy = P[j + 1] - P[i + 1];
      const dz = P[j + 2] - P[i + 2];
      const u = (dx * Ax + dy * Ay + dz * Az) / 8;
      const v = (dx * Cx + dy * Cy + dz * Cz) / 8;
      P[a] = P[i] + dx / 2 - u * Ax + v * Cx;
      P[a + 1] = P[i + 1] + dy / 2 - u * Ay + v * Cy;
      P[a + 2] = P[i + 2] + dz / 2 - u * Az + v * Cz;
    } else {
      const i = (o + kanten[k + 2]) * 3;
      P[a] = P[i];
      P[a + 1] = P[i + 1];
      P[a + 2] = P[i + 2];
    }
    const nx = Ax + Cx;
    const ny = Ay + Cy;
    const nz = Az + Cz;
    const l = lang / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    Q[q] = nx * l;
    Q[q + 1] = ny * l;
    Q[q + 2] = nz * l;
    a += 3;
    q += breit;
  }
}
