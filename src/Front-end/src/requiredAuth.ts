import { checkAuth } from "./checkAuth";

export async function requireAuth(): Promise<boolean> {
  const isAuthenticated = await checkAuth();

  if (!isAuthenticated) {
    // Prevent redirect loop
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    return false;
  }

  return true;
}
