// The Keeper: a readable rival. It leads strength, wins cheaply when the trick
// carries glow, ducks worthless tricks, and trumps only when the prize is worth it.
import { glowOf } from './deck.js';
import { legalPlays, trickWinner } from './rules.js';

function byRankAsc(a, b) { return a.rank - b.rank; }
function byRankDesc(a, b) { return b.rank - a.rank; }

export function keeperLead(hand, trumpSuit) {
  const plain = hand.filter((c) => c.suit !== trumpSuit);
  const pool = plain.length > 0 ? plain : hand;
  // Lead the highest card of its longest plain suit: pressure without spending trump.
  const counts = new Map();
  for (const c of pool) counts.set(c.suit, (counts.get(c.suit) ?? 0) + 1);
  const bestSuit = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return pool.filter((c) => c.suit === bestSuit).sort(byRankDesc)[0];
}

export function keeperFollow(hand, ledCard, trumpSuit) {
  const legal = legalPlays(hand, ledCard);
  const prize = glowOf(ledCard);
  const winners = legal
    .filter((c) => trickWinner({ card: ledCard }, { card: c }, trumpSuit) === 'follow')
    .sort(byRankAsc);
  const cheapWin = winners.find((c) => c.suit !== trumpSuit) ?? null;
  const trumpWin = winners.find((c) => c.suit === trumpSuit) ?? null;

  if (cheapWin && (prize >= 1 || cheapWin.rank <= 10)) return cheapWin;
  if (trumpWin && prize >= 2) return trumpWin;
  if (cheapWin && legal.every((c) => c.suit === ledCard.suit)) return cheapWin;
  // Duck: shed the least glow, preferring a low card of a suit it is short in.
  return [...legal].sort((a, b) => glowOf(a) - glowOf(b) || a.rank - b.rank)[0];
}

export function keeperPlay(hand, ledCard, trumpSuit) {
  return ledCard ? keeperFollow(hand, ledCard, trumpSuit) : keeperLead(hand, trumpSuit);
}
