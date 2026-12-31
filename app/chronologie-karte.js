// Zeitleiste auf der Karte: Orte und Wege zu Einträgen aus chronologie-data.js und chronologie-spaet.js (von Hand zugeordnet).
// o: [[Lage, deutsch, englisch, hebräisch?, 'f' = Fundort]]; Lage = „Name|Länge“ aus map/places.js oder [Länge, Breite]; r: Nummern aus map/routes.js und map/wege-kitchen.js.
// Ereignisse, die hier fehlen, nehmen den Ort aus der Zeitleiste selbst (it[11].p).
window.CHRONOLOGIE_KARTE = (() => {
const J = ['Jerusalem|35.234', 'Jerusalem', 'Jerusalem', 'ירושלים'], BA = ['Babylon|44.422', 'Babylon', 'Babylon', 'בבל'], NI = ['Nineveh|43.153', 'Ninive', 'Nineveh', 'נינוה'], KA = ['Calah|43.329', 'Kalach (Nimrud)', 'Calah (Nimrud)', 'כלח'],
  SO = ['Samaria|35.195', 'Schomron', 'Samaria', 'שומרון'], SI = ['Shechem|35.282', 'Sichem', 'Shechem', 'שכם'], LA = ['Lachish|34.849', 'Lachisch', 'Lachish', 'לכיש'], ME = ['Megiddo|35.184', 'Megiddo', 'Megiddo', 'מגידו'], HE = ['Hebron|35.102', 'Hebron', 'Hebron', 'חברון'],
  DA = ['Damascus|36.306', 'Damaskus', 'Damascus', 'דמשק'], GO = ['Goshen|31.834', 'Goschen', 'Goshen', 'גושן'], RA = ['Rameses|31.834', 'Ramses', 'Rameses', 'רעמסס'], BS = ['Beersheba|34.841', 'Beer Schewa', 'Beersheba', 'באר שבע'], TH = [[32.61, 25.72], 'Theben', 'Thebes', 'נא אמון'],
  RG = ['Ramoth-gilead|36.015', 'Ramot Gilad', 'Ramoth-gilead', 'רמות גלעד'], KM = ['Carchemish|38.015', 'Karkemisch', 'Carchemish', 'כרכמיש'], TI = [[35.541, 32.772], 'Tiberias', 'Tiberias', 'טבריה'], SU = [[44.45, 31.883], 'Sura', 'Sura', 'סורא'], PU = [[43.78, 33.35], 'Pumbedita', 'Pumbedita', 'פומבדיתא'],
  BG = [[44.37, 33.33], 'Bagdad', 'Baghdad', 'בגדאד'], MA = [[44.58, 33.09], 'Machosa', 'Mahoza', 'מחוזא'], AL = [[29.92, 31.2], 'Alexandria', 'Alexandria', 'אלכסנדריה'], BE = [[35.14, 31.73], 'Betar', 'Betar', 'ביתר'], RO = [[12.49, 41.89], 'Rom', 'Rome', 'רומא'];
const RE = [[35.498, 32.457], 'Tel Rechow', 'Tel Rehov', 'תל רחוב'];
const f = p => [p[0], p[1], p[2], p[3], 'f'];
return {
  wueste: { o: [['Kadesh-barnea|34.422', 'Kadesch Barnea', 'Kadesh-barnea', 'קדש ברנע']], r: ['044'] },
  // Ausgrabungen im Norden (Sergi)
  'norden-ende': { o: [ME, ['Jokneam|35.108', 'Jokneam', 'Jokneam', 'יקנעם'], RE] }, 'omri-palaeste': { o: [ME, [[35.328, 32.558], 'Jesreel', 'Jezreel', 'יזרעאל'], SO] },
  'hasael-norden': { o: [RE, ME, [[35.328, 32.558], 'Jesreel', 'Jezreel', 'יזרעאל'], ['Hazor|35.569', 'Hazor', 'Hazor', 'חצור'], DA] }, adschrud: { o: [[[34.428, 30.186], 'Kuntillet Adschrud', 'Kuntillet Ajrud', 'כונתילת עג׳רוד']] },
  // Väter und Auszug
  awraham: { o: [['Haran|39.033', 'Charan', 'Haran', 'חרן'], SI, HE], r: ['003', '001', '005', '019'] }, jizchak: { o: [BS, ['Gerar|34.606', 'Gerar', 'Gerar', 'גרר']], r: ['025', '026'] }, jaakow: { o: [['Beer-lahai-roi|34.333', 'Beer Lachai Roi', 'Beer-lahai-roi', 'באר לחי ראי'], ['Haran|39.033', 'Charan', 'Haran', 'חרן']], r: ['027', '028', '029'] },
  josef: { o: [HE, ['Dothan|35.24', 'Dotan', 'Dothan', 'דותן'], GO], r: ['031', '034'] }, 'jaakow-aegypten': { o: [BS, GO], r: ['035'] }, unterdrueckung: { o: [RA], r: ['039', '040'] }, 'auszug-e': { o: [RA, ['Succoth|32.099', 'Sukkot', 'Succoth', 'סוכות'], [[32.24, 30.585], 'Etam', 'Etham', 'אתם'], [[32.31, 30.69], 'Schilfmeer', 'Sea of Reeds', 'ים סוף'], ['Elim|32.916', 'Elim', 'Elim', 'אילם'], [[33.47, 28.81], 'Refidim', 'Rephidim', 'רפידים'], ['Mount Sinai|33.973', 'Sinai', 'Mount Sinai', 'הר סיני']], r: ['K1', 'K2', 'K3', '042', '043'] },
  nechemja: { o: [J] },
  // Makkabäer bis Jawne
  'seleukiden-e': { o: [[[35.694, 33.248], 'Paneas (Banjas)', 'Paneas (Banias)', 'פמיאס'], J] },
  'rafia': { o: [[[34.24, 31.288], 'Rafiach', 'Raphia', 'רפיח']] },
  'tempel-geraubt': { o: [J] },
  'entweihung': { o: [J, [[35.0, 31.93], 'Modiin', 'Modiin', 'מודיעין']] },
  'jehuda-makkabi': { o: [[[35.0, 31.93], 'Modiin', 'Modiin', 'מודיעין'], [[34.989, 31.839], 'Emmaus', 'Emmaus', 'אמאוס'], [[35.095, 31.589], 'Bet-Zur', 'Beth-zur', 'בית צור'], J] },
  'chanukka': { o: [J, [[35.095, 31.589], 'Bet-Zur', 'Beth-zur', 'בית צור']] },
  'nikanor': { o: [[[35.21, 31.835], 'Adasa', 'Adasa', 'חדשה']] },
  'elasa': { o: [[[35.195, 31.895], 'Elasa', 'Elasa', 'אלעשה']] },
  'michmasch': { o: [[[35.277, 31.872], 'Michmas', 'Michmash', 'מכמש']] },
  'jonatan-makk': { o: [[[35.277, 31.872], 'Michmas', 'Michmash', 'מכמש'], J] },
  'jonatan-priester': { o: [J] },
  'schimon-makk': { o: [J, [[34.919, 31.859], 'Geser', 'Gezer', 'גזר'], [[34.753, 32.054], 'Jafo', 'Joppa', 'יפו']] },
  'unabhaengig': { o: [J, [[34.919, 31.859], 'Geser', 'Gezer', 'גזר']] },
  'volksversammlung': { o: [J] },
  'hyrkanos1': { o: [J, [[35.794, 31.718], 'Madaba', 'Madaba', 'מידבא'], [[34.898, 31.593], 'Marescha', 'Mareshah', 'מרשה'], SO] },
  'aristobul1': { o: [J] },
  'schomron-107': { o: [SO] },
  'jannai': { o: [J, [[34.464, 31.504], 'Asa', 'Gaza', 'עזה'], [[35.678, 32.656], 'Gadara', 'Gadara', 'גדר']] },
  'jannai-krieg': { o: [J] },
  'schlomzion': { o: [J] },
  'aristobul2': { o: [J, [[35.462, 32.086], 'Alexandreion', 'Alexandrium', 'אלכסנדריון']] },
  'bruderkrieg': { o: [J] },
  'pompejus': { o: [J] },
  'hyrkanos2': { o: [J] },
  'parther': { o: [J] },
  'antigonos': { o: [J] },
  'herodes-galil': { o: [[[35.279, 32.753], 'Zippori', 'Sepphoris', 'ציפורי']] },
  'herodes-37': { o: [J] },
  'herodes-k': { o: [J, [[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה'], SO] },
  'actium': { o: [J] },
  'caesarea': { o: [[[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה']] },
  'herodes-tempel': { o: [J] },
  'herodes-tod': { o: [[[35.435, 31.852], 'Jericho', 'Jericho', 'יריחו'], [[35.241, 31.666], 'Herodion', 'Herodium', 'הרודיון']] },
  'archelaos': { o: [J] },
  'zensus': { o: [[[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה'], J] },
  'statthalter1': { o: [[[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה']] },
  'pilatus': { o: [[[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה'], J] },
  'statthalter2': { o: [[[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה']] },
  'agrippa1': { o: [J, [[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה']] },
  'statthalter3': { o: [[[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה']] },
  'tiberias': { o: [[[35.541, 32.772], 'Tiberias', 'Tiberias', 'טבריה']] },
  'caligula-e': { o: [J, [[35.541, 32.772], 'Tiberias', 'Tiberias', 'טבריה']] },
  'aufstand1': { o: [J, [[34.891, 32.5], 'Caesarea', 'Caesarea', 'קיסריה']] },
  'churban2': { o: [J] },
  'jawne': { o: [[[34.746, 31.866], 'Jawne', 'Yavneh', 'יבנה']] },
  jerowam2: { o: [SO, ['Dan|35.652', 'Dan', 'Dan', 'דן']] },
  einzug: { o: [['Jericho|35.445', 'Jericho', 'Jericho', 'יריחו']], r: ['054', '055', '056', '061', '064'] }, merenptah: { o: [TH] },
  // Richter
  philister: { o: [['Ashkelon|34.546', 'Aschkelon', 'Ashkelon', 'אשקלון'], ['Gaza|34.464', 'Asa', 'Gaza', 'עזה'], ['Ekron|34.852', 'Ekron', 'Ekron', 'עקרון']] },
  otniel: { o: [['Debir|35.015', 'Dewir', 'Debir', 'דביר']], r: ['066'] }, ehud: { o: [['Jericho|35.445', 'Jericho', 'Jericho', 'יריחו']], r: ['067'] }, gideon: { o: [['Succoth|35.621', 'Sukkot', 'Succoth', 'סוכות']], r: ['069'] }, debora: { o: [['Mount Tabor|35.393', 'Tawor', 'Mount Tabor', 'הר תבור']], r: ['068'] }, awimelech: { o: [SI], r: ['070'] },
  schimschon: { o: [['Gaza|34.464', 'Asa', 'Gaza', 'עזה']], r: ['072'] }, jiftach: { o: [['Mizpah|35.777', 'Mizpa in Gilad', 'Mizpah in Gilead', 'מצפה גלעד']], r: ['071'] },
  afek: { o: [['Aphek|34.93', 'Afek', 'Aphek', 'אפק'], ['Shiloh|35.29', 'Schilo', 'Shiloh', 'שילה']], r: ['077', '078'] }, schmuel: { o: [['Ramah|35.232', 'Rama', 'Ramah', 'רמה']], r: ['080', '079'] },
  // Königszeit
  schaul: { o: [['Gibeah|35.231', 'Giwa', 'Gibeah', 'גבעה']], r: ['081', '082', '083', '089'] }, david: { o: [HE], r: ['090', '087', '088'] }, 'isch-boschet': { o: [['Mahanaim|35.687', 'Machanajim', 'Mahanaim', 'מחניים'], HE], r: ['090'] }, 'jerusalem-david': { o: [J], r: ['091', '093'] }, tempelbau: { o: [J], r: ['100', '102'] },
  schlomo: { o: [J, ['Ezion-geber|34.86', 'Ezjon Gewer', 'Ezion-geber', 'עציון גבר']], r: ['103', '104', '100'] }, teilung: { o: [SI, J], r: ['107a'] }, 'schischak-e': { o: [ME, J], r: ['110'] }, bascha: { o: [['Tirzah|35.338', 'Tirza', 'Tirzah', 'תרצה']], r: ['111'] }, elijahu: { o: [['Mount Carmel|35.023', 'Karmel', 'Mount Carmel', 'הר הכרמל']], r: ['115', '116', '114'] }, elischa: { o: [SO], r: ['122', '126'] },
  karkar: { o: [[[36.33, 35.74], 'Karkar', 'Qarqar', 'קרקר'], RG], r: ['120'] }, mescha: { o: [['Dibon|35.777', 'Diwon', 'Dibon', 'דיבון']], r: ['125', '124'] }, jehoschafat: { o: [J, ['Engedi|35.383', 'En-Gedi', 'En-gedi', 'עין גדי']], r: ['123'] }, 'jehu-e': { o: [RG, ['Jezreel|35.328', 'Jisreel', 'Jezreel', 'יזרעאל']], r: ['132'] }, 'joasch-e': { o: [SO, KA] }, jerowam2: { o: [SO], r: ['137'] },
  'menachem-e': { o: [SO, KA] }, 'krieg-aram': { o: [DA, SO, J], r: ['139'] }, galil: { o: [['Hazor|35.569', 'Chazor', 'Hazor', 'חצור']], r: ['138'] }, 'fall-schomron': { o: [SO], r: ['141', '140'] }, 'sanherib-e': { o: [LA, J], r: ['144'] },
  megiddo: { o: [ME], r: ['148'] }, karkemisch: { o: [KM] }, wegfuehrung1: { o: [J, BA], r: ['149'] }, belagerung: { o: [J], r: ['150'] }, zerstoerung: { o: [J], r: ['151'] }, wegfuehrung3: { o: [['Mizpah|35.216', 'Mizpa', 'Mizpah', 'מצפה'], BA], r: ['151g'] }, rueckkehr: { o: [BA, J] },
  // Zweiter Tempel
  'alexander-e': { o: [['Tyre|35.196', 'Zor (Tyros)', 'Tyre', 'צור'], ['Gaza|34.464', 'Asa', 'Gaza', 'עזה']] }, seleukidisch: { o: [BA] }, septuaginta: { o: [AL] }, garizim: { o: [['Mount Gerizim|35.273', 'Gerisim', 'Mount Gerizim', 'הר גריזים']] }, qumran: { o: [[[35.459, 31.741], 'Qumran', 'Qumran', 'קומראן']] }, elephantine: { o: [['Syene|32.9', 'Elephantine', 'Elephantine', 'יב']] },
  jesus: { o: [[[35.297, 32.702], 'Nazareth', 'Nazareth', 'נצרת'], [[35.575, 32.881], 'Kfar Nachum', 'Capernaum', 'כפר נחום']] }, helena: { o: [[[44.009, 36.191], 'Arbela (Adiabene)', 'Arbela (Adiabene)', 'ארביל'], J] }, paulus: { o: [[[34.895, 36.917], 'Tarsos', 'Tarsus', 'טרסוס'], [[36.16, 36.2], 'Antiochia', 'Antioch', 'אנטיוכיה']] },
  masada: { o: [[[35.353, 31.316], 'Masada', 'Masada', 'מצדה']] },
  // Mischna und Talmud
  diaspora: { o: [[[21.86, 32.82], 'Kyrene', 'Cyrene', 'קירנה'], AL, [[33.9, 35.18], 'Salamis (Zypern)', 'Salamis (Cyprus)', 'סלמיס']] }, 'bar-kochba': { o: [BE, [[35.241, 31.666], 'Herodion', 'Herodium', 'הרודיון'], [[35.387, 31.46], 'Ein Gedi', 'En Gedi', 'עין גדי']] }, betar: { o: [BE] }, uscha: { o: [[[35.147, 32.799], 'Uscha', 'Usha', 'אושא']] },
  mischna: { o: [[[35.279, 32.753], 'Zippori', 'Sepphoris', 'ציפורי'], [[35.129, 32.702], 'Bet Schearim', 'Bet Shearim', 'בית שערים']] }, buergerrecht: { o: [RO] }, 'raw-e': { o: [SU] }, nehardea: { o: [[[44.08, 33.099], 'Nehardea', 'Nehardea', 'נהרדעא'], [[38.268, 34.55], 'Palmyra', 'Palmyra', 'תדמור']] },
  mailand: { o: [[[9.19, 45.46], 'Mailand', 'Milan', 'מילנו']] }, kalender: { o: [TI] }, jeruschalmi: { o: [TI] }, patriarchat: { o: [TI] }, peros: { o: [MA] }, bavli: { o: [SU] },
  // Saboräer und Geonim
  'mar-sutra': { o: [MA] }, 'dhu-nuwas': { o: [[[44.403, 14.21], 'Zafar (Himjar)', 'Zafar (Himyar)', 'ט׳פאר']] }, novelle146: { o: [[[28.98, 41.01], 'Konstantinopel', 'Constantinople', 'קונסטנטינופול']] }, mohammed: { o: [[[39.61, 24.47], 'Medina', 'Medina', 'אל־מדינה']] }, maamun: { o: [BG] }, siddur: { o: [SU] },
  kalenderstreit: { o: [J, BG] }, aleppo: { o: [TI, [[37.16, 36.2], 'Aleppo', 'Aleppo', 'חלב']] }, iggeret: { o: [BG, [[10.1, 35.68], 'Kairuan', 'Kairouan', 'קירואן']] }, mainz: { o: [[[8.27, 50], 'Mainz', 'Mainz', 'מגנצא']] }, 'hai-e': { o: [BG] },
  // Funde: zuerst der Fundort, danach der Ort, von dem der Text handelt
  'f-benihasan': { o: [[[30.88, 27.93], 'Beni Hasan', 'Beni Hasan', 'בני חסן', 'f']] }, 'f-chusobek': { o: [[[31.92, 26.18], 'Abydos', 'Abydos', 'אבידוס', 'f'], SI] }, 'f-hammurabi': { o: [['Susa|48.258', 'Schuschan', 'Susa', 'שושן', 'f'], BA] }, 'f-jericho': { o: [['Jericho|35.445', 'Jericho', 'Jericho', 'יריחו', 'f']] },
  'f-abdicheba': { o: [[[30.9, 27.65], 'Amarna', 'Amarna', 'אל־עמארנה', 'f'], J] }, 'f-seti': { o: [['Beth-shan|35.503', 'Bet-Schean', 'Beth-shean', 'בית שאן', 'f']] }, 'f-heerlager': { o: [[[31.63, 22.34], 'Abu Simbel', 'Abu Simbel', 'אבו סימבל', 'f']] }, 'f-merenptah': { o: [f(TH)] },
  'f-ebal': { o: [['Mount Ebal|35.273', 'Ebal', 'Mount Ebal', 'הר עיבל', 'f']] }, 'f-philister': { o: [[[32.6, 25.72], 'Medinet Habu', 'Medinet Habu', 'מדינת האבו', 'f']] }, 'f-schilo': { o: [['Shiloh|35.29', 'Schilo', 'Shiloh', 'שילה', 'f']] },
  'f-leier': { o: [f(ME)] }, 'f-stufen': { o: [f(J)] }, 'f-achiram': { o: [['Gebal|35.646', 'Gewal (Byblos)', 'Gebal (Byblos)', 'גבל', 'f']] }, 'f-geser': { o: [['Gezer|34.919', 'Geser', 'Gezer', 'גזר', 'f']] }, 'f-schischak': { o: [[[32.658, 25.719], 'Karnak', 'Karnak', 'כרנך', 'f'], ME], r: ['110'] },
  'f-samaria': { o: [f(SO)] }, 'f-hazor': { o: [['Hazor|35.569', 'Chazor', 'Hazor', 'חצור', 'f']] }, 'f-kurkh': { o: [[[40.54, 37.83], 'Kurkh', 'Kurkh', '', 'f'], [[36.33, 35.74], 'Karkar', 'Qarqar', 'קרקר']] }, 'f-mescha': { o: [['Dibon|35.777', 'Diwon', 'Dibon', 'דיבון', 'f']] }, 'f-obelisk': { o: [f(KA), SO] },
  'f-teldan': { o: [['Dan|35.652', 'Dan', 'Dan', 'דן', 'f']] }, 'f-hasael': { o: [[[38.42, 36.85], 'Arslan Tasch', 'Arslan Tash', '', 'f'], DA] }, 'f-deiralla': { o: [['Succoth|35.621', 'Deir Alla', 'Deir Alla', 'דיר עלא', 'f']] }, 'f-sakkur': { o: [[[36.8, 35.91], 'Tell Afis', 'Tell Afis', '', 'f'], ['Hamath|36.75', 'Chamat', 'Hamath', 'חמת']] },
  'f-rimah': { o: [[[42.45, 36.26], 'Tell al-Rimah', 'Tell al-Rimah', '', 'f'], SO] }, 'f-schema': { o: [f(ME)] }, 'f-tiglat': { o: [f(KA)] }, 'f-deportation': { o: [f(KA)] }, 'f-sargon': { o: [[[43.23, 36.51], 'Chorsabad', 'Khorsabad', '', 'f'], SO] },
  'f-mauer': { o: [f(J)] }, 'f-lmlk': { o: [f(LA), HE] }, 'f-schiloach': { o: [f(J)] }, 'f-rampe': { o: [f(LA)] }, 'f-lachisch': { o: [f(NI), LA], r: ['144'] }, 'f-verwalter': { o: [f(J)] }, 'f-prisma': { o: [f(NI), J], r: ['144'] }, 'f-ekron': { o: [['Ekron|34.852', 'Ekron', 'Ekron', 'עקרון', 'f']] },
  'f-asarhaddon': { o: [[[36.68, 37.1], 'Sam’al', 'Sam’al', 'שמאל', 'f']] }, 'f-assurbanipal': { o: [f(NI)] }, 'f-klage': { o: [[[34.67, 31.9], 'Jawne-Jam', 'Yavneh-Yam', 'יבנה־ים', 'f']] }, 'f-amulett': { o: [f(J)] }, 'f-chronik': { o: [BA, J] }, 'f-lachischbrief': { o: [f(LA)] },
  'f-ration': { o: [f(BA)] }, 'f-loewe': { o: [f(BA)] }, 'f-zylinder': { o: [f(BA)] }, 'f-koreschgrab': { o: [[[53.167, 30.194], 'Pasargadae', 'Pasargadae', 'פסרגדה', 'f']] },
};
})();
// Die übrigen Wege aus map/routes.js, nach ihrer Bibelstelle dem passenden Eintrag zugeordnet (r oben: Weg, der gleich gezeichnet wird).
// Ohne eigene Datierung: Dan und Binjamin stehen bei Otniel, weil Ri 18,30 und 20,28 Enkel Mosches und Aharons nennen; Rut bei David, dessen Urgroßmutter sie ist (Rut 4,17–22).
window.CHRONOLOGIE_WEGE = {
  awraham: ['002', '004', '007', '008', '009', '012', '013', '015', '016', '017', '018', '020', '021'], jizchak: ['023', '024'], josef: ['033'], 'jaakow-aegypten': ['036', '037'],
  unterdrueckung: ['041'], wueste: ['046', '047', '048', '049', '050'], einzug: ['053', '057', '059', '060', '062', '063'], otniel: ['073', '074'], schmuel: ['076'], schaul: ['084'],
  david: ['075', '085', '086', '094', '095', '096', '097'], 'jerusalem-david': ['092'], tempelbau: ['099', '101'], schlomo: ['105', '106'],
  teilung: ['107b', '108'], bascha: ['112'], karkar: ['118'], elijahu: ['117', '119', '121'], elischa: ['127', '128', '129', '130'], 'jehu-e': ['131'], 'hasael-norden': ['133'], 'joasch-e': ['134', '135'],
  jerowam2: ['155'], 'usija-krank': ['136'], 'f-sargon': ['142'], 'sanherib-e': ['143', '145'], tunnel: ['146'], rolle: ['147'],
};
