// Weich hinüber (erlebnis.js): Beginnt in den Szenen der Erlebnisse ein neuer Schritt, stellt er alles sofort dorthin, wo es bei ihm sein soll.
// Nach einem Schnitt sieht das niemand. Bleibt die Einstellung aber stehen, sprangen Mini Adams Hände bis zu 55 cm weit von einem Bild aufs
// nächste, und die Leute dort mit, auch mitten in einem Schritt (Fehlersuche, 30.12.2026). Jetzt gehen sie hinüber (weich.js). Um seine Arme
// kümmert sich Mini Adam selbst (models/miniAdam.js poseArms).
import * as THREE from 'three';
import { Sprung } from '../weich.js';
import { H } from '../world/kit/haltung.js';

/** Weiter (m) geht nichts hinüber, das wäre ein Rutschen: Wer woanders steht, braucht einen Schnitt. */
const WEIT = 0.6;

/** Wo in der Haltung ihre Hände stehen (x, y, z ab der Schulter), und auf welcher Seite. */
const HAENDE = [[H.hL, 1], [H.hR, -1]];

const EINS = new THREE.Quaternion();
const Q = new THREE.Quaternion();
const zuSehen = (o) => {
  for (let a = o; a; a = a.parent) if (!a.visible) return false;
  return true;
};

/** Jemand, der seine Haltung (kit/haltung.js) mit userData.zeige bekommt. */
class Wer {
  constructor(o) {
    this.o = o;
    this.zeige = o.userData.zeige;
    this.sprung = new Sprung(9);
    this.neu = false;
    this.ziel = this.ist = this.weg = null;
    // (wer etwas an ihn hängt, etwa einen Hut, bekommt die gezeigte Haltung zurück)
    o.userData.zeige = (h, ...rest) => {
      const q = this.zeigt(h);
      this.zeige(q, ...rest);
      return q;
    };
  }
  zeigt(h) {
    if (!this.ziel) [this.ziel, this.ist, this.weg] = [h.slice(), h.slice(), h.slice()];
    const { ziel, ist, weg, sprung } = this;
    let weit = 0;
    for (let i = 0; i < h.length; i++) if (i !== H.abgestellt) weit = Math.max(weit, Math.abs(h[i] - ziel[i]));
    const t = this.uhr();
    if (sprung.springt(weit, t, this.neu)) for (let i = 0; i < h.length; i++) weg[i] = i === H.abgestellt ? 0 : ist[i] - h[i];
    this.neu = false;
    const k = sprung.k(t);
    for (let i = 0; i < h.length; i++) {
      ziel[i] = h[i];
      ist[i] = h[i] + weg[i] * k;
    }
    // (von oben nach unten im Bogen außen herum, nicht durch die Schulter: Dort klappte der Ellbogen um, wie bei haltung.js hand)
    for (const [i, sx] of HAENDE) {
      const bogen = 2 * k * (1 - k) * Math.max(0, -h[i + 1] * (h[i + 1] + weg[i + 1]));
      ist[i] += sx * bogen;
      ist[i + 2] += 0.6 * bogen;
    }
    return ist;
  }
  vergiss() {
    this.neu = false;
    this.sprung.vergiss();
  }
  endet() {
    this.o.userData.zeige = this.zeige;
  }
}

/** Ein Ding, das die Szene stellt (Ort und Drehung). */
class Ding {
  constructor(o) {
    this.o = o;
    this.sprung = new Sprung(Infinity);
    this.ziel = [o.position.clone(), o.quaternion.clone()];
    this.ist = [o.position.clone(), o.quaternion.clone()];
    this.weg = [new THREE.Vector3(), new THREE.Quaternion()];
    this.unterwegs = false;
  }
  /** Bevor die Szene alles stellt. Fasst sie das Ding nicht an, gilt wieder sein Ziel. */
  zurueck() {
    const { position: p, quaternion: q } = this.o;
    if (this.unterwegs && p.equals(this.ist[0]) && q.equals(this.ist[1])) {
      p.copy(this.ziel[0]);
      q.copy(this.ziel[1]);
    }
    this.unterwegs = false;
  }
  /** … und danach. */
  geht(t, neu) {
    const { position: p, quaternion: q } = this.o;
    const [zp, zq] = this.ziel;
    const [ip, iq] = this.ist;
    const [wp, wq] = this.weg;
    if (!zuSehen(this.o)) this.sprung.vergiss();
    // (ein halber Meter am Rand eines Dings, das sich dreht: So zählen Ort und Drehung zusammen)
    else if (this.sprung.springt(p.distanceTo(zp) + 0.3 * q.angleTo(zq), t, neu)) {
      wp.subVectors(ip, p);
      wq.copy(iq).multiply(Q.copy(q).invert());
      if (wp.length() > WEIT) this.sprung.seit = -1;
    }
    zp.copy(p);
    zq.copy(q);
    const k = this.sprung.k(t);
    this.unterwegs = k > 0;
    if (k > 0) {
      p.addScaledVector(wp, k);
      q.premultiply(Q.copy(EINS).slerp(wq, k));
    }
    ip.copy(p);
    iq.copy(q);
  }
}

/** Für die laufende Szene: beginnt, in jedem Bild vor und nach, endet. uhr(): die Uhr der Welt (s). */
export function hinueber(uhr) {
  let adams = [];
  let leute = [];
  let dinge = [];
  let neu = false;
  let stelltAlles = () => {};
  return {
    /** ort.group trägt jetzt alles. Leute sind, wer userData.zeige hat, mehr: was außerdem hinübergeht (Objekte). */
    beginnt(ort, mehr = []) {
      this.endet();
      ort.group.traverse((o) => {
        if (o.userData.hinueber) adams.push(o.userData.hinueber);
        if (o.userData.zeige) leute.push(Object.assign(new Wer(o), { uhr }));
      });
      for (const a of adams) a.an = a.schnitt = true;
      dinge = [...adams.flatMap((a) => a.teile), ...leute.map((w) => w.o), ...mehr].map((o) => new Ding(o));
      // Die Leute greifen nach Dingen und schauen zu Mini Adam: Auch sie zählen ab dem Ziel, sonst gingen ihre Hände doppelt so weit
      const { update } = ort;
      ort.update = (...wann) => {
        for (const d of dinge) d.zurueck();
        update(...wann);
      };
      stelltAlles = () => (ort.update = update);
    },
    /** Bevor die Szene alles stellt. schritt: Ein neuer beginnt, schnitt: mit einer anderen Einstellung. */
    vor(schritt, schnitt) {
      neu = schritt && !schnitt;
      for (const a of adams) Object.assign(a, { neu, schnitt });
      for (const w of leute) {
        if (schritt) w.neu = neu;
        if (schnitt || !zuSehen(w.o)) w.vergiss();
      }
      for (const d of dinge) {
        d.zurueck();
        if (schnitt) d.sprung.vergiss();
      }
    },
    /** … und danach. */
    nach() {
      for (const d of dinge) d.geht(uhr(), neu);
    },
    endet() {
      for (const d of dinge) d.zurueck();
      for (const w of leute) w.endet();
      for (const a of adams) a.an = false;
      stelltAlles();
      [adams, leute, dinge, stelltAlles] = [[], [], [], () => {}];
    },
  };
}
