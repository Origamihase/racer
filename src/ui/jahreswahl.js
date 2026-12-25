// Dropdown der Einstellungen. Der Fokus bleibt auf dem Knopf. Die Pfeile bewegen nur die Markierung,
// erst ein Klick, Enter oder A übernimmt sie. So erreicht auch das Gamepad die eingeklappte Zeile wie jede andere.
const EINTRAEGE = [
  ['datum', 'Nach dem Datum'], ['fruehling', 'Frühling'], ['sommer', 'Sommer'], ['herbst', 'Herbst'], ['winter', 'Winter'],
];

export function jahreswahl(zeile, wert, uebernehmen) {
  const feld = document.createElement('div');
  feld.className = 'jahreswahl';
  zeile.appendChild(feld);
  const knopf = document.createElement('button');
  knopf.className = 'btn jahresknopf';
  knopf.type = 'button';
  knopf.dataset.action = 'jahreswahl';
  knopf.setAttribute('role', 'combobox');
  knopf.setAttribute('aria-haspopup', 'listbox');
  knopf.setAttribute('aria-controls', 'jahreszeiten');
  feld.appendChild(knopf);
  const liste = document.createElement('div');
  liste.id = 'jahreszeiten';
  liste.className = 'jahresliste';
  liste.setAttribute('role', 'listbox');
  liste.setAttribute('aria-label', 'Jahreszeit');
  feld.appendChild(liste);
  const optionen = EINTRAEGE.map(([key, name]) => {
    const o = document.createElement('div');
    o.id = 'wahl-' + key;
    o.textContent = name;
    o.dataset.action = 'jahreswert';
    o.dataset.jahr = key;
    o.setAttribute('role', 'option');
    liste.appendChild(o);
    return o;
  });
  let gewaehlt = Math.max(0, EINTRAEGE.findIndex(([k]) => k === wert));
  let aktiv = gewaehlt;

  function markiere(i) {
    aktiv = Math.max(0, Math.min(i, optionen.length - 1));
    for (let j = 0; j < optionen.length; j++) {
      optionen[j].setAttribute('aria-selected', String(j === aktiv));
      optionen[j].classList.toggle('gewaehlt', j === gewaehlt);
    }
    knopf.setAttribute('aria-activedescendant', liste.hidden ? '' : optionen[aktiv].id);
    if (!liste.hidden) optionen[aktiv].scrollIntoView?.({ block: 'nearest' });
  }
  function schliesse(fokus = true) {
    liste.hidden = true;
    knopf.setAttribute('aria-expanded', 'false');
    knopf.textContent = EINTRAEGE[gewaehlt][1];
    knopf.setAttribute('aria-label', 'Jahreszeit, ' + knopf.textContent);
    markiere(gewaehlt);
    if (fokus) knopf.focus();
  }
  function oeffne() {
    knopf.focus({ preventScroll: true });
    liste.hidden = false;
    knopf.setAttribute('aria-expanded', 'true');
    feld.scrollIntoView?.({ block: 'nearest' });
    markiere(gewaehlt);
  }
  function waehle(i = aktiv) {
    const vorher = gewaehlt;
    gewaehlt = i;
    schliesse();
    if (i !== vorher) uebernehmen(EINTRAEGE[i][0]);
  }
  schliesse(false);

  return {
    get offen() { return !liste.hidden; },
    schliesse,
    klick(b) {
      if (b === knopf) {
        if (liste.hidden) oeffne();
        else schliesse();
      } else if (optionen.includes(b)) waehle(optionen.indexOf(b));
      else if (!liste.hidden) schliesse(false);
    },
    taste(code) {
      if (liste.hidden) return false;
      switch (code) {
        case 'Escape': case 'Backspace': schliesse(); break;
        case 'ArrowDown': case 'ArrowRight': case 'KeyS': case 'KeyD': markiere(aktiv + 1); break;
        case 'ArrowUp': case 'ArrowLeft': case 'KeyW': case 'KeyA': markiere(aktiv - 1); break;
        case 'Home': markiere(0); break;
        case 'End': markiere(optionen.length - 1); break;
        case 'Space': case 'Enter': case 'NumpadEnter': waehle(); break;
        case 'Tab': schliesse(false); return false;
        default: return false;
      }
      return true;
    },
    pad(dir, confirm, cancel) {
      if (cancel) schliesse();
      else if (confirm) waehle();
      else if (dir) markiere(aktiv + dir);
    },
  };
}
