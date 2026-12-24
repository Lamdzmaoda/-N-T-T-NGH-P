import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')
ROOT = 'F:/DOANTOTNGHIEP'
doc = json.load(open(ROOT + '/.ua/intermediate/code-lessons.detailed.2.json', encoding='utf-8'))
batches = json.load(open(ROOT + '/.ua/tmp/code-lessons-batches.json', encoding='utf-8'))
b2 = [b for b in batches['batches'] if b['batchIndex'] == 2][0]
expected = b2['paths']

assert doc['version'] == 1
assert isinstance(doc['generatedAt'], str)
keys = list(doc['files'].keys())
print('files in output:', len(keys), 'expected:', len(expected))
missing = [p for p in expected if p not in keys]
extra = [p for p in keys if p not in expected]
print('missing:', missing, 'extra:', extra)

total = 0
problems = []
for p in expected:
    fp = os.path.join(ROOT, p)
    if not os.path.isfile(fp):
        problems.append(('MISSING FILE', p))
        continue
    nlines = sum(1 for _ in open(fp, encoding='utf-8'))
    e = doc['files'][p]
    ov = e.get('overview', '')
    if not ov or len(ov) < 40:
        problems.append(('WEAK OVERVIEW', p))
    secs = e['sections']
    if not (1 <= len(secs) <= 10):
        problems.append(('SECTION COUNT', p, len(secs)))
    prev_end = 0
    for s in secs:
        lr = s['lineRange']
        a, b = lr[0], lr[1]
        if not (1 <= a <= b <= nlines):
            problems.append(('BAD RANGE', p, lr, 'file lines', nlines))
        if a <= prev_end:
            problems.append(('OVERLAP', p, lr))
        prev_end = b
        if not s.get('title'):
            problems.append(('NO TITLE', p, lr))
        if len(s.get('explanation', '')) < 60:
            problems.append(('WEAK EXPL', p, lr))
        if 'tourOrder' in s and not isinstance(s['tourOrder'], int):
            problems.append(('BAD TOURORDER', p, lr))
    # section spread
    cover = sum(b - a + 1 for a, b in (s['lineRange'] for s in secs))
    total += len(secs)
    print(f'{p}: lines={nlines} sections={len(secs)} covered={cover}')

print('TOTAL SECTIONS', total)
print('PROBLEMS:', problems if problems else 'none')
