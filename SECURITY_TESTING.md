# Security Testing Guide

## XSS (Cross-Site Scripting) Protection

### Backend Validation

The backend validates and sanitizes all user input:

1. **Message Validation** (`validateMessage` in validation.js):

   - Checks for HTML tags using regex: `/<[^>]*>/g`
   - Escapes HTML entities using `escapeHtml` function
   - Limits message length to 500 characters

2. **Bio Validation** (`validateBio` in validation.js):

   - Checks for HTML tags
   - Sanitizes text by removing dangerous characters
   - Limits bio to 200 characters

3. **Username Validation** (`validateUsername` in validation.js):
   - Only allows alphanumeric characters and underscores: `/^[a-zA-Z0-9_]+$/`
   - Prevents injection through username field

### Frontend Protection

The frontend now uses `escapeHtml` utility:

1. **Chat Messages**: All message content is escaped before rendering
2. **Usernames**: All username displays are escaped
3. **Avatars**: Avatar URLs and alt text are escaped

### Testing XSS Protection

#### Test 1: Chat Message XSS

Try sending these messages in chat:

```
<script>alert('hacked')</script>
<img src=x onerror="alert('XSS')">
<iframe src="javascript:alert('XSS')"></iframe>
```

**Expected Result**: Messages should be rejected by backend or displayed as plain text.

#### Test 2: Username XSS

Try creating a user with username:

```
<script>alert('xss')</script>
user<img src=x>
```

**Expected Result**: Backend validation should reject these usernames.

#### Test 3: Bio XSS

Try updating bio with:

```
<script>alert('bio xss')</script>
<b>Bold text</b>
```

**Expected Result**: Backend should reject HTML tags.

## SQL Injection Protection

All database queries use **parameterized queries** (prepared statements):

### Examples from codebase:

```javascript
// UserService.js
db.prepare("SELECT * FROM users WHERE id = ?").get(id);
db.prepare(
  "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)"
).run(userName, email, passwordHash);

// ChatService.js
db.prepare("SELECT * FROM messages WHERE chat_id = ? ORDER BY time ASC").all(
  chatId
);
db.prepare(
  "INSERT INTO messages (chat_id, sender_id, receiver_id, message_content) VALUES (?, ?, ?, ?)"
).run(chatId, senderId, receiverId, messageContent);
```

### Testing SQL Injection

#### Test 1: Login SQL Injection

Try logging in with username:

```
' OR 1=1 --
admin' --
' OR 'a'='a
```

**Expected Result**: Login should fail - the single quotes will be properly escaped.

#### Test 2: Search SQL Injection

Try searching for users with:

```
'; DROP TABLE users; --
' OR 1=1 --
```

**Expected Result**: Search should return no results or handle safely.

## Password Hashing

Passwords are hashed using **bcrypt** with salt rounds of 10:

### Implementation (hash.js):

```javascript
const hash = require("bcrypt");

function hashPassword(password) {
  return hash.hashSync(password, 10);
}

function comparePassword(password, hashedPassword) {
  return hash.compareSync(password, hashedPassword);
}
```

### Verification:

1. Check database directly:

```bash
sqlite3 src/Back-end/db/database.db "SELECT id, username, password_hash FROM users LIMIT 5;"
```

2. Password hashes should look like:

```
$2b$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**Expected Result**: All passwords in the database should be bcrypt hashes (starting with `$2b$10$`), never plain text.

## Additional Security Measures

### 1. HTTPS/WSS

- All connections use HTTPS/WSS in production
- Configured in docker-compose.yml

### 2. JWT Tokens

- Tokens expire after 24 hours
- Stored securely in localStorage
- Validated on every request

### 3. Input Validation

- All numeric IDs validated as positive integers
- Email format validation
- Password length requirements (min 8 chars)
- Username constraints (3-20 chars, alphanumeric + underscore)

### 4. CORS Protection

- Backend restricts origins
- Credentials required for requests

## Security Checklist

- [x] SQL Injection: Using parameterized queries everywhere
- [x] XSS: Input validation and output escaping implemented
- [x] Password Storage: Using bcrypt hashing
- [x] Input Validation: All user inputs validated
- [x] HTTPS: Enabled for all connections
- [x] JWT: Secure token-based authentication
- [x] CORS: Properly configured
- [x] Error Handling: No sensitive data in error messages
