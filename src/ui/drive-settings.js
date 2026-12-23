// Fahr-Einstellungen: Voreinstellungen je Gerät, Umsetzung auf Fahrphysik und Eingabe, Zeilen für die
// Einstellungsseite. Gespeichert wird nur, was der Spieler geändert hat – fehlt ein Wert (alte Spielstände, neues
// Gerät), gilt die Voreinstellung des Geräts.

export const IS_TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** Voreinstellungen (die Tastatur ist das Hauptgerät: frei lenken, sanfte Hilfen, Tempomat aus). */
export function driveDefaults(touch = IS_TOUCH) {
  return {
    steerSens: 1, // Lenkempfindlichkeit 0 … 1 (1 = wie gemessen und abgestimmt)
    laneAssist: 'sanft', // Spurhalteassistent: an | sanft | aus
    curveAssist: 'sanft', // Kurvenhilfe: aus | sanft | stark
    regen: 'standard', // Rekuperation beim Gas-Loslassen: standard | niedrig (game/player.js REGEN)
    tipLane: false, // Spurwechsel per Tipp
    cruise: !!touch, // Tempomat: auf Handy und Tablet an
    touchMode: 'wischen', // Touch-Bedienung: wischen | tasten
    vibration: true,
    tempoFeel: true, // Tempo-Gefühl: ab 80 km/h weitet sich der Blick im Cockpit (main/kameras.js TEMPO_FOV)
  };
}

/** Gültige Einstellungen aus dem Spielstand (fehlende und kaputte Werte → Voreinstellung). */
export function driveSettings(settings = {}, touch = IS_TOUCH) {
  const d = driveDefaults(touch);
  const ok = {
    steerSens: (v) => typeof v === 'number' && v >= 0 && v <= 1,
    laneAssist: (v) => ['an', 'sanft', 'aus'].includes(v),
    curveAssist: (v) => ['aus', 'sanft', 'stark'].includes(v),
    regen: (v) => ['standard', 'niedrig'].includes(v),
    tipLane: (v) => typeof v === 'boolean',
    cruise: (v) => typeof v === 'boolean',
    touchMode: (v) => ['wischen', 'tasten'].includes(v),
    vibration: (v) => typeof v === 'boolean',
    tempoFeel: (v) => typeof v === 'boolean',
  };
  for (const k of Object.keys(d)) if (ok[k](settings[k])) d[k] = settings[k];
  return d;
}

/** Optionen für Player.configure(). */
export function playerOptions(ds) {
  return { tip: ds.tipLane, laneAssist: ds.laneAssist, curveAssist: ds.curveAssist, sens: ds.steerSens, cruise: ds.cruise, regen: ds.regen };
}

/**
 * Name eines Reglers oder Knopfs für Bildschirmleser und Sprachsteuerung: die Beschriftung seiner Zeile (ohne das Emoji
 * davor), am Knopf dahinter sein eigener Text. (Code-Audit 11 R65-A8, 23.12.2026: Jeder Regler der Einstellungen hieß
 * dort nur „Schieberegler“ und jeder Schalter „An“ oder „Aus“ – wovon, stand nur daneben.)
 */
export function nenne(e, zeile) {
  const name = zeile.replace(/^[^A-Za-zÄÖÜäöüß]+/, '');
  e.setAttribute('aria-label', e.textContent ? `${name}: ${e.textContent}` : name);
}

/** Die Fahrhilfen teilen sich die Knöpfe und Regler mit Ton und Bild. */
export function renderDriveSettings({ slider, choice, toggle }) {
  slider('steerSens', 'Lenkempfindlichkeit', 'Weiter links lenkt der Wagen ruhiger. Ganz links bewegt er sich bei einem Tastendruck nur halb so weit zur Seite.');
  choice('laneAssist', 'Spurhalteassistent', [['aus', 'Aus'], ['sanft', 'Sanft'], ['an', 'Ein']],
    'Sanft hilft erst an der Linie. Bei „Ein“ lenkt der Wagen nach dem Loslassen zur Spurmitte. Du kannst jederzeit selbst lenken.');
  choice('curveAssist', 'Kurvenhilfe', [['aus', 'Aus'], ['sanft', 'Sanft'], ['stark', 'Stark']],
    'Sanft lenkt in der Kurve mit. Auf „Stark“ folgt der Wagen der Kurve fast allein.');
  choice('regen', 'Rekuperation', [['niedrig', 'Niedrig'], ['standard', 'Standard']],
    'Gehst du vom Strom, bremst der Motor und lädt den Akku. Auf „Niedrig“ rollt der Tesla weiter aus.');
  toggle('tipLane', 'Spurwechsel per Tipp', 'Kurz tippen wechselt eine Spur, halten lenkt frei. Bei „Aus“ korrigiert ein Tipp nur leicht.');
  toggle('cruise', 'Tempomat', 'Hält dein Tempo ab 30 km/h. Bremsen schaltet ihn aus, bis du wieder Strom gibst.');
  if (IS_TOUCH) {
    choice('touchMode', 'Touch-Bedienung', [['wischen', 'Wischen'], ['tasten', 'Tasten']],
      'Mit dem linken Daumen lenken oder zwei Lenkknöpfe einblenden. Ein kurzer Wisch wechselt die Spur.');
  }
  toggle('vibration', 'Vibration', 'Handy und Gamepad rütteln bei Remplern, an der Leitplanke und nach knappen Manövern.');
  toggle('tempoFeel', 'Tempo-Gefühl', 'Ab 80 km/h weitet sich der Blick im Cockpit. Bei „Aus“ bleibt der Blickwinkel gleich.');
}
