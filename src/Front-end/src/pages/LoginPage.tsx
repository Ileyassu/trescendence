import { Footer } from "@/components/footer";
import { Header } from "@/components/Header";
import { HeroBackground } from "@/components/BgContainer";
import { LoginForm } from "@/components/forms/LoginForm";
import { logger } from "@/utils/logger";

export function LoginPage() {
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

  const header = Header({
    title: "Ft_Trescendence",
    links: [{ name: "Signup", url: "signup" }],
  });

  const pageContainer = (
    <div class="relative overflow-hidden min-h-screen pb-20">
      <HeroBackground />
    </div>
  ) as HTMLElement;
  pageContainer.append(header);
  pageContainer.append(LoginForm());
  pageContainer.append(Footer());
  container.appendChild(pageContainer);
  return container;
}
