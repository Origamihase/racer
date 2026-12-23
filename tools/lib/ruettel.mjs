// Rüttel: verschiebt den Zufall jedes Prüfstands um K Würfe, als hätte eine unbeteiligte Änderung irgendwo einmal mehr
// gewürfelt (CI-Prüfung vom 08.12.2026, Befund 1). Geladen vor dem Prüfstand (tools/ruettel.mjs setzt es):
//   RUETTEL=2 NODE_OPTIONS=--import=./tools/lib/ruettel.mjs node tools/geld-test.mjs
// Jeder Würfel, den ein Prüfstand Math.random zuweist (meist mulberry32(seed)), wirft vor seinem ersten echten Wurf K
// Würfe weg. Erst beim ersten Wurf, nicht schon beim Zuweisen: Prüfstände, die das Würfeln für einen Moment verbieten
// oder mitzählen (ladepreis, fangboden), sehen so keinen Wurf, den es nicht gab.
// Und nur einmal je Würfel: Wer Math.random zurückstellt, was er vorher gelesen hat, stellt denselben, schon
// verschobenen Würfel zurück. So tut es ohneWurf (src/util.js) nach dem Bau jeder Mittel- und Fernform (Ausbaustufe
// „Stylized 3D“, Pakete B1 und B2). Bis 11.12.2026 wurde der Würfel dabei jedes Mal neu verschoben: Jeder Baum und
// jedes Fahrzeug zog dann K Zahlen mehr, als sein Bau zieht, und formen-test und fernverkehr-test, die genau das
// nachzählen, fielen in jeder Verschiebung durch.
// Und keine Funktion, die als kein Würfel markiert ist (src/util.js keinWuerfel: die eigene Folge von ohneWurf, der
// Zähler in citycore.js stumm, der nur an den bisherigen Würfel weiterreicht). Bis 13.12.2026 verschob die Probe auch
// den Zähler: Er zählte K Würfe mehr, als der Bau zog, und stadttiefe-test fiel in jeder Verschiebung durch.
let K = Math.max(0, Math.floor(Number(process.env.RUETTEL) || 0));
const KEIN_WUERFEL = Symbol.for('racer.keinWuerfel');
// Die eigenen Folgen des Streams (src/zufall.js folge: Verkehr, Gegenverkehr, Fahrzeugbau, Optik, Chat, Gags, Memes,
// Stammgäste, Wetten, Lava, Kaugummi, Baustelle, Muster) weist niemand Math.random zu. Sie werfen vor ihrem ersten
// Wurf ebenso K Würfe weg (Code-Audit 9, Befund WT9, 16.12.2026: Bis dahin verschob die Probe sie nicht. Ein
// Prüfstand, der nur mit Glück seines Chat- oder Verkehrskeims grün ist, fiel nachts nicht auf).
if (K) globalThis.__RUETTEL = K;
const verschoben = new WeakSet();

/** Ab jetzt um k Würfe verschieben: jeden Würfel, der danach zugewiesen wird (lib/abschnitte.mjs, je Wiederholung). */
export function verschiebeUm(k) {
  K = k;
  globalThis.__RUETTEL = k;
}

let cur = Math.random;
Object.defineProperty(Math, 'random', {
  configurable: true,
  get() {
    return cur;
  },
  set(f) {
    if (typeof f !== 'function' || !K || verschoben.has(f) || f[KEIN_WUERFEL]) {
      cur = f;
      return;
    }
    const k = K;
    let frisch = true;
    cur = () => {
      if (frisch) {
        frisch = false;
        for (let i = 0; i < k; i++) f();
      }
      return f();
    };
    verschoben.add(cur);
  },
});
