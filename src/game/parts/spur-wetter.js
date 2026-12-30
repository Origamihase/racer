// Teil der Regie einer Fahrt (Game, game.js): Linke Spur (Sperrung und Freigabe) und Wetter (Regen, Wischer).
// Die Methoden stehen hier, gehören aber zu Game – game.js hängt sie an (attachParts); this ist das Spiel.
import { CHAT, BOARD, BUSSGELD, viewerName, fillTemplate } from '../../data.js';
import { clamp, rand, chance, pick, damp } from '../../util.js';
import { FRIST } from '../frist.js';
import { SCHAUER } from '../zustand.js';
import { EXIT_CALL } from './ziel.js';

/**
 * So lange (Sekunden) bleibt es nach einem Schauer trocken, bevor der nächste aufzieht (der erste kommt bald nach dem
 * Start, game.js). Der Eigentümer, 19.12.2026: „13 Regenschauer ist viel, ich denke an maximal 5 pro Stunde.“ – mit
 * Vorlauf und Schauer liegen so mindestens 12 Minuten zwischen zwei Anfängen (bis dahin 3 bis 5 Minuten).
 * stunde: Mehr als diese fünf fangen auch dann nicht in einer Stunde an, wenn der Wunschbrunnen einen Schauer früher
 * bringt (regenFrei; Rüttel-Probe 22.12.2026: Mit ihm waren es sechs, der dritte keine drei Minuten nach dem zweiten).
 */
export const REGEN = { trocken: [700, 950], stunde: 5 };

/**
 * Die linke Spur geht nur auf, wenn Mini Adam sie noch so viele Sekunden (frei) nutzen kann, ehe OMI die Ausfahrt ansagt,
 * an der er abfährt (EXIT_CALL.at); sonst wartet sie (warte) bis zur nächsten Gelegenheit. (Code-Audit 11 R76-A4,
 * 24.12.2026: In sechs Stunden Fahrt endeten 17 von 77 keine 30 s nach der Spende an seiner Ausfahrt, zwei nach 2 s.
 * „LINKS IST FREI!!!“, rief der Chat, während das Navi ihn nach rechts schickte, und dann „Schade um die schöne Spur 😅“.)
 */
export const SPUR = { frei: 30, warte: 5 };

export class SpurWetterPart {
  // --- Linke Spur ------------------------------------------------------------
  /** Sekunden, bis Mini Adam rechts sein muss, weil gleich seine Ausfahrt kommt (ohne Ausfahrt Infinity). */
  linksBis() {
    return (this.world.trip().bisAbfahrt() - EXIT_CALL.at) / Math.max(this.player.speed, 10);
  }

  updateLeftLane(dt) {
    const L = this.left;
    const p = this.player;
    if (!L.open) {
      if (!this.offAutobahn) L.next -= dt;
      // (nicht in einer Baustelle: Dort sind die linken Spuren gesperrt, eine Freischaltung wartet bis dahinter)
      if (L.next <= 0) {
        if (this.bau?.active) L.next = 10;
        else if (this.linksBis() < SPUR.frei) L.next = SPUR.warte;
        else this.openLeftLane();
      }
    } else if (this.offAutobahn) {
      // abseits der Autobahn gibt es keine linke Spur: Die Freischaltung endet an der Ausfahrt (sonst bettelt der Chat
      // im Ort darum, sie zu nutzen)
      this.closeLeftLane();
    } else {
      L.timer -= dt;
      // Geld gibt es fürs Linksfahren nicht – aber jemand hat dafür gespendet und will es jetzt auch sehen (rückwärts
      // zählt es nicht)
      if (p.inLeftLane) {
        if (p.gear === 'D') this.stats.leftLaneTime += dt;
        L.idle = 0;
      } else {
        L.idle += dt;
        // (auf dem letzten Kilometer vor seiner Ausfahrt bittet ihn niemand mehr nach links: R76-A4, bis dahin jede vierte
        // Bitte, eine 13 m davor)
        if (L.idle > 14 && L.teased < 2 && L.timer > 8 && this.linksBis() > 0) {
          L.idle = 0;
          L.teased++;
          // erst fragt, wer gespendet hat, dann stupst der Rest des Chats
          if (L.teased === 1) this.chat(this.chatLine(CHAT.leftLaneDonor), L.donor);
          else this.chat(this.chatLine(CHAT.leftLaneTease));
        }
      }
      if (L.timer <= 10 && !L.warned) {
        L.warned = true;
        this.ui.toast('⏳ Linke Spur: noch 10 Sekunden', 'warn', 'spur');
      }
      if (L.timer <= 0) this.closeLeftLane();
    }
    L.glow = damp(L.glow, L.open ? 1 : 0, 3, dt);
    // Rechtsfahrgebot
    L.grace = Math.max(0, L.grace - dt);
    if (!L.open && p.inLeftLane && L.grace <= 0) {
      L.rg += dt;
      if (L.rg > 7 && !L.rgWarned) {
        L.rgWarned = true;
        this.ui.toast('⚠️ Rechtsfahrgebot! Die linke Spur ist gesperrt.', 'bad');
        this.callPolice('BITTE RECHTS FAHREN');
        this.burst(CHAT.rechtsFahren, 2, 1.5);
      }
      if (L.rg > 15) {
        L.rg = 0;
        L.rgWarned = false;
        this.fine(BUSSGELD.verwarn, 'Verwarngeld');
        this.eco.cheer('fine');
        this.ui.toast(`🚓 Rechtsfahrgebot missachtet: ${BUSSGELD.verwarn}\u00a0€ Verwarngeld`, 'bad');
      }
    } else {
      L.rg = Math.max(0, L.rg - dt * 2);
      if (L.rg <= 0) L.rgWarned = false;
    }
  }

  openLeftLane() {
    const L = this.left;
    L.open = true;
    L.timer = L.dur;
    L.warned = false;
    L.idle = 0;
    L.teased = 0;
    L.donor = viewerName();
    this.eco.laneOpened();
    // (OMI sagt es höchstens alle zwölf Minuten, studio.js ANSAGE; dazwischen meldet es der Rand, und der Balken oben
    // läuft wie immer)
    // (nur, solange sie frei ist: wortlaut – nach einer Folge oder Szene, in der der Satz wartete, kann sie schon wieder
    // zu sein, R29-Antwort-13)
    if (!this.sayFrisch(BOARD.leftLane, 'happy', { wortlaut: () => (L.open ? BOARD.leftLane : null) })) this.ui.toast('🟢 Linke Spur freigeschaltet', 'good', 'spur', null, FRIST.neu);
    this.audio.chime();
    // (der Betrag steht erst mit der Zahlung fest – kein laterGeld, Game.laterGeld)
    this.later(0.2, () => this.donate(L.donor, this.eco.laneDonation(), 'Linke Spur freischalten', { label: 'Aktionen' }));
    this.burst(CHAT.leftLane, 3, 3);
    this.dsMoment('links');
  }

  closeLeftLane() {
    const L = this.left;
    L.open = false;
    // genutzt: Der Chat freut sich, und die nächste Freischaltung kommt eher – links liegen gelassen: umgekehrt
    const { used, wait } = this.eco.laneClosed(L.freq);
    L.next = wait;
    L.grace = 5;
    // (ohne Durchsage: Das Ende zeigen Balken und Spuransicht, der Chat sagt den Rest)
    this.burst(used >= 0.6 ? CHAT.leftLaneUsed : used < 0.2 ? CHAT.leftLaneIgnored : CHAT.leftLaneEnd, 2, 2.5);
  }

  // --- Wetter ------------------------------------------------------------------
  /** Darf noch ein Schauer aufziehen? Nur, wenn mit ihm höchstens REGEN.stunde in einer Stunde anfangen (starts: die letzten). */
  regenFrei() {
    const S = this.weather.starts;
    return S.length < REGEN.stunde || this.t - S[0] >= 3600;
  }

  // Regen kommt als Schauer: gut 30 bis 75 s, dazwischen mindestens elf Minuten trocken (REGEN). Der erste erst nach einem
  // trockenen Start und nur, wenn eine Weile kein Rempler war (geschickte Spieler bekommen ihn eher). Alles
  // läuft nach Fahrzeit, nicht nach Strecke. Vor dem Schauer zieht der Himmel ein paar Sekunden lang zu
  // (front, sky), danach klart er langsam wieder auf.
  updateWeather(dt, ds) {
    const W = this.weather;
    if (W.crashes !== this.stats.crashes) {
      W.crashes = this.stats.crashes;
      W.calm = 0;
    }
    W.calm += dt;
    if (W.front > 0) {
      W.front -= dt;
      if (W.front <= 0) {
        W.active = true;
        this.oha?.merke('regen', () => W.active && W.level > 0 && !this.schneit);
        W.target = W.next;
        W.dur = rand(28, 70);
        W.announced = false;
        W.starts.push(this.t);
        if (W.starts.length > REGEN.stunde) W.starts.shift();
      }
    } else if (!W.active) {
      W.cool -= dt;
      if (W.cool <= 0 && (W.calm >= 30 || W.cool <= -60) && this.regenFrei()) {
        W.front = rand(6, 9);
        W.next = rand(SCHAUER, 1);
      }
    } else {
      W.dur -= dt;
      if (W.dur <= 0) {
        W.active = false;
        W.target = 0;
        W.cool = rand(REGEN.trocken[0], REGEN.trocken[1]);
        // (wann der Regen endete: Danach zeigt BrunnenTV öfter einen Regenbogen, wertung.js. Nach Schnee gibt es keinen)
        const schnee = this.schneit;
        if (!schnee) W.endT = this.t;
        this.later(8, () => this.chat(this.chatLine(schnee ? CHAT.snowEnd : CHAT.rainEnd)));
      }
    }
    // Regen oder Schnee? Das sagt die Luft an der Straße. Unterwegs geht das eine in ein paar Sekunden ins andere über. Im
    // Terminal gilt sofort, was dort fällt: Bei der Überfahrt springt der Ort, während das Bild schwarz ist (spiegel.js
    // abblende), und der Schnee aus Frankfurt fliegt nicht mit nach Kapstadt
    if (W.active || W.front > 0 || W.level > 0) {
      const schnee = this.flockenHier();
      const weich = W.level > 0 && this.world?.trip?.()?.section?.kind !== 'term';
      W.flocken = weich ? W.flocken + clamp(schnee - W.flocken, -dt / 6, dt / 6) : schnee;
    }
    const rate = W.target > W.level ? 0.12 : 0.15;
    W.level += clamp(W.target - W.level, -rate * dt, rate * dt);
    const sky = W.active || W.front > 0 ? W.next : 0;
    W.sky += clamp(sky - W.sky, -dt / 12, dt / 6);
    if (W.active && !W.announced && W.level > 0.12) {
      W.announced = true;
      // (nur, solange es regnet: wortlaut, R29-Antwort-13)
      const satz = () => (this.schneit ? BOARD.snow : BOARD.rain);
      this.say(satz(), 'worried', { wortlaut: () => (W.active ? satz() : null) });
      this.onMood('rain', 1);
      // Regen ist Unterhaltung: Der Chat wird wach (Geld gibt es dafür nicht)
      this.eco.cheer('rainStart');
      // (jede Zeile sieht beim Schreiben nach: In den fünf Sekunden kann aus Regen Schnee werden)
      this.burst(() => this.chatLine(this.schneit ? CHAT.snowStart : CHAT.rainStart), 5, 5);
      this.audio.whoosh();
    }
    // der zuckende Wischer ist ein Dauerbrenner (gezählt wird in onWiper): alle paar Sekunden ein Lacher
    if (this.stats.twitches !== W.twitches) {
      W.twitches = this.stats.twitches;
      if (W.level > 0.2 && this.t > W.laughT && this.scheibeImBild()) {
        W.laughT = this.t + 10;
        this.thrill('wiperTwitch', 'den zuckenden Wischer');
      }
    }
    this.windshield.setRain(W.level, W.flocken);
  }

  /**
   * Zeigt das Bild gerade die Windschutzscheibe? In einer Folge BrunnenTV, am Kaugummiautomaten und am Weihnachtsmarkt
   * nicht: Dort zuckt der Wischer ungesehen weiter, und niemand redet über ihn. (Code-Audit 11 R70-A16, 23.12.2026: „Der
   * Wischer träumt“ schrieb der Chat mitten in der Folge aus Stade, das Bild zeigte den Brunnen – in jeder achten Folge.)
   */
  scheibeImBild() {
    return !this.tv && !this.automat;
  }

  /**
   * Ereignisse des Scheibenwischers: 'twitch' je Anlauf (im Schauer jeder kräftige Ruck der stehenden Wischer) und
   * 'wipe' je ganzem Wisch, 'stand' wenn sie im Schauer stehen bleiben, der Rest nur für Geräusche.
   */
  onWiper(type) {
    const A = this.audio;
    const wet = this.running && this.weather.level > 0.2;
    const zuSehen = this.running && this.scheibeImBild();
    if (type === 'wipe') {
      A.wiperSweep();
      this.stats.wipes++;
      // jeder Wisch kostet Wischwasser (memes.js): leer schmiert er nur noch
      if (this.running) this.memes.wiped();
      // mit früher Firmware ist ein ganzer Wisch ein kleines Wunder
      if (wet && zuSehen && this.windshield.firmware < 2 && chance(0.5)) this.later(1.3, () => this.chat(this.chatLine(CHAT.wiperWipe)));
    } else if (type === 'twitch') {
      A.wiperStrain();
      this.stats.twitches++;
      this.onMood('wiper', 1);
      if (wet && zuSehen && this.T.wiperChat <= 0 && chance(0.3)) {
        this.T.wiperChat = 14;
        // ab dem fünften Zucken zählt der Chat auch mal mit
        const n = this.stats.twitches;
        this.chat(n >= 5 && chance(0.4) ? fillTemplate(pick(CHAT.wiperCount), { n, w: this.stats.wipes }) : this.chatLine(CHAT.wiper));
      }
    } else if (type === 'phantom') {
      // Fehlalarm bei trockener Scheibe
      A.wiperSqueak();
      this.stats.twitches++;
      if (zuSehen) {
        if (chance(0.5)) this.later(1, () => this.chat(this.chatLine(CHAT.wiperPhantom)));
        // (höchstens alle zwölf Minuten, wie jede Ansage, die oft käme: „so oft soll keine Ansage wiederholt werden“, der
        // Eigentümer, 19.12.2026. Code-Audit 11 R69-A14, 23.12.2026: Sie kam bis zu achtmal in 45 Minuten)
        // eslint-disable-next-line no-dupe-else-if -- zweiter Wurf: halb Chat, sonst in der Hälfte der Fälle OMI
        else if (chance(0.5)) this.sayFrisch(BOARD.wiperPhantom, 'think', { priority: false, wortlaut: () => (this.weather.active || wet ? null : BOARD.wiperPhantom) });
      }
    } else if (type === 'stand' || type === 'stuck') {
      A.wiperStutter(3);
      this.onMood('wiper', 1);
      // stehen die Wischer im Schauer, entschuldigt sich OMI ab und zu für die Beta-Software (nach der Regenansage;
      // die Uhr läuft mit den anderen in this.T)
      if (type === 'stand' && wet && !(this.T.wiperSorry > 0) && chance(0.6)) {
        this.T.wiperSorry = rand(70, 110);
        this.later(rand(5, 8), () => {
          const satz = pick(BOARD.wiperSorry);
          this.say(satz, 'worried', { priority: false, wortlaut: () => (this.weather.level > 0.2 ? satz : null) });
        });
      }
    } else if (type === 'jerk') {
      A.wiperTwitch();
      A.wiperStutter(4, 0.1);
    } else if (type === 'release') A.wiperGiveUp();
    else if (type === 'park') A.wiperClack();
  }

  manualWiper() {
    const r = this.windshield.manual();
    // (von der ersten bis zur letzten Flocke)
    const zeichen = this.schneit && this.weather.level > 0 ? '❄️' : '🌧️';
    if (r === 'wipe') this.ui.toast(`${zeichen} Wisch! Klare Sicht.`, 'info', 'wischer', null, FRIST.antwort);
    else if (r === 'twitch') {
      this.ui.toast(`${zeichen} Der Wischer zuckt nur …`, 'info', 'wischer', null, FRIST.antwort);
      this.onMood('wiper', 1);
      // (chatLine: von Hand zuckt er auch auf trockener Scheibe – Zeilen mit Stichwort nur, wenn es stimmt; R13-C3)
      if (chance(0.4)) this.chat(this.chatLine(CHAT.wiper));
    }
  }
}
