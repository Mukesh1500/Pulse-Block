import { DIRECTIONS, GAME_CONFIG, GAME_STATES, TILE_TYPES } from "../config/gameConfig.js";
import { LEVELS, getLevelByIndex } from "../config/levels/index.js";
import { Grid } from "../entities/Grid.js";
import { Player } from "../entities/Player.js";
import { PulseBlock } from "../entities/PulseBlock.js";
import { ParticleSystem } from "../rendering/ParticleSystem.js";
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
    this.gameOverReason = "";
    this.lastJudgement = null;
    this.judgementTimer = 0;
    this.pulseBlocks = [];
    this.particles = new ParticleSystem();
    this._lastBreakBeatIndex = -1;

    this.loop = new GameLoop({
      maxDeltaSeconds: GAME_CONFIG.maxDeltaSeconds,
      onUpdate: (dt, elapsed) => this.update(dt, elapsed),
      onRender: (_dt, elapsed) => this.render(elapsed),
    });

    this._bindEvents();
  }

  start() {
    this.ui.buildLevelSelector(LEVELS, this.currentLevelIndex, (idx) => {
      this.selectLevel(idx);
    });
    this.ui.syncState(this.state.current, this.getSnapshot());
    this.renderer.resize();
    this.loop.start();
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
    this.gameOverReason = "";
    this.lastJudgement = null;
    this.judgementTimer = 0;
    this.pulseBlocks = [];
    this.particles.clear();
    this._lastBreakBeatIndex = -1;
    this._spawnPulseBlocks();
    if (this.rhythm) {
      this.rhythm.setBpm(this.currentLevel.bpm);
    }
    this.ui.updateHud(this.getSnapshot());
  }

  _spawnPulseBlocks() {
    this.pulseBlocks = [];
    let counter = 0;
    for (let y = 0; y < this.grid.rows; y += 1) {
      for (let x = 0; x < this.grid.cols; x += 1) {
        if (this.grid.getTile(x, y) === TILE_TYPES.PULSE_NODE) {
          this.pulseBlocks.push(
            new PulseBlock({
              x,
              y,
              assignedBeat: counter % 4,
            })
          );
          counter += 1;
        }
      }
    }
  }

  _getAliveBlockAt(x, y) {
    return this.pulseBlocks.find((b) => b.alive && b.x === x && b.y === y) || null;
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

    if (!this.grid.isWalkable(targetX, targetY) || this._getAliveBlockAt(targetX, targetY)) {
      this.player.bump(dir.dx, dir.dy);
      return;
    }

    this.player.moveTo(targetX, targetY);
    this.moves += 1;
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

    const judgement = this.rhythm
      ? this.rhythm.evaluateTiming()
      : { rating: "GOOD", offsetMs: 0, absOffsetMs: 0 };

    const onValidTiming =
      judgement.rating === "PERFECT" || judgement.rating === "GOOD";
    const blockIsActive = target.isActiveOnBeat(activeBeat);

    if (onValidTiming && blockIsActive) {
      target.destroy();
      this.particles.emitBurst(target.x, target.y, target.color, 20);
      this.rhythm?.playBreakSfx(judgement.rating);
      this.lastJudgement = judgement;
      this.judgementTimer = 0.7;
    } else {
      target.triggerShake();
      this.rhythm?.playMissSfx();
      this.lastJudgement = { ...judgement, rating: "MISS" };
      this.judgementTimer = 0.65;
    }
  }

  update(dt, _elapsed) {
    if (this.state.is(GAME_STATES.PAUSED)) return;

    if (this.judgementTimer > 0) {
      this.judgementTimer = Math.max(0, this.judgementTimer - dt);
      if (this.judgementTimer === 0) {
        this.lastJudgement = null;
      }
    }

    for (const block of this.pulseBlocks) {
      block.update(dt);
    }
    this.particles.update(dt);

    const finishedMove = this.player.update(dt);

    if (this.state.is(GAME_STATES.PLAYING) && finishedMove) {
      const tile = this.grid.getTile(this.player.gridX, this.player.gridY);
      if (tile === TILE_TYPES.GOAL) {
        this.rhythm?.pause();
        this.state.transition(GAME_STATES.LEVEL_COMPLETE);
        return;
      }

      if (
        typeof this.currentLevel.moveLimit === "number" &&
        this.moves >= this.currentLevel.moveLimit
      ) {
        this.triggerGameOver("Move limit reached before syncing goal node.");
      }
    }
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
      particles: this.particles,
      judgement: this.lastJudgement,
      judgementAlpha: Math.min(1, this.judgementTimer / 0.25),
    });
  }

  getSnapshot() {
    return {
      levelIndex: this.currentLevelIndex,
      levelNumber: this.currentLevel.id,
      totalLevels: LEVELS.length,
      levelName: this.currentLevel.name,
      bpm: this.currentLevel.bpm,
      moves: this.moves,
      moveLimit: this.currentLevel.moveLimit,
      gameOverReason: this.gameOverReason,
    };
  }
}
