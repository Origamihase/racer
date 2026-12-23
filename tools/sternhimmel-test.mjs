// Prüfstand Sternhimmel (23.12.2026): Sterne und Mond stehen da, wo sie an Heiligabend 2026 um 18:30 Uhr über Erlensee
// stehen, und man sieht sie ruhig und rund.
//   node tools/sternhimmel-test.mjs
// Bis dahin waren die Sterne gewürfelte Punkte, kleiner als ein Bildpunkt (in Kurven blinkten sie), der Mond war am Bildrand
// ein Oval, und ein Stern schien durch ihn hindurch. Der Prüfstand rechnet die Shader der Kuppel und der Wolken so, wie sie
// im Spiel laufen (lib/glsl.mjs), mit den Kameras des Spiels und samt den Sprüngen von Bildpunkt zu Bildpunkt (dFdx, dFdy).
// Wo etwas stehen muss, sagt nicht der Erzeuger (tools/map/sterne.mjs), sondern eine zweite Rechnung: PyEphem 4.2.1.
import { THREE } from './lib/xxlwelt.mjs'; // (samt Zeichenflächen mit Bilddaten für die Texturen)
import { GLSL, bildpunkt, bildVon, rechner } from './lib/glsl.mjs';
import { FELDER, MOND_R, sterne, sternKarte } from '../src/world/nachthimmel.js';
import { MOND } from '../src/world/sterne-daten.js';
import { tonwert } from '../src/fx/tonwerte.js';
import { Sky } from '../src/world/sky.js';

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
const RAD = Math.PI / 180;
const { dot, normalize, cross, sub, mul, length: laenge } = GLSL;
const f2 = (x) => x.toFixed(2);

// Name, Azimut, Höhe (Grad), Größe: PyEphem, Erlensee (50,163° N, 8,978° O), 24.12.2026 um 17:30 UTC
const BEKANNT = [
  ['Dubhe', 9.36, 22.73, 1.81], ['Merak', 10.86, 17.54, 2.34], ['Phecda', 3.62, 13.82, 2.41], ['Alioth', 354.71, 16.24, 1.76],
  ['Mizar', 350.19, 15.85, 2.23], ['Alkaid', 345.28, 11.18, 1.85], ['Beteigeuze', 89.49, 9.25, 0.45], ['Bellatrix', 95.99, 13.26, 1.64],
  ['Alnilam', 98.72, 5.68, 1.69], ['Alnitak', 98.32, 4.39, 1.74], ['Mintaka', 98.97, 7.05, 2.25], ['Pollux', 55.89, 8.51, 1.16],
  ['Kastor', 55.35, 12.98, 1.58], ['Aldebaran', 98.7, 28.81, 0.87], ['Capella', 64.31, 41.92, 0.08], ['Wega', 294.4, 31.49, 0.03],
  ['Atair', 257.55, 21.68, 0.76], ['Fomalhaut', 197.47, 8.41, 1.17], ['Deneb', 283.83, 54.1, 1.25], ['Polarstern', 0.66, 50.62, 1.97],
  ['Diphda', 173.33, 21.76, 2.04],
];
const MOND_ORT = { az: 66.19, hoch: 13.25, breite: -3.52, laenge: 2.08 }; // Mitte des Mondes am Himmel, und welcher Ort auf ihm uns zugewandt ist

/** Richtung im Kartenrahmen (x Osten, y oben, z Süden). */
const richtung = (az, hoch) => [Math.sin(az * RAD) * Math.cos(hoch * RAD), Math.sin(hoch * RAD), -Math.cos(az * RAD) * Math.cos(hoch * RAD)];
const winkel = (a, b) => Math.atan2(laenge(cross(a, b)), dot(a, b)) / RAD;

// --- 1. Die Karte der Sterne -------------------------------------------------------------------------------------------
/** Aus einem Ort in der Karte (in Feldern) die Richtung am Himmel. */
const ausKarte = (kx, ky) => {
  const [x, z] = [(2 * kx) / FELDER - 1, (2 * ky) / FELDER - 1];
  const r2 = x * x + z * z;
  return [(2 * x) / (1 + r2), (1 - r2) / (1 + r2), (2 * z) / (1 + r2)];
};
const STERNE = sterne().map((s) => ({ ...s, dir: ausKarte(s.x, s.y) }));
for (const [name, az, hoch, groesse] of BEKANNT) {
  const soll = richtung(az, hoch);
  // (der hellste Eintrag in der Nähe: Mizar und Alkor stehen 0,2° auseinander)
  const da = STERNE.filter((s) => winkel(s.dir, soll) < 0.35).sort((a, b) => b.hell - a.hell)[0];
  ok(da && winkel(da.dir, soll) < 0.13, `${name} steht ${da ? f2(winkel(da.dir, soll)) + '° neben' : 'nicht an'} seinem Platz (Azimut ${az}°, Höhe ${hoch}°)`);
  ok(da && Math.abs(da.hell - 10 ** (-0.1 * (groesse + 1.5))) < 0.03, `${name}: Helligkeit ${da && f2(da.hell)} statt ${f2(10 ** (-0.1 * (groesse + 1.5)))}`);
}
const farbeBei = (az, hoch) => STERNE.reduce((a, s) => (winkel(s.dir, richtung(az, hoch)) < winkel(a.dir, richtung(az, hoch)) ? s : a)).farbe;
const farbeVon = (name) => { const b = BEKANNT.find((x) => x[0] === name); return farbeBei(b[1], b[2]); };
ok(farbeVon('Beteigeuze') < 0.3 && farbeVon('Aldebaran') < 0.35 && farbeVon('Bellatrix') > 0.6 && farbeVon('Mintaka') > 0.6,
  `Farben: Beteigeuze ${f2(farbeVon('Beteigeuze'))}, Aldebaran ${f2(farbeVon('Aldebaran'))} (rot, unten), Bellatrix ${f2(farbeVon('Bellatrix'))}, Mintaka ${f2(farbeVon('Mintaka'))} (blau, oben)`);
// (Epsilon Aquarii hat den Farbindex genau 0, wie Wega. Bis zum 23.12.2026 galt die 0 als „unbekannt“ und wurde gelblicher)
ok(farbeBei(234.1, 15.05) > 0.62, `Farben: Epsilon Aquarii ${f2(farbeBei(234.1, 15.05))} (weiß bis bläulich, B−V = 0)`);
ok(STERNE.length > 2000 && STERNE.every((s) => s.dir[1] >= 0), `${STERNE.filter((s) => s.dir[1] < 0).length} von ${STERNE.length} Sternen stehen unter dem Horizont`);
const KARTE = sternKarte();
{
  const { data } = KARTE.image;
  let weg = 0;
  let falsch = 0;
  for (const s of STERNE) {
    const i = 4 * (Math.floor(s.y) * FELDER + Math.floor(s.x));
    if (data[i + 2] < Math.round(s.hell * 255)) falsch++;
    else if (Math.abs(data[i] - (s.x % 1) * 255) > 0.6 || Math.abs(data[i + 1] - (s.y % 1) * 255) > 0.6) weg++;
  }
  ok(!falsch, `${falsch} Sterne mussten einem schwächeren im selben Feld weichen`);
  ok(weg < 0.08 * STERNE.length, `${weg} von ${STERNE.length} Sternen stehen nicht in der Karte (Feld schon besetzt)`);
}

// --- Das Bild: der Shader der Kuppel, gerechnet für die Kameras des Spiels --------------------------------------------
Sky.prototype.updateEnv = () => {};
const sky = new Sky({ getRenderTarget: () => null, setRenderTarget() {}, compile() {}, domElement: { addEventListener() {} } }, new THREE.Scene());
const spalten = (m, n = 4) => Array.from({ length: n }, (_, i) => Array.from(m.elements.slice(4 * i, 4 * i + n)));
const lage = rechner(sky.dome.material.vertexShader, 'nachtLage');
const himmel = bildpunkt(sky.dome.material.fragmentShader);
const FEST = Object.fromEntries(Object.entries(sky.uniforms).map(([k, { value: v }]) => [k, v?.isColor || v?.isVector2 || v?.isVector3 ? v.toArray() : v]));
const STERN_BILD = bildVon(KARTE);
const LEER = () => [0, 0, 0, 0];
const VOLL = () => [0.5, 0.5, 1, 0.5]; // in jedem Feld der hellste Stern

/**
 * Eine Aufnahme: kurs (Grad, Osten = 90) und neigung der Kamera, links: Linksverkehr. Gibt den Rechner eines Bildpunkts
 * zurück: punkt(x, y) → lineare Farbe des fertigen Bilds, ort(dir) → wo eine Richtung im Bild liegt.
 */
function aufnahme({ B = 1920, H = 1080, fov = 55.4, neigung = -5.7, kurs = 66, links = false, nacht = 1, regen = 0, sterne: uSterne = STERN_BILD }) {
  const cam = new THREE.PerspectiveCamera(fov, B / H, 0.1, 1000);
  cam.rotation.x = neigung * RAD;
  cam.updateMatrixWorld();
  sky.mirror = links;
  sky.turn((links ? 1 : -1) * kurs * RAD); // (im Linksverkehr kommt der Kurs schon gespiegelt, siehe Sky.turn)
  sky.root.updateMatrixWorld(true);
  const welt = spalten(sky.dome.matrixWorld);
  const U = { modelMatrix: welt, viewMatrix: spalten(cam.matrixWorldInverse) };
  lage(U);
  Object.assign(U, FEST, { uSterne, uTimeSky: [nacht, 0], uOvercast: regen, uSunDir: sky.sunDir.toArray(), cameraPosition: [0, 0, 0], gl_FragCoord: [0.5, 0.5, 0, 1] });
  const zurueck = spalten(new THREE.Matrix4().copy(sky.dome.matrixWorld).invert(), 3);
  const tan = Math.tan((fov * RAD) / 2);
  const achsen = spalten(cam.matrixWorld, 3);
  // (die Simulation des Linksverkehrs ist seitenverkehrt, erst das fertige Bild wird zurückgespiegelt)
  const rechne = (x, y) => {
    const vDir = normalize(mul(achsen, [((links ? -1 : 1) * tan * (2 * x + 1 - B)) / H, (tan * (H - 1 - 2 * y)) / H, -1]));
    return himmel({ ...U, vDir, vAtlas: mul(zurueck, vDir) });
  };
  const spuren = new Map();
  const spur = (x, y) => {
    const k = `${x} ${y}`;
    if (!spuren.has(k)) {
      const alle = [];
      U.dFdx = U.dFdy = (v) => { alle.push(v); return mul(v, 0); };
      rechne(x, y);
      spuren.set(k, alle);
    }
    return spuren.get(k);
  };
  return {
    f: H / (2 * tan),
    punkt(x, y) {
      const [r, u] = [spur(x + (links ? -1 : 1), y), spur(x, y - 1)];
      let i = 0;
      U.dFdx = (v) => sub(r[i++], v);
      U.dFdy = (v) => sub(u[i++], v);
      return rechne(x, y);
    },
    ort(dir) {
      const p = new THREE.Vector3(...dir).applyAxisAngle(new THREE.Vector3(0, 1, 0), kurs * RAD).project(cam);
      return [((p.x + 1) * B - 1) / 2, ((1 - p.y) * H - 1) / 2];
    },
  };
}
/** Ein Ausschnitt um (mx, my), ganzzahlig, halbe Breite n: [{ x, y, c }] */
function ausschnitt(a, [mx, my], n) {
  const out = [];
  for (let y = Math.round(my) - n; y <= Math.round(my) + n; y++) for (let x = Math.round(mx) - n; x <= Math.round(mx) + n; x++) out.push({ x, y, c: a.punkt(x, y) });
  return out;
}
const summe = (liste, wert) => liste.reduce((s, p) => s + wert(p), 0);
const licht = (c) => c[0] + c[1] + c[2];
/** Was die Sterne in einem Ausschnitt ausmachen: Menge, Schwerpunkt, Breite nach x und y, hellster Bildpunkt. */
function stern(opt, ort, n = 5) {
  const mit = ausschnitt(aufnahme(opt), ort, n);
  const ohne = ausschnitt(aufnahme({ ...opt, sterne: LEER }), ort, n);
  const p = mit.map((q, i) => ({ ...q, l: licht(q.c) - licht(ohne[i].c) }));
  const menge = summe(p, (q) => q.l);
  const [mx, my] = [summe(p, (q) => q.l * q.x) / menge, summe(p, (q) => q.l * q.y) / menge];
  return { menge, mx, my, bx: Math.sqrt(summe(p, (q) => q.l * (q.x - mx) ** 2) / menge), by: Math.sqrt(summe(p, (q) => q.l * (q.y - my) ** 2) / menge), spitze: Math.max(...p.map((q) => q.l)) };
}

// --- 2. Sterne im Bild ---------------------------------------------------------------------------------------------------
{
  // an ihrem Platz, in der Mitte und am Rand, auch im Linksverkehr
  for (const [name, kurs] of [['Beteigeuze', 90], ['Beteigeuze', 52], ['Bellatrix', 112], ['Pollux', 60], ['Alkaid', 0], ['Alioth', 24], ['Fomalhaut', 170]]) {
    const [, az, hoch] = BEKANNT.find((b) => b[0] === name);
    for (const links of [false, true]) {
      const opt = { kurs, links };
      const soll = aufnahme(opt).ort(richtung(az, hoch));
      const s = stern(opt, soll);
      const daneben = Math.hypot(s.mx - soll[0], s.my - soll[1]);
      ok(daneben < 2.6, `${name} bei Kurs ${kurs}°${links ? ' im Linksverkehr' : ''}: ${f2(daneben)} Bildpunkte neben seinem Platz`);
      ok(Math.abs(s.bx / s.by - 1) < 0.12, `${name} bei Kurs ${kurs}°${links ? ' im Linksverkehr' : ''} ist nicht rund: ${f2(s.bx)} × ${f2(s.by)} Bildpunkte`);
    }
  }
  // ruhig: gleich hell, wo auch immer seine Mitte zwischen den Bildpunkten liegt, vom hellen bis zum schwächsten
  const [, az, hoch] = BEKANNT.find((b) => b[0] === 'Merak');
  const schwach = STERNE.filter((s) => s.hell < 0.2 && Math.abs(s.dir[1] - 0.25) < 0.03 && s.dir[0] > 0.8 && !STERNE.some((q) => q !== s && winkel(q.dir, s.dir) < 0.6))[0];
  ok(schwach, 'kein schwacher Stern ohne Nachbarn gefunden');
  for (const [name, dir, opt] of [['Merak', richtung(az, hoch), { kurs: 10 }], ['ein schwacher Stern', schwach.dir, { kurs: 80 }], ['ein schwacher Stern auf dem Handy', schwach.dir, { kurs: 80, B: 844, H: 390 }],
    ['Beteigeuze auf dem Handy', richtung(89.49, 9.25), { kurs: 80, B: 844, H: 390 }]]) {
    const messung = [];
    for (let k = 0; k < 5; k++) {
      const o = { ...opt, kurs: opt.kurs + (k / 5) * (opt.B ? 0.154 : 0.0557), neigung: -5.7 + (k / 5) * 0.02 };
      messung.push(stern(o, aufnahme(o).ort(dir)));
    }
    const [mengen, spitzen] = [messung.map((m) => m.menge), messung.map((m) => m.spitze)];
    ok(Math.max(...mengen) < 1.03 * Math.min(...mengen), `${name} flackert: sein Licht schwankt um ${f2(100 * (Math.max(...mengen) / Math.min(...mengen) - 1))} %, wenn er wandert`);
    ok(Math.max(...spitzen) < 1.75 * Math.min(...spitzen), `${name}: der hellste Bildpunkt schwankt auf das ${f2(Math.max(...spitzen) / Math.min(...spitzen))}-Fache, wenn er wandert`);
    ok(Math.min(...messung.map((m) => m.bx)) > 0.6, `${name} ist mit ${f2(Math.min(...messung.map((m) => m.bx)))} kleiner als ein Bildpunkt`);
  }
  // der hellste ist deutlich größer und heller als ein gewöhnlicher
  const [wega, klein] = [stern({ kurs: 294, neigung: 10 }, aufnahme({ kurs: 294, neigung: 10 }).ort(richtung(294.4, 31.49))), stern({ kurs: 80 }, aufnahme({ kurs: 80 }).ort(schwach.dir))];
  ok(wega.menge > 12 * klein.menge && wega.bx > 1.4 * klein.bx, `Wega ist nur ${f2(wega.menge / klein.menge)}-mal so hell und ${f2(wega.bx / klein.bx)}-mal so breit wie ein schwacher Stern`);
  // keiner ist abgeschnitten: Der Shader sucht nur in den nächsten vier Feldern, und auf dem Handy sind sie klein
  const [fx, fy] = [Math.floor((richtung(90, 14)[0] / (1 + richtung(90, 14)[1]) + 1) * (FELDER / 2)), FELDER / 2];
  for (const [B, H] of [[1920, 1080], [844, 390], [667, 330]]) {
    const allein = (x, y) => {
      const o = { kurs: 90, B, H, sterne: ([u, v]) => (Math.floor(u * FELDER) === fx && Math.floor(v * FELDER) === fy ? [x, y, 1, 0.5] : [0, 0, 0, 0]) };
      return stern(o, aufnahme(o).ort(ausKarte(fx + x, fy + y)), 7).menge;
    };
    const [voll, ecken] = [allein(0.5, 0.5), [allein(0, 0), allein(0.996, 0.996)]];
    ok(ecken.every((m) => Math.abs(m / voll - 1) < 0.04), `ein Stern am Rand seines Felds ist bei ${B} × ${H} abgeschnitten (${ecken.map((m) => f2(100 * (1 - m / voll))).join(' und ')} % seines Lichts fehlen)`);
  }
  // auf einem Bildschirm mit doppelt so vielen Bildpunkten ist er doppelt so breit, nicht halb so groß
  const o4 = { kurs: 90, B: 3840, H: 2160 };
  const s4 = stern(o4, aufnahme(o4).ort(richtung(89.49, 9.25)), 9);
  const s2 = stern({ kurs: 90 }, aufnahme({ kurs: 90 }).ort(richtung(89.49, 9.25)), 7);
  ok(Math.abs(s4.bx / s2.bx / 2 - 1) < 0.12, `Beteigeuze ist in 4K ${f2(s4.bx / s2.bx)}-mal so viele Bildpunkte breit, nicht doppelt so viele`);
  // nachts leuchten sie im Dunkeln deutlich, zum dunstigen Horizont hin verlöschen sie, am Tag und im Regen gibt es keine
  const gelesen = (opt) => { let n = 0; const a = aufnahme({ ...opt, sterne: (...q) => { n++; return STERN_BILD(...q); } }); for (let i = 0; i < 40; i++) a.punkt(48 * i + 7, 13 * i + 3); return n; };
  ok(gelesen({ nacht: 0 }) === 0 && gelesen({ nacht: 1 }) > 0, 'am Tag rechnet der Himmel Sterne aus, die niemand sieht');
  const einer = (opt) => { const a = aufnahme({ kurs: 90, sterne: VOLL, ...opt }); const b = aufnahme({ kurs: 90, sterne: LEER, ...opt }); return (hoch) => { const [x, y] = a.ort(richtung(90, hoch)); let m = 0; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) m = Math.max(m, licht(a.punkt(Math.round(x) + i, Math.round(y) + j)) - licht(b.punkt(Math.round(x) + i, Math.round(y) + j))); return m; }; };
  const klar = einer({});
  ok(klar(14) > 3 && klar(0.8) < 0.1 * klar(14), `Sterne auf 14° Höhe ${f2(klar(14))}, am Horizont ${f2(klar(0.8))}: sie verlöschen nicht im Dunst`);
  ok(einer({ regen: 1 })(14) < 1e-6, 'durch die Regenwolken scheinen Sterne');
}

// --- 3. Der Mond im Bild ---------------------------------------------------------------------------------------------------
const MOND_DIR = richtung(MOND_ORT.az, MOND_ORT.hoch);
/** Der Mond als Liste seiner Bildpunkte: p = Lage auf der Scheibe (−1 … 1, im Bild rechts und oben). */
function mondBild(opt, rand = 1.35) {
  const a = aufnahme(opt);
  const [mx, my] = a.ort(MOND_DIR);
  const r = MOND_R * a.f;
  const n = Math.ceil(rand * r) + 1;
  return { mx, my, r, punkte: ausschnitt(a, [mx, my], n).map((q) => ({ ...q, p: [(q.x - mx) / r, (my - q.y) / r] })) };
}
{
  // rund und am richtigen Platz, in der Mitte wie in der Ecke des Bilds, am Rechner wie auf dem Handy
  for (const opt of [{ kurs: 66 }, { kurs: 24 }, { kurs: 108 }, { kurs: 66, B: 844, H: 390 }, { kurs: 24, links: true }, { kurs: 80, B: 390, H: 844, fov: 75, neigung: 3 }]) {
    const m = mondBild(opt);
    const wo = `Mond bei Kurs ${opt.kurs}° (${opt.B ?? 1920} × ${opt.H ?? 1080}${opt.links ? ', Linksverkehr' : ''})`;
    const drauf = m.punkte.filter((q) => q.c[0] > 0.3);
    const [xs, ys] = [drauf.map((q) => q.x), drauf.map((q) => q.y)];
    const [b, h] = [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1];
    ok(Math.abs(b - h) <= 1 && Math.abs(b - 2 * m.r) < 2, `${wo}: ${b} × ${h} Bildpunkte statt rund mit ${f2(2 * m.r)}`);
    const [sx, sy] = [xs.reduce((s, x) => s + x, 0) / xs.length - m.mx, ys.reduce((s, y) => s + y, 0) / ys.length - m.my];
    ok(Math.hypot(sx, sy) < 0.35 + 0.002 * m.r, `${wo}: ${f2(Math.hypot(sx, sy))} Bildpunkte neben seinem Platz`);
  }
  // kein Stern scheint durch ihn, auch wenn überall die hellsten stünden
  const [mit, ohne] = [mondBild({ sterne: VOLL }), mondBild({ sterne: LEER })];
  const durch = Math.max(...mit.punkte.map((q, i) => (laenge(q.p) < 1 - 1 / mit.r ? Math.abs(licht(q.c) - licht(ohne.punkte[i].c)) : 0)));
  ok(durch < 1e-6, `durch den Mond scheint ein Stern (${durch.toFixed(4)})`);

  // sein Gesicht: Meere dunkel, Hochland hell. Wo ein Ort auf der Scheibe liegt: senkrecht darauf gesehen, oben sein Norden
  const [b0, l0] = [MOND_ORT.breite * RAD, MOND_ORT.laenge * RAD];
  const scheibe = (breite, laenge0) => {
    const [b, l] = [breite * RAD, laenge0 * RAD - l0];
    return [Math.cos(b) * Math.sin(l), Math.sin(b) * Math.cos(b0) - Math.cos(b) * Math.sin(b0) * Math.cos(l)];
  };
  // wohin sein Norden im Bild zeigt: zum Pol der Ekliptik (Rektaszension 270°, Deklination 66,56°), bis auf 1,5°
  const tage = Date.UTC(2026, 11, 24, 17, 30) / 864e5 - 10957.5; // seit dem 1.1.2000, 12 Uhr
  const amHimmel = (ra, dek) => {
    const [stunde, b, d] = [(280.46062 + 360.98564737 * tage + 8.9782 - ra) * RAD, 50.163 * RAD, dek * RAD];
    return [-Math.cos(d) * Math.sin(stunde), Math.sin(b) * Math.sin(d) + Math.cos(b) * Math.cos(d) * Math.cos(stunde), Math.sin(b) * Math.cos(d) * Math.cos(stunde) - Math.cos(b) * Math.sin(d)];
  };
  const quer = (v) => normalize(sub(v, mul(MOND_DIR, dot(v, MOND_DIR))));
  const norden = quer(amHimmel(270, 66.56));
  ok(winkel(MOND.oben, norden) < 2.5, `der Nordpol des Mondes ist ${f2(winkel(MOND.oben, norden))}° verdreht`);
  const m = mondBild({ kurs: 66 }, 1.05);
  const a = aufnahme({ kurs: 66 });
  // (rechts von seinem Norden, wie man ihn von der Nordhalbkugel sieht: die Seite, zu der er am Himmel wandert, Westen)
  const imBild = (v) => { const [x, y] = a.ort(normalize(GLSL.add(MOND_DIR, mul(v, 0.01)))); return normalize([x - m.mx, m.my - y]); };
  const oben = imBild(norden);
  const westen = imBild(quer(cross(MOND_DIR, amHimmel(0, 90))));
  const rechts = [oben[1], -oben[0]];
  ok(dot(rechts, westen) > 0.85, 'der Mond steht seitenverkehrt oder auf dem Kopf');
  const hell = (breite, laenge0) => {
    const [u, v] = scheibe(breite, laenge0);
    const ziel = [u * rechts[0] + v * oben[0], u * rechts[1] + v * oben[1]];
    const nah = m.punkte.filter((q) => Math.hypot(q.p[0] - ziel[0], q.p[1] - ziel[1]) < 0.055);
    return summe(nah, (q) => q.c[1]) / nah.length;
  };
  const meere = [['Regenmeer', 33, -16], ['Meer der Heiterkeit', 28, 18], ['Meer der Ruhe', 8.5, 31], ['Meer der Gefahren', 17, 59], ['Meer der Fruchtbarkeit', -8, 51], ['Ozean der Stürme', 18, -57], ['Wolkenmeer', -21, -17], ['Meer der Feuchtigkeit', -24, -39]].map(([n, b, l]) => [n, hell(b, l)]);
  const land = [['Tycho', -43, -11], ['südliches Hochland', -45, 20], ['Südpol', -75, 0], ['Hochland bei Theophilus', -25, 12], ['Nordpol', 78, 0], ['Hochland im Osten', 40, 55]].map(([n, b, l]) => [n, hell(b, l)]);
  const dunkelstes = Math.min(...land.map((x) => x[1]));
  for (const [name, h] of meere) ok(h < 0.62 * dunkelstes, `${name} ist auf dem Mond nicht dunkel (${f2(h)}, das Hochland mindestens ${f2(dunkelstes)})`);

  // fertig im Bild (Tonwerte): warm und hell, nicht ausgebrannt, die Meere deutlich dunkler, der Himmel daneben blau
  const srgb = (c) => tonwert(c).map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
  const mitte = m.punkte.filter((q) => laenge(q.p) < 0.8).map((q) => srgb(q.c));
  const helle = mitte.filter((c) => c[1] > 225);
  const dunkle = mitte.filter((c) => c[1] < 195);
  ok(helle.length > 0.3 * mitte.length && dunkle.length > 0.2 * mitte.length, `Mond: ${helle.length} helle und ${dunkle.length} dunkle von ${mitte.length} Bildpunkten`);
  ok(mitte.every((c) => Math.max(...c) < 255 && c[0] >= c[1] && c[1] >= c[2]), 'Mond: ausgebrannt oder nicht warm');
  const hof = mondBild({ kurs: 66, sterne: LEER }, 1.5).punkte.filter((q) => laenge(q.p) > 1.2).map((q) => q.c);
  const fern = aufnahme({ kurs: 200, sterne: LEER }).punkt(960, 188);
  ok(hof.every((c) => c[2] > 1.5 * c[0] && licht(c) > 3 * licht(fern)), 'Hof des Mondes: grau oder nicht heller als der Himmel weitab');

  // klein auf dem Handy derselbe Mond, nur verkleinert (ein Blick je Bildpunkt genügte seinen kleinen Meeren nicht)
  const [grob, fein] = [aufnahme({ kurs: 66, B: 844, H: 390, sterne: LEER }), aufnahme({ kurs: 66, B: 4 * 844, H: 4 * 390, sterne: LEER })];
  const [gx, gy] = grob.ort(MOND_DIR);
  let abweichung = 0;
  for (const q of ausschnitt(grob, [gx, gy], 9)) {
    if (Math.hypot(q.x - gx, q.y - gy) > 6.5) continue; // (nur das Gesicht: der Rand hat seine eigene Glättung)
    let s = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += fein.punkt(4 * q.x + i, 4 * q.y + j)[1] / 16;
    abweichung = Math.max(abweichung, Math.abs(q.c[1] - s));
  }
  ok(abweichung < 0.35, `Mond auf dem Handy: weicht um ${f2(abweichung)} vom verkleinerten großen Mond ab, seine Flecken flimmern`);
  // ruhig, auch auf dem Handy: gleich hell, wo auch immer er zwischen den Bildpunkten liegt
  const mengen = [0, 0.25, 0.5, 0.75].map((k) => { const q = mondBild({ kurs: 66 + 0.154 * k, neigung: -5.7 + 0.05 * k, B: 844, H: 390, sterne: LEER }); return summe(q.punkte.filter((p) => laenge(p.p) < 1.3), (p) => p.c[1]); });
  ok(Math.max(...mengen) < 1.02 * Math.min(...mengen), `Mond auf dem Handy: sein Licht schwankt um ${f2(100 * (Math.max(...mengen) / Math.min(...mengen) - 1))} %, wenn er wandert`);

  // Linksverkehr: Die Simulation ist gespiegelt, das fertige Bild nicht. Derselbe Himmel, derselbe Mond
  const [rechtsher, linksher] = [mondBild({ kurs: 80 }), mondBild({ kurs: 80, links: true })];
  const ab = Math.max(...rechtsher.punkte.map((q, i) => Math.max(...sub(q.c, linksher.punkte[i].c).map(Math.abs))));
  ok(ab < 1e-3, `im Linksverkehr sieht der Mond anders aus (Unterschied ${ab.toFixed(3)})`);

  // im Regen bleibt nur ein Schein: nirgends eine Kante
  const nass = mondBild({ regen: 1 });
  const nach = new Map(nass.punkte.map((q) => [`${q.x} ${q.y}`, licht(q.c)]));
  const kante = Math.max(...nass.punkte.map((q) => Math.abs((nach.get(`${q.x + 1} ${q.y}`) ?? licht(q.c)) - licht(q.c))));
  ok(kante < 0.004, `im Regen steht der Mond mit scharfem Rand (${kante.toFixed(3)}) vor den Wolken`);
}

// Sprünge von Bildpunkt zu Bildpunkt kennt die Grafikkarte nur, wo alle vier Nachbarn dieselbe Zeile rechnen: vor dem
// ersten return, das vom Bildpunkt abhängt
{
  const text = sky.dome.material.fragmentShader;
  const rumpf = text.slice(text.indexOf('vec3 nachthimmel('), text.indexOf('void main()'));
  ok(rumpf.lastIndexOf('dFd') > 0 && rumpf.lastIndexOf('dFd') < rumpf.indexOf('return'), 'nachthimmel: dFdx oder dFdy steht hinter einem return');
}

// --- 4. Überall und in jeder Richtung eine Farbe -----------------------------------------------------------------------------
// (kein Loch, kein Licht unter null: Bei MSAA wird daraus ein schwarzer oder blinkender Punkt)
{
  let schlecht = 0;
  let n = 0;
  for (const links of [false, true]) for (const kurs of [0, 66, 180, 247, 300]) for (const neigung of [-60, -5.7, 0, 45, 90]) {
    const a = aufnahme({ kurs, neigung, links, B: 320, H: 180, fov: 90, regen: kurs === 180 ? 0.4 : 0, nacht: kurs === 300 ? 0.5 : 1 });
    for (let y = 1; y < 180; y += 22) for (let x = 1; x < 320; x += 31) {
      n++;
      if (!a.punkt(x, y).every((v) => Number.isFinite(v) && v >= 0 && v < 60)) schlecht++;
    }
  }
  ok(!schlecht, `${schlecht} von ${n} Bildpunkten des Nachthimmels ohne gültige Farbe`);
}

// --- 5. Was der Mond bescheint: die Wolken --------------------------------------------------------------------------------
{
  let netz = null;
  sky.clouds.traverse((o) => { if (o.material?.uniforms?.uBall) netz = o; });
  const U0 = netz.material.uniforms;
  // Die Richtung zum Mond dreht mit der Kuppel, auch im Linksverkehr
  for (const links of [false, true]) for (const kurs of [0, 66, 200, -130]) {
    aufnahme({ kurs, links });
    const soll = mul(spalten(sky.dome.matrixWorld, 3), MOND.richtung);
    ok(winkel(U0.uMondDir.value.toArray(), soll) < 0.01, `Kurs ${kurs}°${links ? ', Linksverkehr' : ''}: Die Wolken bekommen das Mondlicht ${f2(winkel(U0.uMondDir.value.toArray(), soll))}° neben dem Mond her`);
  }
  // die größte Wolke am klaren Himmel, abgetastet in einem Gitter von Sehstrahlen
  const wolke = rechner(netz.material.fragmentShader, 'main');
  const { aRain, aShape } = netz.geometry.attributes;
  const ecke = (v) => new THREE.Vector3(v.x, v.y, v.z);
  const lagen = [...aRain.array].map((regen, nr) => {
    const m = new THREE.Matrix4();
    netz.getMatrixAt(nr, m);
    const [lo, hi] = [ecke(U0.uBoxMin.value[aShape.array[nr]]), ecke(U0.uBoxMax.value[aShape.array[nr]])];
    const mitte = lo.clone().add(hi).multiplyScalar(0.5).applyMatrix4(m);
    return { m, regen, form: aShape.array[nr], mitte: mitte.clone().normalize(), b: (hi.x - lo.x) * m.getMaxScaleOnAxis() / mitte.length() };
  }).filter((l) => !(l.regen > 0) && l.mitte.y < 0.4);
  const { m, form, mitte, b } = lagen.reduce((a, l) => (l.b > a.b ? l : a));
  const zurueck = m.clone().invert();
  const nm = spalten(new THREE.Matrix4().copy(m).invert().transpose(), 3);
  const seite = new THREE.Vector3().crossVectors(mitte, new THREE.Vector3(0, 1, 0)).normalize();
  const hoch = new THREE.Vector3().crossVectors(seite, mitte);
  const vier = (v) => v.toArray();
  const basis = {
    uTimeSky: [1, 0], uOvercast: 0, uFlocke: () => [0.5, 0.5, 0.5, 1], uSunDir: U0.uSunDir.value.toArray(), uFog: U0.uFog.value.toArray(), uCut: 0.5, fwidth: () => 1e-3,
    uBall: U0.uBall.value.map(vier), uBallSy: U0.uBallSy.value, uBoxMin: U0.uBoxMin.value.map(vier), uBoxMax: U0.uBoxMax.value.map(vier),
    vShape: form, vCam: new THREE.Vector3().applyMatrix4(zurueck).toArray(), cameraPosition: [0, 0, 0], vN0: nm[0], vN1: nm[1], vN2: nm[2],
    projectionMatrix: spalten(new THREE.PerspectiveCamera(55, 1.8, 0.1, 5000).projectionMatrix), viewMatrix: spalten(new THREE.Matrix4()),
  };
  const [NX, NY] = [150, 60];
  /** Was der Mond in der Richtung mond auf der Wolke ausmacht, je Strahl des Gitters, null neben ihr. */
  const mondlicht = (mond, dazu = {}, schritt = 1) => Array.from({ length: Math.ceil((NX * NY) / schritt) }, (_, k) => {
    const i = k * schritt;
    const w = mitte.clone().addScaledVector(seite, b * ((i % NX) / NX - 0.5)).addScaledVector(hoch, b * ((Math.floor(i / NX) - NY / 2) / NX)).multiplyScalar(1000);
    const strahl = { ...basis, ...dazu, vWorld: w.toArray(), vLocal: w.clone().applyMatrix4(zurueck).toArray() };
    const mit = wolke({ ...strahl, uMondDir: mond });
    return mit && licht(mit) - licht(wolke({ ...strahl, uMondDir: [0, 0, 0] }));
  });
  const dahinter = mitte.toArray();
  const L = mondlicht(dahinter);
  const da = (i, j) => i >= 0 && i < NX && j >= 0 && j < NY && L[j * NX + i] !== null;
  /** So viele Strahlen weit ist die Wolke rundum da (höchstens 9). */
  const tief = (i, j) => { for (let r = 1; r < 9; r++) for (let w = 0; w < 16; w++) if (!da(Math.round(i + r * Math.cos(w * Math.PI / 8)), Math.round(j + r * Math.sin(w * Math.PI / 8)))) return r - 1; return 9; };
  const orte = L.map((l, k) => ({ l, i: k % NX, j: Math.floor(k / NX) })).filter((q) => q.l !== null).map((q) => ({ ...q, t: tief(q.i, q.j) }));
  const mittel = (liste) => summe(liste, (q) => q.l) / liste.length;
  const [rand, innen] = [mittel(orte.filter((q) => q.t === 0)), mittel(orte.filter((q) => q.t === 9))];
  ok(orte.length > 1500 && rand > 0.3 && innen < 0.2 * rand, `Wolke vor dem Mond (${orte.length} Strahlen): am Rand ${f2(rand)}, innen ${f2(innen)} – kein heller Saum`);
  // … und innen ohne harte Kanten: Zuerst zeichnete sich der Rand jedes Ballens ab, die Wolke sah aus wie Seifenblasen
  const knick = Math.max(...orte.filter((q) => q.t >= 3).map((q) => Math.abs(L[q.j * NX + q.i - 1] - 2 * q.l + L[q.j * NX + q.i + 1])));
  ok(knick < 0.15 * rand, `im Saum der Wolke zeichnen sich die Ballen ab (Knick ${(knick / rand).toFixed(3)})`);
  const weitab = mitte.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.7).toArray();
  const groesster = (liste) => Math.max(...liste.filter((x) => x !== null).map(Math.abs));
  ok(groesster(mondlicht(weitab, {}, 7)) < 0.25 * rand, 'eine Wolke weitab vom Mond leuchtet, als stünde sie davor');
  ok(groesster(mondlicht(dahinter, { uTimeSky: [0, 0] }, 7)) < 1e-9 && groesster(mondlicht(dahinter, { uOvercast: 1 }, 7)) < 1e-9, 'der Mond bescheint die Wolken auch am Tag oder im Regen');
  if (process.env.ZEIGEN) console.log({ orte: orte.length, rand, innen, knick: knick / rand, weitab: groesster(mondlicht(weitab, {}, 7)), b, form });
}

console.log(`Sternhimmel: ${checks} Prüfungen, ${fails} Fehler (${STERNE.length} Sterne)`);
if (fails) process.exit(1);
