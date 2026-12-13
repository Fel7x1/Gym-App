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
import { mindView } from './views/mind.js';
import { nutritionView } from './views/nutrition.js';
import { trainingView, plansView, planEditView, exercisesView } from './views/training.js';
import { progressView } from './views/progress.js';
import { moreView, profileView, implementView, knowledgeView, backupView, analysisView, infoView } from './views/more.js';
import { sleepPage, caffeinePage, supplementsPage } from './views/lifestyle.js';
import { shoppingView } from './views/shopping.js';
import { bloodView, measuresView } from './views/health.js';

window.APP_VERSION = '1.2.0';

route('heute', () => ({ ...todayHeader(), node: todayView() }));
route('ernaehrung', nutritionView);
route('training', trainingView);
route('training/plaene', plansView);
route('training/plan/*', planEditView);
route('training/uebungen', exercisesView);
route('fortschritt', progressView);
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

async function main() {
  try {
    await openDB();
  } catch (e) {
    document.getElementById('view').textContent = 'Datenbank konnte nicht geöffnet werden: ' + e.message;
    return;
  }
  seed();
  render(false);
  resumeTimer();
  setTimeout(() => { if (!maybeShowMorning()) maybeShowEvening(); }, 400);
  requestPersist().then((ok) => setSetting('persisted', ok));

  // Neu zeichnen, wenn die App wieder in den Vordergrund kommt (z. B. neuer Tag)
  let lastDay = new Date().toDateString();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (new Date().toDateString() !== lastDay) { lastDay = new Date().toDateString(); render(); }
    else if (location.hash.slice(1) === '' || location.hash === '#heute') render(); // Begrüßung/Uhrzeit aktualisieren
    if (!maybeShowMorning()) maybeShowEvening();
  });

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
