import { Router } from "./router";
import { SignupPage } from "./pages/SignupPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import "./styles/index.css";
import { Dashboard } from "./pages/Dashboard";
import { ProfileSettings } from "./pages/ProfileSettings";
import { Leaderboard } from "./pages/Leaderboard";
import { Profile } from "./pages/Profile";
import { OAuthCallback } from "./components/social Login Icons/AuthCallback";

const router = new Router("app");
router.addRoute("/", HomePage);
router.addRoute("/home", HomePage);
router.addRoute("login", LoginPage);
router.addRoute("/signup", SignupPage);
router.addRoute("/dashboard", Dashboard);
router.addRoute("/profile", Profile);
router.addRoute("/settings", ProfileSettings);
router.addRoute("/leaderboard", Leaderboard);
router.addRoute("/auth/callback", OAuthCallback)
router.start();
