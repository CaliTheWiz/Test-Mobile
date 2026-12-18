"""How long the game is held when the hero arrives where new country must be made (T055).
Use: python3 tests/arrive.py   (GAME_HTML works as for tour.py)
For each of four places it prints the two frames after arriving (which on the test machine can never be under about
400 ms, since it draws five frames a second) and, from build 88 on, the longest time any one frame spent making country
with the queue held to the five thousandths of a second a phone would give it."""
from harness import game
with game() as pg:
    for key, x, z in [('C5', -780, -880), ('J8', 1040, -100), ('E8', -260, -100), ('J4', 1040, -1140)]:
        t = pg.evaluate("([x,z])=>{const G=__game,P=G.player;G.budget=5;G.worst=0;P.x=x;P.z=z;const t0=performance.now();return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(Math.round(performance.now()-t0)))))}", [x, z])
        pg.wait_for_timeout(9000)
        w = pg.evaluate("k=>{const G=__game,R=G.dbg.region('ch'+k);return [G.worst==null?null:Math.round(G.worst),G.todo,R?R.dens.length:0,G.enemies.filter(e=>e.area==='ch'+k).length]}", key)
        print(key, 'two frames after arriving: ms', t, '| longest one frame spent making country: ms', w[0], '| jobs still waiting', w[1], '| beasts planned', w[2], 'made', w[3])
