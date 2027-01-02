// Die Dörfer am Straßenrand (src/world/xxl/dorf.js, dorfplan.js, vorgarten.js, src/world/kit/dorfhaeuser*.js, dorfkirchen.js,
// dorfgarten.js), ohne Grafik: node tools/dorf-test.mjs
//   1. Namen: Jede Gegend hat ihre Häuser, Scheunen und Kirchen, und jedes Modell steht irgendwo. In plan/GEGENDEN.md steht
//      mit Quelle, welche Bauweise wohin gehört.
//   2. Vorbild: Wofür eine Gegend bekannt ist, das steht dort und nirgends sonst (Schwarzwaldhof, Trullo, rote Scheune).
//   3. Modelle: So groß wie angegeben, mit dem Fuß im Boden, jede Scheibe mit Nummer, in jeder Entfernung sparsam genug, und
//      die Haustür ist da, wo der Weg hinführt. Kein Fenster steckt in der Wand, und je weiter weg eine Form gezeichnet wird,
//      desto weiter liegt es davor; Häuser und Kirchen biegen sich nicht mit der Straße (sonst flimmern die Fenster).
//   4. Dörfer: Kein Haus steht im anderen, auch nicht in der engsten Kurve, kein Baum im Haus, die Kirche steht, und alles
//      bleibt auf seinem Stück. Dieselbe Stelle sieht jedes Mal gleich aus, und jede Gegend sieht anders aus.
//   5. Vorgärten: Zu jeder Haustür führt ein Weg, davor stehen weder Zaun noch Hecke noch Beet, und kein Zaun steht im Haus.
//   6. Auf der Karte: Was links und rechts der Straße liegt, ist ein Ort mit einer Form und einer Kirche, hin wie zurück. Auf
//      Feldern und in Flüssen steht nichts, der Gehweg liegt neben der Straße, sein Pflaster zeigt nach oben.
//   7. Kosten: Kein Dorf kostet die Grafikkarte mehr als der Mischwald, der bis zum 24.12.2026 überall stand.
//   8. Autobahn: Der Vorrat an Plätzen (scenery.js) reicht in jeder Gegend, auf Rampen und Überführungen steht nichts, und
//      zeigt die Karte auf beiden Seiten Siedlung, stehen auch auf beiden Seiten Häuser.
//   9. In der Welt: Auf Fahrten durch acht Gegenden stehen ihre Häuser neben der Straße, keins darauf, auf einem Weg oder in
//      einem Fluss, und sie sind gebaut, bevor man sie sieht.
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { mulberry32 } = await import('../src/util.js');
const { nodes, edges, edgeLen, places, townLen } = await import('../src/map/graph.js');
const { loadLandscape } = await import('../src/map/landscape.js');
const { GEGENDEN } = await import('../src/world/xxl/gegend.js');
const { WAHRZEICHEN_AB, ueberhang } = await import('../src/world/xxl/ortsrand.js');
const { ART, BESTAENDE } = await import('../src/world/xxl/bestand.js');
const { sectionCover } = await import('../src/world/xxl/landcover.js');
const D = await import('../src/world/xxl/dorf.js');
const { doerferAn, imDorf } = await import('../src/world/xxl/dorfplan.js');
const { BANKETT, BELAG, GEHWEG, VORN } = await import('../src/world/xxl/vorgarten.js');
const { fieldsOf, inField } = await import('../src/world/xxl/fieldplan.js');
const { bridgesOf, inWater } = await import('../src/world/xxl/bridgeplan.js');
const { VIS } = await import('../src/world/xxl/querschnitt.js');
const { MUSTER } = await import('../src/world/xxl/fieldtex.js');
const { buildPiece } = await import('../src/world/xxl/roadkit.js');
const { BAUTEN, dorfbaute } = await import('../src/world/kit/dorfbauten.js');
const { EINGANG } = await import('../src/world/kit/dorfeingang.js');
const { GARTEN, ZAEUNE } = await import('../src/world/kit/dorfgarten.js');
const { KIRCHEN } = await import('../src/world/kit/dorfkirchen.js');
const { WAND, DACHTON, DorfBau, eingangVon } = await import('../src/world/kit/dorfbau.js');
const { DORF: ALLE, FLUR, WALD, grundform, stueckKosten } = await import('../src/world/xxl/pflanzen.js');
/** Jeder Bau einmal; ALLE nennt auch die Winterfassungen der Häuser mit Blumen (gartenjahr-test.mjs). */
const DORF = Object.keys(BAUTEN);
const { Scenery, onBridgeLand } = await import('../src/world/scenery.js');

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const pct = (v) => `${(100 * v).toFixed(0)} %`;
/**
 * Wie die Fenster eines Baus in der Form stufe vor seiner Wand liegen: { zahl, zu, eng }. zu: so viele stecken in der Wand
 * (gleichauf mit ihnen liegt bis 8 cm davor etwas) oder hinter etwas anderem (bis 30 cm davor; Sims und Pfeiler decken nur
 * einen Rand ab, ein tiefes Reetdach hängt weiter vorn). eng: So dicht liegt das knappste vor der Fläche hinter ihm (m); was
 * schräg durch die Ebene geht, wie der Rand eines Reetdachs, schneidet nur eine Linie hinein.
 */
function fensterVon(m, stufe) {
  const b = new DorfBau(stufe);
  m.baue(b);
  const G = b.done({ kind: 'dorf' });
  const dreiecke = (geo) => {
    if (!geo) return [];
    const P = geo.attributes.position;
    const I = geo.index;
    return Array.from({ length: (I ? I.count : P.count) / 3 }, (_, i) => {
      const v = [0, 1, 2].map((k) => (I ? I.getX(i * 3 + k) : i * 3 + k));
      const [a, c, d] = v.map((q) => new THREE.Vector3().fromBufferAttribute(P, q));
      const n = c.clone().sub(a).cross(d.clone().sub(a));
      const f = n.length() / 2;
      return { a, c, d, n: n.normalize(), f, w: n.dot(a), ecke: v[0], box: new THREE.Box3().setFromPoints([a, c, d]).expandByScalar(0.4) };
    }).filter((T) => T.f > 1e-6);
  };
  const wand = [G.tint, G.roof, G.fixed].flatMap(dreiecke);
  const glanz = dreiecke(G.gloss);
  const [p, q, u, w] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const seite = (e, g, n) => u.subVectors(g, e).cross(w.subVectors(q, e)).dot(n) >= -1e-6;
  let [zu, eng] = [0, Infinity];
  for (const [von, bis] of b.scheiben) {
    // (ohne die Fensterbank: Ihre Unterseite darf dicht über einem Dach liegen)
    const glas = glanz.filter((T) => T.ecke >= von && T.ecke < bis && Math.abs(T.n.y) < 0.5);
    const box = new THREE.Box3();
    for (const T of glas) box.union(T.box);
    const nah = wand.filter((D) => D.box.intersectsBox(box));
    let [punkte, dicht, davor] = [0, 0, 0];
    for (const T of glas) {
      for (const [i, k] of [[1 / 3, 1 / 3], [0.06, 0.06], [0.88, 0.06], [0.06, 0.88], [0.47, 0.06], [0.06, 0.47], [0.47, 0.47]]) {
        p.copy(T.a).multiplyScalar(1 - i - k).addScaledVector(T.c, i).addScaledVector(T.d, k);
        punkte++;
        let vorn = Infinity;
        for (const D of nah) {
          const nn = T.n.dot(D.n);
          if (nn < 0.9 || !D.box.containsPoint(p)) continue;
          const t = (D.w - D.n.dot(p)) / nn;
          q.copy(p).addScaledVector(T.n, t);
          if (Math.abs(t) > 0.4 || !seite(D.a, D.c, D.n) || !seite(D.c, D.d, D.n) || !seite(D.d, D.a, D.n)) continue;
          if (t > 1e-6) vorn = D.f > 0.4 ? Math.min(vorn, t) : vorn;
          else if (nn > 0.985) eng = Math.min(eng, -t);
        }
        if (vorn < 0.08) dicht++;
        if (vorn < 0.3) davor++;
      }
    }
    if (dicht > punkte * 0.04 || davor > punkte * 0.6) zu++;
  }
  return { zahl: b.scheiben.length, zu, eng };
}
const kurz = (L, n = 6) => (L.length > n ? `${L.slice(0, n).join('; ')} … (${L.length})` : L.join('; ')) || 'keine';
await loadLandscape();
const SCHLUESSEL = Object.keys(D.DOERFER);
const HAEUSER = DORF.filter((n) => !KIRCHEN[n] && !GARTEN[n]);
/** Was wirklich gebaut ist: Straßendörfer, Siedlungen … auch in Gegenden, die beides kennen. */
const FAELLE = SCHLUESSEL.flatMap((key) => Object.keys(D.DOERFER[key].form).map((form) => [key, form]));

/** So heißt ein Haus oder eine Kirche in plan/GEGENDEN.md, und diese Formen gehören dazu. */
const NAME = {
  Hallenhaus: 'hallenhaus heidehaus', Gulfhaus: 'gulfhof', Haubarg: 'haubarg', Friesenhaus: 'friesenhaus', 'Altländer Hof': 'altlaender',
  Backsteinhaus: 'klinkerhaus backsteinhof backsteinscheune', Kossätenhaus: 'kossaetenhaus', Feldsteinscheune: 'feldsteinscheune', Spreewaldhaus: 'spreewaldhaus',
  Umgebindehaus: 'umgebinde', Erzgebirgshaus: 'erzhaus', Dreiseithof: 'sachsenhof thueringerhof', Hofreite: 'frankenhof hessenhof pfalzhof',
  Fachwerkhaus: 'fachwerkhof fachwerkgiebel fachwerkscheune', 'Bergisches Haus': 'bergischhaus', Schieferhaus: 'schieferhaus', 'Trierer Einhaus': 'einhaus',
  Winzerhaus: 'moselhaus', Zechenhaus: 'zechenhaus', 'Böhmischer Hof': 'boehmenhof', Jurahaus: 'jurahaus', Waldlerhaus: 'waldlerhaus', Einfirsthof: 'einfirsthof',
  'Allgäuer Hof': 'allgaeuer', Schwarzwaldhaus: 'schwarzwaldhof', 'Oberschwäbischer Hof': 'oberschwabe', Stadel: 'stadel', Vierkanthof: 'vierkanter',
  Streckhof: 'streckhof', Presshaus: 'presshaus', 'Berner Bauernhaus': 'bernerhaus', Engadinerhaus: 'engadinerhaus', Stolpboerderij: 'stolp', Rijtjeshuis: 'rijtjes',
  Langgevelboerderij: 'langgevel', Vierkantshoeve: 'hoeve', 'Longère': 'longere', 'Chaumière': 'chaumiere', Mas: 'mas', Masia: 'masia', Cortijo: 'cortijo',
  'Haus mit Galerie': 'galerihaus', 'Casa colonica': 'colonica', Cascina: 'cascina', Masseria: 'masseria', Trullo: 'trulli', 'Maltesisches Haus': 'maltahaus',
  'Häuser in Kroatien': 'karsthaus gorskihaus slawonienhof', Cottage: 'cottage', 'Doppelhaus und Reihenhaus': 'semi terrace', 'Cotswold-Haus': 'cotswold',
  'Oast House': 'oast', Croft: 'croft irlandhaus', 'Falunrotes Haus': 'falu rotescheune', 'Norwegisches Holzhaus': 'norsk', Stabbur: 'stabbur',
  Rintamamiestalo: 'rintama', 'Dänischer Hof': 'daenenhof daenenhaus', 'Holzhaus in Podlachien': 'podlasie', 'Litauisches Holzhaus': 'litauen', Farmhouse: 'farmhouse',
  'Rote Scheune': 'redbarn', Getreidesilos: 'getreidesilos', 'Ranch House': 'ranchhaus', 'Haus in Florida und Kalifornien': 'bungalow stuccohaus', Colonial: 'colonial',
  'Craftsman-Haus': 'craftsman', 'Adobe-Haus': 'adobe', Südstaatenhaus: 'suedstaatenhaus', 'Shotgun House': 'shotgun', 'Log Cabin': 'logcabin',
  'Haus in Mexiko': 'mexcubo', 'Holzhaus der Karibik': 'karibik', 'Jordanisches Haus': 'jordanhaus', 'Haus aus Tuff': 'tuffhaus', 'Kapholländisches Haus': 'kapholland',
  Minka: 'minka japanhaus',
  Siedlungshaus: 'siedlungshaus', 'Einfamilienhaus von heute': 'neubau polenneu japanneu nlhaus pavillon', 'Mietshaus und Würfelhaus': 'mietshaus kostka',
  'Haus an der Dorfstraße': 'bourghaus flandernreihe ferme', 'Villa und Palazzina': 'bastide villa palazzina', 'Haus der Meseta und Monte': 'mesetahaus monte',
  'Steinhaus mit Erkern': 'steinvilla',
  Zwiebelturm: 'zwiebelturm', 'Spitzer Helm über vier Giebeln': 'spitzturm', Feldsteinkirche: 'feldsteinkirche', Backsteinkirche: 'backsteinkirche',
  'Kirche der Marsch': 'friesenkirche', 'Vierkantiger Turm mit Schieferspitze': 'schieferspitze', Fachwerkkirche: 'fachwerkkirche',
  'Weiße Kirche mit Schieferdach': 'schieferkirche', 'Turm mit Haube': 'haubenkirche', 'Turm mit Satteldach': 'kaesbissen', 'Dänische Dorfkirche': 'treppengiebel',
  'Kirche mit Campanile': 'campanile', Pieve: 'pieve', 'Kirche der Provence': 'provencekirche', 'Kirche Kastiliens': 'mesetakirche',
  'Weiße Kirche des Südens': 'weisskirche', Kuppelkirche: 'kuppelkirche', 'Kirche mit Nadelturm': 'nadelturm', 'Englische Dorfkirche': 'zinnenturm',
  'Kirche aus Bruchstein': 'bruchsteinkirche', 'Schwedische Kirche': 'schwedenkirche', 'Norwegische Holzkirche': 'norwegenkirche', 'Finnische Holzkirche': 'finnenkirche',
  'Holzkirche im Baltikum': 'holzkirche', 'Meeting House': 'meetinghouse', 'Landkirche der USA': 'landkirche', Missionskirche: 'mission',
  Kreuzkuppelkirche: 'kreuzkuppel', 'Kirche am Kap': 'kapkirche', Moschee: 'moschee', Schrein: 'schrein',
};
/** Gebiete, in denen ein Teil einer Gegend anders baut (dorf.js UNTER). */
const GEBIET = {
  graubuenden: 'Graubünden und Liechtenstein', berneroberland: 'Berner Oberland', savoyen: 'Savoyen und Aostatal', oberoesterreich: 'Oberösterreich', vogesen: 'Vogesen',
  limburg: 'Niederländisch Limburg', pommern: 'Pommern', bretagne: 'Bretagne', normandie: 'Normandie', picardie: 'Picardie', schonen: 'Schonen', dalmatien: 'Dalmatien',
  apulien: 'Apulien', andalusien: 'Andalusien', cotswolds: 'Cotswolds', kent: 'Kent', nordengland: 'Nordengland', louisiana: 'Louisiana',
};

// --- 1. Namen ----------------------------------------------------------------------------------------------------------
console.log(`1. ${Object.keys(GEGENDEN).length} Gegenden, ${SCHLUESSEL.length} Dörfer, ${HAEUSER.length} Häuser und Scheunen, ${Object.keys(KIRCHEN).length} Kirchen`);
{
  const unter = Object.values(D.UNTER).flat().map(([k]) => k);
  const ohne = [...Object.keys(GEGENDEN), ...unter].filter((k) => !D.DOERFER[k]);
  const zuviel = SCHLUESSEL.filter((k) => !GEGENDEN[k] && !unter.includes(k));
  const fremd = [];
  const da = new Set();
  for (const key of SCHLUESSEL) {
    const v = D.dorfVon(key);
    for (const n of v.arten) BAUTEN[n] ? da.add(n) : fremd.push(`${key}: ${n}`);
    for (const n of Object.keys(v.kirche)) if (!KIRCHEN[n]) fremd.push(`${key}: Kirche ${n}`);
    for (const n of [...Object.keys(v.haus), ...Object.keys(v.neben)]) if (KIRCHEN[n]) fremd.push(`${key}: Haus ${n}`);
    for (const f of Object.keys(v.form)) if (!D.FORMEN[f]) fremd.push(`${key}: Form ${f}`);
    if (!D.PUTZ[v.putz]) fremd.push(`${key}: Putz ${v.putz}`);
  }
  ok(!ohne.length && !zuviel.length && !fremd.length, `jede Gegend hat ihr Dorf, und alles darin gibt es (ohne: ${kurz(ohne)}; ohne Gegend: ${kurz(zuviel)}; unbekannt: ${kurz(fremd)})`);
  const uebrig = [...DORF.filter((n) => !da.has(n)), ...Object.keys(D.FORMEN).filter((f) => !SCHLUESSEL.some((k) => f in D.DOERFER[k].form)), ...Object.keys(D.PUTZ).filter((p) => !SCHLUESSEL.some((k) => D.DOERFER[k].putz === p))];
  ok(!uebrig.length, `alles, was gebaut ist, steht irgendwo (übrig: ${kurz(uebrig)})`);
  const doppelt = ALLE.filter((n) => WALD.filter((m) => m === n).length > 1 || FLUR.has(n));
  ok(!doppelt.length, `kein Haus heißt wie eine Pflanze oder ein Tier (${kurz(doppelt)})`);
  const viele = SCHLUESSEL.filter((k) => D.dorfVon(k).arten.filter((n) => !GARTEN[n]).length > 7 || D.dorfVon(k).arten.length > 12);
  ok(!viele.length, `kein Dorf braucht mehr als 7 Formen für seine Häuser und 5 für seine Gärten (${kurz(viele)})`);
  // die Gärten (vorgarten.js VORN)
  const schief = [];
  const beläge = (v) => [v.weg, v.einfahrt].filter((b) => !BELAG[b]);
  for (const k of SCHLUESSEL) {
    const v = VORN[k];
    if (!v) {
      schief.push(`${k} ohne Gärten`);
      continue;
    }
    schief.push(...beläge(v).map((b) => `${k}: Belag ${b}`), ...Object.keys(v.zaun).filter((z) => z !== 'offen' && !ZAEUNE.includes(z)).map((z) => `${k}: Zaun ${z}`));
    if (v.hof && !ZAEUNE.includes(v.hof)) schief.push(`${k}: Hof ${v.hof}`);
    if (!v.bluete?.length) schief.push(`${k} ohne Blüten`);
  }
  schief.push(...Object.keys(VORN).filter((k) => !D.DOERFER[k]).map((k) => `Gärten für ${k}`), ...Object.values(BELAG).filter((b) => (b.stein ? !['platte', 'pflaster'].includes(b.stein) : !MUSTER[b.muster])).map((b) => `Belag ${b.stein ?? b.muster}`));
  ok(!schief.length, `jede Gegend hat ihre Vorgärten, und alles darin gibt es (${kurz(schief)})`);
  // Die Liste mit den Quellen: die bis zu drei Gegenden, in denen etwas den größten Anteil hat, wie in „Im Spiel vor allem in“
  const plan = readFileSync(new URL('../plan/GEGENDEN.md', import.meta.url), 'utf8');
  const teil = plan.slice(plan.indexOf('## Die Dörfer'), plan.indexOf('## Windräder')).split('\n');
  const summe = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const anteil = (v, L) => Math.max(...[v.haus, v.neben, v.kirche].filter(summe).map((o) => L.reduce((a, n) => a + (o[n] ?? 0), 0) / summe(o)));
  const vorAllem = (L) => SCHLUESSEL.map((k, i) => [GEBIET[k] ?? GEGENDEN[k].name, anteil(D.DOERFER[k], L), i])
    .filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, 3).map(([k]) => k).join(', ');
  const zeile = (n) => teil.find((z) => z.startsWith(`| ${n} |`)) ?? '';
  const [ohneQuelle, anders] = [[], []];
  for (const [n, formen] of Object.entries(NAME)) {
    if (!/\]\(https:\/\//.test(zeile(n))) ohneQuelle.push(n);
    const soll = `| ${n} | ${vorAllem(formen.split(' '))} |`;
    if (!zeile(n).startsWith(soll)) anders.push(soll);
  }
  const genannt = Object.values(NAME).flatMap((f) => f.split(' '));
  const stumm = DORF.filter((n) => !GARTEN[n] && genannt.filter((m) => m === n).length !== 1);
  ok(teil.length > 100 && !ohneQuelle.length && !anders.length && !stumm.length, `plan/GEGENDEN.md nennt zu allen ${genannt.length} Häusern und Kirchen in ${Object.keys(NAME).length} Zeilen, wo sie im Spiel vor allem stehen und woher das bekannt ist (ohne Quelle: ${kurz(ohneQuelle)}; anders: ${kurz(anders, 3)}; nicht genannt: ${kurz(stumm)})`);
}

// --- 2. Vorbild --------------------------------------------------------------------------------------------------------
console.log('2. Vorbild');
{
  /** Bauten, an denen man eine Gegend erkennt, und die Dörfer, in denen sie stehen dürfen (Quellen: plan/GEGENDEN.md). */
  const NUR = {
    haubarg: 'marsch', friesenhaus: 'marsch nordseeinsel foehr', gulfhof: 'marsch moor', altlaender: 'altesland', spreewaldhaus: 'spreewald', umgebinde: 'oberlausitz', thueringerhof: 'thueringen',
    schieferhaus: 'thueringerwald', schwarzwaldhof: 'schwarzwald', jurahaus: 'fraenkischealb', moselhaus: 'mosel weinrhein', waldlerhaus: 'oberpfalz bayerwald', vierkanter: 'oberland oberoesterreich',
    allgaeuer: 'bodensee oberschwaben alpen', engadinerhaus: 'graubuenden', bernerhaus: 'mittelland berneroberland', stolp: 'polder', langgevel: 'flandern', chaumiere: 'normandie', mas: 'provence',
    masia: 'mittelmeer', cascina: 'poebene', trulli: 'apulien', cortijo: 'meseta andalusien', galerihaus: 'atlantik', maltahaus: 'malta', streckhof: 'wien steiermark', stabbur: 'norwegen',
    falu: 'schweden norwegen finnland lappland schonen', cotswold: 'england cotswolds', oast: 'kent', croft: 'schottland', irlandhaus: 'irland', podlasie: 'masowien litauen',
    redbarn: 'praerie neuengland grosseseen', meetinghouse: 'neuengland', shotgun: 'suedstaaten louisiana', adobe: 'suedwesten grossesbecken mexiko', logcabin: 'rockies pazifik',
    minka: 'japan', schrein: 'japan', kapholland: 'kap', jordanhaus: 'jordanien', moschee: 'jordanien', tuffhaus: 'armenien', kreuzkuppel: 'armenien', karibik: 'karibik',
    wasserturm: 'suedstaaten louisiana texas praerie rockies grossesbecken', rijtjes: 'polder veluwe limburg',
  };
  const falsch = [];
  for (const [name, wo] of Object.entries(NUR)) {
    const soll = wo.split(' ').sort().join(' ');
    const ist = SCHLUESSEL.filter((k) => D.dorfVon(k).arten.includes(name)).sort().join(' ');
    if (ist !== soll) falsch.push(`${name}: ${ist || 'nirgends'} statt ${soll}`);
  }
  ok(!falsch.length, `${Object.keys(NUR).length} Bauten stehen dort, wo es sie gibt, und nirgends sonst (falsch: ${kurz(falsch, 3)})`);
  // keine zwei Gegenden haben dasselbe Dorf
  const bild = (k) => JSON.stringify([D.DOERFER[k].haus, D.DOERFER[k].neben, D.DOERFER[k].kirche, D.DOERFER[k].form, D.DOERFER[k].putz, VORN[k].zaun, VORN[k].pflaster]);
  const gleich = SCHLUESSEL.filter((k, i) => SCHLUESSEL.slice(0, i).some((q) => bild(q) === bild(k)));
  ok(!gleich.length, `kein Dorf gleicht dem einer anderen Gegend (gleich: ${kurz(gleich)})`);
}

// --- 3. Modelle --------------------------------------------------------------------------------------------------------
console.log('3. Modelle');
const netze = new Map(ALLE.map((n) => [n, dorfbaute(n)]));
{
  const falsch = [];
  const teuer = [];
  const dunkel = [];
  let [summe, zahl] = [[0, 0, 0], 0];
  for (const [name, g] of netze) {
    const art = grundform(name);
    const { position: P, normal: N, color: C, cwForm: W, fenster: F } = g.attributes;
    const U = g.userData;
    // (Kirche und Wasserturm stehen einmal im Dorf, Häuser und Gärten oft)
    const zeichnet = KIRCHEN[art] || /^wasser/.test(art) ? [4300, 1400, 560] : GARTEN[art] ? [900, 260, 90] : [5200, 1300, 370];
    if (![P, N, C, W, F].every((A) => A && A.count === P.count && [...A.array].every(Number.isFinite))) falsch.push(`${name}: Attribute`);
    if (!U.formen?.every((f) => f?.count > 0)) falsch.push(`${name}: ${U.formen?.length} Formen`);
    const tri = U.formen.map((f) => f.count / 3);
    if (!GARTEN[art]) {
      tri.forEach((t, i) => (summe[i] += t));
      zahl++;
    }
    tri.forEach((t, i) => t > zeichnet[i] && teuer.push(`${name} Form ${i}: ${t}`));
    const nummern = [new Set(), new Set(), new Set()];
    const box = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
    U.formen.forEach((f, i) => {
      for (let j = f.start; j < f.start + f.count; j++) {
        const v = g.index ? g.index.getX(j) : j;
        const m = F.getX(v);
        if (!(m === 0 || m === -1 || m === WAND || m === DACHTON || (Number.isInteger(m) && m >= 1 && m <= 97))) falsch.push(`${name}: fenster ${m}`);
        if (m >= 1 || m === -1) nummern[i].add(m);
        if (i) continue;
        const [x, y, z] = [P.getX(v), P.getY(v), P.getZ(v)];
        box[4] = Math.min(box[4], y);
        box[5] = Math.max(box[5], y);
        if (y > 2.2) continue; // (was höher hinausragt, Dach und Laube, stößt an nichts)
        box[0] = Math.min(box[0], x);
        box[1] = Math.max(box[1], x);
        box[2] = Math.min(box[2], z);
        box[3] = Math.max(box[3], z);
      }
    });
    const [w, t] = BAUTEN[art].mass;
    const ueber = Math.max(-box[0] - w / 2, box[1] - w / 2, -box[2] - t / 2, box[3] - t / 2);
    const leer = Math.min(w / 2 + box[0], w / 2 - box[1], t / 2 + box[2], t / 2 - box[3]);
    if (ueber > 0.45) falsch.push(`${name} ragt ${ueber.toFixed(1)} m aus seinem Grundriss`);
    if (leer > 2.6) falsch.push(`${name}: Grundriss ${leer.toFixed(1)} m zu groß`);
    if (box[4] > 0.02 || box[4] < -1.2 || box[5] < 0.8) falsch.push(`${name} steht von ${box[4].toFixed(2)} bis ${box[5].toFixed(1)} m`);
    // Nachts brennt in jeder Form dasselbe Licht: Was fern leuchtet, gibt es auch nah
    const fremd = [1, 2].flatMap((i) => [...nummern[i]].filter((m) => !nummern[0].has(m)));
    if (fremd.length > nummern[0].size * 0.25) dunkel.push(`${name}: ${fremd.length} von ${nummern[0].size}`);
    if (HAEUSER.includes(art) && nummern[0].size < 2 && /haus|hof|halle|giebel|cottage|villa/.test(name)) dunkel.push(`${name} ohne Fenster`);
  }
  ok(!falsch.length, `alle ${netze.size} Modelle stehen mit dem Fuß im Boden auf ihrem Grundriss, jede Ecke weiß, ob sie Wand, Dach oder Fenster ist (${kurz([...new Set(falsch)], 4)})`);
  ok(!teuer.length, `ein Haus hat im Schnitt ${summe.map((v) => Math.round(v / zahl)).join(', ')} Dreiecke (nah, ab 120 m, ab 300 m), keins zu viele (${kurz(teuer)})`);
  ok(!dunkel.length, `kein Fenster geht an, nur weil man näher kommt (${kurz(dunkel)})`);
  const tueren = Object.keys(BAUTEN).filter((n) => !GARTEN[n]).filter((n) => JSON.stringify(eingangVon(BAUTEN[n])) !== JSON.stringify(EINGANG[n] ?? null));
  ok(!tueren.length, `kit/dorfeingang.js nennt die Türen und Tore, die gebaut sind (veraltet: ${kurz(tueren)})`);
  // Testfahrt 24.12.2026: „Die Fenster dieser Kirchen auf der linken Seite flimmern - auch bei Stillstand“. Nah genügen ein
  // paar Millimeter vor der Wand; ab 120 m und erst recht ab 300 m trennt der Tiefenpuffer so wenig nicht mehr
  const LUFT = [0.0035, 0.06, 0.16];
  const [stecken, knapp, biegt] = [[], [], []];
  const eng = [Infinity, Infinity, Infinity];
  let glas = 0;
  for (const [name, g] of netze) {
    const garten = GARTEN[grundform(name)];
    if (garten ? g.attributes.cwSteifA : !g.attributes.cwSteifA || !(g.userData.steif > 1)) biegt.push(name);
    if (garten) continue;
    for (const i of [0, 1, 2]) {
      const r = fensterVon(BAUTEN[grundform(name)], i);
      glas += r.zahl;
      eng[i] = Math.min(eng[i], r.eng);
      if (r.zu) stecken.push(`${name} Form ${i}: ${r.zu} von ${r.zahl}`);
      if (r.eng < LUFT[i]) knapp.push(`${name} Form ${i}: ${(r.eng * 1000).toFixed(0)} mm`);
    }
  }
  ok(!stecken.length && glas > 6000, `von ${glas} Fenstern in drei Formen steckt keins in der Wand oder hinter ihr (falsch: ${kurz(stecken)})`);
  ok(!knapp.length, `sie liegen mindestens ${eng.map((v) => (v * 1000).toFixed(0)).join(', ')} mm vor der Wand (nah, ab 120 m, ab 300 m; zu knapp: ${kurz(knapp)})`);
  ok(!biegt.length, `jedes Haus und jede Kirche bleibt in der Kurve steif, Zäune und Hecken folgen ihr (falsch: ${kurz(biegt)})`);
}

// --- 4. Dörfer ---------------------------------------------------------------------------------------------------------
console.log('4. Dörfer');
/** Ein Stück Dorf wie in dorfplan.js, ohne Karte. */
function stueck(key, form, wo, side, keim, { a = 1.5, b = 108.5, kirche = 55 } = {}) {
  const P = { bauten: [], baeume: [], vorn: [], wege: [], gehwege: [] };
  P.erste = D.siedle(key, mulberry32(keim), a, b, {
    wo, form, side, kirche, put: (...q) => P.bauten.push(q) > 0, baum: (...q) => P.baeume.push(q),
    ...(wo === 'land' && { vorn: (...q) => P.vorn.push(q), pfad: (w) => P.wege.push(w), gehweg: (...q) => P.gehwege.push(q) }),
  });
  return P;
}
const KEIME = [11, 222, 3333];
{
  const falsch = [];
  const ohneKirche = [];
  const leer = [];
  let [zahl, baeume, kirchen, eng] = [0, 0, 0, Infinity];
  for (const [key, form] of FAELLE) for (const wo of ['land', 'ab']) {
    let hier = 0;
    for (const [i, keim] of KEIME.entries()) {
      const [a, b] = wo === 'land' ? [1.5, 108.5] : [1.5, 98.5];
      const P = stueck(key, form, wo, i % 2 ? -1 : 1, keim, { a, b });
      const wo0 = `${key}/${form}/${wo}/${keim}`;
      hier += P.bauten.filter(([n]) => !GARTEN[n]).length;
      P.bauten.some(([n]) => KIRCHEN[n]) ? kirchen++ : ohneKirche.push(wo0);
      if (JSON.stringify(P) !== JSON.stringify(stueck(key, form, wo, i % 2 ? -1 : 1, keim, { a, b }))) falsch.push(`${wo0} ist beim zweiten Mal anders`);
      const { k, weg } = D.KURVE[wo];
      P.bauten.forEach(([n, o], x) => {
        zahl++;
        const E = D.eckpunkte(o);
        if (E.some(([d, s]) => s < a - 0.01 || s > b + 0.01)) falsch.push(`${n} ragt über sein Stück: ${wo0}`);
        if (E.some(([d]) => d < (wo === 'land' ? 0.5 : 20))) falsch.push(`${n} steht an der Straße: ${wo0}`);
        for (const [m, q] of P.bauten.slice(0, x)) {
          // innen in der engsten Kurve rücken beide zusammen (dorf.js KURVE), im engen Dorf bis sie sich berühren
          const f = Math.max(0.2, 1 - ((o.d + q.d) / 2 + weg) * (form === 'eng' ? k / 2 : k));
          const L = D.lueckeZu(o, q, f);
          eng = Math.min(eng, L);
          if (L < 0.5) falsch.push(`${n} in ${m}: ${wo0}`);
        }
      });
      for (const [d, s, m, art] of P.baeume) {
        baeume++;
        if (art) continue; // (die Dorflinde steht in ihrer Bank, der Kirchbaum auf seinem Platz)
        for (const [n, o] of P.bauten) if (D.abstandZu(o, d, s) < 3.35 * m) falsch.push(`Baum in ${n}: ${wo0}`);
      }
    }
    if (hier < 6) leer.push(`${key}/${form}/${wo}: ${hier}`);
  }
  ok(!falsch.length && zahl > 6000, `${zahl} Bauten und ${baeume} Bäume in ${FAELLE.length} Dörfern an Landstraße und Autobahn: keiner im anderen, auch nicht in der engsten Kurve (engste Lücke ${eng.toFixed(1)} m; falsch: ${kurz([...new Set(falsch)], 4)})`);
  ok(!leer.length && ohneKirche.length < kirchen * 0.02, `überall stehen Häuser, und wo eine Kirche hingehört, steht sie (${kirchen} Kirchen; ohne: ${kurz(ohneKirche)}; fast leer: ${kurz(leer)})`);
}

// --- 5. Vorgärten ------------------------------------------------------------------------------------------------------
console.log('5. Vorgärten');
{
  const M = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const falsch = [];
  const zahlen = { tuer: 0, weg: 0, zaun: 0, beet: 0, tor: 0 };
  let [lang, offen] = [0, 0];
  for (const [key, form] of FAELLE) for (const side of [-1, 1]) for (const keim of KEIME) {
    const P = stueck(key, form, 'land', side, keim + side);
    const wo = `${key}/${form}/${side}/${keim}`;
    const zaeune = P.vorn.filter(([n]) => ZAEUNE.includes(n));
    zahlen.zaun += zaeune.length;
    zahlen.beet += P.vorn.filter(([n]) => n === 'beet').length;
    for (const [n, , , l] of zaeune) {
      lang = Math.max(lang, l);
      if (l < 0.3 || l > 1.4) falsch.push(`${n} ${l.toFixed(2)} mal so lang wie sein Modell: ${wo}`);
    }
    for (const [name, o] of P.bauten) for (const [n, q] of P.vorn) {
      // (Hofmauern stoßen an die Wände, Beete liegen davor)
      const L = D.lueckeZu(o, q);
      if (L < (ZAEUNE.includes(n) || n === 'hoftor' ? -0.5 : n === 'beet' ? -0.75 : 0)) falsch.push(`${n} ${(-L).toFixed(1)} m tief in ${name}: ${wo}`);
    }
    for (const { name, o, dreh, platz } of P.erste) {
      if (platz || Math.cos(dreh) < 0.9 || !EINGANG[name]) continue;
      // die Haustür, gerechnet wie das Haus steht (forest.js addProp): x = Rand + side · d, z = −s
      M.makeRotationY(side < 0 ? Math.PI / 2 - dreh : dreh - Math.PI / 2);
      for (const [x, z] of EINGANG[name].tuer ?? []) {
        p.set(x, 0, z).applyMatrix4(M);
        const [d, s] = [o.d + side * p.x, o.s - p.z];
        zahlen.tuer++;
        const weg = P.wege.find((w) => w.s0 < s - 0.4 && w.s1 > s + 0.4 && w.d0 <= -BANKETT + 0.01 && Math.abs(w.d1 - d) < 0.3);
        weg ? zahlen.weg++ : falsch.push(`kein Weg zur Tür von ${name}: ${wo}`);
        const davor = P.vorn.filter(([, q]) => q.d < d && D.lueckeZu(D.grundriss(d / 2, s, 0.9, d), q) < 0);
        if (davor.length) falsch.push(`${davor[0][0]} vor der Tür von ${name}: ${wo}`);
      }
      const T = EINGANG[name].tor;
      if (T) {
        p.set(T[0], 0, T[1]).applyMatrix4(M);
        const [d, s] = [o.d + side * p.x, o.s - p.z];
        zahlen.tor++;
        const davor = P.vorn.filter(([, q]) => q.d < d && D.lueckeZu(D.grundriss(d / 2, s, T[2] * 0.9, d), q) < 0);
        if (davor.length) falsch.push(`${davor[0][0]} vor dem Tor von ${name}: ${wo}`);
      }
    }
    for (const w of P.wege) for (const [d, s, , art] of P.baeume) if (!art && s > w.s0 - 0.3 && s < w.s1 + 0.3 && d < w.d1 + 0.3) falsch.push(`Baum auf einem Weg: ${wo}`);
    // ein Gehweg vor jeder Häuserreihe, wo es ihn gibt
    if (GEHWEG[form] && VORN[key].pflaster && !P.gehwege.length) offen++;
  }
  ok(!falsch.length && zahlen.tuer > 2500, `zu ${zahlen.weg} von ${zahlen.tuer} Haustüren führt ein Weg, davor und vor ${zahlen.tor} Toren steht nichts (${zahlen.zaun} Stück Zaun, ${zahlen.beet} Beete; falsch: ${kurz([...new Set(falsch)], 4)})`);
  ok(!offen, `vor jeder Häuserreihe liegt ein Gehweg, wo es in der Gegend welche gibt (ohne: ${offen})`);
}

// --- 6. Auf der Karte --------------------------------------------------------------------------------------------------
console.log('6. Auf der Karte');
const strecken = edges.filter((e) => e.kind === 'land').map((e) => [0, 1].map((r) => {
  const [von, nach] = r ? [e.b, e.a] : [e.a, e.b];
  const len = edgeLen(e);
  const [borderFrom, borderTo] = [nodes[von].cc, nodes[nach].cc];
  // (die Grenze liegt wie im Spiel in der Mitte: game/trip.js)
  return { kind: 'land', profile: 'land', de: e.i * 2 + r, s0: 0, s1: len, len, node: nach, link: {}, ...(borderFrom !== borderTo && { borderS: Math.round(len / 2), borderFrom, borderTo }) };
}));
{
  const falsch = [];
  const ohneKirche = [];
  const anders = [];
  const orte = []; // [Abschnitt, Dörfer], zum Bauen
  const alle = []; // dasselbe von jedem Abschnitt mit einem Dorf
  const zahlen = { orte: 0, bauten: 0, kirchen: 0, km: 0, wege: 0 };
  const [zufall, gezogen] = [Math.random, []];
  Math.random = () => (gezogen.push(1), 0.5);
  for (const hinrueck of strecken) {
    const plaene = hinrueck.map((sec) => doerferAn(sec));
    for (const [r, sec] of hinrueck.entries()) {
      const P = plaene[r];
      if (!P.length) continue;
      if (JSON.stringify(doerferAn({ ...sec })) !== JSON.stringify(P)) falsch.push(`${sec.de} ist beim zweiten Mal anders`);
      if (P.length > orte.length % 4) orte.push([sec, P]);
      alle.push([sec, P]);
      const [wasser, felder] = [bridgesOf(sec), fieldsOf(sec)];
      for (const { side, r0, r1, plan } of P) {
        const kante = side > 0 ? VIS.land.aR + VIS.land.verge : VIS.land.aL - VIS.land.verge;
        zahlen.orte++;
        zahlen.km += (r1 - r0) / 1000;
        zahlen.wege += plan.wege.length;
        plan.bauten.forEach(([n, o], x) => {
          zahlen.bauten++;
          const wo = `${n} an ${sec.de} bei ${o.s.toFixed(0)}`;
          const E = D.eckpunkte(o);
          if (E.some(([, s]) => s < r0 || s > r1)) falsch.push(`${wo} neben seinem Dorf`);
          if (E.some(([d, s]) => inWater(wasser, kante + side * d, sec.s0 + s, 1))) falsch.push(`${wo} im Fluss`);
          if (E.some(([d, s]) => inField(felder, side, d, sec.s0 + s, 0))) falsch.push(`${wo} auf dem Acker`);
          for (const [m, q] of plan.bauten.slice(Math.max(0, x - 40), x)) if (D.lueckeZu(o, q) < 0.9) falsch.push(`${wo} in ${m}`);
          // das hohe Gras macht einen Bogen darum (saum.js)
          if (!imDorf(P, side, o.d, o.s)) falsch.push(`Gras in ${wo}`);
        });
        for (const w of plan.wege) if (!imDorf(P, side, (w.d0 + w.d1) / 2, (w.s0 + w.s1) / 2)) falsch.push(`Gras auf einem Weg an ${sec.de}`);
      }
    }
    // hin wie zurück derselbe Ort: dieselbe Gegend, dieselbe Form, dieselben Kirchen an denselben Stellen
    const len = hinrueck[0].len;
    const orteVon = (r) => plaene[r].map(({ side, r0, r1 }) => {
      const L = D.dorflauf(hinrueck[r], side, r0, r1);
      return [r ? len - r1 : r0, r ? -side : side, `${L.key} ${L.form}`, ...L.kirchen.map((s) => (r ? len - s : s)).sort((p, q) => p - q)].map((v) => (v > 9 ? Math.round(v) : v)).join(' ');
    }).sort().join(' | ');
    if (orteVon(0) !== orteVon(1)) anders.push(`${hinrueck[0].de}: hin ${orteVon(0)}, zurück ${orteVon(1)}`);
    // jeder Ort hat seine Kirche, links oder rechts
    const fertig = new Set();
    for (const { side, r0, r1 } of plaene[0]) {
      const L = D.dorflauf(hinrueck[0], side, r0, r1);
      const alle = plaene[0].filter((q) => q.r0 < r1 + 90 && q.r1 > r0 - 90);
      const id = Math.min(...alle.map((q) => q.r0));
      if (fertig.has(id)) continue;
      fertig.add(id);
      const bauten = alle.flatMap((q) => q.plan.bauten);
      const hier = bauten.filter(([m]) => KIRCHEN[m]).length;
      zahlen.kirchen += hier;
      if (bauten.length > 3 && !hier) ohneKirche.push(`${L.key} an ${hinrueck[0].de}`);
    }
  }
  Math.random = zufall;
  ok(!falsch.length && !gezogen.length && zahlen.orte > 120, `${strecken.length} Landstraßen mit ${zahlen.orte} Seiten Dorf auf ${zahlen.km.toFixed(0)} km, darin ${zahlen.bauten} Bauten: jeder in seinem Dorf, keiner im Fluss oder auf dem Acker (falsch: ${kurz([...new Set(falsch)], 4)}; ${gezogen.length} Zufälle)`);
  // (wo zwei gleich kurze Läufe aneinanderstoßen, rückt landcover.js die Grenze je nach Richtung um 20 bis 80 m)
  ok(anders.length < strecken.length * 0.08, `auf ${strecken.length - anders.length} davon hin wie zurück derselbe Ort mit derselben Kirche (anders: ${kurz(anders, 2)})`);
  ok(ohneKirche.length <= 3, `${zahlen.kirchen} Kirchen, fast jeder Ort hat eine (ohne: ${kurz(ohneKirche)})`);

  // Burgberge und andere Wahrzeichen, die links über das Ende ihres Orts hinausragen (ortsrand.js), wie der Ortsplan sie stellt
  const { W } = await import('../src/curve.js');
  const { createCityKit } = await import('../src/world/kit/city.js');
  const { aabb, isModellstadt } = await import('../src/world/kit/layout.js');
  const { townPlan } = await import('../src/world/xxl/towns.js');
  const city = createCityKit(W);
  const rand = VIS.land.aL - VIS.land.verge;
  const daneben = [];
  let [ragen, geprueft, davor] = [0, 0, 0];
  const anStrassen = new Set(strecken.flatMap(([hin]) => [nodes[edges[hin.de >> 1].a], nodes[edges[hin.de >> 1].b]]).flatMap((n) => n.places.map(({ place }) => place)));
  // Orte mit einer Burg und noch einem Bauwerk hinter der Zeile immer: Dort zählt, welches zuerst steht (Koblenz: 134 statt 24 m, 30.12.2026)
  const beides = new Set(places.filter((q) => ['hinten-', 'burg-'].every((art) => city.landmarkFor(q).some((m) => m.name.startsWith(art)))).map((q) => q.i));
  for (const p of [...new Set([...anStrassen, ...beides])].map((i) => places[i]).filter((q) => !isModellstadt(q))) {
    const len = townLen(p.pop);
    const ort = { kind: 'stadt', profile: 'stadt', place: p.i, node: p.node, s0: 5000, s1: 5000 + len, len, spotS: 5000 + Math.round(len * 0.6), frame: 7 };
    const soll = ueberhang(ort);
    // (die ohne reicht jeder siebte)
    if (!soll && p.i % 7 && !beides.has(p.i)) continue;
    geprueft++;
    if (soll) ragen++;
    let ist = 0;
    for (const it of townPlan(city, ort).items) {
      if (city.info(it.name).kind !== 'landmark') continue;
      const [, x1, z0] = aabb(it.fp);
      if (x1 > 0 || -z0 <= len || rand - x1 > 70) continue; // (rechts, im Ort, weit hinten)
      ist = Math.max(ist, -z0 - len);
      if (rand - x1 < WAHRZEICHEN_AB) daneben.push(`${it.name} beginnt ${(rand - x1).toFixed(0)} m neben der Straße`);
    }
    if (Math.abs(ist - soll) > 1.5) daneben.push(`${p.name}: ${ist.toFixed(0)} m statt ${soll.toFixed(0)}`);
    for (const sec of soll ? strecken.flat() : []) {
      const e = edges[sec.de >> 1];
      if (!nodes[sec.de & 1 ? e.b : e.a].places.some(({ place }) => place === p.i)) continue;
      for (const { side, plan } of doerferAn(sec, null, [], ort)) for (const [n, o] of plan.bauten) {
        if (side > 0) continue;
        if (D.eckpunkte(o).some(([d, s]) => d > WAHRZEICHEN_AB && s < soll)) daneben.push(`${n} steht hinter ${p.name} im Wahrzeichen`);
        else if (o.s < soll) davor++;
      }
    }
  }
  ok(!daneben.length && ragen > 15 && davor > 20 && beides.size > 3, `an ${geprueft} Orten nachgemessen (darunter ${beides.size} mit Burg und noch einem Bauwerk): hinter ${ragen} ragt links ein Burgberg oder ein anderes Wahrzeichen über das Ende hinaus, dort stehen nur ${davor} Häuser der ersten Reihe davor (falsch: ${kurz([...new Set(daneben)], 4)})`);

  // Gehweg, Wege und Einfahrten, gebaut wie auf der Straße (roadkit.js)
  const [walk, strip, field, solid] = ['walk', 'strip', 'field', 'solid'].map((name) => ({ name }));
  const stoffe = new Proxy({ field, solid, pave: () => ({ walk, strip }) }, { get: (t, k) => t[k] ?? { name: String(k) } });
  const [a, b, c, n] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  const verdreht = [];
  const gebaut = { gehweg: 0, streifen: 0, weg: 0 };
  let [innen, hoch] = [Infinity, 0];
  for (const [sec, P] of orte.filter((_, i) => i % 3 === 0)) {
    for (const { r0, r1 } of P.slice(0, 1)) {
      for (let s = Math.max(0, r0 - 20); s < Math.min(sec.len, r1 + 20, r0 + 200); s += 60) {
        const g = buildPiece(stoffe, sec, null, null, s, Math.min(s + 60, sec.len), false, P);
        for (const m of g.children) {
          if (![walk, strip, field, solid].includes(m.material)) continue;
          const { position: Q, normal: N } = m.geometry.attributes;
          const I = m.geometry.index;
          for (let t = 0; t < I.count; t += 3) {
            const [i, j, k] = [0, 1, 2].map((q) => I.getX(t + q));
            a.fromBufferAttribute(Q, i);
            b.fromBufferAttribute(Q, j).sub(a);
            c.fromBufferAttribute(Q, k).sub(a);
            const F = b.cross(c);
            n.fromBufferAttribute(N, i);
            const wo = `${m.material.name} an ${sec.de} bei ${(s - a.z).toFixed(0)}`;
            const weg = m.material !== solid && Math.abs(a.y - 0.012) < 0.002;
            if (F.length() < 1e-4 || (m.material === field && !weg)) continue; // (sonst Äcker, die Halme stehen hoch)
            if (F.dot(n) <= 0) verdreht.push(wo);
            if (m.material === solid) continue;
            gebaut[weg ? 'weg' : m.material === walk ? 'gehweg' : 'streifen'] += F.length() / 2;
            if (F.y <= 0) verdreht.push(`${wo} zeigt nach unten`);
            if (!weg) {
              innen = Math.min(innen, a.x > VIS.land.mid.x ? a.x - VIS.land.aR : VIS.land.aL - a.x);
              hoch = Math.max(hoch, a.y);
            }
          }
        }
        for (const m of g.children) m.geometry.dispose();
      }
    }
  }
  ok(!verdreht.length && gebaut.gehweg > 1000 && gebaut.streifen > 50 && gebaut.weg > 500 && innen >= 0.1 && hoch < 0.1, `Gehwege (${gebaut.gehweg.toFixed(0)} m²), ihr Pflaster (${gebaut.streifen.toFixed(0)} m²) und die Wege (${gebaut.weg.toFixed(0)} m²) zeigen nach oben und liegen ${innen.toFixed(1)} m neben der Fahrbahn, ${(hoch * 100).toFixed(0)} cm hoch (verdreht: ${kurz([...new Set(verdreht)])})`);
  // Leitpfosten stehen alle 50 m, auch in einem Dorf ohne Gehweg (roadkit.js delineator, am weißen Kopf in 1,07 m Höhe zu
  // erkennen): keiner mitten in einer Einfahrt oder auf dem Weg zu einer Haustür (31.12.2026)
  const pfosten = (sec, P, s, side) => {
    const g = buildPiece(stoffe, sec, null, null, s - 5, s + 5, false, P);
    let da = false;
    for (const m of g.children) {
      const Q = m.material === solid && m.geometry.attributes.position;
      for (let i = 0; Q && i < Q.count; i++) da ||= Math.abs(Q.getY(i) - 1.07) < 0.004 && Math.abs(Q.getZ(i) + 5) < 0.1 && Q.getX(i) > VIS.land.mid.x === side > 0;
      m.geometry.dispose();
    }
    return da;
  };
  const [versperrt, blind] = [[], []];
  let stellen = 0;
  for (const [sec, P] of alle) for (const { side, r0, r1, plan } of P) for (let s = Math.ceil(r0 / 50) * 50; s < r1; s += 50) {
    if (plan.quer || !plan.wege.some((w) => w.d0 < 0 && s > w.s0 && s < w.s1)) continue;
    stellen++;
    const wo = `${sec.de} bei ${s}`;
    if (pfosten(sec, P, s, side)) versperrt.push(wo);
    if (!pfosten(sec, P.map((q) => ({ ...q, plan: { ...q.plan, wege: [] } })), s, side)) blind.push(wo);
  }
  ok(!versperrt.length && !blind.length && stellen > 8, `in ${stellen} Einfahrten, die dort liegen, wo alle 50 m ein Leitpfosten hinkäme, steht keiner (doch: ${kurz(versperrt)}; ohne die Einfahrt fehlt er auch: ${kurz(blind)})`);
}

// --- 7. Kosten -----------------------------------------------------------------------------------------------------------
console.log('7. Kosten');
for (const [wo, art] of [['land', 'land'], ['ab', 'autobahn']]) {
  const teuer = [];
  let [max, summe, zahl] = [[0, ''], 0, 0];
  for (const [key, form] of FAELLE) for (const keim of KEIME) {
    const P = stueck(key, form, wo, 1, keim, { a: 0, b: 100, kirche: 50 });
    const [n, fern] = [{}, {}];
    const zu = (name, d) => ((N) => (N[name] = (N[name] ?? 0) + 1))(d > 40 ? fern : n);
    for (const [name, o] of P.bauten) zu(name, o.d);
    for (const [name, o] of P.vorn) zu(name, o.d);
    for (const [d, , , baum] of P.baeume) zu(ART[baum ?? 'laub'].t, d);
    const k = stueckKosten(n, art, fern);
    summe += k;
    zahl++;
    if (k > max[0]) max = [k, `${key}/${form}`];
    if (k > 1) teuer.push(`${key}/${form} ${pct(k)}`);
  }
  ok(!teuer.length, `${wo === 'land' ? 'Landstraße' : 'Autobahn'}: ein Dorf kostet im Schnitt ${pct(summe / zahl)} vom alten Mischwald, das teuerste ${pct(max[0])} (${max[1]}; über 100 %: ${kurz(teuer)})`);
}

// --- 8. Autobahn -----------------------------------------------------------------------------------------------------------
console.log('8. Autobahn');
{
  const sc = new Scenery(new THREE.Group());
  sc.kinds = () => ['dorf', 'dorf'];
  let [key, form] = ['mitte', 'haufen'];
  sc.bestand = () => ({ wald: BESTAENDE.mischwald, gegend: GEGENDEN[key] ?? GEGENDEN.mitte, key });
  sc.dorf = (s) => ({ key, form, wand: false, kirchen: [Math.floor(s / 300) * 300 + 150] });
  const M = new THREE.Matrix4();
  const p = new THREE.Vector3();
  /** Alle Bauten des Abschnitts k: [x, s, Name]. */
  const steht = (k) => DORF.flatMap((art) => {
    const T = sc.inst[art];
    const out = [];
    for (let j = (k % 16) * (T?.cap ?? 0); T && j < ((k % 16) + 1) * T.cap; j++) {
      p.setFromMatrixPosition(M.fromArray(T.mat, j * 16));
      if (p.x || p.z) out.push([p.x, -p.z, art]);
    }
    return out;
  });
  const voll = {};
  const leer = [];
  for ([key, form] of FAELLE) {
    let [links, rechts, kirchen] = [0, 0, 0];
    for (let k = 3; k < 21; k++) {
      sc.buildSlot(k % 16, k);
      const L = steht(k);
      const je = {};
      for (const [x, , art] of L) {
        je[art] = (je[art] ?? 0) + 1;
        x < 0 ? links++ : rechts++;
        if (KIRCHEN[art]) kirchen++;
      }
      for (const art in je) if (je[art] > (voll[art]?.[0] ?? 0)) voll[art] = [je[art], `${key}/${form}`];
    }
    if (links < 24 || rechts < 24 || kirchen < 9) leer.push(`${key}/${form}: ${links} links, ${rechts} rechts, ${kirchen} Kirchen`);
  }
  // (Kirche, Dorflinde, Bildstock und Wasserturm gibt es je Seite höchstens einmal)
  const einmal = (n) => KIRCHEN[n] || SCHLUESSEL.some((k) => VORN[k].marken[n]);
  const zuviel = Object.entries(voll).filter(([n, [v]]) => einmal(n) && (v > 2 || sc.inst[n].cap < 2)).map(([n]) => n);
  const eng = Object.entries(voll).filter(([n]) => !einmal(n)).map(([n, [v, wo]]) => [v / sc.inst[n].cap, n, wo]).sort((a, b) => b[0] - a[0]);
  if (process.argv.includes('--plaetze')) for (const [v, n, wo] of eng) console.log('   ', n.padEnd(18), pct(v), wo);
  ok(eng.length > 90 && eng[0][0] < 0.9 && !zuviel.length, `für jedes Haus ist Platz im Vorrat, am engsten wird es für ${eng[0][1]} in ${eng[0][2]} (${pct(eng[0][0])} belegt, höchstens 90 %; Kirchen zu viele: ${kurz(zuviel)})`);
  ok(!leer.length, `zeigt die Karte auf beiden Seiten Siedlung, stehen in allen ${FAELLE.length} Dörfern auch auf beiden Seiten Häuser und alle 300 m eine Kirche (zu leer: ${kurz(leer)})`);
  // eine Rampe schräg durch das Dorf rechts und ein fremdes Gebiet quer dazu
  const rampe = (x, s) => Math.abs(x - 40 - Math.abs((s % 700) - 350) * 0.3) < 13.3 || (s % 370 > 203 && s % 370 < 229);
  let [auf, daneben, bruecken, unter] = [0, 0, 0, 0];
  sc.keepOut = rampe;
  for ([key, form] of FAELLE.filter((_, i) => i % 12 === 0)) for (let k = 3; k < 33; k++) {
    sc.buildSlot(k % 16, k);
    for (const [x, s, art] of steht(k)) {
      const [w, t] = D.mass(art);
      const drauf = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => rampe(x + (u * Math.min(w, t)) / 2, s + (v * Math.min(w, t)) / 2));
      drauf ? auf++ : daneben++;
    }
  }
  sc.keepOut = null;
  for ([key, form] of [['mitte', 'haufen'], ['malta', 'eng'], ['polder', 'siedlung']]) for (const k of [15, 38, 61, 84]) {
    sc.buildSlot(k % 16, k);
    const { overpass } = sc.slots[k % 16];
    if (overpass === null) continue;
    bruecken++;
    for (const [x, s] of steht(k)) if (onBridgeLand(x, s - overpass, 1)) unter++;
  }
  ok(!auf && daneben > 1500 && bruecken > 3 && !unter, `auf Rampen steht kein Haus (${auf} darauf, ${daneben} daneben), auch keins auf den Dämmen und Wegen von ${bruecken} Überführungen (${unter})`);
}

// --- 9. In der Welt --------------------------------------------------------------------------------------------------------
console.log('9. In der Welt');
{
  const { makeWorld } = await import('./lib/xxlwelt.mjs');
  const { flaechen } = await import('./lib/boden.mjs');
  const W = makeWorld({ traffic: false, gegen: false });
  const X = W.xxl;
  const ort = (name) => places.find((q) => q.name === name);
  const M = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const R = 140; // so weit um den Wagen (m)
  const falsch = [];
  const fehlt = [];
  const arten = new Set();
  const gegenden = new Set();
  let [wege, halte, haeuser, gaerten] = [0, 0, 0, 0];
  /** Das nächste Dorf vor dem Wagen: [wo es anfängt, Gegend], höchstens 9 km weit. */
  const naechstes = () => {
    let out = [Infinity, null];
    for (const sec of X.trip.cur.sections) {
      const base = sec.orig || sec;
      const c = sec.profile === 'stadt' ? null : sectionCover(base);
      for (const [side, L] of c ? [[-1, c.left], [1, c.right]] : []) for (const [r0, r1, art] of L) {
        const s0 = base.s0 + r0;
        if (art === 'dorf' && s0 > W.p.s + 170 && s0 < out[0]) out = [s0, D.dorflauf(base, side, r0, r1).key];
      }
    }
    return out;
  };
  for (const [von, nach] of [['Traben-Trarbach', 'Trier'], ['Buxtehude', 'Bremerhaven'], ['Eltville am Rhein', 'Wiesbaden'], ['Kranenburg', 'Arnhem'], ['Dautphetal', 'Köln'], ['Houston', 'Brenham (Texas)'], ['Kissimmee', 'Miami'], ['Sirmione', 'Mailand']]) {
    if (!ort(von) || !ort(nach)) {
      fehlt.push(`Ort ${von} oder ${nach}`);
      continue;
    }
    wege++;
    W.start(ort(von));
    X.trip.setTarget(ort(nach).i, true);
    for (let halt = 0; halt < 4; halt++) {
      const [s0, key] = halt ? naechstes() : [W.p.s + 1, 'Start'];
      if (halt) X.advance(W.p, Math.min(s0 - W.p.s + 40, 6000), 20);
      W.step(1, 30); // (die Szenerie der Autobahn baut mit)
      halte++;
      const boden = flaechen(W.scene, W.p.x, 0, R + 20);
      const eigen = new Set([X.mats.field, W.scenery.mats.field]);
      let hier = 0;
      W.scene.traverse((o) => {
        if (!o.isInstancedMesh) return;
        const art = o.name.replace(/^(XXL-|Rand:)/, '');
        if (art === o.name || !BAUTEN[art]) return;
        const n = o.userData.rowTotal ?? o.count;
        if (n && !o.visible) falsch.push(`${art} ist da, aber unsichtbar`);
        const [w, t] = D.mass(art);
        for (let i = 0; i < n; i++) {
          o.getMatrixAt(i, M);
          M.premultiply(o.matrixWorld);
          p.set(0, 0, 0).applyMatrix4(M);
          if (Math.abs(p.x - W.p.x) > R || Math.abs(p.z) > R) continue;
          arten.add(art);
          GARTEN[art] ? gaerten++ : (haeuser++, hier++);
          // (kein Haus und kein Zaun auf Fahrbahn, Gehweg, Weg oder Wasser; Zäune dürfen auf dem Bankett stehen)
          for (const [u, v] of [[0, 0], [w / 2, t / 2], [-w / 2, t / 2], [w / 2, -t / 2], [-w / 2, -t / 2]]) {
            p.set(u * 0.96, 0, v * 0.96).applyMatrix4(M);
            const fremd = boden(p.x, p.z).find((h) => h[1] !== X.ground.mesh && !eigen.has(h[1].material) && h[1].material !== X.mats.grass);
            if (!fremd) continue;
            falsch.push(`${art} auf ${fremd[1].material.name || fremd[1].name || '?'} zwischen ${von} und ${nach}, km ${(W.p.s / 1000).toFixed(1)}, x ${p.x.toFixed(1)} z ${p.z.toFixed(1)}`);
            break;
          }
        }
      });
      if (hier) gegenden.add(key);
      else if (halt && s0 < Infinity) fehlt.push(`Dorf in ${key} zwischen ${von} und ${nach}, km ${(W.p.s / 1000).toFixed(1)}`);
    }
  }
  ok(!falsch.length && haeuser > 300 && gaerten > 300, `${haeuser} Häuser und ${gaerten} Stück Garten (${arten.size} Arten) an ${halte} Stellen von ${wege} Fahrten: nichts auf Fahrbahn, Gehweg oder Wasser (falsch: ${kurz([...new Set(falsch)], 5)})`);
  ok(fehlt.length <= 3, `wo ein Dorf anfängt, stehen seine Häuser schon da, in ${gegenden.size} Gegenden (es fehlen: ${kurz(fehlt)})`);
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
