# Notification System Documentation

## Overview

This document explains the complete notification system implementation for ft_transcendence, including how WebSocket real-time notifications are integrated with persistent database storage.

---

## Architecture

```
┌─────────────┐
│   Frontend  │
└──────┬──────┘
       │
       ├─────── REST API ────────┐
       │                         │
       └─────── WebSocket ───────┤
                                 │
                        ┌────────▼────────┐
                        │  NotificationController
                        │  (Controller Layer)
                        └────────┬────────┘
                                 │
                        ┌────────▼────────┐
                        │  NotificationService
                        │  (Service Layer)
                        └────────┬────────┘
                                 │
                        ┌────────▼────────┐
                        │   SQLite Database
                        │  (notifications table)
                        └─────────────────┘
```

---

## 1. Database Layer

### Schema (`src/Back-end/db/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,              -- Recipient of notification
    type TEXT NOT NULL,                     -- Category: 'follow', 'game_invite', etc.
    sender_id INTEGER,                      -- Who triggered it (NULL for system)
    content TEXT NOT NULL,                  -- Human-readable message
    metadata TEXT,                          -- JSON string for extra data
    is_read BOOLEAN DEFAULT 0,              -- 0 = unread, 1 = read
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(sender_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
```

### Purpose of Each Field:

- **`id`**: Unique identifier for each notification
- **`user_id`**: Who receives this notification (REQUIRED)
- **`type`**: Categorization for different UI rendering (`'follow'`, `'game_invite'`, `'game_result'`, `'message'`)
- **`sender_id`**: Who triggered the notification (can be NULL for system notifications)
- **`content`**: Display text like "john_doe started following you"
- **`metadata`**: JSON object for additional data (e.g., `{"gameId": 123, "score": "5-3"}`)
- **`is_read`**: Track if user has seen the notification (powers badge count)
- **`created_at`**: Timestamp for sorting (newest first)

### Why Indexes?

- `idx_notifications_user_id`: Fast lookup of user's notifications
- `idx_notifications_is_read`: Quick counting of unread notifications

---

## 2. Service Layer

### File: `src/Back-end/services/NotificationServices.js`

This layer handles all database operations for notifications using **better-sqlite3** (synchronous API).

#### Key Functions:

### `createNotification(user_id, type, sender_id, content, metadata)`

**Purpose**: Insert a new notification into the database

```javascript
function createNotification(
  user_id,
  type,
  sender_id,
  content,
  metadata = null
) {
  const metadataString = metadata ? JSON.stringify(metadata) : null;
  const stmt = db.prepare(`
        INSERT INTO notifications (user_id, type, sender_id, content, metadata)
        VALUES (?, ?, ?, ?, ?)
    `);
  const info = stmt.run(user_id, type, sender_id, content, metadataString);
  return {
    id: info.lastInsertRowid,
    user_id,
    type,
    sender_id,
    content,
    metadata,
    is_read: 0,
    created_at: new Date().toISOString(),
  };
}
```

**Key Points**:

- Converts `metadata` object to JSON string for storage
- Uses prepared statements (secure against SQL injection)
- Returns the created notification object with `id` from database

---

### `getUserNotifications(user_id, limit, unreadOnly)`

**Purpose**: Retrieve user's notifications with sender information

```javascript
function getUserNotifications(user_id, limit = 50, unreadOnly = false) {
  const query = unreadOnly
    ? `SELECT n.id, n.user_id, n.type, n.sender_id, n.content, n.metadata, 
                  n.is_read, n.created_at,
                  u.username as sender_username, u.image_url as sender_image 
           FROM notifications n 
           LEFT JOIN users u ON n.sender_id = u.id 
           WHERE n.user_id = ? AND n.is_read = 0 
           ORDER BY n.created_at DESC 
           LIMIT ?`
    : `SELECT n.id, n.user_id, n.type, n.sender_id, n.content, n.metadata, 
                  n.is_read, n.created_at,
                  u.username as sender_username, u.image_url as sender_image 
           FROM notifications n 
           LEFT JOIN users u ON n.sender_id = u.id 
           WHERE n.user_id = ? 
           ORDER BY n.created_at DESC 
           LIMIT ?`;

  const stmt = db.prepare(query);
  const rows = stmt.all(user_id, limit);

  return rows.map((row) => ({
    ...row,
    metadata: row.metadata ? JSON.parse(row.metadata) : null,
  }));
}
```

**Key Points**:

- **LEFT JOIN** with `users` table to get sender's username and avatar
- Parses `metadata` JSON string back to object
- Returns newest notifications first (`ORDER BY created_at DESC`)
- Optional `unreadOnly` filter for badge counting

---

### `markAsRead(notification_id, user_id)`

**Purpose**: Mark a single notification as read

```javascript
function markAsRead(notification_id, user_id) {
  const stmt = db.prepare(`
        UPDATE notifications SET is_read = 1 
        WHERE id = ? AND user_id = ?
    `);
  const info = stmt.run(notification_id, user_id);
  return info.changes > 0;
}
```

**Security**: Verifies `user_id` to prevent users from marking others' notifications

---

### `markAllAsRead(user_id)`

**Purpose**: Mark all unread notifications as read

```javascript
function markAllAsRead(user_id) {
  const stmt = db.prepare(`
        UPDATE notifications SET is_read = 1 
        WHERE user_id = ? AND is_read = 0
    `);
  const info = stmt.run(user_id);
  return info.changes;
}
```

**Returns**: Number of notifications marked as read

---

### `deleteNotification(notification_id, user_id)`

**Purpose**: Delete a notification

```javascript
function deleteNotification(notification_id, user_id) {
  const stmt = db.prepare(`
        DELETE FROM notifications 
        WHERE id = ? AND user_id = ?
    `);
  const info = stmt.run(notification_id, user_id);
  return info.changes > 0;
}
```

---

### `getUnreadCount(user_id)`

**Purpose**: Get count of unread notifications for badge display

```javascript
function getUnreadCount(user_id) {
  const stmt = db.prepare(`
        SELECT COUNT(*) as count 
        FROM notifications 
        WHERE user_id = ? AND is_read = 0
    `);
  const row = stmt.get(user_id);
  return row.count;
}
```

---

## 3. Controller Layer

### File: `src/Back-end/controllers/NotificationController.js`

This layer handles HTTP requests, WebSocket connections, and orchestrates the notification flow.

### WebSocket State Management

```javascript
let notificationClients = new Map();
```

**Purpose**: Track active WebSocket connections

- **Key**: `user_id` (integer)
- **Value**: WebSocket `connection` object

---

### REST Endpoint Handlers

#### `getNotifications(request, reply)`

```javascript
function getNotifications(request, reply) {
  const user_id = request.user.id;
  const unreadOnly = request.query.unreadOnly === "true";

  const notifications = NotificationService.getUserNotifications(
    user_id,
    50,
    unreadOnly
  );
  return reply.code(200).send({ notifications });
}
```

**Endpoint**: `GET /notifications?unreadOnly=true`  
**Auth**: Required (JWT)  
**Returns**: Array of notifications with sender info

---

#### `getUnreadCount(request, reply)`

```javascript
function getUnreadCount(request, reply) {
  const user_id = request.user.id;
  const count = NotificationService.getUnreadCount(user_id);
  return reply.code(200).send({ count });
}
```

**Endpoint**: `GET /notifications/unread-count`  
**Returns**: `{ count: 5 }` for badge display

---

### WebSocket Handler

#### `notificationWebSocketHandler(connection, req)`

```javascript
function notificationWebSocketHandler(connection, req) {
  const user_id = req.user.id;

  // 1. Store connection
  notificationClients.set(user_id, connection);

  // 2. Send initial unread count
  const count = NotificationService.getUnreadCount(user_id);
  connection.send(
    JSON.stringify({
      type: "unread_count",
      count,
    })
  );

  // 3. Handle incoming messages
  connection.on("message", (message) => {
    const parsed = JSON.parse(message.toString("utf8"));

    if (parsed.action === "mark_read" && parsed.notificationId) {
      NotificationService.markAsRead(parsed.notificationId, user_id);
      const count = NotificationService.getUnreadCount(user_id);
      connection.send(
        JSON.stringify({
          type: "unread_count",
          count,
        })
      );
    } else if (parsed.action === "mark_all_read") {
      NotificationService.markAllAsRead(user_id);
      connection.send(JSON.stringify({ type: "unread_count", count: 0 }));
    }
  });

  // 4. Clean up on disconnect
  connection.on("close", () => {
    notificationClients.delete(user_id);
  });
}
```

**WebSocket Endpoint**: `wss://localhost:3000/ws/notifications`  
**Auth**: Required (JWT via query parameter)

**Flow**:

1. **Connection**: User connects → stored in `notificationClients` Map
2. **Initial State**: Server sends current unread count
3. **Bi-directional**:
   - Client can send: `mark_read`, `mark_all_read`
   - Server responds with updated count
4. **Cleanup**: On disconnect, remove from Map

---

### Broadcasting Notifications

#### `broadcastNotification(user_id, notification)`

```javascript
function broadcastNotification(user_id, notification) {
  if (notificationClients.has(user_id)) {
    const connection = notificationClients.get(user_id);
    try {
      connection.send(
        JSON.stringify({
          type: "notification",
          data: notification,
        })
      );
    } catch (error) {
      console.error("Failed to send notification:", error);
    }
  }
}
```

**Purpose**: Send real-time notification to a specific user  
**Used by**: Other parts of the system (e.g., when someone follows you)

---

## 4. Routes Layer

### File: `src/Back-end/routes/NotificationRoutes.js`

Defines REST and WebSocket endpoints:

```javascript
async function notificationRoutes(fastify) {
  fastify.get(
    "/notifications",
    { preHandler: [fastify.authenticate] },
    controller.getNotifications
  );

  fastify.get(
    "/notifications/unread-count",
    { preHandler: [fastify.authenticate] },
    controller.getUnreadCount
  );

  fastify.put(
    "/notifications/:id/read",
    { preHandler: [fastify.authenticate] },
    controller.markAsRead
  );

  fastify.put(
    "/notifications/read-all",
    { preHandler: [fastify.authenticate] },
    controller.markAllAsRead
  );

  fastify.delete(
    "/notifications/:id",
    { preHandler: [fastify.authenticate] },
    controller.deleteNotification
  );
}

async function notificationWebSocketRoutes(fastify) {
  fastify.get(
    "/ws/notifications",
    {
      websocket: true,
      preHandler: [fastify.authenticate],
    },
    controller.notificationWebSocketHandler
  );
}
```

**All routes protected** with JWT authentication

---

## 5. Server Integration

### File: `src/Back-end/server.js`

```javascript
const NotificationRoutes = require("./routes/NotificationRoutes");

// Register routes
fastify.register(NotificationRoutes.notificationRoutes);
fastify.register(NotificationRoutes.notificationWebSocketRoutes);
```

---

## 6. How Database & WebSocket Work Together

### Scenario: User A follows User B

```
┌──────────────────────────────────────────────────────────────┐
│  1. User A clicks "Follow" on User B's profile               │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  2. UserController.followUser() is called                    │
│     - Adds relationship to followers table                   │
│     - Calls NotificationService.createNotification()         │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  3. NotificationService.createNotification()                 │
│     - Inserts row into notifications table:                  │
│       {                                                       │
│         user_id: B.id,                                        │
│         type: 'follow',                                       │
│         sender_id: A.id,                                      │
│         content: 'userA started following you',              │
│         is_read: 0                                            │
│       }                                                       │
│     - Returns notification object with id                    │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  4. UserController calls broadcastNotification(B.id, notif)  │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  5. NotificationController.broadcastNotification()           │
│     - Checks if User B is online (in notificationClients)    │
│     - If yes: Sends via WebSocket immediately               │
│     - If no: Notification persists in DB for later          │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  6a. User B ONLINE:                                          │
│      - Receives real-time WebSocket message                  │
│      - Frontend shows toast/updates dropdown                 │
│      - Badge count updates                                   │
│                                                               │
│  6b. User B OFFLINE:                                         │
│      - Notification stored in database                       │
│      - When User B logs in later:                            │
│        * WebSocket connects                                  │
│        * Server sends unread count                           │
│        * User fetches via GET /notifications                 │
└──────────────────────────────────────────────────────────────┘
```

---

## 7. Message Flow Examples

### Client → Server (via WebSocket)

**Mark single notification as read:**

```json
{
  "action": "mark_read",
  "notificationId": 42
}
```

**Server Response:**

```json
{
  "type": "unread_count",
  "count": 4
}
```

---

### Server → Client (via WebSocket)

**New notification broadcast:**

```json
{
  "type": "notification",
  "data": {
    "id": 42,
    "user_id": 2,
    "type": "follow",
    "sender_id": 3,
    "content": "john_doe started following you",
    "metadata": null,
    "is_read": 0,
    "created_at": "2025-12-23T14:30:00.000Z",
    "sender_username": "john_doe",
    "sender_image": "/uploads/avatar_3.jpg"
  }
}
```

**Unread count update:**

```json
{
  "type": "unread_count",
  "count": 5
}
```

---

## 8. Integration with Other Features

### Example: Follow Notification

In `src/Back-end/controllers/UserController.js`:

```javascript
const { broadcastNotification } = require("./NotificationController");
const NotificationService = require("../services/NotificationServices");

async function followUser(request, reply) {
  const follower_id = request.user.id;
  const { id: followed_id } = request.params;

  // Add to followers table
  UserService.followUser(follower_id, followed_id);

  // Create notification
  const follower = await UserService.getUserById(follower_id);
  const notification = NotificationService.createNotification(
    followed_id, // recipient
    "follow", // type
    follower_id, // sender
    `${follower.username} started following you`
  );

  // Send real-time notification
  await broadcastNotification(followed_id, notification);

  return reply.code(200).send({ success: true });
}
```

### Example: Game Result Notification

In `src/Back-end/controllers/GameController.js`:

```javascript
const { broadcastNotification } = require("./NotificationController");
const NotificationService = require("../services/NotificationServices");

async function endGame(request, reply) {
  const { player1_id, player2_id, winner_id } = request.body;

  // Save match to database
  const match = await GameService.saveMatch(player1_id, player2_id, winner_id);

  // Notify loser
  const loser_id = winner_id === player1_id ? player2_id : player1_id;
  const winner = await UserService.getUserById(winner_id);

  const notification = NotificationService.createNotification(
    loser_id,
    "game_result",
    winner_id,
    `You lost to ${winner.username}`,
    {
      matchId: match.id,
      score: `${match.player1_score}-${match.player2_score}`,
    }
  );

  await broadcastNotification(loser_id, notification);

  return reply.code(200).send({ match });
}
```

---

## 9. Key Design Decisions

### Why Dual System (Database + WebSocket)?

1. **WebSocket alone is ephemeral**

   - Only works when user is online
   - Lost on disconnect
   - No history

2. **Database provides**

   - Persistence (notifications survive restarts)
   - History (users can review old notifications)
   - Recovery (offline users get notifications on login)

3. **Together they provide**
   - Real-time delivery (WebSocket)
   - Guaranteed delivery (Database)
   - Offline support (Database)
   - Scalability (Can add push notifications later)

---

### Why `better-sqlite3` Synchronous API?

- Your project uses `better-sqlite3` (not `sqlite3`)
- It's designed to be synchronous for better performance
- No need for Promises/async-await
- Simpler error handling
- Prepared statements prevent SQL injection

---

## 10. Testing the System

### Start the Backend

```bash
cd src
docker-compose up --build
```

### Test REST API

```bash
# Get notifications
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://localhost:3000/notifications

# Get unread count
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://localhost:3000/notifications/unread-count

# Mark as read
curl -X PUT -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://localhost:3000/notifications/42/read

# Mark all as read
curl -X PUT -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://localhost:3000/notifications/read-all

# Delete notification
curl -X DELETE -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://localhost:3000/notifications/42
```

### Test WebSocket

Using JavaScript in browser console:

```javascript
const ws = new WebSocket(
  "wss://localhost:3000/ws/notifications?token=YOUR_JWT_TOKEN"
);

ws.onopen = () => {
  console.log("Connected to notifications WebSocket");
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log("Received:", data);
};

// Mark notification as read
ws.send(
  JSON.stringify({
    action: "mark_read",
    notificationId: 42,
  })
);

// Mark all as read
ws.send(
  JSON.stringify({
    action: "mark_all_read",
  })
);
```

---

## 11. Notification Types Reference

### Supported Types

```javascript
const NOTIFICATION_TYPES = {
  FOLLOW: "follow", // Someone followed you
  GAME_INVITE: "game_invite", // Someone invited you to a game
  GAME_RESULT: "game_result", // Game ended
  MESSAGE: "message", // New chat message
  SYSTEM: "system", // System announcements
};
```

### Example Payloads

**Follow:**

```javascript
{
    user_id: 2,
    type: 'follow',
    sender_id: 3,
    content: 'john_doe started following you',
    metadata: null
}
```

**Game Invite:**

```javascript
{
    user_id: 2,
    type: 'game_invite',
    sender_id: 3,
    content: 'john_doe invited you to a game',
    metadata: { gameId: 123, mode: 'classic' }
}
```

**Game Result:**

```javascript
{
    user_id: 2,
    type: 'game_result',
    sender_id: 3,
    content: 'You lost to john_doe',
    metadata: { matchId: 456, score: '5-3' }
}
```

---

## 12. Security Considerations

### Authentication

- All endpoints require JWT authentication
- WebSocket verifies JWT before connection
- `user_id` extracted from authenticated token (can't be spoofed)

### Authorization

- Users can only read/modify their own notifications
- Database queries filter by `user_id`
- Prevents unauthorized access

### Input Validation

- Prepared statements prevent SQL injection
- Type checking in service layer
- Error handling in controller layer

---

## 13. Performance Optimizations

### Database Indexes

```sql
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
```

- Fast lookup by user
- Quick counting of unread

### In-Memory WebSocket Map

```javascript
let notificationClients = new Map();
```

- O(1) lookup by user_id
- No database query to broadcast
- Automatically cleaned on disconnect

### Limit Query Results

```javascript
getUserNotifications(user_id, (limit = 50));
```

- Prevents loading thousands of notifications
- Pagination ready

---

## 14. Future Enhancements

### Potential Additions

1. **Push Notifications**

   - Web Push API for background notifications
   - Mobile push (if native app)

2. **Notification Preferences**

   - User settings for notification types
   - Mute/unmute certain users

3. **Group Notifications**

   - "X and 5 others followed you"
   - Collapse similar notifications

4. **Delivery Status**

   - Track if notification was seen
   - Track click-through rate

5. **Scheduled Notifications**
   - Daily summaries
   - Reminders

---

## Summary

The notification system combines:

- **Database** for persistent storage and history
- **WebSocket** for real-time delivery
- **REST API** for fetching and managing notifications
- **Authentication** for security
- **Broadcasting** for instant user feedback

This architecture ensures users never miss important events while providing a seamless real-time experience.
