import { GAME_CONFIG, TILE_TYPES } from "../config/gameConfig.js";
import { RHYTHM_PATTERNS } from "../entities/PulseBlock.js";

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
  render({
    grid,
    player,
    level,
    elapsed,
    beatState = null,
    pulseBlocks = [],
    switches = [],
    barriers = [],
    hazards = [],
    resonanceCore = null,
    playerImmune = false,
    particles = null,
    judgement = null,
    judgementAlpha = 0,
  }) {
    const ctx = this.ctx;
    const theme = GAME_CONFIG.theme;
    const accent = level?.themeAccent || theme.playerCore;

    // 1. Background
    ctx.clearRect(0, 0, this.width, this.height);
    this._drawBackdrop(ctx, elapsed, accent, beatState);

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

    // Authoritative pulse from Web Audio RhythmEngine when active; gentle idle fallback in menu
    const bps = (level?.bpm || 80) / 60;
    const pulse = beatState?.isActive
      ? beatState.pulse
      : 0.5 + 0.5 * Math.sin(elapsed * bps * Math.PI * 2);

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

    // 3a. Draw visual conduit lines, floor switches, and linked barriers
    if ((switches && switches.length > 0) || (barriers && barriers.length > 0)) {
      this._drawSwitchesAndBarriers(ctx, switches, barriers, originX, originY, tileSize, pulse);
    }

    // 3a2. Draw beat-activated laser barriers & hazardous floor tiles
    if (hazards && hazards.length > 0) {
      this._drawHazards(ctx, hazards, originX, originY, tileSize, beatState);
    }

    // 3b. Draw breakable PulseBlocks pulsing on their assigned musical beat
    if (pulseBlocks && pulseBlocks.length > 0) {
      this._drawPulseBlocks(ctx, pulseBlocks, originX, originY, tileSize, beatState, player);
    }

    // 3c. Draw final Resonance Core when active
    if (resonanceCore?.active) {
      this._drawResonanceCore(ctx, resonanceCore, originX, originY, tileSize, beatState);
    }

    // 4. Draw player sprite (blink subtly during temporary damage immunity)
    if (player) {
      if (!playerImmune || Math.floor(elapsed * 14) % 2 === 0) {
        this._drawPlayer(ctx, player, originX, originY, tileSize, pulse, theme);
      }
    }

    // 4b. Draw destruction particles
    if (particles && particles.particles.length > 0) {
      this._drawParticles(ctx, particles, originX, originY, tileSize);
    }

    // 5. Draw synchronized beat progress indicator
    if (beatState?.isActive) {
      this._drawBeatIndicator(ctx, beatState, accent, theme);
    }

    // 5b. Draw rhythm pattern legend on levels using multiple rhythm patterns
    if (level?.showPatternLegend) {
      this._drawPatternLegend(ctx);
    }

    // 6. Draw timing judgement feedback (PERFECT / GOOD / MISS)
    if (judgement && judgementAlpha > 0) {
      this._drawJudgement(ctx, judgement, judgementAlpha, theme);
    }
  }

  _drawBackdrop(ctx, elapsed, accent, beatState) {
    // Faint drifting cyber-grid lines in the background
    const spacing = 44;
    const offset = (elapsed * 10) % spacing;

    ctx.save();
    const pulseBoost = beatState?.isActive ? beatState.pulse * 0.04 : 0;
    ctx.strokeStyle = `rgba(0, 240, 255, ${(0.045 + pulseBoost).toFixed(3)})`;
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
    grad.addColorStop(0, `${accent}${beatState?.isActive ? Math.round(18 + beatState.pulse * 22).toString(16).padStart(2, "0") : "18"}`);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  _drawSwitchesAndBarriers(ctx, switches, barriers, originX, originY, tileSize, pulse) {
    // 1. Visual conduit connections from each switch to its target barrier(s)
    ctx.save();
    for (const sw of switches) {
      const sx = originX + (sw.x + 0.5) * tileSize;
      const sy = originY + (sw.y + 0.5) * tileSize;

      for (const targetId of sw.targetIds) {
        const barrier = barriers.find((b) => b.id === targetId);
        if (!barrier) continue;
        const bx = originX + (barrier.x + 0.5) * tileSize;
        const by = originY + (barrier.y + 0.5) * tileSize;

        ctx.strokeStyle = sw.active ? sw.color : `${sw.color}55`;
        ctx.lineWidth = sw.active ? 2.5 : 1.5;
        ctx.setLineDash([6, 6]);
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = sw.active ? 10 : 0;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Floor switches (toggle & pressure)
    for (const sw of switches) {
      const cx = originX + (sw.x + 0.5) * tileSize;
      const cy = originY + (sw.y + 0.5) * tileSize;
      const r = tileSize * 0.28;

      ctx.save();
      ctx.translate(cx, cy);

      // Activation ripple ring
      if (sw.animTimer > 0) {
        const rippleR = r + (1 - sw.animTimer) * tileSize * 0.45;
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = sw.animTimer * 0.7;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.shadowColor = sw.color;
      ctx.shadowBlur = sw.active ? 14 + pulse * 8 : 5;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2;
      ctx.fillStyle = sw.active ? sw.color : `${sw.color}28`;

      if (sw.type === "toggle") {
        // Diamond icon for toggle switch
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Circular pad for pressure switch
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Label ("1"/"2" for ordered sequence, "T" for toggle, "P" for pressure)
      ctx.shadowBlur = 0;
      ctx.fillStyle = sw.active ? "#06070d" : "#e8f4ff";
      ctx.font = `700 ${Math.max(9, Math.floor(tileSize * 0.2))}px "Cascadia Code", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const swLabel =
        typeof sw.order === "number"
          ? String(sw.order)
          : sw.type === "toggle"
            ? "T"
            : "P";
      ctx.fillText(swLabel, 0, 1);

      ctx.restore();
    }

    // 3. Linked barriers (closed = solid neon gate, open = faint dashed frame)
    for (const barrier of barriers) {
      const gap = Math.max(4, Math.floor(tileSize * 0.1));
      const x = originX + barrier.x * tileSize + gap;
      const y = originY + barrier.y * tileSize + gap;
      const s = tileSize - gap * 2;
      const r = Math.max(4, Math.floor(s * 0.14));

      ctx.save();
      this._roundRect(ctx, x, y, s, s, r);
      if (barrier.open) {
        ctx.strokeStyle = `${barrier.color}55`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
      } else {
        ctx.fillStyle = `${barrier.color}38`;
        ctx.fill();
        ctx.strokeStyle = barrier.color;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = barrier.color;
        ctx.shadowBlur = 10;
        ctx.stroke();

        // Crossbars
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + s / 2);
        ctx.lineTo(x + s - 6, y + s / 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawHazards(ctx, hazards, originX, originY, tileSize, beatState) {
    const barBeat = beatState?.isActive ? beatState.beatInBar : -1;
    const pulse = beatState?.isActive ? beatState.pulse : 0;

    for (const h of hazards) {
      const active = barBeat >= 0 && h.isActive(barBeat);
      const warning = barBeat >= 0 && h.isWarning(barBeat);

      ctx.save();
      if (h.type === "laser" && h.cells.length > 1) {
        const first = h.cells[0];
        const last = h.cells[h.cells.length - 1];
        const x1 = originX + (first.x + 0.5) * tileSize;
        const y1 = originY + (first.y + 0.5) * tileSize;
        const x2 = originX + (last.x + 0.5) * tileSize;
        const y2 = originY + (last.y + 0.5) * tileSize;

        if (active) {
          ctx.strokeStyle = "#ff3b5c";
          ctx.lineWidth = 6 + pulse * 5;
          ctx.shadowColor = "#ff3b5c";
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        } else if (warning) {
          ctx.strokeStyle = "#ffb703";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = "rgba(255, 59, 92, 0.22)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      } else {
        for (const cell of h.cells) {
          const gap = Math.max(4, Math.floor(tileSize * 0.1));
          const x = originX + cell.x * tileSize + gap;
          const y = originY + cell.y * tileSize + gap;
          const s = tileSize - gap * 2;
          const r = Math.max(4, Math.floor(s * 0.14));

          this._roundRect(ctx, x, y, s, s, r);
          if (active) {
            ctx.fillStyle = "rgba(255, 59, 92, 0.55)";
            ctx.strokeStyle = "#ff3b5c";
            ctx.lineWidth = 2;
            ctx.shadowColor = "#ff3b5c";
            ctx.shadowBlur = 14 + pulse * 8;
            ctx.fill();
            ctx.stroke();
          } else if (warning) {
            ctx.fillStyle = "rgba(255, 183, 3, 0.18)";
            ctx.strokeStyle = "#ffb703";
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 4]);
            ctx.fill();
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            ctx.strokeStyle = "rgba(255, 59, 92, 0.25)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
  }

  _drawPulseBlocks(ctx, pulseBlocks, originX, originY, tileSize, beatState, player) {
    // 1. Faint path tracks for moving pulse blocks
    for (const block of pulseBlocks) {
      if (!block.alive || !block.isMovingBlock) continue;
      ctx.save();
      ctx.strokeStyle = `${block.color}40`;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      block.path.forEach((pt, idx) => {
        const px = originX + (pt.x + 0.5) * tileSize;
        const py = originY + (pt.y + 0.5) * tileSize;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      if (block.moveMode === "path") {
        ctx.closePath();
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Blocks
    for (const block of pulseBlocks) {
      if (!block.alive) continue;

      const blockPulse = block.getVisualPulse(beatState);
      const isActive =
        beatState?.isActive &&
        block.isActiveOnBeat(beatState.beatInBar, beatState.beatPhase);
      const inRange =
        player && Math.abs(block.x - player.gridX) + Math.abs(block.y - player.gridY) === 1;

      const shakeX =
        block.shakeTimer > 0 ? Math.sin(block.shakeTimer * 85) * 4 : 0;

      const drawX = block.isMovingBlock ? block.visualX : block.x;
      const drawY = block.isMovingBlock ? block.visualY : block.y;
      const cx = originX + (drawX + 0.5) * tileSize + shakeX;
      const cy = originY + (drawY + 0.5) * tileSize;
      const scale = 1 + blockPulse * 0.14;
      const size = tileSize * 0.68 * scale;
      const half = size / 2;
      const r = Math.max(5, Math.floor(size * 0.2));

      ctx.save();
      ctx.translate(cx, cy);

      if (inRange) {
        // Subtle dashed targeting ring when player is in attack range
        ctx.strokeStyle = block.locked
          ? "rgba(255, 59, 92, 0.75)"
          : isActive
            ? "#39ff14"
            : "rgba(255, 255, 255, 0.32)";
        ctx.lineWidth = isActive ? 2 : 1.2;
        ctx.setLineDash([4, 4]);
        this._roundRect(ctx, -half - 4, -half - 4, size + 8, size + 8, r + 3);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (block.isDecoy) {
        // DECOY block: subtly pulses with hollow dashed outline and × mark
        ctx.shadowColor = block.color;
        ctx.shadowBlur = 4 + blockPulse * 8;
        this._roundRect(ctx, -half, -half, size, size, r);
        ctx.fillStyle = "rgba(13, 19, 36, 0.72)";
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = `${block.color}aa`;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.shadowBlur = 0;
        ctx.fillStyle = `${block.color}cc`;
        ctx.font = `800 ${Math.max(12, Math.floor(tileSize * 0.32))}px "Cascadia Code", "Consolas", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("×", 0, 1);
      } else if (block.locked) {
        // LOCKED block: dimmed steel fill, dashed outer border, crisp padlock glyph
        ctx.shadowBlur = 0;
        this._roundRect(ctx, -half, -half, size, size, r);
        ctx.fillStyle = "rgba(26, 32, 48, 0.9)";
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = "rgba(148, 163, 184, 0.75)";
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Padlock body & shackle
        const pw = size * 0.34;
        const ph = size * 0.28;
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -ph * 0.25, pw * 0.34, Math.PI, 0, false);
        ctx.stroke();
        ctx.fillStyle = "#94a3b8";
        this._roundRect(ctx, -pw / 2, -ph * 0.2, pw, ph, 2);
        ctx.fill();
      } else {
        ctx.shadowColor = block.color;
        ctx.shadowBlur = isActive ? 18 + blockPulse * 14 : 6;
        this._roundRect(ctx, -half, -half, size, size, r);
        ctx.fillStyle = isActive ? block.color : `${block.color}44`;
        ctx.fill();

        ctx.lineWidth = isActive ? 2.5 : 1.6;
        ctx.strokeStyle = isActive ? "#ffffff" : block.color;
        ctx.stroke();

        // Pattern indicator symbol (● every beat, ◆ 1&3, ▲ offbeat) or beat number (1..4)
        const patternMeta = RHYTHM_PATTERNS[block.pattern];
        const glyph = patternMeta?.symbol || String(block.assignedBeat + 1);
        ctx.shadowBlur = 0;
        ctx.fillStyle = isActive ? "#06070d" : "#e8f4ff";
        ctx.font = `800 ${Math.max(11, Math.floor(tileSize * 0.28))}px "Cascadia Code", "Consolas", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(glyph, 0, 1);
      }

      // Direction indicator chevron for moving blocks
      if (block.isMovingBlock && !block.locked) {
        const nextDir = block.getNextDirection();
        if (nextDir && (nextDir.dx !== 0 || nextDir.dy !== 0)) {
          const angle = Math.atan2(nextDir.dy, nextDir.dx);
          ctx.save();
          ctx.rotate(angle);
          ctx.translate(half + 6, 0);
          ctx.fillStyle = isActive ? "#ffffff" : block.color;
          ctx.beginPath();
          ctx.moveTo(5, 0);
          ctx.lineTo(-3, -4);
          ctx.lineTo(-3, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();
    }
  }

  _drawResonanceCore(ctx, core, originX, originY, tileSize, beatState) {
    const pulse = beatState?.isActive ? beatState.pulse : 0.5;
    const shakeX = core.shakeTimer > 0 ? Math.sin(core.shakeTimer * 95) * 6 : 0;
    const cx = originX + (core.x + 0.5) * tileSize + shakeX;
    const cy = originY + (core.y + 0.5) * tileSize;
    const baseR = tileSize * (0.48 + pulse * 0.14);

    ctx.save();
    ctx.translate(cx, cy);

    // Outer stability ring
    ctx.strokeStyle = core.shielded ? "#ffb703" : core.color;
    ctx.lineWidth = 3;
    ctx.shadowColor = core.shielded ? "#ffb703" : core.color;
    ctx.shadowBlur = 18 + pulse * 14;
    if (core.shielded) ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Core orb
    ctx.fillStyle = core.color;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // HP & pattern indicator
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#06070d";
    ctx.font = `800 ${Math.max(12, Math.floor(tileSize * 0.34))}px "Cascadia Code", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(core.shielded ? "SW" : String(core.hp), 0, 1);

    ctx.restore();
  }

  _drawParticles(ctx, particleSystem, originX, originY, tileSize) {
    ctx.save();
    for (const p of particleSystem.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      const px = originX + p.x * tileSize;
      const py = originY + p.y * tileSize;
      const sz = Math.max(2, p.size * tileSize * alpha);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
    }
    ctx.restore();
  }

  _drawBeatIndicator(ctx, beatState, accent, theme) {
    const barW = Math.min(340, this.width * 0.68);
    const barH = 8;
    const x = Math.floor((this.width - barW) / 2);
    const y = this.height - 28;
    const midX = x + barW / 2;

    ctx.save();

    // Outer track
    this._roundRect(ctx, x, y, barW, barH, 4);
    ctx.fillStyle = "rgba(13, 19, 36, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(0, 240, 255, 0.28)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Timing tolerance bands around center target
    const halfBeatMs = (beatState.secondsPerBeat * 1000) / 2;
    const goodFrac = Math.min(1, GAME_CONFIG.rhythm.goodMs / halfBeatMs);
    const perfectFrac = Math.min(1, GAME_CONFIG.rhythm.perfectMs / halfBeatMs);

    const goodW = (barW / 2) * goodFrac;
    ctx.fillStyle = "rgba(0, 240, 255, 0.18)";
    ctx.fillRect(midX - goodW, y + 1, goodW * 2, barH - 2);

    const perfectW = (barW / 2) * perfectFrac;
    ctx.fillStyle = "rgba(57, 255, 20, 0.28)";
    ctx.fillRect(midX - perfectW, y + 1, perfectW * 2, barH - 2);

    // Sweeping pulse markers converging from both edges to center on each beat
    const travel = (barW / 2) * beatState.beatPhase;
    const leftMarkerX = x + travel;
    const rightMarkerX = x + barW - travel;

    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 10;
    ctx.fillRect(leftMarkerX - 2, y - 3, 4, barH + 6);
    ctx.fillRect(rightMarkerX - 2, y - 3, 4, barH + 6);

    // Center target diamond / tick synchronized to beat pulse
    const centerRadius = 5 + beatState.pulse * 4;
    ctx.fillStyle = beatState.pulse > 0.55 ? theme.judgementPerfect : theme.playerAccent;
    ctx.shadowColor = theme.judgementPerfect;
    ctx.shadowBlur = 8 + beatState.pulse * 12;
    ctx.beginPath();
    ctx.arc(midX, y + barH / 2, centerRadius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle 4-beat bar dots above indicator
    const dotSpacing = 16;
    const dotsStartX = midX - (dotSpacing * 3) / 2;
    const dotsY = y - 14;
    ctx.shadowBlur = 0;
    for (let i = 0; i < 4; i += 1) {
      const active = i === beatState.beatInBar;
      ctx.fillStyle = active ? accent : "rgba(127, 148, 181, 0.3)";
      ctx.beginPath();
      ctx.arc(dotsStartX + i * dotSpacing, dotsY, active ? 3.8 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawPatternLegend(ctx) {
    const items = [
      { symbol: "●", label: "EVERY BEAT", color: "#00f0ff" },
      { symbol: "◆", label: "1 & 3", color: "#ffb703" },
      { symbol: "▲", label: "OFFBEAT", color: "#ff2e97" },
    ];
    const spacing = 104;
    const totalW = spacing * items.length;
    const startX = (this.width - totalW) / 2 + spacing / 2;
    const y = this.height - 56;

    ctx.save();
    ctx.font = '700 10px "Cascadia Code", "Consolas", monospace';
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";

    items.forEach((item, idx) => {
      const cx = startX + idx * spacing;
      ctx.fillStyle = item.color;
      ctx.fillText(`${item.symbol} ${item.label}`, cx, y);
    });
    ctx.restore();
  }

  _drawJudgement(ctx, judgement, alpha, theme) {
    const colorMap = {
      PERFECT: theme.judgementPerfect,
      GOOD: theme.judgementGood,
      MISS: theme.judgementMiss,
      LOCKED: "#ffb703",
      DECOY: "#ff2e97",
      SEQUENCE: "#ff3b5c",
    };
    const color = colorMap[judgement.rating] || theme.playerCore;
    const sign = judgement.offsetMs >= 0 ? "+" : "";
    const msText =
      judgement.rating === "LOCKED"
        ? "ACTIVATE SWITCH"
        : judgement.rating === "DECOY"
          ? "-100 PTS · AVOID ×"
          : judgement.rating === "SEQUENCE"
            ? "WRONG ORDER — RETRY 1→2"
            : `${sign}${Math.round(judgement.offsetMs)}ms`;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = '800 18px "Cascadia Code", "Consolas", monospace';
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillText(judgement.rating, this.width / 2, this.height - 62);

    ctx.shadowBlur = 0;
    ctx.font = '600 11px "Cascadia Code", "Consolas", monospace';
    ctx.fillStyle = "rgba(232, 244, 255, 0.78)";
    ctx.fillText(msText, this.width / 2, this.height - 46);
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
