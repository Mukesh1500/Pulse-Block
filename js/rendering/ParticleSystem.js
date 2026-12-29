/**
 * ParticleSystem — Lightweight delta-time canvas particles for block destruction.
 */
export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  /**
   * Spawns a burst of neon shards at grid coordinates (gridX, gridY).
   */
  emitBurst(gridX, gridY, color, count = 18) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.6 + Math.random() * 3.4; // grid units per second
      const life = 0.35 + Math.random() * 0.35;
      this.particles.push({
        x: gridX + 0.5,
        y: gridY + 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 0.08 + Math.random() * 0.11,
        color,
        life,
        maxLife: life,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
  }

  clear() {
    this.particles.length = 0;
  }
}
