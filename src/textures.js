// Prozedurale Texturen (Canvas) – keine externen Bilddateien nötig.
import * as THREE from 'three';
import { mulberry32, ohneWurf } from './util.js';
import { schriftTextur } from './schrift.js';
import { PAL } from './world/kit/palette.js';

let maxAniso = 8;
export function setMaxAnisotropy(v) {
  maxAniso = v;
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function tex(c, { repeat = false, srgb = true, aniso = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (aniso) t.anisotropy = maxAniso;
  t.needsUpdate = true;
  return t;
}

function noiseFill(ctx, w, h, base, amount, seed = 1, size = 1) {
  const rnd = mulberry32(seed);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) {
      const n = (rnd() - 0.5) * amount;
      for (let yy = 0; yy < size && y + yy < h; yy++) {
        for (let xx = 0; xx < size && x + xx < w; xx++) {
          const i = ((y + yy) * w + (x + xx)) * 4;
          d[i] = base[0] + n;
          d[i + 1] = base[1] + n;
          d[i + 2] = base[2] + n;
          d[i + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------------------
// Autobahn: 4 Fahrstreifen + Standstreifen, deutsche Markierungen (6 m Strich, 12 m Lücke)
// Die Textur deckt x = -8.25 … +10.5 m (18.75 m) und 36 m Länge ab.
export const ROAD = {
  laneWidth: 3.75,
  lanes: 4,
  left: -8.25,
  right: 10.5,
  width: 18.75,
  texLength: 36,
  laneCenter: (i) => -5.625 + i * 3.75,
};

/** Weiche, kachelbare Flecken (hell oder dunkel) gegen sterile Flächen: jeder Fleck wird am Rand umgebrochen. */
function blotches(ctx, W, H, n, rMin, rMax, colors, seed) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = rMin + rnd() * (rMax - rMin);
    const col = colors[i % colors.length];
    for (const ox of [-W, 0, W]) {
      for (const oy of [-H, 0, H]) {
        if (x + ox + r < 0 || x + ox - r > W || y + oy + r < 0 || y + oy - r > H) continue;
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, col);
        g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
      }
    }
  }
}

/**
 * Grund des Asphalts ohne Markierungen auf W × H Pixel, kachelbar: weiches, neutrales Grau mit feinem Korn, sanften
 * Flecken und Zuschlagkörnern. roadTexture() malt darauf die Autobahn, die Straßen der XXL-Welt (roadkit.js) nehmen
 * ihn pur – so tragen Rampe, Landstraße und Ortsstraße denselben Belag wie die Autobahn. k: Anteil der Fläche der
 * Autobahntextur (ROAD.width × ROAD.texLength), den die Kachel abdeckt: Flecken und Körner je Quadratmeter bleiben gleich.
 */
export function asphaltBase(ctx, W, H, k = 1) {
  // ruhig (Stylized 3D, Paket P4): feines Korn höchstens ±3 Stufen (vorher ±4,5), Flecken und Zuschlagkörner auf ein
  // Drittel, die Körner mit halbem Kontrast. Aus der Fahrt flirrten Tausende Pünktchen; die Markierungen bleiben scharf.
  noiseFill(ctx, W, H, [116, 113, 106], 6, 7, 1);
  // Pixel je Meter im Verhältnis zur Autobahntextur (1024 × 1024)
  const px = Math.sqrt((W * H) / (1024 * 1024) / k);
  blotches(ctx, W, H, Math.round(15 * k), 50 * px, 150 * px, ['rgba(255,255,255,0.03)', 'rgba(40,42,48,0.035)'], 42);
  // Zuschlagkörner: einzelne helle und dunkle Pünktchen
  noiseSpeckle(ctx, W, H, Math.round(870 * k), 'rgba(176,176,172,0.11)', 13);
  noiseSpeckle(ctx, W, H, Math.round(730 * k), 'rgba(70,72,78,0.1)', 14);
}

export function roadTexture() {
  const W = 1024;
  const H = 1024;
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  asphaltBase(ctx, W, H);

  // ab hier in Metern zeichnen (x quer, y längs)
  ctx.setTransform(W / ROAD.width, 0, 0, H / ROAD.texLength, (-ROAD.left * W) / ROAD.width, 0);
  const L = ROAD.texLength;
  // Standstreifen eine Spur heller
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.fillRect(7.8, 0, ROAD.right - 7.8, L);
  // sanfte Spurrillen, wo die Reifen rollen
  for (let l = 0; l < 4; l++) {
    const cx = ROAD.laneCenter(l);
    for (const off of [-0.88, 0.88]) {
      const g = ctx.createLinearGradient(cx + off - 0.5, 0, cx + off + 0.5, 0);
      g.addColorStop(0, 'rgba(52,54,60,0)');
      g.addColorStop(0.5, 'rgba(52,54,60,0.11)');
      g.addColorStop(1, 'rgba(52,54,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx + off - 0.5, 0, 1, L);
    }
  }
  // Markierungen: klares, leicht warmes Weiß mit runden Enden und hauchdünnem dunklem Saum
  const mark = (x, y, w, h) => {
    const r = Math.min(w / 2, 0.075);
    ctx.beginPath();
    if (h >= L) ctx.rect(x, -1, w, L + 2);
    else ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = 'rgba(58,60,66,0.4)';
    ctx.save();
    ctx.translate(0.012, 0.03);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f6f4ec';
    ctx.fill();
  };
  // Leitlinien zwischen den Fahrstreifen: 6 m Strich, 12 m Lücke, 15 cm breit
  for (let l = 1; l < 4; l++) {
    const x = -7.5 + l * 3.75;
    for (let m = 0; m < L; m += 18) mark(x - 0.075, m + 0.1, 0.15, 6);
  }
  // Fahrbahnbegrenzung links und rechts zum Standstreifen (Breitstrich 30 cm), dazu der äußere Rand
  mark(-7.8, 0, 0.3, L);
  mark(7.5, 0, 0.3, L);
  mark(ROAD.right - 0.35, 0, 0.2, L);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const t = tex(c, { repeat: true });
  t.repeat.set(1, 1);
  return t;
}

function noiseSpeckle(ctx, W, H, n, color, seed) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2);
}

// Grundton des Rasens (das Mittel der beiden Mähstreifen). Auch die Wiesen der XXL-Welt nehmen ihn als Grund: sonst
// läge der gemähte Streifen der Autobahn als heller Balken in einer dunkleren Wiese. Ein Grün aus einer Quelle: der
// Ton ist PAL.grass[1] (Stylized 3D, Paket P2), alle Grüntöne des Rasens sind davon abgeleitet.
export const GRASS_RGB = [(PAL.grass[1] >> 16) & 255, (PAL.grass[1] >> 8) & 255, PAL.grass[1] & 255];
/** Rasenton heller (k > 1) oder dunkler, mit Deckkraft a, als CSS-Farbe. */
const grasston = (k, a = 1) => `rgba(${GRASS_RGB.map((c) => Math.min(255, Math.round(c * k))).join(',')},${a})`;

// Wiese am Fahrbahnrand (kachelbar, 6 m): zwei frische Grüntöne in Mähstreifen längs der Straße, weiche helle und
// dunkle Tupfer und wenige Blumen. Ruhig (Stylized 3D, Paket P4): Die 2.600 Halme und 51 Blümchen flirrten aus der
// Fahrt; die Abwechslung tragen jetzt die großen Bahnen und Tupfer.
export function grassTexture() {
  const S = 512;
  const c = canvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, S, 0);
  const A = grasston(1.05);
  const B = grasston(0.95);
  // vier Streifen je 1,5 m, weich ineinander
  for (let i = 0; i < 4; i++) {
    const col = i % 2 ? B : A;
    g.addColorStop(i / 4 + 0.03, col);
    g.addColorStop((i + 1) / 4 - 0.03, col);
  }
  const mid = `rgb(${GRASS_RGB.join(',')})`;
  g.addColorStop(0, mid);
  g.addColorStop(1, mid);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, S, 40, 24, 70, [grasston(1.25, 0.13), grasston(0.68, 0.12)], 3);
  // Blumen (Gänseblümchen, Löwenzahn, Klee) als weiche Tupfer auf einem verwackelten Raster: gleichmäßig verteilt,
  // damit die Kachel nicht auffällt
  const rnd = mulberry32(8);
  const N = 4;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      if (rnd() < 0.3) continue;
      const x = ((i + 0.2 + rnd() * 0.6) / N) * S;
      const y = ((j + 0.2 + rnd() * 0.6) / N) * S;
      const kind = rnd();
      const r = 4 + rnd() * 2;
      const col = kind < 0.55 ? '255,255,255' : kind < 0.88 ? '255,224,74' : '246,169,196';
      const t = ctx.createRadialGradient(x, y, 0, x, y, r);
      t.addColorStop(0, `rgba(${col},0.85)`);
      t.addColorStop(0.55, `rgba(${col},0.7)`);
      t.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = t;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  return tex(c, { repeat: true });
}

// Schutzplanke (verzinkter Stahl, W-Profil): helle, weiche Glanzbänder
export function guardrailTexture() {
  const c = canvas(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#d3d8dd');
  g.addColorStop(0.18, '#a3aab1');
  g.addColorStop(0.35, '#e9edf0');
  g.addColorStop(0.5, '#aeb5bc');
  g.addColorStop(0.65, '#eceff2');
  g.addColorStop(0.82, '#9fa6ad');
  g.addColorStop(1, '#c9ced4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(84,90,98,0.5)';
  ctx.beginPath();
  ctx.roundRect(30, 26, 4, 12, 2);
  ctx.fill();
  return tex(c, { repeat: true });
}

/**
 * Mauerwerk aus weichen, kissenrunden Sandsteinquadern (Widerlager der Brücken). Eine Kachel misst 3,6 m: acht
 * Lagen zu 45 cm, jeder Stein 0,8 … 1,2 m lang, Lage für Lage versetzt; die Kachel schließt nach allen Seiten
 * nahtlos an. Die oberste Lage beginnt an der Oberkante der Kachel.
 */
export function masonryTexture() {
  const S = 512;
  const H = 64;
  const c = canvas(S, S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9d8f76';
  ctx.fillRect(0, 0, S, S);
  const rnd = mulberry32(31);
  const tones = ['#c9b998', '#bfac8a', '#d0c1a2', '#b9a682', '#c4b08f', '#cbb998', '#b5a385'];
  const stone = (x, y, w, col) => {
    // Kissenform: Grundton, oben ein heller Hauch, unten ein warmer Schatten
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, w - 6, H - 6, 13);
    ctx.fill();
    const g = ctx.createLinearGradient(0, y + 3, 0, y + H - 3);
    g.addColorStop(0, 'rgba(255,250,236,0.34)');
    g.addColorStop(0.3, 'rgba(255,250,236,0)');
    g.addColorStop(0.7, 'rgba(110,84,52,0)');
    g.addColorStop(1, 'rgba(110,84,52,0.26)');
    ctx.fillStyle = g;
    ctx.fill();
  };
  for (let row = 0; row < S / H; row++) {
    // Steinlängen einer Lage auf genau eine Kachelbreite strecken, dann um einen Zufallsversatz verschoben legen
    const widths = [];
    let sum = 0;
    while (sum < S - 90) {
      const w = 112 + rnd() * 64;
      widths.push(w);
      sum += w;
    }
    let x = rnd() * S;
    for (const w0 of widths) {
      const w = (w0 * S) / sum;
      const col = tones[Math.floor(rnd() * tones.length)];
      for (const ox of [0, -S]) stone(x + ox, row * H, w, col);
      x = (x + w) % S;
    }
  }
  // feines Korn im Stein
  noiseSpeckle(ctx, S, S, 1400, 'rgba(255,248,230,0.16)', 32);
  noiseSpeckle(ctx, S, S, 1200, 'rgba(120,96,66,0.12)', 33);
  return tex(c, { repeat: true });
}

// Kennzeichen (EU-Streifen, schwarze Schrift). fremd: an einem Wagen der Welt (im Linksverkehr mit Schrift, die
// zurückgespiegelt wird, schrift.js), nicht am eigenen Tesla (der wird als Ganzes zurückgespiegelt).
const plateCache = new Map();
export function plateTexture(text, fremd = false) {
  const key = (fremd ? 'w:' : 't:') + text;
  if (plateCache.has(key)) return plateCache.get(key);
  const c = canvas(256, 56);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5f5f0';
  ctx.fillRect(0, 0, 256, 56);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 52);
  ctx.fillStyle = '#1d3f9a';
  ctx.fillRect(3, 3, 26, 50);
  ctx.fillStyle = '#ffd400';
  ctx.beginPath();
  ctx.arc(16, 18, 7, 0, Math.PI * 2);
  ctx.setLineDash([2, 2]);
  ctx.strokeStyle = '#ffd400';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('D', 16, 47);
  ctx.fillStyle = '#111';
  ctx.font = 'bold 38px "DIN Alternate", "Arial Narrow", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 142, 30);
  const t = fremd ? schriftTextur(tex(c)) : tex(c);
  plateCache.set(key, t);
  return t;
}

// Das „LIVE“-Logo (stilisiert: kleine Skyline über dem Schriftzug)
export function liveLogoTexture({ w = 512, h = 512, bg = null, color = '#f4f4f4' } = {}) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = color;
  // Skyline
  const base = h * 0.5;
  const towers = [
    [0.18, 0.1, 0.12], [0.29, 0.07, 0.2], [0.37, 0.06, 0.28], [0.44, 0.08, 0.36],
    [0.53, 0.06, 0.3], [0.6, 0.07, 0.22], [0.68, 0.06, 0.26], [0.75, 0.08, 0.15],
  ];
  for (const [x, tw, th] of towers) {
    ctx.fillRect(w * x, base - h * th, w * tw, h * th);
  }
  // Antennenspitze
  ctx.fillRect(w * 0.39, base - h * 0.36, w * 0.012, h * 0.08);
  ctx.fillRect(w * 0.15, base, w * 0.7, h * 0.025);
  ctx.font = `900 ${Math.round(h * 0.3)}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('LIVE', w / 2, base + h * 0.05);
  const t = tex(c);
  return t;
}

// Feine Stoffstruktur (Plüsch / Shirt)
export function fabricTexture(seed = 1) {
  const S = 128;
  const c = canvas(S, S);
  const ctx = c.getContext('2d');
  noiseFill(ctx, S, S, [200, 200, 200], 70, seed, 1);
  return tex(c, { repeat: true, srgb: false });
}

// Aero-Radkappe des Model 3 (stilisiert)
export function aeroWheelTexture() {
  const S = 256;
  const c = canvas(S, S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1c1e';
  ctx.fillRect(0, 0, S, S);
  const cx = S / 2;
  const g = ctx.createRadialGradient(cx, cx, 10, cx, cx, cx);
  g.addColorStop(0, '#9da2a7');
  g.addColorStop(0.75, '#7c8186');
  g.addColorStop(1, '#4b4f53');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cx, cx * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,30,0.6)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 30, cx + Math.sin(a) * 30);
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.5) * 80, cx + Math.sin(a + 0.5) * 80,
      cx + Math.cos(a + 0.9) * 112, cx + Math.sin(a + 0.9) * 112,
    );
    ctx.stroke();
  }
  ctx.fillStyle = '#2a2c2e';
  ctx.beginPath();
  ctx.arc(cx, cx, 20, 0, Math.PI * 2);
  ctx.fill();
  return tex(c);
}

// Weicher runder Partikel (Gischt, Rauch)
export function softDotTexture() {
  const S = 64;
  const c = canvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return tex(c, { aniso: false });
}

// Weicher Bodenschatten unter Fahrzeugen (abgerundetes Rechteck, nach außen auslaufend)
let contactTex = null;
export function contactShadowTexture() {
  if (contactTex) return contactTex;
  const W = 64;
  const H = 128;
  // als Daten statt auf einer Leinwand (dieselben Werte, gespiegelt gleich): so gibt es ihn auch ohne Seite, etwa in
  // den Prüfständen der Orte, die die Bodenflecken der Figuren mitbauen (kit/citycore.js compose)
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = Math.abs((x + 0.5) / W * 2 - 1);
      const v = Math.abs((y + 0.5) / H * 2 - 1);
      // Superellipse: innen fast rechteckig, am Rand weich
      const d = Math.pow(Math.pow(u, 5) + Math.pow(v, 5), 1 / 5);
      const t = Math.min(1, Math.max(0, (1 - d) / 0.42));
      const a = t * t * (3 - 2 * t);
      data[(y * W + x) * 4 + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(data, W, H);
  // wie eine Leinwand-Textur: linear gefiltert, mit Mipmaps
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  contactTex = t;
  return contactTex;
}

// Blaues Autobahnschild mit Zeilen
export function signTexture(lines, { w = 512, h = 256, bg = '#1452a8', fg = '#ffffff', border = true, arrows = null } = {}) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  // die ganze Fläche: die Tafeln sind undurchsichtig, durchsichtige Ecken würden schwarz (der weiße Rand bleibt rund)
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (border) {
    ctx.strokeStyle = fg;
    ctx.lineWidth = 7;
    roundRect(ctx, 10, 10, w - 20, h - 20, 12);
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  const n = lines.length;
  const lh = (h - 40) / Math.max(1, n);
  lines.forEach((ln, i) => {
    const y = 20 + lh * (i + 0.5);
    const size = Math.min(lh * 0.62, 64);
    ctx.font = `bold ${size}px "DIN Alternate", "Arial Narrow", Arial, sans-serif`;
    if (typeof ln === 'string') {
      ctx.textAlign = 'left';
      fitTextCenter(ctx, ln, 34, y, w - 68);
    } else {
      ctx.textAlign = 'left';
      fitTextCenter(ctx, ln.left, 34, y, w * 0.68);
      if (ln.right) {
        ctx.textAlign = 'right';
        ctx.fillText(ln.right, w - 34, y);
      }
    }
  });
  if (arrows) {
    ctx.strokeStyle = fg;
    ctx.lineWidth = 9;
    arrows.forEach((ax) => {
      const x = w * ax;
      ctx.beginPath();
      ctx.moveTo(x, h - 26);
      ctx.lineTo(x, h - 70);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 14, h - 58);
      ctx.lineTo(x, h - 76);
      ctx.lineTo(x + 14, h - 58);
      ctx.stroke();
    });
  }
  return schriftTextur(tex(c));
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function fitTextCenter(ctx, text, x, y, maxW) {
  let size = parseFloat(ctx.font.match(/(\d+(\.\d+)?)px/)[1]);
  while (ctx.measureText(text).width > maxW && size > 12) {
    size -= 2;
    ctx.font = ctx.font.replace(/\d+(\.\d+)?px/, size + 'px');
  }
  ctx.fillText(text, x, y);
}

// Tempolimit-Schild (rund, roter Rand)
/**
 * Tempo-Schild (256×256, durchsichtig außerhalb des Schilds). limit: Zahl in der Einheit des Landes oder 'ende';
 * art: Aussehen im Land (world/tempo-land.js, tempoArt); bau: am Ende einer Baustelle (nur bei 'us'/'ca' anders).
 */
export function speedSignTexture(limit, art = 'eu', bau = false) {
  const S = 256;
  const c = canvas(S, S);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ende = limit === 'ende';
  if (art === 'us' || art === 'ca') {
    // weiße Tafel (hochkant, 24 × 30 Zoll) mit schwarzem Rand; die Zahl in schmaler, fetter Schrift
    const x0 = 28, y0 = 0, w = 200, h = 250;
    ctx.fillStyle = '#f4f4f0';
    roundRect(ctx, x0, y0 + 3, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 7;
    roundRect(ctx, x0 + 9, y0 + 12, w - 18, h - 18, 10);
    ctx.stroke();
    ctx.fillStyle = '#111';
    const word = (txt, y, px) => {
      ctx.font = `bold ${px}px "Arial Narrow", Arial, sans-serif`;
      ctx.fillText(txt, 128, y, w - 40);
    };
    if (ende) {
      const lines = bau ? ['END', 'WORK ZONE', 'SPEED', 'LIMIT'] : ['END', 'SPEED', 'ZONE'];
      const step = bau ? 48 : 60;
      const y1 = 128 - ((lines.length - 1) * step) / 2;
      lines.forEach((l, i) => word(l, y1 + i * step, bau ? 40 : 48));
    } else if (art === 'us') {
      word('SPEED', 50, 44);
      word('LIMIT', 96, 44);
      word(String(limit), 180, 112);
    } else {
      word('MAXIMUM', 46, 36);
      word(String(limit), 132, 108);
      word('km/h', 210, 34);
    }
    return schriftTextur(tex(c));
  }
  const grund = art === 'gelb' ? '#f6c61a' : '#fff';
  if (ende) {
    ctx.fillStyle = grund;
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 116, 0, Math.PI * 2);
    ctx.clip();
    if (art === 'gb') {
      // Nationales Tempolimit: ein breiter schwarzer Balken von links unten nach rechts oben
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 46;
      ctx.beginPath();
      ctx.moveTo(30, 226);
      ctx.lineTo(226, 30);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 8;
      for (let i = -5; i <= 5; i++) {
        ctx.beginPath();
        ctx.moveTo(40 + i * 14, 236);
        ctx.lineTo(236 + i * 14, 40);
        ctx.stroke();
      }
    }
    ctx.restore();
    return schriftTextur(tex(c));
  }
  ctx.fillStyle = '#d4141b';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = grund;
  ctx.beginPath();
  ctx.arc(128, 128, art === 'gb' ? 96 : 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = art === 'jp' ? '#1d3f9e' : '#111';
  const unit = art === 'kmh';
  ctx.font = `bold ${unit ? 84 : 92}px "DIN Alternate", Arial, sans-serif`;
  ctx.fillText(String(limit), 128, unit ? 118 : 134);
  if (unit) {
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText('km/h', 128, 182);
  }
  return schriftTextur(tex(c));
}

// LKW-Plane mit fiktiver Spedition
export function trailerTexture(company, slogan, color = '#f2f2f2', accent = '#c8102e') {
  const W = 1024;
  const H = 256;
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  // Planenfalten
  for (let x = 0; x < W; x += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, 0, 6, H);
  }
  ctx.fillStyle = accent;
  ctx.fillRect(0, H - 34, W, 20);
  ctx.fillStyle = accent;
  ctx.font = 'italic 900 92px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitTextCenter(ctx, company, W / 2, H * 0.4, W - 80);
  ctx.fillStyle = '#333';
  ctx.font = 'bold 34px Arial, sans-serif';
  fitTextCenter(ctx, slogan, W / 2, H * 0.72, W - 120);
  return schriftTextur(tex(c));
}

export function truckRearTexture(text = 'Abstand halten!') {
  const W = 256;
  const H = 256;
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e9e9e4';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#c9c9c4';
  ctx.fillRect(W / 2 - 2, 0, 4, H);
  ctx.strokeStyle = '#9a9a96';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, W - 12, H - 12);
  ctx.fillStyle = '#333';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  fitTextCenter(ctx, text, W / 2, H * 0.3, W - 30);
  // Konturmarkierung rot-weiß unten
  for (let x = 0; x < W; x += 32) {
    ctx.fillStyle = (x / 32) % 2 ? '#d01818' : '#ffffff';
    ctx.fillRect(x, H - 26, 32, 18);
  }
  return schriftTextur(tex(c));
}

// Blattatlas der neuen Bäume (Stylized 3D, Paket B4, Prototyp hinter ?debug: world/kit/baeume.js ATLAS): 512 × 512,
// vier Zellen zu 256 – runde Blätter (Laubbaum), lange Blätter (Busch), Nadelzweig (Fichte), Blätter mit Blüten
// (Busch). Gemalt als Daten statt auf einer Leinwand, so gibt es ihn auch in Prüfständen ohne Seite. Die Blätter sind
// hell und grau (die Farbe kommt aus den Ecken der Karte), nur die Blütenzelle trägt ihre eigenen Farben. Gezeichnet
// mit Alphatest (Kante bei 0,5): Die Farbe läuft unter dem Durchsichtigen weiter (sonst säumt ein dunkler Rand die
// Blätter), und jede Mipmap-Stufe hält den Anteil deckender Punkte ihrer Zelle wie die volle Größe – sonst würden die
// Blätter mit der Entfernung immer dünner, bis von der Karte nichts mehr übrig ist.
let blattTex = null;
export function blattAtlas() {
  if (blattTex) return blattTex;
  const S = 512;
  const C = 256;
  const rgba = new Float32Array(S * S * 4);
  const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  // Formen einer Zelle: { kind: 'blatt', x, y, a (Länge), b (Breite), w (Winkel), col: [r, g, b] (sRGB 0…1) } oder
  // { kind: 'strich', x0, y0, x1, y1, r, col }; später gemalte liegen oben
  const zellen = [[], [], [], []];
  const rnd = mulberry32(431);
  const grau = (lo, hi) => {
    const g = lo + rnd() * (hi - lo);
    return [g, g, g];
  };
  // runde Blätter als dichtes Blattbüschel (Laubbaum): vier Polster aus je 15 Blättern, die zusammen die Zelle fast
  // füllen und einen gewellten Umriss geben; zuerst die dunklen inneren Blätter, obenauf die hellen
  {
    const Z = zellen[0];
    // eigener Zufall, damit die anderen Zellen wie im ersten Prototyp bleiben (der zog hier 68 Werte)
    for (let i = 0; i < 68; i++) rnd();
    const r0 = mulberry32(433);
    const hell = (lo, hi) => {
      const g = lo + r0() * (hi - lo);
      return [g, g, g];
    };
    const POLSTER = [[128, 152, 44], [80, 118, 38], [176, 114, 38], [128, 82, 40]];
    for (const lage of [0, 1]) {
      for (const [px, py, pr] of POLSTER) {
        for (let i = 0; i < 15; i++) {
          const w = i * 2.39996 + r0() * 0.4;
          const d = Math.sqrt((i + 0.5) / 15) * pr * (lage ? 0.85 : 1.05);
          const x = px + Math.cos(w) * d;
          const y = py + Math.sin(w) * d;
          if (lage && r0() < 0.45) continue;
          Z.push({ kind: 'blatt', x, y, a: 24 + r0() * 6, b: 15 + r0() * 4, w: w + (r0() - 0.5) * 0.8, col: lage ? hell(0.88, 1) : hell(0.7, 0.86) });
        }
      }
    }
  }
  // lange Blätter: ein Fächer von unten
  {
    const Z = zellen[1];
    for (let i = 0; i < 15; i++) {
      const w = -Math.PI / 2 + ((i / 14) * 2 - 1) * 1.25 + (rnd() - 0.5) * 0.15;
      const d = 52 + rnd() * 26;
      Z.push({ kind: 'blatt', x: 128 + Math.cos(w) * d, y: 214 + Math.sin(w) * d, a: 48 + rnd() * 10, b: 11 + rnd() * 3, w, col: grau(0.74, 1) });
    }
  }
  // Nadelzweig: hängt von oben nach unten, Nadeln schräg nach unten, zwei Seitenzweige
  {
    const Z = zellen[2];
    const ast = (x0, y0, x1, y1, n, len) => {
      Z.push({ kind: 'strich', x0, y0, x1, y1, r: 2.6, col: [0.44, 0.38, 0.32] });
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t;
        const w = Math.atan2(y1 - y0, x1 - x0);
        for (const s of [-1, 1]) {
          const a = w + s * 0.9 + (rnd() - 0.5) * 0.3;
          const l = len * (0.8 + rnd() * 0.4) * (1 - t * 0.35);
          Z.push({ kind: 'strich', x0: x, y0: y, x1: x + Math.cos(a) * l, y1: y + Math.sin(a) * l, r: 2.4, col: grau(0.68, 1) });
        }
      }
    };
    ast(128, 22, 134, 236, 22, 34);
    ast(130, 80, 70, 170, 10, 24);
    ast(132, 110, 196, 196, 10, 24);
  }
  // Blätter mit Blüten (Busch): grüne Blätter, darauf fünf Blüten aus fünf Blättern mit Herz
  {
    const Z = zellen[3];
    const gruen = [hex(PAL.crown[1]), hex(PAL.crown[3]), hex(PAL.crown[0])];
    for (let i = 0; i < 14; i++) {
      const w = i * 2.39996;
      const d = 20 + Math.sqrt(i / 14) * 72;
      Z.push({ kind: 'blatt', x: 128 + Math.cos(w) * d, y: 128 + Math.sin(w) * d * 0.9, a: 30, b: 17, w, col: gruen[i % 3].map((c) => c * (0.85 + rnd() * 0.2)) });
    }
    const BL = [[0xf7a8c4, 0xfff1c9], [0xfdfbf5, 0xffd23f], [0xffe06a, 0xf3a33b], [0xf7a8c4, 0xfff1c9], [0xfdfbf5, 0xffd23f]];
    BL.forEach(([petal, heart], i) => {
      const w = i * 1.2566 + 0.4;
      const x = 128 + Math.cos(w) * (i ? 58 : 0);
      const y = 124 + Math.sin(w) * (i ? 52 : 0);
      for (let k = 0; k < 5; k++) {
        const a = k * 1.2566 + i;
        Z.push({ kind: 'blatt', x: x + Math.cos(a) * 9, y: y + Math.sin(a) * 9, a: 11, b: 8, w: a, col: hex(petal) });
      }
      Z.push({ kind: 'blatt', x, y, a: 6, b: 6, w: 0, col: hex(heart) });
    });
  }
  // malen: je Punkt 3 × 3 Proben, die oberste Form gibt die Farbe
  const probe = (Z, x, y) => {
    for (let k = Z.length - 1; k >= 0; k--) {
      const f = Z[k];
      if (x < f.box[0] || y < f.box[1] || x > f.box[2] || y > f.box[3]) continue;
      if (f.kind === 'blatt') {
        const dx = x - f.x;
        const dy = y - f.y;
        const c = Math.cos(f.w);
        const s = Math.sin(f.w);
        const u = (dx * c + dy * s) / f.a;
        const v = (-dx * s + dy * c) / f.b;
        // Blatt: Ellipse, zur Spitze (u > 0) schmaler
        const vv = v / (u > 0 ? 1 - 0.45 * u * u : 1);
        const q = u * u + vv * vv;
        if (q > 1) continue;
        // heller zur Spitze, Mittelrippe und Rand etwas dunkler
        let k2 = 0.84 + 0.16 * (u * 0.5 + 0.5);
        if (Math.abs(v * f.b) < 1.1 && f.a > 12) k2 *= 0.86;
        if (q > 0.8) k2 *= 0.9;
        return [f.col[0] * k2, f.col[1] * k2, f.col[2] * k2];
      }
      const ux = f.x1 - f.x0;
      const uy = f.y1 - f.y0;
      const l = ux * ux + uy * uy;
      const t = Math.min(1, Math.max(0, ((x - f.x0) * ux + (y - f.y0) * uy) / l));
      const ex = f.x0 + ux * t - x;
      const ey = f.y0 + uy * t - y;
      if (ex * ex + ey * ey <= f.r * f.r) return f.col;
    }
    return null;
  };
  // (Umgebungsbox je Form: Die meisten Proben treffen so nur zwei, drei Formen)
  for (const Z of zellen) {
    for (const f of Z) {
      const r = f.kind === 'blatt' ? Math.max(f.a, f.b) : f.r;
      f.box = f.kind === 'blatt' ? [f.x - r, f.y - r, f.x + r, f.y + r] : [Math.min(f.x0, f.x1) - r, Math.min(f.y0, f.y1) - r, Math.max(f.x0, f.x1) + r, Math.max(f.y0, f.y1) + r];
    }
  }
  for (let z = 0; z < 4; z++) {
    const ox = (z % 2) * C;
    const oy = Math.floor(z / 2) * C;
    const Z = zellen[z];
    for (let y = 0; y < C; y++) {
      for (let x = 0; x < C; x++) {
        let n = 0;
        let r = 0;
        let g = 0;
        let b = 0;
        for (let sy = 0; sy < 3; sy++) {
          for (let sx = 0; sx < 3; sx++) {
            const c = probe(Z, x + (sx + 0.5) / 3, y + (sy + 0.5) / 3);
            if (!c) continue;
            n++;
            r += c[0];
            g += c[1];
            b += c[2];
          }
        }
        const i = ((oy + y) * S + ox + x) * 4;
        if (n) {
          rgba[i] = r / n;
          rgba[i + 1] = g / n;
          rgba[i + 2] = b / n;
        }
        rgba[i + 3] = n / 9;
      }
    }
  }
  // Farbe unter dem Durchsichtigen weiterführen (je Zelle, damit nichts über die Grenze läuft)
  const voll = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) voll[i] = rgba[i * 4 + 3] > 0 ? 1 : 0;
  for (let pass = 0; pass < 24; pass++) {
    const neu = [];
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        if (voll[i]) continue;
        let n = 0;
        let r = 0;
        let g = 0;
        let b = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const X = x + dx;
          const Y = y + dy;
          if (X < 0 || Y < 0 || X >= S || Y >= S || (X >> 8) !== (x >> 8) || (Y >> 8) !== (y >> 8) || !voll[Y * S + X]) continue;
          const j = (Y * S + X) * 4;
          n++;
          r += rgba[j];
          g += rgba[j + 1];
          b += rgba[j + 2];
        }
        if (n) neu.push(i, r / n, g / n, b / n);
      }
    }
    if (!neu.length) break;
    for (let k = 0; k < neu.length; k += 4) {
      const i = neu[k];
      rgba[i * 4] = neu[k + 1];
      rgba[i * 4 + 1] = neu[k + 2];
      rgba[i * 4 + 2] = neu[k + 3];
      voll[i] = 1;
    }
  }
  // was danach noch leer ist (weit weg von jedem Blatt): die mittlere Farbe der Zelle
  for (let z = 0; z < 4; z++) {
    const ox = (z % 2) * C;
    const oy = Math.floor(z / 2) * C;
    const m = [0, 0, 0];
    let n = 0;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
      const i = ((oy + y) * S + ox + x) * 4;
      if (rgba[i + 3] <= 0) continue;
      for (let c = 0; c < 3; c++) m[c] += rgba[i + c];
      n++;
    }
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
      const i = (oy + y) * S + ox + x;
      if (voll[i]) continue;
      for (let c = 0; c < 3; c++) rgba[i * 4 + c] = m[c] / n;
    }
  }
  // Mipmaps: je Stufe 2 × 2 gemittelt, dann das Alpha je Zelle so gestreckt, dass gleich viele Punkte über der Kante
  // liegen wie in voller Größe
  const anteil = (A, w, z, s) => {
    const half = w / 2;
    const ox = (z % 2) * half;
    const oy = Math.floor(z / 2) * half;
    let n = 0;
    for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) if (A[((oy + y) * w + ox + x) * 4 + 3] * s > 0.5) n++;
    return n / (half * half);
  };
  const ziel = [0, 1, 2, 3].map((z) => anteil(rgba, S, z, 1));
  const toBytes = (A) => {
    const out = new Uint8Array(A.length);
    for (let i = 0; i < A.length; i++) out[i] = Math.round(Math.min(1, Math.max(0, A[i])) * 255);
    return out;
  };
  const mipmaps = [{ data: toBytes(rgba), width: S, height: S }];
  let prev = rgba;
  for (let w = S / 2; w >= 1; w /= 2) {
    const A = new Float32Array(w * w * 4);
    for (let y = 0; y < w; y++) {
      for (let x = 0; x < w; x++) {
        for (let c = 0; c < 4; c++) {
          const p = (X, Y) => prev[((2 * y + Y) * w * 2 + 2 * x + X) * 4 + c];
          A[(y * w + x) * 4 + c] = (p(0, 0) + p(1, 0) + p(0, 1) + p(1, 1)) / 4;
        }
      }
    }
    if (w >= 2) {
      for (let z = 0; z < 4; z++) {
        let lo = 0.5;
        let hi = 8;
        for (let it = 0; it < 18; it++) {
          const mid = (lo + hi) / 2;
          if (anteil(A, w, z, mid) < ziel[z]) lo = mid;
          else hi = mid;
        }
        const half = w / 2;
        const ox = (z % 2) * half;
        const oy = Math.floor(z / 2) * half;
        for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) {
          const i = ((oy + y) * w + ox + x) * 4 + 3;
          A[i] = Math.min(1, A[i] * hi);
        }
      }
    }
    mipmaps.push({ data: toBytes(A), width: w, height: w });
    prev = A;
  }
  // (ohneWurf: Die Kennung der Textur zieht nicht aus der Zufallsfolge des Spiels)
  const t = ohneWurf(() => new THREE.DataTexture(mipmaps[0].data, S, S));
  t.mipmaps = mipmaps;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = false;
  t.anisotropy = maxAniso;
  t.needsUpdate = true;
  blattTex = t;
  return blattTex;
}
