"""The plan of the whole world by chunks (docs/WORLD_PLAN.md): draws docs/world_plan.png, and with --tables prints the
tables of chunks for the document. Use: python3 tests/worldmap.py [--tables]. This table is the one source for both."""
import sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
COLS = 'ABCDEFGHIJK'
WHO = {'human': ('#d9c27a', 'Humans'), 'elf': ('#7fb069', 'Elves'), 'pixie': ('#c9a0dc', 'Pixies'), 'orc': ('#c0704a', 'Orcs'), 'goblin': ('#9a9a52', 'Goblins'), 'giant': ('#b8c4cf', 'Giants'), 'imp': ('#d0553f', 'Imps'), 'beast': ('#e0a84a', 'Beasts'), 'rept': ('#4f9a8c', 'Reptilians'), 'wild': ('#8e9b8a', "No one's"), 'sea': ('#8fb8d8', 'Sea')}
# rows 1 (north) to 11 (south); each chunk: who | working title | level | what it is for. * built, + part built.
ROWS = [
 "sea|Cold sea|-|Open water; ice;pixie|Far glade|50-65|The pixies' own place; their school;pixie|Ring woods|45-60|Rings of stones and old trees;wild|Taiga|45-60|Great beasts; rare hides;giant|Glacier|55-70|Ice caves; the top tier of ore;giant|Giants' hall|55-75|The giants' seat; their school; the highest place in the world;giant|High peaks|55-70|Climbing ways; a unique;imp|Fire vents|50-65|The imps' own place; their school; the hottest forges;imp|Cinder cones|45-60|Fire-stuff; a unique;goblin|Deep warrens|45-60|Underground: the goblins' own place; their school;sea|Cold sea|-|Open water",
 "pixie|Hidden glades|40-55|Hard to find the way in; herbs;pixie|Mushroom woods|35-50|First meeting with pixies;wild|Taiga edge|35-50|The way north from the elves;wild|Tundra|40-55|Open, cold, dangerous;giant|Frozen lake|45-60|Ice fishing; a way across only in the cold;giant|Stone stair|40-55|The climb to the hall;giant|Eyries|45-60|Nests on the crags;imp|Ash fields|40-55|First meeting with imps; coal;goblin|Scrap town|35-50|First goblin settlement: trade in odd goods;goblin|Warren hills|40-55|Tunnels joining to the deep warrens;goblin|Wreck coast|40-55|What the sea brings in",
 "elf|Old forest|40-55|The oldest trees; the best bow wood;elf|Mist woods|35-50|Easy to lose the path; the way to the pixies;elf|North shore|30-45|Fishing villages in the trees;sea|North sound|-|Cold water between the forest and the moor;wild|Moor|25-40|Empty upland; old barrows;giant|Foothills|25-40|The way up from the heath; first giants; tier 5 ore;wild|Broken hills|25-40|Ruins from the dark ages;sea|Cold inlet|-|A fjord under the hills;orc|Burnt plain|30-45|Raiders; a unique;orc|Badlands|40-55|Hard country; tier 6 ore;orc|Salt waste|45-60|The edge of the world to the east",
 "elf|Deep woods|40-55|Where few outsiders go;elf|Elven city|35-50|The elves' seat; the full elven school; their smiths and bowyers;elf|Elven harbour|25-40|Ships to the human coast;sea|West strait|-|Open water; an islet;human|West march|15-25|A border fort and old battlefields of the wars between the races;human|High heath|15-25|Shepherds, stone circles, wind;human|East watch|15-25|Watchtowers facing the orcs;sea|East strait|-|Open water; a wreck;orc|Orc landing|25-40|A rough port;orc|Orc hold|35-50|The orcs' seat; their school; the heaviest arms;orc|Canyons|40-55|A maze of rock; a unique",
 "elf|Lake country|35-50|Fishing of the best kind; islands;elf|Great trees|30-45|Houses in the boughs;elf|Border woods|20-30|First meeting with elves; a trading post;sea|West strait|-|Open water;human|Quarry hills|10-20|Stone, a quarry village;human|North heath|10-20|+Standing stones, iron and coal, bears;human|Watch hills|10-20|Beacons; wolves;sea|East strait|-|Open water;orc|Steppe|20-30|First meeting with orcs;orc|War camps|30-45|Arenas and trials;orc|Far steppe|35-50|Herds and riders",
 "sea|Western sea|-|The edge of the world to the west;elf|River woods|30-45|The river road south;elf|Ferry woods|20-30|The elven side of the crossing;sea|West crossing|-|A ferry between the fields and the elven woods;human|West fields|5-15|+Farms, a pond, copper and tin; to grow a market town and a ferry landing;human|THE CITY|1-15|*Nine districts round the castle;human|East marsh|5-15|+Slums, pools, tin; to grow a river landing and a ferry;sea|East crossing|-|A ferry between the marsh and the steppe;orc|Border market|20-30|Where orcs and humans trade;orc|Burning ground|30-45|Tar pits; fire;sea|Eastern sea|-|Open water",
 "sea|Western sea|-|Open water;elf|Southern eaves|25-40|Where the forest thins;wild|Old border|25-35|No one's land between elves and beasts;sea|West strait|-|Open water;human|Mine hills|10-20|A mining town: iron, coal, a smelter;human|The pass|5-10|*The mountain road and the causeway;human|Hill fort|10-20|A garrison; the first dungeon under it;sea|East strait|-|Open water;wild|Dry coast|25-35|No one's land between orcs and reptilians;orc|Southern forts|30-45|The orcs' guard against the swamp;sea|Eastern sea|-|Open water",
 "beast|Sea cliffs|40-55|Nesting cliffs; a unique;beast|Tall grass|30-45|Hunting grounds;beast|Herd plains|25-40|Great herds;beast|Border plains|20-30|First meeting with the beasts: the land bridge to the west;human|Farm country|5-15|Fields, mills, a second village; farming grows up here;human|Valley and forest|1-10|*The road from the village;human|River bend|5-15|A ferry, fishing, willow;rept|Deep swamp|20-30|First meeting with the reptilians: the causeways east;rept|Reed lakes|25-40|Venom and reeds;rept|Jungle|35-50|Ruins under the trees; tier 5 wood;sea|Eastern sea|-|Open water",
 "beast|Great den|35-50|The beasts' seat; their school;beast|Hunting grounds|30-45|Trials of the hunt;beast|Stone runs|25-40|Rock and scrub;beast|Watering place|20-30|Where every herd comes;human|Fishing coast|5-15|A harbour hamlet; sea fishing;human|THE VILLAGE|1-5|*Where the game begins;human|River mouth|10-20|Salt, shellfish, a lighthouse;rept|Mangroves|25-40|Waterways walked on roots and planks;rept|Sunken city|35-50|The reptilians' seat, half under water; their school;rept|Deep jungle|40-55|The far ruins; a unique;rept|Fever coast|45-60|The edge of the world to the south-east",
 "beast|Far plains|40-55|Empty and wide;beast|Red rocks|35-50|Caves with old paintings;beast|South shore|30-45|Beaches; turtles;sea|South bay|-|Sheltered water;sea|South bay|-|Fishing boats;human|Harbour|10-20|Ships to every coast: the end of the south road;sea|South bay|-|Open water;rept|Drowned coast|30-45|Half land, half sea;rept|Temple isles|40-55|Islands joined at low water;rept|Coral shallows|40-55|Diving; pearls;sea|Southern sea|-|Open water",
 "sea|Southern sea|-|Open water;sea|Southern sea|-|Open water;sea|Southern sea|-|Open water;sea|Southern sea|-|Open water;wild|Southern isles|30-45|Small islands by boat;wild|Lone island|?|Kept free: the owner's to use;wild|Southern isles|30-45|Small islands by boat;sea|Southern sea|-|Open water;sea|Southern sea|-|Open water;sea|Southern sea|-|Open water;sea|Southern sea|-|Open water",
]
C = {}
for r, line in enumerate(ROWS):
    for c, cell in enumerate(__import__('re').split(r';(?! )', line)):  # cells are parted by ';' with no space after it
        who, what, lv, use = cell.split('|'); st = 2 if use[0] == '*' else 1 if use[0] == '+' else 0; C[COLS[c] + str(r + 1)] = (who, what, lv, st, use.lstrip('*+'))
assert len(C) == 121, len(C)
# ---- what kind of country each chunk is (the game's own table, src/atlas.js, is written from this: --atlas)
BIO_ROWS = [
 "sea glade glade taiga snow snow mountain ash ash warren sea",
 "glade glade taiga tundra snow mountain mountain ash warren warren warren",
 "elfwood elfwood elfwood sea moor hills hills sea burnt badlands salt",
 "elfwood elfwood elfwood sea heath heath hills sea steppe steppe badlands",
 "elfwood elfwood forest sea hills heath hills sea steppe steppe steppe",
 "sea elfwood forest sea fields city marsh sea steppe burnt sea",
 "sea forest moor sea hills core hills sea dry steppe sea",
 "plains plains plains plains fields core fields swamp swamp jungle sea",
 "plains plains redrock plains coast core coast swamp swamp jungle jungle",
 "plains redrock coast sea sea coast sea swamp isles isles sea",
 "sea sea sea sea isles isles isles sea sea sea sea",
]
# base height and how much it rolls, by kind of country (the sea's floor is well under the water, which lies at -0.45)
LIE = {'sea': (-7, 0.6), 'fields': (0.3, 0.45), 'city': (0, 0), 'core': (0, 0), 'marsh': (0.2, 0.25), 'heath': (1.5, 1.1), 'hills': (4, 2.4), 'mountain': (14, 5), 'snow': (10, 3.5), 'tundra': (3, 1), 'taiga': (2, 1.2),
       'forest': (0.8, 0.7), 'elfwood': (1, 0.9), 'glade': (1, 0.8), 'moor': (3, 1.5), 'plains': (0.8, 0.6), 'redrock': (3, 2), 'steppe': (1.2, 0.8), 'burnt': (1, 0.8), 'badlands': (4, 2.4), 'salt': (0.3, 0.15), 'dry': (1.5, 1),
       'swamp': (0.25, 0.2), 'jungle': (1, 0.9), 'coast': (0.9, 0.5), 'isles': (-1.6, 2.6), 'ash': (5, 2), 'warren': (3, 2)}
FLAT = {'E6', 'G6', 'F5'}  # the country already built outside the city's gates lies level
if '--atlas' in sys.argv:
    import json
    out = {}
    for r, line in enumerate(BIO_ROWS):
        for c, b in enumerate(line.split()):
            k = COLS[c] + str(r + 1); who, what, lv, st, use = C[k]; h, amp = (0, 0) if k in FLAT else LIE[b]; lo, hi = (0, 0) if lv in '-?' else map(int, lv.split('-'))
            out[k] = {'who': who, 'n': what.title() if what.isupper() else what, 'lv': [lo, hi], 'b': b, 'h': h, 'amp': amp}
    js = "// The world by chunks: whose each is, its working title, its level and what kind of country it is. WRITTEN BY tests/worldmap.py --atlas\n// from the one table of the world plan (docs/WORLD_PLAN.md). Do not edit by hand. No imports: land.js uses this.\nexport const ATLAS = {\n" + "\n".join("  " + ", ".join(f"{COLS[c]}{r + 1}: " + json.dumps(out[COLS[c] + str(r + 1)], separators=(', ', ': ')).replace('"who"', 'who').replace('"n"', 'n').replace('"lv"', 'lv').replace('"b"', 'b').replace('"h"', 'h').replace('"amp"', 'amp') for c in range(11)) + "," for r in range(11)) + "\n};\n"
    (ROOT / 'src' / 'atlas.js').write_text(js); print('wrote src/atlas.js', len(out))
elif '--tables' in sys.argv:
    for r in range(1, 12):
        print(f"\n### Row {r}" + (' (far north)' if r == 1 else ' (the middle)' if r == 6 else ' (far south)' if r == 11 else '') + "\n| Chunk | Working title | Whose | Level | What it is for |\n|---|---|---|---|---|")
        for c in COLS:
            who, what, lv, st, use = C[c + str(r)]; print(f"| {c}{r} | {what.title() if what.isupper() else what} | {WHO[who][1]} | {lv} | {'**built.** ' if st == 2 else '**part.** ' if st == 1 else ''}{use} |")
    n = {}
    for k, v in C.items(): n[v[0]] = n.get(v[0], 0) + 1
    print('\nCOUNTS', {WHO[k][1]: v for k, v in n.items()})
else:
    from PIL import Image, ImageDraw, ImageFont
    S, M, TOP = 116, 40, 56; W, H = M + 11 * S + 170, TOP + 11 * S + 24; im = Image.new('RGB', (W, H), '#f4efe2'); d = ImageDraw.Draw(im)
    def font(n, bold=False):
        try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else ''), n)
        except OSError: return ImageFont.load_default()
    f1, f2, f3, fh = font(13, True), font(11), font(10), font(19, True)
    d.text((M, 12), 'The world by chunks: a plan, 11 by 11 (north is up; one chunk is 260 paces, the size of the city)', font=fh, fill='#2a2420')
    for k, (who, what, lv, st, use) in C.items():
        c, r = COLS.index(k[0]), int(k[1:]) - 1; x, y = M + c * S, TOP + r * S; base = WHO[who][0]
        fill = base if st or who == 'sea' else tuple(int(int(base[i:i + 2], 16) * 0.55 + 255 * 0.45) for i in (1, 3, 5)); d.rectangle([x, y, x + S, y + S], fill=fill, outline='#2a2420' if who != 'sea' else '#7aa4c4', width=1)
        if st: d.rectangle([x + 3, y + 3, x + S - 3, y + S - 3], outline='#2a2420', width=4 if st == 2 else 2)
        ink = '#3a5a78' if who == 'sea' else '#1a1510'; d.text((x + 6, y + 6), k, font=f1, fill=ink); line = ''; yy = y + 30
        for w in what.split(' '):
            if d.textlength((line + ' ' + w).strip(), font=f1) > S - 12 and line: d.text((x + 6, yy), line, font=f1, fill=ink); yy += 16; line = w
            else: line = (line + ' ' + w).strip()
        d.text((x + 6, yy), line, font=f1, fill=ink)
        if who != 'sea': d.text((x + 6, y + S - 33), WHO[who][1], font=f2, fill='#2a2420'); d.text((x + 6, y + S - 18), 'level ' + lv, font=f3, fill='#2a2420')
    rx = M + 6 * S - 16; d.line([rx, TOP + 9 * S - 30, rx, TOP + 5 * S + 26], fill='#7a4a2a', width=5)                     # the road that is built
    for (a, b) in [('E6', 'C6'), ('G6', 'I6')]:                                                                          # the two ferries
        xa, xb = M + COLS.index(a[0]) * S + S // 2, M + COLS.index(b[0]) * S + S // 2; y = TOP + 5 * S + S - 12
        for x in range(min(xa, xb) + S // 2, max(xa, xb) - S // 2, 14): d.line([x, y, x + 7, y], fill='#2a4a68', width=3)
    for i, c in enumerate(COLS): d.text((M + i * S + S // 2 - 5, TOP - 18), c, font=f1, fill='#2a2420')
    for r in range(11): d.text((M - 26, TOP + r * S + S // 2 - 8), str(r + 1), font=f1, fill='#2a2420')
    lx, ly = M + 11 * S + 16, TOP + 4; d.text((lx, ly), 'Whose land', font=f1, fill='#2a2420'); ly += 24
    for who, (col, name) in WHO.items(): d.rectangle([lx, ly, lx + 16, ly + 16], fill=col, outline='#2a2420'); d.text((lx + 23, ly + 2), name, font=f2, fill='#2a2420'); ly += 23
    ly += 12
    for txt, wd in [('built', 4), ('part built', 2)]: d.rectangle([lx, ly, lx + 16, ly + 16], outline='#2a2420', width=wd); d.text((lx + 23, ly + 2), txt, font=f2, fill='#2a2420'); ly += 23
    d.text((lx, ly), 'pale: not built', font=f2, fill='#2a2420'); ly += 23
    d.line([lx, ly + 8, lx + 16, ly + 8], fill='#7a4a2a', width=5); d.text((lx + 23, ly + 2), 'the road so far', font=f2, fill='#2a2420'); ly += 23
    d.line([lx, ly + 8, lx + 7, ly + 8], fill='#2a4a68', width=3); d.line([lx + 11, ly + 8, lx + 16, ly + 8], fill='#2a4a68', width=3); d.text((lx + 23, ly + 2), 'ferry', font=f2, fill='#2a2420')
    im.save(ROOT / 'docs' / 'world_plan.png'); print(ROOT / 'docs' / 'world_plan.png', im.size)
