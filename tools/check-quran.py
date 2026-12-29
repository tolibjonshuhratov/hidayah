"""Arabcha matnni Madina mushafi (ara-quranuthmanihaf) bilan harfma-harf va harakatma-harakat solishtiradi: check-quran.py <haf.json> <public/data>"""
import json,re,sys
h={(x['chapter'],x['verse']):x['text'] for x in json.load(open(sys.argv[1]))['quran']}
m={'\u08f0':'F','\u064b':'F','\u08f1':'D','\u064c':'D','\u08f2':'K','\u064d':'K','\u064e':'a','\u064f':'u','\u0650':'i'}
vow=lambda t:(''.join(m.get(c,'') for c in re.sub('\u0627\u0654\u0653','\u064e',t)),t.count('\u0651'))
hz=str.maketrans({'ی':'ي','ى':'ي','ٱ':'ا','أ':'ا','إ':'ا','آ':'ا','ؤ':'و','ئ':'ي','ء':None,'ـ':None})
let=lambda t:''.join(c for c in t.translate(hz) if 0x621<=ord(c)<=0x64a)
n=bad=0
for s in range(1,115):
    for i,t in enumerate(json.load(open(f'{sys.argv[2]}/{s}.json'))['a'],1):
        n+=1
        if vow(t)!=vow(h[s,i]) or let(t)!=let(h[s,i]): bad+=1; print('FARQ',s,i)
print(n,'oyat tekshirildi,',bad,'farq'); sys.exit(bool(bad))
