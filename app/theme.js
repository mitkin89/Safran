// Erscheinungsbild: automatisch (System), hell oder dunkel. Wird vor dem Aufbau der Seite gesetzt, damit nichts aufblitzt.
// Die Wahl steht im Speicher der Seite und zur Sicherheit in einem Cookie: Ist der Speicher voll oder geleert, gilt der Cookie (nur im Browser, reine Einstellung).
(function () {
  const OK = ['auto', 'light', 'dark'], valid = t => OK.includes(t) ? t : '';
  const cookie = () => { try { return valid((/(?:^|; )safranTheme=(\w+)/.exec(document.cookie) || [])[1]); } catch { return ''; } };
  const stored = () => { try { return valid(localStorage.getItem('theme')); } catch { return ''; } };
  let now = '';
  const keep = t => {
    now = t; // gilt in dieser Seite, auch wenn sich nichts speichern lässt
    try { document.cookie = `safranTheme=${t}; path=/; max-age=31536000; SameSite=Lax`; } catch { /* egal */ }
    try { localStorage.setItem('theme', t); } catch { try { localStorage.removeItem('theme'); } catch { /* egal */ } } // voll: keine alte Wahl stehen lassen
  };
  const get = () => now || stored() || cookie() || 'auto';
  const apply = t => { if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
  const first = stored() || cookie(); if (first) keep(first); // bei jedem Öffnen erneuern
  apply(get());
  window.Theme = { get, set(t) { keep(t); apply(t); } };
  window.addEventListener('storage', e => { if (e.key === 'theme') { now = valid(e.newValue) || now; apply(get()); } }); // das zweite Fenster folgt
})();
