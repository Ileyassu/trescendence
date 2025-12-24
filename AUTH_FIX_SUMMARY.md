# Authentication Infinite Redirect Loop - FIX

## Problem

After running `docker-compose down -v` and `docker-compose up`, the app entered an infinite redirect loop between `/login` and `/dashboard`.

### Root Cause

1. **Database wiped** but **localStorage persists** in browser
2. Old JWT tokens and cached user data remained in localStorage
3. Frontend checked if user exists in localStorage (synchronous) but didn't validate with backend
4. LoginPage checked `getCachedUser()` → found cached user → redirected to Dashboard
5. Dashboard checked `checkAuth()` → token invalid → redirected to Login
6. **Infinite loop** 🔁

---

## Solution

### 1. **Made Authentication Async**

Changed from synchronous localStorage checks to async token validation with backend.

#### Before:

```typescript
export function checkAuth(): boolean {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/login";
    return false;
  }
  return true; // ❌ Never validates with backend!
}
```

#### After:

```typescript
export async function checkAuth(): Promise<boolean> {
  const token = localStorage.getItem("token");
  if (!token) {
    clearAuth();
    return false;
  }

  // ✅ Validate token with backend
  try {
    const response = await fetch(`${API_URL}/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      clearAuth(); // Token invalid - clear everything
      return false;
    }

    return true;
  } catch (error) {
    clearAuth();
    return false;
  }
}
```

### 2. **Clear All Auth Data on Failure**

Added `clearAuth()` function to remove all traces of invalid sessions:

```typescript
function clearAuth(): void {
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  localStorage.removeItem("cachedUser");
  localStorage.removeItem("user");
}
```

### 3. **Prevent Redirect Loops**

Added pathname checks to prevent redirecting if already on target page:

```typescript
export async function requireAuth(): Promise<boolean> {
  const isAuthenticated = await checkAuth();

  if (!isAuthenticated) {
    // ✅ Prevent redirect loop
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    return false;
  }

  return true;
}
```

### 4. **Updated All Protected Pages**

Changed synchronous auth checks to async:

#### LoginPage.tsx

```typescript
// Before
const currentUser = getCachedUser();
if (currentUser) {
  window.location.href = "/dashboard";
}

// After
(async () => {
  const token = localStorage.getItem("token");
  if (token) {
    const { checkAuth } = await import("@/checkAuth");
    const isAuthenticated = await checkAuth();
    if (isAuthenticated) {
      window.location.href = "/dashboard";
    }
  }
})();
```

#### Dashboard.tsx

```typescript
// Before
requireAuth(); // Synchronous, doesn't validate

// After
const loadUserData = async () => {
  const { requireAuth } = await import("@/requiredAuth");
  const isAuthenticated = await requireAuth(); // ✅ Validates with backend
  if (!isAuthenticated) return;

  // Continue loading user data...
};
```

---

## Files Modified

1. ✅ **src/Front-end/src/checkAuth.ts** - Async token validation
2. ✅ **src/Front-end/src/requiredAuth.ts** - Async auth check with loop prevention
3. ✅ **src/Front-end/src/pages/LoginPage.tsx** - Async auth check before redirect
4. ✅ **src/Front-end/src/pages/Dashboard.tsx** - Async auth in loadUserData
5. ✅ **src/Front-end/src/pages/SignupPage.tsx** - Async auth check
6. ✅ **src/Front-end/src/pages/PongGame.tsx** - Async auth check

---

## Testing

### 1. **Clear Browser & Database**

```bash
# Backend
cd src
docker-compose down -v
docker-compose up --build

# Browser
# Open DevTools → Application → Local Storage → Clear All
```

### 2. **Test Login Flow**

1. Go to `/login`
2. Login with credentials
3. Should redirect to `/dashboard` ✅
4. No infinite loop ✅

### 3. **Test Invalid Token**

1. Login successfully
2. Run `docker-compose down -v && docker-compose up` (wipes DB)
3. Refresh browser
4. Should redirect to `/login` ✅
5. localStorage cleared ✅
6. No infinite loop ✅

### 4. **Test Already Logged In**

1. Login successfully
2. Manually navigate to `/login`
3. Should redirect to `/dashboard` ✅

---

## Why This Works

| Scenario                       | Before (Broken)                        | After (Fixed)                                               |
| ------------------------------ | -------------------------------------- | ----------------------------------------------------------- |
| **Fresh DB, old localStorage** | Loop forever                           | Validates token → fails → clears localStorage → login works |
| **Valid token**                | Checks localStorage only               | Validates with backend → success                            |
| **Expired token**              | Uses it anyway → backend rejects later | Validates → fails → clears → prompts login                  |
| **No token**                   | Redirects correctly                    | Redirects correctly                                         |

---

## Key Takeaways

1. **Never trust localStorage alone** - Always validate with backend
2. **Make auth checks async** - Token validation requires network calls
3. **Clear all auth data** - Don't leave partial state
4. **Prevent redirect loops** - Check pathname before redirecting
5. **Handle errors gracefully** - Network failures should clear auth

---

## Future Improvements

### 1. **Token Refresh**

Instead of forcing re-login, implement refresh tokens:

```typescript
if (response.status === 401) {
  const refreshed = await refreshToken();
  if (refreshed) return checkAuth(); // Retry with new token
  clearAuth();
}
```

### 2. **Add `/auth/verify` Endpoint**

Current solution uses `/users/:id` which works but is not semantic:

```javascript
// In UserController.js
async function verifyToken(request, reply) {
  // Token already verified by fastify.authenticate
  return reply.code(200).send({ valid: true });
}

// In UserRoutes.js
fastify.get(
  "/auth/verify",
  { preHandler: [fastify.authenticate] },
  controller.verifyToken
);
```

### 3. **Cache Validation Results**

Avoid validating on every page load:

```typescript
const lastValidation = sessionStorage.getItem("lastTokenValidation");
const now = Date.now();

if (lastValidation && now - parseInt(lastValidation) < 60000) {
  return true; // Validated within last minute
}

// Validate with backend...
sessionStorage.setItem("lastTokenValidation", now.toString());
```

---

## Summary

The infinite redirect loop is now **fixed** by:

- ✅ Validating tokens with backend (not just checking localStorage)
- ✅ Clearing all auth data when token is invalid
- ✅ Preventing redirect loops with pathname checks
- ✅ Making all auth checks async

The app now handles database resets gracefully and prompts for re-login when tokens are invalid.
