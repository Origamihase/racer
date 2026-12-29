// Der Bau in Raten spart Rechenzeit. An die Grafikkarte geht ein Netz aber erst im ersten Bild, das es zeichnet.
// Weit voraus im Dunst darf sich auch das auf mehrere Bilder verteilen. Es zählt ein gezeichnetes Bild, unabhängig
// von der Anzahl der Rechenschritte, Schatten und Spiegel. Nahes, Starts und Sprünge bleiben vollständig.
import { NAH } from './raten.js';

const JE_BILD = 3;

// Die Straßen aus roadkit.js haben je Belag eine eigene Geometrie aus Float32-Attributen
// und einer Indexliste. Auch bei gleicher Länge kann z. B. eine Markierung anders verlaufen.
function dieselbenWerte(a, b) {
  if (a === b) return true;
  if (!a || !b || a.itemSize !== b.itemSize || a.normalized !== b.normalized) return false;
  const x = a.array, y = b.array;
  if (x.constructor !== y.constructor || x.length !== y.length) return false;
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  return true;
}

function gleicheForm(a, b) {
  const namen = Object.keys(a.attributes);
  return namen.length === Object.keys(b.attributes).length && dieselbenWerte(a.index, b.index)
    && namen.every((k) => dieselbenWerte(a.attributes[k], b.attributes[k]));
}

export class Fernnetze {
  constructor() {
    this.neu = [];
    this.einzeln = new Map();
    this.offen = [];
    this.texturen = new WeakSet();
    this.s = Infinity;
  }

  // Bei einem neuen Ziel wechselt manchmal nur der Schlüssel der Auffahrt (#549). Die Puffer
  // der unveränderten Beläge bleiben auf der Grafikkarte. dropPiece räumt dafür den unbenutzten
  // Ersatz ab. Nur die direkten Straßenflächen vergleichen, der Brunnen hat eigene Freigaben.
  uebernimmBelag(vorher, jetzt) {
    const frei = vorher.group.children.filter((m) => m.isMesh && m !== vorher.fountain);
    for (const m of jetzt.group.children) {
      if (!m.isMesh || m === jetzt.fountain) continue;
      const i = frei.findIndex((o) => o.material === m.material && o.castShadow === m.castShadow && gleicheForm(o.geometry, m.geometry));
      if (i < 0) continue;
      const [alt] = frei.splice(i, 1);
      [m.geometry, alt.geometry] = [alt.geometry, m.geometry];
    }
  }

  // Verschiedene Abschnitte teilen sich ein Instanznetz. Eine neue Bestellung
  // von ganz nah hat Vorrang, auch wenn die erste aus der Ferne kam.
  wartet(mesh) {
    // Bei −Infinity kommt das Netz sicher im nächsten Bild. Bis dahin bleibt die
    // Maske hier hinterlegt, auch wenn die Bäume vorher noch einmal umziehen.
    return this.einzeln.get(mesh)?.ab > -Infinity;
  }

  vormerken(root, ab) {
    const bisher = this.einzeln.get(root);
    if (bisher) bisher.ab = Math.min(ab, bisher.ab);
    else if (ab - this.s > NAH) {
      const n = { root, ab };
      if (root.isInstancedMesh) this.einzeln.set(root, n);
      this.neu.push(n);
    }
  }

  reset() {
    for (const n of this.offen) n.mesh.layers.mask = n.maske;
    this.einzeln.clear();
    this.offen.length = this.neu.length = 0;
    this.s = Infinity;
  }

  bild(renderer, s, fest) {
    if (fest || Math.abs(s - this.s) > 25) this.reset();
    this.s = fest ? Infinity : s;
    if (!this.offen.length && !this.neu.length) return;
    let frei = JE_BILD;
    let belegt = false;
    let j = 0;
    for (const n of this.offen) {
      const { mesh, root, ab, maske } = n;
      if (root.parent && ab - s > NAH) {
        const t = mesh.material.map;
        if (t && !this.texturen.has(t)) {
          if (!belegt) {
            renderer.initTexture(t);
            this.texturen.add(t);
            belegt = true;
          }
          this.offen[j++] = n;
          continue;
        }
        if (frei === 0) {
          this.offen[j++] = n;
          continue;
        }
        frei--;
      }
      mesh.layers.mask = maske;
      if (mesh === root) this.einzeln.delete(mesh);
    }
    this.offen.length = j;

    // Die Ortstafel kommt schon in diesem Bild. Erst danach die Pflastertexturen, höchstens eine je Bild.
    // Nur anfangs sichtbare Netze zurückhalten. Gruppen, Entfernungsstufen und die Sichtbarkeit im Spiel
    // bleiben in der Hand ihrer Besitzer. Auch die Schicht für weite Schatten kommt unverändert zurück.
    for (const { root, ab } of this.neu) {
      this.einzeln.delete(root);
      if (!root.parent || ab - s <= NAH) continue;
      const warte = (mesh) => {
        if (!mesh.isMesh || !mesh.layers.mask) return;
        const anfang = mesh.userData.netzAb ?? ab;
        if (anfang - s <= NAH) return;
        const n = { mesh, root, ab: anfang, maske: mesh.layers.mask };
        if (mesh === root) this.einzeln.set(mesh, n);
        this.offen.push(n);
        mesh.layers.mask = 0;
      };
      if (root.isMesh) root.traverseVisible(warte);
      else for (const kind of root.children) kind.traverseVisible(warte);
    }
    this.neu.length = 0;
  }
}
