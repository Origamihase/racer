// Was zeichnet erst in der Fahrt zum ersten Mal? (tools/browser-smoke.mjs, tools/welt-probe.mjs, tools/szenen-probe.mjs)
//
// Beim Laden übersetzt three.js jedes Shader-Programm (main/aufwaermen.js). Fertig ist es damit noch nicht: Seine Fassung
// für die Grafikkarte baut der Treiber erst, wenn es zum ersten Mal wirklich zeichnet, und für jede Art von Zielbild (Zahl
// der Proben) eine eigene. So lange steht das Bild. Auf dem Laptop des Eigentümers waren das am 24.12.2026 in jeder Fahrt
// 0,8 s, als die Kamera ins Cockpit kam, 2,1 s beim ersten Bild der Facecam und 0,2 s beim ersten Regen.
// renderer.info.programs zeigt nichts davon, die Programme waren alle da.
//
// mitschreiben() läuft vor dem ersten Script der Seite (addInitScript) und hört an WebGL mit. window.__FASSUNGEN.neu nennt
// danach jedes Programm, das erst nach dem Aufwärmen (Marke ma:compiled, main.js boot) zum ersten Mal in eine Art von
// Zielbild gezeichnet hat, mit seinem Netz. Was eine Probe selbst in die Szene stellt, trägt userData.probe und zählt nicht.
export function mitschreiben() {
  const GL = WebGL2RenderingContext.prototype;
  const F = (window.__FASSUNGEN = { neu: [], aufruf: null });
  const gerade = new WeakMap(); // Leinwand → { programm, ziel }, womit und wohin sie gerade zeichnet
  const schon = new WeakMap(); // Programm → Zielbilder und Arten davon, in die es schon gezeichnet hat
  const davor = (name, fn) => {
    const echt = GL[name];
    GL[name] = function (...a) {
      if (!gerade.has(this)) gerade.set(this, { programm: null, ziel: null });
      fn(this, gerade.get(this), a);
      return echt.apply(this, a);
    };
  };
  davor('useProgram', (gl, g, [programm]) => (g.programm = programm));
  davor('bindFramebuffer', (gl, g, [art, ziel]) => {
    if (art !== GL.READ_FRAMEBUFFER) g.ziel = ziel;
  });
  /** Proben und Farbtiefe des Zielbilds (0 Bit: nur Tiefe). */
  const sorte = (gl, ziel) => {
    const lies = (was) => gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, ziel ? gl.COLOR_ATTACHMENT0 : gl.BACK, was);
    const farbe = lies(gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE) !== gl.NONE;
    return `${gl.getParameter(gl.SAMPLES)} Proben, ${farbe ? lies(gl.FRAMEBUFFER_ATTACHMENT_RED_SIZE) : 0} Bit${ziel ? '' : ', Leinwand'}`;
  };
  const wer = ({ netz, material }) => {
    const pfad = [];
    for (let o = netz; o && pfad.length < 4; o = o.parent) pfad.push(o.name || o.type);
    return `${material.type} an ${pfad.join(' < ')}`;
  };
  const zeichnet = (gl, { programm, ziel }) => {
    if (!schon.has(programm)) schon.set(programm, new Set());
    const war = schon.get(programm);
    if (war.has(ziel)) return;
    war.add(ziel);
    const art = sorte(gl, ziel);
    if (war.has(art)) return;
    war.add(art);
    if (F.aufruf && !F.aufruf.netz.userData.probe) F.neu.push(`${wer(F.aufruf)} (${art})`);
  };
  // (ohne Ecken zeichnet ein Aufruf nichts, und der Treiber baut auch nichts)
  const ecken = { drawArrays: (a) => a[2], drawElements: (a) => a[1], drawArraysInstanced: (a) => a[2] * a[3], drawElementsInstanced: (a) => a[1] * a[4] };
  for (const [name, zahl] of Object.entries(ecken)) davor(name, (gl, g, a) => zahl(a) > 0 && zeichnet(gl, g));

  // ab dem Ende des Aufwärmens gilt es, und jeder Zeichenaufruf sagt sein Netz dazu
  const mark = performance.mark.bind(performance);
  performance.mark = (name, ...a) => {
    if (name === 'ma:compiled') {
      const R = window.__MA.renderer;
      const direkt = R.renderBufferDirect;
      R.renderBufferDirect = (kamera, szene, form, material, netz, gruppe) => {
        F.aufruf = { netz, material };
        direkt(kamera, szene, form, material, netz, gruppe);
        F.aufruf = null;
      };
    }
    return mark(name, ...a);
  };
}
