import json,urllib.request,urllib.parse,concurrent.futures,pathlib,time
P=pathlib.Path(__file__).parent;R=P/'sources';VT='Mischnajot mit deutscher Übersetzung und Erklärung. Berlin 1887-1933 [de]'
def fetch(x):
 f=R/(x['slug']+'-hoffmann.json');u='https://www.sefaria.org/api/texts/'+x['title'].replace(' ','_')+'.1-'+str(x['chapters'])+'?'+urllib.parse.urlencode({'ven':VT,'context':0,'commentary':0})
 try:
  if f.exists():return x['title'],'cached'
  d=json.load(urllib.request.urlopen(u,timeout=60))
  if d.get('versionTitle')!=VT:return x['title'],'unavailable'
  text=d.get('text');assert isinstance(text,list) and isinstance(text[0],list)
  doc={k:d.get(k) for k in ['title','book','heTitle','versionTitle','versionSource','license','versionNotes','text','categories','sectionNames']};doc.update(title=x['title'],sourceUrl=u,retrieved='2026-12-02')
  f.write_text(json.dumps(doc,ensure_ascii=False));return x['title'],sum(bool(t) for c in text for t in c)
 except Exception as e:return x['title'],str(e)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for name,status in pool.map(fetch,json.load(open(R/'tractates.json'))):print(name,status,flush=True)
