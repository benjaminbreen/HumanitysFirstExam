import json, itertools
import os
R=os.path.join(os.path.dirname(__file__), '..', 'research', 'keys') + '/'
pools={p['question']:[x['id'] for x in p['passages']] for p in json.load(open(R+'pools.json'))}
W={'develops':'yes','diminishes':'no'}
def fromlist(s):
    d,g={}, {}
    for c in s['categories']:
        for p in c['passages']: d[p]=W.get(c['direction'].lower(),c['direction'].lower()); g[p]=c['id']
    for p in s['off']: d[p]='off'
    for p in s['unclear']: d[p]='unclear'
    return d,g
def parse(txt):
    out={}
    for q,line in txt.items():
        out[q]=dict(x.split(':') for x in line.split())
    return out
N=parse({
'Q01':'p01:no p02:unclear p03:other p04:other p05:no p06:off p07:no p08:no p09:other p10:unclear p11:other p12:no p13:other p14:no p15:other p16:yes',
'Q39':'p01:other p02:other p03:other p04:no p05:no p06:no p07:no p08:no p09:no p10:other p11:off p12:yes p13:yes p14:yes p15:no p16:other p17:yes p18:yes p19:no p20:off p21:yes',
'Q08':'p01:no p02:off p03:yes p04:no p05:no p06:no p07:unclear p08:unclear p09:other p10:no p11:yes p12:off p13:off p14:off p15:unclear p16:yes p17:off p18:other p19:yes p20:off p21:off',
'Q18':'p01:off p02:yes p03:no p04:no p05:yes p06:off p07:off p08:no p09:no p10:yes p11:other p12:no p13:yes p14:other p15:other p16:off p17:yes p18:yes p19:other p20:off p21:other',
'Q23':'p01:yes p02:other p03:off p04:off p05:no p06:other p07:no p08:yes p09:no p10:off p11:yes p12:other p13:other p14:no p15:no p16:yes p17:yes',
'Q30':'p01:yes p02:yes p03:yes p04:yes p05:no p06:no p07:other p08:no p09:yes p10:off p11:yes p12:yes p13:unclear p14:yes p15:other p16:no p17:no p18:no p19:no p20:yes p21:no'})
B=parse({
'Q01':'p01:no p02:no p03:other p04:other p05:no p06:unclear p07:no p08:no p09:yes p10:off p11:other p12:off p13:yes p14:no p15:unclear p16:other',
'Q39':'p01:off p02:off p03:off p04:no p05:off p06:no p07:no p08:unclear p09:off p10:other p11:off p12:off p13:yes p14:off p15:off p16:off p17:no p18:off p19:no p20:no p21:other'})
ref=json.load(open(R+'references.json'))['lists']
J={q:fromlist(ref[q]) for q in ref}
A={a:json.loads(json.load(open(R+f'runs/{a}.json'))['originalOutput']) for a in ['opus','sol','fable','astra']}
A={a:{q:fromlist(o[q]) for q in o} for a,o in A.items()}
sub=lambda v:v in('yes','no','other')
def dirscore(x,y,qs):
    same=both=rel=tot=0
    for q in qs:
        for p in pools[q]:
            a,b=x[q][p],y[q][p]; tot+=1
            if sub(a)==sub(b): rel+=1
            if sub(a) and sub(b): both+=1; same+=a==b
    return same,both,rel,tot
def grp(gx,gy,qs):
    tog=eith=0
    for q in qs:
        ids=[p for p in pools[q] if p in gx[q] and p in gy[q]]
        for p1,p2 in itertools.combinations(ids,2):
            t1=gx[q][p1]==gx[q][p2]; t2=gy[q][p1]==gy[q][p2]
            tog+=t1 and t2; eith+=t1 or t2
    return tog,eith
six=list(pools); two=['Q01','Q39']
Jd={q:J[q][0] for q in J}; Jg={q:J[q][1] for q in J}
def pct(a,b): return f"{a}/{b} ({round(100*a/b)}%)" if b else "-"
print("vs JOINT LISTS (six questions)\nagent | same answer on-topic | same on/off-topic call | grouped together")
for a in A:
    d={q:A[a][q][0] for q in six}; g={q:A[a][q][1] for q in six}
    s,b,r,t=dirscore(d,Jd,six); tg,e=grp(g,Jg,six)
    print(a,'|',pct(s,b),'|',pct(r,t),'|',pct(tg,e))
print("\nvs NATHAN (six) / vs BEN (Q01,Q39): same answer on-topic")
for a in A:
    d={q:A[a][q][0] for q in six}
    s,b,_,_=dirscore(d,N,six); s2,b2,_,_=dirscore(d,B,two)
    print(a,'| Nathan',pct(s,b),'| Ben',pct(s2,b2))
s,b,r,t=dirscore(B,N,two); print('\nBen vs Nathan on-topic',pct(s,b),'on/off call',pct(r,t))
print("\nper question, same answer on-topic vs joint")
for a in A:
    print(a, ' '.join(f"{q}:{pct(*dirscore({q:A[a][q][0]},{q:Jd[q]},[q])[:2])}" for q in six))
for a in A: print(a,'positions',[len(json.loads(json.load(open(R+f'runs/{a}.json'))['originalOutput'])[q]['categories']) for q in six])
