"""Draw a plan of part of the world from what is really there (buildings, and everything that stops you), as a picture.
Use: python3 tests/plan.py NAME X0 X1 Z0 Z1 [SCALE]    e.g. the city: python3 tests/plan.py city -260 260 -890 -480 3
North is up. Buildings are coloured by the kind of thing they are (the first word of their name); walls, towers, fences
and clutter are dark; trees green. The picture goes to tests/shots/NAME.png. Also prints how many buildings there are."""
import sys, json, re
from PIL import Image, ImageDraw
from harness import game, teleport, SHOTS
a = sys.argv[1:]; x0, x1, z0, z1 = (float(v) for v in a[1:5]); k = float(a[5]) if len(a) > 5 else 3
with game() as pg:
    teleport(pg, (x0 + x1) / 2, (z0 + z1) / 2, wait=6000)
    for cx, cz in [(x0 + 60, (z0 + z1) / 2), (x1 - 60, (z0 + z1) / 2), ((x0 + x1) / 2, z0 + 60)]: teleport(pg, cx, cz, wait=2500)  # so that the country on every side is loaded
    d = pg.evaluate("""()=>({b:__game.town.buildings.map(b=>({id:b.id,x:b.x,z:b.z,hw:b.hw,hd:b.hd,door:b.door})),
      c:__game.debug.world.cols.filter(c=>!c.lv).map(c=>c.t==='c'?[c.x,c.z,c.r]:[c.x0,c.x1,c.z0,c.z1]), t:(__game.dbg.tappables?__game.dbg.tappables():[]).filter(t=>/tree|oak|yew|maple|willow/i.test(t.name||'')).map(t=>[t.x,t.z]),
      e:__game.enemies.map(e=>[e.x,e.z,e.type])})""")
    errs = pg.errs
W, H = int((x1 - x0) * k), int((z1 - z0) * k); im = Image.new('RGB', (W, H), '#cfc8b4'); dr = ImageDraw.Draw(im)
P = lambda x, z: ((x - x0) * k, (z - z0) * k)
for c in d['c']:
    if len(c) == 3: dr.ellipse([*P(c[0] - c[2], c[1] - c[2]), *P(c[0] + c[2], c[1] + c[2])], fill='#4a4640')
    elif c[1] - c[0] < 400 and c[3] - c[2] < 400: dr.rectangle([*P(c[0], c[2]), *P(c[1], c[3])], fill='#4a4640')
COL = {'house': '#c98a5a', 'townhouse': '#b9744a', 'hovel': '#8a6a3a', 'slum': '#6a5a2a', 'shop': '#d8b040', 'guild': '#9a6ac0', 'works': '#7a7a8a', 'warehouse': '#5a6a7a', 'hall': '#6a9ad0', 'almshouse': '#8ab0d0', 'barracks': '#b04a3a', 'wallhouse': '#a89a8a', 'rockhouse': '#a07a6a'}
for b in d['b']:
    kind = re.sub(r'\d+$', '', b['id']); dr.rectangle([*P(b['x'] - b['hw'], b['z'] - b['hd']), *P(b['x'] + b['hw'], b['z'] + b['hd'])], fill=COL.get(kind, '#e04a9a'), outline='#2a2420')
    if b.get('door'): dr.ellipse([*P(b['door'][0] - 0.4, b['door'][1] - 0.4), *P(b['door'][0] + 0.4, b['door'][1] + 0.4)], fill='#ffffff')
for t in d['t']: dr.ellipse([*P(t[0] - 1, t[1] - 1), *P(t[0] + 1, t[1] + 1)], fill='#3a7a3a')
for e in d['e']: dr.ellipse([*P(e[0] - 0.8, e[1] - 0.8), *P(e[0] + 0.8, e[1] + 0.8)], fill='#e02020')
im.save(SHOTS / (a[0] + '.png')); inside = [b for b in d['b'] if x0 < b['x'] < x1 and z0 < b['z'] < z1]
print(SHOTS / (a[0] + '.png'), len(inside), 'buildings here;', len(d['b']), 'in all'); print('ERRORS', errs[:4]) if errs else None
