(function () {
  const SNOW_CANVAS_ID = 'koshi-snow-canvas';
  const XMAS_HATS_CLASS = 'koshi-xmas-hats';
  const DISABLE_STORAGE_KEY = 'disableSeasonalEffects';

  let canvas = null;
  let ctx = null;
  let flakes = [];
  let rafId = null;
  let lastTime = 0;
  let viewWidth = 0;
  let viewHeight = 0;
  let running = false;

  function toDate(date) {
    return date instanceof Date ? date : new Date();
  }

  function isDecember(date) {
    return toDate(date).getMonth() === 11;
  }

  function isChristmasEveOrDay(date) {
    const d = toDate(date);
    return d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25);
  }

  function isDisabled() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(DISABLE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        : false;
    } catch {
      return false;
    }
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function createFlake(startTop) {
    const radius = randomBetween(1.2, 4.2);
    return {
      x: randomBetween(0, Math.max(viewWidth, 1)),
      y: startTop ? randomBetween(-viewHeight * 0.25, -radius * 2) : randomBetween(0, Math.max(viewHeight, 1)),
      radius,
      speedY: randomBetween(24, 68) * (0.6 + radius * 0.16),
      driftAmp: randomBetween(8, 28),
      driftSpeed: randomBetween(0.6, 1.8),
      phase: randomBetween(0, Math.PI * 2),
      alpha: randomBetween(0.45, 0.9)
    };
  }

  function resizeCanvas() {
    if (!canvas) return;
    viewWidth = Math.max(window.innerWidth || 0, 1);
    viewHeight = Math.max(window.innerHeight || 0, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);

    if (ctx && typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const targetCount = Math.min(120, Math.max(40, Math.floor(viewWidth / 16)));
    if (flakes.length === 0) {
      for (let i = 0; i < targetCount; i++) {
        flakes.push(createFlake(false));
      }
    } else if (flakes.length < targetCount) {
      while (flakes.length < targetCount) {
        flakes.push(createFlake(false));
      }
    } else if (flakes.length > targetCount) {
      flakes.length = targetCount;
    }
  }

  function drawFrame(now) {
    if (!running || !ctx) return;

    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
    lastTime = now;

    ctx.clearRect(0, 0, viewWidth, viewHeight);
    ctx.lineWidth = 0.75;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.phase += f.driftSpeed * dt;
      f.y += f.speedY * dt;
      f.x += Math.sin(f.phase) * f.driftAmp * dt;

      if (f.y - f.radius > viewHeight) {
        flakes[i] = createFlake(true);
        continue;
      }
      if (f.x + f.radius < 0) f.x = viewWidth + f.radius;
      else if (f.x - f.radius > viewWidth) f.x = -f.radius;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(130, 155, 200, ${f.alpha * 0.45})`;
      ctx.stroke();
    }

    if (typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(drawFrame);
    }
  }

  function handleVisibilityChange() {
    if (!running) return;
    if (document.hidden) {
      if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    } else if (rafId === null && ctx && typeof window.requestAnimationFrame === 'function') {
      lastTime = 0;
      rafId = window.requestAnimationFrame(drawFrame);
    }
  }

  function startSnow() {
    if (!document || !document.body) return;
    const existing = document.getElementById(SNOW_CANVAS_ID);
    if (existing) {
      canvas = existing;
      if (!running) {
        running = true;
        ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
        resizeCanvas();
        if (typeof window.addEventListener === 'function') {
          window.addEventListener('resize', resizeCanvas);
        }
        if (typeof document.addEventListener === 'function') {
          document.addEventListener('visibilitychange', handleVisibilityChange);
        }
        if (ctx && !document.hidden && typeof window.requestAnimationFrame === 'function') {
          lastTime = 0;
          rafId = window.requestAnimationFrame(drawFrame);
        }
      }
      return;
    }

    canvas = document.createElement('canvas');
    canvas.id = SNOW_CANVAS_ID;
    canvas.setAttribute?.('aria-hidden', 'true');
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9998';

    document.body.appendChild(canvas);

    ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    flakes = [];
    running = true;
    lastTime = 0;

    resizeCanvas();

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('resize', resizeCanvas);
    }
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    if (ctx && !document.hidden && typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(drawFrame);
    }
  }

  function stopSnow() {
    running = false;
    if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafId);
    }
    rafId = null;
    lastTime = 0;

    if (typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', resizeCanvas);
    }
    if (typeof document.removeEventListener === 'function') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }

    const existing = document && typeof document.getElementById === 'function' ? document.getElementById(SNOW_CANVAS_ID) : canvas;
    if (existing && typeof existing.remove === 'function') {
      existing.remove();
    } else if (existing && existing.parentNode && typeof existing.parentNode.removeChild === 'function') {
      existing.parentNode.removeChild(existing);
    }

    canvas = null;
    ctx = null;
    flakes = [];
  }

  function apply(date) {
    if (!document || !document.body) return;
    const d = toDate(date);

    if (isDisabled()) {
      stopSnow();
      document.body.classList?.remove(XMAS_HATS_CLASS);
      return;
    }

    if (isDecember(d) && !prefersReducedMotion()) {
      startSnow();
    } else {
      stopSnow();
    }

    document.body.classList?.toggle(XMAS_HATS_CLASS, isChristmasEveOrDay(d));
  }

  function refresh() {
    apply(new Date());
  }

  window.koshiSeasonal = {
    isDecember,
    isChristmasEveOrDay,
    startSnow,
    stopSnow,
    apply,
    refresh
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => apply());
    } else {
      apply();
    }
  }
})();
