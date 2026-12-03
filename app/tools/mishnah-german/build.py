#!/usr/bin/env python3
"""Source-preserving, explicitly provisional German–Kaufmann word alignment."""
import collections,gzip,hashlib,html,json,math,pathlib,re,unicodedata,sys
P=pathlib.Path(__file__).resolve().parent;ROOT=P.parents[1]
# Add editions using the frozen model without rewriting any existing word links.
APPEND='--append-missing-versions' in sys.argv
existing={}
if APPEND:
 import subprocess
 existing=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs'),vm=require('vm');let w={window:{}};vm.runInNewContext(fs.readFileSync('app/mishnah-german-catalog.js','utf8'),w);const out={};for(const [title,c] of Object.entries(w.window.MISHNAH_GERMAN_CATALOG)){let s={window:{}};vm.runInNewContext(fs.readFileSync('app/'+c.file,'utf8'),s);out[title]=s.window.MISHNAH_GERMAN_BOOKS[title];}process.stdout.write(JSON.stringify(out));"],cwd=ROOT.parent))
from html.parser import HTMLParser
class Plain(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.out=[]
 def handle_starttag(self,t,a):
  a=dict(a);skip=any(x[1] for x in self.stack) or 'footnote' in a.get('class','').split() or 'footnote-marker' in a.get('class','').split()
  if t not in ('br','hr','img','wbr','input'):self.stack.append((t,skip))
  elif t in ('br','hr') and not skip:self.out.append(' ')
 def handle_endtag(self,t):
  for i in range(len(self.stack)-1,-1,-1):
   if self.stack[i][0]==t:self.stack=self.stack[:i];break
 def handle_data(self,t):
  if not any(x[1] for x in self.stack):self.out.append(t)
def plain(s):
 p=Plain();p.feed(s or '');return re.sub(r'\s+',' ',''.join(p.out)).strip()
def he(s):return ''.join(c for c in unicodedata.normalize('NFD',s) if '\u05d0'<=c<='\u05ea').translate(str.maketrans('ךםןףץ','כמנפצ'))
def de(s):return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if c.isalpha() and not unicodedata.combining(c))
# Own lexical starting correspondences from Mishnah usage, not biblical dictionary entries.
SEEDS={
 'ר':'rabbi r', 'רבי':'rabbi r','רבן':'rabban', 'אומ':'sagt spricht sagen', 'או':'sagt spricht oder', 'אומר':'sagt spricht', 'אומרים':'sagen sprechen', 'אמר':'sagte sprach sagt', 'יהודה':'jehuda juda', 'יוסי':'jose josi', 'יוסה':'jose josi', 'שמעון':'simon schimon', 'אליעזר':'eliezer', 'אלעזר':'eleazar elazar', 'יהושע':'josua', 'עקיבא':'akiba', 'מאיר':'meir', 'גמליאל':'gamaliel', 'הלל':'hillel', 'שמאי':'schammaj schammai', 'חכמים':'weisen gelehrten', 'כהן':'priester', 'כהנים':'priester', 'הכהנים':'priester', 'בית':'haus hause', 'שני':'zwei zweite zweiten', 'שנים':'zwei', 'שלשה':'drei', 'שלוש':'drei', 'ארבע':'vier', 'ארבעה':'vier', 'חמש':'fünf', 'חמשה':'fünf', 'שש':'sechs', 'שבע':'sieben', 'שמונה':'acht', 'תשע':'neun', 'עשר':'zehn', 'אחד':'ein eines einer einerlei', 'אחת':'eine eines', 'שבת':'sabbat sabbath', 'יום':'tag tage', 'ימים':'tage tagen', 'לילה':'nacht', 'שעה':'stunde zeit', 'משעה':'zeit stunde', 'שעות':'stunden', 'שמע':'schema šema', 'קורין':'liest lesen', 'מאימתי':'wann welcher', 'בערבים':'abend abends', 'נכנסים':'eintreten', 'לאכול':'essen', 'בתרומתן':'hebe heben', 'תרומה':'hebe', 'התרומה':'hebe', 'אשמורה':'nachtwache', 'האשמורת':'nachtwache', 'הראשונה':'erste ersten', 'ראשון':'erste ersten', 'חצות':'mitternacht', 'השחר':'morgenröte morgenrot', 'עמוד':'säule', 'בניו':'söhne söhne', 'משתה':'gastmahl hochzeitsmahl', 'המשתה':'gastmahl hochzeitsmahle', 'יין':'wein', 'מים':'wasser', 'המים':'wasser', 'פת':'brot', 'לחם':'brot', 'עץ':'baum holz', 'האילן':'baum baume', 'אילן':'baum baume', 'הארץ':'erde landes', 'הפירות':'früchte', 'פירות':'früchte', 'אדם':'mensch jemand', 'האדם':'mensch', 'אשה':'frau', 'האשה':'frau', 'נשים':'frauen', 'האיש':'mann', 'איש':'mann', 'קטן':'minderjährige unmündige', 'שדה':'feld acker', 'שדות':'felder', 'בהמה':'vieh tier', 'הבהמה':'vieh tier', 'חיה':'wild tier', 'שור':'ochse rind', 'השור':'ochse rind', 'חמור':'esel', 'כלים':'geräte gefäße', 'הכלים':'geräte gefäße', 'כלי':'gerät gefäß', 'טהור':'rein', 'טהורה':'rein', 'טהורים':'rein', 'טמא':'unrein', 'טמאה':'unrein', 'טמאים':'unrein', 'טומאה':'unreinheit', 'טהרה':'reinheit', 'מותר':'erlaubt', 'מותרין':'erlaubt', 'מותרת':'erlaubt', 'אסור':'verboten', 'אסורין':'verboten', 'אסורה':'verboten', 'חייב':'pflichtig schuldig verpflichtet', 'חייבין':'pflichtig schuldig verpflichtet', 'פטור':'frei befreit', 'פטורין':'frei befreit', 'פסול':'unbrauchbar ungültig', 'כשר':'gültig brauchbar', 'אין':'nicht kein', 'אינו':'nicht', 'אינה':'nicht', 'לא':'nicht', 'כן':'so ja', 'הן':'ja sie', 'כל':'alle jeder', 'זה':'dies dies ist', 'זו':'diese dies', 'אם':'wenn falls', 'או':'oder', 'על':'auf über wegen', 'תחת':'unter', 'בין':'zwischen', 'לפני':'vor', 'לאחר':'nach', 'אחר':'nach andere', 'עד':'bis', 'מן':'von', 'ומנ':'und von', 'של':'des von', 'אבל':'aber', 'אלא':'sondern nur', 'ואם':'wenn', 'ואינו':'nicht', 'ואין':'nicht kein', 'ולא':'nicht', 'דברי':'worte ansicht', 'דבר':'sache ding', 'שנאמר':'heisst heißt steht', 'כתוב':'geschrieben steht', 'ישראל':'israel israeliten', 'ירושלים':'jerusalem', 'המקדש':'heiligtum tempel', 'חלה':'hebe teighebe', 'מעשר':'zehnte zehnten', 'המעשר':'zehnte zehnten', 'פאה':'feldecke ecke', 'לקט':'nachlese', 'שכחה':'vergessene vergessen', 'דמאי':'demaj', 'שביעית':'siebentjahr siebenten', 'פסח':'passah pesach', 'מצה':'ungesäuertes mazze', 'חמץ':'gesäuertes sauerteig', 'נגע':'aussatz', 'המת':'tote toten', 'מת':'tote toten', 'נדר':'gelübde', 'נדרים':'gelübde', 'הגט':'scheidebrief', 'גט':'scheidebrief', 'פרוטה':'peruta', 'דינר':'denar dinar', 'דינרים':'denare dinare', 'זוז':'zuz sus', 'לוג':'log', 'קב':'kab', 'סאה':'sea saa', 'כזית':'olivengröße olivengroß', 'כביצה':'eigröße eigroß'
}
def stem(s):
 s=s.replace('ß','ss')
 if len(s)>4:
  for end in ('innen','ungen','ern','er','en','es','em','e','n','s','t'):
   if s.endswith(end) and len(s)-len(end)>=3:return s[:-len(end)]
 return s
seed={he(h):set(map(de,ds.split())) for h,ds in SEEDS.items()};STOP=set('der die das den dem des ein eine eines einer einem einen und zu zur zum von an am im in mit für auf es ist sind er sie man wird werden hat haben als so da bis aus bei über'.split())
lexical=json.load(open(P/'lexical-starts.json'))
for word,glosses in lexical.items():
 for gloss in glosses:
  gloss=re.sub(r'\([^)]*\)','',gloss)
  for g in re.findall(r'[A-Za-zÄÖÜäöüß]+',gloss):
   x=de(g)
   if len(x)>=3 and x not in STOP|{'auch','oder','anderes','lexem','name','wort','personenname','tannait','nicht','einer','etwas','gewisse','umstritten','bestimmung'}:seed.setdefault(he(word),set()).add(x)
for h,words in {'משה':'moses mose mosche','קיבל':'empfangen erhielt empfing','קבל':'empfangen erhielt empfing','מסר':'überliefern überliefert','מסרה':'überliefert','ומסרה':'überliefert','לזקנים':'ältesten','זקנים':'ältesten','לנביאים':'propheten','ונביאים':'propheten','תורה':'tora gesetz gesetzes','תלמוד':'studium lernen','ותלמוד':'studium lernen','גמילות':'wohltätigkeit liebestätigkeit','חסדים':'wohltätigkeit liebestätigkeit','והקרן':'kapital stamm','מפירותיהן':'früchte früchten','הפאה':'ecke feldecke','הראיון':'erscheinen','שיעור':'mass maß grenze','דברים':'dinge','דברין':'dinge'}.items():seed.setdefault(he(h),set()).update(de(w) for w in words.split())
corpus=json.load(open(P/'sources/corpus.json'));samples=[];records=[]
for book in corpus:
 for key,v in book['versions'].items():
  for ci,chapter in enumerate(v['text'],1):
   for mi,raw in enumerate(chapter,1):
    if not isinstance(raw,str) or not raw.strip():continue
    ref=f'{ci}:{mi}';unit=book['units'].get(ref);text=plain(raw);tokens=list(re.finditer(r'\S+',text));hs=[he(w) for w in unit['words']] if unit else []
    ds=[de(t[0]) for t in tokens];bracketed=[];depth=0
    for t in tokens:
     bracketed.append(depth>0 or any(c in t[0] for c in '(['));depth=max(0,depth+sum(t[0].count(c) for c in '([')-sum(t[0].count(c) for c in ')]'))
    r={'book':book,'key':key,'ref':ref,'text':text,'tokens':tokens,'hs':hs,'ds':ds,'bracketed':bracketed};records.append(r)
    if hs and ds and len(hs)<220 and len(ds)<320:samples.append((sorted(set(x for x in hs if x)),collections.Counter(x for x in ds if x),{x:sum((i+.5)/len(hs) for i,h in enumerate(hs) if h==x)/hs.count(x) for x in set(hs) if x},{x:sum((i+.5)/len(ds) for i,d in enumerate(ds) if d==x)/ds.count(x) for x in set(ds) if x}))
# Match existing Mishnah gloss stems to the actual inflected words of these German sources.
vocab={d for _,ds,_,_ in samples for d in ds};stems=collections.defaultdict(set)
for d in vocab:stems[stem(d)].add(d)
for h,words in list(seed.items()):seed[h]={d for w in words for d in stems.get(stem(w),set())}
# Sparse IBM-1 lexical model; NULL and low-confidence words remain unassigned.
model=P/'sources/model.json.gz'
modelKey=hashlib.sha256(json.dumps([{'units':{r:u['words'] for r,u in b['units'].items()},'versions':{k:v['text'] for k,v in b['versions'].items()}} for b in corpus],ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()+json.dumps({h:sorted(v) for h,v in seed.items()},sort_keys=True).encode()+b'position-aware-mishnah-v2').hexdigest()
cached=json.load(gzip.open(model,'rt')) if model.exists() else {}
if APPEND and not cached.get('lex'):raise RuntimeError('Append requires the existing trained model; run the full build first')
if APPEND or cached.get('key')==modelKey:
 lex=cached['lex']
else:
 lex=collections.defaultdict(dict)
 for hs,ds,_,_ in samples:
  for h in hs:
   for d in ds:lex[h].setdefault(d,1.)
 for h,words in seed.items():
  for d in words:lex[h][d]=100.
 for h,ds in lex.items():
  total=sum(ds.values());lex[h]={d:n/total for d,n in ds.items()}
 for iteration in range(5):
  counts=collections.defaultdict(lambda:collections.defaultdict(float));totals=collections.defaultdict(float)
  for hs,ds,hp,dp in samples:
   for d,frequency in ds.items():
    vals=[lex[h].get(d,0)*math.exp(-6*abs(hp[h]-dp[d])) for h in hs];den=sum(vals)+.015
    for h,value in zip(hs,vals):
     if value:amount=frequency*value/den;counts[h][d]+=amount;totals[h]+=amount
  for h,words in seed.items():
   for d in words:counts[h][d]+=18.;totals[h]+=18.
  lex={h:{d:c/totals[h] for d,c in ds.items()} for h,ds in counts.items()}
  print('EM',iteration+1,flush=True)
 with gzip.open(model,'wt') as f:json.dump({'key':modelKey,'lex':lex},f)
# Decoding-only explicit Mishnah correspondences and prefixed forms, kept provisional.
extra={'אלו':'folgendes folgende diese','הפיאה':'ecke feldecke','והביכורין':'erstlinge erstlingsfrüchte','יציאות':'hinaus hinaustragens hineintragens','יהושע':'josua joschua','הגדולה':'grossen großen grosse große'}
for h,words in extra.items():seed.setdefault(he(h),set()).update(d for w in words.split() for d in stems.get(stem(de(w)),set()))
forms={h for r in records for h in r['hs']}
for h in forms:
 if not seed.get(h):
  for pre in ('וה','וש','וב','ול','שה','ש','ו','ה','ל','ב','כ','מ'):
   if h.startswith(pre) and len(h)>len(pre)+1 and seed.get(h[len(pre):]):seed[h]=set(seed[h[len(pre):]]);break
# The explicit core meanings override broad form-candidate unions during decoding.
for h,words in SEEDS.items():seed[he(h)]={d for w in words.split() for d in stems.get(stem(de(w)),set())}
seed.setdefault(he('גמליאל'),set()).update(stems.get(stem('gamliel'),set()))
# Context-distinct anchors; no sequential one-to-one pairing to fill gaps.
bybook=collections.defaultdict(lambda:collections.defaultdict(dict));stats=collections.Counter()
reviewFiles=[P/'reviewed-prefixes.json',*sorted(P.glob('context-review-*.json'))]
reviews={(x['title'],x['version'],x['ref']):x for f in reviewFiles for x in json.load(open(f))}
hCounts=collections.Counter(h for hs,_,_,_ in samples for h in hs)
for r in records:
 if APPEND and r['key'] in existing.get(r['book']['title'],{}).get('versions',{}):continue
 hs,ds=r['hs'],r['ds'];groups=[]
 for j,(tok,d) in enumerate(zip(r['tokens'],ds)):
  anchors=[];confidence=0.
  if d and hs and not r['bracketed'][j]:
   scored=[]
   for i,h in enumerate(hs):
    if not h:continue
    if seed.get(h) and d not in seed[h]:continue
    if not seed.get(h) and hCounts[h]<5:continue
    p=lex.get(h,{}).get(d,0);distance=abs((i+.5)/len(hs)-(j+.5)/len(ds));score=p*math.exp(-12*distance)
    if d in seed.get(h,set()):score*=3
    if distance<=.28:scored.append((score,p,i))
   scored.sort(reverse=True)
   if scored:
    best,p,i=scored[0];second=scored[1][0] if len(scored)>1 else 0;ratio=best/(second+1e-8)
    if (p>=.25 and ratio>=2.0 or d in seed.get(hs[i],set()) and ratio>=1.15) and d not in STOP:
     anchors=[i];confidence=round(min(.99,p*ratio/(1+p*ratio)),3)
   # Explicit lexical word-group candidates, particularly split proper names.
   for length in (2,3):
    for i in range(len(hs)-length+1):
     joined=''.join(hs[i:i+length])
     if d in seed.get(joined,set()) and all(len(x)<=4 for x in hs[i:i+length]) and (not anchors or any(x in range(i,i+length) for x in anchors)):
      anchors=list(range(i,i+length));confidence=.7
  groups.append({'de':tok[0],'he':anchors,'status':'machine' if anchors else 'uncertain','confidence':confidence})
 # Function words and punctuation stay with the adjacent evidenced German phrase.
 for j,g in enumerate(groups):
  if g['he'] or r['bracketed'][j] or r['ds'][j] not in STOP|{''}:continue
  for k in (j+1,j-1,j+2):
   if 0<=k<len(groups) and not r['bracketed'][k] and groups[k]['he'] and abs(k-j)<=2 and not (k<j and re.search(r'[.!?;:]$',groups[k]['de'])):
    g['he']=groups[k]['he'][:];g['status']='machine';g['confidence']=groups[k]['confidence'];break
 review=reviews.get((r['book']['title'],r['key'],r['ref']))
 if review:
  hashes=review['sourceHashes']
  assert hashes['heWordsSha256']==hashlib.sha256(json.dumps(r['book']['units'].get(r['ref'],{}).get('words',[]),ensure_ascii=False,separators=(',',':')).encode()).hexdigest(),'Reviewed Hebrew source changed'
  assert hashes['germanMainTextSha256']==hashlib.sha256(r['text'].encode()).hexdigest(),'Reviewed German source changed'
  words=review.get('wordReview')
  alignment=words or review
  if words:
   assert review.get('fullUnit') and words['reviewer'] and words['reviewedOn'],'Unsigned word review'
   assert words['editionTextHash']==r['book']['versions'][r['key']]['textHash'] and words['witnessSha256']==r['book']['witnessSha256'],'Stale word review'
  prefix=' '.join(g['de'] for g in alignment['groups']);assert r['text']==prefix if review.get('fullUnit') else r['text'].startswith(prefix+' ')
  n=len(prefix.split());replacement=[]
  for ref,source in review.get('crossUnitSources',{}).items():
   actual=r['book']['units'][ref]['words']
   assert actual==source['he'] and hashlib.sha256(json.dumps(actual,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()==source['heWordsSha256'],'Cross-unit source changed'
  for g in alignment['groups']+alignment.get('unrenderedHebrew',[]):
   target=review['crossUnitSources'][g['heRef']]['he'] if g.get('heRef',r['ref'])!=r['ref'] else hs
   if 'displayAt' in g:
    position=g['displayAt']
    valid_position=(bool(g.get('note','').strip()) and any(c.isalnum() for c in g.get('de',''))) if position is None else type(position) is int and 0<=position<len(target)
    assert valid_position and g.get('de') and not g['he'] and not g.get('candidateHe') and g.get('status','reviewed')=='reviewed','Invalid display position for German addition'
   assert all(type(i) is int and 0<=i<len(target) for i in g['he']+g.get('candidateHe',[])),'Invalid review word index'
  for g in alignment['groups']:
   assert not review.get('fullUnit') or g.get('status','reviewed') in ['reviewed','uncertain'],'Unchecked group in complete review'
   replacement.append({**g,'status':g.get('status','reviewed'),'confidence':0. if g.get('status')=='uncertain' else 1.})
  groups=replacement+groups[n:]
 # Adjacent German words with one shared anchor form a single displayed phrase.
 merged=[]
 for g in groups:
  if not (review and review.get('fullUnit')) and merged and g['he'] and merged[-1]['he']==g['he'] and merged[-1]['status']==g['status'] and merged[-1].get('heRef')==g.get('heRef') and merged[-1].get('note')==g.get('note'):
   merged[-1]['de']+=' '+g['de'];merged[-1]['confidence']=min(g['confidence'],merged[-1]['confidence'])
  else:merged.append(g)
 assert ' '.join(x['de'] for x in merged)==r['text']
 unit={'text':r['text'],'he':r['book']['units'].get(r['ref'],{}).get('words',[]),'groups':merged,'status':'machine' if hs else 'missing-hebrew-unit','reviewNote':review.get('note','') if review else ''}
 if review and review.get('fullUnit'):
  unit['status']='context-reviewed';unit['contextReview']={k:review[k] for k in ['reviewer','reviewedOn','scope','sourceHashes']};unit['contextReview']['unrenderedHebrew']=review.get('unrenderedHebrew',[])
  if words:
   unit['status']='word-reviewed'
   unit['wordReview']={**{k:v for k,v in words.items() if k!='groups'},'sourceHashes':review['sourceHashes']}
  if review.get('sourceEvidence'):unit['contextReview']['sourceEvidence']=review['sourceEvidence']
 bybook[r['book']['title']][r['key']][r['ref']]=unit
 stats['germanWords']+=len(groups);stats['mappedGermanWords']+=sum(bool(g['he']) for g in groups);stats['units']+=1
OUT=ROOT/'mishnah-german';OUT.mkdir(exist_ok=True);catalog={};summary={}
for b in corpus:
 versions={}
 for key,v in b['versions'].items():
  units=existing[b['title']]['versions'][key]['units'] if APPEND and key in existing[b['title']]['versions'] else bybook[b['title']][key];versions[key]={k:v[k] for k in ['rel','versionTitle','label','textHash']};versions[key]['units']=units
  summary.setdefault(key,collections.Counter()).update(books=1,units=len(units),contextReviewedUnits=sum(bool(u.get('contextReview')) for u in units.values()),wordReviewedUnits=sum(bool(u.get('wordReview')) for u in units.values()),reviewedGermanWords=sum(sum(len(g['de'].split()) for g in u['groups'] if g['status']=='reviewed') for u in units.values()),germanWords=sum(len(u['text'].split()) for u in units.values()),mappedGermanWords=sum(sum(len(g['de'].split()) for g in u['groups'] if g['he']) for u in units.values()))
 data={'title':b['title'],'witnessSha256':b['witnessSha256'],'versions':versions,'method':'Position-aware lexical probabilities with Safran Mishnah gloss candidates and own lexical seeds; automatic candidates and explicitly source-bound context reviews; group status is authoritative.'}
 if APPEND:
  original=existing[b['title']]
  for key in original['versions']:
   assert versions[key]==original['versions'][key], 'Append changed existing translation'
  data={**original,'versions':versions}
 for (title,version,ref),review in reviews.items():
  if title==b['title']:
   for target,source in review.get('crossUnitSources',{}).items():data.setdefault('crossUnitSources',{})[target]=source
 catalog[b['title']]={'file':'mishnah-german/'+b['slug']+'.js','versions':{k:{kk:vv for kk,vv in v.items() if kk!='units'} for k,v in versions.items()}}
 if APPEND and set(versions)==set(existing[b['title']]['versions']):continue
 (OUT/(b['slug']+'.js')).write_text('window.MISHNAH_GERMAN_BOOKS=window.MISHNAH_GERMAN_BOOKS||{};window.MISHNAH_GERMAN_BOOKS['+json.dumps(b['title'])+']='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
(ROOT/'mishnah-german-catalog.js').write_text('window.MISHNAH_GERMAN_CATALOG='+json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+';\n')
(P/'coverage.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));(P/'lexicon.json').write_text(json.dumps(SEEDS,ensure_ascii=False,indent=2));print(json.dumps(summary),flush=True)

if not APPEND:
 import subprocess
 subprocess.run(['node',str(P/'apply-context-reviews.cjs')],check=True)
