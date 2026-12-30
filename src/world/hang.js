// Hänge der Hügelketten am Horizont (sky.js, buildHills). Die Ketten sind glatte Wände rund um die Welt; bis zum
// 22.12.2026 („Grafik weiter verbessern“) trugen sie nur einen Farbverlauf in den Dunst. Unter einem flachen Horizont
// fällt das nicht auf, im Kinzigtal oder vor den Alpen stand da ein blasser Vorhang. Jetzt malt der Shader den Hang:
// Felder und Wiesen mit Hecken und Wegen, Wald aus einzelnen Bäumen, Mulden und Rücken im Licht, im Hochgebirge
// darüber Fels und Schnee. Kein Netz, kein zusätzlicher Zeichenaufruf, nur eine kleine Karte (hangKarte).
//
// Wie viel Wald ein Hang trägt und wo Fels und Schnee liegen, sagen die Daten der Gegend (map/skyline.js: wood, topN,
// topM, topF).
//
// Gerechnet wird in q = (Bogen am Horizont, Höhe) in Metern der nahen Kette. Alles, was längs läuft, wiederholt sich
// nach UMFANG: Jede Rechnung zählt ihre Zellen rundum (n), sonst stünde bei Norden eine Naht.
//
// Gemessen auf dem Laptop des Eigentümers (Adreno X1-85, 1920 × 1080, vor den Alpen): 0,2 ms je Bild mehr als der
// Farbverlauf, bei Regen etwas weniger. Dafür stehen die weichen Verläufe (wo Wald steht, Mulden und Rücken, wie schief
// die Felder liegen) in der Karte. Im Shader gerechnet kosteten sie 0,8 ms mehr.
import * as THREE from 'three';
import { clamp, mulberry32, ohneWurf } from '../util.js';

/** Radius der nahen Kette (m) und Umfang des Musters. */
export const HANG_R = 1820;
export const UMFANG = 2 * Math.PI * HANG_R;

/**
 * Wie die Ketten das Muster tragen: mal = so viel kleiner erscheint alles (weiter weg), gruen = wie kräftig Felder und
 * Bäume zu sehen sind, gipfel = Abstand der Gipfel im Hochgebirge (m, kleinster und größter).
 */
export const HANG_KETTE = {
  far: { mal: 3, gruen: 0, gipfel: [50, 230] },
  mid: { mal: 2, gruen: 0.55, gipfel: [60, 280] },
  near: { mal: 1, gruen: 1, gipfel: [80, 340] },
};

/** Karte der Verläufe: breit × hoch Stützstellen auf UMFANG × meter. */
const KARTE = { breit: 512, hoch: 128, meter: 1024 };

/**
 * Die Karte als Textur, rundum ohne Naht: r = wo Wald steht (über 0,5), g = Neigung der Mulden und Rücken längs des
 * Hangs (0,5 = eben), b und a = wie weit die Felder verschoben sind.
 */
export function hangKarte() {
  const { breit, hoch, meter } = KARTE;
  const rnd = mulberry32(2212);
  // sanftes Auf und Ab (0 … 1): n Zellen rundum, h Meter hoch
  const feld = (n, h) => {
    const Z = Float32Array.from({ length: n * (Math.ceil(meter / h) + 2) }, rnd);
    return (x, y) => {
      const p = (((x / UMFANG) % 1) + 1) * n;
      const i = Math.floor(p);
      const j = Math.floor(y / h);
      const u = p - i;
      const v = y / h - j;
      const a = u * u * (3 - 2 * u);
      const b = v * v * (3 - 2 * v);
      const reihe = (k) => Z[k * n + (i % n)] * (1 - a) + Z[k * n + ((i + 1) % n)] * a;
      return reihe(j) * (1 - b) + reihe(j + 1) * b;
    };
  };
  const [gross, klein, falten, laengs, hoeher] = [feld(43, 72), feld(101, 38), feld(47, 800), feld(38, 130), feld(38, 130)];
  // (zuletzt gewürfelt: Mulden und Felder liegen, wo sie lagen)
  const fein = feld(229, 17);
  const data = new Uint8Array(breit * hoch * 4);
  for (let j = 0, o = 0; j < hoch; j++) {
    const y = ((j + 0.5) / hoch) * meter;
    for (let i = 0; i < breit; i++, o += 4) {
      const x = ((i + 0.5) / breit) * UMFANG;
      const schraeg = x + 0.7 * y; // Rücken und Mulden laufen leicht schräg den Hang hinab
      // (ohne das feine Drittel hatten die Wälder glatte, eirunde Umrisse, wie aufgeklebt: 30.12.2026)
      data[o] = 255 * clamp(gross(x, y) * 0.5 + klein(x, y) * 0.32 + fein(x, y) * 0.3 - 0.06, 0, 1);
      data[o + 1] = 127.5 + 510 * (falten(schraeg + 46, y) - falten(schraeg, y)); // (bleibt unter ±0,25)
      data[o + 2] = 255 * laengs(x, y);
      data[o + 3] = 255 * hoeher(x, y);
    }
  }
  const t = ohneWurf(() => new THREE.DataTexture(data, breit, hoch, THREE.RGBAFormat));
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Gegenden (xxl/gegend.js), in denen an den Hängen Wein wächst: Mosel, Rhein, Pfalz, Main, Kaiserstuhl, Elsass und Wien. */
export const WEINBAU = new Set(['mosel', 'weinrhein', 'weinstrasse', 'mainfranken', 'kaiserstuhl', 'elsass', 'wien']);

export const HANG_GLSL = /* glsl */ `
const float UMFANG = ${UMFANG.toFixed(2)};
// so viel vom Hang ist Weinberg (0 … 1: eine Gegend mit Weinbau)
uniform float uReben;
uniform sampler2D uKarte;
vec4 karte(vec2 q) { return textureLod(uKarte, q / vec2(UMFANG, ${KARTE.meter.toFixed(1)}), 0.0); }
// wo Wald steht: über 0,5
float waldig(vec2 q) { return karte(q).r; }
// Zufallszahl je Zelle p, nach n Zellen rundum wieder dieselbe
float wurf(vec2 p, float n) {
  float x = mod(p.x, n);
  vec3 a = fract(vec3(x, p.y, x) * 0.1031);
  a = a + dot(a, a.yzx + 33.33);
  return fract((a.x + a.y) * a.z);
}

// Wie viel Wald (Aufschlag auf waldig) in der Höhe t (0 Fuß … 1 Kamm): unten eher Felder, oben eher Wald, im
// Hochgebirge bis zur Baumgrenze. land = (Wald, Fels, Schnee, t)
float bewuchs(vec4 land, float t) {
  // (über den Weinbergen steht der Wald nur noch auf dem Rücken)
  return land.x * 0.36 - 0.26 + 0.22 * t + land.y * (0.12 - 1.2 * smoothstep(0.34, 0.6, t)) - 0.34 * uReben * (1.0 - smoothstep(0.5, 0.8, t));
}

// Bäume in Reihen, jeder ganz oder gar nicht (ob er steht, entscheidet sein Fuß): x = Deckung, y = Helligkeit,
// z = Schatten am Boden, w = Nadelbaum. Ein Punkt kann in den Bäumen der drei Reihen unter ihm liegen, höher ragt keiner
vec4 baeume(vec2 q, vec4 land, float seite, float px) {
  const float N = 560.0;
  const float REIHE = 9.0;
  vec2 p = vec2(q.x * N / UMFANG, q.y / REIHE);
  float unten = floor(p.y + 0.15);
  float weich = 0.12 + 0.1 * px;
  vec4 aus = vec4(0.0);
  for (int k = 0; k < 3; k++) {
    float r = unten - float(k);
    // jede zweite Reihe steht auf Lücke, dazu ein Stück unregelmäßig
    float versatz = fract(r * 0.5) + 0.3 * fract(r * (r + 3.0) * 0.137);
    float x = p.x + versatz;
    float c = floor(x);
    float z = wurf(vec2(c, r), N);
    vec2 fuss = vec2((c + 0.5 - versatz) * UMFANG / N, r * REIHE);
    float roh = waldig(fuss) + (z - 0.5) * 0.08;
    float dicht = roh + bewuchs(land, land.w * fuss.y / max(q.y, 1.0));
    float steht = max(step(0.5, dicht), step(0.975, z) * step(0.3, dicht));
    float breit = 0.84 + 0.3 * fract(z * 5.0);
    float d = (2.0 * (x - c - 0.5) + (fract(z * 11.0) - 0.5) * 0.24) / breit;
    float y = p.y - r + 0.3 * (fract(z * 17.0) - 0.5);
    // Fichten tief im Wald, am Rand Laubbäume
    float nadel = step(0.6, roh + (fract(z * 19.0) - 0.5) * 0.12);
    float hoch = 1.6 + 0.6 * fract(z * 7.0) + 0.5 * nadel;
    // Laubbaum: rund, Fichte: spitz
    float rund = 1.0 - d * d - (2.0 * y / hoch - 1.0) * (2.0 * y / hoch - 1.0);
    float spitz = min((1.0 - y / hoch) * 1.1 - abs(d), y * 2.0);
    float deckt = steht * smoothstep(0.0, weich * (2.0 - nadel), mix(rund, spitz, nadel));
    float hell = clamp(y / hoch, 0.0, 1.0) * (0.84 + 0.32 * fract(z * 13.0)) * (1.0 + 0.45 * d * seite);
    float schatten = steht * (1.0 - smoothstep(0.5, 1.25, length(vec2(d - 0.5 * seite, 2.4 * y))));
    aus = vec4(aus.xy, max(aus.z, schatten), aus.w);
    aus = mix(aus, vec4(1.0, hell, 0.0, nadel), deckt);
  }
  return aus;
}

// Laubwald: x = so viele Bäume sind kahl, y = so jung ist das Laub (sky.js laubwald)
uniform vec2 uWald;
// Felder und Wiesen: Vierecke, von der Karte (schief) verschoben, an manchen Rändern eine Hecke oder ein Weg
vec3 flur(vec3 farbe, vec2 q, vec2 schief, float px) {
  vec2 g = vec2(q.x * 88.0 / UMFANG, q.y / 42.0) + 1.1 * schief;
  vec2 z = floor(g);
  vec2 r = g - z;
  float t = wurf(z, 88.0);
  vec3 ton = t < 0.42 ? vec3(0.86, 0.72, 0.48) : t < 0.68 ? vec3(1.3, 0.8, 0.45) : t < 0.86 ? vec3(0.58, 0.62, 0.5) : vec3(2.1, 0.86, 0.55);
  // wo der Boden Stroh und Erde zeigt (xxl/bodenfarbe.js), liegt kaum ein Feld und wächst keine Hecke
  float gruen = smoothstep(0.95, 1.6, farbe.g / max(farbe.r, 0.001));
  vec3 c = farbe * mix(vec3(1.0), ton, 0.3 + 0.7 * gruen);
  if (uReben > 0.0) {
    // Weinberg: Zeilen den Hang hinauf, in jedem Stück ein wenig anders geneigt, dazwischen der helle Boden. Wo eine Zeile
    // schmaler wird als ein Bildpunkt, bleibt der Ton aus beidem. Alle 12 m eine (gröber als in
    // Wirklichkeit wie die Bäume daneben), rundum eine ganze Zahl
    float neigung = 0.5 * (fract(t * 13.0) - 0.5);
    float streif = 0.5 + 0.5 * cos((q.x + neigung * q.y) * ${((Math.round(UMFANG / 12) * 2 * Math.PI) / UMFANG).toFixed(7)});
    streif = mix(streif, 0.5, smoothstep(3.5, 7.0, px));
    vec3 laub = mix(vec3(0.13, 0.30, 0.05), vec3(0.22, 0.17, 0.10), 0.85 * uWald.x);
    c = mix(c, mix(vec3(0.44, 0.42, 0.21), laub, smoothstep(0.2, 0.7, streif)), uReben * step(fract(t * 7.0), 0.72));
  }
  vec2 s = step(0.5, r);
  vec2 rand = min(r, 1.0 - r) * vec2(130.0, 42.0);
  float laengs = wurf(vec2(z.x, z.y + s.y + 700.0), 88.0);
  float quer = wurf(vec2(z.x + s.x, z.y + 300.0), 88.0);
  float weich = 1.0 + 0.5 * px;
  float weg = step(wurf(vec2(floor(z.x / 4.0), z.y + s.y + 400.0), 22.0), 0.16) * (1.0 - smoothstep(1.0, 1.0 + weich, rand.y));
  c = mix(c, vec3(0.5, 0.44, 0.3), weg * 0.7);
  float hecke = max(step(quer, 0.36) * (1.0 - smoothstep(1.6, 1.6 + 1.6 * weich, rand.x)), step(laengs, 0.36) * (1.0 - weg) * (1.0 - smoothstep(1.4, 1.4 + 1.4 * weich, rand.y)));
  return mix(c, vec3(0.04, 0.16, 0.045), hecke * gruen);
}

// Höfe in den Wiesen: Lage zum Fuß des nächsten Hauses in Metern (x längs, y hoch); z = 0 kein Haus, 1 von der Traufe,
// 2 vom Giebel gesehen
vec3 hof(vec2 q) {
  const float N = 72.0;
  const float HOCH = 64.0;
  vec2 p = vec2(q.x * N / UMFANG, q.y / HOCH);
  vec2 z = floor(p);
  float w = wurf(z + vec2(0.0, 500.0), N);
  vec2 ort = z + vec2(0.2 + 0.6 * fract(w * 37.0), 0.25 + 0.3 * fract(w * 91.0));
  return vec3((p - ort) * vec2(UMFANG / N, HOCH), step(0.72, w) * (1.0 + step(0.5, fract(w * 53.0))));
}
// das Haus dazu: helle Wand, rotes Dach (rgb), w = Deckung
vec4 haus(vec3 m, float px) {
  float giebel = m.z - 1.0;
  float x = abs(m.x);
  float dach = m.y - 7.0;
  float breit = mix(10.0, 6.5, giebel);
  float wand = clamp((breit - x) / px + 0.5, 0.0, 1.0) * step(0.0, m.y) * step(dach, 0.0);
  float first = mix(breit + 1.5 - 0.45 * dach, (breit + 1.5) * (1.0 - dach / 8.0), giebel);
  float rot = clamp((first - x) / px + 0.5, 0.0, 1.0) * step(0.0, dach) * clamp((mix(6.5, 8.0, giebel) - dach) / px + 0.5, 0.0, 1.0);
  return vec4(mix(vec3(0.72, 0.66, 0.54), vec3(0.4, 0.085, 0.04), step(0.0, dach)), max(wand, rot));
}
// drei Fenster nebeneinander, am Giebel eins: weiche Punkte, damit sie nachts nicht flimmern
float fensterlicht(vec3 m, float px) {
  vec2 d = vec2(mod(m.x + 3.25, 6.5) - 3.25, m.y - 3.6) / (1.0 + 0.35 * px);
  return exp(-dot(d, d)) * step(abs(m.x), mix(9.0, 5.0, m.z - 1.0));
}

// Fels: Von jedem Gipfel (w zählt sie rundum, die Spitze liegt in der Mitte, siehe Sky.gipfel) läuft ein Grat herab, eine
// Seite hell, eine dunkel; vom Grat fallen nach beiden Seiten Rippen ab. t = Höhe 0 … 1, s = Schnee, fern = wie bläulich
// (0 nah … 1 weit weg), trocken = Boden aus Stroh und Erde ringsum: Dort ist auch der Stein erdig. Blaugrau und hell sahen
// die Gipfel über Teneriffa auch ohne Schnee verschneit aus
vec3 fels(float fern, vec4 rau, float w, float t, float s, float seite, float trocken) {
  float d = fract(w + (rau.r - 0.5) * 0.7 * (1.0 - t)) - 0.5;
  float hin = d < 0.0 ? -1.0 : 1.0;
  float art = wurf(vec2(floor(w), 11.0), 4096.0);
  float g = fract(t * (4.0 + 2.0 * art) + abs(d) * (1.6 + 2.0 * art) + 0.8 * rau.b);
  float licht = hin * (0.4 * seite + 0.16) + mix(0.09, -0.1, smoothstep(0.42 + 0.3 * art, 0.47 + 0.3 * art, g));
  float liegt = step(1.0 - 0.6 * s + (g - 0.5) * 0.2 + abs(d) * 0.15, t);
  vec3 stein = mix(mix(vec3(0.41, 0.42, 0.44), vec3(0.3, 0.4, 0.58), fern), mix(vec3(0.35, 0.25, 0.18), vec3(0.33, 0.25, 0.22), fern), trocken);
  stein *= 1.0 + 1.2 * licht;
  vec3 schnee = mix(vec3(0.5, 0.62, 0.84), vec3(0.94, 0.95, 0.97), clamp(0.55 + 1.8 * licht, 0.0, 1.0));
  return mix(stein, schnee, liegt * step(0.01, s));
}

// Farbe des Hangs: art = (Bogen, Gipfelmaß, Gewicht von Flur und Wald, Höhe), land = (Wald, Fels, Schnee, Höhe 0 … 1),
// sonne = (längs des Hangs, von vorn), px = Meter je Bildpunkt; w = wie hell dort nachts ein Fenster leuchtet
uniform float uDecke;
vec4 hang(vec3 farbe, vec4 art, vec4 land, vec2 sonne, float px) {
  vec3 kahl = vec3(0.105, 0.082, 0.058);
  // Wo der Boden Stroh und Erde zeigt (xxl/bodenfarbe.js), steht der Wald licht: Kiefern und Macchie, kein sattes Dunkelgrün
  float trocken = 1.0 - smoothstep(0.95, 1.6, farbe.g / max(farbe.r, 0.001));
  // Auch das Grün auf dem Kamm und die ferne Kette übernehmen die örtliche Schneedecke.
  // (die Kronen auf dem Kamm sind Misch- und Nadelwald: Kahl wird davon die Hälfte)
  if (land.x > 2.9) farbe = mix(farbe, kahl * (0.5 + 3.5 * farbe.g), 0.5 * uWald.x);
  float hell = land.x > 2.9 ? .32 + .94 * farbe.g : .69 + .68 * farbe.g;
  farbe = mix(farbe, farbe * vec3(.27,.24,.25) + vec3(.79,.84,.95) * hell, uDecke);
  vec2 q = art.xw;
  vec4 k = karte(q);
  // Mulden und Rücken: zur Sonne hin hell
  float licht = clamp(1.0 + 0.14 * sonne.y + 0.55 * sonne.x * (2.0 * k.g - 1.0), 0.6, 1.4);
  float t = land.w;
  float wald = bewuchs(land, t);
  float dicht = k.r + wald;
  float fenster = 0.0;
  vec3 boden = farbe;
  // (unter dichtem Wald ist vom Boden nichts zu sehen)
  if (art.z > 0.0 && dicht < 0.53) {
    boden = mix(farbe, flur(farbe, q, k.ba, px), art.z);
    boden = mix(boden, vec3(.83,.90,1.) * (.81 + .24 * boden.g + .09 * k.g), .73 * uDecke);
    // am Waldrand liegt der Schatten der Bäume
    boden *= 1.0 - 0.35 * art.z * smoothstep(0.47, 0.51, waldig(q + vec2(-6.0, 8.0)) + wald);
    // ein Hof steht frei: nicht im Wald, nicht am Fels
    vec3 m = hof(q);
    if (m.z > 0.0 && abs(m.x) < 14.0 && m.y > 0.0 && m.y < 16.0) {
      float frei = step(waldig(q - m.xy) + wald, 0.46) * step(t, 0.75) * (1.0 - land.y);
      vec4 h = haus(m, px);
      boden = mix(boden, h.rgb, h.w * frei);
      fenster = fensterlicht(m, px) * h.w * frei;
    }
  }
  if (land.y > 0.0) {
    vec4 rau = karte(vec2(q.x * 3.0, q.y)); // dieselbe Karte, dreimal so fein
    boden = mix(boden, fels(0.6 - 0.6 * art.z, rau, art.y, t, max(land.z, uDecke * .83), sonne.x, trocken), smoothstep(0.5, 0.505 + 0.004 * px, t * land.y + (rau.r - 0.5) * 0.16));
  }
  if (art.z == 0.0) return vec4(boden * licht, 0.0);
  // unter den Kronen dunkel; aus der Ferne (Spiegel) nur noch die Fläche des Walds, im Mittel gleich hell
  float innen = smoothstep(0.5 - 0.1 * trocken, 0.53 + 0.12 * trocken, dicht) * (1.0 - 0.3 * trocken);
  vec3 krone = mix(vec3(0.046, 0.158, 0.042), vec3(0.085, 0.125, 0.052), trocken);
  vec3 c = mix(boden, mix(mix(krone, kahl, 0.5 * uWald.x), vec3(.25,.33,.41), uDecke), innen);
  if (px < 6.0) {
    vec4 b = baeume(q, land, sonne.x, px);
    vec3 blatt = mix(vec3(0.16, 0.37, 0.075) * mix(vec3(1.0), vec3(1.6, 1.25, 0.9), uWald.y), 2.1 * kahl, uWald.x);
    vec3 laub = mix(vec3(0.018, 0.09, 0.034), mix(blatt, vec3(0.07, 0.28, 0.1), b.w), b.y * b.y);
    vec3 nah = mix(mix(boden * (1.0 - 0.45 * b.z), vec3(0.022, 0.095, 0.034), innen), laub, b.x);
    vec3 ast = mix(vec3(.085,.136,.183),vec3(.69,.78,.88),smoothstep(.13,.96,b.y));
    nah = mix(nah, mix(mix(boden * (1.0 - 0.39*b.z),vec3(.119,.177,.237),innen),ast,b.x), uDecke);
    c = mix(nah, c, smoothstep(2.5, 6.0, px));
    fenster *= 1.0 - b.x;
  }
  c = mix(boden, c, art.z) * licht;
  // Wald auf dem Kamm (land.x bis 3): dort sind die Kronen gebaut und bringen ihre Farbe mit
  return vec4(mix(c, farbe, clamp(2.0 * land.x - 5.0, 0.0, 1.0)), fenster * art.z);
}
`;
