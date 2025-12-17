export function OAuthCallback() {
  // Get token from URL query parameters
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get("token");

  if (token) {
    // Save token to localStorage
    localStorage.setItem("token", token);

    // Decode JWT to extract userId
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (payload.id) {
        localStorage.setItem("userId", payload.id.toString());
      }
    } catch (error) {
      console.error("Failed to decode token:", error);
    }

    // Also check if userId is provided in URL
    const userId = urlParams.get("userId");
    if (userId) {
      localStorage.setItem("userId", userId);
    }

    // Redirect to dashboard
    window.location.href = "/dashboard";
  } else {
    // No token found, redirect to login
    console.error("No token found in URL");
    window.location.href = "/login";
  }

  return (<div>Authenticating...</div>) as HTMLElement;
}
