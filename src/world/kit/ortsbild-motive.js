// Freistehende Motive für die Brunnenplätze. Maße und Bezugspunkt wie in ortsbild-bau.js.
import { PAL as P } from './palette.js';
import { archWin, clock } from './haus-bau.js';
import { chamfer, prism } from './wahrzeichen-formen.js';
import { teil, boegen, klinker } from './ortsbild-bau.js';
import { cargoPlane, wheelRotor, wheelStand } from './wahrzeichen-kueste-alpen-sammel.js';

const TAU = Math.PI * 2;

export function schlot(h, farbe = P.brick) {
  return teil(5, 9, h, ({ F }) => {
    F.box(0, 0, -5, 4.7, h * 0.24, 4.7, farbe);
    F.cyl(0, h * 0.23, -5, 2, 1.15, h * 0.77, farbe, { seg: 12 });
    for (const t of [0.28, 0.66, 0.94]) F.cyl(0, t * h, -5, 2.45 - t, 2.45 - t, 0.64, P.chalk, { bottom: true });
  });
}

export function speicher(art, w, h, farbe) {
  const r = w / 2;
  const wasser = art === 'wasser';
  const tank = art === 'tank';
  return teil(w, w + 1, h, b => {
    const { F, G } = b;
    const z = -r - 0.46;
    const y = h * 0.58;
    const opt = { bottom: true, seg: b.lod ? 10 : 20 };
    if (wasser) {
      F.lathe(0, 0, z, [[r * 0.64, 0], [r * 0.53, y], [r, y + 2], [r, h - 2]], farbe, opt);
      b.dach(() => F.cyl(0, h - 2, z, r + 0.4, r * 0.12, 2, P.darkMetal, opt));
    } else if (tank) {
      F.cyl(0, 0, z, r, r, h - 1.5, farbe, opt);
      b.dach(() => F.cyl(0, h - 1.5, z, r + 0.16, 0.4, 1.5, P.steel, opt));
    } else {
      F.cyl(0, 0, z, r, r, h, P.glassDark, opt);
      for (let j = 0; j < 12; j++) F.cyl(0, j * h / 12, z, r + 0.1, r + 0.1, 0.23, farbe, opt);
    }
    for (let i = 0; i < 10; i++) b.at(0, 0, z, i * TAU / 10, () => {
      if (wasser) G.box(0, y + 2.35, r * 0.97, r * 0.27, h - y - 5, 0.42, P.petrol);
      else if (!b.lod) F.box(0, 0, r, 0.21, h - (tank ? 1.5 : 0.05), 0.25, P.steel);
    });
  });
}

export function rad(art, r, farbe) {
  const fest = art === 'riesenrad';
  const zeche = art === 'foerderturm';
  const y = fest ? r + 3 : zeche ? r * 4 : r + 0.8;
  return teil((zeche ? 3.8 : 2) * r + 3, 10, y + r + (fest ? 1.6 : 0.7), b => {
    const { F } = b;
    if (fest) {
      wheelStand(b, 0, -5, y, 1.3, P.steel);
      b.at(0, y, -5, 0, () => wheelRotor(b, r, 12, { col: farbe }));
      return;
    }
    if (zeche) {
      for (const s of [-1, 1]) for (const z of [-8, -3]) {
        F.rod([s * r * 1.84, 0, z], [s * r * 0.62, y + r * 0.54, z], 0.42, farbe, { caps: true });
        F.box(s * r * 0.62, 0, z, 0.66, y, 0.66, farbe);
      }
      for (let i = 1; i < 5; i++) F.box(0, y * i / 5, -5.5, r * 1.5, 0.46, 6, farbe);
    }
    const z = zeche ? -2.35 : -4;
    F.rod([0, y, -8.7], [0, y, z + 1.86], 0.65, P.darkMetal, { caps: true });
    for (const dz of [-1.4, 1.4]) b.xf([0, y, z + dz], [Math.PI / 2, 0, 0], 1, () => {
      F.torus(0, 0, 0, r, 0.38, farbe, { seg: b.lod ? 14 : 24, tube: 5 });
      for (let i = 0; i < 10; i++) {
        const x = r * Math.cos(i * TAU / 10);
        const t = r * Math.sin(i * TAU / 10);
        F.rod([0, 0, 0], [x, 0, t], 0.16, farbe);
        if (!zeche && dz > 0) F.rod([x, -2.85, t], [x, 0, t], 0.36, P.wood, { caps: true });
      }
    });
    if (!zeche) for (const zz of [-6.5, -1.6]) F.box(0, 0, zz, 0.68, y, 0.6, P.timber);
  });
}

export function steg(art, w, h, farbe) {
  const zug = art === 'bahn';
  return teil(w, 8, h, ({ F, G, lod }) => {
    const r = w / 2;
    const y = zug ? h - 4.7 : h * 0.28;
    F.box(0, y - 0.87, -4, w, 0.87, 5, farbe);
    for (const s of [-1, 1]) {
      F.box(s * w * 0.33, 0, -4, 1.3, y - 0.4, 4, P.concrete);
      if (!zug) F.box(s * w * 0.33, y, -4, 1.12, h - y, 5, farbe);
    }
    if (zug) {
      G.box(0, y + 0.7, -4, w * 0.89, 3.3, 3.4, farbe);
      G.box(0, y + 1.92, -4, w * 0.9, 1.5, 3.55, P.petrol, { licht: true });
      F.box(0, y + 3.9, -4, w * 0.87, 0.51, 3.5, P.chalk);
      F.box(0, y, -4, w * 0.78, 0.72, 2.9, P.darkMetal);
      for (let i = -5; i <= 5; i++) F.box(w * i * 0.08, y + 1.9, -4, 0.33, 1.56, 3.72, farbe);
    } else for (const z of [-6.2, -1.8]) {
      let vor;
      for (let i = -9; i <= 9; i++) {
        const x = i * r / 9;
        const t = Math.abs(i) / 6;
        const oben = y + (h - y) * (t > 1 ? 3 - 2 * t : 0.21 + 0.79 * t * t);
        if (vor) F.rod(vor, [x, oben, z], 0.24, farbe, { caps: true });
        if (!lod || i % 2 === 0) F.rod([x, y, z], [x, oben, z], 0.095, P.steel);
        vor = [x, oben, z];
      }
    }
  });
}

export function felsen(art, w, h, farbe = P.granite) {
  const fall = art === 'fall';
  const hoch = art === 'nadeln';
  return teil(w, 12, h, b => {
    const { F, G } = b;
    const linie = hoch ? [0.66, 0.94, 0.57, 1, 0.76] : fall ? [0.71, 0.96, 0.88, 1, 0.61] : [0.42, 0.72, 1, 0.8, 0.52];
    linie.forEach((v, i) => {
      const r = w * 0.134;
      const x = (i - 2) * w * 0.18;
      const y = h * v;
      const z = -6.6 - i % 2;
      F.lathe(x, 0, z, [[r, 0], [r * 0.83, y * 0.52], [r * (hoch ? 0.62 : 0.82), y * 0.91], [r * 0.44, y]],
        farbe, { facet: true, seg: b.lod ? 5 : 7, a0: i, sz: 4.3 / r });
      if (fall && i > 0 && i < 4) {
        G.rod([x, y * 0.86, z + 2.1], [x, 0.4, -2.2], r * 0.34, P.water, { r1: r * 0.75, caps: true, sz: 0.62 });
        F.ball(x, 0.65, -2.32, r * 0.86, P.chalk, { sy: 0.34, sz: 0.7 });
      }
    });
  });
}

export function aussicht(art, h, farbe) {
  const nadel = art === 'nadel';
  const w = nadel ? 18 : 12;
  const r = w / 2;
  return teil(w, w + 1, h, ({ F, G, lod }) => {
    const z = -r - 0.3;
    const y = h * 0.73;
    const opt = { bottom: true, seg: lod ? 10 : 20 };
    F.cyl(0, 0, z, 2.4, 1.65, y, farbe, opt);
    if (nadel) for (let i = 0; i < 3; i++) {
      bogenbein(i * TAU / 3);
    }
    function bogenbein(a) {
      const punkt = (t, radius) => [Math.cos(a) * radius, t * y, z + Math.sin(a) * radius];
      F.rod(punkt(0, 7), punkt(0.52, 2.5), 0.76, P.chalk);
      F.rod(punkt(0.52, 2.5), punkt(1, 4.7), 0.78, P.chalk);
    }
    G.lathe(0, y - 1, z, [[r * 0.42, 0], [r, 2.1], [r * 0.83, 2.5]], [farbe, P.chalk], { ...opt, top: false });
    G.lathe(0, y - 1, z, [[r * 0.83, 2.5], [r * 0.9, 5]], P.petrol, { ...opt, top: false, bottom: false, licht: true });
    G.lathe(0, y - 1, z, [[r * 0.9, 5], [r, 5.3], [r * 0.4, 7.6]], [P.chalk, nadel ? P.orange : farbe], { ...opt, bottom: false });
    F.cyl(0, y + 6.4, z, 0.65, 0.13, h - y - 6.4, farbe, opt);
  });
}

export function segel(h, farbe) {
  return teil(12, 8, h, ({ F, G, lod }) => {
    G.box(0, 0, -4, 12, 0.41, 8, P.water);
    if (!lod) for (const x of [-4, 0.7, 3.8]) F.box(x, 0.41, -1.15 + 0.52 * Math.cos(x), 2.2, 0.09, 0.15, P.chalk);
    F.frust(0, 0, -4, 8, 2.7, 11.6, 4.3, 2.6, P.marine);
    F.box(0, 2.6, -4, 11.6, 0.46, 4.3, P.chalk);
    F.cyl(0, 3, -4, 0.21, 0.12, h - 3, P.timber);
    F.extrude([[-5.7, 4], [-0.05, 4], [-0.05, h - 0.6], [-3.6, h * 0.59]], -4.1, -3.72, farbe);
    F.extrude([[0.05, 4.3], [5.4, 4.3], [0.05, h * 0.76]], -4.1, -3.8, P.chalk);
  });
}

export function pyramide(w, h, farbe) {
  return teil(w, w, h, ({ F }) => {
    F.box(0, 0, -w / 2, w, 1.2, w, P.stone);
    F.frust(0, 1.2, -w / 2, w - 0.7, w - 0.7, 0.18, 0.18, h - 1.2, farbe);
  });
}

export function halle(w, h, farbe) {
  return teil(w, 16, h, ({ F, G, lod }) => {
    const n = lod ? 8 : 18;
    const kontur = Array.from({ length: n + 1 }, (_, i) => [w * 0.5 * Math.cos(i * Math.PI / n), h * Math.sin(i * Math.PI / n)]);
    F.extrude(kontur, -15.7, -0.5, farbe);
    G.extrude(kontur.map(([x, y]) => [x * 0.82, y * 0.84]), -0.6, -0.4, P.glassDark, { licht: true });
    for (let i = -4; i <= 4; i++) F.box(i * w * 0.08, 0, -0.36, 0.28, h * 0.84 * Math.sqrt(1 - (i / 5) ** 2), 0.26, P.steel);
    if (!lod) for (const z of [-0.6, -5.3, -10.2, -15.5]) for (let i = 1; i <= n; i++) {
      F.rod([...kontur[i - 1], z], [...kontur[i], z], 0.18, P.chalk, { caps: true });
    }
  });
}

export function gradierwerk(w, h) {
  return teil(w, 9, h, b => {
    const { F, lod } = b;
    F.box(0, 0, -4, w, h - 1.5, 5, P.walnut);
    b.dach(() => F.frust(0, h - 1.5, -4, w + 0.6, 8, w - 2, 1, 1.5, P.darkMetal));
    const n = Math.round(w / 3);
    for (let i = 0; i <= n; i++) {
      const x = w * (i / n - 0.5);
      F.rod([x, 0, -0.2], [x, h - 1.5, -1.4], 0.25, P.wood);
      if (!lod && i < n) F.rod([x, 0, -0.5], [x + w / n, h - 1.5, -1.5], 0.14, P.wood);
    }
    for (const t of [0.3, 0.66]) F.box(0, h * t, -0.88, w, 0.32, 1.1, P.wood);
  });
}

export function schanze(h, farbe) {
  return teil(12, 8, h, ({ F }) => {
    F.box(-4, 0, -4, 1.4, h - 1, 3.2, P.steel);
    F.box(-4, h - 2.4, -4, 3.9, 2.4, 4.5, farbe);
    F.extrude([[-5, h - 2], [-3, h - 2], [3, 5], [6, 5.5], [6, 4], [2, 3]], -6, -2, P.chalk);
    F.box(2.4, 0, -4, 1.15, 4, 3, P.steel);
  });
}

// Einzelstücke mit eigener Silhouette
export const zeppelin = teil(32, 13, 23, b => {
  const { F, G, lod } = b;
  F.box(0, 0, -6.5, 2.2, 16, 2.2, P.steel);
  F.box(0, 0, -6.5, 28, 8, 11, P.chalk);
  F.box(0, 8, -6.5, 29, 0.5, 12, P.steel);
  for (const y of [2, 5]) {
    G.box(0, y, -6.5, 27, 1.65, 11.24, P.petrol, { skip: 'f' });
    b.glasband(0, y, -0.88, 27, 1.65, P.petrol, 13);
    if (!lod) for (let x = -12; x <= 12; x += 2) F.box(x, y - 0.01, -6.5, 0.16, 1.67, 11.46, P.chalk);
  }
  F.ball(0, 17.4, -6.5, 5.4, P.chalk, { sx: 2.9, ws: lod ? 12 : 24, hs: 10 });
  F.extrude([[9, 17], [14, 23], [15, 23], [15, 12], [13, 12]], -6.9, -6.1, P.marine);
  G.box(-3, 11.15, -6.5, 8, 1.9, 4.6, P.glassDark, { licht: true });
  F.box(-3, 11, -6.5, 8.3, 0.42, 4.8, P.brick);
});

export const rakete = teil(15, 13, 37, ({ F }) => {
  F.lathe(0, 0, -6, [[3.5, 0], [3.1, 23], [2.4, 27], [2.4, 31], [0.2, 37]], [P.chalk, P.ink, P.chalk, P.red], { seg: 12 });
  for (const s of [-1, 1]) {
    F.cyl(s * 4.4, 0, -6, 1.52, 1.52, 18, P.steel);
    F.cyl(s * 4.4, 18, -6, 1.52, 0.12, 4, P.orange);
    F.extrude([[0, 2], [s * 7.5, 0.5], [s * 2.4, 9]], -6.4, -5.6, P.red);
  }
  F.cyl(0, 15, -6, 3.36, 3.31, 2, P.ink);
});

export const tetraeder = teil(25, 21, 24, ({ F, lod }) => {
  const punkte = [[-12, 0, -1], [12, 0, -1], [0, 0, -20], [0, 23.6, -8]];
  for (const [i, p] of punkte.entries()) for (const q of punkte.slice(i + 1)) F.rod(p, q, 0.52, P.darkMetal, { caps: true });
  const mitten = punkte.slice(0, 3).map(p => p.map((v, j) => (v + punkte[3][j]) / 2));
  for (const [i, p] of mitten.entries()) F.rod(p, mitten[(i + 1) % 3], 0.32, P.rust, { caps: true });
  for (let j = 0; j < 3; j++) {
    F.cyl(0, j * 5 + 2, -8, 3.4 - j * 0.5, 3.4 - j * 0.5, 0.6, P.steel, { bottom: true });
    if (!lod) F.rod([0, j * 5, -8], mitten[j], 0.11, P.steel);
  }
  F.cyl(0, 0, -8, 0.68, 0.32, 23, P.rust);
});

// Rückingen. Gebrochene Hausecke mit Fenster, roter Bogenfries und Tor zur Hofmauer.
export const wasserburg = teil(16, 13, 16, b => {
  const { F } = b;
  prism(F, chamfer(15, 11, 1.65, 0, -6.5), 0, 10.3, P.chalk);
  b.dach(() => F.frust(0, 10.3, -6.5, 16, 12, 6, 0.6, 5.6, P.roof[4]));
  b.at(0, 0, -1, 0, () => b.sides(15, 11, (w, seite) => {
    w -= 3.3;
    F.box(0, 10, 0.04, w, 0.32, 0.32, P.rust);
    const n = seite === 'f' ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 4.65;
      b.win(x, 6.8, 1.65, 2.1, { frame: P.rust, cross: 2 });
      b.G.rect(x, 3.2, 0.02, 0.63, 0.94, P.walnut);
    }
    const steine = Math.floor(w / 1.35);
    for (let i = 0; i < steine; i++) {
      const x = (i + 0.5) * w / steine - w / 2;
      F.box(x, 4.8, 0, 0.55, 0.47, 0.26, P.rust);
      if (!b.lod) F.ball(x, 5.22, 0, 0.51, P.concrete, { sy: 0.64, sz: 0.4 });
    }
  }, 'frl'));
  for (const s of [-1, 1]) b.at(s * 6.675, 0, -1.825, s * Math.PI / 4, () => {
    F.box(0, 10, 0.04, 2.37, 0.32, 0.32, P.rust);
    b.win(0, 6.8, 1.25, 2.1, { frame: P.rust });
    F.box(0, 4.8, 0, 0.55, 0.47, 0.26, P.rust);
  });
  F.box(3.2, 11.6, -6, 1.1, 4.4, 1.2, P.stone);
});

export const hexenturm = teil(11, 12, 35, b => {
  const { F } = b;
  F.lathe(0, 0, -6, [[4.8, 0], [4.6, 20], [5.1, 20.7], [5.1, 22.2], [3.05, 22.3], [3.05, 28.7], [3.56, 29], [0.14, 35]],
    [P.stone, P.granite, P.stone, P.darkMetal, P.stone, P.granite, P.darkMetal], { seg: b.lod ? 12 : 24 });
  for (let i = 0; i < 12; i++) b.at(0, 0, -6, i * TAU / 12, () => {
    F.box(0, 19.5, 4.64, 0.7, 1.36, 0.64, P.granite);
    if (i % 2 === 0) F.box(0, 25.2, 3.02, 0.59, 1.7, 0.18, P.walnut);
  });
});

export const burgOsaka = teil(30, 21, 33, b => {
  const { F, G } = b;
  F.frust(0, 0, -10.5, 30, 21, 23, 16, 8, P.granite);
  for (let j = 0; j < 5; j++) {
    const w = 22 - j * 3.4;
    const d = 15 - j * 2;
    const y = 8 + j * 4.5;
    // Wände beginnen im Dach darunter, die Goldkanten 10 cm tiefer (sonst flimmerten die beiden Unterseiten)
    F.box(0, y - 0.3, -10.5, w, 4, d, P.chalk);
    for (let i = -2; i <= 2; i++) G.box(i * w * 0.16, y + 0.7, -10.5, w * 0.105, 1.95, d + 0.14, P.petrol, { licht: b.brennt(i, j) });
    b.dach(() => F.frust(0, y + 3.15, -10.5, w + 4, d + 4, w - 4, d - 4, j === 4 ? 3.7 : 1.62, P.patina));
    for (const s of [-1, 1]) {
      F.box(s * (w / 2 + 1.7), y + 3, -10.5, 0.46, 0.8, d + 4, P.gold);
      F.box(s * (w / 2 - 0.31), y - 0.4, -10.5, 0.47, 3.8, d + 0.25, P.gold);
    }
  }
});

export const torso = teil(17, 18, 54, b => {
  for (let j = 0; j < 9; j++) b.at(0, j * 6, -9, j * Math.PI / 16, () => {
    b.F.box(0, 0, 0, 9.6, 6, 9.6, P.chalk);
    for (let i = 0; i < 3; i++) b.G.box(0, 0.34 + 1.68 * i, 0, 9.76, 0.95, 9.76, P.glassDark, { licht: b.brennt(i, j) });
    for (const s of [-1, 1]) b.F.box(4.76 * s, 0, 0, 0.47, 6, 9.96, P.chalk);
  });
});

export const kubus = teil(11, 13, 19, b => {
  b.F.cyl(0, 0, -6.5, 2.5, 2.4, 10, P.granite, { seg: 6, facet: true });
  b.xf([0, 12.5, -6.5], [0.61, 0, Math.PI / 4], 1, () => {
    b.F.box(0, -3.8, 0, 7.6, 7.6, 7.6, P.signYellow);
    b.F.box(0, 3.55, 0, 7.85, 0.41, 7.85, P.darkMetal);
    for (const s of [-1, 1]) b.G.box(2.4 * s, -3.9, 0, 1.5, 7.8, 7.8, P.petrol);
  });
});

export const kugelbake = teil(16, 15, 28, b => {
  const { F } = b;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    F.rod([x * 7.3, 0, -7.5 + z * 7], [x * 1.15, 23, -7.5 + z * 1.1], 0.39, P.walnut, { caps: true });
    F.rod([x * 7.3, 0, -7.5 + z * 7], [x * -4, 12, -7.5 + z * 4], 0.22, P.timber);
  }
  F.frust(0, 10.1, -7.5, 9.5, 9.5, 2.8, 2.8, 13, P.timber);
  F.cyl(0, 23, -7.5, 0.21, 0.16, 4, P.walnut);
  F.ball(0, 27, -7.5, 0.84, P.gold);
});
export const flugzeug = teil(26, 28, 12, b => b.xf([0, 0, -14], [0, 0, 0], 0.8, () => cargoPlane(b, 0, 0, 0)));

export const jet = teil(13, 11, 33, ({ F, G, lod }) => {
  G.cyl(0, 0, -5.5, 5.3, 5.3, 0.74, P.water);
  G.cyl(0, 0.74, -5.5, 0.82, 0.41, 32, P.chalk);
  for (let i = 0; i < (lod ? 5 : 12); i++) {
    const x = Math.sin(i * 2.4);
    const z = Math.cos(i * 2.4);
    F.rod([0, 32 - i * 0.37, -5.5], [x * 3.8, 0.69, -5.5 + z * 3.8], 0.28, P.glass, { r1: 0.09, caps: true });
  }
});

export const grazerUhr = teil(15, 15, 24, b => {
  const { F } = b;
  F.box(0, 0, -7.5, 11, 15, 11, P.chalk);
  F.box(0, 14.5, -7.5, 14, 2.8, 14, P.timber);
  b.dach(() => F.frust(0, 17.3, -7.5, 15, 15, 2, 2, 6.7, P.darkMetal));
  b.at(0, 0, -2, 0, () => b.sides(11, 11, () => {
    // Holzscheibe als Körper vor der Wand: Ein Zifferblatt 1 cm vor einer flachen Scheibe flimmerte ab 205 m
    b.xf([0, 10.1, 0], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 4, 4, 0.25, P.walnut, { seg: b.lod ? 12 : 24 }));
    b.at(0, 0, 0.25, 0, () => clock(b, 0, 10.1, 3.65));
    for (let i = -3; i <= 3; i++) F.box(i * 1.8, 15.1, 1.5, 1.17, 1.48, 0.2, P.petrol);
    b.dach(() => F.frust(0, 16.8, 1.1, 6, 3, 0.7, 0.7, 3.45, P.darkMetal));
  }));
});

export function ring(r, farbe) {
  return teil(r * 2.9, 10, 5 + r * 2.7, b => {
    b.F.box(0, 0, -5, r * 2.6, 5, 9, P.chalk);
    b.F.box(0, 4.5, -5, r * 2.86, 0.65, 10, P.rust);
    b.xf([0, 5 + r * 1.34, -5], [Math.PI / 2, 0, 0], 1, () => b.F.torus(0, 0, 0, r, r * 0.36, farbe, { tube: b.lod ? 6 : 12 }));
  });
}

export function bahnhofsturm(h) {
  return teil(6, 8, h, ({ F, G, lod }) => {
    F.box(0, 0, -4, 6, h - 4, 7, P.brick);
    for (let i = 0; i < 3; i++) {
      G.box(0, 1 + i * 3.5, -4, 2.2, 2.5, 7.24, P.glassDark, { licht: true });
      F.box(0, 0.75 + i * 3.5, -4, 2.8, 0.28, 7.45, P.wall[i]);
    }
    F.frust(0, h - 4, -4, 6.6, 7.6, 1.9, 1.9, 1.75, P.patina);
    G.ball(0, h - 1.16, -4, 1.18, P.gold, { ws: lod ? 8 : 14 });
  });
}

export const spodek = teil(36, 24, 16, ({ F, lod }) => {
  F.lathe(0, 0, -12, [[11, 0], [11, 5], [13, 6], [18, 12], [18, 13], [11, 14], [6, 16]],
    [P.glassDark, P.concrete, P.steel, P.petrol, P.chalk, P.steel], { sz: 0.65, seg: lod ? 16 : 36, facet: true });
});

export const kran = teil(18, 12, 21, ({ F }) => {
  F.cyl(-3, 0, -6, 5, 4, 7, P.timber, { seg: 8, facet: true });
  F.cyl(-3, 7, -6, 5, 1, 5, P.darkMetal, { seg: 8, bottom: true });
  F.rod([-4, 8, -6], [8, 20, -6], 1, P.walnut, { caps: true });
  F.rod([7.4, 20, -6], [7.4, 5.2, -6], 0.13, P.darkMetal);
  F.ball(7.4, 5.2, -6, 0.61, P.darkMetal);
});

export const tribuene = teil(24, 11, 12, ({ F, lod }) => {
  for (let i = 0; i < 6; i++) F.box(0, 0, -1.2 - i * 1.6, 24, 2 + i * 1.18, 1.6, i % 2 ? P.red : P.chalk);
  for (const x of [-11, -5, 5, 11]) F.box(x, 6, -9, 0.44, 5.5, 0.44, P.steel);
  F.box(0, 11.5, -6, 24, 0.5, 10, P.steel);
  if (!lod) for (let j = 0; j < 2; j++) for (let i = 0; i < 24; i++) F.box(i - 11.5, j, -0.3, 1, 1, 0.2, (i + j) % 2 ? P.ink : P.chalk);
});

export function fachwerkbruecke(faehre) {
  return teil(40, 9, 23, ({ F, G, lod }) => {
    F.box(0, 17, -4.5, 40, 0.94, 6, P.darkMetal);
    for (const z of [-7, -2]) {
      for (const s of [-1, 1]) {
        for (const t of [-1, 1]) F.rod([s * 14 + t * 2.6, 0, z], [s * 14 + t * 1.5, 17, z], 0.39, P.steel);
        if (!lod) for (let j = 0; j < 4; j++) for (const t of [-1, 1]) {
          F.rod([s * 14 + t * (2.6 - j * 0.27), j * 4.25, z], [s * 14 - t * (2.33 - j * 0.27), (j + 1) * 4.25, z], 0.16, P.darkMetal);
        }
      }
      let vorher;
      for (let i = -10; i <= 10; i++) {
        const x = i * 2;
        const y = faehre ? 18 + Math.max(0, 5 - Math.abs(Math.abs(i) - 7) * 0.88) : 16.8 - x * x * 0.046;
        if (!faehre && Math.abs(i) > 7) continue;
        const punkt = [x, y, z];
        if (vorher) F.rod(vorher, punkt, 0.29, P.darkMetal, { caps: true });
        F.rod(punkt, [x, 17.8, z], 0.2, P.steel);
        if (vorher && !lod) F.rod(vorher, [x, 17.7, z], 0.14, P.steel);
        vorher = punkt;
      }
    }
    if (faehre) {
      for (const x of [-4, 4]) for (const z of [-6.5, -2.5]) F.rod([x, 17, z], [x, 1.1, z], 0.13, P.darkMetal);
      F.box(0, 1, -4.5, 11, 0.8, 6, P.red);
      G.box(3, 1.8, -4.5, 3, 2.8, 4, P.glassDark);
      F.box(3, 4.6, -4.5, 3.4, 0.3, 4.5, P.chalk);
    } else F.box(0, 18, -4.5, 24, 2.4, 4, P.red);
  });
}

// Porta Nigra. Zwei verschieden hohe, halbrund vorspringende Flügel mit
// umlaufenden Bogenreihen und zwei offenen Durchfahrten.
export const porta = teil(35, 16, 25, b => {
  const { F } = b;
  for (const s of [-1, 1]) {
    const n = s === -1 ? 3 : 2;
    const h = 7 + n * 6;
    // (oben 3 cm unter dem Kranz: gleich hoch flimmerten beide)
    F.box(s * 11.6, 0, -11, 11.6, h - 0.03, 9, P.granite);
    F.cyl(s * 11.6, 0, -6.5, 5.85, 5.85, h - 0.03, P.granite, { seg: 12, facet: true, a0: Math.PI / 12 });
    for (let j = 0; j < n; j++) {
      const y = 7 + j * 6;
      F.cyl(s * 11.6, y + 5.5, -6.5, 6.26, 6.26, 0.5, P.stone, { seg: 12, bottom: true });
      for (let k = -3; k <= 3; k++) b.at(s * 11.6, y, -6.5, k * Math.PI / 6, () => {
        b.at(0, 0, 5.66, 0, () => b.win(0, 0.67, 1.84, 4.1, { arch: true, frame: P.stone, pane: P.walnut }));
      });
    }
  }
  b.at(0, 0, -7, 0, () => boegen(2, 12, 8, P.granite, boegen(4, 12, 5.5, P.stone, boegen(4, 12, 5.5, P.granite))).bau(b));
});

export const museum = teil(21, 14, 14, ({ F, G }) => {
  F.box(0, 0, -7, 21, 14, 14, P.ink);
  G.box(2.5, 0, -7, 15, 3.7, 14.15, P.glassDark);
  F.box(0, 3.7, 0, 20.9, 0.25, 0.4, P.granite);
  for (let i = 0; i <= 5; i++) F.box(-5 + 3 * i, 0, 0.12, 0.16, 3.7, 0.18, P.steel);
});

export const obereversand = teil(12, 12, 29, b => {
  const { F } = b;
  for (let s = 0; s < 4; s++) b.at(0, 0, -6, s * Math.PI / 2, () => {
    F.rod([-5, 0, 5], [-3, 14, 3], 0.35, P.darkMetal);
    for (let i = 0; i < 3; i++) {
      const w = 5 - i * 0.67;
      for (const k of [-1, 1]) F.rod([k * w, i * 4.65, w], [-k * (w - 0.67), (i + 1) * 4.65, w - 0.67], 0.16, P.darkMetal);
    }
  });
  F.box(0, 14, -6, 8, 0.74, 8, P.darkMetal);
  F.lathe(0, 14.7, -6, [[3.3, 0], [3, 9.5], [3.6, 10], [2, 10.3], [2, 12.4], [2.4, 12.6], [0.2, 14.3]],
    [P.walnut, P.darkMetal, P.darkMetal, P.brass, P.darkMetal, P.walnut], { seg: 12 });
});

// In der Modellbahnstadt stapeln sich die Umzugskartons zu Hochhäusern.
export const pappe = teil(28, 12, 24, b => {
  for (const [i, n] of [2, 4, 3].entries()) for (let j = 0; j < n; j++) {
    b.at((i - 1) * 9.2, j * 6, -6, Math.sin(i + j) * 0.12, () => {
      b.F.box(0, 0, 0, 8.3, 6, 9, j % 2 ? P.wood : P.wall[1]);
      b.F.box(0, 0, 0, 1.15, 6.05, 9.09, P.wall[0]);
      b.F.box(-2.2, 3, 4.52, 2.4, 1.6, 0.12, P.chalk);
      if (!b.lod) for (let k = 0; k < 3; k++) b.G.rect(-2.2, 3.3 + k * 0.35, 4.61, 1.64, 0.12, P.ink);
    });
  }
});

// Sechs hohe, durchbrochene Schaugiebel über dem Laubengang in Stralsund.
export const rathausStralsund = klinker(teil(33, 11, 25, b => {
  const { F, G } = b;
  // (so tief wie das Obergeschoss, das sonst hinten 5 m in der Luft hing)
  boegen(6, 33, 6, P.rust, teil(33, 10.5, 0, () => {})).bau(b);
  F.box(0, 6, -5.7, 33, 9.5, 10.4, P.brick);
  b.dach(() => F.frust(0, 15.5, -6.3, 32, 8.8, 29, 0.5, 3.5, P.roof[1]));
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 5.5;
    b.at(x, 0, -0.5, 0, () => {
      for (const j of [-1, 1]) {
        archWin(b, j * 1.15, 6.7, 1.54, 4, { pointed: true, frame: P.wall[0] });
        archWin(b, j * 1.15, 11.6, 1.54, 3, { pointed: true, frame: P.wall[0] });
      }
      const loch = Array.from({ length: 12 }, (_, j) => [1.32 * Math.sin(j * TAU / 12), 18.3 + 1.32 * Math.cos(j * TAU / 12)]);
      F.extrude([[-2.75, 15.5], [2.75, 15.5], [2.75, 19.8], [0, 23.8], [-2.75, 19.8]], -0.72, 0, P.brick, { holes: [loch] });
      G.disc(0, 21, 0.05, 0.54, P.chalk);
    });
  }
  for (let j = 0; j <= 6; j++) {
    const x = (j - 3) * 5.5;
    F.box(x, 5.7, -0.33, 0.58, 16, 0.84, P.rust);
    F.frust(x, 21.7, -0.33, 0.86, 0.86, 0.11, 0.11, 3.3, P.patina);
  }
  // (5 cm hinter der Vorderkante der Pfeiler, sonst flimmern beide)
  for (const y of [6, 11, 15]) F.box(0, y, -0.2, 33.5, 0.25, 0.48, P.wall[0]);
}), P.brick, P.rust);

// Fünf Portale, helle Strebepfeiler und Fialen auf der ansteigenden Marmorfront.
export const duomo = teil(35, 18, 38, b => {
  const { F, G } = b;
  for (let i = -2; i <= 2; i++) {
    const y = 24 - Math.abs(i) * 4;
    b.at(i * 7, 0, -1.6, 0, () => {
      F.box(0, 0, -8, 7, y, 16, P.chalk);
      F.extrude([[-3.5, y], [3.5, y], [0, y + 4]], -16, 0, P.chalk);
      archWin(b, 0, 0.25, 3.65, i === 0 ? 8.3 : 6.2, { frame: P.stone, pane: P.patina, pointed: true, fw: 0.35 });
      for (const s of [-1, 1]) archWin(b, s * 1.13, y - 6, 1.62, 5.3, { pointed: true, frame: P.stone });
      if (i === 0) {
        G.disc(0, 13, 0.1, 3.1, P.stone);
        G.disc(0, 13, 0.17, 2.6, P.glassDark);
        if (!b.lod) for (let k = 0; k < 12; k++) F.rod([0, 13, 0.22], [2.6 * Math.cos(k * TAU / 12), 13 + 2.6 * Math.sin(k * TAU / 12), 0.22], 0.1, P.chalk);
      }
      for (const z of [-2, -8, -14]) {
        const spitze = i === 0 && z === -8;
        F.frust(0, y + 2, z, 1.68, 1.68, 0.13, 0.13, spitze ? 11 : 4.7, P.chalk);
        if (spitze) G.ball(0, 37.45, z, 0.62, P.gold);
      }
    });
  }
  for (let i = -2.5; i <= 2.5; i++) {
    const y = 27 - Math.abs(i) * 4;
    F.box(i * 7, 0, -1.25, 1, y, 2, P.concrete);
    F.frust(i * 7, y, -1.25, 1.56, 1.56, 0.08, 0.08, 5, P.chalk);
    if (!b.lod) for (let j = 3; j < y; j += 4) F.box(i * 7, j, -1.25, 1.34, 0.48, 2.36, P.chalk);
  }
});

export const mole = teil(18, 17, 47, b => {
  const { F, G } = b;
  F.box(0, 0, -8.5, 17, 12, 16, P.wall[0]);
  b.at(0, 0, -0.5, 0, () => b.sides(17, 16, () => {
    for (let j = -2; j <= 2; j++) {
      archWin(b, j * 2.9, 0.3, 1.86, 5, { pane: P.walnut });
      archWin(b, j * 2.9, 6.8, 1.58, 3.8, { frame: P.chalk });
    }
  }));
  for (const y of [5.6, 11.5, 15]) F.box(0, y, -8.5, 18, 0.66, 17, P.chalk);
  F.box(0, 12, -8.5, 15, 3, 14, P.petrol);
  for (let i = -4; i <= 4; i++) F.box(i * 1.82, 12, -8.5, 0.52, 3, 14.5, P.wall[0]);
  b.dach(() => F.frust(0, 15.6, -8.5, 17, 16, 12, 11, 5, P.roof[3]));
  b.dach(() => F.frust(0, 20.6, -8.5, 12, 11, 5, 5, 6, P.roof[3]));
  F.box(0, 26.6, -8.5, 5, 4, 5, P.wall[0]);
  F.lathe(0, 30.6, -8.5, [[3.5, 0], [1.7, 1.1], [1, 6.4], [1.4, 7], [0.2, 15.8]], P.darkMetal, { seg: 8, bottom: true });
  G.ball(0, 46.5, -8.5, 0.54, P.gold);
});

// Canada Place: Die fünf weißen Zeltdächer sitzen auf einem gemeinsamen Kai.
export const canadaPlace = teil(40, 15, 23, b => {
  const { F, G, lod } = b;
  F.box(0, 0, -7.5, 40, 2, 15, P.granite);
  G.box(0, 2, -7.5, 39, 5, 14, P.glassDark, { skip: 'f' });
  b.glasband(0, 2, -0.5, 39, 5, P.glassDark, 15);
  F.box(0, 7, -7.5, 40, 0.66, 15, P.chalk);
  for (let i = 0; i < 5; i++) {
    const x = i * 8 - 19.5;
    const h = 21 - i * 1.4;
    F.cyl(x + 6, 7, -8, 0.18, 0.13, h - 5, P.steel);
    F.extrude([[x, 7.6], [x + 7, 7.6], [x + 6, h], [x + 4, h - 5]], -14, -1.7, P.chalk);
    if (!lod) for (let j = 0; j < 3; j++) F.box(x + j * 2.66, 2, -7.5, 0.17, 5, 14.2, P.steel);
  }
});

export const palastWarschau = teil(36, 16, 49, b => {
  const { F } = b;
  for (const [w, y, h, d] of [[36, 0, 10, 15], [25, 10, 5, 13], [14, 15, 17, 12], [10, 32, 7, 10]]) {
    F.box(0, y, -8, w, h - 0.05, d, P.stone);
    F.box(0, y + h - 0.65, -8, w + 0.68, 0.65, d + 0.66, P.chalk);
    b.at(0, y, -8 + d / 2, 0, () => b.sides(w, d, (breite) => {
      if (y === 32) clock(b, 0, 3.2, 2.54);
      else {
        const spalten = Math.floor(breite / 2.4);
        for (let i = 0; i < spalten; i++) {
          const x = (i - (spalten - 1) / 2) * breite / spalten;
          const n = Math.round((h - 2) / 3);
          for (let j = 0; j < n; j++) b.G.rect(x, 0.81 + (j * (h - 2)) / n, 0.04, 1.25, (h - 2) / n, P.glassDark, { licht: b.brennt(i, j) });
          if (!b.lod) for (let j = 3; j < h - 1; j += 3) F.box(x, j, 0.05, 1.3, 0.35, 0.19, P.chalk);
        }
      }
    }));
  }
  b.dach(() => F.frust(0, 39, -8, 10.4, 10.4, 3.5, 3.5, 4, P.roof[3]));
  F.cyl(0, 43, -8, 0.7, 0.18, 6, P.steel);
});

// Nîmes, Maison Carrée (Foto in plan/ORTE.md). Die Tiefe ist für den Platz
// verkürzt. Die Vorhalle mit sechs Säulen bleibt bis zur Tür offen.
export const maisonCarree = teil(21, 11, 16.9, ({ F, lod }) => {
  const kalk = P.wall[6];
  const hell = P.chalk;
  const stein = P.stone;
  // Podium mit Freitreppe zwischen den vorspringenden Wangen.
  F.box(0, 0, -6.5, 19.2, 1.86, 8.3, kalk);
  F.box(0, 1.86, -6.5, 19.6, 0.34, 8.7, hell);
  for (const s of [-1, 1]) {
    F.box(s * 8.55, 0, -1.48, 2.1, 1.86, 2.5, kalk);
    F.box(s * 8.55, 1.86, -1.35, 2.44, 0.34, 2.7, hell);
  }
  const stufen = lod ? 4 : 9;
  for (let i = 0; i < stufen; i++) {
    const tiefe = 2.7 - i * 2.15 / stufen;
    F.box(0, i * 2.17 / stufen, -2.7 + tiefe / 2, 14.7, 2.17 / stufen, tiefe, stein, { skip: 'kb' });
  }
  // Cella im Schatten der Säulen und hohes Portal mit steinernem Sturz.
  F.box(0, 2.2, -8.72, 16.4, 9.75, 3.4, stein, { g: [0.94, 0.74] });
  F.box(0, 2.2, -6.93, 4.5, 6.38, 0.22, P.darkMetal);
  F.box(0, 8.58, -6.75, 5.8, 0.48, 0.65, kalk);
  for (const s of [-1, 1]) F.box(s * 2.4, 2.2, -6.8, 0.35, 6.38, 0.45, kalk);
  // Säulen mit Plinthe, verjüngtem Schaft und ausladendem Kapitell.
  const saeule = (x, z) => {
    F.box(x, 2.2, z, 1.78, 0.27, 1.78, hell);
    if (lod) {
      F.cyl(x, 2.47, z, 0.76, 0.62, 8.26, hell, { seg: 8, top: false });
      F.cyl(x, 10.73, z, 0.62, 1, 1.22, kalk, { seg: 8, top: false });
      return;
    }
    F.lathe(x, 2.47, z, [[0.86, 0], [0.86, 0.13], [0.73, 0.24], [0.79, 0.36]], hell, { seg: 12 });
    // Kanneluren direkt im Querschnitt, ohne aufgesetzte Streifen.
    const punkt = (i, oben) => {
      const a = TAU * i / 32;
      const r = (oben ? 0.64 : 0.75) - (i % 2) * 0.045;
      return [x + r * Math.sin(a), oben ? 10.75 : 2.83, z + r * Math.cos(a)];
    };
    for (let i = 0; i < 32; i++) {
      F.quad(punkt(i, false), punkt(i + 1, false), punkt(i + 1, true), punkt(i, true), hell, { g: [0.9, 1] });
    }
    F.lathe(x, 10.75, z, [[0.69, 0], [0.77, 0.13], [0.7, 0.22], [0.89, 0.67], [0.97, 0.95]],
      [hell, stein, kalk, hell], { seg: 12, top: false, bottom: true, facet: true });
    F.box(x, 11.7, z, 1.88, 0.25, 1.88, hell);
  };
  for (let i = 0; i < 6; i++) saeule((i - 2.5) * 3.28, -3.33);
  for (const s of [-1, 1]) for (const z of [-5.42, -7.52, -9.58]) saeule(s * 8.2, z);
  // Gebälk, Zahnschnitt und die hellen, nach vorn gestaffelten Giebelleisten.
  F.box(0, 11.95, -6.48, 18.8, 1.73, 8.12, kalk, { g: [0.86, 1.06] });
  F.box(0, 12.62, -6.48, 19.1, 0.18, 8.42, hell);
  F.box(0, 13.68, -6.48, 20.16, 0.42, 8.94, hell);
  if (!lod) {
    for (let i = -16; i <= 16; i++) F.box(i * 0.58, 13.37, -2.28, 0.29, 0.31, 0.34, hell, { skip: 'kt' });
    for (const s of [-1, 1]) for (let i = 0; i < 14; i++) F.box(s * 9.55, 13.37, -2.72 - i * 0.58, 0.36, 0.31, 0.29, hell);
  }
  F.extrude([[-10, 14.1], [10, 14.1], [0, 16.72]], -10.9, -2.25, kalk);
  F.extrude([[-10.4, 14], [0, 16.55], [10.4, 14], [10.4, 14.35], [0, 16.9], [-10.4, 14.35]], -10.98, -1.86, hell);
});

// Petra: aus dem Fels gearbeitete Säulen, gesprengter Giebel und runder Aufsatz.
export const schatzhaus = teil(18, 11, 24, ({ F, G, lod }) => {
  const stein = P.wall[2];
  // (der Fels 20 cm schmaler als die Fassade: Seitenflächen in einer Ebene flimmern)
  F.box(0, 0, -7, 17.6, 20, 7, P.brick);
  F.box(0, 0, -4.9, 18, 0.66, 9.6, stein);
  F.box(0, 9.1, -4.9, 18, 1.05, 9.6, stein);
  F.extrude([[-6, 10], [6, 10], [0, 12.9]], -4, -0.5, stein);
  G.box(0, 0.65, -3.4, 4.1, 6.9, 0.5, P.walnut);
  for (const etage of [0, 1]) for (const x of [-7.8, -5, -2.65, 2.65, 5, 7.8]) {
    const top = etage ? 19 : 9.1;
    // oben stehen die äußeren vier auf der Attika, die inneren zwei auf der Schräge des Giebels
    const y = !etage ? 0.6 : Math.abs(x) > 4 ? 12.7 : 11.2;
    F.cyl(x, y, -1.64, 0.7, 0.52, top - y - 0.3, stein, { seg: lod ? 6 : 12, facet: true });
    F.box(x, top - 0.7, -1.64, 1.6, 0.7, 1.6, P.wall[0]);
  }
  for (const s of [-1, 1]) {
    F.extrude([[s * 9, 19], [s * 4.1, 19], [s * 4.1, 22.2]], -5, -0.6, stein);
    F.box(s * 6.5, 10.1, -2.8, 5, 2.6, 4.2, stein);
  }
  F.lathe(0, 12.3, -3.8, [[2.3, 0], [2.3, 6.7], [3, 7.2], [0.55, 10]], stein, { seg: 12, bottom: true });
  F.ball(0, 23, -3.8, 0.94, P.wall[0]);
});
