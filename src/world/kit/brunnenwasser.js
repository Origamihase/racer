// Stadt-Baukasten, Teil Wasser: ein Material für alle Brunnen, Tröge, Teiche und Häfen (aus citycore.js gelöst). Die
// Geometrien baut dort Part (pool, poolRect, jet, drops, splash), hier bewegt sie der Shader. aKind je Eckpunkt:
//   0  Fläche: uv = Meter ab der Mitte der Ringe, aFlow aus flaechenFlow(). Senkrecht gestellt ist sie eine Wasserwand,
//      uv.y wächst dann nach unten
//   1  Strahl: uv.x = 0 … 1 rundum, uv.y = Meter entlang, aFlow = Tempo, Pulsieren, Phase, Anteil des Wegs (0 an der Düse,
//      am Ende −1; an einem, der senkrecht steigt und oben zerfällt, +1). Pulsiert er nicht, ist er kein Schlauch, sondern
//      ein flaches Band (Überlauf am Mikrofonbrunnen)
//   2  Tropfen auf der Wurfparabel: aFlow = Startgeschwindigkeit und Phase, uv.x = Flugdauer
//   3  Ring, der sich auf der Fläche ausbreitet: aFlow = Wachstum und Phase, uv.x = Dauer, uv.y = −1 … 1 über seine Breite
//   4  Gischt, wo ein Strahl auftrifft: eine halbe Kugel, die stehen bleibt, aFlow.w = Phase, uv.y = 0 … 1 über ihre Höhe
// uWater = (Zeit in s, Regen 0 … 1). Steht die Zeit, steht das Wasser – es bleibt aber als Wasser lesbar.
import { sunUniforms, CLOUD } from '../../curve.js';

/**
 * aFlow eines Eckpunkts einer Fläche: hit = Radius, an dem Strahlen auftreffen, rings = Stärke der Ringe, rand = Meter bis
 * zum Beckenrand, sockel = Meter bis zum Sockel in der Mitte (null: keiner), breite = Meter von der Mitte bis zum Rand.
 */
export const flaechenFlow = (hit, rings, rand, sockel, breite) => [hit, rings, rand, sockel ?? -breite];

const PARS = /* glsl */ `uniform vec2 uWater;
uniform vec2 uShow;
uniform float uTag;
varying float vKind;
varying vec2 vWuv;
varying vec4 vFlow;
varying float vLife;
`;
/** Um so viel (m) wächst der Halbmesser eines Strahls in d Metern Abstand vom Auge. */
export const fernDicke = (d) => Math.min(FERN_DICKE[2], FERN_DICKE[1] * Math.max(0, d - FERN_DICKE[0]));
const FERN_DICKE = [4, 0.0024, 0.1]; // ab so vielen Metern, je Meter, höchstens
const FERN = /* glsl */ `float ckFern( float d ) { return min( ${FERN_DICKE[2]}, ${FERN_DICKE[1]} * max( 0.0, d - ${FERN_DICKE[0].toFixed(1)} ) ); }
`;
const VERT = /* glsl */ `#include <begin_vertex>
vKind = aKind;
vWuv = uv;
vFlow = aFlow;
vLife = 0.0;
if (aKind > 1.5 && aKind < 3.5) {
  float ckT = max(uv.x, 0.05);
  float ckTau = fract(uWater.x / ckT + aFlow.w);
  vLife = ckTau;
  if (aKind < 2.5) {
    float ckS = ckTau * ckT;
    // Wasserspiel (BrunnenTV Spezial): die Tropfen fliegen im Takt höher und weiter
    float ckBoost = 1.0 + uShow.x * (0.25 + 0.3 * sin(uShow.y * 3.6 + aFlow.w * 6.2832));
    transformed += aFlow.xyz * ckS * ckBoost;
    transformed.y -= 4.905 * ckS * ckS;
  } else {
    transformed += aFlow.xyz * ckTau;
  }
} else if (aKind > 0.5 && aKind < 1.5) {
  // Wülste laufen mit dem Wasser den Strahl entlang
  transformed += normal * (sin(uv.y * 7.0 - uWater.x * aFlow.x * 7.0 + aFlow.z) * aFlow.y * (1.0 + uShow.x * 1.4));
}
if ((aKind > 0.5 && aKind < 1.5 && aFlow.y > 0.0) || aKind > 3.5) {
  // Aus 40 m wäre ein Strahl nur einen Bildpunkt breit, und der Brunnen sähe trocken aus: Er wird mit dem Abstand dicker,
  // seine Gischt auch. Wer davorsteht, sieht ihn in echter Stärke (Strahlen ohne Puls sind flache Bänder und bleiben)
  vec4 ckStelle = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  ckStelle = instanceMatrix * ckStelle;
  #endif
  transformed += normal * ckFern(distance(cameraPosition, (modelMatrix * ckStelle).xyz));
}
`;
// Die Rechnung einer Fläche, eine Funktion je Frage (tools/wasser-test.mjs rechnet sie in Node nach). p = uv, q = p weich
// verbogen, t = Zeit, px = Größe eines Bildpunkts in Metern: Was kleiner ist als er, fehlt, sonst flimmert es.
const HILFE = /* glsl */ `
vec2 ckZufall( vec2 z ) {
  return fract( sin( vec2( dot( z, vec2( 127.1, 311.7 ) ), dot( z, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 );
}
vec2 ckDrehe( vec2 v, vec2 d ) {
  return vec2( v.x * d.x - v.y * d.y, v.x * d.y + v.y * d.x );
}
// Wo im Becken: x = Meter bis zur nächsten Kante (Rand oder Sockel), y = halbe Breite, z = 1 für breites Wasser ohne
// Strahlen (Hafen, Gracht, Meer), w = 1 im Offenen, wo man vom Grund nichts mehr sieht
vec4 ckLage( vec4 f ) {
  bool sockel = f.w > - 0.01;
  float kante = sockel ? min( f.z, f.w ) : f.z;
  float breite = sockel ? ( f.z + f.w ) * 0.5 : - f.w;
  float gross = smoothstep( 1.2, 3.0, breite ) * ( 1.0 - smoothstep( 0.2, 0.4, f.y ) );
  return vec4( kante, breite, gross, max( smoothstep( 1.6, 5.0, kante ), gross * smoothstep( 0.0, 1.4, kante ) ) );
}
vec2 ckBiege( vec2 p, float t ) {
  return p + vec2( sin( p.y * 2.3 + t * 0.4 ) + 0.6 * sin( p.x * 1.7 - p.y * 3.4 - t * 0.3 ), sin( p.x * 2.1 - t * 0.35 ) + 0.6 * sin( p.x * 3.7 + p.y * 1.3 + t * 0.45 ) ) * 0.11;
}
// Wellen: xy = Neigung, z = Höhe (um 0)
vec3 ckWellen( vec2 p, vec2 q, float t, float px, vec4 f, vec4 lage ) {
  // kleine, kreuz und quer; ohne Strahlen liegt das Wasser ruhiger
  vec4 ph = vec4( dot( q, vec2( 5.2, 2.4 ) ) - t * 1.3, dot( q, vec2( - 3.1, 6.9 ) ) - t * 1.6, dot( q, vec2( 9.4, - 6.6 ) ) + t * 2.1, dot( q, vec2( 7.0, 13.6 ) ) - t * 2.6 );
  vec4 da = ( 1.0 - smoothstep( vec4( 0.7 ), vec4( 2.2 ), px * vec4( 5.7, 7.6, 11.5, 15.3 ) ) ) * ( 0.45 + 0.55 * min( f.y * 2.0, 1.0 ) );
  vec4 w = cos( ph ) * da * vec4( 0.045, 0.045, 0.035, 0.025 );
  vec2 s = w.x * vec2( 0.91, 0.42 ) + w.y * vec2( - 0.41, 0.91 ) + w.z * vec2( 0.82, - 0.57 ) + w.w * vec2( 0.46, 0.89 );
  float h = dot( sin( ph ) * da, vec4( 0.3, 0.28, 0.24, 0.18 ) );
  if ( lage.w > 0.0 ) {
    // im Offenen breitere
    vec2 g = p + vec2( sin( p.y * 0.31 + t * 0.2 ), sin( p.x * 0.27 - t * 0.17 ) ) * 1.6;
    vec4 gh = vec4( dot( g, vec2( 0.92, 0.38 ) ) - t * 0.9, dot( g, vec2( - 0.71, 1.42 ) ) - t * 1.1, dot( g, vec2( 2.1, - 1.5 ) ) + t * 1.5, dot( g, vec2( 1.6, 3.6 ) ) - t * 1.9 );
    vec4 ga = lage.w * ( 1.0 - smoothstep( vec4( 0.7 ), vec4( 2.2 ), px * vec4( 1.0, 1.6, 2.6, 3.9 ) ) );
    vec4 u = cos( gh ) * ga * vec4( 0.06, 0.06, 0.055, 0.05 );
    s = s * ( 1.0 - 0.4 * lage.w ) + u.x * vec2( 0.92, 0.38 ) + u.y * vec2( - 0.45, 0.89 ) + u.z * vec2( 0.81, - 0.58 ) + u.w * vec2( 0.41, 0.91 );
    h = mix( h, dot( sin( gh ) * ga, vec4( 0.34, 0.32, 0.26, 0.2 ) ) + 0.35 * h, lage.w );
  }
  // Ringe laufen von der Auftreffstelle der Strahlen nach innen und außen
  float r = length( p );
  float d = r - f.x;
  float ring = exp( - abs( d ) * 1.4 ) * f.y * ( 1.0 - smoothstep( 0.7, 2.2, px * 17.0 ) );
  s += p / max( r, 0.05 ) * ( cos( abs( d ) * 17.0 - t * 5.2 ) * ring * 0.09 * sign( d ) );
  return vec3( s, h + sin( abs( d ) * 17.0 - t * 5.2 ) * ring * 0.5 );
}
// Lichtnetz am Beckenboden: Abstand zur Grenze zwischen den beiden nächsten Zellen, deren Mitten langsam kreisen
float ckNetz( vec2 q, float t ) {
  vec2 z = floor( q );
  vec2 f = fract( q );
  float a = 9.0;
  float b = 9.0;
  for ( int j = 0; j < 3; j ++ ) for ( int i = 0; i < 3; i ++ ) {
    vec2 g = vec2( float( i ), float( j ) ) - 1.0;
    vec2 o = g + 0.5 + 0.4 * sin( t + 6.2832 * ckZufall( z + g ) ) - f;
    float d = dot( o, o );
    if ( d < a ) { b = a; a = d; } else if ( d < b ) b = d;
  }
  return sqrt( b ) - sqrt( a );
}
// Farbe und Deckkraft: am Rand hell und klar, zur Mitte tiefer; h = Höhe der Welle, regen 0 … 1
vec4 ckWasser( vec2 p, vec2 q, float t, float px, vec4 lage, vec3 farbe, float h, float regen ) {
  float n = sin( q.x * 2.9 + q.y * 1.7 ) * 0.5;
  float tief = smoothstep( 0.0, 0.5, lage.x + n * 0.1 );
  vec3 k = farbe * mix( mix( vec3( 0.62, 1.04, 0.86 ), vec3( 0.05, 0.60, 0.60 ), tief ), vec3( 0.04, 0.44, 0.52 ), lage.w );
  float netz = ( 1.0 - smoothstep( 0.03, 0.14, px ) ) * ( 1.0 - max( lage.w, lage.z ) ) * ( 0.42 - 0.18 * smoothstep( 3.0, 7.0, lage.y ) );
  if ( netz > 0.0 ) k += farbe * vec3( 0.7, 0.75, 0.5 ) * ( ( 1.0 - smoothstep( 0.0, 0.22 + px * 3.0, ckNetz( q * 2.6, t * 0.8 ) ) ) * netz );
  k *= 1.0 + mix( 0.16, 0.3, lage.w ) * h;
  // Schatten der Beckenwand und ein heller Saum, wo das Wasser den Stein berührt
  k *= mix( 0.62, 1.0, smoothstep( 0.0, 0.22, lage.x ) );
  k = mix( k, vec3( 0.62, 0.80, 0.86 ), 0.75 * ( 1.0 - smoothstep( 0.012, 0.03 + px, lage.x + 0.012 * n ) ) );
  if ( regen > 0.02 ) {
    // in jedem Feld eines Gitters springt ab und zu ein Ring auf
    vec2 z = ckZufall( floor( p * 2.6 ) );
    float l = fract( t * ( 0.8 + z.x * 0.7 ) + z.x * 9.0 );
    float d = abs( length( fract( p * 2.6 ) - 0.5 - ( z - 0.5 ) * 0.36 ) - l * 0.4 );
    k += vec3( 0.35 ) * ( ( 1.0 - smoothstep( 0.0, 0.07, d ) ) * ( 1.0 - l ) * step( z.x, 0.35 + regen * 0.6 ) * regen );
  }
  return vec4( k, mix( 0.72, 0.95, tief ) );
}
// Funkeln in der Sonne: je Feld ein Punkt, der ab und zu aufblitzt; auf großen Flächen seltener, in der Ferne keiner
float ckFunken( vec2 p, float t, float px, float breite ) {
  vec2 z = ckZufall( floor( p * 5.0 ) );
  float blitz = step( 0.5 + 0.35 * smoothstep( 2.0, 6.0, breite ), z.x ) * pow( max( sin( t * ( 1.1 + z.x * 1.4 ) + z.y * 43.0 ), 0.0 ), 40.0 );
  return blitz * ( 1.0 - smoothstep( 0.035, 0.11, px ) ) * ( 1.0 - smoothstep( 0.0, max( 0.06, px * 4.5 ), length( fract( p * 5.0 ) - 0.5 - ( z - 0.5 ) * 0.7 ) ) );
}
// Wasserwand: Fäden laufen herab
vec3 ckWand( vec2 p, float t, float px, vec3 farbe ) {
  float b = ( p.x + 0.05 * sin( p.y * 2.1 - t * 1.9 ) ) * 16.0;
  float z = ckZufall( vec2( floor( b ), 5.0 ) ).x;
  float hell = 0.5 + 0.5 * sin( p.y * ( 2.0 + 2.5 * z ) - t * ( 4.0 + 3.0 * z ) + z * 40.0 );
  float faden = ( 0.5 + 0.5 * cos( ( fract( b ) - 0.5 ) * 6.2832 ) ) * hell * hell;
  return farbe * vec3( 0.55, 0.85, 0.9 ) + vec3( 0.5, 0.52, 0.5 ) * mix( 0.25, faden, 1.0 - smoothstep( 0.01, 0.045, px ) );
}
// Fäden im Strahl: ein Gitter aus Zufallswerten, rundum geschlossen (n Felder), weich dazwischen; 0 … 1
float ckFaeden( vec2 w, float n ) {
  vec2 z = floor( w );
  vec2 f = fract( w );
  f = f * f * ( 3.0 - 2.0 * f );
  float a = mod( z.x, n );
  float b = mod( z.x + 1.0, n );
  return mix( mix( ckZufall( vec2( a, z.y ) ).x, ckZufall( vec2( b, z.y ) ).x, f.x ), mix( ckZufall( vec2( a, z.y + 1.0 ) ).x, ckZufall( vec2( b, z.y + 1.0 ) ).x, f.x ), f.y );
}
// Wohin ein Strahl läuft: dorthin, wo uv.x gleich bleibt (ox, oy, ux, uy = Ableitungen von Ort und uv auf dem Bildschirm)
vec3 ckLauf( vec3 ox, vec3 oy, vec2 ux, vec2 uy ) {
  return oy * ux.x - ox * uy.x;
}
// Wie weit vorn auf einem Strahl ein Bildpunkt liegt: 1 in seiner Mitte, 0 an seinem Umriss, auch wenn er aufs Auge zuläuft
// (dann sieht man auch seine Mitte fast von der Seite). n = Normale, v = zum Auge, a = wohin der Strahl läuft
float ckQuer( vec3 n, vec3 v, vec3 a ) {
  v -= a * ( dot( v, a ) / max( dot( a, a ), 1e-20 ) );
  return max( dot( n, v ), 0.0 ) / max( length( v ), 0.05 );
}
// Strahl: weiße Fäden laufen mit dem Wasser, gegen Ende reißt er auf, ein senkrechter zerfällt oben in Fetzen. quer aus
// ckQuer. Ergebnis: x = wie weiß, y = Deckkraft
vec2 ckStrahl( vec2 w, float t, float px, vec4 f, float quer ) {
  float y = w.y - t * f.x + f.z * 3.0;
  float n = 0.6 * ckFaeden( vec2( w.x * 5.0, y * 2.6 ), 5.0 ) + 0.4 * ckFaeden( vec2( w.x * 11.0 + 0.5, y * 5.0 + 7.0 ), 11.0 );
  n = mix( 0.6, smoothstep( 0.28, 0.72, n ), 1.0 - smoothstep( 0.02, 0.08, px ) );
  float weg = min( abs( f.w ), 1.0 );
  float auf = f.w > 0.0 ? 0.95 * smoothstep( 0.35, 1.0, weg ) : 0.5 * smoothstep( 0.6, 1.0, weg ) - 0.2;
  float voll = smoothstep( auf - 0.35, auf + 0.15, n );
  if ( f.y > 0.0 ) voll *= smoothstep( 0.1, 0.6, quer - 0.4 * ( 1.0 - n ) );
  if ( f.w > 0.0 ) voll *= 1.0 - smoothstep( 0.6 + 0.25 * n, 0.8 + 0.2 * n, weg );
  // (je schneller das Wasser ist, desto mehr Luft reißt es mit, und desto weißer ist es)
  n = mix( n, 1.0, 0.5 * smoothstep( 2.0, 6.0, f.x ) );
  return vec2( n, voll * mix( f.w > 0.0 ? 0.68 - 0.3 * weg : 0.75 - 0.2 * weg, 0.95, n ) );
}
// Tropfen: ein Achtflach, gezeichnet als Kugel, am Rand dichter als in der Mitte. n = Normale zwischen seinen Ecken (kürzer
// als 1, so ergibt sie einen Kreis), v = zum Auge
float ckTropfen( vec3 n, vec3 v ) {
  float vorn = dot( n, v );
  float r = length( n - vorn * v );
  return step( 0.0, vorn ) * mix( 0.6, 0.92, smoothstep( 0.1, 0.42, r ) ) * ( 1.0 - smoothstep( 0.46, 0.62, r ) );
}
// Gischt: auch eine Kugel im Achtflach, innen dicht, nach außen löst sie sich in Blasen auf, die aufsteigen. h = Höhe über dem
// Wasser (sie beginnt weich, sonst sähe man dort die Ecken des Achtflachs), px = Größe eines Bildpunkts, beides in Kugelradien
float ckGischt( vec3 n, vec3 v, float h, float t, float px ) {
  float vorn = dot( n, v );
  vec3 q = n - vorn * v;
  float s = mix( 0.5, ckFaeden( vec2( q.x * 9.0 + 32.0, q.y * 9.0 - t * 2.5 ), 64.0 ), 1.0 - smoothstep( 0.03, 0.1, px ) );
  return step( 0.0, vorn ) * 0.9 * smoothstep( 0.0, 0.25, h ) * ( 1.0 - smoothstep( 0.25 * s, 0.32 + 0.25 * s, length( q ) ) );
}
// Ring um die Auftreffstelle eines Strahls: weich über seine Breite (quer = −1 … 1), er verläuft sich ganz (leben = 0 … 1).
// Aus der Ferne ist er schmaler als ein Bildpunkt, dessen Mitte liegt dann neben ihm und quer weit über 1 (Kantenglättung)
vec4 ckRing( float quer, float leben, vec3 farbe ) {
  float z = 1.0 - leben;
  return vec4( mix( vec3( 0.95 ), farbe, 0.7 * leben ), 0.95 * z * z * max( 1.0 - quer * quer, 0.0 ) );
}
// Was sich spiegelt, in Richtung r: der Himmel (als Vielfaches der Farbe am Horizont, klar = 1 bei blauem Himmel) …
vec3 ckHimmel( vec3 r, float klar, float wolke ) {
  float auf = abs( r.y );
  vec3 h = mix( vec3( 0.41, 0.90, 1.39 ), vec3( 0.10, 0.34, 0.78 ), smoothstep( 0.0, 0.6, auf ) );
  h = mix( h, vec3( 1.0 ), exp( - 9.0 * auf ) );
  return mix( vec3( 0.95 ), mix( h, vec3( 2.0, 1.75, 1.45 ), 0.8 * smoothstep( 0.05, 0.6, wolke ) ), klar );
}
// … die Häuser rund um den Platz (a = wie viel davon Haus ist; hell = Licht auf den Wänden, lampe = 1: Es ist Nacht, und in
// jedem dritten Fenster brennt Licht). Aus der Ferne sind die Wellen kleiner als ein Bildpunkt (px): Die Fenster lägen dann
// scharf und groß wie Häuser im Wasser. Dort laufen ihre Lichter zu langen Streifen auseinander, die aufs Auge zeigen …
vec4 ckHaeuser( vec3 r, float ufer, vec3 hell, float lampe, float px ) {
  float y = ( 15.0 + ufer ) / max( length( r.xz ), 0.2 ) * abs( r.y );
  float rund = atan( r.z, r.x ) * 0.15915 + 0.5;
  float nr = rund * 11.0;
  vec2 z = ckZufall( vec2( floor( nr ), 3.0 ) );
  float traufe = 8.0 + 5.0 * z.x + 2.6 * ( 1.0 - abs( 2.0 * fract( nr ) - 1.0 ) );
  vec2 g = abs( fract( vec2( nr * 3.6, y / 3.1 ) ) - 0.5 );
  float fenster = ( 1.0 - smoothstep( 0.2, 0.3, g.x ) ) * ( 1.0 - smoothstep( 0.24, 0.34, g.y ) );
  float an = step( ckZufall( vec2( floor( nr * 3.6 ), floor( y / 3.1 ) ) ).x, 0.36 );
  float weit = smoothstep( 0.12, 0.6, px );
  vec2 s = ckZufall( vec2( floor( rund * 540.0 ), 7.0 ) );
  float streifen = s.x * s.x * s.x * ( 1.0 - abs( 2.0 * fract( rund * 540.0 ) - 1.0 ) ) * exp2( - y * ( 0.12 + 0.6 * s.y ) );
  vec3 wand = mix( vec3( 0.22, 0.41, 0.38 ), vec3( 0.18, 0.43, 0.52 ), z.y ) * ( 1.0 - 0.45 * mix( fenster, 0.29, weit ) );
  return vec4( wand * hell + vec3( 1.0, 0.56, 0.22 ) * ( 0.78 * lampe * mix( fenster * an, streifen, weit ) ), 0.9 * ( 1.0 - smoothstep( traufe - 0.6, traufe + 0.6, y ) ) );
}
// … und der Sockel in der Mitte (m = von hier zu seiner Achse, R = sein Radius)
float ckSockel( vec2 m, float R, vec3 r ) {
  float flach = max( length( r.xz ), 0.001 );
  vec2 hin = r.xz / flach;
  float zu = dot( m, hin );
  float neben = length( m - hin * zu );
  float hoch = max( zu - sqrt( max( R * R - neben * neben, 0.0 ) ), 0.0 ) / flach * abs( r.y );
  return step( 0.0, zu ) * ( 1.0 - smoothstep( R * 0.86, R * 0.94, neben ) ) * ( 1.0 - smoothstep( R * 1.6, R * 2.6 + 0.3, hoch ) );
}
`;
const FARBE = /* glsl */ `#include <color_fragment>
// (Ableitungen außerhalb der Verzweigungen, sonst stehen sie nicht je Bildpunkt fest)
vec2 ckDx = dFdx( vWuv );
vec2 ckDy = dFdy( vWuv );
vec2 ckWx = dFdx( vCwGerade.xz );
vec2 ckWy = dFdy( vCwGerade.xz );
vec3 ckRichtung = ckLauf( dFdx( vViewPosition ), dFdy( vViewPosition ), ckDx, ckDy );
float ckPixel = max( length( ckDx ), length( ckDy ) );
bool ckFlach = vKind < 0.5 && abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ).y ) > 0.7;
vec4 ckOrt = vec4( 0.0 );
vec3 ckWelle = vec3( 0.0 );
vec2 ckDreh = vec2( 1.0, 0.0 );
float ckBlitz = 0.0;
float ckWeiss = 0.0;
if ( ckFlach ) {
  // Wie das Becken gedreht in der Welt steht, aus den Ableitungen (ohne Kehrmatrix: Von der Seite gesehen wäre sie unendlich)
  ckDreh = vec2( dot( ckDx, ckWx ) + dot( ckDy, ckWy ), ckDx.x * ckWx.y - ckDx.y * ckWx.x + ckDy.x * ckWy.y - ckDy.y * ckWy.x );
  ckDreh /= max( length( ckDreh ), 1e-9 );
  ckOrt = ckLage( vFlow );
  vec2 q = ckBiege( vWuv, uWater.x );
  ckWelle = ckWellen( vWuv, q, uWater.x, ckPixel, vFlow, ckOrt );
  diffuseColor = ckWasser( vWuv, q, uWater.x, ckPixel, ckOrt, diffuseColor.rgb, ckWelle.z, uWater.y );
  ckBlitz = ckFunken( vWuv, uWater.x, ckPixel, ckOrt.y );
  ckWelle.xy = ckDrehe( ckWelle.xy, ckDreh );
} else if ( vKind < 0.5 ) {
  diffuseColor = vec4( ckWand( vWuv, uWater.x, ckPixel, diffuseColor.rgb ), 0.86 );
} else {
  vec3 ckV = normalize( vViewPosition );
  if ( vKind < 1.5 ) {
    vec2 ckS = ckStrahl( vWuv, uWater.x, max( abs( ckDx.y ), abs( ckDy.y ) ), vFlow, ckQuer( normalize( vNormal ), ckV, ckRichtung ) );
    ckWeiss = ckS.x;
    diffuseColor = vec4( diffuseColor.rgb * mix( vec3( 0.45, 0.74, 0.92 ), vec3( 1.1 ), ckS.x ), ckS.y );
  } else if ( vKind < 2.5 ) {
    ckWeiss = 0.8;
    diffuseColor.a = ckTropfen( vNormal, ckV );
  } else if ( vKind < 3.5 ) diffuseColor = ckRing( vWuv.y, vLife, diffuseColor.rgb );
  else {
    ckWeiss = 1.0;
    diffuseColor = vec4( diffuseColor.rgb * 1.1, ckGischt( vNormal, ckV, vWuv.y, uWater.x + vFlow.w, ckPixel ) );
  }
  // (was durchsichtig ist, darf nicht in die Tiefe schreiben: Dahinter fehlte sonst der nächste Strahl)
  if ( diffuseColor.a < 0.1 ) discard;
}
`;
const NORMALE = /* glsl */ `#include <normal_fragment_begin>
if ( ckFlach ) normal = normalize( normal - ( viewMatrix * vec4( ckWelle.x, 0.0, ckWelle.y, 0.0 ) ).xyz );
`;
// Im Wasserspiel (uShow.x > 0, BrunnenTV Spezial) leuchtet das Wasser in wandernden Farben (Farbenspiel wie am Bellagio).
const LEUCHTEN = /* glsl */ `#include <emissivemap_fragment>
if (uShow.x > 0.001) {
  // kräftige Farben (Farbton rund um den Kreis, volle Sättigung), langsam wandernd und je Strahl versetzt
  float ckH = fract(uShow.y * 0.16 + vWuv.y * 0.08 + vWuv.x * 0.04 + vFlow.z * 0.11);
  vec3 ckHue = clamp(abs(fract(ckH + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
  // im Takt der Musik pulsiert das Licht
  float ckBeat = 0.75 + 0.25 * sin(uShow.y * 7.48);
  diffuseColor.rgb = mix(diffuseColor.rgb, ckHue * 0.6, 0.85 * uShow.x);
  totalEmissiveRadiance += ckHue * (0.85 * ckBeat * uShow.x);
}
if (vKind > 0.5 && abs(vKind - 3.0) > 0.5) {
  // (Licht im Wasser: so viel wie der Tag hergibt, nachts leuchtet kein Strahl von selbst, curve.js uTag)
  totalEmissiveRadiance += vec3(0.22, 0.27, 0.32) * (uTag * (0.4 + 0.6 * ckWeiss));
}
`;
const SPIEGEL = /* glsl */ `
#if defined( CW_SUN ) && defined( USE_FOG ) && NUM_DIR_LIGHTS > 0
if ( ckFlach ) {
  vec3 v = inverseTransformDirection( normalize( vViewPosition ), viewMatrix );
  vec3 n = inverseTransformDirection( normal, viewMatrix );
  vec3 r = reflect( - v, n );
  float f = 1.0 - saturate( dot( n, v ) );
  f *= f;
  f = 0.05 + 0.85 * f * f;
  vec3 licht = directionalLights[0].color * cwSunK;
  float wolke = textureLod( uCloudTex, r.xz / ( abs( r.y ) + 0.22 ) * 0.42 + vCwGerade.xz * 0.004, 2.0 ).r;
  vec3 bild = fogColor * ckHimmel( r, uCloud.z * ${(1 / CLOUD.strength).toFixed(3)}, wolke );
  vec4 platz = ckHaeuser( r, ckOrt.x, fogColor * 0.5 + licht * 0.14, uLampe, ckPixel );
  bild = mix( bild, platz.rgb, platz.a );
  if ( vFlow.w > - 0.01 ) {
    float sockel = ckSockel( ckDrehe( - vWuv, ckDreh ), max( length( vWuv ) - vFlow.w, 0.05 ), r );
    bild = mix( bild, vec3( 0.55, 0.52, 0.45 ) * ( fogColor * 0.35 + licht * 0.14 ), 0.9 * sockel );
  }
  outgoingLight = totalDiffuse * ( 1.0 - f ) + bild * f + totalEmissiveRadiance + reflectedLight.directSpecular * 0.6 + directLight.color * ( 0.8 * ckBlitz );
  diffuseColor.a = mix( diffuseColor.a, 1.0, f );
}
#endif
`;

/** Alle Teile des Shaders, für Prüfstände. */
export const WASSER_GLSL = { PARS, VERT, HILFE, FARBE, NORMALE, LEUCHTEN, SPIEGEL };

/**
 * Das Wassermaterial aus dem Material der Fabrik (deren eigener Eingriff, die Weltkrümmung, bleibt). Durchscheinend, aber mit
 * Tiefenschreiben: Becken und Boden liegen darunter, also stimmt die Reihenfolge innerhalb eines Brunnens (erst die Fläche,
 * dann Strahlen und Tropfen darüber).
 */
export function waterMaterial(F, uWater, uShow) {
  const mat = F.std({ vertexColors: true, roughness: 0.16, metalness: 0, envMapIntensity: 1.1, transparent: true });
  const vorher = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    vorher.call(mat, shader, renderer);
    shader.uniforms.uWater = uWater;
    shader.uniforms.uShow = uShow;
    shader.uniforms.uTag = sunUniforms.uTag;
    shader.vertexShader = 'attribute vec4 aFlow;\nattribute float aKind;\n' + PARS + FERN + shader.vertexShader.replace('#include <begin_vertex>', VERT);
    shader.fragmentShader = PARS + shader.fragmentShader.replace('void main() {', HILFE + 'void main() {').replace('#include <color_fragment>', FARBE)
      .replace('#include <normal_fragment_begin>', NORMALE).replace('#include <emissivemap_fragment>', LEUCHTEN)
      .replace('#include <opaque_fragment>', SPIEGEL + '#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => key.call(mat) + '|water';
  return mat;
}
