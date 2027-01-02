// Prüfstand Schilder im Ausland (#589, src/aufschriften/, src/world/kit/schilder-sprachen.js) ohne Grafik:
// node tools/landessprache-test.mjs
// Wünsche des Eigentümers, 28.12.2026: „Ich würde deutsch nur in Österreich, Deutschland, Südtirol, Liechtenstein und der Schweiz
// wählen.“, „Im Zweifel lieber englisch“, „In Frankreich muss zB alles französisch beschildert sein“.
//   1. Übersetzungen: Jede Aufschrift der Häuser, Plakate, Fans und Brücken gibt es auf Englisch und Französisch, die der Orte in
//      zehn Sprachen. Kein deutscher Text ist stehen geblieben, wo er etwas anderes heißt.
//   2. Schilderblatt: In jeder Sprache steht alles in seinem Feld, ist groß genug und hebt sich vom Grund ab.
//   3. Orte: Jeder Ort außerhalb des deutschen Sprachraums ist gebaut, jede Schrift darin gelesen: Sie steht in der Sprache des Lands
//      oder auf Englisch da, und an den Häusern hängt das Blatt dieser Sprache. Was hier unbekannt ist, fällt auf: Ein neues Schild
//      braucht seine Übersetzung. In Deutschland ändert sich nichts.
//   4. Straße: Ortstafeln, Vorwegweiser, Entfernungen, Ausfahrten und Ladesäulen, Ladeparks und Überfahrten, Kaugummiautomaten,
//      Banner und Schilder an Brücken ebenso. Auf keiner Tafel berühren sich zwei Aufschriften, auch nicht in Deutschland.
//   5. Verkehr: Jeder Wagen, der dazukommt, ist in der Sprache des Lands beschriftet, in dem er steht: vor und hinter jeder Grenze,
//      von hinten, voraus und auf der Gegenfahrbahn. Wer schon fährt, behält seine Aufschrift.
//   6. Ruckeln: Ein Blatt entsteht beim Laden und wird in kleinen Teilen beschrieben. Unterwegs entsteht keine neue Leinwand.
import { messleinwand, schriftpruefer, ueber } from './lib/messleinwand.mjs';
import { mulberry32 } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 40) console.error('  ✗ ' + text);
  }
};
let leinwaende = 0;
globalThis.document = {
  createElement: () => {
    leinwaende++;
    return messleinwand();
  },
};
const saat = mulberry32(2812);
Math.random = () => saat();

const { BANNER, FANSCHILDER, FILME, LAEDEN, PLAKATE, SPEDITIONEN } = await import('../src/data-aufschriften.js');
const { TEXTE } = await import('../src/aufschriften/texte.js');
const { GEWAESSER } = await import('../src/aufschriften/strasse.js');
const { WOERTER, centWort, eintragWort, gewaesser, inSprache, spracheVon, uebersetzt } = await import('../src/aufschriften/sprachen.js');
const { SCHILD_FELDER, zeichneBanner } = await import('../src/world/kit/schilder.js');
const { schriftSpiegeln } = await import('../src/schrift.js');
const { LEINWAND } = await import('../src/lesbar.js');
const { atlasFelder, cityCore } = await import('../src/world/kit/citycore.js');
const { LETTERN } = await import('../src/world/kit/ladenlettern.js');
const { ladenWunsch } = await import('../src/world/kit/ladenwahl.js');
const { folien, fremdeFolien } = await import('../src/models/aufschriften.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { SAUF } = await import('../src/world/kit/sauf.js');
const { parkPlan, townPlan } = await import('../src/world/xxl/towns.js');
const { COST, deLabel, deRoad, deTo, deTowards, edges, nodes, places, townLen } = await import('../src/map/graph.js');
const { PARKS } = await import('../src/map/parks.js');
const { tafelBild } = await import('../src/world/xxl/signs.js');
const { boardOf, sectionSigns } = await import('../src/world/xxl/signplan.js');
const { spracheBei } = await import('../src/world/xxl/landessprache.js');
const { XxlWorld } = await import('../src/world/xxl/world.js');
const { WagenSprache } = await import('../src/world/xxl/wagensprache.js');
const { Raten } = await import('../src/world/xxl/raten.js');
const { planenZeichnen } = await import('../src/models/vehicles.js');
const { Traffic } = await import('../src/world/traffic.js');
const { Gegenverkehr } = await import('../src/world/xxl/gegenverkehr.js');
const { zufallKeim } = await import('../src/zufall.js');
const { Trip } = await import('../src/game/trip.js');
const { AUTOMAT, KAMMER } = await import('../src/world/xxl/kaugummi.js');
const { buildAutomat } = await import('../src/models/kaugummiautomat.js');
const { MARKT_ORTE } = await import('../src/data-weihnachtsmarkt.js');
const { W } = await import('../src/curve.js');
const { amStueck } = await import('../src/util.js');

const GANZ = ['en', 'fr', 'es', 'it', 'nl', 'pl', 'pt', 'da', 'sv', 'no'];
const SPRACHEN = [...GANZ, 'fi', 'cs', 'hr', 'lt'];
const FREMD = places.filter((p) => spracheVon(p) !== 'de');
const EINTRAEGE = { laden: LAEDEN, film: FILME, plakat: PLAKATE, fan: FANSCHILDER };

// --- 1. Übersetzungen -----------------------------------------------------------------------------------------------
{
  const soll = [...LAEDEN, ...FILME, ...PLAKATE, ...FANSCHILDER].filter((f) => !f.nurDeutsch).flatMap((f) => [f.n, f.s, f.t]).filter(Boolean);
  ok(soll.length > 200, `nur ${soll.length} Aufschriften`);
  for (const t of soll) ok(TEXTE[t], `„${t}“ ist nicht übersetzt (src/aufschriften/texte.js)`);
  for (const [t, s] of Object.entries(TEXTE)) for (const l of GANZ) ok(s[l]?.trim(), `„${t}“ fehlt auf ${l}`);
  for (const f of BANNER) for (const l of ['en', 'fr']) ok(WOERTER[f.t]?.[l], `Banner „${f.t}“ fehlt auf ${l}`);
  for (const [t, s] of Object.entries(WOERTER)) {
    ok(s.en, `„${t}“ fehlt auf Englisch`);
    for (const l of Object.keys(s)) ok(SPRACHEN.includes(l), `„${t}“: Sprache ${l} gibt es nicht`);
    // („|“ trennt Zeilen: Mehr als im Deutschen gibt es auf dem Schild nicht, außer es ist ohnehin für zwei gebaut)
    for (const [l, u] of Object.entries(s)) ok(u.split('|').length <= Math.max(2, t.split('|').length), `„${t}“ auf ${l}: ${u.split('|').length} Zeilen`);
  }
  // Umlaute und ß sind im Englischen und Französischen ein vergessenes Wort (Namen aus dem Archiv bleiben)
  const NAMEN = /BrunnenTV|Walte|Siegen|döner|Schönnbrun/i;
  for (const [t, s] of Object.entries(WOERTER)) for (const l of ['en', 'fr']) if (s[l] && !NAMEN.test(s[l])) ok(!/[äöüßÄÖÜ]/.test(s[l]), `„${t}“ auf ${l}: „${s[l]}“`);
  // „Plus de popcorn“ heißt auf Französisch „kein Popcorn mehr“ und genauso „mehr Popcorn“: Am Anfang einer Aufschrift sagt nichts, was
  // gemeint ist. „Frutta secca“ sind in Italien vor allem Nüsse, kein Trockenobst (beides gefunden am 29.12.2026)
  for (const [t, s] of Object.entries(WOERTER)) {
    ok(!/^plus d[e’]/i.test(s.fr ?? ''), `„${t}“ auf Französisch ist zweideutig: „${s.fr}“`);
    ok(!/frutta secca/i.test(s.it ?? '') || /nuss|nüsse/i.test(t), `„${t}“ auf Italienisch: „${s.it}“ sind Nüsse`);
  }
  for (const p of FREMD) ok(SPRACHEN.includes(spracheVon(p)), `${p.key}: Sprache ${spracheVon(p)}`);
  ok(spracheVon({ cc: 'BE', name: 'Antwerpen' }) === 'nl' && spracheVon({ cc: 'BE', key: 'Brüssel' }) === 'fr', 'In Flandern gilt nicht Niederländisch');
  ok(FREMD.length > 100 && FREMD.filter((p) => ['FR', 'MC'].includes(p.cc)).every((p) => spracheVon(p) === 'fr'), 'In Frankreich gilt nicht überall Französisch');
  ok(FREMD.every((p) => !['DE', 'AT', 'CH', 'LI'].includes(p.cc)), 'Ein Ort im deutschen Sprachraum gilt als Ausland');
}

// Was in der Sprache lang auf einem Schild stehen darf: alle Übersetzungen, die Namen der Karte und was überall gleich heißt
const erlaubt = new Map();
/** Namen und Zeichen, die in keine Sprache gehören, und englische Wörter aus dem Original. */
const UEBERALL = ['PIZZA 24/7', '0190 …', '0190', 'SKYLINETV', 'LIVE', 'ON AIR', '66° 33′ N', 'WC', 'P', 'H', 'EDDEBBIE’SED DEBBIE’S', 'WATER MASSAGE', 'Check-in'];
function darf(lang) {
  if (!erlaubt.has(lang)) {
    const namen = [...places, ...nodes, ...PARKS].map((p) => p.name).concat(edges.flatMap((e) => [deLabel(e.i * 2), deLabel(e.i * 2 + 1)]))
      .concat(edges.filter((e) => COST.transit[e.kind]).flatMap((e) => [e.a, e.b].map((n) => `${deRoad(e.i * 2).label} nach ${nodes[n].name}`)));
    const alle = [...Object.keys(WOERTER), ...namen].map((t) => uebersetzt(t, lang));
    for (const [, n] of Object.entries(KAMMER)) alle.push(inSprache(lang, () => centWort(Math.round(n.preis * 100))));
    // („SAUF BUS“ steht nur in Frankreich: tools/sauf-test.mjs)
    if (lang === 'fr') alle.push(...Object.values(SAUF.zeilen).flat());
    erlaubt.set(lang, [...alle, ...UEBERALL].join('\n').replaceAll('|', ' ').replaceAll('\u00a0', ' ').toLowerCase());
  }
  return erlaubt.get(lang);
}
// (Zahlen, Preise, Entfernungen, Koordinaten und einzelne Buchstaben)
const ZAHL = /^[\d\s.,:;/–—+%°′″·|×x-]*(?:(?:km|m|kWh|h|cents?)\b)?[\d\s.,]*$/i;
const bekannt = new Map();
/** Steht text (ein gezeichnetes Stück Schrift) in der Sprache lang da? */
const liest = (text, lang) => {
  const k = lang + text;
  if (!bekannt.has(k)) {
    const t = text.replaceAll('\u00a0', ' ').trim().toLowerCase();
    bekannt.set(k, t.length < 2 || ZAHL.test(t) || t.endsWith('/kwh') || darf(lang).includes(t));
  }
  return bekannt.get(k);
};

// --- 2. Schilderblatt -----------------------------------------------------------------------------------------------
const kern = cityCore(W);
const { blaetter } = kern;
{
  let schritte = 0;
  for (const l of SPRACHEN) {
    const blatt = blaetter.nimm(l);
    for (const _ of blaetter.malen(blatt)) schritte++;
    const cv = blatt.tex.image;
    const pruefe = schriftpruefer((c, text) => ok(c, `${l}: ${text}`));
    ok(!cv.fehler.length, `${l}: ungültige Zahlen beim Zeichnen`);
    for (const [key, x, y, w, h] of SCHILD_FELDER) {
      const [art, i] = key.split(':');
      if (!EINTRAEGE[art] || EINTRAEGE[art][+i].nurDeutsch) continue;
      const f = inSprache(l, () => eintragWort(EINTRAEGE[art][+i]));
      const innen = [x + 4, y + 4, x + w - 4, y + h - 4];
      if (art === 'laden') {
        const name = [...f.n].filter((_, j) => !f.aus?.includes(j)).join('');
        pruefe(cv, `Laden „${f.n}“`, [[name, 21], [f.s, 13]], innen);
      } else if (art === 'fan') pruefe(cv, `Fan-Schild „${f.t}“`, [[f.t, 14]], innen);
      else pruefe(cv, `Plakat „${f.n}“`, [[f.n, 12], ...(f.s ? [[f.s, 10]] : [])], innen);
    }
    // die Grundfelder (Hotel, Post, Kasse …): jede Schrift liegt in genau einem Feld und ist zu lesen
    const felder = atlasFelder();
    for (const t of cv.texte) {
      const [x0, y0, x1, y1] = t.kasten;
      const feld = felder.find(([, x, y, w, h]) => x0 >= x && x1 <= x + w && y0 >= y - 1 && y1 <= y + h + 1);
      ok(feld, `${l}: „${t.text}“ ragt über sein Feld`);
      const nurDeutsch = /^(laden|plakat|film|fan):/.test(feld?.[0] ?? '') && EINTRAEGE[feld[0].split(':')[0]][+feld[0].split(':')[1]].nurDeutsch;
      // (das Kurhaus steht in Wiesbaden, die Großfamilie in Gifhorn)
      if (!nurDeutsch && !['s:kurhaus', 's:laFamila'].includes(feld?.[0])) ok(liest(t.text, l), `${l}: Auf dem Blatt steht „${t.text}“ (${feld?.[0]})`);
    }
    blaetter.lass(blatt);
    // (die nächste Sprache auf eine frische Leinwand: Diese hier merkt sich auch, was schon übermalt ist)
    blaetter.alle.length = 0;
  }
  ok(schritte >= SPRACHEN.length * atlasFelder().length, `ein Blatt entsteht in ${schritte / SPRACHEN.length} Schritten`);
}

// --- 3. Orte --------------------------------------------------------------------------------------------------------
const stadt = createCityKit(W);
/** Alle Leinwände, die an obj hängen. */
function bilderAn(obj) {
  const da = new Set();
  obj.traverse((o) => {
    for (const m of [].concat(o.material ?? [])) if (m?.map?.image?.texte) da.add(m.map.image);
  });
  return da;
}
const gelesen = new Set();
/**
 * Liest jede Schrift an obj, außer auf den Schilderblättern (in 2. gelesen) und denen der Fahrzeuge (tools/aufschriften-test.mjs):
 * Dort zählt ihre Sprache.
 */
function lies(obj, lang, wo) {
  for (const bild of bilderAn(obj)) {
    const blatt = [...blaetter.alle, ...fremdeFolien().alle].find((b) => b.tex.image === bild);
    if (bild === kern.glossy.map.image) ok(lang === 'de', `${wo}: Dort hängt das deutsche Schilderblatt`);
    else if (bild === folien().tex.image) ok(lang === 'de', `${wo}: Dort stehen Wagen mit deutschen Aufschriften`);
    else if (blatt) ok(blatt.sprache === lang, `${wo}: Dort hängt das Blatt für ${blatt.sprache}, gesprochen wird ${lang}`);
    else liesBild(bild, lang, wo);
  }
}
function liesBild(bild, lang, wo) {
  for (const { text } of bild.texte) {
    if (lang !== 'de') ok(liest(text, lang), `${wo} (${lang}): „${text}“`);
    gelesen.add(text);
  }
}
{
  // Was schon einmal in derselben Sprache dastand, muss kein zweiter Ort noch einmal bauen: Ein Baustein sieht mit denselben Angaben
  // überall gleich aus. So geht jeder Ort durch, und der Prüfstand braucht Sekunden statt einer Minute.
  const gebaut = new Set();
  for (const p of FREMD) {
    const lang = spracheVon(p);
    const plan = townPlan(stadt, { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(townLen(p.pop), 500), start: true, spotS: 0 });
    const neu = plan.items.filter((it) => {
      const k = [lang, it.name, JSON.stringify(it.extras ?? null)].join();
      return it.fountain !== undefined || (!gebaut.has(k) && gebaut.add(k));
    });
    // (ohne Spaziergänger: An ihnen steht nichts. Ein Haus mit Ladenschild gehört zu jedem Ort: Daran hängt sein Schilderblatt)
    const haus = plan.items.find((it) => stadt.kitOf(it.name).geo(it.name)?.gloss);
    const ort = stadt.buildTown({ ...plan, gehweg: null, items: neu.includes(haus) ? neu : [haus, ...neu] }, { land: p });
    lies(ort, lang, p.key);
    ok([...bilderAn(ort)].some((b) => blaetter.alle.some((x) => x.tex.image === b)), `${p.key}: An den Häusern hängt kein Schilderblatt`);
    stadt.release(ort);
    // der Laden, dessen Name aus Buchstaben besteht
    const { laden, lettern } = ladenWunsch(p);
    ok(LETTERN[laden] ? lettern === lang || (lettern === 'en' && lang !== 'fr') : lettern === 'de', `${p.key}: Der Laden ${laden} ist auf ${lettern} beschriftet`);
  }
  ok(blaetter.alle.length === 1 && blaetter.alle[0].nutzer === 0, `${blaetter.alle.length} Blätter für einen Ort nach dem anderen, ${blaetter.alle[0]?.nutzer} noch in Gebrauch`);
  // zwei Länder zugleich in Sicht: zwei Blätter, und jeder Ort behält seins
  const [fr, es] = ['fr', 'es'].map((l) => blaetter.nimm(l));
  ok(fr !== es && fr.sprache === 'fr' && es.sprache === 'es' && blaetter.nimm('fr') === fr, 'Zwei Sprachen zugleich teilen sich ein Blatt');
  for (const b of [fr, es, fr]) blaetter.lass(b);
  const koeln = places.find((p) => p.key === 'Köln');
  const ort = stadt.buildTown(townPlan(stadt, { kind: 'stadt', place: koeln.i, s0: -300, s1: 900, start: true, spotS: 0 }), { land: koeln });
  lies(ort, 'de', 'Köln');
  ok(bilderAn(ort).has(kern.glossy.map.image), 'In Köln hängt nicht mehr das deutsche Schilderblatt');
  stadt.release(ort);
  // Weihnachtsmärkte im Ausland
  for (const p of FREMD) if (MARKT_ORTE[p.key]) ok(!['xmasSchild', undefined].includes(MARKT_ORTE[p.key].schild) && MARKT_ORTE[p.key].parken, `${p.key}: Über dem Markt steht „WEIHNACHTSMARKT“`);
}

// --- 4. Straße -----------------------------------------------------------------------------------------------------
{
  let tafeln = 0;
  // Code-Audit 11, R84-A154, 31.12.2026: Auf dem Vorwegweiser stieß „1000 m“ an die Zeile darüber, sobald sie lang war („Virden Charging“)
  const getrennt = (bild, wo) => {
    const eng = bild.texte.flatMap((a, i) => bild.texte.slice(i + 1).filter((b) => ueber(a.kasten, b.kasten)).map((b) => `„${a.text}“ und „${b.text}“`));
    ok(!eng.length, `${wo}: ${eng[0]} berühren sich`);
  };
  const tafel = (e, wo) => {
    const lang = spracheBei(e);
    const bild = tafelBild({ texts: [], ...e }).image;
    tafeln++;
    liesBild(bild, lang, `${wo}, Tafel „${e.kind}“`);
    for (const t of bild.texte) ok(t.px >= 14 && t.kasten[0] >= -1 && t.kasten[2] <= bild.width + 1, `${wo}, Tafel „${e.kind}“: „${t.text}“ ist ${t.px.toFixed(0)} px hoch oder ragt hinaus`);
    getrennt(bild, `${wo}, Tafel „${e.kind}“`);
    return bild.texte.map((t) => t.text);
  };
  for (const p of FREMD) {
    const o = { place: p.i, node: p.node };
    for (const kind of ['ort', 'ortsende']) tafel({ kind, ...o, texts: [p.name] }, p.key);
    tafel({ kind: 'ladesaeule', ...o, texts: ['Ladesäule', '50 m'] }, p.key);
    tafel({ kind: 'ladestele', ...o, texts: ['Ladesäule', 'Einfahrt'] }, p.key);
  }
  for (const n of nodes) {
    const park = PARKS.find((p) => p.node === n.i)?.name;
    const exits = n.edges.map((de) => ({ road: deLabel(de), kind: deRoad(de).kind, towards: deTowards(de).name }));
    const orte = n.places.map((p) => places[p.place].name);
    const vorweg = ['Ausfahrt ' + n.name, 'Autobahnende'].map((title) => ({ kind: 'vorweg', node: n.i, board: boardOf({ title, no: 12, name: n.name, exits, places: orte, park }, 1000) }));
    if (spracheBei({ node: n.i }) === 'de') {
      for (const e of vorweg) getrennt(tafelBild(e).image, `${n.name}, Tafel „vorweg“`);
      continue;
    }
    for (const e of vorweg) tafel(e, n.name);
    tafel({ kind: 'ausfahrt', node: n.i }, n.name);
    tafel({ kind: 'tafel', node: n.i, rows: [n.name, ...orte].slice(0, 3).map((name) => ({ name, km: 120 })) }, n.name);
    const auf = exits.find((e) => e.kind === 'ab');
    if (auf) tafel({ kind: 'auffahrt', node: n.i, road: auf.road, towards: auf.towards }, n.name);
    if (park) tafel({ kind: 'ladepark', node: n.i, name: park, texts: [park, '2000 m'] }, n.name);
  }
  ok(tafeln > 1000, `nur ${tafeln} Tafeln gelesen`);
  const auf = (kind, key) => {
    const p = places.find((x) => x.key === key);
    return tafel({ kind, place: p.i, node: p.node, texts: [p.name] }, key).join(' ');
  };
  ok(auf('ort', 'Straßburg') === 'Strasbourg' && auf('ort', 'Krakau') === 'Kraków' && auf('ort', 'Köln') === 'Köln', 'Auf den Ortstafeln stehen die falschen Namen');
  // Südtirol: Brixen steht als Knoten auf der Karte
  ok(spracheBei({ node: nodes.find((n) => n.name === 'Brixen').i }) === 'de' && spracheBei({ node: nodes.find((n) => n.name === 'Verona').i }) === 'it', 'Brixen in Südtirol gilt nicht als deutschsprachig');

  // Landesgrenze auf der Autobahn (Durchsicht von #600): Bis zur Grenze stehen die Tafeln und Brückenbanner in der Sprache des
  // Lands davor, auch wenn sie zu einer Ausfahrt dahinter führen. Vor Saarbrücken stand schon in Frankreich „Ladepark“. (Seit
  // dem Kreuz Freyming-Merlebach, 1.1.2027, liegt der Ladepark Saarbrücken anders; das gleiche Schild steht vor Aachen.)
  const texte = new Map();
  let grenzen = 0;
  for (const e of edges) for (const d of [0, 1]) {
    const de = e.i * 2 + d;
    if (e.kind !== 'ab' || nodes[deTo(de)].cc === nodes[deTo(de ^ 1)].cc) continue;
    grenzen++;
    const trip = new Trip({ rng: mulberry32(7) });
    const sec = trip.addAb(trip.cur, de);
    const davor = nodes[deTo(de ^ 1)];
    const danach = nodes[deTo(de)];
    const soll = (s) => spracheVon(s < sec.borderS ? davor : danach);
    const wo = `${davor.name} → ${danach.name}`;
    for (const s of [sec.s0, sec.borderS - 1, sec.borderS, sec.s1 - 1]) {
      const ist = XxlWorld.prototype.schildSprache.call({ view: { secs: [sec] } }, s);
      ok(ist === soll(s), `${wo}: Banner bei ${s - sec.s0} m auf ${ist}, die Grenze liegt bei ${sec.borderS - sec.s0} m`);
    }
    for (const t of sectionSigns(trip, trip.cur.sections, sec, [])) {
      ok(spracheBei(t) === soll(t.s), `${wo}: Tafel „${t.kind}“ bei ${Math.round(t.s - sec.s0)} m auf ${spracheBei(t)}, die Grenze liegt bei ${sec.borderS - sec.s0} m`);
      // („ende“ und „anfang“ stehen nur im Plan, signs.js baut sie nicht)
      if (['vorweg', 'tafel', 'ladepark', 'ausfahrt'].includes(t.kind)) texte.set([davor.name, danach.name, t.kind].join(), tafel(t, wo).join(' '));
    }
  }
  ok(grenzen > 80, `nur ${grenzen} Abschnitte mit Landesgrenze`);
  ok(texte.get('Lüttich,Aachen-Brand,ladepark')?.startsWith('Recharge'), `Vor Aachen steht noch in Belgien „${texte.get('Lüttich,Aachen-Brand,ladepark')}“`);

  // Ladeparks und die Häfen, Bahnhöfe und Flughäfen der Überfahrten
  for (const k of PARKS) {
    const land = nodes[k.node];
    if (spracheVon(land) === 'de' || k.i % 6) continue;
    const g = stadt.buildTown(parkPlan(stadt, { kind: 'park', park: k.i, node: k.node, s0: 0, s1: 250 }), { land });
    lies(g, spracheVon(land), k.name);
    stadt.release(g);
  }
  const da = new Set();
  for (const e of edges) for (const d of [0, 1]) {
    const de = e.i * 2 + d;
    const { label } = deRoad(de);
    if (COST.transit[e.kind] === undefined) continue;
    for (const arrival of [false, true]) {
      const land = nodes[arrival ? deTo(de) : deTo(de ^ 1)];
      const lang = spracheVon(land);
      const art = { 'Fähre': 'faehre', Autozug: 'zug', Eurotunnel: 'tunnel', Luftfracht: 'flug' }[label];
      if (lang === 'de' || da.has(lang + art + arrival)) continue;
      da.add(lang + art + arrival);
      const g = stadt.buildTown(stadt.planTerminal({ art, label, to: nodes[deTo(de)].name, arrival, len: 220, seed: 5 }), { land });
      lies(g, lang, `${label} in ${land.name}`);
      stadt.release(g);
    }
  }
  ok(da.size > 10, `nur ${da.size} Terminals gelesen`);

  // Kaugummiautomaten, je Sprache
  for (const l of SPRACHEN) {
    const A = buildAutomat({ kammern: Object.keys(KAMMER), w: AUTOMAT.w, farbe: 'rot', key: 'x' }, l);
    const vorher = gelesen.size;
    lies(A.group, l, 'Kaugummiautomat');
    ok(gelesen.size >= vorher && bilderAn(A.group).size === 1, `Am Kaugummiautomaten (${l}) steht nichts`);
    for (const b of bilderAn(A.group)) for (const t of b.texte) ok(t.px >= 12, `Kaugummiautomat (${l}): „${t.text}“ ist nur ${t.px.toFixed(0)} px hoch`);
    A.dispose();
  }
  // Banner an den Brücken: 1.024 px für 9 m, 45 px Schrift sind 40 cm hoch
  for (const f of BANNER) for (const l of ['en', 'fr']) {
    const c = messleinwand();
    [c.width, c.height] = [1024, 170];
    const t = uebersetzt(f.t, l);
    zeichneBanner(c.getContext('2d'), c.width, c.height, t);
    schriftpruefer(ok)(c, `Banner „${t}“`, [[t, 45]], [0, 0, c.width, c.height]);
  }
  for (const [l, namen] of Object.entries(GEWAESSER)) for (const [deutsch, dort] of Object.entries(namen)) ok(inSprache(l, () => gewaesser(deutsch)) === dort && gewaesser(deutsch) === deutsch, `${deutsch} heißt auf ${l} nicht ${dort}`);
}

// --- 5. Verkehr -----------------------------------------------------------------------------------------------------
{
  // Durchsicht von #607: Bis dahin galt für alle neuen Wagen die Sprache 600 m voraus. Bei 155 km/h kam 44 m hinter der Grenze
  // noch ein deutscher Transporter dazu, bei 60 km/h 464 m davor schon ein französischer.
  zufallKeim(4);
  const A = fremdeFolien();
  const welt = { trip: { cur: { sections: [] } }, raten: new Raten() };
  const wagen = new WagenSprache(welt);
  const T = new Traffic({ add() {} });
  const G = new Gegenverkehr(null);
  T.spracheBei = G.spracheBei = (s) => wagen.bei(s);
  /** Die Sprache der Tafel oder des Aufklebers von v, so wie sie zu sehen ist; null: Er hat keine. */
  const schriftVon = (v) => {
    const o = [v.tafel, v.kleber].find((x) => x?.visible);
    if (!o) return null;
    const bild = o.material.map.image;
    return bild === folien().tex.image ? 'de' : A.alle.find((b) => b.tex.image === bild && b.fertig === folien().liste.length)?.sprache;
  };
  const fertig = () => {
    while (welt.raten.offen.length) welt.raten.takt();
  };
  const zahl = { hinten: 0, vorn: 0, gegen: 0, land: 0, lkw: 0 };
  let gesehen = new WeakSet();
  /** Jeder Wagen, der seit dem letzten Mal dazukam: Er steht noch dort, wo er auf die Straße kam (auf einen Meter genau). */
  const neue = (sP, sec, soll, wo) => {
    for (const [c, art] of [...T.cars.map((x) => [x, x.s < sP ? 'hinten' : 'vorn']), ...T.oncoming.map((x) => [x, 'gegen']), ...G.cars.map((x) => [x, 'land'])]) {
      if (gesehen.has(c)) continue;
      gesehen.add(c);
      if (c.s < sec.s0 || c.s >= sec.s1 || Math.abs(c.s - sec.borderS) < 3) continue;
      const lang = soll(c.s);
      const was = `${wo}: ein ${c.v.kind} ${Math.round(c.s - sec.borderS)} m hinter der Grenze, ${Math.round(c.s - sP)} m voraus (${art}),`;
      const ist = schriftVon(c.v);
      if (ist !== null) {
        ok(ist === lang, `${was} ist auf ${ist} beschriftet, dort gilt ${lang}`);
        zahl[art]++;
      }
      if (c.v.trailer && typeof c.v.platz === 'number') lkw.set(c.v, [lang, was]);
    }
  };
  // (Planen entstehen eine je Bild: gelesen, wenn alle gezeichnet sind)
  const lkw = new Map();
  const planen = () => {
    for (let i = 0; i < 40; i++) planenZeichnen(true);
    for (const [v, [lang, was]] of lkw) {
      const f = SPEDITIONEN.find((x) => x.n === v.company);
      const da = v.trailer.material[0].map.image.texte.map((t) => t.text).join('').replace(/[ \u00a0]/g, '');
      ok(da.includes(uebersetzt(f.s, lang).replace(/[ \u00a0]/g, '')), `${was} trägt den Spruch von „${f.n}“ nicht auf ${lang}`);
      zahl.lkw++;
    }
    lkw.clear();
  };
  const spieler = (s, kmh) => ({ s, x: 5.55, speed: kmh / 3.6, len: 4.7, w: 1.9 });
  const leer = () => {
    T.reset();
    G.reset();
    gesehen = new WeakSet();
  };
  let grenzen = 0;
  for (const e of edges) for (const d of [0, 1]) {
    const de = e.i * 2 + d;
    const [davor, danach] = [nodes[deTo(de ^ 1)], nodes[deTo(de)]];
    if (!['ab', 'land'].includes(e.kind) || davor.cc === danach.cc || spracheVon(davor) === spracheVon(danach)) continue;
    grenzen++;
    const trip = new Trip({ rng: mulberry32(7) });
    const n = trip.cur.sections.length;
    if (e.kind === 'ab') trip.addAb(trip.cur, de);
    else trip.addLand(trip.cur, de);
    const sec = trip.cur.sections[n];
    const soll = (s) => spracheVon(s < sec.borderS ? davor : danach);
    const wo = `${davor.name} → ${danach.name}`;
    welt.trip.cur.sections = [sec];
    T.begin = sec.s0;
    wagen.reset();
    for (const [vor, kmh] of [[1250, 130], [700, 155], [300, 60], [50, 200], [-120, 155], [-170, 60]]) {
      const s = sec.borderS - vor;
      if (s < sec.s0 || s > sec.s1) continue;
      leer();
      wagen.update(s);
      fertig();
      if (e.kind === 'land') {
        // (auf einer Landstraße gibt es nur Gegenverkehr, bis zu 580 m voraus)
        for (let i = 0; i < 60; i++) if (s + i * 10 < sec.s1) G.spawn(trip.cur, s + i * 10, sec);
        neue(s, sec, soll, wo);
        continue;
      }
      T.populate(s, kmh / 3.6);
      neue(s, sec, soll, wo);
      planen();
      // dazu der Nachschub: von hinten, wer schneller ist als der Spieler, sonst weit voraus
      T.reset();
      for (let i = 0; i < 40; i++) {
        T.update(1 / 60, 1, spieler(s, kmh), { difficulty: 0, leftOpen: false, rain: 0 });
        neue(s, sec, soll, wo);
      }
      planen();
    }
  }
  ok(grenzen > 50 && Object.values(zahl).every((n) => n > 40), `an ${grenzen} Grenzen zu wenige Wagen gelesen: ${JSON.stringify(zahl)}`);

  // Eine Fahrt über die Grenze mit 250 km/h, je Bild ein Teil des Blatts: Es steht da, ehe der erste Wagen drüben dazukommt.
  // Auf der Straße ändert sich keine Schrift, und dahinter wird das Blatt wieder frei
  welt.raten.ms = 1e-9;
  for (const [von, nach] of [['Saarbrücken', 'Freyming-Merlebach'], ['Freyming-Merlebach', 'Saarbrücken'], ['Le Boulou', 'La Jonquera']]) {
    const de = edges.flatMap((e) => [e.i * 2, e.i * 2 + 1]).find((x) => nodes[deTo(x ^ 1)].name === von && nodes[deTo(x)].name === nach);
    ok(de !== undefined, `${von} → ${nach} gibt es nicht`);
    if (de === undefined) continue;
    const trip = new Trip({ rng: mulberry32(7) });
    const ab = trip.addAb(trip.cur, de);
    const [hier, dort] = [de ^ 1, de].map((x) => spracheVon(nodes[deTo(x)]));
    const soll = (s) => (s < ab.borderS ? hier : dort);
    welt.trip.cur.sections = [ab];
    T.begin = ab.s0;
    leer();
    wagen.reset();
    let s = Math.max(ab.s0, ab.borderS - 2600);
    let amStart = -1;
    const traegt = new Map();
    for (let i = 0; s < Math.min(ab.s1, ab.borderS + 700); i++) {
      s += 250 / 3.6 / 60;
      welt.raten.takt();
      wagen.update(s);
      if (!i) {
        amStart = welt.raten.offen.length;
        T.populate(s, 250 / 3.6);
      }
      T.update(1 / 60, 1, spieler(s, 250), { difficulty: 0, leftOpen: false, rain: 0 });
      neue(s, ab, soll, `Fahrt ${von} → ${nach}`);
      for (const c of [...T.cars, ...T.oncoming]) {
        const m = (c.v.tafel ?? c.v.kleber)?.material;
        if (traegt.has(c)) ok(traegt.get(c) === m, `Fahrt ${von} → ${nach}: Die Schrift eines fahrenden Wagens ändert sich`);
        else traegt.set(c, m);
      }
    }
    lkw.clear();
    ok(amStart === 0, `Fahrt ${von} → ${nach}: Am Start fehlt noch ein Blatt`);
    const nutzer = A.alle.filter((b) => b.nutzer).map((b) => b.sprache).join();
    ok(nutzer === (dort === 'de' ? '' : dort), `Fahrt ${von} → ${nach}: Hinter der Grenze sind noch Blätter belegt (${nutzer})`);
  }
  leer();
  welt.trip.cur.sections = [];
  wagen.update(0);
  ok(A.alle.every((b) => !b.nutzer), 'Nach der Fahrt ist noch ein Blatt der Wagen belegt');
  console.log(`Verkehr: ${grenzen} Grenzen, ${JSON.stringify(zahl)}, ${A.alle.length} Blätter`);
}

// --- 6. Ruckeln ----------------------------------------------------------------------------------------------------
{
  // Der Ort mit dem Blatt einer neuen Sprache läuft in vielen kleinen Teilen an, und es entsteht keine große Leinwand
  const [blatt] = blaetter.alle;
  const l0 = leinwaende;
  const b = blaetter.nimm('it');
  ok(blaetter.alle.includes(b) && leinwaende === l0, 'Für eine neue Sprache entsteht ein neues Blatt, obwohl eines frei ist');
  let teile = 0;
  let laengster = 0;
  const cv = b.tex.image;
  const lauf = blaetter.malen(b);
  for (let vorher = cv.texte.length; !lauf.next().done; vorher = cv.texte.length) {
    teile++;
    laengster = Math.max(laengster, cv.texte.length - vorher);
  }
  // (die Texte je Teil: höchstens die eines einzigen Felds)
  ok(blatt && teile >= atlasFelder().length && laengster <= 100, `${teile} Teile, im größten ${laengster} Stücke Schrift`);
  blaetter.lass(b);
  ok(blaetter.nimm('it') === b && b.fertig === atlasFelder().length, 'Der nächste Ort im selben Land malt das Blatt noch einmal');
  blaetter.lass(b);
  amStueck(blaetter.malen(b));

  // Der Browser führt Gemaltes erst aus, wenn jemand die Leinwand liest: Nach jedem Feld liest malen einen Punkt, sonst
  // kämen alle Felder in einem Bild (gemessen 50 ms, tools/PRUEFEN.md). Im Linksverkehr geht ein Feld über seine eigenen
  // Bildpunkte in die gespiegelte Kopie: drawImage hielte dafür jedes Mal die ganze Leinwand fest (10 bis 14 ms je Feld).
  const felder = atlasFelder();
  const zaehle = (ctx, name, fn = ctx[name]) => {
    const rufe = [];
    ctx[name] = (...a) => {
      rufe.push(a);
      return fn?.apply(ctx, a);
    };
    return rufe;
  };
  // (jede Zeile des Felds zählt hoch, dann sieht man, ob sie umgedreht ankommt)
  const gelesenes = zaehle(b.ctx, 'getImageData', (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Uint32Array.from({ length: w * h }, (_, i) => i % w).buffer) }));
  const male = (lang) => {
    const q = blaetter.nimm(lang);
    amStueck(blaetter.malen(q));
    blaetter.lass(q);
    return q;
  };
  ok(male('pl') === b && gelesenes.length === felder.length, `${gelesenes.length} von ${felder.length} Feldern gleich ausgeführt`);
  LEINWAND.lesbar = true; // (diese hier malt nur zum Schein. Liest ein Browser Rauschen zurück: karg-test)
  schriftSpiegeln(true);
  const kopie = b.tex.image.getContext('2d');
  ok(b.tex.image !== cv, 'Im Linksverkehr hat das Blatt keine gespiegelte Kopie');
  const ganz = zaehle(kopie, 'drawImage');
  const zellen = zaehle(kopie, 'putImageData');
  male('en');
  ok(ganz.length === 0 && zellen.length === felder.length, `Linksverkehr: ${ganz.length}-mal die ganze Leinwand kopiert, ${zellen.length} von ${felder.length} Feldern gespiegelt`);
  ok(zellen.every(([bild, x, y], i) => {
    const [fx, fy, w] = felder[i].slice(1);
    const zeile = new Uint32Array(bild.data.buffer).subarray(0, bild.width);
    return x === Math.floor(fx) && y === Math.floor(fy) && bild.width >= w && zeile[0] === bild.width - 1 && zeile[bild.width - 1] === 0;
  }), 'Im Linksverkehr steht ein Feld nicht seitenverkehrt an seinem Platz');
  schriftSpiegeln(false);

  // Hochladen (Durchsicht von #600): Die kleine Leinwand der Stücke ist jedes Mal leer, sonst blieben unter durchsichtigen
  // Stellen Farben des vorigen Stücks. Und jedes Feld bekommt zuerst den Grund des deutschen Atlas, ebenfalls deckend.
  const folge = [];
  const vorher = document.createElement;
  document.createElement = (...a) => {
    const c = vorher(...a);
    for (const n of ['clearRect', 'drawImage']) c.getContext('2d')[n] = () => folge.push(n);
    return c;
  };
  let hoch = 0;
  blaetter.renderer = { copyTextureToTexture: () => hoch++ };
  const flaechen = zaehle(b.ctx, 'fillRect');
  male('fr');
  document.createElement = vorher;
  blaetter.renderer = null;

  // Zwei fremde Sprachen zugleich: Unterwegs entsteht ein zweites Blatt. Seine leere Leinwand geht nicht mit auf die
  // Grafikkarte (gemessen ein Bild von 54 ms beim ersten Stück), malen bringt sie danach in Stücken
  const angelegt = [];
  const A = fremdeFolien();
  A.alle.length = 0;
  A.renderer = { copyTextureToTexture: () => {}, initTexture: (t) => angelegt.push([t, t.source.dataReady]) };
  const [eins, zwei] = [A.nimm('fr'), A.nimm('es')];
  ok(eins !== zwei && angelegt.some(([t, voll]) => t === zwei.tex && voll === false) && zwei.tex.source.dataReady, `Das zweite Blatt der Wagen geht am Stück auf die Grafikkarte (${angelegt.map((a) => a[1])})`);
  A.lass(eins);
  A.lass(zwei);
  A.renderer = null;
  ok(hoch === 16 && folge.length === 32 && folge.every((n, i) => n === (i % 2 ? 'drawImage' : 'clearRect')), `${hoch} Stücke hochgeladen: ${folge.slice(0, 4)}`);
  ok(felder.every(([, ...f]) => flaechen.some((q) => q.join() === f.join())), 'Unter einem Feld fehlt der Grund: Sein Rand mischt sich aus der Ferne dunkel');
}

// --- 7. Abbruch ----------------------------------------------------------------------------------------------------
{
  // Verschwindet eine Vorstadt aus der Sicht, ehe sie steht, gibt sie ihr Blatt zurück (Durchsicht von #600: Es blieb belegt,
  // und nach sieben Städten lagen fünf Blätter auf der Grafikkarte). Ein zweiter Ort derselben Sprache behält seines.
  const { Towns } = await import('../src/world/xxl/towns.js');
  const { vorstaedteVon } = await import('../src/world/xxl/vorstadt.js');
  const { Group } = await import('three');
  const T = new Towns(new Group());
  T.raten.ms = 0;
  const belegt = () => blaetter.alle.reduce((n, b) => n + b.nutzer, 0);
  const alt = belegt();
  const zahl = blaetter.alle.length;
  const abbruch = (key) => {
    const p = places.find((q) => q.key === key);
    const [z] = vorstaedteVon({ kind: 'zub', place: p.i, s0: 5000, s1: 5450, back: false, from: -1, len: 450, node: p.node }, { kind: 'ramp' }, { kind: 'stadt', place: p.i });
    const vorher = belegt();
    T.begin();
    T.need(z, null);
    const [it] = T.items.values();
    T.lay(it, false);
    while (it.bau.offen && belegt() === vorher) T.raten.miss(it.bau);
    ok(!it.group && belegt() === vorher + 1, `${key}: Die Vorstadt ist nicht mitten im Bau`);
    T.begin();
    T.sweep();
    ok(!T.items.size && belegt() === vorher, `${key}: Die verworfene Vorstadt behält ihr Schilderblatt`);
  };
  for (const key of ['Paris', 'London', 'Barcelona', 'Krakau', 'Paris']) abbruch(key);
  ok(blaetter.alle.length === zahl, `${blaetter.alle.length} Blätter nach fünf Abbrüchen, vorher ${zahl}`);
  const zweiter = blaetter.nimm('fr');
  abbruch('Paris');
  ok(zweiter.sprache === 'fr' && zweiter.nutzer === 1, 'Der Abbruch nimmt einem zweiten Ort in Frankreich das Blatt weg');
  blaetter.lass(zweiter);
  ok(belegt() === alt, `${belegt()} Blätter belegt, vorher ${alt}`);
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `Schilder im Ausland: ${checks} Prüfungen bestanden (${FREMD.length} Orte, ${SPRACHEN.length} Sprachen, ${gelesen.size} verschiedene Texte gelesen)`);
process.exit(fails ? 1 : 0);
