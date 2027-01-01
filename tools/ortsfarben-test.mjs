// Farben und Häuser, wie sie zum Ort passen (30.12.2026, Eigentümer: „Geh bitte nochmal jede Stadt durch. Suche nach Fehlern
// und Optimierungspotenzial.“):
//   1. ortsfarben.js an einfachen Fällen: Weiß bleibt weiß, ein Ort aus lauter Schiefer bekommt gestrichene Häuser dazu.
//   2. In einem Ort trägt nicht fast jedes Haus denselben Ton (Zilshausen war schwarz, Beverungen beige, Schwangau braun).
//      Geprüft an den Orten, in denen es auffiel, und an jedem 7. Ort. Einfarbig bleiben, die es wirklich sind (EINTON).
//   3. Keine Plattenbauten zwischen Fachwerk und Barock, kein Fachwerk in den Alpen und an der Ostsee, Haus an Haus in kleinen
//      Städten, Reet nur dort, wo der Steckbrief es nennt, und nie auf hohen Häusern. Keine Türme über dem Marienplatz.
//   4. Ortstafeln in den Farben des Lands (signs.js): gelb nur in Deutschland.
//   5. Baken vor einer Ausfahrt (xxl/junction.js): blau mit weißen Streifen, hinten grau.
// node tools/ortsfarben-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { profileOf } = await import('../src/world/kit/ortsprofil.js');
const { PAL } = await import('../src/world/kit/palette.js');
const { abstand } = await import('../src/world/kit/kulisse.js');
const { stil } = await import('../src/world/kit/stil.js');
const { VERSCHIEDEN, anstrich, groessterAnteil, hausfarben } = await import('../src/world/kit/ortsfarben.js');
const { ortstafel } = await import('../src/world/xxl/signs.js');
const { bakenBild, bakenForm, bakeMitZahl } = await import('../src/world/xxl/junction.js');
const { BEACON_D } = await import('../src/world/xxl/signplan.js');
const { messleinwand } = await import('./lib/messleinwand.mjs');

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 40) console.error('  ✗ ' + text);
};
const ort = (name) => places.find((p) => p.name === name) ?? ok(false, `${name} steht nicht auf der Karte`);
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

// 1. Rechnung
{
  const hell = (c) => Math.min(c >> 16, (c >> 8) & 255, c & 255);
  for (const c of PAL.tuenche) ok(stil(c, true) === c && hell(c) >= 0xe6, `Der Stilfilter macht aus der weißen Wand ${hex(c)} ${hex(stil(c, true))}`);
  ok(hell(stil(0xfaf7f0, true)) < 0xd0, 'Gegenprobe: Das alte Weiß wurde schon vorher nicht beige');
  ok(anstrich(0xfaf7f0) === PAL.tuenche[0] && anstrich(0xe5b75a) === 0xe5b75a, 'anstrich tauscht das Falsche');
  const kit0 = createCityKit(W);
  const p = ort('Zilshausen');
  const info = kit0.info('cottage1@schiefer');
  const grund = info.tints.slice(0, 3);
  const neu = hausfarben('cottage1@schiefer', info, profileOf(p), 5, grund);
  ok(groessterAnteil(grund) === 1, 'Gegenprobe: Die drei Schiefertöne unterscheiden sich');
  ok(groessterAnteil(neu) < 0.7, `Zilshausen: ${Math.round(100 * groessterAnteil(neu))} % der Auswahl sehen gleich aus`);
  ok(neu.some((c) => grund.concat(info.tints).some((g) => abstand(stil(c, true), stil(g, true)) < VERSCHIEDEN)), 'Zilshausen hat keinen Schiefer mehr');
}

// 2. und 3. Ganze Orte
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const city = createCityKit(W);
const planVon = (p) => {
  const len = townLen(p.pop);
  return townPlan(city, { kind: 'stadt', profile: 'stadt', place: p.i, s0: 5000, s1: 5000 + len, spotS: 5000 + Math.round(len * 0.6), link: {} });
};
const plaene = new Map();
const plan = (name) => {
  if (!plaene.has(name)) plaene.set(name, planVon(ort(name)));
  return plaene.get(name);
};
const strasse = (pl) => pl.items.filter((it) => !it.tiefe && HAUS.has(city.info(it.name).kind) && it.name !== 'maypole' && it.tint !== undefined);
// Haustein in Paris und Genf, Kalkstein auf Malta, Beton in Japan, Bädervillen in Weiß, Backstein im Norden: Das ist ihr Bild
const EINTON = /haussmann|levante|japanese|baeder/;
const AUFFAELLIG = ['Zilshausen', 'Beverungen', 'Edertal', 'Warstein', 'Schwangau', 'Dinxperlo', 'Aldenhoven', 'Lahti', 'Perth', 'Fulda', 'Celle'];
const anteile = [];
for (const p of places) {
  if (!AUFFAELLIG.includes(p.name) && p.i % 7 !== 3) continue;
  const haeuser = strasse(plan(p.name)).map((it) => stil(it.tint, true));
  const a = groessterAnteil(haeuser);
  anteile.push(a);
  const einton = profileOf(p).looks.some(([l]) => EINTON.test(l));
  ok(a <= (AUFFAELLIG.includes(p.name) ? 0.65 : einton ? 1 : 0.82), `${p.name}: ${Math.round(100 * a)} % der Häuser haben dieselbe Farbe`);
}
const viele = anteile.filter((a) => a >= 0.7).length;
const mittel = anteile.reduce((n, a) => n + a, 0) / anteile.length;
// (vorher 127 von 427 Orten, im Mittel 60 %)
ok(viele <= anteile.length * 0.1 && mittel < 0.5, `${viele} von ${anteile.length} Orten sind fast einfarbig, im Mittel tragen ${Math.round(100 * mittel)} % der Häuser denselben Ton`);
{
  const binz = strasse(plan('Binz'));
  const weiss = binz.filter((it) => PAL.tuenche.includes(it.tint)).length / binz.length;
  ok(weiss > 0.7 && weiss < 0.95, `Binz: ${Math.round(100 * weiss)} % weiße Häuser`);
}
const zahl = (name, re) => strasse(plan(name)).filter((it) => re.test(it.name)).length;
for (const name of ['Celle', 'Fulda', 'Görlitz', 'Konstanz']) ok(zahl(name, /^apartment$/) <= 2, `${name}: ${zahl(name, /^apartment$/)} Wohnblöcke in der Zeile`);
ok(zahl('Wolfsburg', /^apartment$/) > 2, 'Wolfsburg hat seine Wohnblöcke verloren');
for (const name of ['Schwangau', 'Prora', 'Zernez', 'Helgoland', 'Wyk auf Föhr']) ok(zahl(name, /^(inn|farm|timberHouse\d)(-|$)/) === 0, `${name}: Hof, Gasthof oder Haus aus Fachwerk`);
for (const name of ['Prora', 'Wyk auf Föhr']) ok(zahl(name, /^shopCafe/) <= 1, `${name}: ${zahl(name, /^shopCafe/)} Cafés im Dorf`);
for (const name of ['Rattenberg', 'Mdina', 'Vatikanstadt']) {
  const stadt = zahl(name, /^(townHouse|oldTown|shop)/);
  ok(stadt > strasse(plan(name)).length * 0.6, `${name}: nur ${stadt} von ${strasse(plan(name)).length} Häusern stehen Wand an Wand`);
}
// Reet
{
  const THATCH = city.info('cottage1@brick').roofCol;
  const reet = (name) => strasse(plan(name)).filter((it) => (it.roof ?? city.info(it.name).roofCol) === THATCH);
  ok(reet('Werl').length === 0, `Werl: ${reet('Werl').length} Häuser mit Reet`);
  ok(reet('Sylt').length > 5, `Sylt: nur ${reet('Sylt').length} Häuser mit Reet`);
  for (const [name] of plaene) for (const it of reet(name)) ok(city.info(it.name).kind === 'village', `${name}: Reet auf ${it.name}`);
}
for (const name of ['München', 'Nürnberg']) {
  const pl = plan(name);
  const z = pl.fountains.find((f) => f.goal).z;
  const nah = pl.items.filter((it) => /^hoch/.test(it.name) && Math.abs(it.z - z) < 300);
  ok(nah.length === 0, `${name}: ${nah.map((it) => it.name)} am Hauptplatz`);
}

// 4. Ortstafeln
const farbton = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [hoch, tief] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (hoch - tief < 40) return hoch > 200 ? 'weiß' : 'schwarz';
  return r > 180 && g > 150 ? 'gelb' : r === hoch ? 'rot' : g === hoch ? 'grün' : 'blau';
};
// (Grund, Schrift, Rand am Anfang, Rand am Ende. Die Quellen stehen in signs.js. Code-Audit 11 R84-A67, 31.12.2026: Österreichs
// Tafeln hatten einen schwarzen statt den blauen Rand, die polnischen waren weiß statt grün)
const TAFELN = {
  DE: 'gelb schwarz schwarz schwarz', HR: 'gelb schwarz schwarz schwarz', AT: 'weiß schwarz blau blau',
  FR: 'weiß schwarz rot schwarz', MC: 'weiß schwarz rot schwarz', ES: 'weiß schwarz rot schwarz',
  CH: 'blau weiß weiß weiß', LI: 'blau weiß weiß weiß', NL: 'blau weiß weiß weiß', NO: 'blau weiß weiß weiß',
  SE: 'blau weiß weiß weiß', LT: 'blau weiß weiß weiß', PL: 'grün weiß weiß weiß', US: 'grün weiß weiß weiß',
};
for (const cc of new Set(places.map((p) => p.cc))) {
  const [t, ende] = [ortstafel(cc), ortstafel(cc, true)];
  const ist = [t.grund, t.schrift, t.rand, ende.rand].map(farbton).join(' ');
  ok(ist === (TAFELN[cc] ?? 'weiß schwarz schwarz schwarz'), `${cc}: Ortstafel ${ist}`);
  ok(ende.grund === t.grund && ende.schrift === t.schrift, `${cc}: Am Ortsende hat die Tafel andere Farben`);
}

// 5. Baken 300, 200 und 100 m vor der Ausfahrt wie auf der Straße (Zeichen 450). Code-Audit 11 R84-A153, 31.12.2026: Sie waren
// weiß mit roten Streifen, so kündigen Baken einen Bahnübergang an, und die Streifen standen auch auf der Rückseite
{
  const { uv, normal } = bakenForm().attributes;
  const neueLeinwand = document.createElement;
  ok(BEACON_D.join() === '300,200,100', `Baken bei ${BEACON_D.join(', ')} m`);
  for (const mitZahl of [true, false]) for (const n of [1, 2, 3]) {
    let c = null;
    document.createElement = () => {
      c = messleinwand();
      const stift = c.getContext('2d');
      stift.arcTo = (x, y) => stift.lineTo(x, y); // (die Messleinwand kennt keine runden Ecken)
      return c;
    };
    try {
      bakenBild(n, mitZahl);
    } finally {
      document.createElement = neueLeinwand;
    }
    const farbe = (u, v) => farbton(hex((c.farbeBei(u * c.width, (1 - v) * c.height) ?? [0, 0, 0]).reduce((a, b) => a * 256 + b, 0)));
    // Die Vorderseite von oben nach unten: zwischen den weißen Rändern n Streifen auf Blau. Alles andere nimmt eine graue Stelle
    let [oben, unten] = [0, 1];
    for (let k = 0; k < uv.count; k++) {
      const [u, v] = [uv.getX(k), uv.getY(k)];
      if (normal.getZ(k) > 0.5 && u !== 0.5) [oben, unten] = [Math.max(oben, v), Math.min(unten, v)];
      else ok(c.farbeBei(u * c.width, (1 - v) * c.height)?.every((w) => w > 140 && w < 180), `Bake ${n}: Rückseite, Kante oder Pfosten nicht grau (${u}, ${v})`);
    }
    const folge = [];
    for (let k = 0; k < 500; k++) {
      const f = farbe(0.5, oben + ((unten - oben) * (k + 0.5)) / 500);
      if (f !== folge.at(-1)) folge.push(f);
    }
    ok(folge.join(' ') === `weiß blau ${'weiß blau '.repeat(n)}weiß`, `Bake bei ${n}00 m: ${folge.join(' ')}`);
    ok(c.texte.map((t) => t.text).join(' ') === (mitZahl ? `${n}00 m` : ''), `Bake bei ${n}00 m: Aufschrift „${c.texte.map((t) => t.text).join(' ')}“`);
    for (const t of c.texte) ok(farbton(t.farbe) === 'weiß' && t.kasten[0] > 6 && t.kasten[2] < c.width - 6, `Bake bei ${n}00 m: „${t.text}“ ragt aus der Tafel`);
  }
  for (const cc of new Set(places.map((p) => p.cc))) ok(bakeMitZahl(cc) === !['GB', 'IE', 'MT', 'JP', 'ZA', 'US'].includes(cc), `${cc}: Entfernung auf den Baken`);
}

console.log(`ortsfarben-test: ${plaene.size} Orte, häufigste Farbe im Mittel ${Math.round(100 * mittel)} %, ${viele} Orte ab 70 %, ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
