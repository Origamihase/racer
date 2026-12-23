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
// - Vorgelesen wird die Liste wie im Original (der Eigentümer, 23.12.2026: „Es wäre schön, wenn das Sprachstudio die 5
//   Jobs der aktuellen Fahrt vorliest.“): gnnqAqx1kZc 2:58–3:10 „Job 1, mach ein Selfie mit Venom … Job 2, kaufe … Job 3,
//   verteile zehn Tattoos … Job 5, fotografiere …“; er_-avMUSic 0:07 „Hier kommen die fünf Jobs“, 1:14 „Wir sind bereit,
//   auf die Plätze, fertig, los“, 1:17 „90 Minuten, 5 Jobs, kann nicht so schwer sein“.
// - YouTube nDh92KoOLdU (Erfurt, 06.04.2017) 1:18:48: Für seine „Adam-Bonuspunkte“ bekam Adam in der Schule „eine
//   schriftliche Missbilligung“ – im Spiel bekommt Mini Adam eine für jeden Rempler, solange die Jobs laufen.
import { folge } from '../zufall.js';

/**
 * aktiv: so viele der fünf kommen aus AKTIV_JOBS · ruf: so viele Sekunden nach dem Start ruft Mini Adam das Format aus ·
 * anschluss: so viele Sekunden Stille folgen auf ihn, dann liest das Sprachstudio die Jobs vor (statt DS.quiet) ·
 * ja: so viel Prozent der Kanalpunkte stehen am Anfang auf „Ja“ (der Chat ist gegen ihn) · jaJob: so viele
 * Prozentpunkte mehr je erledigtem Job · missbilligung: frühestens so viele Sekunden nach der letzten kommt die nächste.
 */
export const FIVE_JOBS = { aktiv: 3, ruf: 40, anschluss: 0.2, ja: [30, 42], jaJob: [9, 14], missbilligung: 120 };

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
  // … und der Chat zu denen, die auf „Nein“ gesetzt hatten (lbItN-BYlKE 24:25). Code-Audit 11 R71-A9, 23.12.2026: Die
  // Zeile stand in CHAT.clean und kam nach jeder zweiten Minute ohne Rempler, auch mitten in der Wette
  pech: 'Wer Kanalpunkte gegen Mini Adam gesetzt hat: Pech gehabt 😎',
  // was das Sprachstudio nach dem Ausruf vorliest (StreamPart fiveVorlesen): worum es geht, Job für Job (jobSatz), was es
  // dafür gibt; weiter: nach einer längeren Unterbrechung
  kopf: 'Hier kommen die fünf Jobs für diesen Stream.',
  schon: 'Schon geschafft!',
  lohn: 'Jeder geschaffte Job bringt eine Spende aus dem Chat.',
  weiter: 'Weiter mit den fünf Jobs.',
  // … und was Mini Adam dazu sagt (er_-avMUSic 1:17 und 1:14; statt der 90 Minuten gilt hier der Stream)
  los: ['Ein Stream, fünf Jobs, kann nicht so schwer sein.', 'Wir sind bereit. Auf die Plätze, fertig, los!'],
};

/** Job i (ab 0) der Liste zum Vorlesen: „Job 2: Mach unterwegs eine Folge BrunnenTV.“, und ob er schon geschafft ist. */
export const jobSatz = (j, i) => `Job ${i + 1}: ${j.sag}${j.done ? ' ' + FIVE_JOBS_TEXT.schon : ''}`;

/**
 * Die Jobs, die man angehen muss: Sie geschehen nicht vom Nachfahren des Navis, sondern nur, wenn Mini Adam etwas tut –
 * hupen, halten, ausweichen, sauber durch die Baustelle, rechtzeitig auf die Brücke. wert(g): der Stand (wie stat bei
 * JOB_TEMPLATES) · sag: so liest ihn das Sprachstudio vor (jobSatz).
 */
export const AKTIV_JOBS = [
  { id: 'baustelle', text: 'Eine Baustelle ohne Berührung', sag: 'Komm ohne Berührung durch eine Baustelle.', goal: 1, wert: (g) => g.bau.stats.clean, wenn: 'du ohne Berührung durch eine Baustelle kommst' },
  { id: 'lava', text: 'Der Boden ist Lava: rechtzeitig auf die Brücke', sag: 'Sei rechtzeitig auf der Brücke, wenn der Boden Lava ist.', goal: 1, wert: (g) => g.lava.stats.won, wenn: 'du rechtzeitig auf der Brücke bist' },
  { id: 'kaugummi', text: 'Am Kaugummiautomaten ziehen', sag: 'Zieh etwas am Kaugummiautomaten.', goal: 1, wert: (g) => g.kaugummi.stats.ziehungen, wenn: 'du an einem Kaugummiautomaten ziehst' },
  { id: 'unterwegs', text: 'Eine Folge BrunnenTV unterwegs', sag: 'Mach unterwegs eine Folge BrunnenTV.', goal: 1, wert: (g) => g.stats.unterwegs || 0, wenn: 'du unterwegs eine Folge BrunnenTV machst' },
  { id: 'wette', text: 'Eine Spontan-Wette gewinnen', sag: 'Gewinne eine Spontan-Wette.', goal: 1, wert: (g) => g.wetten.stats.won, wenn: 'du eine Spontan-Wette gewinnst' },
  { id: 'draengler', text: 'Dem Drängler Platz machen', sag: 'Mach dem Drängler Platz.', goal: 1, wert: (g) => g.muster.stats.platz, wenn: 'du dem Drängler Platz machst' },
  { id: 'schwer', text: 'Den Brunnen auf Reisen anhupen', sag: 'Hupe den Brunnen auf dem Tieflader an.', goal: 1, wert: (g) => g.muster.stats.gruss, wenn: 'du den Brunnen auf dem Tieflader anhupst' },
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

