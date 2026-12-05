const AUTO_INTERVAL_MS = 8500;
const FADE_MS = 180;
const IDLE_HIDE_MS = 2000;
const SWIPE_THRESHOLD_PX = 45;

const els = {
  app: document.getElementById('app'),
  stage: document.getElementById('stage'),
  bodyWrap: document.querySelector('.frag-body-wrap'),
  title: document.getElementById('frag-title'),
  source: document.getElementById('frag-source'),
  text: document.getElementById('frag-text'),
  notes: document.getElementById('frag-notes'),
  controlsBar: document.querySelector('.controls-bar'),
  toggleAuto: document.getElementById('toggle-auto'),
  toggleMode: document.getElementById('toggle-mode'),
  progressFill: document.getElementById('progress-fill'),
};

let fragments = [];
let currentIndex = 0;
let autoEnabled = true;
let flatMode = false;
let cycleTimer = null;
let progressRaf = null;
let cycleStartedAt = 0;
let idleTimer = null;
let touchStartX = 0;
let touchStartY = 0;
let lastSwipeAt = 0;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function fitFlatModeText() {
  if (!flatMode) return;

  let low = 8;
  let high = 120;
  let best = low;

  for (let i = 0; i < 12; i += 1) {
    const mid = (low + high) / 2;
    els.app.style.setProperty('--flat-font-size', `${mid.toFixed(2)}px`);

    const fitsHeight = els.app.scrollHeight <= els.app.clientHeight;
    const fitsWidth = els.app.scrollWidth <= els.app.clientWidth;

    if (fitsHeight && fitsWidth) {
      best = mid;
      low = mid;
    } else {
      high = mid;
    }
  }

  els.app.style.setProperty('--flat-font-size', `${Math.floor(best * 10) / 10}px`);
}

function fitDefaultModeText() {
  if (flatMode) return;

  let low = 4;
  let high = 120;
  let best = low;

  for (let i = 0; i < 12; i += 1) {
    const mid = (low + high) / 2;
    els.app.style.setProperty('--default-text-size', `${mid.toFixed(2)}px`);

    const fitsHeight =
      els.bodyWrap.scrollHeight <= els.bodyWrap.clientHeight &&
      els.app.scrollHeight <= els.app.clientHeight;
    const fitsWidth =
      els.bodyWrap.scrollWidth <= els.bodyWrap.clientWidth &&
      els.app.scrollWidth <= els.app.clientWidth;

    if (fitsHeight && fitsWidth) {
      best = mid;
      low = mid;
    } else {
      high = mid;
    }
  }

  els.app.style.setProperty('--default-text-size', `${Math.floor(best * 10) / 10}px`);
}

function fitText() {
  if (flatMode) {
    fitFlatModeText();
  } else {
    fitDefaultModeText();
  }
}

function renderFragment(frag) {
  els.title.textContent = frag.title || '';
  els.source.textContent = frag.source || '';
  els.text.textContent = frag.text || '';
  els.text.classList.toggle('is-prose', frag.category === 'mathematical_prose');
  els.notes.textContent = frag.notes || '';
  fitText();
}

function showFragment(nextIndex, { reshuffleOnWrap = false } = {}) {
  if (!fragments.length) return;

  if (reshuffleOnWrap && nextIndex >= fragments.length) {
    fragments = shuffle(fragments);
    currentIndex = 0;
  } else {
    currentIndex = (nextIndex + fragments.length) % fragments.length;
  }

  els.stage.classList.add('is-fading');
  window.setTimeout(() => {
    renderFragment(fragments[currentIndex]);
    els.stage.classList.remove('is-fading');
  }, FADE_MS);

  resetAutoTimer();
}

function updateProgress() {
  if (!autoEnabled) {
    els.progressFill.style.width = '0%';
    return;
  }
  const elapsed = performance.now() - cycleStartedAt;
  const pct = Math.min(100, (elapsed / AUTO_INTERVAL_MS) * 100);
  els.progressFill.style.width = `${pct}%`;

  if (pct < 100) {
    progressRaf = requestAnimationFrame(updateProgress);
  }
}

function resetAutoTimer() {
  if (cycleTimer) {
    clearTimeout(cycleTimer);
    cycleTimer = null;
  }
  if (progressRaf) {
    cancelAnimationFrame(progressRaf);
    progressRaf = null;
  }

  if (!autoEnabled || !fragments.length) {
    els.progressFill.style.width = '0%';
    return;
  }

  cycleStartedAt = performance.now();
  progressRaf = requestAnimationFrame(updateProgress);
  cycleTimer = window.setTimeout(() => {
    showFragment(currentIndex + 1, { reshuffleOnWrap: true });
  }, AUTO_INTERVAL_MS);
}

function setAutoMode(enabled) {
  autoEnabled = enabled;
  els.toggleAuto.textContent = autoEnabled ? 'AUTO: ON' : 'AUTO: OFF';
  els.toggleAuto.setAttribute('aria-pressed', String(autoEnabled));
  els.toggleAuto.classList.toggle('is-paused', !autoEnabled);
  resetAutoTimer();
}

function reshuffleNow() {
  if (!fragments.length) return;
  fragments = shuffle(fragments);
  showFragment(0);
}

function toggleDisplayMode() {
  flatMode = !flatMode;
  els.app.classList.toggle('mode-flat', flatMode);
  els.toggleMode.textContent = flatMode ? 'MODE: FLAT' : 'MODE: DEFAULT';
  els.toggleMode.setAttribute('aria-pressed', String(flatMode));
  if (flatMode) {
    els.app.style.removeProperty('--default-text-size');
    fitFlatModeText();
  } else {
    els.app.style.removeProperty('--flat-font-size');
    fitDefaultModeText();
  }
}

function revealControls() {
  els.controlsBar.classList.add('is-visible');
  if (idleTimer) {
    clearTimeout(idleTimer);
  }
  idleTimer = window.setTimeout(() => {
    els.controlsBar.classList.remove('is-visible');
  }, IDLE_HIDE_MS);
}

function bindEvents() {
  window.addEventListener('mousemove', revealControls, { passive: true });
  window.addEventListener(
    'touchstart',
    (event) => {
      revealControls();
      if (event.touches.length === 1) {
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
      }
    },
    { passive: true },
  );
  window.addEventListener(
    'touchend',
    (event) => {
      if (event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        lastSwipeAt = Date.now();
        if (dx < 0) {
          showFragment(currentIndex + 1, { reshuffleOnWrap: true });
        } else {
          showFragment(currentIndex - 1);
        }
      }
    },
    { passive: true },
  );
  document.addEventListener('mouseleave', () => {
    if (idleTimer) {
      clearTimeout(idleTimer);
    }
    els.controlsBar.classList.remove('is-visible');
  });

  window.addEventListener('resize', fitText);

  els.toggleAuto.addEventListener('click', () => {
    revealControls();
    setAutoMode(!autoEnabled);
  });

  els.toggleMode.addEventListener('click', () => {
    revealControls();
    toggleDisplayMode();
  });

  els.stage.addEventListener('click', () => {
    if (Date.now() - lastSwipeAt < 350) return;
    showFragment(currentIndex + 1, { reshuffleOnWrap: true });
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      showFragment(currentIndex + 1, { reshuffleOnWrap: true });
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showFragment(currentIndex - 1);
    } else if (event.key === 'p' || event.key === 'P') {
      event.preventDefault();
      setAutoMode(!autoEnabled);
    } else if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      reshuffleNow();
    } else if (event.key === 'm' || event.key === 'M') {
      event.preventDefault();
      toggleDisplayMode();
    }
  });
}

async function init() {
  bindEvents();

  try {
    const response = await fetch('./reimannHypothesis');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Empty or invalid fragment dataset.');
    }

    fragments = shuffle(data);
    currentIndex = 0;
    renderFragment(fragments[currentIndex]);
    setAutoMode(true);
  } catch (err) {
    els.title.textContent = 'Unable to load proof fragments';
    els.source.textContent = 'reimannHypothesis';
    els.text.classList.add('is-prose');
    els.text.textContent =
      `Error: ${err.message}. Serve this directory over HTTP (for example: python3 -m http.server 8000) so the browser can fetch ./reimannHypothesis.`;
    setAutoMode(false);
  }
}

init();
