(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  window.addEventListener('error', (e) => {
    const msg = e?.message || 'Unknown script error';
    try { toast(`Error: ${msg}`); } catch (_) { alert(msg); }
  });

  const suits = [
    { symbol: '♠', color: 'black', name: 'spades' },
    { symbol: '♥', color: 'red', name: 'hearts' },
    { symbol: '♦', color: 'red', name: 'diamonds' },
    { symbol: '♣', color: 'black', name: 'clubs' },
  ];
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

  const state = {
    mode: 'solo',
    rows: 6,
    cols: 6,
    totalPairs: 18,
    difficulty: 'classic',
    maxMoves: Infinity,
    timeLimitSeconds: null,
    timeLeft: null,
    timer: null,
    timeElapsed: 0,
    moves: 0,
    currentPlayer: 1,
    scores: { 1: 0, 2: 0 },
    flipped: [],
    matchedIds: new Set(),
    deck: [],
    lock: false,
    comboChain: 0,
    over: false,
    overReason: null,
  };

  function samplePairs(n) {
    const full = [];
    for (const suit of suits) {
      for (const rank of ranks) {
        full.push({ suit, rank, id: `${suit.name}-${rank}` });
      }
    }
    const unique = shuffle(full).slice(0, n);
    const withPairs = shuffle(unique.concat(unique).map((c, idx) => ({ ...c, uid: `${c.id}-${idx}` })));
    return withPairs;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function computeLimits() {
    // Custom solo move caps:
    // 4x4 -> 18 moves, 6x6 -> 40 moves, otherwise default 3x pairs
    const defaultBase = state.totalPairs * 3;
    const baseMoves = (state.rows === 4 && state.cols === 4)
      ? 18
      : (state.rows === 6 && state.cols === 6)
        ? 40
        : defaultBase;

    if (state.mode === 'duo') {
      // Two players: never use time limits and unlimited moves on all difficulties
      state.timeLimitSeconds = null;
      state.maxMoves = Infinity;
      return;
    }

    if (state.difficulty === 'relaxed') {
      state.maxMoves = Infinity; state.timeLimitSeconds = null;
    } else if (state.difficulty === 'classic') {
      state.maxMoves = baseMoves; state.timeLimitSeconds = null;
    } else if (state.difficulty === 'timed') {
      state.maxMoves = baseMoves; state.timeLimitSeconds = state.totalPairs * 7;
    }
  }

  function enforceBoardOptionsVisibility() {
    const duoOnly = $$('option[data-duo-only="true"]');
    if (state.mode === 'duo') {
      duoOnly.forEach(o => o.style.display = '');
    } else {
      duoOnly.forEach(o => o.style.display = 'none');
      const boardSizeEl = $('#boardSize');
      if (boardSizeEl && boardSizeEl.value === '8x8') {
        boardSizeEl.value = '6x6';
      }
    }
  }

  function setupBoard() {
    const boardSizeEl = $('#boardSize');
    const modeEl = $('input[name="mode"]:checked');
    const difficultyEl = $('#difficulty');
    const board = $('#board');
    const bestEl = $('#best');

    if (!boardSizeEl || !modeEl || !difficultyEl || !board || !bestEl) {
      console.warn('RMR: missing required DOM elements');
      alert('Initialization error: Some UI elements are missing. Please refresh the page.');
      return;
    }

    state.mode = modeEl.value;
    enforceBoardOptionsVisibility();

    const size = boardSizeEl.value;
    const [rows, cols] = size.split('x').map(Number);
    state.rows = rows; state.cols = cols; state.totalPairs = (rows * cols) / 2;

    state.difficulty = difficultyEl.value;

    state.timeElapsed = 0; state.moves = 0; state.currentPlayer = 1;
    state.scores = { 1: 0, 2: 0 };
    state.flipped = []; state.matchedIds = new Set(); state.lock = false; state.comboChain = 0;
    state.over = false; state.overReason = null;

    computeLimits();
    renderScore();
    setTimer();
    updateMovesLabel();

    board.className = 'board';
    board.classList.add(cols === 4 ? 'cols-4' : cols === 6 ? 'cols-6' : 'cols-8');

    state.deck = samplePairs(state.totalPairs);
    board.innerHTML = '';
    for (const card of state.deck) {
      const el = renderCard(card);
      board.appendChild(el);
    }

    const bestKey = bestScoreKey();
    const localBest = localStorage.getItem(bestKey);
    bestEl.textContent = `Best: ${localBest ? localBest : '—'}`;

    toast(`New game: dealt ${state.deck.length} cards`);
  }

  function renderCard(card) {
    const el = document.createElement('button');
    el.className = `card ${card.suit.color}`;
    el.setAttribute('role', 'gridcell');
    el.setAttribute('aria-label', 'Hidden card');
    el.dataset.uid = card.uid;
    el.innerHTML = `
      <div class="card-inner">
        <div class="face front"></div>
        <div class="face back">
          <div class="rank">${card.rank}</div>
          <div class="suit">${card.suit.symbol}</div>
        </div>
      </div>
    `;
    el.addEventListener('click', () => onCardClick(card, el));
    return el;
  }

  function setTimer() {
    clearInterval(state.timer);
    const timerEl = $('#timer');
    if (!timerEl) return;

    if (state.timeLimitSeconds == null) {
      state.timeElapsed = 0;
      state.timeLeft = null;
      timerEl.textContent = 'Time: ∞';
      return;
    }

    state.timeLeft = state.timeLimitSeconds;
    updateTimerLabel();
    state.timer = setInterval(() => {
      if (state.over) { clearInterval(state.timer); return; }
      state.timeLeft -= 1;
      updateTimerLabel();
      if (state.timeLeft <= 0) {
        clearInterval(state.timer);
        endGame('time');
      }
    }, 1000);
  }

  function updateTimerLabel() {
    const timerEl = $('#timer');
    if (!timerEl) return;
    if (state.timeLeft == null) { timerEl.textContent = 'Time: ∞'; return; }
    const m = String(Math.max(0, Math.floor(state.timeLeft / 60))).padStart(2, '0');
    const s = String(Math.max(0, state.timeLeft % 60)).padStart(2, '0');
    timerEl.textContent = `Time: ${m}:${s}`;
  }

  function updateMovesLabel() {
    const movesEl = $('#moves');
    if (!movesEl) return;
    if (!isFinite(state.maxMoves)) {
      movesEl.textContent = `Moves: ${state.moves}`;
    } else {
      movesEl.textContent = `Moves: ${state.moves}/${state.maxMoves}`;
    }
  }

  function onCardClick(card, el) {
    if (state.lock || state.over) return;
    if (state.matchedIds.has(card.uid)) return;
    if (state.flipped.some(f => f.card.uid === card.uid)) return;

    flipUp(el);
    state.flipped.push({ card, el });
    if (state.flipped.length === 2) {
      state.moves += 1;
      updateMovesLabel();
      checkMatch();
    }
  }

  function flipUp(el) {
    el.classList.add('is-flipped');
    el.setAttribute('aria-label', 'Revealed card');
  }
  function flipDown(el) {
    el.classList.remove('is-flipped');
    el.setAttribute('aria-label', 'Hidden card');
  }

  function checkMatch() {
    const [a, b] = state.flipped;
    state.lock = true;
    const isPair = a.card.rank === b.card.rank && a.card.suit.name === b.card.suit.name;

    if (isPair) {
      state.matchedIds.add(a.card.uid);
      state.matchedIds.add(b.card.uid);
      a.el.classList.add('matched', 'disabled');
      b.el.classList.add('matched', 'disabled');

      const base = 10;
      state.comboChain += 1;
      const bonus = Math.max(0, (state.comboChain - 1) * 5);
      applyScore(base + bonus);

      state.flipped = []; state.lock = false;
      if (isComplete()) { endGame('complete'); return; }
      enforceMoveLimit();
      return;
    }

    setTimeout(() => {
      flipDown(a.el); flipDown(b.el);
      state.flipped = []; state.lock = false; state.comboChain = 0;
      if (state.mode === 'duo') togglePlayer();
      enforceMoveLimit();
    }, 800);
  }

  function enforceMoveLimit() {
    if (isFinite(state.maxMoves) && state.moves >= state.maxMoves && !isComplete() && !state.over) {
      endGame('moves');
    }
  }

  function togglePlayer() {
    state.currentPlayer = state.currentPlayer === 1 ? 2 : 1;
    const p1 = $('#p1Panel');
    const p2 = $('#p2Panel');
    if (p1) p1.classList.toggle('current', state.currentPlayer === 1);
    if (p2) p2.classList.toggle('current', state.currentPlayer === 2);
  }

  function applyScore(points) {
    const p = state.currentPlayer;
    state.scores[p] += points;
    const scoreEl = $(`#p${p}Score`);
    if (scoreEl) scoreEl.textContent = state.scores[p];
  }

  function isComplete() {
    return state.matchedIds.size === state.deck.length;
  }

  function endGame(reason) {
    if (state.over) return;
    state.over = true; state.overReason = reason || 'complete';
    clearInterval(state.timer);
    const totalScore = state.mode === 'duo' ? `${state.scores[1]} - ${state.scores[2]}` : `${state.scores[1]}`;

    // Check for high score in both solo and duo modes
    if (state.overReason === 'complete') {
      const bestKey = bestScoreKey();
      const best = Number(localStorage.getItem(bestKey) || '-1');
      const final = state.mode === 'duo' ? Math.max(state.scores[1], state.scores[2]) : state.scores[1];
      
      if (final > best) {
        localStorage.setItem(bestKey, String(final));
        const bestEl = $('#best');
        if (bestEl) bestEl.textContent = `Best: ${final}`;
        
        // Show high score celebration
        celebrateHighScore(final, state.mode);
      }
    }

    // Duo sparkles celebration and winner label
    if (state.mode === 'duo' && state.overReason === 'complete') {
      const winner = state.scores[1] === state.scores[2] ? 0 : (state.scores[1] > state.scores[2] ? 1 : 2);
      celebrateWinner(winner);
    }

    let msg = 'Game Over! ';
    if (state.overReason === 'complete') msg += (state.mode === 'duo' ? `P1 vs P2: ${totalScore}` : `Score: ${totalScore}`);
    if (state.overReason === 'moves') msg += 'Out of moves.';
    if (state.overReason === 'time') msg += 'Out of time.';
    showCenterAlert(msg);
  }

  function celebrateWinner(winner) {
    // Winner banner at top
    const banner = document.createElement('div');
    banner.className = 'winner-banner';
    banner.textContent = winner ? `Player ${winner} Wins! ✨` : 'Draw! ✨';
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 2200);

    // Top sparkles
    for (let i = 0; i < 36; i++) {
      const dot = document.createElement('div');
      dot.className = 'spark-dot';
      const angle = Math.random() * Math.PI;
      const radius = 40 + Math.random() * 60;
      const dx = Math.cos(angle) * radius;
      const dy = -Math.sin(angle) * radius;
      dot.style.setProperty('--dx', `${dx}px`);
      dot.style.setProperty('--dy', `${dy}px`);
      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 1000);
    }
  }

  function celebrateHighScore(score, mode) {
    // High score alert in center
    const alert = document.createElement('div');
    alert.className = 'high-score-alert';
    alert.textContent = mode === 'duo' ? `New High Score: ${score}! 🏆` : `New High Score: ${score}! 🏆`;
    document.body.appendChild(alert);
    setTimeout(() => alert.remove(), 3000);

    // Center sparkles
    for (let i = 0; i < 48; i++) {
      const sparkle = document.createElement('div');
      sparkle.className = 'high-score-sparkle';
      const angle = Math.random() * Math.PI * 2;
      const radius = 60 + Math.random() * 80;
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius;
      sparkle.style.setProperty('--dx', `${dx}px`);
      sparkle.style.setProperty('--dy', `${dy}px`);
      document.body.appendChild(sparkle);
      setTimeout(() => sparkle.remove(), 1200);
    }
  }

  function bestScoreKey() {
    return `best:${state.mode}:${state.rows}x${state.cols}:${state.difficulty}`;
  }



  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 1600);
  }

  function showCenterAlert(message) {
    const alert = document.createElement('div');
    alert.className = 'center-alert';
    alert.textContent = message;
    document.body.appendChild(alert);
    setTimeout(() => alert.remove(), 2200);
  }

  function renderScore() {
    const p1Score = $('#p1Score'); const p2Score = $('#p2Score');
    if (p1Score) p1Score.textContent = '0'; if (p2Score) p2Score.textContent = '0';
    const p1 = $('#p1Panel'); const p2 = $('#p2Panel');
    if (p1) p1.classList.add('current'); if (p2) p2.classList.remove('current');
    const movesEl = $('#moves'); if (movesEl) movesEl.textContent = 'Moves: 0';
  }

  function bindUI() {
    const newGameBtn = $('#btnNewGame'); if (newGameBtn) newGameBtn.addEventListener('click', setupBoard);
    $$('#boardSize, #difficulty').forEach(el => el.addEventListener('change', setupBoard));
    $$('input[name="mode"]').forEach(el => el.addEventListener('change', () => { renderScore(); setupBoard(); }));
  }

  ready(() => { bindUI(); setupBoard(); toast('Rummy Match Royale ready'); });
})(); 