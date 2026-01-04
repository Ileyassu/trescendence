import { Router } from "./router";
import { SignupPage } from "./pages/SignupPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { TwoFactorPage } from "./pages/TwoFactorPage";
import "./styles/index.css";
import { Dashboard } from "./pages/Dashboard";
import { ProfileSettings } from "./pages/ProfileSettings";
import { Leaderboard } from "./pages/Leaderboard";
import { Profile } from "./pages/Profile";
import { PongGame } from "./pages/PongGame";
import { Tournaments } from "./pages/Tournaments";
import { Chat } from "./pages/Chat";
import { OAuthCallback } from "./components/social Login Icons/AuthCallback";
import { AboutUsPage } from "./pages/AboutUsPage";
import { cleanupBlobUrls } from "./utils/api";
import {
  checkAndInitChatService,
  disconnectGlobalChatService,
} from "./utils/globalChatService";
import { initTournamentNotificationHandler } from "./utils/tournamentNotificationHandler";

const router = new Router("app");
router.addRoute("/", HomePage);
router.addRoute("/home", HomePage);
router.addRoute("login", LoginPage);
router.addRoute("/signup", SignupPage);
router.addRoute("/verify-2fa", TwoFactorPage);
router.addRoute("/dashboard", Dashboard);
router.addRoute("/profile", Profile);
router.addRoute("/settings", ProfileSettings);
router.addRoute("/leaderboard", Leaderboard);
router.addRoute("/tournaments", Tournaments);
router.addRoute("/game", PongGame);
router.addRoute("/chat", Chat);
router.addRoute("/aboutUs", AboutUsPage);
router.addRoute("/auth/callback", OAuthCallback);

// Expose router globally for programmatic navigation
(window as any).__router = router;

router.start();

// Initialize global chat service for notifications (if authenticated)
checkAndInitChatService();

// Initialize tournament notification handler for immediate popups
initTournamentNotificationHandler();

// Re-check on route changes (in case user logs in)
window.addEventListener("popstate", () => {
  checkAndInitChatService();
});

// Cleanup blob URLs when page unloads (browser tab close, navigation away, etc.)
window.addEventListener("beforeunload", () => {
  cleanupBlobUrls();
  disconnectGlobalChatService();
});
