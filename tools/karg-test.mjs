// Die karge Grafik (Code-Audit 11, R84-A204, 1.1.2027; src/karg.js, src/lesbar.js, src/input.js bildDauer). Firefox mit Schutz
// vor Fingerabdrücken, der Mullvad- und der Tor-Browser erlauben jeder Seite nur acht Übergabewerte und acht Texturen je
// Programm, Texturen bis 2048 Punkte, und geben beim Lesen einer Leinwand Rauschen zurück. Dort war die Welt schwarz.
//
// Hier zeichnet der echte WebGLRenderer von three.js die echte Welt, das Cockpit und die Facecam auf eine Grafikkarte zum
// Schein (lib/scheingl.mjs) und gibt ihr jeden Shader so, wie ihn der Browser bekäme:
// 1. Wer hat die kleinen Grenzen? Nur dort greift src/karg.js, überall sonst kommt kein Shader daran vorbei.
// 2. Jedes Programm passt danach in acht Zeilen und acht Texturen (gezählt wie in Firefox), vorher etliche nicht.
// 3. Was der Bildpunkt jetzt selbst ausrechnet, ist dasselbe, was ihm die Ecke bisher mitgab: Ort, Nebel, Fernschatten, Schatten.
// 4. Liest der Browser eine Leinwand nicht zurück, malt das Spiel ohne das Lesen: Wiese, gespiegelte Schrift, Fotos.
// 5. Zeitmarken auf 1/60 s gerundet: Die Uhr geht trotzdem richtig, und das Bild läuft gleichmäßig.
// Ob der Browser die Programme wirklich bindet, sieht tools/firefox-probe.mjs, alle Programme einer Rundreise zählt die
// Welt-Probe.
import { THREE, makeWorld, G } from './lib/xxlwelt.mjs';
import { scheinGl } from './lib/scheingl.mjs';
import { rechner, vorab } from './lib/glsl.mjs';
import { bedarf } from './lib/grafikgrenzen.mjs';
import { mainSource } from './lib/main-source.mjs';
import { W as STOFFE, sunUniforms } from '../src/curve.js';
import { bildDauer } from '../src/input.js';
import { kargeGrafik } from '../src/karg.js';
import { LEINWAND, leinwandLesbar } from '../src/lesbar.js';
import { Warp } from '../src/map/warp.js';
import { schriftSpiegeln, schriftTextur, schriftZelle } from '../src/schrift.js';
import { grassTexture } from '../src/textures.js';
import { mulberry32 } from '../src/util.js';
import { Sky, platzDunst } from '../src/world/sky.js';

let n = 0;
let schlecht = 0;
const ok = (wahr, was) => {
  n++;
  if (wahr) return;
  schlecht++;
  if (schlecht < 20) console.log('  FEHLER: ' + was);
};

/** Der echte Renderer auf einer Grafikkarte zum Schein mit diesen Grenzen. texte: jeder Shader, wie er beim Browser ankommt. */
function karte({ werte = 15, texturen = 16, kante = 4096 } = {}) {
  const gl = scheinGl(960, 540);
  const fragt = gl.getParameter;
  const grenzen = new Map([[gl.MAX_VARYING_VECTORS, werte], [gl.MAX_TEXTURE_IMAGE_UNITS, texturen], [gl.MAX_TEXTURE_SIZE, kante], [gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS, 2 * texturen]]);
  gl.getParameter = (k) => grenzen.get(k) ?? fragt(k);
  gl.createShader = (art) => ({ art });
  gl.getShaderParameter = (s, k) => (k === gl.SHADER_TYPE ? s.art : true);
  const texte = [];
  gl.shaderSource = (s, text) => texte.push({ fragment: s.art === gl.FRAGMENT_SHADER, text });
  const canvas = { width: 960, height: 540, style: {}, addEventListener() {}, removeEventListener() {} };
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  return { renderer, gl, texte };
}

// --- 1. Wo greift sie? ------------------------------------------------------------------------------------------------
for (const [werte, texturen, karg] of [[32, 32, false], [15, 16, false], [14, 16, true], [15, 15, true], [8, 8, true]]) {
  const { renderer, gl } = karte({ werte, texturen });
  const vorher = gl.shaderSource;
  ok(kargeGrafik(renderer) === karg, `${werte} Werte, ${texturen} Texturen: ${karg ? 'nicht karg' : 'karg, obwohl der Browser genug erlaubt'}`);
  ok((gl.shaderSource !== vorher) === karg, `${werte} Werte, ${texturen} Texturen: Die Shader gehen ${karg ? 'nicht ' : ''}durch src/karg.js`);
}

// --- 2. Die echte Welt ------------------------------------------------------------------------------------------------
const { Cockpit } = await import('../src/cockpit/cockpit.js');
const { Facecam } = await import('../src/cockpit/facecam.js');
const { renderer, gl, texte } = karte({ werte: 8, texturen: 8, kante: 2048 });
ok(kargeGrafik(renderer), 'acht Werte und acht Texturen: nicht karg');
const durch = gl.shaderSource;
const original = [];
gl.shaderSource = (s, text) => {
  original.push(text);
  durch(s, text);
};
renderer.shadowMap.enabled = true;
const W = makeWorld();
new Sky(renderer, W.scene);
const auge = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 6000);
// (ein Netz ohne Normalen, wie die Schatten der stehenden Wagen: three.js zeichnet es flach)
const flach = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0, -20).deleteAttribute('normal'), STOFFE.std({ color: 0x888888 }));
flach.receiveShadow = true;
W.scene.add(flach);
for (const ort of [undefined, G.places.find((p) => p.name === 'Hanau')]) {
  W.start(ort);
  W.step(10, 30);
  W.scene.traverse((o) => (o.frustumCulled = false));
  auge.position.set(W.p.x, 1.3, 0);
  auge.lookAt(W.p.x, 1.2, -50);
  auge.updateMatrixWorld(true);
  renderer.render(W.scene, auge);
}
for (const szene of [new Cockpit().scene, new Facecam().scene]) {
  szene.traverse((o) => (o.frustumCulled = false));
  renderer.render(szene, auge);
}
const paare = [];
for (let i = 1; i < texte.length; i++) if (texte[i].fragment && !texte[i - 1].fragment) paare.push({ ecke: texte[i - 1].text, punkt: texte[i].text, vorher: original[i] });
const art = (q) => /#define SHADER_(?:NAME|TYPE)[ \t]+(\S+)/.exec(q)?.[1] ?? 'Shader';
const hoch = { zeilen: 0, texturen: 0, alteZeilen: 0, alteTexturen: 0, eng: 0 };
for (const { punkt, vorher } of paare) {
  const jetzt = bedarf(punkt);
  const alt = bedarf(vorher);
  hoch.zeilen = Math.max(hoch.zeilen, jetzt.zeilen);
  hoch.texturen = Math.max(hoch.texturen, jetzt.texturen);
  hoch.alteZeilen = Math.max(hoch.alteZeilen, alt.zeilen);
  hoch.alteTexturen = Math.max(hoch.alteTexturen, alt.texturen);
  if (alt.zeilen > 8 || alt.texturen > 8) hoch.eng++;
  ok(jetzt.zeilen <= 8, `${art(punkt)}: ${jetzt.zeilen} Zeilen Übergabewerte, erlaubt sind acht (${jetzt.werte.join(', ')})`);
  ok(jetzt.texturen === Math.min(alt.texturen, 8), `${art(punkt)}: ${jetzt.texturen} Texturen statt ${Math.min(alt.texturen, 8)}, vorher ${alt.texturen} (${jetzt.namen.join(', ')})`);
}
ok(paare.length >= 60 && hoch.alteZeilen > 10 && hoch.alteTexturen > 9 && hoch.eng >= 10, `Die Welt zeigt zu wenig: ${paare.length} Programme, vorher höchstens ${hoch.alteZeilen} Zeilen und ${hoch.alteTexturen} Texturen`);
console.log(`  ${paare.length} Programme, ${hoch.eng} davon zu groß: bis ${hoch.alteZeilen} Zeilen und ${hoch.alteTexturen} Texturen, karg bis ${hoch.zeilen} und ${hoch.texturen}`);

// --- 3. Dieselben Werte -----------------------------------------------------------------------------------------------
// Vertex- und Fragment-Shader jedes Programms rechnen an denselben zufälligen Ecken: Was die Ecke bisher mitgab (das Ende
// ihres Shaders ab der gebogenen Welt), muss der Bildpunkt aus vViewPosition und der Normalen ebenso herausbekommen.
const zufall = mulberry32(204);
const z = (a, b) => a + (b - a) * zufall();
const eins = (liste) => liste[Math.floor(zufall() * liste.length)];
const spalten = (m) => [0, 4, 8, 12].map((i) => Array.from(m.elements.slice(i, i + 4)));
const lage = (weit) => new THREE.Matrix4().compose(new THREE.Vector3(z(-weit, weit), z(-5, 20), z(-weit, weit)), new THREE.Quaternion(z(-1, 1), z(-1, 1), z(-1, 1), z(-1, 1)).normalize(), new THREE.Vector3(1, 1, 1));
const gleich = (a, b) => [a].flat(3).every((x, i) => Math.abs(x - [b].flat(3)[i]) <= 1e-6 * (1 + Math.abs(x)));
const mitFunktionen = (text, U) => {
  for (const name of ['cwFern', 'transformNormalByInverseViewMatrix']) {
    if (!new RegExp(`\\bvec3 ${name}\\(`).test(text)) continue;
    const f = rechner(text, name);
    U[name] = (...a) => f(U, ...a);
  }
  return U;
};
const gesehen = { Nebel: 0, Schatten: 0, Plüsch: 0, 'weiche Formen': 0, 'flache Flächen': 0, Ort: 0, Fernschatten: 0, Verbund: 0 };
for (const { ecke, punkt } of paare) {
  const P = vorab(`${punkt}\nvec3 prüfOrt() {\nreturn vWorldPosition;\n}\nvec3 prüfFern() {\nreturn vCwFar;\n}\n`.replaceAll('prüf', 'pruef'));
  if (!P.includes('void cwKarg()')) continue;
  const V = vorab(ecke);
  const haupt = V.indexOf('void main()');
  const ab = Math.max(V.indexOf('vCwFar = (', haupt), V.indexOf('mvPosition = viewMatrix * cwPos;', haupt) * !V.includes('vCwFar = ('));
  ok(ab > haupt, `${art(punkt)}: Der Vertex-Shader endet anders als erwartet`);
  const vorher = rechner(`${V.slice(0, haupt)}void ecke() {\nvec4 mvPosition = vec4( 0.0 );\nvec4 gl_Position = vec4( 0.0 );\n${V.slice(ab)}`, 'ecke');
  const jetzt = rechner(P, 'cwKarg');
  const ort = /pruefOrt\(\) \{[^}]*cameraPosition/.test(P) && V.includes('vWorldPosition =') && rechner(P, 'pruefOrt');
  const fern = /pruefFern\(\) \{[^}]*uFarM/.test(P) && rechner(P, 'pruefFern');
  const nebel = P.includes('vFogBack = vec4(');
  const schatten = P.includes('vDirectionalShadowCoord[ 0 ] = ');
  for (const [was, da] of [['Nebel', nebel], ['Schatten', schatten], ['Plüsch', punkt.includes('#define CW_PLUESCH')], ['weiche Formen', ecke.includes('#define CW_WEICH_AUSSEN')], ['flache Flächen', punkt.includes('#define FLAT_SHADED')], ['Ort', ort], ['Fernschatten', fern], ['Verbund', V.includes('instanceMatrix * ort')]]) if (da) gesehen[was]++;
  let falsch = '';
  for (let k = 0; k < 40 && !falsch; k++) {
    platzDunst(k % 2 === 1);
    auge.position.set(z(-8, 8), z(1, 30), z(-20, 20));
    auge.quaternion.set(z(-1, 1), z(-1, 1), z(-1, 1), z(-1, 1)).normalize();
    auge.updateMatrixWorld(true);
    const sonne = new THREE.OrthographicCamera(-60, 60, 60, -60, 1, 400);
    sonne.position.set(z(-100, 100), z(40, 200), z(-100, 100));
    sonne.lookAt(0, 0, 0);
    sonne.updateMatrixWorld(true);
    const modell = lage(200);
    const stueck = lage(50);
    const position = [z(-5, 5), z(-5, 5), z(-5, 5)];
    const gerade = new THREE.Vector4(...position, 1).applyMatrix4(V.includes('instanceMatrix * ort') ? stueck : new THREE.Matrix4()).applyMatrix4(modell);
    const normale = [z(-1, 1), z(-1, 1), z(-1, 1)];
    const weich = eins([0, 0.02, 0.06, 0.1, 0.11, 0.4, 0.95, 1, 9]);
    const fest = {
      viewMatrix: spalten(auge.matrixWorldInverse), cameraPosition: auge.position.toArray(), uFarM: spalten(sunUniforms.uFarM.value.copy(lage(100))),
      directionalShadowMatrix: [spalten(new THREE.Matrix4().multiplyMatrices(sonne.projectionMatrix, sonne.matrixWorldInverse))], directionalLightShadows: [{ shadowNormalBias: 0.05 }],
      uCwBack: Array.from(THREE.ShaderLib.lambert.uniforms.uCwBack.value),
      // (Kamm der Hügel ringsum je Richtung zwei Zahlen, dann Klarheit, Ende der Sicht, Fuß, Seite und der Kurs)
      uCwFern: [...Array.from({ length: 30 }, () => [z(10, 200), z(0, 2), z(10, 200), z(0, 2)]), [z(0.2, 1), 1550, z(-5, 0), eins([1, -1])], [Math.cos(k), Math.sin(k), 0, 0]],
    };
    const a = mitFunktionen(V, {
      ...fest, cwPos: [z(-500, 500), z(-10, 120), z(...eins([[-1500, -400], [-400, 0], [0, 250]])), 1], projectionMatrix: spalten(auge.projectionMatrix), transformedNormal: normale.map((x) => x * 3),
      cwWeich: V.includes('const float cwWeich = 1.0;') ? 1 : weich < 0.105 ? 0 : weich, position, modelMatrix: spalten(modell), instanceMatrix: spalten(stueck), lage: [0, 0, 0, 0], vDirectionalShadowCoord: [null],
    });
    vorher(a);
    const b = mitFunktionen(P, {
      ...fest, vViewPosition: a.vViewPosition, vNormal: new THREE.Vector3(...normale).normalize().toArray(),
      vCwGerade: gerade.toArray().slice(0, 3), vCw: [weich, 0, 0, 0], vDirectionalShadowCoord: [null],
    });
    jetzt(b);
    for (const [was, soll, ist] of [
      ['vFogDepth', a.vFogDepth, nebel && b.vFogDepth], ['vFogBack', a.vFogBack, nebel && b.vFogBack], ['vDirectionalShadowCoord', a.vDirectionalShadowCoord, schatten && b.vDirectionalShadowCoord],
      ['vWorldPosition', a.vWorldPosition, ort && ort(b)], ['vCwFar', a.vCwFar, fern && fern(b)],
    ]) if (ist !== false && !gleich(soll, ist)) falsch ||= `${was} ist ${JSON.stringify(ist)} statt ${JSON.stringify(soll)}`;
  }
  ok(!falsch, `${art(punkt)}: ${falsch}`);
}
platzDunst(false);
for (const [was, wie] of Object.entries(gesehen)) ok(wie > 0, `Kein Programm der Welt zeigt: ${was}`);
console.log(`  dieselben Werte: ${Object.entries(gesehen).map(([was, wie]) => `${was} ${wie}`).join(', ')}`);

// --- 4. Die Leinwand lesen --------------------------------------------------------------------------------------------
const echt = document.createElement;
/** Eine Leinwand, die mitschreibt, was auf ihr geschieht, und beim Lesen lies(x, y, b, h, Farbe) antwortet. */
const leinwand = (rufe, lies) => () => {
  const stift = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : (...a) => {
      rufe.push(k);
      if (k === 'getImageData') return { width: a[2], height: a[3], data: Uint8ClampedArray.from({ length: a[2] * a[3] * 4 }, (_, i) => lies(i)) };
      return { addColorStop() {} };
    }),
  });
  return { width: 300, height: 150, style: {}, getContext: () => stift };
};
const BLAU = [0x33, 0x66, 0x99, 0xff];
const sperre = () => {
  throw new Error('SecurityError');
};
for (const [was, lies, soll] of [
  ['genau', (i) => BLAU[i % 4], true], ['privates Fenster, einzelne Punkte um eine Stufe daneben', (i) => BLAU[i % 4] + (i % 7 === 0 ? 1 : 0), true],
  ['Rauschen', () => zufall() * 256, false], ['alles weiß', () => 255, false], ['alles leer', () => 0, false], ['gesperrt', sperre, false],
]) {
  LEINWAND.lesbar = null;
  document.createElement = leinwand([], lies);
  ok(leinwandLesbar() === soll, `Leinwand lesen, ${was}: ${soll ? 'gilt als Rauschen' : 'gilt als lesbar'}`);
}
const malen = mainSource();
const kodieren = new Function('leinwandLesbar', 'FileReader', `${malen.slice(malen.indexOf('function encodePicture('), malen.indexOf('/**', malen.indexOf('function encodeNow(')))}\nreturn { encodePicture, encodeNow };`);
class Leser {
  readAsDataURL() {
    this.result = 'data:image/webp;base64,AA';
    this.onload();
  }
}
for (const lesbar of [true, false]) {
  LEINWAND.lesbar = lesbar;
  const wie = lesbar ? 'lesbar' : 'Rauschen';
  let rufe = [];
  document.createElement = leinwand(rufe, () => 90);
  const wiese = grassTexture();
  const gelesen = () => rufe.filter((r) => r === 'getImageData' || r === 'putImageData').length;
  ok(wiese.image && rufe.includes('fillRect') && gelesen() === (lesbar ? 2 : 0), `Wiese (${wie}): ${gelesen()}-mal gelesen und zurückgeschrieben`);
  // ein Schild im Linksverkehr, das in der Fahrt neu beschrieben wird
  rufe = [];
  document.createElement = leinwand(rufe, () => 90);
  const schild = schriftTextur(new THREE.CanvasTexture(document.createElement('canvas')), [[0, 0, 40, 20]]);
  schriftSpiegeln(true);
  rufe.length = 0;
  schriftZelle(schild, [0, 0, 40, 20]);
  schriftSpiegeln(false);
  schild.dispose();
  ok(gelesen() === (lesbar ? 2 : 0) && rufe.includes('drawImage') === !lesbar, `Schild im Linksverkehr (${wie}): ${rufe.join(', ')}`);
  // ein Foto fürs Album
  const { encodePicture, encodeNow } = kodieren(leinwandLesbar, Leser);
  const foto = { toBlob: (fn, type) => fn({ type }), toDataURL: (type) => `data:${type};base64,AA` };
  ok(!!(await encodePicture(foto, 'image/webp', 0.8)) === lesbar && !!encodeNow(foto, 'image/webp', 0.8) === lesbar, `Foto (${wie}): ${lesbar ? 'fehlt' : 'ein buntes Viereck'}`);
}
// Die Karte im Navi dreht die Grafikkarte nur, wo ihre Ausschnitte hineinpassen. Sonst zeichnet sie sich flach wie ohne WebGL
for (const kante of [2048, 4096]) {
  const g = scheinGl();
  const fragt = g.getParameter;
  g.getParameter = (k) => (k === g.MAX_TEXTURE_SIZE ? kante : fragt(k));
  g.getShaderParameter = () => true;
  document.createElement = () => ({ width: 0, height: 0, addEventListener() {}, getContext: () => g });
  ok(!!Warp.create(640, 400) === kante > 2048 && !!g.zahl.createTexture === kante > 2048, `Karte im Navi bei Texturen bis ${kante} Punkte: ${g.zahl.createTexture ?? 0} Ausschnitte angelegt`);
}
document.createElement = echt;

// --- 5. Die Uhr -------------------------------------------------------------------------------------------------------
// Firefox mit Schutz vor Fingerabdrücken zeichnet höchstens 60 Bilder je Sekunde und rundet ihre Zeitmarken auf 1/60 s ab.
// 20 Sekunden Bilder, die nicht ganz gleichmäßig kommen: Rund jedes zehnte hat dieselbe Marke wie das davor.
{
  const wann = Array.from({ length: 1200 }, (_, i) => (i + 0.5 + z(-0.3, 0.3) + 0.45 * Math.sin(i / 40)) / 60);
  const marken = wann.map((t) => Math.floor(t * 60) / 60);
  const abstand = marken.slice(1).map((t, i) => t - marken[i]);
  const doppelt = abstand.filter((d) => d === 0).length;
  const summe = (liste) => liste.reduce((s, d) => s + d, 0);
  const dauer = bildDauer();
  const gezaehlt = abstand.map(dauer);
  const echte = marken.at(-1) - marken[0];
  ok(doppelt > 60 && summe(abstand.map((d) => d || 1 / 60)) > 1.04 * echte, `Die nachgestellten Zeitmarken zeigen den Fehler nicht: ${doppelt} doppelte`);
  ok(Math.abs(summe(gezaehlt) - echte) <= 0.051, `Gerundete Zeitmarken: Die Uhr zählt ${summe(gezaehlt).toFixed(2)} statt ${echte.toFixed(2)} s`);
  ok(Math.max(...gezaehlt) < 1.01 / 30 && gezaehlt.filter((d) => d > 1.5 / 60).length < doppelt / 3, `Gerundete Zeitmarken: ${gezaehlt.filter((d) => d > 1.5 / 60).length} Sprünge im Bild, vorher ${doppelt}`);
  // überall sonst: jeder Abstand unverändert, auf den Punkt
  const glatt = bildDauer();
  ok([1 / 240, 1 / 144, 1 / 60, 0.0331, 0.25, 3].every((d) => glatt(d) === d), 'Genaue Zeitmarken: bildDauer ändert einen Abstand');
  ok([NaN, -0.5].every((d) => glatt(d) === 1 / 60) && glatt(1 / 60) === 1 / 60, 'Ein Rücksprung der Uhr zählt 1/60 s und verkürzt danach kein Bild');
}

// --- 6. Die Größe des Bilds -------------------------------------------------------------------------------------------
{
  const zeile = /\nconst dichte = \(\) => ([^\n]*);\n/.exec(malen)?.[1];
  ok(zeile && malen.includes('kante = renderer.capabilities.maxTextureSize;') && malen.indexOf('kargeGrafik(renderer)') < malen.indexOf('let quality = qualityPreset();'), 'main.js fragt den Browser nicht, wie groß eine Textur sein darf');
  const dichte = new Function('window', 'kante', `return ${zeile};`);
  for (const [b, h] of [[1280, 720], [1920, 1080], [2560, 1440], [900, 1600]]) {
    const pr = Math.min(dichte({ devicePixelRatio: 2, innerWidth: b, innerHeight: h }, 2048), 1.5);
    ok(Math.max(b, h) * pr <= 2048.001, `Fenster ${b} × ${h}: Das Bild ist ${Math.round(Math.max(b, h) * pr)} Punkte groß, erlaubt sind 2048`);
  }
  for (const [b, h, dpr, kante] of [[915, 412, 3.5, 4096], [1366, 1024, 2, 4096], [1920, 1080, 1, 8192], [3840, 2160, 2, 16384], [1536, 730, 1.25, 16384]])
    ok(dichte({ devicePixelRatio: dpr, innerWidth: b, innerHeight: h }, kante) === dpr, `Fenster ${b} × ${h} auf einem echten Gerät: nicht mehr so scharf wie der Bildschirm`);
  ok(dichte({ innerWidth: 1280, innerHeight: 720 }, Infinity) === 1, 'ohne devicePixelRatio zählt 1');
}

console.log(`karge Grafik: ${n - schlecht}/${n} Prüfungen bestanden`);
process.exit(schlecht ? 1 : 0);
