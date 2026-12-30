// Durchsicht: Kein Bauteil der Orte, Rastanlagen, Brunnen, Menschen und Wahrzeichen lässt aus Augenhöhe den Himmel
// durch sich hindurchsehen (Code-Audit 6, 13.12.2026). Das Spiel zeichnet nur Vorderseiten; eine Fläche ohne
// Gegenstück verschwindet, sobald man von hinten oder von unten auf sie schaut. So sah man in Wüstenrot durch das Dach
// des Ziehbrunnens (PR 210), und dieselbe Lücke hatten Flachdächer, Laubengänge, Karussells, die Haltestelle, die
// Marktstände, der Zielbogen, die Erker, Mühlen (gedrehte Achtecke ohne a1 ließen einen Keil offen) und anderes.
//
// Gemessen ohne Grafikkarte (tools/lib/durchsicht.mjs): Jedes Bauteil über Augenhöhe (ab 2,2 m) aus acht Blicken
// rundum auf 1,6 m, einmal wie im Spiel und einmal mit beiden Seiten; ein Bildpunkt, der nur mit beiden Seiten
// Geometrie zeigt, ist ein Loch. Wahrzeichen hinter der Häuserzeile oder als Rückwand des Platzes zählen nur von vorn
// und von der Seite, Häuser der zweiten und dritten Reihe nur von der Straße aus (dort stehen andere Häuser daneben).
// Grenze: 0,4 % der Fläche und mindestens 8 Bildpunkte (darunter sind es Kanten einzelner Bildpunkte). Die Terminals der
// Überfahrten (bis 148 m lang) zusammengesetzt, dazu aus der Nähe: rundum alle 8 m, aus dem Wagen auf der Fahrbahn und
// die Straße entlang, jeder Blick mit derselben Grenze (Code-Audit 9, Überfahrten, 17.12.2026).
//
// Dazu die Gegenproben, ohne die der Prüfstand nichts beweist (eine Platte ohne Boden, ein einseitiges Blech, ein
// Achteck mit a0), und der Formatwächter der Brunnen-Zustände (Befund 2): Ihre Leser nehmen je drei Ecken als
// Dreieck und lehnen eine Geometrie mit Index laut ab, statt still Unsinn zu lesen.
import * as THREE from 'three';

const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) {
    t[k] = v;
    return true;
  },
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau, compose } = await import('../src/world/kit/citycore.js');
const { trisOf } = await import('../src/world/kit/brunnen-zustand.js');
const { dreieckeVon, durchsicht, nahDurchsicht, offenAmRand, schwebend } = await import('./lib/durchsicht.mjs');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 40) console.error('FEHLER: ' + msg);
  }
};
const pct = (x) => (x * 100).toFixed(2) + ' %';

const GRENZE = 0.004;
const MIN_LOCH = 8;
const AUGE = 2.2;
const loch = (d) => d.anteil > GRENZE && d.loch >= MIN_LOCH;

const city = createCityKit(W);
const water = city.fountains.core.water;

// --- 1. Gegenproben: Was der Prüfstand finden soll, findet er --------------------------------------------------
function probe(fn) {
  const b = new Bau();
  fn(b);
  const g = compose(city.town.core, [{ g: b.done({ w: 8, d: 8, h: 6 }) }]);
  return durchsicht(dreieckeVon(g));
}
const haus = (b, unten) => {
  b.T.rbox(0, 0, -4, 8, 5, 8, 0.14, 0xffffff, { top: false });
  b.F.rbox(0, 5, -4, 8.3, 0.3, 8.3, 0.2, 0x888888, unten ? { bottom: true } : {});
};
const offen = probe((b) => haus(b, false));
const zu = probe((b) => haus(b, true));
ok(loch(offen), `Gegenprobe: Flachdach ohne Boden über die Wand hinaus muss als Loch gelten (${pct(offen.anteil)}, ${offen.loch} Punkte)`);
ok(!loch(zu), `Gegenprobe: Flachdach mit Boden ist dicht (${pct(zu.anteil)})`);
const blech = (beide) => probe((b) => {
  b.F.box(0, 0, 0, 0.1, 3, 0.1, 0x555555);
  b.G.rect(0, 2, 0.06, 3, 2, 0xdddddd, beide ? { beide: true } : undefined);
});
ok(loch(blech(false)), `Gegenprobe: einseitige Tafel auf einem Mast ist von hinten ein Loch (${pct(blech(false).anteil)})`);
ok(!loch(blech(true)), `Gegenprobe: Tafel mit beide: true ist dicht (${pct(blech(true).anteil)})`);
// Achteck mit a0 und ohne a1: ein voller Umlauf ab a0 (bis PR „Dicht und ehrlich“ endete er bei 2π, ein Keil fehlte)
const acht = probe((b) => b.F.lathe(0, 0, -3, [[3, 0], [3, 6]], 0x999999, { seg: 8, a0: Math.PI / 8 }));
ok(!loch(acht), `lathe mit a0 und ohne a1 läuft ganz herum (Loch ${pct(acht.anteil)})`);
const keil = probe((b) => b.F.lathe(0, 0, -3, [[3, 0], [3, 6]], 0x999999, { seg: 8, a0: Math.PI / 8, a1: 2 * Math.PI }));
ok(loch(keil), `Gegenprobe: lathe von π/8 bis 2π lässt einen Keil offen (${pct(keil.anteil)})`);

// --- 2. Formatwächter der Brunnen-Zustände -----------------------------------------------------------------------
{
  const wasser = new THREE.BufferGeometry();
  const P = new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1]);
  wasser.setAttribute('position', new THREE.BufferAttribute(P, 3));
  wasser.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(4), 1));
  wasser.setIndex([0, 1, 2, 2, 1, 3]);
  let fehler = null;
  try {
    trisOf(wasser, 0);
  } catch (e) {
    fehler = e;
  }
  ok(fehler && /Index/.test(fehler.message), 'trisOf lehnt eine Geometrie mit Index ab (sie läse geteilte Ecken als Dreiecke)');
  const flach = wasser.toNonIndexed();
  ok(trisOf(flach, 0).length === 6, `trisOf liest ohne Index zwei Dreiecke (${trisOf(flach, 0).length / 3})`);
}

// --- 3. Alle Bauteile --------------------------------------------------------------------------------------------
const KITS = ['town', 'street', 'rest', 'fountains', 'people', 'landmarks', 'terminal', 'modellstadt'];
// Hälften der Terminals (Schiff, Frachthalle, Verladedach, Tunnelportal) sind am Übergang offen, dort steht die andere
// Hälfte: Abschnitt 4 prüft sie zusammengesetzt
const HAELFTE = new Set(['faehre_heck', 'faehre_bug', 'frachthalle', 'verladehalle_ab', 'verladehalle_an', 'tunnelportal_ab', 'tunnelportal_an']);
// Die Felder der Hochbahn (SkylineTV-LIVE-Stadt) sind an den Stirnseiten offen, dort stößt das nächste an:
// modellbahn-test prüft die ganze Bahn
const BAHNFELD = new Set(['msFeld', 'msBogen', 'msBruecke']);
// Lüfter und Lämpchen der Server-Farm sitzen flach auf Giebel, Schränken und Modems, ihre Rückseite sieht niemand:
// serverfarm-test prüft die ganze Farm mit ihnen
const AUFGESETZT = /^msSf(Luefter|Licht\d)$/;
let gemessen = 0;
let niedrig = 0;
const schlimm = [];
const t0 = Date.now();
for (const kk of KITS) {
  const K = city[kk];
  for (const name of K.list()) {
    const info = K.info(name);
    if ((kk === 'terminal' && HAELFTE.has(name)) || BAHNFELD.has(name) || AUFGESETZT.test(name)) continue;
    if (!(info.h >= AUGE)) {
      niedrig++;
      continue;
    }
    const obj = K.build(name);
    const tris = dreieckeVon(obj, (o) => o.material === water);
    // Wahrzeichen: die drehenden Teile (name:spinN) stehen wie ihr Wahrzeichen
    const slot = kk === 'landmarks' ? K.info(name.split(':')[0]).slot ?? K.build(name.split(':')[0]).userData.info.slot : null;
    const vorn = slot === 'skyline' || slot === 'square';
    const strasse = !!(obj.userData.info && obj.userData.info.hinter) || !!info.hinter;
    const d = durchsicht(tris, { vorn, strasse });
    obj.userData.unref?.();
    gemessen++;
    schlimm.push([d.anteil, `${kk}/${name}`]);
    ok(!loch(d), `${kk}/${name}: man sieht durch ihn hindurch – ${pct(d.anteil)} der Fläche, ${d.loch} Bildpunkte, am meisten aus Blick ${d.schlimmster} (0 = vorn, 2 = rechts, 4 = hinten; Bild: node tools/durchsicht-bild.mjs ${name} ${d.schlimmster})`);
  }
}
// --- 4. Die Überfahrten (Code-Audit 9, DA4): beide Hälften, wie sie am Übergang aneinanderstoßen ----------------------
// (kit/terminalplan.js: die Abfahrt endet am Übergang, die Ankunft beginnt dort; die Frachthalle der Ankunft ist die
// der Abfahrt, um 180° gedreht; Verladedach und Portal stehen mit ihrer Mitte neben der Straßenmitte). Darunter wie im
// Spiel die Fahrbahn mit den Gehwegen (xxl/roadkit.js baut sie durch Schiff, Halle, Dach und Portal hindurch): Ohne
// sie sähe man durch das offene Autodeck von innen auf die Bordwand.
const { TERM } = await import('../src/world/kit/terminalplan.js');
const mitte = (x) => (x[0] + x[1]) / 2;
let nahBlickeGesamt = 0;
let schiff = null;
for (const [ab, an, len, dreh, dx] of [['faehre_heck', 'faehre_bug', 74, false, 0], ['frachthalle', 'frachthalle', 46, true, 0], ['verladehalle_ab', 'verladehalle_an', 46, false, mitte(TERM.shed.x)], ['tunnelportal_ab', 'tunnelportal_an', 36, false, mitte(TERM.portal.x)]]) {
  const T = city.terminal;
  const g = new THREE.Group();
  const a = T.build(ab);
  a.position.x = dx;
  g.add(a);
  const b = T.build(an);
  b.position.set(dx, 0, dreh ? -2 * len : -len);
  if (dreh) b.rotation.y = Math.PI;
  g.add(b);
  const bahn = new THREE.Mesh(new THREE.PlaneGeometry(2 * (TERM.inner - 0.85), 2 * len + 20).rotateX(-Math.PI / 2).translate(0, 0.12, -len), new THREE.MeshBasicMaterial());
  g.add(bahn);
  const tris = dreieckeVon(g, (o) => o.material === water);
  const d = durchsicht(tris);
  gemessen++;
  schlimm.push([d.anteil, `terminal/${ab}+${an}`]);
  ok(!loch(d), `terminal/${ab} + ${an} (zusammengesetzt): man sieht durch sie hindurch – ${pct(d.anteil)} der Fläche, ${d.loch} Bildpunkte, am meisten aus Blick ${d.schlimmster}`);
  // … und aus der Nähe: rundum, aus dem Wagen auf der Fahrbahn und die Straße entlang (Durchsicht W4, 17.12.2026: Aus
  // den acht Blicken rundum blieben eine fehlende Stirnwand am Heckaufbau, die unten offenen Brückennocken und die
  // Dachkanten des Schiffs unter einem Bildpunkt)
  const nah = nahDurchsicht(tris, { bahn: [-2 * len + 4, -4] });
  const auf = nah.filter(loch).sort((x, y) => y.loch - x.loch);
  nahBlickeGesamt += nah.length;
  ok(nah.length > 150 && !auf.length, `terminal/${ab} + ${an} aus der Nähe: ${auf.length} von ${nah.length} Blicken sehen hindurch, am meisten ${auf[0] ? `${auf[0].loch} Bildpunkte (${pct(auf[0].anteil)}) von [${auf[0].o.map((q) => q.toFixed(1))}] nach [${auf[0].fw.map((q) => q.toFixed(2))}]` : '–'}`);
  if (ab === 'faehre_heck') schiff = tris;
}
// Gegenprobe der nahen Blicke: das Schiff ohne die Stirnwände seines Heckaufbaus (zum offenen Achterdeck, z = −22, −24,
// −32; die Fenster davor bleiben) – aus den acht Blicken rundum kein Loch, aus der Nähe eins
{
  const stirn = (t) => [-22, -24, -32].some((z) => t.slice(0, 3).every((p) => Math.abs(p[2] - z) < 0.01 && Math.abs(p[0]) <= 10.01 && p[1] > 6 && p[1] < 14.3));
  const ohne = schiff.filter((t) => !stirn(t));
  const weg = schiff.length - ohne.length;
  const nahOhne = nahDurchsicht(ohne, { bahn: [-144, -4] }).filter(loch);
  ok(weg >= 6 && nahOhne.length > 0, `Gegenprobe: Schiff ohne die Stirnwände des Heckaufbaus (${weg} Dreiecke entfernt) – aus der Nähe ${nahOhne.length} Blicke mit Loch, es müssen welche sein`);
  ok(!loch(durchsicht(ohne)), 'Gegenprobe: … aus den acht Blicken rundum fällt das nicht auf (darum die nahen Blicke)');
}
// --- 5. Die Fundstücke am Platz (Fehlersuche, 29.12.2026) -----------------------------------------------------------------
// Sie sind meist niedriger als AUGE und kamen oben nicht dran. An ihnen fährt man dicht vorbei und hält vor ihnen: Durch den
// Kofferdeckel in Osaka, die Bretter der Bank in Berchtesgaden, Eimer, Tüten und den Umhang der Königin in Schriesheim sah man hindurch.
{
  const GRENZE_CM2 = 60;
  const { ANDENKEN } = await import('../src/data-andenken.js');
  const eimer = (innen) => {
    const b = new Bau();
    b.F.lathe(0, 0, 0, [[0.15, 0], [0.19, 0.3], ...(innen ? [[0.178, 0.3], [0.17, 0.2]] : [])], 0x888888, { seg: 12, top: false });
    b.F.disc(0, 0.22, 0, 0.17, 0x4488cc, { up: true });
    b.F.box(0, 0.5, 0, 0.5, 0.5, 0.1, 0x777777);
    return offenAmRand(dreieckeVon(compose(city.town.core, [{ g: b.done({ w: 0.5, d: 0.5, h: 1 }) }]))).offen;
  };
  const [ohne, mit] = [eimer(false), eimer(true)];
  ok(ohne > GRENZE_CM2 && mit < GRENZE_CM2 / 2, `Gegenprobe: ein Eimer ohne Innenwand ist offen (${ohne.toFixed(0)} cm²), mit Innenwand dicht (${mit.toFixed(0)} cm²)`);
  let stuecke = 0;
  for (const [ort, { name }] of Object.entries(ANDENKEN)) {
    const obj = city.street.build(name);
    const { offen, vw, y } = offenAmRand(dreieckeVon(obj, (o) => o.material === water));
    obj.userData.unref?.();
    stuecke++;
    ok(offen < GRENZE_CM2, `${ort}, street/${name}: ${offen.toFixed(0)} cm² ohne Rückseite, man sieht hindurch (Blick ${vw * 30}° von vorn aus ${y} m Höhe)`);
  }
  ok(stuecke >= 100, `es wurden zu wenige Fundstücke gemessen (${stuecke})`);
  // Fehlt die Unterseite vor einer Wand, ist kein Himmel zu sehen, sondern die Wand, und Abschnitt 3 merkt nichts: Die 14
  // Markisen am Großstadt-Hotel und der Balkon im Hof der Alpen waren von der Straße aus nur ein Brett in der Luft.
  for (const name of ['hotel@modern-gross', 'hinterAlm']) {
    const obj = city.town.build(name);
    const { offen } = offenAmRand(dreieckeVon(obj, (o) => o.material === water), 120, 90);
    obj.userData.unref?.();
    ok(offen < 8000, `town/${name}: ${(offen / 1e4).toFixed(1)} m² ohne Unterseite, von der Straße sieht man durch Markisen und Balkone`);
  }
}
// --- 6. Kein Teil hängt in der Luft (Fehlersuche, 29.12.2026) ---------------------------------------------------------------
// Die Einkaufswagen vor dem Supermarkt waren Körbe ohne Gestell, einen halben Meter über dem Asphalt. Tasse, Stecker und Herz
// der Ladenschilder hingen bis zu 24 cm unter ihrem Stab. Gemeldet wird nur, was ringsum frei steht (Hüllen, siehe durchsicht.mjs).
{
  const { hangIcon } = await import('../src/world/kit/haus-bau.js');
  const messen = (bauen, opts) => {
    const b = new Bau();
    bauen(b);
    return schwebend(dreieckeVon(compose(city.town.core, [{ g: b.done({ w: 2, d: 2, h: 6 }) }])), opts);
  };
  const korb = (gestell) => messen((b) => {
    b.F.box(0, 0.5, 0, 0.6, 0.5, 0.42, 0x888888);
    if (gestell) b.F.box(0, 0, 0, 0.05, 0.5, 0.3, 0x888888);
  }).length;
  ok(korb(false) === 1 && korb(true) === 0, `Gegenprobe: ein Korb ohne Gestell schwebt (${korb(false)}), mit Gestell nicht (${korb(true)})`);
  // Jedes Ladenzeichen unter einem Vordach, auf 2 cm genau: ein Teil hängt am anderen
  for (const kind of ['bell', 'cone', 'heart', 'spit', 'cross', 'book', 'pig', 'flower', 'carrot', 'cup', 'pole', 'bear', 'plug', 'cone2', 'pizza', 'globe', 'mic', 'cloud', 'star']) {
    const lose = messen((b) => {
      b.F.box(-0.6, 0, -0.6, 0.1, 4, 0.1, 0x888888);
      b.F.box(0, 4, 0, 1.4, 0.1, 1.4, 0x888888);
      hangIcon(b, 0, 4, kind, 1, 0);
    }, { rand: 0.02 });
    ok(!lose.length, `Ladenzeichen „${kind}“: ${lose.length} Teile hängen frei, das größte ${lose[0]?.gross.toFixed(2)} m bei y ${lose[0]?.mitte[1].toFixed(2)}`);
  }
  // Alle Rastanlagen, Straßenstücke und Häuser. Nicht dabei: was an einem anderen Stück hängt (Schilder und Lichterbögen am Tor,
  // Wimpel, Banner am Mast, die Pferde am Karussell, die Leitung zwischen ihren Masten), was auf einem Wagen sitzt (info.wagen, er
  // kommt aus einem eigenen Topf) und die flachen Leisten der Stufenhäuser. -platz und -kai sind dieselben Häuser an anderer Stelle.
  const HAENGT = /^(xmasSchild|xmasBogen|lampBanner|bunting|carouselRide|popcorn_|stromleitung|hochKisten)/;
  let teile = 0;
  for (const kit of ['rest', 'street', 'town']) {
    for (const name of city[kit].list()) {
      if (HAENGT.test(name) || /-(platz|kai|stufe)\b/.test(name) || city[kit].info(name).kind === 'ground') continue;
      const obj = city[kit].build(name);
      const { wagen } = obj.userData.info ?? {};
      const lose = wagen ? [] : schwebend(dreieckeVon(obj), { rand: 0.12, boden: 0.2 }).filter((q) => q.gross > 0.3);
      obj.userData.unref?.();
      teile++;
      ok(!lose.length, `${kit}/${name}: ${lose.length} Teile hängen in der Luft, das größte ${lose[0]?.gross.toFixed(2)} m bei ${lose[0]?.mitte.map((v) => v.toFixed(1)).join('/')}`);
    }
  }
  ok(teile > 500, `es wurden zu wenige Stücke auf schwebende Teile geprüft (${teile})`);
}
schlimm.sort((a, b) => b[0] - a[0]);
console.log(`durchsicht: ${gemessen} Bauteile über Augenhöhe gemessen (${niedrig} niedrigere übersprungen), die vier Terminals dazu aus ${nahBlickeGesamt} nahen Blicken, in ${((Date.now() - t0) / 1000).toFixed(1)} s; am durchlässigsten: ${schlimm.slice(0, 4).map(([a, n]) => `${n} ${pct(a)}`).join(', ')}`);
ok(gemessen > 800, `es wurden zu wenige Bauteile gemessen (${gemessen}) – hat sich eine Liste geändert?`);

if (fails) {
  console.error(`durchsicht-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`durchsicht-test: alle ${checks} Prüfungen bestanden`);
