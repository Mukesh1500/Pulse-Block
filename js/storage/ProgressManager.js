const STORAGE_KEY = "pulse_blocks_progress_v1";

/**
 * Computes a letter grade (S, A, B, C, D) from an accuracy percentage (0..100).
 */
export function computeGrade(accuracy) {
  const acc = Number(accuracy) || 0;
  if (acc >= 95) return "S";
  if (acc >= 85) return "A";
  if (acc >= 70) return "B";
  if (acc >= 55) return "C";
  return "D";
}

function createDefaultProgress(totalLevels = 5) {
  return {
    unlockedLevels: 1,
    totalLevels,
    levels: {}, // { [levelId]: { highScore, bestAccuracy, maxCombo, completed, grade } }
    settings: {
      musicVolume: 0.35,
      sfxVolume: 0.45,
    },
  };
}

/**
 * ProgressManager — Validated localStorage persistence for Pulse Blocks.
 */
export class ProgressManager {
  constructor(totalLevels = 5) {
    this.totalLevels = totalLevels;
    this.data = this.load();
  }

  load() {
    const fallback = createDefaultProgress(this.totalLevels);
    try {
      const raw = window.localStorage?.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return this._validate(parsed, fallback);
    } catch {
      return fallback;
    }
  }

  _validate(parsed, fallback) {
    if (!parsed || typeof parsed !== "object") return fallback;

    const unlocked = Number(parsed.unlockedLevels);
    const unlockedLevels =
      Number.isFinite(unlocked) && unlocked >= 1
        ? Math.min(Math.floor(unlocked), this.totalLevels)
        : 1;

    const levels = {};
    if (parsed.levels && typeof parsed.levels === "object") {
      for (const [id, entry] of Object.entries(parsed.levels)) {
        const levelNum = Number(id);
        if (!Number.isInteger(levelNum) || levelNum < 1 || levelNum > this.totalLevels) continue;
        if (!entry || typeof entry !== "object") continue;

        const highScore = Math.max(0, Math.floor(Number(entry.highScore) || 0));
        const bestAccuracy = Math.max(0, Math.min(100, Math.round(Number(entry.bestAccuracy) || 0)));
        const maxCombo = Math.max(0, Math.floor(Number(entry.maxCombo) || 0));
        const completed = Boolean(entry.completed);
        levels[levelNum] = {
          highScore,
          bestAccuracy,
          maxCombo,
          completed,
          grade: computeGrade(bestAccuracy),
        };
      }
    }

    const rawMusic = Number(parsed.settings?.musicVolume);
    const rawSfx = Number(parsed.settings?.sfxVolume);
    const settings = {
      musicVolume:
        Number.isFinite(rawMusic) ? Math.max(0, Math.min(1, rawMusic)) : fallback.settings.musicVolume,
      sfxVolume:
        Number.isFinite(rawSfx) ? Math.max(0, Math.min(1, rawSfx)) : fallback.settings.sfxVolume,
    };

    return {
      unlockedLevels,
      totalLevels: this.totalLevels,
      levels,
      settings,
    };
  }

  save() {
    try {
      window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  recordLevelCompletion({ levelId, score, accuracy, maxCombo }) {
    const prev = this.data.levels[levelId] || {
      highScore: 0,
      bestAccuracy: 0,
      maxCombo: 0,
      completed: false,
      grade: "D",
    };

    const nextScore = Math.max(prev.highScore, Math.floor(Number(score) || 0));
    const nextAcc = Math.max(prev.bestAccuracy, Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0))));
    const nextCombo = Math.max(prev.maxCombo, Math.floor(Number(maxCombo) || 0));

    this.data.levels[levelId] = {
      highScore: nextScore,
      bestAccuracy: nextAcc,
      maxCombo: nextCombo,
      completed: true,
      grade: computeGrade(nextAcc),
    };

    if (levelId + 1 > this.data.unlockedLevels) {
      this.data.unlockedLevels = Math.min(levelId + 1, this.totalLevels);
    }

    this.save();
  }

  setVolume({ musicVolume, sfxVolume }) {
    if (typeof musicVolume === "number" && Number.isFinite(musicVolume)) {
      this.data.settings.musicVolume = Math.max(0, Math.min(1, musicVolume));
    }
    if (typeof sfxVolume === "number" && Number.isFinite(sfxVolume)) {
      this.data.settings.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    }
    this.save();
  }

  getSummary() {
    const entries = Object.values(this.data.levels);
    const completedCount = entries.filter((e) => e.completed).length;
    const totalScore = entries.reduce((sum, e) => sum + e.highScore, 0);
    const overallAccuracy =
      completedCount > 0
        ? Math.round(entries.reduce((sum, e) => sum + e.bestAccuracy, 0) / completedCount)
        : 0;
    const highestCombo = entries.reduce((max, e) => Math.max(max, e.maxCombo), 0);

    return {
      completedCount,
      totalLevels: this.totalLevels,
      totalScore,
      overallAccuracy,
      highestCombo,
      grade: computeGrade(overallAccuracy),
    };
  }

  reset() {
    this.data = createDefaultProgress(this.totalLevels);
    this.save();
  }
}
