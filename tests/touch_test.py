"""The checks that must pass before every push. Everything is done by finger, as on a phone, and with the browser's own
clicks switched off, since a phone does not always turn a touch into a click. Run: npm test
Screenshots of each step go to tests/shots/ (not committed). Exits with 1 if any check fails."""
import sys
from harness import game, tap, hold, shot

fails = []
def check(name, ok, detail=''):
    print(('PASS  ' if ok else 'FAIL  ') + name + (('   ' + str(detail)) if detail != '' and not ok else ''))
    if not ok: fails.append(name)

BAG = "JSON.stringify(__game.save.bag.map(x=>x&&x.id))"
with game() as pg:
    pg.evaluate("document.addEventListener('click',e=>{ if(e.target.closest('#hud,#tapmenu')) e.stopImmediatePropagation(); },true)")
    check('build number is on screen', 'build' in pg.inner_text('#buildno'))
    check('bag is open on load, world visible beside it', pg.evaluate("document.querySelector('#panel').classList.contains('on') && document.querySelector('#panel').getBoundingClientRect().width < innerWidth*0.3"))
    shot(pg, '01_start')

    for t, title in [('worn', 'Worn'), ('skills', 'Skills'), ('quests', 'Quests'), ('spells', 'Spells'), ('bag', 'Inventory')]:
        tap(pg, f'#tabs [data-tab={t}]'); pg.wait_for_timeout(250)
        check(f'tab opens: {title}', pg.inner_text('#ptitle') == title, pg.inner_text('#ptitle')); shot(pg, '02_tab_' + t)

    pg.evaluate("__game.player.hp=4"); tap(pg, '#pcontent [data-bag="0"]'); pg.wait_for_timeout(400)
    check('tap food in the bag to eat it', pg.evaluate("__game.player.hp") > 4)

    before = pg.evaluate(BAG); hold(pg, '#pcontent [data-bag="1"]'); shot(pg, '03_hold_menu')
    check('hold an item: the options list opens and stays open', pg.evaluate("document.querySelector('#tapmenu').classList.contains('on')"))
    words = pg.evaluate("[...document.querySelectorAll('#tapmenu .tmr')].map(e=>e.innerText)")
    i = next((k for k, w in enumerate(words) if w.startswith('Drop')), None)
    if i is not None: tap(pg, f'#tapmenu .tmr >> nth={i}'); pg.wait_for_timeout(400)
    check('choose Drop from the list', i is not None and pg.evaluate(BAG) != before, words)

    tap(pg, 250, 120); pg.wait_for_timeout(900)
    check('tap the ground to walk, with the bag open', pg.evaluate("!!__game.goal || Math.hypot(__game.player.vx||0, __game.player.vz||0) > 0.1"))

    hold(pg, 300, 250); shot(pg, '04_world_menu')
    words = pg.evaluate("[...document.querySelectorAll('#tapmenu .tmr')].map(e=>e.innerText)")
    check('hold the ground: Walk here and Cancel', 'Walk here' in words and 'Cancel' in words, words)
    tap(pg, '#tapmenu .tmr >> nth=-1'); pg.wait_for_timeout(300)
    check('Cancel closes the list', not pg.evaluate("document.querySelector('#tapmenu').classList.contains('on')"))

    pg.evaluate("__game.dbg.wield('sword'); __game.player.hp=__game.player.hpMax; __game.dbg.goDo(__game.dbg.tappables().find(c=>c.name==='Cow'),'Attack')")
    hit = hurt = False
    for s in range(60):
        pg.wait_for_timeout(1000)
        st = pg.evaluate("(()=>{const P=__game.player,e=__game.fight;return {f:!!e,ehp:e&&e.hp,emax:e&&e.hpMax,hp:P.hp,max:P.hpMax}})()")
        hit = hit or (st['f'] and st['ehp'] < st['emax']); hurt = hurt or st['hp'] < st['max']
        if s == 12: shot(pg, '05_fight')
        if not st['f']: break
    check('tap-to-attack: the hero walks up and hits the cow', hit)
    check('the cow fights back', hurt)
    check('small numbers: hero health is 10 at the start', st['max'] == 10, st['max'])

    tap(pg, '#tabs [data-tab=menu]'); pg.wait_for_timeout(300)
    check('Menu tab opens settings', pg.evaluate("document.querySelector('#pause').classList.contains('on')")); shot(pg, '06_menu')
    check('no script errors', not pg.errs, pg.errs[:3])

print('\n%d failed' % len(fails) if fails else '\nall passed')
sys.exit(1 if fails else 0)
