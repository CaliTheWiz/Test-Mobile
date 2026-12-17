# The city: how it is laid out

Rebuilt in build 74 from the owner's notes on build 73: the castle was good as a castle, but the whole city was packed
into it. Now it is a sprawling city with the castle in the middle: nine districts in three rows of three, each given
over to one part of city life, joined to each other at different places; a gate in each of the four walls; slums outside;
and open country outside every gate. Built in `src/city.js` on the ground laid out in `src/land.js`; the country outside
is `src/outskirts.js`. Every name here is a plain placeholder. No quests, trade or talk yet.

(The design before this one, a hill of terraces with one-way gates, was built in build 64 and is in the history of this file.)

## 1. The nine districts

North is up. You come in at the bottom middle.

```
                                   NORTH GATE  -> heath
        +---------------------+----------------------+----------------------+
        | 7 TEMPLE WARD       | 8 UPPER WARD         | 9 BARRACKS           |
        | temple on a platform| halls in even rows,  | blocks, drill yard,  |
        | graves, yews,       | walled gardens       | butts, army stable   |
        | almshouses          | (orderly on purpose) |                      |
        +---------------------+----------------------+----------------------+
 WEST   | 4 MARKET            | 5 THE CASTLE         | 6 TRADES             |  EAST
 GATE   | square of stalls,   | on a mound of rock,  | smithies, works,     |  GATE
 fields | statue, shops,      | walled; houses crowd | warehouses, yards    |  slums, marsh
 <-     | guild halls, inn    | against its foot     |                      |  ->
        +---------------------+----------------------+----------------------+
        | 2 COMMONS           | 1 GATE DISTRICT      | 3 CANAL QUARTER      |
        | crooked rows of     | hearth-fountain,     | sunk five below the  |
        | cottages, paddock,  | gate inn, stables,   | rest: hovels, quays, |
        | well, trees         | carters, townhouses  | boats, a footbridge  |
        +---------------------+----------------------+----------------------+
                                   SOUTH GATE  <- drawbridge <- causeway <- the pass
```

The lines between districts are not exact: the columns are 76, 92 and 76 wide and the rows 84, 92 and 84 deep, the west
gate is at Z -618 and the east at Z -610, and the streets that divide the rows on the west side are not the ones that do
on the east.

## 2. How they join

- **The avenue** runs from the south gate past the fountain to the foot of the castle's great stair, and from the
  castle's back to the north gate. **The ring** is a street all the way round the castle; every district touches it or
  one of the two cross streets (Z -570 and Z -668/-672).
- **The west road** and **the east road** run from the ring to their gates, through the market and the trades.
- **Lanes** behind them tie the corners in: one from the temple ward down through the market to the commons (X -62),
  one from the barracks down through the trades (X 86), a back lane through the commons and the gate district (Z -552).
- **The canal quarter** is reached down a ramp from the gate district and up a stair to the trades.
- **The castle** is not entered by its great gate, which is shut from inside. The way in is round the west side of the
  mound and up the back stair; from inside, the great gate opens for good (saved as `gate_citadel`, as before).

`npm test` checks that every district, the castle and the country outside each gate can be walked to from the south gate.

## 3. Outside the walls

- **Slums.** Outside the east gate the poor have built against the wall on both sides of the road: hovels, a ragged
  second row, lean-tos, fires, washing lines. A smaller huddle stands outside the west gate.
- **West: fields.** Strips of wheat and cabbage behind rail fences, a pond, rough pasture, clumps of oak. Foxes, boar.
- **East: marsh.** Beyond the hovels the ground is wet: pools with reeds, willows. Wolves, boar.
- **North: heath.** Open and stony: firs, heather, boulders, a ring of standing stones. Bears, wolves.
- Each has a road that wanders from its gate to the far side and stops at a barrier, where more country will join; and
  an edge that can be seen all the way round (brush and trunks, or rock).

## 4. Order and disorder

Asked for: fill the spaces, do not place things on exact grid lines; lopsided in some parts and not in others.

- **Orderly:** the castle, and the upper ward (even rows of halls, gardens with trees in lines).
- **Loose:** everywhere else. Rows are put up by `line` / `row` in `src/city.js` with `jit`: each house stands a little
  further back or forward than the last, the gaps differ, the kinds are mixed, and now and then a plot is left empty with
  a tree, a cart or a stack of goods in it. The commons, the canal quarter, the trades and the slums are the loosest.
- Clutter (`scatter`) is dropped wherever there is room, never across a street or a door.

## 5. How it is put together

- **Ground:** squares two paces across, each at a set height (`TERRACES`, `RAMPS`, `MOUND` in `src/land.js`). Level with
  the gates everywhere but the castle's mound (8), the temple's platform (3) and the canal quarter (-5).
- **Buildings:** the village's builder. All open. 269 inside and against the walls (165 before), 310 with the village.
  A row never crosses a street, a stair, a tree or another building (`paved`, `hit`).
- **Far buildings:** past 70 paces a city building is one piece, as before.
- **Gates:** `gatehouse(x, z, y, h, dn, M, ew)`; `ew` turns it for the west and east walls.
- **Country outside:** `OUTS` in `src/outskirts.js`, loaded by the chunk grid like the wilds. The hills were moved back
  to make room (`sideStart`, `ridgeY` in `src/land.js`) and the ground mesh made finer there (`src/ground.js`).

## 6. Not done, and next

- The castle's court is roomy and rather bare; the keep, armoury, guardhouse, stable and store borrow village interiors.
- Buildings are still the village's shapes. Tall narrow town houses, arcades and a real temple would lift it most.
- No moat on the west, east and north sides; the three new gates have no drawbridge.
- People walk the streets but none stands at a stall or a post; nobody lives in the slums yet.
- Where the three roads end there is only a barrier. What lies beyond is the owner's to decide.
- The old vault (the hidden way of build 64) is gone with the hill it ran under. A hidden way can come back.
