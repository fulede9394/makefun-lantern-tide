// Lantern Tide — match flow: deal, call, eight tricks, score, repeat to 35.
// The harbour rotates trump each hand so no single suit stays king for long.
import { SUITS, mulberry32, shuffledDeck, sortHand, suitOf } from './deck.js';
import { CALLS, HAND_SIZE, MATCH_TARGET, legalPlays, scoreHand, trickGlow, trickWinner } from './rules.js';
import { keeperPlay } from './keeper.js';
import { hideBidPanel, renderAll, setMessage, showBidPanel, showOverlay } from './render.js';
import { matchLostSound, matchWonSound, playCardSound, trickLostSound, trickWonSound } from './audio.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const rng = mulberry32(Number.isFinite(seedParam) && params.has('seed') ? seedParam : (Date.now() % 2147483647));
const shot = params.get('shot');

const state = {
  phase: 'title', // title | call | play | handEnd | matchEnd
  handNumber: 0,
  trumpSuit: 'lantern',
  yourHand: [],
  rivalHand: [],
  trick: { you: null, rival: null },
  trickWinnerSide: null,
  leader: 'you',
  turn: 'you',
  call: null,
  tricks: { you: 0, rival: 0 },
  captured: { you: 0, rival: 0 },
  score: { you: 0, rival: 0 },
  legalIds: new Set(),
  busy: false,
};

function refreshLegal() {
  const led = state.leader === 'rival' ? state.trick.rival : null;
  state.legalIds = new Set(legalPlays(state.yourHand, led).map((c) => c.id));
}

function draw() {
  refreshLegal();
  renderAll(state, playYourCard);
}

function dealHand() {
  state.handNumber += 1;
  state.trumpSuit = SUITS[(state.handNumber - 1) % SUITS.length].id;
  const deck = shuffledDeck(rng);
  state.yourHand = sortHand(deck.slice(0, HAND_SIZE));
  state.rivalHand = sortHand(deck.slice(HAND_SIZE, HAND_SIZE * 2));
  state.trick = { you: null, rival: null };
  state.trickWinnerSide = null;
  state.tricks = { you: 0, rival: 0 };
  state.captured = { you: 0, rival: 0 };
  state.call = null;
  state.leader = state.handNumber % 2 === 1 ? 'you' : 'rival';
  state.turn = state.leader;
  state.phase = 'call';
  const trump = suitOf(state.trumpSuit);
  setMessage(`Hand ${state.handNumber}: ${trump.pip} ${trump.name} is trump. Study your cards, then call.`);
  draw();
  showBidPanel(CALLS, (call) => {
    state.call = call;
    state.phase = 'play';
    setMessage(call >= 5
      ? `Bold call: ${call} tricks. The Keeper smiles behind the lantern light.`
      : `Call set at ${call} tricks. ${state.leader === 'you' ? 'You lead.' : 'The Keeper leads.'}`);
    draw();
    maybeKeeperTurn();
  });
}

function takeFrom(hand, cardId) {
  const i = hand.findIndex((c) => c.id === cardId);
  return hand.splice(i, 1)[0];
}

function playYourCard(cardId) {
  if (state.phase !== 'play' || state.turn !== 'you' || state.busy) return;
  if (!state.legalIds.has(cardId)) return;
  state.trick.you = takeFrom(state.yourHand, cardId);
  playCardSound();
  state.turn = 'rival';
  draw();
  if (state.trick.rival) finishTrick();
  else setTimeout(keeperMove, 620);
}

function keeperMove() {
  if (state.phase !== 'play') return;
  const led = state.leader === 'you' ? state.trick.you : null;
  const card = keeperPlay(state.rivalHand, led, state.trumpSuit);
  state.trick.rival = takeFrom(state.rivalHand, card.id);
  playCardSound();
  draw();
  if (state.trick.you) finishTrick();
  else {
    state.turn = 'you';
    setMessage(`The Keeper leads ${card.rank >= 11 ? 'a face card' : 'low'}. Follow ${suitOf(card.suit).name} if you can — or trump it.`);
    draw();
  }
}

function maybeKeeperTurn() {
  if (state.phase === 'play' && state.leader === 'rival' && !state.trick.rival) {
    state.turn = 'rival';
    setTimeout(keeperMove, 650);
  }
}

function finishTrick() {
  state.busy = true;
  const leadSide = state.leader;
  const followSide = leadSide === 'you' ? 'rival' : 'you';
  const winner = trickWinner(
    { card: state.trick[leadSide] },
    { card: state.trick[followSide] },
    state.trumpSuit,
  ) === 'lead' ? leadSide : followSide;
  const glow = trickGlow([state.trick.you, state.trick.rival]);
  state.trickWinnerSide = winner;
  state.tricks[winner] += 1;
  state.captured[winner] += glow;
  if (winner === 'you') { trickWonSound(); setMessage(`Your trick — banked ${glow} glow. You lead next.`); }
  else { trickLostSound(); setMessage(`The Keeper takes it (${glow} glow). Watch what it throws away.`); }
  draw();
  setTimeout(() => {
    state.trick = { you: null, rival: null };
    state.trickWinnerSide = null;
    state.busy = false;
    if (state.yourHand.length === 0) return endHand();
    state.leader = winner;
    state.turn = winner;
    draw();
    maybeKeeperTurn();
  }, 1150);
}

function endHand() {
  state.phase = 'handEnd';
  const result = scoreHand({
    youGlow: state.captured.you,
    rivalGlow: state.captured.rival,
    youTricks: state.tricks.you,
    rivalTricks: state.tricks.rival,
    call: state.call,
  });
  state.score.you += result.you;
  state.score.rival += result.rival;
  draw();
  const callLine = result.made
    ? `You called ${state.call} and took ${state.tricks.you} — bonus glow is yours.`
    : `You called ${state.call} but took ${state.tricks.you} — the Keeper pockets the bonus.`;
  if (state.score.you >= MATCH_TARGET || state.score.rival >= MATCH_TARGET) {
    return endMatch(callLine);
  }
  showOverlay({
    title: result.made ? 'CALL MADE' : 'CALL MISSED',
    body: `${callLine}<br><br>Hand score — <b>You +${result.you}</b> · Keeper +${result.rival}<br>` +
      `Match: <b>You ${state.score.you}</b> — Keeper ${state.score.rival} (first to ${MATCH_TARGET})`,
    button: 'Deal the next hand',
    onButton: dealHand,
  });
}

function endMatch(callLine) {
  state.phase = 'matchEnd';
  const youWon = state.score.you > state.score.rival;
  if (youWon) matchWonSound(); else matchLostSound();
  showOverlay({
    title: youWon ? 'YOU WIN THE TIDE' : 'THE KEEPER PREVAILS',
    body: `${callLine}<br><br>Final glow — <b>You ${state.score.you}</b> · Keeper ${state.score.rival}<br>` +
      (youWon
        ? 'Every lantern on the harbour wall burns your colour tonight.'
        : 'The Keeper trims the wicks and waits for your next call.'),
    button: 'Play another match',
    onButton: startMatch,
  });
}

function startMatch() {
  state.score = { you: 0, rival: 0 };
  state.handNumber = 0;
  hideBidPanel();
  document.getElementById('overlay').hidden = true;
  dealHand();
}

function showTitle() {
  state.phase = 'title';
  document.getElementById('overlay-suits').innerHTML =
    SUITS.map((s) => `<span style="color:${s.colour === '#b5761a' ? '#ffd98a' : s.colour}">${s.pip}</span>`).join('');
  // A dressed table behind the title so the cover shot shows the real game.
  state.trumpSuit = 'lantern';
  const deck = shuffledDeck(mulberry32(7));
  state.yourHand = sortHand(deck.slice(0, HAND_SIZE));
  state.rivalHand = sortHand(deck.slice(HAND_SIZE, HAND_SIZE * 2));
  state.call = 4;
  draw();
  showOverlay({
    title: 'LANTERN TIDE',
    body: 'A trick-taking duel against the harbour Keeper.<br>' +
      'Follow the led suit if you can; <b>trump</b> steals the trick. ' +
      'Face cards carry <b>glow ✦</b> — capture it, call your tricks, ' +
      'and reach <b>35 glow</b> before the Keeper does.',
    button: 'Light the lanterns',
    onButton: startMatch,
  });
}

// Screenshot staging: ?shot=title|table|win|loss renders a fixed, honest game state.
function stageShot(kind) {
  if (kind === 'title') return showTitle();
  startMatch();
  hideBidPanel();
  state.call = 5;
  state.phase = 'play';
  if (kind === 'table') {
    state.trumpSuit = 'lantern';
    state.score = { you: 18, rival: 14 };
    state.tricks = { you: 3, rival: 2 };
    state.captured = { you: 7, rival: 5 };
    state.leader = 'rival';
    state.turn = 'you';
    const led = state.rivalHand.find((c) => c.suit === state.trumpSuit) ?? state.rivalHand[0];
    state.trick.rival = takeFrom(state.rivalHand, led.id);
    setMessage('The Keeper leads trump. Follow Lantern if you can — or let the glow go.');
    draw();
  } else if (kind === 'win' || kind === 'loss') {
    state.score = kind === 'win' ? { you: 31, rival: 24 } : { you: 22, rival: 30 };
    state.tricks = kind === 'win' ? { you: 6, rival: 2 } : { you: 2, rival: 6 };
    state.captured = kind === 'win' ? { you: 12, rival: 4 } : { you: 4, rival: 13 };
    state.yourHand = [];
    state.rivalHand = [];
    draw();
    endHand();
  }
}

document.addEventListener('keydown', (e) => {
  if (state.phase === 'play' && state.turn === 'you') {
    const n = Number(e.key);
    if (n >= 1 && n <= state.yourHand.length) playYourCard(state.yourHand[n - 1].id);
  }
});

// Exposed for the headless playtest: read-only state snapshot.
window.__lanternTide = () => JSON.parse(JSON.stringify({
  phase: state.phase,
  turn: state.turn,
  call: state.call,
  trumpSuit: state.trumpSuit,
  yourCards: state.yourHand.map((c) => c.id),
  rivalCount: state.rivalHand.length,
  legal: [...state.legalIds],
  tricks: state.tricks,
  score: state.score,
  overlayVisible: !document.getElementById('overlay').hidden,
  overlayTitle: document.getElementById('overlay-title').textContent,
}));

if (shot) stageShot(shot);
else showTitle();
