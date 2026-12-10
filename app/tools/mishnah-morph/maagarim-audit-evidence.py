"""Build maagarim-audit-evidence.json from docs/Kaufmann-Maagarim-Wortstellen.xlsx (sheet with the open Kaufmann places).

Only rows where the comparison found Ma'agarim's entry for the same word at the same passage are taken
("Ein Eintrag an der Stelle", "Mehrere Einträge an der Stelle"). Rows anchored at a parallel passage,
with a different spelling or word division, or without a positional lemma give no analysis.
Usage: python3 maagarim-audit-evidence.py ../../../docs/Kaufmann-Maagarim-Wortstellen.xlsx
"""
import openpyxl, json, sys, os, importlib.util
spec = importlib.util.spec_from_file_location('mev', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maagarim-evidence.py'))
mev = importlib.util.module_from_spec(spec); spec.loader.exec_module(mev)
TAKE = ('Ein Eintrag an der Stelle', 'Mehrere Einträge an der Stelle')

def main(xlsx):
    wb = openpyxl.load_workbook(xlsx, read_only=True)
    ws = next(w for w in wb.worksheets if w.title.endswith('offene Stellen'))
    rows = ws.iter_rows(values_only=True); H = list(next(rows)); entries = []
    for r in rows:
        d = dict(zip(H, r))
        if d.get('Ergebnis des Abgleichs') not in TAKE or not d.get('Ma’agarim-Angaben'): continue
        analyses = mev.block_analyses(d['Ma’agarim-Angaben'])
        if not analyses: continue
        entries.append({'title': d['Traktat'], 'ref': d['Abschnitt'], 'token': int(d['Wortindex (ab 0)']), 'word': d['Kaufmann-Wort'],
                        'sourceWord': d['Quellwort / Quellwörter'], 'wordId': int(d['Ma’agarim-Wort-ID']), 'url': d['Quelle (URL)'], 'analyses': analyses})
    out = {'version': 1, 'source': 'Ma’agarim – Historical Dictionary Project, Academy of the Hebrew Language (Mishnah, MS Kaufmann, work 31000)',
           'scope': 'Open Kaufmann places in Safran (data 15e310a3) matched to the entry at the same passage; docs/Kaufmann-Maagarim-Wortstellen.xlsx', 'entries': entries}
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maagarim-audit-evidence.json'), 'w', encoding='utf8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1); f.write('\n')
    print(len(entries), 'entries')

if __name__ == '__main__': main(sys.argv[1])
