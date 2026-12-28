// Werkzeug „ANET“: altorientalische Parallelen zum Kapitel – Randverweise aus „The Context of Scripture“ (COS I–IV)
// mit eigenem Stichwort, Art des Bezugs, Fundstelle im Band und der ANET-Seite (Konkordanz). Daten: anet-data.js (lazy).
// Dazu TUAT/TUAT.NF: wo derselbe Text deutsch steht (Konkordanz), Bibelstellen, die TUAT selbst nennt, und der Katalog aller
// TUAT-Texte („Alle Texte“). Daten: tuat-data.js (lazy, nur Verweisdaten).
window.LibraryAnet = (() => {
'use strict';
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
function create(host) {
  const $ = s => host.$(s), $$ = s => host.$$(s), esc = s => host.esc(s);
  let loading = null, cur = { key: '', verse: null }, whole = true, scrolled = '', catalog = false, cosView = '', art = '', qChap = '', qCat = '', legend = false, grp = 'vers';
  try { grp = localStorage.getItem('anGroup') === 'text' ? 'text' : 'vers'; } catch { /* ohne Speicher */ }
  const TANAKH = new Set('Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,I Samuel,II Samuel,I Kings,II Kings,Isaiah,Jeremiah,Ezekiel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Psalms,Proverbs,Job,Song of Songs,Ruth,Lamentations,Ecclesiastes,Esther,Daniel,Ezra,Nehemiah,I Chronicles,II Chronicles'.split(','));
  const data = () => (window.ANET_DATA && window.TUAT_DATA) ? window.ANET_DATA : null;
  const tuat = () => window.TUAT_DATA || { t: {}, c: {}, r: {} };
  const script = (src, ready) => window.loadScript(src, ready); // gemeinsamer Nachlader (load-script.js)
  function load() {
    if (data() && window.ANET_SITES && window.TUAT_SITES && window.ANET_SITE_SOURCES) return Promise.resolve(data());
    if (!loading) loading = Promise.all([script('anet-data.js', () => window.ANET_DATA), script('tuat-data.js', () => window.TUAT_DATA), script('anet-sites.js', () => window.ANET_SITES), script('tuat-sites.js', () => window.TUAT_SITES), script('anet-site-sources.js', () => window.ANET_SITE_SOURCES), script('anet-reads.js', () => window.ANET_READS).catch(() => null), script('anet-en.js', () => window.ANET_EN).catch(() => null), I18N.lang !== 'de' ? script('tuat-en.js', () => window.TUAT_EN).catch(() => null) : null, script('anet-context.js', () => window.ANET_CTX).catch(() => null)]).then(data);
    return loading;
  }
  function textSites(cosIds=[],tuIds=[]){
    const by=new Map();
    const add=(rows,id)=>{for(const [de,en,lon,lat,sure]of rows||[]){
      const key=lon+','+lat,place=by.get(key)||{name:I18N.lang==='de'?de:en,lon,lat,ids:new Set(),uncertain:false};
      place.ids.add(id);place.uncertain ||= !sure;by.set(key,place);
    }};
    cosIds=new Set(cosIds);
    for(const id of cosIds)add(window.ANET_SITES?.[id],'COS '+id);
    for(const id of new Set(tuIds)){
      const linked=tuText(id)?.[7]||[],direct=window.TUAT_SITES?.[id];
      if(direct?.length)add(direct,linked.length===1?'COS '+linked[0]:'TUAT '+id);
      else for(const c of linked)add(window.ANET_SITES?.[c],'COS '+c);
    }
    return [...by.values()];
  }
  // Fundorte stehen nicht mehr an jedem Eintrag: ein roter Punkt am Kartenknopf oben zeigt, dass es Orte gibt (markMap); hier nur ⓘ und 📖
  function siteButtons(cosIds=[],tuIds=[]){
    const sites=textSites(cosIds,tuIds);
    return (sites.length?siteSources(cosIds,tuIds):'')+readLinks(cosIds,tuIds);
  }
  // Lesetexte unter den Nachweisen: nur Links, die zu einem bestimmten Text führen (Übersetzung bzw. Umschrift), als eigener Knopf 📖
  const READ=[[/^https:\/\/etcsl\.orinst\.ox\.ac\.uk\/(.*\/tr\d+\.htm|proverbs\/t\.[\d.]+\.html)/,'ETCSL','Englische Übersetzung (ETCSL)'],[/^https:\/\/oracc\.museum\.upenn\.edu\/.+\/[PQX]\d{6}/,'Oracc','Umschrift und englische Übersetzung (Oracc)'],
    [/^https:\/\/elephantine\.smb\.museum\/objects\/object\.php\?o=\d+/,'Elephantine','Umschrift und Übersetzung (Elephantine-Datenbank, Berlin)'],[/^https:\/\/cdli\.earth\/artifacts\/\d+/,'CDLI','Umschrift (CDLI), selten mit Übersetzung'],[/^https:\/\/tla\.digital\//,'TLA','Text im Thesaurus Linguae Aegyptiae']];
  // Altaramäische Inschriften im Comprehensive Aramaic Lexicon (Umschrift, Wörter mit Lexikon verknüpft; geprüft 2026-12-02)
  const CAL_T=(f,sub)=>'https://cal.huc.edu/get_a_chapter.php?file='+f+(sub?'&sub='+sub:'')+'&cset=T';
  const CAL={'2.82':[['Sefire I',CAL_T(13200,222)],['Sefire II',CAL_T(13200,223)],['Sefire III',CAL_T(13200,224)]],'2.33':[['Bar-Hadad',CAL_T(13200,201)]],'2.35':[['Zakkur',CAL_T(13200,202)]],
    '2.38':[['Bar-Rakib',CAL_T(13200,216)]],'2.34':[['Tell Fekheriye',CAL_T(11200,2)]],'2.39':[['Tel Dan',CAL_T(13250)]],
    // Nerab, Bukān und Elephantine/Saqqara (TAD) – Dateinummern aus CALs Textverzeichnis, Stichproben geprüft 2026-12-03 (Sam'alisches, also Hadad und Panamuwa, hat CAL nicht)
    '2.59':[['Nerab 2',CAL_T(13200,226)]],'3.89':[['Bukān',CAL_T(14200)]],'3.54':[['TAD A1.1',CAL_T(21550,101)]],
    ...Object.fromEntries([['3.46',1],['3.47',2],['3.48',3],['3.50',5],['3.51',7],['3.52',9],['3.53',10]].map(([c,n])=>[c,[['TAD A4.'+n,CAL_T(23550,400+n)]]])),
    ...Object.fromEntries([['3.59',1],['3.60',2],['3.61',3],['3.62',4],['3.63',6],['3.66',9]].map(([c,n])=>[c,[['TAD B2.'+n,CAL_T(23302,200+n)]]])),
    ...Object.fromEntries([['3.70',2],['3.74',6],['3.76',8],['3.77',9],['3.80',12]].map(([c,n])=>[c,[['TAD B3.'+n,CAL_T(23303,300+n)]]]))};
  // Lesetexte aus den eigenen Daten: Greßmann, AOT² (1926, deutsche Übersetzung) und Sachau 1911 (Text und Übersetzung), beide bei archive.org
  function ownReads(cos){
    const out=[],t=tuat();
    for(const [von,bis,titel] of (t.a||{})[cos]||[]){const u='https://archive.org/details/gtu_32400005669209_1/page/'+(von===1?'n14':von)+'/mode/1up';
      out.push('<a class="anExt anRead" data-url="'+esc(u)+'" title="'+esc(I18N.t('Deutsche Übersetzung: Greßmann, Altorientalische Texte zum Alten Testament, 2. Aufl. 1926')+' · '+titel+', '+I18N.t('S. {}',von===bis?von:von+'–'+bis))+'">📖 AOT²</a>');}
    const sa=((t.s||{})[cos]||{}).d||[];if(sa.length){const [l,n]=sa[0];const u='https://archive.org/details/aramaischepapyru01sach/page/'+n+'/mode/1up';
      out.push('<a class="anExt anRead" data-url="'+esc(u)+'" title="'+esc(I18N.t('E. Sachau, Aramäische Papyrus und Ostraka aus Elephantine, 1911 (Text und Übersetzung)')+' · '+l)+'">📖 Sachau</a>');}
    for(const [l,u] of CAL[cos]||[])out.push('<a class="anExt anRead" data-url="'+esc(u)+'" title="'+esc(I18N.t('Aramäischer Text in Umschrift (Comprehensive Aramaic Lexicon)')+' · '+l)+'">📖 CAL'+((CAL[cos]||[]).length>1?' '+esc(l.split(' ').pop()):'')+'</a>');
    return out;
  }
  function readLinks(cosIds=[],tuIds=[]){
    const data=window.ANET_SITE_SOURCES||{cos:{},tuat:{}};
    const entries=[...cosIds].map(id=>data.cos[id]).filter(Boolean);for(const id of tuIds)if(data.tuat[id])entries.push(data.tuat[id]);
    // TUAT-Einträge zeigen auch die Lesetexte ihres COS-Gegenstücks und ihre eigenen freien Editionen (CDLI, ETCSL, Oracc …)
    const allCos=[...new Set([...cosIds,...tuIds.flatMap(id=>tuText(id)?.[7]||[])])];
    const cand=[];for(const id of tuIds)for(const [l,u] of (tuText(id)?.[8]||[]))cand.push({url:u,label:l});
    for(const id of allCos)for(const [t] of tuRefs(id))for(const [l,u] of (t[8]||[]))cand.push({url:u,label:l}); // freie Editionen aus TUAT zuerst: ihre Beschriftung nennt die Textnummer (z. B. CDLI · EA 74)
    for(const entry of entries)for(const link of entry.links)cand.push(link);
    // Frei lesbare Ausgaben aus anet-reads.js: ETCSL/Oracc laufen durch die gemeinsame Erkennung, alle anderen bekommen ihren Kurznamen
    const extra=[];for(const id of [...allCos,...tuIds])for(const [short,ed,where,lang,url] of (window.ANET_READS||{})[id]||[]){const label=[ed,where].filter(Boolean).join(' · ');if(READ.some(([re])=>re.test(window.AnetExternal.current(url))))cand.push({url,label});else extra.push([short,label,lang,url]);}
    const seen=new Set(),hits=[],out=[];
    for(const link of cand){const url=window.AnetExternal.current(link.url),r=READ.find(([re])=>re.test(url));if(!r)continue;if(seen.has(url))continue;seen.add(url);hits.push([r,url,link.label]);}
    for(const [r,url,label] of hits){const same=hits.filter(h=>h[0]===r).length>1,sub=same?String(label).split(' · ').filter(x=>x&&!/^CDLI|^Oracc|^ETCSL|^P\d{6}$|—/.test(x))[0]||'':'';
      out.push('<a class="anExt anRead" data-url="'+esc(url)+'" title="'+esc(I18N.t(r[2])+' · '+label)+'">📖 '+esc(r[1])+(sub?' '+esc(sub):'')+'</a>');}
    const xseen=new Set();for(const [short,label,lang,url] of extra){if(xseen.has(url)||!window.AnetExternal.allowed(url))continue;xseen.add(url);
      out.push('<a class="anExt anRead" data-url="'+esc(url)+'" title="'+esc(I18N.t(lang==='Deutsch'?'Deutsche Übersetzung':lang==='Englisch'?'Englische Übersetzung':lang==='Umschrift'?'Umschrift':'Übersetzung')+' · '+label)+'">📖 '+esc(short)+'</a>');}
    for(const id of allCos)out.push(...ownReads(id));
    return out.length?' '+out.join(' '):'';
  }
  function siteSources(cosIds=[],tuIds=[]){
    const data=window.ANET_SITE_SOURCES;if(!data)return '';
    const entries=[...cosIds].map(id=>data.cos[id]).filter(Boolean);
    for(const id of tuIds){
      if(data.tuat[id])entries.push(data.tuat[id]);
      else for(const cos of tuText(id)?.[7]||[])if(data.cos[cos])entries.push(data.cos[cos]);
    }
    if(!entries.length)return '';
    const links=new Map(),priority={findspot:0,edition:1,research:2,coordinates:3};let incomplete=false;
    for(const entry of entries){incomplete ||= !!entry.missing.length;for(const link of entry.links){const old=links.get(link.url);if(!old||priority[link.kind]<priority[old.kind])links.set(link.url,link);}}
    const headings={findspot:'Fundortnachweis',edition:'Textedition / Katalog',research:'Weitere Literatur'};
    return ' <details class="anSources anInfo"><summary title="'+esc(I18N.t('Quellen zur Ortszuordnung'))+'" aria-label="'+esc(I18N.t('Quellen zur Ortszuordnung'))+'">ⓘ</summary>'+(incomplete?'<p class="muted">'+esc(I18N.t('Für mindestens einen Fundort fehlt noch ein konkreter Objekt- oder Katalognachweis. Koordinatenquellen belegen nur den Ort.'))+'</p>':'')+Object.entries(headings).map(([kind,label])=>{
      const rows=[...links.values()].filter(x=>x.kind===kind).map(x=>({...x,url:window.AnetExternal.current(x.url)}));if(!rows.length)return '';
      return '<div class="anSourceGroup"><b>'+esc(I18N.t(label))+'</b><ul>'+rows.map(x=>'<li><a class="anExt" href="'+esc(x.url)+'" data-url="'+esc(x.url)+'">'+esc(x.label)+' ↗</a>'+(x.provenience?' <small>'+esc(x.provenience)+'</small>':'')+'</li>').join('')+'</ul></div>';
    }).join('')+'</details>';
  }
  // Kapitel des aktuellen Abschnitts: „Genesis 1“ oder null (nur Bücher des Tanach mit Kapitelzählung)
  function chapterKey() {
    const v = host.view; if (!v || !v.group || v.sres || !v.sections) return null;
    const s = v.sections[v.idx], chap = s && host.apChap(s);
    return TANAKH.has(v.group.title) && /^\d+$/.test(chap || '') ? v.group.title + ' ' + chap : null;
  }
  const covers = (e, v) => v == null || e[0] === 0 || (e[0] <= v && v <= e[1]);
  // Einträge eines Kapitels (optional nur die, die einen Vers berühren); null = Daten noch nicht geladen
  function entries(key, v) { const d = data(); if (!d) return null; return (d.refs[key] || []).filter(e => covers(e, v)); }
  // Suchvergleich: ohne Diakritika, sch/sh/š → s, ß → ss, ä/ae usw. gleich
  const has = (hay, q) => window.AnetExternal.has(hay, q);
  const fold = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/sch|sh/g, 's').replace(/[ʾʿ'’`]/g, '').replace(/ḫ|kh/g, 'h');
  const docOf = id => (data()?.docs[id]) || ['', '', '', '', '', 0];
  const verseLabel = e => e[0] === 0 ? I18N.t('ganzes Kapitel') : e[1] === 999 ? I18N.t('ab V. {}', e[0]) : e[1] > e[0] ? `${e[0]}–${e[1]}` : String(e[0]);
  // Sprachen und Bände verständlich machen
  const LANG_DE = { Akkadian: 'Akkadisch', Sumerian: 'Sumerisch', 'West Semitic': 'Westsemitisch', Egyptian: 'Ägyptisch', Mari: 'Mari', Hittite: 'Hethitisch', Anatolian: 'Anatolisch' };
  const langName = l => (I18N.lang === 'de' ? LANG_DE[l] : '') || l;
  const VOL = ['', 'Canonical Compositions', 'Monumental Inscriptions', 'Archival Documents', 'Supplements'];
  // Siglen von Editionen und Sammlungen (Katalog, Stellenangaben) – Erklärung beim Darüberfahren
  const SIGLA = {
    KTU: 'Keilalphabetische Texte aus Ugarit (Dietrich/Loretz/Sanmartín)', CTA: 'Corpus des tablettes en cunéiformes alphabétiques (Herdner)', RS: 'Ras Schamra (Ugarit), Fundnummer',
    BM: 'British Museum, London, Inventarnummer', VAT: 'Vorderasiatisches Museum Berlin, Tontafel-Inventarnummer', AO: 'Louvre, Antiquités orientales, Inventarnummer',
    YBC: 'Yale Babylonian Collection', NBC: 'Nies Babylonian Collection (Yale)', MLC: 'Morgan Library Collection (Yale)', CBS: 'University Museum Philadelphia, Babylonian Section', IM: 'Iraq Museum, Bagdad',
    CTH: 'Catalogue des textes hittites (Laroche)', KUB: 'Keilschrifturkunden aus Boghazköi', KBo: 'Keilschrifttexte aus Boghazköi', HCCT: 'Hittite Cuneiform Tablets from Chicago',
    EA: 'El-Amarna-Briefe (Zählung nach Knudtzon)', AlT: 'Alalach-Tafeln (Wiseman)', 'Emar VI': 'Arnaud, Recherches au pays d’Aštata. Emar VI', ARM: 'Archives royales de Mari', FM: 'Florilegium Marianum (Mari)', 'A.': 'Mari, Inventarnummer', 'M.': 'Mari, Inventarnummer',
    KAI: 'Kanaanäische und aramäische Inschriften (Donner/Röllig)', CIS: 'Corpus Inscriptionum Semiticarum', RES: 'Répertoire d’épigraphie sémitique', Mur: 'Wadi Murabbaʿat (DJD II)',
    'P. Oxy.': 'Papyri aus Oxyrhynchos', 'P. Oxy': 'Papyri aus Oxyrhynchos', 'P. Cair.': 'Papyrus im Ägyptischen Museum Kairo', 'P. Polit.': 'Papyri aus dem Politeuma der Juden von Herakleopolis', 'P. Tebt.': 'Tebtynis-Papyri',
    'P. Ent.': 'Enteuxeis-Papyri (Guéraud)', 'P. Lond.': 'Greek Papyri in the British Museum', 'P. Mich.': 'Michigan-Papyri', 'P. Giss.': 'Gießener Papyri', 'P. Brem.': 'Bremer Papyri', 'P. Heid.': 'Heidelberger Papyri',
    'P. Oslo': 'Papyri Osloenses', 'P. Gurob': 'Papyri aus Gurob', 'P. Hal.': 'Hallenser Papyri', 'P. Strasb.': 'Straßburger Papyri', 'P. Ryl.': 'Rylands-Papyri (Manchester)', 'P. Flor.': 'Papiri Fiorentini',
    'P. Gen.': 'Genfer Papyri', 'P. Chic.': 'Chicago-Papyri', 'P. Hib.': 'Hibeh-Papyri', 'P. Petaus': 'Papyri aus dem Archiv des Petaus', 'P. Hamb.': 'Hamburger Papyri',
    UPZ: 'Urkunden der Ptolemäerzeit (Wilcken)', BGU: 'Berliner Griechische Urkunden', CPR: 'Corpus Papyrorum Raineri (Wien)', PSI: 'Papiri della Società Italiana', SB: 'Sammelbuch griechischer Urkunden aus Ägypten',
    'Cyl.': 'Zylinder', 'Col.': 'Kolumne', 'Rs.': 'Rückseite', 'Vs.': 'Vorderseite',
  };
  const SIG_RE = new RegExp('(^|[\\s(;,·])(' + Object.keys(SIGLA).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?=[\\s\\d.,;)]|$)', 'g');
  const abbrHtml = txt => esc(txt).replace(SIG_RE, (m0, pre, k) => `${pre}<abbr title="${esc(sigT(k))}">${k}</abbr>`);
  // Englische Oberfläche: eigene Stichwörter, Arten und Siglen-Erklärungen aus anet-en.js
  const EN = () => (I18N.lang !== 'de' && window.ANET_EN) || null;
  const kwT = w => (w && EN()?.kw[w]) || w || '';
  const kindT = w => (w && EN()?.kind[w]) || w || '';
  const sigT = k => EN()?.sig[k] || SIGLA[k];
  // TUAT-Titel: in der englischen Oberfläche eigene Übertragung aus tuat-en.js, sonst der deutsche Titel
  // „Anm. 3“ (TUAT-Fußnote) und Belegangaben „…, S. 5, Einleitung“ / „…, Register“ für die englische Oberfläche
  const noteT = n => !n || I18N.lang === 'de' ? n || '' : n.replace(/^Anm\./, 'n.');
  const proofT = p => !p || I18N.lang === 'de' ? p || '' : p.replace(/, S\. (\d)/g, ', p. $1').replace(/, Einleitung$/, ', introduction').replace(/, Register$/, ', index');
  const tuTitle = t => (t && I18N.lang !== 'de' && window.TUAT_EN?.[t[2]]) || (t && t[2]) || '';
  const marke = m => !m || m === 'keine' ? '' : m; // „keine“ = der Randverweis nennt keine Stelle im Text
  const markeText = m => { m = marke(m); const n = /^\((\d+)\)$/.exec(m); return n ? I18N.t('Stelle {}', n[1]) : m; };
  // Fundstelle als Teile mit Erklärung beim Darüberfahren; where() liefert dieselbe Angabe als Text (zum Kopieren)
  function whereParts(e) {
    const d = docOf(e[2]), out = [];
    out.push([`COS ${ROMAN[d[5]] || ''}, ${I18N.t('S. {}', e[3])}`, I18N.t('The Context of Scripture, Bd. {}: {}', ROMAN[d[5]] || '?', VOL[d[5]] || '')]);
    if (e[4]) out.push([I18N.t('Rand {}', e[4]) + (e[5] && e[5] !== 'Einleitung' ? ` (${I18N.t(e[5])})` : ''), I18N.t('Randverweis „{}“ auf dieser COS-Seite', e[4]) + (e[5] === 'rechts' ? ', ' + I18N.t('rechte Randspalte') : e[5] === 'links' ? ', ' + I18N.t('linke Randspalte') : '')]);
    if (e[5] === 'Einleitung') out.push([I18N.t('Einleitung'), I18N.t('Verweis in der Einleitung zum Text')]);
    if (marke(e[6])) out.push([markeText(e[6]), /^\(\d+\)$/.test(e[6]) ? I18N.t('Abschnitt bzw. Zeile im COS-Text') : I18N.t('Stelle im Originaltext (Tafel, Kolumne, Zeile)')]);
    return out;
  }
  const where = e => whereParts(e).map(x => x[0]).join(' · ');
  const whereHtml = e => whereParts(e).map(([t, tip]) => `<span title="${esc(tip)}">${abbrHtml(t)}</span>`).join(' · ');
  // kurz für die Liste: nur Band und Seite; Rand und Stelle im Hinweis beim Darüberfahren
  const whereShort = e => { const ps = whereParts(e); return `<span title="${esc(ps.map(([t, tip]) => t + ' – ' + tip).join('\n'))}">${abbrHtml(ps[0][0])}</span>`; };
  // TUAT: Fundstelle eines Textes („TUAT III/4, S. 646“) und Link zur Hethitologie-Konkordanz bei CTH-Nummern
  const tuText = id => tuat().t[id] || null;
  const tuWhere = t => `${t[0]}, ${I18N.t('S. {}', t[1])}`;
  // Links zu freien Editionen (hethiter.net, ETCSL, ORACC, CDLI): [[Beschriftung, URL], …]
  const EXT = { test: url => window.AnetExternal.allowed(url) };
  const extLinks = t => (t[8] || []).filter(([, u]) => EXT.test(u) && !READ.some(([re]) => re.test(window.AnetExternal.current(u)))) // was als 📖 erscheint, steht nicht noch einmal als ↗.map(([l, u]) => `<a class="anExt" data-url="${esc(u)}" title="${esc(u)}">${esc(l)} ↗</a>`).join(' · ');
  const tuSeries = b => /^TUAT\.NF/.test(b) ? I18N.t('Texte aus der Umwelt des Alten Testaments, Neue Folge') : /^TUAT EL/.test(b) ? I18N.t('Texte aus der Umwelt des Alten Testaments, Ergänzungslieferung') : I18N.t('Texte aus der Umwelt des Alten Testaments');
    const tuRefs = cos => (tuat().c[cos] || []).map(([id, part]) => [tuText(id), part, id]).filter(x => x[0]);
  function tuLine(cos, inline = false) { // „deutsch: TUAT III/4, S. 646 (Auszug)“ – Klick zeigt den Text im Katalog; darunter getrennt die freien Editionen
    const refs = tuRefs(cos);
    const xs = refs.map(([t, part, id]) => `<a class="anTuRef" data-tu="${esc(id)}" title="${esc([tuSeries(t[0]), tuTitle(t), t[3]].filter(Boolean).join(' · ') + ' – ' + I18N.t('im Katalog zeigen'))}">${esc(tuWhere(t))}${part ? ` <small>(${esc(I18N.t('Auszug'))})</small>` : ''}</a>`);
    // AOT² (Greßmann 1926, gemeinfrei): Link auf die Seite im Digitalisat bei archive.org
    for (const [von, bis, titel, part] of (tuat().a || {})[cos] || []) {
      const u = `https://archive.org/details/gtu_32400005669209_1/page/${von === 1 ? 'n14' : von}/mode/1up`;
      xs.push(`<a class="anExt" data-url="${esc(u)}" title="${esc(I18N.t('Altorientalische Texte zum Alten Testament, 2. Aufl. 1926') + ' · ' + titel + ' – ' + I18N.t('Seite bei archive.org öffnen'))}">AOT², ${esc(I18N.t('S. {}', von === bis ? von : von + '–' + bis))} ↗</a>${part ? ` <small>(${esc(I18N.t('Auszug'))})</small>` : ''}`);
    }
    // Sachau 1911 (Elephantine, gemeinfrei): Textband mit Übersetzung bzw. Tafelband bei archive.org
    const sa = (tuat().s || {})[cos] || {}, saUrl = (vol, n) => `https://archive.org/details/aramaischepapyru0${vol}sach/page/${n}/mode/1up`;
    for (const [l, n] of sa.d || []) xs.push(`<a class="anExt" data-url="${esc(saUrl(1, n))}" title="${esc(I18N.t('E. Sachau, Aramäische Papyrus und Ostraka aus Elephantine, 1911 (Text und Übersetzung)') + ' – ' + I18N.t('Seite bei archive.org öffnen'))}">${esc(l)} ↗</a>`);
    const seen = new Set(), ext = [];
    for (const [l, n] of sa.e || []) { const u = saUrl(2, n); if (!seen.has(u)) { seen.add(u); ext.push(`<a class="anExt" data-url="${esc(u)}" title="${esc(I18N.t('E. Sachau, Aramäische Papyrus und Ostraka aus Elephantine, 1911, Tafelband') + ' – ' + I18N.t('Seite bei archive.org öffnen'))}">${esc(l)} ↗</a>`); } }
    for (const [t] of refs) for (const [l, u] of (t[8] || [])) if (EXT.test(u) && !seen.has(u)) { seen.add(u); ext.push(`<a class="anExt" data-url="${esc(u)}" title="${esc(u)}">${esc(l)} ↗</a>`); }
    if (inline) { xs.splice(refs.length); for (let k = ext.length - 1; k >= 0; k--) { const u = (ext[k].match(/data-url="([^"]+)"/) || [])[1] || ''; if (READ.some(([re]) => re.test(window.AnetExternal.current(u.replace(/&amp;/g, '&'))))) ext.splice(k, 1); } } // AOT², Sachau und Lesetexte stehen als 📖 in der COS-Zeile
    if (inline) return [xs.length ? `${esc(I18N.t('dt.'))} ${xs.join('; ')}` : '', ext.length ? `${esc(I18N.t('online:'))} ${ext.join(' · ')}` : ''].filter(Boolean).join(' · ');
    return (xs.length ? `<div class="anTu"><span class="muted">${esc(I18N.t('deutsch:'))}</span> ${xs.join('; ')}</div>` : '')
      + (ext.length ? `<div class="anTu anOnl"><span class="muted">${esc(I18N.t('Edition online:'))}</span> ${ext.join(' · ')}</div>` : '');
  }
  // TUAT-Erwähnungen eines Kapitels: [v1, v2, Text-ID, Seite, Anm.]
  function tuEntries(key, v) { return (tuat().r[key] || []).filter(e => covers(e, v)); }
  function tuItem(e, { verse = true } = {}) {
    const t = tuText(e[2]) || ['', '', '', '', '', 0, '', []];
    return `<div class="anE tuE${verse ? '' : ' nv'}" data-tuat-id="${esc(e[2])}" data-cos-ids="${esc(t[7].join(' '))}" data-vs="${e[0]}-${e[1]}"><div class="anH${verse ? '' : ' nov'}">${verse ? `<span class="anVs"><a class="anV" data-v="${e[0]}" title="${esc(I18N.t('Zum Vers springen'))}">${esc(verseLabel(e))}</a></span>` : ''}<span><b title="${esc(tuSeries(t[0]))}">${esc(t[0])}</b> <span class="anDoc">${esc(tuTitle(t))}</span> ${siteButtons([],[e[2]])}</span></div>`
      + `<div class="anW muted">${esc([I18N.t('S. {}', e[3]) + (e[4] ? ' ' + noteT(e[4]) : ''), t[3]].filter(Boolean).join(' · '))}${t[7].length ? ' · ' + t[7].map(c => `<a class="anCos" data-cos="${esc(c)}" title="${esc(I18N.t('Alle Bibelstellen zu diesem COS-Text'))}">COS ${esc(c)}</a>`).join(', ') : ''}</div></div>`;
  }
  function catItem(id) {
    const t = tuText(id); if (!t) return '';
    const ext = extLinks(t);
    return `<div class="anE tuE${t[5] ? ' tuSec' : ''}" data-tuat-id="${esc(id)}" data-cos-ids="${esc(t[7].join(' '))}"><div class="anT"><b title="${esc(tuSeries(t[0]))}">${esc(tuWhere(t))}</b> <span class="anDoc">${esc(tuTitle(t))}</span> ${siteButtons([],[id])}</div>`
      + `<div class="anW muted">${[esc(t[3]), esc(t[4]), abbrHtml(t[6])].filter(Boolean).join(' · ')}${t[7].length ? (t[3] || t[4] || t[6] ? ' · ' : '') + t[7].map(c => `<a class="anCos" data-cos="${esc(c)}" title="${esc(I18N.t('Alle Bibelstellen zu diesem COS-Text'))}">COS ${esc(c)}</a>`).join(', ') : ''}</div>${ctxHtml('t', id)}${ext ? `<div class="anW tuExt">${ext}</div>` : ''}</div>`;
  }
  // COS-Text als Katalogeintrag: Nummer, Titel, Sprache, Zahl der Bibelstellen, deutsche Fassung in TUAT
  function cosItem(c) {
    const d = docOf(c), n = (revIndex().get(c) || []).length;
    const tu = tuRefs(c).map(([t, part, id]) => `<a class="anTuRef" data-tu="${esc(id)}" title="${esc([tuSeries(t[0]), tuTitle(t)].filter(Boolean).join(' · ') + ' – ' + I18N.t('im Katalog zeigen'))}">${esc(tuWhere(t))}</a>${part ? ` <small>(${esc(I18N.t('Auszug'))})</small>` : ''}`);
    return `<div class="anE cosE" data-cos-ids="${esc(c)}"><div class="anT"><a class="anCos" data-cos="${esc(c)}" title="${esc(I18N.t('Alle Bibelstellen zu diesem COS-Text'))}"><b>COS ${esc(c)}</b></a> <span class="anDoc">${esc(d[0])}</span> ${siteButtons([c])}</div>`
      + `<div class="anW muted">${[esc(langName(d[1])), esc(I18N.t('{} Bibelstellen', n)), tu.length ? esc(I18N.t('deutsch:')) + ' ' + tu.join(', ') : ''].filter(Boolean).join(' · ')}</div>${ctxHtml('c', c)}</div>`;
  }
  // Rückindex COS-Nummer → Bibelstellen (für „Alle Bibelstellen zu COS …“)
  let rev = null;
  const revIndex = () => { if (rev) return rev; rev = new Map(); for (const [key, arr] of Object.entries(data().refs)) for (const e of arr) (rev.get(e[2]) || rev.set(e[2], []).get(e[2])).push([key, e]); return rev; };
  const bookDe = title => I18N.lang === 'de' && host.deNames ? (host.deNames(title).split(' / ')[0] || title) : title;
  const refLabel = (key, e) => { const sp = key.lastIndexOf(' '); return `${bookDe(key.slice(0, sp))} ${key.slice(sp + 1)}${e[0] ? (I18N.lang === 'de' ? ',' : ':') + verseLabel(e) : ''}`; };
  function renderCosRefs(cos) {
    const d = docOf(cos), xs = revIndex().get(cos) || [];
    $('#anTitle').textContent = `COS ${cos}`; $('#anWhole').hidden = true;
    $('#anBody').innerHTML = backHtml() + `<div class="anT"><b>COS ${esc(cos)}</b> <span class="anDoc">${esc(d[0])}</span> <small class="muted">${esc(langName(d[1]))}</small></div>${siteButtons([cos])}${ctxHtml('c', cos, true)}${tuLine(cos)}`
      + `<p class="muted anSum">${esc(I18N.t('{} Bibelstellen', xs.length))}</p>`
      + xs.map(([key, e]) => `<div class="anE" data-cos-id="${esc(cos)}"><div class="anH nov"><span><a class="anBib" data-key="${esc(key)}" data-v="${e[0]}" title="${esc(I18N.t('Stelle öffnen'))}">${esc(refLabel(key, e))}</a> <span class="anS2">${esc(kwT(e[7]))}</span>${e[8] ? ` <span class="anA">${esc(kindT(e[8]))}</span>` : ''}</span></div><div class="anW muted">${whereHtml(e)}</div></div>`).join('');
  }
  // Verlauf für „← Zurück“ (Kapitel → TUAT-Katalog → COS-Text → …)
  const nav = [];
  const pushNav = () => { nav.push({ catalog, cosView, qCat, scroll: $('#anetPanel').scrollTop }); if (nav.length > 30) nav.shift(); };
  function popNav() { const st = nav.pop(); if (st) { catalog = st.catalog; cosView = st.cosView; qCat = st.qCat; } else { cosView = ''; catalog = false; } render(); if (st) $('#anetPanel').scrollTop = st.scroll; }
  const backLabel = () => { const st = nav[nav.length - 1]; if (!st) return I18N.t('Zurück'); if (!st.catalog) { const k = chapterKey(); return k ? I18N.t('Zurück zu {}', bookDe(k.slice(0, k.lastIndexOf(' '))) + ' ' + k.split(' ').pop()) : I18N.t('Zurück'); } return st.cosView ? I18N.t('Zurück zu COS {}', st.cosView) : I18N.t('Zurück zum Katalog'); };
  const backHtml = () => `<p class="anBackP"><a class="anBack">← ${esc(backLabel())}</a></p>`;
  // „Alle Texte“: Katalog von TUAT und TUAT.NF, nach Band gruppiert; mit Filter als Trefferliste
  function renderCatalog() {
    if (cosView) return renderCosRefs(cosView);
    const body = $('#anBody'), q = qCat.toLowerCase(), qf = fold(qCat);
    $('#anTitle').textContent = I18N.t('TUAT und COS · Alle Texte'); $('#anWhole').hidden = true;
    const ids = Object.keys(tuat().t);
    if (q) {
      const exact = ids.filter(id => tuWhere(tuText(id)).toLowerCase() === q); // Klick auf „deutsch: …“: genau diese Fundstelle
      // Suche auch in den englischen COS-Titeln und schreibweisen-tolerant (Mesha = Mesa = Meša = Mescha)
      const ctxHay = ctxHayAll; // Datierung, Namen, Stichwörter
      const cosHay = c => { const d = docOf(c); return ['COS ' + c, d[0], d[4], ctxHay('c', c)].join(' '); };
      // Übersetzer (t[3]) werden nicht durchsucht: Namen meinen Personen im Text
      // Zeitraum statt Text („9. Jh. v.“, „1200–1000 v.“): Texte, deren belegte Datierung sich damit überschneidet
      const span = /\d/.test(qCat) && /J[ht]\.|\bv\.|^\s*\d{3,4}\s*(?:[–-]\s*\d{1,4})?\s*$/.test(qCat) && window.Dating ? window.Dating.parse(qCat) : null;
      const inSpan = d => { const r = d && window.Dating.parse(d); return !!r && r[0] <= span[1] && r[1] >= span[0]; };
      const hit = span ? ids.filter(id => inSpan(ctxOf('t', id)?.[0]) || tuText(id)[7].some(c => inSpan(ctxOf('c', c)?.[0]))) : exact.length ? exact : ids.filter(id => { const t = tuText(id); return has(fold([t[0], t[1], t[2], tuTitle(t), t[4], t[6], t[7].join(' '), ...t[7].map(cosHay), tuWhere(t), ctxHay('t', id)].join(' ')), qf); });
      // COS-Texte ohne TUAT-Gegenstück, die passen
      const inTuat = new Set(hit.flatMap(id => tuText(id)[7]));
      const cosHit = exact.length ? [] : Object.keys(data().docs).filter(c => !inTuat.has(c) && revIndex().has(c) && (span ? inSpan(ctxOf('c', c)?.[0]) : has(fold(cosHay(c)), qf)));
      const n = hit.length + cosHit.length;
      const sig = ++onomaSig, m = matcher(qCat);
      if (window.LibraryOnomasticon && m) {
        onoma ||= window.LibraryOnomasticon.create(host);
        const ok = () => sig === onomaSig && catalog && body.isConnected, after = () => body.querySelector('.anRichCat') || body.querySelector('.anSum');
        const put = (el, cls) => { body.querySelector('.' + cls)?.remove(); const a = after(); a ? a.after(el) : body.prepend(el); };
        // Richelle, dann Personennamen auf Fundstücken (Suche nach Name, Bedeutung oder Konsonanten)
        onoma.richelleSearch(m).then(el => { if (el && ok()) put(el, 'anRichCat'); }).then(() => lemmasLoaded()).then(LEM => {
          if (!ok() || !LEM) return; const lemmas = Object.values(LEM).filter(l => m([l[0].replace(/[\u0591-\u05C7]/g, ''), l[1], l[2]].join(' '))).map(l => [l[0], l[1], I18N.lang === 'de' && l[2] ? l[2] : l[1]]);
          return onoma.block(lemmas, null, true);
        }).then(el => { if (el && ok()) { el.classList.add('anOnomaCat'); body.querySelector('.anOnomaCat')?.remove(); const a = body.querySelector('.anRichCat') || body.querySelector('.anSum'); a ? a.after(el) : body.prepend(el); } }).catch(() => {});
      }
      body.innerHTML = (nav.length ? backHtml() : '') + `<p class="muted anSum">${esc(I18N.t('{} Texte gefunden', n))}${hit.length > 400 ? ' · ' + esc(I18N.t('die ersten 400')) : ''}</p>` + (n ? hit.slice(0, 400).map(catItem).join('') + cosHit.map(cosItem).join('') : `<p class="muted">${esc(I18N.t('Nichts gefunden.'))}</p>`);
      return;
    }
    const bands = []; for (const id of ids) { const b = tuText(id)[0]; if (!bands.length || bands[bands.length - 1][0] !== b) bands.push([b, []]); bands[bands.length - 1][1].push(id); }
    // COS I–IV (nach Band: 1 = kanonische, 2 = monumentale, 3 = Archivtexte, 4 = Nachträge)
    const COSV = [['1', 'I', 'Canonical Compositions'], ['2', 'II', 'Monumental Inscriptions'], ['3', 'III', 'Archival Documents'], ['4', 'IV', 'Supplements']];
    const cnum = c => c.split('.').map(Number), csort = (a, b) => { const x = cnum(a), y = cnum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
    const cosBands = COSV.map(([k, r, name]) => [k, r, name, Object.keys(data().docs).filter(c => c.split('.')[0] === k).sort(csort)]).filter(b => b[3].length);
    body.innerHTML = (nav.length ? backHtml() : '') + `<p class="muted anSum">${esc(I18N.t('{} Texte in TUAT und TUAT.NF, {} in COS · Band, Seite, Übersetzer und Editionsnummern; „COS …“ = derselbe Text in The Context of Scripture', ids.length, Object.keys(data().docs).length))}</p>`
      + `<h4 class="anCatH">TUAT · TUAT.NF</h4>`
      + bands.map(([b, xs], i) => `<details class="tuBand" data-i="${i}"><summary><b title="${esc(tuSeries(b))}">${esc(b)}</b> <span class="muted">${esc(I18N.t('{} Einträge', xs.length))}</span></summary></details>`).join('')
      + `<h4 class="anCatH" title="${esc(I18N.t('The Context of Scripture, hg. von W. W. Hallo und K. L. Younger'))}">COS · The Context of Scripture</h4>`
      + cosBands.map(([k, r, name, xs], i) => `<details class="tuBand cosBand" data-c="${i}"><summary><b>COS ${esc(r)}</b> <span class="muted">${esc(name)} · ${esc(I18N.t('{} Einträge', xs.length))}</span></summary></details>`).join('');
    body.querySelectorAll('details.tuBand').forEach(d => d.addEventListener('toggle', () => { if (d.open && !d.dataset.done) { d.dataset.done = '1'; d.insertAdjacentHTML('beforeend', d.dataset.c != null ? cosBands[+d.dataset.c][3].map(cosItem).join('') : bands[+d.dataset.i][1].map(catItem).join('')); } }));
  }
  // Gleiche Einträge mit verschiedenen Versen zusammenfassen: { e, vs: [[v1, v2], …] }
  function merge(list) { const m = new Map(); for (const e of list) { const k = e.slice(2).join('|'); const g = m.get(k); if (g) g.vs.push([e[0], e[1]]); else m.set(k, { e, vs: [[e[0], e[1]]] }); } return [...m.values()]; }
  const vsAttr = vs => vs.map(r => r[0] + '-' + r[1]).join(',');
  const vsHtml = vs => vs.map(r => `<a class="anV" data-v="${r[0]}" title="${esc(I18N.t('Zum Vers springen'))}">${esc(verseLabel(r))}</a>`).join('<span class="muted">. </span>');
  // Zitat zum Kopieren: „1 Mose 41,8 – COS 2.155 (The Cylinders of Gudea), COS II, S. 420, Rand f; ANET 268-269; TUAT.NF 7, S. 9“
  function cite(key, m) {
    const d = docOf(m.e[2]), sp = key.lastIndexOf(' ');
    const vs = m.vs.map(r => r[0] ? verseLabel(r) : '').filter(Boolean).join('. ');
    const bib = `${bookDe(key.slice(0, sp))} ${key.slice(sp + 1)}${vs ? (I18N.lang === 'de' ? ',' : ':') + vs : ''}`;
    return `${bib} – COS ${m.e[2]} (${d[0]}), ${where(m.e).replace(/ · /g, ', ')}${d[3] ? '; ANET ' + d[3] : ''}${tuRefs(m.e[2]).map(([t]) => '; ' + tuWhere(t)).join('')}`;
  }
  const head = (m, cp) => `<span class="anS2">${esc(kwT(m.e[7]))}</span>${m.e[8] ? ` <button type="button" class="anA${art === m.e[8] ? ' on' : ''}" data-art="${esc(m.e[8])}" title="${esc(I18N.t('Nur Einträge dieser Art zeigen'))}">${esc(kindT(m.e[8]))}</button>` : ''}${cp ? ` <button type="button" class="anCp" data-cp="${esc(cp)}" title="${esc(I18N.t('Fundstelle als Zitat kopieren'))}">⧉</button>` : ''}`;
  const docLine = (id) => { const d = docOf(id); return `<a class="anCos" data-cos="${esc(id)}" title="${esc(I18N.t('Alle Bibelstellen zu diesem COS-Text'))}"><b>COS ${esc(id)}</b></a> <span class="anDoc" dir="auto" title="${esc(d[2])}">${esc(d[0])}</span>${d[1] ? ` <small class="muted">${esc(langName(d[1]))}</small>` : ''}`; };
  // Datierung, Personen, Gottheiten aus Einleitung/Register der Bände (anet-context.js); full = alle Namen, sonst gekürzt
  const ctxOf = (kind, id) => window.ANET_CTX?.[kind]?.[id] || null;
  // Deutsche Suchwörter zu den (englischen) Stichwörtern des COS-Registers – nur für die Suche, angezeigt wird der Registerbegriff
  const SUBJ_DE = [[/passover/i, 'Passa Pessach Pascha'], [/unleavened/i, 'Mazzot Mazzen ungesäuert'], [/booths|tabernacles/i, 'Laubhütten Sukkot'], [/sabbath/i, 'Sabbat Schabbat'], [/new moon/i, 'Neumond'],
    [/new year/i, 'Neujahr'], [/akītu|zukru|marzeah|festival|feast/i, 'Fest Feste'], [/jubilee/i, 'Jubeljahr Halljahr'], [/divorce/i, 'Scheidung'], [/adultery/i, 'Ehebruch'], [/marriage/i, 'Ehe Heirat Hochzeit'],
    [/tithe/i, 'Zehnt'], [/offering|sacrific/i, 'Opfer'], [/priest/i, 'Priester Priesterin'], [/temple/i, 'Tempel'], [/circumcis/i, 'Beschneidung'], [/covenant|treaty/i, 'Bund Vertrag'], [/curse/i, 'Fluch'],
    [/blessing/i, 'Segen'], [/prophet/i, 'Prophet'], [/slave/i, 'Sklave Sklavin'], [/widow/i, 'Witwe'], [/orphan/i, 'Waise'], [/inherit/i, 'Erbe Erbschaft'], [/loan|debt/i, 'Darlehen Schuld'], [/interest/i, 'Zins'],
    [/oath/i, 'Eid Schwur'], [/vow/i, 'Gelübde'], [/burial|tomb|grave/i, 'Begräbnis Grab'], [/ancestor|mortuary/i, 'Ahnen Totenkult'], [/divin|omen/i, 'Wahrsagung Omen'], [/dream/i, 'Traum'], [/scribe/i, 'Schreiber'],
    [/queen-mother/i, 'Königinmutter'], [/purity|impur/i, 'Reinheit Unreinheit'], [/leaven/i, 'Sauerteig'], [/torah/i, 'Tora Weisung'], [/month|nisan|tishri|adar/i, 'Monat'], [/wine/i, 'Wein'], [/beer/i, 'Bier'],
    [/barley/i, 'Gerste'], [/wheat/i, 'Weizen'], [/oil/i, 'Öl'], [/sale|purchase/i, 'Kauf Verkauf'], [/lease|rent|hire/i, 'Pacht Miete'], [/witness/i, 'Zeuge'], [/judge|court/i, 'Richter Gericht'], [/king(ship)?\b/i, 'König Königtum'],
    [/lament/i, 'Klage'], [/hymn|prayer/i, 'Hymnus Gebet'], [/incantation|magic/i, 'Beschwörung Magie'], [/flood/i, 'Flut Sintflut'], [/creation/i, 'Schöpfung'], [/sheep|shepherd/i, 'Schaf Hirte']];
  const subjDe = xs => { const out = new Set(); for (const x of xs) for (const [re, de] of SUBJ_DE) if (re.test(x)) out.add(de); return [...out].join(' '); };
  // Suchtext eines Textes aus Datierung, Namen und Stichwörtern (mit deutschen Suchwörtern)
  const ctxHayAll = (kind, id) => { const r = ctxOf(kind, id); return r ? [r[0], ...r[2], ...r[3], ...(r[5] || []), subjDe(r[5] || [])].join(' ') : ''; };
  const ctxDate = (kind, id) => { const r = ctxOf(kind, id); return r && r[0] ? `<span class="anCtxD" title="${esc(I18N.t('Beleg: {}', proofT(r[1])))}">${esc(I18N.t('Datierung: {}', I18N.lang === 'de' || !window.Dating ? r[0] : window.Dating.toEnglish(r[0])))}</span>` : ''; };
  function ctxHtml(kind, id, full = false) {
    // TUAT-Text: Stichwörter der zugehörigen COS-Texte (das COS-Register gilt für denselben Text)
    const subj = kind === 'c' ? (ctxOf('c', id)?.[5] || []) : [...new Set((tuText(id)?.[7] || []).flatMap(c => ctxOf('c', c)?.[5] || []))];
    const r = ctxOf(kind, id) || (subj.length ? ['', '', [], [], ''] : null); if (!r) return '';
    const list = (xs, label, src = proofT(r[4])) => { if (!xs || !xs.length) return ''; const shown = full ? xs : xs.slice(0, 6), more = xs.length - shown.length; return `<span title="${esc(I18N.t('Beleg: {}', src))}">${esc(I18N.t(label, shown.join(', ') + (more > 0 ? ' ' + I18N.t('und {} weitere', more) : '')))}</span>`; };
    const parts = [ctxDate(kind, id), list(r[2], 'Personen: {}'), list(r[3], 'Gottheiten: {}'), list(subj, 'Stichwörter: {}', I18N.t('COS III, General Index (S. 359–406)'))].filter(Boolean);
    return parts.length ? `<div class="anW muted anCtx">${parts.join(' · ')}</div>` : '';
  }
  const anetHtml = id => { const d = docOf(id); return d[3] ? `<span title="${esc(I18N.t('Ancient Near Eastern Texts (Pritchard), Seiten nach der Konkordanz') + (d[4] ? ': ' + d[4] : ''))}">ANET ${esc(d[3])}</span>` : ''; };
  // Ein Eintrag (nach Vers): Vers | Stichwort, Art, Kopieren · COS-Text · Fundstelle · deutsch
  function itemM(m, { verse = true, key = '', first = null } = {}) {
    const an = anetHtml(m.e[2]);
    // Kapitelansicht „nach Vers“: wie „nach Text“ – Textkopf mit ANET-Seite, Datierung/Namen und deutschen Fundstellen beim
    // ersten Vorkommen des COS-Textes im Kapitel; weitere Vorkommen nur mit Kopfzeile. Darunter die Fundstelle wie bei „nach Text“.
    if (first != null) {
      const id = m.e[2];
      return `<div class="anE" data-cos-id="${esc(id)}" data-vs="${vsAttr(m.vs)}"><div class="anH"><span class="anVs">${vsHtml(m.vs)}</span><span>${head(m, key ? cite(key, m) : '')}</span></div>`
        + `<div class="anT anGH">${docLine(id)} ${siteButtons([id])}${an ? ` <span class="muted">· ${an}</span>` : ''}</div>${first ? ctxHtml('c', id) + tuLine(id) : ''}<div class="anW muted">${whereShort(m.e)}</div></div>`;
    }
    return `<div class="anE${verse ? '' : ' nv'}" data-cos-id="${esc(m.e[2])}" data-vs="${vsAttr(m.vs)}"><div class="anH${verse ? '' : ' nov'}">${verse ? `<span class="anVs">${vsHtml(m.vs)}</span>` : ''}<span>${head(m, key ? cite(key, m) : '')}</span></div>`
      + `<div class="anT">${docLine(m.e[2])} ${siteButtons([m.e[2]])}</div><div class="anW muted">${[whereShort(m.e), an, ctxDate('c', m.e[2]), tuLine(m.e[2], true)].filter(Boolean).join(' · ')}</div></div>`;
  }
  const item = (e, o = {}) => itemM({ e, vs: [[e[0], e[1]]] }, o); // für den Überblick
  // Nach Text: Kopf je COS-Text, darunter seine Verse
  function groupHtml(ms, key) {
    const by = new Map(); for (const m of ms) (by.get(m.e[2]) || by.set(m.e[2], []).get(m.e[2])).push(m);
    return [...by].map(([id, xs]) => { const an = anetHtml(id); return `<div class="anG" data-cos-id="${esc(id)}"><div class="anT anGH">${docLine(id)} ${siteButtons([id])}${an ? ` <span class="muted">· ${an}</span>` : ''}</div>${ctxHtml('c', id)}${tuLine(id)}`
      + xs.map(m => `<div class="anE anSub" data-cos-id="${esc(m.e[2])}" data-vs="${vsAttr(m.vs)}"><div class="anH"><span class="anVs">${vsHtml(m.vs)}</span><span>${head(m, cite(key, m))}</span></div><div class="anW muted">${whereShort(m.e)}</div></div>`).join('') + '</div>'; }).join('');
  }
  const LEGEND = () => `<div class="anLeg muted">${[
    ['COS I–IV', I18N.t('The Context of Scripture (Hallo/Younger), Bd. I Canonical Compositions, II Monumental Inscriptions, III Archival Documents, IV Supplements')],
    [I18N.t('Rand b (rechts)'), I18N.t('Randverweis b in der rechten Randspalte der COS-Seite; COS druckt dort die Bibelstellen')],
    [I18N.t('Stelle 4'), I18N.t('Abschnitt bzw. Zeile im COS-Text; „Cyl. A i.15-21“ u. ä. = Stelle im Originaltext (Zylinder/Tafel, Kolumne, Zeile)')],
    ['ANET', I18N.t('Pritchard, Ancient Near Eastern Texts, Seiten nach der Konkordanz')],
    ['TUAT, TUAT.NF, TUAT EL', I18N.t('Texte aus der Umwelt des Alten Testaments; Neue Folge; Ergänzungslieferung – wo der Text deutsch steht (Auszug = nur teilweise)')],
    [I18N.t('Motiv, Wort, …'), I18N.t('Art des Bezugs; Klick filtert')],
    ['KTU, RS, EA, CTH, BM …', I18N.t('Siglen von Editionen und Sammlungen; Erklärung beim Darüberfahren (gepunktet unterstrichen)')],
  ].map(([k, t]) => `<div><b>${esc(k)}</b> – ${esc(t)}</div>`).join('')}</div>`;
  // Reiter in jedem geöffneten Buch: ohne Bibelkapitel bzw. ohne Verweise im Kapitel öffnet er den Katalog (gezielte Suche)
  function available() { const v = host.view; return !!(v && v.group && !v.sres && v.sections); }
  function syncButton() { const b = $('#anBtn'); if (b) b.hidden = !available(); }
  function render() { renderBody(); markMap(); }
  function renderBody() {
    const panel = $('#anetPanel'); if (!panel || panel.hidden) return;
    const key = chapterKey(), body = $('#anBody'), title = $('#anTitle'), fi = $('#anFilter');
    $('#anAll').hidden = !key; // ohne Bibelkapitel gibt es nur den Katalog
    $('#anAll').classList.toggle('on', catalog); $('#anAll').textContent = I18N.t(catalog ? 'Zum Kapitel' : 'Alle Texte');
    fi.placeholder = I18N.t(catalog ? 'Katalog filtern (z. B. Gilgamesch, Marduk, TUAT III/4, CTH 321) …' : 'Kapitel filtern (z. B. Traum, Motiv, Akkadisch, 1.93) …');
    if (fi.value !== (catalog ? qCat : qChap)) fi.value = catalog ? qCat : qChap;
    $('#anGrp').hidden = catalog;
    $$('#anGrp button').forEach(b => b.classList.toggle('on', b.dataset.grp === grp));
    if (catalog) { if (!data()) { body.innerHTML = `<p class="muted">${esc(I18N.t('Lädt …'))}</p>`; load().then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(I18N.t('Die Daten konnten nicht geladen werden.'))}</p>`; }); return; } renderCatalog(); return; }
    if (!key) { catalog = true; render(); return; } // kein Bibelkapitel: Katalog
    if (!data()) { body.innerHTML = `<p class="muted">${esc(I18N.t('Lädt …'))}</p>`; load().then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(I18N.t('Die Daten konnten nicht geladen werden.'))}</p>`; }); return; }
    const v = host.verseOf(host.cmtRow), only = !whole && v != null;
    const q = qChap.toLowerCase();
    let list = entries(key, only ? v : null), tlist = tuEntries(key, only ? v : null);
    if (q) list = list.filter(e => { const d = docOf(e[2]); return has([e[2], e[7], e[8], kwT(e[7]), kindT(e[8]), marke(e[6]), d[0], d[1], langName(d[1]), d[2], d[3], d[4], ctxHayAll('c', e[2]), ...tuRefs(e[2]).map(([t]) => t.slice(0, 4).join(' ') + ' ' + tuWhere(t))].join(' ').toLowerCase(), q); });
    if (q) tlist = tlist.filter(e => { const t = tuText(e[2]) || []; return has([t[0], t[2], tuTitle(t), t[3], t[4], 'tuat', ctxHayAll('t', e[2]), ...(t[7] || []).map(c => ctxHayAll('c', c))].join(' ').toLowerCase(), q); });
    const arts = new Map(); for (const e of list) if (e[8]) arts.set(e[8], (arts.get(e[8]) || 0) + 1);
    if (art && !arts.has(art)) art = '';
    if (art) list = list.filter(e => e[8] === art);
    title.textContent = `ANET · ${bookDe(host.view.group.title)} ${key.split(' ').pop()}${only ? (I18N.lang === 'de' ? ',' : ':') + v : ''}`;
    const wb = $('#anWhole'); wb.hidden = v == null; wb.textContent = I18N.t(only ? 'Ganzes Kapitel' : 'Nur V. {}', v ?? ''); wb.title = I18N.t(only ? 'Alle Parallelen des Kapitels zeigen' : 'Nur die Parallelen dieses Verses zeigen');
    const tuHtml = tlist.length && !art ? `<h4 class="tuHead">${esc(I18N.t('Erwähnungen in TUAT'))} <small class="muted">${esc(I18N.t('Bibelstellen, die TUAT/TUAT.NF in Einleitung oder Anmerkung nennt'))}</small></h4>` + tlist.map(e => tuItem(e)).join('') : '';
    const ms = merge(list), docsN = new Set(list.map(e => e[2])).size;
    const chips = arts.size > 1 ? `<div class="anChips">${[...arts].sort((a, b) => b[1] - a[1]).map(([k, c]) => `<button type="button" class="anA${art === k ? ' on' : ''}" data-art="${esc(k)}" title="${esc(I18N.t('Nur Einträge dieser Art zeigen'))}">${esc(kindT(k))} <small>${c}</small></button>`).join('')}${art ? `<button type="button" class="anA" data-art="" title="${esc(I18N.t('Filter aufheben'))}">✕</button>` : ''}</div>` : '';
    const sum = `<p class="muted anSum" title="${esc(I18N.t('Randverweise aus „The Context of Scripture“ I–IV, ANET-Seiten nach der Konkordanz, deutsche Fundstellen in TUAT/TUAT.NF'))}">${esc(I18N.t(docsN === 1 ? '{} Verweise · {} Text' : '{} Verweise · {} Texte', ms.length, docsN))}</p>`;
    const vline = `<p class="anVline muted" id="anVline"></p>`;
    if (!list.length && !tlist.length) { body.innerHTML = (legend ? LEGEND() : '') + chips + `<p class="muted">${esc(I18N.t(q || art ? 'Nichts gefunden.' : only ? 'Zu diesem Vers ist in COS keine Parallele am Rand verzeichnet.' : 'Zu diesem Kapitel ist in COS keine Parallele am Rand verzeichnet.'))}</p>`; onomaFill(only ? v : null, qChap, art); return; }
    body.innerHTML = (legend ? LEGEND() : '') + (list.length ? sum + chips + vline + (grp === 'text' ? groupHtml(ms, key) : (seen => ms.map(m => itemM(m, { key, first: !seen.has(m.e[2]) && !!seen.add(m.e[2]) })).join(''))(new Set())) : chips + `<p class="muted">${esc(I18N.t(q ? 'Nichts gefunden.' : only ? 'Zu diesem Vers ist in COS keine Parallele am Rand verzeichnet.' : 'Zu diesem Kapitel ist in COS keine Parallele am Rand verzeichnet.'))}</p>`) + tuHtml;
    mark(v); onomaFill(only ? v : null, qChap, art);
  }
  // Personennamen des Kapitels (bzw. Verses) im Lesetext, die auf Fundstücken der Eisenzeit II belegt sind (onomasticon.net)
  let onoma = null, onomaSig = 0;
  const lemmasLoaded = () => window.loadScript('oshb-lemmas.js', () => window.OSHB_LEMMAS).then(() => window.OSHB_LEMMAS);
  // Suchtext gegen Feldtext: ohne Diakritika und ohne hebräische Punktierung, alle Wörter müssen vorkommen
  const matcher = q => { const ws = fold(String(q || '').replace(/[\u0591-\u05C7]/g, '')).split(/\s+/).filter(Boolean); return ws.length ? s => { const h = fold(String(s).replace(/[\u0591-\u05C7]/g, '')); return ws.every(w => h.includes(w)); } : null; };
  async function onomaFill(v, q, art) {
    const sig = ++onomaSig, body = $('#anBody'), key = chapterKey(), m = matcher(q);
    if (art || !window.LibraryOnomasticon || !key) return;
    onoma ||= window.LibraryOnomasticon.create(host);
    const put = (el, cls, before) => { if (!el || sig !== onomaSig || !body.isConnected || $('#anetPanel').hidden) return; body.querySelector('.' + cls)?.remove(); const b = before && body.querySelector(before); b ? b.before(el) : body.append(el); };
    onoma.richelle(key, v, m).then(el => put(el, 'anRich', '.anOnoma'));
    if (!window.Morph) return;
    const rows = host.$$('#rOut .row[data-l]').filter(r => v == null || host.verseOf(r.dataset.l) === v);
    const ids = new Set();
    for (const r of rows) for (const w of r.querySelectorAll('.w[data-m]')) { const d = window.Morph.decode(w.dataset.m, w.dataset.l); for (const sg of d?.segs || []) if (sg.lemma) ids.add(sg.lemma); }
    if (!ids.size) return;
    let LEM; try { LEM = await lemmasLoaded(); } catch { return; }
    const lemmas = [...ids].map(id => LEM?.[id]).filter(Boolean).map(l => [l[0], l[1], I18N.lang === 'de' && l[2] ? l[2] : l[1]]);
    put(await onoma.block(lemmas, m), 'anOnoma');
  }
  // Einträge des gewählten Verses hervorheben (weite Bereiche schwächer) und (einmal pro Vers) in den Blick holen
  const ranges = el => (el.dataset.vs || '').split(',').filter(Boolean).map(x => x.split('-').map(Number));
  function mark(v) {
    let first = null, n = 0, exact = 0;
    for (const el of document.querySelectorAll('#anBody .anE[data-vs]')) {
      const rs = ranges(el), hits = v == null ? [] : rs.filter(([a, b]) => a > 0 && a <= v && v <= b), hit = hits.length > 0;
      const wide = hit && hits.every(([a, b]) => b - a > 5);
      el.classList.toggle('cur', hit); el.classList.toggle('wide', wide);
      if (hit && !el.classList.contains('tuE')) { n++; if (!wide) exact++; }
      if (hit && !wide && !first) first = el;
    }
    const vl = $('#anVline');
    if (vl) vl.textContent = v == null ? I18N.t('Vers im Text anklicken, um seine Parallelen hervorzuheben.') : !n ? I18N.t('V. {}: keine Parallele', v) : exact === n ? I18N.t('V. {}: {} Parallelen', v, n) : I18N.t('V. {}: {} Parallelen, davon {} in weiten Bereichen', v, n, n - exact);
    const sig = chapterKey() + '|' + v;
    if (first && scrolled !== sig) { scrolled = sig; first.scrollIntoView({ block: 'nearest' }); }
  }
  function open() {
    syncButton(); if (!available()) return false;
    const key = chapterKey(), es = key && entries(key, null), ts = key && data() ? tuEntries(key, null) : null;
    if (!key || (es && !es.length && ts && !ts.length)) catalog = true; // nichts im Kapitel: gleich der durchsuchbare Katalog
    $('#anetPanel').hidden = false; render(); return true;
  }
  // Überblick: Einträge zu Vers bzw. Kapitel als fertige Zeilen; null, solange die Daten laden (lädt nach und meldet sich über apSoon)
  // Anbieter im gemeinsamen Verweismodell (xref-registry.js): Bibelvers -> COS- und TUAT-Texte, Beleg = Band, Seite, Randbuchstabe
  const cosVol = c => ROMAN[+String(c).split('.')[0]] || '';
  function xrefs(title, chap, v) {
    if (!data() || !TANAKH.has(title) || !/^\d+$/.test(String(chap))) return [];
    const key = title + ' ' + chap, from = e => ({ title, chap: String(chap), v1: e[0] || null, v2: e[0] ? e[1] : null });
    return [
      ...entries(key, v).map(e => ({ from: from(e), target: 'cos:' + e[2], kind: e[8] || 'umwelttext', source: 'COS', checked: true,
        proof: `COS ${cosVol(e[2])}, ${I18N.t('S. {}', e[3])}${e[4] ? ' ' + e[4] : ''}${e[6] ? ' · ' + e[6] : ''}`, data: { keyword: e[7] || '' } })),
      ...tuEntries(key, v).map(e => { const t = tuat().t[e[2]] || []; return { from: from(e), target: 'tuat:' + e[2], kind: 'umwelttext', source: 'TUAT', checked: true,
        proof: `${t[0] || 'TUAT'}, ${I18N.t('S. {}', e[3])}${e[4] ? ' · ' + noteT(e[4]) : ''}`, data: { title: tuTitle(t) } }; }),
    ];
  }
  function xrefsBack(scheme, key) {
    if (!data()) return [];
    const out = [], put = (k, e, proof) => { const sp = k.lastIndexOf(' '); out.push({ title: k.slice(0, sp), chap: k.slice(sp + 1), v1: e[0] || null, v2: e[0] ? e[1] : null, ref: k + (e[0] ? ':' + e[0] + (e[1] !== e[0] ? '-' + e[1] : '') : ''), proof }); };
    if (scheme === 'cos') for (const [k, arr] of Object.entries(data().refs)) for (const e of arr) { if (e[2] === key) put(k, e, `COS ${cosVol(key)}, ${I18N.t('S. {}', e[3])}${e[4] ? ' ' + e[4] : ''}`); }
    if (scheme === 'tuat') for (const [k, arr] of Object.entries(tuat().r)) for (const e of arr) { if (e[2] === key) put(k, e, `${(tuat().t[key] || [])[0] || 'TUAT'}, ${I18N.t('S. {}', e[3])}`); }
    return out;
  }
  async function xrefShow(scheme, key) { // Eintrag im Katalog zeigen (wie aus der Karte)
    await load(); if ($('#anetPanel').hidden) open();
    pushNav(); catalog = true; cosView = ''; render();
    const f = $('#anFilter'); f.value = scheme === 'cos' ? key : (tuText(key)?.[2] || key); f.dispatchEvent(new Event('input')); $('#anetPanel').hidden = false;
  }
  const xrefLabel = (scheme, key) => !data() ? '' : scheme === 'cos' ? `COS ${key} · ${docOf(key)[0] || ''}` : (t => t ? `${t[0]}, ${I18N.t('S. {}', t[1])} · ${tuTitle(t)}` : '')(tuText(key));
  if (window.Xref) window.Xref.register('anet', { schemes: ['cos', 'tuat'], has: title => TANAKH.has(title), query: xrefs, reverse: xrefsBack, show: (s, k) => { xrefShow(s, k).catch(() => {}); }, label: xrefLabel });
  // 🏛 am Versrand: Verse, zu denen COS oder TUAT einen altorientalischen Text nennen (über das gemeinsame Verweismodell)
  function markRows() {
    const rows = host.$$('#rOut .row[data-l]'); window.RowBadge?.clear(rows, 'anMk');
    const key = chapterKey(); if (!key || !window.RowBadge) return;
    if (!data()) { load().then(() => { if (chapterKey() === key) markRows(); }).catch(() => {}); return; }
    const sp = key.lastIndexOf(' '), title = key.slice(0, sp), chap = key.slice(sp + 1);
    for (const r of rows) {
      const n = host.verseOf(r.dataset.l); if (n == null) continue;
      const xs = xrefs(title, chap, n).filter(x => x.from.v1 != null); if (!xs.length) continue; // nur versgenaue Verweise, nicht ganze Kapitel
      const names = [...new Map(xs.map(x => { const [sch, id] = [x.target.slice(0, 4), x.target.split(':')[1]]; return [x.target, sch === 'cos:' ? `COS ${id}: ${docOf(id)[0]}` : `${x.proof.split(',')[0]}: ${x.data.title}`]; })).values()];
      window.RowBadge.add(r, { cls: 'anMk', button: true, text: '🏛', tip: I18N.t('Altorientalische Texte zu dieser Stelle') + ':\n' + names.slice(0, 12).join('\n') + (names.length > 12 ? '\n…' : ''), aria: I18N.t('Altorientalische Texte zu dieser Stelle') + ': ' + names.length });
    }
  }
  function overview(title, chap, v) {
    if (!TANAKH.has(title) || !/^\d+$/.test(chap || '')) return [];
    if (!data()) { load().then(() => host.apSoon()).catch(() => {}); return null; }
    const key = title + ' ' + chap;
    return [...entries(key, v).map(e => item(e, { verse: v == null })), ...tuEntries(key, v).map(e => tuItem(e, { verse: v == null }))];
  }
  // Für die Gliederung: wie viele COS-/TUAT-Texte berühren die Verse eines Abschnitts (spans: [Kapitel*10000+Vers, …])?
  // null, solange die Daten laden; danach meldet „safran:olcounts“, dass neu gezählt werden kann
  window.__anetCountFor = (title, spans) => {
    if (!TANAKH.has(title) || !spans?.length) return 0;
    if (!data()) { load().then(() => window.dispatchEvent(new Event('safran:olcounts'))).catch(() => {}); return null; }
    const ids = new Set(), hit = (e, lo, hi) => { const a = e[0] || 0, b = e[0] === 0 ? 9999 : (e[1] || e[0]); return a <= hi && b >= lo; };
    for (const [lo, hi] of spans) for (let c = Math.floor(lo / 10000); c <= Math.floor(hi / 10000); c++) {
      const l = c === Math.floor(lo / 10000) ? lo % 10000 : 0, h = c === Math.floor(hi / 10000) ? hi % 10000 : 9999;
      for (const e of data().refs[title + ' ' + c] || []) if (hit(e, l, h)) ids.add('c' + e[2]);
      for (const e of tuat().r[title + ' ' + c] || []) if (hit(e, l, h)) ids.add('t' + e[2]);
    }
    return ids.size;
  };
  window.__anetOpen = () => { if ($('#anetPanel').hidden) open(); };
  // Für das Sprungfeld oben: Zahl der COS-/TUAT-Texte, deren Stichwörter (auch deutsche Suchwörter) mit einem Wort der Eingabe beginnen
  // null, solange die Stichwörter nicht geladen sind (ctxReady lädt sie nach)
  window.__anetSubjectCount = q => {
    const f = fold(q).trim(); if (f.length < 3 || !window.ANET_CTX) return null;
    let n = 0;
    for (const kind of ['c', 't']) for (const r of Object.values(window.ANET_CTX[kind] || {})) { const s = r[5] || []; if (s.length && fold(s.join(' ') + ' ' + subjDe(s)).split(/[^a-z0-9]+/).some(w => w.startsWith(f))) n++; }
    return n;
  };
  window.__anetCtxReady = () => window.ANET_CTX ? Promise.resolve(true) : script('anet-context.js', () => window.ANET_CTX).then(() => true, () => false);
  // Katalog mit dieser Suche öffnen
  window.__anetSearch = async q => { await load(); catalog = true; cosView = ''; qCat = q; $('#anFilter').value = q; syncButton(); $('#anetPanel').hidden = false; render(); return true; };
  // Verdrahtung
  document.addEventListener('click',e=>{
    const site=e.target.closest('[data-an-site]');if(!site)return;
    window.__mapOpenSites?.(I18N.t('Fundort'),[JSON.parse(site.dataset.anSite)]);
  });
  $('#anBtn').onclick = () => { if (!$('#anetPanel').hidden) { $('#anetPanel').hidden = true; return; } open(); };
  $('#anClose').onclick = () => { $('#anetPanel').hidden = true; };
  $('#anWhole').onclick = () => { whole = !whole; render(); };
  // Fundorte der gerade angezeigten Einträge; TUAT and AOT² share COS identities.
  let sitesLoading=null;
  // roter Punkt am 🗺-Knopf, wenn ein angezeigter Eintrag einen Fundort hat
  function visibleIds(){
    const ids=new Set(),tuIds=new Set();
    for(const row of $$('#anBody [data-cos-id],#anBody [data-cos-ids],#anBody [data-tuat-id]')){
      if(row.dataset.tuatId){tuIds.add(row.dataset.tuatId);continue;}
      for(const id of (row.dataset.cosId||row.dataset.cosIds||'').split(' ').filter(Boolean))ids.add(id);
    }
    return [ids,tuIds];
  }
  function markMap(){
    const b=$('#anMap');if(!b||$('#anetPanel').hidden)return;
    const set=()=>{const [ids,tuIds]=visibleIds(),on=textSites(ids,tuIds).length>0;b.classList.toggle('hasSites',on);b.title=I18N.t(on?'Fundorte der angezeigten Texte auf der Karte zeigen':'Für die angezeigten Texte ist kein Fundort verzeichnet');};
    if(window.ANET_SITES&&window.TUAT_SITES)return set();
    Promise.all([window.ANET_SITES||(sitesLoading ||= script('anet-sites.js',()=>window.ANET_SITES).catch(e=>{sitesLoading=null;throw e;})),window.TUAT_SITES||script('tuat-sites.js',()=>window.TUAT_SITES)]).then(set).catch(()=>{});
  }
  // Fundorte von COS-/TUAT-Texten auf der Karte; all = alle Texte (Knopf 🏛 in der Karte)
  async function mapTexts(ids,tuIds,label,all=false){
    const button=$('#anMap');
    try{
      if(!window.ANET_SITES)await (sitesLoading ||= script('anet-sites.js',()=>window.ANET_SITES).catch(error=>{sitesLoading=null;throw error;}));
      if(!window.TUAT_SITES)await script('tuat-sites.js',()=>window.TUAT_SITES);
      const by=textSites(ids,tuIds);
      if(!by.length){button.title=I18N.t('Für die angezeigten Einträge ist kein Fundort auf der Karte verzeichnet.');return;}
      button.title=I18N.t('Fundorte der angezeigten Texte auf der Karte zeigen');
      // je Fundort die Texte (COS-Sigle und Titel bzw. TUAT-Fundstelle) für die Ortsinfo der Karte
      const textOf=k=>{const [kind,id]=k.split(' ');if(kind==='COS'){const d=docOf(id);return {id:k,sig:k,title:d[0],note:d[1]?langName(d[1]):''};}const t=tuText(id);return {id:k,sig:t?t[0]+', '+I18N.t('S. {}',t[1]):k,title:t?tuTitle(t):''};};
      const sites=by.map(p=>({n:p.name+' · '+(p.ids.size===1?I18N.t('1 Text'):I18N.t('{} Texte',p.ids.size))+(p.uncertain?' · '+I18N.t('Hauptfundort / unsichere Zuordnung'):''),lon:p.lon,lat:p.lat,texts:[...p.ids].map(textOf)}));
      window.__mapOpenSites(label,sites,k=>{const x=textOf(k),f=$('#anFilter');if(all&&!catalog){catalog=true;cosView='';render();}f.value=catalog||!k.startsWith('COS ')?x.title:k.slice(4);f.dispatchEvent(new Event('input'));$('#anetPanel').hidden=false;});
    }catch{button.title=I18N.t('Die Daten konnten nicht geladen werden.');}
  }
  $('#anMap').onclick=()=>{
    if(!data()||!window.__mapOpenSites)return;
    const ids=new Set(),tuIds=new Set();
    for(const row of $$('#anBody [data-cos-id],#anBody [data-cos-ids],#anBody [data-tuat-id]')){
      if(!row.getClientRects().length)continue;
      if(row.dataset.tuatId){tuIds.add(row.dataset.tuatId);continue;}
      for(const id of (row.dataset.cosId||row.dataset.cosIds||'').split(' ').filter(Boolean))ids.add(id);
    }
    return mapTexts(ids,tuIds,$('#anTitle').textContent);
  };
  window.__anetMapAll=async()=>{await load();return mapTexts(Object.keys(data().docs),Object.keys(tuat().t).filter(id=>!tuat().t[id][5]),I18N.t('ANET · alle Fundorte (COS, TUAT)'),true);};
  $('#anAll').onclick = () => { catalog = !catalog; cosView = ''; nav.length = 0; render(); };
  $('#anHelp').onclick = () => { legend = !legend; $('#anHelp').classList.toggle('on', legend); if (catalog) { catalog = false; cosView = ''; } render(); };
  $('#anFilter').addEventListener('input', () => { const v = $('#anFilter').value.trim(); if (catalog) { qCat = v; cosView = ''; } else qChap = v; render(); });
  $('#anGrp').addEventListener('click', e => { const b = e.target.closest('button[data-grp]'); if (!b) return; grp = b.dataset.grp; try { localStorage.setItem('anGroup', grp); } catch { /* ohne Speicher */ } render(); });
  // Schriftgröße der Leiste (bleibt gespeichert)
  let fs = 1; try { fs = +localStorage.getItem('anFontSize') || 1; } catch { /* ohne Speicher */ }
  const setFs = v => { fs = Math.min(1.8, Math.max(0.7, Math.round(v * 10) / 10)); try { localStorage.setItem('anFontSize', String(fs)); } catch { /* ohne Speicher */ } $('#anBody').style.fontSize = fs === 1 ? '' : fs + 'em'; };
  setFs(fs);
  $('#anFsM').addEventListener('click', () => setFs(fs - 0.1));
  $('#anFsP').addEventListener('click', () => setFs(fs + 0.1));
  // Zum Vers springen und ihn auswählen (aus dem Reiter und aus dem Überblick)
  function gotoVerse(v, before) {
    v = +v; if (!v) return false;
    const row = host.$$('#rOut .row[data-l]').find(r => host.verseOf(r.dataset.l) === v);
    if (!row) return false;
    row.scrollIntoView({ block: 'center' }); row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 1200);
    if (before) before(); host.setCmtRow(row.dataset.l); return true;
  }
  $('#anBody').addEventListener('click', e => {
    const x = e.target.closest('a.anExt'); if (x) { e.preventDefault(); if (EXT.test(x.dataset.url)) window.api?.openExternal?.(window.AnetExternal.current(x.dataset.url)); return; }
    const a = e.target.closest('.anV'); if (a) { gotoVerse(a.dataset.v); return; }
    const ar = e.target.closest('button.anA[data-art]'); if (ar) { art = art === ar.dataset.art ? '' : ar.dataset.art; render(); return; }
    const cp = e.target.closest('.anCp'); if (cp) { navigator.clipboard.writeText(cp.dataset.cp).then(() => { cp.textContent = '✓'; setTimeout(() => { cp.textContent = '⧉'; }, 1200); }, () => {}); return; }
    const tu = e.target.closest('.anTuRef[data-tu]'); if (tu) { const t = tuText(tu.dataset.tu); if (t) { pushNav(); catalog = true; cosView = ''; qCat = tuWhere(t); render(); $('#anetPanel').scrollTop = 0; } return; }
    const co = e.target.closest('.anCos'); if (co) { pushNav(); catalog = true; cosView = co.dataset.cos; render(); $('#anetPanel').scrollTop = 0; return; }
    if (e.target.closest('.anBack')) { popNav(); return; }
    const bi = e.target.closest('.anBib'); if (bi) { const key = bi.dataset.key, v = +bi.dataset.v; catalog = false; cosView = ''; Promise.resolve(host.jumpTo(key + (v ? ':' + v : ''), e.metaKey || e.ctrlKey)).then(() => setTimeout(() => render(), 200)); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#anetPanel').hidden && !$('#anetPanel').classList.contains('docked') && !document.querySelector('dialog[open]')) { $('#anetPanel').hidden = true; e.stopPropagation(); } }, true);
  return {
    open, render, available, overview, load, gotoVerse, markRows,
    openExternal(url){if(EXT.test(url))window.api?.openExternal?.(window.AnetExternal.current(url));},
    refresh() { syncButton(); if (!$('#anetPanel').hidden) { if (!available()) $('#anetPanel').hidden = true; else render(); } },
    select() { if (!$('#anetPanel').hidden && !catalog) { if (!whole) render(); else mark(host.verseOf(host.cmtRow)); } },
  };
}
return { create };
})();
