import { API_URL } from "@/config";

export interface User {
  id: number;
  username: string;
  email: string;
  image_url?: string;
  bio?: string;
  two_factor_enabled?: boolean;
  is_online?: boolean;
  created_at?: string;
  matches_played?: number;
  matches_won?: number;
  scores_count?: number;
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

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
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
  const response = await fetch(`${API_URL}/users/${userId}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse<User>(response);
}

/**
 * Get username of currently logged-in user
 */

export function getUserId(): number | null {
  const idStr = localStorage.getItem("userId");

  if (!idStr) {
    console.error("No userId found");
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
    console.error("Failed to get username:", error);
    return null;
  }
}

/**
 * Get full user object of currently logged-in user
 */
export async function getCurrentUser(): Promise<User | null> {
  const idStr = localStorage.getItem("userId");

  if (!idStr) {
    console.error("No userId found");
    return null;
  }

  const idInt: number | null = getUserId();

  if (!idInt) {
    console.error("Invalid userId");
    return null;
  }

  try {
    return await getUserById(idInt);
  } catch (error) {
    console.error("Failed to get current user:", error);
    return null;
  }
}

/**
 * Cache user data in localStorage
 */
export function cacheUser(user: User): void {
  localStorage.setItem("cachedUser", JSON.stringify(user));
}

/**
 * Get cached user data from localStorage
 */
export function getCachedUser(): User | null {
  const cached = localStorage.getItem("cachedUser");
  if (!cached) return null;

  try {
    return JSON.parse(cached) as User;
  } catch (error) {
    console.error("Failed to parse cached user:", error);
    return null;
  }
}

/**
 * Clear cached user data
 */
export function clearCachedUser(): void {
  localStorage.removeItem("cachedUser");
}
