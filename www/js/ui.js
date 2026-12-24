import { CONFIG } from './config.js';

const STORAGE_KEY = 'chromo_run_phase1_best_v1';

export class UI {
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.el = {
      hud: document.getElementById('hud'),
      timerBox: document.getElementById('timer-box'),
      timer: document.getElementById('hud-timer'),
      score: document.getElementById('hud-score'),
      mult: document.getElementById('hud-mult'),
      cans: document.getElementById('hud-cans'),
      cansBar: document.getElementById('hud-cans-bar'),
      speed: document.getElementById('hud-speed'),
      progressBar: document.getElementById('hud-progress-bar'),
      progressMarker: document.getElementById('hud-progress-marker'),

      invertBanner: document.getElementById('invert-banner'),
      invertTimer: document.getElementById('invert-timer'),
      invertBar: document.getElementById('invert-bar'),
      shieldBanner: document.getElementById('shield-banner'),
      shieldTimer: document.getElementById('shield-timer'),
      shieldBar: document.getElementById('shield-bar'),

      dashPct: document.getElementById('hud-dash-pct'),
      dashBar: document.getElementById('hud-dash-bar'),
      dashBtn: document.getElementById('btn-super-dash'),
      swipeHint: document.getElementById('swipe-hint'),
      calloutLayer: document.getElementById('callout-layer'),

      dashVignette: document.getElementById('dash-vignette'),
      invertVignette: document.getElementById('invert-vignette'),
      shieldVignette: document.getElementById('shield-vignette'),
      hitFlash: document.getElementById('hit-flash'),

      screenStart: document.getElementById('screen-start'),
      screenPause: document.getElementById('screen-pause'),
      screenVictory: document.getElementById('screen-victory'),
      screenGameover: document.getElementById('screen-gameover'),

      startBestScore: document.getElementById('start-best-score'),
      startBestTime: document.getElementById('start-best-time'),

      vicRank: document.getElementById('victory-rank'),
      vicScore: document.getElementById('vic-score'),
      vicTime: document.getElementById('vic-time'),
      vicCans: document.getElementById('vic-cans'),
      vicCloseCalls: document.getElementById('vic-closecalls'),
      vicSmashes: document.getElementById('vic-smashes'),
      vicMult: document.getElementById('vic-mult'),

      goReason: document.getElementById('go-reason'),
      goScore: document.getElementById('go-score'),
      goProgress: document.getElementById('go-progress'),
      goCans: document.getElementById('go-cans'),
      goCloseCalls: document.getElementById('go-closecalls'),

      soundOnIcon: document.getElementById('icon-sound-on'),
      soundOffIcon: document.getElementById('icon-sound-off'),
    };

    this._bindButtons();
    this.best = this._loadBest();
    this._renderBest();
  }

  _bindButtons() {
    document.getElementById('btn-start').addEventListener('click', () => this.callbacks.onStart());
    document.getElementById('btn-pause').addEventListener('click', () => this.callbacks.onPause());
    document.getElementById('btn-mute').addEventListener('click', () => this.callbacks.onMute());

    document.getElementById('btn-resume').addEventListener('click', () => this.callbacks.onResume());
    document.getElementById('btn-pause-restart').addEventListener('click', () => this.callbacks.onRestart());
    document.getElementById('btn-pause-menu').addEventListener('click', () => this.callbacks.onMenu());

    document.getElementById('btn-victory-restart').addEventListener('click', () => this.callbacks.onRestart());
    document.getElementById('btn-victory-menu').addEventListener('click', () => this.callbacks.onMenu());

    document.getElementById('btn-gameover-restart').addEventListener('click', () => this.callbacks.onRestart());
    document.getElementById('btn-gameover-menu').addEventListener('click', () => this.callbacks.onMenu());
  }

  _loadBest() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage access errors in restricted webviews
    }
    return { score: 0, bestRemainingTime: null };
  }

  saveRecord(score, remainingTime = null) {
    let changed = false;
    if (score > this.best.score) {
      this.best.score = score;
      changed = true;
    }
    if (remainingTime !== null && (this.best.bestRemainingTime === null || remainingTime > this.best.bestRemainingTime)) {
      this.best.bestRemainingTime = Number(remainingTime.toFixed(1));
      changed = true;
    }
    if (changed) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.best));
      } catch {
        // Ignore storage write errors
      }
      this._renderBest();
    }
  }

  _renderBest() {
    this.el.startBestScore.textContent = String(Math.floor(this.best.score)).padStart(6, '0');
    this.el.startBestTime.textContent =
      this.best.bestRemainingTime !== null ? `${this.best.bestRemainingTime.toFixed(1)}s` : '--.-s';
  }

  setMuted(muted) {
    this.el.soundOnIcon.classList.toggle('hidden', muted);
    this.el.soundOffIcon.classList.toggle('hidden', !muted);
  }

  setScreen(mode) {
    this.el.screenStart.classList.toggle('hidden', mode !== 'MENU');
    this.el.screenPause.classList.toggle('hidden', mode !== 'PAUSED');
    this.el.screenVictory.classList.toggle('hidden', mode !== 'VICTORY');
    this.el.screenGameover.classList.toggle('hidden', mode !== 'GAMEOVER');
    this.el.hud.classList.toggle('hidden', mode === 'MENU');

    if (mode !== 'PLAYING') {
      this.el.dashVignette.classList.remove('active');
      this.el.invertVignette.classList.remove('active');
      this.el.shieldVignette.classList.remove('active');
    }
  }

  clearCallouts() {
    this.el.calloutLayer.innerHTML = '';
    this.el.swipeHint.classList.remove('faded');
  }

  fadeSwipeHint() {
    this.el.swipeHint.classList.add('faded');
  }

  flashHit() {
    this.el.hitFlash.classList.add('active');
    setTimeout(() => this.el.hitFlash.classList.remove('active'), 150);
  }

  showCallout(text, variant = '') {
    const node = document.createElement('div');
    node.className = `callout-pop ${variant}`.trim();
    node.textContent = text;
    this.el.calloutLayer.appendChild(node);
    // Keep max 3 overlapping popups
    while (this.el.calloutLayer.children.length > 3) {
      this.el.calloutLayer.firstChild.remove();
    }
    setTimeout(() => node.remove(), 980);
  }

  updateHUD(state) {
    // Timer
    const t = Math.max(0, state.timeLeft);
    this.el.timer.textContent = t.toFixed(1);
    this.el.timerBox.classList.toggle('low-time', t <= 12 && t > 0);

    // Score & Multiplier
    this.el.score.textContent = String(Math.floor(state.score)).padStart(6, '0');
    this.el.mult.textContent = `x${state.multiplier}`;
    this.el.mult.classList.toggle('hot', state.multiplier >= 3);

    // Energy Cans progress toward 100-can shield
    const cansToShield = state.cansTowardShield;
    this.el.cans.textContent = `${cansToShield}/${CONFIG.CANS_FOR_SHIELD}`;
    this.el.cansBar.style.width = `${Math.min(100, (cansToShield / CONFIG.CANS_FOR_SHIELD) * 100)}%`;

    // Track progress & arcade KM/H speedometer
    const pct = Math.min(100, Math.max(0, state.progress * 100));
    this.el.progressBar.style.width = `${pct}%`;
    this.el.progressMarker.style.left = `${pct}%`;
    const kmh = Math.round(state.speed * 4.2);
    this.el.speed.textContent = `${kmh} KM/H`;

    // Dash Energy & Super Dash button state
    const dashPct = Math.round(state.dashEnergy);
    this.el.dashPct.textContent = `${dashPct}%`;
    this.el.dashBar.style.width = `${dashPct}%`;
    this.el.dashBar.classList.toggle('ready', state.canSuperDash);
    this.el.dashBar.classList.toggle('active', state.isSuperDashing);

    this.el.dashBtn.classList.toggle('ready', state.canSuperDash);
    this.el.dashBtn.classList.toggle('active', state.isSuperDashing);
    this.el.dashVignette.classList.toggle('active', state.isSuperDashing);

    // Comedic Trash Can Inverted Controls Banner
    if (state.trashTimer > 0) {
      this.el.invertBanner.classList.remove('hidden');
      this.el.invertVignette.classList.add('active');
      this.el.invertTimer.textContent = `${state.trashTimer.toFixed(1)}s`;
      this.el.invertBar.style.width = `${(state.trashTimer / CONFIG.TRASH_HEAD_DURATION) * 100}%`;
    } else {
      this.el.invertBanner.classList.add('hidden');
      this.el.invertVignette.classList.remove('active');
    }

    // Temporary Energy Shield Banner
    if (state.shieldTimer > 0) {
      this.el.shieldBanner.classList.remove('hidden');
      this.el.shieldVignette.classList.add('active');
      this.el.shieldTimer.textContent = `${state.shieldTimer.toFixed(1)}s`;
      this.el.shieldBar.style.width = `${(state.shieldTimer / CONFIG.SHIELD_DURATION) * 100}%`;
    } else {
      this.el.shieldBanner.classList.add('hidden');
      this.el.shieldVignette.classList.remove('active');
    }
  }

  showVictory(stats) {
    const score = Math.floor(stats.score);
    let rank = 'C';
    if (score >= 22000 && stats.timeLeft >= 18) rank = 'S';
    else if (score >= 16000) rank = 'A';
    else if (score >= 11000) rank = 'B';

    this.el.vicRank.textContent = rank;
    this.el.vicScore.textContent = score.toLocaleString('es-ES');
    this.el.vicTime.textContent = `${stats.timeLeft.toFixed(1)}s`;
    this.el.vicCans.textContent = String(stats.totalCans);
    this.el.vicCloseCalls.textContent = String(stats.closeCalls);
    this.el.vicSmashes.textContent = String(stats.smashes);
    this.el.vicMult.textContent = `x${stats.maxMultiplier}`;

    this.saveRecord(score, stats.timeLeft);
    this.setScreen('VICTORY');
  }

  showGameOver(stats) {
    const score = Math.floor(stats.score);
    this.el.goReason.textContent = stats.reason;
    this.el.goScore.textContent = score.toLocaleString('es-ES');
    this.el.goProgress.textContent = `${Math.round(stats.progress * 100)}%`;
    this.el.goCans.textContent = String(stats.totalCans);
    this.el.goCloseCalls.textContent = String(stats.closeCalls);

    this.saveRecord(score, null);
    this.setScreen('GAMEOVER');
  }
}
