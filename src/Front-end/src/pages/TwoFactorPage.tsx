import { Footer } from "@/components/footer";
import { Header } from "@/components/Header";
import { HeroBackground } from "@/components/BgContainer";
import { TwoFactorForm } from "@/components/forms/TwoFactorForm";
import { logger } from "@/utils/logger";

export function TwoFactorPage() {
  const container = document.createElement("div");

  // Check if user should be on this page
  (async () => {
    const token = localStorage.getItem("token");
    const tempUsername = localStorage.getItem("temp_username");

    if (token) {
      // Already authenticated, redirect to dashboard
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

    // If no temp username, user shouldn't be here
    if (!tempUsername) {
      logger.warn("No temp username found, redirecting to login");
      window.location.href = "/login";
      return;
    }
  })();

  const header = Header({
    title: "Ft_Trescendence",
    links: [{ name: "Login", url: "login" }],
  });

  const pageContainer = (
    <div>
      <HeroBackground />
    </div>
  ) as HTMLElement;

  pageContainer.append(header);
  pageContainer.append(TwoFactorForm());
  pageContainer.append(Footer());
  container.appendChild(pageContainer);

  return container;
}
