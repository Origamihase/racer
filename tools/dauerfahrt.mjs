// Dauerfahrt im Browser (Audit 4, Befund 2): Das gebaute Spiel fährt mit dem Autopilot acht Minuten am Stück,
// die erste Hälfte im Regen, die zweite trocken – so wie ein Stream wirklich läuft, nicht von Halt zu Halt wie die
// Welt-Probe. Anlass: Im Regen warf die Planung der Äcker in jedem Bild einen Fehler, und das Bild stand still
// (scenery.wet war zugleich Wasser-Abfrage und Nässe); keine Prüfung fuhr je im Regen oder länger als ein paar Meter.
//
// Fällt durch, wenn
//   - die Seite einen Fehler wirft oder in die Konsole schreibt, oder ein Schritt der Spielschleife wirft,
//   - das Bild stehen bleibt (der Zähler der gezeichneten Bilder rückt nicht vor),
//   - der Wagen nicht vorankommt oder die Fahrt endet,
//   - Geometrien oder Texturen über die Grenzen der Welt-Probe wachsen.
// Der Wagen ist unzerstörbar (der Autopilot weicht dem Verkehr nicht aus und landete sonst bald in der Werkstatt), und
// der Stream endet nicht mangels Gebot (Game.endless).
//
//   npm run dauerfahrt                       (8 Spielminuten, Keim 7; lokal rund 2, in der CI rund 15 Minuten)
//   npm run dauerfahrt -- --minuten 30 --keim 3
//   npm run dauerfahrt -- --docs ../alt/docs     (einen anderen Stand fahren, etwa vor einer Korrektur)
import { oeffne } from './lib/spielseite.mjs';

const arg = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : d;
};
const argText = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const MINUTEN = arg('minuten', 8);
const KEIM = arg('keim', 7);
const REGEN = 0.7; // Stärke in der ersten Hälfte
const STUECK = 30; // Sekunden Spielzeit je Schritt der Probe
// Bilder je Sekunde Spielzeit: 20, so grob wie die Spielschleife selbst rechnet (main.js frame: höchstens 1/20 s je
// Schritt) – der Rechner der CI baut die Welt rund fünfmal langsamer als ein Laptop
const DT = 1 / 20;
// wie die Welt-Probe (tools/welt-probe.mjs GRENZEN, seit P10 von „Stylized 3D“ am 13.12.2026 620 und 160 statt 700 und
// 180): Über eine lange Fahrt darf nichts darüber hinaus wachsen. Gemessen am 13.12.: bis 518 Geometrien, 132 Texturen
const GRENZEN = { geometrien: 620, texturen: 160 };

const fehler = [];
const s = await oeffne({ keim: KEIM, breite: 480, hoehe: 270, ...(argText('docs') ? { docs: argText('docs') } : {}) });
const t0 = Date.now();
let vorher = await s.ev(() => ({ bild: __MA.renderer.info.render.frame, km: __MA.game.player.s / 1000 }));
const hoch = { geometrien: 0, texturen: 0 };
let km0 = vorher.km;
let regen = null;
for (let i = 0; i < (MINUTEN * 60) / STUECK; i++) {
  const nass = i * STUECK < (MINUTEN * 60) / 2 ? REGEN : 0;
  if (nass !== regen) {
    await s.ev((v) => __MA.rain(v), nass);
    regen = nass;
  }
  const min = ((i + 1) * STUECK) / 60;
  try {
    await s.ev(() => {
      __MA.game.player.maxHits = 1e6;
      // (ein Rempler mit der Polizei Gifhorn wäre sonst die Verhaftung, Game.arrest: Die Probe fährt durch)
      __MA.game.verhaftbar = false;
      // der Stream läuft durch, auch wenn nach einer Ankunft niemand bietet (das würfelt die Stream-Kasse nach der
      // Stimmung – wie bei allen Prüfständen, Game.endless): Die Probe soll fahren, nicht vom Zufall der Gebote abhängen
      __MA.game.endless = true;
    });
    await s.schritt(STUECK, DT);
  } catch (e) {
    fehler.push(`Minute ${min}: ein Schritt warf ${e.message.split('\n')[0].replace(/^page\.evaluate: /, '')}`);
    break;
  }
  const r = await s.ev(() => {
    const ri = __MA.renderer.info;
    return { bild: ri.render.frame, km: __MA.game.player.s / 1000, state: __MA.state, over: __MA.game.over ? __MA.game.over.reason || 'aus' : null, geo: ri.memory.geometries, tex: ri.memory.textures, sec: __MA.trip?.section?.kind };
  });
  hoch.geometrien = Math.max(hoch.geometrien, r.geo);
  hoch.texturen = Math.max(hoch.texturen, r.tex);
  if (r.bild <= vorher.bild) fehler.push(`Minute ${min}: Das Bild steht (${r.bild} gezeichnete Bilder wie zuvor), ${nass ? 'im Regen' : 'trocken'}`);
  if (r.over) {
    fehler.push(`Minute ${min}: Die Fahrt endete (${r.over})`);
    break;
  }
  if (i % 4 === 3) {
    if (r.km - km0 < 0.3) fehler.push(`Minute ${min}: in zwei Minuten nur ${((r.km - km0) * 1000).toFixed(0)} m gefahren (${r.sec})`);
    km0 = r.km;
    console.log(`  Minute ${min}: ${r.km.toFixed(1)} km, ${r.sec}, ${nass ? 'Regen' : 'trocken'}, ${r.geo} Geometrien, ${r.tex} Texturen`);
  }
  vorher = r;
  if (fehler.length > 5) break;
}
if (hoch.geometrien > GRENZEN.geometrien) fehler.push(`bis zu ${hoch.geometrien} Geometrien (Grenze ${GRENZEN.geometrien})`);
if (hoch.texturen > GRENZEN.texturen) fehler.push(`bis zu ${hoch.texturen} Texturen (Grenze ${GRENZEN.texturen})`);
fehler.push(...s.fehler);
await s.zu();

const dauer = Math.round((Date.now() - t0) / 1000);
if (fehler.length) {
  for (const f of fehler) console.log(`FEHLER: ${f}`);
  console.log(`Dauerfahrt: ${fehler.length} Fehler (Keim ${KEIM}, ${dauer} s)`);
  process.exit(1);
}
console.log(`Dauerfahrt grün: ${MINUTEN} Spielminuten (Hälfte im Regen), ${vorher.km.toFixed(1)} km, bis ${hoch.geometrien} Geometrien und ${hoch.texturen} Texturen, Keim ${KEIM}, ${dauer} s`);
