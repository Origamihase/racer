// Eine Zeichenfläche für Prüfstände ohne Browser, die mitschreibt, wo Schrift steht und worauf: Sie rechnet verschieben,
// dehnen und drehen mit, misst Text mit echten Buchstabenbreiten (Helvetica Bold, für andere Schriften mit einem Faktor
// je Familie gestreckt) und merkt sich jede gefüllte Fläche als Vieleck. So lässt sich prüfen, ob eine Aufschrift in
// ihrem Feld bleibt, groß genug ist und sich vom Grund abhebt (schriftpruefer; tools/aufschriften-test.mjs und
// tools/schilder-test.mjs). Auf ein paar Prozent genau: Welche Schrift ein Gerät wirklich nimmt, weiß nur der Browser.

// Breite je Zeichen in Tausendsteln der Schriftgröße (Helvetica Bold)
const BREITE = {
  ' ': 278, '!': 333, '"': 474, '&': 722, "'": 238, '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
  ':': 333, ';': 333, '=': 584, '?': 611, '@': 975, '%': 889, '€': 556, '·': 278, '–': 556, '—': 1000, '…': 1000, '„': 500, '“': 500, '’': 278,
  A: 722, B: 722, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 556, K: 722, L: 611, M: 833, N: 722, O: 778, P: 667, Q: 778,
  R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, Ä: 722, Ö: 778, Ü: 722,
  a: 556, b: 611, c: 556, d: 611, e: 556, f: 333, g: 611, h: 611, i: 278, j: 278, k: 556, l: 278, m: 889, n: 611, o: 611, p: 611, q: 611,
  r: 389, s: 556, t: 333, u: 611, v: 556, w: 778, x: 556, y: 556, z: 500, ß: 611, ı: 278, ł: 278, Ł: 611, ø: 611, Ø: 778, æ: 889, Æ: 1000, œ: 944, Œ: 1000, đ: 611, Đ: 722, '¿': 611, '¡': 333, '«': 556, '»': 556, '\u00a0': 278,
};
// (ein Buchstabe mit Akzent ist so breit wie der ohne)
const breiteVon = (z) => BREITE[z] ?? BREITE[z.normalize('NFD')[0]] ?? 611;
// wie viel breiter oder schmaler eine Familie läuft als Helvetica Bold (die erste, die in der Angabe vorkommt; 0: jedes
// Zeichen gleich breit)
const FAMILIE = [['Arial Black', 1.17], ['Impact', 0.86], ['Georgia', 1.06], ['Trebuchet', 1], ['Comic Sans', 1.02], ['Courier', 0], ['DIN Alternate', 0.9]];

const groesse = (font) => +(/([\d.]+)px/.exec(font)?.[1] ?? 10);

/** Breite von text in der Schriftangabe font (wie ctx.font), in px. */
export function textbreite(text, font) {
  const k = FAMILIE.find(([f]) => font.includes(f))?.[1] ?? 1;
  let b = 0;
  for (const z of String(text)) b += k ? breiteVon(z) * k : 600;
  return (b * groesse(font)) / 1000;
}

/** Farbe als [r, g, b] (0 … 255); null für Verläufe, Muster und fast Durchsichtiges. */
export function rgb(farbe) {
  if (typeof farbe !== 'string') return null;
  const h = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(farbe)?.[1];
  if (h) return (h.length === 3 ? [...h].map((c) => c + c) : h.match(/../g)).map((c) => parseInt(c, 16));
  const m = /^rgba?\(([^)]+)\)$/.exec(farbe)?.[1].split(',').map(Number);
  return m && (m[3] ?? 1) >= 0.5 ? m.slice(0, 3) : null;
}

/** Kontrast zweier Farben [r, g, b] nach WCAG (1 … 21). */
export function kontrast(a, b) {
  const l = (c) => {
    const [r, g, bl] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [l(a), l(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// liegt der Punkt in den Vielecken (gerade/ungerade)?
function drin(polys, x, y) {
  let innen = false;
  for (const p of polys) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i];
      const [xj, yj] = p[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) innen = !innen;
    }
  }
  return innen;
}

/**
 * Neue Leinwand (wie document.createElement('canvas')):
 *   c.texte – alles Geschriebene: { text, px (Höhe der Schrift im Bild), kasten: [x0, y0, x1, y1] (px der Leinwand),
 *             farbe, nr }; der Kasten reicht von der Höhe der Großbuchstaben bis zu den Unterlängen
 *   c.flaechen – alles Gefüllte: { farbe, polys, nr }, in der Reihenfolge gezeichnet wie nr
 *   c.formen – alles Gefüllte und alle Linien hintereinander: { farbe, polys, breite (0: gefüllt) }
 *   c.farbeBei(x, y, vor) – Farbe [r, g, b], die dort zuoberst liegt (vor: nur, was vor dieser Nummer kam)
 *   c.fehler – ungültige Zahlen
 */
export function messleinwand() {
  const c = { width: 0, height: 0, style: {}, texte: [], flaechen: [], formen: [], fehler: [] };
  let nr = 0;
  let m = [1, 0, 0, 1, 0, 0]; // a b c d e f
  let weg = [];
  let hier = [0, 0];
  const stapel = [];
  const zustand = { font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1 };
  const mal = ([a, b, cc, d, e, f]) => {
    const [A, B, C, D, E, F] = m;
    m = [A * a + C * b, B * a + D * b, A * cc + C * d, B * cc + D * d, A * e + C * f + E, B * e + D * f + F];
  };
  const punkt = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) c.fehler.push(`Punkt ${x}, ${y}`);
    return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  };
  const nach = (x, y) => {
    if (!weg.length) weg.push([]);
    weg[weg.length - 1].push(punkt(x, y));
    hier = [x, y];
  };
  const oval = (x, y, rx, ry, dreh, a0, a1) => {
    for (let i = 0; i <= 24; i++) {
      const w = a0 + ((a1 - a0) * i) / 24;
      const [u, v] = [Math.cos(w) * rx, Math.sin(w) * ry];
      nach(x + u * Math.cos(dreh) - v * Math.sin(dreh), y + u * Math.sin(dreh) + v * Math.cos(dreh));
    }
  };
  const kasten = (x, y, w, h) => [punkt(x, y), punkt(x + w, y), punkt(x + w, y + h), punkt(x, y + h)];
  const fuelle = (polys, farbe) => {
    c.flaechen.push({ farbe, polys, nr: nr++ });
    c.formen.push({ farbe, polys, breite: 0 });
  };
  const schreibe = (text, x, y, hoechstens = Infinity) => {
    const px = groesse(zustand.font);
    const w = Math.min(hoechstens, textbreite(text, zustand.font));
    const x0 = x - (zustand.textAlign === 'center' ? w / 2 : zustand.textAlign === 'right' || zustand.textAlign === 'end' ? w : 0);
    // („middle“ liegt auf halber Höhe des Gevierts, die Grundlinie rund ein Drittel der Schriftgröße darunter)
    const grund = y + (zustand.textBaseline === 'middle' ? 0.33 : zustand.textBaseline === 'top' ? 0.8 : 0) * px;
    const ecken = [punkt(x0, grund - 0.73 * px), punkt(x0 + w, grund - 0.73 * px), punkt(x0, grund + 0.21 * px), punkt(x0 + w, grund + 0.21 * px)];
    const xs = ecken.map((q) => q[0]);
    const ys = ecken.map((q) => q[1]);
    c.texte.push({ text: String(text), px: px * Math.hypot(m[2], m[3]), kasten: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], farbe: zustand.fillStyle, nr: nr++ });
  };
  const tut = {
    save: () => stapel.push([m, { ...zustand }]),
    restore: () => {
      const s = stapel.pop();
      if (!s) return;
      [m] = s;
      Object.assign(zustand, s[1]);
    },
    translate: (x, y) => mal([1, 0, 0, 1, x, y]),
    scale: (x, y) => mal([x, 0, 0, y, 0, 0]),
    rotate: (w) => mal([Math.cos(w), Math.sin(w), -Math.sin(w), Math.cos(w), 0, 0]),
    transform: (...a) => mal(a),
    setTransform: (...a) => {
      m = [1, 0, 0, 1, 0, 0];
      mal(a.length === 6 ? a : [a[0].a, a[0].b, a[0].c, a[0].d, a[0].e, a[0].f]);
    },
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
    beginPath: () => {
      weg = [];
    },
    moveTo: (x, y) => {
      weg.push([]);
      nach(x, y);
    },
    lineTo: nach,
    quadraticCurveTo: (cx, cy, x, y) => {
      const [x0, y0] = hier;
      for (const t of [0.25, 0.5, 0.75, 1]) nach((1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y);
    },
    bezierCurveTo: (ax, ay, bx, by, x, y) => {
      const [x0, y0] = hier;
      for (const t of [0.2, 0.4, 0.6, 0.8, 1]) {
        const f = (p0, p1, p2, p3) => (1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3;
        nach(f(x0, ax, bx, x), f(y0, ay, by, y));
      }
    },
    arc: (x, y, r, a0, a1) => oval(x, y, r, r, 0, a0, a1),
    ellipse: oval,
    rect: (x, y, w, h) => {
      weg.push(kasten(x, y, w, h), []);
    },
    fill: () => fuelle(weg, zustand.fillStyle),
    stroke: () => c.formen.push({ farbe: zustand.strokeStyle, polys: weg, breite: zustand.lineWidth * Math.hypot(m[0], m[1]) }),
    fillRect: (x, y, w, h) => fuelle([kasten(x, y, w, h)], zustand.fillStyle),
    fillText: schreibe,
    measureText: (t) => {
      const width = textbreite(t, zustand.font);
      return { width, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
    },
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: (x, y, r0, x1, y1, r1) => ({ mitte: punkt(x, y), r: [r0, r1].map((r) => r * Math.hypot(m[0], m[1])), stufen: [], addColorStop(t, farbe) { this.stufen.push([t, rgb(farbe)]); } }),
    createPattern: () => ({}),
  };
  // (eine Probe darf einen Befehl durch ihren eigenen ersetzen, um ihn zu zählen)
  const ctx = new Proxy(zustand, {
    get: (t, k) => (k === 'canvas' ? c : k in t ? t[k] : tut[k] ?? (() => {})),
    set: (t, k, v) => ((t[k] = v), true),
  });
  c.getContext = () => ctx;
  c.farbeBei = (x, y, vor = Infinity) => {
    for (let i = c.flaechen.length - 1; i >= 0; i--) {
      const f = c.flaechen[i];
      if (f.nr >= vor) continue;
      const farbe = rgb(f.farbe);
      if (farbe && drin(f.polys, x, y)) return farbe;
    }
    return null;
  };
  return c;
}

/** Überlappen sich zwei Kästen [x0, y0, x1, y1] um mehr als ein Pixel? */
export const ueber = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 1 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 1;

// Kontrast einer Schrift zum Grund: der schlechteste Wert an neun Punkten ihres Kastens
function abheben(c, t) {
  const [x0, y0, x1, y1] = t.kasten;
  let k = Infinity;
  for (const [a, b] of [[0.1, 0.5], [0.3, 0.5], [0.5, 0.5], [0.7, 0.5], [0.9, 0.5], [0.05, 0.15], [0.95, 0.15], [0.05, 0.85], [0.95, 0.85]]) {
    const grund = c.farbeBei(x0 + (x1 - x0) * a, y0 + (y1 - y0) * b, t.nr);
    if (grund) k = Math.min(k, kontrast(rgb(t.farbe), grund));
  }
  return k;
}

// die Zeilen, in denen text innerhalb von feld steht (hintereinander geschrieben); leer: steht nicht da
function zeilenVon(c, text, feld) {
  const nah = c.texte.filter((t) => t.kasten[0] >= feld[0] - 40 && t.kasten[2] <= feld[2] + 40 && t.kasten[1] >= feld[1] - 40 && t.kasten[3] <= feld[3] + 40);
  const ganz = text.replace(/[| ]/g, '');
  for (let i = 0; i < nah.length; i++) {
    let da = '';
    for (let j = i; j < nah.length && ganz.startsWith(da); j++) {
      da += nah[j].text.replaceAll(' ', '');
      if (da === ganz) return nah.slice(i, j + 1);
    }
  }
  return [];
}

/**
 * Prüfer für die Schrift auf einer Messleinwand; ok(bedingung, text) zählt. Ergebnis: Funktion (c, wer, texte, feld), die
 * verlangt, dass alle texte [[Text, kleinste Schrift in px] …] innerhalb von feld [x0, y0, x1, y1] stehen, groß genug
 * sind, sich vom Grund abheben (Kontrast mindestens 3) und nicht übereinander stehen.
 */
export const schriftpruefer = (ok) => (c, wer, texte, feld) => {
  ok(c.fehler.length === 0, `${wer}: ${c.fehler[0]}`);
  const alle = [];
  for (const [text, klein] of texte) {
    const zz = zeilenVon(c, text, feld);
    ok(zz.length > 0, `${wer}: „${text}“ steht nicht da`);
    for (const t of zz) {
      ok(t.kasten[0] >= feld[0] + 2 && t.kasten[2] <= feld[2] - 2 && t.kasten[1] >= feld[1] && t.kasten[3] <= feld[3], `${wer}: „${t.text}“ ragt aus seinem Feld (${t.kasten.map(Math.round)} in ${feld})`);
      ok(t.px >= klein, `${wer}: „${t.text}“ ist nur ${t.px.toFixed(1)} px hoch statt ${klein}`);
      const k = abheben(c, t);
      ok(k >= 3, `${wer}: „${t.text}“ hebt sich kaum ab (Kontrast ${k.toFixed(2)})`);
      for (const o of alle) ok(!ueber(o.kasten, t.kasten), `${wer}: „${o.text}“ und „${t.text}“ stehen übereinander`);
      alle.push(t);
    }
  }
};

// liegt der Punkt auf der Form (Eintrag aus c.formen)? Linien haben runde Enden.
function auf({ polys, breite }, x, y) {
  if (!breite) return drin(polys, x, y);
  return polys.some((p) => p.some(([x0, y0], i) => {
    const [x1, y1] = p[i + 1] ?? p[i];
    const l = (x1 - x0) ** 2 + (y1 - y0) ** 2;
    const t = l ? Math.min(1, Math.max(0, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / l)) : 0;
    return Math.hypot(x0 + t * (x1 - x0) - x, y0 + t * (y1 - y0) - y) <= breite / 2;
  }));
}

// Farbe einer Form am Punkt (x, y), auch in einem runden Verlauf (beide Kreise um denselben Punkt)
function farbeAn({ farbe }, x, y) {
  if (!farbe?.stufen) return rgb(farbe);
  const { mitte, r, stufen } = farbe;
  const t = (Math.hypot(x - mitte[0], y - mitte[1]) - r[0]) / (r[1] - r[0]);
  const nach = stufen.find(([k]) => k >= t) ?? stufen.at(-1);
  const vor = stufen.findLast(([k]) => k < t) ?? nach;
  const k = nach === vor ? 0 : (t - vor[0]) / (nach[0] - vor[0]);
  return vor[1].map((v, i) => v + (nach[1][i] - v) * k);
}

/**
 * Prüfer für kleine Bilder aus wenigen Formen; ok(bedingung, text) zählt. Ersetzt jede Funktion in bilder
 * ({ Name: (ctx) => … }) durch eine, die mitschreibt, wo sie zeichnet. Ergebnis: Funktion (), die für alles seitdem
 * Gezeichnete verlangt, dass man jede Form sieht: Auf mindestens einem Viertel ihrer Fläche muss sie eine andere Farbe
 * haben als das, was dort schon war, der Grund des Schilds eingeschlossen. Sie gibt zurück, wie viele Formen es waren.
 */
export function bildpruefer(ok, bilder) {
  const alle = new Map();
  for (const [name, zeichne] of Object.entries(bilder)) {
    bilder[name] = (ctx) => {
      const c = ctx.canvas;
      const von = c.formen.length;
      zeichne(ctx);
      // (dasselbe Bild auf demselben Grund einmal)
      alle.set(`${name} ${JSON.stringify(c.formen[von - 1]?.farbe)}`, { name, c, von, bis: c.formen.length });
    };
  }
  return () => {
    let zahl = 0;
    for (const { name, c, von, bis } of alle.values()) {
      const formen = c.formen.slice(von, bis);
      const punkte = formen.flatMap((f) => f.polys.flat());
      const [x0, y0, x1, y1] = [0, 1].map((k) => Math.min(...punkte.map((p) => p[k]))).concat([0, 1].map((k) => Math.max(...punkte.map((p) => p[k]))));
      const schritt = Math.max(x1 - x0, y1 - y0) / 90;
      const farbe = new Map(); // die Farbe an jedem Punkt des Rasters, soweit gebraucht
      const grund = (x, y) => {
        for (let i = von - 1; i >= 0; i--) {
          const f = auf(c.formen[i], x, y) && farbeAn(c.formen[i], x, y);
          if (f) return f;
        }
        return [0, 0, 0];
      };
      formen.forEach((f, nr) => {
        const neu = rgb(f.farbe);
        let n = 0;
        let anders = 0;
        for (let y = y0; y <= y1; y += schritt) {
          for (let x = x0; x <= x1; x += schritt) {
            if (!auf(f, x, y)) continue;
            const wo = x + ' ' + y;
            const alt = farbe.get(wo) ?? grund(x, y);
            n++;
            if (Math.hypot(...neu.map((v, i) => v - alt[i])) > 25) anders++;
            farbe.set(wo, neu);
          }
        }
        zahl++;
        ok(anders >= n / 4, `Bild „${name}“: Form ${nr + 1} (${f.farbe}) sieht man nicht, ${Math.round((100 * (n - anders)) / n)} % liegen auf derselben Farbe`);
      });
    }
    return zahl;
  };
}
