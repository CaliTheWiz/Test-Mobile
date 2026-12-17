# Design notes

Decisions are written here when they are made, then built.
Names in the game are plain, literal placeholders (see NAMING.md); story and names are the owner's to decide.

## Batch 52 (decided 2026-12-12)

### Decisions
| Question | Decision |
|---|---|
| Where gear comes from | All three, as in old-school RuneScape: crafted, bought at the store, and dropped by foes. |
| What lives in the wilds | Wild beasts only (boar, bear, wolves, fox). No outlaws, monsters or undead. |
| Bosses | None yet. Elites: bigger, tougher beasts worth farming. |
| Quests | Designed one at a time, with the owner. Kinds: short one-offs, storylines (short and long), main quests. Anyone can give one. None are added without being chosen. |
| Changing weapon | No button. Weapons are bag items; wield one from the bag. To be revisited. |
| Things you can pick up | A very light outline, seen from a distance. To be judged on a phone. |

### The world north of the village
One winding road from the village's north gate to the front of the castle, in four stretches, each a square-grid area
loaded by the chunk grid (`AREAS` in `src/game.js`):

1. **Forest** - close trees of every kind, a stream. Fox, wolves, boar.
2. **Valley** - open ground between hills, a river with a bridge, standing stones. Boar, wolves, bear.
3. **Mountain** - the road climbs; pines, scree, snow near the top. Bear, wolves.
4. **Castle front** - the wall and the shut gate.

Each stretch has openings on its sides, blocked for now, where side areas will join. The whole grid will be filled in time.

### Brief for each piece of work (what "done" means)
- **Outline**: every item lying in the world has a pale rim visible well before the Take prompt. Does not hide the item.
- **Fox**: comes at you, winds up, bites, backs off, repeats; never stands turned away.
- **Beasts**: each kind has its own build (not a recoloured fox) and its own wind-up. Elites are larger, named on their bar, hit harder and drop gear.
- **Making things**: one card, used everywhere, to choose what to make and how many. Every gathered thing and every tool has at least one use.
- **Gear**: bow, staff and armour can be crafted, bought and dropped. Wield or wear from the bag.
- **Store**: the shopkeeper sells goods for coin.
- **Villagers**: every named villager has a home; other townsfolk walk the streets between their door and the lanes.
- **Village centre**: a square round the well with buildings facing it from both sides.
- **Polish**: a saw in the hand when sawing; a range tells you when you have nothing to cook.

### Open, for the owner
- The first quests (which, from whom).
- What is behind the castle gate, and what the side areas are.
- How weapon changing should finally work.

### Built in batch 52, and what was left
Built: the four stretches of wilds and the road; boar and bear and three elites; the beast fight rework; the rim on
loose items; the making card and recipes; weapons as bag items; the store; tool uses; the saw in the hand; the range
hint; the square; walking townsfolk.

Left for later: named villagers do not yet go home; the mug and candle have no use; selling to the store; no quests.

## Batch 53 (asked 2026-12-13): sky and weather

Asked for: a skybox; day and night on 60-minute days; clouds, sun and moon; weather (rain, lightning, snow); seasons; mist and fog.
No quests yet.

Decided while building (the owner may overrule any of these):
| Question | Decision |
|---|---|
| How dark is night | Blue and dim, but always bright enough to fight in. No torch is needed. |
| Length of a season | Two days (two hours of play); a year is eight hours. |
| Sleeping | A bed takes you to the next morning. |
| Where the hour is shown | A small dial by the coin count; no text. |
| Does weather change play | Not yet. It is seen and heard only. |

Added beyond what was asked: stars, moon phases, cloud shadows on the ground, dawn mist, wind and rain sound, thunder,
lamps and windows that glow at night, wet ground in rain, lying snow.

Not done: wind in the grass and trees; puddles and splashes; weather that changes play (slippery ground, beasts that only
come out at night); a calendar screen.

## Batch 54 (asked 2026-12-13)

| Asked | Decision |
|---|---|
| Jump on things that look as if you could | Anything low gets a top height. Feet above it pass; landing on it stands you there. Hearths, shelves, hay stacks and the village's outer fence stay too tall. |
| Foxes ran tail first | The beast model faces -z; it is now turned about. All beasts were affected. |
| Never an unseen wall at an edge | Rule for all areas from now on: every edge is a thing you can see (gate, wall, fence, water, brush, rock, building). |

## Batch 55 (asked 2026-12-13)

| Asked | Decision |
|---|---|
| The splits between chunks can be seen; the ground curls up at the sides and the void shows under it | The ground stops being part of a chunk. It is one mesh for the whole country, always there, with far ranges on every side. Chunks load only what stands on the ground. The camera is kept above the land. |
| The shop and the making table cannot be scrolled | The list takes a finger's drag (it was being swallowed by the rule that stops the page itself from moving). |
| On top of a thing the game thinks you are in the air | "On the ground" now means on whatever is under your feet. |

Rule from now on: new areas add to `hillY` and stand things on the one ground; no area brings ground of its own.

## Batch 56 (asked 2026-12-13): atmosphere and a landmark

Asked for: the look of a reference shot (a cycling game on a sunny road to a castle on a crag): haze that makes far things
fade, a warm colour grade, and one landmark seen from the village.

| Question | Decision |
|---|---|
| How far things fade | A haze that starts 20 m out, thickens with distance and thins with height: valleys are hazy, hilltops and the castle stand out as paler shapes. A clear day never hides the far hills completely; mist, rain and snow close it in. It glows warm looking towards a low sun. (`src/atmos.js`, set by `src/sky.js`) |
| Colour | A grade after the filmic curve: warm light, slightly cool shade, a little more colour by day; neutral under heavy cloud. Costs nothing extra to draw (it is part of every material's shader, no extra pass). |
| The landmark | The castle itself: a citadel on a crag behind the castle wall at the end of the road, always built, so it is on the skyline from the village and the title screen. Its windows are lit at night and show as points of light from afar. (`src/citadel.js`) |
| Seeing the skyline | The camera can now tilt much lower (drag down): it ends up over the hero's shoulder with the sky above. The default camera is unchanged. |

For the owner: the citadel is only a shape. What is inside it and behind the gate is still yours to decide (see batch 52),
and its look (towers, spire, crag) can be changed.

Not done: painted textures, cloth for the cape (separate items from the same list), bloom.

## Batch 57 (asked 2026-12-13): nothing in the way of the camera

Asked for: with the camera dragged level with the ground, things should not get in the way of it.

| Question | Decision |
|---|---|
| Move the camera, or open the view? | Open the view. The camera keeps its place, so the picture never jumps as you walk past a tree. |
| Trees, rocks, walls, anything else that is scenery | Cut away along the line of sight from the camera to the hero (`src/sight.js`). Done where things are drawn, so it holds for all scenery, however it was built, at no extra pass. |
| Buildings | A whole building in the way, or one the camera is inside or pressed against, fades to a ghost; the cut then opens it the rest of the way. |
| What is never cut | The ground; anything waist-high or lower; the hero, people, beasts and livestock. |

For the owner: how wide the gap is (1.7), how faint a ghosted building is (0.13) and the waist height (1.0) are single numbers and
easy to change. Not done: a building beside the camera that is neither in the line nor touching it can still fill the side of the
picture at the lowest tilt.

## Batch 58 (asked 2026-12-13): the castle, redone to match the game

The owner did not ask for the castle of batch 56 (a pale, many-spired castle on an overhanging crag). Asked for: review what
that batch added and make it look like what is being made.

| Question | Decision |
|---|---|
| Keep a castle on the skyline at all? | Yes: the premise already has the village standing outside a large city and castle, and the long wall and shut gate at the end of the road were there before. |
| What it should look like | The same hand as everything else. Stone, crenellations and low slate caps as on the wall and gate towers in front of it; plaster, dark timber and tile as on the village's houses. No needle spires, no overhanging rock. |
| What stands there | A town on a hill: rows of houses behind the long wall, two terraces of houses round a rocky spur of the mountain, a stair street up the middle, and the castle on top (curtain wall, towers, gatehouse, square keep, great hall, chapel, round tower). |
| Size | Lower and broader than before (its highest point is about 75 above the gate, where the spire was about 125), so from the village it is a far town on a hill and no longer towers over the picture. |

Kept from batch 56 unchanged: the haze, the colour grade, the lower camera tilt, the lit windows at night.

For the owner: it is still only a backdrop. What is inside, who lives there and what is behind the gate are yours to decide.
Roof colours, how many houses, how tall the keep is and whether there is a chapel are easy to change.

## Batch 59 (asked 2026-12-13): no shops in the first area

Asked for: maybe no shops in the first area, or a bank; just a place to sleep and the tutorial.

| Question | Decision |
|---|---|
| The store | No longer a shop. The building stays as the village's storehouse (the street would have a gap without it); its sign, its awning and its shopkeeper are gone. |
| The market stalls | Gone from both ends of the square. |
| A bank | There never was one here, and none is added. |
| A place to sleep | The inn, as before. |
| The tutorial | Unchanged. Every tool it needs is handed over by the person who sets the task or lies in the world; nothing in it was bought. |
| Buying, as a way to get gear (batch 52) | Still stands for the game as a whole. The buying card and the list of goods are kept in the code for the first place that trades. |

For the owner, still open: the bakery and the smithy are left as they are. Neither sells anything (the smithy is where the
tutorial has you smelt and forge; the bakery has a cooking range), but both read as trades. Say if they should go too.
With no shop here, coin has nothing to be spent on until one exists; the tutorial still pays some out.

## Batch 60 (asked 2026-12-13): loose ends, and the last two trades

Chosen by the owner from a list: clean up loose ends; make the bakery and the smithy plain.

| Item | Decision |
|---|---|
| Bakery, smithy | Plain houses. The forge, the anvil and the cooking range stay where they are and stay usable; the smith stays, as the one who teaches at the forge. |
| Hits and height | No blow lands across more than 1.6 of height (a floor, a drop). Low things give no safety: that would be a cheap way out of a fight. |
| Streams | Read as too deep to wade: dark channel, cut banks, reeds. Still crossed only by the bridge. |
| Things arriving in view | Areas load three chunks away. More is loaded at once; watch the frame rate. |
| See-through buildings | Roof and upper floor vanish; the ground floor stays as a faint outline. |

## Batch 61 (asked 2026-12-13): corrects batches 59 and 60

The owner's correction: "plain" was the wrong word. The buildings should look like what they are meant to be, but with no shop to
buy from; the shopkeeper turns you away. And: you save your coin and the special item from the quest for the next areas.

| Item | Decision |
|---|---|
| Store, stalls, bakery, smithy | Put back as they looked (sign, awning, counter, stock, tools). |
| Buying | Still none in the first village. The shopkeeper is back and turns you away. |
| Coin | The tutorial keeps paying it. It is saved for the next areas, where there will be something to spend it on. |
| The quest's special item | Kept in the bag; nothing in the first village uses it. What it is for is the owner's to decide. |
| A bank | Still none. |

The shopkeeper's two lines ("Nothing for sale." / "Not to you. Not today.") are placeholders for the owner to replace.

## Batch 62 (2026-12-13): village life

The owner said to continue; this was the next item on the list offered earlier, chosen because it needs none of the owner's story decisions.

| Item | Decision |
|---|---|
| Wind | Grass and leaves move with the weather's wind. No effect on play. |
| Puddles | Appear as rain wets the ground and go as it dries. No effect on play. |
| Night | Named villagers go to a house and stand inside the door; the tutorial can still be done at night by finding them there, or by sleeping at the inn till morning. Which house each one has is a placeholder (hall, farmhouse, smithy, two cottages). |
| Mug and candle | Not done. Giving them a use means inventing a mechanic (drinking, carried light), which is the owner's call. |

## Batch 63 (asked 2026-12-13): the city

Asked for: the whole city and side areas, no quests, just the basics. A big bustling castle city: large market, residential
areas, church, industries, main castle, slums, drawgates, large walls and towers, stone, cobblestone, torches, fire lanterns;
a lively hub with guilds and stables, an army barracks, crypts. Everything open just like the first area.

| Question | Decision |
|---|---|
| Where it stands | Beyond the gate at the top of the pass, in a level bowl below it. Level ground at the village's height is what lets the village's builder be used unchanged, which is what makes every building open. |
| The castle that stood on the skyline | Removed. It was a picture of a city; this is the city. The price: nothing shows on the skyline from the village any more. |
| The gate at the pass | Open, its portcullis drawn up. |
| Size | 244 by 260 inside the walls, 127 buildings. |
| Names of buildings and wards | Plain placeholders (shop, guild, works, hovel, barracks, keep). |
| Trade, talk, quests | None, as asked. |

Not done in this batch, and next in line:
- The side areas off the road (forest, valley, mountain). Still stubs.
- Signs for the trades and guilds, and furnishings of their own for guild halls, barracks, stables and the keep (they borrow the village's hall, inn, barn and bedroom interiors).
- Night for the city's people (they walk at all hours), and anybody standing at a stall or a post.
- Making it cheaper to draw. Each building is many separate pieces so that it can be seen through; far buildings should be one piece each.
- The east and west gates lead nowhere and are shut.

For the owner: what the wards are called, which guilds there are, who holds the castle, what the crypt is for.

## Batch 64 (asked 2026-12-14): the city, redone as a level

The owner: the first city could be a lot better. Brief: Bloodborne and Elden Ring level design, in a Dungeons and Dragons or
Lord of the Rings fantasy dress. The design is in `docs/CITY.md`.

| Question | Decision |
|---|---|
| Height | Five levels on a hill, joined by stairs and a cart road. Buildings can now stand at any height. |
| Hub and loops | The hearth-fountain inside the south gate. Four gates that open only from the far side turn the long way round into a straight climb. |
| Hidden way | The old vault: from behind stacked goods in the canal quarter, under the market, up into the graveyard. |
| Landmarks | The citadel's tall tower, the market's statue, the temple's spire. |
| Look | Pale stone for the citadel, statues, banners, braziers. Houses are still the village's shapes in stone. |

Not done, and what would lift it most:
- Buildings of the city's own (tall narrow houses, arcades, a real temple, towers you climb), in place of village shapes.
- Bridges and walkways that cross over streets. The ground is one layer, so nothing yet passes over anything else.
- Lifts and ladders. Every way up is a stair or a ramp.
- A cue for gates that can be worked, and a second hidden way.
- The side areas off the road.

## Batch 66 (asked 2026-12-14): what things are made of

The owner: it all looks very plain. First of four steps (surfaces, shapes, layout, light).

| Question | Decision |
|---|---|
| How | No pictures. Each surface's look is worked out where it is drawn, from its place in the world (`src/surf.js`). |
| Which | Coursed stone, stained plaster, wood grain, roof tiles with lichen, thatch, trodden earth, mottled grass with flowers, cobbles, dappled leaves, natural rock with moss. |
| Who gets what | By colour: `STUFF` in `src/town.js`. Leaves through `swayLeaf`; the ground and the city's paving mark themselves. |
| Far off | Fades out between 45 and 120 paces, where it would only shimmer. |

Still to do: shapes (buildings, trees, rocks), layout (streets, clutter, the country), light.

## Batch 67 (asked 2026-12-14): shapes

Second of the four steps. Every house, in the village and the city, from `house()` in `src/town.js`; trees from `treeModel` in `src/stations.js`.

| What | How |
|---|---|
| Houses | Boards along the gable edges and a finial; brackets under a jettied storey, or a small roof over the door; a lantern by the door; flower boxes under some windows; ivy up one side; split logs against the other; a dormer in the bigger roofs. Which of these a house has is fixed by where it stands. None of it is in the way. |
| Broadleaf trees | A crown in three storeys of clumps (six low and wide, four closer in, two on top) in place of seven blobs. |
| Firs | Seven skirts whose hems hang in points, long and short by turns. |

Still to do: layout (streets, clutter, the country), light, and rocks.

## Batch 68 (asked 2026-12-14): the village's ground

Third step, first part: the village only, and without moving a building (the tutorial stands on where they are).

| What | How |
|---|---|
| Roads | Worn ground spills past their edges in rounds of different sizes, biggest where ways meet. |
| Cobbles | A ragged round under the well, and before the inn and the store. |
| Growth | Low clumps of leaf (some in flower), drifts of flowers on stalks, small stones. Placed by chance that is the same every time; never on a road, in a field, or against a building. |
| By houses | A chopping block with its axe and split logs, beside some. |

None of it is solid. In `buildTown` in `src/town.js`, under "dressing". Not done: moving or turning buildings, bending the roads, the same for the city and the country, and light.

## Batch 69 (asked 2026-12-14): how bodies move

The owner: animation is the biggest part of how movement and combat feel. First three of seven steps.

| What | How (`src/character.js`) |
|---|---|
| More joints | A second joint in the back (`chest`, under the ribs), a shoulder for each arm (`shL`, `shR`), and feet (`footL`, `footR`). The upper torso and the feet are bound to the new ones; what is worn on the upper body goes with the ribs. |
| The back | Any turn or bow a move asks of the spine is shared between the waist and the ribs. |
| Shoulders | Follow their arm: up as it rises past level, forward or back with a reach. |
| Feet | Level with the ground by default. When the caller gives `st.kpm` (how far the cycle turns per pace), each foot lands ahead, stays where it landed while the body passes over, then swings through; thigh and knee are worked back from where the foot must be. Heel strike, roll, toe-off. |
| Step length | The hero's steps shorten as he slows (`P.kpm` in `src/game.js`). Villagers and enemies now turn their cycle by distance, not time. |
| Springs | Every joint is on its own spring (`SPRING`). Hips and legs answer at once; ribs, arms, hands and head come after and run a little past. |

Still to do: attack chains, a locomotion set (start, stop, pivot, strafe), hit reactions by direction, and the same for enemies' wind-ups. Feet are planted only when moving straight ahead.

## Batch 74 (notes on build 73, 2026-12-16)

The notes are tasks T007 to T016 in `docs/TASKS.md`. What was decided while building (the owner may overrule any of it):

| Question | Decision |
|---|---|
| What "save your position" keeps | Where the hero stands, which floor, and which way he faces, written into the save every time it is written (on close, on Save and quit, every 45 seconds). Not kept while dead: he wakes at home as before. Health is not kept; it is full on load, as it was. |
| The premise and the world | Written down as given, in `NAMING.md` and `docs/WORLD.md`. Nothing added. No text in the game has changed. |
| Size of the city | The same walls as before (244 by 260). Nine districts inside them, the castle in the middle one. Design in `docs/CITY.md`. |
| The hill and the one-way gates of batch 64 | Gone, except the castle's own: its great gate is still shut from inside and the way in is the back stair. A city with a gate in every wall cannot also be a hill with its top against the north wall. |
| Which district is what | Gate district, commons, canal quarter; market, castle, trades; temple ward, upper ward, barracks. Placeholders, like every name. |
| Slums | Outside the east gate, and a few outside the west. Real buildings you can walk into, plus lean-tos, fires and washing. |
| Country outside the gates | West fields, east marsh, north heath. About 130 by 165 each. Roads end at barriers. Beasts are the ones the game has. |
| "Not too mathematical" | Rows are ragged by rule (`jit`), and how ragged depends on the district. The castle and the upper ward are left orderly on purpose. |
| Icons | Each item's picture is its own model, drawn once at start (`src/icons.js`). No pictures are downloaded and none are drawn by hand, so a new item has an icon as soon as it has a model. Skills are shown by the thing most used in them; Health is a heart. |
| Weapons, armour, magic | Not built. Designs drafted for the owner in `docs/GEAR.md` and `docs/MAGIC.md`, each ending in the questions that have to be answered first. |

Not done: see "Not done, and next" in `docs/CITY.md`.
