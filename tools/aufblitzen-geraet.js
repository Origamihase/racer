// Blitzt beim Fahren auf der echten Grafikkarte etwas auf, das nur für wenige Bilder da ist?
//
// „ab und zu blitzte noch etwas in der Ansicht nach vorne auf“ (Testfahrt 28.12.2026). Die Proben der CI zeichnen mit
// SwiftShader, einer Grafikkarte aus Software, und sehen nicht, was ein Treiber falsch macht. Diese Probe fährt auf dem Gerät
// selbst und prüft jedes Bild. Gefunden hat sie damit auf dem Laptop des Eigentümers (Adreno X1-85, Windows auf ARM,
// Direct3D 11) fehlende Stücke in den Schattenkarten (src/world/farshadow.js, kartenAnfang) und zwei Fahrbahnen, die an jeder
// Ausfahrt in einer Höhe lagen und von Bild zu Bild die Plätze tauschten (src/world/xxl/ground.js, UNTER_Y).
//
// So läuft sie: auf dem Gerät https://origamihase.github.io/racer/style.css?debug öffnen (dieselbe Seite, aber kein zweites
// Spiel daneben), Fenster 1920 × 1080, diese Datei in der Konsole ausführen und dann
//   await __blitz.laden()                                  frisches Spiel, stumm, Grafik „Hoch“; Spielstände bleiben unberührt
//   __blitz.los([['Köln', 'Bonn', 0, 9000]], { karten: 2 }) Strecken [von, nach, ab Meter, bis Meter]
//   __blitz.liste()                                        Stand und Funde, `__blitz.halt = true` hält an
// Auch bei los(): regen 0 … 1, schnee, uhr (Minuten ab Mitternacht), bau (Baustelle, sobald eine passt), ziele (alle so viele
// Bilder ein neues Navi-Ziel), schaerfe (alle so viele Bilder eine andere Schärfe, wie bei „Auto“), bleib (an jeder Ausfahrt
// vorbei). Jahreszeit: laden(17, 1920, 1080, { jahreszeit: 'sommer' }).
//   __blitz.zeig(0)                                        Fund 0 groß: davor, das Bild, danach
// Ein Stand vor dem Merge: vor laden() einmal `await __blitz.commit('<ganzer Commit>')`, er muss nur gepusht sein.
// Vier Prüfungen:
//   oben    welches Netz ist an jedem Bildpunkt vorn? Gemeldet wird, was wenige Bilder lang oben, da oder weg ist.
//           (nurOben: allein diese Prüfung, ohne das Bild selbst. So geht es auch ohne Grafikkarte, etwa mit SwiftShader)
//   farbe   Flächen, deren Farbe nur wenige Bilder lang anders ist und die nicht bloß vorbeiziehen
//   karten  (jedes n-te Bild) beide Schattenkarten gegen denselben Stand, bei dem nach jedem Durchgang gewartet wurde: Jeder
//           Unterschied ist ein Fehler der Karte oder des Treibers. Ohne Pausen gezeichnet stimmen die Karten, der Fehler
//           kommt nur, wenn das Spiel zwischen den Bildern an den Browser abgibt (luft: alle so viele Bilder).
//   paar    dasselbe für das Weltbild, Punkt für Punkt
(() => {
  const B = (window.__blitz = { stand: 'bereit', halt: false, funde: [], n: 0 });
  // im Rahmen: das Spiel ohne Musterseite, mit festem Zufall, eigenem Takt und ohne Schreiben in den Speicher
  const lader = async (keim, w) => {
    const d = w.document;
    const warte = (ms) => new Promise((r) => { setTimeout(r, ms); });
    // (der Speicher liegt daneben: Das Spiel liest, was es selbst schrieb, und der Spielstand auf dem Gerät bleibt, wie er ist)
    const fach = new Map(Array.from({ length: w.localStorage.length }, (_, i) => w.localStorage.key(i)).map((k) => [k, w.localStorage.getItem(k)]));
    for (const f of ['setItem', 'removeItem', 'clear']) w.Storage.prototype[f] = () => {};
    Object.defineProperty(w, 'localStorage', { configurable: true, value: {
      getItem: (k) => fach.get(`${k}`) ?? null, setItem: (k, v) => { fach.set(`${k}`, `${v}`); }, removeItem: (k) => { fach.delete(`${k}`); },
      clear: () => fach.clear(), key: (i) => [...fach.keys()][i] ?? null, get length() { return fach.size; },
    } });
    const html = (await (await fetch('index.html', { cache: 'no-cache' })).text()).replace(/<script>[\s\S]*?<\/script>/, '');
    d.open();
    d.write(html);
    d.close();
    for (let k = 0; k < 200 && !(d.readyState === 'complete' && d.body?.children.length > 3); k++) await warte(20);
    const dichte = w.devicePixelRatio;
    Object.defineProperty(w, 'devicePixelRatio', { configurable: true, get: () => B.dichte || dichte });
    let a = keim | 0;
    w.Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    let ma;
    Object.defineProperty(w, '__MA', { configurable: true, get: () => ma, set: (v) => { ma = v; if (v && typeof v === 'object') v.frozen = true; } });
    w.requestAnimationFrame = (g) => setTimeout(() => g(w.performance.now()), 16);
    // jeder Farb-Shader kann statt seiner Farbe die Nummer seines Netzes schreiben (Prüfung „oben“)
    const P = w.WebGL2RenderingContext.prototype;
    const quelle = P.shaderSource;
    P.shaderSource = function (s, q) {
      const kern = /void\s+main\s*\(\s*(void)?\s*\)/;
      if (q.includes('pc_fragColor') && kern.test(q)) q = `${q.replace(kern, 'uniform highp vec4 blitzNr;\nvoid blitzMain()')}\nvoid main() { blitzMain(); if (blitzNr.w > 0.0) pc_fragColor = blitzNr; }\n`;
      return quelle.call(this, s, q);
    };
    await new Promise((ok, nein) => {
      const s = d.createElement('script');
      s.charset = 'utf-8';
      if (B.spiel) s.type = 'module';
      s.src = B.spiel || 'game.js';
      s.onload = ok;
      s.onerror = nein;
      d.body.append(s);
    });
    for (let k = 0; k < 1200 && !w.performance.getEntriesByName('ma:frame').length; k++) await warte(50);
  };
  // statt game.js alle Module aus src/ eines Commits, als Blobs mit umgeschriebenen Pfaden
  B.commit = async (sha) => {
    const basis = `https://raw.githubusercontent.com/Origamihase/racer/${sha}/`;
    const text = async (u) => {
      for (let n = 1; ; n++) {
        const r = await fetch(u).catch(() => null);
        if (r?.ok) return r.text();
        if (n > 4) throw Error(`${r?.status} ${u}`);
        await new Promise((ok) => { setTimeout(ok, 400 * n); });
      }
    };
    const drei = `https://raw.githubusercontent.com/mrdoob/three.js/r${(await text(`${basis}package.json`)).match(/"three": "\D*0\.(\d+)/)[1]}/`;
    const zeile = /((?:^|\n)(?:import|export)\s+(?:[^'";]*?\sfrom\s+)?)(['"])([^'"\n]+)\2/g;
    const wohin = (z, u) => (z === 'three' ? `${drei}build/three.module.js` : z.startsWith('three/examples/jsm/') ? drei + z.slice(6) : new URL(z, u).href);
    const quelle = new Map();
    const hole = async (u) => {
      if (quelle.has(u)) return;
      const m = { t: '', braucht: new Map() };
      quelle.set(u, m);
      m.t = await text(u);
      for (const [, , , z] of m.t.matchAll(zeile)) m.braucht.set(z, wohin(z, u));
      await Promise.all([...m.braucht.values()].map(hole));
    };
    await hole(`${basis}src/main.js`);
    const blobs = new Map();
    const blob = (u) => {
      if (!blobs.has(u)) {
        const { t, braucht } = quelle.get(u);
        blobs.set(u, URL.createObjectURL(new Blob([t.replace(zeile, (_, vor, q, z) => vor + q + blob(braucht.get(z)) + q), `\n//# sourceURL=${u}`], { type: 'text/javascript' })));
      }
      return blobs.get(u);
    };
    B.spiel = blob(`${basis}src/main.js`);
    return `${quelle.size} Module`;
  };
  B.laden = async (keim = 17, breite = 1920, hoehe = 1080, einst = {}) => {
    B.stand = 'lädt';
    B.rahmen?.remove();
    const f = (B.rahmen = document.createElement('iframe'));
    f.style.cssText = `position:fixed;left:0;top:0;width:${breite}px;height:${hoehe}px;border:0`;
    f.src = location.href;
    const da = new Promise((r) => { f.onload = r; });
    document.body.append(f);
    await da;
    f.onload = null;
    const w = (B.w = f.contentWindow);
    w.HTMLMediaElement.prototype.play = () => Promise.resolve();
    if (w.speechSynthesis) w.speechSynthesis.speak = () => {};
    if (w.AudioContext) w.AudioContext.prototype.resume = () => Promise.resolve();
    await lader(keim, w);
    const M = (B.M = w.__MA);
    for (const [was, wert] of Object.entries({ sound: false, speech: false, quality: 'hoch', ...einst })) M.menus.h.setting(was, wert);
    M.tips?.stop?.();
    fahrbereit(M);
    M.xxl.auto = true;
    M.step(0.5, 1 / 30);
    B.pruefer = [oben(M, w), farbe(M, w), karten(M, w)];
    B.stand = `geladen, ${M.state}`;
    return B.stand;
  };
  const fahrbereit = (M) => {
    if (M.paused) M.resume();
    if (M.state === 'drive') return;
    M.start();
    M.skipIntro();
    for (let i = 0; i < 300 && M.state !== 'drive'; i++) M.step(1 / 30);
  };
  const name = (o) => {
    let t = '';
    for (let q = o; q && t.length < 70; q = q.parent) if (q.name) t += `<${q.name}`;
    return t;
  };
  const wo = (M) => ({ s: +M.game.player.s.toFixed(2), art: M.trip.section.kind, kmh: Math.round(M.game.player.speed * 3.6), stoss: M.cockpit?.shake || 0 });

  // --- oben -----------------------------------------------------------------------------------------------------------
  const oben = (M, w) => {
    const R = M.renderer;
    const gl = R.getContext();
    const T = M.THREE;
    const [BW, BH, N, MIT, FX, FY] = [480, 270, 11, 5, 24, 18]; // Bild, Ring der letzten Bilder, seine Mitte, Felder
    const [GX, GY] = [BW / FX, BH / FY];
    const rt = new T.WebGLRenderTarget(BW, BH, { stencilBuffer: true, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const namen = new Map([[M.road.roadMat, 'Autobahn']]);
    for (const q of [M.welt.mats, M.road]) for (const [k, v] of Object.entries(q)) if (v?.isMaterial && !namen.has(v)) namen.set(v, k);
    // flache Flächen: Hier zählt jeder Tausch, sonst nur, was es in der Nähe vorher und nachher nicht gibt
    const { asphalt, asphaltUnder, grass, field, strip, walk, cobble, mark, mark2, yellow } = M.welt.mats;
    const flach = new Set([asphalt, asphaltUnder, grass, field, strip, walk, cobble, mark, mark2, yellow, M.road.roadMat, M.road.grassMat]);
    M.scene.getObjectByName('XXL-Boden')?.traverse((o) => { if (o.material) flach.add(o.material); });
    const nummern = new Map();
    const netze = [{ n: 'Himmel', boden: false }];
    const nummer = (o, m0) => {
      const m = m0.id < 0 ? Object.getPrototypeOf(m0) : m0; // Sorten von sparsam.js
      const k = o.geometry.id * 1e5 + m.id;
      let i = nummern.get(k);
      if (i === undefined) {
        i = netze.length;
        nummern.set(k, i);
        netze.push({ n: `${namen.get(m) || m.name || m.type.replace(/Mesh|Material/g, '')} ${name(o)}`, boden: flach.has(m) });
      }
      return i;
    };
    const himmel = new WeakMap();
    const amHimmel = (o) => {
      if (!himmel.has(o)) himmel.set(o, /<Sky/.test(name(o)));
      return himmel.get(o);
    };
    let an = false;
    let netz = null;
    let mat = null;
    let prog = null;
    const orte = new Map(); // Programm → Platz der Nummer
    const direkt = R.renderBufferDirect;
    R.renderBufferDirect = (cam, sc, geo, m, o, grp) => {
      if (an && ((m.transparent && !m.depthWrite) || amHimmel(o))) return;
      netz = o;
      mat = m;
      direkt(cam, sc, geo, m, o, grp);
    };
    const nimm = gl.useProgram;
    gl.useProgram = (p) => { prog = p; nimm.call(gl, p); };
    for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const alt = gl[f];
      gl[f] = (...a) => {
        if (an) {
          if (!orte.has(prog)) orte.set(prog, gl.getUniformLocation(prog, 'blitzNr'));
          const i = nummer(netz, mat);
          gl.uniform4f(orte.get(prog), (i & 255) / 255, (i >> 8) / 255, 0, 1);
          gl.disable(gl.BLEND);
        }
        alt.apply(gl, a);
      };
    }
    const px = new w.Uint8Array(BW * BH * 4);
    const ring = Array.from({ length: N }, () => ({ K: new Uint16Array(BW * BH), da: null, wo: null }));
    let n = 0;
    const aufnehmen = () => {
      const alt = { auto: R.autoClear, ziel: R.getRenderTarget(), schatten: R.shadowMap.needsUpdate, grund: M.scene.background };
      R.shadowMap.needsUpdate = false;
      M.scene.background = null;
      R.autoClear = true;
      R.setRenderTarget(rt);
      an = B.nummern = true;
      try { R.render(M.scene, M.camera); } finally {
        an = B.nummern = false;
        for (const [p, u] of orte) { nimm.call(gl, p); gl.uniform4f(u, 0, 0, 0, 0); }
        R.resetState();
      }
      R.setRenderTarget(rt);
      R.readRenderTargetPixels(rt, 0, 0, BW, BH, px);
      M.scene.background = alt.grund;
      R.autoClear = alt.auto;
      R.setRenderTarget(alt.ziel);
      R.shadowMap.needsUpdate = alt.schatten;
      const e = ring[n++ % N];
      const da = new Map(); // Nummer → in welchen Feldern des Bilds sie vorkommt
      for (let q = 0, j = 0; q < BW * BH; q++, j += 4) e.K[q] = px[j + 3] ? px[j] | (px[j + 1] << 8) : 0;
      for (let y = 0; y < BH; y += 2) for (let x = 0; x < BW; x += 2) {
        const v = e.K[y * BW + x];
        if (!da.has(v)) da.set(v, new Uint8Array(GX * GY));
        da.get(v)[((y / FY) | 0) * GX + ((x / FX) | 0)] = 1;
      }
      e.da = da;
      e.wo = wo(M);
    };
    const nahe = (e, v, x, y) => {
      const S = e.da.get(v);
      if (!S) return false;
      const cx = (x / FX) | 0;
      const cy = (y / FY) | 0;
      for (let j = Math.max(0, cy - 2); j <= Math.min(GY - 1, cy + 2); j++) for (let i = Math.max(0, cx - 2); i <= Math.min(GX - 1, cx + 2); i++) if (S[j * GX + i]) return true;
      return false;
    };
    const art = new Uint8Array(BW * BH);
    const pruefe = () => {
      if (n < N || ring.some((e) => e.wo.stoss > 0.01)) return; // nach einem Rempler wackelt das Bild mit Absicht
      const m = ring[(n - 1 - MIT) % N];
      for (const k of [1, 2, 3, 5]) {
        const a = ring[(n - 1 - MIT - k) % N];
        const b = ring[(n - 1 - MIT + k) % N];
        let z = 0;
        for (let q = 0; q < BW * BH; q++) {
          const v = m.K[q];
          const u = a.K[q];
          art[q] = 0;
          if (v === u || u !== b.K[q]) continue;
          // (was länger als ein Bild tauscht, zieht vorbei: Einfahrten im Gehweg, Striche)
          art[q] = k === 1 && netze[v]?.boden && netze[u]?.boden ? 1 : 2;
          z++;
        }
        if (z < 8) continue;
        const je = new Map();
        for (let y = 1; y < BH - 1; y++) for (let x = 1; x < BW - 1; x++) {
          const q = y * BW + x;
          const t = art[q];
          if (!t || art[q - 1] !== t || art[q + 1] !== t || art[q - BW] !== t || art[q + BW] !== t) continue; // keine bloßen Kanten
          const v = m.K[q];
          const u = a.K[q];
          let was = 'boden';
          if (t === 2) {
            if (v && !nahe(a, v, x, y) && !nahe(b, v, x, y)) was = 'neu';
            else if (u && !nahe(m, u, x, y)) was = 'weg';
            else continue;
          }
          const key = `${was}|${u}|${v}`;
          if (!je.has(key)) je.set(key, { was, u, v, z: 0, bb: [BW, BH, 0, 0] });
          const e = je.get(key);
          const h = BH - 1 - y;
          e.z++;
          e.bb = [Math.min(e.bb[0], x), Math.min(e.bb[1], h), Math.max(e.bb[2], x), Math.max(e.bb[3], h)];
        }
        for (const e of je.values()) {
          if (e.z < 4) continue;
          const rand = e.was !== 'boden' && (e.bb[0] < 8 || e.bb[2] > BW - 9 || e.bb[1] < 8 || e.bb[3] > BH - 9); // fährt am Rand hinaus
          B.fund({ art: `oben ${rand ? 'rand ' : ''}${e.was}`, z: e.z, k, bb: e.bb.map((v) => (v * 4) | 0), wer: `${netze[e.u]?.n.slice(0, 60)} > ${netze[e.v]?.n.slice(0, 60)}`, wo: m.wo });
        }
      }
    };
    return { neu: () => { n = 0; }, nach: () => { aufnehmen(); pruefe(); }, netze };
  };

  // --- farbe und paar -------------------------------------------------------------------------------------------------
  const farbe = (M, w) => {
    const T = M.THREE;
    const R = M.renderer;
    const gl = R.getContext();
    const [HB, HH, W, H, K] = [640, 360, 160, 90, 6];
    const N = 2 * K + 1;
    let bild = null; // das Weltbild, wie es das Spiel zuletzt gezeichnet hat (vor Farbkorrektur und Cockpit)
    const render = R.render;
    R.render = function (sc, cam) {
      const z = R.getRenderTarget();
      if (sc === M.scene && cam === M.camera && z && !B.nummern) bild = z;
      return render.call(R, sc, cam);
    };
    const ziel = (a, b) => new T.WebGLRenderTarget(a, b, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    const gross = Array.from({ length: N }, () => ziel(HB, HH));
    const klein = ziel(W, H);
    const u = { t: { value: null }, d: { value: new T.Vector2() } };
    // Mittel über n × n Punkte; beim ersten Mal Farben auf 0 … 1 gestaucht wie auf dem Schirm (Wurzel)
    const mittel = (n, wurzel) => {
      const probe = `texture2D(t, v + (vec2(i, j) - ${((n - 1) / 2).toFixed(1)}) * d).rgb`;
      const je = wurzel ? `sqrt(min(${probe}, vec3(4.)) / 2.)` : probe;
      const aus = wurzel ? `min(c * 1.6 / ${(n * n).toFixed(1)}, vec3(1.))` : `c / ${(n * n).toFixed(1)}`;
      return new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 v; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = vec3(0.); for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) c += ${je}; gl_FragColor = vec4(${aus}, 1.); }` });
    };
    const auf = [mittel(3, true), mittel(4, false)];
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), auf[0]);
    const szene = new T.Scene();
    const cam = new T.Camera();
    quad.frustumCulled = false;
    szene.add(quad);
    const kleiner = (q, rt, m, bx, by) => {
      u.t.value = q;
      u.d.value.set(1 / bx, 1 / by);
      quad.material = m;
      R.setRenderTarget(rt);
      render.call(R, szene, cam);
      R.setRenderTarget(null);
    };
    const px = Array.from({ length: N }, () => new Uint8Array(W * H * 4));
    const orte = new Array(N).fill(null);
    const maske = new Uint8Array(W * H);
    let n = 0;
    const diff = (p, i, q, j) => Math.max(Math.abs(p[i] - q[j]), Math.abs(p[i + 1] - q[j + 1]), Math.abs(p[i + 2] - q[j + 2]));
    const foto = (rt) => { const d = new w.Uint8Array(HB * HH * 4); R.readRenderTargetPixels(rt, 0, 0, HB, HH, d); return d; };
    // Steht die Farbe von Punkt i (Bild p) in Bild q in der Nähe? Unten im Bild zieht dasselbe viel weiter: Die Striche der
    // Fahrbahn wandern dort je Bild um ein Zehntel ihres Abstands zum Horizont.
    const nahe = (p, i, q, X, ohneMitte) => {
      const x = i % W;
      const y = (i / W) | 0;
      const tief = 2 + Math.ceil(Math.max(0, H * 0.58 - y) * Math.min(0.7, (X - 8) * 0.04));
      for (let dy = -tief; dy <= tief; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= H) continue;
        for (let dx = -X; dx <= X; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= W || (ohneMitte && Math.abs(dx) < 2)) continue;
          if (diff(p, i * 4, q, (yy * W + xx) * 4) < 12) return true;
        }
      }
      return false;
    };
    const kern = () => {
      const e = { z: 0, bb: [W, H, 0, 0] };
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (!(maske[i] & maske[i - 1] & maske[i + 1] & maske[i - W] & maske[i + W])) continue;
        e.z++;
        e.bb = [Math.min(e.bb[0], x), Math.min(e.bb[1], H - 1 - y), Math.max(e.bb[2], x), Math.max(e.bb[3], H - 1 - y)];
      }
      return e;
    };
    const merke = () => {
      const k = n++ % N;
      kleiner(bild.texture, gross[k], auf[0], bild.width, bild.height);
      kleiner(gross[k].texture, klein, auf[1], HB, HH);
      R.readRenderTargetPixels(klein, 0, 0, W, H, px[k]);
      orte[k] = wo(M);
      return k;
    };
    const pruefe = () => {
      if (n < N || orte.some((o) => o.stoss > 0.01)) return;
      const m = (n - 1 - K) % N;
      const p = px[m];
      let best = null;
      for (const k of [1, 2, 3, 5]) {
        const a = px[(n - 1 - K - k) % N];
        const b = px[(n - 1 - K + k) % N];
        const a1 = px[(n - 2 - K) % N];
        const b1 = px[(n - K) % N];
        let c = 0;
        for (let i = 0; i < W * H; i++) {
          const j = i * 4;
          maske[i] = 0;
          const d1 = diff(p, j, a, j);
          if (d1 < 14) continue;
          const d2 = diff(p, j, b, j);
          if (d2 < 14 || diff(a, j, b, j) * 2.5 > Math.min(d1, d2)) continue;
          maske[i] = 1;
          c++;
        }
        if (c < 20) continue;
        const X = Math.min(26, 8 + 3 * k); // was nur vorbeizieht, steht daneben
        c = 0;
        for (let i = 0; i < W * H; i++) {
          if (!maske[i]) continue;
          const zog = nahe(p, i, a, X) || nahe(p, i, b, X) || (k > 1 && ((diff(p, i * 4, a1, i * 4) > 13 && nahe(p, i, a1, 14, true)) || (diff(p, i * 4, b1, i * 4) > 13 && nahe(p, i, b1, 14, true))));
          if (zog) maske[i] = 0; else c++;
        }
        if (c < 12) continue;
        const e = kern();
        if (e.z >= 10 && (!best || e.z > best.z)) best = { ...e, k };
      }
      if (best) B.fund({ art: 'farbe', z: best.z, k: best.k, bb: best.bb.map((v) => v * 12), wo: orte[m] }, () => [-best.k, 0, best.k].map((o) => foto(gross[(m + o + N) % N])));
    };
    // derselbe Stand noch einmal, nach jedem Durchgang auf die Grafikkarte gewartet
    const punkt = new w.Uint8Array(4);
    // das Weltbild davon, Punkt für Punkt: je Kästchen von 8 × 8 der Anteil der Punkte, deren Farbe abweicht
    const schirm = 'vec3 f(vec3 c) { return min(sqrt(min(c, vec3(4.)) / 2.) * 1.6, vec3(1.)); }';
    const flach = (fragmentShader) => new T.ShaderMaterial({ uniforms: { t: u.t, a: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D t, a; ${schirm} void main() { ${fragmentShader} }` });
    const ganz = flach('gl_FragColor = vec4(f(texelFetch(t, ivec2(gl_FragCoord.xy), 0).rgb), 1.);');
    const feld = flach(`
      ivec2 p = ivec2(gl_FragCoord.xy) * 8;
      ivec2 groesse = textureSize(t, 0);
      float n = 0.;
      for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) {
        ivec2 q = p + ivec2(i, j);
        if (any(greaterThanEqual(q, groesse))) continue;
        vec3 d = abs(texelFetch(a, q, 0).rgb - f(texelFetch(t, q, 0).rgb));
        if (max(d.r, max(d.g, d.b)) > .04) n++;
      }
      gl_FragColor = vec4(n / 64.);
    `);
    let vorher = null;
    let felder = null;
    let fp = null;
    const merken = () => {
      if (vorher?.[0].width !== bild.width || vorher[0].height !== bild.height) {
        for (const z of [...(vorher || []), felder]) z?.dispose();
        vorher = [ziel(bild.width, bild.height), ziel(bild.width, bild.height)];
        felder = ziel(Math.ceil(bild.width / 8), Math.ceil(bild.height / 8));
        feld.uniforms.a.value = vorher[0].texture;
        fp = new w.Uint8Array(felder.width * felder.height * 4);
      }
      kleiner(bild.texture, vorher[0], ganz, 1, 1);
    };
    B.nochmal = () => {
      const alt = R.render;
      // (es ist dasselbe Bild: Neue Netze weit voraus kommen erst mit dem nächsten des Spiels, siehe fernnetze.js)
      const { netze } = M.welt.raten;
      netze.bild = () => {};
      R.render = function (...a) {
        alt.apply(R, a);
        const z = R.getRenderTarget();
        R.setRenderTarget(null);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punkt);
        R.setRenderTarget(z);
      };
      try { M.redraw(); } finally { R.render = alt; delete netze.bild; }
    };
    const paar = (k) => {
      kleiner(bild.texture, felder, feld, 1, 1);
      const [b, h] = [felder.width, felder.height];
      R.readRenderTargetPixels(felder, 0, 0, b, h, fp);
      const e = { z: 0, bb: [b, h, 0, 0] };
      for (let i = 0; i < b * h; i++) {
        if (!fp[i * 4]) continue;
        const x = i % b;
        const y = h - 1 - ((i / b) | 0);
        e.z += Math.round(fp[i * 4] / 3.984);
        e.bb = [Math.min(e.bb[0], x), Math.min(e.bb[1], y), Math.max(e.bb[2], x + 1), Math.max(e.bb[3], y + 1)];
      }
      B.gleich ||= { n: 0, anders: 0 };
      B.gleich.n++;
      if (!e.z) return;
      B.gleich.anders++;
      kleiner(bild.texture, vorher[1], ganz, 1, 1);
      // der Ausschnitt mit Rand, beide Bilder in voller Größe
      // Die letzte Reihe ist oben, die letzte Spalte rechts. Beide können schmaler als acht Punkte sein.
      const bb = e.bb.map((v, i) => i % 2 ? Math.max(0, bild.height - (h - v) * 8) : Math.min(bild.width, v * 8));
      const [bw, bh] = [Math.min(bild.width, Math.max(320, bb[2] - bb[0] + 80)), Math.min(bild.height, Math.max(180, bb[3] - bb[1] + 80))];
      const x0 = Math.max(0, Math.min(bild.width - bw, ((bb[0] + bb[2] - bw) / 2) | 0));
      const y0 = Math.max(0, Math.min(bild.height - bh, bild.height - (((bb[1] + bb[3] + bh) / 2) | 0)));
      B.fund({ art: 'paar', z: e.z, k: 0, bb, wo: orte[k], mass: [bw, bh], wer: B.ohne ? 'ohne kartenAnfang' : '' }, () => vorher.map((rt) => { const d = new w.Uint8Array(bw * bh * 4); R.readRenderTargetPixels(rt, x0, y0, bw, bh, d); return d; }));
    };
    B.masse = [HB, HH];
    return { neu: () => { n = 0; }, nach: () => { B.letztes = merke(); pruefe(); }, merken, paar };
  };

  B.farbprobe = farbe; // Gegenprobe am Bildrand in flimmer-probe.mjs

  // --- karten ---------------------------------------------------------------------------------------------------------
  const karten = (M, w) => {
    const R = M.renderer;
    const gl = R.getContext();
    let sonne = null;
    M.scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) sonne = o; });
    let fern = null;
    const render = R.render;
    R.render = function (sc, cam) { if (sc === M.scene && cam.isOrthographicCamera) fern ||= R.getRenderTarget(); return render.call(R, sc, cam); };
    const S = sonne.shadow.mapSize.x;
    const J = 8; // (dem Treiber fehlen ganze Kästchen von 8 × 8 Punkten)
    const G = S / J;
    const tief = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
      return { t, f };
    };
    const kopien = { nah: [tief(), tief()], fern: [tief(), tief()] };
    const aus = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, aus);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, G, G);
    const af = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, af);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, aus, 0);
    const prog = gl.createProgram();
    for (const [art, q] of [
      [gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }'],
      // je Feld von J × J Punkten der Anteil, dem etwas fehlt (rot) und der etwas zu viel hat (grün)
      [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; precision highp sampler2D; uniform sampler2D a, b; out vec4 o; void main() { ivec2 p = ivec2(gl_FragCoord.xy) * ${J}; float n = 0., m = 0.; for (int j = 0; j < ${J}; j++) for (int i = 0; i < ${J}; i++) { ivec2 q = p + ivec2(i, j); float x = texelFetch(a, q, 0).r, y = texelFetch(b, q, 0).r; if (x - y > 2e-4) n += 1.; if (y - x > 2e-4) m += 1.; } o = vec4(n / ${J * J}., m / ${J * J}., 0., 1.); }`],
    ]) {
      const s = gl.createShader(art);
      gl.shaderSource(s, q);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    const [ua, ub] = ['a', 'b'].map((x) => gl.getUniformLocation(prog, x));
    const vao = gl.createVertexArray();
    R.resetState();
    const kopie = (rt, z) => {
      gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.properties.get(rt).__webglFramebuffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, z.f);
      gl.blitFramebuffer(0, 0, S, S, 0, 0, S, S, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    };
    const px = new w.Uint8Array(G * G * 4);
    const vergleich = ([a, b]) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, af);
      gl.viewport(0, 0, G, G);
      for (const x of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.STENCIL_TEST]) gl.disable(x);
      gl.colorMask(true, true, true, true);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform1i(ua, 0);
      gl.uniform1i(ub, 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b.t);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a.t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, G, G, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const e = { fehlt: 0, mehr: 0, felder: 0 };
      for (let i = 0; i < G * G * 4; i += 4) {
        if (!(px[i] | px[i + 1])) continue;
        e.fehlt += Math.round((px[i] / 255) * J * J);
        e.mehr += Math.round((px[i + 1] / 255) * J * J);
        e.felder++;
      }
      return e;
    };
    // Ein Ortsstück wechselt zwischen naher und ferner Form erst, wenn die Kamera des Bilds es zeichnet (THREE.LOD). Die
    // weite Karte kommt davor und zeigt es ein Bild lang in der alten. Für den Vergleich steht die Form schon vorher fest.
    const weit = M.sky.far;
    const zeichne = weit.render;
    weit.render = (...a) => {
      M.scene.traverseVisible((o) => { if (o.isLOD) o.update(M.camera); });
      return zeichne.apply(weit, a);
    };
    // Gegenprobe: __blitz.ohne = true nimmt den ersten Aufruf der Karten (farshadow.js, kartenAnfang) heraus
    const erster = M.scene.getObjectByName('Kartenanfang');
    const zahl = (B.karten = { mit: { n: 0, nah: 0, fern: 0 }, ohne: { n: 0, nah: 0, fern: 0 } });
    return {
      neu: () => {},
      vor: () => { if (erster) erster.visible = !B.ohne; },
      paar: (k, bild) => {
        bild.merken();
        kopie(sonne.shadow.map, kopien.nah[0]);
        kopie(fern, kopien.fern[0]);
        R.resetState();
        B.nochmal();
        kopie(sonne.shadow.map, kopien.nah[1]);
        kopie(fern, kopien.fern[1]);
        const z = zahl[B.ohne ? 'ohne' : 'mit'];
        z.n++;
        for (const was of ['nah', 'fern']) {
          const e = vergleich(kopien[was]);
          if (!e.felder) continue;
          z[was]++;
          B.fund({ art: `karte ${was}`, z: e.fehlt + e.mehr, k: 0, bb: null, wer: `fehlt ${e.fehlt}, zu viel ${e.mehr}, ${e.felder} Kästchen${B.ohne ? ', ohne kartenAnfang' : ''}`, wo: wo(M) });
        }
        R.resetState();
        bild.paar(k);
      },
    };
  };

  // --- Fahrt ----------------------------------------------------------------------------------------------------------
  // gleiche Funde nebeneinander zählen als einer; die ersten 80 behalten ihre Bilder
  B.fund = (e, bilder) => {
    e.fahrt = B.fahrt;
    const L = B.funde;
    for (let i = L.length - 1; i >= 0 && i > L.length - 40; i--) {
      const d = L[i];
      if (d.art !== e.art || d.wer !== e.wer || d.fahrt !== e.fahrt || Math.abs(d.wo.s - e.wo.s) > 8 + (d.lang || 0)) continue;
      d.mal++;
      d.lang = Math.abs(d.von - e.wo.s);
      if (e.z > d.z) Object.assign(d, { z: e.z, k: e.k, bb: e.bb, wo: e.wo, mass: e.mass, px: bilder && d.px ? bilder() : d.px });
      return;
    }
    e.mal = 1;
    e.von = e.wo.s;
    if (bilder && L.filter((x) => x.px).length < 80) e.px = bilder();
    L.push(e);
  };
  const kanal = new MessageChannel();
  const abgeben = () => new Promise((r) => { kanal.port1.onmessage = r; kanal.port2.postMessage(0); });
  B.hin = (von, nach, ab, o = {}) => {
    const { M } = B;
    const { welt: W, game: g } = M;
    const p = g.player;
    const i = M.orte.findIndex((x) => x.name === von);
    if (i < 0) throw Error(`Ort ${von}`);
    fahrbereit(M);
    Object.assign(g.traffic, { work: null });
    g.endless = true;
    g.T.bid = o.gebote ? 5 : 999;
    p.maxHits = 1e6;
    W.raten.ms = Infinity;
    W.reset(M.orte[i].node, i);
    W.arrival.hold = true;
    p.s = p.v = p.speed = 0;
    p.x = W.trip.x;
    M.course.inst.fill(W.trip, 0, null);
    M.xxl.auto = false;
    M.xxl.warp(0);
    if (nach) M.xxl.target(nach);
    if (ab) M.xxl.warp(ab);
    M.xxl.auto = true;
    g.battery = 1;
    M.rain(o.regen || 0);
    M.xxl.choose(o.bleib ? 'stay' : null);
    if (o.uhr != null) g.clock = o.uhr;
    if (o.schnee) g.kalender = { ...g.kalender, los: -9 };
    if (o.bau) g.bau.next = 0;
    M.step(0.2, 1 / 30);
    W.raten.ms = 4;
    p.v = p.speed = 22;
    B.fahrt = `${von}>${nach}`;
  };
  const SCHAERFEN = [0.88, 1, 1.12, 1.25]; // Bildpunkte je Punkt der Seite (Option schaerfe)
  const fahre = async (von, nach, ab, bis, o) => {
    const { M } = B;
    const [ob, fa, ka] = B.pruefer;
    const p = M.game.player;
    const { takt = 16.7, dt = 1 / 60, karten: jedes = 0, luft = 1, ziele = 0, schaerfe = 0, ohneOben, ohneFarbe, nurOben } = o;
    B.hin(von, nach, ab, o);
    for (const x of B.pruefer) x.neu();
    let steht = 0;
    let t = performance.now();
    for (let q = 0; !B.halt && M.state === 'drive' && p.s < bis && steht < 300; q++) {
      while (takt && performance.now() < t);
      t = Math.max(t + takt, performance.now());
      B.vor?.(q);
      if (M.paused) M.resume(); // (ein Klick neben die Seite hält das Spiel an)
      if (ziele && q % ziele === ziele - 1) M.xxl.target(M.orte[Math.floor(B.w.Math.random() * M.orte.length)].name);
      if (schaerfe && q % schaerfe === schaerfe - 1) B.dichte = SCHAERFEN[Math.floor(B.w.Math.random() * SCHAERFEN.length)];
      ka.vor();
      const R = M.renderer;
      const { render } = R;
      if (nurOben) R.render = () => {};
      try { M.step(dt, dt); } finally { R.render = render; }
      steht = p.speed < 0.5 ? steht + 1 : 0;
      M.game.battery = Math.max(M.game.battery, 0.5);
      if (!nurOben && (!ohneFarbe || jedes)) fa.nach();
      if (jedes && q % jedes === 0) ka.paar(B.letztes, fa);
      if (!ohneOben) ob.nach();
      B.n++;
      B.stand = `${B.fahrt} ${Math.round(p.s)} ${M.trip.section.kind} ${Math.round(p.speed * 3.6)} | ${B.n} Bilder`;
      if (q % luft === 0) await abgeben();
    }
  };
  B.los = async (plan, o = {}) => {
    B.halt = false;
    for (const [von, nach, ab = 0, bis = Infinity] of plan) {
      try { await fahre(von, nach, ab, bis, o); } catch (e) { B.funde.push({ art: 'fehler', z: 0, mal: 1, fahrt: `${von}>${nach}`, wo: { s: 0 }, wer: String(e.stack || e).slice(0, 300) }); }
      if (B.halt) break;
    }
    B.stand = `FERTIG ${B.stand}`;
  };
  B.liste = (n = 20, art = '', ohne = 'rand') => JSON.stringify({
    stand: B.stand, karten: B.karten, funde: B.funde.length,
    top: B.funde.map((e, i) => ({ i, ...e, px: undefined })).filter((e) => e.art.includes(art) && !(ohne && e.art.includes(ohne))).sort((a, b) => b.z * b.mal - a.z * a.mal).slice(0, n)
      .map((e) => [e.i, e.art, e.k, `${e.z}×${e.mal}`, e.bb?.join(' '), e.fahrt, e.wo.s, e.wo.art, e.wer].join(' · ')),
  }, null, 0);
  const blatt = (b, h) => {
    let c = document.getElementById('blitz');
    if (!c) {
      c = document.createElement('canvas');
      c.id = 'blitz';
      c.style.cssText = 'position:fixed;left:0;top:0;z-index:9;background:#000';
      document.body.append(c);
    }
    c.width = b;
    c.height = h;
    return c.getContext('2d');
  };
  B.weg = () => document.getElementById('blitz')?.remove();
  B.zeig = (i) => {
    const e = B.funde[i];
    if (!e?.px) return 'ohne Bilder: __blitz.nachfahren(…)';
    const [b, h] = e.mass || B.masse;
    const x = blatt(b * e.px.length, h);
    e.px.forEach((d, q) => {
      const im = x.createImageData(b, h);
      for (let y = 0; y < h; y++) im.data.set(d.subarray((h - 1 - y) * b * 4, (h - y) * b * 4), y * b * 4);
      x.putImageData(im, q * b, 0);
    });
    return JSON.stringify({ ...e, px: undefined });
  };
  // Fund ohne Bilder: von ab bis zur Stelle s noch einmal fahren und k Bilder davor, dort und danach groß zeigen, wie der Fahrer es sieht
  B.nachfahren = (von, nach, ab, s, k, [x0, y0, x1, y1], o = {}) => {
    const { M } = B;
    const p = M.game.player;
    const dt = o.dt || 1 / 60;
    B.hin(von, nach, ab, o);
    const L = [];
    let da = -1;
    for (let q = 0; q < 6000 && (da < 0 || L.length <= da + k); q++) {
      B.vor?.(q);
      M.step(dt, dt);
      const c = document.createElement('canvas');
      c.width = 1920;
      c.height = 1080;
      c.getContext('2d').drawImage(M.renderer.domElement, 0, 0, 1920, 1080);
      L.push([c, p.s]);
      if (da < 0 && p.s >= s - 0.006) da = L.length - 1;
      if (da < 0 && L.length > k) L.shift();
    }
    const r = o.rand ?? 60;
    const [X, Y] = [Math.max(0, x0 - r), Math.max(0, y0 - r)];
    const [bb, hh] = [Math.min(1920, x1 + r) - X, Math.min(1080, y1 + r) - Y];
    const f = Math.min(636 / bb, 536 / hh);
    const x = blatt(1920, 1080);
    [da - k, da, da + k].forEach((i, j) => { if (L[i]) x.drawImage(L[i][0], X, Y, bb, hh, j * 640, 0, bb * f, hh * f); });
    x.drawImage(L[da][0], 0, 0, 1920, 1080, 0, 540, 960, 540);
    x.strokeStyle = '#f0f';
    x.lineWidth = 2;
    x.strokeRect(x0 / 2, 540 + y0 / 2, (x1 - x0) / 2, (y1 - y0) / 2);
    return [da - k, da, da + k].map((i) => L[i]?.[1].toFixed(2)).join(' ');
  };
})();
