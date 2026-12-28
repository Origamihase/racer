// Bau der Wahrzeichen und Ortsbilder (Code-Audit 11, Runde 59, 22.12.2026): Die 354 Ortsbilder aus PR 302 und die 100
// älteren Wahrzeichen in Nah- und Fernform, ohne Grafikkarte (tools/lib/ebenen.mjs) aus der Sicht der Straße:
//   1. Es flimmert nichts: keine zwei verschieden hellen Flächen in derselben Ebene. An der Frauenkirche in Dresden lagen
//      dunkle Steine und Fenster gleich tief, in Amsterdam die Straße auf der Gracht, an Stufengiebeln Dach und Wand.
//   2. Man sieht durch nichts hindurch: Ringe, Helme und Dachplatten über Augenhöhe haben eine Unterseite. Strenger als
//      durchsicht-test: Hier zählt auch die fehlende Fläche, hinter der noch etwas steht.
//   3. Nichts hängt in der Luft: Segel, Säulen, Riegel, Seile und Fensterbänder berühren, was sie hält.
//      Dasselbe an Häusern, Straßenmöbeln, Rastanlagen und Terminals (Runde 60): Am Rathaus hingen die Fenster des
//      Dachreiters 5 m vor ihm, der Schlepper der Containerzüge hatte keine Räder.
//   4. Die Uhr eines Torturms sitzt über dem Tor, nicht davor.
//   5. Runde 60: An den Häusern der Orte liegen keine zwei verschieden hellen Böden in derselben Ebene, und eine Öffnung,
//      die bis zum Fuß der Wand reicht, hat keine Schwelle (am Rathaus lagen drei davon in der Ebene des Sockels).
//   6. Runde 62: Auch an Straßenmöbeln, Rastanlagen, Terminals und Menschen flimmert ringsum nichts, und geparkte Autos
//      sind dicht (am Ladepark lagen Rasen und Verteilerkasten hinten in einer Ebene, das Surfbrett hatte unten keine Fläche,
//      über den Rädern sah man durch das Blech). An den Häusern ist aus dem Wagen nichts offen, was breiter als ein Strich ist
//      (den Markisen fehlten die Wangen, der Dachreiter des Rathauses schwebte über der Schräge).
//   7. Runde 62: Kein Dreieck eines Wahrzeichens kehrt seinen Normalen den Rücken (durch die Flanke des Tafelbergs sah man den
//      Himmel). Am Straßenrand und an den Brunnen hängt auch nichts Kleines in der Luft (die Armlehnen der Parkbank, der Eimer
//      des Ziehbrunnens), auch nicht an den Brunnenfiguren, und kein Rohr endet offen neben dem, was es halten soll (die
//      Schutzbügel der Straßenbäume).
// node tools/ortsbau-test.mjs [Teil des Namens]      ZEIGE=1 nennt alle Werte über null
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';
import { flaechen, blick, schwebt, verkehrt, freieEnden } from './lib/ebenen.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { turm } = await import('../src/world/kit/ortsbild-bau.js');
const { FIGURES, placeFigure } = await import('../src/world/kit/brunnenfiguren.js');
// (geparkte Autos, Lkw und die Wagen auf dem Autozug zeichnet der Ort gemeinsam: hier gehören sie zu ihrem Baustein)
const { dieWagen, mitWagen } = await import('./lib/stehwagen.mjs');
const city = createCityKit(W);
const kit = city.landmarks;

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
    const falsch = verkehrt(geo);
    ok(!falsch.m2, `${wer}: ${Math.round(falsch.m2)} m² zeigen ihre Rückseite nach außen bei ${falsch.wo}`);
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

// Häuser der Orte aus dem Wagen und vom Drohnenflug, von vorn und beiden Seiten. Alle Baustile (@) prüft fassaden-test aus
// dem Wagen (Runde 61). parkingGarage steht in keinem Ort.
const haeuser = city.town.list().filter((n) => !n.includes('@') && n !== 'parkingGarage' && (!nur || n.includes(nur)));
for (const n of haeuser) for (const fern of [false, true]) {
  const geo = city.town.geo(n, fern);
  const tris = flaechen(geo);
  const { w, d, h } = geo.info;
  const r = Math.hypot(w, d, Math.min(h, 12)) / 2;
  const weit = Math.max(6, r * 1.4 + 3);
  let b = { flimmert: 0 };
  let offen = { kern: 0 };
  for (const y of [1.3, 3.3, 5.4]) for (const grad of [8, 38, 331]) {
    const a = (grad * Math.PI) / 180;
    const o = [Math.sin(a) * weit, y, -d / 2 + Math.cos(a) * weit];
    const c = blick(tris, o, [0, Math.min(h * 0.6, 3), -d / 2], Math.min(90, (360 / Math.PI) * Math.atan((r * 1.05) / weit)), 320);
    if (c.flimmert > b.flimmert) b = c;
    if (c.kern > offen.kern) offen = c;
  }
  // (der Fernform fehlt unter Dachkanten die Untersicht, das sieht aus ihrer Entfernung niemand)
  if (!fern) ok(offen.kern <= 60, `${n}: ${Math.round(offen.kern)} Bildpunkte sind offen (Rückseite vorn, breiter als ein Strich) bei ${offen.wokern}`);
  ok(b.flimmert <= 20, `${n} (${fern ? 'Fernform' : 'Nahform'}): ${Math.round(b.flimmert)} Bildpunkte flimmern, zwei Flächen in derselben Ebene bei ${b.wo}`);
}
// Alles Übrige am Straßenrand von allen Seiten. UNBENUTZT steht in keinem Ort.
const UNBENUTZT = new Set(['chargeCanopy', 'recycling']);
let ringsum = 0;
for (const k of ['street', 'rest', 'terminal', 'people']) for (const n of city[k].list()) {
  if ((nur && !n.includes(nur)) || UNBENUTZT.has(n)) continue;
  for (const fern of city[k].info(n).far ? [false, true] : [false]) {
    const tris = city[k].geo(n, fern) ? mitWagen(city[k], n, fern) : [];
    if (!tris.length) continue; // Bausteine, die es nur als fertige Gruppe gibt
    const lo = [0, 1, 2].map((j) => tris.reduce((m, t) => Math.min(m, t.p[0][j], t.p[1][j], t.p[2][j]), 1e9));
    const hi = [0, 1, 2].map((j) => tris.reduce((m, t) => Math.max(m, t.p[0][j], t.p[1][j], t.p[2][j]), -1e9));
    const ziel = [(lo[0] + hi[0]) / 2 + 0.003, Math.min((lo[1] + hi[1]) / 2, 4) + 0.005, (lo[2] + hi[2]) / 2 + 0.007];
    const r = Math.hypot(hi[0] - lo[0], hi[2] - lo[2], Math.min(hi[1] - lo[1], 12)) / 2;
    const weit = Math.max(fern ? 60 : 3.5, r * 1.4 + 2.5);
    const fov = Math.min(95, (360 / Math.PI) * Math.atan((r * 1.05) / weit));
    let b = { flimmert: 0 };
    let offen = 0;
    for (const y of [1.3, 3.3]) for (let grad = 8; grad < 360; grad += 45) {
      const a = (grad * Math.PI) / 180;
      const c = blick(tris, [ziel[0] + Math.sin(a) * weit + 0.01, y + 0.007, ziel[2] + Math.cos(a) * weit + 0.01], ziel, fov, 160);
      if (c.flimmert > b.flimmert) b = c;
      if (y < 2) offen = Math.max(offen, (100 * c.hohl) / c.flaeche);
    }
    ringsum++;
    const wer = `${n} (${fern ? 'Fernform' : 'Nahform'})`;
    // Bäume: Wo zwei Stücke des Stamms aneinanderstoßen, zählt die Suche eine Reihe Bildpunkte
    ok(b.flimmert <= (n.startsWith('tree') ? 100 : 20), `${wer}: ${Math.round(b.flimmert)} Bildpunkte flimmern, zwei Flächen in derselben Ebene bei ${b.wo}`);
    // (Leuchten und Zierteile stehen seit dem 23.12.2026 fünf bis acht Millimeter vor dem Blech und ragen am Umriss darüber
    // hinaus, das sind bis zu acht einzelne Bildpunkte, 0,15 %. Das Surfbrett ohne Unterseite kam auf 0,43 bis 1,17 %.)
    if (n.startsWith('car') && !fern) ok(offen <= 0.2, `${wer}: ${offen.toFixed(2)} % der Fläche sind offen (man sieht durch das Blech)`);
  }
}

// Hineingeschaut, von der Fahrbahn aus (Runde 62, R62-L9): in der Frachthalle hinauf in die Regale (den Containern fehlte
// der Boden), beim Frachtflugzeug schräg von vorn in den offenen Bug und in die Triebwerke (durch ihre Haut sah man in die
// Landschaft) und auf den Fuß der Laterne (um den Mast stand er 1 cm offen).
const HINEIN = [
  ['terminal', 'frachthalle', [3, 1.3, -3], [17, 7, -14], 60],
  ['terminal', 'frachthalle', [3, 1.3, -3], [-17, 7, -14], 60],
  ['terminal', 'frachthalle', [-1, 1.3, -20], [17, 6, -34], 60],
  ['terminal', 'frachtflugzeug', [12, 1.3, 16], [0, 6, -4], 40],
  ['terminal', 'frachtflugzeug', [-30, 1.3, 20], [0, 6, -4], 20],
  ['terminal', 'frachtflugzeug', [14, 1.3, -10], [10, 2.6, -26], 12],
  ['terminal', 'frachtflugzeug', [-30, 1.3, -10], [-20, 3, -34], 12],
  ['street', 'lampModern', [1.6, 1.3, 1.2], [0, 0.4, 0], 16],
  // Von vorn trifft der Blick die Fuge zwischen Fuß und Mast in beiden Detailstufen.
  ['street', 'lampModern', [0, 1.2, 1], [0, 0.4, 0], 16],
  ['street', 'lampModern', [0, 1.2, 1], [0, 0.4, 0], 16, true],
];
for (const [k, n, [x, y, z], ziel, fov, fern = false] of HINEIN) {
  if (nur && !n.includes(nur)) continue;
  const { kern, wokern, flaeche } = blick(flaechen(city[k].geo(n, fern)), [x + 0.013, y + 0.007, z + 0.017], ziel, fov, 240);
  ok(flaeche > 1e4 && kern === 0, `${n}${fern ? ' fern' : ''} von ${[x, y, z].join(' / ')} aus: ${Math.round(kern)} von ${Math.round(flaeche)} Bildpunkten offen, zuletzt bei ${wokern}`);
}

// Der Dachträger unter dem Surfbrett (23.12.2026): Beide Stangen liegen über dem Dach und klemmen mit beiden Enden auf der
// Reling. Die vordere hing vor dem Dach in der Luft, bis 23 cm über der Frontscheibe.
if (!nur || 'carVanSurf'.includes(nur)) {
  const wagen = dieWagen(city.street.info('carVanSurf'));
  const dunkel = flaechen(city.street.geo('carVanSurf', false)).filter((t) => t.c[0] + t.c[1] + t.c[2] < 0.3);
  // was unter dem Punkt x, z liegt: { tief (Abstand nach unten), n (Normale) }
  const unter = (x, y, z) => wagen.reduce((best, { p: [a, b, c], n }) => {
    const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(d) < 1e-9) return best;
    const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d;
    const v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d;
    if (u < 0 || v < 0 || u + v > 1) return best;
    const tief = y - (a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
    return tief > -0.05 && tief < best.tief ? { tief, n } : best;
  }, { tief: 9, n: [0, 0, 0] });
  const ecken = dunkel.filter((t) => t.n[1] < -0.9).flatMap((t) => t.p);
  const stangen = [...new Set(ecken.map((q) => Math.round(q[2] * 2)))];
  ok(stangen.length === 2, `carVanSurf: ${stangen.length} Querträger statt zwei`);
  for (const q of ecken) {
    const u = unter(q[0] * 0.99, q[1], q[2]);
    ok(u.tief < 0.12 && u.n[1] > 0.85, `carVanSurf: Der Dachträger hängt bei x ${q[0].toFixed(2)}, z ${q[2].toFixed(2)} ${(u.tief * 100).toFixed(0)} cm über dem Wagen, darunter liegt eine Fläche mit Neigung ${u.n[1].toFixed(2)}`);
  }
}

// Nichts hängt in der Luft, auch an Häusern (jeder Baustil), Straßenmöbeln, Rastanlagen und Terminals. TEIL: steht oder hängt an
// einem anderen Baustein (Schilder und Lichterketten des Weihnachtsmarkts an ihren Masten: weihnachtsmarkt-test; Drähte von
// Strommast zu Strommast: vorstadt-test).
// FREI: Einkaufswagen ohne Gestell (der Markt steht in keinem Ort), Container zwischen den Riegeln des Hochregals
// (die verdecken die Lücke), Leuchten an Seilen, die nicht gezeichnet sind, und Wagenkästen ohne Boden, 5 cm über ihren
// Drehgestellen (den Boden sieht niemand, deshalb findet die Suche dort nichts, was sie trägt).
const TEIL = new Set(['lampBanner', 'carouselRide', 'popcorn_post', 'xmasBogen', 'xmasSchild', 'xmasSchildNuernberg', 'xmasSchildGifhorn', 'xmasSchildPortugal', 'xmasSchildPolen', 'stromleitung']);
// Auch diese Teile mitmessen, damit eine neue Lücke nicht unbegrenzt groß werden kann.
// Größte freie Ausdehnung in Metern im 12,5-cm-Raster von schwebt.
const FREI = new Map([
  ['supermarket', 2.5], ['frachthalle', 3.125], ['verladehalle_ab', 3.125], ['verladehalle_an', 3.125],
  ['shuttle_wagen', 26], ['lok', 18.5], ['shuttle_lok', 19.625],
]);
const unbenutzt = new Set([...FREI.keys()].filter((n) => !nur || n.includes(nur)));
const SCHIENE = new Set(['prellbock', 'autozug_wagen']);
let stuecke = 0;
for (const k of ['town', 'street', 'rest', 'terminal']) for (const n of city[k].list()) {
  if ((nur && !n.includes(nur)) || TEIL.has(n) || city[k].info(n).h < 0.5) continue;
  if (!city[k].geo(n, false)) continue; // elf Bausteine gibt es nur als fertige Gruppe (bausteine-test)
  const tris = mitWagen(city[k], n);
  if (SCHIENE.has(n)) tris.push(...flaechen(city.terminal.geo('gleis', false)));
  const s = schwebt(tris, 0.125);
  stuecke++;
  if (s.gross > 0.65) unbenutzt.delete(n);
  ok(s.gross <= (FREI.get(n) ?? 0.65), `${n}: ein Teil von ${s.gross.toFixed(1)} m hängt in der Luft bei ${s.wo}`);
}
for (const n of unbenutzt) ok(false, `FREI: ${n} fehlt oder braucht keine Ausnahme mehr`);
// Dasselbe für Kleinteile, enger gesucht (ein Sonnenschirm hing 19 cm über seiner Stange). HAENGT: die Brezeln am Rand der
// Markise (ihr Faden ist nicht gezeichnet).
const HAENGT = new Set(['stallBakery']);
let klein = 0;
for (const k of ['street', 'fountains']) for (const n of city[k].list()) {
  if ((nur && !n.includes(nur)) || TEIL.has(n) || HAENGT.has(n) || city[k].info(n).h < 0.5) continue;
  if (!city[k].geo(n, false)) continue;
  const tris = mitWagen(city[k], n);
  const s = schwebt(tris, 0.04);
  klein++;
  ok(s.gross <= 0.15, `${n}: ein Teil von ${(s.gross * 100).toFixed(0)} cm hängt in der Luft bei ${s.wo}`);
  if (k !== 'street') continue;
  // Rohre bis 6 cm Halbmesser auf Augenhöhe und darunter (nicht an den Wagen: dort sind es Auspuff und Leuchten)
  const enden = freieEnden(flaechen(city[k].geo(n, false))).filter((e) => e.r < 0.06 && Number(e.wo.split(' / ')[1]) < 2.2);
  ok(!enden.length, `${n}: ${enden.length} Rohre enden offen in der Luft, eins bei ${enden[0]?.wo}`);
}
// Und jede Brunnenfigur für sich, noch feiner (die Weltkugel in Pont-de-l'Isère hatte einen losen Ring, der Ritter hielt
// seinen Schild 4 cm neben der Hand). STERNE: der Kranz um den Kopf.
const STERNE = new Set(['madonna', 'nepomuk']);
let figuren = 0;
for (const id of Object.keys(FIGURES)) {
  if ((nur && !id.includes(nur)) || STERNE.has(id)) continue;
  const b = new Bau({ lod: 0, zu: true });
  placeFigure(b, id, 0, 0, 0);
  const s = schwebt(flaechen({ fixed: b.F.geometry(), tint: b.T.geometry(), gloss: b.G.geometry(), light: b.L.geometry() }), 0.02);
  figuren++;
  ok(s.gross <= 0.06, `Brunnenfigur ${id}: ein Teil von ${(s.gross * 100).toFixed(0)} cm hängt in der Luft bei ${s.wo}`);
}
if (!nur || 'lampBanner'.includes(nur)) {
  const vorn = Math.max(...flaechen(city.street.geo('lampBanner', false)).flatMap((t) => t.p.map((q) => q[2])));
  ok(vorn > -0.03, `lampBanner: Die Ausleger der Fahne enden ${(-vorn * 100).toFixed(0)} cm vor der Achse des Masts, der hier nur 5 bis 10 cm dick ist`);
}
{
  const b = new Bau({ lod: 0 });
  b.F.extrude([[-4, 0], [4, 0], [4, 5], [-4, 5]], -0.5, 0, 0xffffff, { holes: [[[-3, 0], [-1, 0], [-1, 3], [-3, 3]], [[1, 1], [3, 1], [3, 3], [1, 3]]] });
  const oben = flaechen({ fixed: b.F.geometry() }).filter((t) => t.n[1] > 0.9).map((t) => t.p[0][1]);
  ok(!oben.some((y) => y < 0.01), 'eine Öffnung bis zum Fuß der Wand hat eine Schwelle in der Ebene des Bodens');
  ok(oben.filter((y) => Math.abs(y - 1) < 0.01).length === 2, 'der Öffnung über dem Fuß fehlt die Schwelle');
}

console.log(`ortsbau-test: ${namen.length} Wahrzeichen und Ortsbilder, ${tore.size} Tortürme, ${haeuser.length} Häuser, ${ringsum} Stücke am Straßenrand ringsum, ${stuecke} Stücke, an ${klein} und an ${figuren} Brunnenfiguren auch Kleines in der Luft gesucht, ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
