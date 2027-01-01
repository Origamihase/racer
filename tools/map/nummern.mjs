// Wo eine Straße der Karte unterwegs ihre Nummer wechselt. Eine Straße in netz.json ist ein durchgehender Linienzug und
// trägt einen Namen (export.mjs roadLabel); in Wirklichkeit heißt sie hinter der Grenze anders (A6 → D5, A93 → A12), läuft
// ein Stück auf einer anderen Autobahn (A30 → A1) oder geht in eine andere Bundesstraße über (B49 → B53). Ohne diese
// Tafel stand auf Schildern und Navi bis Prag „A6“ und zwischen Koblenz und Cochem „B53“ (Code-Audit 11, R84-A174).
//
// Ein Eintrag: [Straße, Knoten a, Knoten b, Nummer]  – sie gilt auf allen Etappen zwischen a und b, oder
//              [Straße, Knoten a, Knoten b, Nummer bei a, Nummer bei b]  – eine einzelne Etappe, auf der sie wechselt:
// das Spiel lässt sie in der Mitte wechseln, dort zieht es auch die Landesgrenze (trip.js border, roadAt). Die Knoten
// stehen in der Reihenfolge der Straße. An jedem Knoten gilt eine Nummer, die es in seinem Land gibt
// (tools/nummern-test.mjs); ihren Namen behalten der Berninapass, in Monaco die französische A8 und in Laredo die
// MEX 85 (bis zur Brücke über den Rio Grande trägt die Straße dort keine eigene Nummer).
//
// Quelle: Straßennummern aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL) über Overture Maps, Ausgabe 2026-12-16.0:
// zu zehn Punkten jeder der 1.061 Etappen die Nummern der Straßen in der Nähe (quelle/strassennummern.py, README.md
// „Straßennummern“). Auf der B2 zwischen Zirl und Innsbruck, der SS51 bei Venedig und der B53 an der Mosel läuft der
// Linienzug näher an der Autobahn; dort gilt die Landstraße, die denselben Weg nimmt. Auf der A98 zwischen Lörrach und
// Schaffhausen nennt OpenStreetMap für die B34 keine Strecke, nur ihre Straßen heißen so.
export const NUMMERN = [
  // --- Deutschland und seine Grenzen ---
  ['D8', 'Dreieck Dresden-West', 'AS Dresden-Südvorstadt', 'A17'],
  ['D8', 'AS Dresden-Südvorstadt', 'Lovosice', 'A17', 'D8'],
  ['A59S', 'Bonn', 'Bad Godesberg', 'A562'],
  ['A59S', 'Bad Godesberg', 'Kreuz Meckenheim', 'A565'],
  ['E40', 'Aachener Kreuz', 'AS Aachen-Brand', 'A44'],
  ['E40', 'AS Aachen-Brand', 'Lüttich', 'A44', 'E40'],
  ['E45', 'Flensburg', 'Kolding', 'A7', 'E45'],
  ['A3', 'Arnhem', 'AS Emmerich', 'A12', 'A3'],
  ['A5', 'Weil am Rhein', 'Basel', 'A5', 'A2'],
  ['A6', 'Vohenstrauß', 'Roßhaupt', 'A6', 'D5'],
  ['A6', 'Roßhaupt', 'Prag', 'D5'],
  ['A8S', 'Bad Reichenhall', 'Salzburg', 'A8', 'A1'],
  ['A11', 'Kreuz Uckermark', 'Stettin', 'A11', 'A6'],
  ['A12', 'Frankfurt (Oder)', 'Slubice', 'A12', 'A2'],
  ['A12', 'Slubice', 'Warschau', 'A2'],
  ['A30', 'Hengelo', 'Kreuz Schüttorf', 'A1', 'A30'],
  ['A40', 'Venlo', 'Moers', 'A67', 'A40'],
  ['A46O', 'Kreuz Werl', 'Meschede', 'A445', 'A46'],
  ['A57', 'Rijkevoort', 'Goch', 'A77', 'A57'],
  ['A61', 'Venlo', 'Mönchengladbach', 'A74', 'A61'],
  ['A64', 'Trier', 'Luxemburg', 'A64', 'A1'],
  ['A81', 'Singen (Hohentwiel)', 'Schaffhausen', 'A81', 'A4'],
  ['A81', 'Schaffhausen', 'Winterthur', 'A4'],
  ['A93S', 'Inntal-Dreieck', 'Kufstein', 'A93', 'A12'],
  ['A96', 'Lindau', 'Bregenz', 'A96', 'A14'],
  ['A98', 'Weil am Rhein', 'Lörrach', 'B317'],
  ['A98', 'Lörrach', 'Schaffhausen', 'B34', 'H13'],
  ['B2', 'Garmisch-Partenkirchen', 'Seefeld in Tirol', 'B2', 'B177'],
  ['B2', 'Seefeld in Tirol', 'Zirl', 'B177'],
  ['B2', 'Zirl', 'Innsbruck', 'B171'],
  ['B3N', 'Celle', 'Uelzen', 'B191'],
  ['B9N', 'Nijmegen', 'Kranenburg', 'N325', 'B9'],
  ['B28', 'Offenburg', 'Straßburg', 'B28', 'M352'],
  ['B33', 'Konstanz', 'Kreuzlingen', 'B33', 'H1'],
  ['B53', 'Koblenz', 'Cochem', 'B49'],
  ['B53', 'Cochem', 'Traben-Trarbach', 'B49', 'B53'],
  ['B54', 'Gronau', 'Enschede', 'B54', 'N35'],
  ['B83', 'Beverungen', 'Lutterberg', 'B83', 'B80'],
  ['B241', 'Diemelstadt', 'Beverungen', 'B252', 'B241'],
  ['B480', 'Kreuz Wünnenberg-Haaren', 'Meschede', 'B480', 'B7'],
  ['B96', 'Grimmen', 'Stralsund', 'B194'],
  ['B96', 'Stralsund', 'Binz', 'B96', 'B196'],
  ['B96', 'Binz', 'Prora', 'B196'],
  ['B170', 'Zinnwald-Georgenfeld', 'Teplice', 'B170', 'I/8'],
  ['B170', 'Teplice', 'Lovosice', 'I/8'],
  ['B179', 'Füssen', 'Reutte (Österreich)', 'B17', 'B179'],
  ['B179', 'Reutte (Österreich)', 'Imst', 'B179', 'B189'],
  ['B242', 'Braunlage', 'Elend', 'B27'],
  ['B242', 'Elend', 'Wernigerode', 'B27', 'B244'],
  ['B310', 'Pfronten', 'Bad Hindelang', 'B310', 'B308'],

  // --- Niederlande, Belgien, Luxemburg ---
  ['A2NL', 'Rasthof Buchten', 'Lüttich', 'A2', 'E25'],
  ['A16NL', 'Rotterdam', 'Antwerpen', 'A16', 'E19'],
  ['A20NL', 'Utrecht', 'Rotterdam', 'A12', 'A20'],
  ['A50NL', 'Nijmegen', 'Venlo', 'A73'],
  ['A67NL', 'Eindhoven', 'Rasthof Oud-Turnhout', 'A67', 'E34'],
  ['A67NL', 'Rasthof Oud-Turnhout', 'Antwerpen', 'E34'],
  ['E40', 'Rasthof Gistel', 'Calais', 'E40', 'A16'],
  ['E17', 'Lille', 'Gent', 'A22', 'E17'],
  ['E411', 'Rasthof Wellin', 'Luxemburg', 'E411', 'A6'],

  // --- Frankreich, Spanien, Portugal ---
  ['A31FR', 'Luxemburg', 'Metz', 'A3', 'A31'],
  ['A320', 'Saarbrücken', 'Freyming-Merlebach', 'A6', 'A320'],
  ['A35FR', 'Mülhausen', 'Basel', 'A35', 'A3'],
  ['A8FR', 'Monaco', 'Ventimiglia', 'A8', 'A10'],
  ['A9FR', 'Le Boulou', 'La Jonquera', 'A9', 'AP-7'],
  ['A40FR', 'Genf', 'Rasthof Nantua', 'A1', 'A40'],
  ['A40FR', 'Rasthof Nantua', 'Lyon', 'A42'],
  ['A61FR', 'Rasthof Villefranche-de-Lauragais', 'Bordeaux', 'A62'],
  ['A63FR', 'Rasthof Saint-Vincent-de-Tyrosse', 'San Sebastián', 'A63', 'AP-8'],
  ['A63FR', 'San Sebastián', 'Bilbao', 'AP-8'],
  ['AP7', 'Valencia', 'Alicante', 'A-7'],
  ['A1ES', 'Rasthof Aranda de Duero', 'Rasthof Pancorbo', 'A-1', 'AP-1'],
  ['A1ES', 'Rasthof Pancorbo', 'San Sebastián', 'AP-1'],
  ['A2ES', 'Rasthof Candasnos', 'Zaragoza', 'AP-2'],
  ['A5ES', 'Rasthof Santa Amalia', 'Rasthof Évora Monte', 'A-5', 'A6'],
  ['A5ES', 'Rasthof Évora Monte', 'Lissabon', 'A6', 'A2'],

  // --- Schweiz, Liechtenstein, Italien ---
  ['A2CH', 'Bellinzona', 'Rasthof Cassina Rizzardi', 'A2', 'A9'],
  ['A2CH', 'Rasthof Cassina Rizzardi', 'Mailand', 'A9'],
  ['A6CH', 'Thun', 'Interlaken', 'A6', 'A8'],
  ['A13CH', 'St. Margrethen', 'Feldkirch', 'A13', 'A14'],
  ['A13CH', 'Feldkirch', 'AS Vaduz', 'A14', 'A13'],
  ['A28CH', 'Davos', 'Zernez', 'H28'],
  ['A28CH', 'Zernez', 'Landeck', 'H27', 'B180'],
  ['A2IT', 'Neapel', 'Rasthof Buonabitacolo', 'A3', 'A2'],
  ['A12IT', 'Rasthof Lucca', 'Florenz', 'A11'],
  ['A20IT', 'Rasthof Castelbuono', 'Palermo', 'A20', 'A19'],
  ['SS38', 'Mailand', 'Comunità montana della Valtellina di Sondrio', 'SS36', 'SS38'],
  ['SS51', 'Venedig', 'Rasthof Vittorio Veneto', 'SS13'],
  ['SS51', 'Corte Belluno', 'Brixen', 'SS51', 'SS49'],

  // --- Österreich, Slowenien, Kroatien, Tschechien ---
  ['A5AT', 'Wien', 'Rasthof Hrušovany u Brna', 'A5', 'D52'],
  ['A5AT', 'Rasthof Hrušovany u Brna', 'Prag', 'D1'],
  ['A8AT', 'Passau', 'Wels', 'A3', 'A8'],
  ['A9AT', 'Graz', 'Rasthof Rače', 'A9', 'A1'],
  ['A9AT', 'Rasthof Rače', 'Zagreb', 'A4', 'A2'],
  ['A22', 'Innsbruck', 'Brixen', 'A13', 'A22'],
  ['A2SI', 'Villach', 'Rasthof Kranj', 'A11', 'A2'],
  ['A2SI', 'Rasthof Trebnje', 'Zagreb', 'A2', 'A3'],
  ['A3HR', 'Rasthof Sibinj', 'Osijek', 'A3', 'A5'],

  // --- Norden und Großbritannien ---
  ['E45', 'Haverslev', 'Hirtshals', 'E45', 'E39'],
  ['E4', 'Rasthof Bureå', 'Kemi', 'E4', 'E8'],
  ['VT5', 'Rasthof Mikkeli', 'Sisä-Savon seutukunta', 'Kt72'],
  ['VT5', 'Sisä-Savon seutukunta', 'Kuopio', 'Vt9'],
  ['VT5', 'Kajaanin seutukunta', 'Oulu', 'Vt22'],
  ['E67', 'Rasthof Druskininkai', 'Vilnius', 'A4'],
  ['M1', 'Rasthof Roade', 'Rasthof Penkridge', 'M1', 'M6'],
  ['M1', 'Rasthof Penkridge', 'Rasthof Shap', 'M6'],
  ['M1', 'Rasthof Shap', 'Rasthof Douglas', 'M6', 'M74'],
  ['M1', 'Rasthof Douglas', 'Perth (Schottland)', 'M74', 'A9'],

  // --- Übersee ---
  ['I5', 'Vancouver', 'Rasthof Marietta-Alderwood', 'BC-99', 'I-5'],
  ['I35', 'Rasthof Hillsboro', 'AS The Colony', 'I-35W'],
  ['I35', 'Rasthof Wellston', 'Rasthof Steelville', 'I-44'],
  ['I35', 'Rasthof Steelville', 'Rasthof Virden', 'I-44', 'I-55'],
  ['I35', 'Rasthof Virden', 'Chicago', 'I-55'],
  ['I90', 'Chicago', 'Rasthof Rogers', 'I-90', 'I-94'],
  ['I90', 'Rasthof Rogers', 'Rasthof Worden', 'I-94'],
  ['TOMEI', 'Rasthof Takada', 'Osaka', 'Meishin'],
];
