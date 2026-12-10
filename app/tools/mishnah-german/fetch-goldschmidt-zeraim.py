#!/usr/bin/env python3
"""Import the exact Sefaria Goldschmidt edition; preserve existing translations."""
import argparse
import datetime
import hashlib
import json
import pathlib
import urllib.parse
import urllib.request

P = pathlib.Path(__file__).resolve().parent
ROOT = P.parents[1]
VT = 'Talmud Bavli. German. Lazarus Goldschmidt. 1929 [de]'


def main():
    manifest_path = ROOT / 'bundled/manifest.json'
    manifest = json.loads(manifest_path.read_text())
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--seder', choices=('Zeraim', 'Moed', 'Nezikin', 'Kodashim', 'Tahorot'), default='Zeraim')
    seder = parser.parse_args().seder
    titles = {entry['title'] for entry in manifest['items']
              if entry.get('categories', [])[:2] == ['Mishnah', 'Seder ' + seder]}
    report = []
    for book in json.loads((P / 'sources/tractates.json').read_text()):
        if book['title'] not in titles:
            continue
        title = book['title']
        if any(x['title'] == title and x.get('kind') == 'de' and
               'Goldschmidt' in x.get('versionTitle', '') for x in manifest['items']):
            print(title, 'existing Goldschmidt preserved', flush=True)
            continue
        base = 'https://www.sefaria.org/api/texts/'
        ref = title.replace(' ', '_') + '.1-' + str(book['chapters'])
        url = base + urllib.parse.quote(ref) + '?' + urllib.parse.urlencode(
            {'ven': VT, 'context': 0, 'commentary': 0})
        with urllib.request.urlopen(url, timeout=60) as response:
            data = json.load(response)
        if not data.get('versionTitle') and data.get('text') == []:
            versions_url = base + 'versions/' + urllib.parse.quote(title.replace(' ', '_'))
            with urllib.request.urlopen(versions_url, timeout=60) as response:
                versions = json.load(response)
            if isinstance(versions, list) and versions and all(v['versionTitle'] != VT for v in versions):
                print(title, 'edition unavailable:', versions_url, flush=True)
                continue
        if data.get('versionTitle') != VT or data.get('license') != 'Public Domain':
            raise ValueError('Unexpected edition or license: ' + title)
        text = data['text']
        if not isinstance(text, list) or not text or not all(isinstance(c, list) for c in text):
            raise ValueError('Expected chapter/mishnah structure: ' + title)
        if not all(isinstance(t, str) for c in text for t in c):
            raise ValueError('Unexpected text nesting: ' + title)
        doc = {k: data.get(k) for k in ['heTitle', 'versionSource', 'versionNotes', 'license']}
        doc.update(title=title, versionTitle=VT, language='de', sectionNames=['Chapter', 'Mishnah'],
                   sourceApi=url, retrieved=datetime.date.today().isoformat(), text=text)
        rel = f'own/{title}/de/{VT}.json'
        dest = ROOT / 'bundled' / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        raw = json.dumps(doc, ensure_ascii=False, separators=(',', ':')).encode()
        dest.write_bytes(raw)
        he = next(x for x in manifest['items'] if x['title'] == title and '/he/' in x['rel'])
        manifest['items'].append(dict(rel=rel, title=title, heTitle=doc['heTitle'], language='English',
                                     kind='de', versionTitle=VT, categories=he['categories'],
                                     bytes=len(raw), hash=hashlib.sha1(raw).hexdigest()))
        report.append(dict(title=title, versionTitle=VT, sourceApi=url, license=doc['license'],
                           retrieved=doc['retrieved'], textSha256=hashlib.sha256(
                               json.dumps(text, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest(),
                           units=sum(bool(t.strip()) for c in text for t in c)))
        print(title, report[-1]['units'], flush=True)
    if report:
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
        report_path = P / f'goldschmidt-{seder.lower()}-import.json'
        previous = json.loads(report_path.read_text()) if report_path.exists() else []
        updated_titles = {row['title'] for row in report}
        rows = [row for row in previous if row['title'] not in updated_titles] + report
        report_path.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
