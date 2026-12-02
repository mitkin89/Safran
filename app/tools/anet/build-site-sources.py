import json,re,urllib.parse,collections
from pathlib import Path
import argparse
parser=argparse.ArgumentParser(description='Build source links with explicit object-provenance coverage, separate from coordinates and editions.')
parser.add_argument('candidates');args=parser.parse_args()
ROOT=Path(__file__).resolve().parents[2]
def data(name,var):return json.JSONDecoder().raw_decode((ROOT/name).read_text().split('window.'+var,1)[1].split('=',1)[1].lstrip())[0]
D={'cos':data('anet-data.js','ANET_DATA')['docs'],'tuat':data('tuat-data.js','TUAT_DATA')['t']}
candidates=json.load(open(args.candidates))
CTH=json.loads((ROOT/'tools/anet/source-database-checks.json').read_text())
reviewed=json.loads((ROOT/'tools/anet/reviewed-site-sources.json').read_text())
a=json.loads((ROOT/'tools/anet/sites-provenance.json').read_text());b=json.loads((ROOT/'tools/anet/tuat-sites-provenance.json').read_text())
CS=data('anet-sites.js','ANET_SITES');TS=data('tuat-sites.js','TUAT_SITES')
# CDLI’s provenience field uses ancient names plus modern excavation names.
alias={'Nineveh':['nineveh'],'Kalhu':['kalhu','nimrud'],'Assur':['assur'],'Babylon':['babili','babylon'],'Ugarit':['ugarit','ras shamra'],'Amarna':['akhetaten','amarna'],'Alalakh':['alalakh'],'Hattusa':['hattusa'],'Mari, Syria':['mari'],'Emar':['emar'],'Nuzi':['nuzi'],'Elephantine':['elephantine'],'Nippur':['nippur'],'Uruk':['uruk'],'Girsu':['girsu'],'Ur':['ur ('],'Sippar':['sippar'],'Dilbat':['dilbat'],'Kutalla':['kutalla'],'Larsa':['larsa'],'Kanesh':['kanesh'],'Urkesh':['urkesh'],'Umma':['umma'],'Kish':['kish'],'Kisurra':['kisurra'],'Shuruppak':['suruppak'],'Borsippa':['borsippa'],'Susa':['susa']}
import unicodedata
def norm(s):return ''.join(c for c in unicodedata.normalize('NFD',s.lower())if not unicodedata.combining(c))
def matching(prov,site):
 if not prov or norm(prov).startswith('uncertain'):return False
 for key,ns in alias.items():
  p=a['places'].get(key)
  if p and p['lon']==site[2]and p['lat']==site[3]:return any(n in norm(prov)for n in ns)
 return False
manual={
 '1.132':[dict(label='CDLI · P273210 (Gilgamesh manuscript)',url='https://cdli.earth/artifacts/273210',kind='research')],
 '1.133':[dict(label='CDLI · P365306 (K.3401)',url='https://cdli.earth/artifacts/365306',kind='findspot',sites=[[43.153,36.359]]),dict(label='CDLI · P365303 (BM 47449)',url='https://cdli.earth/artifacts/365303',kind='findspot',sites=[[44.5,32.15]])],
 '2.155':[dict(label='Louvre · MNB 1512 (Gudea A)',url='https://collections.louvre.fr/ark:/53355/cl010124631',kind='findspot',sites=[[46.18964,31.56526]]),dict(label='Louvre · MNB 1511 (Gudea B)',url='https://collections.louvre.fr/ark:/53355/cl010124630',kind='findspot',sites=[[46.18964,31.56526]])],
 '2.23':[dict(label='Louvre · AO 5066 (Mesha)',url='https://collections.louvre.fr/ark:/53355/cl010120339',kind='findspot',sites=[[35.777,31.502]])],
 '2.113F':[dict(label='CDLI · P423554 (Black Obelisk)',url='https://cdli.earth/artifacts/423554',kind='findspot',sites=[[43.329,36.098]])],
}
# Specific museum object / detailed database records from the existing documented research.
def reference_link(url):
 if not isinstance(url,str)or not url.startswith('https://'):return None
 u=urllib.parse.urlparse(url);host=u.hostname;path=u.path
 museum=(host in ['www.britishmuseum.org','collections.louvre.fr'] and ('/collection/object/'in path or '/ark:'in path))
 specific=host=='cdli.earth'and re.search(r'/artifacts/\d+|/P\d+',path)
 if museum or specific:return dict(label=('British Museum'if 'britishmuseum'in host else 'Louvre'if 'louvre'in host else 'CDLI')+' · '+path.split('/')[-1],url=url,kind='findspot')
 # Exact publication pages can be linked, but are not automatically asserted as object provenance.
 if path not in ['','/']and not path.endswith('.pdf')and host not in ['www.wikidata.org','en.wikipedia.org']:
  return dict(label=host,url=url,kind='research')
 return None
result={'cos':{},'tuat':{}};report={}
def make(identity,sites,meta,refs,records):
 links=[]
 for x in records.values():
  matched=[s[2:4]for s in sites if matching(x.get('provenience',''),s)]
  if matched:links.append(dict(label='CDLI · P'+str(x['id']).zfill(6)+((' · '+x.get('museum',''))if x.get('museum')else ''),url='https://cdli.earth/artifacts/'+str(x['id']),kind='findspot',sites=matched,provenience=x['provenience']))
 # Museum links first; every other detail retains its own source category.
 for r in refs:
  x=reference_link(r)
  if x:
   if x['kind']=='findspot':
    if len(sites)==1:x['sites']=[sites[0][2:4]]
    else:x['kind']='research'
   links.append(x)
 links+=manual.get(identity,[])
 table,key=('tuat',identity[5:])if identity.startswith('TUAT ')else ('cos',identity)
 for x in reviewed[table].get(key,[]):
  if any(s not in [site[2:4]for site in sites]for s in x.get('sites',[])):
   raise ValueError('Reviewed evidence does not match mapped coordinates: '+identity)
  links.append(x)
 for t in meta:
  for label,url in t[8]:
   url=url.replace('www.hethport.uni-wuerzburg.de','hethport.net')
   if CTH.get(url,{}).get('hattusaFindspot'):
    matched=[x[2:4]for x in sites if x[2:4]==[a['places']['Hattusa']['lon'],a['places']['Hattusa']['lat']]]
    if matched:links.append(dict(label=label,url=url,kind='findspot',sites=matched,provenience='Ḫattuša (HPM Fundort column)',checked=CTH[url]['checked']))
 # Catalogue editions are links to the text; a text URL alone does not establish a findspot.
 for t in meta:
  for label,url in t[8]:
   if re.match(r'^https://',url):links.append(dict(label=label,url=url.replace('cdli.mpiwg-berlin.mpg.de','cdli.earth').replace('www.hethport.uni-wuerzburg.de','hethport.net'),kind='edition'))
 for site in sites:
  p=next((p for p in a['places'].values()if p['lon']==site[2]and p['lat']==site[3]),None)
  if p:
   url=p['source']if p['source'].startswith('https://')else 'https://www.openbible.info/geo/'
   links.append(dict(label=site[0]+' / '+site[1],url=url,kind='coordinates',sites=[site[2:4]]))
 unique={}
 priority={'findspot':0,'edition':1,'research':2,'coordinates':3}
 for x in links:
  if x['url']not in unique or priority[x['kind']]<priority[unique[x['url']]['kind']]:unique[x['url']]=x
 links=sorted(unique.values(),key=lambda x:({'findspot':0,'edition':1,'research':2,'coordinates':3}[x['kind']],0 if 'louvre'in x['url']or 'britishmuseum'in x['url']else 1,x['label'],x['url']))
 missing=[s[2:4]for s in sites if not any(s[2:4]in l.get('sites',[])for l in links if l['kind']=='findspot')]
 return dict(links=links,missing=missing)
for id,doc in D['cos'].items():
 meta=[t for t in D['tuat'].values()if id in t[7]]
 records=dict(candidates.get('COS '+id,{}))
 for tid,t in D['tuat'].items():
  if id in t[7]:records.update(candidates.get('TUAT '+tid,{}))
 refs=a['texts'][id].get('reference',[]);refs=refs if isinstance(refs,list)else [refs]
 result['cos'][id]=make(id,CS[id],meta,refs,records)
for id,t in D['tuat'].items():
 if id not in TS:continue
 # Use exact metadata for the selected witness; do not borrow objects from other COS witnesses.
 rec=dict(candidates.get('TUAT '+id,{}))
 for x in b['texts'][id].get('records',[]):
  m=re.search(r'(\d+)$',x['url']);num=str(int(m[1]))
  rec[num]=dict(id=num,museum=x['museum_no'],provenience=x['provenience'])
 result['tuat'][id]=make('TUAT '+id,TS[id],[t],[],rec)
(ROOT/'anet-site-sources.js').write_text('// Fundortnachweise, Texteditionen und Koordinatenquellen sind getrennt.\n// missing lists coordinates without a specific object-level findspot reference.\nwindow.ANET_SITE_SOURCES = '+json.dumps(result,ensure_ascii=False,indent=2)+';\n')
summary={}
for kind,data in result.items():
 mapped={id:x for id,x in data.items()if (CS if kind=='cos'else TS).get(id)}
 summary[kind]={'mapped':len(mapped),'completeObjectReferences':sum(not x['missing']for x in mapped.values()),'missingObjectReferences':{id:x['missing']for id,x in mapped.items()if x['missing']}}
(ROOT/'tools/anet/source-coverage.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
print({k:{n:v for n,v in x.items()if n!='missingObjectReferences'}for k,x in summary.items()})
