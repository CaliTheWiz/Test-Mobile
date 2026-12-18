# The whole world, by chunks: a plan

Asked for on build 79: "create a plan for the whole world by chunks", then "let's go all the way, mounts and teleports
sound exactly like what I want". This is the eleven by eleven plan with seas between the nations. Nothing in it is built
that was not built already. It is a proposal for the owner to mark up: where things go, in what order they are made,
and what each piece must have before it counts as done. The picture is `docs/world_plan.png`; the picture and the
tables below both come from one table in `tests/worldmap.py` (`python3 tests/worldmap.py`, and `--tables`).

What is the owner's and what is proposed:

- **Given by the owner** (`docs/WORLD.md`): the world is Salyndra; nine races have magic; humans, elves, orcs, beasts and
  reptilians are the rival nations, and pixies, imps, giants and goblins were treated as lesser; the world is coming out
  of its dark ages; the champion is the hidden threat. The city is nine districts; every way out of it has open country.
  The world is to be as big as this, with mounts and teleports to get about it.
- **Proposed here:** where each race's land lies, what kind of land it is, every chunk's working title, the level bands,
  how mounts, ferries, ships and teleports work, and the order of building. Every title is a plain placeholder that says
  what the place is. No story is written here.

## 0. What the owner has agreed (2026-12-17)

1. **The layout:** yes, for now. Each people on the side drawn, the two straits where drawn.
2. **The working titles:** good as written.
3. **Mounts:** double pace, get down to fight. The first mount is **earned**, not bought.
4. **Magic and teleports:** spellbook oriented. A new spellbook **adds on** to the one you have; you never swap between
   them. Spellbooks are **unlocked by quests**. A teleport is a spell, unlocked by a **level and something done in the
   world**. Waystones are **where you arrive**; one may have to be repaired, or leave to use it be given, before its
   spell works.
5. **Gating:** some places may be reached only by a certain way, or opened by questing.
6. **After the human lands: the elves first.**

Sections 4 and 6 below are rewritten to this. `docs/MAGIC.md` section 7 says what it changes in the magic that is built.

## 0a. Where the building stands (build 88, 2026-12-18)

Built in one overnight run, breadth first; `docs/MORNING.md` lists what to check.

- **Every land chunk** has ground of its kind, general country (trees, rocks, herbs, sites), roads joined to its
  neighbours, beasts fitted to its level, and, where it is a people's, a settlement, a task and usually a lair.
- **Phase 1** (ground by the chunk, waystones, the mount, spellbooks): done.
- **Phases 2 to 7** are done only in the general way above: no chunk has yet had its own pass (the market town, the
  mining town, the hill fort and its dungeon, the elven city as a city, and so on). Section 7's list for calling a chunk
  "done" is not met by any new chunk: each still wants its own task.
- **Travel:** the mount, two ferries, twelve waystones with their spells. Ships are not built.
- **Not begun:** harder metals and woods for the high lands; skills spreading as section 5 says; the sea as a place.

## 1. The grid

- **A chunk is 260 paces square**, the size of the walled city. The hero runs across one in about 50 seconds.
- **Eleven by eleven: 121 chunks**, 2,860 paces a side. 92 are land and 29 are sea.
- **Columns A to K run west to east, rows 1 to 11 north to south.** The city is F6, the middle. The village is F9.
- In the game's own numbers, column F is X -130 to 130 and row 6 is Z -750 to -490; each chunk further is 260 more.
- A chunk is the unit of work: one chunk, one task, one set of pictures, one review. A sea chunk is a small task
  (water, a shore to see, perhaps an islet); a seat or a town is a large one.

![The world by chunks](world_plan.png)

How far it is: side to side on foot is about nine minutes, corner to corner about twelve and a half. On a mount, half
that. By the carrying spells, at once. Section 4 is how those work.

## 2. The lie of the land

The humans hold the middle, from the high heath down to a harbour on the south bay. A strait lies to either side of
them. Across the west strait are the elves; across the east strait, the orcs. The beasts and the reptilians are reached
by land, south-west and south-east. The mountains close the north. Each of the four "lesser" peoples lives at the back
of a stronger neighbour, which is how the owner described their place in the world.

| Side | Whose | Chunks | Kind of land | How you get there |
|---|---|---|---|---|
| Middle | Humans | 19 | Farmland, heath, hills, the walled city, a harbour | The road that is built |
| West | Elves | 12 | Forest that thickens westward, lakes, a harbour | Ferry from the west fields (E6 to C6); ship |
| North-west | Pixies | 4 | Glades and mushroom woods behind the elves' forest | Through the mist woods (B3) only |
| East | Orcs | 12 | Steppe, burnt plain, badlands, canyons | Ferry from the east marsh (G6 to I6); ship |
| North-east | Goblins | 4 | Warrens and scrap towns behind the orcs | Through the burnt plain (I3) |
| North | Giants | 7 | Foothills, a stone stair, peaks, a glacier | Up from the north heath (F5, F4, F3) |
| North | Imps | 3 | Ash fields and fire vents between giants and goblins | From the eyries or from scrap town |
| South-west | Beasts | 11 | Open plains, tall grass, red rock, sea cliffs | By land from the farm country (E8 to D8) |
| South-east | Reptilians | 10 | Swamp, reed lakes, mangrove, jungle, a drowned city | By land from the river bend (G8 to H8) |
| Between | No one | 10 | Moor, broken hills, taiga, tundra, two old borders, southern isles | |
| | Sea | 29 | Two straits, a sound, an inlet, the south bay, the outer seas | Ferry and ship |

The edge of the world is sea on the west, south and east and mountains on the north, with salt waste and fever coast
at the land's two far corners. Every edge can be seen before it is reached, as the rule for the built areas says.

## 3. Every chunk

State: **built**, **part** (some of it stands), or blank. Level is the fighting level a hero should be to manage there.

### Row 1 (far north)
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A1 | Cold sea | Sea | - | Open water; ice |
| B1 | Far glade | Pixies | 50-65 | The pixies' own place; their school |
| C1 | Ring woods | Pixies | 45-60 | Rings of stones and old trees |
| D1 | Taiga | No one's | 45-60 | Great beasts; rare hides |
| E1 | Glacier | Giants | 55-70 | Ice caves; the top tier of ore |
| F1 | Giants' hall | Giants | 55-75 | The giants' seat; their school; the highest place in the world |
| G1 | High peaks | Giants | 55-70 | Climbing ways; a unique |
| H1 | Fire vents | Imps | 50-65 | The imps' own place; their school; the hottest forges |
| I1 | Cinder cones | Imps | 45-60 | Fire-stuff; a unique |
| J1 | Deep warrens | Goblins | 45-60 | Underground: the goblins' own place; their school |
| K1 | Cold sea | Sea | - | Open water |

### Row 2
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A2 | Hidden glades | Pixies | 40-55 | Hard to find the way in; herbs |
| B2 | Mushroom woods | Pixies | 35-50 | First meeting with pixies |
| C2 | Taiga edge | No one's | 35-50 | The way north from the elves |
| D2 | Tundra | No one's | 40-55 | Open, cold, dangerous |
| E2 | Frozen lake | Giants | 45-60 | Ice fishing; a way across only in the cold |
| F2 | Stone stair | Giants | 40-55 | The climb to the hall |
| G2 | Eyries | Giants | 45-60 | Nests on the crags |
| H2 | Ash fields | Imps | 40-55 | First meeting with imps; coal |
| I2 | Scrap town | Goblins | 35-50 | First goblin settlement: trade in odd goods |
| J2 | Warren hills | Goblins | 40-55 | Tunnels joining to the deep warrens |
| K2 | Wreck coast | Goblins | 40-55 | What the sea brings in |

### Row 3
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A3 | Old forest | Elves | 40-55 | The oldest trees; the best bow wood |
| B3 | Mist woods | Elves | 35-50 | Easy to lose the path; the way to the pixies |
| C3 | North shore | Elves | 30-45 | Fishing villages in the trees |
| D3 | North sound | Sea | - | Cold water between the forest and the moor |
| E3 | Moor | No one's | 25-40 | Empty upland; old barrows |
| F3 | Foothills | Giants | 25-40 | The way up from the heath; first giants; tier 5 ore |
| G3 | Broken hills | No one's | 25-40 | Ruins from the dark ages |
| H3 | Cold inlet | Sea | - | A fjord under the hills |
| I3 | Burnt plain | Orcs | 30-45 | Raiders; a unique |
| J3 | Badlands | Orcs | 40-55 | Hard country; tier 6 ore |
| K3 | Salt waste | Orcs | 45-60 | The edge of the world to the east |

### Row 4
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A4 | Deep woods | Elves | 40-55 | Where few outsiders go |
| B4 | Elven city | Elves | 35-50 | The elves' seat; the full elven school; their smiths and bowyers |
| C4 | Elven harbour | Elves | 25-40 | Ships to the human coast |
| D4 | West strait | Sea | - | Open water; an islet |
| E4 | West march | Humans | 15-25 | A border fort and old battlefields of the wars between the races |
| F4 | High heath | Humans | 15-25 | Shepherds, stone circles, wind |
| G4 | East watch | Humans | 15-25 | Watchtowers facing the orcs |
| H4 | East strait | Sea | - | Open water; a wreck |
| I4 | Orc landing | Orcs | 25-40 | A rough port |
| J4 | Orc hold | Orcs | 35-50 | The orcs' seat; their school; the heaviest arms |
| K4 | Canyons | Orcs | 40-55 | A maze of rock; a unique |

### Row 5
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A5 | Lake country | Elves | 35-50 | Fishing of the best kind; islands |
| B5 | Great trees | Elves | 30-45 | Houses in the boughs |
| C5 | Border woods | Elves | 20-30 | First meeting with elves; a trading post |
| D5 | West strait | Sea | - | Open water |
| E5 | Quarry hills | Humans | 10-20 | Stone, a quarry village |
| F5 | North heath | Humans | 10-20 | **part.** Standing stones, iron and coal, bears |
| G5 | Watch hills | Humans | 10-20 | Beacons; wolves |
| H5 | East strait | Sea | - | Open water |
| I5 | Steppe | Orcs | 20-30 | First meeting with orcs |
| J5 | War camps | Orcs | 30-45 | Arenas and trials |
| K5 | Far steppe | Orcs | 35-50 | Herds and riders |

### Row 6 (the middle)
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A6 | Western sea | Sea | - | The edge of the world to the west |
| B6 | River woods | Elves | 30-45 | The river road south |
| C6 | Ferry woods | Elves | 20-30 | The elven side of the crossing |
| D6 | West crossing | Sea | - | A ferry between the fields and the elven woods |
| E6 | West fields | Humans | 5-15 | **part.** Farms, a pond, copper and tin; to grow a market town and a ferry landing |
| F6 | The City | Humans | 1-15 | **built.** Nine districts round the castle |
| G6 | East marsh | Humans | 5-15 | **part.** Slums, pools, tin; to grow a river landing and a ferry |
| H6 | East crossing | Sea | - | A ferry between the marsh and the steppe |
| I6 | Border market | Orcs | 20-30 | Where orcs and humans trade |
| J6 | Burning ground | Orcs | 30-45 | Tar pits; fire |
| K6 | Eastern sea | Sea | - | Open water |

### Row 7
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A7 | Western sea | Sea | - | Open water |
| B7 | Southern eaves | Elves | 25-40 | Where the forest thins |
| C7 | Old border | No one's | 25-35 | No one's land between elves and beasts |
| D7 | West strait | Sea | - | Open water |
| E7 | Mine hills | Humans | 10-20 | A mining town: iron, coal, a smelter |
| F7 | The pass | Humans | 5-10 | **built.** The mountain road and the causeway |
| G7 | Hill fort | Humans | 10-20 | A garrison; the first dungeon under it |
| H7 | East strait | Sea | - | Open water |
| I7 | Dry coast | No one's | 25-35 | No one's land between orcs and reptilians |
| J7 | Southern forts | Orcs | 30-45 | The orcs' guard against the swamp |
| K7 | Eastern sea | Sea | - | Open water |

### Row 8
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A8 | Sea cliffs | Beasts | 40-55 | Nesting cliffs; a unique |
| B8 | Tall grass | Beasts | 30-45 | Hunting grounds |
| C8 | Herd plains | Beasts | 25-40 | Great herds |
| D8 | Border plains | Beasts | 20-30 | First meeting with the beasts: the land bridge to the west |
| E8 | Farm country | Humans | 5-15 | Fields, mills, a second village; farming grows up here |
| F8 | Valley and forest | Humans | 1-10 | **built.** The road from the village |
| G8 | River bend | Humans | 5-15 | A ferry, fishing, willow |
| H8 | Deep swamp | Reptilians | 20-30 | First meeting with the reptilians: the causeways east |
| I8 | Reed lakes | Reptilians | 25-40 | Venom and reeds |
| J8 | Jungle | Reptilians | 35-50 | Ruins under the trees; tier 5 wood |
| K8 | Eastern sea | Sea | - | Open water |

### Row 9
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A9 | Great den | Beasts | 35-50 | The beasts' seat; their school |
| B9 | Hunting grounds | Beasts | 30-45 | Trials of the hunt |
| C9 | Stone runs | Beasts | 25-40 | Rock and scrub |
| D9 | Watering place | Beasts | 20-30 | Where every herd comes |
| E9 | Fishing coast | Humans | 5-15 | A harbour hamlet; sea fishing |
| F9 | The Village | Humans | 1-5 | **built.** Where the game begins |
| G9 | River mouth | Humans | 10-20 | Salt, shellfish, a lighthouse |
| H9 | Mangroves | Reptilians | 25-40 | Waterways walked on roots and planks |
| I9 | Sunken city | Reptilians | 35-50 | The reptilians' seat, half under water; their school |
| J9 | Deep jungle | Reptilians | 40-55 | The far ruins; a unique |
| K9 | Fever coast | Reptilians | 45-60 | The edge of the world to the south-east |

### Row 10
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A10 | Far plains | Beasts | 40-55 | Empty and wide |
| B10 | Red rocks | Beasts | 35-50 | Caves with old paintings |
| C10 | South shore | Beasts | 30-45 | Beaches; turtles |
| D10 | South bay | Sea | - | Sheltered water |
| E10 | South bay | Sea | - | Fishing boats |
| F10 | Harbour | Humans | 10-20 | Ships to every coast: the end of the south road |
| G10 | South bay | Sea | - | Open water |
| H10 | Drowned coast | Reptilians | 30-45 | Half land, half sea |
| I10 | Temple isles | Reptilians | 40-55 | Islands joined at low water |
| J10 | Coral shallows | Reptilians | 40-55 | Diving; pearls |
| K10 | Southern sea | Sea | - | Open water |

### Row 11 (far south)
| Chunk | Working title | Whose | Level | What it is for |
|---|---|---|---|---|
| A11 | Southern sea | Sea | - | Open water |
| B11 | Southern sea | Sea | - | Open water |
| C11 | Southern sea | Sea | - | Open water |
| D11 | Southern sea | Sea | - | Open water |
| E11 | Southern isles | No one's | 30-45 | Small islands by boat |
| F11 | Lone island | No one's | ? | Kept free: the owner's to use |
| G11 | Southern isles | No one's | 30-45 | Small islands by boat |
| H11 | Southern sea | Sea | - | Open water |
| I11 | Southern sea | Sea | - | Open water |
| J11 | Southern sea | Sea | - | Open water |
| K11 | Southern sea | Sea | - | Open water |

### Not placed: the owner's
Where the champion is, and where the source can be come near, are not on the map. Three places are kept free of
anything that would have to be torn down: under the castle in F6, the summit in F1, and the lone island, F11.

## 4. Getting about: mounts, ferries, ships and teleports

Proposed, since the owner asked for mounts and teleports. Numbers are first guesses for the phone to correct.

**Mounts**
- A mount doubles the pace on open ground (running is 5.4 paces a second; mounted about 11).
- The first mount is earned, not bought: a task set at the city's stables (the gate district already has two), given
  once the road from the village has been walked. What the task is, is the owner's to say.
- Tap the mount's button to call it and ride; tap again to get down. You get down by yourself when you enter a
  building, a gate, a stair, a bridge too narrow, or a fight. You do not fight from the saddle (not at first).
- It waits where you left it and comes when called. It cannot be lost or killed.
- Later: each nation has a mount of its own, better on its own ground (forest, steppe, swamp, snow). What they are
  is the owner's to say. Mounts are things to earn, like uniques.

**Ferries and ships**
- A ferry crosses each strait where it is narrowest: west fields to ferry woods, east marsh to the border market.
  Pay a small fare, stand on the deck, arrive. The mount comes too.
- Ships sail from the harbour on the south bay (F10) to the elven harbour, the orc landing, the south shore, the
  drowned coast and the southern isles, once you have been to the far end by another way or paid a pilot.
- Sea chunks are not walked. They are crossed on a deck, seen from every shore, and a few hold an islet to land on.

**Teleports** (as the owner set them)
- **A waystone is a place you arrive at.** One stands in every settlement and seat (about twenty-five in all).
- **A teleport is a spell.** Each waystone has its spell, in the spellbook of the people whose land it is in.
- **A teleport spell is unlocked by a Magic level and by something done in the world**: reaching the stone, and then
  whatever that stone asks. Some only need touching. Some are broken and must be repaired (a making task: stone, metal,
  a part to find). Some need leave from whoever keeps them (a quest, or standing with that people).
- A teleport does not work in a fight, and takes a few ticks to cast.
- The two that exist now (to the village and to the city) are given free. Under this rule the village's is known from
  the start and the city's is unlocked by reaching the city's stone.

**What this does to the size.** With a mount the middle is two or three minutes from any human border. With the
ferries, the first chunk of the elves or the orcs is about four minutes from the city. After the first visit, every
seat is a spell away. So the world is as long to cross as the owner wants it the first time, and never again.

## 5. How the systems spread over it

- **Tiers.** Tiers 1 to 4 (built) are found in the human lands. Tier 5 at the first step outside them (foothills F3,
  jungle J8), tier 6 deeper (badlands J3), tier 7 at the far edge (glacier E1). Each race's smiths make one kind of
  thing better than anyone else's.
- **Schools.** Each race's school is taught in that race's seat, with its first spell or two at the border chunk where
  you first meet them. Nine teachers in nine places; the two lecterns in the city today would move out to theirs.
- **Uniques.** One great beast or foe a chunk in the outer lands: about sixty, against the three there are now.
- **Skills.** Each has a home: farming in E8, mining in E7, quarrying in E5, fishing in A5 and E9, woodcutting in A3,
  alchemy in A2.
- **Level bands** rise with distance from the road: 1 to 20 in the human lands, 20 to 30 where each other nation
  begins, 30 to 50 in the seats, 50 and over in the far north.

## 6. The order of building

Each phase leaves a whole game: nothing is half-walkable, and every phase ends at something that can be seen.

| Phase | Chunks | What the player gains |
|---|---|---|
| 0 (done) | F9, F8, F7, F6; part of E6, G6, F5 | The road, the city, a taste of each side |
| 1 | The ground cut into chunks (section 8); waystones and teleport spells by level and deed; the first mount, earned; spellbooks that add on (see `docs/MAGIC.md`) | The means to get about, before there is far to go |
| 2 | Finish E6, G6, F5 | Full chunks out of every gate; a market town; two ferry landings |
| 3 | E7, G7, E8, G8 | The human heartland: a mining town, a fort and its dungeon, farms, the river |
| 4 | E5, G5, E4, F4, G4, E9, G9, F10 | The rest of the human lands: heath, marches, coast, the harbour |
| 5 | The west strait and its ferry; C6, C5 | First meeting with the elves; the elven spellbook's first quest |
| 6 | The elven lands (10 more chunks) | The elven seat; the pixies' door (elves first, as the owner chose) |
| 7 | The east strait and its ferry; I6, I5; D8, D9, H8, H9, F3 | First meeting with orcs, beasts, reptilians and giants |
| 8 | The orc lands (10 more chunks) | The orc seat; the goblins' door |
| 9 | The beasts' lands (9 more), the reptilians' (8 more) | Two seats |
| 10 | The north: giants, imps, goblins, pixies, the empty wilds | The far end of the world |
| 11 | Ships, the bay, the isles, the outer seas | The whole coast |
| 12 | The owner's | The champion |

How long: phases 1 to 4 are the human lands, 19 chunks, fifteen of them new. At one or two chunks a build that is about
ten to fifteen builds. The whole map is 92 land chunks: it is a long piece of work, which is why the order matters and
why mounts and waystones come first.

## 7. What a chunk must have to be called done

Taken from the owner's notes on the city and its country, so that every chunk is held to them:

1. It can be walked or ridden into from every built neighbour, and its ways out to unbuilt neighbours end at something seen.
2. It holds up from all four directions and from above: no blank backs, no gaps, nothing floating.
3. Nothing sits on grid lines unless the place is meant to be orderly.
4. One landmark that can be seen from the road and tells you where you are.
5. A road or path through it, things to gather, beasts or foes of its level band, and at least one reason to come back.
6. A waystone if anyone lives there.
7. It costs no more to draw than the city does (`python3 tests/drawcount.py`), and `npm test` can walk into it.
8. Before and after pictures, and a review by someone who did not build it.

## 8. What has to change in the code first

- **The ground is one piece of mesh for the whole world** (`src/ground.js`). It was widened twice for the city. It
  must become one piece per chunk, made and dropped like the things standing on it. This is the first job of phase 1:
  nothing past the human lands can be built until it is done.
- **One table for the world.** Today there are three kinds of area (`WILDS`, the city, `OUTS`). A single `WORLD`
  table, one line a chunk (where, what kind of land, its ways out, its dens, rocks, landmark and waystone), with one
  builder for open country (`src/outskirts.js` made general) and special builders only for seats and towns.
- **Height.** `src/land.js` shapes the hills by hand round the road. Each chunk needs its own height rule that meets
  its neighbours' along the shared edge. Sea is a height too.
- **Path finding** is bounded to the land near the road; a mount at twice the pace needs it to reach a chunk ahead.
- **A map of the world** on the screen, with the waystones on it: the small map shows only what is near.
- **Saves.** `MAP_VER` already guards a saved spot when a place is rebuilt; waystones touched and the mount owned are
  new things to keep, added without disturbing old saves.

## 9. Still open

- What the task for the first mount is, and what each nation's own mount is.
- Which waystones are broken, which are kept, and by whom.
- Which places are gated, and by what (a way, or a quest).
- The quest that opens each spellbook.
