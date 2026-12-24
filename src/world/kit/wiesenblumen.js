// Wiesenblumen am Straßenrand (22.12.2026, seit 24.12.2026 in vier Formen statt in einer): Von weitem erkennt man eine Blume
// an ihrem Wuchs und ihrer Farbe, nicht an der Art. Die Farbe gibt die Instanz, den Wuchs die Form:
//   korb   Blütenblätter um eine gelbe Mitte: Margerite, Hahnenfuß, Wegwarte, Cosmea
//   auge   breitere um eine große dunkle: Klatschmohn, Kornblume, Sonnenhut, Sonnenblume
//   kerze  ein hoher Blütenstand, unten offen, oben Knospen: Lupine, Fingerhut, Weidenröschen, Enzian
//   dolde  ein flacher Schirm aus kleinen Köpfen: Wilde Möhre, Rainfarn, Goldrute
// Welche wo wächst, sagt xxl/wiesenflor.js. Jede Pflanze ist ein Büschel aus mehreren Stielen mit ein paar Halmen dazwischen,
// weiter weg nur Tupfen an denselben Stellen (Formen wie beim Gras, gras.js FORMEN).
import { mulberry32 } from '../../util.js';
import { windGeo } from '../wind.js';
import { EIGEN, FEST, HALM, Halme, MITTE, OBEN, UNTEN } from '../gras.js';
import { formen } from './shapes.js';

const GELB = [0.95, 0.62, 0.08];
const BRAUN = [0.1, 0.045, 0.03];
// Anteile der Farbe der Instanz: Spitzen der Blütenblätter, ihr Grund, tief in der Kerze und unter dem Schirm
const HELL = [1, 1, 1];
const MATT = [0.78, 0.78, 0.78];
const TIEF = [0.5, 0.5, 0.5];

/** Halme zwischen den Stielen: fünf in der nahen Form, drei in der weiten, hoch bis h Meter. */
function halme(nah, weit, rnd, h = 0.27) {
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + rnd();
    const hoch = h * (0.63 + rnd() * 0.37);
    nah.spitz(Math.sin(a) * 0.11, Math.cos(a) * 0.11, a, hoch, 0.055, 0.5, UNTEN, OBEN, HALM);
    if (i % 2 === 0) weit.spitz(Math.sin(a) * 0.11, Math.cos(a) * 0.11, a, hoch, 0.1, 0.5, UNTEN, OBEN, HALM);
  }
}
/** Stiel vom Boden bei (x, z) nach p, unten b breit. */
const stiel = (H, x, z, p, b) => H.dreieck([x - b, 0, z], [x + b, 0, z], p, UNTEN, UNTEN, MITTE, HALM);

/** n Blüten auf Stielen, blaetter Blütenblätter um eine Mitte der Farbe mitte, sie reicht über den Anteil kern des Halbmessers. */
function koerbe({ keim, n = 6, blaetter = 5, breit = 0.46, mitte = GELB, kern = 0.36 }) {
  const [nah, weit, rnd] = [new Halme(), new Halme(), mulberry32(keim)];
  halme(nah, weit, rnd);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rnd() * 0.6;
    const r = 0.05 + 0.19 * Math.sqrt(i / 5);
    const [x, z, h] = [Math.sin(a) * r, Math.cos(a) * r, 0.22 + rnd() * 0.18];
    const [dx, dz] = [Math.sin(a) * 0.05, Math.cos(a) * 0.05];
    stiel(nah, x, z, [x + dx, h, z + dz], 0.009);
    // die Blüte, zur Seite geneigt
    const m = [x + dx, h + 0.004, z + dz];
    const R = 0.062 + rnd() * 0.018;
    const kipp = 0.5;
    const punkt = (w, rr, y = 0) => {
      const u = Math.sin(w) * rr;
      const v = Math.cos(w) * rr;
      return [m[0] + u, m[1] + y - (u * Math.sin(a) + v * Math.cos(a)) * kipp, m[2] + v];
    };
    const w0 = rnd() * 6;
    for (let k = 0; k < blaetter; k++) {
      const w = w0 + (k / blaetter) * Math.PI * 2;
      const [l, s, o] = [punkt(w - breit, R * 0.86, 0.008), punkt(w, R * 1.1, 0.006), punkt(w + breit, R * 0.86, 0.008)];
      nah.dreieck(m, l, s, MATT, HELL, HELL, EIGEN);
      nah.dreieck(m, s, o, MATT, HELL, HELL, EIGEN);
    }
    for (let k = 0; k < 4; k++) {
      const w = w0 + (k / 4) * Math.PI * 2;
      nah.dreieck(punkt(0, 0, 0.022), punkt(w, R * kern, 0.012), punkt(w + Math.PI / 2, R * kern, 0.012), mitte, mitte, mitte, FEST);
    }
    const q = [0, 1, 2, 3].map((k) => punkt(w0 + (k * Math.PI) / 2, R * 1.08));
    weit.dreieck(q[0], q[1], q[2], HELL, HELL, HELL, EIGEN);
    weit.dreieck(q[0], q[2], q[3], HELL, HELL, HELL, EIGEN);
  }
  return [nah, weit];
}

/** Vier Kerzen, die höchste in der Mitte: an jeder sieben Kränze aus hängenden Blüten, nach oben kleiner, die Spitze noch grün. */
function kerzen() {
  const [nah, weit, rnd] = [new Halme(), new Halme(), mulberry32(79)];
  halme(nah, weit, rnd, 0.34);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4 + rnd() * 0.6;
    const r = i ? 0.1 + 0.05 * i : 0.02;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    const h = (i ? 0.62 : 0.86) + rnd() * 0.12;
    const [dx, dz] = [Math.sin(a) * 0.07, Math.cos(a) * 0.07];
    /** Punkt am Stängel, t: Anteil der Höhe, u: zur Seite, v: Winkel dazu. */
    const am = (t, u = 0, v = 0, y = 0) => [x + dx * t * t + Math.sin(v) * u, h * t + y, z + dz * t * t + Math.cos(v) * u];
    stiel(nah, x, z, am(0.97), 0.013);
    // Blätter am unteren Stängel, waagrecht hinaus und mit hängender Spitze
    for (let k = 0; k < 4; k++) {
      const [v, t] = [a + k * 2.1, 0.1 + 0.08 * k];
      nah.dreieck(am(t, 0.02, v + 1.5), am(t, 0.02, v - 1.5), am(t, 0.15 - 0.02 * k, v, 0.05), UNTEN, UNTEN, OBEN, HALM);
    }
    const kraenze = 7;
    const dick = (t) => 0.066 * (1 - 0.8 * ((t - 0.4) / 0.58));
    for (let k = 0; k < kraenze; k++) {
      const t = 0.4 + (0.5 * k) / (kraenze - 1);
      const [v0, R] = [a + k * 0.7, dick(t)];
      const oben = am(t + 0.075);
      for (let j = 0; j < 4; j++) {
        const v = v0 + (j / 4) * Math.PI * 2;
        nah.dreieck(oben, am(t, R, v - 0.62), am(t, R, v + 0.62), k > 4 ? MATT : TIEF, HELL, HELL, EIGEN);
      }
    }
    for (let j = 0; j < 3; j++) nah.dreieck(am(1), am(0.93, 0.016, a + j * 2.1), am(0.93, 0.016, a + j * 2.1 + 2.1), OBEN, MITTE, MITTE, HALM);
    // von weitem zwei Blätter über Kreuz
    stiel(weit, x, z, am(0.5), 0.02);
    for (const v of [a, a + Math.PI / 2]) {
      const [l, o] = [am(0.44, 0.054, v), am(0.44, 0.054, v + Math.PI)];
      weit.dreieck(am(0.36), l, o, MATT, HELL, HELL, EIGEN);
      weit.dreieck(l, o, am(0.99), HELL, HELL, MATT, EIGEN);
    }
  }
  return [nah, weit];
}

/** Vier Schirme verschieden hoch, jeder aus sieben flachen Kuppeln auf Strahlen. */
function dolden() {
  const [nah, weit, rnd] = [new Halme(), new Halme(), mulberry32(80)];
  halme(nah, weit, rnd, 0.32);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4 + rnd() * 0.6;
    const r = 0.02 + 0.18 * Math.sqrt(i / 3);
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    const h = 0.6 - 0.08 * i + rnd() * 0.06;
    const m = [x + Math.sin(a) * 0.06, h, z + Math.cos(a) * 0.06];
    const R = 0.125 - 0.01 * i;
    // Punkt des Schirms, u und v von seiner Mitte: außen tiefer, und wie der Korb ein wenig zur Seite geneigt
    const am = (u, v, y) => [m[0] + u, m[1] + y - 1.6 * (u * u + v * v) - (u * Math.sin(a) + v * Math.cos(a)) * 0.22, m[2] + v];
    const punkt = (w, rr, y) => am(Math.sin(w) * rr, Math.cos(w) * rr, y);
    const gabel = [m[0] - Math.sin(a) * 0.012, h - 0.1, m[2] - Math.cos(a) * 0.012];
    stiel(nah, x, z, gabel, 0.011);
    for (let k = 0; k < 3; k++) {
      const w = a + (k * Math.PI * 2) / 3;
      nah.dreieck(gabel, punkt(w - 0.1, R * 0.7, 0), punkt(w + 0.1, R * 0.7, 0), MITTE, MITTE, MITTE, HALM);
    }
    for (let k = 0; k < 7; k++) {
      const [w, rr] = k ? [a + (k * Math.PI) / 3, R * 0.7] : [a, 0];
      const [u, v] = [Math.sin(w) * rr, Math.cos(w) * rr];
      const eck = (j) => am(u + Math.sin(w + (j * Math.PI) / 2) * R * 0.42, v + Math.cos(w + (j * Math.PI) / 2) * R * 0.42, 0);
      const spitze = am(u, v, 0.026);
      for (let j = 0; j < 4; j++) nah.dreieck(spitze, eck(j), eck(j + 1), HELL, MATT, MATT, EIGEN);
    }
    stiel(weit, x, z, punkt(0, 0, 0), 0.016);
    for (let j = 0; j < 3; j++) weit.dreieck(punkt(0, 0, 0.034), punkt(a + (j * Math.PI * 2) / 3, R * 1.15, 0), punkt(a + ((j + 1) * Math.PI * 2) / 3, R * 1.15, 0), HELL, MATT, MATT, EIGEN);
  }
  return [nah, weit];
}

/** Die Formen, in der Reihenfolge ihrer Netze (xxl/saum.js). */
const BAU = {
  korb: () => koerbe({ keim: 78 }),
  auge: () => koerbe({ keim: 81, blaetter: 6, breit: 0.5, mitte: BRAUN, kern: 0.44 }),
  kerze: kerzen,
  dolde: dolden,
};
export const BLUMENFORMEN = Object.keys(BAU);
export function blumenGeo(form) {
  const [nah, weit] = BAU[form]();
  return windGeo(formen(nah.geo(), weit.geo(), null));
}
