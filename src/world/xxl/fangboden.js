// Fangboden unter den Falten enger Kurven. Die gebogene Welt (curve.js) staucht innen alles weich zum Mittelpunkt der
// Kurve hin, jede Reihe zu ihrem eigenen. Im Übergangsbogen wandert dieser Mittelpunkt: Jenseits des Mittelpunkts der
// engsten Stelle liegen dann zwei Teile der Welt (vor und nach der Kurve) übereinander, jeder auf seiner eigenen Höhe
// (die Straße fällt oder steigt dazwischen). Von oben deckt der obere Teil den unteren, aber flach von der Seite sieht
// man unter die freie Kante des oberen hindurch, und wo der untere Teil schon vorher endet, schien bisher der Himmel
// durch: ein cremefarbener Keil im Wasser des Rheins bei St. Goar, im Feld neben anderen Kurven mit Gefälle.
//
// Unter jeder engen Kurve liegt deshalb ein Fangboden: ein Netz um den Mittelpunkt der engsten Stelle, tiefer als alles
// darüber. Er deckt nichts zu: Er zeichnet nur, wo die Tiefe noch leer ist (FANG_FAR), also nur dort, wo sonst der
// Himmel unter der Welt durchschiene, und nur wo der Blick zu ihm eine Falte kreuzt (sonst bleibt alles, wie es war).
// Er trägt das Aussehen dessen, was an seiner Stelle liegt: Für jeden Punkt P sucht er die Stellen der Welt vor der
// Biegung, die die Biegung nach P bringt (Urbilder: die Reihe, deren Normale durch P geht, und dort die Querlage, deren
// Stauchung P trifft), und zeigt das oberste: Wasser mit den Wellen dieses Flusses über einem Loch im Boden, sonst
// Wiese mit der Kachel des Bodens, Wolkenschatten an der Stelle vor der Biegung. Die Biegung selbst bleibt unverändert
// (kein Scheren, keine Stufe, die es vorher nicht gab, nichts verschwindet).
//
// Rechenweg: Die Suche über alle Reihen ist teuer. Sie läuft deshalb einmal je Kurve auf der Grafikkarte in eine
// kleine Tafel (FANG.tex² Felder um den Mittelpunkt, im Rahmen der Kurve: Ursprung im Mittelpunkt, x quer, −z längs
// zur engsten Stelle). Der Rahmen bewegt sich mit der Kurve starr mit (alles ist relativ zum Spieler), die Tafel gilt
// also, solange Verlauf und Löcher der Kurve gleich bleiben (sign). Je Feld: s des obersten Urbilds (Hinweis), tiefste
// Straßenhöhe der Urbilder, Falte ja/nein. Eine zweite Tafel hält je Punkt des Netzes die tiefste Höhe ringsum, eine
// dritte die Falten, etwas verbreitert. Je Bildpunkt prüft der Fragment-Shader, ob der Blick eine Falte kreuzt, und
// sucht dann nur noch wenige Reihen um den Hinweis.
import * as THREE from 'three';
import { curveTable, curveUniforms, curveAt, curve, CURVE_U0, CURVE_DS } from '../../curve.js';
import { BODEN, HOLES, STENCIL_BACK } from './ground.js';
import { waterOf, uferlos } from '../kit/river.js';
import { FARBPUFFER } from '../../farbpuffer.js';

/** Ebene des Fangbodens: Nur die Kameras des Hauptbilds (Spiel, Fotos, Album) schalten sie zu (main.js). */
export const FANG_LAYER = 6;

export const FANG = {
  // ab dieser Krümmung (1/m) ist eine Kurve eng genug für einen Fangboden: Landstraßenkurven (R 110 … 300); engere
  // Bögen sind Rampen der Anschlussstellen, dort gilt die Rückfaltung (curve.js FOLD)
  k: 1 / 300,
  kmax: 1 / 60,
  turn: 0.35, // rad: so weit muss sich die Straße im Bogen mindestens drehen
  d: [-150, 1500], // m: Lage der engsten Stelle voraus
  r: 320, // m: halbe Seite um den Mittelpunkt
  cells: 32, // Netz: so viele Felder je Seite (20 m)
  tex: 128, // Tafel: so viele Felder je Seite (5 m)
  // m: so weit unter der tiefsten Straßenhöhe seiner Urbilder, ohne Wasser (Boden, Bankette, Unterbau der Knoten) …
  deep: 1.5,
  // … und unter dem tiefsten Wasser, dessen Loch im Boden in diese Reihen reicht (Wasserspiegel drop unter der
  // Straße, Grund und Kaimauern bis 0,8 m tiefer); der Fluss eines Orts hat keinen eigenen Wert dabei: 3,8 m
  wet: 0.9,
  town: 3.8,
  fold: 25, // m: weiter auseinander vor der Biegung = zwei Teile der Welt übereinander (wie der Messkasten)
  reach: 1100, // m: so weit quer zu ihrer Reihe liegt Welt (der Boden ist bis 1100 m neben der Straße eben)
  near: 3, // Reihen: so weit sucht der Fragment-Shader um den Hinweis der Tafel
  iter: 4, // Schritte je Urbild (cwFangRoot) …
  golden: 8, // … und für die Umkehr nahe der freien Kante einer gestauchten Fläche (cwFangFind)
  // m: so hoch über der höchsten Straße seiner Reihen kann eine Lücke der Welt liegen, durch die man ihn sieht (der
  // Boden liegt auf der Höhe der Straße)
  climb: 1,
  look: 16, // Proben längs des Blicks zwischen diesen Höhen (fangTest)
  // Felder der Tafel (je 5 m): so weit um eine Falte gilt ein Feld als Falte (dritte Tafel); deckt die Lücken zwischen
  // den Proben längs des Blicks und den Fächer um den Mittelpunkt, wo die Reihen zusammenlaufen und die Tafel die
  // Falte nicht in jedem Feld erkennt (tools/fangboden-test.mjs: mit 1 und 16 Proben fehlte er in jedem zwanzigsten
  // Blick, mit 3 genügen schon 12)
  wide: 3,
  // Felder: so weit verbreitert für die Prüfung je Feld des Netzes (cwFangKeep: eine Strecke aus 24 Proben statt 16 und
  // je Bildpunkt, über ein 28 m breites Feld – verbreitert um dessen halbe Breite, den halben Abstand der Proben und
  // eine Reserve)
  cull: 8,
  cullLook: 24,
  // m: so weit darf sich der Verlauf gegen den Rahmen verschieben, bevor die Tafeln neu gerechnet werden (hinter dem
  // Spieler: tolBack, die Tabelle wackelt dort von Bild zu Bild um einen Meter) …
  tol: 0.5,
  tolBack: 3,
  // … und je Meter Abstand vom Mittelpunkt so viel mehr (dreht sich der Verlauf ein wenig gegen den Rahmen, wandern
  // seine fernen Punkte weit, die Felder der Tafel aber nur um Bruchteile ihrer 5 m)
  tolFar: 0.003,
  // … gezählt nur, wo er höchstens so weit (m) neben dem Netz liegt: Das ferne Ende der Tabelle plant der Kurs noch
  // und schiebt es um viele Meter hin und her; dessen Reihen erreichen das Netz nur mit Wiese weit neben ihrer Straße
  margin: 120,
  every: 15, // … und das höchstens alle so viele Bilder je Kurve, und je Bild für höchstens eine Kurve
  n: 3, // höchstens so viele zugleich
};
const TILE = 7; // wie der Boden (ground.js)
const NONE = 30000; // kein Urbild (in der Tafel)
const U0 = CURVE_U0.toFixed(4);
const U1 = (1 - CURVE_U0).toFixed(4);
const R = FANG.r.toFixed(1);

// GLSL: Urbilder des Punkts P (gebogene Welt, Raum des Spielers) zwischen den Reihen j0 und j1. Die Normale der
// Reihe j geht durch P, wo sich das Vorzeichen von (P − Q) · T zwischen zwei Reihen ändert; dort geradlinig zwischen
// ihnen (der Bogen zwischen zwei Stützstellen weicht davon um Zentimeter ab). Querlage t, zurückgerechnet durch die
// Stauchung innen (cwOffset in curve.js: f = xr − gu / k mit gu = 1 − (1 − U0) · e, e = exp((U0 − u) / (1 − U0))):
// Jenseits des Mittelpunkts (gu ≥ 1) hat die Reihe dort nichts. Je Urbild: Lage vor der Biegung q = (x, −d), nass
// (Loch im Boden), Höhe der Fläche h. Ergebnis: tiefste Straßenhöhe der Urbilder (1e9: keins); dazu das oberste
// Urbild (das, was man von oben dort sieht; in einem Spalt zwischen zwei Teilen der Welt das, was ihn umgibt): Lage,
// Meter längs und quer im Fluss, nass; fold: wie weit die Urbilder vor der Biegung auseinander liegen.
const FIND = /* glsl */ `
uniform sampler2D uCurve;
uniform vec4 uHoleA[${HOLES}];
uniform vec4 uHoleB[${HOLES}];
float cwFangWet(vec2 q, out vec2 river) {
  river = q;
  for (int i = 0; i < ${HOLES}; i++) {
    vec4 ha = uHoleA[i];
    vec4 hb = uHoleB[i];
    vec2 rd = q - ha.xy;
    float across = dot(rd, vec2(-ha.w, ha.z));
    float along = dot(rd, ha.zw) - hb.w * across;
    if (abs(across) < hb.x && along > hb.y && along < hb.z) {
      river = vec2(along, across);
      return 1.0;
    }
  }
  return 0.0;
}
// die Reihe zwischen zwei Stützstellen (a, b; Zeile 1: a1, b1) beim Anteil t, wie cwSample in curve.js: Lage, Kurs
// und Höhe glatt (Hermite), Krümmung und Bezugslinie geradlinig → m = (Q, Kurs, Höhe), m1 = (kappa, xref)
void cwFangRow(vec4 a, vec4 b, vec4 a1, vec4 b1, float t, out vec4 m, out vec2 m1) {
  float t2 = t * t;
  float t3 = t2 * t;
  float h00 = 2.0 * t3 - 3.0 * t2 + 1.0;
  float h10 = (t3 - 2.0 * t2 + t) * ${CURVE_DS.toFixed(4)};
  float h01 = 3.0 * t2 - 2.0 * t3;
  float h11 = (t3 - t2) * ${CURVE_DS.toFixed(4)};
  vec2 Ta = vec2(-sin(a.z), -cos(a.z));
  vec2 Tb = vec2(-sin(b.z), -cos(b.z));
  m.xy = h00 * a.xy + h10 * (1.0 - a1.y * a1.x) * Ta + h01 * b.xy + h11 * (1.0 - b1.y * b1.x) * Tb;
  m.z = h00 * a.z + h10 * a1.x + h01 * b.z + h11 * b1.x;
  m.w = h00 * a.w + h10 * a1.z + h01 * b.w + h11 * b1.z;
  m1 = mix(a1.xy, b1.xy, t);
}
// g: Abstand von P zur Normalen der Reihe beim Anteil t (längs); Null, wo die Normale durch P geht
float cwFangG(vec2 P, vec4 a, vec4 b, vec4 a1, vec4 b1, float t, out vec4 m, out vec2 m1) {
  cwFangRow(a, b, a1, b1, t, m, m1);
  return dot(P - m.xy, vec2(-sin(m.z), -cos(m.z)));
}
// die Nullstelle von g zwischen lo und hi (g dort glo und ghi, verschiedene Vorzeichen): Regula falsi (Illinois)
float cwFangRoot(vec2 P, vec4 a, vec4 b, vec4 a1, vec4 b1, float lo, float glo, float hi, float ghi, out vec4 m, out vec2 m1) {
  for (int i = 0; i < ${FANG.iter}; i++) {
    float f = lo - glo * (hi - lo) / (ghi - glo);
    float g = cwFangG(P, a, b, a1, b1, f, m, m1);
    if ((g < 0.0) == (glo < 0.0)) {
      lo = f;
      glo = g;
      ghi *= 0.5;
    } else {
      hi = f;
      ghi = g;
      glo *= 0.5;
    }
  }
  float f = lo - glo * (hi - lo) / (ghi - glo);
  cwFangG(P, a, b, a1, b1, f, m, m1);
  return f;
}
// ein Urbild auf der Reihe m (Anteil f nach der Stützstelle j − 1) in die Ergebnisse von cwFangFind aufnehmen
void cwFangPre(vec2 P, int j, float f, vec4 m, vec2 m1, float drop, inout float yMin, inout float hTop, inout vec2 q0, inout vec2 qTop, inout vec2 rTop, inout float wetTop, inout float fold) {
  float t = dot(P - m.xy, vec2(cos(m.z), -sin(m.z)));
  float x = t;
  float fx = 1.0;
  float u = (m1.y - t) * m1.x;
  if (abs(t) >= ${FANG.reach.toFixed(1)}) return;
  if (u > ${U0}) {
    if (u >= 1.0) return;
    fx = (1.0 - u) / ${U1};
    x = m1.y - (${U0} - ${U1} * log(fx)) / m1.x;
  }
  vec2 q = vec2(x, -(texelFetch(uCurve, ivec2(0, 1), 0).w + (float(j - 1) + f) * ${CURVE_DS.toFixed(4)}));
  vec2 river;
  float wet = cwFangWet(q, river);
  float h = m.w - wet * drop * fx;
  if (yMin > 1e8) q0 = q;
  fold = max(fold, distance(q, q0));
  yMin = min(yMin, m.w);
  if (h > hTop) {
    hTop = h;
    qTop = q;
    rTop = river;
    wetTop = wet;
  }
}
float cwFangFind(vec2 P, int j0, int j1, float drop, out vec2 qTop, out vec2 rTop, out float wetTop, out float fold) {
  j0 = clamp(j0, 0, ${curveTable.n - 1});
  j1 = clamp(j1, 0, ${curveTable.n - 1});
  float yMin = 1e9;
  float hTop = -1e9;
  vec2 q0 = vec2(0.0);
  qTop = vec2(0.0);
  rTop = vec2(0.0);
  wetTop = 0.0;
  fold = 0.0;
  vec4 a = texelFetch(uCurve, ivec2(j0, 0), 0);
  vec4 a1 = texelFetch(uCurve, ivec2(j0, 1), 0);
  float sa = dot(P - a.xy, vec2(-sin(a.z), -cos(a.z)));
  float ua = (a1.y - dot(P - a.xy, vec2(cos(a.z), -sin(a.z)))) * a1.x;
  for (int j = j0 + 1; j <= j1; j++) {
    vec4 b = texelFetch(uCurve, ivec2(j, 0), 0);
    vec4 b1 = texelFetch(uCurve, ivec2(j, 1), 0);
    float sb = dot(P - b.xy, vec2(-sin(b.z), -cos(b.z)));
    float ub = (b1.y - dot(P - b.xy, vec2(cos(b.z), -sin(b.z)))) * b1.x;
    vec4 m;
    vec2 m1;
    if ((sa < 0.0) != (sb < 0.0)) {
      // die Normale einer Reihe dazwischen geht durch P (geradlinig zwischen den Reihen geschätzt läge sie weit innen,
      // wo die Normalen zusammenlaufen, um Meter daneben: genau gesucht)
      float f = cwFangRoot(P, a, b, a1, b1, 0.0, sa, 1.0, sb, m, m1);
      cwFangPre(P, j, f, m, m1, drop, yMin, hTop, q0, qTop, rTop, wetTop, fold);
    } else if (max(ua, ub) > 0.9 && min(ua, ub) < 1.1) {
      // nahe u = 1 laufen die Normalen durch P zusammen (die freie Kante einer gestauchten Fläche): Dort kehrt g um,
      // und zwei Normalen können durch P gehen, ohne dass es an den Reihen zu sehen wäre. Die Umkehr suchen (goldener
      // Schnitt), wechselt g dort das Vorzeichen, je eine Nullstelle davor und danach
      float sg = sa < 0.0 ? -1.0 : 1.0;
      float lo = 0.0;
      float hi = 1.0;
      float x1 = 0.381966;
      float x2 = 0.618034;
      float g1 = sg * cwFangG(P, a, b, a1, b1, x1, m, m1);
      float g2 = sg * cwFangG(P, a, b, a1, b1, x2, m, m1);
      for (int i = 0; i < ${FANG.golden}; i++) {
        if (g1 < g2) {
          hi = x2;
          x2 = x1;
          g2 = g1;
          x1 = lo + 0.381966 * (hi - lo);
          g1 = sg * cwFangG(P, a, b, a1, b1, x1, m, m1);
        } else {
          lo = x1;
          x1 = x2;
          g1 = g2;
          x2 = lo + 0.618034 * (hi - lo);
          g2 = sg * cwFangG(P, a, b, a1, b1, x2, m, m1);
        }
      }
      float fm = g1 < g2 ? x1 : x2;
      float gm = sg * min(g1, g2);
      if ((gm < 0.0) != (sa < 0.0)) {
        float f = cwFangRoot(P, a, b, a1, b1, 0.0, sa, fm, gm, m, m1);
        cwFangPre(P, j, f, m, m1, drop, yMin, hTop, q0, qTop, rTop, wetTop, fold);
        f = cwFangRoot(P, a, b, a1, b1, fm, gm, 1.0, sb, m, m1);
        cwFangPre(P, j, f, m, m1, drop, yMin, hTop, q0, qTop, rTop, wetTop, fold);
      }
    }
    a = b;
    a1 = b1;
    sa = sb;
    ua = ub;
  }
  return yMin;
}
`;

// Tafel je Kurve (einmal): Feld → (s des obersten Urbilds relativ zur Kurve oder NONE, tiefste Straßenhöhe relativ zum
// Rahmen, Falte, nass). uBase: Mittelpunkt x, z und Kurs th des Rahmens, Höhe Y des Rahmens; uRows: Reihen j0, j1,
// Wasserspiegel, s der Kurve minus s des Spielers.
const BAKE_VERT = /* glsl */ `
varying vec2 vL;
void main() {
  vL = position.xy * ${R};
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
const BAKE_FRAG = /* glsl */ `
uniform vec4 uBase;
uniform vec4 uRows;
varying vec2 vL;
${FIND}
void main() {
  // Feld (Rahmen: x quer, vL.y = −z längs) → Raum des Spielers (wie Object3D mit rotation.y = Kurs)
  vec2 L = vec2(vL.x, -vL.y);
  float c = cos(uBase.z);
  float s = sin(uBase.z);
  vec2 P = uBase.xy + vec2(L.x * c + L.y * s, -L.x * s + L.y * c);
  vec2 q;
  vec2 r;
  float wet;
  float fold;
  float y = cwFangFind(P, int(uRows.x), int(uRows.y), uRows.z, q, r, wet, fold);
  gl_FragColor = y > 1e8 ? vec4(${NONE.toFixed(1)}, ${NONE.toFixed(1)}, 0.0, 0.0)
    : vec4(-q.y - uRows.w, y - uBase.w, fold > ${FANG.fold.toFixed(1)} ? 1.0 : 0.0, wet);
}
`;
// zweite Tafel: je Punkt des Netzes die tiefste Höhe der Felder bis zu einem Netzfeld ringsum (zwischen den Punkten
// liegt das Netz so unter allem, auch wo ein Teil der Welt an einer Kante endet)
const MIN_FRAG = /* glsl */ `
uniform sampler2D uTab;
varying vec2 vL;
void main() {
  ivec2 v = ivec2(floor(gl_FragCoord.xy));
  int k = ${FANG.tex / FANG.cells};
  float y = ${NONE.toFixed(1)};
  for (int dj = -k; dj < k; dj++) {
    for (int di = -k; di < k; di++) {
      ivec2 t = clamp(v * k + ivec2(di, dj), ivec2(0), ivec2(${FANG.tex - 1}));
      y = min(y, texelFetch(uTab, t, 0).y);
    }
  }
  gl_FragColor = vec4(y, 0.0, 0.0, 0.0);
}
`;
// dritte Tafel: Falte im Feld oder bis FANG.wide Felder daneben (x; für cwFangSeen), bis FANG.cull Felder daneben (y; für
// cwFangKeep)
const FOLD_FRAG = /* glsl */ `
uniform sampler2D uTab;
varying vec2 vL;
void main() {
  ivec2 v = ivec2(floor(gl_FragCoord.xy));
  float f = 0.0;
  float g = 0.0;
  for (int dj = -${FANG.cull}; dj <= ${FANG.cull}; dj++) {
    for (int di = -${FANG.cull}; di <= ${FANG.cull}; di++) {
      float t = texelFetch(uTab, clamp(v + ivec2(di, dj), ivec2(0), ivec2(${FANG.tex - 1})), 0).z;
      g = max(g, t);
      if (abs(di) <= ${FANG.wide} && abs(dj) <= ${FANG.wide}) f = max(f, t);
    }
  }
  gl_FragColor = vec4(f, g, 0.0, 0.0);
}
`;

// Tafeln lesen: Feld der Tafel bzw. Punkt des Netzes zum Ort L im Rahmen (x quer, y = −z längs). Zeile 0 der Tafel
// liegt bei y = −r (gl_FragCoord der Tafel), Spalte 0 bei x = −r.
const NEAR = /* glsl */ `
uniform sampler2D uFangTab;
uniform sampler2D uFangMin;
uniform sampler2D uFangFold;
uniform vec4 uFangS;
uniform float uFangTop;
ivec2 cwFangCell(vec2 L) {
  return clamp(ivec2(floor((L / ${R} * 0.5 + 0.5) * ${FANG.tex.toFixed(1)})), ivec2(0), ivec2(${FANG.tex - 1}));
}
// oberstes Urbild nahe dem Hinweis der Tafel am Ort L für den Punkt P (Raum des Spielers)
float cwFangNear(vec2 L, vec2 P, out vec2 q, out vec2 river, out float wet, out float fold) {
  vec4 a = texelFetch(uFangTab, cwFangCell(L), 0);
  if (a.x > ${(NONE / 2).toFixed(1)}) return 1e9;
  int j = int(floor((a.x + uFangS.x - texelFetch(uCurve, ivec2(0, 1), 0).w) / ${CURVE_DS.toFixed(4)}));
  return cwFangFind(P, j - ${FANG.near}, j + ${FANG.near + 1}, uFangS.y, q, river, wet, fold);
}
`;
// Netz: Höhe aus der zweiten Tafel (FANG.deep bzw. das tiefste Wasser darunter; ohne Urbild ringsum die tiefste
// Straße aller Reihen); cwPos wird die ungebogene Lage seines obersten Urbilds (Wolkenschatten). vFangC: die Kamera im
// Rahmen (wie vFangL und die Höhe, für den Blick in fangTest).
const FANG_VERT = FIND.replace('uniform sampler2D uCurve;', '') + NEAR + /* glsl */ `
varying vec2 vFangL;
varying vec2 vFangP;
varying float vFangY;
varying vec3 vFangC;
attribute vec2 aFangCell;
float cwFangKeep = 1.0;
// Höhe des Netzes am Punkt v (zweite Tafel) im Rahmen
float cwFangY(ivec2 v) {
  float m = texelFetch(uFangMin, clamp(v, ivec2(0), ivec2(${FANG.cells})), 0).x;
  return (m > ${(NONE / 2).toFixed(1)} ? uFangS.w : m) - uFangS.z;
}
// Kann man irgendwo in diesem Feld des Netzes (Mitte L, Höhen y0 … y1) den Fangboden durch eine Falte sehen? Wie
// cwFangSeen, aber für alle Punkte des Felds zugleich: von der Mitte aus bis dorthin, wo der Blick von der tiefsten Stelle
// die höchste Lücke erreicht, in der breiter verbreiterten Faltentafel (y). Sonst fällt das ganze Feld weg, bevor es ein
// Bildpunkt wird – so kostet er abseits der Falten fast nichts, auch wo die Grafikkarte verdeckte Bildpunkte nicht
// vorher verwirft.
float cwFangCull(vec2 L, float y0, vec3 C) {
  if (C.y <= y0 + 0.25) return 0.0;
  float hi = min(uFangTop, C.y);
  vec2 B = mix(C.xz, L, (C.y - hi) / (C.y - y0));
  float f = 0.0;
  for (int i = 0; i <= ${FANG.cullLook}; i++) f = max(f, texelFetch(uFangFold, cwFangCell(mix(L, B, float(i) / ${FANG.cullLook.toFixed(1)})), 0).y);
  return f;
}
vec4 cwFang(inout vec4 w, inout vec3 n) {
  vFangL = vec2(position.x, -position.z);
  ivec2 v = clamp(ivec2(floor((vFangL / ${R} * 0.5 + 0.5) * ${FANG.cells.toFixed(1)} + 0.5)), ivec2(0), ivec2(${FANG.cells}));
  float m = texelFetch(uFangMin, v, 0).x;
  float y = (m > ${(NONE / 2).toFixed(1)} ? uFangS.w : m) - uFangS.z;
  vFangY = y;
  vec3 c = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
  vFangC = vec3(c.x, c.y, -c.z);
  // das Feld dieses Punkts: alle seine Ecken entscheiden gleich (eigene Ecken je Feld, aFangCell: seine Mitte)
  vec2 Lc = vec2(aFangCell.x, -aFangCell.y);
  ivec2 v0 = ivec2(floor((Lc / ${R} * 0.5 + 0.5) * ${FANG.cells.toFixed(1)}));
  float y0 = min(min(cwFangY(v0), cwFangY(v0 + ivec2(1, 0))), min(cwFangY(v0 + ivec2(0, 1)), cwFangY(v0 + ivec2(1, 1))));
  cwFangKeep = cwFangCull(Lc, y0, vFangC);
  vec4 p = modelMatrix * vec4(position.x, y, position.z, 1.0);
  vFangP = p.xz;
  vec2 q;
  vec2 r;
  float wet;
  float fold;
  if (cwFangNear(vFangL, p.xz, q, r, wet, fold) < 1e8) w = vec4(q.x, 0.0, q.y, 1.0);
  return p;
}
`;
// Tiefe: die ferne Ebene (z = w, Tiefe 1 wie nach dem Löschen). Mit der Tiefenprüfung LessEqual besteht er so nur, wo
// noch nichts gezeichnet ist: Der Himmel schreibt keine Tiefe (sky.js), die Welt schreibt ihre. Nur was mit Versatz
// nach hinten liegt (Boden, Bankette), kann flach von der Seite gesehen selbst an der fernen Ebene klemmen; das markiert
// die Schablone (ground.js STENCIL_BACK). Ein Bildpunkt der Welt bleibt also immer, was er war; gezeichnet wird nur, wo
// sonst der Himmel stünde. Und gerechnet nur dort: Wo die Welt liegt, verwirft die Grafikkarte ihn vor dem
// Fragment-Shader (frühe Tiefen- und Schablonenprüfung; er schreibt weder Tiefe noch Schablone noch gl_FragDepth).
const PROJECTED = 'gl_Position = projectionMatrix * mvPosition;';
// (ein Feld ohne Falte in Sicht: hinter die ferne Ebene, das Dreieck fällt beim Zuschneiden weg)
const FANG_FAR = '\ngl_Position.z = gl_Position.w;\nif (cwFangKeep < 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);';
// Fragment: Sieht man ihn hier durch eine Falte? Der Blick von der Kamera zu diesem Punkt kreuzt die Höhen, in denen
// die Welt über ihm liegt (knapp über ihm bis FANG.climb über der höchsten Straße seiner Reihen), zwischen A und B; liegt dort
// nirgends eine Falte (dritte Tafel), verworfen – dann bleibt alles wie ohne Fangboden. Sonst das oberste Urbild genau
// an diesem Bildpunkt, ohne Urbild verworfen (dort ist auch sonst keine Welt); das Wasser verwirft, was trocken ist,
// die Wiese, was nass ist.
const FANG_FRAG = FIND + NEAR + /* glsl */ `
varying vec2 vFangL;
varying vec2 vFangP;
varying float vFangY;
varying vec3 vFangC;
vec2 cwFangRiver;
vec2 cwFangUv;
float cwFangFog = 1.0;
bool cwFangSeen() {
  vec3 F = vec3(vFangL.x, vFangY, vFangL.y);
  vec3 C = vFangC;
  float lo = F.y + 0.25;
  if (C.y <= lo) return false;
  // Dunst wie für die Welt in der Lücke: bis dorthin, wo der Blick ihre unterste Höhe erreicht (sonst schiene er durch
  // feine Ritzen heller als der Boden ringsum)
  cwFangFog = clamp((C.y - F.y - uFangS.z) / (C.y - F.y), 0.0, 1.0);
  float hi = min(uFangTop, C.y);
  vec2 A = mix(C.xz, F.xz, (C.y - lo) / (C.y - F.y));
  vec2 B = mix(C.xz, F.xz, (C.y - hi) / (C.y - F.y));
  float f = 0.0;
  for (int i = 0; i <= ${FANG.look}; i++) f = max(f, texelFetch(uFangFold, cwFangCell(mix(A, B, float(i) / ${FANG.look.toFixed(1)})), 0).x);
  return f > 0.5;
}
`;
// Was er hier nicht zeigt, verwirft er nicht (discard), sondern zeichnet es durchsichtig und hört auf: Ein Shader mit
// discard darf auf mancher Grafikkarte (und in SwiftShader) erst nach dem Rechnen gegen Tiefe und Schablone geprüft
// werden – dann rechnete jeder Bildpunkt seines Netzes, auch die von der Welt verdeckten. So prüft sie vorher.
const fangTest = (wet) => /* glsl */ `void main() {
  {
    if (!cwFangSeen()) {
      gl_FragColor = vec4(0.0);
      return;
    }
    // was die Welt an der Lücke selbst hat: wo der Blick ihre unterste Höhe erreicht (wie cwFangFog), sonst hier – so
    // setzt sich durch eine feine Ritze in der Wiese Wiese fort und nicht das Wasser, das schräg dahinter läge
    vec2 q;
    float w;
    float fold;
    float y = cwFangNear(mix(vFangC.xz, vFangL, cwFangFog), mix(cameraPosition.xz, vFangP, cwFangFog), q, cwFangRiver, w, fold);
    if (y > 1e8) y = cwFangNear(vFangL, vFangP, q, cwFangRiver, w, fold);
    if (y > 1e8 || w ${wet ? '<' : '>='} 0.5) {
      gl_FragColor = vec4(0.0);
      return;
    }
    cwFangUv = vec2(q.x, -q.y) / ${TILE.toFixed(1)};
  }`;

/** Zwilling von cwFangRow: Reihe zwischen den Stützstellen ja und jb beim Anteil t → [Qx, Qz, Kurs, Höhe, kappa, xref]. */
function fangRow(ja, jb, t) {
  const D = curveTable.data;
  const N = curveTable.n;
  const a = ja * 4;
  const b = jb * 4;
  const a1 = (N + ja) * 4;
  const b1 = (N + jb) * 4;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = (t3 - 2 * t2 + t) * CURVE_DS;
  const h01 = 3 * t2 - 2 * t3;
  const h11 = (t3 - t2) * CURVE_DS;
  const ta = h10 * (1 - D[a1 + 1] * D[a1]);
  const tb = h11 * (1 - D[b1 + 1] * D[b1]);
  return [
    h00 * D[a] + ta * -Math.sin(D[a + 2]) + h01 * D[b] + tb * -Math.sin(D[b + 2]),
    h00 * D[a + 1] + ta * -Math.cos(D[a + 2]) + h01 * D[b + 1] + tb * -Math.cos(D[b + 2]),
    h00 * D[a + 2] + h10 * D[a1] + h01 * D[b + 2] + h11 * D[b1],
    h00 * D[a + 3] + h10 * D[a1 + 2] + h01 * D[b + 3] + h11 * D[b1 + 2],
    D[a1] + (D[b1] - D[a1]) * t,
    D[a1 + 1] + (D[b1 + 1] - D[a1 + 1]) * t,
  ];
}

/**
 * Dasselbe auf der CPU (Zwilling von cwFangFind, für den Prüfstand tools/fangboden-test.mjs): Urbilder des Punkts
 * (px, pz) der gebogenen Welt zwischen den Reihen j0 und j1. wet(x, z): liegt die Stelle vor der Biegung in einem Loch
 * im Boden; drop: Wasserspiegel unter der Straße. → { yMin (Infinity: keins), top: { x, z, wet, h, d }, fold }.
 */
export function fangFind(px, pz, j0, j1, drop, wet, list = null) {
  const D = curveTable.data;
  const N = curveTable.n;
  j0 = Math.min(Math.max(j0, 0), N - 1);
  j1 = Math.min(Math.max(j1, 0), N - 1);
  let yMin = Infinity;
  let top = null;
  let first = null;
  let fold = 0;
  // g und u an Stützstelle j bzw. auf der Reihe m (fangRow)
  const gOf = (m) => (px - m[0]) * -Math.sin(m[2]) + (pz - m[1]) * -Math.cos(m[2]);
  const uOf = (m) => (m[5] - ((px - m[0]) * Math.cos(m[2]) - (pz - m[1]) * Math.sin(m[2]))) * m[4];
  const at = (j) => [D[j * 4], D[j * 4 + 1], D[j * 4 + 2], D[j * 4 + 3], D[(N + j) * 4], D[(N + j) * 4 + 1]];
  // cwFangRoot
  const root = (ja, j, lo, glo, hi, ghi) => {
    for (let i = 0; i < FANG.iter; i++) {
      const f = lo - (glo * (hi - lo)) / (ghi - glo);
      const g = gOf(fangRow(ja, j, f));
      if (g < 0 === glo < 0) {
        lo = f;
        glo = g;
        ghi *= 0.5;
      } else {
        hi = f;
        ghi = g;
        glo *= 0.5;
      }
    }
    return lo - (glo * (hi - lo)) / (ghi - glo);
  };
  // cwFangPre
  const pre = (ja, j, f) => {
    const m = fangRow(ja, j, f);
    const th = m[2];
    const t = (px - m[0]) * Math.cos(th) - (pz - m[1]) * Math.sin(th);
    const k = m[4];
    const xr = m[5];
    let x = t;
    let fx = 1;
    const u = (xr - t) * k;
    if (Math.abs(t) >= FANG.reach) return;
    if (u > CURVE_U0) {
      if (u >= 1) return;
      fx = (1 - u) / (1 - CURVE_U0);
      x = xr - (CURVE_U0 - (1 - CURVE_U0) * Math.log(fx)) / k;
    }
    const d = curveTable.d0 + (j - 1 + f) * CURVE_DS;
    const w = wet(x, -d) ? 1 : 0;
    const Y = m[3];
    const h = Y - w * drop * fx;
    if (!first) first = [x, -d];
    fold = Math.max(fold, Math.hypot(x - first[0], -d - first[1]));
    yMin = Math.min(yMin, Y);
    if (list) list.push({ x, z: -d, Y, h, fx });
    if (!top || h > top.h) top = { x, z: -d, wet: !!w, h, d };
  };
  const ma = at(j0);
  let sa = gOf(ma);
  let ua = uOf(ma);
  for (let j = j0 + 1; j <= j1; j++) {
    const ja = j - 1;
    const mb = at(j);
    const sb = gOf(mb);
    const ub = uOf(mb);
    if (sa < 0 !== sb < 0) pre(ja, j, root(ja, j, 0, sa, 1, sb));
    else if (Math.max(ua, ub) > 0.9 && Math.min(ua, ub) < 1.1) {
      // (die Umkehr von g: goldener Schnitt)
      const sg = sa < 0 ? -1 : 1;
      const G = (f) => sg * gOf(fangRow(ja, j, f));
      let lo = 0;
      let hi = 1;
      let x1 = 0.381966;
      let x2 = 0.618034;
      let g1 = G(x1);
      let g2 = G(x2);
      for (let i = 0; i < FANG.golden; i++) {
        if (g1 < g2) {
          hi = x2;
          x2 = x1;
          g2 = g1;
          x1 = lo + 0.381966 * (hi - lo);
          g1 = G(x1);
        } else {
          lo = x1;
          x1 = x2;
          g1 = g2;
          x2 = lo + 0.618034 * (hi - lo);
          g2 = G(x2);
        }
      }
      const fm = g1 < g2 ? x1 : x2;
      const gm = sg * Math.min(g1, g2);
      if (gm < 0 !== sa < 0) {
        pre(ja, j, root(ja, j, 0, sa, fm, gm));
        pre(ja, j, root(ja, j, fm, gm, 1, sb));
      }
    }
    sa = sb;
    ua = ub;
  }
  return { yMin, top, fold };
}

/**
 * Zwilling von Tafel und Netz (BAKE_FRAG, MIN_FRAG, cwFang) für die Kurve b (aus Fangboden.find und frame, Rahmen im
 * Raum des Spielers wie in diesem Bild): → { tab (je Feld { y, fold, wet }), at(vi, vj) → [x, y, z] des Netzpunkts im
 * Raum des Spielers, cell(px, pz) → Feld der Tafel unter diesem Punkt oder null, height(px, pz) → Höhe des Netzes dort, seen(cam, f) → zeichnet er dort von der Kamera aus }.
 */
export function fangBake(b, wet) {
  const T = FANG.tex;
  const M = FANG.cells;
  const tab = new Array(T * T);
  const c = Math.cos(b.th);
  const s = Math.sin(b.th);
  // Rahmen (x quer, y = −z längs) → Raum des Spielers und zurück
  const toP = (lx, ly) => [b.x + lx * c - ly * s, b.z - lx * s - ly * c];
  const toL = (px, pz) => [(px - b.x) * c - (pz - b.z) * s, -(px - b.x) * s - (pz - b.z) * c];
  for (let j = 0; j < T; j++) {
    for (let i = 0; i < T; i++) {
      const [px, pz] = toP((-1 + (2 * (i + 0.5)) / T) * FANG.r, (-1 + (2 * (j + 0.5)) / T) * FANG.r);
      const f = fangFind(px, pz, b.j0, b.j1, b.drop, wet);
      tab[j * T + i] = f.top ? { y: f.yMin - b.Y, fold: f.fold > FANG.fold, wet: f.top.wet } : { y: NONE, fold: false, wet: false };
    }
  }
  const k = T / M;
  const clampT = (i) => Math.min(Math.max(i, 0), T - 1);
  const mesh = new Float64Array((M + 1) * (M + 1));
  for (let vj = 0; vj <= M; vj++) {
    for (let vi = 0; vi <= M; vi++) {
      let y = NONE;
      for (let dj = -k; dj < k; dj++) {
        for (let di = -k; di < k; di++) y = Math.min(y, tab[clampT(vj * k + dj) * T + clampT(vi * k + di)].y);
      }
      mesh[vj * (M + 1) + vi] = (y > NONE / 2 ? b.yFlat - b.Y : y) - b.deep;
    }
  }
  // dritte Tafel (FOLD_FRAG): x near, y wide
  const near = new Uint8Array(T * T);
  const wide = new Uint8Array(T * T);
  for (let j = 0; j < T; j++) {
    for (let i = 0; i < T; i++) {
      for (let dj = -FANG.cull; dj <= FANG.cull; dj++) {
        for (let di = -FANG.cull; di <= FANG.cull; di++) {
          if (!tab[clampT(j + dj) * T + clampT(i + di)].fold) continue;
          wide[j * T + i] = 1;
          if (Math.abs(di) <= FANG.wide && Math.abs(dj) <= FANG.wide) near[j * T + i] = 1;
        }
      }
    }
  }
  const foldAt = (tbl, x, y) => tbl[clampT(Math.floor((y / FANG.r / 2 + 0.5) * T)) * T + clampT(Math.floor((x / FANG.r / 2 + 0.5) * T))];
  const at = (vi, vj) => {
    const [px, pz] = toP((-1 + (2 * vi) / M) * FANG.r, (-1 + (2 * vj) / M) * FANG.r);
    return [px, mesh[vj * (M + 1) + vi] + b.Y, pz];
  };
  const cell = (px, pz) => {
    const [lx, ly] = toL(px, pz);
    const i = Math.floor((lx / FANG.r / 2 + 0.5) * T);
    const j = Math.floor((ly / FANG.r / 2 + 0.5) * T);
    return i < 0 || j < 0 || i >= T || j >= T ? null : tab[j * T + i];
  };
  // Höhe des Netzes am Punkt (Raum des Spielers) oder null außerhalb: Dreiecke wie THREE.PlaneGeometry, jedes Feld
  // längs der Diagonale von (i, j + 1) nach (i + 1, j) geteilt
  const height = (px, pz) => {
    const [lx, ly] = toL(px, pz);
    const gx = ((lx + FANG.r) / (2 * FANG.r)) * M;
    const gy = ((ly + FANG.r) / (2 * FANG.r)) * M;
    const i = Math.floor(gx);
    const j = Math.floor(gy);
    if (i < 0 || j < 0 || i >= M || j >= M) return null;
    const u = gx - i;
    const w = gy - j;
    const m = (a, dj) => mesh[(j + dj) * (M + 1) + i + a];
    return b.Y + (u + w <= 1 ? m(0, 0) + (m(1, 0) - m(0, 0)) * u + (m(0, 1) - m(0, 0)) * w : m(1, 1) + (m(0, 1) - m(1, 1)) * (1 - u) + (m(1, 0) - m(1, 1)) * (1 - w));
  };
  // zeichnet der Fangboden am Punkt f seines Netzes, gesehen von der Kamera c (beide [x, y, z] im Raum des Spielers)?
  // (cwFangSeen)
  const seen = (cam, f) => {
    const [cx, cy] = toL(cam[0], cam[2]);
    const [fx, fy] = toL(f[0], f[2]);
    const Cy = cam[1] - b.Y;
    const Fy = f[1] - b.Y;
    const lo = Fy + 0.25;
    if (Cy <= lo) return false;
    const hi = Math.min(b.yTop - b.Y, Cy);
    const ta = (Cy - lo) / (Cy - Fy);
    const tb = (Cy - hi) / (Cy - Fy);
    for (let i = 0; i <= FANG.look; i++) {
      const t = ta + (tb - ta) * (i / FANG.look);
      if (foldAt(near, cx + (fx - cx) * t, cy + (fy - cy) * t)) return true;
    }
    return false;
  };
  // bleibt das Feld des Netzes unter dem Punkt f, gesehen von der Kamera (cwFangKeep)? Ein Feld, das wegfällt, zeigt
  // nichts – es muss also überall bleiben, wo seen zeichnet
  const keep = (cam, f) => {
    const [lx, ly] = toL(f[0], f[2]);
    const i = Math.min(Math.max(Math.floor(((lx + FANG.r) / (2 * FANG.r)) * M), 0), M - 1);
    const j = Math.min(Math.max(Math.floor(((ly + FANG.r) / (2 * FANG.r)) * M), 0), M - 1);
    const Lx = -FANG.r + ((i + 0.5) * 2 * FANG.r) / M;
    const Ly = -FANG.r + ((j + 0.5) * 2 * FANG.r) / M;
    const y0 = Math.min(mesh[j * (M + 1) + i], mesh[j * (M + 1) + i + 1], mesh[(j + 1) * (M + 1) + i], mesh[(j + 1) * (M + 1) + i + 1]);
    const [cx, cy] = toL(cam[0], cam[2]);
    const Cy = cam[1] - b.Y;
    if (Cy <= y0 + 0.25) return false;
    const hi = Math.min(b.yTop - b.Y, Cy);
    const tb = (Cy - hi) / (Cy - y0);
    const Bx = cx + (Lx - cx) * tb;
    const By = cy + (Ly - cy) * tb;
    for (let kk = 0; kk <= FANG.cullLook; kk++) {
      const t = kk / FANG.cullLook;
      if (foldAt(wide, Lx + (Bx - Lx) * t, Ly + (By - Ly) * t)) return true;
    }
    return false;
  };
  return { tab, mesh, at, cell, height, seen, keep, toL };
}

export class Fangboden {
  /**
   * @param {THREE.Object3D} parent
   * @param {import('./ground.js').Ground} ground der Boden (Gras, Löcher der Flüsse)
   * @param {object} core Stadtbaukasten (sein Wasser, kit/river.js)
   */
  constructor(parent, ground, core) {
    // three.js zieht für jedes neue Objekt eine Kennung aus Math.random: Der Fangboden soll den Zufall der Welt (in den
    // Prüfständen mit festem Keim) nicht verschieben, seine Kennungen kommen deshalb aus einer eigenen Folge
    const random = Math.random;
    let q = 0x9e3779b9;
    Math.random = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296;
    try {
      this.build(parent, ground, core);
    } finally {
      Math.random = random;
    }
    // zum Messen auf echter Grafik (__MA.xxl.fangboden(false)): ausgeschaltet zeichnet und rechnet er nichts. Seine
    // Tafeln halten echte Zahlen (Meter, Längen) in halben Gleitkommazahlen: Kann die Grafik dort nicht hineinzeichnen,
    // bleibt er aus (farbpuffer.js; Audit 9, Befund BR6, 16.12.2026 – sonst läge er nach leeren Tafeln quer im Bild)
    this.an = FARBPUFFER.halb;
  }

  build(parent, ground, core) {
    this.ground = ground;
    this.bends = [];
    this.baked = 0; // wie oft eine Tafel gerechnet wurde (Prüfstände)
    // Netz im Rahmen der Kurve (Meter), die Höhe kommt aus der zweiten Tafel
    // je Feld eigene Ecken (6 je Feld, wie PlaneGeometry geteilt), dazu seine Mitte (aFangCell: cwFangKeep)
    const grid = new THREE.PlaneGeometry(2 * FANG.r, 2 * FANG.r, FANG.cells, FANG.cells).toNonIndexed();
    grid.rotateX(-Math.PI / 2);
    const P = grid.attributes.position;
    const mid = new Float32Array(P.count * 2);
    for (let q = 0; q < P.count / 6; q++) {
      let x = 0;
      let z = 0;
      for (let i = 0; i < 6; i++) {
        x += P.getX(q * 6 + i) / 6;
        z += P.getZ(q * 6 + i) / 6;
      }
      for (let i = 0; i < 6; i++) mid.set([x, z], (q * 6 + i) * 2);
    }
    grid.setAttribute('aFangCell', new THREE.BufferAttribute(mid, 2));
    // Tafeln: ein Viereck über das ganze Bild, eigene Szene und Kamera
    this.bakeU = {
      uCurve: curveUniforms.uCurve,
      uHoleA: ground.uHoleA,
      uHoleB: ground.uHoleB,
      uBase: { value: new THREE.Vector4() },
      uRows: { value: new THREE.Vector4() },
    };
    const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: BAKE_VERT, fragmentShader, depthTest: false, depthWrite: false });
    this.bakeMat = pass(this.bakeU, BAKE_FRAG);
    this.minU = { uTab: { value: null } };
    this.minMat = pass(this.minU, MIN_FRAG);
    this.foldMat = pass(this.minU, FOLD_FRAG);
    this.bakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bakeMat);
    this.bakeMesh.frustumCulled = false;
    this.bakeScene = new THREE.Scene();
    this.bakeScene.add(this.bakeMesh);
    this.bakeCam = new THREE.Camera();
    const rt = (n) => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.group = new THREE.Group();
    this.group.name = 'Fangboden';
    this.rest = ground.restWiese();
    this.rest.layers.set(FANG_LAYER);
    this.group.add(this.rest);
    this.slots = [];
    for (let i = 0; i < FANG.n; i++) {
      // je Platz eigene Tafeln und Materialien (eigene Werte), der Shader ist für alle derselbe
      const tab = rt(FANG.tex);
      const min = rt(FANG.cells + 1);
      const fold = rt(FANG.tex);
      const u = {
        uFangTab: { value: tab.texture },
        uFangMin: { value: min.texture },
        uFangFold: { value: fold.texture },
        uFangS: { value: new THREE.Vector4() },
        uFangUv: { value: new THREE.Vector2() },
        uFangTop: { value: 0 },
      };
      // (die Farbe der Gegend wie der Boden, ground.js)
      const grass = this.material(new THREE.MeshLambertMaterial({ map: ground.tex }), { ...u, uBoden: { value: BODEN } }, false);
      const water = this.material(waterOf(core), u, true);
      const holder = new THREE.Group();
      const meshes = [grass, water].map((mat) => {
        const m = new THREE.Mesh(grid, mat);
        m.name = mat === water ? 'Fangboden Wasser' : 'Fangboden Wiese';
        m.frustumCulled = false;
        // nur im Hauptbild (FANG_LAYER, main.js): In Spiegel, Rückfahrkamera und Seitenfenster ist eine Falte ein paar
        // Pixel groß, dort kostete er auf Michaels Laptop (Adreno X1-85) mehr als im Hauptbild
        m.layers.set(FANG_LAYER);
        // ohne Schatten: Er liegt unter der Welt, Bäume und Häuser darüber träfen ihn an anderer Stelle als den Boden
        // neben dem Spalt
        m.receiveShadow = false;
        // nach der deckenden Welt, ohne Tiefe zu schreiben und auf der fernen Ebene (FANG_FAR): Er zeichnet nur, wo
        // die Tiefe noch leer ist, wo also nichts von der Welt liegt; alles andere verwirft die Tiefenprüfung vor dem
        // Fragment-Shader (fangTest).
        // Gezeichnet als erstes des durchsichtigen Teils (gleich nach allem Deckenden; was er nicht zeigt, hat Alpha 0)
        m.renderOrder = -100;
        mat.transparent = true;
        mat.depthWrite = false;
        // … und wo die Schablone leer ist (ground.js STENCIL_BACK: Boden, Bankette, Flicken, deren Tiefe flach von der
        // Seite an der fernen Ebene klemmt); er selbst schreibt keine
        mat.stencilWrite = true;
        mat.stencilFunc = THREE.NotEqualStencilFunc;
        mat.stencilRef = STENCIL_BACK;
        mat.stencilWriteMask = 0;
        holder.add(m);
        return m;
      });
      holder.visible = false;
      this.group.add(holder);
      this.slots.push({ u, tab, min, fold, holder, meshes, grass, water, bend: null, range: null, f: null, sign: null, age: 0 });
    }
    parent.add(this.group);
  }

  /**
   * Beim Laden (main.js boot): die drei Programme der Tafeln einmal übersetzen, mit einer leeren Tafel (keine Reihen)
   * in die Ziele des ersten Platzes – sonst entstünden sie erst an der ersten engen Kurve, mitten in der Fahrt (ein
   * Ruckler). Die Netze selbst übersetzt renderer.compile(scene) mit, auch unsichtbar. Und nach einem Zurücksetzen der
   * Grafikkarte sind alle Tafeln leer: dann jede neu rechnen.
   */
  warm(renderer) {
    if (!this.an) return;
    const S = this.slots[0];
    this.bake(renderer, S, { x: 0, z: 0, th: 0, Y: 0, j0: 0, j1: 0, drop: 0, s: 0 }, 0);
    S.sign = null;
    this.baked = 0;
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      for (const T of this.slots) T.sign = null;
    });
  }

  /**
   * Material für den Fangboden: Licht, Wolkenschatten und Nebel wie alles in der Welt, mit CW_FANG (curve.js ruft
   * cwFang statt curveWorld). wet: zeigt das Wasser (sonst die Wiese) – jedes verwirft, was das andere zeigt.
   */
  material(mat, u, wet) {
    if (mat.userData.curved !== true) curve(mat);
    mat.userData.curved = false; // für die Sichtprüfung (curve.js) ein gewöhnliches Material
    mat.defines = { ...mat.defines, CW_FANG: '' };
    const base = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey;
    const ground = this.ground;
    mat.onBeforeCompile = (sh, renderer) => {
      base.call(mat, sh, renderer);
      Object.assign(sh.uniforms, u, { uHoleA: ground.uHoleA, uHoleB: ground.uHoleB });
      sh.vertexShader = sh.vertexShader.replace('void main() {', FANG_VERT + '\nvoid main() {').replace(PROJECTED, PROJECTED + FANG_FAR);
      let frag = sh.fragmentShader.replace('void main() {', FANG_FRAG + '\n' + fangTest(wet));
      // (in den Falten der Welt liegt nur Wasser weit weg vom Ufer)
      if (wet) frag = frag.replaceAll('vRiver.', 'cwFangRiver.').replace('vec3 ckUfer = vUfer;', `vec3 ckUfer = vec3( ${uferlos.map((v) => v.toFixed(1)).join(', ')} );`);
      // die Kachel des Bodens an der Stelle vor der Biegung (wie ground.js: x / TILE, −z / TILE, gleitend mit s)
      else frag = 'uniform vec2 uFangUv;\nuniform mat3 uBoden;\n' + frag.replace('#include <map_fragment>', '#ifdef USE_MAP\n  diffuseColor *= texture2D( map, cwFangUv + uFangUv );\n  diffuseColor.rgb = uBoden * diffuseColor.rgb;\n#endif');
      // ohne die weite Schattenkarte: Er liegt unter dem Boden, und der wirft dort hinein (auf der Welt darüber läge
      // an dieser Stelle keiner); Dunst bis zur Lücke (cwFangSeen)
      sh.fragmentShader = frag.replace('if ( cwW > 0.0 ) {', 'if ( false ) {').replace('#include <fog_fragment>', '#define vFogDepth ( vFogDepth * cwFangFog )\n#include <fog_fragment>');
    };
    mat.customProgramCacheKey = () => key.call(mat) + '|fangboden' + (wet ? '-nass' : '');
    return mat;
  }

  /**
   * Einmal je Bild, nachdem course.fill die Tabelle gefüllt hat (curveTable.commit). s: Stand des Spielers, holes: die
   * Löcher im Boden (world.js mergeHoles, je mit it.b.drop oder drop), band: der Fluss eines Orts (towns.js). Rechnet die
   * Tafeln einer Kurve, wenn sie neu ist oder sich ihr Verlauf oder ihre Löcher geändert haben.
   */
  update(renderer, s, holes = [], band = null) {
    if (!this.an) {
      this.rest.visible = false;
      for (const S of this.slots) S.holder.visible = false;
      return;
    }
    this.holes = holes;
    this.band = band;
    const found = this.find(s);
    this.rest.visible = found.length > 0;
    // Plätze den Kurven zuordnen: dieselbe Kurve (engste Stelle auf 40 m) behält ihren Platz, Rahmen und Tafeln
    const free = [];
    for (const S of this.slots) {
      const b = S.bend && found.find((q) => !q.slot && Math.abs(q.s - S.bend.s) < 40);
      if (!b) {
        S.bend = null;
        S.range = null;
        S.f = null;
        S.sign = null;
        S.holder.visible = false;
        free.push(S);
        continue;
      }
      b.slot = S;
      b.s = S.bend.s;
    }
    let moved = false;
    for (const b of found) {
      if (!b.slot) {
        b.slot = free.shift();
        if (!b.slot) break;
      }
      const S = b.slot;
      S.bend = b;
      this.frame(b, s);
      S.age++;
      // neu rechnen: sofort, wenn die Kurve neu im Platz ist oder sich ihre Löcher oder ihr Wasserspiegel ändern;
      // wenn nur ihr Verlauf wandert, höchstens alle FANG.every Bilder und je Bild für eine Kurve (die Tafeln vertragen
      // es eine Weile, siehe stale) – den Verlauf dafür auch nur so oft ansehen
      const key = this.key(b, s);
      let sign = null;
      if (!S.sign || S.sign.key !== key) sign = this.sign(b, s, key);
      else if (S.age >= FANG.every && !moved) {
        const now = this.sign(b, s, key);
        if (this.stale(S.sign, now)) {
          sign = now;
          moved = true;
        } else S.age = 0;
      }
      if (sign) {
        if (!renderer) continue;
        this.bake(renderer, S, b, s);
        S.sign = sign;
        S.age = 0;
      }
      // Rahmen: Ursprung im Mittelpunkt, x quer, −z längs (wie die Tabelle: rotation.y = Kurs)
      S.holder.position.set(b.x, b.Y, b.z);
      S.holder.rotation.set(0, b.th, 0);
      S.holder.visible = true;
      // Wasser nur, wo ein Loch im Boden in seine Reihen reicht (sonst hat kein Urbild Wasser: ein Netz weniger)
      S.meshes[1].visible = b.wetRows;
      S.grass.color.copy(this.ground.mat.color);
      S.u.uFangUv.value.copy(this.ground.tex.offset);
      // s der Kurve relativ zum Spieler, Wasserspiegel, Abstand nach unten, tiefste Straße (im Rahmen)
      S.u.uFangS.value.set(b.s - s, b.drop, b.deep, b.yFlat - b.Y);
      S.u.uFangTop.value = b.yTop - b.Y;
    }
  }

  /** Die engen Kurven voraus: [{ s (engste Stelle), s0, s1 (Bogen) }]. */
  find(s) {
    const D = curveTable.data;
    const N = curveTable.n;
    const out = this.bends;
    out.length = 0;
    let j = 0;
    while (j < N && out.length < FANG.n) {
      const k = D[(N + j) * 4];
      if (Math.abs(k) < FANG.k) {
        j++;
        continue;
      }
      // ein Bogen: zusammenhängende Stützstellen mit |kappa| ≥ FANG.k und demselben Vorzeichen
      const sg = Math.sign(k);
      let j1 = j;
      let jm = j;
      while (j1 + 1 < N && D[(N + j1 + 1) * 4] * sg >= FANG.k) {
        j1++;
        if (D[(N + j1) * 4] * sg > D[(N + jm) * 4] * sg) jm = j1;
      }
      const j0 = j;
      j = j1 + 1;
      const km = D[(N + jm) * 4];
      const dm = curveTable.d0 + jm * curveTable.ds;
      const turn = Math.abs(D[j1 * 4 + 2] - D[j0 * 4 + 2]);
      if (Math.abs(km) > FANG.kmax || turn < FANG.turn || dm < FANG.d[0] || dm > FANG.d[1]) continue;
      out.push({ s: s + dm, s0: s + curveTable.d0 + j0 * curveTable.ds, s1: s + curveTable.d0 + j1 * curveTable.ds, slot: null });
    }
    return out;
  }

  /** Rahmen der Kurve b in diesem Bild: Mittelpunkt der engsten Stelle, Kurs, Höhe; Reihen, Wasser, tiefste Straße. */
  frame(b, s) {
    const c = curveAt(b.s - s);
    // Mittelpunkt (curveOffset: innen strebt alles zu xr − 1/kappa), einmal je Kurve und Platz: 1/kappa aus der Tabelle
    // schwankte, solange ihre Stützstellen mit dem Spieler wanderten (bis Dezember 2026), um einen Meter hin und her, der
    // Rahmen säße sonst nie still
    const S = b.slot;
    const f = S && S.f !== null ? S.f : Math.abs(c.k) > 1e-6 ? c.xr - 1 / c.k : 0;
    if (S) S.f = f;
    b.x = c.x + f * Math.cos(c.th);
    b.z = c.z - f * Math.sin(c.th);
    b.th = c.th;
    b.Y = c.y;
    // die Reihen, deren Normalen das Netz kreuzen können (innerhalb FANG.reach von ihrer Straße), und je eine daneben
    // (Urbilder liegen zwischen zwei Reihen): auch die einer anderen Kurve, die zurück in dieses Netz biegt. Als
    // Strecke in s, die nur wächst, solange die Kurve ihren Platz hat (sonst gingen die Tafeln mit dem Raster der
    // Tabelle hin und her)
    const ds = curveTable.ds;
    const D = curveTable.data;
    const N = curveTable.n;
    const lim = FANG.r * Math.SQRT2;
    let ja = -1;
    let jb = -1;
    for (let j = 0; j < N; j++) {
      const t = D[j * 4 + 2];
      const dx = b.x - D[j * 4];
      const dz = b.z - D[j * 4 + 1];
      if (Math.abs(-dx * Math.sin(t) - dz * Math.cos(t)) < lim && Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < FANG.reach + lim) {
        if (ja < 0) ja = j;
        jb = j;
      }
    }
    let sA = s + curveTable.d0 + (ja - 1) * ds;
    let sB = s + curveTable.d0 + (jb + 1) * ds;
    if (S && S.range) {
      sA = Math.min(sA, S.range[0]);
      sB = Math.max(sB, S.range[1]);
    }
    if (S) S.range = [sA, sB];
    b.sA = sA;
    b.sB = sB;
    b.j0 = Math.max(0, Math.floor((sA - s - curveTable.d0) / ds));
    b.j1 = Math.min(N - 1, Math.ceil((sB - s - curveTable.d0) / ds));
    let y = Infinity;
    let top = -Infinity;
    for (let i = b.j0; i <= b.j1; i++) {
      y = Math.min(y, D[i * 4 + 3]);
      top = Math.max(top, D[i * 4 + 3]);
    }
    b.yFlat = y;
    b.yTop = top + FANG.climb;
    b.drop = this.waterDepth(curveTable.d0 + b.j0 * ds, curveTable.d0 + b.j1 * ds);
    b.deep = Math.max(FANG.deep, b.drop ? b.drop + FANG.wet : 0);
  }

  /**
   * Fingerabdruck der Löcher, die in die Reihen der Kurve b reichen (längs in s, auf 10 cm), mit dem Wasserspiegel: Ist
   * er anders als beim Rechnen der Tafeln, rechnet update sie sofort neu. Löcher anderswo zählen nicht.
   */
  key(b, s) {
    const A = this.ground.uHoleA.value;
    const B = this.ground.uHoleB.value;
    const zA = -(curveTable.d0 + b.j1 * curveTable.ds);
    const zB = -(curveTable.d0 + b.j0 * curveTable.ds);
    let key = String(b.drop);
    b.wetRows = false;
    for (let i = 0; i < A.length; i++) {
      const a = A[i];
      const h = B[i];
      if (!h.x) continue;
      // Ecken des Lochs (wie cwFangWet: längs t = (z, w), quer (−w, z), schräg um h.w)
      let lo = Infinity;
      let hi = -Infinity;
      for (const al of [h.y, h.z]) {
        for (const ac of [-h.x, h.x]) {
          const z = a.y + a.w * (al + h.w * ac) + a.z * ac;
          lo = Math.min(lo, z);
          hi = Math.max(hi, z);
        }
      }
      if (hi < zA || lo > zB) continue;
      b.wetRows = true;
      key += `;${Math.round(a.x * 10)},${Math.round((a.y - s) * 10)},${Math.round(a.z * 10)},${Math.round(a.w * 10)},${Math.round(h.x * 10)},${Math.round(h.y * 10)},${Math.round(h.z * 10)},${Math.round(h.w * 10)}`;
    }
    return key;
  }

  /**
   * Fingerabdruck der Kurve: key und ihr Verlauf im Rahmen (alle 25 m, nur was die Tabelle noch hält und was höchstens
   * FANG.margin neben dem Netz liegt: pts). Weicht er von dem ab, mit dem die Tafeln gerechnet wurden (stale), werden
   * sie neu gerechnet.
   */
  sign(b, s, key) {
    const c = Math.cos(b.th);
    const sn = Math.sin(b.th);
    const pts = new Map();
    const lo = Math.max(b.sA, s + curveTable.d0 + 30);
    const hi = Math.min(b.sB, s + curveTable.d0 + (curveTable.n - 1) * curveTable.ds);
    const near = FANG.r * Math.SQRT2 + FANG.margin;
    for (let t = Math.ceil(lo / 25) * 25; t <= hi; t += 25) {
      const p = curveAt(t - s);
      const dx = p.x - b.x;
      const dz = p.z - b.z;
      if (Math.hypot(dx, dz) > near) continue;
      pts.set(t, [dx * c - dz * sn, dx * sn + dz * c, p.y - b.Y]);
    }
    return { pts, s, key };
  }

  /**
   * Gelten die Tafeln (gerechnet mit dem Fingerabdruck old) noch für now (gleicher key)? 2: nein, ein Stück Verlauf kam
   * neu nahe ans Netz; 1: eins hat sich um mehr als FANG.tol verschoben; 0: ja. Kleinere Verschiebungen zählen nicht:
   * Die Straße nahe dem Spieler wandert gegen den Rahmen um Dezimeter, während er fährt (die Biegung hängt von seiner
   * Lage ab), und die Tafeln vertragen das (Felder 5 m, die Suche je Bildpunkt ist genau, das Netz liegt mindestens
   * 0,9 m tiefer, und es zeichnet ohnehin nur, wo sonst nichts ist). Hinter dem Spieler (s < now.s) gilt FANG.tolBack,
   * fern vom Mittelpunkt etwas mehr (FANG.tolFar).
   */
  stale(old, now) {
    let drift = 0;
    for (const [t, p] of now.pts) {
      const q = old.pts.get(t);
      if (!q) return 2;
      const tol = (t < now.s ? FANG.tolBack : FANG.tol) + FANG.tolFar * Math.hypot(p[0], p[1]);
      if (Math.abs(p[0] - q[0]) > tol || Math.abs(p[1] - q[1]) > tol || Math.abs(p[2] - q[2]) > tol) drift = 1;
    }
    return drift;
  }

  /** Die Tafeln der Kurve b auf der Grafikkarte rechnen (einmal je Kurve bzw. wenn sich ihr Fingerabdruck ändert). */
  bake(renderer, S, b, s) {
    this.bakeU.uBase.value.set(b.x, b.z, b.th, b.Y);
    this.bakeU.uRows.value.set(b.j0, b.j1, b.drop, b.s - s);
    const was = renderer.getRenderTarget();
    this.bakeMesh.material = this.bakeMat;
    renderer.setRenderTarget(S.tab);
    renderer.render(this.bakeScene, this.bakeCam);
    this.minU.uTab.value = S.tab.texture;
    this.bakeMesh.material = this.minMat;
    renderer.setRenderTarget(S.min);
    renderer.render(this.bakeScene, this.bakeCam);
    this.bakeMesh.material = this.foldMat;
    renderer.setRenderTarget(S.fold);
    renderer.render(this.bakeScene, this.bakeCam);
    renderer.setRenderTarget(was);
    this.baked++;
  }

  /** Tiefster Wasserspiegel (unter der Straße) der Löcher im Boden, die längs zwischen d0 und d1 liegen (0: keins). */
  waterDepth(d0, d1) {
    let deep = 0;
    // Rechteck des Lochs (Raum vor der Krümmung, z = −d): reicht es in die Reihen d0 … d1?
    const hits = (h) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const a of [-1, 1]) {
        for (const r of [h.r0, h.r1]) {
          const along = r + h.skew * a * h.half;
          const z = h.z + h.tz * along + h.tx * a * h.half;
          lo = Math.min(lo, -z);
          hi = Math.max(hi, -z);
        }
      }
      return hi > d0 && lo < d1;
    };
    // (Brücken und Flüsse tragen den Wasserspiegel an ihrem Plan it.b, die Hafenbecken der Terminals am Loch selbst)
    for (const h of this.holes) {
      const drop = h.it && h.it.b ? h.it.b.drop : h.drop;
      if (drop > deep && hits(h)) deep = drop;
    }
    const b = this.band;
    if (b && b.on && hits({ x: b.x, z: b.z, tx: b.nz, tz: -b.nx, half: b.half, r0: -b.reach, r1: b.reach, skew: 0 })) deep = Math.max(deep, FANG.town);
    return deep;
  }
}
