import { Footer } from "@/components/footer";
import { Header } from "@/components/Header";
import { HeroBackground } from "@/components/BgContainer";
import { TwoFactorForm } from "@/components/forms/TwoFactorForm";
import { logger } from "@/utils/logger";

export function TwoFactorPage() {
  const container = document.createElement("div");

  // Check if user should be on this page and get tempUserId from URL or localStorage
  (async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const tempUserIdFromUrl = urlParams.get("tempUserId");

    // Store tempUserId if it comes from OAuth redirect
    if (tempUserIdFromUrl) {
      // Clear any existing auth tokens - this is a new 2FA login attempt
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      localStorage.removeItem("cachedUser");
      localStorage.removeItem("user");
      localStorage.setItem("tempUserId", tempUserIdFromUrl);
    }

    const tempUserId = localStorage.getItem("tempUserId");

    // If no temp user ID, user shouldn't be here
    if (!tempUserId) {
      logger.warn("No temp user ID found, redirecting to login");
      // Clear any stale tokens
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      localStorage.removeItem("cachedUser");
      localStorage.removeItem("user");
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
