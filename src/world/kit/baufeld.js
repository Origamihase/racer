// Was hinter den Baken steht. Wie bei den Baken ist die Fahrtrichtung −z. Die Welt
// spiegelt die ganze Straße für Linksverkehr. Alle Maße in Metern, u ab Verengung.
import * as THREE from 'three';
import { curveTable } from '../../curve.js';
import { mulberry32 } from '../../util.js';
import { Bau } from './citycore.js';
import { BAUFELD } from './palette.js';

const { gelb, hell, stahl, gummi, silber, erde, kies } = BAUFELD;

// Leere Kabine, Ketten und Gegengewicht. Der Oberwagen steht schräg zur Grube.
// Längsschnitte in Fahrtrichtung machen den geknickten Arm und den Löffel lesbar.
function bagger(bau) {
  const f = bau.F;
  const kasten = (x, y, z, b, h, l, col) => f.box(x, y - h / 2, z, b, h, l, col);
  const profil = (x, b, umriss, col) => bau.at(x, 0, 0, Math.PI / 2, () => f.extrude(umriss, -b / 2, b / 2, col));
  const stift = (x, y, z, b, r, col, seg = 8) =>
    f.rod([x - b / 2, y, z], [x + b / 2, y, z], r, col, { seg, caps: true });
  // Kontakt unter den Ketten. Die Unterseite ist auch im Rückspiegel dunkel.
  f.poly([[-1.42, 0.056, 1.78], [1.42, 0.056, 1.78], [1.42, 0.056, -1.78], [-1.42, 0.056, -1.78]], BAUFELD.boden);
  for (const seite of [-1, 1]) {
    const x = seite * 1.01;
    profil(x, 0.62, [[-1.98, 0.25], [-1.7, 0.065], [1.71, 0.065], [1.98, 0.25], [1.98, 0.58], [1.7, 0.77], [-1.7, 0.77], [-1.98, 0.58]], gummi);
    for (const z of [-1.56, -0.76, 0, 0.76, 1.56]) {
      const r = Math.abs(z) > 1 ? 0.294 : 0.21;
      stift(x + seite * 0.303, 0.12 + r, z, 0.065, r, stahl);
      stift(x + seite * 0.343, 0.12 + r, z, 0.034, r * 0.48, BAUFELD.nabe, 6);
    }
    for (let j = -5; j <= 5; j++) kasten(x, 0.773, j * 0.315, 0.637, 0.06, 0.23, stahl);
  }
  kasten(0, 0.52, 0, 1.52, 0.47, 2.71, stahl);
  kasten(0, 0.827, 0, 1.39, 0.18, 1.59, gummi);
  bau.at(0, 0, 0, 0.59, () => {
    kasten(0, 1.02, 0.23, 2.53, 0.29, 3.75, stahl);
    profil(0, 2.57, [[-2.12, 1.18], [-2.27, 1.42], [-2.22, 1.83], [-1.99, 2.01], [-0.55, 2.01], [-0.41, 1.12], [-1.96, 1.12]], gelb);
    kasten(-0.49, 1.52, -0.44, 1.42, 0.8, 1.83, gelb);
    // Wartungsklappe und Lüftung an der Seite zur Gasse.
    bau.at(-1.3, 0, 0, -Math.PI / 2, () => {
      f.rect(1.33, 1.267, 0, 1.1, 0.59, BAUFELD.lueftung);
      for (let j = 0; j < 5; j++) f.rect(1.33, 1.32 + j * 0.1, 0.015, 0.94, 0.052, stahl);
      f.rect(-0.49, 1.2, -0.084, 1.38, 0.64, BAUFELD.klappe);
      f.rect(-0.49, 1.22, -0.071, 1.34, 0.6, hell);
      f.rect(-0.25, 1.58, -0.054, 0.27, 0.061, stahl);
    });
    kasten(-1.269, 0.967, -0.34, 0.09, 0.1, 1.93, silber);
    for (const x of [-1, 1]) {
      kasten(x, 1.5, 2.27, 0.34, 0.125, 0.04, BAUFELD.ruecklicht);
      kasten(x, 1.78, 2.238, 0.36, 0.07, 0.04, hell);
    }
    for (let j = 0; j < 5; j++) kasten(0, 1.371 + 0.113 * j, 2.267 - 0.011 * j, 1.18, 0.052, 0.036, stahl);
    kasten(-0.91, 2.19, 1.13, 0.13, 0.41, 0.14, gummi);
    // Rückfenster und Seitenfenster, unten das gelbe Türblech.
    kasten(0.744, 1.361, -0.514, 1.066, 0.45, 2.08, gelb);
    profil(0.744, 1.043, [[-0.46, 1.55], [1.54, 1.55], [1.27, 2.91], [-0.46, 2.91]], BAUFELD.glas);
    kasten(0.744, 2.955, -0.48, 1.151, 0.135, 1.96, gummi);
    kasten(0.744, 3.047, -0.48, 1.17, 0.085, 1.98, hell);
    for (const x of [0.24, 1.247]) {
      kasten(x, 2.24, 0.445, 0.11, 1.374, 0.107, gummi);
      kasten(x, 2.24, -0.39, 0.076, 1.37, 0.06, gummi);
      f.rod([x, 1.52, -1.55], [x, 2.92, -1.27], 0.072, gummi, { seg: 5 });
    }
    kasten(1.284, 1.72, 0.13, 0.04, 0.058, 0.246, gummi);
    // Hauptarm, Stiel und Löffel mit Schneide und Zähnen.
    profil(-0.14, 0.52, [[0.56, 1.58], [0.95, 1.29], [2.67, 2.47], [2.52, 3.035]], gelb);
    profil(-0.14, 0.5, [[2.52, 3.035], [2.67, 2.47], [4.23, 1.94], [4.47, 2.29]], hell);
    profil(-0.14, 0.351, [[4.05, 2.76], [4.4, 2.7], [5.26, 0.5], [4.98, 0.42]], gelb);
    profil(-0.14, 1.18, [[4.22, 0.095], [5.29, 0.095], [5.54, 0.29], [5.4, 0.74], [5.02, 0.78], [4.76, 0.36]], stahl);
    f.quad([-0.742, 0.056, -4.11], [0.46, 0.056, -4.11], [0.46, 0.056, -5.31], [-0.742, 0.056, -5.31], BAUFELD.loeffel);
    for (let j = -2; j <= 2; j++) kasten(-0.14 + 0.242 * j, 0.118, -4.18, 0.137, 0.105, 0.35, BAUFELD.zahn);
    for (const [u, y] of [[0.97, 1.62], [2.6, 2.71], [4.25, 2.19], [5.11, 0.6]]) stift(-0.14, y, -u, 0.596, 0.133, stahl);
    for (const [x, u, y, v, h] of [[0.143, 1.31, 1.23, 2.73, 2.57], [-0.42, 1.31, 1.23, 2.73, 2.57], [-0.14, 2.56, 3.08, 4.27, 2.635], [0.06, 4.48, 2.1, 5.34, 0.616]]) {
      const a = [x, y, -u], b = [x, h, -v], m = [x, y + 0.59 * (h - y), -u - 0.59 * (v - u)];
      f.rod(a, m, 0.085, stahl);
      f.rod(m, b, 0.05, silber);
    }
  });
}

const boden = 0.065;

// Die Fräskante läuft in kurzen Stücken mit der Fahrbahn. Dunkle Sohle und
// helle Bruchkante, darüber einzelne aufgestellte Stücke Asphalt.
function baustoff(f, k) {
  const r = mulberry32(38171 + k);
  const wahl = (farben) => farben[Math.floor(r() * farben.length)];
  // Eigener Wurf für die Bruchkanten. Lage und Form der Erdhaufen bleiben gleich.
  const bruch = mulberry32(9211 + k);
  const streifen = (x, von, bis, breite, schotter = false) => {
    const n = Math.ceil((bis - von) / 1.65);
    let vorher, mitte;
    for (let i = 0; i <= n; i++) {
      const z = -von - (bis - von) * i / n;
      const schraeg = (bruch() < 0.5 ? 1 : -1) * (0.12 + 0.22 * bruch());
      const rand = (seite) => {
        const d = seite * breite * (0.37 + 0.125 * r());
        const u = z + seite * schraeg;
        return [[x + d, boden, u + 0.37 * r() - 0.19], [x + 0.86 * d, 0.147 + r() * 0.084, u], [x + 0.68 * d, 0.08, u]];
      };
      const reihe = [...rand(-1), ...rand(1).reverse()];
      // Jede zweite Reihe hat einen Zwischenpunkt, leicht seitlich versetzt.
      // Beide Nachbarn benutzen ihn, damit zwischen den Steinen kein Spalt bleibt.
      const innen = schotter && i % 2 ? [x + (bruch() - 0.5) * 0.84, 0.08, z + (bruch() - 0.5) * 0.58] : null;
      if (vorher) {
        const farben = [wahl(kies), wahl(erde), schotter ? wahl(kies) : wahl(BAUFELD.sohle), wahl(erde), wahl(kies)];
        for (let j = 0; j < 5; j++) {
          if (schotter && j === 2) {
            const [a, b, c, d] = [vorher[2], vorher[3], reihe[3], reihe[2]];
            const e = innen ?? mitte;
            const kiesel = (p, q) => f.tri(p, q, e, kies[0], { k: 0.83 + 0.28 * bruch() });
            kiesel(d, a);
            kiesel(b, c);
            if (innen) kiesel(a, b);
            else kiesel(c, d);
          } else {
            f.quad(vorher[j], vorher[j + 1], reihe[j + 1], reihe[j], farben[j]);
          }
        }
      }
      if (i === 0 || i === n) {
        // Auch an beiden Stirnseiten ein ausgebrochener Rand.
        const s = i ? -1 : 1;
        const spitze = [x - 0.09 * breite, boden, z + s * 0.72];
        const e = i ? [...reihe].reverse() : reihe;
        for (let j = 0; j < 5; j++) f.tri(e[j + 1], e[j], spitze, BAUFELD.kante[j % 2]);
      }
      vorher = reihe;
      mitte = innen;
    }
  };
  // Zwei gegeneinander versetzte Ringe und eine unregelmäßige Krone.
  const haufen = (x, u, breit, lang, h, farben = erde) => {
    const n = 9;
    const ring = Array.from({ length: n }, (_, i) => {
      const a = i * 2 * Math.PI / n;
      const dx = Math.cos(a) * breit * (0.76 + 0.24 * r()), dz = Math.sin(a) * lang * (0.79 + 0.21 * r());
      return [[x + dx, boden, -u + dz], [x + dx * 0.59, h * (0.48 + 0.36 * r()), -u + dz * 0.53]];
    });
    const spitze = [x + breit * 0.21, h, -u - lang * 0.13];
    for (let i = 0; i < n; i++) {
      const [a, b] = ring[i], [c, d] = ring[(i + 1) % n];
      f.tri(a, b, d, wahl(farben));
      f.tri(a, d, c, wahl(farben));
      f.tri(b, spitze, d, wahl(farben));
    }
  };
  const schollen = (x, u, n) => {
    for (let j = 0; j < n; j++) {
      const h = 0.105 + 0.24 * r();
      const breite = 0.45 + 0.74 * r(), laenge = 0.68 + 0.57 * r();
      const mitte = x + (r() - 0.5) * 0.34;
      const anstieg = x < -2 ? -1 : 1;
      const p = [[-0.44, -0.26], [0.12, -0.46], [0.5, 0.15], [0.33, 0.44], [-0.38, 0.37]];
      const decke = p.map(([a, b]) => [mitte + breite * a, 0.147 + h * (0.5 + anstieg * a), -u - 1.127 * j + laenge * b + 0.46 * a]);
      f.poly([...decke].reverse(), BAUFELD.asphalt[j % 2]);
      for (let i = 0; i < p.length; i++) {
        const a = decke[i], b = decke[(i + 1) % p.length];
        f.quad(a, b, [b[0], boden, b[2]], [a[0], boden, a[2]], wahl(kies));
      }
    }
  };
  const brocken = (x, u, b, l, n, schotter = false) => {
    for (let j = 0; j < n; j++) {
      const a = x + (r() - 0.5) * b, z = -u + (r() - 0.5) * l, d = 0.048 + r() * 0.124;
      const spitze = [a, boden + 0.8 * d, z];
      const rand = [[a - d, boden, z], [a, boden, z + d], [a + d, boden, z - d * 0.71]];
      const col = wahl(schotter || j % 3 === 0 ? kies : erde);
      for (let i = 0; i < 3; i++) f.tri(rand[i], rand[(i + 1) % 3], spitze, col);
    }
  };

  if (k === 1) {
    streifen(-2.71, 62.7, 85, 3.5);
    schollen(-1.43, 64.3, 5);
    schollen(-4.01, 72.3, 4);
    for (const [x, u, h] of [[-2.18, 39, 0.57], [-3.84, 40, 0.45], [-5.62, 42, 0.61], [-5.67, 72, 0.46], [-5.24, 76, 0.59], [-3.45, 86, 0.52]]) {
      haufen(x, u, 1.12, 2.45, h);
    }
    brocken(-3.84, 42, 5.84, 13, 37);
    brocken(-5.65, 72, 2.48, 24, 42);
    brocken(-2.66, 73.8, 1.24, 21, 29);
    schollen(-3.71, 62.86, 2);
  } else if (k === 3 || k === 4) {
    const a = k === 3 ? 51 : 5;
    streifen(5.31, a, a + 37, 2.06);
    schollen(6.11, a + 9, 3);
    for (let j = 0; j < 4; j++) haufen(6.67, a + 15 + j * 4.1, 0.67, 2.33, 0.34 + 0.1 * r());
    brocken(6.78, a + 18, 0.88, 37, 41);
  } else {
    streifen(-4.07, 6, 42, 4.02, true);
    for (let j = 0; j < 4; j++) haufen(-2.01, 13 + 4.55 * j, 1.28, 2.56, 0.48 + 0.12 * r(), j === 0 ? kies : erde);
    brocken(-4, 40, 5.87, 14, 14);
    brocken(-4.07, 24, 1.66, 34, 24, true);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
      f.box(-2.46, 0.071 + i * 0.266, -51 - j * 0.47, 1.46, 0.264, 0.43, BAUFELD.bordsteine[0]);
      f.box(-4.82, 0.071 + i * 0.266, -55 - j * 0.47, 1.46, 0.264, 0.43, BAUFELD.bordsteine[1]);
    }
  }
}

// Ein Netz pro belegtem Stück. Die Erde erhält die Schneemenge am Feld aus
// derselben Kurventabelle wie die Straße. Nur bei Wetterwechsel neu einfärben.
export function bauFeld(k, material) {
  const bau = new Bau({ fade: 0.7, low: 0.81 });
  baustoff(bau.F, k);
  const ende = bau.F.ecken;
  if (k === 1) bau.xf([-4.32, 0, -57], [0, 0, 0], [-1, 1, 1], () => bagger(bau));
  const geo = bau.done({}).fixed;
  geo.deleteAttribute('cwForm');
  const mesh = new THREE.Mesh(geo, material);
  const { color, normal } = geo.attributes;
  const trocken = color.array.slice();
  let weiss = 0, regen = 0;
  mesh.userData.wetter = (s, nass) => {
    const { d0, ds, n, data } = curveTable;
    const j = Math.min(n - 1, Math.max(1, Math.round((s + 50 - d0) / ds)));
    const schnee = Math.round(data[(j + n) * 4 + 3] * 64) / 64;
    if (weiss === schnee && regen === nass) return;
    weiss = schnee;
    regen = nass;
    for (let i = 0; i < color.count; i++) {
      const d = i < ende ? weiss * Math.max(0, Math.min(1, normal.getY(i) * 1.6 - 0.52)) : 0;
      const f = (1 - 0.25 * regen) * (1 - d);
      color.setXYZ(i, trocken[3 * i] * f + 0.96 * d, trocken[3 * i + 1] * f + 1.12 * d, trocken[3 * i + 2] * f + 1.38 * d);
    }
    color.needsUpdate = true;
  };
  return mesh;
}
