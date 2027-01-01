// Am Übergang Rampe → Zubringer endet die Gegenspur an der kleinen Seitenstraße.
// Die Hinterachse rollt durch den Bogen. Würde die Fahrzeugmitte auf dieser
// Linie fahren, schwenkte vor allem das Heck des Wohnmobils über die Mittellinie.
import { CAR_TYPES } from '../../models/autotypen.js';
import { stubOf } from './roadkit.js';

const R = 4.8; // engste Stelle der Hinterachse, in Metern
const AUSHOLEN = 0.08; // noch auf der eigenen Spur
const ANLAUF = 25;
const QUER = Math.PI / 2;

// Langsam einlenken, nach 66 Grad in einen weiteren Bogen (18 m) öffnen und
// wieder gerade stellen. Die Fläche unter der Krümmung ergibt den Drehwinkel.
// Alle Autos folgen derselben Spur. Zwischen den Stützstellen interpolieren.
function kurve() {
  const b = 66 * Math.PI / 180;
  const teile = [
    [1.4, 0, 1 / R],
    [R * b - (1.4 + 4) / 2, 1 / R, 1 / R],
    [4, 1 / R, 1 / 18],
    [18 * (QUER - b) - (4 + 1.6) / 2, 1 / 18, 1 / 18],
    [1.6, 1 / 18, 0],
  ];
  const lang = teile.reduce((summe, t) => summe + t[0], 0);
  const n = Math.ceil(lang / 0.1);
  const schritt = lang / n;
  let x = AUSHOLEN, s = 0, winkel = 0;
  let j = 0, anfang = 0;
  const punkte = [{ x, s, winkel }];
  for (let i = 0; i < n; i++) {
    const mitte = (i + 0.5) * schritt;
    while (mitte > anfang + teile[j][0]) anfang += teile[j++][0];
    const [l, k0, k1] = teile[j];
    const d = schritt * (k0 + (k1 - k0) * (mitte - anfang) / l);
    x -= schritt * Math.sin(winkel + d / 2);
    s -= schritt * Math.cos(winkel + d / 2);
    winkel += d;
    punkte.push({ x, s, winkel });
  }
  punkte[n].winkel = QUER;
  return { punkte, schritt, lang, ende: punkte[n] };
}
let spur;

export function abbiegen(path, sec, c, mitte, hinten, player, lat) {
  const vSpieler = player.v ?? player.speed;
  if (sec.profile !== 'land' || (vSpieler >= 0 && hinten > sec.s0 + 20)) return null;
  const prev = path.sections[path.sections.indexOf(sec) - 1];
  if (prev?.kind !== 'ramp') return null;
  const st = stubOf(sec, prev, null);
  const typ = CAR_TYPES[c.kind];
  const achse = typ.axles[1] - typ.L / 2;
  spur ??= kurve();
  const quer = st.s + st.w / 4 + 0.305; // in der ausgehenden Hälfte, mit Platz für den Überhang
  const anfang = quer - spur.ende.s - achse;
  const tempo = Math.sqrt(R * lat);
  // Bis zum Einlenken wandert auch die Sichtgrenze im Spiegel. Nur blinken
  // und bremsen, wenn die Einmündung dann noch zu sehen ist. Beim Zurücksetzen
  // rückt sie wieder näher. Bis zur Entscheidung in jedem Bild neu schätzen.
  // Vorwärts zählt, ob er ohne das Manöver noch im Bild über den Rand
  // fahren würde. Seine eigene Bremsung darf die Entscheidung nicht
  // so weit verschieben, dass der Bremsweg nicht mehr reicht.
  const rest = Math.max(0, c.s - anfang);
  const zeit = vSpieler > 0 ? rest / Math.max(c.speed, tempo) : 2 * rest / (c.speed + tempo);
  // Beim Bremsen des Spielers höchstens bis zum Stillstand vorausrechnen.
  const dec = vSpieler > 0 && player.lonAcc < 0 ? -player.lonAcc : 0;
  const t = dec ? Math.min(zeit, vSpieler / dec) : zeit;
  if (hinten + (vSpieler - 0.5 * dec * t) * t > quer) return null;
  // Während des Einlenkens liegt die äußere Ecke höchstens so weit
  // neben der Spur wie auf dem engsten Kreis. Sein Mittelpunkt liegt
  // R links von der Hinterachse. Ebenso für den Bug am Ende des Bogens.
  const aussen = R + c.w / 2;
  const heck = Math.hypot(aussen, c.len - typ.axles[1]) - aussen;
  const bug = Math.hypot(aussen, typ.axles[1]) - aussen;
  return {
    mitte, anfang, achse, quer, ende: st.x1, tempo, weg: anfang - c.s,
    ausschlag: AUSHOLEN + heck, grenze: quer - c.w / 2 - bug,
  };
}

// Platz für das ausschwenkende Heck nur dort freihalten, wo der andere
// Wagen es erreichen könnte. Vor dem Lenken holt der Fahrer leicht aus.
export function kurvenRand(a, c, p) {
  const ab = p.s - p.len / 2 - a.anfang;
  if (ab > ANLAUF + c.len) return a.mitte;
  if (ab > Math.hypot(c.len, c.w) / 2) {
    // Größte Steigung der Anfahrt (bei t = 0,5), mal Abstand zum Bug.
    return a.mitte + AUSHOLEN * (1 + 1.875 * (c.len / 2 + a.achse) / ANLAUF);
  }
  return a.mitte + a.ausschlag;
}

// weg: Strecke seit dem Einlenken, davor negativ. s bleibt die wirkliche
// Längsposition in der Welt, auch wenn der Wagen nur noch quer fährt.
export function setzeAbbieger(a, weg, c) {
  a.weg = weg;
  punkt(a, weg, c);
}

// Für die Kamera mit dem Grundriss in der tatsächlichen Richtung rechnen.
// Die Vorschau darf weder den Fahrer noch seinen Weg verändern.
export function abbiegerVorschau(c) {
  const { v, bogen, s, x, speed } = c;
  const winkel = Math.atan(c.m);
  const cos = Math.cos(winkel), sin = Math.abs(Math.sin(winkel));
  const ort = {};
  const jetzt = bogen.weg;
  return {
    v, s, x, speed: -speed * cos,
    len: cos * c.len + sin * c.w, w: cos * c.w + sin * c.len,
    querIn(tau) {
      punkt(bogen, jetzt + speed * tau, ort);
      return ort.x;
    },
  };
}

function punkt(a, weg, c) {
  const { anfang, mitte, achse } = a;
  if (weg < -ANLAUF) {
    c.s = anfang - weg;
    c.x = mitte;
    c.m = 0;
    return;
  }
  if (weg >= spur.lang) {
    c.x = mitte + spur.ende.x - (weg - spur.lang) - achse;
    c.s = a.quer;
    c.m = Math.tan(QUER);
    return;
  }
  let x, s, winkel;
  if (weg < 0) {
    const t = 1 + weg / ANLAUF;
    x = AUSHOLEN * t ** 3 * (10 - 15 * t + 6 * t * t);
    s = -weg;
    winkel = -Math.atan(AUSHOLEN * 30 * t * t * (1 - t) ** 2 / ANLAUF);
  } else {
    const u = weg / spur.schritt;
    const i = Math.min(Math.floor(u), spur.punkte.length - 2);
    const p = spur.punkte[i], q = spur.punkte[i + 1];
    x = p.x + (q.x - p.x) * (u - i);
    s = p.s + (q.s - p.s) * (u - i);
    winkel = p.winkel + (q.winkel - p.winkel) * (u - i);
  }
  c.x = mitte + x - achse * Math.sin(winkel);
  c.s = anfang + s + achse * (1 - Math.cos(winkel));
  c.m = Math.tan(winkel);
}
