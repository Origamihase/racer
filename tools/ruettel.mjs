// Rüttel-Probe: alle Prüfstände noch einmal, mit verschobenem Zufall (tools/lib/ruettel.mjs). Ein Prüfstand, der hier
// durchfällt, ist nur mit Glück grün: Die nächste fremde Änderung, die irgendwo einmal mehr würfelt, macht ihn rot,
// obwohl das Spiel in Ordnung ist (CI-Prüfung vom 08.12.2026: 11 von 25 roten Läufen seit 25.11. waren solche
// Fehlalarme). Läuft jede Nacht in GitHub Actions (.github/workflows/ruettel.yml), kein Pflicht-Check, und in jedem Pull
// Request mit den Prüfständen, die er ändert (ci.yml, Job „Rüttel-Probe der geänderten Prüfstände“).
//   npm run ruettel                 – K = 1, 2 und 3 nacheinander, alle Prüfstände
//   npm run ruettel -- 2            – nur K = 2
//   npm run ruettel -- 1 3 geld     – K = 1 und 3, nur Prüfstände mit „geld“ im Namen (wie npm test -- geld)
//   npm run ruettel -- --geaendert origin/main  – nur, was dieser Zweig seit main ändert (tools/lib/geaendert.mjs):
//                                     K = 1, 2 und 3, danach eine Viertelstunde lang jeder Abschnitt für sich mit
//                                     immer neuen Verschiebungen (tools/lib/abschnitte.mjs)
// Was tun, wenn einer durchfällt: siehe tools/PRUEFEN.md, „Zufall“.
import { spawn } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { HOECHSTENS, verteile, zerlege } from './lib/abschnitte.mjs';
import { betroffenePruefstaende, geaenderteDateien, geaenderteZeilen } from './lib/geaendert.mjs';

const hier = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const nurGeaendert = args.indexOf('--geaendert');
const [, basis] = nurGeaendert < 0 ? [] : args.splice(nurGeaendert, 2);
const ks = args.filter((a) => /^\d+$/.test(a)).map(Number);
const filter = args.filter((a) => !/^\d+$/.test(a));
const K = ks.length ? ks : [1, 2, 3];
if (nurGeaendert >= 0) {
  if (!basis) {
    console.error('--geaendert braucht einen Stand zum Vergleichen, etwa: npm run ruettel -- --geaendert origin/main');
    process.exit(1);
  }
  const geaendert = betroffenePruefstaende(geaenderteDateien(basis));
  console.log(geaendert.length ? `Seit ${basis} neu oder geändert: ${geaendert.join(', ')}` : `Seit ${basis} ist kein Prüfstand neu oder geändert, nichts zu rütteln`);
  if (!geaendert.length) process.exit(0);
  filter.push(...geaendert.map((n) => `=${n}`));
}
// Die Nacht dreht bei jeder Änderung am Spiel neu: Wer in jedem zwanzigsten Lauf Pech hat, fällt mit 1, 2 und 3 nur in
// jedem siebten Pull Request auf, sonst in irgendeiner Nacht danach. Mit --geaendert (ohne eigene K) läuft deshalb danach
// so viele Minuten lang jeder Abschnitt für sich mit immer neuen Verschiebungen ab BIS_HIER, die kurzen hundertmal und
// öfter. (Issue 236, 23.12.2026)
const MINUTEN = Number(process.env.RUETTEL_MINUTEN ?? 15);
const BIS_HIER = 4;
// … aber nicht über diese Minute hinaus: Der Job hat 90 (ci.yml), und was rot war, läuft danach noch einmal ganz
const SCHLUSS = 70;
const vorspann = (datei) => `${process.env.NODE_OPTIONS ?? ''} --import=${pathToFileURL(join(hier, 'lib', datei)).href}`.trim();

const dauer = new Map(); // wie lange ein ganzer Prüfstand zuletzt brauchte (Sekunden)
function runde(k, welche = filter, laut = true) {
  return new Promise((fertig) => {
    const env = { ...process.env, RUETTEL: String(k), NODE_OPTIONS: vorspann('ruettel.mjs') };
    const p = spawn(process.execPath, [join(hier, 'pruefstaende.mjs'), ...welche], { env, stdio: ['ignore', 'pipe', 'inherit'] });
    let aus = '';
    p.stdout.on('data', (d) => {
      aus += d;
      if (laut) process.stdout.write(d);
    });
    p.on('close', (code) => {
      if (!laut && code !== 0) process.stdout.write(aus);
      for (const [, name, s] of aus.matchAll(/^[✓✗] ([\w-]+) \(([\d.]+) s/gm)) dauer.set(name, +s);
      const m = aus.match(/^Durchgefallen: (.*)$/m);
      fertig({ k, ok: code === 0, durch: m ? m[1].split(', ') : code === 0 ? [] : ['(Lauf abgebrochen)'] });
    });
  });
}

const ergebnis = [];
const beginn = performance.now();
async function ruettle(k, welche) {
  console.log(`\n=== Rüttel ${k}: jeder Würfel wirft vorher ${k}× weg ===`);
  const r = await runde(k, welche);
  ergebnis.push(r);
  return r;
}
// Im gemeinsamen Lauf nimmt ruettel.yml jeden Prüfstand schon bei K=1,2,3 mit.
// Die zusätzlichen 15 Minuten je Lauf bleiben, verteilt nach den gemessenen CI-Zeiten.
if (process.env.NUR_ABSCHNITTE === 'true' && nurGeaendert >= 0 && !ks.length) {
  delete process.env.NUR_ABSCHNITTE;
  const { sekunden } = await import('./lib/aufteilung.mjs');
  for (const f of filter) dauer.set(f.slice(1), sekunden(f.slice(1)));
} else {
  for (const k of K) await ruettle(k);
}

/** Ein Prüfstand, jeder Abschnitt für sich, `sekunden` lang (lib/abschnitte.mjs): was rot war und wie oft jeder lief. */
function einzeln(name, sekunden) {
  return new Promise((fertig) => {
    const env = {
      ...process.env, RUETTEL: String(BIS_HIER), RUETTEL_ABSCHNITTE: String(sekunden), NODE_OPTIONS: vorspann('abschnitte.mjs'),
      RUETTEL_GEAENDERT: JSON.stringify(geaenderteZeilen(basis, `tools/${name}-test.mjs`)),
    };
    const p = spawn(process.execPath, [join(hier, `${name}-test.mjs`)], { env, stdio: ['ignore', 'pipe', 'ignore'] });
    // (bleibt einer hängen, gilt, was er bis dahin gefunden hat, und dass er hängen blieb)
    const uhr = setTimeout(() => p.kill('SIGKILL'), (3 * (dauer.get(name) ?? 0) + sekunden + 60) * 1000);
    let aus = '';
    p.stdout.on('data', (d) => (aus += d));
    p.on('close', (code) => {
      clearTimeout(uhr);
      const zeilen = (art) => [...aus.matchAll(new RegExp(`^${art} (.*)\n`, 'gm'))].map((m) => JSON.parse(m[1]));
      const rot = zeilen('rot');
      const [laeufe] = zeilen('fertig');
      // Kam er nicht bis zum Ende, ist auch das ein Fund: eine Ausnahme neben den Abschnitten, ein process.exit mitten in
      // einem oder eine Schleife, die nie aufhört. Wo er war und mit welcher Verschiebung, sagt seine letzte Zeile „jetzt“
      if (!laeufe) rot.unshift({ ...(zeilen('jetzt').at(-1) ?? { k: BIS_HIER, von: 0, bis: 0 }), was: code === null ? 'kommt nicht zum Ende' : `bricht ab (Exit ${code})` });
      fertig({ rot, laeufe: laeufe ?? [] });
    });
  });
}

/** Hat er eigene Abschnitte? citykit-orte1 bis -orte4 holen nur citykit-test.mjs, und das beendet den Lauf selbst. */
function hatAbschnitte(name) {
  try {
    return zerlege(readFileSync(join(hier, `${name}-test.mjs`), 'utf8')).zahl > 0;
  } catch {
    return true; // (lässt er sich nicht lesen, meldet es sein Lauf)
  }
}

/** … und ganz, so oft er bis `ende` noch hineinpasst: So viel Zeit bleibt übrig, wie er außerhalb der Abschnitte braucht. */
async function amStueck(name, ende) {
  let k = BIS_HIER + HOECHSTENS; // (die Verschiebungen davor hatten schon die Abschnitte)
  let gruen = true;
  for (; gruen && k < BIS_HIER + 2 * HOECHSTENS && performance.now() + dauer.get(name) * 1000 <= ende; k++) gruen = (await runde(k, [`=${name}`], false)).ok;
  return { rot: gruen ? [] : [{ k: k - 1, von: 0, bis: 0, was: 'im ganzen Prüfstand' }], mal: k - BIS_HIER - HOECHSTENS };
}

/** Alle geänderten Prüfstände, Abschnitt für Abschnitt. Was rot ist, muss es auch im ganzen Prüfstand sein, sonst zählt es nicht. */
async function abschnitte(rest) {
  const kerne = availableParallelism();
  const { namen, sekunden } = verteile(rest, kerne, dauer);
  if (!namen.length) return;
  console.log(`\n=== Abschnitt für Abschnitt, Verschiebungen ab ${BIS_HIER}, je Prüfstand ${sekunden} s (* geändert): ${namen.join(', ')} ===`);
  /** tu(x) für jedes x, so viele zugleich, wie es Kerne gibt. */
  const zugleich = async (liste, tu) => {
    const offen = [...liste];
    await Promise.all(Array.from({ length: kerne }, async () => {
      while (offen.length) await tu(offen.shift());
    }));
  };
  const fund = [];
  let teile = 0;
  let laeufe = 0;
  // (der längste zuerst)
  await zugleich([...namen].reverse(), async (name) => {
    const ende = performance.now() + (dauer.get(name) + sekunden) * 1000;
    const r = hatAbschnitte(name) ? await einzeln(name, sekunden) : { rot: [], laeufe: [] };
    const ganz = await amStueck(name, ende);
    if (ganz.mal) r.laeufe.push([0, ganz.mal]);
    r.rot.push(...ganz.rot);
    fund.push(...r.rot.map((x) => ({ ...x, name })));
    teile += r.laeufe.length;
    laeufe += r.laeufe.reduce((s, [, n]) => s + n, 0);
    console.log(`${r.laeufe.length ? '·' : '!'} ${name}: ${r.laeufe.map(([z, n, neu]) => `${z ? `Zeile ${z}` : 'im Ganzen'} ${n}×${neu ? '*' : ''}`).join(', ') || 'kein Ergebnis'}${r.rot.length ? `, rot ${r.rot.map((x) => `${x.von ? `Zeile ${x.von}` : 'im Ganzen'} mit ${x.k}`).join(', ')}` : ''}`);
  });
  // je Abschnitt eine Verschiebung im ganzen Prüfstand nachprüfen; ist sie dort grün, noch eine
  const wo = (x) => (x.von ? `Zeile ${x.von} bis ${x.bis}` : 'im Ganzen');
  const bestaetigt = [];
  await zugleich(Map.groupBy(fund, (x) => `${x.name} ${x.von}`).values(), async (gleich) => {
    const [a, b] = gleich;
    const auchGanz = async (x) => x && !(await runde(x.k, [`=${x.name}`], false)).ok;
    if (await auchGanz(a)) bestaetigt.push(a);
    else if (await auchGanz(b)) bestaetigt.push(b);
    else console.log(`${gleich[0].name}, ${wo(gleich[0])}: nur in der Wiederholung rot, im ganzen Prüfstand mit ${gleich.slice(0, 2).map((x) => x.k).join(' und ')} grün, zählt nicht (${gleich[0].was})`);
  });
  for (const x of bestaetigt) {
    ergebnis.push({ k: x.k, ok: false, durch: [x.name] });
    console.log(`${x.name}, ${wo(x)}, Verschiebung ${x.k}: ${x.was}`);
  }
  if (!bestaetigt.length) ergebnis.push({ k: `ab ${BIS_HIER}, ${teile} Abschnitte, ${laeufe} Läufe`, ok: true, durch: [] });
}
if (nurGeaendert >= 0 && !ks.length) await abschnitte(60 * Math.min(MINUTEN, SCHLUSS - (performance.now() - beginn) / 60_000));

const zeilen = ergebnis.map((r) => `| ${r.k} | ${r.ok ? 'alle grün' : r.durch.join(', ')} |`);
const text = ['## Rüttel-Probe', '', '| Verschoben um | Durchgefallen |', '| --- | --- |', ...zeilen, ''].join('\n');
console.log(`\n${text}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
const glueck = [...new Set(ergebnis.flatMap((r) => r.durch))];
if (glueck.length) {
  const msg = `Nur mit Glück grün: ${glueck.join(', ')} – siehe tools/PRUEFEN.md, „Zufall“`;
  console.log(process.env.GITHUB_ACTIONS ? `::error title=Rüttel-Probe::${msg}` : msg);
  process.exitCode = 1; // (nicht process.exit: Es verwirft, was noch nicht im Rohr ist)
}
