export function OAuthCallback() {
  
  const fragment = window.location.hash.substring(1);
  const params = new URLSearchParams(fragment);
  const token = params.get("token");
  const userId = params.get("userId");

  if (token && userId) {
    
    localStorage.setItem("token", token);
    localStorage.setItem("userId", userId);

    
    localStorage.removeItem("tempUserId");

    
    window.location.href = "/dashboard";
  } else {
    
    window.location.href = "/login";
  }

  return (<div>Authenticating...</div>) as HTMLElement;
}
