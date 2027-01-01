# Gegenden: welcher Wald wo steht

Seit dem 24.12.2026 sieht die Landschaft nicht mehr überall gleich aus. Der Besitzer: „Ich genieße es richtig, wenn jede
Stadt anders aussieht und wenn auch die Waldstücke nicht immer gleich aussehen.“ Bis dahin standen von der Nordsee bis
Malta dieselbe Fichte und derselbe Laubbaum. Jetzt liegt jede Straße der Karte in einer von 109 Gegenden, und jede Gegend
hat ihre eigenen Wälder, Feldbäume, Alleen, Hecken, Findlinge und so viele Windräder, wie dort wirklich stehen.

Ob neben der Straße Wald, Acker, Wiese oder Dorf liegt, sagt weiter die Karte (`src/world/xxl/landcover.js`). Die Gegend
sagt nur, wie es dort aussieht.

## Wo steht was im Code

- `src/world/xxl/gegend.js`: die Gegenden, ihre Flächen auf der Karte, die Mischung der Wälder, Alleen, Hecken und
  Windräder. Ein Waldbestand ist 140 bis 400 Meter lang, dann beginnt der nächste. Welcher, entscheidet ein eigener Zufall aus
  der Strecke: Jede Fahrt sieht denselben Wald.
- `src/world/xxl/bestand.js`: die 46 Waldbestände. Jeder ist eine Liste von Reihen mit Abstand, Größe und Baumarten.
- `src/world/kit/baumarten.js` und `src/world/kit/waldsachen.js`: die Formen der Bäume, Steine, Stümpfe und Stauden, je in
  drei Stufen für nah, mittel und fern.
- `src/world/xxl/pflanzen.js`: was ein Bestand die Grafikkarte kostet, mit seinem Schatten. Ist er teurer als der alte
  Mischwald, stehen seine Bäume so viel weiter auseinander, bis er gleich viel kostet.
- `tools/gegenden-test.mjs` und `tools/baumarten-test.mjs` prüfen das alles, auch diese Liste.

Wer eine Gegend ändert, sieht zuerst nach, was dort in echt wächst, und trägt es hier mit Quelle ein. Die Spalte „Wälder
im Spiel“ nennt die drei häufigsten Bestände, der Prüfstand vergleicht sie mit dem Code. Die Texte sind eigene
Zusammenfassungen der Quellen vom 24.12.2026. Wie viele Bäume einer Art auf 100 Metern stehen, Farben und Größen sind für
das Spiel gewählt.

## Deutschland

| Gegend | So ist es dort in echt | Wälder im Spiel | Quellen |
| --- | --- | --- | --- |
| Nordseemarsch | Grünes Flachland hinter den Deichen, im nassen Sietland Wiesen und Weiden, die Höfe auf Warften | Auwald, Eichenmischwald, Birkenwald | [Marschland](https://de.wikipedia.org/wiki/Marschland) |
| Altes Land | Das größte geschlossene Obstanbaugebiet Nordeuropas | Eichenmischwald, Auwald | [Altes Land](https://de.wikipedia.org/wiki/Altes_Land) |
| Sylt und Helgoland | Fast baumlos: Der Seewind lässt Gehölze auf Helgoland nur in Mulden und gepflanzt hochkommen, auf Sylt gibt es kleine gepflanzte Wälder. Auf Sylt gehört die Kartoffelrose zum typischen Bild, auf Helgoland ist sie die häufigste Rose; dort stehen viele alte Holunder, und der häufigste Baum ist der Bergahorn | Inselgebüsch | [Sylt](https://de.wikipedia.org/wiki/Sylt) · [Helgoland](https://de.wikipedia.org/wiki/Helgoland) · [Gefäßpflanzen von Helgoland](https://nhg-nuernberg.de/scBotan/pdf/NHG_Flora_Helgoland_2025.pdf) · [Kartoffel-Rose](https://de.wikipedia.org/wiki/Kartoffel-Rose) |
| Föhr | „Die grüne Insel“: Sie liegt im Windschatten von Amrum und Sylt, im Norden Marsch, im Süden Geest. Beim Flugplatz von Wyk steht ein geschlossener Wald (welche Bäume darin stehen, sagt die Quelle nicht) | Eichenmischwald, Birkenwald | [Föhr](https://de.wikipedia.org/wiki/F%C3%B6hr) · [Luftbild](https://commons.wikimedia.org/wiki/File:Aerial_image_of_the_Wyk_auf_F%C3%B6hr_airfield.jpg) |
| Holsteinische Knicks | Kleine Wälder, Seen und Äcker zwischen Knicks: Wallhecken aus Sträuchern mit einzelnen Bäumen | Buchenhalle, Eichenmischwald, Fichtenforst | [Holsteinische Schweiz](https://de.wikipedia.org/wiki/Holsteinische_Schweiz) · [Knick (Wallhecke)](https://de.wikipedia.org/wiki/Knick_%28Wallhecke%29) |
| Ostseeküste und Rügen | Alte Buchen auf den Kreidefelsen von Jasmund; auf Rügen beginnt die Deutsche Alleenstraße | Buchenhalle, Kiefernforst, Moorbirken | [Rügen](https://de.wikipedia.org/wiki/R%C3%BCgen) · [Deutsche Alleenstraße](https://de.wikipedia.org/wiki/Deutsche_Alleenstra%C3%9Fe) |
| Mecklenburgische Seenplatte | Rund um die Müritz 72 % Wald, 13 % Seen und 8 % Moore: große Buchenwälder, sonst Kiefernforste | Kiefernforst, Buchenhalle, Moorbirken | [Müritz-Nationalpark](https://de.wikipedia.org/wiki/M%C3%BCritz-Nationalpark) |
| Spreewald | Über 12.000 ha Wald in der nassen Niederung; auf Niedermoor wächst Erlenbruch | Erlenbruch, Kiefernforst | [Biosphärenreservat Spreewald](https://de.wikipedia.org/wiki/Biosph%C3%A4renreservat_Spreewald) · [Bruchwald](https://de.wikipedia.org/wiki/Bruchwald) |
| Oberlausitz | Kiefern auf Sand, dazu Eichen und Buchen | Kiefernforst, Fichtenforst, Buchenhalle | [Lausitz](https://de.wikipedia.org/wiki/Lausitz) · [Niederschlesische Heide](https://de.wikipedia.org/wiki/Niederschlesische_Heide) |
| Brandenburg | 37 % Wald, davon rund 70 % Kiefern; kein Bundesland hat mehr Alleen | Kiefernforst, Kiefernheide, Birkenwald | [Brandenburg](https://de.wikipedia.org/wiki/Brandenburg) · [Allee](https://de.wikipedia.org/wiki/Allee) |
| Lüneburger Heide | Heidekraut, Wacholder und Sandbirken, ringsum Kiefernforste | Kiefernheide, Kiefernforst, Eichenmischwald | [Lüneburger Heide](https://de.wikipedia.org/wiki/L%C3%BCneburger_Heide) |
| Altmark und Wendland | Auf Sand Kiefern, auf feuchteren Böden Eichen und Buchen; auch die Geest im Wendland trägt Kiefern | Kiefernforst, Eichenmischwald, Moorbirken | [Altmark](https://de.wikipedia.org/wiki/Altmark) · [Wendland](https://de.wikipedia.org/wiki/Wendland) |
| Moor und Geest | Große Moore; kennzeichnender Baum ist die Moor-Birke | Moorbirken, Kiefernforst, Eichenmischwald | [Emsland](https://de.wikipedia.org/wiki/Emsland) · [Moor-Birke](https://de.wikipedia.org/wiki/Moor-Birke) |
| Niederrhein | Kopfweiden prägen das Bild der Landschaft | Auwald, Eichenmischwald, Kiefernforst | [Kopfweide](https://de.wikipedia.org/wiki/Kopfweide) |
| Münsterland | Äcker, Wiesen, kleine Wälder und Wallhecken im Wechsel, die Münsterländer Parklandschaft | Eichenmischwald, Buchenhalle, Kiefernforst | [Münsterland](https://de.wikipedia.org/wiki/M%C3%BCnsterland) |
| Ruhrgebiet | Auf alten Hüttenflächen wächst Industriewald, vom Rohboden bis zum Vorwald; die Birke kommt als Erste | Birkenwald, Buchenhalle, Eichenmischwald | [Landschaftspark Duisburg-Nord](https://de.wikipedia.org/wiki/Landschaftspark_Duisburg-Nord) · [Hänge-Birke](https://de.wikipedia.org/wiki/H%C3%A4nge-Birke) |
| Bördelandschaft | Schwarzerde mit Weizen und Zuckerrüben; Pyramidenpappeln wachsen als Alleebäume am schnellsten | Eichenmischwald, Buchenhalle, Auwald | [Magdeburger Börde](https://de.wikipedia.org/wiki/Magdeburger_B%C3%B6rde) · [Allee](https://de.wikipedia.org/wiki/Allee) |
| Leipziger Tieflandsbucht | Im Auwald Eschen (40 %), Ahorne (15 %) und Eichen | Hartholzaue, Eichenmischwald, Kiefernforst | [Leipziger Auwald](https://de.wikipedia.org/wiki/Leipziger_Auwald) |
| Harz | Unten Buchen und Fichten, oben Fichten, viele nach dem Borkenkäfer tot; dazwischen kommen Ebereschen und Birken hoch | Buchenhalle, Bergfichtenwald, Totes Fichtenholz; ab 420 m Totes Fichtenholz, Bergfichtenwald, Kahlschlag | [Harz (Mittelgebirge)](https://de.wikipedia.org/wiki/Harz_%28Mittelgebirge%29) |
| Weserbergland | Im Solling Fichten, Buchen und 250 Jahre alte Eichenalleen, im Reinhardswald Buchen und alte Hute-Eichen | Buchenhalle, Fichtenforst, Eichenmischwald | [Solling](https://de.wikipedia.org/wiki/Solling) · [Reinhardswald](https://de.wikipedia.org/wiki/Reinhardswald) |
| Sauerland | Buchen und gepflanzte Fichten, von denen 2018 bis 2023 rund 14.000 ha abstarben; Europas größtes Anbaugebiet für Weihnachtsbäume (18.000 ha) | Fichtenforst, Buchenhalle, Kahlschlag | [Sauerland](https://de.wikipedia.org/wiki/Sauerland) |
| Siegerland und Wittgenstein | Hauberge: Niederwald aus Eichen und Birken | Hauberg, Fichtenforst, Buchenhalle | [Hauberg](https://de.wikipedia.org/wiki/Hauberg) |
| Bergisches Land | Von Natur aus Buchen und Eichen, große Flächen mit Fichten aufgeforstet | Buchenhalle, Eichenmischwald, Hauberg | [Bergisches Land](https://de.wikipedia.org/wiki/Bergisches_Land) |
| Wetterau | Auen und Äcker, nach Osten hin Buchenwälder, Hecken und Streuobst | Buchenhalle, Eichenmischwald, Auwald | [Wetterau](https://de.wikipedia.org/wiki/Wetterau) |
| Westerwald und Taunus | Teils bewaldete Kuppen und Hochflächen aus Basalt; im Taunus steht vorwiegend Wald | Buchenhalle, Eichenmischwald, Fichtenforst | [Westerwald](https://de.wikipedia.org/wiki/Westerwald) · [Taunus](https://de.wikipedia.org/wiki/Taunus) |
| Moseltal | Weinberge an sehr steilen Hängen; im Schiefergebirge Niederwald, die Lohhecken | Hauberg, Eichenmischwald, Fichtenforst | [Mosel](https://de.wikipedia.org/wiki/Mosel) · [Niederwald](https://de.wikipedia.org/wiki/Niederwald) |
| Mittelrhein und Rheinhessen | An den Hängen Reben, Eichen und Hainbuchen; in Rheinhessen Wein, Zuckerrüben und Obst | Eichenmischwald, Hauberg, Auwald | [Mittelrhein](https://de.wikipedia.org/wiki/Mittelrhein) · [Rheinhessen](https://de.wikipedia.org/wiki/Rheinhessen) |
| Deutsche Weinstraße | Reben, in den Gärten Feigen, Pinien, Zypressen und Palmen | Eichenmischwald, Kiefern auf Sandstein | [Deutsche Weinstraße](https://de.wikipedia.org/wiki/Deutsche_Weinstra%C3%9Fe) |
| Pfälzerwald | Buntsandstein mit Buchen, Eichen und Kiefern | Kiefern auf Sandstein, Buchenhalle, Kiefernforst | [Pfälzerwald](https://de.wikipedia.org/wiki/Pf%C3%A4lzerwald) |
| Eifel | Buchenwälder wie im Kermeter, weite Teile mit Fichten bepflanzt, dazu Wacholderheiden | Buchenhalle, Fichtenforst, Wacholderheide | [Nationalpark Eifel](https://de.wikipedia.org/wiki/Nationalpark_Eifel) · [Wacholderheide](https://de.wikipedia.org/wiki/Wacholderheide) |
| Hunsrück und Saarland | Buchenwald auf Quarzit, an steilen Hängen Eichen | Buchenhalle, Fichtenforst, Eichenmischwald | [Nationalpark Hunsrück-Hochwald](https://de.wikipedia.org/wiki/Nationalpark_Hunsr%C3%BCck-Hochwald) |
| Spessart und Odenwald | Eichen und Buchen | Buchenhalle, Eichenmischwald, Kiefernforst | [Spessart](https://de.wikipedia.org/wiki/Spessart) |
| Kaiserstuhl und Markgräflerland | Lössterrassen mit Reben und Obst | Auwald, Buchenhalle, Eichenmischwald | [Kaiserstuhl (Gebirge)](https://de.wikipedia.org/wiki/Kaiserstuhl_%28Gebirge%29) |
| Schwarzwald | Buchen und Tannen, aufgeforstet mit Fichten | Tannenwald, Bergfichtenwald, Buchenhalle | [Schwarzwald](https://de.wikipedia.org/wiki/Schwarzwald) |
| Oberrheinebene | Auf den sandigen Hardtebenen vor allem Kiefern | Kiefernforst, Auwald, Eichenmischwald | [Hardtwald (Karlsruhe)](https://de.wikipedia.org/wiki/Hardtwald_%28Karlsruhe%29) |
| Württembergisches Unterland | Die größten Streuobstbestände am Fuß der Alb, Obstbäume auch an den Straßen; im Schönbuch Laubwald, Fichten und Kiefern | Buchenhalle, Eichenmischwald, Mischwald | [Streuobstwiese](https://de.wikipedia.org/wiki/Streuobstwiese) · [Allee](https://de.wikipedia.org/wiki/Allee) · [Schönbuch](https://de.wikipedia.org/wiki/Sch%C3%B6nbuch) |
| Schwäbische Alb | Kalkbuchenwälder (39 % Buche) und Wacholderheiden | Buchenhalle, Wacholderheide, Fichtenforst | [Schwäbische Alb](https://de.wikipedia.org/wiki/Schw%C3%A4bische_Alb) |
| Bodensee | Rund 1.600 Obstbaubetriebe, 280.000 t Äpfel im Jahr | Buchenhalle, Mischwald, Auwald | [Bodensee](https://de.wikipedia.org/wiki/Bodensee) |
| Oberschwaben und Allgäu | Der Altdorfer Wald besteht hauptsächlich aus Fichten, Buchen sind selten; sonst Milchwirtschaft | Fichtenforst, Mischwald, Moorbirken | [Altdorfer Wald](https://de.wikipedia.org/wiki/Altdorfer_Wald) · [Oberschwaben](https://de.wikipedia.org/wiki/Oberschwaben) |
| Mainfranken | Weinbau an den Talhängen des Mains, im Steigerwald sehr alte Buchenwälder | Eichenmischwald, Buchenhalle, Kiefernforst | [Mainfranken](https://de.wikipedia.org/wiki/Mainfranken) · [Steigerwald](https://de.wikipedia.org/wiki/Steigerwald) |
| Rhön | Basaltkuppen und Buchenwald | Buchenhalle, Basaltblöcke, Fichtenforst | [Rhön](https://de.wikipedia.org/wiki/Rh%C3%B6n) |
| Vogelsberg | Das größte geschlossene Basaltmassiv Europas | Buchenhalle, Fichtenforst, Basaltblöcke | [Vogelsberg](https://de.wikipedia.org/wiki/Vogelsberg) |
| Nordhessen | Alte Buchenwälder am Edersee, UNESCO-Welterbe | Buchenhalle, Eichenmischwald, Fichtenforst | [Nationalpark Kellerwald-Edersee](https://de.wikipedia.org/wiki/Nationalpark_Kellerwald-Edersee) |
| Thüringer Becken und Hainich | Alte Buchenwälder im Hainich, UNESCO-Welterbe | Buchenhalle, Eichenmischwald, Kiefernforst | [Nationalpark Hainich](https://de.wikipedia.org/wiki/Nationalpark_Hainich) |
| Thüringer Wald und Fichtelgebirge | Fichtenwälder herrschen vor, nur an Steilhängen stehen noch Buchen | Bergfichtenwald, Fichtenforst, Totes Fichtenholz | [Naturpark Thüringer Wald](https://de.wikipedia.org/wiki/Naturpark_Th%C3%BCringer_Wald) · [Fichtelgebirge](https://de.wikipedia.org/wiki/Fichtelgebirge) |
| Erzgebirge und Vogtland | Fichten; die Vogelbeere gilt als Nationalbaum und steht oft an Straßen | Bergfichtenwald, Fichtenforst, Buchenhalle | [Vogelbeere](https://de.wikipedia.org/wiki/Vogelbeere) |
| Sächsisches Hügelland | Im Lösshügelland kaum Wald, dafür Getreide, Gemüse und Obst; geschlossen ist der Tharandter Wald | Mischwald, Eichenmischwald, Fichtenforst | [Mittelsächsisches Lösshügelland](https://de.wikipedia.org/wiki/Mittels%C3%A4chsisches_L%C3%B6ssh%C3%BCgelland) · [Tharandter Wald](https://de.wikipedia.org/wiki/Tharandter_Wald) |
| Nürnberger Reichswald | 62 % Kiefern, 19 % Fichten | Kiefernforst, Fichtenforst, Eichenmischwald | [Nürnberger Reichswald](https://de.wikipedia.org/wiki/N%C3%BCrnberger_Reichswald) |
| Fränkische Schweiz und Altmühltal | Felstürme aus Kalk und Dolomit zwischen Laub- und Nadelwald | Felsen im Kalk, Buchenhalle, Wacholderheide | [Fränkische Schweiz](https://de.wikipedia.org/wiki/Fr%C3%A4nkische_Schweiz) |
| Mittelfranken | Äcker, Wiesen und Wälder wechseln kleinräumig; Kiefern im Norden Bayerns | Kiefernforst, Eichenmischwald, Fichtenforst | [Mittelfränkisches Becken](https://de.wikipedia.org/wiki/Mittelfr%C3%A4nkisches_Becken) · [Waldkiefer](https://de.wikipedia.org/wiki/Waldkiefer) |
| Oberpfalz | In den tieferen Lagen vor allem Waldkiefern | Kiefernforst, Fichtenforst, Moorbirken | [Naturpark Oberpfälzer Wald](https://de.wikipedia.org/wiki/Naturpark_Oberpf%C3%A4lzer_Wald) |
| Bayerischer Wald | Bergmischwald, in den Hochlagen Fichten, viele nach dem Borkenkäfer tot | Bergfichtenwald, Tannenwald, Buchenhalle; ab 780 m Totes Fichtenholz, Bergfichtenwald, Tannenwald | [Nationalpark Bayerischer Wald](https://de.wikipedia.org/wiki/Nationalpark_Bayerischer_Wald) |
| Hallertau | Das größte zusammenhängende Hopfenanbaugebiet der Welt (2.400 km²) | Fichtenforst, Mischwald, Kiefernforst | [Hallertau](https://de.wikipedia.org/wiki/Hallertau) |
| Donau und Niederbayern | Im Gäuboden Löss mit Getreide, Mais und Zuckerrüben | Fichtenforst, Mischwald, Auwald | [Gäuboden](https://de.wikipedia.org/wiki/G%C3%A4uboden) |
| Alpenvorland | Wiesen und Wälder im Wechsel | Fichtenforst, Mischwald, Moorbirken | [Alpenvorland](https://de.wikipedia.org/wiki/Alpenvorland) |
| Alpen | Bergmischwald aus Buchen, Tannen und Fichten, höher oben Lärchen | Bergmischwald, Bergfichtenwald, Kahlschlag; ab 1250 m Lärchenwald, Bergfichtenwald | [Bergmischwald](https://de.wikipedia.org/wiki/Bergmischwald) · [Europäische Lärche](https://de.wikipedia.org/wiki/Europ%C3%A4ische_L%C3%A4rche) |
| Mitteldeutschland | Deutschlands Wald im Schnitt: 22 % Kiefern, 21 % Fichten, 17 % Buchen, 12 % Eichen | Mischwald, Buchenhalle, Kiefernforst | [Wald in Deutschland](https://de.wikipedia.org/wiki/Wald_in_Deutschland) |

## Nachbarn und der Rest der Welt

| Gegend | So ist es dort in echt | Wälder im Spiel | Quellen |
| --- | --- | --- | --- |
| Wiener Becken und Donauland | Im Wienerwald Buchen, Eichen und Hainbuchen, im Südosten fast zur Hälfte Nadelwald mit Schwarzkiefern | Schwarzkiefernwald, Eichenmischwald, Auwald | [Wienerwald](https://de.wikipedia.org/wiki/Wienerwald) · [Schwarzkiefer](https://de.wikipedia.org/wiki/Schwarzkiefer) |
| Steirisches Hügelland | 61 % Wald, dazwischen Wiesen, Obst- und Weingärten; bei Gleisdorf die Apfelstraße | Mischwald, Buchenhalle, Kiefernforst | [Steiermark](https://de.wikipedia.org/wiki/Steiermark) · [Steirische Apfelstraße](https://de.wikipedia.org/wiki/Steirische_Apfelstra%C3%9Fe) |
| Schweizer Mittelland | Buchen und Tannen, dazu gepflanzte Fichten; Äpfel vor allem im Thurgau | Buchenhalle, Mischwald, Fichtenforst | [Mittelland (Schweiz)](https://de.wikipedia.org/wiki/Mittelland_%28Schweiz%29) |
| Elsass | Im Hagenauer Forst lichte Kiefern und Eichen auf Sand, in den Vogesen Buchen mit Tannen | Eichenmischwald, Buchenhalle, Auwald | [Heiliger Forst](https://de.wikipedia.org/wiki/Heiliger_Forst) · [Vogesen](https://de.wikipedia.org/wiki/Vogesen) |
| Pariser Becken und Burgund | Im Wald von Fontainebleau 45 % Eichen, 40 % Kiefern, 10 % Buchen und Felsen aus Sandstein; Alleen an den Nationalstraßen | Eichenmischwald, Buchenhalle, Kiefern auf Sandstein | [Wald von Fontainebleau](https://de.wikipedia.org/wiki/Wald_von_Fontainebleau) · [Allee](https://de.wikipedia.org/wiki/Allee) |
| Landes de Gascogne | 90 % Seekiefern auf 10.000 km² | Seekiefernforst, Moorbirken | [Landes de Gascogne](https://de.wikipedia.org/wiki/Landes_de_Gascogne) |
| Provence und Languedoc | Oliven, Obst und Wein, dazwischen Macchie; am Canal du Midi standen 42.000 Platanen | Macchie mit Pinien, Pinienwald, Steineichen | [Provence](https://de.wikipedia.org/wiki/Provence) · [Macchie](https://de.wikipedia.org/wiki/Macchie) · [Canal du Midi](https://de.wikipedia.org/wiki/Canal_du_Midi) |
| Mittelmeerküste | Aleppo-Kiefern und Macchie an trockenen Küsten | Macchie mit Pinien, Pinienwald, Steineichen | [Aleppo-Kiefer](https://de.wikipedia.org/wiki/Aleppo-Kiefer) · [Macchie](https://de.wikipedia.org/wiki/Macchie) |
| Toskana und Latium | Pinien, Ölbäume und Reben; die Zypresse ist der Alleebaum der Toskana | Steineichen, Eichenmischwald, Pinienwald | [Toskana](https://de.wikipedia.org/wiki/Toskana) · [Mittelmeer-Zypresse](https://de.wikipedia.org/wiki/Mittelmeer-Zypresse) |
| Süditalien und Sizilien | Hartweizen, Wein, Oliven und Zitrusfrüchte, größere Wälder nur in den Bergen | Macchie mit Pinien, Steineichen, Pinienwald | [Sizilien](https://de.wikipedia.org/wiki/Sizilien) |
| Poebene | Zuckerrüben, Mais, Weizen und Reis; Italien hat 118.800 ha Pappelpflanzungen | Pappelpflanzung, Auwald | [Po-Ebene](https://de.wikipedia.org/wiki/Po-Ebene) · [Pappeln](https://de.wikipedia.org/wiki/Pappeln) |
| Apennin | Flaumeichen, Zerreichen und Edelkastanien, darüber Buchen, auf Kalk auch Schwarzkiefern | Buchenhalle, Eichenmischwald, Schwarzkiefernwald | [Apennin](https://de.wikipedia.org/wiki/Apennin) |
| Kastilische Hochebene | Dehesas: beweidete Haine aus Stein- und Korkeichen | Steineichenhain, Steineichen, Pinienwald | [Dehesa](https://de.wikipedia.org/wiki/Dehesa) · [Steineiche](https://de.wikipedia.org/wiki/Steineiche) |
| Atlantikküste Spaniens | Große Pflanzungen aus Eukalyptus und Nadelbäumen, an der Küste Seekiefern | Eukalyptuswald, Eichenmischwald, Seekiefernforst | [Galicien](https://de.wikipedia.org/wiki/Galicien) · [See-Kiefer](https://de.wikipedia.org/wiki/See-Kiefer) |
| Portugal | Getreidefelder mit Olivenhainen und Korkeichen, Eukalyptus, an der Südküste Kiefern | Steineichenhain, Eukalyptuswald, Pinienwald | [Portugal](https://de.wikipedia.org/wiki/Portugal) |
| Kanaren und Kapverden | Die Kanarische Kiefer ist der wichtigste Forstbaum, die Dattelpalme das Natursymbol der Inseln; Kap Verde ist sehr trocken | Trockenbusch, Kanarenkiefern | [Kanarische Kiefer](https://de.wikipedia.org/wiki/Kanarische_Kiefer) · [Kanarische Dattelpalme](https://de.wikipedia.org/wiki/Kanarische_Dattelpalme) · [Kap Verde](https://de.wikipedia.org/wiki/Kap_Verde) |
| Holländisches Polderland | Hinter Deichen trockengepumptes Land; Reihen von Kopfweiden prägen die Landschaft | Auwald, Eichenmischwald | [Polder](https://de.wikipedia.org/wiki/Polder) · [Knotwilg](https://nl.wikipedia.org/wiki/Knotwilg) |
| Veluwe und Twente | Kiefernwald und Heide | Kiefernforst, Kiefernheide, Buchenhalle | [Veluwe](https://de.wikipedia.org/wiki/Veluwe) |
| Flandern und Brabant | Im Sonienwald bei Brüssel alte Buchenhallen, daneben Eichen, Eschen und Ahorne | Buchenhalle, Eichenmischwald, Auwald | [Sonienwald](https://de.wikipedia.org/wiki/Sonienwald) |
| Ardennen | Zumeist Eichen und Buchen, dazu Erlen, Birken und Eschen | Eichenmischwald, Buchenhalle, Fichtenforst | [Ardennen](https://de.wikipedia.org/wiki/Ardennen) |
| Dänemark | Größtenteils Laubwald, vor allem Buchen und Eichen | Buchenhalle, Eichenmischwald, Fichtenforst | [Dänemark](https://de.wikipedia.org/wiki/D%C3%A4nemark) |
| Südschweden | Weite Nadelwälder, nach Norden mehr Birken; reine Laubwälder nur ganz im Süden | Nordischer Wald, Birkenwald, Bergfichtenwald | [Schweden](https://de.wikipedia.org/wiki/Schweden) |
| Norwegen | Fichtenwald, wo es feucht ist, Kiefernwald, wo es trocken ist | Nordischer Wald, Bergfichtenwald, Birken am Fjell; ab 700 m Birken am Fjell | [Norwegen](https://de.wikipedia.org/wiki/Norwegen) |
| Finnland | 86 % Wald: 50 % Kiefern, 30 % Fichten, 16,5 % Birken | Kiefernforst, Nordischer Wald, Birkenwald | [Finnland](https://de.wikipedia.org/wiki/Finnland) |
| Lappland | Fichten auf frischen, Kiefern auf trockenen Böden, dazwischen Birken; ganz im Norden bleiben nur gedrungene Birken | Lappland, Birken am Fjell, Moorbirken | [Lappland](https://de.wikipedia.org/wiki/Lappland) · [Finnland](https://de.wikipedia.org/wiki/Finnland) |
| Polnisches Tiefland | Im Kampinos-Wald bei Warschau Kiefern auf Dünen, Erlen in den Sümpfen | Kiefernforst, Birkenwald, Eichenmischwald | [Nationalpark Kampinos](https://de.wikipedia.org/wiki/Nationalpark_Kampinos) |
| Schlesien und Kleinpolen | Im Tiefland Kiefernheide, in den Beskiden Fichten, darunter Mischwald mit Tannen und Buchen | Kiefernforst, Mischwald, Buchenhalle | [Niederschlesische Heide](https://de.wikipedia.org/wiki/Niederschlesische_Heide) · [Schlesische Beskiden](https://de.wikipedia.org/wiki/Schlesische_Beskiden) |
| Litauen | Im Dzūkija-Nationalpark Kiefern, dazu Birken, Fichten und Erlen | Kiefernforst, Birkenwald, Nordischer Wald | [Dzūkija National Park](https://en.wikipedia.org/wiki/Dz%C5%ABkija_National_Park) |
| Böhmen | Im Böhmerwald herrschen Fichten vor; das Böhmische Mittelgebirge ist für sein Obst bekannt | Fichtenforst, Kiefernforst, Buchenhalle | [Biosphärenreservat Šumava](https://de.wikipedia.org/wiki/Biosph%C3%A4renreservat_%C5%A0umava) · [Böhmisches Mittelgebirge](https://de.wikipedia.org/wiki/B%C3%B6hmisches_Mittelgebirge) |
| Slawonien | Auen- und Eichenwälder; die slawonische Eiche geht in alle Welt | Eichenmischwald, Auwald | [Slawonien](https://de.wikipedia.org/wiki/Slawonien) |
| Kroatisches Bergland | 85 % Laubwald, 15 % Nadelwald; im Gorski kotar Buchen und Tannen auf Kalk | Buchenhalle, Eichenmischwald, Tannenwald | [Kroatien](https://de.wikipedia.org/wiki/Kroatien) · [Gorski kotar](https://de.wikipedia.org/wiki/Gorski_kotar) |
| England | Buchenwälder in den Chilterns, uralte Eichen im Sherwood Forest, 390.000 km Hecken | Eichenmischwald, Buchenhalle | [Chiltern Hills](https://de.wikipedia.org/wiki/Chiltern_Hills) · [Sherwood Forest](https://de.wikipedia.org/wiki/Sherwood_Forest) · [Hedge](https://en.wikipedia.org/wiki/Hedge) |
| Schottland | Im Caledonian Forest Kiefern, Birken, Ebereschen, Espen und Wacholder | Kaledonischer Kiefernwald, Fichtenforst, Birken am Fjell | [Caledonian Forest](https://en.wikipedia.org/wiki/Caledonian_Forest) |
| Irland | Bei Killarney einer der ältesten Eichenwälder der Insel; Felder zwischen jahrhundertealten Hecken | Eichenmischwald, Fichtenforst, Auwald | [Killarney-Nationalpark](https://de.wikipedia.org/wiki/Killarney-Nationalpark) · [Hedge](https://en.wikipedia.org/wiki/Hedge) |
| Malta | Fast ohne Wald und große Bäume: Johannisbrot, Ölbäume, Sträucher | Trockenbusch, Pinienwald | [Malta](https://de.wikipedia.org/wiki/Malta) |
| Florida | Sumpf-Kiefern bis in die Mitte Floridas, Königspalmen in den Everglades | Sumpfkiefern, Palmenhain | [Sumpf-Kiefer](https://de.wikipedia.org/wiki/Sumpf-Kiefer) · [Königspalme](https://de.wikipedia.org/wiki/K%C3%B6nigspalme) |
| Südstaaten | Eichen und Hickorys, zur Küste hin Sumpf-Kiefern; die Virginia-Eiche steht für den alten Süden | Sumpfkiefern, Eichenmischwald | [Southeastern mixed forests](https://en.wikipedia.org/wiki/Southeastern_mixed_forests) · [Sumpf-Kiefer](https://de.wikipedia.org/wiki/Sumpf-Kiefer) · [Quercus virginiana](https://en.wikipedia.org/wiki/Quercus_virginiana) |
| Texas Hill Country | Wacholder (Ashe juniper) und Lebenseichen auf Kalkhügeln; der Säulenkaktus aus den Western wächst in ganz Texas nicht wild | Steineichen, Wacholderheide | [Texas Hill Country](https://en.wikipedia.org/wiki/Texas_Hill_Country) · [No Saguaro in Texas](https://www.texasmonthly.com/article/the-texanist-no-saguaro-in-texas/) |
| Prärie | Für Wald zu trocken; Pappeln (Cottonwood) an den Flüssen | Auwald, Eichenmischwald | [Great Plains](https://de.wikipedia.org/wiki/Great_Plains) · [Populus deltoides](https://en.wikipedia.org/wiki/Populus_deltoides) |
| Appalachen und Neuengland | Vermont ist zu 77 % von Laubwald bedeckt, vor allem von Ahorn | Ahornwald, Buchenhalle, Nordischer Wald | [Vermont](https://de.wikipedia.org/wiki/Vermont) · [New England–Acadian forests](https://en.wikipedia.org/wiki/New_England%E2%80%93Acadian_forests) |
| Große Seen | Zucker- und Rot-Ahorn, Buchen, Birken und Espen, dazu Kiefern und Fichten | Ahornwald, Birkenwald, Nordischer Wald | [Western Great Lakes forests](https://en.wikipedia.org/wiki/Western_Great_Lakes_forests) |
| Rocky Mountains | Gelb-Kiefern und Zitterpappeln, die in Utah riesige Klone bilden | Gelbkiefernwald, Bergfichtenwald, Espenwald | [Gelb-Kiefer](https://de.wikipedia.org/wiki/Gelb-Kiefer) · [Amerikanische Zitterpappel](https://de.wikipedia.org/wiki/Amerikanische_Zitterpappel) |
| Wüsten des Südwestens | Saguaro-Kakteen in der Sonora-Wüste | Kakteenwüste, Trockenbusch | [Sonora-Wüste](https://de.wikipedia.org/wiki/Sonora-W%C3%BCste) |
| Großes Becken | Beifußsteppe (sagebrush, 38,7 %) mit Wacholder und kleinen Kiefern | Trockenbusch, Wacholderheide | [Great Basin Desert](https://en.wikipedia.org/wiki/Great_Basin_Desert) |
| Kalifornien | Kalifornische Steineichen; gepflanzt wird am häufigsten die Washingtonpalme | Steineichen, Trockenbusch, Gelbkiefernwald | [Kalifornische Steineiche](https://de.wikipedia.org/wiki/Kalifornische_Steineiche) · [Washingtonia robusta](https://en.wikipedia.org/wiki/Washingtonia_robusta) |
| Pazifischer Nordwesten | Gemäßigter Regenwald aus Douglasien, Rotzedern, Sitka-Fichten und Hemlocktannen, darunter Farne | Regenwald, Ahornwald, Kahlschlag | [Pacific temperate rainforests](https://en.wikipedia.org/wiki/Pacific_temperate_rainforests) |
| Nordmexiko | Dornbusch mit Mesquite, dazwischen Haine aus Lebenseichen | Trockenbusch, Kakteenwüste, Steineichen | [Tamaulipan mezquital](https://en.wikipedia.org/wiki/Tamaulipan_mezquital) |
| Karibik | Die Königspalme ist hier zu Hause | Palmenhain | [Königspalme](https://de.wikipedia.org/wiki/K%C3%B6nigspalme) |
| Jordanien | Kleine Wälder aus Kiefern, Zypressen, Eichen und Akazien | Trockenbusch, Macchie mit Pinien | [Jordanien](https://de.wikipedia.org/wiki/Jordanien) |
| Armenien | Aprikosen, Feigen und Granatäpfel; die Aprikose gehört zu den Symbolen des Landes | Steineichen, Eichenmischwald | [Armenien](https://de.wikipedia.org/wiki/Armenien) |
| Kap der Guten Hoffnung | Fynbos aus niedrigen Hartlaubsträuchern; die Pinien brachten der Sage nach die Hugenotten mit | Trockenbusch, Pinienwald | [Fynbos](https://de.wikipedia.org/wiki/Fynbos) · [Pinus pinea](https://en.wikipedia.org/wiki/Pinus_pinea) |
| Japan | Sicheltannen stehen auf 12 % des ganzen Landes | Sicheltannenforst, Ahornwald | [Sicheltanne](https://de.wikipedia.org/wiki/Sicheltanne) |

## Alleen

Je Gegend steht im Code, welcher Baum an ihren Alleen wächst und welcher Anteil der Landstraßen eine ist.

- Linden im Nordosten: Brandenburg ist das alleenreichste Bundesland, Mecklenburg-Vorpommern hat rund
  4.000 km ([Allee](https://de.wikipedia.org/wiki/Allee)).
- Linden in Wyk auf Föhr ([Foto](https://commons.wikimedia.org/wiki/File:002_2016_06_11_Allee.jpg)). Dort ist auch der Zubringer eine Allee, denn
  eine Landstraße gibt es auf der Insel im Spiel nicht.
- Obstbäume in Württemberg und überall, wo gemostet wurde (ebenda). Im Solling 250 Jahre alte Eichenalleen
  ([Solling](https://de.wikipedia.org/wiki/Solling)).
- Vogelbeeren im Erzgebirge und in anderen Mittelgebirgen ([Vogelbeere](https://de.wikipedia.org/wiki/Vogelbeere)).
- Platanen in Frankreich ([Platanen](https://de.wikipedia.org/wiki/Platanen), [Canal du Midi](https://de.wikipedia.org/wiki/Canal_du_Midi)),
  Zypressen in der Toskana ([Mittelmeer-Zypresse](https://de.wikipedia.org/wiki/Mittelmeer-Zypresse)), Washingtonpalmen in
  Südkalifornien, Königspalmen in der Karibik.

## Hecken

- Schleswig-Holstein, Münsterland: Wallhecken ([Knick](https://de.wikipedia.org/wiki/Knick_%28Wallhecke%29)).
- England und Irland: Allein England hat 390.000 km Hecken, viele sind über 700 Jahre alt
  ([Hedge](https://en.wikipedia.org/wiki/Hedge)).
- Wetterau: Hecken zwischen den Äckern ([Wetterau](https://de.wikipedia.org/wiki/Wetterau)).
- In Börden, Marschen, Hochebenen und Wüsten stehen kaum welche.

## Was auf den Äckern wächst

Seit dem zweiten Teil hat jede Gegend auch ihre eigenen Felder, und sie stehen wirklich da: Korn hüfthoch, Mais über Kopf,
Hopfen am sieben Meter hohen Draht. Bis dahin lagen überall dieselben acht Farbflächen im Gras.

- `src/world/xxl/flur.js`: 30 Arten von Feldern und ihre Anteile je Gegend, `src/world/kit/flursachen.js`: die Pflanzen am
  Feldrand, `src/world/xxl/feldbau.js` und `fieldtex.js`: die Flächen mit ihren Mustern.
- In Deutschland folgen die Anteile den Anbauflächen des Bundeslands, die das Statistische Bundesamt für 2022 nennt (`LAND`
  in `flur.js`, Fachserie 3 Reihe 3.1.2).
- Dazu kommt, wofür eine Gegend bekannt ist. **Dieser Anteil ist größer als in echt**, damit man im Vorbeifahren sieht, wo man
  ist: Von den Feldern an der Straße trägt in der Hallertau die Hälfte Hopfen und in Dithmarschen fast ein Drittel Kohl.
- Außerhalb Deutschlands sind die Anteile nach den Quellen geschätzt.
- Es ist immer Hochsommer, aber alles steht so, wie man es kennt: Der Raps blüht, obwohl er das im Mai tut, und auf dem Spargel
  liegt die Folie. Ein Sechstel der Kornfelder ist schon abgeerntet, auf den Stoppeln liegen Ballen.

Die Spalte „Auf den Feldern im Spiel“ nennt die drei häufigsten Früchte, `tools/flur-test.mjs` vergleicht sie mit dem Code.

### Deutschland

| Gegend | Auf den Feldern im Spiel | So ist es dort in echt | Quellen |
| --- | --- | --- | --- |
| Nordseemarsch | Kohl, Mais, Weizen | Einer der größten deutschen Kohlerzeuger; der Anbau begann Ende des 19. Jahrhunderts | [Dithmarschen](https://de.wikipedia.org/wiki/Dithmarschen) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Altes Land | Obst, Mais, Weizen | Das größte geschlossene Obstanbaugebiet Nordeuropas | [Altes Land](https://de.wikipedia.org/wiki/Altes_Land) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Sylt und Helgoland | Mais, Weizen, Raps | Wie in ganz Schleswig-Holstein. In der Marsch von Sylt prägen Weiden das Bild, das Oberland von Helgoland ist Grünland; im Spiel liegt auf beiden kein Feld an der Straße | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Sylt](https://de.wikipedia.org/wiki/Sylt) |
| Föhr | Mais, Weizen, Raps | Neben Weizen wird vor allem Mais angebaut | [Föhr](https://de.wikipedia.org/wiki/F%C3%B6hr) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Holsteinische Knicks | Mais, Weizen, Raps | Wie in ganz Schleswig-Holstein: Mais und Weizen vor Gerste und Raps | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Ostseeküste und Rügen | Weizen, Raps, Mais | Wie in ganz Mecklenburg-Vorpommern: Auf mehr als jedem fünften Feld steht Raps, so viel wie in keinem anderen Bundesland | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mecklenburgische Seenplatte | Weizen, Raps, Mais | Wie in ganz Mecklenburg-Vorpommern: viel Weizen und Raps | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Spreewald | Gemüse, Mais, Weizen | Rund 500 Hektar Gurken für die Spreewälder Gurken | [Spreewald](https://de.wikipedia.org/wiki/Spreewald) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Oberlausitz | Weizen, Raps, Mais | Wie in ganz Sachsen: Weizen, Gerste, Raps und Mais | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Brandenburg | Mais, Weizen, Roggen | Auf fast jedem fünften Feld Roggen; um Beelitz das größte Spargelgebiet des Landes | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Beelitz](https://de.wikipedia.org/wiki/Beelitz) |
| Lüneburger Heide | Kartoffeln, Weizen, Mais | Um Uelzen vor allem Kartoffeln, dazu Getreide und Zuckerrüben; auf dem Sand Roggen und Spargel | [Landkreis Uelzen](https://de.wikipedia.org/wiki/Landkreis_Uelzen) · [Roggen](https://de.wikipedia.org/wiki/Roggen) · [Gemüsespargel](https://de.wikipedia.org/wiki/Gem%C3%BCsespargel) |
| Altmark und Wendland | Weizen, Mais, Raps | Äcker, Wiesen und Forste zu je einem Drittel; Roggen ist das Getreide der Sandböden | [Altmark](https://de.wikipedia.org/wiki/Altmark) · [Roggen](https://de.wikipedia.org/wiki/Roggen) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Moor und Geest | Mais, Weizen, Roggen | Im Oldenburger Münsterland über 4.500 Hektar Obst und Gemüse, und die Niedersächsische Spargelstraße | [Oldenburger Münsterland](https://de.wikipedia.org/wiki/Oldenburger_M%C3%BCnsterland) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Niederrhein | Mais, Weizen, Gerste | Gemüse um Straelen, Spargel auf den Sandböden von Walbeck | [Straelen](https://de.wikipedia.org/wiki/Straelen) · [Walbeck (Geldern)](https://de.wikipedia.org/wiki/Walbeck_%28Geldern%29) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Münsterland | Mais, Weizen, Gerste | Wie in ganz Nordrhein-Westfalen, dazu Spargel um Füchtorf | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Gemüsespargel](https://de.wikipedia.org/wiki/Gem%C3%BCsespargel) |
| Ruhrgebiet | Mais, Weizen, Gerste | Wie in ganz Nordrhein-Westfalen: Weizen, Mais und Gerste | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Bördelandschaft | Weizen, Zuckerrüben, Raps | Auf dem Löss vor allem Weizen und Zuckerrüben, kaum ein Baum | [Magdeburger Börde](https://de.wikipedia.org/wiki/Magdeburger_B%C3%B6rde) · [Hildesheimer Börde](https://de.wikipedia.org/wiki/Hildesheimer_B%C3%B6rde) · [Soester Börde](https://de.wikipedia.org/wiki/Soester_B%C3%B6rde) |
| Leipziger Tieflandsbucht | Weizen, Raps, Mais | Lössboden, wie ihn Weizen und Zuckerrüben brauchen | [Leipziger Tieflandsbucht](https://de.wikipedia.org/wiki/Leipziger_Tieflandsbucht) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Harz | Weizen, Mais, Raps | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Weserbergland | Mais, Weizen, Gerste | Mehr Wald und weniger Äcker als sonst in Niedersachsen; Hafer ist ein Getreide der Mittelgebirge | [Landkreis Holzminden](https://de.wikipedia.org/wiki/Landkreis_Holzminden) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Sauerland | Mais, Weizen, Gerste | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Siegerland und Wittgenstein | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Bergisches Land | Mais, Weizen, Gerste | Viele eigene Obstsorten; nach Osten hin wird das Wetter für Äcker ungünstig | [Bergisches Land](https://de.wikipedia.org/wiki/Bergisches_Land) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Wetterau | Weizen, Gerste, Mais | Äcker auf fruchtbarem Löss, nach Osten hin Streuobst | [Wetterau](https://de.wikipedia.org/wiki/Wetterau) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Westerwald und Taunus | Weizen, Gerste, Mais | Kriftel nennt sich „Obstgarten des Vordertaunus“: Äpfel, Kirschen und Erdbeeren neben dem Getreide | [Kriftel](https://de.wikipedia.org/wiki/Kriftel) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Moseltal | Wein, Weizen, Gerste | Das größte Weingebiet der Welt in Steillagen | [Mosel (Weinanbaugebiet)](https://de.wikipedia.org/wiki/Mosel_%28Weinanbaugebiet%29) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mittelrhein und Rheinhessen | Wein, Weizen, Gerste | Rheinhessen ist das Land der Reben und Rüben, dazu Äpfel, Spargel, Sonnenblumen und Getreide | [Rheinhessen](https://de.wikipedia.org/wiki/Rheinhessen) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Deutsche Weinstraße | Wein, Gemüse, Weizen | Reben an der Haardt, in der Ebene davor Obst und Gemüse | [Deutsche Weinstraße](https://de.wikipedia.org/wiki/Deutsche_Weinstra%C3%9Fe) · [Vorderpfalz](https://de.wikipedia.org/wiki/Vorderpfalz) |
| Pfälzerwald | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Eifel | Weizen, Gerste, Mais | Äcker nur in den tieferen Teilen, etwa in der Südeifel und im Maifeld | [Eifel](https://de.wikipedia.org/wiki/Eifel) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Hunsrück und Saarland | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Spessart und Odenwald | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Kaiserstuhl und Markgräflerland | Wein, Obst, Weizen | Reben auf Lössterrassen; in Tälern wie dem Eggenertal überwiegend Obst | [Kaiserstuhl (Gebirge)](https://de.wikipedia.org/wiki/Kaiserstuhl_%28Gebirge%29) · [Markgräflerland](https://de.wikipedia.org/wiki/Markgr%C3%A4flerland) |
| Schwarzwald | Weizen, Mais, Gerste | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Oberrheinebene | Mais, Weizen, Spargel | Spargel, Obst, Gemüse und Tabak; Mais war in Baden schon im 19. Jahrhundert verbreiteter als sonst in Deutschland | [Oberrheinische Tiefebene](https://de.wikipedia.org/wiki/Oberrheinische_Tiefebene) · [Mais](https://de.wikipedia.org/wiki/Mais) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Württembergisches Unterland | Weizen, Mais, Wein | Der Kraichgau zählt zu den Kornkammern Süddeutschlands, dazu Wein, Obst und Zuckerrüben | [Kraichgau](https://de.wikipedia.org/wiki/Kraichgau) · [Württemberg (Weinanbaugebiet)](https://de.wikipedia.org/wiki/W%C3%BCrttemberg_%28Weinanbaugebiet%29) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Schwäbische Alb | Weizen, Mais, Gerste | Hauptsächlich Sommergerste, Winterweizen und Wintergerste, dazu wieder Dinkel und Linsen | [Schwäbische Alb](https://de.wikipedia.org/wiki/Schw%C3%A4bische_Alb) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Bodensee | Obst, Hopfen, Wein | Um Tettnang bedeutender Anbau von Obst und Hopfen | [Tettnang](https://de.wikipedia.org/wiki/Tettnang) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Oberschwaben und Allgäu | Weizen, Mais, Gerste | Im Schussenbecken Hopfengärten und Obst, sonst Milchwirtschaft und Getreide | [Oberschwaben](https://de.wikipedia.org/wiki/Oberschwaben) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mainfranken | Wein, Weizen, Gerste | Wein am Main, auf dem Löss Zuckerrüben, Weizen, Braugerste und Raps | [Mainfranken](https://de.wikipedia.org/wiki/Mainfranken) · [Ochsenfurter Gau](https://de.wikipedia.org/wiki/Ochsenfurter_Gau) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Rhön | Weizen, Gerste, Mais | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Vogelsberg | Weizen, Gerste, Mais | Außen mischen sich Wiesen und Äcker unter den Wald | [Vogelsberg](https://de.wikipedia.org/wiki/Vogelsberg) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Nordhessen | Weizen, Gerste, Mais | Witzenhausen gilt als das größte geschlossene Kirschengebiet Europas | [Witzenhausen](https://de.wikipedia.org/wiki/Witzenhausen) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Thüringer Becken und Hainich | Weizen, Raps, Gerste | Fruchtbare Äcker; an der Fahner Höhe seit dem 19. Jahrhundert viel Obst | [Thüringer Becken](https://de.wikipedia.org/wiki/Th%C3%BCringer_Becken) · [Fahner Höhe](https://de.wikipedia.org/wiki/Fahner_H%C3%B6he) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Thüringer Wald und Fichtelgebirge | Weizen, Raps, Gerste | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Erzgebirge und Vogtland | Weizen, Raps, Mais | Im Vogtland wuchsen schon Kartoffeln, bevor Friedrich II. sie 1746 befahl | [Vogtland](https://de.wikipedia.org/wiki/Vogtland) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Sächsisches Hügelland | Weizen, Raps, Mais | Die Lommatzscher Pflege gilt als Kornkammer Sachsens; zwischen Grimma, Döbeln und Oschatz stehen 1.300 Hektar Obst | [Lommatzscher Pflege](https://de.wikipedia.org/wiki/Lommatzscher_Pflege) · [Dürrweitzschen (Grimma)](https://de.wikipedia.org/wiki/D%C3%BCrrweitzschen_%28Grimma%29) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Nürnberger Reichswald | Gemüse, Mais, Weizen | Das Knoblauchsland zwischen Nürnberg, Fürth und Erlangen ist eines der größten Gemüsegebiete Deutschlands | [Knoblauchsland](https://de.wikipedia.org/wiki/Knoblauchsland) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Fränkische Schweiz und Altmühltal | Mais, Weizen, Gerste | Das größte zusammenhängende Süßkirschengebiet Deutschlands | [Süßkirsche](https://de.wikipedia.org/wiki/S%C3%BC%C3%9Fkirsche) · [Fränkische Schweiz](https://de.wikipedia.org/wiki/Fr%C3%A4nkische_Schweiz) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mittelfranken | Mais, Weizen, Gerste | Wie in ganz Bayern; um Spalt wächst seit mindestens 1341 Hopfen | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Spalt](https://de.wikipedia.org/wiki/Spalt) |
| Oberpfalz | Mais, Weizen, Gerste | Der Amberger Pfarrer Johann Heinrich Werner machte die Kartoffel hier zum Volksnahrungsmittel | [Johann Heinrich Werner](https://de.wikipedia.org/wiki/Johann_Heinrich_Werner) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Bayerischer Wald | Mais, Weizen, Gerste | Getreide wie im ganzen Land; Hafer verträgt das kühle, nasse Wetter der Mittelgebirge, Zuckerrüben fehlt der tiefe Boden | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Zuckerrübe](https://de.wikipedia.org/wiki/Zuckerr%C3%BCbe) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Hallertau | Hopfen, Mais, Weizen | Das größte zusammenhängende Hopfenanbaugebiet der Welt | [Hallertau](https://de.wikipedia.org/wiki/Hallertau) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Donau und Niederbayern | Weizen, Mais, Gerste | Im Gäuboden auf großen Feldern Weizen und Zuckerrüben, dazu Mais, Kartoffeln und Feldgemüse | [Gäuboden](https://de.wikipedia.org/wiki/G%C3%A4uboden) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Alpenvorland | Mais, Weizen, Gerste | Wie in ganz Bayern; Hafer steht auch im Alpenvorland | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) · [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) |
| Alpen | Mais, Weizen, Gerste | Kaum Äcker; Hafer wächst bis in 1.700 Metern Höhe | [Saat-Hafer](https://de.wikipedia.org/wiki/Saat-Hafer) · [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |
| Mitteldeutschland | Weizen, Raps, Gerste | Wie in ganz Thüringen: Weizen, Gerste und Raps | [Anbaustatistik 2022](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/DEHeft_derivate_00070844/2030312228004.pdf) |

### Nachbarn und der Rest der Welt

| Gegend | Auf den Feldern im Spiel | So ist es dort in echt | Quellen |
| --- | --- | --- | --- |
| Wiener Becken und Donauland | Wein, Weizen, Mais | Im Weinviertel Österreichs größtes Weinbaugebiet, im Marchfeld Getreide und Gemüse, im Waldviertel Graumohn | [Weinviertel](https://de.wikipedia.org/wiki/Weinviertel) · [Marchfeld](https://de.wikipedia.org/wiki/Marchfeld) · [Waldviertel](https://de.wikipedia.org/wiki/Waldviertel) |
| Steirisches Hügelland | Mais, Kürbisse, Obst | Im Süden Ölkürbisse, um Gleisdorf die Steirische Apfelstraße, dazu Wein | [Steirisches Kürbiskernöl](https://de.wikipedia.org/wiki/Steirisches_K%C3%BCrbiskern%C3%B6l) · [Steirische Apfelstraße](https://de.wikipedia.org/wiki/Steirische_Apfelstra%C3%9Fe) · [Steiermark](https://de.wikipedia.org/wiki/Steiermark) |
| Schweizer Mittelland | Weizen, Mais, Obst | Weizen, Gerste, Hafer, Roggen, Kartoffeln, Mais, Rüben und Raps; im Thurgau Obst für den Most | [Agriculture in Switzerland](https://en.wikipedia.org/wiki/Agriculture_in_Switzerland) · [Kanton Thurgau](https://de.wikipedia.org/wiki/Kanton_Thurgau) |
| Elsass | Wein, Kohl, Weizen | Wein vor den Vogesen, Hopfen, und eines der größten Weißkohlgebiete Europas | [Elsass](https://de.wikipedia.org/wiki/Elsass) · [Krautergersheim](https://de.wikipedia.org/wiki/Krautergersheim) |
| Pariser Becken und Burgund | Weizen, Raps, Gerste | Getreide, Zuckerrüben und Raps, Wein in Burgund, dazu drei Viertel des Flachses der EU (2006) | [Agriculture in France](https://en.wikipedia.org/wiki/Agriculture_in_France) · [Gemeiner Lein](https://de.wikipedia.org/wiki/Gemeiner_Lein) · [Burgund](https://de.wikipedia.org/wiki/Burgund) |
| Landes de Gascogne | Mais, Wein | Neben dem Kiefernwald großflächig Mais, im Norden die Weinberge von Bordeaux | [Nouvelle-Aquitaine](https://en.wikipedia.org/wiki/Nouvelle-Aquitaine) · [Chalosse](https://de.wikipedia.org/wiki/Chalosse) |
| Provence und Languedoc | Wein, Lavendel, Oliven | Lavendel ist die Pflanze der Hochprovence; in der Camargue Reis und Wein | [Echter Lavendel](https://de.wikipedia.org/wiki/Echter_Lavendel) · [Camargue](https://de.wikipedia.org/wiki/Camargue) |
| Mittelmeerküste | Zitrusfrüchte, Oliven, Wein | Um Valencia reifen 60 % der spanischen Zitrusfrüchte, dort und im Delta des Ebro wächst Reis | [Agriculture in Spain](https://en.wikipedia.org/wiki/Agriculture_in_Spain) · [Reis](https://de.wikipedia.org/wiki/Reis) |
| Toskana und Latium | Wein, Oliven, Weizen | Reben und Oliven auf den Hügeln, im Hinterland Getreide, in den trockengelegten Sümpfen Sonnenblumen | [Toskana](https://de.wikipedia.org/wiki/Toskana) · [Tuscany](https://en.wikipedia.org/wiki/Tuscany) |
| Süditalien und Sizilien | Oliven, Weizen, Wein | Der Süden Italiens lebt von Weizen und Zitrusfrüchten, Apulien von seinen Oliven | [Agriculture in Italy](https://en.wikipedia.org/wiki/Agriculture_in_Italy) · [Apulien](https://de.wikipedia.org/wiki/Apulien) |
| Poebene | Mais, Reis, Weizen | Der Norden Italiens baut vor allem Mais, Reis, Zuckerrüben und Soja an | [Agriculture in Italy](https://en.wikipedia.org/wiki/Agriculture_in_Italy) · [Reis](https://de.wikipedia.org/wiki/Reis) |
| Apennin | Weizen, Oliven, Wein | Umbrien ist für Olivenöl und Wein bekannt; auf fast einem Drittel der Felder Italiens steht Getreide | [Umbria](https://en.wikipedia.org/wiki/Umbria) · [Agriculture in Italy](https://en.wikipedia.org/wiki/Agriculture_in_Italy) |
| Kastilische Hochebene | Gerste, Wein, Weizen | Gerste, Weizen, Oliven und Wein; La Mancha ist mit 190.000 Hektar das größte Weingebiet Spaniens | [Agriculture in Spain](https://en.wikipedia.org/wiki/Agriculture_in_Spain) · [Kastilien-La Mancha](https://de.wikipedia.org/wiki/Kastilien-La_Mancha) |
| Atlantikküste Spaniens | Mais, Klee, Wein | Für den Mais stehen überall Speicher auf Stelzen, die Hórreos; sonst Weiden für Milchkühe | [Hórreo](https://de.wikipedia.org/wiki/H%C3%B3rreo) · [Galicien](https://de.wikipedia.org/wiki/Galicien) · [Asturien](https://de.wikipedia.org/wiki/Asturien) |
| Portugal | Oliven, Wein, Weizen | Im Alentejo Wein, Oliven und Korkeichen, im Land auch Weizen und Mais | [Alentejo](https://de.wikipedia.org/wiki/Alentejo) · [Agriculture in Portugal](https://en.wikipedia.org/wiki/Agriculture_in_Portugal) |
| Kanaren und Kapverden | Gemüse, Wein, Kartoffeln | Bananen, Tomaten, Gurken, Kartoffeln und Wein | [Kanarische Inseln](https://de.wikipedia.org/wiki/Kanarische_Inseln) |
| Holländisches Polderland | Tulpen, Kartoffeln, Weizen | Um Lisse Tulpen auf sandigem Boden, sonst Getreide, Gemüse und Früchte | [Keukenhof](https://de.wikipedia.org/wiki/Keukenhof) · [Niederlande](https://de.wikipedia.org/wiki/Niederlande) |
| Veluwe und Twente | Klee, Mais, Kartoffeln | Äcker und Weiden nur am Rand von Wald und Heide | [Veluwe](https://de.wikipedia.org/wiki/Veluwe) · [Niederlande](https://de.wikipedia.org/wiki/Niederlande) |
| Flandern und Brabant | Mais, Weizen, Kartoffeln | Im Haspengau Weizen, Mais und Zuckerrüben, in Belgien dazu Kartoffeln und 16.000 Hektar Flachs | [Hespengau](https://de.wikipedia.org/wiki/Hespengau) · [Belgien](https://de.wikipedia.org/wiki/Belgien) · [Gemeiner Lein](https://de.wikipedia.org/wiki/Gemeiner_Lein) |
| Ardennen | Mais, Klee, Gerste | Ackerbau und Viehzucht zwischen Hecken | [Ardennen](https://de.wikipedia.org/wiki/Ardennen) |
| Dänemark | Gerste, Weizen, Klee | Auf 60 % der Fläche Gerste, Hafer, Weizen und Roggen, sonst Futterpflanzen und Flachs | [Dänemark](https://de.wikipedia.org/wiki/D%C3%A4nemark) |
| Südschweden | Weizen, Gerste, Raps | Im Süden Weizen, Raps und Zuckerrüben, weiter nördlich Gerste und Hafer | [Agriculture in Sweden](https://en.wikipedia.org/wiki/Agriculture_in_Sweden) · [Schonen](https://de.wikipedia.org/wiki/Schonen) |
| Norwegen | Gerste, Klee, Hafer | Fast nur Hafer, Roggen und Gerste, sonst Weiden | [Agriculture in Norway](https://en.wikipedia.org/wiki/Agriculture_in_Norway) |
| Finnland | Gerste, Hafer, Klee | Gerste vor Hafer, Kartoffeln und Weizen; um Suonenjoki Erdbeeren | [Agriculture in Finland](https://en.wikipedia.org/wiki/Agriculture_in_Finland) · [Suonenjoki](https://de.wikipedia.org/wiki/Suonenjoki) |
| Lappland | Klee, Gerste, Kartoffeln | Nirgends auf der Welt wächst Getreide weiter nördlich; je weiter im Norden, desto mehr Vieh | [Agriculture in Finland](https://en.wikipedia.org/wiki/Agriculture_in_Finland) |
| Polnisches Tiefland | Roggen, Obst, Weizen | Polen ist der zweitgrößte Roggen- und der drittgrößte Apfelerzeuger der Welt, dazu Weizen, Kartoffeln und Mais | [Agriculture in Poland](https://en.wikipedia.org/wiki/Agriculture_in_Poland) |
| Schlesien und Kleinpolen | Weizen, Raps, Mais | Weizen, Roggen, Gerste, Hafer, Mais, Kartoffeln, Raps und Zuckerrüben | [Silesia](https://en.wikipedia.org/wiki/Silesia) · [Agriculture in Poland](https://en.wikipedia.org/wiki/Agriculture_in_Poland) |
| Litauen | Weizen, Klee, Raps | Weizen vor Zuckerrüben, Gerste, Raps und Kartoffeln | [Agriculture in Lithuania](https://en.wikipedia.org/wiki/Agriculture_in_Lithuania) |
| Böhmen | Weizen, Raps, Gerste | Hopfen um Saaz, in Mähren Getreide, Raps und Zuckerrüben; Tschechien liefert Blaumohn | [Saazer Hopfen](https://de.wikipedia.org/wiki/Saazer_Hopfen) · [Mähren](https://de.wikipedia.org/wiki/M%C3%A4hren) · [Schlafmohn](https://de.wikipedia.org/wiki/Schlafmohn) |
| Slawonien | Mais, Weizen, Zuckerrüben | Kroatien baut Mais, Weizen, Zuckerrüben, Kartoffeln, Wein und Obst an | [Kroatien](https://de.wikipedia.org/wiki/Kroatien) · [Agriculture in Croatia](https://en.wikipedia.org/wiki/Agriculture_in_Croatia) |
| Kroatisches Bergland | Mais, Klee, Kartoffeln | Kroatien baut Mais, Weizen, Zuckerrüben, Kartoffeln, Wein und Obst an | [Kroatien](https://de.wikipedia.org/wiki/Kroatien) · [Agriculture in Croatia](https://en.wikipedia.org/wiki/Agriculture_in_Croatia) |
| England | Weizen, Gerste, Raps | Auf drei Vierteln der Äcker Getreide, mehr als die Hälfte davon Weizen; in East Anglia viel Gerste, in Kent Obst und Hopfen | [Agriculture in the United Kingdom](https://en.wikipedia.org/wiki/Agriculture_in_the_United_Kingdom) · [East Anglia](https://de.wikipedia.org/wiki/East_Anglia) · [Kent](https://de.wikipedia.org/wiki/Kent) |
| Schottland | Gerste, Klee, Weizen | Im Osten Weizen und Gerste auf sehr guten Böden, sonst Weiden | [Agriculture in Scotland](https://en.wikipedia.org/wiki/Agriculture_in_Scotland) |
| Irland | Gerste, Klee, Kartoffeln | Vor allem Gras, dazu Gerste, Weizen, Hafer und Kartoffeln | [Agriculture in Ireland](https://en.wikipedia.org/wiki/Agriculture_in_Ireland) |
| Malta | Gemüse, Kartoffeln, Wein | Kartoffeln, Blumenkohl, Tomaten, Weizen, Gerste, Wein, Oliven und Zitrusfrüchte | [Agriculture in Malta](https://en.wikipedia.org/wiki/Agriculture_in_Malta) |
| Florida | Zitrusfrüchte, Zuckerrohr, Gemüse | Orangen, Zuckerrohr, Tomaten und Erdbeeren | [Agriculture in Florida](https://en.wikipedia.org/wiki/Agriculture_in_Florida) |
| Südstaaten | Baumwolle, Soja, Mais | Der Baumwollgürtel; in Georgia auch Erdnüsse, Mais und Soja | [Cotton Belt](https://en.wikipedia.org/wiki/Cotton_Belt) · [Agriculture in Georgia](https://en.wikipedia.org/wiki/Agriculture_in_Georgia_%28U.S._state%29) |
| Texas Hill Country | Baumwolle, Hirse, Mais | Kein Staat der USA erntet mehr Baumwolle; dazu Sorghumhirse, bei der die USA weltweit vorn liegen | [Agriculture in Texas](https://en.wikipedia.org/wiki/Agriculture_in_Texas) · [Sorghumhirsen](https://de.wikipedia.org/wiki/Sorghumhirsen) |
| Prärie | Mais, Soja, Weizen | Im Corn Belt Mais und Soja, in Kansas Weizen | [Corn Belt](https://de.wikipedia.org/wiki/Corn_Belt) · [Kansas](https://de.wikipedia.org/wiki/Kansas) |
| Appalachen und Neuengland | Mais, Klee, Obst | Milchwirtschaft in Vermont, Kartoffeln in Maine, Äpfel und Silomais in Pennsylvania | [New England](https://en.wikipedia.org/wiki/New_England) · [Vermont](https://en.wikipedia.org/wiki/Vermont) · [Pennsylvania](https://en.wikipedia.org/wiki/Pennsylvania) |
| Große Seen | Mais, Soja, Obst | Mais und Soja, in Michigan auch Kirschen, Äpfel und Zuckerrüben | [Agriculture in Michigan](https://en.wikipedia.org/wiki/Agriculture_in_Michigan) · [Agriculture in Wisconsin](https://en.wikipedia.org/wiki/Agriculture_in_Wisconsin) |
| Rocky Mountains | Klee, Weizen, Mais | Im Osten Colorados Mais, Weizen und Heu | [Colorado](https://en.wikipedia.org/wiki/Colorado) |
| Wüsten des Südwestens | Klee, Gemüse, Baumwolle | Nur bewässert: Luzerne, Salat, Zuckerrüben und Baumwolle, etwa im Imperial Valley | [Imperial Valley](https://en.wikipedia.org/wiki/Imperial_Valley) · [Arizona](https://en.wikipedia.org/wiki/Arizona) |
| Großes Becken | Kartoffeln, Klee, Weizen | Idaho erntet ein Drittel der Kartoffeln der USA | [Agriculture in Idaho](https://en.wikipedia.org/wiki/Agriculture_in_Idaho) · [Idaho](https://de.wikipedia.org/wiki/Idaho) |
| Kalifornien | Wein, Obst, Zitrusfrüchte | Trauben, Mandeln, Orangen und Zitronen, dazu Gemüse und Reis | [Kalifornien](https://de.wikipedia.org/wiki/Kalifornien) · [Kalifornisches Längstal](https://de.wikipedia.org/wiki/Kalifornisches_L%C3%A4ngstal) · [Reis](https://de.wikipedia.org/wiki/Reis) |
| Pazifischer Nordwesten | Weizen, Obst, Hopfen | Washington liefert drei Viertel des Hopfens und mehr als die Hälfte der Äpfel der USA, dazu Weizen und Kartoffeln | [Agriculture in Washington](https://en.wikipedia.org/wiki/Agriculture_in_Washington_%28state%29) · [Hop production in the United States](https://en.wikipedia.org/wiki/Hop_production_in_the_United_States) |
| Nordmexiko | Mais, Weizen, Gemüse | Mais und Weizen, dazu Gemüse und Sorghumhirse | [Agriculture in Mexico](https://en.wikipedia.org/wiki/Agriculture_in_Mexico) · [Sorghumhirsen](https://de.wikipedia.org/wiki/Sorghumhirsen) |
| Karibik | Zuckerrohr, Gemüse, Kartoffeln | Seit dem 16. Jahrhundert Zuckerrohr | [Zuckerrohr](https://de.wikipedia.org/wiki/Zuckerrohr) |
| Jordanien | Oliven, Gemüse, Weizen | Im Hochland Weizen, Gerste und Oliven, im Jordantal Tomaten, Gurken und Zitrusfrüchte | [Agriculture in Jordan](https://en.wikipedia.org/wiki/Agriculture_in_Jordan) |
| Armenien | Obst, Wein, Weizen | Kartoffeln, Weizen, Trauben, Gerste, Äpfel und Aprikosen | [Agriculture in Armenia](https://en.wikipedia.org/wiki/Agriculture_in_Armenia) |
| Kap der Guten Hoffnung | Wein, Weizen, Obst | Weinbau; Südafrika erntet auch Mais, Weizen und Äpfel | [Westkap](https://de.wikipedia.org/wiki/Westkap) · [Agriculture in South Africa](https://en.wikipedia.org/wiki/Agriculture_in_South_Africa) |
| Japan | Reis, Gemüse, Soja | Reis ist die wichtigste Kulturpflanze, dazu Bohnen | [Japan](https://de.wikipedia.org/wiki/Japan) |

## Was auf den Weiden steht

Wo die Karte Grünland zeigt, lag bis zum dritten Teil überall dieselbe leere Wiese mit ein paar Bäumen. Jetzt stehen dort die
Tiere der Gegend, um sie herum die Zäune, die man dort kennt, und auf den gemähten Wiesen liegt das Heu.

- `src/world/xxl/weide.js`: elf Arten von Grünland (`WIESEN`), 48 Rassen (`RASSEN`) und was davon in welcher Gegend steht (`WEIDEN`).
  `src/world/kit/weidetiere.js`: die Herden aus Plüsch, `src/world/kit/weidesachen.js`: Zäune, Mauern, Heu und Stadel.
- Ein Hof hält auf 1,4 Kilometern Straße höchstens zwei Rassen und setzt überall denselben Zaun. Danach kommt der nächste Hof, und
  jede Straße hat andere.
- **Welche Tiere in einer Gegend stehen, folgt den Quellen. Wie viele es an der Straße sind, ist geschätzt.** Rassen, für die eine
  Gegend bekannt ist, sieht man dort öfter als in echt.
- Es ist immer Sommer: Das Vieh ist draußen, das Heu ist gemäht, und die Heide blüht.

Die Spalte „Im Spiel vor allem in“ nennt bis zu drei Gegenden, in denen die Rasse den größten Anteil der Tiere stellt.
`tools/weide-test.mjs` vergleicht sie mit dem Code.

| Rasse | Im Spiel vor allem in | So ist es in echt | Quellen |
| --- | --- | --- | --- |
| Schwarzbunte | Große Seen, Altmark und Wendland, Litauen | Holsteiner sind die häufigste Milchkuh Deutschlands. Ihr Vorläufer, das Schwarzbunte Niederungsrind, kommt von den Küsten Norddeutschlands und der Niederlande | [Holstein-Rind](https://de.wikipedia.org/wiki/Holstein-Rind) · [Deutsches Schwarzbuntes Niederungsrind](https://de.wikipedia.org/wiki/Deutsches_Schwarzbuntes_Niederungsrind) |
| Rotbunte | Finnland, Veluwe und Twente, Lappland | Holsteiner gibt es auch rot-weiß. In Finnland stehen sie für Ayrshire-Rinder, die braun-weiß gescheckt sind | [Holstein-Rind](https://de.wikipedia.org/wiki/Holstein-Rind) · [Ayrshire-Rind](https://de.wikipedia.org/wiki/Ayrshire-Rind) |
| Fleckvieh | Bayerischer Wald, Donau und Niederbayern, Hallertau | Weißer Kopf, blassgelb bis rotbraun gescheckt. Im Schwarzwald steht es für Vorder- und Hinterwälder, die beide aus dem Südschwarzwald stammen | [Fleckvieh](https://de.wikipedia.org/wiki/Fleckvieh) · [Vorderwälder-Rind](https://de.wikipedia.org/wiki/Vorderw%C3%A4lder-Rind) · [Hinterwälder-Rind](https://de.wikipedia.org/wiki/Hinterw%C3%A4lder-Rind) |
| Braunvieh | Oberschwaben und Allgäu, Bodensee, Schweizer Mittelland | Zu Hause im Allgäu, in Schwaben, Vorarlberg, Westtirol und der Ostschweiz | [Braunvieh](https://de.wikipedia.org/wiki/Braunvieh) |
| Hochlandrind | Schottland, Veluwe und Twente | Die älteste registrierte Viehrasse (1884). In den Niederlanden weiden sie frei auf der Heide der Veluwe | [Schottisches Hochlandrind](https://de.wikipedia.org/wiki/Schottisches_Hochlandrind) · [Nationalpark Veluwezoom](https://de.wikipedia.org/wiki/Nationalpark_Veluwezoom) |
| Graurinder | Slawonien, Wiener Becken und Donauland, Süditalien und Sizilien | Graue Rinder mit weit ausladenden Hörnern: das Ungarische Steppenrind auch am Neusiedler See, das Maremmaner Rind in der südlichen Toskana, die Podolica in Süditalien | [Ungarisches Steppenrind](https://de.wikipedia.org/wiki/Ungarisches_Steppenrind) · [Maremmaner Rind](https://de.wikipedia.org/wiki/Maremmaner_Rind) · [Podolica](https://de.wikipedia.org/wiki/Podolica) |
| Longhorn | Texas Hill Country | Hörner bis über 2,5 Meter Spannweite, das Fell in vielen Farben | [Texas Longhorn](https://de.wikipedia.org/wiki/Texas_Longhorn) |
| Angus | Kalifornien, Prärie, Südstaaten | Meist einfarbig schwarz, ohne Hörner, aus Ostschottland. In den USA eine der häufigsten Fleischrassen | [Aberdeen Angus](https://de.wikipedia.org/wiki/Aberdeen_Angus) |
| Angler Rind | Holsteinische Knicks | Einfarbig dunkelrot bis sattbraun, entstanden in Angeln zwischen Schlei und Flensburger Förde | [Angler (Rind)](https://de.wikipedia.org/wiki/Angler_%28Rind%29) |
| Rotes Höhenvieh | Harz, Siegerland und Wittgenstein, Vogelsberg | Alte, einfarbig rote Rassen der Mittelgebirge von Niedersachsen bis Bayern, im Harz das Harzer Rotvieh | [Rotes Höhenvieh](https://de.wikipedia.org/wiki/Rotes_H%C3%B6henvieh) · [Harzer Rotvieh](https://de.wikipedia.org/wiki/Harzer_Rotvieh) |
| Gelbvieh | Mainfranken, Mittelfranken, Fränkische Schweiz und Altmühltal | Auch Frankenvieh genannt, einfarbig gelb | [Gelbvieh](https://de.wikipedia.org/wiki/Gelbvieh) |
| Glanrind | Pfälzerwald, Hunsrück und Saarland, Mittelrhein und Rheinhessen | Vorwiegend in Rheinland-Pfalz zu Hause, einfarbig gelblich | [Glanrind](https://de.wikipedia.org/wiki/Glanrind) |
| Limpurger | Württembergisches Unterland | Die älteste noch lebende Rinderrasse Württembergs, hell- bis rotgelb | [Limpurger](https://de.wikipedia.org/wiki/Limpurger) |
| Murnau-Werdenfelser | Alpenvorland | Robuste alte Landrasse aus Oberbayern | [Murnau-Werdenfelser-Rind](https://de.wikipedia.org/wiki/Murnau-Werdenfelser-Rind) |
| Grauvieh | Alpen | In Tirol und Südtirol, auf den Almen im ganzen österreichischen Alpenraum | [Tiroler Grauvieh](https://de.wikipedia.org/wiki/Tiroler_Grauvieh) |
| Charolais | Pariser Becken und Burgund | Einfarbig weiß bis cremefarben, benannt nach der Gegend um Charolles | [Charolais](https://de.wikipedia.org/wiki/Charolais) |
| Limousin | Landes de Gascogne | Aus der gleichnamigen Region in Zentralfrankreich | [Limousin (Rind)](https://de.wikipedia.org/wiki/Limousin_%28Rind%29) |
| Blonde d'Aquitaine | Landes de Gascogne | Aus dem Südwesten Frankreichs | [Blonde d’Aquitaine](https://de.wikipedia.org/wiki/Blonde_d%E2%80%99Aquitaine) |
| Weißblaue Belgier | Ardennen, Flandern und Brabant | Weiß, schwarz-weiß oder blau-weiß und sehr kräftig | [Weißblaue Belgier](https://de.wikipedia.org/wiki/Wei%C3%9Fblaue_Belgier) |
| Piemonteser | Poebene | Weiß-gelblich mit Grau, vor allem im Piemont | [Piemonteser Rind](https://de.wikipedia.org/wiki/Piemonteser_Rind) |
| Chianina | Toskana und Latium, Apennin | Die größte Rinderrasse der Welt, aus der Toskana, Umbrien und den Marken | [Chianina](https://de.wikipedia.org/wiki/Chianina) |
| Rotvieh | Südschweden, Dänemark, Norwegen | Die roten Milchkühe des Nordens: in Dänemark, Schweden und Norwegen je eine eigene Rasse, in Norwegen die häufigste | [Rotes Dänisches Milchrind](https://de.wikipedia.org/wiki/Rotes_D%C3%A4nisches_Milchrind) · [Schwedisches Rotvieh](https://de.wikipedia.org/wiki/Schwedisches_Rotvieh) · [Norwegisches Rotvieh](https://de.wikipedia.org/wiki/Norwegisches_Rotvieh) |
| Asturische Rinder | Atlantikküste Spaniens, Armenien | Asturien ist die Milchkammer Spaniens. Für den Käse Afuega’l Pitu geben Frisona-Kühe und die einheimischen Asturiana de los Valles die Milch. In Armenien stehen sie für die Rinder der Bergweiden | [Asturien](https://de.wikipedia.org/wiki/Asturien) · [Afuega’l Pitu](https://de.wikipedia.org/wiki/Afuega%E2%80%99l_Pitu) · [Agriculture in Armenia](https://en.wikipedia.org/wiki/Agriculture_in_Armenia) |
| rotbraune Rinder | Portugal | Im Süden des Alentejo weidet das Vieh zwischen Kork- und Steineichen (der Farbton ist für das Spiel gewählt) | [Alentejo](https://de.wikipedia.org/wiki/Alentejo) |
| Barrosã | Portugal | Aus dem nördlichen Portugal | [Barrosã](https://de.wikipedia.org/wiki/Barros%C3%A3) |
| Kampfrind | Kastilische Hochebene, Provence und Languedoc | In Spanien, Portugal und Südfrankreich; die Stiere schwarz, viele Kühe rotbraun | [Spanisches Kampfrind](https://de.wikipedia.org/wiki/Spanisches_Kampfrind) · [Camargue](https://de.wikipedia.org/wiki/Camargue) |
| Hereford | Wüsten des Südwestens, Prärie, Texas Hill Country | Aus Herefordshire in England, beliebt auch bei den Züchtern im Südwesten der USA | [Hereford-Rind](https://de.wikipedia.org/wiki/Hereford-Rind) |
| Brahman | Florida, Karibik, Nordmexiko | Ein Zebu, ab 1900 in den Südstaaten der USA gezüchtet, meist hell- bis mittelgrau | [Brahman (Zebu)](https://de.wikipedia.org/wiki/Brahman_%28Zebu%29) |
| Jersey | Appalachen und Neuengland | Gelblich bis hellbraun, von der Kanalinsel Jersey; Milchwirtschaft prägt Vermont | [Jersey-Rind](https://de.wikipedia.org/wiki/Jersey-Rind) · [Vermont](https://de.wikipedia.org/wiki/Vermont) |
| Wagyū | Japan | Rinderrassen japanischen Ursprungs, meist schwarz | [Wagyū](https://de.wikipedia.org/wiki/Wagy%C5%AB) |
| Schafe | Kap der Guten Hoffnung, Thüringer Becken und Hainich, Kroatisches Bergland | Das Merinolandschaf stellt etwa 30 Prozent der deutschen Schafe. In der übrigen Welt stehen sie für die weißen Schafe des Landes | [Merinolandschaf](https://de.wikipedia.org/wiki/Merinolandschaf) · [Yorkshire Dales](https://de.wikipedia.org/wiki/Yorkshire_Dales) |
| Deichschafe | Sylt und Helgoland, Nordseemarsch, Föhr | Schafe beweiden an der Nordsee Deiche und Salzwiesen, auf Sylt auch die Heide; in den Niederlanden ist das Texelschaf die häufigste Rasse | [Nationalpark Schleswig-Holsteinisches Wattenmeer](https://de.wikipedia.org/wiki/Nationalpark_Schleswig-Holsteinisches_Wattenmeer) · [Texelschaf](https://de.wikipedia.org/wiki/Texelschaf) |
| Coburger Fuchsschaf | Fränkische Schweiz und Altmühltal | Alte Landschafrasse karger Mittelgebirge, rötliche Wolle | [Coburger Fuchsschaf](https://de.wikipedia.org/wiki/Coburger_Fuchsschaf) |
| Gotlandschaf | Südschweden | Silbergrau bis dunkelbraun, vor allem in Schweden | [Gotlandschaf](https://de.wikipedia.org/wiki/Gotlandschaf) |
| Schwarzköpfe | Rhön, Jordanien, Schottland | Weiße Wolle, dunkler Kopf: in der Rhön das Rhönschaf, in Nordhessen das Schwarzkopfschaf, in Schottland das Scottish Blackface. In Jordanien stehen sie für Fettschwanzschafe | [Rhönschaf](https://de.wikipedia.org/wiki/Rh%C3%B6nschaf) · [Deutsches schwarzköpfiges Fleischschaf](https://de.wikipedia.org/wiki/Deutsches_schwarzk%C3%B6pfiges_Fleischschaf) · [Scottish Blackface](https://de.wikipedia.org/wiki/Scottish_Blackface) · [Fettschwanzschafe](https://de.wikipedia.org/wiki/Fettschwanzschafe) |
| Pommersches Landschaf | Ostseeküste und Rügen | Sehr alte Landrasse mit blaugrauer bis bräunlicher Wolle und dunklem Kopf | [Rauhwolliges Pommersches Landschaf](https://de.wikipedia.org/wiki/Rauhwolliges_Pommersches_Landschaf) |
| Heidschnucken | Lüneburger Heide | Die Graue Gehörnte Heidschnucke hält mit ihren Schäfern die Lüneburger Heide offen | [Heidschnucke](https://de.wikipedia.org/wiki/Heidschnucke) · [Lüneburger Heide](https://de.wikipedia.org/wiki/L%C3%BCneburger_Heide) |
| Ziegen | Kanaren und Kapverden, Malta, Mittelmeerküste | Braune und weiße. In der Bunten Deutschen Edelziege gingen 1928 alle braunen Ziegen Deutschlands auf; auch auf den Kanaren werden Ziegen gehalten | [Bunte Deutsche Edelziege](https://de.wikipedia.org/wiki/Bunte_Deutsche_Edelziege) · [Kanarische Inseln](https://de.wikipedia.org/wiki/Kanarische_Inseln) |
| Thüringer Waldziege | Thüringer Wald und Fichtelgebirge | Hell- bis dunkelbraun, um 1900 aus thüringischen Landschlägen entstanden | [Thüringer Waldziege](https://de.wikipedia.org/wiki/Th%C3%BCringer_Waldziege) |
| schwarze Ziegen | Jordanien | In Jordanien leben über eine Million Schafe und 500.000 Ziegen | [Jordanien](https://de.wikipedia.org/wiki/Jordanien) |
| Warmblut | Südstaaten, Schwäbische Alb, Lüneburger Heide | Hannoveraner aus dem Landgestüt Celle, Holsteiner, Westfalen, Württemberger aus Marbach. Lexington in Kentucky nennt sich Pferdehauptstadt der Welt | [Hannoveraner (Pferd)](https://de.wikipedia.org/wiki/Hannoveraner_%28Pferd%29) · [Holsteiner](https://de.wikipedia.org/wiki/Holsteiner) · [Westfälisches Pferdestammbuch](https://de.wikipedia.org/wiki/Westf%C3%A4lisches_Pferdestammbuch) · [Württemberger Warmblut](https://de.wikipedia.org/wiki/W%C3%BCrttemberger_Warmblut) · [Bluegrass region](https://en.wikipedia.org/wiki/Bluegrass_region) |
| Reitpferde | Oberrheinebene, Ruhrgebiet, Großes Becken | Warmblüter in mehreren Farben, im Großen Becken stehen sie für die Mustangs: Über die Hälfte aller Mustangs lebt in Nevada | [Warmblüter (Pferd)](https://de.wikipedia.org/wiki/Warmbl%C3%BCter_%28Pferd%29) · [Mustang (Pferd)](https://de.wikipedia.org/wiki/Mustang_%28Pferd%29) |
| Rappen | Böhmen, Atlantikküste Spaniens, Holländisches Polderland | Friesen in den Niederlanden, Asturcón-Ponys in Asturien, Kladruber in Böhmen, die es nur als Schimmel und Rappen gibt | [Friese](https://de.wikipedia.org/wiki/Friese) · [Asturcon-Pony](https://de.wikipedia.org/wiki/Asturcon-Pony) · [Kladruber](https://de.wikipedia.org/wiki/Kladruber) |
| Schimmel | Provence und Languedoc, Steirisches Hügelland, Irland | Camargue-Pferde im Rhonedelta, Lipizzaner in Piber, Connemara-Ponys in Irland, Lusitanos in Portugal, Kladruber in Böhmen | [Camargue-Pferd](https://de.wikipedia.org/wiki/Camargue-Pferd) · [Lipizzaner](https://de.wikipedia.org/wiki/Lipizzaner) · [Connemara-Pony](https://de.wikipedia.org/wiki/Connemara-Pony) · [Lusitano](https://de.wikipedia.org/wiki/Lusitano) · [Kladruber](https://de.wikipedia.org/wiki/Kladruber) |
| Fjordpferd | Norwegen | Aus dem Vestland Norwegens, immer ein Falbe mit Aalstrich | [Norwegisches Fjordpferd](https://de.wikipedia.org/wiki/Norwegisches_Fjordpferd) |
| Konik | Polnisches Tiefland | Falbes Pony mit dunklem Aalstrich, vor allem aus Polen | [Konik](https://de.wikipedia.org/wiki/Konik) |
| Haflinger | Schwarzwald, Alpenvorland, Spessart und Odenwald | Gebirgspferd vom Tschögglberg in Südtirol: Fuchs mit flachsblonder bis weißer Mähne | [Haflinger](https://de.wikipedia.org/wiki/Haflinger) |
| Gänse | Elsass, Wiener Becken und Donauland, Landes de Gascogne | Die Diepholzer Gans stammt aus den Mooren um Diepholz; Gänse stehen auch auf den Weiden Dithmarschens | [Diepholzer Gans](https://de.wikipedia.org/wiki/Diepholzer_Gans) · [Dithmarschen](https://de.wikipedia.org/wiki/Dithmarschen) |

### Zäune, Wiesen und Heu

- Holz und Draht gibt es überall; Holzzäune stehen um Pferde- wie um Rinderweiden, dazu kommen Elektrozäune
  ([Weidezaun](https://de.wikipedia.org/wiki/Weidezaun)). In den USA machte der Stacheldraht das Weideland der Rancher dicht
  ([Stacheldraht](https://de.wikipedia.org/wiki/Stacheldraht)). Pferde stehen im Spiel nie hinter Draht, sondern hinter Holz,
  Mauern oder breiten Bändern.
- Trockenmauern um Äcker und Weiden: Südeuropa, Irland, Nordengland, Wales und die Alpen
  ([Trockenmauerwerk](https://de.wikipedia.org/wiki/Trockenmauerwerk)).
- Schweden, Norwegen, Finnland: Zäune aus schräg gelegten Stangen, die zwischen Paaren von Pfählen klemmen
  ([Roundpole fence](https://en.wikipedia.org/wiki/Roundpole_fence)).
- USA: der Zickzackzaun aus gespaltenen Stangen, der ohne Pfosten steht
  ([Split-rail fence](https://en.wikipedia.org/wiki/Split-rail_fence)), und die Bretterzäune der Gestüte in Kentucky
  ([Bluegrass region](https://en.wikipedia.org/wiki/Bluegrass_region)).
- Marsch und Polder: Gräben statt Zäune, sie entwässern das Land ([Marschland](https://de.wikipedia.org/wiki/Marschland),
  [Polder](https://de.wikipedia.org/wiki/Polder)).
- Heu liegt in Schwaden, in Ballen oder als Silage in Folie gewickelt ([Heu](https://de.wikipedia.org/wiki/Heu),
  [Grassilage](https://de.wikipedia.org/wiki/Grassilage)). Im Spreewald steht es in Schobern, in den Alpen hing es früher auf
  Heinzen und liegt bis heute in Heustadeln ([Dieme](https://de.wikipedia.org/wiki/Dieme),
  [Scheune](https://de.wikipedia.org/wiki/Scheune)).
- Streuobst: Baden-Württemberg voran, vor allem das Vorland der Schwäbischen Alb, darunter weiden Rinder oder Schafe
  ([Streuobstwiese](https://de.wikipedia.org/wiki/Streuobstwiese)).
- Wacholderheiden entstehen, wo Schafe und Ziegen weiden: Schwäbische Alb und Altmühltal
  ([Wacholderheide](https://de.wikipedia.org/wiki/Wacholderheide), [Magerrasen](https://de.wikipedia.org/wiki/Magerrasen)).
- Kastilien, Extremadura, Alentejo: lichte Haine aus Stein- und Korkeichen, unter denen das Vieh weidet
  ([Dehesa](https://de.wikipedia.org/wiki/Dehesa), [Alentejo](https://de.wikipedia.org/wiki/Alentejo)).
- Lappland: Zwergsträucher und Flechten über der Baumgrenze ([Fjell](https://de.wikipedia.org/wiki/Fjell)).
- Störche: Polen gilt als ihr Land, vor allem Masuren (für Litauen nebenan ist der Anteil übernommen). Dazu kommen das
  Elsass, der Spreewald und Rühstädt an der Elbe, das storchenreichste Dorf Deutschlands
  ([Weißstorch](https://de.wikipedia.org/wiki/Wei%C3%9Fstorch),
  [Rühstädt](https://de.wikipedia.org/wiki/R%C3%BChst%C3%A4dt)).

## Die Dörfer

Wo die Karte Siedlung zeigt, standen bis zum vierten Teil von Norwegen bis Malta dieselben vier Häuser in zufälligen Farben. Jetzt
hat jede Gegend ihr eigenes Dorf. Der Besitzer dazu: „Wenn du Städte oder Dörfer optimierst, sieh dir bitte vorher das Original an.“
Deshalb kamen zuerst Fotos und Artikel aus rund 45 Gegenden an die Reihe und danach die Modelle.

- `src/world/xxl/dorf.js`: welche Häuser, Scheunen und Kirchen in welcher Gegend stehen (`DOERFER`), wie das Dorf angelegt ist
  (`FORMEN`) und in welchen Farben es verputzt ist. In 18 Gebieten baut ein Teil der Gegend anders als der Rest, zum Beispiel in der
  Normandie, in Kent und im Engadin (`UNTER`).
- `src/world/xxl/dorfplan.js`: der Plan eines Dorfs an der Landstraße. Hin wie zurück steht dort derselbe Ort mit derselben Kirche.
  Er beginnt hinter der Vorstadt einer Großstadt (`vorstadt.js`) und lässt Flüsse, Felder und Burgberge frei (`ortsrand.js`).
- `src/world/xxl/vorgarten.js`: Zäune, Hecken, Mauern, Beete, Wege zur Haustür und Einfahrten.
- `src/world/kit/dorfhaeuser.js`, `dorfhaeuser-sued.js`, `dorfhaeuser-fern.js`: 110 Häuser und Scheunen, `dorfkirchen.js`: 31 Kirchen,
  `dorfgarten.js`: Zäune und was sonst vor dem Haus steht. `dorfbau.js` hat die Bauteile dafür, `dorfstoff.js` den Stoff mit den
  Fenstern, von denen nachts drei von sieben leuchten.
- `src/world/xxl/gartenjahr.js`: was in den Beeten und an den Lauben zur Jahreszeit blüht. Häuser, Zäune und Beete stehen das
  ganze Jahr am selben Platz, es wechseln nur Pflanzen und Farben:
  - Frühling: Tulpen (Anfang April bis Ende Mai, [Garten-Tulpe](https://de.wikipedia.org/wiki/Garten-Tulpe)) und Narzissen (März
    und April, [Gelbe Narzisse](https://de.wikipedia.org/wiki/Gelbe_Narzisse)), in Japan und den Südstaaten Azaleen.
  - Sommer: die Blumen der Gegend aus `vorgarten.js`, etwa Rosen, Hortensien und Lavendel (Juni bis August,
    [Echter Lavendel](https://de.wikipedia.org/wiki/Echter_Lavendel)) oder Oleander (Mitte Juni bis September,
    [Oleander](https://de.wikipedia.org/wiki/Oleander)).
  - Herbst: Astern (August bis November, [Raublatt-Aster](https://de.wikipedia.org/wiki/Raublatt-Aster)).
  - Winter an einem kalten Ort (bis 5 °C, nördlich von 45° von Dezember bis Februar immer): Christrosen (Hauptblüte Februar bis
    April, bei wenig Schnee ab November, [Schneerose](https://de.wikipedia.org/wiki/Schneerose)), Immergrünes und die braunen Blütenbälle der
    Hortensien, die man bis zum Frühjahr stehen lässt
    ([Öko-Test](https://www.oekotest.de/freizeit-technik/verbluehte-hortensien-warum-der-schnitt-im-herbst-oft-ein-fehler-ist_14896_1.html)).
  - Winter im milden Süden: Alpenveilchen (vom frühen Winter bis zum Frühling, heimisch rund ums östliche Mittelmeer,
    [Cyclamen persicum](https://plants.ces.ncsu.edu/plants/cyclamen-persicum)), in Mexiko der Weihnachtsstern
    (dort heimisch, November bis Februar, [Weihnachtsstern](https://de.wikipedia.org/wiki/Weihnachtsstern_(Pflanze))).
  - Kanaren, Karibik und Florida blühen das ganze Jahr. Die Tage der Übergänge und die Mischung der Farben sind für das Spiel gewählt.
- **Welche Häuser in einer Gegend stehen, folgt Artikeln und Fotos. Wie oft jedes vorkommt, ist geschätzt, Maße und Farben sind für
  das Spiel gewählt.** Kein Haus steht am Platz eines bestimmten echten Hauses.

Die Spalte „Im Spiel vor allem in“ nennt bis zu drei Gegenden, in denen das Haus den größten Anteil hat. `tools/dorf-test.mjs`
vergleicht sie mit dem Code. Die Links auf Fotos führen zu Sammlungen bei Wikimedia Commons, im Spiel selbst ist kein Foto.

| Haus | Im Spiel vor allem in | So ist es in echt | Quellen |
| --- | --- | --- | --- |
| Hallenhaus | Lüneburger Heide, Altmark und Wendland, Münsterland | Mensch und Vieh unter einem Dach: das Einhaus der norddeutschen Tiefebene, Fachwerk, weit heruntergezogenes, ursprünglich reetgedecktes Dach und im Giebel das große Tor, die Grote Dör | [Hallenhaus](https://de.wikipedia.org/wiki/Hallenhaus) |
| Gulfhaus | Nordseemarsch, Moor und Geest | Im Nordwesten Deutschlands und in den Niederlanden seit dem 16. und 17. Jahrhundert. Der Giebel der Scheune ist meist abgewalmt, auf dem Dach liegen rote Pfannen, oben oft Reet | [Gulfhaus](https://de.wikipedia.org/wiki/Gulfhaus) |
| Haubarg | Nordseemarsch | Typisch für Eiderstedt, das Reetdach ist oft um 1.000 Quadratmeter groß | [Haubarg](https://de.wikipedia.org/wiki/Haubarg) |
| Friesenhaus | Sylt und Helgoland, Föhr, Nordseemarsch | In Nordfriesland: Reet und über der Haustür ein spitzer Giebel | [Geesthardenhaus](https://de.wikipedia.org/wiki/Geesthardenhaus) |
| Altländer Hof | Altes Land | Reich verziertes Fachwerk zwischen den Obstbäumen, vor manchen Höfen steht eine Prunkpforte | [Altes Land](https://de.wikipedia.org/wiki/Altes_Land) |
| Backsteinhaus | Altes Land, Holsteinische Knicks, Lüneburger Heide | Roter Backstein, weiße Fenster, steiles Dach, gezeichnet nach Fotos von Höfen in Niedersachsen, Schleswig-Holstein und Nordrhein-Westfalen | [Fotos: Niedersachsen](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Lower_Saxony) · [Fotos: Schleswig-Holstein](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Schleswig-Holstein) · [Fotos: Nordrhein-Westfalen](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_North_Rhine-Westphalia) |
| Kossätenhaus | Brandenburg, Mecklenburgische Seenplatte, Ostseeküste und Rügen | Kossäten hießen in Preußen und Mecklenburg die Kleinbauern. Ein Geschoss, verputzt, die Tür in der Mitte: nach Fotos aus Brandenburg | [Kötter](https://de.wikipedia.org/wiki/K%C3%B6tter) · [Fotos: Brandenburg](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Brandenburg) |
| Feldsteinscheune | Ostseeküste und Rügen, Mecklenburgische Seenplatte, Altmark und Wendland | Vor der Besiedlung im 12. und 13. Jahrhundert waren viele Gegenden Brandenburgs, Mecklenburg-Vorpommerns und Sachsen-Anhalts übersät mit Feldsteinen, aus denen man dann baute | [Feldstein (Baumaterial)](https://de.wikipedia.org/wiki/Feldstein_%28Baumaterial%29) |
| Spreewaldhaus | Spreewald | Blockhäuser baute man in der Lausitz auch aus Erle und Pappel. Das Freilandmuseum Lehde zeigt das Leben im Spreewald des 19. Jahrhunderts, auch das Decken mit Rohr | [Blockhaus](https://de.wikipedia.org/wiki/Blockhaus) · [Freilandmuseum Lehde](https://de.wikipedia.org/wiki/Freilandmuseum_Lehde) |
| Umgebindehaus | Oberlausitz | In der Oberlausitz und in Nordböhmen: Blockbau, Fachwerk und Massivbau in einem Haus, vor der Blockstube hölzerne Bögen | [Umgebindehaus](https://de.wikipedia.org/wiki/Umgebindehaus) · [Lausitz](https://de.wikipedia.org/wiki/Lausitz) |
| Erzgebirgshaus | Erzgebirge und Vogtland, Harz, Sächsisches Hügelland | Unten geweißt, oben und im Giebel Bretter, steiles Dach: nach Fotos aus Sachsen. Im Harz und in der Rhön steht es für verbretterte Häuser | [Fotos: Sachsen](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Saxony) |
| Dreiseithof | Thüringer Becken und Hainich, Sächsisches Hügelland, Oberpfalz | Drei Gebäude um einen Hof, zwei davon mit dem Giebel zur Straße, dazwischen das Tor | [Dreiseithof](https://de.wikipedia.org/wiki/Dreiseithof) · [Fotos: Thüringen](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Thuringia) |
| Hofreite | Deutsche Weinstraße, Wetterau, Mainfranken | So heißt in Hessen ein Dreiseithof, der im Ort Wand an Wand mit den Nachbarn steht. Das Wohnhaus ist ein Ernhaus, auch fränkisches Haus genannt: Der Eingang liegt an der langen Seite | [Hofreite](https://de.wikipedia.org/wiki/Hofreite) · [Ernhaus](https://de.wikipedia.org/wiki/Ernhaus) |
| Fachwerkhaus | Weserbergland, Sauerland, Siegerland und Wittgenstein | Fränkisches Fachwerk steht in Franken, Thüringen, Hessen, Nordrhein-Westfalen und Rheinland-Pfalz, alemannisches bis ins Elsass | [Fachwerkhaus](https://de.wikipedia.org/wiki/Fachwerkhaus) · [Fotos: Hessen](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Hesse) |
| Bergisches Haus | Siegerland und Wittgenstein, Sauerland, Bergisches Land | Weiße Gefache, dunkler Schiefer, grüne Läden: der Bergische Dreiklang | [Bergisches Haus](https://de.wikipedia.org/wiki/Bergisches_Haus) · [Bergischer Dreiklang](https://de.wikipedia.org/wiki/Bergischer_Dreiklang) |
| Schieferhaus | Thüringer Wald und Fichtelgebirge | Fachwerk oder Stein, gegen das Wetter mit Platten aus Schiefer verkleidet. Im Spiel steht es im Thüringer Schiefergebirge und im Fichtelgebirge | [Schieferhaus](https://de.wikipedia.org/wiki/Schieferhaus) · [Thüringer Schiefergebirge](https://de.wikipedia.org/wiki/Th%C3%BCringer_Schiefergebirge) |
| Trierer Einhaus | Eifel, Hunsrück und Saarland, Pfälzerwald | Wohnung, Stall und Scheune unter einem First: in Teilen der Eifel und des Hunsrücks, in Luxemburg, Wallonien und Ostfrankreich | [Bauernhof](https://de.wikipedia.org/wiki/Bauernhof) |
| Winzerhaus | Moseltal, Mittelrhein und Rheinhessen | Oben wohnt der Winzer, im Haus steht oft die Weinpresse, im Keller liegen die Fässer. Schmal und hoch, mit Schieferdach: nach Fotos von der Mosel | [Winzerhaus](https://de.wikipedia.org/wiki/Winzerhaus) · [Fotos: Rheinland-Pfalz](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Rhineland-Palatinate) |
| Zechenhaus | Ruhrgebiet, Schlesien und Kleinpolen | Reihen gleicher Häuser für die Arbeiter der Zechen und Fabriken | [Arbeitersiedlung](https://de.wikipedia.org/wiki/Arbeitersiedlung) |
| Böhmischer Hof | Böhmen | Südböhmischer Bauernbarock wie im Dorf Holašovice, das zum Welterbe gehört: geschwungene Giebel, dazwischen das Hoftor | [Holašovice](https://de.wikipedia.org/wiki/Hola%C5%A1ovice) · [Fotos: Holašovice](https://commons.wikimedia.org/wiki/Category:Hola%C5%A1ovice) |
| Jurahaus | Fränkische Schweiz und Altmühltal | Im Altmühltal: ein flaches Dach aus Kalkplatten | [Jurahaus](https://de.wikipedia.org/wiki/Jurahaus) |
| Waldlerhaus | Bayerischer Wald, Oberpfalz | Im Bayerischen und im Oberpfälzer Wald, oft verbrettert. Der Balkon am Giebel heißt Schrot | [Waldlerhaus](https://de.wikipedia.org/wiki/Waldlerhaus) |
| Einfirsthof | Alpen, Savoyen und Aostatal, Alpenvorland | Wohnen, Vieh und Vorräte unter einer Firstlinie. Breiter, flacher Giebel, Balkone mit Blumen: nach Fotos aus Oberbayern und Österreich | [Bauernhof](https://de.wikipedia.org/wiki/Bauernhof) · [Fotos: Bayern](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Bavaria) · [Fotos: Österreich](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Austria) |
| Allgäuer Hof | Oberschwaben und Allgäu, Bodensee, Alpen | Vom Allgäuerhaus stammt auch der Einhof im vorderen Bregenzerwald ab | [Bregenzerwälderhaus](https://de.wikipedia.org/wiki/Bregenzerw%C3%A4lderhaus) |
| Schwarzwaldhaus | Schwarzwald | Ein Walm- oder Krüppelwalmdach, das weit herabreicht, früher mit Schindeln oder Stroh gedeckt | [Schwarzwaldhaus](https://de.wikipedia.org/wiki/Schwarzwaldhaus) |
| Oberschwäbischer Hof | Schwäbische Alb, Bodensee, Oberschwaben und Allgäu | Wohnhaus und Scheune unter einem steilen Dach, dazwischen das Tor der Tenne: nach Fotos aus Baden-Württemberg | [Fotos: Baden-Württemberg](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Baden-W%C3%BCrttemberg) |
| Stadel | Spreewald, Oberlausitz, Harz | So heißt die Scheune in Süddeutschland und Österreich | [Scheune](https://de.wikipedia.org/wiki/Scheune) · [Fotos: Bayern](https://commons.wikimedia.org/wiki/Category:Barns_in_Bavaria) |
| Vierkanthof | Oberösterreich, Alpenvorland | Vor allem zwischen Linz, Wels, Steyr und Amstetten: vier Flügel um den Hof, der First überall gleich hoch | [Vierkanthof](https://de.wikipedia.org/wiki/Vierkanthof) |
| Streckhof | Wiener Becken und Donauland, Steirisches Hügelland | Wohnung, Stall und Scheune hintereinander, an der Dorfstraße steht nur der Giebel | [Streckhof](https://de.wikipedia.org/wiki/Streckhof) |
| Presshaus | Wiener Becken und Donauland | Hier steht die Weinpresse, dahinter liegt der Keller. In den Kellergassen Österreichs reiht sich eines ans andere | [Presshaus](https://de.wikipedia.org/wiki/Presshaus) · [Kellergasse](https://de.wikipedia.org/wiki/Kellergasse) |
| Berner Bauernhaus | Berner Oberland, Schweizer Mittelland | Ein riesiges Dach, unter dem Giebel ein geschwungener Bogen, darunter Reihen kleiner Fenster: nach Fotos aus dem Kanton Bern | [Fotos: Kanton Bern](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_the_canton_of_Bern) |
| Engadinerhaus | Graubünden und Liechtenstein | Wuchtige Steinmauern, oft mit Sgraffito verziert, tiefe Fenster und ein Erker, im Engadin, im Vinschgau und im Tiroler Oberinntal | [Engadinerhaus](https://de.wikipedia.org/wiki/Engadinerhaus) |
| Stolpboerderij | Holländisches Polderland | In Noord-Holland: ein quadratischer Hof unter einem Dach wie eine Pyramide | [Stolpboerderij](https://nl.wikipedia.org/wiki/Stolpboerderij) |
| Rijtjeshuis | Holländisches Polderland, Veluwe und Twente, Niederländisch Limburg | Gleiche Häuser in einer Reihe, oft vier oder mehr | [Rijtjeshuis](https://nl.wikipedia.org/wiki/Rijtjeshuis) |
| Langgevelboerderij | Flandern und Brabant | In den Kempen: Haus, Stall und Scheune aneinander, alle Türen liegen in der langen Seite | [Langgevelboerderij](https://nl.wikipedia.org/wiki/Langgevelboerderij) |
| Vierkantshoeve | Flandern und Brabant | Im Haspengau, in Brabant und im Hennegau: vier Flügel um den Hof, gebaut aus Naturstein oder Backstein | [Vierkantshoeve](https://nl.wikipedia.org/wiki/Vierkantshoeve) |
| Longère | Bretagne, Landes de Gascogne, Atlantikküste Spaniens | Schmal und lang, das Haus der kleinen Bauern und Handwerker, in der Bretagne aus Granit | [Longère](https://fr.wikipedia.org/wiki/Long%C3%A8re) |
| Chaumière | Normandie | Mit Reet oder Stroh gedeckt, vor allem in der Normandie. Auf dem First wachsen Iris | [Chaumière](https://fr.wikipedia.org/wiki/Chaumi%C3%A8re) |
| Mas | Provence und Languedoc | Bauernhaus in Südfrankreich, nach Süden gebaut und vom Mistral abgewandt, mit römischen Ziegeln gedeckt | [Mas (construction)](https://fr.wikipedia.org/wiki/Mas_%28construction%29) |
| Masia | Mittelmeerküste | Landhaus in Katalonien aus Naturstein, zwei bis drei Geschosse hoch | [Masia](https://de.wikipedia.org/wiki/Masia) · [Fotos: Katalonien](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Catalonia) |
| Cortijo | Andalusien, Kastilische Hochebene | Der Hof der südlichen Hälfte Spaniens | [Cortijo](https://en.wikipedia.org/wiki/Cortijo) · [Fotos: Andalusien](https://commons.wikimedia.org/wiki/Category:Cortijos_in_Andalusia) |
| Haus mit Galerie | Atlantikküste Spaniens | Verglaste Balkone, die Galerías, sind das Kennzeichen von A Coruña in Galicien | [A Coruña](https://en.wikipedia.org/wiki/A_Coru%C3%B1a) |
| Casa colonica | Toskana und Latium, Apennin | Das Haus der Pächter auf dem Land; im Spiel mit Taubenturm, nach Fotos aus der Toskana | [Casa colonica](https://it.wikipedia.org/wiki/Casa_colonica) · [Fotos: Toskana](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Tuscany) |
| Cascina | Poebene | Der große Hof der Poebene, vor allem in der Lombardei | [Cascina a corte](https://it.wikipedia.org/wiki/Cascina_a_corte) · [Fotos: Lombardei](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Lombardy) |
| Masseria | Apulien, Süditalien und Sizilien | Gutshof in Apulien, manche befestigt wie eine kleine Burg | [Masseria](https://it.wikipedia.org/wiki/Masseria) · [Fotos: Apulien](https://commons.wikimedia.org/wiki/Category:Masserie_in_Apulia) |
| Trullo | Apulien | Rundhäuser in Apulien, der Kegel ohne Mörtel aus Stein geschichtet, oben ein Schlussstein | [Trullo](https://de.wikipedia.org/wiki/Trullo) · [Fotos: Trulli](https://commons.wikimedia.org/wiki/Category:Trulli) |
| Maltesisches Haus | Malta | Honiggelber Kalkstein, flaches Dach, bunte Erker aus Holz: nach Fotos aus Malta | [Fotos: Malta](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Malta) |
| Häuser in Kroatien | Slawonien, Dalmatien, Kroatisches Bergland | Am Meer und im Karst heller Stein, in den Bergen oben Holz, in Slawonien lange Höfe mit dem Giebel zur Straße: nach Fotos aus Kroatien und Slowenien. In Savoyen steht das Steinhaus für die Häuser im Aostatal | [Fotos: Kroatien](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Croatia) · [Fotos: Slowenien](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Slovenia) |
| Cottage | Kent, Cotswolds, England | Unter Reet und Stroh, mit Rosen an der Wand: nach Fotos | [Fotos: England](https://commons.wikimedia.org/wiki/Category:Thatched_cottages_in_England) |
| Doppelhaus und Reihenhaus | Nordengland, England, Kent | Zwei Häuser mit einer gemeinsamen Wand oder eine ganze Zeile, jedes mit eigener Tür | [Semi-detached](https://en.wikipedia.org/wiki/Semi-detached) · [Terraced house](https://en.wikipedia.org/wiki/Terraced_house) |
| Cotswold-Haus | Cotswolds, England | Aus dem goldgelben Kalkstein der Cotswolds | [Cotswolds](https://en.wikipedia.org/wiki/Cotswolds) |
| Oast House | Kent | Darre für Hopfen in Kent und Sussex. Die weiße Haube auf dem runden Turm dreht sich mit dem Wind | [Oast house](https://en.wikipedia.org/wiki/Oast_house) |
| Croft | Irland, Schottland | Croft heißt in Schottland das kleine Stück Land, auf dem der Pächter wohnt. Weiß, niedrig, die Kamine auf den Giebeln: nach Fotos aus Schottland und Irland | [Croft (land)](https://en.wikipedia.org/wiki/Croft_%28land%29) · [Fotos: Schottland](https://commons.wikimedia.org/wiki/Category:Croft_houses_in_Scotland) · [Fotos: Irland](https://commons.wikimedia.org/wiki/Category:Thatched_cottages_in_Ireland) |
| Falunrotes Haus | Südschweden, Finnland, Lappland | Die rote Farbe hat ihren Namen von Falun. Ein Torp, das kleine Haus auf dem Land, ist rot mit weißen Kanten | [Falunrot](https://de.wikipedia.org/wiki/Falunrot) · [Torp (architecture)](https://en.wikipedia.org/wiki/Torp_%28architecture%29) |
| Norwegisches Holzhaus | Norwegen, Südschweden | Weiße Bretter und dunkles Dach: nach Fotos aus Norwegen | [Fotos: Norwegen](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Norway) |
| Stabbur | Norwegen | Speicher der norwegischen Höfe, er steht auf Pfosten | [Stabbur](https://de.wikipedia.org/wiki/Stabbur) · [Fotos: Stabbur](https://commons.wikimedia.org/wiki/Category:Stabbur) |
| Rintamamiestalo | Finnland, Lappland | Haus nach einem von wenigen Typen, wie es in Finnland ab 1940 überall entstand | [Tyyppitalo](https://fi.wikipedia.org/wiki/Tyyppitalo) · [Fotos: Finnland](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Finland) |
| Dänischer Hof | Dänemark, Schonen | Gelb oder weiß gekalkt, Fachwerk unter Reet oder rote Pfannen: nach Fotos aus Dänemark | [Fotos: Dänemark](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Denmark) |
| Holzhaus in Podlachien | Litauen, Polnisches Tiefland | Der Giebel zur Straße, geschnitzte Rahmen um die Fenster: nach Fotos aus dem Osten Polens | [Fotos: Podlachien](https://commons.wikimedia.org/wiki/Category:Wooden_houses_in_Podlaskie_Voivodeship) |
| Litauisches Holzhaus | Litauen | Bunte Bretter, in der Mitte eine verglaste Veranda: nach Fotos aus Litauen | [Fotos: Litauen](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Lithuania) |
| Farmhouse | Prärie, Große Seen, Appalachen und Neuengland | Weiße Bretter und eine breite Veranda: nach Fotos aus Iowa | [Fotos: Iowa](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Iowa) |
| Rote Scheune | Appalachen und Neuengland, Große Seen, Prärie | Die großen Milchscheunen im Norden der USA haben ein geknicktes Dach, darunter ist Platz für das Heu | [Barn](https://en.wikipedia.org/wiki/Barn) · [Fotos: rote Scheunen](https://commons.wikimedia.org/wiki/Category:Red_barns) · [Fotos: Wisconsin](https://commons.wikimedia.org/wiki/Category:Barns_in_Wisconsin) |
| Getreidesilos | Texas Hill Country, Prärie | Zylinder aus Wellblech mit einem Kegel als Dach, für Weizen, Mais und Soja | [Grain bin](https://en.wikipedia.org/wiki/Grain_bin) |
| Ranch House | Texas Hill Country, Großes Becken, Südstaaten | Lang gestreckt und nah am Boden | [Ranch-style house](https://en.wikipedia.org/wiki/Ranch-style_house) · [Fotos: Ranch Houses](https://commons.wikimedia.org/wiki/Category:Ranch-style_houses) |
| Haus in Florida und Kalifornien | Florida, Kalifornien, Wüsten des Südwestens | Pastell und weiße Dächer in Florida, heller Putz und Ziegel in Kalifornien, wo man seit den Zwanzigern gern baut wie am Mittelmeer | [Fotos: Florida](https://commons.wikimedia.org/wiki/Category:Houses_in_Florida) · [Mediterranean Revival architecture](https://en.wikipedia.org/wiki/Mediterranean_Revival_architecture) |
| Colonial | Appalachen und Neuengland | Gebaut wie zur Zeit der Kolonien: gleichmäßige Reihen von Fenstern, die Tür in der Mitte | [Colonial Revival architecture](https://en.wikipedia.org/wiki/Colonial_Revival_architecture) |
| Craftsman-Haus | Pazifischer Nordwesten, Große Seen, Rocky Mountains | Ein tief gezogenes Dach über einer breiten Veranda | [American Craftsman](https://en.wikipedia.org/wiki/American_Craftsman) |
| Adobe-Haus | Wüsten des Südwestens, Großes Becken, Nordmexiko | Aus Lehm und Stroh, vor allem in New Mexico | [Adobe](https://en.wikipedia.org/wiki/Adobe) · [Fotos: New Mexico](https://commons.wikimedia.org/wiki/Category:Adobe_buildings_in_New_Mexico) |
| Südstaatenhaus | Südstaaten, Louisiana | Säulen über zwei Geschosse, der Stil der Zeit vor dem Bürgerkrieg | [Antebellum architecture](https://en.wikipedia.org/wiki/Antebellum_architecture) |
| Shotgun House | Louisiana, Südstaaten | Höchstens etwa 3,5 Meter breit, die Zimmer liegen hintereinander | [Shotgun house](https://en.wikipedia.org/wiki/Shotgun_house) · [Fotos: Shotgun Houses](https://commons.wikimedia.org/wiki/Category:Shotgun_houses) |
| Log Cabin | Rocky Mountains, Pazifischer Nordwesten | Das Blockhaus der Siedler, nach Fotos aus Montana | [Log cabin](https://en.wikipedia.org/wiki/Log_cabin) · [Fotos: Montana](https://commons.wikimedia.org/wiki/Category:Log_cabins_in_Montana) |
| Haus in Mexiko | Nordmexiko, Kanaren und Kapverden, Karibik | Bunte Würfel mit flachem Dach: nach Fotos aus Mexiko. Auf den Kanaren und den Kapverden stehen sie für die Häuser dort | [Fotos: Mexiko](https://commons.wikimedia.org/wiki/Category:Houses_in_Mexico) |
| Holzhaus der Karibik | Karibik | Klein und bunt. Auf Barbados heißt es Chattel House, weil man es beim Umzug mitnehmen konnte | [Chattel house](https://en.wikipedia.org/wiki/Chattel_house) · [Fotos: Barbados](https://commons.wikimedia.org/wiki/Category:Houses_in_Barbados) |
| Jordanisches Haus | Jordanien | Würfel aus hellem Stein mit flachem Dach: nach Fotos aus Jordanien | [Fotos: Jordanien](https://commons.wikimedia.org/wiki/Category:Houses_in_Jordan) |
| Haus aus Tuff | Armenien | Tuff ist in Jerewan und Gjumri der wichtigste Baustein, viel davon ist rosa | [Tuff](https://en.wikipedia.org/wiki/Tuff) · [Fotos: Armenien](https://commons.wikimedia.org/wiki/Category:Houses_in_Armenia) |
| Kapholländisches Haus | Kap der Guten Hoffnung | Weiß gekalkt, mit Reet gedeckt, über der Tür ein geschwungener Giebel | [Cape Dutch architecture](https://en.wikipedia.org/wiki/Cape_Dutch_architecture) |
| Minka | Japan | Das alte Haus der Bauern, Handwerker und Kaufleute in Japan, viele unter hohem Reetdach | [Minka](https://en.wikipedia.org/wiki/Minka) |

Diese Häuser gibt es in vielen Gegenden:

| Haus | Im Spiel vor allem in | So ist es in echt | Quellen |
| --- | --- | --- | --- |
| Siedlungshaus | Donau und Niederbayern, Oberpfalz, Hallertau | Klein, eineinhalb Geschosse, mit großem Garten, vor allem zwischen den Zwanzigern und den Fünfzigern gebaut | [Siedlungshaus](https://de.wikipedia.org/wiki/Siedlungshaus) |
| Einfamilienhaus von heute | Japan, Landes de Gascogne, Veluwe und Twente | Deutschland, Polen, Japan, die Niederlande und Frankreich bauen verschieden, jedes Land hat hier sein eigenes Modell | [Einfamilienhaus](https://de.wikipedia.org/wiki/Einfamilienhaus) · [Fotos: Polen](https://commons.wikimedia.org/wiki/Category:Houses_in_Poland) · [Fotos: Japan](https://commons.wikimedia.org/wiki/Category:Houses_in_Japan) · [Fotos: Frankreich](https://commons.wikimedia.org/wiki/Category:Houses_in_France) |
| Mietshaus und Würfelhaus | Schlesien und Kleinpolen, Polnisches Tiefland, Pommern | Drei Geschosse am Rand der Städte, in Polen der Würfel mit fast flachem Dach | [Mietshaus](https://de.wikipedia.org/wiki/Mietshaus) · [Fotos: Polen](https://commons.wikimedia.org/wiki/Category:Houses_in_Poland) |
| Haus an der Dorfstraße | Picardie, Flandern und Brabant, Pariser Becken und Burgund | Heller Stein in Burgund und um Paris, schmale Backsteinhäuser und Höfe in Flandern und der Picardie | [Fotos: Frankreich](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_France) · [Fotos: Belgien](https://commons.wikimedia.org/wiki/Category:Row_houses_in_Belgium) |
| Villa und Palazzina | Süditalien und Sizilien, Poebene, Mittelmeerküste | Ocker und Weiß, flaches Ziegeldach, farbige Läden | [Palazzina](https://it.wikipedia.org/wiki/Palazzina) · [Fotos: Italien](https://commons.wikimedia.org/wiki/Category:Houses_in_Italy) · [Fotos: Frankreich](https://commons.wikimedia.org/wiki/Category:Houses_in_France) |
| Haus der Meseta und Monte | Portugal, Kastilische Hochebene, Andalusien | Ziegel und Lehm in Kastilien, weißer Kalk mit blauen Bändern im Alentejo | [Fotos: Andalusien](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Andalusia) · [Fotos: Alentejo](https://commons.wikimedia.org/wiki/Category:Alentejo) |
| Steinhaus mit Erkern | Schottland, Irland, Nordengland | Grauer Stein, runde Erker und Schiefer in Schottland und im Norden Englands | [Fotos: Schottland](https://commons.wikimedia.org/wiki/Category:Farmhouses_in_Scotland) |

### Kirchen

| Kirche | Im Spiel vor allem in | So ist es in echt | Quellen |
| --- | --- | --- | --- |
| Zwiebelturm | Bodensee, Oberschwaben und Allgäu, Bayerischer Wald | Weiß verputzt, auf dem Turm die Zwiebel, wie in Bayern, Schwaben, Österreich und Böhmen | [Zwiebelturm](https://de.wikipedia.org/wiki/Zwiebelturm) |
| Spitzer Helm über vier Giebeln | Nürnberger Reichswald, Fränkische Schweiz und Altmühltal, Mittelfranken | Schlank und spitz, nach Fotos von Dorfkirchen in der Hallertau | [Helm (Architektur)](https://de.wikipedia.org/wiki/Helm_%28Architektur%29) · [Fotos: Landkreis Freising](https://commons.wikimedia.org/wiki/Category:Churches_in_Landkreis_Freising) |
| Feldsteinkirche | Mecklenburgische Seenplatte, Spreewald, Brandenburg | Dorfkirche aus den Findlingen der Eiszeit, im Nordosten Deutschlands | [Feldsteinkirche](https://de.wikipedia.org/wiki/Feldsteinkirche) · [Fotos: Brandenburg](https://commons.wikimedia.org/wiki/Category:Village_churches_in_Brandenburg) |
| Backsteinkirche | Altes Land, Holsteinische Knicks, Ostseeküste und Rügen | Gotik aus Backstein in Norddeutschland, im Ostseeraum und in den Niederlanden | [Backsteingotik](https://de.wikipedia.org/wiki/Backsteingotik) |
| Kirche der Marsch | Nordseemarsch, Sylt und Helgoland, Föhr | Backstein, der Turm unter einem Satteldach: nach Fotos aus Groningen | [Fotos: Groningen](https://commons.wikimedia.org/wiki/Category:Churches_in_Groningen_%28province%29) |
| Vierkantiger Turm mit Schieferspitze | Bördelandschaft, Harz, Weserbergland | Mauerwerk mit spitzem Helm: nach Fotos aus Hessen und Unterfranken. Oft steht der Turm über dem Chor | [Helm (Architektur)](https://de.wikipedia.org/wiki/Helm_%28Architektur%29) · [Chorturm](https://de.wikipedia.org/wiki/Chorturm) · [Fotos: Hessen](https://commons.wikimedia.org/wiki/Category:Churches_in_Hesse) · [Fotos: Unterfranken](https://commons.wikimedia.org/wiki/Category:Churches_in_Lower_Franconia) |
| Fachwerkkirche | Vogelsberg, Nordhessen | Tragende Balken wie bei einem Fachwerkhaus, auf dem First ein Dachreiter: nach Fotos aus Hessen | [Fachwerkkirche](https://de.wikipedia.org/wiki/Fachwerkkirche) · [Fotos: Hessen](https://commons.wikimedia.org/wiki/Category:Timber_framed_churches_in_Hesse) |
| Weiße Kirche mit Schieferdach | Sauerland, Siegerland und Wittgenstein, Bergisches Land | Weiß gekalkt, der Helm geknickt und mit Schiefer gedeckt: nach Fotos aus dem Hunsrück | [Fotos: Hunsrück](https://commons.wikimedia.org/wiki/Category:Churches_in_Rhein-Hunsr%C3%BCck-Kreis) |
| Turm mit Haube | Oberlausitz, Leipziger Tieflandsbucht, Rhön | Eine geschweifte Haube wie eine Glocke, oben die Laterne: nach Fotos aus Sachsen und Thüringen | [Haube (Architektur)](https://de.wikipedia.org/wiki/Haube_%28Architektur%29) · [Fotos: Sachsen](https://commons.wikimedia.org/wiki/Category:Churches_in_Saxony) · [Fotos: Thüringen](https://commons.wikimedia.org/wiki/Category:Churches_in_Thuringia) |
| Turm mit Satteldach | Kaiserstuhl und Markgräflerland, Schwarzwald, Württembergisches Unterland | Der Turm trägt ein Satteldach: nach Fotos aus dem Schwarzwald und der Baar | [Saddleback roof](https://en.wikipedia.org/wiki/Saddleback_roof) · [Fotos: Schwarzwald und Baar](https://commons.wikimedia.org/wiki/Category:Churches_in_Schwarzwald-Baar-Kreis) |
| Dänische Dorfkirche | Dänemark, Schonen | Weiß gekalkt, rote Pfannen, an Turm und Schiff ein Giebel wie eine Treppe | [Staffelgiebel](https://de.wikipedia.org/wiki/Staffelgiebel) · [Fotos: Dänemark](https://commons.wikimedia.org/wiki/Category:White_churches_in_Denmark) |
| Kirche mit Campanile | Poebene, Dalmatien | In Italien steht der Glockenturm oft frei neben der Kirche | [Campanile](https://de.wikipedia.org/wiki/Campanile) |
| Pieve | Toskana und Latium, Apennin, Kroatisches Bergland | Romanische Landkirche in Mittelitalien, die Glocken hängen in einem Giebel | [Pieve](https://de.wikipedia.org/wiki/Pieve) · [Glockengiebel](https://de.wikipedia.org/wiki/Glockengiebel) · [Fotos: Toskana](https://commons.wikimedia.org/wiki/Category:Churches_in_Tuscany) |
| Kirche der Provence | Provence und Languedoc, Mittelmeerküste | Bruchstein, der Turm mit einer Pyramide aus Stein: nach Fotos aus dem Département Vaucluse | [Fotos: Vaucluse](https://commons.wikimedia.org/wiki/Category:Churches_in_Vaucluse) |
| Kirche Kastiliens | Kastilische Hochebene, Atlantikküste Spaniens | Quader, ein wuchtiger Turm und offene Glocken: nach Fotos aus Kastilien und Galicien | [Glockengiebel](https://de.wikipedia.org/wiki/Glockengiebel) |
| Weiße Kirche des Südens | Portugal, Kanaren und Kapverden, Andalusien | Weißer Kalk mit farbigen Bändern: nach Fotos aus dem Alentejo | [Fotos: Alentejo](https://commons.wikimedia.org/wiki/Category:Alentejo) |
| Kuppelkirche | Süditalien und Sizilien, Malta, Apulien | Kalkstein, zwei Türme und eine große Kuppel: nach Fotos aus Malta und dem Salento | [Fotos: Malta](https://commons.wikimedia.org/wiki/Category:Churches_in_Malta) · [Fotos: Provinz Lecce](https://commons.wikimedia.org/wiki/Category:Churches_in_the_province_of_Lecce) |
| Kirche mit Nadelturm | Pariser Becken und Burgund, Landes de Gascogne, Normandie | Stein, Schiefer und eine nadelspitze Turmspitze: nach Fotos aus der Picardie | [Fotos: Département Oise](https://commons.wikimedia.org/wiki/Category:Churches_in_Oise) |
| Englische Dorfkirche | England, Cotswolds, Kent | Feuerstein und Kalkstein, der Turm im Westen mit Zinnen: nach Fotos aus dem Süden Englands | [Fotos: Hampshire](https://commons.wikimedia.org/wiki/Category:Churches_in_Hampshire) |
| Kirche aus Bruchstein | Schottland, Irland | Grau, das Dach steil, die Glocke in einem Giebel: nach Fotos aus Irland und Schottland | [Glockengiebel](https://de.wikipedia.org/wiki/Glockengiebel) |
| Schwedische Kirche | Südschweden | Weiß verputzt, dunkles Dach, auf dem Turm eine Haube mit Laterne: nach Fotos aus Småland | [Fotos: Småland](https://commons.wikimedia.org/wiki/Category:Churches_in_Kronoberg_County) |
| Norwegische Holzkirche | Norwegen | Weiße Bretter, der Turm sitzt auf dem First | [Holzkirche](https://de.wikipedia.org/wiki/Holzkirche) · [Fotos: Norwegen](https://commons.wikimedia.org/wiki/Category:Wooden_churches_in_Norway) |
| Finnische Holzkirche | Finnland, Lappland | Rotes Holz, der Glockenturm steht daneben: nach Fotos aus Finnland | [Holzkirche](https://de.wikipedia.org/wiki/Holzkirche) · [Fotos: Finnland](https://commons.wikimedia.org/wiki/Category:Wooden_churches_in_Finland) |
| Holzkirche im Baltikum | Litauen | Bunt gestrichen, zwei kleine Türme: nach Fotos aus Litauen und dem Osten Polens | [Holzkirche](https://de.wikipedia.org/wiki/Holzkirche) · [Fotos: Litauen](https://commons.wikimedia.org/wiki/Category:Wooden_churches_in_Lithuania) |
| Meeting House | Appalachen und Neuengland | Das weiße Versammlungshaus der Orte Neuenglands, oft mit schlanker Turmspitze | [Meeting house](https://en.wikipedia.org/wiki/Meeting_house) |
| Landkirche der USA | Florida, Südstaaten, Texas Hill Country | Kleine Kirche aus Holz, über der Tür ein Türmchen: nach Fotos aus Iowa | [Fotos: Iowa](https://commons.wikimedia.org/wiki/Category:Churches_in_Iowa) |
| Missionskirche | Wüsten des Südwestens, Großes Becken, Kalifornien | Die 21 Missionen Kaliforniens entstanden zwischen 1769 und 1833 | [Spanish missions in California](https://en.wikipedia.org/wiki/Spanish_missions_in_California) |
| Kreuzkuppelkirche | Armenien | Armenische Kirchen sind fast ganz aus Stein, meist Tuff oder Basalt; über dem Kreuz sitzt die Trommel mit einem Kegel als Dach | [Kreuzkuppelkirche](https://de.wikipedia.org/wiki/Kreuzkuppelkirche) · [Armenian church architecture](https://en.wikipedia.org/wiki/Armenian_church_architecture) · [Fotos: Armenien](https://commons.wikimedia.org/wiki/Category:Armenian_churches_in_Armenia) |
| Kirche am Kap | Kap der Guten Hoffnung | Weiß, mit spitzem Turm: nach Fotos der reformierten Kirchen Südafrikas | [Fotos: Südafrika](https://commons.wikimedia.org/wiki/Category:Dutch_Reformed_churches_in_South_Africa) |
| Moschee | Jordanien | Heller Stein, Kuppel und Minarett: nach Fotos aus Jordanien | [Moschee](https://de.wikipedia.org/wiki/Moschee) · [Fotos: Jordanien](https://commons.wikimedia.org/wiki/Category:Mosques_in_Jordan) |
| Schrein | Japan | Davor steht das Torii, das Tor zum Schrein | [Shintō-Schrein](https://de.wikipedia.org/wiki/Shint%C5%8D-Schrein) · [Fotos: Japan](https://commons.wikimedia.org/wiki/Category:Shinto_shrines_in_Japan) |

### Dorfform, Gärten und Straße

- Hufendörfer in der Marsch, im Alten Land, im Spreewald und im Erzgebirge: ein Hof neben dem anderen, hinter jedem sein Land
  ([Marschhufendorf](https://de.wikipedia.org/wiki/Marschhufendorf) · [Waldhufendorf](https://de.wikipedia.org/wiki/Waldhufendorf) ·
  [Reihendorf](https://de.wikipedia.org/wiki/Reihendorf)).
- Straßendörfer in Brandenburg, an der Weinstraße, im Elsass und in Polen: Haus an Haus an der Dorfstraße
  ([Straßendorf](https://de.wikipedia.org/wiki/Stra%C3%9Fendorf) · [Angerdorf](https://de.wikipedia.org/wiki/Angerdorf)).
- Einzelne Höfe im Münsterland und im Schwarzwald ([Streusiedlung](https://de.wikipedia.org/wiki/Streusiedlung)), enge Gassen an
  der Mosel und am Mittelmeer, gerade Zeilen im Ruhrgebiet und in den Vororten der USA. Sonst liegt meist ein Haufendorf.
- Hecken im Norden, in den Niederlanden und in England, Staketen und Jägerzäune in der Mitte, Mauern am Wein und im Süden
  ([Jägerzaun](https://de.wikipedia.org/wiki/J%C3%A4gerzaun) · [Bauerngarten](https://de.wikipedia.org/wiki/Bauerngarten) ·
  [Fotos: Staketenzäune](https://commons.wikimedia.org/wiki/Category:Picket_fences) ·
  [Fotos: Hecken in England](https://commons.wikimedia.org/wiki/Category:Hedges_in_England)).
- In Franken, Bayern, Österreich, Böhmen und Polen steht manchmal ein Bildstock am Weg
  ([Bildstock](https://de.wikipedia.org/wiki/Bildstock)), in Süddeutschland und Österreich eine Dorflinde mit runder Bank
  ([Sommerlinde](https://de.wikipedia.org/wiki/Sommerlinde)). Ein Maibaum steht hier nicht: Festschmuck gibt es nur in seiner Zeit
  (Entscheidung des Besitzers, 24.12.2026).
- In Dänemark, Schweden, Norwegen und Finnland steht in manchem Garten ein Fahnenmast mit Wimpel
  ([Flagge Dänemarks](https://de.wikipedia.org/wiki/Flagge_D%C3%A4nemarks) ·
  [Flag of Sweden](https://en.wikipedia.org/wiki/Flag_of_Sweden)).
- In den USA steht der Briefkasten am Straßenrand ([Letter box](https://en.wikipedia.org/wiki/Letter_box)) und über manchem Ort
  ein Wasserturm ([Fotos: Texas](https://commons.wikimedia.org/wiki/Category:Water_towers_in_Texas) ·
  [Fotos: Iowa](https://commons.wikimedia.org/wiki/Category:Water_towers_in_Iowa)).

## Die Farbe des Bodens

Auch die Wiese war bis zum 24.12.2026 überall dieselbe, von Lappland bis Jordanien, und in Arizona standen die Kakteen im
Rasen. Jetzt hat jede Gegend die Farbe, die ihr Boden im Sommer wirklich hat, abgelesen aus Satellitenbildern:

- **Bilder:** Sentinel-2, Rückstrahlung am Boden (Stufe L2A), aus Juli und August 2021, am Kap aus Januar und Februar. Je
  Gegend ein bis drei Stellen an ihren Straßen, jede rund 37 km im Quadrat.
- **Was zählt:** Weide, Brache, Busch, Moos und kahle Erde nach ESA WorldCover 2021. Äcker, Wälder, Häuser und Wasser zählen
  nicht, sie haben im Spiel ihre eigenen Farben.
- **Vom Bild zur Farbe:** Pflanzen strahlen im nahen Infrarot, Erde nicht. Daraus folgt, wie viel vom Boden bewachsen ist (NDVI:
  der Unterschied zwischen nahem Infrarot und Rot, geteilt durch ihre Summe). Rot je Grün sagt, wie trocken das Gras ist, und
  die Farbe der Erde dazwischen kommt aus Rot, Grün und Blau.
- **Fürs Spiel gewählt:** wie satt und wie hell die Farben sind. Eine Wiese in der Mitte Deutschlands bleibt, wie sie war, und
  Sand wird nie so hell, dass er blendet.

| Boden im Sommer | NDVI | Rot je Grün | Gegenden |
| --- | --- | --- | --- |
| Sattes Grün | 0,66 bis 0,78 | 0,68 bis 0,80 | Nordseemarsch, Altes Land, Moor und Geest, Sauerland, Siegerland und Wittgenstein, Bergisches Land, Westerwald und Taunus, Pfälzerwald, Hunsrück und Saarland, Spessart und Odenwald, Kaiserstuhl und Markgräflerland, Schwarzwald, Bodensee, Oberschwaben und Allgäu, Rhön, Vogelsberg, Alpenvorland, Schweizer Mittelland, Elsass, Holländisches Polderland, Veluwe und Twente, Ardennen, Südschweden, Finnland, Lappland, Litauen, England, Schottland, Irland, Südstaaten, Appalachen und Neuengland |
| Grün | 0,53 bis 0,71 | 0,80 bis 0,90 | Holsteinische Knicks, Ostseeküste und Rügen, Mecklenburgische Seenplatte, Spreewald, Oberlausitz, Brandenburg, Lüneburger Heide, Niederrhein, Münsterland, Ruhrgebiet, Bördelandschaft, Weserbergland, Wetterau, Moseltal, Mittelrhein und Rheinhessen, Deutsche Weinstraße, Eifel, Oberrheinebene, Württembergisches Unterland, Schwäbische Alb, Nordhessen, Thüringer Wald und Fichtelgebirge, Erzgebirge und Vogtland, Nürnberger Reichswald, Fränkische Schweiz und Altmühltal, Oberpfalz, Bayerischer Wald, Donau und Niederbayern, Alpen, Mitteldeutschland, Wiener Becken und Donauland, Steirisches Hügelland, Pariser Becken und Burgund, Apennin, Flandern und Brabant, Dänemark, Norwegen, Polnisches Tiefland, Schlesien und Kleinpolen, Böhmen, Slawonien, Kroatisches Bergland, Florida, Große Seen, Karibik, Japan |
| Gelbgrün | 0,49 bis 0,69 | 0,91 bis 1,01 | Sylt und Helgoland, Föhr, Altmark und Wendland, Leipziger Tieflandsbucht, Harz, Mainfranken, Thüringer Becken und Hainich, Sächsisches Hügelland, Mittelfranken, Hallertau, Landes de Gascogne, Poebene, Atlantikküste Spaniens, Texas Hill Country |
| Stroh | 0,44 bis 0,50 | 1,05 bis 1,14 | Provence und Languedoc, Toskana und Latium, Pazifischer Nordwesten, Nordmexiko |
| Stroh und Erde | 0,28 bis 0,38 | 1,19 bis 1,35 | Süditalien und Sizilien, Kastilische Hochebene, Portugal, Prärie, Rocky Mountains, Armenien, Kap der Guten Hoffnung |
| Fast nur Erde und Sand | 0,08 bis 0,24 | 1,20 bis 1,37 | Mittelmeerküste, Kanaren und Kapverden, Malta, Wüsten des Südwestens, Großes Becken, Kalifornien, Jordanien |

### Der Boden im Lauf des Jahres

Bis zum 29.12.2026 galt diese Sommerfarbe das ganze Jahr. Lag im Januar kein Schnee, standen die kahlen Bäume im satten
Sommerrasen. Jetzt sind dieselben Stellen zu sieben Zeiten gemessen: Januar und Februar, März, Mitte April bis Mitte Mai, dann
bis Ende Juni, Juli und August, September und Oktober, November und Dezember. Zwischen den Tagen der Bilder läuft die Farbe von Tag zu
Tag weiter. Ohne freie Stelle unter dem Schnee gilt der Boden gleich nach der Schmelze.

- **Was gemessen ist:** der Farbton, wie hell der Boden gegenüber dem Sommer ist und um wie viel fahler. In Mitteleuropa ist die
  Wiese im Winter oliv und fahl, am Mittelmeer und in Kalifornien ist sie dann am grünsten.
- **Wo es gilt:** Boden, Böschungen, Halme am Straßenrand, Weiden, die Hügel am Horizont und der Rasen in den Orten. Gemähter
  Rasen wird nicht ganz so fahl wie die Weide draußen, das ist fürs Spiel gewählt.
- **Junges Laub** ist frischgrün und wird erst später dunkelgrün ([Buche](https://www.gartenjournal.net/buche) ·
  [Wann werden Buchen grün?](https://www.wandernundmehr.at/faq/wann-werden-buchen-grun)). Im Spiel ist es sechs, sieben Wochen
  nach dem Austrieb so dunkel wie im Sommer, wie hell es anfangs ist, ist gewählt.
- **Laubwald auf den Hügeln** in der Ferne ist im Winter kahl und im Frühling hell wie die Bäume an der Straße.
- **Weidenröschen** zwischen den toten Fichten im Harz sind von Oktober bis April braune, dürre Stängel. Sie sind nur sommergrün
  und überwintern im Wurzelstock ([Schmalblättriges Weidenröschen](https://de.wikipedia.org/wiki/Schmalbl%C3%A4ttriges_Weidenr%C3%B6schen)).
  Dass die Stängel stehen bleiben, ist fürs Spiel gewählt. Die Alpenrose ist immergrün und bleibt dunkelgrün
  ([Rostblättrige Alpenrose](https://de.wikipedia.org/wiki/Rostbl%C3%A4ttrige_Alpenrose)).

Quellen: [Sentinel-2 L2A als Cloud-Optimized GeoTIFF](https://registry.opendata.aws/sentinel-2-l2a-cogs/) (Contains modified
Copernicus Sentinel data 2019–2021), [ESA WorldCover 2021](https://esa-worldcover.org/) (CC BY 4.0). Mehr dazu steht in
`tools/map/README.md` und im Spiel unter „Über das Spiel“.

Wo es im Code steht: `src/world/xxl/bodenfarbe-daten.js` sind die Messwerte, geschrieben von `tools/map/bodenfarbe.mjs`.
`src/world/xxl/bodenfarbe.js` macht daraus Farben und mischt sie an der Grenze zweier Gegenden, 600 Meter davor bis 600 Meter
dahinter. Ändert sich unterwegs der Weg, etwa an einer Abfahrt, geht die alte Farbe auf 600 Metern in die neue über. Der
Boden (`ground.js`), Böschungen und Flussufer, die Grasbüschel, die Weiden und die Hügel am Horizont nehmen alle dieselbe
Farbe an. `tools/bodenfarbe-test.mjs` prüft sie und auch die Listen hier.

### Die Wiesenblumen

Am Straßenrand blüht, was dort auch in echt an Straßen, auf Wiesen und auf Brachen blüht, und je kahler der Boden ist, desto
weniger. Welche Arten zu welcher Gegend gehören, steht in `src/world/xxl/wiesenflor.js`, ihre vier Formen in
`src/world/kit/wiesenblumen.js`: Körbchen wie die Margerite, Blüten mit dunkler Mitte wie der Klatschmohn, Kerzen wie die Lupine
und Dolden wie die Wilde Möhre. Größe, Farbton und wie viele auf einem Meter stehen, sind fürs Spiel gewählt.

Die Monate in `BLUETE` sind typische Zeiträume für das Spiel, immer in der Ortszeit der Pflanze.
Wo die Quelle eine Jahreszeit nennt, haben wir daraus ganze Monate gewählt. Die Kapringelblume
blüht im Spiel im südafrikanischen Spätwinter und Frühjahr, von August bis Oktober. Die
Strauchmargerite der Kanaren und das Wandelröschen in warmen Gegenden bleiben als Vereinfachung
das ganze Jahr in Blüte. Außerhalb der Blüte wächst am selben Fleck ein kleineres Grasbüschel.
Das Monatsbild ändert weder die Reihenfolge der Arten noch die Zufallsfolge am Straßenrand.

| Blume | Im Spiel in | So ist es in echt | Quellen |
| --- | --- | --- | --- |
| Margerite | 70 Gegenden, darunter Nordseemarsch und Altes Land | Weiß mit gelber Mitte, Mai bis September. In ganz Europa auf Wiesen, in Nordamerika eingeschleppt und auch dort am Straßenrand | [Magerwiesen-Margerite](https://de.wikipedia.org/wiki/Magerwiesen-Margerite) · [Leucanthemum vulgare](https://en.wikipedia.org/wiki/Leucanthemum_vulgare) |
| Strauchmargerite | Kanaren und Kapverden | Ein weiß blühender kleiner Strauch, wild nur auf den Kanarischen Inseln | [Argyranthemum frutescens](https://en.wikipedia.org/wiki/Argyranthemum_frutescens) |
| Scharfer Hahnenfuß | 30 Gegenden, darunter Nordseemarsch und Altes Land | Gelb, Mai bis Oktober. In Mitteleuropa sehr häufig; in Europa fehlt er nur in Portugal und der Türkei | [Scharfer Hahnenfuß](https://de.wikipedia.org/wiki/Scharfer_Hahnenfu%C3%9F) |
| Desert Marigold | Wüsten des Südwestens, Nordmexiko | Gelb, April bis Oktober, in den Wüsten Nordmexikos und des Südwestens der USA | [Baileya multiradiata](https://en.wikipedia.org/wiki/Baileya_multiradiata) |
| Kuckucks-Lichtnelke | 17 Gegenden, darunter Nordseemarsch und Altes Land | Rosa, in fast allen Ländern Europas. Sie blüht im Mai und Juni | [Kuckucks-Lichtnelke](https://de.wikipedia.org/wiki/Kuckucks-Lichtnelke) |
| Wegwarte | 43 Gegenden, darunter Mecklenburgische Seenplatte und Spreewald | Himmelblau, Juni bis Oktober, an Wegen und Straßen in ganz Europa; in Amerika eingeführt | [Gemeine Wegwarte](https://de.wikipedia.org/wiki/Gemeine_Wegwarte) · [Chicory](https://en.wikipedia.org/wiki/Chicory) |
| Arnika | Alpenvorland, Alpen | Goldgelb, Mai bis August, eher in den Gebirgen, auf Bergwiesen | [Arnika](https://de.wikipedia.org/wiki/Arnika) |
| Neuengland-Aster | Appalachen und Neuengland, Große Seen | Violett bis rosa, ab August, im Osten und in der Mitte Nordamerikas zu Hause | [Symphyotrichum novae-angliae](https://en.wikipedia.org/wiki/Symphyotrichum_novae-angliae) · [NC State](https://plants.ces.ncsu.edu/plants/symphyotrichum-novae-angliae/) |
| Kalifornischer Mohn | Kalifornien | Leuchtend orange. Nördlich von Los Angeles bedeckt er zur Blüte sieben Quadratkilometer, und man sät ihn auch an Straßenrändern | [Kalifornischer Mohn](https://de.wikipedia.org/wiki/Kalifornischer_Mohn) · [Eschscholzia californica](https://en.wikipedia.org/wiki/Eschscholzia_californica) · [NC State](https://plants.ces.ncsu.edu/plants/eschscholzia-californica/) |
| Cosmea | Nordmexiko, Japan | Rosa, weiß und magenta, aus Mexiko. In Japan sät man sie an Flussufern und auf Brachfeldern | [Cosmos bipinnatus](https://en.wikipedia.org/wiki/Cosmos_bipinnatus) · [コスモス](https://ja.wikipedia.org/wiki/%E3%82%B3%E3%82%B9%E3%83%A2%E3%82%B9) · [NC State](https://plants.ces.ncsu.edu/plants/cosmos-bipinnatus/) |
| Ballonblume | Japan | Blau, Juli und August, wild unter anderem in Japan | [Ballonblume](https://de.wikipedia.org/wiki/Ballonblume) |
| Mädchenauge | Florida, Südstaaten | Gelb, an Straßen und auf offenem Feld im ganzen Osten der USA, die Wildblume des Staates Florida | [Coreopsis](https://en.wikipedia.org/wiki/Coreopsis) · [NC State](https://plants.ces.ncsu.edu/plants/coreopsis-lanceolata/) |
| Klatschmohn | 43 Gegenden, darunter Ostseeküste und Rügen und Mecklenburgische Seenplatte | Rot mit schwarzen Flecken in der Mitte, Mai bis Juli, in Mengen an offenen Straßenböschungen | [Klatschmohn](https://de.wikipedia.org/wiki/Klatschmohn) |
| Kornblume | 15 Gegenden, darunter Ostseeküste und Rügen und Mecklenburgische Seenplatte | Blau, ab Juni, mit dem Klatschmohn das Zeichen sommerlicher Getreideäcker | [Kornblume](https://de.wikipedia.org/wiki/Kornblume) · [NC State](https://plants.ces.ncsu.edu/plants/centaurea-cyanus/) |
| Wiesen-Flockenblume | 32 Gegenden, darunter Harz und Weserbergland | Purpurn, Juni bis Oktober, von der Iberischen Halbinsel bis Westsibirien, auch an Wegen | [Wiesen-Flockenblume](https://de.wikipedia.org/wiki/Wiesen-Flockenblume) |
| Schwarzäugige Rudbeckie | 5 Gegenden, darunter Südstaaten und Texas Hill Country | Goldgelb mit dunklem Knopf, Juli bis September, in fast ganz Nordamerika | [Schwarzäugige Rudbeckie](https://de.wikipedia.org/wiki/Schwarz%C3%A4ugige_Rudbeckie) · [Rudbeckia hirta](https://en.wikipedia.org/wiki/Rudbeckia_hirta) |
| Wilde Sonnenblume | 5 Gegenden, darunter Texas Hill Country und Prärie | Im Sommer in allen Staaten der USA und im Norden Mexikos | [Sonnenblume](https://de.wikipedia.org/wiki/Sonnenblume) · [Common sunflower](https://en.wikipedia.org/wiki/Common_sunflower) · [NC State](https://plants.ces.ncsu.edu/plants/helianthus-annuus/) |
| Purpur-Sonnenhut | Südstaaten, Prärie | Rosa um eine große braune Mitte, im Osten und in der Mitte der USA | [Purpur-Sonnenhut](https://de.wikipedia.org/wiki/Purpur-Sonnenhut) · [Echinacea purpurea](https://en.wikipedia.org/wiki/Echinacea_purpurea) · [NC State](https://plants.ces.ncsu.edu/plants/echinacea-purpurea/) |
| Kokardenblume | Florida, Texas Hill Country | Rot mit gelbem Rand, von Arizona bis Florida und Nebraska, im Sommer kilometerweit an den Seiten der Highways | [Gaillardia pulchella](https://en.wikipedia.org/wiki/Gaillardia_pulchella) · [NC State](https://plants.ces.ncsu.edu/plants/gaillardia-pulchella/) |
| Kapringelblume | Kap der Guten Hoffnung | Orange, zu Hause am Westkap, in Namaqualand und in Namibia, auf Sandböden | [Buschige Kapringelblume](https://de.wikipedia.org/wiki/Buschige_Kapringelblume) · [NC State](https://plants.ces.ncsu.edu/plants/dimorphotheca-sinuata/) |
| Lupine | 17 Gegenden, darunter Weserbergland und Spessart und Odenwald | Blaue, violette und rosa Kerzen, Ende Mai bis Anfang August. Aus dem Westen Nordamerikas nach Europa gekommen: Sie wächst an Böschungen von Straßen und Bahnen, in Schweden, Norwegen und Finnland fast überall | [Vielblättrige Lupine](https://de.wikipedia.org/wiki/Vielbl%C3%A4ttrige_Lupine) · [Blomsterlupin](https://sv.wikipedia.org/wiki/Blomsterlupin) |
| Roter Fingerhut | 17 Gegenden, darunter Harz und Sauerland | Hohe purpurne Kerzen, Juni bis August, in Westeuropa von Spanien bis Norwegen, in Deutschland bis zum Harz und zum Thüringer Wald; in Nordamerika verwildert | [Roter Fingerhut](https://de.wikipedia.org/wiki/Roter_Fingerhut) · [Digitalis purpurea](https://en.wikipedia.org/wiki/Digitalis_purpurea) |
| Schmalblättriges Weidenröschen | 37 Gegenden, darunter Nordseemarsch und Altes Land | Magenta, Juni bis August, rund um die Nordhalbkugel, auch in Japan, auf Lichtungen, Ufern und Böschungen | [Schmalblättriges Weidenröschen](https://de.wikipedia.org/wiki/Schmalbl%C3%A4ttriges_Weidenr%C3%B6schen) · [NC State](https://plants.ces.ncsu.edu/plants/epilobium-angustifolium/) |
| Natternkopf | 22 Gegenden, darunter Mecklenburgische Seenplatte und Spreewald | Blau, Mai bis Juli, oft bis in den Oktober, auf trockenen, steinigen und sandigen Plätzen | [Gewöhnlicher Natternkopf](https://de.wikipedia.org/wiki/Gew%C3%B6hnlicher_Natternkopf) |
| Tajinaste | Kanaren und Kapverden | Rote Kerzen bis drei Meter hoch, Mitte Mai bis Mitte Juli. Echt wächst sie nur in der Mitte Teneriffas, im Spiel steht sie auf allen Kanaren | [Wildprets Natternkopf](https://de.wikipedia.org/wiki/Wildprets_Natternkopf) |
| Königskerze | 11 Gegenden, darunter Mecklenburgische Seenplatte und Spreewald | Gelbe Kerzen, Juni bis August, an Wegen von Europa bis zum Kaukasus | [Kleinblütige Königskerze](https://de.wikipedia.org/wiki/Kleinbl%C3%BCtige_K%C3%B6nigskerze) |
| Gelber Enzian | Schwarzwald, Schwäbische Alb, Alpen | Gelb, Juni bis August, in den Alpen, auf dem Feldberg im Schwarzwald und besonders häufig auf der Schwäbischen Alb | [Gelber Enzian](https://de.wikipedia.org/wiki/Gelber_Enzian) |
| Glockenblume | 22 Gegenden, darunter Weserbergland und Spessart und Odenwald | Blauviolett, Juni bis September, von Europa bis Sibirien | [Rundblättrige Glockenblume](https://de.wikipedia.org/wiki/Rundbl%C3%A4ttrige_Glockenblume) |
| Lavendel | Provence und Languedoc, Kastilische Hochebene | Violett, Juni bis August, die Pflanze der Haute-Provence. Die meisten wilden Bestände gibt es im Osten Spaniens | [Echter Lavendel](https://de.wikipedia.org/wiki/Echter_Lavendel) |
| Prachtscharte | Prärie, Große Seen | Violette Ähren, Juli bis September, in den feuchten Prärien des östlichen Nordamerikas | [Liatris spicata](https://en.wikipedia.org/wiki/Liatris_spicata) |
| Indian Paintbrush | Rocky Mountains, Großes Becken | Rot, im Westen Amerikas von Alaska bis zu den Anden, die Staatsblume von Wyoming | [Castilleja](https://en.wikipedia.org/wiki/Castilleja) · [NC State](https://plants.ces.ncsu.edu/plants/castilleja-coccinea/) |
| Montbretie | Landes de Gascogne, Portugal, Irland | Orange, Juli bis Oktober, eine Gartenblume, die in Irland, Großbritannien, Frankreich und Portugal verwildert ist | [Garten-Montbretie](https://de.wikipedia.org/wiki/Garten-Montbretie) |
| Wilde Möhre | 46 Gegenden, darunter Nordseemarsch und Altes Land | Weiße Dolden, Mai bis September, auf Wiesen und an Straßen von Europa bis zum Kaukasus; in Nordamerika eingebürgert als Queen Anne’s lace | [Wilde Möhre](https://de.wikipedia.org/wiki/Wilde_M%C3%B6hre) · [Daucus carota](https://en.wikipedia.org/wiki/Daucus_carota) |
| Wiesen-Kerbel | 6 Gegenden, darunter Bodensee und Oberschwaben und Allgäu | Weiße Dolden, April bis Juli, in Mitteleuropa häufig bis zur Waldgrenze der Alpen | [Wiesen-Kerbel](https://de.wikipedia.org/wiki/Wiesen-Kerbel) |
| Schafgarbe | Lüneburger Heide, Veluwe und Twente, Südschweden, Finnland | Weiß, ab Mai, auf Weiden, trockenem Rasen und an Wegrändern | [Gemeine Schafgarbe](https://de.wikipedia.org/wiki/Gemeine_Schafgarbe) · [Achillea millefolium](https://en.wikipedia.org/wiki/Achillea_millefolium) · [NC State](https://plants.ces.ncsu.edu/plants/achillea-millefolium/) |
| Rainfarn | 17 Gegenden, darunter Mecklenburgische Seenplatte und Spreewald | Gelbe Knöpfe, Juni bis September, an Wegen, Dämmen und Ufern | [Rainfarn](https://de.wikipedia.org/wiki/Rainfarn) |
| Jakobs-Greiskraut | 13 Gegenden, darunter Nordseemarsch und Altes Land | Gelb, im Juli, auf Weiden, an Wegrändern und Böschungen | [Jakobs-Greiskraut](https://de.wikipedia.org/wiki/Jakobs-Greiskraut) |
| Goldrute | 5 Gegenden, darunter Ruhrgebiet und Oberrheinebene | Gelb, ab Juli. Aus Nordamerika, bei uns in großen Beständen auf Brachen und an Bahnstrecken | [Riesen-Goldrute](https://de.wikipedia.org/wiki/Riesen-Goldrute) · [Kanadische Goldrute](https://de.wikipedia.org/wiki/Kanadische_Goldrute) · [Solidago canadensis](https://en.wikipedia.org/wiki/Solidago_canadensis) · [NC State](https://plants.ces.ncsu.edu/plants/solidago-canadensis/) |
| Wilder Fenchel | 11 Gegenden, darunter Landes de Gascogne und Provence und Languedoc | Hohe gelbe Dolden, zu Hause an den Küsten des Mittelmeers und in vielen Ländern an Straßen verwildert | [Fenchel](https://de.wikipedia.org/wiki/Fenchel) · [Foeniculum vulgare](https://en.wikipedia.org/wiki/Foeniculum_vulgare) · [NC State](https://plants.ces.ncsu.edu/plants/foeniculum-vulgare/) |
| Italienische Strohblume | 6 Gegenden, darunter Provence und Languedoc und Mittelmeerküste | Gelb, Mai bis August, im Mittelmeerraum in den Garrigues und an Feldern | [Italienische Strohblume](https://de.wikipedia.org/wiki/Italienische_Strohblume) |
| Sommer-Phlox | Florida, Südstaaten, Texas Hill Country | Rosa, rot und weiß, aus Texas, im Südosten der USA vor allem an den Highways | [Phlox drummondii](https://en.wikipedia.org/wiki/Phlox_drummondii) · [NC State](https://plants.ces.ncsu.edu/plants/phlox-drummondii/) |
| Wandelröschen | Florida, Karibik | Orange, rosa und gelb, wild in Mexiko und auf den Karibischen Inseln, in Florida eingeschleppt | [Wandelröschen](https://de.wikipedia.org/wiki/Wandelr%C3%B6schen) · [Lantana camara](https://en.wikipedia.org/wiki/Lantana_camara) · [NC State](https://plants.ces.ncsu.edu/plants/lantana-camara/) |

## Windräder

Wie viele Windräder an der Autobahn stehen, folgt der Leistung an Land je Quadratkilometer (`WIND` in `gegend.js`, kW je
km²). In Brandenburg bleibt es bei der Dichte, die bis dahin überall galt.

- Bundesländer am 31.12.2025 nach [Windenergie in Deutschland](https://de.wikipedia.org/wiki/Windenergie_in_Deutschland):
  Schleswig-Holstein 610, Bremen 475, Brandenburg 322, Niedersachsen 293, Sachsen-Anhalt 283, Nordrhein-Westfalen 267, Saarland 220, Rheinland-Pfalz 218,
  Mecklenburg-Vorpommern 168, Hamburg 161, Hessen 133, Thüringen 117, Sachsen 78, Baden-Württemberg 58, Bayern 39, Berlin 19. Deutschland im
  Mittel 191.
- Länder 2025 nach [Wind power by country](https://en.wikipedia.org/wiki/Wind_power_by_country), geteilt durch die Fläche (in
  den Niederlanden, Belgien, Dänemark und Großbritannien zählen die Anlagen auf See mit):
  Niederlande 284, Belgien 190, Dänemark 176, Großbritannien 137, Luxemburg 89, Irland 73, Spanien 66, Portugal 61, Österreich 51, Frankreich 47,
  Italien 45, Schweden 39, Litauen 38, Polen 34, Finnland 28, Kroatien 24, USA 17, Japan 17, Norwegen 13, Dominikanische Republik 10, Jordanien 7,
  Tschechien 5, Mexiko 4, Südafrika 4, Schweiz 3, Kanada 2.
- Einzelne Staaten der USA nach den Artikeln „Wind power in …“: Iowa 80, Texas 57, Oklahoma 50, Kansas 33, Kalifornien 15.
- Eine Gegend in mehreren Ländern bekommt deren Mittel. Nationalparks und Biosphärenreservate (Harz, Bayerischer Wald,
  Spreewald) haben keine.

## Der Tag der Landschaft

Die [Jahresmelder des Deutschen Wetterdienstes](https://opendata.dwd.de/climate_environment/CDC/help/PH_Beschreibung_Phaenologie_Stationen_Jahresmelder.txt) beobachten, wann eine Pflanze austreibt, blüht,
sich verfärbt und die Blätter verliert. Aus den historischen Jahresmeldungen für [wild wachsende Pflanzen](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/wild/historical/)
und [Obst](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/fruit/historical/) verwenden wir die Beobachtungen von 1991 bis 2020 mit Eintrittsdatum (Eintrittsart 1).
Je Phase der mittlere Eintrag der sortierten Tage, ohne den 29. Februar, je einmal unter 200 m und ab 600 m Höhe.
Bei der Lärche sind es die Phasen 61, 63 und 64, beim übrigen Laub 4, 31 und 32, beim Apfel 5, 6 und 7.

| Baum | Blattentfaltung, Färbung und Fall im Flachland | ab 600 m |
| --- | --- | --- |
| Hänge-Birke | 14.4., 8.10., 27.10. | 25.4., 5.10., 24.10. |
| Rotbuche | 24.4., 15.10., 31.10. | 29.4., 6.10., 25.10. |
| Stiel-Eiche | 28.4., 20.10., 6.11. | 8.5., 16.10., 3.11. |
| Lärche | 8.4., 25.10., 9.11. | 20.4., 21.10., 8.11. |
| Früher Apfel (Beginn, Mitte und Ende der Blüte) | 26.4., 1.5., 9.5. | 5.5., 10.5., 18.5. |
| Später Apfel (Blüte) | 29.4., 4.5., 13.5. | 7.5., 12.5., 21.5. |

Die Verschiebung zwischen den Höhenlagen ist ein Anhaltspunkt für einen stetigen Verlauf. Die Zahl der Tage,
über die sich der Wechsel im Spiel verteilt, und die Verschiebung für Gegenden außerhalb Deutschlands sind
Näherungen. Für Kapstadt verschieben wir den Pflanzenkalender um ein halbes Jahr. Die örtlichen Temperaturen
gelten dort schon für die Südhalbkugel.

### Temperatur und Schnee

Die Monatsmittel in `klimadaten.js` stammen aus 67 Stationen entlang der Reisen. In Deutschland sind es sieben
[Stationen](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/multi_annual/mean_91-20/Temperatur_1991-2020_Stationsliste.txt) mit den [Monatsmitteln des DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/multi_annual/mean_91-20/Temperatur_1991-2020.txt), sonst die Meldungen der nationalen
Wetterdienste bei der [WMO](https://www.ncei.noaa.gov/products/wmo-climate-normals), gesammelt vom NCEI ([TAVG, mindestens 24 Jahre, Fassung 6.6](https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/6.6/data/0-data/data-composite-primary-parameters-min24/wmo_normals_9120_TAVG_min24.csv)).
Für Lissabon und Funchal stammen sie direkt vom [IPMA](https://www.ipma.pt/pt/oclima/normais.clima/1991-2020/). Alle drei Reihen gelten für 1991–2020.
Für [Amman](https://worldweather.wmo.int/en/json/215_en.json) und [Aqaba](https://worldweather.wmo.int/en/json/591_en.json) liefert der jordanische Wetterdienst über die WMO
Monatsmittel der täglichen Tiefst- und Höchstwerte. Hier verwenden wir die Mitte der beiden Werte und die Höhe
aus dem Geländeraster am angegebenen Punkt.

Für den Vergleich der Höhenlagen gibt es das [DWD-Raster zur Schneedecke](https://opendata.dwd.de/climate_environment/CDC/grids_germany/multi_annual/snowcover_days/grids_germany_multi_annual_snowcover_days_1991-2020_17.asc.gz) 1991–2020,
1 km in Gauß-Krüger-Zone 3. An den Spielorten Erlensee, Schwangau und Torfhaus sind es im Mittel 10, 83 und
112 Tage mit Schneedecke im Jahr. Die Werte zeigen den Unterschied zwischen Flachland und Gebirge.
Im Spiel entscheidet die Temperatur des Tages. Ein Stream mit Schnee steht für einen kalten Tag.

Das Spiel gewichtet die Messorte mit dem Kehrwert von (42² + Entfernung²)², jeweils in Kilometern.
Es korrigiert die Temperatur von der Stationshöhe auf die Geländehöhe um −0,6 °C je 100 m Anstieg.
Zwischen den Monatsmitten rechnet es linear. Der 29. Februar zählt als halber Schritt zwischen dem
28. Februar und dem 1. März. Für den ganzen Stream gilt eine von zehn Wetterlagen von −4,5 bis +4,5 °C.
Wer „Winter“ einstellt, bekommt die kälteste davon, auch wenn anderswo gerade Sommer ist.

Damit die Winterfahrten im Flachland wie bisher um 0,5 °C liegen, ziehen wir vom Januarmittel von
Frankfurt/Main (2,3 °C) im Spiel 1,8 °C ab. Das gilt von Dezember bis Februar ab 47° N. Im November
und März sind es noch 0,6 °C, ab April und südlich von 37° N entfällt die Korrektur. Alle Übergänge
sind gleitend. Das ist eine Spielregel. Die veröffentlichten Stationswerte bleiben unverändert.

### Der Jahreslauf auf Äckern und Wiesen

Der Feldplan wählt die Kultur wie bisher. Erst an der fertigen Parzelle entscheidet der Kalender,
welche Pflanzen und welche Bodenfläche an diesem Tag zu sehen sind. Reihen, Lücken, Zäune und Tore
bleiben an denselben Stellen. Für beide Straßenarten gelten dieselben Termine.

Die Termine sind Näherungen fürs Spiel. Bei den Jahresmeldern des Deutschen Wetterdienstes ist der
Ausgangspunkt der Median aller Beobachtungen mit Datum und bekannter Stationshöhe von 1991 bis 2020,
über alle Höhenstufen. Wir zählen den Monat und Tag in einem Jahr ohne Schalttag und lassen den
29. Februar in der Auswertung aus. Bei fehlenden Zwischenstufen, etwa dem Farbumschlag der Gerste,
teilen wir die Zeit bis zur nächsten beobachteten Phase auf. Stoppeln bleiben bei Getreide noch 24 Tage.

Die Tabelle nennt die Termine für Mitteldeutschland. Der Vergleichstag verschiebt sie um die
Frühjahrsdifferenz der Klimagruppe. Für Kapstadt verschieben wir den Kalender zusätzlich um 182 Tage.
In den ganzjährig grünen Gebieten wie Florida oder den Kanaren bleibt der bisherige Bewuchs stehen.
Bei den anderen Quellen steht jeweils eine typische Sorte für einen Bereich mit mehreren Ernteterminen.

| Kultur | Jahreslauf im Spiel | Grundlage |
| --- | --- | --- |
| Winterweizen | Erstes Grün ab 22. Oktober, Ähren ab 1. Juni, gelb ab 20. Juli, Ernte am 5. August | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Winterweizen_1925_2024_hist.txt) |
| Wintergerste | Erstes Grün ab 1. Oktober, Ähren ab 14. Mai, gelb ab 27. Juni, Ernte am 14. Juli | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Wintergerste_1926_2024_hist.txt) |
| Winterroggen | Erstes Grün ab 10. Oktober, Ähren ab 14. Mai, gelb ab 15. Juli, Ernte am 2. August | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Winterroggen_1925_2024_hist.txt) |
| Hafer | Grün ab 13. April, Rispen ab 13. Juni, gelb ab 25. Juli, Ernte am 9. August | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Hafer_1925_2024_hist.txt) |
| Raps | Wintersaat, gelbe Blüte ab 28. April für gut drei Wochen, Ernte am 25. Juli | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Winterraps_1934_2024_hist.txt) |
| Mais | Aufgang am 12. Mai, hoch ab Mitte Juli, ab 26. September Stoppeln | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Mais_1936_2024_hist.txt) |
| Zuckerrüben | Grün ab 27. April, große Blätter ab 13. Juni, Rodung am 6. Oktober | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Zucker-Ruebe_1925_2024_hist.txt) |
| Sonnenblumen | Grün ab 4. Mai, Blüte von Mitte Juli bis Mitte August, Ernte am 23. September | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Sonnenblume_1991_2024_hist.txt) |
| Reben | Blätter ab 30. April und ab 29. Oktober wieder kahle Stöcke | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/vine/historical/PH_Jahresmelder_Weinrebe_Weinrebe_fruehe_Reife_1951_2024_hist.txt) |
| Hopfen | In der zweiten Maihälfte rankt der Hopfen, im September bleiben die Drähte stehen | [BZL](https://www.landwirtschaft.de/tier-und-pflanze/pflanze/nutzpflanzen-allgemein/hopfen-eine-ganz-spezielle-kulturpflanze) |
| Spargel | Folie ab März bis einschließlich 24. Juni. Der Johannistag bleibt in allen deutschen Regionen fest. | [BZfE](https://www.bzfe.de/kueche-und-alltag/vom-acker-bis-zum-teller/spargel/spargel-auf-dem-acker), [BZL](https://www.landwirtschaft.de/tier-und-pflanze/pflanze/gemuese/folien-im-spargel-und-erdbeeranbau) |
| Kartoffeln | Pflanzung im April und Ernte im September | [BZfE](https://www.bzfe.de/kueche-und-alltag/vom-acker-bis-zum-teller/kartoffeln/kartoffeln-auf-dem-acker) |
| Kohl | Rotkohl von April bis November | [Kraut und Rüben](https://www.krautundrueben.de/steckbrief-rotkohl-pflanzen-ernten-und-lagern-2525) |
| Gemüse | Freilandsalat, voll entwickelt von Mai bis Oktober | [BZfE](https://www.bzfe.de/kueche-und-alltag/vom-acker-bis-zum-teller/salate/salate-auf-dem-acker) |
| Kürbis | Pflanzen ab Mai, die gelben Früchte im September und Oktober | [BZfE](https://www.bzfe.de/kueche-und-alltag/vom-acker-bis-zum-teller/kuerbisse/kuerbisse-auf-dem-acker) |
| Tulpen | Frühjahr, im Spiel Farbe von Ende März bis Mitte Mai | [Kraut und Rüben](https://www.krautundrueben.de/mehrjaehrige-tulpen-diese-sorten-bluehen-jahr-fuer-jahr-3408) |
| Lavendel | Violett von Mitte Juni bis Mitte August, sonst graugrüne Reihen | [Kraut und Rüben](https://www.krautundrueben.de/steckbrief-lavendel-pflanzen-und-pflegen-2922) |
| Mohn | Blüte im Juni und Juli, bis in den September grün | [Kraut und Rüben](https://www.krautundrueben.de/speise-mohn-legal-im-garten-anbauen-2918) |
| Soja | Aussaat im April und Ernte Anfang Oktober | [Deutscher Sojaförderring](https://sojafoerderring.de/anbauratgeber/aussaat/) |
| Hirse | Mai bis September, danach Stoppeln | [Ökolandbau](https://www.oekolandbau.de/bio-im-alltag/fragen-zur-bio-landwirtschaft/pflanzenbau/hirse-ein-altes-getreide-neu-entdeckt/) |
| Faserlein | Aussaat Ende März, blaue Blüten im Juni, ab Mitte Juli die hellen Stängel auf dem Boden | [Alliance for European Flax-Linen & Hemp](https://allianceflaxlinenhemp.eu/en/flax-growing-expertise) beschreibt Aussaat im März und April, Blüte im Juni, Raufen im Juli und Röste auf dem Feld. |
| Baumwolle | Mai bis Oktober, weiße Faser ab Ende August | [National Cotton Council](https://www.cotton.org/pubs/cottoncounts/story/), 150 bis 180 Tage. Gerechnet für den nördlichen Cotton Belt. In Südtexas beginnt die Ernte schon im Juli. |
| Reis | April bis September, im Oktober Stoppeln | [USA Rice](https://www.usarice.com/thinkrice/discover-us-rice/how-rice-grows). Eine Ernte zwischen Juli und November, im Spiel ein mittlerer Termin auch außerhalb der USA. |
| Klee | Überwintert kurz, wächst im Frühjahr wieder auf | [SARE, Red Clover](https://www.sare.org/publications/managing-cover-crops-profitably/legume-cover-crops/red-clover/). Modell für mehrjährigen Futterklee. Mahd und einzelne Aufwüchse sind zusammengefasst. |
| Olive und Zitrus | Die Baumreihen bleiben grün. | [University of Florida, Olives](https://gardeningsolutions.ifas.ufl.edu/plants/edibles/fruits/olives/) und [Citrus](https://gardeningsolutions.ifas.ufl.edu/plants/edibles/fruits/citrus/). Die Fruchtstände werden nicht nach Sorten unterschieden. |
| Zuckerrohr | Nur in Florida und der Karibik. Dort bleibt die Landschaft im Spiel ganzjährig grün. | [University of Florida, Sugarcane](https://gardeningsolutions.ifas.ufl.edu/plants/edibles/vegetables/sugarcane/). Das Modell fasst die Altersstufen der mehrjährigen Bestände zusammen, den einzelnen Schnitt im November zeigt es nicht. |
| Heuwiese | Im Spiel Mahd zwischen Mitte Mai und Ende September. Erster Silageschnitt im Median am 16. Mai, erster Heuschnitt am 3. Juni, zweiter Ende Juli. | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/crops/historical/PH_Jahresmelder_Landwirtschaft_Kulturpflanze_Dauergruenland_1936_2024_hist.txt) |
| Milchvieh | Etwa sechs Monate Weidegang für die Tiere mit Weidehaltung. Im Spiel von Mitte April bis Mitte Oktober. Schafe und robuste Rassen wie die Hochlandrinder bleiben draußen. | [BZL](https://www.landwirtschaft.de/tier-und-pflanze/tier/rinder/wie-werden-milchkuehe-gehalten), [Rare Breeds Survival Trust](https://www.rbst.org.uk/watchlist-breed/highland/) |
| Weißstorch | Auf dem Nest von Ende März bis Ende August. Nur im Elsass und in der Rheinebene bleibt er, dort überwintern viele. | [LfU Brandenburg, Elbstörche im Klimawandel](https://lfu.brandenburg.de/sixcms/media.php/9/elbstoerche-im-klimawandel.pdf) (Ankunft Ende März bis Anfang April, Abzug Ende August), [NABU, Winterstörche vor allem im Westen](https://www.nabu.de/presse/pressemitteilungen/winterstoerche-vor-allem-im-westen) |
| Stadtrasen | Blühende Flecken ab Mitte April, gegen Ende des Sommers wieder nur Gras. Der Blühbeginn des Löwenzahns liegt am 15. April, Gänseblümchen blühen länger. | [DWD](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/wild/historical/PH_Jahresmelder_Wildwachsende_Pflanze_Loewenzahn_1925_2024_hist.txt), [NC State](https://plants.ces.ncsu.edu/plants/bellis-perennis/) |
| Blumenwiese | Vom Frühjahr bis zum Ende des Sommers | [Margerite](https://plants.ces.ncsu.edu/plants/leucanthemum-vulgare/), [Hahnenfuß](https://plants.ces.ncsu.edu/plants/ranunculus-acris/), [Rotklee](https://plants.ces.ncsu.edu/plants/trifolium-pratense/) bei NC State |
| Besenheide | Violett nur von Ende Juli bis in den September, sonst grüne Polster | [NC State](https://plants.ces.ncsu.edu/plants/calluna-vulgaris/) |
| Schilf | Am Graben und im Wald ab November bis Mitte April strohfarben, die Halme bleiben stehen. | [NC State](https://plants.ces.ncsu.edu/plants/phragmites-australis/) beschreibt die bräunlichen Winterhalme. |
| Weidenröschen und Alpenrose | Auf Lichtungen und im Lärchenwald von Juni bis August rosa, im übrigen Jahr grün. Vereinfacht bleibt die Form das Jahr über stehen. | [InfoFlora, Rostblättrige Alpenrose](https://www.infoflora.ch/de/flora/rhododendron-ferrugineum.html) und die Quellen zum Weidenröschen in der Tabelle der Wiesenblumen. |
