// Wissenskarten (kurz, evidenzbasiert) – auch Quelle für den Tipp des Tages.

export const INFO = [
  { cat: 'Ernährung', title: 'Protein pro Mahlzeit', text: 'Rund 0,3–0,4 g Eiweiß pro kg Körpergewicht pro Mahlzeit (meist 25–45 g), verteilt auf 4–5 Mahlzeiten, unterstützt den Muskelaufbau gut. Die Tagesmenge (ca. 1,6–2,2 g/kg) ist aber wichtiger als die exakte Verteilung.' },
  { cat: 'Ernährung', title: 'Leucin-Schwelle', text: 'Leucin startet die Muskelproteinsynthese. Etwa 2,5–3 g pro Mahlzeit gelten als guter Richtwert – das entspricht ca. 25–30 g tierischem oder etwas mehr pflanzlichem Eiweiß.' },
  { cat: 'Ernährung', title: 'Lean Bulk: langsam zunehmen', text: 'Ein Zuwachs von etwa 0,1–0,25 % des Körpergewichts pro Woche hält den Fettaufbau gering. Passe Kalorien in kleinen Schritten (100–150 kcal) an und beurteile den 7‑Tage-Durchschnitt, nicht einzelne Tage.' },
  { cat: 'Ernährung', title: 'Ballaststoffe langsam steigern', text: '35–45 g Ballaststoffe am Tag sind ein gutes Ziel. Steigere um ca. 3–5 g pro Woche und trinke genug, sonst drohen Blähungen.' },
  { cat: 'Ernährung', title: '30 Pflanzen pro Woche', text: 'Eine hohe Pflanzenvielfalt (Gemüse, Obst, Vollkorn, Hülsenfrüchte, Nüsse, Samen, Kräuter) hängt mit einem vielfältigeren Darmmikrobiom zusammen. Jede Sorte zählt einmal pro Woche.' },
  { cat: 'Ernährung', title: 'Fermentierte Lebensmittel', text: 'Kefir, Joghurt, Skyr, Sauerkraut (nicht erhitzt) oder Kimchi täglich können die Vielfalt der Darmbakterien erhöhen und Entzündungsmarker senken.' },
  { cat: 'Ernährung', title: 'Omega-3 (EPA/DHA)', text: '1–2 Portionen fetter Fisch pro Woche (Lachs, Makrele, Hering) oder ein Algen-/Fischöl liefern EPA und DHA. Leinsamen und Walnüsse liefern ALA, das nur in kleinen Teilen umgewandelt wird.' },
  { cat: 'Ernährung', title: 'Fleisch und Wurst', text: 'Die DGE empfiehlt höchstens etwa 300 g Fleisch und Wurst pro Woche. Verarbeitetes Fleisch (Wurst, Schinken, Salami) möglichst selten.' },
  { cat: 'Ernährung', title: 'Freier Zucker', text: 'Freier Zucker (zugesetzt, Honig, Säfte) sollte unter 10 % der Energie bleiben, besser unter 5 %. Zucker aus ganzem Obst und Milch zählt nicht dazu.' },
  { cat: 'Ernährung', title: 'Vor dem Training essen', text: '1–3 Stunden vorher: gut verdauliche Kohlenhydrate (z. B. 40–80 g), etwas Eiweiß (20–30 g), wenig Fett und Ballaststoffe. So bist du leistungsfähig ohne vollen Magen.' },
  { cat: 'Ernährung', title: 'Trinken', text: 'Etwa 35 ml pro kg Körpergewicht plus Schweißverlust beim Training. Heller Urin ist ein guter Anzeiger.' },
  { cat: 'Training', title: 'RIR: Wiederholungen in Reserve', text: 'RIR 2 heißt: Du hättest noch 2 saubere Wiederholungen geschafft. Die meisten Sätze bei RIR 1–3 bringen fast den gleichen Muskelreiz wie Training bis zum Versagen, aber weniger Ermüdung.' },
  { cat: 'Training', title: 'Doppelte Progression', text: 'Arbeite in einem Wiederholungsbereich (z. B. 8–12). Erst wenn alle Sätze das obere Ende bei Ziel-RIR erreichen, erhöhst du das Gewicht und startest wieder unten im Bereich.' },
  { cat: 'Training', title: 'Volumen pro Muskel', text: 'Etwa 10–20 harte Sätze pro Muskel und Woche sind für die meisten ein guter Bereich. Indirekte Sätze (z. B. Trizeps beim Bankdrücken) zählen ungefähr halb.' },
  { cat: 'Training', title: 'Deload nach Bedarf', text: 'Statt starr alle paar Wochen: Wenn Leistung über mehrere Übungen fällt, Sätze sich deutlich schwerer anfühlen, Schlaf schlecht ist oder Gelenke zwicken, hilft eine leichte Woche (weniger Sätze, etwas weniger Gewicht).' },
  { cat: 'Training', title: 'Pausen zwischen Sätzen', text: 'Längere Pausen (2–3 Min. bei Grundübungen, 1–2 Min. bei Isolationsübungen) erlauben mehr Wiederholungen und damit mehr Reiz.' },
  { cat: 'Training', title: 'Aufwärmen', text: '2–4 Aufwärmsätze mit steigendem Gewicht (ca. 50 %, 70 %, 85 %) und sinkenden Wiederholungen bereiten Gelenke und Nervensystem vor, ohne zu ermüden.' },
  { cat: 'Supplements', title: 'Kreatin', text: '3–5 g Kreatin-Monohydrat täglich, Zeitpunkt egal. Eines der am besten untersuchten Supplements für Kraft und Muskelmasse.' },
  { cat: 'Supplements', title: 'Vitamin D', text: 'Im Winter bildet die Haut in Deutschland kaum Vitamin D. Ein Bluttest (25-OH-D) zeigt, ob ergänzt werden sollte. Häufige Dosis: 800–2000 IE (20–50 µg) täglich.' },
  { cat: 'Supplements', title: 'Magnesium', text: 'Bei geringer Zufuhr kann Magnesium (z. B. 200–300 mg als Citrat oder Bisglycinat, abends) sinnvoll sein. Mehr ist nicht besser.' },
  { cat: 'Schlaf', title: 'Schlaf ist Training', text: '7–9 Stunden Schlaf verbessern Regeneration, Kraft und Appetitregulation. Schon wenige kurze Nächte senken die Leistung messbar.' },
  { cat: 'Schlaf', title: 'Koffein-Halbwertszeit', text: 'Koffein hat eine Halbwertszeit von etwa 5 Stunden. Der letzte Kaffee sollte 8–10 Stunden vor dem Schlafen sein, sonst leidet die Tiefschlafqualität.' },
  { cat: 'Schlaf', title: 'Morgenlicht', text: '10–30 Minuten Tageslicht am Morgen stabilisieren die innere Uhr und erleichtern das Einschlafen am Abend.' },
  { cat: 'Schlaf', title: 'Abendroutine', text: 'Feste Schlafenszeit, gedimmtes Licht, kühles Schlafzimmer (ca. 18 °C) und Bildschirmpause in der letzten Stunde helfen beim Einschlafen.' },
  { cat: 'Alltag', title: 'Schritte', text: '7.000–9.000 Schritte pro Tag senken das Gesundheitsrisiko deutlich. Steigere langsam, z. B. um 500 Schritte pro Woche.' },
  { cat: 'Alltag', title: 'Cardio und Muskelaufbau', text: '2 moderate Ausdauereinheiten pro Woche unterstützen Herz und Regeneration und stören den Muskelaufbau nicht, wenn die Kalorien passen.' },
  { cat: 'Gesundheit', title: 'Blutwerte regelmäßig prüfen', text: 'Einmal im Jahr Blutfette (LDL, HDL, Triglyceride), HbA1c, Ferritin und Vitamin D prüfen lassen, um die Ernährung gezielt anzupassen.' },
];

export const DEFAULT_TODOS = [
  'Profil und Ziele eintragen',
  'Mahlzeiten-Zeiten anpassen',
  'Eigene Trainingstage anlegen',
  'Supplements mit Dosis einrichten',
  'Erstes Backup in iCloud Drive speichern',
  'Schlafziel und Schlafenszeit festlegen',
  'Einkaufsliste anlegen',
  'Erste Woche Ernährung komplett erfassen',
  'Morgens wiegen zur Routine machen',
  'Blutwerte eintragen (falls vorhanden)',
];

export const DEFAULT_APPTS = [
  { title: 'Wochenrückblick & Backup', wd: 6, time: '18:00' },
  { title: 'Einkauf & Meal Prep', wd: 6, time: '11:00' },
];

export const DEFAULT_PREP = [
  'Reis/Kartoffeln für 2–3 Tage kochen',
  'Hähnchen/Pute portionieren und garen',
  'Gemüse schneiden',
  'Overnight Oats vorbereiten',
  'Snacks portionieren (Nüsse, Obst)',
  'Boxen beschriften (Datum)',
];
