import { API_URL } from "@/config";
import { logger } from "@/utils/logger";
import { User } from "./api";

/**
 * Get all users (for selecting chat partners)
 */
export async function getAllUsers(): Promise<User[]> {
  try {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_URL}/users`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get users (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    logger.error("Failed to get users:", error);
    return [];
  }
}

/**
 * Get user by ID
 */
export async function getUserById(userId: number): Promise<User | null> {
  try {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_URL}/users/${userId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get user (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    logger.error("Failed to get user:", error);
    return null;
  }
}
