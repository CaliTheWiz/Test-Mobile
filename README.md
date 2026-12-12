# Test Mobile

A soulslike action RPG prototype for phones: isometric camera, virtual joystick, MOBA-style ability buttons.
One area, one enemy type and one boss. All names and story text are placeholders.

## Play it on your phone

1. Open `https://calithewiz.github.io/Test-Mobile/` on your phone.
2. **iPhone (Safari):** Share → **Add to Home Screen**. **Android (Chrome):** menu → **Add to Home screen** or **Install app**.
3. Launch it from the home-screen icon. It opens full screen with no browser bars and works offline after the first visit.

If the link shows a 404, turn on Pages: repository **Settings → Pages → Deploy from a branch**, branch `main`, folder `/ (root)`.

Saves live in the browser on that phone. Clearing site data deletes them.

## Updating

The game's source is in `src/`. After editing it, run `npm install` once, then `npm run build` to regenerate `index.html`. Also change `VERSION` at the top of `sw.js` so phones fetch the new build.

## Controls

Left thumb moves. The gold button attacks. Drag an ability to aim it and release; tapped, it goes the way you face. Nothing aims for you except lock on. There are no attack markers: read the wind-up.
Dodge is one button: hold the stick or drag the button to aim and it dashes that way; press it with no aim and it backsteps. Dash through the boss's shockwaves as they reach you.
Keyboard: WASD, J attack, Shift dodge, Space jump, 1/2/3/4 abilities (4 is the ultimate), Q flask, Tab lock on, F swap weapon, E interact, Esc pause.

## Systems

- **Skills** level 1 to 99 on the RuneScape experience curve. Combat: Melee, Ranged, Magic, HP (4 xp per point of damage to the style used, 1.33 to HP). Trades: Woodcutting, Fishing, Mining, Cooking, Weapon crafting, Armor crafting, Crafting, Farming, Alchemy. Defence is not a skill; it comes from health and armour.
- **Bag**: 32 slots. Foes leave the thing itself on the ground, modelled (see `src/loot.js`); walk up and take it. Gear is worn from the bag (pause, Bag).
- **Area 1** (`src/town.js`): a small farm town outside the city. A new game begins beside the carriage. Townspeople can be talked to; the one by the well gives a welcome and mentions work. The tutorial quest (`jobs` in `src/data.js`) starts only if the farmer is asked: logs to mend the hen run, a fox at the pond (the first fight), trout, cooking for the inn, clearing a rockfall, copper ore, and back to the well. Each person gives something useful; the town visibly changes as each job is done. Off the quest: a key lost in the wheat opens a chest behind the barn, and a small pool by the west hedge bites better. The inn door is a place to rest. The north road signpost leads to the old test yard for now.
- **Trades**: trees (Woodcutting, needs the hatchet), ore rocks (Mining, the pickaxe), the pond (Fishing, the rod). Logs light into a fire with the tinderbox (Bag, Logs, Light); raw trout cooks at a fire (Cooking); food is eaten from the bag.
- **Things in the world**: items are objects lying on the floor, a table or a shelf. Walk up and take them.
- **Names**: see `NAMING.md` for the banned terms and the premise.
- **Quests**: a log in the old-school RuneScape manner (not started, in progress, complete; journal; quest points; rewards). Quests are defined in `QUESTS` in `src/data.js`; none are written yet.
