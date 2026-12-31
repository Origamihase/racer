// Eigene Sprachdurchsagen für jeden Ort der Karte (der Besitzer, 22.12.2026: „Verwende das Wissensarchiv und schreibe
// neue Texte für den Chat und Sprachdurchsagen. Jede Stadt soll weitere eigene individuelle Nachrichten im Chat und
// Sprachdurchsagen bekommen. Die Nachrichten sollen einen Bezug zu Skyline TV Live haben, Sinn ergeben und witzig sein.“).
// Jede hängt an einem belegten Moment von SkylineTV LIVE (YouTube, Twitch, Wiki); gab es zu einem Ort wenig, am Brunnen,
// den BrunnenTV dort zeigt. Die Quelle jeder Durchsage steht im Wissensarchiv unter pruefung/orte-2212/quellen.md.
// adam: Darauf antwortet ein Zuschauer mit Adams Worten von damals (data-memes.js DURCHSAGE_ANTWORT).
//
// Schlüssel: places[].key (map/data.js), wie in data-orte-chat.js. Eine Durchsage kommt nur, wenn Mini Adam gerade durch
// den Ort fährt oder der Ort sein Navi-Ziel ist, und jede höchstens einmal je Stream (game/durchsagen.js draw).
// Passt sie auch anderswo, sobald etwas Bestimmtes geschieht (der Strafzettel von Laboe nach einem Blitzer), steht das
// Stichwort dafür in anderswo. Sie nennt dann ihren Ort und sagt nichts über hier und jetzt. voice und when wie bei DURCHSAGEN in data.js; dazu when 'drin' (nur im Ort) und 'unterwegs' (nur auf dem Weg dorthin). Ohne
// Stichwort muss der Satz in beiden Fällen stimmen: Er sagt nicht „hier“ und behauptet nichts über Wetter, Tempo oder
// Uhrzeit, nichts über den Weg, den das Navi gerade fährt, und nicht, dass der Brunnen des Orts läuft, aus oder leer
// ist (das würfelt jede Durchfahrt neu, game/zustand.js) – was damals so war, steht in der Vergangenheit („Ab Bruchsal
// ging es damals nach Hause“). Lebt ein Satz davon, dass dort Wasser läuft, braucht er das
// Stichwort laeuft. Nennt er eine Runde von „Ihr steuert mein Navi“ mit ihrer Zahl, sagt er „damals“ dazu:
// Das Spiel zählt selbst Runden. Er wünscht auch kein Fest, denn gefahren wird das ganze Jahr. Es sprechen Zuschauer, also
// grüßen sie und reden über Adam, nie als Adam.
export const ORT_DURCHSAGEN = {
  Aachen: [
    { voice: 'kassandra', text: 'Werbepause: Aachen ist wieder im Angebot. Der Preis beginnt bei neunzig Cent.' },
    { voice: 'karla', text: 'Die Uniklinik Aachen lässt fragen: Bin ich jetzt schön oder hässlich?' },
    { voice: 'kevin', text: 'Es liegt in Nordrhein-Westfalen und fängt mit A an. Ist es etwa Aachen? Ja!', when: 'unterwegs' },
  ],
  Adeje: [
    { voice: 'william', text: 'Mast festhalten! Horizont anschauen! So übersteht man eine Yacht vor Adeje!' },
    { voice: 'weronika', text: 'In Adeje stehen Hütten aus Palmblättern. Bitte beim Brunnen nicht zu stark pusten.' },
  ],
  Ahlen: [
    { voice: 'karla', text: 'In Ahlen haben alle auf Adams Zettel gemalt. Das hieß Malen nach Ahlen.' },
    { voice: 'kassandra', text: 'Zur Kenntnisnahme: Der Ahlener Magnet ist weiterhin ausverkauft. Es gab nie einen.' },
    { voice: 'kevin', text: 'Ist das normal, Partypeople? Viele Grüße nach Ahlen!' },
  ],
  Aldenhoven: [
    { voice: 'kassandra', text: 'Sicherheitshinweis: In Aldenhoven bitte nicht nach der PQ-Formel fragen. Akute Gruselgefahr.' },
    { voice: 'weronika', text: 'Psst. In Aldenhoven spukt es. Aber nur an Halloween, sonst ist da bloß BrunnenTV.' },
  ],
  Alfeld: [
    { voice: 'karla', text: 'Grüße nach Alfeld! Petri Heil, Mini Adam. Die Angel liegt hoffentlich im Kofferraum.' },
    { voice: 'kevin', text: 'Sind wir schon im Angelcamp? Nein, das hier ist erst Alfeld!', when: 'drin' },
  ],
  Alsdorf: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Störung im Plasmareaktor von Alsdorf. Chat, wer von euch war das?' },
    { voice: 'weronika', text: 'Im Toilettenwagen von Alsdorf spukt es. Eine Stimme ruft: Händewaschen!' },
    { voice: 'william', text: 'Glück auf, Alsdorf! Dieser Stream wird aus technischen Gründen nicht abgebrochen!' },
  ],
  Alsfeld: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Alsfeld läuft ein Karton durch die Altstadt. Bitte nicht zustellen.' },
    { voice: 'karla', text: 'Bitte in Alsfeld die Ladentür nicht abschließen. Das ist kein Karton, das ist Mini Adam.' },
    { voice: 'william', text: 'Links! Rechts! Halt, Laterne! So lenkt man in Alsfeld einen Karton!' },
  ],
  'Altdorf bei Nürnberg': [
    { voice: 'karla', text: 'Von Altdorf ging es mal nach Hause. Diesmal erst nach dem Brunnen.' },
    { voice: 'kassandra', text: 'Fahrplanauskunft: Altdorf ist nicht die Endstation. Die Heimfahrt geht bis Eichenzell.' },
  ],
  Amman: [
    { voice: 'kassandra', text: 'Reisehinweis: In Amman bitte die Sprachbox gut festhalten. Erfahrungswerte.' },
    { voice: 'weronika', text: 'Hier spricht der Tee aus Amman. Ich bin nicht verschwunden, ich bin nur umgezogen.' },
    { voice: 'kevin', text: 'Palis! Palis! Wer in Amman die Box hat, macht die nächste Durchsage!' },
  ],
  Amsterdam: [
    { voice: 'karla', text: 'Grüße nach Amsterdam! Holzschuhe für fünfundvierzig Euro? Ich sage dreißig!' },
    { voice: 'kevin', text: 'Guck mal, ein Automat! In Amsterdam kommt da sogar Käse raus!' },
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Amsterdam bitte das Licht am Laufbandrad einschalten. Die Polizei schaut zu.' },
    { voice: 'weronika', text: 'In Amsterdam steht ein Museum auf dem Kopf. Mini Adam, bitte die Kappe festhalten.' },
  ],
  Anaheim: [
    { voice: 'karla', text: 'Hallo Anaheim! Einmal Bootsfahrt, bitte. Das Navi wartet so lange am Ufer.' },
    { voice: 'kassandra', text: 'Hinweis: Die Wartezeit am Brunnen von Anaheim beträgt null Minuten.' },
  ],
  Arles: [
    { voice: 'william', text: 'Schichtwechsel in Arles! Füße hoch, rauf aufs Liegerad und treten!' },
    { voice: 'karla', text: 'Um acht beginnt in Arles die Frühschicht auf dem Liegerad. Bitte nicht einschlafen.' },
  ],
  Arnhem: [
    { voice: 'karla', text: 'Grüße nach Arnhem! Diesmal bitte erst der Brunnen und dann die Rückfahrt.', when: 'vorfolge' },
    { voice: 'kassandra', text: 'Zwischenstand: Arnhem lag im Navi schon einmal vorn. Dann kam Gifhorn.' },
  ],
  Arona: [
    { voice: 'william', text: 'Arona! Kein Mensch auf der Straße, aber der Brunnen lief! Das war Urlaub!' },
    { voice: 'kassandra', text: 'Amtliche Mitteilung: Der Brunnen von Las Américas wurde bereits von BrunnenTV geprüft.' },
  ],
  Aschaffenburg: [
    { voice: 'karla', text: 'Grüße nach Aschaffenburg! Fünf Jahre Anfahrt, aber das Stadtfest hat gewartet.' },
    { voice: 'kassandra', text: 'Bekanntmachung: Für Aschaffenburg liegen vier Euro Ortsspende bereit. Passend, bitte.', when: 'vorfolge' },
  ],
  Auerswalde: [
    { voice: 'karla', text: 'Grüße nach Auerswalde! Die Heimfahrt von damals ist fertig. Ihr dürft wieder winken.' },
    { voice: 'kassandra', text: 'Zur Erinnerung: In Auerswalde endete die Europa-Tour. Das Winken geht trotzdem weiter.' },
  ],
  Augsburg: [
    { voice: 'kassandra', text: 'Hier spricht Augsburg. Bitte stellen Sie den Poller wieder zurück.' },
    { voice: 'weronika', text: 'In Augsburg fing BrunnenTV an. Der Brunnen erzählt es jedem, ob man will oder nicht.' },
    { voice: 'karla', text: 'Umfrage in Augsburg: Einhundert von einhundert Leuten haben einen Schirm. Nur Mini Adam nicht.', anderswo: 'regen' },
    { voice: 'william', text: 'Zoom! Und noch ein Zoom! Willkommen in Augsburg, der Kameramann hat Spaß!', when: 'drin' },
  ],
  Bacharach: [
    { voice: 'kassandra', text: 'Hinweis: In Bacharach gibt es keinen Guide. Bitte folgen Sie dem Selfie-Stick.' },
    { voice: 'weronika', text: 'Hier spricht der Selfie-Stick aus Bacharach. Ich möchte auch mal mit aufs Bild.' },
  ],
  'Bad Arolsen': [
    { voice: 'karla', text: 'Grüße nach Bad Arolsen! Damals gutes Wetter, gute Menschen, und jetzt auch noch guter Brunnen.' },
    { voice: 'kassandra', text: 'Fundbüro: In Bad Arolsen hat Adam etwas verloren. Was, das weiß niemand mehr.' },
    { voice: 'william', text: 'Empfangstest in Bad Arolsen! Hört ihr mich? Hört ihr mich jetzt? Test bestanden!' },
  ],
  'Bad Godesberg': [
    { voice: 'kassandra', text: 'Achtung, Achtung. Das Rathaus von Bad Godesberg steht auf Rot. Bitte draußen weiterfeiern.' },
    { voice: 'weronika', text: 'Hier spricht der kaputte Brunnen vom Bahnhof Bad Godesberg. Schön bin ich trotzdem.' },
    { voice: 'william', text: 'Bad Godesberg! Fenster auf! Da sollen noch Süßigkeiten rein!' },
  ],
  'Bad Hersfeld': [
    { voice: 'kassandra', text: 'Sicherheitshinweis: In Bad Hersfeld bitte lockerlassen. Der Turm lässt auch gleich los.' },
    { voice: 'william', text: 'Bad Hersfeld, seid ihr gut drauf? Das war nur der kleine Freifallturm!' },
    { voice: 'karla', text: 'Einmal Hau den Lukas in Bad Hersfeld, bitte. Und die Rose geht an den Brunnen.' },
  ],
  'Bad Hindelang': [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Bad Hindelang haben Kutschen Vorfahrt. Sie waren zuerst da.' },
    { voice: 'karla', text: 'Grüße nach Bad Hindelang! Einmal Käse aus dem Automaten, bitte. Und einmal Kutsche.' },
  ],
  'Bad Homburg vor der Höhe': [
    { voice: 'kassandra', text: 'Eilmeldung: Im Schaufenster von Bad Homburg läuft plötzlich BrunnenTV. Wer war das?' },
    { voice: 'weronika', text: 'Unter uns: In Bad Homburg steht ein Fernseher im Schaufenster. Die Fernbedienung hat Mini Adam.' },
    { voice: 'karla', text: 'Kontaktanzeige aus Bad Homburg: Es wird eine Partnerschaft gesucht. Bitte diesmal nicht lachen.' },
  ],
  'Bad Kreuznach': [
    { voice: 'kassandra', text: 'Eilmeldung: In Bad Kreuznach hat das Sprachstudio sorry gesagt. Nur dieses eine Mal.' },
    { voice: 'william', text: 'Bad Kreuznach! Ich bin der König der Welt! Das Boot ist gemietet!' },
    { voice: 'weronika', text: 'In Bad Kreuznach hat beim Minigolf keiner die Punkte gezählt. Das bleibt unter uns.' },
    { voice: 'karla', text: 'Hallo Bad Kreuznach! Ja, wir drehen immer noch den Spielfilm. Bitte winken!' },
  ],
  'Verwaltungsgemeinschaft Bad Mergentheim': [
    { voice: 'kassandra', text: 'Zur Erinnerung: In Bad Mergentheim bekam der Chat das Navi. Er gab es drei Tage nicht zurück.' },
    { voice: 'karla', text: 'In Bad Mergentheim fing es ganz harmlos an. Dann kam Italien.' },
  ],
  'Bad Orb': [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Bad Orb ist Mitleidskauf. Der Kofferraum bittet um Gnade.' },
    { voice: 'weronika', text: 'Hier spricht ein trauriger Blumentopf aus Bad Orb. Mich will keiner kaufen. Oder doch?' },
  ],
  'Bad Salzig': [
    { voice: 'kassandra', text: 'Liebe Fahrgäste: In Bad Salzig endet dieser Zug. Bitte vergessen Sie Ihre drei Kekse nicht.' },
    { voice: 'karla', text: 'Keksverteilung in Bad Salzig: einer fürs Fahren, einer fürs Filmen, einer für den Chat.' },
  ],
  'Bad Salzschlirf': [
    { voice: 'kassandra', text: 'Systemmeldung: Bad Salzschlirf wird aktualisiert. Bitte das Auto nicht ausschalten.' },
    { voice: 'weronika', text: 'Der Guide von Bad Salzschlirf heißt Keiner. Keiner zeigt Mini Adam den Brunnen.' },
  ],
  'Bad Sassendorf': [
    { voice: 'kassandra', text: 'Der Hofbericht: Der Baron von Bad Sassendorf bringt heute keinen Müll runter.' },
    { voice: 'kevin', text: 'Noch fünfzig Zentimeter! Noch vierzig! Noch dreißig! Gelandet in Bad Sassendorf!', when: 'drin' },
  ],
  'Bad Soden-Salmünster': [
    { voice: 'karla', text: 'Die Ladesäule in Bad Soden-Salmünster ist gesaugt. Fehlt nur noch der Abwasch.', anderswo: 'geladen' },
    { voice: 'kassandra', text: 'Bekanntmachung: In Bad Soden wird an der Ladesäule gekocht. Bitte Löffel mitbringen.' },
  ],
  'Bad Vilbel': [
    { voice: 'kevin', text: 'In Bad Vilbel kam der Brunnen mal von oben! Ach so, das war ein Unwetter?', anderswo: 'regen' },
    { voice: 'karla', text: 'Bad Vilbel, diesmal bitte ohne Unwetter. Nass wird es am Brunnen von allein.' },
  ],
  'Bad Windsheim': [
    { voice: 'kassandra', text: 'Zur Kenntnisnahme: In Bad Windsheim heißt der Brunnen Schöner Brunnen. Das spart Arbeit.' },
    { voice: 'karla', text: 'Grüße nach Bad Windsheim! Einmal Grillteller, bitte. Ohne Fleisch, dafür mit Pokal.' },
  ],
  'Baden-Baden': [
    { voice: 'kassandra', text: 'Zwischenstand: Der Automat in Baden-Baden druckt noch. Marke siebenundachtzig von hundert.' },
    { voice: 'weronika', text: 'Hier spricht der Briefmarkenautomat aus Baden-Baden. Ich brauche mal eine Pause.' },
    { voice: 'kevin', text: 'Frage aus Baden-Baden: Was ist römisches Botenrecht? Ich nehme den Telefonjoker!' },
  ],
  Bamberg: [
    { voice: 'kassandra', text: 'Suchmeldung: In Bamberg wird weiterhin dringend eine Ente gesucht. Gebot: dreißig Euro.' },
    { voice: 'weronika', text: 'Hier spricht die Ente aus Bamberg. Ich stehe im Schaufenster. Bitte holt mich raus.' },
    { voice: 'karla', text: 'Über Bamberg fehlen noch fünfzehn Fakten. Fakt eins: Mini Adam kommt zum Gabelmann.', when: 'vorfolge' },
  ],
  Barcelona: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Barcelona schlägt die Schranke zurück. Bitte Abstand halten.' },
    { voice: 'william', text: 'Barcelona! Acht Tage auf dem Liegerad, und endlich darf man aufstehen!' },
    { voice: 'karla', text: 'Hola Barcelona! Viele Grüße vom Liegerad. Es steht jetzt. Also, es liegt.' },
  ],
  Basel: [
    { voice: 'kassandra', text: 'Spartipp: In Basel kostet ein Schluck aus dem Brunnen nichts. Bitte vormerken.' },
    { voice: 'karla', text: 'Grüezi Basel! Tasche in den Schwimmsack, rein in den Rhein, und ab nach Hause!', when: 'warm' },
  ],
  Baunatal: [
    { voice: 'weronika', text: 'Hier spricht der Kaktus aus Baunatal. Mach mich billiger! Ich wiederhole: billiger!' },
    { voice: 'kassandra', text: 'Suchmeldung: In Baunatal wird ein Rasenmäher vermisst. Zuletzt gesehen mit Mini Adam.' },
    { voice: 'karla', text: 'Hallo Baunatal! Drei Murmeln bitte. Nein, sieben. Es ist rein beruflich.' },
  ],
  'Bay Lake': [
    { voice: 'kassandra', text: 'Hinweis: In Bay Lake hängt eine Gurke am Weihnachtsbaum. Das ist Absicht.', when: 'advent' },
    { voice: 'karla', text: 'Ein Kindheitstraum in Bay Lake, mit Schlange davor. Der Brunnen hat keine.' },
  ],
  Bayreuth: [
    { voice: 'kassandra', text: 'Programmhinweis: In Bayreuth singt heute nur das Megafon. Die Festspiele danken.' },
    { voice: 'karla', text: 'Auf dem Brunnen in Bayreuth stehen vier Flüsse. Da passt noch ein Mini Adam drauf.' },
  ],
  Bensheim: [
    { voice: 'karla', text: 'Der Kameramann möchte bitte in Bensheim abgeholt werden. Und danach ins Bett.' },
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Bensheim wartet ein Kameramann am Straßenrand. Bitte einsammeln.' },
  ],
  Berchtesgaden: [
    { voice: 'kassandra', text: 'Programmhinweis: Mini Adam lernt heute Einwohner und Hunde kennen. Viel Spaß in Berchtesgaden.' },
    { voice: 'karla', text: 'Für Berchtesgaden ziehen Sie bitte einen dicken Pulli an. Oder wenigstens einen dünnen.', when: 'kalt' },
    { voice: 'william', text: 'Berchtesgaden! Südlicher geht es nicht! Danach kommt nur noch Berg!' },
  ],
  Bergen: [
    { voice: 'weronika', text: 'Psst. Die gruselige Puppe aus Bergen sitzt auf der Rückbank. Bitte nicht umdrehen.' },
    { voice: 'karla', text: 'Bergen ist die regenreichste Stadt Europas. Das beste Wasser kommt trotzdem aus dem Brunnen.' },
  ],
  Berlin: [
    { voice: 'kassandra', text: 'Sicherheitshinweis: In Berlin bitte alle Einkaufswagen anschnallen. Sie kippen gern um.' },
    { voice: 'karla', text: 'In Berlin fing alles an, bei minus zwei Grad. Kalte Hände, warmer Chat.' },
    { voice: 'kevin', text: 'BrunnenTV sagt, in Berlin muss ein Brunnen protzig sein! Den will ich sehen!', when: 'vorfolge' },
    { voice: 'william', text: 'Berlin! Technoparty! Ach nein, BrunnenTV! Auch gut!' },
    { voice: 'weronika', text: 'Hat Berlin etwa die Fußbodenheizung ausgestellt? Mini Adam hat kalte Füße.', when: 'drin kalt' },
  ],
  Bern: [
    { voice: 'kassandra', text: 'Amtliche Mitteilung: Bern hat über hundert Brunnen. BrunnenTV beantragt Überstunden.' },
    { voice: 'karla', text: 'Grüezi Bern! Unser Tipp für das Kakerlakenrennen: Lauf, mein Engel, lauf!' },
    { voice: 'kevin', text: 'Hero Fest in Bern! Wo waren die Superhelden? Ach, die standen alle am Brunnen!' },
  ],
  Beverungen: [
    { voice: 'kassandra', text: 'Zur Erinnerung: Beverungen war damals die Endstation von Navi-Runde fünf. Der Chat steuert weiter.' },
    { voice: 'karla', text: 'Grüße nach Beverungen! Der Chat hat euch damals ausgesucht. Er steht bis heute dazu.' },
  ],
  'Béziers': [
    { voice: 'kassandra', text: 'Meldung aus Béziers: Atlas trägt am Brunnen die ganze Welt. Eine Ablösung wird noch gesucht.' },
    { voice: 'weronika', text: 'Psst. In Béziers trägt jemand einen falschen Bart. Ich verrate nicht, wer es ist.' },
    { voice: 'karla', text: 'Bonjour Béziers! Halbzeit auf dem Liegerad. Ab jetzt wird nur noch bergab gelegen.' },
  ],
  Bielefeld: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Bielefeld bitte nicht an die Häuser lehnen. Sie sind aus Pappe.' },
    { voice: 'weronika', text: 'Psst. Ich bin Komparse sechshundertvierundzwanzig aus Bielefeld. Ich darf nicht reden.' },
    { voice: 'kevin', text: 'Auf nach Bielefeld! Moment, das gibt es doch gar nicht!', when: 'unterwegs' },
    { voice: 'william', text: 'Bielefeld! Es gibt dich! Ich habe es immer gewusst!', when: 'drin' },
    { voice: 'karla', text: 'Falls uns in Bielefeld jemand hört: Bitte melden. Wir brauchen den Beweis.' },
  ],
  Bilbao: [
    { voice: 'kassandra', text: 'Der Wetterbericht: In Bilbao bitte den Schirm nicht vergessen. Fragen Sie nicht, warum.', anderswo: 'regen' },
    { voice: 'karla', text: 'Hola Bilbao! Mein Spanisch ist so gut wie eure Infotafel. Bitte nicht korrigieren.' },
    { voice: 'william', text: 'Bilbao! Der Brunnen-Fanclub ist da! Erste Liga! Schöner Brunnen!', when: 'drin' },
  ],
  'Bingen am Rhein': [
    { voice: 'kassandra', text: 'Kurze Durchsage: Das Taxi ab Bingen ist abfahrbereit. Fahrtziel: wohin der Chat will.' },
    { voice: 'karla', text: 'Einmal Taxi von Bingen bis Mainz, bitte. Und am Brunnen kurz anhalten.', when: 'vorfolge' },
  ],
  Binz: [
    { voice: 'kassandra', text: 'Badehinweis: Zur ersten Boje von Binz schwimmt niemand. Auch nicht für fünf Euro.' },
    { voice: 'weronika', text: 'Adam hob bei Binz eine Muschel auf. Wer sie haben wollte, sollte einfach Muschel schreiben.' },
    { voice: 'karla', text: 'Grüße nach Binz! Sechsmal steht auf Schildern: dreihundertfünfzig Meter. Ja, wir glauben es.' },
  ],
  Birx: [
    { voice: 'william', text: 'Birx! Highland-Games! Wer wirft am weitesten? Aber nicht den Brunnen!' },
    { voice: 'kassandra', text: 'Zur Erinnerung: Stream Nummer vierhundert kam aus Birx. Bitte einmal kräftig klatschen.' },
  ],
  'Bischofsheim in der Rhön': [
    { voice: 'kassandra', text: 'Amtliche Mitteilung: In Bischofsheim bitte erst den Bürgermeister fragen. Auch fürs Hupen.' },
    { voice: 'weronika', text: 'Psst. Vom Marktplatz in Bischofsheim geht es direkt ins All. Der Satellit hört mit.' },
  ],
  Bispingen: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: Ab Bispingen ging es damals nach Sizilien. Schuld hatte wie immer BontanaBack.' },
    { voice: 'karla', text: 'In Bispingen liegt Schnee in der Halle und Sizilien im Navi. Und kein Mensch versteht es.' },
  ],
  'Bitterfeld-Wolfen': [
    { voice: 'kassandra', text: 'Servicehinweis: Bitte Wischwasser nachfüllen. Bitterfeld-Wolfen erinnert sich noch gut.', anderswo: 'regen' },
    { voice: 'weronika', text: 'Hier spricht das Wischwasser aus Bitterfeld. Adam und ich, das war etwas Besonderes.' },
  ],
  Bludenz: [
    { voice: 'karla', text: 'Grüß Gott, Bludenz! Einen Keks, bitte. Ach, geben Sie mir zwei. Aus Mitleid.' },
    { voice: 'kevin', text: 'Grüß Gott, Bludenz! Ich übe noch Dialekt! Kann das bitte jemand vorlesen?' },
  ],
  Bocholt: [
    { voice: 'kassandra', text: 'In Bocholt sagte ich für zwei Euro alles, was man mir in den Mund legte. Heute auch.' },
    { voice: 'karla', text: 'Hallo Bocholt! Fahren Sie bitte vorsichtig. Punkt. Danke.' },
    { voice: 'william', text: 'Ich bin jetzt der neue Boss in Bocholt! Ihr werdet euch alle nach mir richten!' },
    { voice: 'karla', text: 'Hallo Bocholt! Willkommen in der Falschen Budenstraße!', when: 'drin' },
  ],
  Bochum: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Bochum gibt es falsche Buden und richtige Buden. Bitte richtig abbiegen.' },
    { voice: 'karla', text: 'Grüße nach Bochum! Die restliche Currywurst bitte nicht wegwerfen. Wir erinnern uns.' },
    { voice: 'william', text: 'Bochum! Hammerführung ist das A und O! Und der Amboss ist kein Grill!' },
    { voice: 'kevin', text: 'Bochum hat alte Häuser, falsche Buden und Kunst, die weg kann! Steht im Werbespot!' },
  ],
  'Bochum - Wattenscheid': [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Wattenscheid beginnt die Tornister-Parade. Bitte Platz machen.' },
    { voice: 'william', text: 'Wattenscheid! So klingt meine Stimme, wenn ich die Faust aus dem Mund nehme!' },
    { voice: 'karla', text: 'Grüße nach Wattenscheid! Einmal Pommes, bitte. Die echten, nicht die aus dem Internet.' },
  ],
  Bonn: [
    { voice: 'kassandra', text: 'Fahrplanauskunft: Die Bahn in Bonn fährt erst unten und dann oben. Adam war konfus.' },
    { voice: 'kevin', text: 'Blaukraut bleibt Blaukraut! Und Bonn bleibt Bonn! Wer schafft das schneller?' },
    { voice: 'karla', text: 'Grüße nach Bonn! Wir schulden noch drei Eis. Eine leere Waffel zählt nicht.' },
    { voice: 'kassandra', text: 'Kurze Durchsage aus Bonn: An einem Haus hängen acht Briefkästen. Keiner weiß, warum.' },
    { voice: 'weronika', text: 'Hier spricht das Paket aus Bonn. Wann werde ich endlich zugestellt?' },
  ],
  'Borken (Hessen)': [
    { voice: 'kassandra', text: 'Verbrauchertipp: In Borken gewinnt immer der Automat. Kleingeld bitte bereithalten.' },
    { voice: 'weronika', text: 'Hier spricht der Kaugummiautomat aus Borken. Scambetrug? Ich nenne das Überraschung.' },
  ],
  'Borrassà': [
    { voice: 'kassandra', text: 'Verkehrsmeldung: Liegeräder auf dem Weg nach Borrassà. Bitte nicht mit Gartenliegen verwechseln.' },
    { voice: 'karla', text: 'Hola Borrassà! Acht Stunden Liegerad an einem Tag. Und wer hat gelegen? Alle!' },
  ],
  Bottrop: [
    { voice: 'kevin', text: 'Bottrop! Achterbahn! Und Adam erzählt oben etwas über Kameras! Schau doch raus!' },
    { voice: 'weronika', text: 'In Bottrop gruselt es. Red einfach weiter über die Arbeit, dann merkst du nichts.' },
  ],
  Braunschweig: [
    { voice: 'kassandra', text: 'Der Börsenbericht: Braunschweig meldet Guide-Inflation. Ein Guide kostet jetzt zwei Guides.' },
    { voice: 'karla', text: 'Grüße nach Braunschweig vom Bundesverband für deutsche Buttermilchproduzenten!' },
    { voice: 'weronika', text: 'Küsst den Boden, wenn ihr vom Floß kommt. Schöne Grüße von der Oker in Braunschweig.' },
    { voice: 'kevin', text: 'Hier spricht Guide Nummer siebenundzwanzig aus Braunschweig! Ich kenne mich nicht aus!' },
    { voice: 'kassandra', text: 'Toilettenauskunft Braunschweig: Ich weiß es nicht. Dabei bin ich jede Woche da.' },
  ],
  Bremen: [
    { voice: 'kassandra', text: 'Bekanntmachung: Das Bremer Loch nimmt weiterhin Kleingeld. Rückgabe ausgeschlossen.' },
    { voice: 'karla', text: 'Hallo Bremen! Einen Tee im Stehcafé, bitte. Und wehe, da kommt Kaffee!' },
    { voice: 'weronika', text: 'Geheimtipp: dreimal am Bremer Zauberschwein rubbeln und etwas brummeln. Mehr verrate ich nicht.' },
    { voice: 'kevin', text: 'Welcome to Bremen oder was weiß ich! Das wollte Adam mal als Slogan aufs Logo schreiben!' },
  ],
  Bremerhaven: [
    { voice: 'kassandra', text: 'Fundbüro: Im Hotelzimmer von Bremerhaven filmt noch eine Kamera. Bitte abholen.' },
    { voice: 'william', text: 'Bremerhaven! Leinen los! Ach nein, erst der Brunnen, dann das Schiff!', when: 'vorfolge' },
  ],
  Branham: [
    { voice: 'karla', text: 'Howdy Brenham! Einmal Cowboyhut, bitte. Für Mini Adam reicht Größe Fingerhut.' },
    { voice: 'kassandra', text: 'Verbrauchertipp: In Brenham erst hinsetzen. Dann auf den Preis vom Hut schauen.' },
  ],
  Bröllin: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Bröllin sitzt jemand mit Kamera, der nicht dazugehört. Bitte winken.' },
    { voice: 'karla', text: 'Grüße nach Bröllin! Erst nur zuschauen und dann selbst auf Sendung. Das kann nur Adam.' },
    { voice: 'kassandra', text: 'Störungsmeldung aus Bröllin: Ein Fernseher ist ausgegangen. Adam hat diesmal nichts damit zu tun.' },
  ],
  Bruchsal: [
    { voice: 'karla', text: 'Grüße nach Bruchsal! Ein ganzes Europa steckt dem Navi noch in den Knochen.' },
    { voice: 'kassandra', text: 'Zwischenstand: Ab Bruchsal ging es damals nach Hause. Der Chat war dagegen.' },
  ],
  Brüssel: [
    { voice: 'kassandra', text: 'Hinweis: In Brüssel bitte wegschauen. Der kleine Mann am Brunnen muss noch.' },
    { voice: 'karla', text: 'Bonjour Brüssel! Der kleine Mann am Brunnen hat über tausend Kostüme. Mini Adam hat eins.' },
  ],
  Bühl: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Der Mann in Bühl ist nicht Adam. Das ist der andere.' },
    { voice: 'william', text: 'Hallo? Ist da Bühl? Entschuldigung, ich habe mich verwählt!' },
  ],
  Burghaun: [
    { voice: 'kassandra', text: 'Fundbüro: In Burghaun liegen noch bezahlte Schuheinlagen. Abholer bitte vortreten.' },
    { voice: 'weronika', text: 'Wir sind die Schuheinlagen aus Burghaun. Wir warten seit Jahren. Komm uns holen.' },
  ],
  'Burnhaupt-le-Haut': [
    { voice: 'karla', text: 'Bonjour Burnhaupt-le-Haut! Frohes neues Jahr von damals. Das Navi war schon wach.' },
    { voice: 'kassandra', text: 'Sprachkurs: Burnhaupt-le-Haut spricht man anders aus. Keiner weiß, wie.' },
  ],
  'Büsingen am Hochrhein': [
    { voice: 'kassandra', text: 'Erdkunde: In Büsingen ist Deutschland. Drumherum ist Schweiz. Bitte nicht wundern.' },
    { voice: 'karla', text: 'Grüezi Büsingen! Oder sagt man da Guten Tag? Das Navi ist auch verwirrt.' },
  ],
  Büsum: [
    { voice: 'karla', text: 'Moin Büsum! Es sprudelt im Sonnenschein. Und wenn nicht, dann sprudelt es trotzdem.', when: 'laeuft' },
    { voice: 'kassandra', text: 'Kurze Durchsage: Der kleine Adam wird in Büsum erwartet. Eimer und Schaufel mitbringen.' },
  ],
  Buxtehude: [
    { voice: 'kassandra', text: 'Bekanntmachung: Heute ist Donnerstag. In Buxtehude gilt Kescherpflicht im Park.', when: 'donnerstag' },
    { voice: 'karla', text: 'Moin Buxtehude! Fünf Brunnen auf einen Streich, das war schönes BrunnenTV.' },
    { voice: 'kevin', text: 'Fleetball ist kein Tippfehler! Das wird in Buxtehude über den Fluss gespielt!' },
    { voice: 'weronika', text: 'Der Hase am Brunnen in Buxtehude rennt immer noch. Der Igel ist schon im Stream.' },
  ],
  'Caldes de Malavella': [
    { voice: 'kassandra', text: 'Hinweis: Die Kuhquelle in Caldes de Malavella gibt Wasser. Keine Milch.' },
    { voice: 'karla', text: 'Hola Caldes de Malavella! Sieben Tage Liegerad, und der Po sagt danke für die Quelle.' },
  ],
  Calella: [
    { voice: 'karla', text: 'Hola Calella! Meer und Liegerad, bis Mitternacht. Wie romantisch.' },
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Calella liegt jemand auf der Straße. Das ist nur ein Liegerad.' },
  ],
  Callenberg: [
    { voice: 'kassandra', text: 'Fahrplanauskunft: Nach Callenberg geht es nur kurz. Kurz dauert bei Adam über eine Stunde.' },
    { voice: 'karla', text: 'Ganz Callenberg weiß: Auch der Heimweg ist eine Sendung wert.' },
  ],
  Caorle: [
    { voice: 'karla', text: 'Ciao Caorle! Wir wollten nur kurz Brötchen holen. Dann kam der Chat ans Navi.' },
    { voice: 'kassandra', text: 'Reisehinweis: In Caorle beginnt das Meer. Ab dort bitte nicht mehr auf das Navi hören.' },
  ],
  Celle: [
    { voice: 'william', text: 'Celle! Achtung, der Baum kommt! Alle Mann in Deckung!', when: 'advent' },
    { voice: 'kassandra', text: 'Achtung, Achtung. In Celle fliegen Weihnachtsbäume. Bitte die Kugeln vorher abnehmen.', when: 'advent' },
    { voice: 'karla', text: 'Der kleine Adam hat in Celle Blumen angeschaut. Zertreten hat er keine.' },
  ],
  'Celrà': [
    { voice: 'weronika', text: 'Psst. In Celrà bitte leise. Da rollt nachts ein Bett auf Rädern durch den Ort.' },
    { voice: 'karla', text: 'Hola Celrà! Wer nachts auf der Straße liegt, hat hoffentlich Räder dran.' },
  ],
  'Céret': [
    { voice: 'kassandra', text: 'Hinweis: Der Löwe in Céret hat sich umgedreht. Bitte nicht persönlich nehmen.' },
    { voice: 'karla', text: 'Bonjour Céret! Letzte Pause in Frankreich. Danach rollte das Liegerad auf Spanisch weiter.' },
  ],
  Chemnitz: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Chemnitz gehen Pinguine über die Straße. Sie haben Vorfahrt.' },
    { voice: 'karla', text: 'Grüße aus der Pinguin-Hauptstadt Chemnitz! Bis zur Antarktis immer geradeaus.' },
    { voice: 'kevin', text: 'In Chemnitz macht Adam einen Kopfstand! Das war verdammt knapp!' },
  ],
  Chicago: [
    { voice: 'kassandra', text: 'Eilmeldung: In Chicago hat eine Kellnerin gelächelt. Sie wird versetzt.' },
    { voice: 'karla', text: 'Hello Chicago! Einmal beleidigen, bitte. Und eine Portion Pommes dazu.' },
    { voice: 'william', text: 'Chicago! Musik lauter! Noch lauter! Ich verstehe mein eigenes Wort noch!' },
    { voice: 'weronika', text: 'Der kleinste Eisbecher der Welt steht in Chicago. Du musst nur genau hinsehen.' },
  ],
  'Clausthal-Zellerfeld': [
    { voice: 'kassandra', text: 'Kurze Durchsage: Die Stadtführung in Torfhaus ist beendet. Es waren fünf Häuser.' },
    { voice: 'weronika', text: 'Gruselgeschichte aus Torfhaus im Harz: Du rufst durchs leere Haus. Und jemand antwortet.' },
    { voice: 'karla', text: 'In Clausthal-Zellerfeld war Adam im Pyjama live. Der Harz ist das gewohnt.', anderswo: 'spaet' },
    { voice: 'william', text: 'Clausthal-Zellerfeld! Bei Glatteis gegenseitig festhalten! Auch die Kamera!', when: 'kalt' },
  ],
  Coburg: [
    { voice: 'kassandra', text: 'Der Wetterbericht: In Coburg lief mal ein Mann in kurzer Hose. Bei minus zwölf Grad.', anderswo: 'schnee' },
    { voice: 'karla', text: 'Die S-Bahn nach Coburg fällt heute aus. Es gab auch nie eine.' },
    { voice: 'william', text: 'Nachts ist kälter als draußen! Das gilt in Coburg sogar am Tag!', anderswo: 'spaet' },
    { voice: 'weronika', text: 'Hier spricht der Zitteraal von Coburg. Mir ist immer noch kalt.' },
    { voice: 'william', text: 'Sieben Leute auf einmal hat Adam in Coburg getroffen! Und einer davon heißt Kevin!' },
  ],
  Cochem: [
    { voice: 'kassandra', text: 'Programmänderung: In Cochem wurden Nasenbären erwartet. Es kam aber ein Brunnen.' },
    { voice: 'karla', text: 'Die Ananas sitzt schon im Intercity nach Cochem und hält den Platz frei.' },
    { voice: 'weronika', text: 'In Cochem schwebte Adam im Sessel über die Mosel. Live natürlich.' },
  ],
  'Corte Belluno': [
    { voice: 'kassandra', text: 'Die Sportmeldung: Cortina d\'Ampezzo meldet Gold in der Disziplin Zimmer zeigen.' },
    { voice: 'karla', text: 'Ciao Cortina d\'Ampezzo! Erst die Roomtour, dann die Winterspiele. Ordnung muss sein.' },
  ],
  Cuxhaven: [
    { voice: 'kassandra', text: 'Fundbüro: In Cuxhaven wurde eine Unterhose am Strand gefunden. Bitte melden.' },
    { voice: 'karla', text: 'Moin Cuxhaven! Zehn Cent pro Fundstück beim Strandputz. Reich wird man anders.' },
    { voice: 'weronika', text: 'Hier spricht der Maulwurf aus Cuxhaven. Die Tunnel sind echt. Glaubt dem Adam kein Wort.' },
    { voice: 'william', text: 'Moin Cuxhaven! An der Nordsee, im Januar, ohne Handschuhe! Das kommt mit ins Wiki!' },
  ],
  Danzig: [
    { voice: 'kassandra', text: 'Erdkunde: Danzig liegt nicht in Südpolen. Der Chat wurde mehrfach informiert.' },
    { voice: 'william', text: 'Willkommen in Süüüd! Ach nein, Danzig! Das ist oben!', when: 'drin' },
    { voice: 'karla', text: 'Cześć Danzig! Gondelfahrt von Danzig Fluss nach Danzig Fluss. Bitte einsteigen.' },
    { voice: 'kevin', text: 'In Danzig gibt es ein Spiel mit einem Klo! Das ist für Kinder, hat der Mann gesagt!' },
    { voice: 'kassandra', text: 'Naturkunde aus Danzig: Die polnische Flugente gibt es nicht. Der Chat ist ein Quatschkopf.' },
  ],
  Darmstadt: [
    { voice: 'kassandra', text: 'Fundbüro: In Darmstadt liegt eine Eiswaffel im Pappkarton. Abholer gesucht.' },
    { voice: 'karla', text: 'Grüße nach Darmstadt! Der Abwasch ist gemacht. Die Küche könnt ihr behalten.' },
    { voice: 'kevin', text: 'Adam hat in Darmstadt ein Spielhaus besichtigt! So eine Wohnung will ich auch!' },
    { voice: 'william', text: 'Darmstadt! Tausend Abonnenten! Zündet die Knallerbsen!' },
  ],
  Dassow: [
    { voice: 'kassandra', text: 'Eilmeldung: In Dassow sind Außerirdische gelandet. Der Eintritt ist nicht frei.' },
    { voice: 'karla', text: 'Moin Dassow! Mini Adam passt gut zu euch. Der Weltraum hat ja auch kleine Helden.' },
    { voice: 'weronika', text: 'In Dassow stehen Roboter in der Wüste. Die Wüste liegt gleich hinter dem Eingang.' },
  ],
  Dautphetal: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Der Automat in Dautphetal gibt offene Kapseln aus. Fatal.' },
    { voice: 'karla', text: 'Drei Stunden im Eiscafé von Dautphetal. Das war bestimmt alles Recherche.' },
  ],
  Davos: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Davos fuhr Adam ein Fahrrad auf Skiern. Es konnte nicht bremsen.', anderswo: 'rempler' },
    { voice: 'karla', text: 'Grüezi Davos! Hundert Franken für die Bergbahn. Runter geht es umsonst, aber schneller.' },
    { voice: 'william', text: 'Davos! Aus dem Weg! Ich habe Skier, aber keine Bremse!', when: 'winter' },
  ],
  Detroit: [
    { voice: 'karla', text: 'Hello Detroit! Ein ganzes Straßenfest voller Kunst. Der Brunnen zählt bitte auch dazu.' },
    { voice: 'kassandra', text: 'Meldung aus Detroit: Der Straßenmusiker hat Trinkgeld bekommen. Bitte weiterspielen.' },
  ],
  Dettelbach: [
    { voice: 'kassandra', text: 'Suchmeldung: Dettelbach sucht seinen Wasserfall. Der steht in Schwangau.' },
    { voice: 'weronika', text: 'Psst. Unter dem Pflaster von Dettelbach schlief ein Brunnen. Jetzt ist er wach.' },
  ],
  Dettenheim: [
    { voice: 'kassandra', text: 'Fundbüro: Im Landgasthaus in Dettenheim liegt eine Unterhose. Der Besitzer wird gesucht.' },
    { voice: 'weronika', text: 'Hier spricht die Unterhose aus Dettenheim. Ich habe das ganze Restaurant für mich.' },
  ],
  Diemelsee: [
    { voice: 'karla', text: 'Hallo Diemelsee! Nur ein kurzer Plausch, dann sind wir wieder weg. Versprochen.' },
    { voice: 'kassandra', text: 'Programmhinweis: Am Diemelsee dauert ein kurzer Plausch heute etwas länger.' },
  ],
  'Dießen am Ammersee': [
    { voice: 'kassandra', text: 'Sicherheitshinweis: Beim Keramik-Fest in Dießen bleibt der kleine Adam bitte an der Hand.' },
    { voice: 'william', text: 'Dießen am Ammersee! Nichts anfassen! Das ist handgemacht!' },
  ],
  Dinxperlo: [
    { voice: 'weronika', text: 'Was macht ein Holländer nach dem Titelgewinn? Er macht die Konsole aus und geht ins Bett.' },
    { voice: 'karla', text: 'Hoi Dinxperlo! Einmal Pommes, bitte. Das Taxi nach Bocholt wartet draußen.' },
    { voice: 'kassandra', text: 'Erdkunde: In Dinxperlo beginnt Holland. Das nächste Klischee kommt gleich.' },
  ],
  Dortmund: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Dortmund gibt es zwei Currywurstbuden. Eine davon ist die falsche.' },
    { voice: 'karla', text: 'Entschuldigung, Dortmund. Wo kann man um diese Zeit noch Margarine kaufen?', when: 'spaet' },
    { voice: 'william', text: 'Umsonst! Umsonst! In Dortmund gibt es Sachen umsonst! Der Letzte nimmt den Karton!' },
    { voice: 'kevin', text: 'Frau Avatar fährt in Dortmund im Karton! Und Adam schiebt! Zehn von zehn Punkten!' },
    { voice: 'weronika', text: 'In Dortmund ist das Datenvolumen verbrannt. Dritten Grades. Bitte kühlen.' },
    { voice: 'karla', text: 'Hallo Dortmund! Wer von euch ist denn jetzt gerade nicht live?' },
  ],
  Dreieich: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: Die Schranke in Dreieich ist zu. Sie steht nicht zur Verfügung.' },
    { voice: 'karla', text: 'Die Situation am Bahnübergang in Dreieich ist angespannt. Popcorn hilft.' },
    { voice: 'weronika', text: 'Psst. Der Schneckenbrunnen in Dreieich ist schneller als die Schranke.', anderswo: 'troedelt' },
  ],
  Dresden: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Dresden, Currywurst Stufe sieben. Bitte sechs Packungen Milch bereitstellen.' },
    { voice: 'karla', text: 'Die übrigen Brötchen in Dresden sind für die Enten. So war es abgemacht.' },
    { voice: 'william', text: 'Currywurst essen in Dresden! Das ist ungerecht! Meine Stücke waren dicker!' },
    { voice: 'weronika', text: 'Der Brunnen in Dresden strahlt aus allen Öffnungen. Früher war da bestimmt das Meer.' },
  ],
  Dublin: [
    { voice: 'kassandra', text: 'Kurze Durchsage: In Dublin wollte der Chat damals nach Reihen bei Sinsheim. Adam fuhr hin.' },
    { voice: 'karla', text: 'Hello Dublin! Eine ganze Insel aus Grün. Und Mini Adam sucht den Brunnen.', when: 'vorfolge' },
    { voice: 'weronika', text: 'Anna Livia in Dublin ist ein Fluss und eine Figur. Heute hat sie Badetag.' },
  ],
  Düsseldorf: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Düsseldorf wurde ein roter Knopf gedrückt. Bitte Ruhe bewahren.' },
    { voice: 'karla', text: 'Hallo Düsseldorf! Einmal das Getränk namens Stress. Und dazu bitte Getreidetee.' },
    { voice: 'william', text: 'Düsseldorf! Ich kaufe alle Lose! Alle! Das ist eine weise Investition!' },
    { voice: 'weronika', text: 'Psst. Die Entenfrau in Düsseldorf verkauft Enten. Sag ihr nicht, dass ich es verraten habe.' },
    { voice: 'kevin', text: 'Brautkleid bleibt Brautkleid und Düsseldorf bleibt Düsseldorf! Jetzt du!' },
  ],
  Eckernförde: [
    { voice: 'kassandra', text: 'Zur Erinnerung: In Eckernförde begann die Winterpause. Es war September.' },
    { voice: 'karla', text: 'Moin Eckernförde! Adam unterbrach extra den Urlaub für euch. Bitte lächeln.' },
  ],
  Edertal: [
    { voice: 'kassandra', text: 'Sicherheitshinweis: In Edertal steht eine Staumauer. Bitte nicht den Stöpsel ziehen.' },
    { voice: 'karla', text: 'Der größte Brunnen von Edertal heißt Edersee.' },
  ],
  Eichenzell: [
    { voice: 'kassandra', text: 'Erdkunde: In Eichenzell beginnt Europa. Tag eins endet hinter der nächsten Ecke.' },
    { voice: 'karla', text: 'Ab Eichenzell liegt Europa geradeaus. Der Chat biegt trotzdem ab.' },
  ],
  Eisenach: [
    { voice: 'kassandra', text: 'Suchmeldung: In der Drachenschlucht bei Eisenach wurde kein Drache gefunden. Weitersuchen.' },
    { voice: 'karla', text: 'Durch die Drachenschlucht bei Eisenach passt Mini Adam. Ohne die Luft anzuhalten.' },
    { voice: 'weronika', text: 'Georg am Brunnen in Eisenach sucht noch einen Drachen. Freiwillige bitte melden.' },
  ],
  Elend: [
    { voice: 'kassandra', text: 'Reisehinweis: Nach Sorge kommt Elend. Das ist keine Drohung, das ist der Harz.' },
    { voice: 'weronika', text: 'Drück in Elend auf die Box am Bahnhof. Dann hörst du mich.' },
    { voice: 'karla', text: 'Grüße nach Elend! So schön war Elend noch nie. Aber kalt.', when: 'kalt' },
    { voice: 'william', text: 'Rezeption in Elend! Alles voller Farbpulver! Ach nein, es ist nur meine Hose!' },
  ],
  Ellwangen: [
    { voice: 'kassandra', text: 'Reisehinweis: Ab Ellwangen ging es damals kurz nach Süden. Bitte keine Sonnencreme einpacken.' },
    { voice: 'karla', text: 'Grüße nach Ellwangen! Damals war Adam nur auf der Durchreise. Der Süden rief.' },
  ],
  Elmshorn: [
    { voice: 'kassandra', text: 'Der Wetterbericht: In Elmshorn fliegt eine Kappe durch die Stadt. Bitte festhalten.' },
    { voice: 'william', text: 'Elmshorn! Das war ein Sturm! Holt die Preisschilder rein! Sofort!' },
    { voice: 'karla', text: 'Moin Elmshorn! Das bisschen Orkan damals. Bei euch heißt das doch Lüften.' },
  ],
  'Eltville am Rhein': [
    { voice: 'kassandra', text: 'Aus der Regie: In Eltville steht ein Alpaka im Bild. Es möchte Gage.' },
    { voice: 'weronika', text: 'Hallo, wir sind die Alpakas aus Eltville. Wann kommt unser Video? Wir haben Zeit.' },
  ],
  Enschede: [
    { voice: 'william', text: 'Die Gänse sind los! Die Gänse sind los! Alles raus aus Enschede!' },
    { voice: 'kassandra', text: 'Hinweis: In Enschede sitzen vier Gänse auf dem Brunnen. Sie waren zuerst da.' },
    { voice: 'karla', text: 'Hoi Enschede! Willkommen beim BrunnenTV. Die Gänse übernehmen heute die Moderation.', when: 'vorfolge' },
  ],
  Erfurt: [
    { voice: 'kassandra', text: 'Der Börsenbericht: Erfurt ist die reichste Stadt der Welt. Niemand möchte fünf Euro.' },
    { voice: 'karla', text: 'In Erfurt klemmte mal eine Klorolle an der Ladentür. Das war ein Geschenk von Adam.' },
    { voice: 'kevin', text: 'Tschüss, du Betrüger! So sagt man in Erfurt Auf Wiedersehen!' },
    { voice: 'william', text: 'Erfurt! Das Ringtennis habe ich nicht vergessen! Macht euch keine Sorgen!' },
    { voice: 'weronika', text: 'Unter uns: Die Leute in Erfurt sind alle Komparsen. Adam hat sie bestellt.' },
    { voice: 'kevin', text: 'Die Enten in Erfurt sitzen da wie aus Plastik! Ich sag denen jetzt Bescheid!' },
  ],
  Erkelenz: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: Bei Erkelenz wurde ein großes Loch entdeckt. Die Umleitung ist beschildert.' },
    { voice: 'karla', text: 'Grüße nach Erkelenz! Der Bagger ist sehr groß. Mini Adam ist sehr klein.' },
  ],
  Erlangen: [
    { voice: 'kassandra', text: 'Richtigstellung: In Erlangen sprach eine Kuh mit verstellter Stimme. Es war Adam.' },
    { voice: 'weronika', text: 'Psst. Das ist Autobahn-ASMR für Erlangen. Hört ihr das Rauschen? Das ist der Seitenwind.', when: 'ab' },
    { voice: 'karla', text: 'Grüße nach Erlangen! Bei euch fing das Streamen aus dem Auto an. Das habt ihr nun davon.' },
  ],
  Erlensee: [
    { voice: 'kassandra', text: 'Bekanntmachung: In Erlensee wurde das Navi an den Chat verliehen. Rückgabe nicht geplant.', anderswo: 'offen' },
    { voice: 'karla', text: 'Grüße nach Erlensee! An dieser Ladesäule fing der ganze Quatsch an. Danke dafür.' },
    { voice: 'weronika', text: 'Hier spricht die Ladesäule Erlensee. Ich war Zeugin. Der Chat hat zuerst gelenkt.' },
  ],
  Eschborn: [
    { voice: 'kassandra', text: 'Suchmeldung: In Eschborn wurde ein Mann mit Haaren gesucht. Die Farbe ist noch offen.' },
    { voice: 'kevin', text: 'Wer bin ich? Bin ich eine Ente? Nein! Bin ich Eschborn? Ja! Gewonnen!' },
  ],
  Essen: [
    { voice: 'kassandra', text: 'Aus der Regie: In Essen crasht jemand eine Schalte. Der Mann mit der Kamera war es.' },
    { voice: 'karla', text: 'Grüße nach Essen! Adams Mama gratuliert dem Zuschauer Nussstulle zum Geburtstag.' },
    { voice: 'william', text: 'Essen! Rauf auf die Bodenplatte! Richtig stampfen, dann kommt der Jingle!' },
    { voice: 'kevin', text: 'In Essen kauft Adam Popcorn, geht wieder raus und hat gar keinen Film gesehen!', anderswo: 'geladen' },
    { voice: 'weronika', text: 'In Essen steht ein Leerzeichen zu viel auf dem Schild. Adam hat es gesehen.' },
  ],
  'Èze': [
    { voice: 'kassandra', text: 'Liebe Fahrgäste in Èze: Im Zug nach Nizza bitte einen Sitzplatz für den Hasen freihalten.' },
    { voice: 'karla', text: 'Bonjour Èze! Adam hat eure Altstadt gesucht. Gefunden hat er Wohnungen mit Meerblick.' },
  ],
  Feldkirch: [
    { voice: 'kassandra', text: 'Werbepause: In Feldkirch läuft ein Mitleidskauf. Bitte mit Gewalt etwas aussuchen.' },
    { voice: 'karla', text: 'Servus Feldkirch! Ein Teelichthalter, bitte. Wir fördern nur die Wirtschaft.' },
  ],
  Feucht: [
    { voice: 'kassandra', text: 'Reisehinweis: Der Ort heißt Feucht. Bitte ein Handtuch bereithalten.' },
    { voice: 'weronika', text: 'Der Brunnen in Feucht leuchtet vierfach. Und nass ist er auch.', when: 'laeuft' },
    { voice: 'karla', text: 'Grüße nach Feucht! Euer Ort heißt so, wie der Brunnen aussieht.' },
  ],
  Flensburg: [
    { voice: 'kassandra', text: 'Amtliche Mitteilung: Flensburg grüßt alle Raser. Eure Punkte sind gut angekommen.' },
    { voice: 'karla', text: 'Hej Flensburg! Der Brunnen spricht Dänisch. Adam konnte das auch, ungefähr.' },
    { voice: 'weronika', text: 'Hier spricht der Neptun aus Flensburg. Ich war mal Dänisch. Jetzt bin ich nur noch nass.' },
  ],
  'Flörsheim am Main': [
    { voice: 'kassandra', text: 'Die Sportmeldung: In Flörsheim trat Adam gegen Azubis an. Die Berufsschule musste warten.' },
    { voice: 'william', text: 'Azubis aus Flörsheim, seid ihr bereit? Ich habe extra gefrühstückt!' },
  ],
  'Fort Worth': [
    { voice: 'kassandra', text: 'Kurze Durchsage: Bauer Horst wird in Fort Worth ausgerufen. Er kommt aus Texas.' },
    { voice: 'william', text: 'Howdy Fort Worth! Ich reite den Bullen! Ich reite den Bullen! Aua!' },
    { voice: 'karla', text: 'Howdy Fort Worth! Einen Salat, bitte. Nein, Spaß! Nur ein Foto mit dem Bullen.' },
  ],
  'Frankenmuth Township': [
    { voice: 'kassandra', text: 'Amtliche Mitteilung: Frankenmuth verlangt ein Datenschutzpapier. Auf Bayrisch, bitte.' },
    { voice: 'karla', text: 'Servus Frankenmuth! Oder Howdy? Das Dorf weiß es selbst nicht so genau.' },
  ],
  'Frankfurt (Oder)': [
    { voice: 'kassandra', text: 'Reisehinweis: Gemeint ist Frankfurt an der Oder. Der Flughafen ist im anderen Frankfurt.' },
    { voice: 'karla', text: 'Dzień dobry Frankfurt an der Oder! Die eine Straßenseite spricht schon Polnisch.' },
    { voice: 'weronika', text: 'Taxi zum Flughafen? Ab Frankfurt an der Oder wird das eine lange Fahrt.' },
  ],
  'Frankfurt am Main': [
    { voice: 'kassandra', text: 'Hier spricht das Finanzamt Frankfurt. Diese Ausgabe wird nicht anerkannt.' },
    { voice: 'karla', text: 'Grüße nach Frankfurt! Bitte einen Beleg für diese Durchsage. Danke, das Finanzamt.' },
    { voice: 'william', text: 'Frankfurt! Das ist unsere Skyline! Steht sogar im Logo!' },
    { voice: 'weronika', text: 'Unter uns: Adam wollte im Fellkostüm durch die Frankfurter Straßenbahn. Wäre keinem aufgefallen.' },
    { voice: 'kevin', text: 'Achtung, Schweinemesse in Frankfurt! Das Hotel ist ausgebucht! Oink!' },
  ],
  'Fränkisch-Crumbach': [
    { voice: 'kassandra', text: 'Veranstaltungstipp: Beim Muschelfest in Fränkisch-Crumbach beginnt die Schlange am Ortsschild.' },
    { voice: 'karla', text: 'In Fränkisch-Crumbach saß ein Teddy ganz allein. Adam hat ihn gerettet.' },
  ],
  'Fredericksburg (Texas)': [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Fredericksburg läuft ein Panzerschwein über die Hauptstraße.' },
    { voice: 'karla', text: 'Howdy Fredericksburg! Einmal Jägerschnitzel mit Cowboyhut. So geht Völkerverständigung.' },
    { voice: 'kevin', text: 'Die Seilrutsche in Texas war die längste! Und die schnellste! Adam hat geschrien, glaube ich!' },
  ],
  'Freiburg im Breisgau': [
    { voice: 'kassandra', text: 'Servicehinweis: Der Pizzaautomat in Freiburg ist satt. Bitte andere Automaten benutzen.' },
    { voice: 'karla', text: 'In Freiburg kaufte Adam eine Brosche in Comic Sans. Warum nur?' },
    { voice: 'william', text: 'Mülltonnenrennen bei Freiburg! Auf die Tonnen! Fertig! Los!' },
    { voice: 'weronika', text: 'In der teuersten Lootbox aus Freiburg war nur ein Ding. Sag es nicht weiter.' },
  ],
  Freising: [
    { voice: 'kassandra', text: 'Hier spricht Kassandra. Ich wurde im Hotel in Freising vergessen. Bitte holt mich ab.' },
    { voice: 'karla', text: 'Das Festival in Freising war erst am nächsten Tag. Adam war schon mal da.' },
  ],
  Friedrichsdorf: [
    { voice: 'kassandra', text: 'Zur Erinnerung: Friedrichsdorf war damals das Ziel der dritten Navi-Runde. Aussteigen gilt nicht.' },
    { voice: 'karla', text: 'Grüße nach Friedrichsdorf! Neun Stunden Navi, nur um euch zu sehen.' },
  ],
  Friedrichshafen: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Friedrichshafen brennt der Grill. Die Feuerwehr möchte eine Wurst.' },
    { voice: 'karla', text: 'Einen größeren Brunnen als Friedrichshafen hat keiner. Er heißt Bodensee.' },
  ],
  Friedrichstadt: [
    { voice: 'kassandra', text: 'Sicherheitshinweis: In Friedrichstadt steht Porzellan auf dem Markt. Mini Adam bitte tragen.' },
    { voice: 'karla', text: 'Moin Friedrichstadt! Der Brunnen spricht Plattdeutsch. Mini Adam nickt einfach.' },
  ],
  Fritzlar: [
    { voice: 'kassandra', text: 'Fundbüro: In Fritzlar wurde ein Fünfziger verloren. Der Finder behält ihn bestimmt.' },
    { voice: 'weronika', text: 'In Fritzlar kommt Goldwasser aus dem Brunnen. Sehr, sehr fein konzentriert.' },
    { voice: 'karla', text: 'Der edelste Brunnen steht in Fritzlar. Das war amtlich.' },
  ],
  Fulda: [
    { voice: 'kassandra', text: 'Rosenmontag in Fulda, und Adam dachte nur an eins: die Currywurst. Ach ja, die Currywurst.' },
    { voice: 'weronika', text: 'Der Kaugummiautomat in Fulda dreht sich gut. Es kommt nur nichts raus.' },
    { voice: 'kevin', text: 'Fulda hat einen Supermarkt ganz ohne Kasse! Und wo steht dann das Kaugummi?' },
    { voice: 'karla', text: 'Die Brunnenfigur in Fulda trägt einen großen Hut. Bei dem vielen Wasser sehr vernünftig.' },
  ],
  Fuldabrück: [
    { voice: 'karla', text: 'Vor dem Rathaus von Fuldabrück steht eine Gruppe am Brunnen. Die warten sicher auf BrunnenTV.', when: 'vorfolge' },
    { voice: 'kassandra', text: 'Zwischenstand: Fuldabrück war damals Ziel von Navi-Runde vier. Runde fünf durfte es besser machen.' },
  ],
  Funchal: [
    { voice: 'kassandra', text: 'Der Wetterbericht: In Funchal fährt der Schlitten ohne Schnee. Der Winterdienst hat frei.' },
    { voice: 'weronika', text: 'Das Taxi in Funchal hat keinen Taxameter. Aber ein ganz spezielles Preisgefühl.' },
    { voice: 'william', text: 'Korbschlitten in Funchal! Lenkrad gibt es keins, Anarchie dafür reichlich!', anderswo: 'rempler' },
  ],
  Geiselwind: [
    { voice: 'kassandra', text: 'Geiselwind sucht Erschrecker. Einzige Voraussetzung: ein bisschen bekloppt. Der Chat ist gemeint.' },
    { voice: 'kevin', text: 'Adam hat sich in Geiselwind fürs Erschrecken schminken lassen. Ich erschrecke ungeschminkt!' },
    { voice: 'karla', text: 'Im Geisterhaus von Geiselwind gibt es eine Kinderstunde. Danach wird wieder ordentlich geschrien.' },
  ],
  Gelbensande: [
    { voice: 'kassandra', text: 'Kurze Durchsage: Meister Pünktlich wird in Gelbensande erwartet. Und zwar seit Jahren.' },
    { voice: 'karla', text: 'In Gelbensande ist das Ortsschild grün. Streng genommen ist der Ort nur ein Verkehrshinweis.' },
    { voice: 'william', text: 'Gelbensande! Der Boden ist Lava! Und die Pommes liegen trotzdem drauf!' },
  ],
  Gelnhausen: [
    { voice: 'karla', text: 'Nächster Halt: Gelnhausen. Ausstieg in Fahrtrichtung Frosch.', when: 'unterwegs' },
    { voice: 'kassandra', text: 'Hinweis: Der Frosch am Brunnen von Gelnhausen ist kein Prinz. Bitte nicht nachprüfen.' },
    { voice: 'weronika', text: 'Wer aus gehobenem Hause kommt, kennt Gelnhausen nur vom Hörensagen. Aus dem Doppelstockwagen.' },
  ],
  Genf: [
    { voice: 'kassandra', text: 'Zur Kenntnisnahme: In Genf spricht kaum jemand Deutsch. Diese Durchsage ist also fast umsonst.' },
    { voice: 'karla', text: 'Adams Französisch aus Genf: La Baguette, la Croix, la Boulangerie. Mehr war nicht nötig.' },
    { voice: 'karla', text: 'Achtung an der Haltestelle in Genf: Heute fährt die Achtzehn bis nach Istanbul.' },
    { voice: 'william', text: 'Hundertvierzig Meter Wasserstrahl in Genf! BrunnenTV bittet alle, einen Schritt zurückzugehen!', when: 'laeuft' },
  ],
  Gera: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Fahrprüfung in Gera. Wer den Chat nach dem Weg fragt, ist durchgefallen.' },
    { voice: 'karla', text: 'Merkspruch der Fahrschule Gera: Spiegel, Blinker, Schulterblick. Und erst dann der Brunnen.' },
  ],
  Gersfeld: [
    { voice: 'kassandra', text: 'Der Wetterbericht: Bei Gersfeld bitte Konfetti, Bartstoppeln und Flugzeuge festhalten.' },
    { voice: 'william', text: 'Gersfeld! Auf der Wasserkuppe fliegt einfach alles! Nur das Modellflugzeug nicht!' },
    { voice: 'karla', text: 'In Gersfeld ist der Trog so voll, dass er überläuft. Das Moos hat ausdrücklich nichts dagegen.', when: 'laeuft' },
  ],
  Gifhorn: [
    { voice: 'weronika', text: 'Hier spricht das Finanzamt. Zum Glück hast du in Gifhorn für das Eis keinen Beleg bekommen.', adam: 'beleg' },
    { voice: 'kassandra', text: 'Richtigstellung: Diese Durchsage ist nicht von der Polizei Gifhorn. Das gab schon mal Ärger.' },
    { voice: 'karla', text: 'Meister Pünktlich ist auf dem Weg nach Gifhorn. Momentan versteckt er sich in einer Erdbeere.' },
    { voice: 'weronika', text: 'Hier spricht Meister Pünktlich. Ich bin falsch abgebogen, Braunschweig. Soll ich noch kommen?', adam: 'braunschweig' },
    { voice: 'kevin', text: 'Hat der Münzhubschrauber in Gifhorn überhaupt einen TÜV? Adam hat extra nachgeguckt!' },
  ],
  'Gmund am Tegernsee': [
    { voice: 'karla', text: 'Grüße nach Gmund am Tegernsee! Von dort kam mal ein ganzer Stream als Gruß. Hiermit zurück.' },
    { voice: 'kassandra', text: 'Amtliche Mitteilung: In Gmund bewacht der Florian den Brunnen. Der Brandschutz ist damit erledigt.' },
  ],
  Görlitz: [
    { voice: 'kassandra', text: 'Kulturtipp: In Görlitz sitzen sich die Brunnenfiguren die Beine krumm. Bitte würdigen.' },
    { voice: 'karla', text: 'In Görlitz ist die Grenze ganz nah. Ein großer Schritt ist schon eine Auslandsreise.' },
  ],
  Göteborg: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Göteborg gilt Tempo dreißig pro Tim. Bitte alle Tims im Auto zählen.', anderswo: 'geblitzt' },
    { voice: 'karla', text: 'Im Hundecafé von Göteborg sind die Tische extra flach. Die Leute reden nur mit den Hunden.' },
  ],
  Gräfenhainichen: [
    { voice: 'kassandra', text: 'Elisabeth, bitte in Gräfenhainichen die Musik leiser machen. Danke.' },
    { voice: 'karla', text: 'Beim Splash in Gräfenhainichen kam Adam überall durch. Er war schließlich die Kamera.' },
    { voice: 'kevin', text: 'In Gräfenhainichen sitzen die Figuren oben auf dem Brunnen! Ich darf so was nie!' },
  ],
  Graz: [
    { voice: 'kassandra', text: 'Bekanntmachung: In Graz ist die Mur zu laut. Beschwerden bitte nur auf Österreichisch.' },
    { voice: 'karla', text: 'In Graz sind alle freundlich. Auch mit einer Kamera direkt vor dem Gesicht.' },
    { voice: 'kevin', text: 'In Graz kommt die Wurst aus dem Automaten! Bei uns kommt da immer nur Kaugummi!' },
    { voice: 'weronika', text: 'Hier spricht ein Erdäpfelsalat aus Graz. In Deutschland heiße ich Kartoffelsalat.' },
  ],
  Greifswald: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Greifswald fährt der Poller auch hoch, wenn noch ein Auto darüber steht.' },
    { voice: 'weronika', text: 'Willkommen bei der Hotline Greifswald. Wir verstehen garantiert nur drei Anliegen.' },
    { voice: 'karla', text: 'Eine alte Durchsage aus Greifswald sagt: Adam ist eine kleine Biene. Wir fragen nicht nach.' },
    { voice: 'weronika', text: 'Hier spricht das Band vom Sperrwerk in Greifswald. War das jetzt knackig genug?' },
    { voice: 'kassandra', text: 'Greifswald. Diese Ansage ist nicht auf Dänisch.' },
  ],
  Grindelwald: [
    { voice: 'karla', text: 'In Grindelwald steht eine Trinksäule. Da tankt endlich mal die Crew und nicht das Auto.' },
    { voice: 'kassandra', text: 'Reisehinweis: Grindelwald liegt sehr hoch. Das Sprachstudio hat schon Druck auf den Ohren.' },
  ],
  Großarl: [
    { voice: 'kassandra', text: 'Flugsicherung: Luftraum über Großarl bitte frei halten. Adam hat dort schon mal gerappt.' },
    { voice: 'william', text: 'Großarl! Motor aus, Gleitschirm auf! So spart man Strom!' },
  ],
  Großpösna: [
    { voice: 'william', text: 'Party People in Großpösna! Das war die Ansage! Und jetzt nochmal in gut!' },
    { voice: 'karla', text: 'Das Wasserbecken in Großpösna ist sehr lang. Da passt ein ganzes Festival daneben.' },
    { voice: 'karla', text: 'In Großpösna hat Adam ein Eis zu früh probiert. Es war nur die Spitze des Eisbergs.' },
  ],
  Gründau: [
    { voice: 'kassandra', text: 'Verbrauchertipp: Auf dem Flohmarkt in Gründau gilt die Kundenkarte nicht. Adam hat gefragt.' },
    { voice: 'kevin', text: 'In Gründau gab es ein Rutschauto ohne TÜV! Meins hat auch keinen, fährt aber!', anderswo: 'rempler' },
    { voice: 'karla', text: 'Der Papagei vom Flohmarkt in Gründau ist verkauft. Er redet trotzdem weiter.' },
  ],
  Hagen: [
    { voice: 'karla', text: 'Im Intercity über Hagen sitzt vielleicht BontanaBack. Das hat Adam ganz diskret verraten.' },
    { voice: 'kassandra', text: 'Kulturtipp: In Hagen stehen die Brunnenfiguren unten. Oben war schon besetzt.' },
  ],
  Haidt: [
    { voice: 'kassandra', text: 'Zur Erinnerung: In Haidt endete einmal die Fahrt nach Hause. Zu Hause war das nicht.' },
    { voice: 'karla', text: 'In Haidt wird das Wasser noch von Hand gepumpt. Herr Schönnbrun krempelt die Ärmel hoch.' },
  ],
  Halhjem: [
    { voice: 'kassandra', text: 'Sicherheitshinweis: In Halhjem bitte vor dem Losfahren prüfen, ob die Fähre schon da ist.' },
    { voice: 'karla', text: 'Am Kai von Halhjem gibt es Wasser in großen Mengen. Und dahinter gleich noch viel mehr.' },
    { voice: 'kevin', text: 'Ein Autoalarm auf der Fähre bei Halhjem! Wem gehört der denn? Oh nein, uns!' },
  ],
  'Halle an der Saale': [
    { voice: 'karla', text: 'Grüße aus Halle an der Saale! Paramsamsam. Mehr stand damals nicht in der Nachricht.' },
    { voice: 'kassandra', text: 'Durchsage für Halle an der Saale: Der neue Praktikant heißt Adam. Bitte in die Werkstatt.' },
    { voice: 'weronika', text: 'Die Fontäne in Halle an der Saale steht in einer alten Lehmgrube. Saubere Leistung.' },
  ],
  Halsskov: [
    { voice: 'karla', text: 'Auf Dänisch heißt der Brunnen Springvand. Wir üben: Schönes Springvand, Halsskov!' },
    { voice: 'kassandra', text: 'Erdkunde: Skandinavien beginnt in Halsskov. Jedenfalls bei Adam.' },
  ],
  Hamburg: [
    { voice: 'kassandra', text: 'Hier spricht die Polizei Hamburg. Die Kollegen aus Gifhorn sind informiert.' },
    { voice: 'karla', text: 'Hallihallo, Hamburg! Ich wollte nur kurz sagen: Der Boden ist Lava.' },
    { voice: 'weronika', text: 'Psst. Die Alsterfontäne in Hamburg ist eine Idee aus Genf. Nicht weitersagen.' },
    { voice: 'kevin', text: 'In Hamburg durfte man Adam für zwanzig Cent fernsteuern! So viel Taschengeld hab ich noch!', anderswo: 'offen' },
    { voice: 'william', text: 'Hamburg! Fünf Euro, wenn du ein Boot aus Pappe baust und damit die Elbe überquerst!', adam: 'pappboot' },
    { voice: 'kevin', text: 'Hamburg! Zehn Lose, bitte! Aber kein Riesenferkel, das müssen wir sonst tragen!' },
  ],
  Hameln: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Hameln bitte nicht der Flöte folgen. Das Navi kennt den besseren Weg.' },
    { voice: 'karla', text: 'In Hameln steht ein Mann auf dem Brunnen und flötet. Seit Jahren. Er fällt nicht runter.' },
    { voice: 'kevin', text: 'Adam hat sich in Hameln ein echtes Schwert gekauft! Ich darf nur mit der Poolnudel!' },
  ],
  Hammersbach: [
    { voice: 'kassandra', text: 'Der Verkehrsbericht: In Hammersbach hat der Chat das Navi übernommen. Über neun Stunden lang.', anderswo: 'offen' },
    { voice: 'karla', text: 'Der Brunnen bei Hammersbach hat einen Zaun. Das wird an den vielen Fans liegen.' },
    { voice: 'kassandra', text: 'Hinweis für die Burg bei Hammersbach: Das Schild mit dem Wort Geschlossen meint geschlossen.' },
  ],
  Hanau: [
    { voice: 'kassandra', text: 'Sprachkurs: In Hanau heißt es Fasching. Wer Karneval sagt, bekommt Konfetti ins Hemd.' },
    { voice: 'william', text: 'Umfrage in Hanau! Was ist besser, Chips oder Blume? Blume! Blume! Die Blume führt!' },
    { voice: 'karla', text: 'In Hanau geht man im Bademantel aus dem Haus. Das heißt dort Fasching.' },
  ],
  Hannover: [
    { voice: 'william', text: 'Kiel fiel aus! Der Sturm hat Adam damals einfach in Hannover abgesetzt!' },
    { voice: 'kassandra', text: 'Hinweis: Der rote Strich in Hannover hört einfach auf. Bitte dort nicht warten.' },
    { voice: 'weronika', text: 'Wenn in Hannover einer mit Perücken wartet, ist das Elti. Das ist völlig normal.' },
    { voice: 'kevin', text: 'In Hannover kämpfen Roboter gegeneinander! Unser Staubsauger will jetzt auch!' },
  ],
  Haunetal: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Bei Haunetal bitte die Fenster schließen. Es ist noch Konfetti im Auto.' },
    { voice: 'karla', text: 'In Haunetal hat der Brunnen ein eigenes Haus. So gut wohnen die wenigsten.' },
  ],
  Haverslev: [
    { voice: 'kassandra', text: 'Erdkunde: Skandinavien endet in Haverslev. Geliehene Fähren bitte zurückgeben.' },
    { voice: 'karla', text: 'In Haverslev kommt das Wasser aus rund fünfzig Metern Tiefe. Das ist ein Brunnen mit Tiefgang.' },
  ],
  Heide: [
    { voice: 'weronika', text: 'IceDrache, bitte im Sprachstudio bleiben. In Heide sucht Sankt Georg den Drachen.' },
    { voice: 'kassandra', text: 'Bekanntmachung: In Heide gilt der Marktfrieden. Schwerter bitte im Kofferraum lassen.' },
    { voice: 'karla', text: 'Adam hat in Heide einmal seine Kindheit besucht. Sie war noch da.' },
  ],
  Heidelberg: [
    { voice: 'kassandra', text: 'Richtigstellung: Der Königstuhl in Heidelberg ist ein Berg. König Knolli, bitte aufstehen.' },
    { voice: 'karla', text: 'In Heidelberg steht Herkules auf dem Brunnen. Stark ist er, aber einen Gimbal hat er nicht.' },
  ],
  Helgoland: [
    { voice: 'kassandra', text: 'Verbrauchertipp: Die Helgoland-Karte ist kein Zahlungsmittel. Auch nicht in Zürich.' },
    { voice: 'kevin', text: 'Auf Helgoland liegen die Robben den ganzen Tag nur rum! Ich krieg dafür immer Ärger!' },
    { voice: 'weronika', text: 'Der Brunnen auf Helgoland hat eine große Klappe. Herr Schönnbrun ist beeindruckt.' },
  ],
  Hellesylt: [
    { voice: 'kassandra', text: 'Bekanntmachung: Der Wasserhahn in Hellesylt ist nur für Gäste. BrunnenTV braucht ein Zelt.' },
    { voice: 'karla', text: 'Von Hellesylt nach Bergen hat Adam fast elf Stunden gebraucht. Bitte vorher aufs Klo.' },
    { voice: 'william', text: 'Jetzt exklusiv: Der Reisebus! Achtzig renitente Rentner und ein Wasserfall bei Hellesylt!' },
  ],
  Helsinki: [
    { voice: 'karla', text: 'Die Brunnenfigur in Helsinki bekommt jeden Mai eine Studentenmütze. Ganz ohne Prüfung.' },
    { voice: 'kassandra', text: 'Fundbüro: In Helsinki wurde eine Jacke vermisst. Sie hängt im anderen Hotel.' },
    { voice: 'kevin', text: 'In Helsinki ging die Weihnachtstour los! Mein Wunschzettel ist schon eingepackt!' },
  ],
  Hemmoor: [
    { voice: 'kassandra', text: 'Zur Kenntnisnahme: In Hemmoor schwebt die Fähre. Das ist so gewollt.' },
    { voice: 'karla', text: 'In Hemmoor heißt der Brunnen Steinbett. Das Frühstück ist leider nicht dabei.' },
  ],
  Hennigsdorf: [
    { voice: 'kassandra', text: 'Kulturtipp: In Hennigsdorf trat Adam als Eva Wolke auf. Genau einen Abend, dann nie wieder.' },
    { voice: 'karla', text: 'Und nun die kürzeste Folge BrunnenTV aus Hennigsdorf: Nix drauf. Danke fürs Zuschauen.' },
  ],
  Herford: [
    { voice: 'kassandra', text: 'Eilmeldung: In Herford sitzt ein Brunnen im Kaufhaus fest. Bitte Ruhe bewahren.' },
    { voice: 'karla', text: 'Ein Ritter hält in Herford seit Jahrhunderten sein Schild hoch. So geht Dauerwerbung.' },
  ],
  Hermeskeil: [
    { voice: 'william', text: 'Hermeskeil! Alle an die Schläuche! BrunnenTV braucht Wasser!' },
    { voice: 'karla', text: 'Der Brunnen in Hermeskeil heißt Perdsbor. Das Sprachstudio übt noch.' },
  ],
  Hilpoltstein: [
    { voice: 'karla', text: 'Der Brunnen in Hilpoltstein bekommt zu Ostern eine Krone. König Knolli weiß Bescheid.' },
    { voice: 'kassandra', text: 'Zur Erinnerung: In Hilpoltstein endete der erste Autostream an der Ladesäule. Das blieb so.', anderswo: 'akku' },
  ],
  Hirtshals: [
    { voice: 'kassandra', text: 'Amtliche Mitteilung: In Hirtshals wurde über den Springbrunnen beraten. Herr Schönnbrun sagt Ja.' },
    { voice: 'karla', text: 'Ab Hirtshals ging die Skandinavien-Tour nur noch nach Hause. Das Auto kannte den Weg.' },
  ],
  Hodenhagen: [
    { voice: 'weronika', text: 'Hier spricht der Hodenkobold. Ich möchte bitte in Hodenhagen aussteigen.' },
    { voice: 'kevin', text: 'In Hodenhagen gibt es Löwen und Giraffen! Und alle lachen nur über den Namen!' },
    { voice: 'kassandra', text: 'Richtigstellung: Hodenhagen ist ein echter Ort. Der Chat darf sich wieder beruhigen.' },
  ],
  'Horn-Bad Meinberg': [
    { voice: 'kassandra', text: 'Achtung, Achtung. Auf der Landstraße ab Horn-Bad Meinberg gilt Spendeneskalation.' },
    { voice: 'karla', text: 'Das Brunnenhaus in Horn-Bad Meinberg hatte acht Ecken. Herr Schönnbrun hat nachgezählt.' },
  ],
  Houston: [
    { voice: 'kassandra', text: 'Houston, wir haben ein Problem. Der Chat hat das Navi.' },
    { voice: 'karla', text: 'In Houston stehen Selfie-Sticks auf der Verbotsliste, gleich neben den Waffen.' },
    { voice: 'william', text: 'Houston! Drei! Zwei! Eins! Schöner Brunnen!' },
  ],
  Idstein: [
    { voice: 'kassandra', text: 'Programmhinweis: Bei Idstein begann der Stream schon vor dem Stream. Das war Absicht.' },
    { voice: 'karla', text: 'Der Brunnen in Idstein ist aus Beton. Schön ist er trotzdem, sagt Herr Schönnbrun.' },
  ],
  Illertissen: [
    { voice: 'kassandra', text: 'Programmhinweis: Der kurze Stream nach Illertissen dauert über zwei Stunden.' },
    { voice: 'karla', text: 'Auf dem Brunnen in Illertissen sitzt eine Kugel. Rausdrehen kann man sie leider nicht.' },
  ],
  Inglewood: [
    { voice: 'kassandra', text: 'Bekanntmachung: In Inglewood steht die Säule der Gerechtigkeit. Trolle bitte dort melden.' },
    { voice: 'karla', text: 'In Inglewood ging Adam zum deutschen Discounter. Heimweh ist eben Heimweh.' },
  ],
  Ingolstadt: [
    { voice: 'karla', text: 'Bitte helfen Sie mir. Ich brauche Batterien. Schöne Grüße aus Ingolstadt.' },
    { voice: 'kassandra', text: 'Hier spricht Kassandra. Seit Ingolstadt wünsche ich mir einen SkylineTV-Hut. Ich warte.' },
    { voice: 'william', text: 'Palim, palim! Eine Flasche Pommes, bitte! Mit Grüßen aus Ingolstadt!', adam: 'pommes' },
    { voice: 'weronika', text: 'Hier spricht das Taxi aus Ingolstadt. Ich wollte euch doch nur irgendwo hinfahren.' },
  ],
  Innsbruck: [
    { voice: 'kassandra', text: 'Der Börsenbericht: In Innsbruck kosten drei Fischbrötchen achtzehn Euro. Der Chat ruft Wucher.' },
    { voice: 'karla', text: 'Innsbruck in Zahlen: zehn Streams, zwei Hotels, eine Schokokugel.' },
    { voice: 'kevin', text: 'In Innsbruck hat Adam eine Schokokugel geschenkt bekommen! Ich nehme auch zwei!' },
  ],
  Ismaning: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Ismaning fahren Autos von allein. Bei uns lenkt der Chat.' },
    { voice: 'karla', text: 'Der Schlossparkbrunnen in Ismaning läuft wieder. Er hatte nur eine sehr lange Werbepause.', when: 'laeuft' },
  ],
  Jakobsbad: [
    { voice: 'william', text: 'Jakobsbad! Sommerrodelbahn! Eine Hand am Hebel! Die andere filmt!' },
    { voice: 'karla', text: 'Der Jakobsbrunnen liegt auf über tausendfünfhundert Metern. Herr Schönnbrun ist noch unterwegs.', when: 'vorfolge' },
    { voice: 'karla', text: 'An der Rodelbahn in Jakobsbad ist Rauchen verboten. Beim Rodeln ist dafür eh keine Zeit.' },
  ],
  'Jämsän seutukunta': [
    { voice: 'kassandra', text: 'Kurze Durchsage: Mini Adam möchte in der Skischule von Jämsä abgeholt werden.', when: 'winter' },
    { voice: 'karla', text: 'In Jämsä hat Adam Skifahren gelernt. Am besten lief das Abholen.', anderswo: 'schnee' },
    { voice: 'kevin', text: 'Kann man in Jämsä mit dem Skilift auch wieder runterfahren? Ich frage für Adam!' },
  ],
  Jerewan: [
    { voice: 'william', text: 'Jerewan! Die Fontänen singen! Lauter als das ganze Sprachstudio!', when: 'laeuft' },
    { voice: 'weronika', text: 'In Jerewan guckt ein Kopf aus dem Brunnen. Er wollte wohl nur kurz baden.' },
    { voice: 'karla', text: 'Im Flieger nach Jerewan klatscht vorne keiner. Das Sprachstudio klatscht einfach mit.' },
  ],
  Jettingen: [
    { voice: 'kassandra', text: 'Zur Erinnerung: Jettingen-Scheppach war einmal eine kurze Fahrt. Das kommt selten vor.' },
    { voice: 'karla', text: 'Der Brunnen in Jettingen-Scheppach ist klein und rund. Fast wie aus dem Kaugummiautomaten.' },
  ],
  Jüchen: [
    { voice: 'karla', text: 'In Jüchen gibt es einen Platz, der heißt Brunnenplatz. So einfach kann Stadtplanung sein.' },
    { voice: 'kassandra', text: 'Richtigstellung: Das große Loch bei Jüchen ist ein Tagebau und kein leerer Brunnen.' },
  ],
  'Kajaanin seutukunta': [
    { voice: 'william', text: 'Bärenalarm! Bärenalarm! Ach nein! Das ist nur die Soundbox vom Chat!' },
    { voice: 'kassandra', text: 'Entwarnung: In Finnland gab es Bärenalarm. Der Bär saß im Chat.' },
  ],
  Kappeln: [
    { voice: 'kassandra', text: 'Fahrplanauskunft: In Kappeln fährt die Dampfbahn. Kohle bitte schaufeln, nicht spenden.' },
    { voice: 'kevin', text: 'Auf dem Brunnen in Kappeln sind lauter Fische! Und keiner muss ins Brötchen!' },
  ],
  Kapstadt: [
    { voice: 'kassandra', text: 'Bekanntmachung: Kapstadt spart Wasser. Bitte duschen Sie nur noch mit Eimer.' },
    { voice: 'william', text: 'Kapstadt? Alles Greenscreen! Und Adam läuft auf dem Laufband!' },
    { voice: 'karla', text: 'Grüße nach Kapstadt. Ihr Goldkabel ist leider durchgeschmort. Es war der Sonne nicht gewachsen.' },
  ],
  Karlsruhe: [
    { voice: 'kevin', text: 'Karlsruhe hat ganz viele kleine Brunnen! Und die werden jetzt alle geknutscht!' },
    { voice: 'william', text: 'Oh, mein Bus! Karlsruhe hat einen Bus-Brunnen! Oh, mein Bus!' },
    { voice: 'kassandra', text: 'Hinweis: Karlsruhe wartet auf Meister Pünktlich. Bitte bringen Sie einen Stuhl mit.' },
  ],
  Kassel: [
    { voice: 'kassandra', text: 'Suchmeldung: In Kassel wird dringend ein Staubsauger gesucht. Es geht um Konfetti.' },
    { voice: 'william', text: 'In Kassel kam das Wasser damals aus dem Fisch! Guck doch! Aus dem Fisch!' },
    { voice: 'karla', text: 'Grüße nach Kassel. Einmal kleine Pommes mit Ketchup, und bitte keine Rückfragen.' },
    { voice: 'weronika', text: 'Kassel ist Elsas Revier. Bitte alle Plüschmänner gut festhalten.' },
  ],
  Katowice: [
    { voice: 'karla', text: 'In Katowice war im Februar noch Weihnachtsmarkt. So geht Vorfreude.' },
    { voice: 'kevin', text: 'In Katowice gab es ein riesiges Zockerturnier! Mama, ich brauche einen neuen Controller!' },
  ],
  Kehrig: [
    { voice: 'kassandra', text: 'Flugsicherung: Kehrig meldet eine Drohne am Himmel. Sie ist nur geliehen.' },
    { voice: 'karla', text: 'Von Kehrig aus haben wir Trier leider nie erreicht. Trier hat es verkraftet.' },
  ],
  'Key West': [
    { voice: 'kassandra', text: 'Hinweis: In Key West gehört der Brunnen den Katzen. Bitte hinten anstellen.' },
    { voice: 'karla', text: 'Liebe Gäste nach Key West: links Wasser, rechts Wasser. Verfahren ist praktisch unmöglich.' },
  ],
  Kiel: [
    { voice: 'kassandra', text: 'Fahrplanauskunft: Der Bus in Kiel kommt gleich. Diese Durchsage läuft seit drei Stunden.' },
    { voice: 'kevin', text: 'Filmerei! Filmerei! Filmerei! So ruft man in Kiel, wenn eine Kamera kommt!' },
    { voice: 'william', text: 'Bus kommt! Abbruch, Abbruch! Ach nein, falscher Alarm. Moin, Kiel!' },
    { voice: 'karla', text: 'Hallo Kiel! Einmal Waffel in den Crêpe rein, bitte. Zum Hieressen.' },
    { voice: 'weronika', text: 'Fremdsprachenkunde aus Kiel. Das Gegenteil von Destroyer ist ein Streuwagen.', anderswo: 'schnee' },
  ],
  Kirchheim: [
    { voice: 'kassandra', text: 'Hinweis: Der Brunnen in Kirchheim hat eine Lüftung. Bitte nicht davor parken.' },
    { voice: 'karla', text: 'Verkehrsmeldung: Landstraße bei Kirchheim. Bitte Spenden gut festhalten, es droht Eskalation.' },
  ],
  Kissimmee: [
    { voice: 'karla', text: 'Von Kissimmee bitte nichts erwarten. Dann wird die Enttäuschung schön klein.' },
    { voice: 'kevin', text: 'Kissimmee klingt wie küss mich! Iiih! Wer denkt sich so was aus?' },
  ],
  Kleve: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Kleve kommt eine Draisine. Ausweichen kann sie leider nicht.' },
    { voice: 'karla', text: 'Auf der Draisine in Kleve war das Navi arbeitslos. Es hat den Tag genossen.' },
  ],
  Koblenz: [
    { voice: 'kassandra', text: 'Liebe Fahrgäste: Linie eins nach Koblenz fällt heute aus. Grund: technische Probleme.' },
    { voice: 'kevin', text: 'Arthur ist ein Papagei. Punkt. Arthur ist ein Papagei. Punkt. Grüße nach Koblenz!' },
    { voice: 'william', text: 'Die Seilbahn in Koblenz hat zwei Loopings und eine Schraube! Festhalten!' },
    { voice: 'weronika', text: 'Hier spricht die Einsatzleitung Koblenz. Wir sind aufgeflogen. Ich muss weg.' },
  ],
  Köckern: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: Köckern hat zwei Wasserhähne. Bitte nur einen pro Fahrtrichtung.' },
    { voice: 'karla', text: 'Die Bären bei Köckern wissen Bescheid. Bitte keinen Honig im Auto lassen.' },
  ],
  Köln: [
    { voice: 'kassandra', text: 'Fundbüro: In Köln wurde ein Sprachstudio im Taxi liegen gelassen. Bitte melden.' },
    { voice: 'karla', text: 'In Köln wird eine Stilberatung gesucht. Für ein pinkes Tutu mit Flamingomütze.' },
    { voice: 'william', text: 'Spielshow in Köln! Adam, die Bestie, gewinnt gegen Walte! Vierundvierzig zu zweiundzwanzig!' },
    { voice: 'kevin', text: 'In Köln darf man Krawatten abschneiden! Papa, gib mir mal deine Krawatte!' },
    { voice: 'weronika', text: 'Psst. In Köln liegen Erbsen auf der Treppe. Die Heinzelmännchen sind schon ausgerutscht.' },
    { voice: 'karla', text: 'Scarbex, bitte ganz schnell in die Messehalle nach Köln kommen. Nein, das war nur ein Spaß.' },
  ],
  Königsbrunn: [
    { voice: 'kassandra', text: 'Servicehinweis: In Königsbrunn ist der Pfandautomat voll. Bitte Flaschen festhalten.' },
    { voice: 'karla', text: 'Einmal Storno, bitte. In Königsbrunn saß Adam an der Kasse. Es hat ein bisschen gedauert.' },
    { voice: 'kevin', text: 'Die Kasse in Königsbrunn piept immer doppelt! Das ist wegen dem Pfand!' },
  ],
  'Königstein im Taunus': [
    { voice: 'kassandra', text: 'Reisehinweis: Königstein bitte nur kontaktlos besuchen. Kartenzahlung ist erwünscht.' },
    { voice: 'karla', text: 'Grüße nach Königstein im Taunus. Ganz kontaktlos. Wir winken nur aus dem Auto.' },
  ],
  Konstanz: [
    { voice: 'kassandra', text: 'Zur Kenntnisnahme: Das Wort Sprachstudio stammt aus Konstanz. Ich trage es mit Würde.' },
    { voice: 'kevin', text: 'Hallo Konstanz! Spricht man das so aus? Ich bin noch im Lernprozess!' },
    { voice: 'william', text: 'Komm her, du Haufen! Ich liebe Haufen! Grüße nach Konstanz!' },
    { voice: 'karla', text: 'Hallo Konstanz! Wo sind eigentlich die Gleise für die Schiffe? Wir fragen für Adam.' },
    { voice: 'karla', text: 'Hallo Konstanz! Die große Statue am Hafen dreht sich. Adam merkte es nach zwanzig Minuten.' },
  ],
  Kopenhagen: [
    { voice: 'kassandra', text: 'Eilmeldung: In Kopenhagen ist eine Tüte gerissen. Betroffen ist eine neue Hose.' },
    { voice: 'karla', text: 'Hallo Kopenhagen! Moment, hat da gerade jemand Deutsch gesprochen?' },
    { voice: 'william', text: 'Der Brunnen in Kopenhagen hat vier Ochsenstärken! Vier! Und kein Kabel!' },
  ],
  'Stor-Elvdal': [
    { voice: 'kassandra', text: 'Achtung, Achtung. Stor-Elvdal. Bitte nicht unter dem Elch stehen. Er könnte austreten.' },
    { voice: 'william', text: 'Schneeballschlacht! Schneeballschlacht! Oh nein, die Technik! Entschuldigung, Technik!', when: 'schnee' },
    { voice: 'karla', text: 'Hei Stor-Elvdal! Euer Elch ist riesig. Man merkt erst da, wie klein man ist.' },
  ],
  Krakau: [
    { voice: 'kassandra', text: 'Verbrauchertipp für Krakau: bei Kutschfahrten erst die Nullen zählen, dann einsteigen.' },
    { voice: 'karla', text: 'Grüße nach Krakau. Das wird nur ein kleiner Bonusstream ohne große Zusatzkosten.' },
    { voice: 'kevin', text: 'Eine Kutsche hat zwei PS! In Krakau kosten die mehr als ein ganzer Tank!' },
  ],
  Kranenburg: [
    { voice: 'william', text: 'Strampeln, Kranenburg! Strampeln! Die Draisine fährt nicht von alleine!' },
    { voice: 'kassandra', text: 'Achtung, Achtung. Der Brunnen in Kranenburg trägt sechs Hörner. Bitte nicht reizen.' },
  ],
  Krausnick: [
    { voice: 'karla', text: 'Grüße in die Tropen nach Krausnick. Handys bitte nur mit Schwimmflügeln.' },
    { voice: 'kevin', text: 'In Krausnick hat Adam unter Wasser gestreamt! Blub, blub, blub!' },
  ],
  Kreuzlingen: [
    { voice: 'karla', text: 'Hallo aus der Schweiz! Hallo aus Deutschland! Kreuzlingen, da lief doch was verkehrt.' },
    { voice: 'kassandra', text: 'Amtliche Mitteilung: Grenzhüpfen in Kreuzlingen bitte nur einbeinig und mit Anmeldung.' },
    { voice: 'kevin', text: 'Ich bin schon in Kreuzlingen! Aber mein Arm ist noch in Konstanz! Das zählt!' },
    { voice: 'weronika', text: 'Hier spricht eine Schaukel aus Kreuzlingen. Ich brauche einen Hektar Platz.' },
  ],
  Kuopio: [
    { voice: 'kassandra', text: 'Sicherheitshinweis: Finnische Häuser haben angeblich Elch-Warnsirenen. Kuopio, bitte prüfen.' },
    { voice: 'kevin', text: 'Eine Warnsirene für Elche? Vor einem Elch hab ich doch keine Angst! Grüße nach Kuopio!' },
    { voice: 'karla', text: 'Hallo Kuopio! Heute bringen euch die Weihnachtselfen durch den Tag.', when: 'advent' },
  ],
  Laboe: [
    { voice: 'kassandra', text: 'Fundbüro: In Laboe liegt ein Strafzettel. Jemand hat darauf gewettet und gewonnen.', anderswo: 'geblitzt' },
    { voice: 'william', text: 'Dreihunderteinundvierzig Stufen in Laboe! Und ich bin erst bei der zwölften!' },
    { voice: 'karla', text: 'In Laboe kostet das Fischbrötchen zwei Euro zwanzig. Die Bude hat leider zu.' },
  ],
  Lahnau: [
    { voice: 'kassandra', text: 'Kurze Durchsage: In Lahnau wird ein Kameramann ins Bett gebracht. Bitte leise tippen.', anderswo: 'spaet' },
    { voice: 'weronika', text: 'Psst. In Lahnau lag ein goldener Pferdekopf im Brunnen. Mehr sage ich nicht.' },
  ],
  Lahnstein: [
    { voice: 'kassandra', text: 'Werbepause: Parkhauszimmer in Lahnstein kosten nur fünfzig Euro. Mit Cashback.' },
    { voice: 'kevin', text: 'Kameramann in Lahnstein, stell mal scharf! Ja, kann ich machen! Und dann macht er nichts!' },
  ],
  'Lahden seutukunta': [
    { voice: 'karla', text: 'Die Wasserorgel in Lahti hat sechshundert Düsen. Bitte nicht alle zuhalten.' },
    { voice: 'kassandra', text: 'Programmhinweis: In Lahti spielt der Brunnen Musik. Er nimmt leider keine Wünsche an.' },
  ],
  'Lake Buena Vista': [
    { voice: 'karla', text: 'Grüße nach Lake Buena Vista. Axel, der Plüsch-Axolotl, trägt jetzt Strandmode.' },
    { voice: 'kevin', text: 'In Lake Buena Vista brüllt beim Essen ein Dino! Ich brülle zurück!' },
    { voice: 'kevin', text: 'Der Axolotl aus Lake Buena Vista hat zweihundertdreißig Namen! Und wie heißt er? Axel!' },
  ],
  Lampertheim: [
    { voice: 'kassandra', text: 'Fundbüro: Der Ring aus dem Maisbad in Lampertheim ist wieder da. Der Mais nicht.' },
    { voice: 'weronika', text: 'In Lampertheim geht der Werwolf um. Ich war es nicht. Ehrlich.' },
  ],
  'Landsberg am Lech': [
    { voice: 'karla', text: 'Grüße nach Landsberg am Lech. Dort endete Tag eins der Europa-Tour. Europa ist eben groß.' },
    { voice: 'kassandra', text: 'Kulturtipp: In Landsberg am Lech ist die Schale älter als die Figur. Nicht petzen.' },
  ],
  Landshut: [
    { voice: 'william', text: 'Landshut! Zehnmal in die Luft springen und holgermäßig rufen! Was das heißt? Keine Ahnung!' },
    { voice: 'karla', text: 'Geschenke soll man weiterschenken. Eine leere Kiste ist unterwegs nach Landshut.' },
    { voice: 'kassandra', text: 'Entwarnung: In Landshut wurde ein Fakeböller gefunden. Er war sehr leise.' },
  ],
  Langen: [
    { voice: 'karla', text: 'Langen an alle Flugzeuge: Das Auto dort unten ist nur Mini Adam. Er hebt nicht ab.' },
    { voice: 'kassandra', text: 'Hier spricht nicht die Flugsicherung in Langen. Bitte trotzdem nicht landen.' },
  ],
  Langgöns: [
    { voice: 'kassandra', text: 'Verbrauchertipp: Pizza gibt es in Langgöns nur gegen Freestyle-Rap. Der Chat will es so.' },
    { voice: 'karla', text: 'In Langgöns bitte einmal kräftig pumpen. Sonst kommt aus dem Brunnen nichts.' },
  ],
  Lappland: [
    { voice: 'kevin', text: 'Adam hat den Weihnachtsmann getroffen! In Lappland! Und die Hotelkarte war aus echtem Holz!' },
    { voice: 'kassandra', text: 'Der Wetterbericht: In Lappland waren es beim Feuermachen minus zwanzig Grad. Bitte Socken an.', anderswo: 'schnee' },
  ],
  Lauterbrunnen: [
    { voice: 'william', text: 'Spiel stopp! Spiel stopp! Lauterbrunnen! Lauter Brunnen! Wo soll ich anfangen?' },
    { voice: 'kassandra', text: 'Richtigstellung: Lauterbrunnen ist ein Ortsname und kein Versprechen. Bitte nicht klagen.' },
  ],
  Leipzig: [
    { voice: 'william', text: 'Hausbürsten! Gartenbürsten! Freizeitbürsten! Leipzig, alles muss gebürstet werden!' },
    { voice: 'karla', text: 'Der Whirlpool in Leipzig kostet achttausend Euro. Warmes Wasser kostet extra.' },
    { voice: 'weronika', text: 'Psst, Leipzig. Adams Zweitkanal heißt Käsefan Dreitausend. Hat er jedenfalls behauptet.' },
    { voice: 'kassandra', text: 'Zur Erinnerung: Für Leipzig hat Adam fünfzehn SIM-Karten gebraucht. Alle Tarife grüßen.', anderswo: 'land' },
  ],
  Leuna: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Mini Adam möchte in Leuna aus dem Bällebad abgeholt werden.' },
    { voice: 'kevin', text: 'Fünf Tage Bällebad in Leuna! Ich glaube, da ist immer noch einer drin!' },
  ],
  Lissabon: [
    { voice: 'kassandra', text: 'Kulturtipp: Die Brunnen in Lissabon stammen aus Frankreich. Bitte mit Bonjour grüßen.' },
    { voice: 'karla', text: 'Grüße nach Lissabon. Drei Weihnachtsmärkte in drei Tagen, und ihr wart der erste.' },
    { voice: 'kassandra', text: 'Reisehinweis für Lissabon: Unter fünfundzwanzig Grad dürfen Sie im Hotelzimmer den Stream schauen.' },
  ],
  Liverpool: [
    { voice: 'william', text: 'Wir sind in Liverpool! Liverpool! Liverpool! Liverpool!', when: 'drin' },
    { voice: 'karla', text: 'Falls in Liverpool jemand nach Adams Namen fragt: Er heißt dort König Knolli.' },
    { voice: 'kassandra', text: 'Die Sportmeldung: In Liverpool wird Fußball gespielt. Mini Adam sucht den Brunnen.', when: 'vorfolge' },
  ],
  London: [
    { voice: 'kassandra', text: 'Walte, bitte an Kasse zwei. Ich wiederhole. Walte, Kasse zwei. Grüße aus London.' },
    { voice: 'weronika', text: 'Hier spricht die Polizei Gifhorn, heute in London. Meiden Sie bitte den überdachten Parkplatz.' },
    { voice: 'karla', text: 'In London lief die erste Durchsage aus einem Rucksack. Seitdem bin ich nicht zu bremsen.' },
    { voice: 'kevin', text: 'Der Guide ist weg! In London ist einfach der Guide weg! Und die Box auch!' },
  ],
  Lörrach: [
    { voice: 'karla', text: 'Grüße nach Lörrach! Beim letzten Mal ging es gleich weiter in die Schweiz. Es lag nicht an euch.' },
    { voice: 'kassandra', text: 'Reisehinweis für Lörrach: Letzte Gelegenheit für deutsche Brunnen. Dahinter ist Schweiz.' },
  ],
  'Los Angeles': [
    { voice: 'william', text: 'Los Angeles! Das ist FountainTV! Die englische Version von BrunnenTV! Schöner Brunnen!' },
    { voice: 'karla', text: 'In Los Angeles macht der Brunnen eine Show. So wie Adam für seine Nachbarn.' },
    { voice: 'kassandra', text: 'Reisehinweis: Das Alpendorf in Los Angeles ist sehr deutsch. Filmen ist also verboten.' },
  ],
  Lübeck: [
    { voice: 'kassandra', text: 'Information zum Zug nach Lübeck. Zutritt heute nur für Fahrgäste mit Unterhose.' },
    { voice: 'william', text: 'Achtung, das ist ein Überfall! Alles Marzipan in Lübeck auf den Tisch!' },
    { voice: 'karla', text: 'Bitte in Lübeck keine Tauben küssen. Die stehen unter Naturschutz.' },
    { voice: 'kevin', text: 'In Lübeck lagen Beeren auf dem Boden! Das waren Bodenbeeren! Wie Bodenpommes!' },
  ],
  Ludwigsburg: [
    { voice: 'kassandra', text: 'Bekanntmachung: In Ludwigsburg heißt jemand im Chat ab sofort Kaninchen. Steht im Kleingedruckten.' },
    { voice: 'karla', text: 'Beim Körperscan in Ludwigsburg fragte Adam: Drehen oder einfach nur blöd gucken?' },
    { voice: 'weronika', text: 'Unter uns, Ludwigsburg: Adam hatte das Kleingedruckte schon gelesen. Hat er jedenfalls behauptet.' },
  ],
  Ludwigshafen: [
    { voice: 'karla', text: 'Hallo Ludwigshafen! Diesmal seid wirklich ihr gemeint. Nicht Ludwigsburg.' },
    { voice: 'kassandra', text: 'Richtigstellung: Ludwigshafen ist nicht Ludwigsburg. Das Riesensparschwein steht woanders.' },
  ],
  Lügde: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Lügde. Das ist kein Dorffest. Bitte auf rollende Räder achten.' },
    { voice: 'karla', text: 'In Lügde dachte Adam, da ist ein Dorffest. Und woher kommen die ganzen Leute?' },
    { voice: 'kassandra', text: 'Verwechslungsgefahr in Lügde: Ein gewisser Wadam Olke sieht Adam sehr ähnlich.' },
  ],
  Lüneburg: [
    { voice: 'kassandra', text: 'Liebe Rezeption in Lüneburg. Das war alles nur ein satirisches Stilmittel.' },
    { voice: 'weronika', text: 'Anruf aus Lüneburg. Die Rezeption fragt, ob die beiden Herren auch übernachten.' },
    { voice: 'kevin', text: 'Lünebox, Lünegas, Lünemühle! In Lüneburg heißt alles Lüne! Ich heiße jetzt Lünekevin!' },
  ],
  Lutterberg: [
    { voice: 'karla', text: 'Grüße nach Lutterberg! Kleiner Ort, großer Stream. Bis Hamburg hat er gereicht.' },
    { voice: 'kassandra', text: 'Reisehinweis für Lutterberg: Wer einsteigt, landet in Hamburg. So war es beim letzten Mal.' },
  ],
  Luxemburg: [
    { voice: 'karla', text: 'Adam konnte Luxemburgisch. Ungefähr eine halbe Minute lang.' },
    { voice: 'kassandra', text: 'Aushang in Luxemburg: Zur Technoparade haben nur Elefanten Zutritt.' },
  ],
  Magdeburg: [
    { voice: 'weronika', text: 'Hier spricht die Lautsprecherbox aus Magdeburg. Aua, aua, aua. Mir geht es gut.' },
    { voice: 'weronika', text: 'Hier spricht Meister Pünktlich. Ich bin in Magdeburg im Löwengehege. Könntet ihr mich abholen?', adam: 'loewen' },
    { voice: 'karla', text: 'Hallo Magdeburg! Singt mal bitte euer Lied. Fünf Leute würden schon reichen.' },
    { voice: 'william', text: 'Adam hat in Magdeburg gesagt, er hat Fuchsohren! Ich schreie trotzdem! Zur Sicherheit!' },
  ],
  Mailand: [
    { voice: 'kassandra', text: 'Moment, Mailand. Ich habe noch Zahlen: Dreitausendfünfhundert Skulpturen stehen im Dom.' },
    { voice: 'william', text: 'Mailand! Mozzarella! Mozzarellaaaa! Kein Käse! Mozzarella!' },
    { voice: 'karla', text: 'Am Brunnen in Mailand lobt Adam die Etagen. Alle, bis runter in den Keller.' },
  ],
  Mainz: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Mainz manipuliert jemand die Glotze. Ich wiederhole, die Glotze.' },
    { voice: 'kevin', text: 'Ich bin hier, du bist hier, Schnabeltier! Viele Grüße aus Mainz!', when: 'drin', adam: 'schnabeltier' },
    { voice: 'karla', text: 'Alle Kinder fahren nach Köln, nur nicht Heinz, der fährt nach Mainz.', when: 'unterwegs', adam: 'heinz' },
    { voice: 'karla', text: 'Adams Lieblingsladen in Mainz heißt Holz. Dort ist alles aus Holz.' },
    { voice: 'william', text: 'Falsche Bude, Mainz! Falsche Bude! Alle wieder aussteigen!' },
  ],
  Malente: [
    { voice: 'kassandra', text: 'Stadtführung Malente: Folgen Sie dem Wegweiser. Er führt zum nächsten Wegweiser.' },
    { voice: 'karla', text: 'Am Bahnhof in Malente ist Platz für genau zwei Taxen. Bitte nicht drängeln.' },
    { voice: 'weronika', text: 'Psst, Malente. Da hat Kassandra mit Adam Schluss gemacht. Wir reden nicht darüber.' },
    { voice: 'kevin', text: 'Die Stockente ist ein Nachbarort von Malente! Hat der Chat gesagt! Also stimmt es!' },
    { voice: 'karla', text: 'Malente hat zwei Bahnübergänge. Der zweite gilt als Höhepunkt des Abends.' },
    { voice: 'kevin', text: 'Adam sucht einen Brunnen in Malente! Es gibt eine Brunnenstraße! Das zählt!' },
  ],
  Malmö: [
    { voice: 'karla', text: 'Hallo Malmö! Adam war für nächsten Donnerstag eingeladen. Es hat dann fünf Jahre gedauert.' },
    { voice: 'kassandra', text: 'Inventur in Malmö: Fünf Fontänen und eine Kugel. Bitte zählen Sie nach.' },
    { voice: 'karla', text: 'Grüße an das Schild auf dem Weg nach Malmö. Geht es dir wieder gut? Mach dir keinen Kopf.' },
  ],
  Mannheim: [
    { voice: 'william', text: 'Mannheim! Brunnen über Brunnen! Brunnen überall! Brunnen, Brunnen, Brunnen!' },
    { voice: 'karla', text: 'Auf der Oktobermess in Mannheim fand Adam einen Brunnen. Zwischen Gartenzwergen.' },
    { voice: 'kassandra', text: 'Meldung aus Mannheim: Mini Adam steigt in kein Fahrgeschäft. Bitte nicht betteln.' },
  ],
  Marburg: [
    { voice: 'kassandra', text: 'Meldung aus Marburg: Ein Schild listet auf, was es nicht gibt. Es ist ein langes Schild.' },
    { voice: 'karla', text: 'Diktat in Marburg: Landgrafenschloss schreibt man zusammen. Auch beim zweiten Mal.' },
    { voice: 'kevin', text: 'Wo war Adam in Marburg? Keine Ahnung! Nein, wirklich! Der Laden heißt so!' },
  ],
  Markkleeberg: [
    { voice: 'kassandra', text: 'Spielregel für Markkleeberg: Beim Essen darf genau ein Joker eingelöst werden.' },
    { voice: 'karla', text: 'Grüße nach Markkleeberg! So kurz war der Weg nach Thailand noch nie.' },
  ],
  Marseille: [
    { voice: 'william', text: 'Marseille! MC Adam am Mikrofon! Achtung, schwierige Reime!' },
    { voice: 'karla', text: 'Über den Dächern von Marseille hat Adam gerappt. Sogar die Antenne kam drin vor.' },
  ],
  'Mazara del Vallo': [
    { voice: 'karla', text: 'Grüße nach Mazara del Vallo! Adam war bei euren Tieren. Die haben ab jetzt Vorfahrt.' },
    { voice: 'kassandra', text: 'Richtigstellung: Im Titel steht Palermo. Auf dem Ortsschild steht Mazara del Vallo.' },
  ],
  Mdina: [
    { voice: 'weronika', text: 'Psst, Mdina. Lüstern flüstern. Die neue Show mit Adam.' },
    { voice: 'kassandra', text: 'Kurze Durchsage: In Mdina wird geflüstert. Bitte auch diese Durchsage leiser hören.' },
    { voice: 'william', text: 'Mdina! Get to the chopper! Sorry, sorry, sorry!' },
  ],
  Dithmarschen: [
    { voice: 'karla', text: 'Moin Meldorf! In Dithmarschen hat Adam mehr Umzugskartons gesehen als Kühe.' },
    { voice: 'kassandra', text: 'Zur Kenntnisnahme: Die Pumpen in Meldorf tragen Strickpullover. Bitte nicht wundern.' },
  ],
  Mellieha: [
    { voice: 'kassandra', text: 'Sicherheitshinweis für Mellieha. Bitte lassen Sie Ihre Katzen nicht unbeaufsichtigt.' },
    { voice: 'karla', text: 'Hallo Mellieha! Falls ihr zwei Durchsagen hört: Die zweite ist nicht von Adam.' },
    { voice: 'kevin', text: 'In Mellieha fährt man auf der anderen Seite! Nein, Mini Adam, auf der anderen anderen!' },
    { voice: 'william', text: 'Achtung, Fähre nach Mellieha! Die Tropfen in der Scheibe sind eingebaut! Bitte nicht wischen!' },
  ],
  Meschede: [
    { voice: 'kassandra', text: 'Wetterbericht für Meschede: Bitte den Schirm einpacken. Der Hennesee spricht aus Erfahrung.', anderswo: 'regen' },
    { voice: 'karla', text: 'Grüße nach Meschede! Regen am Hennesee. Der Streamtitel ist schon fertig.', when: 'regen' },
    { voice: 'kevin', text: 'In Meschede steht ein Kleines Welttheater! Für das große war kein Platz!' },
  ],
  Miami: [
    { voice: 'weronika', text: 'Supermarkt Miami. Wasser, plus Steuer, plus Trinkgeld, plus Kassendienstleistungsgebühr.' },
    { voice: 'william', text: 'Miami! Partyjacht! Partyjacht! Partyjacht!' },
    { voice: 'kassandra', text: 'Eilmeldung: Adam hat Sport gemacht. Am Muscle Beach in Miami. Es gibt Zeugen.' },
    { voice: 'kevin', text: 'In Miami wackelt die Kamera die ganze Zeit! Und der Typ filmt sich immer selbst!' },
  ],
  Mittweida: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Spaziergängerin in Mittweida gesichtet. Zufall? Ich glaube nicht.' },
    { voice: 'karla', text: 'Hundert Badewannen pro Sekunde in Mittweida. Da kommt kein Brunnen mit.' },
  ],
  Mogendorf: [
    { voice: 'karla', text: 'Grüße nach Mogendorf! Über siebenhundert Kilometer hat Adam zu euch gebraucht. Mit Umweg.' },
    { voice: 'kassandra', text: 'Fahrplanauskunft: Mogendorf, Endstation. So stand es damals jedenfalls im Navi.' },
  ],
  Molde: [
    { voice: 'kassandra', text: 'Entwarnung: Im Fjord bei Molde blubbert es. Es ist vermutlich kein Hai.' },
    { voice: 'karla', text: 'In Molde bitte die Jacke anziehen. Adam sagte damals: Nie wieder ohne.' },
    { voice: 'kevin', text: 'Guck mal, bei Molde spawnen die Autos! Und zack, ist wieder eins weg!' },
  ],
  Monaco: [
    { voice: 'weronika', text: 'Monaco und die große Frage. Man rätselt schon manchmal, was ein Brunnen ist. Man rätselt.' },
    { voice: 'kassandra', text: 'Aushang in Monaco: Paparazzi sind verboten. Brunnen dürfen weiter gefilmt werden.' },
    { voice: 'karla', text: 'Die Brunnen in Monaco sind exquisit. Die Pommes auch. Preislich jedenfalls.' },
  ],
  Monheim: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Monheim. Nicht Mannheim. Ich wiederhole, nicht Mannheim.' },
    { voice: 'karla', text: 'Hallo Monheim! Adam hat bei euch gebowlt. Reden wir lieber über euren Brunnen.' },
  ],
  Monterrey: [
    { voice: 'william', text: 'Monterrey! Wo gibt es einen Geldautomaten? Money Machine! Money Machine!' },
    { voice: 'karla', text: 'Die Kabel in Monterrey sehen aus wie die unter Adams Schreibtisch.' },
    { voice: 'kassandra', text: 'Verkehrsmeldung aus Monterrey: Fallende Eichhörnchen haben Vorfahrt. Adam war dort nur Gast.' },
  ],
  Montpellier: [
    { voice: 'kassandra', text: 'Zur Erinnerung: Adam bekam einmal Hausverbot. In Montpellier. In ganz Montpellier.' },
    { voice: 'karla', text: 'Hallo Montpellier! Das war kein Deo, das war Strandspray. Es roch aber ganz gut.' },
    { voice: 'kevin', text: 'Adam wollte Wasser aus Montpellier holen! Mit dem Lastwagen! Bis nach Deutschland!' },
  ],
  'Mülheim an der Ruhr': [
    { voice: 'weronika', text: 'Quiz für Mülheim. Was ist das für ein Brunnen überhaupt? Ein schöner Brunnen.' },
    { voice: 'karla', text: 'In Mülheim an der Ruhr stand Adam auf dem Stehroller. Ziemlich lange sogar.' },
  ],
  München: [
    { voice: 'kassandra', text: 'Vorsicht in München, stehende Fahrradfahrer. Laut Adam ist das Kategorie Nummer sechs.' },
    { voice: 'karla', text: 'Adam war schon auf der Wiesn in München. Oder zumindest am Eingang.' },
    { voice: 'weronika', text: 'Nachricht der Katze aus München: Sie will nichts von Adam. Jegliche Kommunikation ist beendet.' },
    { voice: 'william', text: 'Gewürzgurke in München! Fünfundzwanzig! Das ist Wucher!' },
    { voice: 'kevin', text: 'Zu verschenken! Zu verschenken! Adam hat in München etwas gewonnen!' },
  ],
  Münster: [
    { voice: 'kevin', text: 'Ich mag Chicken Wings! Und meine Lieblingsfarbe ist Glitzer! Grüße nach Münster!' },
    { voice: 'kassandra', text: 'Werbepause: Zuckerwatte in Münster. Es fehlt nur noch der Strom.' },
    { voice: 'karla', text: 'Hallo Münster! Müll gehört nicht in den Fahrradkorb. Adam hat das genau gesehen.' },
  ],
  Narbonne: [
    { voice: 'kassandra', text: 'Verbrauchertipp für Narbonne: Bitte keine sieben Jahre alte Cola öffnen.' },
    { voice: 'karla', text: 'Bonjour Narbonne! Ein Liegerad hat keinen Kofferraum. Zum Glück. Dort stehen alte Getränke.' },
  ],
  Netzschkau: [
    { voice: 'kevin', text: 'Nicht in den Wald fliegen, Adam! Das ist bestimmt verboten! Sagt ein Kind aus Netzschkau!' },
    { voice: 'karla', text: 'Grüße nach Netzschkau! Danke für die Apfelschnitze und die Tipps zur Drohne.' },
  ],
  'Neuhausen am Rheinfall': [
    { voice: 'kassandra', text: 'Meldung aus Neuhausen am Rheinfall: Im Boot sitzen alle links. Nur Adam nicht.' },
    { voice: 'weronika', text: 'Ein Gedicht für Neuhausen. Tautropfen auf meiner Seele. Ich bin der heiße Stein.' },
    { voice: 'karla', text: 'Grüße nach Neuhausen! In der Schweiz hängte Adam an alles ein li. Tschüssli!' },
    { voice: 'william', text: 'So viel Wasser! Und immer wieder kommt Wasser nach! Grüße an den Rheinfall!' },
    { voice: 'william', text: 'Schon ziemlich laut, oder? Grüße nach Neuhausen am Rheinfall!' },
  ],
  Neuhof: [
    { voice: 'kassandra', text: 'Flugsicherung: In Neuhof wurde Adam von einer Drohne verfolgt. Das war so gewollt.' },
    { voice: 'karla', text: 'In Neuhof war Adam wandern. Mit der Drohne. Nur sie beide.' },
  ],
  'Neustadt-Glewe': [
    { voice: 'karla', text: 'Stromgenerator, DJ-Pult, eigener Funkmast. In Neustadt-Glewe nennt man das Zelten.' },
    { voice: 'kassandra', text: 'Bestellung für Neustadt-Glewe: Einen Saft für Mini Adam, bitte. Ohne Kohlensäure.' },
    { voice: 'karla', text: 'Der Preis für den schönsten Hut des Tages geht nach Neustadt-Glewe. Verliehen von Adam.' },
  ],
  Neuwied: [
    { voice: 'karla', text: 'Grüße nach Neuwied! Mini Adam ist Vegetarier. Und er reibt das auch jedem unter die Nase.' },
    { voice: 'kassandra', text: 'Sicherheitshinweis: Currywurst in Neuwied. Erste Hilfe gibt es am Kakaostand.' },
  ],
  'New York City': [
    { voice: 'weronika', text: 'So war es in New York: Keiner hat irgendwen verstanden. Aber man hat sich gedanklich zugeprostet.' },
    { voice: 'karla', text: 'Hello New York! Did you insert a Rettich already?' },
    { voice: 'william', text: 'New York! Once I have es gecheckt, direkt erstmal Effizienz aufgebaut!' },
    { voice: 'kassandra', text: 'Systemmeldung: Bluescreen am Times Square. New York wird neu gestartet. Bitte warten.' },
    { voice: 'kevin', text: 'Drei Schokolinsen! Adam hat in New York drei Schokolinsen gekauft! Ganze drei!' },
  ],
  'Newport Beach': [
    { voice: 'karla', text: 'Hallo Newport Beach! Mini Adam trinkt keinen Kaffee. Gibt es auch Tee oder Kakao?' },
    { voice: 'kassandra', text: 'Hinweis für Newport Beach: Der Spiegel ist ein Schaufenster. Drinnen schauen alle zu.' },
  ],
  'Nîmes': [
    { voice: 'kassandra', text: 'Meldung aus Nîmes: Das Liegerad hat Spätschicht. Bitte nicht zudecken.' },
    { voice: 'karla', text: 'Bonjour Nîmes! Eure Brunnendame trägt einen Tempel auf dem Kopf. Steht ihr gut.' },
  ],
  Nizza: [
    { voice: 'weronika', text: 'Hilfe, Nizza. Die Polizei ist da und will mich holen. Aber es muss sein. BrunnenTV.' },
    { voice: 'karla', text: 'Hallo Nizza! Bei euch hat Adam mich angekündigt. Hier spricht Karla, jünger als Kevin.' },
    { voice: 'kevin', text: 'Karla klingt jünger als ich? Das hat Adam in Nizza gesagt! So eine Frechheit!' },
  ],
  Norderstedt: [
    { voice: 'karla', text: 'Friseur in Norderstedt, bitte Mini Adam auch die Nasenhaare zupfen.' },
    { voice: 'kassandra', text: 'Achtung, Achtung. Landesgrenze bei Norderstedt. Bitte hinüberspringen. Und wieder zurück.' },
    { voice: 'kevin', text: 'Das bin ich nicht gewesen! Das war der Friseur in Norderstedt! Ich steuer das nicht!' },
  ],
  Nossen: [
    { voice: 'karla', text: 'Grüße nach Nossen! Adam hat bei euch sogar die Heimfahrt gestreamt. Streng geheim.' },
    { voice: 'kassandra', text: 'Amtliche Mitteilung aus Nossen: Der Obelisk steht im Brunnen. Er darf dort stehen bleiben.' },
  ],
  Nürburg: [
    { voice: 'william', text: 'Auf geht\'s, normale Menschen! Auf geht\'s zum Nürburgring!' },
    { voice: 'kassandra', text: 'Festivalregel für Rock am Ring: Bitte alle die Hand in den Sky putten.' },
    { voice: 'karla', text: 'Hallo Nürburg! Euer Festival hatte im Juni schon einen Weihnachtsbaum. Sehr gut geplant.' },
  ],
  Nürnberg: [
    { voice: 'weronika', text: 'Liebes Nürnberg. Lange habe ich gesucht nach dem schönen Brunnen, der mich verzaubert.' },
    { voice: 'kassandra', text: 'Kurze Frage: Hat in Nürnberg schon jemand die Wassertemperatur geprüft?' },
    { voice: 'karla', text: 'In Nürnberg piepte Adams neue Mütze in jedem Laden. Das war der Chip, nicht der Chat.' },
    { voice: 'kevin', text: 'Adam sucht in Nürnberg den goldenen Ring! Das ist er nicht! Das ist nur eine Kanone!' },
    { voice: 'william', text: 'Nürnberg! Zweiundsiebzig D! Vierundzwanzig Kinosäle mal drei! Rechnet nach!' },
    { voice: 'karla', text: 'Hallo Nürnberg! Die Tafel am Schönen Brunnen sucht noch ein paar Leerzeichen.' },
  ],
  'Offenbach am Main': [
    { voice: 'kassandra', text: 'Verkehrsmeldung: Acht Meter Selfie-Stick in Offenbach. Schranke auf. Schranke wieder zu.' },
    { voice: 'karla', text: 'In Offenbach suchte Adam jemanden zum Tragen. Die Stange war nur acht Meter lang.' },
    { voice: 'william', text: 'Offenbach! Kopf runter! Adam dreht sich mit acht Metern Selfie-Stick!' },
  ],
  Offenburg: [
    { voice: 'william', text: 'Frischer Fisch aus Hamburg! Fangfrisch aus Offenburg! Moment, was?' },
    { voice: 'karla', text: 'Hallo Offenburg! Eure Brunnenhexe trägt eine Maske. Mini Adam trägt eine Cap. Passt.' },
  ],
  Orlando: [
    { voice: 'kassandra', text: 'Fahrplanauskunft: Der Zug in Orlando fährt nicht. Das ist normal in Deutschland.' },
    { voice: 'william', text: 'Orlando! Jetzt ist der Automat heiß! Aufhören? Niemals!' },
    { voice: 'karla', text: 'In der Schlange in Orlando ist man immer fast da. Aber man ist nie da.', anderswo: 'stau' },
  ],
  Osaka: [
    { voice: 'kevin', text: 'Sei der Kran, Adam! Sei der Kran! Osaka, gleiches Spiel nochmal!' },
    { voice: 'weronika', text: 'Eine Frage aus Osaka. Wer sind wir und wo gehen wir hin?' },
    { voice: 'karla', text: 'Die Automaten in Osaka verkaufen heiße Maissuppe. Bitte einmal gut durchlüften.' },
  ],
  Osijek: [
    { voice: 'kassandra', text: 'Rechtshinweis für Osijek: Wir haben diverse Rechte. Okay, wir haben doch keine Rechte.' },
    { voice: 'william', text: 'Blätter fangen in Osijek! Was für ein heftiger Endgegner! Der Wind!' },
    { voice: 'karla', text: 'Hallo Osijek! Dort hielt jemand Adam für den Cutter eines anderen Streamers. Falsch geraten.' },
    { voice: 'weronika', text: 'Osijek sucht eine LAN-Party nur für Schere, Stein, Papier. Bitte eigenes Papier mitbringen.' },
  ],
  Oslo: [
    { voice: 'william', text: 'Sightseeing-Bus! Sightseeing-Bus! Oslo, da ist der Sightseeing-Bus!' },
    { voice: 'weronika', text: 'Kleine Möwe aus Oslo. Geh deines Weges, so wie du deines Weges immer gehst.' },
    { voice: 'karla', text: 'Die Trolle in Oslo haben Adams Nase. Das ist ein Kompliment.' },
  ],
  Osnabrück: [
    { voice: 'kassandra', text: 'Erdkunde: Osnabrück liegt nicht in der Wüste. Bitte den Kamelen Bescheid sagen.' },
    { voice: 'karla', text: 'Im Zug nach Osnabrück saß eine Kamera. Adam stand am Bahnsteig und winkte ihr zu.' },
  ],
  Paderborn: [
    { voice: 'karla', text: 'Grüße nach Paderborn! Adam machte sogar aus dem Heimweg einen Livestream.' },
    { voice: 'kassandra', text: 'Meldung aus Paderborn: Neptun wartet am Dom auf das Meer. Das kann dauern.' },
  ],
  Palermo: [
    { voice: 'karla', text: 'Buongiorno Palermo! Euer Brunnen kam in Einzelteilen. Ist was übrig geblieben?' },
    { voice: 'kassandra', text: 'Meldung aus Palermo: Kein Guide, kein Sprachstudio. So leise war es selten.' },
  ],
  Palma: [
    { voice: 'kevin', text: 'Meiner springt gar nicht! Ich will einen neuen Ball! Minigolf auf Mallorca ist gemein!' },
    { voice: 'kassandra', text: 'Fahrplanauskunft: Die Bimmelbahn in Palma war umsonst. Der Reiz ist jetzt weg.' },
    { voice: 'karla', text: 'Hallo Palma! Was Adam macht? So was wie Fernsehen, nur auf Violett.' },
  ],
  Paris: [
    { voice: 'william', text: 'Ein Automat in Paris! Fast zwei Chipstüten auf einmal! Fast! Die andere klemmt!' },
    { voice: 'kassandra', text: 'Beobachtung aus Paris: Der Eiffelturm wird beim Näherkommen einfach nicht kleiner.' },
    { voice: 'karla', text: 'Bonjour Paris! Adam war kein Tourist. Er hatte sogenannte Unterhaltungsgründe.' },
  ],
  Passau: [
    { voice: 'weronika', text: 'Passau, die Karten sagen: Ein Keks wird versteigert. Zum Ersten, zum Zweiten und zum Dritten.' },
    { voice: 'kassandra', text: 'Hinweis: In Passau fließen drei Flüsse zusammen. Bitte einzeln eintreten.' },
    { voice: 'karla', text: 'Hallo Passau! Danke für die Pralinen. Der Chat war sehr zufrieden.' },
  ],
  'Perth (Schottland)': [
    { voice: 'kevin', text: 'Wow, bist du aber braun! Warst du im Urlaub? Nein, in Schottland!' },
    { voice: 'kassandra', text: 'Flughafenkontrolle für Perth: Adam braucht fünf Schalen. In der letzten liegt die Kamera.' },
    { voice: 'karla', text: 'Hello Perth! Selbst eure Gerüste sind Adam sympathisch. Ihr natürlich auch.' },
  ],
  Petersberg: [
    { voice: 'kassandra', text: 'Zwischenstand der Dorf Challenge: Petersberg ist Dorf Nummer eins. Bitte mitzählen.' },
    { voice: 'karla', text: 'Am Brunnen in Petersberg steht Petrus. Den Wetterbericht macht er selbst.' },
  ],
  Petra: [
    { voice: 'william', text: 'Das ist Jordanien! Es kann alles passieren! Grüße nach Petra!' },
    { voice: 'karla', text: 'In Petra gilt keine Bonpflicht. In Frankfurt wäre das ein Skandal.' },
  ],
  Pfronten: [
    { voice: 'kassandra', text: 'Verkehrsmeldung aus Pfronten: Die Rinder haben Vorfahrt. Alle sechshundert.', anderswo: 'land' },
    { voice: 'karla', text: 'In Pfronten war Adam Influencer. Keine Sorge, das war nicht ansteckend.' },
  ],
  Pfungstadt: [
    { voice: 'kassandra', text: 'Hinweis für Pfungstadt: Der Brunnen ist sehr lang. Bitte hintereinander staunen.' },
    { voice: 'karla', text: 'Der Brunnen in Pfungstadt ist lang und schmal. Wie ein Selfie-Stick mit Wasser.' },
  ],
  Pohlheim: [
    { voice: 'kassandra', text: 'Zur Erinnerung: Europatour, Tag eins. Endstation Pohlheim. Europa ist sehr groß.' },
    { voice: 'karla', text: 'Grüße nach Pohlheim! Ihr wart der erste Halt der Europatour. Direkt ein Höhepunkt.' },
  ],
  'Pont-de-l\'Isère': [
    { voice: 'kassandra', text: 'Erdkunde in Pont-de-l\'Isère: Zum Nordpol ist es so weit wie zum Äquator.' },
    { voice: 'karla', text: 'Bonjour Pont-de-l\'Isère! Zu euch kommt man nur mit Absicht. Oder mit unserem Chat.' },
  ],
  Portland: [
    { voice: 'karla', text: 'Hello Portland! Adam kam mal mit dem Bus zu euch. An Silvester. Das ist Einsatz.' },
    { voice: 'kassandra', text: 'Hinweis für Portland: Der Brunnen ist ein Wasserfall. Bitte die Kamera festhalten.' },
  ],
  Potsdam: [
    { voice: 'weronika', text: 'Hallo Potsdam. Ich bin nur eine Computerstimme. Hast du mich auch lustig programmiert?' },
    { voice: 'kassandra', text: 'Fundbüro: In Potsdam wurde Eskalationspotenzial gefunden. Bitte bei Adam abgeben.', anderswo: 'mau' },
    { voice: 'kevin', text: 'Hilfe! Ich werde in einem Lautsprecher gefangen gehalten! Irgendwo in Potsdam!', adam: 'sos' },
    { voice: 'karla', text: 'In Potsdam stand Adam mitten auf der Kreuzung, und nichts passierte. Es war die Fußgängerzone.' },
    { voice: 'kevin', text: 'Potsdam! Da liegt ein Schlüssel! Wem gehört der? Wir fragen für einen Freund!' },
  ],
  Prag: [
    { voice: 'kassandra', text: 'Aushang in Prag: Die Löwen am Brunnen bitte nicht füttern.' },
    { voice: 'karla', text: 'In Prag war Adam im Spielemuseum. Von der Burg hat ihm keiner was gesagt.' },
  ],
  'Prien am Chiemsee': [
    { voice: 'kassandra', text: 'Achtung, Chiemsee. Hier spricht Frau Eber. Ich beobachte dich. Steig sofort aus.' },
    { voice: 'karla', text: 'Auf dem See bei Prien hat Adam sich verfahren. Schuld waren die Bäume.', anderswo: 'wende' },
    { voice: 'william', text: 'Tempo zwölf Komma acht auf dem Chiemsee! Schneller, Pferdchen, schneller!', anderswo: 'troedelt' },
    { voice: 'kevin', text: 'Ich möchte etwas Aufregenderes als Bootsverleih eins erleben! Grüße nach Prien!' },
  ],
  Prora: [
    { voice: 'kassandra', text: 'Badehinweis für Prora: Bitte die Nase tief ins Meer halten. Wegen der Meeresbrise.' },
    { voice: 'karla', text: 'Vier Stunden am Strand von Prora entlang. Adam war eben ein Wandersmann.' },
  ],
  Rastatt: [
    { voice: 'william', text: 'Meine Damen und Herren! Adam auf dem Weg zum Ersatzakku! Live aus Rastatt!' },
    { voice: 'kassandra', text: 'Gesucht wird König Knolli aus Rastatt. Er reagiert auf Fotowünsche.' },
  ],
  Rattenberg: [
    { voice: 'kassandra', text: 'Sicherheitshinweis für Rattenberg: Der Brunnen hat vier Ausgänge. Bitte nicht drängeln.' },
    { voice: 'karla', text: 'Servus Rattenberg! Euer Brunnen zeigt in vier Himmelsrichtungen. Unser Chat in fünf.' },
  ],
  Ravensburg: [
    { voice: 'kevin', text: 'Klassenfahrt nach Ravensburg! Ab zweiundzwanzig Uhr ist Ruhe! Macht aber keiner!' },
    { voice: 'kassandra', text: 'Suchmeldung aus Ravensburg: ein subtiler Brunnen. Horizontal geteilt.' },
    { voice: 'karla', text: 'Hallo Ravensburg! Kochst du gerne? Und wenn ja, auch was mit Süßkartoffeln?' },
    { voice: 'william', text: 'Ravensburg! Du bist die Stadt der Türme! Aber wo ist die Burg? Wo ist die Burg?' },
  ],
  Regensburg: [
    { voice: 'kassandra', text: 'Aushang in Regensburg: Höchstens hundert Briefmarken pro Nase. Danke, Adam.' },
    { voice: 'karla', text: 'Hallo Regensburg! Wurst, Käse und Socken hat Adam schon. Mehr braucht man nicht.' },
    { voice: 'william', text: 'Regensburg! Wieder kein Parkplatz! Und der Chat weiß alles besser!' },
  ],
  Rendsburg: [
    { voice: 'kassandra', text: 'Fahrplanauskunft Rendsburg: Die Schwebefähre fährt laut Zuschauern nie. Bitte nicht warten.' },
    { voice: 'weronika', text: 'Ach, Rendsburg. So schön. So viel Emotionalität. Und das bei einem Brunnen.' },
    { voice: 'karla', text: 'Moin Rendsburg! Ihr hattet sogar eine eigene Kappe im Shop. Sie steht euch gut.' },
  ],
  'Reutte (Österreich)': [
    { voice: 'william', text: 'Ich bin der Erfinder von IRL! Und diese Brücke wackelt! Grüße nach Reutte!' },
    { voice: 'kassandra', text: 'Achtung, Achtung. Reutte. Die Brücke wackelt. Erfinder bitte einzeln hinübergehen.' },
  ],
  Rex: [
    { voice: 'kassandra', text: 'Richtigstellung: Rex ist ein Dorf. Bitte keine Leine mitbringen.' },
    { voice: 'karla', text: 'Hallo Rex! Drei Buchstaben und trotzdem ein eigener Livestream. Respekt.' },
  ],
  'VVG der Stadt Riedlingen': [
    { voice: 'karla', text: 'Ein Festival ohne Bands in Riedlingen. Endlich versteht man die Durchsagen.' },
    { voice: 'kassandra', text: 'Meldung aus Riedlingen: Das Handy ist gefunden. Der Finder steht direkt neben dem Besitzer.' },
    { voice: 'william', text: 'Zugabe! Zugabe! Ach so, keine Band! Grüße nach Riedlingen!' },
    { voice: 'kassandra', text: 'Gegendarstellung: Beim Festival ohne Bands in Riedlingen gab es eine Band. Sie kam unangemeldet.' },
  ],
  Riedstadt: [
    { voice: 'kassandra', text: 'Reisehinweis für Riedstadt: Beach ohne Meer. Bitte eigene Wellen mitbringen.' },
    { voice: 'karla', text: 'Beach-Tennis mitten in Hessen. In Riedstadt zeigen wir so was natürlich live.' },
  ],
  Rom: [
    { voice: 'kassandra', text: 'Aushang in Rom: Auf dem Petersplatz wird nicht gegessen. Auch nicht live.' },
    { voice: 'karla', text: 'Buongiorno Rom! Bei euch gibt es Pommes regelmäßig. Mini Adam möchte ein Abo haben.' },
    { voice: 'william', text: 'Rom! Der Schweizer Gardist hat mich erkannt! Really, I\'m famous!' },
    { voice: 'weronika', text: 'Eine Frage an Rom. Gibt es Marzipan im Vatikan? Nein. Das wäre recht profan.' },
  ],
  Romanshorn: [
    { voice: 'kassandra', text: 'Kleinanzeige aus Romanshorn: Tausche Flachlandkuh gegen Bergkuh. Angebote an Mini Adam.' },
    { voice: 'karla', text: 'Grüezi Romanshorn! Adam verstand Schweizerdeutsch. Aber nur das C und das H.' },
    { voice: 'kevin', text: 'Romanshorn! Was liegt alles in Nordrhein-Westfalen? Köln! Düsseldorf! Dresden! Dresden nicht?' },
  ],
  Roßhaupt: [
    { voice: 'kassandra', text: 'Erdkunde: Roßhaupt liegt in Tschechien. Der Chat ist trotzdem mitgekommen.' },
    { voice: 'karla', text: 'Hallo Roßhaupt! Ihr wart eine Etappe der Europa-Tour. Kurz vor dem Rest von Europa.' },
  ],
  Rostock: [
    { voice: 'karla', text: 'Moin Rostock! Nicht zu groß, nicht zu klein. So lautete Adams Urteil über euch.' },
    { voice: 'kassandra', text: 'Die Sportmeldung aus Rostock: Adam hat mit dem Chat gewettet. Fast vier Burger. Fast.' },
  ],
  Rotterdam: [
    { voice: 'kassandra', text: 'Entwarnung für Rotterdam: Der Feueralarm war sehr kurz. Bitte weiterpuzzeln.' },
    { voice: 'william', text: 'Niete! Niete! Wir haben Scambetrug aufgedeckt! Am Greifautomaten in Rotterdam!' },
    { voice: 'karla', text: 'Hallo Rotterdam! Sie sind zur Annahme dieser Durchsage nicht verpflichtet.' },
  ],
  Röttle: [
    { voice: 'kassandra', text: 'Fahrplanauskunft: Röttle in Schweden. Endstation der Etappe ab Göteborg.' },
    { voice: 'karla', text: 'Hej Röttle! Fast acht Stunden live, nur um bei euch zu landen. Gute Wahl.' },
    { voice: 'kevin', text: 'Füße rein! Füße raus! Der See bei Röttle ist mehr als kalt!' },
  ],
  Rovaniemi: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Rovaniemi. Bei Bär bitte hinlegen, ruhig bleiben, nicht bewegen.' },
    { voice: 'karla', text: 'Die Fontänen in Rovaniemi haben einen richtigen Beruf. Wasseraustausch. Respekt.' },
  ],
  'Rüdersdorf bei Berlin': [
    { voice: 'kassandra', text: 'Einladung nach Rüdersdorf: Dresscode Pyjama. Das Wischwasser bringt Mini Adam mit.' },
    { voice: 'weronika', text: 'Psst, Rüdersdorf. Der Pyjama-Stream war geheim. Also bitte nur flüstern.' },
    { voice: 'karla', text: 'In Rüdersdorf hat Adam das Wischwasser kennengelernt. Große Liebe.', anderswo: 'regen' },
  ],
  Rüdesheim: [
    { voice: 'kassandra', text: 'Liebe Fahrgäste: Der Kinderzug in Rüdesheim hat eine Betriebsstörung. Bitte Geduld.' },
    { voice: 'william', text: 'Eine Million Euro! Also die Frage! Nicht das Geld! Grüße nach Rüdesheim!' },
    { voice: 'karla', text: 'Hallo Rüdesheim! Adam kauft nichts. War ein Spaß. Beruhigt euch doch.' },
  ],
  Rumia: [
    { voice: 'kassandra', text: 'Aushang in Rumia: Füchse dürfen hinein. Kameras müssen draußen bleiben.' },
    { voice: 'karla', text: 'In Rumia hat ein Fuchs Adam ein sehr nettes Interview gegeben. Danke dafür.' },
  ],
  Rust: [
    { voice: 'william', text: 'Diese Kurven! Immer diese Kurven! Bitte nicht nochmal runter! Grüße nach Rust!' },
    { voice: 'kassandra', text: 'Achtung, Achtung. Rust. Bitte nicht erschrecken. Das sind nur Adam und König Knolli.' },
    { voice: 'karla', text: 'Erst Achterbahn, dann Pizzaautomat. So sah Rust bei Adam aus.' },
    { voice: 'kevin', text: 'Problemmotor! Problemmotor! Die Kettensäge hat kein Benzin mehr! Grusel in Rust!', anderswo: 'akku' },
  ],
  Saarbrücken: [
    { voice: 'kassandra', text: 'Programmhinweis: Saarbrücken. Thema der Sendung: Brücken. Eine sinnvolle Investition?' },
    { voice: 'karla', text: 'In Saarbrücken heißt ein Laden Tomate zwei. Wir suchen bis heute Tomate eins.' },
    { voice: 'william', text: 'MC Adam live in Saarbrücken! Brücken! Krücken! Drücken! Danke, danke!' },
    { voice: 'kevin', text: 'Der Schwenker schwenkt am Schwenker! Schwenker, Schwenker! Das ist Saarländisch!' },
    { voice: 'kevin', text: 'Achtung, Saarbrücken! Adam verkauft einen Propeller! Fünf Euro! Er macht Geräusche!' },
    { voice: 'weronika', text: 'In Saarbrücken wächst ein Zwiebelbaum. Zwiebeln kaufen Sie dort nie wieder.' },
    { voice: 'karla', text: 'In Saarbrücken heißt die Bahn Saarbahn. Für diesen Einfall bitte einmal klatschen.' },
  ],
  Salzburg: [
    { voice: 'kassandra', text: 'Berufsberatung in Salzburg: Adam wartete Schornsteine in Wolkenkratzern. Sagte er.' },
    { voice: 'william', text: 'Rennabend in Salzburg! Vollgas! Nur die Autos sind sehr klein!' },
    { voice: 'karla', text: 'Servus Salzburg! Adam hatte schon Festung und Festungsbahn. Jetzt fehlt nur der Brunnen.', when: 'vorfolge' },
  ],
  'San Francisco': [
    { voice: 'kassandra', text: 'Aushang in San Francisco: Bitte nicht am Feuermelder wackeln. Adam hat geprüft.' },
    { voice: 'weronika', text: 'Alte Weisheit aus San Francisco: Wer Stehroller fährt, verschenkt auch Marmelade. Selbstgemachte.' },
    { voice: 'karla', text: 'Hello San Francisco! Adam lobte euren Winterdienst. Bei euch schneit es ja auch nie.' },
    { voice: 'kevin', text: 'Adams Kopfhörer liegen im Gully! San Francisco, wer hat ganz lange Arme?' },
  ],
  'Sankt Tönis': [
    { voice: 'weronika', text: 'Dunkel ist\'s, der Mond scheint helle. BrunnenTV dichtet in Sankt Tönis.', when: 'spaet dunkel' },
    { voice: 'kassandra', text: 'Achtung, Achtung. Sankt Tönis. Bitte keine Kameras in Mayonnaise tunken.' },
    { voice: 'karla', text: 'Hallo Sankt Tönis! Fünf, sieben und zehn Euro geboten, und nie gewonnen. Bis Adam doch kam.' },
  ],
  'Santa Monica': [
    { voice: 'kassandra', text: 'Live aus Santa Monica: Der Brunnen plätschert. Er plätschert nicht. Er plätschert.' },
    { voice: 'karla', text: 'Hello Santa Monica! Ein Trinkbrunnen am Pier. BrunnenTV war trotzdem gerührt.' },
  ],
  'Santo Domingo Este': [
    { voice: 'kassandra', text: 'Meldung aus Santo Domingo: Es sind wirklich zwei Brunnen. Sie sehen nicht doppelt.' },
    { voice: 'karla', text: 'Hola Santo Domingo! Stadttour bis nach Mitternacht. Adam fand einfach kein Ende.' },
  ],
  'São Vicente': [
    { voice: 'kassandra', text: 'Hinweis für São Vicente: Der Brunnen ist neun Meter breit. Bitte zurücktreten.' },
    { voice: 'karla', text: 'Olá São Vicente! Ein Mittwochabend auf den Kapverden. Adam konnte es einrichten.' },
  ],
  Scharbeutz: [
    { voice: 'william', text: 'Popo hoch! Popo hoch! Scharbeutz, er hat den Popo nicht hochgehoben!' },
    { voice: 'kassandra', text: 'Die Sportmeldung: Wettrutschen in Scharbeutz. Adam gewann. An Erfahrung.' },
    { voice: 'karla', text: 'Moin Scharbeutz! Bei euch war Adam mal Leistungssportler. Für sechsundzwanzig Sekunden.' },
  ],
  Schlitz: [
    { voice: 'kassandra', text: 'Achtung, Achtung. In Schlitz steht eine riesige Kerze. Bitte nicht auspusten.' },
    { voice: 'karla', text: 'Die Kerze in Schlitz ist zweiundvierzig Meter hoch. Wer hält das Streichholz?' },
  ],
  Schlüchtern: [
    { voice: 'kassandra', text: 'Programmhinweis für Schlüchtern: Bastelstunde im Wagen. Bitte die Schere anschnallen.' },
    { voice: 'karla', text: 'Hallo Schlüchtern! Ein Bastelstream im Wagen. So was gibt es nur bei uns.' },
  ],
  Schneverdingen: [
    { voice: 'weronika', text: 'Psst, Schneverdingen. Der Ort war verlassen. Bis Adam mit der Kamera kam.' },
    { voice: 'kassandra', text: 'Kulturtipp für Schneverdingen: Alle Bilder im Museum hängen falsch herum. Danke, Adam.' },
  ],
  Schriesheim: [
    { voice: 'kassandra', text: 'Kurze Frage an Schriesheim: Warum habt ihr keinen Wagen? Das fragte Adam jeden.' },
    { voice: 'karla', text: 'Hallo Schriesheim! Adam hat euer Fest nicht verstanden. Schön war es trotzdem.' },
  ],
  Schwangau: [
    { voice: 'kassandra', text: 'Hinweis für Schwangau: Der Schwan am Brunnen ist nicht echt. Bitte nicht füttern.' },
    { voice: 'karla', text: 'Hallo Schwangau! Ein Wasserfall ist auch nur ein Brunnen ohne Becken. Sagen wir.' },
  ],
  Schweinfurt: [
    { voice: 'kassandra', text: 'Konzertkritik aus Schweinfurt: Das Kind schreit in c-Moll. Adam hat es geprüft.' },
    { voice: 'karla', text: 'Wer hält in Schweinfurt mal kurz den Bubble Tea? Mini Adam braucht beide Hände.' },
  ],
  Schwetzingen: [
    { voice: 'kassandra', text: 'Verkehrsmeldung für Schwetzingen: Der Delfin am Brunnen hat Vorfahrt.' },
    { voice: 'karla', text: 'Hallo Schwetzingen! Adam ist bei euch losgefahren, und alle schauten zu. Fünf Stunden.' },
  ],
  Seattle: [
    { voice: 'kassandra', text: 'Kleinanzeige aus Seattle: Mini Adam hat zu viel Streusalz. Abholung am Parkplatz.', anderswo: 'schnee' },
    { voice: 'karla', text: 'Hello Seattle! Ein Laden ganz ohne Kasse. Adam war dort kein Dieb, Adam war Tester.' },
    { voice: 'william', text: 'Adam telefoniert in Seattle! Da ist keiner dran! Das macht er gegen die peinliche Stille!' },
    { voice: 'weronika', text: 'Regieanweisung für Seattle: Auf der Bühne bitte nicht rumhampeln. Ja, genau du, Mini Adam.' },
  ],
  'Seefeld in Tirol': [
    { voice: 'kassandra', text: 'Spielregel für Seefeld: Gegolft wird am Tisch. Gegessen wird auf der Straße.' },
    { voice: 'karla', text: 'Servus Seefeld! Eine Runde Pit-Pat? Das ist Minigolf für Leute mit Tisch.' },
  ],
  Seesen: [
    { voice: 'kassandra', text: 'Die Sportmeldung aus Seesen: Der Trinkbrunnen kam zum Fußball. Einwurf nur mit Becher.' },
    { voice: 'karla', text: 'Hallo Seesen! Von Hamburg bis zu euch war Adam live. Auch Rückfahrten sind Fernsehen.' },
  ],
  Siegen: [
    { voice: 'kassandra', text: 'Stimmt es, dass Adam Spender bezahlt, nicht für Siegen zu spenden? Frage für einen Freund.', anderswo: 'offen nichtsiegen' },
    { voice: 'weronika', text: 'Psst. Siegen hat das kleinste Beatles-Museum der Welt. Bitte ganz leise mitsingen.' },
    { voice: 'karla', text: 'In Siegen war nur ein Guide erlaubt. Dem zweiten hat Adam den Schuh zugebunden.' },
    { voice: 'kevin', text: 'Was ist schlimmer als verlieren? Siegen! Ich kann nicht mehr! Siegen!' },
  ],
  'Singen (Hohentwiel)': [
    { voice: 'kassandra', text: 'Hinweis: Bitte nicht singen. Singen ist nur der Name der Stadt.' },
    { voice: 'william', text: 'Singen! Singen! Nein, nicht singen! Das ist der Ort! Danke!' },
    { voice: 'karla', text: 'In Singen hat Adam live ein Hotel gebucht. Mit Publikum.' },
  ],
  'Sinsheim - Reihen': [
    { voice: 'kassandra', text: 'Servicehinweis für Reihen bei Sinsheim: Bitte räumen Sie das Brot nicht zu früh ab.' },
    { voice: 'karla', text: 'In Reihen wollte Adam eine Apotheke eröffnen. Noch am selben Tag.' },
    { voice: 'william', text: 'Hey! Wo ist denn das Brot hin? Ich war mit der Wurst nicht fertig! Reihen!' },
    { voice: 'weronika', text: 'Unter uns, Reihen bei Sinsheim: Das ist alles nur Textur. Auch die Autos.' },
  ],
  Sirmione: [
    { voice: 'karla', text: 'Excusey! Sirmione, wie heißt noch mal Limo auf Italienisch? Das Sprachstudio übt noch.' },
    { voice: 'kassandra', text: 'Achtung, Achtung. Sirmione am Gardasee. Adams erste Pizza in Italien. Bitte Ruhe.' },
    { voice: 'william', text: 'Limo! Limo! Dings! Ach, egal! Excusey! Grüße nach Sirmione!' },
  ],
  'SkylineTV-LIVE-Stadt': [
    { voice: 'kassandra', text: 'Achtung, Achtung. In der SkylineTV-LIVE-Stadt wurde eine Figur entführt. Bitte Papphaufen prüfen.' },
    { voice: 'karla', text: 'Willkommen in der SkylineTV-LIVE-Stadt! Adam hat sie erfunden. Die Straßen heißen wie ihr.', when: 'drin' },
    { voice: 'william', text: 'Brunnen! Papphaufen! Brunnen! Papphaufen! Grüße in die SkylineTV-LIVE-Stadt!' },
    { voice: 'weronika', text: 'Psst, SkylineTV-LIVE-Stadt. Jedes Jahr wird angebaut. Sagt das bloß nicht dem Bauamt.' },
    { voice: 'kevin', text: 'In der SkylineTV-LIVE-Stadt heißen Straßen nach Zuschauern! Wo ist die Kevin-Straße?' },
  ],
  Slubice: [
    { voice: 'kassandra', text: 'Reisehinweis für Slubice: Das Frankfurt nebenan hat keinen Flughafen. Adam hat gefragt.' },
    { voice: 'karla', text: 'Hallo Slubice! Einmal über die Oder, und schon war Adam im Ausland.' },
  ],
  Soest: [
    { voice: 'kassandra', text: 'Kulturtipp: Der Brunnen in Soest gehört einem Dichter. Bitte nur gereimt loben.' },
    { voice: 'karla', text: 'Hallo Soest! Beim Bördetag war Adam über drei Stunden euer Heimatfernsehen.' },
  ],
  Solingen: [
    { voice: 'kassandra', text: 'Störungsmeldung aus Solingen: Der Brunnen war ausgelaufen. Das Loch war auch ausgelaufen.' },
    { voice: 'william', text: 'Vögelchen! Komm mal wieder her! Wirst du wohl herfliegen! Grüße nach Solingen!' },
    { voice: 'karla', text: 'Hallo Solingen! Drei Kekse für eine Zugfahrt mit Maske. Das ist ein fairer Preis.' },
  ],
  Soltau: [
    { voice: 'kassandra', text: 'Liebe Gäste: Wir schließen jetzt in zwanzig Sekunden die Toilette. Grüße nach Soltau.' },
    { voice: 'william', text: 'Alles muss raus! Alles muss raus! Soltau, der Park schließt! Alles muss raus!' },
    { voice: 'karla', text: 'In Soltau hatte Adam die ganze Spielhalle gemietet. Wegen der Rutschen.' },
    { voice: 'weronika', text: 'Hier spricht der Filzmantel aus Soltau. Ich bin kein Stück Pizza. Danke.' },
    { voice: 'kassandra', text: 'Soltau. In der Warteschlange gilt absolutes Halteverbot. Es wartet allerdings auch niemand.' },
  ],
  'Comunità montana della Valtellina di Sondrio': [
    { voice: 'karla', text: 'Ciao Sondrio! Der Chat wollte Berge. Nach neun Stunden Navi hat er sie bekommen.' },
    { voice: 'kassandra', text: 'Programmhinweis: In Sondrio endet Teil zwei. Teil drei fährt einfach weiter.' },
  ],
  Sosberg: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Hängeseilbrücke bei Sosberg. Bitte nicht hüpfen. Auch nicht als VIP.' },
    { voice: 'karla', text: 'Hallo Sosberg! Ihr habt eine Brücke, die wackelt. Und einen Stream, der hielt.' },
  ],
  Speyer: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Speyer. Sie haben den Herd angelassen.' },
    { voice: 'weronika', text: 'Dies ist ein Platzhalter. Bitte nicht vorlesen. Grüße nach Speyer.' },
    { voice: 'karla', text: 'Hallo Speyer! Heute kein Foto. Das stand im Glückskeks, nicht bei uns.' },
    { voice: 'william', text: 'Der allerletzte Weihnachtsbaum der Saison! Nein, da ist noch einer! Speyer!', when: 'advent' },
  ],
  'St. Goar': [
    { voice: 'kassandra', text: 'Verkehrsmeldung für Sankt Goar: Bitte nicht auf die Loreley hören. Nur auf das Navi.' },
    { voice: 'karla', text: 'Nach Sankt Goar kam Adam mit Drohne und Boot. Nur der Felsen war schon da.' },
  ],
  'St. Goarshausen': [
    { voice: 'kassandra', text: 'Verkehrsmeldung aus Sankt Goarshausen: Die Loreley kämmt sich. Bitte fahren Sie weiter.' },
    { voice: 'william', text: 'Loreley! Loreley! Lust auf einen Livestream? Grüße nach Sankt Goarshausen!' },
  ],
  'St. Wendel': [
    { voice: 'weronika', text: 'Abrakadabra, Sankt Wendel. Eben war es noch ein Kasten, jetzt ist es ein Brunnen.' },
    { voice: 'kassandra', text: 'Hinweis für Sankt Wendel: Bitte den Zauberer nicht nach dem Trick fragen.' },
  ],
  Stade: [
    { voice: 'karla', text: 'Bitte entschuldigen Sie die Störung. Stade, Sie sind äußerst adrett gekleidet.' },
    { voice: 'kassandra', text: 'Achtung, Achtung. In Stade gibt es einen Trickbetrüger. Kleiner Spaß. Es ist nur Adam.' },
    { voice: 'kevin', text: 'Polizei, Polizei, Polizei! Kleiner Spaß! Grüße nach Stade!', anderswo: 'geblitzt' },
  ],
  'Staufen im Breisgau': [
    { voice: 'kassandra', text: 'Fundbüro: Auf dem Weg zur Burg Staufen ist ein Handy gefallen. Wessen Handy war das?' },
    { voice: 'karla', text: 'In Staufen war Adam zwei Stunden live. Von einem Jahr ins nächste.' },
  ],
  Stavanger: [
    { voice: 'kassandra', text: 'Meldung aus Stavanger: Alle kommen vom Schiff. Nur Adam nicht.' },
    { voice: 'karla', text: 'Hei Stavanger! Ein Schiff legt an, und prompt erkennt jemand Adam. Weltstar.' },
  ],
  Stockholm: [
    { voice: 'william', text: 'Wer mich versteht, bekommt fünf Euro! Hallo Stockholm! Fünf Euro umsonst!' },
    { voice: 'kassandra', text: 'Preisliste für Stockholm: ein Autogramm, tausend Kronen oder eine große Zimtschnecke.' },
    { voice: 'karla', text: 'Hej Stockholm! Kennt jemand die nette Familie auf dem Foto? Ach so. Der König.' },
    { voice: 'weronika', text: 'Psst, Stockholm. Schnell in die Seitenstraße. Damit Adam keiner erkennt.' },
  ],
  Stralsund: [
    { voice: 'kassandra', text: 'Zwischenstand: Beim Bäcker in Stralsund gab es fünf Brötchen. Jetzt sind es vier.' },
    { voice: 'karla', text: 'Von Stralsund nach Bremerhaven nur viermal umsteigen. Das nannte Adam die gute Verbindung.' },
  ],
  Straßburg: [
    { voice: 'william', text: 'Alle rennen! Alle rennen! Straßburg! Vorsicht, die Tür! Aua!' },
    { voice: 'kassandra', text: 'Aushang in Straßburg: Die Tür ist nicht dafür da, dass man sie aufhält.' },
    { voice: 'karla', text: 'Bonjour Straßburg! Für ein schnelles Foto mit Adam sind wirklich alle gerannt.' },
  ],
  Stuer: [
    { voice: 'kassandra', text: 'Fundbüro im Bärenwald bei Stuer: Mini Adam ist kein Bär. Bitte zurückgeben.' },
    { voice: 'karla', text: 'Hallo Stuer! Adam hat sogar die Anfahrt zu euren Bären gestreamt.' },
  ],
  Stuttgart: [
    { voice: 'kassandra', text: 'Entwarnung: In Stuttgart ist jemand blau geworden. Es war nur die Farbkanone.' },
    { voice: 'william', text: 'Mein Ohr! Mein Ohr! Die Farbkanone! Grüße nach Stuttgart!' },
    { voice: 'karla', text: 'Hallo Stuttgart! Nicht wundern, Mini Adam sieht immer so aus. Das ist Arbeit, das rechnet er ab.' },
    { voice: 'weronika', text: 'Hallo Stuttgart. Bei euch wächst der Müll noch an Bäumen. Bitte nicht pflücken.' },
  ],
  'Sisä-Savon seutukunta': [
    { voice: 'kassandra', text: 'Zwischenstand aus Suonenjoki: Stream vier von fünf. Das war alles an einem Tag.' },
    { voice: 'karla', text: 'Moi Suonenjoki! Fünf Streams an einem Tag, und einer davon gehört nur euch.' },
  ],
  Sylt: [
    { voice: 'kassandra', text: 'Suchmeldung: Auf Sylt wird eine violette Socke vermisst. Bitte nicht waschen.' },
    { voice: 'karla', text: 'Moin Sylt! Bei euch verliert man keine Münzen. Nur Scheine und Socken.' },
    { voice: 'william', text: 'Wartet auf die Gigawelle! Sie kommt! Jetzt! Oh nein, die Socke! Sylt!' },
  ],
  Teplice: [
    { voice: 'kassandra', text: 'Gartentipp für Teplice: Der Brunnen heißt Löwenzahn. Bitte nicht pusten.' },
    { voice: 'weronika', text: 'Kompliment an Teplice. Euer Brunnen ist so gleichmäßig, da legt BrunnenTV das Lineal weg.' },
  ],
  'The Colony': [
    { voice: 'kassandra', text: 'Hinweis für The Colony: Im Sportkaufhaus fährt ein Riesenrad. Bitte an der Kasse aussteigen.' },
    { voice: 'karla', text: 'Howdy The Colony! Euer Ballregal ist länger als Adams Supermarkt in Frankfurt.' },
    { voice: 'kevin', text: 'In The Colony gibt es eine Kanone für Hundebälle! Kann man die nicht einfach werfen?' },
  ],
  Thun: [
    { voice: 'kassandra', text: 'Fahrplanauskunft: Fahrgäste nach Thun halten zuerst am Automatencenter. Das ist Tradition.' },
    { voice: 'karla', text: 'Grüezi Thun! Adam kam damals aus Freiburg. Er hatte unterwegs noch einen Termin am Automaten.' },
  ],
  'Timmendorfer Strand': [
    { voice: 'william', text: 'Das war kalt! Das war einfach nur kalt! Grüße zum Timmendorfer Strand!' },
    { voice: 'kassandra', text: 'Aushang am Timmendorfer Strand: Der Laden hat geöffnet. Er ist nur gerade zu.' },
    { voice: 'karla', text: 'Moin Timmendorfer Strand! Adam war bei euch im Dezember baden. Freiwillig ist relativ.' },
  ],
  'Titisee-Neustadt': [
    { voice: 'kassandra', text: 'Die Sportmeldung aus Titisee-Neustadt: Ihre Mülltonne hat soeben den dritten Platz belegt.' },
    { voice: 'william', text: 'Mülltonnenrennen! Auf die Plätze! Fertig! Gelbe Tonne! Grüße nach Titisee!' },
  ],
  Tokio: [
    { voice: 'kevin', text: 'Ein Getränkeautomat! Noch ein Getränkeautomat! Da, schon wieder einer! Tokio!' },
    { voice: 'kassandra', text: 'Liebe Fahrgäste in Tokio: Ein Zug hatte eine Minute Verspätung. Wir schämen uns sehr.' },
    { voice: 'karla', text: 'Konnichiwa Tokio! Nudeln. Eis. Tiramisu. Danke für das schöne Gespräch.' },
    { voice: 'william', text: 'Sushi! Sushi! Gut, gut! Sushi! Grüße nach Tokio!' },
    { voice: 'weronika', text: 'Tokio, bitte höflich schütteln. So steht es auf dem Orakel im Tempel.' },
    { voice: 'kevin', text: 'Tokio! Nur noch eine kleine Runde am Automaten! Ich kann jederzeit aufhören!' },
  ],
  Torfhaus: [
    { voice: 'kassandra', text: 'Volkszählung: Torfhaus hat neun Einwohner. Vielleicht auch acht. Bitte einmal durchzählen.' },
    { voice: 'weronika', text: 'Hausordnung für Torfhaus: Im Schnee wird gerollt. Wer unten ankommt, darf noch mal hoch.', anderswo: 'schnee' },
    { voice: 'karla', text: 'Fünfzig Cent für die Toilette in Torfhaus? Bei Adam waren es nur vierzig.' },
    { voice: 'kevin', text: 'In Torfhaus kann man rutschen! Einfach so auf dem Boden! Umsonst!', when: 'kalt' },
    { voice: 'william', text: 'Rezeption! Rezeption! Ich war das nicht! Ich komme von extern! Grüße nach Torfhaus!' },
  ],
  'Traben-Trarbach': [
    { voice: 'kassandra', text: 'Fahrplanauskunft: Die Moseltour nach Trier endet in Traben-Trarbach. Schon wieder.' },
    { voice: 'karla', text: 'Hallo Traben-Trarbach! Eigentlich wollte Adam nach Trier. Bei euch war es dann schöner.' },
  ],
  Trier: [
    { voice: 'kassandra', text: 'Reservierung in Trier: Wir brauchen bitte einen Tisch für dreihundert Personen.' },
    { voice: 'karla', text: 'Das Theater in Trier haben wir nie gefunden. Falls es auftaucht, bitte melden.' },
    { voice: 'weronika', text: 'In Trier hat Adam damals die Kappe umgedreht. Damit er cooler ist.' },
    { voice: 'kassandra', text: 'Kleinanzeigenkunde aus Trier: VB heißt nicht Vogelsberg. Ich habe nachgeschlagen.' },
  ],
  Trondheim: [
    { voice: 'kassandra', text: 'Störungsmeldung aus Trondheim: Der Fahrradlift ist nicht in Betrieb. Bitte schieben Sie.' },
    { voice: 'karla', text: 'Hei Trondheim! Adam sah euren Dom und wollte sofort eine Serie gucken.' },
    { voice: 'william', text: 'Darf ich da parken? Ich bin nur ein deutscher Tourist! Danke, Trondheim!' },
  ],
  Turin: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Turin fährt die Bahn ohne Fahrer. In diesem Auto fährt Mini Adam.' },
    { voice: 'william', text: 'Wo ist das Handy? In der Hose! Die Hose hat keine Taschen! Grüße nach Turin!' },
    { voice: 'karla', text: 'Ciao Turin! Pizza oder Pasta? Der Chat wollte das unbedingt wissen.' },
    { voice: 'weronika', text: 'Ratet mal, welche Stadt ich meine. Kleiner Tipp: Es ist Turin.' },
  ],
  Turku: [
    { voice: 'kassandra', text: 'Kulturtipp: In der Burg Turku stehen zwei Feuerlöscher. Sie sind sehr süß.' },
    { voice: 'karla', text: 'Moi Turku! Ist eure Landschaft echt oder aus Pappmaché? Adam war sich nicht sicher.' },
    { voice: 'weronika', text: 'Liebe Grüße nach Turku. In eurer Burg fehlt ein Geländer. Adam hat es sofort bemerkt.' },
  ],
  Überlingen: [
    { voice: 'kassandra', text: 'Bekanntmachung: Für Überlingen gilt chillige Erkundung. Bitte nicht eskalieren.' },
    { voice: 'karla', text: 'Hallo Überlingen! Euer Brunnen reitet über den Bodensee. Wir nehmen lieber die Straße.' },
  ],
  Uelzen: [
    { voice: 'kassandra', text: 'Programmänderung in Uelzen: Der Besuch bei der Feuerwehr fällt aus. Bitte nichts anzünden.' },
    { voice: 'karla', text: 'Hallo Uelzen! Ja? Ach, nix. Dort nennt man das Nixen: rufen und dann nichts sagen.' },
    { voice: 'william', text: 'Dönertag in Uelzen! Vier fünfzig! Durchgestrichen! Jetzt neu: vier fünfzig!' },
    { voice: 'kassandra', text: 'Kunstauskunft Uelzen: Das ist keine Malkreide. Das ist wirklich Kunst.' },
  ],
  Ulrichstein: [
    { voice: 'kassandra', text: 'Flugsicherung Ulrichstein: Bitte den Luftraum über dem Parkplatz freihalten.' },
    { voice: 'karla', text: 'Drei Stunden auf einem Parkplatz in Ulrichstein. Und es war kein Stau.', anderswo: 'stau' },
  ],
  Vaduz: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Vaduz. Bitte nicht blinzeln. Sonst ist Liechtenstein schon vorbei.' },
    { voice: 'karla', text: 'Grüezi Vaduz! Drei Länder an einem Tag. Ihr wart das mit dem Fürsten.' },
  ],
  Valencia: [
    { voice: 'kassandra', text: 'Sicherheitshinweis für Valencia: Im offenen Bus bitte regelmäßig den Ästen ausweichen.' },
    { voice: 'karla', text: 'Hola Valencia! Einen Magneten, bitte. Magneto. So einfach kann Spanisch sein.' },
    { voice: 'william', text: 'Ast! Kopf runter! Noch ein Ast! Kopf runter! Grüße nach Valencia!' },
    { voice: 'weronika', text: 'In Valencia hat Adam ein Spiel erfunden. Es heißt Pendelipap und passt in jede Hosentasche.' },
  ],
  Valletta: [
    { voice: 'kassandra', text: 'Zur Erinnerung: In Valletta war Silvester schon im Juni. Adam hat sich bedankt.' },
    { voice: 'william', text: 'Hier spricht der Lebemann aus Hamburg! Was für eine wilde Fahrt über Malta!' },
    { voice: 'karla', text: 'In Valletta steht ein wirklich schöner Brunnen. Und mittendrin lag eine Pfandflasche.' },
  ],
  Vancouver: [
    { voice: 'weronika', text: 'Vancouver, euer Briefkasten hatte da wohl seine rebellische Phase.' },
    { voice: 'kassandra', text: 'Die Zeitansage: In Vancouver geht die Dampfuhr falsch. Bitte pünktlich zu spät kommen.' },
    { voice: 'kevin', text: 'Ein Hüpfkästchen in Vancouver! Adam hat das nie verstanden! Ich zeig euch das!' },
    { voice: 'karla', text: 'Hello Vancouver! Tschüss, tschüss, tschüss. Mehr Deutsch braucht ihr nicht.' },
  ],
  Vatikanstadt: [
    { voice: 'karla', text: 'Ciao Vatikanstadt! Ein bisschen unseriös, aber mit Liebe gemacht. Das ist SkylineTV LIVE.' },
    { voice: 'kassandra', text: 'Meldung an die Vatikanstadt: Es naht ein seriöser Dokumentarfilmer aus Deutschland.' },
    { voice: 'weronika', text: 'Gut zu wissen: Die Schweizergarde kommt wirklich aus der Schweiz. Adam hat extra nachgefragt.' },
  ],
  Veitsbronn: [
    { voice: 'william', text: 'Hallo! Wir sind das Internet! Grüße nach Veitsbronn!' },
    { voice: 'kassandra', text: 'Restauranttipp: In Veitsbronn hatte Adam ein Restaurant. Der Koch war ein Automat.' },
    { voice: 'karla', text: 'Hallo Veitsbronn! Die Dinosaurier im Hintergrund denkt ihr euch bitte dazu.' },
  ],
  Vilnius: [
    { voice: 'kassandra', text: 'Hinweis für Vilnius: Für die Toilette bitte zuerst eine Soße kaufen.' },
    { voice: 'william', text: 'Wo ist der Code? Wo ist der Code für die Toilette? Grüße nach Vilnius!' },
    { voice: 'karla', text: 'Labas Vilnius! Ein Tomatensaft, zwei Strohhalme. Adam hat euch was ausgegeben.' },
  ],
  Vohenstrauß: [
    { voice: 'kassandra', text: 'Amtliche Mitteilung für Vohenstrauß: Rückkehrer vom Angelcamp bitte alle Fische anmelden.' },
    { voice: 'karla', text: 'Hallo Vohenstrauß! Erst kam Adam mit Europa vorbei, dann mit der Angel.' },
  ],
  'Volente (Texas)': [
    { voice: 'kassandra', text: 'Sicherheitshinweis für Volente: An der Seilrutsche bitte vorwärts. Adam kam rückwärts an.' },
    { voice: 'william', text: 'Ich drehe mich! Ich drehe mich schon wieder! Howdy Volente!' },
    { voice: 'karla', text: 'Howdy Volente! Über hundert Sachen an einem Seil. Und das war kein Navi-Fehler.' },
  ],
  Volkmarsen: [
    { voice: 'kassandra', text: 'Hinweis für Volkmarsen: Der Brunnen ist sauer. Bitte nicht persönlich nehmen.' },
    { voice: 'karla', text: 'Hallo Volkmarsen! Von euch ging es spontan und live bis nach Werl. Einfach so.' },
  ],
  Wächtersbach: [
    { voice: 'kassandra', text: 'Servicehinweis für Wächtersbach: Die Popcornmaschine ist nur für den Hausgebrauch. Eigentlich.', anderswo: 'geladen' },
    { voice: 'william', text: 'Popcorn geht! Staubsaugen geht! Alles an der Ladesäule! Grüße nach Wächtersbach!', anderswo: 'geladen' },
  ],
  Wacken: [
    { voice: 'william', text: 'Wacken! Wacken! Wacken! Das funktioniert ja wirklich!' },
    { voice: 'kassandra', text: 'Entwarnung: In Wacken fehlt keine Kuh. Bitte trotzdem noch einmal zählen.' },
    { voice: 'karla', text: 'Moin Wacken! Das war jetzt ein dezentes Hallo. Das könnt ihr viel lauter.' },
    { voice: 'weronika', text: 'Hallo Wacken. Adam hat bei euch Rasen gemäht. Es sah danach sehr gut aus.' },
    { voice: 'kevin', text: 'Aufwacken! Inwacken! Umwacken! Grüße nach Wacken!' },
  ],
  Waldbreitbach: [
    { voice: 'kassandra', text: 'Spielregel aus Waldbreitbach: Wer im Januar Weihnachtsbäume wirft, nimmt vorher die Kugeln ab.' },
    { voice: 'william', text: 'Drei! Zwei! Eins! Weihnachtsbaum! Grüße nach Waldbreitbach!', when: 'advent' },
  ],
  Walldorf: [
    { voice: 'kassandra', text: 'Liebe Fluggäste in Walldorf: Dieser Flug bleibt am Boden. Bitte im Park Platz nehmen.' },
    { voice: 'karla', text: 'Hallo Walldorf! Ein Donnerstag live im Park am Flughafen. Wer braucht da noch Urlaub?' },
  ],
  Warder: [
    { voice: 'kassandra', text: 'Kopernikus und Hannelore, bitte zum Trog. Grüße nach Warder.' },
    { voice: 'kevin', text: 'Ein Schwein heißt Hannelore! Und eins heißt Kopernikus! Ich will nach Warder!' },
    { voice: 'karla', text: 'Moin Warder! Schöne Grüße an das Zicklein. Es ist bestimmt schon groß.' },
  ],
  Warschau: [
    { voice: 'kassandra', text: 'Achtung, Achtung. Warschau. Die Meerjungfrau am Brunnen ist bewaffnet. Bitte nett grüßen.' },
    { voice: 'william', text: 'Flipper! Flipper! Extraball! Grüße nach Warschau!' },
    { voice: 'karla', text: 'Cześć Warschau! Erst der Kulturpalast, dann das Flippermuseum. Guter Plan, Adam.' },
  ],
  Warstein: [
    { voice: 'kassandra', text: 'Flugsicherung: Über Warstein verlor die Zuckerdose an Höhe. Es war nur ein Ballon.' },
    { voice: 'william', text: 'Das Teil hebt ab! Das Teil hebt schon ab! Grüße nach Warstein!' },
    { voice: 'karla', text: 'In Warstein hat Adam beim Ballon geholfen. Es war leider die falsche Tasche.' },
    { voice: 'weronika', text: 'Vorschlag für Warstein: Was haltet ihr von Hüpfen auf drei? Im Ballon wollte keiner.' },
    { voice: 'kevin', text: 'Passen zwölftausend Leute in einen Ballon? Adam hat es in Warstein ausprobiert!' },
  ],
  Weeze: [
    { voice: 'william', text: 'Alarm! Alarm! Ach so, da ist ja der Flughafen! Grüße nach Weeze!' },
    { voice: 'karla', text: 'In Weeze hat Adam zum Spaß den Chat geheiratet. Die Braut war wunderschön.' },
    { voice: 'kassandra', text: 'Achtung, Achtung. Flughafen Weeze. Bitte nicht grundlos Alarm rufen. Auch nicht live.' },
    { voice: 'weronika', text: 'In Weeze schiebt ein kleiner Wagen das ganze Flugzeug. Adam wusste das jahrelang nicht.' },
    { voice: 'kevin', text: 'Gibt es bei der Feuerwehr in Weeze eine Rutschstange? Nein? Schade!' },
  ],
  Weimar: [
    { voice: 'kassandra', text: 'Bekanntmachung: In Weimar geht Weihnachten bis in den Januar. Bitte weiter naschen.', when: 'advent' },
    { voice: 'karla', text: 'Hallo Weimar! Bei euch darf man auch im Januar noch fröhliche Weihnachten wünschen.' },
  ],
  Weingarten: [
    { voice: 'kassandra', text: 'Verbrauchertipp für Weingarten: Bitte beim Kerzenkauf Maß halten. Adam konnte es nicht.' },
    { voice: 'karla', text: 'Hallo Konstanz! Nein, Moment. Hallo Weingarten! Das ist Adam auch passiert.' },
    { voice: 'kevin', text: 'In Weingarten war Feiertag und nebenan nicht! Keine Schule! Ich will da hin!' },
    { voice: 'william', text: 'Taxi! Taxi! Taxi! Das wird eine Taxi-Polonaise! Grüße nach Weingarten!' },
  ],
  Werl: [
    { voice: 'kassandra', text: 'Kochtipp aus Werl: Der Brunnen erinnert an Salz. Bitte nicht nachwürzen.' },
    { voice: 'karla', text: 'Hallo Werl! Adam kam mal ganz spontan bei euch an. Der Chat saß mit im Auto.' },
  ],
  Werne: [
    { voice: 'kassandra', text: 'Kochtipp aus Werne: Erst das Müsli, dann die Milch. Das wurde live geklärt.' },
    { voice: 'weronika', text: 'In Werne wurde die Sprachbox im Café vergessen. Deshalb reden wir jetzt doppelt.' },
    { voice: 'william', text: 'Zweiunddreißig Sorten Müsli! In einem Café! Grüße nach Werne!' },
  ],
  Wetzlar: [
    { voice: 'kassandra', text: 'Programmhinweis: In Wetzlar war Adam als Erster weltweit gestochen scharf.' },
    { voice: 'karla', text: 'Aus Wetzlar kam der schärfste Stream der Welt. Ganz ohne Soße.' },
  ],
  Wieda: [
    { voice: 'william', text: 'Ey Party People! Da sind wir Wieda!', when: 'drin' },
    { voice: 'kassandra', text: 'Verkehrsmeldung aus Wieda: Auf dem Bienenpfad haben Bienen immer Vorfahrt.' },
    { voice: 'karla', text: 'Hallo Wieda! Adam hat bei euch einen Löffel geschenkt bekommen. Jetzt fehlt nur die Suppe.' },
  ],
  Wien: [
    { voice: 'weronika', text: 'Rätsel für Wien: Wie heißen die Frankfurter in Frankfurt? Wiener.' },
    { voice: 'william', text: 'Gratis Süßigkeiten! Gratis Süßigkeiten! Grüße nach Wien!' },
    { voice: 'kassandra', text: 'Verbrauchertipp für Wien: Wer am Naschmarkt ein Kilo will, bekommt zwei. Bitte Tüten mitbringen.' },
    { voice: 'karla', text: 'Servus Wien! Damals kam extra eine Stimme aus Österreich in den Stream. Ich übe noch.' },
  ],
  Wiesbaden: [
    { voice: 'kassandra', text: 'Bekanntmachung aus Wiesbaden: Ab sofort kostet jede Fahrt nur einen Euro. War Spaß.' },
    { voice: 'william', text: 'Bingo! Bingo! Doch nicht! Grüße nach Wiesbaden!' },
    { voice: 'weronika', text: 'Psst, Wiesbaden. Beim Entenrennen hat der Taucher geschoben. Ich habe nichts gesehen.' },
    { voice: 'karla', text: 'Der Kochbrunnen in Wiesbaden heißt nicht nur so. Bitte erst pusten.' },
    { voice: 'kevin', text: 'Beim Entenrennen in Wiesbaden hatte bestimmt eine Ente einen Motor drin! Ich hab das gesehen!' },
  ],
  Wilhelmshaven: [
    { voice: 'kassandra', text: 'Fahrplanauskunft Wilhelmshaven: Der Bus hat zu. Bitte nehmen Sie einen anderen.' },
    { voice: 'william', text: 'Schöner Brunnen! War aber aus! Aus! Aus! Grüße nach Wilhelmshaven!' },
    { voice: 'karla', text: 'Moin Wilhelmshaven! Gewählt wurde damals der Jadebusen. Ihr wart die Stadt daneben.' },
    { voice: 'weronika', text: 'Schätzfrage in Wilhelmshaven. Wie viele Menschen begegnen uns gleich? Mein Tipp: minus einer.', when: 'drin' },
  ],
  Witzenhausen: [
    { voice: 'kassandra', text: 'Wetterbericht für Witzenhausen: Im Juli fliegen die Kirschkerne tief. Bitte Fenster schließen.' },
    { voice: 'william', text: 'Und er spuckt! Weit! Weiter! Kirschkern! Grüße nach Witzenhausen!' },
  ],
  Wolfsburg: [
    { voice: 'kassandra', text: 'Einladung nach Wolfsburg: Mini Adam möchte mit Ihnen Fußball spielen. Kommen Sie zahlreich.' },
    { voice: 'weronika', text: 'Hört mal, Wolfsburg. Euer Wind hat eine gute Eigenschaft. Er weht nur in eine Richtung.' },
    { voice: 'karla', text: 'Erst Malta, dann Valencia, dann Wolfsburg. Das nannte Adam konsequent.' },
    { voice: 'william', text: 'Fünf zu zwei verloren! Aber erfolgreich verloren! Grüße nach Wolfsburg!' },
    { voice: 'kassandra', text: 'Kassandra an Wolfsburg: Adam hat mich extra entwickelt. Ich brauche noch Entwicklungshilfe.' },
    { voice: 'kassandra', text: 'Wolfsburg. Dies ist Privatgelände. Deshalb gehen so viele Leute öffentlich durch.' },
  ],
  Worms: [
    { voice: 'kassandra', text: 'Verkehrsmeldung für Worms: Am Brunnen steht Siegfried. IceDrache bitte einmal außen herum.' },
    { voice: 'karla', text: 'In Worms lief Adam unter der Brücke los und war oben schon in Hessen.' },
    { voice: 'weronika', text: 'Liebes Worms. Auch in schweren Zeiten müssen die Brunnen richtig laufen. Das ist BrunnenTV.' },
  ],
  Wuppertal: [
    { voice: 'kassandra', text: 'Fundbüro Wuppertal: Das Video von damals hängt noch in der Schwebebahn.' },
    { voice: 'karla', text: 'In Wuppertal stieg Adam kurz aus, um seiner eigenen Kamera zu winken.' },
    { voice: 'william', text: 'Stuttgart! Wuppertal! Berlin! Hamburg! Grüße an die Fans in Mexiko!' },
  ],
  'Wurster Nordseeküste': [
    { voice: 'kassandra', text: 'Verkehrsmeldung: An der Wurster Nordseeküste gilt nachts Dinoschutz. Bitte leise fahren.', anderswo: 'spaet' },
    { voice: 'william', text: 'Sie ist die einzige Kandidatin! Sie ist weiter! Ruft trotzdem an! Grüße an die Nordsee!' },
    { voice: 'karla', text: 'Moin Wurster Nordseeküste! Fischer, Fischer, wie tief ist das Wasser? Adam hat es gelernt.' },
    { voice: 'kevin', text: 'Wie viele H hat Kuh? Eins! Das war am Deich die Prüfungsfrage! Ich hab bestanden!' },
  ],
  Würzburg: [
    { voice: 'kassandra', text: 'Verkehrsmeldung aus Würzburg: Am Steuer ist ein Pyjama erlaubt. Adam hat das geprüft.', anderswo: 'spaet' },
    { voice: 'karla', text: 'Adam bekam eine Tasche aus Würzburg geschenkt. Mit Bürste. Eine sehr schöne Bürste.' },
  ],
  Wurzen: [
    { voice: 'kassandra', text: 'Meldung aus Wurzen: Das Tierheim bekam einen eigenen Stream. Wuff. Ende der Durchsage.' },
    { voice: 'karla', text: 'Der Marktbrunnen in Wurzen gehört einem Dichter. Da reimt sich sogar das Wasser.' },
  ],
  Wüstenrot: [
    { voice: 'kassandra', text: 'Wüstenrot. Der Herr mit drei Kindern und zwei Atomkraftwerken bitte zur Information.' },
    { voice: 'william', text: 'Saft für alle! Adam hat viel zu viel gekauft! Saft für alle! Grüße nach Wüstenrot!' },
    { voice: 'karla', text: 'Das Museum in Wüstenrot macht im Oktober zu. Adam kam im Oktober.' },
  ],
  'Wyk auf Föhr': [
    { voice: 'kassandra', text: 'Hinweis für Wyk auf Föhr: Bei Drohnen bitte nach oben winken. Der Chat winkt zurück.' },
    { voice: 'karla', text: 'Moin Föhr! Adam war zweimal live auf eurer Insel. Einmal sogar mit der Drohne.' },
  ],
  Zernez: [
    { voice: 'kassandra', text: 'Reisehinweis für Zernez: Nach Livigno bitte weiterfahren. Das hat Adam auch so gemacht.' },
    { voice: 'karla', text: 'Allegra Zernez! Beim Road Trip waren mehr Partypeople im Stream als Leute bei euch im Dorf.' },
  ],
  Zgorzelec: [
    { voice: 'weronika', text: 'Grüße nach Zgorzelec. Von Görlitz ist es nur ein Hüpfer. Adam ist gehüpft.' },
    { voice: 'karla', text: 'Dzień dobry Zgorzelec! Ein Stream, zwei Länder. Und der Chat brauchte nur ein Handy.' },
  ],
  Zilshausen: [
    { voice: 'kassandra', text: 'Verkehrsmeldung: In Zilshausen rollen Murmeln durch den Wald. Die Murmeln haben Vorfahrt.' },
    { voice: 'kevin', text: 'Eine Murmelbahn im Wald! In Zilshausen! Warum hat mir das keiner gesagt!' },
  ],
  'Zinnwald-Georgenfeld': [
    { voice: 'weronika', text: 'Das Satelliten-Internet in Zinnwald-Georgenfeld machte damals Geräusche. Ich war das nicht.' },
    { voice: 'karla', text: 'In Zinnwald-Georgenfeld holte Adam sich das Internet aus dem Weltall.', anderswo: 'starlink netz' },
  ],
  Zürich: [
    { voice: 'kassandra', text: 'Amtliche Mitteilung an Zürich: Wir entschuldigen uns in aller Ausführlichkeit als Deutsche.' },
    { voice: 'william', text: 'Das Riesenrad ist Lava! Zehn! Neun! Acht! Grüße nach Zürich!' },
    { voice: 'karla', text: 'Grüezi Zürich! Adam hängte bei euch hinter jedes Wort ein Li. Schönes Brünnli!' },
    { voice: 'weronika', text: 'In Zürich hat Adam moin gesagt. Keiner hat geantwortet. Vielleicht waren es Statisten.' },
  ],
};
