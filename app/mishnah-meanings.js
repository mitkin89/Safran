(function(root){
 'use strict';
 // Editorial lexical glosses, not translations assigned to individual tokens.
 // Mishnah meanings come only from editorial glosses; no biblical lexicon fallback.
 const own={
  "רבעי":["Früchte des vierten Pflanzjahrs; im vierten Jahr", "fourth-year produce; in its fourth year"],
  "עריס":["Weinspalier; auch: Pächter (anderes Lexem)", "vine espalier; also: tenant (homonym)"],
  "כרשינה":["Wicke; Futterwicke", "vetch; fodder vetch"],
  "אורז":["Reis", "rice"],
  "לוף":["Luf; essbare Aronstab-/Knollenpflanze (Bestimmung umstritten)", "lof; edible arum-like plant (identification disputed)"],
  "הבקר":["Herrenloses Gut; Verzicht auf Eigentum", "ownerless property; renunciation of ownership"],
  "מנה":["Mine; Gewichts- oder Geldmaß", "maneh; a weight or monetary unit"],
  "שקמה":["Sykomore; Maulbeerfeigenbaum", "sycamore fig"],
  "סרק":["Fruchtlosigkeit; in אילן סרק: nicht fruchttragender Baum", "barrenness; in אילן סרק: non-fruit-bearing tree"],
  "לוכסן":["schräg; diagonal", "oblique; diagonally"],
  "כגון":["zum Beispiel; wie etwa", "for example; such as"],
  "אדם":["Mensch; Person", "human; person"],

  "אני":["ich", "I"],
  "אנו":["wir", "we"],
  "אנחנו":["wir", "we"],
  "אתה":["du (männlich)", "you (masculine singular)"],
  "אתם":["ihr (männlich)", "you (masculine plural)"],
  "הוא":["er; es", "he; it"],
  "היא":["sie; es", "she; it"],
  "הם":["sie (Mehrzahl)", "they"],
  "הן":["sie (weibliche Mehrzahl)", "they (feminine)"],
  "זה":["dieser; dieses", "this"],
  "זו":["diese", "this (feminine)"],
  "זאת":["diese; dieses", "this"],
  "אלו":["diese", "these"],
  "מי":["wer?", "who?"],
  "מה":["was?", "what?"],
  "לא":["nicht; nein", "not; no"],
  "אם":["wenn; falls", "if"],
  "או":["oder", "or"],
  "על":["auf; über; wegen", "on; over; concerning"],
  "עד":["bis", "until; as far as"],
  "מן":["von; aus", "from; out of"],
  "בין":["zwischen", "between"],
  "כן":["so; ja", "thus; yes"],
  "למה":["warum?", "why?"],
  "כל":["jeder; alles; ganz", "every; all; whole"],

  "ביכור":["Erstlingsfrucht; Erstlingsgabe","first fruit; first-fruit offering"],
  "לקט":["Nachlese; liegen gebliebene Ähren","gleanings; ears left in the field"],
  "אכילה":["Essen; Verzehr","eating; consumption"],
  "מותר":["Rest; Überschuss","remainder; surplus"],
  "מקצת":["ein Teil; teilweise","a part; partly"],
  "שביעית":["Sabbatjahr; siebtes Jahr","sabbatical year; seventh year"],
  "רביעה":["Regenzeit; herbstlicher Regen; Paarung","rainfall season; autumn rain; mating"],
  "מעשר":["Zehnt; Abgabe eines Zehntels", "tithe; a tenth given as a levy"],
  "תרומה":["Hebegabe; Priesterabgabe", "heave offering; priestly due"],
  "שביעי":["siebter; siebtes Jahr (Sabbatjahr)", "seventh; seventh year (sabbatical year)"],
  "שכחה":["Vergessenes; vergessene Ernte für die Armen", "forgotten produce left for the poor"],
  "סאה":["Sea (Hohlmaß)", "seah (dry measure)"],
  "ירק":["Gemüse; Grünpflanzen", "vegetables; greens"],
  "חולין":["Profanes; nicht geheiligte Erzeugnisse", "non-sacred produce; ordinary property"],
  "כלאים":["Mischarten; verbotene Vermischung", "mixed kinds; forbidden mixture"],
  "פאה":["Rand; Feldrand für die Armen", "edge; field corner left for the poor"],
  "שורה":["Reihe", "row"],
  "שדה":["Feld; Acker", "field"],
  "עשר":["verzehnten; den Zehnten absondern", "tithe; set aside a tenth"],
  "אסור":["verboten; gebunden", "forbidden; bound"],
  "פטור":["befreit; nicht verpflichtet", "exempt; not liable"],
  "טפח":["Handbreite", "handbreadth"],
  "פרי":["Frucht; Ertrag", "fruit; produce"],
  "תרם":["absondern; die Hebegabe entrichten", "set aside; give the priestly due"],
  "חלה":["Challa; Teigabgabe", "challah; dough offering"],
  "עיסה":["Teig; Teigmasse", "dough"],
  "מעה":["Münze; Geld", "coin; money"],
  "דמאי":["Demai; Erzeugnisse mit unsicherer Verzehntung", "demai; produce of uncertain tithing status"],
  "שיעור":["Maß; vorgeschriebene Menge", "measure; prescribed quantity"],
  "תבואה":["Getreide; Ernteertrag", "grain; crop"],
  "שאור":["Sauerteig", "leaven"],
  "קב":["Kab (Hohlmaß)", "kab (dry measure)"],
  "כרם":["Weinberg", "vineyard"],
  "ביכורים":["Erstlingsfrüchte", "first fruits"],
  "ערלה":["Orla; Früchte der ersten drei Baumjahre", "orlah; fruit of a tree’s first three years"],
  "פרוזבול":["Prosbul; Erklärung zur Sicherung einer Schuldforderung", "prosbul; declaration preserving a debt claim"],
  "חמץ":["säuern; gären lassen", "leaven; ferment"],
  "לקח":["nehmen; erwerben; kaufen", "take; acquire; buy"],
  "חומש":["Fünftel; Zuschlag von einem Fünftel", "fifth; an additional fifth"],
  "אילן":["Baum", "tree"],
  "חבית":["Krug; Fass", "jar; barrel"],
  "ביעור":["Entfernung; Beseitigung; Aufbrauchen", "removal; disposal; consumption"],
  "חרדל":["Senf; Senfpflanze", "mustard; mustard plant"],
  "עונה":["Zeit; Saison; Reifestadium", "season; time; stage of ripeness"],

  'אותו':['jener; derselbe','that; the same'],'אותה':['jene; dieselbe','that; the same'],
  'רבי':['Rabbi; Lehrer','Rabbi; teacher'],'רבן':['Rabban (Ehrentitel)','Rabban (honorific title)'],
  'פלל':['beten; ein Gebet sprechen','pray; say a prayer'],'ברך':['segnen; einen Segensspruch sprechen','bless; recite a blessing'],
  'קרא':['lesen; vorlesen; rufen','read; recite; call'],'שמע':['hören; vernehmen','hear; listen'],
  'תפלה':['Gebet','prayer'],'תפילה':['Gebet','prayer'],'תפילין':['Tefillin; Gebetsriemen','tefillin; phylacteries'],
  'ברכה':['Segen; Segensspruch','blessing; benediction'],'משנה':['Mischna; Lehrsatz','Mishnah; teaching'],
  'מלכות':['Königtum; Herrschaft','kingship; sovereignty'],'חצות':['Mitternacht; Mittag','midnight; midday'],
  'קריאה':['Lesung; Vorlesen','reading; recitation'],'כיצד':['wie?; auf welche Weise?','how?; in what manner?'],
  'רשאי':['berechtigt; befugt','permitted; entitled'],'כדי':['damit; um zu; ausreichend','in order to; sufficient'],
  'בלבד':['allein; nur','only; alone'],'למפרע':['rückwärts; in umgekehrter Reihenfolge','backwards; in reverse order'],
  'מעין':['nach Art von; in verkürzter Form','in the manner of; in abbreviated form'],
  'יכול':['können; imstande sein','be able; can'],'יכל':['können; imstande sein','be able; can'],
  'אלא':['sondern; außer; nur','but; except; only'],'אפילו':['sogar; selbst wenn','even; even if'],
  'לאו':['nein; nicht','no; not'],'אין':['nicht; es gibt nicht','not; there is no'],'יש':['es gibt; vorhanden sein','there is; exist'],
  'הרי':['siehe; nun; also','behold; now; thus'],'נתר':['lösen; freigeben','release; permit'],
  'דקדק':['genau sein; genau aussprechen','be precise; articulate carefully'],'הרהר':['nachdenken; im Sinn sprechen','reflect; recite mentally'],
  'מים':['Wasser','water'],'כהן':['Priester','priest'],'מוסף':['Zusatz; zusätzliches Gebet','addition; additional prayer'],
  'מזוזה':['Mesusa; Türpfosten','mezuzah; doorpost'],'פרפרת':['Beilage; Vor- oder Nachspeise','accompaniment; appetizer or dessert'],
  'טפל':['untergeordnet; nebensächlich','secondary; subordinate'],'מליח':['gesalzen; gesalzene Speise','salted; salted food'],
  'תנחום':['Trost; Trostbezeugung','comfort; consolation'],'תחנון':['Flehen; Bittgebet','supplication; plea'],
  'חיים':['Leben; Lebensunterhalt','life; livelihood'],'בראשית':['Schöpfung; Urzeit','creation; primeval period'],
  'גיבור':['mächtig; Held; Krieger','mighty; hero; warrior'],
  'מגמר':['Räucherwerk','incense'],'שגר':['geläufig sein; fließen','be fluent; flow'],
  'פטר':['befreien; entbinden','exempt; release'],'צריך':['nötig haben; erforderlich','need; necessary'],
  'חייב':['verpflichtet; schuldig','obligated; liable'],'סרבן':['zögernd; sich weigernd','reluctant; refusing'],
  'שליח':['Gesandter; Beauftragter','messenger; representative'],'שלוח':['Gesandter; Beauftragter','messenger; representative']
 };
 const key=s=>String(s||'').normalize('NFD').replace(/[^א-ת]/g,'');
 // Short glosses drawn from the rabbinic dictionaries in Safran (Levy, Wörterbuch über die Talmudim und
 // Midraschim; Jastrow, Dictionary of the Targumim), keyed by lemma and part of speech (verbs by stem).
 const dict={"אמר|Vq":["sagen; sprechen","say; speak"],"את|To":["Akkusativpartikel (vor bestimmtem Objekt)","object marker (before a definite object)"],"ל|R":["zu; für; nach","to; for; toward"],"היה|Vq":["sein; werden; geschehen","be; become; happen"],"בית|Nc":["Haus; Raum; Stätte","house; room; place"],"אחד|Ac":["eins; einer","one"],"פנים|Nc":["Gesicht; Vorderseite (in לפני: vor)","face; front (in לפני: before)"],"יום|Nc":["Tag","day"],"שנים|Ac":["zwei","two"],"ב|R":["in; an; mit","in; at; with"],"ו|C":["und; aber","and; but"],"יהודה|Np":["Jehuda (Personenname, Tannait)","Judah (personal name, Tanna)"],"בן|Nc":["Sohn; Kind (in Namen: ben)","son; child (in names: ben)"],"דבר|Nc":["Wort; Sache; Angelegenheit","word; thing; matter"],"שבת|Nc":["Sabbat","Sabbath"],"אבל|C":["aber; jedoch","but; however"],"נתן|Vq":["geben; setzen, legen","give; put, place"],"יצא|Vq":["hinausgehen; herauskommen; (einer Pflicht) genügen","go out; come forth; fulfil (an obligation)"],"עשה|Vq":["tun; machen; bereiten","do; make; prepare"],"מקום|Nc":["Ort; Stelle","place"],"שני|Ao":["der Zweite","second"],"חכם|Aa":["weise; Gelehrter","wise; sage"],"אכל|Vq":["essen; verzehren","eat; consume"],"אף|Ta":["auch; sogar","also; even"],"שם|Nc":["Name","name"],"בוא|Vh":["bringen","bring"],"אסר|Vq":["verbieten (Part. pass.: verboten); binden","forbid (pass. part.: forbidden); bind"],"ארבע|Ac":["vier","four"],"ראשון|Ao":["der Erste","first"],"שמעון|Np":["Schimon (Personenname, Tannait)","Simeon (personal name, Tanna)"],"עם|R":["mit; bei","with; near"],"יד|Nc":["Hand","hand"],"תוך|Nc":["Mitte; Inneres (in בתוך: inmitten)","middle; inside (in בתוך: within)"],"שמי|Np":["Schammai (Personenname)","Shammai (personal name)"],"אליעזר|Np":["Elieser (Personenname, Tannait)","Eliezer (personal name, Tanna)"],"נטל|Vq":["nehmen; aufheben","take; lift"],"בוא|Vq":["kommen; eintreten","come; enter"],"ש|Tr":["dass; welcher (Relativpartikel)","that; which (relative particle)"],"הלל|Np":["Hillel (Personenname)","Hillel (personal name)"],"רב|Nc":["Meister; Lehrer (Titel)","master; teacher (title)"],"די|Nc":["Genüge; (in כדי) um zu, genug für","sufficiency; (in כדי) in order to, enough for"],"חוץ|Nc":["Außen; (in חוץ מ־) außer","outside; (in חוץ מ־) except"],"מין|Nc":["Art; Gattung","kind; species"],"טוב|Aa":["gut","good"],"ראש|Nc":["Kopf; Anfang; Spitze","head; beginning; top"],"יוסה|Np":["Jose (Personenname, Tannait)","Yose (personal name, Tanna)"],"פה|Nc":["Mund; (in על פי, לפי) gemäß","mouth; (in על פי, לפי) according to"],"אלה|Pd":["diese","these"],"מאיר|Np":["Meir (Personenname, Tannait)","Meir (personal name, Tanna)"],"ישראל|Np":["Israel","Israel"],"מן|R":["von; aus; mehr als","from; of; more than"],"שלש|Ac":["drei","three"],"עקיבה|Np":["Akiba (Personenname, Tannait)","Akiva (personal name, Tanna)"],"פסח|Nc":["Pesach; Pesachopfer","Passover; Passover offering"],"אשה|Nc":["Frau; Ehefrau","woman; wife"],"שלוש|Ac":["drei","three"],"עיר|Nc":["Stadt","town; city"],"דרך|Nc":["Weg; Art und Weise","way; road; manner"],"גמליאל|Np":["Gamliel (Personenname)","Gamaliel (personal name)"],"ארץ|Nc":["Land; Erde","land; earth"],"קדש|Nc":["Heiliges; Heiligkeit","holy thing; holiness"],"יין|Nc":["Wein","wine"],"עצם|Nc":["Selbst (mit Suffix); Knochen","self (with suffix); bone"],"כלי|Nc":["Gerät; Gefäß","utensil; vessel"],"מעשה|Nc":["Tat; Handlung; Begebenheit","deed; act; incident"],"רשות|Nc":["Bereich, Besitzbereich; Erlaubnis","domain; permission"],"חבר|Nc":["Genosse; Nächster","fellow; companion"],"ערב|Nc":["Abend; Vorabend","evening; eve"],"ירושלים|Np":["Jerusalem","Jerusalem"],"זמן|Nc":["Zeit; Frist","time; fixed time"],"יצא|Vh":["herausbringen; ausgeben","bring out; spend"],"אב|Nc":["Vater","father"],"זית|Nc":["Olive; (כזית) Olivengröße","olive; (כזית) olive's bulk"],"כנס|VN":["eintreten; hineingehen","enter; go in"],"יהושע|Np":["Jehoschua (Personenname, Tannait)","Joshua (personal name, Tanna)"],"כך|D":["so; auf diese Weise","thus; so"],"רגל|Nc":["Fuß; Wallfahrtsfest","foot; pilgrimage festival"],"מאה|Ac":["hundert","hundred"],"עמד|Vq":["stehen; aufstehen; bestehen","stand; rise; endure"],"אמר|VN":["gesagt werden","be said"],"גדול|Aa":["groß","great; large"],"ראה|Vq":["sehen","see"],"שנה|Nc":["Jahr","year"],"שאר|Nc":["Rest; übrige","remainder; the rest"],"אחר|Aa":["anderer","other; another"],"חזר|Vq":["zurückkehren; wiederholen","return; repeat"],"אמה|Nc":["Elle","cubit"],"ירד|Vq":["hinabsteigen; herabkommen","go down; descend"],"רב|Aa":["viel; groß (Pl.: die Vielen, Öffentlichkeit)","much; great (pl.: the public)"],"אחר|R":["nach; hinter","after; behind"],"זרע|Nc":["Same; Saat","seed"],"מועד|Nc":["Fest; festgesetzte Zeit","festival; appointed time"],"מכר|Vq":["verkaufen","sell"],"עלה|Vq":["hinaufsteigen; aufsteigen","go up; ascend"],"שבע|Ac":["sieben","seven"],"כלל|Nc":["Regel; Gesamtheit","rule; general principle"],"נוח|Vh":["hinlegen; lassen","put down; leave"],"מות|Vq":["sterben","die"],"כ|R":["wie; gemäß","like; as"],"עבר|Vq":["vorübergehen; überschreiten","pass; cross over"],"ידה|Vh":["zustimmen; bekennen; danken","agree; admit; give thanks"],"מקדש|Nc":["Heiligtum; Tempel","sanctuary; Temple"],"עם|Nc":["Volk","people"],"זהב|Nc":["Gold","gold"],"שם|D":["dort","there"],"ידע|Vq":["wissen; erkennen","know"],"עבד|Nc":["Knecht; Sklave","slave; servant"],"עני|Aa":["arm; Armer","poor; poor man"],"עולם|Nc":["Welt; Ewigkeit","world; eternity"],"טהור|Aa":["rein","clean; pure"],"קבל|Vp":["empfangen; annehmen","receive; accept"],"גשם|Nc":["Regen","rain"],"שער|Nc":["Tor","gate"],"כפור|Nc":["Sühne (יום הכפורים: Versöhnungstag)","atonement (יום הכפורים: Day of Atonement)"],"תורה|Nc":["Tora; Lehre","Torah; teaching"],"רצה|Vq":["wollen","want; wish"],"נטל|VN":["genommen werden; weggenommen werden","be taken; be removed"],"מזבח|Nc":["Altar","altar"],"חל|Nc":["Profanes; Werktag","profane; weekday"],"מטה|Nc":["Bett","bed"],"הלך|Vq":["gehen","go; walk"],"כסף|Nc":["Silber; Geld","silver; money"],"עומר|Nc":["Omer; Garbe","omer; sheaf"],"אכל|VN":["gegessen werden","be eaten"],"שחט|Vq":["schlachten","slaughter"],"חיה|Nc":["Wild; Tier","wild animal; beast"],"אלעזר|Np":["Elasar (Personenname, Tannait)","Eleazar (personal name, Tanna)"],"כתב|Vq":["schreiben","write"],"תחלה|Nc":["Anfang (לכתחלה: von vornherein)","beginning (לכתחלה: in the first place)"],"צרף|Vt":["sich verbinden; zusammengerechnet werden","combine; be counted together"],"שש|Ac":["sechs","six"],"הר|Nc":["Berg","mountain"],"בשביל|R":["wegen; um … willen","because of; for the sake of"],"לילה|Nc":["Nacht","night"],"שתה|Vq":["trinken","drink"],"לפי|R":["gemäß; nach Maßgabe","according to"],"חמש|Ac":["fünf","five"],"רוח|Nc":["Wind; Himmelsrichtung, Seite","wind; direction, side"],"זרק|Vq":["werfen; sprengen","throw; sprinkle"],"גפן|Nc":["Weinstock","vine"],"פחות|Aa":["weniger","less"],"צורך|Nc":["Bedarf; Notwendigkeit","need; requirement"],"של|R":["von; gehörig zu","of; belonging to"],"עשרים|Ac":["zwanzig","twenty"],"יוחנן|Np":["Jochanan (Personenname, Tannait)","Johanan (personal name, Tanna)"],"מצא|Vq":["finden","find"],"יחיד|Aa":["einzeln; Einzelner","single; individual"],"נר|Nc":["Lampe; Licht","lamp; light"],"מזרח|Nc":["Osten","east"],"תקן|Vh":["anordnen; einrichten","institute; ordain"],"קדם|Nc":["Vorher (in קודם: vor, bevor)","before (in קודם: prior to)"],"איש|Nc":["Mann; Mensch","man; person"],"טמאה|Nc":["Unreinheit","impurity"],"ביצה|Nc":["Ei","egg"],"חזר|Vh":["zurückgeben; zurückbringen","return; give back"],"בעל|Nc":["Besitzer; Herr; Ehemann","owner; master; husband"],"נטע|Vq":["pflanzen","plant"],"חיב|Vp":["verpflichten; schuldig sprechen","obligate; hold liable"],"בשר|Nc":["Fleisch","flesh; meat"],"שלמים|Nc":["Heilsopfer","peace offering"],"סמך|Vq":["stützen; anlehnen; (Part. pass.) angrenzend, nahe","support; lean; (pass. part.) adjacent, near"],"קטן|Aa":["klein; minderjährig","small; minor"],"טבל|Nc":["Unverzehntetes (Tevel)","untithed produce (tevel)"],"אלהים|Nc":["Gott","God"],"זר|Aa":["fremd; Nichtpriester","strange; non-priest"],"חדש|Aa":["neu","new"],"זקן|Nc":["Ältester; alter Mann","elder; old man"],"חדש|Nc":["Monat; Neumond","month; new moon"],"מעל|Nc":["Oben (in למעלה, מלמעלן: oben, von oben)","above (in למעלה, מלמעלן: above, from above)"],"אכל|Nc":["Speise; Nahrung","food"],"כשר|Aa":["tauglich; zulässig; koscher","fit; valid; kosher"],"מלאכה|Nc":["Arbeit; (am Sabbat) verbotene Arbeit","work; (on the Sabbath) forbidden labour"],"שום|Nc":["(in משום) wegen; im Hinblick auf","(in משום) because of; on account of"],"תחל|Vh":["anfangen","begin"],"יוסי|Np":["Jose (Personenname, Tannait)","Yose (personal name, Tanna)"],"דלק|Vh":["anzünden","kindle; light"],"מזון|Nc":["Nahrung; Speise","food; sustenance"],"ישמעאל|Np":["Jischmael (Personenname, Tannait)","Ishmael (personal name, Tanna)"],"ספק|Nc":["Zweifel; Ungewissheit","doubt; uncertainty"],"עזרה|Nc":["Tempelvorhof","Temple court"],"מערב|Nc":["Westen","west"],"פת|Nc":["Brot; Bissen","bread; piece of bread"],"מצוה|Nc":["Gebot; gute Tat","commandment; religious duty"],"רע|Aa":["schlecht; böse","bad; evil"],"רבה|VP":["vermehrt werden (Part.: zahlreich)","be increased (part.: numerous)"],"שקל|Nc":["Schekel","shekel"],"קרן|Nc":["Horn; Ecke; Kapital","horn; corner; principal"],"גוי|Nc":["Nichtjude; Volk","gentile; nation"],"חמה|Nc":["Sonne; Hitze","sun; heat"],"אמצע|Nc":["Mitte","middle"],"תחת|R":["unter; anstelle von","under; instead of"],"תאנה|Nc":["Feige; Feigenbaum","fig; fig tree"],"מלוא|Nc":["Fülle (in כמלוא: so viel wie)","fullness (in כמלוא: the amount of)"],"בור|Nc":["Grube; Zisterne","pit; cistern"],"מידה|Nc":["Maß; Eigenschaft","measure; attribute"],"שתים|Ac":["zwei","two"],"לב|Nc":["Herz; Sinn","heart; mind"],"שמנה|Ac":["acht","eight"],"תבה|Nc":["Kiste; Toraschrein","chest; Ark (for scrolls)"],"ענה|Vq":["antworten; (im Gebet) respondieren","answer; respond"],"שוה|Vq":["gleich sein; wert sein","be equal; be worth"],"טמא|Vp":["verunreinigen; für unrein erklären","render impure; declare impure"],"חצר|Nc":["Hof","courtyard"],"שלם|Vp":["bezahlen; erstatten","pay; make restitution"],"שאל|Vq":["fragen; bitten; leihen","ask; request; borrow"],"הלך|Vp":["gehen; umhergehen","walk; go about"],"זכר|Nc":["männlich; Männchen","male"],"שלישי|Ao":["der Dritte","third"],"שגג|Vq":["versehentlich handeln (Part.: aus Versehen)","err inadvertently (part.: unwittingly)"],"כנס|Vh":["hineinbringen","bring in"],"דם|Nc":["Blut","blood"],"טמא|Nc":["Unreinheit","impurity"],"תמיד|Nc":["tägliches Opfer; beständig","daily offering; continually"],"קרב|Nc":["Inneres; Eingeweide","inside; entrails"],"מלח|Nc":["Salz","salt"],"עולה|Nc":["Brandopfer","burnt offering"],"עיקר|Nc":["Wurzel; Hauptsache","root; main thing"],"חול|Nc":["Werktag; Profanes (auch: Sand)","weekday; profane (also: sand)"],"אור|Nc":["Licht; (Vorabend) Nacht vor","light; (the) night before"],"מוצא|Nc":["Ausgang (מוצאי שבת: Ausgang des Sabbats)","going out (מוצאי שבת: end of the Sabbath)"],"נשא|Vq":["tragen; heiraten","carry; marry"],"לחם|Nc":["Brot","bread"],"הרבה|D":["viel; sehr","much; many"],"עבודה|Nc":["Arbeit; Dienst; Tempeldienst","work; service; Temple service"],"ים|Nc":["Meer","sea"],"קול|Nc":["Stimme; Laut","voice; sound"],"קל|Aa":["leicht; gering","light; lenient"],"פרש|Vh":["absondern; (Abgaben) abheben","set apart; separate (dues)"],"קרב|Vh":["darbringen (Opfer)","offer (a sacrifice)"],"קרבן|Nc":["Opfer; Opfergabe","offering; sacrifice"],"כשר|Nc":["Taugliches","what is fit"],"נפש|Nc":["Seele; Person; Leben","soul; person; life"],"סוף|Nc":["Ende","end"],"שחר|Nc":["Morgenröte","dawn"],"מלך|Nc":["König","king"],"מנחה|Nc":["Speiseopfer; Nachmittagsgebet","meal offering; afternoon prayer"],"פנה|Nc":["Gesicht","face"],"אימתי|D":["wann?","when?"],"נכרי|Nc":["Fremder; Nichtjude","foreigner; gentile"],"מדינה|Nc":["Provinz; Land außerhalb Jerusalems","province; country outside Jerusalem"],"פשתן|Nc":["Flachs; Leinen","flax; linen"],"מצא|VN":["gefunden werden; sich finden","be found"],"ספר|Nc":["Buch; Schriftrolle","book; scroll"],"גדי|Nc":["Zicklein","kid (young goat)"],"חי|Aa":["lebend; roh","living; raw"],"טרפון|Np":["Tarfon (Personenname, Tannait)","Tarfon (personal name, Tanna)"],"כמה|Pi":["wie viel?; wie sehr","how much?; how many"],"חמור|Nc":["Esel","donkey"],"רביעי|Ao":["der Vierte (רביעית: Viertel-Log)","fourth (רביעית: quarter-log)"],"כנסת|Nc":["Versammlung (בית הכנסת: Synagoge)","assembly (בית הכנסת: synagogue)"],"אשר|Tr":["welcher; dass","which; that"],"פלוני|Aa":["ein Gewisser; Soundso","a certain; so-and-so"],"פעם|Nc":["Mal","time (occurrence)"],"הלל|Nc":["Hallel (Lobpsalmen)","Hallel (psalms of praise)"],"זמן|Vp":["bestimmen; einladen; (Tischsegen) gemeinsam sprechen","appoint; invite; (grace) say jointly"],"מתנה|Nc":["Gabe; Geschenk","gift"],"עץ|Nc":["Baum; Holz","tree; wood"],"תחילה|Nc":["Anfang (לכתחילה: von vornherein)","beginning (לכתחילה: in the first place)"],"חבורה|Nc":["Gruppe; Tischgemeinschaft","group; company"],"עזריה|Np":["Asarja (Personenname)","Azariah (personal name)"],"מדה|Nc":["Maß; Eigenschaft","measure; attribute"],"שעה|Nc":["Stunde; Zeit","hour; time"],"נגע|Vh":["erreichen; ankommen","reach; arrive"],"ישב|Vq":["sitzen; wohnen","sit; dwell"],"קן|Nc":["Nest; Vogelpaar (Opfer)","nest; pair of birds (offering)"],"ציבור|Nc":["Gemeinde; Öffentlichkeit","congregation; public"],"הקדש|Nc":["Geweihtes; Tempelgut","consecrated property; Temple property"],"נקב|Vq":["durchbohren (Part. pass.: durchlöchert)","pierce (pass. part.: perforated)"],"שכר|Nc":["Lohn","wage; reward"],"אבן|Nc":["Stein","stone"],"פרה|Nc":["Kuh","cow"],"חבר|Vq":["verbinden; zusammenfügen","join; attach"],"תנור|Nc":["Ofen","oven"],"אצל|R":["bei; neben","beside; with"],"שלום|Nc":["Frieden; Gruß","peace; greeting"],"פסק|Vh":["unterbrechen","interrupt"],"חלק|Nc":["Teil; Anteil","part; share"],"יעקב|Np":["Jakob (Personenname)","Jacob (personal name)"],"אל|R":["zu; nach","to; toward"],"משמר|Nc":["Wache; Priesterabteilung","watch; priestly division"],"חובה|Nc":["Pflicht; Schuld","obligation; duty"],"כלום|Pf":["etwas; (verneint) nichts","anything; (negated) nothing"],"אמן|VN":["beglaubigt sein (Part.: glaubwürdig)","be trustworthy (part.: reliable)"],"נפל|Vq":["fallen","fall"],"זיד|Vh":["vorsätzlich handeln (Part.: vorsätzlich)","act wilfully (part.: deliberately)"],"שרף|Vq":["verbrennen","burn"],"צבור|Nc":["Gemeinde; Öffentlichkeit","congregation; public"],"קשר|Nc":["Knoten","knot"],"מלא|Aa":["voll","full"],"כאן|D":["hier","here"],"שבית|Nc":["Sabbatruhe; rabbinisches Sabbatverbot (שבות)","Sabbath rest; rabbinic Sabbath prohibition (shevut)"],"למד|Vp":["lehren","teach"],"פדה|VN":["ausgelöst werden","be redeemed"],"מעט|VP":["vermindert werden (Part.: wenige)","be diminished (part.: few)"],"כי|C":["denn; dass; wenn","for; that; when"],"נדבה|Nc":["freiwillige Gabe","freewill offering"],"פתח|Nc":["Öffnung; Eingang","opening; entrance"],"פסל|Vq":["für untauglich erklären","disqualify"],"מגלה|Nc":["Rolle; Esterrolle","scroll; Scroll of Esther"],"שופר|Nc":["Schofar","shofar"],"שחיטה|Nc":["Schlachtung","slaughter"],"מכר|VN":["verkauft werden","be sold"],"עוף|Nc":["Vogel; Geflügel","bird; fowl"],"תבשיל|Nc":["gekochtes Gericht","cooked dish"],"חמר|Vh":["erschweren; streng entscheiden","be stringent"],"כתף|Nc":["Schulter","shoulder"],"יחיד|Nc":["Einzelner","individual"],"יציאה|Nc":["Hinausgehen; Auszug","going out; exodus"],"שבעים|Ac":["siebzig","seventy"],"כון|Vp":["ausrichten; die Absicht richten","direct; intend"],"נהג|Vq":["üblich sein; verfahren; führen","be customary; act; lead"],"אות|Nc":["Zeichen; Buchstabe","sign; letter"],"טבילה|Nc":["Untertauchen; Tauchbad","immersion"],"ספינה|Nc":["Schiff","ship"],"כוס|Nc":["Becher","cup"],"נתן|VN":["gegeben werden","be given"],"שלשים|Ac":["dreißig","thirty"],"כון|Vt":["beabsichtigen","intend"],"ישן|Nc":["Altes","old (produce)"],"גג|Nc":["Dach","roof"],"עליון|Aa":["oberer; oberster","upper; uppermost"],"עין|Nc":["Auge; Quelle","eye; spring"],"ה|Td":["bestimmter Artikel: der, die, das","definite article: the"],"נביא|Nc":["Prophet","prophet"],"קרוב|Nc":["Verwandter; Naher","relative; near one"],"זבח|Nc":["Schlachtopfer","sacrifice"],"חרש|Vq":["pflügen","plough"],"כסה|Vp":["bedecken","cover"],"תפר|Vq":["nähen (Part. pass.: genäht)","sew (pass. part.: sewn)"],"אבא|Np":["Abba (Personenname)","Abba (personal name)"],"ליל|Nc":["Nacht","night"],"מדרס|Nc":["Auftrittsunreinheit (Midras)","midras impurity"],"קפה|Nc":["Korb; Kasse","basket; fund"],"תחום|Nc":["Grenze; Sabbatgrenze","boundary; Sabbath limit"],"קדרה|Nc":["Kochtopf","cooking pot"],"זכה|Vq":["berechtigt sein; erwerben; verdienen","be entitled; acquire; merit"],"פרק|Nc":["Abschnitt; Zeitpunkt","chapter; season"],"שמים|Nc":["Himmel","heaven; sky"],"מת|Nc":["Toter","dead person; corpse"],"פרשה|Nc":["Abschnitt (der Tora)","portion (of the Torah)"],"כף|Nc":["Handfläche; Löffel","palm; spoon"],"ברא|Vq":["erschaffen (Part.: Schöpfer)","create (part.: Creator)"]};
 function lookup(analysis,language='de',legacyLanguage){
  // Older callers may still pass a dictionary as argument two; never inspect it.
  const lang=typeof language==='string'?language:(legacyLanguage||'de');
  const lemma=String(analysis?.lemma||'').split('/').at(-1),k=key(lemma),codes=String(analysis?.morph||'');
  if(!k)return null;
  const gloss=analysis?.gloss?.[lang==='de'?'de':'en'];
  if(typeof gloss==='string'&&gloss.trim())return {text:gloss,source:'editorial',alternatives:[]};
  if(k==='שמע'&&/Ncms/.test(codes))return {text:lang==='de'?'Schema-Gebet':'Shema prayer',source:'editorial',alternatives:[]};
  // Dictionary homographs must not inherit the newly added nominal gloss.
  if(k==='מנה'&&/V/.test(codes))return {text:lang==='de'?'zählen; zuteilen':'count; allot',source:'editorial',alternatives:[]};
  if(k==='מנה'&&/Ncf/.test(codes))return {text:lang==='de'?'Portion; Anteil':'portion; share',source:'editorial',alternatives:[]};
  if(k==='סרק'&&/V/.test(codes))return {text:lang==='de'?'kämmen; hecheln; auch färben (anderes Lexem)':'comb; card; also paint (homonym)',source:'editorial',alternatives:[]};
  if(k==='לוף'&&/V/.test(codes))return {text:lang==='de'?'verbinden; zusammenfügen':'join; connect',source:'editorial',alternatives:[]};
  if(own[k])return {text:own[k][lang==='de'?0:1],source:'editorial',alternatives:[]};
  // Head word of the analysis (after prefixes) with its part of speech, e.g. "נתן|Vq", "בית|Nc".
  const segs=codes.replace(/^H/,'').split('/'),lems=String(analysis?.lemma||'').split('/');
  let i=segs.findIndex(p=>/^[NVA]/.test(p));if(i<0)i=segs.findIndex(p=>/^[PDRCT]/.test(p));if(i<0)i=0;
  const hl=key(lems[segs.slice(0,i).filter(p=>!/^S/.test(p)).length]||lems.at(-1)),pos=(segs[i]||'').slice(0,2);
  const d=dict[hl+'|'+pos];
  if(d)return {text:d[lang==='de'?0:1],source:'dictionary',alternatives:[]};
  return null;
 }
 const api={lookup};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MishnahMeanings=api;
})(typeof window==='undefined'?globalThis:window);
