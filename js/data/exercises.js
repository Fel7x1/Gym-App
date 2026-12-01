// Übungsbibliothek. Felix baut seine Pläne selbst – das hier ist nur die Auswahl.
// primary: zählt 1 Satz, secondary: zählt ½ Satz für das Wochenvolumen.

export const MUSCLES = {
  chest: 'Brust',
  lats: 'Latissimus',
  upperback: 'Oberer Rücken',
  frontdelt: 'Vordere Schulter',
  sidedelt: 'Seitliche Schulter',
  reardelt: 'Hintere Schulter',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  forearms: 'Unterarme',
  quads: 'Quadrizeps',
  hams: 'Beinbeuger',
  glutes: 'Gesäß',
  adductors: 'Adduktoren',
  calves: 'Waden',
  abs: 'Bauch',
  lowback: 'Unterer Rücken',
};

// Standard-Zielbereiche (Sätze pro Woche), in der App änderbar.
export const DEFAULT_VOLUME = {
  chest: [10, 20], lats: [10, 20], upperback: [8, 16], frontdelt: [0, 8], sidedelt: [8, 20], reardelt: [6, 16],
  biceps: [8, 16], triceps: [8, 16], forearms: [0, 8], quads: [10, 20], hams: [8, 16], glutes: [6, 16],
  adductors: [0, 10], calves: [6, 14], abs: [4, 12], lowback: [0, 8],
};

const E = (id, name, primary, secondary, equip, note, inc = 2.5) => ({ id: 'x-' + id, name, primary, secondary, equip, note, inc, src: 'base' });

export const BASE_EXERCISES = [
  // Brust
  E('bench', 'Bankdrücken (Langhantel)', ['chest'], ['triceps', 'frontdelt'], 'Langhantel', 'Schulterblätter zurück und unten, Füße fest. Stange zur unteren Brust, Ellbogen ca. 45–70°. Kontrolliert ablassen, kurz berühren, explosiv drücken.'),
  E('incbench', 'Schrägbankdrücken (Langhantel)', ['chest', 'frontdelt'], ['triceps'], 'Langhantel', 'Bank 30°. Stange zur oberen Brust. Schulterblätter fixiert lassen.'),
  E('dbbench', 'Kurzhantel-Bankdrücken', ['chest'], ['triceps', 'frontdelt'], 'Kurzhantel', 'Tiefe Dehnung unten, Hanteln oben leicht zusammenführen, nicht klacken.', 2),
  E('dbinc', 'Kurzhantel-Schrägbankdrücken', ['chest', 'frontdelt'], ['triceps'], 'Kurzhantel', 'Bank 30°. Ellbogen unter den Handgelenken, volle Bewegung.', 2),
  E('machpress', 'Brustpresse (Maschine)', ['chest'], ['triceps', 'frontdelt'], 'Maschine', 'Sitz so einstellen, dass Griffe auf Brustmitte sind. Schultern unten lassen.'),
  E('flys', 'Butterfly / Kabel-Flys', ['chest'], [], 'Kabel', 'Leicht gebeugte Arme, Bewegung aus der Schulter. Dehnung spüren, oben nicht ausruhen.', 1),
  E('dips', 'Dips', ['chest', 'triceps'], ['frontdelt'], 'Körpergewicht', 'Oberkörper leicht vorlehnen für Brustfokus. Tiefe nur so weit, wie die Schulter schmerzfrei ist.'),
  E('pushup', 'Liegestütze', ['chest'], ['triceps', 'frontdelt'], 'Körpergewicht', 'Körper als Brett, Brust zum Boden, Ellbogen nicht seitlich ausstellen.'),
  // Rücken
  E('pullup', 'Klimmzüge', ['lats'], ['biceps', 'upperback'], 'Körpergewicht', 'Aus dem toten Hang, Brust zur Stange, Ellbogen nach unten führen. Kein Schwung.'),
  E('latpull', 'Latziehen', ['lats'], ['biceps', 'upperback'], 'Kabel', 'Leicht zurücklehnen, Stange zur oberen Brust, Ellbogen Richtung Hüfte ziehen.'),
  E('latclose', 'Latziehen enger Griff (neutral)', ['lats'], ['biceps', 'upperback'], 'Kabel', 'Volle Dehnung oben, Ellbogen eng am Körper nach unten.'),
  E('row', 'Langhantelrudern', ['upperback', 'lats'], ['biceps', 'reardelt', 'lowback'], 'Langhantel', 'Oberkörper ca. 45°, Rücken neutral. Stange zum Bauchnabel, Schulterblätter zusammen.'),
  E('dbrow', 'Kurzhantelrudern einarmig', ['lats', 'upperback'], ['biceps', 'reardelt'], 'Kurzhantel', 'Hantel Richtung Hüfte ziehen, Rumpf ruhig halten, unten voll dehnen.', 2),
  E('cablerow', 'Rudern am Kabel (sitzend)', ['upperback', 'lats'], ['biceps', 'reardelt'], 'Kabel', 'Brust raus, Griff zum Bauch, nicht mit dem Oberkörper schwingen.'),
  E('chestrow', 'Brustgestütztes Rudern (Maschine/T-Bar)', ['upperback', 'lats'], ['biceps', 'reardelt'], 'Maschine', 'Brust bleibt am Polster, Fokus auf Schulterblätter.'),
  E('pullover', 'Kabel-Pullover', ['lats'], [], 'Kabel', 'Arme fast gestreckt, Bewegung aus der Schulter bis zu den Oberschenkeln.', 1),
  E('shrug', 'Shrugs', ['upperback'], ['forearms'], 'Kurzhantel', 'Schultern gerade nach oben ziehen, oben kurz halten, nicht kreisen.', 2),
  // Schultern
  E('ohp', 'Schulterdrücken (Langhantel, stehend)', ['frontdelt'], ['triceps', 'sidedelt'], 'Langhantel', 'Gesäß und Bauch fest, Stange nah am Gesicht vorbei, oben Kopf durch.'),
  E('dbohp', 'Kurzhantel-Schulterdrücken (sitzend)', ['frontdelt'], ['triceps', 'sidedelt'], 'Kurzhantel', 'Ellbogen leicht vor dem Körper, nicht ins Hohlkreuz.', 2),
  E('lateral', 'Seitheben (Kurzhantel)', ['sidedelt'], [], 'Kurzhantel', 'Leicht vorgebeugt, Ellbogen führen, bis Schulterhöhe. Kein Schwung.', 1),
  E('cablelat', 'Seitheben am Kabel', ['sidedelt'], [], 'Kabel', 'Kabel hinter dem Körper, gleichmäßige Spannung, langsam ablassen.', 1),
  E('reverse', 'Reverse Flys / Reverse Butterfly', ['reardelt'], ['upperback'], 'Maschine', 'Arme leicht gebeugt, nach außen-hinten führen, Schultern unten.', 1),
  E('facepull', 'Face Pulls', ['reardelt'], ['upperback'], 'Kabel', 'Seil zur Stirn, Ellbogen hoch, am Ende nach außen rotieren.', 1),
  // Arme
  E('curl', 'Langhantel-Curls', ['biceps'], ['forearms'], 'Langhantel', 'Ellbogen bleiben am Körper, kein Schwung, langsam ablassen.', 1),
  E('dbcurl', 'Kurzhantel-Curls', ['biceps'], ['forearms'], 'Kurzhantel', 'Supinieren (Handfläche nach oben drehen), volle Streckung unten.', 1),
  E('inccurl', 'Schrägbank-Curls', ['biceps'], [], 'Kurzhantel', 'Bank 45–60°, Arme hängen hinter dem Körper für maximale Dehnung.', 1),
  E('hammer', 'Hammer-Curls', ['biceps', 'forearms'], [], 'Kurzhantel', 'Neutraler Griff, Ellbogen fix.', 1),
  E('pushdown', 'Trizepsdrücken am Kabel', ['triceps'], [], 'Kabel', 'Ellbogen am Körper, unten voll strecken.', 1),
  E('ohext', 'Überkopf-Trizepsstrecken (Kabel)', ['triceps'], [], 'Kabel', 'Lange Dehnung hinter dem Kopf, Ellbogen nach vorn zeigend.', 1),
  E('skull', 'French Press / SZ-Stirndrücken', ['triceps'], [], 'SZ-Stange', 'Stange hinter die Stirn, Ellbogen zeigen zur Decke.', 1),
  E('cgbench', 'Enges Bankdrücken', ['triceps', 'chest'], ['frontdelt'], 'Langhantel', 'Griff schulterbreit, Ellbogen nah am Körper.'),
  // Beine
  E('squat', 'Kniebeuge (Langhantel)', ['quads', 'glutes'], ['adductors', 'lowback'], 'Langhantel', 'Bauch fest, Knie folgen den Zehen, Tiefe mindestens parallel bei neutralem Rücken.'),
  E('frontsq', 'Frontkniebeuge', ['quads'], ['glutes', 'abs'], 'Langhantel', 'Ellbogen hoch, Oberkörper aufrecht.'),
  E('hack', 'Hackenschmidt-Kniebeuge', ['quads'], ['glutes'], 'Maschine', 'Füße mittig, tief beugen, kontrolliert.', 5),
  E('legpress', 'Beinpresse', ['quads', 'glutes'], ['adductors'], 'Maschine', 'Unterer Rücken bleibt am Polster. Tiefe ohne Beckenabkippen.', 5),
  E('bulgarian', 'Bulgarische Split Squats', ['quads', 'glutes'], ['adductors'], 'Kurzhantel', 'Vorderer Fuß weit genug vorn, langsam absenken, Knie stabil.', 2),
  E('lunge', 'Ausfallschritte', ['quads', 'glutes'], ['adductors', 'hams'], 'Kurzhantel', 'Großer Schritt, Oberkörper aufrecht.', 2),
  E('legext', 'Beinstrecker', ['quads'], [], 'Maschine', 'Oben kurz halten, langsam ablassen.', 2.5),
  E('rdl', 'Rumänisches Kreuzheben', ['hams', 'glutes'], ['lowback', 'upperback'], 'Langhantel', 'Hüfte nach hinten schieben, Stange nah am Bein, Rücken neutral. Dehnung im Beinbeuger.'),
  E('deadlift', 'Kreuzheben', ['glutes', 'hams', 'lowback'], ['quads', 'upperback', 'forearms'], 'Langhantel', 'Stange über Mittelfuß, Brust raus, Rücken neutral, Stange schleift am Bein.', 5),
  E('legcurl', 'Beinbeuger liegend/sitzend', ['hams'], [], 'Maschine', 'Sitzend gibt mehr Dehnung. Langsam zurück.', 2.5),
  E('hipthrust', 'Hip Thrust', ['glutes'], ['hams'], 'Langhantel', 'Kinn zur Brust, oben Becken kippen, Gesäß fest anspannen.', 5),
  E('adductor', 'Adduktoren-Maschine', ['adductors'], [], 'Maschine', 'Volle Dehnung, kontrolliert.', 2.5),
  E('calfstand', 'Wadenheben stehend', ['calves'], [], 'Maschine', 'Unten 1–2 s Dehnung halten, oben voll hoch.', 2.5),
  E('calfseat', 'Wadenheben sitzend', ['calves'], [], 'Maschine', 'Für den Schollenmuskel, volle Bewegung.', 2.5),
  // Rumpf
  E('cablecrunch', 'Kabel-Crunch', ['abs'], [], 'Kabel', 'Wirbelsäule einrollen, nicht aus der Hüfte ziehen.', 2.5),
  E('legraise', 'Beinheben hängend', ['abs'], [], 'Körpergewicht', 'Becken einrollen, kein Schwung.'),
  E('plank', 'Plank (Sekunden als Wdh.)', ['abs'], [], 'Körpergewicht', 'Körper gerade, Gesäß und Bauch fest.'),
  E('backext', 'Rückenstrecker / Hyperextensions', ['lowback', 'glutes'], ['hams'], 'Gerät', 'Kontrolliert, nicht überstrecken.', 2.5),
];
