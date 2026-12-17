// Die Geräusche der Runde am Kaugummiautomaten (der Besitzer, 16.12.2026: „KaugummiautomatenTV braucht noch Sounds. Es
// ist sehr still.“). Bis dahin hörte man am Automaten nur das Standgas des Wagens, am Ende ein „Pling“ der Abrechnung.
// Jetzt hört man, was man sieht: die Autotür, wenn Mini Adam aus- und wieder einsteigt, den Karton aus Alsfeld auf dem
// Gehweg, die Münze im Schlitz, vor allem Mini Adam am Drehgriff (17.12.: „mir wäre lieber, wenn man Mini Adam hört, wie
// er beim Automaten dreht. Straßengeräusche benötige ich nicht unbedingt.“ – die Straße draußen ist darum wieder raus),
// wie der Kaugummi (die Kapsel mit dem Glibber-Spielzeug) in die Ausgabe rollt, die Blechklappe – und beim Scambetrug
// das hohle Nichts in der Klappe mit einem traurigen „Wah-wah“.
//
// Reine Logik ohne Grafik (läuft unter Node, tools/kaugummi-ton-test.mjs): kgTon sagt, welches Geräusch in diesem Bild
// dran ist; die Geräusche selbst baut src/audio.js (kgMuenze … kgEinsteigen).

/**
 * Wann in einer Ziehung (Anteil 0 … 1 ihrer Dauer, wie scenes/kaugummi.js die Hand führt) was klingt: Die Hand ist am
 * Schlitz (muenze), der Griff dreht sich (griff, über seine ganze Drehung), das Ding rollt in die Ausgabe (fall – oder
 * beim Scambetrug: leer), die Klappe geht auf (klappe), der Scambetrug fällt auf (scam), die Klappe schlägt zu (zu).
 * lag: Liegt eine Marke so weit hinter dem Bild (K hat die Ziehung verkürzt), wird sie still übersprungen – sonst
 * klängen auf einen Schlag drei Geräusche übereinander. Das Ergebnis (fall/leer) kommt immer.
 */
export const KG_TON = {
  muenze: 0.14,
  griff: [0.26, 0.6],
  fall: 0.58,
  klappe: 0.68,
  scam: 0.82,
  zu: 0.95,
  lag: 0.2,
  // Phasen der Runde: Tür auf, sobald das Bild draußen ist; Tür zu, wenn es wieder im Wagen ist (s nach dem Phasenwechsel)
  tuer: 0.42,
};

/**
 * Welche Geräusche dieses Bild auslöst. z: die Ziehung (ziehungJetzt), st: der Zustand der Szene (merkt sich, was je
 * Ziehung schon klang). Gibt eine Liste [name, …args] zurück; spielt sie auf audio ab, wenn audio da ist.
 */
export function kgTon(z, st, audio = null) {
  const out = [];
  if (!z) return out;
  if (st.i !== z.i) {
    st.i = z.i;
    st.done = {};
  }
  const T = KG_TON;
  const k = z.k;
  const marke = (name, at, ...args) => {
    if (k < at || st.done[name]) return;
    st.done[name] = true;
    if (k - at <= T.lag || name === 'fall' || name === 'leer') out.push([name, ...args]);
  };
  marke('muenze', T.muenze);
  // die Ratsche: so lange, wie die Hand den Griff noch dreht (in Sekunden dieser Ziehung)
  marke('griff', T.griff[0], Math.max(0.12, (T.griff[1] - Math.max(k, T.griff[0])) * z.dur));
  if (z.scam) marke('leer', T.fall);
  else marke('fall', T.fall, z.kammer === 'spielzeug' || z.kammer === 'glibber', !!z.doppelt);
  marke('klappe', T.klappe);
  if (z.scam) marke('scam', T.scam);
  marke('zu', T.zu);
  if (audio) for (const [name, ...args] of out) play(audio, name, args);
  return out;
}

/** Name → Methode von Audio (src/audio.js). */
export const KG_TON_AUDIO = {
  muenze: 'kgMuenze',
  griff: 'kgGriff',
  fall: 'kgFall',
  leer: 'kgLeer',
  klappe: 'kgKlappe',
  scam: 'kgScam',
  zu: 'kgKlappeZu',
  aus: 'kgAussteigen',
  ein: 'kgEinsteigen',
  ja: 'kgJa',
};

export function play(audio, name, args = []) {
  const f = audio && audio[KG_TON_AUDIO[name]];
  if (typeof f === 'function') f.apply(audio, args);
}
