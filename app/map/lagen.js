// Lagen im Tübinger Bibelatlas, Blatt B IV 5 (1985) und B IV 6 (1992), wo er anders entscheidet als OpenBible: „Name|Länge“ aus places.js → Name des Vorschlags in der Liste „Mögliche Lage“
window.KARTEN_LAGEN = {
 "Kiriathaim|35.744": "Khirbet el Qureiye",
 "Ramoth-gilead|36.015": "Tall al Husun",
 "Gibbethon|34.866": "Ras Abu Hamid",
 "Nob|35.244": "Ras Tumeim",
 "Zarethan|35.577": "Tell Simadi",
 "Jahaz|35.908": "Er Remeil",
 "Kerioth|35.686": "Aleiyan",
 "Abel-keramim|36.005": "Tall al Umayri",
 "Gibeath-elohim|35.231": "Nabi Samwil",
 "Brook of Egypt|33.806": "Nahal HaBesor",
 "Madon|35.432": "Khirbet Madin"
};
// Name des Ortes oder Landes in assyrischen Inschriften, nach Tübinger Bibelatlas, Blatt B IV 14 und 15 (ohne Längezeichen)
window.KARTEN_ASSYR = {
 "Jerusalem|35.234": "Ursalimmu",
 "Samaria|35.195": "Samerina",
 "Lachish|34.849": "Lakisu",
 "Megiddo|35.184": "Magidu",
 "Dor|34.916": "Duʾru",
 "Ekron|34.852": "Amqarruna",
 "Ashdod|34.658": "Asdudu",
 "Gath|34.847": "Gimtu",
 "Timnah|34.91": "Tamna",
 "Azekah|34.936": "Azaqa",
 "Gezer|34.919": "Gazru",
 "Gibbethon|34.866": "Gabbutunu",
 "Ashkelon|34.546": "Isqaluna",
 "Gaza|34.464": "Ḫazzutu",
 "Joppa|34.753": "Yappu",
 "Aphek|34.93": "Apqu",
 "Bene-berak|34.828": "Banayabarqa",
 "Beth-dagon|34.809": "Bit-Daganna",
 "Acco|35.088": "Akku",
 "Achzib|35.103": "Akzibi",
 "Tyre|35.196": "Ṣurru",
 "Sidon|35.372": "Ṣidunu",
 "Zarephath|35.295": "Ṣariptu",
 "Damascus|36.306": "Dimašqa",
 "Ashtaroth|36.016": "Astartu",
 "Karnaim|36.035": "Qarnina",
 "Hannathon|35.257": "Ḫinatuna",
 "Rumah|35.293": "Aruma",
 "Hamath|36.75": "Ḫamat",
 "Arvad|35.858": "Arwada",
 "Gebal|35.646": "Gubla",
 "Edom|35.604": "Udumu",
 "Moab|35.701": "Maʾab",
 "Rabbah|35.934": "Bit-Ammana"
};
// Name des Ortes in den Briefen von Amarna (14. Jh. v.), nach Tübinger Bibelatlas, Blatt B III 3
window.KARTEN_AMARNA = {
 "Jerusalem|35.234": "Urusalim",
 "Gezer|34.919": "Gazru",
 "Lachish|34.849": "Lakiša",
 "Hazor|35.569": "Ḫaṣura",
 "Megiddo|35.184": "Magidda",
 "Taanach|35.219": "Taḫnaka",
 "Achshaph|35.09": "Akšapa",
 "Ashtaroth|36.016": "Aštartu",
 "Acco|35.088": "Akka",
 "Beth-shan|35.503": "Bitsani",
 "Aijalon|35.024": "Ayaluna",
 "Ashkelon|34.546": "Ašqaluna",
 "Shechem|35.282": "Šakmu",
 "Gaza|34.464": "Ḫazatu",
 "Joppa|34.753": "Yapu",
 "Gath|34.847": "Ginti",
 "Keilah|35.004": "Qiltu",
 "Shunem|35.334": "Šunama",
 "Hannathon|35.257": "Ḫinnatuna",
 "Kenath|36.619": "Qanu",
 "Zaphon|35.577": "Ṣapuma",
 "Gebal|35.646": "Gubla",
 "Arvad|35.858": "Arwada"
};
// Briefe zu Orten, von denen weder COS noch TUAT einen übersetzt (EA-Nummern; „Amarna letters – localities and their rulers“, Wikipedia; Gat: Naʾaman, The Shephelah according to the Amarna Letters)
window.KARTEN_AMARNA_EA = { "Achshaph|35.09": "366, 367", "Hazor|35.569": "227, 228", "Ashtaroth|36.016": "256, 364", "Kenath|36.619": "204", "Gath|34.847": "278–284",
 // EA 248 nennt die Leute von Taḫnaka; EA 296 das Stadttor von Yapu (das Yapu in EA 365 gilt meist als Jafia bei Nazaret); EA 365 Feldarbeit in Šunama; EA 274 die Einnahme von Ṣapuma
 "Taanach|35.219": "248", "Joppa|34.753": "296", "Shunem|35.334": "365", "Zaphon|35.577": "274" };
// Orte, deren Gleichsetzung mit dem Namen in den Briefen umstritten ist
window.KARTEN_AMARNA_UNSICHER = ["Zaphon|35.577"];
