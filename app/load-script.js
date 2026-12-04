// Daten-Skripte bei Bedarf nachladen: eine gemeinsame Stelle statt einer Kopie in jedem Modul.
// loadScript('inscr-data.js', () => window.INSCR_DATA) -> Promise; schon geladen (ready() wahr) = sofort erfüllt;
// derselbe Pfad wird nur einmal angefordert; bei einem Fehler wird der Pfad wieder freigegeben (erneuter Versuch möglich).
(function () {
'use strict';
const pending = new Map();
function loadScript(src, ready) {
  if (ready && ready()) return Promise.resolve();
  if (pending.has(src)) return pending.get(src);
  const p = new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = () => ok(); s.onerror = e => { pending.delete(src); fail(e); };
    document.head.appendChild(s);
  });
  pending.set(src, p); return p;
}
window.loadScript = loadScript;
})();
