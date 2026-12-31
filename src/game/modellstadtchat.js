// Der Chat in der SkylineTV-LIVE-Stadt (data-modellstadt.js): Fährt der Wagen auf eine Szene zu, schreibt jemand etwas
// dazu, solange man sie sieht – bei jedem Tempo rechtzeitig, nie zu einer, die es in dieser Stadt nicht gibt oder die schon
// vorbei ist. An den Straßenschildern freut sich ein Stammgast über seine eigene Straße, jemand grüßt in eine andere, und
// ein Discord-Fan schickt an seiner sein Herz oder seinen Daumen. Szenen und Schilder liest er aus dem Lageplan der
// gebauten Stadt (world.town).
//
// Eigener Zufall (je Stream neu gesät) wie bei den übrigen Gags (gags.js): Er zieht nie aus Math.random, der Stream
// verläuft sonst genauso wie ohne ihn.
import { STAMM, viewerNameAt, fillTemplate } from '../data.js';
import { MODELL_CHAT, MODELL_STRASSEN } from '../data-modellstadt.js';
import { places } from '../map/graph.js';
import { isModellstadt } from '../world/kit/layout.js';
import { FANS, STRASSEN_ZIEL, zuschauerStrassen } from '../world/kit/modellstadt.js';
import { BAHN, RIESE, SZENEN } from '../world/kit/modellstadt-plan.js';
import { folge } from '../zufall.js';

/**
 * So weit voraus (m bis zu ihrer Mitte) ist eine Szene, wenn ihre Zeile im Chat steht: [bis 50 km/h, darüber mehr; näher
 * als hier kommt nie eine]. Links steht eine Szene weiter weg und verschwindet früher am Rand der Scheibe; schild: ein
 * Straßenschild, eingang: die Brücke am Ortsanfang, riese: Der große Mini Adam überragt die Stadt.
 */
export const VORAUS = { rechts: [21, 8], links: [33, 18], schild: [19, 8], eingang: [48, 8], riese: [139, 90] };

/**
 * lesen: Wer schneller fährt, bekommt die Zeile früher, mindestens so viele Sekunden vor der Szene · nach: So viele
 * Sekunden braucht einer zum Schreiben; um diesen Weg fängt er früher an · pause: so viele Sekunden liegen mindestens
 * zwischen zwei Zeilen, kurz: so viele nach einem Stammgast an seinem Schild · szene, fan, sonst: wie oft jemand etwas zu
 * einer Szene, der Straße eines Discord-Fans und einer anderen Straße sagt; zahl: davon so oft zur Nummer statt zum Namen
 * · ab: so weit (m) vor dem Ortsbeginn geht es los (auch bei Höchsttempo früh genug für die Brücke)
 */
export const MODELLCHAT = { lesen: 1.5, nach: [0.2, 0.8], pause: 4, kurz: 1.2, szene: 0.8, fan: 0.33, sonst: 0.12, zahl: 0.35, ab: 240 };

// Szenen mit mehreren Stellen (modellstadt-plan.js SZENEN teile)
const TEILE = Object.fromEntries(SZENEN.filter((s) => s.teile).map((s) => [s.name, Object.entries(s.teile)]));
const WEIBLICH = /-(Straße|Allee|Gasse)$/;
/** Die Beugungen einer Straße für die Vorlagen: {strasse}, {in} („in die …“), {wo} („In der …“, am Satzanfang). */
export const strassenWorte = (strasse) => ({
  strasse,
  in: (WEIBLICH.test(strasse) ? 'in die ' : 'in den ') + strasse,
  wo: (WEIBLICH.test(strasse) ? 'In der ' : 'Im ') + strasse,
});

export class ModellstadtChat {
  /** g: das Spiel (Game): Welt, Wagen, Spielzeit, später, Chat, Stammgäste und Discord-Fans. */
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  /** Neuer Stream: Alles ist wieder neu. */
  reset(seed) {
    this.rnd = folge(seed >>> 0);
    this.fahrt = null; // die Durchfahrt gerade: { sec, offen: was noch kommt (stellen) }
    this.frei = 0; // ab dann darf wieder jemand schreiben (Spielzeit)
    this.gesagt = new Set(); // jede Zeile höchstens einmal je Stream
  }

  /** Der Abschnitt der Stadt, wenn der Wagen darin oder kurz davor fährt, sonst null. */
  abschnitt() {
    const trip = this.g.world.trip?.();
    const s = this.g.player.s;
    return trip?.cur?.sections?.find((q) => q.kind === 'stadt' && s > q.s0 - MODELLCHAT.ab && s < q.s1 && isModellstadt(places[q.place])) ?? null;
  }

  /**
   * Was der Wagen in dieser Stadt der Reihe nach erreicht: [{ art, u: Mitte (ab Ortsbeginn), weg (VORAUS), oft?: nur so
   * viel mal so oft wie eine Szene, strasse?, nr?, name? }]; null, solange sie nicht steht.
   */
  stellen(sec) {
    const plan = this.g.world.town?.(sec)?.plan;
    if (!plan) return null;
    const V = VORAUS;
    const out = [{ art: 'eingang', u: BAHN.u, weg: V.eingang }];
    for (const it of plan.items) {
      const teile = TEILE[it.name] ?? (MODELL_CHAT[it.name] ? [[it.name, 0]] : []);
      // (eine Zeile je Durchfahrt reicht: Jede Stelle einer langen Szene kommt gleich oft an die Reihe)
      teile.forEach(([art, du], i) => out.push({ art, u: -it.z + du, weg: it.x > 0 ? V.rechts : V.links, oft: 1 / (teile.length - i) }));
    }
    if (plan.modell?.bauten) out.push({ art: 'riese', u: RIESE.u, weg: V.riese });
    const wegweiser = plan.items.filter((it) => it.name.startsWith('msWegweiser')).map((it) => -it.z);
    if (wegweiser.length) out.push({ art: 'wegweiser', u: Math.min(...wegweiser), weg: V.rechts });
    const schilder = plan.texts.filter((t) => t.name === 'streetSign');
    const namen = zuschauerStrassen(schilder.length);
    // Bei 38 Fans können 18 gleichzeitig da sein. Sechs Reaktionen je Durchfahrt reichen,
    // über alle Schilder verteilt. Wer am Ortsende wohnt, hat dieselbe Chance wie vorn.
    const reaktionen = (this.g.discord?.here ?? []).filter((f) => f.reaktion);
    while (reaktionen.length > 6) reaktionen.splice(Math.floor(this.rnd() * reaktionen.length), 1);
    schilder.forEach((t, i) => out.push({ art: 'schild', u: -t.z, weg: V.schild, nr: i + 1, ...namen[i], reaktion: reaktionen.find((f) => f.name === namen[i].name)?.reaktion }));
    return out.sort((a, b) => a.u - a.weg[0] - (b.u - b.weg[0]));
  }

  /** So weit (m) vor einer Stelle fängt jemand an zu schreiben, damit seine Zeile rechtzeitig dasteht. */
  frueh(st) {
    const C = MODELLCHAT;
    const v = Math.max(0, this.g.player.speed);
    return Math.max(st.weg[0], v * C.lesen) + v * C.nach[1];
  }

  /** So weit (m) ist eine Stelle noch voraus; negativ: vorbei. */
  bis(st) {
    return this.fahrt.sec.s0 + st.u - this.g.player.s;
  }

  /** Einmal je Bild (StreamGags.update). */
  update() {
    const g = this.g;
    const sec = this.abschnitt();
    if (!sec) {
      this.fahrt = null;
      return;
    }
    if (this.fahrt?.sec !== sec) {
      const offen = this.stellen(sec);
      if (!offen) return;
      this.fahrt = { sec, offen };
    }
    const { offen } = this.fahrt;
    for (let i = 0; i < offen.length; i++) {
      const st = offen[i];
      const d = this.bis(st);
      if (d > this.frueh(st)) continue;
      offen.splice(i--, 1);
      // (nach einem Sprung nichts nachholen)
      if (d >= st.weg[1] && !g.tv && !g.charging) this.erreicht(st);
    }
  }

  erreicht(st) {
    const C = MODELLCHAT;
    if (st.art === 'schild') return this.schild(st);
    const wurf = this.rnd();
    if (this.g.t < this.frei || wurf >= C.szene * (st.oft ?? 1)) return;
    this.schreibt(st, MODELL_CHAT[st.art === 'eingang' ? (wurf < C.szene / 2 ? 'einfahrt' : 'schatten') : st.art]);
  }

  /** Ein Straßenschild: sein Zuschauer selbst, wenn er da ist, sonst manchmal jemand anderes. */
  schild(st) {
    const g = this.g;
    const C = MODELLCHAT;
    const wurf = this.rnd();
    if (STAMM.some((s) => s.name === st.name)) {
      if (g.stamm?.here?.some((s) => s.name === st.name)) this.schreibt(st, MODELL_STRASSEN.eigene, {}, st.name);
      return;
    }
    const fan = FANS.includes(st.name);
    // (echte Leute: Ihr Herz oder ihren Daumen haben sie wirklich geschickt, mehr schreiben sie hier nicht)
    if (st.reaktion) return this.spaeter(st, st.reaktion, st.name);
    if (g.t < this.frei || wurf >= (fan ? C.fan : C.sonst)) return;
    const pool = this.rnd() < C.zahl ? MODELL_STRASSEN.zahl : MODELL_STRASSEN.gruss;
    this.schreibt(st, pool, { ...strassenWorte(st.strasse), nr: st.nr, rest: STRASSEN_ZIEL - st.nr }, null, st.name);
  }

  /** Eine Zeile zu einer Stelle, die in diesem Stream noch keiner geschrieben hat; ohne name irgendein Zuschauer (nie ausser). */
  schreibt(st, pool, vars = {}, name = null, ausser = null) {
    const neu = pool.filter((l) => !this.gesagt.has(l));
    if (!neu.length) return;
    const l = neu[Math.floor(this.rnd() * neu.length)];
    this.gesagt.add(l);
    let n = Math.floor(this.rnd() * 997);
    while (!name && viewerNameAt(n) === ausser) n++;
    this.spaeter(st, fillTemplate(l, vars), name ?? viewerNameAt(n));
    // (ein Stammgast an seinem Schild soll keiner Szene die Zeile wegnehmen)
    this.frei = Math.max(this.frei, this.g.t + (name ? MODELLCHAT.kurz : MODELLCHAT.pause));
  }

  /** Kurz darauf steht es im Chat, außer die Stelle ist dann gar nicht mehr voraus (Sprung) oder eine Folge läuft. */
  spaeter(st, text, name) {
    const g = this.g;
    const F = this.fahrt;
    const [a, b] = MODELLCHAT.nach;
    const d = this.bis(st);
    g.later(a + (b - a) * this.rnd(), () => {
      if (this.fahrt !== F || this.abschnitt() !== F.sec || g.tv || g.charging) return;
      const jetzt = this.bis(st);
      if (jetzt < st.weg[1] || jetzt > d) return;
      g.gefallen?.(text);
      g.ui.chat({ name, text, gag: true, ...g.crewBadge(name) });
    });
  }
}
