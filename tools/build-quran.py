"""Manba fayllardan public/data ni yasaydi: python3 -I tools/build-quran.py <manba-papka> <public/data>"""
import json,sys,os,re
src,out=sys.argv[1:3]
L=lambda n:json.load(open(os.path.join(src,n+'.json'),encoding='utf8'))
def by(n):
    d={}
    for x in L(n)['quran']: d.setdefault(x['chapter'],{})[x['verse']]=x['text'].strip()
    return d
ar,ms,mn=by('ara-quranuthmanienc'),by('uzb-muhammadsodikmu'),by('uzb-alauddinmansour')
for d in ar.values():
    for v in d: d[v]=re.sub('[ \xa0]+\u0670','\u0670',d[v]).replace('\xa0',' ')
# 29:8: Madina mushafidagi yozilish (to'liq alif) olinadi
old='جَـٰهَدَٰكَ'
assert old in ar[29][8]; ar[29][8]=ar[29][8].replace(old,'جَـٰهَدَاكَ')
# manbada 'و' ustidagi fatha tushib qolgan 5 oyat (Madina mushafi matni bilan solishtirib topilgan)
for c,v in ((7,73),(8,54),(33,72),(57,7)):
    t,n=re.subn('(?<![\u0621-\u0652\u0670\u06e1])\u0648(?=[\u0623\u0625][\u064b-\u0650])','\u0648\u064e',ar[c][v])
    assert n==1,(c,v,n); ar[c][v]=t
w='\u0648\u062d\u064e\u0633\u064f\u0646\u064e\u062a'
assert ar[18][31].count(w)==1; ar[18][31]=ar[18][31].replace(w,'\u0648\u064e'+w[1:])
info=L('info')['chapters']
look=str.maketrans('CKXcxBt','СКХсхВт')
def clean(t): return re.sub(r'\s+',' ',t.replace('¬','').translate(look)).strip()
def split(t):
    """Oxiridagi qavs ichidagi izohni tarjimadan ajratadi; qavslar mos kelmasa matnga tegmaydi."""
    if not t.endswith(')'): return t,''
    n=0
    for i in range(len(t)-1,-1,-1):
        n+=(t[i]==')')-(t[i]=='(')
        if n==0: return (t[:i].strip(),t[i+1:-1].strip()) if i>0 else (t,'')
    return t,''
names="Fotiha|Baqara|Oli Imron|Niso|Moida|An’om|A’rof|Anfol|Tavba|Yunus|Hud|Yusuf|Ra’d|Ibrohim|Hijr|Nahl|Isro|Kahf|Maryam|Toha|Anbiyo|Haj|Mu’minun|Nur|Furqon|Shuaro|Naml|Qasas|Ankabut|Rum|Luqmon|Sajda|Ahzob|Saba’|Fotir|Yosin|Soffot|Sod|Zumar|G‘ofir|Fussilat|Shuro|Zuxruf|Duxon|Josiya|Ahqof|Muhammad|Fath|Hujurot|Qof|Zoriyot|Tur|Najm|Qamar|Rohman|Voqea|Hadid|Mujodala|Hashr|Mumtahana|Saff|Juma|Munofiqun|Tag‘obun|Taloq|Tahrim|Mulk|Qalam|Haaqqa|Maorij|Nuh|Jin|Muzzammil|Muddassir|Qiyomat|Inson|Mursalot|Naba’|Noziot|Abasa|Takvir|Infitor|Mutoffifun|Inshiqoq|Buruj|Toriq|A’lo|G‘oshiya|Fajr|Balad|Shams|Layl|Zuho|Sharh|Tiyn|Alaq|Qadr|Bayyina|Zalzala|Odiyot|Qori’a|Takosur|Asr|Humaza|Fil|Quraysh|Mo’un|Kavsar|Kofirun|Nasr|Masad|Ixlos|Falaq|Nos".split('|')
assert len(names)==114
idx=[];total=0
for c in info:
    s=c['chapter'];n=len(c['verses'])
    for d in (ar,ms,mn): assert sorted(d[s])==list(range(1,n+1)),s
    total+=n
    sp=[split(clean(ms[s][i])) for i in range(1,n+1)]
    json.dump({'a':[ar[s][i] for i in range(1,n+1)],'m':[x[0] for x in sp],'n':[x[1] for x in sp],'x':[clean(mn[s][i]) for i in range(1,n+1)]},open(f'{out}/{s}.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    idx.append([names[s-1],re.sub(r'^\S+\s+','',c['arabicname']),n,1 if c['revelation'].startswith('Mec') else 0])
assert total==6236
json.dump(idx,open(f'{out}/index.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print('ok',total)
