// Flackern auf der echten Grafikkarte Flächen, die fast gleich tief liegen?
//
// aufblitzen-geraet.js meldet, was wenige Bilder lang da oder weg ist. Tauschen zwei Flächen in fast jedem Bild die Plätze,
// hält es das für etwas, das vorbeizieht, und meldet nichts. So war es am 31.12.2026 in Portland: Ein Riesenplakat verlor bei
// Tempo 50 zehn Sekunden lang immer wieder ein Stück (#534), die alte Probe fand an 13 Orten nichts. Diese Probe zeichnet
// dasselbe Bild zweimal hintereinander, dazwischen rückt der Wagen nur um etwa einen Millimeter weiter. Was dabei springt,
// liegt zu dicht beieinander: Die Tiefe hat 24 Bit, je früher das Bild beginnt (camera.near), desto gröber wird sie weit hinten.
//
// So läuft sie: auf dem Gerät https://origamihase.github.io/racer/style.css?debug öffnen (kein zweites Spiel daneben), Fenster
// 1920 × 1080, in der Konsole zuerst aufblitzen-geraet.js, dann diese Datei ausführen und dann
//   await __blitz.laden(17, 1920, 1080, { quality: 'hoch' })   frisches Spiel, stumm; Spielstände bleiben unberührt
//   __zitter.eichen()                                          Gegenprobe: ohne Testflächen etwa 0, mit ihnen viele Punkte
//   __zitter.los(['Portland', 'Warschau'])                     je Ort eine Fahrt von 600 m vor bis 120 m hinter dem Platz
//   __zitter.liste()                                           Stand und Funde, größter zuerst; `__zitter.halt = true` hält an.
//                                                              Vergleichen lassen sich nur Fahrten mit derselben Bildgröße (bild)
//   __zitter.zeig('Portland')                                  der größte Fund dort: Bild, dasselbe Bild noch einmal, Punkte
// Auch bei los(orte, …): von (Startort, sonst der nächste im selben Land), davor (Meter), jede (alle so viele Bilder eine
// Probe, sonst 8 ≈ 2 m), uhr (Minuten ab Mitternacht), regen 0 … 1, near (statt des Werts im Spiel; zum Vergleichen beide
// Fahrten mit near, denn dann wird jedes Bild eigens gezeichnet, auch die Spiegel). liste() nennt je Fahrt den Wert, mit dem
// das letzte Bild wirklich entstand, und die Bildgröße.
// Schneidet ein weiter hinten beginnendes Bild am Wagen etwas ab? __zitter.schnitt(0.25, 0.5) zeichnet das Bild von jetzt mit
// beiden Werten und nennt die größten Felder, die sich ändern (1.024 Punkte: alles ist anders; zweimal derselbe Wert: 0).
//
// Gemeldet werden Bildpunkte, die um mehr als STUFEN springen und deren vier Nachbarn es auch tun, gesammelt in Feldern von
// 32 × 32 Punkten. Zu jedem Feld gehören die Flächen dort (Name, Entfernung) und ihr Abstand in Millimetern. Bäume, Verkehr und
// Menschen zählen nicht, die bewegen sich von selbst. Die Kabine links unten (Facecam) auch nicht.
(() => {
  const STUFEN = 24;
  const FELD = 32;
  const MIN = 5; // so viele Punkte braucht ein Feld
  const BEWEGT = /conifer|birke|decid|Bewuchs|Gegenverkehr|Menschen|Fans|Verkehr|Leben|Vogel|Rauch|Wolke/;
  const B = window.__blitz;
  const Z = (window.__zitter = { stand: 'bereit', halt: false, fahrten: [], bilder: new Map() });
  const warte = (ms) => new Promise((r) => { setTimeout(r, ms); });

  // Zwei Bilder und die Punkte, die zwischen ihnen springen. Erst nach laden() gibt es das Spiel, darum je Aufruf
  let S = null;
  const geraet = () => {
    const M = B.M;
    const gl = M.renderer.getContext();
    const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    if (S?.M === M && S.w === w && S.h === h) return S;
    const strahl = new M.THREE.Raycaster();
    strahl.far = 1500;
    S = { M, gl, w, h, strahl, paar: [0, 1].map(() => new Uint8Array(w * h * 4)), maske: new Uint8Array(w * h) };
    return S;
  };
  const lies = (n) => {
    const { M, gl, w, h, paar } = geraet();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, paar[n]);
    M.renderer.resetState();
    const e = M.camera.projectionMatrix.elements;
    S.near = +(e[14] / (e[10] - 1)).toFixed(3);
  };
  // Dasselbe Bild mit einem anderen near. Beim Fahren setzt das Spiel den Wert in jedem Schritt neu (kameras.js setFov), darum
  // gilt er nur für dieses eine Bild, und danach steht wieder der alte da
  const liesMit = (near, n) => {
    const { M } = geraet();
    const c = M.camera;
    const alt = c.near;
    const setze = (wert) => { c.near = wert; c.updateProjectionMatrix(); };
    setze(near);
    try {
      M.redraw();
      lies(n);
    } finally {
      setze(alt);
    }
  };
  const vergleich = () => {
    const { w, h, paar: [a, b], maske } = geraet();
    const [ganzA, ganzB] = [a, b].map((x) => new Uint32Array(x.buffer));
    maske.fill(0);
    for (let i = 0; i < w * h; i++) {
      if (ganzA[i] === ganzB[i]) continue;
      const j = i * 4;
      if ([0, 1, 2].some((k) => Math.abs(a[j + k] - b[j + k]) > STUFEN)) maske[i] = 1;
    }
    const felder = new Map();
    let punkte = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!(maske[i] & maske[i - 1] & maske[i + 1] & maske[i - w] & maske[i + w])) continue;
      const oben = h - 1 - y;
      if (x < 0.234 * w && oben > 0.73 * h) continue; // die Facecam
      punkte++;
      const k = Math.floor(oben / FELD) * 1000 + Math.floor(x / FELD);
      const f = felder.get(k) ?? { n: 0, x: 0, y: 0 };
      felder.set(k, { n: f.n + 1, x: f.x + x, y: f.y + oben });
    }
    return { punkte, felder: [...felder.values()].map((f) => ({ n: f.n, x: Math.round(f.x / f.n), y: Math.round(f.y / f.n) })).sort((u, v) => v.n - u.n).slice(0, 8) };
  };
  const probe = (near) => {
    for (const n of [0, 1]) {
      geraet().M.step(1e-4, 1e-4);
      if (near) liesMit(near, n);
      else lies(n);
    }
    return vergleich();
  };

  // Welche Flächen liegen dort? Nur was wirklich gezeichnet wird, Nah- und Fernform stecken beide in der Szene
  const kette = (o) => (o ? [o, ...kette(o.parent)] : []);
  const treffer = (netze, x, y, n) => {
    const { M, w, h, strahl } = geraet();
    strahl.camera = M.camera;
    strahl.layers.mask = M.camera.layers.mask;
    strahl.setFromCamera(new M.THREE.Vector2(((x + 0.5) / w) * 2 - 1, 1 - ((y + 0.5) / h) * 2), M.camera);
    return strahl.intersectObjects(netze, false).filter((t) => t.distance > 2.5 && kette(t.object).every((o) => o.visible)).slice(0, n).map((t) => {
      const normale = t.face?.normal?.clone().transformDirection(t.object.matrixWorld);
      return { d: t.distance, quer: normale ? Math.abs(normale.dot(strahl.ray.direction)) : 1, name: kette(t.object).map((o) => o.name).filter(Boolean).slice(0, 3).join(' in ') };
    });
  };
  const wer = (x, y) => {
    const { M } = geraet();
    const netze = [];
    M.scene.traverseVisible((o) => { if (o.isMesh && o.material?.colorWrite !== false && (o.layers.mask & M.camera.layers.mask)) netze.push(o); });
    // Abstand der beiden vordersten Flächen, senkrecht gemessen, die Mitte aus neun Strahlen um die Stelle
    const mm = [];
    for (const dx of [-2, 0, 2]) for (const dy of [-2, 0, 2]) {
      const [a, b] = treffer(netze, x + dx, y + dy, 2);
      const l = b ? (b.d - a.d) * a.quer * 1000 : 0;
      if (l > 0.05 && l < 400) mm.push(l);
    }
    mm.sort((u, v) => u - v);
    return { flaechen: treffer(netze, x, y, 3).map((t) => ({ name: t.name, d: +t.d.toFixed(1) })), mm: mm.length ? +mm[mm.length >> 1].toFixed(1) : null };
  };
  // Ausschnitt um einen Punkt, fünffach vergrößert: beide Bilder und daneben die springenden Punkte in Pink
  const ausschnitt = (x, y) => {
    const { w, h, paar, maske } = geraet();
    const [bw, bh, f] = [120, 84, 5];
    const [c, t] = [document.createElement('canvas'), document.createElement('canvas')];
    [c.width, c.height, t.width, t.height] = [bw * f * 3, bh * f, bw, bh];
    const [gross, klein] = [c.getContext('2d'), t.getContext('2d')];
    gross.imageSmoothingEnabled = false;
    const [x0, y0] = [Math.max(0, Math.min(w - bw, x - bw / 2)), Math.max(0, Math.min(h - bh, y - bh / 2))];
    for (let n = 0; n < 3; n++) {
      const bild = klein.createImageData(bw, bh);
      for (let v = 0; v < bh; v++) for (let u = 0; u < bw; u++) {
        const i = (h - 1 - y0 - v) * w + x0 + u;
        const farbe = n === 2 && maske[i] ? [255, 0, 255] : paar[Math.min(n, 1)].subarray(i * 4, i * 4 + 3);
        bild.data.set([...farbe, 255], (v * bw + u) * 4);
      }
      klein.putImageData(bild, 0, 0);
      gross.drawImage(t, n * bw * f, 0, bw * f, bh * f);
    }
    return c;
  };

  /** Der Wagen steht davor Meter vor dem Brunnenplatz von nach und fährt mit Tempo 50. Gibt den Abschnitt zurück. */
  const hin = (von, nach, { davor = 600, uhr = 600, regen = 0 }) => {
    const { M } = geraet();
    const [W, g] = [M.welt, M.game];
    const p = g.player;
    const [i, z] = [von, nach].map((n) => M.orte.findIndex((o) => o.name === n));
    if (i < 0 || z < 0) throw new Error(`Den Ort gibt es nicht: ${i < 0 ? von : nach}`);
    if (M.paused) M.resume();
    Object.assign(g.traffic, { work: null });
    g.endless = true;
    g.T.bid = 999;
    W.raten.ms = Infinity;
    W.reset(M.orte[i].node, i);
    W.arrival.hold = true;
    p.s = p.v = p.speed = 0;
    p.x = W.trip.x;
    M.course.inst.fill(W.trip, 0, null);
    M.xxl.auto = false;
    M.xxl.warp(0);
    M.xxl.target(nach);
    let sec = null;
    for (let k = 0; k < 12 && !(sec && sec.spotS - M.trip.s < davor + 300); k++) {
      M.xxl.warpTo('spot', davor, 60000);
      Object.assign(p, { battery: 100, empty: false });
      sec = M.trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === z && c.spotS !== undefined && !c.start && c.s1 > M.trip.s);
    }
    if (!sec) throw new Error(`Kein Weg von ${von} nach ${nach}`);
    M.xxl.auto = true;
    M.xxl.choose(null);
    M.rain(regen);
    g.clock = uhr;
    M.step(0.2, 1 / 30);
    W.raten.ms = 4;
    sec.spotDone = true; // keine Folge am Brunnen, er fährt durch
    p.v = p.speed = 13.9;
    return sec;
  };
  const nachbar = (n) => {
    const { M } = geraet();
    const z = M.orte.find((o) => o.name === n);
    const weit = (o) => Math.hypot((o.lat - z.lat) * 1.6, o.lon - z.lon);
    return M.orte.filter((o) => o !== z && o.cc === z?.cc).sort((a, b) => weit(a) - weit(b))[0]?.name;
  };
  const fahrt = async (ort, o) => {
    const anfang = geraet();
    const { M } = anfang;
    const p = M.game.player;
    const sec = hin(o.von ?? nachbar(ort), ort, o);
    const e = { ort, near: null, bild: [anfang.w, anfang.h], proben: 0, funde: [] };
    Z.fahrten.push(e);
    let steht = 0;
    for (let n = 1; !Z.halt && geraet() === anfang && M.state === 'drive' && p.s < sec.spotS + 120 && steht < 300; n++) {
      if (M.paused) M.resume();
      M.rain(o.regen ?? 0);
      Object.assign(p, { battery: 100, empty: false, maxHits: 1e6 });
      M.step(1 / 60, 1 / 60);
      steht = p.speed < 0.5 ? steht + 1 : 0;
      if (n % 6 === 0) {
        await warte(0);
        if (Z.halt || geraet() !== anfang) break; // (nur hier kann sich das Fenster ändern)
      }
      if (n % (o.jede ?? 8)) continue;
      e.proben++;
      const { felder: alle } = probe(o.near);
      e.near = S.near;
      const felder = alle.filter((f) => f.n >= MIN).map((f) => ({ ...f, ...wer(f.x, f.y) })).filter((f) => f.flaechen.length && !f.flaechen.slice(0, 2).some((t) => BEWEGT.test(t.name)));
      const punkte = felder.reduce((s, f) => s + f.n, 0);
      if (punkte) {
        if (punkte > Math.max(0, ...e.funde.map((f) => f.punkte))) Z.bilder.set(ort, ausschnitt(felder[0].x, felder[0].y));
        e.funde.push({ vor: Math.round(sec.spotS - p.s), punkte, felder });
      }
      Z.stand = `${ort}: noch ${Math.round(sec.spotS - p.s)} m, ${e.funde.length} von ${e.proben} Proben mit Fund`;
    }
    e.ende = `${geraet() === anfang ? M.state : 'Fenster geändert'}, ${Math.round(sec.spotS - p.s)} m vor dem Platz`;
  };

  Z.los = async (orte, o = {}) => {
    Z.halt = false;
    for (const ort of orte) {
      if (Z.halt) break;
      try {
        await fahrt(ort, o);
      } catch (f) {
        Z.fahrten.push({ ort, near: null, bild: null, proben: 0, funde: [], ende: `${f.message}` });
      }
    }
    Z.stand = 'fertig';
    return Z.liste();
  };
  Z.liste = () => ({
    stand: Z.stand,
    orte: Z.fahrten.map((e) => {
      const groesster = [...e.funde].sort((a, b) => b.punkte - a.punkte)[0];
      return { ort: e.ort, near: e.near, bild: e.bild, proben: e.proben, mitFund: e.funde.length, punkte: e.funde.reduce((s, f) => s + f.punkte, 0), ende: e.ende, groesster: groesster && { vor: groesster.vor, punkte: groesster.punkte, ...groesster.felder[0] } };
    }).sort((a, b) => b.punkte - a.punkte),
  });
  Z.zeig = (ort) => {
    const c = Z.bilder.get(ort);
    if (!c) return `${ort}: kein Fund`;
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:9';
    c.onclick = () => c.remove();
    document.body.append(c);
    return `${ort}: Klick aufs Bild schließt es`;
  };
  Z.schnitt = (a, b) => {
    const near = [a, b].map((wert, n) => {
      liesMit(wert, n);
      return S.near;
    });
    return { near, ...vergleich() };
  };
  /**
   * Misst die Probe überhaupt etwas? Zwei Tafeln voraus, ein Fünftel dessen auseinander, was die Tiefe dort noch trennt, müssen
   * springen. Ohne sie ist das Bild ruhig. Drei Entfernungen, denn vor einer Tafel kann gerade ein Haus oder ein Wagen stehen.
   */
  Z.eichen = () => {
    const { M } = geraet();
    const T = M.THREE;
    for (let i = 0; i < 40; i++) M.step(1e-4, 1e-4); // (nach dem Laden blendet noch etwas ein)
    const ohne = probe().punkte;
    const nach = M.camera.getWorldDirection(new T.Vector3());
    const mit = [12, 20, 30].map((weit) => {
      const tafeln = new T.Group();
      for (const [farbe, z] of [[0xffffff, 0], [0xff0000, (0.2 * weit * weit) / (M.camera.near * 2 ** 24)]]) {
        const t = new T.Mesh(new T.PlaneGeometry(weit / 2, weit / 4), new T.MeshBasicMaterial({ color: farbe }));
        t.position.z = z;
        tafeln.add(t);
      }
      tafeln.position.copy(M.camera.getWorldPosition(new T.Vector3())).addScaledVector(nach, weit);
      tafeln.rotation.set(0.02, Math.atan2(-nach.x, -nach.z) + 0.05, 0);
      M.scene.add(tafeln);
      const { punkte } = probe();
      tafeln.removeFromParent();
      return punkte;
    });
    return { ohne, mit, gut: Math.max(...mit) > 200 && Math.max(...mit) > 20 * ohne };
  };
})();
