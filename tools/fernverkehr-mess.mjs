// Nahform gegen Fernform des Verkehrs im wahren Bildmaßstab, am gebauten Spiel in Chromium (Ausbaustufe „Stylized 3D“,
// Paket B2, 11.12.2026). Ein Werkzeug für die Hand, nicht in der CI: Ein Lauf über alle neun Typen und zehn Blicke
// dauert sieben bis zehn Minuten. Was sich davon ohne Grafik rechnen lässt, prüft tools/fernverkehr-test.mjs in jedem
// Lauf.
//
// Jedes Fahrzeug steht einzeln --d Meter (200, die Schwelle FERN.ab aus src/models/vehicles.js) vor dem Wagen auf der
// Autobahn. Die Kamera holt es K-fach heran (K × K Abtastpunkte je wahrem Bildpunkt, K = 20, beim Sattelzug 10),
// danach wird auf den wahren Maßstab eines Bilds von --zeilen (1080) Zeilen bei 58° heruntergerechnet: das Mittel je
// Block, an vier Lagen des Rasters, je Zahl zählt die schlechteste. So zählt, was im Spiel im Bild ankommt, ohne das
// Rauschen der Kantenglättung. Ein Pkw ist dort rund 9 Bildpunkte breit (20,5 cm je Bildpunkt).
//
// Gemittelt wird im Licht der Welt, nicht in den fertigen Farben des Bildschirms: Das Spiel glättet seine Kanten im
// linearen Weltbild, erst die Bildkomposition macht daraus die Tonwerte (wahreBilder liest deshalb das lineare Bild,
// mittelt die Blöcke und schickt sie durch die Bildkomposition des Spiels). Schmale helle Stellen, ein Glanzlicht
// oder ein weißer Rand, wiegen dadurch so schwer wie im Spiel und deutlich schwerer als ihr Anteil an der Fläche.
//
// Je Blick drei Bilder: ohne Fahrzeug (für die Maske), Nahform, Fernform; mit --boden ein viertes, die Fernform mit dem
// Bodenschatten der Nahform (im Spiel hat sie keinen). Die Zahlen gelten über die Bildpunkte, die eine der beiden
// Formen deckt: mittlerer und größter Unterschied (von 255, der größte der drei Farbkanäle), Bildpunkte über 32 und
// der Unterschied der Helligkeit (fern minus nah).
//
// --ohne-versatz: Die aufgesetzten Teile der Nahform (Leuchten, Lippen, Grill, Kennzeichen) tragen seit Paket B2
// einen Tiefenversatz (AUF in src/models/vehicles.js), weil die Tiefe bei 200 m nur noch rund 1 cm auflöst und ohne
// ihn der Lack gewann. Der Schalter nimmt ihn für die Messung weg (nur hier in der Seite): die Nahform wie vor Paket
// B2. Am fertigen Stand (11.12.2026, weißer Lack, neun Typen, im Browser des Prüfrechners) lag die Nahform ohne ihn
// von hinten im Mittel einer Zelle bis 9,9 von 255 neben der Fernform, mit 37 Bildpunkten über 32, mit ihm bis 3,2
// und keinem; von vorn bis 12,4 mit 71 (34 davon am Sattelzug, dem der Grill fehlte), mit ihm bis 4,1 und 5.
// Was auch mit Versatz bleibt, ist das Flimmern der Felgen: Sie liegen mit dem Reifen in einem Netz.
// Seit Paket B7 sind Leuchten, Lippen und Grill Flächen des Bauplans (Lage statt Versatz); der Schalter nimmt den
// Versatz nur noch Kennzeichen und Blinkern.
//
// --glas N (bis Paket B7; seitdem sind die Scheiben Flächen des Bauplans und der Schalter ohne Wirkung): gibt den Scheiben der Nahform für die Messung einen Tiefenversatz von N Stufen (nur hier in der Seite; im
// Spiel tragen sie keinen). So am 11.12.2026 verworfen, mit --tiefe --nahform (weißer Lack, neun Typen, acht Blicke):
// ohne Versatz der Scheiben auf 150 m im Mittel 0,13 von 255 daneben, größter Bildpunkt 41, 3 Bildpunkte über 32, auf
// 200 m 0,28, 61 und 7; mit --glas 4 0,33, 70 und 32 und 0,57, 93 und 40. Besser war er in keiner Zelle, schlechter
// vor allem bei Transporter und Wohnmobil von vorn.
//
// --tiefe: eine andere Messung mit denselben Mitteln, für die Ferne (--d 300 bis 800; viel weiter voraus sieht man
// das Fahrzeug von der Messstelle aus nicht mehr, die Tabelle meldet solche Zellen als „nicht im Bild“). Dort löst
// die Tiefe des Bilds dicht hintereinander liegende Flächen nicht mehr auf (24 Bit ab der nahen Ebene 0,25 m: ein
// Schritt ist auf 600 m knapp 9 cm). Verglichen wird die Fernform mit sich selbst: einmal mit der Tiefe des Spiels,
// einmal mit hundertfach feinerer (nahe Ebene 25 m; im herangeholten Bild schneidet das nichts ab). Was sich
// unterscheidet, zeigt das Spiel auf dieser Entfernung anders, als die Form gebaut ist. Mit --nahform dasselbe für
// die Nahform; mit --ohne-versatz dazu steht sie im Bild, wie der Verkehr vor Paket B2 auf jede Entfernung stand (am
// 11.12.2026 gegen den Bau von main geprüft: auf 150, 200, 300 und 600 m in jeder Zelle dieselben Zahlen). Der
// Browser des Prüfrechners rechnet das Bild ohne Grafikkarte; eine Grafikkarte kann die Tiefe anders runden. Deshalb
// rechnet fernverkehr-test dazu ohne Grafik beide ungünstigen Fälle.
//
// Kennzeichen und die Plane des Sattelzugs folgen der Zufallsfolge des Spiels und damit der Liste --typen: Die Zahlen
// zweier Läufe sind nur bei gleicher Befehlszeile bis auf die letzte Stelle vergleichbar.
//
//   npm run build
//   node tools/fernverkehr-mess.mjs [--typen klein,lkw] [--ansichten sitz:0,drohne:30] [--d 200] [--zeilen 1080]
//     [--regen 0.8] [--brems] [--farbe 0x2b2e34] [--ohne-versatz] [--glas 4] [--boden] [--tiefe [--nahform]]
//     [--aus ORDNER] [--roh] [--docs ORDNER]
//
// Ansichten: Auge (sitz = am Fahrersitz, drohne = Außenkamera) und Drehung des Fahrzeugs um die Hochachse in Grad
// (0 = von hinten, 90 = von der Seite, 180 = von vorn). --farbe: Lack (einer aus COLORS in src/models/vehicles.js; das
// Wohnmobil ist immer weiß, beim Sattelzug gilt sie der Zugmaschine), sonst die Farbe des ersten Fahrzeugs im Vorrat.
// --brems: mit Bremslicht. --aus: je Typ ein Bogen ORDNER/<typ>.png (je Blick eine Zeile: nah | fern | [fern mit
// Boden |] Unterschied × 4; wahrer Maßstab, 16-fach vergrößert) und zahlen.json; --roh legt dazu die herangeholten
// Bilder ab. Am Ende eine Tabelle: mittel / größter / Bildpunkte über 32 je Typ und Blick.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { oeffne } from './lib/spielseite.mjs';

const arg = (name) => {
  const i = process.argv.indexOf('--' + name);
  return i < 0 ? null : process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true;
};
const TYPEN = String(arg('typen') || 'klein,kompakt,limo,kombi,suv,sport,transporter,wohnmobil,lkw').split(',');
const ANSICHTEN = String(arg('ansichten') || 'sitz:0,sitz:4,sitz:30,sitz:90,sitz:150,sitz:176,sitz:180,drohne:0,drohne:30,drohne:180')
  .split(',')
  .map((a) => a.split(':'))
  .map(([auge, grad]) => ({ auge, grad: Number(grad) }));
const D = Number(arg('d') || 200);
const ZEILEN = Number(arg('zeilen') || 1080);
const REGEN = Number(arg('regen') || 0);
const BREMS = !!arg('brems');
const FARBE = arg('farbe') ? Number(arg('farbe')) : null;
const OHNE_VERSATZ = !!arg('ohne-versatz');
// Tiefenversatz der Scheiben der Nahform in Stufen (null: wie gebaut, also keiner)
const GLAS = arg('glas') === null ? null : Number(arg('glas'));
const BODEN = !!arg('boden');
const TIEFE = !!arg('tiefe');
const NAHFORM = TIEFE && !!arg('nahform');
// nahe Ebene der Vergleichsaufnahme von --tiefe (m)
const NAHE = 25;
const AUS = typeof arg('aus') === 'string' ? arg('aus') : null;
const ROH = !!arg('roh') && !!AUS;
const DOCS = arg('docs') || undefined;
for (const a of ANSICHTEN) if (!['sitz', 'drohne'].includes(a.auge) || !Number.isFinite(a.grad)) throw new Error(`Ansicht „${a.auge}:${a.grad}“: sitz:Grad oder drohne:Grad`);

// Bild der Messkamera (Bildpunkte) und der Blickwinkel der Fahrt (halb, Grad), auf den der wahre Maßstab rechnet
const B = 960;
const H = 540;
const HALB = 29;
// so viele Bildpunkte ist ein Meter in D Metern Entfernung im wahren Bild
const JE_METER = ZEILEN / (2 * D * Math.tan((HALB * Math.PI) / 180));
// (bei --tiefe ist „nah“ die Vergleichsaufnahme mit genauer Tiefe, „fern“ dieselbe Form mit der Tiefe des Spiels;
// die Maske der Vergleichsaufnahme kommt aus einem leeren Bild mit derselben nahen Ebene)
const VARIANTEN = TIEFE ? ['leer', 'leerGenau', 'nah', 'fern'] : ['leer', 'nah', 'fern', ...(BODEN ? ['boden'] : [])];
if (TIEFE && BODEN) throw new Error('--tiefe und --boden schließen sich aus');

if (AUS) mkdirSync(AUS, { recursive: true });
const t0 = Date.now();
const log = (...a) => console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s `, ...a);

/** Mittel je Block von K × K Bildpunkten, das Raster um (ox, oy) verschoben: { w, h, data: Float32 RGB }. */
function wahr(b, K, ox, oy) {
  const w = Math.floor((b.w - ox) / K);
  const h = Math.floor((b.h - oy) / K);
  const out = new Float32Array(w * h * 3);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let r = 0;
      let g = 0;
      let bl = 0;
      for (let y = 0; y < K; y++) {
        let a = ((oy + j * K + y) * b.w + ox + i * K) * 4;
        for (let x = 0; x < K; x++, a += 4) {
          r += b.data[a];
          g += b.data[a + 1];
          bl += b.data[a + 2];
        }
      }
      const o = (j * w + i) * 3;
      out[o] = r / (K * K);
      out[o + 1] = g / (K * K);
      out[o + 2] = bl / (K * K);
    }
  }
  return { w, h, data: out };
}
const dmax = (a, b, o) => Math.max(Math.abs(a[o] - b[o]), Math.abs(a[o + 1] - b[o + 1]), Math.abs(a[o + 2] - b[o + 2]));
const hell = (a, o) => 0.2126 * a[o] + 0.7152 * a[o + 1] + 0.0722 * a[o + 2];
// ab diesem Unterschied zum leeren Bild gehört ein Bildpunkt zum Fahrzeug (von 255)
const MASKE = 2;

/** Die vier Lagen des Rasters der wahren Bildpunkte im herangeholten Bild (Versatz in dessen Bildpunkten). */
const lagen = (K) => [[0, 0], [K / 2, 0], [0, K / 2], [K / 2, K / 2]];

/**
 * Nahform gegen eine andere Variante im wahren Maßstab; je Zahl die schlechteste der vier Rasterlagen. leer, nah, x:
 * je Rasterlage ein Bild (wahreBilder); leerNah: das leere Bild zur Maske von nah, wenn es ein eigenes gibt.
 */
function vergleich(leer, nah, x, K, leerNah = leer) {
  const R = { pixel: 0, mittel: 0, max: 0, ueber8: 0, ueber16: 0, ueber32: 0, hell: 0 };
  for (const [k, [ox, oy]] of lagen(K).entries()) {
    const L = wahr(leer[k], K, ox, oy);
    const LN = leerNah === leer ? L : wahr(leerNah[k], K, ox, oy);
    const N = wahr(nah[k], K, ox, oy);
    const X = wahr(x[k], K, ox, oy);
    let n = 0;
    let sum = 0;
    let max = 0;
    let u8 = 0;
    let u16 = 0;
    let u32 = 0;
    let dh = 0;
    for (let o = 0; o < L.data.length; o += 3) {
      if (dmax(LN.data, N.data, o) <= MASKE && dmax(L.data, X.data, o) <= MASKE) continue;
      n++;
      const d = dmax(N.data, X.data, o);
      sum += d;
      if (d > max) max = d;
      if (d > 8) u8++;
      if (d > 16) u16++;
      if (d > 32) u32++;
      dh += hell(X.data, o) - hell(N.data, o);
    }
    R.pixel = Math.max(R.pixel, n);
    R.mittel = Math.max(R.mittel, n ? sum / n : 0);
    R.max = Math.max(R.max, max);
    R.ueber8 = Math.max(R.ueber8, u8);
    R.ueber16 = Math.max(R.ueber16, u16);
    R.ueber32 = Math.max(R.ueber32, u32);
    if (Math.abs(n ? dh / n : 0) > Math.abs(R.hell)) R.hell = n ? dh / n : 0;
  }
  for (const k of ['mittel', 'max', 'hell']) R[k] = +R[k].toFixed(1);
  return R;
}

/** Bogen eines Typs: je Blick eine Zeile nah | fern | [fern mit Boden |] Unterschied × 4, wahrer Maßstab, Z-fach vergrößert. */
function bogen(zeilen, K, Z) {
  const spalten = BODEN ? 4 : 3;
  const teile = zeilen.map((b) => {
    const [L, LN, N, F, G] = [b.leer, b.leerGenau || b.leer, b.nah, b.fern, b.boden].map((x) => x && wahr(x[0], K, 0, 0));
    // Ausschnitt um das Fahrzeug (beide Formen), mit zwei Bildpunkten Rand
    let x0 = N.w;
    let x1 = 0;
    let y0 = N.h;
    let y1 = 0;
    for (let j = 0; j < N.h; j++) {
      for (let i = 0; i < N.w; i++) {
        const o = (j * N.w + i) * 3;
        if (dmax(LN.data, N.data, o) <= MASKE && dmax(L.data, F.data, o) <= MASKE) continue;
        x0 = Math.min(x0, i);
        x1 = Math.max(x1, i);
        y0 = Math.min(y0, j);
        y1 = Math.max(y1, j);
      }
    }
    if (x1 < x0) [x0, x1, y0, y1] = [0, 3, 0, 3];
    return { N, F, G, x0: Math.max(0, x0 - 2), x1: Math.min(N.w - 1, x1 + 2), y0: Math.max(0, y0 - 2), y1: Math.min(N.h - 1, y1 + 2) };
  });
  const cw = Math.max(...teile.map((t) => t.x1 - t.x0 + 1));
  const W = (cw * spalten + spalten - 1) * Z;
  const Ht = teile.reduce((a, t) => a + (t.y1 - t.y0 + 2) * Z, 0);
  const o = new PNG({ width: W, height: Ht });
  o.data.fill(255);
  let yy = 0;
  for (const t of teile) {
    const h = t.y1 - t.y0 + 1;
    const quellen = [t.N, t.F, ...(BODEN ? [t.G] : []), null];
    for (let j = 0; j < h * Z; j++) {
      for (let sp = 0; sp < spalten; sp++) {
        for (let i = 0; i < (t.x1 - t.x0 + 1) * Z; i++) {
          const src = ((t.y0 + Math.floor(j / Z)) * t.N.w + t.x0 + Math.floor(i / Z)) * 3;
          const d = ((yy + j) * W + sp * (cw + 1) * Z + i) * 4;
          const q = quellen[sp];
          const v = q ? null : Math.min(255, 4 * dmax(t.N.data, t.F.data, src));
          for (let k = 0; k < 3; k++) o.data[d + k] = Math.round(q ? q.data[src + k] : v);
          o.data[d + 3] = 255;
        }
      }
    }
    yy += (h + 1) * Z;
  }
  return PNG.sync.write(o);
}

/** Ein Bild der Seite (PNG als Daten-URL) als { w, h, data }. */
function lies(url) {
  const png = PNG.sync.read(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  return { w: png.width, h: png.height, data: png.data };
}

/**
 * In der Seite: den Stand zeichnen und das Bild der Welt je Rasterlage auf den wahren Maßstab herunterrechnen, und
 * zwar im Licht der Welt, wie es die Kantenglättung des Spiels tut. Das Spiel zeichnet die Welt in ein lineares Bild
 * (src/main.js worldRT: je Bildpunkt 4 Abtastpunkte, linear gemittelt), erst die Bildkomposition (src/fx/windshield.js
 * createCompositeMaterial) macht daraus die Farben des Bildschirms (Tonwerte, Farbraum). Deshalb: das lineare Bild
 * lesen, die Blöcke von K × K Punkten mitteln und das Ergebnis durch die Bildkomposition des Spiels selbst schicken.
 * Gibt je Rasterlage ein Bild zurück (PNG als Daten-URL, jeder Block trägt darin eine Farbe), mit roh dazu das
 * herangeholte Bild, wie es das Spiel zeigt; oder fehler.
 */
function wahreBilder([K, lagen, roh]) {
  const R = __MA.renderer;
  const leinwand = R.domElement;
  let M = window.__messWelt;
  if (!M) {
    // Weltbild und Bildkomposition finden: Die Komposition ist die letzte Zeichnung eines Bilds (auf die Leinwand,
    // ihr Material liest tScene), die Welt die Zeichnung in das Bild, das tScene zeigt
    const rufe = [];
    const zeichne = R.render;
    R.render = function (szene, kamera) {
      rufe.push({ szene, kamera, ziel: R.getRenderTarget() });
      return zeichne.call(this, szene, kamera);
    };
    try {
      __MA.redraw();
    } finally {
      R.render = zeichne;
    }
    const komp = rufe[rufe.length - 1];
    let mat = null;
    if (komp && !komp.ziel) {
      komp.szene.traverse((o) => {
        if (o.material && o.material.uniforms && o.material.uniforms.tScene) mat = o.material;
      });
    }
    const welt = mat && rufe.find((r) => r.ziel && r.ziel.texture === mat.uniforms.tScene.value);
    if (!welt) return { fehler: 'Weltbild und Bildkomposition des Spiels nicht gefunden (src/main/bild.js renderWorld hat sich geändert)' };
    const ziel = welt.ziel;
    if (ziel.width !== leinwand.width || ziel.height !== leinwand.height) return { fehler: `Das Weltbild (${ziel.width} × ${ziel.height}) ist nicht so groß wie die Leinwand (${leinwand.width} × ${leinwand.height})` };
    // die Komposition noch einmal allein: Sie muss das Bild des Spiels Punkt für Punkt wiedergeben
    const spiel = leinwand.toDataURL('image/png');
    R.setRenderTarget(null);
    R.render(komp.szene, komp.kamera);
    if (leinwand.toDataURL('image/png') !== spiel) return { fehler: 'Die Bildkomposition allein gibt das Bild des Spiels nicht wieder (nach ihr zeichnet noch etwas, oder sie hängt am Bild davor)' };
    // Textur für die gemittelten Blöcke: Gleitkomma, ohne Glättung (die Konstanten sind THREE.FloatType und
    // THREE.NearestFilter; die Seite hat THREE nicht als Namen)
    const tex = new ziel.texture.constructor();
    tex.isDataTexture = true;
    tex.image = { data: new Float32Array(ziel.width * ziel.height * 4), width: ziel.width, height: ziel.height };
    tex.format = ziel.texture.format;
    tex.type = 1015;
    tex.minFilter = tex.magFilter = 1003;
    tex.generateMipmaps = false;
    tex.flipY = false;
    tex.colorSpace = ziel.texture.colorSpace;
    // halbe Gleitkommazahlen (so liegt das Weltbild vor) → Zahl
    const halb = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) {
      const e = (i >> 10) & 31;
      const f = i & 1023;
      halb[i] = (i >> 15 ? -1 : 1) * (e === 0 ? f * 2 ** -24 : e === 31 ? 65504 : (1 + f / 1024) * 2 ** (e - 15));
    }
    M = window.__messWelt = { ziel, szene: komp.szene, kamera: komp.kamera, mat, tex, halb, roh16: new Uint16Array(ziel.width * ziel.height * 4), lin: new Float32Array(ziel.width * ziel.height * 4) };
  }
  __MA.redraw();
  const out = { lagen: [], roh: roh ? leinwand.toDataURL('image/png') : null };
  const w = M.ziel.width;
  const h = M.ziel.height;
  // das lineare Weltbild (Zeilen von unten, wie die Grafikkarte sie hält)
  M.roh16.fill(0);
  R.readRenderTargetPixels(M.ziel, 0, 0, w, h, M.roh16);
  let summe = 0;
  for (let i = 0; i < M.roh16.length; i++) summe += M.lin[i] = M.halb[M.roh16[i]];
  if (!(summe > 0)) return { fehler: 'Das Weltbild ließ sich nicht lesen (readRenderTargetPixels)' };
  const E = M.tex.image.data;
  const welt = M.mat.uniforms.tScene.value;
  try {
    for (const [ox, oy] of lagen) {
      E.set(M.lin);
      const bw = Math.floor((w - ox) / K);
      const bh = Math.floor((h - oy) / K);
      for (let j = 0; j < bh; j++) {
        // (Zeile r des Bilds von oben liegt in Zeile h − 1 − r der Grafikkarte)
        const y0 = h - 1 - oy - j * K;
        for (let i = 0; i < bw; i++) {
          const x0 = ox + i * K;
          let r = 0;
          let g = 0;
          let b = 0;
          for (let y = 0; y < K; y++) {
            let a = ((y0 - y) * w + x0) * 4;
            for (let x = 0; x < K; x++, a += 4) {
              r += M.lin[a];
              g += M.lin[a + 1];
              b += M.lin[a + 2];
            }
          }
          r /= K * K;
          g /= K * K;
          b /= K * K;
          for (let y = 0; y < K; y++) {
            let a = ((y0 - y) * w + x0) * 4;
            for (let x = 0; x < K; x++, a += 4) {
              E[a] = r;
              E[a + 1] = g;
              E[a + 2] = b;
            }
          }
        }
      }
      M.tex.needsUpdate = true;
      M.mat.uniforms.tScene.value = M.tex;
      R.setRenderTarget(null);
      R.render(M.szene, M.kamera);
      out.lagen.push(leinwand.toDataURL('image/png'));
    }
  } finally {
    M.mat.uniforms.tScene.value = welt;
  }
  return out;
}

const s = await oeffne({ docs: DOCS, breite: B, hoehe: H, keim: 3 });
await s.stelle({ zu: 'ab', sicht: 'drone', regen: REGEN });
await s.schritt(1);
// Auge der Außenkamera und Ort des Wagens: Von dort schaut die Messkamera, das Spiel läuft nicht weiter
const basis = await s.ev(() => ({ drohne: __MA.camera.position.toArray(), wagen: __MA.tesla.root.position.toArray() }));
log(`Autobahn, Fahrzeug ${D} m voraus, wahres Bild ${ZEILEN} Zeilen (${(1 / JE_METER).toFixed(3)} m je Bildpunkt)${REGEN ? `, Regen ${REGEN}` : ''}${BREMS ? ', Bremslicht' : ''}${OHNE_VERSATZ ? ', Nahform ohne Tiefenversatz' : ''}${GLAS !== null ? `, Scheiben der Nahform ${GLAS} Stufen zurück` : ''}${TIEFE ? `, ${NAHFORM ? 'Nahform' : 'Fernform'} mit genauer Tiefe gegen die des Spiels` : ''}`);

const alle = {};
for (const typ of TYPEN) {
  const F = await s.ev(([typ, D, brems, farbe, ohneVersatz, glas]) => {
    const T = __MA.traffic;
    T.reset();
    const liste = T.pool.get(typ) || [];
    T.pool.set(typ, liste);
    if (farbe !== null) {
      // Der Verkehr würfelt den Lack beim Bau: ein Fahrzeug in der gewünschten Farbe bauen und im Vorrat nach vorn
      // stellen, spawn nimmt das erste freie
      let v = liste.find((x) => x.farbe === farbe);
      if (!v) {
        let muster = null;
        for (const l of T.pool.values()) muster ??= l[0];
        if (!muster) T.releaseVehicle((muster = T.acquire(typ)));
        v = new muster.constructor(typ, { color: farbe });
        v.group.visible = false;
        T.group.add(v.group);
      }
      const i = liste.indexOf(v);
      if (i >= 0) liste.splice(i, 1);
      liste.unshift(v);
    }
    // (Lastwagen setzt der Verkehr nur auf die beiden rechten Spuren, sonst würfelt er eine)
    const c = T.spawn(__MA.game.player.s + D, typ === 'lkw' ? 2 : 1, { kind: typ, speed: 30 });
    c.born = -1e9;
    if (brems) {
      c.brake = true;
      c.v.setBrake(true);
    }
    T.place(c, __MA.game.player.s);
    // Die Form wählt hier das Werkzeug, nicht das Spiel (Vehicle.formNach, je Bild von Traffic.formen gerufen): Mit dem
    // Zoom der Messkamera läge die Schwelle weit hinter dem Fahrzeug
    c.v.formNach = () => {};
    // (die Materialien teilen sich alle Fahrzeuge der Seite: Der Schalter gilt dann für den ganzen Lauf)
    if (ohneVersatz) for (const o of [c.v.blinkL, c.v.blinkR, c.v.plate]) if (o) for (const m of [].concat(o.material)) m.polygonOffset = false;
    if (glas !== null && c.v.glass) {
      c.v.glass.material.polygonOffset = glas !== 0;
      c.v.glass.material.polygonOffsetUnits = glas;
    }
    window.__mess = c;
    return { fern: !!c.v.fern, laenge: c.v.length, hoehe: c.v.height, farbe: c.v.farbe !== undefined ? '0x' + c.v.farbe.toString(16).padStart(6, '0') : '' };
  }, [typ, D, BREMS, FARBE, OHNE_VERSATZ, GLAS]);
  if (!F.fern) {
    log(`${typ}: hat keine Fernform, übersprungen`);
    continue;
  }
  // K-fach heranholen: so weit, dass das Fahrzeug auch von der Seite ins Bild passt, höchstens 20-fach (gerade Zahl)
  const K = Math.max(2, Math.min(20, 2 * Math.floor((0.85 * B) / (F.laenge * JE_METER) / 2)));
  log(`${typ}: Lack ${F.farbe}, ${K}-fach herangeholt`);
  const zeilen = [];
  const zahlen = {};
  for (const { auge, grad } of ANSICHTEN) {
    const d = await s.ev(([auge, grad, basis, hoehe, tan]) => {
      const c = window.__mess;
      // (rotateY über 90° hinaus hinterlässt in rotation x = z = π; place setzt nur y, das Fahrzeug bliebe gewendet)
      c.v.group.rotation.set(0, 0, 0);
      __MA.traffic.place(c, __MA.game.player.s);
      c.v.group.rotateY((grad * Math.PI) / 180);
      c.v.group.updateMatrixWorld(true);
      const cam = __MA.camera;
      // am Sitz ohne den eigenen Wagen: Die Messkamera säße sonst in seinem Dach
      __MA.tesla.root.visible = auge !== 'sitz';
      if (auge === 'sitz') cam.position.set(basis.wagen[0], basis.wagen[1] + 1.2, basis.wagen[2]);
      else cam.position.fromArray(basis.drohne);
      const p = c.v.group.position;
      cam.fov = (2 * Math.atan(tan) * 180) / Math.PI;
      cam.updateProjectionMatrix();
      cam.lookAt(p.x, p.y + hoehe / 2, p.z);
      cam.updateMatrixWorld();
      return Math.hypot(p.x - cam.position.x, p.z - cam.position.z);
    }, [auge, grad, basis, F.hoehe, (H * Math.tan((HALB * Math.PI) / 180)) / (ZEILEN * K)]);
    const bilder = {};
    for (const v of VARIANTEN) {
      await s.ev(([v, tiefe, nahform, nahe]) => {
        const c = window.__mess;
        c.v.group.visible = !v.startsWith('leer');
        if (tiefe) {
          c.v.setFern(!nahform);
          const cam = __MA.camera;
          window.__nahe ??= cam.near;
          cam.near = v === 'nah' || v === 'leerGenau' ? nahe : window.__nahe;
          cam.updateProjectionMatrix();
        } else {
          c.v.setFern(v !== 'nah');
          if (v === 'boden') c.v.ground.visible = true;
        }
      }, [v, TIEFE, NAHFORM, NAHE]);
      const b = await s.ev(wahreBilder, [K, lagen(K), ROH && v !== 'leer']);
      if (b.fehler) throw new Error(b.fehler);
      bilder[v] = b.lagen.map(lies);
      if (b.roh) writeFileSync(join(AUS, `roh-${typ}-${auge}-${grad}-${v}.png`), Buffer.from(b.roh.slice(b.roh.indexOf(',') + 1), 'base64'));
    }
    // (zurück in die Nahform: setFern zeigt dabei auch den Bodenschatten wieder)
    await s.ev(() => window.__mess.v.setFern(false));
    const name = `${auge}:${grad}`;
    zahlen[name] = { d: Math.round(d), fern: vergleich(bilder.leer, bilder.nah, bilder.fern, K, bilder.leerGenau) };
    if (BODEN) zahlen[name].boden = vergleich(bilder.leer, bilder.nah, bilder.boden, K);
    zeilen.push(bilder);
    log(`${typ} ${name}`.padEnd(24), JSON.stringify(zahlen[name]));
  }
  await s.ev(() => {
    const c = window.__mess;
    delete c.v.formNach;
    c.v.formNeu = true;
    c.v.group.visible = true;
    if (window.__nahe) {
      __MA.camera.near = window.__nahe;
      __MA.camera.updateProjectionMatrix();
    }
  });
  alle[typ] = zahlen;
  if (AUS) {
    writeFileSync(join(AUS, `${typ}.png`), bogen(zeilen, K, 16));
    writeFileSync(join(AUS, 'zahlen.json'), JSON.stringify({ d: D, zeilen: ZEILEN, regen: REGEN, brems: BREMS, farbe: FARBE, ohneVersatz: OHNE_VERSATZ, glas: GLAS, tiefe: TIEFE, nahform: NAHFORM, typen: alle }, null, 1));
  }
}
const fehler = s.fehler.slice();
await s.zu();

// Tabelle: mittel / größter / Bildpunkte über 32, darunter je Blick der schlechteste Typ
const namen = ANSICHTEN.map((a) => `${a.auge}:${a.grad}`);
// (pixel 0: Keine der beiden Formen deckt einen Bildpunkt, das Fahrzeug ist von dieser Stelle aus auf diese Entfernung
// nicht zu sehen. Die Zelle sagt dann nichts, auch nicht „kein Unterschied“)
const zelle = (r) => (r ? (r.pixel === 0 ? 'nicht im Bild' : `${r.mittel} / ${r.max} / ${r.ueber32}`) : '–').padEnd(18);
for (const variante of BODEN ? ['fern', 'boden'] : ['fern']) {
  console.log(`\n${TIEFE ? `${NAHFORM ? 'Nahform' : 'Fernform'} auf ${D} m, genaue Tiefe gegen die Tiefe des Spiels` : `Nah gegen ${variante === 'fern' ? 'fern' : 'fern mit Bodenschatten'}`}: mittel / größter (von 255) / Bildpunkte über 32`);
  console.log(''.padEnd(15) + namen.map((n) => n.padEnd(18)).join(''));
  for (const [typ, Z] of Object.entries(alle)) console.log(typ.padEnd(15) + namen.map((n) => zelle(Z[n]?.[variante])).join(''));
  const schlecht = (n) => {
    const r = { pixel: 0, mittel: 0, max: 0, ueber32: 0 };
    for (const Z of Object.values(alle)) for (const k of Object.keys(r)) r[k] = Math.max(r[k], Z[n]?.[variante]?.[k] ?? 0);
    return r;
  };
  if (Object.keys(alle).length > 1) console.log('schlechtester'.padEnd(15) + namen.map((n) => zelle(schlecht(n))).join(''));
}
const leer = Object.entries(alle).flatMap(([typ, Z]) => namen.filter((n) => Z[n]?.fern.pixel === 0).map((n) => `${typ} ${n}`));
if (leer.length) console.log(`\nNicht im Bild (von dieser Stelle aus auf ${D} m nicht zu sehen, diese Zellen sagen nichts): ${leer.join(', ')}`);
if (AUS) console.log(`\nBögen und zahlen.json: ${AUS}`);
if (fehler.length) {
  console.log(`\nFehler der Seite:\n  ${fehler.slice(0, 8).join('\n  ')}`);
  process.exit(1);
}
