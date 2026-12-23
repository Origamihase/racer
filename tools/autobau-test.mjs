// Netze der Fahrzeuge (src/models/autobau.js, karosserie.js, gesicht.js, kastenwagen.js, sattelzug.js, tieflader.js),
// ohne Grafik: node tools/autobau-test.mjs
//   1. Bau je Fahrzeug (acht Pkw-Typen, Polizei, Begleitfahrzeug, Sattelzug, Zugmaschine des Schwertransports) in jeder
//      Form (nah, mittel, fern): Dreiecke und Ecken im Budget, und über die ganze Straße gerechnet kostet der Verkehr
//      weniger als vor dem 23.12.2026 („ohne das die Leistung darunter leidet“). Ecken geteilt (Regel des Eigentümers
//      vom 12.12.: keine zwei Ecken am selben Ort mit gleicher Spalte, Lage und Normale), keine doppelten Flächen,
//      links und rechts gleich, Spalten nur aus der Palette; mittlere und ferne Form im Umriss der nahen; die Polizei
//      mit blauem Band und Neonstreifen, sonst keiner.
//      Man sieht nirgends durch das Blech (Code-Audit 11, R62-L1: Der obere Teil der Radhäuser zeigte nach innen, über
//      jedem Rad stand eine helle Sichel, unter der Frontscheibe und am Heck der Kästen ein heller Strich), auch nicht aus
//      der Höhe der Drohne (23.12.2026: am Stadtwagen klaffte neben dem Fuß der hinteren Säule ein Schlitz von zwei
//      Zentimetern) und nicht an dem, was im Ort steht.
//      Schatten wirft nur die Hülle; ihre Silhouette ist die des ganzen Wagens.
//   2. Räder: stehen auf dem Boden, ragen nicht über die Flanke hinaus, stecken nicht im Blech. Es dreht sich, was zum
//      Rad gehört, und nur das; nach einer Teilung sieht das Rad wieder aus wie vorher.
//      Fahrgestell des Sattelzugs (Testfahrt 17.12.2026: „nur Reifen, aber kein Fahrgestell“), mit Strahlen durch das
//      Netz geprüft: Jedes Rad hängt an einer Achse von Rad zu Rad, der Unterfahrschutz an seinen Haltern, unter dem
//      Auflieger sieht man weder von der Seite noch von hinten durch, Stützfüße und Palettenkasten stehen – in jeder
//      Form; Gegenprobe ohne die Flächen des Fahrgestells. Der Schwertransport bringt keine zweiten Räder mit.
//   3. Zeichnen (alle Arten des Verkehrs): ein Netz mit dem Material der Palette (dasselbe Objekt in jeder Form: kein
//      neues Programm, keine neue Textur), Bremsen über deren zweite Zeile; Pkw nah und mittel zwei Aufrufe, fern einer;
//      in der Ferne nur die Fernform; Polizei, Begleitfahrzeug und Schwertransport bleiben bei der mittleren Form.
//   4. Geparkte Autos und Lkw (Stadtbaukasten): dieselbe Karosserie ohne Index mit Ecken-Farben, Lack weiß für die
//      Instanzfarbe, niemand am Steuer, Lichter aus, Sitze und Spiegel beim Glas (sie spiegeln wie die Scheibe), die
//      Hülle zuerst (nur sie wirft einen Schatten), nichts näher als 1 mm vor einer anderen Farbe. Reifen und Radläufe
//      rund (in Hanau zwei Meter neben dem Cockpit waren es Zwölfecke), und kein Blick durch das Rad: Unter dem
//      Stoßfänger hindurch und schräg von oben sah man durch den Reifen auf das Pflaster (beides 23.12.2026).
//   5. Aufgesetzte Flächen (Kennzeichen, Tafeln, Aufkleber, Schriften der Polizei, Blinker) liegen knapp vor dem Blech.
//   6. In keiner Form liegen zwei Flächen verschiedener Farbe in derselben Ebene (sie flimmern: Beim Bau am 23.12.2026
//      waren es Kinn und Jacke der Leute, Tank und Rahmen des Sattelzugs in der Ferne, Ladefläche und Holme des
//      Schwertransports). Gegenprobe: ein Türgriff in der Ebene der Tür.
//   7. Was auf dem Blech liegt (Scheiben, Leuchten, Grill, Leisten), hat keine Risse: An einem Knick der Karosserie hob
//      sich jedes Stück in seine eigene Richtung, und dazwischen blitzte ein heller Strich durch, am SUV quer durch den
//      Grill (23.12.2026, 705 Stellen an allen Wagen). An den Radlaufleisten schaut kein Blech in Wagenfarbe hervor, und
//      sie liegen überall auf dem Blech. Keine hellen Striche: unten im Radlauf neben dem dunklen Schweller und auf dem
//      Dach des Lkw neben dem Windabweiser.
import * as THREE from 'three';

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
// Leinwand als Attrappe (Kennzeichen und Planen malen im Spiel auf eine Zeichenfläche), wie tools/fernverkehr-test.mjs
const leinwand = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a[a.length - 2] * a[a.length - 1] * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => leinwand, style: {} }) };

let wuerfe = 0;
const zufall = Math.random;
Math.random = () => {
  wuerfe++;
  return zufall();
};
const { pkwNetz, lkwNetz, begleitNetz, parkNetze, parkLkwNetze, netzZahlen } = await import('../src/models/autobau.js');
const { karosse, pkwBau } = await import('../src/models/karosserie.js');
const { TEIL, SPALTEN, paletteLesen } = await import('../src/models/fernform.js');
const { RAEDER, TRUCK_L, sattelzugBau } = await import('../src/models/sattelzug.js');
const { ohneWurf } = await import('../src/util.js');
const vehicles = await import('../src/models/vehicles.js');
const { Vehicle, CAR_TYPES, MITTE, FERN } = vehicles;

// --- 1. Bau ---------------------------------------------------------------------------------------------------
console.log('1. Bau');
const FORM = ['nah', 'mittel', 'fern'];
// Budget [Dreiecke, Ecken] je Form, gut 10 % über dem Bau vom 23.12.2026. Nah (bis 40 m) 5.250 bis 5.850 Dreiecke, das
// Wohnmobil 6.100, der Sattelzug mit fünf Achsen 7.500: Fugen, Leuchten mit Linsen, Speichen, wer am Steuer sitzt. Bis
// dahin galt eine Form von 1.750 bis 1.980 Dreiecken bis 200 m; die mittlere (40 bis 200 m) hat jetzt 1.390 bis 1.780.
// Fern 440 bis 620 statt 800 bis 970, der Sattelzug 980 statt 1.010.
const BUDGET = { pkw: [[6500, 6400], [1900, 2100], [560, 740]], wohnmobil: [[6800, 6400], [2000, 2100], [690, 810]], lkw: [[8300, 8400], [2850, 3200], [1090, 1680]] };
// (Polizei: der Balken und zwei Leute mehr; Begleitfahrzeug: Warnstreifen und Schild. Von beiden fährt höchstens eins)
BUDGET.polizei = [[7000, 6800], [2050, 2200]];
BUDGET.begleit = [[7100, 6800], [2650, 2800]];
BUDGET.schwer = BUDGET.lkw;
// Im Spiel entstehen die Netze in ohneWurf (src/util.js, models/vehicles.js prewarmVehicles): Die Zufallsfolge des
// Spiels bleibt im Takt, ohne Schalter läuft alles wie vorher.
const w0 = wuerfe;
const netze = ohneWurf(() => [
  ...Object.keys(CAR_TYPES).map((k) => [k, pkwNetz(k, CAR_TYPES[k])]),
  ['polizei', pkwNetz('polizei', CAR_TYPES.kombi, { polizei: true })],
  ['begleit', begleitNetz(CAR_TYPES.transporter)],
  ['lkw', lkwNetz()],
  ['schwer', lkwNetz({ schwer: true })],
]).map(([k, n]) => ({ k, n, formen: [n.geo, n.mitte, n.fern].filter(Boolean) }));
const formen = netze.flatMap(({ k, formen: F }) => F.map((g, stufe) => ({ k, g, stufe, name: `${k} ${FORM[stufe]}` })));
ok(wuerfe === w0, `der Bau in ohneWurf zieht keine Zahl aus der Folge des Spiels (${wuerfe - w0})`);
ok(netze.every(({ k, formen: F }) => F.length === (['polizei', 'begleit', 'schwer'].includes(k) ? 2 : 3)), 'drei Formen je Fahrzeug, Polizei, Begleitfahrzeug und Schwertransport ohne Fernform');
const namen = Object.fromEntries(Object.entries(TEIL).map(([name, nr]) => [nr, name]));
const spalte = (g, i) => Math.round(g.attributes.uv.getX(i) * SPALTEN - 0.5);
const teil = (g, i) => namen[spalte(g, i)];
// Was im Ort steht: die Autos am Straßenrand und der Lkw in den Wartespuren der Terminals, nah und fern (parkNetze und
// parkLkwNetze zerlegen sie in Netze ohne Index), mit den Spalten der Palette
const stehend = ohneWurf(() => ['klein', 'kompakt', 'suv', 'lkw'].flatMap((k) => [1, 2].map((stufe) => ({
  k, stufe, name: `${k} geparkt${stufe === 2 ? ' fern' : ''}`, g: (k === 'lkw' ? sattelzugBau(stufe, { geparkt: true }) : pkwBau(CAR_TYPES[k], stufe, { geparkt: true })).geo,
}))));

// Was der Verkehr über die ganze Straße kostet: Wagen in gleichen Abständen bis 1.300 m voraus, jeder in der Form seiner
// Entfernung (MITTE, FERN), die Typen nach ihrem Gewicht (CAR_TYPES), dazu so viele Lkw wie auf dem rechten Fahrstreifen
// (30 %, dem höchsten Anteil in world/traffic.js) oder keine. Verglichen mit den Netzen vor dem 23.12.2026 (main
// 6d4cd08): nah bis 200 m, dahinter fern [Dreiecke, Dreiecke]. Dasselbe für die Hülle in der Schattenkarte der Sonne: Sie
// reicht von 40 m hinter der Kamera bis 180 m voraus (world/sky.js SHADOW), bisher lag dort das ganze Netz der Nahform.
const BISHER = {
  klein: [1748, 829], kompakt: [1712, 805], limo: [1748, 805], kombi: [1748, 829], suv: [1748, 805], sport: [1748, 829],
  transporter: [1906, 913], wohnmobil: [1978, 973], lkw: [2068, 1008],
};
const WEIT = 1300;
const SCHATTEN = { hinten: 40, vorn: 180 };
const kosten = Object.fromEntries(netze.filter(({ k }) => BISHER[k]).map(({ k, formen: [nah, mittel, fern] }) => {
  const D = (g) => netzZahlen(g).dreiecke;
  const H = (g) => g.userData.huelle / 3;
  return [k, {
    bild: [D(nah) * MITTE.ab + D(mittel) * (FERN.ab - MITTE.ab) + D(fern) * (WEIT - FERN.ab), BISHER[k][0] * FERN.ab + BISHER[k][1] * (WEIT - FERN.ab)],
    schatten: [H(nah) * (SCHATTEN.hinten + MITTE.ab) + H(mittel) * (SCHATTEN.vorn - MITTE.ab), BISHER[k][0] * (SCHATTEN.hinten + SCHATTEN.vorn)],
  }];
}));
const gewicht = Object.values(CAR_TYPES).reduce((a, t) => a + t.weight, 0);
for (const anteil of [0, 0.3]) {
  const M = { bild: [0, 0], schatten: [0, 0] };
  for (const [k, K] of Object.entries(kosten)) {
    const w = k === 'lkw' ? anteil : ((1 - anteil) * CAR_TYPES[k].weight) / gewicht;
    for (const was of ['bild', 'schatten']) for (const i of [0, 1]) M[was][i] += w * K[was][i];
  }
  const [bild, schatten] = ['bild', 'schatten'].map((was) => M[was][0] / M[was][1]);
  ok(bild <= 1 && schatten <= 1.05, `Verkehr mit ${anteil * 100} % Lkw: über ${WEIT} m ${(bild * 100).toFixed(0)} % der Dreiecke von vor dem 23.12.2026, in der Schattenkarte der Sonne ${(schatten * 100).toFixed(0)} % (${Object.entries(kosten).map(([k, K]) => `${k} ${((100 * K.bild[0]) / K.bild[1]).toFixed(0)} / ${((100 * K.schatten[0]) / K.schatten[1]).toFixed(0)}`).join(', ')})`);
}

// Nicht auf beiden Seiten gleich: wer im Wagen sitzt, die Wischer (beide wischen in dieselbe Richtung), das blaue Feld
// links im Kennzeichen (die Fernform trägt es als Fläche), beim Transporter die Schiebetür rechts, beim Wohnmobil die
// Tür des Aufbaus rechts und die Klappen der anderen Seite
const EINSEITIG = {
  alle: ['sitz', 'haare', 'jacke', 'gesicht', 'haare2', 'jacke2', 'gesicht2', 'wischer', 'schild', 'schildFeld'],
  transporter: ['fuge', 'rahmen', 'lippe'],
  wohnmobil: ['klarglas', 'chrom', 'fuge', 'lippe', 'rahmen', 'felge', 'felgeTief'],
};
EINSEITIG.begleit = EINSEITIG.transporter;
// Doppelt ist eine Ecke, die eine andere am selben Ort mit gleicher Spalte, Lage, Achse, gleichem Schatten und (fast)
// gleicher Normale schon gibt: Die hätte geteilt sein können. Getrennte Normalen sind gewollt (harte Kanten).
const GLEICH = Math.cos((1 * Math.PI) / 180);
for (const { k, g, stufe, name } of formen) {
  const z = netzZahlen(g);
  const B = (BUDGET[k] ?? BUDGET.pkw)[stufe];
  ok(z.dreiecke <= B[0] && z.ecken <= B[1], `${name}: ${z.dreiecke} Dreiecke, ${z.ecken} Ecken (Budget ${B.join(' / ')})`);
  const { position: P, normal: N, uv: UV, lage: LA } = g.attributes;
  ok(Object.keys(g.attributes).sort().join() === 'lage,normal,position,uv' && LA.itemSize === 4 && !!g.index, `${name}: indiziert, Attribute position, normal, uv, lage (vier Zahlen)`);
  const orte = new Map();
  let doppelt = 0;
  let schraeg = 0;
  for (let i = 0; i < P.count; i++) {
    const s = `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)},${spalte(g, i)},${LA.getX(i)},${LA.getY(i)},${LA.getW(i)}`;
    const n = new THREE.Vector3().fromBufferAttribute(N, i);
    if (Math.abs(n.length() - 1) > 1e-3) schraeg++;
    const da = orte.get(s) ?? [];
    if (da.some((m) => m.dot(n) > GLEICH)) doppelt++;
    da.push(n);
    orte.set(s, da);
  }
  ok(doppelt <= P.count * 0.002, `${name}: keine Ecke doppelt, die geteilt sein könnte (${doppelt}); ${(P.count / z.dreiecke).toFixed(2)} Ecken je Dreieck (facettiert wären es 3)`);
  ok(schraeg === 0, `${name}: jede Normale hat die Länge 1 (${schraeg} nicht)`);
  let fremd = 0;
  for (let i = 0; i < UV.count; i++) if (!teil(g, i) || Math.abs(UV.getY(i) - 0.5 / 128) > 1e-6) fremd++;
  ok(fremd === 0, `${name}: Spalten nur aus der Palette (${Object.keys(TEIL).length} von ${SPALTEN} belegt)`);
  const zahl = (t) => Array.from({ length: P.count }, (_, i) => teil(g, i)).filter((q) => q === t).length;
  const [blau, gelb] = [zahl('polizeiBlau'), zahl('polizeiGelb')];
  ok(k === 'polizei' ? blau > 0 && gelb > 0 : blau + gelb === 0, `${name}: ${k === 'polizei' ? 'blaues Band und Neonstreifen' : 'ohne Farben der Polizei'} (${blau} / ${gelb} Ecken)`);
  // doppelte Flächen (dieselben drei Orte zweimal, gleich herum: Rücken an Rücken sind es die zwei Seiten eines Blechs,
  // so wie die Spiegel der Fernform) und Spiegelgleichheit
  const I = g.index.array;
  const ort = (i, s = 1) => `${Math.round(s * P.getX(i) * 1e3)},${Math.round(P.getY(i) * 1e3)},${Math.round(P.getZ(i) * 1e3)}`;
  const flaechen = new Set();
  let zweimal = 0;
  for (let t = 0; t < I.length; t += 3) {
    const o = [ort(I[t]), ort(I[t + 1]), ort(I[t + 2])];
    const erste = o.indexOf([...o].sort()[0]);
    const s = [0, 1, 2].map((q) => o[(erste + q) % 3]).join('|');
    if (flaechen.has(s)) zweimal++;
    flaechen.add(s);
  }
  ok(zweimal === 0, `${name}: keine Fläche doppelt (${zweimal})`);
  const alle = new Set(Array.from({ length: P.count }, (_, i) => ort(i)));
  const darf = new Set([...EINSEITIG.alle, ...(EINSEITIG[k] ?? [])]);
  const schief = {};
  for (let i = 0; i < P.count; i++) if (!darf.has(teil(g, i)) && !alle.has(ort(i, -1))) schief[teil(g, i)] = (schief[teil(g, i)] ?? 0) + 1;
  ok(Object.keys(schief).length === 0, `${name}: links und rechts gleich (Ecken ohne Gegenstück: ${JSON.stringify(schief)})`);
}

// Dicht: Aus sieben Richtungen von hinten bis vorn (links ist wie rechts, siehe oben) und bis zu vier Höhen liegt nirgends
// eine Rückseite der Hülle vorn, hinter der man durch den Wagen auf die Straße sieht (Anteil an der Fläche des Wagens).
// Was auf der Hülle liegt (Kleinteile und Flächen mit eigener Lage), zählt nur von vorn: Eine Scheibe steht ein paar
// Millimeter vor dem Blech und ragt am Rand der Silhouette darüber hinaus. Der Sattelzug zählt mit seiner Plane, der
// Schwertransport mit seiner Ladung.
// - nah: Die Sicheln über den Rädern (bis zum Code-Audit 11) waren 0,3 bis 1,1 %. Aus 5 m Höhe sieht die Drohne die Wagen
//   neben sich; von dort klafften am Stadtwagen Schlitze neben den hinteren Säulen (nah 0,09 %, mittel 0,21 %).
// - mittel (ab 40 m): Es bleiben einzelne Bildpunkte dieser Prüfung an den Kanten der eckigen Reifen; die Lücken, die sie
//   beim Bau am 23.12.2026 fand, waren 0,3 bis 11,7 % (Kofferraum des Sportwagens, Heck des Wohnmobils).
// - fern: aus 200 m, näher sieht man diese Form nicht, auch von oben (Drohne). Ein Pkw ist dort neun mal sieben
//   Bildpunkte groß, 0,45 % sind ein Viertel eines Bildpunkts (der Spalt zwischen Reifen und Blech, zweieinhalb
//   Zentimeter).
const { blick } = await import('./lib/ebenen.mjs');
const dreiecke = (g, bis = Infinity) => {
  const P = g.attributes.position;
  const I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i);
  const huelle = g.userData.huelle ?? I.length;
  const LA = g.attributes.lage;
  const farbe = new Float32Array(9).fill(0.5);
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  const out = [];
  for (let t = 0; t < Math.min(bis, I.length); t += 3) {
    v.forEach((q, k) => q.fromBufferAttribute(P, I[t + k]));
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
    if (n.length() > 1e-9) out.push({ p: v.map((q) => q.toArray()), n: n.normalize().toArray(), c: farbe, g: 0, huelle: t < huelle && !(LA && LA.getX(I[t]) > 0) });
  }
  return out;
};
const vonVorn = ({ n, p: [q] }, o) => n[0] * (o[0] - q[0]) + n[1] * (o[1] - q[1]) + n[2] * (o[2] - q[2]) > 0;
// Was nicht im Netz des Wagens steckt: Plane und Ladung (je Form)
const [lkw, schwer] = ['lkw', 'schwer'].map((k) => new Vehicle(k, { color: 0x3f8fd0, plate: 'FD-BR 1', company: 0 }));
const DAZU = { lkw: [lkw.trailer.geometry, lkw.trailer.geometry, lkw.fern[1].geometry], schwer: [schwer.cargo.geometry, schwer.cargo.geometry] };
const lang = (k) => k === 'lkw' || k === 'schwer';
for (const { k, g, stufe, name } of [...formen, ...stehend]) {
  const T = [...dreiecke(g), ...(DAZU[k] ? dreiecke(DAZU[k][stufe]) : [])];
  const fern = stufe === 2;
  const weit = fern ? FERN.ab : lang(k) ? 14 : 6;
  let offen = { anteil: 0 };
  for (const y of fern ? [1.25, 9, 40] : [0.5, 1.25, 2.6, 5]) for (let grad = 4; grad < 190; grad += 30) {
    const w = (grad * Math.PI) / 180;
    const auge = [Math.sin(w) * weit + 0.013, y + 0.007, Math.cos(w) * weit + 0.017];
    const bild = blick(T.filter((t) => t.huelle || vonVorn(t, auge)), auge, [0.003, fern ? 1 : weit / 10, 0.007], fern ? (lang(k) ? 5 : 1.8) : 60, 240);
    const anteil = (100 * bild.hohl) / bild.flaeche;
    if (anteil > offen.anteil) offen = { anteil, grad, y };
  }
  ok(offen.anteil <= [0.06, 0.15, 0.45][stufe], `${name}: nirgends sieht man durch das Blech (${offen.anteil.toFixed(2)} % der Fläche${offen.anteil ? `, aus ${offen.grad}° und ${offen.y} m Höhe` : ''})`);
}

// Umriss: Die mittlere und die ferne Form füllen denselben Raum wie die nahe (Hülle ohne Auspuff und Leisten: Länge und
// Höhe bis 4 cm, fern bis 6 cm, ein Fünftel eines Bildpunkts; die Spiegel dürfen etwas schmaler sein). Am Wohnmobil
// steht nah die Leiter 7 cm hinter der Rückwand, die Dachhauben (10 cm hoch) fehlen in der Ferne.
const UMRISS = { alle: [0.04, 0.06], wohnmobil: [0.07, 0.11] };
const kasten = (g) => {
  const box = new THREE.Box3();
  const q = new THREE.Vector3();
  for (let t = 0; t < g.userData.huelle; t++) box.expandByPoint(q.fromBufferAttribute(g.attributes.position, g.index.array[t]));
  return box;
};
for (const { k, formen: F } of netze) {
  const a = kasten(F[0]);
  F.slice(1).forEach((g, i) => {
    const b = kasten(g);
    const d = Math.max(Math.abs(a.max.y - b.max.y), Math.abs(a.min.y - b.min.y), Math.abs(a.max.z - b.max.z), Math.abs(a.min.z - b.min.z));
    ok(d <= (UMRISS[k] ?? UMRISS.alle)[i] && b.max.x <= a.max.x + 0.005 && b.max.x > a.max.x - 0.12, `${k} ${FORM[i + 1]}: im Umriss der Nahform (Länge, Höhe bis ${(d * 100).toFixed(1)} cm; halbe Breite ${[a, b].map((q) => q.max.x.toFixed(3)).join(' / ')} m)`);
  });
}

// Schatten wirft nur die Hülle (models/blech.js huelle: der Anfang des Index), was darauf liegt, sieht man dort nicht:
// Ihre Silhouette, von schräg oben wie aus der Sonne, ist die des ganzen Wagens (Sattelzug mit Plane, Schwertransport
// mit Ladung: Beide werfen ihren eigenen Schatten; die Leisten der Plane stehen vier Zentimeter vor ihr)
for (const { k, g, stufe, name } of [...formen, ...stehend]) {
  const [ganz, huelle] = [g.index.count, g.userData.huelle].map((bis) => [...dreiecke(g, bis), ...(DAZU[k] ? dreiecke(DAZU[k][stufe]) : [])]);
  let fehlt = 0;
  for (const [x, y, zz] of [[0.6, 1, 0.5], [-1, 0.7, 0.2], [0.2, 0.5, -1], [0.1, 1, 0.05]]) {
    const auge = [x, y, zz].map((v) => v * 24);
    const [A, B] = [ganz, huelle].map((T) => blick(T, auge, [0, 1, 0], lang(k) ? 40 : 16, 240).flaeche);
    fehlt = Math.max(fehlt, 1 - B / A);
  }
  ok(g.userData.huelle > 0 && huelle.length < ganz.length * 0.95 && fehlt < 0.015, `${name}: ${huelle.length} von ${ganz.length} Dreiecken werfen Schatten, der Schatten verliert ${(fehlt * 100).toFixed(1)} % seiner Fläche`);
}

// --- 2. Räder -------------------------------------------------------------------------------------------------
console.log('2. Räder');
const werfer = new THREE.Raycaster();
const beidseitig = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
/** Treffer eines Strahls im Netz g, der Reihe nach: { d (m), teil, lage }. */
const strahl = (g, von, richtung) => {
  werfer.set(new THREE.Vector3(...von), new THREE.Vector3(...richtung).normalize());
  return werfer.intersectObject(new THREE.Mesh(g, beidseitig)).map((h) => ({ d: h.distance, teil: teil(g, h.face.a), lage: g.attributes.lage?.getX(h.face.a) }));
};
for (const { k, n, g, stufe, name } of formen.map((q) => ({ ...q, n: netze.find((x) => x.k === q.k).n }))) {
  const { position: P, lage: LA } = g.attributes;
  let unten = Infinity;
  let aussen = 0;
  let breit = 0;
  for (let i = 0; i < P.count; i++) {
    const s = teil(g, i);
    breit = Math.max(breit, Math.abs(P.getX(i)) * (s === 'reifen' ? 0 : 1));
    if (s !== 'reifen') continue;
    unten = Math.min(unten, P.getY(i));
    aussen = Math.max(aussen, Math.abs(P.getX(i)));
  }
  ok(Math.abs(unten) < 0.01, `${name}: Räder stehen auf dem Boden (Unterkante ${(unten * 100).toFixed(1)} cm)`);
  ok(aussen <= breit + 0.005, `${name}: Räder ragen nicht über die Flanke (${aussen.toFixed(3)} gegen ${breit.toFixed(3)} m)`);
  const typ = CAR_TYPES[{ polizei: 'kombi', begleit: 'transporter' }[k] ?? k];
  const achsen = lang(k) ? RAEDER.map(([u, r]) => [u - TRUCK_L / 2, r]) : typ.axles.map((u) => [u - typ.L / 2, typ.wr]);
  // Kein Reifen steckt durch das Blech: Von oben trifft man über jedem Rad zuerst den Wagen. (Fern sitzen die Räder als
  // Scheiben vor dem Blech, das dort keinen Radlauf hat. Der Sattelzug hat an den hinteren Achsen nur Kotflügel.)
  if (typ && stufe < 2) {
    const durch = achsen.filter(([z, r]) => [0.02, 0.1, 0.18].some((ein) => [-0.6, -0.3, 0, 0.3, 0.6].some((q) => ['reifen', 'felge'].includes(strahl(g, [typ.half - 0.02 - ein, 5, z + q * r], [0, -1, 0])[0]?.teil))));
    ok(durch.length === 0, `${name}: kein Reifen steckt durch das Blech (${durch.map(([z]) => z.toFixed(2)).join(', ') || 'alle verdeckt'})`);
  }
  // Es dreht sich nur, was zu einem Rad gehört (Attribut lage, z und w: seine Achse), und jede Achse ist eine der Räder;
  // die Räder der Fernform stehen (models/vehicles.js formNach)
  const rollend = new Set();
  const falsch = new Set();
  let ausserhalb = 0;
  let mitte = 0;
  for (let i = 0; i < P.count; i++) {
    if (!(LA.getW(i) > 0)) continue;
    rollend.add(teil(g, i));
    const [z, y] = [LA.getZ(i), LA.getW(i)];
    const r = Math.hypot(P.getZ(i) - z, P.getY(i) - y);
    if (r > y + 1e-3) ausserhalb++;
    if (!achsen.some(([az, ar]) => Math.abs(az - z) < 1e-3 && Math.abs(ar - y) < 1e-3)) falsch.add(`${z.toFixed(2)}/${y.toFixed(3)}`);
    if (teil(g, i) === 'reifen' && r > y * 0.97) mitte++;
  }
  if (stufe === 2) ok(rollend.size === 0, `${name}: die Räder stehen (${[...rollend].join(', ')})`);
  else {
    const erlaubt = ['reifen', 'felge', 'felgeTief', 'chrom', 'lippe', 'rahmen'];
    ok(rollend.has('reifen') && [...rollend].every((q) => erlaubt.includes(q)) && ausserhalb === 0 && falsch.size === 0 && mitte > 40,
      `${name}: Es drehen sich ${[...rollend].join(', ')} um die ${achsen.length} Achsen, nichts sonst (außerhalb des Rads ${ausserhalb}, fremde Achsen ${[...falsch].join(' ') || 'keine'})`);
  }
  if (stufe > 0) continue;
  // Nach einer Teilung (von Speiche zu Speiche) beginnt der Winkel von vorn (models/vehicles.js rolle): Das Rad muss dann
  // aussehen wie vorher, sonst zuckt es; auf halbem Weg muss es anders aussehen, sonst sähe man es nicht rollen
  const [z, r] = achsen[0];
  const bild = (dreh) => Array.from({ length: 240 }, (_, i) => {
    const w = (Math.floor(i / 4) / 60) * Math.PI * 2 + dreh;
    const a = r * [0.3, 0.42, 0.5, 0.58][i % 4];
    // (der Bremssattel steht still: Er zählt wie die Scheibe, auf der er sitzt)
    return strahl(g, [2, r - a * Math.cos(w), z + a * Math.sin(w)], [-1, 0, 0])[0]?.teil.replace('sattel', 'chrom');
  });
  const [b0, b1, bh] = [0, n.rad.teilung, n.rad.teilung / 2].map(bild);
  const gleich = (b) => b.filter((q, i) => q === b0[i]).length / b0.length;
  ok(n.rad.r === r && gleich(b1) > 0.95 && gleich(bh) < 0.8, `${name}: nach einer Teilung (${((n.rad.teilung * 180) / Math.PI).toFixed(0)}°) sieht das Rad aus wie vorher (${(gleich(b1) * 100).toFixed(0)} % gleich, auf halbem Weg ${(gleich(bh) * 100).toFixed(0)} %)`);
}

// Fahrgestell des Sattelzugs. Der Eigentümer nach der Testfahrt (17.12.2026, Bild von hinten aus dem Wagen): „Beim LKW
// gibt es nur Reifen, aber kein Fahrgestell“ – die Räder standen frei unter dem Rahmen, der Unterfahrschutz hing in der
// Luft, zwischen den Rädern sah man unter dem Wagen durch. Geprüft wird mit Strahlen durch das Netz (erster Treffer),
// in jeder Form: von unten an jeder Achse (in der Mitte und kurz vor beiden Rädern), von der Seite zwischen den Achsen,
// an Haltern, Stützfüßen und Palettenkasten, von hinten auf der Mittellinie.
{
  /** Erster Treffer eines Strahls von (x, y, u) in Richtung d im Netz g: Entfernung in Metern (Infinity: keiner). */
  const treffer = (g, [x, y, u], d) => strahl(g, [x, y, u - TRUCK_L / 2], d)[0]?.d ?? Infinity;
  const AUF = [0, 1, 0];
  const VON_RECHTS = [-1, 0, 0];
  const VON_HINTEN = [0, 0, -1];
  const nahe = (a, b, tol = 0.03) => Math.abs(a - b) <= tol;
  const auflieger = RAEDER.filter(([u]) => u > 6);
  /** Was dem Netz g am Fahrgestell fehlt (leer: alles da). nah: auch die Teile, die die Fernform nicht hat. */
  const maengel = (g, nah) => {
    const fehlt = [];
    // Achse: von unten trifft der Strahl zuerst ihre Unterkante (höchstens 15 cm unter der Radmitte), in der Mitte und
    // 5 cm vor der Innenseite beider Räder
    for (const [u, r, wdt] of RAEDER) {
      const innen = 1.25 - wdt - 0.02;
      const da = [-(innen - 0.05), 0, innen - 0.05].every((x) => {
        const h = treffer(g, [x, 0, u], AUF);
        return h >= r - 0.15 && h <= r;
      });
      if (!da) fehlt.push(`Achse bei ${u} m`);
    }
    // Halter des Unterfahrschutzes: zwischen seiner Oberkante (0,675) und dem Rahmen (0,97), von der Seite getroffen
    for (const s of [1, -1]) {
      const d = treffer(g, [2 * s, 0.82, 16.45], [-s, 0, 0]);
      if (!(d > 1.3 && d < 1.6)) fehlt.push(`Halter des Unterfahrschutzes ${s > 0 ? 'rechts' : 'links'}`);
    }
    // kein Durchblick: von der Seite zwischen den Achsen des Aufliegers (in der Lücke zwischen zwei Reifen, auf halber
    // Höhe zwischen Achse und Rahmen) trifft der Strahl den Längsträger der zugewandten Seite
    for (let i = 0; i + 1 < auflieger.length; i++) {
      const u = (auflieger[i][0] + auflieger[i + 1][0]) / 2;
      const d = treffer(g, [2, 0.8, u], VON_RECHTS);
      if (!(d > 1.2 && d < 1.6)) fehlt.push(`Längsträger zwischen den Achsen bei ${u.toFixed(2)} m (Durchblick von der Seite)`);
    }
    // … und von hinten auf der Mittellinie in Höhe der Radmitte die letzte Achse (nicht erst die Zugmaschine)
    const letzte = auflieger[auflieger.length - 1];
    const dH = treffer(g, [0, letzte[1], TRUCK_L + 1], VON_HINTEN);
    if (!nahe(dH, TRUCK_L + 1 - letzte[0], 0.15)) fehlt.push('Durchblick von hinten bis unter die Zugmaschine');
    // Stützfüße (unter dem Seitenschutz zu sehen) und Palettenkasten, von der Seite
    if (!(treffer(g, [2, 0.5, 6.6], VON_RECHTS) < 1.4)) fehlt.push('Stützfuß');
    if (!(treffer(g, [2, 0.6, 9.6], VON_RECHTS) < 1.0)) fehlt.push('Palettenkasten');
    if (nah) {
      // Achsbock: unter dem Längsträger kurz vor jeder Achse des Aufliegers (von unten zuerst getroffen, unter der Achse)
      for (const [u, r] of auflieger) if (!(treffer(g, [0.55, 0, u - 0.3], AUF) < r)) fehlt.push(`Achsbock bei ${u} m`);
      // Fußplatte: breiter als der Stützfuß (9 cm neben seiner Mitte von unten getroffen)
      if (!(treffer(g, [0.68 + 0.09, 0, 6.6], AUF) < 0.4)) fehlt.push('Fußplatte');
    }
    return fehlt;
  };
  /** Das Netz ohne die Flächen des Fahrgestells (Gegenprobe): wie der Sattelzug bis zum 17.12.2026. */
  const ohneFahrgestell = (g) => {
    const P = g.attributes.position;
    const I = g.index.array;
    const bleibt = [];
    for (let t = 0; t < I.length; t += 3) {
      const e = [I[t], I[t + 1], I[t + 2]];
      const was = teil(g, e[0]);
      const alle = (f) => e.every((i) => f(Math.abs(P.getX(i)), P.getY(i), P.getZ(i) + TRUCK_L / 2));
      const weg = (was === 'rahmen' && alle((x, y, u) => y <= 0.975 && u >= 1 && x <= 1.15)) // Achsen, Längsträger, Achsböcke
        || (was === 'felge' && alle((x, y, u) => y <= 0.975 && u >= 6 && x >= 0.45 && x <= 0.8)) // Halter, Stützfüße
        || (was === 'lippe' && alle((x, y, u) => y >= 0.44 && y <= 0.975 && x <= 1.11 && u >= 8.29 && u <= 10.91)); // Kasten
      if (!weg) bleibt.push(...e);
    }
    const out = g.clone();
    out.setIndex(bleibt);
    return out;
  };
  for (const { g, stufe, name } of [...formen, ...stehend].filter((q) => lang(q.k))) {
    const nah = stufe < 2;
    const fehlt = maengel(g, nah);
    ok(fehlt.length === 0, `${name}: Fahrgestell – Achsen von Rad zu Rad, Halter des Unterfahrschutzes, Längsträger, Stützfüße, Palettenkasten${nah ? ', Achsböcke, Fußplatten' : ''}; kein Durchblick unter dem Auflieger${fehlt.length ? ' – es fehlt: ' + fehlt.join('; ') : ''}`);
    const alt = ohneFahrgestell(g);
    const weg = (g.index.count - alt.index.count) / 3;
    const gegen = maengel(alt, nah);
    const soll = RAEDER.length + 2 + (auflieger.length - 1) + 1 + 2 + (nah ? auflieger.length + 1 : 0);
    ok(gegen.length === soll, `${name}, Gegenprobe ohne die ${weg} Dreiecke des Fahrgestells (der Sattelzug bis zum 17.12.2026): ${gegen.length} von ${soll} Mängeln erkannt${gegen.length === soll ? '' : ' – gemeldet: ' + gegen.join('; ')}`);
  }
}

// --- 3. Zeichnen ----------------------------------------------------------------------------------------------
console.log('3. Zeichnen');
const sichtbar = (v) => {
  const m = [];
  v.group.traverseVisible((o) => o.isMesh && o !== v.ground && !(v.blinkL === o || v.blinkR === o) && m.push(o));
  return m;
};
const aufrufe = (ms) => ms.reduce((s, o) => s + (Array.isArray(o.material) ? o.geometry.groups.length : 1), 0);
// Aufrufe nah und mittel (fern) je Art, so viele wie vor dem 23.12.2026, der Schwertransport einer weniger (seine
// Rücklichter gehören jetzt zum Netz)
const SOLL = { lkw: [5, 3], polizei: [5], begleit: [4], schwer: [3] };
for (const kind of [...Object.keys(CAR_TYPES), 'lkw', 'polizei', 'begleit', 'schwer']) {
  const v = new Vehicle(kind, { color: 0x3f8fd0, plate: 'FD-BR 1', company: 0 });
  const [nahSoll, fernSoll] = SOLL[kind] ?? [2, 1];
  const { formen: F } = netze.find((q) => q.k === kind);
  for (const stufe of [0, 1]) {
    v.formNeu = true;
    v.formNach(stufe ? MITTE.ab + 5 : MITTE.ab - 5);
    const da = sichtbar(v);
    ok(aufrufe(da) === nahSoll && da.includes(v.koerper) && v.koerper.geometry === F[stufe] && v.koerper.material === v.fernMats[0], `${kind} ${FORM[stufe]}: ${aufrufe(da)} Aufrufe, Körper mit dem Material der Palette`);
  }
  v.setBrake(true);
  ok(v.koerper.material === v.fernMats[1], `${kind}: Bremslicht über die zweite Zeile der Palette`);
  v.setBrake(false);
  v.formNeu = true;
  v.formNach(FERN.ab + 20);
  const fern = sichtbar(v);
  if (fernSoll) {
    ok(fern.every((o) => v.fern.includes(o)) && aufrufe(fern) === fernSoll && v.fern[0].geometry === F[2] && v.fern[0].material === v.fernMats[0], `${kind}: in der Ferne nur die Fernform (${aufrufe(fern)} ${aufrufe(fern) === 1 ? 'Aufruf' : 'Aufrufe'}, dasselbe Material)`);
    v.setBrake(true);
    ok(v.fern[0].material === v.fernMats[1], `${kind}: Bremslicht auch fern`);
    v.setBrake(false);
  } else ok(!v.fern && aufrufe(fern) === nahSoll && v.koerper.geometry === F[1], `${kind}: bleibt bei der mittleren Form (selten, eigene Lichter)`);
  // Die Schattenkarte zeichnet nur die Hülle, danach ist das Netz wieder ganz
  const g = v.koerper.geometry;
  v.koerper.onBeforeShadow(null, v.koerper, null, null, g, null, null);
  const imSchatten = g.drawRange.count;
  v.koerper.onAfterShadow(null, v.koerper, null, null, g, null, null);
  ok(imSchatten === g.userData.huelle && g.drawRange.count === Infinity, `${kind}: im Schatten nur die Hülle (${imSchatten / 3} Dreiecke), im Bild alles`);
  if (kind === 'schwer') {
    // (bis zum 17.12.2026 brachte der Tieflader sechs eigene Reifen ohne Felge mit: Sie steckten halb in den Rädern,
    // die das Netz des Sattelzugs seit Paket B7 selbst hat)
    v.cargo.geometry.computeBoundingBox();
    const unten = v.cargo.geometry.boundingBox.min.y;
    ok(unten > 0.5, `schwer: Der Tieflader bringt keine zweiten Räder mit (tiefstes Teil der Ladung ${(unten * 100).toFixed(1)} cm über der Straße; Räder und Fahrgestell kommen aus dem Netz des Sattelzugs)`);
  }
}

// --- 4. Geparkte Autos und Lkw --------------------------------------------------------------------------------
console.log('4. Geparkte Autos und Lkw');
// Budget je Form; der SUV hat ein paar mehr, die Radlaufleisten. Der Lkw (ohne Plane) steht nur in den Wartespuren der
// Terminals, höchstens sieben auf einmal.
const GEPARKT = { klein: [1960, 520], kompakt: [1930, 520], suv: [2190, 560], lkw: [3200, 1050] };
const LEUTE = ['jacke', 'gesicht', 'haare', 'jacke2', 'gesicht2', 'haare2'];
const geparkt = { bild: 0, huelle: 0 };
const LAMPEN = { tail: 0x5a1414, head: 0x9a9a9a };
for (const q of stehend) q.netze = q.k === 'lkw' ? parkLkwNetze(LAMPEN, q.stufe === 2) : parkNetze(CAR_TYPES[q.k], LAMPEN, q.stufe === 2);
for (const { k, stufe, name, g, netze: t } of stehend) {
  const N = [t.lack, t.glas, t.rest];
  const n = N.reduce((a, q) => a + q.attributes.position.count / 3, 0);
  if (stufe === 1 && k !== 'lkw') {
    geparkt.bild += n;
    geparkt.huelle += g.userData.huelle / 3;
  }
  const budget = GEPARKT[k][stufe - 1];
  ok(n <= budget && n === g.index.count / 3 && N.every((q) => !q.index && !!q.attributes.color), `${name}: ${n} Dreiecke ohne Index mit Ecken-Farben (Budget ${budget})`);
  const farben = (q) => Array.from({ length: q.attributes.color.count }, (_, i) => [0, 1, 2].map((j) => q.attributes.color.array[i * 3 + j]));
  const c = farben(t.lack);
  const weiss = c.filter((q) => q.every((v) => v === 1)).length;
  ok(weiss > c.length / 2 && c.every(([a, b, d]) => a === b && b === d), `${name}: Lack weiß, Fugen und Schatten grau (die Instanzfarbe färbt ihn), ${weiss} von ${c.length} Ecken ganz weiß`);
  // Der Eigentümer, 21.11.2026: „Parkende Autos sollten kein aktives Rücklicht haben“
  const [ruck, vorn] = [LAMPEN.tail, LAMPEN.head].map((h) => new THREE.Color(h).toArray());
  const rest = farben(t.rest);
  const da = (f) => rest.some((q) => q.every((v, j) => Math.abs(v - f[j]) < 1e-3));
  const grell = rest.filter(([r, a, b]) => r > 0.3 && a < 0.1 && b < 0.1).length;
  ok(da(ruck) && da(vorn) && grell === 0, `${name}: Lichter aus (${grell} Ecken leuchten rot)`);
  // Niemand sitzt darin (fern saßen zuerst noch Leute im geparkten Wagen, einen Millimeter vor der Scheibe). Sitze und
  // Spiegel gehören zum Netz des Glases: Bei den matten Teilen standen sie aus dem Cockpit pechschwarz vor der Scheibe,
  // in der sich der Himmel spiegelt (Durchsicht vom 23.12.2026)
  const teile = Array.from({ length: g.index.count / 3 }, (_, i) => teil(g, g.index.array[i * 3]));
  const zahl = (...wer) => teile.filter((q) => wer.includes(q)).length;
  ok(zahl(...LEUTE) === 0 && t.glas.attributes.position.count / 3 === zahl('glas', 'glasHell', 'sitz') && (stufe === 2 || (zahl('sitz') > 0 && (k === 'lkw' || zahl('glasHell') > 0))),
    `${name}: niemand am Steuer, beim Glas ${zahl('glas')} Dreiecke Scheiben, ${zahl('sitz')} Sitze, ${zahl('glasHell')} Spiegel`);
  ok(zahl('schild') >= 4 && zahl('schildFeld') >= 4, `${name}: Kennzeichen vorn und hinten`);
  // Die Hülle steht in jedem Netz vorn, dahinter die Kleinteile: Nur sie wirft im Ort einen Schatten (kit/citycore.js)
  const huelle = N.map((q) => q.userData.huelle);
  ok(huelle.reduce((a, b) => a + b, 0) === g.userData.huelle && N.every((q, i) => huelle[i] >= 0 && huelle[i] <= q.attributes.position.count), `${name}: je Netz zuerst die Hülle (Lack, Glas, Rest: ${huelle.map((q) => q / 3).join(', ')} Dreiecke)`);
  const box = N.reduce((a, q) => a.union(new THREE.Box3().setFromBufferAttribute(q.attributes.position)), new THREE.Box3());
  const F = netze.find((q) => q.k === k).formen[stufe].boundingBox;
  ok(['x', 'y', 'z'].every((q) => Math.abs(box.max[q] - F.max[q]) < 0.03 && Math.abs(box.min[q] - F.min[q]) < 0.03), `${name}: so groß wie der fahrende (${(box.max.z - box.min.z).toFixed(2)} × ${(box.max.x - box.min.x).toFixed(2)} × ${box.max.y.toFixed(2)} m)`);
}
// In einem Ort stehen bis zu 185 geparkte Autos. Gezeichnet werden sie dreimal: im Bild ganz, in den beiden Schattenkarten
// der Sonne nur ihre Hülle (kit/citycore.js); bis zum 23.12.2026 waren es dreimal alle 1.748 + 1.712 + 1.748 Dreiecke
{
  const [jetzt, vorher] = [geparkt.bild + 2 * geparkt.huelle, 3 * (1748 + 1712 + 1748)];
  ok(jetzt <= 0.7 * vorher, `alle drei Autos im Bild und in beiden Schattenkarten: ${jetzt} Dreiecke, ${((100 * jetzt) / vorher).toFixed(0)} % von vor dem 23.12.2026 (${vorher})`);
}
// Rund: Zwischen zwei Ecken der Reifen liegen höchstens 20 Grad, an der Kante der Radläufe höchstens 16 (am SUV ist es der
// Innenrand der Leiste). Mit 30 Grad standen sie als Zwölfecke am Straßenrand; so grob ist die mittlere Form des Verkehrs
// (ab 40 m), an ihr zeigt sich, dass die Prüfung es merkt.
{
  /** Größter Winkel zwischen zwei Ecken auf dem Kreis um (z, y) mit Radius r, gemessen vom Boden aus zwischen w0 und w1 Grad. */
  const knick = (g, [z, y], r, spiel, zaehlt, w0, w1) => {
    const P = g.attributes.position;
    const W = [w0, w1];
    for (let i = 0; i < P.count; i++) {
      const [a, b] = [P.getZ(i) - z, P.getY(i) - y];
      if (!zaehlt(i, P.getX(i)) || Math.abs(Math.hypot(a, b) - r) > spiel) continue;
      const w = ((Math.atan2(a, -b) * 180) / Math.PI + 360) % 360;
      if (w > w0 && w < w1) W.push(w);
    }
    W.sort((a, b) => a - b);
    return Math.max(...W.slice(1).map((w, i) => w - W[i]));
  };
  const messen = (k, g) => {
    const typ = CAR_TYPES[k];
    const achsen = typ ? typ.axles.map((u) => [u - typ.L / 2, typ.wr]) : RAEDER.map(([u, r]) => [u - TRUCK_L / 2, r]);
    const reifen = Math.max(...achsen.map(([z, r]) => knick(g, [z, r], r, 0.002, (i, x) => x > 0.6 && teil(g, i) === 'reifen', 0, 360)));
    // (am Sattelzug hat nur das Fahrerhaus einen Radlauf)
    const rand = typ ? typ.wr + (typ.luft ?? 0.055) : RAEDER[0][1] + 0.08;
    const lauf = Math.max(...achsen.slice(0, typ ? 2 : 1).map(([z, r]) => knick(g, [z, r], rand, 0.016, (i, x) => x > 0.6 && ['lack', 'lippe'].includes(teil(g, i)), 90, 270)));
    return [reifen, lauf];
  };
  for (const { k, name, g } of stehend.filter((q) => q.stufe === 1)) {
    const [reifen, lauf] = messen(k, g);
    const [r0, l0] = messen(k, netze.find((q) => q.k === k).formen[1]);
    ok(reifen <= 20.1 && lauf <= 16, `${name}: Reifen und Radläufe rund (höchstens ${reifen.toFixed(0)}° und ${lauf.toFixed(0)}° von Ecke zu Ecke)`);
    ok(r0 > 25 && l0 > 25, `${name}, Gegenprobe an der mittleren Form des Verkehrs: ${r0.toFixed(0)}° und ${l0.toFixed(0)}°`);
  }
}
// Kein Blick durch das Rad: von vorn und von hinten, aus der Höhe des Cockpits und der Drohne, trifft jeder Strahl auf ein
// Rad zuerst eine Vorderseite (eine Rückseite zeichnet das Spiel nicht: Dort sähe man das Pflaster dahinter). Gegenprobe
// ohne die Lauffläche über der Achse, so waren die Räder bis zum 23.12.2026.
{
  const durchs = (g, achsen, half) => {
    const netz = new THREE.Mesh(g, beidseitig);
    const [von, hin, d] = [0, 1, 2].map(() => new THREE.Vector3());
    let zahl = 0;
    for (const [z, r] of achsen) for (const seite of [1, -1]) for (const grad of [-24, -9, 9, 24, 156, 171, 189, 204]) for (const [weit, hoch] of [[9, 1.25], [7, 3.3], [6, 5]]) {
      const w = (grad * Math.PI) / 180;
      von.set(seite * half + Math.sin(w) * weit, hoch, z + Math.cos(w) * weit);
      for (const x of [0.03, 0.09, 0.15, 0.21]) for (const y of [0.15, 0.45, 0.8, 1.2, 1.6]) for (const q of [-0.8, -0.4, 0, 0.4, 0.8]) {
        hin.set(seite * (half - x), r * y, z + r * q);
        if (Math.hypot(q, y - 1) > 0.97) continue;
        werfer.set(von, d.copy(hin).sub(von).normalize());
        const [erster] = werfer.intersectObject(netz);
        if (erster && erster.face.normal.dot(d) > 0 && teil(g, erster.face.a) === 'reifen') zahl++;
      }
    }
    return zahl;
  };
  const ohneDach = (g, achsen) => {
    const P = g.attributes.position;
    const bleibt = [];
    for (let t = 0; t < g.index.count; t += 3) {
      const e = [0, 1, 2].map((j) => g.index.array[t + j]);
      const X = e.map((i) => P.getX(i));
      const weg = teil(g, e[0]) === 'reifen' && Math.max(...X) - Math.min(...X) > 0.05 && achsen.some(([z, r]) => e.every((i) => P.getY(i) > r - 0.002 && Math.abs(P.getZ(i) - z) < r + 0.002));
      if (!weg) bleibt.push(...e);
    }
    return g.clone().setIndex(bleibt);
  };
  for (const { k, name, g } of stehend.filter((q) => q.stufe === 1 && q.k !== 'lkw')) {
    const typ = CAR_TYPES[k];
    const achsen = typ.axles.map((u) => [u - typ.L / 2, typ.wr]);
    const zahl = durchs(g, achsen, typ.half);
    ok(zahl === 0, `${name}: kein Blick durch ein Rad (${zahl} Strahlen)`);
    if (k !== 'klein') continue;
    const alt = durchs(ohneDach(g, achsen), achsen, typ.half);
    ok(alt > 0, `${name}, Gegenprobe ohne die Lauffläche über der Achse: ${alt} Strahlen gehen hindurch`);
  }
}

// --- 5. Aufgesetzte Flächen -------------------------------------------------------------------------------------
// (Audit 9, Befund RD3, 16.12.2026) Laufschrift der Polizei in der Heckscheibe, Kennzeichen, die Folie „POLIZEI“ auf
// den Flanken, Tafeln und Aufkleber sind eigene flache Netze vor der Karosserie. Gemessen längs ihrer Normalen gegen das
// echte Netz der Karosserie (Strahl von außen) liegt jeder Punkt ihrer Fläche – bei der Folie, wo die Schrift steht –
// 1 bis 40 mm davor, und so parallel zur Fläche, dass der Abstand über ein Teil um höchstens 15 mm schwankt: nichts
// steckt darin, nichts steht schräg ab. (Das Kennzeichen ist flach, der Stoßfänger dahinter gewölbt: An den Enden steht
// es bis 4 cm vor ihm, wie an einem echten Wagen.) (Bis Audit 9 lag die Laufschrift seit B7 28° flacher als die Scheibe: oben 5 cm
// darin.)
console.log('5. Aufgesetzte Flächen');
{
  const linie = new THREE.Ray();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const p = new THREE.Vector3();
  const dreieck = new THREE.Triangle();
  /** Alle Dreiecke der Netze ziele am Platz, je mit ihrem Rahmen (so bleiben für einen Strahl nur die in seiner Nähe). */
  const platten = (ziele) => ziele.flatMap((o) => {
    const { position: P } = o.geometry.attributes;
    const I = o.geometry.index?.array ?? [...Array(P.count).keys()];
    const ecke = (i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
    return Array.from({ length: I.length / 3 }, (_, t) => {
      const E = [0, 1, 2].map((k) => ecke(I[t * 3 + k]));
      return { E, rahmen: new THREE.Box3().setFromPoints(E) };
    });
  });
  // Abstände der Punkte eines Teils (je Dreieck ein Raster mit m Teilen je Seite) zu den Dreiecken ziele (platten);
  // schrift(u): nur dort, wo gedruckt ist
  const treffer = new THREE.Vector3();
  const abstaende = (teil, ziele, schrift, m = 8) => {
    const g = teil.geometry;
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const idx = g.index ? g.index.array : [...Array(pos.count).keys()];
    const r = { min: Infinity, max: -Infinity, ohne: 0, n: 0 };
    for (let f = 0; f < idx.length; f += 3) {
      a.fromBufferAttribute(pos, idx[f]).applyMatrix4(teil.matrixWorld);
      b.fromBufferAttribute(pos, idx[f + 1]).applyMatrix4(teil.matrixWorld);
      c.fromBufferAttribute(pos, idx[f + 2]).applyMatrix4(teil.matrixWorld);
      dreieck.set(a, b, c).getNormal(n);
      if (n.length() < 0.5) continue; // (ein Dreieck ohne Fläche)
      const nahebei = new THREE.Box3().setFromPoints([1, -1].flatMap((s) => [a, b, c].map((q) => q.clone().addScaledVector(n, s * 0.5)))).expandByScalar(1e-3);
      const dort = ziele.filter((z) => z.rahmen.intersectsBox(nahebei));
      for (let i = 0; i <= m; i++) {
        for (let j = 0; j <= m - i; j++) {
          const [wa, wb] = [i / m, j / m];
          const wc = 1 - wa - wb;
          if (schrift && !schrift(uv.getX(idx[f]) * wa + uv.getX(idx[f + 1]) * wb + uv.getX(idx[f + 2]) * wc)) continue;
          p.set(0, 0, 0).addScaledVector(a, wa).addScaledVector(b, wb).addScaledVector(c, wc);
          linie.set(p.addScaledVector(n, 0.5), n.clone().negate());
          let weit = Infinity;
          for (const { E } of dort) if (linie.intersectTriangle(...E, true, treffer)) weit = Math.min(weit, treffer.distanceTo(linie.origin));
          r.n++;
          if (weit > 1) r.ohne++;
          else {
            r.min = Math.min(r.min, weit - 0.5);
            r.max = Math.max(r.max, weit - 0.5);
          }
        }
      }
    }
    return r;
  };
  const mm = (x) => (x * 1000).toFixed(1);
  for (const kind of [...Object.keys(CAR_TYPES), 'lkw', 'polizei', 'begleit', 'schwer']) {
    const v = new Vehicle(kind, { color: 0x3f8fd0, plate: 'FD-BR 1', company: 0 });
    v.setFern(false);
    if (v.police) v.setPoliceText('POLIZEI GIFHORN');
    v.group.updateMatrixWorld(true);
    const ziele = () => platten([v.koerper, v.trailer, v.cargo].filter(Boolean));
    const Z = ziele();
    const teile = [['Kennzeichen', v.plate, null]];
    // Tafeln der Transporter und Wohnmobile, Aufkleber der Pkw (seit dem 22.12.2026, models/aufschriften.js)
    if (v.tafel) teile.push(['Tafel', v.tafel, null]);
    if (v.kleber) teile.push(['Aufkleber', v.kleber, null]);
    if (v.police) {
      teile.push(['Laufschrift', v.display, null]);
      // die Folie: das einzige durchsichtige Netz mit Bild außer der Laufschrift; „POLIZEI“ steht auf 22 … 78 % ihrer Länge
      const folie = v.group.children.filter((o) => o.isMesh && o !== v.display && o !== v.plate && o !== v.ground && o.material.map && o.material.transparent);
      ok(folie.length === 1, `${kind}: ${folie.length} Folien statt einer`);
      if (folie.length) teile.push(['Folie', folie[0], (u) => u >= 0.22 && u <= 0.78]);
    }
    for (const [name, teil, schrift] of teile) {
      const r = abstaende(teil, Z, schrift);
      ok(r.n > 0 && !r.ohne && r.min >= 0.001 && r.max <= 0.041 && r.max - r.min <= (name === 'Kennzeichen' ? 0.032 : 0.015),
        `${kind}: ${name} ${mm(r.min)} … ${mm(r.max)} mm vor der Karosserie (${r.ohne} von ${r.n} Punkten ohne Fläche dahinter)`);
    }
    // Blinker (eigene Netze, models/gesicht.js blinker): nah und mittel liegen sie auf Leuchte, Blech und Spiegel; fern
    // steht vorn wie hinten ein Feld von gut einem halben Meter vor dem Wagen, in seiner Hälfte. Je Form ihr eigenes Netz.
    // (Mittel ragen sie am Rand der Leuchte zwei Zentimeter über sie hinaus, am Wohnmobil über die runde Kante des
    // Aufbaus: Dort liegt das Blech tiefer. Bis zum 23.12.2026 steckte der Streifen am Spiegel 1 cm im Gehäuse.)
    const groesse = [];
    for (const form of [0, 1, 2]) {
      if (form < 2) v.setStufe(form);
      else if (v.fern) v.setFern(true);
      else continue;
      const wagen = new THREE.Box3().setFromObject(form < 2 ? v.koerper : v.fern[0]);
      const blech = form < 2 ? ziele() : null;
      const seiten = [v.blinkL, v.blinkR].map((teil, i) => {
        teil.geometry.computeBoundingBox();
        const { min, max } = teil.geometry.boundingBox;
        const r = form < 2 ? abstaende(teil, blech, null, 3) : { min: wagen.min.z - min.z, max: max.z - wagen.max.z, ohne: 0, n: 1 };
        const inSeiner = i ? min.x > 0 : max.x < 0;
        const gut = form < 2 ? !r.ohne && r.min >= 0.001 && r.max <= [0.041, 0.08][form] : r.min > 0 && r.max > 0 && Math.min(r.min, r.max) < 0.06 && max.x - min.x > 0.5;
        return { gut: gut && inSeiner && r.n > 0, r, breit: max.x - min.x };
      });
      groesse.push(v.blinkL.geometry);
      ok(seiten.every((q) => q.gut), `${kind}: Blinker ${FORM[form]} ${seiten.map(({ r }) => `${mm(r.min)} … ${mm(r.max)} mm`).join(' und ')} vor der Karosserie, jeder auf seiner Seite (${seiten.map(({ r }) => r.ohne).join(' + ')} Punkte ohne Fläche dahinter)`);
    }
    ok(new Set(groesse).size === groesse.length, `${kind}: je Form eigene Blinker (${groesse.length})`);
  }
}

console.log('6. Zwei Farben in einer Ebene');
{
  // Alles, was eine Form zeichnet, als Dreiecke mit ihrer Farbe. Was in der Tiefe zum Auge rückt (Attribut lage,
  // Tiefenversatz eines eigenen Netzes), trennt das Bild auch in derselben Ebene: Es zählt hier 0,7 mm weiter vorn
  const farbig = (v, netze) => netze.flatMap((o) => {
    const { position: P, uv: U, lage: LA, color: C } = o.geometry.attributes;
    const I = o.geometry.index?.array ?? [...Array(P.count).keys()];
    const m = [o.material].flat()[0];
    const out = [];
    for (let t = 0; t < I.length; t += 3) {
      const p = [0, 1, 2].map((q) => new THREE.Vector3().fromBufferAttribute(P, I[t + q]));
      const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
      if (n.length() < 1e-9) continue;
      n.normalize();
      const vor = LA ? LA.getX(I[t]) : m.polygonOffset ? 1 : 0;
      const f = LA ? paletteLesen(v.farbe, Math.round(U.getX(I[t]) * SPALTEN - 0.5)).f : C ? [0, 1, 2].map((k) => C.array[I[t] * C.itemSize + k]) : [0.6, 0.6, 0.6];
      out.push({ p: p.map((q) => q.addScaledVector(n, vor * 0.0007).toArray()), n: n.toArray(), c: [...f, ...f, ...f], g: 0 });
    }
    return out;
  });
  // (mal: das Ganze verkleinert, dann gelten auch Flächen als eine Ebene, die 0,3 mm / mal auseinander liegen)
  const inEiner = (v, T, mal = 1) => {
    const r = { flimmert: 0, wo: '' };
    for (const grad of [0, 35, 90, 145, 180, 270]) for (const y of [0.6, 4]) {
      const w = (grad * Math.PI) / 180;
      const d = v.length * 0.9 + 3;
      const b = blick(T, [Math.sin(w) * d, y, Math.cos(w) * d].map((q) => q * mal), [0, mal, 0], 50, 320);
      if (b.flimmert > 0) r.wo = `${b.wo.split(' / ').map((q) => (q / mal).toFixed(1)).join(' / ')} aus ${grad}°`;
      r.flimmert += b.flimmert;
    }
    return r;
  };
  for (const kind of [...Object.keys(CAR_TYPES), 'lkw', 'polizei', 'begleit', 'schwer']) {
    const v = new Vehicle(kind, { color: 0x3f8fd0, plate: 'FD-BR 1', company: 0 });
    const zahlen = FORM.slice(0, v.fern ? 3 : 2).map((_, stufe) => {
      if (stufe < 2) v.setStufe(stufe);
      return inEiner(v, farbig(v, stufe === 2 ? v.fern : v.group.children.filter((o) => o.visible && o !== v.ground && !o.material.transparent)));
    });
    ok(zahlen.every((r) => r.flimmert <= 8), `${kind}: keine zwei Farben in einer Ebene (${zahlen.map((r, i) => `${FORM[i]} ${r.flimmert.toFixed(0)}${r.flimmert ? ` bei ${r.wo}` : ''}`).join(', ')} Bildpunkte aus zwölf Blicken)`);
    if (kind !== 'kompakt') continue;
    // Gegenprobe: ein dunkles Feld, 12 × 5 cm, genau in der Ebene der Flanke
    v.setStufe(0);
    const [auge, zur] = [new THREE.Vector3(5, 0.62, 0.3), new THREE.Vector3(-1, 0, 0)];
    const da = new THREE.Raycaster(auge, zur).intersectObject(new THREE.Mesh(v.koerper.geometry, new THREE.MeshBasicMaterial()))[0];
    const [n, quer] = [da.face.normal, new THREE.Vector3(0, 0, 1)];
    quer.addScaledVector(n, -quer.dot(n)).normalize();
    const hoch = n.clone().cross(quer);
    const ecke = (a, b) => da.point.clone().addScaledVector(quer, a * 0.06).addScaledVector(hoch, b * 0.025).toArray();
    const feld = [[[-1, -1], [1, -1], [1, 1]], [[-1, -1], [1, 1], [-1, 1]]].map((E) => ({ p: E.map(([a, b]) => ecke(a, b)).reverse(), n: n.toArray(), c: Array(9).fill(0.02), g: 0 }));
    const feld2 = feld.map((t) => ({ ...t, p: [...t.p].reverse() }));
    const r = inEiner(v, [...farbig(v, [v.koerper]), ...feld, ...feld2]);
    ok(r.flimmert > 40, `… Gegenprobe: Ein Feld von 12 × 5 cm in der Ebene der Tür fällt auf (${r.flimmert.toFixed(0)} Bildpunkte bei ${r.wo})`);
  }
  // Was im Ort steht, hat keine Lagen in der Tiefe: Dort muss alles mindestens einen Millimeter vor dem Nächsten liegen
  // (der Sitz im geparkten Lkw lag genau einen vor der Scheibe, 23.12.2026)
  const MAL = 0.3;
  const alsFlaechen = (N) => N.flatMap((g) => {
    const { position: P, color: C } = g.attributes;
    return Array.from({ length: P.count / 3 }, (_, t) => {
      const p = [0, 1, 2].map((q) => new THREE.Vector3().fromBufferAttribute(P, t * 3 + q).multiplyScalar(MAL));
      const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
      return { p: p.map((q) => q.toArray()), n: n.toArray(), c: C.array.subarray(t * 9, t * 9 + 9), g: 0 };
    });
  }).filter((t) => t.n.some((v) => v !== 0));
  for (const { name, k, netze: t } of stehend) {
    const r = inEiner({ length: k === 'lkw' ? TRUCK_L : CAR_TYPES[k].L }, alsFlaechen([t.lack, t.glas, t.rest]), MAL);
    ok(r.flimmert <= 8, `${name}: keine zwei Farben näher als einen Millimeter (${r.flimmert.toFixed(0)} Bildpunkte aus zwölf Blicken${r.flimmert ? `, etwa bei ${r.wo}` : ''})`);
  }
}

console.log('7. Auflagen ohne Risse');
{
  const parkend = stehend.filter((q) => q.stufe === 1);
  const auflagen = [...formen, ...stehend];
  // Ein Riss: Zwei Ränder derselben Farbe und Lage liegen sich auf voller Länge (ab 1 cm) bis auf 0,2 bis 8 mm
  // gegenüber, und die Fläche liegt auf den Außenseiten. (Bei einem schmalen Streifen, einer Fuge, liegt sie dazwischen.)
  const ortsName = (q) => q.map((v) => Math.round(v * 1e4)).join();
  const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mitteVon = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const zugewandt = (m, a, b) => a.reduce((s, v, i) => s + (v - m[i]) * (b[i] - m[i]), 0) > 0;
  const risse = (g) => {
    const { position: P, lage: LA } = g.attributes;
    const I = g.index?.array ?? [...Array(P.count).keys()];
    const raender = new Map();
    for (let t = 0; t < I.length; t += 3) {
      if (!(LA.getX(I[t]) > 0) || LA.getW(I[t]) > 0) continue; // (die Hülle und die Räder)
      const E = [0, 1, 2].map((q) => [P.getX(I[t + q]), P.getY(I[t + q]), P.getZ(I[t + q])]);
      const wer = `${teil(g, I[t])} Lage ${LA.getX(I[t])}`;
      if (!raender.has(wer)) raender.set(wer, new Map());
      const R = raender.get(wer);
      // was zwei Dreiecke teilen, ist kein Rand
      E.forEach((a, q) => {
        const [b, c] = [E[(q + 1) % 3], E[(q + 2) % 3]];
        if (!R.delete(`${ortsName(b)}>${ortsName(a)}`) && weit(a, b) >= 0.01) R.set(`${ortsName(a)}>${ortsName(b)}`, [a, b, c]);
      });
    }
    const funde = [];
    for (const [wer, R] of raender) {
      const K = [...R.values()];
      K.forEach(([a, b, c], i) => {
        for (const [d, e, f] of K.slice(i + 1)) {
          const spalt = Math.max(weit(a, e), weit(b, d));
          const [m, n] = [mitteVon(a, b), mitteVon(d, e)];
          if (spalt < 0.008 && spalt > 0.0002 && !zugewandt(m, n, c) && !zugewandt(n, m, f)) funde.push(`${wer}, ${(spalt * 1000).toFixed(1)} mm bei ${m.map((v) => v.toFixed(2)).join(' / ')}`);
        }
      });
    }
    return funde;
  };
  const alle = auflagen.map(({ name, g }) => ({ name, funde: risse(g) })).filter((q) => q.funde.length);
  ok(alle.length === 0, `${auflagen.length} Formen: nichts, was auf dem Blech liegt, hat einen Riss (${alle.map((q) => `${q.name}: ${q.funde.length}, ${q.funde[0]}`).join('; ') || 'keiner'})`);
  // Gegenprobe: Vom Grill des SUV rückt ein Dreieck an einer Kante, die es mit einem anderen teilt, um einen Millimeter ab
  const g = netze.find((q) => q.k === 'suv').formen[0].toNonIndexed();
  const P = g.attributes.position;
  const E = Array.from({ length: P.count }, (_, i) => [P.getX(i), P.getY(i), P.getZ(i)]);
  const grill = Array.from({ length: P.count / 3 }, (_, t) => t * 3).filter((t) => teil(g, t) === 'einlass');
  const kante = grill.flatMap((t) => [0, 1, 2].map((q) => ({ t, a: E[t + q], b: E[t + ((q + 1) % 3)], c: E[t + ((q + 2) % 3)] })))
    .find(({ t, a, b }) => weit(a, b) > 0.05 && grill.some((u) => u !== t && [a, b].every((q) => [0, 1, 2].some((j) => ortsName(E[u + j]) === ortsName(q)))));
  const laengs = new THREE.Vector3(...kante.b).sub(new THREE.Vector3(...kante.a)).normalize();
  const ab = new THREE.Vector3(...kante.c).sub(new THREE.Vector3(...kante.a));
  ab.addScaledVector(laengs, -ab.dot(laengs)).setLength(0.001);
  for (let q = 0; q < 3; q++) P.setXYZ(kante.t + q, ...new THREE.Vector3(...E[kante.t + q]).add(ab).toArray());
  ok(risse(g).length > 0, `… Gegenprobe: Einen Riss von 1 mm im Grill findet sie (${risse(g)[0] ?? 'nichts'})`);

  // Radlaufleisten: Aus fünf Richtungen, von schräg vorn bis schräg hinten, trifft man an ihrem inneren Rand und auf ihr
  // nirgends zuerst das Blech (vorher blitzte es dort bis zu 2 cm breit in Wagenfarbe durch das dunkle Radhaus)
  for (const { k, g: netz, name } of [...formen.filter((q) => q.stufe < 2), ...parkend]) {
    if (!CAR_TYPES[k]?.verkleidung) continue;
    const K = karosse(CAR_TYPES[k]);
    let [zahl, blech] = [0, 0];
    const bogen = [2, 4, 6, 9, ...Array.from({ length: 11 }, (_, i) => 15 * (i + 1)), 171, 174, 176, 178];
    for (const a of K.axles) for (const quer of [-60, -35, 0, 35, 60]) for (const w of bogen) for (const d of [-0.02, -0.012, -0.003, 0.004, 0.012, 0.03]) {
      const [r, s, q] = [K.rA + d, (w * Math.PI) / 180, (quer * Math.PI) / 180];
      const [x, y, z] = K.haut.ecke(K.G.seite(a - r * Math.cos(s)), K.wr + r * Math.sin(s), 0.003);
      const zur = [Math.cos(q), 0.12, Math.sin(q)];
      zahl++;
      if (['lack', 'lackTief'].includes(strahl(netz, [x + zur[0] * 3, y + zur[1] * 3, z + zur[2] * 3], zur.map((v) => -v))[0]?.teil)) blech++;
    }
    ok(zahl > 0 && blech === 0, `${name}: An den Radlaufleisten schaut kein Blech hervor (${blech} von ${zahl} Strahlen)`);
    // Sie stehen nirgends frei: Von jeder Ecke ihres äußeren Rands geradewegs nach innen kommt gleich das Blech (unten
    // stand das Ende bis zu 5 cm daneben und ragte wie ein Messer unter dem Stoßfänger hervor)
    const { position: P, lage: LA } = netz.attributes;
    const frei = [];
    const gesehen = new Set();
    for (const i of netz.index?.array ?? Array.from({ length: P.count }, (_, j) => j)) {
      const o = [P.getX(i), P.getY(i), P.getZ(i)];
      const r = Math.min(...K.axles.map((a) => Math.hypot(o[2] - K.z(a), Math.max(0, o[1] - K.wr))));
      if (gesehen.has(o.join()) || o[0] < 0 || o[1] > 1.1 || teil(netz, i) !== 'lippe' || LA?.getX(i) !== 1 || Math.abs(r - K.rA - CAR_TYPES[k].verkleidung) > 0.01) continue;
      gesehen.add(o.join());
      const dahinter = (strahl(netz, [o[0] + 0.03, o[1], o[2]], [-1, 0, 0]).find((h) => h.lage === 0)?.d ?? Infinity) - 0.03;
      if (dahinter > 0.02) frei.push(`${(100 * dahinter).toFixed(1)} cm bei ${o.map((v) => v.toFixed(2)).join(' ')}`);
    }
    if (LA) ok(gesehen.size > 20 && !frei.length, `${name}: Sie liegen auf dem Blech, höchstens 2 cm davor (${gesehen.size} Ecken${frei.length ? `, ${frei.length} frei: ${frei[0]}` : ''})`);
  }

  // Unten im Radlauf: Das Blech ist dort umgelegt, neben dem dunklen Schweller stand diese Kante als heller Strich in
  // Wagenfarbe
  const hell = formen.filter((q) => q.stufe === 0 && CAR_TYPES[q.k]).map(({ k, g }) => {
    const p = { ...CAR_TYPES[k], ...CAR_TYPES[k].kabine };
    const { position: P } = g.attributes;
    const I = g.index.array;
    let zahl = 0;
    for (let t = 0; t < I.length; t += 3) if (teil(g, I[t]) === 'lackTief' && Math.max(...[0, 1, 2].map((q) => P.getY(I[t + q]))) < p.cl + 0.13) zahl++;
    return { k, zahl };
  });
  ok(hell.length === 8 && hell.every((q) => q.zahl === 0), `Unten im Radlauf ist die umgelegte Kante so dunkel wie der Schweller (${hell.filter((q) => q.zahl).map((q) => `${q.k}: ${q.zahl} helle Dreiecke`).join(', ') || 'alle acht Typen'})`);

  // Dach des Lkw: Neben dem Windabweiser blieb ein halber Zentimeter frei, von oben eine helle Linie über der Tür. Mit
  // Strahlen von oben entlang der Dachkante (3,42 m hoch): Getroffen wird der Windabweiser oder schon die Wand darunter.
  for (const { g, name } of formen.filter((q) => ['lkw', 'schwer'].includes(q.k))) {
    let [zahl, dach] = [0, 0];
    for (let u = 1.1; u < 2.2; u += 0.1) for (let x = 1.08; x < 1.14; x += 0.002) {
      const y = 5 - (strahl(g, [x, 5, u - TRUCK_L / 2], [0, -1, 0])[0]?.d ?? 5);
      zahl++;
      if (y > 3.405 && y < 3.45) dach++;
    }
    ok(zahl > 300 && dach === 0, `${name}: Neben dem Windabweiser bleibt kein Streifen Dach frei (${dach} von ${zahl} Strahlen)`);
  }
}

Math.random = zufall;
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nalle Prüfungen bestanden');
process.exit(fails ? 1 : 0);
