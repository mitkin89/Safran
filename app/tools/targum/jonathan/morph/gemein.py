import sys, os, re, json, glob; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, '..')); sys.dont_write_bytecode = True
import bestimmen as B; A = B.A; LEX = B.LEX
def woerter(buch, fassung='Targum Jonathan'):
    t = json.load(open(glob.glob(os.path.join(A, 'bundled/own', buch, 'other', fassung + '*'))[0], encoding='utf8'))['text']
    # Satzzeichen am Wortende gehören nicht zum Wort
    return [[[re.sub(r'[:.,׃;]+$', '', re.sub('<[^>]+>', '', w)) for w in re.split(r'\s+(?![^<]*>)', v) if B.cons(re.sub('<[^>]+>', '', w))] for v in c] for c in t]
VERB = r'verb\.(G|D|C|Gt|Dt|Ct|Sh|Sht|PO|POT|Q|Qt)\.(inf|(perf|impf|impv)\.([123][mf][sp]|1[sp])|ptc[ap]\.[mf][sp]\.[aces])'
TAG = re.compile(rf'({VERB}|(subs|adjv)\.[mf][sp]\.[aces]|numr\.[mf]\.[aces]|nmpr|prep|conj|advb|intj|nega|rela|inrg|prin|prps\.([123][mf][sp]|1[sp])|prde\.([mf]s|[mfc]p))(~([123][mf][sp]|1[sp]))?$')
def lesen(datei, W):
    out, fehler, v, c = {}, [], None, None
    for z in open(datei, encoding='utf8'):
        z = z.rstrip('\n')
        if not z.strip() or z[0] == '%': continue
        m = re.match(r'# (\d+):(\d+)$', z.strip())
        if m: c, v = map(int, m.groups()); continue
        m = re.match(r'(\d+) (\S+)(?:\s+([!?].*))?$', z.strip())
        if not m or not v: fehler.append('unlesbar: ' + z); continue
        n = int(m[1]); teile = []
        for t in m[2].split('+'):
            q = re.match(r'([^=]+)=(=[^:]+|[0-9a-z]+):(.+)$', t)
            if not q: fehler.append(f'{c}:{v}.{n} Teil „{t}“'); continue
            if q[2][0] != '=' and q[2] not in LEX: fehler.append(f'{c}:{v}.{n} Lexem {q[2]} gibt es nicht')
            if q[2][0] == '=' and q[2].count('/') != 2: fehler.append(f'{c}:{v}.{n} neues Lexem: =Lexem/Wurzel/Bedeutung')
            if not TAG.match(q[3]): fehler.append(f'{c}:{v}.{n} Bestimmung „{q[3]}“')
            teile.append((q[1], q[2], q[3]))
        w = W[c - 1][v - 1][n - 1] if v <= len(W[c - 1]) and n <= len(W[c - 1][v - 1]) else ''
        if ''.join(t[0] for t in teile) != w: fehler.append(f'{c}:{v}.{n} Wortlaut „{"".join(t[0] for t in teile)}“ statt „{w}“')
        out[c, v, n] = (teile, m[3] or '')
    return out, fehler
