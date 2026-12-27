import { nextBall, randomOutcome } from '../utils/scoring.js';

export class Simulator {
  constructor({ store, publish, matchId = 'demo', intervalMs = 2500, random = Math.random }) {
    Object.assign(this, { store, publish, matchId, intervalMs, random });
    this.running = false;
    this.timer = null;
    this.inFlight = null;
  }

  // Safe to call repeatedly: there is only ever one loop.
  start() {
    if (this.running) return false;
    this.running = true;
    this.#schedule();
    return true;
  }

  stop() {
    const wasRunning = this.running;
    this.running = false;
    clearTimeout(this.timer);
    this.timer = null;
    return wasRunning;
  }

  // setTimeout chain, not setInterval: a slow database write can never overlap the next ball.
  #schedule() {
    if (!this.running || this.timer || this.inFlight) return;
    this.timer = setTimeout(async () => {
      this.timer = null;
      try {
        await this.tick();
      } catch (err) {
        console.error('Simulator tick failed, will retry:', err.message);
      }
      this.#schedule();
    }, this.intervalMs);
  }

  async tick() {
    if (this.inFlight) return this.inFlight;
    this.inFlight = (async () => {
      const match = await this.store.findMatch(this.matchId);
      // Reading the last saved ball each time means restarts and failed writes need no special handling.
      const previous = await this.store.latest(this.matchId);
      const saved = await this.store.insert(nextBall(match, previous, randomOutcome(this.random)));
      this.publish(saved); // only after it is persisted
      return saved;
    })();
    try {
      return await this.inFlight;
    } finally {
      this.inFlight = null;
    }
  }
}
