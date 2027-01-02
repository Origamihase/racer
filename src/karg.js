// Karge Grafik: für Browser, die der Seite weniger erlauben als jedes echte Gerät.
//
// Firefox nennt mit „privacy.resistFingerprinting“ allen Seiten dieselben kleinen Grenzen, damit man den Rechner nicht
// wiedererkennt, und setzt sie auch durch. Der Mullvad-Browser und der Tor-Browser haben das immer an. WebGL 2 verspricht
// 15 Übergabewerte vom Vertex- zum Fragment-Shader und 16 Texturen je Programm, dort sind es acht und acht, und keine
// Textur darf breiter oder höher sein als 2048 Punkte. (Audit 11, A204, 1.1.2027, gemessen in Firefox 162: 13 von 84
// Programmen ließen sich nicht binden, es fehlten Wiese, Häuser und Bäume. In einem Fenster von 1920 Punkten war die Welt
// ganz schwarz, und die Karte im Navi blieb leer.)
//
// Nur in solchen Browsern läuft jeder Shader durch schlank: Was der Fragment-Shader aus anderen Werten selbst ausrechnen
// kann, wird ihm nicht mehr übergeben, und was über acht Texturen geht, entfällt nach WEG, das Unauffälligste zuerst. Das
// Bild bleibt dasselbe. Überall sonst kommt kein Shader hier vorbei.
// (tools/karg-test.mjs, tools/welt-probe.mjs, tools/firefox-probe.mjs)
import { HART } from './curve.js';
import { FERN, FERN_GLSL } from './world/sky.js';
import { PLUESCH } from './world/kit/pluesch.js';

/** Das verspricht WebGL 2 jeder Seite. Mehr braucht das Spiel nicht (Welt-Probe, GRENZEN.grafik), darunter wird es schlank. */
const VERSPROCHEN = { werte: 15, texturen: 16 };

// Ort des Bildpunkts in der gebogenen Welt: mvPosition = viewMatrix * Ort, vViewPosition = −mvPosition
const ORT = '( cameraPosition - vViewPosition * mat3( viewMatrix ) )';

// Diese Übergabewerte stecken schon in vViewPosition: zwei als Makro, die beiden des Nebels rechnet cwKarg aus
const WERTE = [
  ['varying vec3 vWorldPosition;', `#define vWorldPosition ${ORT}`],
  ['varying vec3 vCwFar;', `uniform mat4 uFarM;\n#define vCwFar ( uFarM * vec4( ${ORT}, 1.0 ) ).xyz`],
  ['varying float vFogDepth;', 'float vFogDepth;'],
  ['varying vec4 vFogBack;', `vec4 vFogBack;\n#define CW_KARG_DUNST\n${FERN_GLSL}`],
];
const SCHATTEN = /varying vec4 vDirectionalShadowCoord\[ (\d+) \];/;
const g1 = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

// Vor main und als Erstes darin: dieselbe Rechnung wie in world/sky.js, dort je Ecke (fog_vertex, shadowmap_vertex)
const kopf = (schatten, aussen) => /* glsl */ `
#if defined( CW_KARG_DUNST ) || defined( CW_KARG_SCHATTEN )
void cwKarg() {
	vec3 ort = ${ORT};
	#ifdef CW_KARG_DUNST
		vFogDepth = vViewPosition.z;
		vFogBack = vec4( ort.z, 1.0, 0.0, 0.0 );
		#ifdef CW_SUN
			if ( uCwBack.z > 0.0 ) vFogBack.x = max( ort.z, vCwGerade.z );
		#endif
		float weit = distance( ort.xz, cameraPosition.xz );
		float hinten = uCwBack.z * smoothstep( uCwBack.x, uCwBack.y + 1e-3, vFogBack.x );
		if ( uCwFern[ ${FERN.n / 2} ].x > 0.0 && ( weit > ${g1(FERN.ab)} || hinten > 0.0 ) ) vFogBack.yzw = cwFern( ort - cameraPosition, max( weit, 1.0 ), hinten );
	#endif
	#ifdef CW_KARG_SCHATTEN
		#ifdef FLAT_SHADED
			// (ein Netz ohne Normalen: Der Vertex-Shader versetzt seine Abfrage auch nicht)
			vec3 n = vec3( 0.0 );
		#else
			vec3 n = transformNormalByInverseViewMatrix( normalize( vNormal ), viewMatrix );
		#endif
${Array.from({ length: schatten }, (_, i) => `		{
			mat4 m = directionalShadowMatrix[ ${i} ];
			vec3 sonne = - normalize( vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z ) );
			float c = dot( n, sonne );
			float seite = sign( c );
			vec3 wo = ort;
			#ifdef CW_PLUESCH
				wo += ${g1(PLUESCH.frei)} * sonne;
				seite = 1.0;
			#elif defined( CW_WEICH )
				${aussen ? `seite = mix( seite, 1.0, vCw.x < ${g1(HART)} ? 0.0 : vCw.x );` : ''}
			#endif
			vDirectionalShadowCoord[ ${i} ] = m * vec4( wo + n * ( seite * ( 1.0 - abs( c ) ) * directionalLightShadows[ ${i} ].shadowNormalBias ), 1.0 );
		}`).join('\n')}
	#endif
}
#endif
`;

// Der Aufdruck des Plüschs (models/plushMaterial.js) als zwei einzelne Zahlen: Die passen neben einen vec3, ein vec2 nicht
const AUFDRUCK = [
  ['varying vec2 vPlushLogo;', 'varying float vPlushLogoU;\nvarying float vPlushLogoV;'],
  ['vPlushLogo = plushLogo;', 'vPlushLogoU = plushLogo.x;\nvPlushLogoV = plushLogo.y;'],
];

/**
 * Texturen, auf die ein Shader verzichtet, der zu viele liest, die unauffälligste zuerst, und was er stattdessen nimmt: das
 * Licht fremder Scheinwerfer auf der Straße, die Schatten der Ferne (dort endet die feine Karte), der Schein der Laternen.
 * Betroffen sind der Plüsch, der Bildschirm im Wagen und der Fangboden.
 */
const WEG = [['uVerkehrTex', 'vec4( 0.0 )'], ['uFarMap', '1.0'], ['uLichtTex', 'vec4( 0.0 )']];

// Je eine Textur der Bausteine von three.js
const KARTEN = ['STANDARD', 'USE_ENVMAP', 'USE_SHADOWMAP', 'USE_MAP', 'USE_ALPHAMAP', 'USE_LIGHTMAP', 'USE_AOMAP', 'USE_EMISSIVEMAP', 'USE_BUMPMAP', 'USE_NORMALMAP', 'USE_ROUGHNESSMAP', 'USE_METALNESSMAP', 'USE_SPECULARMAP'];

/** So viele Texturen liest der Fragment-Shader q (Text, wie ihn three.js übersetzen lässt). */
export function texturen(q) {
  const da = new Set(Array.from(q.matchAll(/^[ \t]*#define[ \t]+(\w+)/gm), (m) => m[1]));
  let n = KARTEN.filter((k) => da.has(k)).length;
  // die eigenen heißen uName oder tName
  for (const name of new Set(Array.from(q.matchAll(/\buniform\s+(?:\w+\s+)?sampler\w+\s+([ut][A-Z]\w*)/g), (m) => m[1]))) {
    if (name === 'uGlanzTex' && !(da.has('PHYSICAL') && !da.has('USE_SHEEN'))) continue;
    n++;
  }
  return n;
}

/** In q jeden Aufruf f( name, … ) durch wert ersetzen. */
function ohne(q, name, wert) {
  const ruf = new RegExp(`\\b\\w+\\(\\s*${name}\\b`);
  for (let m = ruf.exec(q); m; m = ruf.exec(q)) {
    let ende = q.indexOf('(', m.index) + 1;
    for (let tief = 1; tief; ende++) tief += q[ende] === '(' ? 1 : q[ende] === ')' ? -1 : 0;
    q = q.slice(0, m.index) + wert + q.slice(ende);
  }
  return q;
}

const ersetze = (q, paare) => paare.reduce((t, [von, zu]) => t.replaceAll(von, zu), q);

/**
 * Den Text q eines Shaders auf acht Übergabewerte und hoechstens so viele Texturen bringen. fragment: welcher der beiden
 * Shader. aussen: Der Vertex-Shader desselben Programms versetzt die Schattenabfrage weicher Formen nach außen
 * (CW_WEICH_AUSSEN, curve.js weich).
 */
export function schlank(q, { fragment, aussen = false, hoechstens = 8 }) {
  if (!fragment) return ersetze(q, AUFDRUCK);
  // Nur was die Sonne beleuchtet, kennt vViewPosition. Alles andere kommt mit weniger aus.
  if (!q.includes('varying vec3 vViewPosition;')) return q;
  q = ersetze(q, [...WERTE, [AUFDRUCK[0][0], `${AUFDRUCK[0][1]}\n#define vPlushLogo vec2( vPlushLogoU, vPlushLogoV )`]]);
  const schatten = Number(SCHATTEN.exec(q)?.[1] ?? 0);
  q = q.replace(SCHATTEN, 'vec4 vDirectionalShadowCoord[ $1 ];\nuniform mat4 directionalShadowMatrix[ $1 ];\n#define CW_KARG_SCHATTEN');
  q = q.replace('void main() {', `${kopf(schatten, aussen)}void main() {\n#if defined( CW_KARG_DUNST ) || defined( CW_KARG_SCHATTEN )\n\tcwKarg();\n#endif`);
  let zuviel = texturen(q) - hoechstens;
  for (const [name, wert] of WEG) {
    if (zuviel <= 0) break;
    const weniger = ohne(q, name, wert);
    if (weniger !== q) zuviel--;
    q = weniger;
  }
  return q;
}

/**
 * Gleich nach dem Anlegen des Renderers, vor dem ersten Shader: Erlaubt der Browser weniger, als WebGL 2 verspricht, geht ab
 * jetzt jeder Shader durch schlank. Sagt, ob das so ist.
 */
export function kargeGrafik(renderer) {
  const { maxVaryings, maxTextures } = renderer.capabilities;
  if (!(maxVaryings < VERSPROCHEN.werte || maxTextures < VERSPROCHEN.texturen)) return false;
  const gl = renderer.getContext();
  // (three.js zählt die Texturen des Vertex-Shaders mit und warnte sonst bei jedem zweiten Netz in jedem Bild)
  renderer.capabilities.maxTextures = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  const laden = gl.shaderSource;
  let aussen = false;
  gl.shaderSource = (shader, text) => {
    const fragment = gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER;
    // (three.js übersetzt erst den Vertex-, dann den Fragment-Shader eines Programms)
    if (!fragment) aussen = text.includes('#define CW_WEICH_AUSSEN');
    laden.call(gl, shader, schlank(text, { fragment, aussen, hoechstens: maxTextures }));
  };
  return true;
}
