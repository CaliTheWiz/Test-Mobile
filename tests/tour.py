"""Several pictures in one go, for a task that needs a place seen from more than one side.
Use: python3 tests/tour.py NAME "X Z [YAW] [TILT] [ZOOM]" ["X Z ..." ...]   Pictures go to tests/shots/NAME_1.png, NAME_2.png ...
With --bag the bag stays open; with --tab=skills that tab is opened first."""
import sys
from harness import game, teleport, shot, tap
a = sys.argv[1:]; opts = [x for x in a if x.startswith('--')]; a = [x for x in a if not x.startswith('--')]
with game() as pg:
    tab = next((o.split('=')[1] for o in opts if o.startswith('--tab=')), None)
    if tab: tap(pg, f'#tabs [data-tab={tab}]')
    elif '--bag' not in opts: tap(pg, '#tabs [data-tab=bag]')
    for i, spot in enumerate(a[1:], 1):
        v = [float(x) for x in spot.split()]
        teleport(pg, v[0], v[1], *v[2:5]); print(shot(pg, f'{a[0]}_{i}'))
    if pg.errs: print('ERRORS', pg.errs[:3])
