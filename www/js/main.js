import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Engine } from './engine.js';
import { Player } from './player.js';
import { Level } from './level.js';
import { Controls } from './controls.js';
import { UI } from './ui.js';
import { SoundEngine } from './audio.js';

class ChromoRunGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.viewport = document.getElementById('game-viewport');

    this.engine = new Engine(this.canvas);
    this.player = new Player(this.engine.scene);
    this.level = new Level(this.engine.scene);
    this.audio = new SoundEngine();

    this.ui = new UI({
      onStart: () => this.startGame(),
      onPause: () => this.togglePause(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.startGame(),
      onMenu: () => this.goToMenu(),
      onMute: () => this.toggleMute(),
    });

    this.controls = new Controls(this.viewport, document.getElementById('btn-super-dash'), {
      onAnyInteraction: () => this.audio.unlock(),
      onMove: (dir) => this.handleMove(dir),
      onJump: () => this.handleJump(),
      onSlide: () => this.handleSlide(),
      onSuperDash: () => this.handleSuperDash(),
      onPauseToggle: () => this.togglePause(),
      onMuteToggle: () => this.toggleMute(),
      onQuickAction: () => {
        if (this.mode === 'MENU' || this.mode === 'GAMEOVER' || this.mode === 'VICTORY') {
          this.startGame();
        }
      },
    });

    // Core game state
    this.mode = 'MENU'; // MENU | PLAYING | PAUSED | VICTORY_ANIM | VICTORY | GAMEOVER
    this.timeElapsed = 0;
    this.lastFrameTime = performance.now();
    this.victoryAnimTimer = 0;
    this.lastCountdownSec = -1;
    this.hitstopTimer = 0;

    this._resetRunStats();
    this.ui.setScreen('MENU');

    // Expose read-only debug hook for automated QA verification
    window.__CHROMO_RUN__ = this;

    window.addEventListener('resize', () => this.engine.resize());
    window.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode === 'PLAYING') {
        this.pauseGame();
      }
    });

    this._loop(performance.now());
  }

  _resetRunStats() {
    this.timeLeft = CONFIG.TIME_LIMIT;
    this.score = 0;
    this.multiplier = 1;
    this.maxMultiplier = 1;
    this.multiplierTimer = 0;
    this.totalCans = 0;
    this.cansTowardShield = 0;
    this.closeCalls = 0;
    this.smashes = 0;
    this.closeCallCooldown = 0;
    this.lastCountdownSec = 10;
    this.victoryAnimTimer = 0;
    this.hitstopTimer = 0;
  }

  startGame() {
    this.audio.unlock();
    this._resetRunStats();
    this.player.reset();
    this.level.reset();
    this.engine.clearParticles();
    this.ui.clearCallouts();

    this.mode = 'PLAYING';
    this.ui.setScreen('PLAYING');
    this._syncHUD();

    // Fade touch legend gently after player is moving
    clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => this.ui.fadeSwipeHint(), 4500);
  }

  goToMenu() {
    this._resetRunStats();
    this.player.reset();
    this.level.reset();
    this.engine.clearParticles();
    this.ui.clearCallouts();
    this.mode = 'MENU';
    this.ui.setScreen('MENU');
  }

  pauseGame() {
    if (this.mode !== 'PLAYING') return;
    this.mode = 'PAUSED';
    this.ui.setScreen('PAUSED');
  }

  resumeGame() {
    if (this.mode !== 'PAUSED') return;
    this.mode = 'PLAYING';
    this.lastFrameTime = performance.now();
    this.ui.setScreen('PLAYING');
  }

  togglePause() {
    if (this.mode === 'PLAYING') this.pauseGame();
    else if (this.mode === 'PAUSED') this.resumeGame();
  }

  toggleMute() {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.ui.setMuted(muted);
  }

  handleMove(dir) {
    if (this.mode !== 'PLAYING') return;
    if (this.player.moveLane(dir)) {
      this.audio.playLane();
    }
  }

  handleJump() {
    if (this.mode !== 'PLAYING') return;
    const jumpType = this.player.jump();
    if (jumpType > 0) {
      this.audio.playJump(jumpType === 2);
      if (jumpType === 2) {
        this.engine.spawnSparks(
          new THREE.Vector3(this.player.x, this.player.y + 0.4, this.player.z),
          10,
          0x24e5ff,
          6
        );
      }
    }
  }

  handleSlide() {
    if (this.mode !== 'PLAYING') return;
    if (this.player.slide()) {
      this.audio.playSlide();
    }
  }

  handleSuperDash() {
    if (this.mode !== 'PLAYING') return;
    if (this.player.activateSuperDash()) {
      this.audio.playSuperDash();
      this.engine.addShake(0.32, 0.24);
      this.engine.spawnSparks(
        new THREE.Vector3(this.player.x, this.player.y + 1.0, this.player.z + 0.5),
        18,
        0x24e5ff,
        10
      );
      this.ui.showCallout('⚡ SUPER DASH!', 'smash');
    }
  }

  _triggerCloseCall(obs) {
    if (this.closeCallCooldown > 0) return;
    this.closeCallCooldown = CONFIG.CLOSE_CALL_COOLDOWN;
    this.closeCalls++;

    this.multiplier = Math.min(CONFIG.MULTIPLIER_MAX, this.multiplier + 1);
    this.maxMultiplier = Math.max(this.maxMultiplier, this.multiplier);
    this.multiplierTimer = CONFIG.MULTIPLIER_DECAY_TIME;

    const pts = CONFIG.SCORE_CLOSE_CALL * this.multiplier;
    this.score += pts;
    this.player.addDashEnergy(CONFIG.DASH_CLOSE_CALL_ENERGY);

    // Electric spark burst between Chromo and the dodged obstacle!
    const sparkOrigin = new THREE.Vector3(
      (this.player.x + obs.x) * 0.5,
      this.player.y + 1.0,
      this.player.z - 0.3
    );
    this.engine.spawnSparks(sparkOrigin, 20, 0xffd147, 11);
    this.engine.addShake(0.18, 0.14);
    this.audio.playCloseCall();
    this.ui.showCallout(`CLOSE-CALL! +${pts} • x${this.multiplier}`, 'closecall');
  }

  _handleFatalCollision(obs, reason = 'IMPACTO DETECTADO') {
    if (this.player.invulnTimer > 0) return;

    // Temporary Energy Shield (100 cans) absorbs the collision!
    if (this.player.hasShield) {
      this.player.consumeShield();
      obs.active = false;
      obs.mesh.visible = false;
      this.engine.spawnShatter(new THREE.Vector3(obs.x, 1.2, obs.z), 20, 0x24e5ff);
      this.engine.addShake(0.45, 0.28);
      this.audio.playShieldBreak();
      this.ui.showCallout('¡ESCUDO ABSORBIÓ EL IMPACTO!', 'shield');
      return;
    }

    // Instant Game Over
    this.audio.playCrash();
    this.ui.flashHit();
    this.engine.addShake(0.6, 0.38);
    this.engine.spawnSparks(
      new THREE.Vector3(this.player.x, this.player.y + 1.0, this.player.z),
      26,
      0xff364c,
      13
    );

    this.mode = 'GAMEOVER';
    this.ui.showGameOver({
      reason,
      score: this.score,
      progress: Math.min(1, Math.abs(this.player.z) / CONFIG.LEVEL_LENGTH),
      totalCans: this.totalCans,
      closeCalls: this.closeCalls,
    });
  }

  _triggerVictory() {
    this.mode = 'VICTORY_ANIM';
    this.victoryAnimTimer = 0;
    this.player.z = -CONFIG.LEVEL_LENGTH + 2.4;
    this.engine.victoryAngle = 0.25;

    // Time remaining arcade bonus
    const timeBonus = Math.round(this.timeLeft * CONFIG.SCORE_TIME_BONUS_PER_SEC);
    this.score += timeBonus;

    this.audio.playVictory();
    this.ui.showCallout(`¡META! BONO +${timeBonus}`, 'shield');

    // Erupt celebratory confetti & chrome sparks from the Vending Station!
    const ventOrigin = new THREE.Vector3(0, 3.2, -CONFIG.LEVEL_LENGTH - 5.2);
    this.engine.spawnConfetti(ventOrigin, 44);
    this.engine.spawnSparks(new THREE.Vector3(0, 2.2, -CONFIG.LEVEL_LENGTH - 4.8), 24, 0x24e5ff, 12);
    this._syncHUD();
  }

  _checkCollisionsAndCollectibles() {
    const px = this.player.x;
    const pyMin = this.player.y;
    const pyMax = this.player.y + this.player.height;
    const pz = this.player.z;
    const pHalfW = CONFIG.PLAYER_HALF_WIDTH;
    const pHalfD = 0.45;

    // 1. Energy Cans pickup
    for (const c of this.level.cans) {
      if (c.collected) continue;
      if (Math.abs(c.z - pz) > 1.55) continue;
      if (Math.abs(c.x - px) > 1.15) continue;
      if (c.y < pyMin - 0.55 || c.y > pyMax + 0.65) continue;

      c.collected = true;
      c.mesh.visible = false;
      this.totalCans++;
      this.cansTowardShield++;
      this.score += CONFIG.SCORE_CAN * this.multiplier;
      this.player.addDashEnergy(CONFIG.DASH_CAN_ENERGY);
      this.audio.playCan();

      if (this.cansTowardShield >= CONFIG.CANS_FOR_SHIELD) {
        this.cansTowardShield -= CONFIG.CANS_FOR_SHIELD;
        this.player.activateShield();
        this.audio.playShieldActivate();
        this.engine.spawnSparks(new THREE.Vector3(px, pyMin + 1.1, pz), 26, 0x24e5ff, 10);
        this.ui.showCallout('◈ ¡100 LATAS! ESCUDO ACTIVADO', 'shield');
      }
    }

    // 2. Obstacles & Close-Call evaluation
    for (const obs of this.level.obstacles) {
      if (!obs.active) continue;

      // Broad-phase Z culling
      const dz = obs.z - pz;
      if (dz < -8 || dz > 10) continue;

      const overlapZ = Math.abs(dz) < obs.halfDepth + pHalfD;
      const overlapX = Math.abs(obs.x - px) < obs.halfWidth + pHalfW;
      const overlapY = pyMax > obs.minY && pyMin < obs.maxY;

      if (overlapZ && overlapX && overlapY) {
        // === COMEDIC TRASH CAN TRAP ===
        if (obs.type === 'trashcan') {
          if (this.player.isSuperDashing) {
            // Super Dash punts the trash can flying!
            this.level.puntObstacle(obs);
            const pts = CONFIG.SCORE_TRASH_PUNT * this.multiplier;
            this.score += pts;
            this.audio.playSmash();
            this.engine.addShake(0.24, 0.16);
            this.engine.spawnSparks(new THREE.Vector3(obs.x, 0.8, obs.z), 14, 0xb8ff2c, 10);
            this.ui.showCallout(`¡BOTE VOLANDO! +${pts}`, 'trap');
          } else {
            // Glancing or direct hit jams the trash can onto Chromo's head for 4s!
            obs.active = false;
            obs.mesh.visible = false;
            this.player.applyTrashCanTrap();
            this.audio.playTrashBonk();
            this.engine.addShake(0.34, 0.25);
            this.engine.spawnSparks(new THREE.Vector3(px, pyMin + 1.8, pz), 16, 0xb8ff2c, 8);
            this.ui.showCallout('¡BOTE EN LA CABEZA! ⇄ INVERTIDO', 'trap');
          }
          continue;
        }

        // === SUPER DASH SMASHING ===
        if (this.player.isSuperDashing && (obs.type === 'fragile' || obs.type === 'low')) {
          obs.active = false;
          obs.mesh.visible = false;
          this.smashes++;
          const pts = CONFIG.SCORE_SMASH * this.multiplier;
          this.score += pts;
          this.hitstopTimer = 0.032; // Crisp arcade impact freeze frame!
          this.engine.addShake(0.42, 0.24);
          this.engine.spawnShatter(
            new THREE.Vector3(obs.x, 1.1, obs.z),
            24,
            obs.type === 'fragile' ? 0xff9b21 : 0xff364c
          );
          this.audio.playSmash();
          this.ui.showCallout(`¡SMASH! +${pts}`, 'smash');
          continue;
        }

        // === LETHAL IMPACT ===
        const label =
          obs.type === 'fragile'
            ? 'MURO FRÁGIL (USA SUPER DASH)'
            : obs.type === 'overhead'
            ? 'IMPACTO CON VIGA (USA BARRIDA)'
            : 'IMPACTO CON OBSTÁCULO';
        this._handleFatalCollision(obs, label);
        return;
      }

      // === CLOSE-CALL DETECTION ===
      // Triggered the moment Chromo passes right past a solid obstacle without hitting it!
      if (!obs.closeCallChecked && dz > obs.halfDepth * 0.65 && dz < obs.halfDepth + 2.2) {
        obs.closeCallChecked = true;

        const lateralGap = Math.abs(obs.x - px) - (obs.halfWidth + pHalfW);
        const verticalClearOver = pyMin - obs.maxY;
        const verticalClearUnder = obs.minY - pyMax;

        const nearSide = lateralGap >= 0 && lateralGap <= CONFIG.CLOSE_CALL_LATERAL_MARGIN && overlapY;
        const nearJumpOver =
          overlapX && verticalClearOver >= 0 && verticalClearOver <= CONFIG.CLOSE_CALL_VERTICAL_MARGIN;
        const nearSlideUnder =
          obs.type === 'overhead' &&
          overlapX &&
          verticalClearUnder >= 0 &&
          verticalClearUnder <= 0.55;

        if (nearSide || nearJumpOver || nearSlideUnder) {
          this._triggerCloseCall(obs);
        }
      }
    }
  }

  _syncHUD() {
    const progress = Math.min(1, Math.abs(this.player.z) / CONFIG.LEVEL_LENGTH);
    this.ui.updateHUD({
      timeLeft: this.timeLeft,
      score: this.score,
      multiplier: this.multiplier,
      cansTowardShield: this.cansTowardShield,
      progress,
      speed: this.player.speed,
      dashEnergy: this.player.dashEnergy,
      canSuperDash: this.player.canSuperDash,
      isSuperDashing: this.player.isSuperDashing,
      trashTimer: this.player.trashTimer,
      shieldTimer: this.player.shieldTimer,
    });
  }

  _update(dt) {
    this.timeElapsed += dt;

    if (this.mode === 'PAUSED') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.engine.updateParticles(dt * 0.35);
      return;
    }

    if (this.mode === 'PLAYING') {
      // Countdown clock
      this.timeLeft -= dt;
      if (this.timeLeft <= 10 && this.timeLeft > 0) {
        const sec = Math.ceil(this.timeLeft);
        if (sec < this.lastCountdownSec) {
          this.lastCountdownSec = sec;
          this.audio.playCountdownTick();
        }
      }
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.audio.playCrash();
        this.mode = 'GAMEOVER';
        this.ui.showGameOver({
          reason: '¡TIEMPO AGOTADO!',
          score: this.score,
          progress: Math.min(1, Math.abs(this.player.z) / CONFIG.LEVEL_LENGTH),
          totalCans: this.totalCans,
          closeCalls: this.closeCalls,
        });
        this._syncHUD();
        return;
      }

      // Multiplier decay timer
      if (this.multiplier > 1) {
        this.multiplierTimer -= dt;
        if (this.multiplierTimer <= 0) {
          this.multiplier = Math.max(1, this.multiplier - 1);
          this.multiplierTimer = CONFIG.MULTIPLIER_DECAY_TIME * 0.7;
        }
      }
      if (this.closeCallCooldown > 0) {
        this.closeCallCooldown -= dt;
      }

      const prevZ = this.player.z;
      this.player.update(dt, this.mode);
      const moved = Math.max(0, prevZ - this.player.z);
      this.score += moved * CONFIG.SCORE_DISTANCE_RATE * this.multiplier * 0.12;

      this.level.update(dt, this.timeElapsed, this.player.z);
      this._checkCollisionsAndCollectibles();

      // Finish line reached!
      if (this.mode === 'PLAYING' && this.player.z <= -CONFIG.LEVEL_LENGTH + 2.0) {
        this._triggerVictory();
      }

      this._syncHUD();
    } else if (this.mode === 'VICTORY_ANIM') {
      this.victoryAnimTimer += dt;
      this.player.update(dt, this.mode);
      this.level.update(dt, this.timeElapsed, this.player.z);
      if (this.victoryAnimTimer > 1.1 && !this.level.victoryBurstDone) {
        this.level.victoryBurstDone = true;
        this.engine.spawnConfetti(new THREE.Vector3(0, 4.5, -CONFIG.LEVEL_LENGTH - 5.2), 36);
      }
      if (this.victoryAnimTimer >= 2.65) {
        this.mode = 'VICTORY';
        this.ui.showVictory({
          score: this.score,
          timeLeft: this.timeLeft,
          totalCans: this.totalCans,
          closeCalls: this.closeCalls,
          smashes: this.smashes,
          maxMultiplier: this.maxMultiplier,
        });
      }
    } else {
      // MENU, VICTORY, GAMEOVER keep background animation alive
      this.player.update(dt, this.mode);
      this.level.update(dt, this.timeElapsed, this.player.z);
    }

    this.engine.updateParticles(dt);
    this.engine.updateCamera(dt, this.mode, this.player, this.timeElapsed);
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    this._update(dt);
    this.engine.render();
  }
}

new ChromoRunGame();
