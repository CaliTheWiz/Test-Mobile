"""Pictures of the hero standing on each bridge, from the side, and how high his feet are (T022).
Use: python3 tests/bridges.py NAME   Pictures go to tests/shots/NAME_1.png ... NAME_4.png (the village's plank bridge, in town.js buildRoad, is not in the game)."""
import sys
from harness import game, teleport, shot
SPOTS = [('drawbridge', 0, -482, 1.57), ('canal footbridge', 88, -528, 0.0), ('forest bridge', 10.91, 28, 1.57), ('valley bridge', -21.48, -128, 1.57)]
with game() as pg:
    for i, (name, x, z, yaw) in enumerate(SPOTS, 1):
        teleport(pg, x, z, yaw, 0.28, 0.9, wait=4000)
        feet = pg.evaluate("__game.player.y+__game.baseY")
        print(f'{name}: feet at {feet:.2f}', shot(pg, f'{sys.argv[1]}_{i}'))
    if pg.errs: print('ERRORS', pg.errs[:3])
