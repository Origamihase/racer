// Prüft den Lageplan der SkylineTV-LIVE-Stadt (src/world/kit/modellstadt.js, modellstadt-plan.js), Adams erträumte
// Modellbahnstadt aus dem Hamburg-Stream vom 29.03.2018: ein zusätzlicher Ort, der keinen anderen ersetzt oder verändert,
// mit ganz vielen Brunnen, Papphaufen und Straßen nach Zuschauern, im Navi wie in der Welt. Seit dem 22.12.2026 dazu die
// Hochbahn, die Szenen aus dem Wissensarchiv und der große Mini Adam: Alle haben ihren Platz, nichts steht ineinander, und
// kein anderer Ort bekommt etwas davon ab. Gebaute Stücke, Zug und Schrift prüft modellbahn-test.mjs, den Chat
// modellstadtchat-test.mjs. node tools/modellstadt-test.mjs
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const G = await import('../src/map/graph.js');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const L = await import('../src/world/kit/layout.js');
const BP = await import('../src/world/kit/brunnenpass.js');
const M = await import('../src/world/kit/modellstadt.js');
const { MODELLSTADT, profileOf } = await import('../src/world/kit/ortsprofil.js');
const MP = await import('../src/world/kit/modellstadt-plan.js');
const { NAMEN } = await import('../src/world/kit/modellstadt-schrift.js');
const { STAMM } = await import('../src/data.js');
const { DISCORD_ANTWORTEN, DISCORD_HERZEN } = await import('../src/data-discord.js');
const { DiscordFans } = await import('../src/game/discordfans.js');
const { folgeTexte } = await import('../src/game/brunnentexte.js');
const { applyZustand } = await import('../src/world/kit/brunnen-zustand.js');
const { wertungFor } = await import('../src/game/wertung.js');
const { MEME_CHAT } = await import('../src/data-memes.js');
const { EXTRA_VARIANTS } = await import('../src/world/kit/nebenbrunnen.js');
const { flaechen, blick } = await import('./lib/ebenen.mjs');
const { stelleFest } = await import('./lib/festkleider.mjs');

let fails = 0;
const ok = (c, msg) => {
  if (!c) {
    fails++;
    console.log('FEHLER: ' + msg);
  }
};

// --- Karte: der letzte Ort, an der Anschlussstelle Hamburg-Veddel hinter Hamburg ------------------------------------
const p = G.places.find((q) => q.key === MODELLSTADT);
ok(p && p.i === G.places.length - 1, 'die SkylineTV-LIVE-Stadt ist nicht der letzte Ort der Karte (alle anderen behalten ihre Nummer)');
if (!p) process.exit(1);
const nd = G.nodes[p.node];
ok(nd.id === 'AS Hamburg-Veddel', `hängt an ${nd.id} statt an der Anschlussstelle Hamburg-Veddel`);
// wer dort ohne Ziel abfährt, fährt wie bisher nach Hamburg (trip.js: der erste Ort des Knotens)
ok(G.places[nd.places[0].place].key === 'Hamburg' && p.zubKm > nd.places[0].zubKm, 'Hamburg ist nicht mehr der erste Ort an der Ausfahrt Hamburg-Veddel');
ok(p.cc === 'DE' && L.sizeOf(p.pop) === 'gross' && G.townLen(p.pop) === 1200, 'keine Großstadt mit 1,2 km Ortsdurchfahrt');
// das Navi findet den Weg von überall dorthin, von wo es auch nach Hamburg findet
const erreichbar = (i) => G.routeTo(i).cost.reduce((a, c) => a + (Number.isFinite(c) ? 1 : 0), 0);
const hh = G.places.find((q) => q.key === 'Hamburg');
ok(erreichbar(p.i) > 0 && erreichbar(p.i) === erreichbar(hh.i), 'im Navi nicht von überall erreichbar');

// --- Brunnenpass: eigener Hauptbrunnen ohne Figur, kein anderer Ort hat dasselbe Paar ---------------------------------
const pass = BP.passOf(p);
ok(pass && pass.kind === 'fountainBowls' && pass.fig === null && pass.extra === 'mikrofon' && pass.name === 'Mikrofonbrunnen' && !pass.real, 'der Mikrofonbrunnen der Modellstadt fehlt');
ok(pass.zier.includes('laternen') && pass.zier.includes('poller') && !pass.zier.includes('trinkwasser'), 'die Schilder und Laternen passen nicht zum Entwurf');
const texte = folgeTexte(p);
ok(!texte.echt && texte.omi.some((x) => x.includes('Mikrofon')) && texte.omi.some((x) => x.includes('Sechs Bögen')) &&
  texte.blick.some((x) => x.includes('Stativ')), 'OMI und Chat beschreiben den Mikrofonbrunnen nicht');
ok(!/Kein Trinkwasser|Wasserfäden|Schale zu Schale/i.test([...texte.omi, ...texte.chat, ...texte.mega].join(' ')), 'Sprüche vom alten Schalenbrunnen');
const wert = wertungFor(p, { R: () => 0.9 });
ok(wert.strahlen === 12 && wert.spritz > 0, 'die Wertung muss sechs Bögen und sechs Speier zählen');
for (const zustand of ['aus', 'gefroren']) {
  const w = wertungFor(p, { zustand, R: () => 0.9 });
  ok(w.strahlen === 0 && w.spritz === 0, `der Mikrofonbrunnen spritzt im Zustand ${zustand}`);
}
const same = [...BP.allPasses()].filter(([k, q]) => k !== p.key && q.kind === pass.kind && q.fig === pass.fig && q.stone === pass.stone);
ok(same.length === 0, `derselbe Brunnen wie ${same.map(([k]) => k).join(', ')}`);
ok(L.goalName(p) === `${L.fountainName(p)}, SkylineTV-LIVE-Stadt`, `Navi-Ziel „${L.goalName(p)}“`);
ok(profileOf(p).own, 'kein eigener Steckbrief');

// --- Der Plan: ganz viele Brunnen, Papphaufen, Straßen nach Zuschauern, die entführte Figur ---------------------------
const city = createCityKit(W);
// Bei ausgeschalteter Pumpe bleiben nur die waagrechten Wasserflächen der drei Becken.
const mikrofon = city.fountains.forPlace(pass, p.key, 0);
applyZustand(mikrofon, 'aus', city.fountains.core, 6);
const wasser = mikrofon.children.find((m) => m.material === city.fountains.core.water);
const hoehen = new Set();
if (wasser) {
  const pos = wasser.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) hoehen.add(pos.getY(i));
}
ok(hoehen.size === 3, 'bei ausgeschalteter Pumpe fehlt ein Becken oder die Überläufe laufen weiter');
// Aus Augenhöhe schaut man von unten auf den Kopf des Mikrofons. Er hatte keine Unterseite: Aus der Zielkamera sah man
// neben dem Schaft durch ihn hindurch die Häuser dahinter (Code-Audit 11, R59-O9). Rundum aus zwei Abständen, nah und
// fern: im Blick nach oben keine offene Rückseite, am ganzen Brunnen keine zwei Flächen in derselben Ebene.
for (const fern of [false, true]) {
  const { fixed, gloss, light } = city.fountains.geo('Ort:' + p.key, fern);
  const alle = flaechen({ fixed, gloss, light });
  let [hohl, flimmert] = [0, 0];
  for (let i = 0; i < 12; i++) {
    const a = 0.043 + (i / 12) * Math.PI * 2;
    for (const [r, h] of [[4.6, 1.13], [6.7, 1.82]]) {
      const auge = [Math.sin(a) * r + 0.011, h, Math.cos(a) * r + 0.017];
      hohl = Math.max(hohl, blick(alle, auge, [0.003, 3.3, 0.007], 40, 200).hohl);
      flimmert = Math.max(flimmert, blick(alle, auge, [0.003, 1.9, 0.007], r < 5 ? 62 : 44, 240).flimmert);
    }
  }
  const form = fern ? 'Fernform' : 'Nahform';
  if (process.env.ZEIGE) console.log(`Mikrofonbrunnen (${form}): ${Math.round(hohl)} offen, ${Math.round(flimmert)} flimmern`);
  ok(hohl <= 300, `Mikrofonbrunnen (${form}): Von unten sieht man durch ${Math.round(hohl)} Bildpunkte hindurch`);
  ok(flimmert <= 80, `Mikrofonbrunnen (${form}): ${Math.round(flimmert)} Bildpunkte flimmern (zwei Flächen in derselben Ebene)`);
}
city.release(mikrofon);
const place = { key: p.key, name: p.name, lat: p.lat, lon: p.lon, cc: p.cc, n: p.n, pop: p.pop };
for (const seed of [undefined, 3, 11]) {
  const plan = city.planTown(place, { len: 1200, goal: 720, mainKind: L.goalKind(place), ...(seed === undefined ? {} : { seed }) });
  const where = `Plan${seed === undefined ? '' : ' (Keim ' + seed + ')'}`;
  const extra = plan.fountains.filter((f) => !f.goal);
  ok(extra.length >= 40, `${where}: nur ${extra.length} Brunnen neben dem Hauptbrunnen`);
  // jeder Platz ein anderer Brunnen (Art bzw. Spielart der Nebenbrunnen)
  const defs = plan.items.filter((it) => it.fountain !== undefined).map((it) => it.name);
  ok(new Set(defs).size === defs.length, `${where}: zwei Plätze mit demselben Brunnen`);
  ok(extra.every((f) => !f.special), `${where}: Ursprung oder Endgegner in der Modellstadt`);
  // auf jedem Brunnenplatz ein Papphaufen, und weitere am Gehweg
  const piles = plan.items.filter((it) => it.name === 'papphaufen');
  const onSquare = (it) => plan.squares.some((q) => q.kind === 'extra' && -it.z > q.u0 && -it.z < q.u1);
  ok(piles.filter(onSquare).length >= extra.length - 2 && piles.length > extra.length, `${where}: zu wenig Papphaufen (${piles.length})`);
  // Straßenschilder: die Stammgäste zuerst, kein Name zweimal; mehrere Wörter eines Namens verbindet der Bindestrich
  const signs = plan.texts.filter((t) => t.name === 'streetSign').map((t) => t.text);
  ok(signs.length >= 12, `${where}: nur ${signs.length} Straßenschilder`);
  ok(new Set(signs).size === signs.length, `${where}: ein Straßenname zweimal`);
  ok(STAMM.slice(0, Math.min(12, signs.length)).every((s, i) => signs[i].startsWith(s.name + '-')), `${where}: Straßen nicht zuerst nach den Stammgästen benannt`);
  const falsch = signs.filter((s) => !/^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß0-9]*(-[A-Za-zÄÖÜäöüß0-9]+)*-(Straße|Weg|Allee|Gasse|Ring|Damm)$/.test(s));
  ok(!falsch.length, `${where}: Straßenname ${falsch.join(', ')}`);
  // ein Schild steht im Gehweg vor einer Querstraße, nicht in einem Haus
  const houses = plan.items.filter((it) => ['village', 'shop', 'town', 'city'].includes(city.info(it.name).kind)).map((it) => L.aabb(it.fp));
  for (const t of plan.texts.filter((q) => q.name === 'streetSign')) {
    ok(houses.every(([x0, x1, z0, z1]) => t.x < x0 - 0.2 || t.x > x1 + 0.2 || t.z < z0 - 0.2 || t.z > z1 + 0.2), `${where}: Straßenschild ${t.text} steht in einem Haus`);
  }
  ok(plan.texts.filter((t) => t.name === 'figurEntfuehrt').length === 1, `${where}: der Sockel der entführten Figur fehlt`);
  ok(!plan.items.some((it) => /^glassTower|^messe$|^deptStore$/.test(it.name)), `${where}: Glastürme, Messe oder Kaufhaus in der Modellbahnstadt`);
  ok(plan.items.every((it) => it.name !== 'papphaufen' || city.info(it.name).h < 0.95), `${where}: Papphaufen zu hoch (verdeckt Brunnen)`);
}
// --- Der Plan wie im Spiel (xxl/towns.js townPlan), mit und ohne Ladesäule, das Ziel an verschiedenen Stellen ---------
const { townPlan } = await import('../src/world/xxl/towns.js');
const { postAt } = await import('../src/map/parks.js');
const len = G.townLen(p.pop);
const HAUS = new Set(['village', 'shop', 'town', 'city']);
const trifft = (a, b, luft = 0) => a[0] < b[1] + luft && b[0] < a[1] + luft && a[2] < b[3] + luft && b[2] < a[3] + luft;
/** Abstand des Punkts (x, z) vom gedrehten Grundriss fp. */
const abstand = (fp, x, z) => {
  const [c, s] = [Math.cos(fp.ang), Math.sin(fp.ang)];
  const dx = Math.abs((x - fp.cx) * c - (z - fp.cz) * s) - fp.hw;
  const dz = Math.abs((x - fp.cx) * s + (z - fp.cz) * c) - fp.hd;
  return Math.hypot(Math.max(0, dx), Math.max(0, dz));
};
const weg = MP.bahnWeg(len);
const gleis = Array.from({ length: Math.ceil(weg.len) + 1 }, (_, i) => weg.at(Math.min(i, weg.len)));
// Wer im Spiel vorbeischaut (discordfans.js), nicht wer in den Listen steht: Am 23.12.2026 kamen acht Fans in einer neuen
// Liste dazu, und keiner von ihnen hatte eine Straße.
const fans = new Set();
for (let saat = 1; saat <= 200; saat++) {
  const d = new DiscordFans({ later() {} });
  d.reset(saat);
  for (const f of d.here) fans.add(f.name);
}
const zahl = { plaene: 0, szenen: 0, schilder: 0 };
// Weihnachtsbäume stehen nur im Advent zum Verkauf, sonst ist der Platz anders belegt („Weihnachtsdeko zu Weihnachten“,
// der Besitzer am 24.12.2026). Alles andere in der Stadt bleibt das ganze Jahr, wie es ist: Erst rückten dabei 302 von 790
// Stücken, weil hinter der fehlenden Szene jeder Wurf ein anderer war.
const WECHSEL = MP.SZENEN.filter((s) => s.zeit || s.ohne);
ok(WECHSEL.length === 2 && WECHSEL[0].name === 'msTannen' && WECHSEL[0].zeit === 'advent' && WECHSEL[1].ohne === 'advent', `Szenen nur zu ihrer Zeit: ${WECHSEL.map((s) => s.name).join(', ')}`);
const amPlatz = (x, z) => WECHSEL.some((s) => Math.sign(x) === s.side && Math.abs(x) > 7 && Math.abs(-z - s.u) < s.w / 2);
const stadtOhne = (plan) => JSON.stringify([plan.items.filter((it) => !amPlatz(it.x, it.z)).map(({ name, x, y, z, ry, tint }) => [name, x, y, z, ry, tint]), plan.texts.map((t) => [t.name, t.text, t.x, t.z]), plan.fountains.map((f) => [f.kind, f.u, f.side]), plan.squares.map((q) => [q.side, q.u0, q.u1])]);
let sonst = '';
for (const u of [600, 660, 720, 780, 840]) for (const saeule of [true, false]) for (const zeit of ['', 'advent']) {
  stelleFest(zeit);
  const plan = townPlan(city, { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + len, spotS: 5000 + u, ...(saeule ? { postAt: postAt(p.i, len, u) } : {}) });
  const where = `Plan, Ziel bei ${u} m${saeule ? '' : ' ohne Ladesäule'}${zeit && ' im Advent'}`;
  zahl.plaene++;
  const soll = MP.szenenJetzt();
  ok(soll.length === MP.SZENEN.length - 1 && !soll.some((s) => (zeit ? s.ohne : s.zeit)), `${where}: falsche Szenen da`);
  if (zeit) ok(stadtOhne(plan) === sonst, `${where}: Mit den Weihnachtsbäumen ändert sich auch der Rest der Stadt`);
  else sonst = stadtOhne(plan);
  // Auch bei unterschiedlich langen Sichtachsen am Wahrzeichen muss die Insel frei bleiben. Bei 720 m stand einmal ein
  // Trinkbrunnen nur 34 m vom Ziel
  const ziel = plan.fountains.find((f) => f.goal);
  ok(ziel?.island && plan.fountains.length > 40 && plan.fountains.every((f) => f.goal || Math.abs(f.u - ziel.u) >= 40), `${where}: Nebenbrunnen fehlen oder stehen zu nah am Ziel`);
  // Jeder Brunnen steht noch da und ist vom Fahrersitz aus frei zu sehen. Gleich links hinter der Insel stand einer im
  // Schatten des Hauptbrunnens, und der fiel dafür selbst aus dem Plan (22.12.2026; auf main bei 600 und 660 m genauso)
  ok(plan.fountains.every((f) => plan.items.some((it) => it.fountain === f.id)), `${where}: ein Brunnen ist aus dem Plan gefallen`);
  const verdeckt = plan.fountains.filter((f) => L.sightBlockers(plan, f).length);
  ok(!verdeckt.length, `${where}: verdeckt ist ${verdeckt.map((f) => `${f.kind} bei ${Math.round(f.u)} m`).join(', ')}`);

  // die Szenen: jede höchstens einmal, auf ihrer Seite an ihrer Stelle, frei von Häusern, Plätzen und voneinander
  const info = (it) => city.info(it.name);
  const haeuser = plan.items.filter((it) => HAUS.has(info(it).kind));
  const szenen = plan.items.filter((it) => MP.SZENEN.some((s) => s.name === it.name));
  zahl.szenen += szenen.length;
  ok(new Set(szenen.map((it) => it.name)).size === szenen.length && szenen.length >= soll.length - 2 && szenen.every((it) => soll.some((s) => s.name === it.name)), `${where}: nur ${szenen.length} von ${soll.length} Szenen, eine zweimal oder eine zur falschen Zeit`);
  if (u === 720 && saeule) ok(szenen.length === soll.length, `${where} (so steht sie im Spiel): es fehlt ${soll.filter((s) => !szenen.some((it) => it.name === s.name)).map((s) => s.name).join(', ')}`);
  for (const it of szenen) {
    const s = MP.SZENEN.find((q) => q.name === it.name);
    ok(Math.sign(it.x - 7) === s.side && Math.abs(-it.z - s.u) < 0.01, `${where}: ${it.name} steht nicht an seinem Platz`);
    // (der Streifen Straße, der ihr gehört, von der Häuserflucht bis so tief, wie sie ist)
    const tief = info(it).d;
    const x0 = s.side > 0 ? it.x : it.x - tief;
    const feld = [x0, x0 + tief, -s.u - s.w / 2, -s.u + s.w / 2];
    const drin = haeuser.filter((h) => trifft(feld, L.aabb(h.fp), -0.05)).map((h) => h.name);
    ok(!drin.length, `${where}: in ${it.name} steht ${drin.join(', ')}`);
    ok(plan.squares.every((q) => q.side !== s.side || q.u1 <= s.u - s.w / 2 || q.u0 >= s.u + s.w / 2), `${where}: ein Platz reicht in ${it.name}`);
    // davor steht nichts, was sie verdeckt: keine Laterne, kein Baum, kein Auto
    const davor = plan.items.filter((o) => ['lamp', 'tree', 'car'].includes(info(o).kind) && Math.abs(-o.z - s.u) < s.w / 2 && (s.side > 0 ? o.x > L.STREET.curbR && o.x < it.x : o.x < L.STREET.curbL && o.x > it.x)).map((o) => o.name);
    ok(!davor.length, `${where}: vor ${it.name} steht ${davor.join(', ')}`);
  }

  // die Hochbahn: neben und unter ihr steht nichts Hohes (außer ihrem Bahnhof), kein Haus und kein Baum ragt hinein
  const zuNah = plan.items.filter((it) => it.name !== 'msBahnhof' && it.fp.h > 3 && gleis.some((q) => abstand(it.fp, q.x, -q.u) < MP.BAHN.halb + 0.3)).map((it) => `${it.name} bei ${Math.round(-it.z)} m`);
  ok(!zuNah.length, `${where}: in der Hochbahn steht ${zuNah.join(', ')}`);

  // die Straßenschilder: im Plan und als Stück an derselben Stelle, auf einer Seite mindestens 14 m auseinander, für jedes
  // liegt eine Aufschrift bereit, und kein Baum davor verdeckt es
  const schilder = plan.texts.filter((t) => t.name === 'streetSign');
  const stuecke = plan.modell.bauten.filter((b) => b.name === 'msSchild');
  zahl.schilder += schilder.length;
  ok(schilder.length >= STAMM.length + fans.size && schilder.length <= NAMEN, `${where}: ${schilder.length} Straßenschilder (Aufschriften: ${NAMEN})`);
  ok(stuecke.length === schilder.length && schilder.every((t, i) => t.gebaut && stuecke[i].strasse === i && stuecke[i].x === t.x && stuecke[i].z === t.z && plan.modell.strassen[i] === t.text), `${where}: Schilder im Plan und gebaute Schilder passen nicht zusammen`);
  for (const side of [1, -1]) {
    const us = schilder.filter((t) => Math.sign(t.x - 7) === side).map((t) => -t.z);
    ok(us.every((v, i) => !i || v - us[i - 1] >= 14), `${where}: zwei Straßenschilder zu dicht`);
  }
  const baeume = plan.items.filter((it) => info(it).kind === 'tree');
  const hinterBaum = schilder.filter((t) => baeume.some((b) => Math.sign(b.x - 7) === Math.sign(t.x - 7) && Math.abs(b.x - t.x) < 4 && -b.z > -t.z - 9 && -b.z < -t.z + 2));
  ok(!hinterBaum.length, `${where}: vor dem Schild ${hinterBaum.map((t) => t.text).join(', ')} steht ein Baum`);
  // alle Discord-Fans haben eine Straße, gleich nach den Stammgästen
  const namen = M.zuschauerStrassen(schilder.length);
  const ohne = [...fans].filter((f) => !namen.slice(STAMM.length, STAMM.length + fans.size).some((n) => n.name === f));
  ok(!ohne.length, `${where}: ohne eigene Straße: ${ohne.join(', ')}`);
  ok(namen.every((n, i) => n.strasse === schilder[i].text), `${where}: Schild und Name passen nicht zusammen`);

  // „Zahlreiche Wegweiser weisen den Weg zum nächsten Wegweiser“: immer abwechselnd, der Pfeil zeigt zum nächsten hinüber
  const kette = plan.items.filter((it) => it.name.startsWith('msWegweiser')).sort((a, b) => b.z - a.z);
  ok(kette.length >= 3 && kette.every((it, i) => it.name === (it.x > 7 ? 'msWegweiserL' : 'msWegweiserR') && (!i || Math.sign(it.x - 7) !== Math.sign(kette[i - 1].x - 7))), `${where}: die Kette der Wegweiser reißt (${kette.map((it) => (it.x > 7 ? 'rechts ' : 'links ') + Math.round(-it.z)).join(', ')})`);

  // der große Mini Adam: Seine Werkstatt ist frei, und hinter den ersten Häusern verdeckt keins mehr sein Gesicht
  const [x0, x1, u0, u1] = MP.WERKSTATT;
  ok(!haeuser.some((h) => trifft([x0, x1, -u1, -u0], L.aabb(h.fp))), `${where}: ein Haus steht in der Werkstatt des großen Mini Adam`);
  const gesicht = [MP.RIESE.x, (0.7 - MP.RIESE.sitz) * MP.RIESE.s, -MP.RIESE.u];
  for (let v = 60; v <= MP.RIESE.u - 60; v += 10) {
    const auge = [L.STREET.eye, 1.2, -v];
    const [dx, dz] = [gesicht[0] - auge[0], gesicht[2] - auge[2]];
    const wand = haeuser.filter((h) => L.segHitsBox(auge[0], auge[2], gesicht[0], gesicht[2], h.fp) &&
      1.2 + (((h.fp.cx - auge[0]) * dx + (h.fp.cz - auge[2]) * dz) / (dx * dx + dz * dz)) * (gesicht[1] - 1.2) < h.fp.h);
    ok(!wand.length, `${where}: bei ${v} m verdeckt ${wand.map((h) => h.name).join(', ')} das Gesicht des großen Mini Adam`);
  }
}
ok(M.FANS.length === fans.size && fans.size >= 38, `${M.FANS.length} Discord-Fans mit Straße, ${fans.size} im Spiel`);
// Wer schon eine Straße hatte, behält sie, und jeder Name ist auf jedem Gerät lesbar (𝕹𝖔𝖈𝖙𝖍𝖔𝖗𝖎𝖘 steht dort als „Nocthoris-Straße“)
ok(M.FANS.slice(0, 15).join() === [...new Set([...DISCORD_HERZEN, ...DISCORD_ANTWORTEN.flatMap((a) => [a.name, ...(a.antwort ? [a.antwort.name] : [])])])].join(), 'Ein neuer Fan verschiebt die Straßen der anderen');
for (const [name, schild] of [['TwisterDX/ Jens', 'TwisterDX-Jens'], ['Earthworm Yoe ॐ 🐛', 'Earthworm-Yoe'], ['🎄 ⭐zinnia⭐ 🎄', 'Zinnia'],
  ['Trinity2403 🎀', 'Trinity2403'], ['Sister_Snipterm', 'Sister-Snipterm'], ['Florian78', 'Florian78']])
  ok(M.schildName(name) === schild, name + ' ist auf dem Schild nicht lesbar');
for (const s of M.strassenNamen(NAMEN)) ok(/^[A-Za-zÄÖÜäöüß0-9-]+$/.test(s) && /^[A-ZÄÖÜ]/.test(s), `Straßenschild „${s}“: Zeichen, die nicht jede Schrift hat`);

// --- Der Weg der Hochbahn: ohne Sprung und ohne Knick, die Richtung stimmt, hoch genug über der Straße -----------------
for (const l of [600, len]) {
  const w = MP.bahnWeg(l);
  let sprung = 0;
  let knick = 0;
  for (let s = 0; s < w.len; s += 0.5) {
    const [a, b] = [w.at(s), w.at(s + 0.01)];
    sprung = Math.max(sprung, Math.abs(Math.hypot(b.x - a.x, b.u - a.u) - 0.01));
    knick = Math.max(knick, Math.hypot((b.x - a.x) / 0.01 - Math.cos(a.ry), (b.u - a.u) / 0.01 - Math.sin(a.ry)));
  }
  const [a, e] = [w.at(0), w.at(w.len)];
  ok(sprung < 1e-4 && knick < 1e-3, `Hochbahn (${l} m): Sprung ${sprung.toFixed(4)} m, Richtung daneben um ${knick.toFixed(4)}`);
  ok(Math.abs(a.x - MP.BAHN.tunnel) < 1e-6 && Math.abs(e.x - MP.BAHN.tunnel) < 1e-6 && Math.abs(a.u - MP.BAHN.u) < 1e-6 && Math.abs(e.u - (l - MP.BAHN.u)) < 1e-6, `Hochbahn (${l} m): beginnt oder endet nicht am Schattenbahnhof`);
}

// --- Kein anderer Ort bekommt etwas davon ab --------------------------------------------------------------------------
for (const key of ['Hamburg', 'Lübeck', 'Erlensee', 'Bispingen', 'Nürnberg']) {
  const q = G.places.find((o) => o.key === key || o.name === key);
  const l = G.townLen(q.pop);
  const plan = townPlan(city, { kind: 'stadt', place: q.i, s0: 5000, s1: 5000 + l, spotS: 5000 + Math.round(l * 0.6) });
  ok(!plan.modell && !plan.items.some((it) => it.name.startsWith('ms')) && !plan.texts.some((t) => t.name === 'streetSign'), `${key}: Stücke der SkylineTV-LIVE-Stadt in einem anderen Ort`);
}
// die Liste der Brunnen reicht für jeden Platz: Arten und Spielarten zusammen, ohne Sonderbrunnen
const all = M.MODELL_BRUNNEN.length + Object.values(EXTRA_VARIANTS).reduce((a, v) => a + v.length, 0);
const defs = new Set([...M.MODELL_BRUNNEN, ...Object.entries(EXTRA_VARIANTS).flatMap(([k, v]) => v.map((_, i) => (i ? `${k}~${i}` : k)))]);
ok(all >= 50 && defs.size === all && !M.MODELL_BRUNNEN.includes('fountainOrigin') && !M.MODELL_BRUNNEN.includes('fountainBoss'), 'Brunnenliste');

// --- Chat: Zeilen mit Quelle, nur wenn die Stadt Ziel ist oder der Wagen durch sie fährt -------------------------------
const lines = MEME_CHAT.filter((l) => l.startsWith('[modellstadt]'));
// das Stichwort gilt, wenn die Stadt Navi-Ziel ist oder der Wagen durch sie fährt (game/parts/ereignisse.js FACTS)
const facts = readFileSync(new URL('../src/game/parts/ereignisse.js', import.meta.url), 'utf8');
ok(lines.length >= 4 && facts.includes("modellstadt: (g) => hier(g, 'SkylineTV-LIVE-Stadt')"), 'Chat-Zeilen der Modellstadt fehlen');
ok(lines.some((l) => l.includes('Papphaufen')) && lines.some((l) => l.includes('entführt')), 'Chat ohne Papphaufen oder „entführt“');

console.log(`SkylineTV-LIVE-Stadt: Ort ${p.i} an ${nd.id} (${p.zubKm} km), Hauptbrunnen ${L.fountainName(p)}, ${M.strassenNamen(3).join(', ')} … ${zahl.plaene} Pläne wie im Spiel mit ${zahl.szenen} Szenen und ${zahl.schilder} Straßenschildern`);
console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
