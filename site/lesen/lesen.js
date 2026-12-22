// Safran im Browser (Probe: Genesis). Adressen: #Genesis.1.3 Vers, #Genesis.1.3.2 Wort, #Genesis.1.3.2/ej-403 Artikel.
// Daten: d/, erzeugt von scripts/build-web.cjs; geladen wird nur, was gerade gebraucht wird.
(() => {
  'use strict';
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get(k) { try { return localStorage.getItem('web.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('web.' + k, v); } catch { /* egal */ } } };
  const TXT = { // deutsch, englisch, hebräisch
    chapter: ['Kapitel', 'Chapter', 'פרק'], prev: ['Voriges Kapitel', 'Previous chapter', 'הפרק הקודם'], next: ['Nächstes Kapitel', 'Next chapter', 'הפרק הבא'],
    view: ['Darstellung', 'Display', 'תצוגה'], tr: ['Übersetzung', 'Translation', 'תרגום'], none: ['ohne', 'none', 'ללא'], il: ['Wort für Wort', 'Word by word', 'מילה במילה'],
    on: ['ein', 'on', 'פעיל'], off: ['aus', 'off', 'כבוי'], size: ['Schriftgröße', 'Text size', 'גודל הגופן'], lang: ['Sprache', 'Language', 'שפה'], done: ['Fertig', 'Done', 'סיום'],
    close: ['Schließen', 'Close', 'סגירה'], back: ['Zurück zum Wort', 'Back to the word', 'חזרה למילה'], grow: ['Größer oder kleiner', 'Expand or shrink', 'הגדלה או הקטנה'],
    lex: ['Im Lexikon', 'In the encyclopedias', 'באנציקלופדיות'], stems: ['Bedeutung je Stamm', 'Meaning by stem', 'משמעות לפי בניין'], ren: ['So übersetzt {}', 'Renderings in {}', 'כך תורגם אצל {}'],
    lxx: ['In der Septuaginta', 'In the Septuagint', 'בתרגום השבעים'], forms: ['Häufige Formen', 'Frequent forms', 'צורות נפוצות'], where: ['Wo das Wort vorkommt', 'Where the word occurs', 'היכן המילה מופיעה'],
    count: ['{}-mal im Tanach', '{} times in the Tanakh', '{} פעמים בתנ״ך'], places: ['Verse in Genesis', 'Verses in Genesis', 'פסוקים בבראשית'], more: ['alle {} zeigen', 'show all {}', 'הצגת כל {}'],
    dict: ['Gesenius (1915, deutsch)', 'Gesenius (1915, in German)', 'גזניוס (1915, בגרמנית)'], usual: ['meist übersetzt mit „{}“', 'in German usually “{}”', 'בגרמנית לרוב: {}'], person: ['Person', 'Person', 'אדם'], place: ['Ort', 'Place', 'מקום'], thing: ['Sache', 'Subject', 'עניין'],
    open: ['Für diesen Artikel ist die Schutzfrist noch ungeklärt. Der Text steht deshalb nicht im Netz.', 'The copyright term of this article has not been settled yet, so its text is not online.', 'זכויות היוצרים של ערך זה טרם הובררו, ולכן הטקסט אינו מוצג ברשת.'],
    fail: ['Das ließ sich nicht laden. Prüfe die Verbindung.', 'This could not be loaded. Check your connection.', 'הטעינה נכשלה. בדוק את החיבור.'], retry: ['Nochmal versuchen', 'Try again', 'לנסות שוב'], copied: ['Link kopiert', 'Link copied', 'הקישור הועתק'], share: ['Link zu Vers {} teilen', 'Share a link to verse {}', 'שיתוף קישור לפסוק {}'], nocard: ['Zu diesem Wort gibt es keine Karte.', 'There is no card for this word.', 'אין כרטיס למילה זו.'],
    unsure: ['unsicher', 'uncertain', 'לא ודאי'],
    src: ['Probe der Webfassung. Hebräisch: Westminster Leningrad Codex mit Morphologie der <a href="https://hb.openscriptures.org/">Open Scriptures Hebrew Bible</a> (CC BY 4.0). Septuaginta-Angaben nach CATSS (CC BY-NC-SA 3.0). Übersetzungen und Lexika gemeinfrei. Die Zuordnung der Wörter und die Kurzbedeutungen sind teils maschinell entstanden. <a href="../">Safran für den Computer</a> · <a href="https://github.com/mitkin89/Safran/blob/main/app/SOURCES.de.md">Quellen</a>',
      'Trial of the web version. Hebrew: Westminster Leningrad Codex with the morphology of the <a href="https://hb.openscriptures.org/">Open Scriptures Hebrew Bible</a> (CC BY 4.0). Septuagint data after CATSS (CC BY-NC-SA 3.0). Translations and encyclopedias are in the public domain. Word alignment and short glosses are partly machine-made. <a href="../en/">Safran for your computer</a> · <a href="https://github.com/mitkin89/Safran/blob/main/app/SOURCES.md">Sources</a>',
      'גרסת ניסיון לדפדפן. הנוסח העברי: כתב יד לנינגרד (Westminster) עם המורפולוגיה של <a href="https://hb.openscriptures.org/">Open Scriptures Hebrew Bible</a> (CC BY 4.0). נתוני תרגום השבעים לפי CATSS (CC BY-NC-SA 3.0). התרגומים והאנציקלופדיות נחלת הכלל. התאמת המילים והפירושים הקצרים נוצרו בחלקם באופן ממוחשב. <a href="../en/">Safran למחשב</a> · <a href="https://github.com/mitkin89/Safran/blob/main/app/SOURCES.md">מקורות</a>'],
  };
  const BOOKS = { de: 'Genesis Exodus Levitikus Numeri Deuteronomium Josua Richter 1.Samuel 2.Samuel 1.Könige 2.Könige Jesaja Jeremia Ezechiel Hosea Joel Amos Obadja Jona Micha Nahum Habakuk Zefanja Haggai Sacharja Maleachi Psalmen Sprüche Ijob Hoheslied Rut Klagelieder Kohelet Ester Daniel Esra Nehemia 1.Chronik 2.Chronik'.split(' ').map(s => s.replace(/^(\d\.)/, '$1 ')),
    he: 'בראשית|שמות|ויקרא|במדבר|דברים|יהושע|שופטים|שמואל א|שמואל ב|מלכים א|מלכים ב|ישעיהו|ירמיהו|יחזקאל|הושע|יואל|עמוס|עובדיה|יונה|מיכה|נחום|חבקוק|צפניה|חגי|זכריה|מלאכי|תהילים|משלי|איוב|שיר השירים|רות|איכה|קהלת|אסתר|דניאל|עזרא|נחמיה|דברי הימים א|דברי הימים ב'.split('|') };
  const LANGS = ['de', 'en', 'he'];
  let lang = store.get('lang'); if (!LANGS.includes(lang)) lang = /^de/i.test(navigator.language) ? 'de' : /^(he|iw)/i.test(navigator.language) ? 'he' : 'en';
  const li = () => LANGS.indexOf(lang), t = (k, x) => TXT[k][li()].replace('{}', x ?? ''), num = n => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
  let tr = store.get('tr') || 'Zunz', il = store.get('il') === '1', fs = +store.get('fs') || 1;
  let M = null, cur = null, view = null, token = 0; // cur: angezeigtes Kapitel { c, H, T }, view: aufgelöste Adresse

  // ---------- Laden ----------
  const cache = new Map();
  const get = p => { if (!cache.has(p)) cache.set(p, fetch('d/' + p).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); }).catch(e => { cache.delete(p); throw e; })); return cache.get(p); };
  const chapter = async c => { const [H, T] = await Promise.all([get(`c/${c}.json`), tr === '-' ? null : get(`t/${tr}/${c}.json`)]); return { c, H, T, tr }; };

  // ---------- Adresse ----------
  function parse() {
    const m = /^#?([A-Za-z]+)\.(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:\/([a-z0-9]+-\d+))?$/.exec(decodeURIComponent(location.hash)), c = m && +m[2];
    if (!m || m[1] !== M.book.en || !M.n[c - 1]) return { c: Math.min(M.n.length, Math.max(1, +(store.get('at') || 1) || 1)), v: 0, w: 0, a: '' };
    const v = +m[3] || 0; return { c, v: v <= M.n[c - 1] ? v : 0, w: +m[4] || 0, a: m[4] ? m[5] || '' : '' };
  }
  const url = (c, v, w, a) => `#${M.book.en}.${c}${v ? '.' + v : ''}${w ? '.' + w : ''}${a ? '/' + a : ''}`;
  const go = (h, replace) => { if (replace) { history.replaceState(null, '', h); route(); } else location.hash = h; };

  // ---------- Text ----------
  // Übersetzung in Stücke zerlegen, damit das Gegenstück eines hebräischen Worts markiert werden kann
  function pieces(text, segs) {
    let at = 0, out = '';
    for (const [ws, s] of segs) { const i = text.indexOf(s, at); if (i < 0 || !s) continue; out += esc(text.slice(at, i)) + `<span data-w="${ws.join(' ')}">${esc(s)}</span>`; at = i + s.length; }
    return out + esc(text.slice(at));
  }
  function render() {
    const { c, H, T } = cur, L = li(); $('#text').className = il && T ? 'il' : '';
    $('#text').innerHTML = H.v.map((ws, i) => {
      const n = i + 1, segs = T ? T.i[i] : [], under = {}; if (il) for (const [w, s] of segs) { const k = w[w.length - 1]; under[k] = (under[k] ? under[k] + ' … ' : '') + s; }
      return (H.h[n] || []).map(h => h.p ? `<h2 class="par" dir="auto">${esc(h.p[L] || h.p[0])}</h2>` : `<h3 class="hd" dir="auto">${esc(h.t[L] || h.t[0])}</h3>`).join('')
        + `<section class="v" id="v${n}"><button type="button" class="vn" data-share="${n}" aria-label="${esc(t('share', n))}">${n}</button><p class="vh he" lang="he">`
        + ws.map(([w, , , sep], j) => `<span class="w" role="button" tabindex="0" data-w="${j + 1}">${esc(w)}${il ? esc(sep ? String(sep).trim() : '') + `<small lang="de">${esc(under[j + 1] || '·')}</small>` : ''}</span>${il ? '' : esc(sep || ' ')}`).join('')
        + `</p>${T && !il ? `<p class="vt" lang="de">${pieces(T.v[i], segs)}</p>` : ''}</section>`;
    }).join('');
    const name = lang === 'he' ? M.book.he : M.book[lang]; $('#where').textContent = `${name} ${c}`; document.title = `${name} ${c} – Safran`;
    $('#prev').disabled = c < 2; $('#next').disabled = c >= M.n.length; store.set('at', c);
    $('#foot').innerHTML = `<div class="nx">${c > 1 ? `<a class="chip" href="${url(c - 1)}">‹ ${name} ${c - 1}</a>` : '<span></span>'}${c < M.n.length ? `<a class="chip" href="${url(c + 1)}">${name} ${c + 1} ›</a>` : ''}</div><p dir="auto">${t('src')}</p>`;
  }
  function mark() {
    document.querySelectorAll('.on, .v.at').forEach(x => x.classList.remove('on', 'at'));
    const s = view.v && $('#v' + view.v); if (!s) return null;
    if (!view.w) { s.classList.add('at'); return s; }
    const w = s.querySelector(`.w[data-w="${view.w}"]`); if (w) w.classList.add('on');
    s.querySelectorAll('.vt [data-w]').forEach(x => x.dataset.w.split(' ').includes(String(view.w)) && x.classList.add('on'));
    return w || s;
  }
  async function route() {
    const my = ++token, before = view; view = parse();
    if (!cur || cur.c !== view.c || cur.tr !== tr) {
      try { const x = await chapter(view.c); if (my !== token) return; cur = x; } catch { if (my === token) failed($('#text'), route); return; }
      render(); if (!view.v) scrollTo(0, 0);
      if (view.c < M.n.length) (window.requestIdleCallback || setTimeout)(() => chapter(view.c + 1).catch(() => {})); // nächstes Kapitel vorab
    }
    const el = mark(), same = before && before.c === view.c && before.v === view.v && before.w === view.w;
    if (view.w) await sheet(my, same); else close();
    if (el && my === token && !same) reveal(el);
  }
  function reveal(el) { // die Stelle sichtbar halten, auch über der Wortkarte
    const r = el.getBoundingClientRect(), top = $('#bar').offsetHeight + 8, phone = innerWidth < 960, bottom = view.w && phone ? $('#sheet').getBoundingClientRect().top - 12 : innerHeight - 12;
    if (r.top < top || r.bottom > bottom) scrollBy({ top: r.top - (top + Math.max(0, (bottom - top - Math.min(r.height, bottom - top)) / 3)) });
  }
  function failed(box, again) { box.innerHTML = `<p dir="auto">${esc(t('fail'))}</p><button type="button" class="chip">${esc(t('retry'))}</button>`; box.querySelector('button').onclick = again; }

  // ---------- Wortkarte und Artikel ----------
  function close() { $('#sheet').hidden = true; $('#sheet').classList.remove('full'); document.body.classList.remove('open'); }
  function head(title, cls, back) {
    $('#shead').innerHTML = (back ? `<button type="button" class="ib" data-do="back" aria-label="${esc(t('back'))}">‹</button>` : '') + `<div class="t ${cls}" ${cls ? 'lang="he"' : ''}>${esc(title)}</div><button type="button" class="ib" id="grow" data-do="grow" aria-label="${esc(t('grow'))}">↕</button><button type="button" class="ib" data-do="close" aria-label="${esc(t('close'))}">×</button>`;
  }
  let shown = '';
  async function sheet(my, same) {
    const W = cur.H.v[view.v - 1]?.[view.w - 1]; if (!W) return close();
    const key = location.hash + lang + tr; if (same && shown === key && !$('#sheet').hidden) return;
    const [word, lem, mo] = W, box = $('#sbody'), was = $('#sheet').hidden; $('#sheet').hidden = false; document.body.classList.add('open');
    if (was) $('#sheet').focus({ preventScroll: true });
    try {
      if (view.a) { const A = await get(`a/${view.a}.json`); if (my !== token) return; head(A.t, '', true); box.innerHTML = article(A); }
      else { const C = lem ? await get(`w/${lem.replace(/\s+/g, '_')}.json`) : null; if (my !== token) return; head(word, 'he', false); box.innerHTML = card(C, mo); }
      shown = key; box.scrollTop = 0;
    } catch { if (my === token) { head(word, 'he', !!view.a); shown = ''; failed(box, () => route()); } }
  }
  const article = A => `<p class="mu" style="margin:0 0 10px;font-size:14px">${A.s}</p><div class="art" lang="de" dir="ltr">${A.u ? `<p dir="auto">${esc(t('open'))}</p>` : A.h}</div>`;
  function card(C, mo) {
    const L = li(), gl = L === 0 ? 0 : 1, morph = `<p class="mo mu" dir="auto">${M.m[mo][L].map(esc).join(' + ')}</p>`;
    if (!C) return morph + `<p dir="auto">${esc(t('nocard'))}</p>`;
    const sec = (h, b) => b ? `<h3 dir="auto">${h}</h3>${b}` : '', chips = xs => `<div class="chips">${xs.join('')}</div>`, art = (id, s) => `<button type="button" class="chip" data-art="${id}">${esc(s)}</button>`;
    const name = M.tr.find(x => x[0] === tr)?.[1] || '', bk = lang === 'en' ? M.books : BOOKS[lang];
    const stem = C.s && C.s.find(x => x[2] && M.m[mo][0].some(s => s.includes(` · ${x[0][0]} · `))); // beim Verb gilt die Bedeutung im Stamm der angeklickten Form
    let h = `<p class="gl"><span class="he" lang="he">${esc(C.he)}</span> – <span dir="auto">${esc(stem ? stem[2][gl] : C.g[gl])}</span></p>${C.gu && !stem ? `<p class="mo mu" dir="auto">${esc(t('usual', C.gu))}</p>` : ''}${morph}`;
    h += sec(esc(t('lex')), (C.l || []).map(([k, n, as]) => `<div class="lx"><div><b>${esc(n)}</b> <span class="mu">${esc(t(k === 'p' ? 'person' : k === 'o' ? 'place' : 'thing'))}</span></div>${chips(as.map(([s, id]) => art(id, s)))}</div>`).join(''));
    h += sec(esc(t('stems')), C.s && `<ul class="st">${C.s.map(([n, c, g, u]) => `<li dir="auto"><b>${esc(n[L])}</b> ${g ? esc(g[gl]) : ''} <span class="mu">${c}×${u ? ' · ' + esc(t('unsure')) : ''}</span></li>`).join('')}</ul>`);
    const r = C.r[tr] || []; h += sec(esc(t('ren', name)), r.length && chips(r.map(([s, n]) => `<span class="chip" lang="de">${esc(s)} <span class="mu">${num(n)}</span></span>`)));
    h += sec(esc(t('lxx')), C.x && chips(C.x.map(([s, n]) => `<span class="chip" lang="grc">${esc(s)} <span class="mu">${num(n)}</span></span>`)));
    h += sec(esc(t('dict')), C.ge.length && chips(C.ge.map((id, i) => art(id, C.he + (C.ge.length > 1 ? ' ' + ['I', 'II', 'III', 'IV'][i] : '')))));
    if (C.b) { const top = C.b.map((n, i) => [i, n]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 6), max = top[0]?.[1]; h += sec(esc(t('where')), `<p class="mo" style="margin-bottom:8px" dir="auto">${esc(t('count', num(C.n)))}</p><div class="bars">${top.map(([i, n]) => `<span>${esc(bk[i])}</span><span><i style="width:${Math.max(1, n / max * 100)}%"></i></span><span>${num(n)}</span>`).join('')}</div>`); }
    h += sec(esc(t('forms')), C.f && chips(C.f.map(([f, n]) => `<span class="chip he" lang="he">${esc(f)} <span class="mu" style="font:14px var(--sans)">${num(n)}</span></span>`)));
    const pl = p => `<a class="chip" href="#${M.book.en}.${p}">${p.replace('.', ',')}</a>`;
    h += sec(esc(t('places')), chips(C.p.slice(0, 12).map(pl)) + (C.p.length > 12 ? `<div class="chips" style="margin-top:6px"><button type="button" class="chip" data-all>${esc(t('more', C.p.length))}</button></div><div class="chips" style="margin-top:6px" hidden>${C.p.slice(12).map(pl).join('')}</div>` : ''));
    return h;
  }

  // ---------- Bedienung ----------
  const toast = s => { const e = $('#toast'); e.textContent = s; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 1800); };
  async function share(n) {
    go(url(cur.c, n), true); const link = location.href;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: document.title, url: link }); } catch { /* abgebrochen */ } return; }
    try { await navigator.clipboard.writeText(link); toast(t('copied')); } catch { /* Adresse steht in der Adresszeile */ }
  }
  const pick = el => { const v = +el.closest('.v').id.slice(1), w = +el.dataset.w; if (view.v === v && view.w === w && !view.a) return go(url(cur.c), true); go(url(cur.c, v, w), !!view.w); };
  $('#text').addEventListener('click', e => { const s = e.target.closest('[data-share]'); if (s) return share(+s.dataset.share); const w = e.target.closest('.w'); if (w) pick(w); });
  $('#text').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('w')) { e.preventDefault(); pick(e.target); } });
  $('#sheet').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do === 'close') go(url(cur.c), true); else if (b.dataset.do === 'back') go(url(cur.c, view.v, view.w), true); else if (b.dataset.do === 'grow') $('#sheet').classList.toggle('full');
    else if (b.dataset.art) go(url(cur.c, view.v, view.w, b.dataset.art)); else if ('all' in b.dataset) { b.parentElement.nextElementSibling.hidden = false; b.parentElement.remove(); }
  });
  addEventListener('keydown', e => { if ($('#dlg').open || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' && view?.w) go(url(cur.c), true); });
  $('#prev').onclick = () => go(url(cur.c - 1)); $('#next').onclick = () => go(url(cur.c + 1));
  const D = $('#dlg'); D.addEventListener('click', e => { if (e.target === D) D.close(); });
  $('#where').onclick = () => {
    D.innerHTML = `<h2 dir="auto">${esc(t('chapter'))}</h2><div class="grid">${M.n.map((_, i) => `<button type="button" data-c="${i + 1}" ${cur && i + 1 === cur.c ? 'class="cur" aria-current="true"' : ''}>${i + 1}</button>`).join('')}</div><button type="button" class="done">${esc(t('close'))}</button>`;
    D.onclick = e => { const b = e.target.closest('button'); if (!b) return; D.close(); if (b.dataset.c) go(url(+b.dataset.c)); }; D.showModal();
  };
  function options() {
    const seg = (k, xs, now) => `<div class="seg">${xs.map(([v, s]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(v) === String(now)}">${esc(s)}</button>`).join('')}</div>`, row = (h, b) => `<div class="row" dir="auto"><b>${esc(t(h))}</b>${b}</div>`;
    D.innerHTML = `<h2 dir="auto">${esc(t('view'))}</h2>` + row('tr', seg('tr', [...M.tr, ['-', t('none')]], tr)) + row('il', seg('il', [[1, t('on')], [0, t('off')]], il ? 1 : 0)) + row('size', seg('fs', [[.85, 'A−'], [1, 'A'], [1.2, 'A+'], [1.45, 'A++']], fs)) + row('lang', seg('lang', [['de', 'Deutsch'], ['en', 'English'], ['he', 'עברית']], lang)) + `<button type="button" class="done">${esc(t('done'))}</button>`;
  }
  $('#opt').onclick = () => {
    options(); D.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset; if (!k) return D.close(); store.set(k, v);
      if (k === 'tr') tr = v; else if (k === 'il') { il = v === '1'; if (il && tr === '-') { tr = 'Zunz'; store.set('tr', tr); } } else if (k === 'fs') fs = +v; else lang = v;
      apply(); options(); if (cur.tr === tr) render(); route();
    }; D.showModal();
  };
  function apply() { document.documentElement.lang = lang; $('#sheet').dir = $('#dlg').dir = lang === 'he' ? 'rtl' : 'ltr'; document.documentElement.style.setProperty('--fs', fs); for (const [id, k] of [['prev', 'prev'], ['next', 'next'], ['opt', 'view']]) $('#' + id).setAttribute('aria-label', t(k)); }
  async function start() { try { M = await get('m.json'); } catch { return failed($('#text'), start); } if (tr !== '-' && !M.tr.some(x => x[0] === tr)) tr = 'Zunz'; addEventListener('hashchange', route); route(); }
  apply(); start();
})();
