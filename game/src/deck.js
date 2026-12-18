// Deck definitions for Lantern Tide: four harbour suits, ranks 6 to Ace.
// Every card carries a glow value — the points its captor banks when the trick is won.

export const SUITS = [
  { id: 'tide', name: 'Tide', pip: '≈', colour: '#0e6e7e' },
  { id: 'lantern', name: 'Lantern', pip: '◆', colour: '#b5761a' },
  { id: 'reef', name: 'Reef', pip: '●', colour: '#c24b3f' },
  { id: 'gale', name: 'Gale', pip: '▲', colour: '#6a4fa3' },
];

export const RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const GLOW_BY_RANK = { 10: 1, 11: 1, 12: 2, 13: 2, 14: 3 };

export function rankLabel(rank) {
  return RANK_LABEL[rank] ?? String(rank);
}

export function glowOf(card) {
  return GLOW_BY_RANK[card.rank] ?? 0;
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 6; rank <= 14; rank++) {
      deck.push({ suit: suit.id, rank, id: `${suit.id}-${rank}` });
    }
  }
  return deck;
}

// Small deterministic RNG so ?seed= deals the same hand every load (screenshots, playtests).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffledDeck(rng) {
  const deck = buildDeck();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function suitOf(id) {
  return SUITS.find((s) => s.id === id);
}

export function sortHand(hand) {
  const order = new Map(SUITS.map((s, i) => [s.id, i]));
  return [...hand].sort((a, b) => order.get(a.suit) - order.get(b.suit) || b.rank - a.rank);
}
