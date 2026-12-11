# Englische Wiedergaben (JPS 1985, jps-il/<Buch>.js) für interlin-ren.js – wird von renderings.py in dessen Namensraum ausgeführt.
# Dieselbe Zählung wie für die deutschen Übersetzungen, aber mit englischen Funktionswörtern, Hilfsverben und unregelmäßigen Verben;
# die deutschen Regeln (Vorsilben, ge-Partizip, Infinitiv auf -en) gelten hier nicht. Die deutschen Ergebnisse bleiben unverändert.
EN = {}
EN['ART'] = {'the', 'a', 'an'}
EN['STOPW'] = set('and then so now also o oh yes he she it i you we they him her them me us one the a an this that these those '
                  'to in at on of from with by for into upon unto over under before after about against among between through toward towards not no '
                  'but when yet thus if as who whom which what whose there here'.split())
EN['AUX'] = set('is are was were be been being am has have had having will shall would should may might must can could do does did let'.split())
EN['PART'] = set()  # phrasal verbs („went out“) bleiben so stehen
EN['GEKEEP'] = set()
EN['SUF'] = ['ing', 'ed', 'es', 's']
EN['PRON'] = set('he she it i you we they him her them me us one himself herself itself myself yourself ourselves themselves'.split())
EN['JUNK'] = set('and then so now also yes for but or nor as that which who whom the a an'.split())
EN['POSS'] = re.compile(r'^(my|your|his|her|its|our|their|thy|thine)$')
EN['CONJ'] = {'and', 'then', 'so', 'but', 'now', 'also', 'thus', 'yet'}
EN['FUNCW'] = EN['STOPW'] | EN['AUX'] | EN['ART'] | EN['JUNK'] | EN['PRON'] | EN['CONJ']
_IRR = {}
for inf, forms in {
    'say': 'said says', 'go': 'went gone goes', 'come': 'came comes', 'give': 'gave given gives', 'take': 'took taken takes', 'see': 'saw seen sees',
    'make': 'made makes', 'speak': 'spoke spoken speaks', 'know': 'knew known knows', 'bring': 'brought brings', 'find': 'found finds', 'build': 'built builds',
    'send': 'sent sends', 'stand': 'stood stands', 'sit': 'sat sits', 'tell': 'told tells', 'hear': 'heard hears', 'leave': 'left leaves', 'keep': 'kept keeps',
    'eat': 'ate eaten eats', 'drink': 'drank drunk drinks', 'fall': 'fell fallen falls', 'rise': 'rose risen rises', 'arise': 'arose arisen arises',
    'bear': 'bore borne born bears', 'beget': 'begot begotten begets', 'slay': 'slew slain slays', 'smite': 'smote smitten smites', 'strike': 'struck strikes',
    'flee': 'fled flees', 'lead': 'led leads', 'lay': 'laid lays', 'hold': 'held holds', 'write': 'wrote written writes', 'choose': 'chose chosen chooses',
    'forget': 'forgot forgotten forgets', 'become': 'became becomes', 'begin': 'began begun begins', 'break': 'broke broken breaks', 'buy': 'bought buys',
    'catch': 'caught catches', 'draw': 'drew drawn draws', 'drive': 'drove driven drives', 'fight': 'fought fights', 'fly': 'flew flown flies', 'grow': 'grew grown grows',
    'hide': 'hid hidden hides', 'lose': 'lost loses', 'meet': 'met meets', 'pay': 'paid pays', 'run': 'ran runs', 'ride': 'rode ridden rides', 'sing': 'sang sung sings',
    'seek': 'sought seeks', 'sell': 'sold sells', 'sleep': 'slept sleeps', 'swear': 'swore sworn swears', 'teach': 'taught teaches', 'think': 'thought thinks',
    'throw': 'threw thrown throws', 'wear': 'wore worn wears', 'win': 'won wins', 'weep': 'wept weeps', 'dwell': 'dwelt dwells', 'feed': 'fed feeds', 'feel': 'felt feels',
    'forsake': 'forsook forsaken forsakes', 'shake': 'shook shaken shakes', 'tear': 'tore torn tears', 'bind': 'bound binds', 'stride': 'strode', 'shine': 'shone shines',
    'die': 'died dies dying', 'lie': 'lay lain lies lying', 'do': 'did done does', 'be': 'was were been is are am',
}.items():
    for f in forms.split(): _IRR.setdefault(f, inf)
EN['STRONG'] = _IRR
def _clean_en(t):
    t = re.sub(r"(\w)['’]s\b", r'\1', t)  # Genitiv: „God’s“ -> „God“
    t = re.sub(r'[„“”‚‘’"«»,.;:!?()\[\]—–…]|\.\.\.', ' ', t)
    w = t.split()
    while w and (w[0].lower() == 'and' or w[0].lower() in EN['ART']) and len(w) > 1: w = w[1:]
    return ' '.join(w)
def _stem_en(w):
    w = w.lower()
    for x in EN['SUF']:
        if w.endswith(x) and len(w) - len(x) >= 3: return w[:-len(x)]
    return w
VOCAB = set()  # alle Wortformen der JPS-Zuordnung (klein): „loved“ -> „love“ nur, wenn „love“ vorkommt
def _base0_en(w):
    w = w.lower()
    if w in EN['STRONG']: return EN['STRONG'][w]
    if len(w) > 4 and w.endswith('ied'): return w[:-3] + 'y'                      # replied -> reply
    if len(w) > 4 and w.endswith('ed'):
        for b in (w[:-1], w[:-2], w[:-3] if w[-3] == w[-4] else None):          # loved -> love, asked -> ask, stopped -> stop
            if b and b in VOCAB: return b
    if len(w) > 4 and w.endswith('ing'):
        for b in (w[:-3], w[:-3] + 'e', w[:-4] if w[-4] == w[-5] else None):    # walking -> walk, making -> make, running -> run
            if b and b in VOCAB: return b
    return w
def _title_en(g):  # Überschrift: die häufigste Grundform (klein, wenn meist klein geschrieben)
    return max(g[3], key=lambda t: (g[3][t], -len(t)))
EN['clean'] = _clean_en; EN['stem'] = _stem_en; EN['base0'] = _base0_en; EN['group_title'] = _title_en
def run_en():
    src = {}
    for fp in sorted(glob.glob(os.path.join(R, 'jps-il', '*.js'))):
        t = open(fp, encoding='utf8').read(); m = re.search(r'window\.JPS_INTERLINEAR\[("(?:[^"\\]|\\.)*")\]=', t)
        if not m: continue
        d = json.loads(t[m.end():].strip().rstrip(';'))  # Segmente [[Wortnummern], Text] (Zusätze ohne Wort: [[], Text, null, {kind}] – nur die ersten zwei Felder)
        src[json.loads(m.group(1))] = {k: [[x[0], x[1]] for x in v if x[0]] for k, v in d.items()}
    if not src: return {}
    VOCAB.update(x.lower() for d in src.values() for v in d.values() for _, t in v for x in re.findall(r"[A-Za-z]+", t))
    G = globals(); keep = {k: G[k] for k in list(EN) + ['LOWER', 'NAMESET', 'NAMEC']}
    try:
        G.update(EN); G['LOWER'] = set(); G['NAMESET'] = set(); G['NAMEC'] = {}
        return build({'JPS1985': {b: src[b] for b in BOOKS if b in src}})
    finally:
        G.update(keep)
