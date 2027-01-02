// Teil der Regie einer Fahrt (Game, game.js): Zuschauer, Spenden und Chat: Zufriedenheit, Trödeladam, Sammelaktionen,
// Crew, „5 Cent, wenn du …“, Jobs.
// Die Methoden stehen hier, gehören aber zu Game – game.js hängt sie an (attachParts); this ist das Spiel.
import { andenkenAm } from '../../data-andenken.js';
import { ABBRUCH } from '../../data-memes.js';
import { ABBRUCH_RULE } from '../memes.js';
import { CHAT, CREW, CREW_LINES, viewerName, viewerNameAt, fillTemplate, fmtBetrag } from '../../data.js';
import { clamp, rand, randInt, chance, pick, shuffle, fmtCent, fmtEuro, fmtNum } from '../../util.js';
import { ZUFRIEDEN } from '../satisfaction.js';
import { WAVE, chatGap } from '../wave.js';
import { verenaLive } from '../../verena.js';
import { FIVE_JOBS, FIVE_JOBS_TEXT, jobSatz } from '../fivejobs.js';
import { DS } from '../durchsagen.js';
import { FRIST } from '../frist.js';
import { istSpaet } from '../tageszeit.js';
import { SYNC_CODE } from '../synccode.js';
import { RAIDER } from '../grosse.js';
import { PROFILES } from '../trip.js';

const minuten = ([von, bis]) => rand(von, bis) * 60;

// „5 Cent, wenn du …“: Nur bei einem Teil der Angebote (LAGE_SHARE) achtet der Chat auf die Lage, die übrigen kommen
// aus dem großen Vorrat – sonst gäbe es fast nur Regen- und Brunnen-Angebote, denn eins von beiden ist fast immer.
// Passt eins zur Lage, darf es kommen, sobald die Uhr weniger als so viele Sekunden zeigt: Ein Ziel, ein Brunnen
// oder Elsa sind nur kurz da und selten, ein Laster, Regen oder eine lange Gerade öfter.
export const LAGE_SHARE = 0.4;
const OFFER_EARLY = { ziel: 100, brunnen: 100, elsa: 100, laster: 50, regen: 50, schnee: 50, gerade: 40 };
// Lange Gerade: Die Krümmung unter dem Wagen (aus dem Kurs, siehe course.js) bleibt so klein, dass die Straße auf
// 200 m höchstens 1 m zur Seite läuft, und das schon so viele Meter lang.
const STRAIGHT_KAPPA = 1 / 20000;
const STRAIGHT_RUN = 400;
// Wie flott der Chat schreibt, je nach Stufe der heimlichen Chat-Stimmung (0 im Keller … 4 bester Laune)
const CHAT_PACE = [1.3, 1.12, 1, 0.92, 0.85];
// Still ist es im Chat (chatStill), wenn die Zuschauer in den letzten sekunden Sekunden höchstens zeilen Zeilen geschrieben
// haben. (Im Mittel sind es sechs, wenn die Stimmung im Keller ist, und acht bei bester Laune)
export const STILL = { zeilen: 5, sekunden: 10 };
// Die Zuschauerzahl steht (zuschauerStabil), wenn sie in den letzten sekunden Sekunden höchstens um den Anteil spanne
// auseinanderlag und höchstens um den Anteil netto neben der Zahl davor liegt. (Nach einem großen Raid gehen seine Leute
// wieder, minutenlang knapp fünf Prozent je halbe Minute. Gemessen in vier Streams zu 40 Minuten: So steht sie in einem
// Sechstel der Zeit, in der Viertelstunde nach einem großen Raid in einem Zwanzigstel)
export const STABIL = { sekunden: 30, spanne: 0.05, netto: 0.02 };
// so lange leuchtet die Zuschauerzahl nach dem Höhepunkt einer Szene (hoehepunkt): Der Schub wächst gut sechs Sekunden lang
const LEUCHTET = 8.6;
// Einschaltquote für den Abspann (menus.js, ui/quotechart.js): alle QUOTE_DT Sekunden die höchste Zuschauerzahl seither,
// mit der Sendezeit dazu (Reiseuhr, Game.airtime – die Achse der Kurve)
export const QUOTE_DT = 5;
/**
 * „Trödeladam“ (der Eigentümer, 20.11.2026): Wer lange steht (stand Sekunden, ohne Szene und ohne Halt am Ziel),
 * lange unter dem Tempo des Navis bleibt (Fortschritt unter slowPace, slowFor Sekunden lang; satisfaction.js) oder
 * eine Runde vertrödelt (Urteil am Ziel unter round), den nennt der Chat so – mit Abstand (cool Sekunden, mit jedem
 * Mal etwas mehr, höchstens das Dreifache), und es kostet die Stimmung ein wenig (mood).
 * „Trödel Mini Adam“ (der Eigentümer, 19.12.2026, „A + D“): Fährt er rechts rechts Sekunden lang auf der rechten Spur
 * der Autobahn und trödelt (RECHTS_AB und Game.rolltLangsam, dieselbe Lage wie bei der „Verkehrsmeldung: Ein Mini Adam
 * fährt rechts“), ruft der Chat ihn so; nennt der Chat ihn in einem Stream mindestens titel-mal so, trägt der Abspann den
 * Titel (Game.over.troedel, menus.js).
 */
export const TROEDEL = { stand: 14, slowPace: 0.7, slowFor: 45, rechts: 20, round: 0.8, cool: 75, mood: 0.03, titel: 3 };
// die Stichworte (ereignisse.js FACTS) für „auf der Autobahn, auf der rechten Spur“; dazu fährt er langsam (Game.rolltLangsam)
// (über Game.fits, nicht FACTS selbst: ereignisse.js holt sich untag von hier)
const RECHTS_AB = '[ab rechts]';
// so oft greift der Chat zu einem Running Gag (CHAT.meme), wenn einer zum Moment passt
const MEME_SHARE = 0.18;
// beim Plaudern kommt ein Satz erst wieder, wenn der Chat so viele andere aus den Vorräten nahm (knapp eine halbe Stunde)
export const PLAUDER_RUHE = 1200;
/**
 * So plaudert, wer eben erst dazukommt. Das schreibt nur, von wem in diesem Stream noch nichts kam (neuerName). (Code-Audit 11
 * R78-A5, 24.12.2026, beim Mitlesen gefunden: „Kappandramäßige Zusammenfassung bitte, bin grad erst rein“, von jemandem, der
 * schon acht Minuten mitschrieb)
 */
export const GRAD_REIN = /\bbin grad (?:erst )?rein\b|\berster stream für mich\b/i;
/** Der Satz ohne seine Stichworte: „[ab] Wir sind …“ → „Wir sind …“. */
export const untag = (line) => (line.charCodeAt(0) === 91 ? line.slice(line.indexOf(']') + 2) : line);
/**
 * Das Fundstück (data-andenken.js) am Straßenrand des Orts, durch den der Wagen gerade fährt. Seinen Satz schreibt der Chat im
 * Vorbeifahren (andenkenChat). undefined im Startort, ohne Fundstück und solange der Ort noch nicht gebaut ist.
 */
export function fundstueckHier(g) {
  const sec = g.world.trip?.()?.section;
  if (sec?.kind !== 'stadt' || sec.start || sec.spotS === undefined) return undefined;
  const plan = g.world.town?.(sec)?.plan;
  const stueck = plan?.andenken ? andenkenAm(plan.place.key, g.streamNr) : undefined;
  return stueck?.name === plan?.andenken ? stueck : undefined;
}

/**
 * Name für eine Spende des Streams: gewürfelt wie immer, außer ein Stammgast gibt sie (Game.stamm.donor) oder einer der
 * Discord-Fans (Game.discord.gibt, discordfans.js).
 */
function pickName(g) {
  const name = viewerName();
  return g.stamm.donor(name) || g.discord?.gibt('spende') || name;
}

export class StreamPart {
  // --- Zuschauer, Spenden, Chat ------------------------------------------------------
  updateViewers(dt) {
    const p = this.player;
    this.watchTraffic(dt);
    // Die Stream-Kasse rechnet: Stimmung, Zuschauer und wer gerade etwas gibt (siehe economy.js). Wie viele
    // zuschauen, hängt an Sendezeit, Stimmung und Trubel – nicht an der gefahrenen Strecke.
    const d = this.ecoIn;
    const b = this.blitzer;
    d.kmh = p.kmh;
    // in der Tempo-120-Zone ist langsam fahren richtig – genauso in der Baustelle und wo die Strecke selbst das Tempo
    // begrenzt (Welt: Rampen, Landstraßen, Orte, der Halt am Ziel). (Code-Audit 11 R69-A1, 23.12.2026: Die Baustelle
    // fehlte. Wer ihre 80 hielt, verlor dort gut die Hälfte der guten Laune, „Sie gähnen und wollen Tempo“)
    d.limit = (!!b && p.s > b.limitS - 200 && p.s < b.endS) || this.bau.zoneLimit(p.s) < Infinity || p.limits.vmax < Infinity;
    d.stuck = this.stuck && !d.limit;
    // abseits der Autobahn gibt es keine linke Spur, die er nutzen oder liegen lassen könnte
    d.leftOpen = this.left.open && !this.offAutobahn;
    d.inLeft = p.inLeftLane;
    d.funkloch = this.funkloch > 0;
    // Reise: Ein zufriedener Chat gibt mehr und lockt mehr Zuschauer an (satisfaction.js gain, audience)
    this.updateZufrieden(dt, d);
    this.updateTroedel(dt, d);
    for (const e of this.eco.update(dt, d)) this.onStream(e);
    this.viewers = this.eco.viewers;
    this.merkeZuschauer();
    this.peakViewers = Math.max(this.peakViewers, this.viewers);
    this.stats.maxViewers = this.peakViewers;
    this.quote.max = Math.max(this.quote.max, this.viewers);
    if (this.t >= this.quote.next) {
      // (die Spitze des Schritts, Game.start quote.max – Code-Audit 11 R26-Z2)
      this.quote.v.push(Math.round(this.quote.max));
      this.quote.max = 0;
      this.quote.a.push(Math.round(this.airtime));
      this.quote.next += QUOTE_DT;
    }
    if (!this.recordShown && this.viewers > this.zuschauerRekord() && this.t > 45) {
      this.recordShown = true;
      this.eco.cheer('record');
      this.bot('victoria', `Neuer Zuschauerrekord: ${fmtNum(Math.round(this.viewers))} Zuschauer!`);
      this.audio.record();
      this.onMood('proud', 1);
      this.burst(CHAT.record, 4, 2.5);
      this.ui.toast('🏆 Neuer Zuschauerrekord!', 'good');
    }
  }

  /** Der Zuschauerrekord aller Streams bis zu diesem (ein Rekord ist es erst ab 500). */
  zuschauerRekord() {
    return Math.max(500, this.save.best.viewers || 0);
  }

  /**
   * Reise: Zufriedenheit des Chats fortschreiben. Gezählt wird, solange ein Ziel gilt und der Wagen nicht am Brunnen
   * (BrunnenTV, Halt) oder an der Säule steht; R ist die Fahrzeit, die das Navi bis zum Ziel nennt.
   */
  updateZufrieden(dt, d) {
    const Z = this.zufrieden;
    const nv = this.navi;
    const counted = !!nv.target && !nv.stopping && !this.tv && !this.charging && !this.automat && !this.world.stopping();
    const secs = counted ? nv.driveSecs() : Infinity;
    // (das Navi rechnet auf der Autobahn überall mit 137 km/h, in der Baustelle sind 80 erlaubt: Wer die hält, ist dort so
    // zügig wie sonst im Tempo des Navis – R69-A1)
    const erlaubt = this.bau.zoneLimit(this.player.s) / PROFILES.ab.pace;
    Z.update(dt, { secs, counted, kmh: this.player.kmh, erlaubt });
    d.gain = Z.gain;
    d.audience = Z.audience;
    // der Fortschritt zum Ziel bewegt auch die heimliche Stimmung (economy.js PROGRESS) – solange gezählt wird
    d.pace = counted && Number.isFinite(secs) ? Z.pace : undefined;
    d.near = secs;
  }

  /**
   * Der Höhepunkt einer Szene (der Ruf „Schöner Brunnen!“, der Ausgang am Kaugummiautomaten, ein Mitleidskauf): Der Chat
   * ist zufriedener (ZUFRIEDEN.tv), und oben links leuchtet die Zuschauerzahl, solange sie steigt. Stimmung und Zuschauer
   * hebt eco.cheer (economy.js HOEHEPUNKT).
   */
  hoehepunkt() {
    this.zufrieden.hoehepunkt();
    this.viewersUpT = this.t + LEUCHTET;
  }

  /** Was der Höhepunkt gebracht hat, steht danach kurz am Rand (was: die Szene, seit: die Zuschauer davor). */
  zuwachs(was, seit) {
    const plus = Math.round(this.viewers - seit);
    if (plus >= 20) this.ui.toast(`📈 ${was}: +${fmtNum(plus)} Zuschauer`, 'good', 'zuschauer');
  }

  /**
   * Trödeladam (TROEDEL): Steht der Wagen lange ohne Grund – keine Folge, kein Ladestopp, kein Halt am Brunnen, kein
   * Funkloch, kein Auto vor ihm – oder bleibt er lange unter dem Tempo des Navis (d.pace, nur solange ein Ziel zählt),
   * ruft ihn der Chat so.
   */
  updateTroedel(dt, d) {
    const Tr = this.troedel;
    const scene = !!(this.tv || this.charging || this.automat || this.halt || this.navi.stopping || this.world.stopping() || this.funkloch > 0);
    // Hinter einem Langsamen festgehangen trödelt er nicht: Das ist Stau, dazu hat der Chat eigene Sätze (CHAT.stuck).
    // (Code-Audit 11 R67-A10, 23.12.2026: Das galt nur für rechts. Stand auf der Autobahn ein Auto vor ihm, rief der
    // Chat nach 14 Sekunden „Trödeladam parkt wie ein Profi“)
    Tr.standT = !scene && !this.stuck && this.player.kmh < 3 ? Tr.standT + dt : 0;
    Tr.slowT = !scene && Number.isFinite(d.pace) && d.pace < TROEDEL.slowPace ? Tr.slowT + (this.stuck ? 0 : dt) : 0;
    // (seit: so lange schon ohne Pause, für das Stichwort troedelt)
    const langsam = !scene && this.rolltLangsam();
    Tr.seit = langsam ? Tr.seit + dt : 0;
    Tr.rechtsT = langsam && !this.offAutobahn && this.fits(RECHTS_AB) ? Tr.rechtsT + dt : 0;
    if (Tr.standT > TROEDEL.stand) this.troedeln('steht');
    else if (Tr.rechtsT > TROEDEL.rechts) this.troedeln('rechts');
    else if (Tr.slowT > TROEDEL.slowFor) this.troedeln('langsam');
  }

  /** Der Chat nennt ihn Trödeladam (why: steht · rechts · langsam · runde) – nie öfter als alle TROEDEL.cool Sekunden. */
  troedeln(why) {
    const Tr = this.troedel;
    Tr.standT = 0;
    Tr.slowT = 0;
    Tr.rechtsT = 0;
    // (ein Spitzname nutzt sich ab: Mit jedem Mal wartet der Chat etwas länger, bis er ihn wieder ruft)
    if (this.t - Tr.lastT < TROEDEL.cool * Math.min(3, 1 + Tr.n / 2)) return;
    Tr.lastT = this.t;
    Tr.n++;
    // (rechts: Die Seite ist die der Simulation. Im Linksverkehr tauscht sie main.js uiFacade wie bei jedem Satz; bis zum
    // 22.12.2026 tauschte sie auch diese Zeile, und in London hieß es wieder „auf der rechten Spur“ – Hinweis von Codex)
    this.chat(this.chatLine(CHAT.troedel[why]));
    if (chance(0.45)) this.later(rand(1.2, 2.2), () => this.chat(this.chatLine(CHAT.troedel.echo)));
    this.eco.sway(-TROEDEL.mood, 'troedel');
  }

  /**
   * Was der Chat am Verkehr sieht: Überholen unterhält, lange hinter jemandem herzuckeln langweilt.
   * Viermal pro Sekunde hinschauen genügt.
   */
  watchTraffic(dt) {
    this.trafficT -= dt;
    if (this.trafficT > 0) return;
    this.trafficT = 0.25;
    const p = this.player;
    const ahead = this.seenAhead;
    let stuck = false;
    for (const c of this.traffic.cars) {
      // abseits der Autobahn fährt deren Verkehr woanders weiter: Dort überholt und bremst ihn nur, wer an ihrem Ende mit
      // ihm hinausfuhr (world/traffic.js weg)
      if (this.offAutobahn && !c.weg) continue;
      const ds = c.s - p.s;
      if (ds > 0) {
        // eben war er noch hinter Mini Adam: Er ist vorbeigezogen
        if (this.seenBehind.delete(c)) this.vorbeiT = this.t;
        ahead.add(c);
        // dicht hinter jemandem auf derselben Spur, ohne schneller zu sein
        if (ds < 34 + c.len / 2 && Math.abs(c.x - p.x) < 1.5 && p.speed < c.speed + 2.5) stuck = true;
      } else {
        this.seenBehind.add(c);
        if (ahead.delete(c) && p.speed > c.speed + 1) {
          this.stats.overtakes++;
          this.eco.cheer('overtake');
        }
      }
    }
    // (dort hält ihn niemand auf, solange er so schnell fährt, wie man darf)
    this.stuck = stuck && p.kmh < 125 && !(this.offAutobahn && this.haeltLimit());
    if (this.stuck) this.stauT = this.t;
    if (this.stuck && this.eco.stuckT > 9 && this.t > this.stuckChatT) {
      this.stuckChatT = this.t + 25;
      this.chat(this.chatLine(CHAT.stuck));
    }
  }

  /** Was das Publikum gerade getan hat (Ereignisse der Stream-Kasse, siehe Economy.update). */
  onStream(e) {
    switch (e.type) {
      case 'donation': {
        // (manche Spende kommt von einem Stammgast, stamm.js; der Name wird trotzdem gewürfelt, damit der Zufall gleich bleibt)
        const wer = pickName(this);
        // Etwa bei jeder dritten steht etwas dabei. (Den Text zieht spendentexte.js aus dem eigenen Zufall. Die Zahl, die
        // ihn bis zum 22.12.2026 wählte, wird trotzdem gewürfelt, damit der Zufall gleich bleibt.)
        const dazu = chance(0.35);
        if (dazu) rand();
        const { name, what, line } = this.spendentexte.spende(wer, e.amount, dazu, this.discord?.ist(wer));
        this.donate(name, e.amount, what, { line });
        if (chance(0.25)) this.later(0.9, () => this.chat(this.chatLine(CHAT.thanks)));
        break;
      }
      case 'sub': {
        let name = viewerName();
        // eine Verlängerung kommt gern von einem Stammgast, mit seinen echten Monaten (stamm.js) – nur, wenn er in diesem
        // Stream noch kein Abo verlängert hat (gewürfelt wird trotzdem, damit der Zufall gleich bleibt; einmalig unten)
        let regular = e.kind === 'resub' ? this.stamm.resub() : null;
        if (regular && this.fans.abos.includes(regular.name)) regular = null;
        if (regular) {
          name = regular.name;
          e.months = regular.months;
        }
        const gift = e.kind === 'gift';
        // ein neues oder verschenktes Abo kommt gern von einem der Discord-Fans (discordfans.js; eine Verlängerung nicht:
        // seit wann sie abonniert haben, weiß das Spiel nicht)
        const fan = e.kind === 'resub' ? null : this.discord?.gibt(gift ? 'gift' : 'sub');
        if (fan) name = fan;
        // (ein eigenes Abo schließt jeder höchstens einmal je Stream ab oder verlängert es – auch ein gewürfelter Name:
        // einmalig. Code-Audit 11 R48-D1, 20.12.2026: Ein Stammgast verlängerte bis zu achtmal in 40 Minuten, „ElsaEdith
        // verlängert das Abo – schon 5 Monate dabei!“, und wer eben „ein Abo abgeschlossen“ hatte, verlängerte es später)
        // (… und wer sich eben als neu vorgestellt hat, ist nicht schon Monate dabei: R70-A4)
        if (!gift) name = this.einmalig(name, e.kind === 'resub' ? [...this.fans.abos, ...this.neue] : this.fans.abos);
        const tier = e.tier > 1 ? ` (Stufe ${e.tier})` : '';
        // (ein Stammgast im ersten Stream hat einen Monat: Audit 11 R4-Q1, „schon 1 Monate dabei“)
        const monate = e.months === 1 ? 'einen Monat' : `${e.months} Monate`;
        this.bot('james', gift ? `${name} verschenkt ${e.count === 1 ? 'ein Abo' : e.count + ' Abos'} an den Chat! 🎁`
          : e.kind === 'resub' ? `${name} verlängert das Abo${tier} – schon ${monate} dabei! 🎉`
            : `${name} hat ein Abo abgeschlossen${tier}! 🎉`);
        if (gift && e.count >= 20) this.oha?.merke('abos');
        if (!gift) this.fans.abos.push(name);
        this.earn(e.amount, 'Abos');
        this.audio.coin();
        this.stats.subs += gift ? e.count : 1;
        if (gift) this.fans.gifts[name] = (this.fans.gifts[name] || 0) + e.count;
        this.eco.donated(e.amount);
        // („Neues Abo!“ ruft der Chat nur zu einem neuen, „Verlängert!“ nur zu einer Verlängerung – und „Abo-Regen“ nur,
        // wenn es mehrere waren: FACTS mehrabos)
        if (gift) this.geschenkt = e.count;
        const rufe = gift ? CHAT.subGift : [...CHAT.sub, ...(e.kind === 'resub' ? CHAT.resub : CHAT.subNeu)];
        this.burst(rufe, gift ? Math.min(3, 1 + e.count) : randInt(1, 2), 2.5);
        break;
      }
      case 'vip': {
        // (der Name wird trotzdem gewürfelt, damit der Zufall gleich bleibt; ein Discord-Fan wird gern VIP)
        const roll = viewerName();
        // (neu VIP wird jeder höchstens einmal je Stream – auch ein gewürfelter Name, einmalig: Code-Audit 11 R47-E2)
        const name = this.einmalig(this.discord?.gibt('vip') || roll, this.fans.vips);
        this.bot('james', e.amount > 7.99 ? `Neuer VIP im Live-Bereich: ${name} – und legt freiwillig ${fmtCent(e.amount)} hin! 👑`
          : `Neuer VIP im Live-Bereich: ${name} (${fmtCent(e.amount)} im Monat) 👑`);
        this.earn(e.amount, 'VIP-Abos');
        this.audio.coin();
        this.stats.vips++;
        this.fans.vips.push(name);
        this.eco.donated(e.amount);
        if (chance(0.7)) this.later(0.8, () => this.chat(this.chatLine(CHAT.vip)));
        break;
      }
      case 'sammel': {
        const S = this.sammel;
        if (!S) break;
        // (in den Streamabbruch zahlen Trolle und Unzufriedene, oft still aus dem Lurk: ABBRUCH.zahler)
        const name = S.id === 'abbruch' && chance(0.55) ? pick(ABBRUCH.zahler) : viewerName();
        // der letzte Beitrag schießt meist übers Ziel hinaus: dann kein „22,00 € von 20 €“, sondern Jubel
        const now = e.done ? 'Ziel erreicht! 🎯' : `jetzt ${fmtCent(e.sum)} von ${fmtEuro(e.goal)}`;
        this.donate(name, e.amount, '', { label: 'Sammelaktionen', line: `Sammelaktion: ${name} legt ${fmtCent(e.amount)} dazu – ${now}` });
        if (e.half) this.later(0.6, () => this.bot('claudia', `Sammelaktion »${S.name}«: ${fmtCent(e.sum)} von ${fmtEuro(e.goal)} – ${e.sum * 2 > e.goal ? 'schon über die Hälfte' : 'Halbzeit'}!`));
        if (e.done) {
          // (schon ab dem letzten Beitrag kommt keine andere Streife mehr: R82-A40)
          if (S.id === 'polizei') this.ehrenrunde = true;
          this.later(0.9, () => this.finishSammel(S, e.sum));
        }
        break;
      }
      case 'clean':
        // eine volle Minute Fahrt ohne Kratzer: Das fällt auch dem Chat auf
        if (chance(0.5)) this.chat(this.chatLine(CHAT.clean));
        if (e.amount) this.laterGeld(rand(0.9, 2), e.amount, () => this.donate(viewerName(), e.amount, 'sauberes Fahren'));
        break;
      case 'level':
        // die Stimmung ist deutlich umgeschlagen: Das Sprachstudio sagt es bald an (frühestens eine halbe Minute nach
        // der letzten Ansage, damit es bei einer Laune an der Kante nicht ständig hin und her meldet)
        this.studio.turned(e.level > e.from);
        // steigt sie, freut sich Mini Adam mit (sein Gesicht hängt an diesem Ereignis, nie am Stimmungswert selbst)
        if (e.level > e.from) this.onMood('happy', 0.6);
        break;
      default:
        break;
    }
  }

  /**
   * Die Sammelaktion Streamabbruch (memes.js, ABBRUCH): Claudia eröffnet sie wie jede andere, nur mit dem hohen Ziel
   * ABBRUCH_RULE.goal; wird sie voll, endet der Stream mit dem Abspann. Läuft schon eine Sammelaktion, gibt es keine
   * (false).
   */
  startAbbruch() {
    if (this.sammel || this.eco.sammel || !this.running) return false;
    this.sammel = { id: 'abbruch', name: ABBRUCH.name };
    const goal = this.eco.startSammel({ goal: ABBRUCH_RULE.goal, grumpy: true });
    this.bot('claudia', fillTemplate(ABBRUCH.start, { name: ABBRUCH.name, ziel: fmtEuro(goal) }));
    this.burst(ABBRUCH.chat, 3, 3);
    return true;
  }

  /**
   * Sammelziel erreicht: Claudia verkündet es – und dann passiert, wofür gesammelt wurde. In einer Szene oder einem
   * Funkloch wartet sie, bis es vorbei ist (wie die Aktionen, ereignisse.js updateEvents), nur der Streamabbruch gehört
   * dazu. (Code-Audit 11 R78-A16, 24.12.2026: Bezahlt ist bezahlt. Mitten in einer Folge ging die Kofferraum-Kamera an, die
   * niemand sah, und die Ehrenrunde der Polizei Gifhorn fiel aus, wenn der Topf nicht gerade auf der Autobahn voll wurde:
   * 12 von 24 Mal in 8 simulierten Streams.)
   */
  finishSammel(S, sum) {
    if (S.id !== 'abbruch' && this.sammelWartet()) return void this.later(0.5, () => this.finishSammel(S, sum));
    this.sammel = null;
    this.bot('claudia', `Sammelaktion »${S.name}« geschafft: ${fmtCent(sum)} gesammelt! 🎉`);
    this.ui.toast(`🎉 Sammelaktion geschafft: ${S.name}`, 'good');
    this.audio.record();
    this.eco.cheer('funny');
    this.burst(CHAT.sammelDone, 3, 2.5);
    switch (S.id) {
      case 'hupen':
        // Die drei Huptöne beginnen gleich. Vor einer wartenden Abstimmung erklären, wer hupt.
        this.ui.toast('📯 Hupkonzert vom Chat: Mini Adams Hupe dreimal', 'info', 'hupe', null, { ...FRIST.jetzt, sofort: true });
        for (let i = 0; i < 3; i++) this.later(0.5 + i * 0.45, () => this.audio.horn());
        break;
      case 'kofferraum':
        // (die Kofferraum-Kamera zeigt der Mittelbildschirm: aus der Drohne sieht man ihn nicht)
        this.sobald('🎉 Kofferraum-Party: Sie steigt, sobald das Cockpit im Bild ist', () => {
          if (!this.fits('[cockpit]')) return false;
          this.fx.trunk(7);
          this.memes.trunk();
          return true;
        });
        break;
      case 'abbruch':
        // Streamabbruch (memes.js): Technik kaputt, dunkel, kalt, reicht für heute – liebevoll mit dem Abspann
        this.bot('claudia', istSpaet(this.clock) ? ABBRUCH.voll : ABBRUCH.vollTag);
        // (ihr Abschied gehört zur Szene, in der der Stream endet – Ladestopp, Automat, Folge –, wie „Keine Gebote mehr“:
        // Game.say hielte ihn sonst bis nach der Szene zurück, und die endet vor dem Abspann nicht. Entscheidung des
        // Eigentümers 19.12.2026, Code-Audit 11 R30-Antwort-q)
        this.later(2.2, () => this.say(ABBRUCH.omi, 'sleepy', { scene: true }));
        this.later(1.5, () => this.burst(CHAT.streamEnde, 3, 2.4));
        // (der Abspann wartet, bis OMI ausgeredet hat: Game.endNach – Audit 8, SZ2, 16.12.2026)
        this.endNach('abbruch', ABBRUCH.omi, 7);
        break;
      case 'frosch':
        this.flackern(3);
        break;
      default: {
        // (sie fährt nur auf der Autobahn vor, auf der er fährt, nicht in der Baustelle und nie zu zweit. Solange sie
        // aussteht, kommt keine Streife einfach mal so: updateEvents. Code-Audit 11 R81-A25, 30.12.2026, beim Mitlesen: Nach
        // drei Minuten in Soltau kam auf der Autobahn sofort die zufällige, die bezahlte erst zwei Minuten später)
        const seit = this.t;
        this.ehrenrunde = true;
        this.sobald('🚓 Ehrenrunde der Polizei Gifhorn: Sie kommt auf der nächsten freien Autobahn', () => {
          if (!this.rufeEhrenrunde()) return false;
          if (this.t - seit > 10) this.ui.toast('🚓 Jetzt kommt sie: die Ehrenrunde der Polizei Gifhorn', 'good', 'sammel', null, FRIST.jetzt);
          return true;
        });
        break;
      }
    }
  }

  rufeEhrenrunde(nachholen = false) {
    if (this.offAutobahn || this.bau.active || !this.callPolice('DANKE, CHAT!', { ehrenrunde: true, nachholen })) return false;
    this.ehrenrunde = false;
    return true;
  }

  /** Läuft gerade eine Szene, hält der Wagen, oder ist das Bild weg? Dann sähe niemand, wofür gesammelt wurde. */
  sammelWartet() {
    return !!(this.tv || this.charging || this.automat || this.halt || this.navi.stopping || this.funkloch > 0);
  }

  /**
   * Bezahlt ist bezahlt: versuch() tut es und wird dann wahr. Geht es gerade nicht, steht hinweis am Rand, und jede
   * Sekunde versucht er es wieder, nur nicht in einer Szene oder einem Funkloch. (Code-Audit 11 R83-A63, 31.12.2026, Fund
   * von Codex: Fiel das Bild aus, während sie auf ihren Einsatz wartete, stieg die Kofferraum-Party im Funkloch)
   */
  sobald(hinweis, versuch) {
    if (versuch()) return;
    this.ui.toast(hinweis, 'info', 'sammel', null, FRIST.neu);
    this.sammelNachholen(versuch);
  }

  sammelNachholen(versuch) {
    const wieder = () => (!this.sammelWartet() && versuch()) || this.later(1, wieder);
    this.later(1, wieder);
  }

  /**
   * Der Ton des Chats folgt seiner Zufriedenheit – zufrieden klingt er öfter flott, unzufrieden ruft er nach Tempo
   * (ZUFRIEDEN.happy/grumpy). Gut gelaunt ist er schon beim Start, das Tempo lobt er erst, wenn er etwas davon gesehen hat –
   * und nicht, solange der Wagen hinter jemandem festhängt. Nach Tempo ruft er nur, wenn Mini Adam langsam ist und
   * schneller dürfte. (Code-Audit 11 R69-A3, 23.12.2026: Nach drei Minuten Stand auf der Autobahn hieß es auch bei 196 km/h
   * noch „Trödel-Adam! 🐌“ und „Ein bisschen mehr Tempo bitte“)
   */
  zufriedenPool() {
    const Z = this.zufrieden;
    if (Z.value >= ZUFRIEDEN.happy) return chance(ZUFRIEDEN.happyShare) && !this.fits('[start]') && !this.stuck ? CHAT.flott : null;
    if (Z.value <= ZUFRIEDEN.grumpy) return chance(ZUFRIEDEN.grumpyShare) && this.causeTrue('langsam') ? CHAT.schneller : null;
    return null;
  }

  /** Abzeichen im Chat: Die Mods tragen MOD. */
  crewBadge(name) {
    return CREW.mods.includes(name) ? { badge: 'MOD' } : {};
  }

  /**
   * Reise: die Leute des Streams (data.js CREW) – die Raids von König Knolli und Scarbex (grosse.js: je höchstens einmal) und
   * ihr Jubel danach, die Raids der kleinen Streamer (kleine.js), die Mods, die Discord-Erinnerung und das stille Herz.
   * Ihre Uhren laufen nicht, solange der Stream im Funkloch hängt.
   */
  updateCrew(dt) {
    const T = this.crewT;
    if (this.funkloch > 0) return;
    // die Discord-Fans (discordfans.js): ihre Antworten, wenn sie passen
    this.discord?.update(dt);
    this.kleine.update(dt);
    for (const k in T) T[k] -= dt;
    // (hat der Hausmeister der Großfamilie seinen Auftritt, wartet der Raid: Mittendrin ist der Chat knapp drei Sekunden weg)
    if (T.raid <= 0 && !this.gags.famila.laeuft) this.raid();
    for (const { id, name, zeichen, jubel: jubelt, danke } of RAIDER) {
      if (T[id] > 0) continue;
      T[id] = minuten(CREW.knolliEvery);
      if (chance(0.5)) {
        const v = randInt(CREW.cheer[0], CREW.cheer[1]);
        this.donate(name, v, '', { line: fillTemplate(CREW_LINES.cheer, { name, betrag: fmtCent(v), zeichen }) });
      } else this.donate(name, randInt(CREW.gift[0], CREW.gift[1]), '');
      this.later(1.4, () => {
        const jubel = chance(0.5);
        const line = pick(jubel ? jubelt : danke);
        // (seinen Jubel schreibt er oft selbst, den Dank an ihn nie – der kommt dann von einem Zuschauer, dessen Name der
        // Zufall des Chats würfelt: So zieht das übrige Spiel so viel aus Math.random wie bisher. Code-Audit 11 R40-C1,
        // 20.12.2026: In jedem vierten Fall schrieb König Knolli selbst „Danke, König Knolli! 👑“)
        const er = chance(0.5);
        this.chat(line, er && jubel ? name : er ? viewerNameAt(Math.floor(this.chatRnd() * 9973)) : viewerName());
      });
    }
    if (T.mod <= 0) {
      T.mod = minuten(CREW.modEvery);
      this.chat(this.chatLine(CREW_LINES.mod), pick(CREW.mods), { badge: 'MOD' });
    }
    if (T.discord <= 0) {
      T.discord = minuten(CREW.discordEvery);
      const who = pick(CREW.discord);
      this.chat(this.chatLine(CREW_LINES.discord), who, this.crewBadge(who));
    }
    if (T.heart <= 0) {
      T.heart = minuten(CREW.heartEvery);
      this.chat('❤', CREW.heart);
    } else if (!this.verenaHerz && this.t >= CREW.verenaAb && verenaLive()) {
      // das Live-Herz: Verena ist gerade selbst live (data.js CREW, src/verena.js) – ein Zuschauer merkt es, einmal je Stream
      this.verenaHerz = true;
      this.chat(CREW.verenaLive);
    }
  }

  /**
   * Ein Name für etwas, das jeder nur einmal je Stream tut (neu VIP werden, ein eigenes Abo abschließen): name, wenn er
   * noch nicht in schon steht, sonst ein anderer aus der festen Folge der Namen (viewerNameAt, zieht nichts aus
   * Math.random – der übrige Stream bleibt, wie er war). (Code-Audit 11 R47-E2, 20.12.2026: Die Discord-Fans gaben das
   * seit R20-D2 nur einmal, ein gewürfelter Name konnte es zweimal – Keim 1037, 40 min: „Neuer VIP im Live-Bereich:
   * Erdbeerkuchen“ nach 495 und 1637 s, und der Abspann nannte „neue VIPs 40“ in der Statistik, „Neue VIPs · 39 VIPs“
   * unter „Danke an“.) Groß- und Kleinschreibung zählt nicht, wie auf Twitch. (R76-A1, 24.12.2026: Kakao_mit_Sahne
   * spendete 75 €, zwei Minuten später hieß es „Willkommen, kakao mit sahne“.)
   */
  einmalig(name, schon) {
    const da = new Set(schon.map((n) => n.toLowerCase()));
    for (let k = 0; da.has(name.toLowerCase()) && k < 100; k++) name = viewerNameAt(schon.length * 7919 + k);
    return name;
  }

  /** Alle, von denen in diesem Stream schon etwas kam: ein Wort im Chat, ein Abo, eine Spende, ein Gebot. */
  bekannte() {
    const F = this.fans;
    return [...this.schrieb, ...F.abos, ...F.vips, ...Object.keys({ ...F.donors, ...F.bids, ...F.gifts })];
  }

  /**
   * Ein Name für jemanden, der eben erst dazukommt (er stellt sich als neu vor, ein Raid bringt ihn mit, oder er sagt es:
   * GRAD_REIN, FACTS neuling): name, wenn von ihm in diesem Stream noch nichts kam (bekannte), sonst ein anderer (einmalig).
   * (Code-Audit 11 R70-A4, 23.12.2026: Der Name war nur gewürfelt. Nach einer Stunde war es in jedem vierten Fall jemand,
   * der längst schrieb – heimlich_im_buero spendete nach sechs Minuten, und nach zwölf hieß es: „heimlich im buero ist zum
   * ersten Mal dabei. Willkommen im Tesla!“)
   */
  neuerName(name = viewerName()) {
    const neu = this.einmalig(name, this.bekannte());
    this.neue.push(neu);
    return neu;
  }

  /**
   * König Knolli oder Scarbex raidet (Reise; wer dran ist: grosse.js): Nora sagt es an, die Zuschauerzahl springt
   * (CREW.raid, verblasst langsam), er grüßt, und seine Leute sagen Hallo.
   */
  raid() {
    const R = CREW.raid;
    const wer = this.grosse.raidet();
    // Nach dem letzten großen Raid braucht kein kleiner mehr auf den nächsten großen zu warten.
    this.crewT.raid = this.grosse.raider ? minuten(R.every) : Infinity;
    if (!wer) return;
    this.crewT[wer.id] = minuten(CREW.knolliEvery);
    const n = Math.round(rand(R.n[0], R.n[1]) / 100) * 100;
    // (vom Zuschauerrekord spricht das Sprachstudio danach nur, wenn es so viele noch nie waren, auch heute nicht)
    const rekord = this.eco.viewers + n > Math.max(this.zuschauerRekord(), this.peakViewers);
    this.eco.raidIn(n, R.fade, rekord ? 'record' : 'raid');
    this.viewers = this.eco.viewers;
    this.thank('raids', wer.name, n);
    this.bot('nora', fillTemplate(CREW_LINES.raid, { name: wer.name, n: fmtNum(n) }));
    this.ui.toast(`${wer.zeichen} Raid von ${wer.name}: +${fmtNum(n)} Zuschauer`, 'good', 'raid');
    this.oha?.merke('raid');
    this.raidT = this.t;
    this.memes.raid(wer.id);
    this.later(1.3, () => this.chat(this.chatLine(wer.hallo), wer.name));
    shuffle([...wer.leute]).slice(0, 4).forEach((line, i) => this.later(2.2 + i * rand(0.5, 1.1), () => this.chat(line, this.neuerName())));
  }

  /** Ist es im Chat gerade still (STILL)? James und die anderen Bots zählen nicht mit. */
  chatStill() {
    const z = this.zeilen;
    return z.length <= STILL.zeilen || this.t - z[0] > STILL.sekunden;
  }

  /** Je Sekunde Spielzeit die erste, die niedrigste und die höchste Zuschauerzahl, so weit zurück, wie STABIL schaut. */
  merkeZuschauer() {
    const n = this.viewers;
    const s = Math.floor(this.t);
    const jetzt = this.pegel.at(-1);
    if (jetzt?.s === s) {
      jetzt.tief = Math.min(jetzt.tief, n);
      jetzt.hoch = Math.max(jetzt.hoch, n);
      return;
    }
    this.pegel.push({ s, erste: n, tief: n, hoch: n });
    while (this.pegel[0].s < s - STABIL.sekunden) this.pegel.shift();
  }

  /**
   * Steht die Zuschauerzahl gerade (STABIL)? In der ersten halben Minute des Streams weiß das noch niemand.
   * (Zuerst sah der Chat dafür in die Einschaltquote. Die merkt sich je fünf Sekunden nur die Spitze und kennt weder eine
   * kurze Delle noch den angefangenen Schritt: Durchsicht von Codex an PR 454, 24.12.2026)
   */
  zuschauerStabil() {
    const P = this.pegel;
    if (!P.length || this.t - P[0].s < STABIL.sekunden) return false;
    const tief = Math.min(this.viewers, ...P.map((p) => p.tief));
    const hoch = Math.max(this.viewers, ...P.map((p) => p.hoch));
    return hoch - tief <= STABIL.spanne * tief && Math.abs(this.viewers - P[0].erste) <= STABIL.netto * tief;
  }

  // Auch bei höherem Tempo und langer Pause zwischen zwei Plaudereien genau bei der Anfahrt.
  // Nur im gewählten Abschnitt, wenn das Stück tatsächlich gebaut ist. Kein Wurf für den Namen.
  andenkenChat() {
    const tr = this.world.trip?.();
    const sec = tr?.section;
    if (sec?.kind !== 'stadt' || sec.start || sec.spotS === undefined) return;
    const weg = sec.spotS - tr.s;
    if (weg > 39 || weg < 0) return;
    const stueck = fundstueckHier(this);
    if (!stueck || this.ortUsed.has(stueck.satz)) return;
    this.ortUsed.add(stueck.satz);
    this.chat(stueck.satz, viewerNameAt(sec.place * 7919));
  }

  updateChat(dt, kappa = 0) {
    this.updateCentOffers(dt, kappa);
    this.updateCrew(dt);
    this.andenkenChat();
    this.chatT -= dt;
    if (this.chatT <= 0) {
      // Die heimliche Stimmung färbt den Chat: wie flott er schreibt und was. Im Regen ist er ohnehin gesprächig.
      const lv = this.eco.level;
      const rainy = this.weather.level > 0.3;
      this.chatT = rand(1.5, 3.8) * clamp(600 / Math.max(this.viewers, 1), 0.75, 1.4) * CHAT_PACE[lv] * (rainy ? 0.9 : 1);
      const pool = rainy && chance(0.22) ? (this.schneit ? CHAT.snow : CHAT.rain)
        : lv < 2 && chance(lv === 0 ? 0.65 : 0.4) ? CHAT.restless
          : lv > 2 && chance(lv === 4 ? 0.65 : 0.4) ? CHAT.cheerful
            : chance(MEME_SHARE) ? CHAT.meme
              : this.zufriedenPool() || CHAT.ambient;
      // (ist der Wagen an einem Ort, den SkylineTV LIVE schon kennt, erinnert sich der Chat: ereignisse.js ortChat)
      const satz = this.ortChat() || this.plauderei(pool);
      this.chat(satz, GRAD_REIN.test(satz) ? this.neuerName() : undefined);
    }
    // ab und zu will jemand einen Gruß: „Wink mal!“, kurz danach winkt er (wave.js; nicht in einer Szene am Brunnen
    // oder an der Ladesäule – dort hat er anderes zu tun, der Wunsch kommt dann etwas später)
    this.waveChatT -= dt;
    if (this.waveChatT <= 0) {
      if (this.tv || this.charging || this.automat) this.waveChatT = 10;
      else {
        // (ohne Zufall: Satz, Name und Abstand folgen dem Zähler – der Gruß ändert nichts am übrigen Stream)
        const n = this.waveChatN++;
        this.waveChatT = chatGap(n + 1);
        this.chat(CHAT.winkMal[n % CHAT.winkMal.length], viewerNameAt(n));
        this.later(WAVE.chatDelay, () => this.waveAt('chat'));
      }
    }
  }

  /**
   * Ein Satz fürs Geplauder, aus dem Vorrat pool, wenn dort einer frisch ist: Seit er zuletzt im Chat stand, nahm der Chat
   * PLAUDER_RUHE andere aus den Vorräten. Ist der Vorrat so weit durch, erzählt der Chat eine Randbemerkung zu SkylineTV
   * LIVE oder etwas aus dem übrigen Geplauder; wiederholt wird erst, wenn auch dort nichts Frisches mehr passt.
   * (22.12.2026, gemessen über drei Stunden: In bester Laune kam jede Zeile aus CHAT.cheerful rund dreimal je Stunde, eine
   * aus CHAT.meme nur einmal in drei Stunden.)
   */
  plauderei(pool) {
    for (const p of [pool, CHAT.meme, CHAT.ambient]) {
      const satz = this.chatLine(p, PLAUDER_RUHE);
      if (satz) return satz;
    }
    return this.chatLine(pool) || this.chatLine(CHAT.ambient);
  }

  // --- „5 Cent, wenn du …“ ------------------------------------------------------------------
  /**
   * Ein Meme aus dem Stream: Alle paar Minuten bietet jemand lächerliche 5 Cent für eine Albernheit – nie zwei
   * Angebote kurz hintereinander, keins zweimal im selben Stream. Ab und zu passt eins zur Lage (Ziel erreicht,
   * Brunnen oder Elsa in Sicht, Laster vor uns, Regen, lange Gerade); das darf etwas früher kommen. Mini Adam geht nie
   * darauf ein: kein Geld, keine Aufgabe, kein Zähler, keine Antwort von OMI oder dem Sprachstudio. Nur der Chat legt
   * noch 2 Cent drauf, frotzelt, und wer geboten hat, bleibt manchmal stur.
   */
  updateCentOffers(dt, kappa = 0) {
    const C = this.cent5;
    // kappa: Krümmung unter dem Wagen (1/m), kommt mit den Eingaben aus dem Kurs (main.js courseEnv)
    const straight = Math.abs(kappa) < STRAIGHT_KAPPA && this.player.kmh > 90;
    C.straightS = straight ? C.straightS + this.player.speed * dt : 0;
    const T = this.T;
    // nicht ins Funkloch (da schreiben alle F) und nicht ins Bieter-Chaos oder Duell (da fliegen ohnehin die Gebote;
    // nach einer Ankunft geht es erst mit dem ersten Gebot der neuen Runde los)
    if (T.cent5 > 100 || this.funkloch > 0) return;
    const lage = C.lage ? this.offerSituation() : null;
    const bidding = this.bidPlan.kind === 'chaos' || this.bidPlan.kind === 'duel';
    if (bidding && !(lage === 'ziel' && this.roundNew)) return;
    if (T.cent5 > 0 && !(lage && T.cent5 < OFFER_EARLY[lage])) return;
    let pool = lage ? CHAT.fuenfCentLage[lage].filter((x) => !C.used.has(x)) : [];
    if (!pool.length) {
      // früher nur mit einem Angebot zur Lage; ist die Uhr abgelaufen, eins aus dem großen Vorrat
      if (T.cent5 > 0) return;
      pool = CHAT.fuenfCent.filter((x) => !C.used.has(x));
    }
    T.cent5 = rand(170, 290);
    C.lage = chance(LAGE_SHARE);
    // alle schon dran: Für heute hat der Chat genug geboten
    if (!pool.length) return;
    const text = pick(pool);
    C.used.add(text);
    const name = viewerName();
    C.name = name;
    // „5 Cent“ und „2 Cent“ brechen nie zwischen Zahl und Wort um
    const nb = (s) => s.replace(/(\d) Cent/g, '$1\u00a0Cent');
    this.chat(nb(text), name);
    // ein paar Sekunden lang plaudert der Chat nicht dazwischen, damit man das Angebot lesen kann (am Handy steht oft
    // nur eine Zeile); Nachschlag und Frotzelei kommen von anderen Zuschauern
    this.chatT = Math.max(this.chatT, 4.5);
    const other = () => {
      let n = viewerName();
      for (let i = 0; i < 8 && n === name; i++) n = viewerName();
      return n;
    };
    if (chance(0.5)) this.later(rand(2.6, 3.8), () => this.chat(nb(this.chatLine(CHAT.fuenfCentDrauf)), other()));
    if (chance(0.35)) this.later(rand(5, 7), () => this.chat(nb(this.chatLine(CHAT.fuenfCentNecken)), other()));
    if (chance(0.15)) this.later(rand(30, 55), () => {
      if (C.name === name && this.funkloch <= 0) this.chat(nb(pick(CHAT.fuenfCentStur)), name);
    });
  }

  /** Wozu gerade ein „5 Cent“-Angebot passt – nur, was es in diesem Moment wirklich gibt (sonst null). */
  offerSituation() {
    const p = this.player;
    // gerade angekommen: nach Jubel und Ortsspenden, solange noch niemand fürs nächste Ziel bietet
    const since = this.t - this.cent5.arrivedT;
    if (since > 0.6 && since < 20 && this.roundNew) return 'ziel';
    // Wahrzeichen am Rand gibt es nur auf der Autobahn
    const lm = this.offAutobahn ? null : this.landmark;
    // Brunnen und Elsa erst, wenn der Jubel über die Sichtung durch ist – sonst rutscht das Angebot gleich wieder weg
    if (lm && lm.seen && this.t - lm.seenT > 2.5) {
      const d = lm.s - p.s;
      if (lm.type === 'brunnen' && d > 40 && d < 240) return 'brunnen';
      // Elsa nur, solange sie frei in der Scheibe steht (dann steht auch ihr Hinweis da, siehe elsaView)
      if (lm.type === 'elsa' && lm.toast && d > 40) return 'elsa';
    }
    // (abseits ist der Verkehr der Autobahn woanders, bis auf die Wagen, die mit abgefahren sind: xxl/mitverkehr.js)
    for (const c of this.traffic.cars) {
      const d = c.s - p.s;
      if (c.truck && (!this.offAutobahn || c.weg) && d > 25 && d < 110 && Math.abs(c.x - p.x) < 2) return 'laster';
    }
    if (this.weather.level > 0.4) return this.schneit ? 'schnee' : 'regen';
    if (this.cent5.straightS > STRAIGHT_RUN) return 'gerade';
    return null;
  }

  // --- Jobs („You had 5 Jobs“ als echtes Format, fivejobs.js) ---------------------------------------------------
  updateJobs() {
    const st = this.stats;
    const F = this.five;
    let changed = false;
    let last = null;
    // (nach dem Stream zählt nichts mehr: Die übrigen Jobs sind gescheitert)
    if (!F.over) {
      for (const j of this.jobs) {
        if (j.done || j.failed) continue;
        const v = j.wert ? j.wert(this) || 0 : st[j.stat] || 0;
        const prog = clamp(v / j.goal, 0, 1);
        // erst neu zeichnen, wenn sich der Balken sichtbar bewegt (sonst summieren sich kleine Schritte nie)
        if (Math.abs(prog - j.progress) > 0.01) {
          j.progress = prog;
          changed = true;
        }
        if (v >= j.goal - 0.5) {
          j.done = true;
          j.progress = 1;
          changed = true;
          last = j;
          this.ui.jobDone(j.text);
          this.audio.chime();
          this.chat(this.chatLine(CHAT.fiveJobs));
          // Geld gibt es, weil jemand genau das versprochen hat – und Wort hält
          this.eco.cheer('challenge');
          this.laterGeld(1, j.pledge, () => this.donate(j.pledger, j.pledge, '', { label: 'Challenges', line: `${j.pledger} hält Wort: ${fmtCent(j.pledge)} für »${j.text}«` }));
          this.fiveJobDone(j);
        }
      }
    }
    if (changed) this.ui.jobs(this.jobs, this.fiveStand());
    if (!this.allJobsPaid && !F.over && this.jobs.every((j) => j.done)) {
      this.allJobsPaid = true;
      F.over = true;
      const A = this.allJobs;
      // Kam der letzte Job mit einer Ankunft (Navi-Ziel, Ladepark), gehört das Banner erst dem Ziel – die Feier für alle
      // fünf folgt, wenn es durch ist, statt es gleich wieder zu verdrängen
      const wait = last && (last.stat === 'naviReached' || last.stat === 'parkCharges') ? 3.6 : 0;
      // (die Feier trägt das Versprechen für alle fünf: Endet der Stream vorher, bucht end() beides, laterGeld)
      this.laterGeld(wait, A.pledge, () => {
        this.bot('victoria', 'You had 5 Jobs – und alle erledigt! 🏆');
        this.onMood('proud', 1);
        this.laterGeld(2.4, A.pledge, () => this.donate(A.pledger, A.pledge, '', { label: 'Challenges', line: `${A.pledger} hatte ${fmtBetrag(A.pledge)} auf alle fünf Jobs gesetzt – und zahlt mit Freuden!` }));
        this.audio.record();
        this.ui.jobDone();
        // die Kanalpunkte-Wette: Ja gewinnt, und Mini Adam bedankt sich (0V_p1Y-0-hQ 27:24)
        this.ui.toast(FIVE_JOBS_TEXT.jaGewinnt, 'good', 'five');
        this.later(1.6, () => this.chat(FIVE_JOBS_TEXT.pech));
        this.later(4, () => this.fiveDank());
        this.ui.jobs(this.jobs, this.fiveStand());
      });
    }
  }

  /**
   * Stand des Formats für die Jobliste am Rand: ob die Kanalpunkte-Wette läuft (wette: nach Mini Adams Ausruf), wie
   * viel Prozent auf „Ja“ stehen, ob sie entschieden ist (over) und ob alle fünf geschafft sind (alle: „Ja“ gewinnt).
   */
  fiveStand() {
    const F = this.five;
    return { wette: F.offen, ja: Math.round(F.ja), over: F.over, alle: this.jobs.every((j) => j.done) };
  }

  /**
   * Mini Adam ruft das Format aus (gnnqAqx1kZc 2:50: „Schaffe ich diese fünf Aufgaben innerhalb von 90 Minuten,
   * Leute?“ – im Spiel gilt der Stream: der Eigentümer, 19.12.2026, „Die 5 Jobs sollen innerhalb des selben Streams
   * erledigt werden“): Mit seinem Satz öffnet die Kanalpunkte-Wette, und der Chat setzt – meist gegen ihn.
   * (Entscheidung des Eigentümers 19.12.2026, auf Code-Audit 11 R25, Frage 3 – R27-G-Antwort-d: Die Wette öffnet erst
   * mit Mini Adams Satz, in adamRufs onStart. Entfällt der Satz – eine Szene, ein Funkloch, zu lange gewartet –, ruft
   * er ihn nach, sobald es wieder ruhig ist, bis er gesprochen ist; vorher steht kein „🎲 x %“ am Rand. Bis dahin
   * öffnete fiveRuf die Wette vor dem Satz, und entfiel er, stand sie ohne Ausruf am Rand, nachgeholt wurde nichts.)
   * F.ruf: der Ausruf, der gerade auf seinen Satz wartet (nur er gilt; ein neuer Stream setzt ihn zurück).
   */
  fiveRuf() {
    const F = this.five;
    if (this.over || F.over || F.offen || F.ruf) return;
    // (in einer Szene oder im Funkloch wartet der Ausruf, bis sie vorbei ist)
    if (this.tv || this.charging || this.automat || this.funkloch > 0) {
      this.later(1, () => this.fiveRuf());
      return;
    }
    const ruf = {};
    F.ruf = ruf;
    const rnd = F.rnd;
    this.adamRuf(
      FIVE_JOBS_TEXT.ruf,
      (d) => {
        if (F.ruf !== ruf) return;
        F.ruf = null;
        F.offen = true;
        F.ja = FIVE_JOBS.ja[0] + rnd() * (FIVE_JOBS.ja[1] - FIVE_JOBS.ja[0]);
        this.ui.toast(FIVE_JOBS_TEXT.wette, 'info', 'five');
        // nach dem Delay des Streams setzt der Chat (je ein Zuschauer, zwei dagegen, einer dafür)
        const lines = [...shuffle(FIVE_JOBS_TEXT.gegen, rnd).slice(0, 2), FIVE_JOBS_TEXT.fuer[Math.floor(rnd() * FIVE_JOBS_TEXT.fuer.length)]];
        lines.forEach((l, i) => this.later(d + SYNC_CODE.delay[0] + i * (1.5 + rnd() * 2), () => this.chat(l)));
        this.ui.jobs(this.jobs, this.fiveStand());
        this.fiveVorlesen();
      },
      0,
      () => {
        if (F.ruf !== ruf) return;
        F.ruf = null;
        this.later(1, () => this.fiveRuf());
      },
      FIVE_JOBS.anschluss,
    );
  }

  /**
   * Gleich nach dem Ausruf liest das Sprachstudio die fünf Jobs dieses Streams vor (der Eigentümer, 23.12.2026: „"You had
   * 5 jobs" wird leider auch nicht wirklich per Sprache erklärt. Es wäre schön, wenn das Sprachstudio die 5 Jobs der
   * aktuellen Fahrt vorliest.“): worum es geht, Job 1 bis Job 5 und was es dafür gibt; Mini Adam antwortet. Bis dahin
   * standen sie nur in der Liste am Rand, die auf dem Handy nicht zu sehen ist. Einmal je Stream; unterbricht etwas, geht es danach
   * weiter (studio.js lies).
   */
  fiveVorlesen() {
    const F = this.five;
    const T = FIVE_JOBS_TEXT;
    this.studio.lies({
      saetze: [() => T.kopf, ...this.jobs.map((j, i) => () => jobSatz(j, i)), () => T.lohn],
      weiter: () => T.weiter,
      gilt: () => !F.over,
      fertig: () => this.adamRuf(T.los[Math.floor(F.rnd() * T.los.length)]),
    });
  }

  /**
   * Alle fünf sind geschafft: Mini Adam dankt allen, die Kanalpunkte auf ihn gesetzt haben (0V_p1Y-0-hQ 27:24). Entfällt
   * der Satz, sagt er ihn, sobald es wieder ruhig ist – wie den Ausruf (fiveRuf, R27-G-Antwort-d). F.dank: der Dank, der
   * gerade auf seinen Satz wartet (nur er gilt; ein neuer Stream setzt ihn zurück). Code-Audit 11 R46-W2, 20.12.2026: Der
   * letzte Job wird oft in einer Szene fertig – mit der Ankunft am Brunnen (Folge), der Folge unterwegs, am
   * Kaugummiautomaten –, und 4 s danach (am Ziel 7,6 s) lief sie noch: Der Dank entfiel jedes Mal, die Wette ging still
   * an „Ja“.
   */
  fiveDank() {
    const F = this.five;
    if (this.over || !this.allJobsPaid) return;
    if (this.tv || this.charging || this.automat || this.funkloch > 0) {
      this.later(1, () => this.fiveDank());
      return;
    }
    const ruf = {};
    F.dank = ruf;
    this.adamRuf(FIVE_JOBS_TEXT.geschafft, () => F.dank === ruf && (F.dank = null), 0, () => {
      if (F.dank !== ruf) return;
      F.dank = null;
      this.later(1, () => this.fiveDank());
    });
  }

  /**
   * Ein Job ist geschafft: Die Kanalpunkte rücken Richtung „Ja“, und höchstens zweimal je Stream fragt der Chat, ob es
   * gilt – „Das zählt!“ (gnnqAqx1kZc 4:36–5:09). In einer Szene und ohne Netz fragt niemand: Dort antwortete Mini Adam nicht
   * (adamRuf). (Code-Audit 11 R78-A28, 24.12.2026: In acht Streams zu 40 Minuten blieb eine von acht Fragen ohne Antwort. Der
   * Job war mit der Ankunft fertig, und die Folge begann)
   */
  fiveJobDone() {
    const F = this.five;
    if (!F.offen) return;
    const rnd = F.rnd;
    F.ja = Math.min(95, F.ja + FIVE_JOBS.jaJob[0] + rnd() * (FIVE_JOBS.jaJob[1] - FIVE_JOBS.jaJob[0]));
    this.ui.jobsUhr(this.fiveStand());
    if (F.zaehlt < 2 && rnd() < 0.5) {
      this.later(2, () => {
        if (F.zaehlt >= 2 || this.tv || this.charging || this.automat || this.navi.stopping || this.funkloch > 0) return;
        F.zaehlt++;
        this.chat(FIVE_JOBS_TEXT.gilt[Math.floor(rnd() * FIVE_JOBS_TEXT.gilt.length)]);
        this.later(2, () => this.adamRuf(FIVE_JOBS_TEXT.zaehlt));
      });
    }
  }

  /**
   * Der Stream endet (Game.end): Was offen ist, ist gescheitert, und die Kanalpunkte gehen an „Nein“ – das steht im
   * Abspann. Gesprochen wird nichts mehr (der Abschied gehört dem Stream).
   */
  fiveEnde() {
    const F = this.five;
    if (F.over) return;
    F.over = true;
    for (const j of this.jobs) if (!j.done) j.failed = true;
  }

  /**
   * Ein Rempler, solange die Jobs laufen: eine schriftliche Missbilligung am Rand (nDh92KoOLdU 1:18:48), höchstens alle
   * FIVE_JOBS.missbilligung Sekunden. Nach der zweiten meckert der Chat, und Mini Adam weiß, wer da meckert
   * (gnnqAqx1kZc 4:10–4:19) – einmal je Stream.
   */
  fiveMissbilligung() {
    const F = this.five;
    if (!F || F.over || !F.offen || this.t - F.missT < FIVE_JOBS.missbilligung) return;
    F.missT = this.t;
    F.missN++;
    this.ui.toast(FIVE_JOBS_TEXT.missbilligung, 'bad', 'missbilligung');
    if (F.missN === 2 && !F.meckern) {
      F.meckern = true;
      this.later(2, () => this.chat(FIVE_JOBS_TEXT.gegen[2]));
      this.later(5, () => this.adamRuf(FIVE_JOBS_TEXT.meckern));
    }
  }

  /**
   * Mini Adam sagt etwas (seine Stimme, Untertitel wie sein Gruß): sobald niemand spricht, höchstens SYNC_CODE.warten
   * Sekunden gewartet (wie der Sync-Code, Game.syncRuf). In einer Szene (Folge, Ladestopp, Automat) entfällt der Satz.
   * dann(d): wenn er zu sprechen beginnt (d: Dauer). weg(): wenn er nicht zu sprechen beginnt – Szene, Funkloch, zu
   * lange gewartet, Stream vorbei (fiveRuf ruft ihn dann nach, R27-G-Antwort-d). ruhe: so viele Sekunden danach spricht
   * niemand (voiceUntil). gilt(): ob der Satz noch stimmt, gefragt vor jedem Versuch und bis er zu sprechen beginnt; false:
   * Er entfällt wie in einer Szene. Ein begonnener Satz läuft zu Ende.
   */
  adamRuf(text, dann = null, warten = 0, weg = null, ruhe = DS.quiet, gilt = null) {
    if ((gilt && !gilt()) || this.over || this.tv || this.charging || this.automat || this.funkloch > 0) return void (weg && weg());
    const laut = this.t < this.voiceUntil || this.t < this.studio.until || this.t < (this.dsHold || 0) || this.speech.busy || this.speech.queue.length;
    if (laut && warten < SYNC_CODE.warten) {
      this.later(1, () => this.adamRuf(text, dann, warten + 1, weg, ruhe, gilt));
      return;
    }
    let line = null;
    let begonnen = false;
    this.voiceUntil = Math.max(this.voiceUntil, this.t + 1.2);
    this.studio.hush();
    // (beginnt eine Szene, während der Satz in der Sprachausgabe wartet, entfällt er dort: wortlaut null – wie
    // Game.syncRuf, Code-Audit 11 R25-M1)
    const frei = () => !this.tv && !this.charging && !this.automat && (!gilt || gilt());
    const dur = this.speech.say(text, 'adam', {
      priority: true,
      stale: SYNC_CODE.stale,
      wortlaut: () => (frei() ? text : null),
      onStart: (d) => {
        if (!frei()) return void (weg && weg());
        begonnen = true;
        this.voiceUntil = Math.max(this.voiceUntil, this.t + d + ruhe);
        line = this.ui.adam(text, d + 0.8);
        if (dann) dann(d);
      },
      onDrop: () => {
        if (line) line.t = 0;
        // (nur, wenn er gar nicht erst zu sprechen begann: Bricht ihn eine Folge ab, war er schon zu hören)
        if (!begonnen && weg) weg();
      },
    });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + ruhe);
  }
}
