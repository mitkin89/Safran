# Setzt die von Hand geprüften deutschen Kurzbedeutungen (de-gloss-fixes.json) in oshb-lemmas.js ein
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parents[2]; f = root / 'oshb-lemmas.js'
fixes = {k: v for k, v in json.load(open(pathlib.Path(__file__).with_name('de-gloss-fixes.json'), encoding='utf-8')).items() if k != '_'}
src = f.read_text(encoding='utf-8'); m = re.search(r'window\.OSHB_LEMMAS=(\{.*\});?\s*$', src, re.S)
data = json.loads(m.group(1)); n = 0
for k, v in fixes.items():
    if k in data and data[k][2] != v: data[k][2] = v; n += 1
f.write_text(src[:m.start(1)] + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + src[m.end(1):], encoding='utf-8')
print(n, 'geändert')
