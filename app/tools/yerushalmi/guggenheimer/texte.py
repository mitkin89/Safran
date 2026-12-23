"""Gemeinsames: Lesetext der Sefaria-Fassungen, Normalformen für die Zuordnung."""
import html, json, re, sys
ZERAIM = 'Berakhot Peah Demai Kilayim Sheviit Terumot Maasrot Maaser_Sheni Challah Orlah Bikkurim'.split()
ALLE = ZERAIM + 'Shabbat Eruvin Pesachim Yoma Shekalim Sukkah Rosh_Hashanah Beitzah Taanit Megillah Chagigah Moed_Katan Yevamot Sotah Ketubot Nedarim Nazir Gittin Kiddushin Bava_Kamma Bava_Metzia Bava_Batra Sanhedrin Shevuot Avodah_Zarah Makkot Horayot Niddah'.split()
def lesetext(s):
    """Wörter ohne Fußnoten; verschachtelte <i> in Fußnoten werden mitgezählt."""
    s = re.sub(r'<sup[^>]*class="footnote-marker"[^>]*>.*?</sup>\s*', '', s or ''); out = []; pos = 0
    while True:
        k = s.find('<i class="footnote">', pos)
        if k < 0: out.append(s[pos:]); break
        out.append(s[pos:k]); d = 0
        for m in re.finditer(r'<(/?)i\b[^>]*>', s[k:]):
            d += -1 if m[1] else 1
            if d == 0: pos = k + m.end(); break
        else: break
    return html.unescape(re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', ''.join(out)))).strip().split()
hebr = lambda s: re.sub('<[^>]+>', '', re.sub(r'<br\s*/?>', ' ', s or '')).split()
kons = lambda w: re.sub('[^א-ת]', '', w)
wort = lambda w: re.sub(r"[^\w‘’']", '', w).strip("‘’'").lower()
def stamm(w):
    """grober englischer Wortstamm"""
    w = re.sub(r"['’]s$", '', w)
    irr = {'said':'say','says':'say','taught':'teach','was':'be','were':'be','is':'be','are':'be','been':'be','ate':'eat','eaten':'eat','gave':'give','given':'give','took':'take','taken':'take','went':'go','gone':'go','came':'come','brought':'bring','bought':'buy','sold':'sell','made':'make','found':'find','stood':'stand','sat':'sit','saw':'see','seen':'see','heard':'hear','wrote':'write','written':'write','men':'man','women':'woman','children':'child','has':'have','had':'have','does':'do','did':'do','done':'do','thought':'think','knew':'know','known':'know','fell':'fall','fallen':'fall','began':'begin','feet':'foot','oxen':'ox','sown':'sow','grown':'grow','broke':'break','broken':'break','spoke':'speak','spoken':'speak','kept':'keep','left':'leave','held':'hold','led':'lead','lost':'lose','sent':'send','slept':'sleep','threw':'throw','thrown':'throw','cannot':'not'}
    if w in irr: return irr[w]
    for e, r in (('ies','y'),('sses','ss'),('ying','y'),('ing',''),('ied','y'),('ed',''),('es',''),('s','')):
        if w.endswith(e) and len(w) - len(e) >= 3 and not (e == 's' and w.endswith('ss')): w = w[:-len(e)] + r; break
    if len(w) > 3 and w[-1] == w[-2] and w[-1] not in 'aeols': w = w[:-1]
    return w[:-1] if len(w) > 3 and w.endswith('e') else w
