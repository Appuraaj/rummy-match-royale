# Rummy Match Royale (PHP)

A rummy-themed memory match game built with plain PHP + vanilla JS. Flip rummy cards, find pairs, push your score with combo bonuses. Supports single-player and two-player alternating turns.

## Features
- Rummy-style deck (♠ ♥ ♦ ♣ with ranks A–K). Pairs are identical cards.
- Single-player and two-player modes.
- Combo bonus: multiple matches in a streak during the same turn increase points.
- Board sizes: 4×4 or 6×6.
- Difficulties: relaxed, classic, timed (shows a timer; adjust logic easily in `assets/app.js`).
- Local best score per mode/size/difficulty saved in browser storage.

## Run locally
- Requirements: Any web server with PHP 7.4+ (or PHP built-in server).
- From the project root, run the built-in server:

```bash
php -S localhost:8080 -t "memorycard game master"
```

Then visit `http://localhost:8080/index.php`.

Alternatively, place the folder on XAMPP/WAMP/Apache `htdocs` and open in your browser.

## Project structure
- `index.php`: App entry, markup, and layout.
- `assets/style.css`: UI styles and animations.
- `assets/app.js`: Game logic, deck generation, scoring, and UI wiring.
- `assets/logo.svg`: App logo.

## Customization
- Update colors and sizes in `assets/style.css` CSS variables.
- Adjust scoring rules (base points, combo) in `assets/app.js` `checkMatch()` and `applyScore()`.
- Add more board sizes by extending `#boardSize` in `index.php` and handling grid classes in CSS. 