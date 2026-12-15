"""Generate read-only word-card supplements and a queryable Gemara analysis database.

python build_gemara.py CACHE_DIR OUTPUT.sqlite
Requires the Sefaria merged Hebrew texts used by build_bavli.py and the Safran
artifacts for Maʾagarim, Bavli context, the Berakhot pilot and the OSHB.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import pickle
from tempfile import TemporaryDirectory
import sqlite3

from build_lexicon import APP, reference, shared
from gemara_analysis import Analyzer, root_of
from gemara_berakhot import Review, METHODS
import gemara_review
import gemara_verb_review as verbs
import gemara_shabbat
import gemara_opening
import gemara_eruvin as er
import gemara_pesachim as ps
from gemara_eruvin_followup import Followup
import gemara_shabbat_context as sc
from gemara_evidence import book_slug, clean, evidence, js_value, neighborhoods, prepare, table

LABELS = {
    gemara_shabbat.STATUS:gemara_opening.LABELS['Shabbat'],
    'eruvin-context':gemara_opening.LABELS['Eruvin'],
    'agree':'Zwei KI-Lesungen stimmen überein', 'resolved':'KI-Abgleich mit Entscheidung',
    'ambiguous':'KI-Abgleich · mehrere Lesarten', 'partial':'KI-Abgleich · teilweise bestimmt',
    'pilot-reviewed':'Berakhot-Pilot · Einzelanalyse', 'pilot-ambiguous':'Berakhot-Pilot · mehrdeutig',
    'pilot-partial':'Berakhot-Pilot · teilweise bestimmt', 'pilot-unresolved':'Berakhot-Pilot · offen',
    'academy':'Maʾagarim · Stellenbeleg', 'variant':'Maʾagarim · Zuordnungsvorschlag',
    'verse':'Vergleich · Bibelwortfolge', 'syntax':'Kontextregel', 'context':'Bavli · Kontextvorschlag',
    'phrase':'Vergleich · Wortfolge', 'form':'Vergleich · Wortform', 'multiple':'Vergleich · mehrere Möglichkeiten',
    'grammar':'Bavli · Formvorschlag', 'dictionary':'Lexikontreffer',
    'prefix':'Mögliche Zerlegung · Vorsilbe',
    'corroborated':'Maʾagarim · ergänzender Formvorschlag',
    'formula':'Bavli · Kontextvorschlag zur Formel',
    'additional':'Vergleich · Berakhot',
    'compare':'Maʾagarim · Formvergleich', 'open':'Offen'
}
LABELS.update({'ber-'+k:v+' · Vorschlag' for k,v in METHODS.items() if k not in ('double','prior')})
LABELS.update(gemara_review.LABELS)
BASE_LABELS = LABELS.copy()
LABELS.update(verbs.LABELS)
CARD_LABELS = {'Shabbat': sc.LABELS, 'Eruvin': er.CARD_LABELS, **ps.CARD_LABELS}
for labels in CARD_LABELS.values():
    LABELS.update(labels)
CHECKED = {'agree','resolved','ambiguous','partial'}
SUPPLEMENT = CHECKED | {'formula','corroborated','additional','phrase','form','multiple','verse','syntax','compare','prefix'}
SCHEMA = """
CREATE TABLE methode(id TEXT PRIMARY KEY, beschreibung TEXT);
CREATE TABLE berakhot(blatt TEXT, segment INTEGER, wort_nr INTEGER, ausgangsstatus TEXT,
    kontext_a TEXT, kontext_b TEXT, methode TEXT, vergleichsstelle TEXT, umsortiert INTEGER,
    verb_unvollstaendig INTEGER, PRIMARY KEY(blatt,segment,wort_nr));
CREATE TABLE status(id TEXT PRIMARY KEY, beschreibung TEXT);
CREATE TABLE gegenpruefung(blatt TEXT, segment INTEGER, wort_nr INTEGER, wort TEXT,
    lemma_a TEXT, morph_a TEXT, lesung_a TEXT, lemma_b TEXT, morph_b TEXT, lesung_b TEXT, entscheidung TEXT,
    PRIMARY KEY (blatt,segment,wort_nr));
CREATE TABLE paradigma(seite INTEGER, klasse TEXT, stamm TEXT, form TEXT, subjekt TEXT, objekt TEXT,
                       wurzel TEXT, muster TEXT, hinweis TEXT);
CREATE TABLE traktat(id INTEGER PRIMARY KEY, titel TEXT UNIQUE, text_hash TEXT, woerter INTEGER, ausgeschlossen INTEGER);
CREATE TABLE stelle(id INTEGER PRIMARY KEY, traktat_id INTEGER, blatt TEXT, segment INTEGER, wort_nr INTEGER,
                    wort TEXT, analyse_id INTEGER, maagarim_id INTEGER);
CREATE TABLE analyse(id INTEGER PRIMARY KEY, status TEXT, siegal_vergleich TEXT);
CREATE TABLE lesart(analyse_id INTEGER, alternative INTEGER, lemma TEXT, morph TEXT, beleg TEXT, bedeutung TEXT,
                    funktion TEXT, hinweis TEXT, subjekt TEXT, verbalansatz TEXT);
CREATE TABLE quellenpruefung(traktat_id INTEGER, blatt TEXT, segment INTEGER, wort_nr INTEGER, art TEXT,
    entscheidung TEXT, begruendung TEXT, analyse_id INTEGER, PRIMARY KEY(traktat_id,blatt,segment,wort_nr));
CREATE VIEW verbpruefung AS
 SELECT traktat_id, blatt, segment, wort_nr, entscheidung, begruendung, analyse_id
 FROM quellenpruefung WHERE art='verb';
CREATE VIEW wortkarten AS
 SELECT t.titel, s.blatt, s.segment, s.wort_nr, s.wort, b.beschreibung AS pruefstand, l.alternative,
 l.lemma, l.morph, l.verbalansatz, l.subjekt, l.bedeutung, l.funktion, l.hinweis, l.beleg, a.siegal_vergleich, s.maagarim_id
 FROM stelle s LEFT JOIN quellenpruefung v USING (traktat_id,blatt,segment,wort_nr)
 JOIN traktat t ON s.traktat_id=t.id JOIN analyse a ON a.id=COALESCE(v.analyse_id,s.analyse_id)
 JOIN status b ON b.id=a.status LEFT JOIN lesart l ON a.id=l.analyse_id;
"""


class Output:
    def __init__(self, path, only=None):
        if path.exists():
            raise FileExistsError(path)
        self.db = sqlite3.connect(path)
        self.db.executescript(SCHEMA + gemara_review.SCHEMA)
        self.db.executemany('INSERT INTO status VALUES(?,?)', LABELS.items())
        for name in ('strong','weak','suffix'):
            self.db.executemany('INSERT INTO paradigma VALUES(?,?,?,?,?,?,?,?,?)',
                                (tuple(r.values()) for r in table(name)))
        self.only = only
        if not self.only:
            self.db.executemany('INSERT INTO gegenpruefung VALUES(?,?,?,?,?,?,?,?,?,?,?)',
                                (tuple(r.values()) for r in table('audit')))
        self.last = 0

    def write(self, book, analyzer, rows):
        title = book['title']
        opening = {}
        opening_status = None
        model = None
        comparison = None
        early_pages = gemara_shabbat.PAGES
        if title=='Shabbat':
            opening_status = gemara_shabbat.STATUS
            rows,opening = gemara_shabbat.review(rows)
            rows = sc.outside_quotes(rows)
            model = sc.make_model(rows,opening)
            amendments = (gemara_shabbat.Followup(), gemara_shabbat.Revisions())
        elif title=='Eruvin':
            opening_status = 'eruvin-context'
            early_pages = gemara_opening.ERUVIN_PAGES
            rows,opening = gemara_opening.review(rows,title,early_pages)
            rows = sc.outside_quotes(rows,title,early_pages)
            model = er.model(rows,opening)
            amendments = ()
            comparison = er.Comparison(Followup())
        elif title in ps.TITLES:
            early_pages = set()
            rows = sc.outside_quotes(rows, title, early_pages)
            model = ps.Model(title)
            amendments = ()
            comparison = ps.Comparison(title)
        review = Review() if title=='Berakhot' else None
        sentences = gemara_review.SentenceReview() if review else None
        slug = book_slug(title)
        ctx = js_value(APP/'bavli-context'/(slug+'.js'), '{"title":')
        if ctx['title'] != title or ctx['textHash'] != book['textHash']:
            raise ValueError(title)
        total = sum(v[0] for v in book['units'].values())
        eligible = sum(sum(bool(w) for w in raw) for raw,_,_ in rows.values())
        tid = self.db.execute('INSERT INTO traktat(titel,text_hash,woerter,ausgeschlossen) VALUES(?,?,?,?)',
                              (title,book['textHash'],total,total-eligible)).lastrowid
        labels = {k:v for k,v in BASE_LABELS.items() if k not in (gemara_shabbat.STATUS,'eruvin-context') and
                  (review or k in SUPPLEMENT or k.startswith('pilot-'))}
        if model:
            labels.update(CARD_LABELS[title])
        if opening_status:
            labels[opening_status] = LABELS[opening_status]
        observations, db_index, cards, units, stats = [], {}, {}, {}, Counter()
        for addr, (raw, stops, scripture) in rows.items():
            daf, number = reference('bavli',addr).split(':')
            words = tuple(map(clean,raw))
            records = {r[0]:(book['readings'][r[1]],r[-1]) for r in book['units'][addr][2]}
            contexts = {i:ctx['readings'][rid] for i,rid in ctx['units'].get(addr,())}
            ids = [0]*len(words)
            later = {}
            if model and daf not in early_pages:
                inputs = [None]*len(words)
                for i,word in enumerate(raw):
                    if word:
                        record = records.get(i,(None,None))[0]
                        result = analyzer.resolve(title,addr,i,word,*neighborhoods(words,stops,i),
                                                  record,scripture.get(i),contexts.get(i))
                        inputs[i] = (record,*result)
                later = sc.analyze_segment(model,daf+':'+number,raw,words,stops,inputs)
            for i, word in enumerate(raw):
                if not word:
                    continue
                left, right = neighborhoods(words,stops,i)
                record, witness = records.get(i,(None,None))
                if i in later:
                    status,options = later[i]
                    for amendment in amendments:
                        options = amendment.apply(f'{daf}:{number}.{i+1}',word,status,options)
                elif (addr,i) in opening:
                    status,options = opening_status,(opening[addr,i],)
                else:
                    status,options = analyzer.resolve(title,addr,i,word,left,right,record,scripture.get(i),contexts.get(i))
                if comparison:
                    original = inputs[i][1:] if daf not in early_pages else (status,options)
                    status,options,pages = comparison.check(daf,int(number),i+1,words[i],record,status,options,original)
                elif review:
                    status, options = review.apply(daf,int(number),i+1,words[i],left,right,status,options,status in CHECKED)
                    status,options,pages = sentences.apply((daf,int(number),i+1),word,record,
                                                           status,options,review.audit[-1][4:6])
                else:
                    pages = analyzer.concordance(words[i],options)
                stats[status] += 1
                key = (status,options,pages)
                ident = db_index.setdefault(key,self.last+1+len(db_index))
                observations.append((tid,daf,int(number),i+1,word,ident,witness))
                # Preserve explicitly open positions, including those without a reading.
                if status == slug + '-open' or (options and (comparison or review or status in SUPPLEMENT
                                                          or status == opening_status or status in sc.LABELS)):
                    entry = (words[i],status,options,pages)
                    ids[i] = cards.setdefault(entry,len(cards)+1)
            if any(ids):
                units[addr] = ids
        if model:
            for amendment in amendments:
                amendment.finish()
        if model and model.passages:
            raise ValueError(f'Unused {title} reading at {next(iter(model.passages))}')
        if stats.total()!=eligible or (title=='Berakhot' and sum(stats[k] for k in CHECKED)!=len(analyzer.checked)):
            raise ValueError((title,stats))
        data = dict(title=title,textHash=book['textHash'],readings=[None,*cards],units=units,
                    labels=labels)
        for name, decisions in (('verbReviews', verbs.reviews().get(title)),
                                ('sourceReviews', verbs.source_reviews().get(title))):
            if not decisions:
                continue
            labels.update(verbs.LABELS)
            results = verbs.apply(data, book, decisions)
            data[name] = results if name == 'verbReviews' else verbs.pack(results)
            for addr, changes in results.items():
                daf, number = reference('bavli', addr).split(':')
                for index, (_, status, opts, pages) in changes.items():
                    n = int(index) + 1
                    row = decisions[f'{daf}:{number}.{n}']
                    previous = data['readings'][units[addr][int(index)]][1]
                    stats[previous] -= 1
                    stats[status] += 1
                    ident = db_index.setdefault((status, opts, pages), self.last+1+len(db_index))
                    self.db.execute('INSERT INTO quellenpruefung VALUES(?,?,?,?,?,?,?,?)',
                                    (tid, daf, int(number), n, row.get('kind', 'verb'),
                                     row['decision'], row['reason'], ident))
        self.db.executemany('INSERT INTO analyse VALUES(?,?,?)',
                            ((ident,s,p) for (s,_,p),ident in db_index.items()))
        self.db.executemany('INSERT INTO lesart VALUES(?,?,?,?,?,?,?,?,?,?)',
                            ((ident,n,*o,root_of(*o[:2])) for (_,opts,_),ident in db_index.items() for n,o in enumerate(opts,1)))
        self.db.executemany('INSERT INTO stelle(traktat_id,blatt,segment,wort_nr,wort,analyse_id,maagarim_id) '
                            'VALUES(?,?,?,?,?,?,?)',observations)
        if comparison:
            comparison.save(self.db)
        if review:
            review.save(self.db)
            sentences.save(self.db)
        self.last += len(db_index)
        self.db.commit()
        js = ('// Generated by tools/maagarim-index/build_gemara.py\n'
              '(window.GEMARA_CARDS ??= {})['+json.dumps(title)+'] = '+shared.compact(data)+';\n')
        directory = APP/'gemara'
        directory.mkdir(exist_ok=True)
        (directory/(slug+'.js')).write_text(js,encoding='utf-8')
        return stats

    def finish(self):
        self.db.executescript("""
          CREATE UNIQUE INDEX ort ON stelle(traktat_id,blatt,segment,wort_nr);
          CREATE INDEX beleg ON stelle(analyse_id);
          CREATE INDEX wortform ON stelle(wort);
          CREATE INDEX grundform ON lesart(lemma);
          CREATE INDEX grammatik ON lesart(morph);
          CREATE INDEX lesarten ON lesart(analyse_id);
          CREATE INDEX muster ON paradigma(muster);
        """)
        inconsistent = self.db.execute('''
            SELECT count(*) FROM gegenpruefung g
            LEFT JOIN stelle s ON s.traktat_id=(SELECT id FROM traktat WHERE titel='Berakhot')
                AND s.blatt=g.blatt AND s.segment=g.segment AND s.wort_nr=g.wort_nr
            LEFT JOIN analyse a ON s.analyse_id=a.id
            WHERE s.wort IS NOT g.wort OR a.status IS NOT g.entscheidung
        ''').fetchone()[0]
        expected = self.db.execute("SELECT woerter-ausgeschlossen FROM traktat WHERE titel='Berakhot'").fetchone()
        if self.only:
            if expected or self.db.execute('SELECT titel FROM traktat').fetchall() != [(self.only,)]:
                raise ValueError(f'Expected only {self.only}')
        elif expected != self.db.execute('SELECT count(*) FROM gegenpruefung').fetchone():
            raise ValueError('Missing Berakhot reviews')
        for title in ('Eruvin', *ps.TITLES):
            expected = self.db.execute('SELECT woerter-ausgeschlossen FROM traktat WHERE titel=?', (title,)).fetchone()
            if expected:
                found = self.db.execute(f'''SELECT count(*) FROM stelle s JOIN {ps.comparison_table(title)} e
                    USING(blatt,segment,wort_nr) JOIN traktat t ON s.traktat_id=t.id WHERE t.titel=?
                ''', (title,)).fetchone()
                if found != expected:
                    raise ValueError(f'Missing {title} source comparisons')
        if inconsistent:
            raise ValueError(f'{inconsistent} audit entries differ from the text or decision')
        if self.db.execute('PRAGMA quick_check').fetchone()!=('ok',):
            raise ValueError('Database check failed')
        self.db.close()


def generate(source, ev, output, only=None):
    analyzer = Analyzer(ev)
    results = Output(output, only)
    counts = Counter()
    for book, rows in source:
        tally = results.write(book,analyzer,rows)
        counts.update(tally)
        print(book['title'], tally.total(), tally['open'] + tally[book_slug(book['title']) + '-open'], flush=True)
    results.finish()
    print(counts)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache',type=Path)
    parser.add_argument('output',type=Path)
    selected = parser.add_mutually_exclusive_group()
    for title in ('Berakhot', 'Eruvin', *ps.TITLES):
        selected.add_argument('--' + book_slug(title), dest='target', action='store_const', const=title,
                              help=f'Use all books as evidence but emit only {title} and its card data.')
    args = parser.parse_args()
    target = args.target
    # Cache only this run's authenticated, masked inputs inside a private directory.
    with TemporaryDirectory() as tmp:
        def collect():
            for n, data in enumerate(prepare(args.cache)):
                if not target or data[0]['title']==target:
                    with (Path(tmp)/f'{n:02}.bin').open('wb') as stream:
                        pickle.dump(data,stream,protocol=5)
                yield data

        def replay():
            for path in sorted(Path(tmp).glob('*.bin')):
                with path.open('rb') as stream:
                    yield pickle.load(stream)

        ev = evidence(collect())
        generate(replay(),ev,args.output,only=None if target == 'Berakhot' else target)
