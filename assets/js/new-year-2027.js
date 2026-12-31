// Temporary elegant New Year 2027 hero animation (auto-expires Jan 8, 2027 IST)
(function () {
  const EXPIRES_AT = Date.parse('2027-01-08T00:00:00+05:30');
  const greeting = document.getElementById('ny2027Greeting');
  const canvas = document.getElementById('ny2027Canvas');
  const hero = document.getElementById('hero');

  if (Date.now() >= EXPIRES_AT) {
    if (greeting) greeting.remove();
    if (canvas) canvas.remove();
    if (hero) hero.classList.remove('hero-ny2027');
    return;
  }

  if (hero) hero.classList.add('hero-ny2027');

  if (!canvas || !hero) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let lastTime = 0;
  let burstTimer = 1.4;

  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

  const GOLD_LIGHT = ['200, 169, 110', '184, 146, 74', '219, 192, 134'];
  const GOLD_DARK = ['230, 200, 138', '200, 169, 110', '247, 232, 196'];

  function pickGold() {
    const palette = isDark() ? GOLD_DARK : GOLD_LIGHT;
    return palette[Math.floor(Math.random() * palette.length)];
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Soft upward-drifting champagne gold motes
  const motes = [];
  function createMote(randomY = true) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + Math.random() * 24,
      r: 0.9 + Math.random() * 2.1,
      vy: -(10 + Math.random() * 18),
      vx: (Math.random() - 0.5) * 10,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 1.1 + Math.random() * 1.4,
      baseAlpha: (isDark() ? 0.34 : 0.28) + Math.random() * 0.28,
      color: pickGold()
    };
  }

  // Refined minimal starburst sparks in peripheral sky area
  const bursts = [];
  function spawnBurst() {
    // Keep bursts tasteful and mostly around outer/upper regions away from dense body text
    const rightSide = Math.random() < 0.68;
    const cx = rightSide
      ? width * (0.56 + Math.random() * 0.36)
      : width * (0.08 + Math.random() * 0.22);
    const cy = height * (0.14 + Math.random() * 0.36);
    const rays = 14 + Math.floor(Math.random() * 8);
    const maxRadius = 42 + Math.random() * 44;
    const color = pickGold();

    const particles = [];
    for (let i = 0; i < rays; i++) {
      const angle = (Math.PI * 2 * i) / rays + (Math.random() - 0.5) * 0.14;
      const dist = maxRadius * (0.65 + Math.random() * 0.45);
      particles.push({
        angle,
        dist,
        size: 1.1 + Math.random() * 1.2,
        innerLag: 0.45 + Math.random() * 0.2
      });
    }

    bursts.push({
      cx,
      cy,
      age: 0,
      duration: 2.3 + Math.random() * 0.7,
      maxRadius,
      color,
      particles
    });
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function draw(now) {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
    lastTime = now;

    ctx.clearRect(0, 0, width, height);

    // 1. Floating champagne gold motes
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.phase += m.phaseSpeed * dt;
      m.x += (m.vx + Math.sin(m.phase) * 6) * dt;
      m.y += m.vy * dt;

      if (m.y < -20 || m.x < -20 || m.x > width + 20) {
        motes[i] = createMote(false);
        continue;
      }

      const twinkle = 0.55 + 0.45 * Math.sin(m.phase * 1.5);
      const alpha = m.baseAlpha * twinkle;

      // Subtle glow halo
      const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.4);
      grad.addColorStop(0, `rgba(${m.color}, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(${m.color}, ${(alpha * 0.25).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${m.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Crisp core
      ctx.fillStyle = `rgba(${m.color}, ${Math.min(1, alpha * 1.35).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Minimalist champagne-gold starbursts
    burstTimer -= dt;
    if (burstTimer <= 0 && bursts.length < 2) {
      spawnBurst();
      burstTimer = 3.2 + Math.random() * 2.4;
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.age += dt;
      const p = b.age / b.duration;
      if (p >= 1) {
        bursts.splice(i, 1);
        continue;
      }

      const expand = easeOutCubic(p);
      const fade = p < 0.22 ? p / 0.22 : Math.pow(1 - (p - 0.22) / 0.78, 1.5);
      const baseAlpha = (isDark() ? 0.58 : 0.48) * fade;

      // Soft central ring pulse
      ctx.strokeStyle = `rgba(${b.color}, ${(baseAlpha * 0.28).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, b.maxRadius * 0.52 * expand, 0, Math.PI * 2);
      ctx.stroke();

      // Delicate radiating hairline trails + sparkling tips
      for (let j = 0; j < b.particles.length; j++) {
        const pt = b.particles[j];
        const tipDist = pt.dist * expand;
        const tailDist = pt.dist * Math.max(0, expand * pt.innerLag - 0.06);
        const drop = p * p * 12; // subtle gravity arc

        const x1 = b.cx + Math.cos(pt.angle) * tailDist;
        const y1 = b.cy + Math.sin(pt.angle) * tailDist + drop * 0.4;
        const x2 = b.cx + Math.cos(pt.angle) * tipDist;
        const y2 = b.cy + Math.sin(pt.angle) * tipDist + drop;

        ctx.strokeStyle = `rgba(${b.color}, ${(baseAlpha * 0.65).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.fillStyle = `rgba(${b.color}, ${Math.min(1, baseAlpha * 1.15).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x2, y2, pt.size * (1 - p * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    rafId = requestAnimationFrame(draw);
  }

  resize();
  const moteCount = width < 768 ? 22 : 38;
  for (let i = 0; i < moteCount; i++) {
    motes.push(createMote(true));
  }

  // Trigger one soft opening burst shortly after hero loads
  setTimeout(() => {
    if (bursts.length === 0) spawnBurst();
  }, 600);

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });

  // Pause animation when tab is hidden to save battery
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      lastTime = 0;
    } else if (!rafId) {
      rafId = requestAnimationFrame(draw);
    }
  });

  rafId = requestAnimationFrame(draw);
})();
