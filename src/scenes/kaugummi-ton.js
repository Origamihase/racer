// Die Geräusche der Runde am Kaugummiautomaten (der Besitzer, 16.12.2026: „KaugummiautomatenTV braucht noch Sounds. Es
// ist sehr still.“). Man hört, was man sieht: die Autotür, wenn Mini Adam aus- und wieder einsteigt, den Karton aus Alsfeld
// auf dem Gehweg und vor allem Mini Adam am Drehgriff (17.12.: „mir wäre lieber, wenn man Mini Adam hört, wie er beim
// Automaten dreht. Straßengeräusche benötige ich nicht unbedingt.“ – die Straße draußen ist darum wieder raus).
//
// Seit dem 24.12.2026 dreht er eine Scheibe mit Fächern (game/drehscheibe.js), und die Geräusche helfen beim Zielen: Mit
// jedem Fach rastet der Griff einmal ein, bei einem gesuchten heller, bei einem leeren dumpfer. Dann die Münze zum Druck,
// das Klack, mit dem die Scheibe hält, das Ding in der Ausgabe und dazu ein Ton, der mit jedem Treffer höher wird, beim
// Scambetrug das hohle Nichts und ein trauriges „Wah-wah“; in den letzten Sekunden tickt die Uhr.
//
// Reine Logik ohne Grafik (läuft unter Node, tools/kaugummi-ton-test.mjs): kgTon sagt, welches Geräusch in diesem Bild
// dran ist; die Geräusche selbst baut src/audio.js (kgMuenze … kgEinsteigen).
import { SCHEIBE } from '../game/drehscheibe.js';

/**
 * Zeiten (Sekunden): tuer – die Tür klingt nur so lange nach dem Phasenwechsel · rollt – so lange vor der Landung beginnt
 * das Ding zu rollen (so viel Anlauf hat kgFall) · klappe, zu – so lange nach ihr geht die Klappe auf und wieder zu · uhr –
 * so viele Sekunden vor dem Ende tickt sie · dicht – so eng hört man noch zwei einzelne Zähne der Ratsche · spaet – was
 * länger vorbei ist, klingt nicht mehr nach (ein Hänger holt sonst alles auf einen Schlag nach); was herauskam, immer.
 */
export const KG_TON = { tuer: 0.42, rollt: 0.2, klappe: 0.04, zu: 0.42, uhr: 3, dicht: 0.045, spaet: 0.2 };

/** Der Zustand der Szene zu Beginn einer Runde: was schon klang (kgTon schreibt hinein). */
export const tonNeu = () => ({ S: null, fach: 0, rasteT: -Infinity, i: 0, offen: [], auf: null, zu: false, sek: Infinity });

/**
 * Welche Geräusche dieses Bild auslöst. R: die Runde (Kaugummi.run), t: die Spielzeit, st: was schon klang (tonNeu). Gibt
 * eine Liste [name, …args] zurück; spielt sie auf audio ab, wenn audio da ist.
 */
export function kgTon(R, t, st, audio = null) {
  const out = [];
  if (R.phase === 'ziehen') {
    if (st.S !== R.S) Object.assign(st, tonNeu(), { S: R.S, fach: Math.round(R.S.lage(t)), auf: R.S.auf });
    ratsche(R, t, st, out);
    deckel(R.S, t, st, out);
    uhr(R, t, st, out);
    const c = R.letzte;
    if (c && c.i !== st.i) {
      st.i = c.i;
      out.push(['muenze', !!R.S.rad.fluss]);
      if (!c.scam && !c.gut) out.push(['daneben']);
      st.offen.push({ c, fluss: !!R.S.rad.fluss, da: new Set() });
    }
  }
  // (was noch fällt, klingt zu Ende, auch wenn die Wette damit entschieden ist)
  for (const o of st.offen) ziehung(o, t, out);
  st.offen = st.offen.filter((o) => t < o.c.t0 + o.c.dur + KG_TON.zu + KG_TON.spaet);
  if (audio) for (const [name, ...args] of out) play(audio, name, args);
  return out;
}

/** Mini Adam am Griff: ein Zahn je Fach, das über das Loch wandert. */
function ratsche(R, t, st, out) {
  const { S } = R;
  const fach = Math.round(S.lage(t));
  if (fach <= st.fach) return;
  st.fach = fach;
  if (t < st.rasteT + KG_TON.dicht) return;
  st.rasteT = t;
  // (unter den Deckeln verrät es nicht, was drin ist: Dort soll man es sich merken)
  const i = fach + S.rutsch;
  const f = S.fach[((i % SCHEIBE.n) + SCHEIBE.n) % SCHEIBE.n];
  out.push(['raste', S.rad.deckel ? 'voll' : f === null ? 'leer' : S.rad.ziel && f === S.rad.ziel ? 'ziel' : 'voll']);
}

/** Die Deckel klappen auf und zu (dritte Wette). */
function deckel(S, t, st, out) {
  if (!S.auf) return;
  if (S.auf !== st.auf) {
    st.auf = S.auf;
    st.zu = false;
    out.push(['deckel', true]);
  }
  if (!st.zu && t >= S.auf.bis) {
    st.zu = true;
    out.push(['deckel', false]);
  }
}

/** Die letzten Sekunden der Uhr. */
function uhr(R, t, st, out) {
  if (!R.w.secs || R.uhrT === null || R.fest) return;
  const sek = Math.ceil(R.w.secs - (t - R.uhrT));
  if (sek < st.sek && sek > 0 && sek <= KG_TON.uhr) out.push(['uhr', sek === 1]);
  st.sek = sek;
}

/** Eine Ziehung (o.c: Kaugummi.run.letzte) vom Halt der Scheibe bis zur Klappe, jedes Geräusch einmal. */
function ziehung(o, t, out) {
  const { c, fluss, da } = o;
  const T = KG_TON;
  const landet = c.t0 + c.dur;
  const marke = (name, ab, ...args) => {
    if (t < ab || da.has(name)) return;
    da.add(name);
    if (t - ab <= T.spaet || name === 'fall' || name === 'leer') out.push([name, ...args]);
  };
  if (!fluss) marke('halt', landet - SCHEIBE.fall);
  if (c.scam) marke('leer', landet - T.rollt);
  else marke('fall', landet - T.rollt, c.kammer === 'spielzeug' || c.kammer === 'glibber', !!c.doppelt);
  if (c.gut && !c.scam) marke('treffer', landet, c.q);
  if (c.scam) marke('scam', landet + T.klappe);
  if (fluss) return;
  marke('klappe', landet + T.klappe);
  marke('zu', landet + T.zu);
}

/** Name → Methode von Audio (src/audio.js). */
export const KG_TON_AUDIO = {
  muenze: 'kgMuenze',
  raste: 'kgRaste',
  halt: 'kgHalt',
  fall: 'kgFall',
  leer: 'kgLeer',
  treffer: 'kgTreffer',
  daneben: 'kgDaneben',
  deckel: 'kgDeckel',
  uhr: 'kgUhr',
  klappe: 'kgKlappe',
  zu: 'kgKlappeZu',
  scam: 'kgScam',
  aus: 'kgAussteigen',
  ein: 'kgEinsteigen',
  ja: 'kgJa',
  nein: 'kgNein',
};

export function play(audio, name, args = []) {
  const f = audio && audio[KG_TON_AUDIO[name]];
  if (typeof f === 'function') f.apply(audio, args);
}
