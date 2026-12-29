"""quranenc.com matnlarini O'ZGARTIRMASDAN qo'shadi (shartlari shuni talab qiladi): add-quranenc.py <papka> <public/data>"""
import json,sys
src,out=sys.argv[1:3]
V={x['key']:x for x in json.load(open(f'{src}/list.json'))['translations']}
n=0;empty=[];notes=0
for s in range(1,115):
    p=f'{out}/{s}.json';d=json.load(open(p,encoding='utf8'))
    for key,f in (('uzbek_mokhtasar','f'),('uzbek_mansour','x')):
        r=json.load(open(f'{src}/{key}-{s}.json',encoding='utf8'))['result']
        assert [int(x['aya']) for x in r]==list(range(1,len(d['a'])+1)),(key,s)
        d[f]=[x['translation'] for x in r]
        if f=='x': d['k']=[x['footnotes'] or '' for x in r]
        notes+=sum(bool(x['footnotes']) for x in r)
        empty+=[(key,s,i+1) for i,t in enumerate(d[f]) if not t.strip()]
    n+=len(d['f']);json.dump(d,open(p,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))

print(n,'oyat; bo\'sh:',empty[:10],len(empty),'izohli:',notes,{k:(V[k]['version'],V[k]['title'],V[k]['description'][:150]) for k in V if k.startswith('uzbek')})
