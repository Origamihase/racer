// Eine Aktion für alle Geräte. Die Angebote vor Ort haben getrennte Haltebereiche (aktion-test).
// Nur unterwegs, ohne Angebot vor Ort, hat die Ladeplanung Platz auf der Taste.
export function aktion(g) {
  if (!g.running || g.over || g.tv || g.charging || g.markt.run) return '';
  if (g.kaugummi.on || g.kaugummi.hint) return 'kaugummi';
  if (g.wayHint) return 'brunnen';
  if (g.markt.bereit) return 'einparken';
  if (g.markt.nebenLuecke) return '';
  if (g.akku.wartet) return 'ladeabbruch';
  if (g.akku.stopOffer()) return g.akku.hint ? 'laden' : 'ladestopp';
  return '';
}

// Der Druck gehört der angezeigten Aktion. Auch bei mehreren Tasten im selben Bild, beim
// Verlassen der Zone oder bei fehlendem Geld nie eine andere Aktion als Ersatz auslösen.
export function ausfuehren(g, ctl) {
  if (g.tv || g.charging || g.over) return;
  // An der Parklücke gehört jede Taste dem Menü (game.js, vor markt.update)
  if (g.markt.run) return;
  if (g.kaugummi.on) {
    if (ctl.farbtipp) g.kaugummi.tippe(ctl.farbtipp);
    else if (ctl.kaugummi || ctl.brunnen || ctl.aktion === 'kaugummi') g.kaugummi.press();
    return;
  }
  if (ctl.aktion) {
    if (ctl.aktion !== aktion(g)) return;
    switch (ctl.aktion) {
      case 'brunnen': g.wayEpisode(); break;
      case 'kaugummi': g.kaugummi.press(); break;
      case 'einparken': g.markt.press(); break;
      case 'ladeabbruch':
      case 'laden': g.akku.chargeHere(); break;
      case 'ladestopp': if (!g.akku.chargeOffer()) g.akku.planStop(); break;
    }
  } else if (ctl.kaugummi) g.kaugummi.press();
  else if (ctl.brunnen) g.wayEpisode();
  // L und LB können auch bei vollem Akku einen Stopp planen oder ihn streichen.
  else if (ctl.ladestopp && !g.markt.bereit && !g.markt.nebenLuecke && !g.kaugummi.hint && !g.wayHint && !g.akku.chargeHere()) g.akku.planStop();
}
