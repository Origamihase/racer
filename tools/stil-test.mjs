// Prüfstand der Zielpalette und des Stilfilters (Stylized 3D, Paket P2 vom 09.12.2026): src/world/kit/palette.js
// hält die Regeln des Styleguides, src/world/kit/stil.js zieht alle übrigen Farbwerte darauf, ohne die Palette ein
// zweites Mal zu filtern. Festgehalten sind auch die Korrekturen des Eigentümers vor P2: keine Doppelfilterung der
// Palette (sonst würden kühle Nadelbäume und Laubkronen wieder Richtung Wiesengrün gezogen), Laubkronen kühler als die
// Wiese (135 bis 142°), Fensterrahmen sichtbar heller als jede Wandfarbe; dazu D4 (wärmere Wiese, Brunnenplatz-Pflaster
// unverändert). Gemessen in OKLab wie die Stil-Kennzahlen (tools/lib/stilmass.mjs). Seit Paket P3 auch die
// Materialklassen des Material-Baukastens W (src/curve.js): Metall über 0,3 nur mit ausdrücklicher Ausnahme.
import { readFileSync } from 'node:fs';
import { oklab, farbton } from './lib/stilmass.mjs';
import { PAL } from '../src/world/kit/palette.js';
import { stil, istFrei } from '../src/world/kit/stil.js';
import { CITY, mix } from '../src/world/kit/citycore.js';
import { tone, blend } from '../src/world/kit/shapes.js';
import { LAMP_OFF, PAVEMENT } from '../src/world/kit/street.js';
import { PAVES } from '../src/world/kit/steckbrief.js';
import { GRASS_RGB } from '../src/textures.js';
import { W, KLASSE, METALL_MAX } from '../src/curve.js';

let failed = 0;
const ok = (cond, msg) => {
  if (!cond) {
    failed++;
    console.error('✗ ' + msg);
  }
};
const hex = (v) => '#' + v.toString(16).padStart(6, '0');
/** OKLCh eines sRGB-Hex-Werts: [L, C, h]. */
function lch(v) {
  const [L, a, b] = oklab((v >> 16) & 255, (v >> 8) & 255, v & 255);
  return [L, Math.hypot(a, b), farbton(a, b)];
}
const werte = (o) => (Array.isArray(o) ? o : [o]);

// --- 1. Die Palette und ihre Ableitungen kommen unverändert durch den Filter ------------------------------------------
for (const [k, v] of Object.entries(PAL)) for (const x of werte(v)) ok(stil(x) === x && stil(x, true) === x, `PAL.${k} ${hex(x)} läuft durch den Stilfilter (Doppelfilterung)`);
for (const [k, v] of Object.entries(CITY)) for (const x of werte(v)) ok(stil(x) === x, `CITY.${k} ${hex(x)} läuft durch den Stilfilter`);
for (const x of [tone(PAL.crown[1], 0.9), tone(PAL.conifer[0], 1.5, 0.95), blend(PAL.conifer[0], PAL.conifer[1], 0.4), mix(PAL.stone, 0xffffff, 0.3), mix(PAL.crown[2], PAL.trunk, 0.2)]) {
  ok(stil(x) === x, `aus der Palette abgetönt ${hex(x)} läuft durch den Stilfilter`);
}
ok(stil(0xffffff) === 0xffffff && stil(0x000000) === 0x000000, 'reines Weiß und Schwarz (Faktor für Instanzfarbe und Textur) bleiben');

// --- 2. Regeln der Palette -----------------------------------------------------------------------------------------
// Große Flächen: höchstens C 0,15, Helligkeit 0,30 bis 0,92
const FLAECHEN = ['grass', 'field', 'crown', 'conifer', 'earth', 'hay', 'water', 'roof', 'wall', 'timber', 'brick', 'concrete', 'stone', 'asphalt', 'asphaltTown', 'sidewalk', 'curb', 'cobble'];
for (const k of FLAECHEN) {
  for (const x of werte(PAL[k])) {
    const [L, C] = lch(x);
    ok(C <= 0.15 + 1e-3, `PAL.${k} ${hex(x)}: Buntheit ${C.toFixed(3)} über 0,15`);
    ok(L >= 0.3 && L <= 0.92, `PAL.${k} ${hex(x)}: Helligkeit ${L.toFixed(3)} außerhalb 0,30 bis 0,92`);
  }
}
// Wiese wärmer als vor dem Umbau (D4: 137° → um 132° in der Palette; am Bildschirm nach AgX und warmer Sonne um 124°,
// Ziel des Styleguides 122 bis 128°), Laubkronen kühler (135 bis 142°, mindestens 4° kühler) und dunkler als die
// Wiese, Nadelbäume um 158°
const [Lw, , hw] = lch(PAL.grass[1]);
ok(hw >= 130 && hw <= 134, `Wiesengrün PAL.grass[1] bei ${hw.toFixed(1)}° statt 130 bis 134°`);
for (const x of PAL.grass) ok(lch(x)[2] >= 128 && lch(x)[2] <= 135, `PAL.grass ${hex(x)} bei ${lch(x)[2].toFixed(1)}° (128 bis 135°)`);
for (const x of PAL.crown) {
  const [L, , h] = lch(x);
  ok(h >= 135 && h <= 142 && h >= hw + 4, `Laubkrone ${hex(x)} bei ${h.toFixed(1)}° statt 135 bis 142° und 4° kühler als die Wiese (hebt sich sonst nicht ab)`);
  ok(L < Lw, `Laubkrone ${hex(x)} (L ${L.toFixed(3)}) nicht dunkler als die Wiese (${Lw.toFixed(3)})`);
}
for (const x of PAL.conifer) ok(Math.abs(lch(x)[2] - 158) <= 3, `Nadelbaum ${hex(x)} bei ${lch(x)[2].toFixed(1)}° statt um 158°`);
ok(GRASS_RGB[0] === (PAL.grass[1] >> 16) && GRASS_RGB[1] === ((PAL.grass[1] >> 8) & 255) && GRASS_RGB[2] === (PAL.grass[1] & 255), `Wiesenboden GRASS_RGB ${GRASS_RGB} ist nicht PAL.grass[1] (ein Grün, eine Quelle)`);
// Fensterrahmen mindestens 0,06 heller als jede Wandfarbe (sonst verschmelzen sie auf weißen Fassaden)
const [Lf] = lch(PAL.frame);
for (const x of PAL.wall) ok(Lf - lch(x)[0] >= 0.06, `Fensterrahmen ${hex(PAL.frame)} nur ${(Lf - lch(x)[0]).toFixed(3)} heller als die Wand ${hex(x)}`);
// Signalfarben bleiben, wie sie vor dem Umbau waren (Lesbarkeit beim Fahren geht vor)
const SIGNAL = { signBlue: 0x1f5fae, signYellow: 0xffd23f, signGreen: 0x2f8f4e, marking: 0xf7f5ee, red: 0xe5483a, orange: 0xf08a2c, gold: 0xf2c230 };
for (const [k, v] of Object.entries(SIGNAL)) ok(PAL[k] === v, `Signalfarbe PAL.${k} ist ${hex(PAL[k])} statt ${hex(v)}`);

// --- 3. Der Filter -------------------------------------------------------------------------------------------------
// Kopien alter Palettenwerte folgen der Palette
for (const [alt, neu] of [[0x7ab648, PAL.grass[1]], [0x75bd56, PAL.grass[1]], [0x6fb352, PAL.crown[1]], [0x3f7d55, PAL.conifer[0]], [0xfaf7f0, PAL.wall[6]], [0xfdfbf5, PAL.frame]]) {
  ok(stil(alt) === neu, `alter Palettenwert ${hex(alt)} wird ${hex(stil(alt))} statt ${hex(neu)}`);
}
// Grenzen über ein Raster aller Farben: Helligkeit 0,28 bis 0,94 (Wände bis 0,90), Buntheit höchstens 0,205
let maxL = 0;
let maxLw = 0;
let minL = 1;
let maxC = 0;
for (let r = 0; r < 256; r += 15) {
  for (let g = 0; g < 256; g += 15) {
    for (let b = 0; b < 256; b += 15) {
      const x = (r << 16) | (g << 8) | b;
      if (istFrei(x)) continue;
      const [L, C] = lch(stil(x));
      maxL = Math.max(maxL, L);
      minL = Math.min(minL, L);
      maxC = Math.max(maxC, C);
      maxLw = Math.max(maxLw, lch(stil(x, true))[0]);
    }
  }
}
ok(maxL <= 0.94 && maxLw <= 0.9 && minL >= 0.28 - 1e-3, `Helligkeit nach dem Filter ${minL.toFixed(3)} bis ${maxL.toFixed(3)} (Wände bis ${maxLw.toFixed(3)}) statt 0,28 bis 0,94 (0,90)`);
ok(maxC <= 0.205, `Buntheit nach dem Filter bis ${maxC.toFixed(3)} statt höchstens 0,205`);
// mittlere Werte bleiben, wie sie sind
for (const x of [0x8a6fd1, 0xb5713c, 0xe8b89a, 0xd9c9a6]) ok(stil(x) === x, `${hex(x)} (mittlere Helligkeit und Buntheit, kein Grün) wird ${hex(stil(x))}`);
// Grün dreht zum Wiesengrün, ohne darüber hinaus; Nadelbaumgrün bleibt kühl
{
  const [, , h0] = lch(0x6aa64f);
  const [, , h1] = lch(stil(0x6aa64f));
  ok(h1 < h0 - 1 && h1 > hw, `Heckengrün ${hex(0x6aa64f)} ${h0.toFixed(1)}° → ${h1.toFixed(1)}° (soll Richtung Wiesengrün ${hw.toFixed(0)}° drehen)`);
  const [, , hn] = lch(0x4a8a58);
  ok(Math.abs(lch(stil(0x4a8a58))[2] - hn) < 0.5, `Nadelbaumgrün ${hex(0x4a8a58)} (${hn.toFixed(1)}°) wird zum Wiesengrün gezogen`);
}
// neutrale Graue werden leicht warm, ihre Helligkeit bleibt
{
  const [L0] = lch(0x808080);
  const [L1, C1, h1] = lch(stil(0x808080));
  ok(Math.abs(L1 - L0) < 0.005 && C1 > 0.003 && C1 < 0.012 && h1 > 60 && h1 < 95, `Grau ${hex(0x808080)} → ${hex(stil(0x808080))} (C ${C1.toFixed(4)}, ${h1.toFixed(0)}°) statt leicht warm`);
}

// --- 4. Ausnahmen der Bausteine ------------------------------------------------------------------------------------
for (const [k, v] of Object.entries(LAMP_OFF)) ok(istFrei(v), `Lampe aus (${k}) ${hex(v)} läuft durch den Stilfilter`);
// Ampellichter an und aus und die Scheiben der alten Laterne (street.js) behalten ihre Farbe
const strasse = readFileSync(new URL('../src/world/kit/street.js', import.meta.url), 'utf8');
for (const name of ['LIT', 'DARK', 'LATERNE']) {
  const m = new RegExp(`const ${name} = frei\\(([^;]*)\\);`).exec(strasse);
  ok(!!m, `street.js: ${name} ist nicht mit frei() ausgenommen`);
  for (const h of m?.[1].match(/0x[0-9a-f]{6}/gi) ?? []) ok(istFrei(Number(h)), `Licht ${name} ${h} läuft durch den Stilfilter`);
}
// Brunnenplatz (D4): das Pflaster in den Tönen der Palette und der Steckbriefe bleibt
ok(istFrei(mix(CITY.sand, 0xffffff, 0.25)) && istFrei(mix(CITY.sand, PAL.stone, 0.55)), 'Brunnenplatz-Pflaster läuft durch den Stilfilter');
for (const [k, P] of Object.entries(PAVES)) if (k !== 'platten') ok(istFrei(P.slab[1]) && istFrei(mix(P.slab[0], 0xffffff, 0.08)), `Brunnenplatz-Pflaster ${k} läuft durch den Stilfilter`);
ok(PAVEMENT.slab.length === 2, 'Gehweg-Platten (PAVEMENT) fehlen');

// --- 5. Materialklassen (curve.js W, Paket P3) -----------------------------------------------------------------------
// Metall über 0,3 nur mit ausdrücklicher Ausnahme; die Klassen ziehen ihre Werte in die Grenzen und filtern die Farbe
{
  // three.js warnt bei Schlüsseln, die ein Material nicht kennt: glanz und wand dürfen dort nicht ankommen
  const warnungen = [];
  const warn = console.warn;
  console.warn = (...a) => warnungen.push(a.join(' '));
  const blank = W.std({ color: 0x8e9398, metalness: 0.75, roughness: 0.38 });
  ok(blank.metalness === METALL_MAX, `W.std ohne Ausnahme: Metall ${blank.metalness} statt höchstens ${METALL_MAX}`);
  const chrom = W.std({ color: 0xd2d6da, metalness: 0.85, roughness: 0.28, glanz: true });
  ok(chrom.metalness === 0.85 && !('glanz' in chrom), 'W.std mit glanz: true behält sein Metall (und reicht glanz nicht an three.js weiter)');
  ok(W.phys({ color: 0x060708, metalness: 0.5, clearcoat: 1 }).metalness === 0.5, 'W.phys (Spielerauto) behält sein Metall');
  const farbe = (m) => m.color.getHex();
  const lack = W.lack({ color: 0x9aa1a8, metalness: 0.7, roughness: 0.2, envMapIntensity: 0.9 });
  ok(lack.metalness === KLASSE.lack.metall[1] && lack.roughness === KLASSE.lack.rauheit[0] && lack.envMapIntensity === KLASSE.lack.spiegelung, `W.lack: Metall ${lack.metalness}, Rauheit ${lack.roughness}, Spiegelung ${lack.envMapIntensity} außerhalb der Klasse`);
  ok(farbe(lack) === stil(0x9aa1a8), `W.lack: Farbe ${hex(farbe(lack))} statt ${hex(stil(0x9aa1a8))} (Stilfilter)`);
  const glas = W.glas({ color: 0x101418, metalness: 0.8, roughness: 0.1 });
  const [Lg] = lch(farbe(glas));
  ok(glas.metalness === 0 && glas.roughness === KLASSE.glas.rauheit[0] && glas.envMapIntensity <= KLASSE.glas.spiegelung, 'W.glas: Metall, Rauheit oder Spiegelung außerhalb der Klasse');
  ok(Lg >= KLASSE.glas.hell - 0.005, `W.glas: Scheibe ${hex(farbe(glas))} bei L ${Lg.toFixed(3)}, dunkler als ${KLASSE.glas.hell}`);
  const matt = W.matt({ color: PAL.wall[0], roughness: 0.5 });
  ok(matt.roughness === KLASSE.matt.rauheit[0] && matt.metalness === 0 && farbe(matt) === PAL.wall[0], 'W.matt: Rauheit oder Metall außerhalb der Klasse, oder die Palettenfarbe wurde gefiltert');
  const tex = W.lack({ map: { isTexture: true }, color: 0x123456 });
  ok(farbe(tex) === 0x123456, 'W.lack mit Textur: die Farbe ist ein Faktor der Textur und bleibt unberührt');
  const fassade = W.matt({ color: 0xf3ecdc, wand: true });
  ok(farbe(fassade) === stil(0xf3ecdc, true) && lch(farbe(fassade))[0] <= 0.9 + 0.005, `W.matt mit wand: true: ${hex(farbe(fassade))} statt der Obergrenze der Wände`);
  console.warn = warn;
  ok(!warnungen.length, `Materialklassen: three.js warnt (${warnungen[0]})`);
}
// Nässe (setWet läuft jedes Bild): trocken gilt wieder die Klasse. Bis zur Korrektur in P3 setzte setWet die
// Schutzplanken der Autobahn in jedem Bild auf Rauheit 0,38 zurück, unter die Grenze der lackierten Klasse.
{
  // Leinwand als Attrappe (wie xxl-test): die Texturen werden gebaut, aber nicht gemalt
  const bild = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => bild(w, h) : k === 'createImageData' ? (w, h) => bild(w, h) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
  const { Road, RAIL } = await import('../src/world/road.js');
  const { RoadMaterials } = await import('../src/world/xxl/roadkit.js');
  const road = new Road({ add() {} });
  const kit = new RoadMaterials();
  const mats = new Set(Object.values(kit).filter((m) => m?.isMaterial));
  road.group.traverse((o) => {
    for (const m of [o.material].flat()) if (m?.isMaterial) mats.add(m);
  });
  const klassen = [...mats].filter((m) => m.userData.klasse);
  ok(klassen.includes(road.railMat) && klassen.includes(kit.rail), 'Schutzplanken: ohne Materialklasse (userData.klasse)');
  ok(RAIL.roughness >= KLASSE.lack.rauheit[0] && RAIL.metalness <= KLASSE.lack.metall[1], `Schutzplanke (RAIL): Rauheit ${RAIL.roughness}, Metall ${RAIL.metalness} außerhalb der lackierten Klasse`);
  const imRahmen = (m) => {
    const K = KLASSE[m.userData.klasse];
    return m.roughness >= K.rauheit[0] - 1e-9 && m.roughness <= K.rauheit[1] + 1e-9 && m.metalness >= K.metall[0] && m.metalness <= K.metall[1] + 1e-9 && m.envMapIntensity <= K.spiegelung + 1e-9;
  };
  for (const w of [0, 1, 0.4, 0]) {
    road.setWet(w);
    kit.setWet(w);
  }
  for (const m of klassen) ok(imRahmen(m), `nach dem Regen trocken: ${m.name || m.type} (${m.userData.klasse}) mit Rauheit ${m.roughness}, Metall ${m.metalness}, Spiegelung ${m.envMapIntensity} außerhalb der Klasse`);
  ok(road.railMat.roughness === RAIL.roughness && kit.rail.roughness === RAIL.roughness, `Schutzplanken trocken: Rauheit ${road.railMat.roughness} und ${kit.rail.roughness} statt ${RAIL.roughness}`);
}

if (failed) {
  console.error(`stil-test: ${failed} Fehler`);
  process.exit(1);
}
console.log(`✓ stil-test: Palette (${Object.values(PAL).flat().length} Werte) und Stilfilter halten die Regeln; Helligkeit nach dem Filter ${minL.toFixed(2)} bis ${maxL.toFixed(2)}, Buntheit bis ${maxC.toFixed(3)}`);
