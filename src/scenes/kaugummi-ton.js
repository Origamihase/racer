// Die Geräusche der Runde am Kaugummiautomaten (der Besitzer, 16.12.2026: „KaugummiautomatenTV braucht noch Sounds. Es
// ist sehr still.“). Man hört, was man sieht: die Autotür, wenn Mini Adam aus- und wieder einsteigt, den Karton aus Alsfeld
// auf dem Gehweg und vor allem Mini Adam am Drehgriff (17.12.: „mir wäre lieber, wenn man Mini Adam hört, wie er beim
// Automaten dreht. Straßengeräusche benötige ich nicht unbedingt.“ – die Straße draußen ist darum wieder raus).
//
// Pro Münze hört man die Kurbel, die Kugeln rollen und die Klappe fällt wieder zu.
// Die Ratsche verrät nichts über die nächste Farbe, auch bei festgehaltener Taste.

export const KG_TON = { tuer: 0.42, rollt: 0.2, klappe: 0.04, zu: 0.34, spaet: 0.2 };

export const tonNeu = () => ({ i: 0, offen: [] });

/** Auch zwischen zwei Bildern fertig gewordene Ziehungen einmal ausgeben. */
export function kgTon(R, t, st, audio = null) {
  const out = [];
  while (st.i < R.schale.length + (R.faellt ? 1 : 0)) {
    const c = R.schale[st.i] || R.faellt;
    const vorher = R.schale[st.i - 1];
    st.i++;
    const schnell = vorher && c.t0 - vorher.t0 < 0.6;
    if (t - c.t0 <= KG_TON.spaet) out.push(['muenze', !!schnell]);
    st.offen.push({ c, da: new Set(), raste: 0 });
  }
  for (const o of st.offen) ziehung(o, t, out);
  st.offen = st.offen.filter((o) => t < o.c.t0 + o.c.dur + KG_TON.zu);
  if (audio) for (const [name, ...args] of out) play(audio, name, args);
  return out;
}

function ziehung(o, t, out) {
  const { c, da } = o;
  const T = KG_TON;
  const landet = c.t0 + c.dur;
  const marke = (name, ab, ...args) => {
    if (t < ab || da.has(name)) return;
    da.add(name);
    if (t - ab <= T.spaet || name === 'fall' || name === 'leer') out.push([name, ...args]);
  };
  const zahn = Math.floor((t - c.t0) / 0.065);
  if (zahn > o.raste && t < landet - 0.07) {
    out.push(['raste']);
    o.raste = zahn;
  }
  marke('halt', landet - 0.07);
  if (c.scam) marke('leer', landet - T.rollt);
  else marke('fall', landet - T.rollt, false, c.doppelt);
  if (c.gut && !c.scam) marke('treffer', landet, c.q);
  if (c.scam) marke('scam', landet + T.klappe);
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
