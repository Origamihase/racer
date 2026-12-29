// Unsere Straße hinter dem Ende einer Autobahn, für den Verkehr, der dort mit Mini Adam hinausfährt: wo sie
// entlangführt, wie schnell man auf ihr fährt und wo sie wieder auf eine Autobahn trifft.
//
// Der Eigentümer, 24.12.2026: „Wenn die Autobahn endet und der Verkehr auf die Landstraße kommt, verschwinden die
// anderen Autos vor einem plötzlich.“ Dazu zwei Bilder vom Ende der A7 bei Füssen: Im ersten fährt ein Wagen voraus, im
// zweiten nicht mehr („und weg war er“). Bis dahin gehörte jeder Wagen des Verkehrs für immer zu seiner Autobahn. 450 m
// hinter der letzten Ausfahrt verschwindet sie im Wald (trip.js J.hide), und mit ihr verschwanden in diesem einen Bild
// alle, die gerade vor und hinter ihm fuhren (nachgestellt: zehn Wagen, der nächste 35 m voraus). Und solange Mini Adam
// selbst noch auf der Autobahn war, nahm der Verkehr jeden schon 160 m hinter der Ausfahrt weg.
//
// Seitdem fährt, wer über die Rampe hinausfährt, auf unserer Straße weiter (world/traffic.js, c.weg): auf unserer Spur
// der Verbindungsfahrbahn, der Landstraße und durch die Orte, nach den Tempolimits dort, und an der nächsten Auffahrt
// wieder auf die Autobahn. Er bleibt derselbe Wagen mit demselben Fahrer (fahrer.js) und verschwindet erst außer Sicht.
// Hier steht nur, was er dafür von der Straße wissen muss; wie er fährt, steht in traffic.js.
import { J, PROFILES } from '../../game/trip.js';
import { ROAD } from '../../textures.js';
import { smoothstep } from '../../util.js';
import { PARK, POST } from '../../map/parks.js';
import { ladeGrenze, linksBucht } from './charge.js';
import { buchtOf, POST_ZONE, squareOf } from './plan.js';
import { parkZiel } from './parkfahrt.js';
import { schrankeOf } from './schranke.js';

/**
 * Maße (m). wechsel: So lang ist der Übergang von der äußersten Spur der Autobahn (x 9,375) in die Mitte unserer Spur
 * (J.L0) hinter der Ausfahrt und vor der Auffahrt zurück · insel, inselWeg: Neben einem Brunnenplatz, dessen Insel bis
 * 1,3 m an die Spurmitte reicht (plan.js SQUARE.edge), hält jeder so viel mehr Abstand, auf so vielen Metern davor und
 * dahinter (ein Lkw ist 2,55 m breit) · voraus: So weit schaut einer auf Tempolimits, einbiegen: so weit vor der Auffahrt
 * blinkt er.
 */
export const UNSERE = { wechsel: 80, insel: 0.35, inselWeg: 22, voraus: 420, einbiegen: 120 };

export class UnsereStrasse {
  /** @param {object} xxl die Welt (world.js XxlWorld): ihre Fahrt trip, die Scherungen shear und die Orte towns */
  constructor(xxl) {
    this.xxl = xxl;
    this.ladeHalt = null; // stop.js, bis der Wagen nach dem Laden wieder ganz in der Spur ist
  }

  /**
   * Der Weg, auf dem einer bei s fährt: der von Mini Adam – und solange der noch auf der Autobahn ist, die hier endet,
   * hinter ihrer letzten Ausfahrt der Weg, auf den sie führt. null: noch nicht geplant (weiter voraus als J.horizon).
   */
  pfad(s) {
    const cur = this.xxl.trip.cur;
    for (const c of cur.sections) {
      const f = c.fork;
      if (f && f.forced && !f.taken && s >= f.s) return f.branch;
    }
    return cur;
  }

  /** Der Abschnitt bei s (trip.js), oder null. */
  abschnitt(s) {
    const path = this.pfad(s);
    return (path && path.at(s)) || null;
  }

  /**
   * Wo einer in der Welt steht, der bei s auf x fährt, d Meter vor Mini Adam: quer (out.x) und seine Richtung (out.b,
   * Meter zur Seite je Meter voran), gesetzt wie der Gegenverkehr (gegenverkehr.js place). false: Der Abschnitt wird
   * gerade nicht gezeichnet.
   */
  ort(s, x, d, out) {
    const { trip, shear } = this.xxl;
    const path = this.pfad(s);
    const sec = path && path.at(s);
    if (!sec) return false;
    const loc = trip.locate(sec, s, x);
    const sh = shear.get(loc.frame);
    if (!sh || !trip.visible(sec, path)) return false;
    out.x = loc.x + sh.a + sh.b * d;
    out.b = sh.b + loc.slope;
    return true;
  }

  /** Mitte unserer Spur bei s (x wie im Straßenprofil). */
  spur(s) {
    const sec = this.abschnitt(s);
    if (!sec) return J.L0;
    let k = 0;
    if (sec.kind === 'ramp') k = 1 - smoothstep(0, UNSERE.wechsel, s - sec.s0);
    else if (sec.kind === 'auf') k = smoothstep(-UNSERE.wechsel, 0, s - sec.s1);
    else if (sec.kind === 'ab') k = 1;
    const x = J.L0 + (ROAD.laneCenter(4) - J.L0) * k;
    const q = squareOf(sec);
    return q ? x + UNSERE.insel * (1 - smoothstep(q.r, q.r + UNSERE.inselWeg, Math.abs(s - q.s))) : x;
  }

  /** Platz fürs Megafon: Auf den letzten Metern der Auffahrt führt die Spur zum Beschleunigungsstreifen.
   * Wenn er beginnt, muss der Wagen bereits in seiner Mitte rollen. */
  platzAnteil(s) {
    const sec = this.abschnitt(s);
    if (sec?.kind === 'ab') return 0;
    return sec?.kind === 'auf' ? smoothstep(0, UNSERE.wechsel, sec.s1 - s) : 1;
  }

  /**
   * So schnell (m/s) fährt einer bei s höchstens, der die Tempolimits (trip.js PROFILES) mit eile malnimmt: Vor dem
   * Ortseingang bremst er so früh, dass dec (m/s²) genügt, und erst hinter dem Ortsausgang gibt er wieder Gas. Infinity:
   * kein Limit.
   */
  tempo(s, eile, dec) {
    const path = this.pfad(s);
    if (!path) return Infinity;
    let v = Infinity;
    for (let i = path.sections.length - 1; i >= 0; i--) {
      const sec = path.sections[i];
      const d = sec.s0 - s;
      if (d > UNSERE.voraus) continue;
      const { limit } = PROFILES[sec.profile];
      if (limit > 0) v = Math.min(v, Math.sqrt(((limit / 3.6) * eile) ** 2 + 2 * dec * Math.max(0, d)));
      if (d <= 0) break; // (auf dem fährt er gerade)
    }
    return v;
  }

  /** Hält die Szene die Fahrt an der Parklücke fest? Das gilt auch beim Vorziehen und Ausparken. */
  parkt(P, sec = this.abschnitt(P.s), b = buchtOf(sec)) {
    const halt = this.xxl.arrival?.held;
    return !!b && halt?.sec === sec && halt.s >= b.s0 && halt.s <= b.s1 + P.len;
  }

  /**
   * Bis hierhin muss der Hintermann Platz lassen, wenn Mini Adam an der Parklücke langsam wird.
   * Wie bei einem Vordermann: Position und Tempo, sonst null. Während des Einparkens steht
   * der Haltepunkt fest, selbst wenn Mini Adam gerade vorzieht.
   * Beim Vorziehen fährt er mitunter über die Lücke hinaus. Bis zum Ende der Szene hält ihn
   * world.hold im Ort, und die freie Strecke fürs Zurücksetzen bleibt dieselbe.
   */
  rangierHalt(P) {
    if (this.ladeHalt !== null) return { s: this.ladeHalt, speed: 0 };
    const sec = this.abschnitt(P.s);
    if (sec && !sec.charged && !sec.start && P.speed < 12) {
      const post = sec.kind === 'park' ? PARK : sec.postS !== undefined ? sec.postAt || POST : null;
      const u = P.s - sec.s0;
      if (post && u >= post.u - POST_ZONE.back && u <= post.halt + POST_ZONE.ahead) {
        // Von 20 m vor bis 16 m hinter der Bucht wächst die Lücke je Meter um 38 cm.
        // Von 6 bis 12 m/s nimmt der Zuschlag wieder ab. Auch bei langsamer Vorbeifahrt
        // muss der Hintermann weiterrollen.
        const bis = ladeGrenze(post.u, linksBucht(sec), P);
        const platz = Math.min(36, Math.max(0, u - bis + 20)) * 0.38;
        return { s: P.s - P.len / 2 - platz * (1 - smoothstep(6, 12, P.speed)), speed: Math.max(0, P.speed) };
      }
    }
    const b = buchtOf(sec);
    if (!b || P.s < b.s0) return null;
    const ziel = parkZiel(b);
    if (this.parkt(P, sec, b)) return { s: ziel - P.len / 2, speed: 0 };
    // Bei langsamer Fahrt den Abstand allmählich vergrößern. Fährt er ohne Halt weiter, rollt auch
    // der Hintermann weiter. Eine Wagenlänge darüber hinaus noch Platz zum Korrigieren lassen.
    if (P.s > b.s1 + P.len || P.speed >= 30 / 3.6) return null;
    const anteil = Math.min(1, (P.s - b.s0) / (b.s1 - b.s0));
    const platz = (b.s1 - ziel) * anteil * (1 - smoothstep(4, 30 / 3.6, P.speed));
    return { s: P.s - P.len / 2 - platz, speed: Math.max(0, P.speed) };
  }

  /**
   * Meter von s bis zur nächsten geschlossenen Bezahlschranke (schranke.js), höchstens weit; sonst Infinity. Vor ihr
   * wartet, wer vor Mini Adam ankommt, bis der Chat bezahlt hat (game/gags.js GATE).
   */
  schranke(s, weit) {
    const path = this.pfad(s);
    if (!path) return Infinity;
    for (const sec of path.sections) {
      if (sec.s1 < s || sec.s0 > s + weit) continue;
      const g = schrankeOf(sec);
      if (g && g.s > s && g.s - s <= weit && this.zu(sec)) return g.s - s;
    }
    return Infinity;
  }

  /** Versperrt die Bezahlschranke der Ortsdurchfahrt sec unsere Spur (sie ist nicht wenigstens halb offen)? */
  zu(sec) {
    for (const t of this.xxl.towns.items.values()) if (t.sec === sec && t.gate) return t.gate.k < 0.5;
    return false;
  }

  /** Hat die Straße bei s links neben unserer Spur noch eine, auf der Mini Adam überholen kann (die Rampen nicht)? */
  breit(s) {
    const sec = this.abschnitt(s);
    return !!sec && PROFILES[sec.profile].lanes.length > 1;
  }

  /** Kommt bald eine Auffahrt (UNSERE.einbiegen)? Dann blinkt, wer bei s fährt, und auf der Autobahn macht man ihm Platz. */
  biegtEin(s) {
    const sec = this.abschnitt(s);
    return !!sec && sec.kind === 'auf' && sec.s1 - s < UNSERE.einbiegen;
  }

  /** Ist einer bei s wieder auf einer Autobahn? Dann, bis wohin (s) ihr Beschleunigungsstreifen reicht, sonst null. */
  auffahrt(s) {
    const sec = this.abschnitt(s);
    return sec && sec.kind === 'ab' ? sec.s0 + J.accel : null;
  }

  /** So weit (m) ist es für Mini Adam von s bis zum nächsten Ort, Rasthof oder Hafen, in dem er halten könnte (darin: 0), Infinity: keiner in Sicht. */
  bisOrt(s) {
    for (const sec of this.xxl.trip.cur.sections) if (sec.s1 > s && PROFILES[sec.profile].name === 'stadt') return Math.max(0, sec.s0 - s);
    return Infinity;
  }
}
