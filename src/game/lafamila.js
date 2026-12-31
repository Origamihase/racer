// Der Supermarkt „Die Großfamilie“ im Stream (data-lafamila.js): Kommt der Wagen in Gifhorn auf den Markt zu, ruft dessen Lautsprecher einen
// lustigen Namen aus. Dann steht der Hausmeister am Bordstein (world/xxl/lafamila.js), fuchtelt und ruft seinen legendären
// Satz, und die „Frequenzen“ sind weg: Rauschen, kein Chat, kein Radio. Drei Sekunden später sagt OMI den Kompromiss, der
// Hausmeister winkt, und unten rechts erscheint ein Selfie vor der Großfamilie (main/selfie.js). Wer ihm hupt, gibt ihm fünf
// Sterne. Ist Gifhorn das Ziel, hat er das letzte Wort der Folge BrunnenTV: Kaum ist „Schöner Brunnen!“ gerufen, soll die
// Kamera aus (nachRuf). In allen anderen Orten fragt ab und zu einer, ob es dort auch eine Großfamilie gibt.
//
// Unterwegs erkennt der Chat den Lkw des Markts und den Transporter des Hausmeisters. Bei dem heißt es: bloß nicht hupen!
// Hupt Mini Adam trotzdem oder einer aus dem Chat per Fernsteuerung, ruft der Hausmeister seinen Satz auch von dort, und die
// Frequenzen sind weg. So kommt er auch in einem Stream vor, der nie in Gifhorn ist (wie oft einer hinkommt, steht in navi.js
// bei den Vorlieben).
//
// Eigener Zufall (je Stream neu gesät) wie bei den übrigen Gags (gags.js): Er zieht nie aus Math.random. Ohne gebaute Orte
// (world.hausmeister fehlt, die Prüfstände des Streams) spielt nur, was unterwegs und in den anderen Orten kommt.
import { viewerNameAt, fillTemplate } from '../data.js';
import { LAFAMILA_TEXT, SPRECHER } from '../data-lafamila.js';
import { places, distKm } from '../map/graph.js';
import { fmtCent, fmtNum } from '../util.js';
import { folge } from '../zufall.js';
import { FRIST } from './frist.js';
import { isModellstadt } from '../world/kit/layout.js';
import { LAFAMILA_ORT } from '../world/kit/lafamila.js';
import { laFamilaOf } from '../world/xxl/lafamila.js';

/**
 * ausruf: Der Lautsprecher ruft weit Meter oder sek Sekunden vor dem Hausmeister (was weiter ist), frühestens ab Sekunden
 * nach Streambeginn, und nur, wenn bis zu dessen Ruf noch luft Sekunden bleiben · ruf: Der Hausmeister ruft weit Meter oder
 * sek Sekunden, ehe der Wagen bei ihm ist (dann steht er bis zum letzten Wort gut sichtbar vor ihm), am Startort frühestens
 * start Sekunden nach dem Losfahren; redet gerade jemand, wartet er höchstens warten Sekunden und bis vorbei Meter hinter
 * sich · weg: so lange (s) sind die Frequenzen weg, foto: so viele Sekunden davor entsteht das Selfie (das Rauschen deckt
 * den Ruckler) · nach: so lange (s) nach einer Szene ist Ruhe · wieder: so lange (s) löscht er danach nicht noch einmal,
 * dann winkt er nur (nah: ab so vielen Metern) · funkloch: So lange (s) kommt danach auch kein echtes · hupe: Hupen gilt
 * ihm, solange er ruft und alle über ihn reden, sonst von vor Metern davor bis [m, dazu s] dahinter · lohn: so viel Euro
 * spendet jemand dafür · frage: in anderen Orten der erste nach erst Sekunden, dann alle pause Sekunden; rest: nur, wenn
 * der Wagen noch so viele Sekunden im Ort ist; takt: von Zeile zu Zeile · wagen: Der Chat erkennt den Lkw und den
 * Transporter, wenn das Heck von … bis Meter vor Mini Adam ist (lesen kann man es bei 1280 × 720 ab rund 35 m, in Full HD
 * ab 50 m), nur nicht in den ersten erst Sekunden, da grüßen alle noch und bieten; danach fragt ruhe Sekunden lang niemand;
 * hoch: Was so hoch ist (m), verdeckt sie; hupe: Hupen gilt dem Hausmeister, solange er höchstens so weit (m) vor oder
 * hinter Mini Adam fährt, wenigstens aber zeit Sekunden lang, und so lange (vorrang, s) wartet ein Wettangebot darauf;
 * warten: Redet dann noch jemand, wartet er höchstens so lange (s); blinkt: so lange (s) warnblinkt sein Transporter.
 */
export const FAMILA = {
  ausruf: { weit: 120, sek: 10, ab: 12, luft: 4 },
  ruf: { weit: 40, sek: 3.8, vorbei: 45, warten: 7, start: 2.5 },
  weg: 2.8, foto: 1.1, nach: 1.5, wieder: 900, nah: 45, funkloch: 240,
  hupe: { vor: 45, dahinter: [12, 2] }, lohn: 5,
  frage: { erst: [420, 780], pause: [1800, 2400], rest: 8, takt: [1.8, 2.6] },
  wagen: { erst: 45, von: 5, bis: 40, takt: [1.3, 2], ruhe: 60, hoch: 2, hupe: [60, 40], zeit: 10, vorrang: 20, warten: 5, blinkt: 12 },
};
/** Die Firma auf dem Transporter des Hausmeisters (data-aufschriften.js TAFELN). */
const MANN = 'Der Hausmeister';

export class LaFamila {
  /** g: das Spiel (Game): Welt, Wagen, Spielzeit, später, Chat, Untertitel, Sprachausgabe und Spenden. */
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  reset(seed) {
    this.rnd = folge(seed >>> 0);
    this.besuch = null; // die Durchfahrt gerade: { sec, s: wo er steht (m der Fahrt), stand, ab, ausgerufen, foto }
    this.frei = 0; // ab dann löscht er in Gifhorn wieder (Spielzeit)
    this.freiWagen = 0; // … und unterwegs
    this.begegnung = null; // sein Transporter in der Nähe: { wagen, stand, t: seit, laut: Der Chat hat ihn eben erkannt }
    this.geloescht = 0; // so oft in diesem Stream
    this.sterne = false; // fünf Sterne gegeben?
    this.getippt = false; // stand schon am Rand, was Hupen bringt?
    this.namen = 0; // so viele Namen hat der Lautsprecher ausgerufen
    this.redet = 0; // bis dahin (Spielzeit) läuft seine Szene samt den Zeilen danach
    this.halt = 0; // bis dahin (Spielzeit) hält er die Durchsagen zurück (g.dsHold)
    this.frageT = this.zwischen(...FAMILA.frage.erst);
    this.gesagt = new Set(); // jede Zeile erst wieder, wenn alle ihres Vorrats dran waren
    this.erkannt = new Set(); // diese Wagen (Firmen) hat der Chat in diesem Stream schon erkannt
  }

  /** Für den Abspann: wie oft die Frequenzen gelöscht wurden. */
  report() {
    return { n: this.geloescht };
  }

  /** Läuft seine Szene samt dem, was alle danach dazu sagen? Dann warten die übrigen Gags (gags.js). */
  get laeuft() {
    return this.g.t < this.redet;
  }

  /** … oder kommt sie noch, in diesem Ort oder gleich, wenn Mini Adam hupt? Dann sucht niemand Ladenschilder ab. */
  get szene() {
    return this.laeuft || this.gewarnt || (this.besuch?.stand === 'offen' && this.g.t >= this.frei && this.bis(this.besuch) > -FAMILA.ruf.vorbei);
  }

  /** Eine andere Szene, oder der Wagen hält gleich an einem Brunnen: Dann wartet der Hausmeister. */
  get still() {
    const g = this.g;
    return !!(g.tv || g.charging || g.automat || g.halt || g.navi.stopping);
  }

  /** Der Abschnitt des Orts, in dem der Wagen fährt oder auf den er zufährt (ab m davor), sonst null. */
  abschnitt(ab = 240) {
    const s = this.g.player.s;
    return this.g.world.trip?.()?.cur?.sections?.find((q) => q.kind === 'stadt' && s > q.s0 - ab && s < q.s1) ?? null;
  }

  /** Einmal je Bild (StreamGags.update). frei: Gerade redet der Chat über kein Ladenschild. */
  update(frei = true) {
    const g = this.g;
    const sec = this.abschnitt();
    const lage = sec && g.world.hausmeister ? laFamilaOf(sec) : null;
    this.begleitet(!!lage);
    if (!lage) {
      this.besuch = null;
      if (frei) this.schaut();
      if (sec && frei && g.t >= this.frageT) this.fragt(sec);
      return;
    }
    if (this.besuch?.sec !== sec) this.besuch = { sec, s: lage.s, stand: 'offen', ab: sec.start ? FAMILA.ruf.start : 0, ausgerufen: false, foto: null };
    const B = this.besuch;
    // (ist Gifhorn das Ziel, hält der Wagen gleich neben ihm: Er kommt erst heraus, wenn die Folge BrunnenTV ihn ruft,
    // nachRuf, oder wenn sie vorbei ist. Ruft er gerade noch von unterwegs, wartet er auch)
    if (this.still || this.begegnung || g.navi.target?.place === sec.place) {
      B.ab = g.t + FAMILA.nach;
      return;
    }
    if (B.stand !== 'offen' || g.t < B.ab) return;
    const v = Math.max(0, g.player.speed);
    const d = this.bis(B);
    if (g.t < this.frei) {
      if (d <= FAMILA.nah && d > 0) this.winkt(B);
      return;
    }
    const A = FAMILA.ausruf;
    const R = FAMILA.ruf;
    const nah = Math.max(R.weit, v * R.sek);
    if (!B.ausgerufen && g.t >= A.ab && d <= Math.max(A.weit, v * A.sek)) {
      // (ab hier fängt keine Durchsage mehr an, sie fiele ihm ins Wort)
      B.ausgerufen = true;
      this.reserviert(A.sek + 4);
      if (d > nah + v * A.luft) return void this.ruftAus();
    }
    if (d > nah || d < -R.vorbei || g.funkloch > 0) return;
    // (redet noch jemand, wartet er, bis er selbst dran ist)
    if ((g.speech.busy || g.speech.queue?.length) && d > Math.max(8, v)) return;
    this.ruft(B, Math.min(R.warten, (d + R.vorbei) / Math.max(1, v)));
  }

  /** So weit (m) ist es noch bis zum Hausmeister; negativ: vorbei. */
  bis(B) {
    return B.s - this.g.player.s;
  }

  // --- Seine Szene ---------------------------------------------------------------------------------------------------
  /** Der Lautsprecher auf dem Dach ruft einen Namen aus, zwei im Chat hören ihn. */
  ruftAus() {
    const g = this.g;
    const A = LAFAMILA_TEXT.ausruf[this.namen % LAFAMILA_TEXT.ausruf.length];
    let line = null;
    g.speech.say(A.t, 'kassandra', {
      priority: true, stale: 3, gong: { sec: 1.1, ton: () => g.audio.marktGong?.(), warte: (sek, fertig) => g.later(sek, fertig) },
      onStart: (d) => {
        this.namen++;
        line = g.ui.megafon(A.t, d + 0.8, '', SPRECHER.ausruf);
        g.voiceUntil = Math.max(g.voiceUntil, g.t + d);
        const schon = [];
        this.spaeter(this.zwischen(1.6, 2.2), () => this.sage(A.chat[Math.floor(this.rnd() * A.chat.length)], this.jemand(schon)));
        this.spaeter(this.zwischen(3.2, 4), () => this.sage(this.zeile(LAFAMILA_TEXT.wer), this.jemand(schon)));
      },
      onDrop: () => line && (line.t = 0),
    });
    this.redet = g.t + 6;
  }

  /** Der Hausmeister kommt in Fahrt und ruft (spätestens in sek Sekunden); ist er fertig, sind die Frequenzen weg. */
  ruft(B, sek) {
    const g = this.g;
    const { ruf, da } = LAFAMILA_TEXT;
    B.stand = 'ruft';
    this.reserviert(sek + 1);
    this.redet = this.halt;
    if (B.sec) g.world.hausmeister(B.sec, 'wild');
    let line = null;
    g.speech.say(ruf.t, 'hausmeister', {
      priority: true, stale: sek, ...(g.tv ? { episode: true, scene: true } : {}),
      onStart: (d) => {
        line = g.ui.megafon(ruf.t, d + 0.6, '', SPRECHER.mann);
        g.voiceUntil = Math.max(g.voiceUntil, g.t + d);
        this.reserviert(d + FAMILA.weg + 1);
        this.redet = this.halt;
        this.spaeter(Math.max(1, d - 0.15), () => this.loescht(B));
        if (!B.sec) return;
        this.spaeter(this.zwischen(0.7, 1.1), () => this.sage(this.zeile(da)));
        // (in der Folge hupt noch niemand: Was Hupen bringt, steht da, sobald der Wagen wieder frei ist)
        const tipp = () => (this.still ? this.spaeter(0.3, tipp) : this.tipp());
        this.spaeter(0.9, tipp);
      },
      onDrop: () => {
        // (nie drangekommen: In Gifhorn versucht er es gleich noch einmal, solange der Wagen in der Nähe ist. Unterwegs hat
        // Mini Adam gehupt, dann sind die Frequenzen auch ohne den Satz weg)
        if (line) line.t = 0;
        else if (!B.sec) this.loescht(B);
        else {
          this.beruhigt(B, 'offen');
          B.ab = g.t + 1;
        }
      },
    });
  }

  /**
   * Hält der Wagen ein paar Meter vor ihm, und war er noch nicht dran (sek: auch in so vielen Sekunden nicht)? Dann gehört ihm
   * der letzte Satz einer Folge BrunnenTV (nachRuf), und sie hat keine Rubrik, denn die bräuchte OMIs Satz (parts/ziel.js).
   */
  dran(sek = 0) {
    const B = this.besuch;
    if (B?.stand !== 'offen' || this.g.t + sek < this.frei) return false;
    const d = this.bis(B);
    return d >= 4 && d <= FAMILA.nah;
  }

  /**
   * Der letzte Satz der Folge an Stelle von OMIs Satz: „Sofort die Kamera aus!“ Er ist gleich danach zu sehen. Käme er erst
   * nach der Folge, spräche OMI noch, und der Wagen wäre an ihm vorbei. true: Er kommt.
   */
  nachRuf() {
    if (!this.dran()) return false;
    this.ruft(this.besuch, FAMILA.ruf.warten);
    return true;
  }

  /** Alle Frequenzen gelöscht: Das Bild rauscht, Chat und Radio sind weg. */
  loescht(B) {
    const g = this.g;
    if (this.still || g.funkloch > 0) return void this.beruhigt(B);
    B.stand = 'weg';
    this.geloescht++;
    this.freiWagen = g.t + FAMILA.wieder;
    // (unterwegs gelöscht: In Gifhorn hat er seinen großen Auftritt trotzdem noch, nur nicht gleich darauf)
    this.frei = B.sec ? this.freiWagen : Math.max(this.frei, g.t + FAMILA.wagen.ruhe);
    if (g.T) g.T.funkloch = Math.max(g.T.funkloch, FAMILA.funkloch);
    g.audio.rauschen?.(FAMILA.weg);
    g.bildWeg(FAMILA.weg, { text: LAFAMILA_TEXT.anzeige, stumm: true, danach: () => this.wiederDa(B) });
    if (B.sec) this.spaeter(FAMILA.weg - FAMILA.foto, () => g.ui.selfie?.(B.sec, (url) => (B.foto = url)));
  }

  /** Alles wieder da: OMI verkündet den Kompromiss, er winkt, der Chat staunt, und das Selfie ist fertig. */
  wiederDa(B) {
    const g = this.g;
    const { omi, danach, selfie } = LAFAMILA_TEXT;
    this.beruhigt(B);
    const schon = [];
    let t = 0.4;
    for (let i = 0; i < 3; i++) {
      const text = this.zeile(danach);
      this.spaeter(t, () => this.sage(text, this.jemand(schon)));
      t += this.zwischen(1.3, 2);
    }
    this.redet = g.t + t + 1;
    // (kommt eine andere Szene dazwischen, holt OMI den Satz danach nicht nach)
    const satz = this.zeile(omi);
    g.say(satz, 'happy', { priority: true, stale: 8, wortlaut: () => (this.laeuft ? satz : null) });
    this.spaeter(1.2, () => {
      if (!B.foto) return;
      g.ui.foto?.(B.foto, selfie.titel, selfie.zeile, places[B.sec.place].name);
      this.spaeter(this.zwischen(2.4, 3.2), () => this.sage(this.zeile(selfie.chat), this.jemand(schon)));
    });
  }

  /** Er winkt (stand: wie es mit dieser Durchfahrt weitergeht); sein Transporter fährt einfach weiter. */
  beruhigt(B, stand = 'nett') {
    B.stand = stand;
    if (B.sec) this.g.world.hausmeister?.(B.sec, 'nett');
    else this.begegnung = null;
    if (this.g.dsHold === this.halt) this.g.dsHold = 0;
  }

  /** Bald nach dem letzten Mal: Er winkt nur. */
  winkt(B) {
    this.beruhigt(B);
    this.sage(this.zeile(LAFAMILA_TEXT.winkt));
    this.tipp();
  }

  /** sek Sekunden lang fängt keine Sprachdurchsage und kein Sprachstudio an (OMI und das Navi schon). */
  reserviert(sek) {
    const g = this.g;
    if (g.dsHold === this.halt) g.dsHold = 0; // (was hier vorher bestellt war, gilt nicht mehr)
    this.halt = g.t + sek;
    g.dsHold = Math.max(g.dsHold || 0, this.halt);
  }

  // --- Fünf Sterne -----------------------------------------------------------------------------------------------------
  /** Einmal je Stream steht am Rand, was Hupen bringt (wenn dort Platz ist). */
  tipp() {
    const g = this.g;
    if (this.getippt || !this.hupeOffen() || g.ui.noticeBusy?.()) return;
    this.getippt = true;
    g.ui.toast(fillTemplate(LAFAMILA_TEXT.tipp, { taste: g.hornKey?.() ?? 'Hupe' }), 'info', 'hausmeister', null, FRIST.jetzt);
  }

  /** Gilt Hupen gerade ihm, in Gifhorn oder unterwegs? Dann geht es einem Wettangebot vor (wetten.js). */
  hupeOffen() {
    return this.gewarnt || this.sterneOffen();
  }

  /** … in Gifhorn, wo es dafür fünf Sterne gibt? */
  sterneOffen() {
    const B = this.besuch;
    if (!B || this.sterne || this.still || B.stand === 'offen') return false;
    const d = this.bis(B);
    const [m, sek] = FAMILA.hupe.dahinter;
    return this.laeuft || (d <= FAMILA.hupe.vor && d >= -(m + sek * Math.max(0, this.g.player.speed)));
  }

  /** Mini Adam hupt neben ihm oder seinem Transporter (true: Das Hupen galt ihm). */
  honk() {
    if (this.stoert()) return true;
    if (!this.sterneOffen()) return false;
    const g = this.g;
    const { sterne, zweck, james } = LAFAMILA_TEXT;
    this.sterne = true;
    g.ui.dropKey?.('hausmeister');
    const schon = [];
    const name = this.jemand(schon);
    const t = this.zwischen(0.3, 0.6);
    // (sind die Frequenzen dann gerade weg, kommt alles gleich danach)
    const wenn = (warte, fn) => (g.funkloch > 0 ? warte(g.funkloch + 0.4, () => wenn(warte, fn)) : fn());
    for (const spaet of [0, 1.5]) {
      const [text, wer] = [this.zeile(sterne), this.jemand(schon)];
      this.spaeter(t + spaet, () => wenn((d, fn) => this.spaeter(d + spaet, fn), () => this.sage(text, wer)));
    }
    const line = fillTemplate(james.t, { name, betrag: fmtCent(FAMILA.lohn) });
    const zahlt = (d, fn) => g.laterGeld(d, FAMILA.lohn, fn);
    zahlt(t + 0.9, () => wenn(zahlt, () => g.donate(name, FAMILA.lohn, zweck, { line })));
    return true;
  }

  // --- In allen anderen Orten ------------------------------------------------------------------------------------------
  /** „Gibt es hier eine Großfamilie?“ Zwei oder drei im Chat reden darüber. */
  fragt(sec) {
    const g = this.g;
    const F = FAMILA.frage;
    const p = places[sec.place];
    const s = g.player.s;
    if (this.still || g.funkloch > 0 || !p || p.key === LAFAMILA_ORT || isModellstadt(p)) return;
    if (s < sec.s0 || sec.s1 - s < F.rest * Math.max(1, g.player.speed)) return;
    const uhr = (g.clock ?? 720) % 1440;
    const passt = LAFAMILA_TEXT.frage.filter((f) => f.ausser !== p.key && (!f.nur || f.nur === p.key) && (!f.bis || (uhr >= 480 && uhr < f.bis)));
    const hier = passt.filter((f) => f.nur && !this.gesagt.has(f));
    const f = this.ausVorrat(hier.length ? hier : passt);
    this.frageT = g.t + this.zwischen(...F.pause);
    const da = places.find((q) => q.key === LAFAMILA_ORT);
    const vars = { ort: p.name, km: fmtNum(Math.round(distKm(da.lat, da.lon, p.lat, p.lon))) };
    this.gespraech(f.z.map((text) => fillTemplate(text, vars)), F.takt, () => this.abschnitt(0) === sec);
  }

  // --- Unterwegs -------------------------------------------------------------------------------------------------------
  /** Fährt der Lkw der Großfamilie oder der Transporter des Hausmeisters vor Mini Adam? Jeden erkennt der Chat einmal im Stream. */
  schaut() {
    const g = this.g;
    const W = FAMILA.wagen;
    if (this.still || g.funkloch > 0 || g.t < W.erst) return;
    for (const c of g.traffic?.cars ?? []) {
      const firma = c.v?.company;
      const pool = LAFAMILA_TEXT.wagen[firma];
      const d = c.s - c.len / 2 - g.player.s;
      if (!pool || d < W.von || d > W.bis || this.verdeckt(c)) continue;
      const neu = !this.erkannt.has(firma);
      if (firma === MANN) {
        // (Hupen gilt ihm auch beim nächsten Mal, nur sagt der Chat dann nichts mehr dazu. Hat er gerade erst alles
        // gelöscht, oder gilt die Hupe noch jemand anderem, erkennt ihn auch keiner)
        if (this.begegnung || g.t < this.freiWagen || (neu && this.hupeVergeben())) continue;
        this.begegnung = { wagen: c, stand: 'offen', t: g.t, laut: neu };
      }
      if (!neu) continue;
      this.erkannt.add(firma);
      this.frageT = Math.max(this.frageT, g.t + W.ruhe);
      this.gespraech(this.ausVorrat(pool).z, W.takt);
      if (firma === MANN) g.ui.toast(fillTemplate(LAFAMILA_TEXT.warnung, { taste: g.hornKey?.() ?? 'Hupe' }), 'info', 'hausmeister', null, FRIST.jetzt);
      return;
    }
  }

  /** Wartet schon jemand anderes auf die Hupe: eine Wette, der Brunnen auf Reisen, der Übertragungswagen, ein Wahrzeichen? */
  hupeVergeben() {
    const g = this.g;
    return !!(g.wetten?.offer || g.muster?.grussOffen?.() || g.memes?.wagenOffen?.() || (g.landmark && !g.landmark.greeted));
  }

  /** Hat der Chat eben vor dem Hupen gewarnt? */
  get gewarnt() {
    const B = this.begegnung;
    return !!B?.laut && B.stand === 'offen' && this.g.t < B.t + FAMILA.wagen.vorrang;
  }

  /** Der Transporter ist in der Nähe, bis er weg ist (gifhorn: Dort steht der Hausmeister selbst). */
  begleitet(gifhorn) {
    const g = this.g;
    const B = this.begegnung;
    const W = FAMILA.wagen;
    if (B?.stand !== 'offen') return;
    const d = B.wagen.s - g.player.s;
    const da = B.wagen.v.company === MANN && g.traffic.cars.includes(B.wagen) && d < W.hupe[0] && d > -W.hupe[1];
    if (!gifhorn && (da || g.t < B.t + W.zeit)) return;
    this.begegnung = null;
    g.ui.dropKey?.('hausmeister');
    // (hat Mini Adam inzwischen jemand anderem gehupt, etwa für eine Wette, stimmt „Keiner hat gehupt“ nicht)
    if (!B.laut || gifhorn || this.still || g.funkloch > 0 || g.t >= B.t + W.ruhe || g.lastHorn >= B.t) return;
    this.sage(this.zeile(LAFAMILA_TEXT.gerettet));
  }

  /**
   * Es hupt, und der Transporter ist in der Nähe: Warnblinker an, der Hausmeister ruft, und die Frequenzen sind weg. fern: Nicht
   * Mini Adam hat gehupt, sondern einer aus dem Chat, per Fernsteuerung.
   */
  stoert(fern = false) {
    const g = this.g;
    const B = this.begegnung;
    if (B?.stand !== 'offen' || this.still || g.funkloch > 0) return false;
    g.ui.dropKey?.('hausmeister');
    g.traffic.warnt?.(B.wagen, FAMILA.wagen.blinkt);
    const passt = LAFAMILA_TEXT.gehupt.filter((l) => !l.wer || l.wer === (fern ? 'chat' : 'adam'));
    this.spaeter(this.zwischen(0.3, 0.6), () => this.sage(this.zeile(passt)));
    this.ruft(B, FAMILA.wagen.warten);
    return true;
  }

  /** Steht zwischen Mini Adam und dem Wagen c etwas Hohes, ein Lkw oder ein Wohnmobil? */
  verdeckt(c) {
    const { traffic, player: p } = this.g;
    const quer = (q) => q.x + traffic.shiftAt(q.s);
    return traffic.cars.some((o) => {
      const k = (o.s - p.s) / (c.s - p.s);
      return o !== c && k > 0 && k < 1 && o.v.height > FAMILA.wagen.hoch && Math.abs(p.x + (quer(c) - p.x) * k - quer(o)) < (o.w + 0.6) / 2;
    });
  }

  // --- Kleine Helfer -----------------------------------------------------------------------------------------------------
  zwischen(a, b) {
    return a + (b - a) * this.rnd();
  }

  /** Ein Eintrag eines Vorrats: Jeder kommt einmal dran, ehe sich einer wiederholt. */
  ausVorrat(pool) {
    let neu = pool.filter((l) => !this.gesagt.has(l));
    if (!neu.length) {
      for (const l of pool) this.gesagt.delete(l);
      neu = pool;
    }
    const l = neu[Math.floor(this.rnd() * neu.length)];
    this.gesagt.add(l);
    return l;
  }

  zeile(pool) {
    return this.ausVorrat(pool).t;
  }

  /** Ein Zuschauer, der nicht schon unter denen (Namen) ist; er kommt dazu. */
  jemand(schon = []) {
    let n = Math.floor(this.rnd() * 997);
    while (schon.includes(viewerNameAt(n))) n++;
    schon.push(viewerNameAt(n));
    return viewerNameAt(n);
  }

  /**
   * Die Zeilen z, jede von jemand anderem: die erste sofort (sonst könnte eine Szene, die gerade beginnt, sie verschlucken,
   * und erkannt ist der Wagen dann doch schon), die nächsten je takt Sekunden später; noch(): Passen sie dann noch?
   */
  gespraech(z, takt, noch = () => true) {
    const schon = [];
    let t = 0;
    for (const text of z) {
      const name = this.jemand(schon);
      const sagt = () => {
        if (!this.still && noch()) this.sage(text, name);
      };
      if (t) this.spaeter(t, sagt);
      else sagt();
      t += this.zwischen(...takt);
    }
  }

  sage(text, name = this.jemand()) {
    this.g.gefallen?.(text);
    this.g.ui.chat({ name, text, gag: true });
  }

  /** In t Sekunden (Spielzeit), wenn dann noch derselbe Stream läuft. */
  spaeter(t, fn) {
    const stream = this.rnd;
    this.g.later(t, () => this.rnd === stream && fn());
  }
}
