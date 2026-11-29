// Baut die Flüsse und Seen der Spielkarte: src/map/water-data.js (gelesen von src/map/water.js).
// Aufruf: node tools/map/wasser.mjs <Ordner mit den Natural-Earth-GeoJSON-Dateien> <osm-fluesse.geojson> [--stats]
//
// Flüsse in Europa (EUROPE) kommen aus OpenStreetMap: tools/map/quelle/osm-fluesse.py setzt dort die Wege jedes
// Flusses zu einer durchgehenden Linie zusammen und schreibt osm-fluesse.geojson (© OpenStreetMap-Mitwirkende, ODbL,
// über Overture Maps; water-data.js ist damit eine abgeleitete Datenbank unter der ODbL, tools/map/README.md).
// Natural Earth (gemeinfrei) liefert die Seen und die Flüsse außerhalb Europas (USA, Japan): ne_10m_rivers_lake_centerlines,
// ne_10m_rivers_europe (nur für deutsche Namen), ne_10m_lakes und ne_10m_lakes_europe, jeweils .geojson aus
// github.com/nvkelso/natural-earth-vector (Ordner geojson/).
//
// Ablauf:
// 1. Seen: in ganz Europa ab 100 km², bis 60 km ums Netz ab 10 km², bis 5 km ums Netz ab 1 km².
// 2. Flüsse in Europa: jeder ab KM_FAR Länge (ganzer Fluss, auch außerhalb der Karte), ab KM_NET, wenn er dem Netz
//    näher als NET_KM kommt – wie ein Atlas in diesem Maßstab (Nahe, Lahn, Altmühl ja, Bäche nein). Wo ein Fluss durch
//    einen der Seen läuft, endet er an dessen Ufer. Außerhalb Europas Natural Earth bis FAR_NET_KM ums Netz.
// 3. Klasse: 0 = Strom (Rhein, Donau, Elbe, Oder …), 1 = Fluss (Main, Mosel, Weser, Inn …), 2 = kleiner Fluss
//    (Neckar, Saale, Lahn, Altmühl …). Wie bisher nach dem Rang in Natural Earth: Ein OSM-Fluss, der zur Hälfte (oder
//    NE_NAME_KM an einer desselben Namens) an einer Natural-Earth-Linie vom Rang ≤ 5 liegt, ist ein Strom, an einer vom
//    Rang 6 – 9 ein Fluss, sonst ein kleiner Fluss. Die Klasse bestimmt die Breite des Wassers unter den Brücken der
//    Welt (crossings.js BRIDGE) und, ganz nah, auf der Karte (src/map/water.js WATER_CLASS).
//    Rang auf der Karte, wie in einem Straßenatlas nach Klasse und Länge (src/map/water.js WATER_RANK): 0 = Strom, 1 =
//    Fluss oder ab RANG_KM[1] lang (Neckar, Saale, Havel, Spree, Isar: schon in der Übersicht), 2 = ab RANG_KM[2]
//    (Nahe, Tauber, Altmühl), 3 = die übrigen (erst nah). Der Rang ändert nur das Bild der Karte, nie die Welt.
// 4. Uferstraßen (netz.json "ufer"): der Rhein rückt 0,4 km neben die B9, die B42 und die Etappe am Hochrhein (siehe
//    UFER unten).
// 5. Vereinfachen (Douglas-Peucker): 0,12 km bis FINE_KM ums Netz (dort kreuzen Straßen, die Brücke muss sitzen, und
//    Flüsse laufen neben der Straße), 0,5 km bis MID_KM, sonst 1,2 km; Seen fein nur dort, wo Straßen sie berühren können.
// 6. Abgleich mit dem Straßennetz (wasser-netz.mjs), dann Packen: Koordinaten in 1/Q Karteneinheiten (Mercator wie
//    project() in graph.js), Differenzen im Zickzack als Ziffernfolge (5 Bit je Zeichen, das sechste Bit sagt „es geht
//    weiter“), base64url-Alphabet.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { places, nodes, edges, distKm } from '../../src/map/graph.js';
import { edgeShape } from '../../src/map/shapes.js';
import { abgleich, clearNet, countCrossings, latOfY, pairsLeft } from './wasser-netz.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const [dir, osmFile] = args.filter((a) => !a.startsWith('--'));
if (!dir || !osmFile) {
  console.error('Aufruf: node tools/map/wasser.mjs <Ordner mit ne_10m_rivers_*.geojson und ne_10m_lakes*.geojson> <osm-fluesse.geojson> [--stats]');
  process.exit(1);
}
const STATS = args.includes('--stats');

const Q = 5000; // Schritte je Karteneinheit (1 Einheit = 1 Grad Länge; in Deutschland ≈ 70 m, ein Schritt also 14 m)
const KM_PER_UNIT = 111.32;
const EUROPE = [-26, 33.5, 46, 72]; // Länge, Breite: Flüsse aus OpenStreetMap (wie EUROPA in osm-fluesse.py)
const KM_FAR = 150; // so lang ist in Europa jeder Fluss der Karte …
// … und so lang, wenn er dem Netz näher als NET_KM kommt (dann als kleiner Fluss nur bis CUT_KM). Ab 20 km zeigte die
// Karte jeden Bach (die Wisper bei Lorch): die Autobahn querte dreimal so viele Flüsse wie vorher, und die vielen geraden
// Brückenzonen nahmen dem Kurs die Kurven der Karte (tools/course-test.mjs Karten-Treue). Seit osm-fluesse.py auch die
// als Bach erfassten Stücke eines Flusses nimmt, sind die Längen vollständig (Selz, Seeve, Parthe über 40 km): 45 km
// gibt wieder so viele Querungen wie vorher 40 (1225 statt 1149, mit 40 waren es 1306 und die Treue fiel unter 88 %)
const KM_NET = 45;
const NET_KM = 60;
const CUT_KM = 100;
const NE_KM = 1.5; // so nah an einer Linie von Natural Earth zählt ein Fluss als ihr Gegenstück (Klasse)
const NE_NAME_KM = 50; // so lang an einer Linie desselben Namens: deren Klasse, auch unter der Hälfte des Laufs
const RANG_KM = [Infinity, 200, 100]; // Rang auf der Karte: so lang mindestens für Rang 1 und 2 (siehe oben)
const FINE_KM = 3; // so nah am Netz wird fein vereinfacht (Brücken, Flüsse neben der Straße) …
const MID_KM = 25; // … so nah mittel (die Karte in der Nähe der Straßen), weiter weg grob
const TOL = { fine: 0.12, mid: 0.5, coarse: 1.2 }; // km
const LAKE_MIN = { far: 100, mid: 10, near: 1 }; // km²: überall in Europa, bis NET_KM, bis LAKE_NEAR_KM ums Netz
const LAKE_NEAR_KM = 5;
const FAR_NET_KM = 25; // außerhalb Europas: alles nur so nah am Netz

const RAD = Math.PI / 180;
const mercY = (lat) => -Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * RAD) / 2)) / RAD;
const proj = (lon, lat) => [lon, mercY(lat)];
const kmScale = (lat) => KM_PER_UNIT * Math.max(0.2, Math.cos(lat * RAD));

const read = (f) => JSON.parse(readFileSync(join(dir, f + '.geojson'), 'utf8')).features;

// --- Netz als Gitter von Strecken (Kartenkoordinaten), für Abstände ----------------------------------
class SegGrid {
  constructor(cell) {
    this.cell = cell;
    this.map = new Map();
  }
  add(ax, ay, bx, by) {
    const c = this.cell;
    const i0 = Math.floor(Math.min(ax, bx) / c);
    const i1 = Math.floor(Math.max(ax, bx) / c);
    const j0 = Math.floor(Math.min(ay, by) / c);
    const j1 = Math.floor(Math.max(ay, by) / c);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const k = i * 100003 + j;
        let L = this.map.get(k);
        if (!L) this.map.set(k, (L = []));
        L.push(ax, ay, bx, by);
      }
  }
  /** Kleinster Abstand (Karteneinheiten) zu einer Strecke im Umkreis von r Zellen, sonst Infinity. */
  dist(x, y, r = 1) {
    const c = this.cell;
    const ci = Math.floor(x / c);
    const cj = Math.floor(y / c);
    let best = Infinity;
    for (let i = ci - r; i <= ci + r; i++)
      for (let j = cj - r; j <= cj + r; j++) {
        const L = this.map.get(i * 100003 + j);
        if (!L) continue;
        for (let k = 0; k < L.length; k += 4) best = Math.min(best, segDist(x, y, L[k], L[k + 1], L[k + 2], L[k + 3]));
      }
    return best;
  }
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

const net = new SegGrid(1);
for (const e of edges) {
  if (e.kind !== 'ab' && e.kind !== 'land') continue;
  const sh = edgeShape(e.i);
  for (let k = 0; k + 1 < sh.n; k++) {
    const a = proj(sh.lon[k], sh.lat[k]);
    const b = proj(sh.lon[k + 1], sh.lat[k + 1]);
    net.add(a[0], a[1], b[0], b[1]);
  }
}
for (const p of places) {
  const a = proj(p.lon, p.lat);
  const n = p.node >= 0 ? nodes[p.node] : p;
  const b = proj(n.lon, n.lat);
  net.add(a[0], a[1], b[0], b[1]);
}
/** Abstand zum Netz in km (bis gut 100 km genau, darüber Infinity). */
const netKm = (x, y, lat) => net.dist(x, y, 1) * kmScale(lat);
const inEurope = (lon, lat) => lon >= EUROPE[0] && lon <= EUROPE[2] && lat >= EUROPE[1] && lat <= EUROPE[3];

// --- Douglas-Peucker in km (Punkte [x, y, lat]) ------------------------------------------------------
function simplify(P, tolKm) {
  const n = P.length;
  if (n <= 2) return P.slice();
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const st = [[0, n - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    let best = -1;
    let bi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(P[i][0], P[i][1], P[a][0], P[a][1], P[b][0], P[b][1]) * kmScale(P[i][2]);
      if (d > best) {
        best = d;
        bi = i;
      }
    }
    const tol = typeof tolKm === 'function' ? Math.min(tolKm(P[a]), tolKm(P[b]), bi >= 0 ? tolKm(P[bi]) : Infinity) : tolKm;
    if (best > tol) {
      keep[bi] = 1;
      st.push([a, bi], [bi, b]);
    }
  }
  return P.filter((_, i) => keep[i]);
}
const tolAt = (p) => (p[3] <= FINE_KM ? TOL.fine : p[3] <= MID_KM ? TOL.mid : TOL.coarse);

// --- Flüsse -----------------------------------------------------------------------------------------
// Namen auf Deutsch: die Ergänzungsdateien führen name_de, die Hauptdatei nur Landesnamen oder Englisch, teils mit
// verlorenen Umlauten (Natural Earth 5.1). Erst die Liste unten (bekannte deutsche Namen und die kaputten), dann, was
// die Ergänzung zum selben englischen Namen weiß, sonst der Name, wie er ist.
const DE_NAMES = {
  Rhine: 'Rhein', Rhin: 'Rhein', Danube: 'Donau', 'Soroksari Duna': 'Soroksárer Donau', Dnipro: 'Dnepr', Dnepre: 'Dnepr',
  Vistula: 'Weichsel', Thames: 'Themse', Tevere: 'Tiber', Tisa: 'Theiß', 'Severnaya Dvina': 'Nördliche Dwina', Neman: 'Memel',
  Dniester: 'Dnister', 'Southern Bug': 'Südlicher Bug', Volga: 'Wolga', Euphrates: 'Euphrat', Firat: 'Euphrat', 'Al Furat': 'Euphrat',
  Dicle: 'Tigris', Strymnas: 'Struma', Haliacmon: 'Haliakmon', Evros: 'Maritza', Warta: 'Warthe', Prut: 'Pruth', Mures: 'Mieresch',
  Olt: 'Alt', Ialomita: 'Ialomița', Vltava: 'Moldau', Pripyat: 'Prypjat', Neva: 'Newa', Svir: 'Swir', Volkhov: 'Wolchow',
  Sheksna: 'Scheksna', Sukhona: 'Suchona', Velikaya: 'Welikaja', Desna: 'Desna', Donets: 'Donez', Kuban: 'Kuban', Mezen: 'Mesen',
  Unzha: 'Unscha', Tsna: 'Zna', Seym: 'Seim', Khopr: 'Choper', Daugava: 'Düna', Neris: 'Neris', Drau: 'Drau', Sava: 'Save',
  Bojana: 'Bojana', Moulouya: 'Muluya', 'Oued Sebou': 'Sebou', Tajo: 'Tajo', Tejo: 'Tajo', Duero: 'Duero', Minho: 'Minho',
  'Gta lv': 'Göta älv', 'Göta älv': 'Göta älv', ngermanlven: 'Ångermanälven', 'Stora Lule lv': 'Stora Luleälv', 'Lule lv': 'Luleälven',
  Klarlven: 'Klarälven', Skelleftelven: 'Skellefteälven', Tornelven: 'Torneälven', 'Motala strm': 'Motala ström', 'Kiz?lirmak': 'Kızılırmak',
  'Byk Menderes': 'Büyük Menderes', Zncara: 'Záncara', Talkeh: 'Talkheh', Lngelmenjärvi: 'Längelmänjärvi',
  'Uljua syvnne': 'Uljuan tekojärvi', Sane: 'Saône', Mane: 'Måna', Hossanj: 'Hossanjoki', 'Balta Bistre?': 'Balta Bistreț',
  // deutsche Namen, wo OpenStreetMap kein name:de führt (osm-fluesse.py)
  Wisła: 'Weichsel', Odra: 'Oder', Labe: 'Elbe', Dunaj: 'Donau', Duna: 'Donau', Dunărea: 'Donau', Dunav: 'Donau',
  Meuse: 'Maas', Moselle: 'Mosel', Sarre: 'Saar', Adige: 'Etsch', Ticino: 'Tessin', Drava: 'Drau', Dráva: 'Drau',
  Mura: 'Mur', Tisza: 'Theiß', Escaut: 'Schelde', Rijn: 'Rhein', 'Nysa Łużycka': 'Lausitzer Neiße',
  // georgisch (osm-fluesse.py schreibt nur Kyrillisch und Griechisch um)
  'ალაზანი': 'Alasani',
  // zweisprachig: in OpenStreetMap je nach Landesteil anders benannt, hier ein Fluss (Doppel siehe ohneDoppel)
  Zenne: 'Senne', Lys: 'Leie',
};
// in OpenStreetMap tragen Rhein und Oder überall name:de; Rhin heißt dort der Fluss in Brandenburg (nicht der
// französische Rhein), Odra der Fluss bei Burgos und der bei Zagreb (nicht die polnische Oder)
const OSM_EIGEN = new Set(['Rhin', 'Odra']);
const enDe = { river: new Map(), lake: new Map() };
const nameOf = (pr, kind = 'river') => {
  const n = pr.name_de || DE_NAMES[pr.name] || enDe[kind].get(pr.name_en || pr.name) || pr.name || '';
  return n.replace(/\?/g, '');
};
for (const [f, kind] of [['ne_10m_rivers_europe', 'river'], ['ne_10m_lakes_europe', 'lake'], ['ne_10m_lakes', 'lake']])
  for (const ft of read(f)) {
    const pr = ft.properties;
    const M = enDe[kind];
    if (pr.name_de && (pr.name_en || pr.name) && !M.has(pr.name_en || pr.name)) M.set(pr.name_en || pr.name, pr.name_de);
    if (pr.name_de && pr.name && !M.has(pr.name)) M.set(pr.name, pr.name_de);
  }

// --- Seen -------------------------------------------------------------------------------------------
function ringAreaKm2(P) {
  let a = 0;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]);
  const lat = P[0][2];
  return (Math.abs(a) / 2) * kmScale(lat) * kmScale(lat);
}
const lakes = [];
const lakeSeen = new Set();
for (const f of ['ne_10m_lakes', 'ne_10m_lakes_europe']) {
  for (const ft of read(f)) {
    const g = ft.geometry;
    if (!g) continue;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const poly of polys) {
      const outer = poly[0].map(([lon, lat]) => [...proj(lon, lat), lat, 0]);
      let dmin = Infinity;
      for (const p of outer) dmin = Math.min(dmin, (p[3] = netKm(p[0], p[1], p[2])));
      const area = ringAreaKm2(outer);
      const lon = outer[0][0];
      const okFar = inEurope(lon, outer[0][2]) && area >= LAKE_MIN.far;
      const okNear = dmin <= NET_KM && area >= (dmin <= LAKE_NEAR_KM ? LAKE_MIN.near : LAKE_MIN.mid);
      if (!okFar && !okNear) continue;
      // derselbe See in beiden Dateien: nach Mittelpunkt und Größe
      let cx = 0;
      let cy = 0;
      for (const p of outer) {
        cx += p[0];
        cy += p[1];
      }
      const key = `${Math.round((cx / outer.length) * 50)},${Math.round((cy / outer.length) * 50)}`;
      if (lakeSeen.has(key)) continue;
      lakeSeen.add(key);
      const ring = simplify(outer, (p) => (p[3] <= LAKE_NEAR_KM ? TOL.fine : TOL.coarse));
      if (ring.length >= 4) lakes.push({ name: nameOf(ft.properties, 'lake'), pts: ring, area });
    }
  }
}

// Seen als Gitter ihrer Umrisse: Flüsse enden an ihrem Ufer
const lakeGrid = new Map();
lakes.forEach((l, i) => {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of l.pts) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  l.box = [x0, y0, x1, y1];
  for (let gx = Math.floor(x0); gx <= Math.floor(x1); gx++)
    for (let gy = Math.floor(y0); gy <= Math.floor(y1); gy++) {
      const k = gx * 100003 + gy;
      if (!lakeGrid.has(k)) lakeGrid.set(k, []);
      lakeGrid.get(k).push(i);
    }
});
function inRing(R, x, y) {
  let c = false;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const [xi, yi] = R[i];
    const [xj, yj] = R[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const inLake = (x, y) =>
  (lakeGrid.get(Math.floor(x) * 100003 + Math.floor(y)) || []).some((i) => {
    const b = lakes[i].box;
    return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inRing(lakes[i].pts, x, y);
  });

// --- Flüsse -----------------------------------------------------------------------------------------
// Natural Earth: außerhalb Europas die Flüsse der Karte, in Europa nur Maßstab für die Klasse
const neLines = [];
for (const [f, src] of [['ne_10m_rivers_lake_centerlines', 'main'], ['ne_10m_rivers_europe', 'eu']])
  for (const ft of read(f)) {
    const pr = ft.properties;
    const g = ft.geometry;
    if (!g || pr.featurecla === 'Lake Centerline') continue;
    const L = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
    const sr = +pr.scalerank;
    const cls = src === 'main' ? (sr <= 5 ? 0 : 1) : 2;
    for (const l of L) neLines.push({ name: nameOf(pr), cls, src, pts: l.map(([lon, lat]) => [...proj(lon, lat), lat, 0]) });
  }
const neGrid = [new SegGrid(0.25), new SegGrid(0.25)]; // Rang ≤ 5, Rang ≤ 9
// dieselben Linien je Name (ohne Akzente: Rhône und Rhone), für die Klasse langer Flüsse
const nameKey = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const neByName = new Map();
for (const l of neLines) {
  if (l.src !== 'main') continue;
  for (let k = 0; k + 1 < l.pts.length; k++) {
    const [a, b] = [l.pts[k], l.pts[k + 1]];
    if (!inEurope(a[0], a[2]) && !inEurope(b[0], b[2])) continue;
    for (let c = l.cls; c <= 1; c++) neGrid[c].add(a[0], a[1], b[0], b[1]);
    const n = nameKey(l.name);
    if (!neByName.has(n)) neByName.set(n, [new SegGrid(0.25), new SegGrid(0.25)]);
    for (let c = l.cls; c <= 1; c++) neByName.get(n)[c].add(a[0], a[1], b[0], b[1]);
  }
}

// OpenStreetMap (osm-fluesse.py): je Fluss seine Linien mit Name und Länge
const osm = new Map();
for (const ft of JSON.parse(readFileSync(osmFile, 'utf8')).features) {
  const { name, km } = ft.properties;
  const key = `${name}|${km}|${ft.geometry.coordinates[0].join(',')}`;
  const pts = ft.geometry.coordinates.map(([lon, lat]) => [...proj(lon, lat), lat, 0]);
  if (ft.properties.teil > 0) {
    // ein Arm gehört zum Fluss davor (die Datei führt den Hauptlauf zuerst)
    const last = [...osm.values()].pop();
    last.lines.push(pts);
  } else osm.set(key, { name: (OSM_EIGEN.has(name) ? name : DE_NAMES[name]) || name, km, lines: [pts] });
}
const runs = [];
const dropped = { short: 0, far: 0, lake: 0 };
const classes = [0, 0, 0];
for (const r of osm.values()) {
  if (r.km < KM_NET) {
    dropped.short++;
    continue;
  }
  let near = false;
  for (const L of r.lines)
    for (const p of L) {
      p[3] = netKm(p[0], p[1], p[2]);
      if (p[3] <= NET_KM) near = true;
    }
  if (!near && r.km < KM_FAR) {
    dropped.far++;
    continue;
  }
  // Klasse nach dem Gegenstück in Natural Earth (Anteil der Länge dicht an einer Linie vom Rang ≤ 5 bzw. ≤ 9), oder
  // NE_NAME_KM dicht an einer Linie desselben Namens: Natural Earth zeichnet bei Ebro, Tajo, Duero, Saône nur einen
  // Teil des Laufs, der Anteil bliebe unter der Hälfte
  const at = [0, 0];
  const same = [0, 0];
  const own = neByName.get(nameKey(r.name));
  let len = 0;
  for (const L of r.lines)
    for (let k = 0; k + 1 < L.length; k++) {
      const d = Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]) * kmScale(L[k][2]);
      len += d;
      for (let c = 0; c <= 1; c++) {
        if (neGrid[c].dist(L[k][0], L[k][1], 1) * kmScale(L[k][2]) < NE_KM) at[c] += d;
        if (own && own[c].dist(L[k][0], L[k][1], 1) * kmScale(L[k][2]) < NE_KM) same[c] += d;
      }
    }
  const big = (c) => at[c] >= 0.5 * len || same[c] >= NE_NAME_KM;
  const cls = big(0) ? 0 : big(1) ? 1 : 2;
  classes[cls]++;
  const lang = RANG_KM.findIndex((km) => r.km >= km);
  const rank = Math.min(cls < 2 ? cls : 3, lang >= 0 ? lang : 3);
  for (const L of r.lines) {
    // nur in Europa, und nicht durch die Seen der Karte: Stücke enden genau am Rand bzw. am Ufer
    const wet = L.map((p) => !inEurope(p[0], p[2]) || inLake(p[0], p[1]));
    let cur = [];
    const flush = () => {
      if (cur.length >= 2) runs.push({ name: r.name, cls, rank, pts: cur });
      cur = [];
    };
    const edge = (a, b, aWet) => {
      // Randpunkt zwischen a und b (Halbierung)
      let lo = 0;
      let hi = 1;
      for (let it = 0; it < 14; it++) {
        const m = (lo + hi) / 2;
        const x = a[0] + (b[0] - a[0]) * m;
        const y = a[1] + (b[1] - a[1]) * m;
        const w = !inEurope(x, latOfY(y)) || inLake(x, y);
        if (w === aWet) lo = m;
        else hi = m;
      }
      const m = (lo + hi) / 2;
      const x = a[0] + (b[0] - a[0]) * m;
      const y = a[1] + (b[1] - a[1]) * m;
      const lat = latOfY(y);
      return [x, y, lat, netKm(x, y, lat)];
    };
    // kleine Flüsse nur bis CUT_KM ums Netz (ein Punkt darüber hinaus, damit sie nicht vor dem Bereich enden)
    const cut = L.map((p) => cls === 2 && near && !(p[3] <= CUT_KM));
    for (let i = 0; i < L.length; i++) {
      if (cut[i]) {
        if (cur.length) cur.push(L[i]);
        flush();
        continue;
      }
      if (i > 0 && cut[i - 1] && !wet[i - 1]) cur.push(L[i - 1]);
      if (wet[i]) {
        dropped.lake++;
        if (i > 0 && !wet[i - 1]) cur.push(edge(L[i - 1], L[i], false));
        flush();
      } else {
        if (i > 0 && wet[i - 1]) cur.push(edge(L[i - 1], L[i], true));
        cur.push(L[i]);
      }
    }
    flush();
  }
}
// Natural Earth außerhalb Europas: bis FAR_NET_KM ums Netz
for (const l of neLines) {
  if (l.src !== 'main') continue;
  let cur = [];
  const flush = () => {
    if (cur.length >= 2) runs.push({ name: l.name, cls: l.cls, rank: l.cls, pts: cur });
    cur = [];
  };
  for (const p of l.pts) {
    p[3] = netKm(p[0], p[1], p[2]);
    if (!inEurope(p[0], p[2]) && p[3] <= FAR_NET_KM) cur.push(p);
    else {
      // das Stück bis an den Rand behalten (ein Punkt darüber hinaus), damit Linien nicht vor dem Bereich enden
      if (cur.length && !inEurope(p[0], p[2])) cur.push(p);
      flush();
    }
  }
  flush();
}
// --- Doppel und Stacheln ---------------------------------------------------------------------------------
// Zwei Stücke desselben Namens, die übereinander liegen (Senne und Zenne, Lys und Leie: in OpenStreetMap je nach
// Landesteil benannt, beide Linien reichen über die Grenze), zeigten jede Querung doppelt: Vom kürzeren fällt weg,
// was näher als DOPPEL_KM am längeren liegt (ein Punkt bleibt, damit es an ihm endet). Dazu Stacheln: ein Lauf, der
// auf sich selbst zurückläuft (ein Lückenschluss in einen See und zurück), verliert die Spitze.
const DOPPEL_KM = 0.15;
const STACHEL = 0.25; // Spitze, wenn der kürzere Schenkel einer Ecke bis auf diesen Anteil seiner Länge auf dem längeren liegt
/** Ecken entfernen, an denen die Linie auf sich selbst zurückläuft (wiederholt, bis keine mehr da ist). */
function despike(P) {
  for (let again = true; again && P.length > 2; ) {
    again = false;
    for (let i = 1; i + 1 < P.length; i++) {
      const [a, b, c] = [P[i - 1], P[i], P[i + 1]];
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      // das freie Ende des kürzeren Schenkels liegt auf dem längeren: die Linie läuft dort zurück
      const back = l1 <= l2 ? segDist(a[0], a[1], b[0], b[1], c[0], c[1]) : segDist(c[0], c[1], b[0], b[1], a[0], a[1]);
      if (!(l1 > 0) || !(l2 > 0) || back < STACHEL * Math.min(l1, l2)) {
        P.splice(i, 1);
        again = true;
        i--;
      }
    }
  }
  return P;
}
{
  const byName = new Map();
  for (const r of runs) {
    if (!byName.has(r.name)) byName.set(r.name, []);
    byName.get(r.name).push(r);
  }
  const len = (r) => r.pts.reduce((m, p, k) => (k ? m + Math.hypot(p[0] - r.pts[k - 1][0], p[1] - r.pts[k - 1][1]) * kmScale(p[2]) : 0), 0);
  let cut = 0;
  for (const list of byName.values()) {
    if (list.length < 2) continue;
    list.forEach((r) => (r.km = len(r)));
    list.sort((a, b) => b.km - a.km);
    for (let i = 1; i < list.length; i++) {
      const r = list[i];
      const grid = new SegGrid(0.05);
      for (const o of list.slice(0, i)) for (let k = 0; k + 1 < o.pts.length; k++) grid.add(o.pts[k][0], o.pts[k][1], o.pts[k + 1][0], o.pts[k + 1][1]);
      const dup = r.pts.map((p) => grid.dist(p[0], p[1], 1) * kmScale(p[2]) < DOPPEL_KM);
      if (!dup.some(Boolean)) continue;
      // die freien Stücke, je mit einem Punkt des Doppels an den Enden
      const parts = [];
      let cur = null;
      r.pts.forEach((p, k) => {
        if (!dup[k]) {
          if (!cur) parts.push((cur = k > 0 ? [r.pts[k - 1]] : []));
          cur.push(p);
        } else if (cur) {
          cur.push(p);
          cur = null;
        }
      });
      const keep = parts.filter((q) => q.length >= 2);
      cut += r.pts.length - keep.reduce((m, q) => m + q.length, 0);
      r.pts = keep.length ? keep[0] : [];
      for (const q of keep.slice(1)) runs.push({ name: r.name, cls: r.cls, rank: r.rank, pts: q });
    }
  }
  for (let i = runs.length - 1; i >= 0; i--) if (runs[i].pts.length < 2) runs.splice(i, 1);
  for (const r of runs) delete r.km;
  let spikes = 0;
  for (const r of runs) {
    const n = r.pts.length;
    despike(r.pts);
    spikes += n - r.pts.length;
  }
  console.log(`Doppel: ${cut} Punkte doppelter Stücke weg, Stacheln: ${spikes} Punkte`);
}

// --- Uferstraßen ----------------------------------------------------------------------------------------
// Die Uferstraßen (netz.json "ufer", quelle/ufer.py: B9 und B42 im Rhein- und Rheingau, die Etappe am Hochrhein)
// laufen 0,4 km neben der Linie des Rheins von Natural Earth, und die liegt im Rheingau bis 1,5 km nördlich des
// echten Stroms. Wie im Abgleich rückt das Wasser, nie die Straße: wo der Fluss neben seiner Uferstraße herläuft
// (höchstens UFER.far km weit, höchstens UFER.deg Grad schräg), kommt er UFER.off km neben sie auf ihr Ufer, zu den
// freien Enden der Kette hin und an den Grenzen sanft auslaufend (Gauß über UFER.sigma km). Zwischen zwei Ketten an
// beiden Ufern (Mittelrhein: B9 links, B42 rechts) bleibt er, wo er ist. Zuflüsse, die am alten Lauf enden, reichen
// bis zum neuen.
const UFER = { off: 0.4, far: 2.5, fade: 0.5, end: 1.5, deg: 30, degOut: 50, sigma: 0.3, dir: 0.4, mouth: 0.2 };
{
  const netz = JSON.parse(readFileSync(join(here, 'netz.json'), 'utf8'));
  const byNames = new Map();
  edges.forEach((e) => byNames.set(nodes[e.a].name + '|' + nodes[e.b].name, e.i));
  const shores = new Map(); // Fluss → [{P (x, y, …), A (Bogenlänge km), free: [Anfang frei, Ende frei]}]
  const ends = new Map();
  for (const e of netz.edges) {
    if (!e.ufer) continue;
    const i = byNames.get(e.a + '|' + e.b) ?? byNames.get(e.b + '|' + e.a);
    if (i === undefined) throw new Error('Uferstraße fehlt in data.js: ' + e.a + ' – ' + e.b);
    const sh = edgeShape(i);
    const P = [];
    const A = [0];
    for (let k = 0; k < sh.n; k++) {
      P.push(proj(sh.lon[k], sh.lat[k]));
      if (k) A.push(A[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) * kmScale(sh.lat[k]));
    }
    if (!shores.has(e.ufer)) shores.set(e.ufer, []);
    shores.get(e.ufer).push({ P, A, a: edges[i].a, b: edges[i].b });
    for (const n of [edges[i].a, edges[i].b]) ends.set(e.ufer + '|' + n, (ends.get(e.ufer + '|' + n) || 0) + 1);
  }
  for (const [name, list] of shores) {
    for (const u of list) u.free = [ends.get(name + '|' + u.a) === 1, ends.get(name + '|' + u.b) === 1];
    // Ketten: Etappen, die sich einen Knoten teilen
    list.forEach((u, k) => (u.chain = k));
    for (let again = true; again; ) {
      again = false;
      for (const u of list)
        for (const v of list)
          if (u.chain < v.chain && [u.a, u.b].some((n) => n === v.a || n === v.b)) {
            v.chain = u.chain;
            again = true;
          }
    }
  }
  // nächster Punkt auf einer der Uferstraßen: {d km, sg (+1 rechts in Richtung der Straße), tx, ty, w (Gewicht der Enden), u, x, y}
  const foot = (list, x, y, lat) => {
    let best = null;
    const near = new Set();
    for (const u of list) {
      const { P, A } = u;
      for (let k = 0; k + 1 < P.length; k++) {
        const vx = P[k + 1][0] - P[k][0];
        const vy = P[k + 1][1] - P[k][1];
        const l2 = vx * vx + vy * vy;
        if (!(l2 > 0)) continue;
        const t = Math.max(0, Math.min(1, ((x - P[k][0]) * vx + (y - P[k][1]) * vy) / l2));
        const fx = P[k][0] + vx * t;
        const fy = P[k][1] + vy * t;
        const d = Math.hypot(x - fx, y - fy) * kmScale(lat);
        if (d <= UFER.far + UFER.fade) near.add(u.chain);
        if (best && d >= best.d) continue;
        const l = Math.sqrt(l2);
        const s = A[k] + (A[k + 1] - A[k]) * t;
        const L = A[A.length - 1];
        const wEnd = Math.min(u.free[0] ? s / UFER.end : 1, u.free[1] ? (L - s) / UFER.end : 1, 1);
        best = { d, fx, fy, tx: vx / l, ty: vy / l, sg: (x - fx) * -(vy / l) + (y - fy) * (vx / l) >= 0 ? 1 : -1, wEnd, u };
      }
    }
    if (best && near.size > 1) best.wEnd = 0;
    return best;
  };
  let moved = 0;
  let mouths = 0;
  for (const [name, list] of shores) {
    const mine = runs.filter((r) => r.name === name);
    // je Etappe das Ufer: die Seite, auf der der Fluss neben ihr meistens liegt
    const sideSum = new Map();
    const info = mine.map((r) => {
      const L = r.pts;
      const S = [0];
      for (let k = 1; k < L.length; k++) S.push(S[k - 1] + Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]) * kmScale(L[k][2]));
      const at = (s) => {
        let k = 0;
        while (k + 2 < L.length && S[k + 1] < s) k++;
        const t = Math.max(0, Math.min(1, (s - S[k]) / (S[k + 1] - S[k] || 1)));
        return [L[k][0] + (L[k + 1][0] - L[k][0]) * t, L[k][1] + (L[k + 1][1] - L[k][1]) * t];
      };
      const F = L.map((p, k) => {
        const f = foot(list, p[0], p[1], p[2]);
        if (!f || f.d > UFER.far + UFER.fade) return null;
        const [ax, ay] = at(S[k] - UFER.dir);
        const [bx, by] = at(S[k] + UFER.dir);
        const rl = Math.hypot(bx - ax, by - ay) || 1;
        const cos = Math.abs(((bx - ax) * f.tx + (by - ay) * f.ty) / rl);
        const deg = (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
        const wAng = Math.max(0, Math.min(1, (UFER.degOut - deg) / (UFER.degOut - UFER.deg)));
        const wFar = Math.max(0, Math.min(1, (UFER.far + UFER.fade - f.d) / UFER.fade));
        f.w = Math.max(0, f.wEnd) * wAng * wFar;
        if (f.w > 0.5) sideSum.set(f.u, (sideSum.get(f.u) || 0) + f.sg);
        return f;
      });
      return { r, S, F };
    });
    for (const { r, S, F } of info) {
      const L = r.pts;
      const D = L.map((p, k) => {
        const f = F[k];
        if (!f || !(f.w > 0)) return [0, 0];
        // Ziel: off km neben der Straße auf ihrem Ufer
        const off = UFER.off / kmScale(p[2]);
        const side = (sideSum.get(f.u) || 0) >= 0 ? 1 : -1;
        return [(f.fx - side * f.ty * off - p[0]) * f.w, (f.fy + side * f.tx * off - p[1]) * f.w];
      });
      if (!D.some((v) => v[0] || v[1])) continue;
      // glätten längs des Flusses
      const G = D.map((_, k) => {
        let sx = 0;
        let sy = 0;
        let sw = 0;
        for (let j = k; j >= 0 && S[k] - S[j] <= 3 * UFER.sigma; j--) {
          const w = Math.exp(-0.5 * ((S[k] - S[j]) / UFER.sigma) ** 2);
          sx += D[j][0] * w;
          sy += D[j][1] * w;
          sw += w;
        }
        for (let j = k + 1; j < L.length && S[j] - S[k] <= 3 * UFER.sigma; j++) {
          const w = Math.exp(-0.5 * ((S[j] - S[k]) / UFER.sigma) ** 2);
          sx += D[j][0] * w;
          sy += D[j][1] * w;
          sw += w;
        }
        return [sx / sw, sy / sw];
      });
      const old = L.map((p) => [p[0], p[1]]);
      L.forEach((p, k) => {
        if (!G[k][0] && !G[k][1]) return;
        p[0] += G[k][0];
        p[1] += G[k][1];
        p[2] = latOfY(p[1]);
        p[3] = netKm(p[0], p[1], p[2]);
        moved++;
      });
      // Zuflüsse, die am alten Lauf enden, bis an den neuen verlängern
      for (const o of runs) {
        if (o === r) continue;
        for (const end of [0, 1]) {
          const q = end ? o.pts[o.pts.length - 1] : o.pts[0];
          let bk = -1;
          let bd = UFER.mouth;
          for (let k = 0; k < old.length; k++) {
            const d = Math.hypot(q[0] - old[k][0], q[1] - old[k][1]) * kmScale(q[2]);
            if (d < bd) [bd, bk] = [d, k];
          }
          if (bk < 0 || Math.hypot(G[bk][0], G[bk][1]) * kmScale(q[2]) < 0.05) continue;
          const n = [q[0] + G[bk][0], q[1] + G[bk][1]];
          const lat = latOfY(n[1]);
          const np = [n[0], n[1], lat, netKm(n[0], n[1], lat)];
          if (end) o.pts.push(np);
          else o.pts.unshift(np);
          mouths++;
        }
      }
    }
  }
  console.log(`Uferstraßen: ${moved} Punkte an ihre Straße gerückt, ${mouths} Mündungen nachgezogen`);
}
const rivers = runs.map((r) => ({ ...r, pts: simplify(r.pts, tolAt) })).filter((r) => r.pts.length >= 2);

// --- Abgleich mit dem Straßennetz der Karte (wasser-netz.mjs) ---------------------------------------
// gezeichnet werden die Kanten aus data.js (Knoten und Zwischenpunkte) und die Zubringer zu den Orten (mapview.js netData)
const drawn = [];
for (const e of edges) {
  if (e.kind !== 'ab' && e.kind !== 'land') continue;
  const ll = [[nodes[e.a].lat, nodes[e.a].lon], ...e.pts, [nodes[e.b].lat, nodes[e.b].lon]];
  drawn.push(ll.flatMap(([la, lo]) => proj(lo, la)));
}
for (const p of places) {
  if (p.node < 0 || distKm(nodes[p.node].lat, nodes[p.node].lon, p.lat, p.lon) < 0.3) continue;
  drawn.push([...proj(nodes[p.node].lon, nodes[p.node].lat), ...proj(p.lon, p.lat)]);
}
const before = STATS ? countCrossings(rivers, lakes, drawn) : null;
// Orte auf einer Halbinsel, die Natural Earth im See nicht zeigt (Sirmione im Gardasee): Land bis zu ihrem Knoten
const HALBINSELN = ['Sirmione'];
const fix = abgleich(rivers, lakes, {
  lines: drawn,
  nodes: nodes.map((n) => proj(n.lon, n.lat)),
  pins: places.map((p) => proj(p.lon, p.lat)),
  peninsulas: places.filter((p) => HALBINSELN.includes(p.name) && p.node >= 0).map((p) => [...proj(p.lon, p.lat), ...proj(nodes[p.node].lon, nodes[p.node].lat)]),
});
if (STATS) console.log('Paare nach dem Abgleich', pairsLeft(rivers, drawn).slice(0, 12));
// neue und verlegte Punkte: Breite dazu, dann leicht vereinfachen (die Unterteilung ist nur fürs Verlegen da)
for (const w of [...rivers, ...lakes]) {
  w.pts = simplify(
    w.pts.map((p) => [p[0], p[1], latOfY(p[1]), 0]),
    0.03,
  );
}
// Stacheln auch nach dem Abgleich (ein Fluss, der in einem Knotenkreis endete, läuft um ihn herum und zurück)
for (const r of rivers) despike(r.pts);
const cleared = clearNet([...rivers, ...lakes], drawn);

// --- Packen -----------------------------------------------------------------------------------------
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const zz = (v) => (v < 0 ? -2 * v - 1 : 2 * v);
function packNums(nums) {
  let s = '';
  for (const n of nums) {
    let v = zz(n);
    do {
      const d = v & 31;
      v = Math.floor(v / 32);
      s += ALPHA[d | (v > 0 ? 32 : 0)];
    } while (v > 0);
  }
  return s;
}
function packLine(P, closed) {
  const Pq = P.map((p) => [Math.round(p[0] * Q), Math.round(p[1] * Q)]);
  if (closed && Pq.length > 1 && Pq[0][0] === Pq[Pq.length - 1][0] && Pq[0][1] === Pq[Pq.length - 1][1]) Pq.pop();
  const out = [];
  // gleiche Rasterpunkte hintereinander fallen weg
  const U = Pq.filter((p, i) => i === 0 || p[0] !== Pq[i - 1][0] || p[1] !== Pq[i - 1][1]);
  let lx = 0;
  let ly = 0;
  for (const [x, y] of U) {
    out.push(x - lx, y - ly);
    lx = x;
    ly = y;
  }
  return { s: packNums(out), n: U.length };
}

// Namen einmal, Flüsse verweisen per Nummer
const names = [];
const nameIdx = new Map();
const nid = (n) => {
  if (!nameIdx.has(n)) {
    nameIdx.set(n, names.length);
    names.push(n);
  }
  return nameIdx.get(n);
};
const R = rivers.map((r) => {
  const p = packLine(r.pts, false);
  return p.n >= 2 ? [nid(r.name), r.cls, r.rank, p.s] : null;
}).filter(Boolean);
const LK = lakes.map((l) => {
  const p = packLine(l.pts, true);
  return p.n >= 3 ? [nid(l.name), p.s] : null;
}).filter(Boolean);

const js =
  `// ERZEUGT von tools/map/wasser.mjs – nicht von Hand ändern. Flüsse in Europa: © OpenStreetMap-Mitwirkende, ODbL\n` +
  `// (https://opendatacommons.org/licenses/odbl/), über Overture Maps; diese Datei ist eine abgeleitete Datenbank unter\n` +
  `// der ODbL. Seen und Flüsse außerhalb Europas: Natural Earth (gemeinfrei).\n` +
  `// Flüsse und Seen der Spielkarte, gelesen von src/map/water.js. Koordinaten in 1/${Q} Karteneinheiten (Mercator wie\n` +
  `// project() in graph.js) als Differenzen im Zickzack, je Zahl Zeichen zu 5 Bit (das sechste: es geht weiter).\n` +
  `/* eslint-disable */\n` +
  `export const WQ = ${Q};\n` +
  `export const WNAMES = ${JSON.stringify(names)};\n` +
  `// [Name, Klasse (0 Strom, 1 Fluss, 2 kleiner Fluss), Rang auf der Karte (0 – 3), Linie]\n` +
  `export const WRIVERS = [\n${R.map((r) => '  ' + JSON.stringify(r)).join(',\n')},\n];\n` +
  `// [Name, Umriss (geschlossen)]\n` +
  `export const WLAKES = [\n${LK.map((r) => '  ' + JSON.stringify(r)).join(',\n')},\n];\n`;
const target = join(here, '../../src/map/water-data.js');
writeFileSync(target, js);
const pts = rivers.reduce((a, r) => a + r.pts.length, 0);
const lpts = lakes.reduce((a, r) => a + r.pts.length, 0);
console.log(`water-data.js: ${R.length} Flussstücke (${pts} Punkte), ${LK.length} Seen (${lpts} Punkte), ${(js.length / 1024).toFixed(1)} kB`);
if (STATS) {
  console.log('weggefallen', dropped);
  console.log('Abgleich', fix, 'abgerückt', cleared, 'Kreuzungen vorher', before, 'nachher', countCrossings(rivers, lakes, drawn));
  const by = {};
  for (const r of rivers) by[r.cls] = (by[r.cls] || 0) + r.pts.length;
  console.log('Punkte je Klasse', by);
  const rk = {};
  for (const r of rivers) rk[r.rank] = (rk[r.rank] || 0) + 1;
  console.log('Stücke je Rang auf der Karte', rk);
}
