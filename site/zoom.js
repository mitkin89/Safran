// Bilder der Vorstellungsseite antippen, um sie groß zu sehen. Ohne JavaScript öffnet der Link das Bild selbst.
(function () {
  if (!window.HTMLDialogElement) return;
  var de = document.documentElement.lang === 'de', d = document.createElement('dialog'), im = document.createElement('img'), x = document.createElement('button');
  d.className = 'lupe'; x.type = 'button'; x.textContent = de ? 'Schließen' : 'Close'; d.append(im, x); document.body.append(d);
  d.addEventListener('click', function () { d.close(); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.zoom'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); im.src = a.href; im.alt = a.querySelector('img').alt; d.showModal(); d.scrollTo(0, 0);
  });
})();
