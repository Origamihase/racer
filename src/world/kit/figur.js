// Stadt-Baukasten, Teil Figuren: der Körper der Menschen mit Gelenken (23.12.2026, Michael: „Versuche auch die NPCs
// optisch zu verbessern, ohne dass die Leistung darunter leidet“). Aus einem Steckbrief (look: Statur, Frisur, Kleidung,
// Zubehör) entsteht ein Netz, dessen Ecken in den Koordinaten ihres Gelenks liegen. Eine Haltung (haltung.js) sagt, wo
// die Gelenke stehen; stelle() setzt daraus die stehende Figur des Baukastens (people.js), leben.js bewegt dieselben
// Ecken Bild für Bild. So gibt es für Stehende und Gehende nur einen Körper, und jede Bewegung ist nur eine Haltung.
//
// Maße und Proportion (Kopf 1 : 4) kommen aus mensch.js. Jede Ecke gehört zu genau einem Gelenk; an Knie und Ellbogen
// sitzt der Ring auf einem halben Gelenk (Winkel halbiert), aus der Nähe je einer knapp darüber und darunter: Dort knickt
// nichts ein. Jede Fläche nennt ihr Farbfach (FACH): Welche Farbe darin steht, sagt der Mensch, nicht das Netz.
//
// Sie sind aus Plüsch (23.12.2026, Michael: „Menschliche und tierische NPCs sollen mehr nach Plüsch aussehen“): prall
// gestopft, der Kopf sitzt auf dem Kragen, Säume und Knöchel sind abgenäht, Augen sind Knöpfe, Ohren aus Filz. Den Stoff mit
// Flor und Nähten zeichnet pluesch.js; hier steht je Ecke, wie stark der Flor ist (STOFF) und wie weit die Nähte sind (naehe).
import { masse } from './mensch.js';
import { NAHT, WEITE } from './pluesch.js';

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
/** Der Stoff in einem Farbfach (pluesch.js): Flor (0 glatt … 1 Fell) und wie weit seine Büschel in die Länge gezogen sind (y). */
const STOFF = {
  haut: [0.6, 1], wange: [0.6, 1], nase: [0.6, 1], haar: [1, 0.3], braue: [0.5, 1], schal: [1, 1], hut: [0.8, 1], hut2: [1, 1], fell: [1, 0.7], fell2: [1, 0.7],
  auge: [0, 1], glanz: [0, 1], mund: [0.2, 1], nacht: [0, 1], metall: [0, 1], holz: [0, 1], gold: [0, 1], rad: [0, 1], ballon: [0, 1], dunkel: [0.2, 1], schuh: [0.6, 1], sohle: [0.4, 1], schirm: [0.2, 1],
};
const FLOR = new Float32Array(Object.keys(FACH).length * 2);
for (const [k, i] of Object.entries(FACH)) FLOR.set(STOFF[k] ?? [0.75, 1], i * 2);

/** Abstand zu einer Naht, die es nicht gibt. */
const OHNE = NAHT.keine * 1.5;

/** Sammelt die Ecken einer Figur, je Gelenk in dessen Koordinaten. */
export class Netz {
  constructor(fuss) {
    this.fuss = fuss; // Lage der Gelenke im geraden Stand (für Höhe und Umlaufsinn)
    this.p = [];
    this.n = [];
    this.f = [];
    this.k = [];
    this.b = [];
    this.i = [];
    this.flach = [];
    this.ganz = []; // 1: Die runde Form teilt diese Dreiecke nicht (kleinteile)
    this.klein = 0;
    this.naht = []; // je Ecke Lauf rundum, Abstand zur Ringnaht und zur Längsnaht (m, pluesch.js; ab NAHT.keine: keine)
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
    this.ganz.push(this.klein);
    this.naht.push(0, OHNE, OHNE);
    return this.b.length - 1;
  }
  /** Was bau zeichnet, ist auch aus der Nähe so klein, dass seine Ecken genügen (Nase, Ohren, Brille): Die runde Form teilt es nicht. */
  kleinteile(bau) {
    this.klein = 1;
    bau();
    this.klein = 0;
  }
  /** Naht an der Ecke e: lauf rundum, ring und laengs = Abstand zur Ring- und zur Längsnaht (m, zu ihren beiden Seiten mit Vorzeichen). */
  naehe(e, lauf, ring, laengs) {
    this.naht[e * 3] = lauf;
    this.naht[e * 3 + 1] = ring;
    this.naht[e * 3 + 2] = laengs;
    return e;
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
   * Röhre aus Ringen quer zur Achse y. ringe[i] = { b Gelenk, y, rx, rz, x, z (Mitte), k, kipp und neig (Steigung nach +x und
   * nach +z) }, winkel: Richtungen der Ecken (0 = vorn, +z; wächst nach +x), fach(i, j): Farbe des Vierecks zwischen Ring i und
   * i + 1 ab Ecke j. o.offen: der Ring schließt sich nicht (Schürze, Haarvorhang). o.unten / o.oben: Spitze als Verschluss (Abstand
   * über den Rand hinaus, Farbe o.fUnten / o.fOben, Schatten o.kUnten). o.innen: die Innenseite, von außen nicht zu sehen. Ringe
   * laufen von unten nach oben oder umgekehrt. o.ring: Nummern der Ringe, an denen eine Naht rundum läuft, o.laengs(a): Abstand
   * (rad) des Winkels a von einer Naht längs der Röhre, auf ihren beiden Seiten mit verschiedenem Vorzeichen (o.nahtAn(f): nur in
   * diesen Fächern).
   */
  rohr(ringe, winkel, fach, o = {}) {
    const m = winkel.length;
    const merk = new Map();
    const hoehe = (r) => this.fuss[r.b][1] + r.y;
    const farbe = typeof fach === 'function' ? fach : () => fach;
    const seite = o.innen ? -1 : 1;
    // (vier Ecken auf den Diagonalen wären von vorn schmaler als der Kreis, für den sie stehen)
    const breit = m === 4 && !o.offen ? 1.17 : 1;
    // Nähte: weg = Weg längs der Röhre bis zu jedem Ring; rundum läuft der Winkel von hinten (−180°) bis hinten. Liegt dort und
    // vorn eine Ecke, spiegeln sich beide Hälften, sonst hat das hinterste Feld eigene Ecken (rum), damit die Stiche passen
    const naht = o.ring || o.laengs;
    const mitte = (r) => (r.rx + r.rz) / 2;
    const weg = [0];
    if (naht) for (let i = 1; i < ringe.length; i++) weg.push(weg[i - 1] + Math.hypot(hoehe(ringe[i]) - hoehe(ringe[i - 1]), mitte(ringe[i]) - mitte(ringe[i - 1])));
    const dreht = (a) => a - TAU * Math.round(a / TAU);
    const spiegel = naht && winkel.some((a) => Math.abs(dreht(a)) < 1e-6) && winkel.some((a) => Math.abs(Math.abs(dreht(a)) - Math.PI) < 1e-6);
    // (die Stiche einer Ringnaht richten sich nach ihrer eigenen Weite: Am Kragen sind es weniger als am Saum)
    const naechste = (i) => o.ring.reduce((a, b) => (Math.abs(weg[i] - weg[b]) < Math.abs(weg[i] - weg[a]) ? b : a));
    const umfang = ringe.map((_, i) => (naht ? mitte(ringe[o.ring ? naechste(i) : 0]) : 0));
    const hinten = (j) => o.ring && !spiegel && !o.offen && dreht(winkel[j % m]) > dreht(winkel[(j + 1) % m]);
    const ecke = (i, j, f, rum = 0) => {
      const jj = j % m;
      const key = ((rum * 32 + i) * 64 + jj) * 64 + f;
      let e = merk.get(key);
      if (e !== undefined) return e;
      const r = ringe[i];
      const a = winkel[jj];
      const s = Math.sin(a);
      const c = Math.cos(a);
      const v = ringe[Math.max(0, i - 1)];
      const w = ringe[Math.min(ringe.length - 1, i + 1)];
      const dh = hoehe(w) - hoehe(v);
      // (ein offener Rand schaut genau quer: Schräg gestellt wölbte er sich in der runden Form in Zacken)
      const dr = (i === 0 && o.unten === undefined) || (i === ringe.length - 1 && o.oben === undefined) ? 0 : (w.rx + w.rz - v.rx - v.rz) / 2;
      const len = Math.hypot(dh, dr) || 1;
      // Normale: quer nach außen, geneigt, wo die Röhre dicker oder dünner wird
      const hx = s / Math.max(r.rx, 1e-3);
      const hz = c / Math.max(r.rz, 1e-3);
      const hl = Math.hypot(hx, hz) || 1;
      const q = Math.abs(dh) / len;
      e = this.ecke(r.b, (r.x ?? 0) + s * r.rx * breit, r.y + (r.kipp ?? 0) * s * r.rx + (r.neig ?? 0) * c * r.rz, (r.z ?? 0) + c * r.rz * breit, (seite * hx * q) / hl, ((-seite * dr) / len) * Math.sign(dh || 1), (seite * hz * q) / hl, f, (r.k ?? 1) * (o.kj ? o.kj(i, jj) : 1), o.flach);
      merk.set(key, e);
      if (naht && (!o.nahtAn || o.nahtAn(f))) {
        const d = dreht(a);
        this.naehe(e, umfang[i] * (spiegel ? Math.abs(d) : d + rum * TAU), o.ring ? Math.min(...o.ring.map((nr) => Math.abs(weg[i] - weg[nr]))) : OHNE,
          o.laengs ? mitte(r) * o.laengs(d) : OHNE);
      }
      return e;
    };
    const teile = o.offen ? m - 1 : m;
    for (let i = 0; i < ringe.length - 1; i++) {
      for (let j = 0; j < teile; j++) {
        const f = farbe(i, j);
        if (f === null) continue;
        const h = hinten(j) ? 1 : 0;
        this.vier(ecke(i, j, f), ecke(i, j + 1, f, h), ecke(i + 1, j + 1, f, h), ecke(i + 1, j, f));
      }
    }
    for (const [ende, wie, f0] of [[0, o.unten, o.fUnten], [ringe.length - 1, o.oben, o.fOben]]) {
      if (wie === undefined) continue;
      const r = ringe[ende];
      const nach = ringe[ende ? ende - 1 : 1];
      const sg = Math.sign(hoehe(r) - hoehe(nach)) || (ende ? 1 : -1);
      for (let j = 0; j < teile; j++) {
        const f = f0 ?? farbe(ende ? ende - 1 : 0, j);
        const t = merk.get('t' + ende + f) ?? this.ecke(r.b, (r.x ?? 0) + (o.xSpitze ?? 0), r.y + sg * wie, r.z ?? 0, 0, sg, 0, f, (ende ? r.k : o.kUnten ?? r.k) ?? 1, o.flach);
        merk.set('t' + ende + f, t);
        this.drei(ecke(ende, j, f), ecke(ende, j + 1, f, hinten(j) ? 1 : 0), t);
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

  /**
   * Knopf am Gelenk b: eine Kuppel um p, sie schaut nach w, längs u rx und quer dazu ry weit und hoch hoch; tief: So weit
   * folgt ihr Rand der Wölbung darunter.
   */
  kuppe(b, { p, w, u = norm(Math.abs(w[1]) < 0.95 ? [w[2], 0, -w[0]] : [1, 0, 0]), v = kreuz(w, u) }, [rx, ry], hoch, f, { n = 6, tief = 0, k = 1 } = {}) {
    const R = ellipse(rx, ry, n, TAU / (2 * n)).map(([x, y]) => this.ecke(b, ...[0, 1, 2].map((i) => p[i] + u[i] * x + v[i] * y - w[i] * tief * (x * x + y * y)),
      ...[0, 1, 2].map((i) => w[i] * 0.7 + (u[i] * x) / rx * 0.72 + (v[i] * y) / ry * 0.72), f, k));
    const m = this.ecke(b, ...[0, 1, 2].map((i) => p[i] + w[i] * hoch), ...w, f, k);
    R.forEach((q, i) => this.drei(q, R[(i + 1) % n], m));
    return this;
  }

  /**
   * Kissen am Gelenk b: ein prall gestopfter Beutel, Mitte c, Kanten d (x, y, z). spitz: oben schmaler, kipp: Steigung nach
   * +z, kante: an ihr läuft seine Naht ringsum ('x' vorn und hinten, 'z' links und rechts).
   */
  kissen(b, [cx, cy, cz], [dx, dy, dz], f, { spitz = 1, kipp = 0, k = 1, kante = 'x', n = 8, o = {} } = {}) {
    const wi = n === 8 ? grad(27, 63, 117, 153, 207, 243, 297, 333) : rund(n);
    const ringe = [[-0.5, 0.66, 0.9], [-0.27, 1, 1], [0.27, misch(1, spitz, 0.75), 1], [0.5, 0.66 * spitz, 1.03]].map(([y, r, h]) => ({ b, x: cx, y: cy + y * dy, z: cz + y * dy * kipp, rx: r * dx * 0.55, rz: r * dz * 0.55, k: k * h }));
    return this.rohr(ringe, wi, f, { unten: 0.02 * dy, oben: 0.02 * dy, laengs: kante === 'x' ? Math.sin : (a) => -Math.cos(a), ...o });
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

  /** Schlauch am Gelenk b entlang der Punkte pts mit den Radien rs, n Ecken rundum; am Ende eine Spitze, am Anfang nur mit anfang. */
  schlauch(b, pts, rs, f, { n = 5, spitze = 0, anfang = null } = {}) {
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
    for (const [i, weit] of [[pts.length - 1, spitze], [0, anfang]]) {
      if (weit === null) continue;
      const { t, e } = reihen[i];
      const m = i ? 1 : -1;
      const q = this.ecke(b, ...pts[i].map((v, k) => v + m * t[k] * weit), ...t.map((v) => m * v), f);
      for (let j = 0; j < n; j++) this.drei(e[j], e[(j + 1) % n], q);
    }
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
    const ganz = new Uint8Array(n);
    // der Stoff (pluesch.js): stoff = Ort des Musters und Flor, naht = Lauf und Abstände
    const stoff = new Int16Array(n * 4);
    const naht = new Int16Array(n * 4);
    const kurz = (v, weite) => Math.round(Math.min(1, Math.max(-1, v / weite)) * 32767);
    for (let e = 0; e < n; e++) {
      const i = (neu[e] = ab[b[e]]++);
      const g = this.f[e] * 2;
      for (let a = 0; a < 3; a++) {
        stoff[i * 4 + a] = kurz((this.p[e * 3 + a] + fuss[b[e]][a]) * (a === 1 ? FLOR[g + 1] : 1), WEITE);
        naht[i * 4 + a] = kurz(this.naht[e * 3 + a], NAHT.weite);
      }
      stoff[i * 4 + 3] = this.flach[e] && FLOR[g] < 0.1 ? 0 : kurz(FLOR[g], 1);
      for (let a = 0; a < 3; a++) {
        p[i * 3 + a] = this.p[e * 3 + a];
        nn[i * 3 + a] = this.n[e * 3 + a];
      }
      f[i] = this.f[e];
      k[i] = this.k[e];
      flach[i] = this.flach[e];
      ganz[i] = this.ganz[e];
      y[i] = fuss[b[e]][1] + this.p[e * 3 + 1];
    }
    const i = Uint16Array.from(this.i);
    for (let e = 0; e < i.length; e++) i[e] = neu[i[e]];
    return { n, p, nn, f, k, y, flach, ganz, stoff, naht, zuege, zug: Uint16Array.from(zuege.flatMap(([g, , bis]) => [g * 12, bis])), i, fuss };
  }
}

/**
 * Runde Fassung des Kopfs: Jedes gewölbte Dreieck wird in vier geteilt. Die neuen Ecken liegen auf den Kanten und stehen
 * ab, wie die Normalen an deren Enden es verlangen (Hälfte einer Kurve durch beide, „PN-Dreieck“): Aus 13 Seiten werden runde
 * 26. Gerechnet wird das erst in der fertigen Haltung (gelenkig), deshalb reißt an keinem Gelenk etwas auf. Ebene Flächen und
 * Kleinteile bleiben, wie sie sind. (Der Körper hat in der runden Form gleich mehr Ecken rundum: Das kostet je Bild weniger
 * als neue Ecken auszurechnen, 23.12.2026.)
 * eigen: so viele Ecken hat das Teil selbst, n: samt den neuen. kanten: je neuer Ecke ihre beiden Enden und die Ecke, deren
 * Ort sie übernimmt (sie selbst, wenn sie ihn ausrechnet): An einer Farbgrenze oder einem Knick liegen mehrere Ecken
 * übereinander und wölben sich nur gemeinsam, sonst klaffte dort ein Spalt.
 */
function rundung(t) {
  const { p, nn, i: alt, flach, ganz, zuege, fuss, n } = t;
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
  const gewoelbt = (a, b, c) => !flach[a] && !ganz[a] && Math.min(punkt(a, b), punkt(b, c), punkt(a, c)) <= 0.9998;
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
  const laenger = (feld, breit = 1) => {
    const q = new feld.constructor(nr * breit);
    q.set(feld);
    return q;
  };
  const r = { ...t, eigen: n, n: nr, i: Uint16Array.from(i), kanten: new Uint16Array(neu.length * 3), f: laenger(t.f), k: laenger(t.k), y: laenger(t.y), flach: laenger(flach), stoff: laenger(t.stoff, 4), naht: laenger(t.naht, 4) };
  for (const { u, v, k, nr: e } of neu) {
    r.kanten.set([u, v, weit[k].nr], (e - n) * 3);
    r.f[e] = t.f[u];
    r.flach[e] = flach[u];
    r.k[e] = (t.k[u] + t.k[v]) / 2;
    r.y[e] = (t.y[u] + t.y[v]) / 2;
    for (let a = 0; a < 4; a++) {
      r.stoff[e * 4 + a] = (t.stoff[u * 4 + a] + t.stoff[v * 4 + a]) / 2;
      r.naht[e * 4 + a] = (t.naht[u * 4 + a] + t.naht[v * 4 + a]) / 2;
    }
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
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mal = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];

const grad = (...a) => a.map((v) => v * D);
// Teilung rundum (Grad, 0 = vorn). Kopf und Haare teilen sich eine: So liegt die Frisur überall gleich weit auf dem Kopf.
const KOPF = grad(0, 38, 76, 114, 157, 203, 246, 284, 322);
const KOPF_FERN = grad(0, 60, 120, 180, 240, 300);
// (die runde Form: Aus 13 Seiten werden durch rundung 26)
const KOPF_RUND = grad(0, 27, 53, 79, 105, 131, 160, 200, 229, 255, 281, 307, 333);
const teilung = (nah) => (nah === 2 ? KOPF_RUND : nah ? KOPF : KOPF_FERN);
// Rumpf: vorn ein schmales Feld (die offene Jacke, der Latz), hinten ein breites
const misch = (a, b, t) => a + (b - a) * t;
/** Wo der Ring am Schoß zwischen Hüfte (0) und Rocksaum (1) liegt. */
export const SCHOSS = 0.36;
const RUMPF = grad(-17, 17, 58, 105, 152, 208, 255, 302);
const RUMPF_FERN = grad(-20, 20, 76, 132, 180, 228, 284); // ab 34 m
const RUMPF_WEIT = grad(-21, 21, 103, 180, 257); // ab 60 m
const RUMPF_RUND = grad(-17, 17, 45, 73, 101, 129, 157, 203, 231, 259, 287, 315);
const umRumpf = (nah) => (nah === 2 ? RUMPF_RUND : nah ? RUMPF : RUMPF_FERN);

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
    ? { huefte: [0.192, 0.168], taille: [0.194, 0.172], brust: [0.166, 0.144], schulter: [0.122, 0.106], kragen: [0.082, 0.078] }
    : frau
      ? { huefte: [0.202, 0.168], taille: [0.186, 0.158], brust: [0.168, 0.142], schulter: [0.126, 0.104], kragen: [0.08, 0.076] }
      : { huefte: [0.196, 0.166], taille: [0.2, 0.172], brust: [0.182, 0.15], schulter: [0.136, 0.112], kragen: [0.088, 0.084] };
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
  const K = {
    ...M, w, span, frau, kind, bauch, look, saum, tief: tief * s - span * 0.02,
    hipX: M.hipX * 0.92,
    L1: M.bein / 2,
    A1: M.arm / 2,
    // so viel weiter vorn (Anteil des Arms) liegen die Hände im Sitzen, damit sie nicht im Saum stecken (haltung.js sitzen)
    vorStoff: (saum ? 0.1 : tief > 0.02 ? 0.2 : 0.15) + 0.04 * bauch,
    yTaille: M.hipY + span * (frau ? 0.42 : 0.36),
    yBrust: M.hipY + span * 0.74,
    yKragen: M.yN,
    schulterX: (frau ? 0.146 : kind ? 0.144 : 0.158) * w,
    // so weit reicht der Schuh vor und hinter den Knöchel (schuh)
    spitze: 1.46 * M.schuh,
    ferse: 0.6 * M.schuh,
    R: { huefte, taille: ring('taille', 0.16, 0.42), brust: ring('brust', 0.05, 0.12), schulter: ring('schulter'), kragen: ring('kragen') },
    kopfY: M.hals + M.hr * 0.94, // Kopfmitte über dem Halsansatz
  };
  K.huelle = aussen(K, 1); // (davor bleiben die Hände, haltung.js vorBauch)
  K.bauchVorn = Math.max(...K.huelle.map((r) => r.z + r.rz)); // (so viel Platz braucht er bis zum Tisch, haltung.js sitzen)
  return K;
}

/** Lage der Gelenke im geraden Stand. */
function stand(K) {
  const g = Array.from({ length: GELENKE }, () => [0, 0, 0]);
  g[J.becken] = [0, K.hipY, 0];
  g[J.brust] = [0, K.yTaille, 0];
  g[J.kopf] = [0, K.yN, 0];
  // (der Saum: am Rock folgt er den Knien, am Oberteil gibt er beim Gehen nach; der Schoß liegt zwischen Hüfte und Rocksaum)
  g[J.rock] = [0, K.hipY - (K.saum?.lang ?? K.tief), 0];
  if (K.saum) g[J.schoss] = [0, K.hipY + misch(K.saum.hy, -K.saum.lang, SCHOSS), 0];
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

// Eine Figur besteht aus vier Teilen: Beine, Rumpf mit Armen, Kopf, Zubehör, manche haben dazu Riemen, Schürze oder Hund (nur:
// wer eine dieser Angaben hat). Jeder Teil hängt nur an den genannten Angaben des Steckbriefs und wird einmal gebaut: So kleidet
// sich eine ganze Stadt aus ein paar Dutzend Teilen verschieden an.
const MASSE = ['s', 'statur', 'art', 'bauch'];
const TEILE = {
  beine: { bau: beine, von: [...MASSE, 'oben', 'unten', 'schuh', 'rockLang', 'eng', 'weit'] },
  rumpf: { bau: (N, K, nah) => (rumpf(N, K, nah), arme(N, K, nah)), von: [...MASSE, 'oben', 'unten', 'aermel', 'handschuh', 'rockLang', 'eng'] },
  kopf: { bau: kopf, von: ['s', 'haar', 'hut', 'bart', 'brille', 'braue', 'mund', 'bommel', 'portraet'] },
  zubehoer: { bau: zubehoer, von: [...MASSE, 'schal', 'rucksack', 'umhaenge', 'tasche', 'stock', 'schirm', 'telefon', 'gitarre', 'ballon'] },
  riemen: { bau: riemen, von: [...MASSE, 'oben', 'unten', 'rucksack', 'umhaenge', 'guertel', 'stern'], nur: ['rucksack', 'umhaenge', 'guertel', 'stern'] },
  schuerze: { bau: schuerze, von: [...MASSE, 'schuerze', 'oben', 'unten', 'schal'], nur: ['schuerze'] },
  hund: { bau: hund, von: ['hund'], nur: ['hund'] },
};
/** Dieselbe Figur für weit weg (lod 3): ein Drittel der Dreiecke, ohne Gesicht und Finger. */
const TEILE_WEIT = {
  koerperWeit: { bau: koerperWeit, von: [...MASSE, 'oben', 'unten', 'schuh', 'aermel', 'handschuh', 'rockLang', 'eng', 'weit', 'schuerze'] },
  kopfWeit: { bau: (N, K) => (kopfWeit(N, K), dehnen(N, K)), von: ['s', 'haar', 'hut', 'bart'] },
  dabeiWeit: { bau: dabeiWeit, von: [...MASSE, 'schal', 'rucksack', 'tasche', 'schirm', 'ballon'] },
  hund: TEILE.hund,
};
// (höchstens MERKEN Teile: Eine lange Fahrt sieht Tausende Menschen. Wer steht, hält seine Teile selbst fest)
const FERTIG = new Map();
const MERKEN = 1200;
/** Wie genau die Bauteile bauen (nah), je Form: 0 sparsam, 1 voll, 2 mit allem, was man nur aus der Nähe sieht (Umschläge, runde Gelenke). */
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
  for (const [name, { bau, von, nur }] of Object.entries(lod === 3 ? TEILE_WEIT : TEILE)) {
    if (nur && !nur.some((k) => look[k])) continue;
    const q = auszug(look, von);
    const steckbrief = JSON.stringify(q);
    let t = FERTIG.get(name + lod + steckbrief);
    if (!t) {
      const K = koerper(q);
      const N = new Netz(stand(K));
      bau(N, K, STUFE[lod]);
      t = N.fertig();
      if (lod === 2 && name === 'kopf') {
        yield;
        t = rundung(t);
      }
      if (FERTIG.size >= MERKEN) for (const alt of [...FERTIG.keys()].slice(0, MERKEN / 4)) FERTIG.delete(alt);
      FERTIG.set(name + lod + steckbrief, t);
      yield;
    }
    if (t.n) teile.push(t);
  }
  return { teile, K: koerper(look), n: teile.reduce((a, t) => a + t.n, 0), ecken: teile.reduce((a, t) => a + t.i.length, 0) };
}

/** Winkel a (rad) ab den Nähten links und rechts, nach vorn negativ, nach hinten positiv (Netz.rohr, laengs). */
const seitlich = (a) => Math.abs(a) - Math.PI / 2;
/** … bei der Jacke dazu an ihren Vorderkanten (±17°). */
const vorderkante = (a) => (Math.abs(a) < 20 * D ? 0 : seitlich(a));

function beine(N, K, nah) {
  const { look, s, R, L1 } = K;
  const fein = nah === 2;
  const mantel = look.oben === 'mantel';
  const rock = K.saum && !mantel;
  const kurz = look.unten === 'shorts';
  const wi = fein ? rund(10) : nah ? rund(6) : rund(4, TAU / 8);
  const stiefel = nah && look.schuh === 'stiefel';
  // Ein Hosenbein ist unten zu, im Schatten: Im Sitzen sieht man von vorn in eine kurze Hose, und hebt jemand beim Gehen den
  // Fuß, aus der Nähe von hinten auch in eine lange
  const zu = ({ b, y, rx, rz }) => {
    const e = wi.map((a) => N.ecke(b, Math.sin(a) * rx, y, Math.cos(a) * rz, 0, -1, 0, F.hose, 0.5));
    for (let i = 2; i < e.length; i++) N.drei(e[0], e[i - 1], e[i]);
  };
  // Becken: Hüfte und Bund, unten eine flache Spitze als Schritt (unter Rock und Kleid entfällt es). Vorn liegt es ein Stück
  // hinter den Beinen, hinten ist es voll. Unter dem Saum des Oberteils und im Schritt liegt ein weicher Schatten (k)
  if (!rock) {
    N.rohr([
      { b: J.becken, y: -K.span * 0.1, rx: K.hipX + K.oberschenkel * 0.8, rz: K.oberschenkel * 0.86, z: -0.2 * K.oberschenkel, k: 0.92 },
      { b: J.becken, y: K.span * 0.12, rx: R.huefte[0] * 0.88, rz: R.huefte[1] * 0.86, k: 0.8 },
    ], nah ? umRumpf(nah) : RUMPF_WEIT, F.hose, { unten: 0.06 * s, kUnten: 0.6 });
  }
  for (const [sx, os, kn, us, fu] of [[1, J.osL, J.knL, J.usL, J.fuL], [-1, J.osR, J.knR, J.usR, J.fuR]]) {
    const dick = K.kind ? 1.05 : K.frau ? 0.96 : 1;
    const ob = [K.oberschenkel * dick, K.oberschenkel * 1.06 * dick];
    // Von weitem ist der Schaft eines Stiefels das unterste Stück des Beins, ohne eigene Röhre
    const schaft = !nah && look.schuh === 'stiefel' ? [{ b: us, y: -L1 + 0.128 * s, rx: K.knoechel * 1.2, rz: K.knoechel * 1.3 }, { b: us, y: -L1 - 0.01 * s, rx: K.knoechel * 1.08, rz: K.knoechel * 1.2, k: 0.94 }] : null;
    const bein = (f) => (schaft ? (i) => (i < (f === F.bein ? 1 : 2) ? f : F.schuh) : f);
    // Knie: ein Ring am halben Gelenk. In der runden Form einer darüber und einer darunter: Gebeugt ist es außen rund, in der
    // Kniekehle legt sich der Stoff in eine Falte
    const knie = (rx, rz, q = {}) => (fein ? [{ b: os, y: -L1 + 0.45 * rx, rx, rz, ...q }, { b: us, y: -0.45 * rx, rx: rx * 0.98, rz: rz * 0.98, ...q }] : [{ b: kn, y: 0, rx, rz, ...q }]);
    if (rock || kurz) {
      // Rock und kurze Hose: das Bein ab ein Stück über dem Knie (Haut oder Strumpf). Der oberste Ring geht mit dem
      // Oberschenkel, am Unterschenkel stach er bei gebeugtem Knie vorn durch den Rock
      N.rohr([
        { b: os, y: -L1 + 0.135 * s, rx: K.knie * (nah ? 0.92 : 0.76), rz: K.knie * (nah ? 0.96 : 0.8) },
        ...(nah ? knie(K.knie * 0.86, K.knie * 0.94) : []),
        ...(nah ? [{ b: us, y: -L1 * 0.42, rx: K.knie * 0.84, rz: K.knie * 0.94, z: -0.008 * s }] : []),
        ...(schaft ?? [{ b: us, y: -L1 + (stiefel ? 0.03 : -0.012) * s, rx: K.knoechel * 0.86, rz: K.knoechel * 0.92 }]),
      ], wi, bein(F.bein));
      if (kurz) {
        const saum = { b: os, y: -L1 + 0.05 * s, rx: K.knie * (fein ? 1.22 : 1.28), rz: K.knie * (fein ? 1.28 : 1.34), k: 0.88 };
        N.rohr([
          { b: os, y: -0.01 * s, rx: ob[0] * 0.96, rz: ob[1] * 0.97 },
          ...(fein ? [{ b: os, y: -L1 + 0.115 * s, rx: K.knie * 1.34, rz: K.knie * 1.4 }] : []),
          saum,
        ], wi, F.hose, { ring: [fein ? 2 : 1], laengs: seitlich });
        if (nah) zu(saum);
      }
    } else {
      // Prall gestopft: über dem Saum am dicksten, dort eingezogen, darunter ein kleiner Umschlag
      const saum = (look.weit ?? 1.12) * K.knoechel;
      const prall = Math.max(saum * 1.24, K.knoechel * 1.4);
      const enden = stiefel
        ? [{ b: us, y: -L1 + 0.07 * s, rx: K.knoechel * 1.02, rz: K.knoechel * 1.1, k: 0.86 }]
        : fein
          ? [{ b: us, y: -L1 + 0.1 * s, rx: prall, rz: prall * 1.06 }, { b: us, y: -L1 + 0.044 * s, rx: saum * 1.07, rz: saum * 1.14, k: 0.86 }, { b: us, y: -L1 + 0.01 * s, rx: saum * 1.08, rz: saum * 1.15, k: 0.93 }]
          : schaft ?? [{ b: us, y: -L1 + 0.012 * s, rx: prall * 0.98, rz: prall * 1.05, k: 0.9 }];
      N.rohr([
        { b: os, y: mantel ? -L1 * 0.3 : -0.01 * s, rx: ob[0] * (nah ? 0.95 : 0.9), rz: ob[1] * (nah ? 0.97 : 0.92) },
        ...knie(K.knie * 1.17, K.knie * 1.22, { z: 0.004 * s }),
        ...enden,
      ], wi, bein(F.hose), { laengs: seitlich, ...(stiefel ? {} : { ring: [fein ? 4 : 2] }) });
      if (fein && !stiefel) zu(enden.at(-1));
    }
    schuh(N, K, fu, sx, nah);
    if (stiefel) {
      N.rohr([
        { b: us, y: -L1 - 0.02 * s, rx: K.knoechel * 1.04, rz: K.knoechel * 1.16 },
        ...(fein ? [{ b: us, y: -L1 + 0.07 * s, rx: K.knoechel * 1.16, rz: K.knoechel * 1.26, k: 0.9 }, { b: us, y: -L1 + 0.1 * s, rx: K.knoechel * 1.36, rz: K.knoechel * 1.46 }] : []),
        { b: us, y: -L1 + 0.128 * s, rx: K.knoechel * 1.2, rz: K.knoechel * 1.3, k: 0.94 },
      ], wi, F.schuh, fein ? { ring: [1] } : {});
    }
  }
  if (!K.saum || einStueck(look)) return;
  N.rohr([...schoss(K, nah), rockbund(K)], umRumpf(nah), F.hose, nah ? { ring: [0], laengs: seitlich } : {});
  saumZu(N, K, umRumpf(nah), F.hose, nah);
}

/** Mantel und Kleid sind vom Kragen bis zum Saum ein Stück (rumpf), ein Rock ist ein Teil für sich. */
const einStueck = (look) => /^(mantel|kleid)$/.test(look.oben);
/** Rock, Kleid und Mantel um die Oberschenkel, vom Saum bis zur Hüfte. */
const schoss = ({ saum }, nah) => [
  { b: J.rock, y: 0, rx: saum.rx, rz: saum.rz, k: 0.93 },
  // (der Schoß: im Stehen liegt dieser Ring auf der geraden Linie, wer sitzt, der sitzt auf ihm)
  ...(nah ? [{ b: J.schoss, y: 0, rx: saum.mx, rz: saum.mz, k: 0.96 }] : []),
  { b: J.becken, y: saum.hy, rx: saum.hx, rz: saum.hz, k: 0.98 },
];
/** Der Bund eines Rocks: über dem Oberteil, das in ihm steckt, sonst darunter. */
const rockbund = ({ look, s, R, hipY, yTaille, bauch }) => (ueberRock(look)
  ? { b: J.becken, y: 0.075 * s, rx: R.huefte[0] * 0.8, rz: R.huefte[1] * 0.8 }
  : { b: J.becken, y: yTaille - hipY + 0.012 * s, rx: R.taille[0] * 1.075, rz: R.taille[1] * 1.085, z: bauch * 0.03 * s });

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
/** Trägt sie etwas Offenes über dem Oberteil? */
const drueberOffen = (look) => /^(jacke|mantel|weste)$/.test(look.oben);
/** So viel weiter als der Körper ist ein Oberteil: überall um DICK, an der Taille noch einmal um taillenweit. */
const DICK = { jacke: 1.05, mantel: 1.05, weste: 1.05, hoodie: 1.02, pulli: 1.02 };
/** So weit (m, Erwachsener) reichen die Spitzen des umgelegten Kragens herab. */
const KRAGEN = { mantel: 0.13, jacke: 0.1, weste: 0.1, hemd: 0.06, uniform: 0.06 };
/** Er steht am Hals um den Anteil weit ab, seine Spitzen liegen x neben der Mitte. */
const kragenform = ({ look, R }) => {
  const weit = (drueberOffen(look) ? 1.12 : 1.04) * 1.03;
  return { weit, x: Math.sin(13 * D) * R.kragen[0] * weit * 2.5 };
};
const taillenweit = (look) => (ueberRock(look) ? 1.12 : /^(hoodie|pulli)$/.test(look.oben) ? 1.06 : 1);
/** Das Oberteil am Gelenk 'brust': seine Ringe an Taille, Brust, Schulter und Kragen (N.rohr). */
const oberteil = (K) => {
  const { look, s, R } = K;
  const ring = (y, k, f, mehr) => ({ b: J.brust, y: y - K.yTaille, rx: R[k][0] * f, rz: R[k][1] * f, z: 0, ...mehr });
  const dick = DICK[look.oben] ?? 1;
  return [
    ring(K.yTaille, 'taille', dick * taillenweit(look), { z: K.bauch * 0.03 * s }),
    ring(K.yBrust, 'brust', dick, { z: ((K.frau ? 0.014 : 0) + K.bauch * 0.008) * s, k: 1.01 }),
    ring(K.yS + (K.yN - K.yS) * 0.34, 'schulter', dick, { k: 1.03 }),
    ring(K.yN, 'kragen', drueberOffen(look) ? 1.1 : 1),
  ];
};
/**
 * … und seine Ringe unter der Taille: der Saum über dem Hosenbund. Mantel und Kleid gehen weiter bis zu ihrem Saum. In einem Rock
 * verschwinden Bluse und T-Shirt, Pullover und Jacke hängen über ihm (sonst lägen beide Stoffe gleich weit außen, und der eine
 * schaute in Zacken durch den anderen).
 */
function unterteil(K, nah) {
  const { look, s, R } = K;
  const X = (f) => ({ rx: R.huefte[0] * (DICK[look.oben] ?? 1) * f, rz: R.huefte[1] * (DICK[look.oben] ?? 1) * f });
  if (einStueck(look)) return schoss(K, nah);
  if (K.saum) return [ueberRock(look) ? { b: J.becken, y: 0.012 * s, ...X(1.13), k: 0.95 } : { b: J.becken, y: -K.tief, ...X(0.86), k: 0.95 }];
  if (look.oben === 'latz' && nah) return [{ b: J.rock, y: 0, ...X(1.06), k: 0.93 }, { b: J.rock, y: 0.07 * s, ...X(1.1), k: 0.99 }];
  // (der Saum ist eingezogen, darüber ist der Bauch prall; in der runden Form hängt darunter ein kleiner Umschlag)
  return [
    ...(nah === 2 ? [{ b: J.rock, y: -0.004 * s, ...X(1.08), k: 0.9 }, { b: J.rock, y: 0.03 * s, ...X(1.04), k: 0.85 }] : [{ b: J.rock, y: 0, ...X(nah ? 1.05 : 1.03), k: 0.88 }]),
    ...(nah ? [{ b: J.rock, y: (nah === 2 ? 0.085 : 0.06) * s, ...X(1.13), k: 0.99 }] : []),
  ];
}
/** Der Stoff, der am Rumpf außen liegt, von der Hüfte bis zum Kragen: Ringe { y (über der Taille), rx, rz, z } im Stand. */
function aussen(K, nah) {
  const hoch = { [J.becken]: K.hipY, [J.brust]: K.yTaille, [J.rock]: K.hipY - K.tief };
  const drin = K.saum && !einStueck(K.look) && !ueberRock(K.look); // (das Oberteil steckt im Rock)
  const ringe = drin ? [schoss(K).at(-1), rockbund(K), ...oberteil(K).slice(1)] : [unterteil(K, nah).at(-1), ...oberteil(K)];
  return ringe.map(({ b, y, rx, rz, z = 0 }) => ({ y: hoch[b] + y - K.yTaille, rx, rz, z }));
}
/** Sein Querschnitt [rx, rz, z] in der Höhe y über der Taille. */
function querschnitt(H, y) {
  let i = 1;
  while (i < H.length - 1 && H[i].y < y) i++;
  const [u, o] = [H[i - 1], H[i]];
  const t = Math.min(1, Math.max(0, (y - u.y) / (o.y - u.y)));
  return [misch(u.rx, o.rx, t), misch(u.rz, o.rz, t), misch(u.z, o.z, t)];
}
/** Der Rumpf ist ein Vieleck mit Ecken bei wi: So weit (Anteil) reicht es in der Richtung a (0 = vorn) an die Ellipse durch diese Ecken. */
function vieleck(wi, a) {
  const q = a - TAU * Math.floor((a - wi[0]) / TAU);
  let j = wi.length - 1;
  while (wi[j] > q) j--;
  const halb = ((wi[j + 1] ?? wi[0] + TAU) - wi[j]) / 2;
  return Math.cos(halb) / Math.cos(q - wi[j] - halb);
}

function schuh(N, K, b, sx, nah) {
  const { look } = K;
  const q = K.schuh / 0.079; // Maßstab: Schuh eines Erwachsenen
  const y0 = -K.ANK;
  if (!nah) {
    // Ein stumpfer Keil: unten vier Ecken, oben der Spann und die Kappe. Unten hat er die Farbe der hellen Sohle, sie verläuft
    // nach oben in den Schuh
    const hell = look.schuh !== 'schuh';
    const [e, t] = [[[-0.042, -0.05], [0.042, -0.05], [0.046, 0.108], [-0.046, 0.108]], [[-0.03, -0.035, 0.092], [0.03, -0.035, 0.092], [0.034, 0.078, 0.066], [-0.034, 0.078, 0.066]]]
      .map((l) => l.map(([x, z, y = 0]) => N.ecke(b, x * q, y0 + y * q, z * q, x, y ? 0.08 : 0.01, z - 0.03, y || !hell ? F.schuh : F.sohle, y ? 1 : hell ? 0.5 : 0.92)));
    e.forEach((v, i) => N.vier(v, e[(i + 1) % 4], t[(i + 1) % 4], t[i]));
    N.vier(...t);
    // (hebt sich die Ferse, sieht man von hinten die Sohle)
    const u = [e[0], e[1], e[2], e[3]].map((v) => N.ecke(b, N.p[v * 3], y0, N.p[v * 3 + 2], 0, -1, 0, F.sohle, 0.7));
    N.vier(...u);
    return;
  }
  // Ein praller runder Schuh: Ringe um die Mitte, unten eingezogen, die Kappe vorn hoch und dick
  const m = nah === 2 ? 10 : 6;
  const wi = rund(m);
  const sohle = look.schuh !== 'schuh' ? 0.03 : 0.018;
  const ring = (y, eng, f, dy, k = 1, zur = 0) => wi.map((a) => {
    const [sn, cs] = [Math.sin(a), Math.cos(a)];
    const x = sn * 0.052 * eng * (1 + 0.1 * cs) - 0.004 * sx * Math.max(0, cs);
    const z = 0.0335 + cs * 0.0915 * eng - zur;
    return N.ecke(b, x * q, y0 + y * q, z * q, sn / 0.052, dy / 0.06, cs / 0.0915, f, k);
  });
  const band = (A, B) => A.forEach((_, i) => N.vier(A[i], A[(i + 1) % m], B[(i + 1) % m], B[i]));
  band(ring(0, 0.9, F.sohle, -0.6, 0.86), ring(sohle, 1.02, F.sohle, 0.1));
  const o = nah === 2 ? [ring(sohle, 0.96, F.schuh, -0.35, 0.82), ring(sohle + 0.026, 1, F.schuh, 0.35)] : [ring(sohle, 1, F.schuh, 0.1, 0.9)];
  const o3 = ring(0.092, nah === 2 ? 0.62 : 0.68, F.schuh, 1.2, 1.02, 0.008);
  o.push(o3);
  for (let i = 1; i < o.length; i++) band(o[i - 1], o[i]);
  const oben = N.ecke(b, 0, y0 + 0.106 * q, 0.012 * q, 0, 1, 0, F.schuh);
  o3.forEach((e, i) => N.drei(e, o3[(i + 1) % m], oben));
  // Unterseite: beim Abrollen sieht man von hinten darunter
  const u = ring(0, 0.9, F.sohle, -40, 0.72);
  for (let i = 2; i < m; i++) N.drei(u[0], u[i - 1], u[i]);
}

function rumpf(N, K, nah) {
  const { look, s, R } = K;
  const wi = umRumpf(nah);
  const b = J.brust;
  const y = (v) => v - K.yTaille; // Höhe über dem Boden → Koordinate am Gelenk 'brust'
  const o = look.oben;
  const jacke = drueberOffen(look);
  const latz = o === 'latz';
  // Oberteil von unten nach oben: Saum, Taille, Brust, Schulter (von weitem ohne sie), Kragen
  const saum = unterteil(K, nah);
  const ringe = [...saum, ...oberteil(K)];
  if (!nah) ringe.splice(-2, 1);
  if (nah) ringe.at(-1).k = 0.88; // (unter dem Kinn liegt Schatten)
  const n = ringe.length;
  const amSaum = einStueck(look) ? [0] : K.saum || latz ? [] : [saum.length - 2];
  const naehte = nah ? { ring: [...amSaum, n - 1], laengs: jacke ? vorderkante : seitlich, nahtAn: (f) => f !== F.zweit || !jacke } : {};
  // Vorn das schmale Feld: offene Jacke (was darunter getragen wird), beim geschlossenen Mantel die Knopfleiste
  const fach = (i, j) => {
    if (jacke && j === 0 && i < n - 1) return F.zweit;
    if (latz && (i < n - (nah ? 3 : 2) || (nah && i === n - 3 && (j < 2 || j === wi.length - 1)))) return F.hose;
    if (o === 'streifen' && i === n - (nah ? 3 : 2)) return F.zweit; // (von der Brust zur Schulter, ohne ihren Ring bis zum Kragen)
    return F.oben;
  };
  N.rohr(ringe, wi, fach, { oben: nah ? 0.012 * s : 0, fOben: jacke || o === 'hemd' ? F.zweit : F.oben, ...naehte });
  if (einStueck(look)) saumZu(N, K, wi, F.oben, nah);
  const H = aussen(K, nah);
  if (nah === 2) knoepfe(N, K, H);
  const yk = y(K.yN);
  const [kx, kz] = R.kragen;
  if (!nah) return;
  // Hals: Man sieht ihn nur aus der Nähe, wenn sich der Kopf neigt
  N.rohr([
    { b, y: yk - 0.02 * s, rx: kx * 0.8, rz: kz * 0.84, k: 0.7 },
    { b: J.kopf, y: K.kopfY - K.hr * 0.66, rx: kx * 0.8, rz: kz * 0.84, k: 0.8 },
  ], rund(6), F.haut);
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
  } else if (KRAGEN[o]) {
    // Umgelegter Kragen: innen am Hals, außen liegt er auf der Schulter, vorn mit zwei Spitzen auf der Brust
    const wk = [13 * D, ...wi.filter((w) => w > 20 * D && w < 340 * D), 347 * D];
    const { weit: d, x: spitze } = kragenform(K);
    const f = o === 'hemd' ? F.zweit : F.oben;
    const inn = [];
    const aus = [];
    // (vorn, x neben der Mitte: 1 cm über dem Stoff)
    const vorne = (x, h, sn, cs) => {
      const [rx, rz, z] = querschnitt(H, h);
      return N.ecke(b, x, h, z + rz * Math.sqrt(1 - (x / rx) ** 2) + 0.01 * s, sn, 0.7, cs, f);
    };
    wk.forEach((w, i) => {
      const ende = i === 0 || i === wk.length - 1;
      const [sn, cs] = [Math.sin(w), Math.cos(w)];
      inn.push(N.ecke(b, sn * kx * d, yk + (ende ? 0.006 : 0.03) * s, cs * kz * d, sn, 0.9, cs, f, 1.04));
      if (ende) return aus.push(vorne(Math.sign(sn) * spitze, yk - KRAGEN[o] * s, sn, cs)); // (die Spitzen liegen weiter außen als der Winkel am Hals)
      const h = yk - 0.026 * s;
      const [rx, rz, z] = querschnitt(H, h);
      return aus.push(N.ecke(b, sn * (rx + 0.012 * s), h, z + cs * (rz + 0.012 * s), sn, 0.7, cs, f));
    });
    for (let i = 1; i < wk.length - 2; i++) N.vier(inn[i], inn[i + 1], aus[i + 1], aus[i]);
    // Auf dem Weg zur Spitze geht er über die Rundung der Schulter: Dort hat sein Rand noch eine Ecke, sonst stünde sie hindurch
    const hs = oberteil(K)[2].y;
    const t = (yk + 0.006 * s - hs) / ((KRAGEN[o] + 0.006) * s);
    const mitten = [];
    for (const [i, k, m] of [[0, 1, 1], [wk.length - 1, wk.length - 2, -1]]) {
      const [sn, cs] = [Math.sin(wk[i]), Math.cos(wk[i])];
      const mitte = vorne(misch(sn * kx * d, m * spitze, t), hs, sn, cs);
      mitten.push(mitte);
      for (const [a, c, e] of [[inn[i], inn[k], aus[k]], [inn[i], aus[k], mitte], [mitte, aus[k], aus[i]]]) N.drei(...(m > 0 ? [a, c, e] : [a, e, c]));
    }
    // Außen ist er gesäumt: In der Farbe der Jacke sähe man sonst nicht, wo er aufhört
    einfassen(N, aus, [...inn, ...mitten]);
  }
}

/** Naht an einem Rand entlang (Ecken der Reihe nach, alle an einem Gelenk): Die Ecken innen wissen, wie weit er weg ist und wo daran. */
function einfassen(N, rand, innen) {
  const ort = (e) => N.p.slice(e * 3, e * 3 + 3);
  const punkte = rand.map(ort);
  const weg = [0];
  for (let i = 1; i < punkte.length; i++) weg.push(weg[i - 1] + Math.hypot(...punkte[i].map((v, k) => v - punkte[i - 1][k])));
  rand.forEach((e, i) => N.naehe(e, weg[i], 0, OHNE));
  for (const e of innen) {
    const p = ort(e);
    let [ab, lauf] = [Infinity, 0];
    for (let i = 1; i < punkte.length; i++) {
      const [a, l] = [punkte[i - 1], weg[i] - weg[i - 1]];
      const r = punkte[i].map((v, k) => (v - a[k]) / l);
      const t = Math.min(l, Math.max(0, r.reduce((u, v, k) => u + v * (p[k] - a[k]), 0)));
      const d = Math.hypot(...p.map((v, k) => v - a[k] - r[k] * t));
      if (d < ab) [ab, lauf] = [d, weg[i - 1] + t];
    }
    N.naehe(e, lauf, ab, OHNE);
  }
}

/** Runde Knöpfe vorn auf Hemd, Mantel, Uniform und am Latz, in diesen Farben. H: der Stoff darunter (aussen). */
const KNOEPFE = { hemd: F.zweit, mantel: F.dunkel, uniform: F.gold, latz: F.gold };
function knoepfe(N, K, H) {
  const { s } = K;
  const o = K.look.oben;
  const f = KNOEPFE[o];
  if (f === undefined) return;
  const an = (y, x = 0) => {
    const [rx, rz, z] = querschnitt(H, y);
    N.kuppe(J.brust, { p: [x, y, z + rz * 0.985 * Math.sqrt(1 - (x / rx) ** 2)], w: norm([x / rx, 0.1, 1]) }, [0.017 * s, 0.017 * s], 0.011 * s, f);
  };
  const oben = K.yBrust - K.yTaille;
  if (o === 'latz') for (const sx of [-1, 1]) an(oben + 0.02 * s, sx * 0.062 * s);
  else for (const y of o === 'mantel' ? [0.02, -0.09] : [0.045, -0.05, -0.145]) an(oben + y * s);
}

function arme(N, K, nah) {
  arm(N, K, nah, 1, J.oaL, J.ebL, J.uaL);
  arm(N, K, nah, -1, J.oaR, J.ebR, J.uaR);
}
/** Ein Arm an seinen drei Gelenken, sx: +1 links, −1 rechts. */
function arm(N, K, nah, sx, oa, ebg, ua) {
  const { look, A1 } = K;
  const wi = nah === 2 ? rund(10) : nah ? rund(6) : rund(4, TAU / 8);
  const o = look.oben;
  const dick = o === 'jacke' || o === 'mantel' ? 1.22 : o === 'hoodie' || o === 'pulli' ? 1.18 : 1.12;
  const schmal = K.frau ? 0.92 : 1;
  const kurz = look.aermel === 'kurz';
  const aermel = o === 'weste' || o === 'latz' ? F.zweit : F.oben;
  const ob = K.oberarm * dick * schmal;
  const eb = K.ellbogen * dick * schmal;
  const hg = K.handgelenk * dick * schmal;
  const haut = schmal * 0.98;
  // Schulter: der oberste Ring steht schräg (innen höher), die Kuppe liegt im Rumpf. So läuft die Schulter rund aus
  const schulter = [
    { b: oa, y: 0, rx: ob * 0.97, rz: ob * 1.04, kipp: -sx * 0.4 },
    ...(nah === 2 ? [{ b: oa, y: ob * 0.46, rx: ob * 0.7, rz: ob * 0.76, x: -sx * ob * 0.2, kipp: -sx * 0.5 }] : []),
  ];
  const kuppe = nah === 2 ? { oben: ob * 0.3, xSpitze: -sx * ob * 0.4 } : { oben: ob * 0.72, xSpitze: -sx * ob * 0.34 };
  // Ellbogen: ein Ring darüber und einer darunter, hinten dicht beieinander (er bleibt rund), in der Beuge weit auseinander (dort
  // schöbe sich der Stoff sonst übereinander). Von weitem ist es nur einer: Weit angewinkelt steht er spitz ab
  const ellbogen = (rx, rz) => (nah
    ? [{ b: ua, y: -0.85 * rx, neig: -0.75, rx: rx * 0.98, rz: rz * 0.98 }, { b: oa, y: -A1 + 0.85 * rx, neig: 0.75, rx, rz }]
    : [{ b: ebg, y: 0, rx, rz }]);
  // (der Ärmel ist unten zu, innen dunkel: Sonst sähe man neben dem Arm und neben der Hand durch ihn hindurch)
  const zu = { unten: 0, kUnten: 0.5 };
  if (kurz) {
    N.rohr([
      { b: oa, y: -A1 * 0.64, rx: ob * (nah === 2 ? 1 : 1.06), rz: ob * (nah === 2 ? 1.06 : 1.12), k: 0.86 },
      ...(nah === 2 ? [{ b: oa, y: -A1 * 0.42, rx: ob * 1.13, rz: ob * 1.19 }] : []),
      ...schulter,
    ], wi, aermel, { ...kuppe, ...(nah ? { ring: [0], ...zu } : {}) });
    N.rohr([
      // (er endet im Fäustling)
      { b: ua, y: -A1 + K.hand * (nah ? 0.2 : 0.55), rx: K.hand * (nah ? 0.5 : 0.42) * schmal, rz: K.hand * (nah ? 0.62 : 0.52) * schmal },
      ...(nah === 2 ? [{ b: ua, y: -A1 + K.hand * 1.25, rx: K.handgelenk * haut * 0.98, rz: K.handgelenk * haut * 1.04 }] : []),
      ...ellbogen(K.ellbogen * haut, K.ellbogen * haut * 1.05),
      { b: oa, y: -A1 * 0.52, rx: K.ellbogen * haut * 1.06, rz: K.ellbogen * haut * 1.12, k: 0.86 },
    ], wi, F.haut);
  } else {
    N.rohr([
      ...(nah === 2
        ? [{ b: ua, y: -A1 + K.hand * 0.6, rx: hg * 1.06, rz: hg * 1.12, k: 0.93 }, { b: ua, y: -A1 + K.hand * 1.08, rx: hg * 1.05, rz: hg * 1.1, k: 0.85 }, { b: ua, y: -A1 + K.hand * 1.9, rx: hg * 1.27, rz: hg * 1.33 }]
        : [{ b: ua, y: -A1 + K.hand * 0.72, rx: hg * (nah ? 1.14 : 1.02), rz: hg * (nah ? 1.2 : 1.06), k: 0.88 }]),
      ...ellbogen(eb * 1.04, eb * 1.1),
      ...schulter,
    ], wi, aermel, { ...kuppe, ...(nah ? { ring: [nah - 1], ...zu } : {}) });
  }
  hand(N, K, ua, sx, nah);
}

/** Fäustling: flach, länger als breit, die Handfläche zum Körper, der Daumen liegt vorn an. */
function hand(N, K, b, sx, nah) {
  const h = K.hand * (K.frau ? 0.9 : 1);
  const y = -K.A1;
  const f = K.look.handschuh ? F.schal : F.haut;
  if (!nah) {
    N.kugel(b, [0, y + 0.1 * h, 0], [h * 0.84, h * 1.06, h * 0.98], f, { ws: 4, hs: 2 });
    return;
  }
  N.rohr([
    { b, y: y - h * 0.92, rx: h * 0.46, rz: h * 0.58, k: 0.97 },
    ...(nah === 2 ? [{ b, y: y - h * 0.52, rx: h * 0.7, rz: h * 0.9 }] : []),
    { b, y: y - (nah === 2 ? 0 : 0.1) * h, rx: h * 0.76, rz: h * 0.97 },
    { b, y: y + h * 0.95, rx: h * 0.52, rz: h * 0.58, k: 0.85 },
  ], rund(nah === 2 ? 8 : 6), f, { unten: h * 0.2 });
  N.schlauch(b, [[-sx * h * 0.05, y + h * 0.36, h * 0.46], [-sx * h * 0.16, y - h * 0.08, h * 1.0]], [h * 0.36, h * 0.32], f, { n: nah === 2 ? 6 : 4, spitze: h * 0.22 });
}

// --- Kopf, Gesicht, Haare --------------------------------------------------------------------------------------------
/** Punkt auf dem Kopf (Koordinaten am Gelenk 'kopf'): Richtung az, Breite la (Grad), auf = Abstand (Anteil des Radius). */
const LAT = [-56, -22, 14, 48]; // Breiten der Ringe des Kopfs
const LAT_FERN = [-46, -6, 36];
const LAT_RUND = [-66, -40, -13, 14, 41, 66];
// Volle Wangen, zum Kinn schmaler
const wange = (la) => 1 + 0.045 * Math.exp(-(((la + 22) / 22) ** 2)) - 0.05 * Math.max(0, (-la - 40) / 50);
/** Der Kopf ist wie bei einem Kuscheltier breiter als hoch: So weit wird, was an ihm sitzt, am Ende gestreckt (x, y, z). */
export const BREIT = [1.09, 0.985, 1.03];
/** Punkt auf dem fertigen Kopf (gestreckt), für alles, was eine Szene daraufsetzt. */
export function amKopf(K, az, la, auf = 1) {
  const { p, n } = amRund(K, az, la, auf);
  return { p: p.map((v, i) => (i === 1 ? K.kopfY + (v - K.kopfY) * BREIT[1] : v * BREIT[i])), n: norm(n.map((v, i) => v / BREIT[i])) };
}
/** Streckt alles, was bisher am Gelenk 'kopf' hängt. */
function dehnen(N, K) {
  for (let e = 0; e < N.b.length; e++) {
    if (N.b[e] !== J.kopf) continue;
    for (let i = 0; i < 3; i++) {
      const m = i === 1 ? K.kopfY : 0;
      N.p[e * 3 + i] = m + (N.p[e * 3 + i] - m) * BREIT[i];
      N.n[e * 3 + i] /= BREIT[i];
    }
    const l = Math.hypot(N.n[e * 3], N.n[e * 3 + 1], N.n[e * 3 + 2]) || 1;
    for (let i = 0; i < 3; i++) N.n[e * 3 + i] /= l;
  }
}
function amRund(K, az, la, auf = 1) {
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
  const wi = teilung(nah);
  // (von weitem ist ein Vollbart eine Farbe am Kinn, bis zum ersten Ring)
  const baertig = !nah && look.bart === 'voll';
  const lat = nah === 2 ? LAT_RUND : nah ? LAT : baertig ? [-24, 0, LAT_FERN[2]] : LAT_FERN;
  const reihe = (la, f) => wi.map((az) => {
    const q = amRund(K, az, la);
    return N.ecke(b, ...q.p, ...q.n, f, la < -40 ? 0.93 : 1);
  });
  const e = lat.map((la) => reihe(la, F.haut));
  const kinn = baertig ? [reihe(-52, F.haar), reihe(lat[0], F.haar)] : [e[0]];
  // (von weitem ist der Kopf unter Haar und Hut oben offen)
  const pol = (nah || /^(glatze|kahl)$/.test(look.haar) ? [-90, 90] : [-90]).map((la) => {
    const q = amRund(K, 0, la);
    return N.ecke(b, 0, q.p[1], la < 0 ? 0.05 * K.hr : 0, 0, Math.sign(la), 0, baertig && la < 0 ? F.haar : F.haut, la < 0 ? 0.86 : 1);
  });
  const m = wi.length;
  for (let j = 0; j < m; j++) {
    const j1 = (j + 1) % m;
    N.drei(kinn[0][j], kinn[0][j1], pol[0]);
    if (baertig) N.vier(kinn[0][j], kinn[0][j1], kinn[1][j1], kinn[1][j]);
    if (pol.length > 1) N.drei(e.at(-1)[j], e.at(-1)[j1], pol[1]);
    for (let i = 0; i < lat.length - 1; i++) N.vier(e[i][j], e[i][j1], e[i + 1][j1], e[i + 1][j]);
  }
  K.fein = nah === 2;
  // look.portraet: Dieses Gesicht füllt auch einmal das ganze Bild (die Kellnerin bei Ed Debbie’s, xxl/eddebevics.js). Augen und
  // Nase sind dann wirklich rund, sonst zählt man ihre Ecken.
  K.portraet = K.fein && !!look.portraet;
  if (nah) N.kleinteile(() => gesicht(N, K));
  else augenFern(N, K);
  haare(N, K, nah);
  if (look.hut) HUETE[look.hut]?.(N, K, nah);
  dehnen(N, K);
}

/** Ebene am Kopf bei az, la (Grad): Ort p, Blick w, Achsen u (nach links) und v (nach oben). */
function anlage(K, az, la, auf) {
  const { p, n } = amRund(K, az * D, la, auf);
  const w = norm(n);
  const u = norm([w[2], 0, -w[0]]);
  return { p, w, u, v: [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]] };
}
/**
 * Fläche dicht am Kopf bei az, la (Grad): Punkte [x, y] in ihrer Ebene (Anteil des Kopfradius). mitte: Farbe des
 * Mittelpunkts (Fächer), sonst liegt der Umriss allein; rund: Normalen wie die Haut darunter (für die weichen Wangen).
 * Auf dem runden Kopf (K.fein) liegt sie ein Stück weiter außen und folgt seiner Wölbung.
 */
function auflage(N, K, az, la, auf, f, pts, { mitte = null, k = 1, kippen = 0, rund: wieHaut = false, band = false } = {}) {
  const dicht = K.fein && auf < 1.04; // liegt auf der runden Haut: jeder Punkt für sich, wie Filz
  if (dicht && mitte === null && !band) mitte = f;
  const { p, w, u, v } = anlage(K, az, la, auf);
  const c = Math.cos(kippen);
  const s = Math.sin(kippen);
  const r = K.hr;
  const e = (x, y, ff) => {
    const X = x * c - y * s;
    const Y = x * s + y * c;
    if (dicht) {
      // (die Wange läuft am Rand in die Haut aus)
      const q = amRund(K, az * D + X / Math.cos(la * D), la + Y / D, auf + (wieHaut && (x || y) ? -0.002 : 0.014));
      return N.ecke(J.kopf, ...q.p, ...q.n, ff, k, !wieHaut);
    }
    // (am Rand folgt die Fläche der Rundung des Kopfs)
    const tief = wieHaut ? (x * x + y * y) * 0.42 * r : 0;
    const q = [0, 1, 2].map((i) => p[i] + (u[i] * X + v[i] * Y) * r - w[i] * tief);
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
/** Knopf bei az, la (Grad): eine glänzende Kuppel mit den Halbachsen rx, ry, in der Mitte hoch über dem Kopf, darauf oben ein Glanzpunkt. */
function knopf(N, K, az, la, [rx, ry], f, hoch = 0.06) {
  const { fein, portraet, hr: r } = K;
  const A = anlage(K, az, la, portraet ? 1.03 : fein ? 1.03 : 0.995);
  N.kuppe(J.kopf, A, [rx * r, ry * r], hoch * r, f, { n: portraet ? 28 : fein ? 12 : 8, tief: fein ? 0.85 / r : 0 });
  const { p, w, u, v } = A;
  // (oben ein großer Glanzpunkt, aus der Nähe schräg darunter ein kleiner)
  for (const [gx, gy, gr, n] of [[-0.055, 0.075, 0.052, portraet ? 18 : fein ? 8 : 5], ...(fein ? [[0.05, -0.07, 0.024, portraet ? 12 : 5]] : [])]) {
    const glanz = ellipse(gr, gr * 1.08, n, 0.3).map(([a, b]) => {
      const [x, y] = [a + gx, b + gy];
      const auf = hoch * (1 - (x / rx) ** 2 - (y / ry) ** 2) + 0.012;
      return N.ecke(J.kopf, ...[0, 1, 2].map((i) => p[i] + (u[i] * x + v[i] * y + w[i] * auf) * r), ...w, F.glanz, 1, true);
    });
    for (let i = 1; i < glanz.length - 1; i++) N.drei(glanz[0], glanz[i], glanz[i + 1]);
  }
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
/** Ring zwischen zwei Ellipsen, für auflage mit band. */
const reif = (rx, ry, dick, n) => [1 - dick, 1].flatMap((q) => ellipse(rx * q, ry * q, n).concat([[rx * q, 0]]));

/**
 * Wo im Gesicht etwas sitzt (Grad zur Seite, Grad über der Kopfmitte). Augen tief und weit auseinander, Nase und Mund dicht
 * darunter, die Stirn hoch: das Gesicht eines Kuscheltiers (29.12.2026, Michael: „Bei den Figuren soll der knuffige Plüschstil
 * optimiert werden“, gemeint: Passanten und Tiere).
 */
export const GESICHT = { auge: [23, -5], braue: [23, 14.5], wange: [44, -25], nase: -14, mund: -27.5 };
/** Ein Lächeln aus Garn um die Mitte bei la (Grad): breit nach jeder Seite, tief der Bogen, an den Enden kleine Knötchen. */
function laecheln(N, K, la, breit, tief, dick = 0.026) {
  const n = K.portraet ? 14 : 8;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const x = (i / n) * 2 - 1;
    return amRund(K, (x * breit) / Math.cos(la * D), la + (tief * (x * x - 1)) / D, 1.012).p;
  });
  N.schlauch(J.kopf, pts, pts.map((_, i) => K.hr * dick * (i === 0 || i === n ? 1.25 : 1)), F.mund, { n: K.portraet ? 8 : 5, spitze: K.hr * dick * 0.8, anfang: K.hr * dick * 0.8 });
}
function gesicht(N, K) {
  const { look, kind, fein } = K;
  const oval = (rx, ry, n, a0) => ellipse(rx, ry, fein ? n * 2 : n, a0);
  const sonne = look.brille === 'sonne';
  for (const sx of [-1, 1]) {
    // Knopfaugen mit Glanzpunkt, die Braue darüber, weich auslaufende Wangen
    if (!sonne) {
      knopf(N, K, sx * GESICHT.auge[0], GESICHT.auge[1], kind ? [0.19, 0.22] : [0.172, 0.202], F.auge);
    }
    const schraeg = look.braue ?? 0.1;
    auflage(N, K, sx * GESICHT.braue[0], GESICHT.braue[1] + (kind ? 2 : 0), 1.0, F.braue, fein ? [[-0.11, -0.03], [-0.05, -0.022], [0.05, -0.022], [0.11, -0.03], [0.1, 0.004], [0.04, 0.028], [-0.04, 0.028], [-0.1, 0.004]] : [[-0.11, -0.024], [0.11, -0.024], [0.09, 0.026], [-0.09, 0.026]], { kippen: sx * -schraeg });
    auflage(N, K, sx * GESICHT.wange[0], GESICHT.wange[1], 1.0, F.haut, oval(0.26, 0.2, 6), { mitte: F.wange, rund: true });
    // Ohren (wo die Frisur sie frei lässt; am runden Kopf wölbt sich auch das Haar, dort liegen sie weiter außen, und von der Seite
    // sind sie zehneckig statt sechseckig: Beim Einkauf am Weihnachtsmarkt ist die Kamera nur eine Armlänge weg,
    // scenes/marktkauf.js)
    if (!FRISUR[look.haar ?? 'kurz'].ohrZu && look.hut !== 'helm') {
      const q = amRund(K, sx * 91 * D, -5, fein ? 1.045 : 1.0).p;
      N.kugel(J.kopf, q, [K.hr * 0.085, K.hr * 0.185, K.hr * 0.155], F.haut, { ws: 5, hs: fein ? 5 : 2, k: 0.96, a0: fein ? (sx * TAU) / 4 : 0 });
    }
  }
  // Näschen: ein kleiner gestopfter Ball
  const n = amRund(K, 0, GESICHT.nase, fein ? 1.02 : 0.98);
  N.kugel(J.kopf, n.p, [K.hr * 0.115, K.hr * 0.095, K.hr * 0.11], F.nase, K.portraet ? { ws: 18, hs: 9, lat: [-85, 90] } : { ws: fein ? 9 : 5, hs: fein ? 4 : 2, lat: [fein ? -75 : -45, 90] });
  if (look.bart !== 'voll' && look.mund !== false) {
    // Das Lächeln: aus der Nähe ein dicker Faden, der sich auf dem Stoff wölbt, sonst eine Sichel
    if (fein) laecheln(N, K, GESICHT.mund, kind ? 0.2 : 0.23, 0.1);
    else auflage(N, K, 0, GESICHT.mund - 1, 0.995, F.mund, sichel(0.22, 0.09, 0.055, 4), { band: true });
  }
  if (look.brille) {
    // Brille: zwei runde Gläser in einem dunklen Rand, ein Steg
    for (const sx of [-1, 1]) {
      if (sonne) auflage(N, K, sx * GESICHT.auge[0], GESICHT.auge[1], 1.06, F.auge, oval(0.25, 0.225, 8, TAU / 16));
      else auflage(N, K, sx * GESICHT.auge[0], GESICHT.auge[1], 1.075, F.dunkel, reif(0.265, 0.25, 0.15, fein ? 14 : 8), { band: true });
    }
    auflage(N, K, 0, GESICHT.auge[1] + 3, 1.085, F.dunkel, [[-0.19, -0.018], [0.19, -0.018], [0.19, 0.022], [-0.19, 0.022]]);
  }
}

/** Von weitem sind die Augen zwei dunkle Punkte. */
function augenFern(N, K) {
  const h = K.hr * (K.look.brille === 'sonne' ? 1.3 : 1);
  for (const sx of [-1, 1]) {
    const e = [[-1, -1.2], [1, -1.2], [1, 1.2], [-1, 1.2]].map(([x, y]) => N.ecke(J.kopf, sx * 0.38 * K.hr + x * 0.14 * h, K.kopfY - 0.08 * K.hr + y * 0.14 * h, K.hr * (0.97 - 0.05 * x * sx), sx * 0.35, 0, 1, F.auge, 1, true));
    N.vier(...e);
  }
}

/**
 * Schale um den Kopf: reihen[i](az in Grad) → [Radius, Höhe, nach vorn] als Anteil des Kopfradius (Höhe ab Kopfmitte), von
 * unten nach oben (so weiß sie, wo außen ist; die Unterseite einer Krempe läuft von innen nach außen).
 * da(i, j): Gibt es das Viereck über Reihe i ab Ecke j? (langes Haar lässt das Gesicht frei; weicht: An dieser Öffnung drehen
 * sich die Normalen nach vorn, so läuft ihre Kante rund aus)
 */
function schale(N, K, wi, reihen, f, { oben = null, fOben = null, offen = false, ks = null, da = null, weicht = false } = {}) {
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
    const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
    return weicht && da && da(i, j) !== da(i, j0) ? norm([n[0], n[1], n[2] + 0.8]) : n;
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
  return { P, Q };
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
 * Die ersten Reihen am Haaransatz rand(g). In der runden Form beginnt das Haar auf der Haut und schwillt gleich an: So hat es
 * einen dicken, weichen Rand wie eine Mütze aus Fell. Sonst steht es dort schon ein Stück ab (saum).
 */
const beginn = (rand, nah, fuelle) => (nah === 2
  ? [[0, -0.01], [0.012, 0.66], [0.1, 1]].map(([hoch, voll], i) => (g) => {
      const y = rand(g) + hoch;
      return [rp(y, 2) + (i ? voll * (rand(g) < UNTER - 0.05 ? 0.05 : 0.05 + 0.6 * fuelle) : voll), y];
    })
  : [(g) => [rp(rand(g), nah) + saum(g, rand(g), nah, fuelle), rand(g)]]);
/**
 * Reihe zwischen Haaransatz (vorher: die Reihe darunter) und nächster Reihe darüber, auf dem Kopfring unter den Ohren: Dort hat
 * der Kopf eine Kante, die sonst durch das Haar im Nacken käme. Wo der Ansatz höher liegt, fällt sie mit ihm zusammen (schale
 * zeichnet dort nichts).
 */
const nackenring = (vorher, nah, auf) => (g) => {
  const [r, y] = vorher(g);
  return y < UNTER - 0.05 ? [rp(UNTER, nah) + auf, UNTER] : [r, y];
};
/** … und die der fernen Form: Sie hält das Haar am Hinterkopf rund. */
const hinterkopf = (vorher, fuelle) => (g) => {
  const [r, y] = vorher(g);
  return y < -0.3 ? [1.06 + fuelle * 0.6, -0.08] : [r, y];
};
/** Radius einer Kugel um den Kopf, die überall d über ihm steht, in der Höhe y. */
const kugelig = (y, d) => Math.sqrt(Math.max(0, (1 + d) ** 2 - y * y));
/**
 * Frisur aus einer Schale: vom Haaransatz über die Fülle (Anteil des Radius) bis zum Scheitel. tolle: vorn aufgestellt,
 * scheitel: zur Seite gekämmt, welle: Locken am Umriss, straehne: So weit wölben sich glatte Strähnen vor, unten enden sie
 * verschieden tief. lang: Das Haar fällt an den Seiten und hinten bis zur Höhe lang.bis, ab dem Ohr (offen ist nur das
 * Gesicht); lang.weit Abstand, lang.nach nach hinten, lang.spitz schmaler unten.
 */
const schopf = ({ stirn = 0.5, seite = 0.02, nacken = -0.72, fuelle = 0.1, oben = 0.13, tolle = 0, scheitel = 0, welle = 0, straehne = 0.028, lang = null }) => (N, K, nah) => {
  const wi = teilung(nah);
  // So weit herum reicht langes Haar (Ecken von … bis)
  const [ab, bis] = [wi.findIndex((a) => a > 58 * D), wi.findLastIndex((a) => a < 302 * D)];
  const kurz = ansatz(stirn, seite, nacken, nah);
  // (in jeder zweiten Ecke eine Strähne: 13 oder 9 Ecken, vorn in der Mitte eine)
  const zahl = nah === 2 ? 6.5 : nah ? 4.5 : 3;
  const st = (g) => (nah ? (nah === 2 ? 1.6 : 1) * straehne * Math.cos(zahl * g * D) : 0);
  const w = (g, k) => welle * Math.sin(zahl * g * D + k) + st(g);
  const rand = lang ? (g) => (Math.abs(g) < 59 ? stirn - 0.06 * weich(20, 38, Math.abs(g)) - st(g) : 0.24) : (g) => kurz(g) - st(g) * weich(80, 40, Math.abs(g));
  const vorn = (g) => weich(75, 0, Math.abs(g));
  const seit = (g) => scheitel * Math.sin(g * D);
  // (von weitem ist es die einzige Reihe über dem Ansatz)
  const y1 = (g) => (!nah ? 0.7 : lang ? 0.56 : Math.max(kurz(g) + 0.16, Math.max(-0.42, kurz(g)) * 0.45 + 0.4));
  const y2 = 0.8 + oben * 0.45;
  const reihen = beginn(rand, nah, fuelle);
  const ks = nah === 2 ? [0.7, 0.84, 0.96] : nah ? [0.88] : [0.9];
  if (lang) for (const [i, fn] of reihen.entries()) reihen[i] = (g) => (Math.abs(g) > 59 ? [rk(rand(g) + 0.05 * i) + lang.weit * 0.9, rand(g) + 0.05 * i] : fn(g));
  else {
    reihen.push(nah ? nackenring(reihen.at(-1), nah, 0.055 + fuelle * 0.5) : hinterkopf(reihen.at(-1), fuelle));
    ks.push(nah === 2 ? 0.94 : nah ? 0.88 : 0.96);
  }
  reihen.push((g) => [kugelig(y1(g), fuelle) + tolle * 0.9 * vorn(g) + seit(g) * 0.4 + w(g, 0), y1(g)]);
  ks.push(nah ? 0.98 : 1);
  if (nah) {
    reihen.push((g) => [kugelig(y2, oben) + tolle * 0.7 * vorn(g) + w(g, 1.6), y2 + tolle * 0.75 * vorn(g) + seit(g)]);
    ks.push(1.03);
  }
  if (nah === 2) {
    const h = 0.93 * (1 + oben);
    reihen.push((g) => [kugelig(h, oben) + tolle * 0.3 * vorn(g) + 0.6 * w(g, 3), h + tolle * 0.6 * vorn(g) + seit(g) * 0.8]);
    ks.push(1.04);
  }
  let von = 0;
  if (lang) {
    const { bis: tief, weit, nach = 0, spitz = 0, kuerzer = 0.14 } = lang;
    const mitte = Math.min(-0.3, tief * 0.45);
    const enden = (g) => tief + kuerzer * weich(125, 76, Math.abs(g)); // (vorn so viel kürzer)
    const unten = [
      (g) => [0.84 + weit - spitz, enden(g), -nach],
      (g) => [0.99 + weit + w(g, 0.8), mitte, -nach * 0.35],
    ];
    // (rund: Die Spitzen drehen sich nach innen, so endet das Haar dick und weich)
    if (nah === 2) unten.unshift((g) => [0.66 + weit * 0.6 - spitz, enden(g) + 0.05, -nach], (g) => [0.79 + weit - spitz, enden(g) - 0.03, -nach]);
    reihen.unshift(...unten);
    ks.unshift(...(nah === 2 ? [0.6, 0.74, 0.86, 0.95] : [0.8, 0.9]));
    von = unten.length;
  }
  // (an der Schläfe setzt der gerollte Rand die ersten Reihen fort)
  const voll = von + (nah === 2 ? 2 : 0);
  const { P, Q } = schale(N, K, wi, reihen, F.haar, {
    oben: [(nah ? 0.99 : 0.95) + oben, scheitel ? 0.05 : 0],
    ks, weicht: true,
    da: (i, j) => (i < von ? j >= ab && j < bis : !lang || i >= voll || (j !== ab - 1 && j !== bis)),
  });
  if (lang) gerollt(N, K, P, Q, { ab, bis, von, voll, wi });
};
/**
 * Der Rand langer Haare neben dem Gesicht: Vom vollen Haar (Ecken ab und bis der Schale P, Q) rollt er sich nach vorn und
 * zurück an die Haut, unter dem Kinn bis neben den Hals. Oben geht er in den Rand über der Stirn über (Reihen von … voll),
 * hinter dem Hals schließt eine Wand aus Haar. Sonst sähe man unter das Haar hindurch.
 */
function gerollt(N, K, P, Q, { ab, bis, von, voll, wi }) {
  const h = K.hr;
  const m = wi.length;
  const setz = (p, n, k) => N.ecke(J.kopf, ...p, ...n, F.haar, k);
  const an = (sx, az, r, y) => [sx * Math.sin(az * D) * r * h, y, Math.cos(az * D) * r * h];
  const innen = [ab, bis].map((j) => {
    const sx = j === ab ? 1 : -1;
    const vor = (j + m - sx) % m;
    // je Reihe von außen (volles Haar) nach innen (Haut)
    const R = [];
    for (let i = 0; i <= von; i++) {
      const [x, y, z] = P[i][j];
      const q = (y - K.kopfY) / h;
      const frei = weich(-0.5, -0.95, q); // unter dem Kinn hängt es frei
      const haut = rp(Math.max(-0.8, q), 2);
      const dick = Math.hypot(x, z) / h - haut;
      const bug = an(sx, 70, haut + 0.7 * dick, y).map((v, a) => misch(v, [x * 0.84, y, z + 0.13 * h][a], frei));
      const rand = an(sx, 65, haut * 0.97, y).map((v, a) => misch(v, [sx * 0.58 * h, y, z - 0.1 * h][a], frei));
      R.push([setz(P[i][j], Q[i][j], 0.95), ...(voll > von ? [setz(bug, [sx * 0.3, 0, 1], 0.9)] : []), setz(rand, [-sx * 0.75, 0, 0.66], 0.68)]);
    }
    for (let i = 0; i < von; i++) for (let a = 0; a < R[0].length - 1; a++) N.vier(R[i][a], R[i][a + 1], R[i + 1][a + 1], R[i + 1][a]);
    // … und an der Schläfe um die Ecke
    const stirn = [];
    for (let i = voll; i >= von; i--) stirn.push(setz(P[i][vor], Q[i][vor], 0.95 - 0.12 * (voll - i)));
    if (voll === von) {
      const [x, y, z] = P[von][vor];
      const r = (rp((y - K.kopfY) / h, 1) * 0.96 * h) / Math.hypot(x, z);
      stirn.push(setz([x * r, y, z * r], [0, -0.9, 0.45], 0.68));
    }
    for (let a = 0; a < stirn.length - 1; a++) N.vier(stirn[a], stirn[a + 1], R[von][a + 1], R[von][a]);
    for (let i = von; i < voll; i++) N.drei(stirn[0], i === von ? R[von][0] : setz(P[i][j], Q[i][j], 0.97), setz(P[i + 1][j], Q[i + 1][j], 0.97));
    return R.map((r) => r.at(-1));
  });
  for (let i = 0; i < von - 1; i++) N.vier(innen[0][i], innen[0][i + 1], innen[1][i + 1], innen[1][i]);
}
/** Eine Reihe des Haarkranzes, die vorn an der Schläfe auf der Haut ausläuft. */
const anSchlaefe = (reihe) => (g) => (Math.abs(g) > 90 ? reihe(g) : [rp(reihe(g)[1], 2) - 0.01, reihe(g)[1]]);
/** Haarkranz um den kahlen Kopf, vorn offen. */
const kranz = (N, K, nah) => {
  const wi = teilung(nah).filter((a) => a > 58 * D && a < 302 * D);
  const tief = ansatz(0.02, 0.02, -0.7, nah);
  const oben = (g) => 0.36 + 0.08 * weich(80, 150, Math.abs(g));
  const rand = beginn(tief, nah, 0.06);
  const reihen = [
    ...rand,
    nah ? nackenring(rand.at(-1), nah, 0.07) : hinterkopf(rand.at(-1), 0.06),
    () => [rp(OHR, nah) + 0.1, OHR],
    (g) => [rp(oben(g), nah) + (nah ? 0.055 : 0.07), oben(g)],
    ...(nah === 2 ? [(g) => [rp(oben(g) + 0.06, nah) - 0.01, oben(g) + 0.06]] : []),
  ];
  schale(N, K, wi, nah === 2 ? reihen.map(anSchlaefe) : reihen, F.haar, { offen: true, ks: nah === 2 ? [0.7, 0.82, 0.92, 0.94, 1, 1.03, 0.9] : [0.82, 0.88, 1, 1.02] });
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
/** Ein Haarwirbel oben auf dem Kopf: drei weiche Büschel, die abstehen. hoch: Höhe des Scheitels (Anteil des Radius). */
const wirbel = (hoch) => (N, K, nah) => {
  const h = K.hr;
  for (const [a, l] of nah === 2 ? [[-0.5, 0.2], [0.05, 0.27], [0.62, 0.19]] : nah ? [[0.05, 0.27]] : []) {
    const [x, z] = [Math.sin(a) * 0.1, -0.12 + 0.03 * Math.cos(a)];
    const p = (t) => [(x + Math.sin(a) * l * t * 1.25 + 0.06 * t * t) * h, K.kopfY + (hoch - 0.05 + l * (t * 1.25 - 0.32 * t * t)) * h, (z - 0.1 * t) * h];
    N.schlauch(J.kopf, [0, 0.45, 0.85].map(p), [0.075, 0.085, 0.05].map((q) => q * h), F.haar, { n: nah === 2 ? 6 : 4, spitze: 0.05 * h });
  }
};
const dutt = (N, K, nah) => N.kugel(J.kopf, [0, K.kopfY + 0.92 * K.hr, -0.5 * K.hr], [K.hr * 0.42, K.hr * 0.38, K.hr * 0.42], F.haar, { ws: nah ? 7 : 5, hs: 3, k: 1.02 });
/** Unter einem Hut sieht man nur den Rand der Haare: vom Ansatz bis unter die Krempe. */
const unterHut = (seite = 0, nacken = -0.72, fuelle = 0.06) => (N, K, nah) => {
  const rand = ansatz(0.44, seite, nacken, nah);
  const unten = beginn(rand, nah, fuelle);
  // (über der Stirn verschwindet es ganz unter dem Hut, sonst sticht es durch die Kappe)
  const verdeckt = (reihe) => (g) => {
    const [q, y, ...rest] = reihe(g);
    return [nah === 2 && rand(g) > 0.36 ? rp(y, 2) - 0.02 : q, y, ...rest];
  };
  schale(N, K, teilung(nah), [
    ...unten,
    nah ? nackenring(unten.at(-1), nah, 0.055 + fuelle * 0.5) : hinterkopf(unten.at(-1), fuelle),
    (g) => [rp(Math.max(OHR, rand(g)), nah) + (rand(g) < OHR ? fuelle : 0.036), Math.max(OHR, rand(g)) + (nah === 2 ? 0.02 : 0)],
    (g) => [rp(0.46, nah) + Math.min(fuelle * 0.8, 0.045), 0.46 + (nah === 2 ? 0.06 : 0.01) * (Math.abs(g) < 60)],
  ].map(verdeckt), F.haar, { ks: nah === 2 ? [0.7, 0.82, 0.92, 0.94, 0.98, 1] : [0.84, 0.88, 0.98, 1] });
};
const LANG = {
  lang: { bis: -1.7, weit: 0.12, nach: 0.2, spitz: 0.1 },
  wellen: { bis: -1.35, weit: 0.24, nach: 0.08 },
  bob: { bis: -0.8, weit: 0.17, nach: 0, kuerzer: 0.04 },
};

/** Frisuren: teile, ohrZu (die Ohren liegen darunter), hut: was unter einem Hut davon bleibt. */
const FRISUR = {
  kurz: { teile: [schopf({ stirn: 0.52, scheitel: 0.05 }), wirbel(1.1)], hut: [unterHut()] },
  scheitel: { teile: [schopf({ stirn: 0.44, seite: -0.04, nacken: -0.71, fuelle: 0.13, oben: 0.17, scheitel: 0.1 })], hut: [unterHut(-0.05, -0.71, 0.08)] },
  tolle: { teile: [schopf({ stirn: 0.56, seite: 0.1, nacken: -0.67, fuelle: 0.06, oben: 0.15, tolle: 0.2 })], hut: [unterHut(0.08, -0.67)] },
  stoppel: { teile: [schopf({ stirn: 0.6, seite: 0.12, nacken: -0.65, fuelle: 0.06, oben: 0.05 }), wirbel(1.02)], hut: [unterHut(0.1, -0.65, 0.05)] },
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

/** Vollbart der runden Form: Er wächst wie das Haar aus der Haut und ist am Kinn am dicksten. */
function vollbart(N, K) {
  const wi = grad(-102, -80, -56, -29, 0, 29, 56, 80, 102);
  const rand = [8, -5, -20, -33, -37, -33, -20, -5, 8];
  const reihen = [[0, 0.985, 0.72], [0.07, 1.07, 0.9], [0.3, 1.13, 1], [0.62, 1.16, 0.94]].map(([tief, auf, k], i) => wi.map((a, j) => {
    const q = amRund(K, a, misch(rand[j], -90, tief), j % 8 ? auf : 0.985);
    return N.ecke(J.kopf, ...q.p, q.n[0], q.n[1] + (i ? 0 : 0.9), q.n[2], F.haar, k);
  }));
  const u = amRund(K, 0, -90, 1.14).p;
  const t = N.ecke(J.kopf, 0, u[1], 0.1 * K.hr, 0, -1, 0.2, F.haar, 0.8);
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 3; i++) N.vier(reihen[i][j], reihen[i][j + 1], reihen[i + 1][j + 1], reihen[i + 1][j]);
    N.drei(reihen[3][j], reihen[3][j + 1], t);
  }
  auflage(N, K, 0, -29, 0.995, F.mund, sichel(0.13, 0.05, 0.05, 6), { band: true });
}
function bart(N, K, art) {
  if (K.fein) {
    if (art === 'voll') vollbart(N, K);
    // Schnauzer: zwei weiche Würste unter der Nase
    for (const sx of [-1, 1]) {
      N.schlauch(J.kopf, [[1.5, -17, 1.05], [9, -18.5, 1.075], [17, -24, 1.03]].map(([az, la, auf]) => amRund(K, sx * az * D, la, auf).p), [0.075, 0.078, 0.045].map((r) => r * K.hr), F.haar, { n: 6, spitze: 0.07 * K.hr });
    }
    return;
  }
  if (art === 'voll') {
    // Vollbart: eine Schale um Kinn und Wangen, unter dem Mund offen
    const wi = grad(-92, -64, -36, 0, 36, 64, 92);
    const e = [[-14, 1.03], [-34, 1.09], [-66, 1.13]].map(([la, auf], i) => wi.map((a) => {
      const vorn = Math.abs(a / D) < 40;
      const rand = Math.abs(a / D) > 80; // (vor dem Ohr läuft er an der Wange aus)
      const q = amRund(K, a, i === 0 && vorn ? -31 : la, rand ? 0.97 : i === 0 ? 1.02 : auf);
      return N.ecke(J.kopf, ...q.p, ...q.n, F.haar, i === 2 ? 0.86 : 1);
    }));
    const q = amRund(K, 0, -90, 1.12);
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
const kuppel = (N, K, nah, { y0 = 0.34, dick = 0.15, hoch = 1.18, f = F.hut, vor = 0 }) => {
  schale(N, K, teilung(nah), [
    () => [rk(y0) + dick * 0.9, y0, vor],
    () => [rk(0.62) + dick * 1.05, 0.68, vor],
    ...(nah ? [() => [rk(0.86) + dick * 1.0, 0.98, vor]] : []),
  ], f, { oben: [hoch, vor], ks: nah ? [0.92, 1, 1.03] : [0.94, 1.02] });
};
/** Liegt das Feld ab Ecke j der Teilung wi vorn (die Stirn der Kappe)? */
const vorn = (wi, j) => Math.cos((wi[j] + (wi[j + 1] ?? TAU)) / 2) > Math.cos(41 * D);
/** Schirm einer Mütze: von der Stirn (Höhe y) nach vorn und unten, breit herum. */
const schirmchen = (N, K, f, { y = 0.38, lang = 0.55, tief = 0.2, breit = 60, r = 1.02 }) => {
  const h = K.hr;
  const rand = grad(-breit, -breit * 0.5, 0, breit * 0.5, breit);
  const reihe = (aus, runter, n, k) => rand.map((a) => {
    const c = Math.cos((a / (breit * D)) * 1.35);
    const e = N.ecke(J.kopf, Math.sin(a) * r * h, K.kopfY + (y - runter - aus * tief * (0.45 + 0.55 * c)) * h, (Math.cos(a) * r + aus * lang * c) * h, ...n(a), f, k);
    // (eine Naht läuft am Rand entlang)
    return K.fein && n(a)[1] > 0 ? N.naehe(e, a * (r + lang * 0.6) * h, (1 - aus) * lang * c * h + 0.004, OHNE) : e;
  });
  const band = (A, B) => A.forEach((e, i) => i < 4 && N.vier(e, A[i + 1], B[i + 1], B[i]));
  const nach = (ny) => (a) => [Math.sin(a) * 0.5 * ny, ny, 0.45];
  // (in der runden Form ist er dick wie Filz, sein Rand rund)
  const dick = K.fein ? 0.05 : 0;
  band(reihe(0, 0, nach(1), 1), reihe(1, 0, nach(1), 1));
  band(reihe(0, dick, nach(-1), 0.6), reihe(1, dick, nach(-1), 0.6));
  if (dick) band(reihe(1, 0, (a) => [Math.sin(a), 0.35, Math.cos(a)], 1), reihe(1, dick, (a) => [Math.sin(a), -0.35, Math.cos(a)], 0.74));
};
/** Bommel einer Mütze: aus der Nähe gleich als feine Kugel (eine grobe, die die runde Form noch teilt, wäre eckiger oder doppelt so teuer). */
const bommel = (N, nah, c, r) => (nah === 2 ? N.kleinteile(() => N.kugel(J.kopf, c, r, F.hut2, { ws: 10, hs: 6 })) : N.kugel(J.kopf, c, r, F.hut2));
const HUETE = {
  /** Strickmütze mit Umschlag und Bommel. */
  muetze(N, K, nah) {
    kuppel(N, K, nah, { y0: 0.4, dick: 0.14, hoch: 1.22 });
    schale(N, K, teilung(nah), [
      () => [rk(0.3) + 0.1, 0.27],
      () => [rk(0.42) + 0.23, 0.36],
      ...(nah ? [() => [rk(0.5) + 0.2, 0.58]] : []),
      () => [rk(0.55) + 0.1, 0.62],
    ], F.hut2, { ks: nah ? [0.86, 1, 1.02, 1.0] : [0.86, 1, 1] });
    if (K.look.bommel !== false) bommel(N, nah, [0, K.kopfY + 1.32 * K.hr, 0], [K.hr * 0.27, K.hr * 0.26, K.hr * 0.27]);
  },
  /** Baseballkappe, vorn ein helles Feld. */
  kappe(N, K, nah) {
    schale(N, K, teilung(nah), [
      () => [rk(0.34) + 0.105, 0.34],
      ...(nah ? [() => [rk(0.62) + 0.13, 0.7], () => [rk(0.86) + 0.1, 0.96]] : [() => [rk(0.72) + 0.12, 0.84]]),
    ], (i, j) => (vorn(teilung(nah), j) ? F.hut2 : F.hut), { oben: [1.12], fOben: F.hut, ks: [0.92, 1, 1.03] });
    if (nah === 2) N.kuppe(J.kopf, { p: [0, K.kopfY + 1.11 * K.hr, 0], w: [0, 1, 0] }, [K.hr * 0.09, K.hr * 0.09], K.hr * 0.05, F.hut);
    schirmchen(N, K, F.hut, { y: 0.42, lang: 0.6, tief: 0.21 });
  },
  /** Schiebermütze: flach, nach vorn gezogen. */
  schieber(N, K, nah) {
    schale(N, K, teilung(nah), [
      () => [rk(0.36) + 0.09, 0.36],
      (g) => [1.14 + 0.1 * Math.cos(g * D), 0.6 - 0.05 * Math.cos(g * D), 0.02],
      (g) => [0.86, 0.94 - 0.12 * Math.cos(g * D), 0.02],
    ], F.hut, { oben: [1.07, -0.05], ks: [0.82, 1, 1.03] });
    schirmchen(N, K, F.hut, { y: 0.47, lang: 0.36, tief: 0.17, breit: 54, r: 1.06 });
  },
  /** Strohhut mit Band. */
  stroh(N, K, nah) {
    const wi = teilung(nah);
    if (nah === 2) {
      // (die Krempe in einem Stück, außen rund)
      schale(N, K, wi, [() => [rk(0.4) + 0.1, 0.42], () => [1.6, 0.4], () => [1.7, 0.45], () => [1.6, 0.5], () => [rk(0.46) + 0.12, 0.54]], F.hut, { ks: [0.6, 0.72, 0.96, 1, 0.92] });
    } else {
      schale(N, K, wi, [() => [1.72, 0.44], () => [rk(0.46) + 0.12, 0.52]], F.hut, { ks: [1, 0.94] });
      schale(N, K, wi, [() => [rk(0.4) + 0.1, 0.42], () => [1.7, 0.42]], F.hut, { ks: [0.6, 0.74] });
    }
    schale(N, K, wi, [() => [rk(0.46) + 0.14, 0.5], () => [rk(0.5) + 0.12, 0.72], () => [0.86, 1.12]], (i) => (i ? F.hut : F.hut2), { oben: [1.2] });
  },
  /** Fahrradhelm mit hellen Streifen. */
  helm(N, K, nah) {
    schale(N, K, teilung(nah), [
      () => [rk(0.3) + 0.17, 0.3, 0.03],
      () => [rk(0.6) + 0.22, 0.72, 0.03],
      ...(nah ? [() => [rk(0.86) + 0.16, 1.04, 0.03]] : []),
    ], (i, j) => (i > 0 && j % 2 ? F.hut2 : F.hut), { oben: [1.24, 0.03], ks: nah ? [0.9, 1, 1.03] : [0.92, 1.02] });
  },
  /** Dienstmütze der Polizei. */
  polizei(N, K, nah) {
    const vor = (g) => 0.08 * Math.cos(g * D);
    schale(N, K, teilung(nah), [
      () => [rk(0.36) + 0.1, 0.38],
      () => [rk(0.36) + 0.11, 0.62],
      ...(nah === 2 ? [(g) => [1.22, 0.86 + vor(g)], (g) => [1.29, 0.95 + vor(g)], (g) => [1.16, 1.03 + vor(g)]] : [(g) => [1.3, 0.94 + vor(g)]]),
    ], (i) => (i ? F.hut : F.hut2), { oben: [1.1], ks: nah === 2 ? [0.96, 0.9, 0.97, 1, 1.02] : [0.96, 0.92, 1] });
    schirmchen(N, K, F.dunkel, { y: 0.44, lang: 0.36, tief: 0.2, breit: 58, r: 1.05 });
    if (nah) auflage(N, K, 0, 43, 1.3, F.gold, ellipse(0.16, 0.16, 6));
  },
  /** Zipfelmütze mit hellem Saum, der Zipfel fällt zur Seite. */
  zipfel(N, K, nah) {
    const h = K.hr;
    const y = K.kopfY;
    schale(N, K, teilung(nah), [() => [rk(0.4) + 0.1, 0.42], () => [0.78, 0.94]], F.hut, { ks: [0.95, 1] });
    N.schlauch(J.kopf, [[0, y + 0.72 * h, 0], [0.05 * h, y + 1.18 * h, 0], [0.5 * h, y + 1.5 * h, -0.06 * h], [0.98 * h, y + 1.12 * h, -0.13 * h]], [0.84 * h, 0.6 * h, 0.32 * h, 0.14 * h], F.hut, { n: nah ? 7 : 5 });
    bommel(N, nah, [1.06 * h, y + 0.92 * h, -0.15 * h], [0.24 * h, 0.24 * h, 0.24 * h]);
    schale(N, K, teilung(nah), [() => [rk(0.3) + 0.08, 0.28], () => [rk(0.4) + 0.27, 0.38], () => [rk(0.4) + 0.12, 0.58]], F.hut2, { ks: [0.9, 1, 1] });
  },
};

// --- Zubehör ---------------------------------------------------------------------------------------------------------
/**
 * Ein Band über den Stellen { p (Ort am Gelenk 'brust'), n (nach außen), b (Gelenk, das es hält) }, breit zu jeder Seite. dick: So
 * viel höher ist aus der Nähe seine Mitte, seine Ränder liegen an.
 */
function streifen(N, lauf, breit, f, dick = 0) {
  const Q = lauf.map(({ p, n, b = J.brust }, i) => {
    const q = quer(lauf, i);
    const tiefer = N.fuss[J.brust][1] - N.fuss[b][1];
    return (dick ? [-1, 0, 1] : [-1, 1]).map((m) => {
      const [x, y, z] = p.map((v, k) => v + q[k] * m * breit + (m ? 0 : n[k] * dick));
      return N.ecke(b, x, y + tiefer, z, ...n.map((v, k) => v + (dick ? q[k] * m * 0.7 : 0)), f, 0.9);
    });
  });
  for (let i = 0; i < Q.length - 1; i++) for (let j = 0; j < Q[i].length - 1; j++) N.vier(Q[i][j], Q[i][j + 1], Q[i + 1][j + 1], Q[i + 1][j]);
}
/** Quer zu seinem Lauf an der Stelle i. */
const quer = (lauf, i) => {
  const [a, c] = [lauf[Math.max(0, i - 1)].p, lauf[Math.min(lauf.length - 1, i + 1)].p];
  return norm(kreuz(c.map((v, k) => v - a[k]), lauf[i].n));
};
/**
 * Die Stellen [a (rad, 0 = vorn), y über der Taille, höher] rund um den Rumpf als Lauf für streifen(), luft und höher über dem Stoff
 * H (aussen). Zwischen zwei Stellen läuft ein Band gerade: Wo der Stoff dort weiter außen läge, rücken beide so weit nach außen
 * wie nötig.
 */
function auflegen(K, H, wi, stellen, breit, luft) {
  const lauf = stellen.map(([a, y]) => {
    const [rx, rz, z] = querschnitt(H, y);
    const r = vieleck(wi, a);
    const [sn, cs] = [Math.sin(a), Math.cos(a)];
    const [u, o] = [querschnitt(H, y - 0.01), querschnitt(H, y + 0.01)];
    const n = norm([sn / rx, 0, cs / rz]);
    const steil = (u[0] + u[1] - o[0] - o[1]) / 0.04; // (über die Schulter läuft es flach nach innen)
    // (die untersten hält das Becken wie die Tasche)
    return { p: [sn * rx * r, y, z + cs * rz * r], n: norm([n[0], steil, n[2]]), b: y + K.yTaille - K.hipY < 0.11 * K.s ? J.becken : J.brust };
  });
  const seiten = lauf.map((_, i) => quer(lauf, i));
  const heben = lauf.map(() => 0);
  for (let i = 0; i < lauf.length - 1; i++) for (const m of [-1, 0, 1]) for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const [x, y, z] = [0, 1, 2].map((k) => misch(lauf[i].p[k] + seiten[i][k] * m * breit, lauf[i + 1].p[k] + seiten[i + 1][k] * m * breit, t));
    const [rx, rz, mitte] = querschnitt(H, y);
    const [u, v] = [x / rx, (z - mitte) / rz];
    const tief = Math.hypot(x, z - mitte) * (vieleck(wi, Math.atan2(u, v)) / Math.hypot(u, v) - 1);
    for (const k of [i, i + 1]) heben[k] = Math.max(heben[k], tief * Math.hypot(lauf[k].n[0], lauf[k].n[2]));
  }
  // (von der Taille zur Hüfte steht es immer weiter ab: Dort zieht die Tasche daran, und im Sitzen wölbt sich der Saum darunter)
  return lauf.map(({ p, n, b }, i) => ({ p: p.map((v, k) => v + n[k] * (heben[i] + luft + (stellen[i][2] ?? 0) + Math.max(0, -p[1]) * 0.17)), n, b }));
}

/**
 * Gürtel, Stern und die Riemen von Umhängetasche und Rucksack. Sie liegen auf dem, was außen ist (aussen): über der dicken
 * Winterjacke weiter außen als über einem Hemd.
 */
function riemen(N, K, nah) {
  const { look, s, R } = K;
  const y = (v) => v - K.yTaille;
  const H = aussen(K, nah);
  const wi = umRumpf(nah);
  const fein = nah === 2;
  if (look.guertel) {
    const ring = (h, ab, k = 1) => {
      const [rx, rz, z] = querschnitt(H, h * s);
      return { b: J.brust, y: h * s, rx: rx + ab * s, rz: rz + ab * s, z, k };
    };
    N.rohr(fein ? [ring(-0.014, 0.002, 0.8), ring(-0.008, 0.012), ring(0.04, 0.012), ring(0.046, 0.002, 0.9)] : [ring(-0.012, 0.009), ring(0.044, 0.009)], wi, F.dunkel);
    const { y: h, z, rz } = ring(0.016, 0.012);
    if (nah) N.kasten(J.brust, [0, h, z + rz * Math.cos(wi[1])], [0.075 * s, 0.05 * s, 0.02 * s], F.gold, { ohne: 'h' }); // die Schnalle
  }
  if (!nah) return;
  if (look.stern) {
    // (ein Aufnäher: Jede seiner Ecken liegt auf dem Stoff, so folgt er der Brust)
    const an = (u, r) => {
      const [x, h] = [0.078 * s + Math.cos(u) * r, y(K.yBrust) + 0.02 * s + Math.sin(u) * r];
      const [rx, rz, z] = querschnitt(H, h);
      const i = wi.findIndex((w, k) => k && Math.sin(w) * rx > x);
      const [a, b] = [wi[i - 1], wi[i]].map((w) => [Math.sin(w) * rx, z + Math.cos(w) * rz]);
      return N.ecke(J.brust, x, h, misch(a[1], b[1], (x - a[0]) / (b[0] - a[0])) + 0.006, 0.35, 0, 1, F.gold);
    };
    const m = an(0, 0);
    const e = Array.from({ length: 10 }, (_, i) => an(Math.PI / 2 + (i / 10) * TAU, (i % 2 ? 0.018 : 0.04) * s));
    e.forEach((q, i) => N.drei(q, e[(i + 1) % 10], m));
  }
  const dick = fein ? 0.009 * s : 0;
  const luft = fein ? 0.002 : 0.005;
  /** Winkel vorn (sx: zur linken Seite 1, zur rechten −1), an dem ein Riemen x m neben der Mitte liegt. */
  const neben = (x, h) => Math.asin(Math.min(1, x / querschnitt(H, h)[0]));
  if (look.umhaenge) {
    // Ein Stück in einer schrägen Ebene, von vorn eine gerade Linie: von der Tasche über die Brust, am Hals vorbei über die
    // rechte Schulter und hinten zurück
    const [oben, unten] = [y(K.yN) - 0.012 * s, y(K.hipY) + 0.06 * s];
    const [xo, xu] = [-querschnitt(H, oben)[0], querschnitt(H, unten)[0]];
    const hoch = (a) => {
      let [tief, ho] = [unten, oben];
      for (let i = 0; i < 14; i++) {
        const h = (tief + ho) / 2;
        if (misch(oben, unten, (Math.sin(a) * querschnitt(H, h)[0] - xo) / (xu - xo)) > h) tief = h;
        else ho = h;
      }
      return (tief + ho) / 2;
    };
    const um = [...wi.map((a) => a - TAU * Math.ceil((a - Math.PI / 2 + 0.05) / TAU)), Math.PI / 2, -Math.PI / 2, -1.5 * Math.PI].sort((a, b) => b - a);
    // (vorn in der Mitte liegt er auf den Knöpfen)
    const drueber = fein && KNOEPFE[look.oben] ? 0.01 * s : 0;
    const lauf = auflegen(K, H, wi, um.map((a) => [a, hoch(a), Math.abs(a) < 25 * D ? drueber : 0]), 0.02 * s, luft);
    const tasche = { p: [R.huefte[0] + 0.06 * s, unten - 0.02 * s, 0.01 * s], n: [0, 1, 0], b: J.becken };
    streifen(N, [tasche, ...lauf, tasche], 0.02 * s, F.tasche, dick);
  }
  if (look.rucksack) for (const sx of [-1, 1]) {
    // Von oben am Rucksack über die Schulter, vorn herab, im Bogen nach außen unter den Arm und zu seiner unteren Ecke zurück
    const brust = y(K.yBrust);
    const schulter = y(K.yS) + 0.012 * s;
    const seite = brust - 0.17 * s;
    const bogen = (fein ? [0, 25, 45, 62, 77, 90] : [0, 42, 68, 90]).map((g) => {
      const h = misch(brust + 0.06 * s, seite, Math.sin(g * D));
      return [neben(misch(0.1 * s, querschnitt(H, h)[0], 1 - Math.cos(g * D)), h), h];
    });
    const stellen = [[Math.PI - neben(0.08 * s, brust + 0.09 * s), brust + 0.09 * s], [Math.PI - neben(0.095 * s, schulter), schulter], [Math.PI / 2, y(K.yN) - 0.012 * s], [neben(0.1 * s, schulter), schulter], ...bogen, [132 * D, seite - 0.02 * s]];
    streifen(N, auflegen(K, H, wi, stellen.map(([a, h]) => [sx * a, h]), 0.018 * s, luft), 0.018 * s, F.tasche, dick);
  }
}

/** Schürze: unten breit, der Latz läuft im Bogen schmal zu, mit Bändern zum Kragen und um die Taille. */
function schuerze(N, K, nah) {
  const { look, s, R } = K;
  const [taille, brust, schulter, kragen] = oberteil(K);
  const dazwischen = (t) => ({ b: J.brust, ...Object.fromEntries(['y', 'rx', 'rz', 'z'].map((k) => [k, misch(taille[k], brust[k], t)])) });
  // Zeilen von unten nach oben: der Stoff darunter (ganz unten sind es die Beine), w: so weit (°) reicht sie zu jeder Seite,
  // ab: So weit steht sie vorn davon ab
  const weit = 1.13 * (DICK[look.oben] ?? 1);
  const zeilen = [
    { b: J.becken, y: -0.16 * s, rx: R.huefte[0] * 1.06, rz: R.huefte[1] * 1.25, w: 56, ab: 1.14, k: 0.9 },
    { b: J.becken, y: 0.02 * s, rx: R.huefte[0] * weit, rz: R.huefte[1] * weit, w: 57, ab: 1.14 },
    { ...taille, w: 54, ab: 1.08 },
    ...(nah ? [[0.3, 35], [0.64, 25]] : []).map(([t, w]) => ({ ...dazwischen(t), w, ab: 1.1 })),
    { ...brust, w: 21, ab: 1.1, k: 1.03 },
  ];
  const hoch = zeilen.map((q) => N.fuss[q.b][1] + q.y);
  const spalten = nah === 2 ? [-1, -0.7, -0.36, 0, 0.36, 0.7, 1] : [-1, -0.36, 0.36, 1];
  const stoff = (q, i, innen) => spalten.map((t) => {
    const a = t * q.w * D;
    // (zum Rand hin liegt sie an)
    const ab = misch(q.ab, nah ? 1.045 : 1.07, t * t * (q.w / 56) ** 2);
    const m = innen ? -1 : 1;
    const e = N.ecke(q.b, Math.sin(a) * q.rx * ab, q.y, Math.cos(a) * q.rz * ab + (q.z ?? 0), (m * Math.sin(a)) / q.rx, 0, (m * Math.cos(a)) / q.rz, F.schuerze, (innen ? 0.6 : 1) * (q.k ?? 1));
    const r = (q.rx + q.rz) / 2;
    return innen ? e : N.naehe(e, r * a, Math.min(hoch[i] - hoch[0], hoch.at(-1) - hoch[i]), r * (1 - Math.abs(t)) * q.w * D);
  });
  const flaeche = (reihen) => {
    for (let i = 0; i < reihen.length - 1; i++) for (let j = 0; j < spalten.length - 1; j++) N.vier(reihen[i][j], reihen[i][j + 1], reihen[i + 1][j + 1], reihen[i + 1][j]);
  };
  flaeche(zeilen.map((q, i) => stoff(q, i, false)));
  // (von hinten sieht man zwischen den Beinen ihre Rückseite)
  flaeche(zeilen.slice(0, 2).map((q, i) => stoff(q, i, true)));
  if (nah) {
    // Die Bänder: von den Ecken des Latzes dicht am Stoff bis unter die Spitzen des Kragens (ohne Kragen bis zum Hals), und eins
    // um die Taille. Mit Schal laufen sie über die Spitzen hinweg bis unter ihn: Von denen sieht man dann so wenig, dass die Bänder
    // sonst mitten auf dem Mantel ausgefranst enden.
    const H = aussen(K, nah);
    // (x neben der Mitte, luft vor dem Stoff)
    const am = (x, h, luft) => {
      const [rx, rz, z] = querschnitt(H, h);
      return { p: [x, h, z + rz * Math.sqrt(1 - (x / rx) ** 2) + luft * s], n: norm([x / rx, 0.15, 1]) };
    };
    const kr = KRAGEN[look.oben];
    const { x: spitze } = kragenform(K);
    const hals = (x, luft) => [[x, schulter.y, luft], [0.056 * s, kragen.y, luft]];
    const oben = !kr ? hals(0.06 * s, 0.004) : look.schal ? [[spitze, kragen.y - (kr + 0.012) * s, 0.0125], ...hals(spitze, 0.0125)] : [[spitze, kragen.y - kr * 0.6 * s, 0.002]];
    // (auf der Schulter wölbt sich der Stoff vor: Dort knickt das Band mit, sonst liefe es unter ihm hindurch)
    const unten = [0.05 * s, brust.y - 0.012 * s, 0.006];
    const [ende] = oben;
    if (ende[1] > schulter.y + 0.004) oben.unshift([misch(unten[0], ende[0], (schulter.y - unten[1]) / (ende[1] - unten[1])), schulter.y, 0.006]);
    for (const sx of [-1, 1]) streifen(N, [unten, ...oben].map(([x, h, luft]) => am(sx * x, h, luft)), 0.011 * s, F.schuerze);
    N.rohr([-0.013, 0.013].map((h) => ({ ...taille, y: h * s, rx: taille.rx * 1.03, rz: taille.rz * 1.03, k: 0.94 })), [50 * D, ...umRumpf(nah).filter((a) => a > 55 * D && a < 305 * D), 310 * D], F.schuerze, { offen: true });
  }
}

function zubehoer(N, K, nah) {
  const { look, s, R } = K;
  const fein = nah === 2;
  const y = (v) => v - K.yTaille;
  if (look.schal) {
    // Schal: eine dicke Rolle auf den Schultern, ein Ende hängt vorn herab
    const rolle = [[-0.075, 1.3, 0.85], [-0.04, 1.86, 0.96], ...(fein ? [[0, 1.94, 1.02]] : []), [0.034, 1.5, 0.92]];
    N.rohr(rolle.map(([h, r, k]) => ({ b: J.brust, y: y(K.yN) + h * s, rx: R.kragen[0] * r, rz: R.kragen[1] * r, k })), rund(fein ? 12 : nah ? 7 : 5), F.schal);
    if (nah) N.kissen(J.brust, [0.05 * s, y(K.yN) - 0.16 * s, R.brust[1] * 1.02 + 0.016 * s], [0.095 * s, 0.24 * s, 0.05 * s], F.schal, { kipp: -0.2, kante: 'z', n: fein ? 8 : 5 });
  }
  if (look.rucksack) {
    // weicher Beutel mit Außentasche (seine Gurte: riemen)
    const t = R.brust[1];
    const m = y(K.yBrust) - 0.05 * s;
    const wi = nah ? grad(27, 63, 117, 153, 207, 243, 297, 333) : grad(45, 135, 225, 315);
    const beutel = (z, tief, rx, rz, unten, oben, k, naht) => N.rohr([
      { b: J.brust, y: m + unten * s, rx: rx * 0.86 * s, rz: rz * 0.8 * s, z, k: k * 0.92 },
      ...(nah ? [{ b: J.brust, y: m + (unten + tief) * s, rx: rx * s, rz: rz * s, z, k }] : []),
      { b: J.brust, y: m + (oben - tief * 1.3) * s, rx: rx * 0.97 * s, rz: rz * 0.94 * s, z, k },
      { b: J.brust, y: m + oben * s, rx: rx * 0.66 * s, rz: rz * 0.6 * s, z, k: k * 1.04 },
    ], wi, F.tasche, { unten: 0.006 * s, oben: 0.01 * s, ...(nah ? naht : {}) });
    beutel(-t - 0.044 * s, 0.04, 0.142, 0.1, -0.175, 0.17, 1, { laengs: (a) => -Math.cos(a) });
    if (nah) beutel(-t - 0.122 * s, 0.03, 0.098, 0.052, -0.165, 0.0, 1.1, { ring: [2] });
  }
  if (look.umhaenge) {
    // Umhängetasche an der Hüfte
    if (nah) N.kissen(J.becken, [R.huefte[0] + 0.055 * s, -0.03 * s, 0.01 * s], [0.095 * s, 0.18 * s, 0.25 * s], F.tasche, { spitz: 0.94, o: { ring: [2] } });
    else N.kasten(J.becken, [R.huefte[0] + 0.05 * s, -0.03 * s, 0.01 * s], [0.085 * s, 0.17 * s, 0.24 * s], F.tasche, { spitz: 0.9 });
  }
  // was an der Hand hängt, hängt senkrecht: eigenes Gelenk in der Hand
  if (look.tasche === 'hand') {
    if (nah) {
      N.kissen(J.tasche, [0, -0.2 * s, 0], [0.12 * s, 0.2 * s, 0.27 * s], F.tasche, { spitz: 0.84, o: { ring: [2] } });
      for (const m of [-1, 1]) N.stab(J.tasche, [0, 0, 0], [0, -0.115 * s, m * 0.075 * s], 0.012 * s, F.tasche, { n: fein ? 5 : 3 });
      if (fein) for (const m of [-1, 1]) N.kuppe(J.tasche, { p: [m * 0.064 * s, -0.165 * s, 0], w: [m, 0, 0] }, [0.018 * s, 0.018 * s], 0.012 * s, F.gold);
    } else N.kasten(J.tasche, [0, -0.2 * s, 0], [0.11 * s, 0.19 * s, 0.26 * s], F.tasche, { spitz: 0.8 });
  } else if (look.tasche === 'tuete') {
    if (nah) {
      N.kissen(J.tasche, [0, -0.24 * s, 0], [0.13 * s, 0.28 * s, 0.24 * s], F.tasche, { o: { ring: [3] } });
      for (const m of [-1, 1]) N.stab(J.tasche, [0, 0, 0], [0, -0.11 * s, m * 0.05 * s], 0.009 * s, F.dunkel, { n: fein ? 5 : 3 });
    } else N.kasten(J.tasche, [0, -0.24 * s, 0], [0.12 * s, 0.27 * s, 0.22 * s], F.tasche, {});
  }
  if (look.tasche === 'becher') {
    // Becher mit dickem Rand, vor den Fingern (im dicken Fäustling verschwände er)
    const z = K.hand * 0.8;
    const ring = (hoch, r, k = 1) => ({ b: J.tasche, y: hoch, rx: r, rz: r, z, k });
    N.rohr([ring(-0.012, 0.043, 0.86), ring(0.1, 0.057), ...(nah ? [ring(0.122, 0.061), ring(0.122, 0.047), ring(0.106, 0.043, 0.55)] : [])], rund(fein ? 12 : nah ? 7 : 4), F.tasche, { unten: 0, oben: 0 });
  }
  if (look.stock) {
    // Gehstock: Länge 1 am Gelenk (die Haltung streckt ihn bis zum Boden), Griff quer
    N.stab(J.stock, [0, 0, 0], [0, -1, 0], 0.017 * s, F.holz, { n: nah ? 5 : 3, r1: 0.012 * s });
    if (nah) N.kasten(J.stock, [0, 0.004, 0.01 * s], [0.032 * s, 0.03, 0.13 * s], F.holz, {});
  }
  if (look.telefon) N.kasten(J.telefon, [0, 0.075 * s, K.hand * 0.3], [0.105 * s, 0.2 * s, 0.024 * s], F.nacht, {});
  if (look.gitarre) gitarre(N, K, nah);
  if (look.ballon) {
    // Luftballon an der Schnur, das Gelenk ist die Hand
    N.stab(J.ballon, [0, 0, 0], [0.05, 0.92, 0], 0.006, F.dunkel, { n: 3 });
    N.kugel(J.ballon, [0.05, 1.12, 0], [0.155, 0.19, 0.155], F.ballon, { ws: nah ? 8 : 6, hs: nah ? 5 : 3 });
    N.kugel(J.ballon, [0.05, 0.925, 0], [0.026, 0.02, 0.026], F.ballon, { ws: 4, hs: 2 });
  }
  if (look.schirm) schirm(N, K, nah);
}

/** Wo eine Gitarre hängt, vor dem Bauch in den Koordinaten der Brust: ihre Mitte und die Richtung ihres Halses (nach links oben). */
export const GITARRE = { x: -0.13, y: 0.05, z: 0.075, dx: 0.93, dy: 0.36 };
/** Gitarre: zwei Bäuche, das Schallloch, der Hals. Die Hände finden an ihr ihren Griff (haltung.js spielen). */
function gitarre(N, K, nah) {
  const { s, R } = K;
  const b = J.brust;
  const { dx, dy } = GITARRE;
  const z = R.taille[1] + GITARRE.z * s;
  const an = (l, q = 0) => [(GITARRE.x + dx * l - dy * q) * s, (GITARRE.y + dy * l + dx * q) * s];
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
  const fein = nah === 2;
  const S = hundStand(look.hund);
  const { H } = S;
  const g = [S.rumpf, S.hals, ...S.beine, S.rute];
  g.forEach((p, i) => (N.fuss[J.hund + i] = p));
  const d = H.d;
  // (in der runden Form liegt zwischen je zwei Stützstellen eine mehr, weich dazwischen)
  const verfeinert = (p) => (fein ? p.flatMap((q, i) => (i === p.length - 1 ? [q] : [q, q.map((v, k) => (9 * (v + p[i + 1][k]) - (p[i - 1] ?? q)[k] - (p[i + 2] ?? p[i + 1])[k]) / 16)])) : p);
  // Rumpf: eine prall gestopfte Wurst, vorn die Brust [Höhe, längs, halbe Breite, halbe Höhe]
  const wurst = verfeinert([[0.03, -0.262, 0.08, 0.078], [0.022, -0.19, 0.12, 0.116], [0.008, -0.03, 0.118, 0.112], [0, 0.125, 0.122, 0.13], [0.03, 0.21, 0.09, 0.098]].filter((_, i) => nah || i !== 2));
  if (fein) wurst.unshift([0.032, -0.283, 0.044, 0.044]);
  N.schlauch(J.hund, wurst.map(([y, z]) => [0, y, z * H.l]), wurst.map(([, , x, y]) => [x * d, y * d]), F.fell, { n: fein ? 14 : nah ? 8 : 5, spitze: 0.035, anfang: 0.03 });
  // Kopf am Halsgelenk: groß, rund und breiter als hoch, die helle Schnauze kurz, tief und dick, vorn zwei Backen
  const b = J.hundKopf;
  const v = H.schnauze;
  N.schlauch(b, [[0, -0.035, -0.035], [0, 0.11, 0.055]], [0.094 * d, 0.084], F.fell, { n: fein ? 11 : nah ? 7 : 4 });
  const [mitteKopf, weit] = [[0, 0.186, 0.074], [0.136, 0.116, 0.116]];
  N.kugel(b, mitteKopf, weit, F.fell, { ws: fein ? 18 : nah ? 10 : 6, hs: fein ? 11 : nah ? 6 : 3 });
  const nase = 0.028 * v; // so weit reicht die Schnauze einer langen Nase
  N.kugel(b, [0, 0.138, 0.158 + nase], [0.062, 0.046, 0.042 + nase], F.fell2, { ws: fein ? 14 : nah ? 8 : 5, hs: fein ? 8 : nah ? 4 : 2 });
  // Stelle auf dem Kopf in dieser Richtung (rad quer und hoch), auf: Anteil des Halbmessers
  const auf = (az, hoch, f = 1) => {
    const r = [Math.sin(az) * Math.cos(hoch), Math.sin(hoch), Math.cos(az) * Math.cos(hoch)];
    return { p: r.map((q, i) => mitteKopf[i] + q * weit[i] * f), w: norm(r.map((q, i) => q / weit[i])) };
  };
  for (const sx of [-1, 1]) {
    if (H.ohr === 'haengt') {
      // Schlappohr aus Filz: oben schmal, unten breit und rund
      const ohr = verfeinert([[0.062, 0.284, 0.058, 0.02, 0.034], [0.118, 0.256, 0.064, 0.026, 0.05], [0.145, 0.172, 0.078, 0.027, 0.06], [0.142, 0.108, 0.086, 0.021, 0.046]]);
      N.schlauch(b, ohr.map(([x, y, z]) => [sx * x, y, z]), ohr.map((q) => q.slice(3)), F.fell2, { n: fein ? 10 : nah ? 6 : 4, spitze: 0.018, anfang: nah ? 0.01 : null });
    } else {
      // Stehohr mit runder Spitze, innen heller Filz
      const ohr = [[0.066, 0.258, 0.06, 0.048, 0.022], [0.088, 0.305, 0.058, 0.044, 0.02], [0.102, 0.341, 0.056, 0.027, 0.015]];
      N.schlauch(b, (fein ? verfeinert(ohr) : ohr).map(([x, y, z]) => [sx * x, y, z]), (fein ? verfeinert(ohr) : ohr).map((q) => q.slice(3)), F.fell, { n: fein ? 10 : nah ? 6 : 4, spitze: 0.016 });
      if (nah) {
        const steht = norm([sx * 0.022, 0.047, 0]);
        N.kuppe(b, { p: [sx * 0.089, 0.304, 0.078], w: norm([sx * 0.1, 0.02, 1]), u: norm(kreuz(steht, [0, 0, 1])), v: steht }, [0.021, 0.032], 0.0055, F.fell2, { n: fein ? 10 : 6 });
      }
    }
    if (!nah) {
      // (von weitem zwei dunkle Punkte)
      const { p, w } = auf(sx * 0.52, 0.1, 1.02);
      N.scheibe(b, p, w, 0.022, F.auge, { n: 4 });
      continue;
    }
    // Knopfauge, groß und tief neben der Schnauze, mit zwei Lichtern
    const { p, w } = auf(sx * 0.53, 0.09, 1.005);
    const schaut = norm([w[0] * 0.8, w[1] + 0.06, w[2] + 0.1]);
    const q = norm([schaut[2], 0, -schaut[0]]);
    const oben = kreuz(schaut, q);
    N.kuppe(b, { p, w: schaut, u: q, v: oben }, [0.0245, 0.0265], 0.0145, F.auge, { n: fein ? 14 : 7, tief: 5 });
    const licht = (x, y, r, n) => N.scheibe(b, p.map((e, i) => e + q[i] * x + oben[i] * y + schaut[i] * 0.0128), norm(schaut.map((e, i) => e + (q[i] * x + oben[i] * y) * 14)), r, F.glanz, { n });
    licht(-0.0075, 0.0095, 0.0072, fein ? 9 : 4);
    if (!fein) continue;
    licht(0.0085, -0.0085, 0.0035, 6);
    // Braue: ein kurzer Stich
    N.schlauch(b, [0.4, 0.5, 0.6].map((a, i) => auf(sx * a, [0.42, 0.47, 0.44][i], 1.005).p), [0.0045, 0.006, 0.0045], F.fell2, { n: 5, spitze: 0.004, anfang: 0.004 });
  }
  if (nah) {
    const spitze = 0.2 + 2 * nase; // vorn an der Schnauze
    N.kugel(b, [0, 0.164, spitze - 0.012], [0.026, 0.019, 0.019], F.auge, { ws: fein ? 10 : 6, hs: fein ? 6 : 3 });
    if (fein) {
      N.scheibe(b, [-0.008, 0.178, spitze - 0.001], [-0.2, 0.75, 0.6], 0.0045, F.glanz, { n: 6 });
      // Mund: ein Faden von der Nase herunter und links und rechts ein Bogen
      const maul = (x, y) => {
        const [a, c] = [x / 0.062, (y - 0.138) / 0.046];
        return [x, y, 0.158 + nase + (0.042 + nase) * Math.sqrt(Math.max(0, 1 - a * a - c * c)) * 1.01];
      };
      N.schlauch(b, [0.148, 0.137, 0.126].map((y) => maul(0, y)), [0.0028, 0.0028, 0.0028], F.auge, { n: 5 });
      for (const sx of [-1, 1]) N.schlauch(b, [[0, 0.126], [0.008, 0.117], [0.02, 0.114], [0.031, 0.121]].map(([x, y]) => maul(sx * x, y)), [0.0028, 0.0028, 0.0028, 0.0024], F.auge, { n: 5, spitze: 0.002 });
    }
    // Halsband, vorn eine Marke
    const band = (y) => misch(0.094 * d, 0.084, (y + 0.035) / 0.145);
    N.schlauch(b, [[0, 0.01, -0.007], [0, 0.034, 0.007], [0, 0.058, 0.021]], [band(0.01) - 0.004, band(0.034) + 0.013, band(0.058) - 0.004], F.band, { n: fein ? 12 : 7 });
    if (fein) N.kuppe(b, { p: [0, 0.008, band(0.02) + 0.014], w: norm([0, -0.4, 1]) }, [0.02, 0.02], 0.01, F.gold, { n: 10 });
  }
  // Beine: kurz und dick, die Pfoten hell und rund
  S.beine.forEach((p, i) => {
    const q = J.hb1 + i;
    const r = 0.05 * Math.sqrt(d);
    const pfote = Math.min(0.055, p[1] * 0.38);
    N.rohr([
      { b: q, y: -p[1] + 0.002, rx: r * 0.92, rz: r * 1.15, z: 0.012, k: 0.9 },
      ...(fein ? [{ b: q, y: -p[1] + pfote * 0.5, rx: r * 1.12, rz: r * 1.42, z: 0.014 }] : []),
      { b: q, y: -p[1] + pfote, rx: r * 0.94, rz: r * 1.06, z: 0.004 },
      { b: q, y: 0.005, rx: r * 1.18, rz: r * 1.62 },
    ], rund(fein ? 11 : nah ? 6 : 3), (j) => (j > (fein ? 1 : 0) ? F.fell : F.fell2), nah ? { ring: [fein ? 2 : 1], unten: 0, oben: 0.05 } : {});
  });
  const dick = H.rute === 'rolle' ? 1.5 : 1;
  const rute = verfeinert({
    hoch: [[0, 0, 0], [0, 0.06, -0.07], [0, 0.15, -0.09]],
    lang: [[0, 0, 0], [0, 0.0, -0.1], [0, 0.04, -0.19]],
    rolle: [[0, 0, 0], [0, 0.09, -0.04], [0, 0.12, 0.05]],
  }[H.rute].map((p, i) => [...p, [0.036, 0.041, 0.034][i] * dick]));
  N.schlauch(J.schwanz, rute.map((q) => q.slice(0, 3)), rute.map((q) => q[3]), F.fell, { n: fein ? 9 : nah ? 6 : 3, spitze: 0.028 });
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
  const kurzeHose = look.unten === 'shorts';
  const nackt = rock || kurzeHose;
  const drei = rund(3);
  const fRock = look.unten === 'rock' && !mantel ? F.hose : F.oben; // (ein Mantel hängt über dem Rock)
  const stiefel = look.schuh === 'stiefel';
  const hell = look.schuh !== 'schuh'; // (die helle Sohle verläuft in den Schuh wie in der sparsamen Form)
  for (const [sx, os, kn, us, fu] of [[1, J.osL, J.knL, J.usL, J.fuL], [-1, J.osR, J.knR, J.usR, J.fuR]]) {
    const knie = K.knie * (nackt ? 1.02 : 1.24);
    const unten = K.knoechel * (nackt ? 0.98 : (look.weit ?? 1.12) * 1.28);
    N.rohr([
      { b: os, y: mantel ? -L1 * 0.3 : -0.01 * s, rx: K.oberschenkel, rz: K.oberschenkel * 1.06 },
      kurzeHose ? { b: os, y: -L1 + 0.05 * s, rx: knie * 1.12, rz: knie * 1.18 } : { b: kn, y: 0, rx: knie, rz: knie * 1.06 }, // (eine kurze Hose endet über dem Knie)
      ...(stiefel ? [{ b: us, y: -L1 + 0.128 * s, rx: K.knoechel * 1.24, rz: K.knoechel * 1.34 }, { b: us, y: -L1, rx: K.knoechel * 1.1, rz: K.knoechel * 1.2 }] : [{ b: us, y: -L1, rx: unten, rz: unten * 1.1 }]),
    ], drei, (i) => (i > 1 ? F.schuh : i ? (nackt ? F.bein : F.hose) : rock ? fRock : F.hose));
    // Schuh: ein stumpfer Keil, von oben und von der Seite zu sehen (unten schauen die Normalen waagrecht: Die Sohle teilt sich die Ecken)
    const [h, b, l] = [K.ANK, K.knoechel * 1.1, 0.108 * s];
    const e = [[0, 0.02 * s, -0.02 * s, 0, 1, 0], [-b, -h, -b, -1, 0, -0.4], [b, -h, -b, 1, 0, -0.4], [sx * 0.008 * s + b * 0.9, -h, l, 0.6, 0, 1], [sx * 0.008 * s - b * 0.9, -h, l, -0.6, 0, 1]].map(([x, y, z, ...n], j) => N.ecke(fu, x, y, z, ...n, j && hell ? F.sohle : F.schuh, j && hell ? 0.5 : 1));
    for (let j = 1; j < 5; j++) N.drei(e[0], e[j], e[(j % 4) + 1]);
    N.i.push(e[1], e[2], e[3], e[1], e[3], e[4]); // (die Sohle, mit denselben Ecken)
  }
  const b = J.brust;
  const y = (v) => v - K.yTaille;
  const jacke = /^(jacke|mantel|weste)$/.test(o);
  const dick = jacke ? 1.05 : 1;
  // (ein Rock beginnt an der Taille, wenn das Oberteil in ihm steckt)
  const taille = look.unten === 'rock' && !ueberRock(look) ? { b: J.becken, y: K.yTaille - K.hipY, rx: R.taille[0] * 1.06, rz: R.taille[1] * 1.06 } : null;
  if (K.saum) {
    N.rohr([
      { b: J.rock, y: 0, rx: K.saum.rx, rz: K.saum.rz, k: 0.93 },
      ...(taille ? [{ b: J.becken, y: 0, rx: K.saum.hx, rz: K.saum.hz }, taille] : [{ b: J.becken, y: 0.06 * s, rx: K.saum.hx * 0.94, rz: K.saum.hz * 0.94 }]),
    ], RUMPF_WEIT, (i, j) => (mantel && !j ? F.zweit : fRock));
    saumZu(N, K, RUMPF_WEIT, fRock);
  }
  N.rohr([
    taille ? { ...taille, y: taille.y - 0.02 * s, rx: R.taille[0], rz: R.taille[1] }
      : K.saum ? { b: J.becken, y: 0, rx: R.huefte[0] * 0.98, rz: R.huefte[1] * 0.98, k: 0.95 } : { b: J.rock, y: 0, rx: R.huefte[0] * 1.08, rz: R.huefte[1] * 1.08, k: 0.95 },
    { b, y: y(K.yBrust), rx: R.brust[0] * dick, rz: R.brust[1] * dick },
    { b, y: y(K.yN), rx: R.kragen[0] * 1.2, rz: R.kragen[1] * 1.2, k: 1.02 },
  ], RUMPF_WEIT, (i, j) => (o === 'latz' && i === 0 ? F.hose : (jacke && j === 0) || (o === 'streifen' && i) ? F.zweit : F.oben), { oben: 0 });
  if (look.schuerze) {
    const latz = [
      { b: J.becken, y: -0.16 * s, rx: R.huefte[0] * 1.24, rz: R.huefte[1] * 1.5, k: 0.92 },
      { b, y: y(K.yBrust), rx: R.brust[0] * 1.14, rz: R.brust[1] * 1.22 },
    ];
    for (const innen of [false, true]) N.rohr(latz, grad(-48, 0, 48), F.schuerze, { offen: true, innen });
  }
  const aermel = o === 'weste' || o === 'latz' ? F.zweit : F.oben;
  const kurz = look.aermel === 'kurz';
  for (const [sx, oa, ua] of [[1, J.oaL, J.uaL], [-1, J.oaR, J.uaR]]) {
    const dicker = kurz ? 0.98 : 1.12;
    N.rohr([
      { b: ua, y: -A1 + K.hand * 0.7, rx: K.handgelenk * dicker * 1.1, rz: K.handgelenk * dicker * 1.2 },
      ...(kurz ? [{ b: oa, y: -A1 * 0.6, rx: K.oberarm * 1.12, rz: K.oberarm * 1.2 }] : []),
      { b: oa, y: 0.01 * s, rx: K.oberarm * 1.1, rz: K.oberarm * 1.2, x: -sx * 0.024 * s },
    ], drei, (i) => (kurz && !i ? F.haut : aermel), { unten: K.hand * 1.7, fUnten: look.handschuh ? F.schal : F.haut, oben: 0.03 * s });
  }
}

/**
 * Kopf für weit weg: eine Kugel aus sechs Seiten. Bis zum Haaransatz ist sie Haut (mit Vollbart am Kinn Haar), darüber Haar oder
 * Hut. Langes Haar hängt hinten bis auf die Schultern.
 */
function kopfWeit(N, K) {
  const { look } = K;
  const h = K.hr;
  const wi = rund(6, TAU / 12);
  const haar = look.haar ?? 'kurz';
  const kahl = /^(glatze|kahl)$/.test(haar);
  const [fuelle, oben] = kahl ? [0, 0] : haar === 'afro' ? [0.32, 0.38] : [0.1, 0.13];
  const fHaar = kahl ? F.haut : F.haar;
  // Reihe rundum: r und Höhe y je Ecke (Anteile des Radius); vorn liegen die Ecken 0 und 5, hinten 2 und 3
  const reihe = (fn, f, k = 1) => wi.map((a, j) => {
    const [r, y] = fn(j === 0 || j === 5 ? 0 : j === 1 || j === 4 ? 1 : 2);
    return N.ecke(J.kopf, Math.sin(a) * r * h, K.kopfY + y * h, Math.cos(a) * r * h, Math.sin(a), y, Math.cos(a), f, k);
  });
  const band = (A, B, von = 0, bis = 6) => {
    for (let j = von; j < bis; j++) N.vier(A[j], A[(j + 1) % 6], B[(j + 1) % 6], B[j]);
  };
  const kappe = (A, y, f, k) => {
    const p = N.ecke(J.kopf, 0, K.kopfY + y * h, 0, 0, Math.sign(y), 0, f, k);
    for (let j = 0; j < 6; j++) N.drei(A[j], A[(j + 1) % 6], p);
  };
  // Haaransatz vorn, an der Seite, hinten; vorn und an der Seite reicht die Haut ein Stück darunter
  const ansatzWeit = [0.46, 0.04, -0.3];
  const stirn = (d, hoch = 0) => (i) => [rk(ansatzWeit[i]) * 1.05 + d, ansatzWeit[i] + (i < 2 ? hoch : 0)];
  const baertig = look.bart === 'voll';
  const kinn = (f, k) => reihe(() => (baertig ? [0.95, -0.42] : [0.8, -0.64]), f, k);
  const haut = kinn(F.haut, 0.95);
  band(haut, reihe(stirn(0, kahl ? 0 : 0.07), F.haut));
  kappe(baertig ? kinn(F.haar, 0.95) : haut, -0.96, baertig ? F.haar : F.haut, 0.86);
  const rand = reihe(stirn(kahl ? 0 : 0.02 + fuelle * 0.3), fHaar, 0.94);
  // (im Nacken reicht das Haar tiefer; der Kranz um eine Glatze reicht bis an die Schläfen)
  if (haar !== 'kahl') {
    const um = kahl ? [1, 2, 3, 4] : [2, 3];
    const n = um.map((q) => {
      const [r, y] = !kahl ? [0.84, -0.62] : q === 1 || q === 4 ? [1.07, -0.1] : [0.95, -0.62];
      return N.ecke(J.kopf, Math.sin(wi[q]) * r * h, K.kopfY + y * h, Math.cos(wi[q]) * r * h, Math.sin(wi[q]), -0.5, Math.cos(wi[q]), F.haar, 0.88);
    });
    const o = um.map((q) => (kahl ? N.ecke(J.kopf, Math.sin(wi[q]) * 1.1 * h, K.kopfY + 0.2 * h, Math.cos(wi[q]) * 1.1 * h, Math.sin(wi[q]), 0, Math.cos(wi[q]), F.haar) : rand[q]));
    for (let q = 1; q < um.length; q++) N.vier(n[q - 1], n[q], o[q], o[q - 1]);
  }
  if (LANG[haar]) {
    const { bis, weit, nach } = LANG[haar];
    const lang = [{ b: J.kopf, y: K.kopfY + bis * h, rx: (0.9 + weit) * h, rz: 0.92 * h, z: -nach * h, k: 0.88 }, { b: J.kopf, y: K.kopfY - 0.1 * h, rx: 1.17 * h, rz: 1.17 * h }, { b: J.kopf, y: K.kopfY + 0.42 * h, rx: 0.92 * h, rz: 0.92 * h }];
    const wl = grad(66, 118, 180, 242, 294);
    N.rohr(lang, wl, F.haar, { offen: true });
    N.rohr(lang.slice(0, 2).map((q) => ({ ...q, k: 0.66 })), wl, F.haar, { offen: true, innen: true }); // (neben dem Hals schaut man von vorn hinein)
  }
  if (!look.hut) {
    const o = reihe(() => [kugelig(0.7, fuelle), 0.7], fHaar);
    band(rand, o);
    kappe(o, 0.97 + oben, fHaar, 1.03);
    return;
  }
  band(rand, reihe(() => [1.02, 0.4], fHaar), 1, 4);
  // Hut: Rand, Krone, Deckel; der Strohhut hat eine Krempe. Den hellen Umschlag einer Mütze, das helle Feld der Kappe und den
  // dunklen Schirm der Dienstmütze sieht man auch von weitem
  const stroh = look.hut === 'stroh';
  const umschlag = /^(muetze|zipfel|polizei)$/.test(look.hut);
  const dienst = look.hut === 'polizei';
  if (umschlag) band(reihe(() => [1.14, 0.3], F.hut2, 0.95), reihe(() => [1.16, 0.56], F.hut2), 0, dienst ? 5 : 6);
  if (dienst) band(reihe(() => [1.2, 0.24], F.dunkel), reihe(() => [1.16, 0.56], F.dunkel), 5);
  const reihen = (stroh ? [[1.65, 0.42], [0.98, 0.54], [0.86, 1.08]] : [umschlag ? [1.16, 0.56] : [1.13, 0.3], [1.04, 0.74]]).map((q, i) => reihe(() => q, F.hut, i ? 1 : 0.95));
  for (let i = 1; i < reihen.length; i++) band(reihen[i - 1], reihen[i], 0, look.hut === 'kappe' ? 5 : 6);
  if (look.hut === 'kappe') band(reihe(() => [1.13, 0.3], F.hut2, 0.95), reihe(() => [1.04, 0.74], F.hut2), 5);
  kappe(reihen.at(-1), stroh ? 1.18 : look.hut === 'zipfel' ? 1.6 : 1.24, F.hut, 1.03);
}

/** Was jemand weit weg dabeihat: nur, was man dort noch sieht. */
function dabeiWeit(N, K) {
  const { look, s, R } = K;
  if (look.schal) N.rohr([[-0.045, 1.5], [0.05, 1.22]].map(([h, r]) => ({ b: J.brust, y: K.yN - K.yTaille + h * s, rx: R.kragen[0] * r, rz: R.kragen[1] * r })), RUMPF_WEIT, F.schal);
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
    // (die Mitte zweier Normalen; auf ihre volle Länge bringt sie der Shader)
    const l = lang / 2;
    Q[q] = (Ax + Cx) * l;
    Q[q + 1] = (Ay + Cy) * l;
    Q[q + 2] = (Az + Cz) * l;
    a += 3;
    q += breit;
  }
}
