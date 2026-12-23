// Einstiegspunkt: Datenbank öffnen, Routen registrieren, Service Worker.
import { openDB, setting, setSetting, put, requestPersist } from './db.js';
import { route, render } from './router.js';
import { toast } from './ui.js';
import { resumeTimer } from './timer.js';
import { DEFAULT_TODOS, DEFAULT_APPTS } from './data/info.js';
import { todayView, todayHeader } from './views/today.js';
import { maybeShowMorning } from './views/morning.js';
import { maybeShowEvening, otherView } from './views/evening.js';
import { remindersView } from './views/reminders.js';
import { photosView } from './views/photos.js';
import { mindView, installTemplates } from './views/mind.js';
import { nutritionView } from './views/nutrition.js';
import { trainingView, exercisesView } from './views/training.js';
import { plansView, programView } from './views/programs.js';
import { dayEditView, weeksView } from './views/planedit.js';
import { runsView } from './views/runs.js';
import { progressView } from './views/progress.js';
import { moreView, profileView, implementView, knowledgeView, backupView, analysisView, infoView } from './views/more.js';
import { sleepPage, caffeinePage, supplementsPage } from './views/lifestyle.js';
import { shoppingView } from './views/shopping.js';
import { bloodView, measuresView } from './views/health.js';
import { habitsView } from './views/habits.js';
import { myDayView } from './views/myday.js';

window.APP_VERSION = '2.3.0';

route('heute', () => ({ ...todayHeader(), node: todayView() }));
route('ernaehrung', nutritionView);
route('training', trainingView);
route('training/plaene', plansView);
route('training/programm/*', programView);
route('training/wochen/*', weeksView);
route('training/plan/*', dayEditView);
route('training/laufen', runsView);
route('training/uebungen', exercisesView);
route('fortschritt', progressView);
route('gewohnheiten', habitsView);
route('mein-tag', myDayView);
route('mehr', moreView);
route('mehr/profil', profileView);
route('mehr/schlaf', sleepPage);
route('mehr/koffein', caffeinePage);
route('mehr/supplements', supplementsPage);
route('mehr/einkauf', shoppingView);
route('mehr/blut', bloodView);
route('mehr/masse', measuresView);
route('mehr/umsetzung', implementView);
route('mehr/wissen', knowledgeView);
route('mehr/backup', backupView);
route('mehr/analyse', analysisView);
route('mehr/info', infoView);
route('mehr/fotos', photosView);
route('mehr/achtsamkeit', mindView);
route('mehr/erinnerungen', remindersView);
route('mehr/sonstiges', otherView);

function seed() {
  if (setting('seeded', false)) return;
  DEFAULT_TODOS.forEach((title, i) => put('todos', { title, done: false, order: i }));
  DEFAULT_APPTS.forEach((a) => put('appts', { ...a }));
  setSetting('seeded', true);
}

const safe = (fn) => { try { return fn(); } catch (e) { console.error(e); return false; } };

async function main() {
  registerSW(); // zuerst, damit Updates auch ankommen, wenn später etwas schiefgeht
  const boot = window.__boot || { step() {}, choice: Promise.resolve('normal') };
  if (boot.choose) { // letzter Start ist hängen geblieben → Felix entscheidet
    boot.waiting = true;
    const mode = await boot.choice;
    boot.waiting = false;
    if (mode === 'safe') history.replaceState(null, '', '#mehr');
  }
  boot.step('db-open');
  try {
    await Promise.race([openDB(), new Promise((_, rej) => setTimeout(() => rej(new Error('Datenbank antwortet nicht (Zeitüberschreitung). App ganz schließen und neu öffnen.')), 10000))]);
  } catch (e) {
    window.__boot?.fail?.('Datenbank konnte nicht geöffnet werden: ' + e.message);
    return;
  }
  boot.step('db-ok');
  safe(seed);
  safe(installTemplates); // 2.0.0: Meditationen, Mobility, Dehnen, Morgenroutine als Vorlagen
  render(false);
  if (window.__boot) { window.__boot.ok = true; document.getElementById('boot-fail')?.remove(); }
  boot.step('timer');
  safe(resumeTimer);
  boot.step('idle');
  setTimeout(() => { boot.step('popup'); safe(() => { if (!maybeShowMorning()) maybeShowEvening(); }); boot.step('idle'); }, 400);
  requestPersist().then((ok) => setSetting('persisted', ok)).catch(() => {});

  // Neu zeichnen, wenn die App wieder in den Vordergrund kommt (z. B. neuer Tag)
  let lastDay = new Date().toDateString();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (new Date().toDateString() !== lastDay) { lastDay = new Date().toDateString(); render(); }
    else if (['', '#heute', '#mein-tag'].includes(location.hash)) render(); // Begrüßung/Uhrzeit aktualisieren
    boot.step('popup'); safe(() => { if (!maybeShowMorning()) maybeShowEvening(); }); boot.step('idle');
  });
}

function registerSW() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Update geladen – App neu öffnen für die neue Version', 4000);
        });
      });
    }).catch(() => {});
  }
}
main();
