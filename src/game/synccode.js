// Der Sync-Code: Mini Adam ruft eine vierstellige Zahl aus, und der Chat schreibt sie ihm zurück – mit dem Delay des
// Streams, viele verschiedene Zuschauer dieselbe Zahl, ein paar Trolle eine ähnliche oder ganz andere.
//
// Der Eigentümer, 19.12.2026 (ersetzt Claudias „Kanalpunkte-Aktion: Mini Adam möchte eine Zahl im Chat sehen!“, die
// bis dahin etwa 30-mal je Stunde kam): „Den Sync-Code soll es am Anfang des Streams und nach Funklöchern geben. Am
// Anfang am besten gleich nach "Partypeople". Mini Adam sagt: "Gebt mir eine 3773." Der Chat schreibt: 3773 (Sehr
// viele verschiedene Chatter schreibe diese Zahl in den Chat). Der Chat reagiert zeitverzögert durch den Delay des
// Streams. Der Sync-Code half die Aufnahme mit dem Chat zu synchronisieren. Die Zahl war mehr oder weniger Zufall.
// (Menschen sind aber schlecht, etwas zufällig zu wählen). "Claudia" selbst kann entfernt werden. Der Vorgang wurde
// immer von Adam initialisiert" – „Manche Chatter trollen und schreiben eine andere oder ähnliche Nummer“ – „Ein
// Beispiel: Am Anfang: Mini Adam sagt: "Partypeople, Gebt mir eine 3482." Der Chat schreibt nach 7-13 Sekunden: 3482“.
//
// Claudia bleibt der Aktions-Bot (Sammelaktionen); nur aus diesem Ritual ist sie heraus. Mini Adam spricht den Code
// (Stimme 'adam', Untertitel wie sein Gruß) – er schreibt nie selbst in den Chat.
import { rand, randInt, chance, pick } from '../util.js';
import { viewerName } from '../data.js';

/**
 * say: sein Satz ({code}); delay: so viele Sekunden nach seinem Satz kommt die erste Antwort (Delay des Streams, der
 * Eigentümer: „nach 7-13 Sekunden“); chatter: so viele verschiedene Zuschauer schreiben die Zahl, über spread Sekunden
 * verteilt; trolle: so viele schreiben eine ähnliche oder andere Zahl; nachFunkloch: so viele Sekunden nach dem Ende
 * eines Funklochs ruft er ihn aus (das Studio meldet zuerst, dass die Verbindung wieder steht); stale: so lange darf sein
 * Satz in der Warteschlange der Sprachausgabe warten; warten: so lange wartet er davor, bis niemand spricht und keine
 * Sprachdurchsage ansteht (Game.syncRuf).
 */
export const SYNC_CODE = { say: 'Gebt mir eine {code}.', delay: [7, 13], chatter: [8, 14], spread: 5, trolle: [1, 3], nachFunkloch: 2.5, warten: 30, stale: 20 };

/**
 * Eine Zahl, „mehr oder weniger Zufall“, wie Menschen sie wählen: vierstellig, vorn nie eine Null, gern eine Drei
 * (3773, 3482 in seinen Beispielen), gern eine doppelte Ziffer oder spiegelbildlich (3773) – aber nie viermal dieselbe
 * Ziffer und keine, die in diesem Stream schon dran war (used).
 */
export function syncCode(used = []) {
  for (let n = 0; n < 50; n++) {
    let s;
    if (chance(0.15)) {
      const a = chance(0.3) ? '3' : String(randInt(1, 9));
      const b = chance(0.2) ? '3' : String(randInt(0, 9));
      s = a + b + b + a;
    } else {
      s = chance(0.3) ? '3' : String(randInt(1, 9));
      for (let i = 1; i < 4; i++) {
        const r = Math.random();
        s += r < 0.18 ? '3' : r < 0.3 ? s[i - 1] : String(randInt(0, 9));
      }
    }
    if (/^(\d)\1{3}$/.test(s) || used.includes(s)) continue;
    return s;
  }
  return String(randInt(1000, 9999));
}

/** Was ein Troll statt code schreibt: eine ähnliche Zahl (vertauscht, eine Ziffer daneben, eine zu viel oder zu wenig), den vorigen Code oder eine ganz andere. */
export function trollCode(code, prev = null) {
  const d = code.split('');
  const art = prev && chance(0.2) ? 'alt' : pick(['tausch', 'daneben', 'daneben', 'mehr', 'weniger', 'andere']);
  let s;
  if (art === 'alt') s = prev;
  else if (art === 'tausch') {
    const i = randInt(0, 2);
    [d[i], d[i + 1]] = [d[i + 1], d[i]];
    s = d.join('');
  } else if (art === 'daneben') {
    const i = randInt(0, 3);
    const v = (Number(d[i]) + (chance(0.5) ? 1 : 9)) % 10;
    d[i] = i === 0 && v === 0 ? '1' : String(v);
    s = d.join('');
  } else if (art === 'mehr') s = code + d[3];
  else if (art === 'weniger') s = code.slice(0, 3);
  else s = String(randInt(1000, 9999));
  if (s !== code) return s;
  // Nach dem Tausch gleicher Ziffern darf auch der Ersatz nicht wieder den Code treffen.
  const ersatz = randInt(1000, 9998);
  return String(ersatz >= Number(code) ? ersatz + 1 : ersatz);
}

/**
 * Der Chat antwortet auf den Code (g: das Spiel): nach dem Delay des Streams viele verschiedene Zuschauer mit
 * derselben Zahl, dazwischen ein paar Trolle; manchmal schreibt einer Pi (memes.js numbers). after: Sekunden, bis Mini
 * Adam die Zahl ausgesprochen hat (sein Satz läuft gerade an). Gibt die Antworten zurück ({ at, text, troll }), für
 * die Prüfstände.
 */
export function syncAntwort(g, code, after = 0, prev = null) {
  const S = SYNC_CODE;
  const t0 = after + rand(S.delay[0], S.delay[1]);
  const n = randInt(S.chatter[0], S.chatter[1]);
  const plan = [];
  // (die ersten kommen dicht, dann tröpfelt es nach: Jeder hat einen etwas anderen Delay)
  for (let i = 0; i < n; i++) plan.push({ at: t0 + S.spread * Math.pow(i / n, 1.6) + rand(0, 0.25), text: code, troll: false });
  const k = randInt(S.trolle[0], S.trolle[1]);
  for (let i = 0; i < k; i++) plan.push({ at: t0 + rand(0.4, S.spread), text: trollCode(code, prev), troll: true });
  plan.sort((a, b) => a.at - b.at);
  // verschiedene Zuschauer: Jeder Name schreibt einmal
  const names = new Set();
  for (const p of plan) {
    let name = viewerName();
    for (let i = 0; i < 6 && names.has(name); i++) name = viewerName();
    names.add(name);
    g.later(p.at, () => g.chat(p.text, name));
  }
  g.memes?.numbers(t0 + S.spread * 0.6);
  return plan;
}
