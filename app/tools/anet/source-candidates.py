import json,csv,re,collections
from pathlib import Path
import argparse
parser=argparse.ArgumentParser(description='Build identifier candidates from a local public CDLI CSV; candidates still need a provenance check.')
parser.add_argument('csv');parser.add_argument('output');args=parser.parse_args()
root=Path(__file__).resolve().parents[2]
def load(name,var):return json.JSONDecoder().raw_decode((root/name).read_text().split('window.'+var,1)[1].split('=',1)[1].lstrip())[0]
D={'cos':load('anet-data.js','ANET_DATA')['docs'],'tuat':load('tuat-data.js','TUAT_DATA')['t']};wanted=collections.defaultdict(set)
# Only unambiguous archaeological / publication identifiers. EA > 382 is Egyptian inventory, not Amarna.
def ids(s):
 out=set()
 for prefix,a,b in re.findall(r'\b(RS|RIH|ARM|KUB|KBo|KTU(?:[23])?)\s*(\d+)\s*[.,]\s*(\d+)\b',s,re.I):out.add((prefix.upper().replace('KTU2','KTU').replace('KTU3','KTU'),int(a),int(b)))
 for n in re.findall(r'\bEA\s+(\d+)\b',s):
  if int(n)<=382:out.add(('EA',int(n)))
 for prefix,n in re.findall(r'\b(VAT|CBS|YBC|AO|BM)\s*0*(\d+)\b',s,re.I):out.add((prefix.upper(),int(n)))
 # AT here denotes the published Alalakh Tablets sequence, not excavation AT/year.
 for n in re.findall(r'\b(?:AlT|AT)\s+(\d+)\b',s):out.add(('ALT',int(n)))
 return out
for c,d in D['cos'].items():
 for k in ids(d[0]):wanted[k].add('COS '+c)
for id,t in D['tuat'].items():
 for k in ids(t[6]):wanted[k].add('TUAT '+id)
by=collections.defaultdict(dict);rows={}
with open(args.csv)as f:
 for x in csv.DictReader(f):
  keys=ids(x['museum_no']+' '+x['excavation_no']+' '+x['primary_publication']+' '+x['publication_history'])
  keys.update(('ALT',int(n))for n in re.findall(r'\bAlT\s+0*(\d+)\b',x['primary_publication']))
  # Capture CDLI’s comma-separated publication form ARM 01, 001 etc.
  for key in sorted(keys&wanted.keys()):
   for target in sorted(wanted[key]):by[target][x['id_text']]=dict(id=x['id_text'],museum=x['museum_no'],excavation=x['excavation_no'],publication=x['primary_publication'],provenience=x['provenience'],matched=list(key))
  rows[x['id_text']]={k:x[k]for k in ['id_text','museum_no','provenience','designation']}
# Exact IDs already supplied by the catalogue: resolve metadata locally instead of assuming URL means provenience.
for id,t in D['tuat'].items():
 for label,url in t[8]:
  m=re.search(r'(?:artifacts/|/P)(\d{6})',url)
  if m and str(int(m[1]))in rows:
   x=rows[str(int(m[1]))];by['TUAT '+id][x['id_text']]=dict(id=x['id_text'],museum=x['museum_no'],publication=x['designation'],provenience=x['provenience'],matched=['catalogue URL'])
Path(args.output).write_text(json.dumps(by,ensure_ascii=False,indent=2))
print('candidate identities',len(by),'COS',sum(k.startswith('COS')for k in by),'TUAT',sum(k.startswith('TUAT')for k in by))
