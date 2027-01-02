// Namen der Ausleger in „Urim“: beim Überfahren (am Handy: Antippen) steht da, wer es ist und aus welchem Werk die Deutung stammt.
// Eintrag: [Kennung, Muster (ohne Wortgrenzen), allgemeine Angabe, { Buch: Werk für dieses Buch }, [nur in diesen Büchern]]. Längere Namen stehen vor kürzeren.
// Neues Buch: hier die Werke eintragen, die im Kommentar dazu benutzt wurden (vgl. SOURCES.de.md). Test: tests/urim-quellen.test.js
(() => {
'use strict';
const KON = { 'I Kings': 'Mordechai Cogan: I Kings (Anchor Bible, 2001)', 'II Kings': 'Mordechai Cogan und Hayim Tadmor: II Kings (Anchor Bible, 1988)' };
const ALTER = 'Robert Alter: The Hebrew Bible. A Translation with Commentary (Norton, 2018)';
const LEV = 'Jacob Milgrom: Leviticus (Anchor Bible, 3 Bände, 1991–2001)', LEIB = 'Menachem Leibtag: Vorträge';
const Q = [
  ['mikra', 'Daʿat Mikra', 'Daʿat Mikra: hebräischer Kommentar zum ganzen Tanach (Mossad HaRav Kook, Jerusalem)'],
  ['kil', '(?:J\\.|Jehuda) Kil', 'Jehuda Kil: Verfasser mehrerer Bände von Daʿat Mikra (Mossad HaRav Kook, Jerusalem)'],
  ['berman', '(?:J\\. |Joshua )?Berman', 'Joshua A. Berman, „Inconsistency in the Torah“ (Oxford, 2017), „Created Equal“ (Oxford, 2008) und „Ani Maamin“ (Maggid, 2020)'],
  ['sacks', '(?:J\\. |Jonathan |Rabbi )?Sacks', 'Rabbi Jonathan Sacks (1948–2020): „Covenant & Conversation“, „Ceremony & Celebration“ (Maggid) und „Not in God’s Name“ (2015)'],
  ['olam', 'Olam ha-Tanach', 'Olam ha-Tanach: hebräischer Bild- und Sachkommentar zum ganzen Tanach; Geschichte, Funde, Orte'],
  ['bloch', 'M\\. S\\. Smith und E\\. Bloch-Smith|Smith(?:/| und )Bloch-Smith|Bloch-Smith', 'Mark S. Smith und Elizabeth Bloch-Smith: Judges 1 (Hermeneia), zu Schoftim 1–10'],
  ['cogan', '(?:M\\. |Mordechai )?Cogan(?:(?:/| und )(?:H\\. )?Tadmor)?', 'Mordechai Cogan, Kommentare zu Könige (Anchor Bible; 2 Könige zusammen mit Hayim Tadmor)', KON],
  ['tadmor', '(?:H\\.|Hayim) Tadmor', 'Hayim Tadmor (1923–2005), Assyriologe; mit Mordechai Cogan: II Kings (Anchor Bible, 1988)'],
  ['bennoj', '(?:B\\.|Benno) Jacob', 'Benno Jacob (1862–1945), Rabbiner: Das erste Buch der Tora. Genesis (1934); Das Buch Exodus'],
  ['luzzatto', '(?:S\\. D\\. )?Luzzatto', 'Samuel David Luzzatto (Schadal, 1800–1865), Padua: hebräischer Kommentar zur Tora und zu den Propheten'],
  ['hoffmann', '(?:D\\. (?:Z\\. )?)?Hoffmann', 'David Zvi Hoffmann (1843–1921), Berlin: Kommentare zur Tora', { Leviticus: 'David Zvi Hoffmann: Das Buch Leviticus (Berlin 1905–06)', Deuteronomy: 'David Zvi Hoffmann: Das Buch Deuteronomium (Berlin 1913–22)', Exodus: 'David Zvi Hoffmann (1843–1921), Berlin: Kommentar zu Schemot (Kap. 1–24)' }],
  ['cassuto', '(?:U\\. )?Cassuto', 'Umberto Cassuto (1883–1951): Kommentare zu Bereschit 1–13 und zu Schemot', { Genesis: 'Umberto Cassuto: Kommentar zu Bereschit (Von Adam bis Noach; Von Noach bis Awraham; reicht bis 13,5)', Exodus: 'Umberto Cassuto: Kommentar zu Schemot (Jerusalem 1951)' }],
  ['sarna', '(?:N\\. M\\. )?Sarna', 'Nahum M. Sarna: Genesis (1989) und Exodus (1991), JPS Torah Commentary', { Genesis: 'Nahum M. Sarna: Genesis (JPS Torah Commentary, 1989)', Exodus: 'Nahum M. Sarna: Exodus (JPS Torah Commentary, 1991)' }],
  ['alter', '(?<!\\b(?:[Dd]as|[Dd]em|[Dd]es|[Vv]om|[Ii]m|[Hh]ohe[sm]?|ins|[Ee]in|[Ii]hr|[Ss]ein|[Ii]hrem|[Ss]einem|[Hh]ohes) )(?:R\\. |Robert )?Alter(?! von| der)', ALTER],
  ['milgrom', '(?:J\\. |Jacob )?Milgrom', 'Jacob Milgrom: Leviticus (Anchor Bible, 1991–2001) und Numbers (JPS Torah Commentary, 1990)', { Leviticus: LEV, Numbers: 'Jacob Milgrom: Numbers (JPS Torah Commentary, 1990)' }],
  ['tigay', '(?:J\\. H\\. )?Tigay', 'Jeffrey H. Tigay: Deuteronomy (JPS Torah Commentary, 1996)'],
  ['propp', '(?:W\\. H\\. C\\. )?Propp', 'William H. C. Propp: Exodus 1–18 und Exodus 19–40 (Anchor Bible, 1999 und 2006)'],
  ['hendel', '(?:R\\. )?Hendel', 'Ronald Hendel: Genesis 1–11 (Anchor Yale Bible, 2024)'],
  ['wenham', '(?:G\\. J\\. )?Wenham', 'Gordon J. Wenham: Genesis 1–15 und Genesis 16–50 (Word Biblical Commentary, 1987 und 1994)'],
  ['hamilton', '(?:V\\. P\\. )?Hamilton', 'Victor P. Hamilton: Genesis 1–17 und Genesis 18–50 (New International Commentary on the Old Testament, 1990 und 1995)'],
  ['mathews', '(?:K\\. A\\. )?Mathews', 'Kenneth A. Mathews: Genesis 1–11:26 und Genesis 11:27–50:26 (New American Commentary, 1996 und 2005)'],
  ['grumet', '(?:Z\\. )?Grumet', 'Zvi Grumet: Genesis. From Creation to Covenant (Maggid, 2017); Exodus. The Genesis of God’s People (Maggid, 2025)', { Genesis: 'Zvi Grumet: Genesis. From Creation to Covenant (Maggid, 2017)', Exodus: 'Zvi Grumet: Exodus. The Genesis of God’s People (Maggid, 2025)' }],
  ['kitchen', '(?:K\\. A\\. )?Kitchen', 'Kenneth A. Kitchen: On the Reliability of the Old Testament (Eerdmans, 2003)'],
  ['sergi', '(?:O\\. |Omer )?Sergi', 'Omer Sergi (Universität Tel Aviv): A Historical Archaeology of the Kingdom of Israel, ca. 1000–720 BCE (Cambridge, 2026)'],
  ['leibtag', '(?:M\\. )?Leibtag', LEIB, { Exodus: LEIB + ' zu Schemot', Leviticus: LEIB + ' zu Wajikra', Numbers: LEIB + ' zu Bamidbar', Deuteronomy: LEIB + ' zu Dewarim', Joshua: LEIB + ' zu den frühen Propheten', Judges: LEIB + ' zu den frühen Propheten', 'I Samuel': LEIB + ' zu den frühen Propheten', 'II Samuel': LEIB + ' zu den frühen Propheten', 'I Kings': LEIB + ' zu den frühen Propheten', 'II Kings': LEIB + ' zu den frühen Propheten' }],
  ['shulman', 'Shulman', 'Shulman: Vorträge', { Joshua: 'Shulman: Vorträge zu Jehoschua', Judges: 'Shulman: Vorträge zu Schoftim (Kap. 1–7)' }],
  ['hattin', '(?:M\\. )?Hattin', 'Michael Hattin: Joshua. The Challenge of the Promised Land (Maggid, 2014); Judges. The Perils of Possession (Maggid, 2020)', { Joshua: 'Michael Hattin: Joshua. The Challenge of the Promised Land (Maggid, 2014)', Judges: 'Michael Hattin: Judges. The Perils of Possession (Maggid, 2020)' }],
  ['dozeman', '(?:T\\. B\\. )?Dozeman', 'Thomas B. Dozeman: Joshua (Anchor Yale Bible, 2 Bände, 2015 und 2023)'],
  ['sasson', '(?:J\\. M\\. )?Sasson', 'Jack M. Sasson: Judges 1–12 (2014) und Judges 13–21 (2025), Anchor Yale Bible'],
  ['bazak', '(?:A\\. )?Bazak', 'Amnon Bazak: I Samuel. A King in Israel (Maggid, 2024); II Samuel. David the King (Maggid, 2025)', { 'I Samuel': 'Amnon Bazak: I Samuel. A King in Israel (Maggid, 2024)', 'II Samuel': 'Amnon Bazak: II Samuel. David the King (Maggid, 2025)' }],
  ['israel', 'Alex Israel', 'Alex Israel: I Kings. Torn in Two (Maggid, 2013); II Kings. In a Whirlwind (Maggid, 2019)', { 'I Kings': 'Alex Israel: I Kings. Torn in Two (Maggid, 2013)', 'II Kings': 'Alex Israel: II Kings. In a Whirlwind (Maggid, 2019)' }],
  ['helfgot', '(?:N\\. )?Helfgot', 'Nathaniel Helfgot: Vorträge (Torah in Motion)', { 'I Kings': 'Nathaniel Helfgot: Vorträge zu Könige (Torah in Motion)', 'II Kings': 'Nathaniel Helfgot: Vorträge zu Könige (Torah in Motion)', Isaiah: 'Nathaniel Helfgot: Vorträge zu Jeschajahu 40–66 (Torah in Motion)', Ezekiel: 'Nathaniel Helfgot: Vorträge zu Jecheskel 1–30 (Torah in Motion)' }],
  ['mckenzie', 'McKenzie', 'Steven L. McKenzie: 1 Kings 16 – 2 Kings 16 (International Exegetical Commentary on the Old Testament)'],
  ['beuken', 'Beuken', 'Willem A. M. Beuken: Jesaja 1–12 (Herders Theologischer Kommentar); Isaiah 28–39 (Historical Commentary on the Old Testament)'],
  ['berges', '(?<!\\b(?:[Dd]es|[Ee]ines|[Dd]ieses|[Jj]enes|[Ss]eines|\\p{Ll}+en) )Berges', 'Ulrich Berges: Jesaja 40–48, Jesaja 49–54 und Jesaja 55–66 (Herders Theologischer Kommentar)', null, ['Isaiah']],
  ['blenkinsopp', 'Blenkinsopp', 'Joseph Blenkinsopp: Isaiah 1–39 (2000) und Isaiah 40–55 (2002), Anchor Bible'],
  ['oswalt', '(?:J\\. N\\. |John N\\. )?Oswalt', 'John N. Oswalt: The Book of Isaiah. Chapters 1–39 (1986) und Chapters 40–66 (1998), New International Commentary on the Old Testament'],
  ['janowski', '(?:B\\. |Bernd )?Janowski', 'Bernd Janowski, in: B. Janowski und P. Stuhlmacher (Hrsg.): Der leidende Gottesknecht. Jesaja 53 und seine Wirkungsgeschichte (1996)', null, ['Isaiah']],
  ['hermisson', '(?:Hans-Jürgen )?Hermisson', 'Hans-Jürgen Hermisson, in: B. Janowski und P. Stuhlmacher (Hrsg.): Der leidende Gottesknecht (1996)', null, ['Isaiah']],
  ['hengel', '(?:Martin )?Hengel', 'Martin Hengel, in: B. Janowski und P. Stuhlmacher (Hrsg.): Der leidende Gottesknecht (1996)', null, ['Isaiah']],
  ['clements', '(?:R\\. E\\. )?Clements', 'Ronald E. Clements, in: W. H. Bellinger und W. R. Farmer (Hrsg.): Jesus and the Suffering Servant (1998)', null, ['Isaiah']],
  ['hooker', '(?:Morna )?Hooker', 'Morna D. Hooker, in: W. H. Bellinger und W. R. Farmer (Hrsg.): Jesus and the Suffering Servant (1998)', null, ['Isaiah']],
  ['bellinger', '(?:W\\. H\\. )?Bellinger(?: und (?:W\\. R\\. )?Farmer)?', 'William H. Bellinger und William R. Farmer (Hrsg.): Jesus and the Suffering Servant. Isaiah 53 and Christian Origins (1998)', null, ['Isaiah']],
  ['melugin', '(?:Roy )?Melugin', 'Roy F. Melugin, in: W. H. Bellinger und W. R. Farmer (Hrsg.): Jesus and the Suffering Servant (1998)', null, ['Isaiah']],
  ['lundbom', '(?:J\\. R\\. |Jack R\\. )?Lundbom', 'Jack R. Lundbom: Jeremiah 1–20 (1999), Jeremiah 21–36 (2004) und Jeremiah 37–52 (2004), Anchor Bible'],
  ['maier', '(?:C\\. M\\. |Christl (?:M\\. )?)?Maier', 'Christl M. Maier: Jeremia 1–25 (Internationaler Exegetischer Kommentar zum Alten Testament, 2022)', null, ['Jeremiah']],
  ['greenberg', '(?:M\\. |Moshe )?Greenberg', 'Moshe Greenberg (1928–2010), Jerusalem: Ezekiel 1–20 (1983) und Ezekiel 21–37 (1997), Anchor Bible', null, ['Ezekiel']],
  ['cook', '(?:S\\. L\\. |Stephen (?:L\\. )?)?Cook', 'Stephen L. Cook: Ezekiel 38–48 (Anchor Yale Bible, 2018)', null, ['Ezekiel']],
  ['binnun', '(?:B\\. )?Lau und (?:Y\\. )?Bin-Nun|Bin-Nun', 'Binyamin Lau und Yoel Bin-Nun: Isaiah. Prophet of Righteousness and Justice (Maggid, 2020)'],
  ['lau', '(?:B\\. |Binyamin )?Lau', 'Binyamin Lau: Jeremiah. The Fate of a Prophet (Maggid, 2013)', null, ['Jeremiah']],
  // Klassische jüdische Ausleger
  ['raschi', 'Raschi', 'Raschi: Rabbi Schlomo Jizchaki (1040–1105), Troyes; Kommentar zum Tanach'],
  ['raschbam', 'Raschbam', 'Raschbam: Rabbi Schmuel ben Meir (um 1085–1158), Enkel Raschis; Kommentar zur Tora'],
  ['ramban', 'Ramban|Nachmanides', 'Ramban (Nachmanides): Rabbi Mosche ben Nachman (1194–1270), Girona; Kommentar zur Tora'],
  ['rambam', 'Rambam|Maimonides', 'Maimonides (Rambam): Rabbi Mosche ben Maimon (1138–1204); vor allem Mischne Tora und Führer der Unschlüssigen'],
  ['ibnesra', '(?:Awraham )?Ibn Esra', 'Awraham Ibn Esra (um 1089–1164), Spanien; Kommentar zu Tora und Propheten'],
  ['sforno', '(?:Ovadja )?Sforno', 'Ovadja Sforno (um 1475–1550), Italien; Kommentar zur Tora'],
  ['netziv', 'Netziv|N\\. Z\\. J\\. Berlin', 'Netziv: Rabbi Naftali Zwi Jehuda Berlin (1816–1893), Woloschin; Kommentar Haʿamek Dawar zur Tora'],
  ['bechor', '(?:Josef )?Bechor Schor', 'Josef Bechor Schor (12. Jh.), Orléans; Kommentar zur Tora'],
  ['chiskuni', 'Chiskuni', 'Chiskuni: Rabbi Chiskija ben Manoach (13. Jh.), Frankreich; Kommentar zur Tora'],
  ['radak', 'Radak', 'Radak: Rabbi David Kimchi (um 1160–1235), Narbonne; Kommentar zu den Propheten'],
  ['ralbag', 'Ralbag|Gersonides', 'Ralbag (Gersonides): Rabbi Levi ben Gerschom (1288–1344), Provence; Kommentar zu Tora und Propheten'],
  ['troki', '(?:Isaak (?:ben Awraham )?aus Troki|Chisuk Emuna)', 'Isaak ben Awraham aus Troki (um 1533–1594), Karäer in Litauen: Chisuk Emuna („Stärkung des Glaubens“), jüdische Antwort auf christliche Deutungen; hier nach der englischen Übersetzung von Moses Mocatta'],
  ['sigal', '(?:Gerald )?Sigal', 'Gerald Sigal (Jews for Judaism), jüdische Antworten auf christliche Deutungen'],
  ['abarbanel', '(?:Isaak )?Abarbanel', 'Don Isaak Abarbanel (1437–1508), Spanien und Italien; Kommentar zu Tora und Propheten'],
  ['kara', 'Josef Kara', 'Josef Kara (11./12. Jh.), Nordfrankreich; Kommentar zu den Propheten'],
  ['kaspi', '(?:Josef (?:[Ii]bn )?)?Kaspi', 'Josef ibn Kaspi (1279–1340), Provence; Bibelkommentare'],
  ['saadja', 'Saadja(?: Gaon)?', 'Rabbi Saadja Gaon (882–942), Bagdad; arabische Übersetzung der Tora und Kommentare'],
  ['bachja', '(?:Rabbenu )?Bachja', 'Rabbenu Bachja ben Ascher (13./14. Jh.), Saragossa; Kommentar zur Tora'],
  ['mezudot', 'Mezudot', 'Mezudat David und Mezudat Zion: Kommentare von David und Jechiel Hillel Altschuler (18. Jh.) zu den Propheten'],
  ['malbim', 'Malbim', 'Malbim: Rabbi Meir Leibusch ben Jechiel Michel Wisser (1809–1879); Kommentar zum Tanach'],
  ['alschich', '(?:Mosche )?Alschich', 'Mosche Alschich (16. Jh.), Zefat; Kommentar zum Tanach'],
  ['orhachajim', 'Or ha-Chajim', 'Or ha-Chajim: Rabbi Chajim ibn Attar (1696–1743); Kommentar zur Tora'],
  ['hoil', 'Hoʾil Mosche', 'Hoʾil Mosche: Kommentar von Mosche Jizchak Aschkenasi (1821–1898), Triest, einem Schüler Luzzattos'],
  ['hirsch', '(?:S\\. R\\.|Samson Raphael) Hirsch', 'Samson Raphael Hirsch (1808–1888), Frankfurt: Der Pentateuch, übersetzt und erläutert'],
  ['albo', '(?:Josef )?Albo', 'Josef Albo (um 1380–1444), Spanien: Sefer ha-Ikkarim'],
  // Alte Werke
  ['josephus', 'Josephus', 'Flavius Josephus (37 – um 100): Jüdische Altertümer und Der Jüdische Krieg'],
  ['philo', 'Philo(?! von Byblos)', 'Philo von Alexandria (um 20 v. – 50 n.), jüdischer Philosoph'],
  ['onkelos', 'Onkelos', 'Targum Onkelos: die maßgebliche aramäische Übersetzung der Tora'],
  ['mechilta', 'Mechilta', 'Mechilta: Midrasch der Tannaiten zu Schemot'],
  ['sifra', 'Sifra', 'Sifra: Midrasch der Tannaiten zu Wajikra'],
  ['sifre', 'Sifre', 'Sifre: Midrasch der Tannaiten zu Bamidbar und Dewarim'],
  ['tanchuma', 'Tanchuma', 'Midrasch Tanchuma: Predigten zu den Wochenabschnitten der Tora'],
  ['jalkut', 'Jalkut Schimoni', 'Jalkut Schimoni: mittelalterliche Sammlung von Midraschim zum ganzen Tanach'],
  ['sederolam', 'Seder Olam(?: Rabba)?', 'Seder Olam Rabba: Zeitrechnung der Weisen von Adam bis in die Zeit nach dem Tempel'],
];
// „Tadmor“ allein ist die Stadt (1 Kön 9,18), „Berges“ außerhalb von Jeschajahu immer der Genitiv von „Berg“.
const RE = new RegExp('(?<![\\p{L}\\p{M}-])(?:' + Q.map(([, p]) => `(${p})`).join('|') + ")(?:s|’)?(?![\\p{L}\\p{M}])", 'gu');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bookOf = ref => { const m = /^Urim (?:\([^)]*\) )?on (.+?)(?: \d.*)?$/.exec(String(ref || '')); return m ? m[1] : ''; };
const quelle = (i, book) => { const q = Q[i]; return (q[3] && q[3][book]) || q[2]; };
// HTML-Text auszeichnen; Marken und Links bleiben unberührt
function mark(html, book) {
  let link = 0;
  return String(html).split(/(<[^>]*>)/).map(x => {
    if (x[0] === '<') { if (/^<(?:a|abbr|button)\b/i.test(x)) link++; else if (/^<\/(?:a|abbr|button)>/i.test(x)) link = Math.max(0, link - 1); return x; }
    if (link || !x) return x;
    return x.replace(RE, (m, ...g) => { const i = g.findIndex((v, k) => k < Q.length && v !== undefined); if (Q[i][4] && !Q[i][4].includes(book)) return m; return `<abbr class="uq" title="${esc(quelle(i, book))}">${m}</abbr>`; });
  }).join('');
}
const api = { mark, bookOf, quelle, Q, RE };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.UrimQuellen = api;
  // Handy: dort gibt es kein Überfahren, und die Hinweise (#tip aus library.js) sind sonst ausgeblendet. Antippen zeigt das Werk, der nächste Tipp oder Blättern schließt es.
  const tip = () => document.getElementById('tip'), away = () => { const t = tip(); if (t && t.classList.contains('uqTip')) { t.classList.remove('uqTip'); t.hidden = true; } };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('abbr.uq'), t = tip(); away(); if (!a || !t || !t.textContent) return;
    t.hidden = false;
    if (document.documentElement.classList.contains('handy')) { t.classList.add('uqTip'); e.preventDefault(); e.stopPropagation(); getSelection().removeAllRanges(); }
  }, true);
  document.addEventListener('scroll', away, { capture: true, passive: true });
}
})();
