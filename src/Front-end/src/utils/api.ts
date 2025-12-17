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
 * Get all users
 */
export async function getAllUsers(): Promise<User[]> {
  const response = await fetch(`${API_URL}/users`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse<User[]>(response);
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
    console.log(JSON.parse(cached));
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

export async function loginCallback(
  username: string,
  password: string,
  path: string
) {
  try {
    clearCachedUser();
    const response = await fetch(`https://localhost:3000/auth/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();
    console.log(data.id);

    if (data.two_factor_required) {
      alert("2FA verification required");
      // TODO: Redirect to 2FA page with userId
      localStorage.setItem("tempUserId", data.id);
      window.location.href = "/verify-2fa";
    } else if (data.token) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("userId", data.id);
      const user = await getCurrentUser();
      if (user) cacheUser(user);
      // alert("Login successful!");
      window.location.href = "/dashboard";
    } else {
      alert("Error: " + data.error);
    }
  } catch (error) {
    console.error("Login failed:", error);
    alert("Failed to connect to server");
  }
}

// ==================== User Update APIs ====================

/**
 * Update user profile image
 */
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

  return response.json();
}

/**
 * Update user bio
 */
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

  return response.json();
}

/**
 * Update user password
 */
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

/**
 * Update username
 */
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

  return response.json();
}

/**
 * Update email
 */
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

  return response.json();
}

// ==================== Friends/Follow APIs ====================

export interface Follower {
  id: number;
  username: string;
}

/**
 * Follow a user (add friend)
 */
export async function followUser(
  userId: number,
  followedId: number
): Promise<{ code: string; message: string }> {
  const response = await fetch(`${API_URL}/users/${userId}/follow`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ followed_id: followedId }),
  });
  return handleResponse<{ code: string; message: string }>(response);
}

/**
 * Unfollow a user (remove friend)
 */
export async function unfollowUser(
  userId: number,
  followedId: number
): Promise<{ code: string; message: string }> {
  const response = await fetch(`${API_URL}/users/${userId}/unfollow`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ followed_id: followedId }),
  });
  return handleResponse<{ code: string; message: string }>(response);
}

/**
 * Get user's followers (friends list)
 */
export async function getFollowers(userId: number): Promise<Follower[]> {
  const response = await fetch(`${API_URL}/users/${userId}/followers`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse<Follower[]>(response);
}

/**
 * Search users by username
 */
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
