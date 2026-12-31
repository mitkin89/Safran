// Andere Schreibungen fürs Wörterbuch („Rashi“ → Raschi, „Hezekiah“ → Chiskija, „Jacob Klatzkin“ → Klatzkin, Jakob).
// fold() bringt deutsche, englische und umschriebene Namen auf eine gemeinsame Lautform; suggest() sucht damit in dict-namen.js.
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.DictSchreibung = make(); })(typeof self !== 'undefined' ? self : this, () => {
  'use strict';
  const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  // Vornamen und Namensteile, bei denen die Sprachen mehr als die Schreibung unterscheidet; links die gemeinsame Form
  const SAME = {}; for (const l of ['moses mose mosche moshe moische', 'jehuda juda judah yehuda yehudah', 'isak isaak isaac jizchak yitzhak yitzchak itzhak', 'salomo salomon solomon schelomo shlomo schlomo', 'jakob jacob jaakob yaakov yaacov jaakow', 'samuel schmuel shmuel', 'simson samson schimschon shimshon', 'josua joshua joschua jehoschua yehoshua', 'elieser eliezer', 'eleasar eleazar elazar elasar', 'jesaja isaiah jeschaja yeshayahu', 'jeremia jeremiah jirmeja jirmejahu yirmiyahu', 'ezechiel ezekiel jecheskel hesekiel yehezkel yechezkel', 'elia elijah elijahu eliyahu', 'zebi zwi zevi zvi tzvi', 'pinchas phinehas pinehas pinhas', 'chiskija hiskia hezekiah hizkiyahu', 'simon simeon schimon shimon', 'jochanan johanan yochanan yohanan', 'eva eve chawa', 'abraham avraham', 'benjamin binyamin', 'josef joseph yosef yossef', 'chajim chaim hayyim haim chayyim', 'nehemia nehemiah nechemja', 'secharja sacharja zechariah zecharja', 'aron aaron ahron aharon', 'akiba akiva akiwa aqiba', 'gamliel gamaliel', 'tarphon tarfon', 'ben bar b ibn', 'rabbi']) { const w = l.split(' '); for (const x of w) SAME[x] = w[0]; }
  const LEER = new Set(['rabbi', 'rab', 'rabban', 'rav', 'rabbenu', 'r', 'reb', 'der', 'die', 'das', 'the', 'of', 'von', 'aus', 'le', 'la', 'king', 'konig', 'and', 'und', 'mar']);
  const laut = w => w.replace(/tsch|tch/g, 'C').replace(/sch|sh/g, 'S').replace(/ch|kh/g, 'h').replace(/ph/g, 'f').replace(/th/g, 't').replace(/tz|ts/g, 'z').replace(/ck|q|c/g, 'k').replace(/x/g, 'ks').replace(/w|b(?=[aeiou])/g, 'v').replace(/[yj]/g, 'i').replace(/ae/g, 'e').replace(/oe/g, 'o').replace(/ue|ou/g, 'u').replace(/dt/g, 't').replace(/(.)\1+/g, '$1').replace(/(?<=[aeiou])h$/, '').replace(/ie/g, 'i').replace(/(?<=[aeiou])s(?=[aeiou])/g, 'z');
  const he = s => /[א-ת]/.test(s);
  // Hebräisch: ohne Vokale und Zeichen, ohne die Lesemütter im Wortinneren (עקיבה = עקבא)
  const heFold = s => s.normalize('NFD').replace(/־/g, ' ').replace(/[^א-ת ]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]).split(/\s+/).filter(w => w && !/^(רבי|רב|רבנ|ר)$/.test(w)).map(w => /^(בר|ברבי)$/.test(w) ? 'בנ' : w.length > 2 ? w[0] + w.slice(1, -1).replace(/[וי]/g, '') + w.slice(-1).replace('ה', 'א') : w).join(' ');
  function fold(s) {
    s = String(s || ''); if (he(s)) return heFold(s);
    const c = s.replace(/\([^)]*\)/g, ' ').split(','); if (c.length === 2 && c[1].trim() && !/^\s*(der|die|das)\b/i.test(c[1])) s = c[1] + ' ' + c[0]; // „Klatzkin, Jakob“ = „Jakob Klatzkin“
    return s.replace(/\([^)]*\)/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').toLowerCase().replace(/['’ʿʾ`·.]/g, '').split(/[^a-z]+/).filter(w => w && !LEER.has(w)).map(w => laut(SAME[w] || w)).join(' ');
  }
  // Tippfehler: Abstand höchstens max (Buchstabe zu viel, zu wenig, falsch, vertauscht)
  function near(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1; let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const r = [i]; let m = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); r.push(v); if (v < m) m = v; } if (m > max) return max + 1; p2 = p; p = r; }
    return p[b.length];
  }
  let ix = null;
  // Daten: je Zeile „Stichwort“ oder „andere Schreibung=Stichwort“
  function index(text) { const m = new Map(); for (const l of text.split('\n')) { const i = l.indexOf('='), h = i < 0 ? l : l.slice(i + 1), k = fold(i < 0 ? l : l.slice(0, i)); if (!k) continue; const e = m.get(k); if (!e) m.set(k, [h]); else if (!e.includes(h)) e.push(h); } return m; }
  function suggest(q, text, limit = 6) {
    ix ||= index(text); const k = fold(q); if (!k) return [];
    const roh = String(q).trim().toLowerCase(), rang = h => (fold(h) === k ? 0 : 100) + near(roh, h.toLowerCase(), 99);
    const out = [...(ix.get(k) || [])].map(h => [rang(h), h]).sort((a, b) => a[0] - b[0]).filter((x, i) => x[0] < 100 || i < 3).map(x => x[1]); if (out.length || he(q) || k.length < 4) return out.slice(0, limit);
    const max = k.length > 8 ? 2 : 1, l = []; for (const [x, hs] of ix) { if (x[0] !== k[0] || he(x)) continue; const d = near(k, x, max); if (d <= max) l.push([d, Math.min(...hs.map(h => near(roh, h.toLowerCase(), 99))), hs]); }
    for (const [, , hs] of l.sort((a, b) => a[0] - b[0] || a[1] - b[1])) for (const h of hs) if (!out.includes(h)) out.push(h);
    return out.slice(0, limit);
  }
  return { fold, suggest };
});
