// Parken am Weihnachtsmarkt wie an der Ladesäule. Die Lücke liegt längs zur Straße. Die Hinterachse
// fährt zwei entgegengesetzte Kreisbögen. Am Ende steht der Wagen wieder parallel zur Spur.
import { CHARGE, DOCK, STOP, creepPath, dockTempo } from './charge.js';
import { BUCHT } from './marktbucht.js';
import { smoothstep } from '../../util.js';

const SPUR = 9;
const R = 12; // Mit diesem Radius bleibt auch die ausschwenkende Front auf unserer Seite der Straße.
const WINKEL = Math.acos(1 - (BUCHT.x - SPUR) / (2 * R));

/** Mitte des Wagens nach dem Einparken, noch im voll geöffneten Stück des Bordsteins. */
export const parkZiel = (b) => b.s1 - BUCHT.raus - 5;

const bogenStart = (b) => parkZiel(b) + 2 * R * Math.sin(WINKEL);

/** Wagenmitte beim Einlegen von R. Je weiter seitlich er steht, desto mehr Weg braucht er zum Einscheren. */
export const parkHalt = (b, s, x) => Math.max(bogenStart(b) + DOCK.lead, s + Math.sqrt(6 * CHARGE.R * Math.abs(SPUR - x)));

/** Wie weit der Bug des Hintermanns vor darf. rechts ist seine rechte Kante samt Toleranz.
 * Im letzten Bogen fährt die Wagenmitte auf einem Kreis mit Radius² = R² + rear². Beim letzten
 * seitlichen Überlappen fehlen ihr noch d Meter quer zum Ziel. Wie weit steht das Heck da vorn?
 * Für Wagen weit links rechnen wir höchstens mit dem halben Spurversatz. */
export function parkGrenze(b, p, rechts) {
  const d = Math.min((BUCHT.x - SPUR) / 2, Math.max(0, BUCHT.x - p.w / 2 - rechts));
  const vor = Math.sqrt(CHARGE.rear ** 2 + d * (2 * R - d)) - CHARGE.rear;
  return parkZiel(b) + vor - p.len / 2;
}

/**
 * b und s in Metern der Fahrt. Das Vorrollen bringt den Wagen auf die Höhe des vorderen Autos.
 * Die letzten Meter vor der Bucht gehören dem Einschlagen. Beim Ausparken fährt er den Weg zurück.
 */
export function parkfahrt(b, s, x) {
  const ziel = parkZiel(b);
  const bogen = WINKEL * R;
  const wende = bogenStart(b);
  const dx = SPUR - x;
  const halt = parkHalt(b, s, x);
  const vor = creepPath(s, halt, x);
  const gerade = halt - wende;
  const len = gerade + 2 * bogen;
  const { T, along } = dockTempo(len);
  const einschlag = Math.atan(CHARGE.wheelbase / R);

  // d in Metern ab dem Halt vor dem Rückwärtsfahren. Die Vorderachse lenkt beim
  // Richtungswechsel weich um. Bei der Ausfahrt läuft auch die Lenkung zurück.
  function pose(d, v, q) {
    const rest = len - d;
    const anfang = d <= gerade + bogen;
    const a = Math.max(0, Math.min(d - gerade, rest)) / R;
    const quer = R * (1 - Math.cos(a));
    const laengs = R * Math.sin(a);
    q.x = (anfang ? SPUR + quer : BUCHT.x - quer) - CHARGE.rear * Math.sin(a);
    q.u = (anfang ? wende - laengs + Math.max(0, gerade - d) : ziel + laengs) + CHARGE.rear * (Math.cos(a) - 1);
    q.yaw = -a;
    q.v = v;
    const mitte = gerade + bogen;
    q.steer = einschlag * smoothstep(0, gerade, d) * (1 - 2 * smoothstep(mitte - 0.8, mitte + 0.8, d)) * smoothstep(0, 1.2, rest);
    return q;
  }

  return {
    vor: vor.T,
    ein: vor.T + STOP.shift + T,
    aus: T,
    rein(t, q = {}) {
      if (t < vor.T) {
        vor.pose(t, q);
        const k = (q.u - s) / (halt - s);
        // Wie im Bogen folgt die Hinterachse der Kurve. Dadurch schwenkt das Heck am
        // rechten Fahrbahnrand beim Vorrollen nur um seinen Überhang aus.
        const neigung = 6 * k * (1 - k) * dx / (halt - s);
        const kruemmung = 6 * (1 - 2 * k) * dx / ((halt - s) ** 2 * (1 + neigung ** 2) ** 1.5);
        q.yaw = Math.atan(neigung);
        q.x += dx * smoothstep(0, 1, k) + CHARGE.rear * Math.sin(q.yaw);
        q.u += CHARGE.rear * (Math.cos(q.yaw) - 1);
        q.steer = Math.atan(CHARGE.wheelbase * kruemmung) * smoothstep(0, 0.1, Math.min(k, 1 - k));
        return q;
      }
      const [d, v] = along(t - vor.T - STOP.shift);
      return pose(d, -v, q);
    },
    raus(t, q = {}) {
      const [d, v] = along(t);
      return pose(len - d, v, q);
    },
  };
}
