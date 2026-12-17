"""Shared set-up for the tests: opens the built index.html in a headless browser sized like a phone held sideways,
starts a new game in the first save slot, and gives helpers to tap, hold, move the hero and take screenshots.
Needs Python with Playwright and its Chromium (pip install playwright && playwright install chromium)."""
import contextlib, os, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'tests' / 'shots'
SHOTS.mkdir(exist_ok=True)

@contextlib.contextmanager
def game(width=844, height=390, fast=True):
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = b.new_context(viewport={'width': width, 'height': height}, has_touch=True, is_mobile=True, device_scale_factor=float(os.environ.get('GAME_DPR') or 1))  # GAME_DPR=3: draw as a phone does, for pictures of small things
        pg = ctx.new_page(); pg.errs = []
        pg.on('pageerror', lambda e: pg.errs.append(str(e)))
        pg.goto(pathlib.Path(os.environ.get('GAME_HTML') or ROOT / 'index.html').resolve().as_uri()); pg.wait_for_timeout(3000)  # GAME_HTML: another build's file, for a before picture
        pg.evaluate("localStorage.clear()"); pg.click('[data-act=play]'); pg.wait_for_timeout(500); pg.click('[data-slot]'); pg.wait_for_timeout(4000)
        if fast: pg.evaluate("window.__dtMax=0.12")  # game time may run ahead of a slow test machine
        pg.cdp = ctx.new_cdp_session(pg)
        yield pg
        b.close()

def centre(pg, sel):
    b = pg.locator(sel).first.bounding_box(); return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

def tap(pg, sel_or_x, y=None):
    """A finger tap, on an element (CSS selector) or at a point."""
    x, y = centre(pg, sel_or_x) if y is None else (sel_or_x, y)
    pg.touchscreen.tap(x, y)

def hold(pg, sel_or_x, y=None, ms=650):
    """A finger pressed and held, then lifted."""
    x, y = centre(pg, sel_or_x) if y is None else (sel_or_x, y)
    pg.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]}); pg.wait_for_timeout(ms)
    pg.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(250)

def teleport(pg, x, z, yaw=None, elev=None, zoom=None, wait=3000):
    """Put the hero at a place in the world and, if given, turn, tilt and zoom the camera."""
    pg.evaluate("([x,z,yaw,elev,zoom])=>{const P=__game.player;P.x=x;P.z=z;__game.goal=null;__game.fight=null;if(yaw!=null)__input.yaw=yaw;if(elev!=null)__input.elev=elev;if(zoom!=null)__input.zoom=zoom;__input.turn&&__input.turn();}", [x, z, yaw, elev, zoom])
    pg.wait_for_timeout(wait)

def shot(pg, name):
    path = SHOTS / (name + '.png'); pg.screenshot(path=str(path)); return path
