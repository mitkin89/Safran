#!/usr/bin/env python3
"""Art je Judaica-Artikel (p Person, o Ort, d Ding/Begriff, v reiner Verweis) aus dem Artikelanfang.
Braucht die lokalen Quelltexte ($JUDAICA); gespeichert wird nur die Art, kein Text -> judaica-typen.json"""
import json,os,re,sys,collections
J=os.environ.get('JUDAICA','/home/claude/work/judaica'); HERE=os.path.dirname(os.path.abspath(__file__))
A=[a for a in json.load(open(f'{J}/lex/artikel.json',encoding='utf-8')) if a['t']]
heads=json.load(open(f'{J}/lex/roh.json',encoding='utf-8'))['heads']; assert len(A)==len(heads)
ORT=r"(?:[A-Z]?[a-zäöü]*(?:[Ss]tadt|[Ss]tädtchen|[Dd]orf|[Oo]rtschaft|[Ff]lecken|[Pp]rovinz|[Ll]andschaft|[Ii]nsel|[Ff]estung|[Kk]olonie|[Ss]iedlung|[Ff]luß|[Gg]ebirge|[Hh]afen(?:stadt)?|[Rr]epublik|[Gg]ouvernement|[Kk]önigreich|[Hh]erzogtum|[Gg]rafschaft|[Mm]arktflecken|[Oo]ase|[Bb]ezirk|[Rr]uinenstätte|[Kk]urort|[Bb]adeort|[Kk]reis|[Ll]agerstation|[Ll]agerstätte|[Ss]iedelung)|Orte?n?s?|Ortsnamens?|Orten|Städtebund\w*|Berg|Tal|Land|Quelle|Bach|Staat|Gebiet|Ebene|See|Ruine|Wüste|Station|Hügel|Gemeinde)\b"
PER=r"(?:Rabbiner|Rabbi|[Ss]chriftsteller|Dichter|[A-Za-zäöüß-]*(?:gelehrter|dichter|politiker|forscher|historiker|loge|kritiker|ist|iker|arzt|maler|bildhauer|komponist|sänger|händler|schauspieler|drucker|verleger|philosoph|grammatiker|übersetzer|vorsteher|führer|minister|beamter|offizier|richter|anwalt|lehrer|prediger|künstler|musiker|hauer|stecher|astronom|graph|mann|meister|soph|exeget|kabbalist|autor|redakteur|ingenieur|philologe|professor)|Prof\.|Arzt|Maler|Bankier|Tannait|Tannaite|Amoräer|Amora|Amoräerin|Gaon|Exilarch|König|Königin|Hoherpriester|Prophet|Sohn|Tochter|Enkel|Frau|Bruder|Schwester|Gattin|Mutter|Vater|Schüler|Zaddik|Kabbalist|Karäer|Führer|Philanthrop|Orientalist|Gelehrter|Autor|Autorität|Paitan|Papst|Kaiser|Statthalter|Verfasser|Märtyrer|Familie|Rabbinerfamilie|Gelehrtenfamilie|Druckerfamilie|Bibliophile|Mäzen|Apostat|Konvertit|Richter|Stammvater|Prokurator|Feldherr|Held|Komponist|Buchdrucker|Lehrer)\b"
def art(a,h):
    t=re.sub(r'<<S[^>]*>>|\[\[.*?\]\]','',a['t'][0]['txt']); t=re.sub(r'<[^>]+>','',t).strip(); k=a['kopf']
    ges=sum(len(d['txt']) for d in a['t'])
    r=re.sub(r'^\W*'+re.escape(re.sub(r'\s+',' ',k).strip(' ,.'))+r'[,.]?\s*','',re.sub(r'\s+',' ',t))
    if ges<260 and re.search(r'\bs\. ',r[:90]): return 'v'
    r=re.sub(r'\([^()]*\)|\[[^\]]*\]','',r) if not re.match(r'\((?:ca\. |etwa |um |geb|gest|st\. )?\d{3,4}',r) else r
    if re.match(r'\((?:ca\. |etwa |um |geb\. ?|gest\. |st\. )?(?:\d{3,4})',r): return 'p'
    r=r.lstrip(' ,.;:'); z=re.split(r'(?<=[a-zäöüß]{5})\.\s|;',r)[0][:220]
    if re.search(r'\b(?:geb\.|geboren|gest\.|lebte|wirkte)\b',r[:160]): 
        o=re.search(ORT,z[:60]); 
        if not o: return 'p'
    o=re.search(ORT,z); p=re.search(PER,z)
    komma=re.match(r"[^,(]+, [^,]+$",k.strip(' ,')) is not None
    pn=re.search(r'\b(?:BEN|BAR|IBN)\b',k) and not re.match(r'BE[NT]\b',k)
    if o and (not p or o.start()<=p.start()) and not komma and not pn: return 'o'
    if pn or (p and p.start()<(o.start() if o else 999) and (p.start()<45 or komma)): return 'p'
    if re.search(r'Amoräer|Tannait|Exilarch|Truppenführer',z[:130]) and not re.search('Dynastie|Familie',z[:60]): return 'p'
    if re.match(r'(BET|KEFAR|EN|TELL?|EL|GIBEAT|HAR|MIGDAL|BEER|ABEL|BAAL|RAMAT|KIRJAT|GAT|CHAZAR|ARAM)[ -]',k) or re.match(r'[^,]{0,20}(?:Tossef|Jos\. \d|nur (?:Jos|Richt|II?\. (?:Sam|Kön|Chron))|unbekannte Lage)',r): return 'o'
    if re.match(r'(FRANKREICH|ENGLAND|ITALIEN|DEUTSCHLAND|JERUSALEM|LONDON|BERLIN|KANA|GAMALA|BABYLONIEN|ISRAEL,? LAND|GRIECHENLAND|ÄGYPTEN|INDIEN|AMERIKA|BELGIEN|HOLLAND|KANAAN)\b',k): return 'o'
    if re.match(r'(ABRAHAM|DAVID|ELIJAHU|JAKOB|JOSEF|ISAAK|HILLEL|AKIBA|ADAM|AARON|ELISCHA|EZECHIEL|DANIEL|ESRA|ESTHER|HIOB|JESAJA|JONA|JOSUA|KAIN|ABEL|EVA|HENOCH|HAMAN|HERODES|ISMAEL|ESAU|LEA|LOT|JETRO|GIDEON|JEFTA|JEROBEAM|ACHAB|JEHU|HISKIA|JOSIJA|JOSCHIJA|LABAN|HAGAR|BILEAM|BARUCH|BENJAMIN|JUDA|LEVI|ASCHER|DAN|GAD|ISSACHAR|JOCHEBED|JOTAM|GAMLIEL.*|HUNA|JOSEFUS.*|JOSEPHUS.*)\W*$',k) and ges>1500: return 'p'
    if komma and re.search(r'\b(?:geb|gest|Jht|Jhts|seit|wurde)\b',r[:200]) : return 'p'
    if o and o.start()<70: return 'o'
    return 'd'
# nach Durchsicht der 420 längsten Artikel von Hand gesetzt
HAND={}
for t,l in {'d':'Altar|Ab Bet-Din|Amoriter|Armut|Cherem|Geonim|Aron ha-Kodesch|Bet ha-Midrasch|Jewish Colonization Association (J. C. A.)|Leviratsehe|Jubeljahr|Kataloge|Königtum|Apostasie|Kriegswesen|Ehescheidung|Central-Verein Deutscher Staatsbürger Jüd. Glaubens|Alphabet des ben Sira|Chewra Kadischa|Ansiedlungsrayon|Amalek|Kleidung|Asylrecht|Boden|Bet Schammai und Bet Hillel|Ebenen in Palästina|Kundschafter|Hyperbel|Beribbi|Liturgie|Bibliographie|Literatur, Jüdische|Jorkemo',
 'p':'Abed Nego|Abieser|Abieser aus Anatot|Abinadab|Abischa|Abischag|Abtalion|Achinoam|Achischar|Achija ha-Peloni|Ada|Adoni Zedek|Adoniram|Aaron|Agrat Bat Machlat|Agrippa (I.), Julius|Amazja|Amrafel|Arjoch|Arpachschad|Asmawet|Barsillai|Bezalel|Bitja|Chiel|Chilkija|Chofni und Pinchas|Chur|Chuschai, der Arkite|Datan und Abiram|Debora|Delila|Ebed Melech|Ehud|Eldad und Medad|Elimelech|Elizafan (Elzafan)|Esther|Etan ha-Esrachi|Gabriel|Gechasi|Geter|Goliath|Habakkuk|Ham|Heman|Jabin|Jafet|Jannes und Jambres|Jedutun|Jehojada|Jitro|Jischai|Joel|Jotam|Kedorlaomer|Kenan|Kenas|Ketura|Kuschan Rischatajim|Belsazar|Chadad|Chul|Immanuel|Dossitheos|Efron|Bohan|Elieser|Elijahu|Abi Albon ha-Arbati|Abraham der Proselyt II|Dion|Jerachmeel|Benjamin II|Kleopatra I.|Kleopatra III|Antiochus IV. Epiphanes|Aschmedai|Avicenna|Amos|Efraim|Baal-Schem-Tob|Boas|Kant, Immanuel|Hillel II|Abraham ha-Rofe|Alkimos|Chanamel|Jobab|Gawler, Georg|Chasdai',
 'o':'Abarim|Adummim|Afek, Afeka|Ajanot|Akrabbim|Armenien|Aschdod|Athen|Awit|Bamot Baal|Berota, Berotai|Bostra|Chamat (Chamat Rabba)|Chawran|Chazerim|Choseba|Chukkok|Cyprus|Damaskus|Darom, Daroma|Dekapolis|Dwir|Emek ha-Ela|Emek Jehoschafat|Emek ha-Schittim|Emek Sukkot|Emek Beracha|Esfa|Ezjon Geber|Gerisim (Garizim)|Gilgal|Giscala|Gudgod(A)|Heliopolis|Hermon|Jarmuch|Kadesch Barnea|Karka|Karmel|Karthago|Kebar|Kibrot ha-Taawa|Kinneret-See|Kleinasien|Kyrene|Laodikeia|Lus|Ginnesar-Ebene|Ginaj-Fluss|Kallirrhoe|Ktesiphon|Efrat|Apamea|Arbel|Cholon|Arka, Arke|Kasluchim|Chakaldama|Kessullot|Elsass|Krim|Aragonien|Konstantinopel|China|Afrika|Asien|Galizien|Europa|Byzantinisches Reich|Babel|Babylonien|Aram|Lothringen|Aargau|Hannover|Jericho|Bethel|Arubbot|Bitron|Bochim|Hadramaut|Kerkur|Kefira|Lormaye|Choreb|Klagemauer|Awen'}.items():
    for h in l.split('|'): HAND[h]=t
def art2(a,h):
    t=art(a,h)
    if t=='v': return t
    if h[0] in HAND: return HAND[h[0]]
    k=a['kopf'].strip()
    # Sachartikel tragen im Druck einen Punkt nach dem Stichwort („ARMUT.“), Personen und Orte ein Komma oder nichts
    if t=='p' and k.endswith('.') and not re.search(r'\b(BEN|BAR|IBN|[IVX]+)\b|,',k) and not re.fullmatch(r'(ABRAHAM|DAVID|ELIJAHU|JAKOB|JOSEF|ISAAK|HILLEL|AKIBA|ADAM|AARON|DANIEL|ESRA|HIOB|JESAJA|JEREMIA|JOSUA|HENOCH|BILEAM|JOSEPHUS FLAVIUS)\.',k): return 'd'
    return t
T=''.join(art2(a,h) for a,h in zip(A,heads))
# Personen genauer: s = Gelehrter der Mischna-/Talmudzeit, b = biblische Person
BIB=re.compile(r'\b(?:Gen|Ex|Lev|Num|Deut|Jos|Richt|Sam|Kön|Jes|Jer|Ez|Hos|Am|Mi|Sach|Ps|Prov|Hiob|Ruth?|Est|Dan|Esra|Neh|Chr|Chron)\.? \d')
def genau(t,a):
    x=re.sub(r'<[^>]+>','',a['t'][0]['txt'])[:420]
    if t=='v' and re.search(r'\bs\. (?:[Dd]\.? ?A\.? ?)?(?:Amoräer|Tannaiten)',x): return 'w' # nur im Verzeichnis der Amoräer/Tannaiten
    if t!='p' or ',' in a['kopf'].strip(' ,') and 'SOHN' not in a['kopf']: return t
    if re.search(r'Amoräer|Tannait|Mischnalehrer|Zugot|Tannaim',x) : return 's'
    if re.search(r'\((?:ca\. )?1[0-9]{3}|1\d\. (?:und \d+\. )?Jht|geb\.',x): return 'p'
    if BIB.search(x) and not re.search(r'(?<!im )(?:Talmud|Karäer|Rabbiner)',x[:120]): return 'b'
    return 'p'
T=''.join(genau(t,a) for t,a in zip(T,A))
json.dump({'n':len(T),'t':T,'l':[sum(len(d['txt']) for d in a['t'])//100 for a in A]},open(os.path.join(HERE,'judaica-typen.json'),'w'))
print(collections.Counter(T))
if len(sys.argv)>1:
    import random; random.seed(int(sys.argv[1]))
    for c in 'sbwod':
        ix=[i for i,x in enumerate(T) if x==c]
        print('##',c); 
        for i in random.sample(ix,45): print('  ',heads[i][0][:34],'|',re.sub(r'<[^>]+>|\s+',' ',A[i]['t'][0]['txt'])[len(A[i]['kopf']):][:85])
