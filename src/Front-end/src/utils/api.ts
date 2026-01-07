import { API_URL } from "@/config";
import { logger } from "@/utils/logger";
import { setInitialAuthCheck } from "@/checkAuth";

export interface User {
  id: number;
  username: string;
  email: string;
  image_url?: string;
  bio?: string;
  two_factor_enabled?: boolean;
  is_online?: boolean;
  created_at?: string;
  pong_matches_played?: number;
  pong_matches_won?: number;
  scores_count?: number;
  tournament_wins?: number;
  oauth_user?: boolean;
}

interface ApiError {
  error?: string;
  message?: string;
}

export interface LoginResponse {
  token: string;
  success: boolean;
  id: number;
  two_factor_required?: boolean;
}

// ==================== Caching Layer ====================
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const apiCache = new Map<string, CacheEntry<any>>();
const imageCache = new Map<string, CacheEntry<string>>(); // Cache for image blob URLs
const CACHE_DURATION = 60000; // 60 seconds cache for API data
const IMAGE_CACHE_DURATION = 600000; // 10 minutes cache for images (increased from 5)

function getCacheKey(endpoint: string, params?: any): string {
  return `${endpoint}${params ? JSON.stringify(params) : ""}`;
}

function getCachedData<T>(
  key: string,
  duration: number = CACHE_DURATION
): T | null {
  const entry = apiCache.get(key);
  if (!entry) return null;

  const now = Date.now();
  if (now - entry.timestamp > duration) {
    apiCache.delete(key);
    return null;
  }

  return entry.data as T;
}

function setCachedData<T>(key: string, data: T): void {
  apiCache.set(key, { data, timestamp: Date.now() });
}

// Image-specific caching (returns blob URL string)
function getCachedImageUrl(userId: number): string | null {
  const key = `image_${userId}`;
  const entry = imageCache.get(key);
  if (!entry) return null;

  const now = Date.now();
  if (now - entry.timestamp > IMAGE_CACHE_DURATION) {
    // Revoke old blob URL to free memory (only if it's a blob URL)
    if (entry.data.startsWith("blob:")) {
      URL.revokeObjectURL(entry.data);
    }
    imageCache.delete(key);
    return null;
  }

  return entry.data;
}

function setCachedImageUrl(userId: number, blobUrl: string): void {
  const key = `image_${userId}`;
  // Revoke any existing URL for this user (only if it's a blob URL)
  const existing = imageCache.get(key);
  if (existing && existing.data.startsWith("blob:")) {
    URL.revokeObjectURL(existing.data);
  }
  imageCache.set(key, { data: blobUrl, timestamp: Date.now() });
}

// Cleanup function to revoke all blob URLs (call on app unmount or navigation)
export function cleanupBlobUrls(): void {
  for (const [key, entry] of imageCache.entries()) {
    if (entry.data.startsWith("blob:")) {
      URL.revokeObjectURL(entry.data);
    }
  }
  imageCache.clear();
}

// ==================== Rate Limiting ====================
const requestQueue = new Map<string, number>();
const pendingRequests = new Map<string, Promise<any>>(); // Prevent duplicate in-flight requests
const MIN_REQUEST_INTERVAL = 1000; // Minimum 1 second between same requests

// Global rate limiting - max requests per time window
let globalRequestCount = 0;
let globalRequestWindowStart = Date.now();
const MAX_REQUESTS_PER_WINDOW = 10; // Max 10 requests per window
const REQUEST_WINDOW_MS = 2000; // 2 second window

function canMakeGlobalRequest(): boolean {
  const now = Date.now();

  // Reset window if expired
  if (now - globalRequestWindowStart > REQUEST_WINDOW_MS) {
    globalRequestCount = 0;
    globalRequestWindowStart = now;
  }

  if (globalRequestCount >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  globalRequestCount++;
  return true;
}

function canMakeRequest(endpoint: string): boolean {
  // Check global rate limit first
  if (!canMakeGlobalRequest()) {
    return false;
  }

  const lastRequest = requestQueue.get(endpoint);
  const now = Date.now();

  if (lastRequest && now - lastRequest < MIN_REQUEST_INTERVAL) {
    return false;
  }

  requestQueue.set(endpoint, now);
  return true;
}

function getPublicHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
  };
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem("token");
  const headers: any = getPublicHeaders();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

// Handle 401 Unauthorized - clear token and redirect to login
let isLoggingIn = false;

function handleUnauthorized(): void {
  // Prevent redirect during login flow
  if (isLoggingIn) {
    logger.warn(
      "Got 401 during login flow, ignoring to prevent race condition"
    );
    return;
  }

  // Prevent multiple redirects
  if (window.location.pathname === "/login") return;

  logger.warn("Session expired. Redirecting to login...");
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "/login";
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error("Authorization token expired");
    }
    if (response.status === 429) {
      throw new Error("Too many requests, please try again later");
    }
    const error: ApiError = await response.json().catch(() => ({
      error: `HTTP ${response.status}: ${response.statusText}`,
    }));
    throw new Error(error.error || error.message || "API request failed");
  }
  return response.json();
}

// ==================== Authentication APIs ====================

export async function login(
  username: string,
  password: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: getPublicHeaders(),
    body: JSON.stringify({ username, password }),
  });
  return handleResponse<LoginResponse>(response);
}

export async function register(
  username: string,
  email: string,
  password: string
): Promise<{ success: boolean }> {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: getPublicHeaders(),
    body: JSON.stringify({ username, email, password }),
  });
  return handleResponse<{ success: boolean }>(response);
}

// ==================== User APIs ====================

export async function getUserById(userId: number): Promise<User> {
  const cacheKey = getCacheKey(`/users/${userId}`);
  const cached = getCachedData<User>(cacheKey);
  if (cached) return cached;

  // Prevent duplicate in-flight requests for the same user
  const pendingKey = `user_${userId}`;
  const pendingRequest = pendingRequests.get(pendingKey);
  if (pendingRequest) {
    return pendingRequest;
  }

  const userPromise = (async () => {
    try {
      const response = await fetch(`${API_URL}/users/${userId}`, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      const user = await handleResponse<User>(response);
      setCachedData(cacheKey, user);
      return user;
    } finally {
      pendingRequests.delete(pendingKey);
    }
  })();

  pendingRequests.set(pendingKey, userPromise);
  return userPromise;
}

export async function getUserImage(id: number): Promise<Blob | null> {
  const token = localStorage.getItem("token");

  const headers: HeadersInit = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}/users/${id}/image`, {
    method: "GET",
    headers: headers,
  });

  if (!response.ok) {
    // 404 means user has no custom image - this is expected, return null
    if (response.status === 404) {
      return null;
    }
    // 429 means rate limited - return null to use default avatar
    if (response.status === 429) {
      logger.warn("Rate limited when fetching user image, using default");
      return null;
    }
    if (response.status === 401) {
      handleUnauthorized();
      return null;
    }
    throw new Error("Failed to fetch user image");
  }

  return response.blob();
}

export async function loadUserAvatar(user: User): Promise<string> {
  const defaultAvatar = "/media/avatar/avatar.png";

  if (!user || !user.id) {
    return defaultAvatar;
  }

  // Check cache first
  const cachedUrl = getCachedImageUrl(user.id);
  if (cachedUrl) {
    return cachedUrl;
  }

  // Check if there's already a pending request for this user's image
  const pendingKey = `image_${user.id}`;
  const pendingRequest = pendingRequests.get(pendingKey);
  if (pendingRequest) {
    return pendingRequest;
  }

  // Check global rate limit before making request
  if (!canMakeGlobalRequest()) {
    // Rate limited - cache and return default to prevent retry storm
    setCachedImageUrl(user.id, defaultAvatar);
    return defaultAvatar;
  }

  // Create new request and store it to prevent duplicates
  const imagePromise = (async () => {
    try {
      const blob = await getUserImage(user.id);

      // If null, user has no custom image - use default
      if (!blob) {
        // Cache the default avatar for longer to prevent repeated 404 requests
        setCachedImageUrl(user.id, defaultAvatar);
        return defaultAvatar;
      }

      const userImg = URL.createObjectURL(blob);
      setCachedImageUrl(user.id, userImg);
      return userImg;
    } catch (err) {
      // Cache default to prevent retry storm on errors
      logger.warn("Failed to load user avatar, using default:", err);
      setCachedImageUrl(user.id, defaultAvatar);
      return defaultAvatar;
    } finally {
      // Remove from pending after completion
      pendingRequests.delete(pendingKey);
    }
  })();

  pendingRequests.set(pendingKey, imagePromise);
  return imagePromise;
}

export async function getAllUsers(): Promise<User[]> {
  const cacheKey = getCacheKey("/users");
  const cached = getCachedData<User[]>(cacheKey);
  if (cached) return cached;

  // Check for pending request to prevent duplicate calls
  const pendingKey = "getAllUsers";
  const pendingRequest = pendingRequests.get(pendingKey);
  if (pendingRequest) {
    return pendingRequest;
  }

  const endpoint = "/users";
  if (!canMakeRequest(endpoint)) {
    // Return stale cache if available, otherwise wait
    const staleEntry = apiCache.get(cacheKey);
    if (staleEntry) {
      return staleEntry.data as User[];
    }
    // Wait a bit and retry
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  const usersPromise = (async () => {
    try {
      const response = await fetch(`${API_URL}/users`, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      const users = await handleResponse<User[]>(response);
      setCachedData(cacheKey, users);
      return users;
    } finally {
      pendingRequests.delete(pendingKey);
    }
  })();

  pendingRequests.set(pendingKey, usersPromise);
  return usersPromise;
}

export function getUserId(): number | null {
  const idStr = localStorage.getItem("userId");
  if (!idStr) {
    logger.error("No userId found");
    return null;
  }
  const idInt = parseInt(idStr);
  if (!idInt) return null;
  return idInt;
}

export async function getUserName(): Promise<string | null> {
  const id = getUserId();
  if (!id) return null;
  try {
    const user = await getUserById(id);
    return user.username;
  } catch (error) {
    logger.error("Failed to get username:", error);
    return null;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const idStr = localStorage.getItem("userId");
  if (!idStr) {
    logger.error("No userId found");
    return null;
  }

  const idInt: number | null = getUserId();
  if (!idInt) {
    logger.error("Invalid userId");
    return null;
  }

  try {
    return await getUserById(idInt);
  } catch (error) {
    logger.error("Failed to get current user:", error);
    return null;
  }
}

export function cacheUser(user: User): void {
  localStorage.setItem("cachedUser", JSON.stringify(user));
}

export function getCachedUser(): User | null {
  const cached = localStorage.getItem("cachedUser");
  if (!cached) return null;

  try {
    return JSON.parse(cached) as User;
  } catch (error) {
    logger.error("Failed to parse cached user:", error);
    return null;
  }
}

export function clearCachedUser(): void {
  localStorage.removeItem("cachedUser");
}

export async function loginCallback(
  username: string,
  password: string,
  path: string
) {
  clearCachedUser();
  isLoggingIn = true;
  setInitialAuthCheck(true);

  try {
    const response = await fetch(`${API_URL}/auth/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    logger.log("Login response:", data);

    // Handle 2FA required
    if (data.two_factor_required) {
      localStorage.setItem("tempUserId", data.id);
      window.location.href = "/verify-2fa";
      return;
    }

    // Handle successful login
    if (data.token) {
      logger.log("Storing token and userId:", {
        token: data.token.substring(0, 20) + "...",
        userId: data.id,
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("userId", data.id);

      // Mark that we're in the initial auth check period (3 seconds after login)
      localStorage.setItem("justLoggedIn", Date.now().toString());

      // Add a small delay to ensure localStorage is written
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Verify token was saved
      const savedToken = localStorage.getItem("token");
      const savedUserId = localStorage.getItem("userId");
      logger.log("Verified saved data:", {
        hasToken: !!savedToken,
        userId: savedUserId,
      });

      try {
        const user = await getCurrentUser();
        if (user) {
          logger.log("Got current user:", user.username);
          cacheUser(user);
        } else {
          logger.warn("getCurrentUser returned null");
        }
      } catch (error) {
        logger.error("Error getting current user after login:", error);
        // Don't redirect to login on error here, token is already saved
      }

      // Use SPA navigation instead of full page reload
      // This prevents disconnecting WebSocket connections
      const router = (window as any).__router;
      if (router && typeof router.navigate === "function") {
        logger.log("Using SPA navigation to dashboard");
        router.navigate("/dashboard");
      } else {
        logger.warn("Router not found, falling back to full page reload");
        window.location.href = "/dashboard";
      }
      return;
    }

    // Handle errors
    if (data.error) {
      throw new Error(data.error);
    }

    // Fallback error
    throw new Error("Login failed. Please try again.");
  } finally {
    isLoggingIn = false;
    // Clear the flag after 3 seconds
    setTimeout(() => {
      setInitialAuthCheck(false);
      localStorage.removeItem("justLoggedIn");
    }, 3000);
  }
}

// ==================== User Update APIs ====================

export async function updateUserImage(
  userId: number,
  file: File
): Promise<{ message: string; image_url: string }> {
  const token = localStorage.getItem("token");
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/users/${userId}/update-image`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Failed to update image" }));
    throw new Error(error.message || "Failed to update image");
  }

  // Clear cache for this user
  apiCache.delete(getCacheKey(`/users/${userId}`));
  return response.json();
}

export async function updateUserBio(
  userId: number,
  bio: string
): Promise<{ message: string; bio: string }> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}/users/${userId}/update-bio`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ bio }),
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Failed to update bio" }));
    throw new Error(error.message || "Failed to update bio");
  }

  apiCache.delete(getCacheKey(`/users/${userId}`));
  return response.json();
}

export async function updateUserPassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<{ message: string }> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}/users/${userId}/update-password`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Failed to update password" }));
    throw new Error(error.message || "Failed to update password");
  }

  return response.json();
}

export async function updateUsername(
  userId: number,
  username: string,
  password: string
): Promise<{ message: string; username: string }> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}/users/${userId}/update-username`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ newUsername: username, password }),
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Failed to update username" }));
    throw new Error(error.message || "Failed to update username");
  }

  apiCache.delete(getCacheKey(`/users/${userId}`));
  return response.json();
}

export async function updateEmail(
  userId: number,
  email: string,
  password: string
): Promise<{ message: string; email: string }> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}/users/${userId}/update-email`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ newEmail: email, password }),
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Failed to update email" }));
    throw new Error(error.message || "Failed to update email");
  }

  apiCache.delete(getCacheKey(`/users/${userId}`));
  return response.json();
}

// ==================== Friends/Follow APIs ====================

export interface Follower {
  id: number;
  username: string;
}

export async function followUser(
  userId: number,
  followedId: number
): Promise<{ code: string; message: string }> {
  const response = await fetch(`${API_URL}/users/${userId}/follow`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ followed_id: followedId }),
  });

  // Clear all related caches
  apiCache.delete(getCacheKey(`/users/me/followers`));
  apiCache.delete(getCacheKey(`/users/me/following`));
  apiCache.delete(getCacheKey(`/users/${followedId}/is-following`));

  const result = await handleResponse<{ code: string; message: string }>(
    response
  );

  // Dispatch global event for all components to update
  window.dispatchEvent(
    new CustomEvent("followStateChanged", {
      detail: { userId: followedId, isFollowing: true },
    })
  );

  return result;
}

export async function unfollowUser(
  userId: number,
  followedId: number
): Promise<{ code: string; message: string }> {
  const response = await fetch(`${API_URL}/users/${userId}/unfollow`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ followed_id: followedId }),
  });

  // Clear all related caches
  apiCache.delete(getCacheKey(`/users/me/followers`));
  apiCache.delete(getCacheKey(`/users/me/following`));
  apiCache.delete(getCacheKey(`/users/${followedId}/is-following`));

  const result = await handleResponse<{ code: string; message: string }>(
    response
  );

  // Dispatch global event for all components to update
  window.dispatchEvent(
    new CustomEvent("followStateChanged", {
      detail: { userId: followedId, isFollowing: false },
    })
  );

  return result;
}

// Invalidate all follow-related caches (followers, following, is-following)
export function invalidateFollowCache(): void {
  // Delete all cache entries related to followers/following
  for (const key of apiCache.keys()) {
    if (
      key.includes("followers") ||
      key.includes("following") ||
      key.includes("is-following")
    ) {
      apiCache.delete(key);
    }
  }
  logger.log("Follow cache invalidated");
}

export async function getFollowers(): Promise<Follower[]> {
  // Backend always returns authenticated user's followers (ignores userId param)
  // So we use a single cache key for all requests
  const cacheKey = getCacheKey(`/users/me/followers`);
  const cached = getCachedData<Follower[]>(cacheKey);
  if (cached) return cached;

  // Prevent duplicate requests
  const pendingKey = `followers_current_user`;
  const pendingRequest = pendingRequests.get(pendingKey);
  if (pendingRequest) {
    return pendingRequest;
  }

  const endpoint = `/users/me/followers`;
  if (!canMakeRequest(endpoint)) {
    // Return cached data even if expired, or empty array
    const expiredCache = apiCache.get(cacheKey);
    if (expiredCache) return expiredCache.data;
    return []; // Return empty array instead of throwing
  }

  const requestPromise = (async () => {
    try {
      const userId = localStorage.getItem("userId");
      const response = await fetch(`${API_URL}/users/${userId}/followers`, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      const data = await handleResponse<Follower[]>(response);
      setCachedData(cacheKey, data);
      return data;
    } finally {
      pendingRequests.delete(pendingKey);
    }
  })();

  pendingRequests.set(pendingKey, requestPromise);
  return requestPromise;
}

export async function getUserFollowers(userId: number): Promise<Follower[]> {
  const cacheKey = getCacheKey(`/users/${userId}/followers`);
  const cached = getCachedData<Follower[]>(cacheKey);
  if (cached) return cached;

  // Prevent duplicate requests
  const pendingKey = `followers_user_${userId}`;
  const pendingRequest = pendingRequests.get(pendingKey);
  if (pendingRequest) {
    return pendingRequest;
  }

  const endpoint = `/users/${userId}/followers`;
  if (!canMakeRequest(endpoint)) {
    // Return cached data even if expired, or empty array
    const expiredCache = apiCache.get(cacheKey);
    if (expiredCache) return expiredCache.data;
    return []; // Return empty array instead of throwing
  }

  const followersPromise = (async () => {
    try {
      const response = await fetch(`${API_URL}/users/${userId}/followers`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      // Handle 429 gracefully - return stale cache or empty array
      if (response.status === 429) {
        logger.warn("Rate limited when fetching followers");
        const expiredCache = apiCache.get(cacheKey);
        if (expiredCache) return expiredCache.data;
        return [];
      }

      const followers = await handleResponse<Follower[]>(response);
      setCachedData(cacheKey, followers);
      return followers;
    } catch (error) {
      // On any error, try to return stale cache
      const expiredCache = apiCache.get(cacheKey);
      if (expiredCache) return expiredCache.data;
      return [];
    } finally {
      pendingRequests.delete(pendingKey);
    }
  })();

  pendingRequests.set(pendingKey, followersPromise);
  return followersPromise;
}

export async function getFollowing(): Promise<Follower[]> {
  const cacheKey = getCacheKey(`/users/me/following`);
  const cached = getCachedData<Follower[]>(cacheKey);
  if (cached) return cached;

  const pendingKey = `following_current_user`;
  const pendingRequest = pendingRequests.get(pendingKey);
  if (pendingRequest) {
    return pendingRequest;
  }

  const endpoint = `/users/me/following`;
  if (!canMakeRequest(endpoint)) {
    const expiredCache = apiCache.get(cacheKey);
    if (expiredCache) return expiredCache.data;
    return [];
  }

  const requestPromise = (async () => {
    try {
      const userId = localStorage.getItem("userId");
      const response = await fetch(`${API_URL}/users/${userId}/following`, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      const data = await handleResponse<Follower[]>(response);
      setCachedData(cacheKey, data);
      return data;
    } finally {
      pendingRequests.delete(pendingKey);
    }
  })();

  pendingRequests.set(pendingKey, requestPromise);
  return requestPromise;
}

export async function getUserFollowing(userId: number): Promise<Follower[]> {
  const cacheKey = getCacheKey(`/users/${userId}/following`);
  const cached = getCachedData<Follower[]>(cacheKey);
  if (cached) return cached;

  const pendingKey = `following_user_${userId}`;
  const pendingRequest = pendingRequests.get(pendingKey);
  if (pendingRequest) {
    return pendingRequest;
  }

  const endpoint = `/users/${userId}/following`;
  if (!canMakeRequest(endpoint)) {
    const expiredCache = apiCache.get(cacheKey);
    if (expiredCache) return expiredCache.data;
    return [];
  }

  const followingPromise = (async () => {
    try {
      const response = await fetch(`${API_URL}/users/${userId}/following`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      if (response.status === 429) {
        logger.warn("Rate limited when fetching following");
        const expiredCache = apiCache.get(cacheKey);
        if (expiredCache) return expiredCache.data;
        return [];
      }

      const following = await handleResponse<Follower[]>(response);
      setCachedData(cacheKey, following);
      return following;
    } catch (error) {
      const expiredCache = apiCache.get(cacheKey);
      if (expiredCache) return expiredCache.data;
      return [];
    } finally {
      pendingRequests.delete(pendingKey);
    }
  })();

  pendingRequests.set(pendingKey, followingPromise);
  return followingPromise;
}

export async function searchUsers(username: string): Promise<Follower[]> {
  const response = await fetch(
    `${API_URL}/users/search?username=${encodeURIComponent(username)}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  return handleResponse<Follower[]>(response);
}

export async function isFollowing(userId: number): Promise<boolean> {
  const response = await fetch(`${API_URL}/users/${userId}/is-following`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  const result = await handleResponse<{ isFollowing: boolean }>(response);
  return result.isFollowing;
}

export async function isBlocked(userId: number): Promise<boolean> {
  const response = await fetch(`${API_URL}/users/${userId}/isblocked`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  const result = await handleResponse<{ isBlocked: boolean }>(response);
  return result.isBlocked;
}

export async function getBlockStatus(
  userId: number
): Promise<{ iBlockedThem: boolean; theyBlockedMe: boolean }> {
  const response = await fetch(`${API_URL}/users/${userId}/blockstatus`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse<{ iBlockedThem: boolean; theyBlockedMe: boolean }>(
    response
  );
}

export async function blockUser(
  userId: number,
  blockedId: number
): Promise<{ code: string; message: string }> {
  const response = await fetch(`${API_URL}/users/${userId}/block`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ blocked_id: blockedId }),
  });
  return handleResponse<{ code: string; message: string }>(response);
}

export async function unblockUser(
  userId: number,
  blockedId: number
): Promise<{ code: string; message: string }> {
  const response = await fetch(`${API_URL}/users/${userId}/unblock`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ blocked_id: blockedId }),
  });
  return handleResponse<{ code: string; message: string }>(response);
}

// Export cache clearing function for manual cache invalidation
export function clearApiCache(): void {
  apiCache.clear();
  requestQueue.clear();
  pendingRequests.clear();

  // Clear image cache and revoke all blob URLs
  imageCache.forEach((entry) => {
    URL.revokeObjectURL(entry.data);
  });
  imageCache.clear();
}

// Clear image cache for a specific user (useful after avatar update)
export function clearUserImageCache(userId: number): void {
  const key = `image_${userId}`;
  const entry = imageCache.get(key);
  if (entry) {
    URL.revokeObjectURL(entry.data);
    imageCache.delete(key);
  }
}

// ==================== Pong Match API ====================
export interface PongMatch {
  id: number;
  player1_id: number;
  player2_id: number;
  player1_score: number;
  player2_score: number;
  winner_id: number | null;
  created_at: string;
}

export async function createPongMatch(
  player1Id: number,
  player2Id: number
): Promise<PongMatch> {
  const response = await fetch(`${API_URL}/pong_matches/create`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ player1Id: player1Id, player2Id: player2Id }),
  });
  const result = await handleResponse<{ match: PongMatch }>(response);
  return result.match;
}

export async function updatePongMatchScore(
  matchId: number,
  player1Score: number,
  player2Score: number
): Promise<PongMatch> {
  const response = await fetch(
    `${API_URL}/pong_matches/${matchId}/update-score`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ player1Score, player2Score }),
    }
  );
  const result = await handleResponse<{ match: PongMatch }>(response);

  // Clear user cache to refresh leaderboard data
  apiCache.delete("all_users");

  return result.match;
}

export async function getUserPongMatches(userId: number): Promise<PongMatch[]> {
  const response = await fetch(`${API_URL}/users/${userId}/pong_matches`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  const result = await handleResponse<{ pong_matches: PongMatch[] }>(response);
  return result.pong_matches;
}

// ==================== Top Players / Leaderboard API ====================
export interface TopPlayer {
  id: number;
  username: string;
  email: string;
  bio?: string;
  pong_matches_played: number;
  pong_matches_won: number;
  scores_count: number;
  image_url?: string;
}

export async function getTopPlayers(limit: number = 10): Promise<TopPlayer[]> {
  const cacheKey = getCacheKey(`/users/top-players`, { limit });
  const cached = getCachedData<TopPlayer[]>(cacheKey);
  if (cached) return cached;

  const response = await fetch(`${API_URL}/users/top-players?limit=${limit}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  const result = await handleResponse<{ players: TopPlayer[] }>(response);
  setCachedData(cacheKey, result.players);
  return result.players;
}
