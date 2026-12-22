#!/usr/bin/env python3
"""Gemeinsames Register: Personen, Orte und Dinge mit fester Kennung, daran alle Nachschlagewerke.
Ein Eintrag entsteht aus einem Artikel (Encyclopaedia Judaica, Hamburger), einem Bacher-Kapitel oder einem Löw-Steckbrief;
zugeordnet wird nur, was eindeutig ist (gleiche Art und gleicher Name oder gleiches hebräisches Wort) – Mehrdeutiges bleibt getrennt.
-> register-data.js, tools/register/kennungen.tsv (vergebene Kennungen bleiben für immer gleich).   Aufruf: python3 tools/register/build.py"""
import collections,gzip,json,os,re,subprocess,sys,unicodedata
HERE=os.path.dirname(os.path.abspath(__file__)); APP=os.path.join(HERE,'..','..'); sys.path.insert(0,HERE)
D=json.loads(subprocess.check_output(['node',os.path.join(HERE,'daten.cjs')]))
def dic(i): return json.load(gzip.open(f'{APP}/bundled/dict/{i}.json.gz'))
EJ,H1,H2,H3='0a08d56b8c91','400f4b85d271','81da38b78f57','f8c81259efeb'; KR,LO='a165571fb5cb','1642ad43f5b7'
ej=dic(EJ); TJ=json.load(open(f'{HERE}/judaica-typen.json')); TYP=TJ['t']; JL=TJ['l']; assert len(TYP)==len(ej['heads'])
ORT=PER=None
src=open(f'{HERE}/typen.py',encoding='utf-8').read(); exec('\n'.join(l for l in src.split('\n') if re.match(r'(ORT|PER)=',l)))
AUS=re.compile(r'^(Jesus|Johannes|Bar-Jesus|Apollos|Abendmahl|Antichrist|Christent|Christen\b|Apostel|Apostolische|Apokalypse Joh|Evangeli|Jakobus|Judas Isch|Kirchenv)')
text=lambda h:re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',h)).strip('\u200e ')
# ---------- Namen vergleichbar machen ----------
VAR={}
for z in '''jochanan yochanan johanan|josua yehoshua jehoschua josue joschua jehoshua|jehuda yehudah yehuda juda|simon shimon simeon schimon schimeon|eleasar elazar elasar eleazar|elieser eliezer|jose yose josse jossi josi yosi yossi yosei|isaak yitzchak yitzhak jizchak isak|ismael yishmael jischmael|jakob yaakov jacob yaakob|nathan natan|josef yosef joseph|samuel shmuel|akiba akiva akiwa|chija chiyya hiyya chiya|sera zeira seera zera zeera|mose moshe moses|salomo shlomo|elijahu eliyahu elia elija elias|chiskija chizkiyah hiskia hiskija|levi levy lewi|tarfon tarphon|mattitja matya mattja|jesaja jeschajahu jeschaja|jeremia yirmeyah jirmeja|sacharja secharja zechariah zacharias|nehemia nechemja nechemiah nehemja|chananja hananja chananyah chananiah|jannai yannai janai|jona yonah jonas|bileam balaam|pinchas pinehas pinhas|hosea hoschea|tobia tobija|obadja abdias|aaron ahron aharon|benjamin binyamin|menachem menahem|ascher asser|rebekka rebecca ribka|rahel rachel|esra ezra|ezechiel jecheskel hesekiel|josia joschija josija|jojakim jehojakim|abbaje abbaja abaye abaji|jesaja jesaia|elijahu eliahu|elischa elisa|hiob jjob ijob|habakuk chabakkuk chabakuk|noach noah|henoch chanoch|schet seth|schem sem|chebron hebron|korach korah|nachum nahum|nachor nahor|simson schimschon|meir mair|schammai samai|issachar isaschar jissachar|beerscheba berseba beerseba|ajjalon ajalon|jafet japheth jefet jephet|ischai isai|rechabeam rehabeam|jehojachin jojachin|jehoachas joahas|jehoasch joas|nathan natan|maimonides rambam|schemaja semaja|abtalion abtaljon|schimi simi|askalon aschkelon ascalon|aschdod asdod|dotan dothan|hananel chananel|jochebed jokhebed|mirjam miriam|goliat goliath|abigdor avigdor|josafat jehoschafat josaphat'''.split('|'):
    w=z.split(); 
    for x in w: VAR[x]=w[0]
TIT={'rabbi','rebbi','ribbi','r','rab','rav','rabban','raw','rabbenu','rabb'}; BEN={'ben','bar','b','ibn','sohn','bat','be'}; WEG={'des','der','the','of','aus','von','d'}
def flach(s):
    s=s.replace('ß','ss'); s=unicodedata.normalize('NFD',s); return ''.join(c for c in s if not unicodedata.combining(c)).lower()
def laut(w):
    w=VAR.get(w,w)
    for a,b in (('tsch','c'),('sch','$'),('sh','$'),('ph','f'),('th','t'),('kh','x'),('ch','x'),('ck','k'),('tz','z'),('ts','z'),('q','k'),('c','k'),('ae','a'),('oe','o'),('ue','u'),('y','j'),('w','b'),('v','b'),('ie','i'),('ee','e'),('aa','a'),('oo','o')): w=w.replace(a,b)
    w=re.sub(r'(?<=[aeiou])h(?![aeiou])','',w); return re.sub(r'([^b])\1',r'\1',w)
def key(n):
    n=re.sub(r'\([^)]*\)','',n); t=[x for x in re.split(r"[^a-z$]+",flach(n).replace("'",'').replace('’','')) if x]
    out=[]
    for x in t:
        if x in TIT or x in WEG: continue
        out.append('|' if x in BEN else laut(x))
    return ' '.join(out)
FIN=str.maketrans('ךםןףץ','כמנפצ')
def cons(h): return re.sub(r'[^א-ת ]','',unicodedata.normalize('NFD',h)).translate(FIN).strip()
def hkey(h): # hebräischer Name ohne Titel, בר = בן, Schluss-ה = -א
    w=[x for x in cons(h).split() if x not in('רבי','רב','רבנ','ר')]; w=['בנ' if x in('בר','ברבי') else x for x in w]
    return ' '.join(re.sub('ה$','א',x) for x in w)
KLASSE={'p':'p','s':'p','b':'p','w':'p','o':'o','d':'d'}
class N: pass
nodes=[]; quelle={}
def neu(art,name,he,sorte,q):
    n=N(); n.a=art; n.n=name; n.he=list(dict.fromkeys(he)); n.s=sorte; n.al=[]; n.e=[]; n.h=[]; n.b=None; n.r=None; n.l=None; n.p=None; n.k=[]; n.w=[]; n.t=[]; n.q=q; nodes.append(n); return n
HEB=re.compile('[א-ת]')
def teile(hs):
    he=[x for x in hs if HEB.search(x) and not re.search(r'(^|\s)(בר|בן|בריה)$',x.strip()) and cons(x) not in('רב','רבי','ר')]
    return [x for x in hs if not HEB.search(x)],he
# ---------- 1. Judaica ----------
verw=[]; vonk={}
for i,(hs,t) in enumerate(zip(ej['heads'],TYP)):
    de,he=teile(hs)
    if not de or AUS.match(de[0]): continue
    if t=='v': verw.append((i,de[0],he)); continue
    n=neu(KLASSE[t],de[0],he,t,f'ej:{de[0]}'); n.e.append(i); vonk[i]=n
idx=collections.defaultdict(list); hix=collections.defaultdict(list)
def eintragen(n,name): 
    k=key(name)
    if k and n not in idx[(n.a,k)]: idx[(n.a,k)].append(n)
def hebr(n,h):
    k=hkey(h)
    if len(k)>1 and n not in hix[(n.a,k)]: hix[(n.a,k)].append(n)
for n in nodes:
    eintragen(n,n.n)
    if ',' in n.n and n.a=='p' and not re.search(r', (Sohn|Tochter|Vater|Schwiegervater)',n.n):
        a,b=n.n.split(',',1); eintragen(n,b.strip()+' '+a)
    for h in n.he: hebr(n,h)
# Verweisartikel („LOUVAIN s. Loewen“) werden Namensform des Ziels, wenn es wirklich derselbe Name ist
# Konsonantengerüst: ist der deutsche Name nur die Umschrift des hebräischen Wortes (Ahaba = אהבה)?
GER=dict(zip('אבגדהוזחטיכלמנסעפצקרשת',['','b','g','d','','','z','k','t','','k','l','m','n','s','','f','z','k','r','s','t']))
def geruest_he(h): return re.sub(r'(.)\1',r'\1',''.join(GER.get(c,'') for c in cons(h)))
def geruest_de(n): return re.sub(r'(.)\1',r'\1',re.sub(r'[aeiouj| ]|h$','',key(n)).replace('x','k').replace('$','s').replace('p','f').replace('h',''))
def umschrift(n,h): a=geruest_he(h); return len(a)>1 and a==geruest_de(n)
aehn=lambda a,b:bool(a and b) and (a[:3]==b[:3] or a.split()[0]==b.split()[0] or __import__('difflib').SequenceMatcher(None,a,b).ratio()>.62)
nv=0
kopf2={}
for i,h in enumerate(ej['heads']): kopf2.setdefault(flach(h[0]),i)
for i,name,he in verw:
    m=re.search(r'<a class="dref" data-q="([^"]+)"',ej['html'][i])
    if not m: continue
    import html as _h
    j=kopf2.get(flach(_h.unescape(m.group(1)))); n=vonk.get(j)
    if n and aehn(key(name),key(n.n)):
        n.al.append(name); eintragen(n,name); nv+=1; n.e.append(i)
        for h in he: hebr(n,h)
# ---------- 2. Hamburger ----------
def sorte(t):
    x=re.sub(r'\([^()]*\)','',t); z=re.split(r'(?<=[a-zäöüß]{5})\.\s|;|:',x)[0][:170]
    o=re.search(ORT,z); p=re.search(PER+r'|\b(?:[Gg]esetzeslehrer|Volks-\s?und Gesetzeslehrer|Hoherpriester|Stammes?fürst|Nachkomme|Heerführer|Amora|Tana|Tanaim?|Talmudgelehrter)\b',z)
    if o and (not p or o.start()<p.start()): return 'o'
    if p and p.start()<70: return 'p'
    return 'd'
# Art der Hamburger-Artikel, nach Durchsicht der ganzen Liste berichtigt (Band, Stichwörter)
HAND={}
for v,t,l in ((1,'p','Abednego|Abiel|Abisag|Adonibesek|Adonizedek|Ahaliab|Ahasveros|Ahitophel|Amon|Boas|Calcol|Casbi|Chimeham|Debora|Dathan|Doeg|Ebedmelech|Enos|Esra|Ethan|Eva|Hagar|Hananja|Hiskia|Hobab|Hophni|Hulda|Husai|Jecheskel|Jedithun|Jeremia|Jesaia|Jjob|Joahas|Joas|Jojachin|Jojakim|Jonadab|Jonathan|Josua|Jozadak|Isboseth|Maleachi|Menahem|Micha|Nebukadnezar|Nebusaradan|Necho|Nehemia|Obadja|Obededom|Omri|Paschur|Rahab|Rehabeam|Rizpah|Sacharia|Samuel|Sanballat|Sarah|Sared|Sebul|Simri|Simson|Thirhaka|Jithro|Gideon|Kain|Ascher'),
 (1,'o','Achor|Akrabim|Arabien|Aroer|Asdod|Ataroth|Bacha|Beroth|Bethaven|Bethdiblathaim|Beth-hamerchak|Davids Stadt|Damaskus|Diblathaim|Disahab|Eichgrund|Ezeon Geber|Garisim|Genezareth|Harada|Hinnom|Jephtael|Jerusalem|Jisreel|Reich Juda|Kades|Kidron|Kirjath jearim|Kirjoth|Kison|Libyen|Magdala|Mesopotamien|Michmasch|Migdol|Mittelmeer|Moria|Nahal Kana|Niniveh|No|Parvaim|Philistäa|Phönizien|Penuel|Sebarim|Salzmeer|Samaria|Sanoah|Sarepta|Siloah|Sinai|Sorek|Thadmor|Thimnath Serach|Tigris|Uphas|Ur|Zebaim-Thal|Askalon|Assur|Dedan|Edom|Lechi|Lud|Megiddo|Moab|Midian|Ophir|Pathros|Rothes Meer|Uz|Zaanaim|Palästina|Canaan|Dora|Tharschisch|Gaas'),
 (1,'d','Ab|Arzt|Dagon|Dodanim|Geist Gottes|Gnade|Käse|Kebsweib|Kenas|Kenisiter|Landpfleger|Melecheth|Merodach|Namen|Pfau|Satan|Spiele|Sprache|Zelt|Adramelech|Ajin|Alraun|Asasel|Bach|Barfuß|Barmherzigkeit|Blasen|Bor hasira|Cherub|Fischfang|Gasse|Gibeoniter|Kameel|Leber|Leuchter|Leviten|Manna|Meer|Meni|Nußbaum|Sabbatweg|Strauß|Zuflucht|Obel|Samaritaner|Licht|Egel|Assuri|Rabsake|Tigris-Euphrat'),
 (2,'p','Agrippa II|Alexander der Große|Antiochus|Antoninus|Ariston|Barkochba|Chalephtha R|Chanina|Chia R|Choni Maagal|Gamaliel I|Hadrian|Hyrkan I|Janai|Janes|Jason|Jason aus Cyrene|Jehuda|Jochanan R|Jose R|Jose Sohn Joeser|Josephus Flavius|Onias|Honja|Philo der Philosoph|Rabh|Semaja|Simon ben Asai|Simon ben Gamliel I|Titus|Akyles|Ablat'),
 (2,'o','Achaja|Achbara|Afrika|Alexandrien|Amatho|Antipatris|Ardiska|Asien|Bagdal de Jo|Barnez|Be Cubi|Be Tarpha|Bene Berak|Berur Chail|Beth Coseba|Beth Hini|Beth Mamal|Beth Scheri|Bikath be Tarpha|Cäsarea Philippi|Chamtha|Charob|Darom|Emmaus|Gabalene|Gabara|Galia|Gischala|Kappadozien|Mesene|Modein|Nazareth|Neapolis|Nehardea|Sambation|Sephoris|Agdena'),
 (2,'d','Bekehrung|Bußfertiger|Geist|Lehrer|Mizwa|Schüler|Talmudlehrer|Tanaim|Wechsler|Familie|Finster|Schema'),
 (3,'p','Aristeas|Aristobul|Abarbanel, Isaak|Abba Mari ben Moses ben Joseph Hajarchi|Abraham Ibn Esra|Abraham ben David, Rabed|Abraham Ibn Daud Halevi|Aharon ben Elia|Albo Joseph|Alfasi Isaak ben Jakob|Asaria de Rossi|Bachja, auch Bechai ben Joseph Ibn Pakuda oder Bakoda.|Chajug (Chajudsch), Jehuda ben David|Chivi Albalchi|David ben Mervan Almokamez|Dunasch Adonim ben Tamim|Duran|Elia Baschiatzi|Elia Levita|Gabirol oder Gebirol|Gerson (richtig Gerschom) ben Jehuda|Jakob Ibn Gau|Jehuda Halevi, vollständig Jehuda ben Samuel Halevi|Jona Ibn Ganach|Joseph ben Abraham Haroeh Albazier|Joseph Kimchi|Joseph Nassi|Kalir, Kaliri, Elasar Kalir|Kalonymos ben Kalonymos ben Meir|Kaspi Joseph ben Abba Mari|Kimchi Moses, Moses Kimchi ben Joseph Kimchi|Levi ben Gerson|Maimonides, Moses ben Maimon|Meir ben Baruch aus Rothenburg an der Tauber.|Meir ben Todros Halevi Abulafia aus Burgos in Toledo.|Menachem ben Saruk|Mendelssohn Moses|Mose Ibn Esra aus Granada|Nachmanides oder Nachmani, Mose ben Nachman|Rappaport Salomo Jehuda Loeb|Raschi|Saadja Gaon|Sahal ben Mazliach Hakohen|Salomo ben Adereth|Samuel ben Joseph Ibn Nagdela, auch Ibn Nagrela, kürzer: Samuel Hanagid, oder Samuel Halevi|Samuel ben Meir'),
 (3,'o','Cypern'),(3,'d','Blitz|Abinu Malkenu|Chiliasmus|Gesetz und Prophetentum|Dissentirender Gelehrter|Gründe des Gesetzes|Sabbatgottesdienst, Sabbatgebete|Vorbeter|Genügsamkeit|Parsismus und Judentum|Religionspfleger|Schönheit|Sekte der Karäer|Allegorie, Allegoriker, Symboliker|Staat, Staatsgemeinde')):
    for h in l.split('|'): HAND[(v,h)]=t
# derselbe Name in Judaica und Hamburger verschieden angesetzt (Hamburger-Stichwort -> Judaica-Stichwort)
# bei der Durchsicht als falsch erkannt: gleiches hebräisches Wort oder ähnlicher Name, aber etwas anderes
NICHT={(3,'Ebel'),(2,'Galia'),(2,'Gophni'),(1,'Bann'),(1,'Dathan'),(1,'Benaja'),(1,'Abisai'),(1,'Räucheraltar'),(1,'Gomorrha'),(2,'Aspamia'),(1,'Assuri'),(1,'Baal-Sebub'),(2,'Kephar Chanan'),(1,'Koriander'),(3,'Glück und Unglück'),(1,'Kameel'),(2,'Hillel'),(1,'Calah'),(1,'Arbeit'),(1,'Sklave'),(2,'Hyrkan I'),(2,'הרקנוס')}
GLEICH={(1,'Canaan'):'Kanaan, Kanaanäer',(2,'Simon ben Asai'):'Ben Asai',(2,'Rabh'):'Abba (Rab)',(2,'Gamaliel I'):'Gamliel I.',(2,'Jochanan R'):'Jochanan',(2,'Ismael R'):'Ismael',(2,'Abbahu'):'Abahu',(2,'Janai R'):'Jannai',(2,'Barkochba'):'Bar-Kochba',(2,'Josephus Flavius'):'Josephus Flavius',(2,'Elisa ben Abuja'):'Elischa ben Abuja',
 (2,'Abaji'):'Abbaje',(2,'Janai'):'Alexander Jannai',(1,'Jecheskel'):'Ezechiel',(1,'Jjob'):'Hiob',(3,'Elia Levita'):'Levita, Elia, Germanus',(3,'Levi ben Gerson'):'Gersonides',(3,'Gabirol oder Gebirol'):'Gabirol, Salomo ben Jehuda ibn',(3,'Abraham Ibn Esra'):'Ibn Esra, Abraham ben Meir',(3,'Mose Ibn Esra aus Granada'):'Ibn Esra, Mose ben Jakob',(3,'Abarbanel, Isaak'):'Abravanel, Don Isaak ben Jehuda',
 (3,'Jehuda Halevi, vollständig Jehuda ben Samuel Halevi'):'Jehuda Halevi',(3,'Albo Joseph'):'Albo, Josef',(3,'Alfasi Isaak ben Jakob'):'Alfassi, Isaak ben Jakob ha-Kohen',(3,'Joseph Kimchi'):'Kimchi, Josef ben Isaak',(3,'Emden Jakob'):'Emden, Jakob Israel ben Zebi Hirsch Aschkenasi',
 (3,'Jakob Tam, deutlicher Jakob ben Meir Tam, genannt Rabenu Tam'):'Jakob ben Meir aus Ramerupt',(3,'Hai oder Haja Gaon'):'Hai ben Scherira',(3,'Luzzato Moses Chajim ben Jakob'):'Luzzatto, Mose Chajim',(3,'Abraham ben David, Rabed'):'Abraham ben David aus Posquières',(3,'Salomo ben Adereth'):'Adret, Salomo ben Abraham',
 (3,'Abraham Ibn Daud Halevi'):'Abraham ibn Daud (David) ha-Levi',(3,'Bachja, auch Bechai ben Joseph Ibn Pakuda oder Bakoda.'):'Ibn Pakuda (Bakoda), Bachja ben Josef ha-Dajjan ha-Sefaradi',(3,'Kaspi Joseph ben Abba Mari'):'Kaspi, Josef',(3,'Aharon ben Elia'):'Aaron ben Elijahu der Karäer',(3,'Aharon ben Joseph'):'Aaron ben Josef',
 (3,'Jehuda ben Elia Hadassi'):'Hadassi, Jehuda ben Elijahu ha-Abel',(3,'Jephet ben Ali Halevi'):'Jafet ben Ali ha-Levi',(3,'Chajug (Chajudsch), Jehuda ben David'):'Chajjudsch, Jehuda',(3,'Bedarschi, auch Bedrassi oder Bedaresi Jedaja Penini'):'Bedersi, Jedaja ben Abraham',(3,'Charisi, Jehuda Salomo ben Charisi, Alcharisi'):'Charisi, Jehuda ben Salomo',
 (3,'Jona Ibn Ganach'):'Dschanach (ibn), Abu al-Walid Merwan',(3,'Duran'):'Duran, Simeon ben Zemach',(3,'Chazaren oder Kozaren'):'Chasaren',(3,'Chasdai Creskas'):'Crescas, Chasdai'}
a_ok=lambda t:bool(re.search(r'Ort|Stadt|Dorf|Flecken|Gegend',t[:200]))
def finde(art,des,hes,streng=False,band=0):
    """genau ein Eintrag gleicher Art; erst nach dem Namen, dann nach dem hebräischen Wort"""
    c=[]
    for x in des:
        for n in idx.get((art,key(x)),()):
            if n not in c: c.append(n)
    ch=[]
    for h in hes:
        for n in hix.get((art,hkey(h)),()):
            if n not in ch: ch.append(n)
    # Hamburger I behandelt die Bibel, II den Talmud: „Samuel“ ist dort der Prophet, hier der Amoräer
    if art=='p' and band in(1,2):
        nicht='sw' if band==1 else 'b'; c=[n for n in c if n.s not in nicht]; ch=[n for n in ch if n.s not in nicht]
        w=sorted((n for n in c if n.s==('b' if band==1 else 's') and n.e),key=lambda n:-JL[n.e[0]])
        if w and len(c)>1 and (len(w)==1 or JL[w[0].e[0]]>=4*max(1,JL[w[1].e[0]])): return w[0]
    if len(c)==1: 
        # widersprechen sich die hebräischen Namen, ist es ein anderer
        if hes and c[0].he and not ch and not any(set(hkey(a).split())&set(hkey(b).split()) or hkey(a)[:2]==hkey(b)[:2] for a in hes for b in c[0].he): return None
        return c[0]
    if len(c)>1:
        g=[n for n in c if n in ch]
        if len(g)==1: return g[0]
        g=[n for n in c if any(flach(n.n)==flach(x) for x in des)]
        return g[0] if len(g)==1 and not streng else None
    if len(ch)==1 and art!='p' and any(umschrift(ch[0].n,h) for h in hes if hkey(h) in {hkey(x) for x in ch[0].he}): return ch[0]
    if len(ch)==1 and any(aehn(key(x),key(ch[0].n)) for x in des): return ch[0]
    return None
st=collections.Counter()
for v,i in enumerate((H1,H2,H3),1):
    d=dic(i)
    offen=collections.defaultdict(list)
    for k,hs in enumerate(d['heads']):
        de,he=teile(hs); t=text(d['html'][k])
        if not de: continue
        siehe=len(t)<200 and re.search(r'\bs(?:iehe|\.)[ :]',t)
        if siehe: st['H siehe']+=1; continue
        if AUS.match(de[0]): continue
        a=HAND.get((v,de[0])) or ('o' if re.match(r'(Kephar|Kefar|Beth?|Hazar) ',de[0]) and a_ok(t) else sorte(t[len(de[0]):]))
        fest=GLEICH.get((v,de[0])); fl=[x for x in nodes if x.e and fest and x.n==fest and x.s!='w']
        if fest and not fl: print('GLEICH ohne Ziel:',de[0],fest)
        n=max(fl,key=lambda x:JL[x.e[0]]) if fl else None if (v,de[0]) in NICHT else finde(a,de[:1],he,band=v) or (finde(a,de[1:3],he,True,v) if v<3 and (v,de[0]) not in NICHT else None)
        # Artbestimmung unsicher: gleicher Name und nur ein Eintrag überhaupt
        if not n and a=='d' and (v,de[0]) not in NICHT:
            for b in 'op':
                x=finde(b,de[:1],he,True,v)
                if x and aehn(key(de[0]),key(x.n)) and he and x.he and set(map(hkey,he))&set(map(hkey,x.he)): n=x; break
        if n: st['H zugeordnet']+=1
        else:
            n=neu(a,de[0],he,'b' if a=='p' and v==1 else 's' if a=='p' and v==2 else a,f'h{v}:{de[0]}'); eintragen(n,de[0]); st['H neu']+=1
            for h in he: hebr(n,h)
        n.h.append([v,k]); 
        for h in he:
            if h not in n.he: n.he.append(h); hebr(n,h)
# ---------- 3. Gelehrte: Bacher und Sefaria ----------
bhe=collections.defaultdict(list)
for h,i in D['bacher']['he']: bhe[i].append(h)
for i,(name,_,refs) in enumerate(D['bacher']['p']):
    if name.startswith('Von '): continue
    k=key(name); vat='|' in k; c=[n for n in idx.get(('p',k),()) if vat==('|' in key(n.n)) and n.s in 'sw' or (n.s=='p' and '|' in k)]
    if len(c)!=1 and bhe[i]:
        hk={hkey(h) for h in bhe[i]}; c2=[n for n in (c or nodes) if n.a=='p' and n.s in 'sw' and any(hkey(x) in hk for x in n.he)]; c=c2 if len(c2)==1 else (c if len(c)==1 else [])
    if len(c)>1: c=[]
    if c and c[0].b is None: n=c[0]; st['Bacher zugeordnet']+=1
    elif [n for n in idx.get(('p',k),()) if vat==('|' in key(n.n))]: st['Bacher mehrdeutig']+=1; continue
    else: n=neu('p',name,bhe[i],'s',f'ba:{name}'); eintragen(n,name); st['Bacher neu']+=1
    n.b=i
    for h in bhe[i]:
        if h not in n.he: n.he.append(h)
rk=collections.defaultdict(set); rh=collections.defaultdict(set)
def titel(h): w=cons(h).split(); return 'y' if w and w[0] in('רבי','ר') else 'b' if w and w[0]=='רב' else ''
for i,r in enumerate(D['rabbis']):
    if r[2]: rk[key(r[2].replace(' b. ',' ben '))].add(i)
    for h in [r[1]]+r[4]:
        if h: rh[hkey(h)].add(i)
for n in nodes:
    if n.a!='p' or n.s not in 'sw': continue
    c=set(rk.get(key(n.n),())); ch=set().union(*[rh.get(hkey(h),set()) for h in n.he]) if n.he else set()
    g=c&ch or (c if not ch else set()) or ({i for i in ch if D['rabbis'][i][2] and aehn(key(D['rabbis'][i][2].replace(' b. ',' ben ')),key(n.n)) and len(key(n.n).split())==len(key(D['rabbis'][i][2].replace(' b. ',' ben ')).split())} if not c else set())
    if len(g)>1 and n.he: g={i for i in g if titel(D['rabbis'][i][1])==titel(n.he[0])}
    if len(g)==1:
        i=g.pop(); t=titel(D['rabbis'][i][1]); u=next((titel(h) for h in n.he if titel(h)),'')
        if t and u and t!=u: st['Sefaria anderer Titel']+=1; continue
        n.r=i
# von Hand geprüft (Name, Generation, Lehrer): Namen, die mehrere tragen oder die Sefaria anders benennt; bei Gleichnamigen der längste Artikel
FEST={'Akiba':'rabbi-akiva','Abba (Rab)':'rav','Gamliel I.':'rabban-gamliel-hazaken-(i)','Gamliel II':'rabban-gamliel','Abbaje':'abaye','Jochanan':'rabbi-yochanan-b-napacha','Chanina bar Chama':'rabbi-chanina-b-chama','Abahu':'rabbi-abahu',
 'Ismael':'rabbi-yishmael-b-elisha','Huna':'rav-huna','Jannai':'rabbi-yannai','Josef':'rav-yosef-b-chiyya','Ben Asai':'shimon-b-azzai','Ben Soma':'shimon-b-zoma','Chananja (Chanina), Brudersohn des R. Josua':'hananyah','Jeremia':'rabbi-yirmeyah',
 'Elischa ben Abuja':'elisha-ben-abuya','Eleasar Be-R. Simeon':'rabbi-elazar-b-shimon','Ammi':'rabbi-ammi','Chananja (Chanina) ben Chachinai':'rabbi-hananyah-b-hakhinai','Josse bar Chanina':'rabbi-yose-b-chanina','Chanina (Chananja) ben Teradion':'rabbi-hananyah-b-teradyon',
 'Eleasar ha-Modai':'rabbi-elazar-hamodai','Jakob ben Kirschai (Kurschai)':'rabbi-yaakov-b-qorshai','Bar Kappara':'bar-kappara','Elieser ben Hyrkanos':'rabbi-eliezer-b-hyrcanus','Jochanan ben Sakkai':'rabban-yochanan-b-zakkai','Josua ben Chananja':'rabbi-yehoshua-b-hananyah','Hillel':'hillel',
 'Samuel b. Nachman':'rabbi-shmuel-b-nahmani','Nachum aus Gimzô':'nahum-of-gamzo','Pinchas b. Chama':'rabbi-pinehas-b-hama','Jochanan ha-Sandelar':'rabbi-yohanan-hasandlar','Chalaftha aus Kefar Chananja':'rabbi-halafta-of-kefar-hanania','Reuben b. Aristobulos':'rabbi-reuven-b-itztrobeli',
 'Simon aus Schikmona':'rabbi-shimon-hashiqmoni','Nachman b. Isak':'rav-nahman-b-yitzhak','Mathna':'rav-matenah','Simon ben Gamliel I':'rabban-shimon-b-gamliel','Nachman':'rav-nachman-b-yaakov','Eliezer, der Sohn Jose\'s des Galiläers':'rabbi-eliezer-b-r-yose-hagelili','Samuel b. Jizchak':'rabbi-shmuel-b-yitzhak','Simon b. Absalom':'rabbi-shimon-b-avshalom','Hoschaja':'rav-hoshaya'}
rid={r[0]:i for i,r in enumerate(D['rabbis'])}
for h,z in FEST.items():
    c=[n for n in nodes if n.a=='p' and (n.e or n.b is not None or n.h) and n.n==h and n.s!='w' and not (h in('Jeremia','Josef','Ismael') and n.s!='s')]
    if not c or z not in rid: print('FEST ohne Treffer:',h,z,len(c)); continue
    b=max(c,key=lambda n:JL[n.e[0]] if n.e else 0)
    for n in nodes:
        if n.r==rid[z]: n.r=None
    b.r=rid[z]
# zweiter Durchgang: hebräischer Name bei Sefaria Wort für Wort gegen das Konsonantengerüst des deutschen Namens (שמואל בר נחמני = Samuel b. Nachmani)
def gk(k): return tuple('|' if t=='|' else geruest_de(t) for t in k.split())
def gh(h): return tuple('|' if t=='בנ' else geruest_he(t) for t in hkey(h).split())
ANDERE={'Akiba ben Dossa','Chanan bar Josef','Chanan (Chanin) bar Pinchas','Ismael Be-R. Jona','Josef, Sohn des R. Schemaja','Chama bar Busi'} # durchgesehen: gleiches Gerüst, anderer Name
GR=[]; vergeben={n.r for n in nodes if n.r is not None}; hier=collections.defaultdict(set); dort=collections.defaultdict(list)
for i,r in enumerate(D['rabbis']):
    if i in vergeben: continue
    for h in [r[1]]+r[4]:
        h=re.sub(r'\(.*?\)','',h or ''); h=re.sub(r'(^| )דמן |(^| )איש ',' ',re.sub('[\u0591-\u05c7]','',unicodedata.normalize('NFD',h)))
        if h.strip(): hier[gh(h)].add(i)
for n in nodes:
    if n.a=='p' and n.s in 'sw' and n.r is None and n.n not in ANDERE: dort[gk(key(n.n))].append(n)
for g,l in dort.items():
    c=hier.get(g,set())
    if len(l)==1 and len(c)==1 and len(g)>1 and sum(len(x) for x in g if x!='|')>3:
        i=next(iter(c)); t=titel(D['rabbis'][i][1]); u=next((titel(h) for h in l[0].he if titel(h)),'')
        if not(t and u and t!=u): l[0].r=i; st['Sefaria über Gerüst']+=1; GR.append(f"{l[0].n}={D['rabbis'][i][0]}")
dop=collections.defaultdict(list)
for n in nodes:
    if n.r is not None: dop[n.r].append(n)
for l in dop.values(): # mehrere Artikel für denselben Gelehrten: der eigene Artikel geht vor dem bloßen Eintrag im Amoräer-Verzeichnis, sonst offen lassen
    e=[n for n in l if n.s!='w' and n.e] or l
    for n in l:
        if len(e)>1 or n is not e[0]: n.r=None
# ---------- 4. Bibel: Wortkarte des Namens ----------
lk=collections.defaultdict(list); eig=set()
for forms,_ in D['tipnr']:
    for f in forms: eig.add(str(f[2]))
for k,(h,en,de) in D['lemmas'].items():
    if k.split()[0] in eig or re.match('[A-ZÄÖÜ]',de or ''): lk[cons(h)].append((k,en,de))
for n in nodes:
    if not (n.a=='o' or n.s=='b'): continue
    tr=[]
    for h in n.he:
        for k,en,de in lk.get(cons(h),()):
            if any(aehn(key(n.n),key(x)) for x in (en,de) if x): tr.append(k)
    if not tr:
        kn=key(n.n); tr=[k for v in lk.values() for k,en,de in v if kn and kn in (key(de or ''),key(en or ''))] if n.s=='b' else []
    tr=list(dict.fromkeys(tr))
    if tr and n.s=='b' and all(re.match('[a-z]',D['lemmas'][k][1] or 'A') for k in tr): n.a='d'; n.s='d'; continue # kein Name (Licht, Egel)
    if tr:
        rat=lambda k:max(__import__('difflib').SequenceMatcher(None,key(n.n),key(x)).ratio() for x in D['lemmas'][k][1:3] if x)
        b=max(rat(k) for k in tr)
        if n.a!='o' or b>=.7: n.l=sorted((k for k in tr if rat(k)==b),key=lambda x:(len(x),x))[0]
# als Ding eingestufte Artikel, deren hebräisches Wort nur ein biblischer Ort ist (Nob, Lud, Sittim)
on={cons(h) for p in D['places'] for h in re.split('[,;/]',p[2] or '')}
for n in nodes:
    if n.a=='d' and n.he and cons(n.he[0]) in on and lk.get(cons(n.he[0])) and any(umschrift(n.n,h) for h in n.he[:1]): n.a='o'; n.s='o'; n.l=lk[cons(n.he[0])][0][0]
# ---------- 5. Karte ----------
pk=collections.defaultdict(set); ph=collections.defaultdict(set)
for i,p in enumerate(D['places']):
    pk[key(p[0].replace('Beth-','Bet ').replace('-',' '))].add(i)
    for h in re.split('[,;/]',p[2] or ''):
        if cons(h): ph[cons(h)].add(i)
for n in nodes:
    if n.a!='o': continue
    ch=set().union(*[ph.get(cons(h),set()) for h in n.he]) if n.he else set(); c=pk.get(key(n.n),set())
    g=(c&ch) or (ch if len(ch)==1 and any(aehn(key(n.n),key(D['places'][i][0])) for i in ch) else set()) or (c if len(c)==1 and not n.he else set())
    if len(g)==1: n.p=g.pop()
# ---------- 6. Dinge: Krauss (Sachregister), Löw, Kategorien ----------
kr=dic(KR); ks=collections.defaultdict(list)
for k,hs in enumerate(kr['heads']):
    if not HEB.search(hs[0]) and 'Sachregister' in kr['html'][k]: ks[key(hs[0].split(',')[0])].append(k)
di=[n for n in nodes if n.a=='d']
for n in di:
    for x in dict.fromkeys([n.n]+n.al):
        n.k+=[k for k in ks.get(key(x),()) if k not in n.k]
lo=dic(LO); alle=collections.defaultdict(list)
for k,v in D['lemmas'].items(): alle[cons(v[0])].append(k)
for k,hs in enumerate(lo['heads']):
    m=re.match(r'<div class="dl"><b>.*?</b> – ([^<]+)',lo['html'][k]); nm=[x.strip() for x in m.group(1).split(',')] if m else []
    nm=[x for x in nm if len(x)>2]; he=[x for x in hs if HEB.search(x)]
    if not nm: continue
    t=[n for n in di if any(key(n.n)==key(x) for x in nm)]
    if len(t)==1: n=t[0]
    else: n=neu('d',nm[0],he[:4],'d',f'lo:{hs[0]}'); n.al+=nm[1:]; n.k+=[k2 for x in nm for k2 in ks.get(key(x),())]
    n.w.append(k); n.al.append(hs[0])
for n in nodes:
    if n.a!='d': continue
    for h in n.he:
        c=D['cats'].get(cons(h))
        if c and c.get('s') and any(key(D['lemmas'][k][2] or '')==key(x) and re.match('[a-z]',D['lemmas'][k][1] or 'A') for k in alle.get(cons(h),()) for x in [n.n]+n.al) and not c.get('gu') and not c.get('gn') and len(c['s'])==1: n.t.append(c['s'][0][0])
    n.t=list(dict.fromkeys(n.t))[:2]
# Dinge: Wortkarte des biblischen Wortes. Nur Substantive; bei gleich geschriebenen Wörtern entscheidet die Bedeutung (Gabel ≠ Zahn)
def nomen(k):
    p=D['pos'].get(k); return (p is None or p[0]=='N') and re.match('[a-z]',D['lemmas'][k][1] or 'A')
stamm=lambda x:re.sub(r'(en|er|e|n|s)$','',flach(x)).replace('ae','a').replace('oe','o').replace('ue','u').replace('th','t')
OHNE={'Baer (Bähr, Beer, Behr)','Asphalt','Lilie','Katze','Jugend','Agada, Hagada','Leiche','Körper','Blitz','Brandopfer','Salbe','Sage, Legende, Sagenkunde'} # durchgesehen: falsches Wort
for n in nodes:
    if n.a!='d' or n.l is not None or n.n in OHNE: continue
    for h in n.he[:3]:
        c=cons(h)
        if ' ' in c: continue
        al=alle.get(c,()); no=[k for k in al if nomen(k)]
        g=[k for k in no if any(len(stamm(w))>2 and (stamm(w)==stamm(x) or (len(stamm(x))>3 and stamm(x) in stamm(w))) for w in re.split(r'[^\wäöüß]+',D['lemmas'][k][2] or '') for x in [n.n]+[a for a in n.al if len(a)<20])]
        # sonst: das Wort gibt es nur einmal, und der Artikel heißt wie seine Umschrift (Keduscha) oder der Titel nennt genau dieses eine Wort
        if not g and len(al)==1 and no and h==n.he[0] and not umschrift(n.n,h) and n.h and len(n.he)<=2: g=no
        if g: n.l=min(g,key=lambda k:(len(k),k)); break
# von Hand: hebräische Wörter zu einem Ding (woerter.tsv); „=“ dahinter: vieldeutig, nur das Bibelwort, dessen Bedeutung das Ding nennt
# gleich geschriebene Bibelwörter anderer Bedeutung (Ding, deutsche Bedeutung), nach Durchsicht ausgeschlossen
FALSCH={(a,b) for a,l in {'Bart':'Alter','Bad und Badewesen':'Hoffnung','Bund':'Lauge','Gebet':'Fadheit','Gemeinde':'Menstruation|Zeugnis|Zeugnisse|Haufen','Gleichnis':'Herrschaft','Homer':'Wein|Erdharz|Mörtel|Haufen|mit Asphalt überziehen','Jubeljahr':'Bach','Kaddisch':'heilig','Karet':'abschneiden','Kleidung':'Treulosigkeit','Aas':'Torheit','Gerste':'Orkan|Haar',
 'Getränke':'Mundschenk','Gnade':'geschmäht werden|Schande','Kessel':'Frühregen|Dorn','Körper':'verschließen','Krankheit':'Schmuck|Loch','Läufer':'Stück','Oel':'Fett','Riesen':'Halskette','Sabbath':'Aufhören|Sitz','Sauerteig':'Rest|Fleisch','Schiff':'Trauer','Schriften':'Seite','Sklave':'Arbeit','Strauß':'Gier','Straßen':'Schenkel','Wiesel':'Lebensdauer','Wüsten':'Mund',
 'Lohn':'berauschendes Getränk','Blitz':'blitzen','Brandopfer':'Unrecht|Blatt|Anlass|Aufstieg','Erstgeburt':'Frühfeige','Arzneimittel':'Gewürz','Recht':'Richter','Beweis':'Reaja','Elul':'nichtig','Rebhuhn':'Kore','Wiesel':'Lebensdauer|Hulda','Zins':'Rabbit','Weihrauch':'Lebona','Getränke':'Mundschenk|Bewässerung'}.items() for b in l.split('|')}
WT=collections.defaultdict(list); WG=collections.defaultdict(list); zeigt=[]
for l in open(f'{HERE}/woerter.tsv',encoding='utf-8'):
    if l.startswith('#') or '\t' not in l: continue
    a,b=l.rstrip('\n').split('\t'); WT[a]+=[x for x in b.split('|') if x and not x.endswith('=')]; WG[a]+=[x[:-1] for x in b.split('|') if x.endswith('=')]
da=set()
for n in nodes:
    if n.a!='d' or n.n not in WT: continue
    da.add(n.n); n.c=WT[n.n]; n.m=[]
    for h in n.c:
        al=[k for k in alle.get(cons(h),()) if (n.n,D['lemmas'][k][2]) not in FALSCH]; no=[k for k in al if nomen(k)] or [k for k in al if (D['pos'].get(k) or ['N'])[0] in('N','Np')] # Eigennamen (Dagon, Purim) nur, wenn es kein Gattungswort gibt
        n.m+=[k for k in no if k!=n.l and k not in n.m]
    for h in WG[n.n]: n.m+=[k for k in alle.get(cons(h),()) if nomen(k) and k!=n.l and k not in n.m and any(stamm(g.strip())==stamm(n.n) for g in re.split('[,;/]',D['lemmas'][k][2] or ''))]
    if n.l is None and n.m: n.l=n.m.pop(0)
    zeigt.append(f"{n.n}: "+', '.join(f"{D['lemmas'][k][0]} {D['lemmas'][k][2]}" for k in ([n.l] if n.l else [])+n.m))
if '--woerter' in sys.argv: print(' | '.join(GR)); print('ohne Eintrag:',sorted(k for k,v in WT.items() if v and k not in da)); print(' | '.join(zeigt)); sys.argv.remove('--woerter')
# ---------- Kennungen ----------
KF=f'{HERE}/kennungen.tsv'; alt={}
if os.path.exists(KF):
    for l in open(KF,encoding='utf-8'):
        a,b=l.rstrip('\n').split('\t'); alt[b]=a
used=set(alt.values()); zq=collections.Counter()
# Biblische Namen, deren Wort im Tanach sich nicht von selbst fand (Abraham hing nur an Abram, אַבְרָם)
LEMMA={('p','Abraham'):['85','87'],('p','Esau'):['6215'],('d','Pharao'):['6547'],('d','Philister'):['6430'],('d','Israel'):['3478'],('o','Sichem'):['7927'],('p','Lemech (Lamech)'):['3929'],('p','Abel'):['1893'],('p','Hebel'):['1893'],('p','Kain'):['7014 b','7014 a'],('p','Sarah'):['8283','8297'],('o','Jabbok'):['2999'],('o','Succoth'):['5523'],('o','Penuel'):['6439'],
 ('o','Sidon'):['6721'],('o','Moria'):['4179'],('p','Amrafel'):['569'],('o','Kelach'):['3625'],('p','Keniter'):['7017'],('p','Gerson'):['1648'],('p','Korach'):['7141']}
for (a,name),ls in LEMMA.items():
    n=next(n for n in nodes if n.a==a and n.n==name and (n.h or n.e)); n.l=ls[0]; n.m=[*dict.fromkeys(ls[1:]+[k for k in getattr(n,'m',[]) or [] if k not in ls])]
def slug(s):
    s=s.replace('ä','ae').replace('ö','oe').replace('ü','ue').replace('Ä','Ae').replace('Ö','Oe').replace('Ü','Ue').replace('Ł','L').replace('ł','l'); return re.sub('[^a-z0-9]+','-',flach(s)).strip('-')[:60].strip('-') or 'x'
for n in nodes:
    zq[n.q]+=1; q=n.q+(f'#{zq[n.q]}' if zq[n.q]>1 else '')
    if q not in alt:
        b=n.a+':'+slug(n.n); i=b; j=1
        while i in used: j+=1; i=f'{b}-{j}'
        alt[q]=i; used.add(i)
    n.id=alt[q]
open(KF,'w',encoding='utf-8').write(''.join(f'{i}\t{q}\n' for q,i in sorted(alt.items(),key=lambda x:x[1])))
# Bloßer Name im Text → wer damit gewöhnlich gemeint ist (überlieferte Konvention); in der Anzeige als „meist gemeint“ gekennzeichnet
GEMEINT={'רבי אליעזר':'p:elieser-ben-hyrkanos','רבי יהושע':'p:josua-ben-chananja','רבי יהודה':'p:jehuda-be-rabbi-ilai','רבי שמעון':'p:simon-b-jochai','רבי מאיר':'p:mair-r','רבי יוסי':'p:josse-ben-chalafta','רבי עקיבא':'p:akiba','רבי טרפון':'p:tarphon-r','רבי ישמעאל':'p:ismael-2',
 'רבי יוחנן':'p:jochanan-4','ריש לקיש':'p:simon-b-lakisch','רב':'p:abba-rab','שמואל':'p:samuel-2','רבי':'p:jehuda-ha-nassi','רבא':'p:raba','אביי':'p:abbaje','רב יהודה':'p:jehuda-bar-ezechiel','רב הונא':'p:huna','רב חסדא':'p:chisda','רב יוסף':'p:josef-2','רב אשי':'p:aschi','הלל':'p:hillel','שמאי':'p:samai','רבן גמליאל':'p:gamliel-ii'}
nach={n.id:n for n in nodes}
for h,i in GEMEINT.items():
    if i not in nach: print('GEMEINT fehlt:',h,i); continue
    nach[i].g=getattr(nach[i],'g',[])+[h]
def roh(n):
    o={}
    if hasattr(n,'g'): o['g']=n.g
    if n.a=='p' and n.s in 'sw': o['z']=1 # Gelehrter der Mischna- und Talmudzeit
    if getattr(n,'c',None): o['c']=n.c
    if getattr(n,'m',None): o['m']=n.m
    if n.r is not None: # weitere hebräische Schreibungen des Gelehrten (Sefaria), damit der Name im Text gefunden wird
        have={hkey(h) for h in n.he[:4]}; x=[]
        for h in [D['rabbis'][n.r][1]]+D['rabbis'][n.r][4]:
            h=re.sub(r'\s*\(.*?\)','',unicodedata.normalize('NFD',h)); h=re.sub('[\u0591-\u05c7]','',h).strip()
            if ('בנ' in hkey(h).split())!=('|' in key(n.n)): continue # Kurzform ohne Vatersnamen: mehrdeutig
            if h and hkey(h) not in have: have.add(hkey(h)); x.append(h)
        if x: o['s']=x[:6]
    for f in 'ehkwt': 
        if getattr(n,f): o[f]=getattr(n,f)
    if n.h: o['h']=[[v,k,HD[v]['heads'][k][0]] for v,k in n.h]
    if n.k: o['k']=[[k,kr['heads'][k][0]] for k in n.k]
    if n.w: o['w']=[[k,lo['heads'][k][0]] for k in n.w]
    for f in 'brlp':
        if getattr(n,f) is not None: o[f]=getattr(n,f)
    if n.al: o['a']=list(dict.fromkeys(n.al))[:12]
    return [n.id,n.n,n.he[:4],o]
HD={v:dic(i) for v,i in enumerate((H1,H2,H3),1)}
out=[roh(n) for n in nodes]
open(f'{APP}/register-data.js','w',encoding='utf-8').write('// Gemeinsames Register (tools/register/build.py): [Kennung, Name, [hebräisch], {e Judaica, h Hamburger [Band, Nr., Stichwort], b Bacher, r Sefaria-Gelehrte, l Wortkarte, p Kartenort, k Krauss, w Löw, t Kategorie, a Namensformen}]\nwindow.REGISTER='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(nodes),collections.Counter(n.a for n in nodes),dict(st),'Verweise als Namensform',nv)
for f,l in (('h','Hamburger'),('b','Bacher'),('r','Sefaria-Gelehrte'),('l','Wortkarte'),('p','Karte'),('k','Krauss'),('w','Löw'),('t','Kategorie')): print(l,sum(1 for n in nodes if getattr(n,f) not in (None,[])))
print('mit ≥2 Quellen',sum(1 for n in nodes if sum(bool(x) if x!=0 else 1 for x in (n.e,n.h,n.b if n.b is not None else [],n.r if n.r is not None else [],n.l,n.p if n.p is not None else [],n.k,n.w))>1))
if len(sys.argv)>1:
    import random; random.seed(int(sys.argv[1]))
    for f in 'hbrlpkwt':
        c=[n for n in nodes if getattr(n,f) not in (None,[]) and (n.e or f!='h')]
        print('##',f)
        for n in random.sample(c,min(24,len(c))):
            v=getattr(n,f); z={'h':lambda:[text(dic([H1,H2,H3][a-1])['html'][b])[:70] for a,b in v],'b':lambda:D['bacher']['p'][v][0],'r':lambda:(D['rabbis'][v][2],D['rabbis'][v][1],D['rabbis'][v][3]),'l':lambda:D['lemmas'][v],'p':lambda:D['places'][v],'k':lambda:[kr['heads'][x][0] for x in v],'w':lambda:[lo['heads'][x][:2] for x in v],'t':lambda:v}[f]()
            print('  ',n.id,n.he[:2],'→',z)
