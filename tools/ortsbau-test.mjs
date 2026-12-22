// Bau der Wahrzeichen und Ortsbilder (Code-Audit 11, Runde 59, 22.12.2026): Die 354 Ortsbilder aus PR 302 und die 100
// älteren Wahrzeichen in Nah- und Fernform, ohne Grafikkarte (tools/lib/ebenen.mjs) aus der Sicht der Straße:
//   1. Es flimmert nichts: keine zwei verschieden hellen Flächen in derselben Ebene. An der Frauenkirche in Dresden lagen
//      dunkle Steine und Fenster gleich tief, in Amsterdam die Straße auf der Gracht, an Stufengiebeln Dach und Wand.
//   2. Man sieht durch nichts hindurch: Ringe, Helme und Dachplatten über Augenhöhe haben eine Unterseite. Strenger als
//      durchsicht-test: Hier zählt auch die fehlende Fläche, hinter der noch etwas steht.
//   3. Nichts hängt in der Luft: Segel, Säulen, Riegel, Seile und Fensterbänder berühren, was sie hält.
//   4. Die Uhr eines Torturms sitzt über dem Tor, nicht davor.
// node tools/ortsbau-test.mjs [Teil des Namens]      ZEIGE=1 nennt alle Werte über null
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';
import { flaechen, blick, schwebt } from './lib/ebenen.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { turm } = await import('../src/world/kit/ortsbild-bau.js');
const kit = createCityKit(W).landmarks;

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  fails++;
  console.log('FEHLER: ' + text);
};

// Augen im Rahmen des Wahrzeichens (Vorderkante z = 0): aus dem Wagen auf der Hauptstraße und vom Drohnenflug daneben.
// Krumme Werte, sonst liegen Kanten genau auf der Mitte eines Bildpunkts.
const NAH = [[44.3, 1.3, 24], [17.6, 1.3, 24], [0.4, 1.3, 24], [-18.7, 1.3, 24], [-44.6, 1.3, 24], [80.3, 3, 26], [-60.7, 3, 26]];
const FERN = [NAH[0], NAH[2], NAH[6]];
const FLIMMERN = 80; // Bildpunkte eines Bilds mit 1080 Zeilen (Stand 22.12.2026: höchstens 60, ein Raster ist bis 124)
const HOHL = 0.35; // Prozent der sichtbaren Fläche; was bleibt, ist die offene Unterkante der Traufbretter (b.gable)
const HOHL_MEHR = { passhuette: 0.8 }; // kleine Hütte mit großem Dach: dieselben Traufbretter
// Die Stiftsruine deckt ein Zeltdach, das an Seilen hängt (von der Straße nicht zu sehen). Die Lichter am Schaft des
// Rheinturms sitzen bis 40 cm vor seinen flachen Seiten. Die übrigen sind zu groß für die Zellen.
const LUFT = new Set(['stiftsruine', 'rheinturm']);
const ZELLEN = 4e5; // m³ des Kastens um ein älteres Wahrzeichen

const nur = process.argv[2];
const namen = kit.list('landmark').filter((n) => !nur || n.includes(nur));
for (const n of namen) {
  const neu = n.startsWith('platz-');
  for (const fern of [false, true]) {
    const geo = kit.geo(n, fern);
    const tris = flaechen(geo);
    const { w, d, h } = geo.info;
    const ziel = [0, h * 0.45, -d / 2];
    const wer = `${n} (${fern ? 'Fernform' : 'Nahform'})`;
    let flimmert = { flimmert: 0 };
    let hohl = 0;
    for (const o of fern ? FERN : NAH) {
      const fov = Math.min(100, (360 / Math.PI) * Math.atan(Math.hypot(w, h, d) / 2 / Math.hypot(o[0], o[1] - ziel[1], o[2] - ziel[2])));
      const b = blick(tris, o, ziel, fov, 200);
      if (b.flimmert > flimmert.flimmert) flimmert = b;
      if (b.hohl > 200) hohl = Math.max(hohl, (100 * b.hohl) / b.flaeche);
    }
    ok(flimmert.flimmert <= FLIMMERN, `${wer}: ${Math.round(flimmert.flimmert)} Bildpunkte flimmern, zwei Flächen in derselben Ebene bei ${flimmert.wo}`);
    ok(hohl <= (HOHL_MEHR[n] ?? HOHL), `${wer}: ${hohl.toFixed(2)} % der Fläche sind offen (Rückseite vorn, keine Unterseite oder Stirn)`);
    if (process.env.ZEIGE && (flimmert.flimmert || hohl > 0.1)) console.log(wer, Math.round(flimmert.flimmert), hohl.toFixed(2));
    if (fern || LUFT.has(n) || (!neu && w * h * d > ZELLEN)) continue;
    const s = schwebt(tris, neu ? 0.125 : 0.25);
    ok(s.gross <= (neu ? 0.3 : 0.6), `${wer}: ein Teil von ${s.gross.toFixed(1)} m hängt in der Luft bei ${s.wo}`);
  }
}

// Tortürme in den Maßen der Ortsbilder: Vorn glänzen nur Torbogen und Uhr, dazwischen liegt ein Streifen Wand.
const quelle = readFileSync(new URL('../src/world/kit/ortsbilder.js', import.meta.url), 'utf8');
const tore = new Set([...quelle.matchAll(/\btor\((\d[\d.]*), (\d[\d.]*)/g)].map((m) => m[1] + ' ' + m[2]));
ok(tore.size > 3, `nur ${tore.size} Tortürme gefunden`);
for (const t of tore) {
  const [w, h] = t.split(' ').map(Number);
  const b = new Bau({ lod: 0 });
  turm('tor', w, h, 0xffffff).bau(b);
  const vorn = flaechen({ gloss: b.G.geometry() }).filter((q) => q.n[2] > 0.5 && q.p[0][2] > -0.6).map((q) => q.p.map((e) => e[1])).map((y) => [Math.min(...y), Math.max(...y)]).sort((x, y) => x[0] - y[0]);
  let oben = -Infinity;
  let gruppen = 0;
  for (const [y0, y1] of vorn) {
    if (y0 > oben + 0.05) gruppen++;
    oben = Math.max(oben, y1);
  }
  ok(gruppen === 2, `Torturm ${w} × ${h} m: Uhr und Torbogen überdecken sich`);
}

console.log(`ortsbau-test: ${namen.length} Wahrzeichen und Ortsbilder, ${tore.size} Tortürme, ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
