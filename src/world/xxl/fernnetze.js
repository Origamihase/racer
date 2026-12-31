// Der Bau in Raten spart Rechenzeit. An die Grafikkarte geht ein Netz aber erst im ersten Bild, das es zeichnet.
// Weit voraus im Dunst darf sich auch das auf mehrere Bilder verteilen. Es zählt ein gezeichnetes Bild, unabhängig
// von der Anzahl der Rechenschritte, Schatten und Spiegel. Nahes, Starts und Sprünge bleiben vollständig.
import { NAH } from './raten.js';

const JE_BILD = 3;
// Zwei Ortsgeometrien haben meist zusammen zwölf Puffer. Beim Verlassen des
// Startorts stockte das Bild, weil auf einmal mehrere Hundert gingen (#549).
const FREIGABEN = 2;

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

// Während der Vorbereitung bleibt der bisherige Abschnitt vollständig in der Spur. Von den
// neuen Flächen und Bäumen gehen erst die Puffer an WebGL, noch keine Dreiecke (#549).
function belagTauschen(a, b) {
  [a.geometry, b.geometry] = [b.geometry, a.geometry];
}

function beginn(m, ref) {
  let z = -Infinity;
  const lage = m.instanceMatrix.array;
  for (let i = 0; i < m.userData.rowTotal; i++) z = Math.max(z, lage[i * 16 + 14]);
  return ref - z;
}

function vorbereiten(n) {
  const m = n.mesh;
  m.visible = true;
  if (m.isInstancedMesh) {
    m.count = m.userData.rowTotal = 0;
  } else {
    // count = 0 überspringt in sparsam.js den Indexpuffer. Ab dem Ende der Liste
    // zeichnet WebGL ebenfalls nichts, bindet aber auch diesen Puffer.
    m.geometry.drawRange.start = m.geometry.index.count;
  }
}

function einblenden(n) {
  const m = n.mesh;
  m.visible = true;
  if (m.isInstancedMesh) m.count = m.userData.rowTotal = n.anzahl;
  else m.geometry.drawRange.start = 0;
}

export class Fernnetze {
  constructor() {
    this.neu = [];
    this.wechsel = new Map();
    this.einzeln = new Map();
    this.offen = [];
    this.texturen = new WeakSet();
    this.abgelegt = new Set();
    this.s = Infinity;
  }

  // Bei einem neuen Ziel wechselt manchmal nur der Schlüssel der Auffahrt (#549). Die Puffer
  // der unveränderten Beläge bleiben auf der Grafikkarte. dropPiece räumt dafür den unbenutzten
  // Ersatz ab. Nur die direkten Straßenflächen vergleichen, der Brunnen hat eigene Freigaben.
  uebernimmBelag(vorher, jetzt, paare) {
    const frei = vorher.group.children.filter((m) => m.isMesh && m !== vorher.fountain);
    for (const m of jetzt.group.children) {
      if (!m.isMesh || m === jetzt.fountain) continue;
      const i = frei.findIndex((o) => o.material === m.material && o.castShadow === m.castShadow && gleicheForm(o.geometry, m.geometry));
      if (i < 0) continue;
      const [alt] = frei.splice(i, 1);
      if (paare) paare.push([alt, m]);
      else belagTauschen(alt, m);
    }
  }

  // Ausschließlich für vollständig abgelöste Rahmen mit neuem Bewuchs. Derselbe Wald
  // zieht direkt um. Für einen einzelnen kleinen Austausch lohnt keine zweite Darstellung.
  uebergabe(fv, liste, { vor, teile }, ersetzt, s, abbauen) {
    if (Math.abs(this.s - s) > 25 || !vor.group.visible || !vor.props.group.visible) return false;
    if ([...liste, ...teile].some((p) => p.fountain || p.insel)) return false;
    const paare = [];
    for (const q of liste) {
      const p = ersetzt.get(q);
      if (!p) continue;
      if (!teile.includes(p)) return false;
      this.uebernimmBelag(p, q, paare);
    }
    const gleich = new Set(paare.map(([, m]) => m));
    const laden = [];
    for (const p of liste) for (const m of p.group.children) {
      if (!m.isMesh || gleich.has(m)) continue;
      laden.push({ mesh: m, ab: p.a });
    }
    for (const m of fv.props.meshes) if (m?.visible) {
      laden.push({ mesh: m, ab: beginn(m, fv.propRef), anzahl: m.userData.rowTotal });
    }
    if (laden.filter((n) => n.ab - s > NAH).length <= JE_BILD) return false;

    // Das fernste Stück kann gerade neu am Horizont erscheinen. Auch dieses und seine
    // Bäume gehen mit dem ganzen Abschnitt an die Reihe, nie noch einmal einzeln.
    this.abmelden(liste, fv.props);
    for (const m of gleich) m.visible = false;
    for (const n of laden) n.mesh.visible = false;
    for (const p of teile) fv.track.add(p.group);
    const alt = vor.props;
    fv.track.add(alt.group);
    vor.props = alt.ersatz(vor.track);
    this.wechsel.set(fv, { liste, teile, alt, ref: vor.propRef, sig: vor.propSig, laden, paare, abbauen, index: 0 });
    laden.sort((a, b) => a.ab - b.ab);
    return true;
  }

  abmelden(teile, props) {
    if (!this.offen.length && !this.neu.length) return;
    const dabei = new Set([...teile.map((p) => p.group), ...props.meshes]);
    this.neu = this.neu.filter(({ root }) => !dabei.has(root));
    this.offen = this.offen.filter(({ root, mesh, maske }) => {
      if (!dabei.has(root)) return true;
      mesh.layers.mask = maske;
      return false;
    });
    for (const m of dabei) this.einzeln.delete(m);
  }

  abschliessen(fv, w) {
    this.wechsel.delete(fv);
    for (const n of w.laden) einblenden(n);
    for (const [a, b] of w.paare) {
      b.visible = true;
      belagTauschen(a, b);
    }
    this.abmelden(w.teile, w.alt);
    for (const p of w.teile) w.abbauen(p);
    w.alt.aufraeumen();
  }

  // Wird noch während des Ladens ein anderes Ziel gewählt, ist die Quelle weiterhin
  // die letzte sichtbare Straße. Den halbfertigen Ersatz hat noch niemand gesehen.
  vorAbgleich(alte, neue) {
    for (const [fv, w] of this.wechsel) {
      if (w.liste.every((p) => alte.includes(p))) {
        this.wechsel.delete(fv);
        for (const p of w.liste) {
          alte.splice(alte.indexOf(p), 1);
          w.abbauen(p);
        }
        fv.props.aufraeumen();
        fv.props = w.alt;
        fv.propSig = w.sig;
        fv.propRef = w.ref;
        for (const p of w.teile) {
          p.frame = fv.id;
          alte.push(p);
        }
      } else if (w.liste.some((p) => alte.includes(p) || p.frame !== fv.id) || neue.some((p) => p.frame === fv.id)) {
        this.abschliessen(fv, w);
      }
    }
  }

  vorladen(s) {
    let frei = JE_BILD;
    for (const [fv, w] of this.wechsel) {
      if (w.index === w.laden.length) {
        this.abschliessen(fv, w);
        continue;
      }
      while (w.index < w.laden.length) {
        const n = w.laden[w.index];
        if (n.ab - s > NAH) {
          if (!frei) break;
          frei--;
        }
        vorbereiten(n);
        w.index++;
      }
    }
    return frei;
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

  // Ohne gezeichnete Bilder und bei festem Takt bleibt die Freigabe sofort.
  get abgabe() {
    return Number.isFinite(this.s) ? this.abgelegt : null;
  }

  freigeben(zahl) {
    for (const g of this.abgelegt) {
      this.abgelegt.delete(g);
      g.dispose();
      if (--zahl === 0) break;
    }
  }

  reset() {
    this.freigeben(Infinity);
    for (const [fv, w] of this.wechsel) this.abschliessen(fv, w);
    for (const n of this.offen) n.mesh.layers.mask = n.maske;
    this.einzeln.clear();
    this.offen.length = this.neu.length = 0;
    this.s = Infinity;
  }

  bild(renderer, s, fest) {
    if (fest || Math.abs(s - this.s) > 25) this.reset();
    else if (this.abgelegt.size) this.freigeben(FREIGABEN);
    this.s = fest ? Infinity : s;
    let frei = this.wechsel.size ? this.vorladen(s) : JE_BILD;
    if (!this.offen.length && !this.neu.length) return;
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
