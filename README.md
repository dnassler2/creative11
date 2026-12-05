# Riemann Hypothesis — Proof Fragments

A minimal, fullscreen creative coding experiment that cycles through 25 formal and expository fragments related to the Riemann Hypothesis in pure black-and-white monospace typography.

## Features

- **Fullscreen Monochrome Display**: `100vw × 100dvh` layout with a `#000000` background, `#ffffff` text, and a monospace font stack.
- **Randomized Auto-Cycling**: Shuffles all 25 fragments on load (and on wrap-around) using Fisher–Yates, advancing automatically every 8.5 seconds.
- **Zero-Footprint Controls Overlay**: The bottom progress bar and keyboard hint overlay stay out of document flow (`position: fixed`), appearing on mouse movement and fading out after 2 seconds of inactivity.
- **Zero Dependencies**: Built with vanilla HTML, CSS, and JavaScript reading directly from `reimannHypothesis`.

## Controls

| Input | Action |
| --- | --- |
| `Click` / `Tap` / `Swipe ←` / `→` / `Space` / `Enter` | Next fragment |
| `Swipe →` / `←` | Previous fragment |
| `P` / `AUTO` button | Toggle auto-cycle on/off |
| `R` | Reshuffle fragments |
| `M` / `MODE` button | Toggle alternate flat display mode |

## Running Locally

Because the app loads `./reimannHypothesis` with `fetch()`, serve the directory over HTTP rather than opening `index.html` directly via `file://`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Project Structure

```text
.
├── index.html          # Fullscreen HTML5 shell
├── styles.css          # Black/white monospace layout and idle overlay styles
├── app.js              # Fragment loader, Fisher–Yates shuffle, and cycling engine
├── reimannHypothesis   # JSON dataset of 25 proof fragments
└── README.md
```
