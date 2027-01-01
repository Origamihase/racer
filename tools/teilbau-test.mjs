// Ein Wahrzeichen oder Brunnen, der in Teilen entsteht, ist derselbe wie in einem Zug: node tools/teilbau-test.mjs
//
// Anlass (Code-Audit 11, R84-A191, 1.1.2027): Ein großes Wahrzeichen hat 60.000 Ecken, der Brunnen der SkylineTV-LIVE-Stadt
// 117.000. Beim ersten Mal entstanden sie am Stück, 23 von 571 Wahrzeichen brauchten dafür länger als ein Bild, die Türme von
// Frankfurt zwei. Seitdem merkt sich ein Bau erst, was wohin soll, und zeichnet es danach in Teilen (Bau.zeichne in
// citycore.js, vorbauen). Das geht nur gut, solange niemand eine Liste ändert, die er einem Eimer schon gegeben hat, und
// niemand mitten im Bau wissen will, wie viele Ecken schon liegen.
// 1. Jede Art Aufruf und jeder Schalter eines Baus, an einem kleinen Baustein: in Teilen Zahl für Zahl dasselbe. Einen
//    Zeichner, den der Merkzettel nicht kennt, gibt es nicht.
// 2. Jedes Wahrzeichen nah und fern, jeder Ortsbrunnen nah, fern und im Winter, jeder Garten: Zahl für Zahl dasselbe.
// 3. Kein Teil legt mehr als ECKEN_JE_TEIL Ecken ab: gezählt, nicht gestoppt.
import { installDom } from './lib/fakedom.mjs';

installDom();
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau, makeKit } = await import('../src/world/kit/citycore.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { places } = await import('../src/map/graph.js');
const { BACKSTEIN, W } = await import('../src/curve.js');

const ECKEN_JE_TEIL = 12000;
const FORMEN = ['tint', 'fixed', 'gloss', 'water', 'light', 'roof'];

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  if (++fails <= 20) console.error('FEHLER: ' + msg);
};

// --- zählen und vergleichen ------------------------------------------------------------------------------------------------------
// raum macht Platz für alles, was ein Eimer gleich ablegt
const Eimer = Object.getPrototypeOf(new Bau().F);
let ecken = 0;
const { raum } = Eimer;
Eimer.raum = function (n) {
  ecken += n;
  return raum.call(this, n);
};

const bytes = (a) => Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength);
/** Worin sich zwei Fassungen eines Bausteins unterscheiden, '': in nichts. */
function unterschied(a, b) {
  for (const form of FORMEN) {
    const [x, y] = [a[form], b[form]].map((g) => g?.attributes ?? {});
    if (Object.keys(x).join() !== Object.keys(y).join()) return `${form}: ${Object.keys(x)} gegen ${Object.keys(y)}`;
    for (const n of Object.keys(x)) if (bytes(x[n]).compare(bytes(y[n]))) return `${form}.${n}, ${x[n].count} und ${y[n].count} Ecken`;
    if (a[form]?.userData.huelle !== b[form]?.userData.huelle) return `${form}: die Kleinteile`;
  }
  return JSON.stringify(a.info) === JSON.stringify(b.info) ? '' : 'die Angaben';
}

const groesste = { teil: 0, name: '', stueck: 0 };
/** name in einem Zug und in Teilen bauen und vergleichen. Ergebnis: die Fassung aus einem Zug. */
function pruefe(kit, name, far = false, winter = false) {
  const wo = name + (far ? ' fern' : '') + (winter ? ' im Winter' : '');
  if (!winter) kit.unref(name);
  ecken = 0;
  const g = kit.geo(name, far, winter);
  groesste.stueck = Math.max(groesste.stueck, ecken);
  kit.unref(name);
  if (winter) kit.geo(name, far);
  let teile = 0;
  for (const bau = kit.vorbauen(name, far, winter); ; teile++) {
    ecken = 0;
    const { done } = bau.next();
    if (ecken > groesste.teil) Object.assign(groesste, { teil: ecken, name: wo });
    ok(ecken <= ECKEN_JE_TEIL, `${wo}: Ein Teil legt ${ecken} Ecken ab`);
    if (done) break;
  }
  ok(teile > 0, `${wo} entsteht nicht in Teilen`);
  const u = unterschied(g, kit.geo(name, far, winter));
  ok(!u, `${wo} sieht in Teilen gebaut anders aus (${u})`);
  return g;
}

const kit = createCityKit(W);

// --- 1. Jeder Aufruf, jeder Schalter -----------------------------------------------------------------------------------------------
{
  const KENNT = new Set(['constructor', 'gib', 'liste', 'p', 'c', 'uv', 'raum', 'geometry', 'kleinZuletzt', '_mauerkasten']);
  const zettel = Object.getPrototypeOf(new Bau({ merken: true }).F);
  for (const was of Object.getOwnPropertyNames(Eimer)) ok(KENNT.has(was) || typeof zettel[was] === 'function', `Der Merkzettel kennt ${was} nicht`);

  const rot = 0xaa4433;
  const grau = 0x8a8f96;
  const wuerfel = (b) => b.F.box(0, 0, 0, 1, 1, 1, grau);
  const defs = {
    alles: {
      kind: 'fountain', far: true, hoch: 3, zu: true,
      make(b, lod) {
        const { F, G, T, W: wasser, L, R } = b;
        F.box(0, 0, 0, 4, 3, 2, rot).rbox(5, 0, 0, 2, 1, 1, 0.1, grau, { bottom: true }).cyl(8, 0, 0, 0.5, 0.3, 2, grau, { seg: 8 });
        F.rod([0, 3, 0], [1, 5, 0], 0.06, grau).rod([1, 5, 0], [3, 5, 1], 0.06, grau);
        F.ball(2, 6, 0, 0.4, rot, { ws: 8, hs: 6 }).torus(0, 7, 0, 0.6, 0.1, grau).lathe(0, 4, 0, [[0.4, 0], [0.2, 0.6]], rot, { seg: 7 });
        F.tri([0, 0, 3], [1, 0, 3], [0, 1, 3], rot).quad([0, 0, 4], [1, 0, 4], [1, 1, 4], [0, 1, 4], rot, { beide: true }).poly([[0, 0, 5], [2, 0, 5], [1, 1, 5]], grau);
        F.rect(0, 1, 6, 1, 1, rot).disc(0, 1, 7, 0.5, rot, { up: true }).extrude([[0, 0], [1, 0], [0.5, 1]], 0, 0.2, grau);
        F.kuppel(-3, 3, 0, [[1, 0], [0.6, 0.7], [0, 1]], rot, { seg: 8 });
        F.ohneSchatten(() => F.box(0, 0, 9, 0.1, 0.1, 0.1, rot));
        G.box(0, 4, 2, 1, 1, 0.1, 0x223344);
        T.box(0, 0, -4, 1, 1, 1, 0xffffff);
        R.quad([0, 8, 0], [1, 8, 0], [1, 9, -1], [0, 9, -1], 0xffffff);
        L.ball(0, 8, 0, 0.1, 0xffffaa);
        wasser.pool(0, 0.4, 0, 1.5, 0x66aacc).poolRect(6, 0.4, 0, 2, 1, 0x66aacc);
        const [x, y, z, flug] = wasser.jet([0, 1, 0], [1, 4, 0], 0.4, 0.05, 0x99ccee);
        wasser.splash(x, y, z, 0.1, 0.5, 0x99ccee).drops([0, 1, 0], [0, 3, 0], 0.4, 3, 0x99ccee, () => 0.3);
        // jeder Schalter einmal an und wieder aus
        b.at(1, 2, 3, 0.4, () => wuerfel(b));
        b.xf([2, 0, 0], [0.1, 0.2, 0.3], [1, 2, 1], () => b.mirror((s) => F.box(s, 0, 0, 0.3, 0.5, 0.3, grau)));
        b.sides(3, 2, (w) => b.win(0, 1, w / 4, 1));
        b.organisch(() => F.ball(3, 1, 3, 0.5, 0x447733), true);
        b.mauerwerk([rot], () => F.box(9, 0, 0, 2, 6, 2, rot), BACKSTEIN);
        b.dach(() => F.quad([0, 9, 0], [3, 9, 0], [3, 10, -2], [0, 10, -2], rot));
        b.beiwerk(() => wuerfel(b));
        for (const [schalter, wert] of [['licht', 2], ['zu', false], ['lod', 1], ['ziegeldach', true], ['recol', (c) => (c === grau ? rot : c)]]) {
          const vorher = b[schalter];
          b[schalter] = wert;
          b.at(4, 4, 4, 0, () => F.cyl(0, 0, 0, 0.3, 0.3, 1, grau, { seg: 6 }).quad([0, 1, 0], [2, 1, 0], [2, 2, -1], [0, 2, -1], rot));
          b[schalter] = vorher;
        }
        // (ein eigener Teil, darin noch einer: in der Lage, die dort galt)
        b.at(0, 0, 20, 1, () => b.teil(() => {
          wuerfel(b);
          b.at(1, 0, 0, 1, () => b.teil(wuerfel));
          F.ball(0, 2, 0, 0.3, rot);
        }));
        wuerfel(b);
        return { w: 10, d: 10, h: 10, flug, lod };
      },
    },
  };
  const klein = makeKit(W, defs);
  for (const far of [false, true]) pruefe(klein, 'alles', far);
}

// --- 2. und 3. Alle Wahrzeichen, Brunnen und Gärten --------------------------------------------------------------------------------
const zahl = { wahrzeichen: 0, brunnen: 0, winter: 0, garten: 0 };
for (const name of kit.landmarks.list('landmark')) {
  for (const far of [false, true]) pruefe(kit.landmarks, name, far);
  kit.landmarks.unref(name);
  zahl.wahrzeichen++;
}
const gaerten = new Set();
for (const p of places) {
  const F = kit.fountains;
  const pass = passOf(p);
  const def = F.ortsbrunnen(pass, p.key);
  if (!def) continue;
  const g = pruefe(F, def);
  if (g.bepflanzt) {
    pruefe(F, def, false, true);
    zahl.winter++;
  }
  pruefe(F, def, true);
  F.unref(def);
  zahl.brunnen++;
  const garten = F.gartenName(pass.kind, g.info.r + 2.6, g);
  if (!garten || gaerten.has(garten)) continue;
  gaerten.add(garten);
  if (pruefe(F, garten).bepflanzt) pruefe(F, garten, false, true);
  zahl.garten++;
}
ok(zahl.wahrzeichen > 500 && zahl.brunnen > 400 && zahl.garten > 20 && zahl.winter > 5, `zu wenig geprüft: ${JSON.stringify(zahl)}`);
ok(groesste.stueck > 100000, `Der größte Baustein hat nur ${groesste.stueck} Ecken`);

console.log(`${zahl.wahrzeichen} Wahrzeichen, ${zahl.brunnen} Ortsbrunnen und ${zahl.garten} Gärten in Teilen wie in einem Zug; der größte hat ${groesste.stueck} Ecken, der größte Teil ${groesste.teil} (${groesste.name})`);
console.log(`teilbau-test: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
