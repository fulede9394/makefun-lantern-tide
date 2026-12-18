// Trick rules: who may play what, and who takes the trick.
import { glowOf } from './deck.js';

// Following suit is compulsory when you hold the led suit; otherwise anything goes,
// and a trump card is the only way to steal a trick you cannot follow.
export function legalPlays(hand, ledCard) {
  if (!ledCard) return [...hand];
  const followers = hand.filter((c) => c.suit === ledCard.suit);
  return followers.length > 0 ? followers : [...hand];
}

export function trickWinner(lead, follow, trumpSuit) {
  // Returns 'lead' or 'follow'.
  if (follow.card.suit === lead.card.suit) {
    return follow.card.rank > lead.card.rank ? 'follow' : 'lead';
  }
  if (follow.card.suit === trumpSuit) return 'follow';
  return 'lead';
}

export function trickGlow(cards) {
  return cards.reduce((sum, c) => sum + glowOf(c), 0);
}

export const HAND_SIZE = 8;
export const MATCH_TARGET = 35;
export const CALL_BONUS = 6;
export const CALLS = [3, 4, 5, 6];

// Score one finished hand. Captured glow plus one point per trick, then the call:
// make it and the caller banks the bonus, miss it and the rival does.
export function scoreHand({ youGlow, rivalGlow, youTricks, rivalTricks, call }) {
  const youBase = youGlow + youTricks;
  const rivalBase = rivalGlow + rivalTricks;
  const made = youTricks >= call;
  return {
    you: youBase + (made ? CALL_BONUS : 0),
    rival: rivalBase + (made ? 0 : CALL_BONUS),
    made,
  };
}
