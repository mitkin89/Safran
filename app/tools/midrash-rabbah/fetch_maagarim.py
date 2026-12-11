"""Cache the public Ma’agarim word entries and Sefaria's merged Hebrew texts used by build_maagarim.py."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
import json
from pathlib import Path
import time
from urllib.request import urlopen
from lxml import html

from build_maagarim import WORKS

CATALOG = 'https://raw.githubusercontent.com/Sefaria/Sefaria-Export/master/books.json'
ACADEMY = 'https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?mishibbur={}&page={}'


def download(url):
    for attempt in range(4):
        try:
            with urlopen(url, timeout=40) as response:
                return response.read()
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def save_page(cache, work, page):
    path = cache / f'{work}-{page}.json.gz'
    if path.exists():
        with gzip.open(path) as fp:
            return json.load(fp)[0]
    doc = html.fromstring(download(ACADEMY.format(work, page)).decode('utf-8-sig'))
    essay, = doc.xpath(f'//div[@id="divFullEssay1" and @misyzira="{work}"]')
    count = int(doc.xpath('string(//*[@id="yziramaxpage1"]/@value)'))
    words = []
    for span in essay.xpath('.//span[@kodmilim]'):
        mm, = span.xpath('ancestor::div[@class="esBlockPar"][1]/@mm15')
        analyses = [[span.get(field + str(index)) for field in ('zura', 'erec', 'kode')]
                    for index in range(int(span.get('cnt')))]
        words.append([mm, int(span.get('mismila')), span.get('kodmilim'), analyses])
    if not words:
        raise ValueError(f'No words on Academy page {work}/{page}')
    tmp = path.with_suffix('.tmp')
    with gzip.open(tmp, 'wt') as fp:
        json.dump([count, words], fp, ensure_ascii=False)
    tmp.replace(path)
    return count


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sefaria', type=Path)
    parser.add_argument('cache', type=Path)
    args = parser.parse_args()
    args.sefaria.mkdir(parents=True, exist_ok=True)
    args.cache.mkdir(parents=True, exist_ok=True)
    titles = {name + ' Rabbah' for name in WORKS}
    editions = {e['title']: e for e in json.loads(download(CATALOG))['books']
                if e['title'] in titles and e['language'] == 'Hebrew' and e['versionTitle'] == 'merged'}
    if set(editions) != titles:
        raise ValueError('Missing standard Hebrew Sefaria edition')
    for title, edition in editions.items():
        path = args.sefaria / (title + '.json')
        if not path.exists():
            path.write_bytes(download(edition['json_url']))
    for works in WORKS.values():
        for work, _ in works:
            pages = save_page(args.cache, work, 1)
            with ThreadPoolExecutor(4) as pool:
                list(pool.map(lambda p: save_page(args.cache, work, p), range(2, pages + 1)))
