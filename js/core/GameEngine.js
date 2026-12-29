import { DIRECTIONS, GAME_CONFIG, GAME_STATES, TILE_TYPES } from "../config/gameConfig.js";
import { LEVELS, getLevelByIndex } from "../config/levels/index.js";
import { Grid } from "../entities/Grid.js";
import { Hazard } from "../entities/Hazard.js";
import { Player } from "../entities/Player.js";
import { ResonanceCore } from "../entities/ResonanceCore.js";
import { PulseBlock } from "../entities/PulseBlock.js";
import { Barrier, Switch } from "../entities/Switch.js";
import { ParticleSystem } from "../rendering/ParticleSystem.js";
import { ProgressManager, computeGrade } from "../storage/ProgressManager.js";
import { GameLoop } from "./GameLoop.js";
import { StateMachine } from "./StateMachine.js";

/**
 * GameEngine — Orchestrates state, grid, player, level progression, and loop.
 */
export class GameEngine {
  /**
   * @param {Object} deps
   * @param {import("../rendering/Renderer.js").Renderer} deps.renderer
   * @param {import("../input/InputManager.js").InputManager} deps.input
   * @param {import("../ui/UIManager.js").UIManager} deps.ui
   * @param {import("../audio/RhythmEngine.js").RhythmEngine} [deps.rhythm]
   */
  constructor({ renderer, input, ui, rhythm = null }) {
    this.renderer = renderer;
    this.input = input;
    this.ui = ui;
    this.rhythm = rhythm;

    this.state = new StateMachine(GAME_STATES.MENU);
    this.currentLevelIndex = 0;
    this.currentLevel = getLevelByIndex(0);
    this.grid = new Grid(this.currentLevel.grid);
    this.player = new Player(this.grid.startPosition.x, this.grid.startPosition.y);

    this.moves = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.attemptCount = 0;
    this.accuracyPoints = 0;
    this.progress = new ProgressManager(LEVELS.length);
    this.unlockedLevels = this.progress.data.unlockedLevels;
    this.gameOverReason = "";
    this.lastJudgement = null;
    this.judgementTimer = 0;
    this.pulseBlocks = [];
    this.switches = [];
    this.barriers = [];
    this.hazards = [];
    this.resonanceCore = null;
    this.health = null;
    this.maxHealth = null;
    this.immunityTimer = 0;
    this.particles = new ParticleSystem();
    this._lastBreakBeatIndex = -1;
    this._earlyGoalNotice = "";

    this.loop = new GameLoop({
      maxDeltaSeconds: GAME_CONFIG.maxDeltaSeconds,
      onUpdate: (dt, elapsed) => this.update(dt, elapsed),
      onRender: (_dt, elapsed) => this.render(elapsed),
    });

    this._bindEvents();
  }

  start() {
    this.ui.buildLevelSelector(
      LEVELS,
      this.currentLevelIndex,
      (idx) => this.selectLevel(idx),
      this.unlockedLevels
    );
    this.ui.syncState(this.state.current, this.getSnapshot());
    this.renderer.resize();
    this._bindSettingsUI();
    this.loop.start();
  }

  _bindSettingsUI() {
    const musicInput = document.getElementById("setting-music-vol");
    const sfxInput = document.getElementById("setting-sfx-vol");
    const resetBtn = document.getElementById("btn-reset-progress");

    if (musicInput) {
      musicInput.value = String(Math.round(this.progress.data.settings.musicVolume * 100));
      this.rhythm?.setMusicVolume(this.progress.data.settings.musicVolume);
      musicInput.addEventListener("input", () => {
        const vol = Number(musicInput.value) / 100;
        this.rhythm?.setMusicVolume(vol);
        this.progress.setVolume({ musicVolume: vol });
      });
    }

    if (sfxInput) {
      sfxInput.value = String(Math.round(this.progress.data.settings.sfxVolume * 100));
      this.rhythm?.setSfxVolume(this.progress.data.settings.sfxVolume);
      sfxInput.addEventListener("input", () => {
        const vol = Number(sfxInput.value) / 100;
        this.rhythm?.setSfxVolume(vol);
        this.progress.setVolume({ sfxVolume: vol });
      });
    }

    resetBtn?.addEventListener("click", () => {
      if (!window.confirm("Reset all saved progress, high scores, and unlocked levels?")) return;
      this.progress.reset();
      this.unlockedLevels = this.progress.data.unlockedLevels;
      this.currentLevelIndex = 0;
      this.loadLevel(0);
      this.ui.buildLevelSelector(LEVELS, 0, (idx) => this.selectLevel(idx), this.unlockedLevels);
    });
  }

  _loadUnlockedLevels() {
    try {
      const saved = Number(window.localStorage?.getItem("pulse_blocks_unlocked_levels"));
      return Number.isFinite(saved) && saved >= 1 ? Math.min(saved, LEVELS.length) : 1;
    } catch {
      return 1;
    }
  }

  _unlockNextLevel() {
    this.progress.recordLevelCompletion({
      levelId: this.currentLevel.id,
      score: this.score,
      accuracy: this.getAccuracyPercent(),
      maxCombo: this.maxCombo,
    });
    this.unlockedLevels = this.progress.data.unlockedLevels;
    this.ui.buildLevelSelector(
      LEVELS,
      this.currentLevelIndex,
      (idx) => this.selectLevel(idx),
      this.unlockedLevels
    );
  }

  _bindEvents() {
    this.state.onChange((next) => {
      this.ui.syncState(next, this.getSnapshot());
    });

    this.input.onMove((dirKey) => {
      if (!this.state.is(GAME_STATES.PLAYING)) return;
      this.tryMovePlayer(dirKey);
    });

    this.input.onAction(() => {
      if (!this.state.is(GAME_STATES.PLAYING)) return;
      this.tryBreakNearbyBlock();
    });

    this.input.onPause(() => {
      if (this.state.is(GAME_STATES.PLAYING)) {
        this.pauseGame();
      } else if (this.state.is(GAME_STATES.PAUSED)) {
        this.resumeGame();
      }
    });

    this.input.onRestart(() => {
      if (
        this.state.is(GAME_STATES.PLAYING) ||
        this.state.is(GAME_STATES.PAUSED) ||
        this.state.is(GAME_STATES.GAME_OVER)
      ) {
        this.restartLevel();
      }
    });

    this.input.onConfirm(() => {
      if (this.state.is(GAME_STATES.MENU)) {
        this.startGame(this.currentLevelIndex);
      } else if (this.state.is(GAME_STATES.LEVEL_COMPLETE)) {
        this.nextLevel();
      } else if (this.state.is(GAME_STATES.GAME_OVER)) {
        this.restartLevel();
      }
    });

    this.ui.bindActions({
      onPlay: () => this.startGame(this.currentLevelIndex),
      onPause: () => this.pauseGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartLevel(),
      onNextLevel: () => this.nextLevel(),
      onMenu: () => this.returnToMenu(),
    });
  }

  selectLevel(index) {
    this.currentLevelIndex = Math.max(0, Math.min(index, LEVELS.length - 1));
    this.loadLevel(this.currentLevelIndex);
    this.ui.setActiveLevelPill(this.currentLevelIndex);
  }

  loadLevel(index) {
    this.currentLevelIndex = index;
    this.currentLevel = getLevelByIndex(index);
    this.grid = new Grid(this.currentLevel.grid);
    this.player.reset(this.grid.startPosition.x, this.grid.startPosition.y);
    this.moves = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.attemptCount = 0;
    this.accuracyPoints = 0;
    this.gameOverReason = "";
    this.lastJudgement = null;
    this.judgementTimer = 0;
    this.pulseBlocks = [];
    this.particles.clear();
    this._lastBreakBeatIndex = -1;
    this._earlyGoalNotice = "";
    this._spawnPulseBlocks();
    this._spawnSwitchesAndBarriers();
    this.hazards = (this.currentLevel.hazards || []).map((h) => new Hazard(h));
    if (this.currentLevel.hasResonanceCore) {
      const pos = this.currentLevel.resonanceCorePos || {
        x: Math.floor(this.grid.cols / 2),
        y: Math.floor(this.grid.rows / 2),
      };
      this.resonanceCore = new ResonanceCore({
        x: pos.x,
        y: pos.y,
        maxHp: this.currentLevel.resonanceCoreHp || 8,
      });
    } else {
      this.resonanceCore = null;
    }
    this.maxHealth =
      typeof this.currentLevel.maxHealth === "number" ? this.currentLevel.maxHealth : null;
    this.health = this.maxHealth;
    this.immunityTimer = 0;
    this._switchSeqStep = 0;
    this._activeBpm = this.currentLevel.bpm;
    this._appliedTempoMeasures = new Set();
    this._tempoWarning = "";
    if (this.rhythm) {
      this.rhythm.setBpm(this._activeBpm);
    }
    this.ui.updateHud(this.getSnapshot());
  }

  _spawnPulseBlocks() {
    this.pulseBlocks = [];
    const lockedDefs = this.currentLevel.lockedBlocks || [];
    let counter = 0;
    for (let y = 0; y < this.grid.rows; y += 1) {
      for (let x = 0; x < this.grid.cols; x += 1) {
        if (this.grid.getTile(x, y) === TILE_TYPES.PULSE_NODE) {
          const lockInfo = lockedDefs.find((l) => l.x === x && l.y === y);
          this.pulseBlocks.push(
            new PulseBlock({
              x,
              y,
              assignedBeat: counter % 4,
              locked: Boolean(lockInfo),
              switchId: lockInfo ? lockInfo.switchId : null,
            })
          );
          counter += 1;
        }
      }
    }

    // Spawn beat-synchronized moving pulse blocks
    const movingDefs = this.currentLevel.movingBlocks || [];
    for (const def of movingDefs) {
      if (!def.path || def.path.length === 0) continue;
      const startPt = def.path[0];
      this.pulseBlocks.push(
        new PulseBlock({
          x: startPt.x,
          y: startPt.y,
          assignedBeat: def.assignedBeat ?? counter % 4,
          color: def.color || null,
          path: def.path,
          moveMode: def.moveMode || "horizontal",
          pattern: def.pattern || "single",
        })
      );
      counter += 1;
    }

    // Spawn decoy pulse blocks (appear to pulse, penalize if attacked, never required)
    const decoyDefs = this.currentLevel.decoyBlocks || [];
    for (const def of decoyDefs) {
      this.pulseBlocks.push(
        new PulseBlock({
          x: def.x,
          y: def.y,
          assignedBeat: def.assignedBeat ?? 0,
          pattern: def.pattern || "every_beat",
          isDecoy: true,
        })
      );
    }
  }

  _getAliveBlockAt(x, y) {
    return this.pulseBlocks.find((b) => b.alive && b.x === x && b.y === y) || null;
  }

  _spawnSwitchesAndBarriers() {
    this.switches = (this.currentLevel.switches || []).map((s) => new Switch(s));
    this.barriers = (this.currentLevel.barriers || []).map((b) => new Barrier(b));
    this._syncBarrierStates();
  }

  _getClosedBarrierAt(x, y) {
    return this.barriers.find((b) => !b.open && b.x === x && b.y === y) || null;
  }

  _syncBarrierStates() {
    for (const barrier of this.barriers) {
      const linkedSwitches = this.switches.filter((s) =>
        s.targetIds.includes(barrier.id)
      );
      barrier.open = linkedSwitches.some((s) => s.active);
    }

    // Unlock pulse blocks whose linked switch is currently active
    for (const block of this.pulseBlocks) {
      if (!block.switchId) continue;
      const linkedSwitch = this.switches.find((s) => s.id === block.switchId);
      block.locked = !(linkedSwitch && linkedSwitch.active);
    }
  }

  _getNearbyBlocks() {
    return this.pulseBlocks.filter((b) => {
      if (!b.alive) return false;
      const dist = Math.abs(b.x - this.player.gridX) + Math.abs(b.y - this.player.gridY);
      return dist === 1;
    });
  }

  startGame(levelIndex = 0) {
    this.loadLevel(levelIndex);
    this.rhythm?.start(this.currentLevel.bpm);
    this.state.transition(GAME_STATES.PLAYING);
  }

  pauseGame() {
    this.rhythm?.pause();
    this.state.transition(GAME_STATES.PAUSED);
  }

  resumeGame() {
    this.rhythm?.resume();
    this.state.transition(GAME_STATES.PLAYING);
  }

  restartLevel() {
    this.loadLevel(this.currentLevelIndex);
    this.rhythm?.start(this.currentLevel.bpm);
    this.state.transition(GAME_STATES.PLAYING);
  }

  nextLevel() {
    const nextIdx = (this.currentLevelIndex + 1) % LEVELS.length;
    this.loadLevel(nextIdx);
    this.ui.setActiveLevelPill(nextIdx);
    this.rhythm?.start(this.currentLevel.bpm);
    this.state.transition(GAME_STATES.PLAYING);
  }

  triggerGameOver(reason = "Out of moves for this sector.") {
    this.rhythm?.pause();
    this.gameOverReason = reason;
    this.state.transition(GAME_STATES.GAME_OVER);
  }

  returnToMenu() {
    this.rhythm?.stop();
    this.loadLevel(this.currentLevelIndex);
    this.state.transition(GAME_STATES.MENU);
  }

  tryMovePlayer(dirKey) {
    const dir = DIRECTIONS[dirKey];
    if (!dir || this.player.isMoving) return;

    // Evaluate timing against the authoritative AudioContext clock
    if (this.rhythm) {
      this.lastJudgement = this.rhythm.evaluateTiming();
      this.judgementTimer = 0.65;
    }

    const targetX = this.player.gridX + dir.dx;
    const targetY = this.player.gridY + dir.dy;

    if (
      !this.grid.isWalkable(targetX, targetY) ||
      this._getAliveBlockAt(targetX, targetY) ||
      this._getClosedBarrierAt(targetX, targetY)
    ) {
      this.player.bump(dir.dx, dir.dy);
      return;
    }

    const prevX = this.player.gridX;
    const prevY = this.player.gridY;
    this.player.moveTo(targetX, targetY);
    this.moves += 1;

    // Handle switch leave/enter events (including sequence & beat-sensitive checks)
    const beatState = this.rhythm ? this.rhythm.getBeatState() : null;
    let switchChanged = false;
    for (const sw of this.switches) {
      if (sw.x === prevX && sw.y === prevY && sw.onPlayerLeave()) {
        switchChanged = true;
        this.rhythm?.playSwitchSfx(sw.active);
      }
      if (sw.x === targetX && sw.y === targetY) {
        if (sw.beatSensitive && this.rhythm) {
          const t = this.rhythm.evaluateTiming();
          if (t.rating === "MISS") {
            this.rhythm.playMissSfx();
            this.lastJudgement = { rating: "MISS", offsetMs: t.offsetMs, absOffsetMs: t.absOffsetMs };
            this.judgementTimer = 0.6;
            continue;
          }
        }

        if (typeof sw.order === "number" && !sw.active) {
          if (sw.order !== this._switchSeqStep + 1) {
            // Incorrect sequence — reset ordered switches so player can retry
            for (const s of this.switches) {
              if (typeof s.order === "number") s.active = false;
            }
            this._switchSeqStep = 0;
            this.rhythm?.playMissSfx();
            this.lastJudgement = { rating: "SEQUENCE", offsetMs: 0, absOffsetMs: 0 };
            this.judgementTimer = 0.8;
            switchChanged = true;
            continue;
          }
          this._switchSeqStep = sw.order;
        }

        if (sw.onPlayerEnter()) {
          switchChanged = true;
          this.rhythm?.playSwitchSfx(sw.active);
          if (this.resonanceCore?.active && this.resonanceCore.shielded) {
            this.resonanceCore.shielded = false;
            this.particles.emitBurst(this.resonanceCore.x, this.resonanceCore.y, "#00f0ff", 16);
          }
          if (sw.active && typeof sw.openDurationBeats === "number" && beatState?.isActive) {
            for (const tid of sw.targetIds) {
              const bar = this.barriers.find((b) => b.id === tid);
              if (bar) bar.openUntilBeat = beatState.beatIndex + sw.openDurationBeats;
            }
          }
        }
      }
    }
    if (switchChanged) {
      this._syncBarrierStates();
    }

    this.ui.updateHud(this.getSnapshot());
  }

  tryBreakNearbyBlock() {
    const beatState = this.rhythm ? this.rhythm.getBeatState() : null;

    // Prevent repeated input from exploiting a single beat
    if (beatState?.isActive && beatState.beatIndex === this._lastBreakBeatIndex) {
      return;
    }
    if (beatState?.isActive) {
      this._lastBreakBeatIndex = beatState.beatIndex;
    }

    // Resonance Core boss attack handling (±45ms PERFECT / ±80ms GOOD)
    if (this.resonanceCore?.active) {
      if (this.resonanceCore.shielded) {
        this.resonanceCore.triggerShake();
        this.rhythm?.playMissSfx();
        this.lastJudgement = { rating: "LOCKED", offsetMs: 0, absOffsetMs: 0 };
        this.judgementTimer = 0.7;
        this.ui.updateHud(this.getSnapshot());
        return;
      }

      const raw = this.rhythm
        ? this.rhythm.evaluateTimingForPattern(this.resonanceCore.pattern, this.resonanceCore.goodMs)
        : { rating: "GOOD", offsetMs: 0, absOffsetMs: 0 };
      const absMs = Math.abs(raw.offsetMs);
      const coreRating =
        absMs <= this.resonanceCore.perfectMs
          ? "PERFECT"
          : absMs <= this.resonanceCore.goodMs
            ? "GOOD"
            : "MISS";

      this.attemptCount += 1;
      if (coreRating === "PERFECT" || coreRating === "GOOD") {
        this.resonanceCore.takeHit();
        this.combo += 1;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        const basePts = coreRating === "PERFECT" ? 500 : 250;
        this.score += basePts * this.getScoreMultiplier();
        this.accuracyPoints += coreRating === "PERFECT" ? 1.0 : 0.65;
        this.rhythm?.playBreakSfx(coreRating);
        this.particles.emitBurst(
          this.resonanceCore.x,
          this.resonanceCore.y,
          this.resonanceCore.color,
          this.resonanceCore.destroyed ? 48 : 22
        );
        this.lastJudgement = { ...raw, rating: coreRating };
        this.judgementTimer = 0.75;
        if (this.resonanceCore.destroyed) {
          this._unlockNextLevel();
          this.rhythm?.pause();
          this.state.transition(GAME_STATES.LEVEL_COMPLETE);
        }
      } else {
        this.combo = 0;
        this.resonanceCore.triggerShake();
        this.rhythm?.playMissSfx();
        this.lastJudgement = { ...raw, rating: "MISS" };
        this.judgementTimer = 0.65;
      }
      this.ui.updateHud(this.getSnapshot());
      return;
    }

    const nearby = this._getNearbyBlocks();
    if (nearby.length === 0) {
      const judgement = this.rhythm
        ? { ...this.rhythm.evaluateTiming(), rating: "MISS" }
        : { rating: "MISS", offsetMs: 0, absOffsetMs: 0 };
      this.lastJudgement = judgement;
      this.judgementTimer = 0.6;
      this.rhythm?.playMissSfx();
      return;
    }

    // Prefer a block whose assigned beat matches the current beat
    const activeBeat = beatState?.isActive ? beatState.beatInBar : 0;
    const target =
      nearby.find((b) => b.isActiveOnBeat(activeBeat)) || nearby[0];

    // Decoy blocks are NOT valid destruction targets and apply a penalty if attacked
    if (target.isDecoy) {
      target.triggerShake();
      this.combo = 0;
      this.score = Math.max(0, this.score - 100);
      this.rhythm?.playMissSfx();
      this.lastJudgement = { rating: "DECOY", offsetMs: 0, absOffsetMs: 0 };
      this.judgementTimer = 0.75;
      this.attemptCount += 1;
      this.ui.updateHud(this.getSnapshot());
      this._checkInsufficientCharges();
      return;
    }

    // Locked blocks cannot be destroyed until their associated switch is activated
    if (target.locked) {
      target.triggerShake();
      this.rhythm?.playMissSfx();
      this.lastJudgement = { rating: "LOCKED", offsetMs: 0, absOffsetMs: 0 };
      this.judgementTimer = 0.7;
      this.attemptCount += 1;
      this.ui.updateHud(this.getSnapshot());
      return;
    }

    const activePhase = beatState?.isActive ? beatState.beatPhase : 0;
    // Evaluate timing against this specific block's assigned rhythm pattern
    const judgement = this.rhythm
      ? this.rhythm.evaluateTimingForPattern(
          target.pattern,
          this.currentLevel.goodWindowMs ?? null
        )
      : { rating: "GOOD", offsetMs: 0, absOffsetMs: 0 };

    const onValidTiming =
      judgement.rating === "PERFECT" || judgement.rating === "GOOD";
    const blockIsActive = target.isActiveOnBeat(activeBeat, activePhase);

    this.attemptCount += 1;

    if (onValidTiming && blockIsActive) {
      target.destroy();
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      const multiplier = this.getScoreMultiplier();
      const basePoints = judgement.rating === "PERFECT" ? 300 : 150;
      this.particles.emitBurst(target.x, target.y, target.color, 20);
      this.rhythm?.playBreakSfx(judgement.rating);
      this.score += basePoints * multiplier;
      this.accuracyPoints += judgement.rating === "PERFECT" ? 1.0 : 0.65;
      this.lastJudgement = judgement;
      this.judgementTimer = 0.7;
      this._earlyGoalNotice = "";
    } else {
      target.triggerShake();
      this.combo = 0;
      this.rhythm?.playMissSfx();
      this.lastJudgement = { ...judgement, rating: "MISS" };
      this.judgementTimer = 0.65;
    }

    this.ui.updateHud(this.getSnapshot());
  }

  update(dt, _elapsed) {
    if (this.state.is(GAME_STATES.PAUSED)) return;

    if (this.judgementTimer > 0) {
      this.judgementTimer = Math.max(0, this.judgementTimer - dt);
      if (this.judgementTimer === 0) {
        this.lastJudgement = null;
      }
    }

    if (this.immunityTimer > 0) {
      this.immunityTimer = Math.max(0, this.immunityTimer - dt);
    }

    const beatState = this.rhythm ? this.rhythm.getBeatState() : null;
    if (this.state.is(GAME_STATES.PLAYING) && beatState?.isActive) {
      // Dynamic tempo changes scheduled on musical measure boundaries (4 beats/measure)
      const tempoChanges = this.currentLevel.tempoChanges || [];
      if (tempoChanges.length > 0) {
        const currentMeasure = Math.floor(beatState.beatIndex / 4);
        let warning = "";
        for (const tc of tempoChanges) {
          if (currentMeasure >= tc.atMeasure && !this._appliedTempoMeasures.has(tc.atMeasure)) {
            this._appliedTempoMeasures.add(tc.atMeasure);
            this._activeBpm = tc.bpm;
            this.rhythm.setBpm(tc.bpm);
            this.ui.updateHud(this.getSnapshot());
          } else if (currentMeasure === tc.atMeasure - 1) {
            warning = `⚠ TEMPO SHIFT → ${tc.bpm} BPM NEXT MEASURE!`;
          }
        }
        if (warning !== this._tempoWarning) {
          this._tempoWarning = warning;
          this.ui.updateHud(this.getSnapshot());
        }
      }

      for (const block of this.pulseBlocks) {
        if (block.isMovingBlock) {
          block.advanceOnBeat(beatState.beatIndex, this.grid);
        }
      }

      // Close timed barriers whose open-beat window has expired
      for (const bar of this.barriers) {
        if (bar.open && bar.openUntilBeat !== null && beatState.beatIndex >= bar.openUntilBeat) {
          bar.open = false;
          bar.openUntilBeat = null;
          for (const sw of this.switches) {
            if (sw.targetIds.includes(bar.id) && sw.openDurationBeats) {
              sw.active = false;
            }
          }
          this.rhythm?.playSwitchSfx(false);
        }
      }

      // Check collision with active beat-synchronized hazards
      if (this.health !== null && this.immunityTimer <= 0) {
        const hit = this.hazards.some(
          (h) => h.isActive(beatState.beatInBar) && h.contains(this.player.gridX, this.player.gridY)
        );
        if (hit) {
          this.health = Math.max(0, this.health - 1);
          this.immunityTimer = 1.2; // Temporary damage immunity
          this.rhythm?.playMissSfx();
          this.lastJudgement = { rating: "MISS", offsetMs: 0, absOffsetMs: 0 };
          this.judgementTimer = 0.5;
          this.ui.updateHud(this.getSnapshot());
          if (this.health <= 0) {
            this.triggerGameOver("Signal lost — health depleted by hazard.");
            return;
          }
        }
      }
    }

    for (const block of this.pulseBlocks) {
      block.update(dt);
    }
    if (this.resonanceCore) {
      this.resonanceCore.update(dt);
      if (
        this.state.is(GAME_STATES.PLAYING) &&
        !this.resonanceCore.active &&
        !this.resonanceCore.destroyed &&
        this.getRemainingBlocksCount() === 0
      ) {
        this.resonanceCore.spawn();
        this.particles.emitBurst(this.resonanceCore.x, this.resonanceCore.y, "#00f0ff", 32);
        this.ui.updateHud(this.getSnapshot());
      }
    }
    for (const sw of this.switches) {
      sw.update(dt);
    }
    this.particles.update(dt);

    const finishedMove = this.player.update(dt);

    if (this.state.is(GAME_STATES.PLAYING) && finishedMove) {
      const tile = this.grid.getTile(this.player.gridX, this.player.gridY);
      const remaining = this.getRemainingBlocksCount();

      if (tile === TILE_TYPES.GOAL) {
        if (this.resonanceCore && !this.resonanceCore.destroyed) {
          this._earlyGoalNotice = this.resonanceCore.active
            ? `Destroy the Resonance Core (${this.resonanceCore.hp} hits left)!`
            : `Destroy all ${remaining} blocks to awaken the Resonance Core!`;
          this.ui.updateHud(this.getSnapshot());
        } else if (this.currentLevel.requireAllBlocks && remaining > 0) {
          this._earlyGoalNotice = `Destroy all ${remaining} remaining pulse blocks before exiting!`;
          this.ui.updateHud(this.getSnapshot());
        } else {
          this._unlockNextLevel();
          this.rhythm?.pause();
          this.state.transition(GAME_STATES.LEVEL_COMPLETE);
          return;
        }
      } else {
        this._earlyGoalNotice = "";
      }

      if (
        typeof this.currentLevel.moveLimit === "number" &&
        this.moves >= this.currentLevel.moveLimit
      ) {
        this.triggerGameOver("Move limit reached before syncing goal node.");
      }
    }
  }

  getScoreMultiplier() {
    if (this.combo >= 10) return 4;
    if (this.combo >= 6) return 3;
    if (this.combo >= 3) return 2;
    return 1;
  }

  getRemainingBlocksCount() {
    return this.pulseBlocks.filter((b) => b.alive && !b.isDecoy).length;
  }

  getAccuracyPercent() {
    if (this.attemptCount === 0) return 100;
    return Math.round((this.accuracyPoints / this.attemptCount) * 100);
  }

  getPerformanceGrade() {
    return computeGrade(this.getAccuracyPercent());
  }

  _getTutorialHint() {
    if (this._tempoWarning) return this._tempoWarning;
    if (this._earlyGoalNotice) return this._earlyGoalNotice;
    if (this.currentLevel.briefing) {
      const remaining = this.getRemainingBlocksCount();
      if (remaining === 0) {
        return "All 12 blocks cleared! Step onto the green exit node.";
      }
      return this.currentLevel.briefing;
    }
    if (!this.currentLevel.tutorialMode) return "";

    const remaining = this.getRemainingBlocksCount();
    const total = this.pulseBlocks.length;
    // Resonance Core boss attack handling (±45ms PERFECT / ±80ms GOOD)
    if (this.resonanceCore?.active) {
      if (this.resonanceCore.shielded) {
        this.resonanceCore.triggerShake();
        this.rhythm?.playMissSfx();
        this.lastJudgement = { rating: "LOCKED", offsetMs: 0, absOffsetMs: 0 };
        this.judgementTimer = 0.7;
        this.ui.updateHud(this.getSnapshot());
        return;
      }

      const raw = this.rhythm
        ? this.rhythm.evaluateTimingForPattern(this.resonanceCore.pattern, this.resonanceCore.goodMs)
        : { rating: "GOOD", offsetMs: 0, absOffsetMs: 0 };
      const absMs = Math.abs(raw.offsetMs);
      const coreRating =
        absMs <= this.resonanceCore.perfectMs
          ? "PERFECT"
          : absMs <= this.resonanceCore.goodMs
            ? "GOOD"
            : "MISS";

      this.attemptCount += 1;
      if (coreRating === "PERFECT" || coreRating === "GOOD") {
        this.resonanceCore.takeHit();
        this.combo += 1;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        const basePts = coreRating === "PERFECT" ? 500 : 250;
        this.score += basePts * this.getScoreMultiplier();
        this.accuracyPoints += coreRating === "PERFECT" ? 1.0 : 0.65;
        this.rhythm?.playBreakSfx(coreRating);
        this.particles.emitBurst(
          this.resonanceCore.x,
          this.resonanceCore.y,
          this.resonanceCore.color,
          this.resonanceCore.destroyed ? 48 : 22
        );
        this.lastJudgement = { ...raw, rating: coreRating };
        this.judgementTimer = 0.75;
        if (this.resonanceCore.destroyed) {
          this._unlockNextLevel();
          this.rhythm?.pause();
          this.state.transition(GAME_STATES.LEVEL_COMPLETE);
        }
      } else {
        this.combo = 0;
        this.resonanceCore.triggerShake();
        this.rhythm?.playMissSfx();
        this.lastJudgement = { ...raw, rating: "MISS" };
        this.judgementTimer = 0.65;
      }
      this.ui.updateHud(this.getSnapshot());
      return;
    }

    const nearby = this._getNearbyBlocks();

    if (remaining === 0) {
      return "All 8 blocks cleared! Step onto the green exit node.";
    }
    if (this.moves === 0 && nearby.length === 0) {
      return "Use WASD / Arrows to move toward a pulsing block.";
    }
    if (nearby.length > 0 && remaining === total) {
      return "Watch the beat bar — press SPACE on the block's beat!";
    }
    return `Break all remaining blocks on their beat (${remaining} left).`;
  }

  render(elapsed) {
    const beatState = this.rhythm ? this.rhythm.getBeatState() : null;
    this.renderer.render({
      grid: this.grid,
      player: this.player,
      level: this.currentLevel,
      elapsed,
      state: this.state.current,
      beatState,
      pulseBlocks: this.pulseBlocks,
      switches: this.switches,
      barriers: this.barriers,
      hazards: this.hazards,
      resonanceCore: this.resonanceCore,
      playerImmune: this.immunityTimer > 0,
      particles: this.particles,
      judgement: this.lastJudgement,
      judgementAlpha: Math.min(1, this.judgementTimer / 0.25),
    });
  }

  getSnapshot() {
    return {
      isPlaying: this.state.is(GAME_STATES.PLAYING),
      levelIndex: this.currentLevelIndex,
      levelNumber: this.currentLevel.id,
      totalLevels: LEVELS.length,
      levelName: this.currentLevel.name,
      bpm: this._activeBpm ?? this.currentLevel.bpm,
      moves: this.moves,
      moveLimit: this.currentLevel.moveLimit,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      multiplier: this.getScoreMultiplier(),
      accuracy: this.getAccuracyPercent(),
      grade: this.getPerformanceGrade(),
      remainingBlocks: this.getRemainingBlocksCount(),
      totalBlocks: this.pulseBlocks.length,
      unlockedLevels: this.unlockedLevels,
      tutorialHint: this._getTutorialHint(),
      gameOverReason: this.gameOverReason,
    };
  }
}
