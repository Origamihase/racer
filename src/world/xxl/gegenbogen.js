// Am Brunnenplatz steht der Gegenverkehr schräg zur Straße. Die vier Achsen der beiden
// Wagen ergeben die Überdeckung. Bei knappen Begegnungen zählen auch die runden Ecken (#541).
import { CAR_TYPES } from '../../models/autotypen.js';
import { grundriss } from '../../models/karosserie.js';
import { form, L } from '../../models/teslaForm.js';

// Toleranzen in Metern. Bei mehr als der 1,6-fachen Querüberdeckung
// in Längsrichtung zählt der Kontakt als Streifer an der Flanke.
export const KONTAKT = { quer: 0.08, laengs: 0.05, seitenFaktor: 1.6 };

// Umriss in Fahrzeugkoordinaten, vom Bug bis zum Heck auf beiden Seiten. Einmal je Typ
// die Form aus dem Fahrzeugbau in höchstens 10 cm Abstand abtasten.
const linien = new Map();
function umriss(art) {
  if (linien.has(art)) return linien.get(art);
  const p = CAR_TYPES[art];
  const g = grundriss(p.L, p.half, p.bug, p.ende);
  const n = Math.ceil(g.lang / 0.1);
  const punkte = [];
  for (let i = 0; i <= n; i++) {
    const { x, u } = g.bei(g.lang * i / n);
    punkte.push(x, u - p.L / 2, -x, u - p.L / 2);
  }
  linien.set(art, punkte);
  return punkte;
}

// In den Tesla drehen. Auf Stoßfängerhöhe
// muss ein Punkt mindestens einen Zentimeter ins Blech reichen, ein Spiegel allein zählt nicht.
function innen(u, x) {
  return u >= 0 && u <= L && Math.abs(x) < 1 && form(u, x, 0.55) < -0.01;
}

function amBlech(art, x, u, cos, sin) {
  // Ein langer Transporter kann den Tesla vollständig überdecken.
  if (innen(u, x)) return true;
  const punkte = umriss(art);
  for (let i = 0; i < punkte.length; i += 2) {
    const quer = punkte[i], lang = punkte[i + 1];
    if (innen(u - cos * lang - sin * quer, x - cos * quer + sin * lang)) return true;
  }
  return false;
}

// Beim Überholen zählt der Winkel des Nachbarn zur Straße, einschließlich der
// Verschwenkung in der Baustelle. Beim Gegenverkehr gibt ihn die Spur am Platz vor.
export function bogenKontakt(p, c, dx, ds, gleicheRichtung = false, nachbarWinkel = 0) {
  const a = p.yaw || 0, b = gleicheRichtung ? nachbarWinkel : Math.atan(c.m);
  const cos = Math.cos(b - a), sin = Math.sin(b - a);
  let latOverlap = Infinity, lonOverlap = Infinity;
  // Die Achse (x, s) sieht die beiden halben Wagen zusammen mit der Ausdehnung r.
  // Player.collide schiebt quer oder längs der Straße. Für jede der beiden Richtungen
  // reicht der kürzeste Weg, der die Wagen auf einer der vier Achsen trennt.
  function achse(x, s, r, toleranz) {
    const d = dx * x + ds * s;
    if (Math.abs(d) >= r - toleranz) return false;
    const i = dx < 0 ? -x : x, j = ds < 0 ? -s : s;
    if (i) latOverlap = Math.min(latOverlap, (Math.sign(i) * r - d) / i);
    if (j) lonOverlap = Math.min(lonOverlap, (Math.sign(j) * r - d) / j);
    return true;
  }
  function beide(winkel, eigen, anderer) {
    const x = Math.cos(winkel), s = Math.sin(winkel);
    return achse(x, -s, (eigen.w + anderer.w * Math.abs(cos) + anderer.len * Math.abs(sin)) / 2, KONTAKT.quer)
      && achse(s, x, (eigen.len + anderer.len * Math.abs(cos) + anderer.w * Math.abs(sin)) / 2, KONTAKT.laengs);
  }
  if (!beide(a, p, c) || !beide(b, c, p)) return null;
  const x = Math.cos(a) * dx - Math.sin(a) * ds;
  const u = L / 2 - Math.sin(a) * dx - Math.cos(a) * ds;
  // amBlech geht vom Gegenverkehr aus. In derselben Fahrtrichtung liegen
  // Bug und Heck um 180° gedreht. Lkw und Schwertransport bleiben eckig.
  const art = c.kind === 'polizei' ? 'kombi' : c.kind === 'begleit' ? 'transporter' : c.kind;
  const vor = gleicheRichtung ? -1 : 1;
  if (CAR_TYPES[art] && !amBlech(art, x, u, vor * cos, vor * sin)) return null;
  return { latOverlap, lonOverlap };
}

// Verkehr und Gegenverkehr benutzen auch auf gerader Strecke dieselben
// Umrisse. Die Kästen allein würden bei runden Stoßfängern zu früh anschlagen.
export function fahrzeugKontakt(p, c, dx, ds, davor, gleicheRichtung = false, nachbarWinkel = 0) {
  const halb = (p.len + c.len) / 2, breit = (p.w + c.w) / 2;
  if (Math.abs(ds) >= halb + breit || Math.abs(dx) >= halb + breit) return null;
  const winkel = gleicheRichtung ? nachbarWinkel : c.m;
  if (!winkel && !p.yaw && (halb - Math.abs(ds) <= KONTAKT.laengs || breit - Math.abs(dx) <= KONTAKT.quer)) return null;
  const k = bogenKontakt(p, c, dx, ds, gleicheRichtung, nachbarWinkel);
  if (!k || k.latOverlap <= KONTAKT.quer || k.lonOverlap <= KONTAKT.laengs) return null;

  // Gerade Annäherung (Restlenkung unter einem Zentimeter auf Wagenlänge).
  // Ein langer Zeitschritt kann die Grenze zum Streifer überspringen.
  // Nur wenn sich die Bleche an der Grenze schon berührten, war es ein
  // Treffer längs. Der volle Abstand zum Trennen bleibt davon unabhängig.
  const richtung = Math.sign(ds);
  if (!winkel && Math.abs(p.yaw || 0) * p.len < 0.01 && richtung * davor > Math.abs(ds)) {
    const tiefe = k.latOverlap * KONTAKT.seitenFaktor;
    const grenze = halb - tiefe;
    k.sideHit = k.lonOverlap > tiefe && (richtung * davor < grenze
      || !bogenKontakt(p, c, dx, richtung * grenze, gleicheRichtung, nachbarWinkel));
  }
  return k;
}
