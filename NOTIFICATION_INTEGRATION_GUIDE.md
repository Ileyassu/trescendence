# Frontend Notification Integration Guide

## ✅ What Was Integrated

The notification system is now fully integrated with your frontend, connecting to the backend via WebSocket and REST APIs.

---

## 📁 Files Created/Modified

### New Files:

1. **`src/Front-end/src/utils/notificationService.ts`** - WebSocket service with auto-reconnection
2. **`src/Front-end/src/utils/notificationApi.ts`** - REST API functions for notifications

### Modified Files:

1. **`src/Front-end/src/components/afterLogin/NotificationDropdown.tsx`** - Complete rewrite with real-time updates

---

## 🔧 How It Works

### 1. **WebSocket Connection (Real-time)**

When a user logs in, the notification dropdown automatically:

- Connects to `wss://localhost:3000/ws/notifications?token=JWT_TOKEN`
- Receives real-time notifications instantly
- Shows connection status (Connected/Reconnecting/Error)
- Auto-reconnects if connection drops (up to 5 attempts)

### 2. **REST API (Historical Data)**

The component fetches existing notifications on load:

- `GET /notifications` - Load all notifications
- `GET /notifications/unread-count` - Get badge count
- `PUT /notifications/:id/read` - Mark as read
- `PUT /notifications/read-all` - Mark all as read
- `DELETE /notifications/:id` - Delete notification

### 3. **Features**

✅ **Real-time notifications** - Instant delivery via WebSocket  
✅ **Toast popups** - Visual alerts for new notifications  
✅ **Unread badge** - Shows count (max 99+)  
✅ **Mark as read** - Individual or all at once  
✅ **Delete notifications** - Remove unwanted items  
✅ **Auto-reconnect** - Handles network issues  
✅ **Connection status** - Shows WebSocket state  
✅ **Click handling** - Navigate based on notification type  
✅ **Timestamp formatting** - "Just now", "5m ago", etc.

---

## 🎨 Notification Types Supported

The component handles different notification types:

### 1. **Follow Notifications**

```typescript
{
  type: "follow",
  content: "john_doe started following you",
  sender_username: "john_doe",
  sender_id: 123
}
```

**Action**: Click → Navigate to sender's profile

### 2. **Game Invite Notifications**

```typescript
{
  type: "game_invite",
  content: "alice wants to play Pong",
  metadata: { gameId: 456 }
}
```

**Action**: Shows Accept/Decline buttons

### 3. **Game Result Notifications**

```typescript
{
  type: "game_result",
  content: "You won against bob_123!",
  metadata: { matchId: 789, score: "5-3" }
}
```

**Action**: Shows "View Match" button

### 4. **Message Notifications**

```typescript
{
  type: "message",
  content: "You have a new message from charlie"
}
```

### 5. **System Notifications**

```typescript
{
  type: "system",
  content: "Server maintenance scheduled for tonight"
}
```

---

## 🧪 Testing the Integration

### Step 1: Start Backend

```bash
cd src
docker-compose up --build
```

### Step 2: Start Frontend

```bash
cd src/Front-end
npm run dev
```

### Step 3: Test Scenarios

#### **Test Real-time Notifications**

1. Open two browser windows
2. Login as User A in Window 1
3. Login as User B in Window 2
4. In Window 1: Follow User B
5. In Window 2: Should see notification instantly + toast popup

#### **Test WebSocket Connection**

Open browser console and check for:

```
✅ Connected to notification WebSocket
📬 New notification received: {...}
🔔 Unread count updated: 5
```

#### **Test Connection Status**

At the bottom of the dropdown, you should see:

- `● Connected` (green) - WebSocket active
- `● Reconnecting...` (yellow) - Connection lost
- `● Connection error` (red) - Failed to connect

#### **Test Mark as Read**

1. Click "Mark as read" on individual notification

   - Notification loses blue background
   - Unread dot disappears
   - Badge count decreases

2. Click "Mark all as read" button (top right)
   - All notifications marked as read
   - Button disappears
   - Badge shows 0

#### **Test Delete**

1. Click "Delete" on notification
   - Notification removed from list
   - Badge count updates if unread

#### **Test Navigation**

1. Click on a follow notification

   - Should navigate to `/profile?id=123`

2. Click on game notification
   - Should navigate to `/game/456` or `/match/789`

---

## 🔍 Debugging

### Check WebSocket Connection

```javascript
// In browser console
const ws = new WebSocket(
  "wss://localhost:3000/ws/notifications?token=YOUR_JWT_TOKEN"
);

ws.onopen = () => console.log("Connected");
ws.onmessage = (e) => console.log("Message:", JSON.parse(e.data));
ws.onerror = (e) => console.error("Error:", e);
```

### Check API Endpoints

```bash
# Get notifications
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://localhost:3000/notifications

# Get unread count
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://localhost:3000/notifications/unread-count
```

### Common Issues

**Issue**: WebSocket not connecting  
**Solution**: Check if JWT token exists in localStorage

```javascript
localStorage.getItem("token");
```

**Issue**: CORS errors  
**Solution**: Ensure backend allows your frontend origin in CORS settings

**Issue**: SSL certificate errors  
**Solution**: Accept self-signed certificate in browser

**Issue**: Notifications not appearing  
**Solution**: Check browser console for errors and verify backend is creating notifications

---

## 🎯 How to Trigger Notifications from Backend

In your backend controllers, use this pattern:

```javascript
// Example: In UserController.js
const { broadcastNotification } = require("./NotificationController");
const NotificationService = require("../services/NotificationServices");

async function followUser(request, reply) {
  const follower_id = request.user.id;
  const followed_id = request.body.followed_id;

  // ... add to followers table ...

  // Create and broadcast notification
  const notification = NotificationService.createNotification(
    followed_id, // Who receives it
    "follow", // Type
    follower_id, // Who sent it
    `${follower.username} started following you`, // Message
    null // Extra data (optional)
  );

  broadcastNotification(followed_id, notification);

  return reply.code(200).send({ success: true });
}
```

---

## 📊 WebSocket Message Format

### Server → Client

**New Notification:**

```json
{
  "type": "notification",
  "data": {
    "id": 42,
    "content": "john_doe started following you",
    "sender_username": "john_doe",
    "sender_image": "/uploads/john.jpg",
    "is_read": false,
    "created_at": "2025-12-24T10:30:00Z"
  }
}
```

**Unread Count Update:**

```json
{
  "type": "unread_count",
  "count": 5
}
```

### Client → Server

**Mark as Read:**

```json
{
  "action": "mark_read",
  "notificationId": 42
}
```

**Mark All as Read:**

```json
{
  "action": "mark_all_read"
}
```

---

## 🎨 UI Components

### Notification Badge

Located in the header, shows unread count:

- Hidden when count = 0
- Shows count when 1-99
- Shows "99+" when count > 99

### Notification Dropdown

Opens when clicking the bell icon:

- Header with "Mark all as read" button
- Scrollable list (max height: 24rem)
- Footer with connection status

### Toast Notifications

Appears in top-right corner when new notification arrives:

- Auto-dismisses after 5 seconds
- Slide-in/slide-out animation
- Manual close button

---

## 🔒 Security Notes

- All API calls require JWT authentication
- WebSocket validates JWT before connection
- `user_id` is extracted from token (server-side)
- Users can only access/modify their own notifications

---

## 🚀 Next Steps

### Enhancements You Can Add:

1. **Sound Notifications**

   ```typescript
   const audio = new Audio("/notification-sound.mp3");
   audio.play();
   ```

2. **Desktop Notifications**

   ```typescript
   if (Notification.permission === "granted") {
     new Notification("New notification", {
       body: notification.content,
       icon: notification.sender_image,
     });
   }
   ```

3. **Notification Filtering**

   - Add tabs: "All", "Unread", "Follow", "Games"
   - Filter by type

4. **Infinite Scroll**

   - Load more notifications as user scrolls
   - Pagination support

5. **Mark as Read on Scroll**
   - Auto-mark as read when notification enters viewport

---

## 📝 Summary

Your notification system now features:

- ✅ Real-time WebSocket notifications
- ✅ Persistent storage in SQLite database
- ✅ REST API for historical data
- ✅ Beautiful UI with toast popups
- ✅ Auto-reconnection on network issues
- ✅ Full CRUD operations (Create, Read, Update, Delete)
- ✅ Connection status indicator
- ✅ Type-safe TypeScript implementation

**The frontend and backend are now fully integrated!** 🎉
