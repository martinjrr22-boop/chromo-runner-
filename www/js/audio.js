// Lightweight Web Audio API retro-arcade synthesizer (zero external asset downloads)
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.canStreak = 0;
    this.lastCanTime = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(type, freqStart, freqEnd, duration, gainPeak = 0.14, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, gainPeak = 0.16, filterFreq = 1200) {
    if (this.muted || !this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playLane() {
    this._tone('triangle', 260, 420, 0.075, 0.09);
  }

  playJump(isDouble = false) {
    if (isDouble) {
      this._tone('square', 420, 880, 0.14, 0.1);
      this._tone('sine', 640, 1180, 0.14, 0.08, 0.04);
    } else {
      this._tone('triangle', 240, 560, 0.13, 0.12);
    }
  }

  playSlide() {
    this._noise(0.16, 0.12, 950);
    this._tone('sawtooth', 220, 110, 0.14, 0.06);
  }

  playCan() {
    const now = performance.now();
    if (now - this.lastCanTime < 650) {
      this.canStreak = Math.min(10, this.canStreak + 1);
    } else {
      this.canStreak = 0;
    }
    this.lastCanTime = now;
    const base = 580 + this.canStreak * 48;
    this._tone('sine', base, base * 1.32, 0.09, 0.11);
    this._tone('triangle', base * 1.5, base * 1.8, 0.07, 0.06, 0.025);
  }

  playCloseCall() {
    this._tone('sawtooth', 620, 1280, 0.14, 0.11);
    this._tone('sine', 960, 1680, 0.18, 0.1, 0.04);
    this._noise(0.08, 0.09, 3200);
  }

  playSuperDash() {
    this._tone('sawtooth', 160, 740, 0.28, 0.15);
    this._tone('square', 320, 980, 0.22, 0.1, 0.05);
    this._noise(0.24, 0.14, 1800);
  }

  playSmash() {
    this._noise(0.22, 0.24, 900);
    this._tone('sawtooth', 240, 68, 0.2, 0.16);
    this._tone('square', 520, 820, 0.12, 0.09, 0.04);
  }

  playTrashBonk() {
    // Comic metallic hollow clang + descending dizzy wobble
    this._tone('square', 310, 175, 0.14, 0.15);
    this._tone('triangle', 620, 290, 0.22, 0.12, 0.03);
    this._tone('sine', 440, 260, 0.16, 0.1, 0.14);
    this._tone('sine', 340, 480, 0.14, 0.09, 0.26);
  }

  playShieldActivate() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._tone('triangle', f, f * 1.03, 0.16, 0.13, i * 0.055);
    });
  }

  playShieldBreak() {
    this._noise(0.22, 0.18, 2200);
    this._tone('sawtooth', 780, 210, 0.25, 0.14);
  }

  playCrash() {
    this._noise(0.32, 0.24, 520);
    this._tone('sawtooth', 190, 45, 0.35, 0.18);
    this._tone('square', 130, 40, 0.3, 0.14, 0.04);
  }

  playCountdownTick() {
    this._tone('square', 880, 880, 0.06, 0.07);
  }

  playVictory() {
    // Classic bright arcade victory fanfare
    const melody = [
      [523.25, 0.0, 0.12],
      [659.25, 0.11, 0.12],
      [783.99, 0.22, 0.12],
      [1046.5, 0.34, 0.32],
      [783.99, 0.56, 0.12],
      [1046.5, 0.68, 0.45],
    ];
    for (const [freq, delay, dur] of melody) {
      this._tone('square', freq, freq, dur, 0.11, delay);
      this._tone('triangle', freq * 0.5, freq * 0.5, dur, 0.09, delay);
    }
  }
}
