// „Curved World“: Die Simulation bleibt eine gerade Straße (s längs, x quer, y hoch), gezeichnet wird sie entlang
// ihres echten Verlaufs (src/game/course.js). Ein Punkt, den die Simulation d Meter vor dem Spieler (z = −d) bei x, y
// hinstellt, erscheint bei Q(d) + x · N(d) + (y + Y(d)) · oben: Q ist die Linie x = 0 der Straße, N ihre rechte
// Normale, Y die Höhe – alles relativ zum Spieler, der immer bei z = 0 in Richtung −z fährt. So biegen sich gerade
// Dinge sanft mit der Straße, und was am Rand steht, dreht sich mit ihr.
//
// Die Tabelle (Q, Kurs, Höhe, Krümmung …) steckt in EINER Textur, die wie früher die Kurve `uCurve` heißt: Jeder
// eigene Shader, der `uCurve: curveUniforms.uCurve` bindet und `curveWorld()` aus CURVE_GLSL aufruft, biegt sich mit.
import * as THREE from 'three';
import { mitStruktur } from './world/oberflaeche.js';
import { stil, hell } from './world/kit/stil.js';
import { ohneWurf } from './util.js';

/**
 * Tabelle: N Stützstellen im Abstand DS, die erste d0 Meter vor dem Spieler (hinter ihm negativ). Die Stützstellen
 * stehen fest in der Welt (course.fill): d0 rückt beim Fahren mit dem Spieler mit und springt, sobald eine Stützstelle
 * hinter ihm herausfällt, um DS zurück; es liegt immer in (D0 − DS, D0] und steht in der Tabelle selbst (D0_AT),
 * damit jeder Shader es liest, auch die Kopien in den Schattenkarten. Wanderten die Stützstellen mit dem Spieler,
 * läge jeder Punkt der Welt in jedem Bild an einer anderen Stelle zwischen zweien: Die Krümmung dort, geradlinig
 * dazwischen, schwankte von Bild zu Bild, und was innen in einer engen Kurve gestaucht steht (cwOffset: f = xr − g/k),
 * zitterte mit bis zu 11 Pixeln je Bild.
 */
export const CURVE_N = 512;
export const CURVE_D0 = -400;
export const CURVE_DS = 7.5;
// Innen in engen Kurven: ab diesem Anteil des Radius rückt alles weich zusammen (nie über den Mittelpunkt hinaus)
const U0 = 0.7;
export const CURVE_U0 = U0;
// Rückfaltung: Nach einer großen Wende (Schleife eines Kleeblatts, 270°) fiele die ferne Welt wieder auf die nahe,
// Felder und Bäume von hinter der Schleife lägen auf der eigenen Fahrbahn. Was weiter als FOLD.d voraus liegt, aber
// näher am Spieler erscheint als FOLD.lo · d, sinkt deshalb tief unter den Boden (weich bis FOLD.hi · d). Auf
// gewöhnlichen Straßen (auch Kehren und Landstraßen-Schlangen) bleibt das Verhältnis über 0,6: dort ändert sich nichts.
const FOLD = { d: 200, lo: 0.22, hi: 0.32, sink: 60 };
export const CURVE_FOLD = FOLD;
// Ganze Körper: Rückfaltung (FOLD) und Stauchung innen in engen Kurven (U0) greifen je Punkt. Ein Haus, das halb im
// Streifen liegt, in dem die Welt hinter einer Schleife versinkt, sank so auf der einen Seite zehn Meter tiefer als auf
// der anderen und kippte, Schornstein und Dachgaube schwebten daneben (Testfahrt 17.12.2026: „Hier fallen Häuser im
// Hintergrund in eine Schlucht, wenn man weiterfährt“); tief innen in einer engen Kurve wurde ein Haus auf der
// kurveninneren Seite niedriger als auf der äußeren. Jede Instanz (Bäume, Büsche, Häuser, Dächer, Pfosten …, ihr Fuß
// ist der Ursprung der Instanz) sinkt und schrumpft deshalb als Ganzes um ihren Fuß: so tief und so stark wie er. Die
// Lage quer und längs bleibt die eigene (sonst verließe sie die Straße), nur die Höhe gilt für den ganzen Körper.
// Gerechnet wird das nur nahe der beiden Stellen; KOERPER ist der größte Abstand eines Punkts von seinem Fuß (m),
// für den die Abfrage sicher greift (die größten Instanzen: Bäume bis gut 8 m Krone, Häuser bis 8 m vom Fuß).
const KOERPER = 25;
export const CURVE_KOERPER = KOERPER;
// Verschmolzene Körper (Ortsstücke) tragen ihren Fuß als Attribut cwFussA (Lage im Stück, x um FUSS versetzt, damit
// ein fehlendes Attribut nie wie ein Fuß aussieht); 32 Bit lassen dort gut 2 mm Rundung
const FUSS = 20000;
export const CURVE_FUSS = FUSS;
// Steife Körper (Testfahrt 24.12.2026: „Die Fenster dieser Kirchen auf der linken Seite flimmern - auch bei Stillstand“):
// Quer und längs behält oben jeder Eckpunkt seine eigene Lage, ein Haus biegt sich also mit der Straße. Eine lange Wand
// hat aber nur an ihren Enden Ecken und bleibt dazwischen gerade, während die Fenster davor dem Bogen folgen: Am 20 m
// langen Kirchenschiff steckten sie neben einer Kurve von 300 m Radius bis 17 cm tief in der Wand, und wo beide sich
// schneiden, flimmerte es. Häuser und Kirchen der Dörfer (Attribut cwSteifA = CURVE_STEIF, kit/dorfbauten.js) stehen
// deshalb ganz so, wie die Straße an ihrem Fuß läuft, mit ihrer Steigung geschert, und biegen sich nicht. Zäune und Hecken
// biegen sich weiter: Dort schließt ein Stück ans nächste an. Innen in einer Kurve rückt die Welt längs zusammen, steife
// Häuser nicht: Damit eine Zeile dort nicht ineinander steht, schrumpfen sie im Ganzen, sobald ihr Platz unter den Anteil
// ENG fällt (bis dahin halten die Dörfer Abstand, xxl/dorf.js KURVE).
export const CURVE_STEIF = 2;
const ENG = 0.4;

// Zeile 0: Qx, Qz, Kurs theta (links positiv), Höhe Y · Zeile 1: Krümmung kappa (1/m, links positiv), Bezugslinie
// xref (dort ist die Abbildung längentreu), Steigung, frei; nur die erste Stützstelle trägt dort d0 (D0_AT)
const DATA = new Float32Array(CURVE_N * 2 * 4);
const D0_AT = CURVE_N * 4 + 3;
const TEX = new THREE.DataTexture(DATA, CURVE_N, 2, THREE.RGBAFormat, THREE.FloatType);
TEX.minFilter = TEX.magFilter = THREE.NearestFilter;
TEX.generateMipmaps = false;

export const curveUniforms = {
  uCurve: { value: TEX },
};
// --- Wolkenschatten -------------------------------------------------------------------------------------------
// Weiche Flecken, die mit dem Wind über das Land ziehen: Wo einer liegt, kommt weniger Sonne an (das Himmelslicht
// bleibt, der Schatten ist also bläulich wie jeder andere). Eine Abfrage je Bildpunkt in einer kleinen Kachel, die
// sich schräg zur Straße wiederholt (Winkel mit tan ≈ 0,618, dem goldenen Schnitt: Entlang der Straße kommt die
// Kachel erst nach gut 13 km wieder auf 60 m an dieselbe Stelle). Die Flecken liegen in der
// ungebogenen Welt fest wie die Wiese (der Boden rückt mit s nach +z). Zwischen den Punkten der Kachel wird weich
// überblendet (smoothstep statt geradlinig): Geradlinig gäbe an jeder Punktreihe einen Knick im Verlauf, und den
// sieht man auf der Wiese als feine schräge Linien.
// Ränder der beiden Schattenkarten als Anteil ihres Kastens, kurz an den Seiten, lang an der fernen Kante: SHADOW_FADE
// für die feine (getShadow in sky.js), FAR_EDGE und FAR_FAR für die weite (SUN_FAR unten)
export const SHADOW_FADE = { edge: '0.040', far: '0.290' };
const FAR_EDGE = '0.040';
const FAR_FAR = '0.250';
export const CLOUD = {
  n: 512, // Kachel in Punkten
  tile: 1400, // und in Metern
  turn: 0.554, // Drehung der Kachel gegen die Straße (rad)
  strength: 0.42, // so viel Sonne nimmt die Mitte eines Flecks
  wind: [2.2, 4.5], // m/s nach rechts und entgegen der Fahrt
  end: 0.3, // ab dieser Bewölkung ist der Himmel zu: keine einzelnen Schatten mehr
};
/** Die Kachel: Deckung 0 … 255 je Punkt, an den Rändern nahtlos. */
export function cloudField(n = CLOUD.n) {
  let seed = 9173;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const f = new Float32Array(n * n);
  for (let b = 0; b < 15; b++) {
    const cx = rnd() * n;
    const cy = rnd() * n;
    const r = (0.085 + rnd() * 0.11) * n;
    const sx = 0.75 + rnd() * 0.7;
    const rx = Math.ceil(r * sx);
    const ry = Math.ceil(r);
    for (let j = -ry; j <= ry; j++) {
      const y = Math.round(cy) + j;
      const dy = y - cy;
      const row = (((y % n) + n) % n) * n;
      for (let i = -rx; i <= rx; i++) {
        const x = Math.round(cx) + i;
        const dx = (x - cx) / sx;
        const d2 = (dx * dx + dy * dy) / (r * r);
        if (d2 < 1) f[row + (((x % n) + n) % n)] += (1 - d2) * (1 - d2);
      }
    }
  }
  const data = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const v = Math.min(1, Math.max(0, (f[i] - 0.18) / 0.62));
    data[i] = Math.round(v * v * (3 - 2 * v) * 255);
  }
  return data;
}
const CLOUD_DATA = cloudField();
const CLOUD_TEX = new THREE.DataTexture(mitStruktur(CLOUD_DATA, CLOUD.n), CLOUD.n, CLOUD.n, THREE.RGBAFormat, THREE.UnsignedByteType);
CLOUD_TEX.wrapS = CLOUD_TEX.wrapT = THREE.RepeatWrapping;
CLOUD_TEX.minFilter = THREE.LinearMipmapLinearFilter;
CLOUD_TEX.magFilter = THREE.LinearFilter;
CLOUD_TEX.generateMipmaps = true;
// Straße und Wasser liegen flach zum Blick: Ohne diese Filterung verwischt ihr Korn schon wenige Meter vor dem Wagen
CLOUD_TEX.anisotropy = 4;
CLOUD_TEX.unpackAlignment = 1;
CLOUD_TEX.needsUpdate = true;
/**
 * Lampenlicht (gerechnet in world/xxl/lichtkarte.js, gelesen von cwLaternen): zwei kleine Bilder von oben, in der
 * ungebogenen Welt, quer b Punkte von x0 an über breit Meter, längs l Punkte über lang Meter ab hinten Meter hinter dem
 * Wagen. Die Werte sind die Wurzel des Lichts, so bleiben die weichen Ränder ohne Stufen.
 * LICHTKARTE: Laternen und Fenster, Farbe in Rot, Grün, Blau, in Alpha, wie hoch es reicht (in Teilen von hoch Metern);
 * ein Ring entlang der Fahrt (uLichtRing: wo sein Anfang gerade liegt). GLANZ_TEX, gleich groß: wo eine Leuchte hängt
 * (für ihr Spiegelbild in Lack und Glas).
 * VERKEHRSLICHT: Scheinwerfer (Rot) und Rücklichter (Grün) der Autos, jedes Bild neu.
 */
export const LICHTKARTE = { b: 128, l: 448, x0: -40.5, breit: 96, hinten: 96, lang: 448, hoch: 16 };
export const VERKEHRSLICHT = { b: 96, l: 256, x0: -32, breit: 48, hinten: 40, lang: 256 };
const lichtbild = ({ b, l }, kanaele, format) => ohneWurf(() => {
  const t = new THREE.DataTexture(new Uint8Array(b * l * kanaele), b, l, format, THREE.UnsignedByteType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
});
// So eng ist das Spiegelbild einer Leuchte (Exponent auf den weichen Fleck in GLANZ_TEX): Ohne ihn lag auf der ganzen
// Heckscheibe des Teslas ein milchiger Schein
export const GLANZ_ENG = 2.5;
export const LICHT_TEX = lichtbild(LICHTKARTE, 4, THREE.RGBAFormat);
export const GLANZ_TEX = lichtbild(LICHTKARTE, 1, THREE.RedFormat);
LICHT_TEX.wrapT = GLANZ_TEX.wrapT = THREE.RepeatWrapping;
export const VERKEHR_TEX = lichtbild(VERKEHRSLICHT, 2, THREE.RGFormat);
// uCloudM: Lage (x, z) in der ungebogenen Welt → Kachel (zwei Zeilen einer Matrix) · uCloud: Versatz in Kacheln
// (x, y) und Stärke
// dazu die weite Schattenkarte (world/farshadow.js): uFarMap, uFarM: gebogene Welt → Karte (0 … 1) und Tiefe,
// uFar: Stärke (0 aus), Luft in der Tiefe, Blick längs der Straße (+1 voraus … −1 zurück), ein Punkt der Karte
// uTag: Helligkeit des Tages (1 Mittag … 0,13 Nacht, world/sky.js) für alles, was ohne Lichtquellen gezeichnet wird und
// nicht selbst leuchtet (Regen, Gischt, Dampf, Staub): Im Shader TAG_GLSL, sonst Farbe mal uTag
// uLampe: Stärke des Abblendlichts (0 am Tag), uWagen: Lage (x, z) und Richtung des Wagens, uHoehe: Hub der Karosserie,
// uSteigung: Steigung der Straße unter ihm (cwKegel; stellt main.js)
// uNass: Nässe der Straße 0 … 1 (stellt world/road.js setWet)
export const sunUniforms = {
  uTag: { value: 1 },
  uLampe: { value: 0 },
  uWagen: { value: new THREE.Vector4(0, 0, 0, -1) },
  uHoehe: { value: 0 },
  uSteigung: { value: 0 },
  uFarMap: { value: null },
  uFarM: { value: new THREE.Matrix4() },
  uFar: { value: new THREE.Vector4(0, 0, 1, 1) },
  uCloudTex: { value: CLOUD_TEX },
  uSchneeWeg: { value: 0 },
  uCloudM: { value: new THREE.Vector4(Math.cos(CLOUD.turn) / CLOUD.tile, -Math.sin(CLOUD.turn) / CLOUD.tile, Math.sin(CLOUD.turn) / CLOUD.tile, Math.cos(CLOUD.turn) / CLOUD.tile) },
  uCloud: { value: new THREE.Vector3(0, 0, 0) },
  uLichtTex: { value: LICHT_TEX },
  uGlanzTex: { value: GLANZ_TEX },
  uLichtRing: { value: 0 },
  uVerkehrTex: { value: VERKEHR_TEX },
  uNass: { value: 0 },
};
/**
 * Bei Regen fährt jeder mit Licht, auch am Tag: So stark leuchten dann die Scheinwerfer selbst (nachts zählt uLampe). Ihr
 * Schein auf der Straße ist am Tag nicht zu sehen, ihr Spiegelbild auf dem nassen Asphalt schon (fx/spiegelung.js).
 */
export const regenlicht = (nass) => 0.7 * Math.min(1, Math.max(0, (nass - 0.12) / 0.2));
export const REGENLICHT_GLSL = '0.7 * clamp( ( uNass - 0.12 ) / 0.2, 0.0, 1.0 )';
const frac = (v) => v - Math.floor(v);
/**
 * Stellt die Wolkenschatten für dieses Bild: s = gefahrene Meter, t = Zeit des Winds in Sekunden, k = Anteil der
 * Stärke (0 aus … 1 schönes Wetter).
 */
export function setCloudShadows(s, t, k) {
  const M = sunUniforms.uCloudM.value;
  const C = sunUniforms.uCloud.value;
  const wx = CLOUD.wind[0] * t;
  const wz = CLOUD.wind[1] * t - s;
  C.x = frac(M.x * wx + M.y * wz);
  C.y = frac(M.z * wx + M.w * wz);
  C.z = CLOUD.strength * Math.min(Math.max(k, 0), 1);
}
/** Anteil der Sonne (1 − Stärke … 1) an der Stelle (x, z) der ungebogenen Welt: dieselbe Rechnung wie im Shader. */
export function cloudSunAt(x, z) {
  const M = sunUniforms.uCloudM.value;
  const C = sunUniforms.uCloud.value;
  const n = CLOUD.n;
  const u = frac(M.x * x + M.y * z + C.x) * n - 0.5;
  const v = frac(M.z * x + M.w * z + C.y) * n - 0.5;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const fu = (u - i) * (u - i) * (3 - 2 * (u - i));
  const fv = (v - j) * (v - j) * (3 - 2 * (v - j));
  const at = (a, b) => CLOUD_DATA[(((b % n) + n) % n) * n + (((a % n) + n) % n)];
  const c = (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
  return 1 - (C.z * c) / 255;
}

// zählt die Stände der Tabelle (commit): Wer etwas aus ihr errechnet und aufhebt, erkennt daran, ob es noch gilt
let stamp = 0;
export const curveStamp = () => stamp;

/** Schreibzugriff für den Kurs (course.fill): Lage der Stützstellen (phase), Stützstelle j setzen, danach commit(). */
export const curveTable = {
  n: CURVE_N,
  // Lage der ersten Stützstelle in diesem Bild (Meter vor dem Spieler, CURVE_D0 − CURVE_DS < d0 ≤ CURVE_D0). Sie steht
  // nur in der Tabelle selbst (D0_AT): Wer deren Zahlen übernimmt (die Fangboden-Probe liest sie aus der Seite), hat so
  // auch die Lage. Als eigenes Feld blieb sie dort bei CURVE_D0 stehen, und der CPU-Zwilling der Probe rechnete den
  // Fangboden bis zu 7,5 m versetzt (Hang bei Cochem: 91 statt 0 Felder anders als auf der Grafikkarte).
  get d0() {
    return DATA[D0_AT];
  },
  ds: CURVE_DS,
  // die Lage, auf die sich die Maße beziehen (CURVE_D0)
  base: CURVE_D0,
  data: DATA,
  /** Die erste Stützstelle liegt d0 Meter vor dem Spieler, Stützstelle j bei d0 + j · ds (siehe CURVE_N). */
  phase(d0) {
    DATA[D0_AT] = d0;
  },
  // Zeile 1, vierte Komponente ab Stützstelle 1. In der ersten steht d0.
  schnee(j, anteil) {
    DATA[(CURVE_N + j) * 4 + 3] = anteil;
  },
  set(j, qx, qz, th, y, k, xr, g) {
    const a = j * 4;
    const b = (CURVE_N + j) * 4;
    DATA[a] = qx;
    DATA[a + 1] = qz;
    DATA[a + 2] = th;
    DATA[a + 3] = y;
    DATA[b] = k;
    DATA[b + 1] = xr;
    DATA[b + 2] = g;
  },
  /** Gerade, ebene Welt (Prüfstand ?debug und Ausgangszustand), erste Stützstelle bei CURVE_D0. */
  flat() {
    this.phase(CURVE_D0);
    for (let j = 0; j < CURVE_N; j++) this.set(j, 0, -(CURVE_D0 + j * CURVE_DS), 0, 0, 0, 0, 0);
  },
  /** Neue Werte zur Grafikkarte; mit renderer sofort (die Schattenkarte entsteht vor allem anderen im Bild). */
  commit(renderer) {
    stamp++;
    TEX.needsUpdate = true;
    if (renderer) renderer.initTexture(TEX);
  },
};
curveTable.flat();

// --- GLSL -----------------------------------------------------------------------------------------------
const DEFS = `#define CW_N ${CURVE_N}
#define CW_DS ${CURVE_DS.toFixed(4)}
#define CW_U0 ${U0.toFixed(4)}
#define CW_FOLD_D ${FOLD.d.toFixed(1)}
#define CW_FOLD_LO ${FOLD.lo.toFixed(4)}
#define CW_FOLD_HI ${FOLD.hi.toFixed(4)}
#define CW_SINK ${FOLD.sink.toFixed(1)}
#define CW_KOERPER ${KOERPER.toFixed(1)}
#define CW_FUSS ${FUSS.toFixed(1)}
#define CW_ENG ${ENG.toFixed(4)}
`;

/**
 * GLSL für eigene Shader: uniform uCurve, curveWorld(w) biegt eine Weltlage, curveWorldN zusätzlich die Normale.
 * (Die Erklärungen stehen hier statt im GLSL, damit sie nicht in jedem Shader mitgeschickt werden.)
 *
 * cwSample(d): Bahn an der Stelle d: Q, Kurs th, Höhe Y, Krümmung k (und ihre Ableitung dk), Bezugslinie xr,
 * Steigung g. Zwischen zwei Stützstellen kubisch (Hermite mit den Ableitungen aus der Tabelle): keine Knicke, keine
 * Facetten. Jenseits der Tabelle geht es geradeaus und eben weiter. Die Lage der ersten Stützstelle (d0) steht in der
 * Tabelle (Zeile 1, Stützstelle 0, w).
 *
 * cwOffset(x, k, xr): Querlage. Innen ab CW_U0 · Radius weich zum Kurvenmittelpunkt hin gestaucht, nie über ihn
 * hinaus. Was dort steht, schrumpft im selben Maß fx auch in der Höhe: tief in einer engen Kurve wird es klein wie in
 * der Ferne, statt zur dünnen Nadel gequetscht zu werden. Ausgaben: fx = ∂f/∂x (zugleich Höhenfaktor),
 * fk = ∂f/∂kappa, hx = ∂fx/∂x, hk = ∂fx/∂kappa (für die Normalen).
 *
 * cwSink(d, p): wie tief ein Punkt d Meter voraus, der bei p erscheint, unter den Boden sinkt (Rückfaltung, siehe
 * FOLD).
 *
 * curveWorldN(w, n): wie curveWorld, dreht und neigt zusätzlich die Normale n (Kameraraum) mit der Verformung:
 * inverse Transponierte der Jacobi-Matrix in den Achsen quer (N), hoch und längs (T). Tief innen (ab etwa 1,5 Radien)
 * ist alles zu einem winzigen Fleck zusammengedrückt: dort bleibt die Stauchung für das Licht begrenzt, sonst liefen
 * die Normalen über.
 *
 * Für einen steifen Körper (cwSteif) fragen beide die Bahn an seinem Fuß statt am Punkt ab; cwGanz setzt den Punkt dann
 * dorthin: p, Kurs th, Höhe Y und Steigung g der Bahn dort, la: so viel Platz längs ist an dieser Stelle.
 */
export const CURVE_GLSL = DEFS + /* glsl */ `
float cwSchnee = 0.0;
uniform sampler2D uCurve;
void cwSample(float d, out vec2 Q, out float th, out float Y, out float k, out float dk, out float xr, out float g) {
  float u = (d - texelFetch(uCurve, ivec2(0, 1), 0).w) / CW_DS;
  float j = clamp(floor(u), 0.0, float(CW_N - 2));
  float t = u - j;
  float tc = clamp(t, 0.0, 1.0);
  ivec2 ia = ivec2(int(j), 0);
  vec4 a0 = texelFetch(uCurve, ia, 0);
  vec4 b0 = texelFetch(uCurve, ia + ivec2(1, 0), 0);
  vec4 a1 = texelFetch(uCurve, ia + ivec2(0, 1), 0);
  vec4 b1 = texelFetch(uCurve, ia + ivec2(1, 1), 0);
  cwSchnee = mix(j == 0.0 ? b1.w : a1.w, b1.w, tc);
  float t2 = tc * tc;
  float t3 = t2 * tc;
  float h00 = 2.0 * t3 - 3.0 * t2 + 1.0;
  float h10 = (t3 - 2.0 * t2 + tc) * CW_DS;
  float h01 = 3.0 * t2 - 2.0 * t3;
  float h11 = (t3 - t2) * CW_DS;
  vec2 Ta = vec2(-sin(a0.z), -cos(a0.z));
  vec2 Tb = vec2(-sin(b0.z), -cos(b0.z));
  Q = h00 * a0.xy + h10 * (1.0 - a1.y * a1.x) * Ta + h01 * b0.xy + h11 * (1.0 - b1.y * b1.x) * Tb;
  th = h00 * a0.z + h10 * a1.x + h01 * b0.z + h11 * b1.x;
  Y = h00 * a0.w + h10 * a1.z + h01 * b0.w + h11 * b1.z;
  k = mix(a1.x, b1.x, tc);
  dk = (b1.x - a1.x) / CW_DS;
  xr = mix(a1.y, b1.y, tc);
  g = mix(a1.z, b1.z, tc);
  float e = (t - tc) * CW_DS;
  if (e != 0.0) {
    Q += e * (t < 0.0 ? Ta : Tb);
    k = 0.0;
    dk = 0.0;
    g = 0.0;
  }
}
float cwOffset(float x, float k, float xr, out float fx, out float fk, out float hx, out float hk) {
  float u = (xr - x) * k;
  fx = 1.0;
  fk = 0.0;
  hx = 0.0;
  hk = 0.0;
  if (u <= CW_U0) return x;
  float e = exp((CW_U0 - u) / (1.0 - CW_U0));
  float gu = 1.0 - (1.0 - CW_U0) * e;
  fx = e;
  fk = (gu - u * e) / (k * k);
  hx = e * k / (1.0 - CW_U0);
  hk = e * (x - xr) / (1.0 - CW_U0);
  return xr - gu / k;
}
float cwSink(float d, vec2 p) {
  if (d < CW_FOLD_D) return 0.0;
  return CW_SINK * (1.0 - smoothstep(CW_FOLD_LO * d, CW_FOLD_HI * d, length(p)));
}
// Ganze Körper (Instanzen, siehe KOERPER): Fuß der Instanz in der geraden Welt, gesetzt in PROJECT
vec4 cwFuss = vec4(0.0);
bool cwStarr = false;
void cwKoerper(vec4 w, vec2 p, float k, float xr, inout float fx, inout float sk) {
  // Nur nahe der beiden Stellen (sonst sinkt und schrumpft weder der Punkt noch sein Fuß, und alles bleibt, wie es ist):
  // Rückfaltung, solange der Punkt bis KOERPER (gebogen entsprechend weiter) an ihr liegt; Stauchung, wenn der Punkt
  // selbst gestaucht ist oder sein Fuß es wäre (kappa und Bezugslinie dort aus Zeile 1 der Tabelle, gerade zwischen
  // zwei Stützstellen, jenseits von ihr gerade)
  float d = -w.z;
  float r = CW_KOERPER * (2.0 + abs((w.x - xr) * k));
  bool fold = d > CW_FOLD_D - CW_KOERPER && length(p) < CW_FOLD_HI * (d + CW_KOERPER) + r;
  float u = (-cwFuss.z - texelFetch(uCurve, ivec2(0, 1), 0).w) / CW_DS;
  float j = clamp(floor(u), 0.0, float(CW_N - 2));
  float t = clamp(u - j, 0.0, 1.0);
  vec4 a1 = texelFetch(uCurve, ivec2(int(j), 1), 0);
  vec4 b1 = texelFetch(uCurve, ivec2(int(j) + 1, 1), 0);
  float ka = u - j == t ? mix(a1.x, b1.x, t) : 0.0;
  bool innen = fx < 1.0 || (mix(a1.y, b1.y, t) - cwFuss.x) * ka > CW_U0;
  if (!fold && !innen) return;
  vec2 Q; float th; float Y; float dka; float xra; float g; float fk; float hx; float hk;
  cwSample(-cwFuss.z, Q, th, Y, ka, dka, xra, g);
  float f = cwOffset(cwFuss.x, ka, xra, fx, fk, hx, hk);
  sk = cwSink(-cwFuss.z, vec2(Q.x + f * cos(th), Q.y - f * sin(th)));
}
// Steife Körper (Häuser und Kirchen der Dörfer, siehe CURVE_STEIF)
bool cwSteif = false;
vec4 cwGanz(vec4 w, vec2 p, float th, float Y, float g, float fx, float la) {
  vec3 e = (w.xyz - cwFuss.xyz) * min(fx, la / CW_ENG);
  float c = cos(th);
  float s = sin(th);
  return vec4(p.x + e.x * c + e.z * s, cwFuss.y * fx + e.y + Y - g * e.z, p.y - e.x * s + e.z * c, w.w);
}
vec4 curveWorld(vec4 w) {
  vec4 a = cwSteif ? cwFuss : w;
  vec2 Q; float th; float Y; float k; float dk; float xr; float g; float fx; float fk; float hx; float hk;
  cwSample(-a.z, Q, th, Y, k, dk, xr, g);
  float f = cwOffset(a.x, k, xr, fx, fk, hx, hk);
  vec2 p = vec2(Q.x + f * cos(th), Q.y - f * sin(th));
  float sk = cwSink(-a.z, p);
  if (cwSteif) return cwGanz(w, p, th, Y - sk, g, fx, 1.0 + (f - xr) * k);
  if (cwStarr) cwKoerper(w, p, k, xr, fx, sk);
  return vec4(p.x, w.y * fx + Y - sk, p.y, w.w);
}
vec4 curveWorldN(vec4 w, inout vec3 n) {
  vec4 a = cwSteif ? cwFuss : w;
  vec2 Q; float th; float Y; float k; float dk; float xr; float g; float fx; float fk; float hx; float hk;
  cwSample(-a.z, Q, th, Y, k, dk, xr, g);
  float f = cwOffset(a.x, k, xr, fx, fk, hx, hk);
  float c = cos(th);
  float s = sin(th);
  vec2 p = vec2(Q.x + f * c, Q.y - f * s);
  float sk = cwSink(-a.z, p);
  mat3 vr = mat3(viewMatrix);
  vec3 nw = transpose(vr) * n;
  if (cwSteif) {
    // nur gedreht und mit der Steigung geschert
    n = vr * (nw.x * vec3(c, 0.0, -s) + vec3(0.0, nw.y, 0.0) + (nw.z + g * nw.y) * vec3(s, 0.0, c));
    return cwGanz(w, p, th, Y - sk, g, fx, 1.0 + (f - xr) * k);
  }
  if (cwStarr) {
    // ein ganzer Körper schrumpft gleichmäßig um seinen Fuß: Seine Höhe hängt nicht mehr von der Querlage ab
    float fx0 = fx;
    cwKoerper(w, p, k, xr, fx, sk);
    if (fx != fx0) {
      hx = 0.0;
      hk = 0.0;
    }
  }
  float nU = nw.y / max(fx, 0.02);
  float nN = (nw.x - w.y * hx * nU) / max(fx, 0.02);
  float nT = (-nw.z - fk * dk * nN - (w.y * hk * dk + g) * nU) / max(1.0 + (f - xr) * k, 0.02);
  n = vr * (nN * vec3(c, 0.0, -s) + vec3(0.0, nU, 0.0) + nT * vec3(-s, 0.0, -c));
  return vec4(p.x, w.y * fx + Y - sk, p.y, w.w);
}
`;

// Ersatz für three.js' project_vertex / worldpos_vertex: gebogene Weltlage cwPos, auch für die Schattenabfrage
const PROJECT = /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  // CW_WIND
  // eine Instanz ist ein ganzer Körper (Baum, Haus, Pfosten …): Sie sinkt und schrumpft um ihren Fuß (KOERPER)
  cwFuss = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
  cwStarr = true;
  // Häuser und Kirchen der Dörfer biegen sich gar nicht (CURVE_STEIF; ohne das Attribut liest der Shader 0 oder 1)
  cwSteif = cwSteifA > 1.5;
#else
  // verschmolzene Körper (Ortsstücke, kit/citycore.js composeGeo) tragen ihren Fuß je Punkt, x um CW_FUSS versetzt:
  // Ohne das Attribut liest der Shader 0 oder einen Rest anderer Programme (0 oder 1), nie einen Fuß
  if ( cwFussA.x > 0.5 * CW_FUSS ) {
    cwFuss = modelMatrix * vec4( cwFussA.x - CW_FUSS, 0.0, cwFussA.y, 1.0 );
    cwStarr = true;
  }
#endif
vec4 cwPos = modelMatrix * mvPosition;
#ifdef CW_FANG
  // der Fangboden (world/xxl/fangboden.js) steht schon in der gebogenen Welt: cwFang liefert seine Lage dort und
  // setzt cwPos auf die ungebogene Lage dessen, was er an dieser Stelle zeigt (für die Wolkenschatten), die Normale
  // auf die von dessen Fläche
  #ifdef CW_NORMALS
    vec4 cwFangPos = cwFang( cwPos, transformedNormal );
    #ifndef FLAT_SHADED
      vNormal = normalize( transformedNormal );
    #endif
  #else
    vec3 cwFangN = vec3( 0.0, 1.0, 0.0 );
    vec4 cwFangPos = cwFang( cwPos, cwFangN );
  #endif
#endif
#ifdef CW_SUN
  vCwGerade = cwPos.xyz;
#endif
#if defined( CW_FANG )
  cwPos = cwFangPos;
#elif defined( CW_NORMALS )
  cwPos = curveWorldN( cwPos, transformedNormal );
  #ifndef FLAT_SHADED
    vNormal = normalize( transformedNormal );
  #endif
#else
  cwPos = curveWorld( cwPos );
#endif
#ifdef CW_SUN
  #ifdef CW_FANG
    float jSchnee = clamp((-vCwGerade.z - texelFetch(uCurve, ivec2(0, 1), 0).w) / CW_DS, 1.0, float(CW_N - 1));
    int aSchnee = min(int(jSchnee), CW_N - 2);
    cwSchnee = mix(texelFetch(uCurve, ivec2(aSchnee, 1), 0).w, texelFetch(uCurve, ivec2(aSchnee + 1, 1), 0).w, jSchnee - float(aSchnee));
  #endif
  vCwSchnee = cwSchnee;
  vCwFar = ( uFarM * cwPos ).xyz;
#endif
mvPosition = viewMatrix * cwPos;
gl_Position = projectionMatrix * mvPosition;
`;
const WORLDPOS = /* glsl */ `
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = cwPos;
#endif
`;

function patchVertex(src) {
  // Normalen gibt es nur, wo three.js sie auch für das Licht braucht
  const normals = src.includes('#include <normal_vertex>') ? '#define CW_NORMALS\n' : '';
  return normals + CURVE_GLSL + '#ifdef USE_INSTANCING\nattribute float cwSteifA;\n#else\nattribute vec2 cwFussA;\n#endif\n' + src.replace('#include <project_vertex>', PROJECT).replace('#include <worldpos_vertex>', WORLDPOS);
}

// Schattenwerfer werden genauso gebogen wie das, was man sieht: three.js zeichnet die Schattenkarte mit eigenen
// Tiefen-Materialien, deren Shader hier einmal für alle mitgebogen werden (es gibt nur die Welt-Schatten der Sonne,
// das Cockpit hat keine). Ihre Uniform-Kopien teilen sich die Textur über deren Quelle (siehe curveTable.commit).
for (const lib of [THREE.ShaderLib.depth, THREE.ShaderLib.distance]) {
  lib.vertexShader = patchVertex(lib.vertexShader);
  lib.uniforms.uCurve = { value: TEX };
}

// Lambert- und Phong-Materialien nehmen seit three.js 0.187 auch das Umgebungsbild der Szene (scene.environment) als
// Grundlicht dazu: Wiese, Bäume und Häuser würden blass und heller als gewollt. Wie bis 0.170 bekommt dieses Licht nur
// das Standard-Material (Straße, Wagen, Glas); die Welt ist auf Licht von Sonne und Himmel ohne es abgestimmt.
{
  const ibl = '#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )\n\t\t\tiblIrradiance += getIBLIrradiance( geometryNormal );';
  if (!THREE.ShaderChunk.lights_fragment_maps.includes(ibl)) throw new Error('curve.js: three.js hat lights_fragment_maps geändert');
  THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace(ibl, ibl.replace(' || defined( LAMBERT ) || defined( PHONG )', ''));
}

// Eckfarben nur aus dem Inneren der Form (Code-Audit 11, R84-A226 und A234, 02.01.2027). Mit Kantenglättung zeichnet die
// Grafikkarte einen Bildpunkt auch dort, wo ein Dreieck ihn nur streift, liest die Eckwerte aber in seiner Mitte, also neben
// dem Dreieck. Wechseln sie steil, steht dort eine Farbe, die es auf der Form gar nicht gibt: An Mini Adams Wimpernlinie
// blitzte ein schwarzer Punkt auf, am Arm einer Laterne und an einer Heckenblüte saßen knallblaue (auf Bildschirmfotos vom
// Laptop). „centroid“ nimmt eine Stelle, die das Dreieck wirklich deckt. Im Inneren und ohne Kantenglättung bleibt alles gleich.
for (const stueck of ['color_pars_vertex', 'color_pars_fragment']) {
  const eckfarbe = 'varying vec4 vColor;';
  if (!THREE.ShaderChunk[stueck].includes(eckfarbe)) throw new Error(`curve.js: three.js hat ${stueck} geändert`);
  THREE.ShaderChunk[stueck] = THREE.ShaderChunk[stueck].replace(eckfarbe, 'centroid ' + eckfarbe);
}

// Schattenabfrage beider Karten (getShadow in world/sky.js, SUN_FAR unten).
//
// cwShadow: dx und dy sagen, wie weit die Abfrage bis zum Bildpunkt rechts und darüber rückt, zusammen also, welche
// Fläche der Karte ein Bildpunkt zeigt. In der Ferne sieht man den Boden flach: 100 m voraus zeigt ein Bildpunkt gut 3 m
// Wiese, das sind fast 40 Texel. Bis zur Testfahrt vom 23.12.2026 („jede Menge flimmernder Schatten“) galt auch dort die
// eine Stelle in seiner Mitte: Jeder Bildpunkt lag ganz im Schatten oder ganz in der Sonne, und das fiel beim Fahren in
// jedem Bild anders aus. Die flachen Schatten der Bäume und Büsche neben der Straße zerrissen in Striche und flimmerten.
// Jetzt verteilen sich sechs einfache Abfragen über die Fläche, je zwei einander gegenüber (cwPaar). Längs dx und längs
// dy liegt jede auf einer eigenen Höhe (±1, ±3 und ±5 Zwölftel): Eine Kante erfasst sie einzeln nacheinander.
// Jede Seite der Fläche zählt mindestens vier Texel. So sind die Kanten nah am Wagen weich, und der Schatten eines
// fahrenden Autos bleibt ruhig: Er rückt in jedem Bild gegen das Raster der Karte, und seine Kante springt dabei um bis
// zu einen halben Texel (4 cm). Vorher war sie nur drei Texel breit und zuckte hinter dem eigenen Wagen sichtbar.
// Das alles kostet auf dem Laptop nichts (gemessen am 23.12.2026, Adreno X1-85, 1920 × 1080, gegen die vier Abfragen
// von vorher). Nah am Wagen nur vier zu nehmen, spart dort auch nichts; eine Schleife kostet 0,25 ms je Bild.
//
// cwTiefe: textureGrad mit festen Ableitungen statt texture. Für texture() rechnet Direct3D die Ableitungen selbst und
// darf es darum nicht hinter ein if stellen, das für Nachbarpunkte verschieden ausgeht: Jeder Punkt zahlte beide Wege.
//
// cwRand: Gewicht einer Karte an der Stelle uv ihres Kastens. Sie läuft an den Seiten und auf der nahen Seite über
// rand aus, auf der fernen über fern; blick (+1 … −1) sagt, welche das ist.
const SHADOW_FILTER = /* glsl */ `
#if defined( CW_SUN ) || ( defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) )
float cwTiefe( highp sampler2DShadow depthMap, vec3 coord ) {
  return textureGrad( depthMap, coord, vec2( 0.0 ), vec2( 0.0 ) );
}
float cwPaar( highp sampler2DShadow depthMap, vec3 coord, vec3 v ) {
  return cwTiefe( depthMap, coord + v ) + cwTiefe( depthMap, coord - v );
}
float cwShadow( highp sampler2DShadow depthMap, vec3 coord, vec2 size, vec3 dx, vec3 dy ) {
  vec3 x = dx * max( 4.0 / max( length( dx.xy * size ), 0.0001 ), 1.0 );
  vec3 y = dy * max( 4.0 / max( length( dy.xy * size ), 0.0001 ), 1.0 );
  return ( cwPaar( depthMap, coord, ( x + 3.0 * y ) / 12.0 )
    + cwPaar( depthMap, coord, ( 3.0 * x - 5.0 * y ) / 12.0 )
    + cwPaar( depthMap, coord, ( 5.0 * x + y ) / 12.0 ) ) / 6.0;
}
float cwRand( vec2 uv, float rand, float fern, float blick ) {
  return smoothstep( 0.0, rand, uv.x ) * smoothstep( 0.0, rand, 1.0 - uv.x )
    * smoothstep( 0.0, mix( rand, fern, max( - blick, 0.0 ) ), uv.y )
    * smoothstep( 0.0, mix( rand, fern, max( blick, 0.0 ) ), 1.0 - uv.y );
}
#endif
`;
THREE.ShaderChunk.shadowmap_pars_fragment = SHADOW_FILTER + THREE.ShaderChunk.shadowmap_pars_fragment;

/** Macht ein eingebautes three.js-Material „kurvig“. */
// Der Anteil der Sonne im Fragment-Shader: cwSunK steht ab <lights_fragment_begin> bereit und ist dort schon in das
// Licht der Sonne eingerechnet (three.js' Baustein, um eine Zeile ergänzt). Wer das Licht der Sonne selbst liest
// (directionalLights[0].color), nimmt cwSunK dazu oder fragt vorher mit cwSunAt() selbst, siehe kit/citycore.js.
const SUN_AT = '#include <lights_fragment_begin>';
const SUN_LIGHT = 'getDirectionalLightInfo( directionalLight, directLight );';
// Pflanzen und matte Ortsflächen bekommen dazu den Ort der Struktur im Modellraum (vCwOrt, WEICH_BEGIN).
const SONNEN_UV = /* glsl */ `
varying vec3 vCwGerade;
varying float vCwSchnee;
#ifdef CW_WEICH
varying vec3 vCwOrt;
#endif
`;
const SUN_VERT = /* glsl */ `#define CW_SUN
uniform mat4 uFarM;
${SONNEN_UV}
varying vec3 vCwFar;
`;
// Abblendlicht des Wagens am Punkt p der Welt: zwei weiche Kegel mit gemeinsamer Hell-Dunkel-Grenze. Der Wagen steht
// geneigt auf der Straße, die Grenze steigt und fällt also mit uSteigung. (Code-Audit 11 R60-L10, 22.12.2026: Sie lag
// waagerecht – bergauf leuchtete er in den Hang, und die Straße war nach 40 m dunkel.)
const KEGEL_GLSL = /* glsl */ `uniform float uLampe;
uniform vec4 uWagen;
uniform float uHoehe;
uniform float uSteigung;
float cwKegel(vec3 p) {
  vec2 rel = p.xz - uWagen.xy;
  float zL = dot(rel, uWagen.zw) - 2.0;
  if (uLampe <= 0.0 || zL <= 0.0 || zL >= 112.0) return 0.0;
  float xL = abs(dot(rel, vec2(-uWagen.w, uWagen.z)));
  float fern = (1.0 - smoothstep(0.0, 1.0, abs(xL - 0.6) / (1.9 + 0.235 * zL))) * smoothstep(0.5, 10.0, zL) * (1.0 - smoothstep(34.0, 112.0, zL));
  float nah = (1.0 - smoothstep(0.0, 1.0, xL / (2.0 + 0.95 * zL))) * smoothstep(0.0, 4.5, zL) * (1.0 - smoothstep(4.0, 27.0, zL));
  float hoch = 1.0 - smoothstep(0.74, 1.65 + 0.038 * zL, p.y - uHoehe - uSteigung * (zL + 2.0));
  return uLampe * hoch * (1.22 * fern + 0.5 * nah);
}
`;
const KEGEL_FARBE = 'vec3(0.99, 0.95, 0.86)';
/**
 * Für eigene Shader ohne Lichtquellen (fx/rain.js): cwTag(p) ist das Licht am Punkt p der Welt, Tageshelle und
 * Abblendlicht. Das Material bindet uTag, uLampe, uWagen, uHoehe und uSteigung aus sunUniforms (tagUniforms).
 */
export const TAG_GLSL = `uniform float uTag;
${KEGEL_GLSL}vec3 cwTag(vec3 p) { return vec3(uTag) + ${KEGEL_FARBE} * cwKegel(p); }
`;
export const tagUniforms = () => ({ uTag: sunUniforms.uTag, uLampe: sunUniforms.uLampe, uWagen: sunUniforms.uWagen, uHoehe: sunUniforms.uHoehe, uSteigung: sunUniforms.uSteigung });
// Lampenlicht an der Stelle des Bildpunkts (LICHTKARTE, VERKEHRSLICHT). n: Normale der Fläche in der Welt. Das Licht der
// Laternen kommt von oben, Wände bekommen weniger, Unterseiten wenig. Auf der Höhe der Laterne kommt es von der Seite und
// von unten (Baumkronen). Über reicht Metern ist es dunkel: Der Schein klettert ein Stück an der Hauswand hoch und läuft
// aus. Nachgeschlagen wird VORN Meter vor der Fläche: So ist hell, was zur Laterne schaut, und die Rückseite dunkler.
const VORN = 2.5;
const m1 = (v) => v.toFixed(1);
const imBild = ({ x0, breit, hinten, lang }, p = 'vCwGerade.xz') => `( vec2( ${m1(-x0)}, ${m1(hinten)} ) + vec2( 1.0, -1.0 ) * ${p} ) / vec2( ${m1(breit)}, ${m1(lang)} )`;
const LATERNEN_GLSL = /* glsl */ `
vec3 cwLaternen( vec3 n ) {
  vec3 licht = vec3( 0.0 );
  vec2 q = ${imBild(LICHTKARTE, `( vCwGerade.xz + ${VORN.toFixed(1)} * n.xz )`)};
  if ( q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 ) {
    vec4 t = textureLod( uLichtTex, vec2( q.x, q.y + uLichtRing ), 0.0 );
    float reicht = max( t.a * ${m1(LICHTKARTE.hoch)}, 0.1 );
    float hoch = vCwGerade.y / reicht;
    licht = t.rgb * t.rgb * ( ( 1.0 - smoothstep( 0.45, 1.0, hoch ) ) * ( 0.62 + mix( 0.38, -0.3, smoothstep( 0.3, 1.0, hoch ) ) * n.y )
      * smoothstep( 0.0, 0.06, q.y ) * ( 1.0 - smoothstep( 0.72, 0.97, q.y ) ) );
  }
  q = ${imBild(VERKEHRSLICHT)};
  if ( q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 && vCwGerade.y < 1.6 ) {
    vec2 a = textureLod( uVerkehrTex, q, 0.0 ).rg;
    a *= a * ( ( 1.0 - smoothstep( 0.7, 1.6, vCwGerade.y ) ) * ( 1.0 - smoothstep( 0.75, 1.0, q.y ) ) );
    licht += ${KEGEL_FARBE} * a.r + vec3( 1.0, 0.035, 0.02 ) * a.g;
  }
  return uLampe * licht;
}
#ifdef STANDARD
// So weit dreht sich der gespiegelte Strahl r über einen Bildpunkt (dahin, wohin er sich am meisten dreht): Auf einer ebenen
// Fläche fast gar nicht, an einer scharfen Kante um viele Grad. Wer dort nur in seiner Mitte nachsieht, was sich spiegelt,
// trifft eine Leuchte in einem Bildpunkt ganz und im nächsten gar nicht: Die Kante war eine Kette heller Punkte.
vec3 cwBreit( vec3 r ) {
  vec3 x = dFdx( r );
  vec3 y = dFdy( r );
  vec3 b = dot( x, y ) < 0.0 ? x - y : x + y;
  return b * sqrt( ( dot( x, x ) + dot( y, y ) ) / max( dot( b, b ), 1e-10 ) );
}
#endif
#if defined( PHYSICAL ) && ! defined( USE_SHEEN )
#define CW_GLANZ
uniform sampler2D uGlanzTex;
// Auf Lack und Glas des Tesla spiegeln sich die Leuchten selbst: Dort, wo der gespiegelte Strahl r auf ihrer Höhe ankommt,
// steht in der Karte, ob eine hängt (cwLeuchte). cwGlanz: das Mittel über den Bildpunkt, b aus cwBreit. Streicht der Strahl dort
// oben weiter als einen Meter, sieht der Shader an vier Stellen nach. Bei einer fernen Leuchte genügt dafür ein halbes Grad, sonst
// stand sie an der Kante des Kofferdeckels als Reihe kurzer Striche statt als feine Linie.
float cwLeuchte( vec3 r ) {
  if ( r.y <= 0.08 ) return 0.0;
  vec2 q = ${imBild(LICHTKARTE, '( vCwGerade.xz + r.xz * ( ( 5.5 - vCwGerade.y ) / r.y ) )')};
  if ( q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0 ) return 0.0;
  return pow( textureLod( uGlanzTex, vec2( q.x, q.y + uLichtRing ), 0.0 ).r, ${GLANZ_ENG.toFixed(1)} ) * smoothstep( 0.08, 0.3, r.y );
}
vec3 cwGlanz( vec3 r, vec3 b ) {
  if ( vCwGerade.y > 4.0 ) return vec3( 0.0 );
  float g = cwLeuchte( r );
  float y = max( r.y, 0.08 );
  vec2 weit = ( b.xz - r.xz * ( b.y / y ) ) * ( ( 5.5 - vCwGerade.y ) / y );
  if ( dot( weit, weit ) > 1.0 ) g = 0.25 * ( cwLeuchte( r - 0.375 * b ) + cwLeuchte( r - 0.125 * b ) + cwLeuchte( r + 0.125 * b ) + cwLeuchte( r + 0.375 * b ) );
  return vec3( 1.0, 0.86, 0.66 ) * ( uLampe * g );
}
#endif
`;
const SUN_FRAG = /* glsl */ `#define CW_SUN
${KEGEL_GLSL}uniform sampler2D uCloudTex;
uniform vec4 uCloudM;
uniform vec3 uCloud;
uniform highp sampler2DShadow uFarMap;
uniform vec4 uFar;
${SONNEN_UV}
varying vec3 vCwFar;
const vec3 cwWeiss = vec3(.96, 1.12, 1.38);
uniform float uSchneeWeg;
// Beim Tauen schauen die Wiesen stellenweise hervor. Gleiche Kachel für Feld, Büschel und Boden,
// fest an der Straße und unabhängig vom Wind. In der Ferne nur der mittlere Anteil gegen Flimmern.
float cwSchneeflecken() {
  float d = vCwSchnee;
  if (d <= 0. || d >= 1.) return d;
  float abstand = length(vCwGerade.xz);
  float nah = 1. - smoothstep(41., 112., abstand);
  if (nah <= 0.) return d;
  vec2 p = (vCwGerade.xz - vec2(0., uSchneeWeg)) / 128.;
  // Im grünen Kanal steckt die Maserung. Die kleinen Ausläufer der Flecken
  // verschwinden früher als die großen Inseln, damit die Ränder ruhig bleiben.
  float fern = smoothstep(9., 32., abstand);
  float gross = textureLod(uCloudTex, p, 2.4 + .45 * fern).g;
  float klein = textureLod(uCloudTex, p * 4., 1.7 + 1.9 * fern).g;
  float grenze = .08 + .84 * smoothstep(.29, .72, mix(gross, klein, .23 * (1. - fern)));
  float rand = .08 + .065 * fern;
  return mix(d, smoothstep(grenze - rand, grenze + rand, d), nah);
}
float cwFarLit = 1.0;
float cwSunAt() {
  vec2 q = ( vec2( dot( uCloudM.xy, vCwGerade.xz ), dot( uCloudM.zw, vCwGerade.xz ) ) + uCloud.xy ) * ${CLOUD.n}.0 + 0.5;
  vec2 i = floor( q );
  vec2 f = q - i;
  f = f * f * ( 3.0 - 2.0 * f );
  return 1.0 - uCloud.z * texture2D( uCloudTex, ( i + f - 0.5 ) / ${CLOUD.n}.0 ).r;
}
uniform sampler2D uLichtTex;
uniform float uLichtRing;
uniform sampler2D uVerkehrTex;
${LATERNEN_GLSL}`;
// Weite Schattenkarte: cwFarLit ist ihr Anteil der Sonne (an ihren eigenen Rändern läuft sie aus). Mit der feinen
// Karte gilt sie dort, wo diese ausläuft, linear überblendet (getShadow in world/sky.js, mit demselben Gewicht): Wo
// beide Schatten sehen, bleibt es ein voller Schatten, und wo die feine allein gilt, wird die weite gar nicht erst
// gefragt. Ohne feine Karte (Schatten aus) ist auch die weite aus; für den Fall rechnet sie hier selbst in cwSunK.
// cwSunK selbst bleibt sonst der Anteil unter den Wolken.
const SUN_FAR = /* glsl */ `
{
  vec3 cwFarX = dFdx( vCwFar );
  vec3 cwFarY = dFdy( vCwFar );
  float cwW = uFar.x * cwRand( vCwFar.xy, ${FAR_EDGE}, ${FAR_FAR}, uFar.z );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( cwRand( vDirectionalShadowCoord[ 0 ].xy, ${SHADOW_FADE.edge}, ${SHADOW_FADE.far}, uFar.z ) >= 1.0 ) cwW = 0.0;
  #endif
  if ( cwW > 0.0 ) {
    float cwLit = cwShadow( uFarMap, vec3( vCwFar.xy, vCwFar.z - uFar.y ), vec2( 1.0 / uFar.w ), cwFarX, cwFarY );
    cwFarLit = mix( 1.0, cwLit, cwW );
  }
  #if ! ( defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 )
    cwSunK *= cwFarLit;
  #endif
}
`;
const SUN_BEGIN = 'float cwSunK = cwSunAt();\n' + SUN_FAR
  + THREE.ShaderChunk.lights_fragment_begin.replace(SUN_LIGHT, SUN_LIGHT + '\n\t\tdirectLight.color *= cwSunK;');
if (!SUN_BEGIN.includes('directLight.color *= cwSunK;')) throw new Error('curve.js: three.js hat lights_fragment_begin geändert');

// Abblendlicht (cwKegel). Die Lage kommt aus der vorhandenen Sichtposition im Fragment. Damit bleibt das Licht in den
// Spiegeln beim Wagen und braucht weder eine neue Schattenkarte noch einen weiteren Durchgang.
const ABBLENDLICHT = /* glsl */ `
if (uLampe > 0.0) {
  outgoingLight += diffuseColor.rgb * (${KEGEL_FARBE} * cwKegel(cameraPosition - vViewPosition * mat3(viewMatrix)) + cwLaternen(inverseTransformDirection(normal, viewMatrix)));
  #ifdef CW_GLANZ
    #ifdef USE_CLEARCOAT
      float cwG = 0.8;
    #else
      float cwG = roughnessFactor < 0.5 ? 0.6 : 0.0;
    #endif
    vec3 cwR = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
    vec3 cwB = cwBreit(cwR);
    if (cwG > 0.0) outgoingLight += cwG * cwGlanz(cwR, cwB);
  #endif
}
// Kein Licht unter null: An den Umrissen rechnet die Kantenglättung auch neben der Fläche. Eine steil abfallende Eckenfarbe
// oder Deckkraft läuft dort unter null, und ein Viertel Bildpunkt davon zog den ganzen ins Schwarze. (Nicht mit max: Das
// machte aus „keine Zahl“ eine Null, und die Proben fänden so einen Fehler nicht mehr.)
outgoingLight = mix(outgoingLight, vec3(0.0), lessThan(outgoingLight, vec3(0.0)));
diffuseColor.a = clamp(diffuseColor.a, 0.0, 1.0);
#include <opaque_fragment>
`;

export function curve(material) {
  material.userData.curved = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCurve = curveUniforms.uCurve;
    shader.vertexShader = patchVertex(shader.vertexShader);
    // alles, was die Sonne beleuchtet, bekommt den Anteil cwSunK der Sonne an seiner Stelle (Wolkenschatten)
    if (shader.fragmentShader.includes(SUN_AT)) {
      Object.assign(shader.uniforms, sunUniforms);
      shader.vertexShader = SUN_VERT + shader.vertexShader;
      shader.fragmentShader = SUN_FRAG + shader.fragmentShader.replace(SUN_AT, SUN_BEGIN)
        .replace('#include <opaque_fragment>', ABBLENDLICHT);
    }
  };
  material.customProgramCacheKey = () => 'curved-world';
  return material;
}

// --- weiche Formen und Kontakt-AO (Stylized 3D, Paket B3) -----------------------------------------------------
// Organische Formen (Laubkronen, Büsche, Figuren) bekommen einen weichen Übergang vom Licht in den Schatten und ein
// schmales, warmes Kantenlicht; alles, was auf dem Boden steht, über dem breiten, weichen Verlauf der Vertexfarben
// ein schmales, kräftiges Kontakt-AO am Fuß. Beides hängt an einem Wert je Eckpunkt, cwForm (formWert): die Höhe h
// über dem Fuß des Bausteins in Bandbreiten des Kontakt-AO (ab 1 gibt es kein Band mehr, ohne Fuß steht 2 da; sonst
// wie gebaut, nur auf ±499 begrenzt: Der Shader mittelt h über jedes Dreieck, das stimmt nur, solange h an seinen
// Ecken nicht beschnitten ist, etwa an einem Stamm, der vom Boden bis in die Krone eine Fläche ist) plus 1000 mal
// die Weichheit in Hundertsteln (0 hart … 100 ganz weich: weicher Übergang und Kantenlicht in voller Stärke; die
// gröberen Formen der Pflanzen sind etwas weniger weich als die Nahform, damit sie unter diesem Licht so hell sind wie
// sie, world/kit/nature.js). Weil Bäume, Menschen und Häuser eines Stadtblocks in
// einem Netz liegen, geht das nur je Eckpunkt, nicht je Material. Nur Materialien mit weich() lesen den Wert
// (Pflanzen im Wind, mattes Material des Stadtbaukastens); jede Geometrie, die eines davon zeichnet, muss ihn tragen
// (fehlt ein Attribut, liest der Shader, was zuletzt an seiner Stelle stand). Hart und ohne Fuß rechnet der Shader
// genau wie Lambert.
export const WEICH = {
  // weicher Übergang: der Knick der Lambert-Formel rückt um diesen Anteil des Lichteinfalls in die Schattenseite,
  // f = max(0, (cos + w) / (1 + w)); Wolken- und Schlagschatten wirken unverändert weiter
  wrap: 0.3,
  // Kantenlicht: Anteil der Sonne (samt Wolken und Schatten) an einer Fläche, die streifend zum Blick steht und
  // der Sonne zugewandt ist; schmal ((1 − cos Blick)⁴) und warm
  rim: 0.32,
  farbe: [1, 0.8, 0.56],
  // Kontakt-AO: so viel dunkler ganz unten am Fuß, auf senkrechten Flächen (nach oben Schauendes, der Boden eines
  // Bausteins, bleibt); über eine Bandbreite (Höhe 0 … 1) läuft es als (1 − smoothstep)² aus
  fuss: 0.24,
};
/**
 * Kennzeichen für formWert: ein Mensch oder ein Tier. Weich wie jede organische Form, aber ohne das Korn der Oberflächen:
 * Es haftet am Ort und liefe über die Kleidung, wenn jemand geht, und auf Grün wird es zu Laub (ein grüner Pullover sah
 * aus wie eine Hecke). Im Shader die Weichheit 1,01, das ist im Bild dasselbe wie 1.
 */
export const FIGUR = 9;
/**
 * Weichheit von Standbildern und allem anderen, was rund, aber keine Pflanze ist: so weich wie Laub und mit dem Korn der
 * Oberflächen, aber ohne Blätter. An diesem Wert erkennt der Shader, dass Grün hier Farbe oder Patina ist (Standbilder aus
 * dunkler Bronze sahen aus wie Büsche).
 */
export const STANDBILD = 0.99;
/** Weichheit der Nadelbäume: An ihr erkennt der Shader, dass im Laub Zweige mit Nadeln hängen statt Blätter. */
export const NADEL = 0.97;
/** Blühende und herbstliche Kronen tragen dieselben Blätter, haben ihre Farbe aber schon vom Ortskalender. */
export const BUNTLAUB = 0.95;
/**
 * Weichheit der Halme und Blümchen im Rasen der Orte (kit/blumen.js rasen): weich, aber ohne die Struktur des Laubs. Zwischen
 * WIESE_NAH und WIESE_FERN (m) versinken sie im Boden. Weiter weg wären sie schmaler als ein Bildpunkt und flimmerten.
 */
export const WIESE = 0.98;
export const WIESE_NAH = 45;
export const WIESE_FERN = 80;
/**
 * Weichheit der Rinde: so gut wie hart, aber der Shader zieht das Korn zu Furchen in die Höhe. Auf Flächen, die nach oben
 * schauen, sind es die Halme von Reet und Rasen.
 */
export const RINDE = 0.02;
/** Reet trägt dieselben Halme wie RINDE. Das Vorzeichen trennt ein verschneites Dach von einem Baumstamm. */
export const REETDACH = -RINDE;
/** Weichheit der Dächer aus Ziegeln oder Schiefer und der Wände aus Backstein: hart, der Shader legt Steine darauf (STEINE). */
export const DACH = 0.01;
export const BACKSTEIN = 0.03;
/**
 * Ebenso Mauern aus Naturstein: Bruchstein, in Reihen verschieden breiter und hoher Steine, und Quader, gerade behauen. An der
 * Ecke einer Mauer aus Bruchstein sitzen Eckquader: Dort zählt ihre Weichheit von BRUCHSTEIN bis BRUCHSTEIN + ECKE an der Kante
 * hinauf, daran misst der Shader den Abstand von ihr (Bau, kit/citycore.js). GROSS dazu: Die Steine sind doppelt so groß, für
 * Burgen, die man nur von weitem sieht.
 */
export const BRUCHSTEIN = 0.04;
export const ECKE = 0.01;
export const QUADER = 0.06;
export const GROSS = 0.03;
// Alle Arten von Mauern, die auch rund sein können (rundmauer). Was weicher ist als HART, ist eine organische Form
const MAUERN = [BACKSTEIN, BRUCHSTEIN, QUADER, BRUCHSTEIN + GROSS, QUADER + GROSS];
// Glattes Dach aus Metall oder Stoff. Bleibt glatt, trägt im Winter aber Schnee.
export const STOFFDACH = 0.10;
// Eine Kuppel bleibt an der Flanke frei und trägt auch oben weniger Schnee als ein Satteldach.
export const KUPPEL = -STOFFDACH;
// Beide bleiben im Sommer glatt. Der Hang taut wie die Wiese im Tal,
// die geschnittene Hecke trägt Schnee auf der Oberseite.
export const HANG = -0.03;
export const HECKE = -0.04;
export const HART = 0.105;
/**
 * Dachziegel und Backsteine, in Metern: breit, hoch (die sichtbare Höhe einer Reihe), jede zweite Reihe um einen halben
 * Stein versetzt. Größer als in Wirklichkeit, wie an einem Modellhaus, sonst sähe man sie nur aus nächster Nähe.
 * Ziegel sind unten rund: rund ist, wie weit die Kante bis zur Fuge steigt (Anteil der Reihe), schatten liegt unter der
 * Kante, licht auf ihr, beides läuft auf tief (Anteil der Reihe) aus. Backsteine haben eine Fuge aus Mörtel: so dick (m),
 * so deutlich, in dieser Farbe. bunt: so verschieden hell sind die Steine. Im Mittel bleibt die Fläche so hell, wie sie
 * gefärbt ist (steine-test).
 * Naturstein: Die Fugen liegen tiefer als die Steine, dort ist die Farbe der Wand um fuge dunkler. streu verschiebt sie quer
 * und in der Höhe (Anteil eines Steins, im Ganzen), spalt ist der Anteil der Steine, die flach geteilt sind, rund (m) macht die
 * Ecken um rundung (Anteil einer Reihe) runder. warm: so verschieden gelblich oder bläulich sind die Steine. Oben auf jedem
 * liegt licht, unten schatten, beides läuft auf tief (Anteil der Reihe) aus. ecke: Eckquader sind lang oder kurz (Anteile der
 * Breite eines Steins, von Reihe zu Reihe im Wechsel, über Eck umgekehrt) und um hell heller. So weit wie saum misst der Shader
 * den Abstand von der Ecke, das ist etwas mehr als der längste: Sonst fehlte ihm die äußere Hälfte seiner Fuge.
 */
export const STEINE = {
  dach: { breit: 0.44, hoch: 0.4, rund: 0.44, schatten: 0.42, licht: 0.18, tief: 0.32, bunt: 0.1 },
  wand: { breit: 0.5, hoch: 0.2, dick: 0.024, fuge: 0.5, moertel: [0.55, 0.5, 0.44], bunt: 0.13 },
  bruch: { breit: 0.95, hoch: 0.5, dick: 0.05, fuge: 0.42, streu: [0.5, 0.36], spalt: 0.24, rund: 0.17, rundung: 0.13, bunt: 0.17, warm: 0.07, licht: 0.12, schatten: 0.2, tief: 0.3 },
  quader: { breit: 1.15, hoch: 0.55, dick: 0.035, fuge: 0.36, streu: [0.12, 0], spalt: 0, rund: 0.06, rundung: 0.04, bunt: 0.09, warm: 0.04, licht: 0.07, schatten: 0.1, tief: 0.16 },
  gross: 2,
  ecke: { lang: 1.2, kurz: 0.7, saum: 1.4, hell: 0.1 },
  // Kleiner als nah Bildpunkte je Stein läuft das Muster aus, bei weg ist es verschwunden (sonst flimmert es)
  nah: 5, weg: 2.2,
};
// Darüber (in Hundertsteln) steht bei einer runden Mauer, welche (MAUERN, je VIERTEL Werte) und wie viele Steine ein Viertel
// ihres Umfangs hat
const RUND = 1.05;
const VIERTEL = 44;
/** So groß (m) sind die Steine einer Mauer: breit und hoch, art aus MAUERN. */
export const verband = (art) => {
  const { breit, hoch } = art === BACKSTEIN ? STEINE.wand : MAUERN.indexOf(art) % 2 ? STEINE.bruch : STEINE.quader;
  const mal = art > QUADER ? STEINE.gross : 1;
  return { breit: breit * mal, hoch: hoch * mal };
};
/**
 * Weichheit einer runden Mauer mit dem Halbmesser r (m), etwa an den Türmen des Holstentors: hart wie art, die gerade Mauer
 * derselben Art. Den Ort quer misst der Shader dort am Winkel (WEICH_BEGIN) und braucht dafür den Umfang. Ein Viertel hat
 * ganze Steine (höchstens 44, Backstein bis 14 m Halbmesser), so geht der Verband rundum auf.
 */
export const rundmauer = (r, art = BACKSTEIN) =>
  RUND + (VIERTEL * MAUERN.indexOf(art) + Math.min(Math.max(Math.round((Math.PI * r) / 2 / verband(art).breit), 1), VIERTEL)) / 100;
// Zuschlag auf die Tausender von cwForm: Diese Fläche wird nachts angestrahlt (STRAHLER)
const ANGESTRAHLT = 400;
/**
 * cwForm eines Eckpunkts: h = Höhe über dem Fuß in Bandbreiten (null: ohne Kontakt-AO); grad: Weichheit 0 … 1
 * (true: 1, organische Form; false: hart), in Hundertsteln, sonst FIGUR oder rundmauer(r, art) oder ein negatives Materialkennzeichen; strahler: nachts angestrahlt.
 */
export function formWert(h, grad, strahler = false) {
  const n = grad === FIGUR ? 101 : Math.round((grad === REETDACH || grad === KUPPEL || grad === HANG || grad === HECKE || grad > RUND ? grad : Math.min(Math.max(Number(grad) || 0, 0), 1)) * 100);
  return (h === null ? 2 : Math.min(Math.max(h, -499), 499)) + 1000 * (strahler ? n + ANGESTRAHLT : n);
}
const tausender = (v) => Math.floor((v + 500) / 1000);
/** Wird diese Fläche nachts angestrahlt? (v = ihr Wert cwForm) */
export const istAngestrahlt = (v) => tausender(v) > ANGESTRAHLT - 50;
// (Hundertstel: erst die Weichheit, über RUND die runden Mauern)
const hundertstel = (v) => (istAngestrahlt(v) ? tausender(v) - ANGESTRAHLT : tausender(v));
/** Weichheit (0 … 1, bei FIGUR 1,01, negativ für REETDACH, KUPPEL, HANG und HECKE) eines Werts cwForm. Eine runde Mauer hat die ihrer Art (MAUERN), wie eine gerade. */
export const weichheit = (v) => {
  const n = hundertstel(v);
  return n > 100 * RUND ? MAUERN[Math.floor((n - 100 * RUND - 0.5) / VIERTEL)] : n / 100;
};
/** Wie viele Steine ein Viertel des Umfangs hat, wenn cwForm v eine runde Mauer ist (rundmauer), sonst 0. */
export const steineImViertel = (v) => {
  const n = Math.round(hundertstel(v) - 100 * RUND);
  return n > 0 ? ((n - 1) % VIERTEL) + 1 : 0;
};
/** Ist cwForm v eine organische (weiche) Form? (Dach, Rinde und Mauern sind es nicht) */
export const istWeich = (v) => weichheit(v) > HART;
/**
 * Burgen, Dome, Rathäuser und Türme stehen nachts im Licht von Strahlern (landmark in world/kit/wahrzeichen-liste.js): warm
 * (farbe), unten am hellsten (stark), nach je halb Bandbreiten Höhe um die Hälfte dunkler, aber nie unter oben, und was
 * unter dem Fuß liegt (der Fels unter der Burg), bekommt einen Schimmer, der nach je unten Bandbreiten um die Hälfte abnimmt.
 * Dächer bekommen fast nichts, die Wand zur Straße mehr als die Seiten (seite), so bleibt der Bau plastisch. Vor dunklem
 * Stein (Kölner Dom) stehen stärkere Strahler als vor hellem: Gerechnet wird mit der Wurzel seiner Farbe.
 * Alle abstand Meter steht einer am Fuß der Wand. Sein Lichtkegel ist dort lampe Meter breit und wächst je Bandbreite um
 * kegel; dazwischen bleibt der Anteil zwischen, im Kegel kommt fuss dazu, nach je fussHalb Bandbreiten um die Hälfte
 * weniger. Weiter oben laufen die Kegel ineinander.
 * Keine Lichtquelle und kein Durchgang: ein Kennzeichen je Eckpunkt (formWert) und ein Stück im Shader, das nur nachts und
 * nur auf diesen Bauten rechnet.
 */
export const STRAHLER = {
  farbe: [1.0, 0.72, 0.4], stark: 0.5, halb: 45, oben: 0.24, unten: 14, seite: 0.55,
  abstand: 8, lampe: 0.8, kegel: 0.09, zwischen: 0.36, fuss: 0.9, fussHalb: 18,
};
// x: wrap, y: Kantenlicht, z: Kontakt-AO (geteilt von allen weichen Materialien, der Prüfstand darf sie stellen)
export const weichUniforms = {
  uWeich: { value: new THREE.Vector4(WEICH.wrap, WEICH.rim, WEICH.fuss, 0) },
  uWeichFarbe: { value: new THREE.Vector3(...WEICH.farbe) },
};
/**
 * Die Jahreszeit am Wagen (xxl/bodenfarbe.js stellt sie in jedem Bild). uWiese: um so viel (Rot, Grün, Blau) ist Rasen heute
 * anders als im Sommer, w: Rot je Grün der Wiese (gelber wird davon kein Rasen, der es nicht schon war), 0: wie im Sommer.
 * uLaub: dasselbe für das Laub, hell im Frühling.
 */
export const naturUniforms = { uWiese: { value: new THREE.Vector4(1, 1, 1, 0) }, uLaub: { value: new THREE.Vector3(1, 1, 1) } };
// Rechnung je Bildpunkt (Korrektur nach der Laptop-Messung von B3, 11.12.2026: der Wald kostete im Cockpit bis
// +0,7 ms): Die Werte je Eckpunkt reisen als ein vec4 (vCw: Weichheit, Höhe über dem Fuß, senkrecht, quer) statt als
// float und vec2, und der Shader überspringt, was nichts ändert: harte Flächen (Weichheit 0, Häuser, Straßenmöbel)
// rechnen Lambert ohne Übergang und Kantenlicht, auf der Schattenseite weicher Formen (cos ≤ −0,15) entfällt das
// Kantenlicht, und über einer Bandbreite (fast alles außer dem Fuß) das Kontakt-AO. Überall kommt dasselbe heraus
// wie mit der vollen Rechnung (wrap 0: (cos + 0) / (1 + 0) = cos, Kantenlicht 0; saturate 0: Kantenlicht 0; Höhe
// ab 1: smoothstep 1, Faktor genau 1), das Bild bleibt also gleich.
const WEICH_VERT = `#define CW_WEICH
attribute float cwForm;
uniform vec4 uWeich;
varying vec4 vCw;
float cwWeich;
`;
const WEICH_FRAG = `#define CW_WEICH
uniform vec4 uWeich;
uniform vec3 uWeichFarbe;
uniform vec4 uWiese;
uniform vec3 uLaub;
varying vec4 vCw;
`;
const W_BEGIN = '#include <begin_vertex>';
const KORN = 0.215; // Körnung der Struktur auf Laub, Stein und Putz: vCwOrt ist der Ort im Modell (m) mal diese Zahl
// vCw.x: Weichheit 0 … 1; vCw.y: Höhe über dem Fuß (Bandbreiten); vCw.z: wie senkrecht die Fläche steht (1 Wand …
// 0 Boden); vCw.w: Ort quer über Dach oder Mauer (m); cwWeich: dieselbe Weichheit für die Schattenabfrage im
// Vertex-Shader (world/sky.js)
// (ab 1000: dieselbe Höhe einer Fläche, die nachts angestrahlt wird, formWert)
const WEICH_BEGIN = `
float cwN = floor( ( cwForm + 500.0 ) / 1000.0 );
float cwHoch = cwForm - 1000.0 * cwN;
if ( cwN > ${(ANGESTRAHLT - 50).toFixed(1)} ) {
  cwN -= ${ANGESTRAHLT.toFixed(1)};
  cwHoch += 1000.0;
}
// Runde Mauer (rundmauer): Ein Viertel ihres Umfangs ist so lang (m, ganze Steine)
float cwViertel = 0.0;
if ( cwN > ${(RUND * 100).toFixed(1)} ) {
  cwN -= ${(RUND * 100).toFixed(1)};
  float cwMauer = floor( ( cwN - 0.5 ) / ${VIERTEL.toFixed(1)} );
  cwViertel = cwN - ${VIERTEL.toFixed(1)} * cwMauer;
  ${MAUERN.map((art, i) => `if ( cwMauer == ${i.toFixed(1)} ) { cwViertel *= ${verband(art).breit.toFixed(7)}; cwN = ${(art * 100).toFixed(1)}; }`).join('\n  else ')}
}
bool cwHart = cwN < ${(HART * 100).toFixed(1)};
cwWeich = cwHart ? 0.0 : cwN * 0.01;
#ifdef CW_SUN
  // Ort der Struktur im Modellraum, vor Biegung und Wind: Das Muster haftet am Baum. Menschen und Tiere (FIGUR) haben
  // keinen, damit auch keine Richtung (cwS = 0) und keine Struktur.
  vCwOrt = cwN > 100.0 ? vec3( 0.0 ) : position * ${KORN.toFixed(3)};
#endif
vCw = vec4( cwN * 0.01, cwHoch, 1.0 - max( objectNormal.y, 0.0 ), 0.0 );
// Dach und Mauer: der Ort quer über die Fläche in Metern. Aus der Normalen der Ecke ist er genau; aus Ableitungen
// zitterte er mitten im Ort um Meter, denn dort liegen die Häuser einige hundert Meter vom Ursprung.
if ( cwHart && cwN > 0.0 && cwN != ${(RINDE * 100).toFixed(1)} )
  vCw.w = dot( position.xz, vec2( objectNormal.z, - objectNormal.x ) ) / max( length( objectNormal.xz ), 1e-4 );
// Um einen runden Turm herum steht dieser Ort still, dort zählt der Winkel. Er läuft auf beiden Seiten gleich nach vorn: So
// gibt es keine Stelle, an der er von einem Umlauf in den nächsten springt. Mauern aus Naturstein sind nirgends gleich, sie
// laufen vorn durch und kehren an den Seiten um: Dort fiele es auf, wenn sich die Steine spiegeln.
if ( cwViertel > 0.0 ) {
  vec2 cwUm = cwN > ${(BACKSTEIN * 100 + 0.5).toFixed(1)} ? objectNormal.xz : objectNormal.zx;
  vCw.w = cwViertel * ${(2 / Math.PI).toFixed(7)} * atan( cwUm.x, max( abs( cwUm.y ), 1e-5 ) );
}
// Halme und Blümchen im Rasen: In der Ferne versinken sie
if ( cwN == ${(WIESE * 100).toFixed(1)} )
  transformed.y -= 0.4 * smoothstep( ${WIESE_NAH.toFixed(1)}, ${WIESE_FERN.toFixed(1)}, distance( cameraPosition, ( modelMatrix * vec4( transformed, 1.0 ) ).xyz ) );
`;
const W_PARS = '#include <lights_lambert_pars_fragment>';
// Lambert wie three.js (RE_Direct_Lambert), mit weichem Übergang und Kantenlicht, wo vCw.x = 1 ist
const f3 = (v) => v.toFixed(3);
const f7 = (v) => v.toFixed(7);
const { dach: ZIEGEL, wand: MAUER, bruch: BRUCH, quader: BLOCK, ecke: ECKSTEIN } = STEINE;
// (Angaben beider Natursteine: im Shader wählt cwBlock)
const beide = (wert) => `mix( ${wert(BRUCH)}, ${wert(BLOCK)}, cwBlock )`;
const beideV = (a, b) => beide((S) => `vec2( ${f7(a(S))}, ${f7(b(S))} )`);
const beideF = (a) => beide((S) => f3(a(S)));
/**
 * So viel dunkler machen Fugen und Schatten eine Mauer aus Naturstein im Mittel: ein fester Teil, einer für den Anteil der
 * waagerechten Fugen (halb so groß bei GROSS), und dasselbe noch einmal für die senkrechten, die früher auslaufen.
 */
const mittelNatur = ({ breit, hoch, dick, fuge, spalt, rund, rundung, licht, schatten, tief }) => {
  const [quer, auf, ecken] = [dick / breit, (dick / hoch) * (1 + spalt), ((4 / 3) * rundung * rund) / breit];
  return `vec4( ${[((schatten - licht) * tief) / 8, fuge * auf, fuge * ecken, fuge * (quer - auf * (quer + ecken))].map(f7).join(', ')} )`;
};
/**
 * Dachziegel und Backsteine (STEINE), nur auf Flächen mit ihrem Kennzeichen. ort: quer über die Fläche und auf ihr nach
 * oben (m), schritt: so weit geht es in beidem von einem Bildpunkt zum nächsten. Wo sich die Fläche rundet (Hausecke,
 * Rohr auf dem First), läuft der Ort schneller als der Bildpunkt, dort bleibt sie glatt. Ohne Textur. Keine Kante ist
 * schmaler als ein Bildpunkt, sonst flimmerte sie.
 */
const STEINE_GLSL = /* glsl */ `
#ifdef CW_SUN
// So hoch liegt die Unterkante eines Ziegels und so steil steigt sie dort, u: Ort in ihm 0 … 1
vec2 cwRund( float u ) {
  u = abs( u - 0.5 );
  float q = u * u;
  return ${f3(ZIEGEL.rund)} * vec2( q * ( 1.6 + 9.6 * q ), u * ( 3.2 + 38.4 * q ) );
}
float cwAus( float weit ) {
  weit = clamp( 1.0 - weit * ${f3(1 / ZIEGEL.tief)}, 0.0, 1.0 );
  return weit * weit;
}
// So viel heller oder dunkler ist der Stein p, −0,5 … 0,5; am Rand nicht (rand: Abstand dorthin in Bildpunkten)
float cwBunt( vec2 p, float rand ) {
  vec3 q = fract( p.xyx * 0.1031 );
  q += dot( q, q.yzx + 33.33 );
  return ( fract( ( q.x + q.y ) * q.z ) - 0.5 ) * clamp( rand, 0.0, 1.0 );
}
// Drei Zahlen 0 … 1 zu einer Stelle p, immer dieselben
vec3 cwWurf( vec2 p ) {
  vec3 q = fract( p.xyx * vec3( 0.1031, 0.1030, 0.0973 ) );
  q += dot( q, q.yxz + 33.33 );
  return fract( ( q.xxy + q.yzz ) * q.zyx );
}
// Bruchstein und Quader. seite: 1 auf einer Wand, die längs z steht, 0 auf einer längs x (die Eckquader sind auf der einen
// lang, wo sie auf der anderen kurz sind)
vec3 cwNatur( vec3 farbe, vec2 ort, vec2 schritt, float seite ) {
  if ( vCw.z < 0.5 ) return farbe;
  float art = vCw.x > ${f3(BRUCHSTEIN + GROSS - 0.005)} ? vCw.x - ${f3(GROSS)} : vCw.x;
  float cwBlock = art > ${f3(QUADER - 0.005)} ? 1.0 : 0.0;
  float klein = art < vCw.x ? ${f3(1 / STEINE.gross)} : 1.0;
  vec2 mass = klein * ${beideV((S) => 1 / S.breit, (S) => 1 / S.hoch)};
  // (alles Weitere in Steinen) so viele deckt ein Bildpunkt
  vec2 px = max( schritt * mass, 0.001 );
  vec2 da = 1.0 - smoothstep( vec2( ${f3(1 / STEINE.nah)} ), vec2( ${f3(1 / STEINE.weg)} ), px );
  if ( da.y <= 0.0 ) return farbe;
  ort *= mass;
  // Die nächste Fuge zwischen zwei Reihen, auf: so weit ist es von ihr hinauf
  vec2 streu = ${beideV((S) => S.streu[0], (S) => S.streu[1])};
  float reihe = floor( ort.y + 0.5 );
  float auf = ort.y - reihe - streu.y * ( fract( reihe * 0.6180340 ) - 0.5 );
  if ( auf < 0.0 ) reihe -= 1.0;
  // Die nächste Fuge zwischen zwei Steinen dieser Reihe, quer: so weit ist es von ihr nach rechts
  float x = ort.x + 0.5 * mod( reihe, 2.0 );
  float spalte = floor( x + 0.5 );
  float quer = x - spalte - streu.x * ( cwWurf( vec2( spalte, reihe ) ).z - 0.5 );
  if ( quer < 0.0 ) spalte -= 1.0;
  quer = abs( quer );
  vec3 wurf = cwWurf( vec2( spalte, reihe ) );
  // Eckquader: so viele Steine weit ist es bis zur Ecke der Wand
  float eck = 0.0;
  if ( art > ${f3(BRUCHSTEIN)} + 1e-4 && cwBlock < 0.5 ) {
    float weg = ( ${f3(BRUCHSTEIN + ECKE)} - art ) * ${f3(ECKSTEIN.saum / ECKE)};
    float bis = weg - ( mod( reihe + seite, 2.0 ) < 0.5 ? ${f3(ECKSTEIN.lang)} : ${f3(ECKSTEIN.kurz)} );
    if ( bis < 0.0 ) {
      quer = - bis;
      eck = 1.0;
      wurf = vec3( cwWurf( vec2( 71.0, reihe ) ).xy, 0.0 );
    } else quer = min( quer, bis );
  }
  // Flach geteilt: Dort liegt noch eine Fuge in der Mitte der Reihe. Zur nächsten senkrechten läuft sie aus, denn ist die schmaler
  // als ein Bildpunkt und blass, endete die Linie sonst mitten in der Wand
  float da2 = 1.0;
  if ( wurf.z > ${beideF((S) => 1 - S.spalt)} ) {
    float mitte = ort.y - reihe - 0.5;
    if ( abs( mitte ) < abs( auf ) ) {
      auf = mitte;
      da2 = clamp( quer / px.x, 0.0, 1.0 );
    }
    if ( mitte > 0.0 ) wurf = wurf.yxz;
  }
  vec2 zur = vec2( quer, abs( auf ) );
  float rand = clamp( min( zur.x / px.x, zur.y / px.y ), 0.0, 1.0 );
  // Fuge mit weichem Rand, wenigstens einen Bildpunkt breit und dann entsprechend blasser. Neben einer senkrechten wird die
  // waagerechte breiter, das macht die Ecken der Steine rund
  vec2 dick = ${beideF((S) => S.dick)} * mass;
  float rund = max( 1.0 - zur.x * ${beideF((S) => S.breit / S.rund)}, 0.0 );
  zur.y -= da.x * ${beideF((S) => S.rundung)} * rund * rund;
  vec2 weit = max( px, dick );
  vec2 fuge = clamp( ( 0.5 * dick - zur ) / weit + 0.5, 0.0, 1.0 ) * 4.0 * dick * weit / ( ( dick + weit ) * ( dick + weit ) );
  fuge *= vec2( da.x, da2 );
  // Oben auf dem Stein liegt Licht, unten Schatten
  float hoch = clamp( auf / max( px.y, dick.y ), -1.0, 1.0 );
  float saum = max( 1.0 - abs( auf ) * ${beideF((S) => 1 / S.tief)}, 0.0 );
  float hell = da2 * saum * saum * ( hoch > 0.0 ? - ${beideF((S) => S.schatten)} * hoch : - ${beideF((S) => S.licht)} * hoch );
  hell += ${beideF((S) => 2 * S.bunt)} * da.x * rand * ( wurf.x - 0.5 ) * ( 1.0 - 0.5 * eck ) + ${f3(ECKSTEIN.hell)} * eck;
  float gelb = ${beideF((S) => 2 * S.warm)} * da.x * rand * ( wurf.y - 0.5 );
  hell -= ${beideF((S) => S.fuge)} * ( fuge.x + fuge.y - fuge.x * fuge.y );
  // (abzüglich des Mittels über die Wand: So hell, wie sie von weitem ist, ist sie auch aus der Nähe)
  hell += dot( ${beide(mittelNatur)}, vec4( 1.0, klein, da.x, da.x * klein ) );
  return farbe * ( 1.0 + da.y * ( hell + gelb * vec3( 1.0, 0.1, -1.0 ) ) );
}
vec3 cwSteine( vec3 farbe, vec2 ort, vec2 schritt, float seite ) {
  if ( vCw.x > ${f3(BACKSTEIN + 0.005)} ) return cwNatur( farbe, ort, schritt, seite );
  bool dach = vCw.x < ${f3((DACH + BACKSTEIN) / 2)};
  // (Traufkante, Ortgang und Untersicht stehen senkrecht oder schauen nach unten, ein flaches Dach trägt keine Ziegel.
  // Eine Mauer darf sich etwas zurücklehnen wie der Fuß eines Turms)
  if ( dach ? vCw.z < 0.02 || vCw.z > 0.92 : vCw.z < 0.9 ) return farbe;
  vec2 mass = dach ? vec2( ${f7(1 / ZIEGEL.breit)}, ${f7(1 / ZIEGEL.hoch)} ) : vec2( ${f7(1 / MAUER.breit)}, ${f7(1 / MAUER.hoch)} );
  // so viele Steine deckt ein Bildpunkt
  vec2 px = max( schritt * mass, 0.001 );
  vec2 da = 1.0 - smoothstep( vec2( ${f3(1 / STEINE.nah)} ), vec2( ${f3(1 / STEINE.weg)} ), px );
  if ( da.y <= 0.0 ) return farbe;
  ort *= mass;
  float reihe = floor( ort.y );
  float y = ort.y - reihe;
  // quer in dieser Reihe und in der darunter
  float halb = 0.5 * mod( reihe, 2.0 );
  vec2 x = vec2( ort.x + halb, ort.x + 0.5 - halb );
  vec2 rand = 0.5 - abs( fract( x ) - 0.5 );
  if ( ! dach ) {
    // Fuge mit weichem Rand, wenigstens einen Bildpunkt breit und dann entsprechend blasser
    vec2 dick = ${f3(MAUER.dick)} * mass;
    vec2 weit = max( px, dick );
    vec2 zur = vec2( rand.x, 0.5 - abs( y - 0.5 ) );
    vec2 fuge = clamp( ( 0.5 * dick - zur ) / weit + 0.5, 0.0, 1.0 ) * 4.0 * dick * weit / ( ( dick + weit ) * ( dick + weit ) );
    fuge.x *= da.x;
    // (abzüglich des Mittels über die Wand: So hell und so rot, wie sie von weitem ist, ist sie auch aus der Nähe)
    vec2 anteil = dick * vec2( da.x, 1.0 );
    float f = fuge.x + fuge.y - fuge.x * fuge.y - ( anteil.x + anteil.y - anteil.x * anteil.y );
    farbe *= 1.0 + ${f3(2 * MAUER.bunt)} * da.x * da.y * cwBunt( vec2( floor( x.x ), reihe ), min( zur.x / px.x, zur.y / px.y ) );
    return farbe + ( ${f3(MAUER.fuge)} * da.y * f ) * ( vec3( ${MAUER.moertel.map(f3).join(', ')} ) - farbe );
  }
  // Über der Kante liegt ein Ziegel dieser Reihe, darunter der aus der Reihe davor in ihrem Schatten. Wo man die Fugen
  // nicht mehr sieht, läuft die Kante gerade auf ihrer mittleren Höhe.
  vec2 hier = mix( vec2( ${f3(ZIEGEL.rund * (1.6 / 12 + 9.6 / 80))}, 0.0 ), cwRund( fract( x.x ) ), da.x );
  vec2 drueber = mix( vec2( ${f3(ZIEGEL.rund * (1.6 / 12 + 9.6 / 80))}, 0.0 ), cwRund( fract( x.y ) ), da.x );
  // so breit ist die Kante: ein Bildpunkt, wo sie steil steigt entsprechend mehr
  vec2 weich = max( px.y + px.x * vec2( hier.y, drueber.y ), 0.03 );
  vec2 kante = vec2( hier.x, drueber.x ) + 0.5 * weich;
  float oben = clamp( ( y - kante.x ) / weich.x + 0.5, 0.0, 1.0 );
  float hell = mix( - ${f3(ZIEGEL.schatten)} * cwAus( kante.x - y ),
    ${f3(ZIEGEL.licht)} * cwAus( y - kante.x ) - ${f3(ZIEGEL.schatten)} * cwAus( 1.0 + kante.y - y ), oben );
  hell += ${f3(2 * ZIEGEL.bunt)} * da.x * mix( cwBunt( vec2( floor( x.y ), reihe - 1.0 ), rand.y / px.x ), cwBunt( vec2( floor( x.x ), reihe ), rand.x / px.x ), oben );
  return farbe * ( 1.0 + da.y * ( hell + ${f3(((ZIEGEL.schatten - ZIEGEL.licht) * ZIEGEL.tief) / 3)} ) );
}
#endif
`;
const WEICH_DIRECT = STEINE_GLSL + /* glsl */ `
void RE_Direct_Weich( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float cwD = dot( geometryNormal, directLight.direction );
	vec3 irradiance;
	if ( vCw.x > ${HART} ) {
		float cwW = uWeich.x * vCw.x;
		float dotNL = saturate( ( cwD + cwW ) / ( 1.0 + cwW ) );
		irradiance = dotNL * directLight.color;
		float cwS = saturate( cwD * 2.0 + 0.3 );
		if ( cwS > 0.0 ) {
			float cwV = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
			cwV *= cwV;
			irradiance += ( uWeich.y * vCw.x * cwV * cwV * cwS ) * directLight.color * uWeichFarbe;
		}
	} else {
		irradiance = saturate( cwD ) * directLight.color;
	}
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Weich
`;
const W_COLOR = '#include <color_fragment>';
const WEICH_FUSS = /* glsl */ `
#ifdef CW_SUN
  // Die Struktur liegt von drei Seiten auf der Form, jede Fläche nimmt die Seite, zu der sie wirklich schaut (aus den
  // Ableitungen, nicht aus den weichen Normalen). Eine einzige schräge Projektion zog Streifen auf Flächen längs zu ihr.
  vec3 cwFlaeche = cross( dFdx( vCwOrt ), dFdy( vCwOrt ) );
  vec3 cwA = abs( cwFlaeche );
  cwA /= max( cwA.x + cwA.y + cwA.z, 1e-20 );
  cwA *= cwA;
  cwA *= cwA;
  // (an einer Kante genau längs zum Blick ist die Summe 0; 0/0 gab dort schwarze Punkte)
  float cwS = cwA.x + cwA.y + cwA.z;
  float blatt = cwS > 0.0 && vCw.x > ${HART} ? vCw.x * step(0.0075, abs(vCw.x - ${((STANDBILD + WIESE) / 2).toFixed(4)})) * step(1.02 * diffuseColor.r, diffuseColor.g) * step(diffuseColor.b, diffuseColor.g) : 0.0;
  // Blüte und Herbstlaub haben das Blattmuster, aber nicht die Farbkorrektur für grünes Laub.
  float cwLaubMuster = cwS > 0.0 && abs(vCw.x - ${BUNTLAUB}) < .004 ? 1.0 : blatt;
  // An Stämmen ist sie in die Höhe gezogen, das sind die Furchen der Rinde
  bool cwRinde = abs( abs(vCw.x) - ${RINDE} ) < 0.005;
  vec3 cwOrt = cwRinde ? vCwOrt * vec3( 1.4, 0.2, 1.4 ) : vCwOrt;
  vec2 cwU = cwOrt.zy;
  vec2 cwV = cwOrt.xz + 0.37;
  vec2 cwW = cwOrt.xy + 0.71;
  vec4 cwWas = vec4( 0.0, 1.0, 0.0, 0.0 );
  if ( cwLaubMuster > 0.0 ) {
    // Laub trägt Blätter, Nadelbäume tragen Zweige (oberflaeche.js), auf jeder Fläche nur von einer Seite: Zwei solche Muster
    // übereinander wären ein Fleck. Die Zweige hängen auch auf dem schrägen Dach einer Fichte nach unten. Umgeschaltet wird
    // nicht genau bei 45 Grad: Dort stehen die Ecken von Hecken, und die Rundung entschiede für jeden Bildpunkt anders
    bool cwNadel = abs( vCw.x - ${NADEL} ) < 0.005;
    cwU = ( cwA.y > ( cwNadel ? 3.68 : 0.92 ) * max( cwA.x, cwA.z ) ? cwV : cwA.x > 1.15 * cwA.z ? cwU : cwW ) * ( cwNadel ? vec2( 1.5, 1.1 ) : vec2( 1.6 ) );
    cwV = cwU;
    cwW = cwU;
    cwWas = cwNadel ? vec4( 0.0, 0.0, 0.0, 1.0 ) : vec4( 0.0, 0.0, 1.0, 0.0 );
  }
  float maserung = cwS > 0.0 ? dot( texture2D( uCloudTex, cwU ) * cwA.x + texture2D( uCloudTex, cwV ) * cwA.y + texture2D( uCloudTex, cwW ) * cwA.z, cwWas ) / cwS - 0.5 : 0.0;
  // Die Jahreszeit (naturUniforms)
  vec3 cwNatur = diffuseColor.rgb;
  // (ob etwas grün ist, entscheidet die Farbe des Modells: Im Winter färbt uWiese den Rasen so strohig, dass der Schnee ihn
  // nicht mehr als Rasen erkannte. Um die Kirche in Elend blieb er im Januar grün, 2.1.2027)
  bool cwGruen = diffuseColor.g > 1.07 * max( diffuseColor.r, diffuseColor.b );
  if ( blatt > 0.0 && abs( vCw.x - ${NADEL} ) >= .005 ) {
    // junges Laub (eine Birke ist schon im Sommer hell und gelblich grün, gelb wird sie davon nicht)
    cwNatur = cwNatur * mix( uLaub, vec3( 1.0 ), smoothstep( 0.2, 0.55, diffuseColor.g ) );
    cwNatur.r = min( cwNatur.r, cwNatur.g * max( 0.82, diffuseColor.r / diffuseColor.g ) );
  } else if ( uWiese.w > 0.0 && ( cwRinde || abs( vCw.x - ${HANG} ) < .004 || abs( vCw.x - ${WIESE} ) < .004 ) ) {
    // Rasen der Orte, Halme und die Wiesen an den Bergen: alles Grüne, das nach oben schaut. Gemähter Rasen im Ort bleibt
    // grüner als die Weide draußen
    if ( cwGruen && ( ! cwRinde || cwFlaeche.y > .08 * length( cwFlaeche ) ) ) {
      cwNatur = cwNatur * mix( vec3( 1.0 ), uWiese.rgb, cwRinde ? 0.7 : 1.0 );
      cwNatur.r = min( cwNatur.r, cwNatur.g * max( uWiese.w, diffuseColor.r / diffuseColor.g ) );
    }
  }
  diffuseColor.rgb = cwNatur;
  diffuseColor.rgb *= 1.0 + maserung * ( cwLaubMuster > 0.0 ? cwLaubMuster * vec3( 1.45, 1.3, 0.95 ) : vec3( cwRinde ? 1.1 : 0.28 ) );
  diffuseColor.rgb *= vec3(1.0 + blatt * 0.40, 1.0 + blatt * 0.10, 1.0);
  // (die Ableitungen stehen vor dem if: In einem Zweig je Bildpunkt gelten sie nicht)
  vec2 cwPlatz = vec2( vCw.w, vCwOrt.y * ${f3(1 / KORN)} / sqrt( max( vCw.z * ( 2.0 - vCw.z ), 1e-4 ) ) );
  vec2 cwPlatzX = dFdx( cwPlatz );
  vec2 cwPlatzY = dFdy( cwPlatz );
  if ( vCw.x > 0.0 && vCw.x < ${f3(STOFFDACH - .005)} && ! cwRinde ) diffuseColor.rgb = cwSteine( diffuseColor.rgb, cwPlatz, sqrt( cwPlatzX * cwPlatzX + cwPlatzY * cwPlatzY ), step( cwA.z, cwA.x ) );
  // Nur Dächer, Gelände und echte Pflanzen. Eine grüne Jacke und die Bronze eines Standbilds sind kein Laub.
  if (vCwSchnee > 0.0) {
    bool kuppel = abs(vCw.x - ${KUPPEL}) < .004;
    bool dach = kuppel || abs(vCw.x - ${DACH}) < .004 || abs(vCw.x - ${STOFFDACH}) < .004 || (cwRinde && vCw.x < 0.0);
    float ny = cwFlaeche.y / max(1e-12, length(cwFlaeche));
    if (abs(vCw.x - ${HANG}) < .004) {
      // Bis an den Fuß dieselbe Decke wie in ground.js, ohne die Halme in der Ferne zu versenken.
      diffuseColor.rgb = mix(diffuseColor.rgb, cwWeiss, cwSchneeflecken());
    } else if (abs(vCw.x - ${HECKE}) < .004) {
      diffuseColor.rgb = mix(diffuseColor.rgb, cwWeiss * (1. + maserung * .14), cwSchneeflecken() * smoothstep(.04, .48, ny));
    } else if (dach) {
      // Die Wiese taut in Flecken ab, auf dem Dach würden dabei rote Inseln stehen bleiben.
      // Dünner Reif dämpft zuerst die Ziegelfarbe, damit das Dach nicht rosa wird.
      float decke = smoothstep(.32,.38,vCwSchnee+maserung*.04);
      // An der Kuppel die interpolierte Neigung. Sonst hat jeder Ring
      // zwischen zwei Profilpunkten eine eigene scharf begrenzte Schneestufe.
      float oben = kuppel ? .82 * smoothstep(.26,.77,1. - vCw.z) : smoothstep(.08,.35,ny);
      float grau = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(grau), oben * smoothstep(.0,.28,decke));
      diffuseColor.rgb = mix(diffuseColor.rgb, cwWeiss * (1. + maserung * .14), decke * oben);
    } else {
      bool nadeln = abs(vCw.x - ${NADEL}) < .004;
      bool wiese = abs(vCw.x - ${WIESE}) < .004;
      bool pflanze = cwLaubMuster > .79 && vCw.x <= 1.0;
      // Grüne Halme auch an der Böschung des Tunnelportals, nie auf der Unterseite.
      bool rasen = cwRinde && ny > .08 && cwGruen;
      if (nadeln || pflanze || wiese || rasen) {
        float decke = cwSchneeflecken();
        float oben = 1.;
        if (!rasen && !wiese) {
          diffuseColor.rgb *= mix(vec3(1.), vec3(.64,.62,.86), decke);
          oben = nadeln ? smoothstep(.32,.60,ny+maserung*1.5) : smoothstep(.06,.68,ny+maserung*.63);
          // Tiefer Farn und Hecken am Boden, auch an steilen Flächen.
          if (!nadeln) oben = max(oben, (1. - smoothstep(.45,1.35,vCwOrt.y * ${f3(1 / KORN)})) * .88);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, cwWeiss * (1. + maserung * .14), decke * oben);
      }
    }
  }
#endif
float cwFuss = vCw.y > 500.0 ? vCw.y - 1000.0 : vCw.y;
if ( cwFuss < 1.0 ) {
	float cwF = 1.0 - smoothstep( 0.0, 1.0, cwFuss );
	// (am Hang unter einer angestrahlten Burg läuft es aus, sonst wäre der ganze Berg dunkler)
	if ( vCw.y > 500.0 ) cwF *= smoothstep( -9.0, -4.0, cwFuss );
	diffuseColor.rgb *= 1.0 - uWeich.z * cwF * cwF * vCw.z;
}
`;
const W_ENDE = '#include <opaque_fragment>';
// Strahler (STRAHLER): nachts, nur auf Flächen mit dem Kennzeichen (vCw.y ab 500, siehe WEICH_BEGIN)
const STRAHLER_LICHT = /* glsl */ `
#ifdef CW_SUN
if ( uLampe > 0.0 ) {
	// (die Ableitungen stehen vor der Abfrage je Bildpunkt: Darin wären sie an ihrem Rand nicht bestimmt)
	vec3 cwBild = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) );
	if ( vCw.y > 500.0 ) {
		vec3 cwNorm = inverseTransformDirection( normal, viewMatrix );
		float cwUeber = vCw.y - 1000.0;
		float cwAuf = exp2( cwUeber / ${f3(STRAHLER.unten)} );
		if ( cwUeber > 0.0 ) {
			// Die Strahler stehen am Bau und nicht in der Welt: Wohin die Wand im Modell schaut (cwG, Anteile längs x und z), sagt
			// ihre weiche Normale, zurückgedreht um den Winkel (cwDreh) zwischen derselben Fläche hier und im Modell
			vec2 cwW = vec2( dot( cwBild, viewMatrix[ 0 ].xyz ), dot( cwBild, viewMatrix[ 2 ].xyz ) );
			vec2 cwDreh = vec2( dot( cwFlaeche.xz, cwW ), cwFlaeche.x * cwW.y - cwFlaeche.z * cwW.x );
			cwDreh /= max( length( cwDreh ), 1e-20 );
			vec2 cwG = vec2( dot( cwDreh, cwNorm.xz ), cwDreh.x * cwNorm.z - cwDreh.y * cwNorm.x );
			cwG *= cwG;
			// (eine waagrechte Untersicht schaut in keine der beiden Richtungen, dort entschied die Rundung für jeden Bildpunkt anders)
			cwG = dot( cwFlaeche.xz, cwFlaeche.xz ) > 1e-3 * cwFlaeche.y * cwFlaeche.y ? cwG / max( cwG.x + cwG.y, 1e-6 ) : vec2( 0.5 );
			// (Abstand zum nächsten Strahler und zu dem daneben, auf einer Wand längs z und auf einer längs x)
			vec2 cwNah = ${f3(STRAHLER.abstand)} * abs( fract( vCwOrt.zx * ${f3(1 / KORN / STRAHLER.abstand)} ) - 0.5 );
			vec2 cwFern = ${f3(STRAHLER.abstand)} - cwNah;
			float cwEng = ${f3(STRAHLER.lampe)} + ${f3(STRAHLER.kegel)} * cwUeber;
			cwEng = -1.0 / ( cwEng * cwEng );
			float cwImKegel = min( dot( exp2( cwNah * cwNah * cwEng ) + exp2( cwFern * cwFern * cwEng ), cwG ), 1.0 );
			cwAuf = mix( ${f3(STRAHLER.oben)}, 1.0, exp2( cwUeber / -${f3(STRAHLER.halb)} ) )
				* ( mix( ${f3(STRAHLER.zwischen)}, 1.0, cwImKegel ) + ${f3(STRAHLER.fuss)} * cwImKegel * exp2( cwUeber / -${f3(STRAHLER.fussHalb)} ) );
		}
		vec3 cwStein = max( diffuseColor.rgb, 0.0 );
		// (Pflanzen nicht: Laub hat die Weichheit 1 oder BUNTLAUB, Nadelbäume NADEL)
		if ( vCw.x < 0.995 && abs( vCw.x - ${BUNTLAUB} ) > 0.005 && abs( vCw.x - ${NADEL} ) > 0.005 ) cwStein = sqrt( cwStein );
		outgoingLight += cwStein * vec3( ${STRAHLER.farbe.map(f3).join(', ')} ) * ( ${f3(STRAHLER.stark)} * uLampe * cwAuf
			* ( 1.0 - max( cwNorm.y, 0.0 ) ) * mix( ${f3(STRAHLER.seite)}, 1.0, abs( cwNorm.x ) ) );
	}
}
#endif
`;
if (!THREE.ShaderLib.lambert.fragmentShader.includes(W_ENDE)) throw new Error('curve.js: three.js hat den Lambert-Shader geändert (Strahler)');
if (!THREE.ShaderLib.lambert.vertexShader.includes(W_BEGIN) || !THREE.ShaderLib.lambert.fragmentShader.includes(W_PARS)
  || !THREE.ShaderLib.lambert.fragmentShader.includes(W_COLOR) || !THREE.ShaderLib.lambert.vertexShader.includes('#include <beginnormal_vertex>')) {
  throw new Error('curve.js: three.js hat den Lambert-Shader geändert (weich)');
}
if (!THREE.ShaderChunk.lights_lambert_pars_fragment.includes('#define RE_Direct\t\t\t\tRE_Direct_Lambert')) throw new Error('curve.js: three.js hat RE_Direct_Lambert geändert');

/**
 * Macht ein Lambert-Material der Welt „weich“ (siehe WEICH): es liest cwForm. aussen: das Material wirft Schatten mit
 * der Vorderseite (shadowSide FrontSide, Stadtbaukasten) – dort fragen organische Formen die Schattenkarte auf ihrer
 * Rückseite nach außen versetzt ab (world/sky.js), sonst schnitte ihr eigener Schatten den weichen Übergang hart ab.
 */
export function weich(material, { aussen = false } = {}) {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, weichUniforms, naturUniforms);
    shader.vertexShader = WEICH_VERT + (aussen ? '#define CW_WEICH_AUSSEN\n' : '') + shader.vertexShader.replace(W_BEGIN, W_BEGIN + WEICH_BEGIN);
    shader.fragmentShader = WEICH_FRAG + shader.fragmentShader.replace(W_PARS, W_PARS + WEICH_DIRECT).replace(W_COLOR, W_COLOR + WEICH_FUSS)
      .replace(W_ENDE, STRAHLER_LICHT + W_ENDE);
  };
  // aussen im Schlüssel: zwei weiche Materialien gleicher Herkunft, eins davon aussen, teilen sonst ein Programm
  material.customProgramCacheKey = () => key.call(material) + (aussen ? '|weich-aussen' : '|weich');
  return material;
}

// --- dasselbe auf der CPU (gleiche Formeln wie im Shader, z. B. für Kamera, Schilder, Raycasts) ----------------
/** Bahn an der Stelle d (Meter voraus): x, z der Linie x = 0, Kurs th, Höhe y, Krümmung k, dk, Bezugslinie xr, Steigung g. */
const curveFrame = { x: 0, z: 0, th: 0, y: 0, k: 0, dk: 0, xr: 0, g: 0 };
export function curveAt(d, out = curveFrame) {
  const u = (d - DATA[D0_AT]) / CURVE_DS;
  const j = Math.min(Math.max(Math.floor(u), 0), CURVE_N - 2);
  const t = u - j;
  const tc = Math.min(Math.max(t, 0), 1);
  const a = j * 4;
  const b = a + 4;
  const a1 = (CURVE_N + j) * 4;
  const b1 = a1 + 4;
  const t2 = tc * tc;
  const t3 = t2 * tc;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = (t3 - 2 * t2 + tc) * CURVE_DS;
  const h01 = 3 * t2 - 2 * t3;
  const h11 = (t3 - t2) * CURVE_DS;
  const sa = (1 - DATA[a1 + 1] * DATA[a1]) * h10;
  const sb = (1 - DATA[b1 + 1] * DATA[b1]) * h11;
  out.x = h00 * DATA[a] - sa * Math.sin(DATA[a + 2]) + h01 * DATA[b] - sb * Math.sin(DATA[b + 2]);
  out.z = h00 * DATA[a + 1] - sa * Math.cos(DATA[a + 2]) + h01 * DATA[b + 1] - sb * Math.cos(DATA[b + 2]);
  out.th = h00 * DATA[a + 2] + h10 * DATA[a1] + h01 * DATA[b + 2] + h11 * DATA[b1];
  out.y = h00 * DATA[a + 3] + h10 * DATA[a1 + 2] + h01 * DATA[b + 3] + h11 * DATA[b1 + 2];
  out.k = DATA[a1] + (DATA[b1] - DATA[a1]) * tc;
  out.dk = (DATA[b1] - DATA[a1]) / CURVE_DS;
  out.xr = DATA[a1 + 1] + (DATA[b1 + 1] - DATA[a1 + 1]) * tc;
  out.g = DATA[a1 + 2] + (DATA[b1 + 2] - DATA[a1 + 2]) * tc;
  const e = (t - tc) * CURVE_DS;
  if (e !== 0) {
    const th = DATA[(t < 0 ? a : b) + 2];
    out.x -= e * Math.sin(th);
    out.z -= e * Math.cos(th);
    out.k = 0;
    out.dk = 0;
    out.g = 0;
  }
  return out;
}

/** Querlage nach der Stauchung innen (siehe cwOffset im Shader). */
export function curveOffset(x, k, xr) {
  const u = (xr - x) * k;
  if (u <= U0) return x;
  return xr - (1 - (1 - U0) * Math.exp((U0 - u) / (1 - U0))) / k;
}
/** Höhenfaktor an dieser Querlage (1, außer tief innen in einer Kurve; siehe cwOffset). */
export function curveShrink(x, k, xr) {
  const u = (xr - x) * k;
  return u <= U0 ? 1 : Math.exp((U0 - u) / (1 - U0));
}

/** Wie tief ein Punkt d Meter voraus, der bei (x, z) erscheint, unter den Boden sinkt (Rückfaltung, siehe FOLD). */
function curveSink(d, x, z) {
  if (d < FOLD.d) return 0;
  const t = Math.min(Math.max((Math.hypot(x, z) - FOLD.lo * d) / ((FOLD.hi - FOLD.lo) * d), 0), 1);
  return FOLD.sink * (1 - t * t * (3 - 2 * t));
}

/**
 * Biegt einen Punkt auf der CPU genauso wie der Shader (z. B. für Schilder-Raycasts). fuss: der Punkt gehört zu einem
 * steifen Körper (CURVE_STEIF), der dort in der geraden Welt steht.
 */
export function curvePoint(v, fuss = null) {
  const a = fuss || v;
  const d = -a.z;
  const c = curveAt(d);
  const f = curveOffset(a.x, c.k, c.xr);
  const cos = Math.cos(c.th);
  const sin = Math.sin(c.th);
  const x = c.x + f * cos;
  const z = c.z - f * sin;
  const fx = curveShrink(a.x, c.k, c.xr);
  // (ein steifer Körper: um den Fuß gedreht, geschert und, wo es eng wird, im Ganzen kleiner; sonst ist der Punkt sein Fuß)
  const m = fuss ? Math.min(fx, (1 + (f - c.xr) * c.k) / ENG) : fx;
  const ex = (v.x - a.x) * m;
  const ez = (v.z - a.z) * m;
  v.y = a.y * fx + (v.y - a.y) * m + c.y - curveSink(d, x, z) - c.g * ez;
  v.x = x + ex * cos + ez * sin;
  v.z = z - ex * sin + ez * cos;
  return v;
}

// Sichtprüfung in der gebogenen Welt: three.js prüft die Hüllkugel eines Objekts an seiner geraden Stelle in der
// Simulation. In einer Kurve stünde es aber ganz woanders (am Bildrand verschwände es zu früh, hinter der Kamera würde
// es umsonst gezeichnet). Für Objekte mit gebogenem Material wird hier deshalb der Mittelpunkt genauso gebogen wie im
// Shader und der Radius um die größte Dehnung (außen in der Kurve, Gefälle) vergrößert. Das gilt für jede Kamera,
// auch für die Schattenkarte und den Rückspiegel.
const _sph = new THREE.Sphere();
const _fr = { x: 0, z: 0, th: 0, y: 0, k: 0, dk: 0, xr: 0, g: 0 };
const flatTest = THREE.Frustum.prototype.intersectsObject;
THREE.Frustum.prototype.intersectsObject = function (object) {
  const m = Array.isArray(object.material) ? object.material[0] : object.material;
  if (!m || !m.userData.curved) return flatTest.call(this, object);
  let bs = object.boundingSphere;
  if (bs === undefined) {
    const g = object.geometry;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    bs = g.boundingSphere;
  } else if (bs === null) {
    object.computeBoundingSphere();
    bs = object.boundingSphere;
  }
  _sph.copy(bs).applyMatrix4(object.matrixWorld);
  const p = _sph.center;
  const r = _sph.radius;
  const d = -p.z;
  let k = Math.abs(curveAt(d + r, _fr).k);
  k = Math.max(k, Math.abs(curveAt(d - r, _fr).k));
  const c = curveAt(d, _fr);
  k = Math.max(k, Math.abs(c.k));
  const f = curveOffset(p.x, c.k, c.xr);
  const x = c.x + f * Math.cos(c.th);
  p.z = c.z - f * Math.sin(c.th);
  p.x = x;
  p.y += c.y;
  _sph.radius = r * (1.1 + k * (Math.abs(f - c.xr) + r));
  return this.intersectsSphere(_sph);
};

/** Querlage zur Bezugslinie nach der Stauchung (wie curveOffset): t = x − xr vorher, Ergebnis f − xr. */
function squeezed(t, k) {
  const u = -t * k;
  return u <= U0 ? t : -(1 - (1 - U0) * Math.exp((U0 - u) / (1 - U0))) / k;
}

/**
 * Hüllkugel in der gebogenen Welt, sicher statt knapp (für world/rowcull.js: dort entscheidet sie, ob ganze Reihen
 * von Bäumen und Häusern in einem Durchgang fehlen dürfen, die Faustregel oben reicht dafür nicht).
 *
 * sphere.center: Mitte eines Quaders in der geraden Welt der Simulation (schon mit der Matrix des Objekts), ex, ey,
 * ez: seine halben Kanten quer, hoch und längs (ohne Angabe: der Würfel um die Kugel sphere). Danach ist sphere eine
 * Kugel, in der nach dem Biegen alles liegt, was vorher im Quader lag.
 *
 * Ein Punkt (x, y, d) erscheint bei B(d) + o · N(d): B = Q + xr · N ist die Bezugslinie, o seine Querlage zu ihr nach
 * der Stauchung (squeezed; ohne Stauchung o = x − xr). o wächst mit der Querlage vorher und mit kappa, liegt für den
 * ganzen Quader also zwischen squeezed(kleinste Querlage, kleinstes kappa) und squeezed(größte Querlage, größtes
 * kappa): Tief innen in einer Kurve bleibt davon ein schmaler Streifen nahe am Kurvenmittelpunkt, auch wenn der
 * Quader in der geraden Welt hunderte Meter neben der Straße liegt.
 *
 * Um die Linie mit fester Querlage m, C(d) = B(d) + m · N(d), liegt dann alles höchstens w = größter Abstand |o − m|
 * quer. Sie selbst läuft über die halbe Länge ez höchstens l = ez · (max|1 + m · kappa| + |xr'| + (|xr| + |m|) · v)
 * weit, denn ihre Ableitung ist (1 + m · kappa + (xr + m) · (th' − kappa)) · T + xr' · N: außen in der Kurve länger,
 * innen kürzer als die Straße. v ist, was der Kurs sich zwischen zwei Stützstellen schneller oder langsamer dreht, als
 * kappa dort sagt (siehe unten); weit neben der Straße zählt das. Beides steht fast senkrecht aufeinander (die Straße
 * dreht sich über ez um höchstens t = ez · (max|kappa| + v)): Der Abstand zu C(d der Mitte) ist höchstens
 * Wurzel((l² + w²) · (1 + t / 2)); wo xr springt, schlicht l + w. Geprüft werden m = 0 (die Bezugslinie: Ihre Länge
 * hängt nicht von kappa ab) und die Mitte des Streifens (kleinstes w).
 *
 * Die Höhe ist y · fx + Y(d): ohne Stauchung die eigene, mit Stauchung (fx < 1) schrumpft sie höchstens bis zum Boden.
 *
 * kappa, xr und g laufen zwischen den Stützstellen gerade: Ihre Grenzen über [d − ez, d + ez] stehen an den
 * Stützstellen, die das Stück einschließen (jenseits der Tabelle geht es gerade und eben weiter). Der Kurs th ist
 * dazwischen ein kubischer Bogen durch die Kurse der beiden Stützstellen mit kappa als Steigung an den Enden. Seine
 * Steigung ist kappa (gerade verbunden) + 6 · t · (1 − t) · e, mit e = (Unterschied der Kurse) / DS − Mittel der
 * beiden kappa: also höchstens v = 1,5 · |e| neben kappa. e ist 0, wenn die Kurse genau die Trapezsumme von kappa
 * sind. course.fill schreibt aber den genauen Kurs des Straßenprofils (5-m-Raster) in ein 7,5-m-Raster: Wo die
 * Krümmung sich biegt (Anfang und Ende eines Übergangs), bleibt ein e von bis zu 0,13 mrad je Meter.
 *
 * Kann im Quader die Rückfaltung greifen (cwSink: bis FOLD.sink Meter hinab), reicht die Kugel entsprechend tiefer.
 *
 * steif: So weit reicht ein steifer Körper im Quader (CURVE_STEIF) höchstens waagrecht um seinen Fuß. Er folgt der Bahn
 * nicht, sondern der Tangente an seinem Fuß. Von dem, was beim Biegen aus dem Quader wird, liegt er deshalb höchstens so
 * weit weg: innen in der Kurve steif · u (u = größtes (xr − x) · kappa: Um so viel rückt die Welt dort längs zusammen, er
 * nicht; wo sie auch quer gestaucht wird, Wurzel 2 statt u), dazu die Pfeilhöhe seines Bogens, längs und quer zusammen
 * höchstens 0,81 · steif² · max|kappa|, und in der Höhe steif · Unterschied der Steigungen.
 */
export function curveBound(sphere, ex = sphere.radius, ey = ex, ez = ex, steif = 0) {
  const p = sphere.center;
  const d = -p.z;
  const u0 = (d - ez - DATA[D0_AT]) / CURVE_DS;
  const u1 = (d + ez - DATA[D0_AT]) / CURVE_DS;
  const j0 = Math.min(Math.max(Math.floor(u0), 0), CURVE_N - 1);
  const j1 = Math.min(Math.max(Math.ceil(u1), 0), CURVE_N - 1);
  // (ragt der Quader über die Tabelle hinaus, gehört die Gerade dort dazu)
  const beyond = u0 < 0 || u1 > CURVE_N - 1;
  let kmin = beyond ? 0 : Infinity;
  let kmax = beyond ? 0 : -Infinity;
  let xmin = Infinity; // Bezugslinie xr
  let xmax = -Infinity;
  let g0 = beyond ? 0 : Infinity; // Steigung
  let g1 = beyond ? 0 : -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  let dxr = 0; // größte Änderung von xr zwischen zwei Stützstellen
  let dev = 0; // größtes |e|: so viel dreht der Kurs zwischen zwei Stützstellen neben kappa (je Meter, im Mittel)
  let xr0 = DATA[(CURVE_N + j0) * 4 + 1];
  let k0 = 0;
  let th0 = 0;
  for (let j = j0, a = j0 * 4 + 3, b = (CURVE_N + j0) * 4; j <= j1; j++, a += 4, b += 4) {
    const k = DATA[b];
    if (k < kmin) kmin = k;
    if (k > kmax) kmax = k;
    const th = DATA[a - 1];
    if (j > j0) {
      const e = Math.abs((th - th0) / CURVE_DS - (k + k0) / 2);
      if (e > dev) dev = e;
    }
    k0 = k;
    th0 = th;
    const xr = DATA[b + 1];
    if (xr < xmin) xmin = xr;
    if (xr > xmax) xmax = xr;
    if (Math.abs(xr - xr0) > dxr) dxr = Math.abs(xr - xr0);
    xr0 = xr;
    const s = DATA[b + 2];
    if (s < g0) g0 = s;
    if (s > g1) g1 = s;
    const y = DATA[a];
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  // der Streifen der Querlagen nach der Stauchung
  const tmin = p.x - ex - xmax;
  const tmax = p.x + ex - xmin;
  const oMin = squeezed(tmin, kmin);
  const oMax = squeezed(tmax, kmax);
  const jump = dxr / CURVE_DS;
  const turn = 1.5 * dev;
  const xra = Math.max(Math.abs(xmin), Math.abs(xmax));
  const skew = Math.sqrt(1 + (ez * (Math.max(kmax, -kmin) + turn)) / 2);
  let m = 0;
  let across = 0;
  for (let i = 0; i < 2; i++) {
    const mi = i ? (oMin + oMax) / 2 : 0;
    const l = ez * (Math.max(Math.abs(1 + mi * kmin), Math.abs(1 + mi * kmax)) + (xra + Math.abs(mi)) * turn + jump);
    const w = Math.max(oMax - mi, mi - oMin);
    const q = jump > 0 ? l + w : Math.sqrt(l * l + w * w) * skew;
    if (i && q >= across) break;
    m = mi;
    across = q;
  }
  // Höhe: gestaucht wird, wo (xr − x) · kappa über U0 liegt (am größten an einer Ecke der Bereiche)
  let lo = p.y - ey;
  let hi = p.y + ey;
  const u = Math.max(-tmin * kmax, -tmin * kmin, -tmax * kmax, -tmax * kmin);
  if (u > U0) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  // (zwischen den Stützstellen ist Y ein kubischer Bogen: Er schwingt höchstens 8/27 · DS · g über sie hinaus)
  const g = Math.max(g1, -g0);
  lo += y0 - 0.3 * CURVE_DS * g;
  hi += y1 + 0.3 * CURVE_DS * g;
  const c = curveAt(d, _fr);
  const f = c.xr + m;
  p.x = c.x + f * Math.cos(c.th);
  p.z = c.z - f * Math.sin(c.th);
  p.y = (lo + hi) / 2;
  // (etwas Luft: Die Grafikkarte rechnet mit float32, zwischen den Stützstellen ist die Bahn ein kubischer Bogen, und
  // course.fill dreht den Kurs zuletzt um einen winzigen Rest, dem die Linie nicht folgt: gemessen bis 0,11 mrad (auf
  // der Landstraße, wo zwei Gegenbögen aufeinandertreffen), die Luft trägt das Neunfache; tools/reihen-test.mjs prüft
  // beides)
  // Math.sqrt statt Math.hypot: hypot legt in V8 bei jedem Aufruf Speicher an, und das hier läuft für jede Hülle in
  // jedem Bild
  const half = (hi - lo) / 2;
  sphere.radius = Math.sqrt(across * across + half * half) * 1.02 + 0.25;
  if (steif > 0) sphere.radius += steif * ((u > U0 ? Math.SQRT2 : Math.max(u, 0)) + 0.81 * steif * (Math.max(kmax, -kmin) + turn) + g1 - g0);
  if (d + ez >= FOLD.d && Math.sqrt(p.x * p.x + p.z * p.z) - sphere.radius < FOLD.hi * (d + ez)) {
    p.y -= FOLD.sink / 2;
    sphere.radius += FOLD.sink / 2;
  }
  return sphere;
}

// Materialklassen der Welt (Stylized 3D, Paket P3; Styleguide 2): Die Welt ist matt, Glanz bleibt dem Spielerauto, dem
// Cockpit und kleinen Akzenten. W.matt, W.lack und W.glas halten die Werte ihrer Klasse ein (was außerhalb liegt, wird
// auf die Grenze gezogen) und schicken die Farbe durch den Stilfilter (world/kit/stil.js); mit Textur (map) bleibt die
// Farbe ein Faktor und unberührt. Spiegelung: Anteil der Umgebungskarte (envMapIntensity).
export const KLASSE = {
  // Gelände, Bauten, Möbel ohne Eckfarben
  matt: { rauheit: [0.85, 1], metall: [0, 0], spiegelung: 1, rau: 0.9 },
  // Spielzeugautos, Leitplanken, Pfosten, Geländer, Masten
  lack: { rauheit: [0.45, 0.6], metall: [0, 0.3], spiegelung: 0.5, rau: 0.5 },
  // Fenster und Scheiben: nie schwärzer als L 0,35 (OKLab)
  glas: { rauheit: [0.2, 0.35], metall: [0, 0], spiegelung: 0.4, rau: 0.28, hell: 0.35 },
};
/** Mehr Metall nur mit ausdrücklicher Ausnahme (glanz: true): sonst spiegelt es die Umgebung dunkel oder grünlich. */
export const METALL_MAX = 0.3;

const grenze = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));

/** Regel für W.std: Metall höchstens METALL_MAX, außer mit glanz: true (Spielerauto, kleine Chromteile). */
function metall(params) {
  if (!('glanz' in params) && !(params.metalness > METALL_MAX)) return params;
  const { glanz, ...p } = params;
  if (!glanz && p.metalness > METALL_MAX) p.metalness = METALL_MAX;
  return p;
}

/**
 * Werte einer Klasse: Rauheit, Metall und Spiegelung in ihren Grenzen, Farbe durch den Stilfilter; wand: true gibt ihr
 * die Obergrenze der Wände (L 0,90) wie im Stadt-Baukasten.
 */
function klasse(name, { wand = false, ...params }) {
  const K = KLASSE[name];
  const p = { ...params };
  p.roughness = grenze(params.roughness ?? K.rau, K.rauheit);
  p.metalness = grenze(params.metalness ?? K.metall[0], K.metall);
  p.envMapIntensity = Math.min(params.envMapIntensity ?? 1, K.spiegelung);
  if (typeof params.color === 'number' && !params.map) {
    const farbe = stil(params.color, wand);
    p.color = K.hell ? hell(farbe, K.hell) : farbe;
  }
  return p;
}

/**
 * Material-Fabrik für die Welt: alle Materialien sind automatisch gebogen. std, lambert und basic lassen ihre Farbe,
 * wie sie ist (Modelle, Schilder, Lichter); phys ist das Spielerauto (Klarlack, Glanz wie gehabt).
 */
export const W = {
  std(params) {
    return curve(new THREE.MeshStandardMaterial(metall(params)));
  },
  lambert(params) {
    return curve(new THREE.MeshLambertMaterial(params));
  },
  basic(params) {
    return curve(new THREE.MeshBasicMaterial(params));
  },
  phys(params) {
    return curve(new THREE.MeshPhysicalMaterial(params));
  },
  /** Matt (Standard der Welt): Rauheit 0,85 bis 1, kein Metall; Fassaden mit wand: true. */
  matt(params) {
    return markiert(W.std(klasse('matt', params)), 'matt');
  },
  /** Lackiert: Rauheit 0,45 bis 0,6, Metall höchstens 0,3, Spiegelung höchstens 0,5. */
  lack(params) {
    return markiert(W.std(klasse('lack', params)), 'lack');
  },
  /** Glas der Welt: Rauheit 0,2 bis 0,35, kein Metall, Spiegelung höchstens 0,4, nie schwärzer als L 0,35. */
  glas(params) {
    return markiert(W.std(klasse('glas', params)), 'glas');
  },
};

/** Die Klasse steht am Material (userData.klasse), damit Prüfungen auch später noch nachsehen können (stil-test). */
function markiert(m, name) {
  m.userData.klasse = name;
  return m;
}
