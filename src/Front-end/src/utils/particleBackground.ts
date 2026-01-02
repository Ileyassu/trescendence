type Point = {
  x: number;
  y: number;
};

type MouseState = {
  x: number | undefined;
  y: number | undefined;
  radius: number;
};

export function initParticleBackground(
  canvas: HTMLCanvasElement,
  excludeZone?: { left: number; right: number; top: number; bottom: number }
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const context = ctx;

  let w = 0;
  let h = 0;
  let rafId = 0;
  let particles: Particle[] = [];
  const particleDistance = 40;
  const mouse: MouseState = { x: undefined, y: undefined, radius: 100 };

  class Particle {
    x: number;
    y: number;
    size: number;
    base: Point;
    speed: number;

    constructor(x: number, y: number) {
      this.x = x;
      this.y = y;
      this.size = 4;
      this.base = { x, y };
      this.speed = Math.random() * 25 + 5;
    }

    draw() {
      context.fillStyle = "rgba(0, 200, 255, 0.65)";
      context.beginPath();
      context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      context.closePath();
      context.fill();
    }

    update() {
      if (mouse.x === undefined || mouse.y === undefined) {
        this.easeBack();
        return;
      }

      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance === 0) {
        this.easeBack();
        return;
      }

      const maxDistance = mouse.radius;
      const force = (maxDistance - distance) / maxDistance;
      const forceDirectionX = dx / distance;
      const forceDirectionY = dy / distance;
      const directionX = forceDirectionX * force * this.speed;
      const directionY = forceDirectionY * force * this.speed;

      if (distance < mouse.radius) {
        this.x -= directionX;
        this.y -= directionY;
      } else {
        this.easeBack();
      }
    }

    private easeBack() {
      if (this.x !== this.base.x) {
        this.x -= (this.x - this.base.x) / 10;
      }
      if (this.y !== this.base.y) {
        this.y -= (this.y - this.base.y) / 10;
      }
    }
  }

  function resizeReset() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;

    particles = [];
    const offsetY = (((h - particleDistance) % particleDistance) + particleDistance) / 2;
    const offsetX = (((w - particleDistance) % particleDistance) + particleDistance) / 2;

    // Define a middle exclusion zone to avoid hiding buttons/forms
    // Exclude a vertical strip in the center
    const excludeLeft = excludeZone?.left ?? (w - 400) / 2;
    const excludeRight = excludeZone?.right ?? (w + 400) / 2;
    const excludeTop = excludeZone?.top ?? (h - 500) / 2;
    const excludeBottom = excludeZone?.bottom ?? (h + 250) / 2;

    for (let y = offsetY; y < h; y += particleDistance) {
      for (let x = offsetX; x < w; x += particleDistance) {
        // Skip particles in the middle exclusion zone
        if (!(x > excludeLeft && x < excludeRight && y > excludeTop && y < excludeBottom)) {
          particles.push(new Particle(x, y));
        }
      }
    }
  }

  function drawLine() {
    for (let a = 0; a < particles.length; a++) {
      for (let b = a; b < particles.length; b++) {
        const dx = particles[a].x - particles[b].x;
        const dy = particles[a].y - particles[b].y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < particleDistance * 1.5) {
          const opacity = 1 - distance / (particleDistance * 1.5);
          context.strokeStyle = `rgba(255,255,255,${opacity})`;
          context.lineWidth = 2;
          context.beginPath();
          context.moveTo(particles[a].x, particles[a].y);
          context.lineTo(particles[b].x, particles[b].y);
          context.stroke();
        }
      }
    }
  }

  function drawScene() {
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }
    drawLine();
  }

  function animationLoop() {
    context.clearRect(0, 0, w, h);
    drawScene();
    rafId = window.requestAnimationFrame(animationLoop);
  }

  function handleMouseMove(e: MouseEvent) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  }

  function handleMouseOut() {
    mouse.x = undefined;
    mouse.y = undefined;
  }

  function cleanup() {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resizeReset);
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("mouseout", handleMouseOut);
  }

  resizeReset();
  animationLoop();

  window.addEventListener("resize", resizeReset);
  window.addEventListener("mousemove", handleMouseMove);
  window.addEventListener("mouseout", handleMouseOut);

  return cleanup;
}
