// Safran im Browser: ersetzt Electron auf der Seite. preload.js der App läuft unverändert dahinter und spricht mit core.js (Web Worker).
// Das Bauskript setzt ein: JS (Pfad -> Kennung der nachladbaren Datenskripte), MODS (Quelltext von preload.js, lib.js, sefaria.js), V (Fassung)
(() => {
'use strict';
const JS = __JS__, MODS = __MODS__, V = '__V__', top0 = (() => { try { return window.parent !== window && window.parent.__safranKern ? window.parent : window; } catch { return window; } })();
document.documentElement.classList.add('web');
{ const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width, initial-scale=1, viewport-fit=cover'; if (!document.querySelector('meta[name=viewport]')) document.head.append(m); }
// ---------- Verbindung zum Kern ----------
if (top0 === window) {
  const w = new Worker('j/core-' + V + '.js'); let n = 0; w.onerror = e => { console.error('Kern:', e.message, e.filename, e.lineno); window.__laden?.fehlt ? window.__laden.fehlt('j/core-' + V + '.js') : window.__laden?.stufe('fehler'); }; w.onmessage = e => { if (e.data && e.data.stufe) window.__laden?.stufe(e.data.stufe); };
  w.postMessage({ base: new URL('.', location.href).href }); window.__safranKern = () => { const c = new MessageChannel(); w.postMessage({ port: c.port2, frame: ++n }, [c.port2]); return c.port1; };
}
const port = top0.__safranKern(), wait = new Map(), on = new Map(); let seq = 0;
const L = (de, en, he) => ({ de, en, he }[(() => { try { return localStorage.getItem('uiLang') || localStorage.getItem('lang'); } catch { return 'de'; } })()] || (/^de/i.test(navigator.language) ? de : /^(he|iw)/i.test(navigator.language) && he || en));
port.onmessage = async ({ data: m }) => {
  if (m.ask) { let r; try { r = await ASK[m.ask](m.data); } catch (e) { console.warn(e); } port.postMessage({ answer: m.id, data: r }); return; }
  if (m.ch) { for (const f of on.get(m.ch) || []) f({}, ...m.a); return; }
  const w = wait.get(m.id); if (!w) return; wait.delete(m.id); if ('err' in m) w[1](new Error(m.err)); else w[0](m.r);
};
addEventListener('pagehide', e => { if (!e.persisted && top0 !== window) port.postMessage({ bye: 1 }); });
const plain = x => { try { return structuredClone(x); } catch { return JSON.parse(JSON.stringify(x)); } };
const electron = {
  contextBridge: { exposeInMainWorld: (k, v) => { window[k] = v; } },
  ipcRenderer: { invoke: (ch, ...a) => new Promise((ok, no) => { const id = ++seq; wait.set(id, [ok, no]); port.postMessage({ id, ch, a: plain(a) }); }), send: (ch, ...a) => port.postMessage({ ch, a: plain(a) }), on: (ch, f) => { if (!on.has(ch)) on.set(ch, []); on.get(ch).push(f); } },
  webUtils: { getPathForFile: file => { const id = 'p' + Date.now() + ++seq; port.postMessage({ upload: { id, file } }); return `/upload/${id}/${file.name}`.normalize('NFC'); } },
  webFrame: { setZoomFactor: z => { document.documentElement.style.zoom = z === 1 ? '' : z; } },
};
// ---------- Fenster, Dateien und Drucken ----------
function box(html) { const d = document.createElement('dialog'); d.className = 'webDialog'; d.innerHTML = html; document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal(); return d; }
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ASK = {
  external(u) { if (/^(https?|mailto):/i.test(u)) { const w = window.open(u, '_blank', 'noopener'); return !!w; } return false; },
  message(o) {
    if (o.message === 'folder') o = { ...o, message: L('Ordner auf deinem Rechner kann nur Safran für den Computer öffnen.', 'Only Safran for your computer can open folders.', 'רק Safran למחשב יכול לפתוח תיקיות.') };
    return new Promise(ok => { const bs = o.buttons && o.buttons.length ? o.buttons : ['OK'], d = box(`${o.title ? `<h3>${esc(o.title)}</h3>` : ''}<p>${esc(o.message)}</p>${o.detail ? `<p class="webDetail">${esc(o.detail)}</p>` : ''}<div class="webBtns">${bs.map((b, i) => `<button type="button" value="${i}"${i === o.defaultId ? ' autofocus' : ''}>${esc(b)}</button>`).join('')}</div>`); let r = o.cancelId ?? bs.length - 1;
      d.onclick = e => { const b = e.target.closest('button'); if (b) { r = +b.value; d.close(); } }; d.addEventListener('close', () => ok({ response: r, checkboxChecked: false })); });
  },
  open(o) { return new Promise(ok => { const i = document.createElement('input'), ext = (o.filters || []).flatMap(f => f.extensions || []).filter(x => x !== '*'); i.type = 'file'; i.multiple = (o.properties || []).includes('multiSelections'); if (ext.length) i.accept = ext.map(x => '.' + x).join(','); i.onchange = () => ok([...i.files].map(file => ({ file }))); i.oncancel = () => ok([]); i.click(); }); },
  download({ name, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); },
  print({ html }) { return new Promise(ok => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; f.srcdoc = html; f.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); ok(true); }; document.body.append(f); }); },
};
// ---------- Datenskripte: gepackt laden und entpacken ----------
const src = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src'), made = new Map();
const unpack = id => { if (!made.has(id)) made.set(id, fetch(`s/${id}.gz`).then(r => r.ok ? r : fetch(`s/${id}.gz`, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).blob(); }).then(b => URL.createObjectURL(new Blob([b], { type: 'text/javascript' }))).catch(e => { made.delete(id); throw e; })); return made.get(id); };
Object.defineProperty(HTMLScriptElement.prototype, 'src', { ...src, set(v) { const id = JS[String(v).replace(/^\.\//, '').replace(/\?.*$/, '')]; if (!id) return src.set.call(this, v); this.dataset.src = v; unpack(id).then(u => src.set.call(this, u), () => this.dispatchEvent(new Event('error'))); } });
// ---------- Vorstellungsseite: im Menü ⋯ (am Handy unter „Mehr“, handy.js) ----------
document.addEventListener('DOMContentLoaded', () => { const at = document.getElementById('addOwn'); if (!at) return; const b = document.createElement('button'); b.id = 'ueberSafran'; b.textContent = L('Über Safran und Download', 'About Safran and download', 'על Safran והורדה'); b.onclick = () => window.open('../ueber/' + L('', 'en/', 'en/'), '_blank', 'noopener'); at.after(b); const r = document.createElement('button'); r.id = 'tourStart'; r.textContent = L('Rundgang starten', 'Take the tour', 'סיור היכרות'); r.onclick = () => window.__tour?.start(); at.after(r); });
// ---------- Neuer Tab: unter dem Kalender Hinweis auf die App für den Computer (das × blendet ihn auf diesem Gerät dauerhaft aus) ----------
const offlineCard = () => {
  const n = document.querySelector('#rOut > .newtab'); if (!n || n.querySelector('.offlineCard')) return; try { if (localStorage.getItem('offlineCardOff')) return; } catch { /* ohne Speicher */ }
  const d = document.createElement('div'); d.className = 'offlineCard ut'; d.dir = L('ltr', 'ltr', 'rtl');
  d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20M12 7.5v5.5M9.5 10.8 12 13.2l2.5-2.4"/></svg><div><b>${L('Safran offline', 'Safran offline', 'Safran ללא אינטרנט')}</b><p>${L('Die App für Mac, Windows und Linux. Kostenlos, ohne Konto und auch ohne Internet nutzbar.', 'The app for Mac, Windows and Linux. Free, no account, and it works without the internet.', 'היישום ל־Mac, ל־Windows ול־Linux. חינם, ללא חשבון, ופועל גם בלי אינטרנט.')}</p><button type="button" class="ocGo">${L('Zum Download', 'Download', 'להורדה')}</button></div><button type="button" class="ocX" aria-label="${L('Hinweis ausblenden', 'Hide this note', 'הסתרת ההודעה')}">×</button>`;
  d.querySelector('.ocGo').onclick = () => window.open('../ueber/' + L('', 'en/', 'en/') + '#download', '_blank', 'noopener');
  d.querySelector('.ocX').onclick = () => { try { localStorage.setItem('offlineCardOff', '1'); } catch { /* ohne Speicher */ } d.remove(); };
  n.append(d);
};
document.addEventListener('DOMContentLoaded', () => { const o = document.getElementById('rOut'); if (!o || top0 !== window) return; new MutationObserver(offlineCard).observe(o, { childList: true }); offlineCard(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && window.__tour?.esc()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // Rundgang beenden (tour.js)
// ---------- Tasten, die am Rechner das Menü auslöst ----------
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f' && on.get('find:open')) { e.preventDefault(); for (const f of on.get('find:open')) f({}); } });
// ---------- Handy: Klasse „handy“ (und „quer“) am Wurzelelement; alles Weitere in handy.css und handy.js ----------
{ const q = matchMedia('(max-width: 760px), (max-height: 500px) and (pointer: coarse)'), l = matchMedia('(max-height: 500px) and (orientation: landscape)'), set = () => { document.documentElement.classList.toggle('handy', q.matches && top0 === window); document.documentElement.classList.toggle('quer', q.matches && l.matches); }; q.addEventListener('change', set); l.addEventListener('change', set); set(); }
// Kommentare beginnen in der Sprache der Oberfläche, bis jemand selbst wählt
try { if (localStorage.getItem('cmtLang') == null) localStorage.setItem('cmtLang', L('de', 'en', 'he')); } catch { /* ohne Speicher */ }
try { if (localStorage.getItem('welcomeNever') == null) { localStorage.setItem('welcomeNever', '1'); localStorage.setItem('updCheck', '0'); } } catch { /* ohne Speicher */ }
// ---------- preload.js ausführen ----------
window.process = { platform: /Mac|iPhone|iPad/.test(navigator.platform) ? 'darwin' : 'linux', env: {} };
const done = {}, need = id => { if (id === 'electron') return electron; const k = id.replace(/^\.\//, '').replace(/\.js$/, '') + '.js'; if (done[k]) return done[k].exports; const m = done[k] = { exports: {} }; if (!MODS[k]) throw new Error('Modul fehlt: ' + id); MODS[k](m, m.exports, need); return m.exports; };
need('./preload.js'); delete window.process;
})();
