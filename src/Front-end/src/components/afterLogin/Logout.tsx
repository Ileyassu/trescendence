import { clearCachedUser } from "@/utils/api";

export function logout (): void {
  clearCachedUser();
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  window.location.href = "/login";
}