// Tonwerte der Welt: der Tonemapper AgX mit einem eigenen Look (Stylized 3D, Nachjustierung nach Stufe 1 vom
// 09.12.2026). AgX allein (Paket P1) hielt die Tiefen offen, nahm dem Bild aber zu viel: Die Testfahrt des Eigentümers
// nach Stufe 1 fand es „zu flau, entsättigt, wie durch einen Grauschleier“, schwarzer Lack, Fachwerkbalken und
// Regenschatten wurden grau, das blaue Schild der Ladesäule blass. Gemessen lag das fast ganz am Tonemapper (Palette,
// Stilfilter, Materialklassen und Texturen änderten Kontrast und Buntheit kaum): Die dunkelsten 5 % stiegen um 0,05 bis
// 0,10 (OKLab L), die hellsten fielen um 0,05, die Farbigkeit sank um ein Viertel.
//
// Der Look kommt wie bei AgX üblich zwischen Kurve und Rückrechnung (so auch die Looks „Punchy“ und „Golden“ in
// Filament und Blender), nur milder und mit Kontrast um Mittelgrau:
//   kontrast    streckt die Log-Kodierung um Mittelgrau (0,18): tiefere Tiefen und hellere Lichter, Mittelgrau bleibt;
//   tiefe       Potenz nach der Kurve (ASC CDL power): gibt Schatten und dunklen Farben Gewicht und Farbe zurück;
//   saettigung  Sättigung nach der Kurve (wie agxLook von Filament, um die Helligkeit vor der Potenz);
//   belichtung  hebt das Ganze wieder so weit, dass der Median der Außenansichten im Ziel des Styleguides bleibt.
// Er gilt für das Bild der Welt, wo immer es gezeigt wird: die Komposition und die Tropfen auf der Scheibe
// (fx/windshield.js), Innen- und Außenspiegel (cockpit/cockpit.js), das Live-Display der Action-Cam (cockpit/rig.js) und
// die Rückfahrkamera (cockpit/rearcam.js, mitWeltTonwert). Das Cockpit selbst bleibt bei AgX mit Belichtung 1,2
// (renderer, main.js), ebenso die Facecam, deren Bild fast ganz Innenraum ist: Mit dem Look würde das Cockpit zu dunkel
// (fast schwarz im Regen 13 % statt 4 %), und der Eigentümer fand es nach Stufe 1 gut lesbar und im Regen hell genug.
// Kein zusätzlicher Durchgang: Jeder dieser Shader rechnete den Tonemapper ohnehin selbst; ohne Tonemapper (etwa
// NoToneMapping im Prüfstand fangboden-probe) bleibt auch der Look aus.

export const LOOK = { kontrast: 1.1, tiefe: 1.2, saettigung: 1.0, belichtung: 1.3 };

// Grenzen der Log-Kodierung von AgX (three.js, nach Filament): log2 von Mittelgrau · 2^−10 bzw. · 2^6,5
const MIN_EV = -12.47393;
const MAX_EV = 4.026069;
/** Mittelgrau (0,18) in der Log-Kodierung von AgX: der Drehpunkt des Kontrasts. */
export const MITTE = (Math.log2(0.18) - MIN_EV) / (MAX_EV - MIN_EV);

const f = (v) => v.toFixed(6);
/**
 * GLSL: vec3 weltTonwert(vec3 linear) → linearer Bildschirmwert 0 … 1. Rechnet AgX wie AgXToneMapping von three.js
 * (Matrizen und Kurve hier noch einmal, damit es ohne die Bausteine von three.js übersetzt), dazwischen den Look.
 */
export const WELT_TONWERT = /* glsl */ `
  vec3 weltTonwert( vec3 color ) {
    const mat3 SRGB_2020 = mat3( vec3( 0.6274, 0.0691, 0.0164 ), vec3( 0.3293, 0.9195, 0.0880 ), vec3( 0.0433, 0.0113, 0.8956 ) );
    const mat3 R2020_SRGB = mat3( vec3( 1.6605, - 0.1246, - 0.0182 ), vec3( - 0.5876, 1.1329, - 0.1006 ), vec3( - 0.0728, - 0.0083, 1.1187 ) );
    const mat3 INSET = mat3(
      vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
      vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
      vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
    );
    const mat3 OUTSET = mat3(
      vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
      vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
      vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
    );
    vec3 c = INSET * ( SRGB_2020 * ( color * ${f(LOOK.belichtung)} ) );
    c = ( log2( max( c, 1e-10 ) ) + ${f(-MIN_EV)} ) / ${f(MAX_EV - MIN_EV)};
    c = clamp( ${f(MITTE)} + ( c - ${f(MITTE)} ) * ${f(LOOK.kontrast)}, 0.0, 1.0 );
    vec3 c2 = c * c;
    vec3 c4 = c2 * c2;
    c = 15.5 * c4 * c2 - 40.14 * c4 * c + 31.96 * c4 - 6.868 * c2 * c + 0.4298 * c2 + 0.1191 * c - 0.00232;
    float luma = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
    c = luma + ${f(LOOK.saettigung)} * ( pow( max( c, vec3( 0.0 ) ), vec3( ${f(LOOK.tiefe)} ) ) - luma );
    c = pow( max( OUTSET * c, vec3( 0.0 ) ), vec3( 2.2 ) );
    return clamp( R2020_SRGB * c, 0.0, 1.0 );
  }`;

/** Statt `#include <tonemapping_fragment>` in den Shadern des Weltbilds (wirkt nur, wo three.js Tonemapping vorsieht). */
export const WELT_TONWERT_SCHRITT = /* glsl */ `
  #if defined( TONE_MAPPING )
    gl_FragColor.rgb = weltTonwert( gl_FragColor.rgb );
  #endif`;

/**
 * Für ein fertiges Material von three.js, das das Bild der Welt aus einem Zielbild zeigt (die Rückfahrkamera auf dem
 * Mittelbildschirm): statt des Tonemappers des Renderers die Tonwerte der Welt, wie Innenspiegel und Live-Display.
 */
export function mitWeltTonwert(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${WELT_TONWERT}\nvoid main() {`)
      .replace('#include <tonemapping_fragment>', WELT_TONWERT_SCHRITT);
  };
  material.customProgramCacheKey = () => 'welt-tonwert';
  return material;
}

// --- Dieselbe Rechnung in JavaScript (für den Prüfstand tools/tonwerte-test.mjs) -------------------------------------
// Matrizen spaltenweise wie in GLSL (mat3 aus drei Spalten)
const mal = (m, [r, g, b]) => [m[0] * r + m[3] * g + m[6] * b, m[1] * r + m[4] * g + m[7] * b, m[2] * r + m[5] * g + m[8] * b];
const SRGB_2020 = [0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.088, 0.0433, 0.0113, 0.8956];
const R2020_SRGB = [1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187];
const INSET = [0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859];
const OUTSET = [1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405];
const kurve = (x) => {
  const x2 = x * x;
  const x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
};
const klemme = (v) => Math.min(1, Math.max(0, v));

/**
 * Linearer Farbwert (sRGB-Primärfarben) → linearer Bildschirmwert 0 … 1, wie weltTonwert rechnet. look: null für AgX
 * ohne Look (three.js AgXToneMapping, so das Cockpit) mit der Belichtung belichtung.
 */
export function tonwert(rgb, look = LOOK, belichtung = look ? look.belichtung : 1.2) {
  const k = look || { kontrast: 1, tiefe: 1, saettigung: 1 };
  let c = mal(INSET, mal(SRGB_2020, rgb.map((v) => v * belichtung)));
  c = c.map((v) => klemme(MITTE + ((Math.log2(Math.max(v, 1e-10)) - MIN_EV) / (MAX_EV - MIN_EV) - MITTE) * k.kontrast)).map(kurve);
  const luma = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  c = c.map((v) => luma + k.saettigung * (Math.max(v, 0) ** k.tiefe - luma));
  c = mal(OUTSET, c).map((v) => Math.max(0, v) ** 2.2);
  return mal(R2020_SRGB, c).map(klemme);
}
