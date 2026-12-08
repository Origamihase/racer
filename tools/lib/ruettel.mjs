// Rüttel: verschiebt den Zufall jedes Prüfstands um K Würfe, als hätte eine unbeteiligte Änderung irgendwo einmal mehr
// gewürfelt (CI-Prüfung vom 08.12.2026, Befund 1). Geladen vor dem Prüfstand (tools/ruettel.mjs setzt es):
//   RUETTEL=2 NODE_OPTIONS=--import=./tools/lib/ruettel.mjs node tools/geld-test.mjs
// Jeder Würfel, den ein Prüfstand Math.random zuweist (meist mulberry32(seed)), wirft vor seinem ersten echten Wurf K
// Würfe weg. Erst beim ersten Wurf, nicht schon beim Zuweisen: Prüfstände, die das Würfeln für einen Moment verbieten
// oder mitzählen (ladepreis, fangboden), sehen so keinen Wurf, den es nicht gab.
const K = Math.max(0, Math.floor(Number(process.env.RUETTEL) || 0));

let cur = Math.random;
Object.defineProperty(Math, 'random', {
  configurable: true,
  get() {
    return cur;
  },
  set(f) {
    if (typeof f !== 'function' || !K) {
      cur = f;
      return;
    }
    let frisch = true;
    cur = () => {
      if (frisch) {
        frisch = false;
        for (let i = 0; i < K; i++) f();
      }
      return f();
    };
  },
});
