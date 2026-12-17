// Messwerkzeug für die KI des Verkehrs (kein Prüfstand: Es misst, die Grenzen stehen in tools/verkehrski-test.mjs).
// Der echte Verkehr der Autobahn fährt ohne Grafik, Mini Adam nach Drehbuch (tools/lib/verkehrslabor.mjs); je Lage
// zählt der Beobachter, was an den Fahrern auffällt.
//
//   node tools/verkehr-mess.mjs [Minuten je Lauf (20)] [--keime=3] [--only=Name] [--json=Datei] [--rempler]
// Zum Abstimmen: die unachtsamen Fahrer (traffic.js UNACHTSAM) überschreiben, z. B. UNACHTSAM='{"wurf":0.08}'.
import { writeFileSync } from 'node:fs';
import { lauf, zusammen } from './lib/verkehrslabor.mjs';
import * as VERKEHR from '../src/world/traffic.js';

// (über den Namensraum gelesen: Am Stand vor der Überarbeitung gibt es UNACHTSAM nicht – das Werkzeug misst auch ihn)
if (process.env.UNACHTSAM && VERKEHR.UNACHTSAM) Object.assign(VERKEHR.UNACHTSAM, JSON.parse(process.env.UNACHTSAM));

const args = process.argv.slice(2);
const MIN = +(args.find((a) => /^\d+(\.\d+)?$/.test(a)) || 20);
const KEIME = +((args.find((a) => a.startsWith('--keime=')) || '').slice(8) || 3);
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const JSON_OUT = (args.find((a) => a.startsWith('--json=')) || '').slice(7);
const REMPLER = args.includes('--rempler');

/** Die Lagen: Name → Optionen für lauf(). */
export const LAGEN = {
  'Tempomat 130, mittlere Spur rechts': { fahrer: { kmh: 130, lane: 2 } },
  'Gemütlich 100, rechte Spur': { fahrer: { kmh: 100, lane: 3 } },
  'Zügig 160, zweite Spur von links': { fahrer: { kmh: 160, lane: 1 } },
  'Bummelt 110 ganz links': { fahrer: { kmh: 110, lane: 0, spuren: [0, 1, 2, 3] }, leftOpen: true },
  'Steht auf der dritten Spur': { fahrer: { kmh: 0, lane: 2 }, schwierig: 0.5 },
  'Steht ganz links': { fahrer: { kmh: 0, lane: 0 }, schwierig: 0.5, leftOpen: true },
  'Steht quer über den beiden rechten Spuren': { fahrer: { kmh: 0, lane: 2.5 }, schwierig: 0.5 },
  'Kilometer machen 220, Spuren 2 bis 4': { fahrer: { kmh: 220, lane: 2, wechselt: true } },
  'Kilometer machen 220, alle Spuren': { fahrer: { kmh: 220, lane: 2, wechselt: true, spuren: [0, 1, 2, 3] }, leftOpen: true },
  'Kilometer machen 220 im Regen': { fahrer: { kmh: 220, lane: 2, wechselt: true }, regen: 1 },
  'Tempomat 130 mit Baustellen': { fahrer: { kmh: 130, lane: 2, wechselt: true, spuren: [2, 3] }, baustelle: { ab: 4000 } },
  'Tempomat 130, Autobahn endet alle 6 km': { fahrer: { kmh: 130, lane: 3 }, ende: 6000 },
};

const f = (v, n = 1) => (Number.isFinite(v) ? v.toFixed(n) : '–');
const SPALTEN = [
  ['Autos', (r) => f(r.autosImMittel, 0)],
  ['Rempler/h', (r) => f(r.rempler)],
  ['davon zieht rüber', (r) => f(((r.remplerArt.npcZiehtRueber || 0) / (r.minuten / 60)))],
  ['knapp eingeschert/h', (r) => f(r.einschererKnapp)],
  ['zieht in ihn/h', (r) => f(r.seitenzug)],
  ['rechts an ihm vorbei/h', (r) => f(r.rechtsAmSpieler)],
  ['Zurücksetzer/100 km', (r) => f(r.ruecksetzer, 2)],
  ['Notbremsung/100 km', (r) => f(r.bremsNot, 2)],
  ['hart gebremst/100 km', (r) => f(r.bremsHart, 2)],
  ['Wechsel/100 km', (r) => f(r.wechsel)],
  ['hin und zurück %', (r) => f(r.pingpongPct)],
  ['… der Achtsamen %', (r) => f(r.pingpongAchtsamPct)],
  ['überholt und zurück %', (r) => f(r.ueberholtPct)],
  ['rechts überholt/100 km', (r) => f(r.rechtsUeberholt, 2)],
  ['schleicht links %', (r) => f(r.hogPct)],
  ['hängt fest %', (r) => f(r.haengtPct, 2)],
  ['dicht auf %', (r) => f(r.dichtPct, 2)],
  ['steht %', (r) => f(r.stehPct, 2)],
  ['steht längstens s', (r) => f(r.stehMax, 0)],
  ['Wand %', (r) => f(r.wandPct)],
  ['Ø km/h Adam', (r) => f(r.spielerKmh, 0)],
  ['ineinander/h', (r) => f(r.ineinander)],
  ['Geister/h', (r) => f(r.geister)],
  ['Gegen: Zurücksetzer/100 km', (r) => f(r.ruecksetzerGegen, 2)],
  ['Gegen: Notbremsung/100 km', (r) => f(r.bremsNotGegen, 2)],
];

function main() {
  const t0 = Date.now();
  const alle = {};
  const zeilen = [];
  for (const [name, o] of Object.entries(LAGEN)) {
    if (ONLY && !name.includes(ONLY)) continue;
    const laeufe = [];
    const protokoll = [];
    for (let k = 1; k <= KEIME; k++) laeufe.push(lauf({ ...o, keim: k, minuten: MIN, protokoll: REMPLER ? protokoll : null }));
    const r = zusammen(laeufe);
    alle[name] = r;
    zeilen.push([name, r]);
    if (REMPLER && protokoll.length) console.log(name + '\n' + protokoll.map((p) => '  ' + JSON.stringify(p)).join('\n'));
  }
  console.log(`\n### Verkehr im Labor (${KEIME} × ${MIN} min je Lage)\n`);
  console.log('| Lage | ' + SPALTEN.map((c) => c[0]).join(' | ') + ' |');
  console.log('|---|' + SPALTEN.map(() => '---:').join('|') + '|');
  for (const [name, r] of zeilen) console.log('| ' + name + ' | ' + SPALTEN.map((c) => c[1](r)).join(' | ') + ' |');
  console.log('\n### Spuren (Anteil der Autos in %, mittleres Tempo in km/h; links → rechts, dann Verzögerungsstreifen)\n');
  for (const [name, r] of zeilen) console.log(`${name}: ${r.spurAnteil.map((a, i) => `${f(a, 0)} % ${f(r.spurKmh[i], 0)}`).join(' · ')} · Blinker vor dem Wechsel ${f(r.blinkMittel, 2)} s (unter 0,7 s: ${f(r.blinkKurzPct, 0)} %) · Elefantenrennen ${f(r.elefantPct)} % der Zeit · Lkw links ${f(r.lkwLinksSek, 0)} s`);
  if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(alle, (k, v) => (k === 'roh' ? undefined : v), 1));
  console.log(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s Rechenzeit, Stand: ${process.env.STAND || 'Arbeitsverzeichnis'})`);
}

if (process.argv[1] && process.argv[1].endsWith('verkehr-mess.mjs')) main();
