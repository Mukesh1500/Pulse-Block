import { GAME_STATES } from "../config/gameConfig.js";

/**
 * UIManager — Synchronizes DOM overlays, HUD readouts, and mobile touch controls.
 */
export class UIManager {
  constructor() {
    this.hud = document.getElementById("hud");
    this.hudLevel = document.getElementById("hud-level");
    this.hudLevelName = document.getElementById("hud-level-name");
    this.hudBpm = document.getElementById("hud-bpm");
    this.hudMoves = document.getElementById("hud-moves");
    this.hudBlocks = document.getElementById("hud-blocks");
    this.hudScore = document.getElementById("hud-score");
    this.hudCombo = document.getElementById("hud-combo");
    this.hudAccuracy = document.getElementById("hud-accuracy");
    this.tutorialBanner = document.getElementById("tutorial-banner");

    this.overlays = {
      [GAME_STATES.MENU]: document.getElementById("overlay-menu"),
      [GAME_STATES.PAUSED]: document.getElementById("overlay-paused"),
      [GAME_STATES.LEVEL_COMPLETE]: document.getElementById("overlay-complete"),
      [GAME_STATES.GAME_OVER]: document.getElementById("overlay-gameover"),
    };

    this.touchControls = document.getElementById("touch-controls");
    this.levelSelect = document.getElementById("level-select");
    this.completeLevel = document.getElementById("complete-level");
    this.completeMoves = document.getElementById("complete-moves");
    this.completeScore = document.getElementById("complete-score");
    this.completeAccuracy = document.getElementById("complete-accuracy");
    this.completeMaxCombo = document.getElementById("complete-max-combo");
    this.completeGrade = document.getElementById("complete-grade");
    this.completeChargesWrap = document.getElementById("complete-charges-wrap");
    this.completeCharges = document.getElementById("complete-charges");
    this.gameOverReason = document.getElementById("gameover-reason");

    this._isTouchDevice =
      window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  }

  buildLevelSelector(levels, activeIndex, onSelect, unlockedLevels = 1) {
    this.levelSelect.innerHTML = "";
    levels.forEach((level, idx) => {
      const btn = document.createElement("button");
      const locked = level.id > unlockedLevels;
      btn.type = "button";
      btn.className = idx === activeIndex ? "level-pill active" : "level-pill";
      btn.textContent = String(level.id).padStart(2, "0");
      btn.disabled = locked;
      btn.title = locked
        ? `${level.name} (Locked — complete previous level)`
        : `${level.name} (${level.bpm} BPM)`;
      if (!locked) {
        btn.addEventListener("click", () => onSelect(idx));
      }
      this.levelSelect.appendChild(btn);
    });
  }

  setActiveLevelPill(activeIndex, unlockedLevels = null) {
    const pills = this.levelSelect.querySelectorAll(".level-pill");
    pills.forEach((pill, idx) => {
      pill.classList.toggle("active", idx === activeIndex);
      if (unlockedLevels !== null) {
        pill.disabled = idx + 1 > unlockedLevels;
      }
    });
  }

  bindActions({ onPlay, onPause, onResume, onRestart, onNextLevel, onMenu }) {
    document.getElementById("btn-play")?.addEventListener("click", onPlay);
    document.getElementById("btn-pause")?.addEventListener("click", onPause);
    document.getElementById("btn-resume")?.addEventListener("click", onResume);
    document.getElementById("btn-restart-pause")?.addEventListener("click", onRestart);
    document.getElementById("btn-menu-pause")?.addEventListener("click", onMenu);
    document.getElementById("btn-next-level")?.addEventListener("click", onNextLevel);
    document.getElementById("btn-restart-complete")?.addEventListener("click", onRestart);
    document.getElementById("btn-menu-complete")?.addEventListener("click", onMenu);
    document.getElementById("btn-retry")?.addEventListener("click", onRestart);
    document.getElementById("btn-menu-gameover")?.addEventListener("click", onMenu);
  }

  syncState(state, snapshot) {
    // Hide all overlays, then show the active one (if any)
    Object.values(this.overlays).forEach((el) => el?.classList.add("hidden"));
    if (this.overlays[state]) {
      this.overlays[state].classList.remove("hidden");
    }

    const showHud = state !== GAME_STATES.MENU;
    this.hud?.classList.toggle("hidden", !showHud);

    const showTouch = state === GAME_STATES.PLAYING && this._isTouchDevice;
    this.touchControls?.classList.toggle("hidden", !showTouch);

    this.updateHud(snapshot);

    if (state === GAME_STATES.LEVEL_COMPLETE) {
      this.completeLevel.textContent = String(snapshot.levelNumber).padStart(2, "0");
      if (this.completeMoves) this.completeMoves.textContent = String(snapshot.moves);
      if (this.completeScore) this.completeScore.textContent = String(snapshot.score);
      if (this.completeAccuracy) this.completeAccuracy.textContent = `${snapshot.accuracy}%`;
      if (this.completeMaxCombo) this.completeMaxCombo.textContent = String(snapshot.maxCombo ?? 0);
      if (this.completeGrade) this.completeGrade.textContent = snapshot.grade || "A";
      if (this.completeChargesWrap && this.completeCharges) {
        const hasCharges = typeof snapshot.attackCharges === "number";
        this.completeChargesWrap.classList.toggle("hidden", !hasCharges);
        if (hasCharges) {
          this.completeCharges.textContent = String(Math.max(0, snapshot.attackCharges));
        }
      }
    }

    if (this.tutorialBanner) {
      const showHint = state === GAME_STATES.PLAYING && Boolean(snapshot.tutorialHint);
      this.tutorialBanner.classList.toggle("hidden", !showHint);
      if (showHint) {
        this.tutorialBanner.textContent = snapshot.tutorialHint;
      }
    }

    if (state === GAME_STATES.GAME_OVER && this.gameOverReason) {
      this.gameOverReason.textContent = snapshot.gameOverReason || "Out of moves.";
    }
  }

  updateHud(snapshot) {
    if (!snapshot) return;
    const lvl = String(snapshot.levelNumber).padStart(2, "0");
    const total = String(snapshot.totalLevels).padStart(2, "0");
    this.hudLevel.textContent = `${lvl} / ${total}`;
    this.hudLevelName.textContent = snapshot.levelName;
    this.hudBpm.textContent = `${snapshot.bpm} BPM`;
    if (this.hudBlocks) this.hudBlocks.textContent = String(snapshot.remainingBlocks);
    if (this.hudScore) this.hudScore.textContent = String(snapshot.score);
    if (this.hudCombo) {
      this.hudCombo.textContent =
        snapshot.multiplier > 1
          ? `${snapshot.combo} (${snapshot.multiplier}x)`
          : String(snapshot.combo ?? 0);
    }
    if (this.hudAccuracy) this.hudAccuracy.textContent = `${snapshot.accuracy}%`;
    if (this.hudMoves) {
      this.hudMoves.textContent =
        typeof snapshot.moveLimit === "number"
          ? `${snapshot.moves} / ${snapshot.moveLimit}`
          : String(snapshot.moves);
    }
    if (this.tutorialBanner && snapshot.isPlaying) {
      const showHint = Boolean(snapshot.tutorialHint);
      this.tutorialBanner.classList.toggle("hidden", !showHint);
      if (showHint) this.tutorialBanner.textContent = snapshot.tutorialHint;
    }
  }
}
