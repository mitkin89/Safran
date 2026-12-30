const { app, BrowserWindow, ipcMain, dialog, shell, net, session, Menu, nativeTheme } = require('electron');
const fs = require('fs/promises');
const path = require('path');
const S = require('./sefaria');
const L = require('./lib');
const OFF = require('./offline');
const LK = require('./links');
const TP = require('./topics');
const DSL = require('./dsl');
const PIL = require('./private-interlinear');
const KennicottExternal = require('./kennicott-external.cjs');
const { confirmTextUpdates } = require('./text-updates');
const { SearchJobs, ownerOf, runSearchWorker, emptyResult } = require('./search-jobs');
const { getOutline } = require('./outline-store');
const outlineDirs = () => [path.join(app.getPath('userData'), 'outlines'), path.join(__dirname, 'outlines')];

const T0 = Date.now(); // Startzeit des Hauptprozesses (für startup.log)
const tMain = [['Hauptprozess gestartet', 0]]; const mkMain = n => tMain.push([n, Date.now() - T0]);
const BASE = 'https://www.sefaria.org';
const CATALOG_URL = 'https://raw.githubusercontent.com/Sefaria/Sefaria-Export/master/books.json';
let toolsWin = null;
let offlineWin = null;
let cancelFlag = false;
let dlCancel = false;
const searchJobs = new SearchJobs();

app.setName('Sefaria');
// Der Datenordner (Bibliothek, Notizen, Einstellungen) bleibt wie bisher, auch wenn die App jetzt „Safran“ heißt
const keepUserData = app.getPath('userData');
app.setName('Safran');
app.setPath('userData', keepUserData);
// A script launch on macOS otherwise bypasses Finder's single-instance behavior.
// A second Chromium process must not open the same localStorage profile.
const { claimSingleInstance, focusWindow } = require('./app-instance');
const primaryInstance = claimSingleInstance(app, () => {
  if (!focusWindow(offlineWin)) openOffline();
});

// ---------- Datei-Dialoge: zuletzt benutzten Ordner merken ----------
// Seit Electron 43 öffnen Dialoge ohne defaultPath immer im Download-Ordner.
// Darum merkt sich Safran pro Dialog-Art (Titel bzw. Dateitypen) den letzten Ordner.
const dialogDirsFile = () => path.join(app.getPath('userData'), 'dialog-dirs.json');
let dialogDirs = null;
const loadDialogDirs = () => {
  if (dialogDirs) return dialogDirs;
  try { dialogDirs = JSON.parse(require('fs').readFileSync(dialogDirsFile(), 'utf8')) || {}; } catch { dialogDirs = {}; }
  return dialogDirs;
};
const dialogKey = (kind, o) => kind + ':' + (o.title || (o.filters || []).map(f => (f.extensions || []).join(',')).join('|') || (o.defaultPath ? path.extname(String(o.defaultPath)) : '') || 'allgemein');
const existsDir = d => { try { return require('fs').statSync(d).isDirectory(); } catch { return false; } };
function withLastDir(kind, orig) {
  return async (win, opts) => {
    if (opts === undefined && win && !(win instanceof BrowserWindow)) { opts = win; win = undefined; }
    const o = { ...(opts || {}) }, key = dialogKey(kind, o), dirs = loadDialogDirs();
    const last = dirs[key] || dirs[kind + ':*'];
    if (last && existsDir(last)) {
      if (!o.defaultPath) o.defaultPath = last;
      else if (!path.isAbsolute(String(o.defaultPath))) o.defaultPath = path.join(last, String(o.defaultPath));
    }
    const r = await (win ? orig(win, o) : orig(o));
    try {
      const picked = kind === 'save' ? r.filePath : (r.filePaths || [])[0];
      if (!r.canceled && picked) {
        const dir = path.dirname(picked); // bei Ordner-Auswahl: der übergeordnete Ordner
        dirs[key] = dir; dirs[kind + ':*'] = dir;
        require('fs').writeFileSync(dialogDirsFile(), JSON.stringify(dirs, null, 1));
      }
    } catch { /* nur eine Bequemlichkeit */ }
    return r;
  };
}
dialog.showOpenDialog = withLastDir('open', dialog.showOpenDialog.bind(dialog));
dialog.showSaveDialog = withLastDir('save', dialog.showSaveDialog.bind(dialog));

const isSefaria = url => {
  try { const h = new URL(url).hostname; return h === 'sefaria.org' || h.endsWith('.sefaria.org'); } catch { return false; }
};
// Freie Editionen altorientalischer Texte (ANET-Reiter: Links aus dem TUAT-Katalog)
const isEdition = require('./anet-external').allowed;
// Ma’agarim (Akademie für die hebräische Sprache): Stellenlinks in der Mischna-Wortkarte
const isMaagarim = url => { try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === 'maagarim.hebrew-academy.org.il'; } catch { return false; } };
// Neue Encyclopaedia Judaica: Links unter den Artikeln der alten (judaica-online.js)
const isEncyclopedia = url => { try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === 'www.encyclopedia.com'; } catch { return false; } };
// Wie ein normaler Browser auftreten: "Electron/x" und App-Name aus dem User-Agent entfernen
const cleanUA = ua => ua.replace(/\s?Electron\/[\d.]+/, '').replace(/\s?(?:sefaria-mac|talmud-de-reader|safran)\/[\d.]+/i, '');

// ---------- Werkzeug-Fenster: Buch herunterladen, Upload-Vorbereitung ----------
function openTools(tab = 'download', title = '') {
  // &t=… sorgt dafür, dass sich der Hash bei jedem Aufruf ändert, damit ein schon offenes Fenster umschaltet
  const hash = `tab=${tab}&title=${encodeURIComponent(title)}&t=${Date.now()}`;
  if (toolsWin && !toolsWin.isDestroyed()) {
    toolsWin.loadFile('index.html', { hash });
    toolsWin.focus();
    return;
  }
  toolsWin = new BrowserWindow({
    width: 1000,
    height: 800,
    title: 'Sefaria – Werkzeuge',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // Preload braucht require() für lib.js / sefaria.js
    },
  });
  toolsWin.webContents.setWindowOpenHandler(({ url }) => {
    if (isSefaria(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  toolsWin.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  toolsWin.webContents.on('will-frame-navigate', e => { if (!e.url.startsWith('file://')) e.preventDefault(); });
  toolsWin.on('closed', () => { toolsWin = null; });
  toolsWin.loadFile('index.html', { hash });
}

// ---------- Offline-Bibliothek ----------
// Hintergrundfarbe des Fensters schon vor dem ersten Bild: wie die Oberfläche (hell/dunkel), damit beim Start nichts weiß aufblitzt
const themeFile = () => path.join(app.getPath('userData'), 'ui-theme.txt');
function winBg() {
  let t = 'auto'; try { t = require('fs').readFileSync(themeFile(), 'utf8').trim(); } catch { /* noch nie gewählt */ }
  const dark = t === 'dark' || (t !== 'light' && nativeTheme.shouldUseDarkColors);
  return dark ? '#1c1c1e' : '#fbfaf7';
}
// Startzeiten: Hauptprozess + Oberfläche (Millisekunden) → startup.log im Benutzerordner
let tRenderStart = 0;
ipcMain.handle('app:startupLog', (_e, marks) => {
  try {
    const lines = [...tMain.map(([n, t]) => `${String(t).padStart(6)} ms  ${n}`), ...(Array.isArray(marks) ? marks : []).map(([n, t]) => `${String(tRenderStart + (+t || 0)).padStart(6)} ms  Oberfläche: ${n}`)];
    require('fs').writeFileSync(path.join(app.getPath('userData'), 'startup.log'), new Date().toISOString() + '\n' + lines.join('\n') + '\n');
  } catch { /* nur Diagnose */ }
  return true;
});
ipcMain.handle('app:setTheme', (_e, t) => { if (['auto', 'light', 'dark'].includes(t)) { try { require('fs').writeFileSync(themeFile(), t); } catch { /* egal */ } } return true; });
// Jüdischer Kalender für den neuen Tab (Wochenabschnitt, Haftara, Daf Yomi Bavli und Jeruschalmi) von hebcal.com.
// Es werden gut 13 Monate auf einmal geladen und in hebcal.json im Benutzerordner gespeichert – so geht es ein Jahr lang auch ohne Internet.
const calFile = () => path.join(app.getPath('userData'), 'hebcal.json');
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
ipcMain.handle('app:calendar', async (_e, want) => {
  const fs = require('fs');
  const now = new Date(), today = ymd(now), plus = n => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  let cache = null;
  try { cache = JSON.parse(fs.readFileSync(calFile(), 'utf8')); } catch { /* noch keiner */ }
  const fresh = cache && Array.isArray(cache.items) && cache.start <= today && cache.end >= plus(8) && cache.fetched >= plus(-30); // monatlich erneuern, solange Internet da ist
  if (!fresh) {
    try {
      const url = `https://www.hebcal.com/hebcal?v=1&cfg=json&s=on&F=on&yyomi=on&i=off&leyning=on&lg=s&start=${today}&end=${plus(400)}`;
      const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 15000);
      const res = await net.fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'Safran' } }); clearTimeout(to);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      const items = (j.items || []).filter(x => ['parashat', 'dafyomi', 'yerushalmi'].includes(x.category))
        .map(x => ({ title: x.title, date: x.date, hdate: x.hdate, category: x.category, hebrew: x.hebrew, link: x.link, torah: x.leyning && x.leyning.torah, haftarah: x.leyning && x.leyning.haftarah }));
      cache = { fetched: today, start: today, end: plus(400), items };
      try { fs.writeFileSync(calFile(), JSON.stringify(cache)); } catch { /* egal */ }
    } catch (err) { if (!cache) return { today, items: [], error: err.message }; }
  }
  // anderes Datum (vor- oder zurückblättern): aus dem Speicher, wenn er die Woche danach abdeckt, sonst diese Wochen einzeln holen
  if (typeof want === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(want) && want !== today) {
    const [y, m, d] = want.split('-').map(Number), w0 = new Date(y, m - 1, d), wp = n => ymd(new Date(w0.getFullYear(), w0.getMonth(), w0.getDate() + n));
    if (cache && cache.items && cache.start <= want && cache.end >= wp(8)) return { today: want, items: cache.items };
    try {
      const url = `https://www.hebcal.com/hebcal?v=1&cfg=json&s=on&F=on&yyomi=on&i=off&leyning=on&lg=s&start=${wp(-1)}&end=${wp(14)}`;
      const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 15000);
      const res = await net.fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'Safran' } }); clearTimeout(to);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      return { today: want, items: (j.items || []).filter(x => ['parashat', 'dafyomi', 'yerushalmi'].includes(x.category))
        .map(x => ({ title: x.title, date: x.date, hdate: x.hdate, category: x.category, hebrew: x.hebrew, link: x.link, torah: x.leyning && x.leyning.torah, haftarah: x.leyning && x.leyning.haftarah })) };
    } catch (err) { return { today: want, items: [], error: err.message }; }
  }
  return { today, items: cache.items };
});

// Fenstersymbol: build/icon.png muss im Paket ausdrücklich mitgeliefert werden (package.json „files“), sonst fehlt es unter Linux
function winIconPath() { const p = path.join(__dirname, 'build', 'icon.png'); try { require('fs').accessSync(p); return p; } catch { return undefined; } }
// Fenstergröße und -position merken (window-state.json im Benutzerordner) und beim nächsten Start wiederherstellen
const winStateFile = () => path.join(app.getPath('userData'), 'window-state.json');
function loadWinState() {
  try {
    const st = JSON.parse(require('fs').readFileSync(winStateFile(), 'utf8'));
    const ok = n => Number.isFinite(n) && Math.abs(n) < 100000;
    if (!ok(st.width) || !ok(st.height) || st.width < 600 || st.height < 400) return null;
    const b = { width: Math.round(st.width), height: Math.round(st.height) };
    if (ok(st.x) && ok(st.y)) { // nur übernehmen, wenn das Fenster noch auf einem vorhandenen Bildschirm liegt (z. B. externer Monitor abgesteckt)
      const { screen } = require('electron');
      const on = screen.getAllDisplays().some(d => { const a = d.workArea; return st.x + 80 > a.x && st.x < a.x + a.width - 80 && st.y + 40 > a.y && st.y < a.y + a.height - 40; });
      if (on) { b.x = Math.round(st.x); b.y = Math.round(st.y); }
    }
    return { b, max: !!st.max, full: !!st.full };
  } catch { return null; }
}
function trackWinState(win) {
  let t = null;
  const save = () => {
    if (!win || win.isDestroyed()) return;
    try {
      const n = win.getNormalBounds ? win.getNormalBounds() : win.getBounds(); // Größe vor dem Maximieren, damit „wieder verkleinern“ stimmt
      require('fs').writeFileSync(winStateFile(), JSON.stringify({ ...n, max: win.isMaximized(), full: win.isFullScreen() }));
    } catch { /* egal */ }
  };
  const later = () => { clearTimeout(t); t = setTimeout(save, 400); };
  for (const ev of ['resize', 'move', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) win.on(ev, later);
  win.on('close', () => { clearTimeout(t); save(); });
}
function openOffline() {
  if (offlineWin && !offlineWin.isDestroyed()) { offlineWin.focus(); return; }
  const ws = loadWinState();
  offlineWin = new BrowserWindow({
    show: false, // erst zeigen, wenn die Oberfläche gezeichnet ist (kein leeres weißes Fenster)
    backgroundColor: winBg(),
    width: 1250,
    height: 860,
    ...(ws ? ws.b : {}),
    icon: winIconPath(), // Fenstersymbol unter Windows/Linux (unter X11 zeigt die Taskleiste dieses Bild)
    minWidth: 900,
    minHeight: 600,
    title: 'Safran',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: true, // das zweite Lesefenster ist ein Rahmen und braucht dasselbe Preload-Skript
      sandbox: false,
    },
  });
  offlineWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  offlineWin.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  offlineWin.webContents.on('will-frame-navigate', e => { if (!e.url.startsWith('file://')) e.preventDefault(); }); // auch das zweite Lesefenster (iframe) bleibt lokal
  offlineWin.on('closed', () => { offlineWin = null; dlCancel = true; searchJobs.cancelAll(); if (warming) { warming.terminate(); warming = null; } });
  offlineWin.webContents.once('did-start-loading', () => { tRenderStart = Date.now() - T0; mkMain('Seite beginnt zu laden'); });
  offlineWin.webContents.once('did-finish-load', () => mkMain('Seite geladen'));
  trackWinState(offlineWin);
  offlineWin.once('ready-to-show', () => {
    mkMain('Fenster sichtbar');
    if (!offlineWin || offlineWin.isDestroyed()) return;
    if (ws && ws.max) offlineWin.maximize(); // maximize() zeigt das Fenster auch – deshalb erst jetzt, wenn die Oberfläche gezeichnet ist
    offlineWin.show();
    if (ws && ws.full) offlineWin.setFullScreen(true);
  });
  setTimeout(() => { if (offlineWin && !offlineWin.isDestroyed() && !offlineWin.isVisible()) offlineWin.show(); }, 4000); // Sicherheitsnetz
  offlineWin.loadFile('library.html');
}

// ---------- Oberflächensprache (die Oberfläche meldet ihre Wahl; wird für Menü und Dialoge gemerkt) ----------
const langFile = () => path.join(app.getPath('userData'), 'ui-lang.txt');
const localeLang = () => { const l = app.getLocale(); return /^de/i.test(l) ? 'de' : /^(he|iw)/i.test(l) ? 'he' : 'en'; };
let UI_LANG = 'de';
try { const l = require('fs').readFileSync(langFile(), 'utf8').trim(); if (l === 'en' || l === 'de' || l === 'he') UI_LANG = l; else UI_LANG = localeLang(); } catch { UI_LANG = localeLang(); }
const M = (de, en) => (UI_LANG === 'de' ? de : en);
// Chromium-Oberfläche (Bestätigungsdialoge „OK / Abbrechen“, Kontextmenüs) in der Sprache der Oberfläche; gilt ab dem nächsten Start
try { if (!app.isReady()) app.commandLine.appendSwitch('lang', UI_LANG === 'he' ? 'he' : UI_LANG === 'en' ? 'en-US' : 'de'); } catch { /* egal */ }
ipcMain.handle('app:setLang', (_e, l) => {
  if (l !== 'de' && l !== 'en' && l !== 'he') return false;
  const changed = l !== UI_LANG; UI_LANG = l;
  try { require('fs').writeFileSync(langFile(), l); } catch { /* egal */ }
  if (changed) buildMenu();
  return true;
});

// ---------- Menü ----------
const IS_MAC = process.platform === 'darwin';
function buildMenu() {
  const template = [
    ...(IS_MAC ? [{ label: 'Safran', submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }]
      : [{ label: M('Datei', 'File'), submenu: [{ label: M('Beenden', 'Quit'), role: 'quit' }] }]),
    { label: M('Bearbeiten', 'Edit'), submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }, { type: 'separator' }, { label: M('Im Text suchen…', 'Find in text…'), accelerator: 'CmdOrCtrl+F', click: (_i, w) => { if (w && !w.isDestroyed()) w.webContents.send('find:open'); } }] },
    { label: M('Ansicht', 'View'), submenu: [{ role: 'reload' }, { role: 'forceReload' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }, { type: 'separator' }, { role: 'toggleDevTools' }] },
    {
      label: M('Werkzeuge', 'Tools'),
      submenu: [
        { label: M('Offline-Bibliothek…', 'Offline library…'), accelerator: 'CmdOrCtrl+Shift+O', click: () => openOffline() },
        { type: 'separator' },
        { label: M('Buch herunterladen…', 'Download book…'), click: () => openTools('download') },
        { label: M('Upload-Vorbereitung (CSV prüfen)…', 'Upload preparation (check CSV)…'), click: () => openTools('check') },
      ],
    },
    {
      label: M('Fenster', 'Window'),
      submenu: [
        { role: 'minimize' }, ...(IS_MAC ? [{ role: 'zoom' }] : []), { type: 'separator' },
        { label: M('Tab schließen', 'Close tab'), accelerator: 'CmdOrCtrl+W', click: (_i, w) => { if (w && !w.isDestroyed()) w.webContents.executeJavaScript('window.__closeCurrentTab ? (window.__closeCurrentTab(), true) : false').then(ok => { if (!ok && !w.isDestroyed()) w.close(); }).catch(() => {}); } },
        { label: M('Geschlossenen Tab wieder öffnen', 'Reopen closed tab'), accelerator: 'CmdOrCtrl+Shift+T', click: (_i, w) => { if (w && !w.isDestroyed()) w.webContents.executeJavaScript('window.__reopenTab && window.__reopenTab()').catch(() => {}); } },
        { label: M('Fenster schließen', 'Close window'), accelerator: 'CmdOrCtrl+Shift+W', role: 'close' },
        ...(IS_MAC ? [{ type: 'separator' }, { role: 'front' }] : []),
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ---------- API-Zugriff für die Werkzeuge ----------
async function request(method, apiPath, body) {
  if (typeof apiPath !== 'string' || !/^\/(?!\/)[^\s\\@]*$/.test(apiPath) || new URL(BASE + apiPath).origin !== BASE) return { ok: false, status: 0, data: null, error: 'Ungültiger Pfad' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    // net.fetch nutzt den Chromium-Netzwerkstack (wie ein normaler Browser: Proxy-Einstellungen, TLS, Cookies)
    const res = await net.fetch(BASE + apiPath, {
      method,
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    let data = null;
    const raw = await res.text();
    try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
    let error = null;
    if (!res.ok) {
      const snippet = !data && raw ? ' – ' + raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) : '';
      error = (data && data.error) || `HTTP ${res.status}${snippet}`;
    }
    return { ok: res.ok, status: res.status, data, error };
  } catch (err) {
    return { ok: false, status: 0, data: null, error: err.name === 'AbortError' ? 'Zeitüberschreitung (30 s)' : `Netzwerkfehler: ${err.message}` };
  } finally {
    clearTimeout(timer);
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const winOf = e => BrowserWindow.fromWebContents(e.sender) || toolsWin || undefined;

// Ohne Sefaria-API: Inhaltsverzeichnis aus dem Export (bzw. dessen Kopie) und Namensvorschläge aus dem Katalog
async function requestOffline(apiPath) {
  if (apiPath === '/api/index') {
    const toc = JSON.parse((await fetchBuffer('https://storage.googleapis.com/sefaria-export/table_of_contents.json')).toString('utf8'));
    return { ok: true, status: 200, data: toc, error: null, offline: true };
  }
  const m = /^\/api\/name\/([^?]+)/.exec(apiPath);
  if (m) {
    const q = decodeURIComponent(m[1]).trim().toLowerCase(), cat = await loadCatalog();
    const titles = [...new Set((cat && cat.catalog.books || []).map(b => b.title).filter(Boolean))];
    const hits = titles.filter(t => t.toLowerCase().startsWith(q)).concat(titles.filter(t => !t.toLowerCase().startsWith(q) && t.toLowerCase().includes(q)));
    return { ok: true, status: 200, data: { completions: hits.slice(0, 10) }, error: null, offline: true };
  }
  return null;
}
ipcMain.handle('api:get', async (_e, p) => {
  const r = await request('GET', p);
  if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 403 && r.status !== 429)) return r; // echte Antwort (auch „nicht gefunden“) bleibt
  try { return (await requestOffline(p)) || r; } catch { return r; }
});
ipcMain.handle('api:post', (_e, p, b) => request('POST', p, b));
ipcMain.handle('open:external', (_e, url) => {
  if (url === 'mailto:safran@talmud.de?subject=Safran') return shell.openExternal(url); // Kontakt im Menü
  if (isSefaria(url) || isEdition(url) || isMaagarim(url) || isEncyclopedia(url)) return shell.openExternal(url);
});
ipcMain.handle('open:kennicott', async (_e, value) => {
  const url = KennicottExternal.approved(value);
  if (!url) return { opened: false };
  await shell.openExternal(url);
  return { opened: true };
});

// Update-Hinweis: neueste veröffentlichte Version auf GitHub abfragen (die App installiert nichts selbst)
ipcMain.handle('app:checkUpdate', async () => {
  try {
    const r = await net.fetch('https://api.github.com/repos/mitkin89/Safran/releases/latest', { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Safran' } });
    if (r.status === 404) return { current: app.getVersion(), latest: '', url: '' }; // noch kein Release veröffentlicht
    if (!r.ok) return { error: 'GitHub antwortet mit ' + r.status };
    const j = await r.json();
    return { current: app.getVersion(), latest: String(j.tag_name || '').replace(/^v/i, ''), url: String(j.html_url || '') };
  } catch (err) { return { error: err.message }; }
});
ipcMain.handle('app:openRelease', (_e, url) => {
  if (/^https:\/\/github\.com\/mitkin89\/(Safran|sefaria-mac)\/releases(\/|$)/.test(String(url))) return shell.openExternal(String(url));
});

ipcMain.handle('file:save', async (e, name, content) => {
  const { canceled, filePath } = await dialog.showSaveDialog(winOf(e), { defaultPath: String(name || 'datei').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_') });
  if (canceled || !filePath) return null;
  await fs.writeFile(filePath, content, 'utf8');
  return filePath;
});

ipcMain.handle('file:open', async (e, kind) => {
  const filters = kind === 'syntax-patterns'
    ? [{ name: 'Safran-Suchmuster (JSON)', extensions: ['json'] }]
    : kind === 'json'
    ? [{ name: 'Notizsicherung (JSON)', extensions: ['json'] }]
    : kind === 'csv'
    ? [{ name: 'CSV / Text', extensions: ['csv', 'tsv', 'txt'] }]
    : [{ name: 'Text / Word', extensions: ['txt', 'md', 'docx'] }];
  const { canceled, filePaths } = await dialog.showOpenDialog(winOf(e), { properties: ['openFile'], filters });
  if (canceled || !filePaths.length) return null;
  const file = filePaths[0];
  let text;
  if (file.toLowerCase().endsWith('.docx')) {
    const mammoth = require('mammoth');
    text = (await mammoth.extractRawText({ path: file })).value;
  } else {
    text = await fs.readFile(file, 'utf8');
  }
  return { path: file, name: path.basename(file), text };
});

async function getLengths(title) {
  const shape = await request('GET', `/api/shape/${S.encRef(title)}`);
  const fromShape = shape.ok ? S.shapeLengths(shape.data) : null;
  if (fromShape) return { lengths: fromShape };
  // Fallback: ganzen Text laden und Kapitel zählen
  const t = await request('GET', `/api/v3/texts/${S.encRef(title)}`);
  const v = t.ok && t.data && t.data.versions && t.data.versions[0];
  if (v && Array.isArray(v.text)) return { lengths: S.chapterLengths(v.text) };
  // Ohne API: zusammengeführte Fassung aus dem Sefaria-Export (bzw. dessen Kopie, siehe fetchBuffer) laden und Kapitel zählen
  try {
    const cat = await loadCatalog();
    const books = (cat && cat.catalog.books || []).filter(b => b.title === title && /\/merged\.json$/.test(b.json_url || ''));
    const pick = books.find(b => b.language === 'Hebrew') || books[0];
    if (pick) {
      const d = JSON.parse((await fetchBuffer(pick.json_url)).toString('utf8'));
      if (Array.isArray(d.text)) return { lengths: S.chapterLengths(d.text) };
    }
  } catch { /* weiter zur Fehlermeldung */ }
  return { error: shape.error || t.error || 'Struktur nicht gefunden' };
}

ipcMain.handle('sefaria:lengths', (_e, title) => getLengths(title));

ipcMain.on('book:cancel', () => { cancelFlag = true; });

ipcMain.handle('book:download', async (e, o) => {
  const ext = o.format;
  const { canceled, filePath } = await dialog.showSaveDialog(winOf(e), { defaultPath: `${o.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, '_')}.${ext}` });
  if (canceled || !filePath) return { canceled: true };
  cancelFlag = false;
  const send = d => e.sender.send('book:progress', d);

  const info = await getLengths(o.title);
  if (info.error) return { error: `Struktur von „${o.title}" nicht ermittelbar: ${info.error}` };
  const total = info.lengths.length;
  const from = Math.max(1, +o.from || 1);
  const to = Math.min(total, +o.to || total);
  const rows = [];
  const warnings = [];

  for (let ch = from; ch <= to; ch++) {
    if (cancelFlag) { send({ done: true, cancelled: true }); return { cancelled: true }; }
    const ref = `${o.title} ${ch}`;
    const r = await request('GET', S.textUrl(ref, o.version));
    const v = r.ok && r.data && r.data.versions && r.data.versions[0];
    if (!v) warnings.push(`Kapitel ${ch}: ${r.error || 'keine Version geliefert'}`);
    else rows.push(...S.segmentsFromText(ref, v.text, o.strip));
    send({ current: ch - from + 1, total: to - from + 1, chapter: ch });
    await sleep(120);
  }

  let content;
  if (ext === 'csv') content = L.toCSV(rows);
  else if (ext === 'json') content = JSON.stringify(rows.map(([ref, text]) => ({ ref, text })), null, 2);
  else content = rows.map(([ref, text]) => `[${ref}] ${text}`).join('\n') + '\n';
  await fs.writeFile(filePath, content, 'utf8');
  send({ done: true });
  return { path: filePath, segments: rows.length, warnings };
});

// ---------- Offline-Bibliothek: Daten und Dateizugriff ----------
// Netzzugriff mit Ausweichquelle: Ist eine Datei des Sefaria-Exports nicht zu laden (Netzfehler, gesperrt, entfernt),
// kommt sie aus der Kopie https://github.com/mitkin89/sefaria-mirror (mirror.js).
const MIR = require('./mirror');
const mirror = new MIR.Mirror((url, range) => fetchDirect(url, 120000, range));
async function fetchBuffer(url, timeoutMs = 120000) {
  try { return await fetchDirect(url, timeoutMs); }
  catch (err) {
    if (!MIR.handles(url)) throw err;
    try { const buf = await mirror.fetch(url); console.warn('Sefaria-Export nicht erreichbar, aus der Kopie geladen:', url); return buf; }
    catch { throw err; }
  }
}

async function fetchDirect(url, timeoutMs = 120000, range = null) {
  const ac = new AbortController();
  let timer = setTimeout(() => ac.abort(), timeoutMs); // hängt die Verbindung, wird nach zwei Minuten abgebrochen (und von fetchWithRetry wiederholt)
  try {
    const headers = range ? { Range: `bytes=${range[0]}-${range[1]}` } : undefined;
    const res = await net.fetch(url, { signal: ac.signal, headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (range && res.status !== 206) throw new Error('Bereichsanfrage nicht unterstützt');
    const buf = Buffer.from(await res.arrayBuffer());
    return buf;
  } catch (err) {
    if (ac.signal.aborted) throw new Error('Zeitüberschreitung beim Laden');
    throw err;
  } finally { clearTimeout(timer); }
}

const configFile = () => path.join(app.getPath('userData'), 'offline-config.json');
const catalogFile = () => path.join(app.getPath('userData'), 'catalog.json');

async function libraryDir() {
  try {
    const c = JSON.parse(await fs.readFile(configFile(), 'utf8'));
    if (c && c.dir) return c.dir;
  } catch { /* Standardordner */ }
  return path.join(app.getPath('userData'), 'library');
}

const readCache = new Map(); // gelesene Dateien für den Kommentar-Bereich
let libraryP = null; // Promise: parallele Aufrufe beim Start teilen sich eine Bibliothek
function getLibrary() {
  if (!libraryP) libraryP = (async () => {
    mkMain('Bibliothek: Laden beginnt');
    const lib = await new OFF.Library(await libraryDir(), fetchBuffer).load();
    if (lib.recovery) await dialog.showMessageBox({
      type: 'warning', title: M('Bibliotheksindex wiederhergestellt', 'Library index recovered'),
      message: M('Der Bibliotheksindex wurde aus seiner letzten gültigen Sicherung wiederhergestellt.', 'The library index was recovered from its last valid backup.'),
      detail: lib.recovery.backup + '\n' + M('Eine vorhandene beschädigte Datei bleibt als .broken-Datei erhalten. Die Textdateien wurden nicht verändert.', 'An existing damaged index is retained as a .broken file. Text files have not been changed.'),
    });
    mkMain('Bibliothek: Index gelesen (' + lib.list().length + ' Texte)');
    let impErr = '';
    try {
      await lib.importBundled(path.join(__dirname, 'bundled'), path.join(app.getPath('userData'), 'private'), candidates => confirmTextUpdates(candidates, options => {
        const parent = BrowserWindow.getFocusedWindow();
        return parent ? dialog.showMessageBox(parent, options) : dialog.showMessageBox(options);
      }, M));
      if (lib.lastImport && lib.lastImport.updateErrors.length) await dialog.showMessageBox({
        type: 'warning', title: M('Textupdate nicht vollständig', 'Text update incomplete'),
        message: M('Einige Textfassungen konnten nicht ersetzt werden.', 'Some text versions could not be replaced.'),
        detail: lib.lastImport.updateErrors.join('\n'),
      });
      mkMain('Bibliothek: mitgelieferte Texte geprüft');
    } catch (err) { impErr = String(err && err.stack || err); /* mitgelieferte Texte sind nur ein Zusatz */ }
    try { require('fs').writeFileSync(path.join(app.getPath('userData'), 'private-import.log'), JSON.stringify({ zeit: new Date().toISOString(), fehler: impErr, ergebnis: lib.lastImport || null, privateInBibliothek: lib.list().filter(e => e.private).length, bibliothek: lib.dir }, null, 1)); } catch { /* Protokoll ist nur eine Hilfe */ }
    setTimeout(() => warmSearchCache(lib), 5000); // Such-Cache im Hintergrund vorbauen
    return lib;
  })().catch(err => { libraryP = null; throw err; });
  return libraryP;
}
const invalidateReads = () => { readCache.clear(); try { knownCmtCache.clear(); } catch { /* noch nicht angelegt */ } }; // gelesene Dateien im Kommentar-Zwischenspeicher verwerfen (nach Änderungen an der Bibliothek)

const privateInterlinear = new PIL.PrivateInterlinear(path.join(app.getPath('userData'), 'private', 'interlinear.json'), getLibrary);
ipcMain.handle('interlinear:read', async () => {
  try { return await privateInterlinear.read(); } catch (err) { return { error: err.message }; }
});
ipcMain.handle('interlinear:import', async e => {
  try {
    const r = await dialog.showOpenDialog(winOf(e), { title: M('Private Interlinear-Zuordnung wählen', 'Choose private interlinear alignment'), properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths.length) return { canceled: true };
    if ((await fs.stat(r.filePaths[0])).size > PIL.MAX_BYTES) throw new Error('Die Interlinear-Datei ist zu groß.');
    const result = await privateInterlinear.import(JSON.parse(await fs.readFile(r.filePaths[0], 'utf8')));
    for (const win of BrowserWindow.getAllWindows()) if (!win.isDestroyed()) win.webContents.send('interlinear:changed');
    return result;
  } catch (err) { return { error: err.message }; }
});

let catCache = null; // { catalog, groups, summary }
async function loadCatalog() {
  if (catCache) return catCache;
  let raw;
  try { raw = await fs.readFile(catalogFile(), 'utf8'); } catch { return null; }
  const catalog = JSON.parse(raw);
  const groups = OFF.buildGroups(catalog);
  catCache = { catalog, groups, summary: OFF.summarize(groups) };
  return catCache;
}

async function offState() {
  const lib = await getLibrary();
  const cat = await loadCatalog();
  return {
    dir: lib.dir,
    stats: lib.stats(),
    catalog: cat ? { generated_at: cat.catalog.generated_at, total: cat.catalog.books.length } : null,
  };
}

ipcMain.handle('off:state', () => offState());

ipcMain.handle('off:catalogFetch', async () => {
  try {
    const buf = await fetchBuffer(CATALOG_URL);
    const parsed = JSON.parse(buf.toString('utf8'));
    if (!parsed || !Array.isArray(parsed.books)) throw new Error('Unerwartetes Katalogformat');
    await fs.mkdir(path.dirname(catalogFile()), { recursive: true });
    await fs.writeFile(catalogFile(), buf);
    catCache = null;
    return await offState();
  } catch (err) {
    return { error: `Katalog konnte nicht geladen werden: ${err.message}` };
  }
});

ipcMain.handle('off:summary', async () => {
  const c = await loadCatalog();
  return c ? c.summary : [];
});

ipcMain.handle('off:plan', async (_e, sel, opts) => {
  const c = await loadCatalog();
  if (!c) return { files: 0, titles: 0, estimateMB: 0 };
  const p = OFF.planEntries(c.groups, sel, opts);
  return { files: p.files, titles: p.titles, estimateMB: p.estimateMB, editions: p.editions };
});

ipcMain.handle('off:download', async (e, sel, opts) => {
  const c = await loadCatalog();
  if (!c) return { error: 'Kein Katalog geladen' };
  const lib = await getLibrary();
  const plan = OFF.planEntries(c.groups, sel, opts);
  dlCancel = false;
  return lib.downloadEntries(plan.entries, {
    concurrency: 4,
    isCancelled: () => dlCancel,
    onProgress: p => { if (!e.sender.isDestroyed()) e.sender.send('off:progress', p); },
  });
});
ipcMain.on('off:cancel', () => { dlCancel = true; });
// Fehlenden Text eines Buchs (nur Hebräisch oder Englisch) auf Wunsch aus dem Sefaria-Export nachladen – immer erst nach Rückfrage
ipcMain.handle('off:downloadWork', async (e, o) => {
  try {
    const title = o && typeof o.title === 'string' ? o.title : '';
    const kind = o && o.kind === 'en' ? 'en' : 'he';
    if (!title) return { error: M('Kein Buch angegeben.', 'No book given.') };
    let c = await loadCatalog();
    const parent = winOf(e);
    const names = { he: M('hebräischen Text', 'Hebrew text'), en: M('englischen Text', 'English text') };
    const options = {
      type: 'question',
      title: M('Von Sefaria laden?', 'Download from Sefaria?'),
      message: M(`Den ${names[kind]} von „${title}“ aus dem Sefaria-Export laden?`, `Download the ${names[kind]} of “${title}” from the Sefaria export?`),
      detail: c ? M('Es werden die Fassungen dieses Buchs geladen, die im Katalog liegen.', 'The versions of this book listed in the catalog will be downloaded.')
        : M('Dazu wird zuerst der Sefaria-Katalog geladen (ca. 22 MB).', 'The Sefaria catalog (about 22 MB) will be downloaded first.'),
      buttons: [M('Abbrechen', 'Cancel'), M('Laden', 'Download')], defaultId: 1, cancelId: 0, noLink: true,
    };
    const { response } = await (parent ? dialog.showMessageBox(parent, options) : dialog.showMessageBox(options));
    if (response !== 1) return { cancelled: true };
    if (!c) {
      const buf = await fetchBuffer(CATALOG_URL);
      const parsed = JSON.parse(buf.toString('utf8'));
      if (!parsed || !Array.isArray(parsed.books)) throw new Error('Unerwartetes Katalogformat');
      await fs.mkdir(path.dirname(catalogFile()), { recursive: true });
      await fs.writeFile(catalogFile(), buf);
      catCache = null;
      c = await loadCatalog();
    }
    const ids = c.groups.filter(g => g.title === title).map(g => g.id);
    if (!ids.length) return { error: M(`„${title}“ steht nicht im Sefaria-Katalog.`, `“${title}” is not in the Sefaria catalog.`) };
    const lib = await getLibrary();
    const plan = OFF.planEntries(c.groups, { ids }, { he: kind === 'he', en: kind === 'en', de: false, allVersions: false });
    if (!plan.entries.length) return { error: M('Im Katalog gibt es dafür keinen Text.', 'The catalog has no such text.') };
    dlCancel = false;
    const res = await lib.downloadEntries(plan.entries, { concurrency: 4, isCancelled: () => dlCancel, onProgress: () => {} });
    return { done: res.done, total: res.total, failed: (res.failed || []).length };
  } catch (err) {
    return { error: String(err.message || err) };
  }
});


ipcMain.handle('off:library', async () => {
  const lib = await getLibrary();
  if (!lib._pruned) { lib._pruned = true; await lib.pruneMissing(); } // fehlende Dateien nur beim Start suchen, nicht bei jedem Aufruf
  return lib.list();
});

ipcMain.handle('off:removeEdition', async (e, rel) => {
  try {
    const lib = await getLibrary();
    const entry = typeof rel === 'string' && lib.index.entries[rel];
    if (!entry || !Object.hasOwn(lib.index.entries, rel)) return { error: M('Ausgabe nicht gefunden.', 'Edition not found.') };
    const t = (de, en, he) => UI_LANG === 'he' ? he : M(de, en);
    const parent = winOf(e);
    const options = {
      type: 'warning',
      title: t('Ausgabe dauerhaft entfernen?', 'Permanently remove this edition?', 'להסיר את המהדורה לצמיתות?'),
      message: t('Diese Ausgabe wirklich dauerhaft aus der lokalen Bibliothek entfernen?', 'Permanently remove this edition from your local library?', 'להסיר את המהדורה הזו לצמיתות מהספרייה המקומית?'),
      detail: entry.title + '\n' + entry.versionTitle,
      buttons: [t('Abbrechen', 'Cancel', 'ביטול'), t('Dauerhaft entfernen', 'Remove permanently', 'הסרה לצמיתות')],
      defaultId: 0, cancelId: 0, noLink: true,
    };
    // dieselbe Ausgabe in den anderen Büchern derselben Sammlung (z. B. JPS in allen Tanach-Büchern); der Standardtext („merged“) gilt je Buch
    const same = entry.versionTitle === 'merged' ? [] : Object.values(lib.index.entries).filter(x => x !== entry && x.versionTitle === entry.versionTitle
      && x.kind === entry.kind && !!x.own === !!entry.own && !!x.bundled === !!entry.bundled && (x.categories || [])[0] === (entry.categories || [])[0]);
    if (same.length) {
      options.message = t(`Diese Ausgabe gibt es noch in ${same.length} weiteren Büchern. Überall entfernen?`, `This edition is also in ${same.length} other books. Remove it everywhere?`, `המהדורה קיימת בעוד ${same.length} ספרים. להסיר מכולם?`);
      options.detail = entry.versionTitle + '\n' + [entry, ...same].map(x => x.title).slice(0, 12).join(', ') + (same.length > 11 ? ' …' : '');
      options.buttons = [t('Abbrechen', 'Cancel', 'ביטול'), t(`In allen ${same.length + 1} Büchern entfernen`, `Remove from all ${same.length + 1} books`, `הסרה מכל ${same.length + 1} הספרים`), t('Nur in diesem Buch', 'Only in this book', 'רק בספר זה')];
      options.defaultId = 1;
    }
    const { response } = await (parent ? dialog.showMessageBox(parent, options) : dialog.showMessageBox(options));
    if (response !== 1 && !(same.length && response === 2)) return { removed: false };
    if (lib !== await getLibrary()) return { error: M('Die Bibliothek wurde gewechselt.', 'The library was changed.') };
    await lib.removeEdition(rel, entry);
    if (same.length && response === 1) for (const x of same) { if (lib.index.entries[x.rel] === x) await lib.removeEdition(x.rel, x).catch(() => {}); }
    invalidateReads();
    const caller = e.senderFrame;
    if (offlineWin && !offlineWin.isDestroyed()) {
      for (const frame of offlineWin.webContents.mainFrame.framesInSubtree) {
        if (frame !== caller && !frame.detached) frame.send('off:editionRemoved');
      }
    }
    return { removed: true };
  } catch (err) { return { error: err.message }; }
});

ipcMain.handle('off:read', async (_e, rel) => (await getLibrary()).read(rel));
const BHSA = require('./bhsa-index');
ipcMain.handle('off:bhsaStatus', async () => {
  try {
    const { aligned, total } = await BHSA.readBundled();
    return { ready: true, aligned, total };
  } catch { return { ready: false }; }
});
ipcMain.handle('off:wordSyntax', async (_e, book, verse, position) => {
  const macula = require('./tanakh-syntax').wordRoles(book, verse, position);
  const index = await BHSA.readBundled().catch(() => null);
  const bhsa = index && BHSA.wordContext(index, book, verse, position);
  return bhsa ? { ...(macula?.signature === bhsa.signature ? macula : {}), signature: bhsa.signature, bhsa } : macula;
});

const cacheDirOf = lib => path.join(lib.dir, '.searchcache');
let warming = null;
function warmSearchCache(lib) {
  if (warming) return;
  try {
    const { Worker } = require('worker_threads');
    const w = new Worker(path.join(__dirname, 'cacheWorker.js'), { workerData: { dir: lib.dir, entries: lib.list().filter(e => e.kind === 'he' || e.kind === 'de' || e.kind === 'en'), cacheDir: cacheDirOf(lib) } });
    warming = w;
    const done = () => { if (warming === w) warming = null; Promise.resolve(w.terminate()).catch(() => {}); };
    w.on('message', done); w.on('error', done); w.on('exit', done);
    w.unref && w.unref();
  } catch { /* ohne Cache geht es auch */ }
}
ipcMain.handle('off:search', async (e, o = {}) => {
  const job = searchJobs.begin(ownerOf(e), o.requestId);
  try {
    const progress = p => {
      if (!searchJobs.current(job) || e.sender.isDestroyed()) return;
      try { if (e.senderFrame) e.senderFrame.send('off:searchProgress', { ...p, requestId: job.requestId }); }
      catch { searchJobs.cancel(job.owner, job.requestId); } // Lesefenster während der Suche geschlossen
    };
    if (o.outline && typeof o.outline === 'object') {
      return await runSearchWorker({ outline: o.outline, dirs: outlineDirs() }, job, progress);
    }
    const pattern = o.syntax != null && Object.hasOwn(o.syntax, 'pattern')
      ? require('./syntax-pattern').clean(o.syntax.pattern) : undefined;
    if (pattern === null) return { ...emptyResult(), error: 'Ungültiges Suchmuster.' };
    const lib = await getLibrary();
    if (job.cancelled) return emptyResult();
    const str = x => String(x == null ? '' : x);
    const bhsa = BHSA.filters(o.syntax);
    const params = {
      concordance: !!o.concordance, concordanceFamily: !!o.concordanceFamily, concordancePreview: !!o.concordancePreview, concordanceLemma: /^\d{1,4}[a-z]?$/.test(str(o.concordanceLemma)) ? str(o.concordanceLemma) : '', concordanceRoot: /^(?:all:)?\d{1,4}[a-z]?$/.test(str(o.concordanceRoot)) ? str(o.concordanceRoot) : '', crossLanguage: !!o.crossLanguage, query: str(o.query), extra: Array.isArray(o.extra) ? o.extra.slice(0, 2).map(str) : [], fuzzy: !!o.fuzzy,
      distance: Number.isFinite(o.distance) ? o.distance : -1, ordered: !!o.ordered, prefix: !!o.prefix, exact: !!o.exact, wlc: !!o.wlc, lemma: !!o.lemma, countAll: !!o.countAll, parse: !!o.parse, partial: !!o.partial, gram: o.gram && typeof o.gram === 'object' ? Object.fromEntries(['pos', 'stem', 'tense', 'person', 'gender', 'number', 'state', 'suffix', 'article'].map(k => [k, String(o.gram[k] == null ? '' : o.gram[k]).slice(0, 3)])) : null,
      syntax: o.syntax == null ? null : pattern ? { pattern } : { verb: str(o.syntax.verb).slice(0, 128), subject: str(o.syntax.subject).slice(0, 256),
        object: str(o.syntax.object).slice(0, 256), referents: o.syntax.referents === true, ...bhsa },
      limit: Math.min(5000, +o.limit || 1000), perFile: Math.min(500, +o.perFile || 25),
    };
    const entries = lib.entriesFor({ kinds: Array.isArray(o.kinds) ? o.kinds : [], category: str(o.category), categories: Array.isArray(o.categories) ? o.categories.map(str) : [], titles: Array.isArray(o.titles) ? o.titles.map(str) : [] });
    try {
      return await runSearchWorker({ dir: lib.dir, entries, params, cacheDir: cacheDirOf(lib) }, job, progress);
    } catch (err) {
      if (err.code !== 'WORKER_UNAVAILABLE') throw err;
      return require('./searchcore').searchFiles({ dir: lib.dir, entries, params, cacheDir: cacheDirOf(lib), onProgress: progress, isCancelled: () => job.cancelled });
    }
  } finally { searchJobs.finish(job); }
});
ipcMain.on('off:cancelSearch', (e, requestId) => { searchJobs.cancel(ownerOf(e), requestId); });


// Eigene Texte: Dateien wählen (mehrere möglich) -> prüfen (Vorschau) -> speichern
const pendingOwn = new Map();
let ownSeq = 0;
async function readOwnParsed(file) {
  const isDocx = file.toLowerCase().endsWith('.docx');
  const content = isDocx ? (await require('mammoth').extractRawText({ path: file })).value : await fs.readFile(file, 'utf8');
  // Word-Dateien wie Textdateien behandeln (Zeile = Vers)
  return OFF.parseOwn(content, isDocx ? 'x.txt' : path.basename(file));
}
async function parseOwnFile(file) {
  const name = path.basename(file);
  try {
    const parsed = await readOwnParsed(file);
    const id = 'o' + (++ownSeq);
    pendingOwn.set(id, { ...parsed, source: file });
    return { id, name, segments: parsed.segments, chapters: parsed.chapters, warnings: parsed.warnings, meta: parsed.meta || {} };
  } catch (err) { return { name, error: err.message }; }
}
const OWN_EXT = ['.txt', '.md', '.docx', '.csv', '.tsv', '.json'];
async function parseOwnFiles(paths) {
  const out = [];
  for (const f of paths) {
    if (!OWN_EXT.some(x => f.toLowerCase().endsWith(x))) { out.push({ name: path.basename(f), error: 'Dateityp wird nicht unterstützt (erlaubt: TXT, MD, DOCX, CSV, TSV, JSON)' }); continue; }
    out.push(await parseOwnFile(f));
  }
  return { files: out };
}
ipcMain.handle('off:ownPick', async e => {
  const { canceled, filePaths } = await dialog.showOpenDialog(winOf(e), {
    title: M('Eigene Texte wählen (mehrere möglich)', 'Choose own texts (several possible)'), properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Text, Word, CSV, JSON', extensions: ['txt', 'md', 'docx', 'csv', 'tsv', 'json'] }],
  });
  if (canceled || !filePaths.length) return null;
  return parseOwnFiles(filePaths); // Dialogpfade sind vertrauenswürdig
});
// Nur Pfade, die der Preload beim echten Ablegen einer Datei gemeldet hat (oder die der Öffnen-Dialog lieferte), dürfen gelesen werden
const ownAllowed = new Set();
ipcMain.on('off:ownDropAllow', (_e, paths) => { for (const f of paths || []) if (typeof f === 'string') ownAllowed.add(f); });
ipcMain.handle('off:ownPaths', (_e, paths) => {
  const ok = (paths || []).filter(f => ownAllowed.delete(f));
  return parseOwnFiles(ok);
});
ipcMain.handle('off:ownClear', () => { pendingOwn.clear(); });

ipcMain.handle('off:ownSave', async (_e, items) => {
  const lib = await getLibrary();
  const entries = [], errors = [], exists = [];
  for (const o of items || []) {
    const p = pendingOwn.get(o.id);
    if (!p) { errors.push(`${o.title || o.id}: Datei nicht mehr geladen`); continue; }
    try {
      entries.push(await lib.addOwn({ ...o, text: p.text, sectionNames: p.sectionNames, source: p.source, replace: !!o.replace }));
      pendingOwn.delete(o.id);
    } catch (err) {
      if (err.code === 'EXISTS') exists.push({ id: o.id, title: o.title, versionTitle: o.versionTitle || 'Eigener Text' }); // Rückfrage in der Oberfläche
      else errors.push(`${o.title || o.id}: ${err.message}`);
    }
  }
  invalidateReads();
  return { entries, errors, exists };
});

// Eigenen Text aus der gemerkten Quelldatei neu einlesen (Titel, Sprache, Version bleiben)
ipcMain.handle('off:ownReload', async (_e, rel) => {
  try {
    const lib = await getLibrary();
    const en = lib.index.entries[rel];
    if (!en || !en.own) return { error: 'Das ist kein eigener Text.' };
    if (!en.source) return { error: 'Zu diesem Text ist die Quelldatei nicht gemerkt – bitte erneut über „Eigener Text…“ einbinden.' };
    let parsed;
    try { parsed = await readOwnParsed(en.source); } catch { return { error: 'Die Quelldatei wurde nicht gefunden: ' + en.source }; }
    const entry = await lib.addOwn({ title: en.title, heTitle: en.heTitle, kind: en.kind, versionTitle: en.versionTitle, categories: en.categories, text: parsed.text, sectionNames: parsed.sectionNames, source: en.source, replace: true });
    invalidateReads();
    return { entry, segments: parsed.segments, warnings: parsed.warnings };
  } catch (err) { return { error: err.message }; }
});

// DSL-Wörterbücher (liegen im Unterordner dict/ der Bibliothek)
let dictsP = null;
const getDicts = () => dictsP || (dictsP = getLibrary().then(async lib => { const d = new DSL.Dictionaries(path.join(lib.dir, 'dict')); try { await d.importBundled(path.join(__dirname, 'bundled')); } catch { /* mitgelieferte Wörterbücher sind nur ein Zusatz */ } return d; }).catch(err => { dictsP = null; throw err; }));
ipcMain.handle('dict:list', async () => { try { return { list: await (await getDicts()).list() }; } catch (err) { return { list: [], error: err.message }; } });
ipcMain.handle('dict:add', async e => {
  const r = await dialog.showOpenDialog(winOf(e), { title: M('DSL-Wörterbuch wählen (mehrere möglich)', 'Choose DSL dictionary (several possible)'), properties: ['openFile', 'multiSelections'], filters: [{ name: 'DSL-Wörterbuch', extensions: ['dsl', 'dz'] }, { name: 'Alle Dateien', extensions: ['*'] }] });
  if (r.canceled) return { cancelled: true };
  const d = await getDicts(), added = [], errors = [];
  for (const f of r.filePaths) {
    try { added.push(await d.add(await fs.readFile(f), f)); } catch (err) { errors.push(`${path.basename(f)}: ${err.message}`); }
  }
  dictsP = null; // Index neu laden
  return { added, errors };
});
ipcMain.handle('dict:order', async (_e, ids) => { try { await (await getDicts()).setOrder((Array.isArray(ids) ? ids : []).map(String).filter(x => /^[0-9a-f]{12}$/.test(x))); return {}; } catch (err) { return { error: err.message }; } });
ipcMain.handle('dict:remove', async (_e, id) => { try { await (await getDicts()).remove(String(id)); return {}; } catch (err) { return { error: err.message }; } });
ipcMain.handle('dict:lookup', async (_e, q, only, full) => { try { return { results: await (await getDicts()).search(String(q || '').slice(0, 100), { only: Array.isArray(only) ? only.filter(x => /^[0-9a-f]{12}$/.test(String(x))).map(String) : (/^[0-9a-f]{12}$/.test(String(only || '')) ? String(only) : ''), full: !!full }) }; } catch (err) { return { results: [], error: err.message }; } });

ipcMain.handle('dict:syriacMentions', async (_e, queries, only) => { try { return { results: await (await getDicts()).syriacMentions((Array.isArray(queries)?queries:[]).slice(0,8).map(q=>String(q).slice(0,100)), { only: Array.isArray(only)?only.map(String).filter(id=>/^[0-9a-f]{12}$/.test(id)):'' }) }; } catch(err) { return {results:[],error:err.message}; } });

ipcMain.handle('dict:heads', async (_e, id) => { try { return { list: /^[0-9a-f]{12}$/.test(String(id || '')) ? await (await getDicts()).headList(String(id)) : [] }; } catch (err) { return { list: [], error: err.message }; } });
ipcMain.handle('dict:cites', async (_e, book, chap, v) => { try { return { list: await (await getDicts()).citesAt(String(book || '').slice(0, 120), String(chap || '').slice(0, 12), +v || 0) }; } catch (err) { return { list: [], error: err.message }; } });
ipcMain.handle('dict:entries', async (_e, id, ks) => { try { if (!/^[0-9a-f]{12}$/.test(String(id || ''))) return { list: [] }; const d = await (await getDicts()).load(String(id)); return { list: (Array.isArray(ks) ? ks.slice(0, 40) : []).map(k => { const h = d.html[+k]; return typeof h === 'string' ? h.slice(0, 60000) : ''; }) }; } catch (err) { return { list: [], error: err.message }; } });
ipcMain.handle('dict:suggest', async (_e, q) => { try { return { list: await (await getDicts()).suggest(String(q || '').slice(0, 60)) }; } catch { return { list: [] }; } });

ipcMain.handle('off:ownExportBundle', async e => {
  const lib = await getLibrary();
  const r = await dialog.showOpenDialog(winOf(e), { title: M('Ordner „bundled“ im Projekt wählen (oder neuen Ordner anlegen)', 'Choose the “bundled” folder in the project (or create a new folder)'), properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return { cancelled: true };
  try { return { count: await lib.exportBundled(r.filePaths[0]), dir: r.filePaths[0] }; } catch (err) { return { error: err.message }; }
});

ipcMain.handle('off:ownRemove', async (_e, rel) => {
  try { await (await getLibrary()).removeOwn(rel); invalidateReads(); return {}; } catch (err) { return { error: err.message }; }
});



// Lesezeichen und Notizen (liegen als notes.json im Bibliotheksordner)
let notesChain = Promise.resolve();
async function notesFile() { return path.join((await getLibrary()).dir, 'notes.json'); }
const NOTE_BAKS = 5;
// Liest die Notizen. Fehlt die Datei, ist die Liste leer. Ist sie unlesbar oder beschädigt, wird die
// neueste brauchbare Sicherung genommen; gibt es keine, wird ein Fehler geworfen (nie stillschweigend „leer“),
// damit ein späteres Speichern die vorhandenen Notizen nicht überschreibt.
async function readNotes() {
  const f = await notesFile();
  const parse = async file => { const j = JSON.parse(await fs.readFile(file, 'utf8')); if (!j || !Array.isArray(j.items)) throw new Error('notes.json hat kein Feld "items"'); return j.items; };
  try { return await parse(f); } catch (e) {
    if (e && e.code === 'ENOENT') return [];
    for (let i = 1; i <= NOTE_BAKS; i++) { try { const items = await parse(`${f}.bak${i}`); items._restored = i; return items; } catch { /* nächste Sicherung */ } }
    const err = new Error('Die Notizdatei ist beschädigt und es gibt keine Sicherung: ' + (e && e.message)); err.corrupt = true; throw err;
  }
}
// Vor dem Schreiben eine Sicherung anlegen (höchstens alle 10 Minuten, die letzten 5 bleiben erhalten)
async function backupNotes(f) {
  try {
    let st; try { st = await fs.stat(f); } catch { return; }
    try { const b = await fs.stat(f + '.bak1'); if (Date.now() - b.mtimeMs < 10 * 60 * 1000) return; } catch { /* noch keine */ }
    JSON.parse(await fs.readFile(f, 'utf8')); // nur gültige Dateien sichern
    for (let i = NOTE_BAKS; i > 1; i--) { try { await fs.rename(`${f}.bak${i - 1}`, `${f}.bak${i}`); } catch { /* Lücke */ } }
    await fs.copyFile(f, f + '.bak1');
  } catch { /* Sicherung ist nur ein Zusatz */ }
}
function writeNotes(fn) {
  // .catch: ein früherer Fehler darf spätere Speichervorgänge nicht dauerhaft blockieren
  const p = notesChain.catch(() => {}).then(async () => {
    const items = await readNotes();
    const restored = items._restored;
    const out = fn(items) || items;
    const f = await notesFile();
    await fs.mkdir(path.dirname(f), { recursive: true });
    if (restored) { try { await fs.copyFile(f, `${f}.broken-${Date.now()}`); } catch { /* war nicht da */ } } else await backupNotes(f);
    await fs.writeFile(f + '.tmp', JSON.stringify({ version: 1, items: out }));
    await OFF.renameRetry(f + '.tmp', f);
    return out;
  });
  notesChain = p;
  return p;
}
ipcMain.handle('notes:list', () => readNotes());
ipcMain.handle('notes:save', (_e, item) => writeNotes(items => {
  const i = items.findIndex(x => x.id === item.id);
  const { keepTs, expectedTs, ...rest } = item;
  if(expectedTs!==undefined&&((i<0&&expectedTs!==0)||(i>=0&&(items[i].ts||0)!==expectedTs)))throw Error('Diese Notiz wurde inzwischen geändert. Dein Entwurf bleibt erhalten.');
  const rec = { ...rest, ts: keepTs && item.ts ? item.ts : Date.now() };
  if (i >= 0) items[i] = rec; else items.push(rec);
  return items;
}));
ipcMain.handle('notes:reorder', (_e, ids) => writeNotes(items => {
  if (!Array.isArray(ids)) return items;
  const pos = new Map(ids.map((id, i) => [id, i]));
  for (const it of items) if (pos.has(it.id)) it.order = pos.get(it.id);
  return items;
}));
// Import einer Sicherung: neue Notizen kommen dazu, vorhandene (gleiche id) werden nur ersetzt, wenn die importierte jünger ist
ipcMain.handle('notes:merge', async (_e, incoming) => {
  if (!Array.isArray(incoming)) throw new Error('Keine Notizliste');
  const stat = { added: 0, updated: 0, same: 0 };
  const items = await writeNotes(items => {
    const byId = new Map(items.map((x, i) => [x.id, i]));
    for (const n of incoming) {
      if (!n || typeof n.id !== 'string' || !n.id || JSON.stringify(n).length > 200000) continue;
      const i = byId.get(n.id);
      if (i === undefined) { items.push(n); byId.set(n.id, items.length - 1); stat.added++; }
      else if ((n.ts || 0) > (items[i].ts || 0)) { items[i] = n; stat.updated++; }
      else stat.same++;
    }
    return items;
  });
  return { items, stat };
});
ipcMain.handle('notes:delete', (_e, id) => writeNotes(items => items.filter(x => x.id !== id)));

require('./research-ipc').register({
  ipcMain, getLibrary, readLegacyNotes: readNotes,
  privateInterlinearRead: () => privateInterlinear.read(),
  commentaryLinks: async (book, chap) => {
    let rows = await (await getLinks()).forSection(book, chap);
    rows = await fillCommentaryGaps(book, chap, rows);
    return rows.concat(await ownCommentaryLinks(book, chap));
  },
  saveLegacyNote: (id, patch, expectedTs) => writeNotes(items => {
    const i = items.findIndex(n => n.id === id);
    if (i < 0 || (items[i].ts || 0) !== expectedTs) throw Error('Notiz inzwischen geändert. Bitte neu laden.');
    items[i] = { ...items[i], ...patch, ts: Date.now() }; return items;
  }),
  dialog, BrowserWindow, winOf, tempDir: () => app.getPath('temp'),
  broadcast: () => { for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('research:changed'); },
});

// Verknüpfungen (Links zwischen Texten)
let linkStore = null, linkCancel = false;
async function getLinks() {
  const lib = await getLibrary();
  if (!linkStore || linkStore.dir !== path.join(lib.dir, 'links')) linkStore = new LK.LinkStore(lib.dir, fetchBuffer);
  return linkStore;
}
ipcMain.handle('links:search', async (_e, o) => {
  try {
    const q = { source: String(o && o.source || '').slice(0, 200), target: String(o && o.target || '').slice(0, 200) };
    // rechte Spalte: angekreuzte Bücher schränken die Ziele ein („verlinkt auf“)
    const tgtList = Array.isArray(o && o.targets) ? o.targets.slice(0, 3000).map(x => String(x).slice(0, 200)).filter(Boolean) : [];
    const tgtSet = new Set(tgtList.map(x => x.toLowerCase()));
    const okT = ref => !tgtSet.size || tgtSet.has(LK.splitRef(ref).book.toLowerCase());
    const store = await getLinks(), links = { rows: [], total: 0, byBook: [] }, by = new Map();
    const take = r => { for (const row of r.rows) { if (!okT(row.other)) continue; links.total++; if (links.rows.length < 2000) links.rows.push(row); const b = LK.splitRef(q.source.trim() ? row.other : row.ref).book; by.set(b, (by.get(b) || 0) + 1); } };
    if (q.source.trim() || q.target.trim()) {
      let r = { rows: [] }; try { r = await store.search({ source: q.source, target: q.target, limit: 100000 }); } catch { /* Quelle ist kein Buch (z. B. ein Wörterbuch) */ }
      take(r);
    } else { // nur Häkchen: alle Stellen, die auf die angekreuzten Bücher verweisen
      for (const book of tgtList.slice(0, 300)) { if (links.rows.length >= 2000) break; try { take(await store.search({ source: '', target: book, limit: 500 })); } catch { /* Buch ohne Verknüpfungen */ } }
    }
    links.byBook = [...by].sort((a, b) => b[1] - a[1]).slice(0, 40);
    const out = { links, dict: { rows: [], total: 0 } };
    // Wörterbücher: Quelle als Wörterbuchname (oder ohne Quelle alle), Ziel als Buch/Kapitel/Vers bzw. angekreuzte Bücher
    {
      const sp = LK.splitRef(q.target), tp = q.target ? LK.parseTail(sp.tail) : null;
      try {
        const D = await getDicts();
        const books = q.target ? [sp.book] : (tgtList.length ? tgtList.slice(0, 300) : ['']);
        for (const book of books) {
          if (!book && !q.source.trim()) break; // weder Quelle noch Ziel: keine Wörterbuchliste
          const r = await D.citesList({ book, chap: tp ? tp.chap : '', verse: tp ? tp.v1 : 0, dict: q.source, limit: 500 });
          out.dict.total += r.total; for (const row of r.rows) if (out.dict.rows.length < 500) out.dict.rows.push(row);
          if (out.dict.rows.length >= 500) break;
        }
      } catch { /* keine Wörterbücher */ }
    }
    return out;
  } catch (err) { return { error: String(err.message || err) }; }
});
ipcMain.handle('links:status', async () => (await getLinks()).status());
ipcMain.handle('links:build', async e => {
  linkCancel = false;
  const st = await getLinks();
  try {
    return await st.build({
      isCancelled: () => linkCancel,
      onProgress: p => { if (!e.sender.isDestroyed()) e.sender.send('links:progress', p); },
    });
  } catch (err) { return { error: err.message }; }
});
ipcMain.on('links:cancel', () => { linkCancel = true; });
// Themen (Sefaria Topics)
let topicStore = null, topicCancel = false;
async function getTopics() {
  const lib = await getLibrary();
  if (!topicStore || topicStore.dir !== path.join(lib.dir, 'topics')) topicStore = new TP.TopicStore(lib.dir, fetchBuffer);
  return topicStore;
}
// Eigene Gliederungen (Inhaltsübersichten) je Buch: outlines/<Buch>.json im Projekt oder im Benutzerordner
ipcMain.handle('outline:get', (_e, book) => getOutline(outlineDirs(), book));
// Audio: eigener Ordner mit Versdateien „Genesis_001_001.mp3“ (Buch_Kapitel_Vers)
const audioFile = () => path.join(app.getPath('userData'), 'audio-dir.txt');
async function audioIndex() {
  if (process.env.SAFRAN_AUDIO) { // Safran im Browser: Kapiteldateien liegen beim Server (functions/safran/audio), die Versmarken in einer Datei; ohne Aufnahme bleibt alles leer
    const none = { dir: '', std: '', files: [], chapters: [], books: [], markers: [] };
    try {
      const r = await fetch(process.env.SAFRAN_AUDIO + 'index.json'); if (!r.ok) return none; const chapters = await r.json(); if (!Array.isArray(chapters) || !chapters.length) return none;
      const all = JSON.parse(await fs.readFile(path.join(__dirname, 'audio-marken.json'), 'utf8')), markers = [];
      for (const n of chapters) for (const [v, ms] of all[n] || []) markers.push([n, '', 0, v, ms]);
      return { ...none, dir: process.env.SAFRAN_AUDIO, chapters, markers };
    } catch { return none; }
  }
  const std = path.join(app.getPath('userData'), 'audio'); // fester Ordner: hierhin lädt der Download, hier liegen auch eigene Dateien
  let dir = ''; try { dir = (await fs.readFile(audioFile(), 'utf8')).trim(); } catch { /* noch keiner gewählt (frühere Versionen: eigener Ordner) */ }
  if (!dir) { try { if ((await fs.readdir(std)).length) dir = std; } catch { /* Ordner gibt es noch nicht */ } }
  if (!dir) return { dir: '', std, files: [], chapters: [], books: [], markers: [] };
  try {
    // Ordner und eine Ebene darunter: Versdateien „Buch_001_002.mp3“, Kapiteldateien „1_Samuel_01.mp3“, Markerlisten *.csv (datei,buch,kapitel,vers,start_ms,dauer_ms)
    const AUD = /\.(mp3|m4a|wav|ogg|aac)$/i, VERSE = /^.+_\d{3}_\d{3}\.[a-z0-9]+$/i, CHAP = /^.+_\d{1,3}\.[a-z0-9]+$/i;
    const files = [], chapters = [], books = [], csv = [];
    const walk = async (rel, depth) => {
      let ents = []; try { ents = await fs.readdir(path.join(dir, rel), { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        if (e.name.startsWith('.')) continue;
        const r = rel ? rel + '/' + e.name : e.name;
        if (e.isDirectory()) { if (depth < 1 && !/^(node_modules|__MACOSX)$/.test(e.name)) await walk(r, depth + 1); continue; }
        if (AUD.test(e.name)) { if (VERSE.test(e.name)) files.push(r); else if (CHAP.test(e.name)) chapters.push(r); else books.push(r); }
        else if (/\.csv$/i.test(e.name)) csv.push(r);
      }
    };
    await walk('', 0);
    const markers = [];
    let csvPaths = csv.map(c => path.join(dir, c));
    if (!csvPaths.length) { // keine eigene Markerliste: die mitgelieferten Versmarken (audio-markers/) für die Schmueloff-Kapiteldateien
      try { csvPaths = (await fs.readdir(path.join(__dirname, 'audio-markers'))).filter(n => /\.csv$/i.test(n)).map(n => path.join(__dirname, 'audio-markers', n)); } catch { /* keine vorhanden */ }
    }
    if (chapters.length || books.length) for (const c of csvPaths) {
      let txt = ''; try { txt = await fs.readFile(c, 'utf8'); } catch { continue; }
      const lines = txt.replace(/^\uFEFF/, '').split(/\r?\n/); const h = (lines[0] || '').split(',').map(x => x.trim().toLowerCase());
      const ix = k => h.indexOf(k); const [iD, iB, iK, iV, iS] = ['datei', 'buch', 'kapitel', 'vers', 'start_ms'].map(ix);
      if (iV < 0 || iS < 0 || (iD < 0 && (iB < 0 || iK < 0))) continue; // ohne „datei“: ein Marker pro Vers für eine Datei mit dem ganzen Buch (buch,kapitel,vers,start_ms)
      for (let i = 1; i < lines.length; i++) { const p = lines[i].split(','); if (p.length < h.length - 1) continue; const v = +p[iV], st = +p[iS]; if (Number.isFinite(v) && Number.isFinite(st)) markers.push([iD >= 0 ? p[iD].trim().split('/').pop() : '', iB >= 0 ? p[iB].trim() : '', iK >= 0 ? +p[iK] : 0, v, st]); }
    }
    return { dir, std, files, chapters, books, markers };
  } catch { return { dir, std, files: [], chapters: [], markers: [], error: true }; }
}
ipcMain.handle('audio:index', () => audioIndex());
ipcMain.handle('audio:pick', async e => {
  const r = await dialog.showOpenDialog(winOf(e), { title: M('Ordner mit den Audiodateien wählen', 'Choose the folder with the audio files'), properties: ['openDirectory'] });
  if (!r.canceled && r.filePaths[0]) await fs.writeFile(audioFile(), r.filePaths[0]);
  return audioIndex();
});
// Audio aus dem GitHub-Release „audio“ laden (Zip pro Buch), in <Benutzerordner>/audio entpacken
const AUD = require('./audiodl');
let audioCancel = false;
ipcMain.handle('audio:list', async () => { try { return await AUD.listAssets((u, o) => net.fetch(u, o)); } catch (err) { return { items: [], error: err.message }; } });
ipcMain.handle('audio:get', async (e, items) => {
  audioCancel = false;
  const dir = path.join(app.getPath('userData'), 'audio');
  const list = (Array.isArray(items) ? items : []).filter(i => i && /^Audio_.+\.zip$/i.test(i.name) && /^https:\/\/(github\.com|objects\.githubusercontent\.com)\//.test(String(i.url)));
  try {
    const { files: n, failed } = await AUD.fetchBooks({ fetchFn: (u, o) => net.fetch(u, o), items: list, dir, isCancelled: () => audioCancel, onProgress: p => { if (!e.sender.isDestroyed()) e.sender.send('audio:progress', p); } });
    await fs.writeFile(audioFile(), dir); // auch bei teilweisem Erfolg: schon geladene Bücher sind sofort nutzbar
    const r = { ...(await audioIndex()), downloaded: n };
    if (failed.length) r.error = failed.map(f => f.book + ': ' + f.error).join('; ');
    return r;
  } catch (err) {
    try { if ((await fs.readdir(dir)).some(f => /\.(mp3|m4a|wav|ogg|aac)$/i.test(f))) await fs.writeFile(audioFile(), dir); } catch { /* kein Ordner */ }
    return { ...(await audioIndex()), error: err.message };
  }
});
ipcMain.handle('audio:stop', () => { audioCancel = true; });
ipcMain.handle('audio:clear', async () => { try { await fs.unlink(audioFile()); } catch { /* egal */ } return audioIndex(); });
ipcMain.handle('topics:status', async () => (await getTopics()).status());
ipcMain.handle('topics:build', async e => {
  topicCancel = false;
  const st = await getTopics();
  try {
    return await st.build({
      isCancelled: () => topicCancel,
      onProgress: p => { if (!e.sender.isDestroyed()) e.sender.send('topics:progress', p); },
    });
  } catch (err) { return { error: err.message }; }
});
ipcMain.on('topics:cancel', () => { topicCancel = true; });
ipcMain.handle('topics:list', async () => { try { return await (await getTopics()).list(); } catch { return []; } });
ipcMain.handle('topics:find', async (_e, q, opts) => { try { return await (await getTopics()).find(String(q || '').slice(0, 120), { max: Math.min(20, +opts?.max || 6), whole: !!opts?.whole }); } catch { return []; } });
ipcMain.handle('topics:get', async (_e, slug) => { try { return await (await getTopics()).topic(String(slug || '').slice(0, 200)); } catch { return null; } });
ipcMain.handle('topics:section', async (_e, book, chap, verse) => { try { return await (await getTopics()).forSection(String(book || ''), String(chap || ''), verse ? +verse : 0); } catch { return []; } });
// Eigene Kommentare: ein eigener Text mit dem Titel „<Name> on <Buch>“ (Sefaria-Schreibweise) erscheint in der Kommentarleiste von <Buch>,
// ohne dass es dafür Verknüpfungen bei Sefaria geben muss. Jeder nicht leere Vers des Kommentars wird zum Vers des Buches verknüpft.
// Tosefta Kifshutah folgt der Zählung der Lieberman-Ausgabe: Basistext ist „Tosefta X (Lieberman)“, wo es diese Ausgabe in der Bibliothek gibt, sonst „Tosefta X“
function kifBase(titles, tractate) { return titles.has(`Tosefta ${tractate} (Lieberman)`) ? `Tosefta ${tractate} (Lieberman)` : `Tosefta ${tractate}`; }
async function ownCommentaryLinks(book, chap) {
  const lib = await getLibrary();
  const titles = new Set(lib.list().map(x => x.title));
  const seen = new Set(), out = [];
  for (const e of lib.list()) {
    // Sefarias Tosefta-Kommentar „Tosefta Kifshutah on Shabbat“ gehört zu „Tosefta Shabbat“ (Sefaria verknüpft ihn nur mit anderen Texten, nicht mit der Tosefta selbst); Kapitel und Halacha stimmen überein
    const kif = /^Tosefta Kifshutah on (.+)$/.exec(e.title);
    if (!e.own && !(kif && kifBase(titles, kif[1]) === book)) continue;
    const m = /^(.+?) on (.+)$/.exec(e.title);
    if (!m || (m[2] !== book && !(kif && kifBase(titles, kif[1]) === book)) || seen.has(e.title)) continue;
    seen.add(e.title);
    let d = readCache.get(e.rel);
    if (!d) { try { d = await lib.read(e.rel); } catch { continue; } readCache.set(e.rel, d); if (readCache.size > 12) readCache.delete(readCache.keys().next().value); }
    const arr = d && (Array.isArray(d.text) ? d.text : (d.text && Array.isArray(d.text['']) ? d.text[''] : null)); // Werk mit Einleitung o. ä.: die Kapitel stehen im Standardteil
    if (!arr) continue;
    const talmud = d.sectionNames && d.sectionNames[0] === 'Daf';
    const c = String(chap).toLowerCase();
    const idx = /[ab]$/.test(c) ? (parseInt(c, 10) - 1) * 2 + (c.endsWith('a') ? 0 : 1) : (talmud ? (parseInt(c, 10) - 1) * 2 : parseInt(c, 10) - 1);
    const node = arr[idx];
    if (!Array.isArray(node)) continue;
    node.forEach((v, j) => {
      const filled = Array.isArray(v) ? v.some(x => String(x || '').trim()) : String(v || '').trim();
      if (filled) out.push({ v1: j + 1, v2: j + 1, other: `${e.title} ${chap}:${j + 1}`, type: 'commentary', cat: 'Commentary' });
    });
  }
  return out;
}
// Lücken in den Sefaria-Verknüpfungen schließen: Sefaria verknüpft manche Kommentare falsch (Zeiger auf einen leeren Eintrag, z. B. Abarbanel zu Jer 31:2 → 31:1:1)
// oder gar nicht (Minchat Shai zu Jer 31:2). Schutzmaßnahmen: nur Kommentatoren, die Sefaria in diesem Buch schon als Kommentar verknüpft hat, nur „<Name> on <dasselbe Buch>“,
// nur Verse mit echtem Text, und was Sefaria richtig verknüpft hat, bleibt unverändert.
const knownCmtCache = new Map(); // Buch -> Menge der Kommentartitel
async function knownCommentators(book) {
  if (knownCmtCache.has(book)) return knownCmtCache.get(book);
  const map = await (await getLinks()).load(book), s = new Set();
  for (const rows of map.values()) for (const r of rows) if (r[3] === 'commentary') s.add(LK.splitRef(r[2]).book);
  knownCmtCache.set(book, s); if (knownCmtCache.size > 8) knownCmtCache.delete(knownCmtCache.keys().next().value);
  return s;
}
async function fillCommentaryGaps(book, chap, base) {
  if (!/^\d+$/.test(String(chap))) return base;
  const known = await knownCommentators(book);
  if (!known.size) return base;
  const lib = await getLibrary(), list = lib.list();
  let out = base.slice(); const add = [];
  for (const title of known) {
    const m = /^(.+?) on (.+)$/.exec(title);
    if (!m || m[2] !== book) continue;
    const cands = list.filter(x => x.title === title);
    if (!cands.length) continue;
    let d = null;
    for (const c of cands.sort((a, b) => (a.kind === 'he' ? 0 : 1) - (b.kind === 'he' ? 0 : 1))) { // lokaler Text des Kommentars (hebräische Fassung zuerst)
      let x = readCache.get(c.rel);
      if (!x) { try { x = await lib.read(c.rel); } catch { continue; } readCache.set(c.rel, x); if (readCache.size > 24) readCache.delete(readCache.keys().next().value); }
      const arr = x && (Array.isArray(x.text) ? x.text : (x.text && Array.isArray(x.text['']) ? x.text[''] : null));
      if (arr && Array.isArray(arr[parseInt(chap, 10) - 1])) { d = { data: x, node: arr[parseInt(chap, 10) - 1] }; break; }
    }
    if (!d) continue;
    const filled = j => { const v = d.node[j]; return Array.isArray(v) ? v.some(y => String(y || '').trim()) : String(v || '').trim() !== ''; };
    // Sefaria-Verknüpfungen dieses Kommentars, deren Ziel leer ist, sind Fehlverweise: entfernen
    out = out.filter(l => {
      if (l.type !== 'commentary' || LK.splitRef(l.other).book !== title) return true;
      const sp = LK.splitRef(l.other); const t = LK.resolveText(d.data, sp.tail);
      return !!t;
    });
    const covered = new Set();
    for (const l of out) if (l.type === 'commentary' && LK.splitRef(l.other).book === title) for (let v = l.v1; v <= Math.min(l.v2, d.node.length); v++) covered.add(v);
    for (let j = 0; j < d.node.length; j++) if (filled(j) && !covered.has(j + 1)) add.push({ v1: j + 1, v2: j + 1, other: `${title} ${chap}:${j + 1}`, type: 'commentary', cat: 'Commentary' });
  }
  return out.concat(add);
}
// Gegenrichtung: beim Lesen von „Tosefta Kifshutah on X“ führt jede Halacha zu „Tosefta X“ (gleiche Kapitel- und Halachazählung)
async function kifshutahToTosefta(book, chap) {
  const m = /^Tosefta Kifshutah on (.+)$/.exec(book);
  if (!m || !/^\d+$/.test(String(chap))) return [];
  const lib = await getLibrary();
  const titles = new Set(lib.list().map(x => x.title));
  const target = kifBase(titles, m[1]);
  if (!titles.has(target)) return [];
  const out = [];
  for (const e of lib.list().filter(x => x.title === book)) {
    let d = readCache.get(e.rel);
    if (!d) { try { d = await lib.read(e.rel); } catch { continue; } readCache.set(e.rel, d); if (readCache.size > 12) readCache.delete(readCache.keys().next().value); }
    const arr = d && (Array.isArray(d.text) ? d.text : (d.text && Array.isArray(d.text['']) ? d.text[''] : null));
    const node = arr && arr[parseInt(chap, 10) - 1];
    if (!Array.isArray(node)) continue;
    node.forEach((v, j) => {
      if (Array.isArray(v) ? v.some(x => String(x || '').trim()) : String(v || '').trim()) out.push({ v1: j + 1, v2: j + 1, other: `${target} ${chap}:${j + 1}`, type: 'reference', cat: 'Tosefta' });
    });
    if (out.length) break;
  }
  return out;
}
ipcMain.handle('links:section', async (_e, book, chap) => {
  let base = await (await getLinks()).forSection(book, chap);
  try { base = await fillCommentaryGaps(book, chap, base); } catch { /* Ergänzung ist nur ein Zusatz */ }
  try { base = base.concat(await ownCommentaryLinks(book, chap)); } catch { /* Zusatz */ }
  try { base = base.concat(await kifshutahToTosefta(book, chap)); } catch { /* Zusatz */ }
  return base;
});
// Mischna ↔ Talmud: mitgelieferte Zuordnung (aus Sefarias „mishnah in talmud“), für den Sprung an der Mischna bzw. im Daf – auch ohne heruntergeladene Verknüpfungen
let mishTalP = null;
// Zähltraditionen der mitgelieferten Fassungen (bundled/versification.json; Umrechnung: versemap.js)
let versCfgP = null;
ipcMain.handle('links:versification', () => versCfgP || (versCfgP = fs.readFile(path.join(__dirname, 'bundled', 'versification.json'), 'utf8').then(t => JSON.parse(t)).catch(() => ({ rules: [] }))));
ipcMain.handle('links:mishnahTalmud', () => mishTalP || (mishTalP = fs.readFile(path.join(__dirname, 'bundled', 'mishnah_talmud.json'), 'utf8').then(t => JSON.parse(t)).catch(() => ({}))));
// Texte mehrerer Stellen auf einmal holen (Kommentar-Bereich): jede Datei wird nur einmal gelesen
// Hebräisch: Westminster vor vokalisierter Ausgabe vor anderen; Sefarias zusammengeführte Fassung zuletzt
const heRank = t => (/westminster/i.test(t) ? 0 : /vocalized|vokalisiert/i.test(t) ? 1 : t === 'merged' ? 9 : 2);
ipcMain.handle('links:texts', async (_e, refs, prefer, strict) => {
  const lib = await getLibrary();
  const list = lib.list();
  const order = strict ? [prefer] : [prefer, 'en', 'de', 'he', 'other'].filter((k, i, a) => k && a.indexOf(k) === i);
  const rank = e => { const r = order.indexOf(e.kind); return (r < 0 ? 9 : r) * 10 + (e.kind === 'he' ? heRank(e.versionTitle) : (e.versionTitle === 'merged' ? 0 : 1)); };
  const byBook = new Map();
  for (const ref of refs) {
    const { book, tail } = LK.splitRef(ref);
    if (!byBook.has(book)) byBook.set(book, []);
    byBook.get(book).push({ ref, tail });
  }
  const out = {};
  for (const [book, items] of byBook) {
    let [baseTitle, nodeName] = String(book).split(/, (.+)/); // „Rav Hirsch on Torah, Genesis“ = Buch + Teilbereich
    let cand = list.filter(x => x.title === baseTitle && (!strict || x.kind === prefer)).sort((a, b) => rank(a) - rank(b));
    if (!cand.length && nodeName) { // der ganze Titel kann selbst ein Komma enthalten („Hildesheimer on Mishneh Torah, Sanctification of the New Month“)
      const whole = list.filter(x => x.title === book && (!strict || x.kind === prefer)).sort((a, b) => rank(a) - rank(b));
      if (whole.length) { cand = whole; baseTitle = book; nodeName = undefined; }
    }
    if (!cand.length) { items.forEach(i => { out[i.ref] = { missing: true }; }); continue; }
    const load = async c => {
      let d = readCache.get(c.rel);
      if (!d) {
        try { d = await lib.read(c.rel); } catch { return null; }
        readCache.set(c.rel, d);
        if (readCache.size > 12) readCache.delete(readCache.keys().next().value);
      }
      return d;
    };
    for (const i of items) {
      let found = null;
      for (const c of cand) { // alle Fassungen der Sprache durchprobieren, bis der Vers gefunden ist
        const d = await load(c);
        if (!d) continue;
        let dd = d;
        if (nodeName) { const sub = d.text && !Array.isArray(d.text) ? d.text[nodeName] : null; dd = sub ? { ...d, text: sub, sectionNames: [] } : null; }
        const t = dd ? LK.resolveText(dd, i.tail) : null;
        if (t) { found = { items: t, kind: c.kind, versionTitle: c.versionTitle, rel: c.rel }; break; }
      }
      out[i.ref] = found || { nopreview: true };
    }
  }
  return out;
});

// pick (Wortkarte): { vt: Muster des Versionstitels, rtl } – statt der zweiten Sprache die dort gewählte Fassung (Zunz, Hirsch, Septuaginta, Targum …);
// hat das Buch sie nicht oder fehlt der Vers darin, bleibt es bei der üblichen Auswahl
// pref (Anzeige-Einstellungen der Vorschau): { he: Versionstitel | '' (Standard: Westminster), de: Versionstitel | '' (= Zunz, Standard) | '*' (erste vorhandene, wie früher),
//   x: zusätzliche dritte Fassung – Versionstitel oder '@en'/'@de'/'@he'/'@other' (beste vorhandene dieser Sprache); '' = keine }
ipcMain.handle('links:preview', async (_e, ref, langs, pick, pref) => {
  const { book, tail } = LK.splitRef(ref);
  const lib = await getLibrary();
  const cand = lib.list().filter(x => x.title === book);
  if (!cand.length) return { missing: true };
  const merged = x => (x.kind === 'he' ? heRank(x.versionTitle) : (x.versionTitle === 'merged' ? 0 : 1));
  // mehrere Sprachen: [hebräisch, zweite Sprache]; fehlt die zweite, nimmt die Vorschau eine andere vorhandene (en/de)
  if (Array.isArray(langs) && langs.length) {
    const parts = [];
    const pDe = pref && typeof pref.de === 'string' ? pref.de : '';
    const pHe = pref && typeof pref.he === 'string' ? pref.he : '', pX = pref && typeof pref.x === 'string' ? pref.x : '';
    const prefRank = x => x.kind === 'he' ? (pHe && x.versionTitle === pHe ? 0 : 1)
      : x.kind !== 'de' || pDe === '*' ? 1 : (pDe ? x.versionTitle === pDe : /Zunz/.test(String(x.versionTitle || ''))) ? 0 : 1;
    // dritte Fassung (Einstellung „Vorschau – zusätzliche Fassung“): unten angehängt, wenn das Buch sie hat und sie nicht schon gezeigt wird
    const addExtra = async () => {
      if (!pX) return;
      const want = pX.startsWith('@') ? cand.filter(x => x.kind === pX.slice(1)).sort((a, b) => (prefRank(a) - prefRank(b)) || (merged(a) - merged(b))) : cand.filter(x => x.versionTitle === pX);
      for (const c of want) {
        if (parts.some(p => p.versionTitle === c.versionTitle)) { if (pX.startsWith('@')) continue; return; }
        try {
          const d = await lib.read(c.rel); const items = LK.resolveText(d, tail);
          if (items) { const plain = String(items[0] || '').replace(/<[^>]+>/g, ''); parts.push({ kind: c.kind, he: c.kind === 'he' || ((plain.match(/[\u0590-\u05FF]/g) || []).length > (plain.match(/[A-Za-zÀ-ÿ\u0370-\u03FF\u1F00-\u1FFF]/g) || []).length), items: items.slice(0, 6), versionTitle: c.versionTitle, extra: true }); return; }
        } catch { /* nächste Fassung */ }
      }
    };
    const tryKind = async kind => {
      for (const c of cand.filter(x => x.kind === kind).sort((a, b) => (prefRank(a) - prefRank(b)) || (merged(a) - merged(b)))) {
        try { const d = await lib.read(c.rel); const items = LK.resolveText(d, tail); if (items) { parts.push({ kind, he: kind === 'he', items: items.slice(0, 6), versionTitle: c.versionTitle }); return true; } } catch { /* nächste Fassung */ }
      }
      return false;
    };
    const wanted = langs.filter(k => ['he', 'en', 'de', 'other'].includes(k));
    let picked = null, re = null;
    if (pick && typeof pick.vt === 'string' && pick.vt.length < 200) { try { re = new RegExp(pick.vt); } catch { re = null; } }
    if (re) for (const c of cand.filter(x => re.test(String(x.versionTitle || '')))) {
      try { const d = await lib.read(c.rel); const items = LK.resolveText(d, tail); if (items) { picked = { kind: c.kind, he: c.kind === 'he' || !!pick.rtl, items: items.slice(0, 6), versionTitle: c.versionTitle, picked: true }; break; } } catch { /* nächste Fassung */ }
    }
    const pickMiss = !!re && !picked; // gewählte Fassung fehlt für dieses Buch oder diesen Vers
    // dann gilt die bevorzugte deutsche Fassung (Standard: Zunz) wie bei jeder anderen Vorschau
    for (const k of wanted) { if (picked && k !== 'he') continue; await tryKind(k); }
    if (picked) { parts.push(picked); await addExtra(); return { parts, items: parts[0].items, kind: parts[0].kind, he: parts[0].he, versionTitle: parts[0].versionTitle, pickMiss }; }
    if (parts.length < wanted.length) for (const k of ['en', 'de']) { if (parts.length >= wanted.length) break; if (!wanted.includes(k) && !parts.some(p => p.kind === k)) await tryKind(k); }
    if (parts.length) await addExtra();
    return parts.length ? { parts, items: parts[0].items, kind: parts[0].kind, he: parts[0].he, versionTitle: parts[0].versionTitle, pickMiss } : { nopreview: true };
  }
  const rank = { en: 0, de: 1, he: 2, other: 3 };
  cand.sort((a, b) => (rank[a.kind] - rank[b.kind]) || (merged(a) - merged(b)));
  try {
    const d = await lib.read(cand[0].rel);
    const items = LK.resolveText(d, tail);
    return items ? { items: items.slice(0, 6), kind: cand[0].kind, he: cand[0].kind === 'he', versionTitle: cand[0].versionTitle } : { nopreview: true };
  } catch { return { nopreview: true }; }
});

// Export eines Abschnitts als PDF oder Word-Datei
ipcMain.handle('off:exportSave', async (e, { html, format, name, landscape }) => {
  try {
    const pdf = format === 'pdf';
    const { canceled, filePath } = await dialog.showSaveDialog(winOf(e), { defaultPath: `${String(name || 'Export').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')}.${pdf ? 'pdf' : 'doc'}` });
    if (canceled || !filePath) return {};
    if (!pdf) {
      // Word öffnet HTML-Dateien mit der Endung .doc
      await fs.writeFile(filePath, html.replace('<html>', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">'), 'utf8');
      return { path: filePath };
    }
    // über eine Temp-Datei statt data:-URL (lange Texte sprengen sonst das URL-Limit)
    const tmp = path.join(app.getPath('temp'), `sefaria-export-${Date.now()}.html`);
    await fs.writeFile(tmp, html, 'utf8');
    const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
    let buf;
    try {
      await win.loadFile(tmp);
      buf = await win.webContents.printToPDF({ pageSize: 'A4', landscape: !!landscape, printBackground: true, margins: { marginType: 'default' } });
    } finally { win.destroy(); fs.unlink(tmp).catch(() => {}); }
    await fs.writeFile(filePath, buf);
    return { path: filePath };
  } catch (err) { return { error: err.message }; }
});

// Aktualisieren: Katalog neu laden, geänderte/neue Dateien erkennen und nachladen
let lastUpdate = null;
async function fetchSize(url) {
  const res = await net.fetch(url, { method: 'HEAD' });
  if (!res.ok) return null;
  const n = parseInt(res.headers.get('content-length') || '', 10);
  return Number.isFinite(n) ? n : null;
}
ipcMain.handle('off:updateCheck', async e => {
  try {
    const buf = await fetchBuffer(CATALOG_URL);
    const parsed = JSON.parse(buf.toString('utf8'));
    if (!parsed || !Array.isArray(parsed.books)) throw new Error('Unerwartetes Katalogformat');
    await fs.mkdir(path.dirname(catalogFile()), { recursive: true });
    await fs.writeFile(catalogFile(), buf);
    catCache = null;
    dlCancel = false;
    const lib = await getLibrary();
    const r = await lib.checkUpdates(parsed.books, fetchSize, {
      isCancelled: () => dlCancel,
      onProgress: p => { if (!e.sender.isDestroyed()) e.sender.send('off:progress', { ...p, current: 'Prüfe Dateien …', check: true }); },
    });
    lastUpdate = r;
    return { checked: r.checked, changed: r.changed.length, added: r.added.length, cancelled: r.cancelled };
  } catch (err) { return { error: err.message }; }
});
ipcMain.handle('off:updateRun', async e => {
  if (!lastUpdate) return { error: 'Zuerst prüfen.' };
  const lib = await getLibrary();
  dlCancel = false;
  const r = await lib.applyUpdates(lastUpdate.changed, lastUpdate.added, {
    concurrency: 4, isCancelled: () => dlCancel,
    onProgress: p => { if (!e.sender.isDestroyed()) e.sender.send('off:progress', p); },
  });
  invalidateReads();
  if (!r.cancelled) lastUpdate = null;
  return r;
});

ipcMain.handle('off:chooseDir', async e => {
  const r = await dialog.showOpenDialog(winOf(e), {
    title: M('Speicherort der Offline-Bibliothek', 'Storage location of the offline library'),
    properties: ['openDirectory', 'createDirectory'],
  });
  if (!r.canceled && r.filePaths[0]) {
    // Notizen und Lesezeichen in den neuen Ordner mitnehmen, falls dort noch keine liegen
    try {
      const oldNotes = await notesFile(), newNotes = path.join(r.filePaths[0], 'notes.json');
      if (oldNotes !== newNotes) { try { await fs.access(newNotes); } catch { await fs.copyFile(oldNotes, newNotes); } }
    } catch {}
    await fs.writeFile(configFile(), JSON.stringify({ dir: r.filePaths[0] }));
    searchJobs.cancelAll(); if (warming) warming.terminate();
    libraryP = null; dictsP = null; warming = null; invalidateReads();
  }
  return offState();
});

ipcMain.handle('off:reveal', async () => {
  const lib = await getLibrary();
  await fs.mkdir(lib.dir, { recursive: true });
  return shell.openPath(lib.dir);
});

if (primaryInstance) app.whenReady().then(() => { try { if (process.platform === 'darwin' && app.dock) app.dock.setIcon(path.join(__dirname, 'build', 'icon.png')); } catch { /* Symbol nur ein Zusatz */ } }).catch(() => {});
if (primaryInstance) app.whenReady().then(() => {
  mkMain('Electron bereit');
  session.defaultSession.setUserAgent(cleanUA(session.defaultSession.getUserAgent()));
  buildMenu();
  openOffline();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) openOffline(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

