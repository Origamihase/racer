// Freie Sicht, der Browser-Teil der Prüfung: löst im laufenden Spiel jede Einblendung aus, misst ihren Kasten gegen
// die freie Sicht (src/ui/sicht.js) und gegen die übrigen Teile des HUD und gibt eine Tabelle zurück.
//
// So läuft sie: docs/index.html?debug öffnen (für die Reise ?debug&xxl), eine Fahrt starten, dann diese Datei in der
// Seite ausführen (Konsole oder der Bild-Treiber: „js:tools/sicht-check.js“) und __sichtCheck() rufen – in jeder
// Ansicht (__MA.view = 'cockpit' | 'drone') und Fenstergröße, die geprüft werden soll. Der Hinweis des ersten Starts
// wird mitgemessen, solange er steht (dazu vor dem Start localStorage.removeItem('mini-adam-so-steuerst-du')).
// Rückgabe: { format, view, free, rows: [{ was, platz, kasten, frei, andere, instrumente }], fehler }.
// „frei“: berührt die freie Sicht nicht (die gekauften Abdeckungen dürfen es, mit Namen, und was nur im Stand zu sehen
// ist: die Bauchbinde der Folge BrunnenTV – Besitzer 09.12.2026: „BrunnenTV findet nicht während der Fahrt statt.“,
// main.js hält den Wagen dort an, p.speed = 0). „andere“: was der Kasten
// sonst überdeckt (leer = nichts). „instrumente“: Innenspiegel, Mittelbildschirm (Cockpit) oder der eigene Wagen
// (Drohne) unter dem Kasten – kein Fehler, aber es steht da.
(() => {
  const M = window.__MA;
  const { ui, game: g, sicht: S } = M;
  const $ = (sel, root = document) => root.querySelector(sel);
  const shown = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const box = (e) => {
    const r = e.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  };
  const fmt = (r) => [r.left, r.top, r.right, r.bottom].map(Math.round).join(',');
  // Schrift, die seitlich aus dem Kasten ihrer Einblendung ragt (was ein Teil darin absichtlich abschneidet, zählt
  // nicht): In 667 × 375 mit Touch stand „mit Herrn Schönnbrun“ rechts neben der Bauchbinde von BrunnenTV, dort fehlte
  // eine Stelle zum Umbrechen (Code-Audit 11 R38-R1). Gibt den ersten solchen Text zurück, sonst null.
  const ragt = (e) => {
    const r = e.getBoundingClientRect();
    const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode()); ) {
      if (!n.nodeValue.trim() || !shown(n.parentElement)) continue;
      let clip = false;
      for (let p = n.parentElement; p && p !== e; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') clip = true;
      if (clip) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 1 && (q.left < r.left - 1 || q.right > r.right + 1)) return n.nodeValue.trim().slice(0, 30);
    }
    return null;
  };
  // Animationen ans Ende (Einfliegen, Aufploppen), endlose bleiben stehen: gemessen wird die Ruhelage
  const settle = () => {
    for (const a of document.getAnimations()) {
      try {
        if (a.effect.getComputedTiming().iterations === Infinity) a.currentTime = 0;
        else if (a.animationName === 'elsafly') a.currentTime = 2500;
        else a.finish();
      } catch (e) {
        /* läuft schon nicht mehr */
      }
    }
  };
  // Die längsten Sätze, die das Spiel spricht (tools/sicht-test.mjs prüft, dass in den Daten keiner länger ist), und
  // die Sprachdurchsage, die am meisten Zeilen braucht: BREIT bricht ungünstiger um als die längste
  const LONG = {
    nomi: 'Entschuldigung. Der automatische Scheibenwischer ist noch in der Beta. Bitte nicht wundern.',
    studio: 'Ruhige Lage. Der Chat hält schon ein paar Dreien bereit, falls wieder nach einer Zahl gefragt wird.',
    durchsage: 'Treffen sich zwei Scheibenwischer. Fragt der eine: Na, wie läuft’s? Sagt der andere: Hin und her.',
    megafon: 'Achtung! Hier fährt ein Plüschmann. Bitte nicht streicheln!',
  };
  // Mini Adams längster Satz beim Mitleidskauf (MARKT_SZENE, data-platzladen.js LADEN_SZENE; sicht-test vergleicht)
  const AM_STAND = 'Ich kaufe ein USB-Kabel, weil ich das zum zehnten Mal irgendwie verranzt habe …';
  const BREIT = 'Achtung, Achtung. Der automatische Scheibenwischer befindet sich weiterhin in der Beta-Phase.';
  // OMIs Gruß beim Losfahren (scenes/start.js CHARGE_LINES.greet), der in den ersten Sekunden neben „So steuerst du“ steht
  const GRUSS = 'Hallo Mini Adam! Akku voll, gute Fahrt!';
  const TIPP = '🤑 Bieterduell: Bananensaftkönig gegen Satelliten_FFM';
  const RAHMEN = { rosen: 9, pappkarton: 8, haelfte: 3.5, elsa: 6, kuerbis: 8, lego: 8, keinerechte: 8 };

  // Alle Durchsagen in der engsten Stufe. Die Kästen zusammen einfügen und dann
  // messen, damit der Browser das Layout nur einmal berechnen muss.
  window.__durchsagenCheck = (texte) => {
    ui.reset();
    ui.layout();
    ui.update(0.11, g);
    ui.durchsage('Fräulein Kassandra', BREIT, 9, 'Bananensaftkönig');
    ui.layout();
    settle();
    const free = S.freeView(innerWidth, innerHeight, { touch: true, narrow: ui.hud.classList.contains('hud-narrow') });
    const neben = [ui.infoEl, ui.chatEl, ui.hintEl, ...document.querySelectorAll('.touch button, .touch .tc-hint')].filter(shown).map(box);
    const fehler = [];
    const pruefe = (el, was) => {
      const r = box(el);
      const schrift = $('.sub-text', el);
      if (!shown(el) || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth ||
          S.overlap(r, free) || neben.some((q) => S.overlap(r, q)) || ragt(el) ||
          (schrift && (r.top < free.bottom || parseFloat(getComputedStyle(schrift).fontSize) < 11))) {
        fehler.push(was + ' (' + fmt(r) + ')');
      }
    };
    // Erst die echte Größenwahl, dann die engste Stufe für jeden Text.
    pruefe(ui.naviEl, 'Navi-Zeile');
    if (ui.naviMax > ui.topStrip.offsetWidth + 1) fehler.push('Navi rechnet mit ' + ui.naviMax + ' statt ' + ui.topStrip.offsetWidth + ' px');
    pruefe(ui.subEl, BREIT);
    const stapel = document.createDocumentFragment();
    const liste = texte.map((text) => {
      const streifen = ui.subEl.parentElement.cloneNode(false);
      const sub = ui.subEl.cloneNode(true);
      sub.classList.add('eng', 'enger');
      sub.style.animation = 'none';
      $('.sub-text', sub).textContent = '»' + text + '«';
      streifen.append(sub);
      stapel.append(streifen);
      return sub;
    });
    ui.hud.append(stapel);
    try {
      liste.forEach((sub, i) => pruefe(sub, texte[i]));
      return fehler;
    } finally {
      for (const sub of liste) sub.parentElement.remove();
      ui.tickLines(120);
    }
  };

  // guthaben: So viel Geld hat er während der Folge mit Wertung (sonst seins). Ein langer Betrag bricht im Info-Feld um. Auf
  // einem frischen Spielstand fehlten der Bauchbinde in 568 × 320 nur ein, zwei Pixel, und die Safari-Probe schlug nur
  // manchmal an (#541).
  window.__sichtCheck = ({ guthaben = g.save.wallet } = {}) => {
    const W = innerWidth;
    const H = innerHeight;
    const drone = document.body.classList.contains('drone');
    const touch = matchMedia('(pointer: coarse)').matches;
    // (erst das HUD auf dieses Fenster legen, dann lesen, ob der Streifen unter den Feldern steht: Gleich nach
    // setViewportSize hat die Seite ihr resize oft noch nicht bekommen, und hud-narrow war noch die des vorigen Formats –
    // in der CI stand 1280 × 720 so mit der freien Sicht von 360 × 740 da; Code-Audit 11 R3-W2)
    ui.layout();
    const narrow = ui.hud.classList.contains('hud-narrow');
    let free = S.freeView(W, H, { touch, narrow });
    const parts = drone ? { 'der eigene Wagen': S.droneCar(W, H) } : (({ mirror, screen }) => ({ Innenspiegel: mirror, Mittelbildschirm: screen }))(S.cockpitParts(W, H));
    const rows = [];
    let fehler = 0;
    // Die Bildrate (F8, ui/bildrate.js) steht während der ganzen Prüfung da, so breit wie sie wird: Sie ist an, während
    // jemand fährt und misst, also mit jeder Einblendung zusammen. (Code-Audit 11 R72-A3, 24.12.2026: Sie stand unten in
    // der Mitte, in Auto und Drohne auf jedem Untertitel – in 960 × 540 fehlte die halbe zweite Zeile.)
    // (Für das Spiel hat dabei niemand eine Taste gedrückt: Sonst gälte ein Handy danach als Tastatur, und seine Tipps
    // nennten deren Tasten – so lang, dass die Karte in 600 × 300 an die Hupe stieß. Browser-Probe zu PR 440, 24.12.2026)
    const f8 = () => {
      const { input } = M;
      const { lastDevice, anyKey } = input;
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F8', key: 'F8' }));
      Object.assign(input, { lastDevice, anyKey });
    };
    const rate = () => $('#bildrate');
    const rateWarAn = !!rate();
    if (!rateWarAn) f8();
    if (rate()) rate().textContent = '144 FPS · 3840 × 2160';
    // feste Teile, auf denen nichts liegen darf (die Facecam nur, wo sie stehen könnte)
    const fixed = () => {
      const f = { 'Info-Feld': box(ui.infoEl) };
      if (shown(rate())) f['Bildrate (F8)'] = box(rate());
      if (shown(ui.chatEl)) f.Chat = box(ui.chatEl);
      // Tacho und Navi-Karte der Drohnenansicht (ui/drone-hud.js): auch darauf liegt nichts
      if (drone && shown(ui.droneHud.el)) f['Tacho und Karte'] = box(ui.droneHud.el);
      // (unter der abgedeckten linken Bildhälfte steht sie nicht: Dort darf liegen, was will)
      const fc = !drone && ui.facecamTarget();
      if (fc && !fc.covered) f.Facecam = { left: fc.x, top: fc.y, right: fc.x + fc.w, bottom: fc.y + fc.h };
      document.querySelectorAll('.touch button, .touch .tc-hint').forEach((b, i) => {
        if (shown(b)) f['Touch-Knopf ' + (b.textContent.trim() || i)] = box(b);
      });
      return f;
    };
    /**
     * Misst die Kästen list = [[Name, Platz, Element, { on: worauf er liegen darf · cover: gekaufte Abdeckung · stand:
     * nur zu sehen, solange der Wagen steht (darf in die freie Sicht, nicht auf andere Teile) · edge: Rahmen am Rand
     * (liegt unter dem HUD, zählt nur gegen die freie Sicht) · optional: darf fehlen }]].
     */
    const measure = (szene, list) => {
      ui.layout();
      settle();
      const fix = fixed();
      const live = list.filter(([, , e]) => shown(e)).map(([was, platz, e, o = {}]) => ({ was, platz, e, r: box(e), o }));
      for (const x of live) {
        const frei = !S.overlap(x.r, free);
        const andere = [];
        const under = (o) => o.cover || o.edge;
        if (!under(x.o)) {
          for (const [name, r] of Object.entries(fix)) if (name !== x.was && !(x.o.on || []).includes(name) && S.overlap(x.r, r)) andere.push(name);
          for (const y of live) if (y !== x && !under(y.o) && S.overlap(x.r, y.r)) andere.push(y.was);
        }
        const raus = ragt(x.e);
        if (raus) andere.push(`Schrift „${raus}“ ragt aus dem Kasten`);
        const instrumente = Object.entries(parts).filter(([, r]) => S.overlap(x.r, r)).map(([n]) => n);
        const ok = (frei || !!x.o.cover || !!x.o.stand) && !andere.length && x.r.left >= -0.5 && x.r.top >= -0.5 && x.r.right <= W + 0.5 && x.r.bottom <= H + 0.5;
        if (!ok && !x.o.cover) fehler++;
        rows.push({ szene, was: x.was, platz: x.platz, kasten: fmt(x.r), frei: x.o.cover ? 'Abdeckung' : x.o.stand && !frei ? 'im Stand' : frei, andere, instrumente, ok: ok || !!x.o.cover });
      }
      for (const [was, , e, o = {}] of list) if (!shown(e) && !o.optional) (fehler++, rows.push({ szene, was, platz: 'NICHT ZU SEHEN', kasten: '', frei: false, andere: [], instrumente: [], ok: false }));
    };
    const clear = () => {
      ui.reset();
      ui.jobs(g.jobs);
      g.left.open = false;
      ui.setTurn(null);
      ui.update(0.11, g);
    };
    const hint = shown(ui.hintEl);
    // (mit dem, was in seinen ersten Sekunden sonst noch steht: Navi-Zeile und OMIs Gruß – Audit 11, Befund B7: hochkant
    // lag die Karte über der Navi-Zeile, mit Tastatur über dem Untertitel)
    if (hint) {
      ui.nomi(GRUSS, 6);
      measure('erster Start', [['So steuerst du', S.HOMES.steuerung, ui.hintEl, { on: ['Facecam', 'Chat'] }], ['Navi-Zeile', S.HOMES.navi, ui.naviEl], ['Untertitel nomi', S.HOMES.untertitel, ui.subEl]]);
    }
    ui.hintEl.classList.add('hidden');

    // 0) die festen Felder: Info-Feld (mit fünfstelliger Zuschauerzahl, so breit wie es werden kann) und Chat, Tacho und
    // Navi-Karte der Drohnenansicht in der Spalte des Chats, nie auf ihm (hochkant rückt er darunter)
    clear();
    const zuschauer = g.viewers;
    const zahlen = () => {
      ui.lastHud = 0;
      ui.update(0.11, g);
    };
    g.viewers = 88888;
    zahlen();
    measure('Felder', [['Info-Feld', 'Ecke oben links, nie breiter als seine Spalte', ui.infoEl], ['Chat', 'Ecke oben rechts', ui.chatEl, { optional: true }], ['Bildrate (F8)', S.HOMES.bildrate, rate()]]);
    if (touch && !drone && W >= 540 && H >= 320 && H <= 430) {
      // Der hohe Spielstand darf während der Fahrt keine Taste verdecken. Eine
      // eigene Ansicht der Zahlen lässt den Spielstand und die Steuerung in Ruhe.
      const fahrer = Object.assign(Object.create(g.player), { speed: 215 / 3.6, cruiseSet: 215 / 3.6 });
      const fahrt = Object.create(g, { odometer: { value: 1265000 } });
      Object.assign(fahrt, {
        player: fahrer, viewers: 88888, money: 0,
        save: { ...g.save, wallet: 208871.29, best: { ...g.save.best, reise: 909000 } },
      });
      ui.update(0.11, fahrt);
      measure('Felder', [['Info-Feld', 'Fahrt mit Rekord, Tempomat und langem Guthaben', ui.infoEl]]);
      for (const e of [ui.recordEl, ui.speedEl, ui.cruiseBadge.el, ui.moneyRow]) {
        if (!shown(e) || !e.textContent) {
          fehler++;
          rows.push({ szene: 'Felder', was: 'Fahrt', platz: 'Info-Feld', kasten: '', andere: ['ausgeblendet: ' + e.className], instrumente: [], ok: false });
        }
      }
    }
    g.viewers = zuschauer;
    zahlen();
    clear();
    measure('Tacho und Karte', [['Tacho und Karte', S.HOMES.tacho, ui.droneHud.el, { optional: !drone }]]);

    // 1) Streifen oben, volle Belegung: neues Ziel, Ansage, linke Spur (letzte Sekunden), dann dazu ein Hinweis –
    // auf kleinen Formaten weicht ihm der Spur-Balken
    const compact = S.isCompact(W, H);
    clear();
    ui.naviNews();
    ui.setTurn({ turn: 'right', dist: 300, say: '300 m', head: 'Ausfahrt Frankfurt am Main-Höchst', calm: false });
    Object.assign(g.left, { open: true, timer: 8.4, dur: 60 });
    ui.update(0.11, g);
    const navi = [
      ['Navi-Zeile (neues Ziel)', S.HOMES.navi, ui.naviEl],
      ['Navi-Ansage', S.HOMES.ansage, ui.turnEl, { optional: !drone && !narrow }],
    ];
    measure('Streifen oben, Navi und Spur', [...navi, ['Spur-Balken', S.HOMES.spur, ui.leftLaneEl]]);
    ui.toast(TIPP, 'info');
    ui.toast('🚓 Rechtsfahrgebot missachtet: 10 € Verwarngeld', 'bad');
    ui.update(0.11, g);
    measure('Streifen oben, voll', [...navi, ['Spur-Balken', S.HOMES.spur, ui.leftLaneEl, { optional: compact }], ['Hinweis', S.HOMES.hinweis, $('.toast', ui.noticeEl)]]);
    const first = $('.toast', ui.noticeEl).textContent;
    ui.update(1.3, g);
    const second = $('.toast', ui.noticeEl).textContent;
    // die Warnung wartet nicht hinter dem Tipp: Sie steht nach gut einer Sekunde da
    const order = first.startsWith('🤑') && second.startsWith('🚓');
    if (!order) fehler++;
    rows.push({ szene: 'Reihenfolge', was: 'Warnung löst Tipp ab', platz: first + ' → ' + second, kasten: '', frei: true, andere: [], instrumente: [], ok: order });
    measure('Streifen oben, Warnung', [...navi, ['Spur-Balken', S.HOMES.spur, ui.leftLaneEl, { optional: compact }], ['Hinweis (Warnung)', S.HOMES.hinweis, $('.toast', ui.noticeEl)]]);

    // 1b) die nächste Ausfahrt in der Navi-Ansage, mit den längsten Namen der Karte: allein, mit dem Balken der linken
    // Spur und mit einem Hinweis (Code-Audit 11 R64-A3, 22.12.2026: Neben der Ansage blieb für ihren Namen kein Platz –
    // in 1024 × 768 stand im blauen Schild nur „Nächste Ausfahrt · 350 m“, auf dem Handy ragte die Ansage bis 165 px aus
    // dem Streifen, über den Chat und hochkant aus dem Bild). Gemessen wird der Kasten und wie viele Buchstaben des
    // Namens zu lesen sind; ist mit Balken oder Hinweis gar kein Platz, fehlt das ganze Schild.
    const lesbar = (e) => {
      const st = getComputedStyle(e);
      const c = document.createElement('canvas').getContext('2d');
      c.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const breite = e.getBoundingClientRect().width + 1;
      const t = e.textContent;
      if (c.measureText(t).width <= breite) return t.length;
      let n = t.length - 1;
      while (n > 0 && c.measureText(t.slice(0, n) + '…').width > breite) n--;
      return n;
    };
    for (const [head, say, next] of [
      ['Ausfahrt Rüdersdorf bei Berlin', '713 km', { name: 'Kreuz Wolfsburg/Königslutter', no: 13, kind: 'kreuz', say: '102 km' }],
      ['Autobahnende', '101 km', { name: 'Hamburg-Stillhorn', no: 4, kind: 'ausfahrt', say: '1950 m' }],
    ]) {
      for (const dazu of ['', ' und Spur-Balken', ' und Hinweis']) {
        clear();
        ui.setTurn({ turn: 'exit', dist: 9000, say, head, calm: true, next: { fork: {}, ...next } });
        if (dazu.endsWith('Balken')) Object.assign(g.left, { open: true, timer: 8.4, dur: 60 });
        if (dazu.endsWith('Hinweis')) ui.toast('🚓 Rechtsfahrgebot missachtet: 10 € Verwarngeld', 'bad');
        ui.update(0.11, g);
        const szene = `Nächste Ausfahrt${dazu}`;
        measure(szene, [navi[0], navi[1], ['Spur-Balken', S.HOMES.spur, ui.leftLaneEl, { optional: true }], ['Hinweis', S.HOMES.hinweis, $('.toast', ui.noticeEl), { optional: true }]]);
        if (!shown(ui.turnEl)) continue;
        const n = shown(ui.turnNext) ? lesbar(ui.turnNextText) : null;
        const ok = n === null ? !!dazu : n >= Math.min(6, next.name.length);
        if (!ok) fehler++;
        rows.push({ szene, was: 'Name der nächsten Ausfahrt', platz: n === null ? 'kein Platz' : `${n} von ${next.name.length} Buchstaben`, kasten: n === null ? '' : fmt(box(ui.turnNext)), frei: true, andere: ok ? [] : [`von „${next.name}“ sind ${n ?? 0} Buchstaben zu lesen`], instrumente: [], ok });
      }
    }

    // 2) der längste Hinweis des Spiels unter der Navi-Zeile
    clear();
    ui.toast('📡 Verbindung verloren – alle Handynetze werden neu gebündelt …', 'info');
    measure('langer Hinweis', [['Hinweis', S.HOMES.hinweis, $('.toast', ui.noticeEl)], ['Navi-Zeile', S.HOMES.navi, ui.naviEl]]);

    // 3) Streifen unten: jeder Sprecher mit seinem längsten Satz, BrunnenTV, Kamera
    for (const [who, text] of [...Object.entries(LONG), ['durchsage, die breiteste', BREIT]]) {
      clear();
      if (who.startsWith('durchsage')) ui.durchsage('Fräulein Kassandra', text, 9, 'Bananensaftkönig');
      else if (who === 'megafon') ui.megafon(text, 6, 'Bananensaftkönig');
      else ui[who](text, 6);
      measure('Untertitel ' + who, [['Untertitel ' + who, S.HOMES.untertitel, ui.subEl]]);
    }
    clear();
    // (die Folge läuft im Stand: Bauchbinde und Untertitel stehen dort übereinander und dürfen in die freie Sicht. Facecam
    // und Tacho der Drohnenansicht gibt es darin nicht – die Kamera zeigt den Brunnen –, und von den Touch-Knöpfen nur Pause
    // und Hupe: main.js setzt body.folge, solange der Wagen am Brunnen steht)
    const inFolge = { stand: true, on: ['Facecam', 'Tacho und Karte'] };
    const folge = (an) => document.body.classList.toggle('folge', an);
    folge(true);
    ui.brunnenTV(12, 'Rothenburg ob der Tauber');
    measure('BrunnenTV', [['BrunnenTV', S.HOMES.brunnentv, ui.tvEl, inFolge]]);
    ui.nomi('Sie haben Ihr Ziel erreicht.', 4);
    measure('BrunnenTV und OMI', [['BrunnenTV', S.HOMES.brunnentv, ui.tvEl, { ...inFolge, optional: true }], ['Untertitel nomi', S.HOMES.untertitel, ui.subEl, inFolge]]);
    folge(false);
    // (beim Laden und am Weihnachtsmarkt bleibt nur die Pause, hochkant steht der Untertitel neben ihr: R64-A15)
    document.body.classList.add('szene-halt');
    for (const [who, text] of [['adam', AM_STAND], ['nomi', LONG.nomi]]) {
      clear();
      ui[who](text, 6);
      measure(`Untertitel ${who} im Stand`, [[`Untertitel ${who}`, S.HOMES.untertitel, ui.subEl, inFolge]]);
      const da = [...document.querySelectorAll('.touch button, .touch .tc-hint')].filter(shown).map((b) => b.className).join(' ');
      const nur = touch ? /^t-small t-pause$/.test(da) : !da;
      if (!nur) fehler++;
      rows.push({ szene: `Untertitel ${who} im Stand`, was: 'Touch-Knöpfe', platz: da || 'keine', kasten: '', frei: true, andere: [], instrumente: [], ok: nur });
    }
    document.body.classList.remove('szene-halt');
    clear();
    ui.cameraLabel(drone ? '🎥 Drohne' : '🎥 Cockpit');
    measure('Kamera', [['Kamera-Schildchen', S.HOMES.kamera, ui.cameraHint]]);
    ui.cameraHint.classList.add('hidden');

    // 4) Funkloch, Blitzerfoto
    clear();
    ui.funkloch(true);
    measure('Funkloch', [['Funkloch', S.HOMES.funkloch, shown(ui.chatEl) ? ui.funklochEl : $('.toast', ui.noticeEl), { on: ['Chat'] }]]);
    ui.funkloch(false);
    ui.photo('data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAACAkQBADs=', 137, '14:32');
    ui.photos.pop();
    // (Touch, niedrige und schmale Fenster: auf dem Chat-Feld und, in der Drohnenansicht, auch auf dem Kärtchen darunter;
    // schmal bis 480 px und hochkant bis 900 px auch mit Tastatur – Code-Audit 11 R5-K2, R6-L2)
    measure('Blitzerfoto', [['Blitzerfoto', S.HOMES.foto, ui.photoEl, { on: touch || H <= 560 || W <= 480 || S.portraitNarrow(W, H) ? ['Chat', 'Tacho und Karte'] : [] }]]);
    clear();

    // 5) Rahmen: Hinweis und Streifen an den Rändern; die gekauften Abdeckungen mit Untertitel darüber
    for (const [id, dur] of Object.entries(RAHMEN)) {
      clear();
      const cover = S.COVERS.includes(id);
      ui.rahmen({ id, name: id === 'elsa' ? 'Elsa auf den Bildschirm zaubern' : 'Pappkartonhaufen', price: 2.9, dur }, 'Bananensaftkönig');
      const list = [['Rahmen-Hinweis ' + id, S.HOMES.rahmen, $('.rahmen-caption', ui.rahmenEl)]];
      for (const e of ui.rahmenEl.querySelectorAll('.strip')) if (!e.closest('.corner-only') || e.classList.contains('strip-bottom')) list.push(['Rahmen ' + id + ' ' + e.className.replace(/strip |lego /g, ''), 'Rand', e, { edge: true }]);
      for (const e of ui.rahmenEl.querySelectorAll('.half, .elsa-fly, .boxes')) list.push(['Abdeckung ' + id, 'gekauft, ' + dur + ' s', e, { cover: id }]);
      measure('Rahmen ' + id, list);
      // die Schrift des Rahmens weicht dem HUD aus: Über keinem Schriftzug „© Keine Rechte“, der dasteht, liegt ein Feld
      // des HUD (Navi-Zeile, Live-Chat, Info-Feld …) – gemessen an der Malreihenfolge (elementsFromPoint mit
      // pointer-events für alles) an fünf Punkten je Schriftzug; und es steht noch Schrift da. (Entscheidung des
      // Eigentümers 20.12.2026, Code-Audit 11 R32-Antwort-v: Navi-Zeile und Chat lagen über dem oberen Streifen.)
      if (id === 'keinerechte') {
        settle();
        ui.rahmenFrei?.();
        const pe = document.createElement('style');
        pe.textContent = '* { pointer-events: auto !important; }';
        document.head.append(pe);
        const zu = [];
        let da = 0;
        const deckt = (e) => {
          const cs = getComputedStyle(e);
          return !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor) || e.tagName === 'CANVAS' || e.tagName === 'IMG' || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        };
        for (const sp of ui.rahmenEl.querySelectorAll('.strip.norights > span')) {
          if (!shown(sp)) continue;
          da++;
          const r = sp.getBoundingClientRect();
          for (const [fx, fy] of [[0.06, 0.2], [0.94, 0.2], [0.5, 0.5], [0.06, 0.8], [0.94, 0.8]]) {
            for (const e of document.elementsFromPoint(r.left + fx * r.width, r.top + fy * r.height)) {
              if (e === sp || ui.rahmenEl.contains(e)) break;
              if (deckt(e)) {
                zu.push(`„${sp.textContent}“ bei ${fmt(box(sp))} unter ${e.className || e.tagName}`);
                break;
              }
            }
          }
        }
        pe.remove();
        const okSchrift = !zu.length && da >= 2;
        if (!okSchrift) fehler++;
        rows.push({ szene: 'Rahmen keinerechte Schrift', was: `Rahmen keinerechte: ${da} Schriftzüge zu sehen, keiner unter dem HUD`, platz: 'Rand', kasten: '', frei: true, andere: [...new Set(zu)], instrumente: [], ok: okSchrift });
      }
      if (id === 'rosen') {
        ui.durchsage('Fräulein Kassandra', LONG.durchsage, 9, 'Bananensaftkönig');
        // (in Fenstern unter 1240 px Breite oder bis 560 px Höhe macht die Facecam dem Untertitel Platz, solange ein
        // Rahmen sie nach innen schiebt – dort darf er an ihrer Stelle stehen; nur darüber hält style.css ihre Spalte
        // mit Rahmen frei: @media (min-width: 1240px) and (min-height: 561px), Code-Audit 11 R7-O2)
        // (auf Touch, in schmalen Fenstern bis 480 px und hochkant bis 900 px wartet der Hinweis unten in der Mitte,
        // solange dort jemand spricht: style.css, Code-Audit 11 R4-X1, R6-L2)
        measure('Rahmen und Durchsage', [['Rahmen-Hinweis ' + id, S.HOMES.rahmen, $('.rahmen-caption', ui.rahmenEl), { optional: touch || W <= 480 || S.portraitNarrow(W, H) }], ['Untertitel durchsage', S.HOMES.untertitel, ui.subEl, { on: W < 1240 || H <= 560 ? ['Facecam'] : [] }]]);
      }
      if (cover) {
        ui.nomi('Akku schwach. Bitte bald laden.', 4);
        measure('Abdeckung ' + id + ' mit Untertitel', [['Untertitel nomi', S.HOMES.untertitel, ui.subEl]]);
        // zweite Regel: nie zwei zugleich, keine länger als ihr dur
        ui.rahmen({ id, name: 'x', price: 1, dur }, 'y');
        const one = ui.rahmenEl.querySelectorAll('.rahmen').length === 1;
        ui.update(dur + 0.01, null);
        const gone = ui.rahmenEl.querySelectorAll('.rahmen').length === 0;
        const z = +getComputedStyle(ui.subEl.parentNode).zIndex > +getComputedStyle(ui.rahmenEl).zIndex;
        if (!(one && gone && z)) fehler++;
        rows.push({ szene: 'Abdeckung ' + id, was: 'einzeln, endet nach ' + dur + ' s, Streifen liegen darüber', platz: [one, gone, z].join(' '), kasten: '', frei: 'Abdeckung', andere: [], instrumente: [], ok: one && gone && z });
      }
    }
    clear();

    // 6) Touch-Knöpfe: Jede Aufschrift bleibt in ihrem Knopf – beide Bedienungen (Wischen, Tasten), „Strom“ mit und ohne
    // Tempomat, jede Pille der Reihe mit jeder Aufschrift (touch.js TOUCH_BUTTONS, TOUCH_LABELS). (Code-Audit 11 R49-M1:
    // In 667 × 375 stieß „Bremse“ in DejaVu Sans an den Rand des Kreises, „⛲ BrunnenTV hier“ stand oben und unten über
    // der Pille – keine Prüfung zeigte die Pillen, sie stehen nur, wenn das Spiel sie anbietet)
    const tc = $('.touch');
    if (touch && tc && shown(tc)) {
      const gasEl = $('.t-gas', tc);
      const aktion = $('.t-aktion', tc);
      const vorher = { tasten: tc.classList.contains('tc-tasten'), cruise: tc.classList.contains('tc-cruise'), gas: gasEl.textContent, inhalt: [...aktion.childNodes], show: aktion.classList.contains('show') };
      aktion.classList.add('show');
      const zu = [];
      // („Strom +“ mit dem Tempomat, wie touch.js ihn zeigt: mit der Klasse tc-cruise – deren Schrift soll kleiner sein,
      // nicht größer; hochkant überstimmte sie die kleinere Schrift der schmalen Handys, und die Aufschrift wuchs beim
      // Einschalten des Tempomats von 13 auf 15 px. Code-Audit 11 R50-D1)
      const schrift = {};
      for (const tasten of [false, true]) {
        tc.classList.toggle('tc-tasten', tasten);
        for (const gas of ['Strom', 'Strom +']) {
          gasEl.textContent = gas;
          tc.classList.toggle('tc-cruise', gas !== 'Strom');
          schrift[gas] = parseFloat(getComputedStyle(gasEl).fontSize);
          for (const [icon, label] of [['🔌', 'Ladestopp einplanen'], ['🔌', 'Jetzt laden'], ['⛲', 'BrunnenTV hier'], ['🍬', 'Kaugummi ziehen'], ['🅿️', 'Einparken']]) {
            aktion.replaceChildren(Object.assign(document.createElement('span'), { textContent: icon }), ' ' + label);
            for (const b of tc.querySelectorAll('button')) {
              if (!shown(b)) continue;
              if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) zu.push(`„${b.textContent.trim()}“ (${tasten ? 'Tasten' : 'Wischen'}): Schrift ${b.scrollWidth} × ${b.scrollHeight} im Knopf ${b.clientWidth} × ${b.clientHeight}`);
            }
          }
        }
      }
      if (schrift['Strom +'] > schrift.Strom) zu.push(`„Strom +“ (Tempomat) in ${schrift['Strom +']} px größer als „Strom“ in ${schrift.Strom} px`);
      tc.classList.toggle('tc-tasten', vorher.tasten);
      tc.classList.toggle('tc-cruise', vorher.cruise);
      gasEl.textContent = vorher.gas;
      aktion.replaceChildren(...vorher.inhalt);
      aktion.classList.toggle('show', vorher.show);
      const okKnopf = !zu.length;
      if (!okKnopf) fehler++;
      rows.push({ szene: 'Touch-Knöpfe', was: 'Aufschrift bleibt im Knopf', platz: 'Rand', kasten: '', frei: true, andere: [...new Set(zu)], instrumente: [], ok: okKnopf });
    }
    // 7) Herrn Schönnbruns Wertung (steht nur in der Folge, der Wagen steht): Ihre Schrift bleibt in der Karte, mit den
    // längsten Werten aus game/wertung.js. (Code-Audit 11 R49-M2: Auf Handys hochkant stand „spiegelgleich“ bis 27 px
    // rechts neben der Karte und wurde am Bildrand angeschnitten.) Wo die Karte liegt, misst diese Zeile nicht.
    if (ui.wertung) {
      const zeilen = [['💦', 'Spritzhöhe', 'kein Strahl', 0.5], ['⛲', 'Strahlen', 'keine', null], ['🔁', 'Symmetrie', '', 0.8], ['☀️', 'Licht', 'Schönes Licht!', 9], ['🌈', 'Regenbogen', 'nein', null], ['✨', 'Gold', 'Figur vergoldet', null], ['📏', 'Anlage', '34,5 m × 34,5 m', null]].map(([icon, name, wert, punkte]) => ({ icon, name, wert, punkte }));
      const raus = [];
      let box = null;
      for (const sym of ['rundum symmetrisch', 'spiegelgleich', 'fast symmetrisch', 'ganz eigen']) {
        zeilen[2].wert = sym;
        box = ui.wertung({ zeilen, stufe: { key: 'gut' }, zustand: 'an', gesamt: '7,5', titel: 'Ein ordentlicher Brunnen', regenbogen: true }, 0);
        settle();
        const r = box.getBoundingClientRect();
        const t = ragt(box);
        if (t) raus.push(`„${t}“`);
        if (r.left < -0.5 || r.right > W + 0.5) raus.push(`Karte bei ${fmt(r)} aus dem Bild`);
      }
      const kasten = box ? fmt(box.getBoundingClientRect()) : '';
      ui.wertung(null);
      const okW = !raus.length && !!box;
      if (!okW) fehler++;
      rows.push({ szene: 'Wertung', was: 'Herrn Schönnbruns Wertung: Schrift bleibt in der Karte', platz: 'rechter Rand', kasten, frei: true, andere: [...new Set(raus)], instrumente: [], ok: okW });
      // 7b) die Folge, wenn alles auf einmal dasteht: Bauchbinde, Wertung mit den längsten Werten, OMIs längster Satz nach
      // dem Ruf, Navi-Zeile und Hinweis, auf Handys dazu die Knöpfe – nichts liegt auf dem anderen. (Code-Audit 11 R64-A6,
      // 22.12.2026: Auf Handys lagen Hupe, Scheibenwischer, Megafon, Bremse und „Strom“ auf der Karte, hochkant auch
      // Bauchbinde und Untertitel – „Ein edler Brunnen“ stand unter der Bremse.)
      zeilen[2].wert = 'rundum symmetrisch';
      const { wallet } = g.save;
      g.save.wallet = guthaben;
      for (const satz of [null, LONG.nomi]) {
        clear();
        folge(true);
        ui.brunnenTV(12, 'Rothenburg ob der Tauber', 'Interview am Brunnen');
        ui.wertung({ zeilen, stufe: { key: 'gut' }, zustand: 'aus', gesamt: 10, titel: 'Außer Betrieb, aber trotzdem ein Brunnen', regenbogen: false }, 0);
        ui.toast('🔍 Walte am Brunnen entdeckt? Dann hupen (📯)!', 'info');
        if (satz) ui.nomi(satz, 6);
        ui.update(0.11, g);
        const da = [['BrunnenTV', S.HOMES.brunnentv, ui.tvEl, inFolge], ['Wertung', S.HOMES.wertung, ui.wertungEl, inFolge], ['Navi-Zeile', S.HOMES.navi, ui.naviEl], ['Hinweis', S.HOMES.hinweis, $('.toast', ui.noticeEl)]];
        if (satz) da.push(['Untertitel nomi', S.HOMES.untertitel, ui.subEl, inFolge]);
        measure('Folge mit Wertung' + (satz ? ' und OMI' : ''), da);
      }
      g.save.wallet = wallet;
      ui.update(0.11, g);
      folge(false);
      clear();
    }
    // 8) Das Glücksrad (ui/gluecksrad.js): während es dreht und wenn es steht, mit und ohne Chat, dazu, was gleichzeitig
    // da ist, wenn sein Ort das neue Ziel wird – Navi-Zeile, Hinweis, Untertitel. Es hat in jedem Fenster einen Platz neben
    // der freien Sicht („Das Rad soll auf keinen Fall in die Bildschirmmitte“, der Eigentümer am 22.12.2026) und liegt auf
    // keinem anderen Teil; steht es im Feld des Chats, ist der so lange weg. Und die langen Ortsnamen passen aufs Schild.
    if (ui.gluecksrad) {
      const R = ui.gluecksrad;
      const m = g.memes;
      const sonst = [m.rad, m.radStand, ui.chatOn];
      const lang = g.navi.targets.slice().sort((a, b) => b.name.length - a.name.length).slice(0, 60);
      const list = lang.slice(0, 7);
      for (const chat of [true, false]) {
        ui.setChat(chat);
        for (const steht of [false, true]) {
          const szene = `Glücksrad${chat ? '' : ' ohne Chat'}, es ${steht ? 'steht' : 'dreht'}`;
          m.rad = m.radStand = null;
          clear();
          const t0 = g.t - (steht ? 8 : 5.5);
          m[steht ? 'radStand' : 'rad'] = { list, sieg: 2, win: list[2], t0, steht: t0 + 6.9, von: 1, bis: 2 * Math.PI * (5 - 2 / list.length), name: 'Satelliten_FFM', amount: 12.34, orte: g.navi.targets.length };
          if (steht) {
            ui.naviNews();
            ui.toast('🎡 Glücksrad: ' + list[2].name, 'good');
            ui.nomi(LONG.nomi, 6);
          }
          ui.update(0.11, g);
          // (ohne Chat steht der obere Streifen in manchem Fenster woanders, und mit ihm beginnt die freie Sicht anderswo)
          free = S.freeView(W, H, { touch, narrow: ui.hud.classList.contains('hud-narrow') });
          const dazu = steht ? [['Navi-Zeile (neues Ziel)', S.HOMES.navi, ui.naviEl], ['Hinweis', S.HOMES.hinweis, $('.toast', ui.noticeEl)], ['Untertitel nomi', S.HOMES.untertitel, ui.subEl]] : [];
          // (nur im kleinsten Quadrat, 480 × 480 mit Tacho und Karte über dem Chat, und auf kleinen Handys mit den Leisten
          // des Browsers, 360 × 512, ist in der Drohnenansicht keiner: Dort wartet das Rad, bis die Ansicht wechselt)
          const optional = drone && narrow && H <= 520;
          measure(szene, [['Glücksrad', S.HOMES.gluecksrad, R.el, { optional }], ...dazu]);
          measure(szene, [['Zeiger des Glücksrads', S.HOMES.gluecksrad, R.zeiger, { optional }]]);
          if (!steht || !R.platz) continue;
          const zu = [];
          for (const { name } of lang) {
            R.text = '';
            R.schreib(name, true);
            if (R.ort.scrollWidth > R.ort.clientWidth + 1 || R.ort.scrollHeight > R.ort.clientHeight + 1) zu.push(`„${name}“ abgeschnitten`);
          }
          // (im Feld des Chats ist der weg, und danach wieder da)
          const imChat = R.imChat;
          if (shown(ui.chatEl) !== (chat && !imChat)) zu.push(`Chat ${chat && !imChat ? 'fehlt' : 'liegt darunter'}`);
          m.rad = m.radStand = null;
          ui.update(0.11, g);
          if (shown(R.el) || shown(ui.chatEl) !== chat) zu.push('danach bleibt das Rad stehen oder der Chat weg');
          if (zu.length) fehler++;
          rows.push({ szene, was: `Glücksrad: ${lang.length} lange Ortsnamen auf dem Schild, danach der Chat`, platz: imChat ? 'im Chat-Feld' : 'links', kasten: '', frei: true, andere: zu, instrumente: [], ok: !zu.length });
        }
      }
      [m.rad, m.radStand] = sonst;
      ui.setChat(sonst[2]);
      clear();
      free = S.freeView(W, H, { touch, narrow });
    }
    if (hint) ui.hintEl.classList.remove('hidden');
    if (!rateWarAn) f8();
    return { format: W + '×' + H + (touch ? ' Touch' : ''), view: drone ? 'Drohne' : 'Cockpit', narrow, free: fmt(free), rows, fehler };
  };
  // #541, kleines Touch-Querformat. Auch WebKit muss beide Ansagen mit dem Spur-Balken
  // messen. Sonst wäre eine ausgeblendete Ausfahrt so gut wie eine, die ins Bild passt.
  window.__kleinesQuerformat = () => {
    M.view = 'cockpit';
    ui.setChat(true);
    M.step(1 / 30, 1 / 30, false);
    const { rows, format, view, narrow } = window.__sichtCheck({ guthaben: -12345.67 });
    const fehler = rows.filter(r => !r.ok).map(r => `${r.szene} – ${r.was} (${r.kasten}): ${r.andere.join(', ')}`);
    if (format !== '568×320 Touch' || view !== 'Cockpit' || !narrow) fehler.push(`Falsche Ansicht: ${format}, ${view}, schmal: ${narrow}`);
    const spur = rows.filter(r => r.szene === 'Nächste Ausfahrt und Spur-Balken');
    for (const was of ['Navi-Ansage', 'Spur-Balken']) {
      if (spur.filter(r => r.was === was && r.kasten).length !== 2) fehler.push(was + ' fehlt bei Rüdersdorf oder Autobahnende');
    }
    for (const szene of ['Untertitel studio', 'BrunnenTV und OMI', 'Folge mit Wertung', 'Folge mit Wertung und OMI']) {
      if (!rows.some(r => r.szene === szene && r.kasten)) fehler.push(szene + ' fehlt');
    }
    return fehler;
  };
  return 'sicht-check bereit';
})()
