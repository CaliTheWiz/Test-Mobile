# Test Mobile

An RPG prototype for phones, played point and click in the manner of old-school RuneScape on mobile.
One area, one enemy type and one boss. All names and story text are placeholders.

## Play it on your phone

1. Open `https://calithewiz.github.io/Test-Mobile/` on your phone.
2. **iPhone (Safari):** Share → **Add to Home Screen**. **Android (Chrome):** menu → **Add to Home screen** or **Install app**.
3. Launch it from the home-screen icon. It opens full screen with no browser bars and works offline after the first visit.

If the link shows a 404, turn on Pages: repository **Settings → Pages → Deploy from a branch**, branch `main`, folder `/ (root)`.

Saves live in the browser on that phone. Clearing site data deletes them.

## Updating

The game's source is in `src/`. After editing it, run `npm install` once, then `npm run build` to regenerate `index.html`. Also change `VERSION` at the top of `sw.js` so phones fetch the new build.

## Controls (build 70: point and click)

- **Tap the ground** to walk there. The hero finds his way round walls and fences, in at doors, and up or down stairs (tap the stairs, or tap anything on another floor). A yellow cross marks a walk, a red one an action.
- **Tap a thing** to do the first thing it offers: Attack a beast, Talk-to a person, Take an item, Chop, Mine, Fish, Pick, Cook, Make, Open a gate or chest, Sleep in a bed.
- **Press and hold** (or right click) for the full list: every action, Walk here, Examine, Cancel.
- **Camera**: drag to turn and tilt, pinch (or the mouse wheel) to zoom.
- **In a conversation**, a tap anywhere goes on to the next line.
- Keys still move the hero on a computer (WASD) and take over from a tap.

### Fights

- Tap a foe once. The hero walks into reach (melee 1.25, bow and staff 7.5 from the foe's edge) and strikes on the game tick (0.6 s): sword and bow every 4 ticks, staff every 5 (`TICK`, `ATK_TICKS`, `REACH` in `src/game.js`).
- Every blow rolls to hit (`calc`): a miss is a blue 0 splat, a hit a red splat with the damage. Armour gives the hero a chance to block (`hurtPlayer`).
- Shots always fly to their mark. A swing strikes only the foe being fought.
- Struck while idle, the hero turns on what hit him (auto retaliate). Nothing is chosen for you after a kill.
- No stamina is spent fighting; spells still cost mana. The stamina bar is hidden.
- Gone: the joystick, the attack, ability, dodge, jump and lock-on buttons, knockback and flinching. The flask button stays.

### The screen (build 71)

Laid out like old-school RuneScape on a phone. Top right: the map, with the health and mana orbs and the time of day under it,
and six tabs under those: Inventory, Worn, Skills, Quests, Spells, Menu (settings, save and quit). A tab opens as a panel
beside them (`renderPanel` in `src/main.js`); the world stays live, so the hero can be walked and fights go on with it open.
A tap on a thing in the bag does the first thing it offers (Eat, Wield, Wear, Light); a long press lists everything, with
Examine and Drop. There is no flask button: healing is food from the bag, and one point of health comes back every half minute.

### Small numbers (build 71)

- Health is the Health level: 10 to begin with, one more a level.
- The hero hits 0 (a miss) or 1 up to his most: 2 at level 1, one more every six levels, a point or two from gear (`calc`).
- What strikes the hero does 0 up to an eighth of its old figure (`hurtPlayer`): a cow 1, a fox 2, a wolf 3, a boar 4, a bear 5.
- Health of things: chicken 3, sheep 6, cow 8, fox 10, foe 14, wolf 20, boar 26, bear 40, the boss 120. Food heals 2 to 12.
- Cows, sheep and hens fight back when struck (`updateLive`), every four ticks, and keep to their pens.

## Working on it

`CLAUDE.md` has the rules, `docs/TASKS.md` the list of work, and `npm test` the checks that must pass before a push (`tests/`).

## Systems

- **Skills** level 1 to 99 on the RuneScape experience curve. Combat: Melee, Ranged, Magic, HP (4 xp per point of damage to the style used, 1.33 to HP). Trades: Woodcutting, Fishing, Mining, Cooking, Weapon crafting, Armor crafting, Crafting, Farming, Alchemy. Defence is not a skill; it comes from health and armour.
- **Bag**: 32 slots. Foes leave the thing itself on the ground, modelled (see `src/loot.js`); walk up and take it. Gear is worn from the bag (pause, Bag).
- **Area 1** (`src/town.js`): a farm town outside the city, laid out on a main road and three lanes; every door has a path to its lane. A new game begins beside the carriage with no weapon and no armour. Buildings are part of the one world: real walls, an open doorway, and floors that stand where the outside shows them (an upper storey on top of the ground walls, a cellar dug under the floor, with a pit clipped out of the ground mesh). Stairs are real flights walked up and down (`B.ramps`; `floorY` in `src/game.js`); nothing is swapped or moved. While you are inside, only what is above your head and the wall nearest the camera are seen through. Furniture indoors stops you (`solid` in `src/town.js`) and is kept against the walls, so the doorway, the middle of each room and the way to the stairs stay clear. Two storeys: hall, inn, farmhouse, one house. Any building can face any of the four ways (`rot` in `build`, `src/town.js`): rows face north and south on the lanes, and east and west down the two side lanes. The village also has a bakery, a chapel, a mill and a stable, and 37 buildings in all. Cows, sheep and hens are living things in the enemy list (`addLive` in `src/game.js`): they can be killed and leave meat, hide, wool or feathers; they come back on a rest. Raw trout, chicken, mutton and beef can all be cooked on a fire (`RAW` in `src/game.js`). Basic attacks are slowed by weapon (`SWING` in `src/game.js`). Cellars: inn, store. The Spells tab is the spell book: places the hero can be carried to by magic. Rest in a bed upstairs at the inn. The tutorial (`jobs` in `src/data.js`) starts only if the farmer is asked: logs for the hen run, clearing a rockfall, forging your own blade at the smithy (ore in the furnace, the bar on the anvil), a fox at the pond, trout, cooking, and back to the well. The attack, ability and lock-on buttons appear once a weapon is held. A key in the wheat opens a chest behind the barn holding the town cape. North of the town the road runs on, over a stream, to the shut city gate; that country is built (`buildRoad` in `src/town.js`) by the chunk grid in `src/game.js`: the world is cut into 48-unit squares, each stretch of country lists the squares it lies in (`AREAS`), and it is built when the hero is in one of them or the next one over and put away when he is more than two off. All ground is painted by one world-space colour function (`grassTint`) and long grass grows on both sides of the fence, so there is no seam. Wolves den there.
- **Trades**: trees (Woodcutting, needs the hatchet), ore rocks (Mining, the pickaxe), the pond (Fishing, the rod). Logs light into a fire with the tinderbox (Bag, Logs, Light); raw trout cooks at a fire (Cooking); food is eaten from the bag.
- **Things in the world**: items are objects lying on the floor, a table or a shelf. Walk up and take them.
- **Names**: see `NAMING.md` for the banned terms and the premise.
- **Quests**: a log in the old-school RuneScape manner (not started, in progress, complete; journal; quest points; rewards). Quests are defined in `QUESTS` in `src/data.js`; none are written yet.

## Gathering and things in the world

- Every tree is a tree to chop (`addTree` in `src/game.js`). Kinds and the woodcutting level each asks are in `TREES` in `src/data.js`: tree 1, oak 15, willow 30, maple 45, yew 60. The looks are in `TREE_LOOK` in `src/stations.js`.
- Plants to pick (`PLANTS` in `src/data.js`, `plantModel` in `src/stations.js`): cabbages and wheat at the farm, berries and herbs at the edges and along the road. No tool needed; they bear again after a while.
- Things left about the village to pick up (`SET_OUT` in `src/game.js`): hammer, saw, spade, sickle, bucket, bowls, mug, candle, rope. The hammer and saw lie by the hen run and are used to mend it (the `mend` job in `src/game.js`), which is the first step of the tutorial and teaches Construction, a new skill. The rest have no use yet.

- Cooking ranges (`rangeModel` in `src/stations.js`, placed in `src/game.js`) stand in the bakery and outside beside the inn. They are always lit and cook like a fire.
- Lighting a fire is an action (`lightTick` in `src/game.js`): the logs are laid, struck three times, and catch. Cooking first opens a card (`ui.cook` in `src/main.js`) to choose the food and how many; the hero crouches and turns the food at a fire, or stands and stirs at a range (`stir`, `stove`, `light` poses in `src/character.js`).
- The town cape is cloth (`back === 'crest'` in `src/character.js`): a 12 by 16 grid that rests on the shoulders, pinned by two brooches, with the crest and trim painted on a canvas texture (`capeCloth`) and its motion worked out each frame (`flowCape`). The interact prompt names what or who it is for.

## The wilds, beasts, making and gear (build 52)

Decisions and briefs for this batch are in `docs/DESIGN.md`.

- **The wilds** (`src/wilds.js`, `src/land.js`): one road from the village's north gate to the castle front, in four stretches on the chunk grid: forest, valley, mountain (the ground climbs: `landY`), castle front (wall, towers, shut gate). Each has openings at the sides, blocked for now. The old test yard is retired (`world.retire`), and the old north-road region is no longer built.
- **Beasts** (`BEAST`, `updateFox` in `src/game.js`; the build is `foxModel` in `src/town.js`): fox, wolf, boar (charges), bear (heavy swipes). Elites are named on their bar: Great boar (forest), Great wolf (valley), Great bear (mountain). They drop gear (`DROPS` in `src/data.js`). No bosses.
- **Making** (`MAKE` in `src/data.js`, `askMake` in `src/game.js`): one card for the anvil, the work table and the range. Greyed rows show what a thing needs.
- **Weapons are bag items** (`w.sword`, `w.bow`, `w.staff`): Wield or Put away from the bag. No swap button.
- **Store**: none yet. The first village has no shop and no bank (build 59): a bed at the inn and the first lessons, nothing more. The buying card and the `STORE` list in `src/data.js` are kept for the first place that trades.
- **Tools**: a spade to dig cabbages, a sickle to reap wheat, a saw for woodwork at the table, a bucket for tonic.
- **Loose items** wear a pale rim (`rimmed` in `src/game.js`).
- **Village**: the hall and bakery face the inn and the storehouse across the well. Nine townsfolk walk between their cottage door and the lanes (`walkers` in `src/game.js`).
- **Quests**: none added. They are designed one at a time with the owner.

## Sky, weather and seasons (build 53)

All in `src/sky.js` (`createSky`), which owns the world's light, fog and background.

- **The day**: one hour of play (`DAY`). The hour is kept in the save (`clock`). Sleeping in a bed moves on to the next morning.
- **The sky**: a dome whose colours follow the sun; the sun with a halo; a moon that waxes and wanes over eight days; stars; lit clouds drifting on the wind. Best seen with the camera tilted down to the horizon.
- **Light**: the sun by day and the moon by night light the world and throw the shadows; dusk is warm, night is blue and dim. Windows and lamps glow brighter at night.
- **Weather** (`KINDS`, chosen by season from `ODDS`): clear, cloudy, overcast, rain, storm (lightning and thunder), snow, mist. It changes every five to ten minutes and eases from one to the next. Clouds throw moving shadows on the ground. Above the snowline rain falls as snow. Dawn brings mist.
- **Seasons**: spring, summer, autumn, winter, two days each. The land's colour and the leaves turn; snow lies in winter and after a snowfall; rain darkens the ground.
- **Sound**: rain and wind (`weatherSound` in `src/audio.js`), thunder.
- **HUD**: a small dial by the coin count shows the sky, the sun or moon, and the weather.

## Jumping on things, and edges you can see (build 54)

- **Low things have a height** (`h` on a collision box, `world.topAt` in `src/world.js`): beds, tables, stools, counters, chests, crates, barrels, sacks, benches, wood piles, carts, the well's rim, pews and fences. Jump and your feet clear them; land and you stand on top. The village's outer fence cannot be jumped.
- **No unseen walls**: the south road is shut by a barred gate; the sides of the wilds are a bank of brush in the forest and faces of rock elsewhere (`src/wilds.js`).
- **Beasts face the way they move** (they were drawn back to front).

## One piece of ground (build 55)

- **The ground is one mesh for the whole country** (`src/ground.js`, shaped by `hillY` in `src/land.js`). It is made once and never unloaded; chunks now load only what stands on it (trees, rocks, beasts, the castle). There are no joins between areas, and the colour and the slope come from one function, so light and grass run straight across where the joins used to be.
- **It has no end you can see**: beyond the hills at the sides it runs on into far ranges on both sides, behind the castle and far down the south road.
- **The camera stays above the land** (`src/main.js`): where a hill stands between the camera and the hero, the camera is lifted clear of it.
- **Cloud shadows** lie on the hills too and thin out at the rim of their sheet, so the sheet has no edge.
- **Fixes**: the store and making lists scroll under a finger; standing on a bench, table or box counts as standing, so you can jump, dash and strike from it.

## Haze, colour and the castle on the skyline (build 56)

- **Haze** (`src/atmos.js`): far things fade into the sky's colour, thicker with distance and thinner with height, so the far hills and the castle show as paler and paler shapes, and valleys look hazy from above. It glows warm towards a low sun. Mist, rain and snow close it in. It replaces three.js's fog in every material's shader, so it costs no extra pass. `src/sky.js` sets it each frame (`AIR`).
- **Colour grade** (also `src/atmos.js`): after the filmic curve, light is warmed, shade cooled a touch, and colour lifted a little by day.
- **The castle on the skyline** was a backdrop only. It was replaced in build 63 by the real city (below); `src/citadel.js` is gone.
- **Camera**: drag down to tilt the camera much lower than before; at the bottom it looks over the hero's shoulder to the skyline. The default view is unchanged. The far edge of what is drawn is now 900 m.

## Nothing in the way of the camera (build 57)

- **A tunnel along the line of sight** (`src/sight.js`): scenery between the camera and the hero is cut away where it is drawn: a tree's crown, a trunk, a rock face, a wall. The gap opens half a pace in front of the hero and is 1.7 wide, with a broken edge. The camera itself does not move for it. It holds at every tilt and matters most with the camera dragged down level with the ground.
- **Left whole**: anything at or below the hero's waist (floors, roads, water, fences, boxes), and anything whose material carries `NO_SEE`: the ground, the hero, people, beasts, livestock. A new kind of living thing must set it, and set it again on any copy made with `clone()`, which drops it.
- **Buildings in the way go thin as glass** (`updateBuildings` in `src/game.js`): a building the hero is not in fades to a ghost when it stands on the line from the hero to the camera below its own roof, or when the camera is inside it or hard against it.
- Cut-away and ghosted things: the cut ones still cast their shadows; ghosted buildings do not.

## Loose ends (build 60)

- **Plain houses**: the bakery and the smithy are now houses like the others, with no stock or tools inside. The forge and anvil beside the old smithy and the cooking range in the old bakery still work.
- **Height in fights** (`level` in `src/game.js`): a blow lands only between two who stand within 1.6 of each other in height. Standing on a table or box is still within reach.
- **Streams** (`src/wilds.js`): a dark channel down the middle, banks of earth and reeds along both sides.
- **Areas load from three chunks off** instead of one (`updateRegions`), so trees and rocks arrive in the haze, not in view. The forest is loaded while you are in the village.
- **A building in the way** now loses its roof and upper floor entirely and keeps only a faint ground floor.

## Trades that look like trades, but do not sell (build 61)

- The store (sign, awning, shopkeeper), the two market stalls, the bakery and the smithy look like what they are again. Nothing can be bought in the first village: the shopkeeper turns you away. The buying card (`openStore`) is kept for the first place that trades.
- Coin and the quest's special item are meant to be carried on to the next areas; nothing here takes them.

## Village life (build 62)

- **Wind** (`src/wind.js`): grass bends and tree crowns stir, harder in rain and storms. Done in the shaders of the grass and leaf materials, driven by the weather in `src/sky.js`.
- **Puddles** (`src/wind.js`, placed in `src/town.js` and `src/wilds.js`): pools on the streets and on level stretches of the road, there only while the ground is wet.
- **Night** (`updateHomes` in `src/game.js`): from about half past eight in the evening to half past five in the morning the greeter, farmer, smith, fisher and miner stand just inside the door of a house of their own and can still be talked to there; the other townsfolk stay in once they are home. Nobody is moved while you are within 24 paces.

## The city (build 64)

Rebuilt from a level design (`docs/CITY.md`): one hub, a hill of terraces, a sunk quarter, loops and one-way gates.

- **Where**: through the open gate at the top of the pass, down a walled causeway, over a drawbridge, in at the south gate.
- **Levels** (`TERRACES`, `RAMPS` in `src/land.js`): canal quarter (-5), lower town (0), market (7), temple ward and upper wards (14), citadel (22). Stairs and a cart road join them; the old vault is a roofed cut from the canal quarter up to the graveyard.
- **Ground** (`src/city.js`): paving squares at their own heights, with a wall face wherever two differ; a step over half a pace stops you. The country's own ground is sunk under the city.
- **Gates**: four portcullises (great stair, side stair, middle stair, citadel) that are down on arrival and open only from the uphill side, for good (`openGate` in `src/game.js`, saved as `gate_<id>`).
- **Buildings**: 114, all open, put up by the village's builder at their terrace's height (`y0`). Past 70 paces each is drawn as a one-piece copy.
- **People**: twenty townsfolk walk the streets. Nobody talks, sells or gives quests yet.
- **Hidden until the pass gate** (`town.city.all.visible`).

## The city, rebuilt (build 74)

Nine districts in three rows of three with the castle in the middle, a gate in each wall, slums outside the east and
west gates, and open country outside the west, east and north gates. See `docs/CITY.md`. This replaces the hill of
terraces described under build 64 above.

- `src/land.js`: `TERRACES`, `RAMPS`, `MOUND` (the city's ground), `OUT` (where the country outside lies).
- `src/city.js`: `line` and `row` put up a row of buildings along a street or a wall (ragged with `jit`), `scatter` drops clutter where there is room.
- `src/outskirts.js`: `OUTS`, `buildOut`: fields, marsh and heath, loaded by the chunk grid like the wilds.
- `src/icons.js`: the pictures in the bag and the skills tab, drawn from each item's model when the game starts.
- The save keeps where the hero stands (`pos`), so closing the game does not move him (`keepPlace` in `src/game.js`).

## Gear and magic (build 77)

- `src/data.js`: `TIERS`, `WCLASS` (weapon classes), `WEIGHTS` (armour sets), `UNIQUES`, `ROCKS`, `SCHOOLS`, `SPELLS`. Weapons, armour and their recipes are generated from these tables; add a line to add a tier, a class or a spell. See `docs/GEAR.md` and `docs/MAGIC.md`.
- `src/game.js`: `hitInfo` (what the weapon in hand does), `G.save.wid` (which weapon exactly is wielded), `G.spells` (known, ready, casting, teachers).
- `src/loot.js`: `WM` (a model for each weapon class), `tinted` (one model in another tier's stuff). `src/icons.js` draws a picture the first time it is shown.
- The save gained `wid`, `spells`, `ready`, `auto`; all are filled in for older saves.

## The wide world (builds 80 to 88)

The world is eleven chunks by eleven, 260 paces each (`docs/WORLD_PLAN.md`); the city is the middle one.

- `src/atlas.js`: what each chunk is (whose, working title, level, kind of country, height). Written by
  `python3 tests/worldmap.py --atlas` from the plan's one table; not edited by hand.
- `src/land.js`: the shape of the land. `landY` is where you walk, `hillY` what is drawn. The old road from the village
  to the city keeps its own shape (`coreK` says how much a point belongs to it); everywhere else the land is each
  chunk's height and roll, running into its neighbours' near a border. `GAPS` are the tracks through the old road's hills.
- `src/ground.js`: the ground, one piece a chunk, made near the hero and dropped far off; water over what dips below `SEA`.
- `src/chunks.js`: what stands on a chunk. `BIO` is a table of kinds of country (trees, low growth, stones, sites,
  what lives there); `buildChunk` makes any chunk from it: roads to the neighbours (both sides of a border agree where),
  sites, trees to fell, rocks, plants, beasts, a settlement of the chunk's people (`HOUSE`), raiders at camps, a lair
  and its old beast, a ferry landing. All that is only looked at is one drawn piece in nine parts (`Batch`).
  `buildSouth` is the south road; `buildSea` the things in the sea.
- `src/bestiary.js`: the animals, each with a level; health, bite and purse follow from it. `calm` ones graze.
- `src/folk.js`: the nine peoples on the hero's own figure (`RACES`: build, skin, height, marks) and their few words.
- `src/tasks.js`: a task for each settled chunk, made from what it holds, added to `QUESTS`.
- In `src/game.js`: the queue that makes a chunk's trees, beasts and people a few a frame (`todo`, `loadWild`); grazing
  (`case 'graze'`); raiders (`spawnRaider`, `updateFolk`); the boss's slam; the mount (`setRide`); ferries (`takeFerry`);
  magic by the book (`G.spells`), waystones (`useWay`); in `src/main.js` the map of the world (`drawWorldMap`).
- Magic: the book in the off hand (`GEAR.off`) is the spells you can read (`SPELLS` by `school`); `WAYS` are the waystones.

## Surfaces (build 66)

`src/surf.js` gives every Lambert material that sets `defines.SURF` the look of its stuff, in the shader, from world position. `town.js` sets it by colour (`STUFF`). A new colour is plain until it is added there. Copies of a material keep their marks.
