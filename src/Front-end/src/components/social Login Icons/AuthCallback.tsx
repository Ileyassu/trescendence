export function OAuthCallback() {
  // Get token from URL fragment (not query params - fragments aren't sent to server)
  const fragment = window.location.hash.substring(1);
  const params = new URLSearchParams(fragment);
  const token = params.get("token");
  const userId = params.get("userId");

  if (token && userId) {
    // Save token to localStorage
    localStorage.setItem("token", token);
    localStorage.setItem("userId", userId);

    // Clear any temporary 2FA data from previous attempts
    localStorage.removeItem("tempUserId");

    // Redirect to dashboard
    window.location.href = "/dashboard";
  } else {
    // No token found, redirect to login
    window.location.href = "/login";
  }

  return (<div>Authenticating...</div>) as HTMLElement;
}
