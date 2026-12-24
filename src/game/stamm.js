// Stammzuschauer mit Gedächtnis (der Eigentümer, 27.11.2026: „Ein Chat mit Erinnerung gefällt mir!“). Ein Dutzend
// erfundene Stammgäste (data.js STAMM) bleiben im Spielstand (save.stamm): Wie viele Streams sie dabei waren, wie viele
// Abo-Monate sie haben, wie viele Folgen BrunnenTV sie mit angesehen haben und in welchen Orten sie mit dabei waren. In
// jedem Stream schauen ein paar von ihnen vorbei, grüßen mit dem, was sie noch wissen, freuen sich über Orte, in denen
// sie schon mit Mini Adam waren, und zählen die gemeinsamen Brunnen mit. Manche Spende und manche Abo-Verlängerung
// des Streams kommt dann von ihnen – Geld bringen sie nicht mehr als sonst jemand (die Stream-Kasse würfelt wie immer,
// sie nennen sich nur).
//
// Eigener Zufall (mulberry32, je Stream neu gesät): Die Stammgäste ziehen nie aus Math.random, der Stream verläuft
// sonst genauso wie ohne sie. Die Namen sind frei erfunden.
import { STAMM, STAMM_LINES, fillTemplate } from '../data.js';
import { mulberry32 } from '../util.js';
import { folge } from '../zufall.js';

/**
 * So viele schauen je Stream vorbei (come), wann sie grüßen (Sekunden nach dem Start: first, dann je gap), wie oft eine
 * Spende oder Abo-Verlängerung von einem von ihnen kommt (donor, resub), wie viele Orte sie sich merken (towns), wie
 * gern einer nach einer Folge etwas sagt (talk) und bei welchen gemeinsamen Folgen sie feiern (milestones).
 */
export const STAMM_CFG = {
  come: [3, 5], first: 14, gap: [10, 26], donor: 0.14, resub: 0.6, towns: 16, talk: 0.55, delay: [5.5, 8],
  milestones: [5, 10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000],
};

/**
 * Der Spielstand der Stammgäste: { Name: { n: Streams, m: Abo-Monate, b: Folgen, towns: [die letzten Orte, der letzte
 * zuletzt], brunnen: [alle Orte, deren Brunnen er mit Mini Adam gesehen hat] oder null } }.
 * brunnen (Antwort des Eigentümers vom 19.12.2026: „wenn die Anzahl von Brunnen genannt wird, soll auch die Anzahl an
 * Brunnen gezählt werden“): Seine Zahl nennen die Sätze mit „Brunnen“ ({brunnenZahl}), b die mit „Folge“. Ein Spielstand
 * von vorher kennt nur die letzten STAMM_CFG.towns Orte: Waren es nie mehr (weniger Orte oder höchstens so viele Folgen),
 * sind das alle; sonst ist die Zahl nicht mehr zu wissen (null) – dann nennt er keine Zahl von Brunnen, lieber nichts
 * als etwas Falsches.
 */
export function cleanStamm(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const int = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const orte = (list) => list.filter((t) => typeof t === 'string' && t);
  for (const name of STAMM.map((s) => s.name)) {
    const e = raw[name];
    if (!e || typeof e !== 'object') continue;
    const towns = Array.isArray(e.towns) ? orte(e.towns).slice(-STAMM_CFG.towns) : [];
    const b = int(e.b);
    let brunnen;
    if (Array.isArray(e.brunnen)) brunnen = [...new Set(orte(e.brunnen))];
    else if (e.brunnen === null) brunnen = null;
    else brunnen = towns.length < STAMM_CFG.towns || b <= STAMM_CFG.towns ? [...new Set(towns)] : null;
    out[name] = { n: int(e.n), m: int(e.m), b, towns, brunnen };
  }
  return out;
}

export class Stammgaeste {
  /** g: das Spiel (Game): Spielzeit, später, Chat, Spielstand. */
  constructor(g) {
    this.g = g;
    this.here = [];
    // die Namen derer, die in diesem Stream schon gegrüßt haben: Vorher spenden und wetten sie nicht (donor, resub, wetten.js)
    this.gegruesst = new Set();
    this.rnd = mulberry32(1);
  }

  /** Neuer Stream: wer heute vorbeischaut (die Treuesten eher), und wann sie grüßen. */
  reset(seed) {
    const g = this.g;
    this.rnd = folge(seed >>> 0);
    const save = g.save;
    save.stamm = cleanStamm(save.stamm);
    const pool = STAMM.map((s) => ({ s, w: 1 + Math.min(6, (save.stamm[s.name]?.n || 0) / 3) }));
    const n = this.int(STAMM_CFG.come[0], STAMM_CFG.come[1]);
    this.here = [];
    this.gegruesst.clear();
    while (this.here.length < n && pool.length) {
      const sum = pool.reduce((a, p) => a + p.w, 0);
      let r = this.rnd() * sum;
      let i = 0;
      while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
      this.here.push(pool.splice(i, 1)[0].s);
    }
    let at = STAMM_CFG.first;
    // (zwei Stammgäste grüßen nie mit demselben Satz: je Gruß einer, den in diesem Stream noch keiner sagte. Code-Audit
    // 11 R55-Z2, 20.12.2026: Im ersten Stream grüßten so in 85 % der Streams zwei mit demselben Satz, oft drei, vier:
    // „Hab gerade abonniert. Was ist BrunnenTV?? 😄“. R62-R6, 22.12.2026: Und keiner bleibt still, weil seine Art zu
    // grüßen schon aufgebraucht ist: dann nimmt er eine andere, die auch zu ihm passt)
    const gesagt = new Set();
    for (const s of this.here) {
      const e = save.stamm[s.name] || (save.stamm[s.name] = { n: 0, m: 0, b: 0, towns: [], brunnen: [] });
      // ein Stream mehr, und das Abo läuft einen Monat länger (wer zum ersten Mal da ist, hat gerade erst abonniert)
      e.n++;
      e.m++;
      const first = e.n === 1;
      const vars = { n: e.n, m: e.m, last: e.towns[e.towns.length - 1] || '', ort: this.pick(e.towns) || '' };
      const pools = first ? ['erst'] : e.towns.length ? ['wieder', 'letzter', 'orte', 'eigen'] : ['wieder', 'eigen'];
      const kind = this.pick(pools);
      const saetze = (k) => (k === 'eigen' ? [s.spruch] : STAMM_LINES.hallo[k]).filter((l) => !gesagt.has(l));
      let frei = saetze(kind);
      if (!frei.length) frei = pools.flatMap(saetze);
      // (ein Wurf, wie viele auch frei sind: Die Folge der Stammgäste bleibt sonst dieselbe)
      const line = frei[Math.floor(this.rnd() * frei.length)];
      if (line) {
        gesagt.add(line);
        g.later(at, () => {
          this.gegruesst.add(s.name);
          this.say(s.name, line, vars);
        });
      }
      at += this.between(STAMM_CFG.gap[0], STAMM_CFG.gap[1]);
    }
  }

  /**
   * Der Eintrag eines Stammgasts im Spielstand – ist er nicht (mehr) da, steht er wieder da wie nach seinem ersten Stream.
   * (Audit 9, Befund ZS3, 16.12.2026: Wird der Spielstand mitten im Stream ersetzt – „Spielstand zurücksetzen“ aus der
   * Pause, oder der Stand eines anderen Tabs, main/tabs.js –, kennt er die Stammgäste dieses Streams nicht mehr. Die
   * nächste Folge BrunnenTV warf in episode und lief ohne ihre Szene, jede Abo-Verlängerung warf in resub.)
   */
  entry(name) {
    const save = this.g.save;
    if (!save.stamm || typeof save.stamm !== 'object' || Array.isArray(save.stamm)) save.stamm = {};
    return save.stamm[name] || (save.stamm[name] = { n: 1, m: 1, b: 0, towns: [], brunnen: [] });
  }

  /** Eine Zeile eines Stammgasts im Chat, mit seinem Abzeichen (★ und die Abo-Monate). */
  say(name, line, vars = {}) {
    this.g.chat(fillTemplate(line, vars), name, { badge: `★${this.entry(name).m}` });
  }

  /**
   * Eine Spende des Streams: Kommt sie von einem Stammgast? Dann sein Name, sonst null. Hat er heute noch nicht gegrüßt, gibt
   * sie der Zuschauer, dessen name dafür gewürfelt wurde. (Code-Audit 11 R73-A5, 24.12.2026, beim Mitlesen gefunden: In
   * jedem zweiten ersten Stream stellte sich jemand als neu vor, der eben schon gespendet oder gewettet hatte – „Wette! …,
   * und ich zahle 15 €“, fünf Sekunden später „Hallo! Erster Stream für mich, ich bin gespannt“.)
   */
  donor(name) {
    if (!this.here.length || this.rnd() >= STAMM_CFG.donor) return null;
    const s = this.pick(this.here);
    return this.gegruesst.has(s.name) ? s.name : name;
  }

  /**
   * Eine Abo-Verlängerung des Streams: von einem Stammgast? Dann { name, months }, sonst null. Nicht in seinem ersten: Da hat
   * er sich eben vorgestellt und gerade erst abonniert (hallo.erst; Code-Audit 11 R70-A4, 23.12.2026). Und nicht vor seinem
   * Gruß (donor).
   */
  resub() {
    const lange = this.here.filter((s) => this.entry(s.name).n > 1);
    if (!lange.length || this.rnd() >= STAMM_CFG.resub) return null;
    const s = this.pick(lange);
    return this.gegruesst.has(s.name) ? { name: s.name, months: this.entry(s.name).m } : null;
  }

  /** Abzeichen für einen Namen im Chat: ★ und die Monate bei Stammgästen, sonst nichts. */
  badge(name) {
    const e = this.here.some((s) => s.name === name) && this.entry(name);
    return e ? { badge: `★${e.m}` } : {};
  }

  /**
   * Eine Folge BrunnenTV in town (Name des Orts): Alle, die da sind, zählen sie mit. Danach sagt meist einer etwas dazu –
   * in einem Ort, in dem er schon mit Mini Adam war, freut er sich über das Wiedersehen; bei einer runden Zahl
   * gemeinsamer Folgen feiert er sie, ebenso bei einer runden Zahl gemeinsamer Brunnen, wenn dieser für ihn neu ist; an
   * einem für ihn neuen Brunnen zählt er die Brunnen mit. Dann merkt sich jeder den Ort.
   * wieDamals: Der Brunnen läuft, heute wie bei der letzten Folge hier. Nur dann sieht er „noch genauso schön aus wie
   * damals“ (folge.gleich). (Code-Audit 11 R78-A14, 24.12.2026, beim Mitlesen: In Dublin war er abgestellt, „Der Brunnen
   * ist aus, aus, aus“, und ein Stammgast schrieb es trotzdem)
   */
  episode(town, wieDamals = true) {
    const g = this.g;
    if (!this.here.length) return;
    const known = [];
    const round = [];
    const neu = [];
    for (const s of this.here) {
      const e = this.entry(s.name);
      e.b++;
      if (town && e.towns.includes(town)) known.push(s);
      if (STAMM_CFG.milestones.includes(e.b)) round.push([s, 'rund']);
      // ein Brunnen, den er mit Mini Adam noch nicht gesehen hat (brunnen null: unbekannt, cleanStamm)
      if (town && Array.isArray(e.brunnen) && !e.brunnen.includes(town)) {
        e.brunnen.push(town);
        neu.push(s);
        if (STAMM_CFG.milestones.includes(e.brunnen.length)) round.push([s, 'rundBrunnen']);
      }
      if (town) {
        e.towns = e.towns.filter((t) => t !== town);
        e.towns.push(town);
        if (e.towns.length > STAMM_CFG.towns) e.towns.shift();
      }
    }
    let who = null;
    let line = null;
    if (round.length) {
      const [s, kind] = this.pick(round);
      who = s;
      line = this.pick(STAMM_LINES.folge[kind]);
    } else if (known.length && this.rnd() < 0.8) {
      who = this.pick(known);
      line = this.pick(wieDamals ? [...STAMM_LINES.folge.wieder, ...STAMM_LINES.folge.gleich] : STAMM_LINES.folge.wieder);
    } else if (this.rnd() < STAMM_CFG.talk && neu.length) {
      // (er zählt Brunnen: nur an einem, der für ihn neu ist – sonst hieße ein Wiedersehen „Brunnen Nummer 7“ wie der davor)
      who = this.pick(neu);
      line = this.pick(STAMM_LINES.folge.zaehlt);
    }
    if (!who) return;
    const e = this.entry(who.name);
    const vars = { b: e.b, brunnenZahl: Array.isArray(e.brunnen) ? e.brunnen.length : undefined, ort: town || 'hier', n: e.n };
    g.later(this.between(STAMM_CFG.delay[0], STAMM_CFG.delay[1]), () => this.say(who.name, line, vars));
  }

  pick(list) {
    return list.length ? list[Math.floor(this.rnd() * list.length)] : undefined;
  }

  between(a, b) {
    return a + (b - a) * this.rnd();
  }

  int(a, b) {
    return a + Math.floor(this.rnd() * (b - a + 1));
  }
}
