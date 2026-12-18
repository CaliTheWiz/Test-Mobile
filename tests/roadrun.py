"""Run the hero up the old road from the village to the city gate and report how long the game was held making things
on the way (T062). Use: python3 tests/roadrun.py   (GAME_HTML works as for tour.py)
The hero is moved three paces a frame. With the work queue held to a phone's allowance (5 ms a frame) it prints the
longest time one frame spent making ground and country, how many frames spent more than 8 ms and more than 30 ms on it,
and the sum. (The test machine is several times quicker at this than a phone: read the figures against each other.)"""
import sys
from harness import game
OPEN = "open" in sys.argv   # "open": across open country instead, from east of the village to the far east (row 8)
with game() as pg:
    r = pg.evaluate("""(open)=>new Promise(res=>{const G=__game,P=G.player;G.budget=5;G.stepNames=1;const L=G.land,u0=L.update.bind(L);let cur=0;L.update=(...a)=>{const t=performance.now();u0(...a);cur+=performance.now()-t};
      const seen=new Set();const fr=[];let z=140,last=0;const at=()=>{if(open){P.x=150+(140-z)*1.6;P.z=-100}else{P.x=0;P.z=z}};at();G.goal=null;G.worst=0;G.prof={};const start=Object.entries(G.prof0||{});
      const step=()=>{const w=(G.worst||0);const made=cur+w;for(const q of G.dbg.regions())seen.add(String(q.id||q));fr.push(made);cur=0;G.worst=0;z-=3;at();G.goal=null;G.fight=null;P.hp=P.hpMax;if(z>-480)requestAnimationFrame(step);else res({frames:fr.length,worst:Math.round(Math.max(...fr)),over8:fr.filter(v=>v>8).length,over12:fr.filter(v=>v>12).length,over30:fr.filter(v=>v>30).length,sum:Math.round(fr.reduce((a,b)=>a+b,0)),todo:G.todo,regions:G.dbg.regions().length,seen:[...seen].sort().join(' '),prof:Object.entries(G.prof||{}).map(([k,v])=>[k,v[0],Math.round(v[1]),Math.round(v[2])]).sort((a,b)=>b[2]-a[2]).slice(0,14)})};requestAnimationFrame(step)})""", OPEN)
    prof = r.pop('prof', []); print(r)
    for k, n, tot, worst in prof: print(f'  {k:18s} times {n:4d}   total ms {tot:6d}   worst ms {worst:5d}')
