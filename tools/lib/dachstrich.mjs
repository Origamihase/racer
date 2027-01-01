// Striche auf dem Dach: Läuft ein Gesims, eine Mauer oder ein Balken quer über die Ziegel?
//
// Ein Gesims steht 10 bis 30 cm vor der Wand. Dort ist das Dach schon tiefer als an der Wand, bei steilen Dächern um mehr als die Plattendicke. Endet
// das Gesims auf Höhe der Wandkrone, kommt es oben aus dem Dach heraus: ein heller Streifen auf den Ziegeln, darunter noch einmal eine Reihe Dach und
// die Traufe. Dasselbe passiert am Giebel mit dem schrägen Balken unter dem Ortgang und an Wänden, die breiter sind als ihr Dach. Bis zum 1.1.2027 war
// das an 32 Bauwerken so, zusammen auf zwei Kilometern (Code-Audit 11, Runde 84). ragtHeraus (hausblick.mjs) sucht Spitzen und Ecken, koplanar-test
// Flächen in einer Ebene.
//
// Beim Beheben gehören Gesims und Giebel zusammen: Die Wand reicht bis zum Fuß des Giebels (y von gable), das Gesims endet darunter in der Dachplatte.
// Wer nur das Gesims tiefer setzt, öffnet zwischen Wand und Giebel einen Spalt.
//
// Ein Strich ist die Oberkante eines Bauteils, das die Dachfläche durchstößt, höchstens hoch Meter darüber steht und auf beiden Seiten wieder freies
// Dach hat. Gesucht wird nur nah am Rand und längs dazu: waagerecht über der Traufe oder in Falllinie neben dem Ortgang. Leitern, Schneefänge, Grate
// und Rippen fallen so heraus, Rinnen und Traufbretter am Rand auch (unter ihnen kommt kein Dach mehr).
const ACHSEN = [0, 1, 2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (a, r, s) => [a[0] + r[0] * s, a[1] + r[1] * s, a[2] + r[2] * s];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const eins = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

/** Liegt q (in der Ebene von t) im Dreieck t? */
function drin(t, q) {
  const h = sub(q, t.p[0]);
  const [uu, uw, ww, hu, hw] = [dot(t.u, t.u), dot(t.u, t.w), dot(t.w, t.w), dot(h, t.u), dot(h, t.w)];
  const D = uu * ww - uw * uw;
  const [x, y] = [(ww * hu - uw * hw) / D, (uu * hw - uw * hu) / D];
  return x >= -1e-4 && y >= -1e-4 && x + y <= 1.0001;
}

/**
 * Alle Striche eines Bausteins (netz aus hausblick.mjs): [{ laenge (m), mm (größte Höhe über dem Dach), m (Ort), wer }], ab der Länge ab.
 * hoch: So weit darf die Oberkante über dem Dach stehen (m), rand: so nah liegt der Rand des Dachs.
 */
export function striche({ tris, strahl, umkreis }, { hoch = 0.45, ab = 1.5, rand = 1.2 } = {}) {
  const daecher = tris.filter((t) => t.n[1] > 0.15 && t.n[1] < 0.985 && t.a > 0.8 && t.hi[1] > 1.8);
  // Dachflächen aus mehreren Dreiecken: nach Richtung und Abstand sortiert
  const ebenen = new Map();
  for (const d of daecher) {
    d.eb = [d.n.map((v) => Math.round(v * 200)).join(), Math.round(dot(d.n, d.p[0]) * 50)];
    const k = d.eb.join('|');
    if (!ebenen.has(k)) ebenen.set(k, []);
    ebenen.get(k).push(d);
  }
  const gruppen = new Map();
  for (const d of daecher) {
    const m = ACHSEN.map((k) => (d.lo[k] + d.hi[k]) / 2);
    const r = eins([d.n[0], Math.max(d.n[1], 0.3), d.n[2]]); // (dorthin muss der Blick frei sein)
    const quer = eins([d.n[2], 0, -d.n[0]]); // waagerecht im Dach
    const ab1 = kreuz(quer, d.n);
    const fall = ab1[1] < 0 ? ab1 : ab1.map((v) => -v); // in Falllinie nach unten
    let flaeche = null;
    /** Vom Fuß f in Richtung q: Kommt nach höchstens 70 cm wieder freies Dach? Wenn ja { weit: so viel Dach liegt dort (bis rand), ende: dann hört es auf }. */
    const weiter = (f, q, ortgang) => {
      flaeche ??= [-1, 0, 1].flatMap((s) => ebenen.get(`${d.eb[0]}|${d.eb[1] + s}`) ?? []);
      let [frei, offen] = [0, false];
      for (let w = 0.03; w <= rand; w += 0.03) {
        const p = plus(f, q, w);
        // (am Ortgang hört das Dach auf. An einer Kuppel geht es mit der nächsten Fläche weiter: Dort liegen Rippen und Falze)
        if (!flaeche.some((x) => drin(x, p))) return offen && { weit: w, ende: !ortgang || !strahl(plus(plus(f, q, w + 0.1), d.n, 0.25), d.n.map((v) => -v), 0.5) };
        if (!offen && w <= 0.7) { frei = strahl(plus(p, d.n, 0.004), r, 1) ? 0 : frei + 1; offen = frei > 1; }
        if (!offen && w > 0.7) return false;
      }
      return offen && { weit: rand, ende: false };
    };
    for (const t of umkreis(m, Math.max(...ACHSEN.map((k) => d.hi[k] - d.lo[k])) / 2)) {
      if (t === d || t.a < 0.002 || dot(t.n, d.n) > 0.97 || ACHSEN.some((k) => d.lo[k] > t.hi[k] + 0.01 || d.hi[k] < t.lo[k] - 0.01)) continue;
      const h = t.p.map((v) => dot(sub(v, d.p[0]), d.n));
      // (es muss durch das Dach gehen: Was nur darauf liegt, ist ein Aufbau)
      if (Math.min(...h) > -0.02 || Math.max(...h) < 0.002 || Math.max(...h) > hoch) continue;
      for (const i of ACHSEN) {
        const j = (i + 1) % 3;
        if (Math.max(h[i], h[j]) < 0.0015 || Math.min(h[i], h[j]) < -0.05) continue;
        const k = sub(t.p[j], t.p[i]);
        const l = Math.hypot(...k);
        const e = plus(k, d.n, -dot(k, d.n));
        if (l < 0.4 || Math.hypot(...e) < 0.01) continue; // (Pfosten und Stifte sind kein Strich)
        const laengs = Math.abs(dot(eins(e), quer));
        if (laengs > 0.1 && laengs < 0.995) continue; // weder an der Traufe entlang noch am Ortgang
        const n = Math.max(1, Math.ceil(l / 0.08));
        for (let z = 0; z < n; z++) {
          const p = plus(t.p[i], k, (z + 0.5) / n);
          const hp = dot(sub(p, d.p[0]), d.n);
          const fuss = plus(p, d.n, -hp);
          if (hp < 0.002 || !drin(d, fuss) || strahl(plus(p, d.n, 0.004), r, 6)) continue;
          const [a, c] = laengs > 0.5 ? [weiter(fuss, fall), weiter(fuss, fall.map((v) => -v))] : [weiter(fuss, quer, true), weiter(fuss, quer.map((v) => -v), true)];
          // (so breit muss das Dach sein: Auf einer dicken Giebelwand darf die Abdeckung liegen)
          if (!a || !c || !(a.ende || (laengs < 0.5 && c.ende)) || Math.max(a.weit, c.weit) < 0.7) continue;
          const key = t.wer.split(' < ').slice(0, 2).join(' < ') + '|' + d.n.map((v) => (v * 20).toFixed(0)).join();
          if (!gruppen.has(key)) gruppen.set(key, { laenge: 0, mm: 0, m: null, wer: t.wer, dach: d.wer });
          const g = gruppen.get(key);
          g.laenge += l / n;
          if (hp * 1000 > g.mm) [g.mm, g.m] = [hp * 1000, p];
        }
      }
    }
  }
  return [...gruppen.values()].filter((g) => g.laenge >= ab);
}
