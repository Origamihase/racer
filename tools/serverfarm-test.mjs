// Prüft die Server-Farm der SkylineTV-LIVE-Stadt (src/world/kit/modellstadt-serverfarm.js), ohne Grafikkarte. Lageplan,
// Durchfahrt und Chat prüfen modellstadt-, modellbahn- und modellstadtchat-test.
//  1. Inhalt: 28 Modems stehen auf dem Acker, bei der Hälfte brennt das rote Licht; jeder Bot des Live-Bereichs hat seinen
//     Schrank. Was auf den Tafeln steht, steht mit Quelle in INSIDER.md.
//  2. Lesbar: Jede Tafel ist auf der Anfahrt aus dem Wagen ein gutes Stück weit groß genug und frei zu sehen, mit allem,
//     was die Stadt davor stellt, und sitzt nah und fern auf ihrem Brett.
//  3. Gebaut: Auf den ganzen 58 m flimmert nichts, keine Fläche zeigt ihre offene Rückseite, nichts hängt in der Luft, und
//     wer dort steht, steht auf dem Boden und in keinem Schrank.
//  4. Bewegt: Flügel und Kochlöffel drehen sich durch nichts hindurch, das Eichhörnchen sitzt auf seiner Trommel, jede
//     Lichtgruppe geht an und aus. Weit weg wird nichts davon gezeichnet, und näher steht immer schon die Nahform.
//   node tools/serverfarm-test.mjs   (ZEIGE=1 nennt alle Werte)
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';
import { messleinwand } from './lib/messleinwand.mjs';
import { blick, flaechen, gesetzt, schwebt } from './lib/ebenen.mjs';
import { dreieckeVon } from './lib/durchsicht.mjs';

installDom();
const THREE = await import('three');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { MODELLSTADT } = await import('../src/world/kit/ortsprofil.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen } = await import('../src/map/graph.js');
const { postAt } = await import('../src/map/parks.js');
const { modellstadtLeben } = await import('../src/world/kit/modellstadt-leben.js');
const S = await import('../src/world/kit/modellstadt-schrift.js');
const { MODEMS, BOTS, FARM_LEBEN } = await import('../src/world/kit/modellstadt-serverfarm.js');
const { EICHHORN, tierGeometrie } = await import('../src/world/kit/tiere.js');
const { amStueck } = await import('../src/util.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};
const zeig = (...a) => process.env.ZEIGE && console.log('  ', ...a);
const t0 = Date.now();
const f1 = (x) => x.toFixed(1);
const f2 = (x) => x.toFixed(2);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Wie weit der Strahl von o in Richtung r bis zum Dreieck t kommt, in Längen von r (Infinity: daneben). */
const treffer = (t, o, r) => {
  const [u, v] = [sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0])];
  const h = cross(r, v);
  const det = dot(u, h);
  if (Math.abs(det) < 1e-12) return Infinity;
  const s = sub(o, t.p[0]);
  const a = dot(s, h) / det;
  const q = cross(s, u);
  const b = dot(r, q) / det;
  const k = dot(v, q) / det;
  return a >= 0 && b >= 0 && a + b <= 1 && k > 0 ? k : Infinity;
};

const city = createCityKit(W);
const kit = city.modellstadt;
const ort = places.find((p) => p.key === MODELLSTADT);
const LEN = townLen(ort.pop);
// der Plan wie im Spiel (Ziel im Ort bei 720 m, mit seiner Ladesäule)
const plan = townPlan(city, { kind: 'stadt', place: ort.i, s0: 5000, s1: 5000 + LEN, spotS: 5720, postAt: postAt(ort.i, LEN, 720) });
const farm = plan.items.find((it) => it.name === 'msServerfarm');
const info = kit.info('msServerfarm');
/** Stück des Plans im Rahmen der Farm: Front bei z = 0, +z zeigt zur Straße, der Wagen kommt von −x. */
const rahmen = (it) => {
  const [c, s] = [Math.cos(farm.ry), Math.sin(farm.ry)];
  const [dx, dz] = [it.x - farm.x, it.z - farm.z];
  return { x: dx * c - dz * s, y: (it.y ?? 0) - farm.y, z: dx * s + dz * c, ry: (it.ry ?? 0) - farm.ry };
};
const nah = flaechen(kit.geo('msServerfarm', false));
const fern = flaechen(kit.geo('msServerfarm', true));
const leute = info.zutaten.map(([n, x, y, z, ry]) => gesetzt(flaechen(city.kitOf(n).geo(n)), { x, y, z, ry }));
// was modellstadt-leben.js bewegt, in Ruhe an seinem Platz
const ruht = (name, [x, y, z]) => gesetzt(flaechen(kit.geo(name)), { x, y, z });
const [luefter, loeffel] = [ruht('msSfLuefter', FARM_LEBEN.luefter), ruht('msSfLoeffel', FARM_LEBEN.topf)];
const [hx, hy, hz] = FARM_LEBEN.hoernchen;
const tier = flaechen({ fixed: tierGeometrie([{ name: 'eichhorn', x: hx, y: hy, z: hz, ry: FARM_LEBEN.blick, farben: EICHHORN }]).toNonIndexed() });
const auge = rahmen({ x: STREET.eye, y: STREET.eyeY, z: farm.z });
ok(nah.length < 30000 && fern.length < 8000, `Dreiecke: nah ${nah.length} (höchstens 30.000), fern ${fern.length} (höchstens 8.000)`);

// --- 1. Inhalt --------------------------------------------------------------------------------------------------------
{
  // „Ich zum Beispiel selbst benutze 28 von diesen Dingern. Ups, Hälfte wieder kaputt.“ (https://youtu.be/C5ClUjzA9pI?t=195)
  const alle = MODEMS.flat();
  ok(alle.length === 28 && alle.filter(Boolean).length === 14, `${alle.length} Modems, davon ${alle.filter(Boolean).length} kaputt`);
  for (const [form, T] of [['nah', nah], ['fern', fern]]) {
    // je Modem ein Lämpchen aus zwei Dreiecken: rot am kaputten, grün am heilen
    const lampen = T.filter((t) => t.g === 1 && t.p.every(([x, y, z]) => x < -14.3 && y < 2 && z < -1));
    const rot = lampen.filter((t) => t.c[0] > 2 * t.c[1]).length / 2;
    ok(rot === 14 && lampen.length / 2 === 28, `Acker ${form}: ${lampen.length / 2} Lämpchen, davon ${rot} rot`);
  }
  // die Bots des Live-Bereichs (Wiki)
  const namen = ['claudia', 'elise', 'guenther', 'hugo', 'james', 'nora', 'victoria', 'volker'];
  ok(BOTS.map(([n]) => n).sort().join() === namen.join(), `Bots: ${BOTS.map(([n]) => n).join(', ')}`);
  ok(namen.every((n) => info.schrift.some((f) => f.key === 'sf-' + n)), 'ein Bot hat kein Schild an seinem Schrank');
}
// Was in jedem Feld des Schriftbilds steht: { text, hoch: Höhe der Großbuchstaben, breit: ein Buchstabe im Mittel }, beides
// als Anteil an der Höhe des Felds
const zeilen = new Map();
{
  const blatt = messleinwand();
  const neu = document.createElement;
  document.createElement = (tag) => (tag === 'canvas' ? blatt : neu.call(document, tag));
  S.schriftMaterial(city.fountains.core);
  document.createElement = neu;
  ok(!blatt.fehler.length, `Schriftbild: ${blatt.fehler.slice(0, 3).join(', ')}`);
  for (const f of S.schriftFelder()) {
    const drin = blatt.texte.filter(({ kasten: [x0, y0, x1, y1] }) => (x0 + x1) / 2 > f.x && (x0 + x1) / 2 < f.x + f.w && (y0 + y1) / 2 > f.y && (y0 + y1) / 2 < f.y + f.h);
    zeilen.set(f.key, drin.filter((t) => /\p{L}/u.test(t.text)).map((t) => ({ text: t.text, hoch: (0.73 * t.px) / f.h, breit: (t.kasten[2] - t.kasten[0]) / [...t.text].length / f.h })));
  }
  // jede Zeile findet sich in INSIDER.md, dort mit ihrer Quelle (Groß- und Kleinschreibung und das Satzzeichen am Ende egal)
  const glatt = (s) => s.toLowerCase().replace(/\s+/g, ' ');
  const quellen = glatt(readFileSync(new URL('../INSIDER.md', import.meta.url), 'utf8'));
  for (const { key } of info.schrift) {
    const texte = zeilen.get(key) ?? [];
    ok(texte.length > 0, `Tafel ${key}: leer`);
    for (const { text } of texte) ok(quellen.includes(glatt(text).replace(/[.,!?]+$/, '')), `Tafel ${key}: „${text}“ steht nicht in INSIDER.md`);
  }
}

// --- 2. Lesbar --------------------------------------------------------------------------------------------------------
{
  // alles, was die Stadt auf den 90 m davor aufstellt, dazu Leute, Kochlöffel und Eichhörnchen. Die Nachbarn stehen nah und
  // fern zugleich da: Eine Tafel ist erst dann frei, wenn keine der beiden Formen sie verdeckt
  const davor = [...plan.items, ...plan.modell.bauten].filter((it) => it !== farm && !it.external && Math.abs(it.z - farm.z - 30) < 90 && city.kitOf(it.name).geo(it.name))
    .flatMap((it) => [false, true].flatMap((fern) => gesetzt(flaechen(city.kitOf(it.name).geo(it.name, fern)), rahmen(it))));
  const alles = [...nah, ...leute.flat(), ...loeffel, ...tier, ...davor];
  // Bild des Cockpits: 58 Grad hoch, 16 : 9, auf einem Bildschirm mit 1080 Zeilen
  const BRENN = 540 / Math.tan((29 * Math.PI) / 180);
  /** Anteil der Punkte (3 Zeilen zu 7) auf einer Tafel, die das Auge o sieht. */
  const frei = (T, o, punkte) => {
    // die Pyramide vom Auge zur Tafel: Nur was hineinragt, kann verdecken
    const ecken = [punkte[0], punkte[6], punkte[20], punkte[14]].map((p) => sub(p, o));
    const mitte = sub(punkte[10], o);
    const waende = ecken.map((p, i) => cross(p, ecken[(i + 1) % 4])).map((n) => (dot(n, mitte) < 0 ? n.map((v) => -v) : n));
    const drin = T.filter((t) => {
      const e = t.p.map((p) => sub(p, o));
      return waende.every((n) => e.some((p) => dot(p, n) > 0));
    });
    return punkte.filter((p) => !drin.some((t) => treffer(t, o, sub(p, o)) < 0.998)).length / punkte.length;
  };
  /** Punkt einer Tafel f bei (u, v) = −0,5 … 0,5 von ihrer Mitte (f.r: um einen Zylinder gelegt) und die Richtung davor. */
  const punkt = (f, h, u, v) => {
    const a = (f.ry || 0) + (f.r ? (u * f.w) / f.r : 0);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    return { p: f.r ? [f.x + s * f.r, f.y + v * h, f.z + c * f.r] : [f.x + u * f.w * c, f.y + v * h, f.z - u * f.w * s], n: [s, 0, c] };
  };
  const STUFE = 1.5;
  let tor = 0;
  for (const f of info.schrift) {
    const h = f.h ?? f.w / S.schriftAspekt(f.key);
    const raster = [-0.42, 0, 0.42].flatMap((v) => [-3, -2, -1, 0, 1, 2, 3].map((i) => punkt(f, h, i * 0.153, v)));
    // hinter jedem Punkt liegt das Brett (an den Silos ist das Blech in der Fernform ein Zwölfeck)
    for (const [form, T] of [['nah', nah], ['fern', fern]]) {
      const lose = raster.filter(({ p, n }) => !T.some((t) => treffer(t, p.map((v, i) => v + n[i] * 0.01), n.map((v) => -v)) < (f.r ? 0.22 : 0.08))).length;
      ok(!lose, `Tafel ${f.key} (${form}): hinter ${lose} von 21 Punkten ist kein Brett`);
    }
    // aus dem Wagen: Buchstaben mindestens 7 Bildpunkte hoch und 4 breit, die Tafel im Bild und kaum verdeckt
    const { p: m, n } = raster[10];
    const [hoch, breit] = ['hoch', 'breit'].map((k) => Math.min(...zeilen.get(f.key).map((z) => z[k])) * h);
    let weit = 0;
    for (let x = m[0] - 60; x < m[0]; x += STUFE) {
      const o = [x, auge.y, auge.z];
      const vor = m[0] - x;
      if (auge.z - m[2] > ((16 / 9) * 540 * vor) / BRENN || m[1] - o[1] > (540 * vor) / BRENN) break;
      const weg = sub(o, m);
      if ((BRENN * hoch) / vor < 7 || (BRENN * breit * dot(weg, n)) / Math.hypot(...weg) / vor < 4) continue;
      if (frei(alles, o, raster.map((q) => q.p)) >= 0.85) weit += STUFE;
    }
    zeig(`${f.key.padEnd(16)} auf ${f1(weit)} m lesbar`);
    // (Im großen Schrank hinter dem Tor stehen vier Aufschriften übereinander. Die oberste sieht man aus dem Wagen, die
    // anderen stehen hinter den Modems)
    if (['sfLive', 'sfEinblendungen', 'sfStream'].includes(f.key)) tor = Math.max(tor, weit);
    else ok(weit >= 10, `Tafel ${f.key}: aus dem Wagen nur auf ${f1(weit)} m zu lesen`);
  }
  ok(tor >= 10, `Schrank im Tor: aus dem Wagen nur auf ${f1(tor)} m zu lesen`);
  // Gegenprobe: Mit einer Wand davor ist dieselbe Tafel nicht mehr zu sehen
  const f = info.schrift.find((q) => q.key === 'sfRechner');
  const raster = [-0.42, 0, 0.42].flatMap((v) => [-3, -2, -1, 0, 1, 2, 3].map((i) => punkt(f, 2, i * 0.153, v).p));
  const wand = [[[-20, 0, 2], [40, 0, 2], [40, 9, 2]], [[-20, 0, 2], [40, 9, 2], [-20, 9, 2]]].map((p) => ({ p }));
  ok(frei(nah, [-20, auge.y, auge.z], raster) === 1 && frei([...nah, ...wand], [-20, auge.y, auge.z], raster) === 0, 'Gegenprobe: Eine Wand vor der großen Tafel fällt nicht auf');
}

// --- 3. Gebaut --------------------------------------------------------------------------------------------------------
{
  // die Augen: der Fahrer auf 120 m, die Drohne, jemand hinter der Farm; die Ziele: von den Modems bis zu den Silos
  const augen = [
    ...Array.from({ length: 13 }, (_, i) => [-74.3 + i * 9.7, auge.y + 0.01, auge.z + 0.013]),
    ...[-45, -20, 5].flatMap((x) => [[x, 3.3, auge.z], [x + 3, 14.7, 21.3]]),
    [47, 3.1, 6.3], [60, 9.7, 4.1],
  ];
  const ziele = [[-22, 2, -9], [-13, 6, -9], [-8, 2.5, -7], [1.7, 6.5, -4], [6, 1.5, -2.4], [14.7, 3, -2.4], [23, 6, -5]];
  const licht = FARM_LEBEN.takte.flatMap((_, i) => ruht('msSfLicht' + i, FARM_LEBEN.lichter));
  for (const [form, T] of [['nah', [...nah, ...licht, ...luefter, ...loeffel, ...tier, ...leute.flat()]], ['fern', fern]]) {
    const am = { flimmert: { n: 0 }, hohl: { n: 0 } };
    let blicke = 0;
    for (const o of augen) for (const z of ziele) {
      const d = Math.hypot(o[0] - z[0], o[2] - z[2]);
      if (d < 7 || d > 45) continue;
      const b = blick(T, o, z, 44, 180);
      blicke++;
      for (const k of ['flimmert', 'hohl']) if (b[k] > am[k].n) am[k] = { n: b[k], o, z, wo: b.wo };
    }
    zeig(`${form}: ${blicke} Blicke, höchstens ${Math.round(am.flimmert.n)} Bildpunkte flimmern, ${Math.round(am.hohl.n)} offen`);
    ok(blicke > 60 && am.flimmert.n <= 80, `${form}: ${Math.round(am.flimmert.n)} Bildpunkte flimmern um ${am.flimmert.wo}`);
    // (die Fernform steht nie so nah wie hier: Sie kommt erst ab rund 200 m)
    ok(am.hohl.n <= (form === 'nah' ? 200 : 600), `${form}: ${Math.round(am.hohl.n)} Bildpunkte offen, von [${am.hohl.o?.map(f1)}] nach [${am.hohl.z}]`);
    const los = schwebt(T, 0.125);
    ok(los.gross <= 0.3, `${form}: ein Teil von ${f2(los.gross)} m hängt in der Luft, bei ${los.wo}`);
  }
  // Wer dort steht, hat Boden unter den Füßen und Platz für sich
  const d = new THREE.Triangle();
  for (const [name, x, y, z] of info.zutaten) {
    const boden = Math.min(...nah.map((t) => treffer(t, [x, y + 0.6, z], [0, -1, 0])));
    ok(Math.abs(boden - 0.6) < 0.06, `${name}: ${f2(boden - 0.6)} m über dem Boden`);
    const platz = new THREE.Box3(new THREE.Vector3(x - 0.22, y + 0.3, z - 0.22), new THREE.Vector3(x + 0.22, y + 1.5, z + 0.22));
    const eng = nah.filter((t) => platz.intersectsTriangle(d.set(...t.p.map((p) => new THREE.Vector3(...p))))).length;
    ok(!eng, `${name} steckt in ${eng} Flächen der Farm`);
  }
}

// --- 4. Bewegt --------------------------------------------------------------------------------------------------------
{
  // (nur die Farm im Plan, und ohne Gehweg bringt niemand etwas mit: So baut die Stadt ihr Ortsstück und ihre Bewegung wie
  // im Spiel, und es ist das einzige)
  const allein = { ...plan, items: [farm], texts: [], river: null, terminal: null, fountains: [], squares: [], gehweg: null };
  const auftrag = amStueck(modellstadtLeben(city.fountains.core, { ...allein, modell: plan.modell }, { geo: (n, far) => city.kitOf(n).geo(n, far), info: city.info }, () => {})).at(-1);
  let wuerfe = 0;
  const echt = Math.random;
  Math.random = () => (wuerfe++, echt());
  const g = amStueck(auftrag());
  const u = -farm.z;
  for (let t = 0; t < 20; t += 0.5) g.userData.update(t, u - 30);
  Math.random = echt;
  ok(g.name === 'Server-Farm' && !wuerfe, `Server-Farm: ${wuerfe} Zahlen aus der Zufallsfolge des Spiels`);
  const teil = (name) => g.children.find((o) => o.name === name);
  /** Punkt im Rahmen der Farm als [Abstand von der Achse, Höhe auf ihr]: Der Lüfter dreht sich um x, der Löffel um y. */
  const achse = (name) => {
    const [ox, oy, oz] = teil(name).position;
    return name === 'msSfLuefter' ? ([x, y, z]) => [Math.hypot(y - oy, z - oz), ox - x] : ([x, y, z]) => [Math.hypot(x - ox, z - oz), y - oy];
  };
  /** Punkte alle 6 cm auf einem Dreieck. */
  const punkte = ([a, b, c]) => {
    const n = Math.max(1, Math.ceil(Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(...sub(p, q)))) / 0.06));
    const out = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) out.push([0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i + (c[k] - a[k]) * j) / n));
    return out;
  };
  for (const [name, was] of [['msSfLuefter', 'Der Lüfter'], ['msSfLoeffel', 'Der Kochlöffel']]) {
    const m = teil(name);
    const lage = achse(name);
    // Umlauf: je 4 cm auf der Achse der größte Halbmesser, über zwei Umdrehungen mit allem Schwanken (die Kanten in
    // Stücken von 6 cm: Ein Stab hat nur an den Enden Ecken)
    const umlauf = new Map();
    const huelle = new THREE.Box3();
    const netze = [];
    m.traverse((o) => o.isMesh && !/Bodenfleck/.test(o.name) && netze.push(...dreieckeVon(o)));
    const eigene = netze.flatMap((t) => punkte([t[0], t[1], t[2]]));
    const [mitte, v] = [m.matrixWorld.clone().invert(), new THREE.Vector3()];
    for (let t = 0; t < 16; t += 0.4) {
      g.userData.update(t, u - 30);
      m.updateMatrix();
      const jetzt = m.matrix.clone().multiply(mitte);
      for (const p of eigene) {
        v.set(...p).applyMatrix4(jetzt);
        huelle.expandByPoint(v);
        const [r, h] = lage([v.x, v.y, v.z]);
        const k = Math.round(h / 0.04);
        umlauf.set(k, Math.max(umlauf.get(k) ?? 0, r));
      }
    }
    // (unter der Oberfläche der Suppe sieht man nichts: Dort darf der Löffel an die Enden der Kabel kommen)
    const ab = name === 'msSfLoeffel' ? 0.02 : -Infinity;
    const d = new THREE.Triangle();
    const streift = nah.filter((t) => huelle.intersectsTriangle(d.set(...t.p.map((p) => new THREE.Vector3(...p)))) && punkte(t.p).some((p) => {
      const [r, h] = lage(p);
      return h > ab && r < (umlauf.get(Math.round(h / 0.04)) ?? 0) - 0.01;
    }));
    const weit = Math.max(...umlauf.values());
    zeig(`${was}: dreht sich mit bis zu ${f2(weit)} m Halbmesser`);
    const [x, y, z] = streift[0]?.p[0] ?? [];
    ok(weit > 0.5 && !streift.length, `${was} streift ${streift.length} Flächen der Farm, die erste bei ${f1(x ?? 0)} / ${f1(y ?? 0)} / ${f1(z ?? 0)}`);
  }
  // Das Eichhörnchen: die Füße auf der Trommel, ab und zu ein Hopser
  {
    const m = teil('msSfHoernchen');
    const b = new THREE.Box3();
    m.traverse((o) => {
      if (!o.isMesh || /Bodenfleck/.test(o.name)) return;
      o.geometry.computeBoundingBox();
      b.union(o.geometry.boundingBox);
    });
    const [x, y, z] = m.position;
    const boden = y + 0.5 - Math.min(...nah.map((t) => treffer(t, [x, y + 0.5, z], [0, -1, 0])));
    let [tief, hoch] = [Infinity, -Infinity];
    for (let t = 0; t < 12; t += 1 / 60) {
      g.userData.update(t, u - 30);
      tief = Math.min(tief, m.position.y + b.min.y - boden);
      hoch = Math.max(hoch, m.position.y + b.min.y - boden);
    }
    ok(tief > -0.03 && tief < 0.03 && hoch > 0.12 && hoch < 0.4, `Eichhörnchen: ${f2(tief)} bis ${f2(hoch)} m über der Trommel`);
  }
  // Die Lichtgruppen: jede an und aus, so lange wie im Takt
  const an = FARM_LEBEN.takte.map(() => 0);
  let n = 0;
  for (let t = 0; t < 60; t += 1 / 30, n++) {
    g.userData.update(t, u - 30);
    FARM_LEBEN.takte.forEach((_, i) => (an[i] += teil('msSfLicht' + i).visible ? 1 : 0));
  }
  FARM_LEBEN.takte.forEach(([, soll], i) => ok(Math.abs(an[i] / n - soll) < 0.05 && soll > 0.2 && soll < 0.9, `Lichtgruppe ${i}: ${Math.round((an[i] / n) * 100)} % der Zeit an`));
  // Gezeichnet wird das nur dort, wo auch die Nahform steht (die Fernform hat ihre eigenen Lichter)
  const stadt = city.buildTown({ ...allein, modell: null }, { fans: false });
  const stueck = stadt.children.find((o) => o.isLOD);
  const grenze = stueck.levels.at(-1).distance;
  for (let weg = -400; weg <= 400; weg += 2) {
    g.userData.update(1, u - weg);
    const steht = Math.hypot(-stueck.position.z - (u - weg), stueck.position.x - STREET.eye) < grenze;
    ok(!g.visible || steht, `${weg} m davor: Lüfter und Lichter bewegen sich, gezeichnet wird aber die Fernform`);
    ok(g.visible || Math.abs(weg) > 200, `${weg} m davor: nichts bewegt sich`);
  }
  g.userData.update(1, undefined);
  ok(g.visible, 'ohne Wagen (Titelbild, Prüfansicht) steht die Farm ohne Lüfter da');
}

console.log(`serverfarm-test: ${checks} Prüfungen, ${fails} Fehler, ${f1((Date.now() - t0) / 1000)} s`);
process.exit(fails ? 1 : 0);
