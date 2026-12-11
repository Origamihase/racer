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
//
// Dazu die Stil-Kennzahlen (tools/lib/stilmass.mjs, Paket P0 des Umbaus zu „Stylized 3D“): Helligkeit, fast Schwarz,
// sehr Sattes, Wiesengrün und Körnung je Ansicht, über alle Halte beider Läufe, main und dieser Stand nebeneinander,
// dazu je Halt (aufklappbar) und als AUS/kennzahlen.json. Auch sie urteilen nicht: Sie zeigen, wohin ein Paket das
// Bild verschiebt, gemessen an den Zielen des Styleguides.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { alsPng, STEG } from './lib/spielseite.mjs';
import { messe, summe, kennzahlen, ZIEL } from './lib/stilmass.mjs';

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

// die Bilder der Welt-Probe: vier Ansichten nebeneinander (tools/welt-probe.mjs, ANSICHTEN), getrennt durch STEG
const ANSICHTEN = ['Cockpit', 'Drohne', 'Blick zurück', 'von oben'];
/** Spalten [x0, x1] jeder Ansicht eines Bilds, null, wenn die Breite nicht aufgeht. */
function tafeln(b) {
  const w = (b.w - STEG * (ANSICHTEN.length - 1)) / ANSICHTEN.length;
  return Number.isInteger(w) && w > 0 ? ANSICHTEN.map((_, i) => [i * (w + STEG), i * (w + STEG) + w]) : null;
}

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
// Stil-Kennzahlen: Summen je Gruppe (Ansicht; der Regenhalt für sich) und Zeilen je Halt
const gruppen = new Map();
const jeHalt = [];
for (const f of na.filter((x) => nb.includes(x))) {
  const a = lies(join(A, f));
  const b = lies(join(B, f));
  const ta = tafeln(a);
  const tb = tafeln(b);
  if (ta && tb) {
    const halt = f.replace(/\.png$/, '');
    // (gleiche Pixel, gleiche Zahlen: nur einmal messen)
    const dieselben = a.w === b.w && a.h === b.h && a.data.equals(b.data);
    ANSICHTEN.forEach((ans, i) => {
      const ma = messe(a, ...ta[i]);
      const mb = dieselben ? ma : messe(b, ...tb[i]);
      const gruppe = (halt.startsWith('regen-') ? 'Regen: ' : '') + ans;
      if (!gruppen.has(gruppe)) gruppen.set(gruppe, { a: [], b: [] });
      gruppen.get(gruppe).a.push(ma);
      gruppen.get(gruppe).b.push(mb);
      jeHalt.push({ halt, ansicht: ans, main: kennzahlen(ma), neu: kennzahlen(mb) });
    });
  }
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
  const teil = a.w / ANSICHTEN.length;
  const wo = [...new Set([v.kasten[0], v.kasten[2]].map((x) => Math.min(ANSICHTEN.length - 1, Math.floor(x / teil))))];
  const ansicht = wo.length === 1 ? ANSICHTEN[wo[0]] : `${ANSICHTEN[wo[0]]} bis ${ANSICHTEN[wo[1]]}`;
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

// --- Zufall ---------------------------------------------------------------------------------------------------------
// Die Welt-Probe zählt, wie viele Zahlen das Spiel bis zu jedem Halt aus seiner Zufallsfolge zieht (zufall.json). Zieht
// dieser Stand anders als main, laufen Verkehr, Chat und OMI ab dort anders: Ein Halt kann sich dann ändern, ohne dass
// der Pull Request ihn anfasst (Paket B3 „Stylized 3D“: OMI blickte ab Fulda anders, weil eine Textur beim Laden in
// ohneWurf entstand). Nur ein Hinweis, kein Urteil: Wer gewollt Zufall dazunimmt, sieht hier, ab wo.
const zufallVon = (d) => {
  try {
    return JSON.parse(readFileSync(join(d, 'zufall.json'), 'utf8'));
  } catch {
    return null;
  }
};
const za = zufallVon(A);
const zb = zufallVon(B);
const zufallText = (() => {
  if (!za || !zb) return null;
  const zahl = (n) => n.toLocaleString('de');
  if (za.laden !== zb.laden) return `**Zufall:** Schon beim Laden zieht dieser Stand ${zahl(zb.laden)} Zahlen aus der Zufallsfolge des Spiels, main ${zahl(za.laden)}. Verkehr, Chat und OMI laufen darum an allen Halten anders; ein Unterschied dort muss nicht vom Pull Request kommen (tools/PRUEFEN.md, „Zufall“).`;
  const erster = Object.keys(za.halte).find((h) => h in zb.halte && za.halte[h] !== zb.halte[h]);
  if (erster) return `**Zufall:** Bis Halt ${erster.replaceAll('-', ' ')} zieht dieser Stand ${zahl(zb.halte[erster])} Zahlen aus der Zufallsfolge des Spiels, main ${zahl(za.halte[erster])}. Ab dort laufen Verkehr, Chat und OMI anders; ein Unterschied an diesem und späteren Halten muss nicht vom Pull Request kommen (tools/PRUEFEN.md, „Zufall“).`;
  return `Zufall: Die Zufallsfolge des Spiels läuft wie auf main (bis zum letzten gemeinsamen Halt gleich viele Zahlen gezogen).`;
})();
if (zufallText) md.push('', zufallText);

// --- Stil-Kennzahlen ------------------------------------------------------------------------------------------------
const de = (x, n) => x.toFixed(n).replace('.', ',');
const proz = (x) => `${de(x * 100, 1)} %`;
// Spalten: Überschrift und Text eines Werts; gleiche Texte stehen einmal, verschiedene als „main → dieser Stand“
const SPALTEN = [
  ['Helligkeit L50', (k) => de(k.L50, 2)],
  ['hellste 5 % ab L', (k) => de(k.L95, 2)],
  ['fast schwarz', (k) => proz(k.schwarz)],
  ['sehr satt', (k) => proz(k.satt)],
  ['Buntheit Ø C', (k) => de(k.C, 3)],
  ['Wiesengrün', (k) => proz(k.wiese)],
  ['Wiese C · Farbton', (k) => (k.wieseC === null ? '–' : `${de(k.wieseC, 3)} · ${Math.round(k.wieseH)}°`)],
  ['Körnung', (k) => de(k.rauschen, 2)],
];
const zelle = (a, b, f) => {
  const x = a ? f(a) : '–';
  const y = b ? f(b) : '–';
  return x === y ? x : `${x} → ${y}`;
};
const kennJson = { ziel: ZIEL, ansichten: {}, halte: [] };
const rund = (k) => k && Object.fromEntries(Object.entries(k).map(([n, x]) => [n, x === null ? null : +x.toFixed(4)]));
if (gruppen.size) {
  // erst die vier Ansichten der Sonnenhalte, dann der Regenhalt
  const reihe = [...gruppen.keys()].sort((x, y) => x.startsWith('Regen') - y.startsWith('Regen'));
  md.push('', '#### Stil-Kennzahlen (main → dieser Stand)', '');
  md.push(`| Ansicht | Halte | ${SPALTEN.map(([t]) => t).join(' | ')} |`, `| --- | ---: | ${SPALTEN.map(() => '---:').join(' | ')} |`);
  for (const g of reihe) {
    const { a, b } = gruppen.get(g);
    const ka = kennzahlen(summe(a));
    const kb = kennzahlen(summe(b));
    kennJson.ansichten[g] = { halte: a.length, main: rund(ka), neu: rund(kb) };
    md.push(`| ${g} | ${a.length} | ${SPALTEN.map(([, f]) => zelle(ka, kb, f)).join(' | ')} |`);
  }
  md.push(
    '',
    'Gemessen in OKLab (Helligkeit L von 0 bis 1, Buntheit C) über alle Pixel der Halte, die beide Läufe haben (`tools/lib/stilmass.mjs`). ' +
      `Ziel nach Phase 2 laut Styleguide: L50 der Außenansichten bei Sonne ${de(ZIEL.L50aussen[0], 2)} bis ${de(ZIEL.L50aussen[1], 2)}, ` +
      `die hellsten 5 % höchstens ab L ${de(ZIEL.L95, 2)}, fast schwarz (L unter 0,25) im Cockpit höchstens ${proz(ZIEL.schwarzCockpit)} und im Regen ${proz(ZIEL.schwarzRegen)}, ` +
      `sehr satt (C über 0,15) höchstens ${proz(ZIEL.satt)}, Wiesengrün C ${de(ZIEL.wieseC[0], 2)} bis ${de(ZIEL.wieseC[1], 2)} bei ${ZIEL.wieseH[0]} bis ${ZIEL.wieseH[1]}°. ` +
      'Körnung: mittlerer Laplace der Helligkeit × 100.',
    '',
    '<details><summary>Stil-Kennzahlen je Halt</summary>',
    '',
    `| Halt | Ansicht | ${SPALTEN.map(([t]) => t).join(' | ')} |`,
    `| --- | --- | ${SPALTEN.map(() => '---:').join(' | ')} |`,
  );
  for (const z of jeHalt) {
    kennJson.halte.push({ halt: z.halt, ansicht: z.ansicht, main: rund(z.main), neu: rund(z.neu) });
    md.push(`| ${z.halt.replaceAll('-', ' ')} | ${z.ansicht} | ${SPALTEN.map(([, f]) => zelle(z.main, z.neu, f)).join(' | ')} |`);
  }
  md.push('', '</details>');
  writeFileSync(join(AUS, 'kennzahlen.json'), JSON.stringify(kennJson, null, 1) + '\n');
}
console.log(md.join('\n'));
if (BERICHT) writeFileSync(BERICHT, md.join('\n') + '\n');
process.exit(STRENG && (anders || nurA.length || nurB.length) ? 1 : 0);
