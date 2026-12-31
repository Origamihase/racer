// Farbe des Bodens je Gegend des Spiels und Jahreszeit, abgelesen aus Satellitenbildern: schreibt src/world/xxl/bodenfarbe-daten.js.
//
//   node tools/map/bodenfarbe.mjs --arbeit <Ordner für Zwischenspeicher>
//
// Je Gegend bis zu drei Stellen (STELLEN) mit viel offenem Land an ihren Straßen. Dort nimmt es die Szene von Sentinel-2 mit den
// wenigsten Wolken aus Juli und August 2021 (am Kap Januar und Februar), Stufe L2A, also Rückstrahlung am Boden, und mittelt
// auf rund 37 km im Quadrat Rot, Grün, Blau und nahes Infrarot. Es zählen nur Bildpunkte, in denen die Szene Pflanzen oder
// Erde sieht (SCL 4 und 5) und die nach ESA WorldCover 2021 Busch, Gras, kahle Erde oder Moos sind: Weide, Brache, Heide,
// Wüste. Acker, Wald, Häuser und Wasser zählen nicht.
//
// Seit dem 29.12.2026 auch zu den übrigen ZEITEN des Jahres: die Szene mit den wenigsten Wolken und dem wenigsten Schnee, und
// nur Bildpunkte ohne Dunst. War 2021 keine klar, auch aus den beiden Jahren davor. Der Tag der Szenen steht dabei.
//
// Es liest nur die groben Übersichtsstufen der Cloud-optimierten GeoTIFFs (rund 160 m je Bildpunkt) per HTTP-Range, das dauert
// rund eine halbe Stunde. Wiederholbar: gleiche Szenen, gleiche Ausgabe.
//
// Lizenzen: Sentinel-2 L2A als COG (Element 84 und AWS Open Data; Copernicus: „Contains modified Copernicus Sentinel data
// 2019–2021“), ESA WorldCover 2021 (CC BY 4.0), siehe src/map/credits.js.
import { fromUrl } from 'geotiff';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const i0 = process.argv.indexOf('--arbeit');
const WORK = i0 > 0 ? process.argv[i0 + 1] : '/tmp/bodenfarbe';
mkdirSync(WORK, { recursive: true });
const CACHE = join(WORK, 'stellen.json');

/** Je Gegend (src/world/xxl/gegend.js) die Stellen [Breite, Länge]. */
const STELLEN = {
  marsch: [[53.36, 7.4], [53.17, 8.24], [54.77, 8.82]], altesland: [[53.48, 9.64]], knicks: [[54.74, 9.45], [53.69, 9.97], [53.85, 10.9]],
  ostsee: [[54.24, 16.33], [53.94, 19.71], [54.59, 18.02]], seen: [[53.74, 13.34], [53.56, 10.78], [53.27, 12.15]], spreewald: [[51.91, 13.85]],
  oberlausitz: [[51.2, 14.6], [51.17, 14.14], [51.16, 14.99]], brandenburg: [[53, 11.75], [52.35, 14.48], [51.55, 13.9]],
  heide: [[53.23, 9.35], [52.54, 9.78], [53.43, 10.04]], altmark: [[52.39, 11.64], [52.79, 11.76], [52.55, 11.81]], moor: [[53.61, 9.37], [53.27, 7.87], [53.05, 8.82]],
  niederrhein: [[51.82, 5.85], [51.55, 6.57], [51.06, 6.22]], muensterland: [[52.18, 7.77], [51.82, 8.12], [51.73, 6.96]],
  ruhrgebiet: [[51.38, 7.43], [51.63, 7.75], [51.43, 6.86]], boerde: [[50.78, 6.18], [51.69, 8.75], [52.23, 11.83]],
  leipzig: [[51.62, 12.28], [51.32, 12.61], [51.67, 11.77]], harz: [[51.59, 10.62], [51.86, 10.89], [51.9, 10.57]],
  weserbergland: [[51.69, 9.38], [52.24, 9.17], [52.28, 8.07]], sauerland: [[51.2, 7.62], [51.35, 8.28], [50.97, 7.68]],
  siegerland: [[50.77, 8.17], [51.04, 7.78], [50.9, 7.95]], bergisch: [[50.97, 7.52], [51.35, 7.38], [50.9, 7.12]],
  wetterau: [[50.63, 8.81], [50.49, 8.71], [50.34, 8.68]], westerwald: [[50.63, 8.37], [50.45, 7.83], [50.8, 7.11]],
  mosel: [[49.72, 6.85], [49.96, 6.88], [50.33, 7.52]], weinrhein: [[49.86, 8.16], [49.59, 8.3], [50.42, 7.61]],
  weinstrasse: [[49.31, 8.19], [49.54, 8.16], [49.05, 8.3]], pfaelzerwald: [[49.41, 7.48], [49.47, 7.69], [49.49, 7.86]],
  eifel: [[50.66, 6.74], [50.51, 7.18], [50.04, 6.91]], hunsrueck: [[49.51, 7.38], [49.31, 7.21], [49.64, 6.93]],
  spessart: [[50.37, 9.54], [50.21, 9.21], [49.81, 9.58]], kaiserstuhl: [[47.62, 7.66], [48.12, 7.8]], schwarzwald: [[48.84, 8.2]],
  rheinebene: [[49.71, 8.52], [49.18, 8.61], [48.35, 7.8]], wuerttemberg: [[49.26, 8.68], [49.51, 9.56], [49.19, 9.95]], alb: [[48.58, 9.66], [48.91, 10.15]],
  bodensee: [[47.65, 9.75], [47.47, 9.46], [47.47, 9.02]], oberschwaben: [[47.65, 10.54], [47.79, 9.62]], mainfranken: [[49.52, 10.19], [49.61, 9.69], [50.03, 10.45]],
  rhoen: [[50.58, 9.68], [50.77, 9.62], [50.27, 9.87]], vogelsberg: [[50.62, 9.53], [50.75, 9.22], [50.65, 8.92]],
  nordhessen: [[50.67, 8.71], [50.8, 9.68], [51.28, 9.43]], thueringen: [[51.47, 10.68], [50.94, 11.84], [50.9, 10.97]],
  thueringerwald: [[50.66, 10.63], [50.64, 11.82], [50, 11.59]], erzgebirge: [[50.87, 13.72], [50.7, 12.62], [50.55, 12.22]],
  sachsen: [[50.79, 12.88], [51.11, 13.73], [51.13, 13.13]], reichswald: [[49.26, 11.21], [49.41, 11.31], [49.6, 11.01]],
  fraenkischealb: [[49.31, 11.55], [49.71, 11.48], [48.91, 11.46]], mittelfranken: [[49.24, 10.26], [49.62, 10.9], [50.22, 11.01]], oberpfalz: [[49.13, 11.88]],
  bayerwald: [[48.61, 13.35], [48.9, 12.76], [48.8, 12.99]], hallertau: [[48.54, 11.61], [48.73, 11.46], [48.72, 11.83]],
  niederbayern: [[48.37, 11.71], [48.31, 10.11], [48.34, 10.9]], oberland: [[47.7, 10.87], [47.8, 12.85], [48.13, 14.81]], alpen: [[47.14, 9.92], [46.16, 5.76]],
  mitte: [[51.78, 5.8], [51.46, 13.84]], wien: [[48.15, 14.96], [47.61, 16.13], [48.15, 16.23]], steiermark: [[47.16, 15.36], [47.08, 15.51], [47.1, 15.81]],
  mittelland: [[46.67, 7.75], [47.43, 9.38]], elsass: [[48.78, 7.28], [48.36, 7.46], [47.65, 6.94]], nordfrankreich: [[47.47, 6.8], [47.17, 0.64], [43.27, 2.06]],
  landes: [[45.01, -0.47], [44.49, -0.85]], provence: [[42.57, 2.85], [43.33, 5.37], [44.66, 4.8]], mittelmeer: [[38.47, -0.49], [41.63, -1.01], [42.29, 2.95]],
  toskana: [[41.42, 13.93], [43.77, 7.43], [42.96, 11.96]], sueditalien: [[37.65, 12.64], [41.38, 14]], poebene: [[44.46, 11.27], [45.47, 10.48], [45.74, 13.74]],
  apennin: [[45.61, 10.85], [45.03, 7.74], [44.05, 11.22]], meseta: [[39.54, -1.29], [39.1, -5.96], [40.83, -2.92]],
  atlantik: [[43.26, -2.8], [43.55, -1.43], [42.77, -2.89]], portugal: [[38.7, -8.2], [39.5, -8.3]], kanaren: [[28.1, -16.7], [28.35, -16.4]],
  polder: [[51.85, 5.18], [52.33, 4.92], [51.42, 5.46]], veluwe: [[52.27, 6.45], [51.78, 5.8], [52.19, 5.97]], flandern: [[51.4, 5.41], [51.19, 4.41]],
  ardennen: [[49.7, 5.72], [49.74, 6.57], [50.1, 5.14]], daenemark: [[54.84, 9.42], [55.46, 11.71], [57.52, 10.02]],
  schweden: [[56.89, 12.64], [60.42, 17.43], [64.55, 21.22]], norwegen: [[62.35, 10.75], [62.47, 6.26], [59.16, 5.46]],
  finnland: [[64.77, 20.96], [64.39, 28], [65.67, 24.98]], lappland: [[67.34, 26.65], [65.85, 22.26]], masowien: [[52.67, 21.6], [52.3, 17.68], [53.27, 14.05]],
  schlesien: [[51.44, 21.15], [50.07, 21.92], [50.46, 18.32]], litauen: [[53.08, 22.45], [54.63, 25.11], [54.21, 24.29]],
  boehmen: [[49.52, 15.43], [49.63, 12.39], [50.57, 13.95]], slawonien: [[45.56, 16.6], [45.16, 17.79], [45.29, 17.09]],
  kroatien: [[46.24, 14.4], [45.87, 15.11], [47.02, 15.44]], england: [[54.9, -2.93], [53.48, -2.39], [52.22, -0.93]],
  schottland: [[55.4, -3.54], [56.36, -3.53], [55.73, -3.97]], irland: [[53.4, -7.9], [53.2, -8.8]], malta: [[35.91, 14.39]],
  florida: [[29.02, -82.16], [30.73, -86.4], [26.86, -80.17]], suedstaaten: [[30.13, -96.16], [35.19, -84.92], [36.45, -77.63]],
  texas: [[30.64, -100.86], [29.7, -96.9], [33.73, -97.16]], praerie: [[40.29, -103.62], [47.04, -104.38], [35.75, -96.78]],
  neuengland: [[41.19, -80.24], [39.38, -76.46], [36.86, -77.43]], grosseseen: [[37.03, -94.49], [41.12, -80.84], [45.42, -94.06]],
  rockies: [[46.12, -107.53], [40.75, -111.69], [47.1, -118.8]], suedwesten: [[30.72, -101.53], [33.86, -116.47], [33.45, -112.55]],
  grossesbecken: [[39.62, -119.28], [40.75, -112.74], [40.73, -115.95]], kalifornien: [[40.21, -122.24], [36.29, -120.28], [37.96, -122.3]],
  pazifik: [[46.58, -122.9], [42.14, -122.64], [45.12, -122.91]], mexiko: [[27.14, -99.69], [28.51, -99.22], [26.47, -100.16]], karibik: [[18.55, -68.6]],
  jordanien: [[30.35, 35.49], [31.53, 35.8], [31.06, 35.7]], armenien: [[40.2, 44.3], [40.5, 44.7]], kap: [[-33.9, 18.8], [-34.2, 18.45]],
  japan: [[35.3, 139.2], [34.9, 137.3], [34.75, 135.9]],
  nordseeinsel: [[54.9, 8.36]], foehr: [[54.72, 8.5]],
};
/**
 * Sieben Zeiten im Jahr: die Monate, und wo eine mitten im Monat anfängt oder aufhört, auch der erste und der letzte Tag. Im
 * Frühling liegen sie dichter, denn dann wird eine Wiese in ein paar Wochen grün.
 */
const ZEITEN = [[1, 2], [3], [4, 5, '0411', '0515'], [5, 6, '0516', '0630'], [7, 8], [9, 10], [11, 12]];
const [WINTER, MAERZ, FRUEHLING, , HOCHSOMMER] = ZEITEN;
/**
 * Der Tag des Jahres, für den eine Zeit steht, liegt hier dazwischen. Sonst läge die eine Szene am 27. Februar und die nächste am
 * 2. März, und die Wiese würde in drei Tagen eine andere.
 */
const SPANNE = [[15, 45], [70, 85], [110, 128], [153, 175], [195, 230], [255, 290], [318, 350]];
const GENUG = 400; // so viele Bildpunkte sollen es je Stelle sein
const KLASSEN = new Set([20, 30, 60, 100]); // WorldCover: Busch, Gras, kahl, Moos und Flechten
const PFLANZEN = 4; // Klassen der Szene (SCL)
const ERDE = 5;
const RAND = 0.17; // halber Ausschnitt als Anteil der Szene (109,8 km)
const SZENE = 109800;
const WEITE = 686; // so viele Bildpunkte breit ist die Übersichtsstufe der Szene
const RAD = Math.PI / 180;

// --- Lage: Breite und Länge → UTM und Kachel (MGRS) --------------------------------------------------------------------
function utm(lat, lon, zone) {
  const a = 6378137;
  const f = 1 / 298.257223563;
  const e = f * (2 - f);
  const ep = e / (1 - e);
  const p = lat * RAD;
  const N = a / Math.sqrt(1 - e * Math.sin(p) ** 2);
  const T = Math.tan(p) ** 2;
  const C = ep * Math.cos(p) ** 2;
  const A = Math.cos(p) * (lon - (zone * 6 - 183)) * RAD;
  const M = a * ((1 - e / 4 - (3 * e ** 2) / 64 - (5 * e ** 3) / 256) * p
    - ((3 * e) / 8 + (3 * e ** 2) / 32 + (45 * e ** 3) / 1024) * Math.sin(2 * p)
    + ((15 * e ** 2) / 256 + (45 * e ** 3) / 1024) * Math.sin(4 * p) - ((35 * e ** 3) / 3072) * Math.sin(6 * p));
  const ost = 0.9996 * N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5) / 120) + 500000;
  const nord = 0.9996 * (M + N * Math.tan(p) * ((A * A) / 2 + ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24
    + ((61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6) / 720));
  return [ost, lat < 0 ? nord + 1e7 : nord];
}
function kachel(lat, lon) {
  let zone = Math.floor((lon + 180) / 6) + 1;
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) zone = 32; // (Norwegen)
  const band = 'CDEFGHJKLMNPQRSTUVWX'[Math.min(19, Math.floor((lat + 80) / 8))];
  const [ost, nord] = utm(lat, lon, zone);
  const spalte = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'][(zone - 1) % 3][Math.floor(ost / 1e5) - 1];
  const zeile = 'ABCDEFGHJKLMNPQRSTUV'[(Math.floor(nord / 1e5) + (zone % 2 ? 0 : 5)) % 20];
  return { ordner: `${zone}/${band}/${spalte}${zeile}`, ost, nord };
}

// --- Szenen ------------------------------------------------------------------------------------------------------------
const S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/';
async function hol(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.text();
      if (r.status === 404) return '';
    } catch (e) {
      if (i >= 3) throw e;
    }
    if (i >= 3) throw new Error(`${url}: keine Antwort`);
  }
}
const gewaehlt = new Map();
/** Die Szene mit den wenigsten Wolken und Lücken in einer Kachel. */
function szene(ordner, zeit, jahr, streng) {
  const wahl = `${ordner} ${jahr} ${zeit} ${streng}`;
  const [monate, tage] = [zeit.filter((z) => typeof z === 'number'), zeit.filter((z) => typeof z === 'string')];
  if (!gewaehlt.has(wahl)) {
    gewaehlt.set(wahl, (async () => {
      const namen = [];
      for (const m of monate) {
        const xml = await hol(`${S2}?list-type=2&prefix=sentinel-s2-l2a-cogs/${ordner}/${jahr}/${m}/&delimiter=/&max-keys=100`);
        for (const q of xml.matchAll(/<Prefix>(sentinel-s2-l2a-cogs\/[^<]*_\d{4}(\d{4})_\d+_L2A\/)<\/Prefix>/g)) {
          if (!tage.length || (q[2] >= tage[0] && q[2] <= tage[1])) namen.push(q[1]);
        }
      }
      const L = await Promise.all(namen.map(async (pfad) => {
        const id = pfad.split('/').at(-2);
        const { properties: p } = JSON.parse(await hol(`${S2}${pfad}${id}.json`));
        return { pfad, id, wolken: p['eo:cloud_cover'], leer: p['s2:nodata_pixel_percentage'], schnee: p['s2:snow_ice_percentage'] ?? 0 };
      }));
      const last = (q) => q.wolken + 0.4 * q.leer + (streng ? q.schnee : 0);
      return L.filter((q) => q.leer < 25).sort((a, b) => last(a) - last(b) || (a.id < b.id ? -1 : 1))[0] ?? null;
    })());
  }
  return gewaehlt.get(wahl);
}
/** Übersichtsstufe eines GeoTIFFs mit rund breite Bildpunkten: nur der Ausschnitt [x0, y0, x1, y1] (Anteile 0 … 1). */
async function lies(url, breite, aus) {
  const tiff = await fromUrl(url, { allowFullFile: false });
  let bild = null;
  for (let i = 0, n = await tiff.getImageCount(); i < n; i++) {
    const b = await tiff.getImage(i);
    if (!bild || Math.abs(b.getWidth() - breite) < Math.abs(bild.getWidth() - breite)) bild = b;
  }
  const [w, h] = [bild.getWidth(), bild.getHeight()];
  const window = aus.map((v, i) => Math.round(Math.min(1, Math.max(0, v)) * (i % 2 ? h : w)));
  if (window[2] - window[0] < 3 || window[3] - window[1] < 3) return null;
  return { window, voll: w, w: window[2] - window[0], h: window[3] - window[1], r: (await bild.readRasters({ window }))[0] };
}

/** Eine Stelle messen: { szene, wolken, n: Bildpunkte, summe: [Rot, Grün, Blau, Infrarot] } oder null. */
async function miss([lat, lon], zeit, jahr, streng) {
  const K = kachel(lat, lon);
  const s = await szene(K.ordner, zeit, jahr, streng);
  if (!s) return null;
  const x0 = Math.floor(K.ost / 1e5) * 1e5;
  const y0 = Math.ceil(K.nord / 1e5) * 1e5;
  const [u, v] = [(K.ost - x0) / SZENE, (y0 - K.nord) / SZENE];
  const aus = [Math.max(0, u - RAND), Math.max(0, v - RAND), Math.min(1, u + RAND), Math.min(1, v + RAND)];
  const [rot, gruen, blau, nir, scl] = await Promise.all(['B04', 'B03', 'B02', 'B08', 'SCL'].map((b) => lies(`${S2}${s.pfad}${b}.tif`, WEITE, aus)));
  // Bedeckung im selben Ausschnitt (auf 37 km sind Länge und Breite gleichmäßig genug)
  const ort = (px, py) => [
    lat + (y0 - (aus[1] + (py / rot.h) * (aus[3] - aus[1])) * SZENE - K.nord) / 110900,
    lon + (x0 + (aus[0] + (px / rot.w) * (aus[2] - aus[0])) * SZENE - K.ost) / (111320 * Math.cos(lat * RAD)),
  ];
  const la3 = Math.floor(lat / 3) * 3;
  const lo3 = Math.floor(lon / 3) * 3;
  const name = `${la3 < 0 ? 'S' : 'N'}${String(Math.abs(la3)).padStart(2, '0')}${lo3 < 0 ? 'W' : 'E'}${String(Math.abs(lo3)).padStart(3, '0')}`;
  const [nord, west] = ort(0, 0);
  const [sued, ost] = ort(rot.w, rot.h);
  const cover = await lies(`https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${name}_Map.tif`, 2250,
    [(west - lo3) / 3, (la3 + 3 - nord) / 3, (ost - lo3) / 3, (la3 + 3 - sued) / 3]);
  if (!cover) return null;
  const summe = [0, 0, 0, 0];
  let n = 0;
  for (let y = 0; y < rot.h; y++) {
    for (let x = 0; x < rot.w; x++) {
      const q = y * rot.w + x;
      const art = scl.r[Math.min(scl.h - 1, Math.floor((y / rot.h) * scl.h)) * scl.w + Math.min(scl.w - 1, Math.floor((x / rot.w) * scl.w))];
      if (art !== PFLANZEN && art !== ERDE) continue;
      const [la, lo] = ort(x + 0.5, y + 0.5);
      const cx = Math.floor(((lo - lo3) / 3) * cover.voll) - cover.window[0];
      const cy = Math.floor(((la3 + 3 - la) / 3) * cover.voll) - cover.window[1];
      if (cx < 0 || cy < 0 || cx >= cover.w || cy >= cover.h || !KLASSEN.has(cover.r[cy * cover.w + cx])) continue;
      if (streng && blau.r[q] > 0.9 * gruen.r[q]) continue; // (Dunst oder ein Hauch Schnee: Gras und Erde sind nie so blau)
      n++;
      [rot, gruen, blau, nir].forEach((B, i) => { summe[i] += B.r[q]; });
    }
  }
  return { szene: s.id, wolken: s.wolken, schnee: s.schnee, n, summe };
}

/** Wie trübe eine Messung ist: Wolken und Schnee in Prozent, zu wenige Bildpunkte zählen am meisten. */
const truebe = (w) => w.wolken + w.schnee + (w.n < GENUG ? 200 : 0);
/** Bricht die Leitung ab, bis zu drei weitere Versuche. Fehlt der Szene eine Datei, zählt sie nicht. */
async function nochmal(f, n = 3) {
  try {
    return await f();
  } catch (e) {
    if (!n) {
      console.log(String(e).slice(0, 120));
      return null;
    }
    await new Promise((weiter) => setTimeout(weiter, 1500));
    return nochmal(f, n - 1);
  }
}

const werte = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
const jobs = Object.entries(STELLEN).flatMap(([key, L]) => L.flatMap((p) => ZEITEN.map((z) => [key, p, z]))).filter(([key, p, z]) => werte[`${key} ${p} ${z}`] === undefined);
let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (i < jobs.length) {
    const [key, p, z] = jobs[i++];
    // Der Sommer ist der von 2021. Zu den anderen Zeiten gibt ein Jahr oft keinen klaren Tag ohne Schnee: dann auch die beiden davor
    const sommer = z[0] === (p[0] < 0 ? 1 : 7);
    let gut = null;
    for (const jahr of sommer ? [2021] : [2021, 2020, 2019]) {
      const w = await nochmal(() => miss(p, z, jahr, !sommer));
      if (w && (!gut || truebe(w) < truebe(gut))) gut = w;
      if (gut && truebe(gut) < 10) break;
    }
    werte[`${key} ${p} ${z}`] = gut;
    if (i % 25 === 0) {
      console.log(`${i} von ${jobs.length}`);
      writeFileSync(CACHE, JSON.stringify(werte));
    }
  }
}));
writeFileSync(CACHE, JSON.stringify(werte));

/** Tag des Jahres (1 bis 365) aus Monat und Tag. */
const tagVon = (md) => (Date.UTC(2021, +md.slice(0, 2) - 1, +md.slice(2)) - Date.UTC(2020, 11, 31)) / 864e5;
// Tag, Rot, Grün, Blau und Infrarot je Gegend und Zeit. Liegt den ganzen Winter Schnee (Norwegen, Finnland, Lappland), gibt es
// dann kaum einen Bildpunkt: Dort gilt der Boden gleich nach der Schmelze (FRUEHLING), am Tag in der Mitte der Zeit.
const mittel = (key, z) => {
  const S = [0, 0, 0, 0, 0];
  let n = 0;
  for (const p of STELLEN[key]) {
    const w = werte[`${key} ${p} ${z}`];
    if (!w) continue;
    n += w.n;
    [tagVon(w.szene.split('_')[2].slice(4)) * w.n, ...w.summe].forEach((v, k) => { S[k] += v; });
  }
  if (n < GENUG) return null;
  const [tag, ...farbe] = S.map((v) => Math.round(v / n));
  const [von, bis] = SPANNE[ZEITEN.indexOf(z)];
  return [Math.min(bis, Math.max(von, tag)), ...farbe];
};
const ERSATZ = new Map([[WINTER, 31], [MAERZ, 78], [ZEITEN[6], 335]]);
const zeilen = (eintrag) => {
  const L = [];
  let zeile = ' ';
  for (const key of Object.keys(STELLEN)) {
    const teil = ` ${key}: ${eintrag(key)},`;
    if (zeile.trim() && zeile.length + teil.length > 140) {
      L.push(zeile);
      zeile = ' ';
    }
    zeile += teil;
  }
  return [...L, zeile].join('\n');
};
const zahlen = (z) => `[${z.join(', ')}]`;
const sommerVon = (key) => (STELLEN[key][0][0] < 0 ? WINTER : HOCHSOMMER);
const nachgetragen = [];
const jahr = zeilen((key) => {
  const z = ZEITEN.map((q) => {
    const w = mittel(key, q);
    if (q === sommerVon(key)) return `[${w[0]}]`;
    if (w) return zahlen(w);
    if (!ERSATZ.has(q)) throw new Error(`${key} ${q}: nichts gemessen`);
    nachgetragen.push(`${key} ${q}`);
    return zahlen([ERSATZ.get(q), ...mittel(key, FRUEHLING).slice(1)]);
  });
  return `[${z.join(', ')}]`;
});
writeFileSync(join(HERE, '../../src/world/xxl/bodenfarbe-daten.js'), `// ERZEUGT von tools/map/bodenfarbe.mjs – nicht von Hand ändern. Farbe von Weide, Brache, Busch und kahler Erde je
// Gegend (gegend.js): Rückstrahlung in Zehntausendsteln für Rot, Grün, Blau und nahes Infrarot, gemittelt aus Szenen von
// Sentinel-2 (Contains modified Copernicus Sentinel data 2019–2021), ausgewählt mit ESA WorldCover 2021 (CC BY 4.0).
/** Im Juli und August 2021, am Kap im Januar und Februar. */
export const SOMMER = {
${zeilen((key) => zahlen(mittel(key, sommerVon(key)).slice(1)))}
};
/** Das ganze Jahr zu sieben Zeiten: davor der mittlere Tag des Jahres dieser Szenen. Nur ein Tag: dieselben Zahlen wie in SOMMER. */
export const JAHR = {
${jahr}
};
`);
const alle = Object.values(werte).filter(Boolean);
console.log(`${Object.keys(STELLEN).length} Gegenden aus ${alle.length} Messungen, im Mittel ${(alle.reduce((a, w) => a + w.wolken, 0) / alle.length).toFixed(1)} % Wolken je Szene; aus dem Frühling: ${nachgetragen.join('; ')}`);
