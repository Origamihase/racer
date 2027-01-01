// Nachbarn in der Häuserzeile (30.12.2026, Eigentümer: „Geh bitte nochmal jede Stadt durch. Suche nach Fehlern und
// Optimierungspotenzial.“): Der Ortsplan (layout.js) zieht jedes Haus für sich. So standen in Baden-Baden drei Kinos
// nebeneinander, in Bad Arolsen zwei Friseure Tür an Tür, und an über 2.000 Stellen zweimal dasselbe Haus.
//
// Dieser Schritt kommt nach der Wahl und tauscht: Zwei Häuser wechseln den Platz, die Zeile bleibt so lang, wie sie war, und
// mit ihr Plätze, Querstraßen und Sichtlücken. Nur wo kein Tausch hilft, kommt ein anderes Haus derselben Breite. Er würfelt
// nicht aus der Zufallsfolge des Orts: Was danach geplant wird, bleibt, wie es war. Rein rechnerisch, ohne three.js.

/** Häuser, die man sich merkt: Zweimal kurz hintereinander fällt jedes auf, auch auf der anderen Straßenseite. */
const EINZELN = new Set(['hotel', 'cinema', 'townHall', 'townChurch', 'marketHall', 'station', 'villageChurch1', 'villageChurch2', 'inn', 'farm', 'deptStore', 'messe']);
/** So weit (m) steht auch gegenüber kein zweites davon. */
const EINZELN_WEIT = 60;
/** Weiter auseinander (m, von Wand zu Wand) sind zwei Häuser keine Nachbarn mehr. */
const NAH = 30;
/** So viel stört derselbe Laden als nächstes, übernächstes und drittes Haus, und genau gegenüber. */
const LADEN = [10, 8, 6];
const GEGENUEBER = 3;
/** So viele Häuser weiter darf ein Haus rücken, wenn dafür die dazwischen ein Stück zur Seite gehen. */
const RUECKT = 12;
/** So viel schmaler darf ein Ersatz sein, für ein Hotel oder Kino mehr: Um so viel endet die Strecke früher. */
const SCHMALER = 2.1;
const SCHMALER_EINZELN = 4.2;
const EPS = 0.02;

/** Welches Haus es ist, ohne Bauweise und Endung: 'shopHair@barock-platz' → 'shopHair' (bei Läden die Branche). */
export const hausBasis = (name) => name.split(/[@-]/)[0];
/** Der Baustein ohne die Endung für freie Giebel und Ecken: Zwei davon sehen gleich aus. */
export const hausArt = (name) => name.replace(/-(kai-platz|platz|kai|hof|stufe|ufer|eckr|eckl)$/, '');
const istLaden = (basis) => basis.startsWith('shop');

/** Wie sehr stört es, dass b das k-te Haus nach a ist? weit: Meter von Mitte zu Mitte. */
export function stoert(a, b, k, weit = Math.abs(b.u - a.u)) {
  if (weit - (a.w + b.w) / 2 > NAH * k) return 0;
  const gleich = a.basis === b.basis;
  // (dieselbe Farbe nebeneinander: nur ein kleiner Schubs, solange es verschiedene Häuser sind)
  if (!gleich) return k === 1 && a.tint === b.tint ? 0.5 : 0;
  if (EINZELN.has(a.basis)) return k <= 3 ? 20 : k <= 6 ? 8 : 0;
  if (k > 3) return 0;
  if (istLaden(a.basis)) return LADEN[k - 1];
  if (a.art !== b.art) return k === 1 ? 2 : 0;
  return [6, 1.5, 0.5][k - 1];
}
/** … und dass b auf der anderen Straßenseite steht? */
export function stoertDrueben(a, b, weit = Math.abs(b.u - a.u)) {
  if (a.basis !== b.basis) return 0;
  if (EINZELN.has(a.basis)) return weit < EINZELN_WEIT ? 8 : 0;
  return istLaden(a.basis) && weit < (a.w + b.w) / 2 ? GEGENUEBER : 0;
}

/**
 * Ordnet die Häuserzeilen beider Seiten. zeilen: { 1: [Haus, …], [-1]: […] } der Reihe nach, ein Haus ist
 * { name, u (Mitte), w, d, vor (Vorbau am Boden), tint, roof, lauf (Nummer der Strecke ohne Querstraße und Platz), bis (so weit
 * reicht sie höchstens), fest (bleibt) }. passt(haus, platz, u0): Darf dieses Haus an diesen Platz, wenn es bei u0 beginnt?
 * *ersatz(haus, da): andere Bausteine für seinen Platz [{ name, w, d, vor, mittig (schmaler, es bleibt in der Mitte seines
 * Gartens) }], da: nur solche, die im Ort schon stehen; farben(name): alle Farben, die er hier haben kann. Ändert die Häuser an
 * Ort und Stelle.
 */
export function* ordneNachbarn({ zeilen, passt, ersatz, farben }) {
  for (const s of [1, -1]) zeilen[s].forEach((h, i) => Object.assign(h, { basis: hausBasis(h.name), art: hausArt(h.name), side: s, i }));
  const alle = [...zeilen[1], ...zeilen[-1]];
  /** Was am Platz p stört, stünde dort das Haus h (q: der zweite Platz eines Tauschs mit dem Haus g). */
  const last = (p, h, q, g) => {
    const reihe = zeilen[p.side];
    let n = 0;
    for (let i = Math.max(0, p.i - 6); i <= p.i + 6 && i < reihe.length; i++) {
      const o = reihe[i];
      if (o !== p) n += stoert(h, o === q ? g : o, Math.abs(i - p.i), Math.abs(o.u - p.u));
    }
    for (const o of zeilen[-p.side]) {
      const weit = Math.abs(o.u - p.u);
      if (weit < EINZELN_WEIT) n += stoertDrueben(h, o === q ? g : o, weit);
    }
    return n;
  };
  const INHALT = ['name', 'basis', 'art', 'w', 'd', 'vor', 'tint', 'roof'];
  const inhalt = (h) => Object.fromEntries(INHALT.map((k) => [k, h[k]]));
  /** Wohin die Häuser von a bis b rücken, wenn dort diese Breiten stehen (die Fugen bleiben), oder null, wo eins nicht hinpasst. */
  const gerueckt = (reihe, a, b, hat) => {
    const us = [];
    let anfang = reihe[a].u - reihe[a].w / 2;
    for (let i = a; i <= b; i++) {
      const h = hat(i);
      if (!passt(h, reihe[i], anfang)) return null;
      us.push(anfang + h.w / 2);
      if (i < b) anfang += h.w + (reihe[i + 1].u - reihe[i + 1].w / 2 - (reihe[i].u + reihe[i].w / 2));
    }
    return us;
  };
  /** Der beste Tausch für das Haus am Platz p: { g (so viel besser), q, us } oder null. */
  const besterTausch = (p) => {
    let best = null;
    const lp = last(p, p);
    for (const q of alle) {
      if (q === p || q.fest || q.art === p.art) continue;
      const gleichBreit = Math.abs(p.w - q.w) <= EPS;
      if (!gleichBreit && !(q.side === p.side && q.lauf === p.lauf && Math.abs(q.i - p.i) <= RUECKT)) continue;
      const g = lp + last(q, q) - last(p, q, q, p) - last(q, p, p, q) - Math.min(0.4, Math.abs(p.u - q.u) / 1000);
      if (g < 0.6 || (best && g <= best.g)) continue;
      const reihe = zeilen[p.side];
      let us = null;
      if (gleichBreit) {
        if (!passt(q, p, p.u - q.w / 2) || !passt(p, q, q.u - p.w / 2)) continue;
      } else {
        const [a, b] = [Math.min(p.i, q.i), Math.max(p.i, q.i)];
        if (reihe.slice(a, b + 1).some((h) => h.fest)) continue;
        us = gerueckt(reihe, a, b, (i) => (i === p.i ? q : i === q.i ? p : reihe[i]));
        if (!us) continue;
      }
      best = { g, q, us };
    }
    return best;
  };
  const tausche = (p, { q, us }) => {
    const [a, b] = [inhalt(p), inhalt(q)];
    Object.assign(p, b);
    Object.assign(q, a);
    if (us) us.forEach((u, k) => (zeilen[p.side][Math.min(p.i, q.i) + k].u = u));
  };
  function* tauschrunde() {
    let n = 0;
    for (const [p] of alle.filter((h) => !h.fest).map((h) => [h, last(h, h)]).filter(([, l]) => l >= 1.5).sort((x, y) => y[1] - x[1])) {
      yield;
      if (last(p, p) < 1.5) continue;
      const t = besterTausch(p);
      if (!t) continue;
      tausche(p, t);
      n++;
    }
    return n;
  }
  for (let runde = 0; runde < 4 && (yield* tauschrunde()); runde++);
  // Wo kein Tausch mehr hilft, ein anderes Haus: das seltenste, das passt
  const zahl = new Map();
  for (const h of alle) zahl.set(h.basis, (zahl.get(h.basis) ?? 0) + 1);
  let neu = 0;
  for (const p of alle) {
    if (p.fest || last(p, p) < GEGENUEBER) continue;
    yield;
    let best = null;
    const alt = last(p, p);
    const reihe = zeilen[p.side];
    let ende = p.i;
    while (reihe[ende + 1]?.lauf === p.lauf) ende++;
    // (zuerst unter den Bausteinen, die im Ort schon stehen: Ein neuer muss erst gebaut werden)
    for (const da of [true, false]) {
      for (const e of yield* ersatz(p, da)) {
        const h = { ...p, ...e, basis: hausBasis(e.name), art: hausArt(e.name), roof: p.roof };
        const l = last(p, h) + 0.02 * (zahl.get(h.basis) ?? 0) + Math.abs(h.w - p.w) / 10;
        if (l > alt - 1 || (best && l >= best.l)) continue;
        const mehr = h.w - p.w;
        if (Math.abs(mehr) <= EPS || e.mittig) {
          if (passt(h, p, p.u - h.w / 2)) best = { l, h, us: null };
          continue;
        }
        // Ein breiteres, wo die Fugen zu beiden Seiten es fassen: Sie werden schmaler
        const [vor, nach] = [-1, 1].map((r) => {
          const o = reihe[p.i + r];
          return o?.lauf === p.lauf ? Math.abs(o.u - p.u) - (o.w + p.w) / 2 : 0;
        });
        if (mehr > 0 && vor + nach > mehr) {
          const u = p.u + ((nach - vor) * mehr) / (2 * (vor + nach));
          if (passt(h, p, u - h.w / 2)) best = { l, h, us: [u] };
          continue;
        }
        // … oder wo die Strecke noch Platz hat, bei einem schmaleren rückt der Rest nach
        if (mehr < -(EINZELN.has(p.basis) ? SCHMALER_EINZELN : SCHMALER) || reihe[ende].u + reihe[ende].w / 2 + mehr > p.bis || reihe.slice(p.i, ende + 1).some((q) => q.fest)) continue;
        const us = gerueckt(reihe, p.i, ende, (i) => (i === p.i ? h : reihe[i]));
        if (us) best = { l, h, us };
      }
      if (best) break;
    }
    if (!best) continue;
    zahl.set(p.basis, zahl.get(p.basis) - 1);
    zahl.set(best.h.basis, (zahl.get(best.h.basis) ?? 0) + 1);
    // (seine Farbe behält der Platz, wenn das neue Haus sie tragen kann)
    const f = farben(best.h.name);
    if (!f.includes(best.h.tint)) best.h.tint = f[p.i % f.length];
    Object.assign(p, inhalt(best.h));
    best.us?.forEach((u, k) => (reihe[p.i + k].u = u));
    neu++;
  }
  if (neu) yield* tauschrunde();
  // Stehen doch zwei gleiche nebeneinander (eine lange Zeile im Dorf hat nur fünf Arten), dann nie in derselben Farbe
  for (const s of [1, -1]) for (let i = 1; i < zeilen[s].length; i++) {
    const [v, h, n] = [zeilen[s][i - 1], zeilen[s][i], zeilen[s][i + 1]];
    if (h.art !== v.art || h.tint !== v.tint || !stoert(v, h, 1)) continue;
    const ziel = h.fest ? v : h;
    if (ziel.fest) continue;
    const f = farben(ziel.name).filter((c) => c !== ziel.tint);
    const l = f.filter((c) => c !== (ziel === h ? n : zeilen[s][i - 2])?.tint);
    if (f.length) ziel.tint = (l.length ? l : f)[i % (l.length || f.length)];
  }
}
