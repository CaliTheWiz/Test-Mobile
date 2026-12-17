"""What one frame draws at a set of places: draw calls and triangles, the main costs on a phone's graphics chip (T023).
Use: python3 tests/drawcount.py ["NAME X Z YAW TILT ZOOM" ...]   With no places, a standard set. GAME_HTML works as for tour.py."""
import sys
from harness import game, teleport
SPOTS = [a.split() for a in sys.argv[1:]] or [s.split() for s in ['village 8 100 0 0.6 1.7', 'drawbridge -0 -482 0 0.6 1.7', 'gate-district 0 -530 0 0.6 1.7', 'castle-stair 0 -575 0 0.6 1.7', 'castle-court 0 -620 0 0.6 1.7', 'trades 86 -610 0 0.6 1.7', 'east-slums 150 -610 1.57 0.6 1.7']]
with game() as pg:
    for name, *v in SPOTS:
        v = [float(x) for x in v]; teleport(pg, *v[:2], *v[2:5], wait=4500)
        r = pg.evaluate("(()=>{const R=__renderer;R.info.autoReset=false;R.info.reset();return new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const i=R.info.render;const o={calls:i.calls,tris:i.triangles};R.info.autoReset=true;res(o)})))})()")
        print(f"{name:14s} draw calls {r['calls']:5d}   triangles {r['tris']:8d}")
