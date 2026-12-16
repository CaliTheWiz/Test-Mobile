# The city: level design

Written from the owner's brief of 2026-12-14: the level design of Bloodborne and Elden Ring (one hub, loops, shortcuts,
height, landmarks instead of a map) in a high-fantasy dress. Built in `src/city.js` on the ground laid out in `src/land.js`.
Every name here is a plain placeholder. No quests, trade, talk or enemies yet, so the encounter notes are for later.

## 1. Overview and hook

A walled city climbing a hill in four steps, with one quarter sunk below the gate. Pale stone, slate caps, plaster and
timber; banners, statues of robed figures, braziers and lanterns. The mood is age and grandeur, not dread. The landmark is
the citadel's one tall tower with its banner, at the top of everything and in view from every level.

## 2. How it connects

```
                         [ CITADEL  22 ]  keep, armoury, guardhouse, stable, store
                           ^        ^
        back stair (open)  |        |  great gate  << opens from inside only >>
                           |        |
   [ UPPER WARDS 14 ] ---- [ TEMPLE WARD  14 ] ---- barracks, drill yard ---- [ GRAVEYARD ]
     gardens, halls          temple + crypt                                        ^   ^
                                  ^                                    east stair   |   |  the old vault
              middle stair  << opens from above only >>                   (open)    |   |  (hidden; a cut
                                  |                                                 |   |   that runs under
   houses ------------------ [ MARKET TERRACE  7 ] ------------------ trades -------+   |   the market)
     ^                        square, statue, stalls,                    ^              |
     |                        shops, guild halls, great inn              |              |
     | cart road (open)           ^                  ^                   | stair (open) |
     |          great stair << from above >>   side stair << from above >>              |
     |                            |                  |                   |              |
   [ LOWER TOWN  0 ] ======= HUB: hearth-fountain ===+===== stair down ==+== [ CANAL QUARTER  -5 ]
     stables, inn, houses         |                                          quays, hovels, footbridge
                              SOUTH GATE  <- drawbridge <- causeway <- the pass
```

Four gates are down when you arrive and go up for good once worked from the far side: the great stair, the side stair,
the middle stair and the citadel's great gate. With all four up, the way from the hub to the citadel is one straight climb.

## 3. Walkthrough

- **Arrival and the first shut gate.** In at the south gate. The hearth-fountain is straight ahead, and beyond it the great
  stair to the market, with its gate down. You can see the market and the citadel above it and cannot get there this way.
- **The climb.** Two ways up: the cart road along the west wall, or down into the canal quarter and up its far stair.
  Either brings you out at an end of the market. The side stair's gate is the first small shortcut back down.
- **The underbelly.** The canal quarter lies below the lower town. At its north-east corner, behind stacked goods, is the
  mouth of the old vault: a roofed cut that climbs under the market and comes up in the graveyard. It is the hidden way
  to the temple ward, and it meets the market's east edge half way.
- **The loop closes.** From the market the middle stair is shut from above, so the way on is the east stair to the temple
  ward. The citadel's great gate is shut from inside, so the way in is round the west side and up the back stair. From
  inside, the great gate, then the middle stair, then the great stair open one after another, back down to the hub.

## 4. Finding your way without a map

- **From the hub:** the great stair and its gate ahead, the market's statue above it, the tall tower above that.
- **From the market:** the statue marks the middle; the temple's spire is up and to the west; the tall tower is north.
- **From the citadel:** the whole city is below in steps, with the canal's water to the south-east and the south gate beyond.

## 5. Set pieces for later

- The foot of the great stair: a wide stair between two statues, watched from the market's edge above.
- The canal footbridge: the only crossing, one person wide.
- The old vault: a long narrow climb with no way to turn aside until the market junction.
- The citadel's back stair: narrow, against the wall, ending on a small landing.

## 6. How it is put together

- **Ground:** squares two paces across, each at a set height (`TERRACES`, `RAMPS` in `src/land.js`). Wherever two squares
  differ, a wall face is drawn between them, and if the step is more than about half a pace it also stops you.
- **Buildings:** the village's builder, standing each building at its terrace's height (`y0`). All open.
- **Gates:** `portcullis(id, x, z, width, from)`; state is kept in the save as `gate_<id>`.
- **Far buildings:** past 70 paces a city building is swapped for a one-piece copy of its outside.
- **Light cue:** nothing yet marks a workable gate; a lantern colour for "this can be worked" is the next thing to add.

## 7. Added in build 71

- **Parapets:** every edge where one level ends above another has a stone parapet on its upper side (beside each gate at
  the head of a stair, along each terrace, round the canal quarter). Stairs and ramps are left open.
- **Houses along the walls:** the inside of the outer wall and of the citadel's wall is lined with houses wherever there is
  room (`line` in `src/city.js`): never across a street, a stair or its ends, a tree or anything already there.
