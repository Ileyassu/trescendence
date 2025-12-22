# Backend Fixes & Missing Endpoints

## Critical Issues to Fix

### 1. **Token Refresh System** (High Priority)

**Problem:** Tokens expire after 24 hours and users are logged out, causing poor UX.

**Solution:** Implement refresh token system:

- Add `/auth/refresh` endpoint that accepts a refresh token and returns a new access token
- Access tokens should be short-lived (15-30 minutes)
- Refresh tokens should be long-lived (7-30 days)
- Store refresh tokens securely (httpOnly cookies or secure storage)

**Example Response:**

```json
{
  "access_token": "new_jwt_token",
  "expires_in": 1800
}
```

---

### 2. **Fix `/users/:id/followers` Endpoint** (Medium Priority)

**Problem:** The endpoint ignores the `:id` parameter and always returns the authenticated user's followers.

**Current Backend Code:**

```javascript
function getFollowers(request, reply) {
  const followed_id = request.user.id; // ← WRONG: Should use request.params.id
  const followers = UserService.getFollowers(followed_id);
  return reply.send(followers);2
}
```

**Fix:**

```javascript
function getFollowers(request, reply) {
  const followed_id = request.params.id; // Use the URL parameter
  const followers = UserService.getFollowers(followed_id);
  return reply.send(followers);
}
```

**Why:** Frontend needs to check other users' followers, not just the authenticated user's.

---

## Missing Endpoints

### 3. **GET `/users/:id/following`** (High Priority)

**Purpose:** Get the list of users that a specific user is following.

**Database Query:**

```sql
SELECT u.id, u.username
FROM users u
JOIN followers f ON u.id = f.followed_id
WHERE f.follower_id = ?
```

**Response (200):**

```json
[
  {
    "id": 5,
    "username": "user5"
  },
  {
    "id": 7,
    "username": "user7"
  }
]
```

**Why:** Need to:

- Show "Following" count on profile page
- Check if user is already following someone before showing "Add Friend" button
- Prevent duplicate follow attempts

---

### 4. **Fix Follow/Unfollow Error Handling** (Low Priority)

**Problem:** When trying to follow someone already followed, backend returns 500 Internal Server Error instead of proper error code.

**Current Behavior:**

```
POST /users/8/follow
Response: 500 Internal Server Error
Error: UNIQUE constraint failed: followers.follower_id, followers.followed_id
```

**Expected Behavior:**

```
POST /users/8/follow
Response: 409 Conflict
{
  "code": "ALREADY_FOLLOWING",
  "message": "You are already following this user"
}
```

**Fix:** Catch UNIQUE constraint errors and return 409 status code.

---

## Summary

**Must Have:**

1. ✅ Token refresh endpoint (`/auth/refresh`)
2. ✅ Get following endpoint (`/users/:id/following`)

**Should Fix:** 3. ✅ Fix `/users/:id/followers` to use URL parameter 4. ✅ Return 409 instead of 500 for duplicate follows

**Impact:** These changes will fix session management issues, enable proper follow/following tracking, and prevent duplicate follow errors.
