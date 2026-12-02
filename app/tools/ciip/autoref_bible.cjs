// Bibel- und Apokryphenstellen in Zeilen finden (AutoRef aus Safran). Eingabe: JSON-Liste von Zeilen; Ausgabe: JSON [[Zeilennr, Ref, Text], …]
const fs = require('fs'), path = require('path');
const A = require(path.join(__dirname, '../../autoref.js'));
// Bibel, Apokryphen, Pseudepigraphen, Philo, Targum (Sefaria-Titel)
const BIBLE = new Set(['Genesis','Exodus','Leviticus','Numbers','Deuteronomy','Joshua','Judges','I Samuel','II Samuel','I Kings','II Kings','Isaiah','Jeremiah','Ezekiel','Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi','Psalms','Proverbs','Job','Song of Songs','Ruth','Lamentations','Ecclesiastes','Esther','Daniel','Ezra','Nehemiah','I Chronicles','II Chronicles',
  'The Book of Maccabees I','The Book of Maccabees II','Book of Tobit','Book of Judith','Ben Sira','The Wisdom of Solomon','Das Buch Baruch','Das Buch Henoch','Book of Jubilees','Die Sibyllinischen Orakel','Letter of Aristeas',
  'Das dritte Buch der Makkabäer','Das vierte Buch der Makkabäer','Die Psalmen Salomos','Esdras I (Septuaginta)','Oden (Septuaginta)','Susanna (Septuaginta)','Bel und der Drache (Septuaginta)','Der Brief Jeremias','Prayer of Manasseh','Zusätze zu Esther','Zusätze zu Daniel']);
const lines = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = [];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
lines.forEach((l, i) => {
  const h = A.link(esc(l), { last: '' });
  for (const m of h.matchAll(/<a [^>]*data-sref="([^"]+)"[^>]*>([^<]*)<\/a>/g)) {
    const ref = m[1].replace(/&amp;/g, '&'), book = ref.replace(/\s+[\d:ab\-–,]+$/, ''), vt = /data-vt="grk"/.test(m[0]) && (m[0].match(/data-oref="([^"]+)"/) || [])[1];
    if (BIBLE.has(book) || /^Philo: /.test(book) || /^(Onkelos |Targum Jonathan on |Aramaic Targum to |Targum of )/.test(book)) out.push([i, ref, m[2].replace(/&amp;/g, '&'), vt || '']);
  }
});
fs.writeFileSync(process.argv[3], JSON.stringify(out));
