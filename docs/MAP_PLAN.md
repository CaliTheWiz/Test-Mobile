# The map: a plan (T063)

Written 18 December, build 94, after the owner's note that the wide world is "really flat and basic". The owner agreed it the same day (section 8).
Built so far: M1 and M2 in build 95 (T065, T066). Next: M3, the ground.

## 1. What the owner asked for

- A different kind of country for each people's city, each unlike the others and fitting the lie of its land.
- Kinds of country that run into each other, not one stopping where the next starts.
- Ground everywhere with varying shades, textures and shading, to give the world depth.
- Hills, mountains and forests.
- Weather off for now, to spare the phone (done in build 94, T064).
- Keep the whole world; polish outward from the start.

## 2. Why it looks flat and basic today

Measured from the code as it stands, not guessed:

- **Height.** Each chunk has one height and one amount of roll (`src/atlas.js`). The highest chunk lies at 14 paces and
  rolls by 5; most of the world lies between 0 and 4 and rolls by less than 1. A chunk is 260 paces across. The
  "mountains" are a rise of one pace in fourteen. One formula (`roll` in `src/land.js`) shapes every chunk alike.
- **Borders.** Height and ground colour do blend across a border, but only in the outer part of each chunk, along
  straight lines on the grid. Trees, stones, growth and beasts come from the chunk's own table and stop dead at the line.
- **Ground.** One colour per kind of country, with one slow patch pattern. No darkening in hollows, no change with
  slope except bare rock where it is steep, nothing under trees, nothing near water.
- **Forests.** A chunk's trees are a count scattered in clumps. The old forest by the road has several times as many
  trees on the same ground, with brush at its edges, a river, banks and reeds.
- **Sameness.** Every chunk is the same recipe with different numbers, so nothing is a place.

## 3. The plan, in the order it would be built

Each part is a task of its own with before and after pictures from fixed spots, and each must hold the phone's frame
rate. The old road, the village and the city keep their shape: the new land joins them, it does not replace them.

### M1. The shape of the land

Replace "one height and one roll per chunk" with one shape for the whole world, made of layers:

1. **Where land and sea are**: from the plan's own table, as now, with coasts that wander instead of following the grid.
2. **Ranges**: long ridges drawn across the map as lines, not per chunk. A great range across the north (the giants'
   land), a lower ring of hills round the human lands, broken tablelands in the east, low wooded ridges in the west.
3. **Hills**: broad swells, different in size and steepness for each kind of country.
4. **Small shape**: hollows, knolls, banks, so no ground is a plane.

Each kind of country sets how much of each layer it gets, and those amounts blend (M2), so a plain rises into
foothills and then mountains without a step. Mountains reach 40 to 60 paces, three or four times today's.

Roads cut passes and level their own bed, as the old road does. Slopes too steep to walk are bare rock and bar the
way, so a range is a real barrier with a pass through it. That is the "gate some places by forcing a way" the owner
agreed to in the world plan.

### M2. Country that runs into its neighbours

- Which country a spot belongs to is no longer its chunk. Each spot has a share of the two to four kinds around it,
  taken along borders that wander by up to 60 paces and blend over 60 to 100 paces.
- Everything reads those shares: the land's shape, the ground's colour, and each tree, stone and plant (one near a
  border may come from either side's table, by its share). Density thins and thickens across a border.
- Some borders get a strip of their own: forest thinning to scrub before heath, reeds before swamp, scree before snow.
- Levels, beasts and quests stay by chunk, as now: only the look blends.

### M3. The ground itself

All by colour worked out for each point of the ground, and by the ground's own pattern in the shader that is already
there. No pictures to download, nothing new for the phone to hold.

- **Shade at three sizes**: broad patches (tens of paces), mottling (a few paces), fine speckle.
- **Shape shows**: darker in hollows and at the foot of slopes, paler on crests, bare earth then rock as it steepens.
- **Cause shows**: darker and richer near water, leaf litter and bare earth under woods, worn ground on paths and round
  settlements, pale dry patches in the open, snow lying by height.
- **Each country its own palette** of three or four ground colours, not one.
- **Shading baked in**: a soft shadow under each wood and at the foot of each cliff, so depth shows even at noon.

### M4. Forests, and what grows

- A wood is a mass with an edge, not a scatter: thick middle, clearings, thickets at the edge, single trees beyond.
- Three layers: tall trees, low growth, the forest floor (fern, fallen trunks, stumps, mushrooms).
- Far trees are joined into one drawn piece per stretch (as the old road's far woods are), so thick woods cost little.
- Each country has its own two or three kinds of tree and its own low growth.

### M5. Water

- Rivers that rise in the ranges and run to the sea, crossing several chunks, with fords and bridges where roads meet
  them, banks, reeds and stones as on the old road's river.
- Lakes and tarns in the hills; pools in the swamp; falls where a river leaves high ground.

### M6. A land for each people

The table below uses the countries the world plan already gives each people. The descriptions are of landscape only.
Names and story are the owner's.

| People (seat) | Country today | Shape of the land | Ground and growth | What marks it out from afar |
|---|---|---|---|---|
| Human (city F6, coast F10) | fields, heath, hills, coast | gentle swells, a ring of hills, a low coast | green pasture, hedged fields, oak and maple | fields in strips, the city on its rise |
| Elf (B4) | elfwood, forest | deep wooded valleys between low ridges, streams in each | dark moss greens, very tall trees, fern floor | trees twice the height of any other |
| Orc (J4) | steppe, badland, burnt | wide high plain cut by dry gullies, flat-topped rocks | pale gold grass, red and ochre earth, thorn | tablelands standing out of the plain |
| Beast folk (A9) | plains, redrock | open rolling plain with rock outcrops | tawny long grass, red rock, lone broad trees | single great trees and red rocks |
| Reptile folk (I9) | swamp, jungle, isles | flat and low, half water, raised banks | dark greens and brown water, mangrove, vines | still water everywhere, mist-free but dim under trees |
| Giant (F1) | snow, mountain | the great range: peaks, a high pass, a glacier valley | grey rock, snow, dark pine low down | the highest ground in the world |
| Pixie (B1) | glade | small round hills and hollows, many small lakes | bright meadow, flowers in drifts, birch | flower meadows and rings of stones or mushrooms |
| Imp (H1) | ash | a broken black cone with old flows running from it | black and grey ash, red-lit cracks, dead trunks | the cone, and a glow at night |
| Goblin (J1) | warren | a maze of small steep hills and sunk lanes | grey-green scrub, pale limestone, burrow mouths | pitted hills full of holes |

### M7. What it may cost the phone

- Weather is off (T064). The day still turns.
- Each chunk keeps a ceiling on what it draws; thick woods are paid for by joining far trees into single pieces.
- All making stays in small steps a frame (T062), and things still appear only as the hero nears them.
- Taller land hides more of what is behind it, which helps.
- Checked each step with `tests/drawcount.py` and `tests/roadrun.py`; the phone has the last word.

## 4. Recommended extras, to give the map some spice

Cheap to draw, and each gives a reason to walk somewhere:

1. **One landmark a chunk, seen from far off**: a lone great tree, a ring of stones, a ruined tower, a waterfall, a
   strange rock. Something to steer by and walk to.
2. **Gateways between lands**: a pass, a gorge, a long bridge, a causeway. Crossing a border becomes arriving somewhere.
3. **Cliffs and ledges** with a path that winds up them, and a view from the top.
4. **Roads that follow the land**: round hills, along rivers, up valleys, never straight across.
5. **Ore that shows in the rock**: seams in cliff faces and quarries, so mining ground can be read from the land.
6. **Cave mouths and ruins** as doors left shut for now, to become dungeons later.
7. **Small life**: birds that rise as you pass, butterflies in meadows, fireflies at dusk, fish rings on water.
8. **Light by country**: a faint tint of the air in each land (green gloom under the elf woods, red haze over ash).
9. **Short cuts to earn**: a rope bridge, a cleared rockfall, a ferry, opened by a task.
10. **The world map shaded** by height and country, so the map itself shows ranges, rivers and woods.

## 5. Order of work

1. M1 and M2 together, for the whole world at once (they are one formula), judged first on the ring of chunks round
   the village and the old road, since that is what a new player sees.
2. M3 the ground.
3. M4 forests, starting with the chunks beside the old road.
4. M5 water.
5. M6 the peoples' lands one at a time, nearest the start first, each with its landmark and gateway.
6. Extras from section 4 as each land is done.

After steps 1 and 2 the owner plays it on the phone before anything else is built on top.

## 6. What this changes that the owner should know

- Every settlement, road, quay and waystone in the wide world is placed by formula on the land. When the land changes
  they place themselves again, and some will move. The village, the old road and the city do not move.
- Saves are not touched: a save holds where the hero is, and the hero stands on whatever ground is there.
- Places where the hero could be standing inside new steep ground need a rule (move to the nearest road).
- Chunk levels, beasts and quests are unchanged.

## 7. What cannot be judged here

Frame rate, how the shading reads on a small bright screen, and whether hills make tapping to walk awkward when the
camera is behind one.

## 8. Questions for the owner (answered 18 December: 1 yes, 2 yes, 3 yes, 4 seasons stay on and weather stays off until wanted, 5 fine as written)

1. **Mountains as barriers**: may steep ground bar the way, with passes and roads the only way through? (Recommended.)
2. **How high**: 40 to 60 paces for the great range, with the camera as it is?
3. **Moving the generated settlements** when the land changes: acceptable?
4. **Seasons**: they still recolour the land through the year. Keep, or off with the weather?
5. **The table in M6**: is each people's country right as described, or should any be changed?
