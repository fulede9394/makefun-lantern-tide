// DOM rendering: cards, scoreboard, trick slots and the overlay screens.
import { glowOf, rankLabel, suitOf } from './deck.js';

const $ = (id) => document.getElementById(id);

export function cardElement(card, { faceUp = true, keyHint = null } = {}) {
  const el = document.createElement('div');
  if (!faceUp) {
    el.className = 'card back';
    el.setAttribute('aria-label', 'Face-down card');
    return el;
  }
  const suit = suitOf(card.suit);
  el.className = `card ${card.suit}`;
  el.dataset.cardId = card.id;
  el.setAttribute('aria-label', `${rankLabel(card.rank)} of ${suit.name}`);
  const glow = glowOf(card);
  el.innerHTML =
    `<div class="rank">${rankLabel(card.rank)}</div>` +
    `<div class="suit-name">${suit.name}</div>` +
    `<div class="corner">${suit.pip}</div>` +
    `<div class="pip">${suit.pip}</div>` +
    (glow > 0 ? `<div class="glow">✦${glow}</div>` : '') +
    (keyHint !== null ? `<div class="key">${keyHint}</div>` : '');
  return el;
}

export function renderHands(state, onPlay) {
  const rivalRow = $('rival-row');
  rivalRow.innerHTML = '';
  state.rivalHand.forEach((_, i) => {
    const back = cardElement(null, { faceUp: false });
    back.style.setProperty('--tilt', `${(i - (state.rivalHand.length - 1) / 2) * 2.4}deg`);
    rivalRow.appendChild(back);
  });

  const yourRow = $('your-row');
  yourRow.innerHTML = '';
  state.yourHand.forEach((card, i) => {
    const el = cardElement(card, { keyHint: i + 1 });
    const playable = state.phase === 'play' && state.turn === 'you' && state.legalIds.has(card.id);
    el.classList.add(playable ? 'playable' : 'dim');
    if (playable) {
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.addEventListener('click', () => onPlay(card.id));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') onPlay(card.id); });
    }
    yourRow.appendChild(el);
  });
}

export function renderScore(state) {
  $('score-you').textContent = state.score.you;
  $('score-rival').textContent = state.score.rival;
  $('tricks-you').textContent = `tricks ${state.tricks.you} · glow ${state.captured.you}`;
  $('tricks-rival').textContent = `tricks ${state.tricks.rival} · glow ${state.captured.rival}`;
  $('hand-info').textContent =
    `Hand ${state.handNumber} · first to 35 · your call: ${state.call ?? '—'} tricks`;
  const trump = suitOf(state.trumpSuit);
  $('trump-badge').textContent = `TRUMP ${trump.pip} ${trump.name.toUpperCase()}`;
  $('trump-badge').style.borderColor = trump.colour === '#b5761a' ? '#d9a84e' : trump.colour;
}

export function renderTrick(state) {
  const slotYou = $('slot-you');
  const slotRival = $('slot-rival');
  slotYou.innerHTML = '';
  slotRival.innerHTML = '';
  slotYou.classList.toggle('won', state.trickWinnerSide === 'you');
  slotRival.classList.toggle('won', state.trickWinnerSide === 'rival');
  if (state.trick.you) slotYou.appendChild(cardElement(state.trick.you));
  if (state.trick.rival) slotRival.appendChild(cardElement(state.trick.rival));
}

export function setMessage(text) {
  $('message').textContent = text;
}

export function showBidPanel(calls, onCall) {
  const panel = $('bid-panel');
  panel.hidden = false;
  const box = $('bid-buttons');
  box.innerHTML = '';
  for (const call of calls) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `${call} tricks`;
    btn.dataset.call = call;
    btn.addEventListener('click', () => { panel.hidden = true; onCall(call); });
    box.appendChild(btn);
  }
}

export function hideBidPanel() {
  $('bid-panel').hidden = true;
}

export function showOverlay({ title, body, button, onButton }) {
  $('overlay-title').textContent = title;
  $('overlay-body').innerHTML = body;
  const btn = $('overlay-button');
  btn.textContent = button;
  btn.onclick = () => { hideOverlay(); onButton(); };
  $('overlay').hidden = false;
  btn.focus();
}

export function hideOverlay() {
  $('overlay').hidden = true;
}

export function renderAll(state, onPlay) {
  renderScore(state);
  renderHands(state, onPlay);
  renderTrick(state);
}
