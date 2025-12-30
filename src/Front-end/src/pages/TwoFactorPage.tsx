import { Footer } from "@/components/footer";
import { Header } from "@/components/Header";
import { HeroBackground } from "@/components/BgContainer";
import { TwoFactorForm } from "@/components/forms/TwoFactorForm";
import { logger } from "@/utils/logger";

export function TwoFactorPage() {
  const container = document.createElement("div");

  // Check if user should be on this page and get tempUserId from URL or localStorage
  (async () => {
    const token = localStorage.getItem("token");
    const urlParams = new URLSearchParams(window.location.search);
    const tempUserIdFromUrl = urlParams.get("tempUserId");
    
    // Store tempUserId if it comes from OAuth redirect
    if (tempUserIdFromUrl) {
      localStorage.setItem("tempUserId", tempUserIdFromUrl);
    }
    
    const tempUserId = localStorage.getItem("tempUserId");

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

    // If no temp user ID, user shouldn't be here
    if (!tempUserId) {
      logger.warn("No temp user ID found, redirecting to login");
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
