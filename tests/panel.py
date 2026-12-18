"""Take a picture with a side tab open, for tasks about the panels.
Use: python3 tests/panel.py NAME TAB X Z [YAW] [TILT] [ZOOM] [JS]    e.g.  python3 tests/panel.py T033_after spells 0 123 0 0.6 1.2
TAB is the data-tab name (bag, skills, spells, gear ...). JS, if given, runs in the page first (to set levels and so on)."""
import sys
from harness import game, teleport, shot, tap
a = sys.argv[1:]
with game() as pg:
    teleport(pg, float(a[2]), float(a[3]), *(float(v) for v in a[4:7]))
    if len(a) > 7: pg.evaluate(a[7]); pg.wait_for_timeout(600)
    if a[1] != 'bag': tap(pg, '#tabs [data-tab=%s]' % a[1]); pg.wait_for_timeout(800)
    print(shot(pg, a[0]))
