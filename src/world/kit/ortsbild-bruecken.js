// Brücken am Brunnenplatz (#672). Die Ufer gehören zum Modell und reichen bis unter die Fahrbahn.
// So stimmen sie auch in der Ferne und auf Plätzen, die auf einer anderen Seite der Straße liegen.
import { PAL as P, STEIN, LACK } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { baum, teil } from './ortsbild-bau.js';
import { spruce } from './parts.js';
import { busch, fels, felswand, findling, zufall } from './ortsbild-fels.js';

const seiten = [-1, 1];
const beton = mix(STEIN.grauwacke, P.concrete, 0.6);
const eisen = mix(P.darkMetal, P.steel, 0.32);
const blau = mix(P.petrol, P.glass, 0.42);

// Das Wasser im Ausschnitt des Flusstals. Eine niedrige Einfassung schließt es zum Platz hin ab.
export function fluss({ F, W }, w, d) {
  const z = -d / 2;
  F.box(0, 0, z, w, 0.13, d - 0.6, mix(P.ink, LACK.see, 0.45), { skip: 'bfklr' });
  W.poolRect(0, 0.39, z, w, d - 0.6, fels.tief, { rings: 0.08 });
  for (const s of seiten) {
    F.box(0, 0, z + s * (d / 2 - 0.15), w + 0.52, 0.55, 0.3, P.granite);
    F.box(s * (w / 2 + 0.12), 0, z, 0.24, 0.64, d - 0.6, beton);
  }
}

// Längsschnitt der Böschung. Die Mitte bleibt ein Tal, vorn und hinten fällt der Hang zum Platz ab.
// Die Steinbank trägt die Fahrbahn auch an den Ecken, wo der grüne Hang schon abfällt.
function ufer(b, w, d, y, fuss, breite) {
  const { F } = b;
  const r = w / 2;
  for (const s of seiten) {
    const spann = r - fuss;
    const tal = spann > 7;
    // Bei den tiefen Tälern liegt vor dem Hang noch ein bewaldeter Absatz.
    const profil = tal ? [[0.16, 0.16], [0.32, 0.32 + s * 0.065], [0.48, 0.49 - s * 0.05],
      [0.63, 0.68 - s * 0.06], [0.79, 0.81 + s * 0.04]] : [[0.32, 0.32 + s * 0.065], [0.63, 0.68 - s * 0.06]];
    const spalten = [[fuss, 0.63], ...profil.map(([t, q]) => [fuss + spann * t, y * q]), [r - 1.15, y - 0.21], [r - 0.07, y - 0.1]];
    const vorn = tal ? [[0, -1.32], [0.27, -1.75], [0.7, -2.35], [1, -2.74]] : [[0, -0.02], [0.26, -0.48], [0.72, -1.02], [1, -1.8]];
    felswand(b, {
      spalten: spalten.map(([x, h]) => [s * x, h]).sort((a, c) => a[0] - c[0]),
      reihen: [...vorn, [1, 1.7 - d], [0.55, 0.84 - d], [0, 0.02 - d]],
      zacken: tal ? 0.84 : 0.44, ruhig: x => Math.abs(x) === fuss,
      farbe: (i, j) => {
        if (j === 3) return P.grass[2];
        if (j === 4 || (j === 2 && (i + s) % 3) || (tal && j < 2 && zufall(i + w, j + s) > 0.55)) return fels.moos;
        return (i + j) % 2 ? fels.kalkdunkel : fels.gneishell;
      },
    });
    const x = s * (r - 1.06);
    F.box(x, 0, -d / 2, 1.94, y - 0.23, breite + 0.23, P.granite);
    F.box(x, y - 0.23, -d / 2, 2.08, 0.24, breite + 0.52, beton, { bottom: true });
    if (tal) {
      for (let i = 1; i <= 5; i++) {
        const [u, h] = spalten[i];
        const q = zufall(i + w, s);
        if (i <= 2 && (i === 1 || breite < 3)) spruce(b, s * u, h - 0.5, -3.25, 0.83, 3.2 + q);
        if (i > 1) spruce(b, s * (u + 1.65 * (q - 0.5)), 0, -1.03 - 0.3 * q, 0.99, 3.1 + 3.2 * q);
        if (!b.lod) {
          findling(b, [s * (u - 0.67), 0.56, -1.05], 0.64 + q * 0.46, fels.kalkdunkel, i);
          busch(b, s * (u + 0.49), 0.56, -0.87, 0.58 + q * 0.31);
        }
      }
    }
    if (!b.lod) {
      busch(b, s * (fuss + 0.69), 0.57, -1.11, 0.82);
      busch(b, s * (fuss + 1.6), 0.65, -0.82, 0.67);
    }
  }
}

// Knapp 40 m Platz für den hohen Mittelteil der Brücken. Die Schienen liegen über der Fachwerkkonstruktion.
function gleis({ F }, y) {
  F.box(0, y, -4.5, 39.9, 0.68, 5.2, eisen, { bottom: true });
  for (const s of seiten) {
    F.box(0, y + 0.61, -4.5 + s * 2.53, 39.86, 0.2, 0.25, P.steel, { bottom: true });
    F.box(0, y + 0.68, -4.5 + s * 0.95, 39.8, 0.12, 0.13, P.darkMetal);
  }
}

// Rendsburg. Zwei Fachwerkportale über dem Nord-Ostsee-Kanal, die Schwebefähre hängt an ihrem Laufwagen.
export const hochbruecke = teil(40, 9, 23, b => {
  const { F, G, lod } = b;
  fluss(b, 23, 9);
  ufer(b, 40, 9, 17, 15.6, 5.2);
  gleis(b, 17);
  for (const s of seiten) {
    F.box(s * 14, 0, -4.5, 4.86, 1.36, 6, beton);
    F.box(s * 14, 1.35, -4.5, 4.96, 0.32, 6.16, P.granite, { bottom: true });
    for (const z of [-6.91, -2.09]) {
      const fuss = (i, t) => [s * 14 + t * (2.18 - i * 0.27), 1.62 + i * 3.86, z];
      for (const t of seiten) {
        F.rod(fuss(0, t), fuss(4, t), 0.31, eisen);
        for (let i = 0; i < 4; i++) {
          if (!lod || t === 1) F.rod(fuss(i, t), fuss(i + 1, -t), 0.13, P.darkMetal);
          if (t === 1 && i) F.rod(fuss(i, -1), fuss(i, 1), 0.15, eisen);
        }
      }
    }
  }
  for (const z of [-6.92, -2.08]) {
    const oben = i => [2 * i, 22.75 - 0.59 * Math.abs(Math.abs(i) - 7), z];
    for (let i = -10; i <= 10; i++) {
      const unten = [i * 2, 17.52, z];
      F.rod(unten, oben(i), 0.14, eisen, { caps: Math.abs(i) === 10 }); // die letzten stehen neben dem Träger
      if (i > -10) {
        F.rod(oben(i - 1), oben(i), 0.25, P.darkMetal, { caps: true });
        F.rod(oben(i <= 0 ? i : i - 1), [i <= 0 ? i * 2 - 2 : i * 2, 17.5, z], 0.1, eisen);
      }
    }
  }
  F.box(0, 16.65, -4.5, 8.6, 0.36, 4.4, P.darkMetal, { bottom: true });
  for (const s of seiten) for (const z of [-6.48, -2.52]) {
    F.rod([s * 4, 16.7, z], [s * 4, 1.28, z], 0.09, eisen);
    if (!lod) F.rod([s * 1.5, 16.72, z], [s * 4, 1.28, z], 0.055, eisen);
  }
  F.box(0, 1.12, -4.5, 11, 0.57, 5.6, P.red, { bottom: true });
  F.box(0, 1.69, -4.5, 11.1, 0.18, 5.7, P.chalk, { bottom: true });
  F.box(2.42, 1.87, -4.5, 2.6, 1.3, 3.8, P.red);
  G.box(2.42, 3.17, -4.5, 2.64, 1.03, 3.86, P.glassDark, { licht: true });
  for (const x of [1.18, 2.42, 3.66]) F.box(x, 3.16, -4.5, 0.1, 1.05, 3.95, P.chalk);
  F.box(2.42, 4.2, -4.5, 3, 0.23, 4.15, P.chalk, { bottom: true });
});

// Der Zug ist eine vereinfachte Garnitur ohne Beschriftung. Die Räder stehen auf den Schienen,
// die Türen reichen vom Boden bis über die Fensterbrüstung.
function zug({ F, G, lod }, y) {
  F.box(0, y + 0.48, -4.5, 1.65, 1.58, 2.15, P.darkMetal, { bottom: true });
  for (const s of seiten) {
    const x = s * 6;
    F.box(x, y + 0.41, -4.5, 10.74, 0.33, 2.65, eisen, { bottom: true });
    for (const t of seiten) for (const k of seiten) {
      const a = x + t * 3.64 + k * 0.49;
      F.rod([a, y + 0.37, -5.66], [a, y + 0.37, -3.34], 0.37, P.darkMetal, { caps: true, seg: lod ? 6 : 10 });
      if (!lod) for (const z of [-5.66, -3.34]) F.rod([a, y + 0.37, z - 0.04], [a, y + 0.37, z + 0.04], 0.17, P.steel, { caps: true });
    }
    const form = [[0.35, 0.71], [11.77, 0.71], [11.77, 1.58], [11.1, 2.95], [0.35, 2.95]];
    F.extrude(form.map(([u, h]) => [s * u, y + h]), -6, -3, P.red);
    F.box(s * 5.72, y + 2.92, -4.5, 10.7, 0.2, 2.92, P.steel);
    G.box(s * 10.56, y + 1.65, -4.5, 0.98, 0.99, 3.08, P.petrol);
    fensterUndTueren(s);
  }

  function fensterUndTueren(s) {
    // Geneigte Frontscheibe
    const p = [[11.75, 1.72], [11.27, 2.7], [11.17, 2.7], [11.65, 1.72]];
    G.extrude(p.map(([u, h]) => [s * u, y + h]), -5.79, -3.21, P.petrol);
    for (const u of [1.73, 9.16]) {
      F.box(s * u, y + 0.74, -4.5, 1.27, 1.96, 3.07, P.chalk, { bottom: true });
      G.box(s * u, y + 1.69, -4.5, 0.87, 0.83, 3.12, P.petrol);
      if (!lod) F.box(s * u, y + 0.76, -4.5, 0.066, 1.91, 3.16, eisen);
    }
    for (let i = 0; i < 4; i++) G.box(s * (3.25 + 1.47 * i), y + 1.65, -4.5, 1.26, 0.99, 3.06, P.petrol, { licht: true });
  }
}

// Solingen. Der stählerne Bogen wächst aus beiden Talflanken. Oben trägt er die Gleise,
// zwischen den beiden Bogenrippen verbinden Querstreben die Knoten.
export const muengsten = teil(40, 9, 23, b => {
  const { F, lod } = b;
  fluss(b, 5.8, 9);
  ufer(b, 40, 9, 17, 3.14, 5.2);
  gleis(b, 17);
  zug(b, 17.8);
  const a = i => 15.92 - 0.38 * i * i;
  for (const z of [-6.6, -2.4]) {
    const rippe = (i, oben) => [2 * i, a(i) + (oben ? 0.99 + i * i * 0.035 : 0), z];
    for (let i = -5; i <= 5; i++) {
      const lo = rippe(i, false);
      const hi = rippe(i, true);
      F.rod(lo, [lo[0], 17.17, z], 0.15, eisen);
      if (i > -5) {
        for (const oben of [false, true]) F.rod(rippe(i - 1, oben), rippe(i, oben), 0.22, P.darkMetal, { caps: true });
        F.rod(rippe(i - 1, true), lo, 0.12, eisen);
        if (!lod) F.rod(rippe(i - 1, false), hi, 0.09, eisen);
      }
    }
    for (const s of seiten) {
      for (const t of seiten) {
        const x = s * 14 + 1.3 * t;
        F.box(x, 0, z, 1.16, 7.07, 1.34, P.granite);
        F.box(x, 7.07, z, 1.36, 0.31, 1.46, beton, { bottom: true });
        F.rod([x, 7.3, z], [s * 14 + 0.75 * t, 17.2, z], 0.23, eisen);
      }
      for (let i = 0; i < 3; i++) for (const t of seiten) {
        F.rod([s * 14 + t * (1.3 - 0.18 * i), 7.3 + i * 3.28, z],
          [s * 14 - t * (1.12 - 0.18 * i), 10.58 + i * 3.28, z], 0.11, P.darkMetal);
      }
    }
  }
  for (let i = -5; i <= 5; i++) F.rod([2 * i, a(i), -6.6], [2 * i, a(i), -2.4], 0.16, eisen);
  for (const s of seiten) F.box(s * 10.45, 0, -4.5, 2.3, 7.4, 5.32, beton);
});

// Reutte und Sosberg. Der Steg selbst hängt zwischen zwei Hängen durch. Die Handläufe
// folgen ihm, ihre Anker bleiben dicht über dem Boden. Keine Pylone wie bei einer Straßenbrücke.
export function haengesteg(w, h, holz) {
  return teil(w, 8, h, b => {
    const { F, lod } = b;
    const r = w / 2;
    const y = h - 1.6;
    if (holz) fluss(b, 2.8, 8);
    else b.organisch(() => F.box(0, 0, -4, w - 0.6, 0.15, 7.8, P.grass[1]), true);
    ufer(b, w, 8, y, holz ? 1.64 : 1.55, 1.86);
    const n = lod ? 16 : 32;
    const boden = [];
    for (let i = 0; i <= n; i++) {
      const t = 2 * i / n - 1;
      const x = t * (r - 0.2);
      const hoehe = y + 0.23 - 1.9 * (1 - t * t);
      boden.push([x, hoehe]);
      for (const z of [-4.84, -3.16]) {
        F.rod([x, hoehe - 0.11, z], [x, hoehe + 1.24, z], i % (n / 4) ? 0.037 : 0.076, eisen);
        if (!i) continue;
        const [u, v] = boden[i - 1];
        for (const dh of lod ? [1.22] : [0.58, 1.22]) F.rod([u, v + dh, z], [x, hoehe + dh, z], dh > 1 ? 0.077 : 0.034, P.darkMetal);
      }
    }
    F.extrude([...boden, ...boden.map(([x, v]) => [x, v - 0.24]).reverse()], -4.92, -3.08, holz ? P.timber : eisen);
  });
}

// Kaiser-Wilhelm-Brücke. Zwei spiegelbildliche Drehflügel mit blauen Fachwerkträgern
// an den zwei hohen Portalen. In der Mitte treffen sich die beiden Fahrbahnen.
export const kaiserWilhelm = teil(28, 8, 15, b => {
  const { F, lod } = b;
  fluss(b, 23, 8);
  for (const s of seiten) {
    F.box(s * 12.88, 0, -4, 2.17, 3.34, 7.87, P.granite);
    F.box(s * 12.82, 3.34, -4, 2.29, 0.26, 7.94, beton, { bottom: true });
    F.cyl(s * 7.7, 0, -4, 2.86, 2.62, 3.42, beton, { seg: 12 });
    F.cyl(s * 7.7, 3.37, -4, 2.57, 2.57, 0.28, eisen, { seg: 12 });
    F.box(s * 6.99, 3.6, -4, 13.95, 0.6, 5, eisen, { bottom: true });
    F.box(s * 7.7, 3.48, -4, 4.1, 0.2, 4.46, blau, { bottom: true });
    for (const z of [-6.25, -1.75]) {
      F.box(s * 7.7, 4.15, z, 0.84, 10.77, 0.53, blau);
      F.box(s * 7.7, 14.76, z, 1.07, 0.24, 0.72, P.petrol, { bottom: true });
      F.box(s * 6.98, 5.26, z, 13.87, 0.2, 0.26, blau, { bottom: true });
      for (const t of seiten) {
        const a = t < 0 ? 0.17 : 13.81;
        F.rod([s * a, 5.35, z], [s * 7.7, 13.91, z], 0.18, blau);
        for (let i = 0; i < 6; i++) {
          const x = k => s * (a + (7.7 - a) * k / 6);
          F.rod([x(i), 4.13, z], [x(i), 5.35 + i * 8.56 / 6, z], 0.078, blau);
          if (!lod) F.rod([x(i), 4.17, z], [x(i + 1), 5.34, z], 0.069, P.petrol);
        }
      }
    }
    for (const y of [11.77, 14.19]) F.box(s * 7.7, y, -4, 0.66, 0.31, 4.52, blau, { bottom: true });
    for (const t of seiten) F.rod([s * 7.7, 11.9, -4 + 2.24 * t], [s * 7.7, 14.33, -4 - 2.24 * t], 0.12, P.petrol);
  }
});

// In Halsskov stehen zwei H-förmige Betonpylone, in Portland tragen Spitzbogenportale
// und eine seitliche Bogenrampe die grüne St. Johns Bridge. Die Seile laufen bis in die Widerlager.
function haengebruecke(portland) {
  const d = portland ? 11 : 8;
  const h = portland ? 28.9 : 22;
  const y = portland ? 9.2 : 5.3;
  const turm = portland ? P.wall[4] : beton;
  const quer = portland ? 9 : 12;
  const z = -d / 2;
  const seil = portland ? P.patina : P.steel;
  const oberkante = h - (portland ? 1.94 : 0.3);
  return teil(38, d, h, b => {
    const { F, lod } = b;
    fluss(b, portland ? 15.8 : 20.6, d);
    ufer(b, 38, d, y, portland ? 15.61 : 13.42, 4.9);
    F.box(0, y, z, 37.84, 0.67, 4.9, eisen, { bottom: true });
    for (const s of seiten) {
      const x = s * quer;
      F.box(x, 0, z, 2.1, 1.35, 6.62, beton);
      F.box(x, 1.34, z, 2.17, 0.28, 6.7, P.granite, { bottom: true });
      // Die Öffnungen zeigen entlang der Fahrbahn.
      if (portland) {
        b.at(x, 0, z, Math.PI / 2, () => {
          const loch = (a, v) => arch(0, 4.5, a, v - a, lod ? 6 : 12, true);
          F.extrude([[-3, 1.6], [3, 1.6], [3, 27.1], [-3, 27.1]], -0.57, 0.57, turm, {
            holes: [loch(1.61, 8.44), loch(y - 0.3, 20.76), loch(21.54, 26.48)],
          });
        });
        // Querträger übertragen die Last der Fahrbahn und beider Fachwerkgurte auf den Bogen.
        for (const a of [10.5, 16.8]) F.box(s * a, y - 1.05, z, 0.81, 1.08, 4.93, eisen, { bottom: true });
        for (const t of seiten) F.frust(x, 27.04, z + t * 2.64, 1.22, 0.83, 0.29, 0.22, 1.86, turm);
        F.extrude([[s * 9.58, 0], [s * 17.68, 0], [s * 17.68, y - 1.02], [s * 9.58, y - 1.02]],
          z - 1.93, z + 1.93, beton, { holes: [arch(s * 13.63, 6.18, 0.02, 7.15, 10, true)] });
      } else {
        for (const t of seiten) F.frust(x, 1.54, z + t * 2.51, 1.59, 1.08, 1.12, 0.79, h - 1.54, beton);
        for (const v of [y - 0.77, 12.52, 20.5]) F.box(x, v, z, 1.06, 0.88, 5, beton, { bottom: true });
      }
    }
    for (const t of seiten) {
      const a = z + t * 2.5;
      F.box(0, y + 0.61, a, 37.78, 0.29, 0.24, seil, { bottom: true });
      // Beide Seilkurven treffen genau auf die Pylone, auch in der Fernstufe.
      const feld = (n, von, bis, hoch) => {
        let vor;
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const x = von + (bis - von) * u;
          const p = [x, hoch(u), a];
          if (vor) F.rod(vor, p, 0.147, seil, { caps: true });
          if (i > 0 && i < n) F.rod([x, y + 0.74, a], p, 0.06, seil);
          vor = p;
        }
      };
      const tief = y + (portland ? 4.1 : 3.24);
      feld(lod ? 10 : 20, -quer, quer, u => tief + (oberkante - tief) * (2 * u - 1) ** 2);
      for (const s of seiten) feld(lod ? 4 : 8, s * 18.63, s * quer, u => y + 0.72 + (oberkante - y - 0.72) * u * (0.63 + 0.37 * u));
      if (portland) {
        F.box(0, y - 1.2, a, 37.78, 0.24, 0.28, turm, { bottom: true });
        for (let i = -18; i < 18; i++) F.rod([i, y - 1.07, a], [i + 1, y + 0.36, a], 0.11, P.patina);
      }
    }
  });
}

export const belt = haengebruecke(false);
export const stJohns = haengebruecke(true);

// Bay Lake. Die beiden Betonträger liegen auf gemeinsamen Querarmen. Die Wagen
// greifen mit ihren Schürzen seitlich um den vorderen Träger.
export const einschienenbahn = teil(32, 9, 16, b => {
  const { F, G } = b;
  const palme = baum('palme', 16);
  for (const s of seiten) {
    b.at(s * 12.21, 0, -0.5, 0, () => palme.bau(b));
    for (const x of [s * 4.93, s * 14.79]) {
      F.frust(x, 0, -4.5, 1.21, 1.34, 0.91, 1.08, 7.61, beton);
      F.frust(x, 7.6, -4.5, 0.94, 1.2, 1.28, 5.86, 0.92, beton, { bottom: true });
    }
  }
  for (const z of [-6.83, -2.17]) {
    const unterkante = [[-15.35, 8.51]];
    for (const x of [-9.86, 0, 9.86]) {
      unterkante.push([x - 4.43, 8.51], [x - 2.8, 8.75], [x, 8.88], [x + 2.8, 8.75], [x + 4.43, 8.51]);
    }
    F.extrude([...unterkante, [15.35, 8.51], [15.35, 9.49], [-15.35, 9.49]], z - 0.36, z + 0.36, P.concrete);
  }
  const nase = [[0.08, 9.46], [10.26, 9.46], [10.86, 9.88], [10.86, 10.37], [8.44, 11.96], [7.6, 12.13], [0.08, 12.13]];
  for (const s of seiten) {
    const gespiegelt = form => form.map(([u, h]) => [s * u, h]);
    F.extrude(gespiegelt(nase), -3.64, -0.7, P.chalk);
    G.extrude(gespiegelt([[8.08, 10.71], [10.42, 10.71], [8.7, 11.88], [8.08, 11.88]]), -3.66, -0.68, P.petrol);
    F.box(s * 5.14, 10.05, -2.17, 10.11, 0.32, 3.01, blau);
    for (const z of [-3.37, -0.97]) F.box(s * 4.72, 9, z, 9.08, 0.48, 0.5, P.concrete, { bottom: true });
    G.box(s * 4.01, 10.71, -2.17, 7.65, 1.17, 2.98, P.petrol, { licht: true });
    for (let i = 1; i < 5; i++) F.box(s * 1.58 * i, 10.62, -2.17, i === 3 ? 0.27 : 0.09, 1.33, 3.04, P.chalk);
  }
  F.box(0, 9.61, -2.17, 0.2, 2.29, 2.61, eisen, { bottom: true });
});

// Pont du Diable über dem Tech. Der Schlusspunkt der Fahrbahn liegt über der Mitte
// des großen Bogens. Die Durchbrüche in den Zwickeln sind auf beiden Seiten verschieden.
export const pontDuDiable = teil(17, 6, 11, b => {
  const { F, lod } = b;
  fluss(b, 10.56, 6);
  const grau = mix(STEIN.grauwacke, P.stone, 0.35);
  const neben = (x, w, h) => arch(x, w, 4.46, h, lod ? 4 : 8);
  const kleinesTor = [neben(-7.91, 0.4, 1.54), neben(-7.03, 0.87, 2.21), neben(-5.96, 0.8, 2.67),
    neben(6.39, 1.14, 2.47), neben(7.7, 0.51, 1.79)];
  const rand = [[-8.42, 6.72], [0, 9.26], [8.42, 6.72]];
  const profil = (h) => rand.map(([x, v]) => [x, v + h]);
  const bogen = arch(0, 10.72, 0, 7.65, lod ? 12 : 24);
  F.extrude([[-8.42, 0], ...rand, [8.42, 0], bogen[1], ...bogen.slice(2), bogen[0]], -5.36, -0.64, grau, { holes: kleinesTor });
  for (const z of [-5.21, -0.79]) {
    F.extrude([...profil(0), ...profil(0.52).reverse()], z - 0.23, z + 0.23, beton);
    F.extrude([...profil(0.52), ...profil(0.68).reverse()], z - 0.27, z + 0.27, P.granite);
  }
  F.box(0, 9.88, -0.79, 0.64, 0.85, 0.59, grau);
  F.box(0, 10.72, -0.79, 0.78, 0.21, 0.63, beton);
  for (const s of seiten) {
    F.box(s * 7.06, 0, -3, 2.66, 2.14, 5.77, fels.kalkdunkel);
    busch(b, s * 7.49, 2.27, -0.91, 0.93);
    busch(b, s * 6.25, 2.04, -0.65, 0.66);
  }
});

// Bamberg. Der Torturm steht auf der Insel zwischen beiden Teilen der Regnitzbrücke.
// Die Bögen tragen wie bisher den Altbau und den Fachwerkanbau. Nur hier fließt Wasser
// darunter, also bleiben die Arkaden der anderen Plätze unberührt.
export function regnitz(teilbruecke) {
  const { w, d } = teilbruecke;
  return teil(w, d, teilbruecke.h, b => {
    teilbruecke.bau(b);
    fluss(b, w - 1.64, d);
    for (const s of seiten) {
      b.F.box(s * (w / 2 - 0.41), 0, -d / 2, 0.76, 1.12, d + 0.24, P.granite);
      b.F.box(s * (w / 2 - 0.41), 1.12, -d / 2, 0.8, 0.17, d + 0.32, beton, { bottom: true });
    }
  });
}

// Netzschkau. Die Göltzsch quert eines der unteren Felder. Ein breites, bewachsenes
// Tal zieht sich unter den übrigen Bögen hindurch bis zu den beiden Widerlagern.
export function goeltzschtal(viadukt) {
  const { w, d, h } = viadukt;
  return teil(w, d, h, b => {
    viadukt.bau(b);
    b.at(4.5, 0, 0, 0, () => fluss(b, 5.86, d));
    for (const [links, rechts] of [[-17.91, 1.34], [7.66, 17.91]]) {
      b.organisch(() => b.F.box((links + rechts) / 2, 0, -d / 2, rechts - links, 0.28, d - 0.04, P.grass[1]), true);
    }
    for (const s of seiten) {
      const punkte = [[12.2, 0.26], [13.35, 0.95], [16.4, 3.64], [17.96, 7.1]];
      felswand(b, {
        spalten: punkte.map(([x, y]) => [s * x, y]).sort((a, c) => a[0] - c[0]),
        reihen: [[0, -0.07], [0.83, -0.42], [1, -3.2], [0.7, -6.34], [0, -6.7]],
        zacken: 0.33, ruhig: x => Math.abs(x) > 17, farbe: (i, j) => j === 0 || j === 3 ? fels.gneishell : fels.moos,
      });
      busch(b, s * 12.31, 0.55, -0.96, 0.89);
      busch(b, s * 14.19, 1.36, -0.86, 0.83);
    }
  });
}
