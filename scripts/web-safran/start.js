// Ladebalken: läuft als Erstes. Der Anteil richtet sich nach der Größe der Dateien (GR, vom Bauskript), die Restzeit nach dem bisherigen Tempo.
(() => {
'use strict';
const GR = __GR__, t0 = performance.now(), ready = {}; let sum = 0, shown = 0, over = false, failed = false, last = t0, seen = t0;
for (const k in GR) sum += GR[k];
const TXT = { de: ['Safran wird geladen', 'noch etwa {} Sekunden', 'gleich fertig', 'Das Laden dauert ungewöhnlich lange oder ist fehlgeschlagen.', 'Neu laden'], en: ['Loading Safran', 'about {} seconds left', 'almost done', 'Loading is taking unusually long or has failed.', 'Reload'], he: ['Safran נטען', 'עוד כ־{} שניות', 'כמעט מוכן', 'הטעינה נמשכת זמן רב מהרגיל או נכשלה.', 'טעינה מחדש'] };
let lang = 'de'; try { lang = localStorage.getItem('uiLang') || (/^de/i.test(navigator.language) ? 'de' : /^(he|iw)/i.test(navigator.language) ? 'he' : 'en'); } catch { /* ohne Speicher */ } const T = TXT[lang] || TXT.en;
// Sprache im Angebot des Rundgangs gewechselt (tour.js): noch einmal wie beim ersten Besuch beginnen, damit auch Übersetzung, Interlinear und Kommentare passen
try { const s = localStorage; if (s.getItem('sprachwechsel')) for (const k of ['sprachwechsel', 'session', 'interlinPick', 'bookVersions', 'prefVer', 'cmtLang']) s.removeItem(k); } catch { /* ohne Speicher */ }
// Erster Besuch ohne Link: Bereschit 1,1 mit Interlinear in der Sprache der Oberfläche (handy.js springt dorthin). „erstbesuch“ bleibt stehen, bis der Sprung geklappt hat.
try { const s = localStorage; if (location.hash.length < 2 && (!s.getItem('session') || s.getItem('erstbesuch'))) { s.setItem('erstbesuch', '1'); window.__erstbesuch = true; if (!s.getItem('interlinPick')) s.setItem('interlinPick', JSON.stringify([{ de: 'Zunz', he: 'Onkelos' }[lang] || 'JPS1985'])); } } catch { /* ohne Speicher */ }
const done = () => { let n = 0; for (const k in ready) n += GR[k] || 0; return n / sum; }, box = () => document.getElementById('webLaden');
const mark = k => { if (GR[k] && !ready[k]) { ready[k] = 1; last = performance.now(); } };
document.addEventListener('load', e => { const s = e.target; if (s.tagName === 'SCRIPT') mark(s.getAttribute('src')); }, true);
// Skript nicht angekommen (z. B. während eine neue Fassung verteilt wird): am Zwischenspeicher vorbei neu holen und einmal neu laden
const lost = new Set(); let healing = 0;
const heal = u => { lost.add(new URL(u, location.href).href); clearTimeout(healing); healing = setTimeout(async () => { let n = 0; try { n = +sessionStorage.getItem('neuGeholt') || 0; } catch { n = 9; } if (n > 2) return fail(); try { sessionStorage.setItem('neuGeholt', n + 1); } catch { /* ohne Speicher */ } await new Promise(f => setTimeout(f, 1500 * (n + 1))); await Promise.all([...lost].map(x => fetch(x, { cache: 'reload' }).catch(() => {}))); location.reload(); }, 600); };
addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'SCRIPT' && /\/j\//.test(t.src) || t && t.tagName === 'LINK' && t.rel === 'stylesheet') heal(t.src || t.href); }, true);
window.__laden = { fehlt: heal, stufe(s) { if (s === 'fehler') return fail(); mark(s); } };
function fail() { const b = box(); if (!b || over || failed) return; failed = true; b.querySelector('.wlText').textContent = T[3]; b.querySelector('.wlZeit').innerHTML = ''; const n = document.createElement('button'); n.type = 'button'; n.textContent = T[4]; n.onclick = () => location.reload(); b.querySelector('.wlZeit').append(n); }
function tick() {
  if (over) return; const b = box(), now = performance.now();
  if (now - seen > 3000) last += now - seen; seen = now; // Pause, weil Safran im Hintergrund lag: zählt nicht als Stillstand
  if (document.querySelector('#tree .lib-item')) { over = true; try { sessionStorage.removeItem('neuGeholt'); } catch { /* ohne Speicher */ } if (b) { b.querySelector('.wlBalken i').style.width = '100%'; b.classList.add('weg'); setTimeout(() => b.remove(), 450); } return; }
  if (b && !failed) { // nach der Meldung weiter warten: kommt der Rest doch noch, verschwindet sie von selbst
    const p = Math.min(.98, done()); shown = Math.max(shown, shown + (p - shown) * .25); const f = b.querySelector('.wlBalken'); f.firstElementChild.style.width = (shown * 100).toFixed(1) + '%'; f.setAttribute('aria-valuenow', Math.round(shown * 100));
    b.dir = lang === 'he' ? 'rtl' : 'ltr'; b.querySelector('.wlText').textContent = `${T[0]} … ${Math.round(shown * 100)} %`;
    const s = p > .06 ? (now - t0) / 1000 * (1 - p) / p : 0; if (now - t0 > 900) b.querySelector('.wlZeit').textContent = p >= .98 || (p > .06 && s < 1.5) ? T[2] : p > .06 ? T[1].replace('{}', Math.max(2, Math.round(s))) : '';
    if (now - last > 45000) fail();
  }
  setTimeout(tick, 80);
}
tick();
})();
