// Render-Ziele (src/farbpuffer.js bildZiel) ohne Grafik: node tools/bildziele-test.mjs
//
// Am Ende eines Durchgangs mit Kantenglättung fasst die Grafikkarte die Teilpunkte zusammen. Gebraucht wird davon nur
// die Farbe, three.js nimmt aber von sich aus Tiefe und Schablone dazu, und unter Windows gibt es dafür keinen schnellen
// Weg: Auf dem Laptop des Eigentümers kostete allein das in Full HD bis zu 60 der 70 ms eines Bilds (22.12.2026).
//   1. bildZiel: Kantenglättung und Schablone wie bestellt, zusammengefasst wird nur die Farbe.
//   2. Im Quelltext entsteht kein Render-Ziel mit Kantenglättung an bildZiel vorbei.
//   3. Alle Bilder der Welt (Hauptbild, Rückspiegel, Seitenfenster, Rückfahrkamera) haben gleich viele Proben: Für jede
//      andere Zahl baut die Grafikkarte jedes Programm der Welt noch einmal, beim ersten Zeichnen, und so lange steht das
//      Bild. Das Seitenfenster der Facecam hatte als einziges keine (24.12.2026).
// Dass im gebauten Spiel wirklich nur die Farbe zusammengefasst wird, zählt die Welt-Probe (tools/welt-probe.mjs, 8.).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { bildZiel, FARBPUFFER } from '../src/farbpuffer.js';
import { dateien } from './lib/quelltexte.mjs';

let fails = 0;
const check = (ok, text) => {
  if (!ok) fails++;
  console.log((ok ? '  ✓ ' : '  ✗ ') + text);
};

console.log('1. bildZiel');
{
  const t = bildZiel(320, 180, { samples: 4, stencilBuffer: true });
  check(t.isWebGLRenderTarget && t.width === 320 && t.height === 180, 'Größe wie bestellt');
  check(t.samples === 4 && t.depthBuffer && t.stencilBuffer, 'Kantenglättung, Tiefe und Schablone wie bestellt');
  check(t.resolveDepthBuffer === false && t.resolveStencilBuffer === false, 'zusammengefasst wird nur die Farbe, nicht Tiefe und Schablone');
  check(t.texture.type === THREE.HalfFloatType, 'Farbe in halben Gleitkommazahlen');
  FARBPUFFER.halb = false;
  check(bildZiel(2, 2).texture.type === THREE.UnsignedByteType, 'ohne die Erweiterung der Grafik 8 Bit je Kanal');
  FARBPUFFER.halb = true;
}

console.log('2. Quelltext');
{
  // Text der Klammer hinter new …WebGLRenderTarget( bis zu ihrem Ende
  const klammer = (q, i) => {
    let tief = 0;
    for (let k = i; k < q.length; k++) {
      if (q[k] === '(') tief++;
      else if (q[k] === ')' && --tief === 0) return q.slice(i, k + 1);
    }
    return q.slice(i);
  };
  const vorbei = [];
  const welt = []; // (die Bilder der Welt erkennt man an der Schablone)
  let ziele = 0;
  let bild = 0;
  for (const f of dateien()) {
    const q = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    bild += (q.match(/= bildZiel\(/g) || []).length;
    for (const m of q.matchAll(/= bildZiel\(/g)) {
      const k = klammer(q, m.index + m[0].length - 1);
      if (/stencilBuffer: true/.test(k)) welt.push([f, k.match(/samples: ([\w.]+)/)?.[1] ?? '0']);
    }
    for (const m of q.matchAll(/new (?:THREE\.)?WebGL\w*RenderTarget\(/g)) {
      ziele++;
      if (!f.endsWith('src/farbpuffer.js') && /\bsamples\b/.test(klammer(q, m.index + m[0].length - 1))) vorbei.push(`${f}: ${klammer(q, m.index + m[0].length - 1).replace(/\s+/g, ' ').slice(0, 120)}`);
    }
  }
  check(ziele >= 4 && bild >= 5, `${bild} Bilder der Welt über bildZiel, dazu ${ziele - 1} Ziele ohne Kantenglättung gefunden`);
  check(!vorbei.length, `kein Ziel mit Kantenglättung an bildZiel vorbei${vorbei.length ? ':\n      ' + vorbei.join('\n      ') : ''}`);

  console.log('3. Proben der Bilder der Welt');
  // (das Hauptbild nimmt sie aus der Einstellung: 4, auf „niedrig“ keine)
  const stufen = [...readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').matchAll(/(hoch|mittel|niedrig): \{[^}]*msaa: (\d+)/g)].map((m) => `${m[1]} ${m[2]}`);
  check(stufen.join() === 'hoch 4,mittel 4,niedrig 0', `Hauptbild je Einstellung: ${stufen.join(', ')}`);
  const anders = welt.filter(([, n]) => n !== '4' && n !== 'quality.msaa');
  check(welt.length >= 4 && welt.some(([, n]) => n === 'quality.msaa'), `${welt.length} Bilder der Welt gefunden`);
  check(!anders.length, `alle mit 4 Proben${anders.length ? `, außer: ${anders.map(([f, n]) => `${f} mit ${n}`).join(', ')}` : ''}`);
}

console.log(fails ? `\nbildziele-test: ${fails} Fehler` : '\nbildziele-test: alles in Ordnung');
process.exit(fails ? 1 : 0);
