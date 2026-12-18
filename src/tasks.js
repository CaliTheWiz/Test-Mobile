// A task for every settled chunk of the wide world (build 83), kept in the quest log like any quest. They are made from
// what the chunk holds: thin its hunters, bring what it yields, break its raiders' camp, or kill the old beast in its lair.
// The words are plain placeholders that say what to do: the owner's quests replace or join them. Each is asked for and
// handed in at the chunk's settlement, to its elder.
import { CHUNKS, chunkFacts } from './chunks.js';
import { RACES } from './folk.js';
import { ITEMS } from './data.js';
const KINDS = ['hunt', 'bring', 'camp', 'lair'];
export const worldQuests = () => CHUNKS.filter(A => A.info).map(A => { const F = chunkFacts(A); if (!F.people) return null; const kind = F.seat ? 'lair' : KINDS[(A.c * 3 + A.r) % 3], lv = F.lv, place = A.info.n, who = F.people === 'human' ? 'Village elder' : RACES[F.people].one + ' elder';
  const beast = F.name(F.top), n = kind === 'hunt' ? 5 : 6, what = F.ore, whatN = { ore: 'copper ore', ironore: 'iron ore', coal: 'coal' }[what];
  const q = { id: 'w.' + A.key, n: place + ': ' + { hunt: 'thin the hunters', bring: 'the elder\'s errand', camp: 'the raiders\' camp', lair: 'the old one' }[kind], qp: F.seat ? 2 : 1, key: A.key, kind, people: F.people, what, count: n,
    hint: `The ${who.toLowerCase()} at the settlement in ${place} (${A.key}) has a task. About level ${lv}.`,
    offer: { hunt: [`Too many of them about. Kill ${n} ${beast.toLowerCase()}s.`], bring: [`Bring me ${n} ${whatN}. There are workings near.`], camp: ['Raiders camp in our country. Kill their chief.'], lair: [`An old ${beast.toLowerCase()} keeps a lair here. Kill it.`] }[kind],
    steps: [{ hunt: `Kill ${n} ${beast.toLowerCase()}s.`, bring: `Bring ${n} ${whatN} to the elder.`, camp: 'Kill the chief at the raiders\' camp.', lair: `Kill the old ${beast.toLowerCase()} in its lair.` }[kind], `Return to the ${who.toLowerCase()} in ${place}.`],
    reward: { coin: 20 + lv * 6 * (F.seat ? 3 : 1), xp: { hp: 40 + lv * 30 }, ...(F.seat && ITEMS['off.book.' + F.people] && F.people !== 'human' ? { items: [['off.book.' + F.people, 1]] } : {}) }, /* a people's spellbook is earned at its seat (the owner's rule: books are unlocked by quests) */
    on(type, w, Q, rec) { if (rec.s !== 0) return; if (kind === 'hunt' && type === 'kill' && w === F.top) { rec.n = (rec.n || 0) + 1; if (rec.n >= n) Q.advance(q.id); } if (kind === 'camp' && type === 'chief' && w === A.id) Q.advance(q.id); if (kind === 'lair' && type === 'boss' && w === A.id) Q.advance(q.id); } };
  return q; }).filter(Boolean);
