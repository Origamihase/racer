// Was außerhalb der Atlas-Schilder an der Straße steht, in den Sprachen der Länder (#589): Wörter der blauen und gelben
// Tafeln, der Ladesäulen und Überfahrten, die Banner an den Brücken und die Namen der Orte und Gewässer. Aufbau wie
// texte.js, gelesen von sprachen.js. „{}“ in einem Muster ist der Name dahinter („Rasthof Dambach-la-Ville“).

/** Wörter auf Tafeln und an Säulen. */
export const TAFELN = {
  Ausfahrt: { en: 'Exit', fr: 'Sortie', es: 'Salida', it: 'Uscita', nl: 'Uit', pl: 'Zjazd', pt: 'Saída', da: 'Frakørsel', sv: 'Avfart', no: 'Avkjøring', cs: 'Výjezd', hr: 'Izlaz', lt: 'Išvažiavimas' },
  Einfahrt: { en: 'Entrance', fr: 'Entrée', es: 'Entrada', it: 'Ingresso', nl: 'Inrit', pl: 'Wjazd', pt: 'Entrada', da: 'Indkørsel', sv: 'Infart', no: 'Innkjøring', fi: 'Sisäänajo', cs: 'Vjezd', hr: 'Ulaz', lt: 'Įvažiavimas' },
  Autobahnende: { en: 'End of motorway', fr: 'Fin d’autoroute', es: 'Fin de autopista', it: 'Fine autostrada', nl: 'Einde autosnelweg', pl: 'Koniec autostrady', pt: 'Fim de autoestrada', da: 'Motorvej slutter', sv: 'Motorväg upphör', no: 'Motorvei slutt', fi: 'Moottoritie päättyy', cs: 'Konec dálnice', hr: 'Kraj autoceste', lt: 'Automagistralės pabaiga' },
  'Ladesäule': { en: 'Charging', fr: 'Recharge', es: 'Recarga', it: 'Ricarica', nl: 'Laadpaal', pl: 'Ładowarka', pt: 'Carregamento', da: 'Ladestander', sv: 'Laddstolpe', no: 'Ladestolpe', fi: 'Latauspiste', cs: 'Nabíječka', hr: 'Punionica', lt: 'Įkrovimo stotelė' },
  Ladepark: { en: 'Charging', fr: 'Recharge', es: 'Recarga', it: 'Ricarica', nl: 'Laadpark', pl: 'Ładowanie', pt: 'Carregamento', da: 'Ladepark', sv: 'Laddpark', no: 'Ladepark', fi: 'Latausasema', cs: 'Nabíjení', hr: 'Punjenje', lt: 'Įkrovimas' },
  Ladepreis: { en: 'Charging price', fr: 'Tarif recharge', es: 'Precio recarga', it: 'Prezzo ricarica', nl: 'Laadtarief', pl: 'Cena ładowania', pt: 'Preço de carga', da: 'Ladepris', sv: 'Laddpris', no: 'Ladepris', fi: 'Lataushinta', cs: 'Cena nabíjení', hr: 'Cijena punjenja', lt: 'Įkrovimo kaina' },
  DEFEKT: { en: 'OUT OF ORDER', fr: 'EN PANNE', es: 'AVERIADA', it: 'GUASTO', nl: 'DEFECT', pl: 'NIECZYNNE', pt: 'AVARIADA', da: 'UDE AF DRIFT', sv: 'UR FUNKTION', no: 'UTE AV DRIFT', fi: 'EPÄKUNNOSSA', cs: 'MIMO PROVOZ', hr: 'NE RADI', lt: 'NEVEIKIA' },
  'Sorry!': { en: 'Sorry!', fr: 'Désolé !', es: '¡Perdón!', it: 'Scusate!', nl: 'Sorry!', pl: 'Przepraszamy!', pt: 'Desculpe!', da: 'Beklager!', sv: 'Förlåt!', no: 'Beklager!' },
  // die Ampel in Krakau (street.js)
  'Grün kaufen': { en: 'Buy green', pl: 'Kup zielone' },
  '5 Cent': { en: '5 cents', pl: '5 centów' },
  'TOMBOLA!': { en: 'RAFFLE!', pl: 'LOTERIA!' },
  'Tolle Gewinne!': { en: 'Great prizes!', pl: 'Super nagrody!' },
  'Jetzt anrufen:': { en: 'Call now:', pl: 'Zadzwoń teraz:' },
  Polarkreis: { en: 'Arctic Circle', fi: 'Napapiiri' },
  // in den Bildern der Schilder (models/piktogramme.js) und auf dem Fan-Schild „Hallo Mini Adam!“
  ZU: { en: 'CLOSED', fr: 'FERMÉ', es: 'CERRADO', it: 'CHIUSO', nl: 'DICHT', pl: 'ZAMKNIĘTE', pt: 'FECHADO', da: 'LUKKET', sv: 'STÄNGT', no: 'STENGT', fi: 'KIINNI', cs: 'ZAVŘENO', hr: 'ZATVORENO', lt: 'UŽDARYTA' },
  EG: { en: 'GF', fr: 'RDC', es: 'PB', it: 'PT', nl: 'BG', pl: 'P', pt: 'RC', da: 'ST', sv: 'BV' },
  'Dagegen!': { en: 'Against!', fr: 'Contre !', es: '¡En contra!', it: 'Contrario!', nl: 'Tegen!', pl: 'Przeciw!', pt: 'Contra!', da: 'Imod!', sv: 'Emot!', no: 'Imot!' },
  'Mini Adam!': { en: 'Mini Adam!', fr: 'Mini Adam !' },
  // Überfahrten (terminalplan.js)
  'Fährterminal': { en: 'Ferry terminal', fr: 'Gare maritime', es: 'Terminal de ferris', it: 'Terminal traghetti', nl: 'Veerterminal', pl: 'Terminal promowy', pt: 'Terminal de ferries', da: 'Færgeterminal', sv: 'Färjeterminal', no: 'Fergeterminal', fi: 'Lauttaterminaali', cs: 'Trajektový terminál', hr: 'Trajektni terminal', lt: 'Keltų terminalas' },
  Frachtterminal: { en: 'Cargo terminal', fr: 'Terminal de fret', es: 'Terminal de carga', it: 'Terminal merci', nl: 'Vrachtterminal', pl: 'Terminal cargo', pt: 'Terminal de carga', da: 'Fragtterminal', sv: 'Fraktterminal', no: 'Fraktterminal', fi: 'Rahtiterminaali', cs: 'Nákladní terminál', hr: 'Teretni terminal', lt: 'Krovinių terminalas' },
  'Autozug-Verladung': { en: 'Car train terminal', fr: 'Terminal train-autos', es: 'Tren para coches', it: 'Terminal treno auto', nl: 'Autotrein-terminal', pl: 'Terminal pociągu z autami', pt: 'Terminal comboio-auto', da: 'Biltog-terminal', sv: 'Biltågsterminal', no: 'Biltog-terminal', fi: 'Autojuna-asema' },
  Abfertigung: { en: 'Check-in', fr: 'Enregistrement', es: 'Facturación', it: 'Accettazione', nl: 'Check-in', pl: 'Odprawa', pt: 'Check-in', da: 'Check-in', sv: 'Incheckning', no: 'Innsjekking', fi: 'Lähtöselvitys', cs: 'Odbavení', hr: 'Prijava', lt: 'Registracija' },
  Luftfracht: { en: 'Air cargo', fr: 'Fret aérien', es: 'Carga aérea', it: 'Cargo aereo', nl: 'Luchtvracht', pl: 'Cargo lotnicze', pt: 'Carga aérea', da: 'Luftfragt', sv: 'Flygfrakt', no: 'Flyfrakt', fi: 'Lentorahti', cs: 'Letecký náklad', hr: 'Zračni teret', lt: 'Oro kroviniai' },
  'Fähre': { en: 'Ferry', fr: 'Ferry', es: 'Ferry', it: 'Traghetto', nl: 'Veerboot', pl: 'Prom', pt: 'Ferry', da: 'Færge', sv: 'Färja', no: 'Ferge', fi: 'Lautta', cs: 'Trajekt', hr: 'Trajekt', lt: 'Keltas' },
  Autozug: { en: 'Car train', fr: 'Train-autos', es: 'Tren para coches', it: 'Treno auto', nl: 'Autotrein', pl: 'Pociąg z autami', pt: 'Comboio-auto', da: 'Biltog', sv: 'Biltåg', no: 'Biltog', fi: 'Autojuna' },
  // Kaugummiautomat (models/kaugummiautomat.js)
  Kaugummi: { en: 'Bubble gum', fr: 'Chewing-gum', es: 'Chicles', it: 'Gomme', nl: 'Kauwgom', pl: 'Guma do żucia', pt: 'Pastilhas', da: 'Tyggegummi', sv: 'Tuggummi', no: 'Tyggis', fi: 'Purukumi', cs: 'Žvýkačky', hr: 'Žvakaće gume', lt: 'Guma' },
  'Bunte Kaugummis': { en: 'Colourful gumballs', fr: 'Boules colorées', es: 'Bolas de colores', it: 'Palline colorate', nl: 'Bonte kauwgomballen', pl: 'Kolorowe kulki', pt: 'Bolas coloridas', da: 'Kulørte kugler', sv: 'Färgglada kulor', no: 'Fargerike kuler' },
  'Glibber-Spielzeug': { en: 'Slimy toys', fr: 'Jouets gluants', es: 'Juguetes viscosos', it: 'Giochi viscidi', nl: 'Glibberspeelgoed', pl: 'Glutowate zabawki', pt: 'Brinquedos viscosos', da: 'Slimlegetøj', sv: 'Slemleksaker', no: 'Slimleker' },
  'Cola-Kugeln': { en: 'Cola gumballs', fr: 'Boules au cola', es: 'Bolas de cola', it: 'Palline alla cola', nl: 'Colaballen', pl: 'Kulki cola', pt: 'Bolas de cola', da: 'Colakugler', sv: 'Colakulor', no: 'Colakuler' },
  Kleinspielzeug: { en: 'Small toys', fr: 'Petits jouets', es: 'Juguetitos', it: 'Giocattolini', nl: 'Klein speelgoed', pl: 'Małe zabawki', pt: 'Brinquedinhos', da: 'Smålegetøj', sv: 'Småleksaker', no: 'Småleker' },
  '👑 Elsa grüßt!': { en: '👑 Elsa says hi!', fr: '👑 Elsa vous salue !', es: '👑 ¡Elsa os saluda!', it: '👑 Elsa vi saluta!', nl: '👑 Groeten van Elsa!', pl: '👑 Elsa pozdrawia!', pt: '👑 Olá da Elsa!', da: '👑 Elsa hilser!', sv: '👑 Elsa hälsar!', no: '👑 Elsa hilser!' },
};

/** Muster: Text vor dem Namen → so steht es mit dem Namen {} da. */
export const MUSTER = {
  'Rasthof ': { en: 'Rest Area {}', fr: 'Aire de {}', es: 'Área de {}', it: 'Area di servizio {}', nl: 'Rustplaats {}', pl: 'MOP {}', pt: 'Área de Serviço {}', da: 'Rasteplads {}', sv: 'Rastplats {}', no: 'Rasteplass {}', fi: 'Levähdysalue {}', cs: 'Odpočívadlo {}', hr: 'Odmorište {}', lt: 'Poilsio aikštelė {}' },
  'Ladepark ': { en: '{} Charging', fr: 'Recharge {}', es: 'Recarga {}', it: 'Ricarica {}', nl: 'Laadpark {}', pl: 'Ładowanie {}', pt: 'Carregamento {}', da: 'Ladepark {}', sv: 'Laddpark {}', no: 'Ladepark {}', fi: 'Latausasema {}', cs: 'Nabíjení {}', hr: 'Punjenje {}', lt: 'Įkrovimas {}' },
  'Fähre nach ': { en: 'Ferry to {}', fr: 'Ferry pour {}', es: 'Ferry a {}', it: 'Traghetto per {}', nl: 'Veerboot naar {}', pl: 'Prom: {}', pt: 'Ferry para {}', da: 'Færge til {}', sv: 'Färja till {}', no: 'Ferge til {}', fi: 'Lautta: {}', cs: 'Trajekt: {}', hr: 'Trajekt: {}', lt: 'Keltas: {}' },
  'Autozug nach ': { en: 'Car train to {}', fr: 'Train-autos pour {}', es: 'Tren para coches a {}', it: 'Treno auto per {}', nl: 'Autotrein naar {}', pl: 'Pociąg z autami: {}', pt: 'Comboio-auto para {}', da: 'Biltog til {}', sv: 'Biltåg till {}', no: 'Biltog til {}', fi: 'Autojuna: {}' },
  'Eurotunnel nach ': { en: 'Eurotunnel to {}', fr: 'Eurotunnel pour {}' },
  'Luftfracht nach ': { en: 'Air cargo to {}', fr: 'Fret aérien pour {}', es: 'Carga aérea a {}', it: 'Cargo aereo per {}', nl: 'Luchtvracht naar {}', pl: 'Cargo lotnicze: {}', pt: 'Carga aérea para {}', da: 'Luftfragt til {}', sv: 'Flygfrakt till {}', no: 'Flyfrakt til {}', fi: 'Lentorahti: {}', cs: 'Letecký náklad: {}', hr: 'Zračni teret: {}', lt: 'Oro kroviniai: {}' },
  // (Knoten im deutschen Netz, zu denen eine Tafel jenseits der Grenze zeigt)
  'Kreuz ': { en: '{}' },
  'Dreieck ': { en: '{}' },
};

/** Orte, die auf unserer Karte einen deutschen Namen oder einen Zusatz tragen: So heißen sie auf den Schildern im Ausland. */
export const ORTSNAMEN = {
  Krakau: 'Kraków', Stettin: 'Szczecin', Slubice: 'Słubice', Lodz: 'Łódź', Warschau: 'Warszawa', Danzig: 'Gdańsk',
  'Roßhaupt': 'Rozvadov', Prag: 'Praha',
  Luxemburg: 'Luxembourg', 'Straßburg': 'Strasbourg', 'Mülhausen': 'Mulhouse', Nizza: 'Nice', 'Lüttich': 'Liège', 'Brüssel': 'Bruxelles', Genf: 'Genève',
  Mailand: 'Milano', Turin: 'Torino', Venedig: 'Venezia', Triest: 'Trieste', Florenz: 'Firenze', Rom: 'Roma', Neapel: 'Napoli', Genua: 'Genova', Vatikanstadt: 'Città del Vaticano',
  Lissabon: 'Lisboa', Kopenhagen: 'København', Lappland: 'Lappi',
  'Röttle (Gränna)': 'Röttle', 'Koppang (Stor-Elvdal)': 'Koppang', 'Perth (Schottland)': 'Perth', 'São Vicente (Kap Verde)': 'São Vicente',
  'Brenham (Texas)': 'Brenham', 'Fredericksburg (Texas)': 'Fredericksburg', 'Volente (Texas)': 'Volente',
  'Frankfurt-Flughafen': 'Frankfurt Airport', Tokio: 'Tokyo', Kapstadt: 'Cape Town', Jerewan: 'Yerevan',
};

/** Gewässer an den Brücken, die auf der Karte deutsch heißen, je Sprache des Landes. Alle anderen heißen auch dort so. */
export const GEWAESSER = {
  nl: { Rhein: 'Rijn' },
  pl: {
    'Lausitzer Neiße': 'Nysa Łużycka', 'Glatzer Neiße': 'Nysa Kłodzka', 'Große Tschirne': 'Czerna Wielka', Queis: 'Kwisa', Bober: 'Bóbr', 'Schnelle Deichsa': 'Skora', Katzbach: 'Kaczawa',
    Oder: 'Odra', Westoder: 'Odra Zachodnia', Ostoder: 'Odra Wschodnia', Pleiske: 'Pliszka', Weichsel: 'Wisła', Weeske: 'Wąska', Warthe: 'Warta', 'Plöne': 'Płonia', Molstow: 'Mołstowa',
    Klodnitz: 'Kłodnica', Persante: 'Parsęta', Leba: 'Łeba', Memel: 'Niemen',
  },
  cs: { Radbusa: 'Radbuza', Angel: 'Úhlava', Biela: 'Bílina', Donau: 'Dunaj', Eger: 'Ohře', Moldau: 'Vltava', Beraun: 'Berounka', Lodenitz: 'Loděnice', Elbe: 'Labe' },
  fr: {
    Mosel: 'Moselle', Sauer: 'Sûre', Rhein: 'Rhin', 'Göhl': 'Gueule', Maas: 'Meuse', Dender: 'Dendre', Leie: 'Lys', Saar: 'Sarre', 'Deutsche Nied': 'Nied allemande', 'Französische Nied': 'Nied française',
    Breusch: 'Bruche', Rhone: 'Rhône', 'Kleine Rhone': 'Petit Rhône', Dijle: 'Dyle', IJzer: 'Yser', Schelde: 'Escaut', 'Groot Schijn': 'Grand Schyn',
  },
  it: { Tessin: 'Ticino', Etsch: 'Adige', Eisack: 'Isarco', Rienz: 'Rienza', Ahr: 'Aurino', Tiber: 'Tevere' },
  hr: { Mur: 'Mura', 'Pößnitz': 'Pesnica', Drau: 'Drava', Drann: 'Dravinja', Save: 'Sava', 'Krainer Gurk': 'Krka' },
  pt: { Tajo: 'Tejo', Duero: 'Douro' },
  en: { Themse: 'Thames' },
  lt: { Memel: 'Nemunas' },
};

/** Banner der Fans an den Brücken (data-aufschriften.js BANNER; der Anlass jedes Spruchs steht dort). */
export const BRUECKENBANNER = {
  'Grüße an Mini Adam!': { en: 'Greetings to Mini Adam!', fr: 'Bonjour à Mini Adam !' },
  'Linke Spur freischalten: jetzt!': { en: 'Unlock the left lane: now!', fr: 'Débloquez la voie de gauche !' },
  'BrunnenTV Fanclub': { en: 'BrunnenTV Fan Club', fr: 'Fan-club BrunnenTV' },
  'Walte Walte Walte': { en: 'Walte Walte Walte', fr: 'Walte Walte Walte' },
  'Elsa ❤': { en: 'Elsa ❤', fr: 'Elsa ❤' },
  'Ehrenmenschen-Brücke': { en: 'Bridge of Honourable People', fr: 'Pont des gens d’honneur' },
  'Rechts fahren, Adam!': { en: 'Keep right, Adam!', fr: 'Serre à droite, Adam !' },
  'Wir streamen in Full HD': { en: 'We stream in Full HD', fr: 'On streame en Full HD' },
  'Live-Eskalationen immer woanders': { en: 'Live escalations, always elsewhere', fr: 'Escalades en direct, toujours ailleurs' },
  'Ringtennis-Verein grüßt': { en: 'The ring tennis club says hi', fr: 'Le club de tennis-anneau vous salue' },
  'Danke für alles ❤': { en: 'Thanks for everything ❤', fr: 'Merci pour tout ❤' },
  'Bimmel hurra!': { en: 'Ding-a-ling hooray!', fr: 'Drelin hourra !' },
  'Kanalpunkte-Wette läuft': { en: 'Channel points bet is on', fr: 'Pari en points de chaîne en cours' },
  'Irgendwann wird Siegen siegen': { en: 'One day Siegen will win', fr: 'Un jour, Siegen gagnera' },
  'Du liebst SkylineTV?|Dann liebe ich dich auch!': { en: 'You love SkylineTV?|Then I love you too!', fr: 'Tu aimes SkylineTV ?|Alors je t’aime aussi !' },
  'Kameraüberwachung|von 18 bis 22 Uhr': { en: 'Camera surveillance|from 6 to 10 pm', fr: 'Vidéosurveillance|de 18 h à 22 h' },
  'Alimente sind an|die Tiere zu zahlen': { en: 'Child support is payable|to the animals', fr: 'La pension alimentaire|est à verser aux animaux' },
  'Ich wollte nie, dass es eskaliert': { en: 'I never wanted it to escalate', fr: 'Je n’ai jamais voulu que ça dégénère' },
  'Maximal 30 km pro Tim': { en: 'Max. 30 km per Tim', fr: 'Maximum 30 km par Tim' },
  'BrunnenTV:|authentische Berichterstattung': { en: 'BrunnenTV:|authentic reporting', fr: 'BrunnenTV :|des reportages authentiques' },
  'Die Segler sind die|Rennradfahrer des Meeres': { en: 'Sailors are the|road cyclists of the sea', fr: 'Les voiliers sont|les cyclistes de la mer' },
  'Sei dabei, solange|die Server noch frei sind': { en: 'Join in while|the servers are still free', fr: 'Rejoignez-nous tant que|les serveurs sont libres' },
  'Von wem sind Sie?|Ich bin von mir selbst': { en: 'Who are you from?|I’m from myself', fr: 'Vous êtes de quelle chaîne ?|Je suis de moi-même' },
  'Wisst ihr jetzt endlich Bescheid?': { en: 'So do you finally get it now?', fr: 'Alors, vous êtes enfin au courant ?' },
  'Der Fahrer hätte schon längst|über die Brücke fahren sollen': { en: 'The driver should have crossed|the bridge long ago', fr: 'Le chauffeur aurait dû passer|le pont depuis longtemps' },
  'Diese wunderschöne,|legendäre Brücke': { en: 'This beautiful,|legendary bridge', fr: 'Ce magnifique|pont légendaire' },
  'Nicht hupen,|ich überlege noch!': { en: 'Don’t honk,|I’m still thinking!', fr: 'Ne klaxonnez pas,|je réfléchis encore !' },
  'Leider liegen hier nicht so|viele Pilze auf der Fahrbahn': { en: 'Sadly there aren’t that many|mushrooms on this road', fr: 'Dommage, il n’y a pas beaucoup|de champignons sur la route' },
  'Das ist offiziell|noch Autobahngebiet': { en: 'This is officially|still motorway territory', fr: 'Officiellement, c’est|encore l’autoroute ici' },
  'Wir spannen die Brücke|zu einem neuen Rekord auf': { en: 'We’re spanning the bridge|to a new record', fr: 'On tend le pont|vers un nouveau record' },
  'Er hat noch nicht mal geblinkt!': { en: 'He didn’t even indicate!', fr: 'Il n’a même pas mis son clignotant !' },
  'Wink mal den Autofahrern!': { en: 'Wave at the drivers!', fr: 'Fais coucou aux automobilistes !' },
  'Zum Glück habe ich Navi!': { en: 'Luckily I have satnav!', fr: 'Heureusement que j’ai un GPS !' },
  'Einfach geradeaus gucken,|geiler Mensch sein': { en: 'Just look straight ahead,|be an awesome human', fr: 'Regarde droit devant,|sois quelqu’un de génial' },
  'Hallo, sehen Sie?|Ich bin berühmt!': { en: 'Hello, you see?|I’m famous!', fr: 'Bonjour, vous voyez ?|Je suis célèbre !' },
  'Jackpot-Spiele, Sightseeing|und Eskalation': { en: 'Jackpot games, sightseeing|and escalation', fr: 'Jackpots, visites|et escalade' },
  'Ihr habt den Lautsprecher,|ihr seid lauter als ich': { en: 'You have the loudspeaker,|you’re louder than me', fr: 'Vous avez le haut-parleur,|vous êtes plus forts que moi' },
  'Hört ihr die Autos?|Neue Mikrofontechnik': { en: 'Can you hear the cars?|New microphone tech', fr: 'Vous entendez les voitures ?|Nouvelle technique de micro' },
  'Was ist schlimmer als|verlieren? Siegen': { en: 'What’s worse than|losing? Siegen', fr: 'Qu’y a-t-il de pire|que perdre ? Siegen' },
  '20 Euro, wenn du|länger hupst als ich': { en: '20 euros if you|honk longer than me', fr: '20 euros si tu|klaxonnes plus longtemps que moi' },
};

/** Preis auf dem Schild des Kaugummiautomaten: n Cent. */
export const CENT = { en: '{} cents', fr: '{} cents', es: '{} céntimos', it: '{} centesimi', nl: '{} cent', pl: '{} centów', pt: '{} cêntimos', da: '{} cent', sv: '{} cent', no: '{} cent', fi: '{} senttiä', cs: '{} centů', hr: '{} centi', lt: '{} centų' };
