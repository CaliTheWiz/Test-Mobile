"""Take a screenshot of a place in the game, for a task's before and after pictures.
Use: python3 tests/shot.py NAME X Z [YAW] [TILT] [ZOOM] [--bag]     e.g.  python3 tests/shot.py T012_before 20 -582 0 0.55 1.4
TILT runs from 0.14 (low) to 1.3 (from above); ZOOM from 0.55 (near) to 1.7 (far). The picture goes to tests/shots/NAME.png."""
import sys
from harness import game, teleport, shot, tap
a = sys.argv[1:]
with game() as pg:
    if '--bag' not in a: tap(pg, '#tabs [data-tab=bag]')  # the bag is open on load; close it unless asked to keep it
    a = [x for x in a if x != '--bag']
    teleport(pg, float(a[1]), float(a[2]), *(float(v) for v in a[3:6]))
    print(shot(pg, a[0]))
