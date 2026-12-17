"""Join pictures from tests/shots into one sheet. Use: python3 tests/sheet.py OUT COLS NAME1 NAME2 ..."""
import sys
from PIL import Image
from harness import SHOTS
a = sys.argv[1:]; cols = int(a[1]); ims = [Image.open(SHOTS / (n + '.png')).convert('RGB') for n in a[2:]]; w, h = ims[0].size
S = Image.new('RGB', (w * cols, h * ((len(ims) + cols - 1) // cols)))
for i, im in enumerate(ims): S.paste(im, ((i % cols) * w, (i // cols) * h))
S.save(SHOTS / (a[0] + '.png')); print(SHOTS / (a[0] + '.png'))
