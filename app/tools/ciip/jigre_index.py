# JIGRE (Horbury/Noy 1992): Register der Quellen (Altes Testament, Apokryphen, Pseudepigraphen, jüdische Texte: Aristeas, Sibyllinen, Philo, Josephus)
# -> [(Stelle wie gedruckt, Sefaria-Stelle oder None, Art, [JIGRE-Nummern])]; dazu Kopfdaten der Inschriften (Ort, Datum, Art)
import re
OT={'Genesis':'Genesis','Exodus':'Exodus','Leviticus':'Leviticus','Numbers':'Numbers','Deuteronomy':'Deuteronomy','Joshua':'Joshua','Judges':'Judges','Ruth':'Ruth',
 'I Samuel':'I Samuel','II Samuel':'II Samuel','I Kings':'I Kings','II Kings':'II Kings','I Chronicles':'I Chronicles','II Chronicles':'II Chronicles','Ezra':'Ezra','Nehemiah':'Nehemiah',
 'Esther':'Esther','Job':'Job','Psalms':'Psalms','Proverbs':'Proverbs','Ecclesiastes':'Ecclesiastes','Song of Songs':'Song of Songs','Isaiah':'Isaiah','Jeremiah':'Jeremiah',
 'Lamentations':'Lamentations','Ezekiel':'Ezekiel','Daniel':'Daniel','Hosea':'Hosea','Joel':'Joel','Amos':'Amos','Obadiah':'Obadiah','Jonah':'Jonah','Micah':'Micah','Nahum':'Nahum',
 'Habakkuk':'Habakkuk','Zephaniah':'Zephaniah','Haggai':'Haggai','Zechariah':'Zechariah','Malachi':'Malachi',
 'Tobit':'Book of Tobit','Judith':'Book of Judith','Ecclesiasticus':'Ben Sira','Ben Sira':'Ben Sira','Sirach':'Ben Sira','Wisdom':'The Wisdom of Solomon','Wisdom of Solomon':'The Wisdom of Solomon',
 'I Maccabees':'The Book of Maccabees I','II Maccabees':'The Book of Maccabees II','Jubilees':'Book of Jubilees','I Enoch':'Das Buch Henoch','Enoch':'Das Buch Henoch'}
def fixroman(s):
  s=s.replace('X X','xx').replace('X V','xv').replace('X I','xi').replace('Ix','lx').replace('xHx','xlix').replace('H','li')
  s=re.sub(r'\bX\b','x',s); s=re.sub(r'^([ivxlc]+)(\d)',r'\1 \2',s.strip().lower()); return s
R={'i':1,'v':5,'x':10,'l':50,'c':100}
def rom(x):
  v=0;p=0
  for ch in reversed(x):
    c=R[ch]; v=v-c if c<p else v+c; p=max(p,c)
  return v
def parse(path):
  L=open(path,encoding='utf8').read().split('\n')
  a=next(i for i,l in enumerate(L) if l.strip()=='a. OLD TESTAMENT' and i>12000)
  b=next(i for i,l in enumerate(L) if l.strip()=='HEBREW AND ARAMAIC' and i>a)
  sec='ot'; book=None; out=[]
  for l in L[a:b]:
    t=l.strip()
    if not t or re.match(r'^(\d+|INDEX|JEWISH INSCRIPTIONS OF EGYPT)$',t): continue
    if re.match(r'^[a-e]\.\s',t): sec={'a':'ot','b':'apoc','c':'pseud','d':'nt','e':'jewish'}[t[0]]; book=None; continue
    if t in ('GREEK','New Testament Apocrypha'): continue
    m=re.match(r'^(.*?\S)\s{2,}([\d;\s]+)$',t)
    if not m:
      book=re.sub(r'\s*\(.*\)$','',t).replace('11 ','II ').replace('U ','II ').replace('SibylHne','Sibylline'); continue
    loc,tg=m.group(1),[int(x) for x in re.findall(r'\d+',m.group(2))]
    out.append((sec,book,loc,tg))
  return out
def heads(path):
  L=open(path,encoding='utf8').read().split('\n'); H={}
  for i,l in enumerate(L[:12000]):
    m=re.match(r'^(\d{1,3})\s*(?:\([^)]*\))?\s*:\s*(.+)$',l)
    if not m: continue
    n=int(m.group(1)); txt=re.sub(r'\s+',' ',m.group(2)+' '+L[i+1].strip())
    parts=txt.split(':',1)
    if len(parts)<2 or n in H: continue
    place=parts[0].strip(); rest=parts[1].strip()
    mm=re.match(r'^(.*?\.)\s+([A-Z][^.]*(?:;[^.]*)*)\.',rest)
    date,kind=(mm.group(1).strip(' .'),mm.group(2).strip()) if mm else (rest[:60],'')
    H[n]=(place,date,kind)
  return H
