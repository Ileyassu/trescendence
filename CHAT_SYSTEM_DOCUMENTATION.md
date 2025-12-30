# Chat System Documentation

## Overview

The chat system is a real-time messaging feature that allows users to communicate with each other through WebSocket connections. It combines REST API endpoints for chat management and WebSocket for real-time message delivery.

## Architecture

```
┌─────────────┐          ┌─────────────┐          ┌──────────────┐
│   Frontend  │  ◄────►  │   Backend   │  ◄────►  │   Database   │
│  (React)    │          │  (Fastify)  │          │   (SQLite)   │
└─────────────┘          └─────────────┘          └──────────────┘
      │                        │
      │                        │
      └────── WebSocket ───────┘
         (Real-time messages)
```

## Database Schema

### `chats` Table
Stores chat relationships between two users.

```sql
CREATE TABLE IF NOT EXISTS chats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1_id INTEGER NOT NULL,
    user2_id INTEGER NOT NULL,
    FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### `messages` Table
Stores all chat messages.

```sql
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    message_content TEXT NOT NULL,
    time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);
```

## Backend Implementation

### Location
- **Routes**: `/Back-end/routes/ChatRoutes.js`
- **Controller**: `/Back-end/controllers/ChatController.js`
- **Service**: `/Back-end/services/ChatService.js`

### REST API Endpoints

#### 1. Create Chat
**POST** `/chats/create`

Creates a new chat between two users or returns existing chat ID.

**Request Body:**
```json
{
    "user_1": 13,
    "user_2": 21
}
```

**Response:**
```json
{
    "chat": 9
}
```

**Authentication:** Required (JWT Bearer token)

---

#### 2. Get Chat by ID
**GET** `/chats/:id`

Retrieves chat details including user IDs.

**Response:**
```json
{
    "chat": {
        "id": 9,
        "user1_id": 13,
        "user2_id": 21
    }
}
```

**Authentication:** Required (JWT Bearer token)

---

#### 3. Get Chat Messages
**GET** `/chats/:id/messages`

Retrieves all messages for a specific chat.

**Response:**
```json
{
    "messages": [
        {
            "id": 1,
            "chat_id": 9,
            "sender_id": 13,
            "receiver_id": 21,
            "message_content": "Hello!",
            "time": "2025-12-30T03:40:00.000Z"
        }
    ]
}
```

**Authentication:** Required (JWT Bearer token)

---

### WebSocket Connection

#### Endpoint
`wss://localhost:3000/ws/chat?token=<JWT_TOKEN>`

#### Authentication
- Token passed as query parameter: `?token=<JWT_TOKEN>`
- Server verifies JWT on connection
- Connection closes with error codes if invalid:
  - `4001`: No token provided
  - `4002`: Invalid token

#### Message Format (Client → Server)

```json
{
    "chatId": 9,
    "messageText": "Hello, how are you?"
}
```

#### Message Format (Server → Client)

```json
{
    "chatId": 9,
    "senderId": 13,
    "content": "Hello, how are you?",
    "timestamp": "2025-12-30T03:40:03.086Z",
    "delivered": true
}
```

#### Error Messages

```json
{
    "error": "Chat not found"
}
```

Possible errors:
- `"Authentication required"`
- `"Invalid token"`
- `"Chat not found"`
- `"You are not a participant of this chat"`
- `"Message too long (max 500 characters)"`
- `"Failed to send message"`

---

### Backend Message Flow

```
1. Client sends message via WebSocket
   ↓
2. Server validates JWT token
   ↓
3. Server validates chatId (number only)
   ↓
4. Server validates message (max 500 chars, sanitized)
   ↓
5. Server fetches chat from database
   ↓
6. Server verifies user is participant (user1_id or user2_id)
   ↓
7. Server determines receiver ID
   ↓
8. Server saves message to database
   ↓
9. Server sends message to receiver (if online)
   ↓
10. Server sends confirmation to sender
```

### Active Connections Management

The backend maintains a `Map` of active WebSocket connections:

```javascript
const clients = new Map(); // userId -> WebSocket connection

// On connect
clients.set(userId, connection);

// On disconnect
clients.delete(userId);
```

Messages are only delivered in real-time if the receiver is:
1. Connected to the chat WebSocket
2. Has an active connection in the `clients` Map

Otherwise, messages are saved to the database for later retrieval.

---

## Frontend Implementation

### Location
- **Page**: `/Front-end/src/pages/Chat.tsx`
- **API**: `/Front-end/src/utils/chatApi.ts`
- **WebSocket Service**: `/Front-end/src/utils/chatService.ts`

### Chat API Functions

#### `createChat(user1: number, user2: number): Promise<number>`
Creates a new chat between two users.

```typescript
const chatId = await createChat(13, 21);
// Returns: 9
```

#### `getChatById(chatId: number): Promise<Chat>`
Fetches chat details.

```typescript
const chat = await getChatById(9);
// Returns: { id: 9, user1_id: 13, user2_id: 21 }
```

#### `getChatMessages(chatId: number): Promise<Message[]>`
Fetches all messages for a chat.

```typescript
const messages = await getChatMessages(9);
// Returns array of Message objects
```

---

### WebSocket Service (ChatService)

#### Connection
```typescript
const chatService = new ChatService({
    onMessage: (message) => {
        // Handle incoming messages
    },
    onConnect: () => {
        // Connection established
    },
    onDisconnect: () => {
        // Connection lost
    },
    onError: (error) => {
        // Handle errors
    }
});

chatService.connect();
```

#### Sending Messages
```typescript
chatService.sendMessage(chatId, messageText);
```

#### Auto-Reconnect
The service automatically reconnects up to 5 times with a 2-second delay between attempts.

---

### Frontend Message Flow

```
1. User types message and clicks Send
   ↓
2. Frontend validates message length (≤500 chars)
   ↓
3. Frontend adds message to UI (optimistic update)
   ↓
4. Frontend sends message via WebSocket
   ↓
5. WebSocket transmits to backend
   ↓
6. Backend processes and saves message
   ↓
7. Backend sends confirmation to sender
   ↓
8. Backend sends message to receiver (if online)
   ↓
9. Receiver's frontend receives message
   ↓
10. Receiver's UI updates with new message
```

---

## Chat Page Features

### URL Persistence
Chat selection is persisted in the URL query parameter:
```
/chat?chatId=9
```

This allows:
- Refreshing the page without losing the chat
- Sharing direct links to specific chats
- Browser back/forward navigation

### Auto-Loading Behavior

1. **From Profile Page**:
   - User clicks "Message" button
   - `createChat()` is called
   - Chat ID stored in `localStorage.selectedChatId`
   - Navigate to `/chat`
   - Chat loads automatically
   - URL updates to `/chat?chatId=9`

2. **From URL**:
   - User visits `/chat?chatId=9`
   - Chat loads automatically from URL parameter

3. **Incoming Messages**:
   - If user is on chat page with no chat loaded
   - And receives a message
   - Chat auto-loads to display the message

### Message Display

- **Own messages**: Right-aligned, primary color background
- **Other user's messages**: Left-aligned, semi-transparent background
- **Timestamps**: Displayed below each message
  - Today: Time only (e.g., "3:40 PM")
  - Yesterday: "Yesterday"
  - This week: Day name (e.g., "Monday")
  - Older: Date (e.g., "Dec 25")

---

## Complete Message Flow Example

### Scenario: User 13 sends "Hello!" to User 21

#### Step 1: Create Chat (if not exists)
**Frontend (User 13)**:
```typescript
const chatId = await createChat(13, 21);
```

**Backend**:
```javascript
// Check if chat exists
SELECT id FROM chats 
WHERE (user1_id = 13 AND user2_id = 21) 
   OR (user1_id = 21 AND user2_id = 13)

// If not found, create new chat
INSERT INTO chats (user1_id, user2_id) VALUES (13, 21)
// Returns: { chat: 9 }
```

---

#### Step 2: Navigate to Chat
**Frontend (User 13)**:
```typescript
localStorage.setItem("selectedChatId", "9");
window.location.href = "/chat";
```

---

#### Step 3: Load Chat Messages
**Frontend (User 13)**:
```typescript
// URL becomes: /chat?chatId=9
const messages = await getChatMessages(9);
// Returns: [] (empty, new chat)
```

---

#### Step 4: Establish WebSocket Connection
**Frontend (User 13)**:
```typescript
const token = localStorage.getItem("token");
const ws = new WebSocket(`wss://localhost:3000/ws/chat?token=${token}`);
```

**Backend**:
```javascript
// Verify JWT token
const user = fastify.jwt.verify(token);
// user.id = 13

// Store connection
clients.set(13, connection);
console.log("User 13 connected to chat WebSocket");
```

---

#### Step 5: Send Message
**Frontend (User 13)**:
```typescript
// User types "Hello!" and clicks send
chatService.sendMessage(9, "Hello!");

// WebSocket sends:
{
    "chatId": 9,
    "messageText": "Hello!"
}

// Optimistic update: Add message to UI immediately
```

---

#### Step 6: Backend Processing
**Backend**:
```javascript
// Receive WebSocket message from User 13
const { chatId, messageText } = parsed;

// Validate chatId: 9 ✓
// Validate message: "Hello!" (length: 6) ✓

// Fetch chat
SELECT * FROM chats WHERE id = 9
// Returns: { id: 9, user1_id: 13, user2_id: 21 }

// Determine receiver: user2_id = 21
const receiverId = 21;

// Save to database
INSERT INTO messages (chat_id, sender_id, receiver_id, message_content)
VALUES (9, 13, 21, 'Hello!')

console.log("Message sent - Chat ID: 9, From: 13, To: 21");

// Check if receiver (21) is online
if (clients.has(21)) {
    // User 21 is connected - send via WebSocket
    clients.get(21).send(JSON.stringify({
        chatId: 9,
        senderId: 13,
        content: "Hello!",
        timestamp: "2025-12-30T03:40:03.086Z"
    }));
    console.log("Message delivered to user 21");
} else {
    console.log("User 21 is offline - message saved to database");
}

// Send confirmation to sender (13)
connection.send(JSON.stringify({
    chatId: 9,
    senderId: 13,
    content: "Hello!",
    timestamp: "2025-12-30T03:40:03.086Z",
    delivered: true
}));
```

---

#### Step 7: Receiver Gets Message (if online)
**Frontend (User 21)** - if on chat page with chat loaded:
```typescript
// WebSocket receives:
{
    chatId: 9,
    senderId: 13,
    content: "Hello!",
    timestamp: "2025-12-30T03:40:03.086Z"
}

// Check if message is for current chat
if (message.chatId === currentChatId && message.senderId !== user.id) {
    // Add message to UI
    const messageEl = renderMessage(message, false);
    container.appendChild(messageEl);
}
```

**Frontend (User 21)** - if on chat page but no chat loaded:
```typescript
// Auto-load the chat
if (currentChatId === null && message.senderId !== user.id) {
    loadMessages(message.chatId); // Load chat 9
}
```

---

#### Step 8: Receiver Loads Messages Later (if offline)
**Frontend (User 21)** - opens chat later:
```typescript
const messages = await getChatMessages(9);

// Backend queries:
SELECT * FROM messages WHERE chat_id = 9 ORDER BY time ASC

// Returns:
[
    {
        id: 1,
        chat_id: 9,
        sender_id: 13,
        receiver_id: 21,
        message_content: "Hello!",
        time: "2025-12-30T03:40:03.086Z"
    }
]

// Messages rendered in UI
```

---

## Security Features

### Authentication
- All REST endpoints require JWT authentication
- WebSocket connections require valid JWT token in query parameter
- Tokens are verified on every request/connection

### Authorization
- Users can only send messages in chats they're participants of
- Backend verifies user is either `user1_id` or `user2_id` before allowing message send
- Unauthorized attempts return error and don't save to database

### Input Validation
- **Chat ID**: Must be a positive integer
- **Message content**: 
  - Maximum 500 characters
  - HTML tags stripped/sanitized
  - Empty messages rejected

### Error Handling
- Invalid tokens close WebSocket with specific error codes
- Database errors logged and proper error responses sent
- Rate limiting on REST endpoints (not on WebSocket)

---

## Logging

### Backend Logs
```
[02:28:38][30/12/2025]: [INFO] User 21 connected to chat WebSocket
[01:29:11][30/12/2025]: [INFO] Received WebSocket message from user 21
[01:29:11][30/12/2025]: [INFO] Message data - Chat: 9, Length: 6
[01:29:11][30/12/2025]: [INFO] Message sent - Chat ID: 9, From: 21, To: 13
[01:29:11][30/12/2025]: [INFO] Message delivered to user 13
[01:29:15][30/12/2025]: [INFO] User 21 disconnected from chat WebSocket
```

### Frontend Logs
```
✅ Connected to chat WebSocket
Chat connected
Received message: { chatId: 9, senderId: 13, content: "Hello!", timestamp: "..." }
Current chat ID: 9
Message sender ID: 13
Current user ID: 21
Adding message to UI
```

---

## Troubleshooting

### Messages Not Appearing

**Problem**: Sender sees message, receiver doesn't

**Checklist**:
1. Is receiver connected to chat WebSocket? (Check browser console)
2. Is receiver on the chat page? (URL should be `/chat`)
3. Does receiver have the correct chat loaded? (`currentChatId` should match)
4. Check backend logs - was message delivered to receiver?

**Solution**: 
- Receiver must be on chat page with WebSocket connected
- If `currentChatId` is null, message will auto-load the chat
- If on different chat, message won't appear (by design)

---

### Duplicate Messages

**Problem**: Sender sees message twice

**Cause**: Both optimistic update and server confirmation displayed

**Solution**: Frontend now filters out own messages from server:
```typescript
if (message.senderId !== user.id) {
    // Only add other users' messages
}
```

---

### Chat Not Persisting After Refresh

**Problem**: Refreshing page loses chat selection

**Solution**: Chat ID now stored in URL:
```
/chat?chatId=9
```

On page load, chat is restored from URL parameter.

---

### WebSocket Connection Failed

**Problem**: `WebSocket connection failed` error

**Common Causes**:
1. Invalid/expired JWT token
2. Backend not running
3. CORS issues
4. Wrong WebSocket URL

**Check**:
- Token in localStorage: `localStorage.getItem("token")`
- Backend running: `docker-compose ps`
- Correct URL: `wss://localhost:3000/ws/chat?token=...`

---

## Future Enhancements

### Potential Features
1. **Chat List**: Load all user's chats with last message preview
2. **Online Status**: Track and display user online/offline status
3. **Typing Indicators**: Show when other user is typing
4. **Read Receipts**: Mark messages as read/unread
5. **Message Search**: Search within chat history
6. **File Sharing**: Send images and files
7. **Group Chats**: Support for multi-user conversations
8. **Message Deletion**: Delete sent messages
9. **Message Editing**: Edit sent messages
10. **Notifications**: Desktop/push notifications for new messages

### Backend Endpoints Needed
```
GET  /chats                    - Get all user's chats
GET  /chats/:id/unread-count   - Count unread messages
POST /chats/:id/mark-read      - Mark messages as read
DELETE /messages/:id           - Delete message
PUT    /messages/:id           - Edit message
```

---

## Summary

The chat system provides real-time messaging through:
- **REST API** for chat/message management
- **WebSocket** for real-time delivery
- **SQLite** for persistent storage
- **JWT** for authentication
- **URL parameters** for state persistence

Messages are delivered instantly to online users and stored in the database for offline users to retrieve later.
