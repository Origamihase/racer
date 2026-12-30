// Das Andenken steht erst im tatsächlich angefahrenen Ort. Der passende Satz ist an das gebaute Stück gebunden.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';
import { ANDENKEN, andenkenAm } from '../src/data-andenken.js';
import { ANDENKEN_WECHSEL } from '../src/data-andenken-wechsel.js';

installDom();
const THREE = await import('three');
const { Towns, townPlan } = await import('../src/world/xxl/towns.js');
const { anfahrt, vorbeifahren } = await import('./lib/ortsbesuch.mjs');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { StreamPart } = await import('../src/game/parts/stream.js');
const { STREET, aabb } = await import('../src/world/kit/layout.js');
const { places } = await import('../src/map/graph.js');
const { linksIn } = await import('../src/map/linksverkehr.js');

const stadt = new Towns(new THREE.Group());
const K = stadt.kit;
// Große Städte haben zwei Stücke, die sich von Stream zu Stream abwechseln: [Ort, Stück, Nummer des Streams]
const alle = [ANDENKEN, ANDENKEN_WECHSEL].flatMap((liste, nr) => Object.entries(liste).map(([ort, stueck]) => [ort, stueck, nr]));
const namen = new Set(alle.map(([, a]) => a.name));
// jeder Ort hat seine eigenen Stücke, und es werden nicht weniger
assert.equal(namen.size, alle.length);
assert(Object.keys(ANDENKEN).length >= 53 && Object.keys(ANDENKEN_WECHSEL).length >= 26);
for (const [ort, zweites] of Object.entries(ANDENKEN_WECHSEL)) {
  assert(ANDENKEN[ort], ort + ' hat ein zweites Stück, aber kein erstes');
  assert.deepEqual([undefined, 0, 1, 2, 3].map((nr) => andenkenAm(ort, nr)), [ANDENKEN[ort], ANDENKEN[ort], zweites, ANDENKEN[ort], zweites], ort + ' wechselt nicht');
}
assert.equal(andenkenAm('Gifhorn', 1), ANDENKEN.Gifhorn, 'ohne zweites Stück bleibt das erste');
assert.equal(andenkenAm('Entenhausen', 1), undefined);
// Der Weg der Nummer: Spielstand (abgerechnete Streams), Spiel, Orte der Welt. Sie muss vor dem Bau der Orte stehen.
const quelle = (datei) => readFileSync(new URL('../src/' + datei, import.meta.url), 'utf8');
assert(quelle('game/game.js').includes('this.streamNr = save.stats?.runs || 0;'), 'Das Spiel zählt die Streams nicht mit');
const fahrt = quelle('main/fahrt.js').split('export function xxlStart')[1];
const nummer = fahrt.indexOf('xxl.towns.streamNr = title ? 0 : game.streamNr;');
assert(nummer > 0 && nummer < fahrt.indexOf('xxl.reset('), 'Die Orte kennen den Stream erst nach ihrem Bau');
const funde = (ort) => ort.plan.items.filter((i) => namen.has(i.name));
const fehler = [];
// Beim Bauen in Teilen: „node tools/andenken-test.mjs 2/4“ nimmt jeden vierten Ort. Ohne Angabe kommen alle dran.
const [teil, von] = (process.argv[2] ?? '1/1').split('/').map(Number);
assert(teil >= 1 && teil <= von);
const orte = alle.filter((_, i) => i % von === teil - 1);
// Vorbeifahren, Rückfahrt und zweiter Besuch hängen nicht am Ort: Den ganzen Ablauf fährt nur jeder achte (alle dauerten 200 s, #536).
const ganz = new Set(orte.filter(([ort], i) => i % 8 === 0 || ['Berlin', 'Graz', 'Gifhorn', 'Augsburg'].includes(ort)).map(([, a]) => a.name));
for (const [ort, { name, satz }, nr] of orte) {
  for (const monat of [7, 12]) {
    const ms = +new Date(2026, monat - 1, monat === 7 ? 13 : 20, 12);
    stelleTag(ms);
    stadt.reset();
    stadt.marktzeit = marktzeit(ms);
    stadt.streamNr = nr;
    try {
      if (ganz.has(name)) vorbeifahren(stadt, ort, 1000);
      const an = anfahrt(stadt, ort, 4000);
      const { sec, plan } = an;
      const [it] = funde(an);
      assert.equal(it?.name, name, 'erste Anfahrt');
      assert.equal(funde(an).length, 1);
      const alt = townPlan(K, sec, stadt.marktzeit);
      assert.deepEqual(plan.markt, alt.markt, 'Einkauf und Parkbucht');
      if (name !== 'benchSofa') {
        const [links, rechts, hinten, vorn] = aabb(it.fp);
        assert(links >= STREET.curbR && rechts < STREET.curbR + 2.45 && vorn - hinten < 2.4, 'Abstand zum Bordstein');
        assert(-it.z < plan.fountains[0].u - 8 && -it.z > plan.fountains[0].u - 15, 'in Fahrtrichtung vor dem Brunnen');
        for (const j of plan.items) {
          if (j === it || j.fp.h < 0.15) continue;
          const [l, r, h, v] = aabb(j.fp);
          assert(l >= rechts || r <= links || h >= vorn || v <= hinten, 'stößt an ' + j.name);
          // In Wacken standen die drei Poller des Platzes 11 cm vor dem Rasenmäher (gefunden auf dem Bild am 29.12.2026)
          if (j.name === 'bollards3') assert(Math.max(h - vorn, hinten - v) > 3, 'Poller verstellen den Blick: ' + [h - vorn, hinten - v]);
        }
        for (const fern of [false, true]) {
          const geo = K.street.geo(name, fern);
          const box = new THREE.Box3();
          for (const g of Object.values(geo)) if (g?.isBufferGeometry) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position));
          assert(Math.abs(box.min.y) < 0.001 && box.max.y >= 0.9 && box.max.y <= it.fp.h + 0.001, 'Höhe ' + [box.min.y, box.max.y, it.fp.h]);
          assert(box.min.x >= -it.fp.hw - 0.001 && box.max.x <= it.fp.hw + 0.001 && box.min.z >= -it.fp.hd - 0.001 &&
            box.max.z <= it.fp.hd + 0.001, 'Grundfläche ' + [box.min.x, box.max.x, box.min.z, box.max.z]);
        }
      }
      const chat = [];
      const tr = { section: sec };
      let aktuell;
      const g = { streamNr: nr, world: { trip: () => tr, town: () => aktuell }, ortUsed: new Set(), chat: (text, wer) => chat.push({ text, wer }) };
      const bei = (meter) => {
        tr.s = sec.spotS - meter;
        StreamPart.prototype.andenkenChat.call(g);
      };
      bei(35);
      aktuell = { plan: alt };
      bei(35);
      aktuell = an;
      bei(90);
      bei(-50);
      assert.equal(chat.length, 0, 'ohne Andenken oder außer Sicht');
      for (const d of [38, 35, 10, 0, -50, 25]) bei(d);
      assert.equal(chat.length, 1, 'ein Satz bei Anfahrt, Stehen und Zurücksetzen');
      assert.equal(chat[0].text, satz);
      assert(chat[0].wer);
      if (!ganz.has(name)) continue;
      stadt.begin();
      stadt.sweep();
      assert.equal(funde(anfahrt(stadt, ort, 4000))[0]?.name, name, 'Rückfahrt nach Neuaufbau');
      assert.equal(funde(anfahrt(stadt, ort, 8000)).length, 0, 'zweiter Besuch');
    } catch (e) {
      fehler.push(ort + ' ' + name + ' ' + monat + ' ' + e.message.slice(0, 170) + ' ' + e.stack.match(/andenken-test.mjs:\d+/)?.[0]);
    }
  }
}
// Feiner Bau (29.12.2026): Nah darf ein Stück reich an Formen sein, von weitem bleibt es leicht. Und jede Ecke hat gültige Werte:
// Eine einzige kaputte Normale (Wurzel aus einer negativen Zahl am Tuch von Clausthal) malte 326 schwarze Bildpunkte.
for (const name of namen) for (const fern of [false, true]) {
  const geo = K.street.geo(name, fern);
  const grenze = fern ? 2000 : 7000;
  if (geo.info.tris > grenze) fehler.push(name + (fern ? ' von weitem' : ' aus der Nähe') + ' zu aufwendig: ' + geo.info.tris);
  for (const g of Object.values(geo)) {
    if (!g?.isBufferGeometry) continue;
    for (const art of ['position', 'normal']) {
      const a = g.attributes[art]?.array;
      if (a && !a.every(Number.isFinite)) fehler.push(name + ' ' + art + ' kaputt (fern=' + fern + ')');
    }
  }
}
// Jede aufgemalte Zahl sagt, was sie zählt. Am Preis der Fischbrötchen in Innsbruck stand nur „18“, auf der Waage in Saarbrücken nur
// „1060“ (Hinweis des Eigentümers, 29.12.2026: „Hier fehlt das Eurozeichen“). Wer eine Zahl ohne Einheit malt, sagt hier, warum.
const OHNE_EINHEIT = {
  bandeins: 'Nummer des Bandes', linie380: 'Nummer der Linie', filmfehler: 'Nummer der Klappe', handypokale: 'erster Platz',
  frischemuenzen: 'Jahr', bobhalt: 'Startnummer', royalmuetze: 'Spielkarte',
};
const VON_HAND = { fischjuwelen: '€', skatekasse: 'Fr.', zweikilotuete: 'g und kg' };
const kit = new URL('../src/world/kit/', import.meta.url);
let zahlen = 0;
// Im Linksverkehr zeichnet das Spiel die Welt gespiegelt. Gemalte Zeichen stehen dort nur richtig herum, wenn das Stück sie
// seitenverkehrt malt (in Liverpool standen die Fragezeichen auf dem Zettel verkehrt herum, #536)
const links = new Set(alle.filter(([ort]) => linksIn(places.find((p) => p.name === ort)?.cc)).map(([, a]) => a.name));
assert(links.size >= 8, 'Stücke in Orten mit Linksverkehr: ' + links.size);
let verkehrt = 0;
for (const datei of readdirSync(kit).filter((d) => d.startsWith('ortsstuecke'))) {
  for (const stueck of readFileSync(new URL(datei, kit), 'utf8').split(/^(?=(?:export )?function )/m)) {
    const name = stueck.match(/^(?:export )?function (\w+)/)?.[1];
    const texte = [...stueck.matchAll(/(?:pinselzahl|ziffern)\(\w+, '([^']+)'/g)].map((m) => m[1]);
    for (const [ruf] of links.has(name) ? stueck.matchAll(/(?:pinselzahl|ziffern)\(.*\);/g) : []) {
      verkehrt++;
      if (!ruf.endsWith(', true);')) fehler.push(name + ': Zeichen im Linksverkehr spiegelverkehrt: ' + ruf);
    }
    if (!texte.some((t) => /\d/.test(t))) continue;
    zahlen++;
    if (!texte.some((t) => /[€$:%]|zł|ct|[kc]m| s$|^[gs]$/.test(t)) && !OHNE_EINHEIT[name] && !VON_HAND[name]) fehler.push(name + ': Zahl ohne Einheit: ' + texte.join(' '));
  }
}
assert(zahlen >= 12, 'Zahlen an den Stücken: ' + zahlen);
assert(verkehrt >= 1, 'keine Zeichen im Linksverkehr geprüft');
// Braunschweig: Die Leiter steht auf dem Pflaster und lehnt an der gelben Wand (sie schwebte 2,4 cm über dem Boden und ragte
// oben darüber hinaus, gefunden von Codex am 29.12.2026)
for (const fern of [false, true]) {
  let [fuss, spitze] = [9, 0];
  const holme = [9, 9];
  for (const g of Object.values(K.street.geo('schiefefenster', fern))) {
    const p = g?.isBufferGeometry && g.attributes.position;
    for (let i = 0; i < (p ? p.count : 0); i++) {
      if (p.getX(i) > 0.2 && p.getZ(i) > 0.3) fuss = Math.min(fuss, p.getY(i));
      // oberes Ende: Je Holm muss Holz bis in die Wand reichen, die Wand selbst hat dort keine Ecken
      const [x, y] = [p.getX(i), p.getY(i)];
      if (y > 1.3 && y < 1.39 && x > 0.1 && x < 0.6 && Math.abs(x - 0.35) > 0.05) holme[x < 0.35 ? 0 : 1] = Math.min(holme[x < 0.35 ? 0 : 1], p.getZ(i));
      if (p.getX(i) > 0.1) spitze = Math.max(spitze, p.getY(i));
    }
  }
  if (fuss > 0.005 || spitze > 1.45 || Math.max(...holme) > -0.05) fehler.push('Leiter in Braunschweig ' + [fern, fuss, spitze, holme]);
}
stadt.reset();
stelleTag(null);
assert.deepEqual(fehler, []);
console.log('✓', orte.length, 'Stücke im Sommer und Advent, erste Anfahrt, Parkbucht, Grundfläche und Chat, davon', ganz.size, 'mit Vorbeifahrt, Rückfahrt und zweitem Besuch');
