/**
 * 3D Free-Axis Trackball Globe (Fibonacci Sphere Tag Cloud)
 * - Canvas-based unrestricted 360° multi-axis 3D rotating sphere of skill logos and tags
 * - True 3D rotation matrix (Rodrigues' axis-angle formula)
 * - Free trackball mouse & touch dragging in all directions (X, Y, diagonal, 360° flip)
 * - Real-time inertia / momentum physics on release
 * - Geodesic shortest-arc navigation when cards are hovered on the right column
 */

export class Globe3D {
  constructor(canvasId, skills) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    this.skills = skills; // Array of skill objects { id, name, iconSvg, color }

    this.width = 0;
    this.height = 0;
    this.dpr = window.devicePixelRatio || 1;
    this.radius = 160;

    // 3x3 Rotation Matrix (Row-Major format)
    // Initially tilted slightly around X axis for an attractive 3D angle
    const initPitch = 0.22;
    const cosP = Math.cos(initPitch);
    const sinP = Math.sin(initPitch);
    this.matrix = [
      1, 0, 0,
      0, cosP, -sinP,
      0, sinP, cosP
    ];

    // Inertia & ambient drift state.
    //
    // A constant ambientSpeed is a metronome: the sphere completes a turn in
    // exactly the same time, every time, and the eye picks that up within a
    // couple of rotations. The drift below is the sum of two slow sines at an
    // irrational frequency ratio, so it wanders - sometimes slower, sometimes
    // very nearly stalling - and never repeats on a period anyone can feel.
    this.velX = 0;
    this.velY = 0;
    this.driftBase = 0.0026;
    this.driftPhase = Math.random() * 100;

    // Torque applied by the cursor hovering near the sphere, and by the page
    // being scrolled. Both are integrated as forces and bled off by drag,
    // rather than being written straight into the rotation - which is the
    // difference between the sphere reacting and the sphere being steered.
    this.pointer = { x: 0, y: 0, inside: false, strength: 0 };
    this.torqueX = 0;
    this.torqueY = 0;
    this.scrollSpin = 0;
    this.lastScrollY = window.scrollY;
    this.lastFrame = performance.now();

    // Focused skill state
    this.focusedSkillId = null;

    // Initialize Fibonacci points evenly across the entire 3D sphere
    this.nodes = [];
    this.initFibonacciNodes();

    // Cache parsed SVG images for high-speed canvas drawing
    this.iconImages = {};
    this.preloadIcons();

    this.resize();
    window.addEventListener('resize', () => this.resize());
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    // Mouse & Touch drag interaction
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.initMouseInteractions();

    this.isVisible = false;
    this.isRunning = false;
    this.animate = this.animate.bind(this);
    this.initVisibilityObserver();
  }

  initVisibilityObserver() {
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        this.isVisible = entry.isIntersecting;
        if (this.isVisible && !document.hidden) {
          this.startAnimation();
        } else {
          this.stopAnimation();
        }
      });
    }, { threshold: 0.05 });

    this.observer.observe(this.canvas);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden || !this.isVisible) {
        this.stopAnimation();
      } else {
        this.startAnimation();
      }
    });
  }

  startAnimation() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastFrame = performance.now();
    this.animFrameId = requestAnimationFrame(this.animate);
  }

  stopAnimation() {
    this.isRunning = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  initFibonacciNodes() {
    const N = this.skills.length;
    const goldenRatio = (1 + Math.sqrt(5)) / 2;

    this.nodes = this.skills.map((skill, i) => {
      // Full spherical Fibonacci distribution across entire 360° sphere
      const y = 1 - ((i + 0.5) / N) * 2;
      const radiusAtY = Math.sqrt(Math.max(0.001, 1 - y * y));
      const theta = 2 * Math.PI * i / goldenRatio;

      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      return {
        ...skill,
        baseX: x,
        baseY: y,
        baseZ: z,
        x: x,
        y: y,
        z: z,
        projX: 0,
        projY: 0,
        scale: 1,
        alpha: 1
      };
    });
  }

  preloadIcons() {
    // One image per theme: brand colours that vanish on the dark ground
    // (e.g. Ollama's black) ship a lighter fill in iconSvgDark. Data URIs
    // rather than blob URLs, which were never revoked.
    this.skills.forEach(skill => {
      const variants = { light: skill.iconSvg, dark: skill.iconSvgDark || skill.iconSvg };
      Object.entries(variants).forEach(([theme, svg]) => {
        if (!svg) return;
        const img = new Image();
        img.onload = () => {
          this.iconImages[`${skill.id}:${theme}`] = img;
        };
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      });
    });
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;

    // Temporarily clear inline width so parent can collapse cleanly on resize/orientation changes
    this.canvas.style.width = '100%';

    const rect = parent.getBoundingClientRect();
    if (rect.width === 0) return;

    this.dpr = window.devicePixelRatio || 1;
    this.width = Math.floor(rect.width);
    const isMobile = window.innerWidth <= 768;
    const isSmallMobile = window.innerWidth <= 480;
    const maxH = isSmallMobile ? 360 : (isMobile ? 400 : 550);
    this.height = Math.floor(Math.min(rect.width * 0.95, maxH));

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(this.dpr, this.dpr);

    // Original sphere radius preserved!
    // On desktop, 490 * 0.40 = 196px keeps the exact original full-scale radius.
    const baseRef = Math.min(this.width, isMobile ? this.height : 490);
    this.radius = baseRef * (isSmallMobile ? 0.34 : (isMobile ? 0.36 : 0.40));
  }

  /**
   * Rotate orientation matrix by an arbitrary screen-space unit axis and angle (Rodrigues formula)
   */
  rotateByAxisAngle(ux, uy, uz, angle) {
    if (Math.abs(angle) < 0.000001) return;
    const len = Math.hypot(ux, uy, uz);
    if (len < 0.000001) return;
    ux /= len; uy /= len; uz /= len;

    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const t = 1 - c;

    // Rodrigues rotation matrix R_delta
    const r00 = t * ux * ux + c;
    const r01 = t * ux * uy - s * uz;
    const r02 = t * ux * uz + s * uy;

    const r10 = t * ux * uy + s * uz;
    const r11 = t * uy * uy + c;
    const r12 = t * uy * uz - s * ux;

    const r20 = t * ux * uz - s * uy;
    const r21 = t * uy * uz + s * ux;
    const r22 = t * uz * uz + c;

    const m = this.matrix;

    // Multiply: newMatrix = R_delta * currentMatrix
    const m00 = r00 * m[0] + r01 * m[3] + r02 * m[6];
    const m01 = r00 * m[1] + r01 * m[4] + r02 * m[7];
    const m02 = r00 * m[2] + r01 * m[5] + r02 * m[8];

    const m10 = r10 * m[0] + r11 * m[3] + r12 * m[6];
    const m11 = r10 * m[1] + r11 * m[4] + r12 * m[7];
    const m12 = r10 * m[2] + r11 * m[5] + r12 * m[8];

    const m20 = r20 * m[0] + r21 * m[3] + r22 * m[6];
    const m21 = r20 * m[1] + r21 * m[4] + r22 * m[7];
    const m22 = r20 * m[2] + r21 * m[5] + r22 * m[8];

    m[0] = m00; m[1] = m01; m[2] = m02;
    m[3] = m10; m[4] = m11; m[5] = m12;
    m[6] = m20; m[7] = m21; m[8] = m22;
  }

  /**
   * Gram-Schmidt Orthonormalization to eliminate numerical drift
   */
  orthogonalizeMatrix() {
    const m = this.matrix;

    // Row 0
    let x0 = m[0], x1 = m[1], x2 = m[2];
    const lenX = Math.hypot(x0, x1, x2) || 1;
    x0 /= lenX; x1 /= lenX; x2 /= lenX;

    // Row 1 - project out component along row 0
    let y0 = m[3], y1 = m[4], y2 = m[5];
    const dot = x0 * y0 + x1 * y1 + x2 * y2;
    y0 -= dot * x0; y1 -= dot * x1; y2 -= dot * x2;
    const lenY = Math.hypot(y0, y1, y2) || 1;
    y0 /= lenY; y1 /= lenY; y2 /= lenY;

    // Row 2 = Row 0 cross Row 1
    const z0 = x1 * y2 - x2 * y1;
    const z1 = x2 * y0 - x0 * y2;
    const z2 = x0 * y1 - x1 * y0;

    m[0] = x0; m[1] = x1; m[2] = x2;
    m[3] = y0; m[4] = y1; m[5] = y2;
    m[6] = z0; m[7] = z1; m[8] = z2;
  }

  applyDrag(dx, dy) {
    const dist = Math.hypot(dx, dy);
    if (dist < 0.001) return;

    // Free trackball rotation in screen coordinates:
    // Dragging right (dx > 0) spins around screen Y axis (0, 1, 0)
    // Dragging down (dy > 0) spins around screen -X axis (-1, 0, 0)
    const ux = -dy / dist;
    const uy = dx / dist;
    const angle = dist * 0.0065;

    this.rotateByAxisAngle(ux, uy, 0, angle);

    // Smoothed velocity, carried into the release. Weighted towards history
    // rather than towards the newest sample, so a jittery last pixel of a
    // drag does not decide which way the sphere flies.
    this.velX = this.velX * 0.55 + dx * 0.45;
    this.velY = this.velY * 0.55 + dy * 0.45;
  }

  initMouseInteractions() {
    // Hover torque: the sphere leans towards the cursor while it is over the
    // card and lets go when it leaves. Tracked as a target here; the rotation
    // is integrated in animate() so it arrives with a lag and a settle
    // instead of snapping to the pointer.
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = (e.clientX - rect.left) / rect.width - 0.5;
      this.pointer.y = (e.clientY - rect.top) / rect.height - 0.5;
      this.pointer.inside = true;
    }, { passive: true });

    this.canvas.addEventListener('mouseleave', () => {
      this.pointer.inside = false;
    });

    // Scroll momentum: reading the page quickly spins the sphere a little,
    // and it bleeds off on its own. Coupling the two makes the globe feel
    // part of the page rather than a widget running its own loop beside it.
    window.addEventListener('scroll', () => {
      const delta = window.scrollY - this.lastScrollY;
      this.lastScrollY = window.scrollY;
      this.scrollSpin += delta * 0.000042;
      // Saturate, so a flick of the wheel cannot launch it.
      this.scrollSpin = Math.max(-0.022, Math.min(0.022, this.scrollSpin));
    }, { passive: true });

    // Mouse drag support
    this.canvas.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.focusedSkillId = null;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.velX = 0;
      this.velY = 0;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.applyDrag(dx, dy);
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    // Touch drag support for mobile / tablets with natural vertical page scroll pass-through
    let touchStartX = 0;
    let touchStartY = 0;
    let touchDetermined = false;

    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      this.lastMouseX = touchStartX;
      this.lastMouseY = touchStartY;
      this.isDragging = false;
      touchDetermined = false;
      this.focusedSkillId = null;
      this.velX = 0;
      this.velY = 0;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 1) return;

      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;
      const totalDx = currentX - touchStartX;
      const totalDy = currentY - touchStartY;

      if (!touchDetermined) {
        // Wait until small movement threshold to determine gesture intent
        if (Math.hypot(totalDx, totalDy) < 8) return;
        touchDetermined = true;

        if (Math.abs(totalDy) > Math.abs(totalDx)) {
          // Dominant vertical gesture: allow native browser page scrolling
          this.isDragging = false;
          return;
        } else {
          // Dominant horizontal gesture: user intends to spin the 3D globe
          this.isDragging = true;
          this.lastMouseX = currentX;
          this.lastMouseY = currentY;
        }
      }

      if (this.isDragging) {
        const dx = currentX - this.lastMouseX;
        const dy = currentY - this.lastMouseY;
        this.lastMouseX = currentX;
        this.lastMouseY = currentY;
        this.applyDrag(dx, dy * 0.4);
      }
    }, { passive: true });

    window.addEventListener('touchend', () => {
      this.isDragging = false;
      touchDetermined = false;
    });
    window.addEventListener('touchcancel', () => {
      this.isDragging = false;
      touchDetermined = false;
    });
  }

  // Smoothly rotate the sphere via shortest great-circle arc to front-center the selected skill
  focusSkill(skillId) {
    this.focusedSkillId = skillId;
    this.velX = 0;
    this.velY = 0;
  }

  unfocusSkill() {
    this.focusedSkillId = null;
  }

  animate() {
    if (!this.isRunning) return;

    // Everything below is integrated against a 60fps step, so the sphere
    // drifts and damps at the same real-world rate on a 60Hz panel and on a
    // 144Hz one. Clamped so a backgrounded tab does not resume by spinning.
    const now = performance.now();
    const dt = Math.min((now - this.lastFrame) / 16.667, 3);
    this.lastFrame = now;

    this.ctx.clearRect(0, 0, this.width, this.height);

    if (this.focusedSkillId) {
      // Shortest-arc geodesic rotation towards front-center (0, 0, 1)
      const targetNode = this.nodes.find(n => n.id === this.focusedSkillId);
      if (targetNode) {
        const m = this.matrix;
        const px = m[0] * targetNode.baseX + m[1] * targetNode.baseY + m[2] * targetNode.baseZ;
        const py = m[3] * targetNode.baseX + m[4] * targetNode.baseY + m[5] * targetNode.baseZ;
        const pz = m[6] * targetNode.baseX + m[7] * targetNode.baseY + m[8] * targetNode.baseZ;

        // Cross product p x (0, 0, 1) = (py, -px, 0)
        const ax = py;
        const ay = -px;
        const arcLen = Math.hypot(ax, ay);
        const phi = Math.atan2(arcLen, pz);

        if (phi > 0.003) {
          if (arcLen > 0.0001) {
            // Critically damped approach with a floor: a plain 10% lerp
            // decelerates asymptotically and visibly crawls the last few
            // degrees. The floor term carries it in and lets it stop.
            const step = Math.min(phi, phi * 0.14 * dt + 0.004 * dt);
            this.rotateByAxisAngle(ax / arcLen, ay / arcLen, 0, step);
          } else if (pz < 0) {
            this.rotateByAxisAngle(0, 1, 0, 0.08);
          }
        }
      }
    } else if (!this.isDragging) {
      // ---- Free motion: momentum, pointer torque, scroll spin, drift ------
      const speed = Math.hypot(this.velX, this.velY);

      if (speed > 0.05) {
        const ux = -this.velY / speed;
        const uy = this.velX / speed;
        this.rotateByAxisAngle(ux, uy, 0, speed * 0.0065 * dt);

        // Speed-dependent damping. A single constant coefficient bleeds a
        // fast throw and a gentle nudge at the same proportional rate, which
        // reads as syrup; damping harder at speed and easing off as it slows
        // is how something with mass and air resistance actually stops.
        const damp = 0.955 - Math.min(speed, 40) * 0.0009;
        this.velX *= Math.pow(damp, dt);
        this.velY *= Math.pow(damp, dt);
      }

      // Cursor lean. The target torque is a fraction of the pointer offset;
      // the applied torque chases it on a lerp, so entering and leaving the
      // card are both eased rather than stepped.
      const targetStrength = this.pointer.inside ? 1 : 0;
      this.pointer.strength += (targetStrength - this.pointer.strength) * 0.06 * dt;

      const targetTX = this.pointer.y * 0.0042 * this.pointer.strength;
      const targetTY = this.pointer.x * 0.0055 * this.pointer.strength;
      this.torqueX += (targetTX - this.torqueX) * 0.05 * dt;
      this.torqueY += (targetTY - this.torqueY) * 0.05 * dt;

      if (Math.abs(this.torqueX) > 1e-6 || Math.abs(this.torqueY) > 1e-6) {
        this.rotateByAxisAngle(1, 0, 0, this.torqueX * dt);
        this.rotateByAxisAngle(0, 1, 0, this.torqueY * dt);
      }

      // Scroll-fed spin, decaying.
      if (Math.abs(this.scrollSpin) > 1e-6) {
        this.rotateByAxisAngle(0, 1, 0, this.scrollSpin * dt);
        this.scrollSpin *= Math.pow(0.94, dt);
      }

      // Wandering ambient drift. Two sines at a ratio that will not resolve,
      // biased positive so the sphere always creeps forward on balance but
      // never at a constant rate.
      this.driftPhase += 0.0016 * dt;
      const drift = this.driftBase * (
        0.72 +
        0.34 * Math.sin(this.driftPhase) +
        0.18 * Math.sin(this.driftPhase * 2.618 + 1.1)
      );
      this.rotateByAxisAngle(0, 1, 0, drift * dt);
    }

    // Keep matrix strictly orthonormal
    this.orthogonalizeMatrix();

    const m = this.matrix;
    const centerX = this.width / 2;
    const isMobile = this.width <= 768;
    // Balanced vertical center giving optimal headroom for both top cards and bottom labels
    const centerY = this.height * (isMobile ? 0.48 : 0.49);
    const fov = 460; // Perspective distance

    // Project nodes
    this.nodes.forEach(node => {
      // 3D Matrix Transformation
      const x = m[0] * node.baseX + m[1] * node.baseY + m[2] * node.baseZ;
      const y = m[3] * node.baseX + m[4] * node.baseY + m[5] * node.baseZ;
      const z = m[6] * node.baseX + m[7] * node.baseY + m[8] * node.baseZ;

      node.x = x * this.radius;
      node.y = y * this.radius;
      node.z = z * this.radius;

      // Perspective scale
      const distance = fov - node.z;
      const perspectiveScale = fov / (distance > 10 ? distance : 10);

      node.projX = centerX + node.x * perspectiveScale;
      node.projY = centerY + node.y * perspectiveScale;
      node.scale = perspectiveScale;

      // Alpha based on depth
      const depthAlpha = (node.z + this.radius) / (2 * this.radius); // 0 (back) to 1 (front)
      node.depthAlpha = Math.max(0.2, depthAlpha);

      // Target alpha based on focus
      if (this.focusedSkillId) {
        if (node.id === this.focusedSkillId) {
          node.alpha += (1.0 - node.alpha) * 0.15;
          node.scale *= 1.35;
        } else {
          node.alpha += (0.18 - node.alpha) * 0.15;
        }
      } else {
        node.alpha += (node.depthAlpha - node.alpha) * 0.1;
      }
    });

    // Sort nodes by Z (back to front) for correct depth rendering
    const sortedNodes = [...this.nodes].sort((a, b) => a.z - b.z);

    // Draw ambient glowing sphere outline/grid
    this.drawSphereAmbient(centerX, centerY);

    // Draw nodes
    sortedNodes.forEach(node => {
      this.drawNode(node);
    });

    if (this.isRunning) {
      this.animFrameId = requestAnimationFrame(this.animate);
    }
  }

  drawSphereAmbient(centerX, centerY) {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const m = this.matrix;

    // Ambient radial glow behind the sphere (original 1.3x radius)
    const glowRadius = this.radius * 1.3;
    const glow = this.ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, glowRadius);
    glow.addColorStop(0, isLight ? 'rgba(63, 109, 116, 0.08)' : 'rgba(107, 154, 160, 0.11)');
    glow.addColorStop(0.7, isLight ? 'rgba(63, 109, 116, 0.02)' : 'rgba(107, 154, 160, 0.022)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    this.ctx.fillStyle = glow;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, glowRadius, 0, Math.PI * 2);
    this.ctx.fill();

    // Subtle longitude / latitude orbital ring
    this.ctx.save();
    this.ctx.strokeStyle = isLight ? 'rgba(63, 109, 116, 0.16)' : 'rgba(159, 198, 201, 0.16)';
    this.ctx.lineWidth = 1.2;

    // Outer boundary ring
    this.ctx.setLineDash([3, 6]);
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, this.radius, 0, Math.PI * 2);
    this.ctx.stroke();

    // Dynamic 3D equator ring that rotates with the sphere
    this.ctx.setLineDash([2, 5]);
    this.ctx.beginPath();
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const cx = Math.cos(theta);
      const cz = Math.sin(theta);
      const px = centerX + (m[0] * cx + m[2] * cz) * this.radius;
      const py = centerY + (m[3] * cx + m[5] * cz) * this.radius;
      if (i === 0) {
        this.ctx.moveTo(px, py);
      } else {
        this.ctx.lineTo(px, py);
      }
    }
    this.ctx.stroke();

    // Dynamic 3D meridian ring
    this.ctx.strokeStyle = isLight ? 'rgba(63, 109, 116, 0.09)' : 'rgba(159, 198, 201, 0.09)';
    this.ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const cy = Math.cos(theta);
      const cz = Math.sin(theta);
      const px = centerX + (m[1] * cy + m[2] * cz) * this.radius;
      const py = centerY + (m[4] * cy + m[5] * cz) * this.radius;
      if (i === 0) {
        this.ctx.moveTo(px, py);
      } else {
        this.ctx.lineTo(px, py);
      }
    }
    this.ctx.stroke();

    this.ctx.restore();
  }

  drawNode(node) {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const isFocused = node.id === this.focusedSkillId;

    this.ctx.save();
    this.ctx.globalAlpha = Math.min(1, Math.max(0.1, node.alpha));

    // Original card size: 48 base size at full scale
    const cardSize = 48 * Math.max(0.75, node.scale * 0.9);
    const half = cardSize / 2;

    // Glowing badge pill background
    this.ctx.beginPath();
    if (typeof this.ctx.roundRect === 'function') {
      this.ctx.roundRect(node.projX - half - 4, node.projY - half - 4, cardSize + 8, cardSize + 8, 14);
    } else {
      this.ctx.rect(node.projX - half - 4, node.projY - half - 4, cardSize + 8, cardSize + 8);
    }

    if (isFocused) {
      this.ctx.fillStyle = isLight ? 'rgba(255, 253, 248, 0.98)' : 'rgba(38, 34, 46, 0.96)';
      this.ctx.strokeStyle = '#C99B6E';
      this.ctx.lineWidth = 2.5;
      this.ctx.shadowColor = 'rgba(201, 155, 110, 0.45)';
      this.ctx.shadowBlur = 24;
    } else {
      this.ctx.fillStyle = isLight ? 'rgba(255, 253, 248, 0.8)' : 'rgba(28, 25, 34, 0.8)';
      this.ctx.strokeStyle = isLight ? 'rgba(63, 109, 116, 0.26)' : 'rgba(159, 198, 201, 0.3)';
      this.ctx.lineWidth = 1.2;
      this.ctx.shadowColor = 'transparent';
    }

    this.ctx.fill();
    this.ctx.stroke();

    // Draw authentic brand icon image
    const img = this.iconImages[`${node.id}:${isLight ? 'light' : 'dark'}`];
    if (img && img.complete) {
      const iconSize = cardSize * 0.68;
      this.ctx.drawImage(
        img,
        node.projX - iconSize / 2,
        node.projY - iconSize / 2 - 2,
        iconSize,
        iconSize
      );
    }

    // Draw Name text below icon (original 10.5 base font size)
    const fontSize = Math.max(9, Math.round(10.5 * node.scale));
    this.ctx.font = `${isFocused ? '700' : '600'} ${fontSize}px 'JetBrains Mono', monospace`;
    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = isFocused ? (isLight ? '#211E26' : '#EDE9E3') : (isLight ? '#4F4956' : '#B9B2BE');
    this.ctx.fillText(node.name, node.projX, node.projY + half + 14);

    this.ctx.restore();
  }

  destroy() {
    this.stopAnimation();
    if (this.observer) {
      this.observer.disconnect();
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }
}
