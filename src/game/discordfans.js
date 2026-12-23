// Die Discord-Fans (data-discord.js): echte Leute aus dem SkylineTV-Discord, die auf die Bitte des Eigentümers um
// Feedback reagiert oder geantwortet haben. In jedem Stream schauen ein paar von ihnen vorbei: Wer reagiert hat,
// schickt seine Reaktion in den Chat; wer geantwortet hat, schreibt seine Antwort, sobald sie passt – einmal je Stream.
//
// Dazu kommt manche Spende, manches Abo und mancher neue VIP des Streams von ihnen (gibt): So stehen sie im Abspann.
//
// Eigener Zufall (je Stream neu gesät wie die Stammgäste): Sie ziehen nie aus Math.random, der Stream verläuft sonst
// genauso wie ohne sie.
import { DISCORD_HERZEN, DISCORD_ANTWORTEN, DISCORD_VIPS, DISCORD_CHAT, DISCORD_CFG } from '../data-discord.js';
import { folge } from '../zufall.js';

/** Was jeder nur einmal je Stream gibt (gibt): ein eigenes Abo und den VIP-Status. */
const EINMAL = ['sub', 'vip'];
// Ein Platz je Anzeigename. Auch wer nur auf jemand anderen antwortet, kann selbst VIP werden.
// Im Chat bleibt die Reihenfolge der Antworten erhalten. Ein eigenes Abo können alle abschließen.
const FANS = new Map(DISCORD_ANTWORTEN.map((a) => [a.name, { name: a.name, a }]));
for (const name of DISCORD_HERZEN) FANS.set(name, { ...FANS.get(name), name, reaktion: '❤' });
for (const { antwort } of DISCORD_ANTWORTEN) {
  if (antwort && !FANS.has(antwort.name)) FANS.set(antwort.name, { name: antwort.name, ohneSpenden: true });
}
for (const fan of DISCORD_VIPS) FANS.set(fan.name, { name: fan.name, reaktion: fan.reaktion, a: fan.wann ? fan : null, ohneSpenden: true });

export class DiscordFans {
  /** g: das Spiel (Game): Spielzeit, später, Chat, Tempo, Folge BrunnenTV. */
  constructor(g) {
    this.g = g;
    this.rnd = folge(1);
    this.here = [];
    this.offen = [];
  }

  /** Neuer Stream: wer heute vorbeischaut, und wann die Herzen kommen. */
  reset(seed) {
    const g = this.g;
    this.rnd = folge(seed >>> 0);
    const pool = [...FANS.values()];
    // (immer gleich viele Würfe, wie viele auch kommen: So verschiebt die Rüttel-Probe ihre Folge sicher, zufall-test)
    const n = Math.min(pool.length, this.int(DISCORD_CFG.come[0], DISCORD_CFG.come[1]));
    const max = Math.min(pool.length, DISCORD_CFG.come[1]);
    const zug = [];
    for (let i = 0; i < max; i++) zug.push({ ...pool.splice(Math.floor(this.rnd() * pool.length), 1)[0], reaktionT: this.between(DISCORD_CFG.herz[0], DISCORD_CFG.herz[1]) });
    this.here = zug.slice(0, n);
    // Die Reihenfolge ist schon zufällig. Jeder kann sich einmal mit einem ganzen Spielsatz melden.
    this.schreiber = this.here.slice();
    this.saetze = { folge: [...DISCORD_CHAT.folge], zuschlag: [...DISCORD_CHAT.zuschlag] };
    this.satzRnd = folge((seed ^ 0x5a72) >>> 0);
    // die Antworten warten auf ihren Moment; die Reaktionen kommen irgendwann im Stream
    this.offen = this.here.filter((f) => f.a).map((f) => f.a);
    for (const f of this.here) if (f.reaktion) g.later(f.reaktionT, () => g.chat(f.reaktion, f.name, g.crewBadge(f.name)));
    this.schnellT = 0;
    this.warTv = false;
    this.gegeben = new Set();
    // wer in diesem Stream schon ein Abo abgeschlossen hat oder neu VIP wurde (EINMAL)
    this.einmal = { sub: new Set(), vip: new Set() };
  }

  /**
   * Eine Spende, ein Abo (sub), ein verschenktes Abo (gift) oder ein neuer VIP (vip) des Streams: von einem der
   * Discord-Fans? Dann sein Name (wer noch nichts gegeben hat, eher), sonst null (es bleibt beim gewürfelten).
   */
  gibt(art) {
    if (!this.here.length || this.rnd() >= (DISCORD_CFG.gibt[art] || 0)) return null;
    // (ein Abo abschließen und neu VIP werden kann jeder nur einmal je Stream – Spenden und verschenkte Abos so oft er
    // will. Code-Audit 11 R20-D2, 19.12.2026: Bei gut 60 neuen VIPs je Stunde wurde derselbe Fan bis zu 9-mal „Neuer
    // VIP im Live-Bereich“)
    // (der Wurf für die Wahl kommt immer, auch wenn keiner mehr in Frage kommt: So bleibt die Folge der Fans dieselbe)
    const wurf = this.rnd();
    const schon = EINMAL.includes(art) ? this.einmal[art] : null;
    const wer = this.here.filter((f) => (!f.ohneSpenden || art === 'sub' || art === 'vip') && !schon?.has(f.name));
    if (!wer.length) return null;
    const w = wer.map((f) => (this.gegeben.has(f.name) ? 1 : DISCORD_CFG.neu));
    let r = wurf * w.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < w.length - 1 && (r -= w[i]) > 0) i++;
    const name = wer[i].name;
    this.gegeben.add(name);
    schon?.add(name);
    return name;
  }

  /** Ist das einer von ihnen? Keine zufälligen Spendentexte unter diesen Namen. */
  ist(name) {
    return FANS.has(name);
  }

  /** Die Antwort, die auf diesen Moment wartet (und dann nicht mehr), oder null. */
  nimm(wann) {
    const i = this.offen.findIndex((a) => a.wann === wann);
    return i < 0 ? null : this.offen.splice(i, 1)[0];
  }

  /** Ein Moment ist da: Wartet eine Antwort darauf, kommt sie kurz danach (extra: so viel später, Sekunden). */
  moment(wann, extra = 0) {
    const a = this.nimm(wann);
    if (!a) {
      this.kommentar(wann, extra);
      return;
    }
    const g = this.g;
    const at = extra + this.between(DISCORD_CFG.nach[0], DISCORD_CFG.nach[1]);
    g.later(at, () => g.chat(a.text, a.name));
    if (a.antwort) g.later(at + this.between(DISCORD_CFG.antwort[0], DISCORD_CFG.antwort[1]), () => g.chat(a.antwort.text, a.antwort.name));
  }

  /** Nach dem Zuschlag oder einer Folge, wenn keine Originalantwort ansteht. Die Sätze wiederholen sich nicht. */
  kommentar(wann, extra) {
    const texte = this.saetze[wann];
    if (!texte?.length || !this.schreiber.length) return;
    const g = this.g;
    const { name } = this.schreiber.pop();
    const [text] = texte.splice(Math.floor(this.satzRnd() * texte.length), 1);
    g.later(extra + 2 + this.satzRnd(), () => {
      if (!g.tv && !g.charging && !(g.funkloch > 0)) g.chat(text, name, g.crewBadge(name));
    });
  }

  /** Jedes Bild der Reise: Fährt der Wagen schnell genug, eine Weile lang? Ist eben eine Folge BrunnenTV zu Ende? */
  update(dt) {
    const g = this.g;
    if (this.warTv && !g.tv) this.moment('folge');
    this.warTv = !!g.tv;
    if (!this.offen.length) return;
    const schnell = !g.tv && !g.charging && (g.player?.kmh || 0) > DISCORD_CFG.kmh;
    this.schnellT = schnell ? this.schnellT + dt : 0;
    if (this.schnellT >= DISCORD_CFG.fuer) this.moment('schnell');
  }

  between(a, b) {
    return a + (b - a) * this.rnd();
  }

  int(a, b) {
    return a + Math.floor(this.rnd() * (b - a + 1));
  }
}
