import { API_URL } from "@/config";
import type { Notification } from "./notificationService";

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem("token");
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    (headers as any)["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export async function getNotifications(
  unreadOnly: boolean = false
): Promise<Notification[]> {
  const response = await fetch(
    `${API_URL}/notifications?unreadOnly=${unreadOnly}`,
    {
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch notifications");
  }

  const data = await response.json();
  return data.notifications;
}

export async function getUnreadCount(): Promise<number> {
  const response = await fetch(`${API_URL}/notifications/unread-count`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch unread count");
  }

  const data = await response.json();
  return data.count;
}

export async function markNotificationAsRead(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/notifications/${id}/read`, {
    method: "PUT",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to mark notification as read");
  }
}

export async function markAllNotificationsAsRead(): Promise<void> {
  const response = await fetch(`${API_URL}/notifications/read-all`, {
    method: "PUT",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to mark all notifications as read");
  }
}

export async function deleteNotification(id: number): Promise<void> {
  const token = localStorage.getItem("token");
  const headers: HeadersInit = {};
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}/notifications/${id}`, {
    method: "DELETE",
    headers: headers,
  });

  if (!response.ok) {
    throw new Error("Failed to delete notification");
  }
}
