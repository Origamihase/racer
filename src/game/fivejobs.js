// „You had 5 Jobs“ als echtes Format (Spielspaß-Audit G7, vom Eigentümer am 19.12.2026 in der Reihenfolge G1, G2, G4,
// G5, G7 freigegeben): fünf Aufgaben, drei davon aus den Spielen, die man selbst angehen muss (Baustelle, Lava,
// Kaugummiautomat, Zwischenstopp …), und der Chat wettet mit Kanalpunkten gegen Mini Adam. Die Frist ist der Stream
// (der Eigentümer, 19.12.2026: „Die 5 Jobs sollen innerhalb des selben Streams erledigt werden.“): Endet er, ist
// gescheitert, was offen ist, und die Wette geht an „Nein“.
//
// Belege (Wissensarchiv):
// - YouTube er_-avMUSic (Frankfurter Buchmesse, 01.11.2023) 0:07: „hier kommt die fünf Jobs, die ich während 90
//   Minuten absolvieren muss“; 9:13 „damit habe ich die letzte Challenge erfüllt bei Five Jobs“.
// - YouTube gnnqAqx1kZc (Gamescom, 29.08.2024) 2:50: „Schaffe ich diese fünf Aufgaben innerhalb von 90 Minuten,
//   Leute?“; 4:02–4:19: „Chat ist gegen mich … es sind nur die Leute am Meckern, die gegen mich gewettet haben in der
//   Kanalpunkte-Wette“; 5:09 „Das zählt, er hat bestätigt“.
// - YouTube 0V_p1Y-0-hQ (01.05.2024) 27:24: „Danke schön an alle, die Kanalpunkte auf mich gesetzt haben“.
// - YouTube nDh92KoOLdU (Erfurt, 06.04.2017) 1:18:48: Für seine „Adam-Bonuspunkte“ bekam Adam in der Schule „eine
//   schriftliche Missbilligung“ – im Spiel bekommt Mini Adam eine für jeden Rempler, solange die Jobs laufen.
import { folge } from '../zufall.js';

/**
 * aktiv: so viele der fünf kommen aus AKTIV_JOBS · ruf: so viele Sekunden nach dem Start ruft Mini Adam das Format aus ·
 * ja: so viel Prozent der Kanalpunkte stehen am Anfang auf „Ja“ (der Chat ist gegen ihn) · jaJob: so viele
 * Prozentpunkte mehr je erledigtem Job · missbilligung: frühestens so viele Sekunden nach der letzten kommt die nächste.
 */
export const FIVE_JOBS = { aktiv: 3, ruf: 40, ja: [30, 42], jaJob: [9, 14], missbilligung: 120 };

/** Was Mini Adam sagt (Stimme 'adam'), was am Rand steht und was der Chat schreibt. */
export const FIVE_JOBS_TEXT = {
  // (ruf, meckern: Adam sagte „Leute“; die Zuseher heißen im Spiel Partypeople: der Eigentümer, 22.12.2026)
  ruf: 'Five Jobs! Schaffe ich diese fünf Aufgaben in diesem Stream, Partypeople?',
  wette: '🎲 Kanalpunkte-Wette: Schafft Mini Adam alle 5 Jobs in diesem Stream?',
  // der Chat setzt gegen ihn (gnnqAqx1kZc 4:02: „Chat ist gegen mich“)
  gegen: ['Kanalpunkte auf Nein 😂', 'Alles auf Nein. Sorry Adam', 'Der Chat ist gegen dich 😂', 'Nein. Niemals alle fünf 😂'],
  fuer: ['Kanalpunkte auf Ja, ich glaub an dich', 'Alles auf Ja 💪', 'Ja! Five Jobs schafft er'],
  // „Chat, gilt?“ – „Das zählt, er hat bestätigt“ (gnnqAqx1kZc 4:36–5:09)
  gilt: ['Gilt das?', 'Zählt das überhaupt? 🤨', 'Chat, gilt?'],
  zaehlt: 'Das zählt!',
  meckern: 'Es sind nur die Partypeople am Meckern, die gegen mich gewettet haben.',
  missbilligung: '📝 Schriftliche Missbilligung: Rempler bei Five Jobs',
  geschafft: 'Danke schön an alle, die Kanalpunkte auf mich gesetzt haben!',
  jaGewinnt: '🎲 Kanalpunkte-Wette entschieden: Ja gewinnt!',
};

/**
 * Die Jobs, die man angehen muss: Sie geschehen nicht vom Nachfahren des Navis, sondern nur, wenn Mini Adam etwas tut –
 * hupen, halten, ausweichen, sauber durch die Baustelle, rechtzeitig auf die Brücke. wert(g): der Stand (wie stat bei
 * JOB_TEMPLATES).
 */
export const AKTIV_JOBS = [
  { id: 'baustelle', text: 'Eine Baustelle ohne Berührung', goal: 1, wert: (g) => g.bau.stats.clean, wenn: 'du ohne Berührung durch eine Baustelle kommst' },
  { id: 'lava', text: 'Der Boden ist Lava: rechtzeitig auf die Brücke', goal: 1, wert: (g) => g.lava.stats.won, wenn: 'du rechtzeitig auf der Brücke bist' },
  { id: 'kaugummi', text: 'Am Kaugummiautomaten ziehen', goal: 1, wert: (g) => g.kaugummi.stats.ziehungen, wenn: 'du an einem Kaugummiautomaten ziehst' },
  { id: 'unterwegs', text: 'Eine Folge BrunnenTV unterwegs', goal: 1, wert: (g) => g.stats.unterwegs || 0, wenn: 'du unterwegs eine Folge BrunnenTV machst' },
  { id: 'wette', text: 'Eine Spontan-Wette gewinnen', goal: 1, wert: (g) => g.wetten.stats.won, wenn: 'du eine Spontan-Wette gewinnst' },
  { id: 'draengler', text: 'Dem Drängler Platz machen', goal: 1, wert: (g) => g.muster.stats.platz, wenn: 'du dem Drängler Platz machst' },
  { id: 'schwer', text: 'Den Brunnen auf Reisen anhupen', goal: 1, wert: (g) => g.muster.stats.gruss, wenn: 'du den Brunnen auf dem Tieflader anhupst' },
];

/**
 * Die fünf Jobs des Streams: FIVE_JOBS.aktiv aus AKTIV_JOBS, der Rest aus den übrigen (JOB_TEMPLATES), gemischt.
 * Eigener Zufall (seed): Der übrige Stream verläuft unabhängig davon, welche Jobs es sind.
 */
export function waehleJobs(vorrat, seed) {
  const rnd = folge(seed >>> 0);
  const ziehe = (liste, n) => {
    const l = liste.slice();
    const out = [];
    while (out.length < n && l.length) out.push(l.splice(Math.floor(rnd() * l.length), 1)[0]);
    return out;
  };
  const jobs = [...ziehe(AKTIV_JOBS, FIVE_JOBS.aktiv), ...ziehe(vorrat, 5 - FIVE_JOBS.aktiv)];
  // gemischt, damit die aktiven nicht immer oben stehen
  return ziehe(jobs, jobs.length);
}

