// Holt die neueste Version von GitHub und setzt direkte Download-Links ein.
// Ohne JavaScript oder bei Fehlern führen alle Knöpfe auf die Release-Seite.
(function () {
  var REPO = 'mitkin89/Safran';
  var de = (document.documentElement.lang || 'de').slice(0, 2) === 'de';
  var ua = navigator.userAgent || '', plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var os = /Mac/i.test(plat) || /Mac OS X/.test(ua) ? 'mac' : /Win/i.test(plat) || /Windows/.test(ua) ? 'win' : /Linux|X11/i.test(plat + ua) ? 'linux' : '';
  // Am Handy und Tablet lässt sich die App nicht installieren: dort führt der Knopf nur zum Abschnitt „Download“
  var handy = /Android|iPhone|iPad|iPod/i.test(ua) || (os === 'mac' && navigator.maxTouchPoints > 1);
  if (handy) os = '';
  var LABEL = { mac: 'macOS', win: 'Windows', linux: 'Linux' };
  // Welche Datei gehört zu welchem System (Reihenfolge = Empfehlung)
  var PICK = {
    mac: [[/arm64\.dmg$/i, de ? 'Apple Silicon (M1 oder neuer), .dmg' : 'Apple Silicon (M1 or later), .dmg'], [/intel\.dmg$/i, de ? 'Intel-Mac, .dmg' : 'Intel Mac, .dmg'], [/\.dmg$/i, '.dmg']],
    win: [[/Setup.*\.exe$/i, de ? 'Installationsprogramm (.exe)' : 'Installer (.exe)'], [/\.exe$/i, de ? 'Portable App (.exe)' : 'Portable app (.exe)']],
    linux: [[/amd64\.deb$/i, 'Debian/Ubuntu, Intel/AMD (.deb)'], [/arm64\.deb$/i, 'Debian/Ubuntu, ARM (.deb)'], [/\.rpm$/i, 'Fedora/openSUSE (.rpm)'], [/\.AppImage$/i, 'AppImage']]
  };
  var size = function (b) { return (b / 1048576).toFixed(0) + ' MB'; };
  var main = document.getElementById('dl-main');
  if (main && handy) { main.textContent = de ? 'Für den Computer herunterladen' : 'Download for your computer'; main.href = '#download'; }
  if (main && os) main.textContent = (de ? 'Download für ' : 'Download for ') + LABEL[os];
  fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (rel) {
      var assets = rel.assets || [];
      document.querySelectorAll('[data-version]').forEach(function (el) {
        var d = rel.published_at ? new Date(rel.published_at).toLocaleDateString(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
        el.textContent = (de ? 'Version ' : 'Version ') + String(rel.tag_name || '').replace(/^v/, '') + (d ? ' · ' + d : '');
      });
      ['mac', 'win', 'linux'].forEach(function (k) {
        var ul = document.getElementById('dl-' + k); if (!ul) return;
        var used = {}, items = [];
        PICK[k].forEach(function (p) { assets.forEach(function (a) { if (!used[a.name] && p[0].test(a.name)) { used[a.name] = 1; items.push([a, p[1]]); } }); });
        if (!items.length) return;
        ul.innerHTML = '';
        items.forEach(function (it) {
          var li = document.createElement('li'), a = document.createElement('a');
          a.href = it[0].browser_download_url; a.textContent = it[1];
          li.appendChild(a); li.appendChild(document.createTextNode(' '));
          var s = document.createElement('small'); s.textContent = '· ' + size(it[0].size); li.appendChild(s);
          ul.appendChild(li);
        });
        if (k === os && main) main.href = items[0][0].browser_download_url;
      });
    })
    .catch(function () { /* Links auf die Release-Seite bleiben */ });
})();
