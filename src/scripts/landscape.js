/**
 * The illustrated landscape behind the page: one valley, two times of day.
 *
 * Night (dark theme): midnight-green sky, yellow moon, stars, fireflies and
 * the odd meteor. Stars near the pointer join into constellations.
 * Day (light theme): morning sky, yellow sun, drifting clouds, dandelion seeds
 * and a flock that scatters from the pointer.
 *
 * - The sun or moon sets behind the ridges as the page leaves the hero, so it
 *   never sits behind the copy of the sections below.
 * - Changing the theme turns a wheel with the sun and the moon at opposite
 *   ends: one goes down behind the ridges while the other comes up.
 * - Ridges shift by depth with the pointer and with scroll.
 *
 * Sky, disc and ridges are painted once per size; a frame only composites them
 * and draws the small moving parts.
 */

// Ridge order is far to near. `base` and `amp` are fractions of the viewport
// height. `sink` ridges drop away behind the contact form: by day the copy
// there is dark and needs the pale hills only.
const THEMES = {
  night: {
    sky: [[0, '#01151A'], [0.34, '#03282C'], [0.56, '#07423F'], [0.72, '#0F6058']],
    disc: '#F6CB52',
    discShade: '#EBBD45',
    rings: [[3.1, 'rgba(150, 232, 196, 0.035)'], [2.35, 'rgba(150, 232, 196, 0.05)'], [1.65, 'rgba(150, 232, 196, 0.075)']],
    ridges: [
      { base: 0.70, amp: 0.060, top: '#0B4F4D', foot: '#0E5C55', depth: 0.25, pine: 0 },
      { base: 0.77, amp: 0.050, top: '#083E40', foot: '#0A4D4A', depth: 0.45, pine: 0.018 },
      { base: 0.85, amp: 0.045, top: '#052D31', foot: '#073B3C', depth: 0.7, pine: 0.040 },
      { base: 0.94, amp: 0.035, top: '#021A1E', foot: '#021A1E', depth: 1, pine: 0.085 }
    ]
  },
  day: {
    sky: [[0, '#93CBC0'], [0.3, '#BCDFD0'], [0.55, '#E4EFD8'], [0.72, '#FAF0CC']],
    disc: '#F7C63F',
    discShade: null,
    glow: [[0, 'rgba(255, 240, 200, 0.70)'], [0.3, 'rgba(255, 246, 224, 0.34)'], [0.65, 'rgba(255, 251, 240, 0.10)'], [1, 'rgba(255, 253, 248, 0)']],
    ridges: [
      { base: 0.70, amp: 0.060, top: '#B4D8BE', foot: '#D6E9CC', depth: 0.25, pine: 0 },
      { base: 0.77, amp: 0.050, top: '#8CC2A2', foot: '#B5D8B8', depth: 0.45, pine: 0.018 },
      { base: 0.85, amp: 0.045, top: '#4C9474', foot: '#7DB893', depth: 0.7, pine: 0.040, sink: 0.30 },
      { base: 0.94, amp: 0.035, top: '#164E3A', foot: '#11402F', depth: 1, pine: 0.085, sink: 0.30 }
    ]
  }
};

const FIREFLY = '250, 214, 104';
const STAR = '226, 246, 236';
const BIRD = '#3F7862';

const PARALLAX_X = 26; // px the nearest ridge travels with the pointer
const PARALLAX_Y = 46; // px the nearest ridge rises over the first screen of scroll
const LINK_RADIUS = 170;
const LINK_DISTANCE = 105;

// Seeded, so a resize redraws the same landscape instead of a new one.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function layer(w, h, dpr) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  return { canvas, ctx, w, h };
}

function drawPine(ctx, x, ground, height) {
  const half = height * 0.23;
  ctx.beginPath();
  ctx.moveTo(x, ground - height);
  for (let tier = 1; tier <= 4; tier++) {
    const y = ground - height + (height * tier) / 4;
    const reach = half * (0.34 + tier * 0.165);
    ctx.lineTo(x + reach, y);
    if (tier < 4) ctx.lineTo(x + reach * 0.45, y - height * 0.03);
  }
  for (let tier = 4; tier >= 1; tier--) {
    const y = ground - height + (height * tier) / 4;
    const reach = half * (0.34 + tier * 0.165);
    if (tier < 4) ctx.lineTo(x - reach * 0.45, y - height * 0.03);
    ctx.lineTo(x - reach, y);
  }
  ctx.closePath();
  ctx.fill();
}

function createTimeOfDay(themeName) {
  const theme = THEMES[themeName];
  const isDay = themeName === 'day';

  let width = 0;
  let height = 0;
  let narrow = false;
  let sky = null;
  let disc = null;
  let ridges = [];
  let stars = [];
  let flies = [];
  let glow = null;
  let meteor = null;
  let nextMeteor = 0;
  let panX = 0;
  let fade = 1; // weight of this time of day while the two are mixed
  let clouds = [];
  let birds = [];
  let seeds = [];
  let seedSprite = null;

  function paintSky(dpr) {
    sky = layer(width, height, dpr);
    const g = sky.ctx.createLinearGradient(0, 0, 0, height);
    theme.sky.forEach(([stop, color]) => g.addColorStop(stop, color));
    sky.ctx.fillStyle = g;
    sky.ctx.fillRect(0, 0, width, height);
  }

  // Flat steps instead of a blurred halo, like rings in a screen print.
  function paintDisc(dpr) {
    const r = narrow ? Math.min(46, width * 0.12) : Math.min(width, height) * 0.155;
    const size = r * 6.4;
    disc = { ...layer(size, size, dpr), r };
    const { ctx } = disc;
    const c = size / 2;
    if (theme.glow) {
      // Daylight has no edge: cream at the rim, white further out. Yellow laid
      // over the mint sky would turn green.
      const g = ctx.createRadialGradient(c, c, r * 0.96, c, c, r * 2.7);
      theme.glow.forEach(([stop, color]) => g.addColorStop(stop, color));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    (theme.rings || []).forEach(([k, color]) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(c, c, r * k, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fillStyle = theme.disc;
    ctx.fill();
    if (!theme.discShade) {
      ctx.restore();
      return;
    }
    ctx.clip();
    ctx.fillStyle = theme.discShade;
    // Overlapping patches read as lunar seas; separate round holes read as cheese
    [[-0.42, -0.34, 0.27], [-0.20, -0.46, 0.20], [-0.56, -0.08, 0.19], [-0.30, -0.10, 0.15],
      [0.30, 0.02, 0.22], [0.48, 0.18, 0.17], [0.20, 0.24, 0.14], [0.12, -0.34, 0.11],
      [-0.26, 0.56, 0.13], [-0.10, 0.62, 0.10], [0.58, -0.36, 0.07]].forEach(([x, y, k]) => {
      ctx.beginPath();
      ctx.arc(c + x * r, c + y * r, k * r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function paintRidges(dpr) {
    ridges = theme.ridges.map((def, i) => {
      const rand = seeded(71 + i * 97);
      const w = width + PARALLAX_X * 2 + 8;
      const pine = def.pine * height * (narrow ? 0.72 : 1);
      const crest = def.amp * height;
      const top = def.base * height - crest * 1.7 - pine * 1.35;
      const h = height - top + PARALLAX_Y + 4;
      const l = layer(w, h, dpr);
      const p1 = rand() * 6.28;
      const p2 = rand() * 6.28;
      const p3 = rand() * 6.28;
      // Hill length follows the height too, so phones keep real slopes.
      const unit = Math.max(width, height * 0.9);
      const yAt = x => def.base * height - top
        - crest * (Math.sin((x / unit) * 5.2 + p1) + 0.45 * Math.sin((x / unit) * 11.3 + p2) + 0.12 * Math.sin((x / unit) * 31 + p3));

      const g = l.ctx.createLinearGradient(0, pine + crest * 0.4, 0, h * 0.8);
      g.addColorStop(0, def.top);
      g.addColorStop(1, def.foot);
      l.ctx.fillStyle = g;
      l.ctx.beginPath();
      l.ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) l.ctx.lineTo(x, yAt(x));
      l.ctx.lineTo(w, h);
      l.ctx.closePath();
      l.ctx.fill();

      if (pine) {
        l.ctx.fillStyle = def.top;
        let x = -pine * rand();
        while (x < w + pine) {
          const size = pine * (0.55 + rand() * 0.75);
          drawPine(l.ctx, x, yAt(x) + size * 0.08, size);
          // Mostly packed, with a clearing now and then
          x += size * (0.24 + rand() * 0.34) + (rand() > 0.88 ? pine * (1 + rand() * 2.4) : 0);
        }
      }
      return { ...l, top, depth: def.depth };
    });
  }

  function placeStars() {
    const rand = seeded(2026);
    const count = Math.round(Math.min(300, Math.max(90, (width * height) / 5200)));
    stars = [];
    while (stars.length < count) {
      const x = rand() * width;
      const y = rand() * height * 0.7;
      // A diagonal band holds more stars than the rest of the sky
      const band = Math.abs(y / height - (0.52 - 0.5 * (x / width)));
      if (rand() > (band < 0.1 ? 1 : 0.5)) continue;
      const big = rand() > 0.9;
      stars.push({
        x,
        y,
        r: big ? 1.3 + rand() * 0.6 : 0.5 + rand() * 0.55,
        a: (big ? 0.85 : 0.3 + rand() * 0.45) * (1 - Math.max(0, y / height - 0.45) * 2.6),
        speed: 0.5 + rand() * 1.7,
        phase: rand() * 6.28
      });
    }
  }

  function placeFlies() {
    const count = Math.round(Math.min(46, Math.max(18, (width * height) / 30000)));
    flies = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: height * (0.6 + Math.random() * 0.4),
      vx: 0,
      vy: 0,
      size: 0.7 + Math.random() * 0.8,
      seed: Math.random() * 1000,
      speed: 0.7 + Math.random() * 0.9
    }));
  }

  function paintGlow(dpr) {
    glow = layer(32, 32, dpr);
    const g = glow.ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, `rgba(${FIREFLY}, 0.55)`);
    g.addColorStop(0.35, `rgba(${FIREFLY}, 0.16)`);
    g.addColorStop(1, `rgba(${FIREFLY}, 0)`);
    glow.ctx.fillStyle = g;
    glow.ctx.fillRect(0, 0, 32, 32);
  }

  // Flat-bottomed clouds, each one a row of overlapping circles
  function paintClouds(dpr) {
    const rand = seeded(414);
    const scale = narrow ? 0.62 : Math.min(1.25, Math.max(0.85, width / 1440));
    const all = narrow ? 4 : 7;
    clouds = Array.from({ length: all }, (_, i) => {
      const w = (150 + rand() * 190) * scale;
      const h = w * 0.36;
      const l = layer(w, h, dpr);
      l.ctx.beginPath();
      l.ctx.rect(0, 0, w, h * 0.94);
      l.ctx.clip();
      const puffs = 5 + Math.floor(rand() * 2);
      // Opaque, so the sun never shows through as a disc
      l.ctx.fillStyle = ['#FBFDF6', '#EEF7EC', '#E3F1E6'][i % 3];
      for (let p = 0; p < puffs; p++) {
        const k = (p + 0.5) / puffs;
        const r = h * (0.22 + 0.34 * Math.sin(Math.PI * k) * (0.7 + rand() * 0.32));
        l.ctx.beginPath();
        l.ctx.arc(h * 0.25 + k * (w - h * 0.5), h * 0.94 - r * 0.62, r, 0, Math.PI * 2);
        l.ctx.fill();
      }
      return {
        ...l,
        x: ((i + rand() * 0.7) / all) * (width + w * 2) - w,
        y: height * (0.05 + rand() * 0.40),
        speed: 3 + rand() * 5
      };
    });
  }

  function placeBirds() {
    const rand = seeded(58);
    // A loose V: every bird keeps a place relative to the leader
    birds = Array.from({ length: narrow ? 7 : 13 }, (_, i) => {
      const rank = Math.ceil(i / 2);
      const side = i % 2 ? 1 : -1;
      const gap = narrow ? 15 : 24;
      return {
        homeX: -rank * gap * (0.9 + rand() * 0.3),
        homeY: side * rank * gap * (0.42 + rand() * 0.2),
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        size: (narrow ? 5 : 8) * (0.8 + rand() * 0.4),
        phase: rand() * 6.28,
        beat: 5 + rand() * 1.6
      };
    });
  }

  function placeSeeds(dpr) {
    seedSprite = layer(18, 24, dpr);
    const { ctx } = seedSprite;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(9, 21);
    ctx.lineTo(9, 10);
    for (let k = -3; k <= 3; k++) {
      ctx.moveTo(9, 10);
      ctx.lineTo(9 + Math.sin(k * 0.42) * 8, 10 - Math.cos(k * 0.42) * 8);
    }
    ctx.stroke();
    ctx.fillStyle = '#6B4A1E';
    ctx.beginPath();
    ctx.ellipse(9, 21.4, 1, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    const count = Math.round(Math.min(34, Math.max(14, (width * height) / 42000)));
    seeds = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: height * (0.45 + Math.random() * 0.55),
      vx: 0,
      vy: 0,
      size: 0.6 + Math.random() * 0.65,
      seed: Math.random() * 1000
    }));
  }

  let paintedDpr = 0;

  function resize(w, h, dpr) {
    // Mobile browsers resize when the address bar slides away. Keep the taller
    // painting then, or the whole landscape would jump while scrolling.
    if (sky && dpr === paintedDpr && w === width && h <= height && height - h < 140) return;
    paintedDpr = dpr;
    width = w;
    height = h;
    narrow = w <= 768;
    paintSky(dpr);
    paintDisc(dpr);
    paintRidges(dpr);
    if (isDay) {
      paintClouds(dpr);
      placeBirds();
      placeSeeds(dpr);
    } else {
      paintGlow(dpr);
      placeStars();
      placeFlies();
    }
  }

  function drawClouds(ctx, t) {
    for (const c of clouds) {
      const span = width + c.w * 2;
      const x = ((((c.x + c.w + t * c.speed) % span) + span) % span) - c.w - panX * 5;
      ctx.drawImage(c.canvas, x, c.y, c.w, c.h);
    }
  }

  function drawBirds(ctx, t, dt, mouse) {
    const span = width + 700;
    const leadX = ((width * 0.62 + t * 24) % span) - 200;
    const leadY = height * (narrow ? 0.09 : 0.13) + Math.sin(t * 0.17) * height * 0.035;
    ctx.strokeStyle = BIRD;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const b of birds) {
      const x = leadX + b.homeX + b.dx;
      const y = leadY + b.homeY + b.dy;
      if (mouse.active) {
        const mx = x - mouse.x;
        const my = y - mouse.y;
        const d = Math.hypot(mx, my);
        if (d < 130 && d > 1) {
          b.vx += (mx / d) * (1 - d / 130) * 0.9 * dt;
          b.vy += (my / d) * (1 - d / 130) * 0.9 * dt;
        }
      }
      // A soft spring brings a scattered bird back into the formation
      b.vx = (b.vx - b.dx * 0.0016 * dt) * Math.pow(0.965, dt);
      b.vy = (b.vy - b.dy * 0.0016 * dt) * Math.pow(0.965, dt);
      b.dx += b.vx * dt;
      b.dy += b.vy * dt;
      const flap = Math.sin(t * b.beat + b.phase) * 0.55 + 0.2;
      const s = b.size;
      ctx.lineWidth = s * 0.2;
      ctx.beginPath();
      ctx.moveTo(x - s, y - s * flap);
      ctx.quadraticCurveTo(x - s * 0.42, y - s * (flap * 0.5 + 0.28), x, y);
      ctx.quadraticCurveTo(x + s * 0.42, y - s * (flap * 0.5 + 0.28), x + s, y - s * flap);
      ctx.stroke();
    }
  }

  function drawSeeds(ctx, t, dt, mouse, energy) {
    for (const s of seeds) {
      s.vx += (0.010 + Math.sin(s.y * 0.006 + t * 0.4 + s.seed) * 0.012) * dt * (1 + energy * 2);
      s.vy += (-0.002 + Math.cos(s.x * 0.005 - t * 0.33 + s.seed) * 0.012) * dt * (1 + energy * 2);
      if (mouse.active) {
        const dx = s.x - mouse.x;
        const dy = s.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 22000) {
          const push = 26 / (d2 + 700);
          s.vx += dx * push * dt;
          s.vy += dy * push * dt;
        }
      }
      if (s.y < height * 0.42) s.vy += 0.012 * dt;
      s.vx *= Math.pow(0.975, dt);
      s.vy *= Math.pow(0.975, dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < -20) s.x = width + 20;
      if (s.x > width + 20) s.x = -20;
      if (s.y > height + 24) s.y = height * 0.6;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(0.35 + s.vx * 0.5 + Math.sin(t * 0.8 + s.seed) * 0.18);
      ctx.scale(s.size, s.size);
      ctx.drawImage(seedSprite.canvas, -9, -12, 18, 24);
      ctx.restore();
    }
  }

  function drawStars(ctx, t, mouse) {
    const near = [];
    ctx.fillStyle = `rgb(${STAR})`;
    for (const s of stars) {
      const x = s.x - panX * 3;
      const lit = mouse.active ? Math.max(0, 1 - Math.hypot(x - mouse.x, s.y - mouse.y) / LINK_RADIUS) : 0;
      if (lit > 0) near.push({ x, y: s.y, lit });
      ctx.globalAlpha = Math.max(0, Math.min(1, s.a * (0.7 + 0.3 * Math.sin(t * s.speed + s.phase)) + lit * 0.6)) * fade;
      ctx.beginPath();
      ctx.arc(x, s.y, s.r + lit * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = `rgb(${STAR})`;
    ctx.lineWidth = 0.8;
    // Each star joins only its nearest later neighbour: a sparse figure with
    // open ends, not a mesh.
    for (let i = 0; i < near.length; i++) {
      let next = null;
      let best = LINK_DISTANCE;
      for (let j = i + 1; j < near.length; j++) {
        const d = Math.hypot(near[i].x - near[j].x, near[i].y - near[j].y);
        if (d < best) {
          best = d;
          next = near[j];
        }
      }
      if (!next) continue;
      ctx.globalAlpha = Math.min(near[i].lit, next.lit) * 0.7 * fade;
      ctx.beginPath();
      ctx.moveTo(near[i].x, near[i].y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawMeteor(ctx, now) {
    if (!nextMeteor) nextMeteor = now + 2500;
    if (!meteor && now > nextMeteor) {
      meteor = {
        x: width * (0.35 + Math.random() * 0.6),
        y: height * (0.04 + Math.random() * 0.2),
        birth: now,
        life: 900 + Math.random() * 500,
        reach: Math.min(width, 900) * (0.32 + Math.random() * 0.2)
      };
    }
    if (!meteor) return;
    const p = (now - meteor.birth) / meteor.life;
    if (p >= 1) {
      meteor = null;
      nextMeteor = now + 6000 + Math.random() * 8000;
      return;
    }
    const head = p * meteor.reach;
    const tail = Math.max(0, head - meteor.reach * 0.38);
    const at = d => [meteor.x - d * 0.86, meteor.y + d * 0.5];
    const [hx, hy] = at(head);
    const [tx, ty] = at(tail);
    const alpha = Math.sin(Math.PI * p) * fade;
    const g = ctx.createLinearGradient(tx, ty, hx, hy);
    g.addColorStop(0, `rgba(${STAR}, 0)`);
    g.addColorStop(1, `rgba(${STAR}, ${alpha.toFixed(3)})`);
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();
  }

  function drawFlies(ctx, t, dt, mouse, energy) {
    for (const f of flies) {
      f.vx += (Math.sin(f.y * 0.006 + t * 0.35 + f.seed) * 0.02) * f.speed * dt * (1 + energy * 2);
      f.vy += (Math.cos(f.x * 0.005 - t * 0.28 + f.seed) * 0.016) * f.speed * dt * (1 + energy * 2);
      if (mouse.active) {
        const dx = f.x - mouse.x;
        const dy = f.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 22000) {
          const push = 26 / (d2 + 700);
          f.vx += dx * push * dt;
          f.vy += dy * push * dt;
        }
      }
      // Drift back to the trees rather than up into the copy
      if (f.y < height * 0.56) f.vy += 0.012 * dt;
      f.vx *= Math.pow(0.97, dt);
      f.vy *= Math.pow(0.97, dt);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.x < -20) f.x = width + 20;
      if (f.x > width + 20) f.x = -20;
      if (f.y > height + 10) f.y = height * 0.62;

      const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * f.speed * 1.5 + f.seed), 2);
      const size = 26 * f.size;
      ctx.globalAlpha = (0.12 + pulse * 0.88) * fade;
      ctx.drawImage(glow.canvas, f.x - size / 2, f.y - size / 2, size, size);
      ctx.fillStyle = `rgb(${FIREFLY})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 1.25 * f.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The page composites two times of day, so each one exposes its parts
  return {
    resize,
    begin(pan, weight) {
      panX = pan;
      fade = weight;
    },
    sky(ctx) {
      ctx.globalAlpha = fade;
      ctx.drawImage(sky.canvas, 0, 0, width, height);
      ctx.globalAlpha = 1;
    },
    stars(ctx, { t, now, mouse, still }) {
      if (isDay) return;
      drawStars(ctx, t, mouse);
      if (!still) drawMeteor(ctx, now);
    },
    disc(ctx, angle, scrollY) {
      // Phones: the disc leaves upwards with the hero. Wider: it sets behind
      // the ridges, on the side the copy does not use.
      const restX = width * (narrow ? 0.24 : 0.755) - panX * 7;
      const restY = narrow
        ? height * 0.15 - scrollY
        : height * 0.34 + Math.min(1.2, scrollY / height) * height * 1.15;
      const reachX = width * (narrow ? 0.62 : 0.19);
      const reachY = height * 0.62;
      const x = restX + Math.sin(angle) * reachX;
      const y = restY + (1 - Math.cos(angle)) * reachY;
      const half = disc.w / 2;
      if (y < -half || y > height + half || x < -half || x > width + half) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.drawImage(disc.canvas, -half, -half, disc.w, disc.h);
      ctx.restore();
    },
    air(ctx, { t, dt, mouse }) {
      if (!isDay) return;
      ctx.globalAlpha = fade;
      drawClouds(ctx, t);
      drawBirds(ctx, t, dt, mouse);
      ctx.globalAlpha = 1;
    },
    ridge(ctx, i, lift, sinkBy) {
      const r = ridges[i];
      ctx.globalAlpha = fade;
      ctx.drawImage(r.canvas, -PARALLAX_X - 4 - panX * PARALLAX_X * r.depth, r.top - lift * r.depth + sinkBy, r.w, r.h);
      ctx.globalAlpha = 1;
    },
    life(ctx, { t, dt, mouse, energy }) {
      if (isDay) {
        ctx.globalAlpha = fade;
        drawSeeds(ctx, t, dt, mouse, energy);
        ctx.globalAlpha = 1;
      } else {
        drawFlies(ctx, t, dt, mouse, energy);
      }
    }
  };
}

const TURN_MS = 1900;
const smooth = p => p * p * (3 - 2 * p);

export function createLandscape() {
  const night = createTimeOfDay('night');
  const day = createTimeOfDay('day');
  let height = 0;
  let size = [0, 0, 1];
  let pan = 0;

  // Wheel position in half turns: even is day, odd is night. It only ever
  // counts up, so the wheel always turns the same way, also when the theme is
  // switched back halfway through.
  let from = null;
  let to = 0;
  let turnStart = 0;
  let wheel = 0;

  function turn(isDay, now, still) {
    if (from === null || still) {
      from = to = wheel = isDay ? 0 : 1;
      return;
    }
    if ((to % 2 === 0) !== isDay) {
      from = wheel;
      to += 1;
      turnStart = now;
    }
    if (from === to) return;
    const p = Math.min(1, Math.max(0, (now - turnStart) / (TURN_MS * Math.min(1.5, to - from))));
    wheel = from + (to - from) * smooth(p);
    if (p === 1) from = to = wheel = to % 2;
  }

  // Twilight on the horizon while day and night are mixed
  function drawTwilight(ctx, width, strength) {
    const g = ctx.createLinearGradient(0, height * 0.22, 0, height * 0.74);
    g.addColorStop(0, 'rgba(226, 122, 84, 0)');
    g.addColorStop(0.6, `rgba(232, 138, 88, ${(strength * 0.38).toFixed(3)})`);
    g.addColorStop(1, `rgba(248, 186, 104, ${(strength * 0.72).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  return {
    resize(w, h, dpr) {
      height = h;
      size = [w, h, dpr];
    },

    draw(ctx, { now, dt, isDay, mouse, scrollY, energy, still, clearing }) {
      const [width] = size;
      turn(isDay, now, still);
      // 1 by day, 0 by night. The sky changes while both discs are low.
      const daylight = smooth(Math.max(0, Math.min(1, (Math.abs((wheel % 2) - 1) - 0.2) / 0.6)));

      const targetPan = mouse.active && !still ? (mouse.x / width - 0.5) * 2 : 0;
      pan += (targetPan - pan) * Math.min(1, 0.05 * dt);

      // The first time of day is painted solid, the second is laid over it
      const mixing = from !== to;
      const layers = [];
      if (daylight < 1 || mixing) layers.push(night);
      if (daylight > 0 || mixing) layers.push(day);
      layers.forEach(l => l.resize(...size));
      const base = layers[0];
      const weight = l => (l === day ? daylight : 1 - daylight);
      const paint = l => (l === base ? 1 : weight(l));
      const frame = { t: now * 0.001, now, dt: still ? 0 : dt, mouse, energy, still };

      layers.forEach(l => { l.begin(pan, paint(l)); l.sky(ctx); });
      const twilight = 4 * daylight * (1 - daylight);
      if (twilight > 0.01) drawTwilight(ctx, width, twilight);
      layers.forEach(l => { l.begin(pan, weight(l)); l.stars(ctx, frame); });
      if (layers.includes(night)) night.disc(ctx, (wheel - 1) * Math.PI, scrollY);
      if (layers.includes(day)) day.disc(ctx, wheel * Math.PI, scrollY);
      layers.forEach(l => l.air(ctx, frame));

      const lift = Math.min(1, scrollY / height) * PARALLAX_Y;
      THEMES.day.ridges.forEach((def, i) => {
        const sinkBy = clearing * (def.sink || 0) * height * daylight;
        layers.forEach(l => { l.begin(pan, paint(l)); l.ridge(ctx, i, lift, sinkBy); });
      });
      layers.forEach(l => { l.begin(pan, weight(l)); l.life(ctx, frame); });
    }
  };
}
