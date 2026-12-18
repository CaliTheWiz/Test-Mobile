"""Draws the plan of the whole world by chunks (docs/WORLD_PLAN.md) as a picture: docs/world_plan.png.
Use: python3 tests/worldmap.py    The table below is the same one as in the document; change both together."""
from PIL import Image, ImageDraw, ImageFont
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
WHO = {'human': ('#d9c27a', 'Humans'), 'elf': ('#7fb069', 'Elves'), 'pixie': ('#c9a0dc', 'Pixies'), 'orc': ('#c0704a', 'Orcs'), 'goblin': ('#9a9a52', 'Goblins'), 'giant': ('#b8c4cf', 'Giants'), 'imp': ('#d0553f', 'Imps'), 'beast': ('#e0a84a', 'Beasts'), 'rept': ('#4f9a8c', 'Reptilians'), 'wild': ('#8e9b8a', 'No one\'s')}
# chunk: (who, what it is, level band, state: 2 built, 1 part built, 0 not)
C = {
 'A1': ('pixie', 'Far glade', '45-60', 0), 'B1': ('wild', 'Taiga', '40-55', 0), 'C1': ('giant', 'Glacier', '50-65', 0), 'D1': ('giant', "Giants' hall", '50-70', 0), 'E1': ('giant', 'High peaks', '50-65', 0), 'F1': ('imp', 'Fire vents', '45-60', 0), 'G1': ('goblin', 'Deep warrens', '40-55', 0),
 'A2': ('pixie', 'Hidden glades', '35-50', 0), 'B2': ('pixie', 'Mushroom woods', '30-45', 0), 'C2': ('wild', 'Tundra', '35-50', 0), 'D2': ('giant', 'Foothills', '25-40', 0), 'E2': ('imp', 'Ash fields', '35-50', 0), 'F2': ('goblin', 'Scrap town', '30-45', 0), 'G2': ('goblin', 'Warren hills', '35-50', 0),
 'A3': ('elf', 'Old forest', '35-50', 0), 'B3': ('elf', 'Mist woods', '25-40', 0), 'C3': ('human', 'West march', '15-25', 0), 'D3': ('human', 'North heath', '10-20', 1), 'E3': ('human', 'East watch', '15-25', 0), 'F3': ('orc', 'Burnt plain', '25-40', 0), 'G3': ('orc', 'Badlands', '35-50', 0),
 'A4': ('elf', 'Elven city', '30-45', 0), 'B4': ('elf', 'Border woods', '20-30', 0), 'C4': ('human', 'West fields', '5-15', 1), 'D4': ('human', 'THE CITY', '1-15', 2), 'E4': ('human', 'East marsh', '5-15', 1), 'F4': ('orc', 'Steppe', '20-30', 0), 'G4': ('orc', 'Orc hold', '30-45', 0),
 'A5': ('elf', 'Lake country', '30-45', 0), 'B5': ('elf', 'River woods', '20-35', 0), 'C5': ('human', 'Mine hills', '10-20', 0), 'D5': ('human', 'The pass', '5-10', 2), 'E5': ('human', 'Hill fort', '10-20', 0), 'F5': ('orc', 'War camps', '25-40', 0), 'G5': ('orc', 'Canyons', '35-50', 0),
 'A6': ('beast', 'Great den', '30-45', 0), 'B6': ('beast', 'Border plains', '20-30', 0), 'C6': ('human', 'Farm country', '5-15', 0), 'D6': ('human', 'Valley, forest', '1-10', 2), 'E6': ('human', 'River bend', '5-15', 0), 'F6': ('rept', 'Deep swamp', '20-35', 0), 'G6': ('rept', 'Jungle', '30-45', 0),
 'A7': ('beast', 'Sea cliffs', '35-50', 0), 'B7': ('beast', 'Tall grass', '25-40', 0), 'C7': ('human', 'Fishing coast', '5-15', 0), 'D7': ('human', 'THE VILLAGE', '1-5', 2), 'E7': ('human', 'River mouth', '10-20', 0), 'F7': ('rept', 'Mangroves', '25-40', 0), 'G7': ('rept', 'Sunken city', '35-50', 0),
}
if __name__ == '__main__':
    S, M, TOP = 150, 46, 60; W, H = M + 7 * S + 190, TOP + 7 * S + 30; im = Image.new('RGB', (W, H), '#f4efe2'); d = ImageDraw.Draw(im)
    def font(n, bold=False):
        for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else ''), '/usr/share/fonts/truetype/liberation/LiberationSans-%s.ttf' % ('Bold' if bold else 'Regular')]:
            try: return ImageFont.truetype(p, n)
            except OSError: pass
        return ImageFont.load_default()
    f1, f2, f3, fh = font(15, True), font(12), font(11), font(20, True)
    d.text((M, 14), 'The world by chunks: a plan (north is up; one chunk is 260 paces, the size of the city)', font=fh, fill='#2a2420')
    for k, (who, what, lv, st) in C.items():
        c, r = 'ABCDEFG'.index(k[0]), int(k[1]) - 1; x, y = M + c * S, TOP + r * S; d.rectangle([x, y, x + S, y + S], fill=WHO[who][0], outline='#2a2420', width=1)
        if st == 0: d.rectangle([x + 1, y + 1, x + S - 1, y + S - 1], fill=tuple(int(int(WHO[who][0][i:i + 2], 16) * 0.55 + 255 * 0.45) for i in (1, 3, 5)))
        if st == 2: d.rectangle([x + 3, y + 3, x + S - 3, y + S - 3], outline='#2a2420', width=4)
        if st == 1: d.rectangle([x + 3, y + 3, x + S - 3, y + S - 3], outline='#2a2420', width=2)
        d.text((x + 8, y + 8), k, font=f1, fill='#2a2420'); words = what.split(' '); line = ''; yy = y + 40
        for w in words:
            if d.textlength(line + ' ' + w, font=f1) > S - 14 and line: d.text((x + 8, yy), line, font=f1, fill='#1a1510'); yy += 19; line = w
            else: line = (line + ' ' + w).strip()
        d.text((x + 8, yy), line, font=f1, fill='#1a1510'); d.text((x + 8, y + S - 40), WHO[who][1], font=f2, fill='#2a2420'); d.text((x + 8, y + S - 23), 'level ' + lv, font=f3, fill='#2a2420')
    # the road that is built, south to north
    rx = M + 4 * S - 22; d.line([rx, TOP + 7 * S - 40, rx, TOP + 3 * S + 30], fill='#7a4a2a', width=5)
    for i, c in enumerate('ABCDEFG'): d.text((M + i * S + S // 2 - 5, TOP - 20), c, font=f1, fill='#2a2420')
    for r in range(7): d.text((M - 22, TOP + r * S + S // 2 - 8), str(r + 1), font=f1, fill='#2a2420')
    lx, ly = M + 7 * S + 18, TOP + 4; d.text((lx, ly), 'Whose land', font=f1, fill='#2a2420'); ly += 26
    for who, (col, name) in WHO.items(): d.rectangle([lx, ly, lx + 18, ly + 18], fill=col, outline='#2a2420'); d.text((lx + 26, ly + 2), name, font=f2, fill='#2a2420'); ly += 25
    ly += 14
    for txt, wd in [('built', 4), ('part built', 2)]: d.rectangle([lx, ly, lx + 18, ly + 18], outline='#2a2420', width=wd); d.text((lx + 26, ly + 2), txt, font=f2, fill='#2a2420'); ly += 25
    d.rectangle([lx, ly, lx + 18, ly + 18], fill='#d8d2c4', outline='#2a2420'); d.text((lx + 26, ly + 2), 'not built (pale)', font=f2, fill='#2a2420'); ly += 25
    d.line([lx, ly + 9, lx + 18, ly + 9], fill='#7a4a2a', width=5); d.text((lx + 26, ly + 2), 'the road so far', font=f2, fill='#2a2420')
    im.save(ROOT / 'docs' / 'world_plan.png'); print(ROOT / 'docs' / 'world_plan.png', im.size)
