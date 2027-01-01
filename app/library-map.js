// LibraryMap: eigener Zustand und explizite Anbindung an den Leser.
window.LibraryMap = (() => {
  'use strict';
  function create(host) {
  // ---------- Karte: Orte des Kapitels (OpenBible.info) auf einem Relief aus dem Copernicus-Höhenmodell ----------
  const BM = window.BMAP, BB = window.BBORD;
  // Schauplatz ohne Ortsnamen: In Genesis 34 ist „Schechem“ immer der Mann, die Stadt heißt nur „die Stadt“ (vgl. 33:18). [Buch, Kapitel, Verse, Ort, Länge]
  const SCENES = [['Genesis', 34, [20, 24, 25, 27, 28], 'Shechem', 35.282]];
  if (BM) for (const [book, c, vs, name, lon] of SCENES) { const b = BM.books.indexOf(book), p = BM.places.find(x => x[0] === name && x[2] === lon); if (b >= 0 && p && !p[4].some(q => q[0] === b && q[1] === c)) p[4].push(...vs.map(v => [b, c, v])); }
  // Derselbe Ort unter anderem Namen (map/gleiche.js): Nummer des vorhandenen Ortes oder -1; der andere Name kommt zu den weiteren Namen
  const gleich = pl => { const z = (window.KARTEN_GLEICH || {})[pl[0]]; if (typeof z !== 'string') return -1; const [n, lon] = z.split('|'); return BM.places.findIndex(p => p[0] === n && String(p[2]).startsWith(lon)); };
  const auchName = (p, n) => { const w = s => s.toLowerCase().replace(/[^a-z]/g, ''), l = String(p[9] || '').split(', ').filter(Boolean); if (n && w(n) !== w(p[0]) && !l.some(x => w(x) === w(n))) l.push(n); if (l.length) p[9] = l.join(', '); };
  // Orte der Werke des Josephus (ToposText, ODC-BY) werden zu den Bibelorten hinzugefügt; „Kapitel“ = Buch*1000+Kapitel (0 = Vorwort)
  if (BM && window.BMJOS) {
    BM.nOrig = BM.books.length; BM.j3 = new Set(); const km = (a, b) => Math.hypot((a[0] - b[0]) * 95, (a[1] - b[1]) * 111), nn = s => String(s).replace(/\(.*?\)/g, '').split('/')[0].toLowerCase().replace(/[^a-z]/g, ''), seen = new Map();
    window.BMJOS.forEach(w => {
      const bi = BM.books.push(w.title) - 1; if (w.depth3) BM.j3.add(bi); const map = w.places.map(pl => {
        const key = pl[0] + '|' + pl[2] + '|' + pl[3]; if (seen.has(key)) return seen.get(key);
        const neu = (window.KARTEN_GLEICH || {})[pl[0]]?.n || pl[0]; let ix = gleich(pl); if (ix >= 0) auchName(BM.places[ix], pl[0].replace(/\(.*?\)/g, '').split(/[/,]/)[0].replace(/ (R|Mt)\b\.?| river| Lake/gi, '').trim());
        else ix = BM.places.findIndex(p => !p[7] && nn(p[0]) === nn(pl[0]) && km([p[2], p[3]], [pl[2], pl[3]]) < 25); // gleicher Ort schon aus OpenBible?
        if (ix < 0) { ix = BM.places.push([neu, pl[1], pl[2], pl[3], [], '', []]) - 1; if (neu !== pl[0]) auchName(BM.places[ix], pl[0].replace(/ \(.*/, '')); }
        if (!BM.places[ix][7]) BM.places[ix][7] = { g: pl[4], pl: pl[5], wd: pl[6] };
        seen.set(key, ix); return ix;
      });
      Object.entries(w.by).forEach(([k, l]) => l.forEach(n => BM.places[map[n]][4].push(w.depth3 ? [bi, +k, 0] : [bi, Math.floor(k / 1000), k % 1000])));
    });
  }
  // Orte der rabbinischen Literatur (ALMA, Ido Wachtel/HUJI GIS): je Werk Orte und Abschnittsschlüssel (Pfad des Abschnitts, „|“-getrennt);
  // Einträge [Buch, Schlüssel, Segment, Stelle] – Schlüssel ist hier eine Zeichenkette, die Stelle dient als Link
  if (BM && window.BMALMA) {
    BM.alma = new Set(); const km = (a, b) => Math.hypot((a[0] - b[0]) * 95, (a[1] - b[1]) * 111), nn = s => String(s || '').replace(/\(.*?\)/g, '').toLowerCase().replace(/[^a-z]/g, ''), seen = new Map();
    // Derselbe Ort schon vorhanden? Gleicher Name; sonst gleicher hebräischer Name (ohne Vokalzeichen und Lesemütter) oder gleiches Umschrift-Gerüst
    // (Beth-shean = Bet Shean, Lydda = Lod, Jabneh = Yavne), auch über die weiteren Namen – jeweils nur bei nahezu gleicher Lage
    const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
    const heC = s => String(s || '').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]), heS = s => heC(s).replace(/[וי]/g, '').replace(/א$/, 'ה');
    const enS = s => String(s || '').replace(/\(.*?\)/g, '').toLowerCase().replace(/[^a-z]/g, '').replace(/th/g, 't').replace(/ph/g, 'f').replace(/sh/g, 's').replace(/tz|ts|z/g, 's').replace(/kh|ch/g, 'h').replace(/ck|q|c/g, 'k').replace(/[vw]/g, 'b').replace(/[aeiouyj]/g, '').replace(/(.)\1+/g, '$1').replace(/h$/, '');
    const alts = s => String(s || '').split(/[,;/]/).map(enS).filter(x => x.length > 2);
    const mk = (n, h, a, p) => { const ps = String(n || '').replace(/\(.*?\)/g, '').split(/[/,]/).map(x => x.trim()).filter(Boolean); // „Sepphoris/Diocaesarea (Palestine)“ -> zwei Namen
      return { n: nn(ps[0]), ns: ps.map(nn), s: enS(ps[0]), h: heS(h), hc: heC(h), a: alts(a).concat(ps.slice(1).map(enS).filter(x => x.length > 2)), j: !!(p && p[7] && !p[5]) }; }; // j: Ort nur aus ToposText (Josephus), ohne hebräischen Namen
    const KEY = BM.places.map(p => mk(p[0], p[5], p[9], p));
    const AREA = /^(region|region\/people|people group|country|body of water|sea_lake|sea\/strait|lake|river|natural area|mountain range|)$/;
    const find = pl => {
      const c = mk(pl[0], pl[4], pl[5]); let best = -1, bs = 1e9;
      for (let i = 0; i < BM.places.length; i++) {
        const p = BM.places[i], k = KEY[i], d = km([p[2], p[3]], [pl[2], pl[3]]);
        if (d >= 10) { if (d < 250 && k.ns.includes(c.n) && c.n.length > 2 && AREA.test(pl[1]) && AREA.test(p[1]) && 500 + d < bs) { bs = 500 + d; best = i; }
          // Gebiet/Land/Gewässer mit demselben hebräischen Namen, auch weit entfernt gesetzt (Perat = Euphrates, Mitsrayim = Egypt, Fars = Persia):
          // ALMA und OpenBible setzen den Punkt bei großen Flächen und Flüssen ganz verschieden; von mehreren Kandidaten der mit den meisten Bibelstellen
          else if (d < 1500 && c.hc.length > 1 && AREA.test(pl[1]) && AREA.test(p[1]) && p[5] && String(p[5]).split(/[,;/(]/).some(x => heC(x) === c.hc)) { const sc = 700 + (999 - Math.min(p[4].length, 999)) / 10 + d / 1e4; if (sc < bs) { bs = sc; best = i; } }
          continue; } // Gebiet/Land/Gewässer: die Quellen setzen den Mittelpunkt verschieden
        const sc = k.ns.includes(c.n) ? d : c.hc.length > 1 && k.hc === c.hc ? 20 + d : d < 4 && c.h.length > 1 && k.h === c.h ? 30 + d : d < 6 && ((c.s.length > 2 && (k.s === c.s || k.a.includes(c.s))) || (k.s.length > 2 && c.a.includes(k.s))) ? 40 + d
          : d < 0.55 && k.j && !AREA.test(pl[1]) && !AREA.test(p[1]) && km([pl[2], pl[3]], [35.235, 31.777]) > 3 ? 60 + d : -1; // zuletzt: dieselbe Fundstätte (ToposText und ALMA setzen Orte auf die Ausgrabung), auch bei ganz anderem Namen (Machairous = Mikhvar)
        if (sc >= 0 && sc < bs) { bs = sc; best = i; }
      }
      return best;
    };
    window.BMALMA.forEach(w => {
      let bi = BM.books.indexOf(w.title); if (bi < 0) bi = BM.books.push(w.title) - 1; BM.alma.add(bi);
      const map = w.places.map(pl => {
        const key = pl[0] + '|' + pl[2] + '|' + pl[3]; if (seen.has(key)) return seen.get(key);
        let ix = gleich(pl); if (ix < 0) ix = find(pl);
        if (ix < 0) { ix = BM.places.push([pl[0], pl[1], pl[2], pl[3], [], pl[4] || '', []]) - 1; KEY.push(mk(pl[0], pl[4], '')); }
        const p = BM.places[ix]; if (!p[5] && pl[4]) { p[5] = pl[4]; KEY[ix].h = heS(pl[4]); }
        const more = [nn(pl[0]) !== nn(p[0]) ? gleich(pl) >= 0 || String(p[9] || '').split(', ').includes(pl[0].split('/')[0]) ? pl[0].split('/')[0] : pl[0] : '', ...String(pl[5] || '').split(/[,;]/)].map(x => x.trim()).filter(Boolean); // weitere Namen (auch die abweichende ALMA-Umschrift)
        if (more.length) { const have = String(p[9] || '').split(', ').filter(Boolean); more.forEach(x => { if (!have.some(y => nn(y) === nn(x)) && nn(x) !== nn(p[0])) have.push(x); }); if (have.length) { p[9] = have.join(', '); KEY[ix].a = alts(p[9]); } }
        seen.set(key, ix); return ix;
      });
      Object.entries(w.by).forEach(([k, l]) => l.forEach(([n, v, ref, per]) => BM.places[map[n]][4].push([bi, k, v, ref, per || 'O'])));
    });
    // Prüfhilfe: Orte mit verschiedenem Namen, die weniger als 3 km auseinanderliegen (mögliche Doppelgänger: der eine nur aus ALMA, der andere ohne ALMA-Stellen) – in der Konsole: __mapNear()
    window.__mapNear = (lim = 3) => { const out = [], only = p => p[4].length && p[4].every(e => BM.alma.has(e[0])), none = p => !p[4].some(e => BM.alma.has(e[0])); BM.places.forEach((a, i) => { for (let j = i + 1; j < BM.places.length; j++) { const b = BM.places[j]; if (Math.abs(a[3] - b[3]) > 0.05) continue; const d = km([a[2], a[3]], [b[2], b[3]]); if (d < lim && ((only(a) && none(b)) || (only(b) && none(a)))) out.push([a[0], b[0], +d.toFixed(2), a[5] || '', b[5] || '']); } }); return out; };
  }
  // Epoche eines Eintrags [Buch, Kapitel, Vers, Stelle?, Epoche?]: Bibel (OpenBible), 2. Tempel (Josephus/Makkabäer), sonst aus ALMA
  const MPER = new Set(['B', 'S', 'T', 'A']); try { const v = JSON.parse(localStorage.getItem('mapPer') || 'null'); if (Array.isArray(v)) { MPER.clear(); v.forEach(x => MPER.add(x)); } } catch { /* egal */ }
  const mapPerOf = e => e[4] || (BM.nOrig != null && e[0] >= BM.nOrig && !(BM.alma && BM.alma.has(e[0])) ? 'S' : 'B');
  const mapPerOk = e => { const q = mapPerOf(e); return MPER.has(q === 'O' ? 'S' : q); };
  const mapPlaceOk = p => MPER.size === 4 || p[4].some(mapPerOk);
  // Farben der Epochen (dieselben wie auf den Epochen-Knöpfen und in der Legende, library.css) und Reihenfolge von früh nach spät
  const MPCOL = { B: '#d6382f', S: '#8e44ad', T: '#1f6fd8', A: '#2e8b57' }, MPORD = ['B', 'S', 'T', 'A'], MPNAME = { B: 'Tanach', S: '2. Tempel', T: 'Tannaiten', A: 'Amoräer' };
  const mapPm = i => (MP.pm || (MP.pm = BM.places.map(p => { let m = 0; p[4].forEach(e => { const q = mapPerOf(e); m |= 1 << Math.max(0, MPORD.indexOf(q === 'O' ? 'S' : q)); }); return m; })))[i]; // Epochen eines Ortes als Bitmaske
  const mapPerMask = () => MPORD.reduce((m, k, n) => m | (MPER.has(k) ? 1 << n : 0), 0);
  const mapCols = i => { if (MP.over?.farbe?.[i]) return [MP.over.farbe[i]]; const m = mapPm(i), e = (m & mapPerMask()) || m; return MPORD.filter((k, n) => e >> n & 1).map(k => MPCOL[k]); }; // früheste Epoche zuerst
  // Ortstypen der Quellen (OpenBible, ToposText, ALMA) auf Deutsch; werden über I18N weiter übersetzt
  const MTYPE = { settlement: 'Ortschaft', city: 'Stadt', village: 'Dorf', polity: 'Stadt oder Staat', country: 'Land', region: 'Gebiet', 'region/people': 'Gebiet oder Volk', 'people group': 'Volk', river: 'Fluss', 'body of water': 'Gewässer', sea_lake: 'Meer oder See', 'sea/strait': 'Meer', lake: 'See', mountain: 'Berg', 'mountain range': 'Gebirge', hill: 'Hügel', valley: 'Tal', wadi: 'Wadi', campsite: 'Lagerplatz', road: 'Straße', 'pass/road': 'Pass oder Straße', 'mountain pass': 'Pass', canal: 'Kanal', tree: 'Baum', structure: 'Bauwerk', building: 'Gebäude', gate: 'Tor', well: 'Brunnen', spring: 'Wasserquelle', pool: 'Teich', ford: 'Furt', cliff: 'Klippe', island: 'Insel', 'district in settlement': 'Stadtteil', rock: 'Fels', garden: 'Garten', altar: 'Altar', special: 'besonderer Ort', 'natural area': 'Landschaft', hall: 'Halle', field: 'Feld', forest: 'Wald', room: 'Raum', fortification: 'Festung', 'stone heap': 'Steinhaufen', 'sanctuary/temple': 'Heiligtum', deme: 'Demos', battlefield: 'Schlachtfeld', cape: 'Kap', monument: 'Denkmal', harbor: 'Hafen', location: 'Örtlichkeit' };
  const mapTypeT = ty => { const de = MTYPE[ty]; if (!de) return ty || ''; const k = 'Ortstyp: ' + de, v = I18N.t(k); return v === k ? de : v; }; // Schlüssel mit Vorsatz, damit einzelne Wörter (See, Tor, Land) nicht anderswo in der Oberfläche übersetzt werden
  const MAREA = /^(region|region\/people|people group|country|body of water|sea_lake|sea\/strait|lake|river|natural area|valley|wadi|canal)$/, MTRI = /^(mountain|mountain range|hill|cliff|rock)$/; // Flächen: kursiver Name ohne Punkt; Berge: Dreieck
  // feste Grundbeschriftung (Gewässer, Landschaften): [englisch, deutsch, hebräisch, Länge, Breite, ab Zoom, bis Zoom, Wasser?]
  const MBASE = [['Mediterranean Sea', 'Mittelmeer', 'הים התיכון', 30.6, 33.7, 0, 2.5, 1], ['Mediterranean Sea', 'Mittelmeer', 'הים התיכון', 34.25, 32.35, 2.5, 60, 1], ['Red Sea', 'Rotes Meer', 'ים סוף', 36.2, 25.4, 0, 6, 1], ['Persian Gulf', 'Persischer Golf', 'המפרץ הפרסי', 50.2, 27.9, 0, 6, 1], ['Caspian Sea', 'Kaspisches Meer', 'הים הכספי', 50.7, 40.6, 0, 6, 1], ['Black Sea', 'Schwarzes Meer', 'הים השחור', 34.5, 41.75, 0, 6, 1],
    ['Cyprus', 'Zypern', 'קפריסין', 33.2, 35.0, 0.3, 20, 0], ['Sinai', 'Sinai', 'סיני', 33.8, 29.5, 0.25, 12, 0], ['Nile', 'Nil', 'נילוס', 31.55, 27.2, 0.3, 30, 1], ['Euphrates', 'Euphrat', 'פרת', 39.75, 35.45, 0.3, 30, 1], ['Tigris', 'Tigris', 'חידקל', 43.2, 35.1, 0.3, 30, 1],
    ['Dead Sea', 'Totes Meer', 'ים המלח', 35.48, 31.5, 2.2, 200, 1], ['Sea of Galilee', 'See Genezareth', 'כנרת', 35.59, 32.82, 4.5, 200, 1], ['Jordan', 'Jordan', 'ירדן', 35.56, 32.2, 7, 200, 1]];
  const mapSecKey = () => { const s = host.view && host.view.sections && host.view.sections[host.view.idx]; return s && s.path ? s.path.filter(x => x !== '').join('|') : null; };
  // Jerusalem: OpenBible kennt für Tore, Türme, Teiche und Paläste nur den Stadtmittelpunkt. Hier sind Lagen nach Neh 3 und der Forschung gesetzt (vermutet, teils umstritten).
  const JERPOS = { 'Sheep Gate': [35.2364, 31.7808], 'Fish Gate': [35.2305, 31.7815], 'Gate of Yeshanah': [35.2290, 31.7800], 'Valley Gate': [35.2263, 31.7720], 'Dung Gate': [35.2325, 31.7690], 'Fountain Gate': [35.2352, 31.7698], 'Water Gate': [35.2370, 31.7728], 'Horse Gate': [35.2368, 31.7770], 'East Gate': [35.2374, 31.7788], 'Muster Gate': [35.2368, 31.7798], 'Corner Gate': [35.2282, 31.7774], 'Ephraim Gate': [35.2275, 31.7790], 'Benjamin Gate': [35.2318, 31.7822], 'Potsherd Gate': [35.2312, 31.7686], 'Shallecheth': [35.2337, 31.7777],
    'Tower of the Ovens': [35.2303, 31.7766], 'Tower of Hananel': [35.2360, 31.7803], 'Tower of the Hundred': [35.2364, 31.7804], 'Millo': [35.2362, 31.7752], 'Jebus': [35.2362, 31.7738], 'Lower Pool': [35.2348, 31.7692],
    'House of the Forest of Lebanon': [35.2363, 31.7764], 'Hall of the Throne': [35.2363, 31.7764], 'Hall of Pillars': [35.2363, 31.7764], 'Hall of Judgment': [35.2363, 31.7764] };
  BM.places.forEach(p => { const q = JERPOS[p[0]]; if (q && !p[7] && Math.abs(p[2] - 35.234) < 0.003 && p[3] > 31.776 && p[3] < 31.781) { p[2] = q[0]; p[3] = q[1]; p[8] = 1; } });
  const kartenBuch = () => { const t = host.view?.group?.title || ''; return BM.books.includes(t) ? t : (window.LibraryWorks?.titlesFor(t) || []).find(x => BM.books.includes(x)) || t; }; // „Makkabäer I“ heißt in den Kartendaten „The Book of Maccabees I“
  const mapJosKey = () => { const s = host.view && host.view.sections && host.view.sections[host.view.idx], p = s && s.path; if (!p) return null; if (p[0] === 'Preface') return 0; const nums = p.filter(x => typeof x === 'number'); return nums.length >= 1 ? nums[0] + 1 : null; }; // Seitenabschnitt = Buch (Kapitel stehen darin)
  const MP = { img: null, ok: false, s: 1, tx: 0, ty: 0, cur: [], sel: -1, alt: -1, byChap: null, byBook: null, over: null, drag: null, lay: [], rul: null, grp: null, vsel: null, vnum: 0, hov: -1, rhov: null, sort: 'az', dense: false };
  try { if (localStorage.getItem('mapSort') === 'occ') MP.sort = 'occ'; } catch { /* egal */ }
  // Names repeat during every gesture and hover. Keep bounded metrics per actual canvas font.
  const textWidths = new Map();
  function mapTextWidth(g, text) {
    const key = g.font + '\0' + (g.letterSpacing || '0px') + '\0' + text;
    if (textWidths.has(key)) return textWidths.get(key);
    const width = g.measureText(text).width;
    if (textWidths.size >= 2048) textWidths.clear();
    textWidths.set(key, width); return width;
  }
  document.fonts?.addEventListener('loadingdone', () => textWidths.clear());
  const mapPx = p => [(p[2] - BM.W0) * BM.ppd * BM.k, (BM.N0 - p[3]) * BM.ppd];
  const mapHe = p => p[5] || '';
  const mapLabel = i => MP.over?.siteNames?.[i] || MP.over?.names?.[i] || BM.places[i][0]; // Fundorte von außen: deren Name statt des OpenBible-Namens in der Nähe
  const mapXY = (lon, lat) => [(lon - BM.W0) * BM.ppd * BM.k, (BM.N0 - lat) * BM.ppd];
  const mapConf = p => p[8] ? 400 : (p[6] && p[6][0] ? p[6][0][3] : 1000);   // Sicherheit der wahrscheinlichsten Zuordnung (Promille, neuestes Jahrzehnt)
  // Orte, deren Verse in einem Gliederungs-ref liegen („1:27-2:5“, „15:32-37, 16:14-19“)
  function mapRanges(ref) {
    return String(ref).split(',').map(part => {
      const m = part.trim().match(/^(\d+)(?::(\d+))?(?:\s*[-–]\s*(\d+)(?::(\d+))?)?$/); if (!m) return null; let a, b;
      if (m[2]) { a = +m[1] * 10000 + +m[2]; b = m[4] ? +m[3] * 10000 + +m[4] : m[3] ? +m[1] * 10000 + +m[3] : a; } else { a = +m[1] * 10000; b = (m[3] ? +m[3] : +m[1]) * 10000 + 9999; }
      return [a, b];
    }).filter(Boolean);
  }
  function mapByBook() { if (MP.byBook) return MP.byBook; MP.byBook = new Map(); BM.places.forEach((p, i) => p[4].forEach(([b, c, v]) => { if (typeof c !== 'number') return; if (!MP.byBook.has(b)) MP.byBook.set(b, []); MP.byBook.get(b).push([i, c * 10000 + v, c * 10000 + (v ? v : 9999)]); })); return MP.byBook; }
  function mapForRef(title, ref) { // -> [{i, vs}]
    const bi = BM.books.indexOf(title); if (bi < 0) return []; const rg = mapRanges(ref); if (!rg.length) return []; const out = new Map();
    (mapByBook().get(bi) || []).forEach(([i, lo, hi]) => { if (rg.some(([a, b]) => hi >= a && lo <= b)) { if (!out.has(i)) out.set(i, []); out.get(i).push(lo % 10000); } });
    return [...out].map(([i, vs]) => ({ i, vs }));
  }
  function mapChapPlaces() {
    if (MP.over) return MP.over.list;
    if (!BM || !host.view || !host.view.group) return [];
    const bi = BM.books.indexOf(kartenBuch()); const jos = bi >= 0 && !!BM.j3 && BM.j3.has(bi), alm = bi >= 0 && !!BM.alma && BM.alma.has(bi), ch = alm ? mapSecKey() : jos ? mapJosKey() : host.auChapter(); if (bi < 0 || ch == null) return [];
    if (!MP.byChap) { MP.byChap = new Map(); BM.places.forEach((p, i) => p[4].forEach(([b, c, v]) => { const k = b + '|' + c; let m = MP.byChap.get(k); if (!m) MP.byChap.set(k, m = new Map()); if (!m.has(i)) m.set(i, []); m.get(i).push(v); })); }
    if (jos) { // Josephus: alle Kapitel des Buches (bzw. Vorwort)
      const u = new Map(); MP.byChap.forEach((mm, k) => { const [b, c] = k.split('|').map(Number); if (b !== bi || (ch === 0 ? c !== 0 : Math.floor(c / 1000) !== ch)) return; mm.forEach((vs, i) => { if (!u.has(i)) u.set(i, []); u.get(i).push(...vs); }); });
      return [...u].map(([i, vs]) => ({ i, vs }));
    }
    const m = MP.byChap.get(bi + '|' + ch); return m ? [...m].map(([i, vs]) => ({ i, vs })) : [];
  }
  function mapRefresh() {
    if (!BM) return; if (MP.over?.zeit && !host.$('#mapPanel').hidden) { const o = MP.over; MP.over = null; const n = mapChapPlaces().length; MP.over = o; host.$('#mapBtn').classList.toggle('empty', !n); host.btnLbl('#mapBtn', '🗺', 'Karte', n); return; } // Zeitregler offen: die Karte bleibt bei ihrem Ereignis
    MP.over = null; MP.grp = null; MP.vsel = null; MP.cur = mapChapPlaces(); host.$('#mapBtn').hidden = false; host.$('#mapBtn').classList.toggle('empty', !MP.cur.length); /* ohne Orte: Knopf farblos, die Karte lässt sich trotzdem öffnen */ host.btnLbl('#mapBtn', '🗺', 'Karte', MP.cur.length);
    if (!host.$('#mapPanel').hidden) { MP.sel = -1; mapFit(); mapInfo(); mapDraw(); }
  }
  function mapSize() { const cv = host.$('#mapCv'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; const w = Math.max(50, Math.round(r.width * d)), h = Math.max(50, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return { w, h, d }; }
  const MAPZ = 14; // größter Zoom außerhalb von Jerusalem und der feinen Kacheln (das Relief hat 150 Pixel je Grad; darüber ist nur noch Unschärfe zu sehen)
  const mapNearJer = (lon, lat) => Math.abs(lon - 35.235) < 0.2 && Math.abs(lat - 31.775) < 0.17;
  const mapInMap = p => { const [x, y] = mapPx(p); return x >= 0 && y >= 0 && x <= BM.w && y <= BM.h; }; // Rom u. a. liegen außerhalb des Reliefs
  const mapCur = () => MPER.size === 4 || MP.over?.zeit || MP.over?.funde || MP.over?.texte ? MP.cur : MP.cur.filter(c => mapPlaceOk(BM.places[c.i])); // Orte des Kapitels, die der Epochenfilter durchlässt
  // Die Karte darf nicht aus dem Bild rutschen: ist sie kleiner als die Fläche, wird sie zentriert; sonst bleibt höchstens ein Rand von 30 % frei
  function mapClamp() {
    const { w, h } = mapSize(), lo = Math.min(w / BM.w, h / BM.h); if (MP.s < lo) MP.s = lo;
    const W = BM.w * MP.s, H = BM.h * MP.s, mx = Math.min(w * 0.3, Math.max(0, (W - w) / 2)), my = Math.min(h * 0.3, Math.max(0, (H - h) / 2));
    MP.tx = W <= w ? (w - W) / 2 : Math.min(mx, Math.max(w - W - mx, MP.tx)); MP.ty = H <= h ? (h - H) / 2 : Math.min(my, Math.max(h - H - my, MP.ty));
  }
  // Punkte (Kartenpixel) einpassen; die Ränder zählen in Bildschirmpixeln: rechts bleibt Platz für Namen und die Knopfleiste
  function mapFitPts(pts, cap) {
    const { w, h, d } = mapSize(), all = Math.min(w / BM.w, h / BM.h);
    if (!pts.length && document.documentElement.classList.contains('handy')) { // hohes, schmales Bild: Karte füllt es ganz, das Land in der Mitte
      const [x, y] = mapXY(35.2, 32); MP.s = Math.max(w / BM.w, h / BM.h) * 1.5; MP.tx = Math.min(0, Math.max(w - BM.w * MP.s, w / 2 - x * MP.s)); MP.ty = Math.min(0, Math.max(h - BM.h * MP.s, h / 2 - y * MP.s)); return; }
    if (!pts.length) { MP.s = all; MP.tx = (w - BM.w * all) / 2; MP.ty = (h - BM.h * all) / 2; return; }
    const mL = Math.min(44 * d, w * 0.1), mR = Math.min(118 * d, w * 0.24), mT = MP.over?.zeit ? Math.min(66 * d, h * 0.28) : Math.min(34 * d, h * 0.1), mB = Math.min(40 * d, h * 0.12), aw = w - mL - mR, ah = h - mT - mB;
    const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    MP.s = Math.min(Math.max(Math.min(aw / Math.max(x1 - x0, 1e-9), ah / Math.max(y1 - y0, 1e-9)), all), cap);
    MP.tx = mL + aw / 2 - (x0 + x1) / 2 * MP.s; MP.ty = mT + ah / 2 - (y0 + y1) / 2 * MP.s;
  }
  // Aufteilung: im breiten Fenster steht der Text links neben der Karte, sonst darunter. Eingeklappt (wird gemerkt) kommt er für jeden neu gewählten Ort wieder.
  const LAY = { fold: false, at: -1, hzu: true, hat: '' }; try { LAY.fold = localStorage.getItem('mapFold') === '1'; LAY.hzu = localStorage.getItem('mapFoldH') !== '0'; } catch { /* egal */ }
  // Am Handy ist der Text anfangs eingeklappt: Die Karte hat den Platz, bis man einen Ort, Weg, ein Themenblatt oder ⏳ wählt. layWas: das gerade Gewählte ('' = nichts)
  const layWas = () => MP.sel >= 0 ? 'o' + MP.sel : MP.grp ? 'g' + MP.grp : MP.over?.blatt ? 'b' + MP.over.blatt.id : MP.over?.reich ? 'r' + MP.over.reich.id : MP.route && !MP.over?.zeit ? 'w' + MP.route.id : MP.over?.zeit ? 'z' : MP.over?.funde || MP.over?.texte ? 'f' + (MP.over.fund || '') + MP.over.fort : '';
  const layName = () => MP.sel >= 0 ? MP.over?.names?.[MP.sel] || mapLoc(BM.places[MP.sel][0]) : MP.over?.reich && !MP.over.mit ? '▦ ' + gebSpr(MP.over.reich.name) : MP.over?.zeit ? '⏳ ' + (MP.over.label || '') : MP.over?.funde ? '🏺 ' + (ZT.F.find(x => x.id === MP.over.fund)?.name || MP.over.label) : MP.over?.texte ? vzBild(MP.over.art || 'c') + ' ' + (MP.over.fort >= 0 ? mapLabel(MP.over.fort) : MP.over.label) : MP.cur?.length ? `${I18N.t('Orte')} (${mapCur().length})` : I18N.t('Quellen der Karte');
  // Neben dem Text ist für Liste, Karte und Text zugleich oft kein Platz: dann steht immer nur eine der beiden Spalten offen
  const mapEng = () => { const P = host.$('#mapPanel'), T = host.$('#mapScroll'); return P.clientWidth - (T.offsetWidth || parseInt(P.style.getPropertyValue('--map-side')) || 300) - 7 < 620; };
  const textHer = () => { if (ZT.offen && host.$('#mapPanel').classList.contains('mapWide') && mapEng()) { ZT.offen = false; zeitForm(); } };
  function mapLay() {
    const P = host.$('#mapPanel'); if (!P || P.hidden) return;
    const phone = document.documentElement.classList.contains('handy'), wide = !phone && P.clientWidth >= 720, off = phone ? LAY.hzu && (!layWas() || layWas() === LAY.hat) : LAY.fold && (MP.sel < 0 || MP.sel === LAY.at) || wide && mapEng() && host.$('#mapWrap').classList.contains('hoch'), b = host.$('#mapFold');
    const rtl = document.documentElement.dir === 'rtl', griff = (zu, rechts) => `<i>${zu === (rechts !== rtl) ? '‹' : '›'}</i>`, W = host.$('#mapWrap'), L = host.$('#mapListe'), auf = W.classList.contains('hoch');
    W.classList.toggle('platz', !phone && BM && zeitPlatz()); L.innerHTML = griff(!auf, false); L.title = I18N.t(auf ? 'Liste ausblenden' : 'Zeitleiste und alle Karten, nach Zeit geordnet'); L.setAttribute('aria-label', L.title); L.setAttribute('aria-expanded', String(auf));
    if (wide) b.innerHTML = griff(off, true); else b.textContent = off ? '▴' : '▾'; b.title = I18N.t(off ? 'Text einblenden' : 'Text ausblenden'); b.setAttribute('aria-label', b.title); if (phone && BM) { b.textContent += ' ' + layName(); }
    if (P.classList.contains('mapWide') === wide && P.classList.contains('mapOff') === off) return;
    const cv = host.$('#mapCv'), d = window.devicePixelRatio || 1, r0 = cv.getBoundingClientRect(), fitted = mapFitted(); P.classList.toggle('mapWide', wide); P.classList.toggle('mapOff', off); LAY.oben?.();
    const r1 = cv.getBoundingClientRect(); if (MP.ok && r0.width) { MP.tx -= (r1.left - r0.left) * d; MP.ty -= (r1.top - r0.top) * d; mapClamp(); if (fitted) MP.fit = [MP.s, MP.tx, MP.ty]; } // das Gelände bleibt am Bildschirm stehen
  }
  function mapFull(on) { if (!on && document.documentElement.dataset.tab === 'karte') return; // im Reiter „Karte & Zeit“ ist sie immer groß
    const P = host.$('#mapPanel'), b = host.$('#mapFull'); if (P.classList.contains('mapFull') === on) return; P.classList.toggle('mapFull', on); b.classList.toggle('on', on); b.title = I18N.t(on ? 'Zurück zur normalen Größe (Esc)' : 'Karte im ganzen Fenster (Esc: zurück)');
    host.onVoll?.(); if (P.hidden) return; mapLay(); MP.sel >= 0 ? mapSelect(MP.sel, true) : mapFit(); mapDraw(); }
  const mapFitted = () => !!MP.fit && MP.fit[0] === MP.s && MP.fit[1] === MP.tx && MP.fit[2] === MP.ty; // seit dem Einpassen nicht bewegt
  function mapFit() { mapLay(); mapFit0(); MP.fit = [MP.s, MP.tx, MP.ty]; }
  function mapFit0() {
    if (MP.over?.funde || MP.over?.art === 'i') { mapFitPts([[34.2, 31], [36.3, 33.4]].map(q => mapXY(...q)), MAPZ); return; } // die meisten Funde liegen im Land; Ägypten und Mesopotamien zeigt das Herauszoomen
    if (MP.over?.reich && !MP.over.blatt) { gebGanz(); return; } if (MP.over?.zeit) { zeitFit(); return; }
    let pl = mapCur().map(c => BM.places[c.i]).filter(mapInMap);
    const inJ = pl.filter(p => p[2] > JER_BOX[0] && p[2] < JER_BOX[2] && p[3] > JER_BOX[1] && p[3] < JER_BOX[3]);
    if (inJ.length >= 4 && inJ.length >= pl.length * 0.6) pl = inJ; // die meisten Orte liegen in Jerusalem (z. B. Neh 3): dorthin einpassen, Ausreißer bleiben außerhalb des Bildes
    mapFitPts(pl.map(mapPx), pl.length === 1 ? 3 : pl.length && pl.length === inJ.length ? 3000 : MAPZ);
  }
  // Bildschirmpositionen. Orte bleiben an ihrer wahren Lage; nur (nahezu) deckungsgleiche Orte werden zu einem kleinen Kreis aufgefächert (höchstens 8),
  // größere Haufen werden zu einer Zählblase (Klick zoomt hinein). Die Gruppen entstehen um den jeweils wichtigsten Ort, nicht als Kette.
  function mapLayout() {
    const { d, w, h } = mapSize(), lay = [], inCh = new Set(MP.cur.map(c => c.i)), e = 14 * d;
    const pts = mapCur().map(c => { const p = BM.places[c.i], [x, y] = mapPx(p), o = { i: c.i, x: x * MP.s + MP.tx, y: y * MP.s + MP.ty, chap: true, n: p[4].length };
      if (x < 0 || y < 0 || x > BM.w || y > BM.h) { o.off = Math.atan2(o.y - h / 2, o.x - w / 2); o.x = Math.min(w - e, Math.max(e, o.x)); o.y = Math.min(h - 36 * d, Math.max(MP.over?.zeit ? 66 * d : e, o.y)); } // außerhalb des Reliefs: Pfeil am Bildrand
      return o; }).filter(o => !MP.over?.texte || o.off == null);
    if (MP.over?.texte) return texteLage(pts, d);
    const vis = pts.filter(o => o.x > 0 && o.y > 0 && o.x < w && o.y < h).length, dense = vis > 40, near = (dense ? 8 : 13) * d, used = new Array(pts.length).fill(false);
    MP.dense = dense;
    const ord = pts.map((_, k) => k).sort((a, b) => (pts[b].i === MP.sel) - (pts[a].i === MP.sel) || pts[b].n - pts[a].n);
    ord.forEach(ai => {
      if (used[ai]) return; used[ai] = true; const a = pts[ai]; if (a.i === MP.sel) { lay.push(a); return; } // der gewählte Ort steht immer für sich
      const grp = [ai]; let ext = 0;
      ord.forEach(bi => { if (used[bi] || pts[bi].i === MP.sel) return; const dd = Math.hypot(a.x - pts[bi].x, a.y - pts[bi].y); if (dd < near) { used[bi] = true; grp.push(bi); if (dd > ext) ext = dd; } });
      if (grp.length === 1) { lay.push(a); return; }
      const same = ext < 4 * d, cx = grp.reduce((t, k) => t + pts[k].x, 0) / grp.length, cy = grp.reduce((t, k) => t + pts[k].y, 0) / grp.length;
      if (grp.length <= 8 && (same || !dense)) { const R = (dense ? (grp.length === 2 ? 7 : 6 + grp.length * 1.4) : (grp.length === 2 ? 11 : 9 + grp.length * 2)) * d;
        grp.sort((p, q) => BM.places[pts[p].i][0].localeCompare(BM.places[pts[q].i][0])).forEach((k, n) => { const an = -Math.PI / 2 + n * 2 * Math.PI / grp.length + (grp.length === 2 ? Math.PI / 2 : 0); lay.push({ i: pts[k].i, x: cx + R * Math.cos(an), y: cy + R * Math.sin(an), chap: true, n: pts[k].n, spread: true, cx, cy, off: pts[k].off }); });
      } else if (grp.length > 8 || same) lay.push({ i: a.i, x: cx, y: cy, chap: true, n: a.n, bub: grp.map(k => pts[k].i) });
      else grp.forEach(k => lay.push(pts[k])); // viele Orte, aber nicht deckungsgleich: an der wahren Lage lassen (kleinere Marker)
    });
    if (host.$('#mapAll').checked) { const mask = mapPerMask(), all = MPER.size === 4; BM.places.forEach((p, i) => { if (inCh.has(i) || !(all || (mapPm(i) & mask))) return; const [x, y] = mapPx(p); lay.push({ i, x: x * MP.s + MP.tx, y: y * MP.s + MP.ty, chap: false, n: p[4].length }); }); }
    return lay;
  }
  function mapDraw() {
    if (HIS.raf) { cancelAnimationFrame(HIS.raf); HIS.raf = 0; }
    if (host.$('#mapPanel').hidden || !MP.ok) return; const cv = host.$('#mapCv'), { w, h, d } = mapSize(), g = cv.getContext('2d');
    mapClamp();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#7aa0be'; g.fillRect(0, 0, w, h);
    g.imageSmoothingQuality = 'high'; g.drawImage(MP.img, MP.tx, MP.ty, BM.w * MP.s, BM.h * MP.s);
    mapHiDraw(g, w, h); gebDraw(g, d); mapWaterDraw(g, d, w, h); mapRoadsDraw(g, d, w, h); mapRegenDraw(g, d); // feines Relief, Gewässer und römische Straßen liegen unter allem anderen
    const r = d, ll = I18N.lang, FONT = '-apple-system, system-ui, sans-serif';
    MP.lay = mapLayout();
    const chap = MP.lay.filter(o => o.chap), R0 = (MP.dense ? 4 : 6) * r, fade = o => !!MP.vsel && !MP.vsel.has(o.i);
    mapJerDraw(g, r, chap);
    if (BB && host.$('#mapBord').checked) {
      g.save(); g.lineJoin = 'round'; g.setLineDash([6 * r, 4 * r]); g.strokeStyle = 'rgba(120,20,60,.85)'; g.lineWidth = 1.6 * r;
      BB.lines.forEach(l => { g.beginPath(); l.forEach(([x, y], k) => { const X = x * MP.s + MP.tx, Y = y * MP.s + MP.ty; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); });
      g.restore(); g.font = `italic 600 ${13 * r}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(100,15,50,.9)'; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3 * r; g.lineJoin = 'round';
      BB.names.forEach(n => { const t = (ll === 'de' ? n[1] : ll === 'he' && n[2] ? n[2] : n[0]).toUpperCase(), X = n[3] * MP.s + MP.tx, Y = n[4] * MP.s + MP.ty; if (X < 0 || Y < 0 || X > w || Y > h) return; g.strokeText(t, X, Y); g.fillText(t, X, Y); });
      g.textAlign = 'start';
    }
    g.textAlign = 'start'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // Hindernisse für Namen: Bedienelemente auf der Karte, Maßstab, Marker
    const boxes = [], hit = a => boxes.some(q => a.x < q.x + q.w && a.x + a.w > q.x && a.y < q.y + q.h && a.y + a.h > q.y), inside = b => b.x >= 3 * r && b.y >= 2 * r && b.x + b.w <= w - 3 * r && b.y + b.h <= h - 2 * r;
    { const cb = cv.getBoundingClientRect(); ['#mapZoomB', '#mapJer', '#mapRuler', '#mapEb', '#mapOpts', '#mapFold', '#mapListe'].forEach(s => { const el = host.$(s); if (!el || el.hidden) return; const b = el.getBoundingClientRect(); if (b.width) boxes.push({ x: (b.left - cb.left) * d - 3 * r, y: (b.top - cb.top) * d - 3 * r, w: b.width * d + 6 * r, h: b.height * d + 6 * r, z: 1 }); }); }
    const sbar = mapScale(w, h, r); boxes.push(sbar.box);
    const txt = (t, x, y, fill, lw, halo) => { g.lineWidth = (lw || 3.5) * r; g.strokeStyle = halo || 'rgba(255,255,255,.9)'; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); };
    // Kandidaten für einen Namen: rechts, links, oben, unten – nur wo frei und ganz im Bild
    const spot = (o, tw, th, off, force) => {
      const c = [[o.x + off, o.y - th / 2], [o.x - off - tw, o.y - th / 2], [o.x - tw / 2, o.y - off - th], [o.x - tw / 2, o.y + off]]; if (o.spread && o.x < o.cx - 1) c.unshift(c.splice(1, 1)[0]);
      const bs = c.map(([bx, by]) => ({ x: bx - 2 * r, y: by, w: tw + 4 * r, h: th })); return bs.find(b => inside(b) && !hit(b)) || (force ? bs.find(inside) || bs[0] : null);
    };
    const isArea = o => !MP.over?.texte && !o.spread && !o.bub && o.off == null && o.i !== MP.sel && MAREA.test(BM.places[o.i][1]);
    chap.forEach(o => { if (!isArea(o)) { const R = o.bub ? 13 * r : MP.over?.texte ? 11 * r : o.i === MP.sel ? 9 * r : R0 + 2 * r; boxes.push({ x: o.x - R, y: o.y - R, w: 2 * R, h: 2 * R }); } });
    fundLage(chap, r, w, h, boxes);
    // gewählter Ort: Platz für Marker und Namen zuerst sichern, gezeichnet wird er zuletzt (über allem)
    let so = null;
    if (MP.sel >= 0) { so = MP.lay.find(o => o.i === MP.sel && !o.bub); if (!so) { const [x, y] = mapPx(BM.places[MP.sel]); so = { i: MP.sel, x: x * MP.s + MP.tx, y: y * MP.s + MP.ty, chap: false }; }
      if (so.x < -20 || so.y < -20 || so.x > w + 20 || so.y > h + 20) so = null;
      else { if (!so.chap) boxes.push({ x: so.x - 9 * r, y: so.y - 9 * r, w: 18 * r, h: 18 * r }); g.font = `700 ${15 * r}px ${FONT}`; so.name = mapLabel(so.i); so.tw = mapTextWidth(g, so.name); so.lb = spot(so, so.tw, 18 * r, 12 * r, true); boxes.push(so.lb); } }
    // Flächen (Gebiete, Gewässer, Völker): kursiver Name auf der Lage statt eines Punktes; wo dafür kein Platz ist, bleibt es beim Marker
    const areaFont = `italic 600 ${13.5 * r}px ${FONT}`; g.font = areaFont;
    chap.filter(isArea).sort((a, b) => b.n - a.n).forEach(o => { const name = mapLabel(o.i), tw = mapTextWidth(g, name), bb = { x: o.x - tw / 2 - 3 * r, y: o.y - 8 * r, w: tw + 6 * r, h: 16 * r };
      if (inside(bb) && !hit(bb)) { o.area = true; o.lb = bb; o.name = name; boxes.push(bb); } else boxes.push({ x: o.x - R0 - 2 * r, y: o.y - R0 - 2 * r, w: 2 * R0 + 4 * r, h: 2 * R0 + 4 * r }); });
    chap.forEach(o => { for (const q of [o.tb, o.zb]) if (q) boxes.push(q); }); blattZahlen(g, r, { boxes, inside }); gebNamen(g, r, { boxes, hit, inside, txt }); g.lineJoin = 'round';
    // Grundbeschriftung (Gewässer, Landschaften), dezent und nur wo nichts anderes liegt
    g.font = `italic ${12 * r}px ${FONT}`;
    const shown = new Set(MP.lay.map(o => BM.places[o.i][0]));
    MBASE.forEach(b => { if (MP.s < b[5] || MP.s >= b[6] || shown.has(b[0])) return; const t = ll === 'de' ? b[1] : ll === 'he' ? b[2] : b[0], [x, y] = mapXY(b[3], b[4]), X = x * MP.s + MP.tx, Y = y * MP.s + MP.ty, tw = mapTextWidth(g, t), bb = { x: X - tw / 2 - 3 * r, y: Y - 8 * r, w: tw + 6 * r, h: 16 * r };
      if (!inside(bb) || hit(bb)) return; boxes.push(bb); g.globalAlpha = 0.85; txt(t, X - tw / 2, Y, b[7] ? '#1f4f7a' : '#5a4524', 2.5, 'rgba(255,255,255,.55)'); g.globalAlpha = 1; });
    blattWeg(g, r); mapRouteDraw(g, r); // Routen liegen unter Markern und Namen
    // übrige Orte („alle Orte“): kleine Punkte in der Farbe der frühesten Epoche
    const colc = {}, col1 = i => { const k = mapPm(i); return colc[k] || (colc[k] = mapCols(i)[0] || MPCOL.B); };
    g.globalAlpha = 0.85; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r; MP.lay.forEach(o => { if (o.chap || o.x < -4 || o.y < -4 || o.x > w + 4 || o.y > h + 4) return; g.beginPath(); g.arc(o.x, o.y, 3 * r, 0, 7); g.fillStyle = col1(o.i); g.fill(); g.stroke(); }); g.globalAlpha = 1;
    chap.filter(o => o.spread).forEach(o => { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5 * r; g.beginPath(); g.moveTo(o.cx, o.cy); g.lineTo(o.x, o.y); g.stroke(); });
    // Marker: Kreis (Ort), Dreieck (Berg), Pfeil (außerhalb der Karte); unsichere Zuordnung als hohler Ring; mehrere Epochen als mehrfarbiger Ring
    const marker = (o, on) => {
      if (MP.over?.texte && !on) { zahlDraw(g, r, o, texteBei(o.i).length, false); return; }
      const p = BM.places[o.i], cols = on ? ['#ffcc00'] : mapCols(o.i), col = cols[0] || MPCOL.B, unc = !on && mapConf(p) < 500, R = on ? 8 * r : R0;
      const shape = () => { g.beginPath();
        if (o.off != null) { const a = o.off, q = k => [o.x + Math.cos(a + k) * R * 1.5, o.y + Math.sin(a + k) * R * 1.5]; g.moveTo(...q(0)); g.lineTo(...q(2.5)); g.lineTo(...q(-2.5)); g.closePath(); }
        else if (MTRI.test(p[1])) { g.moveTo(o.x, o.y - R * 1.2); g.lineTo(o.x + R * 1.1, o.y + R * 0.8); g.lineTo(o.x - R * 1.1, o.y + R * 0.8); g.closePath(); }
        else g.arc(o.x, o.y, R, 0, 7); };
      if (cols.length > 1 && !MP.dense && !unc && o.off == null && !MTRI.test(p[1])) { // Ort kommt in mehreren Epochen vor
        g.beginPath(); g.arc(o.x, o.y, R + 3.6 * r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.6 * r;
        cols.forEach((c, k) => { g.beginPath(); g.arc(o.x, o.y, R + 1.6 * r, -Math.PI / 2 + k * 2 * Math.PI / cols.length, -Math.PI / 2 + (k + 1) * 2 * Math.PI / cols.length); g.strokeStyle = c; g.stroke(); });
        g.beginPath(); g.arc(o.x, o.y, R - 0.6 * r, 0, 7); g.fillStyle = col; g.fill(); return; }
      shape(); g.fillStyle = unc ? 'rgba(255,255,255,.82)' : col; g.fill(); g.lineWidth = (unc ? 2.4 : MP.dense && !on ? 1.3 : 2) * r; g.strokeStyle = unc ? col : '#fff'; g.stroke();
      if (on) { g.beginPath(); g.arc(o.x, o.y, R + 1.8 * r, 0, 7); g.lineWidth = 1.2 * r; g.strokeStyle = '#222'; g.stroke(); }
    };
    chap.forEach(o => { if (o.bub || o.area || o.i === MP.sel) return; g.globalAlpha = fade(o) ? 0.3 : 1; marker(o, false); }); g.globalAlpha = 1; blattZahlen(g, r, { boxes, inside }, true);
    chap.forEach(o => { if (!o.bub) return; if (MP.over?.texte) { zahlDraw(g, r, o, o.bub.reduce((n, i) => n + texteBei(i).length, 0), false, true); o.R = 13 * r; return; } const R = (10 + Math.min(5, o.bub.length / 8)) * r, t = String(o.bub.length); o.R = R; g.beginPath(); g.arc(o.x, o.y, R, 0, 7); g.fillStyle = 'rgba(255,255,255,.94)'; g.fill(); g.lineWidth = 2.4 * r; g.strokeStyle = col1(o.i); g.stroke();
      g.font = `700 ${11 * r}px ${FONT}`; g.fillStyle = '#222'; g.fillText(t, o.x - mapTextWidth(g, t) / 2, o.y + 0.5 * r); });
    if (MP.over?.texte && MP.over.fort >= 0) { const o = chap.find(q => q.i === MP.over.fort && !q.bub); if (o) zahlDraw(g, r, o, texteBei(o.i).length, true); } // der gewählte Ort liegt obenauf
    if (MP.over?.texte) texteNamen(g, r, chap, txt, FONT);
    if (MP.sel >= 0) { // andere mögliche Lagen des gewählten Ortes (unter 5 % nur in der Liste)
      const me = so, al = BM.places[MP.sel][6] || []; g.font = `${11 * r}px ${FONT}`;
      al.forEach((a, k) => { if (k === 0 || (a[3] < 50 && k !== MP.alt)) return; const [x0, y0] = mapXY(a[1], a[2]), X = x0 * MP.s + MP.tx, Y = y0 * MP.s + MP.ty, on = k === MP.alt, R = (5 + a[3] / 1000 * 5) * r;
        if (me && Math.hypot(X - me.x, Y - me.y) < 3 * r && !on) return; // liegt auf dem Ort selbst
        if (me) { g.save(); g.setLineDash([4 * r, 3 * r]); g.strokeStyle = 'rgba(30,30,30,.7)'; g.lineWidth = 1.2 * r; g.beginPath(); g.moveTo(me.x, me.y); g.lineTo(X, Y); g.stroke(); g.restore(); }
        g.beginPath(); g.arc(X, Y, R, 0, 7); g.fillStyle = on ? '#ffcc00' : 'rgba(255,255,255,.55)'; g.fill(); g.lineWidth = 2 * r; g.strokeStyle = '#222'; g.stroke();
        const t = a[0] + ' · ' + Math.round(a[3] / 10) + ' %', bb = spot({ x: X, y: Y }, mapTextWidth(g, t), 14 * r, R + 4 * r, on); if (bb) { boxes.push(bb); txt(t, bb.x + 2 * r, bb.y + 7 * r, '#222', 3); } });
    }
    // Namen der Kapitelorte, die wichtigsten (meiste Stellen) zuerst; was nirgends Platz findet, bleibt ohne Namen (Hover/Klick zeigt ihn)
    g.font = `600 ${13.5 * r}px ${FONT}`;
    chap.filter(o => !o.bub && !o.area && o.i !== MP.sel && !MP.over?.texte).sort((a, b) => fade(a) - fade(b) || b.n - a.n).forEach(o => {
      const name = mapLabel(o.i), bb = spot(o, mapTextWidth(g, name), 16 * r, MP.over?.texte ? 12 * r : R0 + 4 * r); if (!bb) return; boxes.push(bb); g.globalAlpha = fade(o) ? 0.45 : 1; txt(name, bb.x + 2 * r, bb.y + 8 * r, '#000', 4.5, '#fff'); g.globalAlpha = 1; });
    g.font = areaFont; chap.forEach(o => { if (!o.area) return; g.globalAlpha = fade(o) ? 0.35 : mapConf(BM.places[o.i]) < 500 ? 0.7 : 1; txt(o.name, o.lb.x + 3 * r, o.y, col1(o.i), 3.5); g.globalAlpha = 1; });
    // übrige Orte: die meistgenannten beschriften, soweit Platz ist
    if (host.$('#mapAll').checked) { let left = chap.length ? 24 : 45, tries = 0; const same = new Map(); // zwei Vorschläge für denselben Ort dicht beieinander: ein Name genügt
       const rest = MP.lay.filter(o => !o.chap && o.i !== MP.sel && o.x > 0 && o.y > 0 && o.x < w && o.y < h).sort((a, b) => b.n - a.n);
      for (const o of rest) { if (!left || ++tries > 260) break; const p = BM.places[o.i], q = same.get(p[0]); if (q && Math.hypot(q.x - o.x, q.y - o.y) < 60 * r) continue; g.font = `${MAREA.test(p[1]) ? 'italic ' : ''}500 ${12 * r}px ${FONT}`; const bb = spot(o, mapTextWidth(g, p[0]), 14 * r, 6 * r); if (!bb) continue; same.set(p[0], o); boxes.push(bb); left--; txt(p[0], bb.x + 2 * r, bb.y + 7 * r, '#111', 3.8, 'rgba(255,255,255,.95)'); } }
    mapBackLabels(g, r, w, h, { boxes, hit, inside, shown }); g.textAlign = 'start'; g.textBaseline = 'middle';
    if (so) { marker(so, true); g.font = `700 ${15 * r}px ${FONT}`; txt(so.name, so.lb.x + 2 * r, so.lb.y + 9 * r, '#000', 5.5, '#fff'); }
    try { const noted = new Set(host.notesAll.filter(n => n.place).map(n => n.place)); if (noted.size) { g.font = `${12 * r}px -apple-system, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; MP.lay.forEach(o => { if (!o.bub && noted.has(BM.places[o.i][0])) { g.lineWidth = 3 * r; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText('✎', o.x + 5 * r, o.y - 5 * r); g.fillStyle = '#b8570a'; g.fillText('✎', o.x + 5 * r, o.y - 5 * r); } }); g.textBaseline = 'middle'; } } catch { /* Notizen noch nicht geladen */ }
    if (MP.hov >= 0 && MP.hov !== MP.sel) { const o = MP.lay.find(q => q.i === MP.hov && !q.bub) || MP.lay.find(q => q.bub && q.bub.includes(MP.hov)); // Ort unter dem Mauszeiger bzw. dessen Chip in der Liste
      if (o) { const R = o.area ? 0 : (o.bub ? o.R : o.chap ? R0 : 2.6 * r) + 4 * r; g.beginPath(); if (o.area) g.rect(o.lb.x, o.lb.y, o.lb.w, o.lb.h); else g.arc(o.x, o.y, R, 0, 7); g.lineWidth = 4 * r; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(); g.lineWidth = 1.6 * r; g.strokeStyle = '#222'; g.stroke(); } }
    fundDraw(g, r); mapRulDraw(g, r);
    sbar.draw(g);
  }
  // Maßstabsbalken unten rechts (runde Länge, höchstens etwa 110 Bildschirmpixel)
  function mapScale(w, h, r) {
    const kpp = 111.2 / (BM.ppd * MP.s), max = 110 * r * kpp, e = Math.pow(10, Math.floor(Math.log10(max))), L = [5, 2, 1].map(m => m * e).find(v => v <= max), px = L / kpp, x1 = w - 12 * r, x0 = x1 - px, y = h - 11 * r;
    const t = L >= 1 ? L.toLocaleString(I18N.lang === 'de' ? 'de-DE' : 'en-US') + ' km' : Math.round(L * 1000) + ' m';
    return { box: { x: x0 - 8 * r, y: y - 20 * r, w: px + 20 * r, h: 31 * r }, draw: g => { g.save(); g.lineCap = 'butt'; g.lineJoin = 'miter'; const path = () => { g.beginPath(); g.moveTo(x0, y - 5 * r); g.lineTo(x0, y); g.lineTo(x1, y); g.lineTo(x1, y - 5 * r); };
      path(); g.lineWidth = 4.5 * r; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(); path(); g.lineWidth = 1.8 * r; g.strokeStyle = '#222'; g.stroke();
      g.font = `600 ${11 * r}px -apple-system, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 3.5 * r; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(t, (x0 + x1) / 2, y - 6 * r); g.fillStyle = '#222'; g.fillText(t, (x0 + x1) / 2, y - 6 * r); g.restore(); } };
  }
  // Entfernungsmessung: Klicks setzen Punkte (rasten auf Orte ein), Luftlinie in km
  // Höhenraster (map/elev.js, zlib+Base64) wird beim ersten Öffnen der Karte entpackt
  let ELV = null;
  async function mapElevLoad() {
    if (ELV !== null || !window.BELEV) return; ELV = false;
    try { const E = window.BELEV, bin = Uint8Array.from(atob(E.z), c => c.charCodeAt(0)), ds = new DecompressionStream('deflate'); const buf = await new Response(new Blob([bin]).stream().pipeThrough(ds)).arrayBuffer(); ELV = { E, a: new Uint8Array(buf) }; if (!host.$('#mapPanel').hidden) { mapInfo(); mapRulInfo(); } } catch { ELV = false; }
  }
  function mapElev(lon, lat) { // Höhe in m (bilinear), null wenn nicht geladen/außerhalb
    if (!ELV) return null;
    const { E, a } = ELV, x = (lon - E.W0) * E.ppd - 0.5, y = (E.N0 - lat) * E.ppd - 0.5; if (x < 0 || y < 0 || x >= E.w - 1 || y >= E.h - 1) return null;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, g = (i, j) => a[(y0 + j) * E.w + x0 + i];
    const v = g(0, 0) * (1 - fx) * (1 - fy) + g(1, 0) * fx * (1 - fy) + g(0, 1) * (1 - fx) * fy + g(1, 1) * fx * fy; return Math.round(v * E.step + E.off);
  }
  const mapM = m => m === null ? '' : (m < 0 ? '−' : '') + Math.abs(m).toLocaleString(I18N.lang === 'de' ? 'de-DE' : 'en-US') + ' m';
  const mapLL = (x, y) => [BM.W0 + x / (BM.ppd * BM.k), BM.N0 - y / BM.ppd];
  function mapKm(a, b) { const R = 6371, t = Math.PI / 180, dl = (b[1] - a[1]) * t, dn = (b[0] - a[0]) * t, s = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * t) * Math.cos(b[1] * t) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); }
  function mapRulDraw(g, r) {
    const R = MP.rul; if (!R || !R.pts.length) return; const sc = p => { const [x, y] = mapXY(p[0], p[1]); return [x * MP.s + MP.tx, y * MP.s + MP.ty]; };
    const P = R.pts.map(sc); g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const line = (pts, dash) => { g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.setLineDash(dash); g.stroke(); };
    g.lineWidth = 5 * r; g.strokeStyle = 'rgba(255,255,255,.9)'; if (P.length > 1) line(P, []);
    g.lineWidth = 2.5 * r; g.strokeStyle = '#1f4fd8'; if (P.length > 1) line(P, [7 * r, 4 * r]);
    if (R.cur) { const q = [R.cur[0], R.cur[1]], a = P[P.length - 1]; g.lineWidth = 2 * r; g.strokeStyle = 'rgba(31,79,216,.6)'; line([a, q], [3 * r, 4 * r]); const km = mapKm(R.pts[R.pts.length - 1], mapLL((q[0] - MP.tx) / MP.s, (q[1] - MP.ty) / MP.s)); g.setLineDash([]); g.font = `600 ${12 * r}px -apple-system, sans-serif`; const tx = Math.round(km) + ' km'; g.lineWidth = 3.5 * r; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(tx, q[0] + 10 * r, q[1] - 8 * r); g.fillStyle = '#1f4fd8'; g.fillText(tx, q[0] + 10 * r, q[1] - 8 * r); }
    g.setLineDash([]); g.font = `600 ${12 * r}px -apple-system, sans-serif`;
    const many = P.length > 12;
    for (let k = 1; !many && k < P.length; k++) { const km = Math.round(mapKm(R.pts[k - 1], R.pts[k])) + ' km', mx = (P[k - 1][0] + P[k][0]) / 2, my = (P[k - 1][1] + P[k][1]) / 2; g.lineWidth = 3.5 * r; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(km, mx + 4 * r, my - 5 * r); g.fillStyle = '#1f4fd8'; g.fillText(km, mx + 4 * r, my - 5 * r); }
    P.forEach((q, k) => { if (many && k && k < P.length - 1) return; g.beginPath(); g.arc(q[0], q[1], 5 * r, 0, 7); g.fillStyle = k ? '#fff' : '#1f4fd8'; g.fill(); g.lineWidth = 2.5 * r; g.strokeStyle = '#1f4fd8'; g.stroke(); });
    if (R.hov) { const q = sc([R.hov.lon, R.hov.lat]); g.beginPath(); g.arc(q[0], q[1], 7 * r, 0, 7); g.fillStyle = 'rgba(31,79,216,.3)'; g.fill(); g.lineWidth = 2 * r; g.strokeStyle = '#1f4fd8'; g.stroke(); }
    g.restore();
  }
  function mapProfile(pts) { // Stützpunkte alle ~2 km entlang der Linie
    const out = []; let km = 0;
    for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], L = mapKm(a, b), n = Math.max(1, Math.min(400, Math.ceil(L / 2)));
      for (let s = k === 1 ? 0 : 1; s <= n; s++) { const t = s / n, lon = a[0] + (b[0] - a[0]) * t, lat = a[1] + (b[1] - a[1]) * t; out.push({ km: km + L * t, lon, lat, e: mapElev(lon, lat) }); } km += L; }
    return out;
  }
  function mapProfDraw(hov) {
    const R = MP.rul, cv = host.$('#mapRulProf'); if (!R || !cv || !R.prof) return; const d = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = W * d; cv.height = H * d; const g = cv.getContext('2d'); g.scale(d, d);
    const P = R.prof.filter(p => p.e !== null); if (P.length < 2) return; const tot = R.prof[R.prof.length - 1].km || 1; let lo = Math.min(...P.map(p => p.e)), hi = Math.max(...P.map(p => p.e)); lo = Math.min(lo, 0); hi = Math.max(hi, lo + 100); const padL = 34, padB = 12, X = km => padL + (km / tot) * (W - padL - 4), Y = e => 4 + (1 - (e - lo) / (hi - lo)) * (H - 4 - padB);
    g.fillStyle = '#9db8d6'; g.fillRect(padL, Y(0), W - padL - 4, H - padB - Y(0) + 0.5); // unter dem Meeresspiegel
    g.beginPath(); g.moveTo(X(P[0].km), Y(lo)); P.forEach(p => g.lineTo(X(p.km), Y(p.e))); g.lineTo(X(P[P.length - 1].km), Y(lo)); g.closePath(); g.fillStyle = 'rgba(150,120,70,.55)'; g.fill();
    g.beginPath(); P.forEach((p, k) => k ? g.lineTo(X(p.km), Y(p.e)) : g.moveTo(X(p.km), Y(p.e))); g.lineWidth = 1.5; g.strokeStyle = '#6b4a1e'; g.stroke();
    g.font = '10px -apple-system, sans-serif'; g.fillStyle = '#444'; g.textAlign = 'right'; g.fillText(Math.round(hi) + '', padL - 3, 10); g.fillText(Math.round(lo) + '', padL - 3, H - padB); if (lo < 0 && hi > 0) g.fillText('0', padL - 3, Y(0) + 3);
    g.textAlign = 'left'; g.fillText('0', padL, H - 1); g.textAlign = 'right'; g.fillText(Math.round(tot) + ' km', W - 4, H - 1);
    R.hov = null; if (hov !== undefined && hov !== null) { const p = R.prof[hov]; if (p && p.e !== null) { R.hov = p; g.strokeStyle = '#1f4fd8'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(p.km), 2); g.lineTo(X(p.km), H - padB); g.stroke(); g.beginPath(); g.arc(X(p.km), Y(p.e), 3, 0, 7); g.fillStyle = '#1f4fd8'; g.fill(); const t = Math.round(p.km) + ' km · ' + mapM(p.e); g.textAlign = X(p.km) > W / 2 ? 'right' : 'left'; g.fillStyle = '#1f4fd8'; g.fillText(t, X(p.km) + (X(p.km) > W / 2 ? -4 : 4), 11); } }
    R.profX = X;
  }
  function mapRulInfo() {
    const R = MP.rul, b = host.$('#mapRuler'); if (!R || !R.on) { b.hidden = true; return; } b.hidden = false; const t = I18N.t.bind(I18N); let tot = 0, rows = '';
    for (let k = 1; k < R.pts.length; k++) { const km = mapKm(R.pts[k - 1], R.pts[k]); tot += km; if (R.pts.length <= 12) rows += `<div>${host.esc(R.pts[k - 1][2] || t('Punkt') + ' ' + k)} → ${host.esc(R.pts[k][2] || t('Punkt') + ' ' + (k + 1))}: <b>${Math.round(km)} km</b></div>`; }
    b.innerHTML = R.pts.length < 2 ? `<div class="rh">${host.esc(t('Entfernung messen'))}</div><div class="rs">${host.esc(t('Klicke Orte oder Punkte auf der Karte an. Esc beendet.'))}</div>`
      : `<div class="rh">${host.esc(t('Luftlinie'))}: <b>${Math.round(tot)} km</b></div>${rows}<div class="rs">≈ ${(tot / 30).toFixed(1)} ${host.esc(t('Tagesreisen zu Fuß (je 30 km, grob; echte Wege sind länger)'))}</div>`;
    R.prof = null;
    if (R.pts.length >= 2 && ELV) { R.prof = mapProfile(R.pts); const P = R.prof.filter(p => p.e !== null); if (P.length > 1) { let up = 0, dn = 0, ref = P[0].e; P.forEach(p => { if (p.e - ref > 30) { up += p.e - ref; ref = p.e; } else if (ref - p.e > 30) { dn += ref - p.e; ref = p.e; } });
        b.innerHTML += `<canvas id="mapRulProf"></canvas><div class="rs">${host.esc(t('Höhenprofil'))}: ↑ ${Math.round(up)} m · ↓ ${Math.round(dn)} m · ${host.esc(t('höchster Punkt'))} ${mapM(Math.max(...P.map(p => p.e)))} · ${host.esc(t('tiefster Punkt'))} ${mapM(Math.min(...P.map(p => p.e)))}</div>`; } }
    b.innerHTML += `<div class="rb"><button data-x="undo">${host.esc(t('Letzter Punkt zurück'))}</button><button data-x="clr">${host.esc(t('Neu'))}</button></div>`;
    if (R.prof) mapProfDraw(null);
  }
  function mapRulToggle(on) { if (on) mapElevLoad(); if (on === undefined) on = !(MP.rul && MP.rul.on); MP.rul = on ? { on: true, pts: [], cur: null } : null; host.$('#mapRulB').classList.toggle('on', on); host.$('#mapCv').style.cursor = on ? 'crosshair' : ''; mapRulInfo(); mapDraw(); }
  function mapPickO(ev, flush = false) {
    if (flush && HIS.raf) mapDraw(); // Objekte des Layouts unter dem Mauszeiger (nächstes zuerst); Flächennamen zählen mit ihrem ganzen Schriftzug
    const cv = host.$('#mapCv'), b = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, mx = (ev.clientX - b.left) * d, my = (ev.clientY - b.top) * d; const out = [], F = MP.over?.funde && MP.fl?.find(q => Math.hypot(q.x - mx, q.y - my) < q.R); if (F) return [F.o];
    MP.lay.forEach(o => { let dd = Math.hypot(o.x - mx, o.y - my); if (o.area && o.lb && mx >= o.lb.x && mx <= o.lb.x + o.lb.w && my >= o.lb.y && my <= o.lb.y + o.lb.h) dd = Math.min(dd, 6 * d); if (dd < (o.bub ? 15 : 11) * d) out.push([dd - (o.chap ? 4 * d : 0), o]); });
    out.sort((a, b2) => a[0] - b2[0] || (b2[1].n || 0) - (a[1].n || 0)); return out.map(o => o[1]); // bei gleichem Abstand der häufiger genannte Ort
  }
  function mapPick(ev, all) { const l = mapPickO(ev, true).filter(o => !o.bub).map(o => o.i); return all ? l : (l.length ? l[0] : -1); }
  // Zählblase: auf ihre Orte hineinzoomen; liegen sie (fast) auf demselben Punkt, die Orte stattdessen in der Liste zeigen
  function mapBubble(o) {
    const pl = o.bub.map(i => BM.places[i]).filter(mapInMap), s0 = MP.s, tx = MP.tx, ty = MP.ty, ext = pl.length ? Math.max(Math.max(...pl.map(p => p[2])) - Math.min(...pl.map(p => p[2])), Math.max(...pl.map(p => p[3])) - Math.min(...pl.map(p => p[3]))) : 0;
    mapPush(); MP.sel = -1; MP.grp = null;
    if (ext > 0.0015) mapFitPts(pl.map(mapPx), Math.min(s0 * 5, MP.jer && pl.every(p => mapNearJer(p[2], p[3])) ? 3000 : MAPZ)); // schrittweise hinein, damit der Zusammenhang sichtbar bleibt
    if (ext <= 0.0015 || MP.s < s0 * 1.15) { MP.s = s0; MP.tx = tx; MP.ty = ty; MP.grp = o.bub.slice(); MHIST.pop(); mapBackBtn(); }
    mapDraw(); mapInfo();
  }
  // ALMA zählt die Tosefta nach Zuckermandel; Safran/Sefaria teilen nach Lieberman (Zeraim bis Bava Batra) bzw. Vilna.
  // map/tosefta-zuck.js (aus der Wiener Handschrift abgeleitet) bringt die Angabe auf die Halacha im Text; die Beschriftung bleibt Zuckermandel.
  const toseftaZuck = ref => window.Refs && window.Refs.toseftaZuck ? window.Refs.toseftaZuck(ref, window.TOSEFTA_ZUCK) : null;
  const mapRefLink = (bi, c, v, ref) => { const t = BM.books[bi]; const zk = ref && toseftaZuck(ref); if (zk) return `<a data-ref="${host.esc(zk.ref)}" title="${host.esc(I18N.t('Zählung nach Zuckermandel (ALMA); im Text: {}', zk.ref) + (zk.approx ? ' (' + I18N.t('ungefähr') + ')' : ''))}">${host.esc(ref.slice(t.length).replace(/^[ ,]+/, '') || ref)}</a>`; if (ref) return `<a data-ref="${host.esc(ref)}">${host.esc(ref.slice(t.length).replace(/^[ ,]+/, '') || ref)}</a>`; if (BM.j3 && BM.j3.has(bi)) return c ? `<a data-ref="${host.esc(t + ' ' + Math.floor(c / 1000) + ':' + (c % 1000))}">${Math.floor(c / 1000)}.${c % 1000}</a>` : `<a data-ref="${host.esc(t + ', Preface')}">${host.esc(I18N.t('Vorwort'))}</a>`; return `<a data-ref="${host.esc(t + ' ' + c + (v ? ':' + v : ''))}">${host.esc(c + (v ? ':' + v : ''))}</a>`; };
  const mapForeign = i => { const p = BM.places[i], sn = MP.over?.siteNames?.[i]; return !!sn && !String(sn).toLowerCase().includes(String(p[0]).split(/[ (]/)[0].toLowerCase()); }; // Fundort von außen trägt einen anderen Namen als der Ort der Stellen
  // Hebräischer Name eines Fundorts: heutige Orte (Natural Earth/OSM), sonst ein gleichnamiger Ort der Karte
  const siteHe = (n, p) => { const k = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z]/g, ''), e = x => x.replace(/e/g, ''), q = k(n), near = t => !p || Math.hypot((t[3] - p[2]) * 95, (t[4] - p[3]) * 111) < 6; if (!q) return ''; // Shelomi = Shlomi, nur in der Nähe
    for (const t of window.BMAPTOWNS || []) if (t[2] && near(t) && (k(t[0]) === q || k(t[1]) === q || e(k(t[0])) === e(q))) return t[2]; const o = BM.places.find(x => x[5] && k(x[0]) === q && near([0, 0, 0, x[2], x[3]])); return o ? o[5] : ''; };
  const mapName = (i, no) => { const p = BM.places[i], sn = MP.over?.siteNames?.[i], he = mapForeign(i) ? siteHe(sn, p) : mapHe(p); /* fremder Fundortname: nicht den hebräischen Namen des Nachbarorts zeigen */ return host.esc(MP.over?.siteNames?.[i] || MP.over?.names?.[i] || p[0]) + (no ? `<sup>${no}</sup>` : '') + (he ? ` <span class="he" dir="rtl">${host.esc(he)}</span>` : (p[7] && p[7].g ? ` <span class="he" lang="grc">${host.esc(p[7].g)}</span>` : '')); };
  // Routen (UBS MARBLE, CC BY-SA 4.0): ausgewählte Route wird als Linie gezeichnet
  const BR = window.BROUTES || [];
  const TANAKH_ORD = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah', 'Ezekiel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi', 'Psalms', 'Proverbs', 'Job', 'Song of Songs', 'Ruth', 'Lamentations', 'Ecclesiastes', 'Esther', 'Daniel', 'Ezra', 'Nehemiah', 'I Chronicles', 'II Chronicles']; // Rückfallebene, falls ein Buch nicht in der Bibliothek ist
  const mapRouteTitle = r => I18N.lang === 'de' ? r.de : r.en;
  const mapLen = ln => { let s = 0; for (let k = 1; k < ln.length; k++) s += mapKm(ln[k - 1], ln[k]); return s; };
  // Weg einer Person (aus Wortkarte oder Zeitleiste): auf der Karte stehen Anfang und Ende der Wege, nicht die Orte, die vorher offen waren.
  // Zuerst zählt, was das Kapitel der Route nennt, sonst ein Ort desselben Buches dicht am Punkt; passt nichts, bleibt der Punkt ohne Namen
  function wegEnden(R) {
    const m = /^(.*) (\d+)(?::\d+)?(?:[–-](\d+):)?/.exec(R.ref || ''), bi = m ? BM.books.indexOf(m[1]) : -1, von = m ? +m[2] : 0, bis = m && +m[3] || von, set = new Map(); if (bi < 0) return [];
    const ort = p => !/region|people|structure|tree|natural area/.test(p[1]) && p[0] !== 'City of David' /* dafür steht Jerusalem */, imBuch = BM.places.map((p, i) => ({ i, p, vs: p[4].filter(e => e[0] === bi) })).filter(x => x.vs.length);
    for (const l of R.lines) { const weit = Math.max(7, Math.min(25, mapLen(l) * 0.04));
      for (const c of [l[0], l[l.length - 1]]) {
        const nah = imBuch.map(x => { const k = x.vs.filter(e => +e[1] >= von && +e[1] <= bis); return { ...x, k, d: mapKm(c, [x.p[2], x.p[3]]) }; }).filter(x => ort(x.p) && x.d <= (x.k.length ? weit : 2.5));
        nah.sort((a, b) => !!b.k.length - !!a.k.length || (b.p[1] === 'settlement') - (a.p[1] === 'settlement') || Math.round(a.d / 3) - Math.round(b.d / 3) || b.p[4].length - a.p[4].length);
        if (nah[0]) set.set(nah[0].i, nah[0].k.map(e => e[2]));
      } }
    return [...set].map(([i, vs]) => ({ i, vs }));
  }
  function mapWeg(id) {
    const R = BR.find(r => r.id === id); if (!BM || !R) return; const list = wegEnden(R), q = host.$('#mapQ'), over = { label: mapRouteTitle(R), list, names: Object.fromEntries(list.map(c => [c.i, zeitName(c.i)])), weg: true };
    if (q) { q.value = ''; host.$('#mapQList').hidden = true; }
    mapPush(); MP.over = over; mapOpen(); MP.over = over; MP.cur = list; MP.sel = -1; MP.grp = null; MP.vsel = null; host.$('#mapOl').hidden = true;
    requestAnimationFrame(() => requestAnimationFrame(() => mapRouteSet(id)));
  }
  function mapRouteSet(id) {
    if (MP.over?.weg && !id) { MP.over = null; MP.cur = mapChapPlaces(); }
    if (MP.rul && MP.rul.fromRoute) mapRulToggle(false);
    MP.route = BR.find(r => r.id === id) || null; MP.sel = -1; if (MP.over?.zeit && !MP.over.blatt) zeitOrte(ZT.list[ZT.k]);
    if (MP.route) { const pts = [...MP.route.lines.flat(), ...(MP.over?.weg ? MP.cur.map(c => [BM.places[c.i][2], BM.places[c.i][3]]) : [])].map(c => mapXY(c[0], c[1])), { w, h } = mapSize(); const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1])), pad = 60; MP.s = Math.min(Math.max(Math.min(w / (x1 - x0 + 2 * pad), h / (y1 - y0 + 2 * pad)), Math.min(w / BM.w, h / BM.h)), 3); MP.tx = w / 2 - (x0 + x1) / 2 * MP.s; MP.ty = h / 2 - (y0 + y1) / 2 * MP.s; }
    mapDraw(); mapInfo();
  }
  function mapRouteDraw(g, r) {
    const R = MP.route; if (!R) return; g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    R.lines.forEach((ln, li) => { const P = ln.map(c => { const [x, y] = mapXY(c[0], c[1]); return [x * MP.s + MP.tx, y * MP.s + MP.ty]; }), hv = MP.rhov === li, ohne = !!R.o?.includes(li); /* ohne Richtung im Text: keine Pfeile, beide Enden gleich */ g.globalAlpha = MP.rhov != null && !hv ? 0.3 : 1; // Hover über einem Linien-Chip hebt die Linie hervor
      const path = () => { g.beginPath(); P.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); };
      path(); g.lineWidth = (hv ? 8 : 6) * r; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); path(); g.lineWidth = (hv ? 4.5 : 3) * r; g.strokeStyle = '#a4161a'; g.stroke();
      let acc = 0; for (let k = 1; k < P.length; k++) { const dx = P[k][0] - P[k - 1][0], dy = P[k][1] - P[k - 1][1], L = Math.hypot(dx, dy); acc += L; if (!ohne && acc > 90 * r && L > 0) { acc = 0; const a = Math.atan2(dy, dx), cx = P[k][0], cy = P[k][1]; g.beginPath(); g.moveTo(cx + Math.cos(a) * 5 * r, cy + Math.sin(a) * 5 * r); g.lineTo(cx + Math.cos(a + 2.5) * 5 * r, cy + Math.sin(a + 2.5) * 5 * r); g.lineTo(cx + Math.cos(a - 2.5) * 5 * r, cy + Math.sin(a - 2.5) * 5 * r); g.closePath(); g.fillStyle = '#a4161a'; g.fill(); g.lineWidth = 1 * r; g.strokeStyle = '#fff'; g.stroke(); } }
      const s = P[0], e = P[P.length - 1]; g.beginPath(); g.arc(s[0], s[1], 5 * r, 0, 7); g.fillStyle = ohne ? '#222' : '#2e7d32'; g.fill(); g.lineWidth = 2 * r; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(e[0], e[1], 5 * r, 0, 7); g.fillStyle = '#222'; g.fill(); g.stroke();
      if (R.lines.length > 1) { const t = String(li + 1); g.beginPath(); g.arc(s[0], s[1], 7.5 * r, 0, 7); g.fillStyle = ohne ? '#5a5a5a' : '#2e7d32'; g.fill(); g.lineWidth = 2 * r; g.strokeStyle = '#fff'; g.stroke(); g.font = `700 ${10 * r}px -apple-system, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t, s[0], s[1] + 0.5 * r); g.textAlign = 'start'; } }); // Nummer am Anfang, passend zu den Chips „📏 1 · 58 km“
    g.restore();
  }
  function mapRoutesHere() { // Routen, deren Anfangsstelle im gerade gelesenen Kapitel liegt
    if (!host.view || !host.view.group) return []; const ch = host.auChapter(); if (ch == null) return [];
    return BR.filter(r => { const m = r.ref.match(/^(.*) (\d+):/); return m && m[1] === host.view.group.title && +m[2] === ch; });
  }
  // Was die Zahlen bedeuten: je Linie Nummer, wer dort zieht (map/wer.js) und Länge; Überfahren hebt die Linie hervor, Klick misst sie
  function wegListe(R) {
    const t = I18N.t.bind(I18N), W = (window.WEGE_WER || {})[R.id] || {}, sp = a => a[I18N.lang === 'de' ? 0 : 1], n = R.lines.length, ohne = R.o?.length || 0;
    return `${W[0] ? `<div class="wegWer"><span class="muted">${host.esc(t('Wer hier zieht'))}:</span> <b>${host.esc(sp(W[0]))}</b></div>` : ''}<ol class="wegL">${R.lines.map((l, k) => `<li><button type="button" data-rl="${k}" title="${host.esc(t('Als Messung übernehmen (Länge, Höhenprofil)'))}">${n > 1 ? `<i${R.o?.includes(k) ? ' class="ohne"' : ''}>${k + 1}</i>` : ''}<span>${W[k + 1] ? host.esc(sp(W[k + 1])) + ' · ' : ''}<span class="muted">${Math.round(mapLen(l))} km</span></span></button></li>`).join('')}</ol>`
      + `<div class="sub wegH">${n > 1 ? host.esc(t('Die Zahl steht am Anfang eines Weges, der schwarze Punkt am Ende. Die Zahlen sind keine zeitliche Reihenfolge.')) : ohne ? '' : host.esc(t('Der grüne Punkt ist der Anfang, der schwarze das Ende.'))}${ohne ? ' ' + host.esc(t('Grau und ohne Pfeile: Der Text nennt keine Richtung.')) : ''}</div>`;
  }
  const wegQuelle = R => { const s = a => a[I18N.lang === 'de' ? 0 : 1]; return `${R.t ? `<div class="sub">${mapText(s(R.t))}</div>` : ''}<div class="sub rcred">${host.esc(R.q ? s(R.q) : I18N.t('Routen: UBS MARBLE / Leen Ritmeyer (CC BY-SA 4.0). Bibelstelle, Richtung und wer dort zieht: von Safran zugeordnet, ungefähr.'))}</div>`; };
  const mapText = (s, jahr) => window.__zeitStationen?.verlinkt ? window.__zeitStationen.verlinkt(s, jahr) : host.esc(s); // Stellen und Namen im Fließtext
  function mapRouteBox() {
    const R = MP.route, t = I18N.t.bind(I18N); let h = '';
    if (R) { const tot = R.lines.map(mapLen); h += `<div class="rt"><h4>${host.esc(mapRouteTitle(R))}${I18N.lang === 'de' ? '' : ''} <span class="chip" data-rt="">✕ ${host.esc(t('Route ausblenden'))}</span></h4><div class="rtRef">${mapRefLinkTxt(R.ref)}</div><div class="sub">${R.lines.length} ${host.esc(t(R.lines.length > 1 ? 'Linien' : 'Linie'))} · ≈ ${Math.round(tot.reduce((a, b) => a + b, 0))} km (${host.esc(t('Luftlinie'))})</div>${wegListe(R)}${wegQuelle(R)}</div>`; if (MP.over?.weg) return h; }
    const bh = host.view?.group ? (window.KARTEN_BLAETTER || []).filter(b => [b.ref, ...(b.auch || [])].some(r => r.startsWith(`${kartenBuch()} ${kapHier()}:`))) : []; const gh = gebHier(); if (bh.length || gh.length) h += `<div class="sub blatt">${gh.map(x => `<button type="button" class="blB" data-gebw="${x.id}">▦ ${host.esc(gebSpr(x.name))}</button>`).join('')}${bh.map(b => `<button type="button" class="blB" data-blauf="${b.id}">🗂 ${host.esc(gebSpr(b.n))}</button>`).join('')}</div>`;
    const here = mapRoutesHere().filter(r => !R || r.id !== R.id);
    if (here.length) h += `<div class="sub">${host.esc(t('Routen in diesem Kapitel'))}: ${here.map(r => `<span class="chip" data-rt="${host.esc(r.id)}">🧭 ${host.esc(mapRouteTitle(r))}</span>`).join(' ')}</div>`;
    return h;
  }
  const mapRefLinkTxt = ref => `<a data-ref="${host.esc(ref)}">${host.esc((I18N.lang === 'de' && window.LibraryChronologie?.refLabel(ref, true)) || ref)}</a>`;
  function mapSelBtns() { const j = host.$('#mapJerB'); if (j) { j.classList.toggle('on', !!MP.jer); j.setAttribute('aria-pressed', MP.jer ? 'true' : 'false'); } }
  function mapInfo() { mapLay(); mapSelBtns(); gebWahl(); MP.rhov = null; if (MP.over?.zeit && MP.sel < 0) { mapPerCounts(); host.$('#mapInfo').innerHTML = zeitInfo(); return; } if ((MP.over?.funde || MP.over?.texte) && MP.sel < 0) { mapPerCounts(); host.$('#mapInfo').innerHTML = MP.over.texte ? texteInfo() : fundeInfo(); return; } mapInfo0(); if (MP.sel < 0) host.$('#mapInfo').insertAdjacentHTML('afterbegin', mapRouteBox() + gebInfo()); else if (MP.over?.zeit) host.$('#mapInfo').insertAdjacentHTML('afterbegin', `<div class="sub"><span class="chip" data-i="-1">← ${host.esc(MP.over.label)}</span></div>`); }
  // Zahl der Orte je Epoche in der aktuellen Ansicht auf den Epochen-Knöpfen (die Knöpfe sind zugleich die Farblegende)
  function mapPerCounts() {
    const n = [0, 0, 0, 0], add = i => { const m = mapPm(i); for (let k = 0; k < 4; k++) if (m >> k & 1) n[k]++; };
    if (host.$('#mapAll').checked) BM.places.forEach((p, i) => add(i)); else MP.cur.forEach(c => add(c.i));
    host.$$('#mapPer button').forEach(b => { const s = b.querySelector('.n'); if (s) s.textContent = n[MPORD.indexOf(b.dataset.p)] || ''; });
  }
  const mapVn = c => { let v = 0; (c.vs || []).forEach(x => { if (x > 0 && (!v || x < v)) v = x; }); return v; }; // erste Stelle (Vers/Abschnitt) im Kapitel
  // „another name for X“, „within 2 km of X“ … (OpenBible) auf Deutsch bzw. in der Oberflächensprache
  const mapLoc = s => { s = String(s || '?'); let m; if ((m = /^another name for (.+)$/.exec(s))) return I18N.t('anderer Name für {}', m[1]); if ((m = /^within (\d+) km of (.+)$/.exec(s))) return I18N.t('im Umkreis von {#} km um {}', m[1], m[2]); if ((m = /^about (\d+) km around (.+)$/.exec(s))) return I18N.t('etwa {#} km rund um {}', m[1], m[2]); return s; };
  function mapInfo0() {
    const el = host.$('#mapInfo'), here = host.view && host.view.group ? host.view.group.title : '', t = I18N.t.bind(I18N);
    mapPerCounts();
    if (MP.sel < 0) {
      const cur = mapCur(), hid = MP.cur.length - cur.length; let list = MP.grp ? cur.filter(c => MP.grp.includes(c.i)) : cur.slice(); if (MP.grp && !list.length) { MP.grp = null; list = cur.slice(); }
      if (!MP.cur.length) { el.innerHTML = MP.over?.weg ? '' : `<div class="sub">${host.esc(t('Zu diesem Kapitel sind keine Orte verzeichnet. „Alle Orte“ zeigt die ganze Karte.'))}</div>`; return; }
      const occ = MP.sort === 'occ' && list.some(c => mapVn(c)), nm = c => BM.places[c.i][0];
      list.sort((a, b) => (occ ? (mapVn(a) || 1e9) - (mapVn(b) || 1e9) : 0) || nm(a).localeCompare(nm(b)) || a.i - b.i);
      const cnt = new Map(), no = new Map(); cur.forEach(c => cnt.set(nm(c), (cnt.get(nm(c)) || 0) + 1)); cur.slice().sort((a, b) => a.i - b.i).forEach(c => { if (cnt.get(nm(c)) > 1) { const k = (no.get('#' + nm(c)) || 0) + 1; no.set('#' + nm(c), k); no.set(c.i, k); } }); // gleichnamige Orte: ¹ ² …
      const chip = c => { const p = BM.places[c.i], v = mapVn(c); return `<span class="chip${MP.vsel && !MP.vsel.has(c.i) ? ' dim' : ''}" data-i="${c.i}" data-k="${host.esc((p[0] + ' ' + mapHe(p) + ' ' + (p[9] || '')).toLowerCase())}">${mapName(c.i, no.get(c.i))}${v ? `<span class="vn">${v}</span>` : ''}</span>`; };
      const head = MP.grp ? `${list.length} ${host.esc(t('Orte an dieser Stelle'))} · <span class="chip" data-i="-3">← ${host.esc(t('alle Orte des Kapitels'))}</span>`
        : MP.over ? (MP.over.weg ? host.esc(t('Anfang und Ende der Wege')) : host.esc(t('Orte dieses Abschnitts')) + ': ' + host.esc(MP.over.label)) + ' · <span class="chip" data-i="-2">← ' + host.esc(t('Kapitel')) + '</span>' : host.esc(t('Orte in diesem Kapitel')) + ' (' + cur.length + ')';
      el.innerHTML = `<div class="sub">${head}${hid ? ` · ${hid} ${host.esc(t('durch den Epochenfilter ausgeblendet'))}` : ''}` +
        (MP.vsel ? ` · <span class="chip on" data-i="-4" title="${host.esc(t('Hervorhebung aufheben'))}">${host.esc(t('Vers'))} ${MP.vnum}: ${MP.vsel.size} ✕</span>` : '') +
        (list.length > 2 && list.some(c => mapVn(c)) ? ` <span class="msort"><span class="chip${occ ? '' : ' on'}" data-sort="az">A–Z</span><span class="chip${occ ? ' on' : ''}" data-sort="occ" title="${host.esc(t('In der Reihenfolge des Textes; die kleine Zahl ist der Vers bzw. Abschnitt der ersten Nennung'))}">${host.esc(t('nach Vorkommen'))}</span></span>` : '') + '</div>' +
        (list.length > 40 ? `<input id="mapFlt" type="search" placeholder="Orte filtern …" autocomplete="off">` : '') +
        `<div class="chips">${list.map(chip).join('')}</div>` + mapListFinds(list);
      return;
    }
    const p = BM.places[MP.sel], n = p[4].length; // immer alle Stellen: die Epochenschalter blenden nur Orte ein und aus
    const me = MP.lay.find(o => o.i === MP.sel), nb = me ? MP.lay.filter(o => !o.bub && o.i !== MP.sel && Math.hypot(o.x - me.x, o.y - me.y) < 26 * (window.devicePixelRatio || 1)).slice(0, 8) : [];
    const picked = !!MP.over?.siteTexts?.[MP.sel]?.length; // aus dem ANET-/Inschriften-Reiter geöffnet: dort sind die Funde der Grund des Besuchs und bleiben oben
    MP.pacts = window.__placeActs ? window.__placeActs(MP.sel) : []; { const i = MP.sel; window.__placeActsBereit?.(i)?.then(() => { if (MP.sel === i && !host.$('#mapPanel').hidden) { const y = host.$('#mapScroll').scrollTop; mapInfo(); host.$('#mapScroll').scrollTop = y; } }); }
    el.innerHTML = `<h4>${mapName(MP.sel)}</h4>${MP.pacts.length ? `<div class="sub pacts">${MP.pacts.map((a, n) => `<span class="chip" data-pa="${n}" title="${host.esc(a.title)}">${host.esc(a.label)}</span>`).join(' ')}</div>` : ''}${mapForeign(MP.sel) && p[4].length ? `<div class="sub">${host.esc(t('Stellen zum Ort in der Nähe'))}: ${host.esc(p[0])}${mapHe(p) ? ` <span class="he" dir="rtl">${host.esc(mapHe(p))}</span>` : ''}</div>` : ''}<div class="sub">${[host.esc(mapTypeT(p[1])), n + ' ' + host.esc(t(n === 1 ? 'Stelle' : 'Stellen')), ELV && mapInMap(p) ? host.esc(t('Höhe')) + ' ≈ ' + mapM(mapElev(...mapLL(...mapPx(p)))) : '', mapInMap(p) ? '' : host.esc(t('liegt außerhalb des Kartenausschnitts'))].filter(Boolean).join(' · ')} · <span class="chip" data-i="-1">← ${host.esc(t('Liste'))}</span></div>` +
      ((window.KARTEN_AMARNA || {})[`${p[0]}|${p[2]}`] ? `<div class="sub">${host.esc(t('In den Briefen von Amarna'))}: ${host.esc(window.KARTEN_AMARNA[`${p[0]}|${p[2]}`])}${amarnaBriefe(MP.sel)}</div>` : '') +
      ((window.KARTEN_ASSYR || {})[`${p[0]}|${p[2]}`] ? `<div class="sub">${host.esc(t('In assyrischen Inschriften'))}: ${host.esc(window.KARTEN_ASSYR[`${p[0]}|${p[2]}`])}</div>` : '') +
      (p[9] ? `<div class="sub">${host.esc(t('Weitere Namen'))}: ${host.esc(p[9])}</div>` : '') +
      (nb.length ? `<div class="sub">${host.esc(t('Daneben'))}: ${nb.map(o => `<span class="chip" data-i="${o.i}">${mapName(o.i)}</span>`).join(' ')}</div>` : '') +
      (picked ? mapOverTexts(MP.sel) : '') + blattOrtInfo(MP.sel) + mapAlts(p) + mapEvents(MP.sel) + mapNoteRows(p) + mapRefs(p, here) + fundOrt(MP.sel) + (picked ? '' : mapPlaceTexts(MP.sel)) + mapMentions(MP.sel); // „Hier gefunden“ und „Hier erwähnt“ stehen zusammen ganz unten
  }
  // Stellen eines Ortes: nach Epoche und Korpus gegliedert, einklappbar und mit Zählern; das gerade gelesene Werk steht vorn und ist offen
  const MCORP = [['Mischna', /^Mishnah |^Pirkei Avot$/], ['Tosefta', /^Tosefta /], ['Jerusalemer Talmud', /^Jerusalem Talmud /], ['Targumim', /Targum|^Onkelos /], ['Kleine Traktate', /^Tractate |^Avot DeRabbi Natan/], ['Apokryphen', /^Book of /], ['Midraschim', /Rabbah|Midrash|Mekhilta|Sifr|Pesikta|Tanchuma|Seder Olam|Pirkei DeRabbi/]];
  const mapCorp = b => { if (!(BM.alma && BM.alma.has(b))) return BM.nOrig == null || b < BM.nOrig ? 'Tanach' : 'Josephus und Makkabäerbücher'; const c = MCORP.find(x => x[1].test(BM.books[b])); return c ? c[0] : 'Babylonischer Talmud'; };
  const mapRowLinks = (b, l, max) => l.slice(0, max).map(e => mapRefLink(b, e[1], e[2], e[3])).join(' ') + (l.length > max ? ` <a class="more">${host.esc(I18N.t('alle zeigen'))} (+${l.length - max})</a>` : '');
  function mapRefs(p, here) {
    const t = I18N.t.bind(I18N), tree = new Map(), wk = new Set();
    p[4].forEach(e => { let q = mapPerOf(e); if (q === 'O') q = 'S'; const c = mapCorp(e[0]); let P = tree.get(q); if (!P) tree.set(q, P = new Map()); let C = P.get(c); if (!C) P.set(c, C = new Map()); let W = C.get(e[0]); if (!W) C.set(e[0], W = []); W.push(e); wk.add(e[0]); });
    MP.refs = tree;
    const isH = b => BM.books[b] === here, cnt = C => [...C.values()].reduce((s, l) => s + l.length, 0);
    const rows = (q, C) => [...C].sort((a, b) => isH(b[0]) - isH(a[0]) || (BM.alma && BM.alma.has(a[0]) && BM.alma.has(b[0]) ? BM.books[a[0]].localeCompare(BM.books[b[0]]) : a[0] - b[0]))
      .map(([b, l]) => `<div class="vs" data-w="${q}|${b}"><b>${host.esc(BM.books[b])}</b>${l.length > 3 ? ` <span class="n">${l.length}</span>` : ''} <span class="ls">${mapRowLinks(b, l, isH(b) ? 40 : 15)}</span></div>`).join('');
    if (tree.size <= 1 && wk.size <= 6) return [...tree].map(([q, P]) => [...P.values()].map(C => rows(q, C)).join('')).join('');
    return MPORD.filter(q => tree.has(q)).map(q => { const P = tree.get(q), nP = [...P.values()].reduce((s, C) => s + cnt(C), 0), hP = [...P.values()].some(C => [...C.keys()].some(isH));
      const inner = P.size === 1 ? rows(q, [...P.values()][0]) : [...P].sort((a, b) => [...b[1].keys()].some(isH) - [...a[1].keys()].some(isH)).map(([c, C]) => `<details class="cg"${[...C.keys()].some(isH) || cnt(C) <= 40 ? ' open' : ''}><summary>${host.esc(t(c))} <span class="n">${cnt(C)}</span></summary>${rows(q, C)}</details>`).join('');
      return `<details class="pg"${hP || tree.size === 1 || nP <= 40 ? ' open' : ''}><summary><i class="pd" style="background:${MPCOL[q]}"></i>${host.esc(t(MPNAME[q]))} <span class="n">${nP}</span></summary>${inner}</details>`; }).join('');
  }
  // Notizen zu Orten: freie Notizen mit Feld „place“ (= Ortsname), erscheinen auch im Reiter Notizen
  const mapNotesOf = p => { try { return host.notesAll.filter(n => n.place === p[0]); } catch { return []; } };
  function mapNoteRows(p) {
    const ns = mapNotesOf(p); return `<div class="pn"><div class="sub"><b>${host.esc(I18N.t('Notizen'))}</b> <span class="chip pnadd">＋ ${host.esc(I18N.t('Notiz zu diesem Ort'))}</span>${mapHe(p) ? ` <span class="chip plsearch" data-q="${host.esc(mapHe(p))}" title="${host.esc(I18N.t('Den hebräischen Ortsnamen in der Bibliothek suchen'))}">🔎 ${host.esc(I18N.t('In der Bibliothek suchen'))}</span>` : ''}</div>` + ns.map(n => `<div class="pnote" data-id="${host.esc(n.id)}">${n.title && n.title !== p[0] ? '<b>' + host.esc(n.title) + '</b> ' : ''}${host.esc((n.note || '').slice(0, 200))}</div>`).join('') + '</div>';
  }
  // Ereignisse an diesem Ort aus der Gliederung: jeder Vers mit dem Ort wird dem Gliederungsabschnitt zugeordnet, der ihn enthält.
  // „In …“: die Ortsangabe des Abschnitts nennt den Ort; „Erwähnt“: der Ort kommt nur im Text vor. Nur Tanach (dort gibt es Ort und Zeit).
  const mapRange = r => { const m = String(r).trim().match(/^(\d+)(?::(\d+))?(?:\s*[-–]\s*(\d+)(?::(\d+))?)?$/); if (!m) return null; const c1 = +m[1], v1 = m[2] ? +m[2] : 1;
    const [c2, v2] = m[3] && m[4] ? [+m[3], +m[4]] : m[3] && m[2] ? [c1, +m[3]] : m[3] ? [+m[3], 9999] : [c1, m[2] ? v1 : 9999]; return [c1 * 10000 + v1, c2 * 10000 + v2]; };
  const mapPlain = s => String(s || '').normalize('NFD').replace(/[֑-ׇ]/g, '');
  function mapEvents(i, onReady) {
    const p = BM.places[i]; if (typeof host.olOwnCache === 'undefined') return '';
    const byBook = new Map(); p[4].forEach(e => { if (mapCorp(e[0]) !== 'Tanach') return; (byBook.get(e[0]) || byBook.set(e[0], []).get(e[0])).push(e[1] * 10000 + e[2]); });
    if (!byBook.size) return '';
    let waiting = false; const L = I18N.lang, T = (o, k) => (L !== 'he' && (o[k + '_' + L] || o[k + '_en'])) || o[k] || '';
    const en = String(p[0]).split(/[ (]/)[0].toLowerCase(), he = mapPlain(p[5]).split(/[ ,(]/)[0];
    const here = [], seen = [];
    for (const [b, vs] of [...byBook].sort((a, c) => a[0] - c[0])) {
      const book = BM.books[b], ol = host.olOwnCache.get(book);
      if (ol === undefined) { waiting = true; host.olOwn(book).then(() => { if (onReady) onReady(); else if (MP.sel === i) mapInfo(); }).catch(() => {}); continue; } if (!ol) continue;
      ol.sections.forEach(sec => (sec.items || []).forEach(it => { const r = mapRange(it.ref); if (!r || !vs.some(v => v >= r[0] && v <= r[1])) return;
        const inPlace = String(it.place_en || '').toLowerCase().includes(en) || (he.length > 1 && mapPlain(it.place).includes(he));
        (inPlace ? here : seen).push({ ref: book + ' ' + String(it.ref).replace('–', '-'), show: String(it.ref).replace('-', '–'), book, text: T(it, 'text'), time: T(it, 'time'), place: T(it, 'place') }); }));
    }
    if (!here.length && !seen.length) return '';
    window.__zeitStellen?.(); // füllt nach dem Einsetzen die Platzhalter .zeitS mit dem Eintrag der Zeitleiste
    const t = I18N.t.bind(I18N), row = o => `<div class="olr ev" data-ref="${host.esc(o.ref)}"><span class="rf">${host.esc(t(o.book) + ' ' + o.show)}</span> ${host.esc(o.text)}${window.LibraryChronologie?.ZEITBUCH.has(o.book) ? ` <span class="zeitS" data-zs="${host.esc(o.book + '|' + o.show + '||')}"></span>` : ''}${o.time || o.place ? `<span class="evm">${host.esc([o.time, o.place].filter(Boolean).join(' · '))}</span>` : ''}</div>`;
    const all = l => `<a class="evall" data-refs="${host.esc(l.map(o => o.ref).join('; '))}">${host.esc(t('Alle Stellen öffnen'))}</a>`;
    return `<div class="sub"><b>${host.esc(t('Ereignisse'))}</b>${here.length > 1 ? ' ' + all(here) : ''}</div>` + (here.length ? `<div class="olrs">${here.map(row).join('')}</div>` : '') +
      (seen.length ? `<details class="evseen"${here.length ? '' : ' open'}><summary>${host.esc(t('Erwähnt in weiteren Abschnitten'))} <span class="n">${seen.length}</span></summary>${seen.length > 1 ? `<div class="sub">${all(seen)}</div>` : ''}<div class="olrs">${seen.map(row).join('')}</div></details>` : '');
  }

  // Texte bzw. Inschriften, die an diesem Fundort gefunden wurden (aus dem ANET- oder Inschriften-Reiter)
  // Ohne Aufruf aus einem Reiter: was laut Ortsregister (place-texts.js, tools/entities) an diesem biblischen Ort gefunden wurde
  let placeTextsLoading = null;
  function mapPlaceTexts(i) {
    const P = window.PLACE_TEXTS, M = window.PLACE_MENTIONS;
    if (!P || !M) { placeTextsLoading ||= Promise.all([window.loadScript?.('place-texts.js', () => window.PLACE_TEXTS), window.loadScript?.('place-mentions.js', () => window.PLACE_MENTIONS)]).then(() => { if (MP.over?.zeit) { if (MP.sel === i) mapInfo(); } else if (MP.sel === i || MP.sel < 0) mapInfo(); }).catch(() => {}); return ''; }
    const e = P[i], found = e ? [...e[0].map(k => 'cos:' + k), ...e[1].map(k => 'tuat:' + k), ...e[2].filter(k => !/ Einl\./.test(k)).map(k => 'inscr:' + k)] : [];
    return mapTextRows('Hier gefunden', found);
  }
  function mapTextRows(head, items, tip = '') {
    if (!items.length) return '';
    const X = window.Xref, pre = { cos: 'COS ', tuat: '', inscr: '' };
    const row = tg => { const [sch, key] = [tg.slice(0, tg.indexOf(':')), tg.slice(tg.indexOf(':') + 1)], l = X ? X.label(tg) : key, [sig, title] = l === key ? [pre[sch] + key, ''] : [l.split(' · ')[0], l.split(' · ').slice(1).join(' · ')];
      return `<div class="mapText" data-xref="${host.esc(tg)}" title="${host.esc(I18N.t('Im Reiter zeigen'))}"><b>${host.esc(sig)}</b> <i>${host.esc(title)}</i></div>`; };
    return `<div class="sub"${tip ? ` title="${host.esc(I18N.t(tip))}"` : ''}><b>${host.esc(I18N.t(head))}</b> <span class="n">${items.length}</span></div><div class="mapTexts">${items.slice(0, 15).map(row).join('')}${items.length > 15 ? `<div class="muted">… ${items.length - 15}</div>` : ''}</div>`;
  }
  // Texte, die den Ort nennen, aber anderswo gefunden wurden (place-mentions.js, tools/entities/build_mentions.cjs)
  const mapMentions = i => mapTextRows('Hier erwähnt', ((window.PLACE_MENTIONS || {})[i] || [[], []]).flatMap((l, n) => l.map(k => (n ? 'tuat:' : 'cos:') + k)), 'Altorientalische Texte, die diesen Ort nennen, aber anderswo gefunden wurden. Die Liste ist nicht vollständig.');
  // In der Ortsliste: Funde an den gezeigten Orten – bei einem einzigen Ort gleich die ganze Liste, sonst je Ort die Zahl
  function mapListFinds(list) {
    if (list.length === 1) return mapPlaceTexts(list[0].i) + mapMentions(list[0].i);
    const P = window.PLACE_TEXTS, M = window.PLACE_MENTIONS; if (!P || !M) { mapPlaceTexts(-1); return ''; }
    const row = (head, tip, n) => { const xs = list.filter(c => n(c.i)); return xs.length ? `<div class="sub"><b>${host.esc(I18N.t(head))}</b></div><div class="chips">${xs.map(c => `<span class="chip" data-i="${c.i}" title="${host.esc(I18N.t(tip))}">${mapName(c.i)} <span class="n">${n(c.i)}</span></span>`).join('')}</div>` : ''; };
    return row('Funde an diesen Orten', 'Ort wählen, um die Funde zu sehen', i => { const e = P[i]; return e ? e[0].length + e[1].length + e[2].filter(k => !/ Einl\./.test(k)).length : 0; })
      + row('In altorientalischen Texten erwähnt', 'Ort wählen, um die Texte zu sehen', i => (M[i] || []).reduce((s, l) => s + l.length, 0));
  }
  function mapOverTexts(i) {
    const xs = MP.over && MP.over.siteTexts && MP.over.siteTexts[i]; if (!xs || !xs.length) return mapPlaceTexts(i);
    const seen = new Set(), rows = xs.filter(x => !seen.has(x.id) && seen.add(x.id));
    return `<div class="sub"><b>${host.esc(I18N.t('Hier gefunden'))}</b> <span class="n">${rows.length}</span></div><div class="mapTexts">${rows.map(x => `<div class="mapText"${MP.over.onText ? ` data-text="${host.esc(x.id)}" title="${host.esc(I18N.t('Im Reiter zeigen'))}"` : ''}><b>${host.esc(x.sig)}</b> <i>${host.esc(x.title || '')}</i>${x.note ? ` <small class="muted">${host.esc(x.note)}</small>` : ''}</div>`).join('')}</div>`;
  }
  function mapAlts(p) {
    if (p[8]) return `<div class="sub">${host.esc(I18N.t('Lage vermutet'))}</div><div class="alts"><div class="muted" style="font-size:12px">${host.esc(I18N.t('Die Quelle kennt hier nur den Stadtmittelpunkt von Jerusalem. Die Lage ist nach Nehemia 3 und der Forschung gesetzt und teils umstritten.'))}</div></div>`;
    const al = p[6] || []; if (!al.length) return '';
    const atl = (window.KARTEN_LAGEN || {})[`${p[0]}|${p[2]}`];
    const rows = al.map((a, k) => `<div class="alt${k === MP.alt ? ' on' : ''}" data-a="${k}"><span class="nm" title="${host.esc(mapLoc(a[0]))}">${host.esc(mapLoc(a[0]))}${k === 0 && al.length > 1 ? ' ★' : ''}${a[0] === atl ? ` <small class="muted">· ${host.esc(I18N.t('Tübinger Bibelatlas'))}</small>` : ''}</span><span class="bar"><i style="width:${Math.min(100, Math.round(a[3] / 10))}%"></i></span><span class="pc">${Math.round(a[3] / 10)} %</span></div>`).join('');
    return `<div class="sub" title="${host.esc(I18N.t('Sicherheit der Zuordnung nach der Forschung des neuesten Jahrzehnts (OpenBible.info)'))}">${host.esc(I18N.t('Mögliche Lage'))}${mapConf(p) < 500 ? ' · ' + host.esc(I18N.t('Zuordnung unsicher')) : ''}</div><div class="alts">${rows}</div>`;
  }
  function mapSelect(i, center, ort) {
    if (MP.over?.texte && i >= 0 && !ort && texteBei(i).length) { MP.grp = null; fundWahl('', i); return; }
    if (MP.over?.funde && i >= 0 && !ort && fundBei(i).length) { const l = fundBei(i); fundWahl(l.length > 1 ? '' : l[0].id, i); return; }
    if (i >= 0) textHer(); MP.sel = i; MP.alt = -1; mapLay();
    if (i >= 0 && !center) { const x = mapPx(BM.places[i])[0] * MP.s + MP.tx, m = 40 * (window.devicePixelRatio || 1); if (x < m) MP.tx += m - x; } // der eben erschienene Text soll den Ort nicht verdecken
    if (i >= 0 && center && mapInMap(BM.places[i])) { // auf den Ort und seine möglichen Lagen einpassen
      const pl = BM.places[i], { w, h } = mapSize(), pts = [mapPx(pl), ...(MP.over?.blatt ? [] : pl[6] || []).slice(1).map(a => mapXY(a[1], a[2]))];
      const x0 = Math.min(...pts.map(q => q[0])), x1 = Math.max(...pts.map(q => q[0])), y0 = Math.min(...pts.map(q => q[1])), y1 = Math.max(...pts.map(q => q[1]));
      const pad = 110, sx = w / (x1 - x0 + 2 * pad / Math.max(MP.s, 0.5)), sy = h / (y1 - y0 + 2 * pad / Math.max(MP.s, 0.5));
      MP.s = pts.length > 1 ? Math.min(MP.jer && mapNearJer(pl[2], pl[3]) ? 300 : MAPZ, Math.max(Math.min(sx, sy), 1.5)) : Math.max(MP.s, 1.5); if (MP.jer && Math.abs(pl[2] - 35.234) < 0.03 && Math.abs(pl[3] - 31.774) < 0.03 && MP.s < 60) MP.s = 60; /* Jerusalem: so weit hinein, dass Gelände und Wilson-Karte erscheinen */ MP.tx = w / 2 - (x0 + x1) / 2 * MP.s; MP.ty = h / 2 - (y0 + y1) / 2 * MP.s;
    }
    mapDraw(); mapInfo();
  }
  // ===== Jerusalem-Detailkarte: Gelände (Copernicus), Wilson 1865, heutiges OSM, Namen =====
  const JER = { st: 0, rel: null, osm: null, wil: null, meta: null, opt: { wil: 1, osm: 1, rel: 1, lab: 1, op: 80 } };
  try { Object.assign(JER.opt, JSON.parse(localStorage.getItem('jerOpt') || '{}')); } catch { /* egal */ }
  const JER_T = 22, JER_BOX = [35.19, 31.74, 35.28, 31.81]; // ab diesem Zoom setzen die Detailebenen ein; Ausschnitt des Höhenrasters
  const jerInfl = async z => { const bin = Uint8Array.from(atob(z), c => c.charCodeAt(0)); return new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); };
  const jerScript = src => new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(true); s.onerror = () => ok(false); document.head.appendChild(s); });
  async function jerLoad() {
    if (JER.st) return; JER.st = 1;
    try {
      await Promise.all([jerScript('map/jer/dem.js'), jerScript('map/jer/osm.js'), jerScript('map/jer/meta.js')]);
      if (window.BJERDEM) JER.rel = await jerRelief(window.BJERDEM);
      if (window.BJEROSM) JER.osm = await jerOsm(window.BJEROSM);
      JER.meta = window.BJERMETA || null;
      if (JER.meta && JER.meta.wil) { const im = new Image(); im.onload = () => { JER.wil = im; mapDraw(); }; im.src = 'map/jer/' + JER.meta.wil.file; }
    } catch { /* ohne Detailebenen weiter */ }
    JER.st = 2; mapDraw();
  }
  // Schummerung + Höhenlinien aus dem 30-m-Raster (geglättet, bikubisch auf das Sechsfache vergrößert)
  async function jerRelief(D) {
    const by = await jerInfl(D.z), u = new Uint16Array(by.buffer, by.byteOffset, by.length >> 1), w = D.w, h = D.h, F = 6, cw = w * F, ch = h * F;
    let e = new Float32Array(w * h); for (let i = 0; i < e.length; i++) e[i] = D.off + u[i] * D.step;
    const K = [0.054, 0.244, 0.403, 0.244, 0.054], blur = (src, dx, dy) => { const o = new Float32Array(src.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let k = -2; k <= 2; k++) { const xx = Math.min(w - 1, Math.max(0, x + k * dx)), yy = Math.min(h - 1, Math.max(0, y + k * dy)); t += K[k + 2] * src[yy * w + xx]; } o[y * w + x] = t; } return o; };
    e = blur(blur(e, 1, 0), 0, 1);
    const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
    const g = (x, y) => e[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
    const Z = new Float32Array(cw * ch);
    let workStart = performance.now();
    const yieldWork = () => new Promise(resolve => setTimeout(resolve, 0));
    for (let Y = 0; Y < ch; Y++) { if ((Y & 15) === 0 && performance.now() - workStart > 8) { await yieldWork(); workStart = performance.now(); } const sy = (Y + 0.5) / F - 0.5, y0 = Math.floor(sy), ty = sy - y0; for (let X = 0; X < cw; X++) { const sx = (X + 0.5) / F - 0.5, x0 = Math.floor(sx), tx = sx - x0; const r = [-1, 0, 1, 2].map(j => cr(g(x0 - 1, y0 + j), g(x0, y0 + j), g(x0 + 1, y0 + j), g(x0 + 2, y0 + j), tx)); Z[Y * cw + X] = cr(r[0], r[1], r[2], r[3], ty); } }
    const mx = (D.E - D.W) / cw * 111320 * Math.cos(31.77 * Math.PI / 180), my = (D.N - D.S) / ch * 110574, zen = 50 * Math.PI / 180, az = 315 * Math.PI / 180, zf = 2.2;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d'), im = c.createImageData(cw, ch), P = im.data, f = Math.round(Math.min(cw, ch) * 0.05);
    for (let Y = 0; Y < ch; Y++) {
      if ((Y & 15) === 0 && performance.now() - workStart > 8) { await yieldWork(); workStart = performance.now(); }
      for (let X = 0; X < cw; X++) {
      const x1 = Math.max(0, X - 1), x2 = Math.min(cw - 1, X + 1), y1 = Math.max(0, Y - 1), y2 = Math.min(ch - 1, Y + 1), q = (xx, yy) => Z[yy * cw + xx];
      const dzx = ((q(x2, y1) + 2 * q(x2, Y) + q(x2, y2)) - (q(x1, y1) + 2 * q(x1, Y) + q(x1, y2))) / (8 * mx) * zf, dzy = ((q(x1, y2) + 2 * q(X, y2) + q(x2, y2)) - (q(x1, y1) + 2 * q(X, y1) + q(x2, y1))) / (8 * my) * zf;
      const sl = Math.atan(Math.hypot(dzx, dzy)), as = Math.atan2(dzy, -dzx), hs = Math.max(0, Math.cos(zen) * Math.cos(sl) + Math.sin(zen) * Math.sin(sl) * Math.cos(az - as));
      const z = Z[Y * cw + X], t = Math.min(1, Math.max(0, (z - 420) / 400)), sh = 0.38 + 0.9 * hs;
      let R = (226 + 24 * t) * sh, Gc = (222 + 24 * t) * sh, B = (190 + 36 * t) * sh;
      const zr = Z[Y * cw + Math.min(cw - 1, X + 1)], zb = Z[Math.min(ch - 1, Y + 1) * cw + X]; // Höhenlinien alle 10 m (alle 50 m kräftiger)
      const c10 = Math.floor(z / 10), a10 = c10 !== Math.floor(zr / 10) || c10 !== Math.floor(zb / 10);
      if (a10) { const k = (Math.floor(z / 50) !== Math.floor(Math.min(z, Math.max(zr, zb)) / 50) || Math.floor(Math.max(z, zr, zb) / 50) !== Math.floor(Math.min(z, zr, zb) / 50)) ? 0.34 : 0.14; R = R * (1 - k) + 120 * k; Gc = Gc * (1 - k) + 85 * k; B = B * (1 - k) + 45 * k; }
      const o = (Y * cw + X) * 4, ed = Math.min(1, Math.min(X, Y, cw - 1 - X, ch - 1 - Y) / f); P[o] = R; P[o + 1] = Gc; P[o + 2] = B; P[o + 3] = 255 * ed * ed * (3 - 2 * ed);
    }
    }
    c.putImageData(im, 0, 0); return cv;
  }
  async function jerOsm(D) {
    const j = JSON.parse(new TextDecoder().decode(await jerInfl(D.z))), O = j.o, out = {};
    const dec = (a, c0) => { const n = (a.length - c0) >> 1, x = new Int32Array(n), y = new Int32Array(n); let px = 0, py = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n; i++) { px += a[c0 + 2 * i]; py += a[c0 + 2 * i + 1]; x[i] = px; y[i] = py; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; } return { x, y, b: [x0, y0, x1, y1] }; };
    out.o = O; ['bld', 'wall', 'water', 'cem', 'park'].forEach(k => { out[k] = j[k].map(a => dec(a, 0)); }); out.hw = j.hw.map(a => Object.assign(dec(a, 1), { c: a[0] }));
    return out;
  }
  const jerOn = () => MP.jer && MP.s >= JER_T * 0.6 && JER.st !== 3; // Detailkarte nur nach Klick auf den Jerusalem-Knopf
  function jerVisible() { const { w, h } = mapSize(), [x0, y0] = mapXY(JER_BOX[0], JER_BOX[3]), [x1, y1] = mapXY(JER_BOX[2], JER_BOX[1]); return MP.jer && MP.s >= JER_T * 0.6 && x1 * MP.s + MP.tx > 0 && x0 * MP.s + MP.tx < w && y1 * MP.s + MP.ty > 0 && y0 * MP.s + MP.ty < h; }
  function mapJerDraw(g, r, chap) {
    const box = host.$('#mapJer'); const vis = jerVisible(); if (box) box.hidden = !vis; if (!vis) return; if (!JER.st) jerLoad();
    const a = Math.min(1, Math.max(0, (MP.s - JER_T * 0.6) / (JER_T * 0.8))), kx = BM.ppd * BM.k * MP.s, ky = BM.ppd * MP.s, X = lon => (lon - BM.W0) * kx + MP.tx, Y = lat => (BM.N0 - lat) * ky + MP.ty, ppm = ky / 110574, { w, h } = mapSize(), o = JER.opt;
    g.save(); g.globalAlpha = a;
    if (JER.rel && o.rel) { const [W, S, E, N] = JER_BOX; g.imageSmoothingEnabled = true; g.drawImage(JER.rel, X(W), Y(N), X(E) - X(W), Y(S) - Y(N)); }
    const M = JER.meta && JER.meta.wil;
    if (JER.wil && M && o.wil) { const A = M.A, B = M.B; g.save(); g.globalAlpha = a * o.op / 100; g.setTransform(kx * A[1], -ky * B[1], kx * A[2], -ky * B[2], kx * (A[0] - BM.W0) + MP.tx, ky * (BM.N0 - B[0]) + MP.ty); g.imageSmoothingQuality = 'high'; g.drawImage(JER.wil, 0, 0); g.restore(); }
    const S = JER.osm; if (S && o.osm) {
      const ax = kx / S.o[2], bx = (S.o[0] - BM.W0) * kx + MP.tx, ay = -ky / S.o[2], by = (BM.N0 - S.o[1]) * ky + MP.ty, vis = f => { const x0 = ax * f.b[0] + bx, x1 = ax * f.b[2] + bx, y1 = ay * f.b[1] + by, y0 = ay * f.b[3] + by; return x1 > 0 && x0 < w && y1 > 0 && y0 < h; };
      const key = [ax, bx, ay, by].join('|');
      if (S.projected?.key !== key) S.projected = { key, matrix: new DOMMatrix([ax, 0, 0, ay, bx, by]), paths: new WeakMap() };
      const path = (f, close) => {
        if (!f.path) { const p = new Path2D(); for (let i = 0; i < f.x.length; i++) { if (i) p.lineTo(f.x[i], f.y[i]); else p.moveTo(f.x[i], f.y[i]); } if (close) p.closePath(); f.path = p; }
        let p = S.projected.paths.get(f);
        if (!p) { p = new Path2D(); p.addPath(f.path, S.projected.matrix); S.projected.paths.set(f, p); }
        return p;
      };
      g.lineJoin = 'round'; g.lineCap = 'round';
      if (ppm > 0.05) { g.fillStyle = 'rgba(120,160,90,.22)'; S.park.forEach(f => { if (vis(f)) { g.fill(path(f, true)); } }); g.fillStyle = 'rgba(110,110,110,.2)'; S.cem.forEach(f => { if (vis(f)) { g.fill(path(f, true)); } }); }
      const ov = !!(JER.wil && M && o.wil && o.op > 25); // über der Wilson-Karte nur die heutigen Hauptstraßen in Blau (Gebäude und Gassen stehen schon auf Wilsons Karte)
      if (ppm > 0.45 && !ov) { g.fillStyle = 'rgba(176,150,118,.5)'; g.strokeStyle = 'rgba(110,85,55,.7)'; g.lineWidth = 0.8 * r; S.bld.forEach(f => { if (vis(f)) { const p = path(f, true); g.fill(p); g.stroke(p); } }); }
      const minC = ov ? 3 : ppm > 0.25 ? 1 : ppm > 0.08 ? 3 : 4; g.strokeStyle = ov ? 'rgba(30,80,170,.6)' : 'rgba(95,80,65,.75)';
      S.hw.forEach(f => { if (f.c < minC || !vis(f)) return; g.lineWidth = (f.c >= 4 ? 2.6 : f.c === 3 ? 1.8 : 1) * r * Math.min(2.2, Math.max(0.8, ppm * 2)); g.stroke(path(f, false)); });
      g.strokeStyle = 'rgba(75,25,20,.9)'; g.lineWidth = 3 * r; S.wall.forEach(f => { if (vis(f)) { g.stroke(path(f, false)); } });
      g.strokeStyle = 'rgba(40,110,190,.8)'; g.lineWidth = 2 * r; S.water.forEach(f => { if (vis(f)) { g.stroke(path(f, false)); } });
    }
    if (o.lab && JER.meta && JER.meta.labels) { const ll = I18N.lang; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      JER.meta.labels.forEach(L => { if (L.z && MP.s < L.z) return; const t = (ll === 'de' ? L.n[1] : ll === 'he' && L.n[2] ? L.n[2] : L.n[0]) || L.n[0], px = X(L.p[0]), py = Y(L.p[1]); if (px < -80 || py < -30 || px > w + 80 || py > h + 30) return;
        const big = L.t === 'hill' || L.t === 'val', sz = (big ? 13 : 11) * r; g.font = `${big ? 'italic ' : ''}600 ${sz}px -apple-system, system-ui, sans-serif`;
        if (chap && chap.length) { const hw = mapTextWidth(g, big ? t.toUpperCase() : t) / 2 + (big ? t.length * 1.5 * r : 0) + 8 * r; if (chap.some(q => L.a ? Math.hypot(q.x - px, q.y - py) < hw : Math.abs(q.x - px) < hw && Math.abs(q.y - py) < 13 * r)) return; } // Grundname läge unter einem Ort des Kapitels
        g.save(); g.translate(px, py); if (L.a) g.rotate(L.a * Math.PI / 180);
        const tx = big ? t.toUpperCase() : L.t === 'gate' ? t + (ll === 'de' ? ' (heute)' : ll === 'he' ? ' (כיום)' : ' (today)') : t; if (big && g.letterSpacing !== undefined) g.letterSpacing = (3 * r) + 'px'; g.lineWidth = 3.5 * r; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(tx, 0, 0); g.fillStyle = L.t === 'val' ? '#2d5f8f' : L.t === 'hill' ? '#5a4524' : L.t === 'wall' ? '#6b1f18' : '#222'; g.fillText(tx, 0, 0); g.restore(); });
      g.textAlign = 'start'; }
    g.restore();
  }
  // ===== Feinere Karte: Reliefkacheln für das Land Israel (map/hi), Gewässer (OSM), römische Straßen (Itiner-e), heutige Städte =====
  // Alles wird erst bei Bedarf geladen; gezeichnet wird nur, was im Bild liegt, und nur so genau, wie der Zoom es zeigt.
  const HI = window.BMAPHI || null, HIC = new Map(), HIS = { n: 0, raf: 0 }; // Kachel-Cache: „Stufe/x_y“ -> { im, ok, u }
  const MAPZH = 22; // größter Zoom im Ausschnitt der feinen Kacheln (feinste Stufe: 2400 Pixel je Grad = Zoom 16)
  const mapInHi = (x, y) => !!HI && x >= HI.x0 && y >= HI.y0 && x <= HI.x0 + HI.w && y <= HI.y0 + HI.h; // Kartenpixel
  const mapDrawSoon = () => { if (HIS.raf) return; HIS.raf = requestAnimationFrame(() => { HIS.raf = 0; mapDraw(); }); };
  function mapHiVisible(w, h) { return !!HI && MP.s >= 1.6 && (HI.x0 + HI.w) * MP.s + MP.tx > 0 && HI.x0 * MP.s + MP.tx < w && (HI.y0 + HI.h) * MP.s + MP.ty > 0 && HI.y0 * MP.s + MP.ty < h; }
  function mapHiDraw(g, w, h) {
    if (!mapHiVisible(w, h)) return;
    let li = 0; while (li < HI.lv.length - 1 && HI.lv[li].f < MP.s * 0.8) li++; // Stufe, deren Kacheln höchstens um ein Viertel vergrößert werden
    const ox = HI.x0 * MP.s + MP.tx, oy = HI.y0 * MP.s + MP.ty, stamp = ++HIS.n;
    const pass = (k, load) => { // zeichnet die geladenen Kacheln einer Stufe; liefert die Zahl der noch fehlenden
      const L = HI.lv[k], q = MP.s / L.f, ts = HI.ts * q; let miss = 0;
      const tx0 = Math.max(0, Math.floor(-ox / ts)), tx1 = Math.min(L.nx - 1, Math.floor((w - ox) / ts)), ty0 = Math.max(0, Math.floor(-oy / ts)), ty1 = Math.min(L.ny - 1, Math.floor((h - oy) / ts));
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (L.have.charCodeAt(ty * L.nx + tx) !== 49) continue; // nur offenes Meer: keine Kachel
        const key = k + '/' + tx + '_' + ty; let t = HIC.get(key);
        if (!t) { if (!load) continue; t = { im: new Image(), ok: false, u: 0 }; const tt = t; t.im.onload = () => { tt.ok = true; mapDrawSoon(); }; t.im.src = 'map/hi/' + key + '.jpg'; HIC.set(key, t); }
        t.u = stamp; if (!t.ok) { miss++; continue; }
        const x = Math.round(ox + tx * ts), y = Math.round(oy + ty * ts); // auf ganze Pixel, damit zwischen den Kacheln keine Fugen entstehen
        g.drawImage(t.im, x, y, Math.round(ox + tx * ts + t.im.naturalWidth * q) - x, Math.round(oy + ty * ts + t.im.naturalHeight * q) - y);
      }
      return miss; };
    const tiles = () => { // Zielstufe; solange dort Kacheln fehlen, liegen darunter die schon geladenen gröberen
      let miss = 0; { const L = HI.lv[li], ts = HI.ts * MP.s / L.f; for (let ty = Math.max(0, Math.floor(-oy / ts)); ty <= Math.min(L.ny - 1, Math.floor((h - oy) / ts)) && !miss; ty++) for (let tx = Math.max(0, Math.floor(-ox / ts)); tx <= Math.min(L.nx - 1, Math.floor((w - ox) / ts)); tx++) { if (L.have.charCodeAt(ty * L.nx + tx) !== 49) continue; const t = HIC.get(li + '/' + tx + '_' + ty); if (!t || !t.ok) { miss = 1; break; } } }
      if (miss) for (let k = 0; k < li; k++) pass(k, k === 0);
      pass(li, true); };
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = Math.min(1, (MP.s - 1.6) / 0.5); tiles(); g.restore();
    if (HIC.size > 260) { const old = [...HIC].filter(([, t]) => t.u !== stamp).sort((a, b) => a[1].u - b[1].u); for (let i = 0; i < old.length && HIC.size > 180; i++) { old[i][1].im.onload = null; HIC.delete(old[i][0]); } } // lange nicht gezeigte Kacheln freigeben
  }
  // Linien (Gewässer, Straßen): wie map/jer/osm.js gepackt – Differenzen ganzer Zahlen, zlib, Base64
  const vecDec = (a, c0) => { const n = (a.length - c0) >> 1, x = new Int32Array(n), y = new Int32Array(n); let px = 0, py = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n; i++) { px += a[c0 + 2 * i]; py += a[c0 + 2 * i + 1]; x[i] = px; y[i] = py; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; } return { x, y, b: [x0, y0, x1, y1] }; };
  async function vecLoad(S, src, name, make) { if (S.st) return; S.st = 1; try { if (await jerScript(src) && window[name]) { make(window[name].z ? JSON.parse(new TextDecoder().decode(await jerInfl(window[name].z))) : window[name]); S.st = 2; mapDraw(); } else S.st = 3; } catch { S.st = 3; } }
  // Abbildung der gepackten Koordinaten auf den Bildschirm und Zeichnen der sichtbaren Linien in einen Pfad; Punkte, die näher als tol Pixel am vorigen liegen, entfallen
  const vecView = (o, w, h) => { const kx = BM.ppd * BM.k * MP.s, ky = BM.ppd * MP.s, ax = kx / o[2], bx = (o[0] - BM.W0) * kx + MP.tx, ay = -ky / o[2], by = (BM.N0 - o[1]) * ky + MP.ty;
    return { vis: f => ax * f.b[2] + bx > 0 && ax * f.b[0] + bx < w && ay * f.b[1] + by > 0 && ay * f.b[3] + by < h,
      path: (g, f, tol) => { const n = f.x.length; let lx = ax * f.x[0] + bx, ly = ay * f.y[0] + by; g.moveTo(lx, ly); for (let i = 1; i < n; i++) { const px = ax * f.x[i] + bx, py = ay * f.y[i] + by; if (i < n - 1 && Math.abs(px - lx) + Math.abs(py - ly) < tol) continue; g.lineTo(px, py); lx = px; ly = py; } } }; };
  const WAT = { st: 0, cl: null, lab: [], o: null }, WATZ = [2.1, 3.2, 5.5, 8.5, 12]; // Gewässerklassen erscheinen nacheinander: Hauptflüsse zuerst, kleine Wadis erst bei starkem Zoom
  function mapWaterDraw(g, r, w, h) {
    if (!mapHiVisible(w, h) || MP.s < WATZ[0]) return; if (!WAT.st) vecLoad(WAT, 'map/water.js', 'BMAPWATER', j => { WAT.o = j.o; WAT.cl = j.cl.map(c => c.map(a => vecDec(a, 0))); WAT.lab = j.lab || []; }); if (WAT.st !== 2) return;
    const V = vecView(WAT.o, w, h); g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    WAT.cl.forEach((c, k) => { const a = Math.min(1, (MP.s - WATZ[k]) / (WATZ[k] * 0.25)); if (a <= 0) return;
      g.beginPath(); for (const f of c) if (V.vis(f)) V.path(g, f, 1.5 * r);
      g.globalAlpha = a; g.strokeStyle = k ? 'rgba(74,128,176,.8)' : 'rgba(62,118,172,.95)'; g.lineWidth = (k === 0 ? Math.min(2.6, 1.5 + MP.s / 14) : k === 1 ? 1.25 : k === 2 ? 1.05 : 0.85) * r; g.stroke(); });
    g.restore();
  }
  const REG = { st: 0, l: null }; // Linien gleichen Jahresniederschlags (map/regen.js), erst beim Einschalten geladen
  function mapRegenDraw(g, r) {
    if (!host.$('#mapRegen').checked) return; if (!REG.st) vecLoad(REG, 'map/regen.js', 'BREGEN', j => { REG.l = j; }); if (REG.st !== 2) return;
    g.save(); g.lineJoin = 'round'; g.font = `700 ${11 * r}px -apple-system, system-ui, sans-serif`; g.textBaseline = 'middle';
    const frei = []; for (const [mm, p] of REG.l) { const P = p.map(c => { const [X, Y] = mapXY(...c); return [X * MP.s + MP.tx, Y * MP.s + MP.ty]; }), f = mm < 300 ? '#b45309' : '#1e40af';
      g.beginPath(); P.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4 * r; g.stroke(); g.strokeStyle = f; g.globalAlpha = 0.85; g.lineWidth = (mm === 200 ? 2.6 : 1.6) * r; g.stroke(); g.globalAlpha = 1;
      let d = 150 * r; for (let k = 1; k < P.length; k++) { d += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); if (d < 420 * r || P[k][0] < 0 || P[k][1] < 0 || P[k][0] > g.canvas.width || P[k][1] > g.canvas.height) continue; const t = mm + ' mm', w = mapTextWidth(g, t); if (frei.some(q => Math.abs(q[0] - P[k][0]) < 62 * r && Math.abs(q[1] - P[k][1]) < 18 * r)) continue; d = 0; frei.push(P[k]); g.lineWidth = 4 * r; g.strokeStyle = '#fff'; g.strokeText(t, P[k][0] - w / 2, P[k][1]); g.fillStyle = f; g.fillText(t, P[k][0] - w / 2, P[k][1]); } }
    g.restore();
  }
  const ROADS = { st: 0, r: null, o: null };
  function mapRoadsDraw(g, r, w, h) {
    if (!host.$('#mapRoads').checked) return; if (!ROADS.st) vecLoad(ROADS, 'map/roads.js', 'BMAPROADS', j => { ROADS.o = j.o; ROADS.r = j.r.map(a => Object.assign(vecDec(a, 2), { m: a[0] === 2, c: a[1] })); }); if (ROADS.st !== 2) return;
    const V = vecView(ROADS.o, w, h), small = MP.s < 1.2; g.save(); g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = '#7a4a22';
    // vier Pfade: Haupt-/Nebenstraße × gesichert oder vermutet / hypothetisch; in der Übersicht nur die Hauptstraßen
    for (let k = 0; k < 4; k++) { const main = k < 2, hyp = k % 2 === 1; if (small && !main) continue; g.beginPath();
      for (const f of ROADS.r) if (f.m === main && (f.c === 0) === hyp && V.vis(f)) V.path(g, f, 2 * r);
      g.setLineDash(hyp ? [2 * r, 3.5 * r] : [5.5 * r, 3 * r]); g.globalAlpha = (hyp ? 0.45 : main ? 0.8 : 0.6) * (small ? 0.8 : 1); g.lineWidth = (main ? 1.35 : 0.95) * r; g.stroke(); }
    g.restore();
  }
  // Hintergrundnamen: Flüsse (entlang des Laufs) und heutige Städte (blassgrau) – erst nach allen antiken Namen und nur, wo nichts anderes liegt
  const TOWNS = { st: 0, l: null };
  function mapBackLabels(g, r, w, h, E) {
    const ll = I18N.lang, FONT = '-apple-system, system-ui, sans-serif', X = lon => (lon - BM.W0) * BM.ppd * BM.k * MP.s + MP.tx, Y = lat => (BM.N0 - lat) * BM.ppd * MP.s + MP.ty;
    const dots = MP.lay.filter(o => !o.chap && o.x > 0 && o.y > 0 && o.x < w && o.y < h), onDot = b => dots.some(o => o.x > b.x - r && o.x < b.x + b.w + r && o.y > b.y - r && o.y < b.y + b.h + r); // Namen decken keine Punkte der übrigen Orte zu
    if (WAT.st === 2 && mapHiVisible(w, h)) { g.font = `italic ${11 * r}px ${FONT}`; g.textAlign = 'center'; let n = 0;
      for (const L of WAT.lab) { if (L[6] > MP.s) break; if (n >= 14) break; const px = X(L[3]), py = Y(L[4]); if (px < 0 || py < 0 || px > w || py > h) continue;
        if (E.shown.has(L[0]) || E.shown.has(L[0].replace(/^Nahal /, '').split(' (')[0])) continue; // steht schon als Ort des Kapitels auf der Karte
        const t = (ll === 'de' ? L[1] : ll === 'he' ? L[2] : '') || L[0], tw = mapTextWidth(g, t) + 6 * r, an = -L[5] * Math.PI / 180, cw = Math.abs(Math.cos(an)) * tw + Math.abs(Math.sin(an)) * 14 * r, ch = Math.abs(Math.sin(an)) * tw + Math.abs(Math.cos(an)) * 14 * r;
        const bb = { x: px - cw / 2, y: py - ch / 2, w: cw, h: ch }; if (!E.inside(bb) || E.hit(bb) || onDot(bb)) continue; E.boxes.push(bb); n++;
        g.save(); g.translate(px, py); g.rotate(an); g.globalAlpha = 0.9; g.lineWidth = 2.6 * r; g.strokeStyle = 'rgba(255,255,255,.6)'; g.strokeText(t, 0, -1 * r); g.fillStyle = '#1f4f7a'; g.fillText(t, 0, -1 * r); g.restore(); }
      g.textAlign = 'start'; }
    if (host.$('#mapTowns').checked) {
      if (!TOWNS.st) vecLoad(TOWNS, 'map/towns.js', 'BMAPTOWNS', j => { TOWNS.l = j; });
      if (TOWNS.st === 2) { let n = 0; const names = new Set(MP.lay.filter(o => o.chap).map(o => BM.places[o.i][0]));
        for (const T of TOWNS.l) { if (T[5] > MP.s) break; if (n >= 36) break; const px = X(T[3]), py = Y(T[4]); if (px < 4 || py < 4 || px > w - 4 || py > h - 4) continue;
          if (names.has(T[0])) continue; // derselbe Ort steht schon als antiker Ort da
          const big = T[5] < 1 || T[6] >= 1e6, fs = (big ? 11.5 : 10.5) * r, q = 2.4 * r; g.font = `${big ? '600 ' : ''}${fs}px ${FONT}`;
          const mb = { x: px - q - r, y: py - q - r, w: 2 * q + 2 * r, h: 2 * q + 2 * r }; if (E.hit(mb)) continue; // der Ort selbst läge unter einem antiken Namen oder einem Ort des Kapitels
          const t = (ll === 'de' ? T[1] : ll === 'he' ? T[2] : '') || T[0], tw = mapTextWidth(g, t), c = [[px + q + 3 * r, py - 7 * r], [px - q - 3 * r - tw, py - 7 * r], [px - tw / 2, py - q - 15 * r], [px - tw / 2, py + q + 1 * r]].map(([bx, by]) => ({ x: bx - 2 * r, y: by, w: tw + 4 * r, h: 14 * r }));
          const bb = c.find(b => E.inside(b) && !E.hit(b) && !onDot(b)); if (!bb) continue; E.boxes.push(bb, mb); n++;
          g.globalAlpha = 0.9; g.beginPath(); g.rect(px - q + 0.5 * r, py - q + 0.5 * r, 2 * q - r, 2 * q - r); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.lineWidth = 1.1 * r; g.strokeStyle = 'rgba(90,90,90,.8)'; g.stroke();
          g.lineWidth = 3 * r; g.strokeStyle = 'rgba(255,255,255,.7)'; g.strokeText(t, bb.x + 2 * r, bb.y + 7 * r); g.fillStyle = 'rgba(78,78,78,.92)'; g.fillText(t, bb.x + 2 * r, bb.y + 7 * r); g.globalAlpha = 1; } } }
  }
  function mapJerGo() { if (MP.jer) { mapBack(); return; } mapPush(); MP.jer = true; const { w, h } = mapSize(), s = Math.min(w, h) / 2.44, [x, y] = mapXY(35.2345, 31.7770); MP.s = Math.min(6000, s); MP.tx = w / 2 - x * MP.s; MP.ty = h / 2 - y * MP.s; mapJerBtn(); mapDraw(); }
  // Verlauf der Karte für „Zurück“: Ansicht und gezeigte Orte vor Jerusalem, Zählblase, Fundorten von außen
  var MHIST = []; // var: wird schon beim Einrichten der Knöpfe (weiter oben) gebraucht
  function mapBackBtn() { const b = host.$('#mapBack'); if (b) b.disabled = !(MHIST && MHIST.length); }
  function mapJerBtn() { host.$('#mapJerB')?.classList.toggle('on', !!MP.jer); }
  function mapPush() { if (host.$('#mapPanel').hidden) return; MHIST.push({ s: MP.s, tx: MP.tx, ty: MP.ty, jer: !!MP.jer, over: MP.over, cur: MP.cur, sel: MP.sel, grp: MP.grp, vsel: MP.vsel, vnum: MP.vnum, ol: !host.$('#mapOl').hidden }); if (MHIST.length > 30) MHIST.shift(); mapBackBtn(); }
  function mapBack() { const h = MHIST.pop(); mapBackBtn(); if (!h) return; if (MP.over?.zeit && !h.over?.zeit) MP.route = null; Object.assign(MP, { s: h.s, tx: h.tx, ty: h.ty, jer: h.jer, over: h.over, cur: h.cur, sel: h.sel, grp: h.grp, vsel: h.vsel, vnum: h.vnum }); host.$('#mapOl').hidden = !h.ol; mapJerBtn(); zeitStand(); mapDraw(); mapInfo(); }
  // Für den Lesetab: Ansicht der großen Karte merken und beim Zurückkommen wieder herstellen
  const mapVoll = () => { const P = host.$('#mapPanel'); return !P.hidden && P.classList.contains('mapFull'); };
  function mapMerken(auchKlein) { if (!mapVoll() && !(auchKlein && !host.$('#mapPanel').hidden)) return null; const h = { voll: mapVoll(), k: ZT.k, route: MP.route, m: {} }; for (const x of ['s', 'tx', 'ty', 'jer', 'over', 'cur', 'sel', 'grp', 'vsel', 'vnum']) h.m[x] = MP[x]; h.ol = !host.$('#mapOl').hidden; return h; }
  function mapWieder(h) { mapFull(h.voll); Object.assign(MP, h.m); MP.route = h.route; ZT.k = h.k; host.$('#mapOl').hidden = !h.ol; mapJerBtn(); zeitStand(); mapDraw(); mapInfo(); }
  function mapHistClear() { MHIST.length = 0; mapBackBtn(); }
  function mapZoom(f, mx, my) { if (MP.jer && f < 1 && MP.s * f < JER_T * 0.6) { MP.jer = false; mapJerBtn(); } // nicht weiter hinaus, als die ganze Karte passt; hinein bis MAPZ, im Ausschnitt der feinen Kacheln bis MAPZH, nur in Jerusalem (Detailkarte) weiter
    const { w, h } = mapSize(), lo = Math.min(w / BM.w, h / BM.h), [lon, lat] = mapLL((mx - MP.tx) / MP.s, (my - MP.ty) / MP.s), hi = MP.jer && mapNearJer(lon, lat) ? 6000 : mapInHi((mx - MP.tx) / MP.s, (my - MP.ty) / MP.s) ? MAPZH : MAPZ; let ns = Math.max(lo, MP.s * f); if (ns > hi) ns = Math.max(hi, Math.min(MP.s, ns)); MP.tx = mx - (mx - MP.tx) * ns / MP.s; MP.ty = my - (my - MP.ty) * ns / MP.s; MP.s = ns; mapClamp(); mapDrawSoon(); }
  function mapOpenFor(title, ref, label) { // aus der Gliederung: nur die Orte dieses Punktes
    if (!BM) return; const list = mapForRef(title, ref); if (!list.length) return;
    mapPush(); MP.over = { label, list }; mapOpen(); MP.over = { label, list }; MP.cur = list; MP.sel = -1; MP.grp = null; MP.vsel = null; host.$('#mapOl').hidden = false;
    requestAnimationFrame(() => { mapFit(); mapInfo(); mapDraw(); });
  }
  function mapOpenList(label, idx) { // beliebige Orte (Kartenindizes) zeigen, z. B. alle Orte einer gefilterten Namensliste
    if (!BM) return; const list = [...new Set(idx)].filter(i => BM.places[i]).map(i => ({ i, vs: [] })); if (!list.length) return;
    mapPush(); MP.over = { label, list }; mapOpen(); MP.over = { label, list }; MP.cur = list; MP.sel = -1; MP.grp = null; MP.vsel = null; host.$('#mapOl').hidden = false;
    requestAnimationFrame(() => { mapFit(); mapInfo(); mapDraw(); });
  }
  // Orte eines Verses hervorheben (die übrigen Orte des Kapitels werden blass); v = 0 hebt die Hervorhebung auf
  function mapVerseSet(v) { const st = v ? new Set(MP.cur.filter(c => (c.vs || []).includes(v)).map(c => c.i)) : null; MP.vsel = st && st.size ? st : null; MP.vnum = MP.vsel ? v : 0; if (MP.vsel) { MP.sel = -1; MP.grp = null; } mapDraw(); mapInfo(); }
  const mapVerseN = v => (BM && !MP.over && v ? MP.cur.filter(c => (c.vs || []).includes(v)).length : 0);
  function mapVerseShow(v) { if (host.$('#mapPanel').hidden) mapOpen(); requestAnimationFrame(() => requestAnimationFrame(() => mapVerseSet(v))); }
  window.__mapOpenFor = mapOpenFor;
  // Prüfhilfen: Abschnitt eines Werkes mit Zeichenketten-Schlüssel (ALMA: Talmudblatt, Midrasch-Kapitel) öffnen; Zustand der Karte
  // Fundorte von außen (Reiter „Inschriften“): [{n, lon, lat}] – vorhandener Ort bei fast gleicher Lage, sonst neuer Punkt „Fundort“
  // sites: [{ n, lon, lat, texts?: [{ id, sig, title }] }]; onText(id): Klick auf einen Text in der Ortsinfo (zeigt ihn im aufrufenden Reiter)
  window.__mapOpenSites = (label, sites, onText, art = '') => { // art: 'c' | 'i' = alle altorientalischen Texte bzw. Inschriften (Einträge der Liste „Zeit & Karten“)
    if (!BM || !sites || !sites.length) return 0; mapPush(); const siteNames={}, siteTexts={}, uns = {}, offen = ZT.offen; const km = (a, b) => Math.hypot((a[0] - b[0]) * 95, (a[1] - b[1]) * 111), m = new Map();
    for (const s of sites) {
      const sn = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(tel|tell)\b|[^a-z]/g, ''), near = []; BM.places.forEach((p, k) => { const d = km([p[2], p[3]], [s.lon, s.lat]); if (d < 1.5) near.push([d, k]); });
      near.sort((a, b) => a[0] - b[0]); const same = near.find(([, k]) => sn(BM.places[k][0]) === sn(s.n) || String(BM.places[k][9] || '').split(', ').some(x => sn(x) === sn(s.n)));
      let i = same ? same[1] : near.length ? near[0][1] : -1;
      if (i < 0) { i = BM.places.push([s.n, 'Fundort', s.lon, s.lat, [], '', []]) - 1; MP.byBook = null; MP.byChap = null; }
      if (!m.has(i)) m.set(i, []);siteNames[i]=s.n; if (s.uns) uns[i] = true; if (s.texts && s.texts.length) siteTexts[i]=(siteTexts[i]||[]).concat(s.texts);
    }
    const list = [...m].map(([i, vs]) => ({ i, vs })); const over = { label, list, siteNames, siteTexts, uns, onText, art, texte: list.some(c => siteTexts[c.i]), fort: -1 }; MP.over = over; mapOpen(); MP.over = over; MP.cur = list; MP.sel = -1; MP.grp = null; MP.vsel = null; MP.route = null; MP.jer = false; mapJerBtn();
    if (offen && ZT.L) { ZT.offen = true; zeitForm(); } zeitStand(); zeitWegStand(); if (art) zeitRoll(); host.$('#mapOl').hidden = true; requestAnimationFrame(() => { mapFit(); mapInfo(); mapDraw(); }); return list.length; // Fundorte von außen: „Gliederung“ führt nirgends hin
  };
  // Orte eines Absatzes aus „Urim“ (vfv-orte.js): [[deutscher Name, „Name|Länge|Breite“ aus map/places.js]]; die Karte beschriftet sie mit den Namen aus dem Text
  const urimIdx = k => { if (!MP.byKey) { MP.byKey = new Map(); BM.places.forEach((p, i) => { const q = `${p[0]}|${p[2]}|${p[3]}`; if (!MP.byKey.has(q)) MP.byKey.set(q, i); }); } return MP.byKey.get(k); };
  window.__mapUrimUnsure = k => { const i = BM && urimIdx(k); return i != null && mapConf(BM.places[i]) < 500; };
  window.__mapReset = () => { if (!BM) return; MP.over = null; MP.cur = mapChapPlaces(); MP.sel = -1; }; // nach dem Rundgang wieder das geöffnete Kapitel
  window.__mapOpenUrim = (label, orte) => {
    if (!BM) return 0; const names = {}, list = []; for (const [n, k] of orte) { const i = urimIdx(k); if (i != null && !names[i]) { names[i] = n; list.push({ i, vs: [] }); } } if (!list.length) return 0;
    mapPush(); MP.over = { label, list, names }; mapOpen(); MP.over = { label, list, names }; MP.cur = list; MP.sel = -1; MP.grp = null; MP.vsel = null; host.$('#mapOl').hidden = true;
    requestAnimationFrame(() => { mapFit(); mapInfo(); mapDraw(); }); return list.length;
  };
  window.__mapOpenKey = (title, key, label) => { const bi = BM.books.indexOf(title), m = new Map(); BM.places.forEach((p, i) => p[4].forEach(e => { if (e[0] === bi && String(e[1]) === String(key)) { if (!m.has(i)) m.set(i, []); m.get(i).push(e[2]); } })); const list = [...m].map(([i, vs]) => ({ i, vs })); if (!list.length) return 0; MP.over = { label: label || title, list }; mapOpen(); MP.over = { label: label || title, list }; MP.cur = list; MP.sel = -1; MP.grp = null; MP.vsel = null; host.$('#mapOl').hidden = false; requestAnimationFrame(() => { mapFit(); mapInfo(); mapDraw(); }); return list.length; };
  // ===== Ortssuche im Kartenkopf: Name, hebräisch (ohne Punktierung), weitere Namen =====
  const mqFold = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05C7]/g, '').replace(/[ʾʿ'’`]/g, '').toLowerCase().replace(/sch/g, 'sh');
  let mqKeys = null, mqHits = [], mqAct = 0;
  function mapQFind(q) {
    if (!BM) return []; const f = mqFold(q).trim(); if (!f) return [];
    // deutsche Namen über das hebräische Lemma (OSHB: Konsonanten gleich, Eigenname), z. B. לכיש → Lachisch
    const LEM = window.OSHB_LEMMAS; if (mqKeys && LEM && !mqKeys.de) mqKeys = null;
    if (!mqKeys) {
      const cons = x => String(x || '').replace(/[^\u05d0-\u05ea]/g, ''), de = new Map();
      if (LEM) for (const l of Object.values(LEM)) if (l[2] && /^[A-ZÄÖÜ]/.test(l[1] || '')) { const c = cons(l[0]); if (c) de.set(c, (de.has(c) ? de.get(c) + ' ' : '') + l[2]); }
      mqKeys = BM.places.map(p => [mqFold(p[0]), mqFold(mapHe(p)), mqFold(p[9]) + ' ' + mqFold(String(mapHe(p)).split(/[,;/ ]+/).map(h => de.get(cons(h)) || '').join(' '))]); mqKeys.de = !!LEM;
    }
    const out = [];
    BM.places.forEach((p, i) => { const k = mqKeys[i]; if (!k) return; const r = k[0].startsWith(f) ? 0 : k[1].startsWith(f) ? 1 : k[0].includes(f) ? 2 : (k[2].includes(f) || k[1].includes(f)) ? 3 : -1; if (r >= 0) out.push([r, -(p[4] || []).length, i]); });
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 15).map(x => x[2]);
  }
  function mapWegFind(q) { const f = mqFold(q), S = window.DictSchreibung?.fold, g = S ? S(q) : ''; return f.length < 3 ? [] : BR.filter(r => [r.de, r.en].some(x => (' ' + mqFold(x)).includes(' ' + f)) || [r.de, r.en].some(x => String(x).split(/[^\p{L}]+/u).some(w => mqFold(w).startsWith(f) || g.length > 2 && S(w) === g))).slice(0, 6).map(r => 'w' + r.id); }
  // ===== Alle Karten: Reiche (map/gebiete.js) und Themenblätter (map/blaetter.js), nach Zeit geordnet; sie stehen in der Liste der Zeitleiste und in den Suchfeldern =====
  let vzL = null;
  function vzListe() { // {k: 'g'|'b' + id, jahr, wann, name, such}
    if (vzL?.lang === I18N.lang) return vzL; const J = new Map((ZT.list || []).map(s => [s.id, s.jahr])), z = (a, b) => { const V = { de: ['v.', 'n.'], he: ['לפנה״ס', 'לספירה'] }[I18N.lang] || ['BCE', 'CE'], v = V[b > 0 ? 0 : 1], x = Math.round(Math.abs(a)), y = Math.round(Math.abs(b)); return x === y ? `${x} ${v}` : a > 0 && b < 0 ? `${x} ${V[0]} – ${y} ${v}` : `${x}–${y} ${v}`; };
    const l = [...(window.GEBIETE || []).map(g => ({ k: 'g' + g.id, jahr: g.von, wann: gebSpr(g.wann), name: gebSpr(g.name), such: g.name })), ...(window.KARTEN_BLAETTER || []).map(b => { const j = b.st.map(s => J.get(s)).filter(x => x != null), a = Math.max(...j), e = Math.min(...j); return { k: 'b' + b.id, jahr: j.length ? a : 0, wann: b.wann ? gebSpr(b.wann) : j.length ? z(a, e) : '', name: gebSpr(b.n), such: [...b.n, ...b.g.flatMap(x => x.n)] }; })].sort((x, y) => y.jahr - x.jahr);
    l.push({ k: 'c', jahr: -1e9, wann: '', name: I18N.t('Altorientalische Texte'), such: [I18N.t('Altorientalische Texte'), 'COS', 'TUAT', 'ANET'] }, { k: 'i', jahr: -1e9, wann: '', name: I18N.t('Inschriften und Papyri'), such: [I18N.t('Inschriften und Papyri'), 'Papyri', 'CIIP', 'CPJ', 'IJO', 'JIGRE', 'JIWE'] });
    if (ZT.F) { l.push({ k: 'f', jahr: -1e9, wann: '', name: I18N.t('Funde mit Bild'), such: [I18N.t('Funde mit Bild'), ...ZT.F.flatMap(x => [x.name, x.ort])] }); vzL = l; vzL.lang = I18N.lang; } return l;
  }
  const vzPasst = (such, f, g) => such.some(x => (' ' + mqFold(x)).includes(' ' + f) || String(x).split(/[^\p{L}]+/u).some(w => mqFold(w).startsWith(f) || g.length > 2 && window.DictSchreibung?.fold(w) === g));
  // Suche: Karten zuerst, dann Personen und Ereignisse der Zeitleiste ('t' + id)
  function karteFind(q) { const f = mqFold(q).trim(), g = window.DictSchreibung?.fold?.(q) || ''; if (f.length < 3) return []; return [...vzListe().filter(x => vzPasst(x.such, f, g)).slice(0, 6), ...[...(ZT.list || []), ...(ZT.F || [])].filter(s => vzPasst([s.name], f, g)).slice(0, 5).map(s => ({ k: 't' + s.id, wann: s.wann, name: s.name }))]; }
  const vzBild = k => k === 'f' ? '🏺' : k === 'c' ? '🏛' : k === 'i' ? '🪨' : k[0] === 'g' ? '▦' : k[0] === 'b' ? '🗂' : '⏳';
  function karteGo(k) {
    const id = k.slice(1); if (k === 'f') { fundeZeigen(); return; } if (k === 'c' || k === 'i') { zeitLauf(false); (k === 'c' ? window.__anetMapAll : window.__inscrMapAll)?.(); return; } if (k[0] === 't') { zeitAn(id); return; } if (k[0] === 'b') { zeitAn(eins(2, id)?.[0] || window.KARTEN_BLAETTER.find(b => b.id === id).st[0], id); return; }
    zeitLaden().then(() => zeitAn(ZT.list[reichK(window.GEBIETE.find(g => g.id === id))].id, null, null, id), () => {});
  }
  if (BM) { window.__karteFind = q => { if (!ZT.list) zeitLaden().catch(() => {}); return karteFind(q).filter(x => x.k[0] !== 't').map(x => ({ ...x, bild: vzBild(x.k) })); }; window.__karteGo = karteGo; }
  function mapQShow() {
    if (!ZT.list && !mapQShow.zt) { mapQShow.zt = 1; zeitLaden().then(() => { if (host.$('#mapQ').value.trim() && document.activeElement === host.$('#mapQ')) mapQShow(); }, () => {}); }
    if (!window.OSHB_LEMMAS && !mapQShow.ld) { mapQShow.ld = 1; window.loadScript('dict-schreibung.js', () => window.DictSchreibung).then(() => { if (host.$('#mapQ').value.trim()) mapQShow(); }, () => {}); const sc = document.createElement('script'); sc.src = 'oshb-lemmas.js'; sc.onload = () => { if (host.$('#mapQ').value.trim()) mapQShow(); }; document.head.appendChild(sc); }
    const box = host.$('#mapQList'), q = host.$('#mapQ').value; const K = karteFind(q), O = mapQFind(q), genau = window.__mapQFindStrict(q).length, KM = new Map(K.map(x => [x.k, x])); mqHits = [...(genau ? O.slice(0, K.length ? 8 : 15) : []), ...KM.keys(), ...(genau ? [] : O.slice(0, K.length ? 8 : 15)), ...mapWegFind(q)]; mqAct = 0;
    if (!q.trim()) { box.hidden = true; return; }
    box.innerHTML = mqHits.length ? mqHits.map((i, k) => { const vz = KM.get(i); if (vz) return `<div class="mq${k === mqAct ? ' act' : ''}" data-i="${host.esc(i)}">${vzBild(i)} ${host.esc(vz.name)} <small class="muted">${[I18N.t(i[0] === 't' ? 'Zeitleiste' : 'Karte'), vz.wann].filter(Boolean).map(host.esc).join(' · ')}</small></div>`; if (typeof i === 'string') { const R = BR.find(r => 'w' + r.id === i); return `<div class="mq${k === mqAct ? ' act' : ''}" data-i="${host.esc(i)}">🧭 ${host.esc(mapRouteTitle(R))} <small class="muted">${host.esc(I18N.t('Weg'))} · ${host.esc(I18N.lang === 'de' && window.Refs?.deRef?.(R.ref) || R.ref)}</small></div>`; } const p = BM.places[i], n = (p[4] || []).length; return `<div class="mq${k === mqAct ? ' act' : ''}" data-i="${i}">${host.esc(p[0])}${mapHe(p) ? ` <span class="he" dir="rtl">${host.esc(mapHe(p))}</span>` : ''} <small class="muted">${host.esc(mapTypeT(p[1]))}${n ? ' · ' + n + ' ' + host.esc(I18N.t(n === 1 ? 'Stelle' : 'Stellen')) : ''}${p[9] ? ' · ' + host.esc(String(p[9]).slice(0, 60)) : ''}</small></div>`; }).join('') : `<div class="mq muted">${host.esc(I18N.t('Kein Ort gefunden.'))}</div>`;
    box.hidden = false;
  }
  // Ort zeigen: liegt er unter den gezeigten Orten, nur auswählen; sonst allein zeigen (← führt zurück)
  function mapQGo(i) {
    if (i == null || i < 0) return; host.$('#mapQList').hidden = true; host.$('#mapQ').blur();
    if (typeof i === 'string') { if (i[0] === 'w') mapWegGo(i.slice(1)); else karteGo(i); return; }
    if (host.$('#mapPanel').hidden) mapOpen();
    mapPush();
    if (!MP.cur.some(c => c.i === i)) { MP.over = { label: BM.places[i][0], list: [{ i, vs: [] }] }; MP.cur = MP.over.list; MP.vsel = null; MP.grp = null; }
    mapSelect(i, true); mapDraw(); mapInfo();
  }
  host.$('#mapQ')?.addEventListener('input', mapQShow);
  host.$('#mapQ')?.addEventListener('focus', () => { if (host.$('#mapQ').value.trim()) mapQShow(); });
  host.$('#mapQ')?.addEventListener('keydown', e => {
    const box = host.$('#mapQList'), rows = [...box.querySelectorAll('.mq[data-i]')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!rows.length) return; e.preventDefault(); mqAct = (mqAct + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length; rows.forEach((r, k) => r.classList.toggle('act', k === mqAct)); rows[mqAct].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); mapQGo(mqHits[mqAct]); }
    else if (e.key === 'Escape') { box.hidden = true; }
  });
  host.$('#mapQList')?.addEventListener('mousedown', e => { const r = e.target.closest('.mq[data-i]'); if (r) { e.preventDefault(); mapQGo(isNaN(r.dataset.i) ? r.dataset.i : +r.dataset.i); } });
  host.$('#mapQ')?.addEventListener('blur', () => setTimeout(() => { host.$('#mapQList').hidden = true; }, 150));
  window.__mapQFind = mapQFind;
  // Für das Sprungfeld oben: nur Orte, deren Name (deutsch, englisch, hebräisch) mit der Eingabe beginnt; Ort auf der Karte zeigen
  window.__mapQFindStrict = q => { const f = mqFold(q).trim(); if (f.length < 3) return []; return mapQFind(q).filter(i => { const k = mqKeys[i]; return k && (k[0].startsWith(f) || k[1].startsWith(f) || k[2].split(/\s+/).some(w => w.startsWith(f))); }); };
  // n: alle Stellen; nb/nr/nj: Tanach (OpenBible), rabbinische Literatur (ALMA), Josephus (ToposText)
  window.__mapPlace = i => { const p = BM && BM.places[i]; if (!p) return null; const r = p[4] || [], nO = BM.nOrig || BM.books.length;
    const nr = r.filter(e => BM.alma?.has(e[0])).length, nb = r.filter(e => e[0] < nO && !BM.alma?.has(e[0])).length;
    return { name: p[0], he: mapHe(p), n: r.length, nb, nr, nj: r.length - nb - nr, type: mapTypeT(p[1]) }; };
  window.__mapQGo = mapQGo;
  // Für die Wortkarte: Orte mit diesem hebräischen Namen (Konsonanten), Ereignisse am Ort (aus der Gliederung) und Orte in der Nähe
  const mqCons = s => mapPlain(s).replace(/[^\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => ({ 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' })[c]);
  window.__mapPlacesForHe = (he, anfang) => { /* anfang: Orte, deren Name mit diesem Wort beginnt */ const k = mqCons(he); if (k.length < 2) return [];
    return BM.places.map((p, i) => [p, i]).filter(([p]) => p[5] && p[4].length && String(p[5]).split(/[,;/(]/).some(x => anfang ? /[\s\u05be-]/.test(x.trim()) && mqCons(x.trim().split(/[\s\u05be-]+/)[0]) === k : mqCons(x) === k)).sort((a, b) => b[0][4].length - a[0][4].length).map(([, i]) => i); };
  window.__mapEvents = (i, onReady) => mapEvents(i, onReady);
  window.__mapNearby = (i, n = 8, maxKm = 30) => { const p = BM.places[i], d = (a, b) => Math.hypot((a[2] - b[2]) * 95, (a[3] - b[3]) * 111);
    const seen = new Set([p[0]]); // gleichnamige Orte nur einmal (die Karte führt z. B. zwei Gilgal nahe beieinander)
    return BM.places.map((q, j) => [j, d(p, q)]).filter(([j, k]) => j !== i && k > 0.3 && k <= maxKm && BM.places[j][4].length && !BM.places[j][7]).sort((a, b) => a[1] - b[1])
      .filter(([j]) => !seen.has(BM.places[j][0]) && seen.add(BM.places[j][0])).slice(0, n)
      .map(([j, k]) => ({ i: j, name: BM.places[j][0], he: mapHe(BM.places[j]), km: k, type: mapTypeT(BM.places[j][1]), n: BM.places[j][4].length })); };
  window.__MP = MP; window.__mapCount = (t, r) => mapForRef(t, r).length;
  // ===== Zeitleiste auf der Karte: ein Regler über alle Ereignisse und Funde mit Ort; jeder Schritt zeigt Orte, Weg und Erklärung =====
  const ZT = { list: null, k: -1, raf: 0, run: 0, offen: false }; // offen: Liste neben der großen Karte
  const zeitIdx = key => { // „Name|Länge“ aus places.js oder [Länge, Breite]: vorhandener Ort in der Nähe, sonst neuer Punkt
    ZT.idx ||= new Map(); const id = String(key); if (ZT.idx.has(id)) return ZT.idx.get(id); let i = -1;
    if (typeof key === 'string') { const [n, lon] = key.split('|'); i = BM.places.findIndex(p => p[0] === n && String(p[2]).startsWith(lon)); }
    else { let best = 1.5; BM.places.forEach((p, k) => { const d = Math.hypot((p[2] - key[0]) * 95, (p[3] - key[1]) * 111); if (d < best) { best = d; i = k; } }); if (i < 0) { i = BM.places.push(['', 'Fundort', key[0], key[1], [], '', []]) - 1; MP.byBook = null; MP.byChap = null; MP.pm = null; } }
    ZT.idx.set(id, i); return i;
  };
  async function zeitLaden() {
    if (ZT.list && ZT.lang === I18N.lang) return; const [l] = await Promise.all([window.__zeitStationen.liste(), window.loadScript('oshb-lemmas.js', () => window.OSHB_LEMMAS).catch(() => null)]);
    l.forEach(s => { s.i = s.orte.map(o => { const i = zeitIdx(o.key); if (i >= 0) { o.n ||= (I18N.lang === 'he' && mapHe(BM.places[i])) || BM.places[i][0]; if (!BM.places[i][0]) BM.places[i][0] = o.n; } return i; }); });
    l.forEach(s => { s.alle = BR.filter(r => s.wege.includes(r.id) || s.mehr.includes(r.id)); }); // in der Reihenfolge der Bibel
    ZT.de = null; ZT.list = l.filter(s => !s.fund && s.i.some(i => i >= 0)); ZT.F = l.filter(s => s.fund).map(s => { const n = Math.max(0, s.orte.findIndex(o => o.f)), i = s.i[n] ?? -1; return { ...s, da: i >= 0 && mapInMap(BM.places[i]) ? i : -1, ort: s.orte[n]?.f ? s.orte[n].n + (FERN[String(s.orte[n].key)] ? ', ' + I18N.t(FERN[String(s.orte[n].key)]) : '') : '' }; }); ZT.lang = I18N.lang; zeitBau();
  }
  // Eine Liste für alles: Ereignisse mit ihren Wegen, dazwischen die Karten. Neben der großen Karte steht sie fest, sonst öffnet sie sich als Fenster (dasselbe Element wandert)
  const REGIERT = new Set('schaul david schlomo bascha jehoschafat jerowam2 jonatan-makk schimon-makk hyrkanos1 aristobul1 jannai schlomzion aristobul2 hyrkanos2 antigonos herodes-k archelaos agrippa1'.split(' ')); // Regierungszeiten, zum Unterschied von einzelnen Ereignissen
  const zeitL = () => ZT.L?.querySelector('.mzListe');
  function zeitFilter() {
    const q = ZT.L.querySelector('input').value.trim(), f = mqFold(q), g = window.DictSchreibung?.fold?.(q) || '', M = new Map(vzListe().map(x => [x.k, x])); let h = null, n = 0; const nk = ZT.L.querySelector('.mzNur'); nk.setAttribute('aria-pressed', String(!!ZT.nur)); nk.classList.toggle('on', !!ZT.nur);
    for (const x of zeitL().children) {
      if (x.tagName === 'H5') { h = x; x.hidden = true; continue; } if (x.classList.contains('mzWege')) { x.classList.toggle('weg', !!f || !!ZT.nur); continue; }
      const s = !x.dataset.karte && ZT.list[+x.dataset.k], E1 = s ? eins(0, s.id) : eins(2, x.dataset.karte.slice(1)), mk = s ? [E1?.[1] && 'g' + E1[1], E1?.[2] && 'b' + E1[2]] : [x.dataset.karte, E1 && 'g' + E1[1]], such = [...(s ? [s.name] : []), ...mk.flatMap(y => M.get(y)?.such || [])], an = !(ZT.nur && s && !E1) && (!f || vzPasst(such, f, g)); x.hidden = !an; const A = s && E1 && x.querySelector('.mzA'); if (A) { A.textContent = ZT.nur || f && !vzPasst([s.name], f, g) ? (mk.filter(Boolean).map(y => M.get(y)).filter(y => y && (!f || vzPasst(y.such, f, g))).filter(y => f || y.k[0] === 'b').pop())?.name || '' : ''; } if (an) { n++; if (h) h.hidden = false; }
    }
    ZT.L.querySelector('.mzLeer').hidden = !!n;
  }
  function zeitListeAuf() { const D = host.$('#mapVz'); D.append(ZT.L); D.showModal(); ZT.L.querySelector('input').value = ''; if (matchMedia('(pointer: coarse)').matches) D.querySelector('.dclose').focus(); else ZT.L.querySelector('input').focus(); zeitFilter(); zeitRoll(); }
  function zeitListeZu() { const D = host.$('#mapVz'); if (D.open) D.close(); if (ZT.L && ZT.L.parentElement !== host.$('#mapZeit')) host.$('#mapZeit').append(ZT.L); }
  async function zeitListe(an) { const da = host.$('#mapWrap').classList.contains('hoch'); if (!an) { ZT.offen = false; zeitForm(); } else if (!da && zeitPlatz() && !document.documentElement.classList.contains('handy')) await zeitKnopf(); } // für den Reiter „Karte & Zeit“
  const zeitPos = () => { let n = 0; ZT.E.forEach((k, i) => { if (k <= ZT.k) n = i; }); return n; }, zeitNach = d => d > 0 ? ZT.E.find(k => k > ZT.k) : ZT.E.filter(k => k < ZT.k).pop();
  function zeitBau() {
    ZT.E = ZT.list.map((s, k) => k);
    if (ZT.L) { zeitListeZu(); ZT.L.remove(); }
    const vor = {}, nach = {}; vzListe().forEach(x => { if (x.k.length === 1) return; const id = x.k.slice(1), g = x.k[0] === 'g', E1 = eins(g ? 1 : 2, id); if (E1 && (E1[0] || g)) return; const B = !g && window.KARTEN_BLAETTER.find(y => y.id === id), k = g ? reichK(window.GEBIETE.find(y => y.id === id)) : B.jahr ? ZT.list.findIndex(s => s.jahr <= B.jahr) : ZT.list.findIndex(s => s.id === B.st[0]); ((g || B.jahr ? vor : nach)[Math.max(0, k)] ||= []).push(x); });
    const karten = l => (l || []).map(x => `<button type="button" class="mzK" data-karte="${x.k}"><small>${host.esc(x.wann)}</small><span>${vzBild(x.k)} ${host.esc(x.name)}</span></button>`).join('');
    const t = I18N.t.bind(I18N), b = host.$('#mapZeit'), L = ZT.list, secs = [...new Map(L.map((s, k) => [s.sec, { s, k }]).reverse()).values()].sort((a, c) => a.k - c.k);
    const zeile = (s, k) => `<button type="button" data-k="${k}"${eins(0, s.id) ? ' class="mzK"' : ''}><small>${host.esc(s.wann)}</small><span>${eins(0, s.id) ? (eins(0, s.id)[2] ? '🗂 ' : '▦ ') : ''}${host.esc(s.name)}${REGIERT.has(s.id) ? ` <i class="mzR">${host.esc(t('regiert'))}</i>` : ''}${eins(0, s.id) ? '<i class="mzA"></i>' : ''}</span>${s.alle.length ? `<em title="${host.esc(t('Wege'))}">🧭 ${s.alle.length}</em>` : ''}</button>${s.alle.length ? `<div class="mzWege" data-von="${k}" hidden>${s.alle.map(r => `<button type="button" data-weg="${host.esc(r.id)}" title="${host.esc(window.Refs?.deRef && I18N.lang === 'de' ? window.Refs.deRef(r.ref) || r.ref : r.ref)}">${host.esc(mapRouteTitle(r))}</button>`).join('')}</div>` : ''}`;
    b.innerHTML = `<div class="mzOben"><b aria-live="polite"></b></div>
      <div class="mzUnten"><strong>${host.esc(t('Zeit & Karten'))}</strong><button type="button" data-z="-1" title="${host.esc(t('Vorheriges Ereignis'))}" aria-label="${host.esc(t('Vorheriges Ereignis'))}">‹</button><span class="mzSpur"><input type="range" min="0" max="${ZT.E.length - 1}" step="1" dir="ltr" aria-label="${host.esc(t('Zeitleiste'))}">${secs.slice(1).map(x => `<i style="--p:${ZT.E.findIndex(k => k >= x.k) / (ZT.E.length - 1)}"></i>`).join('')}</span><button type="button" data-z="1" title="${host.esc(t('Nächstes Ereignis'))}" aria-label="${host.esc(t('Nächstes Ereignis'))}">›</button><button type="button" data-z="lauf"></button><button type="button" data-z="x" title="${host.esc(t('Schließen'))}" aria-label="${host.esc(t('Schließen'))}">✕</button></div><div class="mzL"><div class="mzSuch"><input type="search" placeholder="${host.esc(t('Filtern (z. B. Hyrkanos, Pharao, Herodes) …'))}" autocomplete="off" spellcheck="false"><button type="button" class="mzNur" title="${host.esc(t('Nur Karten zeigen'))}">🗂 ${host.esc(t('Karten'))}</button></div><div class="mzListe">${karten(['f', 'c', 'i'].map(k => vzListe().find(x => x.k === k)).filter(Boolean))}${secs.map(x => `<h5>${host.esc(x.s.secName)}</h5>${L.map((s, k) => s.sec === x.s.sec ? karten(vor[k]) + zeile(s, k) + karten(nach[k]) : '').join('')}`).join('')}</div><p class="muted mzLeer" hidden>${host.esc(t('Nichts gefunden'))}</p></div>`;
    ZT.L = b.querySelector('.mzL'); b.querySelector('.mzUnten input').oninput = e => { zeitLauf(false); zeitGo(ZT.E[+e.target.value], false); };
    ZT.L.onclick = e => { e.stopPropagation(); if (e.target.closest('.mzNur')) { ZT.nur = !ZT.nur; zeitFilter(); zeitRoll(); return; } const m = e.target.closest('[data-karte]')?.dataset.karte; if (m?.length === 1) { zeitListeZu(); karteGo(m); return; } if (m) { zeitListeZu(); mapPush(); if (m[0] === 'g') reichZeigen(m.slice(1)); else { const k = L.findIndex(s => s.id === window.KARTEN_BLAETTER.find(x => x.id === m.slice(1)).st[0]); zeitGo(k, false, null, true); blattZeigen(m.slice(1)); } return; }
      const w = e.target.closest('[data-weg]'); if (w) { zeitListeZu(); zeitLauf(false); const k = +w.parentElement.dataset.von, id = w.dataset.weg; if (k !== ZT.k || MP.over?.blatt || MP.over?.reich) zeitGo(k, true, id); else { mapRouteSet(MP.route?.id === id ? '' : id); } return; }
      const l = e.target.closest('[data-k]'); if (l) { zeitLauf(false); const D = ZT.L.querySelector(`.mzWege[data-von="${l.dataset.k}"]`); if (D && +l.dataset.k === ZT.k && !D.hidden && e.target.closest('em')) { D.hidden = true; l.setAttribute('aria-expanded', 'false'); return; } zeitListeZu(); zeitGo(+l.dataset.k, true); } };
    ZT.L.querySelector('input').oninput = () => { zeitFilter(); zeitL().scrollTop = 0; }; ZT.L.querySelector('input').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); [...zeitL().querySelectorAll('[data-k], [data-karte]')].find(x => !x.hidden)?.click(); } };
    b.onclick = e => { const z = e.target.closest('[data-z]')?.dataset.z; if (!z) return; if (z === 'x') { ZT.offen = false; zeitAus(); zeitForm(); mapRefresh(); } else if (z === 'lauf') { if (!ZT.run && !MP.over?.zeit) zeitGo(ZT.k, true); zeitLauf(!ZT.run); } else { zeitLauf(false); const k = zeitNach(+z); if (k != null) zeitGo(k, true); } };
    zeitL().onkeydown = e => { if (host.$('#mapVz').open) return; const n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!n) return; e.preventDefault(); zeitLauf(false); const k = zeitNach(n); if (k == null) return; zeitGo(k, true); ZT.L.querySelector(`[data-k="${ZT.k}"]`).focus({ preventScroll: true }); };
    host.$('#mapVz').onclick = e => { if (e.target.id === 'mapVz' || e.target.closest('.dclose')) zeitListeZu(); }; host.$('#mapVz').onclose = zeitListeZu;
    zeitFilter(); zeitLauf(false); zeitForm();
  }
  // Liste neben der Karte, wenn genug Platz ist, sonst als Fenster; nach der Wahl eines Ereignisses steht unter der Karte die Leiste
  const zeitPlatz = () => { const W = host.$('#mapWrap'); return (W.clientWidth >= 620 || host.$('#mapPanel').clientWidth >= 720) && W.clientHeight >= 300; };
  function zeitForm() {
    const W = host.$('#mapWrap'), b = host.$('#mapZeit'), B = host.$('#mapZeitB'); if (!ZT.L) return; const zeit = !!MP.over?.zeit, an = ZT.offen && !document.documentElement.classList.contains('handy') && zeitPlatz(), neu = an && !W.classList.contains('hoch'), vor = `${b.hidden}${W.classList.contains('hoch')}`;
    b.hidden = !zeit && !an; W.classList.toggle('zeit', zeit || an); W.classList.toggle('hoch', an); B.classList.toggle('on', zeit || an); B.setAttribute('aria-expanded', String(an)); mapLay(); if (vor !== `${b.hidden}${an}` && !host.$('#mapPanel').hidden) requestAnimationFrame(() => { if (MP.ok && mapFitted()) mapFit(); mapDrawSoon(); }); if (neu) { ZT.L.querySelector('input').value = ''; zeitFilter(); zeitRoll(); }
  }
  // Knopf „Zeit & Karten“: nur die Liste auf oder zu, die Karte bleibt, wie sie ist. Beim Öffnen steht die Liste bei der Zeit des Kapitels
  async function zeitKnopf() {
    if (ZT.offen && host.$('#mapWrap').classList.contains('hoch')) { ZT.offen = false; zeitForm(); if (MP.over?.zeit) mapInfo(); return; }
    try { await zeitLaden(); } catch { return; }
    if (!MP.over?.zeit) { const c = window.__zeitStationen.hier(), id = c && window.__zeitStationen.zu(c.book, c.ch), k = ZT.list.findIndex(s => s.id === id); ZT.k = k >= 0 ? k : Math.max(0, ZT.k); }
    if (!document.documentElement.classList.contains('handy') && zeitPlatz()) { ZT.offen = true; zeitForm(); if (MP.over?.zeit) mapInfo(); } else zeitListeAuf();
  }
  function zeitRoll() { const l = zeitL(), x = l && [...l.querySelectorAll('.on[data-karte], .on[data-k]')].filter(y => !y.hidden).pop() || l?.querySelector(`[data-k="${ZT.k}"]`); if (x && l.clientHeight) l.scrollTop += x.getBoundingClientRect().top - l.getBoundingClientRect().top - l.clientHeight * 0.4; }
  // Reiche und Gebiete zur Zeit des gewählten Ereignisses (map/gebiete.js): Kernland mit fester Linie, alles andere gestrichelt, weil die Ränder ungefähr sind
  const GEB = { k: ['#1d4ed8', 0.34, 'Kernland'], s: ['#1d4ed8', 0.25, 'unter Statthaltern'], t: ['#6d3fd0', 0.24, 'tributpflichtig'], f: ['#0b7a5c', 0.28, 'befreundet'], u: ['#b3263e', 0.26, 'besiegt, aber selbständig'], n: ['#57534e', 0.24, 'selbständig'], p: ['#b3263e', 0.24, 'assyrische Provinz'], q: ['#a16207', 0.24, 'Nachbarn im Perserreich'], w: ['#0b7a5c', 0.28, 'neu dazugekommen'], o: ['#a16207', 0.22, 'Seleukidenreich'], r: ['#b3263e', 0.22, 'unter römischer Verwaltung'], c: ['#57534e', 0.22, 'freie griechische Städte'] };
  const gebFarbe = x => x.a === 'z' ? [BLF[x.c], x.e ? 0.42 : 0.26, !x.e, 1.6] : [x.c == null ? GEB[x.a][0] : BLF[x.c], GEB[x.a][1], x.a === 'k', x.a === 'k' ? 2.2 : 1.3]; // 'z' = Zuteilung an einen Stamm, eigene Farbe je Stamm; e = Stück im Gebiet eines anderen
  const gebZu = s => (window.GEBIETE || []).find(x => x.auch.includes(s.id) || s.jahr <= x.von && s.jahr > x.bis), reichK = G => { const k = ZT.list.findIndex(s => gebZu(s) === G); return k >= 0 ? k : Math.max(0, ZT.list.findIndex(s => s.jahr <= G.von)); };
  const gebStand = () => { if (MP.over?.blatt?.jahr) return null; /* Blatt aus früherer Zeit als sein Ereignis */ const s = MP.over?.zeit && ZT.list?.[ZT.k]; return MP.over?.reich || s ? MP.over.reich || gebZu(s) : !MP.over?.zeit && MP.geb && (window.GEBIETE || []).find(x => x.id === MP.geb) || null; }; // mit Zeitleiste nach dem Jahr, sonst nach der Auswahl unter „Ebenen“ (MP.geb)
  const gebOffen = () => !MP.over?.zeit || !!MP.over.reich || host.$('#mapGeb').checked, gebAn = () => gebOffen() ? gebStand() : null, gebSpr = a => a[I18N.lang === 'de' ? 0 : I18N.lang === 'he' && a[2] ? 2 : 1];
  function gebDraw(g, r) {
    const G = gebAn(); if (!G) return; g.save(); g.lineJoin = 'round';
    for (const x of [...G.g].reverse()) { const [f, a, fest, lw] = gebFarbe(x); g.beginPath(); x.p.forEach(([lo, la], k) => { const [X, Y] = mapXY(lo, la), px = X * MP.s + MP.tx, py = Y * MP.s + MP.ty; if (k) g.lineTo(px, py); else g.moveTo(px, py); }); g.closePath();
      g.globalAlpha = a; g.fillStyle = f; g.fill(); g.globalAlpha = fest ? 0.9 : 0.6; g.strokeStyle = f; g.lineWidth = lw * r * (x === MP.ghov ? 1.9 : 1); g.setLineDash(fest ? [] : [6 * r, 5 * r]); g.stroke(); if (x === MP.ghov) { g.globalAlpha = 0.14; g.fill(); } }
    g.restore();
  }
  const gebDrin = (x, px, py) => { let d = false; const q = x.p.map(p => { const [X, Y] = mapXY(...p); return [X * MP.s + MP.tx, Y * MP.s + MP.ty]; }); q.forEach(([a, b], i) => { const [c, e] = q[(i || q.length) - 1]; if ((b > py) !== (e > py) && px < (c - a) * (py - b) / (e - b) + a) d = !d; }); return d; }; // Punkt der Zeichenfläche im Gebiet?
  const gebBei = (x, y) => gebAn()?.g.find(q => gebDrin(q, x, y)) || null;
  // Hinweis zu einem Gebiet: was links in der Legende steht, dazu die Sätze des Textes, die es nennen
  function gebHinweis(x) {
    const G = gebStand(), e = host.esc, t = I18N.t.bind(I18N), n = gebSpr(x.n), w = n.replace(/\(.*?\)|\d+/g, ' ').split(/[^\p{L}’]+/u).filter(q => q.length > 3 && !/^(und|and|Reich|Provinz|Province|Kingdom|later|später|Land)$/.test(q));
    const satz = gebSpr(G.t).split(/(?<=[.!?]”?“?)(?<!\b[vn]\.)\s+/).filter(q => w.some(y => q.includes(y))).slice(0, 2).join(' '), art = x.a === 'k' ? '' : x.a === 'z' ? (window.Refs?.deRef && I18N.lang === 'de' ? window.Refs.deRef(x.r) || x.r : x.r) : t(GEB[x.a][2]);
    return `<b><i style="background:${gebFarbe(x)[0]}"></i>${e(n)}</b>${art ? `<span>${e(art)}</span>` : ''}${satz ? `<p>${e(satz)}</p>` : ''}<small>${e(G.titel ? gebSpr(G.titel) : gebSpr(G.name))} · ${e(gebSpr(G.wann))}</small>`;
  }
  // Hinweis zu einem Ort: auf einem Themenblatt der Eintrag aus der Legende, sonst Art und Stellen; bei blassen Orten das Ereignis, zu dem ein Klick führt
  function ortHinweis(i) {
    if (MP.over?.texte) { const n = texteBei(i).length; return `<b>${host.esc(mapLabel(i))}</b><span>${host.esc(n === 1 ? fundName(i) || I18N.t('1 Text') : I18N.t('{} Texte', n))}</span>`; }
    const fb = MP.over?.funde ? fundBei(i) : []; if (fb.length) return `<b>${host.esc(BM.places[i][0])}</b>${fb.map(x => `<span>🏺 ${host.esc(x.wann)} · ${host.esc(x.name)}</span>`).join('')}`;
    const e = host.esc, t = I18N.t.bind(I18N), p = BM.places[i], B = blattAn(), L = B ? B.g.map((x, k) => [x, k]).filter(([, k]) => B.i[k].includes(i)) : [], z = zeitVon(i), s = z != null && ZT.list[z];
    return `<b>${e((B || MP.over?.zeit) && MP.over.names?.[i] ? MP.over.names[i].replace(/^\d+ /, '') : p[0])}${mapHe(p) ? ' ' + e(mapHe(p)) : ''}</b>${L.map(([x, k]) => `<span><i style="background:${blFarbe(x, k)}"></i>${x.z ? e(x.z) + ' ' : ''}${e(gebSpr(x.n))}</span>`).join('')}${s ? `<span>⏳ ${e(s.wann)} · ${e(s.name)}</span>` : ''}<small>${[mapTypeT(p[1]), p[4].length ? p[4].length + ' ' + t(p[4].length === 1 ? 'Stelle' : 'Stellen') : ''].filter(Boolean).map(e).join(' · ')}</small>`;
  }
  function gebNamen(g, r, { boxes, hit, inside, txt }) {
    const G = gebAn(); if (!G) return; g.save(); g.lineJoin = 'round';
    for (const x of G.g) { const t = gebSpr(x.n), px = (x.a === 'k' ? 15 : 13) * r; g.font = `700 ${px}px -apple-system, system-ui, sans-serif`; const tw = mapTextWidth(g, t), [X, Y] = mapXY(...x.m), cx = X * MP.s + MP.tx, cy = Y * MP.s + MP.ty;
      if (x.a === 'z') { const q = x.p.map(p => mapXY(...p)[0]); if ((Math.max(...q) - Math.min(...q)) * MP.s < tw * 0.55) continue; } // Name viel breiter als das Gebiet: weglassen
      const b = [0, -22, 22, -44, 44].map(d => ({ x: cx - tw / 2 - 3 * r, y: cy + d * r - px / 2 - 2 * r, w: tw + 6 * r, h: px + 4 * r })).find(q => inside(q) && !hit(q) && gebDrin(x, cx, q.y + q.h / 2)); if (!b) continue; boxes.push(b); txt(t, b.x + 3 * r, b.y + b.h / 2, gebFarbe(x)[0], 4, 'rgba(255,255,255,.88)'); }
    g.restore();
  }
  const gebJahr = G => MP.over?.zeit && !MP.over.reich && ZT.list?.[ZT.k] ? ZT.list[ZT.k].jahr : (G.von + G.bis) / 2;
  function gebInfo() {
    const G = gebStand(); if (!G) return ''; const t = I18N.t.bind(I18N), an = gebOffen(), arten = [...new Set(G.g.map(x => x.a))];
    return `<div class="geb"><h5>${host.esc(G.titel ? gebSpr(G.titel) : MP.over?.zeit && !MP.over.reich ? t('Reiche der Zeit') : gebSpr(G.name))} <small>${host.esc(gebSpr(G.wann))}</small> <span class="chip${an ? ' on' : ''}" data-geb="an">${host.esc(t(an ? 'ausblenden' : 'einblenden'))}</span>${an ? ` <span class="chip" data-geb="ganz">${host.esc(t('ganz zeigen'))}</span>` : ''}</h5>${an ? arten.map(a => a === 'z' ? `<div class="gebS">${[...G.g].sort((x, y) => (x.e || 0) - (y.e || 0)).map(x => `<a data-ref="${host.esc(x.r)}" style="--gc:${BLF[x.c]}"><i></i>${host.esc(gebSpr(x.n))}</a>`).join('')}</div>` : a === 'k' && G.g.some(x => x.a === 'k' && x.c != null) ? G.g.filter(x => x.a === a).map(x => `<div class="gebZ"><i style="--gc:${gebFarbe(x)[0]}" class="ga-k"></i><b>${host.esc(gebSpr(x.n))}</b></div>`).join('') : `<div class="gebZ"><i style="--gc:${gebFarbe(G.g.find(x => x.a === a))[0]}" class="ga-${a}"></i><span><span class="muted">${host.esc(t(GEB[a][2]))}:</span> ${host.esc(G.g.filter(x => x.a === a).map(x => gebSpr(x.n)).join(', '))}</span></div>`).join('') + `<p>${mapText(gebSpr(G.t), gebJahr(G))}</p><p class="muted">${mapText(gebSpr(G.u), gebJahr(G))}</p><p class="rcred">${mapText(gebSpr(G.q))}</p>` : ''}</div>`;
  }
  function gebWahl() { // Auswahl unter „Ebenen“; mit Zeitleiste gilt das Häkchen „Reiche der Zeit“
    const s = host.$('#mapGebW'), z = !!MP.over?.zeit; host.$('#mapGebL').hidden = !z; host.$('#mapGebWL').hidden = z; if (s.dataset.l !== I18N.lang) { s.dataset.l = I18N.lang; s.innerHTML = `<option value="">${host.esc(I18N.t('aus'))}</option>` + (window.GEBIETE || []).map(x => `<option value="${x.id}">${host.esc(gebSpr(x.name))}</option>`).join(''); } s.value = MP.geb || '';
  }
  function gebSetz(id) { MP.geb = id || null; mapInfo(); if (MP.geb) gebGanz(); else mapDraw(); }
  const kapHier = () => /^The (Antiquities|War) of the Jews$/.test(host.view?.group?.title || '') ? mapJosKey() : host.auChapter(); // bei Josephus zählt das Buch
  const gebHier = () => { const b = kartenBuch(), c = kapHier(); return (window.GEBIETE || []).filter(x => x.lesen[b]?.includes(c) && x.id !== MP.geb); }; // beim Lesen angeboten
  function gebGanz() { const G = gebStand(); if (!G) return; mapFitPts(G.g.flatMap(x => x.p).map(p => mapXY(...p)), MAPZ); mapClamp(); MP.fit = null; mapDraw(); }
  // Themenblätter (map/blaetter.js): Listen aus dem Text wie die Gaue Schlomos, je Gruppe eine Farbe
  const BLF = ['#c2410c', '#1d4ed8', '#15803d', '#a21caf', '#b91c1c', '#0e7490', '#a16207', '#4338ca', '#0f766e', '#be185d', '#4d7c0f', '#6b21a8'];
  const blFarbe = (x, k) => BLF[(x.c ?? k) % 12]; // c: feste Farbe, etwa die des Stammes wie in map/gebiete.js
  const blaetter = s => (window.KARTEN_BLAETTER || []).filter(b => b.st.includes(s.id)), blattAn = () => MP.over?.blatt || null;
  const eins = (n, id) => (window.KARTEN_EINS || []).find(x => x[n] === id); // zusammengelegte Einträge (map/blaetter.js): n = 0 Ereignis, 1 Reich, 2 Themenblatt
  function reichZeigen(id) { // ein Reich allein, ohne die Orte des Ereignisses
    const E1 = eins(1, id); if (E1) { zeitGo(ZT.list.findIndex(s => s.id === (E1[0] || window.KARTEN_BLAETTER.find(b => b.id === E1[2]).st[0])), false, null, !E1[0]); if (!E1[0]) blattZeigen(E1[2]); return; }
    const G = window.GEBIETE.find(x => x.id === id), k = reichK(G), s = ZT.list[k]; zeitLauf(false); cancelAnimationFrame(ZT.raf); ZT.k = k; MP.jer = false; mapJerBtn();
    MP.over = { label: `${s.wann} · ${s.name}`, list: [], names: {}, zeit: true, reich: G }; MP.cur = []; MP.vsel = null; MP.vnum = 0; MP.sel = -1; MP.grp = null; MP.route = null; zeitStand(); zeitWegStand(); mapInfo(); host.$('#mapScroll').scrollTop = 0; gebGanz();
  }
  function blattZeigen(id, auto) { // auto: gehört zum Eintrag und geht mit ihm auf
    const s = ZT.list[ZT.k], B = blaetter(s).find(b => b.id === id); if (!B || blattAn() === B) { zeitGo(ZT.k, true, null, true); return; }
    if (!auto) zeitLauf(false); const E1 = eins(2, id), R = E1?.[1] && (!E1[0] || E1[0] === s.id) && window.GEBIETE.find(x => x.id === E1[1]), names = {}, farbe = {}; B.i = B.g.map((x, k) => x.o.map(o => { const i = o[0] ? zeitIdx(o[0]) : -1; if (i >= 0 && !names[i]) { names[i] = (x.z && !x.m ? x.z + ' ' : '') + gebSpr(o.slice(1)); farbe[i] = blFarbe(x, k); if (!BM.places[i][0]) BM.places[i][0] = o[2]; } return i; }));
    const list = Object.keys(names).map(i => ({ i: +i, vs: [] })); MP.over = { label: `${s.wann} · ${s.name}`, list, names, farbe, zeit: true, blatt: B, ...(R ? { reich: R, mit: true } : {}) }; MP.cur = list; MP.vsel = null; MP.vnum = 0; MP.sel = -1; MP.grp = null; MP.route = null;
    cancelAnimationFrame(ZT.raf); zeitFit(); MP.fit = [MP.s, MP.tx, MP.ty]; zeitStand(); zeitWegStand(); mapInfo(); mapDraw();
  }
  function blattWeg(g, r) { // Weg eines Blattes (w: [{ p: Punkte, s: 1 = nur vermutet }]): Pfeil am Ende jedes Stücks
    const B = blattAn(); if (!B?.w) return; g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const l of B.w) { const f = l.c == null ? '#a4161a' : BLF[l.c], P = l.p.map(c => { const [X, Y] = mapXY(...c); return [X * MP.s + MP.tx, Y * MP.s + MP.ty]; }), zug = () => { g.beginPath(); P.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); }, hv = MP.whov != null && (l.c ?? -1) === MP.whov; g.globalAlpha = MP.whov != null && !hv ? 0.3 : 1;
      g.setLineDash([]); g.lineWidth = (hv ? 8 : 6) * r; g.strokeStyle = 'rgba(255,255,255,.8)'; zug(); g.lineWidth = (hv ? 4.5 : 3) * r; g.strokeStyle = f; if (l.s) g.setLineDash([7 * r, 7 * r]); zug(); g.setLineDash([]);
      for (let k = 1; k < P.length; k++) { const [a, b] = [P[k - 1], P[k]]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 34 * r) continue; const w = Math.atan2(b[1] - a[1], b[0] - a[0]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, q = (d, n) => [x + Math.cos(w + d) * n * r, y + Math.sin(w + d) * n * r]; g.beginPath(); g.moveTo(...q(0, 8)); g.lineTo(...q(2.5, 7)); g.lineTo(...q(-2.5, 7)); g.closePath(); g.fillStyle = f; g.fill(); g.lineWidth = r; g.strokeStyle = '#fff'; g.stroke(); } }
    g.restore();
  }
  // Linie unter dem Mauszeiger: Wege (nach Abstand, nächster zuerst); l = Nummer der Linie, g = Gruppe des Themenblatts mit derselben Farbe
  const blattGruppe = (B, l) => l.c == null ? -1 : B.g.findIndex((x, k) => (x.c ?? k) % 12 === l.c);
  function linPick(mx, my) {
    const B = blattAn(), L = MP.route ? MP.route.lines : B?.w ? B.w.map(l => l.p) : []; if (!L.length) return []; const tol = 7 * (window.devicePixelRatio || 1);
    return L.map((ln, l) => { let d = 1e9, a = null; for (const c of ln) { const [X, Y] = mapXY(c[0], c[1]), b = [X * MP.s + MP.tx, Y * MP.s + MP.ty]; if (a) { const x = b[0] - a[0], y = b[1] - a[1], u = Math.max(0, Math.min(1, ((mx - a[0]) * x + (my - a[1]) * y) / (x * x + y * y || 1))); d = Math.min(d, Math.hypot(mx - a[0] - u * x, my - a[1] - u * y)); } a = b; } return { l, d, g: MP.route ? -1 : blattGruppe(B, B.w[l]) }; }).filter(x => x.d <= tol).sort((x, y) => x.d - y.d);
  }
  function linText(H) { // Beschriftung: wozu die Strecke gehört
    const t = I18N.t.bind(I18N), R = MP.route, B = blattAn(), ref = x => x ? ' · ' + (I18N.lang === 'de' && window.Refs?.deRef?.(x) || x) : '';
    if (R) { const W = (window.WEGE_WER || {})[R.id] || {}, sp = a => a ? a[I18N.lang === 'de' ? 0 : 1] : '', n = R.lines.length; return `${mapRouteTitle(R)}${ref(R.ref)}\n` + H.slice(0, 3).map(({ l }) => [n > 1 ? `${t('Linie')} ${l + 1}` : '', sp(W[l + 1] || W[0]), Math.round(mapLen(R.lines[l])) + ' km'].filter(Boolean).join(' · ')).join('\n'); }
    return [...new Set(H.map(({ l, g }) => (g < 0 ? gebSpr(B.n) : gebSpr(B.g[g].n) + ref(B.g[g].r)) + (B.w[l].s ? ` (${t('Verlauf vermutet')})` : '')))].slice(0, 3).join('\n');
  }
  function linHov(H) { // Strecke hervorheben, dazu ihre Zeile im Text
    const R = MP.route, l = R && H.length ? H[0].l : null, w = !R && H.length ? blattAn().w[H[0].l].c ?? -1 : null; if (l === MP.rhov && w === MP.whov) return; MP.rhov = l; MP.whov = w;
    host.$$('#mapInfo .linH').forEach(x => x.classList.remove('linH')); if (H.length) (R ? host.$(`#mapInfo [data-rl="${l}"]`) : H[0].g < 0 ? null : host.$$('#mapInfo .blatt ol > li')[H[0].g])?.classList.add('linH'); mapDrawSoon();
  }
  function blattZahlen(g, r, { boxes, inside }, malen) { // Nummer der Gruppe an ihrer Lage
    const B = blattAn(); if (!B) return; g.save(); g.font = `700 ${12.5 * r}px Georgia, serif`;
    B.g.forEach((x, k) => { if (!x.z || !x.m) return; const [X, Y] = mapXY(...x.m), cx = X * MP.s + MP.tx, cy = Y * MP.s + MP.ty, tw = mapTextWidth(g, x.z), b = { x: cx - tw / 2 - 6 * r, y: cy - 10 * r, w: tw + 12 * r, h: 20 * r }; if (!inside(b)) return; if (!malen) { boxes.push(b); return; }
      g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 10 * r); g.fillStyle = blFarbe(x, k); g.fill(); g.lineWidth = 2 * r; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.fillText(x.z, cx - tw / 2, cy + 0.5 * r); });
    g.restore();
  }
  function blattInfo(s) {
    const l = blaetter(s), B = blattAn(), e = host.esc; if (!l.length) return '';
    return `<div class="blatt">${l.map(b => `<button type="button" class="blB${b === B ? ' on' : ''}" data-blatt="${b.id}" aria-pressed="${b === B}">🗂 ${e(gebSpr(b.n))}${b === B ? ' ✕' : ''}</button>`).join('')}${B ? `<p>${mapText(gebSpr(B.t), s.jahr)}</p><ol>${B.g.map((x, k) => `<li style="--gc:${blFarbe(x, k)}"><i>${x.z || ''}</i><span>${x.r ? `<a data-ref="${e(x.r)}">${e(gebSpr(x.n))}</a>` : `<b>${e(gebSpr(x.n))}</b>`}${x.o.length && !B.kurz ? ' ' : ''}${B.kurz ? '' : x.o.map((o, n) => B.i[k][n] < 0 ? e(gebSpr(o.slice(1))) : `<span class="chip" data-i="${B.i[k][n]}">${e(gebSpr(o.slice(1)))}</span>`).join(' ')}${blattMehr(x)}</span></li>`).join('')}</ol><p class="muted">${mapText(gebSpr(B.u), s.jahr)}</p><p class="rcred">${mapText(gebSpr(B.q))}</p>` : ''}</div>`;
  }
  // Mehr zu einem Ereignis eines Themenblatts: Lexikonartikel, altorientalische Texte, Urim
  function amarnaBriefe(i) { // nach dem Namen des Ortes in den Briefen: die Briefe selbst, soweit COS oder TUAT sie übersetzen
    const p = BM.places[i], e = host.esc, t = I18N.t.bind(I18N), l = (window.PLACE_LETTERS || {})[i], s = (window.KARTEN_AMARNA_EA || {})[`${p[0]}|${p[2]}`], a = (w, id) => id ? ` <a data-mehr="${w}|${id}" title="${e(window.Xref?.label(w + ':' + id) || '')}">${w.toUpperCase()}</a>` : '';
    return ((window.KARTEN_AMARNA_UNSICHER || []).includes(`${p[0]}|${p[2]}`) ? ` (${e(t('Gleichsetzung umstritten'))})` : '') + (l ? `<span class="blM">${l.map(([n, c, u]) => `<span>✉ EA ${n}${a('cos', c)}${a('tuat', u)}</span>`).join('')}</span>` : '') + (s ? `${l ? '' : '<br>'}✉ EA ${e(s)} (${e(t('nicht in COS oder TUAT übersetzt'))})` : '');
  }
  function blattMehr(x) {
    const e = host.esc, t = I18N.t.bind(I18N); if (!x.l) return '';
    return `<span class="blM">${x.l.map(([w, a, h]) => w === 'cos' ? `<a data-mehr="cos|${e(a)}" title="${e(window.Xref?.label('cos:' + a) || '')}">🏛 COS ${e(a)}</a>` : w === 'tuat' ? `<a data-mehr="tuat|${e(a)}" title="${e(window.Xref?.label('tuat:' + a) || '')}">🏛 TUAT ${e(h)}</a>` : w === 'urim' ? `<a data-mehr="urim|${e(a)}" title="${e(t('Stelle mit Urim öffnen'))}">Urim ${e(I18N.lang === 'de' && window.Refs?.deRef?.(a) || a)}</a>` : `<a data-mehr="${w}|${a}|${e(h)}" title="${w === 'j' ? 'Jüdisches Lexikon' : 'Encyclopaedia Judaica'}">📖 ${e(h)}</a>`).join(' ')}</span>`;
  }
  function blattMehrAuf(m) {
    const [w, a, h] = m.split('|'); mapFull(false);
    if (w === 'cos' || w === 'tuat') window.Xref?.show(w + ':' + a); else if (w === 'urim') Promise.resolve(host.jumpTo(a)).then(() => window.__teilenOeffnen?.({ ref: a, k: 'Urim' })); else window.LibraryRegister.openArticle(w === 'j' ? '4c0e72b934f4' : '0a08d56b8c91', +a, h);
  }
  // Ortskarte: Ereignisse der Themenblätter, die an diesem Ort spielen; das offene Blatt steht vorn
  const blattOrt = i => { const p = BM.places[i], B = blattAn(), da = o => typeof o[0] === 'string' ? `${p[0]}|${p[2]}`.startsWith(o[0]) : !!o[0] && Math.hypot((p[2] - o[0][0]) * 95, (p[3] - o[0][1]) * 111) < 1.5;
    return (window.KARTEN_BLAETTER || []).map(b => ({ b, g: b.g.filter(x => x.o.some(da)) })).filter(x => x.g.length).sort((x, y) => (y.b === B) - (x.b === B)); };
  function blattOrtInfo(i) {
    const e = host.esc, l = blattOrt(i); if (!l.length) return '';
    return `<div class="blatt blOrt"><b class="muted">${e(I18N.t('Ereignisse auf der Karte'))}</b>${l.map(({ b, g }) => `<div>${g.map((x, n) => `<p>${x.z ? e(x.z) + ' ' : ''}${x.r ? `<a data-ref="${e(x.r)}">${e(gebSpr(x.n))}</a>` : `<b>${e(gebSpr(x.n))}</b>`}${n ? '' : ` <a class="blZu" data-blauf="${b.id}" title="${e(I18N.t('Themenblatt auf der Karte zeigen'))}">🗂 ${e(gebSpr(b.n))}</a>`}${blattMehr(x)}</p>`).join('')}</div>`).join('')}</div>`;
  }
  const zeitWeg = id => BR.find(r => r.id === id) || null;
  function zeitFit() { // auf Orte und Weg des Ereignisses; nicht so nah, dass man das Land nicht mehr erkennt
    const s = ZT.list[ZT.k], B = blattAn(), px = [...(B ? MP.cur.map(c => c.i) : s.i).filter(i => i >= 0).map(i => BM.places[i]).filter(mapInMap).map(mapPx), ...(MP.route ? MP.route.lines.flat().map(c => mapXY(c[0], c[1])) : []), ...(B ? B.g.filter(x => x.m).map(x => mapXY(...x.m)) : [])];
    const { w, d } = mapSize(), grad = n => w / (BM.ppd * BM.k * n); // mindestens n Längengrade im Bild, auch auf schmalen Schirmen
    mapFitPts(px, B?.nah || (px.length > 1 ? Math.min(3 * d, grad(1.2)) : Math.min(1.5 * d, grad(3)))); mapClamp();
  }
  // Orte und Namen zum Ereignis; ist ein Weg gewählt, auch die Orte seines Kapitels, die an ihm liegen
  function zeitName(i) {
    const p = BM.places[i], h = mapHe(p); if (I18N.lang === 'he') return h || p[0]; const LEM = window.OSHB_LEMMAS; if (I18N.lang !== 'de' || !LEM || !h) return p[0];
    if (!ZT.de) { ZT.de = new Map(); for (const l of Object.values(LEM)) if (l[2] && /^[A-ZÄÖÜ]/.test(l[2]) && /^[A-ZÄÖÜ]/.test(l[1] || '')) { const c = zeitKons(l[0]); if (c && !ZT.de.has(c)) ZT.de.set(c, l[2].split(/[,;(/]/)[0].trim()); } }
    return ZT.de.get(zeitKons(h)) || p[0];
  }
  const zeitKons = x => String(x || '').replace(/[^\u05d0-\u05ea]/g, '');
  function wegOrte(R) {
    const m = /^(.*) (\d+):/.exec(R.ref), b = m ? BM.books.indexOf(m[1]) : -1; if (b < 0) return []; const c = +m[2], P = R.lines.flat().map(q => mapXY(q[0], q[1])), kx = mapXY(35, 32), km = Math.abs(mapXY(35, 33)[1] - kx[1]) / 111;
    const nah = q => { let d = 1e9; R.lines.forEach(l => { const a = l.map(x => mapXY(x[0], x[1])); for (let n = 1; n < a.length; n++) { const [x1, y1] = a[n - 1], [x2, y2] = a[n], L = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1, u = Math.max(0, Math.min(1, ((q[0] - x1) * (x2 - x1) + (q[1] - y1) * (y2 - y1)) / L)); d = Math.min(d, Math.hypot(q[0] - x1 - u * (x2 - x1), q[1] - y1 - u * (y2 - y1))); } }); return d / km; };
    return P.length ? BM.places.map((p, i) => i).filter(i => (BM.places[i][4] || []).some(v => v[0] === b && (v[1] === c || v[1] === c + 1)) && mapInMap(BM.places[i]) && nah(mapPx(BM.places[i])) < 3) : [];
  }
  function zeitOrte(s) {
    const names = {}, set = new Set();
    ZT.list.forEach(x => { if (x.sec === s.sec && x !== s) x.i.forEach((i, n) => { if (i >= 0) names[i] ||= x.orte[n].n; }); }); s.i.forEach((i, n) => { if (i >= 0) { names[i] = s.orte[n].n; set.add(i); } });
    if (MP.route) for (const i of wegOrte(MP.route)) { names[i] ||= zeitName(i); set.add(i); }
    const list = Object.keys(names).map(i => ({ i: +i, vs: [] })); MP.over = { label: `${s.wann} · ${s.name}`, list, names, zeit: true }; MP.cur = list; MP.vsel = set; zeitWegStand();
  }
  function zeitGo(k, sanft, weg, ohne) { // ohne: nur das Ereignis, ohne die Karte, die sonst dazugehört
    k = Math.max(0, Math.min(ZT.list.length - 1, k)); const s = ZT.list[k]; ZT.k = k; MP.jer = false; mapJerBtn();
    if (MP.rul?.fromRoute) mapRulToggle(false); MP.route = zeitWeg(weg || s.wege[0]); zeitOrte(s); MP.vnum = 0; MP.sel = -1; MP.grp = null;
    zeitStand(); mapInfo(); host.$('#mapScroll').scrollTop = 0; cancelAnimationFrame(ZT.raf);
    const E1 = !weg && !ohne && eins(0, s.id); if (E1?.[2]) { blattZeigen(E1[2], true); return; }
    if (E1) { MP.over.reich = window.GEBIETE.find(x => x.id === E1[1]); MP.over.mit = true; zeitStand(); mapInfo(); if (MP.ok) gebGanz(); return; }
    if (!MP.ok) return; const a = [MP.s, MP.tx, MP.ty]; zeitFit(); const z = [MP.s, MP.tx, MP.ty], fertig = () => { [MP.s, MP.tx, MP.ty] = z; MP.fit = z.slice(); mapDraw(); };
    if (!sanft || matchMedia('(prefers-reduced-motion: reduce)').matches) { fertig(); return; }
    const { w, h } = mapSize(), mx = [w / 2, h / 2], c = v => [(mx[0] - v[1]) / v[0], (mx[1] - v[2]) / v[0]], ca = c(a), cz = c(z); let t0 = 0; [MP.s, MP.tx, MP.ty] = a; MP.fit = null; // Kartenmitte und Zoom gleitend zum Ziel
    const schritt = ts => { t0 ||= ts; const q = Math.min(1, (ts - t0) / 450), e = q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2; if (q >= 1 || !MP.over?.zeit) { if (MP.over?.zeit) fertig(); return; } const sc = a[0] * (z[0] / a[0]) ** e; MP.s = sc; MP.tx = mx[0] - (ca[0] + (cz[0] - ca[0]) * e) * sc; MP.ty = mx[1] - (ca[1] + (cz[1] - ca[1]) * e) * sc; mapDraw(); ZT.raf = requestAnimationFrame(schritt); };
    ZT.raf = requestAnimationFrame(schritt);
  }
  // blasser Ort eines anderen Ereignisses derselben Zeit: dorthin springen (das nächstgelegene Ereignis an diesem Ort)
  function zeitVon(i) { if (!MP.over?.zeit || MP.sel >= 0 || !MP.vsel || MP.vsel.has(i)) return null; const sec = ZT.list[ZT.k].sec; let best = null; ZT.list.forEach((s, k) => { if (s.sec === sec && s.i.includes(i) && (best == null || Math.abs(k - ZT.k) < Math.abs(best - ZT.k))) best = k; }); return best; }
  // Karte aller Funde mit Bild: an jedem Fundort ein rundes Bild (bei mehreren mit Zahl); ein Klick zeigt Bild und Text links, die Karte bleibt stehen
  const fundBei = i => (ZT.F || []).filter(x => x.da === i), fundPos = x => `background-position:${x.bild % 8 / 7 * 100}% ${Math.floor(x.bild / 8) / (Math.ceil(x.von / 8) - 1) * 100}%`;
  async function fundeZeigen(id = '') {
    try { await zeitLaden(); } catch { return; } const da = !host.$('#mapPanel').hidden, x = ZT.F.find(y => y.id === id); if (MP.over?.funde) { fundWahl(id, x?.da ?? -1); return; }
    const idx = [...new Set(ZT.F.map(y => y.da).filter(i => i >= 0))], list = idx.map(i => ({ i, vs: [] })), names = {}; idx.forEach(i => { const y = ZT.F.find(z => z.da === i); names[i] = y.orte[Math.max(0, y.orte.findIndex(o => o.f))].n; });
    const over = { label: I18N.t('Funde mit Bild'), list, names, funde: true, fund: id, fort: -1 }, setz = () => { MP.over = over; MP.cur = list; MP.sel = -1; MP.grp = null; MP.vsel = null; MP.vnum = 0; MP.route = null; MP.jer = false; };
    zeitLauf(false); cancelAnimationFrame(ZT.raf); const offen = ZT.offen; if (da) mapPush(); else mapOpen(); setz(); ZT.offen = offen; host.$('#mapOl').hidden = true; mapJerBtn(); zeitStand(); zeitWegStand();
    const los = () => { setz(); mapFit(); if (x) fundHin(x.da); mapDraw(); mapInfo(); host.$('#mapScroll').scrollTop = 0; }; if (da) los(); else requestAnimationFrame(() => requestAnimationFrame(los));
  }
  function fundHin(i) { // liegt der Ort nicht im Bild, die Karte dorthin schieben
    if (i < 0 || !mapInMap(BM.places[i])) return; const { w, h, d } = mapSize(), [X, Y] = mapPx(BM.places[i]), x = X * MP.s + MP.tx, y = Y * MP.s + MP.ty, m = 40 * d; if (x > m && y > m && x < w - m && y < h - m) return; MP.tx += w / 2 - x; MP.ty += h / 2 - y; MP.over.fern = true;
  }
  function fundWahl(id, i = -1) { if (id || i >= 0) textHer(); Object.assign(MP.over, { fund: id, fort: i }); MP.sel = -1; if (!id && i < 0 && MP.over.fern) { MP.over.fern = false; mapFit(); } fundHin(i); mapDraw(); mapInfo(); host.$('#mapScroll').scrollTop = 0; }
  function fundeInfo() {
    const e = host.esc, t = I18N.t.bind(I18N), O = MP.over, x = ZT.F.find(y => y.id === O.fund), zeile = y => `<button type="button" class="fuZ" data-fund="${y.id}"><i style="${fundPos(y)}"></i><span><b>${e(y.name)}</b><small>${e([y.wann, y.ort].filter(Boolean).join(' · '))}</small></span></button>`;
    const alle = `<div class="sub"><span class="chip" data-fund="">← ${e(t('alle Funde'))}</span></div>`;
    if (x) { const k = fundBei(x.da).filter(y => y !== x); return alle + window.__zeitStationen.text(x.id) + (x.ort ? `<div class="sub">${e(t('Gefunden in'))} ${x.da >= 0 ? `<span class="chip" data-fort="${x.da}">${e(x.ort)}</span>` : e(x.ort)}</div>` : '') + (k.length ? `<div class="sub"><b>${e(t('Vom selben Ort'))}</b></div>${k.map(zeile).join('')}` : ''); }
    if (O.fort >= 0) return alle + `<h4>${e(O.names[O.fort])}</h4>${fundBei(O.fort).map(zeile).join('')}<div class="sub"><span class="chip" data-fort="${O.fort}">${e(t('Mehr zu diesem Ort'))}</span></div>`;
    return `<h4>${e(t('Funde mit Bild'))} <small class="muted">${ZT.F.length}</small></h4>${ZT.F.map(zeile).join('')}`;
  }
  // Platz für die Bilder: über dem Fundort, sonst so nah wie möglich daneben, ohne dass sie einander verdecken; ein Strich führt zum Ort
  function fundLage(chap, r, w, h, boxes) {
    MP.fl = []; if (!MP.over?.funde) return; const R = 17 * r, frei = (x, y) => x > R && y > R && x < w - R && y < h - R && !MP.fl.some(q => Math.hypot(q.x - x, q.y - y) < 2 * R + 3 * r) && !boxes.some(b => b.z && x + R > b.x && x - R < b.x + b.w && y + R > b.y && y - R < b.y + b.h);
    const paare = chap.flatMap(o => (o.bub || [o.i]).map(i => { const [X, Y] = mapPx(BM.places[i]); return { o: o.bub ? { ...o, i, bub: null } : o, i, X: X * MP.s + MP.tx, Y: Y * MP.s + MP.ty }; })).filter(q => q.X > 0 && q.Y > 0 && q.X < w && q.Y < h && fundBei(q.i).length);
    const gew = q => q.i === MP.over.fort || ZT.F.some(x => x.id === MP.over.fund && x.da === q.i); paare.sort((a, b) => gew(b) - gew(a) || a.Y - b.Y);
    for (const q of paare) { let p = null; for (let n = 0; n < 9 && !p; n++) for (let k = 0; k < 16 && !p; k++) { const a = -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, D = R + (8 + n * 16) * r, x = q.X + Math.cos(a) * D, y = q.Y + Math.sin(a) * D; if (frei(x, y)) p = { x, y }; } if (p) { MP.fl.push({ ...q, ...p, R, an: gew(q) }); } }
    MP.fl.forEach(q => boxes.push({ x: q.x - R, y: q.y - R, w: 2 * R, h: 2 * R }));
  }
  function fundDraw(g, r) {
    if (!MP.over?.funde || !MP.fl?.length) return; if (!ZT.bogen) { ZT.bogen = new Image(); ZT.bogen.onload = mapDrawSoon; ZT.bogen.src = 'vfv-bilder/funde-zeitleiste.jpg'; } const B = ZT.bogen, ok = B.complete && B.naturalWidth;
    g.save(); g.lineCap = 'round'; for (const q of MP.fl) { const a = Math.atan2(q.y - q.Y, q.x - q.X); for (const [lw, f] of [[3.5, 'rgba(255,255,255,.9)'], [1.5, '#222']]) { g.beginPath(); g.moveTo(q.X, q.Y); g.lineTo(q.x - Math.cos(a) * q.R, q.y - Math.sin(a) * q.R); g.lineWidth = lw * r; g.strokeStyle = f; g.stroke(); } }
    for (const q of MP.fl) { const l = fundBei(q.i), x = l.find(y => y.id === MP.over.fund) || l[0], z = ok ? B.naturalWidth / 8 : 0;
      g.beginPath(); g.arc(q.x, q.y, q.R, 0, 7); g.fillStyle = '#fff'; g.fill(); if (ok) { g.save(); g.beginPath(); g.arc(q.x, q.y, q.R - 1.5 * r, 0, 7); g.clip(); g.drawImage(B, x.bild % 8 * z, Math.floor(x.bild / 8) * z, z, z, q.x - q.R, q.y - q.R, 2 * q.R, 2 * q.R); g.restore(); }
      g.beginPath(); g.arc(q.x, q.y, q.R, 0, 7); g.lineWidth = (q.an ? 4 : 1.5) * r; g.strokeStyle = q.an ? '#ffc83d' : '#222'; g.stroke();
      if (l.length > 1) { const X = q.x + q.R * 0.75, Y = q.y - q.R * 0.75; g.beginPath(); g.arc(X, Y, 7.5 * r, 0, 7); g.fillStyle = '#222'; g.fill(); g.lineWidth = 1.5 * r; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = `700 ${10 * r}px -apple-system, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(l.length), X, Y + 0.5 * r); } }
    g.restore();
  }
  // Karten der altorientalischen Texte und der Inschriften: am Fundort die Zahl der Texte, links die Orte, der mit den meisten zuerst
  const texteBei = i => MP.over?.siteTexts?.[i] || [];
  // Lage der Fundorte: Jeder Ort steht mit Namen, bei einem einzigen Text auch mit dem Namen des Fundes. Erst wo kein Platz für den Namen ist, geht ein Ort in den nächsten beschrifteten auf, und die Zahl sagt, wie viele Texte dort stehen
  const ortKurz = i => mapLabel(i).replace(/\s*[(\[;].*$/, '').split(' / ')[0].trim() || mapLabel(i), fundName = i => { const x = texteBei(i)[0]; return x?.kurz || x?.title || ''; };
  const TXF = ['600', 13], FUF = ['500', 11.5], TXS = '-apple-system, system-ui, sans-serif', kuerzen = (g, t, max) => { if (mapTextWidth(g, t) <= max) return t; let n = t.length; while (n > 6 && mapTextWidth(g, t.slice(0, n) + '…') > max) n--; return t.slice(0, n).replace(/[\s,:·–-]+$/, '') + '…'; };
  function texteLage(pts, d) {
    const g = host.$('#mapCv').getContext('2d'), lay = [], boxes = [], hit = (b, ohne = []) => boxes.some(q => !ohne.includes(q) && b.x < q.x + q.w && b.x + b.w > q.x && b.y < q.y + q.h && b.y + b.h > q.y), n = o => texteBei(o.i).length, R = 12 * d, kreis = o => ({ x: o.x - R, y: o.y - R, w: 2 * R, h: 2 * R }); MP.dense = false;
    const fest = o => o.i === MP.over.fort || o.i === MP.sel, naechster = (o, max) => lay.filter(q => !fest(q)).map(q => [Math.hypot(q.x - o.x, q.y - o.y), q]).filter(q => q[0] < max).sort((a, b) => a[0] - b[0])[0]?.[1];
    g.save(); g.font = `${TXF[0]} ${TXF[1] * d}px ${TXS}`;
    for (const o of pts.slice().sort((a, b) => fest(b) - fest(a) || n(b) - n(a) || a.y - b.y)) {
      const t = kuerzen(g, ortKurz(o.i), 170 * d), w = mapTextWidth(g, t) + 4 * d, h = 16 * d, K = kreis(o), nur = n(o) === 1 ? 8 * d : 14 * d, L = [[o.x + nur, o.y - h / 2], [o.x - nur - w, o.y - h / 2], [o.x - w / 2, o.y - nur - h], [o.x - w / 2, o.y + nur]].map(([x, y]) => ({ x, y, w, h }));
      const tb = !hit(K) && L.find(b => !hit(b)); if (tb || fest(o)) { const b = tb || L[0]; boxes.push(K, b); lay.push({ ...o, tb: b, t, K }); continue; }
      const q = naechster(o, 70 * d); if (q) { if (!q.bub && n(q) === 1 && q.tb) { if (q.tb.x >= q.x) q.tb.x += 6 * d; else if (q.tb.x + q.tb.w <= q.x) q.tb.x -= 6 * d; else q.tb.y += (q.tb.y > q.y ? 6 : -6) * d; } (q.bub ||= [q.i]).push(o.i); continue; } // aus dem Punkt wird eine Zahl: der Name rückt etwas ab
      boxes.push(K); lay.push(o);
    }
    g.font = `${FUF[0]} ${FUF[1] * d}px ${TXS}`; // darunter der Name des Fundes, wo noch Platz ist
    for (const o of lay) { if (o.bub || !o.tb || n(o) !== 1) continue; const l = o.tb.x + o.tb.w <= o.x;
      for (const max of [220, 150, 100]) { const t = kuerzen(g, fundName(o.i), max * d); if (!t) break; const w = mapTextWidth(g, t) + 4 * d, b = { x: l ? o.tb.x + o.tb.w - w : o.tb.x, y: o.tb.y + o.tb.h, w, h: 14 * d }; if (hit(b, [o.K, o.tb]) || b.x < 0 && o.x > 0 || b.x + b.w > g.canvas.width && o.x < g.canvas.width) continue; boxes.push(b); o.zb = b; o.z = t; break; } }
    g.restore(); return lay;
  }
  function texteNamen(g, r, chap, txt, F) {
    g.save(); g.textAlign = 'start'; g.textBaseline = 'middle'; for (const o of chap) { if (o.zb && o.zb.x > 0 && o.zb.x + o.zb.w < g.canvas.width) { // am Rand keine halben Zeilen
      g.font = `${FUF[0]} ${FUF[1] * r}px ${F}`; txt(o.z, o.zb.x + 2 * r, o.zb.y + 7 * r, '#1e3a8a', 3.5, 'rgba(255,255,255,.92)'); } }
    g.font = `${TXF[0]} ${TXF[1] * r}px ${F}`; for (const o of chap) if (o.tb) txt(o.t, o.tb.x + 2 * r, o.tb.y + 8 * r, '#000', 4.5, '#fff'); g.restore();
  }
  function zahlDraw(g, r, o, n, an, mehr) {
    if (n === 1 && !mehr) { g.beginPath(); g.arc(o.x, o.y, (an ? 7 : 5) * r, 0, 7); g.fillStyle = an ? '#ffc83d' : '#1d4ed8'; g.fill(); g.lineWidth = 1.6 * r; g.strokeStyle = an ? '#222' : '#fff'; g.stroke(); return; }
    const R = 11 * r; if (mehr) { g.beginPath(); g.arc(o.x, o.y, R + 2.6 * r, 0, 7); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); g.lineWidth = 1.2 * r; g.strokeStyle = '#1d4ed8'; g.stroke(); } // doppelter Rand: mehrere Orte, ein Klick zoomt hinein
    g.beginPath(); g.arc(o.x, o.y, R, 0, 7); g.fillStyle = an ? '#ffc83d' : '#1d4ed8'; g.fill(); g.lineWidth = 1.6 * r; g.strokeStyle = an ? '#222' : '#fff'; g.stroke();
    g.save(); g.font = `700 ${(n > 99 ? 9.5 : 11) * r}px -apple-system, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = an ? '#222' : '#fff'; g.fillText(String(n), o.x, o.y + 0.5 * r); g.restore();
  }
  function texteInfo() {
    const e = host.esc, t = I18N.t.bind(I18N), O = MP.over, zahl = n => n === 1 ? t('1 Text') : t('{} Texte', n), bei = MP.grp || O.list.map(c => c.i), l = bei.filter(i => texteBei(i).length).sort((a, b) => texteBei(b).length - texteBei(a).length || mapLabel(a).localeCompare(mapLabel(b)));
    const alle = `<div class="sub"><span class="chip" data-fund="">← ${e(t('alle Fundorte'))}</span></div>`;
    if (O.fort >= 0) return alle + `<h4>${e(mapLabel(O.fort))}</h4>${O.uns[O.fort] ? `<div class="sub">${e(t('Hauptfundort / unsichere Zuordnung'))}</div>` : ''}${mapOverTexts(O.fort)}<div class="sub"><span class="chip" data-fort="${O.fort}">${e(t('Mehr zu diesem Ort'))}</span></div>`;
    return `${MP.grp ? alle : ''}<h4>${e(O.label)} <small class="muted">${e(zahl(l.reduce((n, i) => n + texteBei(i).length, 0)))} · ${l.length} ${e(t('Orte'))}</small></h4>${l.length > 12 ? `<input id="mapTxF" type="search" placeholder="${e(t('Filtern …'))}" autocomplete="off">` : ''}${l.map(i => `<button type="button" class="fuZ" data-ftext="${i}" data-such="${e(mqFold([mapLabel(i), BM.places[i][0], ...texteBei(i).flatMap(x => [x.sig, x.title])].join(' ')))}"><span class="fuN">${texteBei(i).length}</span><span><b>${e(mapLabel(i))}</b>${O.uns[i] || !mapInMap(BM.places[i]) ? `<small>${e(O.uns[i] ? t('Hauptfundort / unsichere Zuordnung') : t('außerhalb der Karte'))}</small>` : ''}</span></button>`).join('')}`;
  }
  function fundOrt(i) { // beim Ort selbst: seine Funde mit Bild
    if (!ZT.F) { if (!fundOrt.an) { fundOrt.an = 1; zeitLaden().then(() => { if (MP.sel >= 0) mapInfo(); }, () => {}); } return ''; } const l = fundBei(i); if (!l.length) return '';
    return `<div class="sub"><b>${host.esc(I18N.t('Funde mit Bild'))}</b></div>${l.map(x => `<button type="button" class="fuZ" data-fund="${x.id}"><i style="${fundPos(x)}"></i><span><b>${host.esc(x.name)}</b><small>${host.esc(x.wann)}</small></span></button>`).join('')}`;
  }
  const FERN = { '31.63,22.34': 'im Süden Ägyptens', '53.167,30.194': 'im Süden Irans' }; // Fundorte außerhalb der Karte
  function zeitInfo() {
    const s = ZT.list[ZT.k], t = I18N.t.bind(I18N), fo = s.orte.filter(o => o.f).map(o => o.n), W = s.alle, unten = !host.$('#mapWrap').classList.contains('hoch'); // steht die Liste daneben, sind die Wege dort
    if (MP.over.reich && !MP.over.mit) return gebInfo();
    return window.__zeitStationen.text(s.id) + blattInfo(s) + `<div class="sub">${fo.length ? `${host.esc(t('Gefunden in'))} ${host.esc(fo.join(', '))} · ` : ''}${s.i.map((i, n) => i < 0 ? '' : `<span class="chip" data-i="${i}">${host.esc(s.orte[n].n)}</span>`).join(' ')}</div>` +
      (W.length ? `${unten ? `<div class="sub">${host.esc(t('Wege'))}: ${W.map(r => `<span class="chip${MP.route === r ? ' on' : ''}" data-rt="${MP.route === r ? '' : host.esc(r.id)}">🧭 ${host.esc(mapRouteTitle(r))}</span>`).join(' ')}</div>` : ''}${MP.route ? `<div class="rt"><div class="sub"><b>${host.esc(mapRouteTitle(MP.route))}</b> · ${mapRefLinkTxt(MP.route.ref)}</div>${wegListe(MP.route)}${wegQuelle(MP.route)}</div>` : ''}` : '') + gebInfo();
  }
  function zeitWegStand() { // Wege unter dem gewählten Ereignis aufklappen, den gezeichneten hervorheben
    ZT.L?.querySelectorAll('[data-karte]').forEach(x => { const on = x.dataset.karte === (MP.over?.funde ? 'f' : MP.over?.texte ? MP.over.art : MP.over?.blatt ? 'b' + MP.over.blatt.id : MP.over?.reich && !MP.over.mit ? 'g' + MP.over.reich.id : ''); x.classList.toggle('on', on); if (on) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
    ZT.L?.querySelectorAll('.mzWege').forEach(d => { const an = !!MP.over?.zeit && +d.dataset.von === ZT.k; d.hidden = !an; d.previousElementSibling.setAttribute('aria-expanded', String(an)); if (an) d.querySelectorAll('[data-weg]').forEach(x => { const on = x.dataset.weg === MP.route?.id; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); });
  }
  function zeitStand() { // Leiste passend zum Zustand der Karte
    const on = !!MP.over?.zeit, b = host.$('#mapZeit'); if (!b) return; zeitForm(); if (!on) { zeitLauf(false); ZT.L?.querySelectorAll('.mzListe .on').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-current'); }); ZT.L?.querySelectorAll('.mzWege').forEach(x => { x.hidden = true; }); return; }
    const k = ZT.list.findIndex(s => `${s.wann} · ${s.name}` === MP.over.label); if (k >= 0) ZT.k = k; const s = ZT.list[ZT.k];
    const R = !MP.over.mit && MP.over.reich; b.querySelector('.mzOben b').innerHTML = `<span>${host.esc(R ? gebSpr(R.wann) : s.wann)}</span> ${host.esc(R ? gebSpr(R.name) : s.name)}`; const r = b.querySelector('.mzUnten input'); r.value = zeitPos(); r.setAttribute('aria-valuetext', MP.over.label);
    b.querySelector('[data-z="-1"]').disabled = zeitNach(-1) == null; b.querySelector('[data-z="1"]').disabled = zeitNach(1) == null;
    ZT.L.querySelectorAll('.mzListe .on').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-current'); }); const l = ZT.L.querySelector(`[data-k="${ZT.k}"]`); l.classList.add('on'); l.setAttribute('aria-current', 'true');
    const q = l.parentElement.getBoundingClientRect(), y = l.getBoundingClientRect(); if (y.top < q.top + 30 || y.bottom > q.bottom - 30) zeitRoll();
  }
  function zeitLauf(on) { clearInterval(ZT.run); ZT.run = 0; if (on) ZT.run = setInterval(() => { const k = zeitNach(1); if (k == null || !MP.over?.zeit) zeitLauf(false); else if (MP.sel < 0) zeitGo(k, true); }, 4000); const b = host.$('#mapZeit [data-z="lauf"]'); if (b) { b.textContent = on ? '⏸' : '▶'; b.title = I18N.t(on ? 'Anhalten' : 'Abspielen'); b.setAttribute('aria-label', b.title); } }
  function zeitAus() { cancelAnimationFrame(ZT.raf); if (!MP.over?.zeit) { zeitLauf(false); return; } MP.over = null; MP.vsel = null; MP.route = null; zeitStand(); }
  // Weg aus der Suche: bei seinem Ereignis in der Zeitliste zeigen
  async function mapWegGo(id) { try { await zeitLaden(); } catch { /* ohne Zeitleiste */ } const s = ZT.list?.find(x => x.alle.some(r => r.id === id)); if (s) zeitAn(s.id, null, id); else mapWeg(id); }
  async function zeitAn(id, blatt, weg, reich) {
    if (!BM) return; try { await zeitLaden(); } catch { return; } if (id && ZT.F.some(x => x.id === id)) { fundeZeigen(id); return; } const c = window.__zeitStationen.hier();
    id ||= c && window.__zeitStationen.zu(c.book, c.ch); const k = ZT.list.findIndex(s => s.id === id), offen = !host.$('#mapPanel').hidden;
    if (offen) mapPush(); else { mapHistClear(); mapOpen(); } host.$('#mapOl').hidden = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { if (reich) { reichZeigen(reich); return; } zeitGo(k >= 0 ? k : Math.max(0, ZT.k), offen, weg); if (blatt && blattAn()?.id !== blatt) blattZeigen(blatt); }));
  }
  window.__mapZeit = BM ? zeitAn : null;
  function mapOpen() {
    if (!BM) return; ZT.offen = false; zeitAus(); zeitForm(); host.$('#topicPanel').hidden = true; host.$('#outlinePanel').hidden = true; host.$('#mapPanel').hidden = false; host.$('#mapOl').hidden = true; mapLay(); mapElevLoad();
    if (!MP.img) { MP.img = new Image(); MP.img.onload = () => { MP.ok = true; mapFit(); mapDraw(); }; MP.img.src = 'map/relief.jpg'; }
    MP.cur = mapChapPlaces(); MP.sel = -1; MP.grp = null; MP.vsel = null; requestAnimationFrame(() => { mapFit(); mapDraw(); mapInfo(); });
  }
  if (BM) {
    if (!BB) host.$('#mapBordL').hidden = true;
    try { host.$('#mapBord').checked = localStorage.getItem('mapBord') === '1'; } catch { /* egal */ }
    host.$('#mapBtn').onclick = () => { if (!host.$('#mapPanel').hidden) { host.$('#mapPanel').hidden = true; return; } mapHistClear(); MP.jer = false; mapJerBtn(); mapOpen(); };
    host.$('#mapBack')?.addEventListener('click', mapBack); mapBackBtn();
    host.$('#mapZeitB').onclick = zeitKnopf; host.$('#mapListe').onclick = zeitKnopf;
    host.$('#mapClose').onclick = () => { host.$('#mapPanel').hidden = true; };
    host.$('#mapAll').onchange = () => { mapDraw(); mapInfo(); };
    const perPaint = () => host.$$('#mapPer button, #mapEb button[data-p]').forEach(b => { b.setAttribute('aria-pressed', String(MPER.has(b.dataset.p))); b.classList.toggle('on', MPER.has(b.dataset.p)); b.style.setProperty('--pc', MPCOL[b.dataset.p]); });
    perPaint();
    for (const box of ['#mapPer', '#mapEb']) host.$(box).addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (!b) return; const k = b.dataset.p; if (MPER.has(k)) { if (MPER.size > 1) MPER.delete(k); } else MPER.add(k); perPaint(); try { localStorage.setItem('mapPer', JSON.stringify([...MPER])); } catch { /* egal */ } mapDraw(); mapInfo(); }); // die Epochen filtern auch die Orte des Kapitels; „alle Orte“ bleibt ein eigener Schalter
    try { host.$('#mapRegen').checked = localStorage.getItem('mapRegen') === '1'; } catch { /* egal */ } host.$('#mapRegen').onchange = e => { try { localStorage.setItem('mapRegen', e.target.checked ? '1' : '0'); } catch { /* egal */ } mapDraw(); };
    host.$('#mapGebW').onchange = e => gebSetz(e.target.value);
    ['mapTowns', 'mapRoads', 'mapGeb'].forEach(id => { const el = host.$('#' + id); try { el.checked = localStorage.getItem(id) !== '0'; } catch { el.checked = true; } el.onchange = () => { try { localStorage.setItem(id, el.checked ? '1' : '0'); } catch { /* egal */ } mapDraw(); }; });
    host.$('#mapBord').onchange = () => { try { localStorage.setItem('mapBord', host.$('#mapBord').checked ? '1' : '0'); } catch { /* egal */ } mapDraw(); };
    document.addEventListener('mousedown', e => { const p = host.$('#mapPanel'); if (p.hidden || p.classList.contains('docked') || !e.target.closest || e.target.closest('#mapPanel, #mapBtn, #suggest, #audioBar, #ctxMenu, #lkHover, #tip, #undoBar, dialog')) return; p.hidden = true; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !host.$('#mapPanel').hidden && !document.querySelector('dialog[open]')) { if (MP.rul) { mapRulToggle(false); e.stopPropagation(); return; } if (!host.$('#mapOpts').hidden && !oben()) { ebenen(false); e.stopPropagation(); return; } if (host.$('#mapPanel').classList.contains('mapFull')) { if (host.$('#mapQList').hidden) mapFull(false); else host.$('#mapQList').hidden = true; e.preventDefault(); e.stopImmediatePropagation(); return; } host.$('#mapPanel').hidden = true; e.stopPropagation(); } }, true);
    window.addEventListener('resize', () => { if (!host.$('#mapPanel').hidden) mapDrawSoon(); });
    const cv = host.$('#mapCv'), mc = (e) => { const b = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; return [(e.clientX - b.left) * d, (e.clientY - b.top) * d]; };
    // Mausrad zoomt; Zwei-Finger-Wischen auf dem Trackpad verschiebt, Pinch (Strg) bzw. Cmd/Alt + Rad zoomt. Maus oder Trackpad entscheidet das erste Ereignis einer Geste:
    // ein Mausrad liefert ganze Rasten (wheelDelta ein Vielfaches von 120 bzw. |deltaY| ≥ 50) ohne seitlichen Anteil
    const wl = { t: 0, mouse: false };
    cv.addEventListener('wheel', e => { e.preventDefault(); const [mx, my] = mc(e);
      if (e.timeStamp - wl.t > 250) wl.mouse = e.deltaMode === 0 && !e.deltaX && ((!!e.wheelDeltaY && Math.abs(e.wheelDeltaY) >= 120 && e.wheelDeltaY % 120 === 0) || (Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 50)); wl.t = e.timeStamp;
      if (!(e.ctrlKey || e.metaKey || e.altKey || e.deltaMode === 1 || wl.mouse)) { const d = window.devicePixelRatio || 1; MP.tx -= e.deltaX * d; MP.ty -= e.deltaY * d; mapClamp(); mapDrawSoon(); return; }
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1); mapZoom(Math.exp(-Math.max(-300, Math.min(300, dy)) * (e.ctrlKey ? 0.012 : wl.mouse ? 0.0035 : 0.0055)), mx, my); }, { passive: false });
    host.$('#mapZin').onclick = () => { const { w, h } = mapSize(); mapZoom(1.8, w / 2, h / 2); };
    host.$('#mapZout').onclick = () => { const { w, h } = mapSize(); mapZoom(1 / 1.8, w / 2, h / 2); };
    host.$('#mapRulB').onclick = () => mapRulToggle();
    const oben = () => !host.$('#mapOben').hidden, ebenen = on => { const o = host.$('#mapOpts'); if (oben() || o.hidden === !on) return; o.hidden = !on; host.$('#mapEbB').classList.toggle('on', on); host.$('#mapEbB').setAttribute('aria-expanded', String(on)); mapDraw(); };
    // Ist die Karte breit genug, ist oben Platz: Ebenen und „Zeit & Karten“ stehen dort offen nebeneinander, die Karte bleibt frei
    const ebOben = () => { const R = document.documentElement, an = host.$('#mapPanel').classList.contains('mapWide') && !R.classList.contains('handy'), z = host.$('#mapOben'), o = host.$('#mapOpts'); if (an === oben()) return; ebenen(false);
      if (an) z.append(o); else host.$('#mapZeit').after(o); z.hidden = !an; o.hidden = !an; host.$('#mapEb').hidden = an; if (!host.$('#mapPanel').hidden) mapDrawSoon(); };
    new MutationObserver(ebOben).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tab', 'class'] }); addEventListener('resize', ebOben); LAY.oben = ebOben; ebOben();
    host.$('#mapEbB').onclick = () => ebenen(host.$('#mapOpts').hidden); host.$('#mapCv').addEventListener('mousedown', () => ebenen(false));
    host.$('#mapFold').onclick = () => { const off = !host.$('#mapPanel').classList.contains('mapOff'); if (document.documentElement.classList.contains('handy')) { LAY.hat = off ? layWas() : ''; if (off || !layWas()) { LAY.hzu = off; try { localStorage.setItem('mapFoldH', off ? '1' : '0'); } catch { /* egal */ } } else LAY.hat = '-'; mapLay(); mapDraw(); return; } if (!off) textHer(); LAY.fold = off; LAY.at = off ? MP.sel : -1; try { localStorage.setItem('mapFold', off ? '1' : '0'); } catch { /* egal */ } mapLay(); mapDraw(); };
    host.$('#mapFull').onclick = () => mapFull(!host.$('#mapPanel').classList.contains('mapFull'));
    host.$('#mapInfo').addEventListener('click', e => { if (e.target.closest('a[data-ref], .olr[data-ref], .evall, .plsearch, .mapText[data-text]') && !host.BG(e)) mapFull(false); }); // Stelle öffnen: der Text soll zu sehen sein
    new MutationObserver(() => { if (host.$('#mapPanel').hidden) { mapFull(false); zeitLauf(false); } }).observe(host.$('#mapPanel'), { attributes: true, attributeFilter: ['hidden'] });
    host.$('#mapJerB').onclick = mapJerGo;
    { const jb = host.$('#mapJer'), set = () => jb.classList.toggle('min', !!JER.opt.min); set(); jb.querySelector('b').onclick = () => { JER.opt.min = JER.opt.min ? 0 : 1; try { localStorage.setItem('jerOpt', JSON.stringify(JER.opt)); } catch { /* egal */ } set(); mapDraw(); }; } // Kasten der Jerusalem-Ebenen einklappbar
    { const sv = () => { try { localStorage.setItem('jerOpt', JSON.stringify(JER.opt)); } catch { /* egal */ } }, bind = (id, k) => { const el = host.$(id); el.checked = !!JER.opt[k]; el.onchange = () => { JER.opt[k] = el.checked ? 1 : 0; sv(); mapDraw(); }; };
      bind('#jerWil', 'wil'); bind('#jerOsm', 'osm'); bind('#jerRel', 'rel'); bind('#jerLab', 'lab'); host.$('#jerOp').value = JER.opt.op; host.$('#jerOp').oninput = () => { JER.opt.op = +host.$('#jerOp').value; sv(); mapDraw(); }; }
    document.addEventListener('safran:zeitda', () => { if (!host.$('#mapPanel').hidden && MP.sel < 0) mapInfo(); });
    if (BM.nOrig && BM.nOrig < BM.books.length) host.$('#mapCredit').textContent += ' · Orte bei Josephus und in den Makkabäerbüchern: ToposText (topostext.org, ODC-BY)';
    if (BM.alma && BM.alma.size) host.$('#mapCredit').textContent += ' · Orte in der rabbinischen Literatur: ALMA (Ido Wachtel, Hebrew University GIS)';
    host.$('#mapCredit').textContent += ' · Jerusalem: Ordnance Survey of Jerusalem (Wilson 1865, gemeinfrei, Wikimedia Commons) · heutige Stadt: © OpenStreetMap-Mitwirkende (ODbL)';
    host.$('#mapCredit').textContent += ' · ' + I18N.t('Bäche und Wadis, heutige Orte: © OpenStreetMap-Mitwirkende (ODbL), Natural Earth · Römische Straßen: Itiner-e (de Soto, Pažout, Brughmans u. a. 2025, CC BY 4.0, itiner-e.org)');
    // Vorschau der Verse beim Überfahren: Verslinks in der Info und Orte auf der Karte
    host.$('#mapInfo').addEventListener('mouseover', e => { const a = e.target.closest('a[data-ref], .olr[data-ref]'); if (!a || !host.hovApi || a.dataset.ref === host.hovApi.current()) return; host.hovApi.start(a, a.dataset.ref, false, false); });
    host.$('#mapInfo').addEventListener('mouseout', e => { if (host.hovApi && e.target.closest('a[data-ref], .olr[data-ref]')) host.hovApi.hide(); });
    host.$('#mapPanel').addEventListener('mouseleave', () => { if (host.hovApi) host.hovApi.hide(); });
    // Größe: Breite am linken Rand, Höhe der Karte an der Trennleiste (wird gemerkt)
    { const P = host.$('#mapPanel'), W = host.$('#mapWrap'); let mw = 0, mh = 0; try { mw = +localStorage.getItem('mapW') || 0; mh = +localStorage.getItem('mapH2') || 0; } catch { /* egal */ }
      const setW = w => { if (!w) { P.style.width = ''; return; } P.style.width = Math.max(360, Math.min(window.innerWidth - 120, w)) + 'px'; };
      const setH = h => { if (!h) { W.style.flex = ''; return; } W.style.flex = `0 0 ${Math.max(140, Math.min(P.clientHeight - 160, h))}px`; };
      const setS = w => { if (w) P.style.setProperty('--map-side', Math.max(200, Math.min(P.clientWidth * 0.6 || 600, w)) + 'px'); else P.style.removeProperty('--map-side'); }; // Breite der Textspalte neben der Karte
      let ms = 0; try { ms = +localStorage.getItem('mapSide') || 0; } catch { /* egal */ }
      setW(mw); setH(mh); if (ms) P.style.setProperty('--map-side', Math.max(200, ms) + 'px');
      const wide = () => P.classList.contains('mapWide');
      const drag = (el, move, done) => el.addEventListener('mousedown', ev => { ev.preventDefault(); const rt = document.documentElement; rt.classList.add('cmt-dragging'); const mv = e2 => move(e2), up = () => { rt.classList.remove('cmt-dragging'); document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); done(); }; document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); });
      drag(host.$('#mapResize'), e2 => { const r = P.getBoundingClientRect(); setW(r.right - e2.clientX); mapDrawSoon(); }, () => { try { localStorage.setItem('mapW', String(parseInt(P.style.width) || 0)); } catch { /* egal */ } });
      drag(host.$('#mapSplit'), e2 => { if (wide()) setS(document.documentElement.dir === 'rtl' ? e2.clientX - P.getBoundingClientRect().left : P.getBoundingClientRect().right - e2.clientX); else setH(e2.clientY - W.getBoundingClientRect().top); mapDrawSoon(); }, () => { try { if (wide()) { localStorage.setItem('mapSide', String(parseInt(P.style.getPropertyValue('--map-side')) || 0)); return; } localStorage.setItem('mapH2', String(parseInt(W.style.flex.split(' ')[2]) || 0)); } catch { /* egal */ } });
      host.$('#mapResize').addEventListener('dblclick', () => { setW(0); try { localStorage.removeItem('mapW'); } catch { /* egal */ } mapDraw(); });
      host.$('#mapSplit').addEventListener('dblclick', () => { const k = wide() ? (setS(0), 'mapSide') : (setH(0), 'mapH2'); try { localStorage.removeItem(k); } catch { /* egal */ } mapDraw(); });
      if (window.ResizeObserver) { new ResizeObserver(() => { if (P.hidden) return; requestAnimationFrame(() => { zeitForm(); if (!P.hidden && mapFitted()) mapFit(); mapDrawSoon(); }); }).observe(W); new ResizeObserver(() => requestAnimationFrame(mapLay)).observe(P); } }
    host.$('#mapRuler').addEventListener('mousemove', e => { const c = e.target.closest && e.target.closest('#mapRulProf'), R = MP.rul; if (!c || !R || !R.prof || !R.profX) return; const bx = c.getBoundingClientRect(), x = e.clientX - bx.left, tot = R.prof[R.prof.length - 1].km || 1, km = Math.max(0, Math.min(tot, (x - 34) / (bx.width - 38) * tot)); let k = R.prof.findIndex(p => p.km >= km); if (k < 0) k = R.prof.length - 1; mapProfDraw(k); mapDraw(); });
    host.$('#mapRuler').addEventListener('mouseleave', () => { const R = MP.rul; if (R && R.hov) { R.hov = null; mapProfDraw(null); mapDraw(); } });
    host.$('#mapRuler').addEventListener('click', e => { const x = e.target.dataset && e.target.dataset.x; if (x === 'undo' && MP.rul) MP.rul.pts.pop(); else if (x === 'clr' && MP.rul) MP.rul.pts = []; else return; MP.rul.cur = null; mapRulInfo(); mapDraw(); });
    cv.addEventListener('mousedown', e => { if (!(MP.rul && MP.rul.on)) cv.style.cursor = ''; host.$('#mapHint').style.display = 'none'; MP.drag = { x: e.clientX, y: e.clientY, tx: MP.tx, ty: MP.ty, moved: false }; cv.classList.add('drag'); });
    window.addEventListener('mousemove', e => { if (!MP.drag) return; const d = window.devicePixelRatio || 1; if (Math.abs(e.clientX - MP.drag.x) + Math.abs(e.clientY - MP.drag.y) > 3) MP.drag.moved = true; MP.tx = MP.drag.tx + (e.clientX - MP.drag.x) * d; MP.ty = MP.drag.ty + (e.clientY - MP.drag.y) * d; mapClamp(); mapDrawSoon(); });
    window.addEventListener('mouseup', e => { if (!MP.drag) return; const mv = MP.drag.moved; MP.drag = null; cv.classList.remove('drag'); if (!mv && e.target === cv) { if (MP.rul && MP.rul.on) { const i = mapPick(e), [mx, my] = mc(e); let pt; if (i >= 0) { const [x, y] = mapPx(BM.places[i]); pt = [...mapLL(x, y), BM.places[i][0]]; } else pt = [...mapLL((mx - MP.tx) / MP.s, (my - MP.ty) / MP.s), null]; MP.rul.pts.push(pt); mapRulInfo(); mapDraw(); } else { const o = mapPickO(e, true)[0]; if (o && o.bub) mapBubble(o); else { if (!o) MP.grp = null; const z = o && zeitVon(o.i); if (z != null) zeitGo(z, true); else mapSelect(o ? o.i : -1, false); if (!o) hinweis(e); } } } });
    // Hinweis am Mauszeiger (Name, hebräisch, Typ, Zahl der Stellen); der Ort bekommt einen Ring, sein Chip in der Liste wird hervorgehoben
    const hovSet = i => { if (i === MP.hov) return; MP.hov = i; host.$$('#mapInfo .chip.hov').forEach(c => c.classList.remove('hov')); if (i >= 0) { const c = host.$(`#mapInfo .chip[data-i="${i}"]`); if (c) c.classList.add('hov'); } mapDrawSoon(); };
    const hinweis = e => { if (MP.drag) return;
      if (MP.rul && MP.rul.on && MP.rul.pts.length) { MP.rul.cur = mc(e); mapDrawSoon(); } const l = mapPickO(e), h = host.$('#mapHint'), t = I18N.t.bind(I18N), H = l.length || MP.rul?.on ? [] : linPick(...mc(e)); linHov(H);
      if (!(MP.rul && MP.rul.on)) cv.style.cursor = l.length ? 'pointer' : H.length ? 'help' : '';
      hovSet(l.length && !l[0].bub ? l[0].i : -1);
      const R = l.length || H.length || MP.rul?.on ? null : gebBei(...mc(e)); if (R !== (MP.ghov || null)) { MP.ghov = R; mapDrawSoon(); }
      if (!l.length && !H.length && !R) { h.style.display = 'none'; return; }
      if (H.length) h.textContent = linText(H); else h.innerHTML = R ? gebHinweis(R) : l.slice(0, 4).map(o => o.bub ? `<b>${o.bub.length} ${host.esc(t('Orte'))}</b><span>${host.esc(o.bub.slice(0, 6).map(i => BM.places[i][0]).join(', ') + (o.bub.length > 6 ? ' …' : ''))}</span>` : ortHinweis(o.i)).join('<hr>');
      h.style.display = 'block'; const wb = host.$('#mapWrap').getBoundingClientRect(); let x = e.clientX - wb.left + 14, y = e.clientY - wb.top + 16; if (x + h.offsetWidth > wb.width - 4) x = Math.max(4, e.clientX - wb.left - h.offsetWidth - 10); if (y + h.offsetHeight > wb.height - 4) y = Math.max(4, e.clientY - wb.top - h.offsetHeight - 10); h.style.left = x + 'px'; h.style.top = y + 'px'; };
    cv.addEventListener('mousemove', hinweis);
    cv.addEventListener('mousedown', () => { host.$('#mapHint').style.display = 'none'; linHov([]); }); // am Handy gibt es kein mousemove: Antippen einer Strecke zeigt den Hinweis
    cv.addEventListener('mouseleave', () => { host.$('#mapHint').style.display = 'none'; hovSet(-1); linHov([]); if (MP.ghov) { MP.ghov = null; mapDrawSoon(); } });
    host.$('#mapInfo').addEventListener('mouseover', e => { const c = e.target.closest('.chip[data-i]'), rl = e.target.closest('[data-rl]'); if (c && +c.dataset.i >= 0 && +c.dataset.i !== MP.hov) { MP.hov = +c.dataset.i; mapDrawSoon(); } if (rl && MP.rhov !== +rl.dataset.rl) { MP.rhov = +rl.dataset.rl; mapDrawSoon(); } const li = e.target.closest('.blatt ol > li'), B = li && blattAn(); if (B?.w) { const n = [...li.parentElement.children].indexOf(li), x = B.w.find(l => blattGruppe(B, l) === n); if (x && MP.whov !== x.c) { MP.whov = x.c; mapDrawSoon(); } } });
    host.$('#mapInfo').addEventListener('mouseout', e => { if (e.target.closest('.chip[data-i]') && MP.hov >= 0) { MP.hov = -1; mapDrawSoon(); } if (e.target.closest('[data-rl]') && MP.rhov != null) { MP.rhov = null; mapDrawSoon(); } if (MP.whov != null) { MP.whov = null; mapDrawSoon(); } });
    host.$('#mapInfo').addEventListener('input', e => { if (e.target.id !== 'mapFlt') return; const q = e.target.value.trim().toLowerCase(); host.$$('#mapInfo .chips .chip').forEach(c => { c.hidden = !!q && !(c.dataset.k || '').includes(q); }); });
    // Karte und Text: Klick auf einen Vers (bei angehefteter Karte) hebt dessen Orte hervor; Rechtsklick → „Orte dieses Verses auf der Karte“
    host.$('#rOut').addEventListener('click', e => { if (host.$('#mapPanel').hidden || MP.over) return; const rw = e.target.closest('.row[data-l]'); if (!rw || (window.getSelection() + '').trim()) return; const v = +String(rw.dataset.l).split(':').pop(); if (v) mapVerseSet(v); });
    cv.addEventListener('dblclick', e => { const [mx, my] = mc(e); mapZoom(2, mx, my); });
    host.$('#mapInfo').addEventListener('input', e => { if (e.target.id !== 'mapTxF') return; const q = mqFold(e.target.value).trim(); host.$$('#mapInfo [data-ftext]').forEach(b => { b.hidden = !!q && !b.dataset.such.includes(q); }); });
    host.$('#mapInfo').addEventListener('click', e => {
      const gw = e.target.closest('[data-gebw]'); if (gw) { gebSetz(gw.dataset.gebw); return; }
      const me = e.target.closest('[data-mehr]'); if (me) { blattMehrAuf(me.dataset.mehr); return; }
      const ba = e.target.closest('[data-blauf]'); if (ba) { zeitAn(window.KARTEN_BLAETTER.find(b => b.id === ba.dataset.blauf).st[0], ba.dataset.blauf); return; }
      const bl = e.target.closest('[data-blatt]'); if (bl) { blattZeigen(bl.dataset.blatt); return; }
      const gb = e.target.closest('[data-geb]'); if (gb) { if (gb.dataset.geb === 'ganz') gebGanz(); else if (!MP.over?.zeit) gebSetz(null); else if (MP.over.reich) zeitGo(ZT.k, true, null, true); else { host.$('#mapGeb').click(); mapInfo(); } return; }
      const wr = e.target.closest('[data-wer]'); if (wr) { mapFull(false); window.__zeitStationen.wer(wr.dataset.wer, wr.dataset.wo); return; }
      const fd = e.target.closest('[data-fund]'); if (fd) { if (MP.over?.texte) { MP.grp = null; fundWahl(''); return; } if (MP.over?.funde && MP.sel < 0) { const x = ZT.F.find(y => y.id === fd.dataset.fund); fundWahl(x?.id || '', x?.da ?? -1); } else fundeZeigen(fd.dataset.fund); return; } const tz = e.target.closest('[data-ftext]'); if (tz) { MP.grp = null; fundWahl('', +tz.dataset.ftext); return; } const ft = e.target.closest('[data-fort]'); if (ft) { mapPush(); mapSelect(+ft.dataset.fort, false, true); return; }
      const ax = e.target.closest('a.anExt'); if (ax) { e.preventDefault(); window.api?.openExternal?.(ax.dataset.url); return; }
      const zt = e.target.closest('[data-zeit]'); if (zt) { window.__zeitleiste(zt.dataset.zeit); return; }
      const pa = e.target.closest('[data-pa]'); if (pa) { MP.pacts?.[+pa.dataset.pa]?.run(); return; }
      const rt = e.target.closest('[data-rt]'); if (rt) { if (rt.dataset.rt && MP.over?.weg) mapWeg(rt.dataset.rt); else mapRouteSet(rt.dataset.rt); return; }
      const rl = e.target.closest('[data-rl]'); if (rl && MP.route) { const ln = MP.route.lines[+rl.dataset.rl]; mapElevLoad(); MP.rul = { on: true, pts: ln.map(c => [c[0], c[1], null]), cur: null, fromRoute: true }; host.$('#mapRulB').classList.add('on'); host.$('#mapCv').style.cursor = 'crosshair'; mapRulInfo(); mapDraw(); return; }
      const xr = e.target.closest('.mapText[data-xref]'); if (xr) { window.Xref?.show(xr.dataset.xref); return; }
      const tx = e.target.closest('.mapText[data-text]'); if (tx && MP.over && MP.over.onText) { MP.over.onText(tx.dataset.text); return; }
      if (e.target.closest('.pnadd') && MP.sel >= 0) { const p = BM.places[MP.sel]; host.openNoteDlg({ id: host.newId('free'), kind: 'free', title: p[0], place: p[0], note: '', order: host.topOrder() }, {}); return; }
      const pn = e.target.closest('.pnote'); if (pn) { const n = host.notesAll.find(x => x.id === pn.dataset.id); if (n) host.openNoteDlg(n, { canDelete: true }); return; }
      const mo = e.target.closest('a.more'); if (mo) { const rw = mo.closest('.vs'), [q, b] = (rw.dataset.w || '').split('|'), P = MP.refs && MP.refs.get(q), C = P && P.get(mapCorp(+b)), l = C && C.get(+b); if (l) rw.querySelector('.ls').innerHTML = mapRowLinks(+b, l, 1e9); return; }
      const so = e.target.closest('[data-sort]'); if (so) { MP.sort = so.dataset.sort; try { localStorage.setItem('mapSort', MP.sort); } catch { /* egal */ } mapInfo(); return; }
      const c = e.target.closest('.chip'); if (c) { if (+c.dataset.i === -3) { MP.grp = null; mapInfo(); return; } if (+c.dataset.i === -4) { mapVerseSet(0); return; } if (+c.dataset.i === -2) { MP.over = null; MP.cur = mapChapPlaces(); MP.sel = -1; mapFit(); mapDraw(); mapInfo(); return; } mapSelect(+c.dataset.i, +c.dataset.i >= 0); return; }
      const evall = e.target.closest('.evall'); if (evall) { host.jumpTo(evall.dataset.refs, host.BG(e)); return; }
      const orow = e.target.closest('.olr'); if (orow) { host.jumpTo(orow.dataset.ref, host.BG(e)); return; }
      const al = e.target.closest('.alt'); if (al && MP.sel >= 0) { const k = +al.dataset.a, a = (BM.places[MP.sel][6] || [])[k]; if (a) { MP.alt = k; const [x, y] = mapXY(a[1], a[2]), { w, h } = mapSize(); MP.tx = w / 2 - x * MP.s; MP.ty = h / 2 - y * MP.s; mapDraw(); mapInfo(); } return; }
      const a = e.target.closest('a[data-ref]'); if (a) host.jumpTo(a.dataset.ref, host.BG(e));
    });
  }

    return {
      get BM() { return BM; },
      get mapDraw() { return mapDraw; },
      get mapInfo() { return mapInfo; },
      get mapName() { return mapName; },
      get mapOpen() { return mapOpen; },
      get mapOpenList() { return mapOpenList; },
      get mapRefresh() { return mapRefresh; },
      get mapSelect() { return mapSelect; },
      get mapRouteSet() { return mapRouteSet; }, mapWeg,
      get mapVerseN() { return mapVerseN; },
      get mapVerseSet() { return mapVerseSet; },
      get mapVerseShow() { return mapVerseShow; },
      get MP() { return MP; },
      get mapFull() { return mapFull; }, get mapVoll() { return mapVoll; }, get mapMerken() { return mapMerken; }, get mapWieder() { return mapWieder; }, zeitListe, zeitId: () => MP.over?.zeit && ZT.list?.[ZT.k]?.id || null,
    };
  }
  return { create };
})();
