// Die echte Abfrage läuft in der Welt-Probe. Hier die Auswertung mit den Einträgen zweier
// Programme, einschließlich eines Feldes von Samplern und eines Feldes von Matrizen.
import assert from 'node:assert/strict';
import { vorab } from './lib/glsl.mjs';
import { bedarf, grafikGrenzen } from './lib/grafikgrenzen.mjs';

const grenzen = { sampler: 12, uniforms: 7, varyings: 2, kante: 2048, feld: 2352, karte: 2560, programme: 2 };
const werte = [
  { name: 'bild[0]', size: 12, spalten: 1, sampler: true },
  { name: 'm[0]', size: 2, spalten: 3, sampler: false },
  { name: 'zeit', size: 1, spalten: 1, sampler: false },
];
const neu = [{ name: 'uv', size: 2, spalten: 1, sampler: false }];
const liste = ['Straße', 'Wolke'].map((name) => structuredClone({ name, werte, neu }));
const daten = { liste, kante: 2048, feld: 2352, karte: 2560 };
const ok = grafikGrenzen(daten, grenzen);
assert.deepEqual(ok.fehler, []);
assert.deepEqual(ok.hoch, { sampler: 12, uniforms: 7, varyings: 2 });

function rot(aendere, erwartet) {
  const fall = structuredClone(daten);
  aendere(fall.liste[1], fall);
  const { fehler } = grafikGrenzen(fall, grenzen);
  assert.equal(fehler.length, 1);
  assert.match(fehler[0], erwartet);
}

rot((p) => p.werte[0].size++, /Wolke .*sampler 13 .*bild\[0\]/);
rot((p) => p.werte.push({ name: 'licht', size: 1, spalten: 1, sampler: true }), /Wolke .*sampler 13 .*licht/);
rot((p) => p.werte[1].size++, /Wolke .*uniforms 10/);
rot((p) => p.neu[0].size++, /Wolke .*varyings 3/);
rot((p, d) => d.kante++, /Texturkante 2049/);
rot((p, d) => d.feld++, /Texturfeld 2353/);
rot((p, d) => d.karte++, /Kartenausschnitt 2561/);
rot((p, d) => d.liste.push(p), /3 Programme/);
assert.ok(grafikGrenzen({ liste: [], kante: 0 }, grenzen).fehler.length);

// Was ein Fragment-Shader braucht (bedarf), gezählt wie in Firefox: Zeilen zu vier Zahlen, und nur was wirklich gelesen wird
const KOPF = '#version 300 es\n#define varying in\n';
const lies = (werte, rest = '') => bedarf(`${KOPF}${werte}\nvoid main() {\n${[...werte.matchAll(/(\w+)(?:\s*\[\s*\d+\s*\])?\s*;/g)].map((m) => `  f( ${m[1]} );`).join('\n')}\n}\n${rest}`);
for (const [werte, zeilen] of [
  ['varying vec3 a;\nvarying float b;', 1], ['varying vec2 a;\nvarying vec2 b;', 1], ['varying vec3 a;\nvarying vec2 b;', 2], ['varying vec3 a;\nvarying vec2 b;\nvarying float c;\nvarying float d;\nvarying float e;', 2],
  ['varying vec4 a[ 2 ];', 2], ['varying mat3 a;\nvarying float b;', 3], ['varying vec2 a;\nvarying float b;\nvarying float c;\nvarying float d;', 2], ['flat in int a;\nin highp vec3 b;', 1],
]) assert.equal(lies(werte).zeilen, zeilen, werte);
const leser = bedarf(`${KOPF}#define KARTE
#define hell( a ) ( a * texture( licht, ort ).r )
uniform sampler2D licht; // uniform sampler2D nie;
uniform sampler2DShadow schatten[ 2 ];
uniform sampler2D ungelesen;
varying vec2 ort;
varying vec4 ungenutzt;
#if defined( KARTE ) && ! defined( NACHT )
varying vec3 tag;
#else
varying vec4 nacht;
#endif
void main() { aus = hell( tag.x ) + f( schatten[ 0 ] ); }`);
assert.deepEqual([leser.zeilen, leser.texturen, leser.werte, leser.namen], [2, 3, ['ort', 'tag'], ['licht', 'schatten']]);

// … nach dem, was die Zeilen mit # sagen (vorab): Makros mit und ohne Werte, verschachtelt, auch eins, das sich selbst nennt
const vor = vorab(`#define N 2
#define quadrat( x ) ( x * x )
#define dunst ( dunst * 2.0 )
/* #define weg
*/
#if N > 2
  falsch
#elif N == 2
  #ifndef M
    float a = quadrat( f( b, c ) ) + dunst; // N
  #endif
#else
  falsch
#endif
#undef dunst
float d = dunst + float( N );`);
assert.deepEqual(vor.split('\n').map((z) => z.trim()).filter(Boolean), ['float a = ( f( b, c ) * f( b, c ) ) + ( dunst * 2.0 );', 'float d = dunst + float( 2 );']);
assert.throws(() => vorab('#ifdef X\nfloat a;'), /#endif/);
console.log('Grafikgrenzen: zwei volle Programme und neun Gegenproben geprüft, dazu der Bedarf von neun Shadern');
