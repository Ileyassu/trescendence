import { API_URL } from "@/config";
import { logger } from "@/utils/logger";

export async function checkAuth(): Promise<boolean> {
  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");

  if (!token || !userId) {
    clearAuth();
    return false;
  }

  // Validate token by trying to fetch user data
  // This uses existing authenticated endpoint
  try {
    const response = await fetch(`${API_URL}/users/${userId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      // Token is invalid or expired
      clearAuth();
      return false;
    }

    return true;
  } catch (error) {
    logger.error("Token validation failed:", error);
    clearAuth();
    return false;
  }
}

function clearAuth(): void {
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  localStorage.removeItem("cachedUser");
  localStorage.removeItem("user");
}
