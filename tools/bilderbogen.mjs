// Bilderbogen: vergleicht die Bilder zweier Läufe der Welt-Probe (npm run welt -- --bilder ORDNER), Halt für Halt,
// und legt für jeden Halt, dessen Bild sich geändert hat, einen Streifen „vorher – nachher – Unterschied“ ab.
//
//   node tools/bilderbogen.mjs VORHER NACHHER AUS [--bericht DATEI.md] [--streng]
//
// Wozu: Wer an Brücken, Böschungen, Licht oder einem Baustein dreht, ändert Bilder an Stellen, an die er nicht denkt.
// In der CI läuft die Rundfahrt einmal mit dem Stand von main und einmal mit dem des Pull Requests, auf demselben
// Rechner; der Bericht nennt jeden Halt, der anders aussieht, und die Streifen hängen als Artefakt am Lauf. Das ist
// kein Urteil (eine gewollte Änderung sieht genauso aus), sondern die Liste dessen, was jemand ansehen muss – so, wie
// die Glitch-Suche vom 29.11.2026 es von Hand tat.
// Ohne --streng endet der Vergleich immer mit 0; mit --streng mit 1, sobald sich ein Bild geändert hat.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { alsPng } from './lib/spielseite.mjs';

const args = process.argv.slice(2);
const flag = (n) => {
  const i = args.indexOf('--' + n);
  if (i < 0) return null;
  const v = args[i + 1] && !args[i + 1].startsWith('--') ? args.splice(i + 1, 1)[0] : true;
  args.splice(i, 1);
  return v;
};
const BERICHT = flag('bericht');
const STRENG = !!flag('streng');
const [A, B, AUS] = args;
if (!A || !B || !AUS) {
  console.error('Aufruf: node tools/bilderbogen.mjs VORHER NACHHER AUS [--bericht DATEI.md] [--streng]');
  process.exit(2);
}

// ein Pixel gilt als geändert ab diesem Abstand (Summe über Rot, Grün, Blau): darunter liegt Rauschen der Kanten
export const SCHWELLE = 48;
// ein Bild gilt als geändert ab so vielen geänderten Pixeln, die zusammenhängen (ein einzelner Fleck dieser Größe)
export const FLECK = 12;

const lies = (p) => {
  const png = PNG.sync.read(readFileSync(p));
  return { w: png.width, h: png.height, data: png.data };
};

/**
 * Vergleicht zwei gleich große Bilder: { anteil (geänderte Pixel / alle), fleck (größter zusammenhängender Fleck in
 * Pixeln), kasten: [x0, y0, x1, y1] aller Änderungen, maske (Uint8Array, 1 = geändert) }.
 */
export function vergleiche(a, b) {
  const n = a.w * a.h;
  const maske = new Uint8Array(n);
  let zahl = 0;
  const kasten = [a.w, a.h, -1, -1];
  for (let i = 0; i < n; i++) {
    const k = i * 4;
    const d = Math.abs(a.data[k] - b.data[k]) + Math.abs(a.data[k + 1] - b.data[k + 1]) + Math.abs(a.data[k + 2] - b.data[k + 2]);
    if (d < SCHWELLE) continue;
    maske[i] = 1;
    zahl++;
    const x = i % a.w;
    const y = (i - x) / a.w;
    if (x < kasten[0]) kasten[0] = x;
    if (y < kasten[1]) kasten[1] = y;
    if (x > kasten[2]) kasten[2] = x;
    if (y > kasten[3]) kasten[3] = y;
  }
  // größter Fleck (Nachbarn links, rechts, oben, unten)
  const seen = new Uint8Array(n);
  let fleck = 0;
  const stack = [];
  for (let i = 0; i < n; i++) {
    if (!maske[i] || seen[i]) continue;
    let m = 0;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const p = stack.pop();
      m++;
      const x = p % a.w;
      if (x > 0 && maske[p - 1] && !seen[p - 1]) (seen[p - 1] = 1), stack.push(p - 1);
      if (x < a.w - 1 && maske[p + 1] && !seen[p + 1]) (seen[p + 1] = 1), stack.push(p + 1);
      if (p >= a.w && maske[p - a.w] && !seen[p - a.w]) (seen[p - a.w] = 1), stack.push(p - a.w);
      if (p < n - a.w && maske[p + a.w] && !seen[p + a.w]) (seen[p + a.w] = 1), stack.push(p + a.w);
    }
    if (m > fleck) fleck = m;
  }
  return { anteil: zahl / n, fleck, kasten, maske };
}

/** vorher, nachher und der Unterschied (nachher abgedunkelt, Änderungen magenta) untereinander. */
function streifen(a, b, maske) {
  const steg = 6;
  const w = a.w;
  const h = a.h * 3 + steg * 2;
  const data = Buffer.alloc(w * h * 4, 255);
  for (let y = 0; y < a.h; y++) {
    Buffer.from(a.data.buffer, a.data.byteOffset + y * w * 4, w * 4).copy(data, y * w * 4);
    Buffer.from(b.data.buffer, b.data.byteOffset + y * w * 4, w * 4).copy(data, (y + a.h + steg) * w * 4);
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const o = ((y + 2 * (a.h + steg)) * w + x) * 4;
      if (maske[y * w + x]) {
        data[o] = 255;
        data[o + 1] = 0;
        data[o + 2] = 255;
      } else {
        const g = (b.data[k] * 0.3 + b.data[k + 1] * 0.6 + b.data[k + 2] * 0.1) * 0.45 + 30;
        data[o] = data[o + 1] = data[o + 2] = g;
      }
      data[o + 3] = 255;
    }
  }
  return { w, h, data };
}

const namen = (d) => readdirSync(d).filter((f) => f.endsWith('.png')).sort();
const na = namen(A);
const nb = namen(B);
mkdirSync(AUS, { recursive: true });
const zeilen = [];
let anders = 0;
const nurA = na.filter((f) => !nb.includes(f));
const nurB = nb.filter((f) => !na.includes(f));
for (const f of na.filter((x) => nb.includes(x))) {
  const a = lies(join(A, f));
  const b = lies(join(B, f));
  if (a.w !== b.w || a.h !== b.h) {
    anders++;
    zeilen.push({ f, text: `andere Größe (${a.w} × ${a.h} → ${b.w} × ${b.h})` });
    continue;
  }
  const v = vergleiche(a, b);
  if (v.fleck < FLECK) continue;
  anders++;
  writeFileSync(join(AUS, f), alsPng(streifen(a, b, v.maske)));
  // vier Ansichten nebeneinander: in welcher liegt die Änderung
  const teil = a.w / 4;
  const ANS = ['Cockpit', 'Drohne', 'Blick zurück', 'von oben'];
  const wo = [...new Set([v.kasten[0], v.kasten[2]].map((x) => Math.min(3, Math.floor(x / teil))))];
  const ansicht = wo.length === 1 ? ANS[wo[0]] : `${ANS[wo[0]]} bis ${ANS[wo[1]]}`;
  zeilen.push({ f, text: `${(v.anteil * 100).toFixed(2)} % der Pixel, größter Fleck ${v.fleck} Pixel, ${ansicht}` });
}

const gleich = na.filter((x) => nb.includes(x)).length - anders;
const kopf = anders || nurA.length || nurB.length
  ? `Bilderbogen: ${anders} von ${na.length} Halten der Rundfahrt sehen anders aus als auf main`
  : `Bilderbogen: alle ${na.length} Halte der Rundfahrt sehen aus wie auf main`;
const md = [`### ${kopf}`, ''];
if (zeilen.length) {
  md.push('| Halt | Unterschied |', '| --- | --- |');
  for (const z of zeilen) md.push(`| ${z.f.replace(/\.png$/, '').replaceAll('-', ' ')} | ${z.text} |`);
  md.push('', 'Die Streifen (oben main, Mitte dieser Stand, unten der Unterschied in Magenta) liegen im Artefakt „bilderbogen“ dieses Laufs. Gewollt? Dann ist nichts zu tun. Nicht gewollt? Dann ist das der Glitch.');
}
if (nurA.length) md.push('', `Nur auf main: ${nurA.join(', ')}`);
if (nurB.length) md.push('', `Nur in diesem Stand: ${nurB.join(', ')}`);
if (nurA.length || nurB.length) md.push('', 'Die Rundfahrt hält an anderen Stellen (die Karte oder die Reihenfolge der Abschnitte hat sich geändert).');
md.push('', `${gleich} Halte unverändert.`);
console.log(md.join('\n'));
if (BERICHT) writeFileSync(BERICHT, md.join('\n') + '\n');
process.exit(STRENG && (anders || nurA.length || nurB.length) ? 1 : 0);
