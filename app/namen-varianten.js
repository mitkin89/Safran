'use strict';
// Schreibweisen biblischer (und einiger rabbinischer) Namen für die Suche: Wer „Kain“ eingibt, findet auch „Kajin“ – die deutschen Übersetzungen schreiben die Namen verschieden.
// Die Formen sind aus den deutschen Bibelausgaben in Safran abgelesen (gleiche Verse nebeneinander), dazu geläufige Formen, die man eintippt (Hiob, Hesekiel).
// Eine Zeile = ein Name. „!“ davor: darf man eintippen, wird aber selbst nicht mitgesucht (Alltagswort oder nur englische Form). Umlaute stehen ohne Punkte, wie die Suche vergleicht.
const LISTE = `
eva chava chawa chawah !eve
kain kajin !cain
abel hebel hewel
set seth schet scheth
enos enosch
henoch chanoch chanokh !enoch
lamech lemech lemekh
noah noach
sem schem !shem
ham cham
japhet jafet jefet jepheth jephet
kanaan kenaan canaan
terah terach therach tarah
nahor nachor
sara sarah
ismael jischmael !ishmael
isaak jizchak jitzchack isak !isaac
rebekka ribka ribhka riwka rebekah rivkah
esau esav essav esaw
jakob jaakob jaakow !jacob
israel jisrael jissrael
lea leah
rahel rachel
ruben reuben reuwen
simeon schimeon schimon
levi lewi
juda jehuda jehudah !judah
naphtali naftali naphthali
asser ascher !asher
issachar isaschar jissachar jisachar jissakhar jisaschar
sebulon sebulun sewulun !zebulun
joseph josef josseph jossef
benjamin binjamin
dina dinah
silpa silpah
bilha bilhah
thamar tamar tomor
serah serach
potiphar potifar
ephraim efraim ephrajim efrajim
manasse menascheh menasche !manasseh
mose moses mosche moscheh mauscheh
aaron aharon ahron aron
mirjam miriam
zippora zipora zipporah ziporah
jitro jethro jithro jetro
pharao pharaoh pharo phareo
josua jehoschua !joshua
kaleb caleb
abihu awihu
eleasar elasar !eleazar
elieser !eliezer
ithamar itamar
pinehas pinhas pinchas
korah korach
dathan datan
kehat kehath
gerson gerschon
gersom gerschom
bileam bilam !balaam
sihon sichon ssichon
bezalel bezaleel
oholiab ahaliab
jochebed jokhebed jochewed
hur chur
rahab rachab rachaw
debora deborah dewora
sisera sisra sissra
othniel otniel
jephta jephtha jiftach jiphtach jiphthach jifthach jeftah
simson schimschon !samson
delila delilah
manoah manoach
ruth rut
naemi noomi naomi
elkana elkanah
hanna channa channah chanah !hannah
peninna peninnah peninah
hophni chofni chophni hofni
samuel schemuel schmuel
saul schaul schoul
jonathan jonatan jehonathan jehonatan
david dawid dovid
goliath goljat goliat
abigail abigajil awigajil
abner awneir
joab jauow
absalom abschalom awschalom
amnon amnaun
adonia adonija adonijah adonijahu
salomo schelomoh schelomo schlomo salomon !solomon
bathseba batseba bathscheba batscheba batschewa
nathan natan nosson
zadok zadoq zodauk
abjathar ebjathar ebjatar
ahitophel ahitofel achitophel achitofel achithophel
isboseth ischboscheth ischboschet
mephiboseth mephiboscheth mefiboschet
simei schimei
benaja benajah
abisai abischai awischai abischaj
asahel assahel asael
husai chuschai
barsillai barsilai
rizpa rizpah
ahinoam achinoam
ahimelech achimelech
achis achisch
abimelech abimelekh awimelech
hiram chiram
rehabeam rechabeam rechawam
jerobeam jarobeam jarabeam jerowam
ahia ahija achija achijah
josaphat josafat jehoschaphat jehoschafat
ahab achab achaw
naboth nabot
elia elija elijahu elijah
elisa elischa !elisha
gehasi gechasi
hasael chasael
joas joasch jehoasch
joram jehoram
ahasja achasja achasjah achasjahu
athalja athaljah ataljah atalja
amazja amazjah amazjahu
usia usija ussija usijah usijahu ussijahu
asarja asarjah
jotham jotam
ahas achas
hiskia hiskija chiskija chiskijahu !hezekiah
sanherib sancherib
rabsake rabschake rabschakeh rawschakeh
jesaja jeschajahu jeschajah jesaia !isaiah
josia josija joschijahu joschija
hilkia hilkija chilkija chilkijah chilkijahu
hulda chulda
joahas jehoachas joachas
jojakim jehojakim
jojachin jehojachin
zedekia zidkija zidkijah zidkijahu
menahem menachem
pekah pekach
pekahja pekachja pekachjah
salmanassar schalmaneser schalmanesser
nebukadnezar nebuchadnezar nebuchadnezzar
gedalja gedaljah gedaljahu
jeremia jeremias jirmeja jirmejah jirmejahu !jeremiah
hesekiel ezechiel jecheskel !ezekiel
daniel danijel
belsazar belsazzar belschazar belschazzar
darius darjawesch
cyrus kores koresch coresch
hosea hoschea
obadja obadjah obadjahu
jona jonah
micha michah
nahum nachum
habakuk chabakuk chabakkuk
zephania zephanja zephanjah zefanja zefanjah zephanjahu
haggai chaggai
sacharja secharja secharjah !zechariah
esra !ezra
nehemia nehemja nechemja nechemjah
jesua jeschua
esther ester
mardochai mordechai mardechai !mordecai
ahasveros achaschwerosch achaschverosch !ahasuerus
vasthi vaschti waschti waschthi
hiob ijob ijow !job
eliphas elifas
zophar zofar
melchisedek malkizedek
isai jischai jischaj !jesse
kis kisch
zeruja zerujah
jerusalem jeruschalajim jeruschalaim jeruscholajim
zion zijon zijaun
bethlehem bethlechem betlehem betlechem
hebron chebron chewraun
sichem schechem schekhem
bethel betel
gilead gilad
jericho jerecho
samaria samarien schomron
damaskus dammesek damessek
ninive nineveh ninweh ninewe niniveh niniwe
assyrien assur aschur
agypten aegypten mizrajim
midian midjan
philister pelischtim pelischthim
kanaaniter kenaani kenaaniter canaani
hethiter chitti chitthi chethiter
amoriter emori emoriter
libanon lebanon
karmel carmel
horeb choreb
sinai sina ssinaj
jordan jarden
euphrat phrath frat
sodom sedom ssedom
gomorra gomorrha amora amorah
beerseba beerscheba beerschaba
dothan dotan
gosen goschen
kades kadesch
basan baschan
silo schilo schiloh
mizpa mizpah
gibea gibeah
jesreel jisreel
tyrus zor
sidon zidon
gaza gasa azzah asah assah
askelon askalon aschkelon
asdod aschdod
gath gat
tabor thabor
hermon chermon
ophir ofir
tarsis tarschisch tharschisch
saron scharon
lachis lachisch
sinear schinear schinar
machpela machpelah
susa susan schuschan
persien paras
medien madai
chaldaer kasdim casdim
akiba akiwa aqiba akiva
gamliel gamaliel
tarphon tarfon
jochanan johanan
`;
const MAP = new Map();
for (const z of LISTE.trim().split('\n')) {
  const w = z.split(' '), aus = w.filter(x => x[0] !== '!');
  for (const x of w) { const k = x.replace('!', ''); MAP.set(k, aus.filter(y => y !== k)); }
}
// Alltagswörter, die zugleich ein Name sind: nicht mitsuchen, wenn eine andere Form eingegeben wird
const NICHT_MITSUCHEN = new Set(['set']);
for (const [k, l] of MAP) MAP.set(k, l.filter(x => !NICHT_MITSUCHEN.has(x)));
// word: so gefaltet, wie die Suche vergleicht (klein, ohne Zeichen). Auch der Genitiv: „Kains“ -> „Kajins“
function varianten(word) {
  const w = String(word || ''), l = MAP.get(w); if (l) return l;
  const g = w.length > 4 && w.endsWith('s') && MAP.get(w.slice(0, -1)); return g ? g.map(x => x.endsWith('s') ? x : x + 's') : [];
}
// Nur für die Suche in den Gliederungen: Die des Talmuds sind englisch (talmud.dev) und schreiben „Yaakov“, „Yochanan“, „Reish Lakish“.
// Zeilen, die ein Wort mit LISTE teilen, gehören zum selben Namen; die mit „!“ gesperrten englischen Formen zählen hier mit.
const ENGLISCH = `
jakob yaakov yaacov
jochanan yochanan yohanan
juda yehuda yehudah
joseph yosef
jose josse yosei yose yosi yossi
isaak jizchak yitzchak yitzhak
simeon schimon shimon simon
samuel schmuel shmuel
josua jehoschua yehoshua
eleasar elasar elazar
ismael yishmael
jeremia jirmeja yirmeya yirmeyah yirmiyah
jesaja yeshayahu
hesekiel yechezkel
sacharja zecharya zecharyah
hiskia chizkiya chizkiyah
josia yoshiya yoshiyah josiah
nehemia nechemya nechemyah nehemya nechemiah nehemiah
elia eliyahu
jona yona yonah
mose moshe
aaron aharon
abraham awraham avraham
rebekka rivka rebecca
ruben reuven
benjamin binyamin
issachar yissachar
manasse menashe menasheh
saul shaul
jonathan yonatan yehonatan
zadok tzadok
asarja azarya azaryah azariah
israel yisrael
jerusalem yerushalayim
silo shiloh
sichem shechem
hanina chanina
chisda hisda
chija chijja chiya chiyya hiyya
nachman nahman
acha aha
aschi ashi
abaje abbaje abaji abaye
raba rawa rava
rabba rabbah
rabina rawina ravina
raw rav rab
resch resh reish
lakisch lakish
sera seira zera zeira
schammai schamai shammai
scheschet scheschesch sheshet sheishet
chama hama
jannai yannai
hoschaja oschaja hoshaya oshaya
jochai yochai
papa pappa
dossa dosa
jawne jabne yavneh yavne
schabbat sabbat schabbes shabbat sabbath
pessach pesach passover
schawuot schebuot shavuot
chanukka channuka chanukah hanukkah
rosch rosh
haschana haschanah hashanah
jom yom
tischa tisha
mischna mishnah mishna
baraita baraitha barajta
tora thora torah
aggada haggada aggadah haggadah
halacha halakha halakhah
schechina schekhina shekhinah shechinah
schma schema shema
schofar shofar
lulaw lulav
mesusa mezuzah mezuza
mikwe mikveh mikvah
eruw erub eruv
sukka sukkah
nasir nasiraer nazir nazirite
`;
const NICHT_ENGLISCH = new Set(['set', 'eve']); // Alltagswörter
let weit = null;
function variantenWeit(word) {
  if (!weit) {
    weit = new Map();
    for (const z of (LISTE + ENGLISCH).split('\n')) {
      const w = z.replace(/!/g, '').split(' ').filter(Boolean), g = new Set(w);
      for (const x of w) for (const y of weit.get(x) || []) g.add(y);
      for (const x of g) weit.set(x, g);
    }
  }
  const w = String(word || ''), g = weit.get(w) || (w.length > 4 && w.endsWith('s') && weit.get(w.slice(0, -1))) || [];
  return [...g].filter(x => x !== w && !NICHT_ENGLISCH.has(x));
}
module.exports = { varianten, variantenWeit, LISTE };
