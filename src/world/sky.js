// Himmel der Miniaturwelt: klarer Nachmittagshimmel mit warmem Horizont und sanftem Sonnenschein, Wattewolken
// in mehreren Schichten, drei gestaffelte Hügelketten im Dunst mit Dorf, Kirchturm, Wald und Windrädern, dazu
// Licht, Nebel und die Umgebungsreflexion. Bei Regen zieht es zu (overcast 0 → 1): weiches Graublau, die Wolken
// behalten ihre Form.
import * as THREE from 'three';
import { lerp, clamp, mulberry32, ohneWurf, smoothstep } from '../util.js';
import { ball, box, rod, cone, prism, fuse, move } from './kit/shapes.js';
import { PAL } from './kit/palette.js';
import { VIEW_BEHIND } from './road.js';
import { XXL_BEHIND } from './xxl/plan.js';
import { ringAt } from '../map/skyline.js';
import { HANG_GLSL, WEINBAU, HANG_KETTE, HANG_R, UMFANG, hangKarte } from './hang.js';
import { MOND_RICHTUNG, NACHT_FRAG, NACHT_VERT, sternKarte } from './nachthimmel.js';
import { worldLight } from './light.js';
import { CLOUD, SHADOW_FADE, setCloudShadows, sunUniforms } from '../curve.js';
import { setWind } from './wind.js';
import { FarShadow, FAR_LAYER } from './farshadow.js';
import { FARBPUFFER } from '../farbpuffer.js';
import { SPIEGELUNG_NACHT } from '../game/tageszeit.js';
import { GEGENDEN, breite } from './xxl/gegend.js';
import { luft } from './jahreszeit.js';

// Schattenkasten der Sonne (Licht-Einheiten bei 2048er Schattenkarte, „mittel“ mit 1024 nimmt 0,7 davon): u quer
// zur Straße (±63 m), v längs (rund 220 m, davon 40 m hinter der Kamera, der Rest in Blickrichtung). Am Boden
// sind die Texel etwa so groß wie vorher (rund 6 × 10 cm); der alte Kasten lag aber schräg, reichte gut 50 m nach
// hinten und endete 50–130 m voraus mit einer harten Kante. Am Rand laufen die Schatten jetzt aus: kurz an den
// Seiten und hinten, lang an der fernen Kante (bei „hoch“ von knapp 120 bis 180 m).
const SHADOW = { u: 96, v: 176, back: 40, side: 30, edge: 0.04, far: 0.29 };
// so weit (Bogenmaß, 6°) darf der Kurs von der Ausrichtung des Schattenkastens abweichen, bevor er sich neu ausrichtet
// (placeShadow): Bis dahin liegt sein Raster fest auf der Welt. Am fernen Ende (gut 130 m voraus) liegt er dann
// höchstens 14 m quer daneben, bei einer halben Breite von 48 m („mittel“ 34 m). Beim Neuausrichten eilt er dem Kurs um
// SH_VOR · SH_DREH in die Richtung voraus, in die die Kurve dreht: Bis zum nächsten Mal dreht sich die Straße dann
// (1 + SH_VOR) · SH_DREH weit. Mit 4° und ohne Vorlauf fielen die Treppchen aller Schattenkanten in einer engen
// Landstraßenkurve (R 110 m, 100 km/h) 3,6-mal je Sekunde neu (Testfahrt 16.12.2026: „Die flimmernden Schatten waren
// an einer Landstraße besonders stark“), jetzt 1,4-mal.
export const SH_DREH = (6 * Math.PI) / 180;
export const SH_VOR = 0.75;
// ebenso für die weite Karte (farshadow.js, 520 m breit, bis gut 700 m voraus): Bis zur Testfahrt vom 16.12.2026
// drehte sie sich in jeder Kurve Bild für Bild mit dem Kurs und rastete nur auf das Rücken mit s ein, an Steigungen
// und in Kurven krochen die Schatten der Bäume und Häuser neben der Straße darum ständig
export const FAR_DREH = (8 * Math.PI) / 180;
// three.js füllt Schatten bis genau an den Kastenrand und schaltet dahinter hart auf „kein Schatten“. Hier laufen
// sie stattdessen weich aus (shadowCoord 0…1 über den Kasten; v wächst in Fahrtrichtung). Die Blickrichtung längs
// der Straße (+1 voraus … −1 zurück) steht in uFar.z (curve.js, placeShadow setzt sie), damit gerade die ferne
// Kante lang ausläuft und die nahe hinter der Kamera kurz. Was die Sonne nicht über curve() kennt, blickt voraus.
// (als Text in curve.js, weil die weite Schattenkarte dort mit dem Gegenstück dieses Gewichts rechnet)
const EDGE = SHADOW_FADE.edge;
const FAR = SHADOW_FADE.far;
if (Number(EDGE) !== SHADOW.edge || Number(FAR) !== SHADOW.far) throw new Error('sky.js: SHADOW und SHADOW_FADE (curve.js) laufen auseinander');
const FADE = /* glsl */ `
		#ifdef CW_SUN
		float shFar = uFar.z;
		#else
		float shFar = 1.0;
		#endif
		float shFade = cwRand( shadowCoord.xy, ${EDGE}, ${FAR}, shFar );
		#ifdef CW_SUN
		// wo die feine Karte ausläuft, übernimmt die weite (cwFarLit, curve.js): ein Schatten, nicht zwei übereinander
		return mix( cwFarLit, mix( 1.0, shadow, shadowIntensity ), shFade );
		#else
		return mix( 1.0, shadow, shadowIntensity * shFade );
		#endif`;
{
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  const end = 'return mix( 1.0, shadow, shadowIntensity );';
  // nur das erste Vorkommen: getShadow mit PCF (main.js nimmt PCFShadowMap); die anderen gehören zu VSM, BASIC und
  // getPointShadow
  const pcf = chunk.indexOf('#if defined( SHADOWMAP_TYPE_PCF )\n\t\tfloat getShadow(');
  if (pcf < 0 || chunk.indexOf(end, pcf) < 0) throw new Error('sky.js: getShadow in shadowmap_pars_fragment hat sich geändert');
  // Gleicher Filter wie auf der weiten Karte (curve.js). Ersetzt nur den Abfrageblock.
  // Three berechnet weiterhin die Projektion, den Tiefenversatz und die Kartengrenzen.
  const start = chunk.indexOf('if ( frustumTest ) {', pcf);
  const ende = chunk.indexOf(end, pcf);
  if (start < pcf || start > ende || !chunk.slice(start, ende).includes('vogelDiskSample( 4, 5, phi )')) {
    throw new Error('sky.js: PCF-Block in getShadow hat sich geändert');
  }
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, start)
    + 'vec3 shX = dFdx( shadowCoord.xyz );\nvec3 shY = dFdy( shadowCoord.xyz );\n'
    + 'if ( frustumTest ) shadow = cwShadow( shadowMap, shadowCoord.xyz, shadowMapSize, shX, shY );\n'
    + FADE + chunk.slice(ende + end.length);
}
// Versatz der Schattenabfrage längs der Normalen mal (1 − |cos|) des Lichteinfalls: Flächen, die die Sonne
// streift, brauchen viel davon (dort ändert sich die Tiefe über ein Texel um Meter), der Boden und alles, was zur
// Sonne schaut, kaum, sonst lösen sich die Schatten vom Fuß. Die Sonnenrichtung steckt in der Tiefen-Zeile der
// Schattenmatrix. Zur beschienenen Seite hin (sign): auch die Rückseite doppelseitiger Flächen bleibt hell.
// Ausnahme (CW_WEICH_AUSSEN, curve.js weich): organische Formen eines Materials, das mit der Vorderseite Schatten wirft
// (Stadtbaukasten). Ihre Rückseite läge zur Sonne hin versetzt schon hinter der eigenen Vorderseite, der Eigenschatten
// begänne genau beim Lichteinfall 0 und schnitte den weichen Übergang (bis −WEICH.wrap) hart ab. Nach außen versetzt
// liegt die Abfrage neben dem eigenen Umriss: Eine Krone bis gut 2 m Radius wird erst hinter dem Übergang dunkel.
{
  const C = THREE.ShaderChunk;
  const nb = 'shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );';
  if (!C.shadowmap_vertex.includes(nb)) throw new Error('sky.js: shadowmap_vertex hat sich geändert');
  C.shadowmap_vertex = C.shadowmap_vertex.replace(nb, `{
				vec3 shSun = - normalize( vec3( directionalShadowMatrix[ i ][ 0 ].z, directionalShadowMatrix[ i ][ 1 ].z, directionalShadowMatrix[ i ][ 2 ].z ) );
				float shCos = dot( shadowWorldNormal, shSun );
				float shSide = sign( shCos );
				#ifdef CW_WEICH_AUSSEN
				shSide = mix( shSide, 1.0, cwWeich );
				#endif
				shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * ( shSide * ( 1.0 - abs( shCos ) ) * directionalLightShadows[ i ].shadowNormalBias ), 0 );
			}`);
}
// Hinter dem Wagen hört die Welt nach VIEW_BEHIND (140 m) auf: Fahrbahn, Planken und Wiese brachen dort im
// Vorspann-Schwenk und im Innenspiegel mit harter Kante vor dem hellen Dunst ab (der Nebel beginnt erst bei 450 m).
// Rückwärts wird der Nebel darum schon vorher dicht: zur Sichtweite kommt die Lage hinter dem Spieler (Welt-z, der
// Wagen fährt nach −z; aus mvPosition zurückgerechnet, so zählt auch die Biegung der Welt mit). Das gilt für alle
// Kameras nahe am Wagen (Cockpit, Drohne, Spiegel, Vorspann, Titel – auch eine Kamera weit vorn, die zurückschaut).
// Steht eine freie Kamera selbst weit hinter dem Spieler (Prüfstand: Hof aus 300 m), blendet der Rückwärts-Nebel aus,
// sonst hinge ihr ein Dunstvorhang vor der Nase. Nach vorn und zur Seite ändert sich nichts.
// Der Rückwärts-Nebel setzt bei 40 m sacht ein und ist bei 135 m dicht (Quadrat des Übergangs, backFog): bei 80 m
// ein Siebtel, bei 100 m knapp die Hälfte, bei 120 m sieben Achtel. Bäume und Häuser dahinter verblassen so nach und
// nach wie in der Ferne (Stylized 3D, Paket P6). Bis 09.12.2026 lief er einfach von 60 bis 135 m und stand im
// Innenspiegel und im Blick zurück als helle Wand mit blassen Schemen darin.
// Beim Blick vom Platz zurück sind Straße und Wiese bis XXL_BEHIND gebaut. Bei Regen
// gilt wieder die bisherige Sicht. Ein geteilter Wert für die Welt, die Kuppel und die Hügel.
// UniformsUtils.clone teilt ein Float32Array, kopiert dagegen Vector3 und normale Arrays.
const FAHRT = [VIEW_BEHIND - 100, VIEW_BEHIND - 5];
const PLATZ = [XXL_BEHIND - 100, XXL_BEHIND - 10];
const rueck = { value: new Float32Array([...FAHRT, 0, FAHRT[0] + 20]) };
export function platzDunst(platz, regen = 0) {
  const k = platz ? clamp(1 - regen, 0, 1) : 0;
  rueck.value[0] = lerp(FAHRT[0], PLATZ[0], k);
  rueck.value[1] = lerp(FAHRT[1], PLATZ[1], k);
  rueck.value[2] = k;
  rueck.value[3] = rueck.value[0] + 20; // Beginn des Übergangs für die Kamera
}
/** Anteil des Rückwärts-Nebels z Meter hinter dem Spieler (wie im Shader, für tools/dunst-test.mjs). */
export function backFog(z, platz = false) {
  const [von, bis] = platz ? PLATZ : FAHRT;
  const t = clamp((z - von) / (bis - von), 0, 1);
  const s = t * t * (3 - 2 * t);
  return s * s;
}
// Fernes vor den Hügelketten: Der Nebel endet bei 1550 m im hellen Dunst des Horizonts, die Ketten dahinter sind über dem
// Bodendunst aber klar (HILL_FRAG). Was dort hoch aufragt, stand darum als weißer Kegel vor grünen Hängen: der Gipfel und
// die Burg des nächsten Orts (Durchsicht vom 30.12.2026, Bad Hindelang und Bacharach). Hohes bekommt jetzt höchstens so
// viel Dunst wie die Kette in derselben Höhe dahinter. Und es kommt nicht weiß ins Bild: Auf den letzten FERN.ein Metern
// der Sicht löst es sich aus dem, was hinter ihm liegt, vor der Kette aus ihrem Grün, darüber aus dem Dunst.
// Alles gilt nach der Höhe hoch auf der nahen Kette (m), die im Bild dahinter liegt: unter FERN.von (Boden, Straße,
// Häuserzeilen) bleibt der Nebel, wie er war, ab FERN.bis gilt es ganz. Gerechnet je Ecke und erst ab FERN.ab Metern.
// uCwFern: FERN.n Richtungen der Karte zu je zwei Zahlen (Höhe des Kamms; bis 1 Anteil Wald, darüber Fels), dann
// (klar, Ende der Sicht, Höhe des Fußes, ±1 im Linksverkehr) und (cos, sin des Kurses). Füllt Sky.stelleFern.
export const FERN = { n: 60, ab: 400, von: 6, bis: 34, ein: 300 };
const fern = { value: new Float32Array(2 * FERN.n + 8) };
/** Farben der Ketten im Bild: Wiesen und Felder, Wald, Fels (je vec4). */
const kette = { value: new Float32Array(12) };
/** Dunst der nahen Kette in der Höhe hoch (wie HILL_FRAG): 0,07 in der Luft, dazu der Bodendunst. */
const KETTE_DUNST = { luft: 0.07, boden: 0.45, hoehe: 32 };
const g1 = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
export const FERN_GLSL = /* glsl */ `
	uniform vec4 uCwFern[ ${FERN.n / 2 + 2} ];
	// d: von der Kamera zum Punkt, weit: waagerecht, hinten: so weit deckt der Rückwärts-Nebel am Platz
	vec3 cwFern( vec3 d, float weit, float hinten ) {
		vec4 lage = uCwFern[ ${FERN.n / 2} ];
		vec4 kurs = uCwFern[ ${FERN.n / 2 + 1} ];
		float hoch = cameraPosition.y - lage.z + ${g1(HANG_R)} * d.y / weit;
		float ragt = lage.x * smoothstep( ${g1(FERN.von)}, ${g1(FERN.bis)}, hoch );
		if ( ragt <= 0.0 ) return vec3( 1.0, 0.0, 0.0 );
		vec2 k = vec2( lage.w * ( d.x * kurs.x + d.z * kurs.y ), d.x * kurs.y - d.z * kurs.x );
		float a = fract( atan( k.x, k.y ) * ${(0.5 / Math.PI).toFixed(7)} + 1.0 ) * ${g1(FERN.n)};
		float i = mod( floor( a ), ${g1(FERN.n)} );
		float j = mod( i + 1.0, ${g1(FERN.n)} );
		vec4 p = uCwFern[ int( i * 0.5 ) ];
		vec4 q = uCwFern[ int( j * 0.5 ) ];
		vec2 kamm = mix( mod( i, 2.0 ) < 0.5 ? p.xy : p.zw, mod( j, 2.0 ) < 0.5 ? q.xy : q.zw, fract( a ) );
		float dunst = max( ${g1(KETTE_DUNST.luft)} + ${g1(KETTE_DUNST.boden)} * exp( - hoch / ${g1(KETTE_DUNST.hoehe)} ), 1.0 - smoothstep( 0.0, 16.0, hoch ) );
		float ein = smoothstep( lage.y - ${g1(FERN.ein)}, lage.y, weit );
		float deckt = 1.0 - ragt * ( 1.0 - dunst ) * ( 1.0 - ein );
		float davor = ragt * ( 1.0 - dunst ) * ( 1.0 - smoothstep( kamm.x - 8.0, kamm.x + 8.0, hoch ) );
		float art = kamm.y <= 1.0 ? kamm.y : mix( 0.6, 2.0, ( kamm.y - 1.0 ) * smoothstep( 0.35, 0.6, hoch / max( kamm.x, 1.0 ) ) );
		return vec3( deckt, davor * max( ein / deckt, hinten ), art );
	}`;
// anteil: die Farbe der Kette im Dunst und ihre Art. Die Kantenglättung rechnet an einer Kante auch neben der Fläche: Ohne die
// Grenzen kam am 30.12.2026 am Rand eines großen Dreiecks der Wiese Licht unter null heraus, ein schwarzer Punkt für ein Bild
const KETTE_GLSL = /* glsl */ `
	uniform vec4 uCwKette[ 3 ];
	vec3 cwDunst( vec3 dunst, vec2 anteil ) {
		vec2 a = clamp( anteil, vec2( 0.0 ), vec2( 1.0, 2.0 ) );
		vec3 land = mix( uCwKette[ 0 ].rgb, uCwKette[ 1 ].rgb, min( a.y, 1.0 ) );
		return mix( dunst, mix( land, uCwKette[ 2 ].rgb, max( a.y - 1.0, 0.0 ) ), a.x );
	}`;
{
  for (const { uniforms } of Object.values(THREE.ShaderLib)) if (uniforms.fogColor) Object.assign(uniforms, { uCwBack: rueck, uCwFern: fern, uCwKette: kette });
  const C = THREE.ShaderChunk;
  const v = 'varying float vFogDepth;';
  // vFogBack: x = Lage hinter dem Spieler, höchster Nebel, Anteil der Farbe der Kette darin und ihre Art (Wiese, Wald, Fels)
  const pars = v + '\n\tvarying vec4 vFogBack;\n\tuniform vec4 uCwBack;';
  C.fog_pars_vertex = C.fog_pars_vertex.replace(v, pars + FERN_GLSL);
  C.fog_pars_fragment = C.fog_pars_fragment.replace(v, pars + KETTE_GLSL);
  // Bei einer Kurve kann das hintere Ende des gebauten Stücks räumlich näher liegen als
  // die Strecke auf der Straße. Im Platzbild zusätzlich die Lage vor der Biegung nehmen.
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', `vFogDepth = - mvPosition.z;
    vec3 cwOrt = ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix );
    vFogBack = vec4( cwOrt.z, 1.0, 0.0, 0.0 );
    if (uCwBack.z > 0.0) {
      vec4 ort = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        ort = instanceMatrix * ort;
      #endif
      vFogBack.x = max(vFogBack.x, (modelMatrix * ort).z);
    }
    float cwWeit = distance( cwOrt.xz, cameraPosition.xz );
    float cwHinten = uCwBack.z * smoothstep( uCwBack.x, uCwBack.y + 1e-3, vFogBack.x );
    if ( uCwFern[ ${FERN.n / 2} ].x > 0.0 && ( cwWeit > ${g1(FERN.ab)} || cwHinten > 0.0 ) ) vFogBack.yzw = cwFern( cwOrt - cameraPosition, max( cwWeit, 1.0 ), cwHinten );`);
  C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix(', `float cwBackFog = smoothstep( uCwBack.x, uCwBack.y, vFogBack.x );
    fogFactor = max( min( fogFactor, vFogBack.y ), cwBackFog * cwBackFog * ( 1.0 - smoothstep( uCwBack.w, uCwBack.y, cameraPosition.z ) ) );
    gl_FragColor.rgb = mix(`).replace('fogColor, fogFactor )', 'cwDunst( fogColor, vFogBack.zw ), fogFactor )');
}
// Der Himmel dahinter (Hügel, Dörfer, Windräder, Kuppel) hat keinen Nebel: Ohne Gegenstück stünden hinter den
// verblassten Bäumen und Häusern wieder klare Hügel, darüber blauer Himmel (wie ein Dunstvorhang mit harter Oberkante).
// Darum verschwinden nach hinten auch die Ketten im Dunst, und der Dunst über dem Horizont reicht dort höher hinauf.
// Gewicht nach der Peilung (d in Weltlage): 0 quer zur Straße, 1 ab gut 25° nach hinten; wie oben nicht für eine
// Kamera weit hinter dem Spieler.
const SKY_BACK = /* glsl */ `
uniform vec4 uCwBack;
float skyBack(vec3 d) {
  float z = d.z / max(length(d.xz), 1e-4);
  return (1.0 - uCwBack.z) * smoothstep(0.0, 0.45, z) * (1.0 - smoothstep(uCwBack.w, uCwBack.y, cameraPosition.z));
}`;
const _dir = new THREE.Vector3();
// Rahmen der Sonne für das Einrasten des Schattenkastens (placeShadow): Sonne, oben, quer und längs in S
const _sS = new THREE.Vector3();
const _upS = new THREE.Vector3();
const _uS = new THREE.Vector3();
const _vS = new THREE.Vector3();
const _upF = new THREE.Vector3();
const _uF = new THREE.Vector3();
const _vF = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, -1);
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const AXIS_Z = new THREE.Vector3(0, 0, 1);

/**
 * Ausrichtung eines Schattenkastens (Kurs a, rad): bleibt, bis der Kurs psi mehr als grenze davon abweicht; dann eilt
 * sie ihm um SH_VOR · grenze in die Richtung voraus, in die er sich dreht.
 */
export function ausrichten(a, psi, grenze) {
  const ab = Math.atan2(Math.sin(psi - a), Math.cos(psi - a));
  return Math.abs(ab) > grenze ? psi + Math.sign(ab) * SH_VOR * grenze : a;
}

// Farben des Himmels als lineare HDR-Werte (dahinter in Klammern, was nach Sättigung und den Tonwerten der Welt,
// fx/tonwerte.js, auf dem Bildschirm steht). Der Nebel hat die Farbe des Horizonts: so verschwindet das Ende der Welt im
// Dunst. Der Dunst ist ein helles, kaum buntes Himmelsblau, nur wenig heller als das Blau darüber (OKLab L 0,87 und
// 0,86): Was fern ist, wird heller und bläulicher wie unter freiem Himmel (Stylized 3D, Paket P6). Bis 09.12.2026 war
// er warm und fast weiß (1,72/1,5/1,0, #e5dfd3, L 0,905): ein weißer Streifen unter den Hügeln, heller als alles davor
// und dahinter, und rückwärts eine beigefarbene Wand. Zenit und Mitte sind für AgX satter angelegt als unter ACES (bis
// 09.12.2026: 0,054/0,222/0,781 und 0,09/0,373/1,216, damals #448fdb und #73b4e9): AgX nimmt kräftigem Blau gut ein
// Viertel seiner Buntheit (Stylized 3D, Paket P1). Mit AgX allein stand der Zenit bei OKLab L 0,64 und C 0,125, die
// Mitte bei L 0,75 und C 0,095; das fand der Eigentümer nach Stufe 1 „noch etwas fahl“. Mit dem Look der Welt jetzt
// Zenit L 0,61 bei C 0,150, Mitte L 0,74 bei C 0,112: ein klarer Sonnenhimmel, ein Hauch kräftiger als vor dem Umbau.
// Schneefall: fast weiß, kaum blau (setSchneefall)
const SCHNEE_DUNST = new THREE.Color(0.74, 0.78, 0.84);
const ABEND_DUNST = new THREE.Color(1.34, 0.53, 0.29);
const NACHT_DUNST = new THREE.Color(0.026, 0.051, 0.115);
const ABEND_LICHT = new THREE.Color(1.0, 0.46, 0.20);
const MOND = new THREE.Color(0.35, 0.55, 1.0);
const NACHT_HIMMEL = new THREE.Color(0.35, 0.52, 1.0);
const NACHT_BODEN = new THREE.Color(0.23, 0.28, 0.42);
export const SKY = {
  zenith: [0.013, 0.145, 0.766], // (#2986d8)
  mid: [0.038, 0.30, 1.27], // (#68b2ec)
  low: [0.3, 0.92, 2.5], // (#afd6f5, helles Blau über dem Dunst)
  haze: [0.725, 1.021, 1.796], // (#c7d6e8, heller Dunst am Horizont, auch die Farbe des Nebels)
  rainTop: [0.257, 0.31, 0.388], // (#929ca6)
  rainLow: [0.53, 0.663, 0.826], // (#b8c2ca)
  rainFog: [0.467, 0.572, 0.744], // (#b2bbc6)
};
// Sichtweite des Nebels in Metern bei klarem Himmel und im Regen (dazwischen nach dem Wetter gemischt). Bei klarem
// Himmel beginnt er bei 450 m und ist bei 1.550 m dicht, wo die Welt nach vorn endet: dünner in der Nähe, am Ende so
// dicht wie zuvor, das Ende der Welt bleibt verdeckt (Stylized 3D, Paket P6; bis 09.12.2026 ab 300 m, von oben
// verblasste die Landschaft schon nach wenigen hundert Metern ins Weißliche). Im Regen wie bisher 18 bis 430 m.
export const FOG = { near: 450, far: 1550, rainNear: 18, rainFar: 430 };
// Boden der Umgebungskarte (Spiegelungen in Lack und Glas): neutral warmgrau, so hell wie das frühere Dunkelgrün
// (0,2/0,24/0,15, Stylized 3D, Paket P6). Das Grün lag als Olivstich auf den Flanken des schwarzen Teslas. Im Regen
// wie bisher ein kühles Grau.
export const ENV_GROUND = { fair: [0.235, 0.224, 0.205], rain: [0.12, 0.13, 0.13] };
// Der Himmel kommt nach der deckenden Welt und nur dorthin, wo sie nichts hat. Alle seine Teile liegen auf der fernen
// Ebene (z = w, skyProject): So bestehen sie die Tiefenprüfung (LessEqual) nur, wo die Tiefe noch leer ist, und keine
// Kamera schneidet sie ab (der Rückspiegel sieht nur 700 m weit). Wo die Wiese mit ihrem Versatz nach hinten selbst an
// der fernen Ebene klemmt, sagt es die Schablone (xxl/ground.js STENCIL_BACK). Untereinander kommen sie von vorn nach
// hinten (SKY_ORDER), und jeder belegt seine Bildpunkte in der Schablone (SKY_BIT): So verdeckt die nahe Kette die ferne
// und die Hügel die Wolken. Tiefe schreibt der Himmel keine, sie bleibt dort leer für alles Durchsichtige davor und für
// den Fangboden (xxl/fangboden.js).
// Bis zum 23.12.2026 kam er zuerst, auf ein Fünftel herangeholt und mit eigener Tiefe, und leerte sie danach wieder,
// damit ferne Windräder und Türme der Welt nicht hinter Hügeln und Wolken verschwanden. Die Grafikkarte im Laptop des
// Eigentümers (Adreno X1-85) zeichnet in Kacheln: Mitten im Bild die Tiefe zu leeren kostet dort 0,5 bis 0,7 ms, und den
// Himmel hinter Häusern und Bäumen rechnete sie umsonst.
const SKY_ORDER = { rotors: 90, details: 91, ridges: 92, clouds: 93, dome: 94 };
const SKY_BIT = 2;
/** Zustand der Materialien am Himmel: nur auf freien Bildpunkten, und wer einen nimmt, belegt ihn. */
const SKY_STATE = {
  depthWrite: false,
  stencilWrite: true,
  stencilRef: 0,
  stencilFunc: THREE.EqualStencilFunc,
  stencilZPass: THREE.InvertStencilOp, // aus 0 wird SKY_BIT
  stencilWriteMask: SKY_BIT,
};
const SKY_VERT_LIB = /* glsl */ `
vec4 skyProject(vec4 world) {
  return (projectionMatrix * (viewMatrix * world)).xyww;
}`;

/** Dreiecke einer Geometrie von vorn nach hinten ordnen (SKY_ORDER). weit(x, y, z): Abstand eines Punkts vom Auge. */
function nearFirst(geo, weit) {
  const P = geo.attributes.position;
  const I = geo.index.array;
  const d = Float64Array.from({ length: P.count }, (_, i) => weit(P.getX(i), P.getY(i), P.getZ(i)));
  const mitte = (t) => d[I[t]] + d[I[t + 1]] + d[I[t + 2]];
  const folge = Array.from({ length: I.length / 3 }, (_, t) => t * 3).sort((a, b) => mitte(a) - mitte(b));
  geo.setIndex(folge.flatMap((t) => [I[t], I[t + 1], I[t + 2]]));
  return geo;
}

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
varying vec3 vAtlas;
${NACHT_VERT}
void main() {
  vAtlas = position;
  // Richtung in Weltlage: so darf die Kuppel mit dem ganzen Himmel gedreht werden, Verlauf und Sonne bleiben
  vDir = mat3(modelMatrix) * position;
  nachtLage();
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const SKY_FRAG = /* glsl */ `
uniform vec2 uTimeSky;
varying vec3 vAtlas;
uniform vec3 uSunDir;
uniform float uOvercast;
uniform vec3 uFog;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uLow;
uniform vec3 uHaze;
uniform vec3 uRainTop;
uniform vec3 uRainLow;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${SKY_BACK}
${NACHT_FRAG}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  float t = clamp(h, 0.0, 1.0);
  vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.3, t));
  col = mix(col, uZenith, smoothstep(0.19, 0.83, t));
  // heller Dunst über dem Horizont, nach hinten höher (siehe SKY_BACK)
  col = mix(col, uHaze, exp(-t * 13.0));
  col = mix(col, uHaze, skyBack(d) * 0.9 * exp(-t * 9.0));
  float sd = max(dot(d, uSunDir), 0.0);
  float night = uTimeSky.x;
  float gold = uTimeSky.y * (1.0 - uOvercast);
  float clear = (1.0 - uOvercast) * (1.0 - night);
  col = mix(col, mix(vec3(1.7, 0.41, 0.12), vec3(0.13, 0.17, 0.52), smoothstep(0.0, 0.4, t)), gold * 0.89);
  // Sterne und Mond stehen in kartenfesten Himmelsrichtungen (vAtlas), siehe nachthimmel.js
  if (night > 0.0) col = mix(col, nachthimmel(d, normalize(vAtlas), t), night);
  // Sonne: weiter Schein, Hof, Scheibe
  col += vec3(1.0, 0.84, 0.58) * (pow(sd, 6.0) * 0.22 + pow(sd, 48.0) * 0.5) * clear;
  col += vec3(1.0, 0.92, 0.74) * pow(sd, 700.0) * 2.5 * clear;
  col += vec3(40.0, 36.0, 30.0) * smoothstep(0.99955, 0.9998, sd) * clear;
  vec3 gray = mix(uRainLow, uRainTop, smoothstep(0.0, 0.55, t));
  col = mix(col, gray * mix(vec3(1.0), vec3(0.032, 0.06, 0.115), night), uOvercast * 0.92);
  col = mix(uFog, col, smoothstep(-0.02, 0.045, h));
  // feines Rauschen gegen Streifen im Verlauf
  col *= 1.0 + (hash(gl_FragCoord.xy) - 0.5) * 0.014;
  gl_FragColor = vec4(col, 1.0);
}`;

// Wattewolken: Haufen aus Ballen über einem gemeinsamen flachen Boden, oben sonnig weiß, unten bläulich, zum Horizont
// im Dunst. Die Ballen sind keine Dreiecksnetze: je Wolke wird nur ihr Hüllquader gezeichnet (12 Dreiecke), und der
// Fragment-Shader schneidet den Sehstrahl mit den Ballen der Form (Kugeln, unten an der Bodenebene abgeschnitten).
// So bleibt jeder Umriss bei jeder Auflösung kreisrund, die Normalen gehen an den Kehlen weich ineinander über (keine
// Nähte zwischen den Ballen), und die Unterseite ist eine ruhige Fläche statt gestapelter Teller. Die Kante wird über
// die Pixelabdeckung geglättet (alphaToCoverage, bei MSAA); ohne MSAA wird sie bei halber Abdeckung abgeschnitten.
// CLOUD_SHAPES: base = Höhe des Bodens, balls = Ballen [x, y, z, r, sy] (sy streckt den Ballen in der Höhe).
const CLOUD_SHAPES = [
  // große Haufenwolke
  { base: -0.29, balls: [[0, 0, 0, 1, 0.92], [1.12, -0.06, 0.1, 0.8, 0.92], [-1.15, -0.05, -0.05, 0.84, 0.92], [0.42, 0.6, -0.1, 0.72, 1],
    [-0.52, 0.48, 0.15, 0.6, 1], [1.95, -0.14, 0, 0.54, 0.9], [-2.06, -0.12, 0.1, 0.6, 0.9], [0.2, -0.09, 0.72, 0.7, 0.9],
    [-0.3, -0.08, -0.7, 0.74, 0.9], [1.25, 0.42, 0.05, 0.46, 1], [-1.45, 0.28, -0.1, 0.44, 1]] },
  // mittlere, lang gestreckte Wolke
  { base: -0.21, balls: [[0, 0, 0, 0.72, 0.9], [0.95, -0.03, 0.05, 0.62, 0.9], [-0.98, -0.02, 0, 0.66, 0.9], [1.82, -0.08, -0.05, 0.46, 0.9],
    [-1.9, -0.07, 0.08, 0.5, 0.9], [0.35, 0.36, 0, 0.5, 1], [-0.5, 0.3, 0.1, 0.42, 1], [1.1, 0.28, 0.1, 0.36, 1]] },
  // hoch aufgetürmte Wolke
  { base: -0.27, balls: [[0, 0, 0, 0.95, 0.9], [1.05, -0.05, 0.1, 0.72, 0.9], [-1.0, -0.06, -0.08, 0.76, 0.9], [0.15, -0.06, 0.66, 0.66, 0.9],
    [-0.1, -0.05, -0.64, 0.68, 0.9], [0.2, 0.75, 0, 0.8, 1], [-0.55, 0.62, 0.1, 0.62, 1], [0.8, 0.55, -0.1, 0.6, 1],
    [0.05, 1.4, 0.05, 0.6, 1], [-0.45, 1.15, -0.1, 0.46, 1], [0.6, 1.12, 0.12, 0.44, 1]] },
  // kleines Wölkchen
  { base: -0.18, balls: [[0, 0, 0, 0.62, 0.9], [0.78, -0.04, 0.05, 0.5, 0.9], [-0.74, -0.04, -0.05, 0.48, 0.9], [0.2, 0.34, 0, 0.42, 1],
    [-0.28, 0.28, 0.08, 0.36, 1]] },
];
const CLOUD_BALLS = 12; // höchstens so viele Ballen je Form
const NS = CLOUD_SHAPES.length;

const CLOUD_VERT = /* glsl */ `
attribute float aRain;
attribute float aShape;
uniform float uOvercast;
uniform vec4 uBoxMin[${NS}];
uniform vec4 uBoxMax[${NS}];
varying vec3 vLocal;
varying vec3 vWorld;
flat varying vec3 vCam;
flat varying float vShape;
flat varying vec3 vN0;
flat varying vec3 vN1;
flat varying vec3 vN2;
${SKY_VERT_LIB}
void main() {
  int s = int(aShape + 0.5);
  // Regenwolken (aRain > 0) wachsen erst mit der Bewölkung heran, alle werden dabei etwas dicker
  float k = aRain > 0.0 ? smoothstep(aRain - 0.3, aRain, uOvercast) : 1.0;
  k *= 1.0 + 0.18 * uOvercast;
  // Hüllquader der Form (position läuft über den Einheitswürfel 0…1)
  vec3 local = mix(uBoxMin[s].xyz, uBoxMax[s].xyz, position);
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(local * k, 1.0);
  vWorld = w.xyz;
  vLocal = local;
  // Kamera im Rahmen der Form (ungestreckt): dort wird der Sehstrahl mit den Ballen geschnitten
  vCam = (inverse(m) * vec4(cameraPosition, 1.0)).xyz / max(k, 1e-3);
  vShape = float(s);
  // Normalen aus dem Formrahmen in die Welt: Inverse-Transponierte des linearen Anteils
  mat3 nm = transpose(inverse(mat3(m)));
  vN0 = nm[0];
  vN1 = nm[1];
  vN2 = nm[2];
  gl_Position = k < 0.02 ? vec4(0.0, 0.0, 2.0, 1.0) : skyProject(w);
}`;

const CLOUD_FRAG = /* glsl */ `
uniform vec2 uTimeSky;
uniform vec3 uMondDir;
uniform sampler2D uFlocke;
uniform vec3 uSunDir;
uniform float uOvercast;
uniform vec3 uFog;
uniform float uCut;
uniform vec4 uBall[${NS * CLOUD_BALLS}];
uniform float uBallSy[${NS * CLOUD_BALLS}];
uniform vec4 uBoxMin[${NS}];
uniform vec4 uBoxMax[${NS}];
varying vec3 vLocal;
varying vec3 vWorld;
flat varying vec3 vCam;
flat varying float vShape;
flat varying vec3 vN0;
flat varying vec3 vN1;
flat varying vec3 vN2;
void main() {
  int sh = int(vShape + 0.5);
  int n = int(uBoxMin[sh].w);
  float yb = uBoxMax[sh].w;
  vec3 o = vCam;
  vec3 d = vLocal - vCam;
  float tHit = 1e20;
  int iHit = -1;
  // für die Kantenglättung: wie knapp verfehlt der Strahl den nächsten Ballen (in Ballenradien); verfehlt heißt:
  // an der Kugel vorbei oder nur unter dem Boden durch sie hindurch
  float miss = 1e20;
  float tMiss = 0.0;
  float tief = 0.0; // so tief läuft der Strahl durch die Ballen (Summe der Quadrate: ohne Knick am Rand eines Ballens)
  int iMiss = 0;
  for (int i = 0; i < ${CLOUD_BALLS}; i++) {
    if (i >= n) break;
    vec4 b = uBall[sh * ${CLOUD_BALLS} + i];
    vec3 r = vec3(b.w, b.w * uBallSy[sh * ${CLOUD_BALLS} + i], b.w);
    vec3 oc = (o - b.xyz) / r;
    vec3 dd = d / r;
    float A = dot(dd, dd);
    float B = dot(oc, dd);
    float disc = B * B - A * (dot(oc, oc) - 1.0);
    float tc = -B / A;
    float ybn = (yb - b.y) / r.y;
    float hs = sqrt(max(disc, 0.0)) / A;
    float t0 = tc - hs;
    float y0 = oc.y + t0 * dd.y;
    float yTop = max(y0, oc.y + (tc + hs) * dd.y);
    float m = max(length(oc + tc * dd) - 1.0, ybn - yTop);
    tief += min(m, 0.0) * min(m, 0.0);
    if (m < miss) {
      miss = m;
      tMiss = tc;
      iMiss = i;
    }
    if (disc > 0.0) {
      // Eintritt: durch die Kugel oder, von unten, durch den Boden (solange der Strahl dabei in der Kugel ist)
      float tin = y0 >= ybn ? t0 : (dd.y > 0.0 ? (ybn - oc.y) / dd.y : 1e20);
      if (tin > 0.0 && tin < tc + hs && tin < tHit) {
        tHit = tin;
        iHit = i;
      }
    }
  }
  // Abdeckung des Pixels aus dem Abstand zur Kante (fwidth: wie viel sich miss über ein Pixel ändert)
  float fw = max(fwidth(miss), 1e-5);
  float cover = clamp(0.5 - miss / fw, 0.0, 1.0);
  bool hit = iHit >= 0;
  cover = hit ? max(cover, 0.5) : min(cover, 0.5);
  if (cover <= uCut) discard;
  // Punkt auf der Wolke: der Treffer oder (knapp daneben) der nächste Randpunkt des verfehlten Ballens
  float t = hit ? tHit : tMiss;
  vec3 p = o + t * d;
  if (!hit) {
    vec4 b = uBall[sh * ${CLOUD_BALLS} + iMiss];
    vec3 r = vec3(b.w, b.w * uBallSy[sh * ${CLOUD_BALLS} + iMiss], b.w);
    p = b.xyz + normalize((p - b.xyz) / r) * r;
    p.y = max(p.y, yb);
  }
  // weiche Normale: die Gradienten aller Ballen, je näher ihre Oberfläche am Punkt liegt, desto stärker
  vec3 g = vec3(0.0);
  float gw = 0.0;
  for (int i = 0; i < ${CLOUD_BALLS}; i++) {
    if (i >= n) break;
    vec4 c = uBall[sh * ${CLOUD_BALLS} + i];
    vec3 ri = vec3(c.w, c.w * uBallSy[sh * ${CLOUD_BALLS} + i], c.w);
    vec3 q = (p - c.xyz) / ri;
    float e = max(length(q) - 1.0, 0.0);
    float ew = exp(-e * 9.0);
    g += normalize(q / ri) * ew;
    gw += ew;
  }
  // Wo zwei Ballen aneinanderstoßen, zeigen ihre Normalen auseinander und die Summe wird kurz: Dort liegt eine Falte
  float falte = 1.0 - length(g) / max(gw, 1e-4);
  // zum Boden hin biegt sich die Normale nach unten: die Kante zum flachen Boden wirkt gerundet
  float up = p.y - yb;
  // Weiche Wölbungen am Übergang vom flachen Boden zur sonnenbeschienenen Kuppe (feiner und schmaler sah er zerrupft aus).
  // Feste Mip-Stufe: außerhalb der Silhouette wurde der Nachbarstrahl verworfen.
  float flocke = textureLod(uFlocke, vec2(p.x + 0.37 * p.z, p.y + 0.51 * p.z) * 0.1, 3.0).g - 0.5;
  float base = 1.0 - smoothstep(-0.2, 0.6, up + 0.25 * flocke);
  vec3 nn = normalize(mat3(vN0, vN1, vN2) * mix(normalize(g), vec3(0.0, -1.0, 0.0), base * base * (3.0 - 2.0 * base)));
  vec3 lo = uBoxMin[sh].xyz;
  vec3 hi = uBoxMax[sh].xyz;
  vec3 world = cameraPosition + t * (vWorld - cameraPosition);
  vec3 v = normalize(world - cameraPosition);
  // unten etwas dunkler (wie eingebackenes Umgebungslicht)
  float tY = clamp(up / max(hi.y - yb, 1e-3), 0.0, 1.0);
  float ao = 1.0 - 0.45 * (1.0 - tY) * (1.0 - tY);
  float sun = dot(nn, uSunDir) * 0.5 + 0.5;
  float upL = nn.y * 0.5 + 0.5;
  // breiter Übergang vom Licht in den Schatten: So rundet sich jeder Ballen, statt dass die Kuppe flach weiß wird
  float lit = smoothstep(0.25, 1.15, sun * 0.65 + upL * 0.35 + 0.14 * flocke) * ao * (1.0 - 0.7 * smoothstep(0.02, 0.4, falte));
  vec3 shade = mix(vec3(0.72, 0.82, 1.18), vec3(0.3, 0.36, 0.45), uOvercast);
  vec3 bright = mix(vec3(3.4, 2.7, 2.1), vec3(0.8, 0.92, 1.12), uOvercast);
  vec3 col = mix(shade, bright, lit);
  // von unten gesehen ist der Boden zur Mitte hin etwas dunkler: dort ist die Wolke am dicksten
  vec2 hw = 0.5 * (hi.xz - lo.xz);
  vec2 mid = 0.5 * (hi.xz + lo.xz);
  col *= 1.0 - 0.14 * base * (1.0 - smoothstep(0.1, 1.05, length((p.xz - mid) / (hw * vec2(0.8, 1.0)))));
  // heller Saum (wie durchscheinende Ränder) an den Seiten, nicht auf dem flach gesehenen Boden
  float rim = pow(clamp(1.0 + dot(nn, v), 0.0, 1.0), 3.0) * (1.0 - base);
  col += rim * mix(vec3(0.93, 0.66, 0.45), vec3(0.08, 0.09, 0.1), uOvercast);
  // zum Horizont hin im Dunst
  col *= mix(vec3(1.0), vec3(1.0, 0.52, 0.34), uTimeSky.y * (1.0 - uOvercast));
  col *= mix(vec3(1.0), vec3(0.019, 0.037, 0.075), uTimeSky.x);
  // Der Mond scheint durch die dünnen Ränder der Wolken vor ihm, und was ihm zugewandt ist, bekommt einen Schimmer
  float vorMond = max(dot(v, uMondDir), 0.0);
  float duenn = exp(-7.0 * sqrt(tief));
  vec3 schein = vec3(0.95, 0.92, 0.8) * pow(vorMond, 400.0) + vec3(0.17, 0.23, 0.33) * pow(vorMond, 60.0);
  col += uTimeSky.x * (1.0 - uOvercast) * (duenn * schein + vec3(0.02, 0.035, 0.06) * max(dot(nn, uMondDir), 0.0));
  col = mix(uFog, col, smoothstep(0.0, 0.16, v.y) * (1.0 - 0.25 * uOvercast));
  gl_FragColor = vec4(col, cover);
}`;

// Ferne Berge ohne Bewuchs: das Blau der Luft davor (kettenTon)
const FERNBLAU = [0.3, 0.36, 0.52];
// Hügel und Ferndetails: unbeleuchtet, Farbe im Vertex, aHaze = Anteil Dunst (1 = ganz in der Horizontfarbe),
// vUp = Höhe über dem Fuß der Hügel
const HILL_VERT = /* glsl */ `
attribute float aHaze;
#ifdef HILL_BLEND
// weiches Nachführen des Horizonts (Sky.stepHorizon): von der alten Form (aY0, aCol0, aHaze0) zur neuen, uMix 0 … 1;
// bei 1 genau die neue Form, ohne Rundung durch mix
attribute float aY0;
attribute vec3 aCol0;
attribute float aHaze0;
uniform float uMix;
uniform float uDecke;
uniform vec2 uWald; // (x = so viel Laubwald ist kahl, hang.js)
// Muster der Hänge (hang.js), nur an den Ketten: aHang = (Bogen, Gipfelmaß ab 1, Gewicht von Flur und Wald, Maß der
// Höhe), aLand = (Wald, Fels, Schnee der Gegend, Höhe 0 … 1)
attribute vec4 aHang;
attribute vec4 aLand;
attribute vec4 aLand0;
uniform vec2 uSonne;
varying vec4 vHang;
varying vec4 vLand;
varying vec2 vSonne;
#endif
varying vec3 vColor;
varying float vHaze;
varying float vUp;
varying float vBack;
${SKY_VERT_LIB}
${SKY_BACK}
void main() {
  vColor = color;
  vHaze = aHaze;
  vec4 p = vec4(position, 1.0);
  #ifdef HILL_BLEND
    vLand = aLand;
    if (uMix < 1.0) {
      vColor = mix(aCol0, color, uMix);
      vHaze = mix(aHaze0, aHaze, uMix);
      vLand = mix(aLand0, aLand, uMix);
      p.y = mix(aY0, position.y, uMix);
    }
    // Ferne Dörfer haben kein Hangmuster. Ihre Dächer und Bäume tragen
    // im ersten Feld die Schneemenge und im dritten die Helligkeit, ein Baum
    // im vierten eine Eins: Er wird mit dem Laubwald am Hang kahl.
    if (aHang.y == 0.0 && aHang.w > 0.5) vColor = mix(vColor, vec3(.105,.082,.058) * (.5 + 3.5 * vColor.g), uWald.x);
    if (aHang.y == 0.0 && aHang.x > 0.0) {
      vColor = mix(vColor, vec3(.79,.87,.98) * aHang.z, aHang.x * uDecke);
    }
    vHang = vec4(aHang.xyz, p.y * aHang.w);
    vSonne = vec2(dot(vec2(-p.z, p.x), uSonne), -dot(p.xz, uSonne)) / length(p.xz);
  #endif
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
  #endif
  vUp = p.y;
  vec4 w = modelMatrix * p;
  vBack = skyBack(w.xyz - cameraPosition);
  gl_Position = skyProject(w);
}`;

const HILL_FRAG = /* glsl */ `
uniform vec2 uTimeSky;
uniform vec3 uFog;
uniform float uOvercast;
varying vec3 vColor;
varying float vHaze;
varying float vUp;
varying float vBack;
#ifdef HILL_BLEND
varying vec4 vHang;
varying vec4 vLand;
varying vec2 vSonne;
${HANG_GLSL}
#endif
void main() {
  float dunst = vHaze;
  #ifdef HILL_BLEND
    // Bodendunst: nur unten dicht, damit der Hang darüber zu sehen ist
    if (vHang.y > 0.5) dunst += ${KETTE_DUNST.boden} * exp(-vUp / ${KETTE_DUNST.hoehe.toFixed(1)});
  #endif
  // bei Regen verschwindet alles im Grau, nach hinten im Dunst wie die Welt davor (SKY_BACK)
  float haze = clamp(max(dunst + uOvercast * 1.1, vBack), 0.0, 1.0);
  // die untersten Meter stecken ganz im Bodendunst: so geht der ferne, verblasste Boden ohne Kante in die Hügel über
  haze = max(haze, 1.0 - smoothstep(0.0, 16.0, vUp));
  // Fenster der fernen Dörfer (fenster in buildFarDetails): am Tag dunkles Glas, nachts Licht
  float fenster = step(3.0, vColor.r);
  vec3 farbe = mix(vColor, vec3(0.05, 0.06, 0.08), fenster);
  #ifdef HILL_BLEND
    // (+ 0.01: neben einem Dreieck auf der Kante kann fwidth 0 sein, hang teilt dadurch)
    float pixel = length(fwidth(vHang.xw)) + 0.01;
    // Was ganz im Dunst steckt (bei Regen alles, sonst der Fuß unter dem Horizont), braucht kein Muster
    if (vHang.y > 0.5 && haze < 1.0) {
      vec4 h = hang(vColor, vHang, vLand, vSonne, pixel);
      farbe = h.rgb;
      fenster = h.w;
    }
  #endif
  // Abends stehen sie im Gegenlicht: gedämpft und warm, statt grün zu leuchten, während das Land davor schon dämmert
  vec3 hill = farbe * mix(vec3(1.0), vec3(0.76, 0.6, 0.78), uTimeSky.y * (1.0 - uOvercast)) * mix(vec3(1.0), vec3(0.027, 0.056, 0.13), uTimeSky.x);
  hill += vec3(1.7, 0.85, 0.27) * fenster * smoothstep(0.3, 0.8, uTimeSky.x);
  gl_FragColor = vec4(mix(hill, uFog, haze), 1.0);
}`;

/** Sanfte Kuppen rund um den Horizont: Liste von Buckeln { a (Winkel), w (Breite), h } → Höhe(Winkel). */
function humps(seed, n, wMin, wMax, hMin, hMax, base) {
  const rnd = mulberry32(seed);
  const list = [];
  for (let i = 0; i < n; i++) {
    list.push({ a: ((i + rnd() * 0.8) / n) * Math.PI * 2, w: wMin + rnd() * (wMax - wMin), h: hMin + rnd() * (hMax - hMin) });
  }
  return (a) => {
    let sum = 0;
    for (const b of list) {
      let d = Math.abs(a - b.a) % (Math.PI * 2);
      if (d > Math.PI) d = Math.PI * 2 - d;
      if (d >= b.w / 2) continue;
      const c = Math.cos((Math.PI * d) / b.w);
      sum += (b.h * c * c) ** 3;
    }
    return base + Math.cbrt(sum);
  };
}

/** Geometrie für das Hügel-Material: Farben mit eingebackenem Licht, Dunst-Anteil haze (fest oder je Ecke). */
function hazed(geo, haze, sunDir) {
  const n = geo.attributes.normal;
  const c = geo.attributes.color;
  const arr = new Float32Array(c.count);
  for (let i = 0; i < c.count; i++) {
    const k = 0.72 + 0.34 * Math.max(0, n.getX(i) * sunDir.x + n.getY(i) * sunDir.y + n.getZ(i) * sunDir.z) + 0.1 * n.getY(i);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    arr[i] = haze;
  }
  geo.setAttribute('aHaze', new THREE.BufferAttribute(arr, 1));
  return geo;
}

/**
 * Ein Punkt der Hügelketten (Sky.fillRidges) an Stelle v: Lage x, y, z, Farbe r, g, b, Dunst und was dort wächst (Wald,
 * Fels, Schnee, je 0 … 1; siehe hang.js) in welcher Höhe t (0 Fuß … 1 Kamm). Gibt v + 1 zurück.
 */
function ridgePoint(G, v, x, z, y, r, g, b, hz, wald, fels, schnee, t) {
  const i = v * 3;
  G.P[i] = x;
  G.P[i + 1] = y;
  G.P[i + 2] = z;
  G.C[i] = r;
  G.C[i + 1] = g;
  G.C[i + 2] = b;
  G.Hz[v] = hz;
  G.Ld[v * 4] = wald;
  G.Ld[v * 4 + 1] = fels;
  G.Ld[v * 4 + 2] = schnee;
  G.Ld[v * 4 + 3] = t;
  return v + 1;
}

/**
 * Wie bergig jede Richtung ist (0 flach … 1), aus den Daten der Gegend: Bis zum 30.12.2026 stand auch hinter Bay Lake und
 * Amsterdam eine 160 m hohe Bergkette, die es nur im Spiel gab. Voll ab einem halben Grad über dem Horizont.
 */
function reliefVon(sk) {
  const hoch = Float32Array.from(sk.near, (e, i) => clamp(Math.max(e, sk.mid[i], sk.far[i]) / (Math.PI / 360), 0, 1));
  return geglaettet(hoch, Math.round(sk.near.length / 24));
}

/**
 * Wo auf den Bergen der Gegend Schnee liegt: das ganze Jahr ab grenze Metern, heute auch darunter, wenn es dort friert (grad:
 * Temperatur in der Höhe h). In den Alpen ab 2300 m, in warmen Breiten höher, je Grad im Jahresmittel um 167 m (0,6 °C je
 * 100 m, jahreszeit.js luft). Bis zum 30.12.2026 galten die 2300 m überall: Im Juli standen verschneite Gipfel über Teneriffa.
 */
function bergklima(sk, tag) {
  if (sk.x === undefined) return { grenze: 2300, grad: null };
  const lat = breite(sk.y);
  let jahr = 0;
  for (let a = 0; a < 12; a++) jahr += luft({ a, b: a, anteil: 0, winter: 0, los: 4.5 }, lat, sk.x, 0) / 12;
  return { grenze: 2300 + Math.max(0, jahr - ALPEN_JAHR) / 0.006, grad: tag ? (h) => luft({ ...tag, los: 4.5 }, lat, sk.x, h) : null };
}
/** Jahresmittel in den Alpen, auf Meereshöhe gerechnet (°C). */
const ALPEN_JAHR = 13;

/**
 * Anteil der Windräder am Horizont, den es in der Gegend gibt (gegend.js WIND, voll ab 150 kW je km²). Zwischen hohen Bergen
 * (über 1900 m im Umkreis von 45 km) stehen keine: Am Nationalpark Berchtesgaden drehten sie sich vor dem Watzmann.
 */
function windVon(sk, gegend) {
  if (Math.max(...sk.topN, ...sk.topM) > 1900) return 0;
  return gegend && GEGENDEN[gegend] ? clamp(GEGENDEN[gegend].wind / VOLL_WIND, 0, 1) : 1;
}
const VOLL_WIND = 0.1;
/**
 * So schnell ändern sich die Ketten auf der Fahrt (Grad je Sekunde, vom Auge aus). Im Blick nach vorn sinkt ein Berg kaum
 * merklich und wächst gemächlich, dort heißt näher kommen größer werden. Was neben und hinter dem Wagen liegt, sieht keiner:
 * Ab vorn[0] Grad neben der Fahrtrichtung geht es schneller, ab vorn[1] mit frei. dauer: so lang (s) ist ein Stück des Wegs
 * dorthin, das die Grafikkarte blendet (Sky.stepHorizon).
 * Bis zum 01.01.2027 war jede neue Gegend (alle 2,5 km auf der Karte, auf der Autobahn gut alle 20 s) nach 4 s ganz da. Ein
 * Berg, der näher als 2,5 km kam, gehörte nicht mehr dazu und versank voraus in dieser Zeit um über 5 Grad (tools/bergfahrt-test.mjs).
 * groesse: so lang (s) brauchen Windräder, Aussichtsturm und Dörfer voraus und neben dem Wagen, bis sie aus dem Nichts
 * gewachsen oder verschwunden sind. In einem Stück von 6 s rutschten sie vor dem stehenden Hang hinunter (01.01.2027, #686).
 */
export const KETTEN_TEMPO = { sinkt: 0.035, waechst: 0.25, frei: 1.5, vorn: [65, 105], dauer: 6, groesse: [36, 6] };
/** Gruppen der Windräder am Horizont: in einer windarmen Gegend steht nur die erste. */
const WINDPARKS = [[-0.25, -0.215, -0.185], [0.47, 0.5], [2.2, 2.24, 2.275], [-2.1, -2.06]];
/** Nummer der Gruppe bei a, −1: dort steht kein Windrad. */
const windpark = (a) => WINDPARKS.findIndex((p) => p.some((b) => Math.abs(a - b) < 0.012));

/** Gegenden, in denen kein Dorf mit deutschem Kirchturm am Horizont steht. */
const FERNE_LAENDER = new Set('florida suedstaaten texas neuengland praerie grosseseen rockies grossesbecken suedwesten kalifornien pazifik mexiko karibik jordanien kap japan'.split(' '));

/** Richtungen der fernen Dörfer und Grün der Bäume davor (buildFarDetails). */
const DOERFER = [0.2, Math.PI + 0.55, -1.25];
const LAUB = [0x4c9138, 0x387a36, 0x62a03e];

/** Ring (Werte rundum) über ±k Nachbarn gemittelt. */
function geglaettet(ring, k) {
  const n = ring.length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = i - k; j <= i + k; j++) sum += ring[(j + n) % n];
    out[i] = sum / (2 * k + 1);
  }
  return out;
}

export class Sky {
  constructor(renderer, scene, { shadows = true, shadowSize = 2048 } = {}) {
    this.renderer = renderer;
    this.scene = scene;
    this.overcast = 0;
    this.schneefall = 0;
    // Sonne im Kartenrahmen (fest) und in der Welt (um den Kurs psi des Spielers gedreht, siehe turn)
    this.sunDirMap = new THREE.Vector3(0.52, 0.6, 0.6).normalize();
    this.sunDir = this.sunDirMap.clone();
    this.psi = 0;
    this.mondDir = new THREE.Vector3().fromArray(MOND_RICHTUNG); // … und der Mond, ebenso gedreht
    // Drehung der Umgebungsreflexion der Welt (in der Simulation)
    this.envRotation = new THREE.Euler();
    // … und Sonne und Umgebungsreflexion, wie das Bild sie zeigt: für Szenen, die nicht mitgespiegelt werden (das
    // Cockpit). Ohne Linksverkehr dieselben wie die der Welt (turn)
    this.bildSonne = this.sunDir.clone();
    this.bildEnvRotation = new THREE.Euler();
    this.fogClear = new THREE.Color(...SKY.haze);
    this.fogRain = new THREE.Color(...SKY.rainFog);
    this.fogColor = this.fogClear.clone();
    this.drift = 0;
    // Wolkenschatten (curve.js): Zeit des Winds, und wie stark sie gerade sind. cloudShade setzt main.js: 0 in den
    // Szenen, in denen der Wagen steht und gezeigt wird (dort soll nicht minutenlang ein Schatten liegen)
    this.cloudT = 0;
    this.cloudShade = 1;
    this.cloudK = 1;

    // Kuppel und Wolken rechnen in Weltlage (Kamerarahmen): sie bekommen die mit dem Kurs gedrehte Sonne. Das
    // Umgebungsbild liegt im Kartenrahmen (Sonne sunDirMap) und wird über environmentRotation gedreht.
    this.uniforms = {
      uCwBack: rueck,
      uTimeSky: { value: new THREE.Vector2() },
      uSterne: { value: sternKarte() },
      uSunDir: { value: this.sunDir },
      uOvercast: { value: 0 },
      uFog: { value: this.fogColor },
      uZenith: { value: new THREE.Vector3(...SKY.zenith) },
      uMid: { value: new THREE.Vector3(...SKY.mid) },
      uLow: { value: new THREE.Vector3(...SKY.low) },
      uHaze: { value: new THREE.Vector3(...SKY.haze) },
      uRainTop: { value: new THREE.Vector3(...SKY.rainTop) },
      uRainLow: { value: new THREE.Vector3(...SKY.rainLow) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      ...SKY_STATE,
      stencilZPass: THREE.KeepStencilOp, // nach ihr kommt nichts mehr
      fog: false,
    });
    // Die Kuppel kommt als Letztes und füllt, was frei blieb (SKY_ORDER)
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 20), mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = SKY_ORDER.dome;
    // Kuppel, Wolken und Hügel (mit allen Ferndetails) hängen an einer Gruppe, die mit der Kamera mitwandert: der
    // ganze Himmel lässt sich so als Ganzes um die Hochachse drehen (Fahrtrichtung in Kurven) – sunDir dann um
    // denselben Winkel mitdrehen, die Schattierung der Hügel ist relativ zu ihr eingebacken.
    this.root = new THREE.Group();
    this.root.name = 'Sky';
    this.root.add(this.dome);
    scene.add(this.root);

    scene.fog = new THREE.Fog(this.fogColor, FOG.near, FOG.far);
    // Nebel und Himmel teilen sich dieselbe Farbe, damit der Horizont im Regen mitgraut
    scene.fog.color = this.fogColor;

    // Licht: kräftige, warme Nachmittagssonne und bläuliches Himmelslicht (world/light.js)
    this.light = worldLight(0);
    this.sun = new THREE.DirectionalLight(0xffffff, this.light.sun);
    this.sun.color.fromArray(this.light.sunColor);
    this.sun.castShadow = shadows;
    // Schattenkamera immer einrichten, damit ein späteres Umschalten auf „mittel“/„hoch“ sofort passt
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.getFrustum().alles = true; // zeichnet weiter alles, auch was sie nicht sieht (blickfeld.js)
    const c = this.sun.shadow.camera;
    // Art des Durchgangs für die Reihen am Rand (rowcull.js FORMEN): Die Karte der Sonne zeichnet sie wie vor Paket
    // B1, ohne Formen der Ferne und ab der ersten Reihe (dort steht, warum)
    c.userData.rowLod = 'schatten';
    // „oben“ im Schattenbild ist Fahrtrichtung: so laufen die Seitenkanten des Kastens am Boden längs der Straße
    c.up.set(0, 0, -1);
    c.layers.enable(FAR_LAYER); // für den Anfang der Karten (farshadow.js); was sonst Schatten wirft, liegt auch auf Ebene 0
    c.near = 10;
    c.far = 400;
    // Tiefen-Bias (≈ 8 cm bei 390 m Tiefe) plus Versatz längs der Normalen, je streifender das Licht, desto mehr
    // (Größe setzt shadowBox, die Neigung kommt in shadowmap_vertex dazu, siehe oben). Vorher 20 cm Tiefe und feste
    // 4 cm: Auf großen glatten Wänden, die die Sonne fast streift (Giebel in Paris), lagen breite schräge Streifen.
    this.sun.shadow.bias = -0.0002;
    // Achsen des Schattenbilds (wie three.js sie mit lookAt bildet): eU quer (ohne z-Anteil), eV längs
    this.far = new FarShadow(); // Schatten der Landschaft; Größe setzt main.js mit der Qualität
    this.eU = new THREE.Vector3();
    this.eV = new THREE.Vector3();
    this.shadowAxes();
    // Achsen des Kastens der Sonne (placeShadow, im Rahmen der Sonne eingerastet) und die Lage des Spielers dort;
    // dazu die der weiten Karte (far*, ebenso eingerastet) und deren Verschiebung um die Lage des Spielers
    this.shU = this.eU.clone();
    this.shV = this.eV.clone();
    this.farU = this.eU.clone();
    this.farV = this.eV.clone();
    this.farUp = new THREE.Vector3(0, 0, -1);
    this.farOff = { u: 0, v: 0 };
    this.shOdo = null;
    this.shadowK = 0;
    this.shadowBox();
    scene.add(this.sun);
    scene.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, this.light.hemi);
    this.hemi.color.fromArray(this.light.sky);
    this.hemi.groundColor.fromArray(this.light.ground);
    scene.add(this.hemi);
    // Sonne und Himmel liegen auch auf der Ebene der weiten Karte (farshadow.js). three.js übersetzt die Programme der
    // feinen Schattenkarte mit der Zahl der Lichter des Durchgangs davor, oft dem der weiten Karte: Ohne Lichter dort
    // wäre das je nach Bild mal null, mal eins, und mitten in der Fahrt entstünden neue Programme.
    for (const l of [this.sun, this.hemi]) l.layers.enable(FAR_LAYER);

    this.clouds = this.buildClouds();
    this.root.add(this.clouds);
    // Hügelketten am Horizont mit Dorf, Kirche, Wald und Windrädern
    this.hills = this.buildHills();
    this.root.add(this.hills);

    // Umgebungs-Szene für Reflexionen
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    // für Spiegelungen ein blasserer Himmel (wie mit Wolken darin): sonst wirken Lack und Glas zu blau
    const pale = (farbe, k) => new THREE.Vector3(...farbe).lerp(_v.set(1.25, 1.3, 1.4), k);
    const envMat = mat.clone();
    envMat.stencilWrite = false; // dort gibt es nur Kuppel und Boden, und kein Ziel mit Schablone
    envMat.uniforms = { ...this.uniforms, uSunDir: { value: this.sunDirMap }, uZenith: { value: pale(SKY.zenith, 0.3) }, uMid: { value: pale(SKY.mid, 0.38) }, uLow: { value: pale(SKY.low, 0.3) } };
    // Nur das Wetter löst ein neues Umgebungsbild aus. Die Tageszeit skaliert dessen
    // Intensität stufenlos. Ein Wetterschritt nachts darf kein dunkles Bild bis mittags hinterlassen.
    envMat.uniforms.uTimeSky = { value: new THREE.Vector2() };
    this.envFog = this.fogClear.clone();
    envMat.uniforms.uFog = { value: this.envFog };
    const envDome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), envMat);
    this.envScene.add(envDome);
    this.envGround = new THREE.Mesh(
      new THREE.CircleGeometry(48, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(...ENV_GROUND.fair) }),
    );
    this.envGround.position.y = -2;
    this.envScene.add(this.envGround);
    this.envTarget = null;
    this.lastEnvOvercast = -1;
    this.updateEnv();
    // PMREMGenerator.fromScene zeichnet den Grund jeder Würfelseite mit einem Würfel, den es jedes Mal neu baut und
    // danach wegwirft – und mit ihm sein Programm: Bei jedem Wetterwechsel (updateEnv) übersetzte three.js es neu, ein
    // Ruckler im Regen (Audit 4, Befund 5). Ein gleicher Würfel, einmal fürs selbe Ziel übersetzt, hält das Programm.
    this.pmremHalter = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshBasicMaterial({ name: 'PMREM.Background', side: THREE.BackSide, depthWrite: false, depthTest: false }),
    );
    const ziel = renderer.getRenderTarget();
    renderer.setRenderTarget(this.envTarget);
    renderer.compile(this.pmremHalter, new THREE.PerspectiveCamera(90, 1, 0.1, 100));
    renderer.setRenderTarget(ziel);
    // Nach einem Zurücksetzen der Grafikkarte legt three.js das Ziel der Umgebungskarte neu an, aber leer: Lack, Glas
    // und Cockpit verlören ihr Himmelslicht bis zum nächsten Wetterwechsel. Also im nächsten update neu backen.
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.lastEnvOvercast = -1;
    });
  }

  /**
   * Wattewolken in vier Formen (CLOUD_SHAPES): eine ferne Schicht dicht über dem Horizont, eine nahe darüber und ein
   * paar hohe Wolken (für Titel und Rundflug). Alle Wolken sind Instanzen eines Einheitswürfels; welche Form, steht
   * in aShape, der Shader setzt den Würfel auf den Hüllquader der Form und schneidet darin die Ballen.
   */
  buildClouds() {
    const group = new THREE.Group();
    const balls = [];
    const ballSy = [];
    const boxMin = [];
    const boxMax = [];
    for (const { base, balls: list } of CLOUD_SHAPES) {
      const lo = new THREE.Vector3(Infinity, Infinity, Infinity);
      const hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
      for (let i = 0; i < CLOUD_BALLS; i++) {
        const [x = 0, y = 0, z = 0, r = 0, sy = 1] = list[i] || [];
        balls.push(new THREE.Vector4(x, y, z, r));
        ballSy.push(sy);
        if (!list[i]) continue;
        lo.min(_v.set(x - r, Math.max(base, y - r * sy), z - r));
        hi.max(_v.set(x + r, y + r * sy, z + r));
      }
      // ein Hauch Luft um den Quader: auch die geglättete Kante bekommt noch Pixel
      lo.subScalar(0.02);
      hi.addScalar(0.02);
      // w: Zahl der Ballen bzw. Höhe des Bodens
      boxMin.push(new THREE.Vector4(lo.x, lo.y, lo.z, list.length));
      boxMax.push(new THREE.Vector4(hi.x, hi.y, hi.z, base));
    }
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uCwBack: rueck,
        uSunDir: this.uniforms.uSunDir,
        uMondDir: { value: this.mondDir },
        uOvercast: this.uniforms.uOvercast,
        uTimeSky: this.uniforms.uTimeSky,
        uFog: this.uniforms.uFog,
        uCut: { value: 0.004 },
        uFlocke: sunUniforms.uCloudTex,
        uBall: { value: balls },
        uBallSy: { value: ballSy },
        uBoxMin: { value: boxMin },
        uBoxMax: { value: boxMax },
      },
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      alphaToCoverage: true,
      ...SKY_STATE,
      fog: false,
    });
    const rnd = mulberry32(2017);
    const spots = [];
    const add = (shape, az, dist, elev, size, rain) => {
      spots.push({ shape, az, dist, y: dist * Math.tan(elev), s: (dist * size) / 4.6, yaw: -az + (rnd() - 0.5) * 1.6, sx: 0.85 + rnd() * 0.4, sy: 0.93 + rnd() * 0.34, rain });
    };
    const deg = Math.PI / 180;
    // ferne Schicht dicht über dem Horizont (lange und kleine Wolken), nahe Schicht darüber (große und hohe), ein paar
    // hohe Wolken; die Formen wechseln sich ab
    for (let i = 0; i < 14; i++) add(i % 3 === 2 ? 3 : 1, ((i + rnd() * 0.7) / 14) * 6.283, 2300 + rnd() * 500, (4 + rnd() * 4.5) * deg, (0.11 + rnd() * 0.07), 0);
    for (let i = 0; i < 12; i++) add(i % 4 === 1 ? 2 : 0, ((i + rnd() * 0.7) / 12) * 6.283, 1300 + rnd() * 500, (10.5 + rnd() * 9) * deg, (0.2 + rnd() * 0.14), 0);
    for (let i = 0; i < 6; i++) add([0, 1, 2][i % 3], ((i + rnd() * 0.7) / 6) * 6.283, 900 + rnd() * 300, (30 + rnd() * 28) * deg, (0.3 + rnd() * 0.2), 0);
    // Regenwolken (bei klarem Himmel fallen sie im Vertex-Shader weg): füllen die Lücken, sobald es zuzieht – je eine
    // zwischen zwei Schönwetterwolken derselben Schicht, nicht auf ihnen (zwei Wolkenböden übereinander läsen sich als
    // Stapel)
    for (let i = 0; i < 12; i++) add(i % 2 ? 2 : 0, ((i + 0.6 + rnd() * 0.5) / 12) * 6.283, 1100 + rnd() * 700, (7 + rnd() * 16) * deg, (0.28 + rnd() * 0.16), 0.35 + rnd() * 0.55);
    for (let i = 0; i < 6; i++) add(1, ((i + 0.6 + rnd() * 0.5) / 6) * 6.283, 1900 + rnd() * 600, (4 + rnd() * 6) * deg, (0.18 + rnd() * 0.1), 0.35 + rnd() * 0.55);
    spots.sort((a, b) => a.dist - b.dist); // die nächsten zuerst (SKY_ORDER)
    // Einheitswürfel 0…1, Flächen nach außen
    const cube = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
    cube.deleteAttribute('normal');
    cube.deleteAttribute('uv');
    const mesh = new THREE.InstancedMesh(cube, mat, spots.length);
    const rain = new Float32Array(spots.length);
    const shape = new Float32Array(spots.length);
    spots.forEach((c, i) => {
      _q.setFromAxisAngle(_v.set(0, 1, 0), c.yaw);
      _m4.compose(_v.set(Math.sin(c.az) * c.dist, c.y, -Math.cos(c.az) * c.dist), _q, _s.set(c.s * c.sx, c.s * c.sy, c.s));
      mesh.setMatrixAt(i, _m4);
      rain[i] = c.rain;
      shape[i] = c.shape;
    });
    cube.setAttribute('aRain', new THREE.InstancedBufferAttribute(rain, 1));
    cube.setAttribute('aShape', new THREE.InstancedBufferAttribute(shape, 1));
    mesh.frustumCulled = false;
    mesh.renderOrder = SKY_ORDER.clouds;
    // Kantenglättung über die Abdeckung geht nur mit MSAA; sonst die Kante bei halber Abdeckung ziehen
    mesh.onBeforeRender = (renderer) => {
      const rt = renderer.getRenderTarget();
      mat.uniforms.uCut.value = (rt ? rt.samples > 0 : renderer.getContextAttributes().antialias) ? 0.004 : 0.5;
    };
    this.cloudMesh = mesh;
    group.add(mesh);
    return group;
  }

  buildHills() {
    const group = new THREE.Group();
    this.hillMat = new THREE.ShaderMaterial({
      // (uCwBack: ohne ihn stand der Hügelkamm hinter dem Wagen klar im Innenspiegel, die Häuser davor im Dunst, 30.12.2026)
      uniforms: { uCwBack: rueck, uFog: this.uniforms.uFog, uOvercast: this.uniforms.uOvercast, uTimeSky: this.uniforms.uTimeSky },
      vertexShader: HILL_VERT,
      fragmentShader: HILL_FRAG,
      vertexColors: true,
      ...SKY_STATE,
      fog: false,
    });
    // Ketten und Ferndetails: dasselbe, dazu das Überblenden zwischen alter und neuer Form auf der Grafikkarte
    // (stepHorizon). Früher rechnete die CPU jedes zweite Bild alle ~17.700 Punkte neu und lud sie hoch, rund 4 ms
    // (Gemini-Prüfung O1, 02.12.2026); jetzt nur einmal je neuem Horizont (alle 2,5 km).
    this.hillBlend = { s: 1, t: 0, moving: false, job: -1 };
    this.hillBlendMat = new THREE.ShaderMaterial({
      uniforms: { uCwBack: rueck, uFog: this.uniforms.uFog, uOvercast: this.uniforms.uOvercast, uTimeSky: this.uniforms.uTimeSky, uMix: { value: 1 }, uWald: { value: new THREE.Vector2() }, uSonne: { value: new THREE.Vector2(this.sunDirMap.x, this.sunDirMap.z) }, uKarte: { value: hangKarte() }, uDecke: { value: 0 }, uReben: { value: 0 } },
      vertexShader: HILL_VERT,
      fragmentShader: HILL_FRAG,
      vertexColors: true,
      ...SKY_STATE,
      fog: false,
      defines: { HILL_BLEND: '' },
    });
    // Die Ferndetails brauchen die Landkarte des Hangs nicht.
    Object.assign(this.hillBlendMat.defaultAttributeValues, { aHang: [0, 0, 0, 0], aLand: [0, 0, 0, 0], aLand0: [0, 0, 0, 0] });
    // Drei Ketten hintereinander: ferne blaue Berge, mittlere blaugrüne Höhen, nahe grüne Kuppen mit Wald. Ihre Höhen
    // kommen aus dem Horizont der Gegend (map/skyline.js, setSkyline); ohne ihn (Titel, keine Daten) aus erfundenen
    // Kuppen. Die erfundenen bleiben schwach dabei, damit auch ein flacher Horizont lebt. Je ferner die Kette, desto
    // mehr Dunst (haze): Die fernen Berge sind bläulich aufgehellt, die mittleren Höhen ein wenig, die nahen Kuppen
    // nicht (Stylized 3D, Paket P6; bis 09.12.2026 0,12 und 0,04, da standen auch die fernen so satt wie die nahen).
    const far = humps(31, 13, 0.5, 1.1, 110, 270, 60);
    const mid = humps(47, 19, 0.35, 0.8, 55, 150, 30);
    const near = humps(59, 30, 0.2, 0.5, 12, 62, 8);
    this.gen = [far, mid, near];
    this.horizon = null; // { cur: { near, mid, far, wood, topN, topM, topF, reliefN, reliefM, reliefF } } je Richtung
    this.ziel = null; // dorthin sind die Ketten unterwegs (setSkyline), null: angekommen
    this.nearHeight = (a) => this.layerH(2, a);
    // (flach: so viel der erfundenen Höhe bleibt, wo ringsum nichts über den Horizont ragt. Nah bleibt der Waldrand)
    this.hillLayers = [
      { R: 2350, n: 720, top: [0.12, 0.28, 0.55], blau: 0.8, haze: 0.26, key: 'far', flach: 0.3, flachheit: 'reliefF', kamm: 'topF', ex: 4, base: 76, max: 420 },
      { R: 2080, n: 900, top: [0.11, 0.38, 0.32], blau: 0.4, haze: 0.12, key: 'mid', flach: 0.35, flachheit: 'reliefM', kamm: 'topM', ex: 3.5, base: 40, max: 380 },
      { R: HANG_R, n: 720, top: [0.15, 0.46, 0.1], blau: 0, haze: KETTE_DUNST.luft, woods: true, key: 'near', flach: 0.8, flachheit: 'reliefN', kamm: 'topN', ex: 3.5, base: 6, max: 330 },
    ];
    const TAU = Math.PI * 2;
    // Aufbau je Kette (fest): Stützstellen rund um den Horizont, unter den Waldkronen der nahen Kette viermal so dicht
    let verts = 0;
    for (const L of this.hillLayers) {
      const rnd = mulberry32(L.R);
      const angles = [];
      for (let i = 0; i < L.n; i++) angles.push((i / L.n) * TAU);
      const crowns = [];
      if (L.woods) {
        const fine = TAU / (L.n * 4);
        for (let a = 0.02; a < TAU - 0.3;) {
          // Kronen rundum dicht an dicht (ob dort Wald steht, sagt der Horizont der Gegend, siehe woodAt)
          const len = 0.05 + rnd() * 0.16;
          let b = a;
          while (b < a + len) {
            const r = 11 + rnd() * 8;
            crowns.push({ a: b, r, k: 0.9 + rnd() * 0.2, gen: false });
            b += (r * (1.1 + rnd() * 0.5)) / L.R;
          }
          // ohne Horizont der Gegend: nur jede zweite Gruppe (wie früher)
          const on = rnd() < 0.5;
          for (const c of crowns) if (c.gen === false && c.a >= a) c.gen = on;
          for (let f = Math.ceil((a - 0.016) / fine) * fine; f < b + 0.016; f += fine) angles.push(f);
          a += len + 0.03 + rnd() * 0.12;
        }
        angles.sort((p, q) => p - q);
      }
      angles.push(TAU);
      const A = [];
      let last = -1;
      for (const a of angles) {
        if (a - last < 1e-5) continue;
        last = a;
        A.push(a);
      }
      L.angles = A;
      // Die dichten Stützstellen braucht nur der Kronensaum. Die Flanke darunter kommt mit den gleichmäßigen aus: Vier
      // Pixel breite Dreiecke lassen die Grafikkarte jeden Bildpunkt am Rand doppelt rechnen (gemessen am Laptop)
      L.grob = A.map((a) => Math.abs((a / TAU) * L.n - Math.round((a / TAU) * L.n)) < 1e-3);
      L.crowns = crowns;
      // Gipfel des Hochgebirges: Spitzen und Scharten auf festen Stützstellen, damit sie scharf bleiben
      const [eng, weit] = HANG_KETTE[L.key].gipfel;
      const fest = (a) => (Math.round((a / TAU) * L.n) / L.n) * TAU;
      L.spitzen = [];
      for (let a = 0; TAU - a > (1.5 * eng) / L.R;) {
        const b = TAU - a < (2 * weit) / L.R ? TAU : fest(a + (eng + rnd() * (weit - eng)) / L.R);
        L.spitzen.push({ a, b, m: fest(a + (b - a) * (0.28 + 0.44 * rnd())), hoch: (0.35 + 0.65 * rnd()) * Math.min(1, ((b - a) * L.R) / 190) });
        a = b;
      }
      L.rows = L.woods ? 5 : 4;
      L.v0 = verts;
      verts += A.length * L.rows;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(verts * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aHaze', new THREE.BufferAttribute(new Float32Array(verts), 1));
    geo.setAttribute('aY0', new THREE.BufferAttribute(new Float32Array(verts), 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aCol0', new THREE.BufferAttribute(new Float32Array(verts * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aHaze0', new THREE.BufferAttribute(new Float32Array(verts), 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aLand', new THREE.BufferAttribute(new Float32Array(verts * 4), 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aLand0', new THREE.BufferAttribute(new Float32Array(verts * 4), 4).setUsage(THREE.DynamicDrawUsage));
    const hang = new Float32Array(verts * 4);
    const idx = [];
    // von nah nach fern (SKY_ORDER), je Kette erst die Flanke, dann der Kronensaum: Er reicht ein Stück hinter ihre Kante
    for (const L of [...this.hillLayers].reverse()) {
      const { mal, gruen } = HANG_KETTE[L.key];
      L.angles.forEach((a, k) => {
        // Bogen von 0 bis mal · UMFANG: ganze Runden, das Muster schließt sich; die Höhe im selben Maß
        for (let r = 0; r < L.rows; r++) hang.set([(a / TAU) * UMFANG * mal, 1 + this.gipfel(L, a), gruen, (HANG_R * mal) / L.R], (L.v0 + k * L.rows + r) * 4);
      });
      const feld = (k0, k1, r) => {
        const p = L.v0 + k0 * L.rows + r;
        const q = L.v0 + k1 * L.rows + r;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      };
      for (let k = 1, k0 = 0; k < L.angles.length; k++) {
        if (!L.grob[k]) continue;
        for (let r = 0; r < 2; r++) feld(k0, k, r);
        k0 = k;
      }
      for (let k = 1; k < L.angles.length; k++) for (let r = 2; r < L.rows - 1; r++) feld(k - 1, k, r);
    }
    geo.setIndex(idx);
    geo.setAttribute('aHang', new THREE.BufferAttribute(hang, 4));
    this.ridgeGeo = geo;
    this.fillRidges();
    this.fernRing();
    const mesh = new THREE.Mesh(geo, this.hillBlendMat);
    mesh.frustumCulled = false;
    mesh.renderOrder = SKY_ORDER.ridges;
    group.add(mesh);
    // Ferndetails (Dörfer, Turm, Windräder) als eigenes Netz: sie stehen auf der nahen Kette und rücken mit ihr
    const det = this.buildFarDetails(group, 1800);
    const P = det.attributes.position;
    // Stellen, an denen etwas steht (Winkel auf 2 mrad, das sind gut 3 m): Höhe und Größe zählen je Stelle einmal, nicht
    // für jeden der rund 5000 Punkte
    this.detStellen = [];
    this.detStelle = new Uint16Array(P.count);
    this.detBase = new Float32Array(P.count); // Höhe über der Kette
    const nummer = new Map();
    for (let i = 0; i < P.count; i++) {
      const k = Math.round(Math.atan2(P.getX(i), -P.getZ(i)) / 0.002);
      if (!nummer.has(k)) {
        nummer.set(k, this.detStellen.length);
        this.detStellen.push({ a: k * 0.002, dorf: DOERFER.some((d) => Math.cos(k * 0.002 - d) > 0.99), fuss: 0, kamm: 0, mass: 1 });
      }
      this.detStelle[i] = nummer.get(k);
      this.detBase[i] = P.getY(i) - this.nearHeight(k * 0.002);
    }
    P.setUsage(THREE.DynamicDrawUsage);
    // Farben und Dunst der Ferndetails ändern sich nie: die alte Form teilt sie (ein Puffer auf der Grafikkarte)
    det.setAttribute('aY0', new THREE.BufferAttribute(new Float32Array(P.count), 1).setUsage(THREE.DynamicDrawUsage));
    det.setAttribute('aCol0', det.attributes.color);
    det.setAttribute('aHaze0', det.attributes.aHaze);
    const dm = new THREE.Mesh(det, this.hillBlendMat);
    dm.frustumCulled = false;
    dm.renderOrder = SKY_ORDER.details;
    group.add(dm);
    this.detGeo = det;
    return group;
  }

  /** Höhe der Kette i (0 fern, 1 mittel, 2 nah) bei Winkel a (Peilung im Kartenrahmen). */
  layerH(i, a) {
    const L = this.hillLayers[i];
    const g = this.gen[i](a);
    const H = this.horizon;
    if (!H) return g;
    // Erhebungswinkel der Gegend (überhöht, wie aus der Ferne gesehen) auf den Radius der Kette, dazu ein Hauch der
    // erfundenen Kuppen
    const e = ringAt(H.cur[L.key], a);
    const real = e > 0 ? L.R * Math.tan(Math.min(1.2, e * L.ex)) : 0;
    // Die erfundene Höhe schrumpft, wo das Land flach ist (reliefAt)
    const h = (L.base + (g - L.base) * 0.34) * lerp(L.flach, 1, ringAt(H.cur[L.flachheit], a)) + real;
    // Hohe Berge werden zum Höchstmaß hin gestaucht, nicht abgeschnitten: gekappt stand vor den Alpen und im Kinzigtal
    // eine Mauer mit waagerechter Oberkante, jetzt bleibt jeder Gipfel ein Gipfel
    const k = 0.45 * L.max;
    const sanft = h <= k ? h : k + ((L.max - k) * (h - k)) / (h + L.max - 2 * k);
    // im Hochgebirge Spitzen und Scharten statt runder Kuppen
    const fels = this.felsAt(L, a);
    return fels > 0 ? sanft * (1 + fels * (0.36 * this.zacke(L, a) - 0.14)) : sanft;
  }

  /** Schnee auf Bergen der Höhe h (m) in der Gegend: 0 … 1. */
  schneeAuf(h) {
    const { grenze, grad } = this.horizon;
    return Math.max(clamp((h - grenze) / 900, 0, 1), grad ? smoothstep(1, -5, grad(h)) : 0);
  }

  /** Fels auf der Kette L bei a (0..1): ab 1700 m über dem Meer, ab 2300 m ganz. */
  felsAt(L, a) {
    return this.horizon ? clamp((ringAt(this.horizon.cur[L.kamm], a) - 1700) / 600, 0, 1) : 0;
  }

  /** Gipfelmaß bei a: zählt die Berge der Kette L rundum, jede Spitze liegt bei ,5, jede Scharte auf der ganzen Zahl. */
  gipfel(L, a) {
    const S = L.spitzen;
    if (a >= Math.PI * 2) return S.length;
    const w = a < 0 ? a + Math.PI * 2 : a;
    let i = 0;
    for (let j = S.length; j - i > 1;) {
      const k = (i + j) >> 1;
      if (S[k].a <= w) i = k;
      else j = k;
    }
    const { a: von, b: bis, m } = S[i];
    return i + (w < m ? (0.5 * (w - von)) / (m - von) : 0.5 + (0.5 * (w - m)) / (bis - m));
  }

  /** Wie hoch der Berg bei a über seinen Scharten steht (0 … 1). */
  zacke(L, a) {
    const w = this.gipfel(L, a) % L.spitzen.length;
    const i = Math.floor(w);
    return L.spitzen[i].hoch * (1 - Math.abs(2 * (w - i) - 1));
  }

  /** Wald auf der nahen Kette bei a (0..1). */
  woodAt(a) {
    return this.horizon ? clamp((ringAt(this.horizon.cur.wood, a) - 0.22) / 0.3, 0, 1) : -1;
  }

  /**
   * Ton der Kette L: grüne Hügel (L.top) so satt oder trocken wie der Boden der Gegend (xxl/bodenfarbe.js), kahle in der
   * Farbe ihrer Erde. Je ferner die Kette, desto mehr davon schluckt das Blau der Luft (L.blau).
   */
  kettenTon(L) {
    const B = this.horizon && this.horizon.boden;
    if (!B) return L.top;
    return L.top.map((v, i) => {
      const gras = v * lerp(B.farbe[i] / B.wiese[i], 1, L.blau);
      const erde = lerp(B.farbe[i], FERNBLAU[i], L.blau);
      return lerp(erde, gras, B.gruen);
    });
  }

  /** Lage, Farbe, Dunst und Bewuchs der drei Ketten (oder nur der Ketten li0 … li1 − 1) aus den Höhen von layerH. */
  fillRidges(li0 = 0, li1 = this.hillLayers.length) {
    const at = this.ridgeGeo.attributes;
    const G = { P: at.position.array, C: at.color.array, Hz: at.aHaze.array, Ld: at.aLand.array };
    const woodLow = [0.03, 0.115, 0.04];
    const woodTop = [0.115, 0.29, 0.065];
    const H = this.horizon;
    // (ohne neue Arrays und Funktionen je Punkt, ridgePoint schreibt – Gemini-Prüfauftrag 29.11.2026)
    for (let li = li0; li < li1; li++) {
      const L = this.hillLayers[li];
      const top = this.kettenTon(L);
      let ci = 0;
      let v = L.v0;
      for (let k = 0; k < L.angles.length; k++) {
        const a = L.angles[k];
        const x = Math.sin(a) * L.R;
        const z = -Math.cos(a) * L.R;
        const h = this.layerH(li, a);
        // Was dort wächst, nach den Daten der Gegend: Wald, im Hochgebirge Fels und Schnee
        const wald = H ? ringAt(H.cur.wood, a) : 0.5;
        const fels = this.felsAt(L, a);
        const schnee = H ? this.schneeAuf(ringAt(H.cur[L.kamm], a)) : 0;
        let tree = 0;
        let shade = 1;
        if (L.woods) {
          const w = this.woodAt(a);
          const cr = L.crowns;
          while (ci < cr.length - 1 && cr[ci].a + cr[ci].r / L.R < a) ci++;
          for (let i = Math.max(0, ci - 1); i < Math.min(cr.length, ci + 3); i++) {
            const scale = w < 0 ? (cr[i].gen ? 1 : 0) : w * Math.max(0, 1 - 3 * fels);
            if (scale <= 0.02) continue;
            const d = (a - cr[i].a) * L.R;
            const r = cr[i].r * (0.6 + 0.4 * scale);
            const t = Math.abs(d) < r ? Math.sqrt(r * r - d * d) * 0.85 + r * 0.25 : 0;
            if (t > tree) {
              tree = t;
              shade = cr[i].k;
            }
          }
        }
        // leichte Farbwechsel entlang der Kette (Wiesen, Felder); rundum periodisch, sonst gäbe es voraus eine Naht
        const vv = 0.92 + 0.08 * (0.5 * Math.sin(3 * a + L.R) + 0.3 * Math.sin(7 * a + 0.4) + 0.2 * Math.sin(13 * a + 2.1));
        const t0 = top[0] * vv;
        const t1 = top[1] * vv;
        const t2 = top[2] * vv;
        if (L.grob[k]) {
          v = ridgePoint(G, v, x, z, -70, t0, t1, t2, 1, wald, fels, schnee, 0);
          v = ridgePoint(G, v, x, z, 0, t0, t1, t2, L.haze, wald, fels, schnee, 0);
        } else v += 2; // hier gibt es nur den Kronensaum (siehe L.grob)
        if (L.woods) {
          // Zwischen den Stützstellen der Flanke reicht der Kronensaum ein Stück unter ihre Kante: So bleibt kein Spalt
          const y = Math.max(0.5 * h, h - 6) - (L.grob[k] ? 0 : Math.min(1.5, 0.2 * h));
          v = ridgePoint(G, v, x, z, y, t0, t1, t2, L.haze, wald, fels, schnee, y / h);
          if (tree > 0) {
            // Wald auf dem Kamm: 3 statt höchstens 1, damit die Bäume des Hangs (hang.js) bis an die Kronen reichen
            v = ridgePoint(G, v, x, z, h + tree * 0.45, woodLow[0] * shade, woodLow[1] * shade, woodLow[2] * shade, L.haze, 3, fels, schnee, 1);
            v = ridgePoint(G, v, x, z, h + tree, woodTop[0] * shade, woodTop[1] * shade, woodTop[2] * shade, L.haze, 3, fels, schnee, 1);
          } else {
            v = ridgePoint(G, v, x, z, h, t0, t1, t2, L.haze, wald, fels, schnee, 1);
            v = ridgePoint(G, v, x, z, h, t0, t1, t2, L.haze, wald, fels, schnee, 1);
          }
        } else {
          // weiches Relief für die fernen Ketten: die Flanke zur Sonne hin heller, die abgewandte dunkler (Steigung
          // längs der Kette gegen die Sonnenrichtung), knapp unter dem Kamm etwas tiefer im Ton, der Kamm selbst mit
          // einem hellen Saum – so liest sich jede Kuppe als Form statt als flacher Schleier
          const g = (this.layerH(li, a + 0.002) - this.layerH(li, a - 0.002)) / (0.004 * L.R);
          const along = Math.cos(a) * this.sunDirMap.x + Math.sin(a) * this.sunDirMap.z;
          const lit = clamp(1 - (0.95 * g * along) / this.sunDirMap.y, 0.7, 1.3);
          const k1 = 0.95 * lerp(1, lit, 0.6);
          v = ridgePoint(G, v, x, z, 0.72 * h, Math.min(1, t0 * k1), Math.min(1, t1 * k1), Math.min(1, t2 * k1), L.haze, wald, fels, schnee, 0.72);
          const k2 = 1.04 * lit;
          v = ridgePoint(G, v, x, z, h, Math.min(1, t0 * k2), Math.min(1, t1 * k2), Math.min(1, t2 * k2), L.haze, wald, fels, schnee, 1);
        }
      }
    }
    for (const k of ['position', 'color', 'aHaze', 'aLand']) at[k].needsUpdate = true;
  }

  /**
   * Horizont der Gegend setzen (map/skyline.js skyline): die Ketten wachsen in die neue Form, im Blick nach vorn ganz langsam
   * (KETTEN_TEMPO). null: zurück zu den erfundenen Kuppen; snap: sofort (neue Fahrt); rasch: in gut 4 s überall (auf der
   * Überfahrt, da fliegt die Karte vorbei). boden: Farbe des Bodens dort, { farbe, gruen, wiese }
   * (xxl/bodenfarbe.js); ohne sie bleiben die Hügel grün.
   */
  setSkyline(sk, snap = false, boden = null, rasch = false) {
    if (!sk) {
      this.ziel = null;
      if (this.horizon) {
        this.horizon = null;
        this.refreshHills();
      }
      return;
    }
    // cur: der Horizont, aus dem die Ketten gebaut sind (das Ziel; dorthin blendet stepHorizon)
    const cur = {};
    for (const k of ['near', 'mid', 'far', 'wood']) cur[k] = Float32Array.from(sk[k]);
    // Fels setzt nicht mit einer Kante ein: über gut 10° laufen Wald und Wiesen zum Massiv hin aus
    for (const k of ['topN', 'topM', 'topF']) cur[k] = geglaettet(sk[k], Math.round(sk[k].length / 60));
    // (je Kette ein eigener Ring: Auf dem Weg zum Ziel geht jede ihr eigenes Tempo)
    const relief = reliefVon(sk);
    for (const L of this.hillLayers) cur[L.flachheit] = relief;
    const first = !this.horizon || snap || this.horizon.cur.near.length !== sk.near.length;
    const neu = { cur, rasch, boden, ...bergklima(sk, boden && boden.tag), wind: windVon(sk, boden && boden.gegend), europa: !boden || !FERNE_LAENDER.has(boden.gegend), reben: !!boden && WEINBAU.has(boden.gegend) };
    if (first) {
      this.ziel = null;
      this.horizon = neu;
      this.refreshHills();
      return;
    }
    this.ziel = neu;
    // (ist gerade ein Stück unterwegs, geht es danach von dort zum neuen Ziel, siehe stepHorizon)
    const B = this.hillBlend;
    if (B.job < 0 && !B.moving) B.job = 0;
  }

  /** Wie weit die Himmelsrichtung a aus dem Blick nach vorn ist: 0 voraus … 1 neben und hinter dem Wagen (KETTEN_TEMPO). */
  neben(a) {
    const voraus = this.mirror ? this.psi : -(this.psi || 0);
    const [von, bis] = KETTEN_TEMPO.vorn;
    return smoothstep(von, bis, (Math.acos(clamp(Math.cos(a - voraus), -1, 1)) * 180) / Math.PI);
  }

  /**
   * Das nächste Stück des Wegs zum Ziel für die Kette li: In jeder Richtung so weit, wie KETTEN_TEMPO dort in einem Stück
   * erlaubt. Alles, was ihre Form in dieser Richtung bestimmt, geht denselben Anteil des Wegs. Gibt zurück, ob sie ankommt.
   */
  naeher(li, neu) {
    const Z = this.ziel;
    const alt = this.horizon;
    const L = this.hillLayers[li];
    const namen = [L.key, L.kamm, L.flachheit];
    if (L.woods) namen.push('wood');
    const n = Z.cur[L.key].length;
    for (const k of namen) neu.cur[k] = Float32Array.from(Z.cur[k]); // (bis zum Ziel genau dessen Werte)
    if (Z.rasch) return true;
    const T = KETTEN_TEMPO;
    const meter = (T.dauer * L.R * Math.PI) / 180; // je Grad und Sekunde
    let da = true;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const h0 = this.layerH(li, a);
      const frei = this.neben(a);
      const darf = (h) => meter * lerp(h < h0 ? T.sinkt : T.waechst, T.frei, frei);
      // wie weit es beim Anteil t des Wegs geht, gemessen an dem, was erlaubt ist (1: genau so viel)
      const schritt = (t) => {
        for (const k of namen) neu.cur[k][i] = lerp(alt.cur[k][i], Z.cur[k][i], t);
        this.horizon = neu;
        const h = this.layerH(li, a);
        this.horizon = alt;
        return Math.abs(h - h0) / darf(h);
      };
      let dz = schritt(1);
      if (dz <= 1) continue;
      da = false;
      // Die Höhe folgt den Daten nicht geradlinig (layerH staucht hohe Berge): den Anteil dazwischen eingrenzen
      let t = 0;
      let dt = 0;
      let zu = 1;
      for (let k = 0; k < 12 && dt < 0.9; k++) {
        // (abwechselnd geschätzt und halbiert: Die Schätzung allein kann vor dem Ziel stehen bleiben)
        const m = t + (zu - t) * (k % 2 ? 0.5 : clamp((0.97 - dt) / (dz - dt), 0.02, 0.98));
        const d = schritt(m);
        if (d > 1) [zu, dz] = [m, d];
        else [t, dt] = [m, d];
      }
      schritt(t);
    }
    return da;
  }

  /**
   * Ketten und Ferndetails neu aus den Höhen (nach jeder Änderung des Horizonts). blend: von dem, was gerade zu sehen
   * ist, weich in die neue Form überblenden; die neue Form rechnet stepHorizon dann in Raten (eine Kette je Bild, gut
   * 2 ms statt fast 6 ms am Stück), solange steht die alte. Sonst sofort.
   */
  refreshHills(blend = false) {
    const B = this.hillBlend;
    this.rebenAlt = this.hillBlendMat.uniforms.uReben.value;
    if (blend) {
      this.holdHills();
      this.fernAlt = fern.value.slice(0, 2 * FERN.n);
      B.t = 0;
      B.s = 0;
      B.moving = false;
      this.mixHills();
      return;
    }
    B.job = -1;
    this.fillRidges();
    this.placeDetails();
    this.fernRing();
    B.t = 0;
    B.s = 1;
    B.moving = false;
    this.mixHills();
  }

  /**
   * Fuß der Ferndetails bei a: auf dem Kamm der nahen Kette; Dörfer vor hohen Hängen unten am Hang, sonst thronten sie
   * auf den Bergen.
   */
  detailFuss(a, dorf) {
    const h = this.nearHeight(a);
    return dorf && h > 70 ? 70 + (h - 70) * 0.2 : h;
  }

  /**
   * Größe von Dörfern, Windrädern und Aussichtsturm bei a (1 … 0): auf Fels baut niemand, zum Hochgebirge hin schrumpfen sie
   * weg. Windräder nur so viele, wie es in der Gegend gibt, Dörfer mit Kirchturm nur, wo es solche gibt.
   */
  detailMass(a, dorf = false) {
    const H = this.horizon;
    if (dorf) return !H || H.europa ? 1 : 0;
    if (H && windpark(a) >= Math.ceil(WINDPARKS.length * H.wind - 0.1)) return 0;
    return clamp(1 - 4 * this.felsAt(this.hillLayers[2], a), 0, 1);
  }

  /**
   * Ferndetails und Windräder auf die (neue) nahe Kette setzen. langsam: Ihre Größe geht nur so weit zum Ziel, wie es
   * KETTEN_TEMPO in einem Stück erlaubt (detDa: alle sind dort), der Fuß bleibt dabei immer auf der Kette. Ganz klein
   * liegen sie unter dem Horizont. Dorthin und zurück kommen sie ohne Überblenden, solange nichts von ihnen zu sehen ist.
   */
  placeDetails(langsam = false) {
    const [vorn, seite] = KETTEN_TEMPO.groesse;
    this.detDa = true;
    const groesse = (alt, a, dorf) => {
      const ziel = this.detailMass(a, dorf);
      if (!langsam) return ziel;
      const darf = KETTEN_TEMPO.dauer / lerp(vorn, seite, this.neben(a));
      if (Math.abs(ziel - alt) <= darf + 1e-6) return ziel;
      this.detDa = false;
      return alt + Math.sign(ziel - alt) * darf;
    };
    for (const d of this.detStellen) {
      const mass = groesse(d.mass, d.a, d.dorf);
      const kamm = this.detailFuss(d.a, d.dorf);
      // Fuß der alten Form, wo er nicht bleibt, wie er ist: was es noch nicht gibt, beginnt auf der Kette
      d.vorher = d.mass === 0 ? (mass === 0 ? -60 : d.kamm) : NaN;
      // Was gerade verschwindet, bleibt dabei auf der Kette stehen. Unter den Horizont kommt es erst mit dem nächsten Stück
      const geht = langsam && mass === 0 && d.mass > 0;
      if (geht) this.detDa = false;
      d.mass = mass;
      d.kamm = kamm;
      d.fuss = mass === 0 && !geht ? -60 : kamm;
    }
    const P = this.detGeo.attributes.position;
    const Y0 = this.detGeo.attributes.aY0;
    for (let i = 0; i < P.count; i++) {
      const d = this.detStellen[this.detStelle[i]];
      P.setY(i, d.fuss + this.detBase[i] * d.mass);
      if (!Number.isNaN(d.vorher)) Y0.setX(i, d.vorher); // (aY0 hat einen Wert je Punkt: setY träfe den Nachbarn)
    }
    P.needsUpdate = true;
    Y0.needsUpdate = true;
    for (const r of this.rotorSpots) {
      r.k1 = groesse(r.k, r.a, false);
      r.y1 = this.detailFuss(r.a, false) + (r.hub - 2) * r.k1;
    }
  }

  /** Die gerade sichtbare Form (Überblendung beim Stand s) als alte Form festhalten. */
  holdHills() {
    const s = this.hillBlend.s;
    const mixTo = (from, to, stride = 1, off = 0) => {
      const A = from.array;
      const T = to.array;
      if (s >= 1) for (let i = 0; i < A.length; i++) A[i] = T[i * stride + off];
      else for (let i = 0; i < A.length; i++) A[i] += (T[i * stride + off] - A[i]) * s;
      from.needsUpdate = true;
    };
    for (const geo of [this.ridgeGeo, this.detGeo]) mixTo(geo.attributes.aY0, geo.attributes.position, 3, 1);
    // (Farben und Dunst der Ferndetails stehen fest, ihre alte Form teilt die Puffer)
    mixTo(this.ridgeGeo.attributes.aCol0, this.ridgeGeo.attributes.color);
    mixTo(this.ridgeGeo.attributes.aHaze0, this.ridgeGeo.attributes.aHaze);
    mixTo(this.ridgeGeo.attributes.aLand0, this.ridgeGeo.attributes.aLand);
    for (const r of this.rotorSpots) {
      r.y0 = r.pos.y;
      r.k0 = r.k;
    }
  }

  /** Stand der Überblendung an die Grafikkarte und an die Rotoren der Windräder (die als Instanzen mitwandern). */
  mixHills() {
    const s = this.hillBlend.s;
    this.hillBlendMat.uniforms.uMix.value = s;
    // Weinberge an den Hängen (hang.js): kommen und gehen mit der Form
    const reben = this.horizon && this.horizon.reben ? 1 : 0;
    this.hillBlendMat.uniforms.uReben.value = s >= 1 ? reben : this.rebenAlt + (reben - this.rebenAlt) * s;
    for (const r of this.rotorSpots) {
      r.pos.y = s >= 1 ? r.y1 : r.y0 + (r.y1 - r.y0) * s;
      r.k = s >= 1 ? r.k1 : r.k0 + (r.k1 - r.k0) * s;
    }
  }

  /**
   * Den Horizont zum Ziel führen (je Bild), Stück für Stück: Die CPU rechnet die Form am Ende des nächsten Stücks in Raten
   * (job: je Bild ein Schritt von naeher, dann eine Kette, dann Ferndetails und Windräder), danach blendet die Grafikkarte
   * dorthin. Sind die Ketten da und nur die Ferndetails noch nicht, entfällt der Anfang der Raten. Geblendet wird
   * gleichmäßig über KETTEN_TEMPO.dauer. Auf der Überfahrt (rasch) fällt der Abstand mit e^(−1,6 t), nach gut 4 s ist die
   * neue Form da. Am Ziel rechnet keiner mehr.
   */
  stepHorizon(dt) {
    const B = this.hillBlend;
    const n = this.hillLayers.length;
    const unsichtbar = this.hills?.visible === false; // (im Regen)
    if (B.job >= 0) {
      if (B.job === 0) {
        B.ziel = this.ziel;
        B.neu = { ...this.ziel, cur: {} };
        B.da = true;
      }
      if (B.job < n && B.ziel !== this.ziel) B.job = 0; // ein neues Ziel, bevor das Stück feststand
      else if (B.job < n) {
        B.da = this.naeher(B.job, B.neu) && B.da;
        if (++B.job === n) {
          this.horizon = B.neu;
          this.refreshHills(true);
          if (B.da) this.ziel = null;
        }
      } else if (B.job < 2 * n) {
        this.fillRidges(B.job - n, B.job - n + 1);
        B.job++;
      } else {
        this.placeDetails(!this.horizon.rasch && !unsichtbar);
        this.fernRing();
        B.job = -1;
        B.moving = true;
      }
      return;
    }
    if (!B.moving) return;
    B.t += dt;
    B.s = this.horizon.rasch ? 1 - Math.exp(-B.t * 1.6) : B.t / KETTEN_TEMPO.dauer;
    // Rest unter einem Tausendstel des Wegs: bei 330 m Höhenunterschied auf 1,8 km Entfernung weniger als ein Pixel
    if (B.s > 0.999) {
      B.s = 1;
      B.moving = false;
      if (this.ziel) B.job = 0;
      else if (!this.detDa) {
        this.mixHills();
        this.refreshHills(true);
        B.job = 2 * n;
        return;
      }
    }
    this.mixHills();
  }

  /**
   * Ferndetails auf der nahen Hügelkette (Radius R): drei Dörfchen mit Kirchturm, ein Aussichtsturm und vier
   * Gruppen Windräder, deren Rotoren sich drehen. Alles pummelig und groß genug, um als Schattenriss zu wirken.
   * Gibt die Geometrie der stehenden Teile zurück; die Rotoren kommen als Instanzen in die Gruppe.
   */
  buildFarDetails(group, R) {
    const parts = [];
    const put = (list, a, dy = 0, r = R) => parts.push(move(list, { at: [Math.sin(a) * r, this.nearHeight(a) + dy, -Math.cos(a) * r], rot: [0, -a, 0] }));
    // ein Fenster: Farbe weit über 1 (HILL_FRAG erkennt es daran)
    const fenster = (at) => {
      const g = box(2.6, 2.6, 0.5, { at });
      g.attributes.color.array.fill(9);
      return g;
    };
    // Der Schnee gehört nur auf die Oberseiten. Baumkronen bleiben auch
    // unter einer geschlossenen Decke dunkler als ein Hausdach.
    const beschneit = (g, baum = false) => {
      const n = g.attributes.normal;
      const a = new THREE.BufferAttribute(new Float32Array(4 * n.count), 4);
      for (let i = 0; i < n.count; i++) {
        const y = Math.max(0, n.getY(i));
        a.setXYZW(i, baum ? .48 + .45 * y : Math.min(1, y * 1.65), 0, baum ? .34 + .53 * y : .94, baum ? 1 : 0);
      }
      return g.setAttribute('aHang', a);
    };
    const house = (w, h, d, wall, roof) => [
      box(w, h, d, { col: wall, ao: 0.2 }),
      beschneit(prism([[-w * 0.56, h], [w * 0.56, h], [0, h + w * 0.55]], d * 1.08, { col: roof, ao: 0 })),
    ];
    const village = (a0, seed, tower) => {
      const rnd = mulberry32(seed);
      const walls = PAL.wall;
      const roofs = PAL.roof;
      for (let i = 0; i < 9; i++) {
        const a = a0 + (i - 4) * 0.0125 + (rnd() - 0.5) * 0.006;
        const w = 17 + rnd() * 9;
        const h = 11 + rnd() * 7;
        const haus = house(w, h, 16, walls[Math.floor(rnd() * walls.length)], roofs[Math.floor(rnd() * 3)]);
        const quer = rnd() < 0.4;
        const r = R - 6 - rnd() * 18;
        put(move(haus, { rot: [0, quer ? Math.PI / 2 : 0, 0] }), a, -3, r);
        ohneWurf(() => put([-1, 1].map((k) => fenster([k * (quer ? 4 : w * 0.24), h * 0.45, (quer ? w : 16) / 2])), a, -3, r));
      }
      // Kirche: Schiff, Turm mit Helm (Zwiebel oder Spitze)
      const church = [
        ...move(house(20, 20, 34, PAL.wall[6], PAL.roof[1]), { rot: [0, Math.PI / 2, 0], at: [14, 0, 0] }),
        box(15, 44, 15, { at: [-10, 0, 0], col: PAL.wall[6], ao: 0.2 }),
        ...(tower === 'zwiebel'
          ? [beschneit(ball(10.5, { at: [-10, 50, 0], s: [1, 1.05, 1], d: 2, col: PAL.roof[3], ao: 0.2 })), beschneit(cone(4.2, 15, { at: [-10, 58, 0], seg: 8, col: PAL.roof[3], ao: 0 }))]
          : [beschneit(cone(11.5, 30, { at: [-10, 44, 0], seg: 4, rot: [0, Math.PI / 4, 0], col: PAL.roof[3], ao: 0 }))]),
      ];
      put(church, a0 + 0.004, -3, R - 30);
      // Bäume davor: sie verdecken, wo die Häuser am Hang aufsitzen
      for (let i = 0; i < 12; i++) {
        const r = 5 + rnd() * 3.5;
        const a = a0 + (i - 5.5) * 0.0098 + (rnd() - 0.5) * 0.006;
        ohneWurf(() => put(beschneit(ball(r, { s: [1.15, 0.9, 1], d: 1, col: LAUB[i % LAUB.length], ao: 0.4 }), true), a, -3 + r * 0.35, R - 48));
      }
    };
    village(DOERFER[0], 5, 'zwiebel');
    village(DOERFER[1], 9, 'spitz');
    village(DOERFER[2], 12, 'spitz');
    // Aussichtsturm auf einer Kuppe
    put([rod(7, 5, 46, { seg: 8, col: PAL.stone, ao: 0.25 }), rod(8.5, 8.5, 6, { at: [0, 44, 0], seg: 8, caps: true, col: PAL.wall[0], ao: 0 }), beschneit(cone(10.5, 12, { at: [0, 50, 0], seg: 8, col: PAL.roof[0], ao: 0 }))], -0.52, -2);
    // Windräder: Türme hier, Rotoren als Instanzen (drehen sich)
    const mills = WINDPARKS.flat();
    const hub = 88;
    for (const a of mills) put([rod(3.2, 1.7, hub, { seg: 8, col: 0xf4f5f7, ao: 0.12 }), ball(4, { at: [0, hub, 2], s: [1, 1, 1.9], d: 1, col: 0xf4f5f7, ao: 0 })], a, -2, R - 14);
    for (const g of parts.flat()) {
      if (!g.hasAttribute('aHang')) g.setAttribute('aHang', new THREE.BufferAttribute(new Float32Array(4 * g.attributes.position.count), 4));
    }
    const details = nearFirst(hazed(fuse(parts), 0.1, this.sunDir), (x, y, z) => Math.hypot(x, z));
    details.deleteAttribute('normal');

    // Rotor: Nabe und drei schlanke Blätter (in der x-y-Ebene, dreht um z)
    const blade = [];
    for (let i = 0; i < 3; i++) {
      blade.push(move([prism([[-2.4, 3], [2.4, 3], [0.7, 44], [-0.7, 44]], 0.9, { col: 0xf7f8fa, ao: 0 })], { rot: [0, 0, (i / 3) * Math.PI * 2] }));
    }
    blade.push(ball(3.4, { d: 1, s: [1, 1, 1.3], col: 0xf7f8fa, ao: 0 }));
    // (+z zeigt zum Auge)
    this.rotors = new THREE.InstancedMesh(nearFirst(hazed(fuse(blade), 0.1, this.sunDir), (x, y, z) => -z), this.hillMat, mills.length);
    this.rotors.frustumCulled = false;
    this.rotors.renderOrder = SKY_ORDER.rotors;
    this.rotorSpots = mills.map((a, i) => ({
      a,
      hub,
      pos: new THREE.Vector3(Math.sin(a) * (R - 22), this.nearHeight(a) - 2 + hub, -Math.cos(a) * (R - 22)),
      y0: this.nearHeight(a) - 2 + hub,
      y1: this.nearHeight(a) - 2 + hub,
      k: 1, // Größe (detailMass), alt und neu wie die Höhe
      k0: 1,
      k1: 1,
      yaw: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a),
      phase: i * 1.7,
      speed: 0.9 + (i % 3) * 0.12,
    }));
    this.spinRotors(0);
    group.add(this.rotors);
    return details;
  }

  spinRotors(t) {
    for (let i = 0; i < this.rotorSpots.length; i++) {
      const r = this.rotorSpots[i];
      _s.setScalar(r.k);
      _q.copy(r.yaw).multiply(_q2.setFromAxisAngle(AXIS_Z, t * r.speed + r.phase));
      this.rotors.setMatrixAt(i, _m4.compose(r.pos, _q, _s));
    }
    this.rotors.instanceMatrix.needsUpdate = true;
  }

  updateEnv() {
    // Ohne Farbpuffer in Gleitkomma kann PMREMGenerator nicht backen (seine Ziele sind halbe Gleitkommazahlen): Dann
    // bleibt die Welt ohne Umgebungsbild – Lack und Glas spiegeln nichts, wie mit dem leeren Bild, das sonst entstünde,
    // nur ohne die vergeblichen Durchgänge (farbpuffer.js; Audit 9, Befund BR6, 16.12.2026)
    if (!FARBPUFFER.halb) {
      this.lastEnvOvercast = this.overcast;
      return;
    }
    if (this.envTarget) this.envTarget.dispose();
    this.envTarget = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 100);
    this.scene.environment = this.envTarget.texture;
    this.lastEnvOvercast = this.overcast;
    if (this.onEnv) this.onEnv(this.envTarget.texture);
  }

  /**
   * Achsen eines Schattenbilds, dessen Kasten genau in Fahrtrichtung läge („oben“ = Fahrtrichtung im Bild): nur der
   * Anfang. Beide Karten rastet placeShadow im Rahmen der Sonne ein (shU/shV, farU/farV).
   */
  shadowAxes() {
    this.eU.crossVectors(FORWARD, this.sunDir).normalize();
    this.eV.crossVectors(this.sunDir, this.eU);
  }

  /**
   * Kamm und Bewuchs der Ketten je Richtung für das, was weit weg davor steht (FERN): aus der fertigen Form der Ketten,
   * als neues Ziel; alt bleibt, was gerade zu sehen ist (hillBlend blendet).
   */
  fernRing() {
    const P = this.ridgeGeo.attributes.position.array;
    const n = FERN.n;
    const neu = new Float32Array(2 * n);
    for (const L of this.hillLayers) {
      const sum = new Float32Array(n);
      const zahl = new Float32Array(n);
      for (let k = 0; k < L.angles.length; k++) {
        const i = Math.round((L.angles[k] / (Math.PI * 2)) * n) % n;
        sum[i] += P[(L.v0 + k * L.rows + L.rows - 1) * 3 + 1];
        zahl[i]++;
      }
      // (eine fernere Kette erscheint so hoch wie eine nahe, die im selben Maß niedriger ist)
      for (let i = 0; i < n; i++) neu[2 * i] = Math.max(neu[2 * i], ((sum[i] / zahl[i]) * HANG_R) / L.R);
    }
    const H = this.horizon;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const fels = this.felsAt(this.hillLayers[2], a);
      // so viel des Hangs deckt der Wald in seiner Mitte (hang.js bewuchs; die Karte streut dort um ein Halbes)
      const wald = clamp((0.36 * (H ? ringAt(H.cur.wood, a) : 0.5) + 0.02) / 0.3, 0, 1);
      neu[2 * i + 1] = fels > 0.02 ? 1 + fels : wald;
    }
    this.fernZiel = neu;
    // Mittel über die Felder und Wiesen (hang.js flur), Kronen und Schatten im Wald, Stein mit etwas Schnee
    const B = H && H.boden;
    const gruen = B ? B.gruen : 1;
    const ton = this.kettenTon(this.hillLayers[2]);
    this.fernFarben = [ton.map((v, i) => v * lerp(1, [1.1, 0.74, 0.48][i], 0.3 + 0.7 * gruen)), [0.043, 0.155, 0.048], [0.46, 0.49, 0.56]];
  }

  /** Werte für das, was weit weg vor den Ketten steht (FERN), für dieses Bild. */
  stelleFern(hillY, fogFar) {
    const F = fern.value;
    const Z = this.fernZiel;
    const s = this.hillBlend.s;
    if (s >= 1 || !this.fernAlt) F.set(Z);
    else for (let i = 0; i < Z.length; i++) F[i] = lerp(this.fernAlt[i], Z[i], s);
    const o = this.overcast;
    // (bei Regen stecken auch die Ketten im Grau)
    F.set([this.hills.visible ? clamp(1 - 2 * o, 0, 1) : 0, fogFar, hillY, this.mirror ? -1 : 1, Math.cos(this.psi), Math.sin(this.psi)], 2 * FERN.n);
    // Abends und nachts wie die Ketten (HILL_FRAG), unter Schnee hell
    const { x: night, y: gold } = this.uniforms.uTimeSky.value;
    const decke = this.hillBlendMat.uniforms.uDecke.value;
    this.fernFarben.forEach((farbe, k) => farbe.forEach((v, i) => {
      const weiss = [[0.7, 0.8, 0.95], [0.3, 0.38, 0.46], [0.75, 0.82, 0.93]][k][i];
      kette.value[4 * k + i] = lerp(v, weiss, 0.8 * decke) * lerp(1, [0.76, 0.6, 0.78][i], gold * (1 - o)) * lerp(1, [0.027, 0.056, 0.13][i], night);
    }));
  }

  /** Laubwald auf den Hügeln: laub (0 kahl … 1 belaubt) und frisch (junges Laub) am Wagen (xxl/bodenfarbe.js). */
  laubwald(laub, frisch) {
    this.hillBlendMat.uniforms.uWald.value.set(1 - laub, frisch);
  }

  /** Die drei Ketten zeigen die Gegend des Wagens. Ihr Farbwechsel braucht keine neuen Geometrien. */
  schneedecke(anteil) {
    this.hillBlendMat.uniforms.uDecke.value = anteil;
  }

  /**
   * Die Welt dreht sich: psi = Kurs des Spielers im Kartenrahmen (rad, links positiv). Kuppel, Hügel, Sonne (und mit
   * ihr Schatten und Licht am Auto) und Umgebungsbild drehen sich um −psi; in einer langen Rechtskurve wandert die
   * Sonne so links herum um das Auto (im langen Bogen der Kurvenprobe von hinten rechts nach vorn rechts).
   */
  turn(psi) {
    this.psi = psi;
    this.root.rotation.y = -psi;
    // Linksverkehr (world/spiegel.js): Die Simulation ist dort seitenverkehrt, das Bild wird zurückgespiegelt – der
    // Himmel nach der Karte (Hügel, Sonne) wird darum in der Simulation gespiegelt (psi kommt schon gespiegelt)
    this.root.scale.x = this.mirror ? -1 : 1;
    this.sunDir.copy(this.sunDirMap);
    if (this.mirror) this.sunDir.x = -this.sunDir.x;
    this.sunDir.applyAxisAngle(UP, -psi);
    (this.mondDir ??= new THREE.Vector3()).fromArray(MOND_RICHTUNG);
    if (this.mirror) this.mondDir.x = -this.mondDir.x;
    this.mondDir.applyAxisAngle(UP, -psi);
    // Das Umgebungsbild ist im Kartenrahmen gebacken (Sonne sunDirMap). Außer der Sonne ist es um die Hochachse gleich,
    // darum genügt im Linksverkehr eine andere Drehung: Die gespiegelte Sonne der Simulation erreicht es mit −psi − 2·phi
    // (phi: Richtung von sunDirMap um die Hochachse); das Bild – und das Cockpit darin – dreht mit dem Kurs der Karte,
    // dort −psi (psiBild). (Code-Audit 11 R44-D1,
    // 20.12.2026: Die Welt drehte das Umgebungsbild auch im Linksverkehr um −psi, und das Cockpit – es wird nicht
    // mitgespiegelt – nahm Sonne und Drehung der Simulation: Die Sonne spiegelte sich in Lack und Glas vorn, wo sie
    // hinten stand, und das Licht im Cockpit fiel von der anderen Seite als die Schatten draußen.)
    const phi = Math.atan2(this.sunDirMap.x, this.sunDirMap.z);
    this.envRotation.set(0, this.mirror ? -psi - 2 * phi : -psi, 0);
    this.scene.environmentRotation.copy(this.envRotation);
    const psiBild = this.mirror ? -psi : psi;
    (this.bildSonne ??= new THREE.Vector3()).copy(this.sunDirMap).applyAxisAngle(UP, -psiBild);
    (this.bildEnvRotation ??= new THREE.Euler()).set(0, -psiBild, 0);
  }

  setOvercast(v) {
    this.overcast = clamp(v, 0, 1);
  }

  /** Schneefall 0 … 1: Die Ferne verschwindet heller und näher als im Regen. */
  setSchneefall(v) {
    this.schneefall = clamp(v, 0, 1);
  }

  /** Schattenkasten passend zur Schattenkarte der Qualitätsstufe (2048: voll, 1024: 0,7). Gibt den Faktor zurück. */
  shadowBox() {
    const sh = this.sun.shadow;
    const k = sh.mapSize.x >= 2048 ? 1 : 0.7;
    if (k !== this.shadowK) {
      this.shadowK = k;
      const cam = sh.camera;
      cam.left = (-SHADOW.u * k) / 2;
      cam.right = (SHADOW.u * k) / 2;
      cam.bottom = (-SHADOW.v * k) / 2;
      cam.top = (SHADOW.v * k) / 2;
      cam.updateProjectionMatrix();
      // dreieinhalb Texel längs (der längeren Seite): „hoch“ 30 cm, „mittel“ 42 cm, mal (1 − cos) des Lichteinfalls
      sh.normalBias = (3.5 * SHADOW.v * k) / sh.mapSize.x;
    }
    return k;
  }

  /**
   * Schattenkasten (siehe SHADOW) dorthin legen, wohin die Kamera schaut: 40 m hinter ihr bis gut 180 m vor ihr,
   * bei Blick zur Seite (Titel) entsprechend quer. Er rastet auf ganze Texel der Welt ein: sonst wandern die
   * Treppchen an Schattenkanten beim Fahren mit und flimmern. s = gefahrene Meter, y = Höhe der Straße am Spieler
   * (course.fill, st.y; ohne: wie im letzten Bild).
   *
   * Die Welt steht im Bild nicht still: Sie rückt mit s nach +z, sinkt und steigt mit der Höhe der Straße (die
   * Tabelle der Krümmung ist auf den Spieler genullt, curve.js) und dreht sich in Kurven um den Kurs psi. Bis zur
   * Testfahrt in Wüstenrot (13.12.2026: „schneller Wechsel zwischen Licht und Schatten“) rastete der Kasten nur
   * auf das Rücken mit s ein. An Steigungen wanderte das Raster darum jedes Bild um Bruchteile eines Texels
   * gegen die Welt (5 % Steigung bei 50 km/h: rund 1,7 cm je Bild bei 8,6 cm je Texel), und in Kurven drehte
   * es sich mit dem Kurs mit: Die Kanten der Schatten krochen und krisselten.
   *
   * Jetzt rastet er im Rahmen der Sonne ein (S: die Welt der Simulation ungedreht, dort steht die Sonne fest und
   * die Welt still): Die Lage des Spielers in S (shOdo) wird Bild für Bild aus s, psi und y mitgeführt, das Raster
   * liegt fest in S. Die Ausrichtung des Kastens (seine Länge zeigt in Fahrtrichtung) bleibt stehen, bis der Kurs
   * mehr als SH_DREH davon abweicht; dann richtet er sich einmal neu aus (ein Bild, in dem die Treppchen neu
   * fallen, statt in jedem). Kein zusätzlicher Aufruf: nur andere Zahlen für dieselbe Schattenkamera.
   */
  placeShadow(camera, s, y = this.shOdo ? this.shOdo.y : 0, kappa = 0, xref = 0) {
    const sh = this.sun.shadow;
    const size = sh.mapSize.x;
    const k = this.shadowBox();
    const W = SHADOW.u * k;
    const V = SHADOW.v * k;
    const psi = this.psi;
    // Lage des Spielers (Ursprung des Bilds) in S mitführen; nach einem Sprung neu beginnen
    let o = this.shOdo;
    // Die Mitte der Straße rückt dabei nicht um s weiter, sondern um (1 − xref · kappa) · s: Längentreu ist die Welt
    // an der Bezugslinie xref (curve.js cwSample), auf der Landstraße 7,25 m rechts der Mitte. In einer engen Kurve
    // (R 110 m) sind das 6,6 % weniger: Bis zur Testfahrt vom 16.12.2026 lief das Raster dort darum jedes Bild bis zu
    // 6 cm (ein Texel) gegen die Welt, und die Schatten flimmerten an der Landstraße
    if (!o || !(Math.abs(s - o.s) < 60) || !(Math.abs(y - o.y) < 30)) {
      o = this.shOdo = { s, y, psi, kappa, xref, x: 0, h: 0, z: 0, a: psi, af: psi };
    } else {
      const ds = (s - o.s) * (1 - ((xref + o.xref) / 2) * ((kappa + o.kappa) / 2));
      const pm = o.psi + Math.atan2(Math.sin(psi - o.psi), Math.cos(psi - o.psi)) / 2;
      o.x -= Math.sin(pm) * ds;
      o.z -= Math.cos(pm) * ds;
      o.h += y - o.y;
      o.s = s;
      o.y = y;
      o.psi = psi;
      o.kappa = kappa;
      o.xref = xref;
    }
    // Ausrichtung des Kastens in S: bleibt, bis der Kurs mehr als SH_DREH davon abweicht, dann eilt sie ihm voraus
    o.a = ausrichten(o.a, psi, SH_DREH);
    // Achsen in S (Sonne dort fest; im Linksverkehr gespiegelt wie in turn), dann ins Bild gedreht (um −psi)
    _sS.copy(this.sunDirMap);
    if (this.mirror) _sS.x = -_sS.x;
    // die weite Karte ebenso (farshadow.js place legt sie damit)
    o.af = ausrichten(o.af, psi, FAR_DREH);
    _upF.set(-Math.sin(o.af), 0, -Math.cos(o.af));
    _uF.crossVectors(_upF, _sS).normalize();
    _vF.crossVectors(_sS, _uF);
    this.farU.copy(_uF).applyAxisAngle(UP, -psi);
    this.farV.copy(_vF).applyAxisAngle(UP, -psi);
    this.farUp.copy(_upF).applyAxisAngle(UP, -psi);
    this.farOff.u = _uF.x * o.x + _uF.y * o.h + _uF.z * o.z;
    this.farOff.v = _vF.x * o.x + _vF.y * o.h + _vF.z * o.z;
    _upS.set(-Math.sin(o.a), 0, -Math.cos(o.a));
    _uS.crossVectors(_upS, _sS).normalize();
    _vS.crossVectors(_sS, _uS);
    const eU = this.shU.copy(_uS).applyAxisAngle(UP, -psi);
    const eV = this.shV.copy(_vS).applyAxisAngle(UP, -psi);
    sh.camera.up.copy(_upS).applyAxisAngle(UP, -psi);
    // Blickrichtung am Boden
    camera.getWorldDirection(_dir);
    const len = Math.hypot(_dir.x, _dir.z);
    const fx = len > 1e-3 ? _dir.x / len : 0;
    const fz = len > 1e-3 ? _dir.z / len : -1;
    // gewünschte Kastenmitte am Boden: quer zwischen Straßenmitte und Kamera, dazu in Blickrichtung verschoben
    const halfX = W / 2 / Math.max(Math.abs(eU.x), 0.2);
    const halfZ = V / 2 / Math.max(Math.abs(eV.z), 0.2);
    const x = camera.position.x * 0.5 + fx * (halfX - SHADOW.side * k);
    const z = camera.position.z + fz * (halfZ - SHADOW.back * k);
    // auf das Texelraster in S einrasten: Lage im Bild + Lage des Ursprungs in S, gerundet, zurück ins Bild
    const tu = W / size;
    const tv = V / size;
    const ou = _uS.x * o.x + _uS.y * o.h + _uS.z * o.z;
    const ov = _vS.x * o.x + _vS.y * o.h + _vS.z * o.z;
    const u = Math.round((eU.x * x + eU.z * z + ou) / tu) * tu - ou;
    const v = Math.round((eV.x * x + eV.z * z + ov) / tv) * tv - ov;
    // Ziel der Sonne: u · eU + v · eV, längs der Sonne auf den Boden (y = 0) geschoben
    const sd = this.sunDir;
    const t = -(u * eU.y + v * eV.y) / sd.y;
    this.sun.target.position.set(u * eU.x + v * eV.x + t * sd.x, 0, u * eU.z + v * eV.z + t * sd.z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(sd, 200);
    sunUniforms.uFar.value.z = -fz;
  }

  /**
   * view (optional): hillY = Höhe der Straße am Horizont (die Hügelkette steigt und sinkt mit). mapX/mapZ braucht
   * dieser Himmel nicht: die Wolken hängen an root, drehen mit dem Kurs und ziehen langsam um den Horizont. Den Kurs
   * setzt turn().
   */
  update(dt, camera, s, t, view = null) {
    const phase = view?.phase;
    const o = this.overcast;
    const night = phase?.nacht ?? 0;
    const gold = (phase?.gold ?? 0) * (1 - o);
    this.uniforms.uTimeSky.value.set(night, phase?.gold ?? 0);
    this.uniforms.uOvercast.value = o;
    this.fogColor.copy(this.fogClear).lerp(this.fogRain, o).lerp(SCHNEE_DUNST, this.schneefall * 0.6);
    this.envFog.copy(this.fogColor);
    this.fogColor.lerp(ABEND_DUNST, gold).lerp(NACHT_DUNST, night);
    this.scene.environmentIntensity = (1 - 0.4 * gold) * (1 - (1 - SPIEGELUNG_NACHT) * night);
    // so hell ist eine weiße Fläche gerade gegen den Mittag (Sonne und Himmel unten; nachts bei Regen 0,12 bis 0,18)
    sunUniforms.uTag.value = (1 - 0.53 * gold) * (1 - 0.87 * night);
    const fog = this.scene.fog;
    fog.near = lerp(FOG.near, FOG.rainNear, o);
    fog.far = lerp(FOG.far, FOG.rainFar, o) * lerp(1, 0.68, this.schneefall);
    fog.near *= lerp(1, 0.5, this.schneefall);
    const light = worldLight(o, this.light);
    this.sun.intensity = light.sun;
    this.sun.color.fromArray(light.sunColor);
    this.hemi.intensity = light.hemi;
    this.hemi.color.fromArray(light.sky);
    this.hemi.groundColor.fromArray(light.ground);
    this.sun.intensity *= (1 - 0.53 * gold) * (1 - 0.948 * night);
    this.sun.color.lerp(ABEND_LICHT, gold).lerp(MOND, night);
    this.hemi.intensity *= (1 - 0.32 * gold) * (1 - 0.74 * night);
    this.hemi.color.lerp(NACHT_HIMMEL, night);
    this.hemi.groundColor.lerp(NACHT_BODEN, night);
    this.hills.visible = o < 0.9;

    this.root.position.set(camera.position.x, 0, camera.position.z);
    this.dome.position.y = camera.position.y;
    // Wolkenschatten ziehen mit dem Wind; zieht der Himmel zu, verlieren sie sich
    this.cloudT += dt;
    this.cloudK += clamp(this.cloudShade - this.cloudK, -dt / 3, dt / 3);
    setCloudShadows(s, this.cloudT, this.cloudK * (1 - o / CLOUD.end));
    setWind(this.cloudT, o); // derselbe Wind wiegt Bäume und Büsche (wind.js), bei Regen kräftiger
    // die Wolken ziehen ganz langsam um den Horizont
    this.drift += dt * 0.0035;
    this.clouds.rotation.y = this.drift;
    this.hills.position.y = view && view.hillY ? view.hillY : 0;
    // Im Regen sieht die Ketten keiner: Dort sind sie gleich am Ziel, statt danach noch minutenlang dorthin zu sinken
    if (this.ziel && !this.hills.visible) this.ziel.rasch = true;
    this.stepHorizon(dt);
    if (this.hills.visible) this.spinRotors(t);
    this.stelleFern(this.hills.position.y, fog.far);

    this.placeShadow(camera, s, view && view.y != null ? view.y : undefined, view ? view.kappa || 0 : 0, view ? view.xref || 0 : 0);
    this.far.place(camera, this.sunDir, this.farU, this.farV, this.farUp, this.farOff);
    // Formen der Ferne (rowcull.js): Für die Schattenkarten zählte der Abstand zu der Kamera, der ihr Kasten folgt.
    // Zurzeit braucht ihn keine von beiden – die Karte der Sonne zeigt überall die Nahform, die weite überall die
    // Fernform (FORMEN) –, das Auge steht aber bereit, sobald eine wieder nach Abstand wechselt
    this.sun.shadow.camera.userData.rowEye = this.far.camera.userData.rowEye = camera;
    const { fair, rain } = ENV_GROUND;
    this.envGround.material.color.setRGB(
      lerp(fair[0], rain[0], o),
      lerp(fair[1], rain[1], o),
      lerp(fair[2], rain[2], o),
    );
    if (Math.abs(o - this.lastEnvOvercast) > 0.12) this.updateEnv();
  }
}
