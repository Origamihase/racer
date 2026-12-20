// Teil der Regie einer Fahrt (Game, game.js): BrunnenTV-Spezialfolgen, Sprachversionen und der 1. FC Brunnen-Fanclub
// (Daten und Herkunft jeder Zeile: src/game/spezialfolgen.js). Die Folge selbst führt ziel.js (startBrunnenTV,
// tickBrunnenTV): Sie fragt hier nach dem Besonderen der Folge (spezialStart), nach der Bauchbinde (tvLabel), dem Gruß
// (spezialGruss), dem Chat (spezialChat), dem Moment nach dem Ruf (spezialNachRuf) und OMIs Satz (spezialOmi).
// Der Ruf „Schöner Brunnen!“ bleibt in jeder Folge, wie er ist.
// Die Methoden stehen hier, gehören aber zu Game – game.js hängt sie an (attachParts); this ist das Spiel.
import { viewerNameAt } from '../../data.js';
import { albumOf, episodesByPlace } from '../album.js';
import { mulberry32, fmtNum, shuffle } from '../../util.js';
import { places } from '../../map/graph.js';
import { TV } from '../../world/xxl/brunnentv.js';
import { besonderesFor, isJubilaeum, fuelleSpezial, fanclubOf, beitreten, flagge, FANCLUB, STICKSTOFF, WASSERSPIEL, FLUSS, VALLETTA, OMI_MAX } from '../spezialfolgen.js';

const pickR = (list, R) => list[Math.floor(R() * list.length)];

export class SpezialPart {
  /**
   * Was diese Folge besonders macht (spezialfolgen.js besonderesFor): Spezialfolge, Sprachversion, Fanclub-Folge. Mit
   * eigenem Zufall aus Folge und Ort (der Zufall der Folge, tv.rng, bleibt für Gruß, Chat und Rubrik wie bisher). Ein
   * Jubiläum verdrängt die Rubrik der Folge. game.forceSpezial = { spezial, fanclub } erzwingt eins (Debug).
   */
  spezialStart(tv) {
    const p = places[tv.place];
    const R = mulberry32((Math.imul(tv.n, 2654435761) ^ Math.imul(tv.place + 7, 40503) ^ 0x5bd1e995) >>> 0);
    const fc = fanclubOf(this.save);
    // (die Folge steht schon im Album: die erste an diesem Ort, wenn dort sonst keine steht)
    const album = albumOf(this.save);
    // (über die ganze Reise: die Zusammenfassung zählt diese Folge schon mit; Audit 11, Befund L1 – die Liste behält nur
    // die jüngsten ALBUM_MAX, und das Comeback in Valletta käme sonst ein zweites Mal)
    const schon = (episodesByPlace(album).get(p ? p.key : '') || 0) - (album.list.some((e) => e.n === tv.n) ? 1 : 0);
    const erste = !!p && schon <= 0;
    const b = besonderesFor(tv.n, p, R, {
      last: this.tvLastBesonderes,
      rubrik: tv.rubrik,
      zustand: tv.zustand || 'an',
      finale: !!tv.finale,
      gegruendet: fc.m > 0,
      force: this.forceSpezial,
      jubel: isJubilaeum(tv.n) || this.save.jubelOffen === true,
      erste,
    });
    // ein ausgefallenes Jubiläum kommt in der nächsten Folge – auch im nächsten Stream und nach dem Neuladen: Es steht
    // im Spielstand (Audit 8, Befund S5, 16.12.2026: Es stand nur am Spiel, und nach dem Neuladen gab es dieses
    // Jubiläum nie)
    this.save.jubelOffen = b.jubelOffen;
    this.tvLastBesonderes = { spezial: b.spezial, fanclub: b.fanclub };
    if (b.rubrik !== tv.rubrik) {
      tv.rubrik = b.rubrik;
      this.tvLastRubrik = b.rubrik;
    }
    Object.assign(tv, { spezial: b.spezial, sprache: b.sprache, fanclub: b.fanclub, fluss: b.fluss || '', spR: R });
    // die Eröffnung der Folge (liest der Gruß, wo es eine gibt): Sprachversion vor Spezial
    const er = (b.sprache && b.sprache.eroeffnung) || (b.spezial && b.spezial.eroeffnung);
    if (er) tv.eroeffnung = er;
    // das Comeback in Valletta: Im Album steht bei der Folge Adams Erklärung, was BrunnenTV ist (ui/album.js)
    if (b.spezial === VALLETTA) {
      const e = album.list.find((x) => x.n === tv.n);
      if (e) e.v = 1;
    }
    // die Fanclub-Folge vor der Gründung gründet ihn
    if (b.fanclub) tv.gruendung = fc.m === 0;
    // (die Musik setzt nach Herrn Schönnbruns Hymne ein und endet vor dem Abblenden)
    if (b.spezial === WASSERSPIEL) this.audio.wasserspiel?.(TV.back[0] - TV.card - 2.6, TV.card + 2.4);
  }

  /** Füllwerte der Platzhalter dieser Folge. */
  spezialWerte(tv) {
    return { ort: tv.name, n: fmtNum(tv.n), fluss: tv.fluss, m: fmtNum(fanclubOf(this.save).m) };
  }

  /** Die Zeile der Bauchbinde neben „Folge N“: Rubrik, Spezialfolge, Fanclub-Folge oder Sprachversion. */
  tvLabel(tv) {
    if (tv.rubrik) return `${tv.rubrik.icon} ${tv.rubrik.name}`;
    const parts = [];
    if (tv.spezial) parts.push(`${tv.spezial.icon} ${fuelleSpezial(tv.spezial.name, this.spezialWerte(tv))}`);
    else if (tv.fanclub) parts.push(`${FANCLUB.icon} ${FANCLUB.name}`);
    if (tv.sprache) parts.push(`${flagge(places[tv.place]?.cc)} ${tv.sprache.name}`.trim());
    return parts.join(' · ');
  }

  /**
   * Mini Adams Gruß vor dem Ruf, wenn die Folge etwas Besonderes ist (sonst null): fit(list) lässt nur, was vor dem
   * Ruf zu Ende ist. Die Spezialfolge geht vor, dann die Fanclub-Folge, dann die Sprachversion.
   */
  spezialGruss(tv, fit) {
    const R = tv.spR;
    if (!R) return null;
    const w = this.spezialWerte(tv);
    const from = tv.spezial ? tv.spezial.gruss : tv.fanclub ? (tv.gruendung ? FANCLUB.aufruf : [...FANCLUB.aufruf, ...FANCLUB.gruss]) : tv.sprache ? tv.sprache.gruss : null;
    if (!from) return null;
    const all = from.map((l) => fuelleSpezial(l, w));
    const ok = fit(all);
    return ok.length ? pickR(ok, R) : all.reduce((a, b) => (b.length < a.length ? b : a));
  }

  /**
   * Der Chat im Jubel der Folge: eine Zeile zur Spezialfolge oder Sprachversion; in der Fanclub-Folge treten Zuschauer
   * bei. Ergebnis true, wenn das die Zeile über die Figur des Brunnens ersetzt.
   */
  spezialChat(tv) {
    const R = tv.spR;
    if (!R) return false;
    const w = this.spezialWerte(tv);
    if (tv.fanclub) {
      this.fanclubBeitritt(tv, R);
      return true;
    }
    const src = tv.spezial || tv.sprache;
    if (!src) {
      // in einer gewöhnlichen Folge tritt ab und zu einer dem Fanclub bei, den es schon gibt
      if (fanclubOf(this.save).m > 0 && R() < FANCLUB.nebenbei) {
        const name = viewerNameAt(Math.floor(R() * 9973));
        this.later(4.2, () => {
          if (beitreten(fanclubOf(this.save), [name], tv.n).length) this.chat(pickR(FANCLUB.beitrittNebenbei, R), name, { badge: FANCLUB.badge });
        });
      }
      return false;
    }
    const a = fuelleSpezial(pickR(src.chat, R), w);
    this.later(1.2 + R(), () => this.chat(a, viewerNameAt(Math.floor(R() * 9973))));
    // (eine Spezialfolge in einer Sprachversion: der Chat sagt zu beidem etwas)
    if (tv.spezial && tv.sprache) {
      const b = fuelleSpezial(pickR(tv.sprache.chat, R), w);
      this.later(3.4, () => this.chat(b, viewerNameAt(Math.floor(R() * 9973))));
    }
    return true;
  }

  /** Fanclub-Folge: Zuschauer treten bei (je mit Abzeichen), die Zahl steht im Spielstand. */
  fanclubBeitritt(tv, R) {
    const k = FANCLUB.neu[0] + Math.floor(R() * (FANCLUB.neu[1] - FANCLUB.neu[0] + 1));
    // (jeder mit einem anderen Satz, solange der Vorrat reicht: Code-Audit 11 R55-Z3, 20.12.2026 – je für sich gewürfelt,
    // traten in drei von vier Fanclub-Folgen zwei mit demselben Satz bei, „Wo unterschreibe ich? ⛲“, Simulator Keim 2)
    const gesagt = [];
    for (let i = 0; i < k; i++) {
      const name = viewerNameAt(Math.floor(R() * 9973));
      const frei = FANCLUB.beitritt.filter((l) => !gesagt.includes(l));
      const line = pickR(frei.length ? frei : FANCLUB.beitritt, R);
      gesagt.push(line);
      this.later(1.0 + i * 0.9 + R() * 0.4, () => {
        const fc = fanclubOf(this.save);
        const vor = fc.m;
        if (!beitreten(fc, [name], tv.n).length) return;
        this.chat(line, name, { badge: FANCLUB.badge });
        const ms = FANCLUB.meilensteine.find((x) => vor < x && fc.m >= x);
        if (ms) this.ui.toast(FANCLUB.meilenstein.replace('{m}', fmtNum(ms)), 'good', 'fanclub');
      });
    }
  }

  /** Nach dem Ruf: Die Mitglieder des Fanclubs rufen mit; nach dem Stickstoffnebel ist es vorbei. */
  spezialNachRuf(tv) {
    if (!tv || !tv.spR) return;
    const R = tv.spR;
    const fc = fanclubOf(this.save);
    if (fc.m > 0 && fc.namen.length) {
      const k = Math.min(FANCLUB.chorMax, fc.namen.length, tv.fanclub ? FANCLUB.chorMax : 1 + Math.floor(R() * 2));
      // (jedes gemerkte Mitglied gleich oft, mit dem Zufall der Folge – Audit 9, Befund JM1, 16.12.2026: Die Sortierung
      // mit Zufall als Vergleich holte in V8 das älteste Mitglied bis 3× so oft in den Chor wie die anderen)
      const wer = shuffle(fc.namen, R).slice(0, k);
      wer.forEach((name, i) => this.later(1.5 + i * 0.55, () => this.chat(pickR(FANCLUB.chor, R), name, { badge: FANCLUB.badge })));
    }
    if (tv.spezial === STICKSTOFF) {
      const n = STICKSTOFF.nebel;
      this.later(n.ab + n.dauer + 0.3, () => this.chat(pickR(STICKSTOFF.chatNach, R), viewerNameAt(Math.floor(R() * 9973))));
    }
  }

  /** OMIs Satz nach dem Ruf, wenn die Folge etwas Besonderes ist (sonst null). */
  spezialOmi(tv) {
    const R = tv.spR;
    if (!R) return null;
    const w = this.spezialWerte(tv);
    const from = tv.spezial ? tv.spezial.omi : tv.fanclub ? (tv.gruendung ? FANCLUB.omiGruendung : FANCLUB.omi) : tv.sprache ? tv.sprache.omi : null;
    if (!from) return null;
    const all = from.map((l) => fuelleSpezial(l, w));
    // (der Fluss-Spezial nimmt den ersten, der kurz genug ist; sonst einer nach Zufall)
    if (tv.spezial === FLUSS) return all.find((l) => l.length <= OMI_MAX) ?? all[all.length - 1];
    return this.tvFresh(all, R);
  }

  /** Der Name im Chat gehört einem Mitglied des Fanclubs: sein Abzeichen (sonst null). */
  fanclubBadge(name) {
    const fc = this.save && this.save.fanclub;
    return fc && fc.m > 0 && Array.isArray(fc.namen) && fc.namen.includes(name) ? FANCLUB.badge : null;
  }
}
