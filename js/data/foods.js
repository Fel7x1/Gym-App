// Offline-Grunddatenbank: häufige Basis-Lebensmittel, Werte pro 100 g (Richtwerte,
// gerundet, nach üblichen Nährwerttabellen). Kohlenhydrate ohne Ballaststoffe (EU-Angabe).
// Spalten: name, kcal, Eiweiß, KH, Fett, Ballaststoffe, Zucker, gesättigte FS, ALA (Omega-3 pflanzlich),
// EPA+DHA, Salz, Vit D µg, Mg mg, Zn mg, Fe mg, B12 µg, Folat µg, Ca mg, K mg, Jod µg, Vit C mg,
// Tags, Pflanze (für Vielfalt), Portionen ("Name:g|Name:g")
//
// Tags: poultry, red, fish, eggs, legumes, fermented, probiotic, berries, nuts, processed, sausage,
//       polyphenol, freesugar, animal, dairy, grain, veg, fruit

const RAW = [
  // Fleisch & Fisch
  ['Hähnchenbrust (roh)', 110, 23.5, 0, 1.5, 0, 0, .4, .02, .02, .15, .1, 28, .8, .4, .3, 4, 5, 330, 1, 0, 'poultry animal', '', '1 Filet:180'],
  ['Putenbrust (roh)', 105, 24, 0, 1, 0, 0, .3, .01, .02, .15, .1, 27, 1.2, .6, .5, 7, 6, 330, 1, 0, 'poultry animal', '', '1 Filet:200'],
  ['Hähnchenschenkel (roh, ohne Haut)', 120, 20, 0, 4.5, 0, 0, 1.2, .03, .03, .2, .1, 22, 1.8, .8, .4, 8, 9, 260, 1, 0, 'poultry animal', '', ''],
  ['Rinderhack mager 5 % (roh)', 125, 21, 0, 5, 0, 0, 2.2, .03, .01, .17, .1, 20, 5, 2.3, 2.2, 6, 6, 330, 1, 0, 'red animal', '', ''],
  ['Rindersteak Hüfte (roh)', 115, 22, 0, 3, 0, 0, 1.2, .02, .01, .15, .1, 22, 4.5, 2, 2, 7, 5, 350, 1, 0, 'red animal', '', '1 Steak:200'],
  ['Schweinefilet (roh)', 105, 22, 0, 2, 0, 0, .7, .01, .01, .15, .5, 25, 2, 1, .5, 2, 5, 400, 1, 0, 'red animal', '', ''],
  ['Lachs (roh)', 200, 20, 0, 13, 0, 0, 2.5, .4, 2, .1, 8, 27, .4, .3, 3, 26, 10, 360, 30, 0, 'fish animal', '', '1 Filet:125'],
  ['Makrele (roh)', 200, 19, 0, 13, 0, 0, 3, .2, 2.5, .2, 4, 30, .6, 1.2, 9, 1, 12, 330, 50, 0, 'fish animal', '', ''],
  ['Thunfisch Dose (eigener Saft)', 110, 25, 0, 1, 0, 0, .3, .01, .25, .9, 2, 30, .7, 1.2, 2.5, 5, 15, 250, 15, 0, 'fish animal', '', '1 Dose:140'],
  ['Kabeljau (roh)', 77, 18, 0, .6, 0, 0, .1, 0, .2, .2, 1, 25, .4, .3, 1, 10, 15, 350, 170, 0, 'fish animal', '', '1 Filet:150'],
  ['Garnelen (roh)', 80, 18, 0, 1, 0, 0, .2, 0, .3, .6, .1, 35, 1.1, .5, 1.1, 3, 60, 180, 130, 0, 'fish animal', '', ''],
  ['Hering in Tomatensauce', 190, 14, 4, 13, 0, 3, 3, .2, 2, 1.3, 7, 25, .7, 1, 6, 6, 40, 280, 40, 2, 'fish animal', '', '1 Dose:200'],
  // Eier & Milchprodukte
  ['Ei (Hühnerei)', 140, 12.5, .7, 9.5, 0, .7, 3.1, .05, .05, .35, 2, 12, 1.3, 1.8, 1, 47, 55, 135, 10, 0, 'eggs animal', '', '1 Ei (M):58|1 Ei (L):68'],
  ['Eiklar', 50, 11, .7, .2, 0, .7, 0, 0, 0, .4, 0, 11, 0, .1, .1, 4, 7, 160, 3, 0, 'eggs animal', '', '1 Eiklar:33'],
  ['Magerquark', 67, 12, 4, .2, 0, 4, .1, 0, 0, .1, 0, 12, .5, .1, .8, 17, 90, 160, 4, 0, 'dairy animal', '', '1 Becher:500|1 Portion:250'],
  ['Skyr natur', 63, 11, 4, .2, 0, 4, .1, 0, 0, .1, 0, 12, .5, .1, .5, 12, 120, 160, 10, 0, 'dairy animal fermented', '', '1 Becher:450|1 Portion:250'],
  ['Joghurt natur 1,5 %', 47, 3.5, 4.5, 1.5, 0, 4.5, 1, .01, 0, .1, .03, 12, .4, .1, .4, 10, 120, 150, 8, 1, 'dairy animal fermented probiotic', '', '1 Becher:150|1 Portion:200'],
  ['Griechischer Joghurt 2 %', 75, 9, 4, 2, 0, 4, 1.3, 0, 0, .1, 0, 11, .5, .1, .6, 7, 110, 140, 8, 0, 'dairy animal fermented probiotic', '', '1 Portion:200'],
  ['Kefir 1,5 %', 50, 3.4, 4, 1.5, 0, 4, 1, .01, 0, .1, .03, 11, .4, .1, .3, 8, 110, 150, 8, 1, 'dairy animal fermented probiotic', '', '1 Glas:250'],
  ['Milch 1,5 %', 47, 3.4, 4.8, 1.5, 0, 4.8, 1, .01, 0, .1, .03, 11, .4, 0, .4, 5, 120, 150, 9, 1, 'dairy animal', '', '1 Glas:250'],
  ['Hüttenkäse', 100, 12, 3, 4.5, 0, 3, 2.8, 0, 0, .8, .1, 8, .4, .1, .5, 12, 80, 100, 7, 0, 'dairy animal', '', '1 Becher:200'],
  ['Harzer Käse', 115, 28, 0, .5, 0, 0, .3, 0, 0, 4, 0, 15, 2.5, .3, 1, 10, 125, 100, 5, 0, 'dairy animal fermented', '', ''],
  ['Gouda 45 %', 360, 25, 0, 28, 0, 0, 18, .2, 0, 2, .3, 30, 3.9, .2, 1.7, 21, 800, 120, 20, 0, 'dairy animal fermented', '', '1 Scheibe:25'],
  ['Feta', 260, 17, .5, 21, 0, .5, 15, .2, 0, 2.8, .4, 19, 2.9, .6, 1, 32, 490, 60, 10, 0, 'dairy animal fermented', '', ''],
  ['Mozzarella light', 165, 19, 1, 9.5, 0, 1, 6, .1, 0, .7, .2, 15, 2.5, .2, 1.2, 8, 450, 90, 10, 0, 'dairy animal', '', '1 Kugel:125'],
  ['Butter', 740, .7, .6, 82, 0, .6, 51, .4, 0, .02, 1.2, 2, .1, 0, .1, 3, 15, 20, 2, 0, 'dairy animal', '', '1 TL:5'],
  ['Whey Protein', 380, 75, 8, 6, 0, 5, 3.5, 0, 0, .5, 0, 70, 2, 1, 1, 10, 400, 500, 20, 0, 'dairy animal', '', '1 Scoop:30'],
  // Wurst (verarbeitet)
  ['Salami', 380, 22, 1, 32, 0, 1, 12, .2, 0, 4.5, .5, 20, 3, 1.3, 1.5, 3, 15, 300, 3, 0, 'red animal processed sausage', '', '1 Scheibe:8'],
  ['Kochschinken', 110, 19, 1, 3.5, 0, 1, 1.2, .02, 0, 2.5, .5, 20, 2, 1, .6, 3, 8, 290, 2, 0, 'red animal processed sausage', '', '1 Scheibe:20'],
  ['Hähnchenbrust-Aufschnitt', 100, 21, 1, 1.5, 0, 1, .5, 0, 0, 2.2, .1, 22, .8, .4, .3, 3, 8, 280, 2, 0, 'poultry animal processed sausage', '', '1 Scheibe:15'],
  ['Bratwurst', 280, 14, 1, 25, 0, .5, 9, .2, 0, 2, .5, 15, 2, 1, 1, 3, 10, 220, 2, 0, 'red animal processed sausage', '', '1 Wurst:100'],
  // Getreide & Sättigungsbeilagen
  ['Haferflocken', 370, 13.5, 58.7, 7, 10, .7, 1.3, .1, 0, 0, 0, 130, 4, 4, 0, 35, 50, 360, 1, 0, 'grain', 'Hafer', '1 EL:10|1 Portion:80'],
  ['Reis Basmati (roh)', 350, 7.5, 78, .6, 1.4, .2, .2, 0, 0, 0, 0, 30, 1.2, .6, 0, 9, 10, 110, 1, 0, 'grain', 'Reis', '1 Portion:100'],
  ['Reis (gekocht)', 130, 2.7, 28, .3, .4, 0, .1, 0, 0, 0, 0, 10, .5, .2, 0, 3, 3, 35, 0, 0, 'grain', 'Reis', '1 Portion:250'],
  ['Vollkornreis (roh)', 350, 7.5, 72, 2.7, 3.5, .7, .6, .02, 0, 0, 0, 110, 2, 1.5, 0, 20, 10, 250, 1, 0, 'grain', 'Reis', '1 Portion:100'],
  ['Nudeln (roh)', 355, 12.5, 70, 1.5, 3, 3, .3, .02, 0, 0, 0, 50, 1.4, 1.5, 0, 20, 20, 200, 2, 0, 'grain', 'Weizen', '1 Portion:125'],
  ['Vollkornnudeln (roh)', 340, 13, 62, 2.5, 8, 3, .4, .03, 0, 0, 0, 120, 2.5, 3.5, 0, 40, 30, 300, 2, 0, 'grain', 'Weizen', '1 Portion:125'],
  ['Couscous (roh)', 360, 12, 72, 2, 5, .5, .3, .02, 0, 0, 0, 45, 1, 1.1, 0, 20, 25, 160, 1, 0, 'grain', 'Weizen', '1 Portion:80'],
  ['Quinoa (roh)', 360, 14, 58, 6, 7, 1, .7, .3, 0, 0, 0, 197, 3.1, 4.6, 0, 184, 47, 560, 1, 0, 'grain polyphenol', 'Quinoa', '1 Portion:80'],
  ['Vollkornbrot', 220, 7.5, 39, 1.5, 8, 2, .3, .05, 0, 1.1, 0, 60, 2, 2, 0, 25, 30, 250, 2, 0, 'grain', 'Roggen', '1 Scheibe:50'],
  ['Toastbrot', 260, 8, 48, 3.5, 3, 4, .8, .05, 0, 1.2, 0, 25, .7, 1, 0, 25, 30, 120, 2, 0, 'grain', 'Weizen', '1 Scheibe:25'],
  ['Reiswaffeln', 385, 8, 80, 2.8, 4, .5, .6, .02, 0, .1, 0, 120, 2, 1.5, 0, 15, 10, 290, 1, 0, 'grain', 'Reis', '1 Waffel:8'],
  ['Kartoffeln (roh)', 77, 2, 15.6, .1, 2.1, .8, 0, .01, 0, 0, 0, 22, .3, .4, 0, 15, 6, 420, 1, 17, 'veg', 'Kartoffel', '1 Kartoffel:120'],
  ['Süßkartoffel (roh)', 86, 1.6, 20, .1, 3, 4.2, 0, 0, 0, .1, 0, 25, .3, .6, 0, 11, 30, 340, 1, 2.4, 'veg polyphenol', 'Süßkartoffel', '1 Stück:250'],
  // Obst & Beeren
  ['Banane', 93, 1.1, 20, .2, 2, 17, .1, .03, 0, 0, 0, 30, .2, .3, 0, 20, 6, 370, 1, 10, 'fruit', 'Banane', '1 Banane:120'],
  ['Apfel', 54, .3, 12, .2, 2, 10, 0, 0, 0, 0, 0, 5, .1, .2, 0, 3, 6, 120, 1, 12, 'fruit polyphenol', 'Apfel', '1 Apfel:150'],
  ['Heidelbeeren', 57, .7, 12, .3, 2.4, 10, 0, .06, 0, 0, 0, 6, .2, .3, 0, 6, 6, 80, 1, 10, 'fruit berries polyphenol', 'Heidelbeere', '1 Handvoll:80'],
  ['Himbeeren', 43, 1.2, 4.8, .3, 6.7, 4.4, 0, .1, 0, 0, 0, 22, .4, .7, 0, 21, 25, 150, 1, 26, 'fruit berries polyphenol', 'Himbeere', '1 Handvoll:80'],
  ['Erdbeeren', 32, .7, 5.5, .4, 2, 4.9, 0, .07, 0, 0, 0, 13, .1, .4, 0, 60, 16, 150, 1, 59, 'fruit berries polyphenol', 'Erdbeere', '1 Schale:250'],
  ['Beerenmischung (TK)', 45, 1, 7, .3, 4.5, 6, 0, .08, 0, 0, 0, 15, .2, .5, 0, 20, 20, 150, 1, 25, 'fruit berries polyphenol', 'Beerenmix', '1 Portion:150'],
  ['Orange', 47, 1, 9, .2, 2.2, 9, 0, .01, 0, 0, 0, 10, .1, .1, 0, 30, 40, 180, 1, 50, 'fruit polyphenol', 'Orange', '1 Orange:150'],
  ['Kiwi', 61, 1, 10, .5, 3, 9, 0, .04, 0, 0, 0, 17, .1, .3, 0, 25, 34, 310, 1, 90, 'fruit', 'Kiwi', '1 Kiwi:75'],
  ['Mango', 60, .8, 13, .4, 1.6, 13, .1, .05, 0, 0, 0, 10, .1, .2, 0, 43, 11, 170, 1, 36, 'fruit polyphenol', 'Mango', ''],
  ['Weintrauben', 70, .7, 16, .2, 1.5, 16, 0, .01, 0, 0, 0, 7, .1, .4, 0, 2, 10, 190, 1, 4, 'fruit polyphenol', 'Traube', ''],
  ['Datteln (getrocknet)', 280, 2.5, 66, .4, 8, 63, 0, 0, 0, 0, 0, 50, .3, 1, 0, 19, 40, 650, 1, 0, 'fruit polyphenol', 'Dattel', '1 Dattel:8'],
  ['Avocado', 160, 2, 1.8, 15, 6.7, .7, 2.1, .1, 0, 0, 0, 29, .6, .6, 0, 81, 12, 485, 1, 10, 'fruit', 'Avocado', '1/2 Avocado:70'],
  // Gemüse
  ['Brokkoli', 35, 3, 2.7, .4, 3, 1.7, .1, .1, 0, 0, 0, 21, .4, .7, 0, 110, 47, 320, 1, 90, 'veg polyphenol', 'Brokkoli', '1 Portion:200'],
  ['Spinat', 23, 2.9, 1.4, .4, 2.2, .4, .1, .14, 0, .2, 0, 79, .5, 2.7, 0, 145, 100, 560, 2, 28, 'veg polyphenol', 'Spinat', '1 Portion:150'],
  ['Grünkohl', 37, 4.3, 2.5, .9, 4.2, 2, .1, .2, 0, 0, 0, 30, .4, 1.9, 0, 190, 210, 450, 2, 105, 'veg polyphenol', 'Grünkohl', ''],
  ['Paprika rot', 31, 1, 6, .3, 2, 4.2, 0, .02, 0, 0, 0, 12, .3, .4, 0, 46, 7, 210, 1, 128, 'veg polyphenol', 'Paprika', '1 Paprika:160'],
  ['Tomaten', 18, .9, 2.9, .2, 1.2, 2.6, 0, 0, 0, 0, 0, 11, .2, .3, 0, 15, 10, 240, 1, 14, 'veg polyphenol', 'Tomate', '1 Tomate:80'],
  ['Gurke', 12, .6, 1.8, .1, .5, 1.7, 0, 0, 0, 0, 0, 13, .2, .3, 0, 7, 16, 140, 1, 3, 'veg', 'Gurke', '1/2 Gurke:200'],
  ['Karotten', 36, .9, 7, .2, 2.8, 4.7, 0, 0, 0, .1, 0, 12, .2, .3, 0, 19, 33, 320, 2, 6, 'veg', 'Karotte', '1 Karotte:80'],
  ['Zucchini', 17, 1.2, 2.2, .3, 1, 1.7, .1, .03, 0, 0, 0, 18, .3, .4, 0, 24, 16, 260, 1, 18, 'veg', 'Zucchini', '1 Zucchini:250'],
  ['Zwiebel', 35, 1.1, 7.6, .1, 1.7, 4.2, 0, 0, 0, 0, 0, 10, .2, .2, 0, 19, 23, 150, 1, 7, 'veg polyphenol', 'Zwiebel', '1 Zwiebel:80'],
  ['Knoblauch', 140, 6, 28, .5, 2, 1, .1, .02, 0, 0, 0, 25, 1.2, 1.7, 0, 3, 180, 400, 1, 10, 'veg polyphenol', 'Knoblauch', '1 Zehe:4'],
  ['Rote Bete', 43, 1.6, 8, .2, 2.5, 7, 0, .01, 0, .2, 0, 23, .4, .8, 0, 109, 16, 325, 1, 4, 'veg polyphenol', 'Rote Bete', ''],
  ['Blumenkohl', 25, 2, 2.3, .3, 2, 2, .1, .03, 0, 0, 0, 15, .3, .4, 0, 57, 22, 300, 1, 48, 'veg', 'Blumenkohl', ''],
  ['Blattsalat', 15, 1.3, 1.5, .2, 1.3, 1, 0, .1, 0, 0, 0, 13, .2, .9, 0, 60, 35, 250, 1, 10, 'veg polyphenol', 'Salat', '1 Portion:60'],
  ['Champignons', 22, 3, .5, .3, 2, .5, 0, 0, 0, 0, .2, 9, .5, .5, .04, 17, 3, 320, 3, 2, 'veg', 'Champignon', ''],
  ['Grüne Bohnen', 31, 1.8, 4.3, .2, 3, 1.5, 0, .04, 0, 0, 0, 25, .2, .9, 0, 33, 37, 210, 1, 12, 'veg', 'Grüne Bohne', ''],
  ['Mais (Dose)', 80, 3, 13, 1.2, 3, 4, .2, .02, 0, .5, 0, 20, .5, .4, 0, 40, 5, 220, 1, 4, 'veg grain', 'Mais', ''],
  ['Erbsen (TK)', 80, 5.4, 10, .4, 5, 4.5, .1, .03, 0, 0, 0, 30, 1.2, 1.5, 0, 60, 25, 250, 1, 20, 'veg legumes', 'Erbse', '1 Portion:150'],
  ['Sauerkraut (nicht erhitzt)', 20, 1.5, .8, .3, 2.5, .8, .1, 0, 0, 1.2, 0, 13, .2, .6, 0, 20, 30, 290, 1, 15, 'veg fermented probiotic', 'Weißkohl', '1 Portion:100'],
  ['Kimchi', 25, 1.5, 2.5, .5, 2, 1.5, .1, 0, 0, 1.6, 0, 15, .2, .5, 0, 30, 35, 200, 1, 10, 'veg fermented probiotic', 'Chinakohl', '1 Portion:80'],
  // Hülsenfrüchte & Soja
  ['Linsen rot (roh)', 330, 24, 48, 1.5, 11, 2, .2, .1, 0, 0, 0, 70, 3.5, 7, 0, 200, 50, 600, 2, 2, 'legumes polyphenol', 'Linse', '1 Portion:70'],
  ['Kichererbsen (Dose, abgetropft)', 120, 7, 16, 2.5, 5.5, 1, .3, .05, 0, .5, 0, 30, 1, 1.6, 0, 60, 45, 150, 1, 1, 'legumes', 'Kichererbse', '1 Dose:240'],
  ['Kidneybohnen (Dose, abgetropft)', 95, 6.5, 13, .6, 6, .5, .1, .1, 0, .5, 0, 35, .7, 1.6, 0, 40, 30, 300, 1, 1, 'legumes polyphenol', 'Kidneybohne', '1 Dose:250'],
  ['Schwarze Bohnen (Dose)', 100, 7, 13, .5, 7, .3, .1, .1, 0, .4, 0, 40, .8, 1.8, 0, 80, 30, 300, 1, 0, 'legumes polyphenol', 'Schwarze Bohne', '1 Dose:250'],
  ['Tofu natur', 120, 13, 1.5, 7, 1, .5, 1, .4, 0, 0, 0, 60, 1.2, 2.5, 0, 15, 200, 120, 1, 0, 'legumes', 'Soja', '1 Block:200'],
  ['Edamame (TK)', 120, 11, 4, 5, 5, 2, .6, .3, 0, 0, 0, 60, 1.4, 2.3, 0, 300, 63, 430, 1, 6, 'legumes', 'Soja', '1 Portion:100'],
  // Nüsse, Samen, Öle
  ['Mandeln', 600, 21, 5.7, 52, 12.5, 4.4, 4, 0, 0, 0, 0, 270, 3.1, 3.7, 0, 44, 270, 730, 2, 0, 'nuts polyphenol', 'Mandel', '1 Handvoll:30'],
  ['Walnüsse', 680, 15, 7, 65, 6.7, 2.6, 6, 9, 0, 0, 0, 160, 3, 2.9, 0, 98, 98, 440, 3, 1, 'nuts polyphenol', 'Walnuss', '1 Handvoll:30'],
  ['Cashews', 580, 18, 27, 44, 3.3, 6, 8, .1, 0, 0, 0, 290, 5.8, 6.7, 0, 25, 37, 660, 1, 0, 'nuts', 'Cashew', '1 Handvoll:30'],
  ['Haselnüsse', 650, 15, 7, 61, 9.7, 4, 4.5, .1, 0, 0, 0, 160, 2.5, 4.7, 0, 113, 114, 680, 1, 6, 'nuts polyphenol', 'Haselnuss', '1 Handvoll:30'],
  ['Erdnussmus', 610, 25, 13, 50, 7, 5, 9, 0, 0, 0, 0, 170, 2.9, 1.9, 0, 70, 45, 650, 1, 0, 'nuts legumes', 'Erdnuss', '1 EL:15'],
  ['Leinsamen geschrotet', 530, 18, 1.6, 42, 27, 1.5, 3.7, 22, 0, 0, 0, 390, 4.3, 5.7, 0, 87, 255, 810, 1, 1, 'nuts polyphenol', 'Leinsamen', '1 EL:10'],
  ['Chiasamen', 490, 17, 8, 31, 34, 0, 3.3, 18, 0, 0, 0, 335, 4.6, 7.7, 0, 49, 630, 400, 1, 2, 'nuts polyphenol', 'Chia', '1 EL:12'],
  ['Kürbiskerne', 570, 30, 5, 49, 6, 1.4, 8.7, .1, 0, 0, 0, 550, 7.8, 8.8, 0, 58, 46, 800, 1, 2, 'nuts', 'Kürbiskern', '1 EL:10'],
  ['Olivenöl nativ extra', 884, 0, 0, 100, 0, 0, 14, .8, 0, 0, 0, 0, 0, .6, 0, 0, 1, 1, 0, 0, 'polyphenol', 'Olive', '1 EL:10|1 TL:4'],
  ['Rapsöl', 884, 0, 0, 100, 0, 0, 7, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '', 'Raps', '1 EL:10|1 TL:4'],
  // Sonstiges
  ['Dunkle Schokolade 85 %', 600, 10, 20, 50, 10, 14, 30, .1, 0, 0, 0, 230, 3.3, 12, 0, 0, 70, 700, 1, 0, 'polyphenol', 'Kakao', '1 Stück:10'],
  ['Honig', 305, .4, 80, 0, 0, 80, 0, 0, 0, 0, 0, 2, .2, .4, 0, 2, 6, 50, 1, 1, 'freesugar', '', '1 TL:8'],
  ['Orangensaft', 45, .7, 9, .2, .2, 9, 0, 0, 0, 0, 0, 11, .1, .2, 0, 30, 11, 190, 1, 40, 'freesugar', 'Orange', '1 Glas:250'],
  ['Haferdrink (angereichert)', 45, .5, 6.5, 1.5, .8, 4, .2, .1, 0, .1, .75, 7, .2, .2, .38, 3, 120, 50, 22, 0, '', 'Hafer', '1 Glas:250'],
  ['Kaffee schwarz', 2, .1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0, 2, 90, 0, 0, 'polyphenol', 'Kaffee', '1 Tasse:200'],
  ['Grüner Tee', 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 8, 0, 0, 'polyphenol', 'Tee', '1 Tasse:250'],
  // Getränke (Werte pro 100 ml)
  ['Wasser', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '', '', '1 Glas:250|1 Flasche:500'],
  ['Mineralwasser', 0, 0, 0, 0, 0, 0, 0, 0, 0, .02, 0, 5, 0, 0, 0, 0, 10, 1, 0, 0, '', '', '1 Glas:250|1 Flasche:750'],
  ['Espresso', 2, .1, .3, .2, 0, 0, .1, 0, 0, 0, 0, 80, 0, .1, 0, 1, 2, 115, 0, 0, 'polyphenol', 'Kaffee', '1 Espresso:30|Doppelt:60'],
  ['Cappuccino (Vollmilch)', 40, 2.2, 3.3, 2, 0, 3.3, 1.3, 0, 0, .1, .03, 12, .3, 0, .3, 4, 80, 140, 6, 0, 'dairy animal polyphenol', 'Kaffee', '1 Tasse:180'],
  ['Schwarzer Tee', 1, 0, .3, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 5, 0, 37, 0, 0, 'polyphenol', 'Tee', '1 Tasse:250'],
  ['Cola', 42, 0, 10.6, 0, 0, 10.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0, 'freesugar', '', '1 Dose:330|1 Flasche:500'],
  ['Cola Zero', 0, 0, 0, 0, 0, 0, 0, 0, 0, .02, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0, '', '', '1 Dose:330|1 Flasche:500'],
  ['Energy Drink', 45, 0, 11, 0, 0, 11, 0, 0, 0, .1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 'freesugar', '', '1 Dose:250|1 Dose groß:500'],
  ['Energy Drink zuckerfrei', 3, 0, .5, 0, 0, 0, 0, 0, 0, .1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, '', '', '1 Dose:250|1 Dose groß:500'],
  // 2.0.0: Marken-Getränke mit Koffein (Herstellerangaben pro 100 ml)
  ['Monster Energy', 47, 0, 11.2, 0, 0, 11, 0, 0, 0, .19, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'freesugar', '', '1 Dose:500'],
  ['Monster Energy Ultra (Zero Zucker)', 3, 0, .9, 0, 0, 0, 0, 0, 0, .19, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '', '', '1 Dose:500'],
  ['Monster Energy Zero Zucker', 3, 0, .9, 0, 0, 0, 0, 0, 0, .19, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '', '', '1 Dose:500'],
  ['Red Bull Energy Drink', 46, 0, 11, 0, 0, 11, 0, 0, 0, .1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'freesugar', '', '1 Dose:250|1 Dose groß:355|1 Dose XL:473'],
  ['Red Bull Sugarfree', 3, 0, 0, 0, 0, 0, 0, 0, 0, .1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '', '', '1 Dose:250|1 Dose groß:355'],
  ['Rockstar Original', 46, 0, 11, 0, 0, 11, 0, 0, 0, .1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'freesugar', '', '1 Dose:500'],
  ['Coca-Cola', 42, 0, 10.6, 0, 0, 10.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'freesugar', '', '1 Dose:330|1 Flasche:500'],
  ['Coca-Cola Zero', .3, 0, 0, 0, 0, 0, 0, 0, 0, .02, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '', '', '1 Dose:330|1 Flasche:500'],
  ['fritz-kola', 42, 0, 10.5, 0, 0, 10.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'freesugar', '', '1 Flasche:330'],
  ['Club-Mate', 20, 0, 5, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'freesugar', '', '1 Flasche:500|1 Flasche klein:330'],
  ['Apfelschorle', 24, 0, 5.5, 0, 0, 5.5, 0, 0, 0, 0, 0, 3, 0, .1, 0, 0, 5, 60, 0, 1, 'freesugar', 'Apfel', '1 Glas:250|1 Flasche:500'],
  ['Jodsalz', 0, 0, 0, 0, 0, 0, 0, 0, 0, 100, 0, 0, 0, 0, 0, 0, 0, 0, 2000, 0, '', '', '1 Prise:1'],
];

export const NUTRIENT_KEYS = ['kcal', 'p', 'c', 'f', 'fib', 'sug', 'sat', 'ala', 'epa', 'salt', 'vitD', 'mg', 'zn', 'fe', 'b12', 'fol', 'ca', 'k', 'iod', 'vitC'];

function slug(s) {
  return 'b-' + s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Getränke: Einheit ml und Koffein (mg pro 100 ml)
const DRINKS = {
  'Kefir 1,5 %': 0, 'Milch 1,5 %': 0, 'Orangensaft': 0, 'Haferdrink (angereichert)': 0, 'Wasser': 0, 'Mineralwasser': 0, 'Apfelschorle': 0,
  'Kaffee schwarz': 45, 'Grüner Tee': 12, 'Espresso': 210, 'Cappuccino (Vollmilch)': 42, 'Schwarzer Tee': 20,
  'Cola': 10, 'Cola Zero': 12, 'Energy Drink': 32, 'Energy Drink zuckerfrei': 32,
  'Monster Energy': 32, 'Monster Energy Ultra (Zero Zucker)': 30, 'Monster Energy Zero Zucker': 32, 'Red Bull Energy Drink': 32, 'Red Bull Sugarfree': 32,
  'Rockstar Original': 32, 'Coca-Cola': 10, 'Coca-Cola Zero': 10, 'fritz-kola': 25, 'Club-Mate': 20,
};

export const BASE_FOODS = RAW.map((r) => {
  const per = {};
  NUTRIENT_KEYS.forEach((k, i) => (per[k] = r[i + 1]));
  const tags = r[21] ? r[21].split(' ') : [];
  if (tags.includes('freesugar')) per.free = per.sug;
  const drink = r[0] in DRINKS;
  if (drink && DRINKS[r[0]]) per.caf = DRINKS[r[0]];
  return {
    unit: drink ? 'ml' : undefined,
    id: slug(r[0]),
    name: r[0],
    per,
    tags,
    plant: r[22] || null,
    portions: r[23] ? r[23].split('|').map((p) => { const [n, g] = p.split(':'); return { n, g: Number(g) }; }) : [],
    src: 'base',
  };
});
