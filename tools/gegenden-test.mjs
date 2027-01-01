// Die Gegenden und ihre Wälder (src/world/xxl/gegend.js, bestand.js, pflanzen.js), ohne Grafik: node tools/gegenden-test.mjs
//   1. Namen: Jede Gegend, jeder Bestand und jede Baumart ist gebaut und kommt irgendwo vor; jede Gegend steht mit ihrer
//      Quelle in plan/GEGENDEN.md.
//   2. Karte: Bekannte Orte liegen in ihrer Gegend, jede Straße der Karte hat eine.
//   3. Strecken: Die Bestände laufen lückenlos neben jeder Straße her, sind bei jedem Durchlauf dieselben und wechseln
//      oft genug, dass es nicht langweilig wird.
//   4. Vorbild: Was in den Quellen steht, steht auch an der Straße (Kiefern in Brandenburg, tote Fichten im Hochharz …).
//   5. Kosten: Kein Wald kostet die Grafikkarte mehr als der Mischwald, der bis zum 24.12.2026 überall stand, und keiner
//      ist deshalb zu licht.
//   6. Vorhang: Der Wald, hinter dem die Autobahn erscheint und verschwindet, ist überall blickdicht.
//   7. Autobahn: Der Vorrat an Plätzen je Abschnitt (scenery.js PLAETZE) reicht in jeder Gegend.
//   8. Inseln: Was auf Helgoland, Sylt und Föhr an allen Straßen zwischen Terminal und Ort steht, an echten Fahrten gezählt.
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { places, nodes, edges, edgeLen, project } = await import('../src/map/graph.js');
const { loadLandscape, heightAt } = await import('../src/map/landscape.js');
const { edgeLine } = await import('../src/map/mapview.js');
const { mulberry32 } = await import('../src/util.js');
const { GEGENDEN, WIND, HECKEN, FLAECHEN, BESTAND, KURZ, bestaende, bestandBei, breite, gegendVon } = await import('../src/world/xxl/gegend.js');
const { CROPS } = await import('../src/world/xxl/flur.js');
const { ART, BESTAENDE, garten, pflanze, straeucher, vorhang } = await import('../src/world/xxl/bestand.js');
const { DORF, FLUR, WALD, grundform, kosten, luft, pflanzGeo } = await import('../src/world/xxl/pflanzen.js');
const { ARTEN } = await import('../src/world/kit/baumarten.js');
const { SACHEN, STEINFARBEN } = await import('../src/world/kit/waldsachen.js');
const { TYPES } = await import('../src/world/xxl/forest.js');
const { SEG } = await import('../src/world/scenery.js');
const { Scenery } = await import('../src/world/scenery.js');

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const pct = (v) => `${(100 * v).toFixed(0)} %`;
const f2 = (v) => v.toFixed(2);
const kurz = (L, n = 6) => (L.length > n ? `${L.slice(0, n).join('; ')} … (${L.length})` : L.join('; ')) || 'keine';
const alle = Object.entries(GEGENDEN);
const waelder = (g) => [g.wald, g.oben || {}];
await loadLandscape();

// --- 1. Namen ----------------------------------------------------------------------------------------------------------
console.log(`1. ${alle.length} Gegenden, ${Object.keys(BESTAENDE).length} Bestände, ${Object.keys(ART).length} Arten`);
{
  const falsch = [];
  const benutzt = { bestand: new Set(), art: new Set(), stein: new Set() };
  for (const [key, g] of alle) {
    for (const w of waelder(g)) for (const b in w) BESTAENDE[b] ? benutzt.bestand.add(b) : falsch.push(`${key}: Bestand ${b}`);
    for (const a in g.frei) ART[a] ? benutzt.art.add(a) : falsch.push(`${key}: Art ${a}`);
    ART[g.allee[0]] ? benutzt.art.add(g.allee[0]) : falsch.push(`${key}: Allee ${g.allee[0]}`);
    STEINFARBEN[g.stein] ? benutzt.stein.add(g.stein) : falsch.push(`${key}: Stein ${g.stein}`);
    if (!!g.oben !== !!g.hoch) falsch.push(`${key}: oben und hoch gehören zusammen`);
    for (const L of [straeucher(g), garten(g)]) for (const a in L) ART[a] ? benutzt.art.add(a) : falsch.push(`${key}: Art ${a}`);
  }
  for (const [b, v] of Object.entries(BESTAENDE)) for (const z of v.zeilen) for (const a in z.arten) if (a !== '*') ART[a] ? benutzt.art.add(a) : falsch.push(`${b}: Art ${a}`);
  for (const b of Object.keys(BESTAENDE)) for (const z of vorhang(b).zeilen) for (const a in z.arten) ART[a] ? benutzt.art.add(a) : falsch.push(`Vorhang ${b}: Art ${a}`);
  for (const a in ART) if (!WALD.includes(ART[a].t) || !TYPES.includes(ART[a].t)) falsch.push(`${a}: Form ${ART[a].t}`);
  for (const k of [...Object.keys(WIND), ...Object.keys(HECKEN), ...FLAECHEN.map(([k]) => k)]) if (!GEGENDEN[k]) falsch.push(`Gegend ${k}`);
  for (const k in KURZ) if (!BESTAENDE[k]) falsch.push(`Länge für ${k}`);
  ok(!falsch.length, `jeder Name ist gebaut (falsch: ${kurz(falsch)})`);
  const formen = new Set([...benutzt.art].map((a) => ART[a].t));
  const tot = [
    ...Object.keys(BESTAENDE).filter((b) => !benutzt.bestand.has(b)),
    ...Object.keys(ART).filter((a) => !benutzt.art.has(a)),
    ...[...ARTEN, ...SACHEN].filter((t) => !formen.has(grundform(t))),
    ...Object.keys(STEINFARBEN).filter((s) => !benutzt.stein.has(s)),
  ];
  ok(!tot.length, `alles, was gebaut ist, wächst irgendwo (übrig: ${kurz(tot)})`);
  const plan = readFileSync(new URL('../plan/GEGENDEN.md', import.meta.url), 'utf8').split('\n');
  const zeile = (g) => plan.find((z) => z.startsWith(`| ${g.name} |`)) || '';
  const ohne = alle.filter(([, g]) => !/\]\(https:\/\//.test(zeile(g))).map(([, g]) => g.name);
  ok(!ohne.length, `jede Gegend steht mit Quelle in plan/GEGENDEN.md (ohne: ${kurz(ohne)})`);
  // die drei häufigsten Wälder, wie sie in der Spalte „Wälder im Spiel“ stehen
  const drei = (w) => Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([b]) => BESTAENDE[b].name).join(', ');
  const anders = alle.filter(([, g]) => !waelder(g).every((w) => zeile(g).includes(drei(w)))).map(([, g]) => `${g.name}: ${waelder(g).map(drei).filter(Boolean).join('; oben ')}`);
  ok(!anders.length, `… und dort stehen ihre drei häufigsten Wälder (falsch: ${kurz(anders, 3)})`);
  const namen = alle.map(([, g]) => g.name);
  ok(new Set(namen).size === namen.length, 'keine zwei heißen gleich');
  // zwei Gegenden mit denselben Wäldern, Bäumen und Alleen wären eine
  const gleich = [];
  for (let i = 0; i < alle.length; i++) for (let j = i + 1; j < alle.length; j++) {
    const [a, b] = [alle[i][1], alle[j][1]];
    const bild = (g) => JSON.stringify([Object.keys(g.wald).sort(), Object.keys(g.frei).sort(), g.allee[0], g.stein]);
    if (bild(a) === bild(b)) gleich.push(`${a.name} und ${b.name}`);
  }
  ok(!gleich.length, `keine zwei sehen gleich aus (gleich: ${kurz(gleich)})`);
}

// --- 2. Karte ------------------------------------------------------------------------------------------------------------
console.log('2. Karte');
{
  const ORTE = {
    harz: ['Torfhaus', 'Clausthal-Zellerfeld', 'Elend'], schwarzwald: ['Titisee-Neustadt', 'Baden-Baden'], brandenburg: ['Berlin', 'Potsdam', 'Frankfurt (Oder)'],
    heide: ['Lüneburg', 'Soltau', 'Schneverdingen'], reichswald: ['Nürnberg', 'Feucht', 'Erlangen'], muensterland: ['Münster'], marsch: ['Cuxhaven', 'Büsum'], nordseeinsel: ['Helgoland', 'Sylt'], foehr: ['Wyk auf Föhr'],
    altesland: ['Stade', 'Buxtehude'], knicks: ['Kiel', 'Malente'], ostsee: ['Binz', 'Rostock', 'Stralsund'], seen: ['Neustadt-Glewe'], oberlausitz: ['Görlitz'],
    altmark: ['Wolfsburg'], moor: ['Bremen'], niederrhein: ['Kleve', 'Weeze'], ruhrgebiet: ['Essen', 'Bochum'], boerde: ['Magdeburg', 'Soest', 'Köln'], leipzig: ['Leipzig'],
    weserbergland: ['Hameln'], sauerland: ['Meschede', 'Warstein'], siegerland: ['Siegen'], bergisch: ['Solingen'], wetterau: ['Hammersbach'], westerwald: ['Neuwied', 'Idstein'],
    mosel: ['Cochem', 'Traben-Trarbach'], weinrhein: ['St. Goar', 'Bingen am Rhein'], eifel: ['Nürburg'], hunsrueck: ['Hermeskeil'], spessart: ['Bad Orb', 'Schlüchtern'],
    kaiserstuhl: ['Staufen im Breisgau'], rheinebene: ['Hanau', 'Frankfurt am Main', 'Karlsruhe'], wuerttemberg: ['Stuttgart', 'Wüstenrot'], alb: ['Ellwangen'],
    bodensee: ['Konstanz', 'Friedrichshafen'], oberschwaben: ['Riedlingen'], mainfranken: ['Würzburg'], rhoen: ['Gersfeld', 'Birx'], vogelsberg: ['Ulrichstein'],
    nordhessen: ['Kassel', 'Marburg'], thueringen: ['Erfurt', 'Weimar'], erzgebirge: ['Zinnwald-Georgenfeld'], sachsen: ['Dresden', 'Chemnitz'], fraenkischealb: ['Hilpoltstein'],
    mittelfranken: ['Bad Windsheim'], oberpfalz: ['Vohenstrauß'], bayerwald: ['Passau'], hallertau: ['Ingolstadt'], niederbayern: ['Landshut', 'München'], oberland: ['Prien am Chiemsee'],
    alpen: ['Berchtesgaden', 'Innsbruck', 'Davos', 'Grindelwald'], wien: ['Wien'], mittelland: ['Bern', 'Zürich'], provence: ['Arles', 'Nîmes'], toskana: ['Rom'],
    sueditalien: ['Palermo'], poebene: ['Mailand'], polder: ['Amsterdam'], veluwe: ['Arnhem'], lappland: ['Rovaniemi'], norwegen: ['Bergen'], schottland: ['Perth (Schottland)'],
    florida: ['Miami', 'Key West'], texas: ['Fredericksburg (Texas)'], kalifornien: ['Los Angeles', 'San Francisco'], pazifik: ['Seattle'], kap: ['Kapstadt'], japan: ['Tokio'],
  };
  const hier = (p) => {
    const q = project(p.lat, p.lon);
    return gegendVon(p.cc, p.lat, p.lon, heightAt(q.x, q.y));
  };
  const falsch = [];
  let n = 0;
  for (const [key, orte] of Object.entries(ORTE)) for (const name of orte) {
    const p = places.find((q) => q.name === name);
    n++;
    if (!p) falsch.push(`${name} steht nicht auf der Karte`);
    else if (hier(p) !== key) falsch.push(`${name}: ${hier(p)} statt ${key}`);
  }
  ok(!falsch.length, `${n} bekannte Orte liegen in ihrer Gegend (falsch: ${kurz(falsch)})`);
  const gegenueber = ['Dagebüll', 'Niebüll'].map((n) => nodes.find((q) => q.name === n)).filter((n) => !n || gegendVon(n.cc, n.lat, n.lon) !== 'marsch');
  ok(!gegenueber.length, 'gegenüber von Sylt und Föhr, in Dagebüll und Niebüll, bleibt es bei der Marsch');
  const fremd = places.filter((p) => !GEGENDEN[hier(p)]).map((p) => p.name);
  ok(!fremd.length, `alle ${places.length} Orte haben eine Gegend (ohne: ${kurz(fremd)})`);
}

// --- 3. Strecken ---------------------------------------------------------------------------------------------------------
console.log('3. Strecken');
const strecken = edges.filter((e) => e.kind === 'ab' || e.kind === 'land').map((e) => ({ kind: e.kind, de: e.i * 2, s0: 0, s1: edgeLen(e), len: edgeLen(e), node: e.b, cc: nodes[e.a].cc }));
const km = {}; // Kilometer der Fahrt je Gegend, dazu je Bestand
{
  const loch = [];
  const fremd = [];
  const kurzlang = [];
  let gleich = 0;
  let folge = 0;
  let beide = 0;
  let stuecke = 0;
  let anders = 0;
  for (const sec of strecken) {
    const B = bestaende(sec);
    // dieselbe Straße noch einmal (ein neues Objekt, also ohne den Zwischenspeicher) und ohne Zufallszahl des Spiels
    const zufall = Math.random;
    let gezogen = 0;
    Math.random = () => (gezogen++, 0.5);
    if (JSON.stringify(bestaende({ ...sec })) !== JSON.stringify(B) || gezogen) anders++;
    Math.random = zufall;
    for (const L of [B.left, B.right]) {
      let at = 0;
      L.forEach(([a, b, wald, key], i) => {
        if (a !== at || !(b > a)) loch.push(`${sec.de} bei ${a}`);
        at = b;
        if (!BESTAENDE[wald] || !GEGENDEN[key]) fremd.push(`${wald} in ${key}`);
        const [lo] = KURZ[wald] || BESTAND;
        if (L.length > 1 && (b - a > BESTAND[1] + 60.01 || b - a < Math.min(lo, BESTAND[0], ...Object.values(KURZ).map((q) => q[0])) - 0.01)) kurzlang.push(`${wald} ${Math.round(b - a)} m`);
        const k = (km[key] ??= { ab: 0, land: 0, wald: {} });
        k[sec.kind] += (b - a) / 2000;
        k.wald[wald] = (k.wald[wald] || 0) + (b - a) / 2000;
        if (i) {
          folge++;
          if (L[i - 1][2] === wald) gleich++;
        }
      });
      if (at !== sec.len) loch.push(`${sec.de} am Ende`);
    }
    B.left.forEach((r, i) => {
      stuecke++;
      if (r[2] === B.right[i][2]) beide++;
      if (bestandBei(sec, (r[0] + r[1]) / 2, -1) !== r || bestandBei(sec, (r[0] + r[1]) / 2, 1) !== B.right[i]) loch.push(`${sec.de}: bestandBei`);
    });
  }
  const summe = Object.values(km).reduce((q, v) => q + v.ab + v.land, 0);
  ok(!loch.length, `${strecken.length} Strecken, ${Math.round(summe)} km im Spiel: Die Bestände liegen lückenlos hintereinander (Fehler: ${kurz(loch)})`);
  ok(!fremd.length && !kurzlang.length, `jeder ist bekannt und so lang wie eine Forstabteilung (Fehler: ${kurz([...fremd, ...kurzlang])})`);
  ok(!anders, `jede Fahrt sieht denselben Wald, ohne eine Zahl aus der Zufallsfolge des Spiels (${anders} Abweichungen)`);
  ok(gleich / folge < 0.16, `nur ${pct(gleich / folge)} der Bestände folgen auf einen gleichen (höchstens 16 %; in Brandenburg liegt wirklich oft Kiefer neben Kiefer)`);
  ok(beide / stuecke > 0.5 && beide / stuecke < 0.8, `auf ${pct(beide / stuecke)} der Stücke steht links und rechts derselbe Wald, sonst zwei verschiedene`);
  const leer = alle.filter(([k]) => !km[k] && !['nordseeinsel', 'foehr', 'irland', 'karibik', 'armenien', 'kap', 'malta'].includes(k)).map(([, g]) => g.name);
  ok(!leer.length, `an jeder Gegend führt eine Straße vorbei (ohne: ${kurz(leer)}; auf Inseln und in Ländern ohne Straße im Spiel liegt nur der Ort selbst)`);
}

/** Anteile der Baumarten { Art: Anteil } in den Wäldern einer Gegend, wie sie an ihren Straßen stehen (nur Bäume). */
function baumarten(key, wald = km[key].wald) {
  const n = {};
  for (const [b, w] of Object.entries(wald)) {
    for (const z of BESTAENDE[b].zeilen) {
      if (!z.baum) continue;
      const ganz = Object.values(z.arten).reduce((q, v) => q + v, 0);
      for (const a in z.arten) n[a] = (n[a] || 0) + ((w / z.a) * z.arten[a]) / ganz;
    }
  }
  const summe = Object.values(n).reduce((q, v) => q + v, 0);
  return (...arten) => arten.reduce((q, a) => q + (n[a] || 0), 0) / summe;
}
{
  // Abwechslung: Auf zwei Kilometern Straße (bei 100 km/h gut eine Minute) sieht man mehrere verschiedene Wälder
  const FENSTER = 2000;
  const n = [];
  const arten = [];
  for (const sec of strecken) {
    const B = bestaende(sec);
    for (let s = 0; s + FENSTER <= sec.len; s += FENSTER) {
      const da = new Set([...B.left, ...B.right].filter(([a, b]) => b > s && a < s + FENSTER).map((r) => r[2]));
      n.push(da.size);
      const f = new Set();
      for (const b of da) for (const z of BESTAENDE[b].zeilen) if (z.baum) for (const a in z.arten) f.add(a);
      arten.push(f.size);
    }
  }
  const mittel = (L) => L.reduce((p, c) => p + c, 0) / L.length;
  const wenig = n.filter((v) => v < 2).length / n.length;
  ok(mittel(n) > 2.8 && wenig < 0.02, `auf zwei Kilometern stehen im Mittel ${f2(mittel(n))} verschiedene Wälder mit ${f2(mittel(arten))} Baumarten (vorher ein Wald mit zwei); nur einer auf ${pct(wenig)} der Stücke`);
}

// --- 4. Vorbild ------------------------------------------------------------------------------------------------------------
console.log('4. Vorbild (Quellen in plan/GEGENDEN.md)');
{
  const anteil = (key, arten, von, bis, text) => {
    const v = baumarten(key)(...arten);
    ok(v >= von && v <= bis, `${GEGENDEN[key].name}: ${pct(v)} ${text} (erlaubt ${pct(von)} bis ${pct(bis)})`);
  };
  anteil('brandenburg', ['kiefer'], 0.6, 0.8, 'Kiefern, in echt rund 70 %');
  anteil('reichswald', ['kiefer'], 0.6, 0.85, 'Kiefern, in echt 62 % und dazu Fichten');
  anteil('landes', ['meerkiefer', 'kiefer'], 0.85, 1, 'Seekiefern, in echt 90 %');
  anteil('schwarzwald', ['tanne', 'fichte', 'schmalfichte'], 0.65, 0.9, 'Tannen und Fichten');
  anteil('alb', ['buche'], 0.39, 0.85, 'Buchen, in echt mit 39 % der häufigste Baum');
  anteil('thueringen', ['buche'], 0.45, 0.85, 'Buchen wie im Hainich');
  anteil('heide', ['kiefer', 'birke', 'moorbirke'], 0.75, 0.97, 'Kiefern und Birken');
  anteil('leipzig', ['eiche', 'esche'], 0.4, 0.85, 'Eichen und Eschen wie im Auwald');
  anteil('sauerland', ['fichte', 'christbaum'], 0.5, 0.85, 'Fichten');
  anteil('finnland', ['kiefer', 'zwergkiefer'], 0.42, 0.6, 'Kiefern, in echt 50 %');
  anteil('finnland', ['fichte', 'schmalfichte'], 0.2, 0.36, 'Fichten, in echt 30 %');
  anteil('finnland', ['birke', 'moorbirke'], 0.12, 0.26, 'Birken, in echt 16,5 %');
  anteil('neuengland', ['ahorn', 'buche', 'birke', 'eiche'], 0.75, 0.95, 'Laubbäume, in Vermont wächst auf 77 % des Landes Laubwald');
  // Säulenkakteen standen auch in Texas, als Schattenbaum auf der Weide, und auf Malta (Code-Audit 11 R84-A173, 1.1.2027, auf
  // einem zufälligen Bild gesehen). Der Saguaro wächst nur in der Sonora-Wüste; auf den Kanaren steht er für die Wolfsmilch,
  // die dort genauso aussieht, in Nordmexiko für die Kakteen im Dornbusch
  const kakteen = alle.filter(([, g]) => 'kaktus' in g.frei || 'wueste' in g.wald).map(([k]) => k).sort();
  ok(kakteen.join() === 'kanaren,mexiko,suedwesten', `Säulenkakteen nur im Südwesten der USA, in Nordmexiko und auf den Kanaren (${kakteen.join(', ')})`);
  const oben = baumarten('harz', GEGENDEN.harz.oben);
  ok(oben('totholz') > 0.35 && oben('buche') === 0, `Hochharz ab ${GEGENDEN.harz.hoch} m: ${pct(oben('totholz'))} tote Fichten, keine Buchen`);
  const nur = (wald, wo) => {
    const da = alle.filter(([, g]) => waelder(g).some((w) => wald in w)).map(([k]) => k);
    const fremd = da.filter((k) => !wo.includes(k));
    return fremd.length ? `${wald} auch in ${fremd.join(', ')}` : null;
  };
  const wo = [
    nur('christbaeume', ['sauerland']), nur('hauberg', ['siegerland', 'bergisch', 'mosel', 'weinrhein']), nur('dehesa', ['meseta', 'portugal']), nur('wueste', ['suedwesten', 'mexiko']),
    nur('palmenhain', ['florida', 'karibik']), nur('sicheltannen', ['japan']), nur('meerkiefern', ['landes', 'atlantik']), nur('kiefernfels', ['pfaelzerwald', 'weinstrasse', 'nordfrankreich']),
    nur('kaledonien', ['schottland']), nur('lappland', ['lappland']), nur('kanarenkiefern', ['kanaren']), nur('erlenbruch', ['spreewald']), nur('gelbkiefern', ['rockies', 'kalifornien']),
  ].filter(Boolean);
  ok(!wo.length, `Wälder, die es nur an einem Ort gibt, stehen nur dort (falsch: ${kurz(wo)})`);
  // Windräder je 100 m Feld auf einer Seite: Schleswig-Holstein, Brandenburg, Bayern (610, 322 und 39 kW je km²)
  const rad = (k) => GEGENDEN[k].wind;
  ok(
    rad('knicks') > 1.7 * rad('brandenburg') && Math.abs(rad('brandenburg') - 0.22) < 0.01 && rad('oberland') < 0.03 && ['harz', 'spreewald', 'bayerwald'].every((k) => rad(k) === 0),
    `Windräder wie in echt: auf 100 m Feld in Holstein ${f2(rad('knicks'))}, in Brandenburg ${f2(rad('brandenburg'))} (so viele standen vorher überall), in Bayern ${f2(rad('oberland'))}, in Nationalparks keine`,
  );
  // Nördlich der Alpen wächst nichts vom Mittelmeer und aus der Wüste
  const SUEDEN = ['olive', 'palme', 'pinie', 'zypresse', 'kaktus', 'steineiche', 'eukalyptus', 'macchie'];
  const verirrt = new Set();
  for (const sec of strecken) for (const r of bestaende(sec).left) {
    const y = edgeLine(sec.de >> 1)[1];
    const g = GEGENDEN[r[3]];
    if (!['DE', 'AT', 'CH', 'LI', 'BE', 'NL', 'LU', 'DK', 'SE', 'NO', 'FI', 'PL', 'CZ', 'LT', 'GB', 'IE'].includes(sec.cc) || breite(y) < 47.6) continue;
    const da = new Set([...Object.keys(g.frei), g.allee[0], ...Object.keys(straeucher(g)), ...BESTAENDE[r[2]].zeilen.flatMap((z) => Object.keys(z.arten))]);
    for (const a of SUEDEN) if (da.has(a)) verirrt.add(`${a} in ${g.name}`);
  }
  ok(!verirrt.size, `nördlich der Alpen stehen keine Palmen, Pinien, Zypressen und Ölbäume (falsch: ${kurz([...verirrt])})`);
  const alleen = { toskana: 'zypresse', provence: 'platane', nordfrankreich: 'platane', florida: 'palme', kalifornien: 'palme', brandenburg: 'linde', erzgebirge: 'eberesche', altesland: 'obst', poebene: 'pappel' };
  const and = Object.entries(alleen).filter(([k, a]) => GEGENDEN[k].allee[0] !== a).map(([k]) => GEGENDEN[k].name);
  ok(!and.length, `Alleen wie in echt: Zypressen in der Toskana, Platanen in Frankreich, Linden in Brandenburg, Ebereschen im Erzgebirge (falsch: ${kurz(and)})`);
}

// --- 5. Kosten ---------------------------------------------------------------------------------------------------------------
console.log('5. Kosten');
{
  // Bestände, in denen die Bäume auch in echt einzeln stehen
  const OFFEN = new Set(['dehesa', 'trockenbusch', 'wueste', 'wacholderheide', 'kahlschlag', 'christbaeume', 'inselgebuesch']);
  for (const wo of ['land', 'autobahn']) {
    const teuer = [];
    const licht = [];
    let weit = [1, ''];
    let voll = 0;
    for (const [name, b] of Object.entries(BESTAENDE)) {
      const l = luft(b, wo);
      const k = kosten(b, wo, l);
      voll = Math.max(voll, k);
      if (k > 1.0001) teuer.push(`${name} ${f2(k)}`);
      if (l > weit[0]) weit = [l, name];
      const baeume = b.zeilen.filter((z) => z.baum).reduce((q, z) => q + 100 / (z.a * l), 0);
      if (!OFFEN.has(name) && baeume < 36) licht.push(`${name} ${Math.round(baeume)}`);
    }
    ok(!teuer.length && voll > 0.95, `${wo === 'land' ? 'Landstraße' : 'Autobahn'}: Kein Wald kostet mehr als der alte Mischwald (der teuerste ${pct(voll)}; darüber: ${kurz(teuer)})`);
    ok(weit[0] < (wo === 'land' ? 1.35 : 1.8) && !licht.length, `… und keiner wird dafür zu licht: ${weit[1]} steht am weitesten auseinander (${f2(weit[0])}fach), jeder geschlossene Wald hat mindestens 36 Bäume je 100 m (zu wenige: ${kurz(licht)})`);
  }
  const vor = Object.keys(BESTAENDE).map((n) => [n, kosten(vorhang(n), 'land')]);
  const hoch = vor.filter(([, k]) => k > 1);
  ok(!hoch.length, `kein Vorhang kostet mehr als der alte (der teuerste ${pct(Math.max(...vor.map((v) => v[1])))}; darüber: ${kurz(hoch.map(([n]) => n))})`);
}

// --- 6. Vorhang ----------------------------------------------------------------------------------------------------------------
console.log('6. Vorhang');
{
  // Pflanzen eines Stücks von der Seite: Welche Sichtlinien quer durch den Wald (Boden bis 5 m Höhe) sind verdeckt?
  // Gezeichnet in Nahform, senkrecht zur Straße und um 30° und 57° schräg, je Bildpunkt 25 cm
  const PPM = 4;
  const HOCH = 5;
  function verdeckt(pflanzen, winkel) {
    const [c, s] = [Math.cos(winkel), Math.sin(winkel)];
    const [u0, u1] = [40 * c - 11 * s, 160 * c - 11 * s];
    const w = Math.round((u1 - u0) * PPM);
    const h = HOCH * PPM;
    const M = new Uint8Array(w * h);
    for (const [form, d, ort, breit, hoch, rot] of pflanzen) {
      const g = pflanzGeo(form);
      const P = g.attributes.position;
      const f = g.userData.formen[0];
      const [cr, sr] = [Math.cos(rot || 0), Math.sin(rot || 0)];
      const punkt = (i) => {
        const v = g.index ? g.index.getX(i) : i;
        const [x, z] = [P.getX(v) * breit, P.getZ(v) * breit];
        return [((ort + x * sr - z * cr) * c - (d + x * cr + z * sr) * s - u0) * PPM, P.getY(v) * hoch * PPM];
      };
      for (let i = f.start; i < f.start + f.count; i += 3) {
        const [a, b, e] = [punkt(i), punkt(i + 1), punkt(i + 2)];
        const F = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]);
        if (Math.abs(F) < 1e-9) continue;
        const bis = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], e[1])));
        for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], e[1]))); y <= bis; y++) {
          for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], e[0]))); x <= Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], e[0]))); x++) {
            const [px, py] = [x + 0.5, y + 0.5];
            const p = ((b[0] - px) * (e[1] - py) - (b[1] - py) * (e[0] - px)) / F;
            const q = ((e[0] - px) * (a[1] - py) - (e[1] - py) * (a[0] - px)) / F;
            if (p >= 0 && q >= 0 && p + q <= 1) M[y * w + x] = 1;
          }
        }
      }
    }
    return M.reduce((q, v) => q + v, 0) / M.length;
  }
  // So dicht war der Vorhang vor den Gegenden (sechs Stücke, das schlechteste): 95, 97 und 99 %
  const SOLL = [0.94, 0.955, 0.985];
  const wo = {};
  for (const [, g] of alle) for (const w of waelder(g)) for (const b in w) wo[b] ??= g;
  const min = [1, 1, 1];
  const offen = [];
  const gesehen = new Set();
  for (const name of Object.keys(BESTAENDE)) {
    const v = vorhang(name);
    const gleich = JSON.stringify(v.zeilen);
    if (gesehen.has(gleich)) continue;
    gesehen.add(gleich);
    for (const same of [1, 2]) {
      const P = [];
      pflanze(v, wo[name], mulberry32(same), 0, 200, 22, (...p) => P.push(p), luft(v, 'land'));
      [0, 0.5, 1].forEach((winkel, i) => {
        const q = verdeckt(P, winkel);
        min[i] = Math.min(min[i], q);
        if (q < SOLL[i]) offen.push(`${name} ${pct(q)}`);
      });
    }
  }
  ok(!offen.length, `${gesehen.size} verschiedene Vorhänge verdecken mindestens ${min.map(pct).join(', ')} der Sichtlinien (geradeaus, 30° und 57° schräg; mindestens ${SOLL.map(pct).join(', ')}; zu licht: ${kurz(offen)})`);
}

// --- 7. Autobahn -----------------------------------------------------------------------------------------------------------------
console.log('7. Autobahn');
{
  const sc = new Scenery(new THREE.Group());
  // jede Kombination aus Gegend und Bestand, die an einer Autobahn vorkommt, auf beiden Seiten zugleich
  const paare = new Map();
  for (const sec of strecken) if (sec.kind === 'ab') for (const L of Object.values(bestaende(sec))) for (const [, , wald, key] of L) paare.set(`${wald}|${key}`, { wald: BESTAENDE[wald], gegend: GEGENDEN[key], name: `${wald} in ${key}` });
  const P = [...paare.values()];
  const voll = {};
  const engste = [0, ''];
  const zuviel = [];
  for (const art of [['wald', 'wald'], ['wiese', 'wiese'], ['wald', 'dorf']]) {
    // (ein Dorf muss irgendwo enden: scenery.js sucht den Rand seiner Lärmschutzwand)
    sc.kinds = (k) => (k > 4 && k < 20 ? art : ['wald', 'wald']);
    let jetzt = null;
    sc.bestand = () => jetzt;
    P.forEach((p, i) => {
      jetzt = p;
      const k = 5 + (i % 15);
      sc.buildSlot(k, k);
      for (const [name, def] of Object.entries(sc.inst)) {
        let n = 0;
        for (let j = k * def.cap; j < (k + 1) * def.cap; j++) if (def.mat[j * 16] || def.mat[j * 16 + 2]) n++;
        voll[name] = Math.max(voll[name] || 0, n / def.cap);
        if (n >= def.cap) zuviel.push(`${name}: ${p.name}`);
        if (n / def.cap > engste[0]) [engste[0], engste[1]] = [n / def.cap, `${name} bei ${p.name}`];
      }
    });
  }
  ok(!zuviel.length && engste[0] < 0.88, `${P.length} Wälder an der Autobahn, je ${SEG} m auf beiden Seiten, dazu Wiesen und Dörfer: Für jede Pflanze ist Platz im Vorrat, am engsten wird es für ${engste[1]} (${pct(engste[0])} belegt, höchstens 88 %; voll: ${kurz(zuviel)})`);
  if (process.argv.includes('--plaetze')) for (const [n, v] of Object.entries(voll)) console.log(n.padEnd(12), sc.inst[n].cap, Math.round(v * sc.inst[n].cap));
  // (was auch auf den Äckern und Weiden steht, braucht dort mehr: flur-test.mjs und weide-test.mjs, je Teil 7; Dörfer: dorf-test.mjs, Teil 8)
  const luftig = Object.entries(voll).filter(([n, v]) => v < 0.2 && !FLUR.has(n) && !DORF.includes(n) && !CROPS.some((C) => C.art === n)).map(([n, v]) => `${n} ${pct(v)}`);
  ok(!luftig.length, `kein Vorrat ist mehr als fünfmal so groß wie nötig (zu groß: ${kurz(luftig)})`);
}

// --- 8. Inseln -------------------------------------------------------------------------------------------------------------------
console.log('8. Inseln (alle Zubringer einer echten Fahrt ab Erlensee, vom Terminal bis zur Rückfahrt)');
{
  const { XxlWorld } = await import('../src/world/xxl/world.js');
  const { STRIDE } = await import('../src/world/xxl/forest.js');
  const { chunksOf, forestRanges } = await import('../src/world/xxl/plan.js');
  const { Trip, J } = await import('../src/game/trip.js');
  const STRAUCH = new Set(['bush', 'fern', 'heide', 'roeschen', 'schilf']);
  const hoehe = {};
  for (const form of WALD) {
    const P = pflanzGeo(form).attributes.position;
    hoehe[form] = 0;
    for (let k = 0; k < P.count; k++) hoehe[form] = Math.max(hoehe[form], P.getY(k));
  }
  /** Fährt dem Navi nach zum Ort und dahinter weiter: [[Zubringer der Insel, seine Vorhänge]]. */
  const strassen = (name) => {
    const [start, ziel] = ['Erlensee', name].map((q) => places.findIndex((p) => p.name === q));
    const { node } = places[ziel];
    const trip = new Trip({ start: places[start].node, place: start, rng: mulberry32(4) });
    trip.setTarget(ziel);
    const L = new Map();
    let x = J.L0;
    for (let ende = trip.s + 200000; trip.s < ende; ) {
      const s = trip.s + 5;
      const { section: sec } = trip;
      if (sec.kind !== 'ab') x = J.L0;
      else if (sec.fork && !sec.fork.taken && sec.fork.s - s < J.decel - 20) x = sec.fork.forced || trip.planFor(sec.fork) === 'exit' ? J.L0 : 5.625;
      else if (s - sec.s0 > J.accel) x = 5.625;
      const p = trip.profile(s);
      trip.update(s, Math.min(Math.max(x, p.xmin), p.xmax));
      if (trip.section.node === node) {
        ende = Math.min(ende, trip.s + 8000);
        for (const c of trip.cur.sections) if (c.kind === 'zub' && c.node === node) L.set(c, forestRanges(trip.cur, []));
      } else if (L.size) break;
    }
    return [...L];
  };
  /** Ein Zubringer, bepflanzt wie im Spiel (world.js planProps): { zahl: { Form: Anzahl }, baeume: [[Form, Abstand, Höhe]] }. */
  const zaehle = (name) => {
    const ctx = { edge: (s, side) => side * 11, asphalt: (s, side) => side * 6, limit: (s, side) => side * Infinity, blocked: () => false, vorstadt: () => 0, st: null, fields: [], doerfer: [], kalender: null };
    const zahl = {};
    const baeume = [];
    const L = strassen(name);
    for (const [sec, vorhaenge] of L) {
      const welt = Object.create(XxlWorld.prototype, { towns: { value: { kalender: null } }, trip: { value: { cur: { sections: [sec] } } }, raten: { value: { neu() {} } } });
      const out = [];
      for (const ch of chunksOf(sec)) XxlWorld.prototype.planProps.call(welt, out, mulberry32(ch.i + 7), ctx, sec, null, null, ch, vorhaenge);
      for (let i = 0; i < out.length; i += STRIDE) {
        const [t, x, , , , hoch] = out.slice(i, i + 6);
        const form = TYPES[t];
        zahl[form] = (zahl[form] || 0) + 1;
        if (!STRAUCH.has(form) && WALD.includes(form)) baeume.push([form, Math.abs(x) - 11, hoehe[form] * hoch]);
      }
    }
    const p = places.find((q) => q.name === name);
    return { zahl, baeume, km: L.reduce((q, [c]) => q + c.len, 0) / 1000, lang: L.filter(([c]) => c.len > 1000).length, hier: gegendVon(p.cc, p.lat, p.lon) };
  };
  const text = ({ km, zahl }) => `${f2(km)} km Straße, ${Object.entries(zahl).sort((a, b) => b[1] - a[1]).map(([f, n]) => `${n} ${f}`).join(', ')}`;
  // Auf Helgoland und Sylt lässt der Wind kaum einen Baum hoch werden: Wiese, Büsche, höchstens ein paar niedrige Bäume
  for (const name of ['Helgoland', 'Sylt']) {
    const q = zaehle(name);
    const hoch = Math.max(0, ...q.baeume.map((b) => b[2]));
    const nah = q.baeume.filter((b) => b[1] < 4).length;
    ok(q.lang === 2 && q.km > 4, `${name}: Die Fahrt sieht beide langen Straßen, vom Terminal und hinter dem Ort (${q.lang} von 2)`);
    ok(q.baeume.length <= 25 * q.km && hoch < 6.5 && q.zahl.bush >= 60 * q.km, `… ${text(q)}; davon ${q.baeume.length} Bäume (höchstens 25 je km), der höchste ${f2(hoch)} m (unter 6,50 m), dazu Büsche (mindestens 60 je km)`);
    ok(!nah && Object.keys(GEGENDEN[q.hier].wald).every((b) => (BESTAENDE[b].zeilen.filter((z) => z.baum).reduce((v, z) => v + 100 / z.a, 0)) < 8), `… keine Allee (${nah} Bäume an der Straße) und kein Wald in der Gegend „${GEGENDEN[q.hier].name}“`);
  }
  // Wyk: Föhr liegt im Windschatten von Sylt und Amrum, dort stehen Bäume. Aber keine Kopfweiden und keine Pappeln
  {
    const q = zaehle('Wyk auf Föhr');
    const { zahl, baeume, km } = q;
    const reihe = baeume.filter((b) => b[1] < 4 && b[0] === 'decid');
    const dahinter = baeume.length - reihe.length;
    const g = GEGENDEN[q.hier];
    const verboten = ['kopfweide', 'weide', 'pappel'];
    const wild = [...Object.keys(g.frei), g.allee[0], ...Object.keys(g.wald).flatMap((b) => BESTAENDE[b].zeilen.flatMap((z) => Object.keys(z.arten)))].filter((a) => verboten.includes(a));
    ok(!wild.length && !zahl.kopfweide && !zahl.saeule && !zahl.weide, `Wyk auf Föhr: ${text(q)}; keine Weiden und keine Säulenpappeln, auch nicht im Wald (falsch: ${kurz([...new Set(wild)])})`);
    ok(g.allee[0] === 'linde' && reihe.length > 120 * km && dahinter > 80 * km, `… beide Seiten der Straße sind eine Allee aus Linden (${reihe.length} Bäume, mindestens 120 je km), dahinter stehen ${dahinter} weitere (mindestens 80 je km)`);
  }
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
