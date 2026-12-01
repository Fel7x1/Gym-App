// Barcode-Scanner über die Kamera (ZXing, lokal mitgeliefert).
import { h, sheet, haptic, toast } from './ui.js';

let libPromise;
function loadLib() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  libPromise ||= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/zxing.min.js';
    s.onload = () => res(window.ZXing);
    s.onerror = () => rej(new Error('Scanner konnte nicht geladen werden'));
    document.head.append(s);
  });
  return libPromise;
}

/** Öffnet den Scanner. onCode(code) wird mit dem erkannten EAN aufgerufen. */
export function openScanner(onCode) {
  let reader = null, done = false, manual = '';
  const video = h('video', { playsinline: true, muted: true, autoplay: true });
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  const status = h('div', { class: 'small muted center' }, 'Kamera wird gestartet …');
  const s = sheet('Barcode scannen', () => h('div', null,
    h('div', { class: 'scan-box' }, video, h('div', { class: 'aim' })),
    status,
    h('div', { class: 'row mt' },
      h('input', { type: 'text', inputmode: 'numeric', placeholder: 'Oder Nummer eintippen', oninput: (e) => (manual = e.target.value.trim()) }),
      h('button', { class: 'btn primary sm', onclick: () => manual && finish(manual) }, 'OK'))),
  { onClose: stop });

  function stop() { try { reader?.reset(); } catch { /* */ } video.srcObject?.getTracks?.().forEach((t) => t.stop()); }
  function finish(code) {
    if (done) return;
    done = true; haptic('success'); stop(); s.close(); onCode(code);
  }
  loadLib().then((ZX) => {
    const hints = new Map();
    hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [ZX.BarcodeFormat.EAN_13, ZX.BarcodeFormat.EAN_8, ZX.BarcodeFormat.UPC_A, ZX.BarcodeFormat.UPC_E]);
    hints.set(ZX.DecodeHintType.TRY_HARDER, true);
    reader = new ZX.BrowserMultiFormatReader(hints, 300);
    return reader.decodeFromConstraints({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }, video, (res) => {
      if (res && !done) finish(res.getText());
    });
  }).then(() => { status.textContent = 'Barcode in den Rahmen halten'; })
    .catch((e) => {
      status.textContent = 'Kamera nicht verfügbar. Bitte Kamera-Zugriff erlauben oder Nummer eintippen.';
      console.warn(e);
      toast('Kamera nicht verfügbar');
    });
}
