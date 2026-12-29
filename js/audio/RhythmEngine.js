import { GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Pure timing evaluation helper (also usable in unit tests without Web Audio).
 * @param {number} signedOffsetMs Signed offset from the nearest beat in milliseconds.
 * @param {number} [perfectMs=70]
 * @param {number} [goodMs=150]
 * @returns {{ rating: "PERFECT" | "GOOD" | "MISS", offsetMs: number, absOffsetMs: number }}
 */
export function classifyTimingOffset(
  signedOffsetMs,
  perfectMs = GAME_CONFIG.rhythm.perfectMs,
  goodMs = GAME_CONFIG.rhythm.goodMs
) {
  const absOffsetMs = Math.abs(signedOffsetMs);
  let rating = "MISS";
  if (absOffsetMs <= perfectMs) {
    rating = "PERFECT";
  } else if (absOffsetMs <= goodMs) {
    rating = "GOOD";
  }
  return { rating, offsetMs: signedOffsetMs, absOffsetMs };
}

/**
 * RhythmEngine — Web Audio API beat synthesizer and authoritative clock source.
 *
 * Uses AudioContext.currentTime as the single source of truth for:
 * - Sample-accurate lookahead scheduling of kick, snare, hi-hat & neon bass pulse
 * - Beat index, beat interval, and fractional beat phase (0..1)
 * - Pause/resume synchronization via AudioContext suspend/resume
 * - Perfect (±70ms), Good (±150ms), and Miss timing judgements
 */
export class RhythmEngine {
  /**
   * @param {Object} [options]
   * @param {number} [options.bpm=80]
   */
  constructor({ bpm = 80 } = {}) {
    this.bpm = bpm;
    this.secondsPerBeat = 60 / bpm;

    this.perfectMs = GAME_CONFIG.rhythm.perfectMs;
    this.goodMs = GAME_CONFIG.rhythm.goodMs;
    this.scheduleAheadTime = GAME_CONFIG.rhythm.scheduleAheadTime;
    this.schedulerIntervalMs = GAME_CONFIG.rhythm.schedulerIntervalMs;

    this.ctx = null;
    this.masterGain = null;
    this.musicVolume = GAME_CONFIG.rhythm.masterVolume;
    this.sfxVolume = 0.45;
    this.noiseBuffer = null;

    this.isPlaying = false;
    this.isPaused = false;
    this.startTime = 0;       // AudioContext time corresponding to beat 0
    this.nextBeatTime = 0;    // AudioContext time of the next scheduled beat
    this.scheduledBeat = 0;   // Integer beat counter for scheduler
    this._timerId = null;

    // Last observed beat index for optional UI/visual beat events
    this.lastBeatIndex = -1;
    this._beatListeners = new Set();
  }

  /**
   * Must be called inside a user interaction handler (click/keydown/touch).
   */
  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.musicVolume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this._createNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    }
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
  }

  onBeat(listener) {
    this._beatListeners.add(listener);
    return () => this._beatListeners.delete(listener);
  }

  setBpm(bpm) {
    const safeBpm = Math.max(40, Math.min(240, Number(bpm) || 80));
    if (safeBpm === this.bpm) return;

    // Preserve phase if currently running
    if (this.ctx && this.isPlaying) {
      const state = this.getBeatState();
      this.bpm = safeBpm;
      this.secondsPerBeat = 60 / safeBpm;
      const now = this.ctx.currentTime;
      const currentBeatFloat = state.beatIndex + state.beatPhase;
      this.startTime = now - currentBeatFloat * this.secondsPerBeat;
      this.scheduledBeat = state.beatIndex + 1;
      this.nextBeatTime = this.startTime + this.scheduledBeat * this.secondsPerBeat;
    } else {
      this.bpm = safeBpm;
      this.secondsPerBeat = 60 / safeBpm;
    }
  }

  /**
   * Starts (or restarts) the beat clock from beat 0.
   */
  start(bpm) {
    if (typeof bpm === "number") {
      this.bpm = Math.max(40, Math.min(240, bpm));
      this.secondsPerBeat = 60 / this.bpm;
    }

    const ctx = this.ensureContext();
    this._stopScheduler();

    this.isPlaying = true;
    this.isPaused = false;
    this.scheduledBeat = 0;
    this.lastBeatIndex = -1;

    if (ctx) {
      // Slight lead-in so beat 0 is scheduled cleanly on the hardware clock
      this.startTime = ctx.currentTime + 0.05;
      this.nextBeatTime = this.startTime;
      this._startScheduler();
    }
  }

  /**
   * Suspends the AudioContext so audio and beat phase freeze together.
   */
  pause() {
    if (!this.isPlaying || this.isPaused) return;
    this.isPaused = true;
    this._stopScheduler();
    if (this.ctx && this.ctx.state === "running") {
      this.ctx.suspend().catch(() => {});
    }
  }

  /**
   * Resumes the suspended AudioContext from the exact paused beat position.
   */
  resume() {
    if (!this.isPlaying || !this.isPaused) return;
    this.isPaused = false;
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this._startScheduler();
  }

  stop() {
    this.isPlaying = false;
    this.isPaused = false;
    this._stopScheduler();
    this.scheduledBeat = 0;
    this.lastBeatIndex = -1;
  }

  /**
   * Returns the authoritative beat state computed from AudioContext.currentTime.
   */
  getBeatState() {
    if (!this.ctx || !this.isPlaying) {
      return {
        isActive: false,
        bpm: this.bpm,
        secondsPerBeat: this.secondsPerBeat,
        beatIndex: 0,
        beatPhase: 0,
        beatInBar: 0,
        pulse: 0,
        offsetToNearestBeatMs: 0,
      };
    }

    const elapsedAudio = Math.max(0, this.ctx.currentTime - this.startTime);
    const beatFloat = elapsedAudio / this.secondsPerBeat;
    const beatIndex = Math.floor(beatFloat);
    const beatPhase = beatFloat - beatIndex; // 0.0 at beat start -> 1.0 at next beat
    const beatInBar = ((beatIndex % 4) + 4) % 4;

    // Sharp attack, smooth exponential decay synchronized to beat start
    const pulse = Math.pow(1 - beatPhase, 3.2);

    // Signed offset to nearest beat in seconds:
    // negative = early (before next beat), positive = late (after previous beat)
    const offsetSeconds =
      beatPhase <= 0.5
        ? beatPhase * this.secondsPerBeat
        : (beatPhase - 1) * this.secondsPerBeat;

    if (beatIndex > this.lastBeatIndex && !this.isPaused) {
      this.lastBeatIndex = beatIndex;
      for (const listener of this._beatListeners) {
        listener(beatIndex, beatInBar);
      }
    }

    return {
      isActive: true,
      bpm: this.bpm,
      secondsPerBeat: this.secondsPerBeat,
      beatIndex,
      beatPhase,
      beatInBar,
      pulse,
      offsetToNearestBeatMs: offsetSeconds * 1000,
    };
  }

  /**
   * Evaluates a player action against the nearest beat using the AudioContext clock.
   */
  evaluateTiming() {
    const state = this.getBeatState();
    if (!state.isActive) {
      return { rating: "GOOD", offsetMs: 0, absOffsetMs: 0 };
    }
    return classifyTimingOffset(
      state.offsetToNearestBeatMs,
      this.perfectMs,
      this.goodMs
    );
  }

  /**
   * Evaluates timing against a specific block's rhythm pattern & subdivision.
   * @param {"single" | "every_beat" | "every_second" | "offbeat"} pattern
   */
  evaluateTimingForPattern(pattern = "single", customGoodMs = null) {
    const state = this.getBeatState();
    if (!state.isActive) {
      return { rating: "GOOD", offsetMs: 0, absOffsetMs: 0 };
    }
    const goodTolerance = typeof customGoodMs === "number" ? customGoodMs : this.goodMs;

    if (pattern === "offbeat") {
      // Signed offset from the eighth-note midpoint (beatPhase = 0.5)
      const offsetSeconds = (state.beatPhase - 0.5) * state.secondsPerBeat;
      return classifyTimingOffset(offsetSeconds * 1000, this.perfectMs, goodTolerance);
    }

    return classifyTimingOffset(
      state.offsetToNearestBeatMs,
      this.perfectMs,
      goodTolerance
    );
  }

  _startScheduler() {
    this._stopScheduler();
    this._timerId = window.setInterval(() => this._scheduler(), this.schedulerIntervalMs);
  }

  _stopScheduler() {
    if (this._timerId !== null) {
      window.clearInterval(this._timerId);
      this._timerId = null;
    }
  }

  _scheduler() {
    if (!this.ctx || !this.isPlaying || this.isPaused) return;

    while (this.nextBeatTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this._scheduleBeat(this.scheduledBeat, this.nextBeatTime);
      this.nextBeatTime += this.secondsPerBeat;
      this.scheduledBeat += 1;
    }
  }

  /**
   * Synthesizes an original dark-synth electronic bar:
   * - Beat 0: Kick + deep root bass
   * - Beat 1: Crisp snare/clap + offbeat hat
   * - Beat 2: Kick + fifth bass
   * - Beat 3: Crisp snare/clap + offbeat hat
   */
  _scheduleBeat(beatIndex, time) {
    const beatInBar = beatIndex % 4;
    const halfBeat = this.secondsPerBeat * 0.5;

    // Kick on 1 & 3 (0 & 2)
    if (beatInBar === 0 || beatInBar === 2) {
      this._playKick(time, beatInBar === 0 ? 1.0 : 0.85);
      this._playBass(time, beatInBar === 0 ? 55 : 82.41, this.secondsPerBeat * 0.45);
    }

    // Snare/clap accent on 2 & 4 (1 & 3)
    if (beatInBar === 1 || beatInBar === 3) {
      this._playSnare(time, 0.55);
      this._playBass(time, beatInBar === 1 ? 65.41 : 73.42, this.secondsPerBeat * 0.35);
    }

    // Subtle hi-hat pulse on every beat & offbeat eighth note
    this._playHiHat(time, beatInBar === 0 ? 0.28 : 0.16);
    this._playHiHat(time + halfBeat, 0.12);
  }

  _playKick(time, gainAmount) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.85 * gainAmount, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  _playSnare(time, gainAmount) {
    if (!this.noiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1800, time);
    filter.Q.setValueAtTime(0.9, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.55 * gainAmount, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.15);
  }

  _playHiHat(time, gainAmount) {
    if (!this.noiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(6500, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.32 * gainAmount, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.06);
  }

  _playBass(time, freq, duration) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(480, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + duration);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.28, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  _createNoiseBuffer(ctx) {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Plays a crisp neon shatter + chime SFX when a PulseBlock is broken.
   * @param {"PERFECT" | "GOOD"} rating
   */
  playBreakSfx(rating = "GOOD") {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Harmonic chime
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    const baseFreq = rating === "PERFECT" ? 880 : 660;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(rating === "PERFECT" ? 0.55 : 0.4, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);

    // Filtered noise shatter
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(900, now + 0.16);
      filter.Q.setValueAtTime(1.2, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.45, now + 0.005);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.19);
    }
  }

  /**
   * Plays a muted low thud when a break attempt misses or hits an inactive block.
   */
  playMissSfx() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.12);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Plays a crisp electronic relay click/chime when a floor switch activates/deactivates.
   * @param {boolean} active
   */
  playSwitchSfx(active = true) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(active ? 520 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(active ? 780 : 260, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  destroy() {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
