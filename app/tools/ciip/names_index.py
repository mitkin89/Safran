"""Personennamen aus dem kumulativen Namensregister von CIIP (Bd. VI/2 deckt I–VI ab): Name (lateinische Form der Edition) -> Inschriftnummern.
Nur Register-Einträge (Fakten), kein Kommentartext."""
import re

NUMTOK = re.compile(r'(?<![\w\[])(\d{1,4})(?:\.\d+)?[a-zA-Zα]?\d?(?:[-+][a-zA-Z]\d?)?(?:\s*\(\?\)|\?)?(?=\s*(?:[;,]|$))')


def ciip_names(path):
    L = [re.sub('[‎‏‪-‮]', '', l).expandtabs(4).rstrip() for l in open(path, encoding='utf8').read().split('\n')]
    i = [k for k, l in enumerate(L) if l.strip() == 'Index of personal names'][-1]
    res, cur, sec = {}, None, None
    for l in L[i:]:
        t = l.strip()
        m = re.match(r'^(Roman Emperors|Kings)\b.*\(chron', t)
        if m: sec = m.group(1); continue
        if not t or 'Index of personal names' in t or re.match(r'^\d+\s*$', t): continue
        if sec == 'Kings' and re.match(r'^A\[--\]', t): sec = 'alph'
        if sec is None: continue
        name = re.split(r'\s{2,}', l)[0] if not l.startswith(' ') else ''
        cont = re.match(r'^\s{1,3}(\S.*?)(?:\s{2,}|$)', l) if l.startswith(' ') else None
        last = re.split(r'\s{2,}', t)[-1]
        last = re.sub(r'\b(?:col|cols|fr|frg|frgs|l|ll|no|side|face|p|pl)\.\s*\d+[a-z]?(?:\s*[-–]\s*\d+)?', '', last)
        if '→' in last and not re.search(r'\d', last.split('→')[0]): last = ''
        nums = {int(x) for x in NUMTOK.findall(last.split('cf.')[0])} if re.search(r'\d', last) else set()
        if name and not name.startswith('- '):
            cur = res.setdefault((sec if sec != 'alph' else '', name.strip()), set()); cur |= nums; curkey = (sec, name.strip())
        elif cont and cur is not None and not cur and sec == 'Kings' and re.match(r'[A-Z]', cont.group(1)):
            # umbrochener Herrschername („Ptolemaeus II“ / „  Philadelphus“)
            k = [k for k in res if res[k] is cur][0]; del res[k]
            cur = res.setdefault((k[0], k[1] + ' ' + cont.group(1).strip()), set()); cur |= nums
        elif cur is not None:
            cur |= nums
    out = {}
    for (sec, nm), ns in res.items():
        nm = re.sub(r'^\(\?\)\s*', '', nm).split(',')[0].strip()   # „Uzziah, ʿUzziah“ -> „Uzziah“
        for n in ns:
            if n == 5161: continue   # Druckfehler im Register (7561F)
            out.setdefault(n, [])
            if nm not in out[n]: out[n].append(nm)
    return out
