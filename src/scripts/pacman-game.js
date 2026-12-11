/**
 * Retro Pac-Man Canvas Engine (Single Level)
 * - Refresh-rate independent physics (normalized via delta-time to 60 FPS standard)
 * - Smooth arcade movement & turn buffering with responsive corner rounding
 * - 4 ghosts: Blinky, Pinky, Inky, Clyde with staggered release, AI, frightened mode, and balanced eye return
 * - Procedural Web Audio API sound synthesizer
 * - Real-time milliseconds timer & high-score integration
 * - Mobile virtual D-pad + touch swipe + keyboard controls
 */

import { formatTime } from './scoreboard.js';

// Sound Synthesizer via Web Audio API (Zero external assets)
class PacAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.wakaAlt = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playWaka() {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const freq = this.wakaAlt ? 360 : 480;
      this.wakaAlt = !this.wakaAlt;

      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.7, this.ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch (e) {}
  }

  playPowerPellet() {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(550, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(880, this.ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.18);
    } catch (e) {}
  }

  playEatGhost() {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.28);

      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.3);
    } catch (e) {}
  }

  playDeath() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';

      const notes = [600, 560, 520, 480, 440, 400, 360, 320, 280, 240, 200];
      notes.forEach((freq, idx) => {
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      });

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + notes.length * 0.06);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + notes.length * 0.06);
    } catch (e) {}
  }

  playVictory() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [261.63, 329.63, 392.00, 523.25, 392.00, 523.25, 659.25, 783.99];
      const durations = [0.12, 0.12, 0.12, 0.2, 0.12, 0.12, 0.18, 0.4];

      let t = now;
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, t);

        const dur = durations[idx];
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
        t += dur;
      });
    } catch (e) {}
  }

  playCountdownBeep(isFinal = false) {
    if (this.muted || !this.ctx) return;
    try {
      this.init();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isFinal ? 'triangle' : 'square';
      const freq = isFinal ? 880 : 440;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isFinal ? 0.28 : 0.14));
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + (isFinal ? 0.28 : 0.14));
    } catch (e) {}
  }
}

// 19 x 21 Classic Arcade Single Level Maze
// 1 = Wall, 2 = Pellet, 3 = Energizer, 0 = Empty Path, 4 = Ghost House, 5 = Ghost Door
const MAZE_MAP = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,3,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,3,1],
  [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
  [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
  [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
  [1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1],
  [1,1,1,1,2,1,0,0,0,0,0,0,0,1,2,1,1,1,1],
  [1,1,1,1,2,1,0,1,1,5,1,1,0,1,2,1,1,1,1],
  [0,0,0,0,2,0,0,1,4,4,4,1,0,0,2,0,0,0,0],
  [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
  [1,1,1,1,2,1,0,0,0,0,0,0,0,1,2,1,1,1,1],
  [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
  [1,3,2,1,2,2,2,2,2,0,2,2,2,2,2,1,2,3,1],
  [1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1],
  [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
  [1,2,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,2,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const COLS = 19;
const ROWS = 21;
const TILE_SIZE = 19; // px per tile

export class PacmanGame {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.options = options;
    this.audio = new PacAudio();

    this.onVictory = options.onVictory || (() => {});
    this.onGameOver = options.onGameOver || (() => {});
    this.onScoreUpdate = options.onScoreUpdate || (() => {});
    this.onTimeUpdate = options.onTimeUpdate || (() => {});
    this.onLivesUpdate = options.onLivesUpdate || (() => {});

    this.width = COLS * TILE_SIZE;
    this.height = ROWS * TILE_SIZE;
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    this.grid = [];
    this.totalPellets = 0;
    this.pelletsLeft = 0;
    this.score = 0;
    this.lives = 3;

    this.gameRunning = false;
    this.gameWon = false;
    this.gameLost = false;
    this.hasStartedMoving = false;
    this.startTime = 0;
    this.elapsedTime = 0;

    this.frightenedTimer = 0;
    this.ghostScoreMultiplier = 200;

    this.activeKeys = new Set();
    this.dpadActiveDir = null;

    this.pacman = {
      x: 9 * TILE_SIZE + TILE_SIZE / 2,
      y: 16 * TILE_SIZE + TILE_SIZE / 2,
      dirX: 0,
      dirY: 0,
      nextDirX: 0,
      nextDirY: 0,
      speed: 1.55, // pixels per 60fps unit (~93 px/sec)
      mouth: 0.2,
      mouthSpeed: 0.035,
      angle: 0
    };

    this.ghosts = [];
    this.animFrameId = null;
    this.lastFrameTime = 0;
    this.keyDownHandler = null;
    this.keyUpHandler = null;
    this.blurHandler = null;

    this.initInput();
    this.resetMaze();
    this.resetPositions();
    this.draw();
  }

  resetMaze() {
    this.grid = [];
    this.totalPellets = 0;
    for (let r = 0; r < ROWS; r++) {
      this.grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        const val = MAZE_MAP[r][c];
        this.grid[r][c] = val;
        if (val === 2 || val === 3) {
          this.totalPellets++;
        }
      }
    }
    this.pelletsLeft = this.totalPellets;
  }

  resetPositions() {
    this.pacman.x = 9 * TILE_SIZE + TILE_SIZE / 2;
    this.pacman.y = 16 * TILE_SIZE + TILE_SIZE / 2;
    this.pacman.dirX = 0;
    this.pacman.dirY = 0;
    this.pacman.nextDirX = 0;
    this.pacman.nextDirY = 0;
    this.pacman.angle = 0;
    this.activeKeys.clear();
    this.dpadActiveDir = null;

    this.ghosts = [
      {
        name: 'blinky',
        color: '#FF3850',
        x: 9 * TILE_SIZE + TILE_SIZE / 2,
        y: 8 * TILE_SIZE + TILE_SIZE / 2,
        dirX: -1,
        dirY: 0,
        speed: 1.38,
        state: 'chase',
        releaseTimer: 0,
        recoveryTimer: 0,
        lastTileKey: '',
        scatterCorner: { c: 17, r: 1 }
      },
      {
        name: 'pinky',
        color: '#FF88CC',
        x: 9 * TILE_SIZE + TILE_SIZE / 2,
        y: 10 * TILE_SIZE + TILE_SIZE / 2,
        dirX: 0,
        dirY: -1,
        speed: 1.28,
        state: 'waiting',
        releaseTimer: 1.5,
        recoveryTimer: 0,
        lastTileKey: '',
        scatterCorner: { c: 1, r: 1 }
      },
      {
        name: 'inky',
        color: '#38D9E8',
        x: 8 * TILE_SIZE + TILE_SIZE / 2,
        y: 10 * TILE_SIZE + TILE_SIZE / 2,
        dirX: 0,
        dirY: -1,
        speed: 1.20,
        state: 'waiting',
        releaseTimer: 4.0,
        recoveryTimer: 0,
        lastTileKey: '',
        scatterCorner: { c: 17, r: 19 }
      },
      {
        name: 'clyde',
        color: '#FFA940',
        x: 10 * TILE_SIZE + TILE_SIZE / 2,
        y: 10 * TILE_SIZE + TILE_SIZE / 2,
        dirX: 0,
        dirY: -1,
        speed: 1.12,
        state: 'waiting',
        releaseTimer: 7.0,
        recoveryTimer: 0,
        lastTileKey: '',
        scatterCorner: { c: 1, r: 19 }
      }
    ];
  }

  isTileWalkable(c, r, isGhost = false, ghostState = '') {
    // Tunnel wrap at row 10
    if (r === 10 && (c < 0 || c >= COLS)) return true;
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;

    const val = this.grid[r][c];
    if (val === 1) return false; // Wall
    if (val === 5) {
      // Ghost door
      return isGhost && (ghostState === 'exiting' || ghostState === 'eaten');
    }
    if (val === 4) {
      // Ghost house interior
      return isGhost;
    }
    return true;
  }

  start() {
    this.audio.init();
    this.resetMaze();
    this.resetPositions();

    this.score = 0;
    this.lives = 3;
    this.gameRunning = true;
    this.gameWon = false;
    this.gameLost = false;
    this.hasStartedMoving = false;
    this.startTime = performance.now();
    this.elapsedTime = 0;
    this.frightenedTimer = 0;

    this.onScoreUpdate(this.score);
    this.onLivesUpdate(this.lives);
    this.onTimeUpdate(formatTime(0));

    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  stop() {
    this.gameRunning = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  resetState() {
    this.stop();
    this.resetMaze();
    this.resetPositions();
    this.score = 0;
    this.lives = 3;
    this.gameWon = false;
    this.gameLost = false;
    this.hasStartedMoving = false;
    this.elapsedTime = 0;
    this.frightenedTimer = 0;
    this.activeKeys.clear();
    this.dpadActiveDir = null;
    this.onScoreUpdate(this.score);
    this.onLivesUpdate(this.lives);
    this.onTimeUpdate(formatTime(0));
    this.draw();
  }

  destroy() {
    this.stop();
    if (this.keyDownHandler) window.removeEventListener('keydown', this.keyDownHandler);
    if (this.keyUpHandler) window.removeEventListener('keyup', this.keyUpHandler);
    if (this.blurHandler) window.removeEventListener('blur', this.blurHandler);
  }

  initInput() {
    const isControlKey = (key) =>
      ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 's', 'a', 'd'].includes(key.toLowerCase());

    this.keyDownHandler = (e) => {
      if (!this.gameRunning) return;
      const key = e.key.toLowerCase();
      if (isControlKey(key)) {
        this.audio.init();
        if (!this.hasStartedMoving) {
          this.hasStartedMoving = true;
          this.startTime = performance.now();
        }
        this.activeKeys.add(key);
        this.updateDirectionFromKeys();
        e.preventDefault();
        e.stopPropagation();
      }
    };

    this.keyUpHandler = (e) => {
      const key = e.key.toLowerCase();
      if (isControlKey(key)) {
        this.activeKeys.delete(key);
        this.updateDirectionFromKeys();
        e.preventDefault();
        e.stopPropagation();
      }
    };

    this.blurHandler = () => {
      this.activeKeys.clear();
      this.updateDirectionFromKeys();
    };

    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
    window.addEventListener('blur', this.blurHandler);

    // Swipe controls on canvas for mobile
    let touchStartX = 0;
    let touchStartY = 0;
    this.canvas.addEventListener('touchstart', (e) => {
      this.audio.init();
      if (e.touches && e.touches[0]) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    this.canvas.addEventListener('touchend', (e) => {
      if (!this.gameRunning) return;
      if (e.changedTouches && e.changedTouches[0]) {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 16 || Math.abs(dy) > 16) {
          if (!this.hasStartedMoving) {
            this.hasStartedMoving = true;
            this.startTime = performance.now();
          }
          if (Math.abs(dx) > Math.abs(dy)) {
            this.setDpadDirection({ dx: dx > 0 ? 1 : -1, dy: 0 }, true);
          } else {
            this.setDpadDirection({ dx: 0, dy: dy > 0 ? 1 : -1 }, true);
          }
        }
      }
    }, { passive: true });
  }

  updateDirectionFromKeys() {
    if (this.dpadActiveDir) {
      this.setDirection(this.dpadActiveDir.dx, this.dpadActiveDir.dy);
      return;
    }
    if (this.activeKeys.size === 0) {
      // Classic arcade Pac-Man: keep cruising forward smoothly!
      return;
    }

    const keys = Array.from(this.activeKeys);
    const lastKey = keys[keys.length - 1];
    let dx = 0, dy = 0;
    if (lastKey === 'arrowup' || lastKey === 'w') { dx = 0; dy = -1; }
    else if (lastKey === 'arrowdown' || lastKey === 's') { dx = 0; dy = 1; }
    else if (lastKey === 'arrowleft' || lastKey === 'a') { dx = -1; dy = 0; }
    else if (lastKey === 'arrowright' || lastKey === 'd') { dx = 1; dy = 0; }

    if (dx !== 0 || dy !== 0) {
      this.setDirection(dx, dy);
    }
  }

  setDpadDirection(dir) {
    if (!this.hasStartedMoving && dir) {
      this.hasStartedMoving = true;
      this.startTime = performance.now();
    }

    if (dir) {
      this.dpadActiveDir = dir;
      this.setDirection(dir.dx, dir.dy);
    } else {
      this.dpadActiveDir = null;
    }
  }

  setDirection(dx, dy) {
    if (dx === 0 && dy === 0) return;
    this.pacman.nextDirX = dx;
    this.pacman.nextDirY = dy;

    // Instant 180-degree turn at any position
    if ((dx === -this.pacman.dirX && dx !== 0) || (dy === -this.pacman.dirY && dy !== 0)) {
      this.pacman.dirX = dx;
      this.pacman.dirY = dy;
      this.pacman.nextDirX = 0;
      this.pacman.nextDirY = 0;
      return;
    }

    const curC = Math.round((this.pacman.x - TILE_SIZE / 2) / TILE_SIZE);
    const curR = Math.round((this.pacman.y - TILE_SIZE / 2) / TILE_SIZE);
    const cx = curC * TILE_SIZE + TILE_SIZE / 2;
    const cy = curR * TILE_SIZE + TILE_SIZE / 2;

    if (this.pacman.dirX === 0 && this.pacman.dirY === 0) {
      // Stopped at wall or start: immediately take direction if walkable
      if (this.isTileWalkable(curC + dx, curR + dy, false)) {
        this.pacman.x = cx;
        this.pacman.y = cy;
        this.pacman.dirX = dx;
        this.pacman.dirY = dy;
        this.pacman.nextDirX = 0;
        this.pacman.nextDirY = 0;
      }
    } else {
      // Turning perpendicular while moving: allow smooth corner rounding if close to center
      const distToCenter = Math.hypot(this.pacman.x - cx, this.pacman.y - cy);
      if (distToCenter <= 8.5 && this.isTileWalkable(curC + dx, curR + dy, false)) {
        this.pacman.x = cx;
        this.pacman.y = cy;
        this.pacman.dirX = dx;
        this.pacman.dirY = dy;
        this.pacman.nextDirX = 0;
        this.pacman.nextDirY = 0;
      }
    }
  }

  loop(currentTime) {
    if (!this.gameRunning) return;

    if (!this.lastFrameTime) this.lastFrameTime = currentTime;
    const rawDt = (currentTime - this.lastFrameTime) / 1000;
    this.lastFrameTime = currentTime;

    // Normalise delta time against standard 60fps
    // Clamp dt between 0.001 and 0.05 to avoid tab-switch physics explosions
    const dt = Math.max(0.001, Math.min(rawDt, 0.05));
    const timeScale = dt * 60; // Exactly 1.0 at 60fps, 0.416 at 144fps, 0.25 at 240fps

    this.update(dt, timeScale);
    this.draw();

    if (this.gameRunning) {
      this.animFrameId = requestAnimationFrame((t) => this.loop(t));
    }
  }

  update(dt, timeScale) {
    if (this.gameWon || this.gameLost) return;

    // Timer update (starts upon first user move)
    if (this.hasStartedMoving) {
      this.elapsedTime = (performance.now() - this.startTime) / 1000;
      this.onTimeUpdate(formatTime(this.elapsedTime));
    } else {
      this.onTimeUpdate(formatTime(0));
    }

    // Frightened ghost timer countdown
    if (this.frightenedTimer > 0) {
      this.frightenedTimer -= dt;
      if (this.frightenedTimer <= 0) {
        this.ghosts.forEach(g => {
          if (g.state === 'frightened') g.state = 'chase';
        });
        this.ghostScoreMultiplier = 200;
      }
    }

    // Move Pac-Man with framerate-independent speed
    this.updatePacman(timeScale);

    // Eat pellets
    this.checkPellets();

    // Update Ghost states & movement
    this.updateGhosts(dt, timeScale);

    // Check collisions
    this.checkGhostCollisions();
  }

  updatePacman(timeScale) {
    const p = this.pacman;
    const step = p.speed * timeScale;
    const curC = Math.round((p.x - TILE_SIZE / 2) / TILE_SIZE);
    const curR = Math.round((p.y - TILE_SIZE / 2) / TILE_SIZE);
    const cx = curC * TILE_SIZE + TILE_SIZE / 2;
    const cy = curR * TILE_SIZE + TILE_SIZE / 2;
    const distToCenter = Math.hypot(p.x - cx, p.y - cy);

    // 1. Buffered direction change check
    if (p.nextDirX !== 0 || p.nextDirY !== 0) {
      const isReverse = (p.nextDirX === -p.dirX && p.nextDirX !== 0) ||
                        (p.nextDirY === -p.dirY && p.nextDirY !== 0);

      if (isReverse) {
        p.dirX = p.nextDirX;
        p.dirY = p.nextDirY;
        p.nextDirX = 0;
        p.nextDirY = 0;
      } else {
        const canTurn = this.isTileWalkable(curC + p.nextDirX, curR + p.nextDirY, false);
        const turnTolerance = Math.max(8.0, step * 2.0);

        if (canTurn && (distToCenter <= turnTolerance || (p.dirX === 0 && p.dirY === 0))) {
          p.x = cx;
          p.y = cy;
          p.dirX = p.nextDirX;
          p.dirY = p.nextDirY;
          p.nextDirX = 0;
          p.nextDirY = 0;
        }
      }
    }

    // 2. Forward movement with timeScale
    if (p.dirX !== 0 || p.dirY !== 0) {
      const nextX = p.x + p.dirX * step;
      const nextY = p.y + p.dirY * step;

      // Warp tunnel at row 10
      if (curR === 10) {
        if (nextX < -TILE_SIZE / 2) {
          p.x = COLS * TILE_SIZE + TILE_SIZE / 2;
          return;
        } else if (nextX > COLS * TILE_SIZE + TILE_SIZE / 2) {
          p.x = -TILE_SIZE / 2;
          return;
        }
      }

      const wallAhead = !this.isTileWalkable(curC + p.dirX, curR + p.dirY, false);

      if (wallAhead) {
        // Approaching wall: stop cleanly at corridor center
        if (p.dirX > 0 && nextX >= cx) {
          p.x = cx;
          p.dirX = 0;
        } else if (p.dirX < 0 && nextX <= cx) {
          p.x = cx;
          p.dirX = 0;
        } else if (p.dirY > 0 && nextY >= cy) {
          p.y = cy;
          p.dirY = 0;
        } else if (p.dirY < 0 && nextY <= cy) {
          p.y = cy;
          p.dirY = 0;
        } else {
          p.x = nextX;
          p.y = nextY;
        }

        // If stopped at wall, immediately take buffered turn if available
        if (p.dirX === 0 && p.dirY === 0 && (p.nextDirX !== 0 || p.nextDirY !== 0)) {
          if (this.isTileWalkable(curC + p.nextDirX, curR + p.nextDirY, false)) {
            p.x = cx;
            p.y = cy;
            p.dirX = p.nextDirX;
            p.dirY = p.nextDirY;
            p.nextDirX = 0;
            p.nextDirY = 0;
          }
        }
      } else {
        p.x = nextX;
        p.y = nextY;
        // Keep perpendicular axis strictly locked to corridor center
        if (p.dirX !== 0) p.y = cy;
        if (p.dirY !== 0) p.x = cx;
      }

      // Mouth animation
      p.mouth += p.mouthSpeed * timeScale;
      if (p.mouth > 0.45 || p.mouth < 0.05) {
        p.mouthSpeed = -p.mouthSpeed;
      }

      // Rotation angle
      if (p.dirX === 1) p.angle = 0;
      else if (p.dirX === -1) p.angle = Math.PI;
      else if (p.dirY === 1) p.angle = Math.PI / 2;
      else if (p.dirY === -1) p.angle = -Math.PI / 2;
    }
  }

  checkPellets() {
    const curC = Math.round((this.pacman.x - TILE_SIZE / 2) / TILE_SIZE);
    const curR = Math.round((this.pacman.y - TILE_SIZE / 2) / TILE_SIZE);

    if (curR >= 0 && curR < ROWS && curC >= 0 && curC < COLS) {
      const val = this.grid[curR][curC];
      if (val === 2) {
        // Small pellet
        this.grid[curR][curC] = 0;
        this.pelletsLeft--;
        this.score += 10;
        this.onScoreUpdate(this.score);
        this.audio.playWaka();
        this.checkWinCondition();
      } else if (val === 3) {
        // Energizer / Power Pellet
        this.grid[curR][curC] = 0;
        this.pelletsLeft--;
        this.score += 50;
        this.onScoreUpdate(this.score);
        this.audio.playPowerPellet();

        // Trigger Frightened Mode
        this.frightenedTimer = 8.0;
        this.ghostScoreMultiplier = 200;
        this.ghosts.forEach(g => {
          if (g.state !== 'eaten' && g.state !== 'waiting' && g.state !== 'exiting' && g.state !== 'recovering') {
            g.state = 'frightened';
            g.dirX = -g.dirX;
            g.dirY = -g.dirY;
          }
        });
        this.checkWinCondition();
      }
    }
  }

  updateGhosts(dt, timeScale) {
    const doorTargetX = 9 * TILE_SIZE + TILE_SIZE / 2;
    const doorTargetY = 8 * TILE_SIZE + TILE_SIZE / 2;
    const houseCenterY = 10 * TILE_SIZE + TILE_SIZE / 2;

    this.ghosts.forEach(ghost => {
      // 1. Release from ghost house
      if (ghost.state === 'waiting') {
        if (this.elapsedTime >= ghost.releaseTimer) {
          ghost.state = 'exiting';
        } else {
          // Bob up and down inside house
          ghost.y = houseCenterY + Math.sin(this.elapsedTime * 6) * 3;
          return;
        }
      }

      // 2. Recovering in ghost house after being eaten
      if (ghost.state === 'recovering') {
        ghost.recoveryTimer -= dt;
        ghost.y = houseCenterY + Math.sin(this.elapsedTime * 6) * 3;
        if (ghost.recoveryTimer <= 0) {
          ghost.state = 'exiting';
        }
        return;
      }

      // 3. Exiting ghost house
      if (ghost.state === 'exiting') {
        const step = ghost.speed * timeScale;
        if (Math.abs(ghost.x - doorTargetX) > 1.5) {
          ghost.x += Math.sign(doorTargetX - ghost.x) * step;
        } else {
          ghost.x = doorTargetX;
          if (ghost.y > doorTargetY) {
            ghost.y -= step;
          } else {
            ghost.y = doorTargetY;
            ghost.state = 'chase';
            ghost.dirX = -1;
            ghost.dirY = 0;
          }
        }
        return;
      }

      // 4. Eaten eyes returning to house
      if (ghost.state === 'eaten') {
        const dist = Math.hypot(ghost.x - doorTargetX, ghost.y - houseCenterY);
        if (dist < 6) {
          ghost.x = doorTargetX;
          ghost.y = houseCenterY;
          ghost.state = 'recovering';
          ghost.recoveryTimer = 2.0; // 2 seconds delay in house to regenerate before coming out
          return;
        }
      }

      // 5. Regular tile navigation
      const curC = Math.round((ghost.x - TILE_SIZE / 2) / TILE_SIZE);
      const curR = Math.round((ghost.y - TILE_SIZE / 2) / TILE_SIZE);
      const cx = curC * TILE_SIZE + TILE_SIZE / 2;
      const cy = curR * TILE_SIZE + TILE_SIZE / 2;
      const distToCenter = Math.hypot(ghost.x - cx, ghost.y - cy);
      const tileKey = `${curC},${curR}`;
      const step = ghost.speed * timeScale;

      if (ghost.lastTileKey !== tileKey && distToCenter <= Math.max(2.5, step * 1.5)) {
        ghost.lastTileKey = tileKey;
        ghost.x = cx;
        ghost.y = cy;

        const possibleMoves = [
          { dx: 0, dy: -1 },
          { dx: -1, dy: 0 },
          { dx: 0, dy: 1 },
          { dx: 1, dy: 0 }
        ].filter(d => {
          if (d.dx === -ghost.dirX && d.dy === -ghost.dirY && (ghost.dirX !== 0 || ghost.dirY !== 0)) {
            return false;
          }
          return this.isTileWalkable(curC + d.dx, curR + d.dy, true, ghost.state);
        });

        if (possibleMoves.length > 0) {
          if (ghost.state === 'frightened') {
            const pick = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
            ghost.dirX = pick.dx;
            ghost.dirY = pick.dy;
          } else {
            let targetC = 9;
            let targetR = 16;

            if (ghost.state === 'eaten') {
              targetC = 9;
              targetR = 9;
            } else if (ghost.name === 'blinky') {
              targetC = Math.round((this.pacman.x - TILE_SIZE / 2) / TILE_SIZE);
              targetR = Math.round((this.pacman.y - TILE_SIZE / 2) / TILE_SIZE);
            } else if (ghost.name === 'pinky') {
              targetC = Math.round((this.pacman.x - TILE_SIZE / 2) / TILE_SIZE) + this.pacman.dirX * 4;
              targetR = Math.round((this.pacman.y - TILE_SIZE / 2) / TILE_SIZE) + this.pacman.dirY * 4;
            } else if (ghost.name === 'inky') {
              targetC = Math.round((this.pacman.x - TILE_SIZE / 2) / TILE_SIZE) + this.pacman.dirX * 2;
              targetR = Math.round((this.pacman.y - TILE_SIZE / 2) / TILE_SIZE) + this.pacman.dirY * 2;
            } else {
              const pacC = Math.round((this.pacman.x - TILE_SIZE / 2) / TILE_SIZE);
              const pacR = Math.round((this.pacman.y - TILE_SIZE / 2) / TILE_SIZE);
              const d = Math.hypot(curC - pacC, curR - pacR);
              if (d > 6) {
                targetC = pacC;
                targetR = pacR;
              } else {
                targetC = ghost.scatterCorner.c;
                targetR = ghost.scatterCorner.r;
              }
            }

            possibleMoves.sort((a, b) => {
              const distA = Math.hypot(curC + a.dx - targetC, curR + a.dy - targetR);
              const distB = Math.hypot(curC + b.dx - targetC, curR + b.dy - targetR);
              return distA - distB;
            });

            ghost.dirX = possibleMoves[0].dx;
            ghost.dirY = possibleMoves[0].dy;
          }
        } else {
          ghost.dirX = -ghost.dirX;
          ghost.dirY = -ghost.dirY;
        }
      }

      let currentSpeed = ghost.speed * timeScale;
      if (ghost.state === 'frightened') {
        currentSpeed *= 0.58;
      } else if (ghost.state === 'eaten') {
        currentSpeed *= 1.35; // Balanced, smooth return speed (reduced from 2.2)
      } else if (curR === 10 && (curC <= 3 || curC >= 15)) {
        // Slow down ghosts inside tunnel
        currentSpeed *= 0.55;
      }

      ghost.x += ghost.dirX * currentSpeed;
      ghost.y += ghost.dirY * currentSpeed;

      // Tunnel warp at row 10
      if (curR === 10) {
        if (ghost.x < -TILE_SIZE / 2) ghost.x = COLS * TILE_SIZE + TILE_SIZE / 2;
        else if (ghost.x > COLS * TILE_SIZE + TILE_SIZE / 2) ghost.x = -TILE_SIZE / 2;
      }
    });
  }

  checkGhostCollisions() {
    for (const ghost of this.ghosts) {
      if (ghost.state === 'waiting' || ghost.state === 'exiting' || ghost.state === 'recovering') continue;

      const dist = Math.hypot(this.pacman.x - ghost.x, this.pacman.y - ghost.y);
      if (dist < TILE_SIZE * 0.75) {
        if (ghost.state === 'frightened') {
          // Eat Ghost!
          ghost.state = 'eaten';
          this.score += this.ghostScoreMultiplier;
          this.ghostScoreMultiplier *= 2;
          this.onScoreUpdate(this.score);
          this.audio.playEatGhost();
        } else if (ghost.state === 'chase' || ghost.state === 'scatter') {
          // Pac-Man hit!
          this.lives--;
          this.onLivesUpdate(this.lives);
          this.audio.playDeath();

          if (this.lives <= 0) {
            this.gameLost = true;
            this.stop();
            this.onGameOver({ score: this.score, time: this.elapsedTime });
          } else {
            this.resetPositions();
          }
          break;
        }
      }
    }
  }

  checkWinCondition() {
    if (this.pelletsLeft <= 0 && !this.gameWon) {
      this.gameWon = true;
      this.stop();
      this.audio.playVictory();
      this.onVictory({
        score: this.score,
        time: this.elapsedTime
      });
    }
  }

  draw() {
    this.ctx.fillStyle = '#0E0D12';
    this.ctx.fillRect(0, 0, this.width, this.height);

    // Draw Maze Walls & Pellets
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const val = this.grid[r][c];
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;

        if (val === 1) {
          // Wall
          this.ctx.fillStyle = '#1A3344';
          this.ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          this.ctx.strokeStyle = '#4EC9C2';
          this.ctx.lineWidth = 1.2;
          this.ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        } else if (val === 5) {
          // Ghost door
          this.ctx.fillStyle = '#FFB8D2';
          this.ctx.fillRect(x, y + TILE_SIZE / 2 - 2, TILE_SIZE, 4);
        } else if (val === 2) {
          // Small Pellet
          this.ctx.fillStyle = '#FFDD99';
          this.ctx.beginPath();
          this.ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 2.4, 0, Math.PI * 2);
          this.ctx.fill();
        } else if (val === 3) {
          // Energizer (Pulsing)
          const pulse = (Math.sin(performance.now() * 0.008) + 1) * 0.5;
          const radius = 5 + pulse * 2.2;
          this.ctx.fillStyle = '#FFE66D';
          this.ctx.beginPath();
          this.ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, radius, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }
    }

    // Draw Ghosts
    this.ghosts.forEach(ghost => {
      this.drawGhost(ghost);
    });

    // Draw Pac-Man
    this.drawPacman();
  }

  drawPacman() {
    this.renderPacmanAt(this.pacman.x, this.pacman.y, this.pacman.angle);

    // Tunnel wrap duplicate render for seamless wrapping
    const curR = Math.round((this.pacman.y - TILE_SIZE / 2) / TILE_SIZE);
    if (curR === 10) {
      if (this.pacman.x < TILE_SIZE) {
        this.renderPacmanAt(this.pacman.x + COLS * TILE_SIZE, this.pacman.y, this.pacman.angle);
      } else if (this.pacman.x > (COLS - 1) * TILE_SIZE) {
        this.renderPacmanAt(this.pacman.x - COLS * TILE_SIZE, this.pacman.y, this.pacman.angle);
      }
    }
  }

  renderPacmanAt(x, y, angle) {
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(angle);

    this.ctx.fillStyle = '#FFD700';
    this.ctx.beginPath();
    const mouth = this.pacman.mouth * Math.PI;
    this.ctx.arc(0, 0, TILE_SIZE * 0.46, mouth, Math.PI * 2 - mouth);
    this.ctx.lineTo(0, 0);
    this.ctx.closePath();
    this.ctx.fill();

    // Eye
    this.ctx.fillStyle = '#0E0D12';
    this.ctx.beginPath();
    this.ctx.arc(TILE_SIZE * 0.08, -TILE_SIZE * 0.24, 1.8, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.restore();
  }

  drawGhost(ghost) {
    const x = ghost.x;
    const y = ghost.y;
    const r = TILE_SIZE * 0.44;

    this.ctx.save();

    let color = ghost.color;
    if (ghost.state === 'frightened') {
      const isFlashing = this.frightenedTimer < 2.5 && Math.floor(this.frightenedTimer * 5) % 2 === 0;
      color = isFlashing ? '#F8F9FA' : '#2D4BE8';
    }

    if (ghost.state !== 'eaten') {
      // Ghost Body
      this.ctx.fillStyle = color;
      if (ghost.state === 'recovering') {
        this.ctx.globalAlpha = 0.7;
      }
      this.ctx.beginPath();
      this.ctx.arc(x, y - r * 0.2, r, Math.PI, 0, false);
      this.ctx.lineTo(x + r, y + r * 0.8);

      // Scalloped bottom tentacles
      const step = (r * 2) / 3;
      this.ctx.lineTo(x + r - step * 0.5, y + r * 0.4);
      this.ctx.lineTo(x + r - step, y + r * 0.8);
      this.ctx.lineTo(x + r - step * 1.5, y + r * 0.4);
      this.ctx.lineTo(x - r, y + r * 0.8);

      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.globalAlpha = 1.0;
    }

    // Eyes
    const eyeOffsetX = ghost.dirX * 2.2;
    const eyeOffsetY = ghost.dirY * 2.2;

    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.beginPath();
    this.ctx.arc(x - r * 0.35, y - r * 0.25, 3.2, 0, Math.PI * 2);
    this.ctx.arc(x + r * 0.35, y - r * 0.25, 3.2, 0, Math.PI * 2);
    this.ctx.fill();

    // Pupils
    this.ctx.fillStyle = ghost.state === 'frightened' ? '#FFD700' : '#111827';
    this.ctx.beginPath();
    this.ctx.arc(x - r * 0.35 + eyeOffsetX, y - r * 0.25 + eyeOffsetY, 1.8, 0, Math.PI * 2);
    this.ctx.arc(x + r * 0.35 + eyeOffsetX, y - r * 0.25 + eyeOffsetY, 1.8, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.restore();
  }
}
