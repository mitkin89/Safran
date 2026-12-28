// Rundgang für neue Leserinnen und Leser: sieben Stationen am echten Text (1. Mose 1). Safran führt Wort und Vers selbst vor.
// Angeboten wird er einmal auf der Startseite, nie aufgedrängt; später unter „Mehr“ (Handy) oder im Menü ⋯.
(() => {
'use strict';
const $ = s => document.querySelector(s), root = document.documentElement, phone = () => root.classList.contains('handy'), lang = () => ({ de: 0, he: 2 })[root.lang || 'de'] ?? 1, L = a => a[lang()];
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ohne Speicher */ } };
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 8000) => { for (let t = 0; t < ms; t += 100) { const x = f(); if (x) return x; await wait(100); } return null; };
const T = {
  menu: ['Rundgang starten', 'Take the tour', 'סיור היכרות'], askT: ['Neu bei Safran?', 'New to Safran?', 'חדשים ב־Safran?'], askP: ['Der Rundgang zeigt dir in einer Minute, was Safran kann.', 'The tour shows you in one minute what Safran can do.', 'הסיור מראה בתוך דקה מה Safran יודע לעשות.'],
  go: ['Rundgang starten', 'Start the tour', 'התחלת הסיור'], no: ['Nein danke', 'No thanks', 'לא תודה'], next: ['Weiter', 'Next', 'הבא'], back: ['Zurück', 'Back', 'הקודם'], end: ['Fertig', 'Done', 'סיום'], quit: ['Rundgang beenden', 'End the tour', 'סיום הסיור'], of: ['{} von {}', '{} of {}', '{} מתוך {}'], load: ['Der Text wird geladen …', 'Loading the text …', 'הטקסט נטען …'],
};
const word = () => $('#rOut .row .cell[data-k="he"] .w'), verse = () => word()?.closest('.row'), num = () => verse()?.querySelector('.verse-tool'), vis = s => { const e = $(s); return e && e.getClientRects().length ? e : null; };
const closeAll = () => { $('#wpop .wx')?.click(); (phone() ? $('#hGriff [data-g=close]') : vis('#cmtClose'))?.click(); };
// ziel: hervorgehobene Stellen; tun: vorführen, bevor die Karte erscheint
const STEPS = [
  { t: ['Original und Übersetzung', 'Original and translation', 'הטקסט, פסוק אחר פסוק'], p: ['Safran zeigt den hebräischen Text und die deutsche Übersetzung zusammen, Vers für Vers.', 'Safran shows the Hebrew text and a translation together, verse by verse.', 'Safran מציג את המקור העברי פסוק אחר פסוק. אפשר להוסיף לצידו תרגום.'], ziel: () => [verse()] },
  { t: [phone => phone ? 'Jedes Wort lässt sich antippen' : 'Jedes Wort lässt sich anklicken', phone => phone ? 'Tap any word' : 'Click any word', 'אפשר ללחוץ על כל מילה'], p: ['Du siehst Bedeutung und Grundform. Von hier geht es weiter ins Wörterbuch und zur Wortkarte.', 'You see its meaning and base form. From here you can go on to the dictionary and the word card.', 'מוצגות המשמעות וצורת היסוד, ומכאן ממשיכים למילון ולכרטיס המילה.'], tun: async () => { word().click(); await until(() => vis('#wpop')); }, ziel: () => [word(), $('#wpop')] },
  { t: ['Die Versnummer öffnet die Kommentare', 'The verse number opens the commentaries', 'מספר הפסוק פותח את המפרשים'], p: ['Raschi und viele andere, dazu Überblick, Gliederung und verwandte Stellen.', 'Rashi and many others, along with an overview, an outline and related passages.', 'רש״י ורבים אחרים, ולצדם סקירה, חלוקה ומקורות קרובים.'], tun: async () => { num().click(); await until(() => vis('#cmtPanel')); await wait(700); }, ziel: () => [num(), $('#dockTabs'), $('#cmtPanel')] },
  { t: ['Andere Übersetzungen', 'Other translations', 'תרגומים אחרים'], p: [phone => phone ? 'Hinter „Aa“ wählst du andere Fassungen, die Wort-für-Wort-Ansicht (Interlinear) und die Schriftgröße.' : 'Unter „Versionen“ wählst du andere Fassungen: mit dem Häkchen als eigene Spalte, mit „↔ Wort für Wort“ unter den hebräischen Wörtern (Interlinear).', phone => phone ? 'Behind “Aa” you choose other versions, the word-by-word view (interlinear) and the text size.' : 'Choose other versions under “Versions”: the check mark shows them in their own column, “↔ Word by word” under the Hebrew words (interlinear).', phone => phone ? 'מאחורי „Aa” בוחרים נוסחים אחרים, תצוגה מילה במילה וגודל גופן.' : 'בתפריט הנוסחים בוחרים נוסחים אחרים: הסימון מציג אותם בטור נפרד, והכפתור „↔ מילה במילה” מציג אותם מתחת למילים העבריות.'], ziel: () => phone() ? [$('#hAa')] : [$('#verSummary')] },
  { t: ['Zu einer Stelle springen', 'Jump to a passage', 'מעבר למקור'], p: [phone => (phone ? 'Tippe oben auf die Stelle' : 'Klicke auf den Buchtitel') + ' und gib ein, was du suchst: „Bereschit 22“, „Schabbat 31a“ oder „Awot 1,1“.', phone => (phone ? 'Tap the passage at the top' : 'Click the book title') + ' and type what you want: “Genesis 22”, “Shabbat 31a” or “Avot 1:1”.', phone => (phone ? 'לוחצים למעלה על המקור' : 'לוחצים על שם הספר') + ' ומקלידים, למשל „בראשית כב”, „שבת לא ע״א” או „אבות א, א”.'], ziel: () => phone() ? [$('#hStelle')] : [$('#titleBox')] },
  { t: ['Alles durchsuchen', 'Search everything', 'חיפוש בכול'], p: ['Die Suche findet Wörter in Tanach, Talmud, Midrasch und Kommentaren. Daneben stehen die Wörterbücher.', 'Search finds words in the Tanakh, Talmud, Midrash and commentaries. The dictionaries are next to it.', 'החיפוש מוצא מילים בתנ״ך, בתלמוד, במדרש ובמפרשים. לידו נמצאים המילונים.'], ziel: () => phone() ? [$('#hNav [data-h=search]'), $('#hNav [data-h=dict]')] : [$('nav [data-tab=search]'), $('nav [data-tab=dict]')] },
  { t: ['Und wenn du mehr willst', 'And if you want more', 'ואם רוצים עוד'], p: [phone => (phone ? 'Unter „Mehr“' : 'Im Menü „⋯“') + ' findest du weitere Funktionen und jederzeit diesen Rundgang. Viel Freude beim Lernen!', phone => (phone ? 'Under “More”' : 'In the “⋯” menu') + ' you will find further features and this tour whenever you like. Enjoy learning!', phone => (phone ? 'תחת „עוד”' : 'בתפריט „⋯”') + ' תמצאו אפשרויות נוספות ואת הסיור הזה בכל עת. לימוד נעים!'], ziel: () => phone() ? [$('#hNav [data-h=more]')] : [$('#moreMenu summary')] },
];
let at = -1, veil = null, card = null, busy = false, before = null, raf = 0;
function draw() { // Schleier mit Aussparungen; die Karte dorthin, wo sie am wenigsten verdeckt
  if (!veil) return; const W = innerWidth, H = innerHeight, holes = STEPS[at].ziel().filter(Boolean).map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => { const l = Math.max(2, r.left - 5), t = Math.max(2, r.top - 5); return { l, t, r: Math.min(W - 2, r.right + 5), b: Math.min(H - 2, r.bottom + 5) }; }).filter(r => r.b > r.t);
  const rect = r => `M${r.l + 8},${r.t}H${r.r - 8}a8,8 0 0 1 8,8V${r.b - 8}a8,8 0 0 1 -8,8H${r.l + 8}a8,8 0 0 1 -8,-8V${r.t + 8}a8,8 0 0 1 8,-8z`, d = holes.map(rect).join('');
  const key = d + W + H + card.offsetHeight; if (veil.dataset.k !== key) {
    veil.dataset.k = key; veil.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true"><path class="dunkel" fill-rule="evenodd" d="M0,0H${W}V${H}H0z${d}"/><path class="rand" d="${d}"/></svg>`;
    const w = card.offsetWidth, h = card.offsetHeight, over = (x, y) => holes.reduce((n, r) => n + Math.max(0, Math.min(x + w, r.r) - Math.max(x, r.l)) * Math.max(0, Math.min(y + h, r.b) - Math.max(y, r.t)), 0), spots = [];
    const clampX = x => Math.max(10, Math.min(W - w - 10, x)), clampY = y => Math.max(10, Math.min(H - h - 10, y));
    for (const r of holes) { const c = clampX((r.l + r.r) / 2 - w / 2); spots.push([c, clampY(r.b + 12)], [c, clampY(r.t - h - 12)], [clampX(r.l - w - 12), clampY(r.t)], [clampX(r.r + 12), clampY(r.t)]); } spots.push([clampX(W / 2 - w / 2), clampY(H / 2 - h / 2)]);
    let best = null; for (const [x, y] of spots) { const o = over(x, y); if (!best || o < best[2] - 1) best = [x, y, o]; } card.style.left = best[0] + 'px'; card.style.top = best[1] + 'px';
  }
}
const loop = () => { draw(); raf = requestAnimationFrame(loop); };
async function show(i) {
  if (busy) return; busy = true; const s = STEPS[i]; closeAll(); await wait(i && STEPS[at]?.tun ? 260 : 60); at = i; if (s.ziel === STEPS[0].ziel || s.tun) verse()?.scrollIntoView({ block: phone() ? 'start' : 'nearest' });
  if (phone() && (i < 3)) scrollTo(0, Math.max(0, scrollY - (i === 1 ? 250 : 80)));
  if (s.tun) try { await s.tun(); } catch { /* dann nur erklären */ }
  if (!veil) { busy = false; return; }
  const say = a => { const x = L(a); return typeof x === 'function' ? x(phone()) : x; }, last = i === STEPS.length - 1; card.dir = lang() === 2 ? 'rtl' : 'ltr';
  card.innerHTML = `<button type="button" class="tZu" data-t="quit" aria-label="${L(T.quit)}">✕</button><h3 id="tourT"></h3><p id="tourP"></p><div class="tFuss"><span class="muted">${L(T.of).replace('{}', i + 1).replace('{}', STEPS.length)}</span>${i ? `<button type="button" data-t="back">${L(T.back)}</button>` : ''}<button type="button" class="primary" data-t="${last ? 'quit' : 'next'}">${L(last ? T.end : T.next)}</button></div>`;
  card.querySelector('h3').textContent = say(s.t); card.querySelector('p').textContent = say(s.p); delete veil.dataset.k; card.querySelector('.primary').focus({ preventScroll: true }); busy = false;
}
function stop() { if (!veil) return; cancelAnimationFrame(raf); veil.remove(); card.remove(); veil = card = null; at = -1; busy = false; root.classList.remove('tour'); closeAll(); before?.focus?.({ preventScroll: true }); }
async function start() {
  if (veil) return; set('tour', '1'); $('#tourAngebot')?.remove(); before = document.activeElement; if (before && before !== document.body) before.blur(); const m = $('#moreMenu'); if (m) m.open = false; $('#hSchleier.auf')?.click();
  root.classList.add('tour'); veil = document.createElement('div'); veil.id = 'tourSchleier'; card = document.createElement('div'); card.id = 'tourKarte'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'tourT'); card.setAttribute('aria-describedby', 'tourP');
  card.innerHTML = `<h3 id="tourT">${L(T.menu)}</h3><p id="tourP">${L(T.load)}</p>`; document.body.append(veil, card); card.style.cssText = `left:${(innerWidth - card.offsetWidth) / 2}px;top:${innerHeight / 3}px`; veil.innerHTML = '<svg width="100%" height="100%"><path class="dunkel" d="M0,0H9999V9999H0z"/></svg>';
  card.addEventListener('click', e => { const k = e.target.closest('[data-t]')?.dataset.t; if (k === 'quit') stop(); else if (k === 'next') show(at + 1); else if (k === 'back') show(at - 1); });
  $('nav [data-tab=read]')?.click(); if (!word() || !word().getClientRects().length) { try { await window.__springe('Genesis 1:1'); } catch { /* unten geprüft */ } } if (!await until(() => word()?.getClientRects().length && num(), 20000)) return stop(); if (!veil) return; await wait(300); await show(0); if (veil) loop();
}
addEventListener('keydown', e => { if (!veil) return; if (e.key === 'Tab') { const b = [...card.querySelectorAll('button')], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length]?.focus(); } }, true);
window.__tour = { start, esc: () => !!veil && (stop(), true), // Escape: page.js, vor den Fenstern der App
   text: () => L(T.menu) };
// Angebot auf der Startseite: nur beim ersten Besuch, nicht über einen Vers-Link; verschwindet, sobald ein Text offen ist
async function offer() {
  if (get('tour') || location.hash.length > 1 || (await until(() => $('#tree .lib-item'), 60000)) == null) return; await wait(500); if ($('#recent')?.children.length || $('#rOut .row')) { set('tour', '0'); return; }
  const d = document.createElement('div'); d.id = 'tourAngebot'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', L(T.askT)); d.dir = lang() === 2 ? 'rtl' : 'ltr'; d.innerHTML = `<b></b><p></p><div><button type="button" class="primary">${L(T.go)}</button><button type="button">${L(T.no)}</button></div>`; d.querySelector('b').textContent = L(T.askT); d.querySelector('p').textContent = L(T.askP);
  const [a, b] = d.querySelectorAll('button'); a.onclick = start; b.onclick = () => { set('tour', '0'); d.remove(); }; document.body.append(d);
  const w = setInterval(() => { if (!d.isConnected) clearInterval(w); else if ($('#rOut .row')) { d.remove(); clearInterval(w); const n = +(get('tourGesehen') || 0) + 1; set('tourGesehen', n); if (n > 2) set('tour', '0'); } }, 500);
}
offer();
})();
