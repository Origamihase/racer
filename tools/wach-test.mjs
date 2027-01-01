// Prüfstand Bildschirm bleibt an (src/main/wach.js): Die Sperre gibt es, solange gestreamt wird, in der Pause und im Titel
// nicht. Der Browser darf sie ablehnen oder zurücknehmen, und wer das Handy weglegt, dessen Bildschirm geht wieder aus.
import { Wach, WACH } from '../src/main/wach.js';
import { mainSource } from './lib/main-source.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const tick = () => new Promise((r) => setTimeout(r, 0));
const offen = [];
process.on('unhandledRejection', (e) => offen.push(e));

/** Attrappe von navigator.wakeLock: zählt die Anfragen und hält die Sperren. nein(n): lehnt die n-te Anfrage ab. */
function attrappe({ nein = () => false, spaet = false } = {}) {
  const wakeLock = {
    anfragen: [], sperren: [], antworten: [],
    request(art) {
      this.anfragen.push(art);
      if (nein(this.anfragen.length)) return Promise.reject(Object.assign(new Error('Permission was denied'), { name: 'NotAllowedError' }));
      const s = {
        an: true, h: [],
        addEventListener(k, f) {
          if (k === 'release') this.h.push(f);
        },
        // (wie der Browser: release gilt einmal, das Ereignis kommt danach)
        ende() {
          if (!this.an) return;
          this.an = false;
          for (const f of this.h) f();
        },
        release() {
          this.ende();
          return Promise.reject(new Error('schon weg'));
        },
      };
      this.sperren.push(s);
      return spaet ? new Promise((r) => this.antworten.push(() => r(s))) : Promise.resolve(s);
    },
  };
  return { wakeLock };
}
const gehalten = (nav) => nav.wakeLock.sperren.filter((s) => s.an).length;
const lauf = async (w, sek, an, belebt) => {
  for (let i = 0; i < sek * 10; i++) w.update(0.1, an, belebt);
  await tick();
};

// der Stream läuft: genau eine Anfrage, auch nach vielen Bildern; Pause gibt sie zurück, „Weiter“ holt sie wieder
{
  const nav = attrappe();
  const w = new Wach(nav);
  await lauf(w, 2, false, false);
  ok(!nav.wakeLock.anfragen.length, `im Titel ${nav.wakeLock.anfragen.length} Anfragen`);
  await lauf(w, 30, true, true);
  ok(nav.wakeLock.anfragen.join() === 'screen' && gehalten(nav) === 1, `im Stream: Anfragen ${nav.wakeLock.anfragen}, ${gehalten(nav)} Sperren`);
  await lauf(w, 0.2, false, false);
  ok(!gehalten(nav), 'in der Pause bleibt die Sperre');
  await lauf(w, 30, true, true);
  ok(nav.wakeLock.anfragen.length === 2 && gehalten(nav) === 1, `nach der Pause: ${nav.wakeLock.anfragen.length} Anfragen, ${gehalten(nav)} Sperren`);
  // der Browser nimmt sie zurück (Seite verborgen): Das nächste Bild fragt wieder
  nav.wakeLock.sperren.at(-1).ende();
  await lauf(w, 0.1, true, true);
  ok(nav.wakeLock.anfragen.length === 3 && gehalten(nav) === 1, `vom Browser zurückgenommen: ${nav.wakeLock.anfragen.length} Anfragen, ${gehalten(nav)} Sperren`);
}

// abgelehnt: alle WACH.wieder Sekunden ein neuer Versuch, nicht in jedem Bild
{
  const nav = attrappe({ nein: (n) => n < 4 });
  const w = new Wach(nav);
  for (let t = 0; t < 2.5 * WACH.wieder; t += 0.1) {
    w.update(0.1, true, true);
    await Promise.resolve();
    await Promise.resolve();
  }
  await tick();
  ok(nav.wakeLock.anfragen.length === 3 && !gehalten(nav), `abgelehnt: ${nav.wakeLock.anfragen.length} Versuche in ${2.5 * WACH.wieder} Sekunden`);
  await lauf(w, WACH.wieder, true, true);
  ok(gehalten(nav) === 1, 'nach der Ablehnung nie wieder gefragt');
}

// Pause, während der Browser noch überlegt: Die Sperre, die danach kommt, geht gleich zurück
{
  const nav = attrappe({ spaet: true });
  const w = new Wach(nav);
  await lauf(w, 1, true, true);
  ok(nav.wakeLock.anfragen.length === 1, `während der Anfrage noch ${nav.wakeLock.anfragen.length - 1} weitere`);
  await lauf(w, 0.1, false, false);
  for (const f of nav.wakeLock.antworten) f();
  await tick();
  ok(!gehalten(nav), 'eine späte Sperre bleibt in der Pause');
}

// lange nichts los (der Wagen steht, keine Szene): Nach WACH.ruhe Sekunden darf es dunkel werden, nicht früher, und wer
// weiterfährt, hat wieder Licht
{
  const nav = attrappe();
  const w = new Wach(nav);
  await lauf(w, 60, true, true);
  await lauf(w, WACH.ruhe - 5, true, false);
  ok(gehalten(nav) === 1, `nach ${WACH.ruhe - 5} Sekunden im Stand wird es schon dunkel`);
  await lauf(w, 10, true, false);
  ok(!gehalten(nav), `nach ${WACH.ruhe + 5} Sekunden im Stand bleibt es hell`);
  await lauf(w, 0.2, true, true);
  ok(gehalten(nav) === 1, 'beim Weiterfahren bleibt es dunkel');
}

// ein Browser ohne die Sperre: nichts geschieht, nichts wirft
await lauf(new Wach({}), 5, true, true);

// main.js ruft sie in jedem Bild, mit Pause und Titel
ok(/\n {2}wach\.update\(dt, !paused && state !== 'loading' && state !== 'title', /.test(mainSource()), 'main.js: wach.update fehlt in der Bildschleife');
await tick();
ok(!offen.length, `nicht gefangen: ${offen.map((e) => e.message)}`);

console.log(fails ? `wach-test: ${fails} Fehler (${checks} Prüfungen)` : `wach-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
