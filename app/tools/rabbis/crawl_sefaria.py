import json, urllib.request, concurrent.futures as cf
def get(u):
    for _ in range(4):
        try: return json.load(urllib.request.urlopen(u, timeout=60))
        except Exception as e: err = e
    raise err
slugs = []
for t in ['mishnaic-people', 'talmudic-people']:
    d = get(f'https://www.sefaria.org/api/v2/topics/{t}?with_links=1&annotate_links=0')
    slugs += [x['topic'] for x in d['links']['is-category-of']['links']]
slugs = sorted(set(slugs))
def one(s):
    try: d = get(f'https://www.sefaria.org/api/v2/topics/{s}?with_links=1&annotate_links=0&with_refs=0')
    except Exception: return None
    P = d.get('properties') or {}
    links = {k: [x['topic'] for x in v.get('links', [])] for k, v in (d.get('links') or {}).items() if k not in ('has-sheets-related-to', 'sheets-related-to', 'displays-under', 'related-to', 'is-a')}
    return {'slug': s, 'en': d.get('en'), 'he': d.get('he'), 'gen': (P.get('generation') or {}).get('value'), 'titles': [t['text'] for t in d.get('titles', []) if t.get('lang') == 'he'],
            'enTitles': [t['text'] for t in d.get('titles', []) if t.get('lang') == 'en'], 'links': links}
with cf.ThreadPoolExecutor(8) as ex: R = [r for r in ex.map(one, slugs) if r]
json.dump(R, open('persons.json', 'w'), ensure_ascii=False)
import collections
print(len(slugs), len(R), collections.Counter(r['gen'] for r in R).most_common(30))
print(collections.Counter(k for r in R for k in r['links']).most_common(30))
