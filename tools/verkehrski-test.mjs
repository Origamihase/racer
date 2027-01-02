// KI des Verkehrs (der Eigentümer, 16.12.2026: „Überarbeite die KI der NPCs“).
//
// Teil 1 – das Fahrermodell (src/world/fahrer.js) als reine Rechnung: freie Fahrt, Gleichgewicht hinter dem
//   Vordermann, Bremsen vor einem stehenden Hindernis, Gelassenheit beim Einscheren, die Fahrertypen, die Lücke vor
//   Mini Adam.
// Teil 2 – der echte Verkehr der Autobahn ohne Grafik (tools/lib/verkehrslabor.mjs): Mini Adam fährt nach Drehbuch,
//   ein Beobachter zählt von außen. Geprüft wird, was die alte KI nicht konnte (niemand muss notbremsen, kein Pendeln
//   zwischen den Spuren, links ist schneller als rechts, Regen bremst, die Gegenfahrbahn fährt nicht durcheinander
//   hindurch, hinter einem stehenden Mini Adam geht es weiter) und was bleiben soll (die Unachtsamen sind in Mini Adams
//   Nähe die Lebhaften, das Megafon macht die Spur frei).
// Teil 3 – der Gegenverkehr abseits der Autobahn (src/world/xxl/gegenverkehr.js): Er nimmt Kurven gemütlich und
//   fährt an wie ein Auto. Und wer wegen des Spielers steht, bleibt stehen, bis seine Spur frei ist (der Eigentümer,
//   17.12.2026: „Wenn man frontal in den Gegenverkehr kommt, einen Unfall baut und dann rückwärts fährt, kommt der
//   Gegenverkehr sehr schnell hinterher. So kann man nicht wirklich gut ausweichen.“) – fünf gebaute Lagen, jede mit
//   ihrer Gegenprobe (derselbe Gegenverkehr ohne das Warten).
// Teil 4 – gebaute Lagen: jede Regel des Verkehrs einzeln, auf leerer Autobahn mit genau den Wagen, um die es geht
//   (buehne im Labor) – rechts wird nicht überholt, Rechtsfahrgebot, Lkw bleiben rechts, Rücksicht auf den Blinkenden,
//   Schulterblick, Platz machen, früh einordnen, Vortritt in der Schlange, der Weg um ein Hindernis, das zwei Spuren
//   versperrt, das Netz unter dem Seil, der Auffahrschutz, die Vorschau für die Kamera, die Rollen. Dazu, was die
//   zweite unabhängige Durchsicht und der Dauerlauf danach fanden: dicht hinter und neben dem quer stehenden Mini
//   Adam, kein Hin und Her zwischen zwei versperrten Spuren, die Polizei bleibt auf ihrer Spur, der Wunsch bleibt
//   auch im Rollen, frei ist eine Spur nicht für den, der dorthin blinkt, wer auf einen neben sich wartet, hält an,
//   niemand verhakt sich, der Unachtsame lässt Platz zum Bremsen, wer herüberzieht, wird gesehen. Und was auf die
//   Meldung des Eigentümers vom 17.12.2026 folgte („Hier ist gerade ein LKW vom Stand aus nach rechts geslided“ –
//   „Das war beim Einfädeln vor einer Baustelle“): Wer steht, kommt nicht zur Seite; ausgeschert und zurückgezogen
//   wird im Rollen und nur, so weit Platz ist; wer dafür zurücksetzen muss, dem machen die hinter ihm Platz; und in
//   der Baustelle kommt der Nachschub nicht schneller, als dort gefahren wird. Und was die Rüttel-Probe am 22.12.2026
//   fand: Wer mitten im Wechsel umkehrt, dreht erst die Nase, und wer dort festsitzt, dem machen sie auch Platz. Und der
//   Wunsch des Eigentümers vom 23.12.2026: Am Stauende schaltet der letzte Wagen die Warnblinkanlage ein (Teil 2 zählt
//   es im Labor mit). Zu jeder Lage gehört ihre Gegenprobe: dieselbe Lage mit ausgeschalteter Regel – dort muss die
//   Prüfung anschlagen.
//
// Die Grenzen in Teil 2 sind gemessene Zahlen mit Abstand nach beiden Seiten; woher jede kommt, steht an ihr
// (GRENZEN). Gegenprobe: Derselbe Prüfstand läuft auch am Stand vor der Überarbeitung (main 9806ac2, mit diesem
// Prüfstand und dem Labor hineinkopiert) – dort fehlen Teil 1 und Teil 4, und in Teil 2 und 3 fällt durch, was
// „(alt: rot)“ trägt. Was auch am alten Stand hielt (Megafon), hat seine Gegenprobe hier im Prüfstand. „(vor dem
// Zweiten Blick: rot)“ trägt, was am Stand vor der unabhängigen Durchsicht vom 17.12.2026 durchfiel (die Überarbeitung
// stand da schon; die Durchsicht fand, was ihre Prüfungen bis dahin nicht sahen). Die Funde der zweiten Durchsicht
// tragen ihre Gegenprobe im Prüfstand: die Regel, wie sie bis dahin war.
//
//   node tools/verkehrski-test.mjs            – prüfen
//   node tools/verkehrski-test.mjs --zahlen   – dazu jede gemessene Zahl zeigen
//   … --teil=2 --keime=6 --ab=3 --min=20      – nur ein Teil; Teil 2 mit sechs Keimen ab Keim 3, je 20 Spielminuten
import { readFileSync } from 'node:fs';
import { Group } from 'three';
import { lauf, zusammen, buehne, pkwFahrer, lkwFahrer, masse, LaborVerkehr, Fahrer, Beobachter, autobahnEnde, KMH, LANE } from './lib/verkehrslabor.mjs';
import { laneOverlap } from '../src/world/traffic.js';
import { BAU_LEN, bauLeftLogical } from '../src/world/baustelle-plan.js';
import { Gegenverkehr, GEGEN, twoWay, oncomingX } from '../src/world/xxl/gegenverkehr.js';
import { curveTable, curveAt } from '../src/curve.js';
import { Trip, PROFILES, R as rampR } from '../src/game/trip.js';
import { Player, REVERSE } from '../src/game/player.js';
import { RANGIEREN } from '../src/game/steering.js';
import { findPlace } from '../src/map/graph.js';
import { autoTarget } from '../src/world/xxl/plan.js';
import { CAR_TYPES } from '../src/models/vehicles.js';
import { mulberry32 } from '../src/util.js';
import { zufallKeim } from '../src/zufall.js';

const ZAHLEN = process.argv.includes('--zahlen');
const wahl = (name, sonst) => +((process.argv.find((a) => a.startsWith(`--${name}=`)) || '').slice(name.length + 3) || sonst);
const TEIL = wahl('teil', 0);
const KEIME = wahl('keime', 2);
const KEIM0 = wahl('ab', 1);
const MIN = wahl('min', 10);
let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
}
const zeige = (text) => ZAHLEN && console.log('  ' + text);
const f1 = (v, n = 1) => (Number.isFinite(v) ? v.toFixed(n) : String(v));

// (am Stand vor der Überarbeitung gibt es das Fahrermodell nicht: Dann fehlt Teil 1, und der Prüfstand sagt es)
const F = await import('../src/world/fahrer.js').catch(() => null);

// --- Teil 1: das Fahrermodell --------------------------------------------------------------------------------------
if (!TEIL || TEIL === 1) console.log('1. Fahrermodell:');
ok(!!F, 'src/world/fahrer.js fehlt (Stand vor der Überarbeitung): Teil 1 entfällt');
if (F && (!TEIL || TEIL === 1)) {
  const { FAHRER, TYPEN, KOENNEN, fahrerFuer, vmaxVon, freieFahrt, beschleunigung, VOR_SPIELER, vorSpielerFrei, sichtweite } = F;
  const rnd = mulberry32(11);
  // je Fahrzeugart 40 gewürfelte Fahrer (achtsam und unachtsam), mit einem Wunschtempo, das zur Art passt
  const fahrer = [];
  for (const kind of Object.keys(KOENNEN)) {
    for (let i = 0; i < 40; i++) {
      const f = fahrerFuer(kind, rnd, i % 4 === 3);
      const lkw = kind === 'lkw' || kind === 'schwer';
      const v0 = Math.min(lkw ? 89 * KMH : (110 + 95 * rnd()) * KMH, vmaxVon(kind));
      fahrer.push({ kind, f, v0 });
    }
  }

  // freie Fahrt: aus dem Stand mit voller Kraft, beim Wunschtempo keine mehr, dazwischen stetig weniger; wer zu
  // schnell ist, nimmt Gas weg, aber nie stärker als bequem
  {
    let schlecht = 0;
    for (const { f, v0 } of fahrer) {
      if (Math.abs(freieFahrt(f, 0, v0) - f.a) > 1e-9 || Math.abs(freieFahrt(f, v0, v0)) > 1e-9) schlecht++;
      let vor = Infinity;
      for (let v = 0; v <= v0 * 1.5; v += v0 / 40) {
        const a = freieFahrt(f, v, v0);
        if (a > vor + 1e-9 || (v > v0 * 1.001 && (a >= 0 || a < -f.b))) schlecht++;
        vor = a;
      }
    }
    ok(schlecht === 0, `freie Fahrt: ${schlecht} Verstöße (volle Kraft im Stand, null beim Wunschtempo, stetig fallend, darüber höchstens bequem bremsen)`);
  }

  // Gleichgewicht: Mit seinem Abstand (s0 + v · T) hinter einem Gleichschnellen tut der Fahrer nichts; mehr Platz
  // heißt Gas, weniger heißt Bremsen – und mehr Platz bremst nie stärker (stetig in der Lücke)
  {
    let ruhe = 0;
    let richtung = 0;
    let stetig = 0;
    for (const { f, v0 } of fahrer) {
      for (const anteil of [0.3, 0.6, 0.9]) {
        const v = v0 * anteil;
        const s = f.s0 + v * f.T;
        if (Math.abs(beschleunigung(f, v, v0, s, v, 0)) > 1e-9) ruhe++;
        if (!(beschleunigung(f, v, v0, s * 1.5, v, 0) > 0) || !(beschleunigung(f, v, v0, s * 0.7, v, 0) < 0)) richtung++;
        for (const dv of [-5, 0, 5, 15]) {
          let vor = -Infinity;
          for (let gap = 1; gap <= 400; gap += 3) {
            const a = beschleunigung(f, v, v0, gap, Math.max(0, v - dv), 0);
            if (a < vor - 1e-9) stetig++;
            vor = a;
          }
        }
      }
    }
    ok(ruhe === 0 && richtung === 0 && stetig === 0, `Abstandsregler: ${ruhe}× nicht im Gleichgewicht bei s0 + v · T, ${richtung}× falsche Richtung, ${stetig}× bremst mehr Platz stärker`);
  }

  // Ein stehendes Hindernis (Stauende, liegengebliebener Mini Adam): Wer es sieht, sobald es in seiner Sichtweite
  // liegt, hält davor an, ohne Notbremsung (8 m/s², wie der Beobachter des Labors sie zählt) und ohne es zu berühren.
  // sicht: Faktor auf die Sichtweite (für die Gegenprobe).
  const vorStehendem = (sicht = 1) => {
    let hart = 0;
    let beruehrt = 0;
    let schlimmste = 0;
    for (const { f, v0 } of fahrer) {
      let v = v0;
      let gap = sichtweite(v0) * sicht + 200;
      const dt = 1 / 60;
      for (let i = 0; i < 90 * 60 && (v > 0.01 || gap > 30); i++) {
        const sieht = gap < sichtweite(v) * sicht;
        const a = Math.max(-FAHRER.bNot, sieht ? beschleunigung(f, v, v0, gap, 0, 0) : freieFahrt(f, v, v0));
        schlimmste = Math.min(schlimmste, a);
        if (a < -8 && v > 5) hart++;
        v = Math.max(0, v + a * dt);
        gap -= v * dt;
        if (gap <= 0) {
          beruehrt++;
          break;
        }
      }
    }
    return { hart, beruehrt, schlimmste };
  };
  {
    const r = vorStehendem();
    ok(r.hart === 0 && r.beruehrt === 0, `vor einem stehenden Hindernis: ${r.hart} Bilder mit Notbremsung, ${r.beruehrt} Fahrer berühren es (stärkste Bremsung ${f1(-r.schlimmste)} m/s²)`);
    // Gegenprobe: Wer nur halb so weit schaut, muss aus hohem Tempo notbremsen – die Prüfung sieht es
    const g = vorStehendem(0.5);
    ok(g.hart > 0, 'Gegenprobe (halbe Sichtweite): keine Notbremsung erkannt');
    zeige(`stehendes Hindernis: stärkste Bremsung ${f1(-r.schlimmste)} m/s² (mit halber Sichtweite ${f1(-g.schlimmste)} m/s²)`);
  }

  // Gelassenheit: Schert jemand gleich schnell auf einem Drittel des Wunschabstands ein, bremst der Fahrer höchstens
  // bequem (bis zum 17.12.2026 stieg er in die Eisen: Das war die Notbremsung nach jedem Spurwechsel). Ist der
  // Einscherer deutlich langsamer, bremst er dagegen kräftiger als bequem – gelassen heißt nicht blind.
  const einscheren = () => {
    let grob = 0;
    let blind = 0;
    let mindest = 0;
    for (const { f, v0 } of fahrer) {
      const v = v0 * 0.9;
      const s = (f.s0 + v * f.T) / 3;
      const a = beschleunigung(f, v, v0, s, v, 0);
      mindest = Math.min(mindest, a / f.b);
      if (a < -1.1 * f.b) grob++;
      if (!(beschleunigung(f, v, v0, s, v - 8, 0) < -f.b)) blind++;
    }
    return { grob, blind, mindest };
  };
  {
    const r = einscheren();
    ok(r.grob === 0 && r.blind === 0, `Einscherer auf einem Drittel des Abstands: ${r.grob} Fahrer bremsen stärker als bequem (bis ${f1(-r.mindest, 2)} × b), ${r.blind} bremsen vor einem 8 m/s Langsameren nicht kräftig`);
    // Gegenprobe: ohne die Gelassenheit (FAHRER.kuehl 0, das einfache Modell von früher) bremsen alle scharf
    const alt = FAHRER.kuehl;
    FAHRER.kuehl = 0;
    const g = einscheren();
    FAHRER.kuehl = alt;
    ok(g.grob === fahrer.length, `Gegenprobe (ohne Gelassenheit): nur ${g.grob} von ${fahrer.length} Fahrern bremsen scharf`);
    zeige(`Einscherer: höchstens ${f1(-r.mindest, 2)} × bequem (ohne Gelassenheit ${f1(-g.mindest, 1)} ×)`);
  }

  // Fahrertypen: Jeder Typ kommt mit seinem Anteil vor (auf fünf Punkte), Lkw haben ihren eigenen; der Abstand liegt
  // im Bereich des Typs, Unachtsame fahren dichter auf und nehmen keine Rücksicht; kein Fahrzeug kann mehr, als es kann
  {
    const r2 = mulberry32(3);
    const n = 6000;
    const zahl = {};
    let ausser = 0;
    for (let i = 0; i < n; i++) {
      const f = fahrerFuer('kompakt', r2, false);
      zahl[f.art] = (zahl[f.art] || 0) + 1;
      const Y = TYPEN[f.art];
      if (!Y || f.T < Y.T[0] - 1e-9 || f.T > Y.T[1] + 1e-9 || f.a < KOENNEN.kompakt.a * 0.9 - 1e-9 || f.a > KOENNEN.kompakt.a * 1.1 + 1e-9) ausser++;
    }
    const summe = Object.values(TYPEN).reduce((s, y) => s + y.anteil, 0);
    const daneben = Object.entries(TYPEN).filter(([k, y]) => Math.abs((100 * (zahl[k] || 0)) / n - (100 * y.anteil) / summe) > 5).map(([k]) => k);
    ok(daneben.length === 0 && ausser === 0, `Fahrertypen: Anteil daneben bei ${daneben.join(', ') || 'keinem'}, ${ausser} Fahrer außerhalb der Werte ihres Typs`);
    let lkw = 0;
    let los = 0;
    for (let i = 0; i < 500; i++) {
      if (fahrerFuer(i % 2 ? 'lkw' : 'schwer', r2).art !== 'lkw') lkw++;
      const u = fahrerFuer('limo', r2, true);
      if (!(u.careless && u.hoef === 0 && u.T >= 0.6 && u.T <= Math.max(0.6, TYPEN[u.art].T[1] - 0.4) + 1e-9)) los++;
    }
    ok(lkw === 0 && los === 0, `Fahrertypen: ${lkw} Lkw mit Pkw-Fahrer, ${los} Unachtsame ohne ihre Eigenheiten`);
    ok(vmaxVon('wohnmobil') < 130 * KMH && vmaxVon('transporter') < 170 * KMH && vmaxVon('sport') === Infinity, 'Höchsttempo: Wohnmobil oder Transporter zu schnell');
  }

  // Die Lücke vor Mini Adam: Mit der kleinsten Lücke, die ein Fahrer noch nimmt, kommt Mini Adam nach dem Einscheren
  // mit der Bremsung aus, mit der der Fahrer gerechnet hat, und nie näher als dessen Mindestabstand. Ein Eiliger
  // nimmt eine kleinere Lücke als ein Rücksichtsvoller, ein Unachtsamer eine noch kleinere.
  {
    let eng = 0;
    let ordnung = 0;
    const kleinste = (cl, vP, weise) => {
      let lo = 0;
      let hi = 2000;
      for (let i = 0; i < 50; i++) {
        const m = (lo + hi) / 2;
        if (vorSpielerFrei(m, cl, vP, weise)) hi = m;
        else lo = m;
      }
      return hi;
    };
    for (const vP of [25, 36, 50, 64]) {
      for (const cl of [0, 3, 8, 15, 28]) {
        const g = { normal: kleinste(cl, vP, 'normal'), eng: kleinste(cl, vP, 'eng'), schlampig: kleinste(cl, vP, 'schlampig') };
        if (!(g.normal >= g.eng - 1e-6 && g.eng >= g.schlampig - 1e-6)) ordnung++;
        for (const weise of ['normal', 'eng']) {
          const R = VOR_SPIELER[weise];
          // Mini Adam fährt weiter, bis der andere drüben ist (dauer), dann bremst er mit brems, bis beide gleich schnell sind
          const rest = g[weise] - cl * R.dauer - (cl * cl) / (2 * R.brems);
          if (rest < Math.max(R.fuss, vP * R.zeit) - 1e-3) eng++;
        }
      }
    }
    ok(eng === 0 && ordnung === 0, `Lücke vor Mini Adam: ${eng}× zu knapp für die erwartete Bremsung, ${ordnung}× nimmt der Rücksichtsvolle die kleinere Lücke`);
  }
}

// --- Teil 2: der Verkehr im Labor ------------------------------------------------------------------------------------
/**
 * Die Grenzen. Gemessen am 17.12.2026 mit diesem Prüfstand (`--teil=2 --zahlen`), jeweils die Spanne über neun Läufe,
 * wie er von selbst läuft (je zwei Keime, `--ab=1` bis `--ab=17`): „neu“ am Stand dieses Prüfstands (zuletzt am
 * 18.12.2026, seit zur Seite nur kommt, wer rollt, und die Baustelle des Labors so weit voraus beginnt wie im Spiel),
 * „alt“ am Stand vor der Überarbeitung (main 9806ac2), „davor“ am Stand vor dem Zweiten Blick. Jede Grenze liegt
 * zwischen den Spannen, mit Abstand nach beiden Seiten – die Rüttel-Probe verschiebt die Zufallsströme, dann fährt
 * ein anderer Verkehr.
 */
const GRENZEN = {
  // Notbremsungen (stärker als 8 m/s² aus über 18 km/h) je 100 Auto-Kilometer, je Lage. Neu 0 bis 2,1; alt 23 bis 82.
  notbremsung: 10,
  // Anteil der Spurwechsel achtsamer Fahrer, die binnen 8 s wieder zurückführen, ohne dass überholt wurde (%), je
  // Lage. Neu 2,5 bis 10,1; alt 17,9 bis 29,1. Die Unachtsamen zählen hier nicht mit: Sie wechseln in Mini Adams Nähe
  // nach Laune, und die nächste Laune führt oft gleich zurück (UNACHTSAM in traffic.js) – das ist ihre Rolle im Spiel,
  // und wie lebhaft sie sind, prüft „lebhaft“ unten. Mit ihnen gezählt lag die Lage „zuegig“ (höchste Schwierigkeit,
  // jeder vierte Fahrer unachtsam) in einem der neun Läufe bei 20,3 % und damit über der Grenze, die bis dahin für
  // alle zusammen galt (19); alle Fahrer zusammen: neu 3,2 bis 20,3, alt 22 bis 42.
  pendeln: 14,
  // So oft versetzt der Verkehr in allen Lagen zusammen (200 Spielminuten, rund 9000 Auto-Kilometer) einen Wagen,
  // weil er sonst in einem anderen gesteckt hätte (sein Netz unter dem Seil). Neu 0 bis 1 (davor 0 bis 4); alt 129
  // bis 185 – dort hielt das Netz die Wagen auseinander, nicht der Abstandsregler.
  ruecksetzer: 20,
  // Nach dem Netz darf kein Wagen in einem anderen stecken (mehr als 20 cm quer und 30 cm längs überdeckt).
  // Anders als beim Versetzen oben ist schon ein Paar ein Fehler. 0 in allen 13 Läufen mit Verschiebung 0 bis 12,
  // früher 0 bis 9. Die Gegenprobe ist die gebaute Lage auf der Rampe (unten).
  ineinander: 0,
  // So lange steht ein Wagen höchstens am Stück (s), je Lage. Ein Verkehr, der sich festgefahren hat, steht bis zum
  // Ende des Laufs (600 s): Nur das sieht diese Grenze. Neu höchstens 44. Wo sich der Verkehr vor dem Zweiten Blick
  // festfuhr, gilt darunter eine eigene Grenze (stehenLinks, stehenQuer).
  stehen: 300,
  // Mini Adam steht ganz links: So lange steht hinter ihm höchstens einer (s). Neu 10 bis 44; davor 126 bis 305 – wer
  // hinter ihm stand, durfte rechts nicht an ihm vorbei.
  stehenLinks: 80,
  // Mini Adam steht quer über den beiden rechten Spuren: So lange steht hinter ihm höchstens einer (s). Neu im Mittel
  // 99, der längste von 237 Läufen 248 (22.12.2026, Rüttel-Verschiebungen 0 bis 19): Wer rechts steht, wartet mitunter
  // zwei- oder dreimal, weil vor ihm noch einer hinauswill; über 180 kamen sechs Läufe. Davor 556 bis 588 (die Lkw
  // durften nicht um ihn herum, und mit ihnen stand, wer zwischen ihnen war); in der Gegenprobe unten (Lkw dürfen nie
  // nach links, ein Keim) 558 bis 588. Und zweimal verkeilte sich die Schlange, bis das Labor zu Ende war: in der
  // ersten Fassung dieser Nachbesserung in einem von neun Läufen (573: Ein Sattelzug stand zu dicht hinter Mini Adam
  // und konnte nicht zurücksetzen, weil hinter ihm immer einer stand) und bis zum 22.12.2026 in drei von rund hundert
  // (365, 463, 588: Einer hing mitten im Wechsel schräg am Heck seines Vordermanns). Beide sind in Teil 4 gebaut: „Wer
  // zurücksetzen muss, dem machen die hinter ihm Platz“ und „Wer mitten im Wechsel festsitzt“.
  stehenQuer: 330,
  // Mini Adam bummelt mit 60 km/h ganz links: So lange hängt höchstens einer hinter ihm, der schneller will (s; auf
  // seiner Spur, näher als 60 m). Neu 0 bis 6,6; davor 45 bis 128, alt 43 bis 82.
  bummelt: 25,
  // Jede Spur ist im Mittel um mindestens so viel schneller als die rechts daneben (km/h; Lage „tempomat“). Neu 10,0
  // bis 15,5; alt −1,1 bis 3,0 – die beiden linken Spuren fuhren gleich schnell.
  spuren: 5.5,
  // Wer 160 km/h und mehr fahren möchte, fährt im Mittel mindestens so schnell (km/h; Mittel der Lagen „tempomat“ und
  // „kilometer“). Neu 166 bis 170; alt 144 bis 149 – dort fuhren alle vier Spuren fast gleich schnell. Davor 159 bis
  // 165 im Mittel, einzelne Läufe aber bis hinab zu 144: Mittelspur-Schleicher blieben für immer ganz links (Teil 4).
  schnelle: 156,
  // Regen: Die Schnellen sind im Mittel um mindestens so viel langsamer als trocken (Anteil). Neu 10 bis 16 %; alt 0 %.
  regen: 0.04,
  // Regen: Kein Pkw fährt schneller als dieser Anteil seines Wunschtempos (FAHRER.nass.tempo nimmt 14 % weg). Neu 86
  // bis 88 %; alt 100 %.
  regenWunsch: 0.9,
  // Wohnmobile fahren höchstens so schnell (km/h; KOENNEN.wohnmobil.vmax 118). Neu 117 bis 118; alt 210 bis 214.
  wohnmobil: 130,
  // In Mini Adams Nähe wechseln Unachtsame mindestens so viel öfter die Spur als Achtsame (Faktor). Neu 4,0 bis 4,9;
  // alt 2,0 bis 2,4 – dort wechselten auch die Achtsamen dreimal je Minute.
  lebhaft: 3,
  // Zur Seite nur, so weit einer rollt (der Eigentümer, 17.12.2026: „Hier ist gerade ein LKW vom Stand aus nach rechts
  // geslided“ – „Das war beim Einfädeln vor einer Baustelle“). Die Grenzen dazu, je Lage; „neu“ über die Keime 1 bis
  // 18, „bisher“ heißt hier: derselbe Verkehr mit der Regel bis zu diesem Tag (ein Keim je Lage, die Zeichnung über
  // 18; als Gegenprobe gebaut in Teil 4, „Wer steht, kommt nicht zur Seite“).
  // So viele Meter kommt ein Wagen weiter zur Seite, als er rollt – auch im Stand. Neu 0, und zwar genau: Die
  // Querfahrt hängt am gerollten Weg. Bisher 10,6 in der Lage „quer“ und 0,07 in „steht“.
  gleitet: 0.01,
  // So viele Grad dreht sich ein Wagen, ohne zu rollen. Neu 0 (er dreht sich je Meter, den er rollt: AUS.dreh in
  // traffic.js); bisher, mit der Zeichnung bis zu diesem Tag, 71 in der Lage „quer“.
  drehtImStand: 0.1,
  // So viele Meter rutscht ein Wagen am Stück quer zu seiner Nase (solange sie mehr als 3° neben dem Weg liegt, den
  // er rollt: SCHIEF im Labor). Ganz ohne geht es nicht: Wer im Kriechen hinauszieht und auf einen neben sich warten
  // muss, kommt von da an nicht weiter zur Seite, rollt aber noch aus (warteBremse in traffic.js: aus 3 m/s einen
  // Meter), und seine Nase dreht erst mit jedem Meter zurück (AUS.dreh) – gerechnet höchstens 0,42 m (ein Pkw auf dem
  // steilsten Stück seines Wegs, 38°; der Sattelzug 0,20 m). Neu 0 bis 0,35 („quer“, 237 Läufe; „steht“ bis 0,02, sonst
  // überall 0); mit der Zeichnung bis zu diesem Tag 2,5 bis 4,3 in den Lagen „steht“, „links“ und „quer“ – überall, wo
  // ein Pkw im Kriechen die Spur wechselt (sein Weg bis zu 38°, gezeichnet höchstens 8°). Dieselbe Rechnung gilt seit
  // dem 22.12.2026 auch für einen, der umkehrt oder nach dem Warten weiterzieht: Bis dahin knickte sein Weg in einem
  // Bild, und er rutschte bis zu 0,72 m (nachDerNase in traffic.js, gebaut in Teil 4: „Wer umkehrt, dreht erst die
  // Nase“).
  rutscht: 0.5,
  // Der größte Winkel (Grad) zwischen der Richtung, in der ein Wagen gezeichnet ist, und dem Weg, den er rollt – nur
  // für die gebauten Lagen in Teil 4, in denen keiner auf einen neben sich wartet: Dort zeigt jeder, wohin er rollt
  // (gemessen höchstens 0,1°; 3° wie SCHIEF im Labor, ab da zählt es als Rutschen). Im Labor ist es der Winkel, mit
  // dem das Rutschen oben beginnt: bis zu 36°.
  gierFehler: 3,
  // Auf so vielen eigenen Längen wechselt einer mindestens die Spur (der Weg, den er rollt, während er zur Seite
  // kommt). Neu 1,45 bis 11,2 – 1,45 ist der Sattelzug im Kriechen (AUS.laengen in traffic.js: 23,9 m), und zwar
  // genau; bisher 0,55 („quer“), 0,83 („steht“) und 1,31 („ende“).
  wechselWeg: 1.44,
  // Stauende (der Eigentümer, 23.12.2026: „Wenn es auf der Autobahn wegen eines Staus zum absoluten Stillstand kommt,
  // sollte der letzte Wagen die Warnblinkanlage einschalten“): So viele Sekunden steht der letzte Wagen einer Schlange
  // ohne Warnblinker, je Lage. (Null muss es nicht ganz sein: Rollt hinter ihm schon der Nächste heran und zeigt dabei,
  // wohin er muss, warnt für den Augenblick keiner von beiden.) Neu 0,0 in jeder Lage, mit verschobenem Zufall (RUETTEL
  // 1 bis 3) einmal 1,6 s („ende“); bis dahin die ganze Zeit, 1.936 von 1.937 s („ende“ allein 16).
  stauDunkel: 6,
  // Mitten in der Schlange: so viele Sekunden warnt einer noch, dessen Hintermann schon länger als 3,5 s da ist, und so
  // oft schaltet dort einer den Warnblinker ein, je Lage. Neu 0,0 s und höchstens 4-mal, mit verschobenem Zufall
  // (RUETTEL 1 bis 3) 5,6 s und 7-mal; zählt hinter einem nur, wer schon steht oder kriecht (die erste Fassung), sind es
  // hinter dem quer stehenden Mini Adam in jedem der beiden Keime 46 bis 115 s und 31- bis 48-mal.
  stauMitte: 20,
  stauMitteAn: 20,
};

// Nur die Messung zählt. In der Fehlermeldung steht der Wert auch, wenn der Vergleich entfällt.
// Bei --teil laufen nur einzelne Lagen, z. B. gierFehler ausschließlich in Teil 4.
const ungemessen = new Set(Object.keys(GRENZEN));
function grenze(name) {
  ungemessen.delete(name);
  return GRENZEN[name];
}

const LAGEN = {
  tempomat: { fahrer: { kmh: 130, lane: 2 } },
  zuegig: { fahrer: { kmh: 160, lane: 1 }, schwierig: 1 },
  kilometer: { fahrer: { kmh: 220, lane: 2, wechselt: true } },
  regen: { fahrer: { kmh: 220, lane: 2, wechselt: true }, regen: 1 },
  steht: { fahrer: { kmh: 0, lane: 2 }, schwierig: 0.5 },
  // (ganz links, wo sonst niemand halten würde, und quer über den beiden rechten Spuren – lane 2,5: zwischen ihnen)
  links: { fahrer: { kmh: 0, lane: 0 }, schwierig: 0.5, leftOpen: true },
  quer: { fahrer: { kmh: 0, lane: 2.5 }, schwierig: 0.5 },
  bummelt: { fahrer: { kmh: 60, lane: 0, spuren: [0, 1, 2, 3] }, leftOpen: true },
  baustelle: { fahrer: { kmh: 130, lane: 2, wechselt: true, spuren: [2, 3] }, baustelle: { ab: 4000 } },
  ende: { fahrer: { kmh: 130, lane: 3 }, ende: 6000 },
};

/**
 * Zähler je Bild, die der Beobachter nicht führt: Schnelle, Wohnmobile, Tempo am Wunschtempo, Wechsel in Mini Adams
 * Nähe, und wie lange einer hinter Mini Adam hängt, der schneller will (haengt: längste Dauer in s, haenger: wie viele).
 */
function mitzaehlen() {
  const z = { schnellZeit: 0, schnellWeg: 0, wohnmobil: 0, amWunsch: 0, haengt: 0, haenger: 0, nah: { true: { zeit: 0, wechsel: 0, blink: 0 }, false: { zeit: 0, wechsel: 0, blink: 0 } } };
  const gesehen = new WeakSet();
  const seit = new WeakMap();
  const hinterIhm = new WeakMap();
  const dt = 1 / 60;
  const jeBild = (tr, P) => {
    for (const c of tr.cars) {
      // hinter Mini Adam auf dessen Spur, näher als 60 m, und will mindestens 18 km/h schneller fahren als der
      const zurueck = P.s - c.s;
      if (Math.abs(c.x - P.x) < 1 && !c.change && zurueck > 0 && zurueck < 60 && c.v0 > P.speed + 5) {
        const h = (hinterIhm.get(c) || 0) + dt;
        if (h === dt) z.haenger++;
        hinterIhm.set(c, h);
        z.haengt = Math.max(z.haengt, h);
      } else hinterIhm.delete(c);
      if (c.behavior !== 'normal') continue;
      if (c.v0 >= 160 * KMH) {
        z.schnellZeit += dt;
        z.schnellWeg += c.speed * dt;
      }
      // (nach den ersten zehn Sekunden eines Wagens: So lange darf er sein Tempo vom Einsetzen noch abbauen)
      const alter = (seit.get(c) || 0) + dt;
      seit.set(c, alter);
      if (alter > 10 && c.v0 > 0 && c.kind !== 'lkw' && c.kind !== 'schwer') z.amWunsch = Math.max(z.amWunsch, c.speed / c.v0);
      if (c.kind === 'wohnmobil') z.wohnmobil = Math.max(z.wohnmobil, c.speed / KMH);
      const d = c.s - P.s;
      if (d < -25 || d > 200 || c.lane > 3) continue;
      const q = z.nah[!!c.careless];
      q.zeit += dt;
      if (c.change && !gesehen.has(c.change)) {
        gesehen.add(c.change);
        q.wechsel++;
        q.blink += c.change.delay;
      }
    }
  };
  return { z, jeBild };
}

function teil2() {
  console.log('2. Verkehr der Autobahn im Labor:');
  const erg = {};
  for (const [name, o] of Object.entries(LAGEN)) {
    const laeufe = [];
    const zaehler = [];
    for (let k = KEIM0; k < KEIM0 + KEIME; k++) {
      const m = mitzaehlen();
      laeufe.push(lauf({ ...o, keim: k, minuten: MIN, jeBild: m.jeBild }));
      zaehler.push(m.z);
    }
    const r = zusammen(laeufe);
    r.z = zaehler;
    erg[name] = r;
    zeige(`${name}: Notbremsung ${f1(r.bremsNot, 2)}/100 km · zurückgesetzt ${f1(r.ruecksetzer ?? NaN, 2)}/100 km · pendelt ${f1(r.pingpongPct)} % (Achtsame ${f1(r.pingpongAchtsamPct)} %) · Geister ${f1(r.geister)}/h · steht längstens ${f1(r.stehMax, 0)} s · Lkw links ${f1(r.lkwLinksSek ?? NaN, 0)} s · Rempler ${f1(r.rempler)}/h (zurückgesetzt hinter ihm ${f1(r.ruecksetzerSpieler)}/h) · knapp eingeschert ${f1(r.einschererKnapp)}/h (Unachtsame ${f1(r.einschererKnappSchlampig)}) · zieht in ihn ${f1(r.seitenzug)}/h (Unachtsame ${f1(r.seitenzugSchlampig ?? NaN)}) · Spuren ${r.spurKmh.slice(0, 4).map((v) => f1(v, 0)).join('/')} km/h`);
  }
  const alle = Object.entries(erg);
  const summe = (z, f) => z.reduce((s, q) => s + f(q), 0);

  // #541, Lauf 71: In „regen“, Keim 1, wollte ein Unachtsamer bei 371,45 s vor Mini Adam
  // von Spur 2 auf 1. Frei waren 30,29 m, mit Serienbremse braucht er 42,15 m. Ohne
  // diesen Wechsel 7 starke und 0 Notbremsungen statt 13 und 5. Über die 20 Fahrten
  // 111 und 7 statt 117 und 12. Die Grenzen je 100 Auto-Kilometer bleiben unverändert.
  // niemand muss notbremsen (alt: rot)
  for (const [name, r] of alle) ok(r.bremsNot <= grenze('notbremsung'), `${name}: ${f1(r.bremsNot, 2)} Notbremsungen je 100 Auto-Kilometer (Grenze ${GRENZEN.notbremsung})`);
  // und niemand muss versetzt werden, weil er sonst in einem anderen steckte: Den Abstand hält der Fahrer, nicht das
  // Netz (alt: rot)
  {
    const n = alle.reduce((q, [, r]) => q + r.roh.ruecksetzer, 0);
    const km = alle.reduce((q, [, r]) => q + r.roh.autoKm, 0);
    zeige(`in unserer Richtung versetzte der Verkehr ${n}-mal einen Wagen (${f1(km, 0)} Auto-Kilometer): ${alle.filter(([, r]) => r.roh.ruecksetzer).map(([name, r]) => `${name} ${r.roh.ruecksetzer}`).join(', ') || 'nirgends'}`);
    ok(n <= grenze('ruecksetzer'), `Der Verkehr musste ${n}-mal einen Wagen versetzen, weil er sonst in einem anderen gesteckt hätte (Grenze ${GRENZEN.ruecksetzer}): ${alle.filter(([, r]) => r.roh.ruecksetzer).map(([name, r]) => `${name} ${r.roh.ruecksetzer}`).join(', ')}`);
  }
  // kein Pendeln zwischen den Spuren (alt: rot)
  for (const [name, r] of alle) ok(r.pingpongAchtsamPct <= grenze('pendeln'), `${name}: ${f1(r.pingpongAchtsamPct)} % der Spurwechsel achtsamer Fahrer führen gleich wieder zurück (Grenze ${GRENZEN.pendeln} %)`);
  // die Gegenfahrbahn fährt nicht durcheinander hindurch (alt: rot)
  for (const [name, r] of alle) ok(r.roh.geister === 0, `${name}: auf der Gegenfahrbahn steckten ${r.roh.geister}-mal zwei Wagen ineinander`);
  // und in unserer Richtung auch nicht
  {
    const n = alle.reduce((q, [, r]) => q + r.roh.ineinander, 0);
    zeige(`in unserer Richtung steckten ${n}-mal zwei Wagen ineinander`);
    ok(n <= grenze('ineinander'), `in unserer Richtung steckten ${n}-mal zwei Wagen ineinander (Grenze ${GRENZEN.ineinander}): ${alle.filter(([, r]) => r.roh.ineinander).map(([name, r]) => `${name} ${r.roh.ineinander}`).join(', ')}`);
  }
  // Ein Fahrer wartet blinkend auf eine Lücke, zieht dann manchmal zur anderen Seite.
  // Nur der durchgehende Blinker zur Zielspur zählt (verkehr-mess, Grenze 0,7 s).
  for (const [wunsch, delay] of [[1, 18], [3, 18], [3, 34], [3, 35], [3, 36]]) {
    const B = buehne();
    const c = B.auto(1000, 2, 85, { bleibt: true });
    const beob = new Beobachter();
    // Gegenprobe mit der alten Uhr. Sie lief beim direkten Richtungswechsel weiter.
    let seit = null;
    let alt = 0;
    const bild = (t, ev) => {
      const an = Math.abs(c.v.blinkDir) === 1;
      if (an && seit === null) seit = t;
      if (!an && !c.change) seit = null;
      if (!beob.m.blinkN && seit !== null) alt = t - seit;
      beob.bild(B.tr, B.P, 1 / 60, t + 150, ev);
    };
    B.spiele(0.5, bild);
    c.will = wunsch;
    B.spiele(1, bild);
    // Bei dieser Dauer ist die erste Querbewegung über 5 cm sieben Bilder nach dem Vorlauf.
    B.wechsle(c, 1, { blinken: delay / 60, dauer: 2, fest: true });
    B.spiele(1, bild);
    const m = beob.m;
    const bilder = delay + 7 + (wunsch === 1 ? 60 : 0);
    ok(m.blinkN === 1 && Math.abs(60 * m.blinkSumme - bilder) < 1e-6 && m.blinkKurz === (bilder < 42 ? 1 : 0), `Blinkzeit vor dem Wechsel nach links (Wunsch ${wunsch}): ${f1(m.blinkSumme, 3)} s für ${bilder} Bilder, ${m.blinkKurz} von ${m.blinkN} kurz`);
    if (wunsch === 3 && delay === 18) ok(Math.abs(alt - m.blinkSumme - 1) < 1e-6, `Gegenprobe, eine Sekunde rechts vor dem Wechsel nach links: ${f1(alt, 3)} s statt ${f1(m.blinkSumme, 3)} s`);
  }
  // die Rampe am Ende der Autobahn, als gebaute Lage: ein Lkw mit 40 km/h kurz hinter der Gabelung, 100 m dahinter ein
  // Pkw mit 80. Er bleibt hinter ihm (alt: rot – hinter der Gabelung trug x den Versatz der Rampe, der mit jedem Meter
  // wächst: Für den Blick voraus fuhren die beiden auf verschiedenen Spuren, und der Pkw fuhr durch den Lkw. Seit dem
  // 24.12.2026 liegt x dort im Straßenprofil unserer Straße, traffic.js hinaus).
  {
    const rampe = (Verkehr) => {
      zufallKeim(1);
      const tr = new Verkehr({ add() {} }, { emit() {} });
      tr.reset();
      const fs = 5000;
      tr.end = autobahnEnde(fs);
      // (Mini Adam fährt woanders: kein Nachschub, niemand sonst auf der Rampe)
      tr.passive = true;
      const P = new Fahrer({ kmh: 0, lane: 1, s: fs - 400 });
      const lkw = tr.spawn(fs + 40, 4, { kind: 'lkw', speed: 40 * KMH, careless: false });
      const pkw = tr.spawn(fs - 60, 4, { kind: 'kombi', speed: 80 * KMH, careless: false });
      const B = new Beobachter();
      const env = { difficulty: 0, leftOpen: false, rain: 0 };
      let eng = Infinity;
      for (let i = 1; i <= 25 * 60; i++) {
        const ev = tr.update(1 / 60, i / 60, P, env);
        B.bild(tr, P, 1 / 60, i / 60, ev, {});
        eng = Math.min(eng, lkw.s - pkw.s - (lkw.len + pkw.len) / 2);
      }
      return { eng, kmh: pkw.speed / KMH, lkw: lkw.speed / KMH, ineinander: B.m.ineinander };
    };
    const r = rampe(LaborVerkehr);
    zeige(`Rampe am Ende: Der Pkw kommt dem Lkw auf ${f1(r.eng)} m nah und fährt am Ende ${f1(r.kmh, 0)} km/h (der Lkw ${f1(r.lkw, 0)})`);
    ok(r.eng > 0.5 && r.ineinander === 0 && r.kmh < r.lkw + 5, `Rampe am Ende der Autobahn: Der Pkw hinter dem Lkw kam ihm auf ${f1(r.eng)} m nah, fuhr am Ende ${f1(r.kmh, 0)} km/h (der Lkw ${f1(r.lkw, 0)}), ineinander ${r.ineinander}-mal`);
    // Gegenprobe: Steckt der Versatz der Rampe wie früher in x, fährt der Pkw durch den Lkw, und der Beobachter zählt es
    if (F) {
      class OhneRampe extends LaborVerkehr {
        lenken(c) {
          c.x = LANE(4) + rampR(c.s - this.end.fs);
        }
      }
      const g = rampe(OhneRampe);
      ok(g.eng < 0 && g.ineinander > 0, `Gegenprobe (Versatz der Rampe in x): Der Pkw blieb ${f1(g.eng)} m hinter dem Lkw, ineinander ${g.ineinander}-mal – die Prüfung oben sieht das Durchfahren nicht`);
    }
  }
  // nichts fährt sich fest (für „quer“ gilt unten seine eigene Grenze)
  for (const [name, r] of alle) if (r !== erg.quer) ok(r.stehMax <= grenze('stehen'), `${name}: Ein Wagen stand ${f1(r.stehMax, 0)} s am Stück (Grenze ${GRENZEN.stehen} s)`);
  // auch nicht hinter Mini Adam, wo er sonst nie steht: ganz links kommen alle rechts an ihm vorbei (vor dem Zweiten
  // Blick: rot), und es rumst nicht
  {
    const r = erg.links;
    ok(r.stehMax <= grenze('stehenLinks'), `Mini Adam steht ganz links: Hinter ihm stand einer ${f1(r.stehMax, 0)} s am Stück (Grenze ${GRENZEN.stehenLinks} s)`);
    ok(r.roh.rempler === 0 && r.roh.ruecksetzerSpieler === 0, `Mini Adam steht ganz links: ${r.roh.rempler} Rempler, ${r.roh.ruecksetzerSpieler}-mal wurde ein Wagen hinter ihm zurückgesetzt`);
  }
  // und quer über den beiden rechten Spuren löst sich die Schlange auf: Wer vorn steht, blinkt, die Spur daneben
  // lässt ihn hinein, die Lkw dürfen um ihn herum (vor dem Zweiten Blick: rot)
  {
    const r = erg.quer;
    ok(r.stehMax <= grenze('stehenQuer'), `Mini Adam steht quer über zwei Spuren: Hinter ihm stand einer ${f1(r.stehMax, 0)} s am Stück (Grenze ${GRENZEN.stehenQuer} s)`);
    ok(r.roh.rempler === 0 && r.roh.ruecksetzerSpieler === 0, `Mini Adam steht quer über zwei Spuren: ${r.roh.rempler} Rempler, ${r.roh.ruecksetzerSpieler}-mal wurde ein Wagen hinter ihm zurückgesetzt`);
    // Gegenprobe: Dürfen die Lkw nicht um ihn herum, steht einer bis zum Ende des Laufs. (Die übrigen Regeln dieser
    // Lage – der Wunsch bleibt, Vortritt, die Spur daneben richtig bewerten, und seit dem 17.12.2026 auch „die Spur
    // daneben ist auch zu“, auchZu – haben ihre gebaute Lage in Teil 4: Im Labor löst sich die Schlange inzwischen
    // auch ohne auchZu, siehe dort „Dicht hinter dem quer stehenden Mini Adam“.)
    if (F) {
      const OHNE = {
        'Lkw dürfen nie nach links': class extends LaborVerkehr {
          linkeste(R, c) {
            return c.truck ? 2 : 0;
          }
        },
      };
      for (const [was, Verkehr] of Object.entries(OHNE)) {
        const g = lauf({ ...LAGEN.quer, keim: KEIM0, minuten: MIN, Verkehr });
        zeige(`quer, Gegenprobe (${was}): steht längstens ${f1(g.stehMax, 0)} s`);
        ok(g.stehMax > GRENZEN.stehenQuer, `Mini Adam steht quer, Gegenprobe (${was}): längstens ${f1(g.stehMax, 0)} s gestanden – die Grenze ${GRENZEN.stehenQuer} s sieht es nicht`);
      }
    }
  }
  // Zur Seite nur, so weit einer rollt (der Eigentümer, 17.12.2026: „Hier ist gerade ein LKW vom Stand aus nach rechts
  // geslided“): In keiner Lage kommt ein Wagen weiter zur Seite, als er rollt, keiner dreht sich im Stand, keiner
  // rutscht mehr als eine Handbreit quer zu seiner Nase (GRENZEN.rutscht sagt, woher der Rest kommt), und für einen
  // Spurwechsel rollt jeder mindestens anderthalb eigene Längen. (Am Stand vor dieser Nachbesserung alle vier rot,
  // main 96d450c mit diesem Prüfstand und dem Labor hineinkopiert: hinter dem quer stehenden Mini Adam zusammen
  // 129,9 m zur Seite, ohne zu rollen, und 647° im Stand gedreht; in fünf Lagen 2,1 bis 2,8 m quer gerutscht; in
  // dreien ein Spurwechsel auf weniger als einer eigenen Länge. Die Gegenproben im Prüfstand sind die gebauten Lagen
  // in Teil 4, „Wer steht, kommt nicht zur Seite“ – gemessen mit demselben Beobachter.)
  {
    const je = (wert, n) => alle.map(([name, r]) => `${name} ${f1(wert(r), n)}`).join(' · ');
    const faellt = (schlecht, wert, n) => alle.filter(([, r]) => schlecht(r)).map(([name, r]) => `${name} ${f1(wert(r), n)}`).join(', ');
    zeige(`zur Seite, ohne zu rollen (m): ${je((r) => r.gleitet, 3)}`);
    zeige(`im Stand gedreht (Grad): ${je((r) => r.drehtImStand, 2)}`);
    zeige(`gezeichnet neben dem Weg (Grad, höchstens): ${je((r) => r.gierFehler)}`);
    zeige(`quer zur eigenen Nase gerutscht (m am Stück, höchstens): ${je((r) => r.rutscht, 2)}`);
    zeige(`kürzester Spurwechsel (eigene Längen): ${je((r) => r.wechselWegMin, 2)}`);
    ok(alle.every(([, r]) => r.gleitet <= grenze('gleitet')), `Wagen kamen weiter zur Seite, als sie rollten (m; Grenze ${GRENZEN.gleitet}): ${faellt((r) => r.gleitet > GRENZEN.gleitet, (r) => r.gleitet, 3)}`);
    ok(alle.every(([, r]) => r.drehtImStand <= grenze('drehtImStand')), `Wagen drehten sich im Stand (Grad; Grenze ${GRENZEN.drehtImStand}): ${faellt((r) => r.drehtImStand > GRENZEN.drehtImStand, (r) => r.drehtImStand, 2)}`);
    ok(alle.every(([, r]) => r.rutscht <= grenze('rutscht')), `Ein Wagen rutschte quer zu seiner Nase (m am Stück; Grenze ${GRENZEN.rutscht}): ${faellt((r) => r.rutscht > GRENZEN.rutscht, (r) => r.rutscht, 2)}`);
    ok(alle.every(([, r]) => r.roh.wechselGanz > 0 && r.wechselWegMin >= grenze('wechselWeg')), `Ein Wagen wechselte die Spur auf weniger als ${GRENZEN.wechselWeg} eigenen Längen: ${faellt((r) => !(r.roh.wechselGanz > 0 && r.wechselWegMin >= GRENZEN.wechselWeg), (r) => r.wechselWegMin, 2)}`);
  }
  // Am Stauende warnt der letzte Wagen, und nur er (der Eigentümer, 23.12.2026; bis dahin rot in vier Lagen)
  {
    const summe = (k) => alle.reduce((q, [, r]) => q + r.roh[k], 0);
    const je = (k) => alle.filter(([, r]) => r.roh[k] > 0).map(([name, r]) => `${name} ${f1(r.roh[k])}`).join(', ');
    zeige(`Stauende: Der Letzte stand ${f1(summe('stauEnde'), 0)} s (${je('stauEnde')}), davon ohne Warnblinker ${f1(summe('stauDunkel'))} s (${je('stauDunkel')}); in der Schlange ${f1(summe('stauMitte'), 0)} s, davon mit Warnblinker ${f1(summe('stauMitteWarnt'))} s (${je('stauMitteWarnt')}), dort eingeschaltet ${summe('stauMitteAn')}-mal (${je('stauMitteAn')})`);
    // (sonst prüfte das Labor hier nichts: In 20 Spielminuten je Lage stehen hinter Mini Adam immer einige)
    ok(summe('stauEnde') > 60 && summe('stauMitte') > 60, `Stauende: Im Labor staute es sich kaum (der Letzte stand ${f1(summe('stauEnde'), 0)} s, die anderen ${f1(summe('stauMitte'), 0)} s) – die Prüfung hat nichts zu prüfen`);
    for (const [name, r] of alle) {
      ok(r.roh.stauDunkel <= grenze('stauDunkel'), `${name}: Der letzte Wagen im Stau stand ${f1(r.roh.stauDunkel)} s von ${f1(r.roh.stauEnde)} s ohne Warnblinker (Grenze ${GRENZEN.stauDunkel} s)`);
      ok(r.roh.stauMitteWarnt <= grenze('stauMitte') && r.roh.stauMitteAn <= grenze('stauMitteAn'), `${name}: Mitten in der Schlange warnblinkte einer ${f1(r.roh.stauMitteWarnt)} s von ${f1(r.roh.stauMitte)} s, und ${r.roh.stauMitteAn}-mal schaltete dort einer den Warnblinker ein (Grenzen ${GRENZEN.stauMitte} s und ${GRENZEN.stauMitteAn}-mal)`);
    }
  }
  // hinter einem Bummler ganz links hängt niemand lange: Wer schneller will, fährt rechts an Mini Adam vorbei (vor dem
  // Zweiten Blick: rot)
  {
    const z = erg.bummelt.z;
    const laengstens = Math.max(...z.map((q) => q.haengt));
    zeige(`Bummler ganz links: ${summe(z, (q) => q.haenger)} Wagen hingen hinter ihm, längstens ${f1(laengstens)} s; rechts an ihm vorbei ${f1(erg.bummelt.rechtsAmSpieler ?? NaN, 0)}/h`);
    ok(laengstens <= grenze('bummelt'), `Mini Adam bummelt ganz links: Hinter ihm hing einer ${f1(laengstens)} s (Grenze ${GRENZEN.bummelt} s)`);
  }
  // Lkw bleiben auf den beiden rechten Spuren – außer vor dem quer stehenden Mini Adam, wo sie sonst für immer
  // stünden: Dort fahren sie links um ihn herum, und der Zähler sieht es (das ist seine Gegenprobe; die der Regel
  // steht in Teil 4)
  {
    const links = alle.filter(([name, r]) => name !== 'quer' && r.lkwLinksSek > 0);
    ok(links.length === 0, `Lkw auf den beiden linken Spuren: ${links.map(([name, r]) => `${name} ${f1(r.lkwLinksSek, 0)} s`).join(', ')}`);
    ok(erg.quer.lkwLinksSek > 0, 'Mini Adam steht quer über zwei Spuren: Kein Lkw fuhr links um ihn herum');
  }
  // die Schnellen kommen voran (alt: rot – dort fuhren alle Spuren fast gleich schnell). Gemittelt über zwei Lagen:
  // Ein einzelner Lauf streut um mehrere km/h, je nachdem, wer gerade links fährt.
  const schnell = (r) => summe(r.z, (q) => q.schnellWeg) / Math.max(1e-9, summe(r.z, (q) => q.schnellZeit)) / KMH;
  {
    const v = (schnell(erg.tempomat) + schnell(erg.kilometer)) / 2;
    zeige(`Schnelle (Wunsch ab 160 km/h) fahren im Mittel ${f1(v)} km/h (Tempomat ${f1(schnell(erg.tempomat))}, Kilometer ${f1(schnell(erg.kilometer))})`);
    ok(v >= grenze('schnelle'), `Wer 160 km/h und mehr fahren möchte, fährt im Mittel nur ${f1(v)} km/h (Grenze ${GRENZEN.schnelle})`);
  }
  // links ist schneller als rechts: jede Spur im Mittel deutlich schneller als die rechts daneben (alt: rot – die
  // beiden linken Spuren fuhren gleich schnell)
  {
    const v = erg.tempomat.spurKmh;
    const stufen = [v[0] - v[1], v[1] - v[2], v[2] - v[3]];
    zeige(`Spuren: jede um ${stufen.map((x) => f1(x)).join(' / ')} km/h schneller als die rechts daneben`);
    ok(Math.min(...stufen) >= grenze('spuren'), `Spuren nicht nach Tempo gestuft: ${v.slice(0, 4).map((x) => f1(x, 0)).join(' / ')} km/h (jede soll mindestens ${GRENZEN.spuren} km/h schneller sein als die rechts daneben)`);
  }
  // Regen bremst den Verkehr (alt: rot – dort änderte Regen am Fahren nichts). Gemessen an den Schnellen: Das Mittel
  // über alle schwankt von Lauf zu Lauf mehr, als der Regen ausmacht (ein Pulk hinter zwei Lkw genügt).
  {
    const kmh = (r) => r.roh.autoKm / (r.roh.autoZeit / 3600);
    const amWunsch = (r) => Math.max(...r.z.map((q) => q.amWunsch));
    const t = schnell(erg.kilometer);
    const n = schnell(erg.regen);
    zeige(`Schnelle trocken ${f1(t)} km/h, im Regen ${f1(n)} km/h (aller Verkehr: ${f1(kmh(erg.kilometer))} und ${f1(kmh(erg.regen))} km/h)`);
    zeige(`schnellster Pkw gemessen an seinem Wunschtempo: trocken ${f1(100 * amWunsch(erg.kilometer))} %, im Regen ${f1(100 * amWunsch(erg.regen))} %`);
    ok(n <= t * (1 - grenze('regen')), `Regen: Die Schnellen fahren ${f1(n)} km/h, trocken ${f1(t)} km/h`);
    ok(amWunsch(erg.regen) <= grenze('regenWunsch'), `Regen: Ein Pkw fuhr ${f1(100 * amWunsch(erg.regen))} % seines Wunschtempos (Grenze ${100 * GRENZEN.regenWunsch} %)`);
  }
  // Wohnmobile rasen nicht (alt: rot)
  {
    const v = Math.max(...alle.map(([, r]) => Math.max(...r.z.map((q) => q.wohnmobil))));
    zeige(`schnellstes Wohnmobil ${f1(v)} km/h`);
    ok(v <= grenze('wohnmobil'), `Ein Wohnmobil fuhr ${f1(v)} km/h (Grenze ${GRENZEN.wohnmobil})`);
  }
  // der stehende Mini Adam: Niemand fährt in ihn hinein oder muss hinter ihm zurückgesetzt werden (alt: rot)
  {
    const r = erg.steht;
    ok(r.roh.rempler === 0 && r.roh.ruecksetzerSpieler === 0, `Mini Adam steht auf der dritten Spur: ${r.roh.rempler} Rempler, ${r.roh.ruecksetzerSpieler}-mal wurde ein Wagen hinter ihm zurückgesetzt`);
  }
  // Achtsame ziehen nicht in Mini Adam hinein, wenn der stur seine Spur hält (alt: je nach Keim rot, vor allem neben
  // dem stehenden Mini Adam; die Gegenprobe ist die gebaute Lage in Teil 4)
  {
    let zieht = 0;
    for (const name of ['tempomat', 'zuegig', 'steht', 'links', 'quer', 'bummelt']) zieht += erg[name].roh.seitenzug - (erg[name].roh.seitenzugSchlampig ?? 0);
    ok(zieht === 0, `${zieht}-mal zog ein achtsamer Fahrer in Mini Adam hinein`);
  }
  // die Unachtsamen bleiben die Lebhaften: In Mini Adams Nähe wechseln sie deutlich öfter die Spur als die Achtsamen
  // (alt: rot – dort wechselten alle dauernd) und blinken kürzer
  {
    let a = { zeit: 0, wechsel: 0, blink: 0 };
    let u = { zeit: 0, wechsel: 0, blink: 0 };
    for (const name of ['tempomat', 'zuegig', 'kilometer']) {
      for (const q of erg[name].z) {
        for (const k of ['zeit', 'wechsel', 'blink']) {
          a[k] += q.nah.false[k];
          u[k] += q.nah.true[k];
        }
      }
    }
    const ra = (60 * a.wechsel) / Math.max(1e-9, a.zeit);
    const ru = (60 * u.wechsel) / Math.max(1e-9, u.zeit);
    zeige(`Wechsel je Minute in Mini Adams Nähe: Unachtsame ${f1(ru, 2)} (${u.wechsel} Wechsel, Blinker ${f1(u.blink / Math.max(1, u.wechsel), 2)} s), Achtsame ${f1(ra, 2)} (${a.wechsel}, ${f1(a.blink / Math.max(1, a.wechsel), 2)} s)`);
    ok(u.wechsel >= 20 && ru >= grenze('lebhaft') * ra, `Unachtsame wechseln in Mini Adams Nähe ${f1(ru, 2)}-mal je Minute, Achtsame ${f1(ra, 2)}-mal (${u.wechsel} und ${a.wechsel} Wechsel)`);
    ok(u.blink / Math.max(1, u.wechsel) < 0.6 && a.blink / Math.max(1, a.wechsel) > 0.8, `Blinker vor dem Wechsel: Unachtsame ${f1(u.blink / Math.max(1, u.wechsel), 2)} s, Achtsame ${f1(a.blink / Math.max(1, a.wechsel), 2)} s`);
  }

  // Megafon: Wer vor Mini Adam auf dessen Spur fährt, räumt sie und bleibt eine Weile weg
  {
    const pruefe = (Verkehr) => {
      const st = { rufe: 0, bewegt: 0, nichtWeg: 0, zurueck: 0 };
      const offen = [];
      let naechster = 30;
      const aufSpur = (c, P) => Math.abs(c.x - P.x) < (c.w + P.w) / 2 + 0.1;
      for (let k = KEIM0; k < KEIM0 + KEIME; k++) {
        offen.length = 0;
        naechster = 30;
        lauf({
          keim: k, minuten: MIN, Verkehr, fahrer: { kmh: 150, lane: 1 },
          muster(tr, P, t) {
            if (t >= naechster) {
              naechster = t + 20;
              const vorher = new Set(tr.cars.filter((c) => c.change));
              const n = tr.megafon(P);
              st.rufe++;
              if (n) for (const c of tr.cars) if (c.change && !vorher.has(c)) offen.push({ c, t });
            }
            for (let i = offen.length - 1; i >= 0; i--) {
              const o = offen[i];
              const seit = t - o.t;
              if (seit < 3) continue;
              const vorIhm = o.c.s > P.s;
              if (!o.geprueft) {
                o.geprueft = true;
                st.bewegt++;
                if (vorIhm && aufSpur(o.c, P)) st.nichtWeg++;
              }
              if (vorIhm && seit < 9.5 && o.c.change && Math.abs(LANE(o.c.change.to) - P.x) < 1) {
                st.zurueck++;
                offen.splice(i, 1);
              } else if (seit >= 9.5 || !vorIhm) offen.splice(i, 1);
            }
          },
        });
      }
      return st;
    };
    const st = pruefe(LaborVerkehr);
    zeige(`Megafon: ${st.rufe} Rufe, ${st.bewegt} Wagen machten Platz, ${st.nichtWeg} waren nach 3 s nicht weg, ${st.zurueck} kamen binnen 9,5 s zurück`);
    ok(st.bewegt >= 5 && st.nichtWeg === 0 && st.zurueck === 0, `Megafon: ${st.bewegt} Wagen machten Platz, ${st.nichtWeg} waren nach 3 s noch auf Mini Adams Spur, ${st.zurueck} zogen binnen 9,5 s zurück`);
    // Gegenprobe: Vergisst ein Weggerufener sofort, dass er gerufen wurde, zieht mancher gleich wieder vor Mini Adam
    // (über zwölf Keime 3 bis 14 je Lauf) – die Prüfung sieht es
    if (F) {
      class Vergesslich extends LaborVerkehr {
        megafon(P) {
          const vorher = new Set(this.cars.filter((c) => c.change));
          const n = super.megafon(P);
          for (const c of this.cars) if (c.change && !vorher.has(c)) c.ruhe = c.launeAb = c.megafonBis = 0;
          return n;
        }
      }
      const g = pruefe(Vergesslich);
      zeige(`Megafon, Gegenprobe ohne Gedächtnis: ${g.zurueck} von ${g.bewegt} kamen binnen 9,5 s zurück`);
      ok(g.zurueck > 0, 'Megafon, Gegenprobe (Weggerufene vergessen den Ruf sofort): kein Rückkehrer erkannt');
    }
  }
}
if (!TEIL || TEIL === 2) teil2();

// --- Teil 3: Gegenverkehr abseits der Autobahn -----------------------------------------------------------------------
if (!TEIL || TEIL === 3) {
  console.log('3. Gegenverkehr auf der Landstraße:');
  const DT = 1 / 60;
  const make = (kind) => ({ group: new Group(), length: CAR_TYPES[kind].L, width: CAR_TYPES[kind].half * 2 + 0.12 });
  const alt = Math.random;
  Math.random = mulberry32(21);
  const trip = new Trip({ rng: Math.random });
  trip.setTarget(findPlace('Kassel'));
  const G = new Gegenverkehr(null, { rnd: mulberry32(5), make });
  const P = { s: trip.s, x: trip.x, speed: 0, len: 4.7, w: 1.92 };
  // Freie Landstraße mit 420 m Gegenspur voraus und 200 m hinter dem Spieler.
  // Vor Fulda stand er 46 cm hinter der Einmündung. Dort bremst und blinkt der
  // Gegenverkehr inzwischen zum Abbiegen (eigene Probe in gegenabbiegen).
  let da = false;
  for (let i = 0; i < 30 * 60 * 30 && !da; i++) {
    const prof = trip.profile();
    P.speed = prof.limit > 0 ? prof.limit / 3.6 : 130 / 3.6;
    P.s += P.speed / 30;
    P.x = autoTarget(trip);
    trip.update(P.s, P.x);
    da = twoWay(trip.section) === 'land' && P.s - trip.section.s0 >= 200
      && trip.section.s1 - P.s >= 420 && G.clearPath(trip.cur, P.s, P.s + 420);
  }
  ok(da, 'keine freie Landstraße mit 200 m hinter und 420 m vor dem Spieler gefunden');
  if (da) {
    P.speed = 0;
    // eine Kurve mit 120 m Radius zwischen 130 und 250 m voraus (Übergang je 30 m), sonst gerade – in der Tabelle der
    // Bahn (curve.js), aus der der Gegenverkehr die Krümmung seines Wegs liest
    const R = 120;
    const kOf = (d) => (1 / R) * Math.min(1, Math.max(0, (d - 130) / 30), Math.max(0, (250 - d) / 30));
    curveTable.flat();
    const d0 = curveTable.d0;
    for (let j = 0; j < curveTable.n; j++) {
      const d = d0 + j * curveTable.ds;
      curveTable.set(j, 0, -d, 0, 0, kOf(d), 0, 0);
    }
    const sec = trip.section;
    const lat = GEGEN.kurve ? GEGEN.kurve.lat : 2.8;
    const dec = GEGEN.kurve ? GEGEN.kurve.dec : 1.5;
    let quer = 0;
    let brems = 0;
    let rempler = 0;
    let amEnde = 0;
    let n = 0;
    // drei Entgegenkommende nacheinander, jeder mit dem höchsten Tempo der Landstraße
    for (let i = 0; i < 3; i++) {
      G.reset();
      const c = G.spawn(trip.cur, P.s + 400, sec);
      c.pace = 1;
      c.speed = GEGEN.speed.land[1] * KMH;
      let t = 0;
      while (c.s > P.s + 20 && t < 60) {
        t += DT;
        // (nur dieser eine: kein Nachschub – dafür ist die Liste gerade voll)
        const max = GEGEN.max;
        GEGEN.max = 1;
        const v0 = c.speed;
        rempler += G.update(DT, trip, P, trip.shears(), t).length;
        GEGEN.max = max;
        const k = Math.abs(curveAt(c.s - P.s).k);
        quer = Math.max(quer, c.speed * c.speed * k);
        if (c.s - P.s > 60) brems = Math.max(brems, (v0 - c.speed) / DT);
        n++;
      }
      amEnde = Math.max(amEnde, c.speed / KMH);
    }
    curveTable.flat();
    zeige(`Kurve mit ${R} m Radius: höchstens ${f1(quer, 2)} m/s² zur Seite, gebremst mit höchstens ${f1(brems, 2)} m/s², danach wieder ${f1(amEnde, 0)} km/h`);
    // (alt: rot – 95 km/h durch 120 m Radius sind 5,8 m/s²)
    ok(n > 300 && quer <= lat * 1.08, `Gegenverkehr in der Kurve mit ${R} m Radius: ${f1(quer, 2)} m/s² zur Seite (gemütlich wären ${lat})`);
    ok(brems <= dec * 1.6 + 0.3 && rempler === 0, `Gegenverkehr vor der Kurve: bremst mit ${f1(brems, 2)} m/s² (sanft wären ${dec}), ${rempler} Rempler`);
    ok(amEnde > 60, `Gegenverkehr nach der Kurve: nur noch ${f1(amEnde, 0)} km/h`);

    // Anfahren wie ein Auto: aus dem Stand kräftig, kurz vor seinem Tempo nur noch sanft (alt: rot – stets 2 m/s² bis
    // zum Anschlag)
    G.reset();
    const c = G.spawn(trip.cur, P.s + 400, sec);
    c.pace = 0.5;
    c.speed = 0;
    const ziel = ((GEGEN.speed.land[0] + GEGEN.speed.land[1]) / 2) * KMH;
    let unten = 0;
    let oben = 0;
    let t = 0;
    while (c.s > P.s + 30 && t < 60) {
      t += DT;
      const max = GEGEN.max;
      GEGEN.max = 1;
      const v0 = c.speed;
      G.update(DT, trip, P, trip.shears(), t);
      GEGEN.max = max;
      // (aus dem Tempo zweier Bilder gerechnet: Das führt jeder Stand)
      const acc = (c.speed - v0) / DT;
      if (c.speed < 0.3 * ziel) unten = Math.max(unten, acc);
      if (c.speed > 0.9 * ziel && c.speed < 0.97 * ziel) oben = Math.max(oben, acc);
    }
    zeige(`Anfahren: unten ${f1(unten, 2)} m/s², bei 90 bis 97 % seines Tempos noch ${f1(oben, 2)} m/s²`);
    ok(unten > 1 && oben > 0 && oben < 0.5 * unten, `Gegenverkehr fährt an mit ${f1(unten, 2)} m/s² und beschleunigt kurz vor seinem Tempo noch mit ${f1(oben, 2)} m/s²`);

    // --- Wer wegen des Spielers steht, bleibt stehen, bis seine Spur frei ist (GEGEN.warten) ---------------------------
    // Der Eigentümer, 17.12.2026: „Wenn man frontal in den Gegenverkehr kommt, einen Unfall baut und dann rückwärts
    // fährt, kommt der Gegenverkehr sehr schnell hinterher. So kann man nicht wirklich gut ausweichen.“ Bis dahin stand
    // der Entgegenkommende nur, solange 3 m vor dem Spieler kein Platz war. Gebaute Lagen auf gerader Landstraße, jede
    // auch mit dem Gegenverkehr ohne das Warten (OhneWarten: der Stand bis dahin) – dort muss die Prüfung anschlagen.
    // (alt: rot – jede der Lagen A bis E)
    const WARTEN = GEGEN.warten || { nah: 15, langsam: 7, dec: 3, frei: 0.8, quer: 0.4 };
    class OhneWarten extends Gegenverkehr {
      update(...a) {
        const W = GEGEN.warten;
        const nah = W ? W.nah : 0;
        if (W) W.nah = -Infinity;
        try {
          return super.update(...a);
        } finally {
          if (W) W.nah = nah;
          for (const c of this.cars) c.warte = -1;
        }
      }
    }
    // (Fahrzeuge ohne Bild, die sich ihren Blinker merken: 2 ist der Warnblinker, models/vehicles.js setBlink)
    const mitBlinker = (kind) => ({ ...make(kind), blink: 0, setBlink(d) { this.blink = d; } });
    const xo = oncomingX(sec);
    const eigen = PROFILES[sec.profile].lanes.find((q) => q.dir > 0);
    // der Ort der Lagen: 110 m hinter dem Anfang der freien Strecke – wer dem zurücksetzenden Spieler folgt, bleibt so
    // auf einer Straße mit Gegenspur (wo sie endet, verschwindet der Gegenverkehr), und voraus bleiben 310 m
    const s0 = P.s + 110;
    // quer zwischen dem rechten Rand des Entgegenkommenden und dem linken des Spielers (negativ: der Spieler ragt hinein)
    const luftOf = (c, p) => p.x - p.w / 2 - (c.x + c.w / 2);
    // ein Bild: nur die Wagen, die die Lage hinstellt (kein Nachschub – dafür ist die Liste gerade voll)
    const bild = (D, p, t) => {
      const max = GEGEN.max;
      GEGEN.max = 0;
      const ev = D.update(DT, trip, p, trip.shears(), t);
      GEGEN.max = max;
      return ev;
    };

    // Lage A, die des Eigentümers, mit dem echten Wagen (game/player.js): frontal hinein (Annäherung 70 km/h), 3 s
    // stehen, 4 s die Bremse halten (der Wagen legt R ein und setzt zurück), anhalten, mit Strom nach rechts in die
    // eigene Spur. Der Entgegenkommende bleibt mit Warnblinker stehen, wo er stand; ist seine Spur frei, fährt er an
    // und kommt vorbei.
    const lageA = (Klasse, vor = 0) => {
      const D = new Klasse(null, { rnd: mulberry32(9), make: mitBlinker });
      const p = new Player();
      p.reset({});
      p.configure({ laneAssist: 'aus', curveAssist: 'aus' });
      p.lawful = false;
      const Q = PROFILES[sec.profile];
      p.setLimits({ left: Q.xmin, right: Q.xmax, shoulder: 99, lanes: Q.lanes.map((q) => q.x), vmax: Infinity, back: -1e9 });
      p.s = s0;
      p.sFar = s0;
      p.x = xo;
      const c = D.spawn(trip.cur, s0 + 60, sec);
      const half = (c.len + p.len) / 2;
      c.s = s0 + half + 70 * KMH * DT * 1.5;
      c.sPrev = c.s;
      c.speed = 35 * KMH;
      p.speed = 35 * KMH;
      const r = { rempler: 0, nach: 0, zurueck: 0, luecke: 0, ohneBlinker: 0, blinktNoch: false, los: Infinity, vorbei: false, luftBeimAnfahren: Infinity };
      let t = 0;
      let sStoss = null; // wo der Entgegenkommende nach dem Stoß zur Ruhe kam
      let tFrei = null;
      const phase = (dauer, ctl, nachher) => {
        for (let i = 0; i < dauer / DT; i++) {
          t += DT;
          p.update(DT, typeof ctl === 'function' ? ctl() : ctl, { reverse: true });
          for (const e of bild(D, p, t)) if (e.type === 'crash' && p.collide(e)) r.rempler++;
          const drin = c.s > p.s && luftOf(c, p) < WARTEN.quer;
          if (sStoss !== null && drin) {
            r.nach = Math.max(r.nach, sStoss - c.s);
            if (c.v.blink !== 2) r.ohneBlinker++;
          }
          if (sStoss !== null && !drin && tFrei === null) tFrei = t;
          if (tFrei !== null && c.speed > 0.5 && r.los === Infinity) {
            r.los = t - tFrei;
            r.luftBeimAnfahren = luftOf(c, p);
          }
        }
        nachher?.();
      };
      phase(0.5, { throttle: 1, brake: 0, steer: 0 });
      phase(3, { throttle: 0, brake: 0, steer: 0 }, () => (sStoss = c.s));
      const sVor = p.s;
      phase(4, { throttle: 0, brake: 1, steer: 0 });
      phase(1.5, { throttle: 0.5, brake: 0, steer: 0 }, () => {
        r.zurueck = sVor - p.s;
        r.luecke = c.s - p.s - half;
      });
      if (vor) phase(vor, { throttle: 0.25, brake: 0, steer: 0 });
      phase(6, () => ({ throttle: 0.25, brake: 0, steer: p.x < eigen.x - 0.15 ? 1 : 0 }));
      phase(4, { throttle: 0.2, brake: 0, steer: 0 }, () => {
        r.vorbei = c.s < p.s - half || !D.cars.includes(c);
        r.blinktNoch = c.v.blink !== 0;
      });
      return r;
    };
    const A = lageA(Gegenverkehr);
    zeige(`Lage A (frontal, dann zurück): ${A.rempler} Rempler, nachgerollt ${f1(A.nach, 2)} m, zurückgesetzt ${f1(A.zurueck)} m, danach ${f1(A.luecke)} m Platz; fährt ${f1(A.los, 2)} s nach freier Spur an (mit ${f1(A.luftBeimAnfahren, 2)} m Luft daneben)`);
    ok(A.rempler === 1 && A.nach < 0.05 && A.zurueck > 8 && A.luecke >= A.zurueck, `Nach dem Frontal-Rempler zurücksetzen: Der Entgegenkommende rollt ${f1(A.nach, 2)} m nach, nach ${f1(A.zurueck)} m zurück sind ${f1(A.luecke)} m Platz, ${A.rempler} Rempler (soll: steht, mindestens so viel Platz wie zurückgesetzt, 1 Rempler)`);
    ok(A.ohneBlinker === 0 && !A.blinktNoch, `Nach dem Rempler wartet er mit Warnblinker: ${A.ohneBlinker} Bilder ohne, beim Weiterfahren ${A.blinktNoch ? 'noch an' : 'aus'}`);
    ok(A.los >= WARTEN.frei - 0.05 && A.los < WARTEN.frei + 1.5 && A.luftBeimAnfahren >= WARTEN.quer && A.vorbei, `Ist seine Spur frei, fährt er an und kommt vorbei: nach ${f1(A.los, 2)} s (frühestens ${WARTEN.frei}), mit ${f1(A.luftBeimAnfahren, 2)} m Luft daneben, vorbei: ${A.vorbei}`);
    // Nach dem Zurücksetzen noch kurz geradeaus fahren. Lenkt man sofort ein, reicht der
    // Platz mit dem gedrehten Wagen auch dann manchmal, wenn der andere hinterherrollt.
    const A1 = lageA(Gegenverkehr, 0.8);
    ok(A1.rempler === 1 && A1.nach < 0.05 && A1.vorbei, 'Mit Warten auch nach 0,8 s geradeaus ohne zweiten Rempler vorbei');
    const A0 = lageA(OhneWarten, 0.8);
    ok(A0.nach > 5 && A0.luecke < 5 && A0.rempler >= 2, `Gegenprobe Lage A: Ohne das Warten rollt er nicht nach (${f1(A0.nach, 2)} m, danach ${f1(A0.luecke)} m Platz, ${A0.rempler} Rempler) – die Lage oben prüft nichts`);

    // Lage G, noch eine Testfahrt des Eigentümers (24.12.2026, Bild aus dem Wagen: Nase an Nase mit einem Transporter):
    // „Ich kann hier nicht mehr ausweichen. Wenn ich gerade zurücksetze und nach rechts lenke, komme ich nicht mehr auf
    // die richtige Spur“. Mit den Tasten: frontal hinein, mit gehaltener Rechtstaste gut 5 m zurück, mit Strom weiter nach
    // rechts – bei jeder Lenkempfindlichkeit kommt er dann vorbei. Bis dahin nahm der Regler ganz links dem Wagen auch im
    // Schritttempo fast den ganzen Einschlag (steering.js RANGIEREN): 0,4 m zur Seite auf 5 m, und er rempelte wieder.
    const lageG = (sens) => {
      const D = new Gegenverkehr(null, { rnd: mulberry32(9), make: mitBlinker });
      const p = new Player();
      p.reset({});
      p.configure({ sens });
      p.lawful = false;
      const Q = PROFILES[sec.profile];
      p.setLimits({ left: Q.xmin, right: Q.xmax, shoulder: Infinity, lanes: Q.lanes, vmax: Infinity, back: -1e9 });
      p.s = p.sFar = s0;
      p.x = xo;
      p.speed = 20 * KMH;
      const c = D.spawn(trip.cur, s0 + 60, sec);
      const T = masse('transporter');
      c.kind = 'transporter'; // Für den Umriss müssen Typ und Maße zusammenpassen.
      c.len = T.length;
      c.w = T.width;
      c.s = s0 + (c.len + p.len) / 2 + 40 * KMH * DT * 1.5;
      c.sPrev = c.s;
      c.speed = 20 * KMH;
      const r = { rempler: 0, zurueck: 0, seitlich: 0, vorbei: false };
      let t = 0;
      const fahre = (dauer, ctl, bis) => {
        for (let i = 0; i < dauer / DT && !bis?.(); i++) {
          t += DT;
          const e = ctl();
          p.update(DT, { throttle: 0, brake: 0, steerKey: 0, steerLog: [], ...e, steer: e.steerKey || 0 }, { reverse: true });
          for (const k of bild(D, p, t)) if (k.type === 'crash' && p.collide(k)) r.rempler++;
        }
      };
      fahre(2, () => ({}));
      const s1 = p.s;
      const x1 = p.x;
      fahre(12, () => ({ brake: 1, brakeKey: true, steerKey: 1 }), () => p.s <= s1 - 4);
      fahre(3, () => ({ throttle: 1, steerKey: 1 }), () => p.gear === 'D');
      r.zurueck = s1 - p.s;
      r.seitlich = p.x - x1;
      fahre(8, () => ({ throttle: p.kmh < 15 ? 0.3 : 0, steerKey: p.x < eigen.x - 0.4 ? 1 : 0 }), () => (r.vorbei = p.s > c.s + (c.len + p.len) / 2));
      return r;
    };
    for (const sens of [0, 0.25, 0.5, 1]) {
      const g = lageG(sens);
      zeige(`Lage G (Nase an Nase, Lenkempfindlichkeit ${sens}): auf ${f1(g.zurueck)} m zurück ${f1(g.seitlich, 2)} m zur Seite, ${g.rempler} Rempler, vorbei: ${g.vorbei}`);
      ok(g.rempler === 1 && g.vorbei && g.zurueck < 6.5 && g.seitlich > 1.2, `Nase an Nase mit einem Transporter, Lenkempfindlichkeit ${sens}: ${f1(g.zurueck)} m zurück und nach rechts bringen ${f1(g.seitlich, 2)} m zur Seite, danach ${g.rempler} Rempler, vorbei: ${g.vorbei} (soll: 1 Rempler, vorbei)`);
    }
    {
      const nur = RANGIEREN.sens;
      RANGIEREN.sens = -1;
      const g = lageG(0);
      RANGIEREN.sens = nur;
      zeige(`Lage G ohne RANGIEREN: ${f1(g.seitlich, 2)} m zur Seite, ${g.rempler} Rempler, vorbei: ${g.vorbei}`);
      ok(g.rempler >= 2 && !g.vorbei, `Gegenprobe Lage G: Ohne RANGIEREN kommt er ganz links trotzdem vorbei (${f1(g.seitlich, 2)} m zur Seite, ${g.rempler} Rempler) – die Lage oben prüft nichts`);
    }

    // Die übrigen Lagen mit einem Spieler nach Drehbuch (Ort, Spur und Tempo stehen fest). gang(t) → { v, x }: sein
    // Tempo längs (m/s, rückwärts negativ) und seine Lage quer. wagen: die Entgegenkommenden [Abstand voraus, km/h].
    const lage = (Klasse, wagen, gang, dauer) => {
      const D = new Klasse(null, { rnd: mulberry32(9), make: mitBlinker });
      const p = { s: s0, x: xo, speed: 0, len: 4.69, w: 1.85 };
      const cs = wagen.map(([d, kmh]) => {
        const c = D.spawn(trip.cur, s0 + d, sec);
        c.pace = 1;
        c.speed = kmh * KMH;
        return c;
      });
      const r = { rempler: 0, nach: 0, stand: null, weiter: 0, enge: Infinity, blinker: 0, los: Infinity, vorbei: 0, ineinander: 0, tempo: [] };
      let sStand = null;
      let tFrei = null;
      for (let t = 0; t < dauer; t += DT) {
        const g = gang(t, p, cs);
        p.speed = g.v;
        p.s += g.v * DT;
        p.x = g.x;
        r.rempler += bild(D, p, t).filter((e) => e.type === 'crash').length;
        const c = cs[0];
        const drin = c.s > p.s && luftOf(c, p) < WARTEN.quer;
        if (drin) r.enge = Math.min(r.enge, c.s - p.s - (c.len + p.len) / 2);
        // zum ersten Mal zum Stehen gekommen: Von da an zählt jeder Meter, den er sich bewegt, solange der Spieler
        // vor ihm in seiner Spur ist
        if (drin && sStand === null && c.speed < 0.01) {
          sStand = c.s;
          r.stand = t;
        }
        if (drin && sStand !== null) {
          r.nach = Math.max(r.nach, sStand - c.s);
          r.weiter = Math.max(r.weiter, c.speed);
        }
        if (cs.some((k) => k.v.blink)) r.blinker++;
        if (sStand !== null && !drin && tFrei === null) tFrei = t;
        if (tFrei !== null && c.speed > 0.5 && r.los === Infinity) r.los = t - tFrei;
        for (let i = 1; i < cs.length; i++) if (D.cars.includes(cs[i]) && D.cars.includes(cs[i - 1]) && cs[i].s - cs[i - 1].s < (cs[i].len + cs[i - 1].len) / 2) r.ineinander++;
        r.tempo.push(c.speed);
      }
      r.vorbei = cs.filter((c) => c.s < p.s || !D.cars.includes(c)).length;
      return r;
    };
    const VR = REVERSE.vmax;
    ok(WARTEN.langsam > 1.3 * VR, `Wer dem zurücksetzenden Wagen folgt, muss als langsam gelten und anhalten: langsam ${WARTEN.langsam} m/s, der Rückwärtsgang fährt ${VR} m/s`);

    // Lage B, ohne Rempler: Der Spieler steht in der Gegenspur, einer kommt mit 90 km/h, hält vor ihm. Nach 8 s setzt
    // der Spieler 6 s zurück, steht 2 s, zieht dann nach rechts in seine Spur (1,5 m/s quer, 3 m/s voraus).
    const gangB = (t, p) => ({ v: t < 8 ? 0 : t < 14 ? -VR : t < 16 ? 0 : 3, x: t < 16 ? xo + 0.1 : Math.min(eigen.x, p.x + 1.5 * DT) });
    const B = lage(Gegenverkehr, [[95, 90]], gangB, 30);
    zeige(`Lage B (hält vor dem Stehenden, der setzt zurück): steht nach ${f1(B.stand)} s, danach ${f1(B.nach, 2)} m bewegt, fährt ${f1(B.los, 2)} s nach freier Spur an`);
    ok(B.rempler === 0 && B.stand !== null && B.stand < 8 && B.nach < 0.05 && B.blinker === 0, `Vor dem stehenden Spieler angehalten, der setzt zurück: Der Entgegenkommende rollt ${f1(B.nach, 2)} m nach (soll stehen), ${B.rempler} Rempler, Warnblinker in ${B.blinker} Bildern (ohne Rempler keiner)`);
    ok(B.los >= WARTEN.frei - 0.05 && B.los < WARTEN.frei + 1.5 && B.vorbei === 1, `Lage B: Ist seine Spur frei, fährt er an (nach ${f1(B.los, 2)} s) und kommt vorbei (${B.vorbei} von 1)`);
    const B0 = lage(OhneWarten, [[95, 90]], gangB, 30);
    ok(B0.nach > 10, `Gegenprobe Lage B: Ohne das Warten rollt er dem Zurücksetzenden nicht nach (${f1(B0.nach, 2)} m) – die Lage oben prüft nichts`);

    // Lage C: Der Spieler setzt in der Gegenspur schon zurück (so schnell der Rückwärtsgang geht), ein Neuer kommt
    // mit 95 km/h von weit voraus. Er hängt sich nicht an die Stoßstange: Er hält an und bleibt stehen.
    const gangC = () => ({ v: -VR, x: xo });
    const C = lage(Gegenverkehr, [[300, 95]], gangC, 24);
    zeige(`Lage C (ein Neuer trifft auf den Zurücksetzenden): steht nach ${f1(C.stand)} s, kommt ihm bis auf ${f1(C.enge)} m nahe, danach ${f1(C.nach, 2)} m bewegt`);
    ok(C.rempler === 0 && C.stand !== null && C.nach < 0.05 && C.enge > 2.5, `Ein Entgegenkommender trifft auf den zurücksetzenden Spieler: ${C.stand === null ? 'hält nie an' : `hält nach ${f1(C.stand)} s`}, bis auf ${f1(C.enge)} m heran, danach ${f1(C.nach, 2)} m bewegt, ${C.rempler} Rempler`);
    // Lage F (Audit 11, R36-V2): Der Spieler setzt zurück und lenkt dabei in die Gegenspur, 14 m vor einem, der mit
    // 80 km/h kommt – der kann nicht mehr halten, es ist ein Frontal-Rempler. Seine Annäherung (closing, nach der die
    // Werkstatt rechnet und ab RECOIL.hard zwei Punkte nimmt) ist die des anderen: Wer zurücksetzt, kommt ihm nicht
    // entgegen. Der Spieler wie im Spiel (Player): speed der Betrag, v längs mit Richtung. Am Stand davor zählte der
    // Rückwärtsgang mit (closing um 4,2 m/s zu groß).
    {
      const D = new Gegenverkehr(null, { rnd: mulberry32(9), make: mitBlinker });
      const p = { s: s0, x: eigen.x, speed: VR, v: -VR, len: 4.69, w: 1.85 };
      const c = D.spawn(trip.cur, s0 + 19, sec);
      c.pace = 1;
      c.speed = 80 * KMH;
      let front = null;
      for (let t = 0; t < 3 && !front; t += DT) {
        p.s -= VR * DT;
        p.x = t < 0.1 ? eigen.x : xo;
        const vor = c.speed;
        front = bild(D, p, t).find((e) => e.type === 'crash' && e.headOn) || null;
        if (front) front.soll = Math.max(vor, c.speed);
      }
      zeige(`Lage F (zurück in die Gegenspur, frontal): Annäherung ${front ? f1(front.closing * 3.6) : '–'} km/h, der andere fuhr ${front ? f1(front.soll * 3.6) : '–'} km/h`);
      ok(front && front.closing <= front.soll + 0.01 && front.closing >= front.soll - 6 * DT - 0.01, `Frontal-Rempler beim Zurücksetzen: Annäherung ${front ? f1(front.closing * 3.6) : 'kein Frontal-Rempler'} km/h, der Entgegenkommende fuhr ${front ? f1(front.soll * 3.6) : '–'} km/h (der Rückwärtsgang kommt ihm nicht entgegen)`);
    }
    const C0 = lage(OhneWarten, [[300, 95]], gangC, 24);
    // (ohne das Warten hängt er ihm mit dessen Tempo an der Stoßstange: Er kommt nie zum Stehen)
    ok(C0.stand === null && Math.abs(C0.tempo[C0.tempo.length - 1] - VR) < 0.3, `Gegenprobe Lage C: Ohne das Warten hängt er dem Zurücksetzenden nicht an der Stoßstange (${C0.stand === null ? 'hält nie' : `hält nach ${f1(C0.stand)} s`}, am Ende ${f1(C0.tempo[C0.tempo.length - 1], 2)} m/s) – die Lage oben prüft nichts`);

    // Lage D, die Schlange: Zwei kommen hintereinander, der Spieler steht in ihrer Spur, setzt zurück und macht sie
    // dann frei. Beide stehen so lange (keiner im anderen), danach fahren beide vorbei.
    const gangD = (t, p) => ({ v: t < 10 ? 0 : t < 14 ? -VR : t < 15 ? 0 : 3, x: t < 15 ? xo : Math.min(eigen.x, p.x + 1.5 * DT) });
    const D4 = lage(Gegenverkehr, [[95, 90], [150, 90]], gangD, 45);
    zeige(`Lage D (Schlange): der Erste steht nach ${f1(D4.stand)} s, ${f1(D4.nach, 2)} m bewegt, ${D4.vorbei} von 2 vorbei, ${D4.ineinander} Bilder ineinander`);
    ok(D4.rempler === 0 && D4.nach < 0.05 && D4.ineinander === 0 && D4.vorbei === 2, `Zwei hintereinander vor dem Spieler in ihrer Spur: der Erste rollt ${f1(D4.nach, 2)} m nach, ${D4.ineinander} Bilder steckt einer im anderen, danach ${D4.vorbei} von 2 vorbei, ${D4.rempler} Rempler`);

    // Lage E, die Luft zum Anfahren: Der Wartende fährt erst an, wenn der Spieler mit Luft neben seiner Spur ist
    // (GEGEN.warten.quer) – mit 0,25 m daneben wartet er weiter, mit 0,6 m fährt er. Wer nicht wartet, den hält ein
    // Spieler mit 0,25 m Luft daneben auch nicht auf (dafür gilt wie bisher GEGEN.clear).
    const c0 = G.spawn(trip.cur, s0 + 60, sec);
    const xKnapp = xo + c0.w / 2 + 1.85 / 2 + 0.25;
    const xLuft = xo + c0.w / 2 + 1.85 / 2 + 0.6;
    G.reset();
    const gangE = (t) => ({ v: 0, x: t < 8 ? xo : t < 14 ? xKnapp : xLuft });
    const E = lage(Gegenverkehr, [[95, 90]], gangE, 24);
    const tempoBei = (r, t) => r.tempo[Math.min(r.tempo.length - 1, Math.round(t / DT))];
    zeige(`Lage E (Luft zum Anfahren): mit 0,25 m daneben nach 6 s ${f1(tempoBei(E, 13.9), 2)} m/s, mit 0,6 m nach 3 s ${f1(tempoBei(E, 17), 2)} m/s`);
    ok(E.stand !== null && tempoBei(E, 13.9) === 0 && tempoBei(E, 17) > 1 && E.rempler === 0, `Der Wartende fährt erst mit Luft neben sich an: mit 0,25 m daneben ${f1(tempoBei(E, 13.9), 2)} m/s (soll stehen), mit 0,6 m ${f1(tempoBei(E, 17), 2)} m/s (soll fahren)`);
    const E0 = lage(OhneWarten, [[95, 90]], gangE, 24);
    ok(tempoBei(E0, 13.9) > 1, `Gegenprobe Lage E: Ohne das Warten fährt er mit 0,25 m Luft daneben nicht an (${f1(tempoBei(E0, 13.9), 2)} m/s) – die Lage oben prüft nichts`);
    // wer fährt, fährt an einem Spieler mit 0,25 m Luft daneben vorbei, ohne langsamer zu werden
    const E2 = lage(Gegenverkehr, [[200, 90]], () => ({ v: 0, x: xKnapp }), 9);
    ok(E2.rempler === 0 && E2.vorbei === 1 && Math.min(...E2.tempo) > 0.9 * E2.tempo[0], `Wer nicht wartet, fährt an einem Spieler mit 0,25 m Luft daneben vorbei: langsamstes Tempo ${f1(Math.min(...E2.tempo) / KMH, 0)} km/h von ${f1(E2.tempo[0] / KMH, 0)}, vorbei ${E2.vorbei} von 1`);

    // Lage F (Audit 10, V2), mit dem echten Wagen: Zwei kommen hintereinander (1 bis 1,4 s Abstand), der Spieler fährt
    // frontal in den Ersten und bremst dann. Der steht in einem Bild und federt zurück; der Hintermann kann mit
    // GEGEN.brake nicht so schnell halten – er darf trotzdem nie in ihm stecken (das Netz, wie Traffic.netz).
    // Gegenprobe: ohne das Netz (der Stand bis dahin) fährt er bis zu 4,2 m in ihn hinein und durch ihn hindurch.
    class OhneNetz extends Gegenverkehr {
      netz() {}
    }
    const lageF = (Klasse, vP, vC, folge) => {
      const D = new Klasse(null, { rnd: mulberry32(9), make: mitBlinker });
      const p = new Player();
      p.reset({});
      p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: false });
      p.lawful = false;
      const Q = PROFILES[sec.profile];
      p.setLimits({ left: Q.xmin, right: Q.xmax, shoulder: 99, lanes: Q.lanes.map((q) => q.x), vmax: Infinity, back: -1e9 });
      p.s = s0;
      p.sFar = s0;
      p.x = xo;
      p.speed = vP * KMH;
      const a = D.spawn(trip.cur, s0 + 150, sec);
      a.speed = vC * KMH;
      a.pace = 1;
      const b = D.spawn(trip.cur, a.s + a.len / 2 + 4.5 / 2 + 3 + folge * vC * KMH, sec);
      b.speed = vC * KMH;
      b.pace = 1;
      const r = { rempler: 0, ueber: 0, radFehler: 0 };
      for (let t = 0; t < 12; t += DT) {
        const { s, rad, m } = b;
        p.update(DT, { steer: 0, throttle: r.rempler ? 0 : 0.3, brake: r.rempler ? 1 : 0 }, { reverse: true });
        for (const e of bild(D, p, t)) if (e.type === 'crash' && p.collide(e)) r.rempler++;
        // Die zurückgelegte Strecke zählt auch dann, wenn der Abstand zum Ersten berichtigt wurde.
        // Auf einer schrägen Bahn ist der Weg länger als seine Projektion auf die Straße.
        if (D.cars.includes(b)) r.radFehler = Math.max(r.radFehler, Math.abs(b.rad - rad - (b.s - s) * Math.hypot(1, m)));
        if (D.cars.includes(a) && D.cars.includes(b)) r.ueber = Math.max(r.ueber, (a.len + b.len) / 2 - (b.s - a.s));
      }
      return r;
    };
    const lagenF = [[50, 80, 1], [50, 80, 1.4], [30, 60, 1.2], [80, 90, 1.2]];
    const F1 = lagenF.map(([vP, vC, folge]) => lageF(Gegenverkehr, vP, vC, folge));
    ok(F1.every((r) => r.radFehler < 1e-8), `Frontalunfall: Der Radweg des Hintermanns weicht um bis zu ${f1(100 * Math.max(...F1.map((r) => r.radFehler)), 2)} cm ab`);
    // Am Brunnenplatz fährt er schräg. Werden 12 cm längs der Straße und 5 cm quer zurückgenommen,
    // muss der Radweg um 13 cm berichtigt werden, auf beiden Seiten des Bogens.
    for (const m of [-5 / 12, 5 / 12]) {
      const hinten = { s: 104.88, rad: 200, len: 4.5, speed: 2, m };
      G.netz(hinten, { s: 100, len: 4.5, speed: 0 });
      ok(hinten.s === 105 && Math.abs(hinten.rad - 200.13) < 1e-8, `Brunnenplatz: Bei Neigung ${m} zählt das Rad ${f1(100 * (hinten.rad - 200))} statt 13 cm`);
    }
    const F0 = lagenF.map(([vP, vC, folge]) => lageF(OhneNetz, vP, vC, folge));
    zeige(`Lage F (frontal in den Ersten von zweien): Rempler ${F1.map((r) => r.rempler).join('/')}, die beiden stecken höchstens ${f1(Math.max(...F1.map((r) => r.ueber)), 2)} m ineinander (ohne Netz ${f1(Math.max(...F0.map((r) => r.ueber)), 2)} m)`);
    ok(F1.every((r) => r.rempler >= 1 && r.ueber <= 0), `Frontal in den Ersten von zweien: Der Hintermann steckt bis zu ${f1(Math.max(...F1.map((r) => r.ueber)), 2)} m im Verunfallten (Rempler ${F1.map((r) => r.rempler).join('/')})`);
    ok(F0.some((r) => r.ueber > 1), `Gegenprobe Lage F: Ohne das Netz steckt der Hintermann nicht im Verunfallten (${f1(Math.max(...F0.map((r) => r.ueber)), 2)} m) – die Lage oben prüft nichts`);
  }
  Math.random = alt;
}

// --- Teil 4: gebaute Lagen ---------------------------------------------------------------------------------------------
/**
 * Jede Regel einzeln, auf leerer Autobahn mit genau den Wagen, um die es geht (buehne im Labor: feste Fahrer, kein
 * Nachschub, kein Würfel). Zu jeder Lage gehört ihre Gegenprobe – dieselbe Lage mit ausgeschalteter Regel (eine
 * Unterklasse des Verkehrs, die eine Methode überschreibt, oder ein Fahrer ohne die Eigenschaft): Dort muss die
 * Prüfung anschlagen. Wo sich eine Regel nicht einzeln ausschalten lässt, steht dabei, an welchem Stand sie rot war.
 * Zahlen in den Grenzen tragen ihre Herkunft; „gemessen“ heißt: mit `--teil=4 --zahlen` am 17.12.2026.
 */
function teil4() {
  // Auf jeder Achse beider Wagen die Strecke zwischen ihren gedrehten Kästen.
  // Die größte Lücke genügt, damit auch die Ecken aneinander vorbeikommen.
  function abstand(p, c) {
    let frei = -Infinity;
    for (const winkel of [p.yaw, c.gier]) {
      for (const a of [winkel, winkel + Math.PI / 2]) {
        const r = (o, g) => (Math.abs(Math.cos(a - g)) * o.w + Math.abs(Math.sin(a - g)) * o.len) / 2;
        const d = (c.x - p.x) * Math.cos(a) - (c.s - p.s) * Math.sin(a);
        frei = Math.max(frei, Math.abs(d) - r(p, p.yaw) - r(c, c.gier));
      }
    }
    return frei;
  }

  console.log('4. Gebaute Lagen:');
  const { FAHRER, fahrerFuer } = F;
  const DT = 1 / 60;
  /** Lücke von Stoßstange zu Stoßstange zwischen dem Hinteren und dem Vorderen (m). */
  const luecke = (hinten, vorn) => vorn.s - hinten.s - (vorn.len + hinten.len) / 2;
  /** Mini Adam für eine Lage: bei s auf Spur lane (auch 2,5: zwischen zwei Spuren) mit kmh. */
  const adam = (s, lane, kmh) => ({ s, x: LANE(lane), speed: kmh * KMH, v: kmh * KMH, len: 4.7, w: 1.9 });

  // Die festen Fahrer der Bühne sind die Mitte ihres Typs (sonst prüften die Lagen Fahrer, die es im Spiel nicht gibt)
  {
    const reihe = (werte) => {
      let i = 0;
      return () => werte[Math.min(i++, werte.length - 1)];
    };
    const gleich = (a, b) => Object.keys(a).every((k) => (typeof a[k] === 'number' ? Math.abs(a[k] - b[k]) < 1e-9 : a[k] === b[k]));
    // (der erste Wurf wählt den Typ: 0,2 liegt im Anteil der „normalen“; danach die Mitte jeder Spanne)
    ok(gleich(pkwFahrer(), fahrerFuer('kompakt', reihe([0.2, 0.5]))) && gleich(lkwFahrer(), fahrerFuer('lkw', () => 0.5)), 'Die festen Fahrer der Bühne (verkehrslabor.mjs) sind nicht mehr die Mitte ihres Typs in fahrer.js');
  }

  // Neben einem, der herüber will: Was der eigene Vordermann verlangt, bleibt. Ein Wagen rollt auf einen Stehenden zu;
  // neben dem steht einer und blinkt auf seine Spur. Für den Blinkenden bremst er höchstens bequem, und dem Stehenden
  // kommt er nicht näher als ohne ihn. (Vor dem Zweiten Blick: rot – was er für den Blinkenden tat, ersetzte, was
  // sein Vordermann verlangte: Mit 13 m/s bremste er zu spät und dann mit 9,5 m/s² bis auf einen halben Meter.)
  {
    const fahrt = (v, d, naeher) => {
      const B = buehne();
      const a = B.auto(0, 3, v / KMH, { wunsch: 120, bleibt: true });
      const vorn = B.auto(d, 3, 0, { wunsch: 0, bleibt: true });
      if (naeher !== null) B.auto(d - naeher, 2, 0, { wunsch: 0, bleibt: true }).will = 3;
      let staerkste = 0;
      let eng = Infinity;
      B.spiele(40, () => {
        staerkste = Math.min(staerkste, a.acc);
        eng = Math.min(eng, luecke(a, vorn));
      });
      return { staerkste, eng };
    };
    let n = 0;
    let schaerfer = 0;
    let naeher = 0;
    let schlimmste = 0;
    let engste = Infinity;
    const bequem = pkwFahrer().b;
    for (const v of [9, 11, 13, 16, 20]) {
      for (const d of [35, 45, 60, 80, 110]) {
        const ohne = fahrt(v, d, null);
        // (der Blinkende steht 8, 3 oder 0 m näher als der Vordermann: In jedem Fall sieht er ihn zuerst)
        for (const um of [8, 3, 0]) {
          const mit = fahrt(v, d, um);
          n++;
          // für den Blinkenden bremst er höchstens bequem; mehr nur, wenn es sein Vordermann auch ohne den verlangt
          const mehr = Math.min(ohne.staerkste, -bequem) - mit.staerkste;
          if (mehr > 0.05) schaerfer++;
          if (mit.eng < ohne.eng - 0.3) naeher++;
          schlimmste = Math.max(schlimmste, mehr);
          engste = Math.min(engste, mit.eng);
        }
      }
    }
    zeige(`neben einem Blinkenden: in ${n} Lagen höchstens ${f1(schlimmste, 2)} m/s² schärfer gebremst als bequem oder als ohne ihn, engster Abstand ${f1(engste, 2)} m`);
    ok(schaerfer === 0 && naeher === 0, `Neben einem, der herüber will: in ${schaerfer} von ${n} Lagen schärfer gebremst als bequem und als ohne ihn (um bis zu ${f1(schlimmste, 2)} m/s²), in ${naeher} dem Vordermann näher gekommen`);
  }

  // Rechts wird nicht überholt – bis die Geduld ausgeht. Auf der dritten Spur fährt einer 120 und bleibt dort; rechts
  // daneben kommt einer mit 150 von hinten. Er bleibt so lange schräg hinter ihm, wie seine Geduld reicht, und fährt
  // dann vorbei. Gegenprobe: ohne die Regel fährt er gleich vorbei – daran wird gemessen, wie lange er gewartet hat.
  {
    const vorbei = (Verkehr, geduld) => {
      const B = buehne({ Verkehr });
      const links = B.auto(0, 2, 120, { fahrer: { rechts: 0 }, bleibt: true });
      const c = B.auto(-90, 3, 150, { fahrer: { geduld } });
      let wann = Infinity;
      B.spiele(90, (t) => {
        if (c.s > links.s + 5) {
          wann = t;
          return false;
        }
      });
      return wann;
    };
    class OhneRegel extends LaborVerkehr {
      regelGilt() {
        return false;
      }
    }
    const gleich = vorbei(OhneRegel, 11);
    const wartet = [11, 20].map((g) => vorbei(LaborVerkehr, g) - gleich);
    zeige(`rechts vorbei: ohne Regel nach ${f1(gleich)} s; mit Geduld 11 s um ${f1(wartet[0])} s später, mit Geduld 20 s um ${f1(wartet[1])} s`);
    // (er wartet seine Geduld ab: mindestens neun Zehntel davon – die Uhr läuft ab, sobald er gebunden ist – und nicht
    // mehr als die Hälfte länger; gemessen 11,6 und 20,4 s)
    ok(gleich < 20 && wartet[0] >= 0.9 * 11 && wartet[0] <= 1.5 * 11 && wartet[1] >= 0.9 * 20 && wartet[1] <= 1.5 * 20, `Rechts wird nicht überholt: Mit Geduld 11 s wartet er ${f1(wartet[0])} s, mit Geduld 20 s ${f1(wartet[1])} s (ohne die Regel ist er nach ${f1(gleich)} s vorbei)`);
  }

  // Rechtsfahrgebot: Ein Wagen allein auf der zweiten Spur von links fährt nach rechts, bis er ganz rechts ist.
  // Gegenprobe: Ein Fahrer, den nichts nach rechts zieht (der Mittelspur-Schleicher, rechts 0), bleibt.
  {
    const nachRechts = (rechts) => {
      const B = buehne();
      const c = B.auto(0, 1, 130, { fahrer: { rechts } });
      let wann = Infinity;
      B.spiele(60, (t) => {
        if (c.lane === 3 && !c.change) {
          wann = t;
          return false;
        }
      });
      return wann;
    };
    const t = nachRechts(0.3);
    zeige(`Rechtsfahrgebot: nach ${f1(t)} s ganz rechts`);
    // (zwei Wechsel mit Blinken, Hinüberziehen und der Ruhe danach dauern höchstens 22 s: zuerst bis zu 2,5 s bis zum
    // ersten Blick, je Wechsel 1,6 s blinken und 3,6 s hinüber, dazwischen 7 s Ruhe und 1,6 s bis zum nächsten Blick)
    ok(t < 30, `Rechtsfahrgebot: Der Wagen ist nach ${f1(t)} s noch nicht ganz rechts`);
    ok(nachRechts(0) === Infinity, 'Rechtsfahrgebot, Gegenprobe (Fahrer, den nichts nach rechts zieht): Er fuhr trotzdem nach rechts');
  }

  // Der Mittelspur-Schleicher schleicht neben der rechten Spur, nicht weiter links: Allein auf der linkesten Spur
  // fährt auch er, den sonst nichts nach rechts zieht, zwei Spuren nach rechts – und bleibt dann dort (auf die rechte
  // zieht ihn nichts). Gegenprobe: ohne den Zug von den Überholspuren (FAHRER.linksWeg 0) bleibt er ganz links. So
  // war es bis zum 17.12.2026: Im Labor sammelten sich die Schleicher links, und die Schnellen kamen in einem von 24
  // Läufen nur auf 144 km/h – daran fiel die Grenze `schnelle` unten auf. Zog es sie nur von der linkesten Spur,
  // sammelten sie sich auf der daneben: der schnellsten, die Mini Adam ohne Freischaltung hat.
  {
    const schleicht = () => {
      const B = buehne();
      const c = B.auto(0, 0, 113, { fahrer: { art: 'schleicher', rechts: 0, hoef: 0 } });
      let da = Infinity;
      let links = 0;
      let rechts = false;
      B.spiele(90, (t) => {
        if (da === Infinity && c.lane === 2 && !c.change) da = t;
        if (da < Infinity && c.lane < 2) links += DT;
        if (c.lane > 2) rechts = true;
      });
      return { da, links, rechts };
    };
    const r = schleicht();
    const alt = FAHRER.linksWeg;
    FAHRER.linksWeg = 0;
    const g = schleicht();
    FAHRER.linksWeg = alt;
    zeige(`Schleicher allein ganz links: nach ${f1(r.da)} s neben der rechten Spur${r.rechts ? ', danach weiter nach rechts' : ''}${r.links ? `, danach ${f1(r.links)} s wieder links davon` : ''} (ohne den Zug: ${f1(g.da)} s)`);
    // (zwei Wechsel, jeder höchstens 8 s: bis zu 2,5 s bis zum ersten Blick, 1,6 s blinken, 3,6 s hinüber – und
    // dazwischen die Ruhe nach einem Wechsel, FAHRER.ruhe: bis zu 7 s)
    ok(r.da < 30 && !r.rechts && r.links === 0, `Schleicher allein ganz links: nach ${f1(r.da)} s neben der rechten Spur${r.rechts ? ', und dann weiter nach rechts (dort soll er bleiben)' : ''}${r.links ? `, und dann ${f1(r.links)} s wieder links davon` : ''}`);
    ok(alt > 0 && g.da === Infinity, 'Schleicher ganz links, Gegenprobe (ohne den Zug von den Überholspuren): Er räumte sie trotzdem');
  }

  // Lkw bleiben auf den beiden rechten Spuren: Zwei Lkw fahren mit 60 nebeneinander, dahinter kommt einer mit 88. Er
  // kann nicht vorbei und bleibt trotzdem rechts. Gegenprobe: Dürfte er jede Spur benutzen, überholte er links.
  {
    const dahinter = (Verkehr) => {
      const B = buehne({ Verkehr });
      B.auto(0, 2, 60, { kind: 'lkw', bleibt: true });
      B.auto(0, 3, 60, { kind: 'lkw', bleibt: true });
      const c = B.auto(-120, 2, 88, { kind: 'lkw' });
      let links = 0;
      B.spiele(90, () => {
        if (c.lane < 2 || (c.change && c.change.to < 2)) links += DT;
      });
      return links;
    };
    class Ueberall extends LaborVerkehr {
      linkeste() {
        return 0;
      }
    }
    const l = dahinter(LaborVerkehr);
    const g = dahinter(Ueberall);
    zeige(`Lkw hinter zwei Lkw nebeneinander: ${f1(l)} s auf den linken Spuren (dürfte er überall fahren: ${f1(g)} s)`);
    ok(l === 0, `Lkw bleiben rechts: Der Lkw fuhr ${f1(l)} s auf den beiden linken Spuren`);
    ok(g > 5, `Lkw bleiben rechts, Gegenprobe (jede Spur erlaubt): Er fuhr nur ${f1(g)} s links – die Lage zwingt ihn nicht hinüber`);
  }

  // Achtsame ziehen nicht in Mini Adam hinein und scheren erst mit Abstand vor ihm ein: Er fährt 130 auf der dritten
  // Spur, links neben ihm einer mit 135, den es nach rechts zieht. Der fährt an ihm vorbei und zieht erst hinüber,
  // wenn vor Mini Adam Platz ist (mindestens eine halbe Sekunde seiner Fahrt, VOR_SPIELER.normal.zeit: 18 m).
  // Gegenprobe: Ist Mini Adam für Spurwahl und Seitenblick Luft, zieht er gleich hinüber – neben ihm, oft in ihn hinein.
  {
    const WEG = { s: -1e9, x: -1e4, speed: 0, acc: 0, len: 0, w: 0, isPlayer: true };
    const neben = (Verkehr) => {
      const P = adam(0, 2, 130);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-2, 1, 135);
      let platz = null;
      let rempler = 0;
      B.spiele(40, (t, ev) => {
        for (const e of ev) if (e.type === 'crash') rempler++;
        if (platz === null && c.change && c.change.to === 2 && Math.abs(c.x - LANE(1)) > 0.05) platz = luecke(P, c);
      });
      return { platz, rempler };
    };
    class Luft extends LaborVerkehr {
      umfeld(R, c, lane, U) {
        const P = R.P;
        R.P = WEG;
        try {
          return super.umfeld(R, c, lane, U);
        } finally {
          R.P = P;
        }
      }

      nebenan(R, c, to) {
        const P = R.P;
        R.P = WEG;
        try {
          return super.nebenan(R, c, to);
        } finally {
          R.P = P;
        }
      }
    }
    const r = neben(LaborVerkehr);
    const g = neben(Luft);
    zeige(`neben Mini Adam: schert mit ${f1(r.platz ?? NaN)} m Platz vor ihm ein, ${r.rempler} Bilder mit Rempler (Mini Adam ist Luft: ${f1(g.platz ?? NaN)} m, ${g.rempler})`);
    ok(r.platz !== null && r.platz >= F.VOR_SPIELER.normal.zeit * 130 * KMH && r.rempler === 0, `Neben Mini Adam: Der Achtsame scherte mit ${f1(r.platz ?? NaN)} m Platz vor ihm ein (${r.rempler} Bilder mit Rempler)`);
    // (ob er ihn dabei berührt, hängt an Zehntelsekunden: Er ist 5 km/h schneller und beim Hinüberziehen oft gerade
    // eben vorbei – die Rüttel-Probe zeigte beides. Die Eigenschaft ist der Platz, nicht der Rempler.)
    ok(g.platz !== null && g.platz < 0, `Neben Mini Adam, Gegenprobe (er ist für Spurwahl und Seitenblick Luft): eingeschert mit ${f1(g.platz ?? NaN)} m Platz, ${g.rempler} Bilder mit Rempler`);
  }

  // Auffahrschutz: Mini Adam fährt 36 km/h und ist mit einem Mal 14 m vor einem, der mit 144 km/h kommt (in der Lage
  // ohne Übergang von der Nachbarspur: Es geht um das, was danach geschieht). Der kann nicht mehr halten – er wird
  // hinter ihn gesetzt, statt dass es als Rempler zählt. Gegenprobe: ohne den Schutz rumst es von hinten.
  {
    const schneiden = (Verkehr) => {
      const P = adam(0, 2, 36);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-14, 1, 144);
      let rempler = 0;
      B.spiele(6, (t, ev) => {
        if (t > 0.1) P.x = LANE(1);
        for (const e of ev) if (e.type === 'crash') rempler++;
      });
      return { rempler, luft: luecke(c, P), kmh: c.speed / KMH };
    };
    class Ungeschont extends LaborVerkehr {
      schont() {
        return false;
      }
    }
    const r = schneiden(LaborVerkehr);
    const g = schneiden(Ungeschont);
    zeige(`Auffahrschutz: ${r.rempler} Rempler, der Schnelle fährt danach ${f1(r.luft, 2)} m hinter ihm mit ${f1(r.kmh, 0)} km/h (ohne Schutz ${g.rempler} Bilder mit Rempler)`);
    ok(r.rempler === 0 && r.luft > 0 && r.kmh < 60, `Auffahrschutz: ${r.rempler} Rempler, der Schnelle ist ${f1(r.luft, 2)} m hinter Mini Adam und fährt ${f1(r.kmh, 0)} km/h`);
    ok(g.rempler > 0, 'Auffahrschutz, Gegenprobe (ohne den Schutz): kein Rempler – die Lage verlangt ihn gar nicht');
  }

  // #541. Der stehende Lkw gibt die Spur mit der Mitte frei. Sein Heck steht
  // noch darin. Mit geradem Lkw reicht der Platz auch ohne Bremsen.
  for (const gegen of [false, true]) for (const wechsel of [false, true]) {
    const begegnung = (winkel) => {
      const B = buehne({ spieler: adam(6500, 2, 0) });
      B.spiele(DT);
      const auto = gegen ? B.gegen : B.auto;
      const dir = gegen ? -1 : 1;
      const l = auto(B.P.s - dir * 12, wechsel ? 3 : 2, 0, { bleibt: true, kind: 'lkw' });
      if (wechsel) B.wechsle(l, 2, { k: 0.68, blinken: 0, fest: true });
      else l.x = LANE(3) - 2.9;
      l.gier = -winkel * Math.PI / 180;
      const c = auto(B.P.s - dir * 58, 3, 38, { bleibt: true });
      const beob = new Beobachter();
      B.spiele(7, (t, ev) => beob.bild(B.tr, B.P, DT, t, ev));
      const n = (b) => gegen ? b.m.geister : b.m.ineinander;
      const beruehrt = n(beob);
      const vorbei = dir * (c.s - l.s);
      // Den Pkw genau ans schräge Heck stellen. Der alte Beobachter sah auch
      // jetzt keinen Kontakt, weil er beide Wagen gerade rechnete.
      l.x = LANE(3) - 2.9;
      l.gier = -winkel * Math.PI / 180;
      c.x = LANE(3);
      c.gier = 0;
      c.s = l.s - dir * 9.4;
      const probe = new Beobachter();
      probe.bild(B.tr, B.P, DT, B.t + DT, []);
      return { beruehrt, probe: n(probe), vorbei };
    };
    const schief = begegnung(9);
    const gerade = begegnung(0);
    const fall = (gegen ? 'Gegenfahrbahn' : 'eigene Fahrbahn') + (wechsel ? ' im Wechsel' : ' nach dem Wechsel');
    ok(!schief.beruehrt && schief.vorbei < -11, fall + ' am schrägen Heck des Lkw warten');
    ok(!gerade.beruehrt && gerade.vorbei > 20, fall + ' ohne Umweg am geraden Lkw vorbei');
    ok(schief.probe === 1 && gerade.probe === 0, fall + ' Gegenprobe an der Ecke des Hecks');
  }
  {
    // #541. Bei einem Spurwechsel reichen die Ecken schon vor die Flanke
    // von Mini Adam, obwohl zwischen den ungedrehten Wagen noch Platz ist.
    for (const hz of [20, 30, 60]) {
      const dt = 1 / hz;
      for (const [lage, spur] of [
        ['Bug', 2], ['Zurück', 1], ['Überholen', 3], ['Parallel', 3], ['Vorbeiziehen', 3],
        ['Hinterher', 3], ['Zu dicht', 2], ['Schon unterwegs', 3], ['Mittig', 2], ['Rechts versetzt', 2], ['Aufschließen', 2],
        ['Megafon', 2], ['Baustelle', 2], ['Ausfahrt', 3],
      ]) {
        const bug = lage === 'Bug';
        const abbruch = bug || lage === 'Zurück';
        const eng = lage === 'Parallel' || lage === 'Vorbeiziehen';
        const bau = lage === 'Baustelle';
        const pflicht = bau || lage === 'Ausfahrt';
        const tempo = bug ? 0 : 30;
        const von = bau ? 1 : 2;
        const p = new Player();
        p.reset({});
        p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: true });
        p.s = p.sFar = abbruch ? 0 : 1000;
        p.speed = p.cruiseSet = tempo * KMH;
        p.x = LANE(abbruch ? 2.5 : von);
        const b = buehne({ spieler: p, keim: abbruch ? 1 : 4 });
        const v = lage === 'Vorbeiziehen' ? tempo - 2 : tempo;
        const c = b.auto(p.s + 10, von, v, { kind: bau ? 'kompakt' : 'lkw', wunsch: abbruch ? 85 : v });
        const laenge = (p.len + c.len) / 2;
        if (abbruch) {
          // Neben Adam zieht der Lkw zurück und wartet, bis die Reihe durch ist.
          c.s = (bug ? -1 : 1) * (laenge - 0.3);
          if (!bug) b.auto(c.s + c.len + 3.5 + tempo * KMH * 1.7, 2, tempo, { kind: 'lkw', bleibt: true });
          b.wechsle(c, 1, { blinken: 0, k: 0.3 });
          for (let i = 0; i < (bug ? 13 : 11); i++) {
            b.auto(bug ? 10 - i * 20 : 20 - i * 25, 1, bug ? 30 : 50, { bleibt: true, fahrer: { careless: true } });
          }
        } else if (eng || lage === 'Überholen') {
          // Wenn Adam mit 30 am Lkw mit 28 vorbeizieht, liegt seine hintere
          // Tür noch neben dem Auflieger, als sich der Lkw zu drehen beginnt.
          c.s = p.s + (lage === 'Vorbeiziehen' ? 1.3 : laenge - (eng ? 3 : 4));
          p.x -= (p.w + c.w) / 2 + (eng ? 0.01 : 0.3);
          if (eng) b.beginne(c, 3);
          else b.auto(c.s + c.len + 4 + tempo * KMH * 1.7, 2, tempo, { kind: 'lkw', bleibt: true });
        } else {
          // 40 cm reichen selbst mit schrägem Heck. Bei 1 cm muss er den
          // Versuch abbrechen oder vor einer Sperrung rechtzeitig bremsen.
          p.x += lage === 'Mittig' ? 0 : lage === 'Rechts versetzt' ? 1.2 : -0.2;
          c.s = p.s + laenge + (lage === 'Hinterher' ? 0.4 : 0.01);
          // 31,8 km/h bei eingestellten 30. Adam rollt auf wenige
          // Zentimeter heran, während der Lkw noch blinkt.
          if (lage === 'Aufschließen') {
            p.speed += 0.5;
            c.s = p.s + laenge + 0.6;
          }
          // Gleiche Geschwindigkeit und 1 cm Luft, aber schon eingeschlagen.
          // Nur flacher lenken kostet den Lkw hier fast eine Minute.
          if (lage === 'Schon unterwegs') b.wechsle(c, 3, { k: 0.1, blinken: 0 });
          if (lage === 'Megafon') ok(b.tr.megafon(p) === 1, 'Megafon erreicht den Lkw');
          if (bau) b.tr.work = { s0: c.s + 70 };
          if (lage === 'Ausfahrt') b.tr.end = autobahnEnde(c.s + 300);
        }
        let frei = Infinity, rand = Infinity, rueck = false, begonnen = !!c.change, bremst = false;
        for (let i = 0; i < (abbruch ? 70 : lage === 'Schon unterwegs' ? 15 : 40) * hz; i++) {
          if (abbruch) p.s += p.speed * dt;
          else p.update(dt, { steer: 0, throttle: 0, brake: bremst ? 1 : 0 });
          b.tr.update(dt, (i + 1) * dt, p, b.env);
          frei = Math.min(frei, abstand(p, c));
          if (pflicht) {
            bremst ||= c.brake;
            const links = bau ? bauLeftLogical(c.s - b.tr.work.s0) : b.tr.end.openLeft(c.s);
            rand = Math.min(rand, c.x - c.w / 2 - links);
          }
          if (c.change) {
            begonnen = true;
            rueck ||= c.change.rueck;
          } else if (begonnen && (!pflicht || c.lane === spur)) break;
        }
        ok(begonnen && !c.change && c.lane === spur && rueck === abbruch && frei > 0 && rand > 0 && (!pflicht || bremst),
          `Spurwechsel neben Adam, ${lage} bei ${hz} Bildern/s: Spur ${c.lane}, noch im Wechsel ${!!c.change}, Rückzug ${rueck}, ${frei} m zu Adam, ${rand} m zur Sperre, gebremst ${bremst}`);
      }
    }
  }
  // #541. Der Lkw schert im Kriechen aus. Auch wenn der Hintermann noch
  // nicht auf gleicher Höhe ist, braucht der Lkw Zeit zum Anhalten. Seine
  // linke vordere Ecke stand beim Vorbeifahren bis zu 26 cm im Kombi.
  for (const careless of [false, true]) for (const [rain, ab, k] of [[1, 45, 0.22], [0, 50, 0.224]]) {
    const B = buehne({ env: { difficulty: 1, leftOpen: false, rain } });
    const l = B.auto(6500, 2, 1.8, { kind: 'lkw', wunsch: 85 });
    B.wechsle(l, 1, { k, blinken: 0 }).eng = true;
    l.gier = -0.1;
    l.steig = Math.tan(l.gier);
    const c = B.auto(6500 - ab, 1, 95, { kind: 'kombi', wunsch: 140, bleibt: true, fahrer: { careless } });
    let luft = Infinity;
    B.spiele(8, () => {
      const cos = Math.cos(l.gier), sin = Math.sin(l.gier);
      const s = l.s + (l.len * cos + l.w * sin) / 2;
      if (Math.abs(c.s - s) < c.len / 2) {
        const x = l.x + (l.len * sin - l.w * cos) / 2;
        luft = Math.min(luft, x - c.x - c.w / 2);
      }
    });
    ok(Number.isFinite(luft) && luft > 0 && c.s > l.s + 20,
      `Vorbeifahrt am Bug des Lkw, Kombi ${careless ? 'unachtsam' : 'achtsam'}: ${luft} m Luft bei ${ab} m Abstand`);
  }
  {
    // Der Lkw hat die Spur schon so weit belegt, dass der zweite Lkw
    // dahinter bleiben muss. Wartet der erste zu früh, schwenkt sein Heck
    // nach fünf Sekunden beim Abbruch des Wechsels in den Hintermann.
    const B = buehne({ env: { difficulty: 1, leftOpen: false, rain: 1 } });
    const l = B.auto(6500, 2, 9.75, { kind: 'lkw', wunsch: 85 });
    B.wechsle(l, 3, { k: 0.29, blinken: 0 }).eng = true;
    l.gier = 0.19;
    l.steig = Math.tan(l.gier);
    B.auto(6465.5, 3, 67, { kind: 'lkw', wunsch: 85, bleibt: true, fahrer: { careless: true } });
    const beob = new Beobachter();
    B.spiele(12, (t, ev) => beob.bild(B.tr, B.P, DT, t, ev));
    ok(!beob.m.ineinander && !beob.m.ruecksetzer && l.lane === 3 && !l.change, 'Lkw beendet seinen Wechsel vor dem zweiten Lkw ohne Kontakt');
  }
  {
    // Der unachtsame SUV reagiert erst auf das Hindernis selbst. Wartet
    // er damit bis zum Stillstand des Lkw, reicht selbst die Vollbremsung nicht.
    const B = buehne({ env: { difficulty: 1, leftOpen: true, rain: 1 } });
    const l = B.auto(6500, 2, 7.35, { kind: 'lkw', wunsch: 85 });
    B.wechsle(l, 1, { k: 0.15, blinken: 0 }).eng = true;
    l.gier = -0.117;
    l.steig = Math.tan(l.gier);
    const c = B.auto(6448, 1, 62, { kind: 'suv', wunsch: 115, bleibt: true, fahrer: { careless: true } });
    const beob = new Beobachter();
    B.spiele(10, (t, ev) => beob.bild(B.tr, B.P, DT, t, ev));
    ok(!beob.m.ineinander && !beob.m.ruecksetzer && l.lane === 1 && l.s > c.s + (l.len + c.len) / 2, 'Der SUV bleibt hinter dem einscherenden Lkw');
  }
  for (const seite of [-1, 1]) {
    // Die Limousine steht schon neben dem Heck. Beim Zurückziehen nach
    // fünf Sekunden darf der Lkw sie nicht mit dem Heck streifen.
    const B = buehne({ env: { difficulty: 1, leftOpen: false, rain: 0 } });
    const l = B.auto(6500, 2, 0, { kind: 'lkw', wunsch: 85 });
    const ch = B.wechsle(l, 2 + seite, { k: 0.313, blinken: 0 });
    ch.eng = ch.wartet = true;
    ch.warteT = 3;
    l.gier = seite * 0.0857;
    l.steig = Math.tan(l.gier);
    const c = B.auto(6492.4, 2 + seite, 0, { kind: 'limo', wunsch: 116, bleibt: true, fahrer: { careless: true } });
    const beob = new Beobachter();
    let luft = Infinity;
    B.spiele(18, (t, ev) => {
      beob.bild(B.tr, B.P, DT, t, ev);
      if (ch.rueck && Math.abs(c.s - l.s) < (l.len + c.len) / 2) {
        const heck = l.x + (seite * l.w * Math.cos(l.gier) - l.len * Math.sin(l.gier)) / 2;
        luft = Math.min(luft, seite * (c.x - heck) - c.w / 2);
      }
    });
    ok(Number.isFinite(luft) && luft > 0 && !beob.m.ineinander && !beob.m.ruecksetzer && c.speed > 1 && l.speed > 1,
      `Lkw zieht zurück, Limousine auf Spur ${2 + seite}: ${luft} m am Heck`);
  }
  {
    // Zwei Wagen ziehen aus dem Stand nach links. Beim ursprünglichen Fehler
    // überschneiden sich Transporter und Lkw bei 197,43 s um 41 cm.
    const r = lauf({ keim: 4, minuten: 3.34, fahrer: { kmh: 0, lane: 3 }, schwierig: 0.65, fps: 30 });
    ok(!r.roh.ineinander, 'Stau hinter dem stehenden Tesla auf Spur 3, Kontakt beim Ausscheren');
  }

  // Das Netz unter dem Seil: Stecken zwei Wagen einer Spur ineinander, setzt der Verkehr den Hinteren im selben Bild
  // hinter den Vorderen (einen halben Meter Luft). Gegenprobe: ohne das Netz bleiben sie ineinander.
  {
    const stecken = (Verkehr) => {
      const B = buehne({ Verkehr });
      const a = B.auto(0, 2, 72, { bleibt: true });
      const b = B.auto(3, 2, 72, { bleibt: true });
      B.spiele(DT);
      return luecke(a, b);
    };
    class OhneNetz extends LaborVerkehr {
      netz() {}
    }
    const l = stecken(LaborVerkehr);
    ok(l >= 0.45, `Netz: Zwei Wagen, die ineinander steckten, haben nach einem Bild ${f1(l, 2)} m Luft`);
    ok(stecken(OhneNetz) < 0, 'Netz, Gegenprobe (ohne Netz): Die beiden stecken nicht mehr ineinander – die Lage prüft nichts');
  }

  // Am Stauende: Hinter einem stehenden Wagen kommen drei Kompakte mit je 54 cm Luft an. Noch steht jeder
  // für sich. Beim Bremsen muss die Korrektur im selben Bild bis zum letzten reichen, auch hinter Mini Adam.
  // Auf e92d48e überlappten sich zwei um bis zu 94 cm, je nachdem, wer zuerst eingesetzt wurde.
  for (const vorn of ['Auto', 'Gegenfahrbahn', 'Mini Adam']) {
    const gegen = vorn === 'Gegenfahrbahn';
    const dir = gegen ? -1 : 1;
    const P = vorn === 'Mini Adam' ? adam(0, 2, 0) : null;
    for (const reihenfolge of [[0, 1, 2, 3], [3, 2, 1, 0], [1, 3, 0, 2]]) {
      const B = buehne({ spieler: P });
      const wagen = [];
      for (const i of reihenfolge) {
        const s = i ? -dir * (6 + (i - 1) * 4.8) : 0;
        wagen[i] = !i && P ? P : (gegen ? B.gegen : B.auto)(s, 2, i ? 144 : 0, { bleibt: true });
      }
      let eng = Infinity;
      let rempler = 0;
      B.spiele(0.5, (t, ev) => {
        for (let i = P ? 2 : 1; i < wagen.length; i++) {
          const a = wagen[i - 1];
          const b = wagen[i];
          eng = Math.min(eng, gegen ? luecke(a, b) : luecke(b, a));
        }
        rempler += ev.filter((e) => e.type === 'crash').length;
      });
      ok(eng >= 0.5 - 1e-6 && !rempler, `Stauende hinter ${vorn} (${reihenfolge}): ${f1(eng, 3)} m Luft, ${rempler} Rempler`);
    }
  }

  // Rücksicht auf den Blinkenden: Einer fährt 90, rechts vor ihm (34 m) fährt einer 80 und blinkt 1,6 s lang herüber.
  // Solange der blinkt, nimmt er Gas weg; wenn der drüben ist, hat er mehr Abstand als einer, der den Blinker nicht
  // sieht (Gegenprobe: Der fährt weiter und muss danach kräftiger bremsen).
  {
    const laesstHinein = (Verkehr) => {
      const B = buehne({ Verkehr });
      const a = B.auto(0, 2, 90, { bleibt: true });
      const b = B.auto(34, 3, 80, { bleibt: true });
      B.spiele(1);
      B.wechsle(b, 2, { blinken: 1.6 });
      let lupft = 0;
      let eng = Infinity;
      let staerkste = 0;
      B.spiele(12, () => {
        if (b.change && b.change.t < b.change.delay) lupft = Math.min(lupft, a.acc);
        if (b.lane === 2) eng = Math.min(eng, luecke(a, b));
        staerkste = Math.min(staerkste, a.acc);
      });
      return { lupft, eng, staerkste };
    };
    class OhneBlick extends LaborVerkehr {
      voraus(R, c) {
        const V = super.voraus(R, c);
        V.weich = null;
        return V;
      }
    }
    const r = laesstHinein(LaborVerkehr);
    const g = laesstHinein(OhneBlick);
    zeige(`Blinker rechts voraus: Gas weg bis ${f1(r.lupft, 2)} m/s², danach ${f1(r.eng)} m Abstand, stärkste Bremsung ${f1(-r.staerkste, 2)} m/s² (ohne Blick auf den Blinker: ${f1(g.lupft, 2)} m/s², ${f1(g.eng)} m, ${f1(-g.staerkste, 2)} m/s²)`);
    // (Gas weg heißt: mindestens 0,5 m/s² Verzögerung, nie mehr als bequem – f.b 2,8; der Abstand danach ist um
    // mindestens 3 m größer als ohne Rücksicht, gemessen 23,6 gegen 16,6 m)
    ok(r.lupft < -0.5 && r.staerkste >= -2.8 - 0.05 && r.eng > g.eng + 3, `Rücksicht auf den Blinkenden: Gas weg bis ${f1(r.lupft, 2)} m/s² (stärkste Bremsung ${f1(-r.staerkste, 2)}), Abstand danach ${f1(r.eng)} m (ohne Rücksicht ${f1(g.eng)} m)`);
    ok(g.lupft > -0.05, `Rücksicht auf den Blinkenden, Gegenprobe (sieht den Blinker nicht): nahm trotzdem Gas weg (${f1(g.lupft, 2)} m/s²)`);
  }

  // Spurwechsel im Regen (#541). Das Wunschtempo so wählen, dass die beiden Wagen auch
  // bei Nässe mit demselben Tempo ankommen. Früher rechnete nur der Fahrer selbst mit
  // dem Regenabstand, die Freigabe und der Schulterblick rechneten durchweg trocken.
  for (const rain of [0, 1]) {
    const env = { difficulty: 0, leftOpen: true, rain };
    const optionen = (kmh) => ({ bleibt: true, wunsch: kmh / (1 - FAHRER.nass.tempo * rain) });
    // 71,5 m frei, 105 gegen 50 km/h. Hinter dem anderen Wagen müsste der Schnellere
    // trocken mit 3,965 m/s² bremsen, bei Regen mit 4,178. Die Grenze ist FAHRER.sicher.
    for (const hinten of [false, true]) {
      const B = buehne({ env });
      const schnell = B.auto(0, hinten ? 2 : 3, 105, optionen(105));
      const langsam = B.auto(85, hinten ? 3 : 2, 50, optionen(50));
      B.spiele(DT);
      langsam.s = schnell.s + 71.5 + (schnell.len + langsam.len) / 2;
      const wechsler = hinten ? langsam : schnell;
      const passt = B.tr.passt(B.tr.hin, wechsler, 2, 'normal');
      // Was würde der Fahrer bei genau dieser Lücke auf der Zielspur tun?
      wechsler.lane = 2;
      wechsler.x = LANE(2);
      const a = B.tr.laengs(B.tr.hin, schnell, DT);
      const wert = `71,5 m frei nach ${hinten ? 'hinten' : 'vorn'}, Regen ${rain}, Wechsel ${passt}, Bremsung ${f1(-a, 3)} m/s²`;
      zeige(wert);
      ok(schnell.vor === langsam && passt === !rain && passt === (a >= -FAHRER.sicher), wert);
    }
    // Nur das Blinken vorgeben, die Freigabe nach 1,2 s entscheidet der Schulterblick.
    // 62,25 m von Mitte zu Mitte lassen dann 41,556 m frei. Im Regen wären 5,349 m/s²
    // nötig statt der erlaubten 5,333. Mit 25 cm mehr oder trocken darf er hinüber.
    for (const abstand of [62.25, 62.5]) {
      const B = buehne({ env });
      const schnell = B.auto(-abstand, 2, 140, optionen(140));
      const langsam = B.auto(0, 3, 90, optionen(90));
      B.wechsle(langsam, 2, { blinken: 1.2, dauer: 3 });
      let quer = 0;
      let bremsung = 0;
      B.spiele(5, () => {
        quer = Math.max(quer, Math.abs(langsam.x - LANE(3)));
        bremsung = Math.max(bremsung, -schnell.acc);
      });
      const wert = `Schulterblick bei ${abstand} m, Regen ${rain}, ${f1(quer, 2)} m zur Seite, Bremsung ${f1(bremsung, 3)} m/s²`;
      zeige(wert);
      ok(rain && abstand === 62.25 ? quer < 0.1 && bremsung < FAHRER.sicher : langsam.lane === 2, wert);
    }
  }

  // Schulterblick: Einer blinkt 1,5 s nach links, während dort ein Schneller (170 gegen 90) von hinten kommt. Vor dem
  // Hinüberziehen schaut er noch einmal – und bleibt. Gegenprobe: ohne den Blick zieht er an (anderthalb Meter weit,
  // dann sieht er ihn neben sich und zieht zurück), und der Schnelle muss stärker bremsen, als ein Wechsel einem
  // anderen zumuten darf (FAHRER.sicher).
  {
    const zieht = (Verkehr) => {
      const B = buehne({ Verkehr });
      const a = B.auto(0, 3, 90, { bleibt: true });
      const c = B.auto(-73, 2, 170, { bleibt: true });
      B.wechsle(a, 2, { blinken: 1.5 });
      let quer = 0;
      let staerkste = 0;
      B.spiele(8, () => {
        quer = Math.max(quer, Math.abs(a.x - LANE(3)));
        staerkste = Math.min(staerkste, c.acc);
      });
      return { quer, staerkste };
    };
    class OhneSchulterblick extends LaborVerkehr {
      passt(R, c, to, weise, U) {
        return weise === 'blick' ? true : super.passt(R, c, to, weise, U);
      }
    }
    const r = zieht(LaborVerkehr);
    const g = zieht(OhneSchulterblick);
    zeige(`Schulterblick: ${f1(r.quer, 2)} m zur Seite, der Schnelle bremst mit höchstens ${f1(-r.staerkste, 2)} m/s² (ohne Blick: ${f1(g.quer, 2)} m, ${f1(-g.staerkste, 2)} m/s²)`);
    ok(r.quer < 0.1 && r.staerkste > -FAHRER.sicher, `Schulterblick: Er zog ${f1(r.quer, 2)} m hinüber, der Schnelle bremste mit ${f1(-r.staerkste, 2)} m/s²`);
    ok(g.quer > 1 && g.staerkste < -FAHRER.sicher, `Schulterblick, Gegenprobe (ohne den Blick): ${f1(g.quer, 2)} m hinüber, der Schnelle bremste mit ${f1(-g.staerkste, 2)} m/s² – die Lage ist nicht knapp genug`);
  }

  // Platz machen: Einer fährt 130 auf der zweiten Spur von links, 40 m hinter ihm einer, der 180 will. Rechts voraus
  // (170 m) fährt ein Langsamerer – von sich aus bliebe er deshalb noch links. Für den Schnelleren räumt er die Spur.
  // Gegenprobe: Ein Fahrer ohne Rücksicht (hoef 0) bleibt.
  {
    const raeumt = (hoef) => {
      const B = buehne();
      const a = B.auto(0, 1, 130, { fahrer: { hoef } });
      B.auto(170, 2, 108, { bleibt: true });
      B.auto(-40, 1, 130, { wunsch: 180, bleibt: true });
      let wann = Infinity;
      B.spiele(7, (t) => {
        if (a.change && a.change.to === 2) {
          wann = t;
          return false;
        }
      });
      return wann;
    };
    const t = raeumt(0.3);
    zeige(`Platz machen: blinkt nach ${f1(t, 2)} s nach rechts`);
    // (binnen 3 s: Der erste Blick auf die Spuren kommt spätestens nach 2,5 s)
    ok(t < 3, `Platz machen: Er räumt die Spur für den Schnelleren hinter ihm nicht (nach ${f1(t, 2)} s)`);
    ok(raeumt(0) === Infinity, 'Platz machen, Gegenprobe (Fahrer ohne Rücksicht): Er räumte die Spur trotzdem');
  }

  // Der Ruf darf die Fahrt zur letzten Ausfahrt nicht umkehren. Auf f8a4fb92 zieht der Wagen in die
  // Sperrfläche, selbst wenn die Spur beim Ruf noch offen ist. Gemessen an seiner linken Seite auf halber Länge.
  {
    const ruf = (kmh, vor, spur, ziel, offen) => {
      const s = Math.min(650, 1000 - vor);
      const B = buehne({ keim: 17, spieler: adam(s - 45, spur, kmh) });
      const { tr, P } = B;
      tr.end = autobahnEnde(1000);
      const c = B.auto(s, spur, kmh);
      B.spiele((1000 - vor - s) / (kmh * KMH));
      const lage = `Megafon ${vor} m vor der Ausfahrt bei ${kmh} km/h`;
      ok(!c.change && c.lane === spur && Math.abs(1000 - c.s - vor) < 0.1 && tr.laneOpen(2, c.s) === offen, `${lage}: Ausgangslage verfehlt`);
      const n = tr.megafon(P);
      ok(ziel === null ? n === 0 && !c.change : n === 1 && c.change?.to === ziel, `${lage}: ${n} Reaktionen, Ziel ${c.change?.to}`);
      let frei = Infinity;
      B.spiele(5, () => {
        frei = Math.min(frei, c.x - c.w / 2 - tr.end.openLeft(c.s));
      });
      ok(tr.cars.includes(c) && frei >= 0, `${lage}: kleinster Abstand zur Sperrfläche ${f1(frei, 3)} m`);
    };
    ruf(30, 140, 3, null, false);
    ruf(40, 155, 3, null, true);
    ruf(40, 300, 2, 3, true); // nach rechts ist Platz
    ruf(60, 800, 3, 2, true); // noch keine Verengung
  }
  // Bei 145 m liegt nur das Begleitfahrzeug innerhalb der 160 m. Auf f8a4fb92 verlässt es den
  // Tieflader, zieht links an ihm vorbei und kehrt nicht mehr auf seine Spur zurück.
  {
    const B = buehne({ keim: 17, spieler: adam(0, 3, 110) });
    const [zug, hinten] = B.tr.schwertransport(0);
    B.spiele(45, () => hinten.s - B.P.s > 145);
    ok(hinten.s - B.P.s > 144 && hinten.s - B.P.s <= 145 && zug.s - B.P.s > 160, 'Megafon: Nur der Begleitwagen soll in Reichweite sein');
    const n = B.tr.megafon(B.P);
    B.P.schritt = (dt) => {
      B.P.v = B.P.speed = Math.max(60 * KMH, B.P.speed - 3 * dt);
      B.P.s += B.P.speed * dt;
    };
    B.spiele(4);
    ok(!n && hinten.lane === zug.lane && hinten.s < zug.s, 'Megafon: Der Begleitwagen verlässt den Schwertransport');
  }
  // Nach der letzten Ausfahrt läuft der Ruf über einen eigenen Weg (platzBis). Das Gespann
  // behält beide Rollen. Weder der Tieflader noch der Begleitwagen dürfen als Erfolg zählen.
  {
    const B = buehne({ keim: 17, spieler: adam(0, 3, 100) });
    const [zug, hinten] = B.tr.schwertransport(0);
    B.tr.end = autobahnEnde(1400);
    B.spiele(70, () => !hinten.weg || !zug.weg);
    const beide = [zug, hinten].every((c) => c.weg && B.tr.cars.includes(c) && c.s > B.P.s && c.s < B.P.s + 160);
    ok(beide, 'Megafon: Beide Teile des Schwertransports sollen nach der Ausfahrt in Reichweite sein');
    const n = B.tr.megafon(B.P);
    ok(!n && !zug.platzBis && !hinten.platzBis, 'Megafon: Gespann reagiert auf der Landstraße');
  }
  // Auf f8a4fb92 wechselt der Wagen mitten in der Verschwenkung die Spur. Nach der Gasse darf er Platz machen.
  {
    for (const u of [300, BAU_LEN + 30]) {
      const B = buehne({ spieler: adam(1000 + u - 45, 3, 60) });
      B.tr.work = { s0: 1000 };
      B.P.x += B.tr.shiftAt(B.P.s);
      const c = B.auto(1000 + u, 3, 60);
      const n = B.tr.megafon(B.P);
      ok(u === 300 ? n === 0 && !c.change : n === 1 && c.change?.to === 2, `Megafon: Spurwechsel bei ${u} m ab Baustellenbeginn`);
    }
  }

  // Früh einordnen: Vor einer Baustelle, die seine Spur sperrt, zieht einer schon acht Sekunden Fahrt vorher nach
  // rechts, wenn es passt. Gegenprobe: Wer wie früher erst im letzten Augenblick einordnet (vier Sekunden), beginnt
  // 120 m später (4 s bei 108 km/h).
  {
    const ordnetEin = (Verkehr) => {
      const B = buehne({ Verkehr });
      B.tr.work = { s0: 1500 };
      const c = B.auto(0, 1, 108, { fahrer: { rechts: 0 } });
      let ab = -Infinity;
      B.spiele(80, () => {
        if (c.change && c.change.to === 2) {
          ab = 1500 - c.s;
          return false;
        }
      });
      return ab;
    };
    class Spaet extends LaborVerkehr {
      einordnen(R, c, left) {
        return super.einordnen(R, c, left, true);
      }
    }
    // (damit nur das Einordnen ihn bewegt, zieht ihn sonst nichts nach rechts: rechts 0, und für diese Lage auch
    // nicht der Zug von den Überholspuren)
    const zug = FAHRER.linksWeg;
    FAHRER.linksWeg = 0;
    const frueh = ordnetEin(LaborVerkehr);
    const spaet = ordnetEin(Spaet);
    FAHRER.linksWeg = zug;
    zeige(`vor der Baustelle: Wechsel beginnt ${f1(frueh, 0)} m davor (spät: ${f1(spaet, 0)} m)`);
    // (120 m früher, mit einem Sechstel Spielraum)
    ok(frueh >= spaet + 100 && spaet > 0, `Früh einordnen: Der Wechsel beginnt ${f1(frueh, 0)} m vor der Baustelle, im letzten Augenblick wären es ${f1(spaet, 0)} m`);
  }

  // Die alte KI kannte für Mini Adam noch kein tr.P. Auch dann muss der Vergleich im
  // Verkehrslabor laufen. Nur der Warnblinker zählt, nicht der Richtungsblinker.
  {
    const P = new Fahrer({ kmh: 0 });
    const labor = new Beobachter();
    for (const [welt, an] of [[{}, false], [{ P: { blink: 2 } }, true], [{ P: { blink: 1 } }, false]]) {
      labor.bild({ cars: [], oncoming: [], ...welt }, P, DT, DT, []);
      ok(labor.adam.warnte === an, `Labor mit Spielersignal ${welt.P?.blink}: Warnung ${labor.adam.warnte}`);
    }
  }

  // Schon beim Füllen der ersten Autobahn müssen dieselben Bedingungen wie beim Fahren
  // gelten. Früher würfelte das Labor die ersten Fahrer immer auf Stufe 0 mit Trockenabstand.
  class Startprobe extends LaborVerkehr {
    populate(...args) {
      this.start = { nass: this.nass, abstand: this.Tn, stufe: this.difficulty };
      super.populate(...args);
    }
  }
  for (const [regen, schwierig] of [[0, 1], [1, 0], [0.5, 0.5]]) {
    const { verkehr: tr } = lauf({ keim: 17, regen, schwierig, minuten: DT / 60, Verkehr: Startprobe });
    const lage = `Laborstart bei Regen ${regen}, Stufe ${schwierig}`;
    ok(tr.start.stufe === schwierig, `${lage}: Fahrer mit Stufe ${tr.start.stufe} gewürfelt`);
    ok(tr.start.nass === regen && tr.start.abstand === tr.Tn, `${lage}: Abstandsfaktor ${tr.start.abstand} statt ${tr.Tn}`);
  }

  // Noch vor dem ersten Fahrbild muss das Ende für beide Fahrtrichtungen gelten.
  // Auf der eigenen Seite bleiben die letzten 650 m vor der Ausfahrt zum Einordnen frei.
  for (const ende of [500, 1000, 1500]) {
    const { verkehr: tr } = lauf({ keim: 1, ende, minuten: 0 });
    const lage = `Laborstart mit Ausfahrt nach ${ende} m`;
    ok(tr.cars.every(c => c.s <= ende - 650), `${lage}: Wagen im Einordnungsbereich`);
    ok(tr.oncoming.every(c => c.s <= tr.end.s1 - 30), `${lage}: Gegenverkehr jenseits der Einsetzgrenze`);
    // Bei 1500 m ist der erste Wurf auf beiden Seiten sicher im erlaubten Bereich.
    if (ende === 1500) ok(tr.cars.length > 0 && tr.oncoming.length > 0, `${lage}: eine Fahrtrichtung blieb leer`);
  }

  // Einsetzen im Regen (#541). Zwei Wagen von je 5 m mit 45 m freier Lücke. Bei 25 m/s
  // braucht der Hintere trocken 2 + 25 × 1,6 = 42 m, bei vollem Regen 52 m. Vor der Korrektur
  // begann er in beiden Fällen mit 25,1674 m/s und holte auch bei zu wenig Platz weiter auf.
  for (const dir of [1, -1]) {
    const tempo = (rain) => {
      const B = buehne({ env: { difficulty: 0, leftOpen: true, rain } });
      const vorn = (dir === 1 ? B.auto : B.gegen)(0, 1, 90, { wunsch: 90 / (1 - FAHRER.nass.tempo * rain), bleibt: true });
      B.spiele(DT); // Das Wetter kommt aus dem ersten Bild der Fahrt.
      vorn.len = 5;
      const R = dir === 1 ? B.tr.hin : B.tr.gegen;
      return B.tr.einsetzTempo(R, pkwFahrer({ T: 1.6, s0: 2, b: 2 }), 5, 1, vorn.s - dir * 50, 35);
    };
    const trocken = tempo(0);
    const leicht = tempo(0.1);
    const nass = tempo(1);
    const werte = `Einsetztempo ${dir === 1 ? 'hin' : 'zurück'} in m/s, trocken ${f1(trocken, 4)}, leichter Regen ${f1(leicht, 4)}, voller Regen ${f1(nass, 4)}`;
    zeige(werte);
    // Bei leichtem Regen bleiben 2 m statt 3 m zum sanften Bremsen mit 70 % von b.
    ok(Math.abs(trocken - Math.sqrt(625 + 2 * 0.7 * 2 * 3)) < 1e-6 && Math.abs(leicht - Math.sqrt(625 + 2 * 0.7 * 2 * 2)) < 1e-6 && nass === 25, werte);
  }

  // Nachschub in der Baustelle: Wer neu hinzukommt, beginnt in der Gasse höchstens so schnell, wie dort gefahren wird
  // – und fährt Mini Adam dort seine 80, kommt von hinten niemand: Schneller als er darf dort keiner. Gebaut ist der
  // echte Nachschub des Verkehrs (nachschub, mit seinem Würfel: je Lage 20 leere Straßen, bis jede voll ist), einmal
  // mit Mini Adam in der Gasse (er fährt 80), einmal davor (er fährt noch 130 oder 100: Dann warten die Langsameren
  // voraus – auch in der Gasse).
  // Gegenprobe: Es zählt nur, was der Neue fahren möchte (so war es bis zum 17.12.2026) – hinter Mini Adam kommen sie
  // mit über 100 km/h mitten in der Gasse auf die Straße, und voraus stehen sie mit ihrem Wunschtempo darin. Gefunden
  // hat das die Rüttel-Probe in tools/spielspass-test.mjs („Verkehr in der Baustelle“: 223 Bilder zu schnell).
  {
    // (85 km/h: In der Gasse gelten 80, WORK.v in traffic.js – mit derselben Nachsicht wie in spielspass-test)
    const ZU_SCHNELL = 85 * KMH;
    const neue = (Verkehr, uAdam, kmh) => {
      const l = [];
      for (let keim = 1; keim <= 20; keim++) {
        const P = adam(0, 2, kmh);
        const B = buehne({ Verkehr, spieler: P, keim });
        B.tr.work = { s0: P.s - uAdam };
        B.spiele(DT);
        // (40 Würfe: Voll ist die Straße mit 15 Wagen, und nicht jeder Wurf findet Platz)
        for (let i = 0; i < 40; i++) {
          const c = B.nachschub();
          if (c) l.push({ u: c.s - B.tr.work.s0, hinten: c.s < P.s, v: c.speed });
        }
      }
      return l;
    };
    const inGasse = (l) => l.filter((o) => o.u >= 0 && o.u <= BAU_LEN);
    const schnell = (l) => inGasse(l).filter((o) => o.v > ZU_SCHNELL);
    const kmh = (l) => (l.length ? `${f1(Math.min(...l.map((o) => o.v)) / KMH, 0)} bis ${f1(Math.max(...l.map((o) => o.v)) / KMH, 0)} km/h` : '–');
    // (wo Mini Adam fährt, in m ab dem Anfang der Verengung, und wie schnell: in der Gasse, und davor so weit, dass
    // die Neuen voraus – 620 bis 950 m, NACHSCHUB.vorn – in ihr auftauchen)
    const drin = [200, 400, 600].map((u) => [u, 80]);
    const davor = [
      [-700, 130],
      [-650, 100],
    ];
    for (const [Verkehr, was] of [
      [LaborVerkehr, ''],
      [
        class extends LaborVerkehr {
          wunschBei(wunsch) {
            return wunsch;
          }
        },
        ', Gegenprobe (es zählt nur der Wunsch)',
      ],
    ]) {
      const a = drin.flatMap((l) => neue(Verkehr, ...l));
      const b = davor.flatMap((l) => neue(Verkehr, ...l));
      const hinten = inGasse(a).filter((o) => o.hinten);
      zeige(`Nachschub in der Baustelle${was}: Mini Adam mit 80 in der Gasse – ${a.length} Neue, davon ${hinten.length} hinter ihm in der Gasse (${kmh(hinten)}); Mini Adam davor – ${b.length} Neue, davon ${inGasse(b).length} in der Gasse (${kmh(inGasse(b))}), zu schnell ${schnell(b).length}`);
      if (!was) {
        // (gemessen: 738 Neue, keiner hinter ihm; und 309, davon 189 in der Gasse, alle mit 80 km/h. In der Gegenprobe
        // kommen 120 hinter ihm in der Gasse auf die Straße, mit 97 bis 135 km/h, und voraus beginnen 173 von 189 zu schnell)
        ok(a.length >= 100 && hinten.length === 0, `Nachschub in der Baustelle: Mini Adam fährt 80 in der Gasse – von ${a.length} Neuen kamen ${hinten.length} hinter ihm in der Gasse auf die Straße (${kmh(hinten)})`);
        ok(inGasse(b).length >= 20 && schnell(b).length === 0, `Nachschub in der Baustelle: Mini Adam kommt erst – von ${inGasse(b).length} Neuen in der Gasse beginnen ${schnell(b).length} schneller als 85 km/h (${kmh(inGasse(b))})`);
      } else {
        ok(schnell(hinten).length >= 20, `Nachschub in der Baustelle${was}: Hinter Mini Adam kamen in der Gasse nur ${schnell(hinten).length} zu schnell auf die Straße (${kmh(hinten)}) – die Lage sieht den alten Fehler nicht`);
        ok(schnell(b).length >= 20, `Nachschub in der Baustelle${was}: Voraus begannen in der Gasse nur ${schnell(b).length} zu schnell (${kmh(inGasse(b))}) – die Lage sieht den alten Fehler nicht`);
      }
    }
  }

  // Die Vorschau für die Kamera (querIn: Wo steht der Wagen in einer und in zwei Sekunden quer?) stimmt auch, wenn ein
  // Wagen im Kriechen hinüberzieht (mit 5 km/h kommt er nur halb so schnell zur Seite, wie die Uhr seines Wechsels
  // sagt) oder mitten im Wechsel wartet. Gegenprobe: die Rechnung nach der Uhr des Wechsels (so rechnete die Kamera
  // bis zum Zweiten Blick) liegt daneben – im Warten um fast eine ganze Spur. Beide Lagen sind gebaut, mit festen
  // Zeiten: Was ein Wagen unterwegs neu entscheidet (anhalten vor dem, an dem er noch nicht vorbei ist; losrollen,
  // sobald er frei ist), weiß keine Vorschau – rollt einer von selbst aus dem Stand wieder los, lag sie in der Messung
  // bis zu 1 m daneben.
  {
    const nachUhr = (ch, tau) => {
      const k = Math.min(1, Math.max(0, (ch.t - ch.delay + tau) / ch.dur));
      return LANE(ch.from) + (LANE(ch.to) - LANE(ch.from)) * (k * k * (3 - 2 * k));
    };
    const vorschau = (wartend) => {
      const P = new Fahrer({ kmh: 0, lane: 2 });
      const B = buehne({ spieler: P });
      // (kriecht: allein auf der Spur links neben Mini Adam, mit 5 km/h, und zieht nach einer halben Sekunde Blinken
      // weiter nach links. wartet: Neben ihm steht einer, er hat schon ein Fünftel des Wegs hinter sich und wartet,
      // bis er nach einer Weile zurückzieht)
      const a = wartend ? B.auto(-10.3, 2, 0, { wunsch: 120, bleibt: true }) : B.auto(-30, 1, 5, { bleibt: true });
      if (wartend) {
        B.auto(-10.3, 1, 0, { wunsch: 0, bleibt: true });
        B.spiele(2.5);
        B.wechsle(a, 1, { blinken: 0, fest: true, k: 0.2 });
      } else B.wechsle(a, 0, { blinken: 0.5, dauer: 3 });
      const sagen = [];
      B.spiele(wartend ? 4.6 : 9, (t) => {
        const ch = a.change;
        for (const o of sagen) if (o.ist === undefined && t >= o.t + o.tau - 1e-9) o.ist = a.x;
        if (ch && ch.t >= ch.delay && Math.round(t * 60) % 30 === 0 && (!wartend || ch.wartet)) for (const tau of [1, 2]) sagen.push({ t, tau, neu: B.tr.querIn(a, tau), uhr: nachUhr(ch, tau) });
      });
      const fertig = sagen.filter((o) => o.ist !== undefined);
      return { n: fertig.length, neu: Math.max(0, ...fertig.map((o) => Math.abs(o.neu - o.ist))), uhr: Math.max(0, ...fertig.map((o) => Math.abs(o.uhr - o.ist))) };
    };
    const hat = typeof LaborVerkehr.prototype.querIn === 'function';
    ok(hat, 'querIn fehlt (Stand vor dem Zweiten Blick): Die Vorschau für die Kamera entfällt');
    if (hat) {
      const r = vorschau(false);
      const w = vorschau(true);
      zeige(`Vorschau quer: im Kriechen höchstens ${f1(r.neu, 2)} m daneben (nach der Uhr ${f1(r.uhr, 2)} m, ${r.n} Vorhersagen), im Warten ${f1(w.neu, 2)} m (nach der Uhr ${f1(w.uhr, 2)} m, ${w.n})`);
      // (eine Handbreit: 0,15 m)
      ok(r.n >= 8 && w.n >= 8 && r.neu < 0.15 && w.neu < 0.15, `Vorschau für die Kamera: im Kriechen ${f1(r.neu, 2)} m daneben (${r.n} Vorhersagen), im Warten ${f1(w.neu, 2)} m (${w.n})`);
      ok(r.uhr > 0.5 && w.uhr > 2, `Vorschau für die Kamera, Gegenprobe (nach der Uhr gerechnet): nur ${f1(r.uhr, 2)} und ${f1(w.uhr, 2)} m daneben – die Lagen unterscheiden die beiden Rechnungen nicht`);
    }
  }

  // Rollen: Der Drängler klebt mit seinem Rollen-Abstand an Mini Adam; ist die Rolle vorbei (30 s), fährt er wieder
  // mit dem Abstand seines Fahrers. (Vor dem Zweiten Blick: rot – der Abstand der Rolle blieb für den Rest der Fahrt.)
  {
    const P = adam(0, 1, 144);
    const B = buehne({ spieler: P });
    const d = B.tr.draengler(P);
    ok(!!d, 'Rollen: Der Drängler kam nicht');
    if (d) {
      const sonst = d.TSonst;
      const drin = d.f.T;
      B.spiele(31.5);
      zeige(`Drängler: Abstand seines Fahrers ${f1(sonst ?? NaN, 2)} s, in der Rolle ${f1(drin, 2)} s, danach ${f1(d.f.T, 2)} s`);
      ok(drin < 0.5 && sonst > drin && d.behavior === 'normal' && d.f.T === sonst, `Rollen: Der Drängler fährt nach seiner Rolle mit ${f1(d.f.T, 2)} s Abstand (sein Fahrer: ${f1(sonst ?? NaN, 2)} s, in der Rolle ${f1(drin, 2)} s), Rolle danach „${d.behavior}“`);
    }
  }

  // #541: Auch ohne Spurwechsel muss der Sportwagen hinter einem voll bremsenden Adam anhalten können.
  {
    const p = new Player();
    p.reset({ vmax: 3 });
    Object.assign(p, { s: 8500, x: LANE(0), speed: 215 * KMH, cruiseSet: 215 * KMH, brakeLevel: 2 });
    const { tr, env } = buehne({ spieler: p, keim: 650, env: { difficulty: 1, rain: 0, leftOpen: true } });
    const d = tr.spawn(p.s - 60, 0, { kind: 'sport', speed: p.speed, v0: 220 * KMH, careless: false });
    d.decideIn = Infinity;
    let sprung = 0;
    let bMax = 0;
    let rempler = false;
    for (let i = 1; i <= 32 * 60; i++) {
      const t = i / 60;
      const s = d.s;
      const v = d.speed;
      p.update(1 / 60, { steer: 0, brake: t > 12 ? 1 : 0 }, { wet: 0 });
      const ev = tr.update(1 / 60, t, p, env);
      if (ev.some(e => e.type === 'crash')) rempler = true;
      bMax = Math.max(bMax, -d.acc);
      sprung = Math.max(sprung, Math.abs(d.s - s - (v + d.speed) / 120));
      if (p.speed === 0 && d.speed === 0) break;
    }
    // Ein ruhiger Fahrer nähert sich der Null in immer kleineren Schritten (K3).
    const luecke = p.s - d.s - (p.len + d.len) / 2;
    const wo = `Normaler Sportwagen aus 215 km/h: Versatz ${f1(sprung, 3)} m, Verzögerung ${f1(bMax, 2)} m/s², Resttempo ${f1(d.speed, 4)} m/s, Lücke ${f1(luecke, 2)} m, Rempler ${rempler}`;
    zeige(wo);
    ok(p.speed === 0 && Math.abs(d.speed) < 0.001 && luecke > 0 && bMax <= FAHRER.bNot && !rempler && sprung < 0.05, wo);
  }
  // #541: Beim Bremsen sprang der Drängler im Spiegel mehrmals zurück. Echte Bremsen und derselbe
  // gemessene Weg wie im Verkehrslabor, auch direkt nach einer Auffahrt mit nur 80 m Anlauf.
  {
    const drang = (kmh, fps, ab, pedal, anlauf = 160, rollen = false, eng = false) => {
      const p = new Player();
      p.reset({ vmax: 3 });
      Object.assign(p, { s: 8500, x: LANE(1), speed: kmh * KMH, cruiseSet: kmh * KMH, brakeLevel: pedal === 1 ? 2 : 0 });
      const { tr, env, auto } = buehne({ spieler: p, keim: 644, env: { difficulty: 1, rain: 0, leftOpen: false } });
      tr.begin = p.s - anlauf - 40;
      const d = tr.draengler(p);
      if (!d) throw new Error('Drängler fehlt');
      let rechts, links, flankiert = false;
      const daneben = c => Math.abs(c.s - d.s) < (c.len + d.len) / 2;
      let sprung = 0;
      let blinker = 0;
      let nah = 0;
      let luecke;
      let rempler = false;
      let geloest = false;
      for (let i = 1; i <= 42 * fps; i++) {
        const t = i / fps;
        const s = d.s;
        const v = d.speed;
        if (!pedal && i === ab * fps + 1) p.x = LANE(2);
        if (rollen && p.speed < 3 * KMH) geloest = true;
        p.update(1 / fps, { steer: 0, brake: t > ab && !geloest ? pedal : 0 }, { wet: 0, grade: rollen && t < 2 ? 0.04 : 0 });
        const ev = tr.update(1 / fps, t, p, env);
        // Bei Rollenende überholt er den Lkw rechts, der Kombi daneben hält die linke Spur.
        if (eng && i === 10 * fps) {
          rechts = auto(p.s + 20 * (kmh - 90) * KMH, 2, 90, { kind: 'lkw', bleibt: true });
          links = auto(p.s + 20 * (kmh - 160) * KMH - 15, 0, 160, { kind: 'kombi', bleibt: true });
        }
        if (eng && t >= 30 && d.lane === 1 && daneben(rechts) && daneben(links)) flankiert = true;
        if (ev.some(e => e.type === 'crash')) rempler = true;
        sprung = Math.max(sprung, Math.abs(d.s - s - (v + d.speed) / (2 * fps)));
        if (d.v.blinkDir === -1) {
          if (!blinker && d.draengt) blinker = t;
          if (!nah && d.close) nah = t;
        }
        if (i === ab * fps) luecke = p.s - d.s - (p.len + d.len) / 2;
        const halt = rollen ? geloest && t >= 12 : p.speed === 0 && d.speed === 0;
        if (t > ab && (pedal ? halt : d.free && d.s > p.s + 10)) return { flankiert, sprung, blinker, nah, luecke, rempler, ende: t };
      }
      return { flankiert, sprung, blinker, nah, luecke, rempler };
    };
    for (const [kmh, fps, ab, pedal, anlauf] of [[144, 60, 12, 6 / 9.5, 160], [167, 20, 9, 1, 160], [120, 20, 0, 1, 80]]) {
      const r = drang(kmh, fps, ab, pedal, anlauf);
      const wo = `Drängler bei ${kmh} km/h aus ${anlauf} m, Bremsung nach ${ab} s: Halt nach ${f1(r.ende)} s, Versatz ${f1(r.sprung, 3)} m`;
      zeige(wo);
      ok(!r.rempler && r.ende && r.sprung < 0.05, wo);
    }
    // Er bremst noch, wenn die Rolle endet. Einmal hat er Platz, einmal fahren ein Lkw und ein Kombi neben ihm.
    for (const [kmh, fps, ab, eng] of [[167, 20, 28.5, false], [200, 60, 30, true]]) {
      const r = drang(kmh, fps, ab, 1, 160, false, eng);
      const wo = `Drängler am Rollenende bei ${kmh} km/h: Versatz ${f1(r.sprung, 3)} m, Rempler ${r.rempler}, zwischen Lkw und Kombi ${r.flankiert}`;
      zeige(wo);
      ok(!r.rempler && r.sprung < 0.05 && (!eng || r.flankiert), wo);
    }
    // Adam nimmt die Bremse bei 3 km/h zurück. Bis dahin ging es zwei Sekunden lang bergauf.
    const rollt = drang(120, 60, 0, 1, 100, true);
    ok(rollt.ende && !rollt.rempler && rollt.sprung < 0.05, `Drängler nach dem Lösen der Bremse: Versatz ${f1(rollt.sprung, 3)} m`);
    // Vor der Änderung kamen Blinker und Nahmeldung nach 4,0/7,7 bzw. 5,5/9,25 s. Eine Sekunde Spielraum.
    for (const [kmh, blink, nah] of [[120, 4, 7.7], [167, 5.5, 9.25]]) {
      const r = drang(kmh, 60, 20, 0);
      const wo = `Drängler bei ${kmh} km/h: blinkt ab ${f1(r.blinker, 2)} s, dicht ab ${f1(r.nah, 2)} s, ${f1(r.luecke)} m Abstand, vorbei nach ${f1(r.ende)} s`;
      zeige(wo);
      ok(r.blinker > 0 && r.blinker <= blink + 1 && r.nah >= r.blinker && r.nah <= nah + 1 && Math.abs(r.luecke - 10) < 1 && !r.rempler && r.ende, wo);
    }
    // Beim Zurückkehren in die ursprüngliche Spur darf der Drängler auch
    // mit der normalen Bremse nicht vom Auffahrschutz zurückgesetzt werden.
    for (const fps of [20, 30, 60]) for (const neben of [true, false]) {
      const p = new Player();
      p.reset({ vmax: 3, bremse: 2 });
      p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: true });
      Object.assign(p, { s: 8500, sFar: 8500, x: LANE(1), speed: 200 * KMH, cruiseSet: 200 * KMH });
      const { tr, env, auto } = buehne({ spieler: p, keim: 644, env: { difficulty: 1, rain: 0, leftOpen: false } });
      tr.begin = p.s - 200;
      const d = tr.draengler(p);
      if (neben) {
        for (const spur of [0, 2]) auto(p.s - 24, spur, 200, { kind: 'sport', bleibt: true });
      } else d.decideIn = Infinity;
      let nah = false, frei = false, wieder = false, rempler = false;
      let sprung = 0, bMax = 0;
      for (let i = 1; i <= 30 * fps; i++) {
        const t = i / fps, s = d.s;
        const steer = t <= 12 ? 0 : t <= 13 ? 1 : t <= 14 ? -1 : 0;
        p.update(1 / fps, { steer, throttle: 0, brake: t > 14.5 ? 1 : 0 }, { wet: 0 });
        const ev = tr.update(1 / fps, t, p, env);
        if (ev.some(e => e.type === 'crash')) rempler = true;
        if (d.close && !d.free) nah = true;
        if (nah && d.free && Math.abs(p.x - LANE(1)) > 3) frei = true;
        if (frei && t <= 14.5 && Math.abs(p.x - LANE(1)) < 0.1 && d.s < p.s) wieder = true;
        if (d.free) bMax = Math.max(bMax, -d.acc);
        sprung = Math.max(sprung, Math.abs(d.s - s - d.speed / fps));
        if (neben && d.s > p.s + 10) break;
        if (p.speed === 0 && d.speed < 0.0001) break;
      }
      const luecke = p.s - d.s - (p.len + d.len) / 2;
      const wo = 'Drängler nach Wiedereinscheren, ' + fps + ' Bilder/s, Nachbarn ' + neben + ', Versatz ' + sprung + ', Lücke ' + luecke + ', Verzögerung ' + bMax;
      ok(wieder && sprung < 0.05 && bMax <= FAHRER.bNot && !rempler && (neben || (p.speed === 0 && d.speed < 0.001 && luecke > 0)), wo);
    }
    // In derselben Notlage gilt die stärkere Bremse nur in der Rolle direkt hinter Mini Adam.
    const notbremse = (kind, behavior, frei, anderer) => {
      const B = buehne({ spieler: adam(8500, 1, 0) });
      const c = B.auto(8480, 1, 120, { kind, behavior, bleibt: true });
      c.free = frei;
      if (anderer) B.auto(8491, 1, 0, { bleibt: true });
      B.tr.update(1 / 60, 1 / 60, B.P, B.env);
      return -c.acc;
    };
    ok(notbremse('sport', 'draengler', false, false) > FAHRER.bNot, 'Drängler bremst in der Not nicht stärker');
    for (const [kind, rolle, frei, anderer] of [['sport', 'normal', false, false], ['kombi', 'draengler', false, false], ['sport', 'draengler', true, false], ['sport', 'draengler', false, true]]) {
      const b = notbremse(kind, rolle, frei, anderer);
      ok(b === FAHRER.bNot, `Notbremsung ${kind} als ${rolle}, frei ${frei}, anderer Vordermann ${anderer}: ${b} statt ${FAHRER.bNot} m/s²`);
    }
  }

  // Vortritt in der Schlange: Mini Adam steht auf der rechten Spur, dahinter ein Lkw, dahinter ein Pkw – jeder mit
  // dem Abstand, mit dem er im Verkehr dort hält (der Lkw 16,4 m hinter Mini Adam, der Pkw 5,8 m hinter dem Lkw:
  // ausscherRaum in traffic.js). Links zieht eine Kette vorbei (vier Wagen mit 30 km/h, alle 20 m); der Lkw blinkt
  // schon dorthin und wartet auf ihr Ende. Der Pkw wartet, bis der Lkw drüben ist, und blinkt bis dahin nicht.
  // Gegenprobe: ohne Vortritt blinkt er auch, zieht hinter der Kette als Erster hinaus (er ist der Flinkere), und der
  // Lkw muss ihn erst vorbeilassen.
  // (Bis zum 17.12.2026 stand der Lkw 5,4 m hinter Mini Adam und rangierte im Stand seitwärts hinaus. So dicht kommt
  // er nicht mehr heraus, bevor der Pkw hinter ihm weg ist – dann fährt zu Recht der Pkw zuerst.)
  {
    const schlange = (Verkehr) => {
      const P = adam(0, 3, 0);
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(-50, 3, 0, { kind: 'lkw', wunsch: 85 });
      lkw.s = P.s - (P.len + lkw.len) / 2 - 16.4;
      const pkw = B.auto(-80, 3, 0, { wunsch: 130 });
      pkw.s = lkw.s - (lkw.len + pkw.len) / 2 - 5.8;
      for (let i = 0; i < 4; i++) B.auto(-20 - i * 20, 2, 30, { bleibt: true });
      // (beide stehen schon eine Weile, und der Lkw blinkt, wenn der Pkw hinter ihm zum ersten Mal schaut: Der erste
      // Blick eines Wagens kommt nach 0,5 bis 2,5 s. Schaut der Pkw zufällig vor ihm, gibt es noch keinen Blinker, dem
      // er den Vortritt lassen könnte – so in einer von zwölf Verschiebungen der Rüttel-Probe.)
      lkw.steht = pkw.steht = 3;
      lkw.will = 2;
      pkw.decideIn = 3;
      let tLkw = Infinity;
      let tPkw = Infinity;
      let draengt = false;
      let blinkt = 0;
      B.spiele(90, (t) => {
        if (tLkw === Infinity && lkw.lane === 2 && !lkw.change) tLkw = t;
        if (tPkw === Infinity && pkw.lane === 2 && !pkw.change) tPkw = t;
        if (tLkw === Infinity && pkw.change && pkw.change.to === 2 && pkw.change.t >= pkw.change.delay) draengt = true;
        // (als Letzter im Stau warnblinkt er, solange er steht: Seinen Wunsch zeigt dann nur will)
        if (tLkw === Infinity && (pkw.blink === -1 || pkw.will === 2)) blinkt += DT;
        return tLkw === Infinity || tPkw === Infinity;
      });
      return { tLkw, tPkw, draengt, blinkt };
    };
    class OhneVortritt extends LaborVerkehr {
      vortritt() {
        return null;
      }
    }
    const r = schlange(LaborVerkehr);
    const g = schlange(OhneVortritt);
    zeige(`Schlange hinter Mini Adam: Lkw nach ${f1(r.tLkw)} s drüben, Pkw nach ${f1(r.tPkw)} s, blinkte davor ${f1(r.blinkt)} s (ohne Vortritt: Lkw ${f1(g.tLkw)} s, Pkw ${f1(g.tPkw)} s, blinkte ${f1(g.blinkt)} s)`);
    ok(!r.draengt && r.blinkt === 0 && r.tLkw < r.tPkw && r.tPkw < 90, `Vortritt in der Schlange: Der Lkw vorn war nach ${f1(r.tLkw)} s drüben, der Pkw hinter ihm nach ${f1(r.tPkw)} s und blinkte davor ${f1(r.blinkt)} s${r.draengt ? ' – und zog schon hinaus, als der Lkw noch nicht drüben war' : ''}`);
    ok(g.draengt && g.blinkt > 1 && g.tPkw < g.tLkw, `Vortritt, Gegenprobe (ohne die Regel): Der Pkw drängte sich nicht vor (Lkw ${f1(g.tLkw)} s, Pkw ${f1(g.tPkw)} s, blinkte ${f1(g.blinkt)} s)`);
  }

  // Der Weg um ein Hindernis, das zwei Spuren versperrt: Mini Adam steht quer über den beiden rechten Spuren, vorn auf
  // der linken von beiden steht ein Lkw. Er blinkt nie nach rechts (dort steht dasselbe Hindernis), sondern rollt nach
  // links um ihn herum und ist binnen einer halben Minute vorbei. Zwei Gegenproben: Bleiben Lkw ohne
  // Ausnahme auf den rechten Spuren, steht er für immer (vor dem Zweiten Blick: rot); bewertet er die Spur daneben
  // ohne den Platz zum Ausscheren, blinkt er nach rechts und zieht dorthin, wo es auch nicht weitergeht – das zeigt
  // sich, solange er noch heranrollt (70 m dahinter mit 30 km/h: Steht er erst dicht hinter Mini Adam, fehlt ihm für
  // den Schritt nach rechts ohnehin der Platz, ausscherBedarf).
  {
    const herum = (Verkehr, s = -18, kmh = 0) => {
      const P = adam(0, 2.5, 0);
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(s, 2, kmh, { kind: 'lkw', wunsch: 85 });
      let rechts = 0;
      let vorbei = Infinity;
      B.spiele(60, (t) => {
        if (lkw.s > P.s + 12) {
          vorbei = t;
          return false;
        }
        // (1: rechts – 2 ist der Warnblinker, den er als Letzter im Stau anhat)
        if (lkw.blink === 1 || lkw.will === 3 || (lkw.change && lkw.change.to === 3)) rechts += DT;
      });
      return { rechts, vorbei };
    };
    class LkwNieLinks extends LaborVerkehr {
      linkeste(R, c) {
        return c.truck ? 2 : 0;
      }
    }
    class WertOhneAusscheren extends LaborVerkehr {
      wert(c, U) {
        return U.vor ? F.beschleunigung(c.f, c.speed, c.vZiel, U.gVor, U.vor.speed, U.vor.acc || 0, c.f.T * this.Tn) : F.freieFahrt(c.f, c.speed, c.vZiel);
      }
    }
    const r = herum(LaborVerkehr);
    const rollt = herum(LaborVerkehr, -70, 30);
    const g1 = herum(LkwNieLinks);
    const g2 = herum(WertOhneAusscheren, -70, 30);
    zeige(`Lkw vor quer stehendem Mini Adam: nach ${f1(r.vorbei)} s vorbei, ${f1(r.rechts)} s nach rechts geblinkt; rollt er heran: ${f1(rollt.vorbei)} s, ${f1(rollt.rechts)} s (Lkw nie links: ${f1(g1.vorbei)} s; Wert ohne Ausscheren: ${f1(g2.rechts)} s rechts geblinkt, vorbei nach ${f1(g2.vorbei)} s)`);
    // (gemessen 14,4 s: gut 2 s stehen, 1,5 s blinken, dann hinausrollen – eine halbe Minute ist das Doppelte; wer
    // erst heranrollt, braucht dafür gut 10 s länger: eine Dreiviertelminute)
    ok(r.vorbei < 30 && r.rechts === 0 && rollt.vorbei < 45 && rollt.rechts === 0, `Hindernis über zwei Spuren: Der Lkw davor war nach ${f1(r.vorbei)} s vorbei und blinkte ${f1(r.rechts)} s nach rechts; rollt er heran, nach ${f1(rollt.vorbei)} s und ${f1(rollt.rechts)} s`);
    ok(g1.vorbei === Infinity, `Hindernis über zwei Spuren, Gegenprobe (Lkw nie links): Der Lkw kam trotzdem vorbei (${f1(g1.vorbei)} s)`);
    ok(g2.rechts > 1, `Hindernis über zwei Spuren, Gegenprobe (Spur daneben ohne den Platz zum Ausscheren bewertet): nur ${f1(g2.rechts)} s nach rechts geblinkt`);
  }

  // Der Wunsch bleibt: Derselbe Lkw vor dem quer stehenden Mini Adam, aber links zieht eine Kette vorbei (11 Wagen mit
  // 30 km/h, alle 20 m). Er blinkt ohne Unterbrechung, bis er hinüberzieht – wer ihn hineinlassen soll, sieht den
  // Blinker auch in dem Augenblick, in dem gerade einer neben ihm ist. Gegenprobe: Hält der Wunsch nur einen Blick
  // lang, geht der Blinker mit jedem Vorbeifahrenden aus (im Labor stand die Schlange damit 225 bis 481 s statt gut 100).
  // (Hinter ihm steht noch einer: Als Letzter im Stau hätte er den Warnblinker an, siehe unten.)
  {
    const blinkt = (Verkehr) => {
      const P = adam(0, 2.5, 0);
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(-18, 2, 0, { kind: 'lkw', wunsch: 85 });
      B.auto(-55, 2, 0, { bleibt: true }).halt = true;
      for (let i = 0; i < 11; i++) B.auto(-30 - i * 20, 1, 30, { bleibt: true });
      let an = 0;
      let aus = 0;
      let drueben = Infinity;
      B.spiele(120, (t) => {
        if (lkw.lane === 1 && !lkw.change) {
          drueben = t;
          return false;
        }
        // (von seinem ersten Blinken an, bis er hinüberzieht)
        if (!lkw.change && (an > 0 || lkw.blink === -1)) {
          if (lkw.blink === -1) an += DT;
          else aus += DT;
        }
      });
      return { an, aus, drueben };
    };
    class WunschNurEinenBlick extends LaborVerkehr {
      decide(R, c) {
        c.will = null;
        super.decide(R, c);
      }
    }
    const r = blinkt(LaborVerkehr);
    const g = blinkt(WunschNurEinenBlick);
    zeige(`Lkw vor Mini Adam neben einer Kette: blinkt ${f1(r.an)} s, dazwischen ${f1(r.aus)} s aus, nach ${f1(r.drueben)} s drüben (Wunsch nur einen Blick lang: ${f1(g.an)} s an, ${f1(g.aus)} s aus)`);
    // (er blinkt mindestens 10 s am Stück – die Kette braucht eine halbe Minute – und kommt hinüber, wenn sie vorbei ist)
    ok(r.an > 10 && r.aus === 0 && r.drueben < 120, `Der Wunsch bleibt: Der Lkw blinkte ${f1(r.an)} s, dazwischen war der Blinker ${f1(r.aus)} s aus; drüben nach ${f1(r.drueben)} s`);
    ok(g.aus > 3, `Der Wunsch bleibt, Gegenprobe (Wunsch nur einen Blick lang): Der Blinker war nur ${f1(g.aus)} s aus – die Kette unterbricht ihn nicht`);
  }

  // Der Wunsch bleibt auch im Rollen: Mini Adam rollt mit 10, 12 oder 40 km/h auf der rechten Spur, hinter ihm einer,
  // der schneller will; links zieht eine Kette vorbei, die schneller ist als Mini Adam. Er blinkt ohne Unterbrechung,
  // bis er hinüberzieht. Gegenprobe: Bleibt der Wunsch nur im Stand (wunschBleibt – so war es bis zur Zweiten
  // Durchsicht), geht der Blinker mit jedem Wagen der Kette an und aus, und wer ihn hineinlassen soll, sieht ihn im
  // entscheidenden Augenblick nicht blinken.
  {
    const blinkt = (Verkehr, { pKmh, kettenKmh, abstand, n, hinten, kind = 'kompakt' }) => {
      const P = adam(0, 3, pKmh);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(hinten, 3, pKmh, { kind, wunsch: kind === 'lkw' ? 85 : 120 });
      for (let i = 0; i < n; i++) B.auto(-30 - i * abstand, 2, kettenKmh, { bleibt: true });
      let an = 0;
      let aus = 0;
      let drueben = Infinity;
      B.spiele(120, (t) => {
        if (c.lane === 2 && !c.change) {
          drueben = t;
          return false;
        }
        // (von seinem ersten Blinken an, bis er hinüberzieht)
        if (!c.change && (an > 0 || c.blink === -1)) {
          if (c.blink === -1) an += DT;
          else aus += DT;
        }
      });
      return { an, aus, drueben };
    };
    class WunschNurImStand extends LaborVerkehr {
      wunschBleibt(R, c, hier, to, fest) {
        return fest;
      }
    }
    // (ein Pkw hinter Mini Adam mit 10 und mit 12 km/h, ein Lkw hinter ihm mit 40 km/h. Hinter Mini Adam im Schritttempo
    // – 3 km/h – unterscheidet die Lage nicht verlässlich: In drei von zwölf Verschiebungen der Rüttel-Probe fand er
    // auch ohne die Regel gleich beim ersten Blick eine Lücke.)
    const lagen = [
      { pKmh: 10, kettenKmh: 20, abstand: 14, n: 15, hinten: -22 },
      { pKmh: 12, kettenKmh: 30, abstand: 18, n: 12, hinten: -22 },
      { pKmh: 40, kettenKmh: 70, abstand: 30, n: 8, hinten: -35, kind: 'lkw' },
    ];
    const r = lagen.map((l) => blinkt(LaborVerkehr, l));
    const g = lagen.map((l) => blinkt(WunschNurImStand, l));
    zeige(`hinter dem rollenden Mini Adam neben einer Kette: blinkt ${r.map((o) => f1(o.an)).join(', ')} s, dazwischen ${r.map((o) => f1(o.aus)).join(', ')} s aus, drüben nach ${r.map((o) => f1(o.drueben)).join(', ')} s (Wunsch nur im Stand: ${g.map((o) => f1(o.aus)).join(', ')} s aus, drüben nach ${g.map((o) => f1(o.drueben)).join(', ')} s)`);
    // (er hat geblinkt – mindestens eine Sekunde –, nie unterbrochen, und kam in den zwei Minuten der Lage hinüber;
    // gemessen nach 13 bis 24 s)
    ok(r.every((o) => o.an > 1 && o.aus === 0 && o.drueben < 120), `Der Wunsch bleibt auch im Rollen: blinkte ${r.map((o) => f1(o.an)).join(', ')} s, dazwischen ${r.map((o) => f1(o.aus)).join(', ')} s aus, drüben nach ${r.map((o) => f1(o.drueben)).join(', ')} s`);
    // (wie beim Wunsch im Stand oben: mehr als 3 s; gemessen 21 bis 77 s, auch in zwölf Verschiebungen der Rüttel-Probe)
    ok(g.every((o) => o.aus > 3), `Der Wunsch bleibt auch im Rollen, Gegenprobe (Wunsch nur im Stand): Der Blinker war nur ${g.map((o) => f1(o.aus)).join(', ')} s aus – die Kette unterbricht ihn nicht`);
  }

  // Zurückziehen nur, so weit Platz ist: Ein Lkw ist hinter dem quer stehenden Mini Adam schon ein Stück hinausgezogen
  // und steht mit dem Bug neben dessen Heck; links zieht eine Kette Unachtsamer vorbei (13 Wagen mit 30 km/h, alle
  // 20 m – Achtsame ließen ihn hinein). Nach fünf Sekunden Warten zieht er zurück (AUS.warten): Er rollt wieder an
  // und lenkt dabei auf seine Spur zurück – aber nur so weit, dass zwischen beiden noch Luft bleibt; so rollt er an
  // Mini Adam vorbei. (Bis zum 17.12.2026 rangierte er dafür im Stand zur Seite: Michael, 17.12.2026: „Hier ist
  // gerade ein LKW vom Stand aus nach rechts geslided“.) Gegenprobe: Zieht er blind zurück, streift er Mini Adams
  // Heck – so geschehen im Labor (Lage „quer“).
  // Und die Vorschau für die Kamera (querIn) weiß, dass er dabei seinen Stand zur Seite hält: Solange er zurückzieht,
  // sagt sie seinen Stand zwei Sekunden später voraus. Gegenprobe: Ohne das Maß, wie weit er zurückkann (change.bis),
  // sähe sie ihn weiter zurücklenken – eine halbe Wagenbreite daneben. (Vorhersagen über den Augenblick hinweg, in
  // dem er sich neu entscheidet, zählen nicht: Den kennt keine Vorschau.)
  {
    const zieht = (Verkehr) => {
      const P = { ...adam(0, 2.5, 0), yaw: 0 };
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(-40, 2, 0, { kind: 'lkw', wunsch: 85 });
      // (sein Bug 0,3 m vor Mini Adams Heck, zur Seite schon 30 % des Wechsels: seitlich an ihm vorbei)
      lkw.s = P.s - (P.len + lkw.len) / 2 + 0.3;
      B.wechsle(lkw, 1, { blinken: 0, k: 0.3 });
      for (let i = 0; i < 13; i++) B.auto(10 - i * 20, 1, 30, { bleibt: true, fahrer: { careless: true } });
      const ohneMass = (tau) => {
        const ch = lkw.change;
        const bis = ch.bis;
        ch.bis = 0;
        const x = B.tr.querIn(lkw, tau);
        ch.bis = bis;
        return x;
      };
      let luft = Infinity, frei = Infinity;
      let rempler = 0;
      let zurueck = 0;
      let vorbei = Infinity;
      const sagen = [];
      B.spiele(150, (t, ev) => {
        const ch = lkw.change;
        frei = Math.min(frei, abstand(P, lkw));
        const rueck = !!(ch && ch.rueck);
        if (rueck) zurueck += DT;
        if (Math.abs(lkw.s - P.s) < (lkw.len + P.len) / 2) luft = Math.min(luft, Math.abs(lkw.x - P.x) - (lkw.w + P.w) / 2);
        for (const e of ev) if (e.type === 'crash') rempler++;
        for (const o of sagen) {
          if (o.ist !== undefined) continue;
          if (!rueck) o.ist = null;
          else if (t >= o.t + 2 - 1e-9) o.ist = lkw.x;
        }
        if (rueck && typeof B.tr.querIn === 'function' && Math.round(t * 60) % 30 === 0) sagen.push({ t, neu: B.tr.querIn(lkw, 2), ohne: ohneMass(2) });
        if (lkw.s > P.s + (lkw.len + P.len) / 2 + 2) {
          vorbei = t;
          return false;
        }
      });
      const fertig = sagen.filter((o) => typeof o.ist === 'number');
      const daneben = (was) => Math.max(0, ...fertig.map((o) => Math.abs(o[was] - o.ist)));
      return { luft, frei, rempler, zurueck, vorbei, n: fertig.length, neu: daneben('neu'), ohne: daneben('ohne') };
    };
    class ZiehtBlindZurueck extends LaborVerkehr {
      zurueckBis() {
        return 0;
      }
    }
    const r = zieht(LaborVerkehr);
    const g = zieht(ZiehtBlindZurueck);
    zeige(`Lkw neben Mini Adams Heck zieht zurück: ${f1(r.zurueck)} s lang, engste Luft zur Seite ${f1(r.luft, 2)} m, ${r.rempler} Rempler, nach ${f1(r.vorbei)} s vorbei (blind zurück: ${f1(g.frei, 2)} m, ${g.rempler} Bilder mit Rempler); Vorschau dabei ${f1(r.neu, 2)} m daneben (ohne das Maß ${f1(r.ohne, 2)} m, ${r.n} Vorhersagen)`);
    // (0,2 m: AUS.luft in traffic.js sind 0,25 m – so viel hält er auch beim Vorbeiziehen; die Kette braucht eine
    // halbe Minute, eine ganze danach ist er lange vorbei)
    ok(r.zurueck > 1 && r.luft >= 0.2 && r.rempler === 0 && r.vorbei < 120, `Zurückziehen neben Mini Adam: ${f1(r.zurueck)} s zurückgezogen, engste Luft ${f1(r.luft, 2)} m, ${r.rempler} Rempler, vorbei nach ${f1(r.vorbei)} s`);
    ok(r.frei > 0, 'Lkw muss auch gedreht frei sein');
    ok(g.frei < 0 && g.rempler > 0, `Zurückziehen neben Mini Adam, Gegenprobe (zieht blind zurück): engste Luft ${f1(g.frei, 2)} m, ${g.rempler} Rempler – die Lage führt ihn nicht an Mini Adams Heck`);
    // (eine Handbreit: 0,15 m, wie bei der Vorschau im Kriechen und Warten)
    ok(r.n >= 8 && r.neu < 0.15, `Vorschau für die Kamera beim Zurückziehen: ${f1(r.neu, 2)} m daneben (${r.n} Vorhersagen)`);
    ok(r.ohne > 0.3, `Vorschau beim Zurückziehen, Gegenprobe (ohne das Maß, wie weit er zurückkann): nur ${f1(r.ohne, 2)} m daneben – die Lage unterscheidet die beiden Rechnungen nicht`);
  }

  // Dasselbe im Rollen, und wer zurückzieht, bremst nicht für den, der drüben neben ihm vorbeifährt: Ein Lkw rollt
  // mit 30 km/h hinter einem ebenso Langsamen her und ist schon ein Stück nach links hinausgezogen; Mini Adam rollt
  // mit demselben Tempo rechts neben seinem Heck (auf der Linie zwischen den Spuren, sein Bug 0,3 m vor dem Heck des
  // Lkw), und links zieht eine Kette Unachtsamer mit 50 km/h vorbei (elf Wagen, alle 25 m: Es ist immer einer neben
  // ihm). Er zieht zurück, so weit es neben Mini Adam geht, rollt hinter dem Langsamen weiter, bis die Kette durch
  // ist, und zieht dann hinüber – ohne Mini Adam zu streifen und ohne härter zu bremsen als bequem.
  // Gegenprobe 1: Zieht er blind zurück, streift er Mini Adam. Gegenprobe 2: Zählen beim Zurückziehen beide Spuren
  // wie eine (so bis zum 17.12.2026: Wer drüben neben ihm fuhr, war sein Vordermann, sobald dessen Mitte vor seiner
  // lag – mit einem Abstand unter null), bremst er für jeden der Kette mit aller Kraft, bis er steht.
  {
    const zieht = (Verkehr) => {
      const P = adam(0, 2.5, 30);
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(10, 2, 30, { kind: 'lkw', wunsch: 85 });
      lkw.s = P.s + (P.len + lkw.len) / 2 - 0.3;
      // (der Langsame vor ihm, mit dem Abstand, den ein Lkw bei 30 km/h hält: 4 m und 1,7 s, lkwFahrer – einen
      // halben Meter weniger, so fällt der Lkw eher zurück, als dass er Mini Adam davonrollt)
      const vorn = B.auto(60, 2, 30, { kind: 'lkw', wunsch: 30, bleibt: true });
      vorn.s = lkw.s + (lkw.len + vorn.len) / 2 + 4 + 30 * KMH * 1.7 - 0.5;
      B.wechsle(lkw, 1, { blinken: 0, k: 0.3 });
      for (let i = 0; i < 11; i++) B.auto(20 - i * 25, 1, 50, { bleibt: true, fahrer: { careless: true } });
      let luft = Infinity;
      let rempler = 0;
      let zurueck = 0;
      let drueben = Infinity;
      let bremst = 0;
      let vMin = Infinity;
      B.spiele(150, (t, ev) => {
        const ch = lkw.change;
        if (ch && ch.rueck) {
          zurueck += DT;
          bremst = Math.max(bremst, -lkw.acc);
        }
        vMin = Math.min(vMin, lkw.speed);
        if (Math.abs(lkw.s - P.s) < (lkw.len + P.len) / 2) luft = Math.min(luft, Math.abs(lkw.x - P.x) - (lkw.w + P.w) / 2);
        for (const e of ev) if (e.type === 'crash') rempler++;
        if (!ch) {
          if (lkw.lane === 1) drueben = t;
          return false;
        }
      });
      return { luft, rempler, zurueck, drueben, bremst, vMin };
    };
    class ZiehtBlindZurueck extends LaborVerkehr {
      zurueckBis() {
        return 0;
      }
    }
    class BeideSpurenWieEine extends LaborVerkehr {
      nochImWeg() {
        return true;
      }
    }
    const r = zieht(LaborVerkehr);
    const g1 = zieht(ZiehtBlindZurueck);
    const g2 = zieht(BeideSpurenWieEine);
    zeige(`Lkw neben dem rollenden Mini Adam zieht zurück: ${f1(r.zurueck)} s lang, engste Luft zur Seite ${f1(r.luft, 2)} m, ${r.rempler} Rempler, bremst dabei höchstens ${f1(r.bremst, 2)} m/s², langsamstes Tempo ${f1(r.vMin / KMH, 0)} km/h, drüben nach ${f1(r.drueben)} s (blind zurück: ${f1(g1.luft, 2)} m, ${g1.rempler} Bilder mit Rempler; beide Spuren wie eine: bremst ${f1(g2.bremst, 2)} m/s², langsamstes Tempo ${f1(g2.vMin / KMH, 0)} km/h)`);
    // (0,2 m: AUS.luft in traffic.js sind 0,25 m; bequem bremst ein Lkw mit 2 m/s², lkwFahrer – und im Rollen bleibt,
    // wer schneller ist als im Kriechen: 3 m/s, AUS.kriech. Die Kette braucht eine Dreiviertelminute.)
    ok(r.zurueck > 1 && r.luft >= 0.2 && r.rempler === 0 && r.drueben < 120, `Zurückziehen neben dem rollenden Mini Adam: ${f1(r.zurueck)} s zurückgezogen, engste Luft ${f1(r.luft, 2)} m, ${r.rempler} Rempler, drüben nach ${f1(r.drueben)} s`);
    ok(g1.luft < 0 && g1.rempler > 0, `Zurückziehen neben dem rollenden Mini Adam, Gegenprobe (zieht blind zurück): engste Luft ${f1(g1.luft, 2)} m, ${g1.rempler} Rempler – die Lage führt ihn nicht an Mini Adam`);
    ok(r.bremst < 2 && r.vMin > 3, `Wer zurückzieht, bremst nicht für den, der drüben vorbeifährt: höchstens ${f1(r.bremst, 2)} m/s², langsamstes Tempo ${f1(r.vMin / KMH, 0)} km/h`);
    ok(g2.bremst > 8 && g2.vMin < 0.5, `Wer zurückzieht, bremst nicht für den, der drüben vorbeifährt, Gegenprobe (beide Spuren wie eine): bremst nur ${f1(g2.bremst, 2)} m/s², langsamstes Tempo ${f1(g2.vMin / KMH, 0)} km/h – die Kette bremst ihn nicht aus`);
  }

  // Mini Adam bremst, sobald der Hintermann nach links zieht (#541). Nach 2,15 s traf der Sportwagen
  // noch die Ecke seines Hecks. Der Lkw muss nach der Vollbremsung wieder loskommen.
  {
    const ausweichen = (Verkehr, lkw, fern = false, bremse = 0.65) => {
      const kmh = lkw ? 60 : 65;
      const spur = lkw ? 3 : 1;
      const fps = lkw ? 60 : 20;
      const p = new Player();
      p.reset({});
      Object.assign(p, { s: 8500, x: LANE(spur), speed: kmh * KMH, cruiseSet: kmh * KMH });
      const B = buehne({ Verkehr, spieler: p, keim: 675, env: { difficulty: 1, rain: 0, leftOpen: false } });
      const c = B.auto(p.s - 10, spur, kmh, { kind: lkw ? 'lkw' : 'sport', wunsch: lkw ? 90 : 160, bleibt: !lkw, fahrer: { careless: false } });
      c.s = p.s - (p.len + c.len) / 2 - (fern ? 70 : lkw ? 9 : 3);
      B.wechsle(c, spur - 1, { blinken: 0.8, dauer: lkw ? 4.75 : 3 });
      let sprung = 0;
      for (let i = 1; i <= 60 * fps; i++) {
        const t = i / fps;
        const s = c.s;
        const v = c.speed - c.vz;
        p.update(1 / fps, { steer: 0, brake: t <= 0.8 ? 0 : fern ? 0.2 : lkw ? 1 : bremse }, { wet: 0 });
        const ev = B.tr.update(1 / fps, t, p, B.env);
        sprung = Math.max(sprung, Math.abs(c.s - s - (v + c.speed - c.vz) / (2 * fps)));
        if (ev.some(e => e.type === 'crash')) return { sprung, rempler: t };
        if (c.lane === spur - 1 && !c.change && c.speed > 1) return { sprung, drueben: t, tempo: c.speed };
      }
      return { sprung };
    };
    class OhneBremsung extends LaborVerkehr {
      voraus(...args) {
        const v = super.voraus(...args);
        if (v.alt?.isPlayer) v.alt = { ...v.alt, isPlayer: false };
        return v;
      }
    }
    class OhneBremsweg extends LaborVerkehr {
      vorbei(c, o, gap) {
        return super.vorbei(c, { ...o, isPlayer: false }, gap);
      }
    }
    for (const lkw of [false, true]) {
      const r = ausweichen(LaborVerkehr, lkw);
      const wer = lkw ? 'Lkw' : 'Sportwagen';
      const lage = r.rempler ? 'Rempler nach ' + f1(r.rempler, 2) + ' s' : r.drueben ? 'drüben nach ' + f1(r.drueben) + ' s' : 'steckt fest';
      const meldung = `${wer} hinter bremsendem Adam: ${lage}, Versatz ${f1(r.sprung, 3)} m`;
      zeige(meldung);
      ok(r.drueben < (lkw ? 60 : 7) && r.sprung < 0.05, meldung);
    }

    const voll = ausweichen(LaborVerkehr, false, false, 1);
    ok(voll.drueben < 7 && voll.sprung < 0.05, 'Ausscheren bei Vollbremsung');
    ok(ausweichen(OhneBremsung, false).drueben < 7, 'Bei 65 Prozent Bremsung bleiben die Ecken frei');
    ok(ausweichen(OhneBremsung, false, false, 1).rempler > 0, 'Ausscheren ohne Reaktion auf die Bremsung: Der Sportwagen trifft Adam nicht');
    // Mit 70 m Vorsprung und leichter Bremsung schafft Adam Platz, bevor der Sportwagen ihn einholt.
    const fern = ausweichen(LaborVerkehr, false, true);
    const frei = ausweichen(OhneBremsung, false, true);
    ok(fern.tempo > 0 && fern.tempo === frei.tempo, `Ausscheren 70 m hinter Adam: Tempo ${fern.tempo} statt ${frei.tempo} m/s`);
    const fest = ausweichen(OhneBremsweg, true);
    ok(!fest.drueben && !fest.rempler, 'Ohne Bremsweg: Der Lkw bleibt nicht während des Spurwechsels stehen');
  }

  // Ausscheren in einem Zug: Ein Wagen rollt hinter dem stehenden Mini Adam aus, bleibt hinter ihm stehen und zieht
  // dann auf die freie Spur daneben – mit dem längsten Wechsel, den sich einer vornimmt (Lkw 5,5 s, Pkw 3,6 s). Zur
  // Seite kommt er nur, so weit er rollt; also hat er hinter Mini Adam so viel Platz gelassen, wie er dafür braucht
  // (ausscherRaum), lenkt scharf ein (einlenken) und ist vorbei, ohne noch einmal anzuhalten oder zurückzusetzen.
  // Gegenprobe 1: Hält er mit dem bloßen Abstand im Stand (Lkw 4 m, Pkw 3 m), reicht der Platz nicht – er muss erst
  // zurücksetzen. Gegenprobe 2 (Pkw): Bleibt er bei seinem Vorhaben, statt schärfer einzulenken (wie bis zum
  // 17.12.2026), rollt er bis vor Mini Adams Heck und bleibt schräg stehen. (Ein Lkw lenkt immer so scharf ein, wie
  // er kann – kriechWeg: anderthalb Längen –, für ihn gibt es diese Gegenprobe nicht.)
  {
    const schert = (Verkehr, kind, dauer) => {
      const P = adam(0, 2, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-80, 2, 40, { kind, wunsch: 100, bleibt: true });
      B.spiele(40);
      const stand = c.speed < 0.05;
      const platz = P.s - c.s - (P.len + c.len) / 2;
      B.wechsle(c, 1, { blinken: 0.5, dauer });
      const t0 = B.t;
      let rollte = false;
      let haelt = 0;
      let zurueck = 0;
      let rempler = 0;
      let luft = Infinity;
      let vorbei = Infinity;
      B.spiele(90, (t, ev) => {
        // (steht: langsamer als 0,3 m/s, wie im Verkehr)
        if (c.speed >= 0.3) rollte = true;
        else if (rollte) haelt += DT;
        zurueck += c.vz * DT;
        for (const e of ev) if (e.type === 'crash') rempler++;
        if (Math.abs(c.s - P.s) < (c.len + P.len) / 2) luft = Math.min(luft, Math.abs(c.x - P.x) - (c.w + P.w) / 2);
        if (c.s - c.len / 2 > P.s + P.len / 2) {
          vorbei = t - t0;
          return false;
        }
      });
      return { stand, platz, haelt, zurueck, rempler, luft, vorbei };
    };
    class OhneAusscherRaum extends LaborVerkehr {
      ausscherRaum() {
        return 0;
      }
    }
    class LenktNichtEin extends LaborVerkehr {
      einlenken() {}
    }
    for (const [wer, kind, dauer] of [
      ['Lkw', 'lkw', 5.5],
      ['Pkw', 'kompakt', 3.6],
    ]) {
      const r = schert(LaborVerkehr, kind, dauer);
      const g1 = schert(OhneAusscherRaum, kind, dauer);
      const g2 = kind === 'lkw' ? null : schert(LenktNichtEin, kind, dauer);
      zeige(`${wer} schert hinter dem stehenden Mini Adam aus: hielt ${f1(r.platz)} m hinter ihm, vorbei nach ${f1(r.vorbei)} s, dabei ${f1(r.haelt)} s gestanden, ${f1(r.zurueck)} m zurückgesetzt, ${f1(r.luft, 2)} m Luft zur Seite (mit dem bloßen Abstand: hielt ${f1(g1.platz)} m hinter ihm, ${f1(g1.zurueck)} m zurückgesetzt, vorbei nach ${f1(g1.vorbei)} s${g2 ? `; ohne Einlenken: ${f1(g2.vorbei)} s, ${f1(g2.haelt)} s gestanden, ${f1(g2.zurueck)} m zurückgesetzt` : ''})`);
      // (0,2 m: AUS.luft in traffic.js sind 0,25 m)
      ok(r.stand && r.haelt === 0 && r.zurueck === 0 && r.rempler === 0 && r.luft >= 0.2 && r.vorbei < g1.vorbei, `Ausscheren in einem Zug (${wer}): ${r.stand ? '' : 'stand vorher nicht, '}${f1(r.haelt)} s noch einmal gestanden, ${f1(r.zurueck)} m zurückgesetzt, ${r.rempler} Rempler, ${f1(r.luft, 2)} m Luft, vorbei nach ${f1(r.vorbei)} s (mit dem bloßen Abstand ${f1(g1.vorbei)} s)`);
      // (einen Meter: ZURUECK.mehr in traffic.js sind 0,3 m – wem Platz fehlt, der setzt mindestens so weit zurück)
      ok(g1.platz < r.platz - 1 && g1.zurueck > 1 && g1.rempler === 0, `Ausscheren in einem Zug (${wer}), Gegenprobe (hält mit dem bloßen Abstand im Stand): hielt ${f1(g1.platz)} m hinter ihm (sonst ${f1(r.platz)} m), setzte ${f1(g1.zurueck)} m zurück, ${g1.rempler} Rempler – der Platz reicht auch so`);
      if (!g2) continue;
      ok(r.vorbei < g2.vorbei, `Ausscheren in einem Zug (${wer}): vorbei nach ${f1(r.vorbei)} s (ohne Einlenken ${f1(g2.vorbei)} s)`);
      // (wer mitten im Wechsel stehen bleibt, setzt erst nach AUS.stand = 2 s zurück)
      ok(g2.haelt > 2, `Ausscheren in einem Zug (${wer}), Gegenprobe (lenkt nicht schärfer ein): nur ${f1(g2.haelt)} s gestanden – dem Wechsel fehlt in dieser Lage kein Platz`);
    }
  }

  // Wer steht, kommt nicht zur Seite (der Eigentümer, 17.12.2026: „Hier ist gerade ein LKW vom Stand aus nach rechts
  // geslided“ – „Das war beim Einfädeln vor einer Baustelle“). Die Schlange vor einer Baustelle; Mini Adam steht ein
  // Stück dahinter und sieht zu. Gemessen wird von außen, mit dem Beobachter des Labors und so, wie Teil 2 es in jeder
  // Lage tut: die Meter, die einer weiter zur Seite kommt, als er rollt (gleitet), die Grad, um die er sich im Stand
  // dreht, der größte Winkel zwischen seiner gezeichneten Richtung und seinem Weg, die Meter, die er dabei quer zu
  // seiner Nase rutscht, und auf wie vielen eigenen Längen er die Spur wechselt (GRENZEN).
  // Zuerst, aus dem Stand: Der Letzte der Schlange hält, hinter ihm steht ein Sattelzug (dann ein Pkw) mit seinem
  // Abstand im Stand und blinkt nach rechts; rechts ist frei. Er bleibt zehn Sekunden lang, wo er ist – zum
  // Hinausrollen fehlt ihm der Platz (ausscherbar).
  // Dann, im Rollen: Die Schlange rollt, und er zieht hinter ihr nach rechts hinaus – der Sattelzug auf anderthalb
  // eigenen Längen (AUS.laengen), und beide zeigen dabei, wohin sie rollen. (Vor dem Sattelzug rollt sie mit 12 km/h,
  // vor dem Pkw mit 8: So langsam zieht auch der Pkw im Kriechen hinaus, scharf eingelenkt – und so langsam, unter
  // AUS.kriech, hätte der Sattelzug hinter ihr den Platz dafür nicht.)
  // Zuletzt, mitten im Hinausziehen: Kaum hat der Sattelzug damit begonnen, hält der vor ihm scharf an. Er rollt
  // heran, so weit es geht, und bleibt schräg stehen – acht Sekunden lang keinen Millimeter zur Seite, keinen Grad
  // gedreht, und gezeichnet so schräg, wie er zuletzt rollte. Dann geht es weiter, und er rollt hinüber.
  // Gegenproben, je eine Regel wie bis zum 17.12.2026: (1) Wer länger als zwei Sekunden steht, zieht auch ohne Platz
  // hinaus und kommt im Stand zur Seite, und im Kriechen gilt für alle der Weg des Pkw (rangiertImStand) – aus dem
  // Stand gleitet er, und der Sattelzug wechselt im Rollen die Spur auf weniger als einer eigenen Länge. (2) Gezeichnet
  // wird die Querfahrt, höchstens 8° (zeichnetWieBisher) – der Pkw, der mit fast 30° hinauszieht, steht dabei beinahe
  // gerade und rutscht quer zu seiner Nase, und der schräg stehende Sattelzug ist gerade gezeichnet. (3) Beides
  // zusammen – der Gleitende dreht sich im Stand.
  {
    const rangiertImStand = (Verkehr) =>
      class extends Verkehr {
        // (3 m/s: AUS.kriech · 2 s: AUS.stand · ein Viertel: AUS.rangieren, das es nicht mehr gibt)
        querSchritt(c, dt) {
          const ch = c.change;
          const rollt = ch.wartet ? 0 : Math.max(Math.min(1, c.speed / 3), c.steht > 2 ? 0.25 : 0);
          return (((ch.rueck ? -1.4 : 1) * rollt) / ch.dur) * dt;
        }

        ausscherbar() {
          return true;
        }
      };
    const zeichnetWieBisher = (Verkehr) =>
      class extends Verkehr {
        // (aus der Querfahrt und mindestens 4 m/s, bei 0,14 rad gedeckelt: querYaw in traffic.js bis zum 17.12.2026)
        place(c, sPlayer) {
          super.place(c, sPlayer);
          c.v.group.rotation.y = c.vx ? Math.min(0.14, Math.max(-0.14, -Math.atan(c.vx / Math.max(c.speed, 4)))) : 0;
        }
      };
    const Rangiert = rangiertImStand(LaborVerkehr);
    const Gezeichnet = zeichnetWieBisher(LaborVerkehr);
    const Beides = zeichnetWieBisher(Rangiert);
    // (jeder Stehende gilt gleich als einer, der nicht weiterfährt: stehtFest ohne ZURUECK.geduld; 0,3 m/s: STAND_V)
    class OhneGeduld extends LaborVerkehr {
      stehtFest(o) {
        return !!o && o.speed < 0.3;
      }
    }
    /** Gezeichnete Richtung von c (Grad; nach rechts positiv). */
    const grad = (c) => (-c.v.group.rotation.y * 180) / Math.PI;
    /**
     * Die Schlange: ihr Letzter (vorn) bei 300 m auf der dritten Spur, mit kmh; dahinter c (kind) mit dem Abstand, den
     * sein Fahrer bei diesem Tempo hält; Mini Adam steht 100 m hinter dem Letzten. Die Baustelle beginnt 300 m weiter
     * (die beiden linken Spuren enden 50 m vor dem Letzten: WORK.lead).
     */
    const schlange = (Verkehr, kind, kmh) => {
      const P = adam(200, 2, 0);
      const B = buehne({ Verkehr, spieler: P });
      B.tr.work = { s0: 600 };
      const vorn = B.auto(300, 2, kmh, { wunsch: kmh, bleibt: true });
      const f = kind === 'lkw' ? lkwFahrer() : pkwFahrer();
      const c = B.auto(vorn.s - (vorn.len + masse(kind).length) / 2 - f.s0 - kmh * KMH * f.T, 2, kmh, { kind, wunsch: 80, bleibt: true });
      const beob = new Beobachter();
      return { B, P, vorn, c, beob, bild: (t, ev) => beob.bild(B.tr, P, DT, t, ev) };
    };
    /** Was der Beobachter über die Lage sagt. */
    const gemessen = (beob) => ({ gleitet: beob.m.gleitet, dreht: beob.m.drehtImStand, gier: beob.m.gierFehler, rutscht: beob.m.rutscht, wechsel: beob.m.wechselGanz, weg: beob.m.wechselWegMin });
    const sauber = (r) => r.gleitet <= grenze('gleitet') && r.dreht <= grenze('drehtImStand') && r.gier <= grenze('gierFehler') && r.rutscht <= grenze('rutscht') && r.weg >= grenze('wechselWeg');
    const zahlen = (r) => `${f1(r.gleitet, 3)} m zur Seite, ohne zu rollen, ${f1(r.dreht, 2)}° im Stand gedreht, ${f1(r.gier)}° neben seinem Weg gezeichnet, ${f1(r.rutscht, 2)} m quer gerutscht${r.wechsel ? `, Spurwechsel auf ${f1(r.weg, 2)} Längen` : ''}`;

    const ausDemStand = (Verkehr, kind) => {
      const { B, vorn, c, beob, bild } = schlange(Verkehr, kind, 0);
      // (halt: Er steht, bis es weitergeht – ein Wagen mit Wunschtempo 0 kriecht noch mit 0,1 m/s)
      vorn.halt = true;
      const platz = luecke(c, vorn);
      B.wechsle(c, 3, { blinken: 1.2 });
      const x0 = c.x;
      const s0 = c.s;
      let quer = 0;
      let zurueck = 0;
      B.spiele(10, (t, ev) => {
        bild(t, ev);
        quer = Math.max(quer, Math.abs(c.x - x0));
        zurueck = Math.max(zurueck, s0 - c.s);
      });
      return { platz, quer, zurueck, ...gemessen(beob) };
    };
    const imRollen = (Verkehr, kind, haeltBei = null) => {
      const { B, vorn, c, beob, bild } = schlange(Verkehr, kind, kind === 'lkw' ? 12 : 8);
      B.spiele(2, bild);
      B.wechsle(c, 3, { blinken: 0.5 });
      const spur = [[c.s, c.x]];
      const rollt = (t, ev) => {
        bild(t, ev);
        spur.push([c.s, c.x]);
      };
      /** Die Richtung seines Wegs auf dem letzten halben Meter (Grad; nach rechts positiv). */
      const zuletzt = () => {
        const [s1, x1] = spur[spur.length - 1];
        let i = spur.length - 1;
        while (i > 0 && s1 - spur[i][0] < 0.5) i--;
        return (Math.atan((x1 - spur[i][1]) / (s1 - spur[i][0])) * 180) / Math.PI;
      };
      let stand = null;
      if (haeltBei !== null) {
        // der Letzte hält, sobald c so weit hinausgezogen ist (Anteil seines Wechsels), und beide stehen
        B.spiele(30, (t, ev) => {
          rollt(t, ev);
          if (c.change && c.change.k >= haeltBei) vorn.halt = true;
          return !(vorn.halt && c.speed === 0 && vorn.speed === 0);
        });
        stand = { steht: vorn.halt && c.speed === 0 && !!c.change, k: c.change ? c.change.k : 0, platz: luecke(c, vorn), weg: zuletzt(), grad: grad(c), quer: 0, dreht: 0, rollte: 0 };
        const dort = { x: c.x, s: c.s, grad: grad(c) };
        B.spiele(8, (t, ev) => {
          bild(t, ev);
          stand.quer = Math.max(stand.quer, Math.abs(c.x - dort.x));
          stand.rollte = Math.max(stand.rollte, Math.abs(c.s - dort.s));
          stand.dreht = Math.max(stand.dreht, Math.abs(grad(c) - dort.grad));
        });
        vorn.halt = false;
        vorn.v0 = 30 * KMH;
      }
      let drueben = Infinity;
      const t0 = B.t;
      B.spiele(60, (t, ev) => {
        rollt(t, ev);
        if (!c.change && c.lane === 3) {
          drueben = t - t0;
          return false;
        }
      });
      return { stand, drueben, ...gemessen(beob) };
    };

    for (const [wer, kind] of [
      ['Sattelzug', 'lkw'],
      ['Pkw', 'kompakt'],
    ]) {
      const lkw = kind === 'lkw';
      // aus dem Stand
      const r = ausDemStand(LaborVerkehr, kind);
      const g1 = ausDemStand(Rangiert, kind);
      const g3 = ausDemStand(Beides, kind);
      zeige(`${wer} steht in der Schlange vor der Baustelle (${f1(r.platz)} m hinter dem Letzten) und blinkt nach rechts: in 10 s ${f1(r.quer, 3)} m zur Seite; ${zahlen(r)} (rangiert er im Stand: ${f1(g1.quer, 2)} m zur Seite; ${zahlen(g1)}; dazu gezeichnet wie bisher: ${f1(g3.dreht, 1)}° im Stand gedreht)`);
      // (ein Millimeter: Er steht, und zur Seite kommt nur, wer rollt)
      ok(r.quer < 0.001 && sauber(r), `In der Schlange vor der Baustelle (${wer}, aus dem Stand): in 10 s ${f1(r.quer, 3)} m zur Seite gekommen; ${zahlen(r)}`);
      ok(g1.quer >= 0.001 && g1.gleitet > GRENZEN.gleitet, `In der Schlange vor der Baustelle (${wer}, aus dem Stand), Gegenprobe (rangiert im Stand): ${f1(g1.quer, 3)} m zur Seite gekommen; ${zahlen(g1)} – die Prüfung sieht das Gleiten nicht`);
      ok(g3.dreht > GRENZEN.drehtImStand, `In der Schlange vor der Baustelle (${wer}, aus dem Stand), Gegenprobe (rangiert im Stand und ist gezeichnet wie bisher): ${f1(g3.dreht, 2)}° im Stand gedreht – die Prüfung sieht das Drehen nicht`);
      // … und er setzt dafür auch nicht zurück: Der vor ihm steht erst seit eben, es kann gleich weitergehen (im Stau
      // setzt niemand zurück – erst hinter einem, der ZURUECK.geduld Sekunden steht; das prüfen die Lagen hinter dem
      // quer stehenden Mini Adam). Gegenprobe: Ohne diese Geduld setzt er binnen der zehn Sekunden zurück.
      const g4 = ausDemStand(OhneGeduld, kind);
      zeige(`${wer} in der Schlange, aus dem Stand: in 10 s ${f1(r.zurueck, 3)} m zurückgesetzt (ohne Geduld: ${f1(g4.zurueck, 2)} m)`);
      // (ein Millimeter: Er steht. Ein Meter: mehr als die 0,3 m, um die jeder mindestens zurücksetzt – ZURUECK.mehr)
      ok(r.zurueck < 0.001, `In der Schlange vor der Baustelle (${wer}, aus dem Stand): in 10 s ${f1(r.zurueck, 3)} m zurückgesetzt – im Stau setzt niemand zurück`);
      ok(g4.zurueck > 1, `In der Schlange vor der Baustelle (${wer}, aus dem Stand), Gegenprobe (ohne Geduld): ${f1(g4.zurueck, 2)} m zurückgesetzt – die Prüfung sieht das Zurücksetzen nicht`);

      // im Rollen
      const q = imRollen(LaborVerkehr, kind);
      const h1 = imRollen(Rangiert, kind);
      const h2 = imRollen(Gezeichnet, kind);
      zeige(`${wer} zieht hinter der rollenden Schlange hinaus: drüben nach ${f1(q.drueben)} s; ${zahlen(q)} (rangiert wie bisher: Spurwechsel auf ${f1(h1.weg, 2)} Längen; gezeichnet wie bisher: ${f1(h2.gier)}° neben seinem Weg, ${f1(h2.rutscht, 2)} m quer gerutscht)`);
      ok(q.drueben < Infinity && q.wechsel === 1 && sauber(q), `In der Schlange vor der Baustelle (${wer}, im Rollen): ${q.drueben < Infinity ? `drüben nach ${f1(q.drueben)} s` : 'kam nicht hinüber'}, ${q.wechsel} ganze Spurwechsel; ${zahlen(q)}`);
      // (für den Pkw galt im Kriechen schon immer sein Weg, AUS.kriech mal Dauer. Und der Sattelzug fährt nie steiler
      // als 13°: Zwischen den 8°, mit denen er bisher höchstens gezeichnet war, und seinem Weg liegt weniger, als die
      // Grenze zulässt)
      if (lkw) ok(h1.wechsel === 1 && h1.weg < GRENZEN.wechselWeg, `In der Schlange vor der Baustelle (${wer}, im Rollen), Gegenprobe (im Kriechen gilt für alle der Weg des Pkw): Spurwechsel auf ${f1(h1.weg, 2)} Längen – die Prüfung sieht den zu kurzen Weg nicht`);
      else ok(h2.gier > GRENZEN.gierFehler && h2.rutscht > GRENZEN.rutscht, `In der Schlange vor der Baustelle (${wer}, im Rollen), Gegenprobe (gezeichnet wie bisher): höchstens ${f1(h2.gier)}° neben seinem Weg gezeichnet, ${f1(h2.rutscht, 2)} m quer gerutscht – die Prüfung sieht es nicht`);
      if (!lkw) continue;

      // mitten im Hinausziehen (nur der Sattelzug: Ein Pkw ist hinter einem, der beim Hinausziehen noch rollte, seitlich
      // vorbei, bevor er ihn erreicht)
      const m = imRollen(LaborVerkehr, kind, 0.05);
      const m2 = imRollen(Gezeichnet, kind, 0.05);
      const st = m.stand;
      zeige(`${wer} mitten im Hinausziehen, die Schlange hält: steht bei ${f1(100 * st.k, 0)} % seines Wechsels ${f1(st.platz, 2)} m hinter dem Letzten, zuletzt mit ${f1(st.weg)}° gerollt, gezeichnet mit ${f1(st.grad)}°; in 8 s ${f1(st.quer, 3)} m zur Seite, ${f1(st.dreht, 2)}° gedreht; danach drüben nach ${f1(m.drueben)} s; ${zahlen(m)} (gezeichnet wie bisher: im Stand mit ${f1(m2.stand.grad)}°)`);
      // (10°: Der Sattelzug fährt mitten im Wechsel mit 13° – so schräg soll er dort auch stehen. 2°: Mehr liegt
      // zwischen Weg und Zeichnung auch im Labor kaum, GRENZEN.gierFehler)
      ok(st.steht && st.k > 0.2 && st.k < 0.8 && st.weg > 10 && Math.abs(st.grad - st.weg) < 2, `In der Schlange vor der Baustelle (${wer}, mitten im Hinausziehen): ${st.steht ? '' : 'blieb nicht stehen, '}bei ${f1(100 * st.k, 0)} % seines Wechsels, zuletzt mit ${f1(st.weg)}° gerollt, gezeichnet mit ${f1(st.grad)}°`);
      ok(st.quer < 0.001 && st.rollte < 0.001 && st.dreht < 0.01, `In der Schlange vor der Baustelle (${wer}, mitten im Hinausziehen): im Stand ${f1(st.quer, 3)} m zur Seite, ${f1(st.rollte, 3)} m gerollt, ${f1(st.dreht, 2)}° gedreht`);
      ok(m.drueben < Infinity && m.wechsel === 1 && sauber(m), `In der Schlange vor der Baustelle (${wer}, mitten im Hinausziehen): ${m.drueben < Infinity ? `drüben nach ${f1(m.drueben)} s` : 'kam nicht hinüber'}, ${m.wechsel} ganze Spurwechsel; ${zahlen(m)}`);
      ok(m2.stand.steht && Math.abs(m2.stand.grad - m2.stand.weg) >= 2, `In der Schlange vor der Baustelle (${wer}, mitten im Hinausziehen), Gegenprobe (gezeichnet wie bisher): zuletzt mit ${f1(m2.stand.weg)}° gerollt, gezeichnet mit ${f1(m2.stand.grad)}° – die Prüfung sieht nicht, dass er gerade gezeichnet ist`);
    }
  }

  // Wer umkehrt, dreht erst die Nase: Zur Seite kommt einer nur, so weit sie dorthin zeigt (nachDerNase in traffic.js).
  // Drei Lagen, in denen der Weg sonst in einem einzigen Bild knickt. (1) Ein Pkw zieht mit 12,6 km/h hinaus – langsam
  // genug für einen steilen Weg, aber zu schnell, um anzuhalten und zu warten (kriecht) –, da zieht von der anderen
  // Seite einer auf dieselbe Spur. Er zieht zurück. (2) Er zieht gerade zurück, die Nase 20° zur alten Spur, da ist
  // drüben frei, und er zieht doch hinüber. (3) Er wartet mitten im Hinüberziehen eine Sekunde auf einen neben sich,
  // rollt dabei aus und dreht die Nase zurück, und zieht dann weiter. Gemessen wird, wie weit er von da an quer zu
  // seiner Nase rutscht (danach): nicht weiter, als sie zum Geradestellen braucht (GRENZEN.rutscht), und in (3) gar
  // nicht, denn dort lenkt er nur wieder ein. Auf dem Rückweg (1) zeigt sie, wohin er rollt (GRENZEN.gierFehler). Die
  // Rüttel-Probe fand (1) am 22.12.2026 in der Lage „quer“ (Verschiebung 5, Keim 2: 0,72 m), und mit (3) kam beim
  // Nachmessen noch einer auf 0,55 m. Gegenprobe: Der Weg knickt wie bis dahin.
  {
    class Knickt extends LaborVerkehr {
      nachDerNase(c, k) {
        return k;
      }
    }
    const FAELLE = [
      { wie: 'er zieht zurück', kmh: 12.6, spur: 1, grenze: GRENZEN.rutscht },
      { wie: 'er zieht doch noch hinüber', kmh: 12.6, k: 0.4, nase: -0.35, spur: 2, grenze: GRENZEN.rutscht },
      { wie: 'er zieht nach dem Warten weiter', kmh: 10, k: 0.45, nase: 0.6, spur: 2, grenze: 0.05 },
    ];
    const knick = (Verkehr, fall) => {
      const B = buehne({ Verkehr });
      const beob = new Beobachter();
      const c = B.auto(300, 1, fall.kmh, { bleibt: true });
      const zurueck = fall.spur === 1;
      const wartet = fall.nase > 0;
      let o = null;
      if (zurueck) o = B.auto(300, 3, fall.kmh, { bleibt: true });
      // (drüben neben ihm, 2,5 m überdeckt und 4 km/h schneller: nach einer Sekunde vorbei)
      else if (wartet) {
        o = B.auto(300, 2, fall.kmh + 4, { bleibt: true, wunsch: fall.kmh + 4 });
        o.s = c.s + (c.len + o.len) / 2 - 2.5;
      }
      const ch = B.wechsle(c, 2, fall.k ? { blinken: 0, k: fall.k } : { blinken: 0.5 });
      if (fall.k) Object.assign(c, { gier: fall.nase, steig: Math.tan(fall.nase) });
      const r = { dauer: Infinity, danach: 0, schief: 0 };
      // (t0: Von da an soll sein Weg zur anderen Seite führen, oder weiter)
      let t0 = zurueck || wartet ? null : 0;
      let gewartet = false;
      let vor = { x: c.x, s: c.s };
      B.spiele(15, (t, ev) => {
        beob.bild(B.tr, B.P, DT, t, ev);
        if (zurueck && !o.change && t0 === null && ch.k >= 0.33) B.wechsle(o, 2, { blinken: 0, fest: true });
        if (ch.wartet) gewartet = true;
        if (t0 === null && (zurueck ? ch.rueck : gewartet && !ch.wartet)) t0 = t;
        // (gezeichnet dreht sich ein Wagen gegen die Richtung von x)
        const dx = c.x - vor.x;
        const ds = c.s - vor.s;
        if (t0 !== null && ds > 1e-6) {
          const winkel = Math.abs(Math.atan(dx / ds) + c.v.group.rotation.y);
          r.danach += Math.sin(winkel) * Math.hypot(dx, ds);
          // (der Rückweg führt zu kleinerem x)
          if (zurueck && dx < 0) r.schief = Math.max(r.schief, (winkel * 180) / Math.PI);
        }
        vor = { x: c.x, s: c.s };
        if (!c.change) {
          r.dauer = t - t0;
          return false;
        }
      });
      return { ...r, los: t0 !== null, spur: c.lane, rutscht: beob.m.rutscht, gleitet: beob.m.gleitet };
    };
    for (const fall of FAELLE) {
      const r = knick(LaborVerkehr, fall);
      const g = knick(Knickt, fall);
      const lage = `Mitten im Wechsel, ${fall.wie}`;
      const zurueck = fall.spur === 1;
      zeige(`${lage}: danach ${f1(r.danach, 2)} m quer gerutscht, nach ${f1(r.dauer)} s auf Spur ${r.spur}${zurueck ? `, auf dem Rückweg ${f1(r.schief)}° neben seinem Weg` : ''} (knickt sein Weg wie bisher: ${f1(g.danach, 2)} m, ${f1(g.dauer)} s)`);
      ok(r.los && r.spur === fall.spur && r.dauer < 8, `${lage}: ${r.los ? `nach ${f1(r.dauer)} s auf Spur ${r.spur}` : 'kam nicht dazu'}`);
      ok(r.danach <= fall.grenze && r.rutscht <= GRENZEN.rutscht && r.gleitet <= GRENZEN.gleitet, `${lage}: danach ${f1(r.danach, 2)} m quer zu seiner Nase gerutscht (Grenze ${fall.grenze}), im Ganzen ${f1(r.rutscht, 2)} m am Stück, ${f1(r.gleitet, 3)} m zur Seite, ohne zu rollen`);
      ok(r.schief <= GRENZEN.gierFehler, `${lage}: auf dem Rückweg ${f1(r.schief)}° neben seinem Weg gezeichnet`);
      ok(g.los && g.danach > fall.grenze && (!zurueck || g.schief > GRENZEN.gierFehler), `${lage}, Gegenprobe (sein Weg knickt): danach ${f1(g.danach, 2)} m quer gerutscht, ${f1(g.schief)}° neben seinem Weg – die Prüfung sieht es nicht`);
    }
  }

  // Wer zurücksetzen muss, dem machen die hinter ihm Platz. Seit zur Seite nur kommt, wer rollt, muss zurücksetzen,
  // wer zu dicht hinter Mini Adam steht (ZURUECK) – und kann es nicht, solange hinter ihm einer steht. Die Vermessung
  // über 18 Keime fand den Knoten (Lage „quer“, Keim 18): Ein Sattelzug hatte seinen Spurwechsel 13,8 m hinter dem
  // quer stehenden Mini Adam beendet und brauchte 30,4 m; der Sattelzug hinter ihm setzte nach seinen 20 s Geduld für
  // sich selbst zurück, auf 16,95 m – dem vorderen fehlten zum Zurücksetzen 96 cm –, und zog dann nicht einmal hinaus:
  // Er rechnete mit dem Platz, den er sich eben geschaffen hatte (hier ginge es ja noch voran). Beide standen bis zum
  // Ende des Laufs, 573 s, und drei weitere hinter ihnen. Vier Lagen, die ersten beiden hinter dem quer über den
  // beiden rechten Spuren stehenden Mini Adam, der vorderste Sattelzug 13,8 m hinter ihm:
  // (1) Hinter ihm stehen zwei Sattelzüge, jeder mit seinem Abstand im Stand (8,9 m). Der vorderste zeigt mit dem
  // Warnblinker, dass er zurücksetzen will (rueckWunsch); der hinter ihm will es darum auch, der letzte setzt gleich
  // zurück und dann der mittlere (platzMachen) – nicht erst, wenn seine eigene Geduld um ist. Wer dabei selbst Platz
  // zum Ausscheren gewinnt, zieht hinaus; am Ende sind alle drei an Mini Adam vorbei. Gegenprobe (niemand macht
  // Platz): Der mittlere setzt erst nach seinen 20 s Geduld zurück, und dann für sich.
  // (2) Hinter ihm rollt einer im Schritttempo heran, der auf seiner Spur bleibt (wie eine Kolonne): Er hält so früh,
  // dass der vorderste zurücksetzen kann (rueckRaum), und der kommt vorbei. Gegenprobe (er hält wie hinter jedem
  // Stehenden): Der vorderste steht bis zum Ende der Lage.
  // (3) Ein Sattelzug steht 8,9 m hinter einem, der nicht weiterfährt (schon eine halbe Minute; Mini Adam ist weit
  // weg). Er setzt zurück, bis ihm der Platz zum Ausscheren reicht, und zieht dann auch hinaus (haeltPlatz).
  // Gegenprobe (er hält den Platz vor sich nicht frei und rechnet mit ihm): Er setzt zurück und bleibt dann mit dem
  // Blinker stehen.
  // (4) Dieselbe Lage, aber der Vordermann will nach sechs Sekunden selbst hinaus und blinkt – gut eine halbe Minute
  // lang, dann lässt er es. Der Sattelzug setzt gerade zurück; danach lässt er ihm den Vortritt und blinkt selbst
  // nicht mehr (vortritt). Er bleibt, wo er ist, solange der Vordermann steht, und zieht hinaus, sobald der nicht mehr
  // blinkt. Gegenprobe (dieselbe): Er rückt wieder auf und muss ein zweites Mal zurücksetzen. So gemessen im Labor,
  // als die Regel dafür fehlte (Lage „quer“, Keim 1): Ein Sattelzug hatte auf 16,2 m zurückgesetzt, sein Vordermann
  // begann zu blinken, und er rückte wieder auf 8,4 m auf – der Nächste hinter ihm gleich mit, auf 7,6 m.
  {
    class NiemandMachtPlatz extends LaborVerkehr {
      platzMachen() {}

      rueckRaum() {
        return 0;
      }
    }
    class HaeltWieImmer extends LaborVerkehr {
      rueckRaum() {
        return 0;
      }
    }
    class RechnetMitDemPlatz extends LaborVerkehr {
      haeltPlatz() {
        return false;
      }
    }
    const luecke = (a, b) => a.s - b.s - (a.len + b.len) / 2;
    /** Mini Adam quer über den beiden rechten Spuren, X 13,8 m hinter ihm auf der rechten; dahinter, was folgt(B, X) hinstellt. */
    const hinterX = (Verkehr, folgt, sek) => {
      const P = adam(0, 2.5, 0);
      const B = buehne({ Verkehr, spieler: P });
      const X = B.auto(-50, 3, 0, { kind: 'lkw', wunsch: 85 });
      X.s = P.s - (P.len + X.len) / 2 - 13.8;
      const hinten = folgt(B, X);
      const wagen = [X, ...hinten];
      const beob = new Beobachter();
      const vorbei = wagen.map(() => Infinity);
      // (was X will: sein Wunsch in Metern und seine Blinker, sobald er ihn hat; wann der hinter ihm zurückzusetzen
      // beginnt; wie weit X selbst zurücksetzt)
      const r = { wunsch: 0, blink: 0, ab: Infinity, zurueck: 0, rempler: 0, enge: Infinity };
      const F = hinten[0];
      B.spiele(sek, (t, ev) => {
        for (const e of ev) if (e.type === 'crash') r.rempler++;
        beob.bild(B.tr, P, DT, t, ev);
        if (X.rueckWunsch > 0 && !r.wunsch) {
          r.wunsch = X.rueckWunsch;
          r.blink = X.blink;
        }
        if (F.vz > 0 && r.ab === Infinity) r.ab = t;
        r.zurueck += X.vz * DT;
        wagen.forEach((c, i) => {
          if (vorbei[i] === Infinity && c.s > P.s + (c.len + P.len) / 2 + 2) vorbei[i] = t;
          if (Math.abs(c.s - P.s) < (c.len + P.len) / 2) r.enge = Math.min(r.enge, Math.abs(c.x - P.x) - (c.w + P.w) / 2);
        });
        if (vorbei.every((v) => v < Infinity)) return false;
      });
      return { ...r, vorbei, gleitet: beob.m.gleitet, netz: beob.m.ruecksetzer, ineinander: beob.m.ineinander };
    };
    const sauber = (r) => r.rempler === 0 && r.netz === 0 && r.ineinander === 0 && r.gleitet <= GRENZEN.gleitet && r.enge >= 0.2;
    const spaet = (r) => Math.max(...r.vorbei);

    // (1) die Schlange steht
    const schlange = (B, X) => {
      const f = [];
      let vor = X;
      for (let i = 0; i < 2; i++) {
        const c = B.auto(-50, 3, 0, { kind: 'lkw', wunsch: 85 });
        c.s = vor.s - (vor.len + c.len) / 2 - 8.9;
        f.push(c);
        vor = c;
      }
      return f;
    };
    const s1 = hinterX(LaborVerkehr, schlange, 240);
    const g1 = hinterX(NiemandMachtPlatz, schlange, 240);
    // (20 s: ZURUECK.geduld in traffic.js – erst danach setzt einer für sich selbst zurück. Für den vor ihm tut er es
    // gleich: Jeder der drei entscheidet spätestens alle 1,6 s, der letzte setzt gut 9 m zurück, bis der mittlere
    // Platz hat – zusammen höchstens 17 s; gemessen 14,8 s, in der Gegenprobe 21,3 s)
    const gleich = (r) => r.ab < 20;
    zeige(`hinter dem, der zurücksetzen muss, steht die Schlange: Er will ${f1(s1.wunsch)} m zurück (Blinker ${s1.blink}), der hinter ihm setzt nach ${f1(s1.ab)} s zurück; er selbst setzt ${f1(s1.zurueck)} m zurück; vorbei nach ${s1.vorbei.map((v) => f1(v)).join(', ')} s; engste Luft neben Mini Adam ${f1(s1.enge, 2)} m (niemand macht Platz: der hinter ihm setzt nach ${f1(g1.ab)} s zurück; vorbei nach ${g1.vorbei.map((v) => f1(v)).join(', ')} s)`);
    ok(s1.wunsch > 0 && s1.blink === 2, `Hinter dem, der zurücksetzen muss, steht die Schlange: Er will ${f1(s1.wunsch)} m zurück und zeigt es nicht mit dem Warnblinker (Blinker ${s1.blink})`);
    ok(gleich(s1), `Hinter dem, der zurücksetzen muss, steht die Schlange: Der hinter ihm setzt erst nach ${f1(s1.ab)} s zurück – so lange wartet er auch für sich selbst`);
    // (die Lage läuft vier Minuten; gemessen sind alle drei nach anderthalb vorbei)
    ok(spaet(s1) < 240 && s1.zurueck > s1.wunsch - 0.5 && sauber(s1), `Hinter dem, der zurücksetzen muss, steht die Schlange: vorbei nach ${s1.vorbei.map((v) => f1(v)).join(', ')} s, er setzte ${f1(s1.zurueck)} m zurück; ${s1.rempler} Rempler, ${s1.netz}-mal versetzt, ${s1.ineinander}-mal ineinander, ${f1(s1.gleitet, 3)} m geglitten, engste Luft ${f1(s1.enge, 2)} m`);
    ok(!gleich(g1), `Hinter dem, der zurücksetzen muss, steht die Schlange, Gegenprobe (niemand macht Platz): Der hinter ihm setzt nach ${f1(g1.ab)} s zurück – die Lage braucht die Regel nicht`);

    // (2) einer rollt heran und bleibt auf seiner Spur
    // (mit 10 km/h aus 40 m: Bis X festsitzt und es zeigt, nach 2 bis 3,6 s, ist er 34 bis 30 m hinter ihm – zu nah,
    // als dass X vor ihm noch zurücksetzen dürfte, ZURUECK.frei, und weit genug, um bequem früher zu halten)
    const kommt = (B, X) => {
      const c = B.auto(-150, 3, 10, { kind: 'lkw', wunsch: 10, bleibt: true });
      c.s = X.s - (X.len + c.len) / 2 - 40;
      return [c];
    };
    const erster = (r) => r.vorbei[0];
    const s2 = hinterX(LaborVerkehr, kommt, 150);
    const g2 = hinterX(HaeltWieImmer, kommt, 150);
    zeige(`hinter dem, der zurücksetzen muss, rollt einer heran: Er setzt ${f1(s2.zurueck)} m zurück und ist nach ${f1(erster(s2))} s vorbei (der hinter ihm hält wie immer: ${f1(g2.zurueck)} m zurückgesetzt, vorbei nach ${f1(erster(g2))} s)`);
    // (die Lage läuft zweieinhalb Minuten; gemessen ist er nach einer vorbei)
    ok(erster(s2) < 150 && s2.zurueck > s2.wunsch - 0.5 && s2.rempler === 0 && s2.netz === 0 && s2.gleitet <= GRENZEN.gleitet, `Hinter dem, der zurücksetzen muss, rollt einer heran: ${erster(s2) < 150 ? `vorbei nach ${f1(erster(s2))} s` : 'kam nicht vorbei'}, ${f1(s2.zurueck)} m zurückgesetzt (er wollte ${f1(s2.wunsch)}); ${s2.rempler} Rempler, ${s2.netz}-mal versetzt`);
    ok(erster(g2) === Infinity && g2.zurueck < 0.5, `Hinter dem, der zurücksetzen muss, rollt einer heran, Gegenprobe (der hält wie hinter jedem Stehenden): ${erster(g2) < Infinity ? `vorbei nach ${f1(erster(g2))} s` : 'kam nicht vorbei'}, ${f1(g2.zurueck)} m zurückgesetzt – die Lage braucht die Regel nicht`);

    // (3) wer zurückgesetzt hat, zieht auch hinaus – (4) und rückt nicht wieder auf, solange sein Vordermann blinkt
    // (blinkt: von wann bis wann der Vordermann nach links blinkt, s. Er hält und entscheidet nicht selbst, halt:
    // Sein Wunsch ist der der Lage)
    const hinaus = (Verkehr, blinkt = null) => {
      const P = adam(-200, 0, 0);
      const B = buehne({ Verkehr, spieler: P });
      const vorn = B.auto(0, 3, 0, { kind: 'lkw', wunsch: 85, bleibt: true });
      vorn.halt = true;
      // (er steht schon eine halbe Minute: länger als ZURUECK.geduld)
      vorn.steht = 30;
      const c = B.auto(-50, 3, 0, { kind: 'lkw', wunsch: 85 });
      c.s = vorn.s - (vorn.len + c.len) / 2 - 8.9;
      // (mal: so oft setzt er zurück · auf: so weit rückt er nach dem ersten Mal wieder auf, solange der Vordermann
      // blinkt · stumm: so lange zeigt er dabei selbst nicht hinaus – als Letzter im Stau hat er den Warnblinker an)
      const r = { zurueck: 0, vorbei: Infinity, platz: 0, mal: 0, auf: 0, stumm: 0 };
      let setzt = false;
      let hinten = null;
      B.spiele(120, (t) => {
        if (blinkt) vorn.will = t >= blinkt[0] && t < blinkt[1] ? 2 : null;
        if (c.vz > 0 && !setzt) r.mal++;
        if (setzt && c.vz <= 0 && hinten === null) hinten = c.s;
        setzt = c.vz > 0;
        r.zurueck += c.vz * DT;
        if (c.vz > 0) r.platz = luecke(vorn, c);
        if (hinten !== null && blinkt && t < blinkt[1]) {
          r.auf = Math.max(r.auf, c.s - hinten);
          if (Math.abs(c.blink) !== 1 && c.will === null) r.stumm += DT;
        }
        if (c.s > vorn.s + (c.len + vorn.len) / 2 + 2) {
          r.vorbei = t;
          return false;
        }
      });
      return r;
    };
    const s3 = hinaus(LaborVerkehr);
    const g3 = hinaus(RechnetMitDemPlatz);
    zeige(`hinter einem, der nicht weiterfährt: Der Sattelzug setzt ${f1(s3.zurueck)} m zurück (dann ${f1(s3.platz)} m Platz) und ist nach ${f1(s3.vorbei)} s vorbei (rechnet er mit dem Platz vor sich: ${f1(g3.zurueck)} m zurückgesetzt, vorbei nach ${f1(g3.vorbei)} s)`);
    // (die Lage läuft zwei Minuten; gemessen ist er nach 25 s vorbei)
    ok(s3.zurueck > 1 && s3.vorbei < 120, `Hinter einem, der nicht weiterfährt: ${f1(s3.zurueck)} m zurückgesetzt, ${s3.vorbei < 120 ? `vorbei nach ${f1(s3.vorbei)} s` : 'kam nicht vorbei'}`);
    ok(g3.zurueck > 1 && g3.vorbei === Infinity, `Hinter einem, der nicht weiterfährt, Gegenprobe (er rechnet mit dem Platz vor sich): ${f1(g3.zurueck)} m zurückgesetzt, ${g3.vorbei < Infinity ? `vorbei nach ${f1(g3.vorbei)} s` : 'kam nicht vorbei'} – die Lage braucht die Regel nicht`);

    // (4) … und der Vordermann will selbst hinaus
    // (ab 6 s: Da setzt der Sattelzug gerade zurück, von der dritten bis zur elften Sekunde. Bis 45 s: Aufgerückt
    // wäre er nach zehn Sekunden)
    const BLINKT = [6, 45];
    const s4 = hinaus(LaborVerkehr, BLINKT);
    const g4 = hinaus(RechnetMitDemPlatz, BLINKT);
    zeige(`hinter einem, der selbst hinauswill: Der Sattelzug setzt ${s4.mal}-mal zurück (${f1(s4.zurueck)} m), rückt danach ${f1(s4.auf, 2)} m auf, blinkt ${f1(s4.stumm)} s lang nicht und ist nach ${f1(s4.vorbei)} s vorbei (hält er den Platz nicht: ${g4.mal}-mal zurückgesetzt, ${f1(g4.zurueck)} m, ${f1(g4.auf, 2)} m aufgerückt, vorbei nach ${f1(g4.vorbei)} s)`);
    // (5 cm: Er steht. 20 s: Solange der Vordermann blinkt, lässt er ihm den Vortritt – sonst hielte ihn schon sein
    // eigener Blinker an seinem Platz, und die Lage prüfte die Regel nicht)
    ok(s4.mal === 1 && s4.auf < 0.05 && s4.stumm > 20 && s4.vorbei < 120, `Hinter einem, der selbst hinauswill: ${s4.mal}-mal zurückgesetzt, danach ${f1(s4.auf, 2)} m wieder aufgerückt, ${f1(s4.stumm)} s lang ohne Blinker, ${s4.vorbei < 120 ? `vorbei nach ${f1(s4.vorbei)} s` : 'kam nicht vorbei'}`);
    // (1 m: Aufgerückt wäre er um die 8 m, die er zurückgesetzt hat)
    ok(g4.auf > 1 && g4.mal > 1, `Hinter einem, der selbst hinauswill, Gegenprobe (er hält den Platz vor sich nicht frei): ${f1(g4.auf, 2)} m wieder aufgerückt, ${g4.mal}-mal zurückgesetzt – die Lage braucht die Regel nicht`);
  }

  // Wer mitten im Wechsel festsitzt und zurückmuss, dem machen sie auch Platz. Die Rüttel-Probe fand am 22.12.2026, dass
  // die Regeln oben dort nicht griffen (Lage „quer“, Verschiebung 5, Keim 4): Ein Sattelzug stand 26,9 m hinter dem quer
  // stehenden Mini Adam und brauchte 31,6 m, um in zwei Wechseln an ihm vorbeizukommen. Dicht an seinem Heck hing ein
  // Transporter schräg, mitten im Hinüberziehen, und kam nicht weiter, solange der Sattelzug stand; und hinter dem stand
  // schon der nächste Sattelzug. Alle drei warteten aufeinander, bis zum Ende des Laufs, 365 s. Drei Regeln lösen das:
  // Der Transporter zeigt, dass er zurückwill (festImWechsel); der Sattelzug hinter ihm gibt wenigstens so viel nach,
  // wie der Transporter braucht, auch wenn er für sich selbst noch weiter zurückwollte und dafür kein Platz ist
  // (platzMachen); und wer schräg hinter dem Transporter auf der anderen Spur steht, wartet nicht mehr darauf, dass der
  // herüberkommt, sondern fährt an ihm vorbei (willZurueck). Hier stehen dieselben vier in vier Abständen; alle müssen
  // vorbei. In einer fünften Lage hält die Polizei den letzten an: Der gibt nicht nach, und so hat der Sattelzug vor ihm
  // nur die paar Meter, die der Transporter braucht. Gegenprobe: Fehlt eine der drei Regeln, steht in einer der Lagen
  // einer bis zum Ende.
  {
    class ZeigtNichts extends LaborVerkehr {
      festImWechsel(R, c, V) {
        super.festImWechsel(R, c, V);
        c.rueckWunsch = 0;
      }
    }
    // (die Regel bis dahin: Wer selbst zurückwill, hilft nicht, und sonst setzt er so weit zurück, dass er danach wieder
    // seinen Abstand hat, oder gar nicht)
    class DenktErstAnSich extends LaborVerkehr {
      platzMachen(R, c, hier) {
        if (c.rueckWunsch > 0) return;
        super.platzMachen(R, c, hier);
        const o = hier.vor;
        const ganz = o && c.f.s0 + this.ausscherRaum(c, o) + o.rueckWunsch - hier.gVor;
        if (c.zurueck > 0 && c.zurueck < Math.min(32, ganz) - 0.01) Object.assign(c, { zurueck: 0, rueckWunsch: ganz });
      }
    }
    class WartetAufIhn extends LaborVerkehr {
      willZurueck() {
        return false;
      }
    }
    const SEK = 240;
    /** k: so weit ist der Transporter schon hinüber · luft: Meter vor den beiden hinter ihm · haelt: der letzte steht fest. */
    const verkeilt = (Verkehr, [k, luft, haelt]) => {
      const P = adam(0, 2.5, 0);
      const B = buehne({ Verkehr, spieler: P });
      const hinter = (vor, kind, wunsch, meter) => {
        const c = B.auto(-60, 3, 0, { kind, wunsch });
        c.s = vor.s - (vor.len + c.len) / 2 - meter;
        return c;
      };
      const vorn = hinter(P, 'lkw', 85, 26.9);
      const quer = hinter(vorn, 'transporter', 110, 0.5);
      B.wechsle(quer, 2, { blinken: 0, k });
      Object.assign(quer, { steig: -0.65, gier: Math.atan(-0.65) });
      const dahinter = hinter(quer, 'lkw', 85, luft[0]);
      const letzter = hinter(dahinter, 'kompakt', 110, luft[1]);
      if (haelt) letzter.halt = true;
      const wagen = haelt ? [vorn, quer, dahinter] : [vorn, quer, dahinter, letzter];
      const beob = new Beobachter();
      const vorbei = wagen.map(() => Infinity);
      let rempler = 0;
      // (so lange zeigt einer mitten im Wechsel, dass er zurückwill, obwohl er schon rollt, s)
      let zeigtNoch = 0;
      B.spiele(SEK, (t, ev) => {
        for (const e of ev) if (e.type === 'crash') rempler++;
        beob.bild(B.tr, P, DT, t, ev);
        for (const c of wagen) if (c.change && c.change.t >= c.change.delay && c.rueckWunsch > 0 && (c.vz > 0 || c.speed > 0.3)) zeigtNoch += DT;
        wagen.forEach((c, i) => {
          if (vorbei[i] === Infinity && c.s > P.s + (c.len + P.len) / 2 + 2) vorbei[i] = t;
        });
        if (vorbei.every((v) => v < Infinity)) return false;
      });
      return { vorbei, rempler, zeigtNoch, netz: beob.m.ruecksetzer, ineinander: beob.m.ineinander, gleitet: beob.m.gleitet, rutscht: beob.m.rutscht };
    };
    const LAGEN = [
      // #541. Bei 42 % streift der letzte Pkw die Nase des schräg stehenden
      // Transporters, wenn nur das Heck zählt. Mit den beiden Abständen
      // geschah das ab 22,68 bzw. 33,75 s. Beobachter prüft auch diese Ecke.
      [0.42, [5.1, 5.4]],
      [0.42, [3, 3]],
      [0.53, [5.1, 5.4]],
      [0.53, [3, 3]],
      [0.53, [5.1, 4.5], true],
    ];
    const alle = (Verkehr) => LAGEN.map((l) => verkeilt(Verkehr, l));
    const zeiten = (r) => r.vorbei.map((v) => (v < Infinity ? f1(v) : '–')).join(', ');
    const stehen = (rs) => rs.filter((r) => r.vorbei.some((v) => v === Infinity)).length;
    const neu = alle(LaborVerkehr);
    const gegen = [
      ['er zeigt nicht, dass er zurückwill', ZeigtNichts],
      ['der hinter ihm denkt erst an sich', DenktErstAnSich],
      ['der neben ihm wartet auf ihn', WartetAufIhn],
    ].map(([wie, Verkehr]) => [wie, stehen(alle(Verkehr))]);
    zeige(`mitten im Wechsel festgefahren, alle vorbei nach: ${neu.map(zeiten).join(' · ')} s (verkeilt in so vielen der ${LAGEN.length} Lagen, wenn eine Regel fehlt: ${gegen.map(([wie, n]) => `${wie} ${n}`).join(', ')})`);
    neu.forEach((r, i) => {
      const [k, luft, haelt] = LAGEN[i];
      const lage = `Mitten im Wechsel festgefahren (Stand ${k}, dahinter ${luft.map((m) => f1(m)).join(' und ')} m${haelt ? ', der letzte angehalten' : ''})`;
      // (gemessen ist der Letzte nach 95 bis 108 s vorbei. Jeder für sich braucht seine 20 s Geduld, ZURUECK.geduld,
      // und dann setzt einer nach dem anderen zurück und schert aus: 180 s lassen Platz für ein paar Meter mehr)
      ok(Math.max(...r.vorbei) < 180, `${lage}: vorbei nach ${zeiten(r)} s – einer steht zu lange`);
      ok(r.rempler === 0 && r.netz === 0 && r.ineinander === 0 && r.gleitet <= GRENZEN.gleitet && r.rutscht <= GRENZEN.rutscht, `${lage}: ${r.rempler} Rempler, ${r.netz}-mal versetzt, ${r.ineinander}-mal ineinander, ${f1(r.gleitet, 3)} m geglitten, ${f1(r.rutscht, 2)} m gerutscht`);
      ok(r.zeigtNoch === 0, `${lage}: Einer zeigt ${f1(r.zeigtNoch)} s lang, dass er zurückwill, obwohl er schon rollt`);
    });
    for (const [wie, n] of gegen) ok(n > 0, `Mitten im Wechsel festgefahren, Gegenprobe (${wie}): Alle kommen in allen Lagen vorbei – die Lage braucht die Regel nicht`);
  }

  // Hinter Mini Adam blieb in zwei stehenden Reihen der erste Lkw mit einem Kleinwagen übrig (Keim 1, Regen).
  // Der Kleinwagen ist ein Fünftel des Weges nach rechts gekommen. Ihm selbst reicht der Platz, aber der Lkw dort
  // braucht knapp 21 m zum Zurücksetzen. Ohne Hilfe aus dem laufenden Wechsel warten beide auch nach 20 Minuten.
  {
    class HilftNurGeradeaus extends LaborVerkehr {
      platzMachen(R, c, hier) {
        if (!c.change) super.platzMachen(R, c, hier);
      }
    }
    const stau = (Verkehr, hinten = null) => {
      const P = adam(0, 2.5, 0);
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(-20.5, 3, 0, { kind: 'lkw', wunsch: 85 });
      const pkw = B.auto(-48.3, 2, 0, { wunsch: 123 });
      lkw.steht = pkw.steht = 30;
      lkw.decideIn = 0;
      // Für die Prüfung des Rückwegs genau zwischen beiden Spuren stehen, eine davon dicht hinter ihm besetzt.
      B.wechsle(pkw, 3, { blinken: 0, k: hinten === null ? 0.2 : 0.5 });
      if (hinten !== null) B.auto(pkw.s - 7, hinten, 0).halt = true;
      const beob = new Beobachter();
      let vorbei = false, antwort = false, rueckwaerts = false, rempler = 0;
      B.spiele(hinten === null ? 120 : 4, (t, ev) => {
        beob.bild(B.tr, P, DT, t, ev);
        if (ev.some((e) => e.type === 'crash')) rempler++;
        if (pkw.vz > 0) rueckwaerts = true;
        if (lkw.rueckWunsch > 0 && pkw.change && (pkw.vz > 0 || pkw.rueckWunsch > 0)) antwort = true;
        if (lkw.s > 15 && pkw.s > 15) {
          vorbei = true;
          return false;
        }
      });
      return { vorbei, antwort, rueckwaerts, rempler, m: beob.m };
    };
    const neu = stau(LaborVerkehr);
    ok(neu.antwort && neu.rueckwaerts && neu.vorbei, 'Der Kleinwagen im Spurwechsel muss dem Lkw Platz machen und beide müssen an Mini Adam vorbeikommen');
    ok(!neu.rempler && !neu.m.ineinander && !neu.m.ruecksetzer, 'Platz machen im Spurwechsel ohne Rempler, Überdeckung oder Versetzen');
    const alt = stau(HilftNurGeradeaus);
    ok(!alt.vorbei && !alt.rueckwaerts, 'Gegenprobe: Die beiden kommen auch ohne Platzmachen im Spurwechsel frei');
    for (const spur of [2, 3]) {
      const r = stau(LaborVerkehr, spur);
      ok(r.antwort && !r.rueckwaerts, `Ist hinter dem Kleinwagen Spur ${spur} besetzt, muss er seinen Wunsch anzeigen und stehen bleiben`);
    }
  }

  // Der Kleinwagen ist zu 90 % auf Spur 3 und setzt zurück. Auf Spur 2 kommt ein Sattelzug.
  // Bei 30 km/h versetzte das Netz den Kleinwagen um 6,56 m, bei 50 km/h verlor der Sattelzug
  // in einem Bild 40 km/h. Im Regen auf Spur 3 blieben die Wagen nach drei Minuten noch stehen.
  for (const [spur, tempo, abstand, regen] of [[2, 30, 23, 0], [2, 50, 44, 0], [3, 30, 36, 1]]) {
    const P = adam(0, 2.5, 0);
    const B = buehne({ spieler: P, env: { difficulty: 0, leftOpen: true, rain: regen } });
    const lkw = B.auto(-20.5, 3, 0, { kind: 'lkw', wunsch: 85 });
    const pkw = B.auto(-48.3, 2, 0, { wunsch: 123 });
    lkw.steht = pkw.steht = 30;
    lkw.decideIn = 0;
    B.wechsle(pkw, 3, { blinken: 0, dauer: 3.1, k: 0.9 });
    pkw.lane = 3;
    const zug = B.auto(-100, spur, tempo, { kind: 'lkw', wunsch: 85 });
    zug.s = pkw.s - (zug.len + pkw.len) / 2 - abstand;
    const beob = new Beobachter();
    const lage = `Sattelzug auf Spur ${spur} mit ${tempo} km/h`;
    let vorbei = false, luft = Infinity, v = zug.speed, sprung = 0;
    B.spiele(180, (t, ev) => {
      beob.bild(B.tr, P, DT, t, ev);
      sprung = Math.max(sprung, v - zug.speed);
      v = zug.speed;
      const laengs = Math.abs(pkw.s - zug.s) - (pkw.len + zug.len) / 2;
      if (laengs < 0) luft = Math.min(luft, Math.abs(pkw.x - zug.x) - (pkw.w + zug.w) / 2);
      if (lkw.s > 15 && pkw.s > 15 && zug.s > 15) {
        vorbei = true;
        return false;
      }
    });
    ok(luft >= 0 && !beob.m.ruecksetzer, `${lage}: Der Kleinwagen darf weder in den Lkw zurückrollen noch versetzt werden`);
    ok(sprung <= FAHRER.bNot * DT + 0.02, `${lage}: Der Lkw verliert in einem Bild ${(sprung / KMH).toFixed(2)} km/h`);
    ok(vorbei, `${lage}: Alle müssen an Mini Adam vorbeikommen`);
  }

  // Zu streng wäre es, auf der alten Spur auch vor dem Bug stets 30 cm Luft zu verlangen.
  // Einmal sind nur 26 cm davor frei. Beim zweiten Mal steht der Lkw mit dem Bug 21 cm neben dem
  // Transporter, mit 16 cm Luft zur Seite. Bevor er den Transporter erreichen könnte, ist sein Bug wieder frei.
  for (const [keim, spur, lueckeImStau] of [[1, 2.55, 8.9], [88, 2.5, 4.1]]) {
    const P = adam(0, spur, 0);
    const B = buehne({ spieler: P, keim });
    const wagen = [];
    for (const lane of [3, 2]) {
      let vor = P;
      for (let i = 0; i < 4; i++) {
        const lkw = (lane + i) % 2 === 0;
        const c = B.auto(-50, lane, 0, { kind: lkw ? 'lkw' : 'transporter', wunsch: lkw ? 85 : 123 });
        c.s = vor.s - (vor.len + c.len) / 2 - (i ? lueckeImStau : 5);
        wagen.push(c);
        vor = c;
      }
    }
    const beob = new Beobachter();
    B.spiele(240, (t, ev) => {
      beob.bild(B.tr, P, DT, t, ev);
      if (wagen.every((c) => c.s > 15)) return false;
    });
    ok(wagen.every((c) => c.s > 15) && !beob.m.ruecksetzer && !beob.m.ineinander, 'Mit freiem Rückweg müssen beide Viererreihen ohne Sprünge vorbeikommen');
  }

  // --- Was die Zweite Durchsicht fand ------------------------------------------------------------------------------
  // Eine zweite unabhängige Durchsicht am 17.12.2026 und der Dauerlauf danach fanden Lagen, in denen die Regeln oben
  // nicht reichten. Jede ist hier nachgebaut; ihre Gegenprobe ist die Regel, wie sie bis dahin war (eine Unterklasse
  // mit dem alten Verhalten). Der Fund selbst steht in traffic.js an der Regel.

  // Dicht hinter dem quer stehenden Mini Adam: Er steht über zwei Spuren, ein Wagen hält 0,4 bis 2,9 m hinter ihm (nach
  // Mini Adams Bremsung sind es oft zweieinhalb). Sein Weg führt über die Spur daneben, die Mini Adam auch versperrt,
  // auf die übernächste – und zur Seite kommt er nur, so weit er rollt: Dafür fehlt ihm der Platz. Also setzt er auf
  // seiner Spur zurück, so weit ihm fehlt (ZURUECK; der Pkw 8 bis 11 m, der Sattelzug 29 bis 32 m), und zieht dann in
  // zwei Wechseln an ihm vorbei, ohne ihn zu berühren. (Bis zum 17.12.2026 rangierte er aus dem Stand zur Seite.)
  // Ebenso, wer dort schon mitten im Wechsel steht – Mini Adam ist ihm beim Hinüberziehen vor den Bug gefahren: Er
  // setzt auf dem Weg zurück, den er gekommen ist, und zieht dann durch.
  // Drei Gegenproben: Setzt niemand zurück, bleiben alle für immer stehen; zählt Mini Adam vor ihm schon als „neben
  // ihm“, wenn er näher als 2 m ist (nebenan, so bis zur Zweiten Durchsicht), wartet, wer so nah mitten im Wechsel
  // steht, für immer auf ihn; und sieht keiner, dass Mini Adam auch die Spur daneben versperrt (auchZu), führt für
  // ihn kein Weg über sie – er blinkt nicht, setzt nicht zurück und bleibt für immer stehen.
  // (Die letzte Gegenprobe stand bis zum 17.12.2026 im Labor, Teil 2, Lage „quer“: Ohne die Regel stand dort einer
  // bis zum Ende des Laufs. Seit jeder hinter Mini Adam genau den Platz lässt, den er zum Ausscheren braucht, zeigt
  // dem, der an seinem Haltepunkt steht, schon dieser Platz den Weg – von der Spur daneben braucht er weniger –, und
  // die Schlange im Labor löst sich auch ohne die Regel: längstens 155 s statt 122 s. Die Regel entscheidet nur
  // noch für den, der dichter steht: gemessen der Pkw näher als 6 m, der Sattelzug näher als 16 m. Das ist diese Lage.)
  {
    const weg = (Verkehr, kind, quer, spur, abstand, k = 0) => {
      const P = adam(0, quer, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-50, spur, 0, { kind, wunsch: kind === 'lkw' ? 85 : 130 });
      c.s = P.s - (P.len + c.len) / 2 - abstand;
      // (mitten im Wechsel auf die Spur daneben, die Mini Adam auch versperrt: k vom Weg zur Seite ist getan)
      if (k) B.wechsle(c, quer > spur ? spur + 1 : spur - 1, { blinken: 0, k });
      let vorbei = Infinity;
      let luft = Infinity;
      let rempler = 0;
      let begonnen = 0;
      let zurueck = 0;
      let hatte = !!c.change;
      B.spiele(90, (t, ev) => {
        for (const e of ev) if (e.type === 'crash') rempler++;
        if (c.change && !hatte) begonnen++;
        hatte = !!c.change;
        zurueck += c.vz * DT;
        if (Math.abs(c.s - P.s) < (c.len + P.len) / 2) luft = Math.min(luft, Math.abs(c.x - P.x) - (c.w + P.w) / 2);
        if (c.s > P.s + (c.len + P.len) / 2 + 2) {
          vorbei = t;
          return false;
        }
      });
      return { vorbei, luft, rempler, begonnen, zurueck };
    };
    class SetztNichtZurueck extends LaborVerkehr {
      zuruecksetzbar() {
        return false;
      }
    }
    class SiehtDanebenNichtZu extends LaborVerkehr {
      auchZu() {
        return false;
      }
    }
    class VorIhmIstNebenIhm extends LaborVerkehr {
      nebenan(R, c, to) {
        if (super.nebenan(R, c, to)) return true;
        const P = R.P;
        const d = P.s - c.s;
        return laneOverlap(P, to) && d > 0 && d - (P.len + c.len) / 2 < 2;
      }
    }
    // (ein Pkw auf der linken Spur hinter Mini Adam über den beiden linken, ein Lkw auf der rechten hinter ihm über
    // den beiden rechten)
    const lagen = [];
    const mitten = [];
    for (const [kind, quer, spur] of [
      ['kompakt', 0.5, 0],
      ['lkw', 2.5, 3],
    ]) {
      for (const abstand of [0.4, 1.5, 2.4, 2.9]) lagen.push([kind, quer, spur, abstand]);
      // (als „neben ihm“ zählte er, wenn er näher als 2 m war; ein Fünftel des Wechsels ist getan)
      for (const abstand of [0.4, 1.5]) mitten.push([kind, quer, spur, abstand, 0.2]);
    }
    const r = lagen.map((l) => weg(LaborVerkehr, ...l));
    const m = mitten.map((l) => weg(LaborVerkehr, ...l));
    const g1 = lagen.map((l) => weg(SetztNichtZurueck, ...l));
    const g2 = mitten.map((l) => weg(VorIhmIstNebenIhm, ...l));
    const g3 = lagen.map((l) => weg(SiehtDanebenNichtZu, ...l));
    const alle = [...r, ...m];
    const spaet = Math.max(...alle.map((o) => o.vorbei));
    const eng = Math.min(...alle.map((o) => o.luft));
    const rempler = alle.reduce((n, o) => n + o.rempler, 0);
    const oft = Math.max(...alle.map((o) => o.begonnen));
    const durch = (g) => g.filter((o) => o.vorbei < Infinity).length;
    const von = (g, was, n = 1) => `${f1(Math.min(...g.map((o) => o[was])), n)} bis ${f1(Math.max(...g.map((o) => o[was])), n)}`;
    zeige(`dicht hinter dem quer stehenden Mini Adam (${lagen.length} Lagen, dazu ${mitten.length} mitten im Wechsel): vorbei nach ${von(r, 'vorbei')} s und ${von(m, 'vorbei')} s, zurückgesetzt ${von(r, 'zurueck')} m und ${von(m, 'zurueck')} m, engste Luft zur Seite ${f1(eng, 2)} m, ${rempler} Rempler, höchstens ${oft} Wechsel begonnen (setzt nicht zurück: ${durch(g1)} kamen vorbei; vor ihm zählt als neben ihm, ${g2.length} Lagen mitten im Wechsel: ${durch(g2)} kamen vorbei; sieht nicht, dass die Spur daneben auch zu ist: ${durch(g3)} kamen vorbei)`);
    // (die Lage läuft anderthalb Minuten; gemessen: der Pkw nach 25 bis 27 s, der Lkw nach 56 bis 59 s – er setzt bis
    // zu 32 m zurück, mit 1,2 m/s. 0,2 m: AUS.luft in traffic.js sind 0,25 m; zwei Wechsel: auf die Spur daneben und
    // auf die übernächste)
    ok(spaet < 90 && eng >= 0.2 && rempler === 0 && oft <= 2 && alle.every((o) => o.zurueck > 1), `Dicht hinter dem quer stehenden Mini Adam: vorbei nach höchstens ${f1(spaet)} s, zurückgesetzt ${von(alle, 'zurueck')} m, engste Luft ${f1(eng, 2)} m, ${rempler} Rempler, bis zu ${oft} Wechsel begonnen`);
    ok(durch(g1) === 0, `Dicht hinter dem quer stehenden Mini Adam, Gegenprobe (setzt nicht zurück): ${durch(g1)} von ${lagen.length} kamen trotzdem vorbei`);
    ok(durch(g2) === 0, `Dicht hinter dem quer stehenden Mini Adam, Gegenprobe (Mini Adam vor ihm zählt als neben ihm): ${durch(g2)} von ${g2.length} kamen trotzdem vorbei – die Lage lässt ihn nicht auf Mini Adam warten`);
    ok(durch(g3) === 0, `Dicht hinter dem quer stehenden Mini Adam, Gegenprobe (niemand sieht, dass die Spur daneben auch zu ist): ${durch(g3)} von ${lagen.length} kamen trotzdem vorbei – die Lage braucht die Regel nicht`);
  }

  // Neben dem quer stehenden Mini Adam: Er ist vor einem Wagen halb auf dessen Spur gezogen und hält; der Länge nach
  // stehen beide nebeneinander, ein bis zwei Handbreit Luft dazwischen. Einen Wechsel beginnt der Wagen dort nicht –
  // er zöge in ihn hinein –, und zur Seite kommt er nur, so weit er rollt: Er setzt auf seiner Spur zurück, bis er
  // hinter Mini Adam Platz zum Ausscheren hat, und zieht dann in zwei Wechseln um ihn herum, ohne ihn zu berühren.
  // Gegenprobe: Setzt er nicht zurück, steht er neben ihm, bis Mini Adam weiterfährt – so war es bis zum 17.12.2026
  // (da blinkte er dabei und begann nach dem Fund des Dauerlaufs wenigstens keinen Wechsel mehr).
  {
    const neben = (Verkehr, quer, hinten) => {
      const P = adam(0, quer, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-50, 0, 0, { wunsch: 130 });
      c.s = P.s - hinten;
      const luft0 = Math.abs(c.x - P.x) - (c.w + P.w) / 2;
      let luft = Infinity;
      let nebenBegonnen = 0;
      let hatte = false;
      let rempler = 0;
      let zurueck = 0;
      let vorbei = Infinity;
      B.spiele(90, (t, ev) => {
        for (const e of ev) if (e.type === 'crash') rempler++;
        const daneben = Math.abs(c.s - P.s) < (c.len + P.len) / 2;
        if (c.change && !hatte && daneben) nebenBegonnen++;
        hatte = !!c.change;
        if (daneben) luft = Math.min(luft, Math.abs(c.x - P.x) - (c.w + P.w) / 2);
        zurueck += c.vz * DT;
        if (c.s > P.s + (c.len + P.len) / 2 + 2) {
          vorbei = t;
          return false;
        }
      });
      return { nebenBegonnen, rempler, zurueck, vorbei, enger: luft0 - luft };
    };
    class SetztNichtZurueck extends LaborVerkehr {
      zuruecksetzbar() {
        return false;
      }
    }
    // (Mini Adam 0,55 und 0,6 Spuren von links: 0,16 und 0,34 m Luft zum Wagen auf der linken Spur; dessen Mitte 0,5
    // und 3,5 m hinter seiner)
    const lagen = [];
    for (const quer of [0.55, 0.6]) for (const hinten of [0.5, 3.5]) lagen.push([quer, hinten]);
    const r = lagen.map((l) => neben(LaborVerkehr, ...l));
    const g = lagen.map((l) => neben(SetztNichtZurueck, ...l));
    const begonnen = r.reduce((n, o) => n + o.nebenBegonnen, 0);
    const rempler = r.reduce((n, o) => n + o.rempler, 0);
    const spaet = Math.max(...r.map((o) => o.vorbei));
    const enger = Math.max(...r.map((o) => o.enger));
    zeige(`neben dem quer stehenden Mini Adam (${lagen.length} Lagen): setzt ${r.map((o) => f1(o.zurueck)).join(', ')} m zurück, vorbei nach ${r.map((o) => f1(o.vorbei)).join(', ')} s, ${begonnen} Wechsel neben ihm begonnen, ${rempler} Rempler, zur Seite höchstens ${f1(enger, 2)} m näher als am Anfang (setzt nicht zurück: vorbei nach ${g.map((o) => f1(o.vorbei)).join(', ')} s)`);
    // (die Lage läuft anderthalb Minuten, gemessen ist er nach einer halben vorbei; 1 cm: Zur Seite rührt er sich
    // neben Mini Adam nicht – er rollt gerade zurück)
    ok(spaet < 90 && begonnen === 0 && rempler === 0 && enger < 0.01 && r.every((o) => o.zurueck > 1), `Neben dem quer stehenden Mini Adam: vorbei nach höchstens ${f1(spaet)} s, ${r.map((o) => f1(o.zurueck)).join(', ')} m zurückgesetzt, ${begonnen} Wechsel neben ihm begonnen, ${rempler} Rempler, zur Seite höchstens ${f1(enger, 2)} m näher als am Anfang`);
    ok(g.every((o) => o.vorbei === Infinity), `Neben dem quer stehenden Mini Adam, Gegenprobe (setzt nicht zurück): vorbei nach ${g.map((o) => f1(o.vorbei)).join(', ')} s – auch so kommt er um ihn herum`);
  }

  // Kein Hin und Her: Mini Adam steht quer über den beiden mittleren Spuren, außen ziehen links und rechts Ketten
  // vorbei (100 km/h, alle 45 m, gut eine Minute lang). Der Wagen hinter ihm nimmt den direkten Weg auf die Außenspur
  // neben sich – ein Wechsel, sobald ihn dort einer hineinlässt. Gegenprobe: Zählt auch der Umweg über die andere Spur,
  // die Mini Adam versperrt (umweg), nimmt er von der linken der beiden den Umweg nach rechts: Der Schritt dorthin
  // passt, sobald er dafür zurückgesetzt hat – dort steht ja niemand –, und es zieht ihn nach rechts. (Bis zum
  // 17.12.2026 rangierte er so aus dem Stand hin und her, fünf- bis siebenmal; seit er zur Seite nur noch kommt, so
  // weit er rollt, bleibt es bei dem einen Umweg.)
  {
    const herum = (Verkehr, start) => {
      const P = adam(0, 1.5, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-10, start, 0, { wunsch: 130 });
      // (auf beiden Außenspuren: was schon da ist, und 40 Wagen von hinten im Takt ihres Abstands; rechts um einen
      // halben Takt versetzt. 230 m hinter Mini Adam: Weiter hinten räumt der Verkehr sie ab)
      const kmh = 100;
      const abstand = 45;
      const takt = abstand / (kmh * KMH);
      const spuren = [0, 3];
      const zahl = [0, 0];
      spuren.forEach((l, j) => {
        for (let s = -230 + abstand * (1 + 0.5 * j); s < 60 + abstand; s += abstand) B.auto(s, l, kmh, { bleibt: true });
      });
      let wechsel = 0;
      let erst = null;
      let hatte = false;
      let vorbei = Infinity;
      let rempler = 0;
      B.spiele(240, (t, ev) => {
        spuren.forEach((l, j) => {
          while (zahl[j] < 40 && zahl[j] * takt + (takt / 2) * j <= t) {
            B.auto(-230, l, kmh, { bleibt: true });
            zahl[j]++;
          }
        });
        for (const e of ev) if (e.type === 'crash') rempler++;
        const ch = c.change;
        const zieht = !!ch && ch.t >= ch.delay;
        if (zieht && !hatte) {
          wechsel++;
          erst ??= ch.to;
        }
        hatte = zieht;
        if (c.s > P.s + 10) {
          vorbei = t;
          return false;
        }
      });
      return { wechsel, erst, vorbei, rempler };
    };
    class JederUmweg extends LaborVerkehr {
      umweg() {
        return true;
      }
    }
    // (einmal von der linken der beiden versperrten Spuren, einmal von der rechten)
    const r = [1, 2].map((start) => herum(LaborVerkehr, start));
    const g = [1, 2].map((start) => herum(JederUmweg, start));
    zeige(`hinter Mini Adam quer über den mittleren Spuren: ${r.map((o) => o.wechsel).join(' und ')} Wechsel, zuerst auf Spur ${r.map((o) => o.erst).join(' und ')}, vorbei nach ${r.map((o) => f1(o.vorbei)).join(' und ')} s (jeder Umweg zählt: ${g.map((o) => o.wechsel).join(' und ')} Wechsel, zuerst auf Spur ${g.map((o) => o.erst).join(' und ')}, ${g.map((o) => f1(o.vorbei)).join(' und ')} s)`);
    // (der direkte Weg: von Spur 1 auf die linke Außenspur 0, von Spur 2 auf die rechte 3)
    ok(r.every((o) => o.wechsel === 1 && o.vorbei < Infinity && o.rempler === 0) && r[0].erst === 0 && r[1].erst === 3, `Kein Hin und Her: ${r.map((o) => o.wechsel).join(' und ')} Wechsel hinter dem quer stehenden Mini Adam, zuerst auf Spur ${r.map((o) => o.erst).join(' und ')}, vorbei nach ${r.map((o) => f1(o.vorbei)).join(' und ')} s, ${r.reduce((n, o) => n + o.rempler, 0)} Rempler`);
    // (von Spur 1 zuerst auf die andere versperrte Spur 2 und von dort weiter: zwei Wechsel)
    ok(g[0].erst === 2 && g[0].wechsel >= 2, `Kein Hin und Her, Gegenprobe (jeder Umweg zählt): von Spur 1 zuerst auf Spur ${g[0].erst}, ${g[0].wechsel} Wechsel – die Lage verleitet nicht zum Umweg`);
  }

  // Die Polizei im Einsatz bleibt auf ihrer Spur: Sie kommt links von hinten (police), Mini Adam fährt weiter rechts.
  // Sie zieht vorbei, ohne zu wechseln und ohne es zu wollen. Gegenprobe: Zieht es sie wie jeden von den Überholspuren
  // nach rechts (FAHRER.linksWeg), wechselt sie – in der Durchsicht scherte sie 40 m vor Mini Adam auf dessen Spur ein.
  {
    const einsatz = (Verkehr, leftOpen, pLane, kmh) => {
      const P = adam(0, pLane, kmh);
      const B = buehne({ Verkehr, spieler: P, env: { difficulty: 0, leftOpen, rain: 0 } });
      B.spiele(0.1);
      const pol = B.tr.police(P.s, 'Polizei', P.speed);
      if (!pol) return { da: 0, wechselt: 0 };
      const spur = pol.lane;
      let wechselt = 0;
      let da = 0;
      B.spiele(30, () => {
        if (!B.tr.cars.includes(pol)) return false;
        da += DT;
        if (pol.change || pol.lane !== spur || pol.will !== null) wechselt += DT;
      });
      return { da, wechselt };
    };
    class PolizeiWieAlle extends LaborVerkehr {
      decide(R, c) {
        const s = c.sirens;
        c.sirens = false;
        try {
          super.decide(R, c);
        } finally {
          c.sirens = s;
        }
      }
    }
    // (linke Spur gesperrt: Die Polizei kommt auf ihr; sonst auf der daneben. Mini Adam je eine oder zwei Spuren
    // rechts von ihr – auf ihrer eigenen Spur überholte sie ihn zu Recht)
    const lagen = [
      [false, 2, 130],
      [false, 1, 150],
      [true, 2, 130],
    ];
    const r = lagen.map((l) => einsatz(LaborVerkehr, ...l));
    const g = lagen.map((l) => einsatz(PolizeiWieAlle, ...l));
    zeige(`Polizei im Einsatz (${lagen.length} Lagen): ${r.map((o) => f1(o.wechselt)).join(', ')} s mit Wechsel oder Wunsch in ${r.map((o) => f1(o.da)).join(', ')} s (zieht es sie nach rechts wie alle: ${g.map((o) => f1(o.wechselt)).join(', ')} s)`);
    // (sie ist die ganze halbe Minute da: mindestens 20 s)
    ok(r.every((o) => o.da > 20 && o.wechselt === 0), `Die Polizei bleibt auf ihrer Spur: ${r.map((o) => f1(o.wechselt)).join(', ')} s mit Wechsel oder Wunsch (in ${r.map((o) => f1(o.da)).join(', ')} s)`);
    // (gemessen 17 bis 29 s)
    ok(g.every((o) => o.wechselt > 5), `Die Polizei bleibt auf ihrer Spur, Gegenprobe (es zieht sie nach rechts wie alle): nur ${g.map((o) => f1(o.wechselt)).join(', ')} s mit Wechsel oder Wunsch`);
  }

  // Frei ist eine Spur auch nicht für den, der gerade erst dorthin blinkt (laneFree – danach fragt der Nachschub, bevor
  // er einen Wagen einsetzt): Ein Lkw blinkt und zieht von rechts herüber; vom ersten Blinken an ist die Spur neben
  // ihm nicht frei. Gegenprobe: Zählt nur, wer schon auf der Spur ist, gilt sie noch zwei bis drei Sekunden als frei –
  // so setzte der Nachschub einen Wagen neben den Herüberziehenden.
  {
    const frei = (Verkehr, blinken, dauer) => {
      const B = buehne({ Verkehr });
      const lkw = B.auto(0, 3, 80, { kind: 'lkw', bleibt: true });
      const vorher = B.tr.laneFree(2, lkw.s, 30);
      B.wechsle(lkw, 2, { blinken, dauer });
      let bilder = 0;
      let n = 0;
      B.spiele(blinken + dauer + 1, () => {
        if (!lkw.change) return false;
        n++;
        if (B.tr.laneFree(2, lkw.s, 30)) bilder++;
      });
      return { vorher, bilder, n };
    };
    class SiehtNurWerDrinIst extends LaborVerkehr {
      laneFree(lane, s, gap) {
        for (const c of this.cars) if (laneOverlap(c, lane) && Math.abs(c.s - s) < gap + c.len) return false;
        return true;
      }
    }
    // (kurz und lang geblinkt, schnell und langsam hinüber)
    const lagen = [
      [0.5, 4.75],
      [1.2, 5.5],
      [1.6, 3],
    ];
    const r = lagen.map((l) => frei(LaborVerkehr, ...l));
    const g = lagen.map((l) => frei(SiehtNurWerDrinIst, ...l));
    zeige(`Spur neben einem Lkw, der herüberblinkt und -zieht: in ${r.map((o) => o.bilder).join(', ')} von ${r.map((o) => o.n).join(', ')} Bildern frei (zählt nur, wer schon drin ist: ${g.map((o) => o.bilder).join(', ')})`);
    ok(r.every((o) => o.vorher && o.n > 100 && o.bilder === 0), `Frei ist eine Spur nicht für den, der dorthin blinkt: ${r.map((o) => o.bilder).join(', ')} Bilder lang galt sie neben dem Herüberziehenden als frei (vorher frei: ${r.map((o) => o.vorher).join(', ')})`);
    // (eine halbe Sekunde sind 30 Bilder – so lange blinkt er mindestens; gemessen 123 bis 179)
    ok(g.every((o) => o.bilder >= 30), `Frei ist eine Spur nicht für den, der dorthin blinkt, Gegenprobe (zählt nur, wer schon drin ist): nur ${g.map((o) => o.bilder).join(', ')} Bilder lang frei`);
  }

  // Wer auf einen neben sich wartet, hält dafür an: Ein Unachtsamer rollt mit 2 m/s, hat drei Zehntel des Wegs nach
  // links hinter sich, vor ihm ist frei, und links zieht eine dichte Kette vorbei (15 bis 25 km/h). Er wartet und
  // bleibt stehen, bis neben ihm frei ist oder er nach fünf Sekunden zurückzieht – in die Kette schiebt er sich nicht.
  // Gegenprobe: Rollt er beim Warten weiter (so bis zum 17.12.2026, wenn vor ihm frei war), wird er schneller als im
  // Kriechen (AUS.kriech, 3 m/s); dann schaut ein Unachtsamer nicht mehr zur Seite und schiebt sich in die Kette.
  // (Die Zweite Durchsicht fand das am 17.12.2026 und behob es mit „wer wartet, schaut weiter“; seit jeder Wartende
  // anhält, braucht es das nicht mehr.)
  {
    const schiebt = (Verkehr, kettenKmh, abstand) => {
      const B = buehne({ Verkehr });
      const a = B.auto(0, 1, 2 / KMH, { wunsch: 130, fahrer: { careless: true } });
      const kette = [];
      for (let s = -78; s <= 62; s += abstand) kette.push(B.auto(s, 0, kettenKmh, { bleibt: true }));
      B.wechsle(a, 0, { blinken: 0, k: 0.3 });
      let luft = Infinity;
      let ineinander = 0;
      let gewartet = 0;
      let schnell = 0;
      let stand = 0;
      B.spiele(40, () => {
        const ch = a.change;
        if (ch && ch.wartet) {
          gewartet += DT;
          schnell = Math.max(schnell, a.speed);
          if (a.speed < 0.3) stand += DT;
        }
        for (const o of kette) {
          if (Math.abs(a.s - o.s) >= (a.len + o.len) / 2) continue;
          const quer = Math.abs(a.x - o.x) - (a.w + o.w) / 2;
          luft = Math.min(luft, quer);
          if (quer < 0) ineinander++;
        }
      });
      return { luft, ineinander, gewartet, schnell, stand };
    };
    class RolltBeimWarten extends LaborVerkehr {
      warteBremse() {
        return Infinity;
      }
    }
    const lagen = [
      [15, 10],
      [20, 12],
      [25, 14],
    ];
    const r = lagen.map((l) => schiebt(LaborVerkehr, ...l));
    const g = lagen.map((l) => schiebt(RolltBeimWarten, ...l));
    zeige(`Unachtsamer wartet mitten im Wechsel neben einer Kette: ${r.map((o) => f1(o.gewartet)).join(', ')} s gewartet, davon ${r.map((o) => f1(o.stand)).join(', ')} s im Stand, dabei höchstens ${r.map((o) => f1(o.schnell)).join(', ')} m/s schnell, engste Luft zur Seite ${r.map((o) => f1(o.luft, 2)).join(', ')} m (rollt er beim Warten weiter: bis ${g.map((o) => f1(o.schnell)).join(', ')} m/s, ${g.map((o) => f1(o.luft, 2)).join(', ')} m, ${g.map((o) => o.ineinander).join(', ')} Bilder ineinander)`);
    // (0,2 m: AUS.luft in traffic.js sind 0,25 m; 2 m/s: so schnell rollt er zu Beginn – schneller wird er beim
    // Warten nicht; im Stand: langsamer als 0,3 m/s, wie im Verkehr, mindestens eine Sekunde lang)
    ok(r.every((o) => o.stand > 1 && o.schnell <= 2 && o.luft >= 0.2 && o.ineinander === 0), `Wer wartet, hält an: ${r.map((o) => f1(o.stand)).join(', ')} s im Stand gewartet, dabei höchstens ${r.map((o) => f1(o.schnell)).join(', ')} m/s schnell, engste Luft zur Seite ${r.map((o) => f1(o.luft, 2)).join(', ')} m, ${r.map((o) => o.ineinander).join(', ')} Bilder ineinander`);
    ok(g.every((o) => o.luft < 0.2), `Wer wartet, hält an, Gegenprobe (rollt beim Warten weiter): engste Luft zur Seite ${g.map((o) => f1(o.luft, 2)).join(', ')} m – die Lage schiebt ihn nicht hinein`);
  }

  // Hinter dem stehenden Mini Adam zieht ein Unachtsamer im Kriechen (1,1 m/s) auf die Spur daneben; auf der kommt
  // einer von hinten, der nicht mehr an ihm vorbeikann.
  // Zuerst: Er ist schon halb drüben (der Bug anderthalb Meter hinter Mini Adams Heck). Auf den, der hinter ihm
  // bremsen muss, wartet er nicht – er zieht hinaus und ist nach drei Sekunden an Mini Adam vorbei. Gegenprobe: Wartet
  // er auf jeden, der dicht hinter ihm auf der neuen Spur ist (nebenan ohne imWeg), bleibt er mitten in der Spur vor
  // ihm stehen, und der Hintere steht mit.
  // Dann: Er steht mit dem Bug dicht hinter Mini Adams Heck (0,4 m) und ragt erst knapp in die Spur daneben. Dem
  // Hinteren reicht die Bremse nicht; er bleibt hinter ihm (das Netz, auffahren). Weiter kommt der Vordere so nicht –
  // zur Seite nur, so weit er rollt, und dafür fehlt ihm vor dem Bug der Platz. Der Hintere wartet, bis klar ist, dass
  // es nicht weitergeht (ZURUECK.geduld, 20 s), und setzt zurück; der Vordere setzt nach, auf seinem Weg bis gerade
  // in seine Spur, und beide fahren an Mini Adam vorbei. (Bis zum 17.12.2026 rangierte der Vordere aus dem Stand
  // hinaus.) Gegenprobe: Griff das Netz erst bei 0,2 m Überdeckung zur Seite, rutschte der Hintere neben sein Heck –
  // beide stehen ineinander verhakt, bis der Hintere zurücksetzt.
  {
    const hinaus = (Verkehr, bug, k, v, d0, frei = false) => {
      const P = adam(0, 1, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-30, 1, 1.1 / KMH, { wunsch: 120, fahrer: { careless: true } });
      c.s = P.s - (c.len + P.len) / 2 - bug;
      // (frei: Der Hintere darf selbst die Spur wechseln und zurücksetzen)
      const o = B.auto(-100, 0, v / KMH, frei ? {} : { bleibt: true });
      o.s = c.s - (c.len + o.len) / 2 - d0;
      B.wechsle(c, 0, { blinken: 0, k });
      let wartetAufIhn = 0;
      let verhakt = 0;
      let steht = 0;
      let vorbei = Infinity;
      let rempler = 0;
      B.spiele(frei ? 90 : 40, (t, ev) => {
        for (const e of ev) if (e.type === 'crash') rempler++;
        const ch = c.change;
        const laengs = Math.abs(c.s - o.s) - (c.len + o.len) / 2;
        const quer = Math.abs(c.x - o.x) - (c.w + o.w) / 2;
        if (ch && ch.wartet && o.s < c.s && laengs > 0) wartetAufIhn += DT;
        // (verhakt: Beide stehen, der Länge nach nebeneinander, und zur Seite fehlt die Luft zum Vorbeikommen)
        if (c.speed < 0.3 && o.speed < 0.3 && laengs < 0 && quer < 0.25) verhakt += DT;
        if (o.speed < 0.3) steht += DT;
        if (vorbei === Infinity && c.s - c.len / 2 > P.s + P.len / 2) vorbei = t;
      });
      return { wartetAufIhn, verhakt, steht, vorbei, rempler };
    };
    class WartetAufJeden extends LaborVerkehr {
      imWeg() {
        return false;
      }
    }
    class NetzErstBeiUeberdeckung extends LaborVerkehr {
      auffahren() {
        return false;
      }
    }
    const hat = typeof LaborVerkehr.prototype.imWeg === 'function' && typeof LaborVerkehr.prototype.auffahren === 'function';
    ok(hat, 'imWeg oder auffahren fehlt (Stand vor der Zweiten Durchsicht): Das Hinausziehen vor einem, der von hinten kommt, entfällt');
    if (hat) {
      // (der Hintere mit 10, 14 und 18 m/s, so weit hinter ihm, dass er gerade noch halten kann)
      const halb = [
        [10, 6],
        [14, 10],
        [18, 14],
      ];
      const r = halb.map(([v, d0]) => hinaus(LaborVerkehr, 1.5, 0.5, v, d0));
      const g = halb.map(([v, d0]) => hinaus(WartetAufJeden, 1.5, 0.5, v, d0));
      zeige(`halb drüben vor einem, der von hinten kommt: ${r.map((o) => f1(o.wartetAufIhn)).join(', ')} s auf ihn gewartet, vorbei nach ${r.map((o) => f1(o.vorbei)).join(', ')} s, der Hintere stand ${r.map((o) => f1(o.steht)).join(', ')} s (wartet er auf jeden: ${g.map((o) => f1(o.wartetAufIhn)).join(', ')} s gewartet, vorbei nach ${g.map((o) => f1(o.vorbei)).join(', ')} s, der Hintere stand ${g.map((o) => f1(o.steht)).join(', ')} s)`);
      ok(r.every((o) => o.wartetAufIhn === 0 && o.rempler === 0 && o.vorbei < Infinity), `Wer nicht mehr vorbeikann, auf den wartet niemand: ${r.map((o) => f1(o.wartetAufIhn)).join(', ')} s auf den Hinteren gewartet, vorbei nach ${r.map((o) => f1(o.vorbei)).join(', ')} s, ${r.reduce((n, o) => n + o.rempler, 0)} Rempler`);
      // (gemessen 0,9 bis 1,2 s – so lange, bis der Hintere hinter ihm steht)
      ok(g.every((o) => o.wartetAufIhn > 0.5), `Wer nicht mehr vorbeikann, Gegenprobe (wartet auf jeden hinter sich): nur ${g.map((o) => f1(o.wartetAufIhn)).join(', ')} s gewartet – die Lage hält ihn nicht auf`);

      // (der Hintere mit 14, 18 und 22 m/s aus 7,5, 14,5 und 23 m: Im Fenster von je drei bis vier Metern um diese
      // Abstände rutschte er ohne die Regel neben das Heck – gemessen am 17.12.2026)
      const knapp = [
        [14, 7.5],
        [18, 14.5],
        [22, 23],
      ];
      const r2 = knapp.map(([v, d0]) => hinaus(LaborVerkehr, 0.4, 0.47, v, d0, true));
      const g2 = knapp.map(([v, d0]) => hinaus(NetzErstBeiUeberdeckung, 0.4, 0.47, v, d0, true));
      zeige(`knapp hinausgeragt vor einem, dem die Bremse nicht reicht: ${r2.map((o) => f1(o.verhakt)).join(', ')} s verhakt, an Mini Adam vorbei nach ${r2.map((o) => f1(o.vorbei)).join(', ')} s (Netz erst bei Überdeckung: ${g2.map((o) => f1(o.verhakt)).join(', ')} s verhakt, vorbei nach ${g2.map((o) => f1(o.vorbei)).join(', ')} s)`);
      // (gemessen 41,5 s: 20 s Geduld des Hinteren, dann setzen beide zurück; eine Minute ist das Anderthalbfache)
      ok(r2.every((o) => o.verhakt === 0 && o.rempler === 0 && o.vorbei < 60), `Niemand verhakt sich hinter dem stehenden Mini Adam: ${r2.map((o) => f1(o.verhakt)).join(', ')} s verhakt, vorbei nach ${r2.map((o) => f1(o.vorbei)).join(', ')} s, ${r2.reduce((n, o) => n + o.rempler, 0)} Rempler`);
      // (verhakt, bis der Hintere nach seinen 20 s Geduld zurücksetzt: gemessen 21 bis 22 s; zehn sind die Hälfte)
      ok(g2.every((o) => o.verhakt > 10), `Niemand verhakt sich, Gegenprobe (Netz erst bei Überdeckung zur Seite): ${g2.map((o) => f1(o.verhakt)).join(', ')} s verhakt, vorbei nach ${g2.map((o) => f1(o.vorbei)).join(', ')} s – die Lage verhakt die beiden nicht`);
    }
  }

  // Der Unachtsame lässt dem, der von hinten kommt, den Platz zum Bremsen: Er fährt langsam (oder steht) auf der rechten
  // Spur, links kommt ein viel Schnellerer. Für jede Lücke zwischen beiden: Nimmt er sie (passt, 'schlampig'), zieht er
  // nach seinem kurzen Blinken hinüber – und das Netz muss die beiden nicht trennen. Gegenprobe: Rechnet er nur die
  // anderthalb Sekunden des Wechsels (so war es), nimmt er in jeder der fünf Lagen Lücken, in denen der Hintere nicht
  // mehr halten kann – die ersten beiden fand der Dauerlauf, in den anderen kommt der Hintere erst an, wenn der
  // Kriechende oder Stehende endlich in seine Spur ragt.
  // Dazu der Rahmen, mit dem die Lage rechnet: Länger als 0,5 s blinkt kein Unachtsamer, und länger als 3,6 s (Lkw
  // 5,5 s) nimmt sich keiner für einen Wechsel vor – auch nicht, wer sich früh vor einer Baustelle einordnet. Zwei
  // Gegenproben: Blinkt er dort wie die Achtsamen (so war es: 0,9 bis 1,3 s), fällt er aus dem Rahmen; und mit 1,2 s
  // Blinken reichen die Lücken an der Grenze nicht mehr.
  {
    const BLINKT = [0.15, 0.5];
    const DAUERT = { pkw: 3.6, lkw: 5.5 };
    const paar = (Verkehr, { kind = 'kompakt', kmh, wunsch = kmh, hKmh, hUnachtsam = false }) => {
      const B = buehne({ Verkehr });
      const c = B.auto(0, 3, kmh, { kind, wunsch, bleibt: true, fahrer: { careless: true } });
      const h = B.auto(-100, 2, hKmh, { bleibt: true, fahrer: { careless: hUnachtsam } });
      // (ein Bild, damit der Verkehr beide kennt; die Lücke stellt danach jeder selbst ein)
      B.spiele(DT);
      const stelle = (luecke) => {
        h.s = c.s - (c.len + h.len) / 2 - luecke;
        return B.tr.passt(B.tr.hin, c, 2, 'schlampig');
      };
      return { B, c, h, stelle };
    };
    /** Die kleinste Lücke (auf einen halben Meter), die er nimmt. */
    const nimmtAb = (Verkehr, lage) => {
      const { stelle } = paar(Verkehr, lage);
      for (let g = 1; g < 600; g += 0.5) if (stelle(g)) return g;
      return Infinity;
    };
    /** Für jede der Lücken: Nimmt er sie, zieht er hinüber. Wie viele nimmt er, und in wie vielen muss das Netz trennen? */
    const fenster = (Verkehr, lage, luecken, blinken) => {
      let nimmt = 0;
      let netz = 0;
      for (const g of luecken) {
        const { B, c, h, stelle } = paar(Verkehr, lage);
        if (!stelle(g)) continue;
        nimmt++;
        B.wechsle(c, 2, { blinken, dauer: c.truck ? DAUERT.lkw : DAUERT.pkw });
        let v = h.speed;
        let trennt = false;
        B.spiele(40, () => {
          const laengs = Math.abs(c.s - h.s) - (c.len + h.len) / 2;
          const quer = Math.abs(c.x - h.x) - (c.w + h.w) / 2;
          // (das Netz: Er verliert in einem Bild mehr Tempo, als seine stärkste Bremsung hergibt – oder beide stecken
          // ineinander)
          if (v - h.speed > FAHRER.bNot * DT + 0.02 || (laengs < 0 && quer < 0)) trennt = true;
          v = h.speed;
          // (vorbei, oder hinter ihm eingereiht)
          if (laengs > 1 && (h.s > c.s || (!c.change && h.speed <= c.speed + 0.5))) return false;
        });
        if (trennt) netz++;
      }
      return { nimmt, netz };
    };
    class NurDieZeitDesWechsels extends LaborVerkehr {
      schlampigHinter(c, h) {
        return Math.max(0, h.speed - c.speed) * 1.5;
      }
    }
    class BlinktWieDieAchtsamen extends LaborVerkehr {
      einordnen(R, c, left, spaet) {
        const neu = !c.change;
        super.einordnen(R, c, left, spaet);
        // (wer noch nicht blinkte, 0,9 bis 1,3 s – hier die Mitte)
        if (neu && c.change && !c.change.fest) c.change.delay = 1.1;
      }
    }
    /** Was sich ein Unachtsamer vornimmt: das längste Blinken und der längste Wechsel aus 40, und das Blinken beim frühen Einordnen. */
    const rahmen = (Verkehr) => {
      const B = buehne({ Verkehr });
      const pkw = B.auto(0, 3, 100, { bleibt: true, fahrer: { careless: true } });
      const lkw = B.auto(-200, 3, 80, { kind: 'lkw', bleibt: true, fahrer: { careless: true } });
      const m = { blinkt: 0, pkw: 0, lkw: 0, einordnen: Infinity };
      for (let i = 0; i < 40; i++) {
        for (const w of [pkw, lkw]) {
          w.change = null;
          const ch = B.beginne(w, 2);
          m.blinkt = Math.max(m.blinkt, ch.delay);
          if (w === pkw) m.pkw = Math.max(m.pkw, ch.dur);
          else m.lkw = Math.max(m.lkw, ch.dur);
        }
      }
      // (vor der Baustelle, wie in „Früh einordnen“ oben: nur das Einordnen bewegt ihn)
      const zug = FAHRER.linksWeg;
      FAHRER.linksWeg = 0;
      const E = buehne({ Verkehr });
      E.tr.work = { s0: 1500 };
      const c = E.auto(1000, 1, 108, { fahrer: { rechts: 0, careless: true } });
      E.spiele(30, () => {
        if (c.change) {
          m.einordnen = c.change.delay;
          return false;
        }
      });
      FAHRER.linksWeg = zug;
      return m;
    };
    const hat = typeof LaborVerkehr.prototype.schlampigHinter === 'function' && typeof buehne().beginne === 'function';
    ok(hat, 'schlampigHinter fehlt (Stand vor der Zweiten Durchsicht): Der Platz zum Bremsen beim unachtsamen Einscheren entfällt');
    if (hat) {
      // (die Kriechenden und der Stehende wollen 100 km/h fahren, wie jeder im Verkehr mehr will als Schritttempo:
      // Sie geben Gas, sobald sie hinausziehen. Zur Seite kommen sie nur, so weit sie rollen – mit ihrem Wunsch von
      // 5 oder 0 km/h, wie die Lagen bis zum 17.12.2026 gebaut waren, kämen sie nie in die Spur des Hinteren)
      const lagen = [
        ['Lkw mit 23 km/h vor Pkw mit 115', { kind: 'lkw', kmh: 23, hKmh: 115 }],
        ['Pkw mit 90 vor Unachtsamem mit 160', { kmh: 90, hKmh: 160, hUnachtsam: true }],
        ['Pkw im Kriechen (5 km/h) vor Unachtsamem mit 90', { kmh: 5, wunsch: 100, hKmh: 90, hUnachtsam: true }],
        ['stehender Pkw vor Unachtsamem mit 100', { kmh: 0, wunsch: 100, hKmh: 100, hUnachtsam: true }],
        ['Pkw im Kriechen vor Pkw mit 200', { kmh: 5, wunsch: 100, hKmh: 200 }],
      ];
      let nimmt = 0;
      let netz = 0;
      let lang = 0;
      const alt = [];
      for (const [name, lage] of lagen) {
        const abNeu = nimmtAb(LaborVerkehr, lage);
        const abAlt = nimmtAb(NurDieZeitDesWechsels, lage);
        // (von der kleinsten Lücke der alten Regel bis zur kleinsten der neuen in höchstens 24 Schritten – das Fenster,
        // in dem das Netz trennen musste, ist in jeder Lage mindestens zwei Schritte breit –, und die zehn Meter über
        // der neuen Grenze alle 2,5 m)
        const grenze = [0, 2.5, 5, 7.5, 10].map((d) => abNeu + d);
        const luecken = [];
        const schritt = Math.max(2.5, (abNeu - abAlt) / 24);
        for (let g = abAlt; g < abNeu; g += schritt) luecken.push(g);
        luecken.push(...grenze);
        let n = 0;
        for (const blinken of BLINKT) {
          const r = fenster(LaborVerkehr, lage, luecken, blinken);
          nimmt += r.nimmt;
          netz += r.netz;
          n += fenster(NurDieZeitDesWechsels, lage, luecken, blinken).netz;
        }
        lang += fenster(LaborVerkehr, lage, grenze, 1.2).netz;
        alt.push(n);
        zeige(`unachtsam einscheren, ${name}: nimmt Lücken ab ${f1(abNeu)} m (nur die Zeit des Wechsels gerechnet: ab ${f1(abAlt)} m, und in ${n} von ${2 * luecken.length} Läufen muss das Netz trennen)`);
      }
      zeige(`unachtsam einscheren: ${nimmt} genommene Lücken, in ${netz} muss das Netz trennen; an der Grenze mit 1,2 s Blinken in ${lang} von ${5 * lagen.length}`);
      // (an der Grenze je Lage und Blinkzeit fünf Lücken, die er nimmt)
      ok(nimmt >= 10 * lagen.length && netz === 0, `Der Unachtsame lässt Platz zum Bremsen: In ${netz} von ${nimmt} Lücken, die er nahm, musste das Netz die beiden trennen`);
      ok(alt.every((n) => n > 0), `Der Unachtsame lässt Platz zum Bremsen, Gegenprobe (nur die Zeit des Wechsels gerechnet): Das Netz trennte je Lage ${alt.join(', ')}-mal – nicht in jeder`);
      const m = rahmen(LaborVerkehr);
      const lange = rahmen(BlinktWieDieAchtsamen);
      zeige(`Unachtsame nehmen sich vor: höchstens ${f1(m.blinkt, 2)} s blinken, ${f1(m.pkw, 2)} s (Lkw ${f1(m.lkw, 2)} s) hinüber; beim frühen Einordnen ${f1(m.einordnen, 2)} s blinken (wie die Achtsamen: ${f1(lange.einordnen, 2)} s)`);
      ok(m.blinkt <= BLINKT[1] && m.einordnen <= BLINKT[1] && m.pkw <= DAUERT.pkw && m.lkw <= DAUERT.lkw, `Der Rahmen des unachtsamen Einscherens: blinkt bis ${f1(m.blinkt, 2)} s (früh eingeordnet ${f1(m.einordnen, 2)} s), braucht bis ${f1(m.pkw, 2)} s (Lkw ${f1(m.lkw, 2)} s) – gerechnet ist die Lücke mit ${BLINKT[1]} s und ${DAUERT.pkw} s (${DAUERT.lkw} s)`);
      ok(lange.einordnen > BLINKT[1] && lange.einordnen < Infinity, `Der Rahmen, Gegenprobe (blinkt beim frühen Einordnen wie die Achtsamen): ${f1(lange.einordnen, 2)} s – das fällt nicht aus dem Rahmen`);
      ok(lang > 0, 'Der Rahmen, Gegenprobe (1,2 s blinken): Auch dann reichte jede Lücke an der Grenze – die Lage hängt nicht am Blinken');
    }
  }

  // Wer schon herüberzieht, wird gesehen – so weit einer schaut, auch hinter einem, der nur hinüber möchte, und auch
  // von dem, der selbst gerade wechselt (voraus: kommt).
  // Zuerst: Mini Adam steht quer über den beiden linken Spuren. Hinter ihm steht einer, dahinter A, der aus dem Stand
  // nach rechts hinausrollt (zur Seite kommt er nur, so weit er rollt: Den Platz dafür hat er hinter dem Stehenden
  // gelassen, und erst nach etwa 4 s ist er drüben), und 20 m hinter A einer, der nur hinüber möchte. Auf der Spur
  // daneben kommt F mit 100 bis 130 km/h – gerade so weit weg, dass A nach seinem Schulterblick noch hinauszieht (A
  // schaut in der Lage selbst; die knappste Lücke, die er nimmt, sucht die Lage auf einen halben Meter). Womit der
  // Schulterblick bei F rechnet, das hält F ein: Er bremst nie stärker als FAHRER.sicher mit der Nachsicht
  // REGEL.blick (5,33 m/s²), und das Netz muss die beiden nicht trennen. Dasselbe, wenn F noch beschleunigt, während A
  // schaut (er fährt 80 bis 90 und möchte 110 bis 130 km/h): Der Schulterblick rechnet mit seinem Tempo von jetzt.
  // Gegenprobe: Es zählt nur der Nächste, der herüber will, und nur bis 80 m (so war es: Der Wartende verdeckte den,
  // der dahinter schon hinauszog) – F merkt es erst, wenn A ihm im Weg ist, und bremst mit fast allem, was er hat;
  // und wer noch beschleunigte, gibt bis dahin weiter Gas, und ihn hält das Netz.
  // Dann: Mini Adam steht quer über den beiden mittleren Spuren. A steht hinter ihm und rollt nach links hinaus,
  // während F von hinten auf derselben Spur schon dorthin wechselt. F bremst hinter A wie hinter jedem, der zu ihm
  // herüberzieht. Gegenprobe: Wer selbst wechselt, sieht auf seiner alten Spur nur einen, an dem er vorbeizieht – F
  // gibt Gas, bis A vor ihm ist, und das Netz muss sie trennen.
  // (Der Unachtsame merkt von alldem weiter nichts, bis der andere vor ihm ist: Das bleibt die Gefahr im Spiel.)
  // (Bis zum 17.12.2026 rangierte A im Stand hinaus, 0,9 m hinter seinem Vordermann und schon ein Fünftel drüben, und
  // die Abstände von F waren feste Zahlen. Im Stand kommt seitdem keiner mehr zur Seite – Michael: „Hier ist gerade
  // ein LKW vom Stand aus nach rechts geslided“ –, A ist darum später im Weg als früher, und die alten Abstände
  // trafen nichts mehr: Nach der alten Regel war F an A vorbei, bevor der in seine Spur ragte. Seitdem sucht die Lage
  // die Lücke bei A selbst.)
  {
    // (80: REGEL.weich in traffic.js)
    class SiehtNurDenNaechsten extends LaborVerkehr {
      voraus(R, c) {
        const V = super.voraus(R, c);
        const k = V.kommt;
        if (k) {
          const ch = c.change;
          const hinaus = ch && ch.t >= ch.delay && !ch.rueck;
          if (V.dKommt >= 80 || (V.weich && V.dWeich < V.dKommt) || (hinaus && laneOverlap(k, ch.from))) V.kommt = null;
        }
        return V;
      }
    }
    // Was F erlebt, bis A auf der Spur nach drüben und weg ist: wie oft das Netz ihn hielt (er verliert in einem Bild
    // mehr, als die Bremse hergibt) und um wie viel, seine härteste Bremsung, und ob er hinter A blieb.
    const folge = (B, F, A, nach, sek, jeBild) => {
      let netz = 0;
      let ruck = 0;
      let hart = 0;
      let hinter = true;
      let vVor = F.speed;
      B.spiele(sek, (t) => {
        jeBild?.(t);
        const ab = vVor - F.speed;
        if (ab > FAHRER.bNot * DT + 0.02) {
          netz++;
          ruck = Math.max(ruck, ab);
        }
        hart = Math.min(hart, F.acc);
        vVor = F.speed;
        if (F.s > A.s) hinter = false;
        if (!A.change && A.s > 40) return false;
      });
      return { netz, ruck, hart, hinter, drueben: !A.change && A.lane === nach };
    };
    // Die Lage: F mit kmh (er möchte wunsch fahren) auf der Spur daneben, d0 hinter A.
    const lage = (Verkehr, kmh, wunsch, d0) => {
      const B = buehne({ Verkehr, spieler: adam(0, 0.5, 0) });
      const steht = B.auto(-10.3, 1, 0, { wunsch: 120, bleibt: true });
      // (6 m: knapp mehr, als ein Pkw hinter einem Stehenden zum Ausscheren lässt – 5,7 m, „Ausscheren in einem Zug“)
      const A = B.auto(steht.s - steht.len - 6, 1, 0, { wunsch: 120, bleibt: true });
      A.steht = 5;
      const moechte = B.auto(A.s - 20, 1, 0, { wunsch: 120, bleibt: true });
      const F = B.auto(A.s - d0, 2, kmh, { wunsch, bleibt: true });
      // (er blinkt nur einen Augenblick: So schaut er gleich im ersten Bild selbst, wechseln – und zieht oder lässt es)
      B.wechsle(A, 2, { blinken: 0.01 });
      return { B, A, F, moechte };
    };
    /** Die knappste Lücke (auf einen halben Meter), in der A nach seinem Schulterblick vor F hinauszieht. */
    const nimmtAb = (kmh, wunsch) => {
      // (215 m: Weiter hinter Mini Adam räumt der Verkehr den Wagen ab, Bühne)
      for (let d0 = 40; d0 <= 215; d0 += 0.5) {
        const { B, A } = lage(LaborVerkehr, kmh, wunsch, d0);
        B.spiele(2 * DT);
        if (A.change) return d0;
      }
      return Infinity;
    };
    const verdeckt = (Verkehr, [kmh, wunsch = kmh]) => {
      const d0 = nimmtAb(kmh, wunsch);
      const { B, A, F, moechte } = lage(Verkehr, kmh, wunsch, d0);
      // (er möchte nur hinüber: will – auf der Bühne entscheidet er nicht selbst)
      const r = folge(B, F, A, 2, 40, () => {
        moechte.will = 2;
      });
      return { d0, ...r };
    };
    const selbst = (Verkehr, kmh, d0) => {
      const B = buehne({ Verkehr, spieler: adam(0, 1.5, 0) });
      const A = B.auto(-10.2, 1, 0, { wunsch: 130, fahrer: { careless: true }, bleibt: true });
      A.steht = 8;
      const F = B.auto(A.s - d0, 1, kmh, { wunsch: 140, bleibt: true });
      B.wechsle(F, 0, { blinken: 0, dauer: 2.75 });
      let los = false;
      return folge(B, F, A, 0, 25, (t) => {
        if (los || t < 0.3) return;
        los = true;
        B.wechsle(A, 0, { blinken: 0.3, dauer: 3.07, fest: true });
      });
    };
    // (0,75: REGEL.blick in traffic.js – damit rechnet der Schulterblick dessen, der hinauszieht)
    const BEQUEM = FAHRER.sicher / 0.75 + 0.01;
    const zeile = (l) => l.map((o) => `${f1(o.hart)} m/s²${o.netz ? `, Netz ${f1(o.ruck)} m/s` : ''}`).join(' | ');
    // (Tempo von F in km/h – und, beschleunigt er noch, was er fahren möchte. Gemessen nimmt A die Lücke ab 108,5,
    // 139 und 173,5 m, vor dem Beschleunigenden ab 74, 82 und 90,5 m. Nach der alten Regel hält das Netz nur den,
    // der mit 80 bis 90 km/h kommt und wenigstens 20 km/h schneller will: Wer langsamer ist, ist vorbei, bevor A in
    // seine Spur ragt, und dem Schnelleren reicht von so weit die volle Bremse)
    const gleich = [[100], [115], [130]];
    const schneller = [
      [80, 110],
      [85, 120],
      [90, 130],
    ];
    const r = gleich.map((l) => verdeckt(LaborVerkehr, l));
    const g = gleich.map((l) => verdeckt(SiehtNurDenNaechsten, l));
    const r2 = schneller.map((l) => verdeckt(LaborVerkehr, l));
    const g2 = schneller.map((l) => verdeckt(SiehtNurDenNaechsten, l));
    const ab = (l) => l.map((o) => f1(o.d0)).join(', ');
    zeige(`F hinter einem, der aus dem Stand hinausrollt (dahinter einer, der nur hinüber möchte): A nimmt die Lücke ab ${ab(r)} m, F bremst ${zeile(r)}; vor einem, der noch beschleunigt, ab ${ab(r2)} m: ${zeile(r2)} (sieht nur den Nächsten bis 80 m: ${zeile(g)}; der noch beschleunigt: ${zeile(g2)})`);
    ok(r.every((o) => o.netz === 0 && o.hart >= -BEQUEM && o.hinter && o.drueben), `Wer herüberzieht, wird gesehen: A nimmt die Lücke ab ${ab(r)} m, F bremst ${zeile(r)} (höchstens ${f1(BEQUEM, 2)} m/s², ohne Netz, hinter A: ${r.map((o) => o.hinter && o.drueben).join(', ')})`);
    // (gemessen -9,50, -9,42 und -8,96: FAHRER.bNot ist 9,5)
    ok(g.every((o) => o.hart < -BEQUEM), `Wer herüberzieht, wird gesehen, Gegenprobe (nur der Nächste bis 80 m): F bremst ${zeile(g)} – nicht stärker, als der Schulterblick von A ihm zumutet (${f1(BEQUEM, 2)} m/s²)`);
    ok(r2.every((o) => o.netz === 0 && o.hart >= -BEQUEM && o.hinter && o.drueben), `Wer herüberzieht, wird gesehen, auch von dem, der noch beschleunigt: A nimmt die Lücke ab ${ab(r2)} m, F bremst ${zeile(r2)} (höchstens ${f1(BEQUEM, 2)} m/s², ohne Netz, hinter A: ${r2.map((o) => o.hinter && o.drueben).join(', ')})`);
    ok(g2.every((o) => o.netz > 0), `Wer herüberzieht, wird gesehen, von dem, der noch beschleunigt, Gegenprobe (nur der Nächste bis 80 m): ${zeile(g2)} – das Netz griff nicht in jeder Lage ein`);
    // (Tempo von F und sein Abstand zu A; A zieht 0,3 s nach F los. Nach der alten Regel hält das Netz F bei 82 bis
    // 88, 88 bis 97, 98 bis 110 und 107 bis 124 m – die Lagen liegen mitten darin; darunter ist F vorbei, bevor A in
    // seine Spur ragt, darüber reicht ihm die volle Bremse)
    const beide = [
      [73, 85],
      [80, 92],
      [90, 104],
      [100, 115],
    ];
    const r3 = beide.map((l) => selbst(LaborVerkehr, ...l));
    const g3 = beide.map((l) => selbst(SiehtNurDenNaechsten, ...l));
    zeige(`F wechselt selbst, sein Vordermann zieht auf dieselbe Spur hinaus: ${zeile(r3)} (sieht ihn auf der alten Spur nicht kommen: ${zeile(g3)})`);
    ok(r3.every((o) => o.netz === 0 && o.hart >= -BEQUEM && o.hinter && o.drueben), `Wer selbst wechselt, sieht den Vordermann kommen: F bremst ${zeile(r3)} (höchstens ${f1(BEQUEM, 2)} m/s², ohne Netz, hinter A: ${r3.map((o) => o.hinter && o.drueben).join(', ')})`);
    ok(g3.every((o) => o.netz > 0), `Wer selbst wechselt, sieht den Vordermann kommen, Gegenprobe (sieht ihn nicht): ${zeile(g3)} – das Netz griff nicht in jeder Lage ein`);
  }

  // Am Stauende warnt der Letzte (der Eigentümer, 23.12.2026: „Wenn es auf der Autobahn wegen eines Staus zum absoluten
  // Stillstand kommt, sollte der letzte Wagen die Warnblinkanlage einschalten. Checke bitte die StVO“ – § 16 Abs. 2
  // erlaubt es, um andere zu warnen, zum Beispiel bei Annäherung an einen Stau). Sechs Lagen; bis dahin warnte einer nur
  // drei Sekunden lang nach einer scharfen Bremsung aus hohem Tempo (NurNachDerBremsung).
  // (1) Auf den drei rechten Spuren steht je eine Schlange, die mittlere ist die kürzeste. Dorthin fährt einer mit 130 km/h,
  // und gut 13 s nach ihm der Nächste. Jeder warnt, lange bevor er steht, und ohne Unterbrechung, bis der Nächste hinter
  // ihm steht. Dunkel ist das Stauende nie, und weiter vorn warnt niemand. Fährt die Schlange an, gehen die Warnblinker
  // aus. Auf der Gegenfahrbahn ist es genauso. Zwei Gegenproben: wie bis dahin (dunkel), und jeder hält sich für den
  // Letzten (dann warnt die ganze Schlange).
  {
    class NurNachDerBremsung extends LaborVerkehr {
      naht() {
        return false;
      }

      stauende() {}
    }
    class JederWarnt extends LaborVerkehr {
      reihe(R, c, seite, lane) {
        return seite < 0 ? null : super.reihe(R, c, seite, lane);
      }
    }
    // (die Schlangen: auf Spur 2 vier Wagen, daneben je zehn – wer dort heranfährt, will nicht hinüber. Der erste hält,
    // bis die Lage ihn fahren lässt. stelle: setzt einen so viele Meter hinter den ersten. Liefert die auf Spur 2)
    const schlangen = (stelle) => {
      const alle = [];
      for (const lane of [1, 2, 3]) {
        for (let i = 0; i < (lane === 2 ? 4 : 10); i++) alle.push(stelle(i * 7.6, lane, 0, { wunsch: 120, bleibt: true }));
      }
      const erste = alle.filter((c, i) => !i || alle[i - 1].lane !== c.lane);
      for (const c of erste) c.halt = true;
      return { spur2: alle.filter((c) => c.lane === 2), erste };
    };
    const heran = (Verkehr, gegen) => {
      const B = buehne({ Verkehr });
      const stelle = (hinten, lane, kmh, o) => (gegen ? B.gegen(400 + hinten, lane, kmh, o) : B.auto(-hinten, lane, kmh, o));
      const { spur2, erste } = schlangen(stelle);
      const K = [stelle(320, 2, 130), stelle(820, 2, 130)];
      const reihe = [spur2.pop(), ...K];
      // (ab: so viele Sekunden, bevor er steht, warnt jeder der beiden · weg: so oft geht sein Warnblinker aus, bevor
      // der Nächste steht · noch: so lange warnt einer noch, wenn der hinter ihm steht · aus: so lange noch, wenn die
      // Schlange wieder rollt)
      const r = { ab: [NaN, NaN], weg: 0, dunkel: 0, vorn: 0, noch: 0, aus: 0 };
      const an = K.map(() => null);
      const steht = K.map(() => null);
      let vorher = [];
      let los = null;
      let rollt = null;
      B.spiele(45, (t) => {
        const warnt = reihe.map((c) => c.blink === 2);
        K.forEach((c, i) => {
          if (warnt[i + 1] && an[i] === null) an[i] = t;
          if (steht[i] === null && c.speed < 0.3) {
            steht[i] = t;
            r.ab[i] = t - (an[i] ?? Infinity);
          }
        });
        if (los === null) {
          if (!warnt.some(Boolean)) r.dunkel += DT;
          if (spur2.some((c) => c.blink === 2)) r.vorn += DT;
          reihe.forEach((c, i) => {
            const folgt = i < 2 ? steht[i] : null;
            if (vorher[i] && !warnt[i] && folgt === null) r.weg++;
            if (warnt[i] && folgt !== null) r.noch = Math.max(r.noch, t - folgt);
          });
          vorher = warnt;
          if (steht[1] !== null && t > steht[1] + 6) {
            los = t;
            for (const c of erste) c.halt = false;
          }
        } else {
          if (rollt === null && K[1].speed > 3) rollt = t;
          if (warnt.some(Boolean)) r.aus = rollt === null ? 0 : t - rollt;
        }
      });
      return r;
    };
    for (const gegen of [false, true]) {
      const wo = gegen ? 'Stauende auf der Gegenfahrbahn' : 'Stauende';
      const r = heran(LaborVerkehr, gegen);
      const g1 = heran(NurNachDerBremsung, gegen);
      const g2 = heran(JederWarnt, gegen);
      zeige(`${wo}: Wer heranfährt, warnt ${r.ab.map((v) => f1(v)).join(' und ')} s, bevor er steht, und noch ${f1(r.noch)} s, wenn der Nächste steht; ${f1(r.dunkel)} s dunkel, weiter vorn warnt ${f1(r.vorn)} s lang einer; ${f1(r.aus)} s nach dem Anfahren ist alles aus (nur nach der Bremsung: ${f1(g1.dunkel)} s dunkel; jeder warnt: vorn ${f1(g2.vorn)} s, noch ${f1(g2.noch)} s)`);
      // (gemessen 13 s: Er warnt schon mit 120 km/h. 5 s vor dem Stehen fährt er noch rund 50 km/h)
      ok(r.ab.every((v) => v > 5 && v < 30) && r.weg === 0 && r.dunkel === 0, `${wo}: Wer heranfährt, warnte ${r.ab.map((v) => f1(v)).join(' und ')} s, bevor er stand, ${r.weg}-mal unterbrochen; das Stauende war ${f1(r.dunkel)} s dunkel`);
      // (3 s: WARN.dauer in traffic.js, und ein paar Bilder)
      ok(r.vorn === 0 && r.noch < 3.2 && r.aus > 0 && r.aus < 3.2, `${wo}: Vorn in der Schlange warnte ${f1(r.vorn)} s lang einer, der Letzte noch ${f1(r.noch)} s, als der Nächste stand, und ${f1(r.aus)} s, als es weiterging`);
      ok(g1.dunkel > 10, `${wo}, Gegenprobe (gewarnt wird nur nach einer scharfen Bremsung): nur ${f1(g1.dunkel)} s dunkel – die Lage braucht die Regel nicht`);
      ok(g2.vorn > 10 && g2.noch > 5, `${wo}, Gegenprobe (jeder hält sich für den Letzten): Vorn warnte nur ${f1(g2.vorn)} s lang einer`);
    }

    // (1b) Ein Wagen rollt noch in die Lücke, aber der dahinter steht schon. Der bisher Letzte darf
    // nicht weiter warnen, bis auch der dazwischen steht (Verschiebung 11, „quer“, Keim 2).
    // Gegenprobe: Der stehende Wagen auf der Nachbarspur oder jenseits der Lücke beendet den Stau hier nicht.
    for (const gegen of [false, true]) {
      for (const wo of ['dahinter', 'daneben', 'abgesetzt']) {
        const B = buehne();
        const stelle = (d, lane, kmh) => {
          const o = { wunsch: 60, bleibt: true };
          const c = gegen ? B.gegen(400 + d, lane, kmh, o) : B.auto(-d, lane, kmh, o);
          c.halt = kmh === 0;
          return c;
        };
        stelle(0, 2, 0);
        const vorn = stelle(9, 2, 0);
        B.spiele(1);
        const lage = `Stauende ${gegen ? 'auf der Gegenfahrbahn ' : ''}mit stehendem Wagen ${wo}`;
        ok(vorn.blink === 2, `${lage}: Der Letzte warnt anfangs nicht`);
        const rollt = stelle(39, 2, 12);
        const hinten = stelle(wo === 'abgesetzt' ? 120 : 57, wo === 'daneben' ? 3 : 2, 0);
        let noch = 0;
        let dunkel = 0;
        B.spiele(6, () => {
          if (vorn.blink === 2) noch += DT;
          if ((wo === 'dahinter' ? hinten : rollt).blink !== 2) dunkel += DT;
        });
        ok(rollt.speed > 0.3, `${lage}: Der Hintermann rollt nicht mehr`);
        if (wo === 'dahinter') {
          ok(noch > 2.9 && noch < 3.2 && !dunkel, `${lage}: Vorn noch ${f1(noch)} s Warnblinker, hinten ${f1(dunkel)} s dunkel`);
        } else {
          ok(noch > 5.9, `${lage}: Der bisher Letzte warnte nur ${f1(noch)} s`);
        }
      }
    }

    // (2) Der Letzte will hinaus: Hinter dem stehenden Mini Adam steht einer und möchte nach links. Zehn Sekunden lang
    // kann er nicht, so lange warnt er; dann zieht er hinaus und zeigt vorher die Richtung, mindestens 0,9 s lang (so
    // lange blinken die Achtsamen vor jedem Wechsel). Gegenprobe: Zeigt er stattdessen seinen Wunsch, warnt er nie.
    const willHinaus = (Verkehr, kind, luft) => {
      const P = adam(0, 3, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-50, 3, 0, { kind, wunsch: kind === 'lkw' ? 85 : 120 });
      c.s = P.s - (P.len + c.len) / 2 - luft;
      const x = c.x;
      const r = { warnt: 0, richtung: 0, vorbei: Infinity };
      B.spiele(60, (t) => {
        if (c.blink === 2) r.warnt += DT;
        if (c.blink === -1 && c.change && Math.abs(c.x - x) < 0.01) r.richtung += DT;
        // (er hält und entscheidet nicht selbst: Sein Wunsch ist der der Lage)
        c.halt = t < 10;
        if (c.halt) c.will = 2;
        if (c.s > P.s) r.vorbei = t;
        return c.s <= P.s;
      });
      return r;
    };
    class WunschGehtVor extends LaborVerkehr {
      blinker(c) {
        const ende = c.ende;
        if (c.will !== null) c.ende = false;
        super.blinker(c);
        c.ende = ende;
      }
    }
    // (mit dem Abstand, in dem sie dort im Verkehr halten: wie oben, „Vortritt in der Schlange“)
    for (const [wer, kind, luft] of [['Pkw', 'kompakt', 5.8], ['Lkw', 'lkw', 16.4]]) {
      const r = willHinaus(LaborVerkehr, kind, luft);
      const g = willHinaus(WunschGehtVor, kind, luft);
      zeige(`${wer} am Stauende will hinaus: warnt ${f1(r.warnt)} s, zeigt dann ${f1(r.richtung, 2)} s die Richtung, bevor er zur Seite rollt, und ist nach ${f1(r.vorbei)} s vorbei (Wunsch geht vor: warnt ${f1(g.warnt)} s)`);
      ok(r.warnt > 9.8 && r.richtung >= 0.89 && r.vorbei < 60, `${wer} am Stauende will hinaus: Er stand zehn Sekunden und warnte ${f1(r.warnt)} s; die Richtung zeigte er ${f1(r.richtung, 2)} s, bevor er zur Seite rollte; vorbei nach ${f1(r.vorbei)} s`);
      ok(g.warnt < 1, `${wer} am Stauende will hinaus, Gegenprobe (der Wunsch geht vor): Er warnte ${f1(g.warnt)} s`);
    }

    // (3) Mini Adam fährt selbst auf das Stauende zu. Er ist dort einer wie alle: Der vor ihm hört auf, wenn er steht, und
    // sein Tesla warnt, bis der Nächste hinter ihm steht; danach warnt der. Dunkel ist das Stauende nie, und rollt die
    // Schlange weiter, geht auch seiner aus. Gegenproben: wie bis dahin (nur nach einer scharfen Bremsung), und Mini Adam
    // steht genauso lange da, ohne dass sich vor ihm etwas staut – dann bleibt sein Warnblinker aus.
    const adamHinten = (Verkehr, frei = false) => {
      const P = new Fahrer({ kmh: 130, lane: 2, s: -300, plan: frei ? (t, p) => (p.wunsch = t > 5 && t < 25 ? 0 : 36) : null });
      const B = buehne({ Verkehr, spieler: P });
      const { spur2, erste } = frei ? { spur2: [null], erste: [] } : schlangen((hinten, lane, kmh, o) => B.auto(-hinten, lane, kmh, o));
      const vorn = spur2.pop();
      const n = B.auto(-520, 2, 130, { bleibt: true });
      // (dunkel: so lange warnt keiner der drei, seit einer von ihnen damit anfing · ab: so lange warnt Mini Adam schon, wenn
      // er steht · weg: so oft geht sein Warnblinker aus, bevor der Nächste steht · vorn, noch: so lange warnen der vor ihm
      // und er selbst noch, wenn der Nächste dahinter steht · hinten: so lange warnt der hinter ihm, während er steht ·
      // aus: so lange warnt noch einer, wenn die Schlange wieder rollt · adam: so lange warnt Mini Adam im Ganzen)
      const r = { dunkel: 0, ab: 0, weg: 0, vorn: 0, noch: 0, hinten: 0, zeit: 0, aus: 0, adam: 0 };
      let [an, steht, folgt, rollt, vorher, begonnen] = [null, null, null, null, false, false];
      B.spiele(62, (t) => {
        const adam = B.tr.P.blink === 2;
        const hell = adam || n.blink === 2 || (!!vorn && vorn.blink === 2);
        if (adam) r.adam += DT;
        if (adam && an === null) an = t;
        if (steht === null && P.speed < 0.3) {
          steht = t;
          r.ab = an === null ? -Infinity : t - an;
        }
        if (folgt === null && n.speed < 0.3) folgt = t;
        if (t > 40) {
          for (const c of erste) c.halt = false;
          if (rollt === null && P.speed > 3) rollt = t;
          if (hell && rollt !== null) r.aus = t - rollt;
          return;
        }
        begonnen ||= hell;
        if (begonnen && !hell) r.dunkel += DT;
        if (vorher && !adam && folgt === null) r.weg++;
        vorher = adam;
        if (steht !== null && vorn && vorn.blink === 2) r.vorn = t - steht;
        if (folgt !== null) {
          if (adam) r.noch = t - folgt;
          r.zeit += DT;
          if (n.blink === 2) r.hinten += DT;
        }
      });
      r.rollt = rollt !== null;
      return r;
    };
    {
      const r = adamHinten(LaborVerkehr);
      const g = adamHinten(NurNachDerBremsung);
      const f = adamHinten(LaborVerkehr, true);
      zeige(`Mini Adam fährt auf das Stauende zu: Er warnt ${f1(r.ab)} s, bevor er steht, und noch ${f1(r.noch)} s, wenn der Nächste steht; der vor ihm noch ${f1(r.vorn)} s, der hinter ihm ${f1(r.hinten)} von ${f1(r.zeit)} s; dunkel ${f1(r.dunkel)} s; aus ${f1(r.aus)} s nach dem Anfahren (wie bis dahin: Mini Adam ${f1(g.adam)} s, ${f1(g.dunkel)} s dunkel; ohne Stau vor ihm: Mini Adam ${f1(f.adam)} s)`);
      ok(r.ab > 1 && r.weg === 0 && r.noch > 0 && r.noch < 3.2 && r.dunkel === 0, `Mini Adam fährt auf das Stauende zu: Er warnte ${f1(r.ab)} s, bevor er stand, ${r.weg}-mal unterbrochen, und noch ${f1(r.noch)} s, als der Nächste stand; das Stauende war ${f1(r.dunkel)} s dunkel`);
      ok(r.vorn > 0 && r.vorn < 3.2 && r.zeit > 5 && r.hinten > r.zeit - 0.1, `Mini Adam fährt auf das Stauende zu: Der vor ihm warnte noch ${f1(r.vorn)} s, als er stand; der hinter ihm ${f1(r.hinten)} s von ${f1(r.zeit)} s`);
      ok(r.rollt && r.aus < 5, `Mini Adam fährt auf das Stauende zu: Die Schlange ${r.rollt ? `rollte, und nach ${f1(r.aus)} s warnte noch einer` : 'fuhr nicht an'}`);
      ok(g.adam === 0 && g.dunkel > 5 && g.hinten < 3.2, `Mini Adam fährt auf das Stauende zu, Gegenprobe (gewarnt wird nur nach einer scharfen Bremsung): ${f1(g.dunkel)} s dunkel, er selbst warnte ${f1(g.adam)} s, der hinter ihm ${f1(g.hinten)} s`);
      ok(f.adam === 0, `Mini Adam steht, ohne dass sich vor ihm etwas staut: Er warnte ${f1(f.adam)} s`);
      // und die Leuchten des Tesla zeigen es: der Ausdruck aus main.js, ausgewertet (die Lampen selbst: tesla-test)
      const [, was] = /tesla\.setBlink\((.+)\);/.exec(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')) || [];
      const zeigt = was ? new Function('state', 'traffic', `return ${was};`) : () => null;
      const lampen = [['drive', 2], ['drive', 0], ['title', 2]].map(([state, blink]) => zeigt(state, { P: { blink } }));
      ok(lampen.join() === '2,0,0', `main.js schaltet am Tesla ${lampen.join(', ')} statt 2, 0, 0 (warnt auf der Fahrt, warnt nicht, Titel)`);
    }

    // Mini Adam steht mit zwei Rädern über der Markierung. Der Wagen vor ihm
    // sieht ihn schon, auch wenn seine Mitte noch auf der anderen Spur ist.
    // Auf beiden Seiten prüfen, auch knapp unter der Schwelle für laneOverlap.
    for (const seite of [-1, 1]) for (const ragt of [0.34, 0.45]) {
      const { len, w } = new Fahrer({ kmh: 0, lane: 2, s: 0 });
      const x = (LANE(2) + LANE(2 + seite)) / 2 + seite * (w / 2 - ragt);
      const B = buehne({ spieler: { s: 0, speed: 0, v: 0, x, len, w } });
      const k = [8, 15.6, 23.2].map(s => B.auto(s, 2, 0, { bleibt: true, wunsch: 115 }));
      k[2].halt = true;
      let falsch = 0;
      const dran = ragt > 0.35 ? B.tr.P : k[0];
      B.spiele(5, () => {
        if (dran.blink !== 2 || B.tr.P.lane !== 2 + seite || (dran === B.tr.P ? k[0] : B.tr.P).blink === 2) falsch++;
      });
      const folge = B.auto(-8, 2, 0, { bleibt: true, wunsch: 115 });
      B.spiele(5, () => {
        if (folge.blink !== 2 || (B.t > 9 && [B.tr.P, ...k].some(c => c.blink === 2))) falsch++;
      });
      ok(!falsch, `Stauende, Mini Adam ragt von ${seite < 0 ? 'links' : 'rechts'} ${f1(ragt, 2)} m in Spur 2: in ${falsch} Bildern warnt der falsche Wagen oder keiner`);
    }

    // Beim Rückzug bleibt der Wechsler auf seiner Spur der Hintermann. Auf der anderen Spur muss Mini Adam
    // weiter warnen. Schafft der Wechsler es hinüber, zählt er unterwegs auf keiner der beiden Spuren.
    for (const seite of [-1, 1]) for (const abbruch of [false, true]) {
      const von = seite > 0 ? 1 : 2;
      const nach = von + seite;
      const P = new Fahrer({ s: -12, kmh: 36, lane: nach + seite });
      const B = buehne({ spieler: P });
      const stelle = (s, lane, kmh = 0) => B.auto(s, lane, kmh, { bleibt: true, wunsch: 110 });
      const vorn = stelle(10.5, von);
      const daneben = stelle(16, nach);
      vorn.halt = daneben.halt = true;
      // Beim Rückzug bleibt hinter ihm einer stehen. Im zweiten Fall steht dieser Wagen vor der Lücke.
      const weiterer = stelle(abbruch ? -9 : 18.5, von);
      weiterer.halt = !abbruch;
      const wechsler = stelle(0, von, 5);
      B.wechsle(wechsler, nach, { blinken: 0 });
      // Mini Adam wechselt von der Gegenseite in dieselbe Lücke und bremst in vier Sekunden bis zum Stand.
      P.schritt = (dt, t) => {
        if (!abbruch && t > 4.5) {
          daneben.halt = false;
          P.v = P.speed = Math.min(12, P.speed + 1.4 * dt);
          P.s += P.speed * dt;
          return;
        }
        const u = Math.min(1, t / 4);
        P.x = LANE(nach + seite) + (LANE(nach) - LANE(nach + seite)) * u * u * (3 - 2 * u);
        P.v = P.speed = 10 * (1 - u);
        P.s = 8 - 20 * (1 - u) ** 2;
      };
      let rueckzug = 0;
      let unterwegs = 0;
      let falsch = 0;
      const { tr } = B;
      B.spiele(18, (t, ev) => {
        if (ev.some((e) => e.type === 'crash')) falsch++;
        if (t <= 4 || !wechsler.change) return;
        if (wechsler.change.rueck) {
          rueckzug += DT;
          if (tr.P.blink !== 2 || weiterer.blink !== 2 || tr.reihe(tr.hin, vorn, -1) !== wechsler) falsch++;
        } else if (t < 4.5 && laneOverlap(wechsler, von) && laneOverlap(wechsler, nach)) {
          unterwegs += DT;
          if (tr.reihe(tr.hin, vorn, -1) === wechsler || tr.reihe(tr.hin, tr.P, -1) === wechsler || tr.P.blink !== 2) falsch++;
        }
      });
      const ziel = abbruch ? rueckzug > 10 : !rueckzug && !wechsler.change && wechsler.lane === nach;
      ok(ziel && unterwegs > 0.4 && !falsch, `Stauende, Spur ${von} → ${nach}, ${abbruch ? 'Rückzug' : 'weiter'}: ${f1(unterwegs)} s auf beiden Spuren, ${f1(rueckzug)} s Rückzug, ${falsch} falsche Bilder`);
    }

    // Der Beobachter muss auch den Teil der benachbarten Spur zählen, auf dem der Tesla steht.
    // Bei drei Wagen davor meldete er knapp acht Sekunden Dunkelheit, bei einem übersah er den echten Ausfall.
    for (const aus of [false, true]) {
      const { len, w } = new Fahrer();
      const P = { len, w, x: (LANE(2) + LANE(3)) / 2 + w / 2 - 0.45, s: 0, speed: 0, v: 0 };
      const B = buehne({ spieler: P, keim: 42 });
      for (const s of aus ? [11] : [11, 25, 39]) B.auto(s, 2, 0, { bleibt: true, wunsch: 115 }).halt = true;
      const a = new Beobachter();
      let fehlt = 0;
      B.spiele(8, (t, ev) => {
        const licht = B.tr.P.blink;
        if (licht !== 2) fehlt++;
        if (aus) B.tr.P.blink = 0;
        a.bild(B.tr, P, DT, t, ev);
        B.tr.P.blink = licht;
      });
      const { stauEnde, stauDunkel } = a.m;
      ok(!fehlt && Math.abs(stauEnde - 8) < DT / 2 && Math.abs(stauDunkel - (aus ? 8 : 0)) < DT / 2, `Stauende über der Linie, Licht ${aus ? 'zum Messen aus' : 'an'}: ${fehlt} Bilder ohne Warnung, von ${f1(stauEnde)} s sind laut Labor ${f1(stauDunkel)} s dunkel`);
    }

    // Wer für Spur 1 warnt, warnt nicht zu lange in der Mitte von Spur 2. Nach dem Zurücklenken und
    // der Nachlaufzeit muss derselbe Beobachter eine künstliche Warnung auf Spur 2 wieder erkennen.
    {
      const P = new Fahrer({ kmh: 3.6, lane: 2 });
      P.schritt = (dt, t) => {
        const u = Math.max(0, Math.min(1, (t - 4) / 2, (10 - t) / 2));
        P.x = LANE(2) - (1.875 - P.w / 2 + 0.45) * u * u * (3 - 2 * u);
        P.s += P.speed * dt;
      };
      const B = buehne({ spieler: P, keim: 42 });
      for (const [s, spur] of [[45, 1], [45, 2], [-12, 2]]) B.auto(s, spur, 0, { bleibt: true, wunsch: 115 }).halt = true;
      const a = new Beobachter();
      const zuLange = new Beobachter();
      let warnt = 0;
      B.spiele(16, (t, ev) => {
        const licht = B.tr.P.blink;
        if (licht === 2) warnt += DT;
        a.bild(B.tr, P, DT, t, ev);
        if (t > 14 + DT / 2) B.tr.P.blink = 2;
        zuLange.bild(B.tr, P, DT, t, ev);
        B.tr.P.blink = licht;
      });
      ok(warnt > 5 && !a.m.stauMitteAn && !a.m.stauMitteWarnt, `Stauende beim Rollen: ${f1(warnt)} s Warnung, davon ${f1(a.m.stauMitteWarnt)} s als mitten im Stau gezählt`);
      ok(zuLange.m.stauMitteAn === 1 && Math.abs(zuLange.m.stauMitteWarnt - 2) < DT / 2, `Stauende beim Rollen: von 2 s unnötiger Warnung ${f1(zuLange.m.stauMitteWarnt)} s erkannt`);
    }

    // Der vierte Wagen muss die Richtung zeigen. Bis er halten oder wechseln kann, warnt schon der dritte,
    // obwohl auch er noch rollt. Keim 42, vor der Baustelle fehlte die Warnung in 107 Bildern (#541).
    for (const links of [false, true]) {
      const B = buehne({ keim: 42 });
      if (!links) B.tr.work = { s0: 1000 };
      for (let i = 0; i < 12; i++) B.auto(1066 - 7 * i, links ? 3 : 2, 0, { wunsch: 110 }).halt = !i;
      const spur = [1059, 1051, 994, 970].map((s, i) => {
        const c = B.auto(s, links ? 4 : 1, [0, 6, 3, 40][i], { wunsch: 110 });
        if (links) c.auf = 1064;
        return c;
      });
      const [a, b, dritter, vierter] = spur;
      let rollt = 0, fehlt = 0, dunkel = 0;
      const labor = new Beobachter();
      B.spiele(6, (t, ev) => {
        if (spur.some((c) => c.change)) return false;
        labor.bild(B.tr, B.P, DT, t, ev);
        if (a.speed < 0.3 && b.speed < 0.3) {
          if (spur.every((c) => c.v.blinkDir !== 2)) dunkel++;
          if (vierter.pflicht === (links ? 3 : 2) && vierter.speed >= 0.3 && dritter.pflicht === null && dritter.speed >= 0.3) {
            rollt++;
            if (vierter.v.blinkDir !== (links ? -1 : 1) || dritter.v.blinkDir !== 2) fehlt++;
          }
        }
      });
      const ort = links ? 'Auffahrt' : 'Baustelle';
      ok(rollt > 60 && !fehlt && !dunkel, `${ort}: beide rollen ${rollt} Bilder, falsche Blinker ${fehlt}, Stauende dunkel ${dunkel}`);
      ok(!labor.m.stauDunkel && !labor.m.stauMitteAn && !labor.m.stauMitteWarnt, `${ort}: Labor meldet Lücke oder Warnung in der Mitte`);
    }

    // Die Kamera der leeren Bühne folgt 60 m hinter dem letzten Wagen auf Spur 3.
    // Nur ein echter Spieler dort, auch auf der Rampe, ist ein Hintermann.
    for (const art of ['Zuschauer', 'Ausfahrt', 'Rampe', 'Autobahn']) {
      const spieler = art === 'Zuschauer' ? null : new Fahrer({ s: -60, kmh: 60, lane: 3 });
      const B = buehne({ spieler, keim: 1 });
      if (art === 'Ausfahrt' || art === 'Rampe') B.tr.passive = true;
      B.tr.rampe = art === 'Rampe';
      const labor = new Beobachter();
      const c = B.auto(0, 2, 60, { bleibt: true });
      const bild = (t, ev) => labor.bild(B.tr, B.P, DT, t, ev);
      B.spiele(0.5, bild);
      B.wechsle(c, 3, { blinken: 0.5, dauer: 2, fest: true });
      B.spiele(3, bild);
      const soll = art === 'Rampe' || art === 'Autobahn' ? 1 : 0;
      ok(c.lane === 3 && labor.m.einscherer === soll, `${art}: Vor Mini Adam eingeschert ${labor.m.einscherer}-mal statt ${soll}-mal`);
    }

    // Zehn Meter vor und rechts neben einem Pkw darf der passive Spieler die Spur weder
    // belegen noch den Abstand verkürzen. Auf der gemeinsamen Rampe zählt er weiter.
    for (const rampe of [false, true]) for (const lane of [1, 2]) {
      const B = buehne({ spieler: new Fahrer({ s: 10, kmh: 85, lane }) });
      B.tr.passive = true;
      B.tr.rampe = rampe;
      B.auto(0, 1, 85, { bleibt: true });
      const labor = new Beobachter();
      B.spiele(10, (t, ev) => labor.bild(B.tr, B.P, DT, t, ev));
      const { dichtZeit, hogZeit } = labor.m;
      const ort = rampe ? 'Rampe' : 'Ausfahrt';
      ok(rampe && lane === 1 ? dichtZeit > 0 : dichtZeit === 0, `${ort}, Spur ${lane}: ${f1(dichtZeit, 2)} s zu dicht aufgefahren`);
      ok(rampe && lane === 2 ? hogZeit === 0 : hogZeit > 3, `${ort}, Spur ${lane}: ${f1(hogZeit, 2)} s links geblieben, obwohl rechts frei`);
    }

    // Derselbe Wagen fährt rechts an der Kamera oder am echten Spieler vorbei.
    for (const rampe of [false, true]) {
      const B = buehne({ spieler: new Fahrer({ s: 0, kmh: 85, lane: 1 }) });
      B.tr.passive = true;
      B.tr.rampe = rampe;
      const c = B.auto(-5, 2, 120, { bleibt: true });
      const labor = new Beobachter();
      B.spiele(3, (t, ev) => labor.bild(B.tr, B.P, DT, t, ev));
      ok(c.s > B.P.s && labor.m.rechtsAmSpieler === (rampe ? 1 : 0), `Rechts vorbei, Rampe ${rampe}: ${labor.m.rechtsAmSpieler}-mal gezählt`);
    }

    // Ohne Spieler ist die Kamera 60 m hinter dem letzten Wagen auf Spur 3 nur Zuschauer.
    // Eine echte Lücke in der Warnung muss der Beobachter weiterhin bemerken.
    for (const anzahl of [1, 2]) for (const aus of [false, true]) {
      const B = buehne({ keim: 42 });
      for (let i = 0; i < anzahl; i++) B.auto(1000 - 10 * i, 3, 0, { bleibt: true }).halt = true;
      const labor = new Beobachter();
      B.spiele(5, (t, ev) => {
        if (aus) for (const c of B.tr.cars) c.v.blinkDir = 0;
        labor.bild(B.tr, B.P, DT, t, ev);
      });
      const { stauEnde, stauDunkel, stauMitteWarnt } = labor.m;
      ok((anzahl === 2 ? stauEnde > 4 : !stauEnde) && (aus ? stauDunkel === stauEnde : !stauDunkel) && !stauMitteWarnt, `Zuschauer bei ${anzahl} Wagen, Licht aus ${aus}: ${stauEnde} s Stau, ${stauDunkel} s dunkel, ${stauMitteWarnt} s in der Mitte`);
    }

    // Das Stauende ist beim dritten Wagen angekommen. Die alte Stauwarnung des zweiten läuft noch.
    // Hat er schon die Richtung angezeigt, bleibt sie aus. Andere Warnungen gelten unabhängig davon.
    for (const extra of [false, true]) for (const ziel of [null, 1, 3]) {
      const B = buehne({ keim: 42 });
      const halt = (s) => {
        const c = B.auto(s, 2, 0, { bleibt: true });
        c.halt = true;
        return c;
      };
      halt(1010);
      const mitte = halt(1000);
      B.spiele(0.2);
      const vorher = mitte.v.blinkDir;
      const ende = halt(990);
      B.spiele(0.1);
      const folge = [vorher, mitte.v.blinkDir];
      if (extra) B.tr.warnt(mitte, 2);
      mitte.will = ziel;
      B.tr.blinker(mitte);
      folge.push(mitte.v.blinkDir);
      mitte.will = null;
      B.tr.blinker(mitte);
      folge.push(mitte.v.blinkDir);
      const soll = [2, 2, ziel === null ? 2 : ziel - 2, extra || ziel === null ? 2 : 0];
      ok(ende.v.blinkDir === 2 && folge.join() === soll.join(), `Stauende abgegeben, Ziel ${ziel}, extra ${extra}: Blinker ${folge} statt ${soll}`);
      B.spiele(4.5);
      ok(mitte.v.blinkDir === 0 && ende.v.blinkDir === 2, 'Nach dem Auslaufen muss nur der Letzte warnen');
    }

    // Beim Schulterblick ist die Lücke besetzt. Wenn der Hintermann inzwischen hinauszieht,
    // ist der abbrechende Wagen sofort wieder der Letzte. Bleibt er, darf die alte Warnung nicht aufleben.
    for (const ziel of [1, 3]) for (const bleibt of [false, true]) {
      const B = buehne({ keim: 42 });
      const halt = (s, spur = 2) => {
        const c = B.auto(s, spur, 0, { bleibt: true });
        c.halt = true;
        return c;
      };
      halt(1010);
      const mitte = halt(1000);
      B.spiele(0.2);
      const hinten = halt(990);
      B.spiele(0.1);
      B.wechsle(mitte, ziel, { blinken: 0.5 });
      B.spiele(0.2);
      halt(1000, ziel);
      if (!bleibt) B.wechsle(hinten, 4 - ziel, { blinken: 0, fest: true });
      let richtung = 0;
      let danach = null;
      B.spiele(0.65, () => {
        if (mitte.change) richtung = mitte.v.blinkDir;
        else danach ??= mitte.v.blinkDir;
      });
      ok(richtung === ziel - 2 && danach === (bleibt ? 0 : 2), `Abbruch nach Spur ${ziel}, Hintermann bleibt ${bleibt}: ${richtung} → ${danach}`);
    }

    // (4) Zieht der Letzte hinaus, warnt wieder der vor ihm – sobald jener die Richtung zeigt. Gegenprobe: Er zählt noch
    // als der Letzte, bis er drüben ist. (So gemessen im Labor, Lage „quer“, Keim 5: Er zeigte die Richtung und stand
    // noch, und das Stauende war 6,3 s dunkel.)
    const ziehtHinaus = (Verkehr) => {
      const B = buehne({ Verkehr });
      const [, m, l] = [0, 7.6, 17.1].map((hinten, i) => Object.assign(B.auto(-hinten, 2, 0, { wunsch: 120, bleibt: true }), { halt: !i }));
      const r = { dunkel: 0, richtung: 0 };
      B.spiele(4);
      B.wechsle(l, 1, { blinken: 1.5 });
      B.spiele(12, () => {
        if (m.blink !== 2 && l.blink !== 2) r.dunkel += DT;
        if (l.blink === -1) r.richtung += DT;
        return !!l.change;
      });
      return r;
    };
    class HinausZaehltMit extends LaborVerkehr {
      reihe(R, c, seite, lane) {
        return super.reihe(R, c, seite, lane) || (seite < 0 && R.cars.find((o) => o.change && o.s < c.s && laneOverlap(o, c.lane))) || null;
      }
    }
    {
      const r = ziehtHinaus(LaborVerkehr);
      const g = ziehtHinaus(HinausZaehltMit);
      zeige(`Der Letzte zieht hinaus: Er zeigt ${f1(r.richtung)} s die Richtung, dabei ist das Stauende ${f1(r.dunkel, 2)} s dunkel (zählt er noch mit: ${f1(g.dunkel)} s)`);
      // (0,1 s: Der vor ihm sieht es ein Bild später)
      ok(r.richtung > 2 && r.dunkel < 0.1, `Der Letzte zieht hinaus: Er zeigte ${f1(r.richtung)} s die Richtung, und das Stauende war ${f1(r.dunkel, 2)} s dunkel`);
      ok(g.dunkel > 1, `Der Letzte zieht hinaus, Gegenprobe (er zählt noch als der Letzte): nur ${f1(g.dunkel, 2)} s dunkel`);
    }

    // (5) Stop and go: Auf allen Spuren rollt eine Schlange in Wellen, einmal im Schritt (bis 24 km/h), einmal schneller
    // (bis 37). Nur der Letzte jeder Schlange warnt. Gegenprobe: Zählt hinter einem nur, wer schon steht oder kriecht,
    // hält sich jeder für den Letzten, der als Erster anhält. (So war es in der ersten Fassung.)
    const wellen = (Verkehr, steht, faehrt) => {
      const B = buehne({ Verkehr });
      const spuren = [0, 1, 2, 3].map((lane) => Array.from({ length: 8 }, (_, i) => B.auto(-i * 7.6, lane, 0, { wunsch: 120 })));
      const r = { mitte: 0, dunkel: 0, stand: 0, kmh: 0 };
      B.spiele(50, (t) => {
        for (const spur of spuren) {
          spur[0].halt = t % (steht + faehrt) < steht;
          const l = spur[spur.length - 1];
          r.mitte += DT * spur.filter((c) => c !== l && c.blink === 2).length;
          r.kmh = Math.max(r.kmh, l.speed / KMH);
          if (l.speed < 0.3) {
            r.stand += DT;
            if (l.blink !== 2) r.dunkel += DT;
          }
        }
      });
      return r;
    };
    class NurWerSteht extends LaborVerkehr {
      reihe(R, c, seite, lane) {
        const o = super.reihe(R, c, seite, lane);
        return seite < 0 && o && o.speed >= 3 ? null : o;
      }
    }
    for (const [wie, steht, faehrt] of [['im Schritt', 9, 7], ['schneller', 12, 10]]) {
      const r = wellen(LaborVerkehr, steht, faehrt);
      const g = wellen(NurWerSteht, steht, faehrt);
      zeige(`Stop and go ${wie} (bis ${f1(r.kmh, 0)} km/h): mitten in den Schlangen warnt ${f1(r.mitte)} s lang einer, der Letzte steht ${f1(r.stand)} s und ist davon ${f1(r.dunkel, 2)} s dunkel (nur wer steht, zählt: ${f1(g.mitte)} s in der Mitte)`);
      ok(r.mitte < 0.1 && r.stand > 20 && r.dunkel < 0.1, `Stop and go ${wie}: Mitten in den Schlangen warnte ${f1(r.mitte)} s lang einer; der Letzte stand ${f1(r.stand)} s, davon ${f1(r.dunkel, 2)} s ohne Warnblinker`);
      ok(g.mitte > 20, `Stop and go ${wie}, Gegenprobe (hinter einem zählt nur, wer schon steht): In der Mitte warnte nur ${f1(g.mitte)} s lang einer`);
    }

    // (6) Das Warnen ändert am Fahren nichts. Gefunden von Codex am 23.12.2026 in der ersten Fassung: Vor einer Baustelle
    // richtete sich das Einordnen nach der Lampe – wer dort als Letzter warnte, statt nach rechts zu blinken, zog bis zu
    // 0,7 s später hinüber, und es wurde einmal mehr gewürfelt. Vier Lagen vor einer Engstelle, jede einmal mit und einmal
    // ohne Warnen: Jeder Wagen ist in jedem Bild am selben Ort. Und der Letzte, der sich dort einordnen muss, zeigt die
    // Richtung, sobald er rollt: mindestens 1,1 s lang, bevor er zehn Zentimeter zur Seite ist. Zwei Gegenproben: Das
    // Einordnen richtet sich nach der Lampe (die drei Pkw fahren anders), und er warnt, bis er hinüberzieht (kommt er ins
    // Rollen, sieht man die Richtung nur 0,7 s).
    class NachDerLampe extends LaborVerkehr {
      blinker(c) {
        super.blinker(c);
        if (c.zeigte === c.blink) return;
        c.zeigte = c.blink;
        c.zeigteAb = this.t;
      }
    }
    class WarntBisErZieht extends LaborVerkehr {
      blinker(c) {
        super.blinker(c);
        if (c.ende && !c.change) c.blink = 2;
      }
    }
    // (eine stehende Schlange auf Spur lane, daneben fließt es mit 80 km/h; liefert ihren Letzten)
    const vorDerEngstelle = (B, lane, arten) => {
      const schlange = arten.map((kind) => B.auto(1478, lane, 0, { kind, wunsch: 110 }));
      schlange.forEach((c, i) => i && (c.s = schlange[i - 1].s - (schlange[i - 1].len + c.len) / 2 - 4));
      for (let i = 0; i < 9; i++) B.auto(1495 - i * 37.6, lane + 1, 80, { bleibt: true });
      return schlange.pop();
    };
    const engstellen = {
      'Baustelle, drei Pkw': [{ work: { s0: 1500 } }, (B) => vorDerEngstelle(B, 1, ['kompakt', 'kompakt', 'kompakt'])],
      'Baustelle, Pkw und Transporter': [{ work: { s0: 1500 } }, (B) => vorDerEngstelle(B, 1, ['kompakt', 'transporter'])],
      'Ende der Autobahn, drei Pkw': [{ end: autobahnEnde(1500) }, (B) => vorDerEngstelle(B, 2, ['kompakt', 'kompakt', 'kompakt'])],
      // (die Lage von Codex: Er kommt mit 49 km/h auf einen Stehenden zu und ordnet sich im Rollen ein)
      'Baustelle, im Rollen': [{ work: { s0: 1500 } }, (B) => {
        B.auto(1470, 1, 0, { bleibt: true }).halt = true;
        const c = B.auto(1440, 1, 49, { bleibt: true, wunsch: 90 });
        B.auto(1444, 2, 90, { bleibt: true, wunsch: 85 });
        return c;
      }],
    };
    const gefahren = (Verkehr, [strecke, stelle]) => {
      const B = buehne({ Verkehr, keim: 4 });
      Object.assign(B.tr, strecke);
      const c = stelle(B);
      const x = c.x;
      // (dunkel: so lange steht er, ohne zu warnen und ohne schon hinüberzuziehen)
      const r = { bilder: [], steht: 0, dunkel: 0, richtung: null };
      let ab = null;
      B.spiele(30, (t) => {
        r.bilder.push(B.tr.cars.map((o) => `${o.s} ${o.x} ${o.speed}`).join());
        if (c.speed < 0.3) r.steht += DT;
        if (c.speed < 0.3 && c.blink !== 2 && !c.change) r.dunkel += DT;
        if (c.blink !== 1) ab = null;
        else ab ??= t;
        if (r.richtung === null && Math.abs(c.x - x) > 0.1) r.richtung = ab === null ? 0 : t - ab;
      });
      return r;
    };
    // (so viele Sekunden nach Beginn fährt b anders als a, sonst null)
    const andersAb = (a, b) => {
      const i = a.bilder.findIndex((v, k) => v !== b.bilder[k]);
      return i < 0 ? null : (i + 1) * DT;
    };
    for (const [name, lage] of Object.entries(engstellen)) {
      const r = gefahren(LaborVerkehr, lage);
      const anders = andersAb(gefahren(NurNachDerBremsung, lage), r);
      zeige(`${name}: Der Letzte steht ${f1(r.steht)} s, davon ${f1(r.dunkel, 2)} s dunkel, und zeigt ${f1(r.richtung, 2)} s die Richtung, bevor er zur Seite kommt; ohne Warnen ${anders === null ? 'fahren alle genau gleich' : `fahren sie ab ${f1(anders)} s anders`}`);
      ok(anders === null, `${name}: Mit Warnblinker fuhr einer ab ${f1(anders ?? 0)} s anders als ohne`);
      ok(r.richtung !== null && r.richtung > 1.1 && r.dunkel < 0.1, `${name}: Der Letzte stand ${f1(r.steht)} s, davon ${f1(r.dunkel, 2)} s ohne Warnblinker; die Richtung zeigte er ${f1(r.richtung ?? 0, 2)} s, bevor er zur Seite kam`);
    }
    const lampe = andersAb(gefahren(NurNachDerBremsung, engstellen['Baustelle, drei Pkw']), gefahren(NachDerLampe, engstellen['Baustelle, drei Pkw']));
    const spaet = gefahren(WarntBisErZieht, engstellen['Baustelle, im Rollen']).richtung;
    zeige(`Das Warnen ändert am Fahren nichts, Gegenproben: Richtet sich das Einordnen nach der Lampe, fahren sie ab ${f1(lampe ?? 0)} s anders; warnt er, bis er zieht, zeigt er im Rollen nur ${f1(spaet ?? 0, 2)} s die Richtung`);
    ok(lampe !== null, 'Das Warnen ändert am Fahren nichts, Gegenprobe (das Einordnen richtet sich nach der Lampe): Sie fahren trotzdem gleich – die Lage prüft nichts');
    ok(spaet !== null && spaet < 0.9, `Das Warnen ändert am Fahren nichts, Gegenprobe (er warnt, bis er zieht): Die Richtung war ${f1(spaet ?? 0, 2)} s zu sehen`);
  }

  // Die Gegenfahrbahn fährt mit demselben Kern: Ein Schneller (160) hinter einem Langsamen (80) auf derselben Spur
  // bremst sanft und bleibt hinter ihm. Gegenprobe: Sieht dort niemand seinen Vordermann (wie bis zur Überarbeitung),
  // fährt er auf, und nur das Netz trennt die beiden.
  {
    const folgt = (Verkehr) => {
      const B = buehne({ Verkehr });
      const a = B.gegen(500, 2, 80, { bleibt: true });
      const b = B.gegen(760, 2, 160, { bleibt: true });
      let eng = Infinity;
      let staerkste = 0;
      let versetzt = 0;
      let s = b.s;
      B.spiele(14, () => {
        eng = Math.min(eng, b.s - a.s - (a.len + b.len) / 2);
        staerkste = Math.min(staerkste, b.acc);
        // (das Netz hat ihn versetzt: Sein Weg passt nicht zu seinem Tempo)
        if (Math.abs(s - b.s - b.speed * DT) > 0.05) versetzt++;
        s = b.s;
      });
      return { eng, staerkste, versetzt, kmh: b.speed / KMH };
    };
    class Blind extends LaborVerkehr {
      voraus(R, c) {
        const V = super.voraus(R, c);
        if (!R.ours) V.lead = V.alt = V.weich = V.links = null;
        return V;
      }
    }
    const r = folgt(LaborVerkehr);
    const g = folgt(Blind);
    zeige(`Gegenfahrbahn: Der Schnelle kommt dem Langsamen auf ${f1(r.eng)} m nah, bremst mit höchstens ${f1(-r.staerkste, 2)} m/s², fährt danach ${f1(r.kmh, 0)} km/h (blind: ${f1(g.eng)} m, ${g.versetzt}-mal versetzt)`);
    // (sanft: nicht stärker als bequem, f.b 2,8; nah: nie unter 10 m)
    ok(r.eng > 10 && r.staerkste >= -2.8 && r.versetzt === 0 && r.kmh < 120, `Gegenfahrbahn: Der Schnelle kam dem Langsamen auf ${f1(r.eng)} m nah, bremste mit ${f1(-r.staerkste, 2)} m/s², wurde ${r.versetzt}-mal versetzt und fuhr am Ende ${f1(r.kmh, 0)} km/h`);
    ok(g.versetzt > 0 && g.eng < 1, `Gegenfahrbahn, Gegenprobe (niemand sieht seinen Vordermann): Abstand ${f1(g.eng)} m, ${g.versetzt}-mal versetzt – die Lage führt nicht zum Auffahren`);
  }
}
ok(!!F || (TEIL && TEIL !== 4), 'src/world/fahrer.js fehlt (Stand vor der Überarbeitung): Teil 4 entfällt');
if (F && (!TEIL || TEIL === 4)) teil4();

if (!TEIL) ok(!ungemessen.size, `GRENZEN ohne Messung: ${[...ungemessen].join(', ')}`);
console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen` : `alles in Ordnung (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
