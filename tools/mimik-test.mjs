// Mimik ohne Grafik (src/models/adamMimic.js): Der Kopf folgt seinem Blickziel auf einer kritisch gedämpften Feder –
// gleich, in welchen Zeitschritten die Mimik gerechnet wird. Entstanden aus Code-Audit 8 (16.12.2026, Befund CM-1):
// Die Feder rechnete einen Euler-Schritt, der nur bis dt ≈ 0,09 s stabil war. main.js ruft animate(simT) in der Pause
// nicht auf, simT läuft aber weiter: Nach Esc–Esc (0,1 … 0,5 s) kam ein Schritt über die ganze Pause, und der Kopf schlug
// weit über sein Ziel hinaus (bis an die Klemme in applyFace) und pendelte zurück – in der Facecam und außen zu sehen.
// Geprüft für jede Feder der Mimik (Gier und Nicken des Kopfs), in Lagen mitten in der Bewegung und aus der Ruhe:
// - ein einzelner Schritt mit dt 0,1 … 0,49 s (bis 0,5 s gilt er als Schritt) landet, wo dieselbe Zeit in feinen Schritten landet, und nie jenseits
//   des Ziels, wenn die feine Rechnung es nicht tut;
// - nach einem Zeitsprung über 0,5 s (neue Zeitachse) steht der Kopf am Ziel und schießt in den Bildern danach nicht
//   darüber hinaus;
// - mit 30, 60 und 144 Bildern je Sekunde dieselbe Bahn.
// node tools/mimik-test.mjs
import { Mimic } from '../src/models/adamMimic.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 25) console.error('✗ ' + msg);
}

const FEDERN = ['yaw', 'pitch'];
// Blickziele mit großem Ausschlag nach beiden Seiten, nach oben und unten (GAZE in adamMimic.js)
const ZIELE = ['window', 'side', 'mirror', 'chat', 'road'];

/**
 * Eine Mimik in einer festen Lage: 10 s mit 60 Bildern je Sekunde frei, dann der Blick auf ziel (5 s lang) und noch
 * nach Bilder: 0 = der Kopf beginnt gerade, sich zu drehen, mehr = er ist mitten in der Bewegung. Gibt { m, t }.
 */
function lage(ziel, nach) {
  const m = new Mimic(7);
  let t = 0;
  for (let i = 0; i <= 600; i++) m.update((t = i / 60));
  m.lookAt(ziel, 5, t);
  for (let i = 0; i < nach; i++) {
    t += 1 / 60;
    m.update(t);
  }
  return { m, t };
}
const kopf = (m) => ({ yaw: m.head.yaw, pitch: m.head.pitch });
/** Dieselbe Zeit sek in Schritten von höchstens h (die feine Rechnung). */
function fein(m, t, sek, h = 1 / 600) {
  const n = Math.ceil(sek / h - 1e-9);
  for (let i = 1; i <= n; i++) m.update(t + (sek * i) / n);
  return kopf(m);
}

let federn = 0;
for (const ziel of ZIELE) {
  // das Ziel des Kopfs: dorthin kommt er nach 5 s in feinen Schritten zur Ruhe (Blick und Ziel bleiben so lange)
  const ruhe = (() => {
    const { m, t } = lage(ziel, 0);
    return fein(m, t, 4.5, 1 / 120);
  })();
  for (const nach of [0, 1, 3, 8]) {
    for (const dt of [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.49]) {
      const a = lage(ziel, nach);
      const vorher = kopf(a.m);
      a.m.update(a.t + dt);
      const gross = kopf(a.m);
      const b = lage(ziel, nach);
      const klein = fein(b.m, b.t, dt);
      const wo = `Blick „${ziel}“, ${nach} Bilder nach dem Wechsel, ein Schritt von ${dt.toFixed(2)} s`;
      for (const f of FEDERN) {
        const z = ruhe[f];
        if (Math.abs(vorher[f] - z) < 1e-4) continue;
        federn++;
        ok(Math.abs(gross[f] - klein[f]) < 0.005, `${wo}: ${f} ${gross[f].toFixed(3)}, in feinen Schritten ${klein[f].toFixed(3)} (Ziel ${z.toFixed(3)})`);
        // auf der Seite des Ziels, auf der er war – außer die feine Rechnung schwingt selbst hinüber
        const seite = Math.sign(vorher[f] - z);
        if (Math.sign(klein[f] - z) === seite) ok(Math.sign(gross[f] - z) !== -seite || Math.abs(gross[f] - z) < 1e-6, `${wo}: ${f} schlägt über das Ziel hinaus (${vorher[f].toFixed(3)} → ${gross[f].toFixed(3)}, Ziel ${z.toFixed(3)})`);
      }
    }
    // Zeitsprung über 0,5 s: neue Zeitachse, der Kopf steht am Ziel und bleibt dort (kein Schwung von vorher)
    for (const dt of [0.6, 1, 3]) {
      const a = lage(ziel, nach);
      let t = a.t + dt;
      a.m.update(t);
      const z0 = kopf(a.m);
      let weg = 0;
      for (let i = 0; i < 60; i++) {
        t += 1 / 60;
        a.m.update(t);
        for (const f of FEDERN) weg = Math.max(weg, Math.abs(a.m.head[f] - z0[f]));
      }
      ok(weg < 1e-6, `Blick „${ziel}“, ${nach} Bilder nach dem Wechsel, Zeitsprung ${dt} s: der Kopf steht am Ziel, schwingt danach aber noch ${weg.toFixed(3)} rad`);
    }
  }
}
ok(federn > 100, `nur ${federn} Federlagen geprüft`);

// dieselbe Bahn bei 30, 60 und 144 Bildern je Sekunde (Blick fest, also festes Ziel)
{
  const bahn = (fps) => {
    const { m, t } = lage('window', 2);
    const out = [];
    for (let i = 1; i <= fps * 2; i++) {
      m.update(t + i / fps);
      if (i % (fps / 2) === 0) out.push(kopf(m));
    }
    return out;
  };
  const ref = bahn(600);
  for (const fps of [30, 60, 144]) {
    const b = bahn(fps);
    let d = 0;
    b.forEach((k, i) => FEDERN.forEach((f) => (d = Math.max(d, Math.abs(k[f] - ref[i][f])))));
    ok(d < 0.002, `${fps} Bilder je Sekunde: der Kopf weicht bis ${d.toFixed(4)} rad von der feinen Bahn ab`);
  }
}

console.log(`mimik-test: ${checks - fails}/${checks} Prüfungen bestanden (${federn} Federlagen)`);
if (fails) process.exit(1);
