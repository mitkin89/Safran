// Erscheinungsbild: automatisch (System), hell oder dunkel. Wird vor dem Aufbau der Seite gesetzt, damit nichts aufblitzt.
(function () {
  const get = () => { try { return localStorage.getItem('theme') || 'auto'; } catch { return 'auto'; } };
  const apply = t => { if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
  apply(get());
  window.Theme = { get, set(t) { try { localStorage.setItem('theme', t); } catch { /* egal */ } apply(t); } };
  // Das zweite Fenster (oder ein anderer Browser-Tab) folgt – samt Auswahlfeld, sonst steht dort „Dunkel“, während die Seite hell ist
  const sync = () => { const t = get(), s = document.getElementById('uiTheme'); apply(t); if (s && s.value !== t) s.value = t; };
  window.addEventListener('storage', e => { if (e.key === 'theme' || e.key === null) sync(); });
  window.addEventListener('pageshow', () => setTimeout(sync, 0)); // der Browser stellt nach dem Neuladen manchmal eine alte Auswahl wieder her
})();
