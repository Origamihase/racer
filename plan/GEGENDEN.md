# Gegenden: welcher Wald wo steht

Seit dem 24.12.2026 sieht die Landschaft nicht mehr überall gleich aus. Der Besitzer: „Ich genieße es richtig, wenn jede
Stadt anders aussieht und wenn auch die Waldstücke nicht immer gleich aussehen.“ Bis dahin standen von der Nordsee bis
Malta dieselbe Fichte und derselbe Laubbaum. Jetzt liegt jede Straße der Karte in einer von 107 Gegenden, und jede Gegend
hat ihre eigenen Wälder, Feldbäume, Alleen, Hecken, Findlinge und so viele Windräder, wie dort wirklich stehen.

Ob neben der Straße Wald, Acker, Wiese oder Dorf liegt, sagt weiter die Karte (`src/world/xxl/landcover.js`). Die Gegend
sagt nur, wie es dort aussieht.

## Wo steht was im Code

- `src/world/xxl/gegend.js`: die Gegenden, ihre Flächen auf der Karte, die Mischung der Wälder, Alleen, Hecken und
  Windräder. Ein Waldbestand ist 140 bis 400 Meter lang, dann beginnt der nächste. Welcher, entscheidet ein eigener Zufall aus
  der Strecke: Jede Fahrt sieht denselben Wald.
- `src/world/xxl/bestand.js`: die 45 Waldbestände. Jeder ist eine Liste von Reihen mit Abstand, Größe und Baumarten.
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
| Texas Hill Country | Wacholder (Ashe juniper) und Lebenseichen auf Kalkhügeln | Steineichen, Wacholderheide | [Texas Hill Country](https://en.wikipedia.org/wiki/Texas_Hill_Country) |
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
