import { API_URL } from "@/config";
import { logger } from "@/utils/logger";

// Flag to prevent clearing auth during login flow
let isInitialCheck = false;

export function setInitialAuthCheck(value: boolean): void {
  isInitialCheck = value;
}

export async function checkAuth(): Promise<boolean> {
  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");
  
  // Check if we just logged in (within last 3 seconds)
  const justLoggedInStr = localStorage.getItem("justLoggedIn");
  if (justLoggedInStr) {
    const loginTime = parseInt(justLoggedInStr);
    const timeSinceLogin = Date.now() - loginTime;
    if (timeSinceLogin < 3000) {
      logger.log("Just logged in, setting initial auth check flag");
      isInitialCheck = true;
      // Auto-clear after the remaining time
      setTimeout(() => {
        isInitialCheck = false;
        localStorage.removeItem("justLoggedIn");
      }, 3000 - timeSinceLogin);
    } else {
      // Expired, remove it
      localStorage.removeItem("justLoggedIn");
    }
  }

  if (!token || !userId) {
    if (!isInitialCheck) {
      clearAuth();
    }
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
      logger.error(`Token validation failed: ${response.status} ${response.statusText}`);
      try {
        const errorData = await response.json();
        logger.error("Error details:", errorData);
      } catch (e) {
        logger.error("Could not parse error response");
      }
      
      // Don't clear auth if this is right after login
      if (!isInitialCheck) {
        clearAuth();
      } else {
        logger.warn("Skipping clearAuth during initial check after login");
      }
      return false;
    }

    logger.log("Token validation successful");
    return true;
  } catch (error) {
    logger.error("Token validation network error:", error);
    
    // Don't clear auth if this is right after login
    if (!isInitialCheck) {
      clearAuth();
    } else {
      logger.warn("Skipping clearAuth during initial check after login (network error)");
    }
    return false;
  }
}

function clearAuth(): void {
  logger.warn("Clearing authentication data");
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  localStorage.removeItem("cachedUser");
  localStorage.removeItem("user");
}
