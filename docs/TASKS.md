# Tasks

One entry per thing to fix or build. Rules are in `CLAUDE.md`. Number tasks in order and never reuse a number.

**How to write one**

```
### T000 Short name
- Where: a place a person or a test can go to (screen, tab, or world X Z)
- Problem: what is wrong, in the owner's words where possible
- Check: one thing that is either true or not
- Pictures: tests/shots/T000_before.png, T000_after.png (or "phone only")
- Status: open | in review | waiting on the phone | done (build N)
```

## Waiting on the phone

These pass here but only the owner's phone can confirm them.

### T001 Taps on the tabs, bag and hold menu
- Where: right side of the screen, any tab; any item in the bag
- Problem: buttons in the interface did nothing on the phone (reported on builds 71 and 72)
- Check: on the phone, with "build 73" or later showing bottom left, tapping each tab opens it and tapping bread eats it
- Pictures: phone only. `npm test` covers this with clicks switched off.
- Status: waiting on the phone (build 73)

### T002 Interface size
- Where: map, orbs, tabs, bag panel, hold menu
- Problem: too large (reported on builds 71 and 72)
- Check: on the phone the owner is happy with one of the sizes under Menu, Interface size; if not, a note saying which part and by how much
- Pictures: phone only
- Status: waiting on the phone (build 73)

### T003 Tap marker
- Where: anywhere in the world, on a tap
- Problem: the X was a weird shape (build 71)
- Check: on the phone a small plain X shows, yellow for a walk and red for an action
- Pictures: phone only (it fades too fast for the test machine)
- Status: waiting on the phone (build 72)

### T004 Frame rate in the city
- Where: the city, looking along a wall lined with houses; from the keep
- Problem: build 71 added many houses and parapets; never measured on a phone
- Check: the owner reports the city is no slower than the village (Menu, settings, show FPS)
- Pictures: phone only
- Status: waiting on the phone (build 71)

## Open

### T005 Enemies attack by the tick
- Where: any hostile beast (fox, wolf, boar, bear) and the foe in the old courtyard
- Problem: the hero fights by the tick, but enemies still use their old wind-up attacks, which can no longer be dodged
- Check: a wolf in reach of the hero deals its hits at a fixed number of ticks apart, with no wind-up pose held
- Pictures: none needed; add a check to `tests/touch_test.py`
- Status: open

### T006 Few houses on the citadel's front wall
- Where: inside the citadel, south wall, about X 0 Z -706
- Problem: the street and towers left room for only a few houses there
- Check: the owner decides: leave it, or move the street to make room
- Pictures: `npm run shot -- T006_before 30 -712 3.14 0.8 1.6`
- Status: open (needs a decision)

## Done

- Build 70: point and click (tap to walk, tap to act, hold for options), tick fights.
- Build 71: screen laid out like OSRS mobile; small numbers; livestock fight back; city walls lined with houses; parapets beside the gates; side tracks follow the slope.
