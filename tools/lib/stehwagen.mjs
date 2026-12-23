// Stehende Fahrzeuge für Prüfstände: Zu manchen Bausteinen gehören Wagen (info.wagen), die der Ort nicht mit ihnen, sondern
// alle gemeinsam zeichnet (src/world/kit/standwagen.js). Wer einen Baustein ansieht, nimmt sie hier dazu.
import * as THREE from 'three';
import { standForm } from '../../src/world/kit/standwagen.js';
import { SPALTEN, TEIL, paletteLesen } from '../../src/models/fernform.js';
import { CAR_TYPES } from '../../src/models/autotypen.js';
import { flaechen, gesetzt } from './ebenen.mjs';

const NAMEN = Object.keys(TEIL);
/** Was glänzt wie die Scheiben des Baukastens (ebenen.mjs blick: Glas und Lack in einer Ebene fallen immer auf). */
const GLANZ = new Set(['glas', 'glasHell', 'klarglas']);
/** So weit (m) steht im Prüfstand vor dem Grund, was der Shader je Lage in der Tiefe zum Auge rückt (fernform.js LAGE_STUFEN). */
const JE_LAGE = 0.0007;

/**
 * Dreiecke eines stehenden Wagens in seinem Rahmen (Front −z, er steht auf y = 0), wie ebenen.mjs flaechen sie liefert, dazu
 * teil (Name der Spalte) und lage. form: 'nah', 'mitte', 'fern' oder 'huelle'.
 */
export function wagenFlaechen(typ, form = 'nah', farbe = 0xc9372c) {
  const f = standForm(typ, form);
  const nah = f.isBufferGeometry;
  const [P, I] = nah ? [f.attributes.position.array, f.index.array] : [f.P, f.I];
  const spalte = (i) => Math.floor((nah ? f.attributes.uv.getX(i) : (f.U?.[i] ?? 0) / 65535) * SPALTEN);
  const lage = (i) => (nah ? f.attributes.lage.getX(i) : f.L ? THREE.DataUtils.fromHalfFloat(f.L[i * 2]) : 0);
  const farben = new Map();
  const farbeVon = (s) => {
    if (!farben.has(s)) farben.set(s, Float32Array.from({ length: 9 }, (_, k) => paletteLesen(farbe, s, 'steht').f[k % 3]));
    return farben.get(s);
  };
  const out = [];
  for (let t = 0; t < I.length; t += 3) {
    const p = [0, 1, 2].map((k) => [0, 1, 2].map((j) => P[I[t + k] * 3 + j]));
    const n = new THREE.Vector3(...p[1]).sub(new THREE.Vector3(...p[0])).cross(new THREE.Vector3(...p[2]).sub(new THREE.Vector3(...p[0])));
    if (n.length() < 1e-9) continue;
    const N = n.normalize().toArray();
    const [s, l] = [spalte(I[t]), lage(I[t])];
    out.push({ p: p.map((q) => q.map((v, k) => v + N[k] * l * JE_LAGE)), n: N, c: farbeVon(s), g: GLANZ.has(NAMEN[s]) ? 1 : 0, teil: NAMEN[s], lage: l });
  }
  return out;
}

/** Dreiecke der Wagen, die zum Baustein mit den Angaben info gehören, in seinem Rahmen. */
export const dieWagen = (info, form = 'nah') => (info.wagen ?? []).flatMap((w) => gesetzt(wagenFlaechen(w.typ, form, w.farbe ?? info.tints?.[0]), w));

/** Dreiecke des Bausteins name aus dem Baukasten kit samt seiner Wagen (fern: der Fassung für die Ferne). */
export const mitWagen = (kit, name, fern = false) => [...flaechen(kit.geo(name, fern) ?? {}), ...dieWagen(kit.info(name), fern ? 'fern' : 'nah')];

/** Außenmaße (m) eines Fahrzeugs: { L, half, H }. */
export const massVon = (typ) => (typ === 'lkw' ? { L: 16.53, half: 1.275, H: 4.04 } : CAR_TYPES[typ]);

/** So weit (m) ist es vom Punkt von in Richtung r (Länge 1) zum ersten der Dreiecke T; Infinity: Er trifft keins. */
export function strahl(T, von, r) {
  const [o, d, a, b, c, ab, ac, h, s, q] = Array.from({ length: 10 }, () => new THREE.Vector3());
  o.set(...von);
  d.set(...r);
  let erster = Infinity;
  for (const { p } of T) {
    a.set(...p[0]);
    ab.subVectors(b.set(...p[1]), a);
    ac.subVectors(c.set(...p[2]), a);
    const e = ab.dot(h.crossVectors(d, ac));
    if (Math.abs(e) < 1e-12) continue;
    const u = s.subVectors(o, a).dot(h) / e;
    const v = d.dot(q.crossVectors(s, ab)) / e;
    const t = ac.dot(q) / e;
    if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < erster) erster = t;
  }
  return erster;
}
