"""Reproducible finite checks for the Morphics follow-up (Python 3, stdlib only).
These test examples and formulas; they do not establish universal theorems or novelty.
"""
from collections import Counter, defaultdict
from fractions import Fraction
from functools import lru_cache
from itertools import combinations_with_replacement
from random import Random


def ceildiv(x, y):
    return (x+y-1)//y


def bits(n):
    return (max(1,n)-1).bit_length()


def snapshot_labels(rows, t, C, keep=None):
    if keep is None:
        keep = range(len(rows))
    classes = Counter(rows[i][t:] for i in keep)
    counts = defaultdict(int)
    for suffix, size in classes.items():
        counts[suffix[0]] += ceildiv(size,C)
    return max(counts.values(),default=1)


def weighted_snapshot_mass(rows, t, C, M, weights):
    groups = defaultdict(lambda: defaultdict(list))
    for a, row in enumerate(rows):
        groups[row[t]][row[t:]].append(weights[a])
    total = 0
    for by_suffix in groups.values():
        chunks = []
        for ws in by_suffix.values():
            ws.sort(reverse=True)
            chunks.extend(sum(ws[i:i+C]) for i in range(0,len(ws),C))
        total += sum(sorted(chunks,reverse=True)[:M])
    return total


def weighted_bruteforce(rows,t,C,M,weights):
    n = len(rows)
    best = 0
    for mask in range(1<<n):
        keep=[a for a in range(n) if mask>>a&1]
        if snapshot_labels(rows,t,C,keep)<=M:
            best=max(best,sum(weights[a] for a in keep))
    return best


def bottleneck(k,m,terminal=False):
    # One collision for each group at time g. In the local-forecast version
    # every collision has a subsequent distinct output. In the whole-run
    # version the last collision is the terminal time (recovery uses C=1).
    T = k-1 if terminal else k
    return [tuple(('x',g) if t==g else ('u',g,j) for t in range(T+1))
            for g in range(k) for j in range(m)]


def check_bottlenecks():
    checked=0
    for terminal in (False,True):
        for k in range(1,4):
            for m in range(2,5):
                rows=bottleneck(k,m,terminal)
                n=len(rows)
                for M in range(1,m+1):
                    # With C=1, each successful origin must have its own
                    # label at a common visible symbol. Singleton blocks
                    # are also sufficient, so max snapshot <= M exactly
                    # characterizes exact running feasibility on a subset.
                    best=0
                    for mask in range(1<<n):
                        count=mask.bit_count()
                        if count<=best:
                            continue
                        keep=[i for i in range(n) if mask>>i&1]
                        if all(snapshot_labels(rows,t,1,keep)<=M
                               for t in range(len(rows[0]))):
                            best=count
                    assert best==k*min(M,m)
                    # Single snapshot with 1 label loses exactly m-1.
                    for t in range(len(rows[0])):
                        mass=weighted_snapshot_mass(rows,t,1,1,[1]*n)
                        assert mass==n-(m-1 if t<k else 0)
                    checked+=1
    return checked


def can_pack(items, n_bins, capacity):
    items=tuple(sorted(items,reverse=True))
    @lru_cache(None)
    def rec(i, residual):
        if i==len(items): return True
        w=items[i]
        seen=set()
        for j,r in enumerate(residual):
            if r<w or r in seen: continue
            seen.add(r)
            new=list(residual);new[j]-=w
            if rec(i+1,tuple(sorted(new,reverse=True))): return True
        return False
    return rec(0,(capacity,)*n_bins)


def three_partition(items,B):
    items=tuple(items)
    @lru_cache(None)
    def rec(left):
        if not left: return True
        a=left[0]
        for j in range(1,len(left)):
            for k in range(j+1,len(left)):
                if a+left[j]+left[k]==B:
                    if rec(tuple(v for i,v in enumerate(left) if i not in (0,j,k))):
                        return True
        return False
    return rec(items)


def reduction(items,B):
    m=len(items)//3
    M=1<<bits(m)
    C=1<<bits(max(2*B+1,3*m+M))
    weights=list(items)+[C-B]*m+[C]*(M-m)
    rows=[]
    for i,w in enumerate(weights):
        rows.extend([(('x',i),('y',))]*w)
        rows.extend((('x',i),('z',j)) for j in range(M-1))
    # The suffix grouping and the final capacities are computed from
    # actual rows, not from the formula used in the proof.
    assert max(snapshot_labels(rows,t,C) for t in (0,1))==M
    # At the budget M all M distinct destinations at each start force
    # exactly one label for each destination, so the y groups are items.
    arrivals=Counter(row[0] for row in rows if row[1]==('y',))
    return M,C,list(arrivals.values())


def check_reduction():
    yes=no=0
    examples={}
    for m in (2,3):
        for B in range(9,23):
            sizes=range(B//4+1,(B+1)//2)
            for items in combinations_with_replacement(sizes,3*m):
                if sum(items)!=m*B: continue
                expected=three_partition(items,B)
                M,C,weights=reduction(items,B)
                observed=can_pack(weights,M,C)
                assert observed==expected
                if expected: yes+=1
                else: no+=1
                examples.setdefault(expected,(m,B,items,M,C))
    return yes,no,examples


def main():
    rng=Random(20261213)
    cases=0
    for _ in range(400):
        n=rng.randrange(1,10)
        T=rng.randrange(0,4)
        rows=[tuple(rng.randrange(3) for _ in range(T+1)) for _ in range(n)]
        weights=[rng.randrange(0,20) for _ in rows]
        C=1<<rng.randrange(0,3)
        M=rng.randrange(1,5)
        for t in range(T+1):
            assert weighted_snapshot_mass(rows,t,C,M,weights)==weighted_bruteforce(rows,t,C,M,weights)
            cases+=1
    print('Weighted snapshot checks against exhaustive subsets:',cases)
    print('Bottleneck cases checked by exhaustive subsets:',check_bottlenecks())
    yes,no,examples=check_reduction()
    print('3-Partition reduction checks (yes/no):',yes,no)
    print('Examples (m,B,items,M,C):',examples)
    k,m=10,16
    eps=Fraction(m-1,k*m)
    q=ceildiv(m*(eps.denominator-eps.numerator),eps.denominator)
    print('160-origin example: epsilon =',eps,'minimum labels =',q,'minimum bits =',bits(q))
    assert (eps,q,bits(q))==(Fraction(3,32),15,4)
    print('All checks passed.')

if __name__=='__main__': main()
