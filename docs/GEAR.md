# Weapons and armour: a design for the owner to agree (T015)

Sections 1 to 7 are the design as drafted; section 8 says what was built in build 77 and where it differs. It answers the note on build 73: full lists with upgrade paths, a healthy mix of going up and
going sideways, built the way old-school RuneScape builds its gear (uniques included) with the weapon types and armour
sets of Elden Ring and its kin. The structure is borrowed, not the items. Every name is a literal placeholder.

## 1. What is borrowed from where

| From old-school RuneScape | From Elden Ring and other soulslikes |
|---|---|
| Tiers of metal, each asking a level to wield and a level to make | Many weapon classes, each handling differently |
| Three styles in a triangle: melee beats ranged, ranged beats magic, magic beats melee | Armour in sets with a look and a weight, not just a number |
| Three ways to get gear: made, bought, dropped | Reinforcing a weapon you like so it keeps up |
| Uniques: one-off things from one foe or one place, often with a special attack | Turning a weapon to a different kind of damage without making it stronger |
| Small steps; the best thing is rare, not ten times better | Reach, speed and weight as real choices |

## 2. Going up: tiers

Seven tiers. A tier is a metal for melee and heavy armour, a wood for bows and staves, and a hide or cloth for light armour.

| Tier | Level to use | Metal (placeholder) | Bow and staff wood | Light armour | Where it comes from first |
|---|---|---|---|---|---|
| 1 | 1 | Copper | Plain wood | Cloth | Made in the village |
| 2 | 5 | Bronze | Oak | Leather | Made; sold in the city |
| 3 | 10 | Iron | Willow | Hard leather | Made; beasts' elites |
| 4 | 20 | Steel | Maple | Studded | Made; city smiths |
| 5 | 30 | (owner to name) | Yew | (owner to name) | Deeper country |
| 6 | 40 | (owner to name) | (owner to name) | (owner to name) | Later areas |
| 7 | 50 | (owner to name) | (owner to name) | (owner to name) | Later areas; not all of it can be made |

Numbers stay small. Today the hero hits up to 2 at level 1, one more every six levels, "a point or two from gear". The
proposal: a weapon's tier adds 0 to 6 to the most he can hit and a little to his chance to hit; a full set of armour
of a tier blocks about as much more than the tier below as one level of the attacker is worth. Nothing doubles.

## 3. Going sideways: weapon classes

Within a tier every class is about as strong; they differ in how they fight. Speed is in game ticks (0.6 s).

| Class | Style | Ticks | Reach | Damage | What it is for |
|---|---|---|---|---|---|
| Dagger | Melee | 3 | Short | Pierce | Fast, low hits; best against light armour |
| Sword | Melee | 4 | Normal | Slash | The all-rounder (the one in the game now) |
| Curved sword | Melee | 4 | Normal | Slash | Hits a little less, but bleeds |
| Thrusting sword | Melee | 4 | Long | Pierce | Accurate; weak against plate |
| Axe | Melee | 5 | Normal | Slash | Hits harder, less accurate |
| Mace or hammer | Melee | 5 | Normal | Crush | Best against plate and bone |
| Spear | Melee | 5 | Long (two paces) | Pierce | Strikes first; can be used behind a shield |
| Greatsword | Melee, two hands | 6 | Long | Slash | Big hits, slow |
| Great hammer | Melee, two hands | 7 | Normal | Crush | The biggest hit; staggers |
| Halberd | Melee, two hands | 6 | Long | Slash or pierce | Reach and weight |
| Fists and claws | Melee | 3 | Short | Crush or slash | Very fast, very short |
| Short bow | Ranged | 3 | 7 paces | Pierce | Fast, light arrows |
| Long bow | Ranged | 5 | 9 paces | Pierce | Slow, hits hard, far |
| Crossbow | Ranged | 6 | 8 paces | Pierce | Slowest; ignores some armour; one hand |
| Thrown (knives, axes) | Ranged | 3 | 5 paces | Varies | Used up as thrown; one hand |
| Staff | Magic | 5 | 7 paces | By school | Casts a school's spells (see `docs/MAGIC.md`) |
| Wand or focus | Magic | 4 | 6 paces | By school | Faster, weaker; one hand |
| Shield (off hand) | - | - | - | - | Small, medium, great: more block, more weight |

Three kinds of damage (slash, pierce, crush) against three weights of armour is the second way things go sideways:
plate is strong against slash and weak to crush, mail weak to pierce, leather weak to slash, and so on.

## 4. Armour sets

Seven slots are in the game already (head, body, legs, hands, feet, back, neck, ring). Each tier has four sets:

| Weight | Good against | Costs you | For |
|---|---|---|---|
| Cloth (robes) | Magic | Little protection from blows | Magic |
| Leather | Ranged | Middling | Ranged |
| Mail | Slash | A little stamina; weak to pierce | Melee that moves |
| Plate | Slash and pierce | Most stamina; weak to crush and to magic | Melee that stands |

A set is five pieces that look like one thing. Wearing all five gives nothing extra by default (old-school RuneScape
style); a few unique sets do (soulslike style). Pieces can be mixed.

## 5. Keeping a weapon: reinforcing and turning

- **Reinforcing** (going up without changing weapon): a smith adds +1, +2, +3 to a weapon or a piece of armour for
  material of its own tier. +3 on a tier makes it as good as the next tier plain, so a favourite lasts one tier longer and
  no more. Uniques take their own, rarer material.
- **Turning** (going sideways): a smith changes what kind of damage a weapon does, or gives it a school of magic's touch
  (see `docs/MAGIC.md`), at a small cost in plain damage. It can be undone.

## 6. Uniques

One-off pieces outside the tiers, each from one named foe, one chest, one quest or one maker. About one for every
three or four ordinary pieces by the end. Each has one thing no ordinary piece has: a special attack (a bar that fills
as you fight and is spent on one strong move, as in old-school RuneScape), a second kind of damage, a set effect, or a
use outside fighting. They are never simply the biggest number. Their names and stories are the owner's.

## 7. How many things this is

Per tier: 11 melee classes, 4 ranged, 2 magic, 3 shields, 4 armour sets of 5: 40 pieces. Seven tiers: about 280, plus
uniques. Built a tier at a time, tiers 1 to 4 first (they are the ones the first areas need); each class needs one
model that is recoloured per tier, and each armour weight one set of models.

## 8. What is built (build 77), and the calls made without the owner

The owner said to carry on with the plan and review at the end, so the questions below were answered with the option
this document recommended. Each is the owner's to overrule.

| Question | Call made | Where |
|---|---|---|
| How many tiers | Four built (copper, bronze, iron, steel, at levels 1, 5, 10, 20). The table takes more: add a line to `TIERS`. | `src/data.js` |
| Weapon classes | All seventeen: dagger, sword, curved sword, thrusting sword, axe, mace, spear, greatsword, great hammer, halberd, claws; shortbow, longbow, crossbow, throwing knives; staff, wand. 68 weapons. | `WCLASS` |
| Going sideways | The most a weapon hits goes with its ticks, so every class of a tier does about the same over time. They differ in speed, reach, aim and kind of blow. | `hitInfo` in `src/game.js` |
| Kinds of blow | Slash, pierce, crush. Each beast is weak to one (easier to hit) and some are tough against one. Each beast strikes with one, and armour is better or worse against it. | beast table; `WEIGHTS` |
| Armour sets | Four weights (plate, mail, leather, cloth) of five pieces in each tier: 80 pieces. Plate and mail ask Melee, leather Ranged, cloth Magic. Plate spoils the aim of bows and spells, mail of spells only; leather helps bows and cloth helps spells. Against blows: plate is strong to slash and pierce and weak to crush, mail strong to slash and weak to pierce, leather a little weak to slash and better against crush, cloth neither (this differs from section 4's table, which spoke of ranged and magic attacks: no foe has those yet). No set bonus. | `WEIGHTS` |
| Reinforcing | Yes: +1 to +3 for weapons, at the anvil or bench, for more of the weapon's own material. +3 is as good as the next tier plain. Not for armour yet (the save keeps worn armour by its place in a list). | `WEAPON_MAKE` |
| Turning a weapon | Not built. It belongs with magic. | |
| Uniques | Three, one from each great beast: a dagger that mends you on a kill, a spear whose first blow never misses, claws that hit beasts harder. No special-attack bar (it would add a button). | `UNIQUES` |
| Shields | Not built: there is no off-hand slot yet. | |
| Getting it | Made: bars at the furnace (bronze from copper and tin, iron, steel from iron and coal), then the anvil; bows and staves at the bench from the tier's wood. Bought: tiers 1 and 2 from the trader's strongbox in the market. Dropped: now and then by wolves, boar and bears. | `MAKE`, `STORE`, `DROPS` |
| Ore | Tin in the west fields and the east marsh, iron and coal on the north heath. Iron asks Mining 10, coal 20. | `ROCKS`, `src/outskirts.js` |
| First weapon | Still the copper sword forged in the tutorial. | |

Also: a smith's yard (furnace, anvil, bench) stands open in the trades district; the making card shows what you can make
now, then what you hold something for; every item's picture is drawn the first time it is shown.

How light armour is made: leather of every tier from cowhide and cloth of every tier from wool, more of it for each tier (there is no linen or silk to gather yet; the tier names are only names). Two-handed weapons ask two more levels above tier 1; the axe and the great hammer hit one harder for being less true.

Not done: a special-attack bar; a meaning for two hands (they are marked, but nothing is in the other hand yet, and they are drawn held in one); thrown knives are not used up; plate and mail are drawn with the same pieces, and leather and cloth borrow some; unique armour, and reinforcing uniques; only three uniques so far against the one in three or four the design asks; shields; reinforcing armour; turning; set effects; a look of its own for each bow in the hand and for leather
and cloth by tier on the body (metal armour takes its tier's colour); tiers 5 to 7.

## 9. Still the owner's to give

Names for the tiers above steel and for every unique; whether shields, a special-attack bar and set effects are wanted.
