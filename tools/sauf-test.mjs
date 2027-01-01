// Prüfstand „SAUF BUS“: Halte- und Parkverbote in Frankreich (#604, src/world/kit/sauf.js), ohne Grafik:
//   node tools/sauf-test.mjs
// Wunsch des Eigentümers, 28.12.2026: „Die Verkehrsschilder mit dem Wort "SAUF" dürfen auch nicht fehlen.“
//   1. Wo: In jedem Ort in Frankreich steht ein Halteverbot mit „SAUF BUS“, ab der Kleinstadt auch ein Parkverbot mit
//      „SAUF RIVERAINS“, sonst nirgends. Wo rechts ein Bus oder eine Bahn hält, steht „SAUF BUS“ davor.
//   2. Frei: Kein Schild steht in einem Auto, Baum, Mast oder auf einer Querstraße, keins verdeckt einen Brunnen oder die Tafel
//      der Ladesäule, und man sieht jedes aus dem Wagen. Niemand geht oder steht im Pfosten.
//   3. Gebaut: Die Schrift ist groß genug und bleibt auf ihrer Tafel, das Schild zeigt zum Wagen, und mit dem Ort ist alles
//      wieder frei. Der Zufall des Spiels bleibt, wie er war.
import { messleinwand, schriftpruefer } from './lib/messleinwand.mjs';
import { mulberry32 } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 40) console.error('FEHLER: ' + text);
  }
};
globalThis.document = { createElement: () => messleinwand() };
let gezogen = 0;
const saat = mulberry32(2812);
Math.random = () => (gezogen++, saat());

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET, aabb, segHitsBox, sightBlockers, steleBlockers } = await import('../src/world/kit/layout.js');
const { SAUF, saufHoehe, saufRaten, saufStellen } = await import('../src/world/kit/sauf.js');
const { lebenPlanen } = await import('../src/world/kit/stadtleben.js');
const { places, townLen, spotIn } = await import('../src/map/graph.js');
const { postAt } = await import('../src/map/parks.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { sectionSigns } = await import('../src/world/xxl/signplan.js');
const { amStueck } = await import('../src/util.js');

const stadt = createCityKit(W);
const abschnitt = (p, start) => {
  const len = townLen(p.pop);
  const spot = spotIn(len);
  // (der Startort wie in game/trip.js: Der Wagen steht 300 m hinter dem Ortsanfang)
  return start ? { kind: 'stadt', place: p.i, node: p.node, s0: -300, s1: Math.max(len, 500) - 300, spotS: 0, start: true, frame: 7 }
    : { kind: 'stadt', place: p.i, node: p.node, s0: 5000, s1: 5000 + len, spotS: 5000 + spot, postAt: postAt(p.i, len, spot), frame: 7 };
};

/** Wie hoch die Krone eines Baums beginnt (m), gemessen an seiner Form ab 1 m um den Stamm und über dem Beet; anderes: 99. */
const kronen = new Map();
function krone(name) {
  if (stadt.info(name).kind !== 'tree') return 99;
  if (!kronen.has(name)) {
    let y = 99;
    const g = stadt.kitOf(name).geo(name);
    for (const k of ['fixed', 'tint']) {
      const p = g[k]?.attributes.position;
      for (let i = 0; i < (p?.count ?? 0); i++) if (p.getY(i) > 0.5 && Math.hypot(p.getX(i), p.getZ(i)) > 1) y = Math.min(y, p.getY(i));
    }
    kronen.set(name, y + STREET.top);
  }
  return kronen.get(name);
}

// --- 1. und 2. Wo sie stehen --------------------------------------------------------------------------------------------
const FR = places.filter((p) => p.cc === 'FR');
ok(FR.length > 10, `nur ${FR.length} Orte in Frankreich`);
let schilder = 0;
let vorHalt = 0;
let gegen = 0;
for (const p of FR) {
  for (const start of [false, true]) {
    for (const zeit of ['', 'winter']) {
      const sec = abschnitt(p, start);
      const plan = townPlan(stadt, sec, zeit);
      if (zeit && !plan.markt) continue;
      const wo = `${p.name}${start ? ' (Startort)' : ''}${zeit ? ' (Weihnachtsmarkt)' : ''}`;
      const L = plan.sauf ?? [];
      schilder += L.length;
      ok(L.some((q) => q.art === 'bus'), `${wo}: kein „SAUF BUS“`);
      ok(plan.len < 400 || L.some((q) => q.art === 'riverains'), `${wo}: kein „SAUF RIVERAINS“`);
      // (gesucht in Raten: In Nîmes rechnete die Suche 15 ms am Stück, Code-Audit 11, R84-A189)
      let teile = 1;
      for (const gen = saufRaten(plan, stadt.info); !gen.next().done;) teile++;
      ok(plan.len < 400 || teile >= plan.len / 64, `${wo}: Die Suche nach den Plätzen gibt auf ${Math.round(plan.len)} m nur ${teile - 1}-mal ab`);
      const halte = plan.items.filter((it) => /^(bus|cityBus|tram)Stop$/.test(it.name) && it.x > STREET.curbR).map((it) => -it.z);
      if (halte.length) {
        vorHalt++;
        // Beide großen Wartehäuschen sind gleich breit. Nur die Tafel unter dem H unterscheidet sie.
        if (plan.items.some((it) => it.name === 'tramStop' && it.x > STREET.curbR)) {
          const items = plan.items.map((it) => it.name === 'tramStop' ? { ...it, name: 'cityBusStop' } : it);
          const bus = saufStellen({ ...plan, items }, stadt.info);
          ok(JSON.stringify(bus) === JSON.stringify(saufStellen(plan, stadt.info)), `${wo}: andere Schildplätze vor dem gleichen Häuschen ohne Tramzeichen`);
        }
        ok(L.some((q) => q.art === 'bus' && halte.some((h) => h - q.u >= SAUF.halt[0] && h - q.u <= SAUF.halt[1])), `${wo}: „SAUF BUS“ steht nicht vor der Haltestelle (${halte.map(Math.round)})`);
      }
      const { leute } = amStueck(lebenPlanen(plan, stadt.info, { uhr: 840, platz: L.map((q) => [q.x - 0.3, q.x + 0.3, q.z - 0.3, q.z + 0.3]) }));
      const masten = sectionSigns(null, [], sec, []).filter((e) => e.side === 1).map((e) => e.s - sec.s0);
      for (const q of L) {
        const was = `${wo}: „${SAUF.zeilen[q.art].join(' ')}“ bei u ${q.u}`;
        ok(q.x - SAUF.d / 2 > STREET.curbR + 0.2 && q.x + SAUF.d / 2 < STREET.curbR + STREET.strip, `${was} ragt über die Fahrbahn oder den Gehweg`);
        ok(q.u > 20 && q.u < plan.len - 20, `${was} steht am Rand des Orts`);
        // (unter einer Krone darf es stehen, wenn sie höher hängt: krone unten)
        for (const n of plan.items) if (n.fp.h > 0.3 && !n.external) {
          const b = aabb(stadt.info(n.name).kind === 'tree' && krone(n.name) < saufHoehe(q.art) + 0.05 ? n.fp : (n.fp.thin ?? n.fp));
          if (b[0] < q.x + 0.55 && b[1] > q.x - 0.55 && b[2] < q.z + 0.8 && b[3] > q.z - 0.8) ok(false, `${was} steht in ${n.name}`);
        }
        ok(plan.items.some((it) => ['village', 'shop', 'town', 'city', 'region'].includes(stadt.info(it.name).kind) && it.x > STREET.curbR && !it.tiefe && -aabb(it.fp)[3] < q.u - 1.5 && -aabb(it.fp)[2] > q.u + 1.5), `${was} steht vor keinem Haus, vielleicht auf einer Querstraße`);
        ok(!plan.squares.some((s) => (s.side > 0 || s.kind === 'island') && q.u > s.u0 - 10 && q.u < s.u1 + 10), `${was} steht am Brunnenplatz`);
        ok(masten.every((u) => Math.abs(u - q.u) > 8), `${was} steht ${Math.min(...masten.map((u) => Math.abs(u - q.u))).toFixed(1)} m neben einer Tafel, einem Blitzer oder der Stele`);
        ok(L.every((o) => o === q || Math.abs(o.u - q.u) >= SAUF.reihe), `${was}: das nächste steht gleich daneben`);
        // was es selbst verdeckt
        const ding = { items: [{ name: 'busStop', fp: { cx: q.x, cz: q.z, hw: SAUF.d / 2, hd: 0.1, ang: 0, h: saufHoehe(q.art) } }] };
        ok(!plan.fountains.some((f) => sightBlockers(ding, f).length), `${was} verdeckt einen Brunnen`);
        ok(!plan.charge?.stele || !steleBlockers(ding, plan.charge.stele, stadt.info).length, `${was} verdeckt die Tafel der Ladesäule`);
        // aus dem Wagen: von 9, 14, 20 oder 28 m davor ist es frei zu sehen, von mindestens zwei Stellen
        const hoch = plan.items.filter((n) => n.fp.h > 0.5 && n.fp.cx > STREET.curbR).map((n) => (krone(n.name) < 2.6 ? n.fp : (n.fp.thin ?? n.fp)));
        const frei = [9, 14, 20, 28].filter((d) => !hoch.some((f) => segHitsBox(STREET.eye, -(q.u - d), q.x, q.z, f, 0.1)));
        ok(frei.length >= 2, `${was} ist aus dem Wagen nur von ${frei.length} der vier Stellen davor zu sehen`);
        for (const w of leute) {
          if (!w.bahn) ok(Math.hypot(w.x - q.x, w.u - q.u) > 0.5, `${was}: ${w.art} (${w.tut}) steht im Pfosten`);
          else for (let i = 0; i < w.bahn.n; i++) if (Math.hypot(w.bahn.P[i * 2] - q.x, w.bahn.P[i * 2 + 1] - q.u) < 0.4) { ok(false, `${was}: ${w.art} geht durch den Pfosten`); break; }
        }
      }
      ok(JSON.stringify(saufStellen(plan, stadt.info, [])) === JSON.stringify(saufStellen(plan, stadt.info, [])), `${wo}: beim zweiten Mal stehen sie woanders`);
      // Gegenprobe: Ein Auto auf dem Platz des ersten Schilds, und es steht woanders
      const [q] = L;
      if (q) {
        const auto = { name: 'carCompact', x: q.x, y: STREET.top, z: q.z, ry: 0, fp: { cx: q.x, cz: q.z, hw: 0.9, hd: 2.1, ang: 0, h: 1.6 } };
        const neu = saufStellen({ ...plan, items: [...plan.items, auto] }, stadt.info, []);
        if (neu.every((o) => Math.abs(o.u - q.u) > 2.5)) gegen++;
        else ok(false, `${wo}: Gegenprobe, das Schild bei u ${q.u} bleibt im Auto stehen`);
      }
    }
  }
}
ok(gegen > 20, `nur ${gegen} Gegenproben`);
ok(vorHalt > 6, `nur ${vorHalt} Orte mit Haltestelle`);
// Belgien schreibt „excepté“ (police.be, „Excepté circulation locale“), für Luxemburg fehlt ein Beleg: Dort und überall sonst
// steht keins
for (const name of ['Luxemburg', 'Brüssel', 'Saarbrücken', 'Barcelona', 'Fulda']) {
  const p = places.find((q) => q.name === name);
  ok(p && !townPlan(stadt, abschnitt(p)).sauf, `${name}: dort steht ein „SAUF“-Schild`);
}

// --- 3. Gebaut ------------------------------------------------------------------------------------------------------------
{
  const p = FR.find((q) => q.name === 'Straßburg');
  const plan = townPlan(stadt, abschnitt(p));
  const bau = (mit) => {
    const vor = gezogen;
    const root = stadt.buildTown(mit ? plan : { ...plan, sauf: undefined });
    return [root, gezogen - vor];
  };
  stadt.release(bau(false)[0]); // (die Bausteine des Orts entstehen beim ersten Mal)
  const [ohne, wurf0] = bau(false);
  stadt.release(ohne);
  const [root, wurf1] = bau(true);
  ok(wurf0 === wurf1, `Mit den Schildern zieht der Ort ${wurf1} statt ${wurf0} Zahlen aus der Zufallsfolge des Spiels`);
  const bild = root.sauf?.children.find((o) => o.material?.map?.image?.texte);
  ok(bild, 'Die Schilder sind nicht gebaut');
  if (bild) {
    const { image } = bild.material.map;
    ok(!image.fehler.length, 'ungültige Zahlen beim Zeichnen');
    const pruefe = schriftpruefer(ok);
    const H = image.width / 2;
    const oben = H + 4;
    pruefe(image, 'SAUF BUS', [['SAUF BUS', 40]], [8, oben + 8, H - 8, oben + SAUF.tafel.bus * H - 8]);
    pruefe(image, 'SAUF RIVERAINS', [['SAUF', 40], ['RIVERAINS', 32]], [H + 8, oben + 8, 2 * H - 8, oben + SAUF.tafel.riverains * H - 8]);
    const pos = bild.geometry.attributes.position;
    const N = bild.geometry.attributes.normal;
    const I = bild.geometry.index;
    let hinten = 0;
    for (let i = 0; i < I.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => I.getX(i + k));
      const kreuz = (pos.getX(b) - pos.getX(a)) * (pos.getY(c) - pos.getY(a)) - (pos.getY(b) - pos.getY(a)) * (pos.getX(c) - pos.getX(a));
      if (kreuz <= 0 || N.getZ(a) !== 1) hinten++;
    }
    ok(hinten === 0, `${hinten} Dreiecke der Bildseite zeigen vom Wagen weg`);
    for (const q of plan.sauf) {
      let [y0, y1] = [Infinity, -Infinity];
      for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getZ(i) - q.z) < 0.1) [y0, y1] = [Math.min(y0, pos.getY(i)), Math.max(y1, pos.getY(i))];
      ok(Math.abs(y0 - STREET.top - SAUF.y) < 0.01 && Math.abs(y1 - saufHoehe(q.art)) < 0.01, `„${q.art}“ hängt von ${y0.toFixed(2)} bis ${y1.toFixed(2)} m`);
    }
    // Aus dem Wagen verdeckt der Innenspiegel, was höher als das Auge hängt: Die Tafel bleibt darunter
    ok(STREET.top + SAUF.y + SAUF.tafel.bus / 2 < STREET.eyeY + 0.05, 'Die Tafel hängt hinter dem Innenspiegel');
    let frei = 0;
    bild.geometry.addEventListener('dispose', () => frei++);
    bild.material.map.addEventListener('dispose', () => frei++);
    stadt.release(root);
    ok(frei === 2, 'Mit dem Ort werden Geometrie und Bild der Schilder nicht frei');
  }
}

console.log(`${schilder} Schilder in ${FR.length} Orten (Durchfahrt, Start und Weihnachtsmarkt), ${vorHalt} mit Haltestelle, ${gegen} Gegenproben`);
console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen` : `Alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
