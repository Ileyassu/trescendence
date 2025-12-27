# Backend API Documentation for Frontend Developers

## Base URL
- **Development:** `https://localhost:3000`
- **Protocol:** HTTPS only
- **WebSocket:** `wss://localhost:3000`

## Authentication

### JWT Token
Most endpoints require authentication. Include the JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

### Token Expiry
- Tokens expire after **24 hours**
- Refresh by logging in again

---

## 📌 User Management APIs

### 1. Register New User
**POST** `/auth/register`
- **Auth Required:** No
- **Rate Limit:** 5 requests/minute
- **Request Body:**
```json
{
  "username": "string (3-20 chars, alphanumeric only)",
  "email": "string (valid email format)",
  "password": "string (min 8 chars)"
}
```
- **Response (201):**
```json
{
  "success": true
}
```
- **Errors:**
  - 400: Validation error (invalid username/email/password format)
  - 409: Username already exists

---

### 2. Login User
**POST** `/auth/login`
- **Auth Required:** No
- **Rate Limit:** 5 requests/minute
- **Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```
- **Response (200) - Without 2FA:**
```json
{
  "token": "jwt_token_string",
  "success": true,
  "id": 1
}
```
- **Response (200) - With 2FA Enabled:**
```json
{
  "id": 1,
  "success": true,
  "two_factor_required": true
}
```
- **Errors:**
  - 401: Invalid username or password

---

### 3. OAuth Login (Google / 42 Intra / GitHub)
**GET** `/login/auth/google/callback`
**GET** `/login/auth/42/callback`
**GET** `/login/auth/github/callback`
- **Auth Required:** No
- **Rate Limit:** 10 requests/minute
- **Flow:** User is redirected to OAuth provider, then back to callback URL
- **Response (200):**
```json
{
  "token": "jwt_token_string",
  "success": true,
  "id": 1
}
```

---

### 4. Get All Users
**GET** `/users`
- **Auth Required:** Yes
- **Response (200):**
```json
[
  {
    "id": 1,
    "username": "user1",
    "email": "user1@example.com",
    "pong_matches_played": 10,
    "pong_matches_won": 5,
    "scores_count": 50,
    "image_url": "/uploads/user_1_123456.jpg"
  }
]
```

---

### 5. Search Users by Username
**GET** `/users/search?username=<search_term>`
- **Auth Required:** Yes
- **Query Params:**
  - `username` (string): Partial username to search
- **Response (200):**
```json
[
  {
    "id": 1,
    "username": "user123"
  }
]
```

---

### 6. Get User by ID
**GET** `/users/:id`
- **Auth Required:** Yes
- **Response (200):**
```json
{
  "id": 1,
  "username": "user1",
  "email": "user1@example.com",
  "pong_matches_played": 10,
  "pong_matches_won": 5,
  "scores_count": 50,
  "two_factor_enabled": false,
  "two_factor_secret": null
}
```
- **Errors:**
  - 404: User not found

---

### 7. Delete User
**DELETE** `/users/:id`
- **Auth Required:** Yes
- **Request Body:**
```json
{
  "password": "string"
}
```
- **Response (204):** No content
- **Errors:**
  - 401: Invalid password
  - 404: User not found

---

### 8. Update User Password
**PUT** `/users/:id/update-password`
- **Auth Required:** Yes (must be your own account)
- **Rate Limit:** 3 requests/5 minutes
- **Request Body:**
```json
{
  "current_password": "string",
  "new_password": "string (min 8 chars)"
}
```
- **Response (200):**
```json
{
  "message": "Password updated successfully"
}
```
- **Errors:**
  - 401: Invalid current password
  - 400: New password does not meet requirements
  - 403: Can only update your own password
  - 404: User not found

---

### 9. Update User Email
**PUT** `/users/:id/update-email`
- **Auth Required:** Yes (must be your own account)
- **Rate Limit:** 5 requests/minute
- **Request Body:**
```json
{
  "email": "string (valid email format)",
  "password": "string"
}
```
- **Response (200):**
```json
{
  "message": "Email updated successfully",
  "email": "newemail@example.com"
}
```
- **Errors:**
  - 400: Invalid email format
  - 401: Invalid password
  - 403: Can only update your own email
  - 404: User not found
  - 409: Email already in use

---

### 10. Update Username
**PUT** `/users/:id/update-username`
- **Auth Required:** Yes (must be your own account)
- **Rate Limit:** 5 requests/minute
- **Request Body:**
```json
{
  "username": "string (3-20 chars, alphanumeric only)",
  "password": "string"
}
```
- **Response (200):**
```json
{
  "message": "Username updated successfully",
  "username": "newusername"
}
```
- **Errors:**
  - 400: Invalid username format
  - 401: Invalid password
  - 403: Can only update your own username
  - 404: User not found
  - 409: Username already exists

---

### 11. Update User Bio
**PUT** `/users/:id/update-bio`
- **Auth Required:** Yes (must be your own account)
- **Rate Limit:** 10 requests/minute
- **Request Body:**
```json
{
  "bio": "string (max 500 chars)"
}
```
- **Response (200):**
```json
{
  "message": "Bio updated successfully",
  "bio": "This is my new bio"
}
```
- **Errors:**
  - 400: Bio exceeds character limit
  - 403: Can only update your own bio
  - 404: User not found

---

### 12. Update User Social Links
**PUT** `/users/:id/update-social-links`
- **Auth Required:** Yes (must be your own account)
- **Rate Limit:** 5 requests/minute
- **Request Body:**
```json
{
  "github": "string (optional)",
  "linkedin": "string (optional)",
  "instagram": "string (optional)"
}

- **Response (200):**

```json
{
  "message": "Social links updated successfully",
  "github": "github_link",
  "linkedin": "linkedin_link",
  "instagram": "instagram_link"
}
```
- **Errors:**
  - 400: At least one social link is required
  - 403: Can only update your own social links
  - 404: User not found
---


### 13. Update User Image
**PUT** `/users/:id/update-image`
- **Auth Required:** Yes
- **Rate Limit:** 5 requests/minute
- **Content-Type:** `multipart/form-data`
- **Request Body:**
  - `file`: Image file (JPEG/PNG, max 5MB)
- **Response (200):**
```json
{
  "message": "Image updated successfully",
  "image_url": "/uploads/user_1_123456.jpg"
}
```
- **Errors:**
  - 400: Invalid file format or size
  - 404: User not found

---

### 14. Get User Image
**GET** `/users/:id/image`
- **Auth Required:** Yes
- **Response (200):** Image binary data (JPEG/PNG)
- **Errors:**
  - 404: User or image not found

---

### 15. Delete User Image
**DELETE** `/users/:id/image`
- **Auth Required:** Yes
- **Rate Limit:** 5 requests/minute
- **Response (204):**
```json
{
  "message": "Image deleted successfully",
  "image_url": "/uploads/default_profile.png"
}
```
- **Errors:**
  - 400: Cannot delete default image
  - 404: User not found

---

### 16. Follow User
**POST** `/users/:id/follow`
- **Auth Required:** Yes
- **Rate Limit:** 10 requests/minute
- **Request Body:**
```json
{
  "followed_id": 2
}
```
- **Response (200):**
```json
{
  "code": "NO_CONTENT",
  "message": "Followed successfully"
}
```
- **Errors:**
  - 400: Cannot follow yourself
  - 400: Invalid user ID

---

### 17. Unfollow User
**POST** `/users/:id/unfollow`
- **Auth Required:** Yes
- **Rate Limit:** 10 requests/minute
- **Request Body:**
```json
{
  "followed_id": 2
}
```
- **Response (200):**
```json
{
  "code": "NO_CONTENT",
  "message": "Unfollowed successfully"
}
```

---

### 18. Get Followers
**GET** `/users/:id/followers`
- **Auth Required:** Yes
- **Response (200):**
```json
[
  {
    "id": 2,
    "username": "follower1"
  },
  {
    "id": 3,
    "username": "follower2"
  }
  ......
]
```

---

### 19. Block User
**POST** `/users/:id/block`
- **Auth Required:** Yes
- **Rate Limit:** 10 requests/minute
- **Request Body:**
```json
{
  "blocked_id": 2
}
```
- **Response (200):**
```json
{
  "code": "NO_CONTENT",
  "message": "User blocked successfully"
}
```
- **Errors:**
  - 400: Invalid user ID

---

### 20. Unblock User
**POST** `/users/:id/unblock`
- **Auth Required:** Yes
- **Rate Limit:** 10 requests/minute
- **Request Body:**
```json
{
  "blocked_id": 2
}
```
- **Response (200):**
```json
{
  "code": "NO_CONTENT",
  "message": "User unblocked successfully"
}
```

---

### 21. Enable Two-Factor Authentication (2FA)
**POST** `/users/:id/2fa/enable`
- **Auth Required:** Yes (must be your own account)
- **Rate Limit:** 3 requests/5 minutes
- **Response (201):**
```json
{
  "code": "ACTIVATED",
  "message": "Two-factor authentication enabled",
  "qrcode": "data:image/png;base64,iVBORw0KG..."
}
```
- **Note:** Scan the QR code with an authenticator app (Google Authenticator, Authy, etc.)
- **Errors:**
  - 400: 2FA already enabled
  - 403: Can only enable 2FA for your own account
  - 404: User not found

---

### 22. Disable Two-Factor Authentication (2FA)
**POST** `/users/:id/2fa/disable`
- **Auth Required:** Yes (must be your own account)
- **Rate Limit:** 3 requests/5 minutes
- **Request Body:**
```json
{
  "password": "string"
}
```
- **Response (200):**
```json
{
  "message": "2FA disabled successfully"
}
```
- **Errors:**
  - 401: Invalid password
  - 403: Can only disable 2FA for your own account
  - 404: User not found

---

### 23. Verify 2FA Token
**POST** `/users/:id/2fa/verify`
- **Auth Required:** No (called after login when 2FA is enabled)
- **Rate Limit:** 5 requests/minute
- **Request Body:**
```json
{
  "token": "123456"
}
```
- **Response (200):**
```json
{
  "code": "VERIFIED",
  "message": "Token is valid",
  "token": "jwt_token_string",
  "success": true
}
```
- **Errors:**
  - 401: Invalid 2FA token
  - 400: 2FA not enabled for this account
  - 404: User not found

---

## 🎮 Pong Match APIs

### 1. Create Match
**POST** `/pong_matches/create`
- **Auth Required:** Yes
- **Rate Limit:** 20 requests/minute
- **Request Body:**
```json
{
  "player1Id": 1,
  "player2Id": 2
}
```
- **Response (201):**
```json
{
  "match": {
    "id": 1,
    "player1_id": 1,
    "player2_id": 2,
    "player1_score": 0,
    "player2_score": 0,
    "winner_id": null,
    "time": "2025-11-23T12:00:00.000Z"
  }
}
```
- **Errors:**
  - 400: Cannot create match with yourself
  - 400: Invalid player IDs

---

### 2. Get Match by ID
**GET** `/pong_matches/:id`
- **Auth Required:** Yes
- **Response (200):**
```json
{
  "match": {
    "id": 1,
    "player1_id": 1,
    "player2_id": 2,
    "player1_score": 5,
    "player2_score": 3,
    "winner_id": 1,
    "time": "2025-11-23T12:00:00.000Z"
  }
}
```
- **Errors:**
  - 404: Match not found
  - 400: Invalid match ID

---

### 3. Update Match Score
**POST** `/pong_matches/:id/update-score`
- **Auth Required:** Yes
- **Rate Limit:** 30 requests/minute
- **Request Body:**
```json
{
  "player1Score": 5,
  "player2Score": 3
}
```
- **Response (200):**
```json
{
  "match": {
    "id": 1,
    "player1_id": 1,
    "player2_id": 2,
    "player1_score": 5,
    "player2_score": 3,
    "winner_id": 1,
    "time": "2025-11-23T12:00:00.000Z"
  }
}
```
- **Note:** Automatically updates user stats:
  - `pong_matches_played` incremented for both players
  - `pong_matches_won` incremented for winner
  - `scores_count` updated with total scores for each player
- **Errors:**
  - 404: Match not found
  - 400: Invalid score format (must be non-negative integers)

---

### 4. Delete Match
**DELETE** `/pong_matches/:id`
- **Auth Required:** Yes
- **Rate Limit:** 10 requests/minute
- **Response (204):** No content
- **Errors:**
  - 404: Match not found

---

### 5. Get All Pong Matches for User
**GET** `/users/:userId/pong_matches`
- **Auth Required:** Yes
- **Response (200):**
```json
{
  "pong_matches": [
    {
      "id": 1,
      "player1_id": 1,
      "player2_id": 2,
      "player1_score": 5,
      "player2_score": 3,
      "winner_id": 1,
      "time": "2025-11-23T12:00:00.000Z"
    },
    {
      "id": 2,
      "player1_id": 3,
      "player2_id": 1,
      "player1_score": 2,
      "player2_score": 6,
      "winner_id": 1,
      "time": "2025-11-23T13:00:00.000Z"
    }
  ]
}
```
- **Note:** Returns all pong_matches where user is either player1 or player2

---

## 💬 Chat APIs

### 1. Create Chat
**POST** `/chats/create`
- **Auth Required:** Yes
- **Rate Limit:** 10 requests/minute
- **Request Body:**
```json
{
  "user_1": 1,
  "user_2": 2
}
```
- **Response (201):**
```json
{
  "chat": 1
}
```
- **Note:** Returns the chat ID of the newly created chat
- **Errors:**
  - 400: Cannot create chat with yourself
  - 400: Invalid user IDs

---

### 2. Get Chat by ID
**GET** `/chats/:id`
- **Auth Required:** Yes
- **Response (200):**
```json
{
  "chat": {
    "id": 1,
    "user1_id": 1,
    "user2_id": 2
  }
}
```
- **Errors:**
  - 404: Chat not found
  - 400: Invalid chat ID

---

### 3. Get All Messages in Chat
**GET** `/chats/:id/messages`
- **Auth Required:** Yes
- **Response (200):**
```json
{
  "messages": [
    {
      "id": 1,
      "chat_id": 1,
      "sender_id": 1,
      "receiver_id": 2,
      "message_content": "Hello!",
      "time": "2025-11-23T12:00:00.000Z"
    },
    {
      "id": 2,
      "chat_id": 1,
      "sender_id": 2,
      "receiver_id": 1,
      "message_content": "Hi there!",
      "time": "2025-11-23T12:01:00.000Z"
    }
  ]
}
```
- **Note:** Messages are ordered by time (oldest first)

---

### 4. Get Single Message
**GET** `/chats/:id/messages/:messageId`
- **Auth Required:** Yes
- **Response (200):**
```json
{
  "message": {
    "id": 1,
    "chat_id": 1,
    "sender_id": 1,
    "receiver_id": 2,
    "message_content": "Hello!",
    "time": "2025-11-23T12:00:00.000Z"
  }
}
```

---

## 🔌 WebSocket - Real-time Chat

### WebSocket Connection
**WS** `/ws/chat`
- **Auth Required:** Yes
- **Protocol:** WebSocket (wss://)

### Connect Example (JavaScript)
```javascript
// Authentication is handled by the preHandler
const ws = new WebSocket('wss://localhost:3000/ws/chat');

ws.onopen = () => {
  console.log('Connected to chat');
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);

  if (data.error) {
    console.error('Error:', data.error);
  } else {
    // Display message
    displayMessage(data.chatId, data.senderId, data.content);
  }
};

ws.onerror = (error) => {
  console.error('WebSocket error:', error);
};

ws.onclose = () => {
  console.log('Disconnected - implement reconnect logic');
};
```

### Send Message
```javascript
ws.send(JSON.stringify({
  chatId: 1,
  messageText: "Hello from WebSocket!"
}));
```

### Receive Message Format
```json
{
  "chatId": 1,
  "senderId": 2,
  "content": "Hello back!"
}
```

### Error Messages
```json
{
  "error": "Chat not found"
}
```

### Message Validation
- Max 500 characters
- No HTML tags allowed
- Cannot be empty

---

## 🚨 Error Responses

All errors follow this format:
```json
{
  "success": false,
  "error": "Error message description"
}
```

### HTTP Status Codes
- **200** - Success
- **201** - Created
- **204** - No Content
- **400** - Bad Request
- **401** - Unauthorized
- **403** - Forbidden
- **404** - Not Found
- **409** - Conflict
- **429** - Too Many Requests
- **500** - Internal Server Error

---

## 🔒 Security Features

### Rate Limiting
- Auth endpoints: 5-10 requests/minute
- 2FA endpoints: 3 requests/5 minutes
- Standard endpoints: 10-60 requests/minute
- Match updates: 30 requests/minute

### Input Validation
- Username: 3-20 chars, alphanumeric
- Password: Min 8 chars
- Email: Valid format
- Messages: Max 500 chars, no HTML
- Files: JPEG/PNG only, max 5MB

---

## 📝 Frontend Developer Notes

1. **Always include JWT token** in Authorization header
2. **Handle 2FA flow** - check `two_factor_required` in login response
3. **WebSocket reconnection** - implement auto-reconnect logic
4. **File uploads** - use FormData
5. **Error handling** - check `success` field
6. **Rate limits** - implement client-side throttling
7. **Image paths** - prepend base URL to image_url values

---

**Last Updated:** December 14, 2025
**API Version:** 1.0
**Backend Framework:** Fastify + SQLite
