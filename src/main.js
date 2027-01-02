// Mini Adam – Navi ferngesteuert BrunnenTV XXL
// Hauptprogramm: Renderer, Bildkomposition (Welt → Regentropfen/Effekte → Cockpit), Kameras
// (Cockpit, Drohne, Szenen), Zustände und Menüs.
// (zuerst: Der Fehlerkasten sieht so auch Fehler beim Aufbau der übrigen Module)
import { FAR_LAYER } from './world/farshadow.js';
import { reportError } from './ui/errorbox.js';
import { bildrate } from './ui/bildrate.js';
import * as THREE from 'three';
import { schneeEntlang } from './world/temperatur.js';
import { curveTable, curveAt, cloudSunAt, regenlicht, sunUniforms } from './curve.js';
import { SPIEGEL, installSpiegelRender, secLinks, abblende } from './world/spiegel.js';
import { installSparsam } from './world/sparsam.js';
import { installBlickfeld } from './world/blickfeld.js';
import { seiten } from './map/linksverkehr.js';
import { schriftSpiegeln } from './schrift.js';
import { Course, MapPlanner } from './game/course.js';
import * as mapGraph from './map/graph.js';
import * as mapShapes from './map/shapes.js';
import { sectionWater } from './map/crossings.js';
import { setMaxAnisotropy } from './textures.js';
import { nassBei, Road } from './world/road.js';
import { XxlWorld, ROAD_OPTS } from './world/xxl/world.js';
import { FANG_LAYER } from './world/xxl/fangboden.js';
import { Gegenverkehr } from './world/xxl/gegenverkehr.js';
import { camerasAlong } from './world/xxl/blitzer.js';
import { Sky } from './world/sky.js';
import { Scenery } from './world/scenery.js';
import { CurveSigns, gridBusy, profileLayout } from './world/kit/curvesigns.js';
import { cityKit, naviLayout } from './world/xxl/towns.js';
import { PopStand, POP_STAND } from './world/xxl/popstand.js';
import { BUCHT, STOP } from './world/xxl/charge.js';
import { Traffic } from './world/traffic.js';
import { fremdeFolien } from './models/aufschriften.js';
import { prewarmVehicles, setVehicleGround } from './models/vehicles.js';
import { buildTesla } from './models/tesla.js';
import { Cockpit } from './cockpit/cockpit.js';
import { Facecam } from './cockpit/facecam.js';
import { AutoViews, AUTO_MIRROR } from './autoquality.js';
import { Windshield, createCompositeMaterial } from './fx/windshield.js';
import { Rain } from './fx/rain.js';
import { Daecher, TROCKEN_SICHT } from './world/dach.js';
import { Audio } from './audio.js';
import { Speech } from './speech.js';
import { Input, bildDauer, stepTimes, menuPadState, padRoll } from './input.js';
import { aktion } from './game/aktion.js';
import { TouchControls, TOUCH_BUTTONS, zeigeAktion } from './ui/touch.js';
import { driveSettings, playerOptions, IS_TOUCH } from './ui/drive-settings.js';
import { speicherAnzeige, speicherToast } from './ui/speicherhinweis.js';
import { bindSeitenMass } from './ui/seitenmass.js';
import { emojisErsetzen } from './ui/emoji.js';
import { showDriveHint, driveHintTick, kurzTipp, showTip } from './ui/drive-hint.js';
import { Jolt } from './fx/jolt.js';
import { TeslaDamage } from './models/damage-fx.js';
import { CabinDamage } from './cockpit/damage-cabin.js';
import { loadSave, resetSave, refundMegafon, megafonNoteSeen, loadPictures, SAVE_KEY } from './save.js';
import { Game, abspannFahrt } from './game/game.js';
import { Radio } from './radio.js';
import { WAVE } from './game/wave.js';
import { CHASSIS } from './game/chassis.js';
import { Fahrbahn } from './game/fahrbahn.js';
import { FRIST } from './game/frist.js';
import { bridgesOf } from './world/xxl/bridges.js';
import { Pickups } from './game/pickups.js';
import { zweiklang } from './game/studio.js';
import { UI, hudTacho } from './ui/ui.js';
import { Menus } from './ui/menus.js';
import { bindFullscreenKey, onFullscreenChange } from './ui/fullscreen.js';
import { loadKeyLayout } from './ui/controls.js';
import { SHOP, UPGRADE_LIMITS, shopPrice, canBuy, RADIO_ANSAGE } from './data.js';
import { loadLandscape } from './map/landscape.js';
import { upcomingStart, useStart, chooseStart } from './game/starts.js';
import { setRoadAhead, setTownLayout, setBridgeReach, setBandReach, setWorks, setEpisodeDone } from './map/roadahead.js';
import { recordVisit } from './ui/mapscreen.js';
import { verenaPruefen } from './verena.js';
import { albumBadges } from './ui/album.js';
import { thinLine } from './ui/routemap.js';
import { clamp, fmtClock, ohneWurf } from './util.js';
import { START_MINUTEN, tageslicht } from './game/tageszeit.js';
import { setSceneContext } from './scenes/context.js';
import { chargeRun, chargeBegin, chargeTitle, chargeStep, streamStart, liveOff, chargeGreet } from './scenes/start.js';
import { STOP_CTL, STOP_FADE, stopRun, stopPose, stopTick, stopPlace, hookStop } from './scenes/stop.js';
import { tvRun, tvTick, tvPlace, tvHorn, hookTv } from './scenes/tv.js';
import { kgRun, kgBegin, kgTick, kgPlace } from './scenes/kaugummi.js';
import { mkRun, mkBegin, mkTick, mkPlace, mkLicht } from './scenes/marktkauf.js';
import { carMatrix, carPos, carQuat, carEuler, ONE, tmpV, tmpV2, drone, chassis, lookAhead, UP_AXIS, RIGHT_AXIS, updateCarMatrix, updateLookAhead, speedFov, resetKameras, setFov, NAH, fitFov, fahrtBeginn, createOrbit, placeDrone, lerpKeys, placeScene } from './main/kameras.js';
import { adamDo, adamMood, waveAtWalkers, adamFrame } from './main/mimik.js';
import { restartTips, tipsTick } from './main/tipps.js';
import { initBild, ALBUM_PIC, requestPhoto, setFacecamBox, renderFrame, takeAlbumShot } from './main/bild.js';
import { xxlLimits, xxlNav, xxlScreenNav, xxlScreenRoad, xxlStart, xxlSignShear, xxlStep, xxlAuto } from './main/fahrt.js';
import { warmBeginnen, warmFertig, warmSchritt, warmTitel, warmZuEnde } from './main/aufwaermen.js';
import { installPruefstand } from './main/pruefstand.js';
import { Tabs } from './main/tabs.js';
import { Wach } from './main/wach.js';
import { farbpufferPruefen, bildZiel } from './farbpuffer.js';
import { kargeGrafik } from './karg.js';

// Ladezeit: Marken für die Messung (performance.mark ma:…, zu lesen mit performance.getEntriesByType('mark')): alle
// Module ausgewertet
performance.mark('ma:main');

const QUALITY = {
  hoch: { pr: 1.5, msaa: 4, shadows: true, shadowSize: 2048, mirrorEvery: 1 },
  mittel: { pr: 1.0, msaa: 4, shadows: true, shadowSize: 1024, mirrorEvery: 2 },
  niedrig: { pr: 0.75, msaa: 0, shadows: false, shadowSize: 1024, mirrorEvery: 3 },
};
const DEBUG = /[?&]debug/.test(location.search);
const save = loadSave();
// Die Einstellungen dieses Tabs: Sie gelten, sobald der Spielstand beim Laden fertig gelesen und geschrieben ist (unten).
// Bis dahin null, denn schon beim ersten Schreiben kann der Stand eines anderen Tabs dazukommen (main/tabs.js reload)
let settings = null;
// Scheitert Speichern, sagt es auf Handy und Tablet außerhalb der Menüs ein kurzer Hinweis oben statt der Zeile unten
// rechts, wo dort die Pedale liegen (src/ui/speicherhinweis.js; schon vor dem ersten Schreibvorgang gleich hier)
speicherAnzeige({ touch: IS_TOUCH });
// quer im Browser ist ein Handy oft zu niedrig für die Anzeigen (ui/seitenmass.js; vor allem, was die Größe des Fensters
// liest oder auf resize hört: Es rechnet dann gleich mit der richtigen)
bindSeitenMass();
// Windows 10 und ältere Handys kennen die neueren Emojis nicht
emojisErsetzen();
// dieser Tab: Zwei Tabs teilen sich den Spielstand, und eine Seite kann mitten im Stream enden (main/tabs.js; die
// Rückrufe laufen erst nach dem Start, dann gibt es Spiel und Menüs)
const tabs = new Tabs(save, {
  hooks: {
    open: () => streamOpen(),
    interim: () => game.interim(),
    settings: () => settings,
    endHere: () => {
      game.end('tab');
      bookRun(game.over);
      if (paused) resume();
    },
    booked: () => menus.refresh('title'),
  },
});
// (jeder Schreibvorgang geht durch tabs: Er liest vorher neu, wenn ein anderer Tab seither geschrieben hat, und führt
// zusammen – main/tabs.js write. Der erste steht für alles, was der Start am Spielstand ändert: So gilt es auch für einen
// Stand, der erst in diesem Augenblick eintrifft, #540)
let startId = tabs.write(() => {
  // Das Megafon gehört jetzt zur Ausstattung: Wer es gekauft hatte, bekommt den Preis einmal zurück (save.js); der Titel
  // sagt es bis zum ersten Besuch im Shop (save.megafonNote), der Shop dann in dieser Sitzung (shopRefund)
  refundMegafon(save);
  // Endete die Seite zuletzt mitten im Stream (Tab zu, neu geladen, Absturz, Handy-Akku), bucht der Start ihn: Der Titel
  // sagt bis zur nächsten Fahrt, was er gebracht hat (save.streamNote)
  // (… aber nicht, solange er in einem anderen Tab noch läuft: Den bucht jener Tab selbst – main/tabs.js)
  tabs.recover();
  // Startort des nächsten Streams (game/starts.js): zufällig gezogen, nie der vom letzten Mal, oder auf der Karte gewählt;
  // im Titel wartet der Wagen schon dort
  return upcomingStart(save);
});
settings = save.settings;
let shopRefund = 0;
let mapHudT = 0; // die Navi-Zeile des HUD folgt der Fahrt viermal je Sekunde
let turnIns = null; // ihre letzte Ansage (NavModel.instruction), auch für die Tipps der ersten Minuten

// ---------------------------------------------------------------------------
const app = document.getElementById('app');
const loadingEl = document.getElementById('loading');
let tempoFeel = true; // Tempo-Gefühl aus den Fahr-Einstellungen (applyDrive, speedFov)

// Das Bild der Welt entsteht in einer Textur. Ist es größer, als der Browser sie erlaubt (karg.js), bleibt die Welt schwarz:
// Dort zählt höchstens die Punktdichte, mit der es hineinpasst. Jedes echte Gerät erlaubt genug.
let kante = Infinity;
const dichte = () => Math.min(window.devicePixelRatio || 1, kante / Math.max(window.innerWidth, window.innerHeight));
function qualityPreset() {
  const q = settings.quality;
  if (q === 'auto') return { ...QUALITY.hoch, pr: Math.min(dichte(), 1.25), auto: true };
  return { ...(QUALITY[q] || QUALITY.mittel), pr: Math.min(dichte(), (QUALITY[q] || QUALITY.mittel).pr) };
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  loadingEl.innerHTML = '<div class="load-card"><h1>Mini Adam</h1><p>WebGL konnte nicht gestartet werden. Bitte eine aktuelle Version von Google Chrome verwenden und die Hardware-Beschleunigung einschalten.</p></div>';
  // (die Tafel sagt es schon: errorbox.js legt nicht noch den Fehlerkasten mit dem englischen Wortlaut darüber)
  if (e instanceof Error) e.gemeldet = true;
  throw e;
}
if (kargeGrafik(renderer)) console.warn('Mini Adam: Der Browser begrenzt die Grafik (Schutz vor Fingerabdrücken), die Shader rechnen sparsamer');
kante = renderer.capabilities.maxTextureSize;
let quality = qualityPreset();
let pixelRatio = quality.pr;
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
// Tonemapper AgX mit Belichtung 1,2 (Stylized 3D, Paket P1; Entscheidung D1 des Eigentümers vom 09.12.2026). AgX hält
// die Tiefen offen, wo ACES sie zulaufen ließ (im Regen war fast ein Fünftel des Cockpits schwarz), und nimmt sehr
// satten Farben wie dem Wiesengrün die Spitze. So rechnet das Cockpit; das Bild der Welt rechnet AgX mit einem eigenen
// Look für Kontrast und Farbtiefe (fx/tonwerte.js, Nachjustierung nach Stufe 1), weil AgX allein es grau und flau ließ.
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = quality.shadows;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.domElement.id = 'view';
app.prepend(renderer.domElement);
// Farbpuffer in halben Gleitkommazahlen für die Render-Ziele der Bilder: Fehlen sie, zeichnen diese in 8 Bit, Fangboden
// und Umgebungsbild bleiben aus, statt dass die Welt schwarz bleibt (farbpuffer.js; Audit 9, Befund BR6, 16.12.2026)
if (!farbpufferPruefen(renderer)) console.warn('Mini Adam: Grafik ohne EXT_color_buffer_float/_half_float – Bilder in 8 Bit, ohne Fangboden und Umgebungsbild');
// Grafikkarte zurückgesetzt (Treiber, Energiesparen, zu viele Tabs): three.js wartet auf den neuen Kontext und lädt
// danach alles von selbst wieder hoch. Bis dahin bleibt das Bild stehen – also hält das Spiel an, statt blind
// weiterzufahren; weiter geht es wie nach jeder Pause, aber erst mit dem neuen Kontext. (Audit 8, Befund UT-1,
// 16.12.2026: pause() wirkt nur in der Fahrt – ging der Kontext in der Startszene verloren, übergab sie an den Spieler,
// und der Wagen fuhr ohne Bild los; „Weiter“ gab die Fahrt auch frei, solange der Kontext fehlte. Jetzt merkt sich
// ctxLost den Verlust: toDrive hält dann sofort an, resume wartet auf webglcontextrestored)
// (Audit 11, Befund B5, 18.12.2026: Gab der Browser den Kontext nie zurück – Chrome sperrt WebGL für die Seite nach
// wiederholten Abstürzen der Grafik –, stand das Pausenmenü da, „Weiterfahren“ tat nichts, und nichts sagte, warum.
// Jetzt sagt das Pausenmenü, dass die Grafik zurückgesetzt wurde, und nach GRAFIK_WARTEN ms ohne Rückkehr, dass
// Neuladen hilft – der Zwischenstand ist dann frisch gespeichert, Neuladen bucht den Stream.)
const GRAFIK_WARTEN = 5000;
let ctxLost = false;
let ctxAlt = false;
let ctxTimer = 0;
const grafikHinweis = () => {
  if (menus.current === 'pause') menus.refresh('pause');
};
renderer.domElement.addEventListener('webglcontextlost', () => {
  ctxLost = true;
  ctxAlt = false;
  clearTimeout(ctxTimer);
  ctxTimer = setTimeout(() => {
    ctxAlt = true;
    storeInterim();
    grafikHinweis();
  }, GRAFIK_WARTEN);
  pause();
  grafikHinweis();
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  ctxLost = false;
  ctxAlt = false;
  clearTimeout(ctxTimer);
  grafikHinweis();
});
setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

// --- Welt ----------------------------------------------------------------------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, NAH.szene, 3200);
const cockpitCam = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.012, 20);
// Seitenverhältnis wie das Innenspiegelglas (0,245 × 0,072 m), damit nichts verzerrt wird
const rearCam = new THREE.PerspectiveCamera(21, 0.245 / 0.072, 0.6, 700);
const photoCam = new THREE.PerspectiveCamera(24, 16 / 9, 0.2, 900);
// den Fangboden unter den Falten enger Kurven (xxl/fangboden.js) zeichnen nur Hauptbild und Fotos, nicht die kleinen
// Bilder von Spiegel, Rückfahrkamera und Seitenfenster
camera.layers.enable(FANG_LAYER);
photoCam.layers.enable(FANG_LAYER);
// Formen der Ferne (world/rowcull.js FORMEN): Das kleine Bild im Spiegel wechselt früher zur gröberen Form
rearCam.userData.rowLod = 'spiegel';

const sky = new Sky(renderer, scene, { shadows: quality.shadows, shadowSize: quality.shadowSize });
sky.far.setSize(quality.shadows ? quality.shadowSize : 0);
// Linksverkehr (world/spiegel.js): in GB, IE, MT und JP zeichnen alle Kameras der Welt seitenverkehrt, die weite
// Schattenkarte der Landschaft nicht
installSpiegelRender(renderer, scene, (cam) => cam === sky.far.camera);
// leere Netze gar nicht erst vorbereiten, ein Programm je Art von Netz (world/sparsam.js)
installSparsam(renderer);
// was eine Kamera nicht sehen kann, zeichnet sie nicht (world/blickfeld.js)
installBlickfeld(renderer);
const road = new Road(scene, ROAD_OPTS);
const scenery = new Scenery(scene);
// die Welt der Reise (src/world/xxl): Autobahnen, Ausfahrten, Rampen, Landstraßen und Orte aus der echten Karte
const xxl = new XxlWorld({ scene, road, scenery });
scenery.raten = xxl.raten;
// die große Karte der Reise zeigt die BrunnenTV-Folgen des Albums als Abzeichen (goldene Ringe, Zähler)
albumBadges(save);
const rain = new Rain(scene);
// Dächer über der Fahrbahn (world/dach.js): Darunter fällt kein Regen, und auf die Scheiben kommen keine neuen Tropfen.
// dachCover: wie sehr der Wagen gerade darunter steht (0 … 1), seitenRegen: Regen auf den Seitenscheiben der Facecam
// (folgt dem weich: Die Tropfen dort trocknen ab bzw. kommen wieder, statt zu verschwinden)
const daecher = new Daecher();
// (ein Auftrag für alle Bilder: ohne neue Felder je Bild)
const dachQuellen = { sections: undefined, anschluesse: undefined, scenery, towns: null, path: null, lo: 0, hi: 0, s: 0, x: 0 };
let dachCover = 0;
let seitenRegen = 0;
const traffic = new Traffic(scene, rain);
// Gegenverkehr auf Orts- und Landstraßen (eigener kleiner Vorrat und eigener Zufall – der Bereich „gegenverkehr“, mit dem
// Stream gesät –, gesetzt wie der Verkehr: xxlStep)
const gegen = new Gegenverkehr(scene);
const pickups = new Pickups(scene);
const tesla = buildTesla();
// Schaden außen: Dellen, Schrammen, Pflaster, Leuchten, Dampf (baut nur neu, wenn sich der Schaden ändert)
const teslaDamage = new TeslaDamage(tesla.damageHooks);
scene.add(tesla.root);
// die Innenraumleuchte steht neben dem Wagen in der Szene (models/tesla.js: gleiche Zahl Lichter in jedem Durchgang)
scene.add(tesla.cabinLight, tesla.cabinLight.target);
// wie Sonne und Himmel auch auf der Ebene der weiten Schattenkarte: three.js übersetzt die Programme der feinen
// Schattenkarte mit den Lichtern des Durchgangs davor (sky.js), und der ist oft der der weiten Karte
tesla.cabinLight.layers.enable(FAR_LAYER);
const cockpit = new Cockpit();
// letzter Karosserie-Punkt vom Fahrerplatz aus: Haube springt vorn auf und zittert, Dampf, ab und zu ein Ruckeln
const cabinDamage = new CabinDamage(cockpit, tesla.damageHooks);
// Facecam (unten links in der Cockpit-Ansicht): eigenes kleines Studio mit eigenem Mini Adam am gleichen Lenkrad
const facecam = new Facecam();
facecam.setWheel(tesla.adam.wheel.m, tesla.adam.wheel.r);
// Cockpit und Facecam nehmen das Umgebungsbild des Himmels, vom ersten Bild an und nach jedem Wetterwechsel – beide über
// denselben Weg. (Code-Audit 11 R43-L1, 20.12.2026: Anfangs bekam es nur das Cockpit; die Facecam erst beim ersten
// Wetterwechsel, sky.updateEnv. Bis dahin fehlte ihrem Mini Adam das Himmelslicht auf Augen und Plüsch, und dann
// übersetzte three.js mitten in der Fahrt fünf Programme neu – ein Ruckler, den das Aufwärmen verhindern soll.)
// (ohne Farbpuffer in Gleitkomma gibt es kein Umgebungsbild: world/sky.js updateEnv)
sky.onEnv = (tex) => {
  cockpit.setEnvironment(tex);
  facecam.scene.environment = tex;
};
sky.onEnv(sky.envTarget ? sky.envTarget.texture : null);
// Verlauf der Straße: Die Welt entwirft ihn aus der Karte (MapPlanner) für die Abschnitte ihrer Fahrt (courseTrip =
// xxl.trip, siehe xxlStart): Autobahn, Landstraße und Ortszufahrt biegen und steigen, wie die Karte sie zeigt; rund um
// Ausfahrten, Einfädelpunkte und Enden bleibt es gerade.
// Prüfstand: __MA.course.drive(kurs, fahrt, tick) fährt einen Kurs über eine Fahrt (trip.js), tick(s) vor jedem Bild
// Über Wasser der Karte führt die Straße auf einer Brücke (map/crossings.js): dort gerade und eben
let course = new Course({ planner: new MapPlanner({ graph: mapGraph, shapes: mapShapes, water: sectionWater }) });
let courseTrip = null;
let courseTick = null;
// die Straße voraus des Navis: der Verlauf, den die Welt zeichnet (preview reicht 4 km weit)
setRoadAhead((trip, s, dMax) => course.preview(trip, s, Math.min(dMax, 4000)));
// und die Orte der Welt in seiner Nahansicht: Brunnenplatz und Zielbrunnen dort, wo die Welt sie baut
setTownLayout((trip, sec) => naviLayout(sec, xxl.town(sec)));
// und das Wasser unter den Brücken so weit, wie die Welt es gerade zeigt
setBridgeReach((key) => xxl.bridges.reachOf(key));
setBandReach((key) => xxl.bands.reachOf(key));
// und die Baustelle, wenn eine eingerichtet ist (game/baustelle.js: zone.s0, Beginn der Verengung)
setWorks(() => game.bau.zone);
// und die Folgen BrunnenTV: Nach der Folge einer Durchfahrt ist dort keine zweite möglich, ihr Brunnen fällt weg
setEpisodeDone((sec) => !!game.wayDone?.has(sec));
// Kurvenschilder rücken von Möbeln am Rand weg: vom Raster der Landschaft und von Blitzern, Tempo-Schildern und
// Elsa, die das Spiel dort bestellt hat
const EDGE_REQUESTS = new Set(['blitzer', 'speed', 'elsa']);
const curveSigns = new CurveSigns(scene, {
  // am Rand des Querschnitts, den der Abschnitt hat (zweispurige Straßen sind schmaler als die Autobahn)
  layout: profileLayout,
  busy(s) {
    if (gridBusy(s)) return true;
    for (const r of scenery.requests) if (EDGE_REQUESTS.has(r.type) && Math.abs(r.s - s) < 8) return true;
    // und von den Blitzern auf Landstraßen und in Orten (world/xxl/blitzer.js)
    return courseTrip ? camerasAlong(courseTrip.cur.sections, s - 8, s + 8).length > 0 : false;
  },
  // jede neue Bestellung kommt hinten an die Liste
  edge: () => (scenery.requests.length ? scenery.requests[scenery.requests.length - 1].id : ''),
  // die Tempo-Empfehlung im Stil des Lands, in dem sie steht (Audit 11, Befund A-F2)
  land: (s, path) => (courseTrip ? courseTrip.countryAt(s, path || undefined) : null),
});
const phase = tageslicht(settings.startzeit ?? START_MINUTEN);
const skyView = { mapX: 0, mapZ: 0, hillY: 0, y: 0, kappa: 0, xref: 0, psi: 0, phase };
const windshield = new Windshield();

// Render-Ziele
const size = new THREE.Vector2();
function drawSize() {
  renderer.getDrawingBufferSize(size);
  return size;
}
drawSize();
// mit Schablone: der Fangboden unter den Falten enger Kurven zeichnet nur, wo sie leer ist (xxl/ground.js STENCIL_BACK)
const worldRT = bildZiel(size.x, size.y, { samples: quality.msaa, stencilBuffer: true });
// das Rückdisplay der Action-Cam im Cockpit zeigt das Weltbild (kein eigenes Rendern)
cockpit.setLiveTexture(worldRT.texture);
const mirrorRT = bildZiel(768, 226, { samples: 4, stencilBuffer: true });
cockpit.setMirrorTexture(mirrorRT.texture);
// durch die Heckscheibe der Facecam sieht man, was hinter dem Auto ist
facecam.setRearView(mirrorRT.texture);
// … und durchs Seitenfenster, was links neben ihm ist: eine Kamera am Kopf des Fahrers schaut zum Fahrerfenster hinaus
// (gefilmt nur mit der Facecam, auf „niedrig“ gar nicht: dann zieht dort die gemalte Landschaft vorbei)
// Takt des ABS-Pulsierens am Gamepad (s bis zum nächsten)
let absPulse = 0;
// Fahrbahn unter den Rädern (game/fahrbahn.js): Fugen, Kanaldeckel, Brückenübergänge, rauer Standstreifen; die
// Brückenenden je Abschnitt einmal gesammelt
const fahrbahn = new Fahrbahn();
const jointsOf = new WeakMap();
function bridgeJoints(sec) {
  if (!sec) return null;
  let j = jointsOf.get(sec);
  if (!j) {
    j = [];
    for (const b of bridgesOf(sec)) j.push(b.c0, b.c1);
    jointsOf.set(sec, j);
  }
  return j;
}
// Takt des Zitterns an der Haftgrenze am Gamepad
let gripPulse = 0;
// Seitenfenster der Facecam: Das Bild ist die Scheibe der Fahrertür selbst, 240 Bildpunkte je Meter. Sie steht 0,67 m neben
// dem Auge, wie im Bild der Facecam, und reicht von 0,3 m vor bis 1,25 m hinter dem Blick zur Seite (weiter vorn sieht die
// Facecam sie nicht) und von der Brüstung der Tür, 0,32 m unter dem Auge, bis zum Dach, 0,2 m darüber. So steht der Horizont
// dort so hoch wie in der Heckscheibe. Die Kamera selbst schaut waagerecht zur Seite (main/bild.js), von ihren `breit` mal
// `hoch` Bildpunkten nimmt sie nur diesen Ausschnitt. (Bis zum 2.1.2027 waren es 72 Zeilen um einen Blick nach unten, und
// darunter zog der Shader die letzte bis zur Tür hinunter: Statt Straße oder Wiese stand dort eine Wand aus senkrechten
// Streifen. tools/seitenfenster-test.mjs)
const SIDE = { w: 372, h: 125, breit: 600, hoch: 154, weit: 0.67 * 240 };
const sideCam = new THREE.PerspectiveCamera((2 * Math.atan(SIDE.hoch / 2 / SIDE.weit) * 180) / Math.PI, SIDE.breit / SIDE.hoch, 0.4, 700);
sideCam.setViewOffset(SIDE.breit, SIDE.hoch, 0, SIDE.hoch - SIDE.h, SIDE.w, SIDE.h);
sideCam.userData.rowLod = 'seite'; // (Formen der Ferne, world/rowcull.js)
// (4 Proben wie Hauptbild, Rückspiegel und Rückfahrkamera: Für jede andere Zahl baut die Grafikkarte die Programme der
// Welt noch einmal, tools/bildziele-test.mjs)
const sideRT = bildZiel(SIDE.w, SIDE.h, { samples: 4, stencilBuffer: true });
facecam.setSideView(sideRT.texture);
// Qualität „Auto“: Sparstufe und Schärfe, je ein Stand für Bilder mit und ohne Cockpit (autoquality.js, dort steht die
// Regel; adaptResolution setzt sie um)
const auto = new AutoViews(quality.pr);
// (in „Auto“ schaltet adaptResolution es auf langsamen Geräten ab, bevor das Bild unschärfer wird)
const sideOn = () => settings.quality !== 'niedrig' && !(quality.auto && auto.level >= 2);
// Popcorn-Stand der Ladeszene (world/xxl/popstand.js): Nach der Szene geht er nur, wo ihn keine der Kameras sieht, die
// gerade Welt zeigen – die Hauptkamera, mit Cockpit der Rückspiegel (auch in der Heckscheibe der Facecam), ihr
// Seitenfenster und in R die Rückfahrkamera
const popStand = new PopStand();
const STAND_CAMS = [{ cam: camera, far: 0 }, { cam: null, far: POP_STAND.far }, { cam: null, far: POP_STAND.far }, { cam: null, far: 0 }];
function standCams(cockpitOn) {
  STAND_CAMS[1].cam = cockpitOn ? rearCam : null;
  STAND_CAMS[2].cam = cockpitOn && sideOn() ? sideCam : null;
  STAND_CAMS[3].cam = (cockpitOn && cockpit.rear.on && cockpit.rear.cam) || null;
  return STAND_CAMS;
}
const compMat = createCompositeMaterial(worldRT.texture, windshield);
const compScene = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat);
quad.frustumCulled = false;
compScene.add(quad);
// dasselbe im Cockpit: hinter dem Innenraum, nach allem Festen und vor allem Durchsichtigen (main/bild.js renderCockpit)
const compInnen = ohneWurf(() => new THREE.Mesh(quad.geometry, compMat));
compInnen.name = 'Weltbild';
compInnen.frustumCulled = false;
compInnen.renderOrder = 1e5;
// Die Regentropfen liegen außen auf der Frontscheibe: im Cockpitbild hinter allem im Innenraum und hinter den Wischern
cockpit.root.add(windshield.layer);
const compCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const U = compMat.uniforms;
// Bildeffekte über dem fertigen Bild aus Welt und Cockpit, Leinwand des Blitzerfotos (main/bild.js)
initBild(U);

// --- Ton, Sprache, Eingabe, Oberfläche ---------------------------------------------
const audio = new Audio();
// das Autoradio (src/radio.js): beim Laden aus, Taste R oder der Knopf im Titel und in der Pause schaltet weiter
const radio = new Radio();
// der Bildschirm bleibt an, solange gestreamt wird (src/main/wach.js)
const wach = new Wach();
audio.enabled = settings.sound;
audio.volume = settings.volume;
audio.effects = settings.effectsVolume;
const speech = new Speech();
// gesprochen wie gezeigt: im Linksverkehr mit getauschten Seiten (siehe uiFacade) – getauscht, wenn der Satz beginnt
// (speech.js wort), nicht beim Einreihen: Sein Wortlaut (opts.wortlaut) und sein Untertitel kommen ungetauscht, die
// Oberfläche tauscht sie selbst (Code-Audit 11 R44-O1)
speech.wort = seiten;
speech.enabled = settings.speech;
speech.volume = settings.speechVolume * settings.volume;
const input = new Input();
const ui = new UI(app, cockpit.screen);
// jedes neue Bild des Mittelbildschirms auch ins Kärtchen der Drohnenansicht (solange es zu sehen ist)
cockpit.screen.onDraw = (c, navi) => ui.droneHud.copy(c, navi);
// Untertitel und OMIs Gesicht, bis die Stimme wirklich fertig ist (ui.js zuSatz)
speech.zuSatz = (zeigen, spricht) => ui.zuSatz(zeigen, spricht);
cockpit.nomi.spricht = () => speech.current?.voiceKey === 'board' && !speech.current.imGong;
ui.setChat(settings.chat);
ui.setFacecam(settings.facecam !== false);

// Touch-Knöpfe (nur auf Geräten mit Touchscreen sichtbar)
const touchEl = document.createElement('div');
touchEl.className = 'touch';
// Ein gemeinsamer Knopf am Rand. Erst mit der Aufschrift wird er sichtbar (zeigeAktion).
const touchBtn = {};
for (const t of TOUCH_BUTTONS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = t.cls;
  b.textContent = t.label;
  touchEl.appendChild(b);
  input.bindTouch(b, t.action);
  touchBtn[t.action] = b;
}
const aktionBtn = touchBtn.aktion;
// Steuerung in der Runde am Kaugummiautomaten: eine Taste zum Ziehen, die Hupe tut dasselbe (der Wagen steht). Auch ein Klick
// auf die Tafel neben Mini Adam zählt (auf Touch ist das ganze Bild die Taste: ui/touch.js tipp).
const KG_CTL = { ...STOP_CTL, kaugummi: false, farbtipp: null, kaufwahl: null };
ui.automatentafel.onTipp = (antwort) => input.pressed.add(antwort === 'ja' ? 'left' : 'right');
ui.automatentafel.onDruck = () => input.pressed.add('kaugummi');
// Im Menü beim Mitleidskauf (ui/kauftafel.js) nimmt ein Klick oder Tipp auf eine Ware genau sie (bis zum nächsten Bild gemerkt)
let kaufTipp = null;
ui.kauftafel.onTipp = (i) => (kaufTipp = i);
app.appendChild(touchEl);
const touch = new TouchControls(touchEl, input);
const jolt = new Jolt();

const fxState = { flash: 0, glitch: 0, green: 0, greenDur: 0, trunk: 0, fade: 0, fadeTarget: 0 };
/** Frosch-Flackern: so viele weiche grüne Wellen in fx.green(dur), höchstens so stark (uGreen, 1 = volle Tönung). */
const FROSCH_WELLEN = 2;
const FROSCH_WELLE = 0.55;
const fx = {
  flash: (v = 1) => {
    fxState.flash = Math.max(fxState.flash, v);
  },
  glitch: (dur) => {
    fxState.glitch = Math.max(fxState.glitch, dur);
  },
  green: (dur) => {
    fxState.green = Math.max(fxState.green, dur);
    fxState.greenDur = fxState.green;
  },
  shake: (v, zone) => {
    cockpit.shake = Math.max(cockpit.shake, v);
    // Rempler: Kopf ruckt in Stoßrichtung, Gamepad und Handy rütteln
    if (zone) {
      jolt.hit(zone, v);
      input.rumble(0.9, 220);
    }
  },
  // Bitspende „Kofferraum öffnen“: Der Mittelbildschirm zeigt die Kofferraum-Kamera (der Innenspiegel bleibt ein Spiegel)
  trunk: (dur) => {
    fxState.trunk = dur;
  },
};
// Linksverkehr (map/linksverkehr.js seiten): Was das Spiel an Seiten nennt (links/rechts), gilt in der seitenverkehrten
// Simulation; im Bild stimmt es mit getauschten Seiten. Getauscht wird hier, wo die Texte das Spiel verlassen.
const uiFacade = {
  reset: () => ui.reset(),
  chat: (m) => ui.chat(m && typeof m.text === 'string' ? { ...m, text: seiten(m.text) } : m),
  // parts: eine Zeile in Teilen ([Text, Klasse]), etwa die Zeile der Runde mit Einnahmen grün und Reparatur rot
  // gilt: Er gilt nur jetzt (game/frist.js FRIST). Auch der erst bei der Anzeige
  // bestimmte Wortlaut nennt die Seite so, wie sie im Bild liegt.
  toast: (t, k, key, parts, gilt) => ui.toast(seiten(t), k, key, parts, gilt?.wortlaut ? { ...gilt, wortlaut: () => seiten(gilt.wortlaut()) } : gilt),
  dropKey: (key) => ui.dropKey(key),
  noticeBusy: () => ui.noticeBusy(),
  naviNews: () => ui.naviNews(),
  nomi: (t, d) => ui.nomi(seiten(t), d),
  naviDurchsage: (t, d) => ui.naviDurchsage(seiten(t), d),
  studio: (t, d) => ui.studio(seiten(t), d),
  // „Keine Gebote mehr“ (studio.announce): groß wie die Navi-Durchsage
  studioDurchsage: (t, d) => ui.studioDurchsage(seiten(t), d),
  money: (a, l) => ui.money(a, l),
  durchsage: (l, t, d, b) => ui.durchsage(l, seiten(t), d, b),
  megafon: (t, d, b, l) => ui.megafon(seiten(t), d, b, l),
  adam: (t, d, n) => ui.adam(seiten(t), d, n),
  rahmen: (r, b) => ui.rahmen(r, b),
  funkloch: (on, text) => ui.funkloch(on, text),
  damage: () => ui.damage(),
  jobs: (j, s) => ui.jobs(j, s),
  jobsUhr: (s) => ui.jobsUhr(s),
  jobDone: (text) => ui.jobDone(text),
  wette: (row) => ui.wette(row),
  photo: (kmh, clock, limit) => requestPhoto({ kmh, clock, limit }),
  beweisfoto: (schild) => requestPhoto({ schild }),
  // das Selfie vor der Großfamilie (game/lafamila.js): aufgenommen, solange das Bild rauscht (fertig bekommt es), gezeigt danach
  selfie: (sec, fertig) => requestPhoto({ selfie: sec, fertig }),
  foto: (url, titel, zeile, ort) => ui.selfie(url, titel, zeile, ort),
  // (logo: der Name der Sendung in einer Sprachversion, „FountainTV“ – Code-Audit 11 R37-B1: Die Fassade reichte ihn
  // nicht weiter, die Bauchbinde sagte in den USA, England, Irland und Kanada immer „BrunnenTV“)
  brunnenTV: (n, name, rubrik, logo) => ui.brunnenTV(n, name, rubrik, logo),
  brunnenAntwort: (t, d, l) => ui.brunnenAntwort(t, d, l),
  wertung: (w, t) => ui.wertung(w, t),
  // wo das Glücksrad jetzt Platz hätte (null: nirgends – dann wartet es, memes.js updateRad)
  radPlatz: (alt) => ui.radPlatz(alt),
};

// Das Spiel bietet auf echte Orte und braucht dafür die Fahrt der Welt (jedes Gebot setzt ihr Ziel), den Halt am
// Brunnen (stopping: der Wagen ist am Zielpunkt vorbei und soll neben dem Brunnen halten – anhalten muss der Spieler
// selbst · haltAbstand: wie weit er vom Fenster dieses Halts entfernt ist, plan.js Arrival.abstand · release:
// weiterfahren) sowie Brunnenplatz und Ort für die BrunnenTV-Szene
const gameWorld = {
  trip: () => xxl.trip, stopping: () => !!xxl.arrival.pending, release: () => xxl.arrival.reset(), square: (sec) => xxl.square(sec), town: (sec) => xxl.town(sec),
  haltAbstand: () => xxl.arrival.abstand(xxl.trip),
  // Herrn Schönnbruns Suche (game/zustand.js): Zustand des Hauptbrunnens einer Durchfahrt, Keim und Jahreszeit des Streams
  zustand: (sec) => xxl.zustandOf(sec),
  setZustand: (cfg) => (xxl.zustandCfg = cfg),
  // BrunnenTV unterwegs: der Wagen bleibt stehen, wo er steht, bis release()
  hold: (sec) => (xxl.arrival.held = { s: xxl.trip.s + 0.3, sec, place: sec.place, park: -1 }),
  // Laden ohne Plan: der Ladeplatz neben dem Wagen (Tempo v) und Taste L dort (plan.js Arrival.chargeSpot, charge)
  chargeSpot: (v, press) => xxl.arrival.chargeSpot(xxl.trip, v, press),
  charge: (v) => xxl.arrival.charge(xxl.trip, v),
  // die Bezahlschranke eines Orts (gags.js, world/xxl/schranke.js): 0 zu … 1 offen
  gate: (sec, k) => xxl.towns.gate(sec, k),
  // der Hausmeister der Großfamilie in Gifhorn (game/lafamila.js, world/xxl/lafamila.js): 'ruhe', 'wild' oder 'nett'
  hausmeister: (sec, haltung) => xxl.towns.hausmeister(sec, haltung),
  // Blitz an den Blitzern im Ort und auf der Landstraße (world/xxl/blitzer.js, gebaut von signs.js)
  flashCamera: (on) => xxl.signs.flashCameras(on),
};
// (touchUI: Auf Handy und Tablet zeigt das Bild die Touch-Knöpfe – von Anfang an, nicht erst nach dem ersten Tipp)
const game = new Game({ traffic, scenery, windshield, cockpit, audio, speech, ui: uiFacade, fx, pickups, world: gameWorld, touchUI: IS_TOUCH });
// Mini Adams Gruß zu Beginn kommt von hier (streamStart): Der Chat grüßt erst danach zurück (Game.greet)
game.greetFirst = true;
// die Memes greifen im Spiel selbst auch in Gebote, Geld und Stimmen ein (memes.js live; in den Prüfständen nur Chat)
game.memes.live = true;
// Ankunft, Halt am Brunnen, Ausfahrten und verpasste Abzweige der Fahrt gehen ans Spiel (Ziel erreicht, BrunnenTV,
// Mimik, Chat); jeder Ort, durch dessen Mitte der Spieler fährt, zählt als Besuch auf der großen Karte
xxl.on((e) => {
  game.onTrip(e);
  // an der angesagten Ausfahrt vorbei: Die Fahrt plant neu, das Navi im Auto zeigt es
  if (e.type === 'fork' && e.wrong && game.running) xxlNav.replanned();
  if (game.running && (e.type === 'arrive' || e.type === 'pass')) tabs.write(() => recordVisit(save, e.place));
});
// eine Runde am Kaugummiautomaten ist fertig: Das Kaugummi-Heft (save.kaugummi) bleibt
game.onKaugummi = () => tabs.write();
// Krümmung (1/m, links positiv) und Steigung unter dem Wagen für die Lenkung: course.fill() misst sie am Ende jedes
// Bildes, also genau dort, wo das nächste beginnt; beim Fahren gehen sie mit den Eingaben (ctl) an game.update
const courseEnv = { kappa: 0, grade: 0 };
// Linksverkehr (world/spiegel.js): Gilt er im Abschnitt des Wagens, wird die Welt gespiegelt gezeichnet; der eigene
// Wagen und der Himmel spiegeln sich dabei zurück. spiegelFade: Abblende am Übergang zwischen den Terminals einer
// Überfahrt (0 … 1): an jeder, denn dort stoßen die beiden Terminals aneinander (die Fähre, die Halle, der Tunnel;
// kit/terminalplan.js), und wechselt die Seite, kippt die Welt in der Dunkelheit
let spiegelFade = 0;
const spiegelSteer = [];
/** Lenktasten mit Zeitstempel ([t, Richtung]) seitenverkehrt (ohne neue Felder je Bild). */
function spiegelLog(log) {
  spiegelSteer.length = log.length;
  for (let i = 0; i < log.length; i++) {
    const e = spiegelSteer[i] || (spiegelSteer[i] = [0, 0]);
    e[0] = log[i][0];
    e[1] = -log[i][1];
  }
  return spiegelSteer;
}
function setSpiegel(on) {
  SPIEGEL.on = on;
  tesla.root.scale.x = on ? -1 : 1;
  // der zurückgespiegelte Wagen: Schaden und Kopfruck auf seiner Seite, nicht auf der der Simulation (Player.wagenSeite)
  game.player.spiegel = on;
  sky.mirror = on;
  schriftSpiegeln(on);
  cityKit().core.blaetter.hochladen();
  fremdeFolien().hochladen();
  // die Jobliste steht die ganze Fahrt am Rand und nennt eine Seite („… der freigeschalteten linken Spur“, ui.js jobs)
  if (game.running) ui.jobs(game.jobs, game.fiveStand());
}
function spiegelTick() {
  const tr = xxl.trip;
  if (!tr || !tr.section) return;
  // Prüfstand: __MA.spiegel = false zeigt auch im Linksverkehr die Welt der Simulation (ungespiegelt), true zeichnet
  // überall wie im Linksverkehr (tools/browser-smoke.mjs: Nebenkameras und Scheibe ohne Fahrt nach Großbritannien)
  const zwang = DEBUG && window.__MA ? window.__MA.spiegel : undefined;
  // (die Bucht des Ladestopps ebenso: im Linksverkehr die Nachbarbucht, charge.js linksBucht – für Orte und Parks, die
  // danach geplant werden)
  BUCHT.zwang = typeof zwang === 'boolean' ? zwang : null;
  const on = typeof zwang === 'boolean' ? zwang : secLinks(tr.section);
  if (on !== SPIEGEL.on) setSpiegel(on);
  spiegelFade = abblende(tr);
}

// --- Mini Adams Mimik (main/mimik.js) ---------------------------------------------------------------
// beide Figuren: die im Auto (Drohne, Titel, Abspann) und die in der Facecam
const adams = [tesla.adam, facecam.adam];
game.onMood = adamMood;
// haarscharf überholt (Game.onNearMiss): ein kurzer Impuls am Gamepad oder Handy
game.onFeel = (k, ms) => input.rumble(k, ms);
// Läuft im Autoradio gerade etwas? (FACTS radio: Der Chat fragt nur dann, was es ist)
game.radioSpielt = () => radio.status === 'an';

// --- Zustände ------------------------------------------------------------------
let state = 'loading';
let view = 'cockpit'; // oder 'drone', gewechselt nur mit zeigeAnsicht
let stateT = 0;
let paused = false;
let lastOver = null;

/** Die Ansicht der Fahrt wechseln. Das Spiel erfährt es: Der Chat redet nur über das, was im Bild ist (FACTS cockpit). */
function zeigeAnsicht(v) {
  view = v;
  game.drohne = v === 'drone';
}

// Vollbild mit F, überall (Knöpfe in Titel und Pause: menus.js)
bindFullscreenKey();
// Vollbild beendet ohne Knopf und F (Esc, Zurück-Geste, Leiste des Browsers): Mitten in der Fahrt hält das Spiel an –
// Esc ist hier die Pause-Taste, und das Bild springt gerade in seine neue Größe. Knopf und F wechseln ohne Pause.
onFullscreenChange(({ on, own }) => {
  if (!on && !own) pause();
});
const menus = new Menus(app, {
  click: () => {
    audio.init();
    audio.click();
  },
  action: (a, b, q) => {
    if (a === 'start' || a === 'restart') losfahren();
    else if (a === 'resume') resume();
    else if (a === 'quit') {
      paused = false;
      menus.hide();
      // wie resume: Eine Taste, die vor dem Klick noch nicht abgeholt war (Esc, mit dem eben die Erklärung hinter dem ⓘ
      // zuging), wirkt danach nicht mehr – sonst öffnete sie im ersten Schritt die Pause wieder, und der Abspann kam
      // nie (die Fahrt hält in der Pause an, bevor sie game.over sieht; Browser-Probe auf dem Server, PR 269)
      input.endFrame();
      input.releaseAll();
      game.end('quit');
    } else if (a === 'menu') toTitle();
    else if (a === 'radio') radioCycle();
    else if (a === 'stadtpolizei' && q) {
      // Abspann nach der Verhaftung: Die Stadtpolizei antwortet (eine Antwort zur Zeit, die neue ersetzt die alte)
      speech.stopAll();
      speech.say(q.antwort, 'stadtpolizei', { priority: true });
    }
  },
  back: () => {},
  radioLabel: () => radioButtonLabel(),
  radioStand: () => ({ text: radio.label ?? 'aus', an: !!radio.station && radio.status !== 'kein Empfang' && radio.status !== 'angehalten' }),
  // ohne Grafik-Kontext: 'warten' (eben verloren), 'neu' (kommt seit GRAFIK_WARTEN nicht wieder), sonst null
  grafikWeg: () => (ctxLost ? (ctxAlt ? 'neu' : 'warten') : null),
  dataFor: (name, data) => {
    if (name === 'shop' && save.megafonNote) tabs.write(() => (shopRefund = megafonNoteSeen(save)));
    if (name === 'shop') return { wallet: save.wallet, upgrades: save.upgrades, refund: shopRefund };
    if (name === 'settings') return { ...settings, speechSupported: speech.supported };
    if (name === 'title') return save;
    if (name === 'pause') return game;
    if (name === 'karte') return { save, nav: xxlNav, dark: paused && game.darkDisplay, odo: paused ? game.odometer : null, home: startId, pick: state === 'title' ? pickStart : null };
    // BrunnenTV-Album: Folgen aus dem Spielstand, Bilder unter ihrem eigenen Schlüssel (frisch gelesen)
    if (name === 'album') return { save, pics: loadPictures(), tab: 'folgen', odo: paused ? game.odometer : null };
    // Guthaben frisch, falls im Shop aus dem Abspann heraus eingekauft wurde
    if (name === 'over') return lastOver ? overDaten() : data;
    return data;
  },
  buy: (id, angebot) => {
    // Wenn fresh oder write den anderen Tab schon übernommen hat, sieht der storage-Hörer keine Änderung mehr.
    // Dann auch bei abgelehntem Kauf die Ausstattung aus dessen Stand zeigen.
    const vorher = save.upgrades;
    const abgelehnt = () => {
      if (save.upgrades !== vorher) applyCosmetics();
      return false;
    };
    const it = SHOP.find((x) => x.id === id);
    // (mit dem neuesten Guthaben entscheiden: Ein anderer Tab hat vielleicht seither gebucht oder gekauft)
    tabs.fresh();
    const lvl = save.upgrades[id] || 0;
    if (!it || lvl !== angebot || lvl >= UPGRADE_LIMITS[id]) return abgelehnt();
    const price = shopPrice(it, lvl);
    // im Minus ist der Shop zu (data.js canBuy), sonst reicht das Guthaben für den Preis oder nicht
    if (!canBuy(save.wallet, price)) {
      audio.bad();
      return abgelehnt();
    }
    // (kaufen zwei Tabs dasselbe Upgrade auf seiner letzten Stufe, bevor einer vom Kauf des anderen weiß, zählen beide
    // Käufe: eine Stufe über der Grenze, beide bezahlt – tools/PRUEFEN.md, Grenze der Zeile „Ein Tab schreibt über einen
    // Stand, den er noch nicht kennt“)
    // Der andere Tab kann auch erst beim Neulesen in write sichtbar werden. Nur die angezeigte Stufe kaufen.
    const gekauft = tabs.write(() => {
      if (tabs.kaufUnsicher || (save.upgrades[id] || 0) !== angebot || !canBuy(save.wallet, price)) return false;
      save.wallet = Math.round((save.wallet - price) * 100) / 100;
      save.upgrades[id] = lvl + 1;
      return true;
    });
    if (!gekauft) return abgelehnt();
    audio.coin();
    applyCosmetics();
    return true;
  },
  setting: (key, value) => {
    settings[key] = value;
    tabs.write(() => (save.settings = settings));
    applySettings(key);
  },
  resetSave: () => {
    // (die Zeile zum erstatteten Megafon gilt dem gelöschten Guthaben und verschwindet mit ihm)
    shopRefund = 0;
    // (eine neue Zeit des Spielstands, era: Was ein anderer Tab vorher geändert hat und dem Stand im Speicher noch fehlt,
    // trägt er danach nicht mehr nach – Gelöschtes kommt nicht zurück; save.js resetSave, main/tabs.js reload)
    tabs.write(() => {
      const fresh = resetSave(save);
      for (const k of Object.keys(save)) delete save[k];
      Object.assign(save, fresh);
    });
    settings = save.settings;
    // (im Titel: der Startort des neuen Spielstands, der Wagen in dessen Ladepark – titelStart, R36-M1)
    titelStart();
    applyCosmetics();
    applySettings();
  },
});
// Tasten mit dem Zeichen beschriften, das auf ihnen steht (AZERTY, Dvorak …; Audit 9, Befund BR7): Kommt die Belegung
// erst, wenn Titel oder Steuerung schon offen sind, zeichnet sie das Menü neu
loadKeyLayout(() => {
  if (menus.current === 'title' || menus.current === 'controls') menus.refresh(menus.current);
});

function applyCosmetics() {
  const up = save.upgrades;
  tesla.setStarlink(!!up.starlink);
  tesla.setVest(!!up.weste);
  facecam.adam.setVest(!!up.weste);
  cockpit.setElsa(!!up.elsa);
  cockpit.setRadar(!!up.radar);
}

/** Fahr-Einstellungen auf Fahrphysik, Eingabe und Touch übertragen. */
function applyDrive() {
  const ds = driveSettings(settings);
  game.player.configure(playerOptions(ds));
  input.vibration = ds.vibration;
  tempoFeel = ds.tempoFeel;
  touch.configure(ds);
}

function applySettings(key) {
  if (key === 'jahreszeit' || key === 'startzeit') titelStart();
  applyDrive();
  audio.enabled = settings.sound;
  audio.volume = settings.volume;
  audio.effects = settings.effectsVolume;
  audio.setEnabled(settings.sound);
  speech.enabled = settings.speech;
  speech.volume = settings.speechVolume * settings.volume;
  // (nur, wenn die Sprachausgabe gerade ausgeschaltet wird – oder alle Einstellungen gelten, key fehlt –, nicht bei jeder
  // anderen Einstellung, solange sie aus ist: Ohne Stimme läuft die Warteschlange mit Untertiteln weiter, speech.js.
  // Code-Audit 11 R35-D1, 20.12.2026: Mit Sprache aus warf die Taste C (Chat) oder M (Ton) in der Fahrt, und jeder
  // Regler in der Pause, die ganze Warteschlange weg – die Navi-Durchsage, die immer kommt, OMIs Akku-Warnung samt
  // Angebot – und mitten in einer Folge BrunnenTV galt die Sprachausgabe als frei)
  if (!settings.speech && (!key || key === 'speech')) speech.stopAll();
  ui.setChat(settings.chat);
  ui.setFacecam(settings.facecam !== false);
  if (!key || key === 'quality') {
    const before = quality;
    quality = qualityPreset();
    auto.reset(quality.pr);
    pixelRatio = quality.pr;
    if (before.shadows !== quality.shadows) {
      renderer.shadowMap.enabled = quality.shadows;
      sky.sun.castShadow = quality.shadows;
      scene.traverse((o) => {
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true));
      });
    }
    sky.far.setSize(quality.shadows ? quality.shadowSize : 0);
    // neue Schattenauflösung: alte Schattenkarte verwerfen, three.js legt sie passend neu an; ohne Schatten braucht es
    // sie gar nicht. (Audit 9, Befund RS1, 16.12.2026: „mittel“ und „niedrig“ haben dieselbe Auflösung – von „mittel“
    // aus blieb die Karte der Sonne samt Tiefentextur bis zum Neuladen belegt, ausgerechnet in der Sparstufe.)
    const sh = sky.sun.shadow;
    if (sh.mapSize.x !== quality.shadowSize || !quality.shadows) {
      sh.mapSize.set(quality.shadowSize, quality.shadowSize);
      if (sh.map) {
        sh.map.dispose();
        sh.map = null;
      }
    }
    worldRT.samples = quality.msaa;
    worldRT.dispose();
    onResize();
  }
}

/**
 * Auf der großen Karte aus dem Titel gewählt: Der nächste Stream beginnt im Ort key (game/starts.js chooseStart). Der
 * Wagen steht sofort in dessen Ladepark (wie beim Titel), die Karte bekommt das neue Navi. null: dort kann keiner beginnen.
 */
function pickStart(key) {
  if (state !== 'title') return null;
  tabs.fresh();
  if (!chooseStart(save, key)) return null;
  tabs.write();
  startId = save.startNext;
  xxlStart(true);
  applyCosmetics();
  return { nav: xxlNav, home: startId };
}

function toTitle() {
  state = 'title';
  stateT = 0;
  paused = false;
  liveOff();
  cockpit.shake = 0;
  zeigeAnsicht('cockpit');
  ui.show(false);
  speech.stopAll();
  game.startTitle();
  startId = tabs.write(() => upcomingStart(save));
  xxlStart(true);
  applyCosmetics();
  menus.hide();
  menus.show('title', save);
  // ruhiger Moment: ist Verena gerade live? (src/verena.js, im Hintergrund, höchstens alle 10 Minuten)
  verenaPruefen();
}

/** Läuft gerade ein Stream (Fahrt oder Startszene), der noch nicht abgerechnet ist? */
const streamOpen = () => (state === 'drive' || state === 'charge') && game.running && !game.over;

/**
 * Zwischenstand des laufenden Streams in den Spielstand (Game.interim): alle INTERIM_EVERY Sekunden und beim Verlassen
 * der Seite. Endet die Seite, bevor der Stream abgerechnet ist, bucht ihn ein anderer Tab oder der nächste Start
 * (main/tabs.js).
 */
const INTERIM_EVERY = 15;
let interimT = INTERIM_EVERY;
// (gone: Die Seite endet jetzt – ohne Web Locks bucht dann der nächste Start sofort, main/tabs.js)
function storeInterim(gone = false) {
  if (tabs.interim(gone)) interimT = INTERIM_EVERY;
}

// „Losfahren“ kam, bevor alle Programme der Grafikkarte da sind (main/aufwaermen.js): Es steht am Knopf, der Rest kommt in
// großen Stücken, dann geht es los (frame)
let losWartet = false;
function losfahren() {
  // (in den Proben steht die Schleife: dort sofort, startRun holt den Rest nach)
  if (warmFertig() || (DEBUG && window.__MA?.frozen)) return startRun();
  losWartet = true;
  menus.gleichLos();
}

function startRun() {
  performance.mark('ma:start');
  warmZuEnde();
  audio.init();
  // „Neustart“ aus der Pause: Der laufende Stream wird abgerechnet wie beim Beenden (Einnahmen und Schäden zählen)
  if (streamOpen()) tabs.settle(game.interim());
  // … und endet er mitten in einer Folge BrunnenTV, bekommt das Album ihr Standbild jetzt, wie beim Beenden (tv.js
  // tvTick): Noch steht der Wagen am Brunnen. (Audit 8, Befund UT-6, 16.12.2026: xxlStart räumte die Szene ohne
  // Standbild ab – in den ersten 8,6 s einer Folge stand sie danach nur als gezeichnete Karte im Album)
  if (tvRun.on && !tvRun.picDone) {
    tvRun.picDone = true;
    takeAlbumShot(tvRun);
  }
  // das Autoradio gehört zum Wagen: Was im Abspann oder im Titel läuft, spielt im neuen Stream weiter (der Eigentümer,
  // 17.12.2026: „Wenn aber ein neuer Stream gestartet wird, wird das Radio gestoppt und spielt nicht weiter - das ist
  // schade“; Audit 8 UT-2 hatte es hier ausgeschaltet). Beim Laden der Seite ist es zuerst aus („Standardmäßig sollte
  // das Radio aus sein“, 27.11.2026).
  tabs.begin();
  // der Stream beginnt im Startort, den der Titel zeigt (nach einem Neustart aus der Pause in einem neu gezogenen)
  startId = tabs.write(() => {
    save.streamNote = null;
    return useStart(save, upcomingStart(save));
  });
  // der erste Zwischenstand gleich nach dem Losfahren: Ein anderer Tab mit offenem Stream erfährt so bald davon
  interimT = 1;
  menus.hide();
  paused = false;
  zeigeAktion(aktionBtn, '');
  game.start(save);
  xxlStart(false);
  applyCosmetics();
  stateT = 0;
  zeigeAnsicht('cockpit');
  ui.show(false);
  // die Bildeffekte des alten Streams sind vorbei: Funkloch-Störung, Frosch, Blitz und Kofferraum-Kamera (in der Pause
  // stehen sie still). (Code-Audit 11 R52-K1, 20.12.2026: Nach „Neustart“ aus der Pause mitten in einem Funkloch zeigte
  // die Startszene des neuen Streams seine Bildstörung weiter, ohne 📡-Schild, und der Mittelbildschirm die
  // Kofferraum-Kamera.) Die Startszene blendet auf.
  Object.assign(fxState, { flash: 0, glitch: 0, green: 0, greenDur: 0, trunk: 0, fade: 1, fadeTarget: 0 });
  cockpit.shake = 0;
  chassis.reset();
  fahrbahn.reset();
  // Kameras und Kopfruck wie nach dem Laden (Audit 11 R11-K3)
  resetKameras();
  jolt.reset();
  // jede Fahrt beginnt mit der Startszene im Ladepark des Startorts (ohne Ladepark gleich am Steuer)
  Object.assign(chargeRun, { hello: false, said: false, waveT: -1, greetT: Infinity });
  chargeRun.id++;
  state = 'charge';
  // (die Startszene steht noch still – ruhig genug für die Frage, ob Verena live ist: src/verena.js)
  verenaPruefen();
  if (!chargeBegin()) toDrive();
  // die Taste, die „Losfahren“ ausgelöst hat, zählt im ersten Bild am Steuer nicht mehr
  input.endFrame();
  performance.mark('ma:started');
}

function resume() {
  // (ohne Grafik-Kontext bleibt die Pause, bis er wieder da ist: ctxLost; das Pausenmenü sagt, warum – grafikWeg)
  if (ctxLost) {
    grafikHinweis();
    return;
  }
  paused = false;
  menus.hide();
  speech.pause(false);
  // die Taste, die weiterfahren lässt, soll keinen Ladestopp überspringen
  input.endFrame();
  input.releaseAll();
}

// Die Pause gibt es nur in der Fahrt eines laufenden Streams – nicht über einem beendeten: Nach „Stream beenden“ steht
// die Fahrt bis zum nächsten Bild noch in 'drive' (erst dort geht sie in 'ending'). Rief bis dahin etwas pause() – Tab
// verborgen, Vollbild vom Browser beendet, Grafik verloren –, stand die Pause über dem beendeten Stream, und „Neustart“
// daraus buchte ihn nie (startRun: streamOpen ist dann falsch, finishRun kam nicht): Keim 3, 956,30 € weg. (Code-Audit
// 11 R19-D1, 19.12.2026)
function pause() {
  if (state !== 'drive' || paused || game.over) return;
  paused = true;
  // die Bewegungen des HUD, die enden (Gutschrift, Rahmen, Mysterybox), stehen mit der Spielzeit – sofort, auch im
  // verborgenen Tab, in dem kein Bild mehr kommt (ui.js anhalten, R52-P1; weiter im ersten Schritt ohne Pause, step)
  ui.anhalten(true);
  // gehaltene Tasten und Daumen loslassen: nach dem Weiterfahren lenkt nichts von allein
  input.releaseAll();
  speech.pause(true);
  menus.show('pause', game);
  verenaPruefen();
}

/** Den beendeten Stream o buchen (einmal: o.booked merkt es sich). Ergebnis: { newRecord }. */
function bookRun(o) {
  if (o.booked) return o.booked;
  // Guthaben, Rekord (Reisemeter) und Statistik; der Zwischenstand des Streams ist damit erledigt (save.js)
  // (tabs.settle schreibt den Spielstand)
  o.booked = tabs.settle({ money: o.money, distance: o.distance, peakViewers: o.peakViewers, naviReached: o.stats.naviReached, crashes: o.stats.crashes });
  return o.booked;
}

function finishRun() {
  const o = game.over;
  const { newRecord } = bookRun(o);
  // das HUD bleibt im Ausklang ('ending') stehen, das Guthaben aber beim Stand nach dem Ende: gebucht, wie der Abspann es
  // gleich nennt – samt dem, was end() noch abgebucht hat (Code-Audit 11 R57-A1)
  ui.konto(save.wallet);
  if (newRecord) adamMood('proud');
  // zur Route des Streams der gefahrene Weg des Navis (Kartenpunkte, ausgedünnt) und der Startort, für die Karte im
  // Abspann
  const route = { ...o.route, line: thinLine(xxlNav.trail, 3000), home: xxl.trip.home };
  lastOver = { ...o, route, newRecord, best: save.best.reise, wallet: save.wallet, photos: ui.photos.slice(), beweise: ui.beweise.slice(), selfies: ui.selfies.slice() };
}

/**
 * Was der Abspann zeigt: der Stream aus finishRun, das Guthaben und die Bilder frisch aus dem Speicher – beim Öffnen
 * nach dem Vorlauf ('ending') wie bei jedem Neuzeichnen (dataFor). (Audit 11 R15-D1, 19.12.2026: Das Öffnen nahm das
 * Guthaben von finishRun; kaufte ein anderer Tab in den 2,6 s des Vorlaufs ein, stand im Abspann „Guthaben · jetzt
 * 500,00 €“ bei 200 € im Speicher – nachAnderemTab zeichnet erst im Abspann neu.)
 */
function overDaten() {
  return { ...lastOver, wallet: save.wallet, pics: loadPictures() };
}

// --- Kameras (main/kameras.js) ------------------------------------------------------------
// die Orbit-Kamera der Drohne weicht dem Verkehr aus
createOrbit(traffic);

/** Ende der Startszene: Das Spiel übernimmt, HUD und Facecam gehen an. */
function toDrive() {
  state = 'drive';
  stateT = 0;
  // (endete der Stream schon in der Startszene – ein anderer Tab beginnt einen, endHere –, kommt gleich der Abspann:
  // kein Beginn des Streams, kein Gruß, keine Tipps mehr – chargeStep, Code-Audit 11 R46-D3)
  if (game.over) return;
  ui.show(true);
  // ohne Startszene (übersprungen, ehe „Wir sind live.“ kam, oder kein Ladepark): der Beginn des Streams jetzt
  if (!chargeRun.hello) streamStart();
  // die Facecam geht an: Hat er seinen Gruß in der Startszene gesagt, ohne draußen zu winken (er kam erst, als die
  // Kamera schon ins Cockpit ging), winkt er jetzt hinein; sonst winkt er, sobald sein Gruß beginnt (streamStart)
  if (chargeRun.said && chargeRun.waveT < 0) game.waveAt('intro');
  // die Tipps der ersten Minuten zählen ab hier (first-tips.js); keiner steht noch vom letzten Stream
  restartTips();
  // beim ersten Start auf diesem Gerät „So steuerst du“, danach der kurze Tipp
  if (!showDriveHint(ui, input.lastDevice, driveSettings(settings))) {
    ui.toast(matchMedia('(pointer: coarse)').matches ? 'Tipp: ◀ ▶ lenken · Strom und Bremse rechts · 🎥 Kamera' : kurzTipp(input.lastDevice), 'info');
  }
  // ging der Grafik-Kontext in der Startszene verloren, fährt der Spieler nicht ohne Bild los (ctxLost)
  if (ctxLost) pause();
}

// --- Kontext der ausgelagerten Teile (src/scenes/, src/main/) ------------------------------------------------------
// Szenen (Startszene, Ladestopp, BrunnenTV, Kaugummiautomat) und die Teile von main.js (Kameras, Mimik, Tipps, Bild,
// Fahrt, Prüfstand) lesen und bewegen Wagen, Kameras und Spielzustand von hier; was sie davon brauchen, steht in diesem
// Kontext. Was sich nie ändert, steht als Wert darin, was main.js neu setzt, als Getter (und Setter, wo sie es stellen).
setSceneContext({
  // Spiel, Spielstand (jeder Schreibvorgang über tabs.write), Welt, Wagen und Oberfläche
  game, save, tabs, xxl, traffic, gegen, pickups, scenery, popStand, tesla, cockpit, facecam, adams, audio, speech, input, ui, menus, aktionBtn, fxState,
  // Renderer, Szenen, Kameras und Render-Ziele (main/bild.js, main/aufwaermen.js)
  renderer, scene, sky, road, camera, cockpitCam, rearCam, sideCam, photoCam, worldRT, mirrorRT, sideRT, compScene, compInnen, compCam, U, windshield, auto, sideOn, DEBUG,
  // aus main/kameras.js, main/bild.js und main/fahrt.js (für die Szenen)
  ALBUM_PIC, ONE, UP_AXIS, carEuler, carMatrix, carPos, carQuat, drone, tmpV, tmpV2, adamDo, lerpKeys, placeDrone, placeScene, setFov, updateCarMatrix, takeAlbumShot, xxlStart,
  // Abläufe von main.js
  toDrive, startRun, pause, resume, step,
  get mirrorEvery() {
    return mirrorEvery;
  },
  get xxlNav() {
    return xxlNav;
  },
  get quality() {
    return quality;
  },
  get settings() {
    return settings;
  },
  get pixelRatio() {
    return pixelRatio;
  },
  get tempoFeel() {
    return tempoFeel;
  },
  get turnIns() {
    return turnIns;
  },
  get startId() {
    return startId;
  },
  get paused() {
    return paused;
  },
  get simT() {
    return simT;
  },
  get worldT() {
    return worldT;
  },
  get shownInside() {
    return shownInside;
  },
  // Auch BrunnenTV und der Ladestopp benutzen beim Übergang die Drohne.
  get verfolger() {
    return state === 'drive' && view === 'drone' && !stopRun.on && !tvRun.on && !kgRun.on && !mkRun.on && !game.automat;
  },
  get state() {
    return state;
  },
  set state(v) {
    state = v;
  },
  get stateT() {
    return stateT;
  },
  set stateT(v) {
    stateT = v;
  },
  get view() {
    return view;
  },
  set view(v) {
    zeigeAnsicht(v);
  },
  get course() {
    return course;
  },
  set course(v) {
    course = v;
  },
  get courseTrip() {
    return courseTrip;
  },
  set courseTrip(v) {
    courseTrip = v;
  },
  set courseTick(v) {
    courseTick = v;
  },
});
hookStop();
hookTv();

// --- Fenstergröße & Auflösung -----------------------------------------------------
// die Punktdichte, mit der die Schärfe (quality.pr) zuletzt bestimmt wurde
let dprNow = dichte();
function onResize() {
  // die Punktdichte hat sich geändert (Browser-Zoom, Fenster auf einem anderen Bildschirm): Schärfe neu wie beim Laden
  // der Seite, fest wie „Auto“ (applySettings). (Audit 8, Befund UT-4, 16.12.2026: Sie blieb auf dem Wert des Starts –
  // von 1 auf 2 zeichnete „Hoch“ mit halber Auflösung, von 2 auf 1 mit 2,25-fachen Bildpunkten)
  const dpr = dichte();
  if (dpr !== dprNow) {
    dprNow = dpr;
    quality = qualityPreset();
    auto.reset(quality.pr);
    pixelRatio = quality.pr;
  }
  auto.stop(); // (die Zeichenfläche ist gleich leer: Das nächste Bild wird gezeichnet)
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  drawSize();
  worldRT.setSize(size.x, size.y);
  U.uTexel.value.set(1 / size.x, 1 / size.y);
  fitFov();
  cockpit.setAspect(camera.aspect);
  rain.setPixelScale(size.y);
}
window.addEventListener('resize', onResize);
onResize();

// Was neben dem Wagen Platz lässt (fahrtBeginn): die Grenzen der letzten Bewegung, daraus die Querlage der Wände, und alle
// Fahrzeuge
const grenzen = { links: -Infinity, rechts: Infinity };
const platz = { links: -Infinity, rechts: Infinity };
const nachbarn = [];
/**
 * Kamera im Cockpit während der Fahrt: Kopf am Fahrwerk, Blick in die Kurve (lookAhead), Kopfruck (jolt). Die Pause
 * stellt sie genauso (mit speed 0 und dt 0: ohne Zittern, der Kopf bleibt, wo er war), sonst springt der Blick.
 */
function cockpitBlick(p, speed, dt) {
  cockpit.placeCamera(camera, carMatrix, simT, speed, chassis, dt, p.yaw * CHASSIS.gaze);
  camera.rotateOnWorldAxis(UP_AXIS, lookAhead.yaw * 0.5);
  camera.rotateOnAxis(RIGHT_AXIS, lookAhead.pitch * 0.45);
  jolt.apply(camera, carMatrix);
}

/**
 * Qualität „Auto“ (autoquality.js): Wird das Bild zu langsam (unter 45 Bildern je Sekunde), spart das Spiel zuerst, wo
 * man es kaum sieht – die Welt im Rückspiegel nur jedes zweite, dann jedes dritte Bild (AUTO_MIRROR) und das
 * Seitenfenster der Facecam gemalt statt gefilmt (sideOn) –, und erst danach an der Schärfe des ganzen Bilds
 * (pixelRatio). Läuft es wieder flüssig, kommt alles Schritt für Schritt in umgekehrter Reihenfolge zurück. Bilder mit
 * und ohne Cockpit haben je ihren eigenen Stand: Beim Wechsel der Ansicht kann die Schärfe springen.
 *
 * frame ruft das vor dem Zeichnen: dt, shownInside, state und die Facecam beschreiben hier das Bild davor. Gibt true
 * zurück, wenn dieses Bild ungezeichnet bleibt (die Taktprobe: Liegt es am Zeichnen, oder zeigt der Bildschirm nicht mehr?).
 */
const mirrorEvery = () => (quality.auto ? AUTO_MIRROR[auto.level] : quality.mirrorEvery);
function adaptResolution(dt) {
  // (in der Pause steht die Welt, und die Facecam wird nicht neu gefilmt: Das sagt nichts über das Bild beim Fahren)
  // (und solange am Titel noch Programme entstehen, dauert jedes Bild so lange, wie das eben dauert)
  if (!quality.auto || state === 'loading' || !warmFertig() || paused) return false;
  // Cockpit ohne die Facecam, die beim Fahren dazugehört (Startszene, Ende der Fahrt, ein Hinweis liegt auf ihrem
  // Platz): leichter als sonst, also nur sparen, nichts zurückholen
  const light = shownInside && (state !== 'drive' || ui.facecamAway);
  if (auto.tick(dt, Math.min(dichte(), 1.5), shownInside, light, drawn) && auto.pixelRatio !== pixelRatio) {
    pixelRatio = auto.pixelRatio;
    onResize();
  }
  return auto.still;
}

// --- Rendern (main/bild.js) ---------------------------------------------------------------
let shownInside = false; // das letzte Bild war eines mit Cockpit (für die Qualität „Auto“ und __MA.redraw)

// --- Hauptschleife ----------------------------------------------------------------------
let last = performance.now();
const dauerAus = bildDauer();
// simT läuft in jedem Schritt (Kamera, Titel, Szenenbilder, Bildtakt). Die Weltuhr worldT zählt nur die Schritte, in
// denen die Welt fortgeschrieben wird: In der Pause steht sie wie die Welt (Audit 9, Befund ZT7, 16.12.2026: Orte,
// Gegenverkehr, Wagen, Figuren, OMIs Gruß und die Bildeffekte liefen auf simT – nach „Weiter“ sprangen die Gehenden an
// eine andere Stelle ihres Wegs, OMIs Gong kam mitten in der Pause, Glitch und Frosch liefen hinter dem Menü ab)
let simT = 0;
let worldT = 0;
const menuPad = { prev: {} };

/** Gamepad im Menü. Die Kanten werden in jedem Bild verfolgt, ausgelöst wird nur bei offenem Menü
 * (sonst schließt der Start-Knopf, der gerade pausiert hat, das Pausenmenü im nächsten Bild wieder). */
function pollMenuPad(active, dt) {
  // (alle verbundenen Pads zusammen, wie in der Fahrt – input.js menuPadState, Audit 11 R9-I1)
  const now = menuPadState(input.pads, input.ruhe);
  // (← →: Steuerkreuz oder linker Stick, je Druck ein Schritt am gewählten Regler – Audit 8, Befund UT-5, 16.12.2026)
  const edge = (k) => now[k] && !menuPad.prev[k];
  let dir = 0;
  if (edge('up')) dir = -1;
  if (edge('down')) dir = 1;
  let side = 0;
  if (edge('left')) side = -1;
  if (edge('right')) side = 1;
  if (active && (dir || side || edge('a') || edge('b') || edge('start'))) {
    // (Start: in der Pause und ihren Untermenüs weiterfahren, sonst wie A – menus.js pad, R30-Antwort-r)
    menus.pad(dir, edge('a'), edge('b'), side, edge('start'));
  }
  // der rechte Stick scrollt lange Karten (der Abspann dankt jedem mit Namen)
  if (active) menus.scroll(padRoll(now.ry, dt));
  menuPad.prev = now;
}

const messeBild = bildrate(app, worldRT);
let drawn = false; // das Bild davor hat die Welt gezeichnet (nicht nur die große Karte)
let titelDa = false; // der Titel hat sein erstes Bild gezeichnet
let titelFrei = false; // das Ladebild ist ausgeblendet
let gerechnet = false; // der erste Schritt ist getan
const pollAt = []; // Zeitpunkte der Teilschritte eines Bilds für die Eingabe (stepTimes)
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (DEBUG && window.__MA && window.__MA.frozen) return;
  dt = dauerAus(dt);
  const dauer = dt * 1000; // so lange dauerte das Bild davor
  // Ein Schritt rechnet höchstens 1/20 s (Lenkung, Physik und Kurs sind darauf abgestimmt). Dauert ein Bild länger
  // (schwache Grafik, unter 20 Bildern je Sekunde), rechnet es mehrere solche Schritte und zeichnet nur den letzten –
  // so läuft das Spiel nicht mehr in Zeitlupe (Audit 3, Befund 9). Über 1/4 s (Tab im Hintergrund, Ruckler beim
  // Laden) zählt nicht mehr: Das wäre ein Sprung.
  const real = Math.min(dt, 1 / 4);
  const steps = Math.max(1, Math.ceil(real * 20 - 1e-6));
  dt = real / steps;
  const mapOpen = menus.current === 'karte'; // die große Karte deckt alles zu: dahinter kein 3D-Bild
  // Qualität „Auto“ vor dem Zeichnen: Sie misst das Bild davor (dt ist seine Dauer) und stellt die Schärfe für dieses
  // ein. Eine neue Schärfe legt die Zeichenfläche neu an, und die ist dann leer – erst danach gezeichnet, steht das
  // Bild; davor gezeichnet (so war es früher), blieb der Schirm bei jedem Schritt der Schärfe ein Bild lang schwarz
  // (ein Fehler in einem Bild steht im Fehlerkasten am Rand; das nächste Bild versucht es wieder)
  try {
    const bereit = warmTitel();
    if (!warmFertig()) {
      if (losWartet && menus.current !== 'title') losWartet = false;
      // Der erste Schritt baut die Landschaft und hat sein Bild für sich. Dann kommt zuerst, was der Titel zeigt: Das Menü
      // liegt derweil über dem Ladebild und braucht kaum Zeit. (Drosselt der Browser das Fenster auf ein Bild je Sekunde, sind
      // 30 ms davon zu wenig: Auf dem Laptop stand das Ladebild so eine halbe Minute da.) Dann nicht, solange das Ladebild
      // ausblendet, das soll ruhig gehen (unter der großen Karte sieht es niemand). Danach gehört die halbe Zeit dem Titel,
      // auch auf einem langsamen Rechner; wartet die Fahrt, nur noch ein kleiner Teil
      if (losWartet) warmSchritt(clamp(dauer, 400, 2000));
      else if (!bereit) {
        if (gerechnet) warmSchritt(dauer > 600 ? dauer / 2 : 30);
      } else if (titelFrei || mapOpen) warmSchritt(clamp(dauer / 2, 8, 1000));
    }
    if (losWartet && warmFertig()) {
      losWartet = false;
      startRun();
    }
    // (oder noch das Ladebild. Das letzte Stück davor und das erste Bild des Titels: jedes hat sein eigenes)
    const leer = mapOpen || !bereit;
    // („Auto“ sieht die Dauer des Bilds wie bisher höchstens als 1/20 s; während der Taktprobe auch die ungezeichneter Bilder)
    let still = (drawn || auto.still) && !leer && adaptResolution(Math.min(real, 1 / 20));
    // jeder Schritt fragt die Eingabe zu seiner eigenen Zeit ab: Eine Lenkkante wirkt in dem Schritt, in dem sie geschah
    // (Audit 9, Befund ZT2, 16.12.2026: Alle fragten mit derselben Zeit ab, der erste nahm alle Kanten des Bilds)
    stepTimes(input.lastPoll, performance.now(), steps, pollAt);
    for (let i = 0; i < steps; i++) {
      // Bei einem Ruckler verdeckt nur ein Bild den Schnitt an der Säule. Die Taktprobe darf
      // es nicht auslassen. Auch eine Taste im vorigen Teilschritt kann den Halt beginnen.
      if (still && stopRun.hindernisse && game.akku.sceneT() < stopRun.c.plan.c + STOP.shift) {
        auto.stop();
        still = false;
      }
      step(dt, { render: !leer && !still && i === steps - 1, t: pollAt[i] });
    }
    gerechnet = true;
    drawn = !leer && !still;
    messeBild(now, drawn);
    if (drawn && !titelDa) titelSteht();
  } catch (e) {
    reportError(e, 'Bild');
  }
}

function step(dt, { render = true, t } = {}) {
  simT += dt;
  stateT += dt;
  // (ein Wechsel der Punktdichte meldet nicht immer ein resize – Chromium mit emulierter Punktdichte etwa weder resize
  // noch matchMedia: Jeder Schritt sieht nach, onResize stellt die Schärfe neu)
  if (dichte() !== dprNow) onResize();
  // (t: Zeit des Teilschritts aus frame; ohne sie – Prüfstand __MA.step – jetzt)
  input.poll(t);
  pollMenuPad(menus.open, dt);
  const p = game.player;
  let ctl;
  let cockpitOn = false;
  let adamWave = 0;
  let adamLook = 0;
  let adamMegafon = 0;
  // (durch welches Fenster das Megafon ruft: 1 Fahrer, −1 Beifahrer – BrunnenTV mit dem Brunnen dort, scenes/tv.js)
  let adamMegaSeite = 1;
  // OMIs Gruß, wenn Mini Adam ausgeredet hat (auch erst nach der Übergabe; auf der Weltuhr: nicht mitten in der Pause)
  if (worldT >= chargeRun.greetT) chargeGreet();

  if (input.take('mute')) {
    settings.sound = !settings.sound;
    applySettings('sound');
    tabs.write();
    // (wie der Schalter unter Einstellungen: Die Stimmen haben ihren eigenen. Code-Audit 11 R78-A31, 24.12.2026: „🔇 Ton aus“
    // stand am Rand, und OMI sprach weiter)
    ui.toast(settings.sound ? '🔊 Geräusche an' : '🔇 Geräusche aus', 'info', 'ton', null, FRIST.antwort);
    menus.refresh('settings');
  }
  if (input.take('radio')) radioCycle();
  if (input.take('chat')) {
    settings.chat = !settings.chat;
    applySettings('chat');
    tabs.write();
    menus.refresh('settings');
  }

  switch (state) {
    case 'title': {
      // (ohne Ladepark – den hat jeder Startort – steht der Wagen am Start, die Kamera kreist um ihn)
      if (chargeRun.parked) chargeTitle();
      else {
        updateCarMatrix();
        placeDrone(dt, 'orbit');
      }
      adamLook = Math.sin(simT * 0.4) * 0.6;
      break;
    }
    case 'charge': {
      const c = chargeStep(dt);
      cockpitOn = c.inside;
      adamWave = c.wave;
      adamLook = c.look;
      break;
    }
    case 'drive': {
      if (paused) {
        // im Ladestopp bleiben Wagen und Kamera, wie die Szene sie zuletzt gestellt hat
        if (stopRun.on) {
          stopPose(stopRun.q);
          cockpitOn = stopRun.inside;
          break;
        }
        // in der BrunnenTV-Folge ebenso (die Kamera steht, wo sie war)
        if (tvRun.on) {
          updateCarMatrix();
          cockpitOn = tvRun.inside;
          break;
        }
        // am Kaugummiautomaten und beim Einkauf an der Parklücke ebenso
        if (kgRun.on || mkRun.on) {
          updateCarMatrix();
          cockpitOn = kgRun.inside || mkRun.inside;
          break;
        }
        updateCarMatrix();
        // der Blick wie im letzten Bild der Fahrt (Kurve, Neigung, Kopfruck), nur ohne das Zittern des Tempos – der
        // Kopf atmet weiter. (Audit 11 R11-K1: Mit dem bloßen Kopf ohne Blick in die Kurve drehte und kippte das Bild
        // beim Öffnen der Pause bis 4,5°, auf der Landstraße mitsamt Cockpit, und beim Weiterfahren wieder zurück.)
        if (view === 'cockpit') cockpitBlick(p, 0, 0);
        cockpitOn = view === 'cockpit';
        break;
      }
      // (ist der Stream schon zu Ende, geht es in den Abspann, nicht in die Pause)
      if (!game.over && input.take('pause')) {
        pause();
        break;
      }
      if (stopRun.fadeT > 0) {
        // nach dem Überspringen des Ladestopps blendet das Bild wieder auf (die BrunnenTV-Folge endet nie übersprungen)
        stopRun.fadeT = Math.max(0, stopRun.fadeT - dt);
        fxState.fade = stopRun.fadeT / STOP_FADE;
      }
      if (stopRun.on) {
        // Ladestopp: keine Taste überspringt ihn, wie BrunnenTV (Besitzer, Testfahrt 11.12.2026: „Szenen (Brunnen &
        // Laden) sollten nicht überspringbar sein“); das Spiel läuft weiter, der Spieler steht an seinem Halt (Wagen und
        // Kamera stellt stopPlace nach der Welt)
        STOP_CTL.device = input.lastDevice;
        p.speed = 0;
        // der Tempomat hält danach nichts von selbst: erst wieder, was der Spieler mit Strom erreicht (player.js cruiseSet)
        p.cruiseSet = null;
        game.update(dt, STOP_CTL, camera);
        stopTick();
        if (stopRun.on) break;
        // übergeben: der Wagen steht in der Spur, wo das Ausparken endet; ab dem nächsten Bild fährt der Spieler
        updateCarMatrix();
        if (view === 'cockpit') {
          cockpit.placeCamera(camera, carMatrix, simT, p.speed, 0, dt);
          setFov(58);
          cockpitOn = true;
        } else placeDrone(dt, 'follow');
        break;
      }
      if (tvRun.on) {
        // BrunnenTV: Der Wagen steht am Brunnen, bis die Folge vorbei ist – keine Taste überspringt sie (brunnentv.js);
        // Fenster, Megafon und Kamera stellt tvPlace nach der Welt
        STOP_CTL.device = input.lastDevice;
        p.speed = 0;
        // der Tempomat hält danach nichts von selbst: erst wieder, was der Spieler mit Strom erreicht (player.js cruiseSet)
        p.cruiseSet = null;
        game.update(dt, STOP_CTL, camera);
        zeigeAktion(aktionBtn, '');
        // Wo ist Walte? Hupen, wenn er im Bild ist (die Hupe selbst bleibt in der Folge stumm)
        if (input.take('horn')) tvHorn();
        tvTick();
        if (tvRun.on) break;
        // vorbei: ab dem nächsten Bild fährt der Spieler, die Kamera ist schon seine
        updateCarMatrix();
        if (view === 'cockpit') {
          cockpit.placeCamera(camera, carMatrix, simT, 0, 0, dt);
          setFov(58);
          cockpitOn = true;
        } else placeDrone(dt, 'follow');
        break;
      }
      // (auch, solange nur noch die Szene läuft: Endet der Stream von außen – „Stream beenden“, ein anderer Tab –, ist
      // die Runde im Spiel schon fort, Kaugummi.cutShort; erst kgTick räumt dann die Szene ab. Audit 11 R14-Z1: Der Zweig
      // fragte nur game.automat – Mini Adam blieb im Abspann am Automaten stehen, der Wagen rollte ohne ihn davon)
      if (game.automat || kgRun.on || mkRun.on) {
        // Kaugummiautomat (game/kaugummi.js, scenes/kaugummi.js): Der Wagen steht, Mini Adam ist draußen; die Aktionstaste und
        // die Hupe starten das Spiel und ziehen. Kamera und Figur stellt kgPlace nach der Welt. Ebenso der Einkauf an
        // der Parklücke (game/marktkauf.js, scenes/marktkauf.js), dort sucht man im Menü aus, was Mini Adam kauft
        if (!kgRun.on && !mkRun.on && game.automat) {
          // (ein Tipp zum Fahren räumt seine Karte: In der Szene liefe seine Zeit nicht ab, er stünde bis zum Ende da – auf
          // dem Handy auf dem Chat, und die Wette rutschte darunter auf Mini Adams Augen)
          showTip(ui, null);
          (game.markt.run ? mkBegin : kgBegin)(game.automat);
        }
        // Auch vor der Frage verbrauchen, damit eine gehaltene Lenktaste nicht als Tipp zählt.
        const ja = input.take('left'), nein = input.take('right');
        KG_CTL.farbtipp = game.kaugummi.run?.phase === 'angebot' && ja !== nein ? (ja ? 'ja' : 'nein') : null;
        KG_CTL.device = input.lastDevice;
        const hupe = input.take('horn');
        const taste = [input.take('kaugummi'), input.take('brunnen'), input.take('aktion')].some(Boolean);
        KG_CTL.horn = hupe && !game.markt.run;
        KG_CTL.kaugummi = taste && !game.markt.run;
        // Im Menü geht es mit den Pfeilen (oder W, A, S, D) hinauf und hinunter, die Aktionstaste, die Hupe und Enter nehmen
        const rauf = input.take('gas') || ja, runter = input.take('brake') || nein, enter = input.take('confirm');
        KG_CTL.kaufwahl = game.markt.run && { schritt: Number(runter) - Number(rauf), nimm: hupe || taste || enter, ding: kaufTipp };
        kaufTipp = null;
        p.speed = 0;
        p.cruiseSet = null;
        game.update(dt, KG_CTL, camera);
        kgTick();
        mkTick();
        zeigeAktion(aktionBtn, '');
        if (game.automat) break;
        // vorbei: ab dem nächsten Bild fährt der Spieler, die Kamera ist schon seine
        updateCarMatrix();
        if (view === 'cockpit') {
          cockpit.placeCamera(camera, carMatrix, simT, 0, 0, dt);
          setFov(58);
          cockpitOn = true;
        } else placeDrone(dt, 'follow');
        break;
      }
      const camKey = input.take('camera');
      if (camKey) {
        zeigeAnsicht(view === 'cockpit' ? 'drone' : 'cockpit');
        drone.init = false;
        ui.cameraLabel(view === 'cockpit' ? '🎥 Cockpit' : '🎥 Drohne');
        // der Chat zählt die Zooms mit (Memes: der Zoom-Zähler)
        game.memes.zoom();
      }
      ctl = {
        // Lenktasten mit Zeitstempel (steerLog) und Tastenstand am Bildende, Stick/Touch-Zug, Wisch-Spurwechsel
        // (Linksverkehr: Die Simulation ist seitenverkehrt, Lenken nach rechts fährt dort nach links – auf dem Bild,
        // das wieder gespiegelt ist, also nach rechts; world/spiegel.js)
        steer: SPIEGEL.on ? -input.steer : input.steer,
        steerKey: SPIEGEL.on ? -input.steerKey : input.steerKey,
        steerLog: SPIEGEL.on ? spiegelLog(input.steerLog) : input.steerLog,
        steerCancelled: input.steerCancelled,
        analog: SPIEGEL.on ? -input.analog : input.analog,
        lane: SPIEGEL.on ? -input.lane : input.lane,
        throttle: input.throttle,
        brake: input.brake,
        // Pedale von Tasten, Knöpfen oder Touch bauen sich beim Halten auf (Player PEDAL), Trigger wirken direkt
        gasKey: input.gasKey,
        brakeKey: input.brakeKey,
        gasTrigger: input.gasTrigger,
        brakeTrigger: input.brakeTrigger,
        pedalLog: input.pedalLog,
        // nur diese Steuerung (die eigenen Eingaben des Spielers) darf den Rückwärtsgang einlegen
        reverse: true,
        horn: input.take('horn'),
        wiper: input.take('wiper'),
        megafon: input.take('megafon'),
        aktion: input.take('aktion') ? aktionBtn.dataset.aktion : '',
        ladestopp: input.take('ladestopp'),
        brunnen: input.take('brunnen'),
        kaugummi: input.take('kaugummi'),
        device: input.lastDevice,
        // Krümmung und Steigung unter dem Wagen aus dem Kurs (courseEnv); auf dem Prüfstand (?debug) lässt sich
        // stattdessen eine Probe einhängen: __MA.kappaProbe(s), __MA.gradeProbe(s)
        kappa: DEBUG && window.__MA && window.__MA.kappaProbe ? window.__MA.kappaProbe(p.s) : courseEnv.kappa,
        grade: DEBUG && window.__MA && window.__MA.gradeProbe ? window.__MA.gradeProbe(p.s) : courseEnv.grade,
      };
      // der Autopilot hält das Tempolimit, der Spieler darf schneller (Player.lawful). auto = 'lenken': Er lenkt nur, Strom
      // und Bremse bleiben die der Eingabe, und der Wagen ist nicht brav (Code-Audit 8, Befund T3, 16.12.2026: so tritt
      // der Fuß der Pedal-Probe wie der eines Menschen über die Eingabe aufs Pedal – vorher schrieb sie ihn erst kurz vor
      // Player.update in ctl und übertünchte, was dazwischen an Pedal dazukam)
      const pilot = DEBUG && window.__MA.xxl ? window.__MA.xxl.auto : false;
      p.lawful = !!pilot && pilot !== 'lenken';
      if (pilot) xxlAuto(p, ctl, p.lawful);
      game.update(dt, ctl, camera);
      if ((interimT -= dt) <= 0) storeInterim();
      waveAtWalkers(dt, p);
      zeigeAktion(aktionBtn, aktion(game));
      driveHintTick(dt, ctl);
      tipsTick(dt, ctl, camKey);
      // Leitplanke: der Kopf ruckt zur Planke hin, Gamepad und Handy rütteln kurz (zur Seite am Wagen: im Linksverkehr
      // steht die Planke, die die Simulation links hat, im Bild rechts – Player.wagenSeite, Audit 9, Befund FP2)
      for (const e of p.events) {
        if (e.type !== 'rail') continue;
        jolt.hit(e.wagen, e.hard ? 0.5 : 0.3);
        input.rumble(e.hard ? 0.6 : 0.3, e.hard ? 140 : 80);
      }
      // ABS bei Vollbremsung: feines Pulsieren im Pedal – am Gamepad und Handy, im Bild ein leichtes Zittern
      absPulse -= dt;
      if (p.abs > 0) {
        cockpit.shake = Math.max(cockpit.shake, 0.05 * p.abs);
        if (absPulse <= 0) {
          absPulse = 0.14;
          input.rumble(0.3 * p.abs, 70);
        }
      }
      // Fahrbahn: jede Fuge zweimal (Vorder-, dann Hinterachse) – Karosserie, Ton und Gamepad; dazu die Rauheit des Belags
      const sec = xxl.trip ? xxl.trip.section : null;
      for (const b of fahrbahn.update({ s: p.s, v: p.speed, kind: sec ? sec.kind : 'ab', shoulder: p.onShoulder, joints: bridgeJoints(sec) })) {
        chassis.bump(b.power, b.axle);
        audio.thump(b.power);
        if (b.power > 0.12) input.rumble(0.1 + 0.5 * b.power, 40 + 40 * b.power);
      }
      chassis.rough = fahrbahn.rough;
      // Haftgrenze: Das Lenkrad zittert, am Gamepad ein feines Pulsieren, bevor der Wagen schiebt
      chassis.grip = p.squeal;
      gripPulse -= dt;
      if (p.squeal > 0.25 && gripPulse <= 0) {
        gripPulse = 0.12;
        input.rumble(0.15 + 0.35 * p.squeal, 60);
      }
      chassis.update(dt, p.latAcc, p.firm, p.lonAcc);
      updateCarMatrix();
      updateLookAhead(dt, p);
      jolt.update(dt);
      // (die Grenzen dieser Bewegung, an der Baustelle die Baken: xxlStep setzt gleich die der nächsten)
      grenzen.links = p.limits.left;
      grenzen.rechts = p.limits.right;
      if (view === 'cockpit') {
        cockpitBlick(p, p.speed, dt);
        setFov(58 + speedFov(p.kmh, dt), undefined, NAH.fahrt);
        cockpitOn = true;
      } else {
        // das Tempo-Gefühl folgt dem Tempo auch in der Drohne: Zurück im Cockpit stimmt der Bildwinkel gleich (R11-K3)
        speedFov(p.kmh, dt);
        placeDrone(dt, 'follow');
      }
      if (game.over) {
        state = 'ending';
        stateT = 0;
        liveOff();
        drone.init = false;
        finishRun();
      }
      break;
    }
    case 'ending':
    case 'over': {
      // der Tesla rollt aus, der Verkehr fährt weiter (ohne Rempler, aber auch nicht durch einen Wagen hindurch)
      abspannFahrt(dt, simT, p, traffic, game.weather.level);
      // Sammelsachen bleiben an ihrem Platz auf der Straße (eingesammelt wird nichts mehr)
      pickups.update(dt, simT, p, camera, false);
      chassis.update(dt, p.latAcc, p.firm, p.lonAcc);
      updateCarMatrix();
      placeDrone(dt, 'orbit');
      adamLook = Math.sin(stateT * 0.5) * 0.8;
      // nach dem letzten Rempler (Werkstatt) der kleine, verlegene Gruß (game/wave.js); sonst winkt er im Abspann nicht
      if (state === 'ending' && game.over && game.over.reason === 'werkstatt' && stateT >= WAVE.afterCrash && stateT - dt < WAVE.afterCrash) game.waveAt('unfall');
      if (state === 'ending' && stateT > 2.6) {
        state = 'over';
        ui.show(false);
        menus.show('over', overDaten());
      }
      break;
    }
    default:
      break;
  }

  // --- Welt aktualisieren -------------------------------------------------------
  const s = p.s;
  const w = game.weather ? game.weather.level : 0;
  const flocken = game.weather?.flocken ?? 0; // so viel davon ist Schnee
  // der Himmel zieht schon vor dem Schauer zu und klart erst danach auf
  const cloud = Math.max(w, game.weather ? game.weather.sky || 0 : 0);
  tageslicht(state === 'title' ? (settings.startzeit ?? START_MINUTEN) : (game.clock ?? START_MINUTEN), phase);
  const frozen = paused;
  if (!frozen) {
    // die Weltuhr geht mit der Welt (alles in diesem Block liest sie und keine andere Uhr – weltuhr-test)
    worldT += dt;
    // zuerst die Fahrt fortschreiben (trip.update) – der Kurs liest gleich danach, welchen Weg sie nimmt
    xxlStep(p, w, dt, flocken);
    // Ladestopp: Wagen und Kamera der Szene im Rahmen des Parks, wie ihn xxlStep eben gestellt hat
    if (stopRun.on) {
      const a = stopPlace(dt);
      cockpitOn = a.inside;
      adamLook = a.look;
    }
    // BrunnenTV: Fenster, Megafon und Kamera der Folge
    if (tvRun.on) {
      const a = tvPlace(dt);
      cockpitOn = a.inside;
      adamLook = a.look;
      adamMegafon = a.megafon;
      adamMegaSeite = a.megaSeite;
    }
    // Kaugummiautomat: Kamera, Figur, Griff und Klappe der Ziehung
    if (kgRun.on) cockpitOn = kgPlace(dt).inside;
    // Einkauf an der Parklücke, am Weihnachtsmarkt oder im Laden: Kamera, Figur und Mitbringsel
    if (mkRun.on) cockpitOn = mkPlace(dt).inside;
    // Verlauf der Straße in die Tabelle des Shaders; Prüfstand (?debug): flache Welt, damit Bausteine unverzerrt
    // begutachtet werden können
    if (DEBUG && window.__MA && window.__MA.flat) {
      curveTable.flat();
      courseEnv.kappa = courseEnv.grade = 0;
      sky.turn(0);
    } else {
      if (courseTick) courseTick(s, dt);
      spiegelTick();
      const st = course.fill(courseTrip, s, curveTable, dt, SPIEGEL.on);
      courseEnv.kappa = st.kappa;
      courseEnv.grade = st.grade;
      // Prüfstand: Blickrichtung des Horizonts festhalten (__MA.horizonAt)
      sky.turn(DEBUG && window.__MA && window.__MA.skyPsi != null ? window.__MA.skyPsi : st.psi);
      skyView.mapX = st.mapX;
      skyView.mapZ = st.mapZ;
      // Höhe, Krümmung und Bezugslinie der Straße am Spieler: Daran rasten die Schattenkarten auf die Welt ein (sky.js
      // placeShadow)
      skyView.y = st.y;
      skyView.kappa = st.kappa;
      skyView.xref = st.xref;
      skyView.psi = st.psi;
    }
    sky.schneedecke(game.schneeHier());
    sky.laubwald(xxl.bodenfarbe.laub, xxl.bodenfarbe.frisch);
    schneeEntlang(game.kalender, courseTrip, s, curveTable);
    curveTable.commit(renderer);
    // Fangboden unter den Falten enger Kurven (xxl/fangboden.js): braucht die Tabelle dieses Bilds
    xxl.fang.update(renderer, s, xxl.holeList, xxl.towns.band);
    // der Popcorn-Stand geht nach der Ladeszene nur, wo keine Kamera hinsieht (Kamera und Krümmung stehen jetzt)
    popStand.tick(standCams(cockpitOn));
    // die Hügelkette am Horizont steigt und sinkt mit der Straße, wo sie im Dunst verschwindet
    skyView.hillY = clamp(curveAt(1500).y * 0.7, -90, 90);
    // (das Cockpit wird im Linksverkehr nicht mitgespiegelt: Sonne und Umgebungsbild, wie das Bild sie zeigt – R44-D1)
    cockpit.scene.environmentRotation.copy(sky.bildEnvRotation);
    const L = game.left || { glow: 0 };
    road.update(s, dt, worldT, L.glow || 0, L.open && L.timer < 10 ? 1 : 0);
    curveSigns.update(course, s, xxlSignShear);
    const nass = nassBei(w, flocken);
    road.setWet(nass);
    scenery.setWet(nass);
    scenery.update(s, dt);
    sky.setOvercast(cloud * 0.95);
    sky.setSchneefall(w * flocken);
    const tr = xxl.trip;
    const Q = dachQuellen;
    Q.sections = tr ? tr.cur.sections : undefined;
    Q.anschluesse = xxl.anschluesse.list;
    Q.towns = xxl.towns.items;
    Q.path = tr ? tr.cur : null;
    Q.s = s;
    Q.x = p.x;
    Q.lo = s - 30;
    Q.hi = s + 70;
    daecher.collect(Q);
    // (unter den großen Dächern der Terminals bleibt die Fahrbahn trocken, unter Brücken nicht: world/dach.js trocken,
    // Entscheidung des Eigentümers 20.12.2026)
    daecher.trocken(Q.sections, s - TROCKEN_SICHT.hinter, s + TROCKEN_SICHT.voraus);
    xxl.mats.setTrocken(daecher, s);
    // (beim Ladestopp steht der Wagen der Szene rückwärts in der Bucht unter dem Ladedach: dessen Lage im Park zählt)
    const amPark = stopRun.on && stopRun.town && stopRun.town.sec;
    dachCover = daecher.cover(amPark ? stopRun.town.sec.s0 + stopRun.q.u : s, amPark ? stopRun.q.x : p.x);
    const seitenZiel = w * (1 - dachCover);
    seitenRegen += (seitenZiel - seitenRegen) * (1 - Math.exp(-dt / (seitenZiel < seitenRegen ? 1.5 : 2.5)));
    windshield.setCover(dachCover);
    rain.update(dt, worldT, { speed: p.speed, s, camX: camera.position.x, intensity: w, roofs: daecher, flocken, camera, lage: skyView });
    // Lenkrad, Hände und Vorderräder zeigen die Lenkung des Bilds (Linksverkehr: die Simulation lenkt seitenverkehrt)
    const wheelV = SPIEGEL.on ? -p.wheel : p.wheel;
    tesla.update(dt, stopRun.on ? stopRun.v : p.v, wheelV, worldT); // rückwärts drehen die Räder rückwärts
    teslaDamage.update(dt, worldT, p.damage, p.speed);
    cabinDamage.update(dt, worldT, p.damage, p.speed, cockpitOn);
    // (am Supercharger, im Titel und in der Startszene, steht der Wagen beim Laden in P: ohne Bremslicht; beim Ladestopp
    // leuchtet es, solange er in R wartet und wenn er vor der Bucht anhält. In P steht er auch in der Folge, am
    // Kaugummiautomaten und geparkt beim Einkauf. Code-Audit 11 R78-A21, 24.12.2026: Dort leuchtete es, obwohl Mini
    // Adam draußen auf seiner Kiste stand)
    const inP = tvRun.on || kgRun.on || !!game.markt.run?.geparkt;
    tesla.setBrake(stopRun.on ? stopRun.brake : !inP && state !== 'charge' && !(state === 'title' && chargeRun.parked) && (p.braking > 0.1 || p.speed < 1));
    // (Rückfahrlicht und Rückfahrkamera vom Wagen der Szene nur, solange sie läuft, wie Tempo, Bremslicht und Gang –
    // Audit 9, Befund ZS2)
    tesla.setReverse(p.gear === 'R' || (stopRun.on && stopRun.rev));
    // (als Letzter im Stau der Warnblinker, wie bei allen anderen: world/traffic.js stauende)
    tesla.setBlink(state === 'drive' ? traffic.P.blink : 0);
    const adamOpts = adamFrame(dt, { steer: wheelV, wave: adamWave, look: adamLook, megafon: adamMegafon, megaSeite: adamMegaSeite });
    tesla.adam.animate(worldT, adamOpts);
    facecam.adam.animate(worldT, adamOpts);
    // so viel Sonne kommt gerade am Wagen an (Wolkenschatten): Innenraum und Facecam gehen mit
    const sunHere = cloudSunAt(p.x, 0) * (1 - 0.9 * phase.nacht) * (1 - 0.4 * phase.gold);
    facecam.update({ t: worldT, dt, steer: wheelV, overcast: cloud, sun: sunHere, nacht: phase.nacht, speed: p.speed, shake: cockpit.shake, rain: seitenRegen, flocken, world: sideOn() });
    const showcase = stopRun.on || tvRun.on || (kgRun.on && !kgRun.inside) || (mkRun.on && !mkRun.inside) || state === 'title' || state === 'charge' || state === 'ending' || state === 'over';
    // (nachts gedimmt: Dann ist sie das einzige Licht im Wagen, und Mini Adams Nase war weiß)
    // (beim Einkauf leuchtet sie Mini Adam an, scenes/marktkauf.js)
    tesla.cabinLight.intensity = cockpitOn ? 0 : mkRun.on ? mkLicht(phase.nacht) : (showcase ? 3.2 : 0.9) * (1 - 0.75 * phase.nacht);
    sky.cloudShade = showcase ? 0 : 1;
    // Der weiche Schatten unter den Autos ist kräftiger, wo die Sonne keinen wirft: unter Wolken, bei Regen, nachts und auf der
    // niedrigen Grafikstufe (nachts und dort schwebten sie)
    const schattenlos = quality.shadows ? Math.max(cloud, phase.nacht) : 1;
    tesla.setGroundShade(schattenlos);
    setVehicleGround(schattenlos);
    tesla.setNacht(phase.nacht, !!game.weather && game.darkDisplay);
    tesla.setDach(daecher.naechstes(s - tesla.root.position.z, tesla.root.position.x), s, sunUniforms.uTag.value);
    // (die Kamera des Cockpits: der Film liegt auf dessen Scheibe, auch im Linksverkehr – Audit 9, Befund RD5; main/bild.js)
    windshield.update(dt, { speed: p.speed, camera: cockpitCam, carMatrix });
    // Tacho und Navi-Karte der Drohnenansicht (ui/drone-hud.js): der Mittelbildschirm zeichnet dafür weiter, und jedes
    // neue Bild landet dort (onDraw) – im Cockpit, in Szenen und außerhalb der Fahrt ist das Kärtchen aus
    const droneHudOn = state === 'drive' && view === 'drone' && !cockpitOn && !stopRun.on && !tvRun.on && !kgRun.on && !mkRun.on;
    ui.droneHud.show(droneHudOn);
    cockpit.screen.hudOut = ui.droneHud.on;
    // den Zustand des Mittelbildschirms nur bauen, wenn er in diesem Bild zeichnet (höchstens 15-mal je Sekunde)
    const scr = game.screenState && cockpit.screen.due(dt, cockpitOn) ? safeScreen() : null;
    // Ladestopp: das Display zeigt den Gang des Wagens der Szene (in R mit dem Bild der Rückfahrkamera)
    if (scr && stopRun.on) scr.gear = stopRun.gear;
    if (scr && inP) scr.gear = 'P';
    if (scr) scr.trunk = fxState.trunk;
    if (scr) {
      // Karte, Route, Ansage und Ziel des Mittelbildschirms kommen aus der Fahrt der Welt (COMMON.md §9)
      xxlScreenNav.model = xxlNav;
      xxlScreenNav.bidder = scr.navi.bidder;
      xxlScreenNav.bid = scr.navi.bid;
      xxlScreenNav.bar = scr.navi.bar;
      xxlScreenNav.wait = scr.navi.wait;
      xxlScreenNav.clockMin = game.clock;
      xxlScreenNav.visible = cockpitOn;
      scr.nav = xxlScreenNav;
      // die Spuransicht daneben zeigt den Querschnitt, auf dem der Wagen fährt (Rampe, Landstraße, Ort), und die
      // gesperrte linke Spur nur auf der Autobahn
      xxlScreenRoad.lanes = xxlLimits.lanes;
      xxlScreenRoad.extraLane = xxlLimits.extraLane;
      xxlScreenRoad.autobahn = !game.offAutobahn;
      scr.road = xxlScreenRoad;
      scr.nav.visited = save.visits;
    }
    if ((mapHudT -= dt) <= 0) {
      mapHudT = 0.25;
      turnIns = state === 'drive' ? xxlNav.instruction() : null;
      ui.setTurn(turnIns);
    }
    cockpit.update({
      dt, t: worldT, steer: wheelV, latAcc: SPIEGEL.on ? -p.latAccSm : p.latAccSm, grip: state === 'drive' ? chassis.grip : 0, wiperAngles: windshield.angles, wiperFlex: windshield.flex,
      sunDir: sky.bildSonne, overcast: cloud, sun: sunHere, nacht: phase.nacht, adam: adamOpts, gesture: tesla.adam.pose === 'drive' ? tesla.adam.gestures : null,
      screen: scr, radar: game.radarAlarm, rear: cockpitOn && (p.gear === 'R' || (stopRun.on && stopRun.rev)), visible: cockpitOn,
    });
    if (fxState.trunk > 0) fxState.trunk = Math.max(0, fxState.trunk - dt);
  }
  const wagen = carMatrix.elements;
  sunUniforms.uWagen.value.set(wagen[12], wagen[14], -wagen[8], -wagen[10]);
  sunUniforms.uHoehe.value = wagen[13];
  sunUniforms.uSteigung.value = courseEnv.grade;
  sunUniforms.uLampe.value = phase.lampen;
  tesla.setLicht(Math.max(phase.lampen, regenlicht(sunUniforms.uNass.value)));
  sky.update(frozen ? 0 : dt, camera, s, simT, skyView);
  // (leiser, solange OMI oder das Sprachstudio sprechen oder BrunnenTV läuft, nur im laufenden Stream: game.radioDuck;
  // stumm ohne Ton und solange der Hausmeister der Großfamilie alle Frequenzen löscht: game.radioStumm; in der Pause spielt
  // es weiter, ein Lied, das noch vor der Pause auf seine Ansage wartete, wartet mit ihr: radio.js update – eins, das in
  // der Pause gewählt wird, beginnt gleich: radioCycle)
  radio.cueNext = (game.running && !paused) || imAbspann();
  radio.update(dt, { sound: settings.sound, duck: radioLeise(), gain: settings.radioVolume * settings.volume * (game.radioStumm ? 0 : 1), paused: frozen });
  audio.update(dt, {
    // (unter einem Dach trommelt kein Regen auf den Wagen)
    speed: p.speed, throttle: p.throttle, rain: w * (1 - dachCover), flocken, sirenLevel: game.sirenLevel || 0, inCabin: cockpitOn, paused: frozen || state === 'over',
    // Quietschen an der Haftgrenze; Klappern wächst mit den verbrauchten Karosserie-Punkten (0 … 3)
    squeal: state === 'drive' ? p.squeal : 0, rattle: state === 'drive' ? (3 * p.hits) / p.maxHits : 0,
    abs: state === 'drive' ? p.abs : 0,
    rough: state === 'drive' ? fahrbahn.rough : 0,
  });

  // Effekte: Rütteln und Blitz gehören zur Kamera und klingen auch in der Pause ab; Glitch-Bild und Frosch-Flackern
  // stehen wie die Welt (Audit 9, Befund ZT7, 16.12.2026: sie liefen hinter dem Pausenmenü ab und waren nach „Weiter“
  // vorbei)
  const worldDt = frozen ? 0 : dt;
  cockpit.shake = Math.max(0, cockpit.shake - dt * 1.6);
  fxState.flash = Math.max(0, fxState.flash - dt * 3.5);
  fxState.glitch = Math.max(0, fxState.glitch - worldDt);
  fxState.green = Math.max(0, fxState.green - worldDt);
  U.uTime.value = worldT;
  U.uFlash.value = fxState.flash;
  U.uGlitch.value = fxState.glitch > 0 ? 0.6 + 0.4 * Math.sin(worldT * 40) : 0;
  // Frosch (grünes Flackern, Codewort aus dem Stream): zwei weiche Wellen statt eines Stroboskops – das harte Blinken mit
  // gut vier Blitzen je Sekunde über das ganze Bild war zu grell (Testfahrt 11.12.2026) und lag über der Grenze von drei
  // Blitzen je Sekunde, die für Lichtempfindliche gilt
  U.uGreen.value = fxState.green > 0 ? FROSCH_WELLE * Math.sin(Math.PI * FROSCH_WELLEN * (1 - fxState.green / (fxState.greenDur || 1))) ** 2 : 0;
  U.uFade.value = state === 'charge' || stopRun.on || stopRun.fadeT > 0 || tvRun.on || kgRun.on || mkRun.on ? clamp(fxState.fade, 0, 1) : 0;
  // Überfahrt in ein Land mit der anderen Fahrseite: kurz schwarz, in der Dunkelheit kippt die Welt (spiegelTick)
  U.uFade.value = Math.max(U.uFade.value, spiegelFade);
  // Sättigung des Weltbilds: bei Sonne einen Hauch mehr, unter Wolken weniger. Bis zur Nachjustierung nach Stufe 1
  // (09.12.2026) nahmen die Wolken 0,25 weg; mit AgX war das zu viel (bewölkt und im Regen grau statt farbig)
  U.uSat.value = 1.08 - cloud * 0.15;

  // Wo das Bild beginnt: erst hier, wo Kamera, Verkehr und Gegenverkehr dieses Bilds stehen
  platz.links = Math.max(grenzen.links, p.limits.left) - p.w / 2;
  platz.rechts = Math.min(grenzen.rechts, p.limits.right) + p.w / 2;
  nachbarn[0] = traffic.cars;
  nachbarn[1] = traffic.oncoming;
  nachbarn[2] = gegen.cars;
  fahrtBeginn(paused ? 0 : dt, { faehrt: state === 'drive', platz, wagen: nachbarn, regen: w > 0, drohne: !cockpitOn });
  if (DEBUG && window.__MA && window.__MA.camHook) window.__MA.camHook(camera, carMatrix);
  document.body.classList.toggle('playing', state === 'drive' && !paused);
  // (in BrunnenTV tun nur Pause und Hupe etwas, am Kaugummiautomaten ist das ganze Bild die Taste, sonst nur die Pause)
  touch.tipp.hidden = game.kaugummi.run?.phase !== 'ziehen';
  touch.szene(tvRun.on ? 'folge' : kgRun.on ? 'szene-automat' : stopRun.on || mkRun.on ? 'szene-halt' : '');
  // (im Abspann und im Stand ohne Szene darf der Bildschirm nach ein paar Minuten ausgehen: WACH.ruhe)
  wach.update(dt, !paused && state !== 'loading' && state !== 'title', !!touch.inSzene || p.speed > 0.3 || state === 'charge');
  // (ohne Pause – nach „Weiter“, Neustart, Ende aus der Pause – laufen die angehaltenen Bewegungen des HUD weiter: R52-P1)
  if (!paused) ui.anhalten(false);
  // Speichern scheitert, auf Touch: kurz oben als Hinweis, sobald gefahren wird – höchstens einmal je Stream (seine
  // Kennung tabs.since; src/ui/speicherhinweis.js speicherToast). Im Menü steht die Zeile.
  if (IS_TOUCH && state === 'drive' && !paused && !menus.open) speicherToast(tabs.since, (text) => ui.toast(text, 'warn', 'speicher'));
  document.body.classList.toggle('drone', view === 'drone');
  // Facecam-Rahmen vor dem Rendern setzen, damit Bild und Rahmen im selben Bild an derselben Stelle sind
  setFacecamBox(ui.placeFacecam(paused ? 0 : dt, state === 'drive' && cockpitOn));
  if (render) renderFrame((shownInside = cockpitOn));
  // in der Pause bleiben Banner, Geld-Anzeigen und Funkloch stehen
  // (der Tacho läuft im Ausklang nach dem Stream weiter, bis der Wagen steht: hudTacho)
  ui.update(paused ? 0 : dt, state === 'drive' || state === 'charge' ? game : null, hudTacho(state, cockpit.screen, p.kmh));
  input.endFrame();
}

function safeScreen() {
  let st;
  try {
    st = game.running || game.over ? game.screenState() : idleScreen();
  } catch (e) {
    // der Bildschirm zeigt dann die Werte des Titels – und der Fehlerkasten den Fehler (gleiche zählt er nur hoch).
    // (Audit 8, Befund UT-7, 16.12.2026: Der Fehler ging still verloren; der Spieler sah nur falsche Werte, voller Akku,
    // 10:00, 17 °C, und keine Testfahrt bemerkte ihn)
    reportError(e, 'Bildschirm');
    st = idleScreen();
  }
  // (das Radio gehört zum Wagen, nicht zur Fahrt: oben in der Leiste, solange es an ist)
  st.radio = radio.label;
  return st;
}

/** Mittelbildschirm ohne laufenden Stream (Titel): Navi ohne Gebot, Akku voll. */
function idleScreen() {
  const p = game.player;
  return {
    dark: false, battery: 100, speedKmh: p.kmh, limit: null, playerX: p.x, leftLane: 0, cars: traffic.nearby(p, 125), s: p.s,
    navi: game.navi.screen(), clock: fmtClock(settings.startzeit ?? START_MINUTEN), temp: 17, funkloch: 0, wiperOn: false,
  };
}

// --- Start ---------------------------------------------------------------------------------
// Jede Nutzer-Geste weckt den Ton (audio.init) und gibt auf dem iPhone/iPad die Sprachausgabe und die <audio>-Elemente
// frei: WebKit verlangt für den ersten speak() und das erste play() jedes Elements eine Geste, danach dürfen sie auch aus
// der Spielschleife und aus Zeitgebern kommen. (Audit 9, Befund BR2, 16.12.2026: Das Spiel sprach nie in einer Geste –
// auf dem iPhone blieben OMI, Sprachstudio und BrunnenTV stumm, Wololo und das Radio per Taste R ebenso.) Mehrere Arten,
// weil WebKit nicht jede als Geste zählt (ein Finger oft erst beim Loslassen: touchend, click); was frei ist, tut nichts
// mehr. (capture: vor jedem Hörer, der das Ereignis anhält)
// Jede Freigabe für sich: Wirft eine (ein Browser, dessen Web Audio wirft), bekommen die anderen ihre Geste trotzdem, und
// der Fehler landet danach im Fehlerkasten (Audit 11, Befund B3).
const geste = () => {
  for (const frei of [() => audio.init(), () => speech.unlock(), () => radio.unlock(), () => audio.unlockClip()]) {
    try {
      frei();
    } catch (e) {
      setTimeout(() => {
        throw e;
      });
    }
  }
};
for (const art of ['pointerdown', 'keydown', 'touchend', 'click']) window.addEventListener(art, geste, { capture: true, passive: true });
/**
 * Die Seite wird verborgen, eingefroren oder verlassen, während eine Folge BrunnenTV läuft, die ihr Standbild noch nicht
 * hat (es kommt erst zur Sekunde ALBUM_PIC.t): jetzt eins, gleich gespeichert (Code-Audit 11, Befund B4, 19.12.2026).
 * Die Folge steht schon im Album (tv.js) – nach Neuladen, Schließen oder Verwerfen der Seite in diesen gut acht
 * Sekunden stand sie für immer ohne Bild darin. (Wie „Neustart“ und „Stream beenden“, Audit 8 UT-6; picDone bleibt:
 * Läuft die Folge weiter, ersetzt das Standbild zur Sekunde ALBUM_PIC.t dieses.)
 */
function leaveShot() {
  // (ein Fehler beim Zeichnen – die Bildschleife fängt ihn ebenso ab – darf den Zwischenstand danach nicht aufhalten:
  // Audit 11 R2-V3, 19.12.2026 – sonst flog er aus pagehide, und der Stream seit dem letzten Zwischenstand war fort)
  try {
    if (tvRun.on && !tvRun.picDone) takeAlbumShot(tvRun, { sofort: true });
  } catch (e) {
    reportError(e, 'Standbild');
  }
}
document.addEventListener('visibilitychange', () => {
  // im Hintergrund läuft requestAnimationFrame nicht, also den Ton direkt anhalten
  // (die Sprachausgabe in jedem Zustand, nicht nur über pause – das gilt nur in der Fahrt: Audit 11 R10-T1, 19.12.2026.
  // In Startszene, Abspann und Titel sprach sie im Hintergrund weiter, und das Ende einer Liedansage im Abspann ließ das
  // Lied im verborgenen Tab losspielen, radio.release. Zurück im Tab spricht sie weiter, außer das Spiel steht in der Pause.)
  if (document.hidden) {
    pause();
    audio.suspend();
    radio.hold(true);
    speech.pause(true);
    leaveShot();
    storeInterim();
  } else {
    audio.resume();
    radio.hold(false);
    if (!paused) speech.pause(false);
  }
});
// (pagehide kommt auch dort, wo die Seite ohne visibilitychange endet, etwa beim Neuladen; persisted: Sie geht vielleicht
// nur in den bfcache und kommt zurück – dann meldet sie sich nicht ab. Ein nachgestelltes Ereignis der Prüfstände hat
// kein persisted und schreibt nur den Zwischenstand)
window.addEventListener('pagehide', (e) => {
  leaveShot();
  storeInterim(e.persisted === false);
});
// der Browser friert die verborgene Seite ein (Chromium, Page Lifecycle): Danach läuft hier nichts mehr, vielleicht wird
// sie verworfen – was dem Spielstand im Speicher noch fehlt, jetzt schreiben (main/tabs.js interim; Durchsicht der Folge
// zu Audit 9, 17.12.2026)
document.addEventListener('freeze', () => {
  leaveShot();
  storeInterim();
});
// Zwei Tabs (Audit 3, Befund 7): Schreibt ein anderer Tab den Spielstand, liest dieser ihn neu – sonst schriebe er beim
// nächsten Speichern ein altes Guthaben zurück. Startet dort ein Stream, während hier einer offen ist, endet dieser
// (main/tabs.js sync)
window.addEventListener('storage', (e) => {
  if (e.key !== SAVE_KEY || !e.newValue) return;
  const vorher = gezeigt();
  tabs.sync();
  nachAnderemTab(vorher);
});
// aus dem bfcache zurück (Zurück-Taste): Ereignisse anderer Tabs kamen dort nicht an
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  const vorher = gezeigt();
  tabs.restore();
  nachAnderemTab(vorher);
});

/** Was Titel und Shop aus dem Spielstand zeigen (nachAnderemTab: Hat ein anderer Tab daran etwas geändert?). */
const GEZEIGT = ['wallet', 'best', 'stats', 'visits', 'upgrades', 'startNext', 'megafonNote', 'streamNote'];
const gezeigt = () => JSON.stringify(GEZEIGT.map((k) => save[k]));

/**
 * Ein anderer Tab hat den Spielstand geschrieben, und dieser hat ihn neu gelesen (main/tabs.js sync): Steht hier der
 * Titel, beginnt der nächste Stream dort, wo der Spielstand jetzt sagt – der andere Tab hat den Startort vielleicht neu
 * gezogen (sein Stream ist zu Ende) oder geleert (sein Stream läuft: Dann zieht dieser Tab einen und schreibt ihn) –, und
 * der Wagen steht in dessen Ladepark. Titel, Shop und Abspann zeigen den neuen Stand. (Audit 11 R11-S1, 19.12.2026: Beides blieb
 * beim alten Stand, bis etwas den Titel neu aufbaute – „Start Fulda“ und 100 €, „Losfahren“ begann in Darmstadt, im
 * Speicher standen 140 €.) Neu gezeichnet wird nur, wenn sich etwas Gezeigtes geändert hat: Ein laufender Stream im
 * anderen Tab schreibt alle paar Sekunden seinen Zwischenstand, und ein neuer Aufbau nähme dem Menü den Fokus.
 */
function nachAnderemTab(vorher) {
  // (der Shop ist auch aus dem Abspann offen, und der Abspann zeigt das Guthaben: Audit 11 R14-Z2, 19.12.2026 – dort
  // blieb beides beim alten Stand, „0,00 €“ im Shop bei 77 € im Speicher)
  if (state !== 'title' && state !== 'over') return;
  titelStart();
  if (gezeigt() === vorher) return;
  applyCosmetics();
  // (… und die große Karte, offen über dem Titel oder dem Abspann: Startort, Wagen und Besuche – Code-Audit 11 R38-D2)
  for (const name of ['title', 'shop', 'over', 'karte']) menus.refresh(name);
}

/**
 * Steht der Titel, beginnt der nächste Stream dort, wo der Spielstand jetzt sagt (zieht einen, wenn er keinen nennt, und
 * schreibt nur dann), und der Wagen steht in dessen Ladepark – nach jedem Ersetzen des Spielstands: ein anderer Tab hat
 * ihn geschrieben (nachAnderemTab) oder „Spielstand zurücksetzen“ hier. (Code-Audit 11 R36-M1, 20.12.2026: Nach dem
 * Zurücksetzen im Titel sagte er „Start Erlensee“, der Wagen stand weiter im Ladepark des alten Startorts, die Karte
 * nannte diesen „Hier startet der nächste Stream“ – „Losfahren“ begann in Erlensee.)
 */
function titelStart() {
  if (state !== 'title') return;
  const zuvor = save.startNext;
  const k = upcomingStart(save);
  if (save.startNext !== zuvor) tabs.write();
  if (k !== startId || xxl.towns.kalender?.wahl !== settings.jahreszeit || xxl.towns.uhr !== settings.startzeit) {
    startId = k;
    xxlStart(true);
  }
}

/** Das erste Bild des Titels steht: Das Ladebild blendet aus. */
function titelSteht() {
  titelDa = true;
  performance.mark('ma:frame');
  loadingEl.classList.add('done');
  setTimeout(() => {
    loadingEl.remove();
    titelFrei = true;
  }, 800);
  // die Netze aller Fahrzeuge vorab (gegen Ruckler beim ersten Auftauchen) erst nach dem ersten Bild des Titels: bis
  // dahin baut jedes Fahrzeug, was es braucht, selbst
  setTimeout(prewarmVehicles, 300);
}

/** Start: Welt der Titelfahrt, Shader, Titel (die Marken ma:… messen die Ladezeit). */
function boot() {
  performance.mark('ma:init');
  applyCosmetics();
  applyDrive();
  game.startTitle();
  // Angehalten, in den Bildproben, entsteht alles im selben Bild (xxl/raten.js): Wie weit die Raten schon wären und wie oft
  // sie dabei gewürfelt hätten, hinge sonst vom Rechner ab, und zwei Läufe sähen nicht gleich aus
  if (DEBUG && window.__MA?.frozen) xxl.raten.ms = Infinity;
  xxlStart(true);
  performance.mark('ma:world');
  updateCarMatrix();
  placeDrone(0.016, 'orbit');
  // Programme vorab übersetzen (main/aufwaermen.js): jetzt gehen sie in Auftrag, fertig werden sie, während das Menü schon
  // da ist, zuerst die des Titels. In den Proben steht die Schleife (frame), dort kommt gleich alles
  warmBeginnen();
  if (DEBUG && window.__MA?.frozen) warmZuEnde();
  state = 'title';
  menus.show('title', save);
  verenaPruefen();
  // Das Menü liegt schon über dem Ladebild, das bleibt als Hintergrund, bis der Titel sein erstes Bild zeichnet (frame)
  loadingEl.classList.add('menue');
  performance.mark('ma:menue');
  requestAnimationFrame((t) => {
    last = t;
    // (dieses Bild gehört dem Menü allein, das erste Programm hält das nächste auf)
    requestAnimationFrame(frame);
    if (DEBUG && window.__MA?.frozen) titelSteht();
  });
}

// Debug-Schnittstelle für Tests (?debug): main/pruefstand.js
if (DEBUG) installPruefstand();

// die Landschaft der Karte (Relief, Wald, Siedlungen) erst auspacken: Karte, Navi und Welt bauen darauf
loadLandscape()
  .catch((e) => console.warn('Landschaft nicht geladen', e))
  .finally(() => {
    try {
      boot();
    } catch (e) {
      reportError(e, 'Start');
    }
  });

// --- Autoradio (src/radio.js) ------------------------------------------------------------------
/** Weiterschalten (Taste R, Knopf im Titel und in der Pause): Hinweis am Rand, und im Stream hört der Chat mit. */
function radioCycle() {
  audio.init();
  // (von außen angehalten, mit der Pausetaste oder weil der Kopfhörer weg ist: erst einmal weiter mit demselben Sender)
  if (radio.weiter()) return void ui.toast(`📻 ${radio.station.name}`, 'info', 'radio', null, FRIST.antwort);
  // im Stream sagt das Sprachstudio ein Lied (Bananensaft Boost, Push Don’t Blush) erst an, es beginnt danach
  // (radio.release, nur für genau dieses Umschalten: radio.tuned). In der Pause schweigt das Studio (speech.pause), dort
  // beginnt das Lied sofort und ohne Ansage (der Eigentümer, 16.12.2026: „Im Pausenmenü funktioniert auch der
  // Radiosender Bananensaft Boost nicht“ – es wartete bis nach der Pause auf seine Ansage)
  const live = game.running && !paused;
  const abspann = imAbspann();
  const S = radio.cycle({ cue: live || abspann });
  ui.toast(S ? `📻 ${S.name}` : '📻 Radio aus', 'info', 'radio', null, FRIST.antwort);
  const tuned = radio.tuned;
  if (game.running) game.onRadio(S && S.id, live ? () => radio.release(tuned) : null, { ansage: live, tuned });
  else if (abspann) abspannAnsage(S && S.id, () => radio.release(tuned), tuned);
}

// Im Abspann ist der Stream vorbei (game.later läuft nicht mehr, game.onRadio schweigt), das Sprachstudio sagt die
// Lieder trotzdem an (der Eigentümer, 17.12.2026: „Im Abspann gibt es keine Ansagen für das Radio mehr. Bananensaft
// Boost endet, keine Ansage, kein zweiter Song.“) – wie im Stream (studio.radio): Gong, Studiostimme, das Radio wird
// leiser; wer weiterschaltet, beendet die Ansage des vorigen Liedes.
/** Abspann: der Stream ist zu Ende (auch die kurze Fahrt davor, 'ending'). */
function imAbspann() {
  return !game.running && (state === 'ending' || state === 'over');
}
let abspannText = null;
let abspannBis = 0;
/**
 * Leiser mit dem Autoradio (radio.update duck): im Stream Game.radioDuck; im Abspann, solange die Sprachausgabe spricht
 * – die Liedansage, die Antwort der Stadtpolizei nach einer Verhaftung –, und kurz nach einer Liedansage (abspannBis),
 * wie im Stream (Audit 11 R5-U1: speech.busy). (Code-Audit 11 R41-Z2, 20.12.2026: Im Abspann galt nur abspannBis, eine
 * Frist auf der Wanduhr ab dem Einreihen einer Liedansage: Die Antwort der Stadtpolizei lief über das Radio in voller
 * Lautstärke.) In der Pause spricht niemand: Dort klingt es so laut wie eingestellt. (R78-A19, 24.12.2026: Der angehaltene Satz
 * zählte weiter, das Radio blieb die ganze Pause auf RADIO.duck, und wer dabei den Regler einstellte, stellte ihn zu laut)
 * Und nie für Stimmen, die man nicht hört (Game.radioDuck).
 */
function radioLeise() {
  if (paused) return false;
  return game.radioDuck || (imAbspann() && speech.hoerbar !== false && (!!speech.busy || performance.now() < abspannBis));
}
function abspannAnsage(id, done = null, tuned = radio.tuned) {
  // (aus einem älteren Umschalten – done der Abschlussansage, die das Weiterschalten gerade zurückzieht: nichts mehr
  // ansagen, Game.onRadio)
  if (tuned !== radio.tuned) return void done?.();
  if (abspannText) {
    speech.withdraw(abspannText);
    abspannText = null;
  }
  const list = id && RADIO_ANSAGE[id];
  if (!list) return void done?.();
  setTimeout(() => {
    if (!imAbspann() || radio.tuned !== tuned) return void done?.();
    const text = list[Math.floor(Math.random() * list.length)];
    let fertig = false;
    const end = () => {
      if (fertig) return;
      fertig = true;
      done?.();
    };
    const dur = speech.say(text, 'sprachstudio', { priority: true, stale: 8, gong: zweiklang(audio), onDrop: end, onEnd: end });
    if (!dur) return void end();
    abspannText = text;
    abspannBis = performance.now() + (dur + 0.8) * 1000;
  }, 600);
}

/** Beschriftung des Radio-Knopfs in der Pause. */
function radioButtonLabel() {
  return '📻 ' + (radio.status === 'angehalten' ? radio.label : radio.station ? radio.station.name : 'Radio aus');
}
radio.onChange = (r) => {
  // der Knopf in der Pause sagt bei jedem Wechsel den Sender, der jetzt läuft – ob Klick, Taste R oder das Ende eines
  // Lieds geschaltet hat (Code-Audit 11 R29-E1, 19.12.2026: Mit R in der Pause blieb „📻 Radio aus“ stehen, während
  // JAM FM lief; nur der Klick auf den Knopf und das Ende eines Lieds schrieben ihn neu)
  for (const b of document.querySelectorAll('.radio-btn')) b.textContent = radioButtonLabel();
  // (ebenso die Zeile unter „📻 Radio“ im Titel)
  menus.radioZeile();
  if (r.status === 'kein Empfang') ui.toast(`📻 ${r.station.name}: kein Empfang`, 'warn', 'radio');
  // ein Lied ist zu Ende: Das Radio ist aus, der Knopf in der Pause sagt es (oben), und der Chat hört mit
  // – oder das nächste Lied ist dran (nach Bananensaft Boost Push Don’t Blush): erst die Abschlussansage, dann seine
  // Ansage, dann das Lied (der Eigentümer, 16.12.2026); in der Pause beginnt es gleich (radio.cueNext)
  if (r.justEnded) {
    const song = r.endedSong;
    const next = r.station;
    ui.toast(`📻 ${song.name} ist zu Ende · ${next ? next.name : 'Radio aus'}`, 'info', 'radio');
    const tuned = r.tuned;
    // (jede Ansage gehört zu diesem einen Umschalten, tuned: Schaltet Mini Adam während der Abschlussansage weiter,
    // kommt danach keine Ansage des nächsten Liedes mehr – Game.onRadio, abspannAnsage; Audit 10, Befund S1)
    if (imAbspann()) abspannAnsage(song.id + 'Ende', next ? () => abspannAnsage(next.id, () => radio.release(tuned), tuned) : null, tuned);
    else if (!game.running) r.release(tuned);
    else game.onRadioEnde(song.id, next && next.id, { tuned, release: next && r.status === 'ansage' ? () => radio.release(tuned) : null });
  }
};
