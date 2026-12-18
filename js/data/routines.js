// Fertige Vorlagen (2.0.0): eigene Texte für Meditation, Mobility, Dehnen und Morgenroutine.
// Werden einmal als bearbeitbare/löschbare Abläufe angelegt. Schritt: {t?, text, sec, side?, silent?}, Block: {rep, steps}.
// side = „je Seite“ (zweimal, dazwischen 5 s Seitenwechsel). Version erhöhen, um neue Vorlagen nachzuliefern.
export const TEMPLATE_VERSION = 1;
export const TEMPLATES = [
 {
  "id": "tpl-stress-stopp",
  "name": "Stress-Stopp",
  "kind": "meditation",
  "steps": [
   {
    "text": "Stopp. Egal wo du bist: Füße fest auf den Boden, Schultern runter.",
    "sec": 10
   },
   {
    "rep": 6,
    "steps": [
     {
      "text": "Zweimal ein durch die Nase.",
      "sec": 3
     },
     {
      "text": "Lang aus durch den Mund.",
      "sec": 7
     }
    ]
   },
   {
    "text": "Nenn in Gedanken drei Dinge, die du gerade siehst. Zwei, die du hörst. Und eins, das du spürst.",
    "sec": 30
   },
   {
    "text": "Noch einmal tief ein und lang aus. Du hast das im Griff.",
    "sec": 20
   }
  ],
  "when": "akuter Stress, vor einem schweren Satz"
 },
 {
  "id": "tpl-atem-reset",
  "name": "Atem-Reset",
  "kind": "meditation",
  "steps": [
   {
    "text": "Setz dich bequem hin oder bleib einfach stehen. Lass die Schultern sinken. Wenn du magst, schließ die Augen.",
    "sec": 20
   },
   {
    "text": "Atme ganz normal weiter und beobachte nur. Wo spürst du den Atem gerade am deutlichsten? In der Nase, in der Brust oder im Bauch?",
    "sec": 20
   },
   {
    "rep": 8,
    "steps": [
     {
      "text": "Ein.",
      "sec": 4
     },
     {
      "text": "Aus.",
      "sec": 6
     }
    ]
   },
   {
    "text": "Lass das Zählen los und atme in deinem eigenen Tempo. Spür, wie der Körper ein Stück ruhiger geworden ist.",
    "sec": 40
   },
   {
    "text": "Nimm einen letzten tiefen Atemzug. Öffne die Augen. Weiter geht’s.",
    "sec": 20
   }
  ],
  "when": "jederzeit, zwischendurch"
 },
 {
  "id": "tpl-fokus-vor-dem-training",
  "name": "Fokus vor dem Training",
  "kind": "meditation",
  "steps": [
   {
    "text": "Setz dich auf eine Bank oder stell dich hin. Füße fest auf dem Boden. Augen zu oder Blick auf einen Punkt am Boden.",
    "sec": 20
   },
   {
    "text": "Wir atmen jetzt im Viereck: vier Sekunden ein, vier halten, vier aus, vier halten. Ich sage dir jeden Schritt an.",
    "sec": 15,
    "t": "Wir atmen jetzt im Viereck"
   },
   {
    "rep": 6,
    "steps": [
     {
      "text": "Ein.",
      "sec": 4
     },
     {
      "text": "Halten.",
      "sec": 4
     },
     {
      "text": "Aus.",
      "sec": 4
     },
     {
      "text": "Halten.",
      "sec": 4
     }
    ]
   },
   {
    "text": "Atme wieder frei. Denk an deine erste Übung heute. Sieh dich den ersten Satz sauber ausführen: stabile Position, kontrolliert runter, kraftvoll hoch.",
    "sec": 40
   },
   {
    "text": "Setz dir ein Ziel für heute. Nur eins. Zum Beispiel eine Wiederholung mehr, sauberere Technik oder jede Pause einhalten.",
    "sec": 40
   },
   {
    "text": "Spür die Energie in Armen und Beinen. Atme einmal kräftig ein und mit Druck wieder aus.",
    "sec": 20
   },
   {
    "text": "Bereit. Los geht’s.",
    "sec": 10
   }
  ],
  "when": "in der Umkleide oder auf der Bank"
 },
 {
  "id": "tpl-runterfahren-nach-dem-training",
  "name": "Runterfahren nach dem Training",
  "kind": "meditation",
  "steps": [
   {
    "text": "Training geschafft. Leg dich auf den Rücken oder setz dich mit dem Rücken an eine Wand. Hände auf den Bauch.",
    "sec": 20
   },
   {
    "text": "Wir holen jetzt Puls und Atmung runter. Dazu der doppelte Atemzug: zweimal kurz durch die Nase einatmen, dann lang durch den Mund aus.",
    "sec": 20
   },
   {
    "rep": 5,
    "steps": [
     {
      "text": "Ein, und noch ein bisschen.",
      "sec": 3
     },
     {
      "text": "Lang aus.",
      "sec": 7
     }
    ]
   },
   {
    "text": "Jetzt normal weiteratmen. Nur die Ausatmung bleibt etwas länger als die Einatmung.",
    "sec": 20
   },
   {
    "rep": 6,
    "steps": [
     {
      "text": "Ein.",
      "sec": 4
     },
     {
      "text": "Aus.",
      "sec": 6
     }
    ]
   },
   {
    "text": "Geh in Gedanken durch die Muskeln, die du heute trainiert hast. Spür die Wärme und den Pump. Sag deinem Körper kurz danke für die Arbeit.",
    "sec": 60
   },
   {
    "text": "Jetzt beginnt die Erholung. Trink etwas und denk an deine nächste Mahlzeit mit Eiweiß.",
    "sec": 40
   },
   {
    "text": "Atme noch einmal tief ein und aus. Öffne die Augen und steh langsam auf.",
    "sec": 20
   }
  ],
  "when": "direkt nach dem letzten Satz"
 },
 {
  "id": "tpl-stille-und-dankbarkeit",
  "name": "Stille und Dankbarkeit",
  "kind": "meditation",
  "steps": [
   {
    "text": "Setz dich ruhig hin. Der Tag ist fast vorbei. Nimm dir diese paar Minuten nur für dich.",
    "sec": 30
   },
   {
    "text": "Atme ruhig ein und etwas länger aus. Lass die Schultern sinken. Spür, wie du gerade sitzt.",
    "sec": 60
   },
   {
    "text": "Lass den Tag in Gedanken an dir vorbeiziehen, vom Aufstehen bis jetzt. Nur anschauen, nicht bewerten.",
    "sec": 60
   },
   {
    "text": "Was ist heute gut gelaufen? Denk an eine Sache, auf die du stolz bist, egal wie klein.",
    "sec": 60
   },
   {
    "text": "Denk an drei Dinge, für die du heute dankbar bist. Nimm dir für jedes einen Moment und spür das Gefühl dazu.",
    "sec": 90
   },
   {
    "text": "Beschäftigt dich noch etwas? Benenne es kurz und leg es für heute ab. Morgen ist wieder Zeit dafür.",
    "sec": 45
   },
   {
    "text": "Wenn du magst, nutz diese Stille für ein Gebet. Oder bleib einfach still.",
    "sec": 90
   },
   {
    "text": "Atme noch einmal tief ein und aus. Nimm die Ruhe mit in den Abend.",
    "sec": 45
   }
  ],
  "when": "am Abend"
 },
 {
  "id": "tpl-body-scan-zum-einschlafen",
  "name": "Body-Scan zum Einschlafen",
  "kind": "meditation",
  "steps": [
   {
    "text": "Leg dich so ins Bett, wie du gleich schlafen willst. Leg das Handy mit dem Bildschirm nach unten weg. Ich führe dich einmal durch den Körper. Du musst nichts tun, nur hinspüren.",
    "sec": 30
   },
   {
    "text": "Atme ein paar Mal tief ein und lang aus. Mit jedem Ausatmen sinkst du ein Stück tiefer in die Matratze.",
    "sec": 45
   },
   {
    "text": "Geh mit der Aufmerksamkeit in deine Füße. Zehen, Fußsohlen, Fersen. Sind sie warm oder kühl? Lass sie schwer werden.",
    "sec": 40
   },
   {
    "text": "Wander weiter zu den Waden und Schienbeinen. Sie haben dich heute den ganzen Tag getragen. Lass sie ganz locker.",
    "sec": 40
   },
   {
    "text": "Jetzt die Knie und die Oberschenkel, vorne und hinten. Große, starke Muskeln. Lass sie weich werden.",
    "sec": 40
   },
   {
    "text": "Spür deine Hüfte und dein Gesäß. Gib das ganze Gewicht ans Bett ab.",
    "sec": 40
   },
   {
    "text": "Weiter in den unteren Rücken und dann Stück für Stück die Wirbelsäule hinauf bis zwischen die Schulterblätter. Mit jedem Ausatmen wird der Rücken breiter und ruhiger.",
    "sec": 40
   },
   {
    "text": "Spür den Bauch, wie er sich beim Atmen hebt und senkt. Dann die Brust. Der Atem läuft ganz von allein.",
    "sec": 40
   },
   {
    "text": "Jetzt die Hände. Finger, Handflächen. Dann Unterarme, Ellbogen, Oberarme. Beide Arme werden schwer und warm.",
    "sec": 40
   },
   {
    "text": "Die Schultern. Lass sie von den Ohren weg sinken. Dann der Nacken. Der Kopf darf sein ganzes Gewicht ans Kissen geben.",
    "sec": 40
   },
   {
    "text": "Zum Schluss das Gesicht. Der Kiefer wird locker, die Zunge liegt weich im Mund, die Augen ruhen, die Stirn wird glatt.",
    "sec": 40
   },
   {
    "text": "Spür jetzt den ganzen Körper auf einmal, von den Füßen bis zum Kopf. Schwer, warm und ruhig.",
    "sec": 40
   },
   {
    "text": "Du musst nichts mehr tun. Wenn Gedanken kommen, lass sie vorbeiziehen wie Wolken. Gute Nacht.",
    "sec": 30
   },
   {
    "text": "",
    "sec": 215,
    "t": "Stille",
    "silent": true
   }
  ],
  "when": "im Bett, Licht aus",
  "quiet": true
 },
 {
  "id": "tpl-push-mobility",
  "name": "Push-Mobility",
  "kind": "mobility",
  "steps": [
   {
    "text": "Arme seitlich ausstrecken und kleine Kreise nach vorn machen. Langsam größer werden lassen.",
    "sec": 20
   },
   {
    "text": "Jetzt die Kreise rückwärts.",
    "sec": 20
   },
   {
    "text": "Wandengel: Rücken, Hinterkopf und Gesäß an die Wand. Arme im U an die Wand legen und langsam nach oben schieben, dann wieder runter. Der untere Rücken bleibt an der Wand. Zehn Mal.",
    "sec": 40,
    "t": "Wandengel"
   },
   {
    "text": "Offenes Buch: Leg dich auf die Seite, Knie angewinkelt, Arme gestreckt vor dir. Den oberen Arm in einem großen Bogen zur anderen Seite aufklappen, der Blick folgt der Hand. Kurz halten, zurück. Acht Mal.",
    "sec": 40,
    "side": true,
    "t": "Offenes Buch"
   },
   {
    "text": "Schulterblatt-Liegestütz: Liegestützposition oder an der Wand, Arme bleiben gestreckt. Lass die Brust zwischen den Schulterblättern absinken, dann drück dich weg und mach den oberen Rücken rund. Zwölf Mal.",
    "sec": 40,
    "t": "Schulterblatt-Liegestütz"
   },
   {
    "text": "Außenrotation mit Band: Ellbogen seitlich am Körper, neunzig Grad gebeugt. Unterarme nach außen drehen, die Ellbogen bleiben am Körper. Fünfzehn Mal.",
    "sec": 40,
    "t": "Außenrotation mit Band"
   },
   {
    "text": "Handgelenke kreisen. Dann im Vierfüßlerstand das Gewicht sanft über die Hände nach vorn und zurück verlagern.",
    "sec": 30
   },
   {
    "text": "Fertig. Weiter mit zwei leichten Aufwärmsätzen deiner ersten Übung.",
    "sec": 20
   }
  ],
  "when": "vor dem Push-Training"
 },
 {
  "id": "tpl-pull-mobility",
  "name": "Pull-Mobility",
  "kind": "mobility",
  "steps": [
   {
    "text": "Arme seitlich ausstrecken und Kreise nach vorn machen.",
    "sec": 20
   },
   {
    "text": "Jetzt rückwärts.",
    "sec": 20
   },
   {
    "text": "Katze und Kuh: Vierfüßlerstand. Beim Ausatmen den Rücken rund machen, Kinn zur Brust. Beim Einatmen die Brust nach vorn schieben, der Rücken sinkt leicht durch. Langsam, acht Mal.",
    "sec": 40,
    "t": "Katze und Kuh"
   },
   {
    "text": "Einfädeln: Vierfüßlerstand. Einen Arm unter dem Körper durch zur anderen Seite schieben, die Schulter sinkt Richtung Boden. Dann den Arm weit zur Decke aufdrehen. Acht Mal.",
    "sec": 40,
    "side": true,
    "t": "Einfädeln"
   },
   {
    "text": "Häng dich an die Klimmzugstange. Locker hängen, die Schultern dürfen Richtung Ohren steigen. Ruhig atmen.",
    "sec": 30
   },
   {
    "text": "Bleib hängen. Zieh jetzt nur die Schulterblätter nach unten, ohne die Arme zu beugen. Kurz halten, wieder lösen. Zehn Mal.",
    "sec": 30
   },
   {
    "text": "Band auseinanderziehen: Band schulterbreit vor der Brust. Bis zur Brust auseinanderziehen, Schulterblätter zusammen, langsam zurück. Fünfzehn Mal.",
    "sec": 40,
    "t": "Band auseinanderziehen"
   },
   {
    "text": "Hände an die Hüfte. Hüfte nach hinten schieben, Rücken gerade, bis es hinten im Oberschenkel zieht. Wieder aufrichten. Zehn Mal.",
    "sec": 30
   },
   {
    "text": "Fertig. Weiter mit einem leichten Satz deiner ersten Zugübung.",
    "sec": 20
   }
  ],
  "when": "vor dem Pull-Training"
 },
 {
  "id": "tpl-beine-mobility",
  "name": "Beine-Mobility",
  "kind": "mobility",
  "steps": [
   {
    "text": "An einer Wand oder Stange festhalten. Ein Bein locker vor und zurück schwingen, langsam höher. Fünfzehn Mal.",
    "sec": 30,
    "side": true
   },
   {
    "text": "Jetzt das Bein vor dem Körper seitlich hin und her schwingen.",
    "sec": 30,
    "side": true
   },
   {
    "text": "90-90-Wechsel: Setz dich auf den Boden, beide Knie neunzig Grad gebeugt und zur selben Seite gelegt. Die Knie langsam zur anderen Seite kippen. Oberkörper aufrecht. Zehn Wechsel.",
    "sec": 40,
    "t": "90-90-Wechsel"
   },
   {
    "text": "Knie zur Wand: Fuß eine Handbreit vor die Wand. Das Knie über den Zehen zur Wand schieben, die Ferse bleibt unten. Zehn Mal.",
    "sec": 30,
    "side": true,
    "t": "Knie zur Wand"
   },
   {
    "text": "Beckenheben: Rückenlage, Füße aufgestellt. Gesäß anspannen und die Hüfte hochdrücken, oben eine Sekunde halten. Fünfzehn Mal.",
    "sec": 40,
    "t": "Beckenheben"
   },
   {
    "text": "Geh in eine tiefe Kniebeuge, Fersen am Boden. Die Ellbogen drücken die Knie sanft nach außen. Brust hoch, leicht hin und her wiegen.",
    "sec": 40
   },
   {
    "text": "Großer Ausfallschritt, die hintere Hand am Boden. Den vorderen Ellbogen Richtung Fuß senken, dann den Arm zur Decke aufdrehen. Fünf Mal.",
    "sec": 40,
    "side": true
   },
   {
    "text": "Zehn Kniebeugen ohne Gewicht, ruhig und tief.",
    "sec": 30
   },
   {
    "text": "Fertig. Weiter mit den Aufwärmsätzen deiner ersten Beinübung.",
    "sec": 20
   }
  ],
  "when": "vor dem Beintraining"
 },
 {
  "id": "tpl-dehnen-nach-push",
  "name": "Dehnen nach Push",
  "kind": "stretch",
  "steps": [
   {
    "t": "Dehnregeln",
    "text": "Dehn bis zu einem deutlichen, aber angenehmen Ziehen, nie bis zum Schmerz. Atme ruhig weiter und wipp nicht.",
    "sec": 15
   },
   {
    "t": "Brust · Türrahmen",
    "text": "Unterarm im rechten Winkel an den Türrahmen, Ellbogen auf Schulterhöhe. Dreh den Körper langsam nach vorn weg, bis es in der Brust zieht. Die Schulter bleibt unten.",
    "sec": 40,
    "side": true
   },
   {
    "t": "Vordere Schulter · Hände hinter dem Rücken",
    "text": "Verschränk die Hände hinter dem Rücken und streck die Arme. Brust raus, dann die Hände langsam nach hinten oben heben.",
    "sec": 40
   },
   {
    "t": "Seitliche Schulter · Arm hinter dem Rücken",
    "text": "Leg einen Arm hinter den Rücken. Die andere Hand greift das Handgelenk und zieht es sanft zur anderen Seite. Neig den Kopf leicht mit.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Trizeps · über dem Kopf",
    "text": "Heb einen Arm und leg die Hand zwischen die Schulterblätter. Die andere Hand zieht den Ellbogen sanft hinter den Kopf.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Nacken · Kopf zur Seite",
    "text": "Setz dich aufrecht hin und lass eine Schulter bewusst sinken. Neig das Ohr zur anderen Schulter. Die Hand darf ganz leicht mitziehen.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Oberer Rücken · Rundrücken",
    "text": "Verschränk die Hände vor dem Körper und schieb sie weit nach vorn. Mach den oberen Rücken rund, die Schulterblätter gehen auseinander, Kinn zur Brust.",
    "sec": 30
   },
   {
    "text": "Fertig. Gut gemacht.",
    "sec": 20
   }
  ],
  "when": "nach Brust, Schultern, Trizeps",
  "after": "push"
 },
 {
  "id": "tpl-dehnen-nach-pull",
  "name": "Dehnen nach Pull",
  "kind": "stretch",
  "steps": [
   {
    "t": "Dehnregeln",
    "text": "Dehn bis zu einem deutlichen, aber angenehmen Ziehen, nie bis zum Schmerz. Atme ruhig weiter und wipp nicht.",
    "sec": 15
   },
   {
    "t": "Latissimus · Bank-Dehnung",
    "text": "Knie dich vor eine Bank und leg die Ellbogen darauf, Hände zusammen. Lass die Brust Richtung Boden sinken und schieb die Hüfte nach hinten.",
    "sec": 45
   },
   {
    "t": "Latissimus · seitlich an der Stange",
    "text": "Greif mit einer Hand eine Stange auf Hüfthöhe. Schieb die Hüfte zur Seite und nach hinten, bis es seitlich im Rücken zieht.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Hintere Schulter · Arm vor der Brust",
    "text": "Führ einen Arm gestreckt vor der Brust zur anderen Seite. Mit dem anderen Unterarm über dem Ellbogen sanft heranziehen. Die Schulter bleibt unten.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Bizeps · an der Wand",
    "text": "Stell dich seitlich zur Wand. Leg die Handfläche mit gestrecktem Arm auf Schulterhöhe an die Wand, die Finger zeigen nach hinten. Dreh den Körper langsam von der Wand weg.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Unterarme · Beuger",
    "text": "Streck einen Arm nach vorn, Handfläche zeigt nach vorn, Finger nach unten. Zieh die Finger mit der anderen Hand sanft zu dir.",
    "sec": 20,
    "side": true
   },
   {
    "t": "Unterarme · Strecker",
    "text": "Jetzt der Handrücken nach vorn. Zieh die Hand sanft Richtung Körper.",
    "sec": 20,
    "side": true
   },
   {
    "t": "Unterer Rücken · Kindhaltung",
    "text": "Knie auf den Boden, Gesäß zu den Fersen. Arme weit nach vorn, Stirn ablegen. In den unteren Rücken atmen.",
    "sec": 45
   },
   {
    "text": "Fertig. Gut gemacht.",
    "sec": 20
   }
  ],
  "when": "nach Rücken, Bizeps",
  "after": "pull"
 },
 {
  "id": "tpl-dehnen-nach-beine",
  "name": "Dehnen nach Beine",
  "kind": "stretch",
  "steps": [
   {
    "t": "Dehnregeln",
    "text": "Dehn bis zu einem deutlichen, aber angenehmen Ziehen, nie bis zum Schmerz. Atme ruhig weiter und wipp nicht.",
    "sec": 15
   },
   {
    "t": "Quadrizeps · stehend",
    "text": "Halt dich fest und zieh eine Ferse zum Gesäß. Die Knie bleiben nebeneinander, die Hüfte schiebt leicht nach vorn.",
    "sec": 40,
    "side": true
   },
   {
    "t": "Hüftbeuger · kniend",
    "text": "Kniender Ausfallschritt, das hintere Knie auf einer Matte. Gesäß anspannen und die Hüfte langsam nach vorn schieben. Oberkörper aufrecht.",
    "sec": 40,
    "side": true
   },
   {
    "t": "Beinbeuger · liegend",
    "text": "Leg dich auf den Rücken und leg ein Handtuch um den Fuß. Zieh das gestreckte Bein langsam nach oben, bis es hinten im Oberschenkel zieht. Das andere Bein bleibt am Boden.",
    "sec": 45,
    "side": true
   },
   {
    "t": "Gesäß · Vierer-Dehnung",
    "text": "Rückenlage. Leg den Knöchel auf das andere Knie und zieh dieses Bein mit beiden Händen sanft zur Brust.",
    "sec": 45,
    "side": true
   },
   {
    "t": "Adduktoren · Schmetterling",
    "text": "Setz dich hin und leg die Fußsohlen aneinander. Lass die Knie nach außen sinken und lehn dich mit geradem Rücken leicht nach vorn.",
    "sec": 45
   },
   {
    "t": "Waden · gestrecktes Bein",
    "text": "Hände an die Wand, ein Bein weit nach hinten. Die Ferse bleibt am Boden, das hintere Bein gestreckt.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Waden · gebeugtes Knie",
    "text": "Gleiche Position, jetzt das hintere Knie leicht beugen. Die Ferse bleibt unten, die Dehnung rutscht tiefer Richtung Achillessehne.",
    "sec": 30,
    "side": true
   },
   {
    "text": "Fertig. Gut gemacht.",
    "sec": 20
   }
  ],
  "when": "nach dem Beintag",
  "after": "legs"
 },
 {
  "id": "tpl-abend-ganzkoerper",
  "name": "Abend-Ganzkörper",
  "kind": "stretch",
  "steps": [
   {
    "t": "Dehnregeln",
    "text": "Dehn bis zu einem deutlichen, aber angenehmen Ziehen, nie bis zum Schmerz. Atme ruhig weiter und wipp nicht.",
    "sec": 15
   },
   {
    "t": "Unterer Rücken · Kindhaltung",
    "text": "Knie auf den Boden, Gesäß zu den Fersen. Arme weit nach vorn, Stirn ablegen. In den unteren Rücken atmen.",
    "sec": 45
   },
   {
    "t": "Katze und Kuh",
    "text": "Katze und Kuh: Vierfüßlerstand. Beim Ausatmen den Rücken rund machen, Kinn zur Brust. Beim Einatmen die Brust nach vorn schieben, der Rücken sinkt leicht durch. Langsam, acht Mal.",
    "sec": 40
   },
   {
    "t": "Hüftbeuger · kniend",
    "text": "Kniender Ausfallschritt, das hintere Knie auf einer Matte. Gesäß anspannen und die Hüfte langsam nach vorn schieben. Oberkörper aufrecht.",
    "sec": 40,
    "side": true
   },
   {
    "t": "Gesäß · Vierer-Dehnung",
    "text": "Rückenlage. Leg den Knöchel auf das andere Knie und zieh dieses Bein mit beiden Händen sanft zur Brust.",
    "sec": 45,
    "side": true
   },
   {
    "t": "Beinbeuger · liegend",
    "text": "Leg dich auf den Rücken und leg ein Handtuch um den Fuß. Zieh das gestreckte Bein langsam nach oben, bis es hinten im Oberschenkel zieht. Das andere Bein bleibt am Boden.",
    "sec": 45,
    "side": true
   },
   {
    "t": "Unterer Rücken · liegende Drehung",
    "text": "Rückenlage, Arme seitlich. Lass beide Knie zu einer Seite sinken, die Schultern bleiben am Boden. Kopf zur anderen Seite drehen.",
    "sec": 40,
    "side": true
   },
   {
    "t": "Brust · Türrahmen",
    "text": "Unterarm im rechten Winkel an den Türrahmen, Ellbogen auf Schulterhöhe. Dreh den Körper langsam nach vorn weg, bis es in der Brust zieht. Die Schulter bleibt unten.",
    "sec": 40,
    "side": true
   },
   {
    "t": "Nacken · Kopf zur Seite",
    "text": "Setz dich aufrecht hin und lass eine Schulter bewusst sinken. Neig das Ohr zur anderen Schulter. Die Hand darf ganz leicht mitziehen.",
    "sec": 30,
    "side": true
   },
   {
    "text": "Leg dich auf den Rücken, Arme neben dem Körper. Atme ruhig ein und lang aus. Spür, wie locker der Körper jetzt ist.",
    "sec": 60
   }
  ],
  "when": "vor dem Schlafen, ruhig"
 },
 {
  "id": "tpl-ruhetag-mobility",
  "name": "Ruhetag-Mobility",
  "kind": "stretch",
  "steps": [
   {
    "t": "Dehnregeln",
    "text": "Dehn bis zu einem deutlichen, aber angenehmen Ziehen, nie bis zum Schmerz. Atme ruhig weiter und wipp nicht.",
    "sec": 15
   },
   {
    "t": "Katze und Kuh",
    "text": "Katze und Kuh: Vierfüßlerstand. Beim Ausatmen den Rücken rund machen, Kinn zur Brust. Beim Einatmen die Brust nach vorn schieben, der Rücken sinkt leicht durch. Langsam, acht Mal.",
    "sec": 40
   },
   {
    "t": "Einfädeln",
    "text": "Einfädeln: Vierfüßlerstand. Einen Arm unter dem Körper durch zur anderen Seite schieben, die Schulter sinkt Richtung Boden. Dann den Arm weit zur Decke aufdrehen. Acht Mal.",
    "sec": 40,
    "side": true
   },
   {
    "t": "90-90-Wechsel",
    "text": "90-90-Wechsel: Setz dich auf den Boden, beide Knie neunzig Grad gebeugt und zur selben Seite gelegt. Die Knie langsam zur anderen Seite kippen. Oberkörper aufrecht. Zehn Wechsel.",
    "sec": 40
   },
   {
    "t": "Knie zur Wand",
    "text": "Knie zur Wand: Fuß eine Handbreit vor die Wand. Das Knie über den Zehen zur Wand schieben, die Ferse bleibt unten. Zehn Mal.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Tiefe Kniebeuge halten",
    "text": "Geh in eine tiefe Kniebeuge, Fersen am Boden. Die Ellbogen drücken die Knie sanft nach außen. Brust hoch, leicht hin und her wiegen.",
    "sec": 60
   },
   {
    "t": "Großer Ausfallschritt mit Drehung",
    "text": "Großer Ausfallschritt, die hintere Hand am Boden. Den vorderen Ellbogen Richtung Fuß senken, dann den Arm zur Decke aufdrehen. Fünf Mal.",
    "sec": 40,
    "side": true
   },
   {
    "t": "Wandengel",
    "text": "Wandengel: Rücken, Hinterkopf und Gesäß an die Wand. Arme im U an die Wand legen und langsam nach oben schieben, dann wieder runter. Der untere Rücken bleibt an der Wand. Zehn Mal.",
    "sec": 40
   },
   {
    "t": "An der Stange hängen",
    "text": "Häng dich an die Klimmzugstange. Locker hängen, die Schultern dürfen Richtung Ohren steigen. Ruhig atmen.",
    "sec": 30
   },
   {
    "t": "Hüftbeuger · kniend",
    "text": "Kniender Ausfallschritt, das hintere Knie auf einer Matte. Gesäß anspannen und die Hüfte langsam nach vorn schieben. Oberkörper aufrecht.",
    "sec": 40,
    "side": true
   },
   {
    "t": "Beinbeuger · liegend",
    "text": "Leg dich auf den Rücken und leg ein Handtuch um den Fuß. Zieh das gestreckte Bein langsam nach oben, bis es hinten im Oberschenkel zieht. Das andere Bein bleibt am Boden.",
    "sec": 45,
    "side": true
   },
   {
    "t": "Latissimus · Bank-Dehnung",
    "text": "Knie dich vor eine Bank und leg die Ellbogen darauf, Hände zusammen. Lass die Brust Richtung Boden sinken und schieb die Hüfte nach hinten.",
    "sec": 45
   },
   {
    "t": "Brust · Türrahmen",
    "text": "Unterarm im rechten Winkel an den Türrahmen, Ellbogen auf Schulterhöhe. Dreh den Körper langsam nach vorn weg, bis es in der Brust zieht. Die Schulter bleibt unten.",
    "sec": 40,
    "side": true
   },
   {
    "text": "Fertig. Gut gemacht.",
    "sec": 20
   }
  ],
  "when": "am trainingsfreien Tag"
 },
 {
  "id": "tpl-aufrecht-in-den-tag",
  "name": "Aufrecht in den Tag",
  "kind": "morning",
  "steps": [
   {
    "text": "Guten Morgen. Stell dich hin, Füße hüftbreit, Arme locker. Wir starten ruhig und werden Schritt für Schritt wacher.",
    "sec": 30
   },
   {
    "rep": 6,
    "steps": [
     {
      "text": "Ein.",
      "sec": 4
     },
     {
      "text": "Aus.",
      "sec": 6
     }
    ]
   },
   {
    "text": "Streck dich einmal ganz lang: Arme über den Kopf, auf die Zehenspitzen, so groß wie möglich. Dann locker lassen.",
    "sec": 30,
    "t": "Streck dich einmal ganz lang"
   },
   {
    "text": "Katze und Kuh: Vierfüßlerstand. Beim Ausatmen den Rücken rund machen, Kinn zur Brust. Beim Einatmen die Brust nach vorn schieben, der Rücken sinkt leicht durch. Langsam, acht Mal.",
    "sec": 40,
    "t": "Katze und Kuh"
   },
   {
    "text": "Einfädeln: Vierfüßlerstand. Einen Arm unter dem Körper durch zur anderen Seite schieben, die Schulter sinkt Richtung Boden. Dann den Arm weit zur Decke aufdrehen. Acht Mal.",
    "sec": 40,
    "side": true,
    "t": "Einfädeln"
   },
   {
    "text": "Sphinx: Leg dich auf den Bauch und stütz dich auf die Unterarme, Ellbogen unter den Schultern. Schieb das Brustbein nach vorn oben, die Schultern bleiben weg von den Ohren. Ruhig atmen.",
    "sec": 40,
    "t": "Sphinx"
   },
   {
    "text": "Offenes Buch: Leg dich auf die Seite, Knie angewinkelt, Arme gestreckt vor dir. Den oberen Arm in einem großen Bogen zur anderen Seite aufklappen, der Blick folgt der Hand. Kurz halten, zurück. Acht Mal.",
    "sec": 40,
    "side": true,
    "t": "Offenes Buch"
   },
   {
    "text": "Kniender Ausfallschritt, das hintere Knie auf einer Matte. Gesäß anspannen und die Hüfte langsam nach vorn schieben. Oberkörper aufrecht.",
    "sec": 40,
    "side": true,
    "t": "Hüftbeuger · kniend"
   },
   {
    "text": "Unterarm im rechten Winkel an den Türrahmen, Ellbogen auf Schulterhöhe. Dreh den Körper langsam nach vorn weg, bis es in der Brust zieht. Die Schulter bleibt unten.",
    "sec": 40,
    "side": true,
    "t": "Brust · Türrahmen"
   },
   {
    "text": "Seitliche Kindhaltung: Geh in die Kindhaltung. Lass beide Hände weit zu einer Seite wandern, bis es auf der anderen Seite im Rücken zieht.",
    "sec": 30,
    "side": true,
    "t": "Seitliche Kindhaltung"
   },
   {
    "text": "Kinn zurück: Steh aufrecht. Schieb das Kinn waagerecht nach hinten, als würdest du ein Doppelkinn machen. Zwei Sekunden halten, lösen. Zehn Mal.",
    "sec": 40,
    "t": "Kinn zurück"
   },
   {
    "text": "Band auseinanderziehen: Band schulterbreit vor der Brust. Bis zur Brust auseinanderziehen, Schulterblätter zusammen, langsam zurück. Fünfzehn Mal.",
    "sec": 40,
    "t": "Band auseinanderziehen"
   },
   {
    "text": "Wandengel: Rücken, Hinterkopf und Gesäß an die Wand. Arme im U an die Wand legen und langsam nach oben schieben, dann wieder runter. Der untere Rücken bleibt an der Wand. Zehn Mal.",
    "sec": 40,
    "t": "Wandengel"
   },
   {
    "text": "Y und T: Leg dich auf den Bauch, Stirn auf das Handtuch. Arme schräg nach vorn wie ein Y, Daumen zur Decke. Heb die Arme leicht an, Schulterblätter nach hinten unten, zwei Sekunden halten. Acht Mal. Dann die Arme seitlich wie ein T, noch acht Mal.",
    "sec": 50,
    "t": "Y und T"
   },
   {
    "text": "Vierfüßler-Strecken: Vierfüßlerstand. Streck einen Arm und das gegenüberliegende Bein lang aus. Der Rücken bleibt ruhig wie ein Tisch. Zwei Sekunden halten, zurück. Acht Mal.",
    "sec": 40,
    "side": true,
    "t": "Vierfüßler-Strecken"
   },
   {
    "text": "Beckenheben: Rückenlage, Füße aufgestellt. Gesäß anspannen und die Hüfte hochdrücken, oben eine Sekunde halten. Fünfzehn Mal.",
    "sec": 40,
    "t": "Beckenheben"
   },
   {
    "text": "Unterarmstütz: Ellbogen unter den Schultern, der Körper bildet eine Linie vom Kopf bis zu den Fersen. Bauch und Gesäß fest, ruhig atmen.",
    "sec": 30,
    "t": "Unterarmstütz"
   },
   {
    "text": "Steh auf, Füße hüftbreit. Verteil das Gewicht gleichmäßig auf Ferse und Ballen. Knie locker, Gesäß leicht fest. Hebe das Brustbein ein kleines Stück. Die Schultern sinken weg von den Ohren. Das Kinn geht leicht zurück, als würde dich ein Faden am Hinterkopf nach oben ziehen.",
    "sec": 60
   },
   {
    "text": "Bleib so stehen und atme ruhig. Merk dir, wie sich das anfühlt.",
    "sec": 30
   },
   {
    "text": "Nimm dir eine Sache für heute vor. Zum Beispiel: jede Stunde einmal aufstehen und die Schultern zurücknehmen. Guten Start in den Tag.",
    "sec": 30
   }
  ],
  "when": "morgens, Fokus Haltung"
 },
 {
  "id": "tpl-aufrecht-in-den-tag-kurz",
  "name": "Aufrecht in den Tag · kurz",
  "kind": "morning",
  "steps": [
   {
    "text": "Guten Morgen. Stell dich hin, Füße hüftbreit, Arme locker. Acht Minuten für einen wachen Rücken und eine aufrechte Haltung.",
    "sec": 20
   },
   {
    "rep": 3,
    "steps": [
     {
      "text": "Ein.",
      "sec": 4
     },
     {
      "text": "Aus.",
      "sec": 6
     }
    ]
   },
   {
    "t": "Katze und Kuh",
    "text": "Katze und Kuh: Vierfüßlerstand. Beim Ausatmen den Rücken rund machen, Kinn zur Brust. Beim Einatmen die Brust nach vorn schieben, der Rücken sinkt leicht durch. Langsam, acht Mal.",
    "sec": 40
   },
   {
    "t": "Offenes Buch",
    "text": "Offenes Buch: Leg dich auf die Seite, Knie angewinkelt, Arme gestreckt vor dir. Den oberen Arm in einem großen Bogen zur anderen Seite aufklappen, der Blick folgt der Hand. Kurz halten, zurück. Acht Mal.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Hüftbeuger · kniend",
    "text": "Kniender Ausfallschritt, das hintere Knie auf einer Matte. Gesäß anspannen und die Hüfte langsam nach vorn schieben. Oberkörper aufrecht.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Brust · Türrahmen",
    "text": "Unterarm im rechten Winkel an den Türrahmen, Ellbogen auf Schulterhöhe. Dreh den Körper langsam nach vorn weg, bis es in der Brust zieht. Die Schulter bleibt unten.",
    "sec": 30,
    "side": true
   },
   {
    "t": "Kinn zurück",
    "text": "Kinn zurück: Steh aufrecht. Schieb das Kinn waagerecht nach hinten, als würdest du ein Doppelkinn machen. Zwei Sekunden halten, lösen. Zehn Mal.",
    "sec": 30
   },
   {
    "t": "Wandengel",
    "text": "Wandengel: Rücken, Hinterkopf und Gesäß an die Wand. Arme im U an die Wand legen und langsam nach oben schieben, dann wieder runter. Der untere Rücken bleibt an der Wand. Zehn Mal.",
    "sec": 40
   },
   {
    "t": "Beckenheben",
    "text": "Beckenheben: Rückenlage, Füße aufgestellt. Gesäß anspannen und die Hüfte hochdrücken, oben eine Sekunde halten. Fünfzehn Mal.",
    "sec": 40
   },
   {
    "t": "Unterarmstütz",
    "text": "Unterarmstütz: Ellbogen unter den Schultern, der Körper bildet eine Linie vom Kopf bis zu den Fersen. Bauch und Gesäß fest, ruhig atmen.",
    "sec": 30
   },
   {
    "t": "Haltung",
    "text": "Steh auf, Füße hüftbreit. Verteil das Gewicht gleichmäßig auf Ferse und Ballen. Knie locker, Gesäß leicht fest. Hebe das Brustbein ein kleines Stück. Die Schultern sinken weg von den Ohren. Das Kinn geht leicht zurück, als würde dich ein Faden am Hinterkopf nach oben ziehen.",
    "sec": 40
   },
   {
    "text": "Nimm diese Haltung mit in den Tag. Guten Start!",
    "sec": 15
   }
  ],
  "when": "morgens, wenn es schnell gehen muss"
 }
];

// Bausteine für eigene Abläufe (Dehnung je Muskel + Bewegungen aus der Mobility)
export const BLOCKS = [
 {
  "t": "Brust · Türrahmen",
  "text": "Unterarm im rechten Winkel an den Türrahmen, Ellbogen auf Schulterhöhe. Dreh den Körper langsam nach vorn weg, bis es in der Brust zieht. Die Schulter bleibt unten.",
  "sec": 40,
  "side": true
 },
 {
  "t": "Vordere Schulter · Hände hinter dem Rücken",
  "text": "Verschränk die Hände hinter dem Rücken und streck die Arme. Brust raus, dann die Hände langsam nach hinten oben heben.",
  "sec": 40
 },
 {
  "t": "Seitliche Schulter · Arm hinter dem Rücken",
  "text": "Leg einen Arm hinter den Rücken. Die andere Hand greift das Handgelenk und zieht es sanft zur anderen Seite. Neig den Kopf leicht mit.",
  "sec": 30,
  "side": true
 },
 {
  "t": "Hintere Schulter · Arm vor der Brust",
  "text": "Führ einen Arm gestreckt vor der Brust zur anderen Seite. Mit dem anderen Unterarm über dem Ellbogen sanft heranziehen. Die Schulter bleibt unten.",
  "sec": 30,
  "side": true
 },
 {
  "t": "Nacken · Kopf zur Seite",
  "text": "Setz dich aufrecht hin und lass eine Schulter bewusst sinken. Neig das Ohr zur anderen Schulter. Die Hand darf ganz leicht mitziehen.",
  "sec": 30,
  "side": true
 },
 {
  "t": "Latissimus · Bank-Dehnung",
  "text": "Knie dich vor eine Bank und leg die Ellbogen darauf, Hände zusammen. Lass die Brust Richtung Boden sinken und schieb die Hüfte nach hinten.",
  "sec": 45
 },
 {
  "t": "Latissimus · seitlich an der Stange",
  "text": "Greif mit einer Hand eine Stange auf Hüfthöhe. Schieb die Hüfte zur Seite und nach hinten, bis es seitlich im Rücken zieht.",
  "sec": 30,
  "side": true
 },
 {
  "t": "Oberer Rücken · Rundrücken",
  "text": "Verschränk die Hände vor dem Körper und schieb sie weit nach vorn. Mach den oberen Rücken rund, die Schulterblätter gehen auseinander, Kinn zur Brust.",
  "sec": 30
 },
 {
  "t": "Bizeps · an der Wand",
  "text": "Stell dich seitlich zur Wand. Leg die Handfläche mit gestrecktem Arm auf Schulterhöhe an die Wand, die Finger zeigen nach hinten. Dreh den Körper langsam von der Wand weg.",
  "sec": 30,
  "side": true
 },
 {
  "t": "Trizeps · über dem Kopf",
  "text": "Heb einen Arm und leg die Hand zwischen die Schulterblätter. Die andere Hand zieht den Ellbogen sanft hinter den Kopf.",
  "sec": 30,
  "side": true
 },
 {
  "t": "Unterarme · Beuger",
  "text": "Streck einen Arm nach vorn, Handfläche zeigt nach vorn, Finger nach unten. Zieh die Finger mit der anderen Hand sanft zu dir.",
  "sec": 20,
  "side": true
 },
 {
  "t": "Unterarme · Strecker",
  "text": "Jetzt der Handrücken nach vorn. Zieh die Hand sanft Richtung Körper.",
  "sec": 20,
  "side": true
 },
 {
  "t": "Quadrizeps · stehend",
  "text": "Halt dich fest und zieh eine Ferse zum Gesäß. Die Knie bleiben nebeneinander, die Hüfte schiebt leicht nach vorn.",
  "sec": 40,
  "side": true
 },
 {
  "t": "Hüftbeuger · kniend",
  "text": "Kniender Ausfallschritt, das hintere Knie auf einer Matte. Gesäß anspannen und die Hüfte langsam nach vorn schieben. Oberkörper aufrecht.",
  "sec": 40,
  "side": true
 },
 {
  "t": "Beinbeuger · liegend",
  "text": "Leg dich auf den Rücken und leg ein Handtuch um den Fuß. Zieh das gestreckte Bein langsam nach oben, bis es hinten im Oberschenkel zieht. Das andere Bein bleibt am Boden.",
  "sec": 45,
  "side": true
 },
 {
  "t": "Gesäß · Vierer-Dehnung",
  "text": "Rückenlage. Leg den Knöchel auf das andere Knie und zieh dieses Bein mit beiden Händen sanft zur Brust.",
  "sec": 45,
  "side": true
 },
 {
  "t": "Adduktoren · Schmetterling",
  "text": "Setz dich hin und leg die Fußsohlen aneinander. Lass die Knie nach außen sinken und lehn dich mit geradem Rücken leicht nach vorn.",
  "sec": 45
 },
 {
  "t": "Waden · gestrecktes Bein",
  "text": "Hände an die Wand, ein Bein weit nach hinten. Die Ferse bleibt am Boden, das hintere Bein gestreckt.",
  "sec": 30,
  "side": true
 },
 {
  "t": "Waden · gebeugtes Knie",
  "text": "Gleiche Position, jetzt das hintere Knie leicht beugen. Die Ferse bleibt unten, die Dehnung rutscht tiefer Richtung Achillessehne.",
  "sec": 30,
  "side": true
 },
 {
  "t": "Bauch · Kobra",
  "text": "Bauchlage, Hände unter den Schultern. Drück den Oberkörper langsam hoch, die Hüfte bleibt am Boden. Nur so weit, wie es sich für den Rücken gut anfühlt.",
  "sec": 30
 },
 {
  "t": "Unterer Rücken · Kindhaltung",
  "text": "Knie auf den Boden, Gesäß zu den Fersen. Arme weit nach vorn, Stirn ablegen. In den unteren Rücken atmen.",
  "sec": 45
 },
 {
  "t": "Unterer Rücken · Knie zur Brust",
  "text": "Rückenlage. Zieh beide Knie zur Brust und schaukel leicht hin und her.",
  "sec": 30
 },
 {
  "t": "Unterer Rücken · liegende Drehung",
  "text": "Rückenlage, Arme seitlich. Lass beide Knie zu einer Seite sinken, die Schultern bleiben am Boden. Kopf zur anderen Seite drehen.",
  "sec": 40,
  "side": true
 },
 {
  "t": "Katze und Kuh",
  "text": "Katze und Kuh: Vierfüßlerstand. Beim Ausatmen den Rücken rund machen, Kinn zur Brust. Beim Einatmen die Brust nach vorn schieben, der Rücken sinkt leicht durch. Langsam, acht Mal.",
  "sec": 40
 },
 {
  "t": "Einfädeln",
  "text": "Einfädeln: Vierfüßlerstand. Einen Arm unter dem Körper durch zur anderen Seite schieben, die Schulter sinkt Richtung Boden. Dann den Arm weit zur Decke aufdrehen. Acht Mal.",
  "sec": 40
 },
 {
  "t": "90-90-Wechsel",
  "text": "90-90-Wechsel: Setz dich auf den Boden, beide Knie neunzig Grad gebeugt und zur selben Seite gelegt. Die Knie langsam zur anderen Seite kippen. Oberkörper aufrecht. Zehn Wechsel.",
  "sec": 40
 },
 {
  "t": "Knie zur Wand",
  "text": "Knie zur Wand: Fuß eine Handbreit vor die Wand. Das Knie über den Zehen zur Wand schieben, die Ferse bleibt unten. Zehn Mal.",
  "sec": 40
 },
 {
  "t": "Tiefe Kniebeuge halten",
  "text": "Geh in eine tiefe Kniebeuge, Fersen am Boden. Die Ellbogen drücken die Knie sanft nach außen. Brust hoch, leicht hin und her wiegen.",
  "sec": 40
 },
 {
  "t": "Großer Ausfallschritt mit Drehung",
  "text": "Großer Ausfallschritt, die hintere Hand am Boden. Den vorderen Ellbogen Richtung Fuß senken, dann den Arm zur Decke aufdrehen. Fünf Mal.",
  "sec": 40
 },
 {
  "t": "Wandengel",
  "text": "Wandengel: Rücken, Hinterkopf und Gesäß an die Wand. Arme im U an die Wand legen und langsam nach oben schieben, dann wieder runter. Der untere Rücken bleibt an der Wand. Zehn Mal.",
  "sec": 40
 },
 {
  "t": "An der Stange hängen",
  "text": "Häng dich an die Klimmzugstange. Locker hängen, die Schultern dürfen Richtung Ohren steigen. Ruhig atmen.",
  "sec": 40
 },
 {
  "t": "Offenes Buch",
  "text": "Offenes Buch: Leg dich auf die Seite, Knie angewinkelt, Arme gestreckt vor dir. Den oberen Arm in einem großen Bogen zur anderen Seite aufklappen, der Blick folgt der Hand. Kurz halten, zurück. Acht Mal.",
  "sec": 40
 },
 {
  "t": "Band auseinanderziehen",
  "text": "Band auseinanderziehen: Band schulterbreit vor der Brust. Bis zur Brust auseinanderziehen, Schulterblätter zusammen, langsam zurück. Fünfzehn Mal.",
  "sec": 40
 },
 {
  "t": "Beckenheben",
  "text": "Beckenheben: Rückenlage, Füße aufgestellt. Gesäß anspannen und die Hüfte hochdrücken, oben eine Sekunde halten. Fünfzehn Mal.",
  "sec": 40
 }
];
