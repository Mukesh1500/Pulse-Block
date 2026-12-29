import { GAME_CONFIG, TILE_TYPES } from "../config/gameConfig.js";

/**
 * Renderer — Responsive high-DPI HTML5 Canvas renderer with dark neon theme.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Renders the full game frame.
   */
  render({ grid, player, level, elapsed }) {
    const ctx = this.ctx;
    const theme = GAME_CONFIG.theme;
    const accent = level?.themeAccent || theme.playerCore;

    // 1. Background
    ctx.clearRect(0, 0, this.width, this.height);
    this._drawBackdrop(ctx, elapsed, accent);

    if (!grid) return;

    // 2. Compute responsive grid metrics
    const padX = this.width * GAME_CONFIG.boardPaddingRatio;
    const padY = this.height * GAME_CONFIG.boardPaddingRatio;
    const availW = Math.max(100, this.width - padX * 2);
    const availH = Math.max(100, this.height - padY * 2);
    const rawTile = Math.floor(Math.min(availW / grid.cols, availH / grid.rows));
    const tileSize = Math.max(
      GAME_CONFIG.minTileSize,
      Math.min(GAME_CONFIG.maxTileSize, rawTile)
    );

    const boardW = tileSize * grid.cols;
    const boardH = tileSize * grid.rows;
    const originX = Math.floor((this.width - boardW) / 2);
    const originY = Math.floor((this.height - boardH) / 2);

    // Subtle visual pulse derived from level BPM (cosmetic only in Phase 01)
    const bps = (level?.bpm || 100) / 60;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * bps * Math.PI * 2);

    // 3. Draw tiles
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < grid.cols; x += 1) {
        const tile = grid.getTile(x, y);
        if (tile === TILE_TYPES.EMPTY) continue;

        const px = originX + x * tileSize;
        const py = originY + y * tileSize;
        this._drawTile(ctx, tile, px, py, tileSize, pulse, accent, theme);
      }
    }

    // 4. Draw player sprite
    if (player) {
      this._drawPlayer(ctx, player, originX, originY, tileSize, pulse, theme);
    }
  }

  _drawBackdrop(ctx, elapsed, accent) {
    // Faint drifting cyber-grid lines in the background
    const spacing = 44;
    const offset = (elapsed * 10) % spacing;

    ctx.save();
    ctx.strokeStyle = "rgba(0, 240, 255, 0.045)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -spacing + offset; x < this.width; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = -spacing + offset; y < this.height; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // Soft center radial glow
    const grad = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      20,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) * 0.5
    );
    grad.addColorStop(0, `${accent}18`);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  _drawTile(ctx, tile, px, py, size, pulse, accent, theme) {
    const gap = Math.max(2, Math.floor(size * 0.06));
    const x = px + gap;
    const y = py + gap;
    const s = size - gap * 2;
    const r = Math.max(4, Math.floor(s * 0.14));

    ctx.save();

    if (tile === TILE_TYPES.WALL) {
      this._roundRect(ctx, x, y, s, s, r);
      ctx.fillStyle = theme.wallFill;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = theme.wallStroke;
      ctx.shadowColor = theme.wallStroke;
      ctx.shadowBlur = 8;
      ctx.stroke();

      // Inner bevel
      const inset = Math.max(5, s * 0.22);
      this._roundRect(ctx, x + inset, y + inset, s - inset * 2, s - inset * 2, r * 0.5);
      ctx.strokeStyle = "rgba(157, 78, 221, 0.35)";
      ctx.shadowBlur = 0;
      ctx.stroke();
    } else {
      // Floor base
      this._roundRect(ctx, x, y, s, s, r);
      ctx.fillStyle = theme.floorFill;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = theme.gridLine;
      ctx.stroke();

      if (tile === TILE_TYPES.START) {
        this._roundRect(ctx, x + 4, y + 4, s - 8, s - 8, r * 0.7);
        ctx.strokeStyle = theme.startStroke;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
      } else if (tile === TILE_TYPES.GOAL) {
        const cx = x + s / 2;
        const cy = y + s / 2;
        const radius = s * (0.24 + pulse * 0.06);

        ctx.shadowColor = theme.goalGlow;
        ctx.shadowBlur = 14 + pulse * 8;
        ctx.strokeStyle = theme.goalCore;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = theme.goalCore;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === TILE_TYPES.PULSE_NODE) {
        const cx = x + s / 2;
        const cy = y + s / 2;
        const d = s * (0.14 + pulse * 0.04);

        ctx.strokeStyle = accent;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy - d);
        ctx.lineTo(cx + d, cy);
        ctx.lineTo(cx, cy + d);
        ctx.lineTo(cx - d, cy);
        ctx.closePath();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawPlayer(ctx, player, originX, originY, tileSize, pulse, theme) {
    const cx = originX + (player.visualX + player.bumpX + 0.5) * tileSize;
    const cy = originY + (player.visualY + player.bumpY + 0.5) * tileSize;
    const size = tileSize * 0.58;
    const half = size / 2;
    const r = Math.max(5, Math.floor(size * 0.24));

    ctx.save();
    ctx.translate(cx, cy);

    // Outer neon halo
    ctx.shadowColor = theme.playerGlow;
    ctx.shadowBlur = 16 + pulse * 10;
    this._roundRect(ctx, -half, -half, size, size, r);
    ctx.fillStyle = theme.playerCore;
    ctx.fill();

    // Inner core diamond
    ctx.shadowBlur = 0;
    const inner = size * 0.24;
    ctx.fillStyle = theme.playerAccent;
    ctx.beginPath();
    ctx.moveTo(0, -inner);
    ctx.lineTo(inner, 0);
    ctx.lineTo(0, inner);
    ctx.lineTo(-inner, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  destroy() {
    window.removeEventListener("resize", this._onResize);
  }
}
