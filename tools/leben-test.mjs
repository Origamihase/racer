// Prüft, wie sich die Menschen in den Orten bewegen und wie sie ins Bild kommen (kit/leben.js, kit/haltung.js):
// node tools/leben-test.mjs
//
// Michael 23.12.2026: „Ja, die Welt im Spiel soll auch in den Städten lebendig werden“ und „Versuche auch die NPCs optisch zu
// verbessern, ohne das die Leistung darunter leidet.“
//
// 1. Schritte: Wer geht, rennt, anläuft, stehen bleibt oder sich umdreht, dessen Fuß steht am Boden still, bis er sich hebt, auch
//    in Kurven (vorher rutschte er über ein Drittel des Wegs), steckt nicht im Pflaster und reicht bis dorthin. Beim Gehen ist
//    immer ein Fuß unten. Ebenso die Pfoten der Hunde. Wer steht, dessen Füße bewegen sich nicht.
// 2. Unterwegs, in ganzen Orten zwei Minuten lang: Niemand springt oder geht seitwärts, niemand läuft durch einen anderen, Kinder
//    bleiben an der Hand, auf jeder Straßenseite gehen Leute in beide Richtungen.
// 3. Nichts ruckt: Kein Körperteil springt von einem Bild zum nächsten, auch nicht, wenn der Wagen vorbeikommt.
// 4. Der Wagen kommt: Wer ihn sehen kann, schaut hin, einige winken, niemand verdreht den Hals. Schirme sind nur bei Regen offen.
// 5. Zeichnen, auf einer Fahrt durch ganze Orte: Was auf der Karte liegt (nachgebaut: nur die angemeldeten Stücke kommen an), ist
//    genau, was jeder gerade tut. Niemand fehlt, keine Ecke gehört zu jemand anderem, jeder hat die Form für seinen Abstand, die
//    Hüllen sind groß genug, unter jedem liegt ein Bodenfleck, und am Ende sind alle Plätze wieder frei. Rückspiegel, Hauptbild und
//    Schattenkarte zeichnen je nur, wen sie brauchen. Jedes Bild hängt nur von der Zeit ab, nicht von der Fahrt davor.
// 6. Kosten: So viele Ecken rechnet und lädt ein Bild, in so vielen Stücken, so viele Dreiecke zeichnet es höchstens. Alle Leute
//    eines Orts haben dieselben Felder in derselben Reihenfolge (sonst sucht der Browser sie in jedem Bild einzeln).
// 7. Im gebauten Ort: Alle Menschen des Plans leben, keiner steht dazu noch starr in den Ortsstücken.
// 8. Was jemand links trägt, bleibt unten, auch wenn er filmt, winkt oder jubelt: Ein Stock reicht von der Hand zum Boden und wird
//    nicht länger, Tasche und Leine hängen nicht vor dem Gesicht. Gewinkt wird mit der freien Hand, nie mit der am Schirm.
//
// Wo sie gehen und stehen, prüft tools/gehende-test.mjs, wie sie aussehen, tools/menschen-test.mjs.
import { installDom } from './lib/fakedom.mjs';

installDom();

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { figurNetz, gelenkig, GELENK, GELENKE } = await import('../src/world/kit/figur.js');
const { NETZE, LEBEN, TUT, besetze, stellung, stelleAuf, lebt } = await import('../src/world/kit/leben.js');
const { bahn } = await import('../src/world/kit/stadtleben.js');
const HA = await import('../src/world/kit/haltung.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { leuteIn } = await import('./lib/figuren.mjs');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
// NUR=3,5 lässt nur diese Teile laufen (Zeichnen und Kosten sind zusammen Teil 5)
const NUR = process.env.NUR?.split(',');
const teil = (n) => !NUR || NUR.includes(String(n));

const { H } = HA;
const city = createCityKit(W);
const kurz = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

const h = HA.neueHaltung();
const o = {};
const B = HA.neueGelenke();
/** w zur Zeit t: Haltung in h, Ort in o, Gelenke in B (um den Ursprung, in seiner Grundgröße). */
function stell(w, t, carU = null, regen = 0) {
  stellung(w, t, carU, regen, h, o);
  stelleAuf(w, h, o, t, B);
}
/** Ort eines Gelenks (oder von Punkt p daran) in der Welt: x, Höhe, z. */
function ort(w, g, p = [0, 0, 0]) {
  const m = g * 12;
  const v = [0, 1, 2].map((i) => w.gross * (B[m + i * 3] * p[0] + B[m + i * 3 + 1] * p[1] + B[m + i * 3 + 2] * p[2] + B[m + 9 + i]));
  return [o.x + v[0], v[1], -o.u + v[2]];
}

// --- 1. Schritte -----------------------------------------------------------------------------------------------------
const FUESSE = [GELENK.fuL, GELENK.fuR];
const PFOTEN = [GELENK.hb1, GELENK.hb1 + 1, GELENK.hb1 + 2, GELENK.hb1 + 3];
const sohlen = new Map();
/** Die Ecken der Sohlen (oder Pfoten) an den Gelenken gs, je Gelenk [x, y, z]. */
function sohle(w, gs) {
  const key = `${w.look.hund && gs === PFOTEN ? w.look.hund : ''}`;
  const M = sohlen.get(w.look) ?? sohlen.set(w.look, {}).get(w.look);
  return (M[key + gs[0]] ??= gs.map((g) => {
    const alle = [];
    for (const teil of figurNetz(w.look, 0).teile) for (const [gg, von, bis] of teil.zuege) if (gg === g) for (let e = von; e < bis; e++) alle.push([teil.p[e * 3], teil.p[e * 3 + 1], teil.p[e * 3 + 2]]);
    const y = Math.min(...alle.map((q) => q[1]));
    return alle.filter((q) => q[1] < y + 0.004);
  }));
}
/**
 * Verfolgt die Füße (gs) von w von t0 an T Sekunden lang: weg (m), rutsch (m, je Fuß am Boden der am wenigsten bewegte Punkt),
 * laengstes (m, am Stück), tief (m unter dem Boden), frei (Anteil der Zeit, in der keiner unten ist).
 */
function verfolge(w, gs, t0, T, dt = 1 / 90) {
  const S = sohle(w, gs);
  const an = () => gs.map((g, i) => S[i].map((p) => ort(w, g, p)));
  const unten = 0.005;
  const r = { weg: 0, rutsch: 0, laengstes: 0, tief: 0, frei: 0 };
  const lauf = gs.map(() => 0);
  let n = 0;
  stell(w, t0);
  let a = an();
  let [x, u] = [o.x, o.u];
  for (let t = t0 + dt; t < t0 + T; t += dt) {
    stell(w, t);
    const b = an();
    r.weg += Math.hypot(o.x - x, o.u - u);
    [x, u] = [o.x, o.u];
    let steht = 0;
    for (const [i, P] of a.entries()) {
      let still = Infinity;
      for (const [k, p] of P.entries()) {
        const q = b[i][k];
        r.tief = Math.max(r.tief, -q[1]);
        if (p[1] < unten && q[1] < unten) still = Math.min(still, Math.hypot(q[0] - p[0], q[2] - p[2]));
      }
      if (still < Infinity) {
        steht++;
        r.rutsch += still;
        lauf[i] += still;
        r.laengstes = Math.max(r.laengstes, lauf[i]);
      } else lauf[i] = 0;
    }
    n++;
    if (!steht) r.frei++;
    a = b;
  }
  r.frei /= n;
  return r;
}
if (teil(1)) {
  // (Rechteck mit scharfen Ecken: enger als jede echte Kehre)
  const RUNDE = [[0, 0, 1], [0, 9, 1], [1.2, 9, 1], [1.2, 0, 1]];
  const wer = [];
  for (const [art, i] of ['mann', 'frau', 'frau2', 'opa', 'oma', 'kind', 'gassi', 'fan', 'polizei', 'adventfrau', 'adventkind'].map((q, k) => [q, k])) {
    for (const grad of [2, 24]) {
      const wie = { art, x: 0, y: 0, u: 0, yaw: 0, tut: 'geht', seed: 101 + i * 7 + grad };
      wer.push(['auf der Runde', { ...wie, bahn: bahn(RUNDE, 0.9 + 0.05 * i), s0: i }, grad]);
      wer.push(['hin und her', { ...wie, weg: { a: 0, b: 5 + i * 0.7, cadence: 0.95, pause: 1.2, spin: i % 2 ? 1 : -1, off: 0 } }, grad]);
    }
  }
  for (const seed of [3, 4, 5]) for (const fang of [undefined, 1]) wer.push(['rennt', { art: 'kind', x: 0, y: 0, u: 0, yaw: 0, tut: 'geht', eile: true, seed, fang, bahn: bahn([[0, 0, 1], [0, 14, 1], [7, 14, 1], [7, 0, 1]], 2.2), s0: seed }, 14]);
  const S = { fuss: 0, laengstes: 0, tief: 0 };
  for (const [wie, w, grad] of wer) {
    besetze(w, grad);
    const name = `${w.art} ${wie}, ${grad} °C`;
    const T = w.weg ? w.T : 9;
    const r = verfolge(w, FUESSE, 0, T);
    const anteil = r.rutsch / r.weg;
    S.fuss = Math.max(S.fuss, anteil);
    S.laengstes = Math.max(S.laengstes, r.laengstes);
    S.tief = Math.max(S.tief, r.tief);
    ok(r.weg > 5, `${name}: kommt nur ${r.weg.toFixed(1)} m weit`);
    ok(anteil < 0.02, `${name}: Die Füße rutschen über ${(anteil * 100).toFixed(1)} % des Wegs`);
    ok(r.laengstes < (w.eile ? 0.04 : 0.025), `${name}: Ein Fuß rutscht ${(r.laengstes * 100).toFixed(1)} cm am Stück`);
    ok(r.tief < 0.004, `${name}: Ein Fuß steckt ${(r.tief * 1000).toFixed(0)} mm im Boden`);
    ok(w.eile ? r.frei > 0.1 && r.frei < 0.4 : r.frei < 0.01, `${name}: ${(r.frei * 100).toFixed(0)} % der Zeit kein Fuß am Boden`);
  }
  // Wer steht, verlagert das Gewicht, aber seine Füße bleiben, wo sie sind
  let steht = 0;
  for (const tut of ['steht', 'winkt', 'jubelt', 'trinkt', 'filmt', 'spielt', 'schild']) {
    const w = { art: tut === 'spielt' ? 'musik' : tut === 'trinkt' ? 'adventmann' : 'fan', x: 0, y: 0, u: 0, yaw: 0.4, tut, seed: 17 };
    besetze(w, 9);
    const s0 = FUESSE.map(() => null);
    for (let t = 0; t < 40; t += 0.2) {
      stell(w, t, 30 - t * 2);
      for (const [i, g] of FUESSE.entries()) {
        const p = ort(w, g);
        s0[i] ??= p;
        steht = Math.max(steht, Math.hypot(...p.map((v, k) => v - s0[i][k])));
      }
    }
  }
  ok(steht < 0.004, `Wer steht, dessen Füße wandern bis zu ${(steht * 1000).toFixed(0)} mm`);
  console.log(`Schritte von ${wer.length} Leuten: Füße rutschen höchstens über ${(S.fuss * 100).toFixed(1)} % des Wegs (${(S.laengstes * 100).toFixed(1)} cm am Stück), stecken höchstens ${(S.tief * 1000).toFixed(1)} mm im Boden`);
}

// --- 2. Unterwegs ----------------------------------------------------------------------------------------------------
const ORTE = [leuteIn(city, 'Fulda'), leuteIn(city, 'Hanau', { winter: 'winter', grad: 2 }), leuteIn(city, 'Erlensee'), leuteIn(city, 'Birx')];
if (teil(2)) {
  const eng = [9, ''];
  const pfoten = [];
  let haende = 0;
  let paare = 0;
  let schnell = 0;
  // Zürich: Am schrägen Bordstein der großen Brunneninsel kamen sich zwei Paare bis auf 22 cm nahe.
  const unterwegs = [...ORTE, leuteIn(city, 'Zürich', { grad: 22, uhr: 720 })];
  for (const { name, ws } of unterwegs) {
    const gehend = ws.filter((w) => w.bahn || w.weg);
    ok(gehend.length > ws.length * 0.35, `${name}: nur ${gehend.length} von ${ws.length} Leuten sind unterwegs`);
    // Nur an der Engstelle hintereinander. Auf jeder Runde muss das Paar auch wieder
    // nebeneinander Platz haben. Kinder an der Hand nutzen die schmalere Spur.
    for (const w of gehend) if (w.bahn && w.quer > 0.1) {
      const breite = w.hand ? w.bahn.H : w.bahn.E;
      ok(breite.some((b) => b >= 0.85), `${name}: Paar bleibt die ganze Runde hintereinander`);
    }
    // beide Richtungen auf jeder Straßenseite
    for (const seite of [1, -1]) {
      const richtung = [0, 0];
      for (const w of gehend) {
        stell(w, 5);
        if (Math.sign(o.x - (STREET.curbL + STREET.curbR) / 2) === seite && Math.abs(Math.cos(o.yaw)) > 0.8) richtung[Math.cos(o.yaw) > 0 ? 0 : 1]++;
      }
      ok(richtung[0] > 0 && richtung[1] > 0, `${name}: ${seite > 0 ? 'rechts' : 'links'} gehen ${richtung.join(' hin und ')} zurück`);
    }
    // Hunde: Auf dem echten Weg stehen ihre Pfoten am Boden still, bis auf ein Stück in den Kehren
    for (const w of gehend.filter((q) => q.look.hund && q.bahn)) {
      const p = verfolge(w, PFOTEN, 0, 12, 1 / 120);
      const anteil = p.rutsch / p.weg / 2;
      pfoten.push(anteil);
      ok(anteil < 0.16, `${name}: Die Pfoten (${w.look.hund}) rutschen über ${(anteil * 100).toFixed(0)} % des Wegs`);
      ok(p.tief < 0.004 && p.frei < 0.05, `${name}: Die Pfoten (${w.look.hund}) stecken ${(p.tief * 1000).toFixed(0)} mm im Boden, ${(p.frei * 100).toFixed(0)} % der Zeit ist keine unten`);
    }
    const dt = 0.1;
    const davor = ws.map(() => null);
    const dort = ws.map(() => [0, 0, 0]);
    const paar = new Map();
    for (const w of ws) if (w.halt) paar.set(w.hand, [...(paar.get(w.hand) ?? []), w]);
    for (let t = 0; t < 120; t += dt) {
      for (const [i, w] of ws.entries()) {
        if (t && !w.bahn && !w.weg) continue;
        stellung(w, t, null, 0, h, o);
        const [x, u, yaw] = [o.x, o.u, o.yaw];
        const v = davor[i];
        if (v) {
          const d = Math.hypot(x - v[0], u - v[1]);
          const tempo = d / dt;
          schnell = Math.max(schnell, tempo / (w.v ?? w.bahn.v));
          ok(tempo < (w.fang !== undefined ? 2.2 : 1.6) * (w.v ?? w.bahn.v), `${name}: ${w.art} springt bei ${t.toFixed(1)} s ${d.toFixed(2)} m weit`);
          ok(Math.abs(kurz(yaw - v[2])) < 0.75, `${name}: ${w.art} dreht sich bei ${t.toFixed(1)} s um ${((Math.abs(kurz(yaw - v[2])) * 180) / Math.PI).toFixed(0)}° in 0,1 s`);
          // (Blick yaw: 0 schaut nach +z, das ist −u)
          const blick = v[2] + kurz(yaw - v[2]) / 2;
          if (tempo > 0.4) ok((Math.sin(blick) * (x - v[0]) - Math.cos(blick) * (u - v[1])) / d > 0.45, `${name}: ${w.art} geht bei ${t.toFixed(1)} s seitwärts`);
        }
        davor[i] = [x, u, yaw];
        dort[i][0] = x;
        dort[i][1] = u;
      }
      // Wer sich zu nahe kommt: der Reihe nach längs der Straße
      if (Math.round(t / dt) % 2) continue;
      const reihe = ws.map((_, i) => i).sort((a, b) => dort[a][1] - dort[b][1]);
      for (let a = 0; a < reihe.length; a++) {
        const p = ws[reihe[a]];
        for (let b = a + 1; b < reihe.length && dort[reihe[b]][1] - dort[reihe[a]][1] < 0.6; b++) {
          const q = ws[reihe[b]];
          if (!(p.bahn || p.weg || q.bahn || q.weg)) continue;
          const d = Math.hypot(dort[reihe[a]][0] - dort[reihe[b]][0], dort[reihe[a]][1] - dort[reihe[b]][1]);
          if (d < eng[0]) [eng[0], eng[1]] = [d, `${p.art} und ${q.art} in ${name} bei ${t.toFixed(1)} s`];
          ok(d > 0.3, `${name}: ${p.art} und ${q.art} laufen bei ${t.toFixed(1)} s ineinander (${d.toFixed(2)} m, u ${dort[reihe[a]][1].toFixed(0)})`);
        }
      }
      // Hand in Hand: Beide Hände treffen sich, wo sie nebeneinander gehen
      if (Math.round(t / dt) % 10) continue;
      for (const [a, b] of paar.values()) {
        const hand = [a, b].map((w) => {
          stell(w, t);
          const p = HA.handOrt(w.K, B, w.halt.sx).map((v) => v * w.gross);
          return [o.x + p[0], p[1], -o.u + p[2], o.eng];
        });
        if (hand[0][3] > 0.05 || hand[1][3] > 0.05) continue;
        paare++;
        const d = Math.hypot(...[0, 1, 2].map((k) => hand[0][k] - hand[1][k]));
        haende = Math.max(haende, d);
        ok(d < 0.12, `${name}: ${a.art} und ${b.art} halten sich bei ${t.toFixed(0)} s nicht an der Hand (${(d * 100).toFixed(0)} cm)`);
      }
    }
  }
  ok(paare > 100, `nur ${paare} Paare Hand in Hand angesehen`);
  console.log(`Unterwegs in ${unterwegs.map(({ name, ws }) => `${name} (${ws.length})`).join(', ')}: am engsten ${eng[0].toFixed(2)} m (${eng[1]}), höchstens ${schnell.toFixed(2)}-mal so schnell wie im Schritt, Hände höchstens ${(haende * 100).toFixed(0)} cm auseinander (${paare}-mal angesehen), Pfoten von ${pfoten.length} Hunden rutschen über ${((100 * pfoten.reduce((a, b) => a + b, 0)) / pfoten.length).toFixed(1)} % des Wegs`);
}

// --- 3. Nichts ruckt, 4. Der Wagen kommt --------------------------------------------------------------------------------
if (teil(3)) {
  // Punkte, an denen man einen Sprung sieht: alle Gelenke, dazu Gesicht, Hände, Schuhspitzen
  const TEILE = [...Array.from({ length: GELENKE }, (_, g) => [g, [0, 0, 0]]), [GELENK.kopf, [0, 0.15, 0.2]], [GELENK.uaL, [0, -0.2, 0]], [GELENK.uaR, [0, -0.2, 0]], [GELENK.fuL, [0, -0.05, 0.12]], [GELENK.fuR, [0, -0.05, 0.12]]];
  // (Rock, Schoß und was jemand in der Hand hat, gibt es nicht an jedem: nur prüfen, was gebaut ist)
  const gelenkeVon = (w) => new Set(figurNetz(w.look, 0).teile.flatMap((t) => t.zuege.map(([q]) => q)));
  const an = (w) => {
    const g = gelenkeVon(w);
    return TEILE.filter(([q]) => g.has(q));
  };
  let hals = 0;
  let groesster = 0;
  let schauen = [0, 0];
  let winken = 0;
  let gewinkt = 0;
  const { ws, name } = ORTE[0];
  for (const [i, w] of ws.entries()) {
    const T = an(w);
    const t0 = (i % 17) * 3.1;
    stell(w, t0 + 4);
    const u4 = o.u;
    // (der Wagen fährt nach vier Sekunden an ihm vorbei; jeder zweite mit Schirm hat ihn dabei offen)
    const nass = w.look.schirm && i % 2 ? 1 : 0;
    const bei = (t) => {
      stell(w, t, u4 + 14 * (t - t0 - 4), nass);
      return T.map(([g, p]) => ort(w, g, p));
    };
    let a = bei(t0);
    let gesehen = false;
    for (let k = 1; k <= 300; k++) {
      const t = t0 + k / 30;
      const b = bei(t);
      hals = Math.max(hals, Math.abs(kurz(h[H.ky] - h[H.ry])));
      if (h[H.hL + 1] > 0.3 || h[H.hR + 1] > 0.3) gesehen = true;
      // Ein Sprung bleibt, wie fein man auch hinsieht; eine schnelle Bewegung wird dabei klein
      const weit = Math.max(...a.map((p, j) => Math.hypot(p[0] - b[j][0], p[1] - b[j][1], p[2] - b[j][2])));
      if (weit > 0.08) {
        let [lo, hi, pl, ph] = [t - 1 / 30, t, a, b];
        let d = weit;
        let wo = 0;
        for (let q = 0; q < 6; q++) {
          const mi = (lo + hi) / 2;
          const pm = bei(mi);
          const ab = (P, Q) => P.reduce((m, p, j) => {
            const e = Math.hypot(p[0] - Q[j][0], p[1] - Q[j][1], p[2] - Q[j][2]);
            return e > m[0] ? [e, j] : m;
          }, [0, 0]);
          const [d1, d2] = [ab(pl, pm), ab(pm, ph)];
          if (d1[0] > d2[0]) [hi, ph, d, wo] = [mi, pm, ...d1];
          else [lo, pl, d, wo] = [mi, pm, ...d2];
        }
        groesster = Math.max(groesster, d);
        ok(d < 0.02, `${name}: ${w.art} (${w.tut}) ruckt bei ${t.toFixed(2)} s: Gelenk ${T[wo][0]} springt ${(d * 100).toFixed(0)} cm`);
      }
      a = b;
    }
    if ((w.winkt || w.tut === 'winkt' || w.tut === 'jubelt') && w.neugier === 1 && !w.eile) {
      winken++;
      if (gesehen) gewinkt++;
    }
    // Schaut er hin, wenn der Wagen kurz vor ihm ist?
    if (w.neugier < 1 || w.hoert || w.eile || w.tut === 'sitzt' || w.tut === 'filmt' || w.look.telefon) continue;
    stell(w, 20, w.u - 5);
    const rel = kurz(Math.atan2(STREET.lane - o.x, o.u - (w.u - 5)) - o.yaw);
    if (Math.abs(rel) > 1.1 || w.bahn || w.weg) continue;
    schauen[0]++;
    if (Math.abs(kurz(h[H.ky] - rel)) < 0.35) schauen[1]++;
  }
  ok(hals < 1.5, `Jemand verdreht den Hals um ${((hals * 180) / Math.PI).toFixed(0)}° gegen den Rumpf`);
  ok(schauen[0] > 10 && schauen[1] >= 0.9 * schauen[0], `Der Wagen kommt: Nur ${schauen[1]} von ${schauen[0]} Leuten schauen hin`);
  // (wer mit dem Rücken zu ihm steht, nicht)
  ok(winken > 10 && gewinkt > winken * 0.85, `Der Wagen kommt: Nur ${gewinkt} von ${winken} winken`);
  // Schirme: bei Regen offen, sonst zu
  const mit = ws.filter((w) => w.look.schirm);
  const erwachsen = ws.filter((w) => !/kind/.test(w.art) && w.tut !== 'sitzt');
  ok(mit.length > erwachsen.length * 0.2, `nur ${mit.length} von ${erwachsen.length} Erwachsenen haben einen Schirm dabei`);
  for (const w of mit) {
    for (const regen of [0, 1]) {
      stell(w, 7, null, regen);
      const m = GELENK.schirm * 12;
      const offen = Math.hypot(B[m + 1], B[m + 4], B[m + 7]);
      ok(Math.abs(offen - regen) < 0.01, `${name}: ${w.art} hat den Schirm bei ${regen ? 'Regen' : 'trockenem Wetter'} zu ${(offen * 100).toFixed(0)} % offen`);
      const hand = HA.handOrt(w.K, B, -1).map((v) => v * w.gross);
      if (regen) ok(Math.hypot(...hand.map((v, k) => v - ort(w, GELENK.schirm)[k] + [o.x, 0, -o.u][k])) < 0.06, `${name}: ${w.art} hält den Schirm nicht in der Hand`);
    }
  }
  // Ohne Gedächtnis: Zur selben Zeit steht jeder gleich, egal was vorher war
  for (const w of ws.filter((_, i) => i % 5 === 0)) {
    stell(w, 47.3, 200, 0.5);
    const [h1, B1, da] = [h.slice(), B.slice(), gelenkeVon(w)];
    for (const t of [3, 260.2, 12]) stell(ws[(ws.indexOf(w) + Math.round(t)) % ws.length], t, 100);
    stell(w, 47.3, 200, 0.5);
    ok(h1.every((v, i) => v === h[i]) && B1.every((v, i) => v === B[i] || !da.has(Math.floor(i / 12))), `${name}: ${w.art} (${w.tut}) steht zur selben Zeit anders da als vorher`);
  }
  console.log(`${ws.length} Leute in ${name}, der Wagen fährt vorbei: ${schauen[1]} von ${schauen[0]} schauen hin, ${gewinkt} von ${winken} winken, der Kopf dreht sich höchstens ${((hals * 180) / Math.PI).toFixed(0)}° gegen den Rumpf, ${mit.length} Schirme, größter Sprung ${(groesster * 100).toFixed(1)} cm`);
}

// --- 5. Zeichnen, 6. Kosten ---------------------------------------------------------------------------------------------
/** Kamera wie im Spiel: Ort (x, u) und Blick (rx, ru) im Ort, y Höhe. */
const kamera = (rowLod) => ({ userData: { rowLod }, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } });
const richte = (k, x, u, rx, ru) => {
  const e = k.matrixWorld.elements;
  [e[12], e[13], e[14], e[8], e[10]] = [x, 1.2, -u, -rx, ru];
};
/**
 * Die Grafikkarte: Von jedem Netz kommt nur an, was angemeldet ist (three.js WebGLAttributes.updateBuffer), und nur, wenn es
 * sichtbar ist. geladen: Bytes je Bild, stuecke: in so vielen Aufrufen.
 */
class Karte {
  constructor() {
    this.da = new Map();
    this.geladen = 0;
    this.stuecke = 0;
  }

  nimm(mesh) {
    if (!mesh.visible) return;
    const g = mesh.geometry;
    for (const at of [...Object.values(g.attributes), g.index]) {
      const alt = this.da.get(at);
      if (alt && alt.version === at.version) continue;
      if (!alt) this.da.set(at, { array: at.array.slice(), version: at.version });
      else {
        for (const { start, count } of at.updateRanges.length ? at.updateRanges : [{ start: 0, count: at.array.length }]) {
          alt.array.set(at.array.subarray(start, start + count), start);
          this.geladen += count * at.array.BYTES_PER_ELEMENT;
          this.stuecke++;
        }
        alt.version = at.version;
        at.clearUpdateRanges();
      }
      at.onUploadCallback();
    }
  }
}
const P0 = [];
/** Alle Ecken von w in der Form lod, wie stell ihn zuletzt hingestellt hat, in der Welt des Orts. */
function eckenVon(w, lod) {
  const g = w.fig.netze[lod];
  const P = (P0[g.n] ??= new Float32Array(g.n * 3));
  const N = (P0[-g.n] ??= new Float32Array(g.n * 3));
  let v = 0;
  const G = B.slice();
  for (let i = 0; i < G.length; i += 12) {
    for (let k = 0; k < 12; k++) G[i + k] *= w.gross;
    G[i + 9] += o.x;
    G[i + 10] += w.y;
    G[i + 11] -= o.u;
  }
  for (const teil of g.teile) {
    gelenkig(teil, G, P, N, v);
    v += teil.n;
  }
  return P;
}
/** Sieht sich an, was im Bild zur Zeit t auf der Karte liegt. a: Auge wie towns.js, wagen: u des Wagens. */
function pruefeBild(ort_, karte, t, wagen, a, summe) {
  const { name, ws, gruppe } = ort_;
  const wo = `${name}, Wagen bei ${wagen.toFixed(0)} m`;
  const netze = NETZE.map((T) => gruppe.children.find((m) => m.name === T.name));
  const flecken = gruppe.children.find((m) => m.name === 'Bodenflecken');
  const belegt = netze.map(() => []);
  const zahl = NETZE.map(() => 0);
  let dreiecke = 0;
  const fern = [];
  for (const w of ws) {
    // wo er jetzt ist, und ob man ihn sehen müsste
    stellung(w, t, wagen, 0, h, o);
    const [dx, du] = [o.x - a.x, o.u - a.u];
    const d = Math.hypot(dx, du);
    const vorn = dx * a.rx + du * a.ru;
    const wer = `${wo}: ${w.art} (${w.tut}) ${d.toFixed(0)} m ${vorn < 0 ? 'hinter' : 'vor'} der Kamera`;
    if (w.zeigt < 0) {
      ok(!(vorn > 0 && d < 290), `${wer} fehlt`);
      ok(!(vorn < -2 && d < 100 && a.spiegel), `${wer} fehlt im Rückspiegel`);
      continue;
    }
    const T = NETZE[w.zeigt];
    zahl[w.zeigt]++;
    ok(vorn > 0 ? !T.hinten : vorn < -2 ? T.hinten : true, `${wer} steht im Netz „${T.name}“`);
    ok(d < T.bis * T.bleibt + 2.5, `${wer} steht im Netz „${T.name}“ (bis ${T.bis} m)`);
    if (!T.hinten && d < 120) fern.push([d, T.lod]);
    const g = w.fig.netze[T.lod];
    const { index, attributes } = netze[w.zeigt].geometry;
    const v0 = w.kachel * T.ecken;
    const i0 = w.kachel * T.liste;
    belegt[w.zeigt].push([w.kachel, w.kachel + Math.max(Math.ceil(g.n / T.ecken), Math.ceil(g.ecken / T.liste)), wer]);
    dreiecke += T.hinten ? 0 : g.ecken / 3;
    // seine Dreiecke zeigen auf seine eigenen Ecken
    const I = karte.da.get(index)?.array;
    const P = karte.da.get(attributes.position)?.array;
    ok(I && P, `${wer}: Netz „${T.name}“ nie hochgeladen`);
    if (!I || !P) continue;
    let fremd = 0;
    for (let e = 0; e < g.ecken; e++) if (I[i0 + e] < v0 || I[i0 + e] >= v0 + g.n) fremd++;
    ok(!fremd, `${wer}: ${fremd} Ecken seiner Dreiecke gehören jemand anderem`);
    // Farben sind angekommen
    const C = karte.da.get(attributes.color).array;
    let schwarz = 0;
    for (let e = v0; e < v0 + g.n; e++) if (!(C[e * 3] + C[e * 3 + 1] + C[e * 3 + 2] > 0)) schwarz++;
    ok(!schwarz, `${wer}: ${schwarz} Ecken ohne Farbe`);
    // er ist auf dem Stand seiner Reihe, und genau dieser Stand liegt auf der Karte
    const alt = t - w.takt;
    summe.alt = Math.max(summe.alt, alt);
    ok(alt < (w.ruhig && w.d > LEBEN.ruhig ? 2 : 1) / (w.neben ? LEBEN.traege : T.takt || 30) + 0.05, `${wer} bewegt sich seit ${alt.toFixed(2)} s nicht`);
    stell(w, w.takt, w.wagen);
    const soll = eckenVon(w, T.lod);
    let ab = 0;
    for (let k = 0; k < g.n * 3; k++) ab = Math.max(ab, Math.abs(soll[k] - P[v0 * 3 + k]));
    summe.ab = Math.max(summe.ab, ab);
    // (runde Form: Ihre neuen Ecken folgen den Normalen, und die sind im Spiel ganze Bytes)
    ok(ab < (T.lod === 2 ? 0.006 : 1e-4), `${wer}: Auf der Karte liegt er bis zu ${(ab * 100).toFixed(1)} cm daneben`);
    // die Hüllen sind groß genug: Was three.js wegen ihnen weglässt, ist wirklich nicht zu sehen
    const { boundingBox: q, boundingSphere: K } = netze[w.zeigt].geometry;
    let draussen = 0;
    for (let e = 0; e < g.n; e++) {
      const p = [P[(v0 + e) * 3], P[(v0 + e) * 3 + 1], P[(v0 + e) * 3 + 2]];
      if (p[0] < q.min.x || p[0] > q.max.x || p[1] < q.min.y - 0.02 || p[1] > q.max.y || p[2] < q.min.z || p[2] > q.max.z) draussen++;
      else if (Math.hypot(p[0] - K.center.x, p[1] - K.center.y, p[2] - K.center.z) > K.radius) draussen++;
    }
    ok(!draussen, `${wer}: ${draussen} Ecken außerhalb der Hülle`);
  }
  for (const [f, T] of NETZE.entries()) {
    const teile = belegt[f].sort((p, q) => p[0] - q[0]);
    for (let k = 1; k < teile.length; k++) ok(teile[k][0] >= teile[k - 1][1], `${teile[k][2]} und ${teile[k - 1][2]} teilen sich Plätze im Netz „${T.name}“`);
    ok(!(zahl[f] > (T.hoechstens ?? Infinity)), `${wo}: ${zahl[f]} Leute im Netz „${T.name}“`);
    summe.zahl[f] = Math.max(summe.zahl[f] ?? 0, zahl[f]);
    // Was niemandem gehört, sind leere Dreiecke
    const g = netze[f].geometry;
    const I = karte.da.get(g.index)?.array;
    const ende = teile.length ? teile.at(-1)[1] * T.liste : 0;
    ok(netze[f].visible === teile.length > 0, `${wo}: Netz „${T.name}“ mit ${teile.length} Leuten ist ${netze[f].visible ? '' : 'nicht '}sichtbar`);
    if (!I || !netze[f].visible) continue;
    ok(g.drawRange.start === 0 && g.drawRange.count >= ende, `${wo}: Netz „${T.name}“ zeichnet ${g.drawRange.count} statt ${ende} Einträge`);
    const frei = new Uint8Array(g.drawRange.count / T.liste).fill(1);
    for (const [von, bis] of teile) frei.fill(0, von, bis);
    let rest = 0;
    for (const [k, leer] of frei.entries()) if (leer) for (let e = k * T.liste; e < (k + 1) * T.liste; e += 3) if (I[e] !== I[e + 1] || I[e] !== I[e + 2]) rest++;
    ok(!rest, `${wo}: im Netz „${T.name}“ sind ${rest} Dreiecke von jemandem übrig, der nicht mehr da ist`);
    // Jeder Durchgang zeichnet, wen er sehen kann
    const voll = g.drawRange.count;
    const zeichnet = (k) => {
      netze[f].onBeforeRender(null, null, k);
      const n = g.drawRange.count;
      netze[f].onAfterRender();
      ok(g.drawRange.count === voll, `${wo}: Nach dem Zeichnen fehlt etwas im Netz „${T.name}“`);
      return n > 0;
    };
    ok(zeichnet(a.kamera) === !T.hinten, `${wo}: Das Hauptbild zeichnet „${T.name}“ ${T.hinten ? 'mit' : 'nicht'}`);
    ok(zeichnet(SPIEGEL) === !!T.hinten, `${wo}: Der Rückspiegel zeichnet „${T.name}“ ${T.hinten ? 'nicht' : 'mit'}`);
    ok(zeichnet(SEITE), `${wo}: Das Seitenfenster zeichnet „${T.name}“ nicht`);
    netze[f].onBeforeRender(null, null, T.hinten ? a.kamera : SPIEGEL);
    netze[f].onBeforeShadow();
    ok(g.drawRange.count === voll, `${wo}: Die Schattenkarte zeichnet „${T.name}“ nicht ganz`);
    ok(netze[f].castShadow === !T.ohneSchatten && netze[f].receiveShadow, `${wo}: Schatten von „${T.name}“`);
  }
  // die Nahen haben die genaueren Formen: Niemand ist gröber als jemand, der viel weiter weg ist
  fern.sort((p, q) => p[0] - q[0]);
  const RANG = { 2: 0, 0: 1, 1: 2, 3: 3 };
  for (let k = 0; k < fern.length; k++) for (let j = k + 1; j < fern.length; j++) if (fern[j][0] > fern[k][0] * 1.4 + 4 && fern[k][0] > 4) ok(RANG[fern[k][1]] <= RANG[fern[j][1]] || (fern[k][1] === 0 && fern[j][1] === 2), `${wo}: In ${fern[k][0].toFixed(0)} m steht jemand in gröberer Form als in ${fern[j][0].toFixed(0)} m`);
  // Bodenflecken: unter jedem, der nah genug ist und steht
  const F = karte.da.get(flecken.geometry.attributes.position)?.array;
  const n = flecken.visible ? flecken.geometry.drawRange.count / 6 : 0;
  const mitten = Array.from({ length: n }, (_, k) => [0, 2].map((q) => (F[k * 12 + q] + F[k * 12 + 6 + q]) / 2));
  for (const w of ws) {
    if (w.zeigt < 0 || w.tut === 'sitzt' || w.d > LEBEN.flecken - 1) continue;
    ok(mitten.some(([x, z]) => Math.hypot(x - w.ox, z + w.ou) < 0.02), `${wo}: ${w.art} (${w.tut}) hat keinen Bodenfleck`);
  }
  summe.dreiecke = Math.max(summe.dreiecke, dreiecke);
  summe.bilder++;
}
const SPIEGEL = kamera('spiegel');
const SEITE = kamera('seite');
/** Fahrt durch einen Ort: sicht 'cockpit' (Kamera im Wagen, mit Rückspiegel) oder 'drone' (10 m dahinter, ohne). */
function fahre(ort_, sicht, { tempo = 14, dt = 1 / 30, schnitt = 0 } = {}) {
  const { ws, gruppe, len, name } = ort_;
  const karte = new Karte();
  const summe = { alt: 0, ab: 0, zahl: [], dreiecke: 0, bilder: 0, tempo, ecken: [], figuren: [], bytes: [], stuecke: 0 };
  const k = kamera('');
  const a = { x: 0, u: 0, rx: 0, ru: 1, kamera: k, spiegel: sicht === 'cockpit' };
  let t = 30;
  let u = -330;
  let bild = 0;
  const position = gruppe.children.filter((m) => m.name.startsWith('Menschen ')).map((m) => m.geometry.attributes.position);
  const wurf = Math.random;
  let gezogen = 0;
  Math.random = () => (gezogen++, wurf());
  for (; u < len + 330; u += tempo * dt, t += dt, bild++) {
    if (schnitt && bild === schnitt) {
      // ein Schnitt: zurück an eine andere Stelle, in eine andere Richtung und zu einer anderen Zeit
      u -= 180;
      t += 25;
    }
    a.x = sicht === 'cockpit' ? STREET.eye : STREET.lane;
    a.u = sicht === 'cockpit' ? u : u - 10;
    const lenk = 0.12 * Math.sin(u / 40);
    [a.rx, a.ru] = [Math.sin(lenk), Math.cos(lenk)];
    richte(k, a.x, a.u, a.rx, a.ru);
    const davor = ws.map((w) => [w.takt, w.zeigt, w.kachel]);
    gruppe.userData.update(t, u, a);
    // was der Prozessor in diesem Bild neu rechnet und was zur Karte geht
    let ecken = 0;
    let figuren = 0;
    for (const [i, w] of ws.entries()) {
      // (wer in ein anderes Netz umzieht, wird dort neu gezeichnet, auch wenn sein Takt derselbe geblieben ist)
      if (w.zeigt < 0 || (w.takt === davor[i][0] && w.zeigt === davor[i][1] && w.kachel === davor[i][2])) continue;
      w.wagen = u;
      figuren++;
      ecken += w.fig.netze[NETZE[w.zeigt].lod].n;
    }
    karte.geladen = karte.stuecke = 0;
    // (jedes Netz liegt ab und zu ein paar Bilder lang neben dem Bild: Da lädt three.js nichts hoch, danach muss alles nachkommen)
    const ansehen = bild % 41 === 0 || (schnitt && bild === schnitt);
    for (const [f, m] of gruppe.children.entries()) if (ansehen || (bild + f * 7) % 23 > 4) karte.nimm(m);
    summe.stuecke = Math.max(summe.stuecke, karte.stuecke);
    if (u > 0 && u < len) {
      summe.ecken.push(ecken);
      summe.figuren.push(figuren);
      summe.bytes.push(karte.geladen);
    }
    if (ansehen) pruefeBild(ort_, karte, t, u, a, summe);
  }
  Math.random = wurf;
  ok(gezogen === 0, `${name}: Das Leben zieht ${gezogen} Zahlen aus Math.random`);
  ok(position.length === NETZE.length, `${name}: ${position.length} Netze statt ${NETZE.length}`);
  // vorbei: alle Plätze sind frei
  ok(ws.every((w) => w.zeigt < 0), `${name}: ${ws.filter((w) => w.zeigt >= 0).length} Leute sind 330 m hinter dem Ort noch da`);
  for (const m of gruppe.children) {
    ok(!m.visible, `${name}: „${m.name}“ ist hinter dem Ort noch sichtbar`);
    if (m.name.startsWith('Menschen ')) ok(m.geometry.index.array.every((v) => v === 0), `${name}: Im Netz „${m.name}“ sind Plätze belegt geblieben`);
  }
  return summe;
}
if (teil(5)) {
  const mittel = (l) => l.reduce((p, q) => p + q, 0) / l.length;
  const hoch = (l) => l.slice().sort((p, q) => p - q)[Math.floor(l.length * 0.99)];
  for (const [ort_, sicht, wie, grenze] of [
    [ORTE[0], 'cockpit', {}, { leute: 50, ecken: 16000, dreiecke: 62000, kb: 420 }],
    [ORTE[1], 'drone', { schnitt: 1100 }, { leute: 41, ecken: 16000, dreiecke: 70000, kb: 420 }],
    [ORTE[3], 'cockpit', { tempo: 20 }, { leute: 19, ecken: 6500, dreiecke: 30000, kb: 180 }],
  ]) {
    const s = fahre(ort_, sicht, wie);
    console.log(`${ort_.name} (${sicht}): ${s.bilder} Bilder angesehen; je Bild rechnet das Leben ${mittel(s.figuren).toFixed(0)} Leute neu (${mittel(s.ecken).toFixed(0)} Ecken, 1 % über ${hoch(s.ecken)}) und lädt ${(mittel(s.bytes) / 1024).toFixed(0)} KB (1 % über ${(hoch(s.bytes) / 1024).toFixed(0)}), höchstens in ${s.stuecke} Stücken; höchstens ${s.dreiecke.toFixed(0)} Dreiecke vor der Kamera; Leute je Netz höchstens ${s.zahl.join(', ')}; ${(s.ab * 1000).toFixed(1)} mm Abweichung, höchstens ${s.alt.toFixed(2)} s alt`);
    ok(mittel(s.figuren) < grenze.leute, `${ort_.name}: ${mittel(s.figuren).toFixed(0)} Leute je Bild neu gerechnet (Grenze ${grenze.leute})`);
    ok(mittel(s.ecken) < grenze.ecken, `${ort_.name}: ${mittel(s.ecken).toFixed(0)} Ecken je Bild neu gerechnet (Grenze ${grenze.ecken})`);
    ok(mittel(s.bytes) < grenze.kb * 1024, `${ort_.name}: ${(mittel(s.bytes) / 1024).toFixed(0)} KB je Bild zur Karte (Grenze ${grenze.kb})`);
    ok(s.stuecke < 160, `${ort_.name}: ${s.stuecke} einzelne Stücke in einem Bild zur Karte (Grenze 160)`);
    ok(new Set(ort_.ws.map((w) => Object.keys(w).join())).size === 1, `${ort_.name}: Die Leute haben verschiedene Felder: ${[...new Set(ort_.ws.flatMap((w) => Object.keys(w)))].filter((k) => !ort_.ws.every((w) => k in w)).join(', ') || 'die Reihenfolge ist verschieden'} (leben.js DARSTELLER)`);
    ok(s.dreiecke < grenze.dreiecke, `${ort_.name}: ${s.dreiecke.toFixed(0)} Dreiecke vor der Kamera (Grenze ${grenze.dreiecke})`);
  }
}

// --- 8. Was jemand trägt ------------------------------------------------------------------------------------------------
if (teil(8)) {
  const wer = ORTE.flatMap(({ ws }) => ws);
  // dazu, was im Ort selten zusammenkommt: Opa filmt und hat einen Stock dabei, Oma eine Handtasche, Leute mit Einkaufstüte jubeln
  for (const [art, tut] of [['opa', 'filmt'], ['opa', 'jubelt'], ['oma', 'filmt'], ['oma', 'winkt'], ['mann', 'jubelt'], ['frau', 'jubelt'], ['frau2', 'winkt'], ['gassi', 'steht'], ['gassi', 'winkt']]) {
    for (let seed = 1; seed <= 40; seed++) {
      const w = { art, x: 0, y: 0, u: 0, yaw: 0, tut, seed };
      besetze(w, 4 + (seed % 22));
      wer.push(w);
    }
  }
  const [n, laengster, hoechste, schirmhand] = [{ stock: 0, tasche: 0, hund: 0 }, [0, ''], [0, ''], [0, '']];
  for (const w of wer) {
    const { look, K } = w;
    const traegt = look.stock ? 'stock' : look.hund ? 'hund' : look.tasche && look.tasche !== 'becher' ? 'tasche' : '';
    if (traegt) n[traegt]++;
    if (!traegt && !look.schirm) continue;
    for (let k = 0; k < 36; k++) {
      const t = 0.4 + k * 0.93;
      // (der Wagen kommt, ist da oder nicht; jedes vierte Mal regnet es)
      const regen = k % 4 === 3 ? 1 : 0;
      stell(w, t, null);
      stell(w, t, k % 3 ? o.u - 9 + (k % 3) * 4 : null, regen);
      const wo = `${w.art} (${w.tut}) nach ${t.toFixed(1)} s`;
      const y = HA.handOrt(K, B, 1)[1] / K.yS;
      if (traegt && y > hoechste[0]) hoechste.splice(0, 2, y, `${wo}, ${traegt}`);
      const m = GELENK.stock * 12;
      const lang = look.stock ? Math.hypot(B[m + 1], B[m + 4], B[m + 7]) / K.s : 0;
      if (lang > laengster[0]) laengster.splice(0, 2, lang, wo);
      // (wer unter seinem Schirm steht, hält ihn ruhig: Eine winkende Hand ist über einen Meter in der Sekunde schnell)
      if (regen && look.schirm && h[H.schirm] > 0.9 && !w.bahn && !w.weg) {
        const carU = k % 3 ? o.u - 9 + (k % 3) * 4 : null;
        const a = HA.handOrt(K, B, -1);
        stell(w, t + 0.05, carU, regen);
        const v = Math.hypot(...HA.handOrt(K, B, -1).map((q, i) => q - a[i])) / 0.05;
        if (v > schirmhand[0]) schirmhand.splice(0, 2, v, wo);
      }
    }
  }
  ok(n.stock > 20 && n.tasche > 60 && n.hund > 10, `zu wenige tragen etwas: ${JSON.stringify(n)}`);
  ok(laengster[0] < 1, `Der Stock ist ${laengster[0].toFixed(2)} m lang: ${laengster[1]}`);
  ok(hoechste[0] < 0.85, `Was er trägt, hängt auf ${(hoechste[0] * 100).toFixed(0)} % der Schulterhöhe: ${hoechste[1]}`);
  ok(schirmhand[0] < 0.4, `Die Hand am offenen Schirm winkt mit ${schirmhand[0].toFixed(1)} m/s: ${schirmhand[1]}`);
  console.log(`Getragen: ${n.stock} Stöcke, ${n.tasche} Taschen und ${n.hund} Leinen, die Hand daran kommt höchstens auf ${(hoechste[0] * 100).toFixed(0)} % der Schulterhöhe, der längste Stock misst ${laengster[0].toFixed(2)} m, die Hand am offenen Schirm bewegt sich mit höchstens ${schirmhand[0].toFixed(2)} m/s`);
}

// --- 7. Im gebauten Ort -------------------------------------------------------------------------------------------------
if (teil(7)) {
  // Dreiecke der festen Ortsstücke (alles außer den Menschen, die leben)
  const fest = (g) => {
    let n = 0;
    const zaehle = (o3) => {
      if (o3.name === 'Leben') return;
      if (o3.isMesh) n += (o3.geometry.index?.count ?? o3.geometry.attributes.position.count) / 3;
      for (const k of o3.children) zaehle(k);
    };
    zaehle(g);
    return n;
  };
  for (const [name, winter] of [['Birx', ''], ['Hanau', 'winter']]) {
    const p = places.find((q) => q.name === name);
    const len = townLen(p.pop);
    const plan = () => townPlan(city, { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) }, winter);
    const mensch = (it) => lebt(city.info(it.name));
    const mit = plan();
    const imPlan = mit.items.filter(mensch);
    const ort_ = city.buildTown(mit, { grad: winter ? 2 : 14, uhr: 840 });
    ok(imPlan.length > 5 && mit.items.filter(mensch).length === imPlan.length, `${name}: Nach dem Bauen sind noch ${mit.items.filter(mensch).length} von ${imPlan.length} Menschen im Plan (wave.js und marktkauf.js lesen sie dort)`);
    const { leute } = ort_.leben.userData;
    const frei = new Set(leute);
    for (const it of imPlan) {
      const w = [...frei].find((q) => q.art === city.info(it.name).person && Math.hypot(q.x - it.x, q.u + it.z, q.y - it.y) < 1e-6);
      ok(w, `${name}: ${it.name} bei x ${it.x.toFixed(1)}, u ${(-it.z).toFixed(0)} lebt nicht`);
      frei.delete(w);
    }
    const unterwegs = [...frei].filter((w) => w.bahn || w.weg).length;
    ok(unterwegs > imPlan.length, `${name}: Zu den ${imPlan.length} Leuten des Plans kommen nur ${unterwegs} Gehende`);
    // Derselbe Ort ohne die Menschen (und ohne die, die nur unterwegs sind): Die Ortsstücke sind gleich groß
    const [a, b] = [plan(), plan()];
    for (const q of [a, b]) q.gehweg = null;
    b.items = b.items.filter((it) => !mensch(it));
    const [mitMenschen, ohne] = [a, b].map((q) => fest(city.buildTown(q, { grad: 14 })));
    const schilder = a.items.filter((it) => mensch(it) && TUT[city.info(it.name).pose] === 'schild').length;
    ok(mitMenschen - ohne <= schilder * 60, `${name}: ${mitMenschen - ohne} Dreiecke von Menschen stehen noch starr in den Ortsstücken`);
    console.log(`${name} gebaut: ${imPlan.length} Menschen aus dem Plan und ${frei.size} dazu leben, starr steht keiner mehr da (${mitMenschen - ohne} Dreiecke Unterschied, ${schilder} Schilder)`);
  }
}

console.log(`Leben: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
