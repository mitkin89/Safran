// Verweise auf altorientalische Texte in Kommentaren: „ANET 321“ und „COS 2.28“ führen zum COS-Text im Reiter „ANET“ (Seiten nach der Konkordanz in anet-data.js);
// in „Urim“ auch die Namen bekannter Texte (Gesetze Hammurabis, Gilgamesch …). Dazu die Bilder zu „Urim“ (vfv-bilder.js).
window.LibraryUmwelt = (() => {
'use strict';
const ANET = /\bANET(?:S|[²³]|[23](?=[\s,]))?[,:]?\s*(?:(?:pp?|S)\.\s*)?(\d{1,3})(?!\d)[a-dA-D]?(?:\s*[-–]\s*(\d{1,3})(?!\d))?/g, COS = /\bCOS\s+(?:(\d)\.(\d{1,3}[A-Z]?)|(I{1,3}|IV)[,:]?\s*(?:Nr\.|no\.)\s*(\d{1,3}[A-Z]?))(?![\d])/g;
// [Muster, COS-Nummer, Bedingung für den Absatz]: ohne Bedingung ist der Name eindeutig
// COS 1.32 bietet nach unserem Register die ältere Berliner Gruppe; Sichem steht nur in der jüngeren Brüsseler: dort kein Verweis
const NOT_E6 = /^(?![^]*Brüsseler Gruppe)/;
const LAW = /§|Gesetz|Kodex|Recht/, NAMES = [
  [/Enuma Elisch/, '1.111'], [/Gilgamesch/, '1.132'], [/Atrahasis/, '1.130'], [/Adapa/, '1.129'], [/A[qk]hat/, '1.103'], [/\bKeret\b/, '1.102'], [/Baal-Epos/, '1.86'],
  [/Hammurabis?\b/, '2.131', LAW], [/Eschnunna/, '2.130', LAW], [/Lipit-Ischtar/, '2.154', LAW], [/Ur-Nammu/, '2.153', LAW], [/hethitische[nrs]? (?:Gesetz|Recht)\w*/i, '2.19'], [/mittelassyrische[nrsm]? (?:Gesetz|Recht)\w*/i, '2.132'],
  [/Mescha\b/, '2.23', /Moab/], [/Schiloach-(?:Tunnel|Inschrift)|Siloa(?:m|h-Tunnel)/, '2.28'], [/Kalender von Geser/, '2.85'], [/Kuntillet Adschrud/, '2.47A', /Inschrift|Krug|Krüge|segne/], [/Ketef Hinnom/, '2.83'], [/Deir Alla/, '2.27', /Bile?am/], [/Tel Dan/, '2.39', /Inschrift|Stele/],
  [/Kadesch-Gedicht/, '2.5A'], [/Merenptahs?/, '2.6', /Stele|Inschrift/i], [/Sinuhe/, '1.38'], [/zwei Brüdern/, '1.40', /ägypt/i], [/Amenemope/, '1.47'], [/Anastasi VI\b/, '3.5'], [/Anastasi V\b/, '3.4'], [/Hymnus an den Sonnengott/, '1.28', /Echnaton|Aton\b|einen Nil/],
  [/Sfire/, '2.82'], [/Asarhaddons? /, '4.36', /Vertr[aä]g/], [/Assurniraris/, '4.34', /Vertr[aä]g/], [/Idrimi/, '1.148'], [/Mursilis?/, '1.60', /Gebet|Pest|Seuche/], [/Sargons? von Akkad/, '1.133', /Korb|Körbchen|Kästchen|Schilf/], [/Mutter des babylonischen Königs Nabonid/, '1.147'], [/assyrische[nr]? Königsliste/i, '1.135'], [/Ja[vw]ne-Jam|Mezad Chascha[vw]jahu/, '3.41'],
  [/Ächtungstexten?/, '1.32', NOT_E6], [/Sanehat/, '1.38'], [/Neferti\b/, '1.45'], [/Anastasi III\b/, '3.3'], [/Anastasi I\b/, '3.2'], [/Totenbuchs?\b/, '2.12', /125|beteuert/], [/Hymnus auf den Sonnengott Schamasch/, '1.117'],
  [/Schöpfungsepos/, '1.111', /babylonisch/i], [/Enmerkar\b/, '1.170', /Aratta/], [/Urukaginas?\b/, '2.152'], [/Edikts? (?:des (?:babylonischen )?Königs )?Ammisaduqas?/, '2.134'], [/Nabonid\b/, '2.123A', /Haran/],
  [/Hohepriesterin/, '1.122', /Emar/], [/hethitische Dienstanweisung/, '1.83'], [/hethitisches Ritual, das eine Gottheit in ihr neues Heiligtum/, '1.70'], [/Kurunta\b/, '2.18'],
  [/Karatepe/, '2.31'], [/Zakkurs?\b/, '2.35'], [/Achirams?\b/, '2.55', /Byblos|Inschrift/], [/Panammuwas?\b/, '2.37', /siebzig|Bar-Zur/], [/Jaudi\b/, '2.37', /siebzig/], [/Arslan Tasch/, '2.86', /Amulett|Dämon|phönizischen Inschrift/],
  [/(?:Brief|Keilschrifttext) aus Taanach/, '4.79A', /Vorzeichen|Finger/], [/Keilschrifttext aus Taanach/, '4.79D', /Bewaffnete/], [/Opferliste aus Marseille/, '1.98'],
  [/Abdi-Cheba/, '3.92A', /Amarna|Brief/], [/Labaja/, '3.92G', /Amarna|Brief/], [/hethitische[nrs]? (?:Staats)?[Vv]ertr[äa]ge?[ns]?\b(?! \(Tud)/i, '2.17B'],
  // weitere Texte, auf die Sarna, Kitchen, Olam ha-Tanach u. a. anspielen, ohne den üblichen Namen zu nennen: Umschreibung + Bedingung
  [/Merikare/, '1.35'], [/Ptah von Memphis/, '1.15'], [/Mahnworten?“/, '1.42', /ägyptisch/], [/Elkunirsa/, '1.55'], [/Telipinu/, '1.76'], [/Hattusili III\./, '1.77', /Traum|Träume/], [/Mursili II\./, '2.16', /Feldzüge/],
  [/Emar/, '1.123', /alle sieben Jahre|salbte man bei Festen Steine/], [/hethitische Anweisungen an Tempelleute/, '1.83'], [/babylonische Chronik/, '1.137'], [/Gudeas?\b/, '2.155', /Tempel|Bauinschrift/],
  [/Eschmunasars?/, '2.57'], [/Tabnit/, '2.56'], [/Kilamuwa/, '2.30'], [/Asitawadda/, '2.31'], [/phönizische/i, '2.31', /Schöpfer der Erde/], [/Jehawmilk/, '2.32'], [/Jechimilk/, '2.29'], [/Bar-Hadad/, '2.33', /Stele/],
  [/Tell Fecherije/, '2.34'], [/assyrisch-aramäischen Inschrift/, '2.34'], [/ammonitischen? Inschrift(?![\p{L}])/iu, '2.25'], [/Inschrift aus (?:der Philisterstadt )?Ekron/, '2.42'], [/Inschrift/, '2.42', /Ekron ist (?:durch|nach) einer? Inschrift/],
  [/Granatapfel/, '2.48', /Elfenbein im Israel-Museum|Inschrift auf dem Granatapfel/], [/aramäischer Vertrag aus dem 8\.|Vertragsinschrift des 8\./, '2.82'], [/aramäischen Brief von 419 v\./, '3.46'],
  [/Stein von Kurkh/, '2.113A'], [/Salmanassar III\./, '2.113A', /Achaw, den Israeliten|Waffen im Meer/], [/Salmanassar III\./, '2.113C', /Hasaël/], [/assyrische Darstellung/, '2.113F', /Jehu/], [/Sanherib/, '2.119B', /König von Aschkelon/], [/assyrischer Text/, '2.119D', /Aseka/], [/Sargons II\./, '4.42', /Wettergott Adad/],
  [/Thutmosis III\./, '2.2B', /Sternschnuppe/], [/Thutmosis III\./, '2.2A', /Megiddo|Lederrolle/], [/Schlacht (?:bei|von) Kadesch/, '2.5B'],
  [/ägyptischen Liste semitischer Sklaven|Papyrus aus dem 18\. Jahrhundert v\./, '3.11'], [/ägyptischer Papyrus/, '3.5', /Hirten aus Edom/], [/Grenzbeamter/, '3.5', /edomitische Hirten/], [/Hirten aus Edom ins Nildelta/, '3.5'],
  [/ägyptischen Brief/, '3.4', /entlaufene Sklaven/], [/ägyptischer Papyrus/, '3.4', /zwei Sklaven/], [/Arad/, '3.43A', /Kittäer/], [/Arad/, '3.43K', /Kina stehen|„Anhöhe“/], [/EA 185/, '4.84'],
  [/ägyptischen? Texten? des (?:19\.|frühen 2\.)/i, '1.32'],
  [/Ugarit/, '1.103', /keinen Tau und keinen Regen/], [/Ugarits?/, '1.86', /Anat vernichtet|sechs Tage lang|Haus(?:es)? für Baal|Baal habe kein Haus|Baals Palast|Boten des Meeresgottes|Bote Baals|Baal in die Unterwelt|Baal ist tot|toten Baal|El um Baal|Sohn Baal tot|graues Haar|ewiges Königtum|Baal-Dichtung|Baals heiliger Berg|Baal den Berg Zafon|Stimme in den Wolken|deinen Feind, Baal|Palast des (?:Wettergottes|Baal)|Honig fließen|Wolkenreiter|„Fürst Meer“|Blut ihrer Feinde|Athtar|gegen den Meergott|Wo ist der Fürst|Köpfe und Hände|Baal die Erde|die Feinde Baals|Götterfamilie siebzig Söhne|der seine Stimme erhebt/],
];
const ROMAN = { I: 1, II: 2, III: 3, IV: 4 };
const spans = s => [...String(s || '').matchAll(/(\d+)(?:\s*-\s*(\d+))?/g)].map(m => [+m[1], +(m[2] || m[1])]);
let index = null;
// COS-Texte zu einer ANET-Seite; bei einem Bereich zuerst die Texte, die genau dort stehen, dann die engeren vor den weiteren
function byPage(docs, from, to = from) {
  if (to < from) to = +(String(from).slice(0, -String(to).length) + to); // „60–2“ = 60–62
  index ||= Object.entries(docs).flatMap(([id, d]) => spans(d[3]).map(x => [id, ...x]));
  const best = new Map();
  for (const [id, a, b] of index) if (a <= to && b >= from) { const d = Math.abs(a - from) + Math.abs(b - to); if (!best.has(id) || best.get(id) > d) best.set(id, d); }
  const l = [...best].sort((x, y) => x[1] - y[1]); return (to > from && l.length && !l[0][1] ? l.filter(x => !x[1]) : l).map(x => x[0]);
}
// Fundstellen in einem Textstück: [Anfang, Ende, COS-Nummern]
function literal(text, docs) {
  const out = [];
  for (const m of text.matchAll(ANET)) { const ids = byPage(docs, +m[1], m[2] ? +m[2] : +m[1]).filter(id => id !== '1.32' || NOT_E6.test(text)); if (ids.length) out.push([m.index, m.index + m[0].length, ids.slice(0, 5)]); }
  for (const m of text.matchAll(COS)) { const id = m[1] ? m[1] + '.' + m[2] : ROMAN[m[3]] + '.' + m[4], hit = docs[id] ? [id] : Object.keys(docs).filter(k => k.startsWith(id) && /^[A-Z]$/.test(k.slice(id.length))).sort().slice(0, 5); if (hit.length) out.push([m.index, m.index + m[0].length, hit]); }
  return out.sort((a, b) => a[0] - b[0]);
}
// Namen in „Urim“: je Absatz jeder Text einmal
function named(text, para, seen) {
  const out = [];
  for (const [re, id, cond] of NAMES) { if (seen.has(id) || (cond && !cond.test(para))) continue; const m = re.exec(text); if (!m || out.some(o => m.index < o[1] && m.index + m[0].length > o[0])) continue; seen.add(id); out.push([m.index, m.index + m[0].trimEnd().length, [id]]); }
  return out.sort((a, b) => a[0] - b[0]);
}
function create(host) {
  const { esc, t } = host, $$ = s => host.$$(s), docs = () => window.ANET_DATA && window.ANET_DATA.docs;
  const need = () => docs() ? Promise.resolve() : window.loadScript('anet-data.js', () => window.ANET_DATA);
  const tip = id => { const d = docs() && docs()[id]; return `COS ${id}${d ? ' · ' + d[0] + (d[3] ? ' · ANET ' + d[3] : '') : ''}`; };
  function wrap(node, hits) {
    const s = node.nodeValue, f = document.createDocumentFragment(); let at = 0;
    for (const [a, b, ids] of hits) {
      f.append(s.slice(at, a)); const l = document.createElement('a'); l.className = 'umRef'; l.dataset.cos = ids[0]; l.title = tip(ids[0]); l.textContent = s.slice(a, b); f.append(l); at = b;
      if (ids.length > 1) for (const id of ids) { const c = document.createElement('a'); c.className = 'umRef umMore'; c.dataset.cos = id; c.dataset.l = id; c.title = tip(id); c.setAttribute('aria-label', tip(id)); f.append(c); } // Zahl nur als Zeichen (CSS): der kopierte Text bleibt der des Kommentars
    }
    f.append(s.slice(at)); node.replaceWith(f);
  }
  function walk(root, find) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), ns = [];
    while (w.nextNode()) if (!w.currentNode.parentElement.closest('a, button, figure')) ns.push(w.currentNode);
    for (const n of ns) { const h = find(n.nodeValue); if (h.length) wrap(n, h); }
  }
  function mark() {
    const cs = $$('#cmtBody .cmt').filter(c => !c.dataset.um && /\b(?:ANET|COS)/.test(c.textContent)); if (!cs.length) return;
    need().then(() => { for (const c of cs) if (!c.dataset.um) { c.dataset.um = '1'; for (const ct of c.querySelectorAll('.ct')) walk(ct, s => /ANET|COS/.test(s) ? literal(s, docs()) : []); } }).catch(() => {});
  }
  // „Urim“: Absätze sind schon getrennt (library-schlagworte.js); segs = [[Element, Text]]
  function paragraphs(segs, book, chap) {
    for (const [el, text] of segs) if (!el.dataset.um) { el.dataset.um = '1'; const seen = new Set(); walk(el, s => named(s, text, seen)); }
    const start = s => s.replace(/^[\s•◦–·]+/, '');
    for (const p of ((window.VFV_ORTE || {})[book] || {})[chap] || []) { // 🗺 am Absatz: Karte mit den Orten, um die es darin geht
      const seg = segs.find(([, text]) => start(text).startsWith(p.a)); if (!seg || seg[0].querySelector('.vfOrt')) continue;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'vfOrt'; b.textContent = '🗺'; b._orte = p.o; b._titel = `${book} ${chap}`;
      b.title = t('Auf der Karte zeigen: {}', p.o.map(([n, k]) => n + (window.__mapUrimUnsure && window.__mapUrimUnsure(k) ? ' (?)' : '')).join(', ')); b.setAttribute('aria-label', b.title);
      const at = seg[0].querySelector('.vfTag'); if (at) at.parentElement.before(' ', b); else { const br = seg[0].querySelector('br'); if (br) br.before(' ', b); else seg[0].append(' ', b); }
    }
    const pics = ((window.VFV_BILDER || {})[book] || {})[chap]; if (!pics) return;
    for (const p of pics) {
      const seg = segs.find(([, text]) => text.replace(/^[\s•◦–·]+/, '').startsWith(p.a)); if (!seg || seg[0].querySelector('figure')) continue;
      const g = document.createElement('figure'); g.className = 'vfBild';
      g.innerHTML = `<img src="vfv-bilder/${encodeURIComponent(p.f)}" alt="${esc(p.t)}" loading="lazy"><figcaption>${esc(p.t)}<small>${p.l ? esc(p.q).replace(/CC [A-Z0-9 .-]+\d/, m => `<a class="anExt" data-url="${esc(p.l)}">${m}</a>`) : esc(p.q)} · <a class="anExt" data-url="${esc(p.u)}">${esc(t('Quelle'))}</a></small></figcaption>`;
      seg[0].append(g);
    }
  }
  document.addEventListener('safran:commentary', mark);
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a.umRef'); if (!a) return; e.preventDefault(); e.stopPropagation(); host.show('cos:' + a.dataset.cos); }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.vfOrt'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (window.__mapOpenUrim) window.__mapOpenUrim(b._titel, b._orte); }, true);
  return { mark, paragraphs };
}
return { create, byPage, literal, named, NAMES };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = window.LibraryUmwelt;
