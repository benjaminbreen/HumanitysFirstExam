# Score the assignment test (scripts/run-key-assign.mjs) against the joint lists.
import json, itertools, os
R = os.path.join(os.path.dirname(__file__), '..', 'research', 'keys') + '/'
pools = {p['question']: [x['id'] for x in p['passages']] for p in json.load(open(R + 'pools.json'))}
ref = json.load(open(R + 'references.json'))['lists']
W = {'develops': 'yes', 'diminishes': 'no'}
J, D = {}, {}
for q, v in ref.items():
    J[q] = {p: c['id'] for c in v['categories'] for p in c['passages']}
    J[q].update({p: 'off' for p in v['off']}); J[q].update({p: 'unclear' for p in v['unclear']})
    D[q] = {c['id']: W.get(c['direction'], c['direction']) for c in v['categories']}
agents = ['opus', 'sol', 'fable', 'astra']
A = {a: json.load(open(R + f'assign/{a}/output.json'))['output'] for a in agents}
pct = lambda n, d: f"{n}/{d} ({round(100 * n / d) if d else 0}%)"
def place(a, q, p):
    v = str(A[a][q].get(p, 'missing')).lower() if a in A else J[q][p]
    return v
def direction(q, v): return D[q].get(v, v)
def grp(x, y):
    tog = eith = 0
    for q in pools:
        ids = [p for p in pools[q] if x(q, p) in D[q] and y(q, p) in D[q]]
        for p1, p2 in itertools.combinations(ids, 2):
            t1 = x(q, p1) == x(q, p2); t2 = y(q, p1) == y(q, p2); tog += t1 and t2; eith += t1 or t2
    return pct(tog, eith)
joint = lambda q, p: J[q][p]
print('agent | same position | same answer, on-topic | same on/off call | grouped together | new positions | missing')
for a in agents:
    f = lambda q, p, a=a: place(a, q, p)
    same = sum(f(q, p) == J[q][p] for q in pools for p in pools[q]); tot = sum(len(v) for v in pools.values())
    on = [(q, p) for q in pools for p in pools[q] if f(q, p) in D[q] and J[q][p] in D[q]]
    sd = sum(direction(q, f(q, p)) == direction(q, J[q][p]) for q, p in on)
    oo = sum((f(q, p) in D[q] or f(q, p) == 'new') == (J[q][p] in D[q]) for q in pools for p in pools[q])
    new = sum(f(q, p) == 'new' for q in pools for p in pools[q]); miss = sum(f(q, p) == 'missing' for q in pools for p in pools[q])
    print(a, '|', pct(same, tot), '|', pct(sd, len(on)), '|', pct(oo, tot), '|', grp(f, joint), '|', new, '|', miss)
print('\nagent pairs: same position')
for a, b in itertools.combinations(agents, 2):
    same = sum(place(a, q, p) == place(b, q, p) for q in pools for p in pools[q]); tot = sum(len(v) for v in pools.values())
    print(a, b, pct(same, tot))
print('\nper question, same position as joint')
for a in agents:
    print(a, ' '.join(f"{q}:{pct(sum(place(a, q, p) == J[q][p] for p in pools[q]), len(pools[q]))}" for q in pools))
