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
//   auch im Rollen, frei ist eine Spur nicht für den, der dorthin blinkt, wer wartet, schaut weiter, niemand verhakt
//   sich, der Unachtsame lässt Platz zum Bremsen, wer herüberzieht, wird gesehen. Zu jeder Lage gehört ihre
//   Gegenprobe: dieselbe Lage mit ausgeschalteter Regel – dort muss die Prüfung anschlagen.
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
import { Group } from 'three';
import { lauf, zusammen, buehne, pkwFahrer, lkwFahrer, LaborVerkehr, Fahrer, Beobachter, autobahnEnde, KMH, LANE } from './lib/verkehrslabor.mjs';
import { laneOverlap } from '../src/world/traffic.js';
import { Gegenverkehr, GEGEN, twoWay, oncomingX } from '../src/world/xxl/gegenverkehr.js';
import { curveTable, curveAt } from '../src/curve.js';
import { Trip, PROFILES } from '../src/game/trip.js';
import { Player, REVERSE } from '../src/game/player.js';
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
 * wie er von selbst läuft (je zwei Keime, `--ab=1` bis `--ab=17`): „neu“ am Stand dieses Prüfstands, „alt“ am Stand
 * vor der Überarbeitung (main 9806ac2), „davor“ am Stand vor dem Zweiten Blick. Jede Grenze liegt zwischen den
 * Spannen, mit Abstand nach beiden Seiten – die Rüttel-Probe verschiebt die Zufallsströme, dann fährt ein anderer
 * Verkehr.
 */
const GRENZEN = {
  // Notbremsungen (stärker als 8 m/s² aus über 18 km/h) je 100 Auto-Kilometer, je Lage. Neu 0 bis 2,1; alt 23 bis 82.
  notbremsung: 10,
  // Anteil der Spurwechsel achtsamer Fahrer, die binnen 8 s wieder zurückführen, ohne dass überholt wurde (%), je
  // Lage. Neu 2,8 bis 10,1; alt 17,9 bis 29,1. Die Unachtsamen zählen hier nicht mit: Sie wechseln in Mini Adams Nähe
  // nach Laune, und die nächste Laune führt oft gleich zurück (UNACHTSAM in traffic.js) – das ist ihre Rolle im Spiel,
  // und wie lebhaft sie sind, prüft „lebhaft“ unten. Mit ihnen gezählt lag die Lage „zuegig“ (höchste Schwierigkeit,
  // jeder vierte Fahrer unachtsam) in einem der neun Läufe bei 20,3 % und damit über der Grenze, die bis dahin für
  // alle zusammen galt (19); alle Fahrer zusammen: neu 3,5 bis 20,3, alt 22 bis 42.
  pendeln: 14,
  // So oft versetzt der Verkehr in allen Lagen zusammen (200 Spielminuten, rund 9000 Auto-Kilometer) einen Wagen,
  // weil er sonst in einem anderen gesteckt hätte (sein Netz unter dem Seil). Neu 0 bis 1 (davor 0 bis 4); alt 129
  // bis 185 – dort hielt das Netz die Wagen auseinander, nicht der Abstandsregler.
  ruecksetzer: 20,
  // So oft stecken in allen Lagen zusammen zwei Wagen unserer Richtung ineinander: mehr als 20 cm quer und 30 cm
  // längs überdeckt, nach dem Netz. Neu 0; alt 0 bis 9 (hinter dem ganz links stehenden Mini Adam; sonst trennte auch
  // dort das Netz fast alle). Die Gegenprobe ist die gebaute Lage auf der Rampe (unten): Dort griff das Netz nicht.
  ineinander: 3,
  // So lange steht ein Wagen höchstens am Stück (s), je Lage. Ein Verkehr, der sich festgefahren hat, steht bis zum
  // Ende des Laufs (600 s): Nur das sieht diese Grenze. Neu höchstens 120 (hinter dem quer stehenden Mini Adam; sonst
  // höchstens 56); davor 556 bis 588 in der Lage „quer“. Wo sich der Verkehr vor dem Zweiten Blick festfuhr, gilt
  // darunter eine eigene, engere Grenze (stehenLinks, stehenQuer).
  stehen: 300,
  // Mini Adam steht ganz links: So lange steht hinter ihm höchstens einer (s). Neu 10 bis 31; davor 126 bis 305 – wer
  // hinter ihm stand, durfte rechts nicht an ihm vorbei.
  stehenLinks: 80,
  // Mini Adam steht quer über den beiden rechten Spuren: So lange steht hinter ihm höchstens einer (s). Neu 73 bis
  // 120; davor 556 bis 588 (die Lkw durften nicht um ihn herum, und mit ihnen stand, wer zwischen ihnen war); in den
  // Gegenproben unten (eine Regel ausgeschaltet, ein Keim) 403 bis 588.
  stehenQuer: 280,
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
};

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

  // niemand muss notbremsen (alt: rot)
  for (const [name, r] of alle) ok(r.bremsNot <= GRENZEN.notbremsung, `${name}: ${f1(r.bremsNot, 2)} Notbremsungen je 100 Auto-Kilometer (Grenze ${GRENZEN.notbremsung})`);
  // und niemand muss versetzt werden, weil er sonst in einem anderen steckte: Den Abstand hält der Fahrer, nicht das
  // Netz (alt: rot)
  {
    const n = alle.reduce((q, [, r]) => q + r.roh.ruecksetzer, 0);
    const km = alle.reduce((q, [, r]) => q + r.roh.autoKm, 0);
    zeige(`in unserer Richtung versetzte der Verkehr ${n}-mal einen Wagen (${f1(km, 0)} Auto-Kilometer): ${alle.filter(([, r]) => r.roh.ruecksetzer).map(([name, r]) => `${name} ${r.roh.ruecksetzer}`).join(', ') || 'nirgends'}`);
    ok(n <= GRENZEN.ruecksetzer, `Der Verkehr musste ${n}-mal einen Wagen versetzen, weil er sonst in einem anderen gesteckt hätte (Grenze ${GRENZEN.ruecksetzer}): ${alle.filter(([, r]) => r.roh.ruecksetzer).map(([name, r]) => `${name} ${r.roh.ruecksetzer}`).join(', ')}`);
  }
  // kein Pendeln zwischen den Spuren (alt: rot)
  for (const [name, r] of alle) ok(r.pingpongAchtsamPct <= GRENZEN.pendeln, `${name}: ${f1(r.pingpongAchtsamPct)} % der Spurwechsel achtsamer Fahrer führen gleich wieder zurück (Grenze ${GRENZEN.pendeln} %)`);
  // die Gegenfahrbahn fährt nicht durcheinander hindurch (alt: rot)
  for (const [name, r] of alle) ok(r.roh.geister === 0, `${name}: auf der Gegenfahrbahn steckten ${r.roh.geister}-mal zwei Wagen ineinander`);
  // und in unserer Richtung auch nicht (am alten Stand nicht rot: Dort trennte das Netz sie – siehe GRENZEN)
  {
    const n = alle.reduce((q, [, r]) => q + r.roh.ineinander, 0);
    zeige(`in unserer Richtung steckten ${n}-mal zwei Wagen ineinander`);
    ok(n <= GRENZEN.ineinander, `in unserer Richtung steckten ${n}-mal zwei Wagen ineinander (Grenze ${GRENZEN.ineinander}): ${alle.filter(([, r]) => r.roh.ineinander).map(([name, r]) => `${name} ${r.roh.ineinander}`).join(', ')}`);
  }
  // die Rampe am Ende der Autobahn, als gebaute Lage: ein Lkw mit 40 km/h kurz hinter der Gabelung, 100 m dahinter ein
  // Pkw mit 80. Er bleibt hinter ihm (alt: rot – hinter der Gabelung trägt x den Versatz der Rampe, der mit jedem
  // Meter wächst: Für den Blick voraus fuhren die beiden auf verschiedenen Spuren, und der Pkw fuhr durch den Lkw).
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
    // Gegenprobe: ohne das Wissen um den Versatz (rx) fährt der Pkw durch den Lkw, und der Beobachter zählt es
    if (F) {
      class OhneRampe extends LaborVerkehr {
        towardsEnd(R, c) {
          super.towardsEnd(R, c);
          c.rx = 0;
        }
      }
      const g = rampe(OhneRampe);
      ok(g.eng < 0 && g.ineinander > 0, `Gegenprobe (Rampe ohne ihren Versatz): Der Pkw blieb ${f1(g.eng)} m hinter dem Lkw, ineinander ${g.ineinander}-mal – die Prüfung oben sieht das Durchfahren nicht`);
    }
  }
  // nichts fährt sich fest
  for (const [name, r] of alle) ok(r.stehMax <= GRENZEN.stehen, `${name}: Ein Wagen stand ${f1(r.stehMax, 0)} s am Stück (Grenze ${GRENZEN.stehen} s)`);
  // auch nicht hinter Mini Adam, wo er sonst nie steht: ganz links kommen alle rechts an ihm vorbei (vor dem Zweiten
  // Blick: rot), und es rumst nicht
  {
    const r = erg.links;
    ok(r.stehMax <= GRENZEN.stehenLinks, `Mini Adam steht ganz links: Hinter ihm stand einer ${f1(r.stehMax, 0)} s am Stück (Grenze ${GRENZEN.stehenLinks} s)`);
    ok(r.roh.rempler === 0 && r.roh.ruecksetzerSpieler === 0, `Mini Adam steht ganz links: ${r.roh.rempler} Rempler, ${r.roh.ruecksetzerSpieler}-mal wurde ein Wagen hinter ihm zurückgesetzt`);
  }
  // und quer über den beiden rechten Spuren löst sich die Schlange auf: Wer vorn steht, blinkt, die Spur daneben
  // lässt ihn hinein, die Lkw dürfen um ihn herum (vor dem Zweiten Blick: rot)
  {
    const r = erg.quer;
    ok(r.stehMax <= GRENZEN.stehenQuer, `Mini Adam steht quer über zwei Spuren: Hinter ihm stand einer ${f1(r.stehMax, 0)} s am Stück (Grenze ${GRENZEN.stehenQuer} s)`);
    ok(r.roh.rempler === 0 && r.roh.ruecksetzerSpieler === 0, `Mini Adam steht quer über zwei Spuren: ${r.roh.rempler} Rempler, ${r.roh.ruecksetzerSpieler}-mal wurde ein Wagen hinter ihm zurückgesetzt`);
    // Gegenproben: eine der beiden Regeln ausgeschaltet – dann steht einer bis zum Ende des Laufs. (Die übrigen Regeln
    // dieser Lage – der Wunsch bleibt, Vortritt, die Spur daneben richtig bewerten – haben ihre gebaute Lage in Teil 4.)
    if (F) {
      const OHNE = {
        'Lkw dürfen nie nach links': class extends LaborVerkehr {
          linkeste(R, c) {
            return c.truck ? 2 : 0;
          }
        },
        'niemand sieht, dass die Spur daneben auch zu ist': class extends LaborVerkehr {
          auchZu() {
            return false;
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
  // hinter einem Bummler ganz links hängt niemand lange: Wer schneller will, fährt rechts an Mini Adam vorbei (vor dem
  // Zweiten Blick: rot)
  {
    const z = erg.bummelt.z;
    const laengstens = Math.max(...z.map((q) => q.haengt));
    zeige(`Bummler ganz links: ${summe(z, (q) => q.haenger)} Wagen hingen hinter ihm, längstens ${f1(laengstens)} s; rechts an ihm vorbei ${f1(erg.bummelt.rechtsAmSpieler ?? NaN, 0)}/h`);
    ok(laengstens <= GRENZEN.bummelt, `Mini Adam bummelt ganz links: Hinter ihm hing einer ${f1(laengstens)} s (Grenze ${GRENZEN.bummelt} s)`);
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
    ok(v >= GRENZEN.schnelle, `Wer 160 km/h und mehr fahren möchte, fährt im Mittel nur ${f1(v)} km/h (Grenze ${GRENZEN.schnelle})`);
  }
  // links ist schneller als rechts: jede Spur im Mittel deutlich schneller als die rechts daneben (alt: rot – die
  // beiden linken Spuren fuhren gleich schnell)
  {
    const v = erg.tempomat.spurKmh;
    const stufen = [v[0] - v[1], v[1] - v[2], v[2] - v[3]];
    zeige(`Spuren: jede um ${stufen.map((x) => f1(x)).join(' / ')} km/h schneller als die rechts daneben`);
    ok(Math.min(...stufen) >= GRENZEN.spuren, `Spuren nicht nach Tempo gestuft: ${v.slice(0, 4).map((x) => f1(x, 0)).join(' / ')} km/h (jede soll mindestens ${GRENZEN.spuren} km/h schneller sein als die rechts daneben)`);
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
    ok(n <= t * (1 - GRENZEN.regen), `Regen: Die Schnellen fahren ${f1(n)} km/h, trocken ${f1(t)} km/h`);
    ok(amWunsch(erg.regen) <= GRENZEN.regenWunsch, `Regen: Ein Pkw fuhr ${f1(100 * amWunsch(erg.regen))} % seines Wunschtempos (Grenze ${100 * GRENZEN.regenWunsch} %)`);
  }
  // Wohnmobile rasen nicht (alt: rot)
  {
    const v = Math.max(...alle.map(([, r]) => Math.max(...r.z.map((q) => q.wohnmobil))));
    zeige(`schnellstes Wohnmobil ${f1(v)} km/h`);
    ok(v <= GRENZEN.wohnmobil, `Ein Wohnmobil fuhr ${f1(v)} km/h (Grenze ${GRENZEN.wohnmobil})`);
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
    ok(u.wechsel >= 20 && ru >= GRENZEN.lebhaft * ra, `Unachtsame wechseln in Mini Adams Nähe ${f1(ru, 2)}-mal je Minute, Achtsame ${f1(ra, 2)}-mal (${u.wechsel} und ${a.wechsel} Wechsel)`);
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
  trip.setTarget(findPlace('Fulda'));
  const G = new Gegenverkehr(null, { rnd: mulberry32(5), make });
  const P = { s: trip.s, x: trip.x, speed: 0, len: 4.7, w: 1.92 };
  // bis zur ersten Landstraße mit 420 m Gegenspur voraus
  let da = false;
  for (let i = 0; i < 30 * 60 * 30 && !da; i++) {
    const prof = trip.profile();
    P.speed = prof.limit > 0 ? prof.limit / 3.6 : 130 / 3.6;
    P.s += P.speed / 30;
    P.x = autoTarget(trip);
    trip.update(P.s, P.x);
    da = twoWay(trip.section) === 'land' && G.clearPath(trip.cur, P.s, P.s + 420);
  }
  ok(da, 'keine Landstraße mit 420 m Gegenspur gefunden');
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
    const lageA = (Klasse) => {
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
    const A0 = lageA(OhneWarten);
    ok(A0.nach > 5 && A0.luecke < 5 && A0.rempler >= 2, `Gegenprobe Lage A: Ohne das Warten rollt er nicht nach (${f1(A0.nach, 2)} m, danach ${f1(A0.luecke)} m Platz, ${A0.rempler} Rempler) – die Lage oben prüft nichts`);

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

  // Die Vorschau für die Kamera (querIn: Wo steht der Wagen in einer und in zwei Sekunden quer?) stimmt auch, wenn ein
  // Wagen im Kriechen hinüberzieht (mit 5 km/h kommt er nur halb so schnell zur Seite, wie die Uhr seines Wechsels
  // sagt) oder mitten im Wechsel wartet. Gegenprobe: die Rechnung nach der Uhr des Wechsels (so rechnete die Kamera
  // bis zum Zweiten Blick) liegt daneben – im Warten um fast eine ganze Spur. Beide Lagen sind gebaut, mit festen
  // Zeiten: Was ein Wagen unterwegs neu entscheidet (anhalten vor dem, an dem er noch nicht vorbei ist; losrollen,
  // sobald er frei ist), weiß keine Vorschau – rangiert einer von selbst aus dem Stand hinaus, lag sie in der Messung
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

  // Vortritt in der Schlange: Mini Adam steht auf der rechten Spur, dahinter ein Lkw, dahinter ein Pkw. Der Lkw
  // rangiert zuerst hinaus, der Pkw wartet, bis er drüben ist. Gegenprobe: ohne Vortritt drängt sich der Pkw vorbei
  // (er ist der Flinkere), und der Lkw kommt erst nach ihm weg.
  {
    const schlange = (Verkehr) => {
      const P = adam(0, 3, 0);
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(-16, 3, 0, { kind: 'lkw', wunsch: 85 });
      const pkw = B.auto(-30, 3, 0, { wunsch: 130 });
      // (der Lkw hat sich schon umgesehen und blinkt, wenn der Pkw hinter ihm zum ersten Mal schaut: Der erste Blick
      // eines Wagens kommt nach 0,5 bis 2,5 s. Schaut der Pkw zufällig vor ihm, gibt es noch keinen Blinker, dem er den
      // Vortritt lassen könnte, und er zieht zuerst hinaus – so in einer von zwölf Verschiebungen der Rüttel-Probe.)
      pkw.decideIn = 3;
      let tLkw = Infinity;
      let tPkw = Infinity;
      let draengt = false;
      B.spiele(90, (t) => {
        if (tLkw === Infinity && lkw.lane === 2 && !lkw.change) tLkw = t;
        if (tPkw === Infinity && pkw.lane === 2 && !pkw.change) tPkw = t;
        if (tLkw === Infinity && pkw.change && pkw.change.to === 2 && pkw.change.t >= pkw.change.delay) draengt = true;
        return tLkw === Infinity || tPkw === Infinity;
      });
      return { tLkw, tPkw, draengt };
    };
    class OhneVortritt extends LaborVerkehr {
      vortritt() {
        return null;
      }
    }
    const r = schlange(LaborVerkehr);
    const g = schlange(OhneVortritt);
    zeige(`Schlange hinter Mini Adam: Lkw nach ${f1(r.tLkw)} s drüben, Pkw nach ${f1(r.tPkw)} s (ohne Vortritt: Lkw ${f1(g.tLkw)} s, Pkw ${f1(g.tPkw)} s)`);
    ok(!r.draengt && r.tLkw < r.tPkw && r.tPkw < 90, `Vortritt in der Schlange: Der Lkw vorn war nach ${f1(r.tLkw)} s drüben, der Pkw hinter ihm nach ${f1(r.tPkw)} s${r.draengt ? ' – und zog schon hinaus, als der Lkw noch nicht drüben war' : ''}`);
    ok(g.draengt && g.tPkw < g.tLkw, `Vortritt, Gegenprobe (ohne die Regel): Der Pkw drängte sich nicht vor (Lkw ${f1(g.tLkw)} s, Pkw ${f1(g.tPkw)} s)`);
  }

  // Der Weg um ein Hindernis, das zwei Spuren versperrt: Mini Adam steht quer über den beiden rechten Spuren, vorn auf
  // der linken von beiden steht ein Lkw. Er blinkt nach links (nie nach rechts: Dort steht dasselbe Hindernis),
  // rangiert über die Spur daneben um ihn herum und ist binnen einer halben Minute vorbei. Zwei Gegenproben: Bleiben
  // Lkw ohne Ausnahme auf den rechten Spuren, steht er für immer (vor dem Zweiten Blick: rot); bewertet er die Spur
  // daneben ohne den Platz zum Ausscheren, blinkt er nach rechts und zieht dorthin, wo es auch nicht weitergeht.
  {
    const herum = (Verkehr) => {
      const P = adam(0, 2.5, 0);
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(-18, 2, 0, { kind: 'lkw', wunsch: 85 });
      let rechts = 0;
      let vorbei = Infinity;
      B.spiele(60, (t) => {
        if (lkw.s > P.s + 12) {
          vorbei = t;
          return false;
        }
        if (lkw.blink > 0 || lkw.will === 3 || (lkw.change && lkw.change.to === 3)) rechts += DT;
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
    const g1 = herum(LkwNieLinks);
    const g2 = herum(WertOhneAusscheren);
    zeige(`Lkw vor quer stehendem Mini Adam: nach ${f1(r.vorbei)} s vorbei, ${f1(r.rechts)} s nach rechts geblinkt (Lkw nie links: ${f1(g1.vorbei)} s; Wert ohne Ausscheren: ${f1(g2.rechts)} s rechts geblinkt, vorbei nach ${f1(g2.vorbei)} s)`);
    // (gemessen 13,7 s: gut 2 s stehen, 1,5 s blinken, dann rangieren – eine halbe Minute ist das Doppelte)
    ok(r.vorbei < 30 && r.rechts === 0, `Hindernis über zwei Spuren: Der Lkw davor war nach ${f1(r.vorbei)} s vorbei und blinkte ${f1(r.rechts)} s nach rechts`);
    ok(g1.vorbei === Infinity, `Hindernis über zwei Spuren, Gegenprobe (Lkw nie links): Der Lkw kam trotzdem vorbei (${f1(g1.vorbei)} s)`);
    ok(g2.rechts > 1, `Hindernis über zwei Spuren, Gegenprobe (Spur daneben ohne den Platz zum Ausscheren bewertet): nur ${f1(g2.rechts)} s nach rechts geblinkt`);
  }

  // Der Wunsch bleibt: Derselbe Lkw vor dem quer stehenden Mini Adam, aber links zieht eine Kette vorbei (11 Wagen mit
  // 30 km/h, alle 20 m). Er blinkt ohne Unterbrechung, bis er hinüberzieht – wer ihn hineinlassen soll, sieht den
  // Blinker auch in dem Augenblick, in dem gerade einer neben ihm ist. Gegenprobe: Hält der Wunsch nur einen Blick
  // lang, geht der Blinker mit jedem Vorbeifahrenden aus (im Labor stand die Schlange damit 225 bis 481 s statt gut 100).
  {
    const blinkt = (Verkehr) => {
      const P = adam(0, 2.5, 0);
      const B = buehne({ Verkehr, spieler: P });
      const lkw = B.auto(-18, 2, 0, { kind: 'lkw', wunsch: 85 });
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
  // 20 m – Achtsame ließen ihn hinein). Nach fünf Sekunden Warten zieht er zurück (AUS.warten), aber nur so weit,
  // dass zwischen beiden noch Luft bleibt, und ist vorbei, sobald die Kette durch ist. Gegenprobe: Zieht er blind
  // zurück (wie bis zum 17.12.2026), streift er Mini Adams Heck – so geschehen im Labor (Lage „quer“).
  // Und die Vorschau für die Kamera (querIn) weiß, dass er dabei stehen bleibt: Solange er zurückzieht, sagt sie
  // seinen Stand zwei Sekunden später voraus. Gegenprobe: Ohne das Maß, wie weit er zurückkann (change.bis), sähe sie
  // ihn weiter zurückrollen – eine halbe Wagenbreite daneben. (Vorhersagen über den Augenblick hinweg, in dem er
  // sich neu entscheidet, zählen nicht: Den kennt keine Vorschau.)
  {
    const zieht = (Verkehr) => {
      const P = adam(0, 2.5, 0);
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
      let luft = Infinity;
      let rempler = 0;
      let zurueck = 0;
      let vorbei = Infinity;
      const sagen = [];
      B.spiele(150, (t, ev) => {
        const ch = lkw.change;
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
      return { luft, rempler, zurueck, vorbei, n: fertig.length, neu: daneben('neu'), ohne: daneben('ohne') };
    };
    class ZiehtBlindZurueck extends LaborVerkehr {
      zurueckBis() {
        return 0;
      }
    }
    const r = zieht(LaborVerkehr);
    const g = zieht(ZiehtBlindZurueck);
    zeige(`Lkw neben Mini Adams Heck zieht zurück: ${f1(r.zurueck)} s lang, engste Luft zur Seite ${f1(r.luft, 2)} m, ${r.rempler} Rempler, nach ${f1(r.vorbei)} s vorbei (blind zurück: ${f1(g.luft, 2)} m, ${g.rempler} Bilder mit Rempler); Vorschau dabei ${f1(r.neu, 2)} m daneben (ohne das Maß ${f1(r.ohne, 2)} m, ${r.n} Vorhersagen)`);
    // (0,2 m: AUS.luft in traffic.js sind 0,25 m – so viel hält er auch beim Vorbeiziehen; die Kette braucht eine
    // halbe Minute, eine ganze danach ist er lange vorbei)
    ok(r.zurueck > 1 && r.luft >= 0.2 && r.rempler === 0 && r.vorbei < 120, `Zurückziehen neben Mini Adam: ${f1(r.zurueck)} s zurückgezogen, engste Luft ${f1(r.luft, 2)} m, ${r.rempler} Rempler, vorbei nach ${f1(r.vorbei)} s`);
    ok(g.luft < 0 && g.rempler > 0, `Zurückziehen neben Mini Adam, Gegenprobe (zieht blind zurück): engste Luft ${f1(g.luft, 2)} m, ${g.rempler} Rempler – die Lage führt ihn nicht an Mini Adams Heck`);
    // (eine Handbreit: 0,15 m, wie bei der Vorschau im Kriechen und Warten)
    ok(r.n >= 8 && r.neu < 0.15, `Vorschau für die Kamera beim Zurückziehen: ${f1(r.neu, 2)} m daneben (${r.n} Vorhersagen)`);
    ok(r.ohne > 0.3, `Vorschau beim Zurückziehen, Gegenprobe (ohne das Maß, wie weit er zurückkann): nur ${f1(r.ohne, 2)} m daneben – die Lage unterscheidet die beiden Rechnungen nicht`);
  }

  // Ausscheren in einem Zug: Ein Wagen rollt hinter dem stehenden Mini Adam aus, bleibt mit seinem Abstand stehen und
  // zieht dann auf die freie Spur daneben – mit dem längsten Wechsel, den sich einer vornimmt (Lkw 5,5 s, Pkw 3,6 s).
  // Im Kriechen kommt er nur so weit zur Seite, wie er vorankommt; für diesen Wechsel reicht der Platz vor ihm nicht.
  // Also lenkt er schärfer ein (einlenken) und ist vorbei, ohne noch einmal anzuhalten. Gegenprobe: Bleibt er bei
  // seinem Vorhaben (wie bis zum 17.12.2026), rollt er bis vor Mini Adams Heck, bleibt schräg stehen und rangiert den
  // Rest – so standen im Labor hinter dem stehenden Mini Adam fast alle Lkw.
  {
    const schert = (Verkehr, kind, dauer) => {
      const P = adam(0, 2, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-80, 2, 40, { kind, wunsch: 100, bleibt: true });
      B.spiele(40);
      const stand = c.speed < 0.05;
      B.wechsle(c, 1, { blinken: 0.5, dauer });
      const t0 = B.t;
      let rollte = false;
      let haelt = 0;
      let rempler = 0;
      let luft = Infinity;
      let vorbei = Infinity;
      B.spiele(60, (t, ev) => {
        // (steht: langsamer als 0,3 m/s, wie im Verkehr)
        if (c.speed >= 0.3) rollte = true;
        else if (rollte) haelt += DT;
        for (const e of ev) if (e.type === 'crash') rempler++;
        if (Math.abs(c.s - P.s) < (c.len + P.len) / 2) luft = Math.min(luft, Math.abs(c.x - P.x) - (c.w + P.w) / 2);
        if (c.s - c.len / 2 > P.s + P.len / 2) {
          vorbei = t - t0;
          return false;
        }
      });
      return { stand, haelt, rempler, luft, vorbei };
    };
    class LenktNichtEin extends LaborVerkehr {
      einlenken() {}
    }
    for (const [wer, kind, dauer] of [
      ['Lkw', 'lkw', 5.5],
      ['Pkw', 'kompakt', 3.6],
    ]) {
      const r = schert(LaborVerkehr, kind, dauer);
      const g = schert(LenktNichtEin, kind, dauer);
      zeige(`${wer} schert hinter dem stehenden Mini Adam aus: vorbei nach ${f1(r.vorbei)} s, dabei ${f1(r.haelt)} s gestanden, ${f1(r.luft, 2)} m Luft zur Seite (ohne Einlenken: ${f1(g.vorbei)} s, ${f1(g.haelt)} s gestanden)`);
      // (0,2 m: AUS.luft in traffic.js sind 0,25 m)
      ok(r.stand && r.haelt === 0 && r.rempler === 0 && r.luft >= 0.2 && r.vorbei < g.vorbei, `Ausscheren in einem Zug (${wer}): ${r.stand ? '' : 'stand vorher nicht, '}${f1(r.haelt)} s noch einmal gestanden, ${r.rempler} Rempler, ${f1(r.luft, 2)} m Luft, vorbei nach ${f1(r.vorbei)} s (ohne Einlenken ${f1(g.vorbei)} s)`);
      // (wer stehen bleibt, rangiert erst nach AUS.stand = 2 s)
      ok(g.haelt > 2, `Ausscheren in einem Zug (${wer}), Gegenprobe (lenkt nicht schärfer ein): nur ${f1(g.haelt)} s gestanden – dem Wechsel fehlt in dieser Lage kein Platz`);
    }
  }

  // --- Was die Zweite Durchsicht fand ------------------------------------------------------------------------------
  // Eine zweite unabhängige Durchsicht am 17.12.2026 und der Dauerlauf danach fanden Lagen, in denen die Regeln oben
  // nicht reichten. Jede ist hier nachgebaut; ihre Gegenprobe ist die Regel, wie sie bis dahin war (eine Unterklasse
  // mit dem alten Verhalten). Der Fund selbst steht in traffic.js an der Regel.

  // Dicht hinter dem quer stehenden Mini Adam: Er steht über zwei Spuren, ein Wagen hält 0,4 bis 2,9 m hinter ihm (nach
  // Mini Adams Bremsung sind es oft zweieinhalb). Sein Weg führt über die Spur daneben, die Mini Adam auch versperrt,
  // auf die übernächste: zwei Wechsel, dann ist er vorbei, ohne ihn zu berühren. Zwei Gegenproben: Verlangt der Schritt
  // zur Seite auch zu Mini Adam die Lücke fürs Einscheren (3 m, FAHRER.luecke.stand), bleibt er für immer stehen; zählt
  // Mini Adam vor ihm schon als „neben ihm“, wenn er näher als 2 m ist, beginnt, wer so nah steht, den Wechsel immer
  // wieder und bricht ihn ab.
  {
    const weg = (Verkehr, kind, quer, spur, abstand) => {
      const P = adam(0, quer, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-50, spur, 0, { kind, wunsch: kind === 'lkw' ? 85 : 130 });
      c.s = P.s - (P.len + c.len) / 2 - abstand;
      let vorbei = Infinity;
      let luft = Infinity;
      let rempler = 0;
      let begonnen = 0;
      let hatte = false;
      B.spiele(90, (t, ev) => {
        for (const e of ev) if (e.type === 'crash') rempler++;
        if (c.change && !hatte) begonnen++;
        hatte = !!c.change;
        if (Math.abs(c.s - P.s) < (c.len + P.len) / 2) luft = Math.min(luft, Math.abs(c.x - P.x) - (c.w + P.w) / 2);
        if (c.s > P.s + (c.len + P.len) / 2 + 2) {
          vorbei = t;
          return false;
        }
      });
      return { vorbei, luft, rempler, begonnen };
    };
    class LueckeAuchZuIhm extends LaborVerkehr {
      selberVor() {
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
    for (const [kind, quer, spur] of [
      ['kompakt', 0.5, 0],
      ['lkw', 2.5, 3],
    ]) {
      for (const abstand of [0.4, 1.5, 2.4, 2.9]) lagen.push([kind, quer, spur, abstand]);
    }
    const r = lagen.map((l) => weg(LaborVerkehr, ...l));
    const g1 = lagen.map((l) => weg(LueckeAuchZuIhm, ...l));
    // (als „neben ihm“ zählte er, wenn er näher als 2 m war: die Lagen mit 0,4 und 1,5 m)
    const g2 = lagen.filter((l) => l[3] < 2).map((l) => weg(VorIhmIstNebenIhm, ...l));
    const spaet = Math.max(...r.map((o) => o.vorbei));
    const eng = Math.min(...r.map((o) => o.luft));
    const rempler = r.reduce((n, o) => n + o.rempler, 0);
    const oft = Math.max(...r.map((o) => o.begonnen));
    const durch = (g) => g.filter((o) => o.vorbei < Infinity).length;
    zeige(`dicht hinter dem quer stehenden Mini Adam (${lagen.length} Lagen): vorbei nach höchstens ${f1(spaet)} s, engste Luft zur Seite ${f1(eng, 2)} m, ${rempler} Rempler, höchstens ${oft} Wechsel begonnen (Lücke auch zu ihm verlangt: ${durch(g1)} kamen vorbei; vor ihm zählt als neben ihm, ${g2.length} Lagen: ${durch(g2)} kamen vorbei, ${Math.min(...g2.map((o) => o.begonnen))} bis ${Math.max(...g2.map((o) => o.begonnen))} Wechsel begonnen)`);
    // (gemessen: der Pkw nach 22 bis 24 s, der Lkw nach 40 bis 41 s – eine Minute ist das Anderthalbfache; 0,2 m:
    // AUS.luft in traffic.js sind 0,25 m; zwei Wechsel: auf die Spur daneben und auf die übernächste)
    ok(spaet < 60 && eng >= 0.2 && rempler === 0 && oft <= 2, `Dicht hinter dem quer stehenden Mini Adam: vorbei nach höchstens ${f1(spaet)} s, engste Luft ${f1(eng, 2)} m, ${rempler} Rempler, bis zu ${oft} Wechsel begonnen`);
    ok(durch(g1) === 0, `Dicht hinter dem quer stehenden Mini Adam, Gegenprobe (die Lücke fürs Einscheren auch zu ihm verlangt): ${durch(g1)} von ${lagen.length} kamen trotzdem vorbei`);
    // (zehn Anläufe in anderthalb Minuten: gemessen 63)
    ok(durch(g2) === 0 && g2.every((o) => o.begonnen >= 10), `Dicht hinter dem quer stehenden Mini Adam, Gegenprobe (Mini Adam vor ihm zählt als neben ihm): ${durch(g2)} von ${g2.length} kamen vorbei, ${Math.min(...g2.map((o) => o.begonnen))} Wechsel begonnen – die Lage lässt ihn nicht immer wieder ansetzen`);
  }

  // Neben dem quer stehenden Mini Adam: Er ist vor einem Wagen halb auf dessen Spur gezogen und hält; der Länge nach
  // stehen beide nebeneinander, ein bis zwei Handbreit Luft dazwischen. Der Wagen blinkt und wartet, bis Mini Adam
  // weiterfährt – einen Wechsel beginnt er nicht: Er zöge in ihn hinein. Gegenprobe: Gilt „hinter dem steht er
  // ohnehin“ (selberVor) auch für den, der der Länge nach neben ihm steht, beginnt er den Wechsel alle anderthalb
  // Sekunden neu und bricht ihn wieder ab – so fand es der Dauerlauf.
  {
    const neben = (Verkehr, quer, hinten) => {
      const P = adam(0, quer, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-50, 0, 0, { wunsch: 130 });
      c.s = P.s - hinten;
      let begonnen = 0;
      let hatte = false;
      let rempler = 0;
      let blinkt = 0;
      B.spiele(30, (t, ev) => {
        for (const e of ev) if (e.type === 'crash') rempler++;
        if (c.change && !hatte) begonnen++;
        hatte = !!c.change;
        if (c.blink) blinkt += DT;
      });
      return { begonnen, rempler, blinkt };
    };
    class AuchNebenIhm extends LaborVerkehr {
      // (2: AUS.stand in traffic.js – so lange steht einer, bevor er rangiert)
      selberVor(c, U) {
        return c.steht > 2 && !!U.vor && U.vor === c.vor;
      }
    }
    // (Mini Adam 0,55 und 0,6 Spuren von links: 0,16 und 0,34 m Luft zum Wagen auf der linken Spur; dessen Mitte 0,5
    // und 3,5 m hinter seiner)
    const lagen = [];
    for (const quer of [0.55, 0.6]) for (const hinten of [0.5, 3.5]) lagen.push([quer, hinten]);
    const r = lagen.map((l) => neben(LaborVerkehr, ...l));
    const g = lagen.map((l) => neben(AuchNebenIhm, ...l));
    const begonnen = r.reduce((n, o) => n + o.begonnen, 0);
    const rempler = r.reduce((n, o) => n + o.rempler, 0);
    const kurz = Math.min(...r.map((o) => o.blinkt));
    const selten = Math.min(...g.map((o) => o.begonnen));
    zeige(`neben dem quer stehenden Mini Adam (${lagen.length} Lagen, je 30 s): ${begonnen} Wechsel begonnen, ${rempler} Rempler, mindestens ${f1(kurz)} s geblinkt (gilt „hinter ihm“ auch neben ihm: mindestens ${selten} Wechsel begonnen)`);
    // (er blinkt, sobald er zwei Sekunden steht und sich umgesehen hat: 20 der 30 s sind es sicher, gemessen 27)
    ok(begonnen === 0 && rempler === 0 && kurz > 20, `Neben dem quer stehenden Mini Adam: ${begonnen} Wechsel begonnen, ${rempler} Rempler, mindestens ${f1(kurz)} s geblinkt`);
    // (alle anderthalb Sekunden einer: gemessen 19 bis 21 in 30 s)
    ok(selten >= 10, `Neben dem quer stehenden Mini Adam, Gegenprobe („hinter ihm“ gilt auch neben ihm): nur ${selten} Wechsel begonnen – die Lage verleitet ihn nicht`);
  }

  // Kein Hin und Her: Mini Adam steht quer über den beiden mittleren Spuren, außen ziehen links und rechts Ketten
  // vorbei (100 km/h, alle 45 m, gut eine Minute lang). Der Wagen hinter ihm nimmt den direkten Weg auf die Außenspur
  // neben sich – ein Wechsel, sobald ihn dort einer hineinlässt. Gegenprobe: Zählt auch der Umweg über die andere Spur,
  // die Mini Adam versperrt (umweg), zieht er hin und her: Der Schritt dorthin passt immer, dort steht ja niemand.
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
        if (zieht && !hatte) wechsel++;
        hatte = zieht;
        if (c.s > P.s + 10) {
          vorbei = t;
          return false;
        }
      });
      return { wechsel, vorbei, rempler };
    };
    class JederUmweg extends LaborVerkehr {
      umweg() {
        return true;
      }
    }
    // (einmal von der linken der beiden versperrten Spuren, einmal von der rechten)
    const r = [1, 2].map((start) => herum(LaborVerkehr, start));
    const g = [1, 2].map((start) => herum(JederUmweg, start));
    zeige(`hinter Mini Adam quer über den mittleren Spuren: ${r.map((o) => o.wechsel).join(' und ')} Wechsel, vorbei nach ${r.map((o) => f1(o.vorbei)).join(' und ')} s (jeder Umweg zählt: ${g.map((o) => o.wechsel).join(' und ')} Wechsel, ${g.map((o) => f1(o.vorbei)).join(' und ')} s)`);
    ok(r.every((o) => o.wechsel === 1 && o.vorbei < Infinity && o.rempler === 0), `Kein Hin und Her: ${r.map((o) => o.wechsel).join(' und ')} Wechsel hinter dem quer stehenden Mini Adam, vorbei nach ${r.map((o) => f1(o.vorbei)).join(' und ')} s, ${r.reduce((n, o) => n + o.rempler, 0)} Rempler`);
    // (hin, her und wieder hin sind drei; gemessen fünf bis sieben)
    ok(g.every((o) => o.wechsel >= 3), `Kein Hin und Her, Gegenprobe (jeder Umweg zählt): nur ${g.map((o) => o.wechsel).join(' und ')} Wechsel – die Lage verleitet nicht zum Pendeln`);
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

  // Wer auf einen neben sich wartet, schaut weiter nach ihm: Ein Unachtsamer rollt mit 2 m/s, hat drei Zehntel des
  // Wegs nach links hinter sich, und links zieht eine dichte Kette vorbei (15 bis 25 km/h). Er wartet – und wird dabei
  // schneller als Schritttempo (AUS.kriech, 3 m/s). Er bleibt trotzdem, wo er ist, bis neben ihm frei ist oder er nach
  // fünf Sekunden zurückzieht. Gegenprobe: Vergisst er den Nachbarn, sobald er 3 m/s erreicht (so war es: Wer nicht
  // kriecht und unachtsam ist, schaut nicht), schiebt er sich in die Kette.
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
      B.spiele(40, () => {
        const ch = a.change;
        if (ch && ch.wartet) {
          gewartet += DT;
          schnell = Math.max(schnell, a.speed);
        }
        for (const o of kette) {
          if (Math.abs(a.s - o.s) >= (a.len + o.len) / 2) continue;
          const quer = Math.abs(a.x - o.x) - (a.w + o.w) / 2;
          luft = Math.min(luft, quer);
          if (quer < 0) ineinander++;
        }
      });
      return { luft, ineinander, gewartet, schnell };
    };
    class VergisstDenNachbarn extends LaborVerkehr {
      // (3: AUS.kriech in traffic.js)
      wechseln(R, c, dt) {
        if (c.speed >= 3) c.change.wartet = false;
        super.wechseln(R, c, dt);
      }
    }
    const lagen = [
      [15, 10],
      [20, 12],
      [25, 14],
    ];
    const r = lagen.map((l) => schiebt(LaborVerkehr, ...l));
    const g = lagen.map((l) => schiebt(VergisstDenNachbarn, ...l));
    zeige(`Unachtsamer wartet mitten im Wechsel neben einer Kette: ${r.map((o) => f1(o.gewartet)).join(', ')} s gewartet, dabei bis ${r.map((o) => f1(o.schnell)).join(', ')} m/s schnell, engste Luft zur Seite ${r.map((o) => f1(o.luft, 2)).join(', ')} m (vergisst er den Nachbarn: ${g.map((o) => f1(o.luft, 2)).join(', ')} m, ${g.map((o) => o.ineinander).join(', ')} Bilder ineinander)`);
    // (0,2 m: AUS.luft in traffic.js sind 0,25 m; schneller als 3 m/s, AUS.kriech: Erst dann unterscheidet die Lage)
    ok(r.every((o) => o.schnell > 3 && o.luft >= 0.2 && o.ineinander === 0), `Wer wartet, schaut weiter: engste Luft zur Seite ${r.map((o) => f1(o.luft, 2)).join(', ')} m, ${r.map((o) => o.ineinander).join(', ')} Bilder ineinander (beim Warten bis ${r.map((o) => f1(o.schnell)).join(', ')} m/s schnell)`);
    ok(g.every((o) => o.luft < 0.2), `Wer wartet, schaut weiter, Gegenprobe (vergisst den Nachbarn ab 3 m/s): engste Luft zur Seite ${g.map((o) => f1(o.luft, 2)).join(', ')} m – die Lage schiebt ihn nicht hinein`);
  }

  // Hinter dem stehenden Mini Adam zieht ein Unachtsamer im Kriechen (1,1 m/s) auf die Spur daneben; auf der kommt
  // einer von hinten, der nicht mehr an ihm vorbeikann.
  // Zuerst: Er ist schon halb drüben (der Bug anderthalb Meter hinter Mini Adams Heck). Auf den, der hinter ihm
  // bremsen muss, wartet er nicht – er zieht hinaus und ist nach drei Sekunden an Mini Adam vorbei. Gegenprobe: Wartet
  // er auf jeden, der dicht hinter ihm auf der neuen Spur ist (nebenan ohne imWeg), bleibt er mitten in der Spur vor
  // ihm stehen, und der Hintere steht mit.
  // Dann: Er steht mit dem Bug dicht hinter Mini Adams Heck (0,4 m) und ragt erst knapp in die Spur daneben. Dem
  // Hinteren reicht die Bremse nicht; er bleibt hinter ihm (das Netz, auffahren), und der Vordere rangiert hinaus.
  // Gegenprobe: Griff das Netz erst bei 0,2 m Überdeckung zur Seite, rutschte der Hintere neben sein Heck – der eine
  // wartet auf den neben sich, der andere auf den vor sich, und beide stehen ineinander verhakt, bis Mini Adam fährt.
  {
    const hinaus = (Verkehr, bug, k, v, d0) => {
      const P = adam(0, 1, 0);
      const B = buehne({ Verkehr, spieler: P });
      const c = B.auto(-30, 1, 1.1 / KMH, { wunsch: 120, fahrer: { careless: true } });
      c.s = P.s - (c.len + P.len) / 2 - bug;
      const o = B.auto(-100, 0, v / KMH, { bleibt: true });
      o.s = c.s - (c.len + o.len) / 2 - d0;
      B.wechsle(c, 0, { blinken: 0, k });
      let wartetAufIhn = 0;
      let verhakt = 0;
      let steht = 0;
      let vorbei = Infinity;
      let rempler = 0;
      B.spiele(40, (t, ev) => {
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
      const r2 = knapp.map(([v, d0]) => hinaus(LaborVerkehr, 0.4, 0.47, v, d0));
      const g2 = knapp.map(([v, d0]) => hinaus(NetzErstBeiUeberdeckung, 0.4, 0.47, v, d0));
      zeige(`knapp hinausgeragt vor einem, dem die Bremse nicht reicht: ${r2.map((o) => f1(o.verhakt)).join(', ')} s verhakt, an Mini Adam vorbei nach ${r2.map((o) => f1(o.vorbei)).join(', ')} s (Netz erst bei Überdeckung: ${g2.map((o) => f1(o.verhakt)).join(', ')} s verhakt, vorbei nach ${g2.map((o) => f1(o.vorbei)).join(', ')} s)`);
      // (gemessen 6,3 s; eine Viertelminute ist gut das Doppelte)
      ok(r2.every((o) => o.verhakt === 0 && o.rempler === 0 && o.vorbei < 15), `Niemand verhakt sich hinter dem stehenden Mini Adam: ${r2.map((o) => f1(o.verhakt)).join(', ')} s verhakt, vorbei nach ${r2.map((o) => f1(o.vorbei)).join(', ')} s, ${r2.reduce((n, o) => n + o.rempler, 0)} Rempler`);
      // (die Lage läuft 40 s; verhakt bleiben sie bis zu ihrem Ende, gemessen 37,7 bis 38,6 s)
      ok(g2.every((o) => o.verhakt > 30 && o.vorbei === Infinity), `Niemand verhakt sich, Gegenprobe (Netz erst bei Überdeckung zur Seite): ${g2.map((o) => f1(o.verhakt)).join(', ')} s verhakt, vorbei nach ${g2.map((o) => f1(o.vorbei)).join(', ')} s – die Lage verhakt die beiden nicht`);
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
    const paar = (Verkehr, { kind = 'kompakt', kmh, hKmh, hUnachtsam = false }) => {
      const B = buehne({ Verkehr });
      const c = B.auto(0, 3, kmh, { kind, bleibt: true, fahrer: { careless: true } });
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
      const lagen = [
        ['Lkw mit 23 km/h vor Pkw mit 115', { kind: 'lkw', kmh: 23, hKmh: 115 }],
        ['Pkw mit 90 vor Unachtsamem mit 160', { kmh: 90, hKmh: 160, hUnachtsam: true }],
        ['Pkw im Kriechen (5 km/h) vor Unachtsamem mit 90', { kmh: 5, hKmh: 90, hUnachtsam: true }],
        ['stehender Pkw vor Unachtsamem mit 100', { kmh: 0, hKmh: 100, hUnachtsam: true }],
        ['Pkw im Kriechen vor Pkw mit 200', { kmh: 5, hKmh: 200 }],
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
  // Zuerst: Mini Adam steht quer über den beiden linken Spuren. Hinter ihm steht einer, dahinter A, der nach rechts
  // hinausrangiert (er kann erst vor, wenn er seitlich an seinem Vordermann vorbei ist), und 20 m hinter A einer, der
  // nur hinüber möchte. Auf der Spur daneben kommt F mit 100 bis 130 km/h – so weit weg, dass A beim Schulterblick mit
  // ihm rechnen durfte (F braucht weniger als FAHRER.sicher mit der Nachsicht REGEL.blick, 5,33 m/s²). F bremst nie
  // stärker als das; und an der Grenze dessen, was der Schulterblick erlaubt, muss das Netz die beiden nicht trennen.
  // Gegenprobe: Es zählt nur der Nächste, der herüber will, und nur bis 80 m (so war es: Der Wartende verdeckte den,
  // der dahinter schon hinauszog) – F merkt es erst, wenn A ihm im Weg ist, bremst mit allem, und an der Grenze hält
  // ihn das Netz.
  // Dann: Mini Adam steht quer über den beiden mittleren Spuren. A steht hinter ihm und zieht nach links hinaus,
  // während F von hinten auf derselben Spur schon dorthin wechselt. F bremst hinter A wie hinter jedem, der zu ihm
  // herüberzieht. Gegenprobe: Wer selbst wechselt, sieht auf seiner alten Spur nur einen, an dem er vorbeizieht – F
  // gibt Gas, bis A vor ihm ist, und das Netz muss sie trennen.
  // (Der Unachtsame merkt von alldem weiter nichts, bis der andere vor ihm ist: Das bleibt die Gefahr im Spiel.)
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
    // Was F erlebt, bis A drüben und weg ist: wie oft das Netz ihn hielt (er verliert in einem Bild mehr, als die
    // Bremse hergibt) und um wie viel, seine härteste Bremsung, und ob er hinter A blieb.
    const folge = (B, F, A, sek, jeBild) => {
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
      return { netz, ruck, hart, hinter, drueben: !A.change };
    };
    const verdeckt = (Verkehr, kmh, d0) => {
      const B = buehne({ Verkehr, spieler: adam(0, 0.5, 0) });
      const steht = B.auto(-10.3, 1, 0, { wunsch: 120, bleibt: true });
      const A = B.auto(steht.s - steht.len - 0.9, 1, 0, { wunsch: 120, bleibt: true });
      A.steht = 5;
      const moechte = B.auto(A.s - 20, 1, 0, { wunsch: 120, bleibt: true });
      const F = B.auto(A.s - d0, 2, kmh, { bleibt: true });
      B.wechsle(A, 2, { blinken: 0, k: 0.22 });
      // (er möchte nur hinüber: will – auf der Bühne entscheidet er nicht selbst)
      return folge(B, F, A, 40, () => {
        moechte.will = 2;
      });
    };
    const selbst = (Verkehr, kmh, d0) => {
      const B = buehne({ Verkehr, spieler: adam(0, 1.5, 0) });
      const A = B.auto(-10.2, 1, 0, { wunsch: 130, fahrer: { careless: true }, bleibt: true });
      A.steht = 8;
      const F = B.auto(A.s - d0, 1, kmh, { wunsch: 140, bleibt: true });
      B.wechsle(F, 0, { blinken: 0, dauer: 2.75 });
      let los = false;
      return folge(B, F, A, 25, (t) => {
        if (los || t < 0.3) return;
        los = true;
        B.wechsle(A, 0, { blinken: 0.3, dauer: 3.07, fest: true });
      });
    };
    // (0,75: REGEL.blick in traffic.js – damit rechnet der Schulterblick dessen, der hinauszieht)
    const BEQUEM = FAHRER.sicher / 0.75 + 0.01;
    const zeile = (l) => l.map((o) => `${f1(o.hart)} m/s²${o.netz ? `, Netz ${f1(o.ruck)} m/s` : ''}`).join(' | ');
    // (Tempo von F in km/h und sein Abstand zu A am Anfang in m. Mit Platz: F bräuchte 3,7 bis 4,0 m/s²; an der
    // Grenze: 4,7 bis 5,1 – mehr als 5,33 erlaubt der Schulterblick nicht)
    const platz = [
      [100, 110],
      [115, 140],
      [130, 170],
    ];
    const grenze = [
      [100, 90],
      [115, 110],
      [130, 134],
    ];
    const r = platz.map((l) => verdeckt(LaborVerkehr, ...l));
    const g = platz.map((l) => verdeckt(SiehtNurDenNaechsten, ...l));
    const r2 = grenze.map((l) => verdeckt(LaborVerkehr, ...l));
    const g2 = grenze.map((l) => verdeckt(SiehtNurDenNaechsten, ...l));
    zeige(`F hinter einem, der hinausrangiert (davor einer, der nur hinüber möchte): mit Platz ${zeile(r)}; an der Grenze ${zeile(r2)} (sieht nur den Nächsten bis 80 m: ${zeile(g)}; an der Grenze ${zeile(g2)})`);
    ok(r.every((o) => o.netz === 0 && o.hart >= -BEQUEM && o.hinter && o.drueben), `Wer herüberzieht, wird gesehen: F bremst ${zeile(r)} (höchstens ${f1(BEQUEM, 2)} m/s², ohne Netz, hinter A: ${r.map((o) => o.hinter && o.drueben).join(', ')})`);
    // (9,5: FAHRER.bNot, „mit allem“; gemessen -9,50 in allen drei Lagen)
    ok(g.every((o) => o.hart < -9), `Wer herüberzieht, wird gesehen, Gegenprobe (nur der Nächste bis 80 m): F bremst ${zeile(g)} – die Lage verlangt nicht alles von der Bremse`);
    ok(r2.every((o) => o.netz === 0 && o.hinter && o.drueben), `Wer herüberzieht, wird gesehen, an der Grenze des Schulterblicks: ${zeile(r2)} – das Netz musste die beiden trennen`);
    // (gemessen hält das Netz ihn mit 16,9 bis 17,9 m/s Unterschied)
    ok(g2.every((o) => o.netz > 0), `Wer herüberzieht, wird gesehen, an der Grenze, Gegenprobe (nur der Nächste bis 80 m): ${zeile(g2)} – das Netz griff nicht in jeder Lage ein`);
    // (Tempo von F und sein Abstand zu A; A zieht 0,3 s nach F los)
    const beide = [
      [67, 70],
      [73, 76],
      [80, 82],
      [90, 88],
    ];
    const r3 = beide.map((l) => selbst(LaborVerkehr, ...l));
    const g3 = beide.map((l) => selbst(SiehtNurDenNaechsten, ...l));
    zeige(`F wechselt selbst, sein Vordermann zieht auf dieselbe Spur hinaus: ${zeile(r3)} (sieht ihn auf der alten Spur nicht kommen: ${zeile(g3)})`);
    ok(r3.every((o) => o.netz === 0 && o.hart >= -BEQUEM && o.hinter && o.drueben), `Wer selbst wechselt, sieht den Vordermann kommen: F bremst ${zeile(r3)} (höchstens ${f1(BEQUEM, 2)} m/s², ohne Netz, hinter A: ${r3.map((o) => o.hinter && o.drueben).join(', ')})`);
    // (gemessen hält das Netz ihn mit 9,4 bis 17,7 m/s Unterschied)
    ok(g3.every((o) => o.netz > 0), `Wer selbst wechselt, sieht den Vordermann kommen, Gegenprobe (sieht ihn nicht): ${zeile(g3)} – das Netz griff nicht in jeder Lage ein`);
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

console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen` : `alles in Ordnung (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
