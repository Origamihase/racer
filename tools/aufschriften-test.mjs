// Aufschriften aus dem Wissensarchiv (src/data-aufschriften.js, src/models/aufschriften.js) ohne Grafik:
// node tools/aufschriften-test.mjs
//   1. Quellen: Jede Aufschrift trägt mindestens eine, und jede steht im Archiv (backrooms/wissensarchiv): das Video samt
//      Länge, die Seite des Wikis, der Clip. Über jeder neuen steht der Anlass. plan/AUFSCHRIFTEN.md passt dazu.
//   2. Texte: keine doppelt, keine Leerzeichen am Rand, gültige Kennzeichen, jedes Piktogramm und jede Aufmachung
//      vorhanden und benutzt, die Transporter in einer Farbe des Verkehrs.
//   3. Schrift: gezeichnet auf einer Leinwand, die mitmisst (lib/messleinwand.mjs): alles steht in seinem Feld, ist groß
//      genug zum Lesen und hebt sich vom Grund ab, nichts steht übereinander. Auf dem gemeinsamen Blatt überlappt kein
//      Feld ein anderes, und jede Schrift liegt ganz in einem Feld, das im Linksverkehr zurückgespiegelt wird. In den
//      kleinen Bildern sieht man jede Form: Keine ist in der Farbe gezeichnet, die dort schon liegt.
//      (Die Schilder, Plakate und Banner der Orte zeichnet und prüft tools/schilder-test.mjs.)
//   4. Stapel (src/zufall.js): alles kommt einmal dran, bevor sich etwas wiederholt.
//   5. Verkehr: Bei jedem Auftritt neue Aufschriften, ohne eine Zahl aus Math.random, ohne neue Texturen, Materialien und
//      Geometrien; zwölf Lkw tragen zwölf Firmen, je Schritt wird höchstens eine Plane gezeichnet, Aufkleber passen zum
//      Wagen, Polizei und Schwertransport behalten ihre Kennzeichen. Dach und Stirnwand der Sattelzüge haben in der Ferne
//      die Farbe ihrer Plane, auch im Linksverkehr.
//   6. Ausland (#603, „ja, bitte“, der Eigentümer, 28.12.2026): Jeder Text hat seine Übersetzung in zehn Sprachen und steht in 3.
//      auch damit lesbar in seinem Feld. Neue Wagen tragen die Sprache des Lands, fahrende behalten ihre, auch wenn zwei fremde
//      Sprachen aufeinander folgen. Was nur auf Deutsch ein Witz ist, fährt dort nicht mit, und wo man links fährt, steht auf
//      keinem Wagen „Rechts fahren ist Ehrensache“.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { bildpruefer, messleinwand, rgb, schriftpruefer, ueber } from './lib/messleinwand.mjs';
import { DATEI, klartext, LISTEN, tabelle } from './lib/aufschriften-liste.mjs';
import { anlaesse, clipnamen, quellen, quellenFehler, videoliste, wikiseiten } from './lib/quellen.mjs';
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
// der Würfel des Spiels: feste Saat, gezählt
let wuerfe = 0;
const saat = mulberry32(2212);
const wuerfel = Math.random;
Math.random = () => {
  wuerfe++;
  return saat();
};

const daten = await import('../src/data-aufschriften.js');
const { SPEDITIONEN, HECKZEILEN, TRANSPORTER, WOHNMOBILE, AUFKLEBER, KENNZEICHEN } = daten;
const { FELDER, folie, folien, FREMDE_WAGEN, fremdeFolien, HECK_PX, PLANE_PX, PLANEN_ARTEN, zeichneHeck, zeichnePlane } = await import('../src/models/aufschriften.js');
const { PIKTOGRAMME } = await import('../src/models/piktogramme.js');
const { schriftSpiegeln, schriftZahl } = await import('../src/schrift.js');
const { LEINWAND } = await import('../src/lesbar.js');
const { inSprache, spracheVon, uebersetzt, WOERTER } = await import('../src/aufschriften/sprachen.js');
const { LINKS, seitenTausch } = await import('../src/map/linksverkehr.js');
const { FAHRZEUGE } = await import('../src/aufschriften/fahrzeuge.js');
const SPRACHEN = ['en', 'fr', 'es', 'it', 'nl', 'pl', 'pt', 'da', 'sv', 'no'];
const { stapel, zufall, zufallKeim } = await import('../src/zufall.js');
const { istZeit, stelleTag } = await import('../src/game/festzeit.js');

// --- 1. Quellen ---------------------------------------------------------------------------------------------------
{
  const [videos, seiten, clips] = [Object.keys(videoliste()).length, wikiseiten().size, clipnamen().size];
  const warum = anlaesse(DATEI);
  ok(videos > 600 && seiten > 1500 && clips > 900, `Archiv gelesen: ${videos} Videos, ${seiten} Wiki-Seiten, ${clips} Clips`);
  ok(Object.entries(daten).filter(([, v]) => Array.isArray(v)).every(([n]) => LISTEN.some(([l]) => l === n)), 'eine Liste fehlt in tools/lib/aufschriften-liste.mjs LISTEN');
  for (const [name] of LISTEN) {
    const liste = daten[name];
    ok(warum[name]?.length === liste.length, `${name}: ${warum[name]?.length} Zeilen im Quelltext, ${liste.length} Einträge (je Eintrag eine Zeile)`);
    liste.forEach((f, i) => {
      const wer = `${name} „${klartext(f)}“`;
      const fehler = quellenFehler(f.q);
      ok(!fehler.length, `${wer}: ${fehler.join(', ')}`);
      ok(quellen(f.q).some((x) => x.art === 'spiel') || (warum[name]?.[i] ?? '').length >= 12, `${wer}: Über dem Eintrag steht kein Anlass`);
    });
  }
  ok(readFileSync(new URL('../plan/AUFSCHRIFTEN.md', import.meta.url), 'utf8') === tabelle(), 'plan/AUFSCHRIFTEN.md passt nicht zu src/data-aufschriften.js: node tools/aufschriften-liste.mjs');
}

// --- 2. Texte -----------------------------------------------------------------------------------------------------
{
  for (const [name] of LISTEN) {
    const texte = daten[name].map((f) => f.n ?? f.t);
    ok(new Set(texte.map((t) => t.toLowerCase())).size === texte.length, `${name}: etwas steht doppelt darin`);
    for (const f of daten[name]) for (const t of [f.n, f.s, f.t]) ok(t === undefined || (t === t.trim() && t.length > 0 && !/ {2}|"/.test(t)), `${name}: „${t}“ hat Leerzeichen am Rand oder gerade Anführungszeichen`);
  }
  // Kürzel, die es gibt (nur die, die hier vorkommen); die ersten 16 standen schon vorher im Spiel
  const KUERZEL = new Set('KS GF FD SI F MZ B HU DA OF HH K DO MÜ AB LI MA TÜ BI KE KL EU IN WI WL UN HD PA BA RE ES FR'.split(' '));
  KENNZEICHEN.forEach(({ t }, i) => {
    const m = /^([A-ZÄÖÜ]{1,3})-([A-Z]{1,2}) ([1-9]\d{0,3})$/.exec(t);
    ok(KUERZEL.has(t.split('-')[0]), `Kennzeichen ${t}: Kürzel unbekannt`);
    ok(i < 16 || (m && t.replace(/[- ]/g, '').length <= 8), `Kennzeichen ${t}: so eines gibt es nicht (ein bis zwei Buchstaben, bis zu vier Ziffern, höchstens acht Zeichen)`);
  });
  for (const f of TRANSPORTER) ok(!f.platte || KENNZEICHEN.some((k) => k.t === f.platte), `Transporter „${f.n}“: Kennzeichen ${f.platte} steht nicht in der Liste`);
  const bilder = LISTEN.flatMap(([name]) => daten[name].map((f) => f.bild)).filter(Boolean);
  for (const b of bilder) ok(PIKTOGRAMME[b], `Piktogramm „${b}“ fehlt`);
  for (const b of Object.keys(PIKTOGRAMME)) ok(bilder.includes(b), `Piktogramm „${b}“ benutzt niemand`);
  for (const f of SPEDITIONEN) ok(PLANEN_ARTEN[f.art ?? 'klassisch'] && (f.art !== 'bild' && f.art !== 'zwei') === !f.bild, `Plane „${f.n}“: Aufmachung ${f.art} und Bild ${f.bild} passen nicht zusammen`);
  for (const a of Object.keys(PLANEN_ARTEN)) ok(SPEDITIONEN.some((f) => (f.art ?? 'klassisch') === a), `Aufmachung „${a}“ benutzt niemand`);
}

// --- 3. Schrift ---------------------------------------------------------------------------------------------------
{
  const pruefe = schriftpruefer(ok);
  const bilder = bildpruefer(ok, PIKTOGRAMME);
  // Planen und Heckportale: 256 und 384 px für 2,75 m, 26 px Schrift sind 28 und 19 cm hoch. lang: im Ausland (#603)
  const plane = (f, lang) => {
    const c = messleinwand();
    [c.width, c.height] = [PLANE_PX.w, PLANE_PX.h];
    inSprache(lang, () => zeichnePlane(c.getContext('2d'), f));
    pruefe(c, `Plane „${f.n}“ (${lang})`, [[uebersetzt(f.n, lang), 45], [uebersetzt(f.s, lang), 26]], [0, 0, PLANE_PX.w, PLANE_PX.h]);
  };
  // Heckportale: jede Zeile auf jeder Farbe einer Firma, jede Firma darunter
  const heck = (f, z, lang) => {
    const c = messleinwand();
    [c.width, c.height] = [HECK_PX.w, HECK_PX.h];
    inSprache(lang, () => zeichneHeck(c.getContext('2d'), f, z));
    pruefe(c, `Heck „${z}“ / „${f.n}“ (${lang})`, [[uebersetzt(z, lang), 26], [uebersetzt(f.n, lang), 20]], [0, 0, HECK_PX.w, HECK_PX.h]);
  };
  for (const lang of ['de', ...SPRACHEN]) {
    const faehrt = SPEDITIONEN.filter((f) => lang === 'de' || !f.nurDeutsch);
    for (const f of faehrt) plane(f, lang);
    faehrt.forEach((f, i) => heck(f, HECKZEILEN[i % HECKZEILEN.length].t, lang));
    HECKZEILEN.forEach((z, i) => heck(faehrt[(i * 5 + 3) % faehrt.length], z.t, lang));
  }

  // das Blatt der Folien
  const vorher = schriftZahl();
  const { tex, felder, stoff } = folien();
  const c = tex.image;
  ok(schriftZahl() === vorher + 1, 'das Blatt der Folien ist nicht genau einmal bei schrift.js angemeldet');
  ok(felder.size === TRANSPORTER.length + WOHNMOBILE.length + AUFKLEBER.length + KENNZEICHEN.length && stoff.size === felder.size, `${felder.size} Felder auf dem Blatt`);
  const kaesten = [...felder.values()].map((f) => [f.x, f.y, f.x + f.w, f.y + f.h]);
  kaesten.forEach((a, i) => {
    ok(a[0] >= 0 && a[1] >= 0 && a[2] <= c.width && a[3] <= c.height, `Feld ${i} ragt über das Blatt hinaus`);
    for (const b of kaesten.slice(0, i)) ok(!ueber(a, b), `zwei Felder des Blatts überlappen: ${a} und ${b}`);
  });
  ok(c.width <= 2048 && c.height <= 2048, `das Blatt misst ${c.width} × ${c.height}: Mehr als 2.048 kann nicht jedes Gerät`);
  const zelle = (f, [x, y, w, h]) => [f.x + x, f.y + y, f.x + x + w, f.y + y + h];
  const lesbar = (bild, lang) => {
    const t = (text) => uebersetzt(text, lang);
    for (const f of TRANSPORTER) {
      const p = felder.get('t:' + f.n);
      pruefe(bild, `Transporter „${f.n}“ (${lang})`, [[t(f.n), 21], [t(f.s), 13]], zelle(p, FELDER.transporter.seite));
      pruefe(bild, `Transporter „${f.n}“ (Heck, ${lang})`, [[t(f.n), 15]], zelle(p, FELDER.transporter.heck));
    }
    for (const f of WOHNMOBILE) {
      const p = felder.get('w:' + f.t);
      pruefe(bild, `Wohnmobil „${f.t}“ (${lang})`, [[t(f.t), 20]], zelle(p, FELDER.wohnmobil.seite));
      pruefe(bild, `Wohnmobil „${f.t}“ (Heck, ${lang})`, [[t(f.t), 14]], zelle(p, FELDER.wohnmobil.heck));
    }
    for (const f of AUFKLEBER) if (lang === 'de' || !f.nurDeutsch) pruefe(bild, `Aufkleber „${f.t}“ (${lang})`, [[t(f.t), 20]], zelle(felder.get('a:' + f.t), [0, 0, FELDER.aufkleber.w, FELDER.aufkleber.h]));
  };
  lesbar(c, 'de');
  // die Blätter für das Ausland
  const blaetter = fremdeFolien();
  for (const lang of SPRACHEN) {
    const b = blaetter.nimm(lang);
    for (const _ of blaetter.malen(b)); // eslint-disable-line no-unused-vars
    lesbar(b.tex.image, lang);
    blaetter.lass(b);
    blaetter.alle.length = 0; // (die nächste Sprache auf eine frische Leinwand: Diese merkt sich auch, was übermalt ist)
  }
  for (const f of KENNZEICHEN) pruefe(c, `Kennzeichen ${f.t}`, [[f.t, 30]], zelle(felder.get('k:' + f.t), [0, 0, FELDER.kennzeichen.w, FELDER.kennzeichen.h]));
  // die kleinen Bilder an ihrem wirklichen Platz (Code-Audit 11 R60-D3: Der Läufer von „Laufband TV“ hatte keine Beine,
  // das Schild von „Rentdemonstrant“ keine Tafel – Weiß auf der weißen Scheibe)
  const formen = bilder();
  ok(formen > 350, `nur ${formen} Formen in Bildern gezeichnet`);
  // jede Schrift liegt ganz in einer Zelle, die schrift.js im Linksverkehr einzeln umdreht
  const zellen = [...felder.values()].flatMap((f) => f.zellen.map((z) => zelle(f, z)));
  for (const t of c.texte) ok(zellen.some((z) => t.kasten[0] >= z[0] && t.kasten[1] >= z[1] && t.kasten[2] <= z[2] && t.kasten[3] <= z[3]), `Blatt: „${t.text}“ liegt nicht ganz in einem Feld (${t.kasten.map(Math.round)})`);
  // jeder Blick zeigt genau sein Feld
  for (const [key, f] of felder) {
    const m = stoff.get(key).map;
    const da = [m.offset.x * c.width, (1 - m.offset.y - m.repeat.y) * c.height, m.repeat.x * c.width, m.repeat.y * c.height];
    ok(da.every((v, i) => Math.abs(v - [f.x, f.y, f.w, f.h][i]) < 0.01) && m.source === tex.source, `Blick auf „${key}“ zeigt ${da.map(Math.round)}`);
  }
}

// --- 4. Stapel ----------------------------------------------------------------------------------------------------
{
  const q = zufall('aufschriften-test');
  const liste = [...Array(23).keys()].map((i) => ({ i, rot: i % 7 === 0 }));
  const ziehe = stapel(q, liste);
  let zuletzt = null;
  for (let runde = 0; runde < 40; runde++) {
    const da = liste.map(() => ziehe());
    ok(new Set(da).size === liste.length, `Runde ${runde}: ${new Set(da).size} von ${liste.length} verschieden`);
    ok(da[0] !== zuletzt, `Runde ${runde} beginnt mit dem letzten der Runde davor`);
    zuletzt = da[da.length - 1];
  }
  // was nicht passt, bleibt liegen und kommt später dran
  const wahl = stapel(q, liste);
  const ohneRot = liste.filter((x) => !x.rot).map(() => wahl((x) => !x.rot));
  ok(ohneRot.every((x) => !x.rot) && new Set(ohneRot).size === ohneRot.length, 'mit Bedingung kam etwas, das nicht passt, oder etwas doppelt');
  const rest = liste.filter((x) => x.rot).map(() => wahl());
  ok(rest.every((x) => x.rot), 'was liegen blieb, kam nicht als Nächstes');
  ok(wahl(() => false) === null, 'passt nichts, muss null kommen');
  // mit Bedingung kommt nie zweimal derselbe hintereinander, auch nicht über das Mischen hinweg (Codex, 22.12.2026) …
  for (const erlaubt of [2, 3, 5]) {
    const zieheN = stapel(q, liste);
    let davor = null;
    let doppelt = 0;
    const kamen = new Map();
    for (let i = 0; i < erlaubt * 60; i++) {
      const x = zieheN((e) => e.i < erlaubt);
      if (x === davor) doppelt++;
      davor = x;
      kamen.set(x, (kamen.get(x) || 0) + 1);
    }
    ok(doppelt === 0, `von ${erlaubt} erlaubten kam ${doppelt}-mal derselbe zweimal hintereinander`);
    ok(kamen.size === erlaubt && [...kamen.values()].every((n) => n === 60), `${erlaubt} erlaubte kommen nicht gleich oft: ${[...kamen.values()]}`);
  }
  // … außer es passt nur einer: Der bleibt ziehbar
  const einer = stapel(q, liste);
  ok([0, 1, 2, 3].every(() => einer((e) => e.i === 4)?.i === 4), 'passt nur einer, muss er immer wieder kommen');
  // was mit Bedingung liegen blieb, kommt auch nach dem Mischen zuerst
  const liegt = stapel(q, liste);
  for (let i = 0; i < 9; i++) liegt((e) => e.i < 4);
  const danach = liste.slice(4).map(() => liegt());
  ok(danach.every((e) => e.i >= 4) && new Set(danach).size === danach.length, 'nach dem Mischen kam Verbrauchtes vor dem, was noch lag');
  // derselbe Keim, dieselbe Reihenfolge
  const reihe = (k) => {
    zufallKeim(k);
    return liste.map(() => ziehe().i).join();
  };
  const a = reihe(5);
  ok(a === reihe(5) && a !== reihe(6), 'mit demselben Keim muss dieselbe Reihenfolge kommen, mit einem anderen eine andere');
}

// --- 5. Verkehr ---------------------------------------------------------------------------------------------------
{
  const { blattHolen, blattLassen, CAR_TYPES, COLORS, planenZeichnen, prewarmVehicles, Vehicle } = await import('../src/models/vehicles.js');
  for (const f of TRANSPORTER) ok(COLORS.some(([c]) => c === f.lack), `Transporter „${f.n}“: Farbe 0x${f.lack.toString(16)} fährt sonst niemand`);
  prewarmVehicles(0);
  zufallKeim(2212);
  // (einer jeder Art blau: Auf ihn passt der Aufkleber vom blauen Wagen)
  const wagen = Object.keys(CAR_TYPES).flatMap((k) => [new Vehicle(k, { color: 0x2f5fa8 }), new Vehicle(k), new Vehicle(k)]);
  const lkw = Array.from({ length: 14 }, () => new Vehicle('lkw'));
  const sonder = ['polizei', 'begleit', 'schwer'].map((k) => new Vehicle(k));
  const schilder = sonder.map((v) => v.plate.material);
  // Zähler von three.js: jedes neue Material, jede Textur, jede Geometrie zählt eins weiter
  const stand = () => [new THREE.Material().id, new THREE.Texture().id, new THREE.BufferGeometry().id];
  const vor = stand();
  const leer = stand().map((v, i) => v - vor[i]);
  const s0 = stand();
  const [w0, l0] = [wuerfe, leinwaende];
  // … auch bei seltenen Aufklebern genug Wagen, um alle Motive zu sehen
  const gesehen = { tafel: new Set(), band: new Set(), kleber: new Set(), schild: new Set() };
  let beklebt = 0;
  let pkw = 0;
  const name = new Map([...folien().stoff].map(([k, m]) => [m, k]));
  for (let runde = 0; runde < 400; runde++) {
    for (const v of wagen) {
      v.neuBeschriften();
      const platte = name.get(v.plate.material)?.slice(2);
      ok(platte, `${v.kind}: Kennzeichen nicht vom Blatt`);
      gesehen.schild.add(platte);
      if (v.tafel) {
        const was = name.get(v.tafel.material);
        ok(v.tafel.visible && was?.startsWith(v.kind === 'transporter' ? 't:' : 'w:'), `${v.kind}: Tafel „${was}“`);
        gesehen[v.kind === 'transporter' ? 'tafel' : 'band'].add(was.slice(2));
        const f = TRANSPORTER.find((x) => 't:' + x.n === was);
        ok(!f || (v.farbe === f.lack && (!f.platte || platte === f.platte)), `Transporter „${f?.n}“: Farbe ${v.farbe.toString(16)}, Kennzeichen ${platte}`);
      } else {
        pkw++;
        ok(v.kleber.visible === v.beklebt, `${v.kind}: Aufkleber sichtbar ${v.kleber.visible}, beklebt ${v.beklebt}`);
        if (!v.beklebt) continue;
        beklebt++;
        const t = name.get(v.kleber.material).slice(2);
        const a = AUFKLEBER.find((x) => x.t === t);
        gesehen.kleber.add(t);
        ok(a.nur !== 'GF' || platte.startsWith('GF'), `„${t}“ klebt auf einem Wagen mit ${platte}`);
        ok(a.nur !== 'blau' || [0x2f5fa8, 0x4aa3d8, 0x7fc8e8].includes(v.farbe), `„${t}“ klebt auf 0x${v.farbe.toString(16)}`);
      }
    }
  }
  ok(gesehen.tafel.size === TRANSPORTER.length && gesehen.band.size === WOHNMOBILE.length && gesehen.schild.size === KENNZEICHEN.length && gesehen.kleber.size === AUFKLEBER.length,
    `nicht alles kam dran: ${gesehen.tafel.size} Tafeln, ${gesehen.band.size} Bänder, ${gesehen.schild.size} Kennzeichen, ${gesehen.kleber.size} Aufkleber`);
  console.log(`Heckaufkleber: ${beklebt} von ${pkw} Pkw`);
  ok(beklebt > 0.08 * pkw && beklebt < 0.12 * pkw, `${beklebt} von ${pkw} Pkw mit Aufkleber`);

  // Sattelzüge: zwölf zugleich mit zwölf Firmen, die Schrift folgt Schritt für Schritt
  const steht = (v) => {
    const p = v.trailer.material[0].map.image;
    const h = v.trailer.material[2].map.image;
    const f = SPEDITIONEN.find((x) => x.n === v.company);
    // (nur was nach dem letzten Grund der Plane kam)
    const neu = (c, grund) => c.texte.filter((t) => t.nr > Math.max(...c.flaechen.filter((x) => x.farbe === grund && x.polys[0][1][0] - x.polys[0][0][0] > 0.9 * c.width).map((x) => x.nr)));
    const da = (c, text) => neu(c, f.bg).map((t) => t.text).join(' ').replaceAll(' ', '').includes(text.replaceAll(' ', ''));
    return da(p, f.n) && da(p, f.s) && da(h, f.n) && v.trailer.material[1].color.getHexString() === f.bg.slice(1) && v.fern[1].material[0] === v.trailer.material[0];
  };
  for (let runde = 0; runde < 12; runde++) {
    for (const v of lkw) v.inUse = false;
    let schritte = 0;
    for (const v of lkw) {
      v.inUse = true;
      v.neuBeschriften();
    }
    const zwoelf = lkw.slice(0, 12);
    ok(new Set(zwoelf.map((v) => v.platz)).size === 12 && new Set(zwoelf.map((v) => v.company)).size === 12, `Runde ${runde}: ${new Set(zwoelf.map((v) => v.company)).size} Firmen auf zwölf Lkw`);
    for (; schritte < 40; schritte++) {
      const vorher = lkw.reduce((n, v) => n + v.trailer.material[0].map.image.texte.length, 0);
      planenZeichnen(true);
      const neu = lkw.reduce((n, v) => n + v.trailer.material[0].map.image.texte.length, 0) - vorher;
      // (Name und Spruch einer Plane, höchstens von drei Lkw geteilt – 14 Lkw auf zwölf Plätzen)
      ok(neu <= 3 * 4, `ein Schritt hat ${neu} Zeilen gezeichnet`);
      if (!neu) break;
    }
    ok(schritte <= 12, `Runde ${runde}: nach ${schritte} Schritten ist noch eine Plane zu zeichnen`);
    // (auch die zwei, für die keine Plane mehr frei war: Der Chat glaubt v.company, game/lafamila.js schaut)
    ok(lkw.every(steht), `Runde ${runde}: auf der Plane steht eine andere Firma als am Lkw (Nummer ${lkw.findIndex((v) => !steht(v))})`);
  }
  // „Der allerletzte Weihnachtsbaum“ fährt nur im Advent („Weihnachtsdeko zu Weihnachten“, der Besitzer, 24.12.2026), alle
  // übrigen Firmen das ganze Jahr; auf den ersten zwölf Planen steht nie etwas, das nur zu seiner Zeit passt
  ok(SPEDITIONEN.slice(0, 12).every((f) => !f.zeit) && SPEDITIONEN.some((f) => f.zeit), 'eine Firma mit eigener Zeit steht unter den ersten zwölf, oder es gibt keine');
  for (const [zeit, tag] of [['Juli', new Date(2027, 6, 15, 11)], ['Ostern', new Date(2027, 2, 28, 11)], ['Advent', new Date(2026, 11, 24, 11)]]) {
    stelleTag(tag.getTime());
    const unterwegs = new Set();
    for (let runde = 0; runde < 40; runde++) {
      for (const v of lkw) v.inUse = false;
      for (const v of lkw) {
        v.inUse = true;
        v.neuBeschriften();
        unterwegs.add(v.company);
      }
    }
    for (const f of SPEDITIONEN) ok(unterwegs.has(f.n) === istZeit(f.zeit), `${zeit}: Die Plane „${f.n}“ ${unterwegs.has(f.n) ? 'ist unterwegs' : 'kommt nie'}`);
  }
  stelleTag(null);
  ok(wuerfe === w0, `${wuerfe - w0} Würfe aus Math.random beim Beschriften`);
  ok(leinwaende === l0, `${leinwaende - l0} neue Leinwände beim Beschriften`);
  const s1 = stand();
  ok(s1.every((v, i) => v - s0[i] === leer[i]), `beim Beschriften entstanden Materialien, Texturen oder Geometrien (${s1.map((v, i) => v - s0[i] - leer[i])})`);
  // Polizei, Begleitfahrzeug und Schwertransport behalten ihre
  for (const v of sonder) v.neuBeschriften();
  ok(sonder.every((v, i) => v.plate.material === schilder[i] && !v.tafel && !v.kleber), 'ein Sonderfahrzeug wurde neu beschriftet');

  // --- 6. Ausland ---
  const deutsch = [...SPEDITIONEN, ...HECKZEILEN, ...TRANSPORTER, ...WOHNMOBILE, ...AUFKLEBER];
  // (der Name der Großfamilie steht als Schriftzug auf ihrem Markt, models/lafamila.js)
  const texte = deutsch.filter((f) => !f.nurDeutsch).flatMap((f) => [f.n, f.s, f.t]).filter((t) => t && t !== 'Die Großfamilie');
  for (const t of texte) for (const l of SPRACHEN) ok(WOERTER[t]?.[l]?.trim(), `„${t}“ fehlt auf ${l} (src/aufschriften/fahrzeuge.js)`);
  for (const t of Object.keys(FAHRZEUGE)) ok(texte.includes(t), `„${t}“ steht auf keinem Fahrzeug mehr (src/aufschriften/fahrzeuge.js)`);
  ok(deutsch.filter((f) => f.nurDeutsch).length < 5, 'zu viele Aufschriften fahren im Ausland nicht mit');
  // Welche Seite die richtige ist, hängt vom Land ab. (Audit 11, R80-A7, 30.12.2026: In England stand „Keeping right is a matter
  // of honour“ auf den Lkw und „The driver sits front left“ auf den Pkw.)
  for (const cc of LINKS) ok(spracheVon({ cc, key: '' }) === 'en', `${cc} fährt links und ist nicht englisch beschildert: Dann genügt nurRechts nicht (src/models/vehicles.js)`);
  const nenntSeite = (f) => [f.n, f.s, f.t].some((t) => t && seitenTausch(t) !== t && /\b(left|right)\b/i.test(uebersetzt(t, 'en')));
  for (const f of deutsch) ok(!!f.nurRechts === nenntSeite(f), `„${f.n ?? f.t}“: nurRechts gehört genau an die Aufschriften, die im Linksverkehr nicht stimmen`);
  const falscheSeite = deutsch.filter((f) => f.nurRechts);
  const blaetter = fremdeFolien();
  for (const b of [blaetter.neu(), blaetter.neu()]) ok(b.stoff.stoff.size === TRANSPORTER.length + WOHNMOBILE.length + AUFKLEBER.length, `${b.stoff.stoff.size} Materialien auf einem fremden Blatt`);
  blaetter.alle.pop();
  const s2 = stand();
  const [w1, l1] = [wuerfe, leinwaende];
  const alleWagen = [...wagen, ...lkw];
  // (welche Blätter bereitliegen und welcher Wagen welche Sprache bekommt: tools/landessprache-test.mjs)
  let land = 'de';
  const los = (v, lang = land) => {
    v.inUse = true;
    v.neuBeschriften(lang);
  };
  const lauf = (g) => {
    for (const _ of g); // eslint-disable-line no-unused-vars
  };
  /** Weiter in ein anderes Land: Das Blatt seiner Sprache kommt dazu, das vorige wird frei. */
  const reise = (lang) => {
    if (lang !== 'de') lauf(blattHolen(lang));
    if (land !== 'de') blattLassen(land);
    land = lang;
  };
  /** Was an v steht: { blatt, material } der Tafel oder des Aufklebers, vom Lkw die Sprache seiner Plane. */
  const schriftVon = (v) => {
    const m = (v.tafel ?? v.kleber)?.material;
    return blaetter.alle.find((b) => [...b.stoff.stoff.values()].includes(m))?.sprache ?? 'de';
  };
  const planeIn = (v, lang) => {
    const f = SPEDITIONEN.find((x) => x.n === v.company);
    const da = v.trailer.material[0].map.image.texte.map((t) => t.text).join('').replace(/[ \u00a0]/g, '');
    return da.includes(uebersetzt(f.s, lang).replace(/[ \u00a0]/g, ''));
  };
  for (const v of alleWagen) v.inUse = false;
  const warten = blattHolen('fr');
  warten.next();
  los(wagen[0], 'fr');
  ok(schriftVon(wagen[0]) === 'de', 'Das französische Blatt ist noch nicht fertig, und schon fährt ein Wagen damit');
  lauf(warten);
  land = 'fr';
  const bunt = wagen.filter((v) => v.tafel);
  const fuer = (lang) => {
    for (let i = 0; i < 60; i++) {
      for (const v of alleWagen) v.inUse = false;
      for (const v of alleWagen) los(v);
      for (const v of wagen) if (v.tafel || v.beklebt) ok(schriftVon(v) === lang, `${lang}: ein ${v.kind} ist auf ${schriftVon(v)} beschriftet`);
      ok(!alleWagen.some((v) => deutsch.some((f) => f.nurDeutsch && f.n && v.company === f.n)), `${lang}: Ein Witz, den es nur auf Deutsch gibt, ist unterwegs`);
      const kleber = wagen.filter((v) => v.beklebt).map((v) => v.kleber.material);
      ok(!deutsch.some((f) => f.nurDeutsch && f.t && kleber.includes(folie('a', f.t, v0(lang)))), `${lang}: Ein deutscher Aufkleber klebt auf einem Pkw`);
      if (lang === 'en') ok(!falscheSeite.some((f) => AUFKLEBER.includes(f) && kleber.includes(folie('a', f.t, v0(lang)))), 'en: Ein Aufkleber nennt die falsche Seite');
      if (lang !== 'en' || i % 10) continue;
      for (let k = 0; k < 14; k++) planenZeichnen(true);
      const hinten = lkw.map((v) => v.trailer.material[2].map.image.texte.map((t) => t.text).join(' '));
      ok(!hinten.some((t) => /\b(left|right)\b/i.test(t)), `en: Hinten auf einem Lkw steht „${hinten.find((t) => /\b(left|right)\b/i.test(t))}“`);
    }
    for (let i = 0; i < 14; i++) planenZeichnen(true);
    for (const v of lkw) ok(planeIn(v, lang), `${lang}: Auf der Plane von „${v.company}“ steht der Spruch nicht in dieser Sprache`);
  };
  const v0 = (lang) => blaetter.alle.find((b) => b.sprache === lang);
  fuer('fr');
  ok(blaetter.alle.length === 1 && leinwaende === l1, `Frankreich braucht ${blaetter.alle.length} Blätter und ${leinwaende - l1} neue Leinwände`);
  const gewuerfelt = wuerfe - w1;
  const s3 = stand();
  ok(!gewuerfelt && s3.every((v, i) => v - s2[i] === leer[i]), `beim Beschriften im Ausland entstand etwas Neues (${s3.map((v, i) => v - s2[i] - leer[i])}) oder zog eine Zahl aus Math.random (${gewuerfelt})`);
  // über die Grenze nach Spanien: Wer schon fährt, bleibt französisch, bis er aus dem Verkehr ist
  const vorher = bunt.map((v) => [v.tafel.material, v.tafel.material.map.image.texte.length]);
  reise('es');
  ok(blaetter.alle.length === 2 && bunt.every((v, i) => v.tafel.material === vorher[i][0] && v.tafel.material.map.image.texte.length === vorher[i][1]), 'An der Grenze ändert sich die Schrift eines fahrenden Wagens');
  fuer('es');
  // … und das Blatt, das niemand mehr braucht, ist wieder frei: Zwei reichen für jede Reise
  for (const lang of ['pt', 'es', 'fr', 'nl', 'de', 'en']) {
    reise(lang);
    if (lang !== 'de') fuer(lang);
    else for (const v of wagen) los(v);
  }
  ok(blaetter.alle.length === 2, `${blaetter.alle.length} fremde Blätter nach acht Ländern`);
  ok(FREMDE_WAGEN.size === wagen.length, `${FREMDE_WAGEN.size} von ${wagen.length} Wagen tragen ein fremdes Blatt`);
  // Mehr als zwölf Lkw zugleich, zwölf davon diesseits der Grenze (Durchsicht von #607): Der dreizehnte trug drüben eine deutsche
  // Plane. Jetzt teilt er sich nur eine in seiner Sprache, sonst ist seine weiß. Die anderen behalten ihre, nah und fern
  const plane = (v) => [v.trailer.material, v.fern[1].material, v.company];
  for (const fremde of [0, 1]) {
    for (const v of alleWagen) v.inUse = false;
    lkw.slice(0, 12).forEach((v, i) => los(v, i < fremde ? 'fr' : 'de'));
    for (let i = 0; i < 14; i++) planenZeichnen(true);
    const davor = lkw.slice(0, 12).map(plane);
    const s4 = stand();
    for (const v of lkw.slice(12)) los(v, 'fr');
    for (let i = 0; i < 14; i++) planenZeichnen(true);
    ok(stand().every((v, i) => v - s4[i] === leer[i]), 'Für den dreizehnten Lkw entstand unterwegs etwas Neues');
    ok(lkw.slice(0, 12).every((v, i) => plane(v).every((x, j) => x === davor[i][j])), 'Der dreizehnte Lkw ändert die Plane eines anderen');
    for (const v of lkw.slice(12)) {
      if (fremde) ok(v.trailer.material === lkw[0].trailer.material && v.fern[1].material === lkw[0].fern[1].material && planeIn(v, 'fr'), `Der dreizehnte Lkw teilt sich nicht die französische Plane, sondern „${v.company}“`);
      else ok([...v.trailer.material, ...v.fern[1].material].every((m) => !m.map) && v.company === null, `Auf der Plane des dreizehnten Lkw steht in Frankreich „${v.company}“`);
    }
  }
  // … und beim nächsten Mal hat auch er wieder eine eigene
  for (const v of alleWagen) v.inUse = false;
  for (const v of [...lkw].reverse()) los(v, 'fr');
  for (let i = 0; i < 14; i++) planenZeichnen(true);
  ok(lkw.every((v) => planeIn(v, 'fr')) && new Set(lkw.map((v) => v.company)).size === 12, 'Ein Lkw mit weißer Plane bekommt keine neue');
  // Im Verkehr (ohne sofort) wartet die erste Plane sechs Bilder, danach kommt in jedem zweiten Aufruf eine (#549): In dem
  // Bild, in dem die Lkw dazukommen, bauen schon Straße und Schilder
  {
    for (const v of alleWagen) v.inUse = false;
    for (const v of lkw.slice(0, 12)) los(v, 'de');
    const zeilen = () => lkw.slice(0, 12).reduce((n, v) => n + v.trailer.material[0].map.image.texte.length, 0);
    const wann = [];
    for (let i = 0; i < 60; i++) {
      const vorher = zeilen();
      planenZeichnen();
      if (zeilen() !== vorher) wann.push(i);
    }
    ok(wann.length === 12, `im Verkehr ${wann.length} statt 12 Planen gezeichnet`);
    ok(wann[0] >= 12, `die erste Plane kommt schon im Aufruf ${wann[0]}`);
    ok(wann.every((x, i) => !i || x - wann[i - 1] >= 2), `zwei Planen in aufeinanderfolgenden Aufrufen (${wann})`);
  }
  // ein Abbruch gibt das Blatt zurück
  const halb = blattHolen('it');
  halb.next();
  halb.return();
  ok(blaetter.alle.reduce((n, b) => n + b.nutzer, 0) === 1, 'Ein abgebrochener Wechsel behält sein Blatt');
  // Linksverkehr: Jede Fläche kommt für sich seitenverkehrt an, Seite und Heck einer Tafel vertauschen sich nicht
  schriftSpiegeln(true);
  const g = blaetter.nimm('da');
  g.ctx.getImageData = (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  LEINWAND.lesbar = true; // (diese hier malt nur zum Schein. Liest ein Browser Rauschen zurück: karg-test)
  const zellen = [];
  g.tex.image.getContext('2d').putImageData = (b, x, y) => zellen.push([x, y, b.width, b.height].join());
  lauf(blaetter.malen(g));
  const soll = folien().liste.flatMap((f) => f.zellen.map(([x, y, w, h]) => [f.x + x, f.y + y, w, h].join()));
  ok(zellen.length === soll.length && soll.every((z) => zellen.includes(z)), `Linksverkehr: ${zellen.length} von ${soll.length} Flächen gespiegelt`);
  blaetter.lass(g);
  schriftSpiegeln(false);
  reise('de');

  // eine bestimmte Firma (Prüfbilder) bleibt
  const fest = new Vehicle('lkw', { company: 5 });
  fest.neuBeschriften();
  ok(fest.company === SPEDITIONEN[5].n, `die feste Firma wechselte zu ${fest.company}`);
  ok(folie('k', 'gibt es nicht') === undefined, 'ein unbekanntes Kennzeichen darf kein Feld haben');
  // Dach und Stirnwand der Fernform zeigen nur einen Punkt einer Leinwand (models/fernform.js planeFern). Er muss bei
  // jeder Firma die Farbe der Plane haben, auch im Linksverkehr, wo schrift.js die Leinwand seitenverkehrt zeigt
  // (Code-Audit 11 R60-D2: Dort war er bei 8 von 34 Firmen braun, grün oder schwarz)
  SPEDITIONEN.forEach((f, company) => {
    const { geometry: g, material } = new Vehicle('lkw', { company }).fern[1];
    const { uv } = g.attributes;
    let punkte = 0;
    for (const { start, count, materialIndex } of g.groups) {
      const bild = material[materialIndex].map.image;
      for (let k = start; k < start + count; k += 3) {
        const ecken = [0, 1, 2].map((j) => [uv.getX(g.index.getX(k + j)) * bild.width, (1 - uv.getY(g.index.getX(k + j))) * bild.height]);
        const [x, y] = ecken[0];
        if (ecken.some((e) => e[0] !== x || e[1] !== y)) continue;
        punkte++;
        for (const [wo, px] of [['', x], [' im Linksverkehr', bild.width - x]]) ok(String(bild.farbeBei(px, y)) === String(rgb(f.bg)), `Fernform „${f.n}“: Dach oder Stirnwand${wo} ${bild.farbeBei(px, y)} statt ${rgb(f.bg)}`);
      }
    }
    ok(punkte === 4, `Fernform „${f.n}“: ${punkte} einfarbige Dreiecke statt vier (Dach und Stirnwand)`);
  });
}

Math.random = wuerfel;
console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `Aufschriften: ${checks} Prüfungen bestanden (${LISTEN.map(([n]) => `${daten[n].length} ${n.toLowerCase()}`).join(', ')})`);
process.exit(fails ? 1 : 0);
