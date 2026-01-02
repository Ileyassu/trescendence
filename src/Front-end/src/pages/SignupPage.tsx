import { Header } from "@/components/Header";
import { HeroBackground } from "@/components/BgContainer";
import { Footer } from "@/components/footer";
import { SignUpForm } from "@/components/forms/SignupForm";
import { logger } from "@/utils/logger";
import { initParticleBackground } from "@/utils/particleBackground";

const header = Header({
  title: "Ft_Trescendence",
  links: [{ name: "Login", url: "login" }],
});

export function SignupPage() {
  const container = document.createElement("div");

  // Check if already logged in (async)
  (async () => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const { checkAuth } = await import("@/checkAuth");
        const isAuthenticated = await checkAuth();
        if (isAuthenticated) {
          window.location.href = "/dashboard";
          return;
        }
      } catch (error) {
        logger.error("Auth check failed:", error);
      }
    }
  })();

  const canvas = document.createElement("canvas");
  canvas.id = "particle-canvas";
  canvas.className = "fixed inset-0 -z-20 w-full h-full pointer-events-none";
  const stopParticles = initParticleBackground(canvas, {
    left: (window.innerWidth - 400) / 2,
    right: (window.innerWidth + 400) / 2,
    top: (window.innerHeight - 500) / 2,
    bottom: (window.innerHeight + 700) / 2,
  });

  const pageContainer = (
    <div class="relative overflow-hidden">
      <HeroBackground />
    </div>
  ) as HTMLElement;
  pageContainer.append(header);
  pageContainer.append(SignUpForm());
  pageContainer.append(Footer());
  pageContainer.addEventListener("DOMNodeRemoved", stopParticles, { once: true });
  container.appendChild(canvas);
  container.appendChild(pageContainer);

  return container;
}
