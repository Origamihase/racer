// Stadt-Baukasten, Teil Wahrzeichen: die Burg auf dem Berg hinter dem Ort. Überall dieselbe Form (bewaldeter Kegel, Ringmauer
// mit Rundtürmen, Palas, Bergfried), aber so gemauert und so gefärbt wie die echte Burg über diesem Ort.
import { CITY, wurfAn } from './citycore.js';
import { burghuegel } from './berge.js';
import { NBG, castleHouse, merlons } from './wahrzeichen-kassel-bis-wiesbaden.js';
import { arch } from './town.js';
import { landmark } from './wahrzeichen-liste.js';

// Dächer: Schiefer, Ziegel, braune Ziegel, flach und graubraun
const [SCHIEFER, ZIEGEL, BRAUN, GRAUBRAUN] = [0x6a7480, 0xb8553c, 0x8d5f4b, 0x857a6b];
const SCHARTE = 0x3d3833; // Schießscharte
const PUTZ = 0xe4d9c4;
const RUINE = ['rund', 'palas', 'turm'];

/**
 * Farbe einer Mauer auf dem Foto → Farbe der Wand im Spiel. Dort ist die Sonne gelber, und die Burg steht weit weg vor hellem
 * Himmel, darum ist die Wand ein wenig heller. Putz behält die Farbe vom Foto, sonst wäre er grau.
 */
const vomFoto = (hex) => [[16, 1.055], [8, 1.15], [0, 1.24]].reduce((c, [s, k]) => c | (Math.min(Math.round(((hex >> s) & 255) * k), 240) << s), 0);

/**
 * Ort → Farben seiner Burg, auf Fotos abgelesen (plan/ORTE.md, „Burgen am Hang“). mauer: alles, was nicht einzeln dabeisteht:
 * ring (Ringmauer), rund (ihre Türme), palas, turm (Bergfried). Gemauert ist sie aus Bruchstein, sonst nennt aus die Art; putz
 * nennt die Teile, die verputzt und damit glatt sind. dach: Farbe der Dächer, offen: Teile ohne Dach (an einer Ruine alle).
 */
export const BURGEN = {
  Bacharach: { mauer: 0x928374 },
  'Bingen am Rhein': { mauer: 0x928777 },
  Cochem: { mauer: 0x968783 },
  Coburg: { mauer: 0xaaa08d, aus: 'quader', dach: ZIEGEL },
  Edertal: { mauer: 0x9f9386, palas: 0xd9cfbe, putz: ['palas'] },
  Eisenach: { mauer: 0xb09079, ring: 0xe8e0d4, rund: 0xe8e0d4, putz: ['ring', 'rund'], dach: ZIEGEL },
  Ellwangen: { mauer: 0xe1bc81, putz: ['mauer'], dach: ZIEGEL },
  Feldkirch: { mauer: 0x9b9082, palas: 0xdaccb5, putz: ['palas'], dach: BRAUN },
  Graz: { mauer: 0xb07d68, palas: 0xe8e0d4, turm: 0xe8e0d4, putz: ['palas', 'turm'], dach: BRAUN, helm: SCHIEFER },
  Hilpoltstein: { mauer: 0x997f72, aus: 'quader', offen: RUINE },
  Koblenz: { mauer: 0xa28b77, palas: 0xdccdb2, putz: ['palas'], dach: GRAUBRAUN, offen: ['rund', 'turm'] },
  'Königstein im Taunus': { mauer: 0xa19a92, offen: RUINE },
  Lahnstein: { mauer: 0x9d896b },
  Landshut: { mauer: 0xa47765, aus: 'backstein', palas: 0xefe6d9, turm: 0xefe6d9, putz: ['palas', 'turm'], dach: ZIEGEL },
  Luxemburg: { mauer: 0x948975, offen: RUINE },
  'Lörrach': { mauer: 0xb49a80, offen: RUINE },
  Marburg: { mauer: 0xc89e86 },
  'Nürburg': { mauer: 0x807970, offen: ['palas', 'turm'] },
  Passau: { mauer: PUTZ, putz: ['mauer'], dach: ZIEGEL },
  Rattenberg: { mauer: 0xa18b7e, offen: RUINE },
  'Reutte (Österreich)': { mauer: 0xb6afa2, offen: RUINE },
  'Rüdesheim': { mauer: 0x998077, offen: RUINE },
  Salzburg: { mauer: 0xebe4d5, putz: ['mauer'] },
  Schriesheim: { mauer: 0xa78060, palas: 0xdccdb2, putz: ['palas'], dach: BRAUN, offen: ['rund', 'turm'] },
  Siegen: { mauer: 0xa6957c },
  'Singen (Hohentwiel)': { mauer: 0xa6a297, offen: RUINE },
  'St. Goar': { mauer: 0x968067, offen: RUINE },
  'St. Goarshausen': { mauer: 0x9b826f, turm: 0x625953 },
  'Staufen im Breisgau': { mauer: 0xb1977b, offen: RUINE },
  'Traben-Trarbach': { mauer: 0xad947b, offen: RUINE },
  Vaduz: { mauer: 0xbbad99, palas: 0xe6dccb, putz: ['palas'], dach: BRAUN },
};

/** Rundturm mit Kegeldach: Mitte (x, z), Fuß y, Radius r, Höhe h. */
export function roundTower(b, x, y, z, r, h, wall, roof) {
  const { F } = b;
  F.cyl(x, y, z, r, r * 0.96, h, wall, { seg: b.lod ? 8 : 12, top: false, g: [0.86, 1.04] });
  b.dach(() => F.lathe(x, y + h, z, [[r + 0.5, 0], [0.15, r * 1.9]], roof, { seg: b.lod ? 8 : 12, bottom: true }));
}

/**
 * Mauer einer Ruine in der xy-Ebene, t dick nach hinten: von (−w / 2, y) an w breit, ihre Krone folgt oben [[x, Höhe], …] von
 * rechts nach links und ist verwittert. fenster: Bogenöffnungen [x, y, w, h], man sieht hindurch.
 */
function ruinenwand(b, w, y, t, oben, col, fenster = []) {
  const krone = [];
  for (let i = 0; i + 1 < oben.length; i++) {
    const [[ax, ay], [cx, cy]] = [oben[i], oben[i + 1]];
    const n = Math.max(1, Math.round(Math.abs(cx - ax) / 2.4));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const [x, h] = [ax + ((cx - ax) * k) / n, ay + ((cy - ay) * k) / n];
      krone.push([x, y + h - (k % n ? 1.1 * wurfAn(x, h, 41) : 0)]);
    }
  }
  b.F.extrude([[-w / 2, y], [w / 2, y], ...krone], -t, 0, col, { holes: fenster.map(([x, u, br, h]) => arch(x, br, y + u, h, b.lod ? 4 : 6)), g: [0.86, 1.04] });
}

/** Zinnen auf allen vier Seiten einer Plattform w × w um (x, z) in der Höhe y. */
function zinnenkranz(b, x, y, z, w, col) {
  const r = w / 2 - 0.45;
  for (const s of [-1, 1]) {
    if (!b.lod || s > 0) merlons(b, x - w / 2, x + w / 2, y, z + s * r, 0.9, col);
    b.at(x + s * r, 0, z, Math.PI / 2, () => merlons(b, -w / 2, w / 2, y, 0, 0.9, col));
  }
}

/** Die Burg bauen, C: Farbe je Teil (ring, rund, palas, turm), dach und helm (auf dem Bergfried); offen: Teile ohne Dach. */
function* burg(b, C, offen) {
  const { F, G } = b;
  const near = !b.lod;
  const cz = -80;
  yield* burghuegel(b, { top: 46, cz });
  yield;
  const y0 = 45.5;
  // Ringmauer mit Zinnen und Schießscharten, Rundtürme an den Ecken
  const wx = 20;
  const wz = 14;
  for (const s of [-1, 1]) {
    F.box(0, y0 - 1, cz + s * wz, 2 * wx, 7, 1.4, C.ring, { g: [0.86, 1.03] });
    F.box(s * wx, y0 - 1, cz, 1.4, 7, 2 * wz, C.ring, { g: [0.86, 1.03] });
    // (die Zinnen hinten verdeckt aus der Ferne der Palas)
    if (near || s > 0) merlons(b, -wx, wx, y0 + 6, cz + s * wz, 1.4, C.ring);
    b.at(s * wx, 0, cz, Math.PI / 2, () => merlons(b, -wz, wz, y0 + 6, 0, 1.4, C.ring));
  }
  if (near) for (let x = -14; x <= 14; x += 4.4) F.rect(x, y0 + 2.6, cz + wz + 0.76, 0.34, 1.7, SCHARTE);
  // (die Rundtürme reichen tiefer hinab: An den Ecken fällt der Hügel schon ab)
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const [x, z] = [sx * wx, cz + sz * wz];
    if (offen.includes('rund')) {
      // Oben offen: Plattform mit Zinnen ringsum, einzelne fehlen
      F.cyl(x, y0 - 3, z, 3.4, 3.27, 12, C.rund, { seg: near ? 12 : 8, g: [0.86, 1.04] });
      for (let i = 0; i < 8; i++) if (wurfAn(sx + 3 * sz, i, 43) < 0.8) b.at(x, 0, z, (i * Math.PI) / 4, () => F.box(0, y0 + 9, 2.8, 1.3, 1.2, 0.8, C.rund));
    } else {
      roundTower(b, x, y0 - 3, z, 3.4, 13, C.rund, C.dach);
      // Kranz unter dem Dach, unten im Schatten
      F.lathe(x, y0 + 8.7, z, [[3.27, 0], [3.5, 0.4], [3.5, 1.3]], C.rund, { seg: near ? 12 : 8, ks: [0.62, 0.78, 1] });
    }
    // Scharten nach außen, auf der Mitte einer Turmseite. (Vor dem Umkreis gemessen schwebten sie 20 cm vor der Wand – Code-Audit 11)
    if (near) for (const w of [-Math.PI / 6, Math.PI / 6]) b.at(x, 0, z, (sx * (2 - sz) * Math.PI) / 4 + w, () => F.rect(0, y0 + 5.2, 3.22, 0.34, 1.6, SCHARTE));
  }
  yield;
  // Palas mit Gauben, an der Ruine nur seine Mauern mit leeren Fenstern
  if (offen.includes('palas')) {
    const [w, d, h, g] = [26, 12, 12, 8];
    const reihe = (n, u) => Array.from({ length: n }, (_, i) => [-w / 2 + (w / n) * (i + 0.5), u, 1.7, 2.6]);
    b.at(-4, 0, cz + 2, 0, () => ruinenwand(b, w, y0, 1.1, [[w / 2, 0.62 * h], [0.24 * w, 0.8 * h], [0.1 * w, h], [-0.2 * w, 0.9 * h], [-w / 2, h]], C.palas, [...reihe(5, 2.2), ...reihe(5, 6.4).slice(0, 3)]));
    b.at(-4 - w / 2, 0, cz - 4, -Math.PI / 2, () => ruinenwand(b, d, y0, 1.1, [[d / 2, h], [0.06 * d, h + 0.86 * g], [-0.1 * d, h + 0.66 * g], [-d / 2, h]], C.palas, [[-2.6, 6.4, 1.6, 2.6], [2.6, 6.4, 1.6, 2.6], [0, h + 0.4, 1.7, 3]]));
    b.at(-4 + w / 2, 0, cz - 4, Math.PI / 2, () => ruinenwand(b, d, y0, 1.1, [[d / 2, 0.8 * h], [-0.1 * d, 0.7 * h], [-d / 2, 0.62 * h]], C.palas));
    b.at(-4, 0, cz - 10, Math.PI, () => ruinenwand(b, w, y0, 1.1, [[w / 2, 0.7 * h], [0, 0.5 * h], [-w / 2, 0.6 * h]], C.palas));
  } else castleHouse(b, -4, y0, cz - 4, 26, 12, 12, 8, { wall: C.palas, roof: C.dach, dormers: 3, rows: 2 });
  // Bergfried
  F.box(12, y0, cz + 2, 9, 30, 9, C.turm, { g: [0.86, 1.04] });
  b.at(12, 0, cz + 6.5, 0, () => {
    for (const y of [y0 + 8, y0 + 16, y0 + 24]) G.rect(0, y, 0.03, 1.2, 2.0, NBG.pane);
  });
  if (offen.includes('turm')) {
    // Wehrplattform auf einem Kranz, der unten im Schatten liegt
    F.lathe(12, y0 + 27.1, cz + 2, [[4.51 * Math.SQRT2, 0], [5 * Math.SQRT2, 1.3]], C.turm, { seg: 4, a0: Math.PI / 4, facet: true, top: false, ks: [0.55, 0.75] });
    F.box(12, y0 + 28.4, cz + 2, 10, 2, 10, C.turm, { skip: 'b' });
    zinnenkranz(b, 12, y0 + 30.4, cz + 2, 10, C.turm);
    return { w: 200, d: 170, h: 77 };
  }
  // spitzer Helm und Erkertürmchen auf Konsolen
  b.dach(() => F.lathe(12, y0 + 30, cz + 2, [[6.8, 0], [0.2, 12]], C.helm, { seg: 4, a0: Math.PI / 4, facet: true, bottom: true }));
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    if (!near && sz < 0) continue;
    const [x, z] = [12 + sx * 4.5, cz + 2 + sz * 4.5];
    F.lathe(x, y0 + 25.2, z, [[0.12, 0], [1.1, 1.8]], C.turm, { seg: 8, top: false });
    F.cyl(x, y0 + 27, z, 1.1, 1.1, 4, C.turm, { seg: 8, top: false });
    b.dach(() => F.lathe(x, y0 + 31, z, [[1.4, 0], [0.1, 3.4]], C.helm, { seg: 8, bottom: true }));
  }
  F.ball(12, y0 + 42.4, cz + 2, 0.4, CITY.gold, { ws: 6, hs: 3 });
  return { w: 200, d: 170, h: 88 };
}

const TEILE = ['ring', 'rund', 'palas', 'turm'];

/** Alle Burgen am Hang anmelden (wahrzeichen-kueste-alpen-sammel.js, damit die Reihenfolge der Wahrzeichen bleibt). */
export function burgen() {
  const anmelden = (name, places, { putz = [], aus = 'bruchstein', dach = SCHIEFER, helm = dach, offen = [], ...farbe }) => {
    const glatt = (t) => putz.includes(farbe[t] === undefined ? 'mauer' : t);
    const C = Object.fromEntries(TEILE.map((t) => [t, (glatt(t) ? (x) => x : vomFoto)(farbe[t] ?? farbe.mauer)]));
    const steine = { [aus]: [...new Set(TEILE.filter((t) => !glatt(t)).map((t) => C[t]))] };
    landmark(name, { places, slot: 'skyline', far: true, title: 'Burg', strahler: 45.5, ...steine }, (b) => burg(b, { ...C, dach, helm }, offen));
  };
  // Wo keine bestimmte Burg gemeint ist (landmarks.js), steht eine verputzte
  anmelden('burgBerg', [], { mauer: PUTZ, putz: ['mauer'] });
  for (const [ort, wie] of Object.entries(BURGEN)) anmelden('burg-' + ort, [ort], wie);
}
