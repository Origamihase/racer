// Die Schilder der Orte in der Sprache des Landes (Wunsch des Eigentümers, 28.12.2026, #589). Der Schilder-Atlas der Stadt
// (citycore.js) ist deutsch und liegt immer auf der Grafikkarte. Wo eine andere Sprache gesprochen wird, zeichnet der Ort
// seine Schilder mit einem zweiten Blatt: dieselben Felder an denselben Stellen, nur mit anderen Texten
// (aufschriften/texte.js). Am Haus ändert sich nichts als die Textur.
//
// Ein Blatt für alle Sprachen: Es entsteht beim Laden leer und wird neu beschrieben, sobald ein Ort mit einer anderen
// Sprache in Sicht kommt, Feld für Feld in Raten (xxl/raten.js), und danach in Stücken hochgeladen. So kostet kein Bild
// der Fahrt eine neue Textur. Nur wenn zwei fremde Sprachen zugleich gebraucht werden, kommt ein weiteres Blatt dazu.
// Die Aufschriften der Fahrzeuge (models/aufschriften.js fremdeFolien) stehen auf eigenen Blättern derselben Art.
import * as THREE from 'three';
import { inSprache } from '../../aufschriften/sprachen.js';
import { schriftTextur, schriftZelle } from '../../schrift.js';
import { ohneWurf } from '../../util.js';

/** Kantenlänge der Stücke, in denen ein Blatt hochgeht (px). */
const STUECK = 512;

/** Alle Blätter eines Baukastens außer dem deutschen. */
export class Schilderblaetter {
  /**
   * @param {object} o
   * @param {number} o.groesse Kantenlänge des Atlas in px
   * @param {string} o.grund Farbe unter und zwischen den Feldern, wie im deutschen Atlas
   * @param {Array} o.felder [[x, y, w, h] …] aller Felder samt Rand
   * @param {Function} o.zeichne (ctx, i): das Feld Nummer i malen, in der Sprache, die gerade gilt
   * @param {Function} o.stoff (textur) → das Material der Schilder mit dieser Textur
   * @param {Function} [o.zellen] (i) → [[x, y, w, h] …], was sich im Feld i für sich zurückspiegelt (Linksverkehr); ohne: das Feld
   * @param {Function} [o.belegt] (blatt) → braucht es noch jemand, der es nicht mit nimm geholt hat?
   */
  constructor(o) {
    this.o = { zellen: (i) => [o.felder[i]], belegt: () => false, ...o };
    this.alle = [];
    this.renderer = null;
  }

  neu() {
    return ohneWurf(() => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = this.o.groesse;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = this.o.grund;
      ctx.fillRect(0, 0, cv.width, cv.height);
      const tex = schriftTextur(new THREE.CanvasTexture(cv), this.o.felder.flatMap((_, i) => this.o.zellen(i)));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      // fertig: so viele Felder stehen schon in der Sprache da; oben: so viele Stücke sind hochgeladen
      // (willReadFrequently: malen liest nach jedem Feld einen Punkt zurück)
      const blatt = { sprache: null, nutzer: 0, fertig: 0, oben: 0, ctx, tex, stoff: this.o.stoff(tex) };
      this.alle.push(blatt);
      // Unterwegs (zwei fremde Sprachen zugleich) nur den Platz auf der Grafikkarte anlegen: Die Leinwand ist noch leer, und
      // malen bringt gleich jedes Stück. Beim ersten Stück ginge sie sonst ganz hinüber, in einem Bild
      if (this.renderer) {
        tex.source.dataReady = false;
        this.renderer.initTexture(tex);
        tex.source.dataReady = true;
      }
      return blatt;
    });
  }

  /** Beim Laden: das Blatt schon anlegen und auf die Grafikkarte bringen, damit unterwegs nichts Neues entsteht. */
  vorwaermen(renderer) {
    this.renderer = renderer;
    if (!this.alle.length) this.neu();
    this.hochladen();
  }

  /** Nach dem Umschalten auf Linksverkehr (schrift.js tauscht die Leinwand) gleich mit hochladen, nicht erst vor dem Ort. */
  hochladen() {
    if (this.renderer) for (const b of this.alle) this.renderer.initTexture(b.tex);
  }

  /**
   * Ein Ort braucht seine Schilder in der Sprache lang. Ergebnis: das Blatt; malen beschreibt es. Wer es nicht mehr
   * braucht, gibt es mit lass zurück.
   */
  nimm(lang) {
    const frei = () => this.alle.find((b) => !b.nutzer && !this.o.belegt(b)) ?? this.neu();
    const blatt = this.alle.find((b) => b.sprache === lang) ?? frei();
    if (blatt.sprache !== lang) Object.assign(blatt, { sprache: lang, fertig: 0, oben: 0 });
    blatt.nutzer++;
    return blatt;
  }

  lass(blatt) {
    blatt.nutzer--;
  }

  /** Das Blatt fertig beschreiben und hochladen, in Teilen. Bricht ein Ort ab, macht der nächste dort weiter. */
  *malen(blatt) {
    const { felder, zeichne, zellen, groesse, grund } = this.o;
    while (blatt.fertig < felder.length) {
      const i = blatt.fertig++;
      const [x, y, w, h] = felder[i];
      const { ctx } = blatt;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.fillStyle = grund;
      ctx.fillRect(x, y, w, h);
      inSprache(blatt.sprache, () => zeichne(ctx, i));
      ctx.restore();
      // Der Browser merkt sich das Gemalte nur und führt es erst aus, wenn jemand die Leinwand liest. Ohne diesen einen Punkt
      // hingen alle Felder am ersten Stück, das hochgeht: ein Bild von 50 ms, kurz vor dem Ort
      ctx.getImageData?.(x, y, 1, 1);
      for (const zelle of zellen(i)) schriftZelle(blatt.tex, zelle);
      yield;
    }
    const n = groesse / STUECK;
    // (ohne Grafikkarte, also im Prüfstand: am Stück, sobald jemand zeichnet)
    if (!this.renderer && blatt.oben < n * n) {
      blatt.oben = n * n;
      blatt.tex.needsUpdate = true;
    }
    while (blatt.oben < n * n) {
      this.hoch(blatt, blatt.oben++, n);
      yield;
    }
  }

  /** Das Stück Nummer k des Blatts hochladen; mit dem letzten entstehen die Mipmaps. */
  hoch({ tex }, k, n) {
    if (!this.stueck) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = STUECK;
      this.stueck = { ctx: cv.getContext('2d'), tex: ohneWurf(() => new THREE.CanvasTexture(cv)), ort: new THREE.Vector2() };
    }
    const [x, y] = [(k % n) * STUECK, Math.floor(k / n) * STUECK];
    // (leeren: Wo das neue Stück durchsichtig ist, bliebe sonst das vorige stehen)
    this.stueck.ctx.clearRect(0, 0, STUECK, STUECK);
    this.stueck.ctx.drawImage(tex.image, x, y, STUECK, STUECK, 0, 0, STUECK, STUECK);
    tex.mipmapsAutoUpdate = k === n * n - 1;
    // (die unterste Zeile der Textur ist die unterste der Leinwand)
    this.renderer.copyTextureToTexture(this.stueck.tex, tex, null, this.stueck.ort.set(x, tex.image.height - y - STUECK));
    tex.mipmapsAutoUpdate = true;
  }
}
