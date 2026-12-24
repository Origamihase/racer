// Bestehende direkte Wege aus Spiellogik und Karte zur Darstellung. Jeder Eintrag
// nennt die genaue Kante und ihren Zweck. Gibt es den Weg nicht mehr, Eintrag entfernen.
const wege = [
  ['game/akku', ['ui/controls', 'world/xxl/charge', 'world/xxl/plan'], 'Tastenhinweise und Lage der Ladesäulen'],
  ['game/album', ['world/kit/layout'], 'Zuordnung der Brunnen im Album'],
  ['game/automatenrede', ['ui/controls', 'world/xxl/kaugummi'], 'Tasten und Automat in der Ansage'],
  ['game/baustelle', ['world/baustelle-plan', 'world/tempo-land'], 'Fahrspur und erlaubtes Tempo'],
  ['game/brunnentexte', ['world/kit/brunnenpass', 'world/kit/layout', 'world/kit/nebenbrunnen'], 'Name, Geschichte und Strahlen des Brunnens'],
  ['game/finale', ['world/xxl/brunnentv'], 'Dauer der Sendung'],
  ['game/gags', ['world/kit/layout', 'world/xxl/schranke'], 'Ortsmerkmale und Schrankenereignis'],
  ['game/game', ['ui/controls', 'ui/errorbox', 'world/baustelle-plan'], 'Tasten, Fehleranzeige und Baustellenregeln'],
  ['game/kaugummi', ['ui/controls', 'world/xxl/kaugummi'], 'Bedienung und Lage des Automaten'],
  ['game/kaugummiwetten', ['world/xxl/kaugummi'], 'Merkmale des Automaten für die Wetten'],
  ['game/lafamila', ['world/kit/lafamila', 'world/kit/layout', 'world/xxl/lafamila'], 'Ort und Aufbau von La Famila'],
  ['game/lava', ['world/xxl/bridgeplan'], 'Lage der rettenden Brücke'],
  ['game/marktkauf', ['ui/controls', 'world/xxl/charge', 'world/xxl/parkfahrt', 'world/xxl/plan'], 'Bedienung und Fahrt in die Parklücke'],
  ['game/modellstadtchat', ['world/kit/layout', 'world/kit/modellstadt-plan', 'world/kit/modellstadt'], 'Chat zur gezeigten Modellstadt'],
  ['game/navi', ['world/kit/layout'], 'Zielname'],
  ['game/parts/ereignisse', ['world/kit/terminalplan', 'world/scenery', 'world/tempo-land', 'world/traffic', 'world/xxl/blitzer'], 'Terminal, Statue, Tempo, Überholvorgang und Blitzer'],
  ['game/parts/spezial', ['world/xxl/brunnentv'], 'Zeitpunkt der Sendung'],
  ['game/parts/ziel', ['world/kit/layout', 'world/xxl/brunnentv'], 'Brunnenwahl und Kamerawechsel'],
  ['game/rubriken', ['world/xxl/brunnentv'], 'Zeiten der Rubriken'],
  ['game/wave', ['world/kit/layout'], 'Ortswahl für das Winken'],
  ['game/wertung', ['world/kit/brunnenpass'], 'Wertung der besuchten Brunnen'],
  ['map/ladepreis', ['world/kit/layout'], 'Ortsabhängiger Preis'],
  ['map/landscape', ['ui/errorbox'], 'Fehler beim Entpacken der Karte anzeigen'],
  ['map/navroute', ['world/kit/layout'], 'Gemeinsame Merkmale für Route und Ort'],
  ['map/navview', ['world/baustelle-plan', 'world/kit/layout', 'world/xxl/bridgeplan', 'world/xxl/kaugummi'], 'Baustelle, Ort, Brücke und Automat im Navi'],
  ['map/parks', ['world/kit/layout'], 'Deterministische Verteilung der Parks'],
  ['map/roadahead', ['world/baustelle-plan', 'world/xxl/anschlussplan', 'world/xxl/bandplan', 'world/xxl/bridgeplan', 'world/xxl/charge', 'world/xxl/kaugummi', 'world/xxl/plan'], 'Vorschau der Straße aus denselben Bauplänen wie die Welt'],
];

export const ausnahmen = new Map(wege.flatMap(([von, ziele, grund]) => ziele.map((ziel) => ['src/' + von + '.js → src/' + ziel + '.js', grund])));
