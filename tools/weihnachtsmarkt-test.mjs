// Weihnachtsmärkte auf den Brunnenplätzen (der Besitzer am 22.12.2026: „Ja, von November bis 6. Januar“, auf die Frage,
// ob sie auf die Plätze sollen, wo Adam wirklich auf einem war). src/data-weihnachtsmarkt.js nennt Orte und Zeit,
// kit/weihnachtsmarkt.js baut Hütten, Baum und Schild, kit/weihnachtsmarkt-plan.js stellt sie in den Ortsplan.
//
//   1. Orte und Kalender: jeder Ort steht auf der Karte und hat einen Beleg; 1. November bis 6. Januar, sonst nie. Schnee
//      liegt erst ab Dezember, wenn auch das Cockpit Wintertemperaturen zeigt. Keine Zeile vom Markt bringt Autofahren und
//      Marktbesucher zusammen (Teil von 7).
//   2. Bausteine: Maße, Dreiecke, Leuchtendes, keine zwei Flächen in derselben Ebene (so flimmerte die Girlande an jedem
//      Knick). Durchsichtige Stellen sucht durchsicht-test, von innen, wo beim Einkauf die Kamera steht, dieser hier. Das
//      Licht auf dem Pflaster prüft lichtkarte-test.
//   3. Jeder Platz, als Durchfahrt und als Startort: Baum, Hütten, Schild, Verkäufer in jeder Hütte; alles, was sonst im
//      Ort steht, bleibt Stück für Stück dasselbe, die Brunnen bleiben frei zu sehen, die Fangruppe hat ihren Platz.
//   4. Nichts steckt ineinander: die gebauten Dreiecke von Hütten, Baum, Masten, Schild und Tischen gegen alles andere in
//      der Nähe, auch gegen das überstehende Dach des Nachbarhauses (dort steckte das Schild in Helgoland, als es noch am
//      Rand des Platzes stand).
//   5. Lichterketten über der Straße: vor und hinter jedem Platz, hoch genug für jeden Laster und die Kamera, die Masten
//      am Bordstein und in keiner Einfahrt; sie hängen in keiner Krone und an keiner Laterne (Teil von 3 und 4). In den
//      Großstädten lässt ihnen die Allee das ganze Jahr Platz, dort sind es immer wenigstens zwei davor und zwei dahinter.
//   6. Das Spiel stellt die Marktzeit vor jeder Fahrt ein, und der Ort baut danach.
//   7. Der Chat: Was er dort schreibt, kommt nur am Markt und nur zur Marktzeit, die erste Zeile sofort.
//   8. Mitleidskauf: Neben dem Markt kauft Mini Adam nicht nebenbei ein, davor und dahinter wie sonst auch (Teil von 3; was
//      er kauft, prüfen fundstuecke-test und streamgags-test, die Szene marktkauf-test).
//   9. Die Parklücke am Bordstein ist immer frei; an der ersten Hütte bleibt vor dem Tresen Platz für Mini Adam und seine
//      Kiste (Teil von 3; die Szene selbst und das Ein- und Ausparken prüft marktkauf-test).
//  10. Davor und dahinter parken Autos wie überall im Ort (der Besitzer: „Bei den Weihnachtsmärkten sollen einige Autos
//      parken.“): gerade auf dem Streifen am Bordstein, eines gleich vor der Lücke (in Gifhorn keines, dort steht der
//      Hausmeister der Großfamilie), mit denen des Orts wenigstens drei gleich hinter dem Platz, keines vor einer Gasse oder
//      Einfahrt, keines zu dicht am nächsten; vor dem ersten steht das Parkschild (Teil von 3 und 4).
import { readFileSync } from 'node:fs';
import { koerper, messe, tafeln } from './lib/platzsicht.mjs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { EYE } = await import('../src/cockpit/cockpit.js');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan, Towns } = await import('../src/world/xxl/towns.js');
const { lebenPlanen } = await import('../src/world/kit/stadtleben.js');
const { Raten } = await import('../src/world/xxl/raten.js');
const { fanSpot, FAN_RAUM, sightBlockers, STREET, aabb } = await import('../src/world/kit/layout.js');
const { chargeOf } = await import('../src/world/xxl/charge.js');
const { STOP_AFTER_SPOT, ZIEL_FENSTER, buchtOf } = await import('../src/world/xxl/plan.js');
const { BUCHT, BUCHT_RAND } = await import('../src/world/xxl/marktbucht.js');
const { MITLEID, StreamGags } = await import('../src/game/gags.js');
const { MARKT_ORTE, MARKT_CHAT, MARKT_CHAT_ALLE, MARKT_KAUF, MARKT_STUDIO, MARKT_SZENE, marktChat, marktOf, marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { ERLEBNIS_ORTE } = await import('../src/data-erlebnisse.js');
const { LOKALE } = await import('../src/world/kit/platzladen-plan.js');
const { EINKAEUFE } = await import('../src/data-funde.js');
const { isWinter } = await import('../src/game/zustand.js');
const { KETTE } = await import('../src/world/kit/weihnachtsmarkt-plan.js');
const { GELENK, FACH } = await import('../src/world/kit/figur.js');
const HA = await import('../src/world/kit/haltung.js');
const { ARTEN, stelle, flaechenVon } = await import('./lib/figuren.mjs');
const { dreieckeVon } = await import('./lib/durchsicht.mjs');
const { gestellt, huelleVon, flachTrifft, schnitte } = await import('./lib/schnitte.mjs');
const { flaechen, blick } = await import('./lib/ebenen.mjs');
const { MK_SHOTS, MK_STAND, gegenschuss } = await import('../src/scenes/marktkauf.js');

let failed = 0;
const ok = (c, msg) => {
  if (!c) {
    failed++;
    console.log('FEHLER: ' + msg);
  }
};
const city = createCityKit(W);
const HUETTE = /^xmas(Gluehwein|Lebkuchen|Sterne|Mandeln)(Warm)?$/;
const STRASSE = /^(xmas(Bogen|Lichtmast|Parken\w*)|platzParken\w*)$/; // was am Bordstein steht, nicht auf dem Platz
const BODEN = /^(pavement|plaza|lawn)/;

// --- 1. Orte und Kalender --------------------------------------------------------------------------------------------
const orte = Object.keys(MARKT_ORTE);
// (Berlin, Magdeburg, Mannheim und Leipzig fehlten am 22.12.2026 ein paar Stunden lang. Der Besitzer: „ja, bitte hol sie
// zurück.“ Ihre Zeilen sagen dafür kein Wort vom Fahren, siehe 7.)
const LEISE = ['Berlin', 'Magdeburg', 'Mannheim', 'Leipzig'];
ok(orte.length === 33 && LEISE.every((key) => MARKT_ORTE[key]), `${orte.length} Orte statt 33`);
for (const key of orte) {
  ok(places.filter((p) => p.key === key).length === 1, `${key}: kein Ort der Karte`);
  ok(/\d{4}/.test(MARKT_ORTE[key].q ?? '') && /Wiki|[\w-]{11}/.test(MARKT_ORTE[key].q), `${key}: ohne Datum und Quelle`);
  ok(marktOf(places.find((p) => p.key === key))?.schild?.startsWith('xmasSchild'), `${key}: ohne Schild`);
}
ok(places.filter((p) => marktOf(p)).length === orte.length, 'ein Ort ohne Beleg hat einen Weihnachtsmarkt');
ok(marktOf(undefined) === null, 'ohne Ort kein Markt');
for (const [d, soll] of [
  ['2026-10-31T23:59', false], ['2026-11-01T00:00', true], ['2026-11-29T12:00', true], ['2026-12-24T18:00', true], ['2026-12-31T23:59', true],
  ['2027-01-01T00:00', true], ['2027-01-06T23:59', true], ['2027-01-07T00:00', false], ['2027-02-10T12:00', false], ['2027-07-01T12:00', false],
]) ok(!!marktzeit(new Date(d).getTime()) === soll, `${d}: Marktzeit ${!soll}`);
// (Schnee auf den Dächern nur im Winter: Im November zeigt das Cockpit noch 17 °C)
for (const d of ['2026-11-01T00:00', '2026-11-30T23:59', '2026-12-01T00:00', '2027-01-06T12:00']) {
  const t = new Date(d).getTime();
  ok(isWinter(t) === (marktzeit(t) === 'winter') && isWinter(t) === marktOf(places.find((p) => p.key === 'Fulda'), marktzeit(t)).schnee, `${d}: Schnee auf den Dächern passt nicht zur Außentemperatur`);
}
ok(marktOf(places.find((p) => p.key === 'Fulda'), '') === null && marktOf(places.find((p) => p.key === 'Lissabon'), 'winter').schnee === false, 'Markt außerhalb der Zeit oder Schnee in Lissabon');

// --- 2. Bausteine ----------------------------------------------------------------------------------------------------
const xmas = city.street.list('market').filter((n) => n.startsWith('xmas'));
ok(xmas.filter((n) => HUETTE.test(n)).length === 8, `${xmas.filter((n) => HUETTE.test(n)).length} Hütten statt 4 mit und 4 ohne Schnee`);
for (const [n, [w, d]] of [['xmasLichtmast', KETTE.mast], ['xmasBogen', KETTE.bogen]]) ok(Math.abs(city.info(n).w - w) < 0.001 && Math.abs(city.info(n).d - d) < 0.001, `${n}: ${city.info(n).w} × ${city.info(n).d} m, der Plan rechnet mit ${w} × ${d}`);
for (const n of xmas) {
  const nah = city.street.geo(n);
  const fern = city.street.geo(n, true);
  // (an den Hütten steht beim Einkauf die Kamera, dort ist die Ware runder)
  ok(nah.info.tris <= (HUETTE.test(n) ? 4300 : 1900) && fern.info.tris <= 340, `${n}: ${nah.info.tris} / ${fern.info.tris} Dreiecke`);
  // die angegebenen Maße umschließen, was gebaut ist: Mit ihnen rechnet der Plan
  const pts = dreieckeVon(city.street.build(n)).flatMap((t) => t.slice(0, 3));
  for (const [k, soll] of [[0, nah.info.w / 2], [2, nah.info.d / 2]]) {
    const ist = Math.max(...pts.map((p) => Math.abs(p[k])));
    ok(ist <= soll + 0.02, `${n}: ragt ${(ist - soll).toFixed(2)} m über seine Grundfläche`);
  }
  ok(Math.max(...pts.map((p) => p[1])) <= nah.info.h + 0.01 && Math.min(...pts.map((p) => p[1])) > -0.01, `${n}: Höhe`);
  if (!/mast$/i.test(n)) ok(nah.light, `${n}: ohne Lichter`);
  // rundum aus Augenhöhe, vom Dach eines Busses und aus der Drohne
  for (const geo of [nah, fern]) {
    const T = flaechen(geo);
    const { w, d, h } = geo.info;
    const r = Math.hypot(w, d, h) / 2;
    const weit = Math.max(3.5, r * 1.3);
    const ziel = [0, /Bogen|Schild/.test(n) ? h - 1 : Math.min(h * 0.45, 2.5), 0];
    for (const y of [1.3, 3.3, 5.5]) for (const grad of [3, 63, 125, 183, 245, 305]) {
      const a = (grad * Math.PI) / 180;
      const { flimmert, wo } = blick(T, [Math.sin(a) * weit, y, Math.cos(a) * weit], ziel, Math.min(100, (360 / Math.PI) * Math.atan((r * 1.05) / weit)), 220);
      ok(flimmert <= 5, `${n}${geo === fern ? ' (Fernform)' : ''}: ${Math.round(flimmert)} Bildpunkte flimmern, zwei Flächen in derselben Ebene bei ${wo}`);
    }
  }
}

// Beim Einkauf (scenes/marktkauf.js) steht die Kamera einen halben Meter vor der Ware und gut einen vor dem Verkäufer. Beide
// waren für Vorbeifahrende gebaut: Die Kugeln im Regal waren Fünfecke, der Kopf hatte acht Ecken. knick: so viele Grad
// liegen an der Rückseite einer Kugel (Mitte, Radius r) höchstens zwischen zwei Ecken (vorn sitzt am Kopf das Gesicht)
function knick(dreiecke, [x, y, z], r) {
  const grad = dreiecke.flatMap((t) => t.slice(0, 3))
    .filter((p) => Math.abs(p[1] - y + 0.2 * r) < 0.45 * r && Math.hypot(p[0] - x, p[1] - y, p[2] - z) < 1.08 * r && Math.hypot(p[0] - x, p[2] - z) > 0.6 * r)
    .map((p) => ((Math.atan2(p[0] - x, p[2] - z) * 180) / Math.PI + 360) % 360).filter((a) => a > 75 && a < 285).sort((a, b) => a - b);
  return grad.length < 3 ? 360 : Math.max(...grad.slice(1).map((a, i) => a - grad[i]));
}
for (const n of xmas.filter((q) => q.startsWith('xmasSterne'))) {
  // (die erste Kugel auf dem Tresen und die erste im Regal)
  const [tresen, regal] = [knick(dreieckeVon(city.street.build(n)), [-1.125, 1.18, 1.08], 0.09), knick(dreieckeVon(city.street.build(n)), [-1.071, 1.44, -0.95], 0.1)];
  ok(tresen <= 26 && regal <= 46, `${n}: Die Kugeln haben alle ${tresen.toFixed(0)}° eine Ecke auf dem Tresen, alle ${regal.toFixed(0)}° im Regal`);
}
// Zweimal blickt die Kamera aus der Hütte hinaus, am Kopf dessen vorbei, der dort steht: Durch das, was auf dem Tresen steht
// und in der Luke hängt, sieht man auch von hinten und von oben nicht hindurch (alles vor der Dachrinne, die liegt darüber)
for (const n of xmas.filter((q) => HUETTE.test(q))) {
  const T = flaechen(city.street.geo(n)).filter((t) => t.p.every((q) => Math.abs(q[2]) < 1.44));
  const x = MK_STAND.x[n.replace('Warm', '')];
  const blicke = [-0.3, 0.3].map((wirt) => {
    const [g, [, y, z]] = [gegenschuss(wirt - x, 0.62), MK_SHOTS.gegen.pos];
    return [[x + g.x, y, z], [x + g.x + Math.sin(g.blick), y - 0.08, z + Math.cos(g.blick)]];
  });
  const { pos, look } = MK_SHOTS.adam;
  for (const [auge, ziel] of [...blicke, [[x + pos[0], pos[1], pos[2]], [x + look[0], look[1], look[2]]]]) {
    const { kern, wokern } = blick(T, auge, ziel, 75, 320);
    ok(kern < 100, `${n}: Von innen gesehen sind ${Math.round(kern)} Bildpunkte durchsichtig, bei ${wokern}`);
  }
}
// Im breiten Bild (16:9) blickt diese Kamera dem am Stand über die Schulter. Wer lange Haare hat, ist da 28 cm breit nach jeder
// Seite: Er füllt höchstens ein Drittel des Bilds (bis zum 31.12.2026 bis zu 45 %), und sie steht nicht in der Seitenwand
{
  const [HAAR, WAND, halb] = [0.28, 1.49, 0.62];
  const { pos: [, , z] } = MK_SHOTS.gegen;
  let [voll, aussen] = [0, 0];
  for (const x of Object.values(MK_STAND.x)) for (let wirt = -0.15; wirt <= 0.351; wirt += 0.05) {
    const g = gegenschuss(wirt - x, halb);
    const [dx, dz] = [wirt - x - g.x, MK_STAND.wirt - z];
    const [mitte, breit] = [Math.atan2(dx, dz) - g.blick, Math.asin(HAAR / Math.hypot(dx, dz))];
    const rand = (a) => Math.min(1, Math.max(0, 0.5 + (0.5 * Math.tan(Math.min(1.5, Math.max(-1.5, a)))) / Math.tan(halb)));
    voll = Math.max(voll, rand(mitte + breit) - rand(mitte - breit));
    aussen = Math.max(aussen, Math.abs(x + g.x));
  }
  ok(voll <= 0.34, `Gegenschuss: Der am Stand füllt ${Math.round(voll * 100)} % der Bildbreite`);
  ok(aussen <= WAND - 0.1, `Gegenschuss: Die Kamera steht ${aussen.toFixed(2)} m neben der Mitte, die Wand steht bei ${WAND} m`);
}
// (so nah zeichnet das Spiel die runde Form, leben.js NETZE; der Kopf ohne die Drehung, mit der er sich umsieht)
let ohren = 0;
for (let seed = 1; seed < 9; seed++) {
  const { w } = stelle('adventwirt', 'steht', { grad: 2, seed: seed * 7919 });
  const B = HA.gelenke(w.K, HA.ruhe(HA.neueHaltung()), HA.neueGelenke());
  const nr = GELENK.kopf * 12;
  const T = flaechenVon({ w, B: HA.anhang(w.K, HA.ruhe(HA.neueHaltung()), B) }, 2);
  const mitte = [B[nr + 9], B[nr + 10] + w.K.kopfY, B[nr + 11]];
  const kopf = knick(T.map((t) => t.p), mitte, w.K.hr);
  ok(kopf <= 26, `Verkäufer (Wurf ${w.seed}): Sein Kopf hat alle ${kopf.toFixed(0)}° eine Ecke`);
  // (am Ohr sieht die Kamera in der Hütte vorbei, eine Armlänge entfernt: von der Seite ringsum Ecken, wenn das Haar es nicht
  // verdeckt)
  const haut = T.filter((t) => t.fach === FACH.haut && t.gelenk === nr / 12).flatMap((t) => t.p.map((p) => p.map((v, k) => (v - mitte[k]) / w.K.hr))).filter((p) => p[0] > 1.03);
  if (!haut.length) continue;
  ohren++;
  const [y, z] = [1, 2].map((k) => (Math.max(...haut.map((p) => p[k])) + Math.min(...haut.map((p) => p[k]))) / 2);
  const grad = haut.map((p) => (Math.atan2(p[1] - y, p[2] - z) * 180) / Math.PI).sort((a, b) => a - b);
  const ohr = Math.max(grad[0] + 360 - grad.at(-1), ...grad.slice(1).map((a, i) => a - grad[i]));
  ok(ohr <= 45, `Verkäufer (Wurf ${w.seed}): Sein Ohr hat alle ${ohr.toFixed(0)}° eine Ecke`);
}
ok(ohren > 2, `Nur ${ohren} von 8 Verkäufern haben ein Ohr, das man sieht`);

// Gäste und Verkäufer aus 3,5 m rundum: Durch Schal, Mütze und Becher sieht man nicht hindurch. (Am Umschlag der Mütze und
// hinter dem Schal waren es bis zu 2,6 % der Figur. menschen-test prüft alle Arten, hier dazu jede Kleidung für den Markt.)
for (const [art, tuts] of Object.entries(ARTEN).filter(([a]) => a.startsWith('advent'))) for (const tut of tuts) for (const lod of [0, 2]) for (let k = 1; k < 4; k++) {
  const figur = stelle(art, tut, { grad: k * 3 - 4, seed: k * 7919 + tut.length, t: k * 1.9 });
  const T = flaechenVon(figur, lod);
  let offen = 0;
  for (const y of [0.9, 1.4, 2.6]) for (let grad = 3 + k * 15; grad < 360; grad += 45) {
    const a = (grad * Math.PI) / 180;
    const v = blick(T, [Math.sin(a) * 3.5, y, Math.cos(a) * 3.5], [0, figur.w.K.H / 2, 0], 32, 180);
    offen = Math.max(offen, v.kern / v.flaeche);
  }
  ok(offen < 0.008, `${art} (${tut}, Wurf ${figur.w.seed}, Form ${lod}): bis zu ${(offen * 100).toFixed(1)} % durchsichtig`);
}

// Auf den Schachteln am Tresen liegt das Herz aus Zuckerguss mitten im Rahmen. (Es war 5,5 cm verschoben, seine Spitze lag auf dem
// Rand. Auf dem Laptop gesehen, 2.1.2027)
{
  const teile = dreieckeVon(city.street.build('xmasLebkuchen')).map((t) => t.slice(0, 3));
  // (obenauf: waagerechte Dreiecke knapp über der obersten Lage, nach Schachteln getrennt)
  const oben = teile.filter((p) => p.every((q) => q[1] > MK_STAND.tresen + 0.1 && q[1] < MK_STAND.tresen + 0.24 && Math.abs(q[1] - p[0][1]) < 1e-4 && q[2] > 0.95 && q[2] < 1.5));
  const hoehe = (p) => Math.round(p[0][1] * 1e4) / 1e4;
  const schachteln = new Map();
  for (const d of oben) {
    const x = Math.round((d[0][0] + 1.04) / 0.52) * 0.52 - 1.04;
    const s = `${x.toFixed(2)}`;
    if (!schachteln.has(s)) schachteln.set(s, new Map());
    const e = schachteln.get(s);
    if (!e.has(hoehe(d))) e.set(hoehe(d), []);
    e.get(hoehe(d)).push(...d);
  }
  let herzen = 0;
  for (const [x, ebenen] of schachteln) {
    const [herz, rahmen] = [...ebenen].sort((a, b) => b[0] - a[0]).map(([, p]) => p);
    if (!rahmen) continue;
    const mitte = (l, k) => (Math.min(...l.map((q) => q[k])) + Math.max(...l.map((q) => q[k]))) / 2;
    herzen++;
    for (const k of [0, 2]) ok(Math.abs(mitte(herz, k) - mitte(rahmen, k)) < 0.01, `Lebkuchenschachtel bei ${x}: Das Herz liegt ${(Math.abs(mitte(herz, k) - mitte(rahmen, k)) * 100).toFixed(1)} cm neben der Mitte`);
  }
  ok(herzen === 5, `${herzen} Lebkuchenschachteln mit Herz gefunden statt 5`);
}

// --- 3. und 4. Jeder Platz -------------------------------------------------------------------------------------------
/** Was aus dem Ort dem Markt gewichen ist (nur das darf fehlen). */
const WEICHT = /^(stallFruit|stallFlowers|stallBakery|cafeSet|maypole)$/;
const gleich = (a, b) => a.name === b.name && a.x === b.x && a.y === b.y && a.z === b.z && a.ry === b.ry && a.tint === b.tint;
const abschnitt = (p, start) => {
  const len = townLen(p.pop);
  return start ? { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(len, 500), start: true, spotS: 0 } : { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
};
// Die Gäste, die um den Markt gehen, tragen wie die Gäste am Stand je nach Ort Mützen und Schals.
function besucher(plan) {
  const leben = lebenPlanen(plan, city.info, { uhr: 780 });
  let r;
  do r = leben.next(); while (!r.done);
  return r.value.leute.filter((w) => /^advent/.test(w.art)).map((w) => [w.art, w.x, w.u, w.tut]);
}
// so viel Höhe bleibt unter den Lichterketten frei: Laster und Busse sind höchstens gut 4 m hoch, die Kamera der
// Drohnensicht fliegt auf 3,3 m (main/kameras.js)
const FREI = 4.7;
let huetten = 0;
let lichter = 0;
const ohneKette = []; // Startorte, an denen voraus keine Platz hat
let gaeste = 0;
let geprueft = 0;
let geparkt = 0;
let amGasse = 0; // so oft liegt gleich hinter der Lücke eine Gasse oder Einfahrt
for (const key of orte) {
  const p = places.find((q) => q.key === key);
  // Hat der Ort ein Erlebnis mit eigenem Stand (Speyer: Glückskekse), dann ist der die erste Hütte: ohne Verkäufer, mit seinem eigenen Parkschild.
  // Vorher stand dort eine Markthütte, und die Szene spielte mitten darin: Kiste in der Luft, die Gäste hinter dem Tresen
  const eigen = LOKALE[ERLEBNIS_ORTE[key]] ?? null;
  const istHaus = (it) => HUETTE.test(it.name) || it.name === eigen?.name;
  for (const start of [false, true]) {
    const wo = `${key}${start ? ' (Startort)' : ''}`;
    const sec = abschnitt(p, start);
    // (ohne: weder Markt noch Laden; was außerhalb der Zeit dort steht, prüft platzladen-orte-test)
    const ohne = townPlan(city, sec, null);
    const mit = townPlan(city, sec, 'winter');
    ok(!ohne.markt && !ohne.items.some((it) => /^(xmas|advent|platz[A-Z])/.test(it.name)), `${wo}: ohne Markt steht dort trotzdem etwas`);
    const M = mit.markt;
    if (!M) {
      ok(false, `${wo}: kein Markt im Plan`);
      continue;
    }
    // Alles andere bleibt, wo es war. Laternen dürfen der Lücke oder der Sicht auf die Zeichen weichen.
    // Anfangs stand auch ein Alleebaum in der Lücke.
    const neu = mit.items.filter((it) => !ohne.items.some((q) => gleich(it, q)));
    const weg = ohne.items.filter((it) => !mit.items.some((q) => gleich(it, q)));
    const sq = mit.squares[0];
    const B = M.bucht;
    // Längs der Straße nur in halben Metern, nur bei verdecktem Zeichen. Jede Laterne
    // braucht ihr eigenes Gegenstück. Die bisherige Querbewegung wird unten getrennt geprüft.
    const laengs = [];
    for (const it of [...neu]) {
      if (!/^lamp/.test(it.name)) continue;
      const vorher = weg.find((q) => {
        const d = Math.abs(q.z - it.z);
        return d > 0 && d <= 3 && Number.isInteger(2 * d) && gleich({ ...it, z: q.z }, q);
      });
      if (!vorher) continue;
      const { parken, dach } = tafeln(mit);
      const auge = [STREET.lane + EYE.x, EYE.y, 30 - B.u0 + EYE.z];
      const frei = (mast) => {
        const maste = koerper({ items: [mast] }, (n) => city.info(n));
        return Math.min(messe(auge, parken, maste).frei, messe(auge, dach, maste).frei);
      };
      ok(frei(vorher) < 5 && frei(it) >= 5, `${wo}: Mast versetzt, ohne die Sicht auf die Zeichen zu klären`);
      ok(it.fp.thin.cz === it.z && it.fp.thin.cx === it.x, `${wo}: Laterne und ihre Standfläche sind auseinandergerückt`);
      laengs.push(it);
      neu.splice(neu.indexOf(it), 1);
      weg.splice(weg.indexOf(vorher), 1);
    }
    const gerueckt = (it) => weg.some((q) => q.name === it.name && q.z === it.z && q.x < BUCHT_RAND && -q.z > B.u0 - 0.5 && -q.z < B.u1 + 0.5 && Math.abs(it.x - BUCHT_RAND - 0.45) < 0.01);
    const umgezogen = neu.filter((it) => /^lamp/.test(it.name) && gerueckt(it));
    const inDerLuecke = (it) => city.info(it.name).kind === 'tree' && it.x > STREET.curbR - 0.5 && it.x < BUCHT_RAND + 0.2 && -it.z > B.u0 - 0.5 && -it.z < B.u1 + 0.5;
    const autos = neu.filter((it) => city.info(it.name).kind === 'car').sort((a, q) => q.z - a.z);
    for (const it of [...umgezogen, ...autos]) neu.splice(neu.indexOf(it), 1);
    for (const it of weg) ok(WEICHT.test(it.name) || umgezogen.some((q) => q.name === it.name && q.z === it.z) || inDerLuecke(it) || (city.info(it.name).kind === 'tree' && it.x > STREET.curbR + sq.d0 && it.x < STREET.curbR + sq.d1 && -it.z > sq.u0 && -it.z < sq.u1), `${wo}: ${it.name} fehlt`);
    ok(neu.every((it) => /^(xmas|advent)/.test(it.name) || (MARKT_ORTE[key].warm && city.info(it.name).kind === 'person') || (MARKT_ORTE[key].extra ?? []).includes(it.name) || it.name === eigen?.name || it.name === eigen?.schild), `${wo}: fremde Bausteine ${neu.map((it) => it.name)}`);
    ok(JSON.stringify(ohne.walkers) === JSON.stringify(mit.walkers), `${wo}: die Gehenden gehen andere Wege`);
    // was dazugehört
    const H = neu.filter(istHaus);
    const buden = H.filter((it) => HUETTE.test(it.name));
    ok(eigen ? M.huetten[0].name === eigen.name && buden.length === H.length - 1 && buden.length >= 3 : buden.length === H.length, `${wo}: die erste Hütte ist ${M.huetten[0]?.name}, ${buden.length} von ${H.length} sind vom Markt`);
    const wenige = MARKT_ORTE[key].huetten ?? 3;
    ok(M.baum && H.length >= wenige && H.length <= (MARKT_ORTE[key].huetten ?? 9) && H.length === M.huetten.length, `${wo}: Baum ${!!M.baum}, ${H.length} Hütten`);
    ok(buden.every((it) => it.name.endsWith('Warm') === !!MARKT_ORTE[key].warm), `${wo}: Schnee`);
    // im November derselbe Markt, nur ohne Schnee
    const ohneSchnee = (it) => (HUETTE.test(it.name) ? { ...it, name: it.name.replace(/(Warm)?$/, 'Warm') } : it);
    const november = townPlan(city, sec, 'herbst');
    const herbst = november.items;
    ok(herbst.length === mit.items.length && mit.items.every((it, i) => gleich(ohneSchnee(it), herbst[i])), `${wo}: im November steht ein anderer Markt`);
    if (key === 'Berlin' || MARKT_ORTE[key].warm) {
      const leute = besucher(mit);
      ok(!!leute.length === !MARKT_ORTE[key].warm, `${wo}: falsche Kleidung auf dem Weihnachtsmarkt`);
      ok(JSON.stringify(besucher(november)) === JSON.stringify(leute), `${wo}: andere Marktgäste ohne Schnee auf dem Dach`);
    }
    // das Schild hängt an seinen zwei Masten: Sie stehen gleich hinter der Tafel, keiner daneben
    const tafel = neu.filter((it) => it.name === marktOf(p).schild);
    const pfosten = neu.filter((it) => it.name === 'xmasMast');
    ok(tafel.length === 1 && pfosten.length === 2 && pfosten.every((m) => Math.abs(m.x - tafel[0].x) < city.info(tafel[0].name).w / 2 - 0.1 && tafel[0].z - m.z > 0.12 && tafel[0].z - m.z < 0.2), `${wo}: Schild an zwei Masten`);
    ok(buden.some((it) => it.ry === 0), `${wo}: keine Hütte schaut zum heranfahrenden Wagen`);
    const wirte = neu.filter((it) => it.name.startsWith('adventwirt'));
    ok(wirte.length === buden.length && buden.every((h) => wirte.some((w) => Math.hypot(w.x - h.x, w.z - h.z) < 0.8)), `${wo}: ${wirte.length} Verkäufer in ${buden.length} Hütten`);
    for (const name of MARKT_ORTE[key].extra ?? []) ok(neu.some((it) => it.name === name), `${wo}: ohne ${name}`);
    for (const it of neu.filter((q) => !STRASSE.test(q.name))) {
      const f = it.fp;
      ok(f.cx - f.hw > STREET.curbR + sq.d0 - 0.4 && f.cx + f.hw < STREET.curbR + sq.d1 + 0.4 && -f.cz > sq.u0 - 0.2 && -f.cz < sq.u1 + 0.2, `${wo}: ${it.name} steht nicht auf dem Platz`);
    }
    // die Lichterketten: zwei davor (am Startort fährt der Wagen erst am Platz los), eine dahinter, jede an zwei Masten
    const isl = mit.squares.find((q) => q.kind === 'island');
    const [u0, u1] = [Math.min(sq.u0, isl?.u0 ?? sq.u0), Math.max(sq.u1, isl?.u1 ?? sq.u1)];
    const ketten = neu.filter((it) => it.name === 'xmasBogen');
    const masten = neu.filter((it) => it.name === 'xmasLichtmast');
    ok(ketten.length === M.boegen.length && masten.length === 2 * ketten.length && M.boegen.length <= 5, `${wo}: ${ketten.length} Lichterketten, ${masten.length} Masten`);
    const voraus = M.boegen.some((u) => u > u1);
    ok(M.boegen.every((u) => u < u0 || u > u1) && (start || (voraus && M.boegen.filter((u) => u < u0).length >= 2)), `${wo}: Lichterketten bei ${M.boegen}, Platz ${u0.toFixed(0)} bis ${u1.toFixed(0)}`);
    if (start && !voraus) ohneKette.push(key);
    // (in der Allee einer Großstadt hält der Ortsplan ihnen Stellen frei: In Köln hing sonst nur eine davor, in Frankfurt hinter
    // dem Platz keine, zwischen den Kronen war kein Platz)
    if (mit.size === 'gross') ok(M.boegen.filter((u) => u < u0).length >= 2 && M.boegen.filter((u) => u > u1).length === 2, `${wo}: Lichterketten bei ${M.boegen.map((u) => u.toFixed(0))}, Platz ${u0.toFixed(0)} bis ${u1.toFixed(0)}`);
    const einfahrt = chargeOf(sec).drive;
    for (const k of ketten) {
      const hier = masten.filter((m) => m.z === k.z).sort((a, b) => a.x - b.x);
      ok(hier.length === 2 && Math.abs(hier[0].x - STREET.curbL + 0.45) < 0.01 && Math.abs(hier[1].x - STREET.curbR - 0.45) < 0.01, `${wo}: die Lichterkette bei ${(-k.z).toFixed(1)} hängt nicht an zwei Masten am Bordstein`);
      const h = huelleVon(gestellt(city, k));
      ok(h[2] >= FREI && Math.abs(h[0] - hier[0].x) < 0.25 && Math.abs(h[1] - hier[1].x) < 0.25, `${wo}: Lichterkette bei ${(-k.z).toFixed(1)}: ${h[2].toFixed(2)} m über der Straße, von ${h[0].toFixed(1)} bis ${h[1].toFixed(1)}`);
      ok(sec.s0 - k.z < einfahrt.s0 - 0.3 || sec.s0 - k.z > einfahrt.s1 + 0.3, `${wo}: ein Lichtmast steht in der Einfahrt des Ladeparks`);
      lichter++;
    }
    // die Parklücke: dort, wo Straße und Wagen sie auch erwarten (plan.js buchtOf), und immer frei
    const b = buchtOf(sec);
    ok(B && b && Math.abs(B.u0 + sec.s0 - b.s0) < 1e-9 && Math.abs(B.u1 + sec.s0 - b.s1) < 1e-9 && Math.abs(B.u0 - (sq.u0 + sq.u1) / 2 - BUCHT.ab) < 1e-9, `${wo}: Parklücke ${JSON.stringify(B)} im Ort, ${JSON.stringify(b)} auf der Straße`);
    const drin = mit.items.filter((it) => !BODEN.test(it.name) && it.fp.h > STREET.top + 0.05 && flachTrifft(aabb(it.fp.thin ?? it.fp), [STREET.curbR - 0.4, BUCHT_RAND, -B.u1, -B.u0]));
    ok(!drin.length, `${wo}: in der Parklücke steht ${drin.map((it) => it.name)}`);
    // die geparkten Autos davor und dahinter: gerade, mit der Nase voraus, auf dem Streifen hinter dem Bordstein. Hinter dem
    // Platz reichen sie höchstens 2,11 m weit: Dort geht, wer einen Hund an der Leine hat (in Magdeburg blieb er sonst stehen)
    const von = (it) => -it.z - city.info(it.name).d / 2;
    const bis = (it) => -it.z + city.info(it.name).d / 2;
    ok(autos.length === B.autos.length && B.autos.every((a) => autos.some((it) => it.name === a.name && Math.abs(von(it) - a.u0) < 1e-6 && Math.abs(bis(it) - a.u1) < 1e-6)), `${wo}: ${autos.length} neue Autos, im Plan des Markts ${B.autos.length}`);
    for (const it of autos) {
      const halb = city.info(it.name).w / 2;
      ok(it.ry === Math.PI && it.y === STREET.top && it.x - halb > STREET.curbR + 0.18 && it.x + halb < STREET.curbR + (bis(it) < sq.u1 ? STREET.strip : 2.11), `${wo}: ${it.name} bei ${(-it.z).toFixed(1)} parkt nicht auf dem Streifen (${(it.x - halb - STREET.curbR).toFixed(2)} bis ${(it.x + halb - STREET.curbR).toFixed(2)} m hinter dem Bordstein)`);
    }
    const davor = autos.filter((it) => von(it) < B.u0);
    ok(davor.length === (key === 'Gifhorn' ? 0 : 1) && davor.every((it) => B.u0 - bis(it) > 0.1 && B.u0 - bis(it) < 0.3), `${wo}: vor der Lücke ${davor.map((it) => `${it.name}, ${(B.u0 - bis(it)).toFixed(2)} m davor`)}`);
    // (mit denen, die dort ohnehin parken: wenigstens drei bis gut 30 m hinter der Lücke, und keine zwei zu dicht)
    const alle = mit.items.filter((it) => city.info(it.name).kind === 'car' && it.x > STREET.curbR && von(it) > B.u0 - 6 && von(it) < B.u1 + 32).sort((a, q) => q.z - a.z);
    ok(alle.length >= 3, `${wo}: nur ${alle.length} Autos parken am Markt`);
    for (const [i, it] of alle.slice(1).entries()) ok(von(it) - bis(alle[i]) > 0.24, `${wo}: ${it.name} steht ${(von(it) - bis(alle[i])).toFixed(2)} m hinter ${alle[i].name}`);
    const gassen = [...mit.items.filter((it) => it.name === 'gasse' && it.x > 0).map((it) => [-aabb(it.fp)[3], -aabb(it.fp)[2]]), [einfahrt.s0 - sec.s0, einfahrt.s1 - sec.s0]];
    for (const it of autos) ok(!gassen.some(([a, q]) => von(it) < q + 0.4 && bis(it) > a - 0.4), `${wo}: ${it.name} bei ${(-it.z).toFixed(1)} parkt vor einer Gasse oder Einfahrt`);
    amGasse += gassen.some(([a, q]) => a < B.u1 + 12 && q > B.u1) ? 1 : 0;
    // davor das Parkschild
    const anfang = davor.length ? von(davor[0]) : B.u0;
    const parken = neu.filter((it) => it.name === (eigen?.schild ?? marktOf(p).parken));
    ok(parken.length === 1 && parken[0].x - parken[0].fp.hw > STREET.curbR + 0.2 && parken[0].x + parken[0].fp.hw < BUCHT_RAND && anfang + parken[0].z > 0.3 && anfang + parken[0].z < 2.6, `${wo}: ${parken.length} Parkschilder, ${parken.map((it) => (anfang + it.z).toFixed(1))} m vor dem ersten Auto`);
    // die Hütte, an der Mini Adam einkauft: vorn frei, wo er auf seiner Kiste steht und wo die Kamera hinschaut
    const kauf = H.find((it) => it.x === M.huetten[0].x && it.z === M.huetten[0].z);
    ok(kauf.ry === 0 && !mit.items.some((it) => !BODEN.test(it.name) && it.fp.h > STREET.top + 0.3 && it !== kauf && Math.abs(it.fp.cx - kauf.x) < 0.9 + it.fp.hw && it.fp.cz - kauf.z > 1.4 && it.fp.cz - kauf.z < 3.6 + it.fp.hd && !(it.fp.thin && Math.abs(it.fp.thin.cx - kauf.x) > 1)), `${wo}: vor dem Tresen der ersten Hütte ist kein Platz`);
    // Mitleidskauf im Vorbeigehen: Neben dem Markt gibt es ihn zur Marktzeit nicht, dort kauft Mini Adam in der Szene ein
    // (Parklücke, tools/marktkauf-test.mjs). Wo der Wagen nach der Folge steht (überall im Fenster, in dem der Halt zählt)
    const laden = (plan, u) => StreamGags.prototype.shopAt.call({ g: { world: { town: () => ({ plan }) } } }, sec, u);
    const halt = start ? (sq.u0 + sq.u1) / 2 : sec.spotS - sec.s0 + STOP_AFTER_SPOT;
    for (const u of [halt - ZIEL_FENSTER.before, halt, halt + ZIEL_FENSTER.after]) {
      ok(laden(mit, u) === null, `${wo}: beim Halt ${u.toFixed(0)} liegt ${laden(mit, u)} neben dem Wagen`);
    }
    // … auch nicht kurz hinter der Lücke: Mancher rollt vorbei und will dann doch noch hinein (MITLEID.szene)
    for (const u of [B.u1 + 1, B.u1 + MITLEID.szene]) ok(laden(mit, u) === null, `${wo}: ${(u - B.u1).toFixed(0)} m hinter der Lücke kauft er nebenbei ein`);
    // (davor und dahinter wie außerhalb der Zeit)
    const dahinter = Math.max(sq.u1, B.u1 + MITLEID.szene) + 1;
    ok([sq.u0 - 1, dahinter].every((u) => laden(mit, u) === laden(ohne, u)) && H.every((h) => -h.z > M.u0 && -h.z < M.u1), `${wo}: der Markt reicht über seinen Platz hinaus`);
    // die Brunnen und die Fangruppe
    ok(JSON.stringify(ohne.fountains) === JSON.stringify(mit.fountains), `${wo}: andere Brunnen`);
    for (const f of mit.fountains) ok(sightBlockers(mit, f).length <= sightBlockers(ohne, f).length, `${wo}: ${sightBlockers(mit, f).map((it) => it.name)} vor dem Brunnen`);
    ok(!fanSpot(ohne, city.fanExt()) || fanSpot(mit, city.fanExt()), `${wo}: kein Platz mehr für die Fangruppe`);
    // nichts steckt ineinander
    const feste = [...neu.filter((it) => /^xmas/.test(it.name) || it.name === eigen?.name || it.name === eigen?.schild || (MARKT_ORTE[key].extra ?? []).includes(it.name)), ...autos, ...laengs];
    const rest = mit.items.filter((it) => !BODEN.test(it.name) && !it.fern);
    for (const [i, it] of feste.entries()) {
      const A = gestellt(city, it);
      const h = huelleVon(A);
      for (const q of rest) {
        const j = feste.indexOf(q);
        if (q === it || (j >= 0 && j < i) || wirte.includes(q)) continue;
        if (STRASSE.test(it.name) && STRASSE.test(q.name) && it.z === q.z) continue; // (die Kette hängt an ihren Masten)
        const r = Math.hypot(q.fp.hw, q.fp.hd) + 2.5;
        if (q.fp.cx + r < h[0] || q.fp.cx - r > h[1] || q.fp.cz + r < h[4] || q.fp.cz - r > h[5]) continue;
        const n = schnitte(A, gestellt(city, q));
        geprueft++;
        ok(n === 0, `${wo}: ${it.name} (${(it.x - STREET.curbR).toFixed(1)}, ${(-it.z).toFixed(1)}) steckt in ${q.name} (${(q.x - STREET.curbR).toFixed(1)}, ${(-q.z).toFixed(1)}), ${n} Dreiecke`);
      }
    }
    huetten += H.length;
    geparkt += autos.length;
    gaeste += neu.filter((it) => city.info(it.name).pose && !wirte.includes(it)).length;
  }
}
ok(amGasse > 0, 'an keinem Markt liegt gleich hinter der Lücke eine Gasse: Die Prüfung dazu sagt nichts');
ok(ohneKette.length <= 1, `Startorte ohne Lichterkette voraus: ${ohneKette}`);
// das Maß, mit dem der Plan der Fangruppe Platz lässt, umschließt die gebaute Gruppe
ok(city.fanExt().every((v, i) => (i % 2 ? FAN_RAUM[i] >= v : FAN_RAUM[i] <= v)), `Fangruppe ${city.fanExt()} größer als FAN_RAUM ${FAN_RAUM}`);

// --- 6. Das Spiel stellt die Marktzeit ein ---------------------------------------------------------------------------
{
  const p = places.find((q) => q.key === 'Fulda');
  for (const an of ['', 'herbst', 'winter']) {
    const gebaut = [];
    const T = Object.create(Towns.prototype);
    T.marktzeit = an;
    T.raten = new Raten();
    // eslint-disable-next-line require-yield -- (gebaut wird hier nichts)
    T.kit = { ...city, *ortsBau(plan) {
      gebaut.push(plan);
      return { userData: {}, position: { set() {} }, rotation: {}, traverse() {}, updateMatrix() {} };
    } };
    try {
      T.lay({ sec: abschnitt(p, false) }, true);
    } catch {
      // (was nach dem Bau des Orts kommt, braucht die ganze Welt; hier zählt nur sein Plan)
    }
    // (außerhalb der Zeit steht dort ein Laden, platzladen-orte-test)
    const da = gebaut[0]?.markt;
    ok(gebaut.length === 1 && da && !!da.laden === !an && (!an || da.huetten.every((h) => h.name.endsWith('Warm') === (an === 'herbst'))), `Towns.marktzeit „${an}“: Plan ${gebaut.length ? (da ? (da.laden ?? 'mit Markt') : 'ohne beides') : 'fehlt'}`);
  }
  const fahrt = readFileSync(new URL('../src/main/fahrt.js', import.meta.url), 'utf8');
  const start = fahrt.slice(fahrt.indexOf('export function xxlStart'));
  const stelle = start.indexOf('xxl.towns.marktzeit = marktzeit(');
  ok(stelle > 0 && stelle < start.indexOf('xxl.reset('), 'xxlStart (main/fahrt.js) stellt die Marktzeit nicht vor dem Bau der Orte ein');
}

// --- 7. Der Chat am Markt --------------------------------------------------------------------------------------------
{
  const { makeStream } = await import('./stream-sim.mjs');
  const { CHAT, GAGS } = await import('../src/data.js');
  const { ORT_CHAT, LAND_CHAT } = await import('../src/data-orte-chat.js');
  const { FACTS, MARKT_NAH, ORTSGEDAECHTNIS } = await import('../src/game/parts/ereignisse.js');
  const { untag } = await import('../src/game/parts/stream.js');
  const { kern } = await import('../src/game/durchsagen.js');
  const { nichtsNeues } = await import('../src/game/erzaehlt.js');
  // der Vorrat: jeder Markt hat etwas zu erzählen, keine Zeile steht zweimal da, keine ist zu lang
  const eigen = [...Object.values(MARKT_CHAT).flat(), ...MARKT_CHAT_ALLE, ...MARKT_KAUF];
  ok(Object.keys(MARKT_CHAT).every((k) => MARKT_ORTE[k]), 'MARKT_CHAT nennt einen Ort ohne Weihnachtsmarkt');
  // Der Wagen fährt am Markt vorbei: Keine Zeile macht daraus einen Witz („Mini Adam fährt“ heißt nur: Kinderpunsch)
  for (const l of [...eigen, ...orte.flatMap((k) => marktChat(k))]) ok(!/Tesla|Vollgas|rast\b|rasen\b|Fast Lane|Slalom|brems|überfahr|umfahr|mitten durch/i.test(l), `Autofahren am Weihnachtsmarkt: ${l}`);
  // In vier Städten auch kein harmloses „fahren“. Dort kommen genauso die Zeilen für alle Märkte und alles, was bei einem
  // Einkauf gesagt und geschrieben wird
  const FAHREN = /\bfahr|gefahren|\bAuto|Kilometer|Parkplatz/i;
  for (const key of LEISE) for (const l of marktChat(key)) ok(!FAHREN.test(l), `Vom Fahren auf dem Weihnachtsmarkt in ${key}: ${l}`);
  const einkauf = [...EINKAEUFE.filter((e) => e.laden === 'weihnachtsmarkt').map((e) => e.c), ...Object.values(MARKT_SZENE).flatMap((s) => [...s.rede.map(([, satz]) => satz), s.dazu])];
  ok(einkauf.length > 60, `nur ${einkauf.length} Sätze zu den Einkäufen`);
  const ruhig = Object.values(MARKT_STUDIO.ruhig).flat();
  for (const l of [...MARKT_CHAT_ALLE, ...MARKT_KAUF, ...MARKT_STUDIO.vorn, ...ruhig, ...einkauf, ...['vor', 'ruf', 'chat'].flatMap((k) => GAGS.mitleid[k])]) ok(!FAHREN.test(l), `Vom Fahren auf jedem Weihnachtsmarkt: ${l}`);
  // Auch „Ab in die Lücke!“ ruft das Sprachstudio dort nicht. Es sagt nur, wo man anhält
  ok(orte.filter((key) => MARKT_ORTE[key].ruhig).sort().join() === [...LEISE].sort().join(), `ruhig ist es in ${orte.filter((key) => MARKT_ORTE[key].ruhig)}`);
  for (const l of ruhig) ok(!/\b(lenk|rein|hinein|ab in|los|mut)\b|!/i.test(l), `zu laut für ${LEISE}: ${l}`);
  for (const key of orte) ok(marktChat(key).length > 0, `${key}: zum Weihnachtsmarkt fällt dem Chat nichts ein`);
  const andere = new Set([CHAT, ORT_CHAT, LAND_CHAT].flatMap((t) => Object.values(t).filter(Array.isArray).flat()).filter((l) => typeof l === 'string').map(untag));
  ok(new Set(eigen.map(untag)).size === eigen.length && !eigen.some((l) => andere.has(untag(l))), 'eine Zeile vom Weihnachtsmarkt steht zweimal im Chat');
  for (const l of eigen) {
    ok([...untag(l)].length <= 95, `zu lang (${[...untag(l)].length}): ${l}`);
    ok(l === untag(l) || l.slice(1, l.indexOf(']')).split(' ').every((k) => k in FACTS), `unbekanntes Stichwort: ${l}`);
  }
  // im Spiel: der Wagen steht weg Meter vor der Mitte des Platzes
  const g = makeStream({ seed: 3, endless: true }).game;
  const advent = g.streamT;
  ok(marktzeit(advent), 'die Uhr der Prüfstände steht nicht in der Marktzeit');
  const lage = (key, weg, t = advent) => {
    const i = places.findIndex((p) => p.key === key);
    const section = { kind: 'stadt', place: i, s0: 0, s1: 1200, spotS: 700 };
    g.streamT = t;
    g.navi.target = null;
    g.world.trip = () => ({ section, s: section.spotS - weg, country: places[i].cc });
  };
  /** Die Zeilen, die der Chat dort in n Anläufen schreibt, zwischen zweien liegt mehr als seine längste Pause. */
  const schreibt = (n) => Array.from({ length: n }, () => {
    g.t += ORTSGEDAECHTNIS.ziel[1] + 1;
    return g.ortChat();
  }).filter(Boolean);
  const nurHier = new Set(eigen.map(untag));
  ok(MARKT_KAUF.length >= 5 && MARKT_KAUF.every((l) => l === untag(l)), 'zum Mitleidskauf am Markt sagt der Chat zu wenig');
  for (const key of orte) {
    const vomOrt = marktChat(key).map(untag);
    lage(key, MARKT_NAH.vor - 5);
    g.ortReset();
    // (eben erst hat er sich an etwas anderes erinnert: Die erste Zeile vom Markt wartet nicht auf das Ende der Pause)
    g.ortChatT = g.t + 30;
    const erste = g.ortChat();
    ok(vomOrt.includes(erste), `${key}: am Weihnachtsmarkt schreibt der Chat zuerst „${erste}“`);
    ok(g.ortChat() === '', `${key}: zwei Zeilen ohne Pause`);
    const alle = [erste, ...schreibt(80)];
    // (oder sie wartet auf einen anderen Stream: Was sie erzählt, stand gerade schon da, erzaehlt.js)
    const immer = marktChat(key).filter((l) => l === untag(l));
    const nie = immer.filter((l) => !alle.includes(l) && !alle.some((a) => nichtsNeues(kern(l, key), kern(a, key))));
    ok(!nie.length, `${key}: ${nie} kommt nie`);
    ok(alle.filter((l) => MARKT_CHAT_ALLE.includes(l)).length === MARKT_CHAT_ALLE.length && new Set(alle).size === alle.length, `${key}: die Zeilen für alle Märkte fehlen, oder eine kommt zweimal`);
    // davor, dahinter und außerhalb der Zeit: keine davon
    for (const [wo, weg, t] of [['davor', MARKT_NAH.vor + 5], ['dahinter', -MARKT_NAH.nach - 5], ['im Oktober', 50, Date.UTC(2026, 9, 20)], ['Ende Januar', 50, Date.UTC(2027, 0, 25)]]) {
      lage(key, weg, t);
      g.ortReset();
      const falsch = schreibt(30).filter((l) => nurHier.has(l));
      ok(!falsch.length, `${key}, ${wo}: ${falsch}`);
    }
  }
  // ein Ort ohne Weihnachtsmarkt
  lage('Würzburg', 20);
  g.ortReset();
  ok(!schreibt(40).some((l) => nurHier.has(l)), 'in Würzburg erzählt der Chat vom Weihnachtsmarkt');
}

if (failed) {
  console.log(`weihnachtsmarkt-test: ${failed} Fehler`);
  process.exit(1);
}
console.log(`Weihnachtsmarkt: ${orte.length} Orte, je als Durchfahrt und Startort: ${huetten} Hütten, ${gaeste} Gäste, ${lichter} Lichterketten, ${geparkt} geparkte Autos (${amGasse}-mal liegt gleich hinter der Lücke eine Gasse oder Einfahrt), ${geprueft} Paare auf Schnitte geprüft; ${Object.values(MARKT_CHAT).flat().length + MARKT_CHAT_ALLE.length} eigene Chatzeilen`);
