(function () {
  "use strict";

  const canvas = document.getElementById("particleCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const PALETTE = [
    "#9CE023", // Neon Lime Utama
    "#B8D432", // Hijau Key Visual
    "#D7FF7A", // Kilau Inti
    "#76543B"  // Aksen Bara Kayu Nusantara
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let animationId = null;
  const pointer = { x: -9999, y: -9999, active: false };

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function randomRange(min, max) {
    return Math.random() * (max - min) + min;
  }

  function createParticle(options) {
    const opts = options || {};
    const isBurst = Boolean(opts.burst);
    const color =
      opts.color ||
      (Math.random() < 0.88
        ? PALETTE[Math.floor(Math.random() * 3)]
        : PALETTE[3]);

    // Tipe: "ember" (bulat bercahaya), "shard" (serpihan tajam), "star" (elemen surya)
    let kind = "ember";
    const roll = Math.random();
    if (roll > 0.82) kind = "star";
    else if (roll > 0.62) kind = "shard";

    const x = opts.x !== undefined ? opts.x : randomRange(0, width);
    const y = opts.y !== undefined ? opts.y : randomRange(0, height);

    let vx = randomRange(-0.25, 0.25);
    let vy = randomRange(-0.85, -0.22);

    if (isBurst) {
      const angle = randomRange(0, Math.PI * 2);
      const speed = randomRange(2.2, 9.5);
      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed - randomRange(1.5, 4.0);
    }

    return {
      x: x,
      y: y,
      vx: vx,
      vy: vy,
      size: isBurst ? randomRange(2.2, 5.5) : randomRange(1.3, 3.6),
      alpha: isBurst ? randomRange(0.75, 1) : randomRange(0.25, 0.8),
      life: 0,
      maxLife: isBurst ? randomRange(45, 95) : randomRange(180, 420),
      burst: isBurst,
      color: color,
      kind: kind,
      rot: randomRange(0, Math.PI * 2),
      rotSpeed: randomRange(-0.05, 0.05)
    };
  }

  function spawnAmbientPopulation() {
    const targetCount = width < 480 ? 36 : 58;
    while (particles.length < targetCount) {
      particles.push(
        createParticle({
          y: randomRange(0, height)
        })
      );
    }
  }

  function triggerEarthquakeBurst() {
    if (prefersReducedMotion) return;

    const originX = width * 0.5;
    const originY = Math.min(height * 0.34, 290);
    const burstCount = width < 480 ? 75 : 115;

    for (let i = 0; i < burstCount; i++) {
      // Sebagian muncul dari pusat logo, sebagian erupsi dari garis bawah layar
      const fromBottom = i % 3 === 0;
      particles.push(
        createParticle({
          burst: true,
          x: fromBottom ? randomRange(0, width) : originX + randomRange(-50, 50),
          y: fromBottom ? height - randomRange(0, 30) : originY + randomRange(-25, 25)
        })
      );
    }
  }

  function drawStar(x, y, size, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    const spikes = 4;
    const outer = size * 1.45;
    const inner = size * 0.38;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / spikes;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShard(x, y, size, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.5);
    ctx.lineTo(size * 0.65, 0);
    ctx.lineTo(0, size * 1.5);
    ctx.lineTo(-size * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function step() {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";

    const ambientLimit = width < 480 ? 36 : 58;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += 1;

      if (p.burst) {
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 0.04;
      } else if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 14000 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          p.vx += (dx / dist) * 0.08;
          p.vy += (dy / dist) * 0.08;
        }
      }

      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.rotSpeed;

      // Batas kecepatan partikel ambient
      if (!p.burst) {
        p.vx = Math.max(-0.9, Math.min(0.9, p.vx * 0.99));
        p.vy = Math.max(-1.4, Math.min(-0.2, p.vy));
      }

      const progress = p.life / p.maxLife;
      const fade = p.burst ? Math.max(0, 1 - progress) : Math.sin(Math.min(1, progress) * Math.PI);
      const currentAlpha = Math.max(0, p.alpha * fade);

      if (currentAlpha > 0.01) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = currentAlpha;

        if (p.kind === "star") {
          drawStar(p.x, p.y, p.size, p.rot);
        } else if (p.kind === "shard") {
          drawShard(p.x, p.y, p.size, p.rot);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const outOfBounds = p.y < -30 || p.x < -30 || p.x > width + 30 || p.y > height + 40;
      if (p.life >= p.maxLife || outOfBounds) {
        particles.splice(i, 1);
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // Jaga jumlah partikel ambient tetap konstan
    let ambientCount = 0;
    for (let j = 0; j < particles.length; j++) {
      if (!particles[j].burst) ambientCount++;
    }
    while (ambientCount < ambientLimit) {
      particles.push(
        createParticle({
          x: randomRange(0, width),
          y: height + randomRange(4, 24)
        })
      );
      ambientCount++;
    }

    animationId = window.requestAnimationFrame(step);
  }

  function init() {
    resize();
    spawnAmbientPopulation();

    if (prefersReducedMotion) {
      step();
      window.cancelAnimationFrame(animationId);
      return;
    }

    // Jika GSAP tidak tersedia, picu langsung; jika tersedia, disinkronkan oleh landing.js
    if (typeof window.gsap === "undefined") {
      triggerEarthquakeBurst();
    }
    step();
  }

  window.addEventListener("resize", resize);

  window.addEventListener(
    "pointermove",
    function (e) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    },
    { passive: true }
  );

  window.addEventListener("pointerleave", function () {
    pointer.active = false;
  });

  // Ekspor fungsi agar dapat dipicu saat animasi pembuka
  window.KabisaParticles = {
    triggerEarthquakeBurst: triggerEarthquakeBurst
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();