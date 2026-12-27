(() => {
  "use strict";

  const DISPLAY_DURATION = 30_000;
  const canvas = document.getElementById("fireworks-canvas");
  const context = canvas.getContext("2d");
  const fireworksScreen = document.getElementById("fireworks-screen");
  const transitionScreen = document.getElementById("transition-screen");
  const letterScreen = document.getElementById("letter-screen");
  const openButton = document.getElementById("open-surprise");
  const countdownNumber = document.getElementById("countdown-number");
  const colors = ["#ffd37d", "#ff886e", "#78d8ff", "#e5a4ff", "#a8ffcf", "#fff0b7"];
  const stars = [];
  const rockets = [];
  const particles = [];
  const flashes = [];
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let animationFrame = 0;
  let launchTimeout = 0;
  let completionTimeout = 0;
  let countdownInterval = 0;
  let startedAt = 0;
  let finished = false;

  function resizeCanvas() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    stars.length = 0;
    const starCount = Math.round((width * height) / 10000);
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.25 + 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.5 + 0.35
      });
    }
  }

  function launchFirework() {
    if (finished) return;
    const x = width * (0.12 + Math.random() * 0.76);
    const targetY = height * (0.12 + Math.random() * 0.43);
    const hue = colors[Math.floor(Math.random() * colors.length)];
    rockets.push({
      x,
      y: height + 8,
      targetX: x + (Math.random() - 0.5) * width * 0.13,
      targetY,
      speed: 5.5 + Math.random() * 2.3,
      trail: [],
      color: hue,
      pattern: Math.floor(Math.random() * 4)
    });
    launchTimeout = window.setTimeout(launchFirework, 400 + Math.random() * 550);
  }

  function explode(rocket) {
    const count = rocket.pattern === 2 ? 88 : 58 + Math.floor(Math.random() * 25);
    const baseAngle = Math.random() * Math.PI * 2;
    flashes.push({ x: rocket.x, y: rocket.y, color: rocket.color, life: 1 });
    for (let i = 0; i < count; i++) {
      let angle = (i / count) * Math.PI * 2;
      let speed = 1.1 + Math.random() * 3.8;
      if (rocket.pattern === 1) {
        angle += (Math.random() - 0.5) * 0.16;
        speed = 1.6 + Math.random() * 2.3;
      } else if (rocket.pattern === 2) {
        angle += baseAngle;
        speed = 1.1 + Math.random() * 4.2;
      } else if (rocket.pattern === 3) {
        angle += (Math.random() - 0.5) * 0.25;
        speed = 1.4 + Math.random() * 1.4;
      }
      particles.push({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: rocket.pattern === 3 ? 0.065 : 0.045,
        drag: rocket.pattern === 2 ? 0.986 : 0.979,
        life: 1,
        decay: (rocket.pattern === 2 ? 0.006 : 0.008) + Math.random() * 0.009,
        size: rocket.pattern === 1 ? 2.2 : 1.8 + Math.random() * 1.8,
        color: Math.random() < 0.16 ? "#fff7df" : rocket.color,
        glitter: rocket.pattern === 2 || Math.random() < 0.24
      });
    }
  }

  function drawStars(time) {
    for (const star of stars) {
      const alpha = 0.28 + (Math.sin(time * 0.001 * star.speed + star.phase) + 1) * 0.31;
      context.beginPath();
      context.fillStyle = `rgba(255, 239, 205, ${alpha})`;
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  function render(time) {
    if (finished) return;
    context.globalCompositeOperation = "destination-out";
    context.fillStyle = "rgba(0, 0, 0, 0.18)";
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "source-over";
    drawStars(time);
    context.globalCompositeOperation = "lighter";

    for (let i = flashes.length - 1; i >= 0; i--) {
      const flash = flashes[i];
      const radius = (1 - flash.life) * 38;
      const glow = context.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, 48);
      glow.addColorStop(0, `rgba(255, 255, 235, ${flash.life * 0.95})`);
      glow.addColorStop(0.16, `${flash.color}cc`);
      glow.addColorStop(1, `${flash.color}00`);
      context.globalAlpha = flash.life;
      context.fillStyle = glow;
      context.beginPath();
      context.arc(flash.x, flash.y, 48, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = flash.color;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
      context.stroke();
      flash.life -= 0.075;
      if (flash.life <= 0) flashes.splice(i, 1);
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const rocket = rockets[i];
      rocket.trail.push({ x: rocket.x, y: rocket.y });
      if (rocket.trail.length > 7) rocket.trail.shift();
      rocket.x += (rocket.targetX - rocket.x) * 0.035;
      rocket.y -= rocket.speed;
      for (let j = 0; j < rocket.trail.length; j++) {
        const point = rocket.trail[j];
        context.globalAlpha = j / rocket.trail.length;
        context.fillStyle = rocket.color;
        context.beginPath();
        context.arc(point.x, point.y, 1.5, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      if (rocket.y <= rocket.targetY) {
        explode(rocket);
        rockets.splice(i, 1);
      }
    }

    for (let i = 0; i < particles.length;) {
      const particle = particles[i];
      particle.vx *= particle.drag;
      particle.vy = particle.vy * particle.drag + particle.gravity;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.life -= particle.decay;
      if (particle.life <= 0) {
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      const twinkle = particle.glitter && Math.random() > 0.68 ? 0.25 : 1;
      context.globalAlpha = Math.max(0, particle.life) * twinkle;
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
      i++;
    }
    context.globalAlpha = 1;
    animationFrame = window.requestAnimationFrame(render);
  }

  function finishFireworks() {
    if (finished) return;
    finished = true;
    window.clearTimeout(launchTimeout);
    window.clearTimeout(completionTimeout);
    window.clearInterval(countdownInterval);
    window.cancelAnimationFrame(animationFrame);
    rockets.length = 0;
    particles.length = 0;
    flashes.length = 0;
    context.clearRect(0, 0, width, height);
    countdownNumber.textContent = "0";
    fireworksScreen.classList.add("is-fading");
    transitionScreen.classList.add("is-visible");
    transitionScreen.setAttribute("aria-hidden", "false");
  }

  function startCelebration() {
    resizeCanvas();
    startedAt = performance.now();
    // Schedule completion before starting animation work so the display lasts 30 seconds from its start.
    completionTimeout = window.setTimeout(finishFireworks, DISPLAY_DURATION);
    launchFirework();
    animationFrame = window.requestAnimationFrame(render);

    countdownInterval = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((DISPLAY_DURATION - (performance.now() - startedAt)) / 1000));
      countdownNumber.textContent = String(remaining);
    }, 250);
  }

  openButton.addEventListener("click", () => {
    transitionScreen.classList.remove("is-visible");
    transitionScreen.setAttribute("aria-hidden", "true");
    letterScreen.hidden = false;
    requestAnimationFrame(() => letterScreen.classList.add("is-open"));
    letterScreen.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  window.addEventListener("resize", () => {
    if (!finished) resizeCanvas();
  });

  startCelebration();
})();
