// Beim Ankommen erkennt der Fahrer den Hauptbrunnen als Brunnen, mit sichtbarem Wasser (30.12.2026, Eigentümer: „Geh bitte
// nochmal jede Stadt durch. Suche nach Fehlern und Optimierungspotenzial.“). Ohne Grafik, an der Geometrie des Spiels:
//   1. Von wo der Wagen kommt: aus 42 m rund 60, aus 19 m rund 50 Grad links von der Vorderseite des Brunnens.
//   2. An den Orten L bis Z sieht er mindestens so viel Wasser wie in lib/brunnenwagen-lz.mjs. Alle anderen zeigen auch
//      welches oder stehen dort mit Grund. Gegenprobe: ohne kit/brunnen-ankunft.js ist es an vielen zu wenig.
//   3. brunnen-ankunft.js dreht nur eigene Aufbauten und nie so weit, dass man am Halt die Rückseite sieht.
//   4. Vor diesen Brunnen ist der Garten auf dem ganzen Weg bis zum Halt flach. Gegenprobe: ohne den Eintrag nicht überall.
//   5. Ein gedrehter Brunnen misst für BrunnenTV so viel wie ein gerader (tools/brunnen-messen.mjs dreht ihn zurück).
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { ANKUNFT } = await import('../src/world/kit/brunnen-ankunft.js');
const { MASSE } = await import('../src/game/brunnenmasse.js');
const { sichtbar, vomWagen } = await import('./lib/brunnenblick.mjs');
const { LZ, LZ_TROCKEN } = await import('./lib/brunnenwagen-lz.mjs');

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 40) console.log('FEHLER: ' + text);
};
const kit = createCityKit(W).fountains;
const FERN = 19; // m vor dem Brunnen
const WENIG = 12; // Bildpunkte: weniger ist kein Wasser, sondern ein Fleck

// 1. Der Weg des Wagens
for (const p of places) {
  const [weit, nah] = [42, FERN].map((m) => vomWagen(p, m)).map(([x, , z]) => (Math.atan2(x, z) * 180) / Math.PI);
  ok(weit > -65 && weit < -53 && nah > -58 && nah < -40, `${p.key}: Der Wagen kommt aus ${weit.toFixed(0)} und ${nah.toFixed(0)} Grad`);
}

// 2. Wasser
const brunnen = (pass, key) => kit.geo(kit.ortsbrunnen(pass, key) ?? pass.kind);
const orte = new Map(places.map((p) => [p.key, p]));
for (const key of [...Object.keys(LZ), ...Object.keys(LZ_TROCKEN), ...Object.keys(ANKUNFT)]) ok(orte.has(key), `${key} ist kein Ort der Karte`);
let ohneZuWenig = 0;
for (const [key, p] of orte) {
  if (key[0] <= 'K') continue;
  const pass = passOf(p);
  const auge = vomWagen(p, FERN);
  const [nass] = sichtbar(brunnen(pass, key), auge);
  if (key in LZ_TROCKEN) ok(nass < WENIG, `${key}: ${nass} Bildpunkte Wasser, der Ort gehört nicht mehr zu den trockenen`);
  else ok(nass >= (LZ[key] ?? WENIG), `${key}: ${nass} statt ${LZ[key] ?? WENIG} Bildpunkte Wasser aus dem ankommenden Wagen`);
  if (LZ[key] && ANKUNFT[key] && sichtbar(brunnen({ ...pass, ankunft: undefined }, key + '|ohne'), auge)[0] < LZ[key]) ohneZuWenig++;
}
ok(ohneZuWenig > 25, `Gegenprobe: ohne brunnen-ankunft.js haben nur ${ohneZuWenig} Orte zu wenig Wasser`);

// 3. und 4. Drehung und Garten
const vorn = (pass, key) => {
  const g = kit.forPlace(pass, key, 7);
  const ri = g.userData.info.r;
  let h = 0;
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isMesh || o.material === kit.core.water) return;
    const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
      const w = Math.atan2(x, z);
      if (Math.hypot(x, z) > ri + 0.15 && w > -1.1 && w < 0.2) h = Math.max(h, y);
    }
  });
  return h;
};
let zugestellt = 0;
// Hier zeigt nicht die Vorderseite das Wasser: in Kirchheim das Rohr rechts, in Katowice die Stufen links
const GANZ_ANDERS = new Set(['Kirchheim', 'Katowice']);
for (const [key, { dreh = 0, strahl = 1 }] of Object.entries(ANKUNFT)) {
  const pass = passOf(orte.get(key));
  ok(!dreh || (pass.extra && (GANZ_ANDERS.has(key) || (dreh < 0 && dreh >= -45))), `${key}: um ${dreh} Grad gedreht`);
  ok(strahl >= 1 && strahl <= 1.8, `${key}: Strahl ${strahl}-mal so kräftig`);
  const h = vorn(pass, key);
  ok(h < 0.3, `${key}: Im Garten steht etwas ${h.toFixed(2)} m Hohes zwischen Wagen und Brunnen`);
  if (vorn({ ...pass, ankunft: undefined }, key + '|ohne') >= 0.3) zugestellt++;
}
ok(zugestellt > 40, `Gegenprobe: ohne den Eintrag ist der Garten nur an ${zugestellt} Orten im Weg`);

// 5. Maße: Titisee-Neustadt und Rastatt sind spiegelgleich und bleiben es
for (const key of ['Titisee-Neustadt', 'Rastatt']) ok(ANKUNFT[key].dreh && MASSE[key][5] > 0.95, `${key}: Der gedrehte Brunnen ist nur noch zu ${MASSE[key][5]} spiegelgleich`);

console.log(`brunnenankunft-test: ${Object.keys(LZ).length} Orte mit Mindestwert, ${Object.keys(ANKUNFT).length} dem Wagen zugewandt; ohne: ${ohneZuWenig} zu wenig Wasser, ${zugestellt} zugestellt; ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
