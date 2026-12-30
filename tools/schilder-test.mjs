// Prüfstand Schilder der Orte (src/world/kit/schilder.js; Texte und Quellen: src/data-aufschriften.js, geprüft in
// tools/aufschriften-test.mjs) ohne Grafik: node tools/schilder-test.mjs
//   1. Blatt: Jede Aufschrift hat ihr Feld im Schilder-Atlas. Keines ragt hinaus, keines überlappt ein anderes oder den
//      alten Teil, und jedes ist so groß wie das Grundfeld, an dessen Stelle es rückt.
//   2. Schrift, gezeichnet auf einer Leinwand, die mitmisst: alles steht in seinem Feld, ist groß genug zum Lesen, hebt
//      sich vom Grund ab, nichts steht übereinander. Jede Aufmachung ist da und wird benutzt. In den kleinen Bildern
//      sieht man jede Form: Keine ist in der Farbe gezeichnet, die dort schon liegt.
//   3. Auswahl: Jeder Ort zeigt jede Aufschrift, bevor sich eine wiederholt, sein eigenes Fundstück zuerst; zwei
//      Nachbarorte beginnen nicht mit demselben Schild; keine Aufschrift hängt kaum irgendwo vorn. Dieselbe Frage bekommt
//      dieselbe Antwort, und der Würfel des Spiels rollt dafür nicht.
//   4. Zusammensetzen (citycore.js composeGeo): Der Tausch ändert nichts als die Atlas-Koordinaten der Grundfelder, und
//      die liegen danach an derselben Stelle des neuen Felds.
//   5. Orte (city.js buildTown): Ein Laden trägt nah wie fern dasselbe Schild, das Fundstück hängt, die SkylineTV-LIVE-Stadt
//      und die Zuckerwatte-Bude behalten ihre Schilder, die Fans am Ziel halten verschiedene hoch.
//   6. Banner an den Brücken (scenery.js): lesbar, jede Brücke mit eigenem Tuch, beim Bemalen keine neue Textur.
//   7. Fans mit Schild (haltung.js schildhalten, leben.js tafelLage), in jeder Form und Kleidung, während sie sich bewegen:
//      Vor dem Gesicht steht nichts, beide Fäuste greifen die Unterkante.
//   8. Freie Sicht (haus-bau.js): In keinem Baustil steht vor einem Schild etwas vom selben Haus, nah wie fern, auch kein
//      Pfeiler eines Laubengangs, keine Konsole eines Balkons und kein Balkenkopf. Wo kein Schild hängt, trägt den Balkon
//      eine Reihe Konsolen ohne Lücke.
import * as THREE from 'three';
import { bildpruefer, messleinwand, schriftpruefer, ueber } from './lib/messleinwand.mjs';
import { mulberry32 } from '../src/util.js';

let fails = 0;
let checks = 0;
import { readFileSync } from 'node:fs';
const ok = (c, text) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 40) console.error('  ✗ ' + text);
  }
};
const pruefe = schriftpruefer(ok);

let leinwaende = 0;
globalThis.document = {
  createElement: () => {
    leinwaende++;
    return messleinwand();
  },
};
let wuerfe = 0;
const saat = mulberry32(2212);
Math.random = () => {
  wuerfe++;
  return saat();
};

const { BANNER, FANSCHILDER, FILME, LAEDEN, PLAKATE, aufDeutsch } = await import('../src/data-aufschriften.js');
const { GRUNDFELDER, PLAKAT_ARTEN, SCHILD_ARTEN, SCHILD_FELDER, schildGruppe, schildReihe, schildwahl, zeichneBanner } = await import('../src/world/kit/schilder.js');
const { atlasFelder, atlasUV, cityCore, composeGeo } = await import('../src/world/kit/citycore.js');
const { isModellstadt, MODELLSTADT } = await import('../src/world/kit/ortsprofil.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { schriftZahl } = await import('../src/schrift.js');
const { PIKTOGRAMME } = await import('../src/models/piktogramme.js');
const { W } = await import('../src/curve.js');
const bilder = bildpruefer(ok, PIKTOGRAMME);

const feldVon = new Map(SCHILD_FELDER.map(([key, x, y, w, h]) => [key, [x, y, w, h]]));
/** Der Eintrag zu einem Feld: 'laden:3' → LAEDEN[3] */
const EINTRAEGE = { laden: LAEDEN, film: FILME, plakat: PLAKATE, fan: FANSCHILDER };
const eintrag = (key) => {
  const [art, i] = key.split(':');
  return EINTRAEGE[art]?.[+i] ?? null;
};
const ORTE = places.filter((p) => !isModellstadt(p));
const GRUPPEN = [...new Set([...GRUNDFELDER.map((g) => schildGruppe(g)), 'film'])];

// --- 1. Blatt -----------------------------------------------------------------------------------------------------
const kern = cityCore(W);
const blatt = Object.values(kern).find((m) => m?.map?.image?.texte && m.map.image.width >= 1024).map.image;
{
  ok(SCHILD_FELDER.length === LAEDEN.length + FILME.length + PLAKATE.length + FANSCHILDER.length && feldVon.size === SCHILD_FELDER.length, `${feldVon.size} Felder für ${LAEDEN.length + FILME.length + PLAKATE.length + FANSCHILDER.length} Aufschriften`);
  ok(blatt.width === blatt.height && blatt.width <= 2048, `das Blatt misst ${blatt.width} × ${blatt.height}: Mehr als 2.048 kann nicht jedes Gerät`);
  // alle Felder, auch die von Hand gesetzten (citycore.js ATLAS_FIXED)
  const kaesten = atlasFelder().map(([key, x, y, w, h]) => [key, [x, y, x + w, y + h]]);
  ok([...feldVon].every(([key, [x, y, w, h]]) => kaesten.some(([k, a]) => k === key && a.join() === [x, y, x + w, y + h].join())), 'eine Aufschrift liegt nicht, wo sie gemalt wird');
  {
    const [, [x0, y0, x1, y1]] = kaesten.find(([key]) => key === 's:kurhaus');
    pruefe(blatt, 'Kurhaus Wiesbaden', [['AQUIS MATTIACIS', 17]], [x0 + 4, y0 + 4, x1 - 4, y1 - 4]);
  }
  kaesten.forEach(([key, a], i) => {
    ok(a[0] >= 0 && a[1] >= 0 && a[2] <= blatt.width && a[3] <= blatt.height, `Feld ${key} ragt über das Blatt hinaus`);
    for (const [k2, b] of kaesten.slice(0, i)) ok(!ueber(a, b), `die Felder ${key} und ${k2} überlappen`);
  });
  const mass = (key) => {
    const [u0, v0, u1, v1] = atlasUV(key);
    return [Math.round((u1 - u0) * blatt.width), Math.round((v1 - v0) * blatt.height)].join(' × ');
  };
  for (const gruppe of GRUPPEN) {
    const masse = new Set([...schildReihe(ORTE[0], gruppe), ...schildReihe(ORTE.find((p) => p.cc === 'US'), gruppe), ...GRUNDFELDER.filter((g) => schildGruppe(g, gruppe === 'film') === gruppe)].map(mass));
    ok(masse.size === 1, `Gruppe ${gruppe}: Felder verschieden groß (${[...masse].join(', ')})`);
  }
}

// --- 2. Schrift ---------------------------------------------------------------------------------------------------
{
  const innen = ([x, y, w, h]) => [x + 4, y + 4, x + w - 4, y + h - 4];
  // Ladenschilder: 56 px für 0,52 m, 22 px Schrift sind 20 cm hoch, 13 px 12 cm. Plakate: 184 px für 1,65 m.
  for (const [key, feld] of feldVon) {
    const f = eintrag(key);
    const art = key.split(':')[0];
    if (art === 'laden') {
      // (kaputte Buchstaben eines Leuchtschilds leuchten nicht, der Rest muss lesbar sein)
      const name = [...f.n].filter((_, i) => !f.aus?.includes(i)).join('');
      ok(name.replaceAll(' ', '').length >= 0.8 * f.n.replaceAll(' ', '').length, `„${f.n}“: zu viele Buchstaben kaputt`);
      pruefe(blatt, `Laden „${f.n}“`, [[name, 21], [f.s, 13]], innen(feld));
    } else if (art === 'fan') pruefe(blatt, `Fan-Schild „${f.t}“`, [[f.t, 14]], innen(feld));
    else pruefe(blatt, `Plakat „${f.n}“`, [[f.n, 12], ...(f.s ? [[f.s, 10]] : [])], innen(feld));
  }
  // die Bilder der Läden, Plakate und Filme an ihrem wirklichen Platz (Code-Audit 11 R60-D3: Auf einem hellen Plakat war
  // der weiße Zug bis auf Fenster, Streifen und Lampen unsichtbar)
  const formen = bilder();
  ok(formen > 300, `nur ${formen} Formen in Bildern gezeichnet`);
  for (const f of LAEDEN) ok(SCHILD_ARTEN[f.art ?? 'band'], `„${f.n}“: Aufmachung ${f.art} fehlt`);
  for (const f of [...PLAKATE, ...FILME]) ok(PLAKAT_ARTEN[f.art ?? 'bild'], `„${f.n}“: Aufmachung ${f.art} fehlt`);
  for (const a of Object.keys(SCHILD_ARTEN)) ok(LAEDEN.some((f) => (f.art ?? 'band') === a), `Aufmachung „${a}“ benutzt niemand`);
  for (const a of Object.keys(PLAKAT_ARTEN)) ok(PLAKATE.some((f) => (f.art ?? 'bild') === a) || FILME.some((f) => (f.art ?? 'film') === a), `Aufmachung „${a}“ benutzt niemand`);
  // kein Text steht auf zwei verschiedenen Schildern
  const texte = [...LAEDEN, ...FILME, ...PLAKATE].map((f) => f.n).concat(FANSCHILDER.map((f) => f.t), BANNER.map((f) => f.t)).map((t) => t.replaceAll('|', ' ').toLowerCase());
  ok(new Set(texte).size === texte.length, `auf zwei Schildern steht dasselbe: ${texte.filter((t, i) => texte.indexOf(t) !== i)}`);
}

// --- 3. Auswahl ---------------------------------------------------------------------------------------------------
{
  const w0 = wuerfe;
  const mitEszett = (k) => ['n', 's', 't'].some((f) => eintrag(k)?.[f]?.includes('ß'));
  for (const f of [...LAEDEN, ...FILME, ...PLAKATE, ...FANSCHILDER]) ok(!f.ort || places.some((p) => p.key === f.ort), `„${f.n ?? f.t}“: den Ort ${f.ort} gibt es nicht`);
  const abstand = (a, b) => (b.lat - a.lat) ** 2 + ((b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180)) ** 2;
  const naechster = ORTE.map((a, i) => ORTE.reduce((best, b, j) => (j !== i && (best < 0 || abstand(a, b) < abstand(a, ORTE[best])) ? j : best), -1));
  for (const gruppe of GRUPPEN) {
    const reihen = ORTE.map((p) => schildReihe(p, gruppe));
    const alle = [...new Set(reihen.flat())];
    ok(alle.length >= 4, `Gruppe ${gruppe}: nur ${alle.length} Aufschriften`);
    // (was nur auf Deutsch ein Witz ist, etwa ein falscher Apostroph, hängt nur dort, wo Schilder deutsch sind)
    const ueberall = alle.filter((k) => !eintrag(k)?.nurDeutsch);
    ok(ueberall.length >= 3, `Gruppe ${gruppe}: im Ausland nur ${ueberall.length} Aufschriften`);
    reihen.forEach((r, i) => {
      // (in der Schweiz und in Liechtenstein schreibt man kein ß)
      const soll = ['CH', 'LI'].includes(ORTE[i].cc) ? alle.filter((k) => !mitEszett(k)) : aufDeutsch(ORTE[i]) ? alle : ueberall;
      ok(soll.length >= 3, `${ORTE[i].key}, ${gruppe}: nur ${soll.length} Aufschriften`);
      ok(r.length === soll.length && new Set(r).size === r.length && soll.every((k) => r.includes(k)), `${ORTE[i].key}, ${gruppe}: nicht jede Aufschrift genau einmal`);
    });
    // das Fundstück des Orts zuerst (mehrere: alle vor den anderen)
    ORTE.forEach((p, i) => {
      const eigene = alle.filter((k) => eintrag(k)?.ort === p.key && (aufDeutsch(p) || !eintrag(k).nurDeutsch));
      ok(eigene.every((k) => reihen[i].indexOf(k) < eigene.length), `${p.key}: das Fundstück (${eigene.map((k) => eintrag(k).n)}) hängt nicht vorn`);
    });
    const gleich = ORTE.filter((p, i) => reihen[i][0] === reihen[naechster[i]][0]);
    ok(gleich.length === 0, `Gruppe ${gruppe}: ${gleich.length} Orte beginnen mit demselben Schild wie ihr nächster Nachbar (${gleich.slice(0, 3).map((p) => p.key)})`);
    for (const k of alle) {
      const n = reihen.filter((r) => r[0] === k).length;
      ok(n >= (0.4 * ORTE.length) / alle.length, `Gruppe ${gruppe}: ${k} hängt nur in ${n} Orten vorn`);
    }
  }
  // (Wunsch des Eigentümers, 28.12.2026: Deutsch „nur in Österreich, Deutschland, Südtirol, Liechtenstein und der Schweiz“. Was
  // anderswo auf den Schildern steht, liest tools/landessprache-test.mjs.)
  const deutscheLaender = new Set(ORTE.filter(aufDeutsch).map((p) => p.cc));
  ok([...deutscheLaender].sort().join() === 'AT,CH,DE,LI', `Deutsch steht da in ${[...deutscheLaender]}`);
  ok(ORTE.filter((p) => ['DE', 'AT', 'CH', 'LI'].includes(p.cc)).every(aufDeutsch) && aufDeutsch({ key: 'Bozen', cc: 'IT' }) && !aufDeutsch({ key: 'Rom', cc: 'IT' }), 'Der deutsche Sprachraum hat ein Loch, oder Südtirol fehlt');
  const koeln = places.find((p) => p.key === 'Köln');
  const [a, b] = [schildwahl(koeln), schildwahl({ key: koeln.key, name: koeln.name })];
  const haeuser = Array.from({ length: 30 }, () => ({}));
  const zeile = (w) => haeuser.map((h) => w(h, 'cafe'));
  const erste = zeile(a);
  ok(erste.join() === zeile(a).join() && erste.join() === zeile(b).join(), 'derselbe Laden bekam beim zweiten Mal ein anderes Schild');
  const n = new Set(erste).size;
  ok(erste.every((k, i) => i + n > erste.length || new Set(erste.slice(i, i + n)).size === n), 'ein Schild wiederholt sich, bevor alle dran waren');
  ok(a({}, 'cafe', { hinten: true }) === schildReihe(koeln, 'cafe').at(-1), 'die Stadttiefe zählt nicht vom Ende der Reihe her');
  ok(a({}, 'p:live', { film: true }).startsWith('film:') && !a({}, 'p:live').startsWith('film:'), 'am Kino hängen Filmplakate, an der Haltestelle keine');
  ok(schildwahl(places.find(isModellstadt)) === null, `${MODELLSTADT} bekommt fremde Schilder`);
  // ein Ort, der nicht auf der Karte steht (Ladepark, Terminal), bekommt auch eine feste Reihe
  ok(schildReihe({ name: 'Ladepark Prüfstadt' }, 'plakat').join() === schildReihe({ name: 'Ladepark Prüfstadt' }, 'plakat').join(), 'ein Ort ohne Schlüssel hat keine feste Reihe');
  ok(wuerfe === w0, `${wuerfe - w0} Würfe aus Math.random bei der Auswahl`);
}

// --- 4. Zusammensetzen --------------------------------------------------------------------------------------------
const { createCityKit } = await import('../src/world/kit/city.js');
const stadt = createCityKit(W);
// Feld, in dem ein Punkt des Atlas liegt: aus den Aufschriften oder den Grundfeldern
const RECHTECKE = [...feldVon.keys(), ...GRUNDFELDER].map((key) => [key, atlasUV(key)]);
const feldBei = (u, v) => RECHTECKE.find(([, [u0, v0, u1, v1]]) => u > u0 - 1e-5 && u < u1 + 1e-5 && v > v0 - 1e-5 && v < v1 + 1e-5)?.[0] ?? null;
{
  const bausteine = ['adColumn', 'tramStop', 'fan_signHallo', 'shopBakery', 'cinema', 'inn'];
  for (const name of bausteine) {
    let getauscht = 0;
    const g = stadt.kitOf(name).geo(name);
    const it = { g, x: 12, y: 0.15, z: -40, ry: 0.7 };
    const wahl = schildwahl({ name: 'Prüfstadt' });
    const vorher = composeGeo([it]);
    const nachher = composeGeo([{ ...it, schild: (grund, film) => wahl(it, grund, { film }) }]);
    for (const teil of ['matte', 'gloss', 'water', 'light']) {
      const [a, b] = [vorher[teil], nachher[teil]];
      ok(!!a === !!b, `${name}: ${teil} fehlt nach dem Tausch`);
      if (!a) continue;
      ok(String(a.index?.array) === String(b.index?.array), `${name}: ${teil} hat andere Dreiecke`);
      for (const k of Object.keys(a.attributes)) {
        const [p, q] = [a.attributes[k].array, b.attributes[k].array];
        if (teil !== 'gloss' || k !== 'uv') {
          ok(p.length === q.length && p.every((v, i) => v === q[i]), `${name}: ${teil} ${k} hat sich geändert`);
          continue;
        }
        const kino = [...Array(p.length / 2).keys()].some((i) => feldBei(p[i * 2], p[i * 2 + 1]) === 'cinema');
        for (let i = 0; i < p.length; i += 2) {
          const alt = feldBei(p[i], p[i + 1]);
          const soll = GRUNDFELDER.includes(alt) ? wahl(it, alt, { film: kino }) : null;
          if (!soll) {
            ok(p[i] === q[i] && p[i + 1] === q[i + 1], `${name}: eine Ecke außerhalb der Schilder ist verrutscht`);
            continue;
          }
          const [r, s] = [atlasUV(alt), atlasUV(soll)];
          ok(Math.abs(p[i] - r[0] - (q[i] - s[0])) < 1e-5 && Math.abs(p[i + 1] - r[1] - (q[i + 1] - s[1])) < 1e-5, `${name}: ${alt} liegt nicht an derselben Stelle in ${soll}`);
          getauscht++;
        }
      }
    }
    ok(getauscht >= 4, `${name}: kein Schild getauscht`);
  }
}

// --- 5. Orte ------------------------------------------------------------------------------------------------------
{
  // (im Ausland das Blatt der Landessprache, mit denselben Feldern an denselben Stellen: schilder-sprachen.js)
  const istBlatt = (bild) => bild === blatt || !!(bild && [...kern.blaetter.alle].some((b) => b.tex.image === bild));
  // Ecken je Feld in einer Stufe eines Ortsstücks
  const felderIn = (obj) => {
    const n = new Map();
    obj.traverse((m) => {
      const uv = m.geometry?.attributes.uv?.array;
      if (!uv || !istBlatt(m.material?.map?.image)) return;
      for (let i = 0; i < uv.length; i += 2) {
        const k = feldBei(uv[i], uv[i + 1]);
        if (k) n.set(k, (n.get(k) ?? 0) + 1);
      }
    });
    return n;
  };
  const LADENART = new Set(LAEDEN.map((f) => f.an));
  const istLaden = (k) => k.startsWith('laden:') || LADENART.has(k);
  const artVon = (k) => (k.startsWith('laden:') ? eintrag(k).an : k);
  const baue = (key) => {
    // (wie im Spiel: der Startort mit seinem Brunnen)
    const p = places.find((x) => x.key === key);
    const plan = townPlan(stadt, { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(townLen(p.pop), 500), start: true, spotS: 0 });
    return { plan, ort: stadt.buildTown(plan) };
  };
  let schilder = 0;
  for (const key of ['Köln', 'Elend', 'Sylt', 'Saarbrücken', 'New York City', 'Greifswald', MODELLSTADT]) {
    const { ort } = baue(key);
    const alle = new Map();
    ort.traverse((o) => {
      if (!o.isLOD || !o.name.startsWith('Ortsstück')) return;
      const [nah, fern] = [felderIn(o.levels[0].object), felderIn(o.levels[1].object)];
      for (const [k, n] of nah) {
        alle.set(k, (alle.get(k) ?? 0) + n);
        if (istLaden(k)) ok(fern.get(k) === n, `${key}, ${o.name}: ${k} hat nah ${n} Ecken, fern ${fern.get(k) ?? 0}`);
      }
      for (const k of fern.keys()) ok(nah.has(k), `${key}, ${o.name}: ${k} hängt nur in der Fernform`);
    });
    const neu = [...alle.keys()].filter((k) => feldVon.has(k));
    if (key === MODELLSTADT) {
      ok(neu.length === 0 && alle.size > 0, `${MODELLSTADT}: fremde Schilder ${neu}`);
      continue;
    }
    schilder += neu.length;
    ok(neu.length > 0, `${key}: keine Aufschrift aus dem Archiv`);
    // wo es einen Laden der Art gibt, hängt dort das Fundstück
    LAEDEN.forEach((f, i) => {
      if (f.ort === key && [...alle.keys()].some((k) => istLaden(k) && artVon(k) === f.an)) ok(alle.has('laden:' + i), `${key}: „${f.n}“ hängt nicht, obwohl es dort einen Laden (${f.an}) gibt`);
    });
    // die Fans am Ziel (zwei Schilder in der Gruppe)
    const fans = [];
    ort.traverse((o) => {
      if (o.name === 'Fans') fans.push(felderIn(o));
    });
    ok(fans.length === 1 && fans[0].size === 2, `${key}: die Fans am Ziel halten ${fans[0]?.size ?? 0} verschiedene Schilder hoch`);
  }
  ok(schilder > 60, `nur ${schilder} neue Schilder in sechs Orten`);
  // Jeder Fundort stimmt: In diesem Ort gibt es so einen Laden (oder eine Haltestelle für das Plakat), und das Schild
  // hängt vorn an der Straße. (Bis zum 22.12.2026 nannte plan/AUFSCHRIFTEN.md bei 25 Läden einen Ort, in dem sie nie
  // hingen: Berlin hat keinen Kiosk, Köln auch nicht.)
  const fundorte = [...LAEDEN.map((f, i) => [f, 'laden:' + i]), ...PLAKATE.map((f, i) => [f, 'plakat:' + i])].filter(([f]) => f.ort);
  ok(fundorte.length >= 40, `nur ${fundorte.length} Schilder mit Fundort`);
  for (const key of new Set(fundorte.map(([f]) => f.ort))) {
    const p = places.find((x) => x.key === key);
    const g = stadt.buildTown(townPlan(stadt, { kind: 'stadt', place: p.i, s0: 0, s1: townLen(p.pop), spotS: townLen(p.pop) * 0.6 }), { lazy: true });
    while (g.pendingFar > 0) g.step();
    for (const [f, feld] of fundorte) if (f.ort === key) ok(g.schilder.some((x) => x.feld === feld && !x.it.tiefe), `„${f.n}“ soll in ${key} hängen, dort gibt es aber keinen Platz dafür (${f.an ?? 'Plakat'}): andere Ladenart, oder ort weglassen`);
  }
  // die Zuckerwatte-Bude ist kein Café
  const { plan } = baue('Elend');
  const bude = stadt.buildTown({ ...plan, items: [{ name: 'snackBooth', x: 14, y: 0.15, z: -30, ry: -Math.PI / 2 }], goal: null });
  ok([...felderIn(bude).keys()].join() === 'cafe', `an der Zuckerwatte-Bude hängt ${[...felderIn(bude).keys()]}`);
}

// --- 6. Banner an den Brücken -------------------------------------------------------------------------------------
{
  for (const f of BANNER) {
    const c = messleinwand();
    [c.width, c.height] = [1024, 170];
    zeichneBanner(c.getContext('2d'), c.width, c.height, f.t);
    // 1.024 px für 9 m: 45 px Schrift sind 40 cm hoch
    pruefe(c, `Banner „${f.t}“`, [[f.t, 45]], [0, 0, c.width, c.height]);
  }
  const { Scenery } = await import('../src/world/scenery.js');
  const sc = new Scenery(new THREE.Scene());
  const vorher = schriftZahl();
  const bruecken = [sc.makeBridge(), sc.makeBridge()];
  ok(schriftZahl() === vorher + 2 && bruecken[0].userData.banner.material.map !== bruecken[1].userData.banner.material.map, 'zwei Brücken teilen sich ein Tuch');
  const l0 = leinwaende;
  const t0 = new THREE.Texture().id;
  const rnd = mulberry32(5);
  const kamen = new Set();
  for (let i = 0; i < 400; i++) {
    const b = bruecken[i % 2];
    const { banner, tuch } = b.userData;
    const n = tuch.canvas.texte.length;
    sc.labelBridge(b, rnd);
    kamen.add(tuch.canvas.texte.slice(n).map((t) => t.text).join(' '));
    ok(banner.position.x >= -12 && banner.position.x <= 8, `das Banner hängt bei x = ${banner.position.x}`);
  }
  ok(kamen.size === BANNER.length, `${kamen.size} von ${BANNER.length} Sprüchen kamen an die Reihe`);
  // Im Linksverkehr hängt keiner, der eine Straßenseite nennt, alle anderen schon. (30.12.2026: „Keep right, Adam!“ in England)
  const links = new Set();
  sc.linksBei = () => true;
  for (let i = 0; i < 600; i++) {
    const { tuch } = bruecken[i % 2].userData;
    const n = tuch.canvas.texte.length;
    sc.labelBridge(bruecken[i % 2], rnd);
    links.add(tuch.canvas.texte.slice(n).map((t) => t.text).join(' '));
  }
  sc.linksBei = () => false;
  const weg = [...kamen].filter((t) => !links.has(t));
  ok(weg.length === 2 && weg.every((t) => /rechts|linke/i.test(t)) && ![...links].some((t) => /\b(rechts|links|rechte|linke)\b/i.test(t)), `Banner im Linksverkehr: es fehlen „${weg.join('“, „')}“`);
  ok(/scenery\.linksBei = \(s\) => secLinks\(/.test(readFileSync(new URL('../src/world/xxl/world.js', import.meta.url), 'utf8')), 'world.js: Die Szenerie weiß nicht, wo man links fährt');
  ok(leinwaende === l0 && new THREE.Texture().id === t0 + 1 && schriftZahl() === vorher + 2, 'beim Bemalen entstanden neue Leinwände oder Texturen');
}

// --- 7. Fans mit Schild -------------------------------------------------------------------------------------------
{
  const { stelle, flaechenVon } = await import('./lib/figuren.mjs');
  const { tafelLage } = await import('../src/world/kit/leben.js');
  const { FACH, GELENK } = await import('../src/world/kit/figur.js');
  /** Was sieht man von vorn an der Stelle (x, y) zuerst? Die Fläche mit ihrem Ort z oder null. */
  const zuerst = (tris, x, y) => {
    let vorn = null;
    for (const t of tris) {
      const [a, b, c] = t.p;
      const u = (b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x);
      const v = (c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x);
      const w = (a[0] - x) * (b[1] - y) - (a[1] - y) * (b[0] - x);
      if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
      const z = (u * a[2] + v * b[2] + w * c[2]) / (u + v + w);
      if (z > (vorn?.z ?? -Infinity)) vorn = { z, t };
    }
    return vorn;
  };
  let geprueft = 0;
  for (const art of ['fan', 'fan2']) for (let i = 0; i < 24; i++) for (const lod of [0, 1, 2, 3]) {
    const figur = stelle(art, 'schild', { grad: [2, 14, 25][i % 3], seed: i * 7919 + 5, t: i * 0.77 });
    const { w } = figur;
    const wer = `${art} (Wurf ${w.seed}, Form ${lod})`;
    const gross = (q) => q.map((v) => v * w.gross);
    const tris = flaechenVon(figur, lod).map((t) => ({ ...t, p: t.p.map(gross) }));
    const tafel = tafelLage(w);
    const [unten, z] = [tafel.y, tafel.z];
    const brett = [[[-0.43, 0], [0.43, 0], [0.43, 0.54]], [[-0.43, 0], [0.43, 0.54], [-0.43, 0.54]]].map((d) => ({ brett: true, p: d.map(([x, y]) => [x, unten + y, z]) }));
    // Das Gesicht: von den Augen bis zum Mund (die fernen Formen haben keins gemalt, es sitzt an derselben Stelle)
    const maske = flaechenVon(figur, 0).filter((t) => t.fach === FACH.auge || t.fach === FACH.mund).flatMap((t) => t.p.map(gross));
    ok(maske.length > 6, `${wer}: kein Gesicht`);
    const [x0, x1, y0, y1] = [0, 1].flatMap((k) => [Math.min(...maske.map((q) => q[k])), Math.max(...maske.map((q) => q[k]))]);
    let zu = 0;
    for (let a = 0; a <= 8; a++) for (let b = 0; b <= 8; b++) {
      const v = zuerst([...tris, ...brett], x0 + ((x1 - x0) * a) / 8, y0 + ((y1 - y0) * b) / 8);
      if (!v || v.t.brett || v.t.gelenk !== GELENK.kopf) zu++;
    }
    ok(zu <= (lod === 3 ? 2 : 0), `${wer}: vor dem Gesicht steht etwas (${zu} von 81 Stellen)`);
    // (die einfache Form, ab 60 m, hat keine Hände)
    if (lod < 3) for (const [seite, g, sx] of [['linke', GELENK.uaL, 1], ['rechte', GELENK.uaR, -1]]) {
      const hand = tris.filter((t) => t.gelenk === g && (t.fach === FACH.haut || t.fach === FACH.schal)).flatMap((t) => t.p).filter((q) => sx * q[0] > 0.05 && sx * q[0] < 0.42);
      ok(hand.some((q) => q[2] > z + 0.008 && q[1] > unten - 0.03 && q[1] < unten + 0.06) && hand.some((q) => q[1] < unten - 0.008), `${wer}: die ${seite} Hand greift das Schild nicht`);
    }
    geprueft++;
  }
  ok(geprueft === 192, `nur ${geprueft} Fans mit Schild geprüft`);
}

// --- 8. Freie Sicht -----------------------------------------------------------------------------------------------
{
  /** Jedes Dreieck eines Teils: fn(seine drei Ecken als [x, y, z], ihre Nummern) */
  const dreiecke = (geo, fn) => {
    const p = geo.attributes.position;
    for (let i = 0; i < (geo.index ?? p).count; i += 3) {
      const e = [i, i + 1, i + 2].map((k) => (geo.index ? geo.index.getX(k) : k));
      fn(e.map((k) => [p.getX(k), p.getY(k), p.getZ(k)]), e);
    }
  };
  /** Das Vieleck q, abgeschnitten, wo f negativ ist */
  const kappe = (q, f) => q.flatMap((a, i) => {
    const b = q[(i + 1) % q.length];
    const [fa, fb] = [f(a), f(b)];
    const schnitt = fa * fb < 0 ? [a.map((v, k) => v + ((b[k] - v) * fa) / (fa - fb))] : [];
    return fa >= 0 ? [a, ...schnitt] : schnitt;
  });
  const flaeche = (q) => Math.abs(q.reduce((s, [x, y], i) => s + x * q[(i + 1) % q.length][1] - y * q[(i + 1) % q.length][0], 0)) / 2;
  let zahl = 0;
  let balkone = 0;
  const stile = new Set();
  for (const name of stadt.town.list()) {
    for (const fern of [false, true]) {
      const g = stadt.town.geo(name, fern);
      const teile = Object.values(g ?? {}).filter((t) => t?.isBufferGeometry);
      // die Tafeln an der Straßenseite, je Feld im Atlas und Ort an der Front
      const tafeln = new Map();
      if (g?.gloss) {
        const uv = g.gloss.attributes.uv;
        dreiecke(g.gloss, (p, e) => {
          const k = feldBei(uv.getX(e[0]), uv.getY(e[0]));
          if (!k || p.some((q) => Math.abs(q[2] - p[0][2]) > 1e-3)) return;
          // Zwei Tafeln mit demselben Feld (die Plakate am Kino der Großstadt) sind zwei: Beide Dreiecke einer Tafel
          // haben dieselbe Mitte
          const wo = [0, 1].map((a) => Math.round(5 * (Math.min(...p.map((q) => q[a])) + Math.max(...p.map((q) => q[a])))));
          const t = tafeln.get(`${k} ${wo}`) ?? { k, x: [], y: [], z: p[0][2] };
          for (const [x, y] of p) (t.x.push(x), t.y.push(y));
          tafeln.set(`${k} ${wo}`, t);
        });
      }
      for (const { k, x, y, z } of tafeln.values()) {
        zahl++;
        stile.add(name.split('@')[1] ?? '');
        const [x0, x1, y0, y1] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
        let zu = 0;
        for (const t of teile) {
          dreiecke(t, (p) => {
            if (p.every((q) => q[2] < z + 0.01)) return;
            const rest = [(q) => q[2] - z - 0.01, (q) => q[0] - x0, (q) => x1 - q[0], (q) => q[1] - y0, (q) => y1 - q[1]].reduce(kappe, p);
            if (rest.length > 2) zu += flaeche(rest);
          });
        }
        ok(zu < 1e-4, `${name} (${fern ? 'fern' : 'nah'}): Vor dem Schild ${k} steht etwas vom Haus (${Math.round(zu * 1e4)} cm²)`);
      }
      if (fern || tafeln.size) continue;
      // die Streben unter dem Holzbalkon, zu erkennen an ihrer Stirn (12 × 11 cm, haus-bau.js strebe)
      const mitten = new Set();
      for (const t of teile) {
        dreiecke(t, (p) => {
          const [von, bis] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => f(...p.map((q) => q[k]))));
          if (bis[2] - von[2] < 1e-3 && Math.abs(bis[0] - von[0] - 0.12) < 1e-3 && Math.abs(bis[1] - von[1] - 0.11) < 1e-3) mitten.add(Math.round((von[0] + bis[0]) * 50) / 100);
        });
      }
      if (!mitten.size) continue;
      balkone++;
      const reihe = [...mitten].sort((a, b) => a - b);
      const luecke = Math.max(...reihe.slice(1).map((x, i) => x - reihe[i]));
      ok(luecke < 3, `${name}: Unter dem Balkon fehlt eine Strebe, obwohl dort kein Schild hängt (${luecke.toFixed(1)} m Lücke)`);
    }
  }
  ok(zahl > 800 && stile.size > 20, `Freie Sicht: nur ${zahl} Schilder in ${stile.size} Baustilen gemessen`);
  ok(balkone > 20, `Freie Sicht: nur ${balkone} Balkone ohne Laden gemessen`);
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `Schilder der Orte: ${checks} Prüfungen bestanden (${LAEDEN.length} Läden, ${FILME.length} Filme, ${PLAKATE.length} Plakate, ${FANSCHILDER.length} Fan-Schilder, ${BANNER.length} Banner, ${ORTE.length} Orte)`);
process.exit(fails ? 1 : 0);
