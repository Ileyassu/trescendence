export function OAuthCallback() {
  // Get token from URL query parameters
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token') || urlParams.get('code'); // Try both
  
  if (token) {
    // Save token to localStorage
    localStorage.setItem('token', token);
    
    // Also save userId if provided
    const userId = urlParams.get('userId');
    if (userId) {
      localStorage.setItem('userId', userId);
    }
    
    // Redirect to dashboard
    window.location.href = '/dashboard';
  } else {
    // No token found, redirect to login
    console.error('No token found in URL');
    window.location.href = '/login';
  }

  return <div>Authenticating...</div> as HTMLElement;
}