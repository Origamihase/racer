// Lampenlicht: Was nachts leuchtet, beleuchtet auch, was darum herum steht. Bis zum 22.12.2026 glühten Laternen und
// Schaufenster nur selbst; Straße, Gehweg, Hauswände, Menschen und parkende Autos daneben blieben dunkelblau, und die
// Scheinwerfer der anderen Autos warfen kein Licht.
//
// Echte Lichtquellen für hundert Laternen und Fenster wären viel zu teuer. Stattdessen steht in zwei kleinen Bildern von
// oben (curve.js LICHTKARTE und VERKEHRSLICHT), wie viel Licht an welcher Stelle der Straße ankommt, und jede Fläche der
// Welt schlägt nachts einmal darin nach (curve.js cwLaternen). Das ist kein weiterer Durchgang und keine Lichtquelle mehr.
//
// Lichtkarte: was fest steht. Ein Ring entlang der Fahrt; rückt der Wagen vor, werden vorn ein paar Zeilen gerechnet, der
// Rest bleibt liegen. Woher das Licht kommt, steht in keiner Liste: Jeder Baustein der Orte mit leuchtenden Flächen
// (citycore.js licht) beleuchtet seine Umgebung von dort aus, wo sie an ihm sitzen. Wer etwas Neues mit Licht baut,
// bekommt den Schein auf dem Pflaster dazu.
//
// Verkehrslicht: Scheinwerfer und Rücklichter aller Autos, in jedem Bild neu (relativ zum Wagen, 48 kB).
import { LICHTKARTE as KARTE, LICHT_TEX, GLANZ_TEX, GLANZ_ENG, VERKEHRSLICHT as VK, VERKEHR_TEX, sunUniforms } from '../../curve.js';
import { FENSTER_U, stumm } from '../kit/citycore.js';

const { b: B, l: L } = KARTE;
const DX = KARTE.breit / B;

/**
 * Laternen geben unter sich stark und werfen einen Kegel, dessen Rand mit ihrer Höhe wächst (gerechnet wie aus fuss +
 * wuchs · Höhe Metern, damit auch die niedrigen Gaslaternen einen Schein haben; weiter als weit mal so viel reicht
 * keine). Alle anderen Flächen geben glut je Quadratmeter in den Halbraum vor sich, fenster (Fenster und Schaufenster)
 * in ihrer farbe (linear), leuchten (der Leucht-Eimer der Bausteine: Lichterketten, Anzeigen) in ihrer eigenen, decke
 * (die leuchtende Unterseite eines Dachs) nach unten. Eine kleine Lampe ist viel heller als eine leuchtende Fläche:
 * strahler für die Leuchten unter einer Decke, laempchen für alles, was ringsum strahlt (an der Haustür, in der Kette).
 * bis: höher als so sitzt nichts, dessen Schein noch am Boden ankäme; reicht: so hoch klettert der Schein.
 * Um jeden Brunnen stehen Strahler im Boden: Er ist unten am hellsten und wird nach oben dunkler (reicht mal seine
 * Höhe), der Platz um ihn ist saum Meter weit hell. Den am Ziel sucht der Fahrer von weitem: Er ist ziel mal so hell.
 */
export const LICHT = {
  laterne: { stark: 0.52, farbe: [1.0, 0.64, 0.33], fuss: 3.2, wuchs: 0.45, weit: 2.4 },
  fenster: { glut: 2.6, farbe: [1.0, 0.6, 0.28], weit: 9, bis: 4.2, reicht: 3.2 },
  leuchten: { glut: 2.6, weit: 9, bis: 5, reicht: 3.2 },
  decke: { glut: 1.15, weit: 14, bis: 13 },
  strahler: 8,
  laempchen: 25,
  brunnen: { stark: 0.34, farbe: [1.0, 0.8, 0.54], saum: 4.5, reicht: 1.3, ziel: 2.6 },
};

/** So weit reicht eine Laterne von h Metern Höhe. */
const weitVon = (h) => LICHT.laterne.weit * (LICHT.laterne.fuss + LICHT.laterne.wuchs * h);
const byte = (v) => Math.min(255, Math.round(v * 255));
const wrap = (n, m) => ((n % m) + m) % m;
const glatt = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const KANTE = 3; // größere Dreiecke werden geteilt: Ein langes Schaufenster leuchtet auf ganzer Länge
const KLEIN = 0.05; // m²: ab so viel leuchtender Fläche zählt eine Quelle
const WERTE = ['x', 'y', 'z', 'nx', 'ny', 'nz', 'k'];
/** Die Fläche von p in die Zelle q legen (Lage, Richtung, Kraft k und Farbe nach der Fläche gewichtet). */
const dazu = (zellen, key, art, p) => {
  let q = zellen.get(key);
  if (!q) zellen.set(key, (q = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, k: 0, a: 0, farbe: [0, 0, 0], art }));
  for (const k of WERTE) q[k] += p.a * p[k];
  for (let k = 0; k < 3; k++) q.farbe[k] += p.a * p.farbe[k];
  q.a += p.a;
};
const mittel = (q) => ({ ...Object.fromEntries(WERTE.map((k) => [k, q[k] / q.a])), a: q.a, farbe: q.farbe.map((v) => v / q.a), art: q.art });

/**
 * Die leuchtenden Dreiecke von geo in Zellen zusammenfassen: je anderthalb Meter und Blickrichtung (Decken je zwei und
 * nach ihrer Höhe) eine Quelle, eine Laterne ist eine einzige. Was nach oben schaut, beleuchtet nur den Himmel.
 * fenster: nur Flächen mit der Bildkoordinate FENSTER_U (citycore.js licht) und alle in der Farbe der Fenster, sonst
 * alle, in ihrer Eckenfarbe.
 */
function sammle(zellen, geo, laterne, fenster) {
  if (!geo) return;
  const P = geo.attributes.position.array;
  const U = fenster ? geo.attributes.uv.array : null;
  const F = fenster ? null : geo.attributes.color;
  const I = geo.index ? geo.index.array : null;
  const n = I ? I.length : P.length / 3;
  const ecke = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  const mitte = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  const teile = (a, b, c, normale, farbe, kraft) => {
    const ab = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const bc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    const ca = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
    const lang = Math.max(ab, bc, ca);
    if (lang > KANTE && !laterne) {
      // an der längsten Seite halbieren
      const [p, q, r] = lang === ab ? [a, b, c] : lang === bc ? [b, c, a] : [c, a, b];
      const m = mitte(p, q);
      teile(p, m, r, normale, farbe, kraft);
      teile(m, q, r, normale, farbe, kraft);
      return;
    }
    const s = (ab + bc + ca) / 2;
    const f = Math.sqrt(Math.max(0, s * (s - ab) * (s - bc) * (s - ca)));
    const x = (a[0] + b[0] + c[0]) / 3;
    const y = (a[1] + b[1] + c[1]) / 3;
    const z = (a[2] + b[2] + c[2]) / 3;
    const [nx, ny, nz] = normale;
    const fl = { x, y, z, nx, ny, nz, k: kraft, a: f, farbe };
    if (laterne) return dazu(zellen, '', 'laterne', fl);
    const decke = ny < -0.6;
    if (ny > 0.6 || y > (decke ? LICHT.decke : fenster ? LICHT.fenster : LICHT.leuchten).bis) return;
    if (decke) dazu(zellen, `d${+fenster}${Math.round(x / 2)}|${Math.round(z / 2)}|${Math.round(y / 2)}`, 'decke', fl);
    else dazu(zellen, `${+fenster}${Math.round(x / 1.5)}|${Math.round(z / 1.5)}|${Math.round(nx * 2)}|${Math.round(nz * 2)}`, fenster ? 'fenster' : 'leuchten', fl);
  };
  for (let t = 0; t < n; t += 3) {
    const a = I ? I[t] : t;
    if (fenster && Math.abs(U[a * 2] - FENSTER_U) > 1e-4) continue;
    const farbe = F ? [F.getX(a), F.getY(a), F.getZ(a)] : laterne ? LICHT.laterne.farbe : LICHT.fenster.farbe;
    const [p, q, r] = [ecke(a), ecke(I ? I[t + 1] : t + 1), ecke(I ? I[t + 2] : t + 2)];
    const [ux, uy, uz, vx, vy, vz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2], r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    // (eine Leuchte unter der Decke misst höchstens gut einen Quadratmeter, eine leuchtende Decke viel mehr)
    if (l > 0) teile(p, q, r, [nx / l, ny / l, nz / l], farbe, ny < -0.6 * l && l < 1.2 ? LICHT.strahler : 1);
  }
}

const merk = new Map();
/**
 * Lichtquellen eines Bausteins in seinen eigenen Koordinaten: [{ x, y, z, nx, ny, nz, k, a, farbe, art }], art wie in
 * LICHT, k: um wie viel heller als eine gewöhnliche leuchtende Fläche. Ein Flutlichtmast (info.flutlicht) wirkt wie eine
 * hohe Laterne.
 * stumm: Wird der Baustein dafür zum ersten Mal gebaut, zieht er nicht aus dem Würfel des Spiels.
 */
export function quellenVon(kit, name) {
  let q = merk.get(name);
  if (q) return q;
  q = [];
  merk.set(name, q);
  const baukasten = kit.kitOf(name);
  const geo = baukasten.geo && stumm(() => baukasten.geo(name));
  if (!geo) return q;
  const { kind, flutlicht } = kit.info(name);
  const laterne = kind === 'lamp' || !!flutlicht;
  const zellen = new Map();
  sammle(zellen, geo.gloss, laterne, true);
  if (kind !== 'lamp') sammle(zellen, geo.light, laterne, false);
  // Einzelne Lämpchen (Haustür, Lichterkette, Riesenrad) leuchten zusammen: je vier Meter eine Quelle
  const grob = new Map();
  for (const c of zellen.values()) {
    const m = mittel(c);
    if (laterne || m.a >= KLEIN) q.push(m);
    else dazu(grob, `${m.art}${Math.round(m.x / 4)}|${Math.round(m.z / 4)}`, m.art, m);
  }
  for (const c of grob.values()) {
    if (c.a < KLEIN) continue;
    const m = mittel(c);
    if (m.art !== 'decke') m.k += (LICHT.laempchen - 1) * (1 - Math.min(1, Math.hypot(m.nx, m.ny, m.nz)));
    q.push(m);
  }
  return q;
}

/**
 * Lichtquellen eines Ortsplans in Metern der Fahrt ab seinem Anfang, der Reihe nach: [{ x, u, h, nx, ny, nu, a, farbe,
 * art }] (h: Meter über dem Boden; a: Fläche mal Kraft), dazu die Brunnen: { x, u, h, r, farbe, art }.
 * merker: { i, out } – je Aufruf kommen höchstens neu bisher unbekannte Bausteine dran; fertig, wenn etwas zurückkommt.
 */
export function quellenImOrt(kit, plan, merker = { i: 0, out: [] }, neu = Infinity) {
  const alle = plan.modell?.bauten ? [...plan.items, ...plan.modell.bauten] : plan.items;
  for (; merker.i < alle.length; merker.i++) {
    const it = alle[merker.i];
    if (it.external || it.tiefe) continue;
    if (!merk.has(it.name) && neu-- <= 0) return null;
    const c = Math.cos(it.ry);
    const s = Math.sin(it.ry);
    for (const q of quellenVon(kit, it.name)) {
      const x = it.x + q.x * c + q.z * s;
      const rand = q.art === 'laterne' ? weitVon(q.y) : 0;
      if (x < KARTE.x0 - rand || x > KARTE.x0 + KARTE.breit + rand) continue; // (hinter den Häusern)
      merker.out.push({ x, u: -(it.z - q.x * s + q.z * c), h: it.y + q.y, nx: q.nx * c + q.nz * s, ny: q.ny, nu: q.nx * s - q.nz * c, a: q.a * q.k, glanz: (0.11 * q.a * Math.sqrt(q.k)) ** (1 / GLANZ_ENG), farbe: q.farbe, art: q.art });
    }
  }
  for (const f of plan.fountains ?? []) merker.out.push({ x: f.x, u: -f.z, h: f.h, r: f.r, farbe: LICHT.brunnen.farbe.map((v) => v * (f.goal ? LICHT.brunnen.ziel : 1)), art: 'brunnen' });
  return merker.out.sort((p, q) => p.u - q.u);
}

// Weiter leuchtet keine Quelle (die Flutlichtmasten der Terminals sind 25 m hoch)
const WEIT = weitVon(25);
/** Erste Quelle der sortierten Liste Q bei u oder dahinter. */
function erste(Q, u) {
  let a = 0;
  let b = Q.length;
  while (a < b) {
    const m = (a + b) >> 1;
    if (Q[m].u < u) a = m + 1;
    else b = m;
  }
  return a;
}

// So viele Zeilen auf einmal kommen vorn dazu (weiter vorn als das Licht zu sehen ist, siehe cwLaternen)
const SCHUB = 8;
/**
 * Die ganze Karte auf einmal zu rechnen dauert 5 bis 40 ms, das ruckelt. Ein Bild rechnet deshalb höchstens zeilen Zeilen
 * und sieht in bausteine noch unbekannten Bausteinen eines Orts nach. Sofort kommt nur, was jemand sieht: bis nah Meter
 * voraus, sobald die Lampen heller sind als sacht (in der Dämmerung blenden sie von 0 an auf, da fällt es nicht auf).
 */
export const JE_BILD = { zeilen: 64, bausteine: 10, nah: 200, sacht: 0.1 };

export class Lichtkarte {
  constructor() {
    this.zeileF = new Float32Array(B * 5); // Rot, Grün, Blau, Rot mal Höhe, Leuchte
    this.von = 0; // Meter der Fahrt [von, bis) stehen im Ring
    this.bis = 0;
    this.offen = new Uint8Array(L); // 1: Diese Zeile des Rings ist noch zu rechnen
    this.reihum = 0; // hier geht es im nächsten Bild weiter
    this.orte = []; // [{ s0, quellen, b, c }], mit denen gerechnet ist: Eine Quelle liegt bei x + c + b · (s0 + u)
    this.jetzt = []; // orte des letzten update und der Ort des Wagens dabei (laternen)
    this.s = 0;
  }

  /**
   * Einmal je Bild. s: Ort des Wagens, orte: [{ s0, quellen, a, b }], was gerade im Bereich der Karte leuchtet (s0: Meter
   * der Fahrt, von denen die Quellen zählen; a, b: Scherung seines Rahmens, trip.shearsInto). Am Tag bleibt sie liegen.
   * Im eigenen Rahmen und auf der geraden Rampe steht ein Ort in der Karte still. Nur in der Kurve einer Ausfahrt dreht
   * sich der andere Rahmen weg, dann wird sein Bereich neu gerechnet, sobald etwas merklich verrutscht ist.
   */
  update(s, orte) {
    sunUniforms.uLichtRing.value = wrap((s - KARTE.hinten) / KARTE.lang, 1);
    this.jetzt = orte;
    this.s = s;
    if (sunUniforms.uLampe.value <= 0) {
      this.von = this.bis = 0;
      return;
    }
    const lo = Math.floor((s - KARTE.hinten) / SCHUB) * SCHUB;
    const hi = lo + L;
    if (lo < this.von || lo >= this.bis) this.bis = lo; // nichts im Ring passt noch
    this.von = lo;
    for (; this.bis < hi; this.bis++) this.offen[wrap(this.bis, L)] = 1;
    // Wo ein Ort dazugekommen, weggefallen oder verrutscht ist, stimmen die Zeilen nicht mehr
    const alt = this.orte;
    const gilt = orte.map(({ s0, quellen, a, b }) => {
      const da = alt.find((q) => q.quellen === quellen && q.s0 === s0);
      const weg = (S) => Math.abs(a - b * s - da.c + (b - da.b) * S);
      if (da && weg(s) <= 0.2 && weg(s + 60) <= 0.4 && weg(s + 200) <= 1.2) return da;
      return { s0, quellen, b, c: a - b * s };
    });
    for (const q of alt) if (!gilt.includes(q)) this.nochmal(q);
    for (const q of gilt) if (!alt.includes(q)) this.nochmal(q);
    this.orte = gilt;
    // Nah am Wagen sofort, weiter vorn reihum: Wer in diesem Bild nicht drankommt, ist im nächsten als Erster dran
    const nah = sunUniforms.uLampe.value > JE_BILD.sacht ? Math.min(hi, Math.ceil(s) + JE_BILD.nah) : lo;
    let n = 0;
    for (let S = lo; S < nah; S++) n += this.rechne(S);
    const weit = hi - nah;
    const ab = this.reihum - nah;
    for (let k = 0, frei = JE_BILD.zeilen; k < weit && frei > 0; k++) {
      const S = nah + wrap(ab + k, weit);
      if (!this.rechne(S)) continue;
      this.reihum = S + 1;
      frei--;
      n++;
    }
    if (n) LICHT_TEX.needsUpdate = GLANZ_TEX.needsUpdate = true;
  }

  /** Die Zeile bei S rechnen, falls sie noch offen ist. Ergebnis: 1, wenn sie es war. */
  rechne(S) {
    const i = wrap(S, L);
    if (!this.offen[i]) return 0;
    this.offen[i] = 0;
    this.zeile(S);
    return 1;
  }

  /** Alle Zeilen, in die der Ort q (wie in orte) leuchtet, sind noch einmal zu rechnen. */
  nochmal({ s0, quellen: Q }) {
    if (!Q.length) return;
    const bis = Math.min(this.bis, Math.ceil(s0 + Q[Q.length - 1].u + WEIT));
    for (let S = Math.max(this.von, Math.floor(s0 + Q[0].u - WEIT)); S < bis; S++) this.offen[wrap(S, L)] = 1;
  }

  /**
   * Die Laternen von hinten Metern hinter dem Wagen bis vorn Meter voraus in die Liste out legen, die nächsten zuerst und
   * höchstens so viele, wie sie Plätze hat: { x quer, y Höhe der Leuchte, d Meter voraus, kraft }. Ergebnis: ihre Zahl.
   * kraft: Licht in einem Meter Abstand, passend zum Schein auf dem Boden (LICHT.laterne).
   */
  laternen(out, hinten, vorn) {
    const A = LICHT.laterne;
    let n = 0;
    for (const { s0, quellen: Q, a, b } of this.jetzt) {
      const u0 = this.s - s0;
      for (let k = erste(Q, u0 - hinten); k < Q.length && Q[k].u <= u0 + vorn; k++) {
        const q = Q[k];
        if (q.art !== 'laterne') continue;
        const d = q.u - u0;
        let i = Math.min(n, out.length);
        while (i > 0 && Math.abs(out[i - 1].d) > Math.abs(d)) i--;
        if (i >= out.length) continue;
        const frei = out[Math.min(n, out.length - 1)];
        for (let j = Math.min(n, out.length - 1); j > i; j--) out[j] = out[j - 1];
        out[i] = frei;
        frei.x = q.x + a + b * d;
        frei.y = (q.boden ?? 0) + q.h;
        frei.d = d;
        frei.kraft = A.stark * (A.fuss + A.wuchs * q.h) ** 2;
        if (n < out.length) n++;
      }
    }
    return n;
  }

  /** Die Zeile bei S (Meter der Fahrt, ganz) rechnen. */
  zeile(S) {
    const F = this.zeileF.fill(0);
    for (const o of this.orte) {
      const u = S + 0.5 - o.s0;
      const Q = o.quellen;
      let k0 = erste(Q, u - WEIT); // (der Reihe nach: nur, was so weit reicht)
      for (; k0 < Q.length && Q[k0].u < u + WEIT; k0++) {
        const q = Q[k0];
        const A = LICHT[q.art];
        const laterne = q.art === 'laterne';
        const brunnen = q.art === 'brunnen';
        const h = laterne ? A.fuss + A.wuchs * q.h : q.h;
        const weit = laterne ? A.weit * h : brunnen ? q.r + A.saum : A.weit;
        const ds = u - q.u;
        if (ds > weit || ds < -weit) continue;
        const qx = q.x + o.c + o.b * (o.s0 + q.u);
        const i0 = Math.max(0, Math.ceil((qx - weit - KARTE.x0) / DX - 0.5));
        const i1 = Math.min(B - 1, Math.floor((qx + weit - KARTE.x0) / DX - 0.5));
        const h2 = h * h;
        const reicht = brunnen ? Math.min(KARTE.hoch, A.reicht * q.h) : (A.reicht ?? (q.boden ?? 0) + q.h - 0.2);
        const rund = laterne || brunnen ? 0 : (1 - Math.min(1, Math.hypot(q.nx, q.ny, q.nu))) / 4; // Kugeln, Kästen: überallhin
        for (let i = i0; i <= i1; i++) {
          const dx = KARTE.x0 + (i + 0.5) * DX - qx;
          const d2 = dx * dx + ds * ds;
          const rand = 1 - d2 / (weit * weit);
          if (rand <= 0) continue;
          let e;
          if (laterne) {
            const f = 1 + d2 / h2;
            e = A.stark / (f * Math.sqrt(f));
          } else if (brunnen) {
            const d = Math.sqrt(d2);
            e = A.stark * (0.6 + 0.4 * glatt(0, q.r, d)) * (1 - glatt(q.r + 1.5, weit, d));
          } else {
            const r2 = d2 + h2;
            const vor = Math.max(0, dx * q.nx + ds * q.nu - h * q.ny) + rund * Math.sqrt(r2);
            if (vor <= 0) continue;
            e = (A.glut * q.a * vor * h) / (Math.PI * r2 * (r2 + 0.3));
          }
          if (rand < 0.4 && !brunnen) e *= rand * 2.5;
          const k = i * 5;
          F[k] += e * q.farbe[0];
          F[k + 1] += e * q.farbe[1];
          F[k + 2] += e * q.farbe[2];
          F[k + 3] += e * q.farbe[0] * reicht;
          if (laterne) F[k + 4] += Math.exp(-d2 / 2.2);
          else if (q.art === 'decke') F[k + 4] += q.glanz * Math.exp(-d2 / 1.5);
        }
      }
    }
    const D = LICHT_TEX.image.data;
    const G = GLANZ_TEX.image.data;
    const a0 = wrap(S, L) * B;
    for (let i = 0; i < B; i++) {
      const k = i * 5;
      const p = (a0 + i) * 4;
      const m = F[k];
      D[p] = byte(Math.sqrt(m));
      D[p + 1] = byte(Math.sqrt(F[k + 1]));
      D[p + 2] = byte(Math.sqrt(F[k + 2]));
      D[p + 3] = m > 1e-6 ? byte(F[k + 3] / m / KARTE.hoch) : 0;
      G[a0 + i] = byte(F[k + 4]);
    }
  }
}

/** Licht der Autos auf der Straße: Scheinwerfer (ab der Stoßstange, vorn Meter weit) und Rücklichter (rot, dahinter). */
export const WAGENLICHT = { vorn: 36, stark: 0.8, hinten: 5.5, rot: 0.2, brems: 0.48 };
const STUFEN = 4095;
const HOCH = Float32Array.from({ length: 256 }, (_, i) => ((i / 255) ** 2) * STUFEN); // Punkt des Bilds → Licht
const TIEF = Uint8Array.from({ length: STUFEN + 1 }, (_, i) => Math.round(Math.sqrt(i / STUFEN) * 255)); // und zurück
const VX = VK.breit / VK.b;

export class Verkehrslicht {
  constructor() {
    this.voll = false; // stand im letzten Bild etwas darin?
    this.neu = false;
  }

  leeren() {
    if (this.voll) VERKEHR_TEX.image.data.fill(0);
    this.neu = this.voll;
    this.voll = false;
  }

  /**
   * Ein Wagen: x quer, d Meter voraus, yaw (0: fährt wie der eigene, π: kommt entgegen), len, brems: bremst er gerade;
   * k: Stärke (0 … 1), weiss: Scheinwerfer (der eigene Wagen hat seine genauen, curve.js cwKegel).
   */
  wagen(x, d, yaw, len, brems, k = 1, weiss = true) {
    const vor = Math.cos(yaw);
    if (Math.abs(vor) < 0.5 || k <= 0) return; // (quer nach einem Unfall)
    const seit = -Math.sin(yaw) / vor; // Meter quer je Meter längs
    const richtung = Math.sign(vor);
    const A = WAGENLICHT;
    if (weiss) this.strahl(x, d, seit, richtung, len / 2, A.vorn, A.stark * k, 0);
    this.strahl(x, d, seit, -richtung, len / 2, A.hinten, (brems ? A.brems : A.rot) * k, 1);
  }

  /** Ein Strahl von der Kante des Wagens (ab Meter von der Mitte) lang Meter in Richtung ri; kanal 0 weiß, 1 rot. */
  strahl(x, d, seit, ri, ab, lang, stark, kanal) {
    const D = VERKEHR_TEX.image.data;
    const a = d + ri * ab;
    const b = a + ri * lang;
    const j0 = Math.max(0, Math.ceil(Math.min(a, b) + VK.hinten - 0.5));
    const j1 = Math.min(VK.l - 1, Math.floor(Math.max(a, b) + VK.hinten - 0.5));
    for (let j = j0; j <= j1; j++) {
      const dd = j + 0.5 - VK.hinten - d; // Meter von der Mitte des Wagens (mit Vorzeichen)
      const z = dd * ri - ab;
      const e = kanal ? stark * glatt(-0.4, 0.9, z) * (1 - glatt(0.9, lang, z)) : stark * glatt(0, 5, z) * (1 - glatt(9, lang, z));
      if (e < 0.002) continue;
      const w = kanal ? 1.5 + 0.45 * z : 1.8 + 0.26 * z;
      const xc = x + seit * dd;
      const i0 = Math.max(0, Math.ceil((xc - w - VK.x0) / VX - 0.5));
      const i1 = Math.min(VK.b - 1, Math.floor((xc + w - VK.x0) / VX - 0.5));
      for (let i = i0; i <= i1; i++) {
        const u = Math.abs(VK.x0 + (i + 0.5) * VX - xc) / w;
        const v = e * (1 - u * u * (3 - 2 * u));
        const p = (j * VK.b + i) * 2 + kanal;
        D[p] = TIEF[Math.min(STUFEN, HOCH[D[p]] + v * STUFEN) | 0];
      }
      this.voll = true;
    }
  }

  fertig() {
    if (this.neu || this.voll) VERKEHR_TEX.needsUpdate = true;
  }
}
