# Suchmuster für rabbinische Stellen in den CIIP-Kommentaren (von build.py eingebunden).
import re,sys,json,collections
TR={'berakhot':'Berakhot','berakhoth':'Berakhot','kethuboth':'Ketubot','ketuboth':'Ketubot','kethubot':'Ketubot','abodahzarah':'Avodah Zarah','shebiith':'Sheviit','shebiit':'Sheviit','yebamot':'Yevamot','qiddushin':'Kiddushin','erubin':'Eruvin','megillah':'Megillah','megilah':'Megillah','hagigah':'Chagigah','sukkah':'Sukkah','sukka':'Sukkah','sotah':'Sotah','sota':'Sotah','nedarim':'Nedarim','bikkurim':'Bikkurim','babamezia':'Bava Metzia','babametzia':'Bava Metzia','kilayim':'Kilayim','peah':'Peah','ber':'Berakhot','pea':'Peah','peah':'Peah','dem':'Demai','demai':'Demai','kil':'Kilayim','kilayim':'Kilayim','shev':'Sheviit','sheb':'Sheviit','shebi':'Sheviit','shebiith':'Sheviit','sheviit':'Sheviit','ter':'Terumot','terumot':'Terumot','maas':'Maasrot','ms':'Maaser Sheni','maasersheni':'Maaser Sheni','hal':'Challah','halla':'Challah','hallah':'Challah','orl':'Orlah','bik':'Bikkurim','bikkurim':'Bikkurim','shab':'Shabbat','shabb':'Shabbat','shabbat':'Shabbat','shabbath':'Shabbat','er':'Eruvin','erub':'Eruvin','eruv':'Eruvin','erubin':'Eruvin','eruvin':'Eruvin','pes':'Pesachim','pesahim':'Pesachim','pesachim':'Pesachim','shek':'Shekalim','sheq':'Shekalim','sheqalim':'Shekalim','shekalim':'Shekalim','yoma':'Yoma','suk':'Sukkah','sukk':'Sukkah','sukka':'Sukkah','sukkah':'Sukkah','betza':'Beitzah','betzah':'Beitzah','bes':'Beitzah','besa':'Beitzah','rh':'Rosh Hashanah','taan':'Taanit','taanit':'Taanit','meg':'Megillah','megilla':'Megillah','megillah':'Megillah','megilah':'Megillah','mq':'Moed Katan','mk':'Moed Katan','hag':'Chagigah','hagigah':'Chagigah','hagiga':'Chagigah','yeb':'Yevamot','yev':'Yevamot','yebamoth':'Yevamot','yevamot':'Yevamot','ket':'Ketubot','ketubbot':'Ketubot','ketubot':'Ketubot','ned':'Nedarim','nedarim':'Nedarim','naz':'Nazir','nazir':'Nazir','sot':'Sotah','sota':'Sotah','sotah':'Sotah','git':'Gittin','gittin':'Gittin','qid':'Kiddushin','kid':'Kiddushin','kidd':'Kiddushin','qidd':'Kiddushin','qiddushin':'Kiddushin','bq':'Bava Kamma','bk':'Bava Kamma','bm':'Bava Metzia','bb':'Bava Batra','san':'Sanhedrin','sanh':'Sanhedrin','sanhedrin':'Sanhedrin','mak':'Makkot','makkot':'Makkot','shebu':'Shevuot','shevu':'Shevuot','ed':'Eduyot','edu':'Eduyot','eduyot':'Eduyot','az':'Avodah Zarah','avodahzarah':'Avodah Zarah','av':'Pirkei Avot','avot':'Pirkei Avot','abot':'Pirkei Avot','hor':'Horayot','horayot':'Horayot','zeb':'Zevachim','zev':'Zevachim','men':'Menachot','menahot':'Menachot','hul':'Chullin','hullin':'Chullin','bek':'Bekhorot','bekh':'Bekhorot','arak':'Arakhin','ar':'Arakhin','tem':'Temurah','ker':'Keritot','meil':'Meilah','tam':'Tamid','tamid':'Tamid','mid':'Middot','midd':'Middot','middot':'Middot','kel':'Kelim','kelim':'Kelim','oh':'Oholot','ohal':'Oholot','ohol':'Oholot','ohel':'Oholot','ohalot':'Oholot','oholot':'Oholot','neg':'Negaim','par':'Parah','para':'Parah','toh':'Tahorot','miq':'Mikvaot','mikw':'Mikvaot','nid':'Niddah','nidda':'Niddah','niddah':'Niddah','makh':'Makhshirin','zab':'Zavim','yad':'Yadayim','yadayim':'Yadayim','uq':'Oktzin','bavabatra':'Bava Batra','bavaqamma':'Bava Kamma','bavametzia':'Bava Metzia','babamesia':'Bava Metzia','babamezia':'Bava Metzia','babakamma':'Bava Kamma','babbatra':'Bava Batra','moedqatan':'Moed Katan','moedkatan':'Moed Katan','roshhashana':'Rosh Hashanah','roshhashanah':'Rosh Hashanah'}
def key(t): return re.sub(r'[^a-z]','',t.lower().replace('ḥ','h').replace('ṣ','s'))
PRE={'m':'M','mishna':'M','mishnah':'M','t':'T','tosefta':'T','tos':'T','b':'B','bavli':'B','y':'Y','j':'Y','yerushalmi':'Y'}
tw=r'(?:(?:Bava|Baba|Avodah|Moed|Mo.ed|Rosh|Ma.aser|ʿAvodah)\s)?[A-ZḤ][A-Za-z‘’ʿʾḤḥṣ]{1,12}'
loc=r'(?P<l>\d+[ab]\b|\d+\s?[,:.]\s?\d+(?:\s?[,:.]\s?\d+[a-d]?\b)?)'
rx1=re.compile(r'(?<![A-Za-z])(?P<p>[mtbyj]|[mtbyjMTBYJ]\.|Mishnah?|Tosefta|Bavli|Yerushalmi)\s?,?\s?(?P<t>'+tw+r')\.?,?\s?'+loc)
rx2=re.compile(r'\((?P<t>'+tw+r')\.?\s?(?P<l>\d+[ab])\)')  # bare "(Yeb. 21b)" -> Bavli
mid=re.compile(r'(?P<b>Gen(?:esis)?|Lev(?:iticus)?|Exod(?:us)?|Num(?:bers)?|Deut(?:eronomy)?|Lam(?:entations)?|Eccl|Qoh|Song|Cant|Esth|Ruth)\.?\s?(?:R\.|Rab(?:bah?|ba)?\.?)\s?(?P<l>\d+[,:.]?\s?\d*)|(?P<w>Sifr[ea]i?(?: Num(?:\.|bers)?| Deut(?:\.|eronomy)?| Devarim| Bamidbar| Zuta)?|Mekh?ilta(?: de-?R\.? ?(?:Ishmael|Shimon)[^\s,;]*)?|Pesiqta(?: de-?Rav Kahana| Rabbati)?|Tanh(?:uma\b|\.)|Avot de-?R(?:abbi)?\.? ?Nat(?:h)?an|ARN)\.?,?\s?(?P<l2>[^;\n)]{0,12}?\d+[a-z]?(?:[,:.]\s?\d+)?)')
MID={'gen':'Bereshit Rabbah','lev':'Vayikra Rabbah','exod':'Shemot Rabbah','num':'Bamidbar Rabbah','deut':'Devarim Rabbah','lam':'Eichah Rabbah','eccl':'Kohelet Rabbah','qoh':'Kohelet Rabbah','song':'Shir HaShirim Rabbah','cant':'Shir HaShirim Rabbah','esth':'Esther Rabbah','ruth':'Ruth Rabbah'}
COL={'M':'Mishnah ','T':'Tosefta ','Y':'Jerusalem Talmud ','B':''}
head=re.compile(r'^\s{0,6}(\d{1,4})\.\s+\S')
def chain(cands):
  # longest increasing chain with gaps<=40 via DP on candidate list order
  n=len(cands);best=[1]*n;prev=[-1]*n
  for i in range(n):
    for j in range(max(0,i-60),i):
      if 0<cands[i][1]-cands[j][1]<=40 and best[j]+1>best[i]: best[i]=best[j]+1;prev[i]=j
  i=max(range(n),key=lambda k:best[k]);keep=set()
  while i>=0: keep.add(cands[i][0]);i=prev[i]
  return keep
def norm(col,t,l):
  tr=TR.get(key(t))
  if not tr: return None
  l=re.sub(r'\s','',l)
  if col=='B' and not re.fullmatch(r'\d+[ab]',l):
    col='Y'  # "bSot. 7,1"? rare; treat chapter:halakha as Yerushalmi? keep but mark
  if re.fullmatch(r'\d+[ab]',l): return (COL[col] if col!='B' else '')+tr+' '+l if col=='B' else None
  m=re.match(r'(\d+)[,:.](\d+)',l)
  if not m: return None
  if col=='B': return None
  return COL[col]+tr+' '+m.group(1)+':'+m.group(2)
