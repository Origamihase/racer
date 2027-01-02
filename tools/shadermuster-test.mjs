// Prüfstand: Jeder Eingriff des Spiels in die Shader von three.js trifft (Code-Audit 9, Befund RD1, 16.12.2026).
//   node tools/shadermuster-test.mjs
// Das Spiel ändert die Shader von three.js mit Text-Ersetzungen (String.replace/replaceAll): in den Bausteinen
// (THREE.ShaderChunk, THREE.ShaderLib) beim Laden der Module und je Material in onBeforeCompile. Findet ein Muster
// nichts, etwa weil three.js die Zeile umgeschrieben hat, gibt replace den Text unverändert zurück, und der Eingriff
// fällt still weg: So fehlte Mini Adam seit dem Wechsel auf three.js 0.187 (08.12.2026) acht Tage lang der weiche
// Schattenrand und der Flausch-Rand (plushMaterial.js), ohne dass ein Prüfstand oder die Konsole etwas sagte.
// Hier läuft jeder Eingriff gegen die Shader von three.js, so wie der Renderer sie übergibt (WebGLPrograms: der
// Shader aus ShaderLib nach dem Typ des Materials, die Uniforms als Kopie), an echten Materialien des Spiels (Welt
// samt Verkehr, Orten und Flüssen, Tesla mit Mini Adam und offenem Fenster, Cockpit, Facecam, Rückfahrkamera,
// Kurvenschilder):
//   1. Jede Ersetzung im Text eines Shaders, die aus src/ kommt, ändert ihn (bis auf die begründeten AUSNAHMEN).
//   2. Jede Stelle in src/, die onBeforeCompile setzt, ist hier gebaut und gelaufen, und jedes Modul, das ShaderChunk
//      oder ShaderLib anfasst, ist geladen – eine neue Stelle ohne Bau hier fällt auf, statt ungeprüft zu bleiben.
//   3. Kein Eingriff wirft; es laufen mindestens so viele Materialien und Ersetzungen wie beim Bau des Prüfstands.
//   4. Zwei Materialien mit demselben Schlüssel (customProgramCacheKey) haben denselben Shader. three.js übersetzt je
//      Schlüssel nur einmal: Wer den Shader ändert und den Schlüssel stehen lässt, gibt seine Änderung an fremde
//      Materialien weiter oder verliert sie, je nachdem, welches zuerst im Bild war („Grafik, Teil 2“, 22.12.2026: So
//      hätten Schilder das Korn des Asphalts bekommen).
//   5. Kein Shader rechnet etwas, dessen Ergebnis die Norm offen lässt (GLSL ES 3.00): smoothstep mit vertauschten Kanten
//      und pow mit einer Basis, die unter 0 rutschen kann.
//   6. Springt in der Facecam die Eckfarbe auf einem einzigen Dreieck steil, liest der Shader sie mit centroid. Sonst rechnet
//      die Kantenglättung sie am Umriss bis unter null weiter, und ein schwarzer Punkt blitzt auf.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as espree from 'espree';

let failed = 0;
const ok = (cond, msg) => {
  if (!cond) {
    failed++;
    if (failed <= 40) console.error('✗ ' + msg);
  }
};

const SRC_URL = new URL('../src/', import.meta.url).href;
const SRC_DIR = fileURLToPath(SRC_URL);

// --- Mitschnitt der Ersetzungen ------------------------------------------------------------------------------------
// Fundstelle: das erste Glied des Aufrufstapels außerhalb dieses Prüfstands, wenn es in src/ liegt (sonst ruft three.js
// oder ein Werkzeug, und das zählt hier nicht)
const HIER = import.meta.url;
function fundstelle() {
  const zeilen = new Error().stack.split('\n');
  for (const z of zeilen) {
    const m = z.match(/(file:\/\/[^\s)]+?):(\d+):(\d+)\)?$/);
    if (!m || m[1] === HIER) continue;
    return m[1].startsWith(SRC_URL) ? { datei: 'src/' + m[1].slice(SRC_URL.length), zeile: +m[2], spalte: +m[3] } : null;
  }
  return null;
}
// Text eines Shaders (für Ersetzungen außerhalb von onBeforeCompile, also in Bausteinen beim Laden der Module)
const GLSL = /#include <|#if|#endif|void main|gl_|uniform |varying |\bvec[234]\b|\bfloat /;
const aufrufe = new Map();
let imMaterial = null; // das Material, dessen onBeforeCompile gerade läuft
let still = false;
for (const name of ['replace', 'replaceAll']) {
  const original = String.prototype[name];
  String.prototype[name] = function (muster, ersatz) {
    const aus = original.call(this, muster, ersatz);
    if (still) return aus;
    still = true;
    try {
      const ein = String(this);
      if (imMaterial || GLSL.test(ein)) {
        const f = fundstelle();
        if (f) {
          const key = `${f.datei}:${f.zeile}:${f.spalte}`;
          let a = aufrufe.get(key);
          if (!a) aufrufe.set(key, (a = { ...f, key, treffer: 0, fehl: [] }));
          if (aus !== ein) a.treffer++;
          else a.fehl.push({ muster: String(muster), wo: imMaterial ? `${imMaterial.type} von ${imMaterial.stelle}` : 'Baustein beim Laden' });
        }
      }
    } finally {
      still = false;
    }
    return aus;
  };
}

// --- Materialien mit eigenem onBeforeCompile einsammeln --------------------------------------------------------------
const THREE = await import('three');
const materialien = new Map(); // Material → Stelle in src/, die onBeforeCompile gesetzt hat (die letzte zählt)
const laeufe = new Set(); // Stellen, deren onBeforeCompile gelaufen ist (auch eine, die eine spätere nur noch aufruft)
{
  const proto = THREE.Material.prototype;
  const leer = proto.onBeforeCompile;
  const fn = new WeakMap();
  Object.defineProperty(proto, 'onBeforeCompile', {
    configurable: true,
    get() {
      return fn.get(this) || leer;
    },
    set(f) {
      fn.set(this, f);
      still = true;
      try {
        const s = fundstelle();
        if (!s) return;
        const stelle = `${s.datei}:${s.zeile}`;
        materialien.set(this, stelle);
        fn.set(this, function (...a) {
          laeufe.add(stelle);
          return f.apply(this, a);
        });
      } finally {
        still = false;
      }
    },
  });
}

// --- Was es in src/ gibt (Quelltext) ---------------------------------------------------------------------------------
const dateien = [];
(function lies(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) lies(dir + e.name + '/');
    else if (e.name.endsWith('.js')) dateien.push(dir.slice(SRC_DIR.length) + e.name);
  }
})(SRC_DIR);
const setzer = []; // jede Zeile mit „….onBeforeCompile = …“
const bausteinModule = []; // jedes Modul, das ShaderChunk oder ShaderLib anfasst
for (const d of dateien.sort()) {
  const zeilen = readFileSync(SRC_DIR + d, 'utf8').split('\n');
  zeilen.forEach((z, i) => {
    const code = z.replace(/\/\/.*$/, '');
    if (/\.onBeforeCompile\s*=(?!=)/.test(code) && !/^\s*\*/.test(z)) setzer.push(`src/${d}:${i + 1}`);
  });
  if (/\bShader(Chunk|Lib)\b/.test(zeilen.join('\n').replace(/\/\/.*$/gm, ''))) bausteinModule.push(d);
}

// --- Bauen: was das Spiel an Materialien hat ---------------------------------------------------------------------------
// (die Module mit Eingriffen in die Bausteine zuerst, so laufen deren Ersetzungen beim Laden mit)
for (const d of bausteinModule) await import(SRC_URL + d);
const { makeWorld } = await import('./lib/xxlwelt.mjs');
const welt = makeWorld();
welt.start();
welt.step(200, 30);
welt.scenery.makeBaken(0); // Die Warnleuchte entsteht erst an der ersten Baustelle.
const { CurveSigns } = await import('../src/world/kit/curvesigns.js');
new CurveSigns(new THREE.Group());
const { buildTesla } = await import('../src/models/tesla.js');
buildTesla().setWindow(0.5); // das Material des offenen Fahrerfensters entsteht erst beim Öffnen
// Beim Einscheren übernimmt die durchscheinende Kopie die Fahrbahnkrümmung und die Palette.
const { fernMuster } = await import('../src/models/fernform.js');
const { hebeBlick, vorVerfolgerbild, nachVerfolgerbild, resetVerfolger } = await import('../src/camera/verfolger.js');
const hintermann = fernMuster();
hintermann.position.z = 12;
const lack = hintermann.material;
hebeBlick(1 / 60, true, new THREE.Vector3(0, 3.3, 9.2), new THREE.Vector3(0, 1, 2.4),
  [{ v: { group: hintermann, height: 4 }, len: 16.5, w: 2.55 }], 0.5, 16 / 9);
vorVerfolgerbild();
ok(hintermann.material !== lack && hintermann.material.transparent, 'Durchscheinender Lkw fehlt');
nachVerfolgerbild();
resetVerfolger();
ok(hintermann.material === lack, 'Lkw behält nach dem Hauptbild das durchscheinende Material');
const { Cockpit } = await import('../src/cockpit/cockpit.js');
new Cockpit();
const { Facecam } = await import('../src/cockpit/facecam.js');
const facecam = new Facecam();
const { RearCam } = await import('../src/cockpit/rearcam.js');
const rueck = new RearCam();
rueck.attach(new THREE.Group(), 0.2, 0.1, 0);
rueck.build(); // (Bild der Rückfahrkamera mit mitWeltTonwert, fx/tonwerte.js)

// --- Jeden Eingriff laufen lassen wie der Renderer -------------------------------------------------------------------
// (three.js WebGLPrograms: shaderIDs je Typ, sonst die eigenen Shader eines ShaderMaterial)
const SHADER_ID = {
  MeshDepthMaterial: 'depth', MeshDistanceMaterial: 'distance', MeshNormalMaterial: 'normal', MeshBasicMaterial: 'basic',
  MeshLambertMaterial: 'lambert', MeshPhongMaterial: 'phong', MeshToonMaterial: 'toon', MeshStandardMaterial: 'physical',
  MeshPhysicalMaterial: 'physical', MeshMatcapMaterial: 'matcap', LineBasicMaterial: 'basic', LineDashedMaterial: 'dashed',
  PointsMaterial: 'points', ShadowMaterial: 'shadow', SpriteMaterial: 'sprite',
};
const gelaufen = new Map(); // Stelle → Anzahl Materialien
const fertig = new Map(); // Material → sein Shader nach dem Eingriff
const programme = new Map(); // Typ, Schlüssel und Defines → [{ text, stelle }] je verschiedenem Shader
const gleich = (texte) => new Set(texte.map((t) => t.text)).size <= 1;
for (const [m, stelle] of materialien) {
  const id = SHADER_ID[m.type];
  ok(id || m.isShaderMaterial, `${stelle}: Material ${m.type} ohne Shader von three.js (Prüfstand kennt den Typ nicht)`);
  const lib = id ? THREE.ShaderLib[id] : m;
  const shader = { shaderID: id, shaderName: m.type, uniforms: id ? THREE.UniformsUtils.clone(lib.uniforms) : m.uniforms, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, defines: m.defines };
  const vorher = shader.vertexShader + shader.fragmentShader;
  imMaterial = { type: m.type, stelle };
  laeufe.clear();
  try {
    m.onBeforeCompile(shader, null);
  } catch (e) {
    ok(false, `${stelle}: onBeforeCompile wirft (${m.type}): ${e.message}`);
  } finally {
    imMaterial = null;
  }
  ok(shader.vertexShader + shader.fragmentShader !== vorher, `${stelle}: onBeforeCompile ändert den Shader von ${m.type} gar nicht`);
  for (const st of laeufe) gelaufen.set(st, (gelaufen.get(st) || 0) + 1);
  fertig.set(m, shader);
  const key = `${m.type} ${m.customProgramCacheKey()} ${JSON.stringify(m.defines || {})}`;
  if (!programme.has(key)) programme.set(key, []);
  const texte = programme.get(key);
  const text = shader.vertexShader + shader.fragmentShader;
  if (!texte.some((t) => t.text === text)) texte.push({ text, stelle });
}

// --- 1. Jede Ersetzung trifft ------------------------------------------------------------------------------------------
// Begründete Ausnahmen: dieselbe Ersetzung läuft über mehrere Shader, und in einem fehlt die Stelle mit Absicht. Jede
// muss anderswo treffen (sonst wäre sie ganz tot).
const AUSNAHMEN = [
  // curve.js patchVertex biegt auch die Tiefen-Shader der Schatten (ShaderLib.depth und .distance): depth rechnet
  // keine Weltlage, hat also kein worldpos_vertex und braucht dort keine gebogene
  { datei: 'src/curve.js', muster: '#include <worldpos_vertex>' },
];
let ersetzungen = 0;
for (const a of [...aufrufe.values()].sort((x, y) => x.key.localeCompare(y.key, 'en', { numeric: true }))) {
  ersetzungen += a.treffer + a.fehl.length;
  const offen = a.fehl.filter((f) => !AUSNAHMEN.some((x) => x.datei === a.datei && x.muster === f.muster));
  const muster = [...new Set(offen.map((f) => JSON.stringify(f.muster.slice(0, 90))))];
  const wo = [...new Set(offen.map((f) => f.wo))].slice(0, 3);
  ok(!offen.length, `${a.key}: replace trifft nicht – ${offen.length} von ${a.treffer + a.fehl.length} Aufrufen ändern den Shader nicht (Muster ${muster.join(', ')}; ${wo.join('; ')})`);
}
for (const x of AUSNAHMEN) {
  const hier = [...aufrufe.values()].filter((a) => a.datei === x.datei && a.fehl.some((f) => f.muster === x.muster));
  ok(hier.length && hier.every((a) => a.treffer > 0), `Ausnahme ${x.datei} ${JSON.stringify(x.muster)}: kommt nicht mehr vor oder trifft nirgends (dann AUSNAHMEN anpassen)`);
}

// --- 2. Alles in src/ ist hier gelaufen --------------------------------------------------------------------------------
for (const s of setzer) ok(gelaufen.has(s), `${s} setzt onBeforeCompile, aber der Prüfstand baut kein Material davon (in tools/shadermuster-test.mjs bauen)`);
for (const s of gelaufen.keys()) ok(setzer.includes(s), `${s}: Material mit onBeforeCompile von einer Stelle, die die Suche im Quelltext nicht findet`);
for (const d of bausteinModule) ok([...aufrufe.values()].some((a) => a.datei === 'src/' + d), `src/${d} fasst ShaderChunk/ShaderLib an, aber keine Ersetzung von dort lief`);

// --- 3. Der Prüfstand prüft etwas -----------------------------------------------------------------------------------
// (Zahlen beim Bau am 16.12.2026: 239 Materialien von 18 Stellen, 58 Stellen mit Ersetzungen, 873 Aufrufe)
ok(materialien.size >= 200 && setzer.length >= 18, `nur ${materialien.size} Materialien von ${setzer.length} Stellen`);
ok(aufrufe.size >= 50 && ersetzungen >= 700, `nur ${aufrufe.size} Stellen mit ${ersetzungen} Ersetzungen mitgeschnitten`);
// die bekannte Ausnahme ist als Fehlgriff erkannt worden: der Mitschnitt sieht Ersetzungen, die nichts ändern
ok([...aufrufe.values()].some((a) => a.fehl.length), 'kein einziger Fehlgriff mitgeschnitten – erkennt der Prüfstand sie überhaupt?');

// --- 4. Gleicher Schlüssel, gleicher Shader -------------------------------------------------------------------------
for (const [key, texte] of programme) {
  ok(gleich(texte), `${texte.length} verschiedene Shader unter einem Schlüssel „${key.slice(0, 120)}“ (${texte.map((t) => t.stelle).join(', ')}): eigenen customProgramCacheKey geben`);
}
ok(programme.size >= 20 && !gleich([{ text: 'a' }, { text: 'b' }]), `nur ${programme.size} Schlüssel gefunden, oder der Vergleich schlägt nie an`);

// --- 5. Nichts, was die Norm offen lässt ----------------------------------------------------------------------------
// (Code-Audit 11 R75-A1, 24.12.2026: Neunmal stand smoothstep( 1.0, 0.9, x ) statt 1.0 - smoothstep( 0.9, 1.0, x ), und der
// Saum der Wolken rechnete pow( 1.0 - dot, 3.0 ) aus zwei Einheitsvektoren: Gerundet ist ihr Produkt manchmal ein Haar
// größer als 1, die Basis dann unter 0, und das Ergebnis darf jede Grafikkarte wählen, auch „keine Zahl“.)
// GLSL steht in src/ in Template-Strings. Eine Lücke ${…} zählt als Name, gleicher Ausdruck gleicher Name.
/** Die Texte einer Datei, in denen GLSL stehen kann: [{ text, zeile }]. */
function texte(code) {
  const out = [];
  const namen = new Map(); // Ausdruck einer Lücke → ihr Name
  const luecke = (e) => {
    if (!e) return '';
    const s = code.slice(e.start, e.end);
    if (!namen.has(s)) namen.set(s, `L${namen.size}_${s.replace(/\W+/g, '_')}`);
    return namen.get(s);
  };
  (function geh(k) {
    if (!k || typeof k !== 'object') return;
    if (Array.isArray(k)) return void k.forEach(geh);
    if (k.type === 'TemplateLiteral') {
      out.push({ text: k.quasis.map((q, i) => q.value.raw + luecke(k.expressions[i])).join(''), zeile: k.loc.start.line });
    } else if (k.type === 'Literal' && typeof k.value === 'string') out.push({ text: k.value, zeile: k.loc.start.line });
    for (const w in k) if (w !== 'loc') geh(k[w]);
  })(espree.parse(code, { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: false }).body);
  return out;
}
/** Die Argumente des Aufrufs, dessen Klammer vor i aufgeht. */
function argumente(text, i) {
  const args = [''];
  for (let tiefe = 0; i < text.length; i++) {
    const c = text[i];
    if (c === ',' && !tiefe) {
      args.push('');
      continue;
    }
    if (c === '(' || c === '[') tiefe++;
    else if ((c === ')' || c === ']') && --tiefe < 0) break;
    args[args.length - 1] += c;
  }
  return args.map((a) => a.trim());
}
// Ein Ausdruck mit Namen, die zwischen 0 und 1 liegen: gleicher Name, gleicher Wert; k würfelt sie neu
const namenswert = (name, k) => {
  let h = k * 7919;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return (h % 997) / 997 + 0.001;
};
const RECHNET = { mix: (a, b, t) => a + (b - a) * t, max: Math.max, min: Math.min, abs: Math.abs, sqrt: Math.sqrt, float: (a) => a };
function wert(ausdruck, k) {
  const js = ausdruck.replace(/\b[A-Za-z_]\w*(?:\.\w+|\[[^\]]*\])*(\s*\()?/g, (n, klammer) => (klammer ? `f(${JSON.stringify(n.slice(0, -klammer.length).trim())})(` : String(namenswert(n, k))));
  return new Function('f', `return ${js};`)((name) => RECHNET[name] || ((...a) => namenswert(name + a.join(), k)));
}
/** Was an einem Aufruf offen bleibt (null: nichts). */
function offen(name, args) {
  if (name === 'pow') return /-|\bdot\s*\(/.test(args[0]) && !/^(max|clamp|saturate|abs)\s*\(/.test(args[0]) ? 'die Basis kann unter 0 rutschen' : null;
  // (vec2( a, b ) gegen vec2( c, d ): jede Stelle für sich)
  const teile = args.slice(0, 2).map((a) => (/^vec[234]\s*\(/.test(a) ? argumente(a, a.indexOf('(') + 1) : [a]));
  const verkehrt = teile[0].some((a, i) => [1, 2, 3, 4, 5, 6, 7, 8].every((k) => wert(a, k) >= wert(teile[1][i] ?? teile[1][0], k)));
  return verkehrt ? 'Kante 0 liegt nicht unter Kante 1' : null;
}
const suche = (text) => [...text.matchAll(/(?<![\w.])(smoothstep|pow)\s*\(/g)].map((m) => {
  const args = argumente(text, m.index + m[0].length);
  return { name: m[1], args, vor: text.slice(0, m.index), was: offen(m[1], args) };
});
const gefunden = { smoothstep: 0, pow: 0 };
for (const d of dateien) {
  const code = readFileSync(SRC_DIR + d, 'utf8');
  if (!/\b(smoothstep|pow)\s*\(/.test(code)) continue;
  for (const { text, zeile } of texte(code)) {
    for (const { name, args, vor, was } of suche(text)) {
      gefunden[name]++;
      ok(!was, `src/${d}:${zeile + vor.split('\n').length - 1}: ${name}( ${args.join(', ')} ) – ${was}`);
    }
  }
}
ok(gefunden.smoothstep >= 200 && gefunden.pow >= 15, `nur ${gefunden.smoothstep} smoothstep und ${gefunden.pow} pow im GLSL-Text gefunden`);
// (Gegenproben: so stand es da, und so ist es richtig)
for (const [text, soll] of [
  ['smoothstep( 1.0, 0.9, rr )', 1], ['smoothstep(aa, -aa, d)', 1], ['smoothstep(r, r * 0.55, length(dv))', 1], ['smoothstep( L_f + 0.5 * weich, L_f - 0.5 * weich, t )', 1],
  ['smoothstep( vec2( 0.8, 0.2 ), vec2( 0.9, 0.0 ), p )', 1], ['pow(1.0 - max(0.0, -dot(nn, v)), 3.0)', 1], ['pow( dot( n, h ), 8.0 )', 1],
  ['1.0 - smoothstep( 0.9, 1.0, rr )', 0], ['smoothstep(-aa, aa, d)', 0], ['smoothstep( 0.0, mix( rand, fern, max( - blick, 0.0 ) ), uv.y )', 0], ['smoothstep(uRoofY[i] - 0.3, uRoofY[i], h)', 0],
  ['pow( max( dot( n, h ), 0.0 ), 8.0 )', 0], ['pow(c, 2.0 * p - 1.0)', 0],
]) ok(!!suche(text)[0].was === !!soll, `Gegenprobe „${text}“ ${soll ? 'fällt nicht auf' : 'gilt als offen'}`);

// --- 6. Steile Eckfarben nur aus dem Inneren der Form -----------------------------------------------------------------
// (Code-Audit 11, R84-A226, 02.01.2027: Ein Bildpunkt am Rand gehört dem Dreieck schon, wenn es nur einen seiner Teilpunkte
// trifft. Gelesen wird die Eckfarbe trotzdem in der Mitte des Bildpunkts, neben dem Dreieck: An Mini Adams Wimpernlinie lag
// sie dort bei −0,4, und am Augenwinkel blitzte ein schwarzer Punkt auf. Die Facecam hat nur zwei Teilpunkte je Bildpunkt,
// da fällt einer davon voll ins Gewicht. Steil heißt hier: Ein Dreieck weiter läge die Farbe unter null.)
const MITTIG = /^[ \t]*centroid varying vec4 vColor;/m;
/** Wie viele Dreiecke eines Netzes steil gefärbt sind. */
function steil({ attributes: { color, position }, index }) {
  let n = 0;
  for (let i = 0; i + 2 < (index ?? position).count; i += 3) {
    const e = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
    n += ['getX', 'getY', 'getZ'].some((g) => {
      const c = e.map((k) => color[g](k));
      return 2 * Math.min(...c) - Math.max(...c) < -0.05;
    });
  }
  return n;
}
const steile = new Map();
facecam.scene.traverse((o) => {
  if (!o.isMesh || !o.material.vertexColors || !o.geometry.attributes.color) return;
  const n = steil(o.geometry);
  if (!n) return;
  const name = o.name || o.parent.name || '?';
  steile.set(name, n);
  const s = fertig.get(o.material);
  ok(s && MITTIG.test(s.vertexShader) && MITTIG.test(s.fragmentShader), `Facecam, ${name}: Auf ${n} Dreiecken springt die Eckfarbe steil, aber der Shader liest sie ohne centroid (schwarze Punkte am Umriss)`);
});
ok(steile.get('lidUpper') > 20 && steile.get('headMesh') > 20, `Mini Adams Wimpernlinie und Gesicht sind nirgends steil gefärbt (${JSON.stringify([...steile])}): Prüft das hier noch etwas?`);

if (failed) {
  console.error(`shadermuster-test: ${failed} Fehler`);
  process.exit(1);
}
console.log(`shadermuster-test: ${materialien.size} Materialien von ${gelaufen.size} Stellen und die Bausteine von ${bausteinModule.length} Modulen, ${aufrufe.size} Stellen mit ${ersetzungen} Ersetzungen – jede trifft; ${gefunden.smoothstep} smoothstep und ${gefunden.pow} pow, keins offen`);
