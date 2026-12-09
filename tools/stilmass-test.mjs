// Prüfstand der Stil-Kennzahlen (tools/lib/stilmass.mjs): Rechnen sie in OKLab, was sie sollen? Geprüft an Bildern mit
// bekannten Werten – Schwarz, Weiß, Grau, das alte Wiesengrün des Bodens –, an der Körnung eines Schachbretts und daran,
// dass Ausschnitte und Summen zusammenpassen (der Bilderbogen misst vier Ansichten eines Bilds getrennt und fasst die
// Halte einer Ansicht zusammen). Die Werte der Phase 1 (09.12.2026) kamen aus denselben Formeln in Python.
import { messe, summe, kennzahlen, stilmass } from './lib/stilmass.mjs';

let failed = 0;
const ok = (cond, msg) => {
  if (!cond) {
    failed++;
    console.error('✗ ' + msg);
  }
};
const nah = (a, b, eps) => Math.abs(a - b) <= eps;

/** Bild w × h, jedes Pixel aus farbe(x, y) → [r, g, b]. */
function bild(w, h, farbe) {
  const data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = farbe(x, y);
      const k = (y * w + x) * 4;
      data[k] = r;
      data[k + 1] = g;
      data[k + 2] = b;
      data[k + 3] = 255;
    }
  }
  return { w, h, data };
}
const voll = (rgb) => bild(32, 18, () => rgb);

// Schwarz und Weiß
const schwarz = stilmass(voll([0, 0, 0]));
ok(schwarz.schwarz === 1 && schwarz.L50 < 0.001 && schwarz.L95 < 0.001, `Schwarz: L50 ${schwarz.L50}, fast schwarz ${schwarz.schwarz}`);
ok(schwarz.C < 1e-6 && schwarz.satt === 0 && schwarz.wiese === 0 && schwarz.wieseC === null, 'Schwarz ist nicht bunt und kein Wiesengrün');
const weiss = stilmass(voll([255, 255, 255]));
ok(weiss.schwarz === 0 && nah(weiss.L50, 1, 0.001) && nah(weiss.L95, 1, 0.001), `Weiß: L50 ${weiss.L50}, L95 ${weiss.L95}`);
ok(weiss.C < 1e-3 && weiss.rauschen < 1e-9, `Weiß: Buntheit ${weiss.C}, Körnung ${weiss.rauschen}`);

// mittleres Grau #808080: OKLab L 0,5999 (Referenzwert der OKLab-Umrechnung)
const grau = stilmass(voll([128, 128, 128]));
ok(nah(grau.L50, 0.5999, 0.001), `Grau #808080: L50 ${grau.L50.toFixed(4)} statt 0,5999`);
// knapp über und unter der Grenze fast schwarz (L 0,25): #222222 hat L 0,252, #212121 L 0,248
ok(stilmass(voll([0x22, 0x22, 0x22])).schwarz === 0 && stilmass(voll([0x21, 0x21, 0x21])).schwarz === 1, 'Grenze fast schwarz liegt nicht bei L 0,25');

// das Wiesengrün des Bodens vor dem Umbau, GRASS_RGB #75bd56: C 0,156 bei 137° (Phase 1, Befund 1)
const wiese = stilmass(voll([0x75, 0xbd, 0x56]));
ok(wiese.wiese === 1 && nah(wiese.wieseC, 0.156, 0.001) && nah(wiese.wieseH, 137, 0.5), `#75bd56: Wiesengrün ${wiese.wiese}, C ${wiese.wieseC?.toFixed(3)}, Farbton ${wiese.wieseH?.toFixed(1)}°`);
ok(wiese.satt === 1, '#75bd56 (C 0,156) zählt nicht als sehr satt (C über 0,15)');
// ein kühles Nadelbaumgrün (158°) liegt noch im Wiesengrün, Himmelblau und Ziegelrot nicht
ok(stilmass(voll([0x3c, 0x7b, 0x59])).wiese === 1, 'Nadelbaumgrün #3c7b59 (158°) fällt aus dem Wiesengrün');
ok(stilmass(voll([0x87, 0xb5, 0xe6])).wiese === 0 && stilmass(voll([0xc9, 0x5a, 0x37])).wiese === 0, 'Himmelblau oder Ziegelrot zählt als Wiesengrün');

// Körnung: Schachbrett voll, glatter Verlauf fast null
const brett = stilmass(bild(32, 18, (x, y) => ((x + y) % 2 ? [255, 255, 255] : [0, 0, 0])));
ok(nah(brett.rauschen, 400, 0.5), `Schachbrett Schwarz/Weiß: Körnung ${brett.rauschen.toFixed(1)} statt 400 (Laplace 4 × 1, mal 100)`);
const verlauf = stilmass(bild(256, 4, (x) => [x, x, x]));
ok(verlauf.rauschen < 0.2, `glatter Grauverlauf: Körnung ${verlauf.rauschen.toFixed(2)}`);

// Ausschnitte: links schwarz, rechts weiß; jede Hälfte für sich, und beide zusammen wie das ganze Bild
const halb = bild(40, 10, (x) => (x < 20 ? [0, 0, 0] : [255, 255, 255]));
const links = messe(halb, 0, 20);
const rechts = messe(halb, 20, 40);
ok(kennzahlen(links).schwarz === 1 && kennzahlen(rechts).schwarz === 0, 'Ausschnitt: Die Hälften werden nicht getrennt gemessen');
const beide = kennzahlen(summe([links, rechts]));
const ganz = stilmass(halb);
ok(beide.schwarz === ganz.schwarz && nah(beide.L50, ganz.L50, 1e-9) && nah(beide.C, ganz.C, 1e-9), 'Summe zweier Hälften ist nicht das ganze Bild');
ok(nah(beide.schwarz, 0.5, 1e-9) && nah(ganz.L95, 1, 0.001), `halb schwarz, halb weiß: fast schwarz ${beide.schwarz}, L95 ${ganz.L95}`);
ok(kennzahlen(summe([])) === null, 'Kennzahlen ohne Pixel sind nicht leer');

console.log(failed ? `Stil-Kennzahlen: ${failed} Fehler` : 'Stil-Kennzahlen grün: OKLab, Grenzen, Wiesengrün, Körnung, Ausschnitte');
process.exit(failed ? 1 : 0);
