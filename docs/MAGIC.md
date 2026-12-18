# Magic: a design for the owner to agree (T016)

Sections 1 to 4 are the design as drafted; section 5 says what was built in build 77. It answers the note on build 73: our own magic, put together like old-school RuneScape's but
feeling like Elden Ring's; a few schools, each from one of the races that possess magic, which the human adventurer can
learn. What the owner has said about magic and the races is in `docs/WORLD.md`. Everything below that goes beyond it is
a proposal and is marked so; every name is a literal placeholder.

## 1. What is borrowed from where

| From old-school RuneScape | From Elden Ring |
|---|---|
| A spell book on its own tab; a spell is a button you tap, then a target | Spells are found and taught one by one, out in the world |
| Each spell asks a Magic level | Each school needs its own thing in the hand to cast with |
| One book is open at a time; changing book means going somewhere | Only a few spells are kept ready at once, chosen where you rest |
| Combat spells, and useful ones (carrying you home, making, mending) | A spell can be held to grow stronger; casting can be broken by a blow |
| Autocast: pick one spell and the hero keeps casting it on the tick | A weapon can carry a school's touch |

## 2. How it would work

- **The source.** All magic draws on the life force of the world. In play that is the mana orb, already on the screen.
  (Given: magic stems from the planet's life force.)
- **Schools.** One for each race that possesses magic; nine in the end, two or three to begin with. A human can learn
  any of them but is at home in none: the first school costs nothing extra, and each one after it is learned from that
  race, in that race's place. *(Proposal.)*
- **Learning a spell.** Not from a level alone. A spell is taught by a person, read from something found, or given for
  a deed; the Magic level only says whether you can yet cast what you know.
- **Kept ready.** A few spells are kept ready at once (four to begin with, more with level). They are chosen at a bed.
  The Spells tab shows the ones kept ready as buttons, and under them everything known.
- **Casting.** Tap a spell, then a foe: the hero walks into reach and casts on the tick, as he does with a staff now.
  Tap and hold a spell to make it the one he keeps casting. Each cast takes mana. Bigger spells take more ticks; a blow
  during those ticks can break the cast. *(Proposal: this is the Elden Ring feel inside tick combat.)*
- **In the hand.** A staff or a focus of the school. A staff of one school casts another's at a cost.
- **Balance.** Since balance is what the world is about: mana comes back slowly on its own, quickly in wild places, and
  hardly at all where the land has been spoiled. *(Proposal. It would make where you fight matter.)*

## 3. The schools

The races are the owner's: humans, elves, pixies, imps, orcs, reptilians, beasts, giants, goblins. What each race's
magic is like has not been given. The table below is only a way to make nine schools play differently from each other;
which race has which, and what each is called, are the owner's to change.

| School of | Plays as (proposal) | Kinds of spell |
|---|---|---|
| Humans | The plain, balanced school; the one you start with | A bolt, a ward, a mend, a way home |
| Elves | Reach and patience | Long casts that hit hard from far off; growth, healing over time |
| Pixies | Tricks | Slows, sleeps, glamours that turn a foe aside; very cheap, very weak alone |
| Imps | Fire and spite | Burning that keeps hurting; curses that weaken |
| Orcs | Strength lent to the body | No bolts: spells that make the next blows land harder, or shrug off a hit |
| Reptilians | Cold blood | Venom, shedding harm, patience rewarded: stronger the longer the fight |
| Beasts | The wild | Calling a beast to fight beside you; senses, speed |
| Giants | Weight | Slow, huge, hits everything near; shakes the ground |
| Goblins | Making do | Spells cast through things: traps, thrown charms, mending and breaking gear |

Each school has about eight spells across Magic levels 1 to 60: four that fight, two that help in a fight, two that
help outside one. Every school has one spell no other has anything like.

The five rival nations (humans, elves, orcs, beasts, reptilians) and the four treated as lesser (pixies, imps, giants,
goblins) suggests a shape: the five are taught openly in towns, the four have to be sought out. *(Proposal.)*

## 4. First step, if agreed

The human school and one other (the owner's choice), eight spells each; the Spells tab reworked to show spells kept
ready; one teacher in the city. The place-to-place spell already in the game ("The farm town") becomes the human
school's way home.

## 5. What is built (build 77), and the calls made without the owner

The owner said to carry on with the plan and review at the end, so each open question was answered with the option this
document recommended. Each is the owner's to overrule. Spells are in `SPELLS` in `src/data.js`; names are placeholders.

| Question | Call made |
|---|---|
| Which schools first | Two: the human school (the plain, balanced one you start in) and the elven school (reach and patience). Which race has which kind of magic is still the owner's to say. |
| Taught or levelled | Taught. A new hero knows two spells. Every other is learned from that school's teacher, for coin, once the Magic level is high enough. |
| Where taught | A lectern for each school in the city: the human one by the gate district's fountain, the elven one in a garden of the upper ward. Nobody stands at them yet. The elven school asks Magic 10 before it teaches anything. |
| Kept ready | Four at once, one more every fifteen Magic levels. Changed from the Spells tab, but not during a fight (the draft said at a bed; the tab was simpler to reach). |
| Casting in a fight | With a staff or wand in hand, tap a ready bolt in the Spells tab and the hero casts it on the tick in place of the plain bolt, for mana, until the mana runs out or it is tapped again. Each bolt has its own speed and reach. |
| On yourself | Ward, Mend, Regrowth, Barkskin: tap in the tab. |
| Carrying spells | To the farm town (known from the start) and to the city gate. |
| A price for a second school | None beyond the level and the coin. |

The twelve spells. Human: Force bolt, Way to the farm town, Ward, Mend, Way to the city, Bind, Force lance. Elven: Thorn
dart, Regrowth, Root, Barkskin, Long shot.

Since build 79: a blow breaks a long bolt as it gathers, and the tab says what each spell does. Since build 78 both carrying spells are known from the start.

Not done: mana that comes back faster in wild places; a staff belonging to a school; turning a
weapon to a school; pictures for spells; the other seven schools; teachers who are people.

## 6. Still the owner's to give

Which race has which kind of magic, what each school and spell is called, where each is really learned, and whether
the four lesser races' schools must be sought out.

## 7. The owner's rule for spellbooks and teleports (2026-12-17), and what it changes

Given by the owner after the world plan:

- Magic is **spellbook oriented**. Each people's magic is a spellbook.
- A new spellbook **adds on** to the one you have. You do not swap between them.
- A spellbook is **unlocked by a quest**.
- A teleport is a spell, **unlocked by a level and by something done in the world**. Waystones are where teleports
  arrive; a stone may need repairing, or leave to use it.

What is built today (builds 77 to 79) that this changes. None of it is changed yet; these are tasks T033 and T034.

| Built now | Under the owner's rule |
|---|---|
| Two "schools"; a spell is bought for coin at that school's lectern once the Magic level is high enough | Two spellbooks. The human one is yours from the start. The elven one is opened by a quest; its spells then come with Magic level, with no coin and no lectern |
| The Spells tab lists every spell together | One tab, with each spellbook you hold as a section of it, added below the last |
| Only a few spells are "kept ready"; the rest are put away | To be decided by the owner: with books that add on and no swapping, the ready slots may no longer be wanted |
| Way to the farm town and Way to the city are free to every hero | The village's is known from the start; the city's unlocks on reaching the city's waystone. Each later one asks a level and its stone's condition |
| The quartermaster's chest teaches every spell | Stays, as a testing aid: it opens every spellbook |

## 8. As built in build 80: the book in the off hand

The owner's rule: magic is read from a book and channelled through something; the book you hold is the spells you can read.

- **Off hand** is a worn slot. It holds a spellbook (`GEAR.off`; shields can share the slot later). Everyone starts with the human spellbook.
- **The Spells tab is the page of the held book**: every spell an icon, greyed until its Magic level is reached. No ready slots, no coin.
- **Channelling**: bolts need a staff or wand in the other hand (tap a bolt to make it the one the staff casts; tap again to go back to the plain bolt). Self spells and teleports need only the book.
- **Teleports** are spells of the book, each tied to a waystone (`WAYS`): the spell works once the stone is yours (touched; mended first if broken).
- **More books**: the elven spellbook comes from the elven lectern (placeholder task: Magic 10 and five herbs; the owner's quest replaces it).
- **Combining books (not built; for the owner to choose)**: (a) a "turn the page" button on the Spells tab that flips between the books you carry without opening the bag; (b) binding two books into one at a lectern, so its page shows both sets; (c) both. The data allows either: a book is just a list of schools.
