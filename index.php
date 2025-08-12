<?php
session_start();

// Basic session-based best score storage (per mode and size)
if (!isset($_SESSION['bestScores'])) {
  $_SESSION['bestScores'] = [];
}

function getBestScore($key) {
  return isset($_SESSION['bestScores'][$key]) ? $_SESSION['bestScores'][$key] : null;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Rummy Match Royale</title>
  <meta name="description" content="Flip cards, make rummy-style matches, outscore your opponent." />
  <meta name="theme-color" content="#1d133a" />
  <link rel="icon" type="image/svg+xml" href="assets/logo.svg" />
  <link rel="stylesheet" href="assets/style.css" />
</head>
<body>
  <header class="app-header">
    <div class="container header-bar">
      <div class="brand">
        <img src="assets/logo.svg" alt="Rummy Match Royale" class="brand-logo" />
        <div class="brand-meta">
          <h1 class="brand-title">Rummy Match Royale</h1>
          <p class="brand-tag">Memory meets cards. Outsmart, outmatch, outscore.</p>
        </div>
      </div>
      <div class="header-actions">
        <button id="btnNewGame" class="btn btn-primary">New Game</button>
      </div>
    </div>
  </header>

  <main class="container main">
    <section class="panel controls">
      <div class="control-group">
        <label class="control-label">Game Mode</label>
        <div class="segmented">
          <input type="radio" id="modeSolo" name="mode" value="solo" checked>
          <label for="modeSolo">Single Player</label>
          <input type="radio" id="modeDuo" name="mode" value="duo">
          <label for="modeDuo">Two Players</label>
        </div>
      </div>
      <div class="control-group">
        <label for="boardSize" class="control-label">Board Size</label>
        <select id="boardSize" class="select">
          <option value="4x4">4 × 4 (8 pairs)</option>
          <option value="6x6" selected>6 × 6 (18 pairs)</option>
          <option value="8x8" data-duo-only="true" style="display:none">8 × 8 (32 pairs)</option>
        </select>
      </div>
      <div class="control-group">
        <label for="difficulty" class="control-label">Difficulty</label>
        <select id="difficulty" class="select">
          <option value="relaxed">Relaxed</option>
          <option value="classic" selected>Classic</option>
          <option value="timed">Timed</option>
        </select>
      </div>
    </section>

    <section class="panel scoreboard" aria-live="polite">
      <div class="score-item current" id="p1Panel">
        <div class="score-title">Player 1</div>
        <div class="score-value" id="p1Score">0</div>
      </div>
      <div class="score-item" id="p2Panel">
        <div class="score-title">Player 2</div>
        <div class="score-value" id="p2Score">0</div>
      </div>
      <div class="score-meta">
        <div class="meta-badge" id="moves">Moves: 0</div>
        <div class="meta-badge" id="timer">Time: ∞</div>
        <div class="meta-badge" id="best">Best: —</div>
      </div>
    </section>

    <section class="panel board-wrap">
      <div id="board" class="board" role="grid" aria-label="Card board"></div>
    </section>
  </main>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <footer class="app-footer">
    <div class="container">
      <p class="muted">Tip: Consecutive rummy ranks in one turn grant a combo bonus. A matched pair keeps your turn!</p>
    </div>
  </footer>

  <script>
    // Seed best score in the client from the session store if present
    window.__BEST_SCORES__ = {};
  </script>
  <script src="assets/app.js"></script>
</body>
</html> 