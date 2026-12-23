# Gym-App

Privater Trainings- und Ernährungstracker als installierbare Web-App (PWA) für iPhone und iPad.

- **Alle Daten bleiben auf dem Gerät** (IndexedDB). Kein Server, kein Konto, keine Analyse-Tools.
- Einzige Netzwerkanfragen: Barcode/Suche bei [Open Food Facts](https://world.openfoodfacts.org).
- Offline nutzbar (Service Worker). Backup als JSON-Datei, z. B. in iCloud Drive.

## Installieren (iPhone)
1. Die App-Adresse in **Safari** öffnen.
2. Unten auf **Teilen** (Quadrat mit Pfeil) tippen.
3. **Zum Home-Bildschirm** wählen → **Hinzufügen**.

## Aufbau (kein Build-Schritt)
```
index.html            Einstieg
css/app.css           Design (Farben oben als Variablen)
js/app.js             Routen & Start
js/db.js              Lokale Datenbank, Backup/Import
js/core/              Logik: Einstellungen, Ernährung, Training, Auswertungen
js/data/              Lebensmittel-Grunddaten, Übungen, Wissenskarten, Routinen (Meditation & Dehnen)
js/views/             Bildschirme (heute, ernaehrung, training, fortschritt, gewohnheiten, mein-tag, mehr …)
                      Trainingspläne: programs (Planseite), planedit (Bearbeiten), planfile (Plan aus Datei), Läufe: runs
                      Ab 2.0.0 ohne Tab-Leiste: alles über die Karten auf „Heute“
vendor/zxing.min.js   Barcode-Erkennung (Apache-2.0)
sw.js                 Offline-Cache
```

## Trainingsplan aus Datei
Training → Pläne → „Plan aus Datei öffnen“ liest eine JSON-Datei mit einem fertigen Plan (Aufbau siehe `js/views/planfile.js`).
Private Pläne gehören nicht in dieses öffentliche Repository, sondern nur in die Datei auf dem Gerät.

## Änderungen veröffentlichen
Nach jeder Änderung in `sw.js` die `VERSION` erhöhen (und neue Dateien in `ASSETS` eintragen),
damit iPhone/iPad die neue Version laden. GitHub Pages veröffentlicht automatisch.
