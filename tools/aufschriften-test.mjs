// Aufschriften aus dem Wissensarchiv (src/data-aufschriften.js, src/models/aufschriften.js) ohne Grafik:
// node tools/aufschriften-test.mjs
//   1. Quellen: Jede Aufschrift trägt mindestens eine, und jede steht im Archiv (backrooms/wissensarchiv): das Video samt
//      Länge, die Seite des Wikis, der Clip. Über jeder neuen steht der Anlass. plan/AUFSCHRIFTEN.md passt dazu.
//   2. Texte: keine doppelt, keine Leerzeichen am Rand, gültige Kennzeichen, jedes Piktogramm und jede Aufmachung
//      vorhanden und benutzt, die Transporter in einer Farbe des Verkehrs.
//   3. Schrift: gezeichnet auf einer Leinwand, die mitmisst (lib/messleinwand.mjs): alles steht in seinem Feld, ist groß
//      genug zum Lesen und hebt sich vom Grund ab, nichts steht übereinander. Auf dem gemeinsamen Blatt überlappt kein
//      Feld ein anderes, und jede Schrift liegt ganz in einem Feld, das im Linksverkehr zurückgespiegelt wird.
//   4. Stapel (src/zufall.js): alles kommt einmal dran, bevor sich etwas wiederholt.
//   5. Verkehr: Bei jedem Auftritt neue Aufschriften, ohne eine Zahl aus Math.random, ohne neue Texturen, Materialien und
//      Geometrien; zwölf Lkw tragen zwölf Firmen, je Schritt wird höchstens eine Plane gezeichnet, Aufkleber passen zum
//      Wagen, Polizei und Schwertransport behalten ihre Kennzeichen.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { kontrast, messleinwand, rgb } from './lib/messleinwand.mjs';
import { anlaesse, clipnamen, klartext, LISTEN, quellen, tabelle, videoliste, wikiseiten } from './lib/aufschriften-liste.mjs';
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
const { FELDER, folie, folien, HECK_PX, PLANE_PX, PLANEN_ARTEN, zeichneHeck, zeichnePlane } = await import('../src/models/aufschriften.js');
const { PIKTOGRAMME } = await import('../src/models/piktogramme.js');
const { schriftZahl } = await import('../src/schrift.js');
const { stapel, zufall, zufallKeim } = await import('../src/zufall.js');

// --- 1. Quellen ---------------------------------------------------------------------------------------------------
{
  const videos = videoliste();
  const seiten = wikiseiten();
  const clips = clipnamen();
  const warum = anlaesse();
  ok(Object.keys(videos).length > 600 && seiten.size > 1500 && clips.size > 900, `Archiv gelesen: ${Object.keys(videos).length} Videos, ${seiten.size} Wiki-Seiten, ${clips.size} Clips`);
  ok(Object.entries(daten).filter(([, v]) => Array.isArray(v)).every(([n]) => LISTEN.some(([l]) => l === n)), 'eine Liste fehlt in tools/lib/aufschriften-liste.mjs LISTEN');
  for (const [name] of LISTEN) {
    const liste = daten[name];
    ok(warum[name]?.length === liste.length, `${name}: ${warum[name]?.length} Zeilen im Quelltext, ${liste.length} Einträge (je Eintrag eine Zeile)`);
    liste.forEach((f, i) => {
      const wer = `${name} „${klartext(f)}“`;
      const q = quellen(f.q);
      ok(q.length > 0, `${wer}: keine Quelle`);
      for (const x of q) {
        if (x.art === 'video') {
          ok(videos[x.id], `${wer}: Video ${x.id} kennt das Archiv nicht`);
          ok(!videos[x.id] || x.t <= videos[x.id].laenge_s, `${wer}: Sekunde ${x.t} liegt hinter dem Ende von ${x.id}`);
        } else if (x.art === 'wiki') ok(seiten.has(x.id), `${wer}: Wiki-Seite ${x.id} kennt das Archiv nicht`);
        else if (x.art === 'clip') ok(clips.has(x.id), `${wer}: Clip ${x.id} kennt das Archiv nicht`);
        else ok(x.art === 'spiel', `${wer}: Quelle „${x.id}“ ist weder Video, Wiki-Seite noch Clip`);
      }
      ok(q.some((x) => x.art === 'spiel') || (warum[name]?.[i] ?? '').length >= 12, `${wer}: Über dem Eintrag steht kein Anlass`);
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
  const KUERZEL = new Set('KS GF FD SI F MZ B HU DA OF HH K DO MÜ AB LI MA TÜ BI KE KL EU IN WI WL UN HD PA BA RE ES'.split(' '));
  KENNZEICHEN.forEach(({ t }, i) => {
    const m = /^([A-ZÄÖÜ]{1,3})-([A-Z]{1,2}) ([1-9]\d{0,3})$/.exec(t);
    ok(KUERZEL.has(t.split('-')[0]), `Kennzeichen ${t}: Kürzel unbekannt`);
    ok(i < 16 || (m && t.replace(/[- ]/g, '').length <= 8), `Kennzeichen ${t}: so eines gibt es nicht (ein bis zwei Buchstaben, bis zu vier Ziffern, höchstens acht Zeichen)`);
  });
  for (const f of TRANSPORTER) ok(!f.platte || KENNZEICHEN.some((k) => k.t === f.platte), `Transporter „${f.n}“: Kennzeichen ${f.platte} steht nicht in der Liste`);
  const bilder = [...SPEDITIONEN, ...TRANSPORTER].map((f) => f.bild).filter(Boolean);
  for (const b of bilder) ok(PIKTOGRAMME[b], `Piktogramm „${b}“ fehlt`);
  for (const b of Object.keys(PIKTOGRAMME)) ok(bilder.includes(b), `Piktogramm „${b}“ benutzt niemand`);
  for (const f of SPEDITIONEN) ok(PLANEN_ARTEN[f.art ?? 'klassisch'] && (f.art !== 'bild' && f.art !== 'zwei') === !f.bild, `Plane „${f.n}“: Aufmachung ${f.art} und Bild ${f.bild} passen nicht zusammen`);
  for (const a of Object.keys(PLANEN_ARTEN)) ok(SPEDITIONEN.some((f) => (f.art ?? 'klassisch') === a), `Aufmachung „${a}“ benutzt niemand`);
}

// --- 3. Schrift ---------------------------------------------------------------------------------------------------
{
  // Kontrast einer Schrift zum Grund: der schlechteste Wert an neun Punkten ihres Kastens
  const abheben = (c, t) => {
    const [x0, y0, x1, y1] = t.kasten;
    let k = Infinity;
    for (const [a, b] of [[0.1, 0.5], [0.3, 0.5], [0.5, 0.5], [0.7, 0.5], [0.9, 0.5], [0.05, 0.15], [0.95, 0.15], [0.05, 0.85], [0.95, 0.85]]) {
      const grund = c.farbeBei(x0 + (x1 - x0) * a, y0 + (y1 - y0) * b, t.nr);
      if (grund) k = Math.min(k, kontrast(rgb(t.farbe), grund));
    }
    return k;
  };
  const ueber = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 1 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 1;
  // die Zeilen, in denen text innerhalb von feld steht (hintereinander geschrieben); leer: steht nicht da
  const zeilenVon = (c, text, feld) => {
    const nah = c.texte.filter((t) => t.kasten[0] >= feld[0] - 40 && t.kasten[2] <= feld[2] + 40 && t.kasten[1] >= feld[1] - 40 && t.kasten[3] <= feld[3] + 40);
    const ganz = text.replace(/[| ]/g, '');
    for (let i = 0; i < nah.length; i++) {
      let da = '';
      for (let j = i; j < nah.length && ganz.startsWith(da); j++) {
        da += nah[j].text.replaceAll(' ', '');
        if (da === ganz) return nah.slice(i, j + 1);
      }
    }
    return [];
  };
  /** Texte eines Bilds prüfen: texte [[Text, kleinste Schrift in px] …], alle innerhalb von feld [x0, y0, x1, y1]. */
  const pruefe = (c, wer, texte, feld) => {
    ok(c.fehler.length === 0, `${wer}: ${c.fehler[0]}`);
    const alle = [];
    for (const [text, klein] of texte) {
      const zz = zeilenVon(c, text, feld);
      ok(zz.length > 0, `${wer}: „${text}“ steht nicht da`);
      for (const t of zz) {
        ok(t.kasten[0] >= feld[0] + 2 && t.kasten[2] <= feld[2] - 2 && t.kasten[1] >= feld[1] && t.kasten[3] <= feld[3], `${wer}: „${t.text}“ ragt aus seinem Feld (${t.kasten.map(Math.round)} in ${feld})`);
        ok(t.px >= klein, `${wer}: „${t.text}“ ist nur ${t.px.toFixed(1)} px hoch statt ${klein}`);
        const k = abheben(c, t);
        ok(k >= 3, `${wer}: „${t.text}“ hebt sich kaum ab (Kontrast ${k.toFixed(2)})`);
        for (const o of alle) ok(!ueber(o.kasten, t.kasten), `${wer}: „${o.text}“ und „${t.text}“ stehen übereinander`);
        alle.push(t);
      }
    }
  };
  // Planen und Heckportale: 256 und 384 px für 2,75 m, 26 px Schrift sind 28 und 19 cm hoch
  for (const f of SPEDITIONEN) {
    const c = messleinwand();
    [c.width, c.height] = [PLANE_PX.w, PLANE_PX.h];
    zeichnePlane(c.getContext('2d'), f);
    pruefe(c, `Plane „${f.n}“`, [[f.n, 45], [f.s, 26]], [0, 0, PLANE_PX.w, PLANE_PX.h]);
    // Aus dem Bildpunkt 32, 8 nimmt die Fernform die Farbe von Dach und Stirnwand (models/fernform.js planeFern)
    ok(String(c.farbeBei(32, 8)) === String(rgb(f.bg)), `Plane „${f.n}“: Bildpunkt 32, 8 ist nicht mehr die Farbe der Plane`);
  }
  // Heckportale: jede Zeile auf jeder Farbe einer Firma, jede Firma darunter
  const heck = (f, z) => {
    const c = messleinwand();
    [c.width, c.height] = [HECK_PX.w, HECK_PX.h];
    zeichneHeck(c.getContext('2d'), f, z);
    pruefe(c, `Heck „${z}“ / „${f.n}“`, [[z, 26], [f.n, 20]], [0, 0, HECK_PX.w, HECK_PX.h]);
  };
  SPEDITIONEN.forEach((f, i) => heck(f, HECKZEILEN[i % HECKZEILEN.length].t));
  HECKZEILEN.forEach((z, i) => heck(SPEDITIONEN[(i * 5 + 3) % SPEDITIONEN.length], z.t));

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
  for (const f of TRANSPORTER) {
    const p = felder.get('t:' + f.n);
    pruefe(c, `Transporter „${f.n}“`, [[f.n, 21], [f.s, 13]], zelle(p, FELDER.transporter.seite));
    pruefe(c, `Transporter „${f.n}“ (Heck)`, [[f.n, 15]], zelle(p, FELDER.transporter.heck));
  }
  for (const f of WOHNMOBILE) {
    const p = felder.get('w:' + f.t);
    pruefe(c, `Wohnmobil „${f.t}“`, [[f.t, 20]], zelle(p, FELDER.wohnmobil.seite));
    pruefe(c, `Wohnmobil „${f.t}“ (Heck)`, [[f.t, 14]], zelle(p, FELDER.wohnmobil.heck));
  }
  for (const f of AUFKLEBER) pruefe(c, `Aufkleber „${f.t}“`, [[f.t, 20]], zelle(felder.get('a:' + f.t), [0, 0, FELDER.aufkleber.w, FELDER.aufkleber.h]));
  for (const f of KENNZEICHEN) pruefe(c, `Kennzeichen ${f.t}`, [[f.t, 30]], zelle(felder.get('k:' + f.t), [0, 0, FELDER.kennzeichen.w, FELDER.kennzeichen.h]));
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
  const { CAR_TYPES, COLORS, planenZeichnen, prewarmVehicles, Vehicle } = await import('../src/models/vehicles.js');
  for (const f of TRANSPORTER) ok(COLORS.some(([c]) => c === f.lack), `Transporter „${f.n}“: Farbe 0x${f.lack.toString(16)} fährt sonst niemand`);
  prewarmVehicles();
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
  // … 600 Auftritte
  const gesehen = { tafel: new Set(), band: new Set(), kleber: new Set(), schild: new Set() };
  let beklebt = 0;
  let pkw = 0;
  const name = new Map([...folien().stoff].map(([k, m]) => [m, k]));
  for (let runde = 0; runde < 40; runde++) {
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
  ok(beklebt > 0.3 * pkw && beklebt < 0.6 * pkw, `${beklebt} von ${pkw} Pkw mit Aufkleber`);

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
      planenZeichnen();
      const neu = lkw.reduce((n, v) => n + v.trailer.material[0].map.image.texte.length, 0) - vorher;
      // (Name und Spruch einer Plane, höchstens von drei Lkw geteilt – 14 Lkw auf zwölf Plätzen)
      ok(neu <= 3 * 4, `ein Schritt hat ${neu} Zeilen gezeichnet`);
      if (!neu) break;
    }
    ok(schritte <= 12, `Runde ${runde}: nach ${schritte} Schritten ist noch eine Plane zu zeichnen`);
    ok(zwoelf.every(steht), `Runde ${runde}: auf der Plane steht eine andere Firma als am Lkw`);
  }
  ok(wuerfe === w0, `${wuerfe - w0} Würfe aus Math.random beim Beschriften`);
  ok(leinwaende === l0, `${leinwaende - l0} neue Leinwände beim Beschriften`);
  const s1 = stand();
  ok(s1.every((v, i) => v - s0[i] === leer[i]), `beim Beschriften entstanden Materialien, Texturen oder Geometrien (${s1.map((v, i) => v - s0[i] - leer[i])})`);
  // Polizei, Begleitfahrzeug und Schwertransport behalten ihre
  for (const v of sonder) v.neuBeschriften();
  ok(sonder.every((v, i) => v.plate.material === schilder[i] && !v.tafel && !v.kleber), 'ein Sonderfahrzeug wurde neu beschriftet');
  // eine bestimmte Firma (Prüfbilder) bleibt
  const fest = new Vehicle('lkw', { company: 5 });
  fest.neuBeschriften();
  ok(fest.company === SPEDITIONEN[5].n, `die feste Firma wechselte zu ${fest.company}`);
  ok(folie('k', 'gibt es nicht') === undefined, 'ein unbekanntes Kennzeichen darf kein Feld haben');
}

Math.random = wuerfel;
console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `Aufschriften: ${checks} Prüfungen bestanden (${LISTEN.map(([n]) => `${daten[n].length} ${n.toLowerCase()}`).join(', ')})`);
process.exit(fails ? 1 : 0);
