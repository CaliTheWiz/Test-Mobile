# Weapons and armour: a design for the owner to agree (T015)

Nothing here is built. It answers the note on build 73: full lists with upgrade paths, a healthy mix of going up and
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

## 8. Questions for the owner before any of it is built

1. Seven tiers, or fewer to begin with? And the names of tiers 5 to 7.
2. Reinforcing (+1 to +3): wanted, or is making the next tier enough?
3. A special-attack bar for uniques: wanted? It puts one more button on the screen.
4. Damage kinds against armour weights (slash, pierce, crush): wanted, or too much to keep track of on a phone?
5. Should the hero's first weapon still be the sword he forges in the tutorial, with the other classes first met in the city?
