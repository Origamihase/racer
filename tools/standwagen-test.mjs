// Stehende Fahrzeuge der Orte (src/world/kit/standwagen.js) und wer am Straßenrand parkt (parkreihe.js), ohne Grafik:
// node tools/standwagen-test.mjs
//
// Der Eigentümer am 23.12.2026: „Parkende Wagen sollen bitte auch verschöndert werden.“ Seither stehen dort die Wagen des
// Verkehrs, alle zusammen in wenigen Netzen, und jeder zeigt die Form für seinen Abstand.
//   1. Formen: dieselben Netze wie im Verkehr, in wahrer Größe, auf dem Boden. Niemand sitzt darin (die Lichter prüfen
//      testlauf4-test und nachtlicht-test, das Blech autobau-test).
//   2. Zeichnen, auf einer Fahrt durch ganze Orte und Terminals, vorwärts, mit einem Schnitt und aus der Drohne: Jeder
//      Durchgang (Hauptbild, Rückspiegel, Seitenfenster, Foto) zeigt jeden Wagen, den er sehen kann, genau einmal in einer
//      einzigen Form; nah höchstens acht, und das sind die nächsten. Zwischen zwei Durchgängen steht jeder genau einmal da.
//      Gelesen wird, was auf der Grafikkarte liegt (nachgebaut: nur die angemeldeten Stücke des Index kommen an).
//      Kein Wagen wechselt hin und her: im Vorbeifahren höchstens viermal, im Stand mit wackelnder Kamera gar nicht.
//   3. Lack und Aufschriften: jeder in seiner Farbe, jedes Kennzeichen und jeder Aufkleber in seinem Feld des Blatts, richtig
//      herum und vor dem Blech; kein Kennzeichen zweimal in einem Ort, solange es noch andere gibt.
//   4. Schatten: In beide Schattenkarten der Sonne kommt jeder Wagen einmal, nur seine Hülle, in die nahe nur, wer in ihren
//      Kasten reicht. Auf jedes Netz fällt Schatten (ohne ihn leuchteten die Wagen im Schatten der Häuser).
//   5. Kosten: Dreiecke je Bild, Ecken je Wagen, Netze je Ort; kein Wurf aus der Zufallsfolge des Spiels, weder beim Bau noch
//      beim Fahren. Das Muster für das Vorwärmen hat dieselben Materialien (sonst übersetzt die Grafikkarte sie im ersten Ort).
//   6. Wer wo steht, in allen Orten: zwischen Bordstein und Gehweg, keiner in einem anderen oder in etwas drin (auch nicht in
//      den Pollern vor dem Platz, das war in gut 30 Orten so), viele Typen und eine bunte Reihe: Keiner sieht einem der beiden
//      vor ihm ähnlich. Kein Lieferwagen vor einem Wahrzeichen, das Surfbrett nur an der Küste. Im Ort steht jeder Wagen des
//      Plans, auch der eines Wahrzeichens.
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { W, CURVE_FUSS } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { STAND, standForm, standMuster, standwagen } = await import('../src/world/kit/standwagen.js');
const { FAR_LAYER } = await import('../src/world/farshadow.js');
const { SPALTEN, STAND_MAX, TEIL, paletteLesen, standMaterial } = await import('../src/models/fernform.js');
const { CAR_TYPES } = await import('../src/models/autotypen.js');
const { lkwNetz, pkwNetz } = await import('../src/models/autobau.js');
const { folien } = await import('../src/models/aufschriften.js');
const { AUFKLEBER, KENNZEICHEN, TRANSPORTER, WOHNMOBILE } = await import('../src/data-aufschriften.js');
const { aehnlich } = await import('../src/world/kit/parkreihe.js');
const { profileOf } = await import('../src/world/kit/ortsprofil.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { amStueck } = await import('../src/util.js');
const { massVon, strahl, wagenFlaechen } = await import('./lib/stehwagen.mjs');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 40) console.error('  FEHLER: ' + msg);
};
// NUR=2,6 lässt nur diese Teile laufen
const NUR = process.env.NUR?.split(',');
const teil = (n) => !NUR || NUR.includes(String(n));
const t0 = Date.now();
const zeit = () => ((Date.now() - t0) / 1000).toFixed(1) + ' s';

const TYPEN = [...Object.keys(CAR_TYPES), 'lkw'];
const LEUTE = ['jacke', 'gesicht', 'haare', 'garn', 'lichtpunkt', 'stoff', 'augenrand', 'wange', 'naht'].flatMap((f) => [f, f + '2']);
const city = createCityKit(W);
const netzVon = (typ) => (typ === 'lkw' ? lkwNetz() : pkwNetz(typ, CAR_TYPES[typ]));

// --- 1. Formen -----------------------------------------------------------------------------------------------------------
/** Hat das Dreieck ab Stelle t des Index I drei verschiedene Ecken? (Ein ausgeschalteter Wagen besteht aus Punkten.) */
const echt = (I, t) => I[t] !== I[t + 1] && I[t] !== I[t + 2] && I[t + 1] !== I[t + 2];
const dreiecke = (I, passt = () => true) => {
  let n = 0;
  for (let t = 0; t < I.length; t += 3) if (echt(I, t) && passt(I[t])) n++;
  return n;
};
/** Dreiecke je Form eines Typs. */
const ZAHL = Object.fromEntries(TYPEN.map((typ) => [typ, Object.fromEntries(['nah', 'mitte', 'fern', 'huelle'].map((form) => {
  const f = standForm(typ, form);
  return [form, dreiecke(f.isBufferGeometry ? f.index.array : f.I)];
}))]));
if (teil(1)) {
  for (const typ of TYPEN) {
    const netz = netzVon(typ);
    const { L, half, H } = massVon(typ);
    const nah = standForm(typ, 'nah');
    ok(['position', 'normal', 'uv', 'lage'].every((a) => nah.attributes[a] === netz.geo.attributes[a]), `${typ}: Der nahe Wagen teilt seine Ecken nicht mit dem Verkehr (doppelt auf der Grafikkarte)`);
    ok(!nah.userData.merged, `${typ}: Die nahe Form gehört allen Orten, ginge aber mit dem ersten verloren`);
    for (const [form, vom] of [['nah', netz.geo], ['mitte', netz.mitte], ['fern', netz.fern]]) {
      const T = wagenFlaechen(typ, form);
      const leute = T.filter((t) => LEUTE.includes(t.teil)).length;
      ok(!leute, `${typ} (${form}): ${leute} Dreiecke gehören jemandem, der im geparkten Wagen sitzt`);
      // sonst fehlt nichts: Der Wagen im Verkehr hat genau die Leute mehr
      const { index: { array }, attributes: { uv } } = vom;
      const mit = dreiecke(array, (v) => LEUTE.some((n) => TEIL[n] === Math.floor(uv.getX(v) * SPALTEN)));
      ok(ZAHL[typ][form] === dreiecke(array) - mit, `${typ} (${form}): ${ZAHL[typ][form]} Dreiecke, im Verkehr ${dreiecke(array)}, davon ${mit} Leute`);
      const [lo, hi] = [Math.min, Math.max].map((f, i) => [0, 1, 2].map((k) => T.reduce((m, t) => f(m, t.p[0][k], t.p[1][k], t.p[2][k]), i ? -9 : 9)));
      ok(Math.abs(hi[2] - lo[2] - L) < 0.15 && hi[0] >= half - 0.02 && hi[0] < half + 0.3 && Math.abs(hi[1] - H) < 0.35 && Math.abs(lo[1]) < 0.012,
        `${typ} (${form}): ${(hi[2] - lo[2]).toFixed(2)} m lang, bis ${hi[0].toFixed(2)} m neben der Mitte, von ${lo[1].toFixed(3)} bis ${hi[1].toFixed(2)} m hoch statt ${L} × ${half} × ${H}`);
    }
    ok(ZAHL[typ].nah > 3 * ZAHL[typ].mitte && ZAHL[typ].mitte > 2 * ZAHL[typ].fern && ZAHL[typ].huelle < ZAHL[typ].fern, `${typ}: Dreiecke ${Object.values(ZAHL[typ])}`);
  }
  console.log(`1. Formen: ${TYPEN.map((t) => `${t} ${Object.values(ZAHL[t]).join('/')}`).join(', ')} Dreiecke (nah/Mitte/fern/Hülle), ${zeit()}`);
}

// --- Orte, wie das Spiel sie plant ---------------------------------------------------------------------------------------
const planVon = (name) => {
  const p = places.find((q) => q.name === name);
  const len = townLen(p.pop);
  return townPlan(city, { kind: 'stadt', profile: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6), link: {} });
};
/** Die Fahrzeuge eines Plans im Rahmen des Orts (Front −z), aus den Angaben seiner Bausteine. */
const wagenVon = (plan) => plan.items.filter((it) => !it.external).flatMap((it) => {
  const info = city.info(it.name);
  const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
  return (info.wagen ?? []).map((w) => ({ ...w, x: it.x + w.x * c + w.z * s, y: it.y + w.y, z: it.z - w.x * s + w.z * c, ry: it.ry + w.ry, farbe: w.farbe ?? it.tint ?? info.tints[0] }));
});
/** Zufallszahlen des Spiels, die fn zieht. */
function wuerfe(fn) {
  const echt = Math.random;
  let n = 0;
  Math.random = () => (n++, echt());
  try {
    fn();
  } finally {
    Math.random = echt;
  }
  return n;
}

// --- 2. Zeichnen ---------------------------------------------------------------------------------------------------------
/** Kamera wie im Spiel: rowLod sagt, welcher Durchgang sie benutzt (main/bild.js). */
function kamera(rowLod, fov = 60) {
  const k = new THREE.PerspectiveCamera(fov, 16 / 9, 0.25, 2000);
  if (rowLod) k.userData.rowLod = rowLod;
  k.matrixAutoUpdate = false;
  return k;
}
/** k an die Stelle (x, u) mit Blick längs (rx, ru): u wächst mit der Fahrt, die Welt läuft nach −z. */
function richte(k, x, u, rx, ru, y = 1.2) {
  k.matrixWorld.lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(rx, 0, -ru), new THREE.Vector3(0, 1, 0));
  k.matrixWorld.setPosition(x, y, -u);
}
/** Was auf der Grafikkarte liegt: beim ersten Mal kommt ein Feld ganz an, danach nur seine angemeldeten Stücke. */
class Karte {
  constructor() {
    this.da = new Map();
    this.bytes = 0;
  }

  lade(attr) {
    let k = this.da.get(attr);
    if (!k) {
      this.da.set(attr, (k = { array: attr.array.slice(), version: attr.version }));
      return k.array;
    }
    if (k.version === attr.version) return k.array;
    const R = attr.updateRanges.length ? attr.updateRanges : [{ start: 0, count: attr.array.length }];
    for (const { start, count } of R) {
      k.array.set(attr.array.subarray(start, start + count), start);
      this.bytes += count * attr.array.BYTES_PER_ELEMENT;
    }
    attr.clearUpdateRanges();
    k.version = attr.version;
    return k.array;
  }
}
/** Je Netz die Nummer des Wagens, zu dem eine Ecke gehört (aus dem Fuß, den der Shader beim Biegen der Welt nimmt). */
const wem = new Map();
function besitzer(mesh, ws) {
  let B = wem.get(mesh);
  if (B) return B;
  const F = mesh.geometry.attributes.cwFussA;
  B = new Int32Array(F.count);
  let i = 0;
  const an = (n, v) => Math.hypot(ws[n].x - (F.getX(v) - CURVE_FUSS), ws[n].z - F.getY(v)) < 0.02;
  for (let v = 0; v < F.count; v++) {
    if (!an(i, v)) i = ws.findIndex((_, n) => an(n, v));
    if (i < 0) throw new Error(`${mesh.name}: Ecke ${v} gehört zu keinem Wagen`);
    B[v] = i;
  }
  wem.set(mesh, B);
  return B;
}
const FORMNETZE = new Set(['Stehende Wagen', 'Stehende Wagen im Spiegel', 'Stehende Wagen fern', 'Stehender Wagen']);
/**
 * Was ein Durchgang mit der Kamera k zeichnet, je Wagen: { formen: Dreiecke je Netz, schrift, schatten }, dazu alle (Summe
 * der Dreiecke) und aufrufe. licht: Kamera der nahen Schattenkarte (dann rechnet three.js nur mit den Werfern).
 */
function zeichne({ gruppe, ws, karte }, k, licht = null) {
  const je = ws.map(() => ({ formen: [], schrift: 0, schatten: 0 }));
  const summe = { je, alle: 0, aufrufe: 0 };
  for (const m of gruppe.children) {
    if (!m.visible || !m.layers.test(k ? k.layers : new THREE.Layers()) || (licht && !m.castShadow)) continue;
    if (licht) m.onBeforeShadow(null, m, k, licht, m.geometry, m.material, null);
    else if (k) m.onBeforeRender(null, null, k, m.geometry, m.material, null);
    const { start, count } = m.geometry.drawRange;
    if (count > 0) {
      const I = karte.lade(m.geometry.index);
      const B = m.name === 'Stehender Wagen' ? null : besitzer(m, ws);
      const eigen = B ? -1 : ws.findIndex((w) => Math.hypot(w.x - m.position.x, w.z - m.position.z) < 0.01);
      const zahl = new Map();
      const ende = Math.min(I.length, start + count);
      for (let t = start; t < ende; t += 3) {
        if (!echt(I, t)) continue;
        const wer = B ? B[I[t]] : eigen;
        zahl.set(wer, (zahl.get(wer) ?? 0) + 1);
      }
      for (const [wer, n] of zahl) {
        if (FORMNETZE.has(m.name)) je[wer].formen.push(n);
        else if (m.name === 'Kennzeichen stehender Wagen') je[wer].schrift += n;
        else je[wer].schatten += n;
        summe.alle += n;
      }
      summe.aufrufe++;
    }
    if (licht) m.onAfterShadow(null, m, k, licht, m.geometry, m.material, null);
    else if (k) m.onAfterRender(null, null, k, m.geometry, m.material, null);
  }
  return summe;
}
/** Kamera der Sonnenkarte (world/sky.js SHADOW: 176 m längs, 96 m quer), Sonne hoch grad über dem Horizont in Richtung az. */
function sonne(grad, az) {
  const k = new THREE.OrthographicCamera(-48, 48, 88, -88, 1, 400);
  const [h, a] = [grad, az].map((v) => (v * Math.PI) / 180);
  k.up.set(0, 0, -1);
  k.position.set(Math.cos(h) * Math.sin(a), Math.sin(h), Math.cos(h) * Math.cos(a)).multiplyScalar(200);
  k.lookAt(0, 0, 0);
  k.updateMatrixWorld();
  return k;
}
const SPIEGEL = kamera('spiegel');
const SEITE = kamera('seite');
const FOTO = kamera(null);
const WEIT = kamera('weit');
WEIT.layers.set(FAR_LAYER);

/** Ein Ort mit fertig gebauten Wagen: { name, gruppe, ws, karte, len }. */
function baue(name, plan) {
  const liste = wagenVon(plan);
  const g = standwagen(liste, { ort: name, carU: 0 });
  const gezogen = wuerfe(() => {
    amStueck(g.fern());
    amStueck(g.nah());
  });
  ok(!gezogen, `${name}: Der Bau der stehenden Wagen zieht ${gezogen} Zahlen aus der Zufallsfolge des Spiels`);
  return { name, gruppe: g.group, ws: g.group.userData.wagen, karte: new Karte(), len: plan.len, liste };
}
const terminal = (art, label) => city.planTerminal({ art, label, to: 'Prüfstadt', arrival: false, len: 220, seed: 5 });
const ORTE = teil(2) || teil(3) || teil(4) || teil(5) ? [baue('Hanau', planVon('Hanau')), baue('Miami', planVon('Miami')), baue('Gifhorn', planVon('Gifhorn')), baue('Autozug', terminal('zug', 'Autozug')), baue('Fähre', terminal('faehre', 'Fähre'))] : [];
const kosten = {};

if (teil(2)) {
  let bilder = 0;
  for (const ort of ORTE) {
    const { name, gruppe, ws, karte, len, liste } = ort;
    ok(ws.length === liste.length && ws.length > 20, `${name}: ${ws.length} Wagen statt ${liste.length}`);
    const wer = (i) => `${ws[i].typ} bei u ${ws[i].u.toFixed(0)}`;
    const k = kamera(null);
    const a = { x: 0, u: 0, rx: 0, ru: 1, kamera: k };
    const mitte = ws.reduce((s, w) => s + w.x, 0) / ws.length;
    for (const sicht of ['cockpit', 'drohne', 'schnitt']) {
      const wechsel = new Int32Array(ws.length);
      const zuletzt = new Int8Array(ws.length).fill(-1);
      const schritt = sicht === 'cockpit' ? 0.5 : 3;
      let bild = 0;
      for (let u = -60; u < len + 40; u += schritt, bild++) {
        // (im Terminal fährt niemand mitten durch die Reihen: Dort steht das Auge neben ihnen, an der Fahrbahn)
        const seite = Math.abs(mitte - STREET.eye) > 12 ? STREET.eye : sicht === 'cockpit' ? STREET.eye : STREET.lane;
        a.x = seite;
        a.u = sicht === 'schnitt' ? len - u : u;
        const lenk = sicht === 'cockpit' ? 0.1 * Math.sin(u / 35) : sicht === 'schnitt' && bild % 7 > 3 ? 2.4 : 0;
        [a.rx, a.ru] = [Math.sin(lenk), Math.cos(lenk)];
        richte(k, a.x, a.u, a.rx, a.ru);
        const gezogen = wuerfe(() => gruppe.userData.update(0, u, a));
        ok(!gezogen, `${name}: Ein Bild zieht ${gezogen} Zahlen aus der Zufallsfolge des Spiels`);
        const wo = `${name}, ${sicht} bei ${a.u.toFixed(1)} m`;
        // Welche Form gehört wem? Aus dem Abstand gerechnet, im Übergang sind beide recht
        const d = ws.map((w) => Math.hypot(w.x - a.x, w.u - a.u));
        const vorn = ws.map((w) => (w.x - a.x) * a.rx + (w.u - a.u) * a.ru);
        const nahe = ws.map((_, i) => i).filter((i) => vorn[i] > -STAND.hinten && d[i] < STAND.nah * 0.94);
        for (const [i, w] of ws.entries()) {
          if (zuletzt[i] >= 0 && zuletzt[i] !== w.stufe) wechsel[i]++;
          zuletzt[i] = w.stufe;
          const weit = vorn[i] < -STAND.hinten ? STAND.spiegel : STAND.mittel;
          if (d[i] > weit * 1.061) ok(w.stufe === 2, `${wo}: ${wer(i)} zeigt in ${d[i].toFixed(0)} m Form ${w.stufe}`);
          else if (d[i] < weit * 0.939) ok(w.stufe < 2, `${wo}: ${wer(i)} zeigt schon in ${d[i].toFixed(0)} m die Fernform`);
          if (w.stufe === 0) ok(d[i] < STAND.nah * 1.061 && vorn[i] > -STAND.hinten, `${wo}: ${wer(i)} zeigt in ${d[i].toFixed(0)} m die volle Form`);
        }
        const voll = ws.filter((w) => w.stufe === 0).length;
        ok(voll <= STAND.plaetze && voll >= Math.min(STAND.plaetze, nahe.length), `${wo}: ${voll} Wagen in voller Form, ${nahe.length} stehen nah`);
        if (nahe.length > STAND.plaetze) {
          const [weitester, naechster] = [Math.max(...ws.map((w, i) => (w.stufe === 0 ? d[i] : 0))), Math.min(...nahe.map((i) => (ws[i].stufe === 0 ? Infinity : d[i])))];
          ok(naechster > weitester * 0.8, `${wo}: Ein Wagen in ${naechster.toFixed(1)} m bekommt keine volle Form, einer in ${weitester.toFixed(1)} m hat sie`);
        }
        if (sicht === 'cockpit' && bild % 5) continue;
        bilder++;
        richte(SPIEGEL, a.x, a.u, -a.rx, -a.ru);
        richte(SEITE, a.x, a.u, -a.ru, a.rx);
        richte(FOTO, a.x + 6, a.u + 30, a.rx, -a.ru);
        const geladen = karte.bytes;
        // Jeder Durchgang: wen er sehen kann, genau einmal, in einer ganzen Form
        for (const [was, cam, soll] of [
          ['Hauptbild', k, (i) => (vorn[i] > -STAND.hinten ? 1 : 0)],
          ['Rückspiegel', SPIEGEL, (i) => (vorn[i] < STAND.hinten ? 1 : 0)],
          ['Seitenfenster', SEITE, () => 1], ['Foto', FOTO, () => 1], ['Szene in Ruhe', null, () => 1],
        ]) {
          const { je, alle, aufrufe } = zeichne(ort, cam);
          for (const [i, { formen, schrift, schatten }] of je.entries()) {
            const { typ, stufe, aufkleber, tafel } = ws[i];
            const n = formen.length;
            const richtig = stufe === 2 ? [ZAHL[typ].fern] : cam === k && stufe === 0 ? [ZAHL[typ].nah] : cam === null && stufe === 0 ? [ZAHL[typ].nah, ZAHL[typ].mitte] : [ZAHL[typ].mitte];
            ok(n <= 1 && n >= soll(i), `${wo}, ${was}: ${wer(i)} steht ${n}-mal da`);
            if (n) ok(richtig.includes(formen[0]), `${wo}, ${was}: ${wer(i)} (Form ${stufe}) mit ${formen[0]} Dreiecken statt ${richtig}`);
            // Kennzeichen vorn und hinten, der Aufkleber und die Tafeln der Firma; fern nur die Tafeln
            const zeilen = (stufe < 2 ? 4 + (aufkleber ? 2 : 0) : 0) + (tafel ? 1 : 0);
            if (n) ok(schrift >= zeilen && (stufe < 2 || tafel || !schrift), `${wo}, ${was}: ${wer(i)} (Form ${stufe}) mit ${schrift} Dreiecken Schrift`);
            ok(!schatten, `${wo}, ${was}: Die Hülle für den Schatten von ${wer(i)} steht im Bild`);
          }
          if (cam === k && sicht === 'cockpit') {
            const q = (kosten[name] ??= { bild: 0, aufrufe: 0, spiegel: 0, nah: 0, weit: 0, kb: 0, bilder: 0 });
            q.bild = Math.max(q.bild, alle);
            q.aufrufe = Math.max(q.aufrufe, aufrufe);
          } else if (cam === SPIEGEL && sicht === 'cockpit') kosten[name].spiegel = Math.max(kosten[name].spiegel, alle);
        }
        if (sicht === 'cockpit') {
          kosten[name].kb += (karte.bytes - geladen) / 1024;
          kosten[name].bilder++;
        }
        if (fails > 60) throw new Error('zu viele Fehler');
      }
      if (sicht === 'cockpit') for (const [i, n] of wechsel.entries()) ok(n <= 4, `${name}: ${wer(i)} wechselt im Vorbeifahren ${n}-mal die Form`);
    }
    // Im Stand wackelt die Kamera (Leerlauf, Wind, Mini Adam lehnt sich vor): Niemand wechselt hin und her. (Einmal darf es
    // beim ersten Wackeln sein: In Miami stand ein Wagen 38 m hinter dem Auge, genau am Rand seiner Schwelle. Und wer gerade am
    // Auge vorbei ist, steht nicht mehr im Bild, und der Spiegel zeigt ihn immer in der mittleren Form)
    for (const u of [40, 90.3, 151, len - 60]) {
      const setze = (du) => {
        [a.x, a.u, a.rx, a.ru] = [STREET.eye + du * 0.3, u + du, 0, 1];
        richte(k, a.x, a.u, a.rx, a.ru);
        gruppe.userData.update(0, u, a);
      };
      const wackeln = [-0.5, 0.4, -0.3, 0.5, 0, 0.5];
      for (const du of [0, ...wackeln]) setze(du);
      const vorher = ws.map((w) => w.stufe);
      const wechseln = new Set();
      for (const du of wackeln) {
        setze(du);
        ws.forEach((w, i) => w.stufe !== vorher[i] && Math.abs(w.vorn + STAND.hinten) > 1 && wechseln.add(i));
      }
      ok(!wechseln.size, `${name} bei ${u} m: Im Stand wechseln Wagen die Form (${[...wechseln].map(wer).join(', ')})`);
    }
    // Ohne Auge (niemand fährt: Vorschau eines Orts) zeigen alle die mittlere Form
    gruppe.userData.update(0, null, null);
    ok(ws.every((w) => w.stufe === 1), `${name}: Ohne Wagen zeigen nicht alle die mittlere Form`);
    ok(zeichne(ort, FOTO).je.every((j) => j.formen.length === 1), `${name}: Ohne Wagen steht jemand nicht genau einmal da`);
  }
  console.log(`2. Zeichnen: ${bilder} Bilder in ${ORTE.map((o) => `${o.name} (${o.ws.length} Wagen)`).join(', ')}, ${zeit()}`);
}

// --- 3. Lack und Aufschriften --------------------------------------------------------------------------------------------
if (teil(3)) {
  const { felder, tex: { image: { width: B, height: H } } } = folien();
  let schilder = 0;
  let pkw = 0;
  let beklebt = 0;
  for (const { name, gruppe, ws, karte } of ORTE) {
    gruppe.userData.update(0, null, null);
    const netze = Object.fromEntries(gruppe.children.filter((m) => m.name !== 'Stehender Wagen').map((m) => [m.name, m]));
    for (const n of ['Stehende Wagen', 'Stehende Wagen fern']) {
      const m = netze[n];
      const wer = besitzer(m, ws);
      const { uv, position, normal } = m.geometry.attributes;
      let falsch = 0;
      let schief = 0;
      for (let v = 0; v < uv.count; v++) {
        const w = ws[wer[v]];
        if (Math.floor(uv.getY(v) * 256) !== paletteLesen(w.farbe, 0, 'steht').zeile) falsch++;
        const l = Math.hypot(normal.getX(v), normal.getY(v), normal.getZ(v));
        if (Math.abs(l - 1) > 0.02 || Math.hypot(position.getX(v) - w.x, position.getZ(v) - w.z) > 8.6 || position.getY(v) < w.y - 0.01) schief++;
      }
      ok(!falsch && !schief, `${name}, ${n}: ${falsch} Ecken lesen eine fremde Farbe, ${schief} stehen falsch`);
      ok(m.material === standMaterial(), `${name}, ${n}: eigenes Material`);
    }
    for (const m of gruppe.children.filter((c) => c.name === 'Stehender Wagen')) ok(m.material.emissiveIntensity === 0, `${name}: Ein naher Wagen leuchtet`);
    // jedes Stück Schrift
    const m = netze['Kennzeichen stehender Wagen'];
    const { position: P, normal: N, uv: U } = m.geometry.attributes;
    const I = karte.lade(m.geometry.index);
    const wer = besitzer(m, ws);
    const da = ws.map(() => new Set());
    for (let t = 0; t < I.length; t += 3) {
      const e = [I[t], I[t + 1], I[t + 2]];
      if (e[0] === e[1]) continue;
      const w = ws[wer[e[0]]];
      const erlaubt = ['k:' + w.platte, w.aufkleber && 'a:' + w.aufkleber.t, w.tafel && (w.tafel.n ? 't:' + w.tafel.n : 'w:' + w.tafel.t)].filter(Boolean);
      const uv = e.map((i) => [U.getX(i) * B, (1 - U.getY(i)) * H]);
      const feld = erlaubt.find((n) => { const f = felder.get(n); return f && uv.every(([x, y]) => x > f.x - 0.6 && x < f.x + f.w + 0.6 && y > f.y - 0.6 && y < f.y + f.h + 0.6); });
      ok(feld, `${name}: Ein Stück Schrift am ${w.typ} liest ein fremdes Feld`);
      da[wer[e[0]]].add(feld);
      // richtig herum: Von außen gesehen wächst u nach rechts und v nach oben
      const p = e.map((i) => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
      const n = new THREE.Vector3(N.getX(e[0]), N.getY(e[0]), N.getZ(e[0]));
      const [a, b] = [p[1].clone().sub(p[0]), p[2].clone().sub(p[0])];
      ok(a.clone().cross(b).dot(n) > 0, `${name}: Schrift am ${w.typ} zeigt nach innen`);
      const [du1, dv1, du2, dv2] = [uv[1][0] - uv[0][0], uv[0][1] - uv[1][1], uv[2][0] - uv[0][0], uv[0][1] - uv[2][1]];
      ok(du1 * dv2 - du2 * dv1 > 0, `${name}: ${feld} am ${w.typ} steht spiegelverkehrt`);
      schilder++;
    }
    for (const [i, w] of ws.entries()) ok(da[i].has('k:' + w.platte) && (!w.aufkleber || da[i].has('a:' + w.aufkleber.t)) && (!w.tafel || da[i].size > 1), `${name}: Am ${w.typ} fehlt Schrift (${[...da[i]]})`);
    // aus den Listen, und jedes Kennzeichen erst wieder, wenn alle dran waren
    const platten = ws.filter((w) => !w.tafel?.platte).map((w) => w.platte);
    const oft = Math.max(...platten.map((t) => platten.filter((q) => q === t).length));
    ok(oft <= Math.ceil(platten.length / (KENNZEICHEN.length - 1)) + 1, `${name}: ein Kennzeichen ${oft}-mal bei ${platten.length} Wagen`);
    const firmen = new Set(TRANSPORTER.map((f) => f.platte).filter(Boolean));
    ok(ws.every((w) => KENNZEICHEN.some((q) => q.t === w.platte) || firmen.has(w.platte)), `${name}: ein Kennzeichen steht in keiner Liste`);
    ok(ws.every((w) => !w.aufkleber || AUFKLEBER.includes(w.aufkleber)) && ws.every((w) => !w.tafel || TRANSPORTER.includes(w.tafel) || WOHNMOBILE.includes(w.tafel)), `${name}: eine Aufschrift ohne Beleg`);
    pkw += ws.filter((w) => w.typ !== 'lkw' && !w.tafel).length;
    beklebt += ws.filter((w) => w.aufkleber).length;
  }
  console.log(`Heckaufkleber: ${beklebt} von ${pkw} Pkw`);
  ok(beklebt > 0.04 * pkw && beklebt < 0.17 * pkw, `${beklebt} von ${pkw} geparkten Pkw mit Aufkleber`);
  // Im Ausland parkt niemand mit einem Aufkleber, dessen Witz es nur auf Deutsch gibt, und wo man links fährt (überall dort steht
  // Englisch auf den Schildern) keiner, der die falsche Seite nennt. (Audit 11, R80-A7, 30.12.2026)
  for (const [sprache, falsch] of [['fr', (a) => a.nurDeutsch], ['en', (a) => a.nurDeutsch || a.nurRechts]]) {
    const da = new Set();
    for (let i = 0; i < 120; i++) for (const w of standwagen(ORTE[0].liste, { ort: 'Probe ' + i, sprache, carU: 0 }).group.userData.wagen) if (w.aufkleber) da.add(w.aufkleber);
    const nie = AUFKLEBER.filter((a) => !a.nur && !falsch(a) && !da.has(a));
    ok(![...da].some(falsch) && !nie.length, `${sprache}: Auf geparkten Wagen klebt „${[...da].find(falsch)?.t}“, nie zu sehen ist „${nie[0]?.t}“`);
  }
  // Die Kennzeichen stehen vor dem Blech und nicht darin (jede Ecke mit einem Strahl nach innen)
  for (const typ of TYPEN) {
    const T = wagenFlaechen(typ, 'nah');
    const { position: P, normal: N } = netzVon(typ).plate.attributes;
    for (let i = 0; i < P.count; i++) {
      const n = [N.getX(i), N.getY(i), N.getZ(i)];
      const weit = strahl(T, [P.getX(i) + n[0], P.getY(i) + n[1], P.getZ(i) + n[2]].map((v, k) => v - (k ? 0 : Math.sign(P.getX(i)) * 0.002)), n.map((v) => -v)) - 1;
      ok(weit > 0.0005 && weit < 0.06, `${typ}: Eine Ecke des Kennzeichens liegt ${(weit * 1000).toFixed(1)} mm vor dem Blech`);
    }
  }
  console.log(`3. Aufschriften: ${schilder} Dreiecke an ${ORTE.reduce((s, o) => s + o.ws.length, 0)} Wagen, ${zeit()}`);
}

// --- 4. Schatten ---------------------------------------------------------------------------------------------------------
if (teil(4)) {
  for (const ort of ORTE) {
    const { name, gruppe, ws, len } = ort;
    for (const m of gruppe.children) {
      const huelle = m.name === 'Schatten stehender Wagen';
      ok(m.castShadow === huelle, `${name}: „${m.name}“ wirft ${m.castShadow ? 'einen' : 'keinen'} Schatten`);
      if (!huelle) ok(m.receiveShadow, `${name}: Auf „${m.name}“ fällt kein Schatten`);
    }
    const k = kamera(null);
    const a = { x: STREET.eye, u: 0, rx: 0, ru: 1, kamera: k };
    const q = (kosten[name] ??= { nah: 0, weit: 0 });
    for (let u = -40; u < len; u += 17) {
      a.u = u;
      richte(k, a.x, u, 0, 1);
      gruppe.userData.update(0, u, a);
      const wo = `${name} bei ${u} m`;
      const pruefe = (was, { je, alle }, muss) => {
        for (const [i, { formen, schrift, schatten }] of je.entries()) {
          ok(!formen.length && !schrift, `${wo}, ${was}: Am ${ws[i].typ} wirft mehr als die Hülle Schatten`);
          ok(schatten === ZAHL[ws[i].typ].huelle || (!schatten && !muss(ws[i])), `${wo}, ${was}: Der ${ws[i].typ} in ${(ws[i].u - u).toFixed(0)} m wirft ${schatten} statt ${ZAHL[ws[i].typ].huelle} Dreiecke Schatten`);
        }
        return alle;
      };
      q.weit = Math.max(q.weit, pruefe('weite Karte', zeichne(ort, WEIT), () => true));
      for (const [grad, az] of [[62, 180], [35, 120], [14, 60], [8, 200], [40, 0]]) {
        const licht = sonne(grad, az);
        // (der Kasten reicht 40 m hinter das Auge, längs so weit, wie seine 176 m auf dem Boden messen; wer weiter weg steht, muss nicht)
        const reicht = 176 / Math.abs(licht.matrixWorld.elements[6]) - 40;
        const n = pruefe(`nahe Karte (Sonne ${grad}°)`, zeichne(ort, k, licht), (w) => w.u - u > -40 && w.u - u < reicht);
        if (grad > 30) q.nah = Math.max(q.nah, n);
      }
      // (ein Foto von anderswo legt den Kasten um seine Kamera: alle)
      richte(FOTO, a.x, u + 60, 0, -1);
      pruefe('nahe Karte eines Fotos', zeichne(ort, FOTO, sonne(35, 120)), () => true);
    }
  }
  console.log(`4. Schatten: nur Hüllen, jeder Wagen einmal in beiden Karten, ${zeit()}`);
}

// --- 5. Kosten -----------------------------------------------------------------------------------------------------------
if (teil(5)) {
  // Höchstens so viele Dreiecke im Hauptbild, im Rückspiegel, in der nahen und in der weiten Schattenkarte
  const GRENZEN = { Hanau: [85e3, 57e3, 12.5e3, 25e3], Miami: [127e3, 94e3, 19e3, 46e3], Gifhorn: [62e3, 30e3, 10.5e3, 13e3], Autozug: [138e3, 69e3, 25e3, 25e3], Fähre: [75e3, 35e3, 8e3, 8e3] };
  for (const { name, gruppe, ws } of ORTE) {
    const { bild, spiegel, nah, weit, aufrufe, kb: geladen, bilder } = kosten[name] ?? {};
    const g = GRENZEN[name];
    if (teil(2) && teil(4)) {
      ok(bild < g[0] && spiegel < g[1] && nah < g[2] && weit < g[3], `${name}: ${[bild, spiegel, nah, weit]} Dreiecke in Hauptbild, Rückspiegel, naher und weiter Schattenkarte, höchstens ${g}`);
      ok(aufrufe <= 3 + STAND.plaetze, `${name}: ${aufrufe} Aufrufe im Hauptbild`);
      ok(geladen / bilder < 200, `${name}: im Vorbeifahren ${(geladen / bilder).toFixed(0)} KB Index je Bild`);
    }
    // Netze: vier für alle Wagen, je Platz eins und die Hülle; die mittlere Form teilt ihre Ecken zwischen Bild und Spiegel
    ok(gruppe.children.length === 5 + STAND.plaetze, `${name}: ${gruppe.children.length} Netze`);
    // Sie kommen vor Boden und Häusern ins Bild (three.js ordnet nach der Gruppe): Ihr Lack rechnet je Bildpunkt am meisten,
    // und was sie verdecken, rechnet die Grafikkarte dann nicht
    ok(gruppe.isGroup && gruppe.renderOrder < 0 && gruppe.children.every((m) => !m.material.transparent), `${name}: Die stehenden Wagen kommen nicht zuerst ins Bild (renderOrder ${gruppe.renderOrder})`);
    const [a, b] = ['Stehende Wagen', 'Stehende Wagen im Spiegel'].map((n) => gruppe.children.find((m) => m.name === n).geometry.attributes);
    ok(Object.keys(a).every((n) => a[n] === b[n]), `${name}: Bild und Spiegel haben die Ecken doppelt`);
    const felder = new Set(gruppe.children.filter((m) => m.name !== 'Stehender Wagen').flatMap((m) => [...Object.values(m.geometry.attributes), m.geometry.index]));
    const kb = [...felder].reduce((s, f) => s + f.array.byteLength, 0) / 1024 / ws.length;
    ok(kb < 150, `${name}: ${kb.toFixed(0)} KB je Wagen auf der Grafikkarte`);
    if (teil(2)) console.log(`   ${name}: Hauptbild ${bild}, Rückspiegel ${spiegel}, Schatten nah ${nah}, weit ${weit} Dreiecke, ${aufrufe} Aufrufe, ${kb.toFixed(0)} KB je Wagen, ${(geladen / bilder).toFixed(0)} KB Index je Bild (alle 2,5 m)`);
  }
  // Das Muster für das Vorwärmen: dieselben Materialien, und Schatten fällt darauf (beides wählt das Programm)
  const muster = [];
  standMuster().traverse((m) => m.isMesh && muster.push(m));
  ok(muster.every((m) => m.receiveShadow && !m.frustumCulled), 'Das Muster zum Vorwärmen fällt weg oder bekommt keinen Schatten');
  const art = (m) => [m.type, m.customProgramCacheKey(), ...['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'polygonOffset', 'transparent', 'side', 'alphaTest', 'vertexColors', 'flatShading'].map((s) => (m[s]?.isTexture ? 'Textur' : m[s]))].join('|');
  const bekannt = new Set(muster.map((m) => art(m.material)));
  for (const { name, gruppe } of ORTE) for (const m of gruppe.children) ok(bekannt.has(art(m.material)), `${name}: Das Material von „${m.name}“ ist beim Laden nicht vorgewärmt`);
  console.log(`5. Kosten: ${zeit()}`);
}

// --- 6. Wer wo steht -----------------------------------------------------------------------------------------------------
if (teil(6)) {
  const typen = {};
  const lacke = new Set();
  let wagen = 0;
  let reihen = 0;
  let engste = Infinity;
  let dicht = 0;
  const gleich = [0, 0];
  let ohneFarbe = 0;
  let paare = 0; // (zwei ähnliche weiter auseinander: Dazwischen stand noch einer, der einem Baum oder Platz weichen musste)
  // Rechtecke (Grundriss mit Drehung): so tief stecken zwei ineinander (Trennachsen)
  const ecken = (f) => { const [c, s] = [Math.cos(f.ang), Math.sin(f.ang)]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [f.cx + a * f.hw * c + b * f.hd * s, f.cz - a * f.hw * s + b * f.hd * c]); };
  const achsen = (f) => [[Math.cos(f.ang), -Math.sin(f.ang)], [Math.sin(f.ang), Math.cos(f.ang)]];
  const tief = (a, b) => {
    const [A, B] = [ecken(a), ecken(b)];
    let t = Infinity;
    for (const [x, z] of [...achsen(a), ...achsen(b)]) {
      const [p, q] = [A, B].map((E) => E.map((e) => e[0] * x + e[1] * z));
      t = Math.min(t, Math.min(Math.max(...p), Math.max(...q)) - Math.max(Math.min(...p), Math.min(...q)));
    }
    return t;
  };
  for (const place of places) {
    const len = townLen(place.pop);
    const plan = townPlan(city, { kind: 'stadt', profile: 'stadt', place: place.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6), link: {} });
    const autos = plan.items.filter((it) => city.info(it.name).kind === 'car');
    wagen += autos.length;
    ohneFarbe += autos.filter((c) => c.name !== 'carDelivery' && aehnlich(c.tint, 0xffffff)).length;
    const alle = wagenVon(plan);
    for (const w of alle) lacke.add(w.farbe);
    // höchstens acht vor dem Auge (STAND.plaetze), an jeder Stelle der Straße
    const us = alle.filter((w) => Math.abs(w.x - STREET.eye) < STAND.nah).map((w) => ({ u: -w.z, x: w.x - STREET.eye }));
    for (const { u } of us) dicht = Math.max(dicht, us.filter((w) => w.u >= u - 1e-9 && Math.hypot(w.u - u, w.x) < STAND.nah).length);
    for (const c of autos) {
      typen[c.name] = (typen[c.name] ?? 0) + 1;
      const info = city.info(c.name);
      ok(c.name !== 'carVanSurf' || profileOf(place).kueste, `${place.name}: Surfbrett weit weg von der Küste`);
      for (const o of plan.items) {
        if (o === c || o.external || /^(pavement|plaza|lawn|ladepark)/.test(o.name) || (o.fp.h ?? 1) < 0.2) continue;
        const f = o.fp.thin ?? o.fp;
        if (Math.abs(f.cx - c.fp.cx) + Math.abs(f.cz - c.fp.cz) > 60) continue;
        const t = tief(c.fp, f);
        ok(t < 0.03, `${place.name} bei u ${(-c.z).toFixed(0)}: ${c.name} steckt ${(t * 100).toFixed(0)} cm in ${o.name}`);
      }
      // am Straßenrand (nicht im Ladepark, nicht in einer Einfahrt): auf dem Streifen zwischen Bordstein und Gehweg
      const s = c.x > (STREET.curbL + STREET.curbR) / 2 ? 1 : -1;
      const weg = s > 0 ? c.x - STREET.curbR : STREET.curbL - c.x;
      if (Math.abs(Math.sin(c.ry)) > 0.5 || weg > 3 || weg < 0) continue;
      const halb = (info.w * Math.abs(Math.cos(c.ry)) + info.d * Math.abs(Math.sin(c.ry))) / 2;
      ok(weg - halb > 0.17 && (weg + halb < 2.16 || c.name === 'carDelivery'), `${place.name} bei u ${(-c.z).toFixed(0)}: ${c.name} steht von ${(weg - halb).toFixed(2)} bis ${(weg + halb).toFixed(2)} m hinter dem Bordstein`);
      // (Front in Fahrtrichtung seiner Straßenseite)
      ok(Math.cos(c.ry) * s < 0, `${place.name}: ${c.name} steht gegen die Fahrtrichtung`);
    }
    // hintereinander: Abstand, Typ, Farbe
    for (const s of [1, -1]) {
      const r = autos.filter((c) => (c.x > 7.5) === s > 0 && Math.abs(Math.sin(c.ry)) < 0.5 && (s > 0 ? c.x - STREET.curbR : STREET.curbL - c.x) < 3).sort((a, b) => b.z - a.z);
      for (let i = 1; i < r.length; i++) {
        const luft = r[i - 1].z - r[i].z - (city.info(r[i - 1].name).d + city.info(r[i].name).d) / 2;
        engste = Math.min(engste, luft);
        if (luft > 4) continue;
        reihen++;
        ok(luft > 0.7, `${place.name} bei u ${(-r[i].z).toFixed(0)}: nur ${luft.toFixed(2)} m zwischen zwei Wagen`);
        gleich[0]++;
        if (r[i].name === r[i - 1].name) gleich[1]++;
      }
      // (die Farbe eines Lieferwagens steht erst im gebauten Ort fest, siehe unten)
      const lack = r.filter((c) => c.name !== 'carDelivery');
      lack.forEach((c, i) => {
        const wie = lack.slice(Math.max(0, i - 2), i).filter((q) => q.z - c.z < 40 && aehnlich(q.tint, c.tint));
        ok(!wie.some((q) => q.z - c.z < 14), `${place.name} bei u ${(-c.z).toFixed(0)}: ${c.name} sieht einem der beiden Wagen vor ihm ähnlich`);
        if (wie.length) paare++;
      });
    }
    // kein hoher Lieferwagen, wo man zwischen den Häusern auf ein Wahrzeichen sieht
    for (const v of plan.tiefe?.sicht ?? []) ok(!autos.some((c) => c.name === 'carDelivery' && (c.x > 7.5) === v.side > 0 && -c.z > v.u0 && -c.z < v.u1), `${place.name}: ein Lieferwagen steht vor dem Wahrzeichen`);
  }
  ok(wagen > 20000, `nur ${wagen} geparkte Wagen in ${places.length} Orten`);
  const anteil = (n) => (typen[n] ?? 0) / wagen;
  for (const n of ['carSmall', 'carCompact', 'carSedan', 'carEstate', 'carVan', 'carSport', 'carDelivery']) ok(anteil(n) > 0.02 && anteil(n) < 0.35, `${n}: ${(anteil(n) * 100).toFixed(0)} % der geparkten Wagen`);
  ok(gleich[1] < 0.2 * gleich[0], `${gleich[1]} von ${gleich[0]} Nachbarn sind derselbe Typ`);
  ok(paare < 0.003 * wagen, `${paare}-mal stehen zwei ähnliche Wagen im selben Stück Straße`);
  ok(ohneFarbe > 0.12 * wagen && ohneFarbe < 0.35 * wagen, `${((100 * ohneFarbe) / wagen).toFixed(0)} % der geparkten Wagen sind weiß, silbern, grau oder schwarz`);
  ok(dicht <= STAND.plaetze, `bis zu ${dicht} Wagen stehen näher als ${STAND.nah} m vor dem Auge, Plätze gibt es ${STAND.plaetze}`);
  ok(lacke.size + 20 < STAND_MAX, `${lacke.size} Farben stehender Wagen, die Palette fasst ${STAND_MAX}`);
  // Im gebauten Ort steht jeder Wagen des Plans, auch der eines Wahrzeichens (die Großfamilie)
  for (const name of ['Gifhorn', 'Hanau']) {
    const plan = planVon(name);
    const soll = wagenVon(plan);
    const root = city.buildTown(plan);
    const ist = root.wagen?.userData.wagen ?? [];
    ok(ist.length === soll.length && soll.every((w) => ist.some((q) => q.typ === w.typ && q.farbe === (w.tafel?.lack ?? q.tafel?.lack ?? w.farbe) && Math.hypot(q.x - w.x, q.y - w.y, q.z - w.z) < 1e-6)), `${name}: ${ist.length} stehende Wagen im Ort, ${soll.length} im Plan`);
    ok(root.children.includes(root.wagen), `${name}: Die stehenden Wagen hängen nicht im Ort`);
    for (const w of ist.filter((q) => q.typ === 'transporter')) {
      const neben = ist.filter((q) => q !== w && Math.abs(q.x - w.x) < 1.5 && Math.abs(q.u - w.u) < 9);
      ok(!neben.some((q) => aehnlich(q.farbe, w.farbe)), `${name} bei u ${w.u.toFixed(0)}: Der Transporter „${w.tafel.n}“ hat die Farbe seines Nachbarn`);
    }
    // (und keiner steht dazu noch in den Ortsstücken)
    for (const n of Object.keys(typen)) {
      const g = city.street.geo(n);
      const eigen = n === 'carVanSurf' ? 0 : Object.values(g).reduce((s, q) => s + (q?.attributes?.position?.count ?? 0), 0);
      ok(!eigen, `${n}: Der Baustein selbst hat ${eigen} Ecken, der Wagen stünde doppelt da`);
    }
    const eigene = [...ORTE.flatMap((o) => o.gruppe.children), ...root.wagen.children];
    city.release(root);
    ok(eigene.length > 0, 'nichts freizugeben');
  }
  console.log(`6. Wer wo steht: ${wagen} Wagen in ${places.length} Orten (${Object.entries(typen).map(([n, z]) => `${n} ${z}`).join(', ')}), ${reihen} Paare, ${engste.toFixed(2)} m kleinster Abstand, höchstens ${dicht} vor dem Auge, ${lacke.size} Farben, ${((100 * ohneFarbe) / wagen).toFixed(0)} % ohne Farbe, ${zeit()}`);
}

console.log(fails ? `\nstandwagen-test: ${fails} Fehler (${checks} Prüfungen)` : `\nstandwagen-test: alles in Ordnung (${checks} Prüfungen, ${zeit()})`);
process.exit(fails ? 1 : 0);
