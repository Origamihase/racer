// Der Chat in der SkylineTV-LIVE-Stadt (data-modellstadt.js): Fährt der Wagen auf eine Szene zu, schreibt jemand etwas
// dazu, solange man sie sieht – nie zu einer, die es in dieser Stadt nicht gibt oder die schon vorbei ist. An den
// Straßenschildern freut sich ein Stammgast über seine eigene Straße, jemand grüßt in eine andere, und ein Discord-Fan
// schickt an seiner sein Herz. Szenen und Schilder liest er aus dem Lageplan der gebauten Stadt (world.town).
//
// Eigener Zufall (je Stream neu gesät) wie bei den übrigen Gags (gags.js): Er zieht nie aus Math.random, der Stream
// verläuft sonst genauso wie ohne ihn.
import { STAMM, viewerNameAt, fillTemplate } from '../data.js';
import { DISCORD_HERZEN } from '../data-discord.js';
import { MODELL_CHAT, MODELL_STRASSEN } from '../data-modellstadt.js';
import { places } from '../map/graph.js';
import { isModellstadt } from '../world/kit/layout.js';
import { FANS, STRASSEN_ZIEL, zuschauerStrassen } from '../world/kit/modellstadt.js';
import { RIESE } from '../world/kit/modellstadt-plan.js';
import { folge } from '../zufall.js';

/**
 * vor: so viele Meter vor der Mitte einer Szene kommt ihre Zeile ([rechts, links]: links steht sie weiter weg und
 * verschwindet früher am Rand der Scheibe), schild ebenso für ein Straßenschild, riese für den großen Mini Adam, eingang:
 * so weit vor dem Ortsbeginn · spaet: höchstens so weit danach noch (nach einem Sprung nichts nachholen) · pause: so viele
 * Sekunden liegen mindestens zwischen zwei Zeilen, kurz: so viele nach einem Stammgast an seinem Schild · szene, fan,
 * sonst: wie oft jemand etwas zu einer Szene, der Straße eines Discord-Fans und einer anderen Straße sagt; zahl: davon so
 * oft zur Nummer statt zum Namen · nach: so viele Sekunden später steht es im Chat
 */
export const MODELLCHAT = {
  vor: [32, 44], schild: 30, riese: 150, eingang: 45, spaet: 15,
  pause: 4, kurz: 1.2, szene: 0.8, fan: 0.5, sonst: 0.12, zahl: 0.35, nach: [0.2, 0.8],
};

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
    this.fahrt = null; // die Durchfahrt gerade: { sec, stellen, i }
    this.frei = 0; // ab dann darf wieder jemand schreiben (Spielzeit)
    this.gesagt = new Set(); // jede Zeile höchstens einmal je Stream
  }

  /** Der Abschnitt der Stadt, wenn der Wagen darin oder kurz davor fährt, sonst null. */
  abschnitt() {
    const trip = this.g.world.trip?.();
    const s = this.g.player.s;
    return trip?.cur?.sections?.find((q) => q.kind === 'stadt' && s > q.s0 - MODELLCHAT.eingang - 40 && s < q.s1 && isModellstadt(places[q.place])) ?? null;
  }

  /** Was der Wagen in dieser Stadt der Reihe nach erreicht: [{ u (ab hier), art, strasse?, nr?, name? }]; null, solange sie nicht steht. */
  stellen(sec) {
    const plan = this.g.world.town?.(sec)?.plan;
    if (!plan) return null;
    const C = MODELLCHAT;
    const out = [{ u: -C.eingang, art: 'eingang' }];
    for (const it of plan.items) if (MODELL_CHAT[it.name]) out.push({ u: -it.z - C.vor[it.x > 0 ? 0 : 1], art: it.name });
    if (plan.modell?.bauten) out.push({ u: RIESE.u - C.riese, art: 'riese' });
    const weg = plan.items.filter((it) => it.name.startsWith('msWegweiser')).map((it) => -it.z);
    if (weg.length) out.push({ u: Math.min(...weg) - C.vor[0], art: 'wegweiser' });
    const schilder = plan.texts.filter((t) => t.name === 'streetSign');
    const namen = zuschauerStrassen(schilder.length);
    schilder.forEach((t, i) => out.push({ u: -t.z - C.schild, art: 'schild', nr: i + 1, ...namen[i] }));
    return out.sort((a, b) => a.u - b.u);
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
      const stellen = this.stellen(sec);
      if (!stellen) return;
      this.fahrt = { sec, stellen, i: 0 };
    }
    const F = this.fahrt;
    const u = g.player.s - sec.s0;
    while (F.i < F.stellen.length && F.stellen[F.i].u <= u) {
      const st = F.stellen[F.i++];
      if (u - st.u <= MODELLCHAT.spaet && !g.tv && !g.charging) this.erreicht(st);
    }
  }

  erreicht(st) {
    const C = MODELLCHAT;
    if (st.art === 'schild') return this.schild(st);
    const wurf = this.rnd();
    if (this.g.t < this.frei || wurf >= C.szene) return;
    this.schreibt(MODELL_CHAT[st.art === 'eingang' ? (wurf < C.szene / 2 ? 'einfahrt' : 'schatten') : st.art]);
  }

  /** Ein Straßenschild: sein Zuschauer selbst, wenn er da ist, sonst manchmal jemand anderes. */
  schild(st) {
    const g = this.g;
    const C = MODELLCHAT;
    const wurf = this.rnd();
    if (STAMM.some((s) => s.name === st.name)) {
      if (g.stamm?.here?.some((s) => s.name === st.name)) this.schreibt(MODELL_STRASSEN.eigene, {}, st.name);
      return;
    }
    const fan = FANS.includes(st.name);
    // (echte Leute: Ihr Herz haben sie wirklich geschickt, mehr schreiben sie hier nicht)
    if (fan && DISCORD_HERZEN.includes(st.name) && g.discord?.here?.some((f) => f.name === st.name)) this.spaeter('❤', st.name);
    if (g.t < this.frei || wurf >= (fan ? C.fan : C.sonst)) return;
    const pool = this.rnd() < C.zahl ? MODELL_STRASSEN.zahl : MODELL_STRASSEN.gruss;
    this.schreibt(pool, { ...strassenWorte(st.strasse), nr: st.nr, rest: STRASSEN_ZIEL - st.nr }, null, st.name);
  }

  /** Eine Zeile aus dem Vorrat, die in diesem Stream noch keiner geschrieben hat; ohne name irgendein Zuschauer (nie ausser). */
  schreibt(pool, vars = {}, name = null, ausser = null) {
    const neu = pool.filter((l) => !this.gesagt.has(l));
    if (!neu.length) return;
    const l = neu[Math.floor(this.rnd() * neu.length)];
    this.gesagt.add(l);
    let n = Math.floor(this.rnd() * 997);
    while (!name && viewerNameAt(n) === ausser) n++;
    this.spaeter(fillTemplate(l, vars), name ?? viewerNameAt(n));
    // (ein Stammgast an seinem Schild soll keiner Szene die Zeile wegnehmen)
    this.frei = Math.max(this.frei, this.g.t + (name ? MODELLCHAT.kurz : MODELLCHAT.pause));
  }

  spaeter(text, name) {
    const [a, b] = MODELLCHAT.nach;
    this.g.later(a + (b - a) * this.rnd(), () => this.g.ui.chat({ name, text, gag: true }));
  }
}
