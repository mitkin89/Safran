# Rabbinische Stellen aus CIIP I–V (Kommentare und Einleitungen) und JIGRE (Register) -> app/inscr-data.js
# Aufruf: python3 build.py <Ordner mit pdftotext -layout-Ausgaben: jerusalem1.txt … galil2.txt>
import re,json,collections,sys,os
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=sys.argv[1] if len(sys.argv)>1 else '/tmp/ciip'
exec(open(os.path.join(HERE,'patterns.py'),encoding='utf8').read())  # TR, key, rx1, rx2, mid, MID, head, chain
ROM={'I':1,'II':2,'III':3,'IV':4,'V':5,'VI':6,'VII':7,'VIII':8,'IX':9,'X':10,'XI':11,'XII':12}
rx3=re.compile(r'(?P<p>Tos\.|J\.T\.|B\.T\.|T\.B\.|T\.J\.|Tosefta|Mishnah?)\s(?P<t>[A-Z][a-z]+)\s(?P<r>[IVX]+)\s(?P<l>\d+[ab]?)')
rx4=re.compile(r'Mishnah?,?\s\((?P<t>(?:Ma.aser\s)?[A-Z][A-Za-z‘’ʿ]+)\.?\s(?P<l>\d+\s?[,:]\s?\d+)')
PREX={'tos.':'T','tosefta':'T','j.t.':'Y','t.j.':'Y','b.t.':'B','t.b.':'B','mishna':'M','mishnah':'M'}
TOSFIX={'Yoma':'Kippurim'}
def mk(col,t,l):
  tr=TR.get(key(t))
  if not tr: return None,False
  l=re.sub(r'\s','',l)
  if re.fullmatch(r'\d+[ab]',l):
    if col in('B','T'): return tr+' '+l,True     # "T. Nazir 52a" = Talmud
    return None,True                              # Yerushalmi-Blatt: nicht auflösbar
  m=re.match(r'(\d+)[,:.](\d+)([a-d])?',l)
  if not m: return None,True
  a,b,fol=int(m.group(1)),int(m.group(2)),m.group(3)
  if col=='B': return None,True
  if col=='Y':
    if a>24: return None,True
    if fol or b>20: return 'Jerusalem Talmud '+tr+' '+str(a),True   # nur Kapitel sicher
    return 'Jerusalem Talmud '+tr+' '+f'{a}:{b}',True
  if col=='M': return ('Pirkei Avot' if tr=='Pirkei Avot' else 'Mishnah '+tr)+f' {a}:{b}',True
  if col=='T': return 'Tosefta '+TOSFIX.get(tr,tr)+f' {a}:{b}',True
  return None,True
VOL={'jerusalem1':'I/1','jerusalem2':'I/2','middlecoast':'II','southcoast':'III','idumea1':'IV/1','idumea2':'IV/2','galil1':'V/1','galil2':'V/2','negev1':'VI/1','negev2main':'VI/3'}  # CIIP VI: Teil 1–2 (Negev) und Teil 3 (neue Nummern zu allen Regionen); Teil 4 (Addenda) nennt keine Stellen
hdrE=re.compile(r'^\s*(\d{1,4})\s{2,}| +')
INS={};REFS=[];LINES=[]
def addref(iid,raw,ref,ok):
  REFS.append(dict(ins=iid,raw=raw.strip(),ref=ref,ok=ok))
seenI=set()
for vk in VOL:
  L=open(os.path.join(SRC,f'{vk}.txt'),encoding='utf8').read().split('\n')
  cands=[(i,int(m.group(1))) for i,x in enumerate(L) if (m:=head.match(x))]
  cands=[(i,n) for i,n in cands if any(re.match(r'^\s*(Meas\.|Findspot|Pres\. ?loc)',L[k]) for k in range(i+1,min(i+30,len(L))))]
  keep=chain(cands)
  # Seiten: Kopfzeile (erste nichtleere Zeile nach \f)
  page=0;pp={};site='';siteAt={};intro={};pr={};secStart=set()
  cur_head=None
  for i,x in enumerate(L):
    if '\f' in x or i==0:
      page+=1; j=i
      hl=''
      while j<len(L) and j<i+4:
        s=L[j].replace('\f','').strip()
        if s: hl=s;break
        j+=1
      m=re.match(r'^(\d+)\s+([IVXLC]+)\.\s+(.+)$',re.sub(r'[ \s]+',' ',hl))
      if m: site=m.group(3).strip()
      m3=re.match(r'^(.+?) \((?:I|II|III|IV|V|VI)\), [A-Z]\. ',re.sub(r'[ \s]+',' ',hl))  # CIIP VI Teil 3: neue Nummern zu älteren Bänden, „Jerusalem (I), C. Funerary inscriptions 1165“
      if m3: site=m3.group(1).strip()
      m2=re.match(r'^(.+?)\s+(\d+)$',re.sub(r'[ \s]+',' ',hl))
      cur_head=hl; num=None
      mm=re.search(r'(?:^(\d+)\s)|(?:\s(\d+)$)',re.sub(r'[ \s]+',' ',hl))
      if mm: num=int(mm.group(1) or mm.group(2))
      if num is None and pr.get(page-1): num=pr[page-1]+1
      pr[page]=num; intro[page]=bool(re.match(r'Introduction\b',re.sub(r'[ \s]+',' ',hl))) or 'Introduction' in hl
    # CIIP VI: Ortsabschnitt beginnt mitten auf der Seite mit „XIII. Birsama (…)“ – ab hier Einleitung des Ortes (bis zur ersten Inschrift)
    if vk.startswith('negev') and '. . .' not in x and (mh:=re.match(r'^([IVX]{1,6})\.\s{1,8}(\S.{2,80})$',x.replace('\f','').strip())) and not re.search(r'\d{4}',x):
      site=re.sub(r'[\x00-\x1f]','',re.sub(r'\s+',' ',mh.group(2))).strip().rstrip(','); secStart.add(i)
    pp[i]=page; siteAt[i]=site
  cur=None;num={};inI={};flag=False;lastp=0
  for i,x in enumerate(L):
    if pp[i]!=lastp:
      lastp=pp[i]
      if intro.get(lastp): flag=True
    if i in secStart: flag=True
    if i in keep: flag=False
    inI[i]=flag
    if i in keep:
      n=int(head.match(x).group(1)); cur=n
      vol=VOL[vk]
      if vk=='idumea1' and n>=3325: vol='IV/2'
      iid=f'CIIP {n}'
      if iid not in INS:
        t=x.strip(); t=re.sub(r'^\d+\.\s*','',t); k=i+1
        while k<len(L) and L[k].strip() and k<i+4 and not re.match(r'^\s*(Findspot|Pres\.|Meas\.)',L[k]):
          s=L[k].strip(); t=(t+s) if len(t)==1 and t!='A' else (t+' '+s); k+=1
        fs=''
        for k2 in range(i,min(i+40,len(L))):
          mf=re.match(r'^\s*Findspot:\s*(.+)',L[k2])
          if mf: fs=mf.group(1).strip();break
        t=t.replace('\x07','\x07').lstrip('\x07'); t=re.sub(r'^([A-Z])[\x07\s]+(?=[a-z])',lambda m:m.group(1) if m.group(1)!='A' or '\x07' in m.group(0) else m.group(0),t)
        INS[iid]=dict(c='CIIP',n=n,vol=vol,site=siteAt[i] or ('Jerusalem' if vol.startswith('I/') else ''),title=re.sub(r'\s+',' ',t),find=fs[:140],page=pr.get(pp[i]))
    num[i]=cur
  for i,x in enumerate(L):
    p=pp[i]
    if inI[i] or num[i] is None:
      vol=VOL[vk]; iid=f'CIIP {vol} Einl. {siteAt[i] or ("Jerusalem" if vol.startswith("I/") else "Band")}'
      INS.setdefault(iid,dict(c='CIIP',intro=True,vol=vol,site=siteAt[i],title='Einleitung zu '+(siteAt[i] or ('Jerusalem' if vol.startswith('I/') else 'Bandeinleitung'))))
    else: iid=f'CIIP {num[i]}'
    LINES.append((iid,pr.get(p),x))
    found=[]
    for m in rx1.finditer(x):
      col=PRE.get(m['p'].rstrip('.').lower())
      if not col: continue
      r,ok=mk(col,m['t'],m['l'])
      if ok: found.append((m.start(),m.group(0),r))
    for m in rx2.finditer(x):
      r,ok=mk('B',m['t'],m['l'])
      if r: found.append((m.start(),m.group(0),r))
    for m in rx3.finditer(x):
      col=PREX[m['p'].lower()]; l=f"{ROM.get(m['r'],0)},{m['l']}" if not m['l'].endswith(('a','b')) or col=='B' else m['l']
      if col=='B': l=m['l']
      if col=='Y': l=f"{ROM.get(m['r'],0)},99a"
      r,ok=mk(col,m['t'],l)
      if ok: found.append((m.start(),m.group(0),r))
    for m in rx4.finditer(x):
      r,ok=mk('M',m['t'],m['l'])
      if ok: found.append((m.start(),m.group(0),r))
    for m in mid.finditer(x):
      if m['b']:
        b=key(m['b']); w=MID.get(b[:4]) or MID.get(b[:3]); l=re.sub(r'\s','',m['l']).replace(',',':').replace('.',':').strip(':')
        r=f'{w} {l}'
      else:
        w=m['w'].strip(); l=m['l2'].strip()
        mm=re.match(r'^(\d+)',l)
        W='Sifrei Devarim' if re.search(r'Deut|Devarim',w) else 'Sifrei Bamidbar' if re.search(r'Num|Bamidbar',w) else None
        r=f'{W} {mm.group(1)}' if W and mm else None
      found.append((m.start(),m.group(0),r))
    seen=set()
    for s,raw,r in sorted(found):
      if any(abs(s-q)<3 for q in seen): continue
      seen.add(s); addref(iid,raw,r,True); REFS[-1]['page']=pr.get(p)
# JIGRE (Register „Hebrew and Aramaic“)
JIG={3:('El-Ibrahimiya, Alexandria (Nekropole)','Epitaph auf bemaltem Stuck, aramäisch mit hebräisch','frühptolemäisch'),
 19:('Alexandria (?)','Fragment einer Marmorsäule; Weihinschrift','römisch'),21:('Alexandria','Amphore mit Besitzername','römisch'),
 28:('Athribis (Benha)','Platte; Ehrenweihung eines Teils der Proseuche','2./1. Jh. v. Chr.'),34:('Leontopolis (Tell el-Yehoudieh)','Stele; metrisches Epitaph','Mitte 2. Jh. v. Chr. – Anf. 2. Jh. n. Chr.'),
 36:('Leontopolis (Tell el-Yehoudieh)','Stele; metrisches Epitaph','Mitte 2. Jh. v. Chr. – Anf. 2. Jh. n. Chr.'),126:('Herkunft unbekannt','Stele; Weihung einer Proseuche','1./Anf. 2. Jh. n. Chr.'),
 32:('Leontopolis (Tell el-Yehoudieh)','Stele; metrisches Epitaph','Mitte 2. Jh. v. Chr. – Anf. 2. Jh. n. Chr.'),129:('Herkunft unbekannt (in Kairo gekauft)','Platte; Ehrendekret','ptolemäisch (?)'),133:('Herkunft unbekannt','Mumienetikett; hebräisch','2. Jh. n. Chr. oder später (?)'),
 134:('Herkunft unbekannt (in Kairo gekauft)','Räuchergefäß','4.–5. Jh. n. Chr.'),153:('Jerusalem','Ossuar; zweisprachig (griechisch und hebräisch)','1. Jh. n. Chr. (?)')}
for n,(pl,t,d) in JIG.items(): INS[f'JIGRE {n}']=dict(c='JIGRE',n=n,site=pl,title=t,date=d)
for raw,ref,ns in [('Mishnah Berakhoth iv 3','Mishnah Berakhot 4:3',[3]),('Mishnah Eduyoth v 6-7','Mishnah Eduyot 5:6',[3]),('Mishnah M.K. iii 8-9','Mishnah Moed Katan 3:8',[34]),
  ('Mishnah Oholoth vi 2','Mishnah Oholot 6:2',[28]),('Mishnah Parah iii 5','Mishnah Parah 3:5',[3]),('Mishnah Sotah viii 3','Mishnah Sotah 8:3',[28]),
  ('Aboth de-Rabbi Nathan A vi',"Avot D'Rabbi Natan 6",[36]),('Babylonian Talmud Yoma 10a','Yoma 10a',[19]),('Babylonian Talmud Yoma 38a','Yoma 38a',[153]),
  ('Palestinian Talmud Yoma iii 41b','Jerusalem Talmud Yoma 3',[133]),('Sifra on Lev. xxvi 19 (Behuqqotay, pereq v 2)','Sifra, Bechukotai, Chapter 5:2',[21,126]),
  ('Sifre Deut. 194','Sifrei Devarim 194',[28]),('Gen.R. lxiv 10','Bereshit Rabbah 64:10',[126]),('Lev.R. xxxii 4','Vayikra Rabbah 32:4',[21]),('Cant.R. iv 12','Shir HaShirim Rabbah 4:12',[21]),
  ('Amidah, Benediction VI',None,[134]),('Targum Judg. iii 24','Targum Jonathan on Judges 3:24',[28]),('Targum I Sam. xxxi 12','Targum Jonathan on I Samuel 31:12',[32]),('1QS vi 1-2',None,[129])]:
  for n in ns:
    if f'JIGRE {n}' not in INS: INS[f'JIGRE {n}']=dict(c='JIGRE',n=n,site='',title='',date='')
    addref(f'JIGRE {n}',raw,ref,True)
# Duplikate (zwei Idumäa-Dateien) entfernen
u=[];s=set()
for r in REFS:
  k=(r['ins'].replace('IV/1','IV').replace('IV/2','IV'),r['raw'])
  if k in s: continue
  s.add(k);u.append(r)
REFS=u
# ---- Korrekturen von Hand: Fußnoten der Orts-Einleitungen, die der vorangehenden Inschrift zugeschlagen wurden, u. ä. ----
def intro(vol,site): INS.setdefault(f'CIIP {vol} Einl. {site}',dict(c='CIIP',intro=True,vol=vol,site=site,title='Einleitung zu '+site)); return f'CIIP {vol} Einl. {site}'
INS.setdefault('CIIP 2779',dict(c='CIIP',n=2779,vol='IV/1',site='Gezer (Gazara)',title='Ossuary of Elʿazar son of Gannai(?) from Akabet el-Bir, near Gezer',find='',page=216))
INS.setdefault('CIIP 2807',dict(c='CIIP',n=2807,vol='IV/1',site='Jericho',title='Community dedication from a synagogue, 6-8 c. CE',find='',page=253))
MOVE={'CIIP 2146':intro('II','Sycamina'),'CIIP 6027':intro('V/1','Gischala (Gush Ḥalav)'),'CIIP 6649':intro('V/1','Tiberias'),
 'CIIP 6706':intro('V/1','Hippos (Sussita)'),'CIIP 6910':intro('V/1','Beth Yeraḥ (Philoteria)'),
 'CIIP 7536':intro('V/2','Legio (Caparcotna, Kefar ʿOtnay, Maximianopolis)'),'CIIP 7571':intro('V/2','Beth Shean (Nysa, Scythopolis)'),
 'CIIP 2561':intro('III','Raphia'),'CIIP V/1 Einl. Rama':intro('V/1','Ptolemais (Akko)'),'CIIP IV/1 Einl. Jericho':'CIIP 2807'}
for r in REFS:
  if r['ins'] in MOVE: r['ins']=MOVE[r['ins']]
  if r['ins']=='CIIP IV/1 Einl. Gezer (Gazara)' and r['raw'].startswith('bBer. 25a'): r['ins']='CIIP 2779'
REFS=[r for r in REFS if r['ins']!='CIIP IV/1 Einl. Band']   # Literaturverzeichnis, kein Verweis
# ---- Stichwort je Eintrag: worum es bei der Parallele geht (eigene Kurzbeschreibung, deutsch | englisch) ----
KW={
'CIIP 2':('Schranke (Soreg) um den inneren Tempelbezirk','Balustrade (soreg) around the inner Temple precinct'),
'CIIP 5':('Trompetensignal des Priesters zu Beginn und Ende des Schabbat','Priest’s trumpet signal at the beginning and end of Shabbat'),
'CIIP 8':('Gefäß mit der Aufschrift „Opfer“ – Regel für gefundene beschriftete Gefäße','Vessel inscribed “sacrifice” – rule on found vessels with inscriptions'),
'CIIP 9':('Synagogen in Jerusalem vor 70 (Synagoge der Alexandriner)','Synagogues in Jerusalem before 70 (synagogue of the Alexandrians)'),
'CIIP 45':('„Haus David“: Davididen und das Holzopfer; dwd als „Onkel“','“House of David”: descendants of David and the wood offering; dwd as “uncle”'),
'CIIP 69':('Name Aschini – ähnliche Namen palästinischer Amoräer','Name Ashini – similar names of Palestinian Amoraim'),
'CIIP 70':('Nasiräer auf Lebenszeit („Nasiräer wie Simson“)','Lifelong Nazirite (“Nazirite like Samson”)'),
'CIIP 79':('Zweiter Name schwer lesbar – vielleicht Zhm wie die (erfundene) Gestalt in bBer 53b','Second name hard to read – perhaps Zhm like the (fictitious) figure in bBer 53b'),
'CIIP 98':('Nikanor aus Alexandria und das Nikanor-Tor','Nicanor of Alexandria and the Nicanor Gate'),
'CIIP 180':('Name ʿAwwai – später Name eines Talmudweisen','Name ʿAwwai – later borne by a Talmudic sage'),
'CIIP 282':('Vatersname Ḥidka – ein Tannait gleichen Namens','Patronym Ḥidka – a Tanna of the same name'),
'CIIP 287':('Qorban „für Gott“ – Gelübde, das das Ossuar jeder anderen Verwendung entzieht (mNed 2,5)','Qorban “to God” – a vow withdrawing the ossuary from any other use (mNed 2:5)'),
'CIIP 304':('Ariston aus Apamea bringt Erstlingsfrüchte nach Jerusalem','Ariston of Apamea brings first fruits to Jerusalem'),
'CIIP 346':('Name Imma (Imma Schalom)','Name Imma (Imma Shalom)'),
'CIIP 368':('Familie aus der Priesterwache Jeschewav, der 14. der 24 Wachen','Family of the priestly course Yeshevav, the 14th of the 24 courses'),
'CIIP 369':('Priestername Gamla (Hohepriester Josua ben Gamla)','Priestly name Gamla (high priest Joshua b. Gamla)'),
'CIIP 461':('Josef Qajafa – die Hohepriesterfamilie „Haus Qajafa“ der Tosefta, gleiche Schreibung','Joseph Qayafa – the high-priestly “house of Qayafa” of the Tosefta, same spelling'),
'CIIP 465':('Nur „šm“ – Zwei-Buchstaben-Kürzel für Schimʿon, wie es die Mischna kennt (mShab 12,3)','Only “šm” – two-letter abbreviation for Shimon, as known to the Mishnah (mShab 12:3)'),
'CIIP 466':('ק als Abkürzung für Qorban','Qof as abbreviation for qorban'),
'CIIP 501':('Herkunft „aus Sokho“ (Antigonos aus Sokho)','Origin “from Sokho” (Antigonus of Sokho)'),
'CIIP 519':('seltener Name ʿAvira – später ein Talmudweiser','Rare name ʿAvira – later a Talmudic sage'),
'CIIP 521':('Lesung Gudgada (R. Jochanan ben Gudgada, Levit im Tempel)','Reading Gudgada (R. Yoḥanan b. Gudgada, Levite in the Temple)'),
'CIIP 565':('Tiernamen als Personennamen („das Kalb“; Ben Torta)','Animal names as personal names (“the calf”; ben Torta)'),
'CIIP 599':('Vatersname Peresch – sonst nur in Sifre Dtn 240 (Prischa)','Father’s name Peresh – otherwise only in Sifre Deut 240 (Prisha)'),
'CIIP 600':('byr = bar „Sohn“','byr = bar “son”'),
'CIIP 605':('Gelübde „beim Lamm“ (Tamid) gilt als Qorban-Gelübde','Vow “by the lamb” (daily offering) counts as a qorban vow'),
'CIIP 621':('„Der Elende, Arme“ als Selbstbezeichnung – wie „Jannai der Elende“ im Jeruschalmi','“The miserable, poor one” as self-designation – like “Yannai the miserable” in the Yerushalmi'),
'CIIP 654':('smwqʾ – „Rotschopf“ als Beiname','smwqʾ – “red-haired” as a nickname'),
'CIIP 674':('Hohepriesterhaus Kathros („wegen ihrer Federn“)','High-priestly house of Kathros (“because of their pens”)'),
'CIIP 693':('Lohnliste: Name Pazi, aus den Rabbinen bekannt','Wage list: name Pazi, known among the rabbis'),
'CIIP I/1 Einl. Jerusalem':('Juden in Jerusalem nach 70 (Familienregister)','Jews in Jerusalem after 70 (family register)'),
'CIIP 1145':('Liste der 24 Priesterwachen','List of the 24 priestly courses'),
'CIIP 1338':('Grußformeln; R. Abbahu in Caesarea begrüßt','Greeting formulas; R. Abbahu greeted at Caesarea'),
'CIIP II Einl. Caesarea':('Juden und Rabbinen in Caesarea; Abgaben und Schemitta','Jews and rabbis in Caesarea; tithes and the sabbatical year'),
'CIIP II Einl. Sycamina':('Sykamina (Haifa) in der rabbinischen Literatur','Sycamina (Haifa) in rabbinic literature'),
'CIIP 2174':('Name Ḥalfon – sonst nur in Bereschit Rabba','Name Ḥalfon – otherwise only in Genesis Rabbah'),
'CIIP 2179':('Name Avdimos („der Mutter ähnlich“)','Name Avdimos (“resembling the mother”)'),
'CIIP 2203':('Synagoge der Kappadokier in Sepphoris','Synagogue of the Cappadocians in Sepphoris'),
'CIIP 2211':('Vatersname nach dem Lulav (Palmzweig) – das Wort erst in der rabbinischen Literatur','Father’s name after the lulav (palm branch) – a word first found in rabbinic literature'),
'CIIP 2212':('Kümmelhändler – Kümmel kennen die Rabbinen nur als Pflanze, nicht als Handelsware','Cumin dealer – the rabbis mention cumin as a plant, not as merchandise'),
'CIIP 2230':('Abba Mari („Vater, mein Herr“) – häufiger Name in beiden Talmuden','Abba Mari (“father, my master”) – common name in both Talmuds'),
'CIIP 2322':('Matrona – Name oder Ehrentitel; die „Matrona“ als Gesprächspartnerin der Rabbinen','Matrona – name or title; the “matrona” as the rabbis’ interlocutor'),
'CIIP 2324':('Liste der 24 Priesterwachen','List of the 24 priestly courses'),
'CIIP 2518':('Verbot der Brautkränze nach dem Krieg','Ban on bridal crowns after the war'),
'CIIP 2541':('Liste der 24 Priesterwachen','List of the 24 priestly courses'),
'CIIP III Einl. Raphia':('Raphia an der Grenze des Landes','Raphia on the border of the Land'),
'CIIP III Einl. Ioppe':('Jaffa in der rabbinischen Literatur','Jaffa in rabbinic literature'),
'CIIP 2779':('Vatersname unsicher – vielleicht Geniva wie der babylonische Amoräer','Father’s name uncertain – perhaps Geniva like the Babylonian amora'),
'CIIP 2807':('Gebetssprache; „Freunde ganz Israels“','Liturgical language; “friends of all Israel”'),
'CIIP 3484':('Namen Tanḥum und Zenon','Names Tanḥum and Zenon'),
'CIIP 3870':('„Heiligkeit“ als Ehrentitel eines Rabbi – wie in Briefen im Jeruschalmi','“Holiness” as honorific of a rabbi – as in letters in the Yerushalmi'),
'CIIP IV/1 Einl. Ḥadid (Adida, mod. el-Ḥaditha)':('Ḥadid in der Mischna','Ḥadid in the Mishnah'),
'CIIP IV/1 Einl. Lydda (Diospolis, Georgioupolis, mod. Lod)':('Lod: Weise, Synagogen, Schaltjahr','Lod: sages, synagogues, intercalation'),
'CIIP IV/1 Einl. Gezer (Gazara)':('Land Gezer unter Johannes Hyrkanos','Land of Gezer under John Hyrcanus'),
'CIIP IV/1 Einl. Emmaus (Nicopolis, mod. ῾Imwas)':('Emmaus in rabbinischen Erzählungen','Emmaus in rabbinic narratives'),
'CIIP IV/1 Einl. Eleutheropolis (Beit Jibrin, mod. Beit Guvrin)':('Bet Guvrin in der rabbinischen Literatur','Beth Guvrin in rabbinic literature'),
'CIIP IV/1 Einl. Bethlehem (Bet Leḥem)':('Gruß mit dem Gottesnamen (Boas in Betlehem)','Greeting with the divine name (Boaz in Bethlehem)'),
'CIIP IV/1 Einl. Hebron (Kiriath Arba, Mamre)':('Grab Adams in Hebron','Tomb of Adam at Hebron'),
'CIIP V/1 Einl. Gischala (Gush Ḥalav)':('Gusch Chalav in der rabbinischen Literatur','Gush Ḥalav in rabbinic literature'),
'CIIP 6141':('Stifter einer Herberge vor der Synagoge, Sohn des Peraḥja (Name wie in Avot 1,6)','Donor of a hostel before the synagogue, son of Peraḥiah (name as in Avot 1:6)'),
'CIIP 6433':('Aussprache in Haifa (Ḥet und ʿAjin); Purpurfischer','Pronunciation at Hefa (ḥet and ʿayin); purple fishers'),
'CIIP V/1 Einl. Tiberias':('Gründung und Rang von Tiberias; Ḥammat','Founding and status of Tiberias; Ḥammat'),
'CIIP 6671':('Grab des Siricius als Ortsmarke','Grave of Siricius as a landmark'),
'CIIP V/1 Einl. Hippos (Sussita)':('Afeq bei Hippos – das Dorf Fiq in Tosefta und Onomastikon','Aphek near Hippos – the village of Fiq in the Tosefta and the Onomasticon'),
'CIIP V/1 Einl. Beth Yeraḥ (Philoteria)':('Bet Jerach als gemischte Stadt','Beth Yeraḥ as a mixed town'),
'CIIP V/1 Einl. Ptolemais (Akko)':('Akko (Ptolemais) in der rabbinischen Literatur','Akko (Ptolemais) in rabbinic literature'),
'CIIP V/1 Einl. Sepphoris (Diocaesarea, mod. Zippori)':('Kastell, Synagogen und Lehrhäuser in Sepphoris','Citadel, synagogues and study houses of Sepphoris'),
'CIIP 7105':('Matrona – hier wohl Ehrentitel; die „Matrona“ in der rabbinischen Literatur','Matrona – here probably a title; the “matrona” in rabbinic literature'),
'CIIP 7243':('Grenzstein „Schabbat“ – Schabbatgrenze von 2000 Ellen um den Ort','Boundary stone “Sabbath” – Sabbath limit of 2000 cubits around the town'),
'CIIP 7346':('Liste der 24 Priesterwachen','List of the 24 priestly courses'),
'CIIP 7362':('Jose ben Joʿeser aus Zereda','Yose b. Yoʿezer of Ṣereda'),
'CIIP V/2 Einl. Legio (Caparcotna, Kefar ʿOtnay, Maximianopolis)':('Kefar ʿOtnai in Scheidebriefen und Abgaben','Kefar ʿOtnai in bills of divorce and tithes'),
'CIIP V/2 Einl. Beth Shean (Nysa, Scythopolis)':('Bet Schean: Markt, Leinen, Landesgrenze','Beth Shean: market, linen, border of the Land'),
'CIIP 7793':('Grenzen des Landes Israel (Baraita de-Techumin)','Boundaries of the Land of Israel (Baraita of the Boundaries)'),
'JIGRE 3':('Namen Akavja/Akiva und Eljehoʿenai','Names Akavia/Akiva and Eliehoenai'),
'JIGRE 19':('Name Abiba = Ḥaviva (Name von Rabbinen)','Name Abiba = Ḥaviva (borne by rabbis)'),
'JIGRE 21':('Name Lulianus/Luliani; Lulianus und Pappus aus Alexandria','Name Lulianus/Luliani; Lulianus and Pappus of Alexandria'),
'JIGRE 28':('Exedra – offener Raum am Haus','Exedra – open room attached to a house'),
'JIGRE 32':('Bestattung: Verbrennen von Spezereien','Burial: burning of spices'),
'JIGRE 34':('Totenklage mit Händeschlagen – an Halbfeiertagen von der Mischna geregelt','Lament with clapping of hands – regulated by the Mishnah for intermediate festival days'),
'JIGRE 36':('Name Rachel (Frau R. Akivas)','Name Rachel (R. Akiva’s wife)'),
'JIGRE 126':('Lulianus und Pappus aus Alexandria','Lulianus and Pappus of Alexandria'),
'JIGRE 129':('die Gemeinde als Körperschaft','The community as a body'),
'JIGRE 133':('Wort kšr („würdig“) auf einem Mumienetikett – Gebrauch im Jeruschalmi','Word kšr (“worthy”) on a mummy label – usage in the Yerushalmi'),
'JIGRE 134':('6. Bitte der Amida (Vergebung)','6th benediction of the Amidah (forgiveness)'),
'JIGRE 153':('Nikanor, der die Tempeltore stiftete – das Nikanortor im Talmud','Nicanor, donor of the Temple gates – the Nicanor Gate in the Talmud'),
'JIWE I 7':('Name Dama (Eleazar ben Dama)','Name Dama (Eleazar b. Dama)'),
'JIWE I 121':('Grabformel „sie mögen auf ihren Lagern ruhen“','Burial formula “may they rest on their resting-places”'),
'JIWE II 561':('Name Alypius – Gönner R. Schimʿon b. Abbas','Name Alypius – patron of R. Shimʿon b. Abba'),
'JIWE II 588':('Leuchter der Helena von Adiabene über dem Tempeltor','Helena of Adiabene’s lamp over the Temple gate'),
'HLE Benovitz':('Laubhütten auf dem Dach von Parwar und Säulenhalle: Tempelrolle und Mischna Sukka','Booths on the roofs of the Parwar and the stoa: Temple Scroll and Mishnah Sukkah'),
'HLE Noam':('Reinigung durch Feuer (Num 31,23)','Purification by fire (Num 31:23)'),
'HLE Regev':('Qumran-Halacha bei Josephus und Philo','Qumran halakhah in Josephus and Philo'),
'HLE Schiffman':('Speisegesetze in den Qumranrollen','Food laws in the Dead Sea Scrolls'),
'HLE Shemesh':('Inzestverbote in den Qumranrollen','Incest laws in the Dead Sea Scrolls'),
'HLE Eshel':('Rechtsurkunden aus den Fluchthöhlen','Legal documents from the refuge caves'),
'HLE Fraade':('Der Parnas als Gemeindeleiter','The parnas as local leader'),
'HLE Friedman':('Der Scheidebrief seit Masada','The bill of divorce from Masada onwards'),
'HLE Goodblatt':('Datierung von Urkunden in tannaitischer Überlieferung','Dating documents in tannaitic tradition'),
'HLE Adler':('Inhalt und Reihenfolge der Tefillin-Abschnitte','Content and order of the tefillin passages'),
'HLE Ben David':('Die Rehov-Inschrift als halachischer Text','The Rehov inscription as a halakhic text'),
'HLE Ilan':('Kever Israel: getrennte jüdische Bestattung','Kever Israel: separate Jewish burial'),
'HLE Safrai':('Papyrus Oxyrhynchus 840: Reinheit im Tempel','Papyrus Oxyrhynchus 840: purity in the Temple'),
'HLE Stiebel':('Was in Masada gegessen wurde – Pflanzen als Speise und als Viehfutter nach der Mischna','What was eaten at Masada – plants as food and as fodder according to the Mishnah'),
'CPJ 536':('Natan, Sohn eines Findelkinds (ʾsypʾ) – wie das rabbinische asufi: Vater unbekannt, Abstammung ungeklärt','Nathan, son of a foundling (ʾsypʾ) – like the rabbinic asufi: father unknown, descent uncertain'),
'CPJ 542':('Name Phabi – Hohepriesterhaus Phiabi','Name Phabi – high-priestly house of Phiabi'),
'CPJ 544':('Name Japhet – bei Juden erst rund 400 Jahre später im Jeruschalmi belegt','Name Japheth – among Jews attested only some 400 years later in the Yerushalmi'),
'CPJ 557':('Strafe für öffentliche Beschämung','Penalty for public humiliation'),
'CPJ 560':('Verlobte von einem anderen weggeheiratet – Alexandria zur Zeit Hillels','Betrothed woman snatched by another man – Alexandria in Hillel’s time'),
'CPJ 562':('Gericht aus drei Richtern','Court of three judges'),
'CPJ 578':('Bürgschaft: wen der Gläubiger zuerst belangt','Surety: whom the creditor must sue first'),
'CPJ 585':('Frauenname Mattanit – Endung -it wie bei Namen in der Mischna','Female name Mattanit – ending -it as in names in the Mishnah'),
'CPJ 587':('Tiere „zum Schlachten“ – Deutung nach dem Bavli','Animals “for slaughter” – interpretation after the Bavli'),
'CPJ 589':('Kauf einer Sklavin zur Ehe','Buying a slave woman for marriage'),
'CPJ 609':('Dekalog und Schma in der Liturgie','Decalogue and Shema in the liturgy'),
'CPJ 618':('Ehevertrag: Pflichten des Mannes, Haftung des Vermögens','Marriage contract: husband’s duties, lien on his property'),
'CPJ 138':('Gesellschaften in Jerusalem für Trauer und Begräbnis','Associations in Jerusalem for mourning and burial'),
'CPJ 143':('Jüdisches Gericht und Archiv in Alexandria','Jewish court and archive in Alexandria'),
'CPJ 144':('Scheidung vor einem nichtjüdischen Gericht','Divorce before a non-Jewish court'),
'CPJ 421':('Nur ein Kind je Familie – Aussetzung Neugeborener? Findelkinder im Talmud','Only one child per family – exposure of newborns? Foundlings in the Talmud'),
'CPJ 473':('Ort Ono in Palästina','The town of Ono in Palestine'),
'CPJ 479':('Josef – häufiger Name, auch Beispielname im Recht','Joseph – common name, also a stock name in legal texts'),
'CPJ 519':('Juden als Spottfigur im Mimus','Jews as figures of mockery in the mime'),
'CPJ I Prol. A':('Gerichtsbarkeit der Juden in Alexandria','Jewish jurisdiction in Alexandria'),
'CPJ I Prol. B':('Gerusia der Alexandriner mit 71 Mitgliedern','Alexandrian gerousia of 71 members'),
'CPJ I Prol. C':('Zerstörung der großen Synagoge; Krieg des Quietus','Destruction of the great synagogue; war of Quietus'),
'CPJ I Prol. D':('Aramäische Ketubbot der Alexandriner zur Zeit Hillels','Aramaic ketubbot of the Alexandrians in Hillel’s time'),
'CPJ I Prol. E':('„Das Gesetz des Staates ist Gesetz“','“The law of the state is law”'),
'CPJ I Prol. F':('Alexandrinische Handwerker im Tempel','Alexandrian craftsmen in the Temple'),
'CPJ I Prol. G':('„Heilige Gemeinde Jerusalems“ – im Talmud wohl das Lehrhaus, nicht die Gemeinde','“Holy congregation of Jerusalem” – in the Talmud probably the academy, not the community'),
'CPJ I Prol. H':('Hebräischer Papyrus zum Ritual des Versöhnungstags','Hebrew papyrus on the Day of Atonement ritual'),
'CPJ I Prol. I':('Fragen der Alexandriner an palästinische Rabbinen','Questions of the Alexandrians to Palestinian rabbis'),
'CPJ I Prol. J':('Dekalog im Tempel (Papyrus Nash)','Decalogue in the Temple (Nash Papyrus)'),
'IJO II 14':('Torastudium als Pflicht aller (philomathēs)','Torah study required of all (philomathēs)'),
'IJO II 229':('Anteil an der kommenden Welt','A share in the world to come'),
'IJO II Einl. A':('Exil, damit Proselyten hinzukommen','Exile so that proselytes may join'),
'IJO II Einl. B':('Juden behielten in Ägypten ihre Namen','Jews kept their names in Egypt'),
'IJO II Einl. C':('Synagoge der Alexandriner in Jerusalem','Synagogue of the Alexandrians in Jerusalem'),
'IJO II Einl. D':('„Asia“ in Sifre Dtn – geographisch unklar','“Asia” in Sifre Deut – geographically unclear'),
'IJO II Einl. E':('Rabbi Meir in Asia','Rabbi Meir in Asia'),
'IJO II Einl. F':('Der Archisynagogos – was Mischna und Tosefta zu seinem Amt (nicht) sagen','The archisynagogos – what Mishnah and Tosefta do (not) say about his office'),
'IJO II Einl. G':('Resch Lakisch bei den Lydern','Resh Lakish among the Lydians'),
'IJO II Einl. H':('Aschkenas (Gen 10,3) als „Asia“ im Talmud – Dorfname Askania','Ashkenaz (Gen 10:3) as “Asia” in the Talmud – village name Askania'),
'IJO II Einl. I':('Galatien im Jeruschalmi – Juden außerhalb der Städte','Galatia in the Yerushalmi – Jews outside the cities'),
'IJO II Einl. J':('Wein und Wasser Phrygiens','Wine and waters of Phrygia'),
'IJO II Einl. K':('Kalenden (römisches Neujahrsfest) – in der Mischna unter den Götzenfesten','Calends (Roman New Year) – listed by the Mishnah among idolatrous festivals'),
}
# ---- JIWE (Noy, Jewish Inscriptions of Western Europe I–II): kein Stellenregister, die wenigen Stellen von Hand ----
JIWE={'JIWE I 7':dict(c='JIWE',vol='I',n=7,site='Aquileia',title='Grabinschrift (?), lateinisch',title_en='Epitaph (?); Latin',date='1. Jh. v. Chr.',date_en='1st c. BCE',page=11),
 'JIWE I 121':dict(c='JIWE',vol='I',n=121,site='Taranto',title='Grabinschrift, lateinisch und hebräisch',title_en='Epitaph; Latin and Hebrew',date='spätes 7.–8. Jh.',date_en='late 7th–8th c.'),
 'JIWE II 561':dict(c='JIWE',vol='II',n=561,site='Rom (Herkunft unbekannt)',site_en='Rome (unknown provenance)',title='Grabinschrift, griechisch',title_en='Epitaph; Greek',date='2.–4. Jh. (?)',date_en='2nd–4th c. (?)',page=445),
 'JIWE II 588':dict(c='JIWE',vol='II',n=588,site='Rom, Katakombe SS. Pietro e Marcellino',site_en='Rome, catacomb of SS. Pietro & Marcellino',title='Goldglas, griechisch',title_en='Gold glass; Greek',date='3.–Anf. 4. Jh. (?)',date_en='3rd–early 4th c. (?)')}
INS.update(JIWE)
for raw,ref,iid in [('Tosefta Hullin ii 22','Tosefta Chullin 2:22','JIWE I 7'),('y Ket. 104a','Ketubot 104a','JIWE I 121'),
  ('y. Bikkurim III.3 65d','Jerusalem Talmud Bikkurim 3:3','JIWE II 561'),('(y.) Baba Mezia II.3 8c','Jerusalem Talmud Bava Metzia 2:3','JIWE II 561'),('m. Yoma III 10','Mishnah Yoma 3:10','JIWE II 588')]:
  addref(iid,raw,ref,True)
# ---- CPJ IV (Hacham/Ilan 2020): aus dem Register „Rabbinic literature“ ----
CPJ={536:('Edfu','Quittung über Wein (?)','A receipt for wine?'),542:('Hierakonpolis','Abrechnung in Silbergeld','An account in silver currency'),
 544:('Theben','Demotische Quittung über eine Vermessung','A Demotic receipt of measurement'),557:('Herakleopolis','Eingabe an den Politarchen Alexandros und das Politeuma der Juden','Petition to Alexandros politarches and the politeuma of the Jews'),
 560:('Herakleopolis','Eingabe an die Archonten des jüdischen Politeuma wegen Auflösung einer Verlobung','Petition to the archontes of the Jewish politeuma regarding dissolution of a betrothal'),
 562:('Herakleopolis','Eingabe an die Archonten wegen einer unvollendeten Untersuchung','Petition to the archontes regarding an unfinished investigation'),
 578:('Herakleopolis','Bestätigung eines Bürgen über eine bezahlte Schuld','Acknowledgement of a paid debt by a guarantor'),585:('Philadelphia (Fayum)','Liste von Waren aus Palästina','A list of products from Palestine'),
 587:('Philadelphia (Fayum)','Abrechnung des Hermias an Zenon','An account submitted by Hermias to Zenon'),589:('Trikomia (Fayum)','Griechisches Steuerregister für Trikomia und andere Dörfer','Greek composite tax-register for Trikomia and other villages'),
 609:('Fayum (?)','Papyrus Nash: Dekalog und Schma','The Nash Papyrus: Decalogue and Shema'),618:('Nord-Fayum','Demotischer Ehevertrag','Demotic marriage contract')}
CPJ_EN_SITE={544:'Thebes',618:'North Fayum'}
for n,(site,de,en) in CPJ.items(): INS[f'CPJ {n}']=dict(c='CPJ',vol='IV',n=n,site=site,site_en=CPJ_EN_SITE.get(n,site),title=de,title_en=en,date='',date_en='')
for raw,ref,n in [('mSheviit 10:6','Mishnah Sheviit 10:6',585),('mShabbat 24:5','Mishnah Shabbat 24:5',585),('mKetubbot 4:7','Mishnah Ketubot 4:7',618),
  ('mQiddushin 4:1-3','Mishnah Kiddushin 4:1-3',536),('mBava Qama 8:1','Mishnah Bava Kamma 8:1',557),('mBava Qama 8:6','Mishnah Bava Kamma 8:6',557),
  ('mBava Batra 10:7','Mishnah Bava Batra 10:7',578),('mSanhedrin 1:1','Mishnah Sanhedrin 1:1',562),('mTamid 5:1','Mishnah Tamid 5:1',609),('mParah 3:5','Mishnah Parah 3:5',542),
  ('tKetubbot 4:9','Tosefta Ketubot 4:9',560),('yBerakhot 6d',None,544),('yQiddushin 59c',None,589),('bKetubbot 47b','Ketubot 47b',618),('bQiddushin 19b','Kiddushin 19b',589),('bBava Qama 46a','Bava Kamma 46a',587)]:
  addref(f'CPJ {n}',raw,ref,True)
# ---- CPJ I–III (Tcherikover/Fuks 1957–64): kein rabbinisches Register; Stellen aus Prolegomena und Kommentaren von Hand ----
OLD={138:('I','Urkunde einer Begräbnisgenossenschaft (Syntaphiastai)','Document of a burial association (syntaphiastai)'),
 143:('II','Testament des Theodoros im jüdischen Archiv Alexandrias','Will of Theodoros kept in the Jewish archive of Alexandria'),
 144:('II','Scheidungsurkunde','Deed of divorce'),421:('II','Judensteuer in Arsinoe','The Jewish tax in Arsinoe'),
 473:('III','Freilassungsurkunde (jüdische Gemeinde von Oxyrhynchos)','A deed of enfranchisement (Jewish community of Oxyrhynchos)'),
 479:('III','Geschäftsbrief an einen Bankier','A business letter to a banker'),519:('III','Fragment einer Rede über Athletik','A fragment of a discourse on athletics')}
for n,(v,de,en) in OLD.items(): INS[f'CPJ {n}']=dict(c='CPJ',vol=v,n=n,site='',site_en='',title=de,title_en=en,date='',date_en='')
PROL={'A':'Gerichtsbarkeit der Juden in Alexandria','B':'Gerusia mit 71 Mitgliedern','C':'Große Synagoge Alexandrias und Krieg des Quietus','D':'Aramäische Ketubbot der Alexandriner (Hillel)',
 'E':'„Das Gesetz des Staates ist Gesetz“ (Mar Samuel)','F':'Alexandrinische Handwerker im Tempel','G':'„Heilige Gemeinde Jerusalems“','H':'Hebräischer Papyrus zum Jom-Kippur-Ritual',
 'I':'Alexandriner und palästinische Rabbinen','J':'Dekalog im Tempel (Papyrus Nash)'}
PROL_EN={'A':'Jewish jurisdiction in Alexandria','B':'Gerousia of 71 members','C':'Great synagogue of Alexandria and the war of Quietus','D':'Aramaic ketubbot of the Alexandrians (Hillel)',
 'E':'“The law of the state is law” (Mar Samuel)','F':'Alexandrian craftsmen in the Temple','G':'“Holy congregation of Jerusalem”','H':'Hebrew papyrus on the Yom Kippur ritual',
 'I':'Alexandrians and Palestinian rabbis','J':'Decalogue in the Temple (Nash Papyrus)'}
for k,tp in PROL.items(): INS[f'CPJ I Prol. {k}']=dict(c='CPJ',intro=True,vol='I',site='Prolegomena',site_en='Prolegomena',title=tp,title_en=PROL_EN[k])
for raw,ref,iid,pg in [
  ('Thoseftha Kethuboth 3. 1','Tosefta Ketubot 3:1','A',10),('Thoseftha Peah 4. 6','Tosefta Peah 4:6','A',10),('b. Kethuboth 25a','Ketubot 25a','A',32),('j. Kethuboth 2.26d','Jerusalem Talmud Ketubot 2','A',32),
  ('Thos. Sukkah 4.6','Tosefta Sukkah 4:6','B',10),('b. Sukkah 51b','Sukkah 51b','B',10),
  ('M. Sotah 9. 14','Mishnah Sotah 9:14','C',87),('j. Sukkah 5.55b','Jerusalem Talmud Sukkah 5:1','C',93),
  ('Thoseftha Kethuboth 4. 9','Tosefta Ketubot 4:9','D',30),("b. Baba Mezi'a 104a",'Bava Metzia 104a','D',30),('j. Yebamoth 15a',None,'D',30),('M. Kethuboth 4.12','Mishnah Ketubot 4:12','D',30),
  ('b. Gittin 10b','Gittin 10b','E',36),('b. Nedarim 28a','Nedarim 28a','E',36),('b. Baba Kamma 113a','Bava Kamma 113a','E',36),('b. Baba Bathra 55a','Bava Batra 55a','E',36),
  ('Thoseftha Yoma 2. 5-6','Tosefta Kippurim 2:5','F',50),("b. 'Arachin 10b",'Arakhin 10b','F',50),('b. Yoma 38a','Yoma 38a','F',50),
  ('b. Berakhoth 9b','Berakhot 9b','G',101),('b. Bezah 27a','Beitzah 27a','G',101),
  ('M. Yoma 3. 8','Mishnah Yoma 3:8','H',105),('M. Yoma 4. 1','Mishnah Yoma 4:1','H',105),
  ('B. Niddah 69b','Niddah 69b','I',105),("M. Nega'im 14.13",'Mishnah Negaim 14:13','I',105),('j. Hagigah 3. 78','Jerusalem Talmud Chagigah 3','I',105),('b. Sanhedrin 17b','Sanhedrin 17b','I',105),
  ('j. Yebamoth 7. 8b','Jerusalem Talmud Yevamot 7','I',105),('j. Kethuboth 4. 28d','Jerusalem Talmud Ketubot 4','I',105),("j. 'Abodah Zarah 2. 42a",'Jerusalem Talmud Avodah Zarah 2','I',105),
  ("J. 'Erubin 3. 21c",'Jerusalem Talmud Eruvin 3','I',105),('j. Qiddushin 3. 64','Jerusalem Talmud Kiddushin 3','I',105),
  ('J. Berakhoth 1. 3c','Jerusalem Talmud Berakhot 1','J',107),('b. Berakhoth 12a','Berakhot 12a','J',107)]:
  addref(f'CPJ I Prol. {iid}',raw,ref,True); REFS[-1]['page']=pg
for raw,ref,n in [('Tos. Meg. iv. 15','Tosefta Megillah 4:15',138),('Semahoth xii','Semachot 12',138),("b. Mo'ed Qatan 27b",'Moed Katan 27b',138),
  ('Thoseftha (Peah 4. 6','Tosefta Peah 4:6',143),('Kethuboth 3. 1)','Tosefta Ketubot 3:1',143),('m. Gittin, i. 5','Mishnah Gittin 1:5',144),
  ('M. Kiddushin 4. 2','Mishnah Kiddushin 4:2',421),('M. Makhshirin 2. 7','Mishnah Makhshirin 2:7',421),
  ('M. Arakhin ix. 6','Mishnah Arakhin 9:6',473),('J. Megillah 70a',None,473),('Tos. Kid. ii. 2','Tosefta Kiddushin 2:2',479),('Tos. Baba Bathra xi. 13','Tosefta Bava Batra 11:13',479),
  ('Midrash Echa Rabbati, Introduction no. 17',None,519)]:
  addref(f'CPJ {n}',raw,ref,True)
# ---- IJO I–III (Noy/Panayotov/Bloedhorn, Ameling, Noy/Bloedhorn 2004): kein rabbinisches Register; IJO I ohne Stellen, IJO II von Hand ----
INS['IJO II 14']=dict(c='IJO',vol='II',n=14,site='Aphrodisias',site_en='Aphrodisias',title='Spenderliste mit Gottesfürchtigen',title_en='List of donors including God-fearers',date='',date_en='',page=88)
INS['IJO II 229']=dict(c='IJO',vol='II',n=229,site='Kilikien',site_en='Cilicia',title='Sarkophag der Jüdin (?) Prokla',title_en='Sarcophagus of Prokla, a Jewess (?)',date='',date_en='',page=497)
addref('IJO II 14','mAb. 6, 2','Pirkei Avot 6:2',True); REFS[-1]['page']=88
addref('IJO II 229','Mischna Sanhedrin 10, 1','Mishnah Sanhedrin 10:1',True); REFS[-1]['page']=497
IJOT={'A':('Einleitung','Introduction','Exil, damit Proselyten hinzukommen','Exile so that proselytes may join'),
 'B':('Einleitung','Introduction','Juden behielten in Ägypten ihre Namen','Jews kept their names in Egypt'),
 'C':('Jüdische Diaspora','Jewish diaspora','Synagoge der Alexandriner in Jerusalem','Synagogue of the Alexandrians in Jerusalem'),
 'D':('Jüdische Diaspora','Jewish diaspora','„Asia“ im Midrasch','“Asia” in the midrash'),
 'E':('Jüdische Diaspora','Jewish diaspora','Rabbi Meir in Asia','Rabbi Meir in Asia'),
 'F':('Asia','Asia','Der Archisynagogos','The archisynagogos'),
 'G':('Lydien','Lydia','Resch Lakisch verkauft sich an die Lyder','Resh Lakish sells himself to the Lydians'),
 'H':('Pontus und Bithynien','Pontus and Bithynia','Aschkenas = Asia (Askania)','Ashkenaz = Asia (Askania)'),
 'I':('Galatien','Galatia','Galatien im Talmud','Galatia in the Talmud'),
 'J':('Phrygien','Phrygia','Wein von Perugitha und Wasser von Diomsit','Wine of Perugitha and waters of Diomsit'),
 'K':('Phrygien','Phrygia','Kalenden (Neujahrsfest)','Kalendae (New Year festival)')}
for k,(si,si_en,tp,tp_en) in IJOT.items(): INS[f'IJO II Einl. {k}']=dict(c='IJO',intro=True,vol='II',site=si,site_en=si_en,title=tp,title_en=tp_en)
for raw,ref,k,pg in [('bT Pes 87 b','Pesachim 87b','A',27),('LevR 32, 5','Vayikra Rabbah 32:5','B',14),('pT Meg 3, 6','Jerusalem Talmud Megillah 3','C',35),
  ('Midr Sifre Dtn 356','Sifrei Devarim 356','D',36),('Tos. Meg 2, 5','Tosefta Megillah 2:5','E',36),('bT Meg 18 b','Megillah 18b','E',36),('pT Meg 4, 1','Jerusalem Talmud Megillah 4:1','E',36),
  ('GenR 36, 8','Bereshit Rabbah 36:8','E',36),('bT Sanh 26 a','Sanhedrin 26a','E',36),('M Joma 7, 1','Mishnah Yoma 7:1','F',39),('Tos. Meg 4, 21','Tosefta Megillah 4:21','F',39),
  ('bT Git 47 a','Gittin 47a','G',198),('pT Meg 1, 1','Jerusalem Talmud Megillah 1:1','H',321),('bT Joma 10 a','Yoma 10a','H',321),
  ('jT Kilaim 7, 1','Jerusalem Talmud Kilayim 7:1','I',335),('jT Hallah 3, 1','Jerusalem Talmud Challah 3:1','I',335),('bT Schab 147 b','Shabbat 147b','J',342),('mAZ 1, 3','Mishnah Avodah Zarah 1:3','K',421)]:
  addref(f'IJO II Einl. {k}',raw,ref,True); REFS[-1]['page']=pg
# ---- Halakhah in Light of Epigraphy (Baumgarten/Eshel/Katzoff/Tzoref 2011): rabbinische Stellen je Beitrag ----
CH=[(17,'Benovitz'),(27,'Noam'),(43,'Regev'),(65,'Schiffman'),(81,'Shemesh'),(103,'Eshel'),(155,'Fraade'),(175,'Friedman'),(185,'Goodblatt'),(205,'Adler'),(231,'Ben David'),(241,'Ilan'),(255,'Safrai'),(283,'Stiebel'),(9999,'')]
pages=open(os.path.join(SRC,'hle.txt'),encoding='utf8').read().split('\f')
out=[];prev=0
for pi,pg in enumerate(pages):
  ls=[l for l in pg.split('\n') if l.strip()]
  num=None
  for l in ls[:1]+ls[-1:]:
    m=re.match(r'^\s*(\d{1,3})\s{2,}',l) or re.search(r'\s{2,}(\d{1,3})\s*$',l)
    if m: num=int(m.group(1));break
  if num is None: num=prev+1 if prev else None
  prev=num or prev
  if not num or num<17: continue
  ch=max(i for i,(p,_) in enumerate(CH) if p<=num)
  for x in pg.split('\n'):
    LINES.append(('HLE '+CH[ch][1],num,x))
    found=[]
    for m in rx1.finditer(x):
      col=PRE.get(m['p'].rstrip('.').lower())
      if not col: continue
      r,ok=mk(col,m['t'],m['l'])
      if ok: found.append((m.start(),m.group(0),r))
    for m in rx3.finditer(x):
      col=PREX[m['p'].lower()]; l=m['l'] if col=='B' else (f"{ROM.get(m['r'],0)},99a" if col=='Y' else f"{ROM.get(m['r'],0)},{m['l']}")
      r,ok=mk(col,m['t'],l)
      if ok: found.append((m.start(),m.group(0),r))
    for m in rx4.finditer(x):
      r,ok=mk('M',m['t'],m['l'])
      if ok: found.append((m.start(),m.group(0),r))
    for m in mid.finditer(x):
      if m['b']:
        b=key(m['b']); w=MID.get(b[:4]) or MID.get(b[:3]); l=re.sub(r'\s','',m['l']).replace(',',':').replace('.',':').strip(':'); r=f'{w} {l}'
      else:
        w=m['w'].strip(); mm=re.match(r'^(\d+)',m['l2'].strip())
        W='Sifrei Devarim' if re.search(r'Deut|Devarim',w) else 'Sifrei Bamidbar' if re.search(r'Num|Bamidbar',w) else None
        r=f'{W} {mm.group(1)}' if W and mm else None
      found.append((m.start(),m.group(0),r))
    seen=[]
    for s,raw,r in sorted(found):
      if any(abs(s-q)<3 for q in seen): continue
      seen.append(s); out.append(dict(ch=CH[ch][1],page=num,raw=re.sub(r'\s+',' ',raw).strip(' ,(;'),ref=r))
HLET={'Benovitz':('Moshe Benovitz','Booths on the Roof of the Parwar and Branches on the Roof of the Stoa: Echoes of an Early Halakhah in the Temple Scroll and Mishnah Sukkah'),
 'Noam':('Vered Noam','“You Shall Pass Through Fire” (Numbers 31:23): An Early Exegetic Tradition'),
 'Regev':('Eyal Regev','From Qumran to Alexandria and Rome: Qumranic Halakhah in Josephus and Philo'),
 'Schiffman':('Lawrence H. Schiffman','Laws Pertaining to Forbidden Foods in the Dead Sea Scrolls'),
 'Shemesh':('Aharon Shemesh','The Laws of Incest in the Dead Sea Scrolls and the History of Halakhah'),
 'Eshel':('Hanan Eshel','A Survey of Scholarship on the Legal Documents Found in the Refuge Caves'),
 'Fraade':('Steven D. Fraade','Local Jewish Leadership in Roman Palestine: The Case of the Parnas in Early Rabbinic Sources in Light of Extra-Rabbinic Evidence'),
 'Friedman':('Shamma Friedman','The Jewish Bill of Divorce from Masada Onwards'),
 'Goodblatt':('David Goodblatt','Tannaitic Traditions and Dating Documents in Second Temple Judah'),
 'Adler':('Yonatan Adler','The Content and Order of the Scriptural Passages in Tefillin: A Reexamination of the Early Rabbinic Sources in Light of the Evidence from the Judean Desert'),
 'Ben David':('Chaim Ben David','The Rehov Inscription: A Galilean Halakhic Text Formula?'),
 'Ilan':('Tal Ilan','Kever Israel: Since When Do Jews Bury their Dead Separately and What Did They Do Beforehand?'),
 'Safrai':('Ze’ev Safrai and Chana Safrai','Papyrus Oxyrhynchus 840'),
 'Stiebel':('Guy D. Stiebel','“Meager Bread and Scant Water” – Food for Thought at Masada')}
last=max(o['page'] for o in out)
for i,(p0,a) in enumerate(CH[:-1]):
  if a not in HLET: continue
  p1=(CH[i+1][0]-1) if CH[i+1][0]<9999 else last
  INS['HLE '+a]=dict(c='HLE',author=HLET[a][0],title=HLET[a][1],page=f'{p0}–{p1}')
seenH=set()
for o in out:
  k=('HLE '+o['ch'],o['ref'] or o['raw'])
  if k in seenH: continue
  seenH.add(k); addref('HLE '+o['ch'],o['raw'],o['ref'],True); REFS[-1]['page']=o['page']
# ---- IJO II und CPJ I–III: Zeilen mit Zuordnung zu Inschrift/Papyrus bzw. Einleitung (für Bibel, Josephus, Philo, Qumran) ----
def _ijo2_lines():
  L=open(os.path.join(SRC,'ijo2.txt'),encoding='utf8').read().split('\n')
  H=re.compile(r'^\s{0,40}(\d(?: ?\d){0,2})\s{1,3}([A-ZÄÖÜ][^\d]{3,90})$')
  cands=[(i,int(m.group(1).replace(' ',''))) for i,l in enumerate(L) if (m:=H.match(l)) and 1<=int(m.group(1).replace(' ',''))<=260]
  keep=dict((i,n) for i,n in cands if i in chain(cands))
  region='';rng=(0,0);cur=None;out=[]
  for i,l in enumerate(L):
    s2=re.sub(r'(?<=\w) (?=\w\b)','',l) if re.search(r'\b\w \w \w\b',l) else l
    m=re.search(r'\d+\.\s*([A-ZÄÖÜ][\w ]+?)\s*\(Nr\.\s*(\d+)\s*[-–]\s*(\d+)\)',s2)
    if m: region=m.group(1).strip(); rng=(int(m.group(2)),int(m.group(3)))
    if i in keep:
      cur=keep[i]; iid=f'IJO II {cur}'
      INS.setdefault(iid,dict(c='IJO',vol='II',n=cur,site=region,site_en=region,title=re.sub(r'\s+',' ',H.match(l).group(2)).strip(),title_en='',date='',date_en=''))
    if cur and rng[0]<=cur<=rng[1]: iid=f'IJO II {cur}'
    else:
      iid=f'IJO II Einl. {region or "Band"}'
      INS.setdefault(iid,dict(c='IJO',intro=True,vol='II',site=region or 'Einleitung',site_en=region or 'Introduction',title='Einleitung',title_en='Introduction'))
    out.append((iid,None,l))
  return out
def _cpj_lines(v,fn):
  L=open(os.path.join(SRC,fn),encoding='utf8',errors='replace').read().split('\n'); cur=None;intro=f'CPJ {v} Einl.';out=[]
  if v=='I': intro='CPJ I Prolegomena'
  for l in L:
    m=re.match(r'^\s*No\.?\s*(\d{1,3})([a-z])?\s*\.\s+(.+?)\s*$',l)
    if m:
      cur=int(m.group(1)); INS.setdefault(f'CPJ {cur}',dict(c='CPJ',vol=v,n=cur,site='',site_en='',title=m.group(3),title_en=m.group(3),date='',date_en=''))
    ms=re.match(r'^\s*SECTION\s+([IVXL]+)\s*$',l)
    if ms: cur=None; intro=f'CPJ {v} Einl. Abschnitt {ms.group(1)}'
    iid=f'CPJ {cur}' if cur else intro
    if not cur: INS.setdefault(iid,dict(c='CPJ',intro=True,vol=v,site='Prolegomena' if 'Prolegomena' in iid else ('Abschnitt '+iid.split()[-1] if 'Abschnitt' in iid else 'Einleitung'),site_en='Prolegomena' if 'Prolegomena' in iid else ('Section '+iid.split()[-1] if 'Abschnitt' in iid else 'Introduction'),title='Einleitung',title_en='Introduction'))
    out.append((iid,None,l))
  return out
def _ijo3_lines():
  """IJO III (Noy/Bloedhorn 2004, Syrien und Zypern): Einträge „Syr80. Epitaph …“, „Cyp8.“, „App23.“; Orte aus den Zeilen mit „TAVO-Karte“ bzw. „Cyprus: Kition“."""
  fn=os.path.join(SRC,'ijo3.txt')
  if not os.path.exists(fn): return []
  L=open(fn,encoding='utf8',errors='replace').read().split('\n')
  H=re.compile(r'^\s{0,12}(Syr|Cyp|App)(\d{1,3})\.\s+(\S.{2,90})$'); OFF={'Syr':0,'Cyp':1000,'App':2000}
  start=next(i for i,l in enumerate(L) if H.match(l) and 'Epitaph' in l); end=next(i for i,l in enumerate(L) if i>start and l.strip()=='Bibliography')
  region='';cur=None;out=[]
  for i in range(start-40,end):
    l=L[i]; st=l.strip()
    if 'TAVO-Karte' in l:
      region=re.sub(r'as-Slihiva','aṣ-Ṣāliḥīya',re.sub(r'\?','',re.sub(r'\s*\(\?\)\s*$','',re.split(r'\s*(?:=|\s-\s|TAVO)',re.sub(r'^T\s+','',st))[0].strip()))); cur=None
    elif st=='Cyprus': region='Cyprus'; cur=None
    m=H.match(l)
    if m and not re.search(r'by permission|fig\.|pl\.',l):
      sig=m.group(1)+m.group(2); cur=f'IJO III {sig}'; _away=re.search(r'\(([A-Z][^()\d]{2,40})\)\s*$',m.group(3)); _away=None if _away and re.match(r'continued|\?',_away.group(1)) else _away  # gefunden außerhalb Syriens: „(Jerusalem)“, „(Rome)“
      INS.setdefault(cur,dict(c='IJO',vol='III',n=OFF[m.group(1)]+int(m.group(2)),sig=sig,site=_away.group(1) if _away else region,site_en=_away.group(1) if _away else region,title=re.sub(r'\s+',' ',m.group(3)).strip(),title_en=re.sub(r'\s+',' ',m.group(3)).strip(),date='',date_en=''))
    mc=re.match(r'^\d*\s*Cyprus: (\w[\w ]+?)\s{2,}',st+'  ')
    if mc and not cur: region=mc.group(1)+' (Cyprus)'
    iid=cur or f'IJO III Einl. {region or "Band"}'
    if not cur: INS.setdefault(iid,dict(c='IJO',intro=True,vol='III',site=region or 'Introduction',site_en=region or 'Introduction',title='Introduction',title_en='Introduction'))
    if not re.search(r'\b(?:Ant|BJ|Vita|Ap|Ap\.)\.? ?\d',l): l=re.sub(r'(\b(?:[1-4] ?)?[A-Z][a-z]{1,10}\.? \d{1,3})\.(\d{1,3})\b',r'\1:\2',l)  # Bibel „Dt 33.26“ -> „Dt 33:26“ für AutoRef
    out.append((iid,None,l))
  return out
IJO3_LINES=_ijo3_lines()
# IJO III nennt rabbinische Stellen nur in wenigen Anmerkungen („m. Hallah 4.11“, „b. Pes. 111a“): von Hand in Sefaria-Stellen
_IJO3_TR={'Nid':'Niddah','Baba Metzia':'Bava Metzia','Bek':'Bekhorot','Naz':'Nazir','Hallah':'Challah','Pes':'Pesachim'}
for _iid,_p,_l in IJO3_LINES:
  for _m in re.finditer(r'(?<![A-Za-z])([mb])\. ?(Baba Metzia|Nid|Bek|Naz|Hallah|Pes)\.? ?(\d+)(?:[.:](\d+)|([ab]))',_l):
    _t=_IJO3_TR[_m.group(2)]
    _ref=f'Mishnah {_t} {_m.group(3)}:{_m.group(4)}' if _m.group(1)=='m' else f'{_t} {_m.group(3)}{_m.group(5)}'
    addref(_iid,_m.group(0),_ref,True)
  if 'b Baba Metzia 70b' in _l: addref(_iid,'b Baba Metzia 70b','Bava Metzia 70b',True)
# Anmerkungen stehen am Seitenende und fallen dort manchmal unter den nächsten Eintrag: richtig zuordnen
INS.setdefault('IJO III Einl. Arca Libanou',dict(c='IJO',intro=True,vol='III',site='Arca Libanou (Arqa)',site_en='Arca Libanou (Arqa)',title='Introduction',title_en='Introduction'))
for r in REFS:
  if r['ins']=='IJO III Syr33' and r['raw']=='b. Bek. 57b': r['ins']='IJO III Einl. Arca Libanou'   # R. Jischmael b. Satriel aus Arca
  if r['ins']=='IJO III Syr77' and r['raw']=='b. Pes. 111a': r['ins']='IJO III Syr76'              # Dämonin Ugrit im Amulett Syr76
EXTRA_LINES=IJO3_LINES+_ijo2_lines()+_cpj_lines('I','cpj1.txt')+_cpj_lines('II','cpj2.txt')+_cpj_lines('III','cpj3.txt')
print('IJO II/CPJ I–III Zeilen:',len(EXTRA_LINES))
# ---- Weitere Stellen: Bibel/Apokryphen (AutoRef), Josephus (Niese -> Whiston), Qumran (Kolumne -> Abschnitt) ----
import subprocess,tempfile,gzip as _gz,bisect as _bis
APP=os.path.join(HERE,'../../')
def _jsdata(fn):
  t=open(APP+fn,encoding='utf8').read(); i=t.index('const D = ')+10; return json.loads(t[i:t.index(';\n',i)])
NIESE=_jsdata('josephus-niese.js'); QCOLS=_jsdata('qumran-cols.js')
NIESE_KEYS={t:{} for t in NIESE}
for t,m in NIESE.items():
  for k in m:
    b,n=k.split('.') if '.' in k else ('0',k); NIESE_KEYS[t].setdefault(b,[]).append(int(n))
for t in NIESE_KEYS:
  for b in NIESE_KEYS[t]: NIESE_KEYS[t][b].sort()
def niese(title,b,n):
  ks=NIESE_KEYS.get(title,{}).get(str(b))
  if not ks: return None
  i=_bis.bisect_right(ks,n)-1
  if i<0: return None
  return NIESE[title][f'{b}.{ks[i]}']
JT={'aj':'The Antiquities of the Jews','a.j.':'The Antiquities of the Jews','ant':'The Antiquities of the Jews','ant.':'The Antiquities of the Jews','antiquities':'The Antiquities of the Jews',
    'bj':'The War of the Jews','b.j.':'The War of the Jews','war':'The War of the Jews','bell':'The War of the Jews','bell.':'The War of the Jews',
    'c.ap.':'Against Apion','c. ap.':'Against Apion','cap':'Against Apion','c.a.':'Against Apion','ap.':'Against Apion','against apion':'Against Apion'}
JRX=re.compile(r'(?<![A-Za-z])(AJ|A\.J\.|(?i:ant)\.?|Antiquities|BJ|B\.J\.|War|(?i:bell)\.?|(?i:c\.\s?ap)\.|C\.A\.|CAp|Against Apion)\s*([IVX]{1,5}|\d{1,2})[\s.,:]+(\d{1,4})(?:[.,:](\d{1,3}))?(?![\d])')
ROMV={'I':1,'V':5,'X':10,'L':50}
def roman(x):
  v=0;p=0
  for ch in reversed(x.upper()):
    c=ROMV[ch]; v=v-c if c<p else v+c; p=max(p,c)
  return v
def jos(x):
  res=[]
  for m in JRX.finditer(x):
    t=JT.get(re.sub(r'\s+',' ',m.group(1).lower()).replace('. ','.'),None) or JT.get(m.group(1).lower().rstrip('.'))
    if not t: continue
    b=roman(m.group(2)) if re.fullmatch(r'[IVX]+',m.group(2)) else int(m.group(2))
    if t=='Against Apion' and b>2 or b>20: continue
    c=int(m.group(3)); d=m.group(4)
    if d and c<=60: ref=f'{t} {b}:{c}:{int(d)}' if t!='Against Apion' else None   # Whiston: Buch, Kapitel, Abschnitt
    else:
      w=niese(t,b,c); ref=f'{t} {w}' if w else None                                     # Niese: Buch.Paragraph
    if ref: res.append((m.group(0),ref))
  return res
# Qumran
QSIG={'11QT':'11Q19','11QTa':'11Q19','11QTb':'11Q20','1QH':'1QHa','1QapGen':'1Q20','GenAp':'1Q20'}
QRX=re.compile(r'(?<![A-Za-z0-9])(CD|1QS|1QM|1QHa|1QH|1QpHab|1QapGen|1Q\d{1,2}|11QTa?|11QTb|11Q\d{1,2}|4Q\d{2,3}[a-z]?)\s*(?:(?:frg?s?\.?|f)\s*)?(\d{1,3}(?:[-–]\d{1,3})?|[ivxlIVXL]{1,6})(?:\s+([ivx]{1,4}))?[\s:.,]+(\d{1,2})(?![\d:])')
_QB={}
def qbook(t):
  if t not in _QB:
    fs=glob.glob(APP+'bundled/own/'+t+'/he/*')
    raw=_gz.open(fs[0]).read() if fs[0].endswith('.gz') else open(fs[0],'rb').read()
    _QB[t]=json.loads(raw)['text']
  return _QB[t]
def qum(x):
  res=[]
  for m in QRX.finditer(x):
    sig=QSIG.get(m.group(1),m.group(1)); e=QCOLS.get(sig)
    if not e: continue
    book,fr=e; c=m.group(2); sub=m.group(3) or ''
    cn=str(roman(c)) if re.fullmatch(r'[ivxlIVXL]+',c) else c
    cands=[cn,'f'+cn.replace('-','_').replace('–','_')+sub,'f'+cn.replace('-','_').replace('–','_'),'f'+cn+sub,cn+sub]
    sec=next((fr[k] for k in cands if k in fr),None)
    if not sec: continue
    lines=qbook(book)[sec-1]; ln=m.group(4); j=None
    for k,l in enumerate(lines,1):
      mm=re.match(r'<b>(?:\S+ [^:<]+:)?([^<]+)</b>',l)
      if mm and mm.group(1).strip()==ln: j=k;break
    res.append((m.group(0),f'{book} {sec}:{j}' if j else f'{book} {sec}'))
  return res
import glob
cnt=collections.Counter()
LINES=[(MOVE.get(i,i),p,x) for i,p,x in LINES]+EXTRA_LINES
for iid,pg,x in LINES:
  for raw,ref in jos(x)+qum(x):
    addref(iid,raw,ref,True); REFS[-1]['page']=pg; REFS[-1]['o']=1; cnt['Josephus' if 'Jews' in ref or 'Apion' in ref else 'Qumran']+=1
tmp=tempfile.mkdtemp(); json.dump([x for _,_,x in LINES],open(tmp+'/in.json','w'))
subprocess.run(['node',os.path.join(HERE,'autoref_bible.cjs'),tmp+'/in.json',tmp+'/out.json'],check=True)
for i,ref,raw,_oref in json.load(open(tmp+'/out.json')):
  iid,pg,_ln=LINES[i]; ref=re.sub(r'^(.* \d+:\d+)[-–]\d+:\d+$',r'\1',ref)
  _p=_ln.find(raw)
  if _p>=0 and re.match(r'^[^;]{0,12}\b(LXX|Septuaginta|G)\b',_ln[_p+len(raw):]) and 'LXX' in _ln[_p+len(raw):_p+len(raw)+15]: raw+=' (LXX)'
  addref(iid,raw,ref,True); REFS[-1]['page']=pg; REFS[-1]['o']=1; REFS[-1]['ar']=1; REFS[-1]['oref']=_oref; cnt['Philo' if ref.startswith('Philo') else 'Bibel/Pseudepigraphen']+=1
print('weitere Stellen (roh):',dict(cnt))
# ---- CPJ IV: Register „Literary sources“ (Bibel, Apokryphen, Josephus) ----
def _cpj4_items():
  import re,json
  L=open(os.path.join(SRC,'cpj4.txt'),encoding='utf8').read().split('\n')
  a=next(i for i,l in enumerate(L) if l.strip()=='1.1 Bible'); b=next(i for i,l in enumerate(L) if l.strip().startswith('1.6 Philo'))
  SEC={'1.1 Bible':'bible','1.2 New Testament':'nt','1.3 Qumran':'qumran','1.4 Apocrypha and Pseudepigrapha':'apoc','1.5 Josephus':'jos'}
  BOOKS=set('Gen Ex Lev Num Deut Josh Judg Ruth 1 Sam 2 Sam 1 Kgs 2 Kgs 1 Chr 2 Chr Ezra Neh Esth Job Ps Prov Eccl Qoh Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Mark Luke Matt John Acts'.split())|{'1 Sam','2 Sam','1 Kgs','2 Kgs','1 Chr','2 Chr','1 Macc','2 Macc','3 Macc','4 Macc','Judith','Tobit','Sib. Or.','Letter of Aristeas','Ben Sira','1 Enoch','B.J.','A.J.','Vita','C.A.','Jub.','Jubilees','Wis','Sir'}
  # Segmente: zwischen Seitenwechseln und Abschnittsköpfen
  segs=[[]]
  for l in L[a:b]:
    if '\f' in l: segs.append([]); l=l.replace('\f','')
    if l.strip() in SEC: segs.append([('SEC',SEC[l.strip()])]); continue
    if re.match(r'^\s*(\d+\s+)?Indices(\s+\d+)?\s*$',l): continue
    segs[-1].append(l)
  items=[];sec=None;book=None
  for sg in segs:
    if sg and isinstance(sg[0],tuple): sec=sg[0][1]; sg=sg[1:]; book=None
    cols=[[],[]]
    for l in sg:
      for m in re.finditer(r'\S+(?: \S+)*',l):
        cols[0 if m.start()<45 else 1].append(m.group(0))
    for col in cols:
      last=None
      for t in col:
        if t in BOOKS: book=t; last=None; continue
        if sec=='qumran':
          items.append([sec,None,t,'']); continue
        if re.match(r'^\d+(:\d+)?[\d:,\-\s\[\]]*(\s?\(LXX\))?$',t) and (':' in t or sec in ('jos','apoc') or book in ('Vita',)) and not (last and last[3]=='' ):
          last=[sec,book,t,'']; items.append(last)
        elif last is not None:
          last[3]=(last[3]+' '+t).strip()
        else:
          pass
  
  return items,L
CPJ4_ITEMS,_L4=_cpj4_items()
toc={};prov={}
for l in _L4[100:400]:
  m=re.match(r'^\s*(\d{3})[a-z]?\.\s+(.+?)\s*\.{3,}\s*\d+\s*$',l)
  if m: toc.setdefault(int(m.group(1)),m.group(2).strip())
for l in _L4[18990:19200]:
  for m in re.finditer(r'(\d{3})\.\s+([A-Z][^\d]{2,40}?)(?=\s{2,}\d{3}\.|\s*$)',l): prov.setdefault(int(m.group(1)),m.group(2).strip())
SBL={'Gen':'Genesis','Ex':'Exodus','Lev':'Leviticus','Num':'Numbers','Deut':'Deuteronomy','Josh':'Joshua','Judg':'Judges','Ruth':'Ruth','1 Sam':'I Samuel','2 Sam':'II Samuel','1 Kgs':'I Kings','2 Kgs':'II Kings','1 Chr':'I Chronicles','2 Chr':'II Chronicles','Ezra':'Ezra','Neh':'Nehemiah','Esth':'Esther','Job':'Job','Ps':'Psalms','Prov':'Proverbs','Eccl':'Ecclesiastes','Qoh':'Ecclesiastes','Song':'Song of Songs','Isa':'Isaiah','Jer':'Jeremiah','Lam':'Lamentations','Ezek':'Ezekiel','Dan':'Daniel','Hos':'Hosea','Joel':'Joel','Amos':'Amos','Obad':'Obadiah','Jonah':'Jonah','Mic':'Micah','Nah':'Nahum','Hab':'Habakkuk','Zeph':'Zephaniah','Hag':'Haggai','Zech':'Zechariah','Mal':'Malachi',
  '1 Macc':'The Book of Maccabees I','2 Macc':'The Book of Maccabees II','Judith':'Book of Judith','Tobit':'Book of Tobit'}
JOSB={'B.J.':'The War of the Jews','A.J.':'The Antiquities of the Jews','C.A.':'Against Apion'}
def _range(loc):
  m=re.match(r'^(\d+):(\d+)(?:-(\d+))?',loc)
  if not m: return None
  c,v,e=m.group(1),int(m.group(2)),m.group(3)
  if e:
    e=int(e)
    if e<v: e=int(str(v)[:len(str(v))-len(str(e))]+str(e))
    return f'{c}:{v}-{e}' if e>v else f'{c}:{v}'
  return f'{c}:{v}'
n4=0
for sec,bk,loc,tg in CPJ4_ITEMS:
  docs=[int(x) for x in re.findall(r'(?<![\d.])(5[2-9]\d|6[0-2]\d)(?![\d])',re.sub(r'JIGRE \d+','',tg))]
  if not docs: continue
  ref=None; raw=f'{bk} {loc}'
  if sec in ('bible','apoc') and bk in SBL:
    r=_range(loc.replace(' (LXX)','').replace('(LXX)',''))
    if r: ref=f'{SBL[bk]} {r}'
  elif sec=='jos' and bk in JOSB:
    m=re.match(r'^(\d+):(\d+)',loc)
    if m:
      w=niese(JOSB[bk],int(m.group(1)),int(m.group(2))); ref=f'{JOSB[bk]} {w}' if w else None
  if not ref: continue
  for d in sorted(set(docs)):
    iid=f'CPJ {d}'
    if iid not in INS:
      INS[iid]=dict(c='CPJ',vol='IV',n=d,site=prov.get(d,''),site_en=prov.get(d,''),title=toc.get(d,''),title_en=toc.get(d,''),date='',date_en='')
    addref(iid,raw,ref,True); REFS[-1]['o']=1; n4+=1
print('CPJ IV, Register:',n4)
# ---- JIGRE: Register der Quellen (Bibel, Apokryphen, Pseudepigraphen, Aristeas, Sibyllinen, Philo, Josephus) ----
sys.path.insert(0,HERE); import jigre_index as _JI
_JH=_JI.heads(os.path.join(SRC,'jigre.txt'))
PHJ=[(r'^A.?6?r\.?$|^Abr\.?$','Philo: De Abrahamo',0),(r'^Cher','Philo: De Cherubim',0),(r'^DetPot','Philo: Quod Deterius Potiori Insidiari Soleat',0),(r'^(Flacc|Place)','Philo: In Flaccum',0),
 (r'^Heres','Philo: Quis Rerum Divinarum Heres Sit',0),(r'^Jos\.','Philo: De Josepho',0),(r'^Leg\.?\s?All','Philo: Legum Allegoriarum Libri I-Iii',3),(r'^(Leg|Z\.eg|Le\^)\.','Philo: Legatio Ad Gaium',0),
 (r'^(V\.)?(Mos|A/os)\.','Philo: De Vita Mosis (Lib. I-Ii)',2),(r'^Opif','Philo: De Opificio Mundi',0),(r'^Post','Philo: De Posteritate Caini',0),(r'^Praem','Philo: De Praemiis Et Poenis + De Exsecrationibus',0),
 (r'^(Somn|5omtt)','Philo: De Somniis (Lib. I-Ii)',2),(r'^SpecLeg','Philo: De Specialibus Legibus (Lib. I-Iv)',4),(r'^(Virt|Vtrt|Vir\^)','Philo: De Virtutibus',0)]
nj=0
for sec,bk,loc,tg in _JI.parse(os.path.join(SRC,'jigre.txt')):
  ref=None; raw=f'{bk} {loc}'
  if sec in ('ot','apoc','pseud') and bk in _JI.OT:
    l=_JI.fixroman(loc); m=re.match(r'^([ivxlc]+)\s*(?:\(([ivxlc]+)\))?\s*(\d+)(?:-(\d+))?',l)
    if m:
      ch=_JI.rom(m.group(2) if (m.group(2) and bk=='Psalms') else m.group(1)); v=int(m.group(3))
      ref=f'{_JI.OT[bk]} {ch}:{v}'+(f'-{m.group(4)}' if m.group(4) and int(m.group(4))>v else '')
  elif sec=='jewish' and bk=='Letter of Aristeas':
    m=re.match(r'^(\d+)',loc); ref=f'Letter of Aristeas {m.group(1)}' if m else None
  elif sec=='jewish' and bk and bk.startswith('Sibyl'):
    m=re.match(r'^([ivx]+)\s+(\d+)',_JI.fixroman(loc)); k={3:2,4:3,5:4}.get(_JI.rom(m.group(1))) if m else None
    ref=f'Die Sibyllinischen Orakel {k}:{m.group(2)}' if k else None
  elif sec=='jewish' and bk=='Philo':
    for rx,t,nb in PHJ:
      if re.match(rx,loc):
        rest=re.sub(rx,'',loc).strip(' .'); m=re.match(r'^(?:([ivx]+)\s+)?(\d+)',_JI.fixroman(rest))
        if m and (bool(nb)==bool(m.group(1))): ref=f'{t} '+(f'{_JI.rom(m.group(1))}:' if nb else '')+m.group(2)
        break
  elif sec=='jewish' and bk in ('lUS','JOSEPHUS','Josephus'):
    raw='Josephus, '+loc
    l=re.sub(r'^(An\^|Aa\^|Ani\.|Atti\.|Ant)\.?','Ant.',loc); l=re.sub(r'^(B\.t/\.|S \. J \.|B\.J\.)','B.J.',l)
    m=re.match(r'^(Ant\.|B\.J\.)\s*([ivxlcIVXLC ]+?)\s*(\d+)',l)
    if m:
      t='The Antiquities of the Jews' if m.group(1)=='Ant.' else 'The War of the Jews'; b=_JI.rom(_JI.fixroman(m.group(2)).replace(' ',''))
      w=niese(t,b,int(m.group(3))); ref=f'{t} {w}' if w else None
  if not ref: continue
  for n in tg:
    iid=f'JIGRE {n}'
    if iid not in INS:
      pl,da,kd=_JH.get(n,('','',''))
      INS[iid]=dict(c='JIGRE',n=n,site=pl,title=kd or 'Inschrift',date=da,new=True)
    addref(iid,raw,ref,True); REFS[-1]['o']=1; nj+=1
print('JIGRE, Register:',nj)
# doppelte Stellen (z. B. aus beiden Idumäa-Dateien) nur einmal
_seen=set();_u=[]
for r in REFS:
  k=(r['ins'],r['ref'] or r['raw'])
  if r.get('o') and k in _seen: continue
  _seen.add(k);_u.append(r)
REFS=_u
# ---- Jeruschalmi nach Blatt (Venedig = Krotoschin): über yerushalmi-pages.js in Kapitel:Halacha (Guggenheimer/Sefaria) ----
_yp=open(os.path.join(HERE,'../../yerushalmi-pages.js'),encoding='utf8').read()
YP=json.loads(_yp[_yp.index('{',_yp.index('const D')):_yp.index('};',_yp.index('const D'))+1])
YRX=re.compile(r"(?:\b[yjJ]\.?\s?|yT\s|J\.T\.\s|T\.J\.\s|Palestinian Talmud\s|Jerusalem Talmud\s|j\s|y\s)((?:Bava |Baba |Avodah |Abodah |Moed |Rosh |Ma.aser |['‘’ʿ])?[A-Z][A-Za-z‘’ʿ']{1,12})\.?,?\s?(?:([IVXivx]+|\d{1,2})[\s.,:]+(?:\d{1,2}[\s.,:]+)?)?(\d{1,3})\s?([a-d])\b")
def jt_folio(raw):
  m=YRX.search(raw)
  if not m: return None
  tr=TR.get(key(m.group(1)))
  if not tr or tr not in YP: return None
  ch=m.group(2); ch=ROM.get(ch.upper()) if ch and ch.upper() in ROM else (int(ch) if ch else None)
  v=YP[tr].get(m.group(3)+m.group(4))
  if not v: return None
  starts=v.split()
  st=next((x for x in starts if ch and int(x.split(':')[0])==ch),starts[0])
  k,h=st.split(':')[:2]
  return f'Jerusalem Talmud {tr} {k}:{h}'
nf=0
for r in REFS:
  if r['ref'] and not (r['ref'].startswith('Jerusalem Talmud') and ':' not in r['ref'].split()[-1]): continue
  x=jt_folio(r['raw'])
  if x: r['ref']=x; nf+=1
print('Jeruschalmi-Blätter aufgelöst:',nf)
# ---- Septuaginta-Zählung: „Ps 21,5 (LXX)“ zitiert griechisch (= hebr. Ps 22:5); AutoRef rechnet selbst um, die übrigen Quellen hier ----
_lx=[r for r in REFS if r['ref'] and not r.get('ar') and re.search(r'\bLXX\b|Septuag',r['raw'])]
if _lx:
  _t2=tempfile.mkdtemp(); json.dump([r['ref'] for r in _lx],open(_t2+'/l.json','w'))
  _o=subprocess.run(['node','-e',"const V=require(process.argv[1]);const a=require(process.argv[2]);console.log(JSON.stringify(a.map(r=>V.resolve(r,'grk').ref)))",os.path.join(HERE,'../../versemap.js'),_t2+'/l.json'],check=True,capture_output=True,text=True).stdout
  _n=0
  for r,x in zip(_lx,json.loads(_o)):
    if x!=r['ref']: r['ref']=x; _n+=1
  print('Septuaginta-Zählung umgerechnet:',_n,'von',len(_lx))
# dieselbe Psalmstelle ohne „LXX“ an anderer Stelle desselben Eintrags („LXX Ps 120,7 … Ps 120,7 and 8“): griechisch gemeint, nicht hebräisch Ps 120:7
_gk=collections.defaultdict(set)
for r in REFS:
  if r.get('oref'): _gk[r['ins']].add(r['oref'])
_n0=len(REFS); REFS=[r for r in REFS if r.get('oref') or r['ref'] not in _gk.get(r['ins'],())]
print('griechisch gezählte Doppel entfernt:',_n0-len(REFS))
for r in REFS:
  if r['raw']=='Ez 10,28' and r['ins']=='CIIP 3645': r['ref']='Ezra 10:28'  # „Ez“ = Esra (Sabbai)
# Bibelverse aus Buchtiteln im Literaturverzeichnis (Festschriften „The Words of a Wise Man’s Mouth …“ (Qoh 10,12) u. a.): keine Parallelen
REFS=[r for r in REFS if not (r['raw'] in ('Qoh 10,12','Prov 1:5','Ps 40:8') and ('Einl.' in r['ins'] or r['ins']=='CIIP 3827'))]
# Bibelstellen, die es nicht gibt („Dan, 1,600“ = Seitenangabe, „Obadiah 5, 20“): weglassen
_bb=[r for r in REFS if r['ref'] and r.get('o')]
_t3=tempfile.mkdtemp(); json.dump([r['ref'] for r in _bb],open(_t3+'/v.json','w'))
_o=subprocess.run(['node','-e',"const V=require(process.argv[1]);const a=require(process.argv[2]);console.log(JSON.stringify(a.map(r=>{const p=/^(.*) (\\d+):(\\d+)/.exec(r);if(!p||!V.known(p[1])||V.valid(p[1]+' '+p[2]+':'+p[3]))return true;const g=V.resolve(r,'grk');return g.from&&V.valid(g.ref.replace(/-\\d+$/,''))?g.ref:false;})))",os.path.join(HERE,'../../versemap.js'),_t3+'/v.json'],check=True,capture_output=True,text=True).stdout
_bad=set(); _gr=0
for r,ok in zip(_bb,json.loads(_o)):
  if ok is False: _bad.add(id(r))
  elif isinstance(ok,str): r['ref']=ok; _gr+=1   # hebräisch unmöglich, griechisch gezählt passt: „Ps 120,8“ = Ps 121:8
print('ohne Vermerk griechisch gezählt:',_gr)
print('ungültige Bibelstellen entfernt:',len(_bad),[r['raw'] for r in REFS if id(r) in _bad][:12])
REFS=[r for r in REFS if id(r) not in _bad]
# ---- von Hand aufgelöst: Stellen, die die Muster nicht treffen (Sifra nach Weiss: „parashah“ = Section, Kapitel = Chapter) ----
HAND={'Sifre Deut Ki tetze 237':'Sifrei Devarim 237','Sifre Deut Ki tavo ’ 302':'Sifrei Devarim 302','Sifre Deut Shoftim 144':'Sifrei Devarim 144',
  'Sifre Num Korakh 219':'Sifrei Bamidbar 119',  # Druckfehler: Korach = Piska 116–119; Horovitz S. 142 f. = Piska 119
  'Sifra Akhrei mot 3:10':'Sifra, Acharei Mot, Chapter 3:10','Sifra Kedoshim 11:8':'Sifra, Kedoshim, Chapter 11:8','Sifra Emor 12':'Sifra, Emor, Chapter 12',
  'Sifra BeHar 4:1':'Sifra, Behar, Section 4:1','Sifra Lev 1:1':'Sifra, Vayikra Dibbura DeNedavah, Section 1:1',
  'Mekhilta deRashbi ad 19:1':'Mekhilta DeRabbi Shimon Ben Yochai 19:1','Avot de-Rabbi Nathan A 30:5':'Avot DeRabbi Natan 30',
  'Midrash Echa Rabbati, Introduction no. 17':'Eikhah Rabbah, Petichta 17','yHag. 83,79':'Jerusalem Talmud Chagigah 3:6','b.Shabbat 16,121':'Shabbat 121a','1QS vi 1-2':'Community Rule (1QS) 6'}
nh=0
for r in REFS:
  if not r['ref'] and r['raw'] in HAND: r['ref']=HAND[r['raw']]; nh+=1
print('von Hand aufgelöst:',nh)
# CIIP VI: Mischna-Stellen in römischer Zählung („Men. VIII 1, 3 and 6“, „Tamid 1, 3, 8“), von Hand
for _ins,_raw,_ref in [('CIIP 9155','Men. VIII 1','Mishnah Menachot 8:1'),('CIIP 9155','Men. VIII 3','Mishnah Menachot 8:3'),('CIIP 9155','Men. VIII 6','Mishnah Menachot 8:6'),('CIIP 9221','Tamid 1, 3','Mishnah Tamid 1:3'),('CIIP 9221','Tamid 3, 8','Mishnah Tamid 3:8')]:
  if _ins in INS and not any(r['ins']==_ins and r['ref']==_ref for r in REFS): addref(_ins,_raw,_ref,True)
REFS=[r for r in REFS if not (r['ins']=='CIIP 8774' and r['raw']=='agr. 11')]  # kein Philo-Zitat
for r in REFS:  # Safrai: „Hilkh. Mikvaot 11:9; mBer 6:9“ – gemeint ist Rambam, Hilchot Berachot 6,9 (Mischna Berachot 6 hat 8 Mischnajot)
  if r['ins']=='HLE Safrai' and r['raw']=='mBer 6:9': r['ref']='Mishneh Torah, Blessings 6:9'; r['raw']='Rambam, Hil. Berakhot 6:9'
# Versehen der Edition: „LXX Ps 24,1“ (CIIP 2470) zitiert „Die Erde ist des Herrn“ = hebr. Ps 24:1 (LXX 23:1)
for r in REFS:
  if r['ins']=='CIIP 2470' and r['raw']=='Ps 24,1': r['ref']='Psalms 24:1'
REFS=[r for r in REFS if r['raw'] not in ('Mekhilta de 4','Mekhilta quotes Lev 20:21','Sifra ad 10c','Sifre passage on 449')]  # keine Stellenangaben (Satzbruchstücke)
used={r['ins'] for r in REFS}
INS={k:v for k,v in INS.items() if k in used}
print(len(REFS),'refs',sum(1 for r in REFS if r['ref']),'mapped',len(INS),'entries',sum(1 for v in INS.values() if v.get('intro')),'intros')

# ---- Fundorte -> Koordinaten (Kartenreiter): Abgleich mit den Orten der Karte, sonst eigene Liste ----
_t=tempfile.mkdtemp(); subprocess.run(['node',os.path.join(HERE,'gaz.cjs'),_t+'/g.json'],check=True)
_GZ=collections.defaultdict(list)
_nm=lambda s:re.sub(r'[^a-z]','',s.lower().replace('ḥ','h').replace('ṣ','s').replace('῾','').replace('ʿ',''))
for n,lo,la in json.load(open(_t+'/g.json')):
  for part in re.split(r'[/,]',re.sub(r'\(.*?\)','',n)):
    if _nm(part): _GZ[_nm(part)].append((lo,la))
GALIAS={'ascalon':'ashkelon','iamnia':'jabneel','azotus':'ashdod','ioppe':'joppa','dora':'dor','ptolemais':'acco','ptolemaisakko':'acco','scythopolis':'bethshan','lydda':'lod','eleutheropolis':'betguvrin','diocaesarea':'sepphoris','zippori':'sepphoris'}
GMAN={'caesarea':(34.89,32.50),'sepphoris':(35.28,32.75),'tiberias':(35.54,32.79),'capernaum':(35.575,32.881),'nazareth':(35.30,32.70),'herodion':(35.241,31.666),
 'areaofmoderntelaviv':(34.78,32.08),'susiya':(35.11,31.39),'meroth':(35.53,32.97),'telmikhal':(34.79,32.16),'baram':(35.41,33.04),'nahariyya':(35.09,33.01),
 'mearaia':(35.40,32.89),'legio':(35.18,32.57),'apolloniaarsuf':(34.807,32.195),'cadasa':(35.53,33.11),'bethalfa':(35.43,32.52),'rehov':(35.49,32.46),
 'bethyerah':(35.57,32.72),'hippos':(35.66,32.78),'gabaphilippi':(35.11,32.66),'shavezion':(35.09,32.98),'kfaryasif':(35.17,32.95),'evron':(35.10,32.99),
 'shelomi':(35.15,33.07),'tamra':(35.20,32.85),'huqoq':(35.50,32.88),'homrit':(35.67,33.22),'telanafa':(35.63,33.18),'deirelbalah':(34.35,31.42),'jabaliya':(34.48,31.53),
 'hulda':(34.88,31.83),'megistelaura':(35.33,31.70),'hyrcania':(35.37,31.73),'einfeshkha':(35.46,31.71),'bethagla':(35.53,31.80),'choziba':(35.41,31.84),'iutta':(35.09,31.45),
 'gophna':(35.21,31.96),'bethennim':(35.13,31.56),'turrisader':(35.23,31.70),'sycamina':(34.99,32.82),
 'edfu':(32.875,24.98),'herakleopolis':(30.94,29.08),'sadaleionherakleopolitenome':(30.94,29.08),'phnebieusherakleopolitenome':(30.94,29.08),'alexandria':(29.92,31.20),'elibrahimiyaalexandria':(29.92,31.21),
 'athribis':(31.19,30.47),'leontopolis':(31.33,30.29),'telleylahudiya':(31.33,30.29),'tellelyahudiya':(31.33,30.29),'hierakonpolis':(32.78,25.10),'theben':(32.65,25.70),'thebes':(32.65,25.70),
 'philadelphia':(31.07,29.45),'trikomia':(30.84,29.31),'fayum':(30.84,29.31),'nordfayum':(30.84,29.45),'northfayum':(30.84,29.45),'akoriskomehermopolitenome':(30.82,28.23),'aphrodisias':(28.72,37.71),
 # nachgetragen (ungefähre Lage nach Karte; nur sicher zuzuordnende Orte)
 'eleutheropolis':(34.90,31.61),'hhesheq':(35.25,33.00),'bethloya':(34.93,31.53),'castrasamaritanorum':(34.96,32.80),'telyonah':(34.74,31.87),
 'orhaner':(34.60,31.56),'einfattir':(35.09,31.62),'khjuhzum':(35.24,31.68),'roglit':(34.98,31.69),'tellavnin':(34.88,31.64),'sdemoshe':(34.84,31.62),
 'khzaaquqa':(34.95,31.60),'khelmuraq':(34.98,31.52),'heitun':(34.93,31.50),'capharorsa':(35.07,31.43),'telkerioth':(35.13,31.30),'yarma':(34.98,31.71),
 'nahalnevallat':(34.95,31.95),'khelaujaelfauqa':(35.45,31.95),'elaleiliyat':(35.46,31.85),'pimasoba':(35.17,33.06),'khkarkara':(35.15,33.04),
 'shavzion':(35.09,32.98),'hammatha':(35.67,32.68),'demerdashnearheliopolis':(31.31,30.08),'tiberiaspalestine':(35.54,32.79),
 'gabbaryalexandria':(29.88,31.19),'hadraalexandrianecropolis':(29.93,31.21),'einfatir':(35.09,31.62),'damon':(35.19,32.87),'hadraalexandria':(29.93,31.21),'aquileia':(13.37,45.77),'taranto':(17.24,40.47),'romecatacombofsspietromarcellino':(12.55,41.88),
 # IJO III
 'duraeuropos':(40.73,34.75),'philippopolis':(36.63,32.85),'admedera':(36.69,33.64),'concordiaitaly':(12.84,45.75),'arcalibanou':(36.04,34.53),
 # CIIP VI (Negev)
 'mampsis':(35.07,31.02),'elusa':(34.65,31.10),'eboda':(34.77,30.79),'sobata':(34.63,30.88),'nessana':(34.43,30.88),'rehovotinthenegev':(34.60,31.03),'birsama':(34.78,31.31),'telira':(35.01,31.18),'magen':(34.43,31.30),'khhura':(34.93,31.30),'mizpeshivta':(34.66,30.91),'bahan':(34.98,32.33),'pardesiya':(34.91,32.30)}
# IJO II: die Edition ordnet nach Landschaften; Fundort aus der FO-Zeile bzw. der Edition (nur eindeutige)
GINS={'IJO II 13':(27.96,40.97),'IJO II 15':(28.72,37.71),'IJO II 19':(28.72,37.71),'IJO II 20':(28.34,37.27),'IJO II 22':(27.58,37.28),'IJO II 24':(28.62,36.83),
 'IJO II 26':(28.32,37.91),'IJO II 29':(27.84,37.86),'IJO II 48':(27.43,38.61),'IJO II 63':(28.04,38.49),'IJO II 64':(28.04,38.49),'IJO II 68':(28.04,38.49),
 'IJO II 71':(28.04,38.49),'IJO II 92':(28.04,38.49),'IJO II 113':(28.04,38.49),'IJO II 131':(28.04,38.49),'IJO II 146':(27.98,38.22),'IJO II 148':(1.25,41.12),
 'IJO II 151':(29.25,41.10),'IJO II 152':(31.75,40.73),'IJO II 166':(34.62,40.02),'IJO II 170':(29.86,38.65),'IJO II 173':(29.40,38.68),'IJO II 174':(29.90,38.70),
 'IJO II 178':(12.50,41.90),'IJO II 186':(29.85,38.33),'IJO II 191':(29.13,37.93),'IJO II 211':(29.98,39.42)}
def _geo(site):
  if not site: return None
  base=site.split('(')[0]; alts=re.findall(r'\(([^)]*)\)',site)
  cands=[base]+base.split('/')+[x for a in alts for x in a.split(',')]
  for x in cands:
    k=_nm(re.sub(r'^\s*mod\.\s*','',x))
    if not k: continue
    if k in GMAN: return GMAN[k]
    k2=GALIAS.get(k,k)
    if k2 in _GZ: return _GZ[k2][0]
    if k2 in GMAN: return GMAN[k2]
  return None
# ---- Querverweise auf andere Corpora (CIJ, JIGRE, JIWE, IJO, CPJ, CIIP) in den Kommentaren ----
XRX=re.compile(r'(?<![A-Za-z])(CIJ|JIGRE|JIWE|IJO|CPJ|CIIP)\s*(?:(I{1,3}|1|2|3)\s*[,.]?\s+)?(\d{1,4})(?![\d])')
CROSS=collections.defaultdict(set)
for iid,pg,x in LINES:
  for m in XRX.finditer(x):
    c,v,n=m.group(1),m.group(2),int(m.group(3))
    if c in ('JIWE','IJO'):
      if not v: continue
      v={'1':'I','2':'II','3':'III'}.get(v,v); key=f'{c} {v} {n}'
    elif c=='CIJ': key=f'CIJ {n}'
    else: key=f'{c} {n}'
    if key!=iid: CROSS[iid].add(key)
print('Querverweise:',sum(len(v) for v in CROSS.values()),'bei',len(CROSS),'Einträgen')
# ---- Ausgabe: inscriptions.json (lesbar) und app/inscr-data.js ----
EN={3:'Painted stucco; epitaph; Aramaic with Hebrew',19:'Fragment of marble column; votive',21:"Amphora with owner's name",28:'Plaque; honorific dedication of part of proseuche',32:'Stele; epitaph; metrical',34:'Stele; epitaph; metrical',36:'Stele; epitaph; metrical',126:'Stele; dedication of proseuche',129:'Plaque; honorific decree',133:'Mummy label; Hebrew',134:'Incense burner',153:'Ossuary; bilingual (Greek and Hebrew)'}
PEN={3:'El-Ibrahimiya, Alexandria (necropolis)',19:'Alexandria (?)',21:'Alexandria',28:'Athribis (Benha)',32:'Leontopolis (Tell el-Yehoudieh)',34:'Leontopolis (Tell el-Yehoudieh)',36:'Leontopolis (Tell el-Yehoudieh)',126:'Uncertain origin',129:'Uncertain origin (bought at Cairo)',133:'Uncertain origin',134:'Uncertain origin (bought at Cairo)',153:'Jerusalem'}
DEN={3:'early Ptolemaic',19:'Roman',21:'Roman',28:'2nd or 1st c. BCE',32:'mid-2nd c. BCE – early 2nd c. CE',34:'mid-2nd c. BCE – early 2nd c. CE',36:'mid-2nd c. BCE – early 2nd c. CE',126:'1st or early 2nd c. CE',129:'Ptolemaic (?)',133:'2nd c. CE or later (?)',134:'4th–5th c. CE',153:'1st c. CE (?)'}
from kw_more import KW2
for _k,_v in KW2.items(): KW.setdefault(_k,_v)
# Art des Bezugs (wie bei ANET „Name“, „Formel“, „Ort“): aus Stichwort und Art der Stellen abgeleitet
def _art(k,v):
  de=KW.get(k,('',''))[0]
  if re.search(r'Amulett|\bFluch\b|Grabfluch|Flüche|Gegenzauber|Schutzformel',de): return 'magic'
  if re.match(r'(?i)(?:seltene[rn]? )?(?:biblische[rn]? )?(?:personen|familien|frauen|bei)?namen?\b',de) or re.search(r'\bNamen? (?:aus|bei|im|in|Schabtai|Jakob)\b|\bName \w',de[:30]): return 'name'
  if re.search(r'Priester|Hohepriest|Levit',de): return 'priest'
  if re.match(r'(?:Griechisches |Seltenes )?(?:Wort|Begriff)\b',de) or re.search(r'Wendung|des Namens',de): return 'word' if 'Namens' not in de else 'name'
  if '„' in de or re.search(r'Zitat|Psalm|Bibelvers|Septuaginta-(?:Rolle|Fragment)',de): return 'quote'
  if any(r['ins']==k and not r.get('o') for r in REFS): return 'rabbinic'
  if v.get('intro') or re.search(r'\b(?:in der Bibel|Ortsname|Ortsliste|Bezirk|Landschaft|Küste|Grenze)\b',de): return 'place'
  if any(r['ins']==k and r['ref'] and re.search(r'Antiquities|War of the Jews|Apion|Philo',r['ref']) for r in REFS): return 'history'
  return 'motif'
# Titel, die beim Einlesen aus dem Literaturverweis statt der Überschrift kamen (CPJ II, Inhaltsverzeichnis)
for _k,_t in {'CPJ 156':'Isidoros and Lampon before Claudius (Acta Isidori)'}.items():
  if _k in INS: INS[_k]['title']=INS[_k]['title_en']=_t
# IJO II ist deutsch: englische Wiedergabe der Überschriften für die englische Oberfläche (eigene Übertragung)
IJO2_EN={1:'A pendant of unknown provenance',2:'A pendant of unknown provenance',3:'The tomb of Iulia from Asia in Jerusalem',4:'Gravestone of Symmachos',5:'A decree of the community',
 8:'The tomb of Aurelius Gaius',10:'A donation for the Jerusalem Temple from Rhodes (?)',13:'The tomb of Eugenis',15:'A seat in the odeion',19:'A Jewish (?) dedication to God',20:'The synagogue',
 22:'A list of names',24:'Shechemites',26:'A donation for the community',29:'A bridge?',47:'The “younger Jews”',48:'The tomb of Straton in Magnesia on the Sipylos',52:'An inscription',
 53:'The fountain of a synagogue',63:'Vow of the priest Samoes',64:'Vow of the comes Paulus',68:'Donation of Aur. Eulogios',71:'Donation',92:'The donation of Aur. Euphrosynos for his son',
 113:'A donation',131:'A liturgical inscription',146:'The tomb of Fabius Zosimos',148:'An archisynagogos from Kyzikos (?) in Tarraco',151:'The tomb of Sanbatis',152:'The tomb of Alexandros',
 153:'A psalm quotation',166:'The tomb of Sara',169:'A dedication',170:'Fragment of a prayer',173:'The tomb of Makaria and Alexandria',174:'The curses of Deuteronomy',176:'A tomb curse',
 178:'The tomb of P. Catilius Hermas from Akmoneia in Rome',185:'The tomb of Ignatios and Dada',186:'A family tomb',191:'The tomb of Nikotimos',205:'The tomb of Aurelia Augusta',
 211:'The tomb of Menis',215:'The Most High God and the holy refuge'}
for _n,_t in IJO2_EN.items():
  _v=INS.get(f'IJO II {_n}')
  if _v and not _v.get('title_en'): _v['title_en']=_t
ins={}
_rab={r['ins'] for r in REFS if not r.get('o')}
miss=[k for k in INS if k not in KW and k in _rab]
if miss: print('ohne Stichwort (mit rabbinischen Stellen):',miss)
if os.environ.get('KWCTX'):  # Arbeitshilfe: Zusammenhang der Stellen bei Einträgen ohne Stichwort
  _need=[k for k in INS if k not in KW]
  _byl=collections.defaultdict(list)
  for i,p,x in LINES: _byl[i].append(x)
  _out={}
  for k in _need:
    v=INS[k]; rs=[r['raw'] for r in REFS if r['ins']==k]
    ctx=[]
    for raw in rs[:6]:
      for x in _byl.get(k,[]):
        j=x.find(raw)
        if j>=0: ctx.append(re.sub(r'\s+',' ',x[max(0,j-170):j+len(raw)+60])); break
    _out[k]=dict(t=v.get('title') or v.get('title_en') or '',site=v.get('site_en') or v.get('site') or '',refs=rs,ctx=ctx)
  json.dump(_out,open(os.environ['KWCTX'],'w'),ensure_ascii=False,indent=0)
print('Einträge nur mit Bibel/Josephus/Qumran:',sum(1 for k in INS if k not in _rab))
for k,v in INS.items():
  if v['c']=='JIGRE' and v.get('new'):
    ins[k]=dict(c='JIGRE',n=v['n'],site=v['site'],t=v['title'],date=v['date'],**({'t_en':'Inscription'} if v['title']=='Inschrift' else {}))
  elif v['c']=='JIGRE':
    n=v['n']; ins[k]=dict(c='JIGRE',n=n,site=v['site'],site_en=PEN[n],t=v['title'],t_en=EN[n],date=v['date'],date_en=DEN[n])
  elif v['c'] in ('JIWE','CPJ','IJO') and not v.get('intro'): ins[k]=dict(c=v['c'],n=v['n'],vol=v['vol'],site=v['site'],site_en=v.get('site_en',v['site']),t=v['title'],t_en=v['title_en'],date=v['date'],date_en=v['date_en'],**({'p':v['page']} if v.get('page') else {}),**({'sig':v['sig']} if v.get('sig') else {}))
  elif v['c']=='HLE': ins[k]=dict(c='HLE',au=v['author'],t=v['title'],p=v['page'])
  elif v.get('intro'): ins[k]=dict(c=v['c'],intro=1,vol=v['vol'],site=v['site'] or '',**({'t':v['title']} if v['c']!='CIIP' else {}),**({'t_en':v['title_en'],'site_en':v['site_en']} if v.get('title_en') else {}))
  else: ins[k]=dict(c='CIIP',n=v['n'],vol=v['vol'],site=v['site'],t=v['title'],find=v.get('find',''),p=v.get('page'))
  if k in KW: ins[k]['k'],ins[k]['k_en']=KW[k]
  ins[k]['a']=_art(k,v)
  g=GINS.get(k) or (_geo(v.get('site_en') or v.get('site') or '') if v['c']!='HLE' else None)
  if g: ins[k]['g']=[round(g[0],3),round(g[1],3)]
  if CROSS.get(k): ins[k]['x']=sorted(CROSS[k],key=lambda z:(z.split()[0],[int(t) if t.isdigit() else 0 for t in z.split()[1:]]))
fix={'Mishnah Moed Katan 3:8':'Mishnah Moed Katan 3:8-9','Mishnah Eduyot 5:6':'Mishnah Eduyot 5:6-7'}
refs=[[fix.get(r['ref'],r['ref']) if r['ins'].startswith('JIGRE') else r['ref'],r['ins'],re.sub(r'\s+',' ',r['raw']).strip(' ,(;'),r.get('page')]+([1] if r.get('o') else []) for r in REFS]
# ---- Erwähnte Personen: CIIP aus dem kumulativen Namensregister (Bd. VI/2), IJO III aus dem Register „Biblical figures, angels and demons“ ----
from names_index import ciip_names
_PN=ciip_names(os.path.join(SRC,'negev2.txt'))
_IJO3PN={'Syr76':['David','Ramiel','Ugrit'],'Syr96':['Mose'],'Syr97':['Mose'],'Syr98':['Mose'],'Syr99':['Mose','Levi'],'Syr100':['Salomo'],
 'Syr102':['Aaron'],'Syr103':['David','Samuel','Hanna (?)'],'Syr104':['Ahasveros','Ester','Mordechai'],'Syr105':['Elija'],'Syr106':['Hiël']}
_IJO3PN_EN={'Mose':'Moses','Salomo':'Solomon','Hanna (?)':'Hannah (?)','Ahasveros':'Ahasuerus','Ester':'Esther','Elija':'Elijah','Hiël':'Hiel'}
_np=0
for _k,_x in ins.items():
  if _x['c']=='CIIP' and not _x.get('intro') and _PN.get(_x['n']): _x['pn']=_PN[_x['n']]; _np+=1
  if _x['c']=='IJO' and _x.get('sig') in _IJO3PN: _x['pn']=_IJO3PN[_x['sig']]; _x['pn_en']=[_IJO3PN_EN.get(z,z) for z in _x['pn']]; _np+=1
print('Einträge mit Personen aus Registern:',_np)
# ---- Datierung: CIIP-Titel enden auf die Datierung der Edition („…, 1 c. BCE-1 c. CE“) -> eigenes Feld, deutsch ohne „Chr.“ ----
_DT=re.compile(r',\s*((?:ca\.\s*|late\s+|later\s+|early\s+|before\s+|mid\s+|(?:2nd|second|1st|first)\s+half\s+of\s+)*(?:I|\d+)[^,]*?\b(?:BCE|CE|BC|AD|c\.)[\s()?.]*)$')
def _de_date(d):
  s=d.strip().rstrip('.').strip()
  s=re.sub(r'\bI\b','1',s)
  s=re.sub(r'(?:2nd|second)\s+half\s+of\s+','2. Hälfte ',s); s=re.sub(r'(?:1st|first)\s+half\s+of\s+','1. Hälfte ',s)
  s=re.sub(r'(\d+)(\s*[-–/]\s*(?:early|late|later|mid)\s+)(?=\d+\.?\s*c\b)',r'\1.\2',s)
  s=re.sub(r'(\d+)\s*[-–]\s*(\d+)\.?\s*c\.?(?=\s|$|\(|\?)',r'\1.–\2. Jh.',s)
  s=re.sub(r'(\d+)\s*/\s*(?:early\s+)?(\d+)\.?\s*c\.?(?=\s|$|\(|\?)',r'\1./\2. Jh.',s)
  s=re.sub(r'(\d+)\.?\s*c\.?(?=\s|$|\(|\?|-|–)',r'\1. Jh.',s)
  for a,b in (('later ','spätes '),('late ','spätes '),('early ','frühes '),('mid ','Mitte '),('mid-','Mitte '),('ca. ','um '),('before ','vor ')): s=s.replace(a,b)
  s=re.sub(r'\s*\b(?:BCE|BC)\b',' v.',s); s=re.sub(r'\s*\b(?:CE|AD)\b','',s)
  s=re.sub(r'\s*-\s*','–',s); s=re.sub(r'\s*\(\?\)|\s*\?$',' (?)',s); s=re.sub(r'\s+',' ',s).strip()
  return s
_OKD=re.compile(r'^(?:[\d./–\s]|Jh\.|v\.|um|vor|spätes|frühes|Mitte|Hälfte|\(\?\)| )+$')
_nd=0
for _k,_x in ins.items():
  if _x['c']=='CIIP' and not _x.get('intro'):
    _m=_DT.search(_x.get('t',''))
    if _m:
      _g=_de_date(_m.group(1))
      if _OKD.match(_g) and re.search(r'\d',_g):
        _x['date']=_g; _x['date_en']=re.sub(r'\s*-\s*','–',_m.group(1).strip().rstrip('.')); _x['t']=_x['t'][:_m.start()].rstrip(); _nd+=1
  for _f in ('date',):
    if _x.get(_f): _x[_f]=re.sub(r'\s*n\.\s*Chr\.','',re.sub(r'\s*v\.\s*Chr\.',' v.',_x[_f])).strip()
# JIGRE-Einträge ohne englische Datierungstabelle: Datierung der Edition (OCR) von Hand ins Deutsche
_JD={'JIGRE 33':('Mitte 2.–1. Jh. v.','mid-2nd–1st century B.C.'),'JIGRE 39':('Mitte 2. Jh. v.','mid-2nd century B.C.'),'JIGRE 38':('Mitte 2. Jh. v.','mid-2nd century B.C.'),
 'JIGRE 35':('3.–2. Jh. v. – Anf. 2. Jh.','3rd–2nd century B.C. – early 2nd century A.D.'),'JIGRE 48':('Mitte 2. Jh. v. – Anf. 2. Jh. (30 v.?)','mid-2nd century B.C. – early 2nd century A.D. (30 B.C.?)'),
 'JIGRE 16':('spätrömisch','late Roman'),'JIGRE 127':('spätrömisch (?)','late Roman (?)'),'JIGRE 151':('unsicher','uncertain'),
 'JIGRE 114':('1. Jh. v. oder 1. Jh. (49 v.?)','1st century B.C. or A.D. (49 B.C.?)'),'JIGRE 106':('1. Jh. v. oder 1. Jh. (47 v.?)','1st century B.C. or A.D. (47 B.C.?)'),
 'JIGRE 29':('1. Jh. v. oder 1. Jh.','1st century B.C. or A.D.'),'JIGRE 107':('1. Jh. v. oder 1. Jh.','1st century B.C. or A.D.'),'JIGRE 27':('2. oder 1. Jh. v.','2nd or 1st century B.C.'),
 'JIGRE 13':('37 v. (?)','37 B.C. (?)'),'JIGRE 10':('spätes 3. – Mitte 2. Jh. v.','late 3rd–mid-2nd century B.C.'),'JIGRE 43':('5 (?)','A.D. 5 (?)'),'JIGRE 65':('1 (?)','A.D. 1 (?)'),
 'JIGRE 31':('Mitte 2. Jh. v. – Anf. 2. Jh.','mid-2nd century B.C. – early 2nd century A.D.'),'JIGRE 50':('Mitte 2. Jh. v. – Anf. 2. Jh.','mid-2nd century B.C. – early 2nd century A.D.'),
 'JIGRE 104':('Mitte 2. Jh. v. – Anf. 2. Jh.','mid-2nd century B.C. – early 2nd century A.D.'),'JIGRE 41':('Mitte 2. Jh. v. – Anf. 1. Jh. (12 v.?)','mid-2nd century B.C. – early 1st century A.D. (12 B.C.?)'),
 'JIGRE 42':('Mitte 2. Jh. v. – Anf. 1. Jh.','mid-2nd century B.C. – early 1st century A.D.'),'JIGRE 141':('2. Jh. (?)','2nd century A.D. (?)'),'JIGRE 30':('117 v.','117 B.C.'),
 'JIGRE 113':('34 oder 33 v.','34 or 33 B.C.'),'JIGRE 20':('spätptolemäisch oder römisch (?)','late Ptolemaic or Roman (?)'),'JIGRE 7':('frühptolemäisch','early Ptolemaic')}
for _k,(_d,_e) in _JD.items():
  if _k in ins and not ins[_k].get('date_en'): ins[_k]['date'],ins[_k]['date_en']=_d,_e
print('Datierungen aus CIIP-Titeln:',_nd)
json.dump(dict(ins=ins,refs=refs),open(os.path.join(HERE,'inscriptions.json'),'w'),ensure_ascii=False,indent=1)
open(os.path.join(HERE,'../../inscr-data.js'),'w').write('// Generated by tools/ciip/build.py – rabbinische Stellen in den Kommentaren von CIIP I–V und im Register von JIGRE (nur Verweisdaten).\nwindow.INSCR_DATA='+json.dumps(dict(ins=ins,refs=refs),ensure_ascii=False,separators=(',',':'))+';\n')

print('mit Koordinaten:',sum(1 for x in ins.values() if x.get('g')),'von',len(ins))
