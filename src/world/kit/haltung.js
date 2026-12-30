// Stadt-Baukasten, Teil Haltungen: wie eine Figur aus figur.js steht, geht, winkt oder redet (23.12.2026).
//
// Eine Haltung ist eine kurze Zahlenreihe (Becken, Rumpf, Kopf, Ziele der Hände und Füße), gelenke() rechnet daraus die
// Lage aller Gelenke: Arme und Beine sind je zwei gleich lange Stücke, Ellbogen und Knie ergeben sich aus dem Ziel. Alle
// Bewegungen sind Funktionen der Zeit ohne Gedächtnis: Zur selben Zeit steht jede Figur gleich, egal was vorher war.
// Zwei Haltungen lassen sich mischen (mische), so geht jemand ohne Ruck vom Gehen ins Stehen über.
//
// Längen der Beine und des Beckens in Metern eines Erwachsenen (ein Kind bekommt sie im Verhältnis seiner Beine), Ziele
// der Hände in Armlängen ab der Schulter. Achsen: x nach links (von der Figur aus), y nach oben, z nach vorn.
import { GELENK as J, GELENKE, GITARRE, SCHOSS, SCHIRM, dreh, hundStand } from './figur.js';

const TAU = Math.PI * 2;

/** Plätze in der Zahlenreihe. */
export const H = {
  px: 0, py: 1, pz: 2, bx: 3, by: 4, bz: 5, // Becken: Verschiebung, Drehung um x (nicken), y (drehen), z (kippen)
  rx: 6, ry: 7, rz: 8, // Rumpf
  kx: 9, ky: 10, kz: 11, // Kopf
  hL: 12, eL: 15, hR: 18, eR: 21, // Hände (x, y, z) und wohin die Ellbogen zeigen
  fL: 24, fR: 29, // Füße: x, y, z des Knöchels, Neigung (Ferse hoch), Drehung nach außen
  schwung: 34, schirm: 35, stock: 36, // Pendeln der Tasche, Schirm offen (0 … 1), Fußpunkt des Stocks (x, y, z)
  telefon: 39, // Neigung des Telefons
  abgestellt: 40, // 1: Die Tasche hängt nicht an der Hand, sie steht neben den Füßen am Boden
  dach: 41, breit: 44, lang: 45, // Mitte des Schirmdachs (x, y, z ab dem Boden unter der Figur), wie breit und wie lang es ist (1: offen)
  eingesteckt: 46, // 1: Das Telefon ist in der Tasche, die Hand braucht er für den Schirm
};
export const HALTUNG = 47;
export const neueHaltung = () => new Float64Array(HALTUNG);
export const neueGelenke = () => new Float64Array(GELENKE * 12);

export function mische(h, g, w) {
  if (w <= 0) return h;
  for (let i = 0; i < HALTUNG; i++) h[i] += (g[i] - h[i]) * w;
  return h;
}

// --- Gelenke ---------------------------------------------------------------------------------------------------------
/** Punkt (x, y, z) am Gelenk a als Ort des Gelenks b. */
function an(B, a, b, x, y, z) {
  const o = a * 12;
  const p = b * 12 + 9;
  B[p] = B[o] * x + B[o + 1] * y + B[o + 2] * z + B[o + 9];
  B[p + 1] = B[o + 3] * x + B[o + 4] * y + B[o + 5] * z + B[o + 10];
  B[p + 2] = B[o + 6] * x + B[o + 7] * y + B[o + 8] * z + B[o + 11];
}

/** Achsen eines Gelenks setzen: X (Scharnier) und Y (zum Ursprung des Glieds hin), Z = X × Y, in z gestreckt. */
function achsen(B, b, Xx, Xy, Xz, Yx, Yy, Yz, zz) {
  const o = b * 12;
  B[o] = Xx;
  B[o + 3] = Xy;
  B[o + 6] = Xz;
  B[o + 1] = Yx;
  B[o + 4] = Yy;
  B[o + 7] = Yz;
  B[o + 2] = (Xy * Yz - Xz * Yy) * zz;
  B[o + 5] = (Xz * Yx - Xx * Yz) * zz;
  B[o + 8] = (Xx * Yy - Xy * Yx) * zz;
}

/**
 * Arm oder Bein: von Gelenk a (Ort steht schon) zum Ziel a + (tx, ty, tz), zwei Stücke der Länge l. Der Knick zeigt nach
 * (hx, hy, hz). m = Gelenk des Knicks (halber Winkel), e = zweites Stück. sg: +1 Arm (Knick hinten), −1 Bein.
 */
function glied(B, a, m, e, l, tx, ty, tz, hx, hy, hz, sg) {
  let d = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1e-6;
  const ux = tx / d;
  const uy = ty / d;
  const uz = tz / d;
  if (d > l * 1.9985) d = l * 1.9985;
  let Xx = (uy * hz - uz * hy) * sg;
  let Xy = (uz * hx - ux * hz) * sg;
  let Xz = (ux * hy - uy * hx) * sg;
  const xl = Math.sqrt(Xx * Xx + Xy * Xy + Xz * Xz) || 1e-6;
  Xx /= xl;
  Xy /= xl;
  Xz /= xl;
  // Richtung zum Knick: senkrecht zur Verbindung, in der Ebene des Scharniers
  const kx = (Xy * uz - Xz * uy) * sg;
  const ky = (Xz * ux - Xx * uz) * sg;
  const kz = (Xx * uy - Xy * ux) * sg;
  const q = Math.sqrt(Math.max(0, l * l - (d * d) / 4));
  const ex = (ux * d) / 2 + kx * q;
  const ey = (uy * d) / 2 + ky * q;
  const ez = (uz * d) / 2 + kz * q;
  const Ax = -ex / l;
  const Ay = -ey / l;
  const Az = -ez / l;
  const Cx = -(ux * d - ex) / l;
  const Cy = -(uy * d - ey) / l;
  const Cz = -(uz * d - ez) / l;
  let Mx = Ax + Cx;
  let My = Ay + Cy;
  let Mz = Az + Cz;
  const ml = Math.sqrt(Mx * Mx + My * My + Mz * Mz) || 1e-6;
  Mx /= ml;
  My /= ml;
  Mz /= ml;
  achsen(B, a, Xx, Xy, Xz, Ax, Ay, Az, 1);
  achsen(B, m, Xx, Xy, Xz, Mx, My, Mz, Math.min(1.5, 2 / ml));
  achsen(B, e, Xx, Xy, Xz, Cx, Cy, Cz, 1);
  const o = a * 12 + 9;
  const p = m * 12 + 9;
  const r = e * 12 + 9;
  B[p] = B[r] = B[o] + ex;
  B[p + 1] = B[r + 1] = B[o + 1] + ey;
  B[p + 2] = B[r + 2] = B[o + 2] + ez;
}

/** Maßstab der Schritte: Beine eines Erwachsenen = 1. */
export const beinMass = (K) => K.bein / 0.6836;
/** Der weiteste Schritt (gehen a): Ein enger Rock lässt nur kleine zu. */
export const schrittMax = (K) => (K.saum && K.look.eng ? 0.78 : 1.12);

/** Arme: Stelle ihrer Hand in der Haltung, Gelenke von Oberarm, Ellbogen und Unterarm. */
const ARME = [[12, J.oaL, J.ebL, J.uaL], [18, J.oaR, J.ebR, J.uaR]];
const ZIEL = [0, 0, 0];
/**
 * Ziel der Hand (von der Schulter oa aus), aus dem Bauch heraus gerückt: Ein Kuscheltier ist rund, und eine Hand, die darin steckt,
 * sieht aus wie abgeschnitten. Gemessen am Stoff, der außen liegt (figur.js huelle), auf der Höhe der Hand; darunter und darüber
 * läuft es aus.
 */
function vorBauch({ huelle: S, hand: faust }, B, oa, tx, ty, tz) {
  const o = J.brust * 12;
  const q = oa * 12 + 9;
  const [vx, vy, vz] = [B[q] + tx - B[o + 9], B[q + 1] + ty - B[o + 10], B[q + 2] + tz - B[o + 11]];
  // (in den Achsen der Brust)
  const x = B[o] * vx + B[o + 3] * vy + B[o + 6] * vz;
  const y = B[o + 1] * vx + B[o + 4] * vy + B[o + 7] * vz;
  const z = B[o + 2] * vx + B[o + 5] * vy + B[o + 8] * vz;
  [ZIEL[0], ZIEL[1], ZIEL[2]] = [tx, ty, tz];
  const rand = faust * 0.75;
  const [unten, oben] = [S[0].y - faust, S[S.length - 2].y];
  if (y <= unten || y >= oben) return ZIEL;
  let i = 1;
  while (i < S.length - 1 && S[i].y < y) i++;
  const [A, C] = [S[i - 1], S[i]];
  const t = Math.min(1, Math.max(0, (y - A.y) / (C.y - A.y)));
  const m = A.z + (C.z - A.z) * t;
  const rx = A.rx + (C.rx - A.rx) * t + rand;
  const rz = A.rz + (C.rz - A.rz) * t + rand;
  const d = Math.sqrt((x / rx) ** 2 + ((z - m) / rz) ** 2) || 1e-6;
  if (d >= 1) return ZIEL;
  const w = Math.min(1, (y - unten) / faust, (oben - y) / faust) * (1 / d - 1);
  const [dx, dz] = [x * w, (z - m) * w];
  for (let k = 0; k < 3; k++) ZIEL[k] += B[o + k * 3] * dx + B[o + k * 3 + 2] * dz;
  return ZIEL;
}

/**
 * Lage aller Gelenke für die Haltung h einer Figur mit den Maßen K (figur.js koerper), in B. Die Figur steht bei
 * (x, y, z) und schaut nach yaw (0 = +z, wächst nach +x).
 */
export function gelenke(K, h, B, x = 0, y = 0, z = 0, yaw = 0) {
  const q = K.bein / 0.6836;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  let o = J.becken * 12;
  dreh(B, o, h[3], h[4] + yaw, h[5]);
  B[o + 9] = x + cy * h[0] * q + sy * h[2] * q;
  B[o + 10] = y + K.hipY + h[1] * q;
  B[o + 11] = z - sy * h[0] * q + cy * h[2] * q;
  an(B, J.becken, J.brust, 0, K.yTaille - K.hipY, 0);
  o = J.brust * 12;
  dreh(B, o, h[6], h[7] + yaw, h[8]);
  an(B, J.brust, J.kopf, 0, K.yN - K.yTaille, 0);
  dreh(B, J.kopf * 12, h[9], h[10] + yaw, h[11]);
  // Arme: Schulter am Rumpf, das Ziel der Hand steht zum Blick der Figur (nicht zum Rumpf), sonst schlenkern sie doppelt
  const ys = K.yS - K.yTaille;
  an(B, J.brust, J.oaL, K.schulterX, ys, 0);
  an(B, J.brust, J.oaR, -K.schulterX, ys, 0);
  const a = K.arm;
  for (const [i, oa, eb, ua] of ARME) {
    const T = vorBauch(K, B, oa, (cy * h[i] + sy * h[i + 2]) * a, h[i + 1] * a, (cy * h[i + 2] - sy * h[i]) * a);
    glied(B, oa, eb, ua, K.A1, T[0], T[1], T[2], cy * h[i + 3] + sy * h[i + 5], h[i + 4], cy * h[i + 5] - sy * h[i + 3], 1);
  }
  // Beine: Hüfte am Becken, der Knöchel steht zum Boden
  an(B, J.becken, J.osL, K.hipX, 0, 0);
  an(B, J.becken, J.osR, -K.hipX, 0, 0);
  bein(B, K, h, H.fL, 1, q, x, y, z, yaw, cy, sy, J.osL, J.knL, J.usL, J.fuL);
  bein(B, K, h, H.fR, -1, q, x, y, z, yaw, cy, sy, J.osR, J.knR, J.usR, J.fuR);
  return B;
}

function bein(B, K, h, i, sx, q, x, y, z, yaw, cy, sy, os, kn, us, fu) {
  const lx = sx * K.hipX + h[i] * q;
  const lz = h[i + 2] * q;
  const ax = x + cy * lx + sy * lz;
  const ay = y + K.ANK + h[i + 1] * q;
  const az = z - sy * lx + cy * lz;
  const o = os * 12 + 9;
  // Das Knie zeigt dahin, wohin der Fuß zeigt
  const w = yaw + h[i + 4] * 0.8;
  glied(B, os, kn, us, K.L1, ax - B[o], ay - B[o + 1], az - B[o + 2], Math.sin(w), 0.12, Math.cos(w), -1);
  const f = fu * 12;
  dreh(B, f, h[i + 3], yaw + h[i + 4], 0);
  // (steht der Fuß weiter weg, als das Bein reicht, geht er mit dem Unterschenkel, sonst risse er ab)
  const u = us * 12;
  B[f + 9] = B[u + 9] - B[u + 1] * K.L1;
  B[f + 10] = B[u + 10] - B[u + 4] * K.L1;
  B[f + 11] = B[u + 11] - B[u + 7] * K.L1;
}

/** Ort der Hand (sx = 1 links, −1 rechts) aus fertigen Gelenken. */
export function handOrt(K, B, sx, out = [0, 0, 0]) {
  const u = (sx > 0 ? J.uaL : J.uaR) * 12;
  for (let i = 0; i < 3; i++) out[i] = B[u + 9 + i] - B[u + 1 + i * 3] * K.A1;
  return out;
}

/**
 * Gelenk b von Punkt p nach Punkt q spannen (Stock, Leine): Seine y-Achse reicht von q (y = −1) bis p (y = 0), z zeigt nach
 * oben, soweit die Strecke es zulässt; steht sie fast senkrecht, nach vorn (vx, vz).
 */
export function spanne(B, b, p, q, vx = 0, vz = 1) {
  const o = b * 12;
  const Yx = p[0] - q[0];
  const Yy = p[1] - q[1];
  const Yz = p[2] - q[2];
  const l = Math.sqrt(Yx * Yx + Yy * Yy + Yz * Yz) || 1;
  // z-Achse: oben oder vorn, senkrecht zur Strecke
  const flach = Math.sqrt(Yx * Yx + Yz * Yz) > 0.5 * l;
  let Zx = flach ? 0 : vx;
  let Zy = flach ? 1 : 0;
  let Zz = flach ? 0 : vz;
  const d = (Zx * Yx + Zy * Yy + Zz * Yz) / (l * l);
  Zx -= Yx * d;
  Zy -= Yy * d;
  Zz -= Yz * d;
  const zl = Math.sqrt(Zx * Zx + Zy * Zy + Zz * Zz) || 1;
  Zx /= zl;
  Zy /= zl;
  Zz /= zl;
  B[o] = (Yy * Zz - Yz * Zy) / l;
  B[o + 3] = (Yz * Zx - Yx * Zz) / l;
  B[o + 6] = (Yx * Zy - Yy * Zx) / l;
  B[o + 1] = Yx;
  B[o + 4] = Yy;
  B[o + 7] = Yz;
  B[o + 2] = Zx;
  B[o + 5] = Zy;
  B[o + 8] = Zz;
  B[o + 9] = p[0];
  B[o + 10] = p[1];
  B[o + 11] = p[2];
}

/** Gelenk b an die Hand sx setzen, aufrecht zum Blick der Figur, um pitch genickt. */
function anHand(K, B, b, sx, yaw, pitch = 0, kippen = 0, dy = 0) {
  const v = handOrt(K, B, sx, ORT);
  const o = b * 12;
  dreh(B, o, pitch, yaw, kippen);
  B[o + 9] = v[0];
  B[o + 10] = v[1] + dy;
  B[o + 11] = v[2];
  return o;
}

/**
 * Saum des Oberteils (Gelenk 'rock', ein Ring knapp unter der Hüfte am Becken): Beim Gehen drückt der vordere Oberschenkel
 * nach vorn und der hintere nach hinten, der Ring wird so tief wie beide. Ohne das stachen die Beine durch den Stoff.
 */
function saum(K, B, cy, sy) {
  const lang = K.tief;
  const dick = K.oberschenkel * 1.06;
  let vorn = 0;
  let hinten = 0;
  for (const g of SCHENKEL) {
    const o = g * 12;
    // Neigung des Oberschenkels (+ nach vorn); wer sitzt, hat ihn quer: Dann bleibt der Saum, wie er ist (dazwischen, beim
    // Rennen, ein allmählicher Übergang: Eine feste Grenze ließ ihn springen)
    const c = B[o + 4];
    const mit = weich((c - 0.35) / 0.25);
    if (mit <= 0) continue;
    const m = ((sy * B[o + 1] + cy * B[o + 7]) / -c) * lang;
    vorn = Math.max(vorn, (m + dick / c) * mit);
    hinten = Math.min(hinten, (m - dick / c) * mit);
  }
  // (0,8: so tief ist das Vieleck des Rings über der Mitte eines Beins)
  const rz = K.R.huefte[1] * 1.03;
  const zz = Math.max(1, ((vorn - hinten) / 2 / 0.8 + 0.006) / rz);
  const p = J.becken * 12;
  const o = J.rock * 12;
  // (er rückt nur so weit vor oder zurück, wie er muss: Eine feste Grenze ließ ihn hier um bis zu 3 cm springen)
  const reicht = 0.8 * rz * zz;
  const z = Math.max(vorn - reicht, Math.min(hinten + reicht, 0));
  for (let i = 0; i < 9; i += 3) {
    B[o + i] = B[p + i];
    B[o + i + 1] = B[p + i + 1];
    B[o + i + 2] = B[p + i + 2] * zz;
    B[o + 9 + i / 3] = B[p + 9 + i / 3] - B[p + i + 1] * lang + B[p + i + 2] * z;
  }
}
const SCHENKEL = [J.osL, J.osR];

/**
 * Der Ring am Schoß (Gelenk 'schoss', zwischen Hüfte und Rocksaum): im Stehen und Gehen auf der geraden Linie zwischen beiden,
 * im Sitzen (sitz = 1) um die Oberschenkel an der Hüfte. Ohne ihn läge die Unterseite des Rocks frei in der Luft, und unter dem
 * Mantel käme hinten die Hose heraus.
 */
function schoss({ saum: S, hipX, oberschenkel, s }, B, sitz, cy, sy) {
  const b = J.becken * 12;
  const r = J.rock * 12;
  const o = J.schoss * 12;
  const g = 1 - SCHOSS;
  for (let i = 0; i < 9; i += 3) {
    B[o + i] = (g * S.hx * B[b + i] + SCHOSS * S.rx * B[r + i]) / S.mx;
    B[o + i + 1] = g * B[b + i + 1] + SCHOSS * B[r + i + 1];
    B[o + i + 2] = (g * S.hz * B[b + i + 2] + SCHOSS * S.rz * B[r + i + 2]) / S.mz;
    B[o + 9 + i / 3] = g * (B[b + 9 + i / 3] + S.hy * B[b + i + 1]) + SCHOSS * B[r + 9 + i / 3];
  }
  if (sitz <= 0) return;
  // Achsen im Sitzen: x zur Seite, y vom Knie zur Hüfte (wie am Saum), z quer dazu, oben etwas nach vorn gezogen
  const xx = (hipX + oberschenkel * 1.36) / S.mx;
  const zz = (oberschenkel * 1.4) / S.mz;
  const [X, Z] = [cy, -sy];
  for (let i = 0; i < 9; i += 3) {
    const x = i === 0 ? X : i === 3 ? 0 : Z;
    const y = B[r + i + 1];
    // (z = x × y)
    const z = i === 0 ? -Z * B[r + 4] : i === 3 ? Z * B[r + 1] - X * B[r + 7] : X * B[r + 4];
    const m = (B[J.osL * 12 + 9 + i / 3] + B[J.osR * 12 + 9 + i / 3]) / 2 - y * 0.02 * s;
    B[o + i] += (x * xx - B[o + i]) * sitz;
    B[o + i + 1] += (y - B[o + i + 1]) * sitz;
    B[o + i + 2] += (z * zz - (y * 0.055 * s) / S.mz - B[o + i + 2]) * sitz;
    B[o + 9 + i / 3] += (m - B[o + 9 + i / 3]) * sitz;
  }
}

/** So weit (m, Erwachsener) reicht eine Tasche unter die Hand (figur.js zubehoer). */
const TASCHE_TIEF = { hand: 0.295, tuete: 0.375 };
/** Was an der Figur hängt: Rock, Tasche, Stock, Schirm. Nach gelenke() aufrufen. */
export function anhang(K, h, B, x = 0, y = 0, z = 0, yaw = 0) {
  const { look } = K;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  if (!K.saum) saum(K, B, cy, sy);
  else {
    // Rocksaum: ein Ring quer zu den Oberschenkeln (im Mittel beider). Beim Gehen folgt er den Knien und wird zwischen
    // gespreizten Beinen länger, im Sitzen steht er senkrecht und schließt sich um die Oberschenkel
    const p = J.becken * 12 + 9;
    const l = J.osL * 12;
    const r = J.osR * 12;
    const lang = K.saum.lang;
    // Mittel der Beinachsen (vom Knie zur Hüfte): v nach vorn, u nach oben, w zur Seite
    const u = (B[l + 4] + B[r + 4]) / 2;
    const sitz = weich((0.78 - u) / 0.28);
    const v = ((sy * (B[l + 1] + B[r + 1]) + cy * (B[l + 7] + B[r + 7])) / 2) * (0.6 + 0.4 * sitz);
    const w = (cy * (B[l + 1] + B[r + 1]) - sy * (B[l + 7] + B[r + 7])) / 2;
    const n = Math.sqrt(v * v + u * u) || 1;
    const spreiz = Math.abs(sy * (B[l + 1] - B[r + 1]) + cy * (B[l + 7] - B[r + 7])) * lang;
    // (im Sitzen so breit und hoch, dass beide Beine hineinpassen, vorn über die Knie gezogen, unten vor den Waden zu Ende)
    const dick = K.oberschenkel + (K.knie - K.oberschenkel) * Math.min(1, lang / K.L1);
    const xx = 1 + ((K.hipX + dick * 1.64) / K.saum.rx - 1) * sitz;
    const zz = (1 + (spreiz * 0.5) / K.saum.rz) * (1 - sitz) + ((dick * 1.5) / K.saum.rz) * sitz;
    const kipp = ((lang > K.L1 * 0.7 ? 0.05 : 0.02) * K.s * sitz) / K.saum.rz;
    const o = J.rock * 12;
    const uy = u / n;
    const vz = v / n;
    // Achsen: x zur Seite, y längs der Beine, z quer dazu
    B[o] = cy * xx;
    B[o + 3] = 0;
    B[o + 6] = -sy * xx;
    B[o + 1] = sy * vz;
    B[o + 4] = uy;
    B[o + 7] = cy * vz;
    B[o + 2] = sy * uy * zz - B[o + 1] * kipp;
    B[o + 5] = -vz * zz - uy * kipp;
    B[o + 8] = cy * uy * zz - B[o + 7] * kipp;
    B[o + 9] = B[p] - (cy * w + sy * v) * lang;
    B[o + 10] = B[p + 1] - u * lang;
    B[o + 11] = B[p + 2] + (sy * w - cy * v) * lang;
    schoss(K, B, sitz, cy, sy);
  }
  // Die Tasche hängt links, der Becher steckt rechts in der Hand
  if (look.tasche) {
    const becher = look.tasche === 'becher';
    const o = anHand(K, B, J.tasche, becher ? -1 : 1, yaw, h[H.schwung], 0, becher ? -0.045 : -K.hand * 0.5);
    if (h[H.abgestellt] && !becher) {
      dreh(B, o, 0, yaw + 0.25, 0);
      const [lx, lz] = [K.hipX + 0.2 * K.s, h[H.fL + 2] * beinMass(K) - 0.12];
      B[o + 9] = x + cy * lx + sy * lz;
      B[o + 10] = y + (TASCHE_TIEF[look.tasche] ?? 0.3) * K.s;
      B[o + 11] = z - sy * lx + cy * lz;
    }
  }
  if (look.stock) {
    const q = K.bein / 0.6836;
    const lx = h[H.stock] * q;
    const lz = h[H.stock + 2] * q;
    ORT2[0] = x + cy * lx + sy * lz;
    ORT2[1] = y + h[H.stock + 1] * q;
    ORT2[2] = z - sy * lx + cy * lz;
    spanne(B, J.stock, handOrt(K, B, 1, ORT), ORT2, sy, cy);
  }
  // (hängt das Handy, kippt es unten etwas nach außen, weg von Mantel und Bein)
  if (look.telefon) {
    const a = anHand(K, B, J.telefon, -1, yaw + h[H.ky], h[H.telefon], 0.2 * Math.max(0, h[H.telefon] - 1.25));
    if (h[H.eingesteckt]) for (let i = 0; i < 9; i++) B[a + i] *= 1 - h[H.eingesteckt];
  }
  if (look.ballon) anHand(K, B, J.ballon, 1, yaw, h[H.schwung] * 0.5, h[H.schwung] * 0.4);
  if (look.schirm) {
    // der Stiel zeigt von der Hand zur Mitte des Dachs, es sitzt an seinem Ende
    const v = handOrt(K, B, -1, ORT);
    const [vx, vy, vz] = [v[0] - x, v[1] - y, v[2] - z];
    const dx = h[H.dach] - (cy * vx - sy * vz);
    const dy = h[H.dach + 1] - vy;
    const dz = h[H.dach + 2] - (sy * vx + cy * vz);
    const da = h[H.schirm];
    const breit = da * h[H.breit];
    const lang = da * h[H.lang];
    const a = anHand(K, B, J.schirm, -1, yaw, Math.atan2(dz, dy), -Math.asin(dx / Math.sqrt(dx * dx + dy * dy + dz * dz)));
    const d = J.dach * 12;
    for (let i = 0; i < 3; i++) {
      const [p, q] = [a + i * 3, d + i * 3];
      B[d + 9 + i] = B[a + 9 + i] + B[p + 1] * SCHIRM.stiel * K.s * da;
      B[q] = B[p] * breit;
      B[q + 1] = B[p + 1] * lang;
      B[q + 2] = B[p + 2] * breit;
      B[p] *= da;
      B[p + 1] *= da;
      B[p + 2] *= da;
    }
  }
  return B;
}
const ORT = [0, 0, 0];
const ORT2 = [0, 0, 0];

const KRAGEN = [0, 0, 0];
const HAND = [0, 0, 0];
/** Punkt am Halsband, an dem die Leine greift: seitlich hinten, zum Menschen hin (Hals-Gelenk; der Hund geht links vor ihm). */
export const GRIFF = [-0.087, 0.06, -0.034];
/**
 * Gelenke des Hunds bei (x, y, z), Blick yaw. p Stelle im Doppelschritt seines Menschen (0 … 1), weg dessen Länge (m): Der Hund
 * trabt dazu drei- oder viermal über Kreuz, so weit, dass seine Pfoten am Boden nicht rutschen. gang wie sehr er trabt, sitz
 * wie weit er sitzt (0 … 1), t und seed für Rute und Kopf.
 */
export function hundGelenke(B, rasse, x, y, z, yaw, { p = 0, weg = DOPPELSCHRITT, gang = 0, sitz = 0, t = 0, seed = 1, wedeln = 0.5 } = {}) {
  const S = STAENDE[rasse] ?? (STAENDE[rasse] = hundStand(rasse));
  const { H: M, rumpf } = S;
  const lang = S.beine[0][1];
  const takt = lang < 0.12 ? 4 : 3;
  const weit = Math.min(0.72, weg / (4 * takt * lang)) * gang; // so weit (Beinlängen) geht eine Pfote vor und zurück
  const w = TAU * p * takt;
  // Sitzen: hinten am Boden, vorn auf gestreckten Beinen
  const hinten = 0.082 * M.d;
  const neig = Math.asin(Math.min(0.6, Math.max(0, (lang + 0.03 - hinten) / (0.38 * M.l)))) * sitz;
  const o = J.hund * 12;
  dreh(B, o, -neig + 0.02 * gang * Math.sin(2 * w), yaw, 0.03 * gang * Math.sin(w));
  const my = rumpf[1] + (hinten + Math.sin(neig) * 0.22 * M.l - rumpf[1]) * sitz + 0.012 * gang * Math.cos(2 * w);
  B[o + 9] = x;
  B[o + 10] = y + my;
  B[o + 11] = z;
  const rel = (g, q) => an(B, J.hund, g, q[0] - rumpf[0], q[1] - rumpf[1], q[2] - rumpf[2]);
  rel(J.hundKopf, S.hals);
  const blick = (wechsel(t, 3.1, 0.35, seed + 41) - 0.5) * (gang > 0.5 ? 0.5 : 1.5);
  dreh(B, J.hundKopf * 12, 0.04 + 0.06 * gang * Math.sin(2 * w + 0.6) + 0.3 * (wechsel(t, 4.3, 0.4, seed + 43) - 0.45), yaw + blick, 0.12 * (wechsel(t, 5.7, 0.4, seed + 47) - 0.5));
  for (let i = 0; i < 4; i++) {
    const g = J.hb1 + i;
    rel(g, S.beine[i]);
    // Die Pfote steht flach am Boden, während der Hund über sie hinweggeht (den halben Schritt), und schwingt wieder vor. Das
    // Bein reicht von der Hüfte bis zu ihr
    const f = (p * takt + (i === 0 || i === 3 ? 0 : 0.5)) % 1;
    const u = Math.max(0, 2 * f - 1);
    const vor = weit * (1 - 4 * f + 4 * weich(u));
    const b = g * 12;
    dreh(B, b, 0, yaw, 0);
    B[b + 1] = -Math.sin(yaw) * vor;
    B[b + 4] = (B[b + 10] - y) / lang - 0.22 * gang * Math.sin(Math.PI * u);
    B[b + 7] = -Math.cos(yaw) * vor;
    if (i < 2 || sitz <= 0) continue;
    // im Sitzen liegen die Hinterbeine nach vorn, flacher als im Stehen, und die Pfoten auf dem Boden. Kurze Beine (Dackel)
    // schauen so weit heraus wie lange
    const laenger = Math.max(1, 0.165 / lang);
    dreh(LIEGT, 0, -Math.acos(Math.min(0.9, Math.max(0, (B[b + 10] - y - 0.036 * Math.sqrt(M.d)) / (lang * laenger)))), yaw, 0);
    for (let k = 0; k < 9; k++) B[b + k] += (LIEGT[k] * (k % 3 === 0 ? 1 : k % 3 === 1 ? laenger : 0.64) - B[b + k]) * sitz;
  }
  rel(J.schwanz, S.rute);
  dreh(B, J.schwanz * 12, 0.15 * Math.sin(t * 3 + seed), yaw + wedeln * Math.sin(t * 13 + seed), wedeln * 0.4 * Math.sin(t * 13 + seed));
  return B;
}
const STAENDE = {};
const LIEGT = new Float64Array(12);
/** Leine von der linken Hand zum Halsband (nach gelenke und hundGelenke). */
export function leine(K, B) {
  an(B, J.hundKopf, J.leine, GRIFF[0], GRIFF[1], GRIFF[2]);
  const o = J.leine * 12 + 9;
  for (let i = 0; i < 3; i++) KRAGEN[i] = B[o + i];
  handOrt(K, B, 1, HAND);
  spanne(B, J.leine, HAND, KRAGEN);
}

// --- Zufall ohne Gedächtnis ------------------------------------------------------------------------------------------
/** Fester Zufall 0 … 1 zu zwei ganzen Zahlen. */
export function wuerfel(i, seed) {
  let a = Math.imul((i | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((seed | 0) + 0x7f4a7c15, 0xc2b2ae35);
  a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d);
  a = Math.imul(a ^ (a >>> 12), 0x297a2d39);
  return ((a ^ (a >>> 15)) >>> 0) / 4294967296;
}
const weich = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** Alle T Sekunden ein neuer Wert 0 … 1, dazwischen weich hinüber (in dauer Sekunden). */
export function wechsel(t, T, dauer, seed) {
  const u = t / T + wuerfel(7, seed);
  const i = Math.floor(u);
  const a = wuerfel(i - 1, seed);
  const b = wuerfel(i, seed);
  return a + (b - a) * weich(((u - i) * T) / dauer);
}

// --- Bewegungen ------------------------------------------------------------------------------------------------------
/** Aufrecht, Arme hängen. */
export function ruhe(h) {
  h.fill(0);
  h[H.telefon] = 2.75; // (in der hängenden Hand zeigt es nach unten, sonst stäche es aus dem Handrücken)
  h[H.hL] = 0.26;
  h[H.hL + 1] = -0.93;
  h[H.hL + 2] = 0.05;
  h[H.eL] = 0.3;
  h[H.eL + 2] = -1;
  h[H.hR] = -0.26;
  h[H.hR + 1] = -0.93;
  h[H.hR + 2] = 0.05;
  h[H.eR] = -0.3;
  h[H.eR + 2] = -1;
  h[H.fL] = STEHT[0];
  h[H.fL + 4] = STEHT[1];
  h[H.fR] = -STEHT[0];
  h[H.fR + 4] = -STEHT[1];
  h[H.py] = -0.004;
  h[H.stock] = 0.27;
  h[H.stock + 2] = 0.14;
  return h;
}

/** Stehen: atmen, das Gewicht verlagern, sich umsehen. seed: jeder zu seiner Zeit. */
export function stehen(h, t, seed = 1, o = {}) {
  ruhe(h);
  const g = wechsel(t, 7.5, 1.1, seed) * 2 - 1; // Gewicht: −1 rechts … +1 links
  const last = g * (1 - 0.25 * Math.abs(g));
  const atem = Math.sin(t * 1.55 + seed * 1.7);
  h[H.px] = 0.026 * last;
  h[H.py] = -0.007 - 0.004 * Math.abs(last);
  h[H.bz] = 0.055 * last;
  h[H.by] = 0.05 * last;
  h[H.rz] = -0.03 * last;
  h[H.rx] = 0.012 + 0.008 * atem;
  h[H.ry] = 0.07 * (wechsel(t, 5.3, 1.2, seed + 11) - 0.5) + 0.03 * last;
  h[H.hL + 2] += 0.012 * atem + 0.03 * last;
  h[H.hR + 2] += 0.012 * atem - 0.03 * last;
  umsehen(h, t, seed, o.neugier ?? 1);
  return h;
}

/** Kopf: Blicke zur Seite, nach oben und unten, mit Pausen. */
export function umsehen(h, t, seed, wie = 1) {
  const a = wechsel(t, 3.7, 0.45, seed + 3) - 0.5;
  const b = wechsel(t, 4.9, 0.5, seed + 5) - 0.5;
  h[H.ky] += 1.25 * a * Math.abs(a) * 2 * wie;
  h[H.kx] += 0.02 + 0.22 * b * wie;
  h[H.kz] += 0.09 * (wechsel(t, 5.9, 0.7, seed + 9) - 0.5) * wie;
}

export const STAND = 0.6; // Anteil des Doppelschritts, den ein Fuß am Boden ist
export const LAUF = 0.36; // … und beim Rennen
export const DOPPELSCHRITT = 1.05; // Weg in einem Doppelschritt (m, Beine eines Erwachsenen)
// So lange nach dem Aufsetzen (Anteil des Doppelschritts) ist der Körper genau über dem Fuß, im Gehen und im Rennen
export const MITTE = 0.25;
export const LAUF_MITTE = 0.16;
const ABROLLEN = 0.82; // so weit hebt sich die Ferse, bevor der Fuß abhebt (rad)
const AUFROLLEN = 0.34; // so steil steht er, wenn die Ferse aufsetzt

/**
 * Wo ein Fuß im Gehen oder Rennen (stand, mitte: siehe oben) gerade ist, wenn jemand c Doppelschritte weit gegangen ist; sx: 1
 * links, −1 rechts, ende: So viele macht er, davor und danach stehen beide Füße nebeneinander (Infinity: er geht schon immer und
 * bleibt nie stehen). Setzt in T: von, bis (Er steht, wo der Körper nach von Doppelschritten ist, und schwingt nach bis), u (0:
 * er steht, … 1: er setzt auf), f (Stelle im Doppelschritt: 0 aufgesetzt, stand abgehoben … 1), ab, auf (1: Er rollt ab, bevor
 * er sich hebt, und setzt mit der Ferse auf; 0: Der erste Schritt beginnt flach, der letzte endet flach).
 */
export function tritt(T, c, sx, ende, stand = STAND, mitte = MITTE) {
  const m = sx > 0 ? 0 : 0.5;
  const k = Math.floor(c - m + mitte);
  T.f = c - m + mitte - k;
  T.von = k + m;
  T.bis = T.von + 1;
  T.ab = T.auf = 1;
  let ab = T.von + stand - mitte;
  let auf = T.bis - mitte;
  if (ende < Infinity) {
    if (T.f >= stand) {
      if (T.von < 0) T.von = ab = T.ab = 0;
      if (T.bis > ende) {
        T.bis = auf = ende;
        T.auf = 0;
      }
    } else {
      if (T.von <= 0) T.auf = 0;
      if (T.bis > ende + 0.5) T.ab = 0;
    }
    T.von = Math.min(T.von, ende);
  }
  T.u = T.f < stand ? 0 : Math.min(1, (c - ab) / Math.max(1e-6, auf - ab));
  return T;
}

/**
 * Setzt einen Fuß (Plätze ab i in h). x, z: wo der Knöchel stünde, wäre der Fuß flach am Boden (h: von der Hüfte aus), raus:
 * so weit ist er nach außen gedreht. Neigt er sich um w, bleibt die Schuhspitze (oder, w < 0, die Ferse) genau dort, wo sie
 * steht: Die Sohle ist flach und biegt sich nicht. luft: so hoch (m) ist sie über dem Boden.
 */
function sohle(h, i, K, x, z, raus, w, luft) {
  const q = K ? beinMass(K) : 1;
  const ankel = (K ? K.ANK : 0.064) / q;
  const spitze = (K ? K.spitze : 0.127) / q;
  const ferse = (K ? K.ferse : 0.059) / q;
  const c = Math.cos(w);
  const s = Math.sin(w);
  const r = (s * (spitze + ferse)) / 2;
  h[i + 1] = c * ankel + (s * (spitze - ferse)) / 2 + Math.sqrt(r * r + luft * luft * 0.09) - ankel + luft;
  const vor = s * ankel + (1 - c) * (s > 0 ? spitze : -ferse);
  h[i] = x + Math.sin(raus) * vor;
  h[i + 2] = z + Math.cos(raus) * vor;
  h[i + 3] = w;
  h[i + 4] = raus;
}

/** Ein Fuß im Schritt T (tritt), x, z und raus wie bei sohle, a: Weite des Schritts (1 = DOPPELSCHRITT). */
export function fuss(h, i, K, T, x, z, raus, a) {
  const { f, u } = T;
  const w0 = ABROLLEN * a * T.ab;
  const w1 = -AUFROLLEN * a * T.auf;
  if (f >= STAND) sohle(h, i, K, x, z, raus, w0 + (w1 - w0) * weich(u / 0.72), 0.045 * Math.min(1, a * 1.3) * (1 - Math.abs(2 * u - 1) ** 3));
  // erst klappt der Fuß auf der Ferse herunter, dann steht er flach, dann hebt sich die Ferse
  else if (f < 0.1) sohle(h, i, K, x, z, raus, w1 * (1 - f / 0.1), 0);
  else sohle(h, i, K, x, z, raus, w0 * Math.max(0, (f - 0.3) / (STAND - 0.3)) ** 2, 0);
}
const TRITT = { f: 0, u: 0, von: 0, bis: 0, ab: 1, auf: 1 };
/** Beide Füße auf gerader Strecke: p wie bei gehen und rennen, art: fuss oder laufFuss, spur und raus: wo und wie sie aufsetzen. */
function geradeaus(h, p, a, K, art, stand, mitte, spur, raus) {
  for (const sx of SEITEN) {
    const c = p - mitte;
    const T = tritt(TRITT, c, sx, Infinity, stand, mitte);
    art(h, sx > 0 ? H.fL : H.fR, K, T, sx * spur, DOPPELSCHRITT * a * (T.von + weich(T.u) - c), sx * raus, a);
  }
}
const SEITEN = [1, -1];

// Im Gehen stehen die Füße enger als die Hüften (m) und weniger weit nach außen gedreht (rad) als im Stehen (ruhe)
export const SPUR = -0.022;
export const AUSSEN = 0.1;
export const STEHT = [0.012, 0.24];
/**
 * Gehen: p = Stelle im Doppelschritt (0 … 1, links setzt bei 0 auf). o: a Weite des Schritts, arme Schwung der Arme,
 * wipp Federn, vor Vorlage, K Maße der Figur (ohne: ein Erwachsener). Die Füße gehen hier geradeaus: Wer auf einem Weg geht,
 * dem setzt leben.js sie dorthin, wo sie stehen.
 */
export function gehen(h, p, o = {}) {
  ruhe(h);
  const a = o.a ?? 1;
  const q = (p % 1 + 1) % 1;
  geradeaus(h, q, a, o.K, fuss, STAND, MITTE, SPUR, AUSSEN);
  const w = TAU * q;
  const c = Math.cos(w);
  h[H.px] = 0.02 * Math.cos(w - TAU * 0.3);
  h[H.py] = -0.03 * a - 0.017 * a * (o.wipp ?? 1) * Math.cos(2 * w - TAU * 0.1);
  h[H.by] = -0.11 * a * c;
  h[H.bz] = 0.035 * Math.cos(w - TAU * 0.3);
  h[H.bx] = 0.02;
  h[H.rx] = o.vor ?? 0.045;
  h[H.ry] = 0.1 * a * c;
  h[H.rz] = -0.02 * Math.cos(w - TAU * 0.3);
  h[H.kx] = 0.015 - 0.012 * Math.cos(2 * w);
  const A = 0.46 * a * (o.arme ?? 1);
  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const v = -sx * c * A + 0.06; // gegen das Bein derselben Seite
    const r = 0.972 - 0.085 * Math.max(0, v + 0.05);
    const k = i ? H.hR : H.hL;
    h[k] = sx * (0.1 - 0.05 * Math.max(0, v));
    h[k + 1] = -Math.cos(v) * r;
    h[k + 2] = Math.sin(v) * r;
  }
  if (o.K?.look?.telefon) h[H.hR] -= 0.15; // (das Handy in der Hand schwingt am Mantel vorbei)
  h[H.schwung] = -0.16 * a * Math.cos(w - 0.5);
  stockSchritt(h, q, a);
  return h;
}

/** Der Stock setzt mit dem rechten Fuß auf und bleibt stehen, solange der Fuß steht. */
function stockSchritt(h, q, a) {
  const p = (q + 0.5) % 1;
  const S = DOPPELSCHRITT * a;
  const v = 0.34 * a;
  h[H.stock] = 0.24;
  if (p < STAND) {
    h[H.stock + 1] = 0;
    h[H.stock + 2] = v - S * p;
  } else {
    const u = (p - STAND) / (1 - STAND);
    h[H.stock + 1] = 0.07 * Math.sin(Math.PI * u);
    h[H.stock + 2] = v - S * STAND + S * STAND * weich(u);
  }
}

/** Ein Fuß beim Rennen (wie fuss): aufsetzen unter dem Körper, abstoßen, die Ferse schwingt hoch. */
export function laufFuss(h, i, K, T, x, z, raus, a) {
  const { f, u } = T;
  const w0 = 0.95 * 0.7 ** 1.5;
  if (f < LAUF) sohle(h, i, K, x, z, raus, 0.95 * Math.max(0, f / LAUF - 0.3) ** 1.5, 0);
  else sohle(h, i, K, x, z, raus, w0 + (1.05 - w0) * weich(u / 0.35) - 1.05 * weich((u - 0.3) / 0.6), (0.2 * Math.min(1.5, a) * Math.sin(Math.PI * Math.min(1, u * 1.12)) ** 1.2 * (1 - 0.35 * u)) / 1.5);
}
/** Rennen (Kinder): p = Stelle im Doppelschritt (links setzt bei 0 auf), a: Weite des Schritts (1 = DOPPELSCHRITT), K wie bei gehen. */
export function rennen(h, p, a = 1.5, K = undefined) {
  ruhe(h);
  const q = (p % 1 + 1) % 1;
  geradeaus(h, q, a, K, laufFuss, LAUF, LAUF_MITTE, SPUR, 0.04);
  const w = TAU * q;
  const c = Math.cos(w - 0.35);
  h[H.py] = -0.062 - 0.028 * Math.cos(2 * TAU * (q - LAUF / 2));
  h[H.by] = -0.16 * c;
  h[H.bx] = 0.1;
  h[H.rx] = 0.17;
  h[H.ry] = 0.2 * c;
  h[H.kx] = 0.02;
  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const v = -sx * c; // gegen das Bein derselben Seite
    hand(h, sx, 0.12 - 0.16 * Math.max(0, v), -0.5 + 0.2 * v, 0.2 + 0.4 * v, 0.55, -0.35, -1);
  }
  return h;
}

/** Setzt das Ziel einer Hand (sx = 1 links, −1 rechts) und wohin ihr Ellbogen zeigt, im Anteil w. */
export function hand(h, sx, x, y, z, ex, ey, ez, w = 1) {
  const k = sx > 0 ? H.hL : H.hR;
  const e = sx > 0 ? H.eL : H.eR;
  // (von unten nach oben im Bogen außen herum, nicht durch die Schulter: Dort sprang der Ellenbogen auf die andere Seite)
  const bogen = 2 * w * (1 - w) * Math.max(0, -h[k + 1] * y);
  h[k] += (sx * x - h[k]) * w + sx * bogen;
  h[k + 1] += (y - h[k + 1]) * w;
  h[k + 2] += (z - h[k + 2]) * w + 0.6 * bogen;
  h[e] += (sx * ex - h[e]) * w;
  h[e + 1] += (ey - h[e + 1]) * w;
  h[e + 2] += (ez - h[e + 2]) * w;
}

/**
 * Regenschirm in der rechten Hand. Ist er offen (auf 1), steht die Mitte seines Dachs bei (x, y, z): m neben, über und vor dem
 * Boden unter der Figur, in ihrer Grundgröße. An einer Engstelle (eng 0 … 1) hält sie ihn vor sich und halb zu, unter einer
 * Markise (zu 0 … 1) klappt sie ihn zusammen und hält ihn neben sich. schwenkt: Sie hat vor sich Platz, ihn dabei nach vorn
 * hinunterzuschwenken, und trägt ihn wie einen Stock.
 */
export function schirmen(h, K, auf, { x, y, z, schwenkt = false }, eng = 0, zu = 0) {
  // Kommt der Regen, greift sie erst danach, hat ihn dann zusammengeklappt in der Hand und spannt ihn zuletzt auf
  h[H.schirm] = weich((auf - 0.1) / 0.12);
  if (auf <= 0) return;
  zu = Math.max(zu, (1 - auf) / 0.8);
  const klapp = weich((zu - 0.05) / 0.5);
  // (halb offen reicht sein Rand gerade bis an die Köpfe: Dann hält sie ihn höher)
  x += (-0.04 - x) * eng;
  y += 0.05 * eng + 0.6 * eng * (1 - eng) + 0.6 * klapp * (1 - klapp);
  z += (0.3 - z) * eng;
  h[H.breit] = (1 - 0.5 * eng) * (1 - 0.86 * klapp);
  h[H.lang] = 1 + 1.7 * weich((klapp - 0.6) / 0.4);
  // die Hand etwas neben der Mitte: So geht der Stiel am Gesicht vorbei. Zusammengeklappt hängt das Dach tief herunter, dann
  // steht der ganze Schirm senkrecht neben dem Kopf
  const l = SCHIRM.stiel * K.s;
  const seit = weich((klapp - 0.25) / 0.5);
  let hx = 0.6 * x - 0.1;
  let hz = 0.28 * z + 0.21;
  x += (-0.31 * K.s - x) * seit;
  z += (0.34 * K.s - z) * seit;
  hx += (x - hx) * seit;
  hz += (z - hz) * seit;
  let runter = weich((zu - 0.5) / 0.5);
  if (!schwenkt) y -= 0.3 * K.s * runter;
  let hy = y - Math.sqrt(l * l - (x - hx) ** 2 - (z - hz) ** 2);
  if (!schwenkt) runter = 0;
  else if (runter > 0) {
    // oben, vorn, unten: Der Stiel dreht sich um die Hand, und die sinkt
    const w = 2.35 * runter;
    const quer = (x - hx) * (1 - runter);
    hx += (-0.3 * K.s - hx) * runter;
    hy += (0.84 * K.s - hy) * runter;
    hz += (0.16 - hz) * runter;
    x = hx + quer;
    y = hy + l * Math.cos(w);
    z = hz + l * Math.sin(w);
  }
  h[H.dach] = x;
  h[H.dach + 1] = y;
  h[H.dach + 2] = z;
  hand(h, -1, (-hx - K.schulterX) / K.arm, (hy - K.yS) / K.arm, hz / K.arm, 0.8 - 0.4 * runter, -0.8 + 0.5 * runter, -0.1 - 0.8 * runter, weich(auf / 0.2));
}

/** Winken: Der Arm geht hoch (w = 0 … 1), der Unterarm schwingt. */
export function winken(h, t, sx, w, seed = 1) {
  if (w <= 0) return h;
  const s = Math.sin(t * 9.2 + seed);
  hand(h, sx, 0.4 + 0.2 * s, 0.74 - 0.05 * s, 0.24, 0.9, -0.75, -0.1, w);
  h[H.rz] += sx * 0.05 * w;
  h[H.kz] += sx * -0.06 * w;
  return h;
}

/** Jubeln: beide Arme hoch (beide = false: nur der rechte), federn in den Knien. */
export function jubeln(h, t, w, seed = 1, beide = true) {
  if (w <= 0) return h;
  const s = Math.sin(t * 7.4 + seed);
  const c = Math.sin(t * 7.4 + seed + 0.8);
  if (beide) hand(h, 1, 0.34 + 0.09 * s, 0.86 + 0.05 * c, 0.1, 1, -0.5, 0.1, w);
  hand(h, -1, 0.34 - 0.09 * s, 0.86 + 0.05 * c, 0.1, 1, -0.5, 0.1, w);
  h[H.py] -= (0.02 + 0.02 * c) * w;
  h[H.kx] -= 0.1 * w;
  return h;
}

/** Klatschen vor der Brust. */
export function klatschen(h, t, w, seed = 1) {
  if (w <= 0) return h;
  const auf = 0.5 + 0.5 * Math.sin(t * 13.5 + seed);
  // (die Hände treffen sich in der Mitte: So weit innen liegt sie von der Schulter aus)
  hand(h, 1, -0.34 + 0.2 * auf, -0.3 + 0.03 * auf, 0.52, 0.9, -0.6, -0.2, w);
  hand(h, -1, -0.34 + 0.2 * auf, -0.36, 0.5, 0.9, -0.6, -0.2, w);
  h[H.kx] += 0.03 * auf * w;
  return h;
}

/** Reden: laut (0 … 1) sagt, wer gerade spricht. Die Hände erzählen mit (beide = false: nur die rechte), der andere nickt. */
export function reden(h, t, laut, seed = 1, beide = true) {
  const a = 0.5 + 0.5 * Math.sin(t * 3.1 + seed);
  const b = 0.5 + 0.5 * Math.sin(t * 2.3 + seed * 2.1 + 1);
  const gr = laut * (0.45 + 0.55 * wechsel(t, 2.6, 0.5, seed + 21));
  const sx = beide && seed % 2 ? 1 : -1;
  hand(h, sx, 0.12 + 0.2 * a, -0.42 + 0.2 * b, 0.52 + 0.12 * a, 0.7, -0.7, -0.4, gr);
  if (beide) hand(h, -sx, 0.05 + 0.12 * b, -0.5 + 0.1 * a, 0.46, 0.6, -0.7, -0.5, gr * wechsel(t, 4.4, 0.7, seed + 23));
  h[H.kx] += 0.05 * laut * Math.sin(t * 5.2 + seed) + (1 - laut) * 0.07 * Math.max(0, Math.sin(t * 6.1 + seed)) * (wechsel(t, 2.9, 0.4, seed + 25) > 0.5 ? 1 : 0);
  h[H.rx] += 0.03 * laut;
  return h;
}

/** Filmen: das Telefon vor dem Gesicht, mit beiden Händen (beide = false: nur mit der rechten). */
export function filmen(h, t, w, seed = 1, beide = true) {
  const s = 0.012 * Math.sin(t * 1.3 + seed);
  hand(h, -1, -0.2, 0.2 + s, 0.62, 0.8, -0.8, 0, w);
  if (beide) hand(h, 1, -0.22, 0.13 + s, 0.6, 0.8, -0.8, 0, w);
  h[H.telefon] -= h[H.telefon] * w;
  return h;
}

/** So hoch (m) hält jemand mit den Maßen K ein Schild an seiner Unterkante, und so weit vor der Körpermitte. */
export const schildOrt = (K) => [K.yS + 0.9 * K.arm, 0.16 * K.arm];
/**
 * Ein Schild über den Kopf halten. Die Tafel steht fest (schildOrt), der Körper federt darunter: Er verschiebt sich nur, dreht
 * sich nicht, und die Hände gehen den Weg der Schultern zurück. So bleiben sie genau an der Unterkante.
 */
export function schildhalten(h, K, t, seed = 1) {
  ruhe(h);
  const q = beinMass(K);
  h[H.px] = 0.02 * (wechsel(t, 4.5, 1, seed) * 2 - 1);
  h[H.py] = -0.02 + 0.014 * Math.sin(t * 5.2 + seed);
  h[H.fL] = 0.03;
  h[H.fR] = -0.03;
  const [y, z] = schildOrt(K);
  // (die Arme so weit außen, die Ellbogen so weit hinten und der Kopf nur so weit gedreht, dass nichts vor dem breiten Gesicht steht)
  for (const sx of [1, -1]) hand(h, sx, 0.39 - (sx * h[H.px] * q) / K.arm, (y - K.yS - h[H.py] * q) / K.arm, z / K.arm, 1, 0, -2);
  umsehen(h, t, seed, 0.25);
  return h;
}

/** Aufs Telefon schauen, eine Hand vor der Brust. */
export function telefon(h, t, w, seed = 1) {
  hand(h, -1, -0.1, -0.3 + 0.01 * Math.sin(t * 2 + seed), 0.5, 0.5, -0.9, -0.3, w);
  h[H.kx] += (0.4 - h[H.kx]) * w;
  h[H.ky] += (-0.12 - h[H.ky]) * w;
  h[H.telefon] += (-0.75 - h[H.telefon]) * w;
  return h;
}

/** Trinken: der Becher vor der Brust, ab und zu ein Schluck. */
export function trinken(h, t, seed = 1) {
  const s = wechsel(t, 6.5, 0.9, seed + 51);
  const w = weich((s - 0.62) / 0.25);
  hand(h, -1, -0.26 - 0.08 * w, -0.36 + 0.36 * w, 0.44 - 0.02 * w, 0.8, -0.75, -0.2);
  h[H.schwung] = -0.75 * w;
  h[H.kx] += -0.1 * w;
  return h;
}

/** Hand sx an die Gitarre (figur.js GITARRE): l m zum Hals hin, q m quer zu den Saiten, vor m vor ihrer Mitte. ex, ey, ez: der Ellbogen. */
function anGitarre(h, K, sx, l, q, vor, ex, ey, ez) {
  const { x, y, z, dx, dy } = GITARRE;
  const { s, arm } = K;
  hand(h, sx, (sx * (x + dx * l - dy * q) * s - K.schulterX) / arm, ((y + dy * l + dx * q) * s - K.yS + K.yTaille) / arm, (K.R.taille[1] + (z + vor) * s) / arm, ex, ey, ez);
}
/** Gitarre spielen: rechts über dem Schallloch schlagen, links um den Hals greifen, der Kopf geht mit. */
export function spielen(h, K, t, seed = 1) {
  const s = Math.sin(t * 7.2 + seed);
  anGitarre(h, K, -1, 0.05, 0.04 * s, 0.11, 0.9, 0.1, -0.3);
  // (die linke rückt immer wieder ein paar Bünde weiter)
  anGitarre(h, K, 1, 0.46 + 0.09 * wechsel(t, 2.4, 0.3, seed + 91), -0.01, 0.03, 0.7, -0.8, -0.2);
  h[H.kx] += 0.1 + 0.07 * Math.sin(t * 3.6 + seed);
  h[H.kz] += 0.05 * Math.sin(t * 1.8 + seed);
  h[H.px] += 0.012 * Math.sin(t * 1.8);
  h[H.py] -= 0.006 * (1 + s);
  return h;
}

/** So weit vor der Mitte des Sitzes liegen die Knie (m): 5 cm vor dem vordersten Brett der Bank (parts.js bench), 5 cm vor dem Stuhl im Café. */
const KNIE = { bank: 0.3, stuhl: 0.26 };
/**
 * Sitzen auf einer Fläche in der Höhe sitz (m über dem Boden), weich, wie sie sind, sinken sie ein Stück ein. Die Beine sind
 * kürzer, als eine Bank hoch ist: Die Knie liegen etwas tiefer als die Hüfte, dann stehen die Füße am Boden. Kinder reichen
 * nicht hinunter, sie lassen die Beine baumeln. Sie sitzen vorn auf der Kante: Weiter hinten lägen die Knie noch über dem Sitz,
 * und sein vorderstes Brett schnitte durch die Schienbeine. tisch: so weit vor der Mitte des Sitzes beginnt eine Tischplatte (m).
 */
export function sitzen(h, K, sitz, t, seed = 1, tisch = 0) {
  ruhe(h);
  const q = K.bein / 0.6836;
  const huefte = sitz + K.oberschenkel * 0.5;
  h[H.py] = (huefte - K.hipY) / q;
  h[H.bx] = -0.08;
  h[H.rx] = -0.05 + 0.01 * Math.sin(t * 1.5 + seed);
  const fehlt = huefte - K.ANK - K.L1;
  const tief = Math.max(0, Math.min(fehlt, K.L1 * 0.74)); // so viel liegt das Knie tiefer
  const vorn = Math.sqrt(K.L1 * K.L1 - tief * tief); // so weit vor der Hüfte
  // (am Tisch rückt niemand weiter vor, als sein Bauch Platz hat)
  const platz = tisch ? tisch - K.bauchVorn : 1;
  const vor = Math.max(0, Math.min(tief, platz, (tisch ? KNIE.stuhl : KNIE.bank) - vorn));
  h[H.pz] = vor / q;
  const luft = Math.max(0, fehlt - tief);
  const baumelt = weich(luft / 0.06);
  for (const [i, sx] of [[H.fL, 1], [H.fR, -1]]) {
    // (am Boden rückt ab und zu ein Fuß vor oder zurück)
    const setzt = 0.05 * (wechsel(t, 9, 0.8, seed + (sx > 0 ? 31 : 33)) - 0.3);
    const schwingt = baumelt * Math.sin(t * 2.3 + seed + (sx > 0 ? 0 : 2.4)) * (0.45 + 0.55 * wechsel(t, 7, 1.5, seed + 35));
    h[i] = sx * 0.012;
    h[i + 1] = (luft + baumelt * 0.012 * (1 + schwingt * schwingt)) / q;
    h[i + 2] = (vorn + vor) / q + setzt * (1 - baumelt) + (0.075 * K.s * schwingt) / q;
    h[i + 3] = baumelt * (0.22 - 0.3 * schwingt);
  }
  // Die Hände liegen vorn auf den Oberschenkeln, vor dem Stoff (weiter hinten steckten sie im Saum), so tief die Arme reichen
  const weit = (vorn * 0.56) / K.arm + 0.06 + K.vorStoff;
  const oben = K.oberschenkel * 1.05 + 0.03 * K.s - tief * Math.min(1, (weit * K.arm - 0.04 * K.s) / vorn);
  const auf = Math.max((oben - (K.yS - K.hipY)) / K.arm, -Math.sqrt(Math.max(0.1, 0.95 - weit * weit)));
  hand(h, 1, -0.08, auf, weit, 0.8, -0.5, -0.6);
  hand(h, -1, -0.08, auf, weit, 0.8, -0.5, -0.6);
  if (K.look.telefon) {
    // (das Handy liegt flach über dem Schoß, die Hand etwas höher und weiter vorn: Mit der Kante nach unten steckte es im Mantel)
    h[H.hR + 1] += 0.14;
    h[H.hR + 2] += 0.12;
    h[H.telefon] = 1.25;
  }
  h[H.abgestellt] = 1;
  umsehen(h, t, seed, 1);
  return h;
}
