import { RhythmEngine } from "./audio/RhythmEngine.js";
import { GameEngine } from "./core/GameEngine.js";
import { InputManager } from "./input/InputManager.js";
import { Renderer } from "./rendering/Renderer.js";
import { UIManager } from "./ui/UIManager.js";

/**
 * Bootstrap G0352: Pulse Blocks (Phase 02).
 */
function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  const touchContainer = document.getElementById("touch-controls");

  const renderer = new Renderer(canvas);
  const input = new InputManager(canvas, touchContainer);
  const ui = new UIManager();
  const rhythm = new RhythmEngine();

  const engine = new GameEngine({ renderer, input, ui, rhythm });
  engine.start();

  // Expose minimal handle for inspection/testing in DevTools
  window.__PULSE_BLOCKS__ = engine;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
