# Authentication System Documentation

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Authentication Methods](#authentication-methods)
4. [OAuth2 Implementation](#oauth2-implementation)
5. [Two-Factor Authentication (2FA)](#two-factor-authentication-2fa)
6. [JWT Token System](#jwt-token-system)
7. [API Endpoints](#api-endpoints)
8. [Frontend Integration](#frontend-integration)
9. [Security Features](#security-features)
10. [Environment Variables](#environment-variables)

---

## Overview

The ft_transcendence application uses a multi-layered authentication system that supports:

- Traditional username/password authentication
- OAuth2 social login (Google, 42 Intra, GitHub)
- Two-Factor Authentication (2FA) with TOTP
- JWT-based session management
- Rate limiting and security headers

**Backend Stack:**

- Fastify.js web framework
- @fastify/jwt for token management
- @fastify/oauth2 for OAuth providers
- speakeasy for 2FA TOTP generation
- qrcode for 2FA QR code generation

**Frontend Stack:**

- TypeScript/TSX
- localStorage for token persistence
- Custom routing with authentication guards

---

## Architecture

### Authentication Flow Diagram

```
┌─────────────┐
│   Client    │
│  (Browser)  │
└──────┬──────┘
       │
       │ 1. Login Request
       ▼
┌─────────────────────────────────────┐
│   Backend (Fastify - Port 3000)     │
│  ┌────────────────────────────────┐ │
│  │  Authentication Middleware     │ │
│  │  (JWT Verification)            │ │
│  └────────────────────────────────┘ │
│  ┌────────────────────────────────┐ │
│  │  OAuth2 Plugins                │ │
│  │  - Google OAuth2               │ │
│  │  - 42 Intra OAuth2             │ │
│  │  - GitHub OAuth2               │ │
│  └────────────────────────────────┘ │
│  ┌────────────────────────────────┐ │
│  │  UserController                │ │
│  │  - loginUser()                 │ │
│  │  - googleLogin()               │ │
│  │  - intraLogin()                │ │
│  │  - githubLogin()               │ │
│  │  - verify2FA()                 │ │
│  └────────────────────────────────┘ │
└─────────────┬───────────────────────┘
              │
              │ 2. JWT Token
              ▼
       ┌──────────────┐
       │  localStorage │
       │  - token      │
       │  - userId     │
       └──────────────┘
```

---

## Authentication Methods

### 1. Username/Password Authentication

**Process:**

1. User submits username and password to `/auth/login`
2. Backend validates credentials against SQLite database
3. Password is hashed using bcrypt before comparison
4. If 2FA is enabled, returns `two_factor_required: true`
5. Otherwise, returns JWT token immediately

**Security Features:**

- Passwords hashed with bcrypt (10 rounds)
- Rate limiting: 20 requests per minute
- Input validation and sanitization
- Protection against timing attacks

### 2. OAuth2 Social Login

Supports three providers:

- **Google OAuth2**
- **42 Intra OAuth2**
- **GitHub OAuth2**

**Common OAuth2 Flow:**

1. User clicks social login button
2. Frontend redirects to backend OAuth endpoint
3. Backend redirects to provider's authorization page
4. User authorizes the application
5. Provider redirects back to callback URL with authorization code
6. Backend exchanges code for access token
7. Backend fetches user profile from provider
8. Backend creates or updates user in database
9. Backend generates JWT token
10. Backend redirects to frontend with token in URL fragment

### 3. Two-Factor Authentication (2FA)

Optional TOTP-based 2FA using authenticator apps (Google Authenticator, Authy, etc.)

**Features:**

- QR code generation for easy setup
- Backup codes generation (future enhancement)
- Time-based OTP with 2-step window for clock drift tolerance
- Can be enabled/disabled by user
- Required after successful password authentication

---

## OAuth2 Implementation

### Configuration (server.js)

```javascript
// Google OAuth2
fastify.register(oauth2, {
  name: "googleOAuth2",
  credentials: {
    client: {
      id: process.env.GOOGLE_CLIENT_ID,
      secret: process.env.GOOGLE_CLIENT_SECRET,
    },
    auth: oauth2.GOOGLE_CONFIGURATION,
  },
  scope: ["profile", "email"],
  startRedirectPath: "/login/auth/google",
  callbackUri: "https://localhost:3000/login/auth/google/callback",
});

// 42 Intra OAuth2
fastify.register(oauth2, {
  name: "42IntraOAuth2",
  credentials: {
    client: {
      id: process.env.INTRA_CLIENT_ID,
      secret: process.env.INTRA_CLIENT_SECRET,
    },
    auth: {
      authorizeHost: "https://api.intra.42.fr",
      authorizePath: "/oauth/authorize",
      tokenHost: "https://api.intra.42.fr",
      tokenPath: "/oauth/token",
    },
  },
  scope: ["public"],
  startRedirectPath: "/login/auth/42",
  callbackUri: "https://localhost:3000/login/auth/42/callback",
});

// GitHub OAuth2
fastify.register(oauth2, {
  name: "githubOAuth2",
  credentials: {
    client: {
      id: process.env.GITHUB_CLIENT_ID,
      secret: process.env.GITHUB_CLIENT_SECRET,
    },
    auth: oauth2.GITHUB_CONFIGURATION,
  },
  scope: ["user"],
  startRedirectPath: "/login/auth/github",
  callbackUri: "https://localhost:3000/login/auth/github/callback",
});
```

### Google OAuth2 Flow

**1. User Initiates Login:**

```typescript
// Frontend: LoginForm.tsx
<FotitoLogin
  path="/media/assets/social-icons/google-icon.svg"
  link={`${API_URL}/login/auth/google`}
/>
```

**2. Callback Handler:**

```javascript
// Backend: UserController.js - googleLogin()
async function googleLogin(request, reply) {
  // Get access token from authorization code
  const token =
    await request.server.googleOAuth2.getAccessTokenFromAuthorizationCodeFlow(
      request
    );

  // Fetch user profile from Google
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: {
      Authorization: `Bearer ${token.token.access_token}`,
    },
  });
  const profile = await res.json();

  // Sanitize data to prevent XSS
  const sanitizedName = sanitizeOAuthData(profile.name);
  const sanitizedEmail = sanitizeOAuthData(profile.email).toLowerCase();

  // Check if user exists by email
  let user = UserService.getUserByEmail(sanitizedEmail);

  if (!user) {
    // Create new user with unique username
    const uniqueUsername = generateUniqueUsername(sanitizedName);
    const randomPassword = Math.random().toString(36).slice(-8);
    user = UserService.createUser(
      uniqueUsername,
      randomPassword,
      sanitizedEmail
    );

    // Download and save profile picture
    const image = await fetch(profile.picture);
    if (image.ok) {
      const arrayBuffer = await image.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const fileName = `user_${user.id}_${Date.now()}.jpg`;
      const filePath = path.join(__dirname, "../../../uploads", fileName);
      fs.writeFileSync(filePath, buffer);
      UserService.updateUserImage(user.id, filePath);
    }
  }

  // Generate JWT token
  const jwtToken = request.server.jwt.sign(
    { id: user.id, username: user.username, role: "user" },
    { expiresIn: "7d" }
  );

  // Check if 2FA is enabled
  if (user.two_factor_enabled) {
    return reply.redirect(
      `http://localhost:5173/verify-2fa?tempUserId=${user.id}`
    );
  }

  // Redirect to frontend with token in URL fragment
  return reply.redirect(
    `http://localhost:5173/auth/callback#token=${jwtToken}&userId=${user.id}`
  );
}
```

### 42 Intra OAuth2 Flow

Similar to Google OAuth2 with different API endpoints:

**API Endpoint:**

```
https://api.intra.42.fr/v2/me
```

**Profile Fields Used:**

- `profile.login` → username
- `profile.email` → email
- `profile.image.link` → profile picture

**Key Differences:**

- Uses custom authorization/token hosts
- Different profile structure
- Username from `login` field instead of `name`

### GitHub OAuth2 Flow

**API Endpoint:**

```
https://api.github.com/user
```

**Implementation:** Similar pattern to Google and 42 Intra with GitHub-specific API calls.

### Username Generation

OAuth users may have duplicate or invalid usernames. The system handles this with `generateUniqueUsername()`:

```javascript
function generateUniqueUsername(baseUsername) {
  // Sanitize: lowercase, replace non-alphanumeric with underscores
  let username = baseUsername.toLowerCase().replace(/[^a-z0-9_]/g, "_");

  // Remove leading/trailing underscores
  username = username.replace(/^_+|_+$/g, "").replace(/_+/g, "_");

  // Pad if too short
  if (username.length < 3) {
    username = username + "_user";
  }

  // Truncate if too long (max 20 characters)
  if (username.length > 20) {
    username = username.substring(0, 20);
  }

  // Check if base username is available
  if (!UserService.getUserByUsername(username)) {
    return username;
  }

  // Append random 4-digit number if taken
  let attempts = 0;
  while (attempts < 100) {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newUsername = `${username}_${randomNum}`;
    const finalUsername =
      newUsername.length > 20 ? newUsername.substring(0, 20) : newUsername;

    if (!UserService.getUserByUsername(finalUsername)) {
      return finalUsername;
    }
    attempts++;
  }

  // Fallback: append timestamp
  const timestamp = Date.now().toString();
  const maxBaseLength = 20 - timestamp.length - 1;
  const truncatedBase = username.substring(0, maxBaseLength);
  return `${truncatedBase}_${timestamp}`;
}
```

---

## Two-Factor Authentication (2FA)

### Technology Stack

- **speakeasy:** TOTP token generation and verification
- **qrcode:** QR code generation for authenticator apps

### 2FA Setup Flow

**1. Generate Secret (Setup):**

```javascript
// Backend: 2fa.js
function generate2FASecret(username) {
  const secret = speakeasy.generateSecret({
    name: `Ft_Transcendence (${username})`,
  });
  return secret;
}

async function generate2FAQRCode(secret) {
  return await qrcode.toDataURL(secret.otpauth_url);
}
```

**2. Setup Endpoint:**

```javascript
// UserController.js - setupTwoFactorAuth()
async function setupTwoFactorAuth(request, reply) {
  const { id } = request.params;

  // Security: User can only setup their own 2FA
  if (request.user.id !== parseInt(id)) {
    throw ForbiddenError("You can only setup 2FA for your own account");
  }

  const user = UserService.getUserById(id);
  if (!user) throw NotFoundError("User not found");

  if (user.two_factor_enabled) {
    return reply.code(200).send({
      message: "2FA is already enabled for this account",
      already_enabled: true,
    });
  }

  // Generate secret and QR code WITHOUT enabling yet
  const setupData = await UserService.setupTwoFactorAuth(id);
  return reply.code(200).send(setupData);
}
```

**3. Enable 2FA (with code verification):**

```javascript
async function enableTwoFactorAuth(request, reply) {
  const { id } = request.params;
  const { code } = request.body;

  if (!code) throw ValidationError("Verification code required");

  const user = UserService.getUserById(id);
  if (!user.two_factor_secret) {
    throw ValidationError("Please setup 2FA first");
  }

  // Verify the code before enabling
  const isValid = Fa2.verify2FAToken(user.two_factor_secret, code);
  if (!isValid) throw AuthenticationError("Invalid verification code");

  // Enable 2FA
  const result = await UserService.enableTwoFactorAuth(id);
  return reply.code(201).send(result);
}
```

### 2FA Verification Flow

**Token Verification:**

```javascript
// 2fa.js
function verify2FAToken(secret, token) {
  return speakeasy.totp.verify({
    secret: secret,
    encoding: "base32",
    token: token,
    window: 2, // Allow 2 time steps (60 seconds) for clock drift
  });
}
```

**Login with 2FA:**

```javascript
async function verifyTwoFactorAuth(request, reply) {
  const { id } = request.params;
  const { token: twoFactorToken } = request.body;

  if (!twoFactorToken) throw ValidationError("2FA token required");

  const user = UserService.getUserById(id);
  if (!user.two_factor_enabled || !user.two_factor_secret) {
    throw ValidationError("2FA is not enabled for this account");
  }

  // Verify TOTP token
  const isVerified = Fa2.verify2FAToken(user.two_factor_secret, twoFactorToken);

  if (isVerified) {
    // Generate JWT token
    const jwtToken = request.server.jwt.sign(
      { id: user.id, username: user.username, role: "user" },
      { expiresIn: "7d" }
    );

    return reply.send({
      code: "VERIFIED",
      message: "Token is valid",
      token: jwtToken,
      success: true,
    });
  }

  throw AuthenticationError("Invalid 2FA token");
}
```

### 2FA Disable Flow

**Security Requirements:**

- User must provide password
- User can only disable their own 2FA

```javascript
async function disableTwoFactorAuth(request, reply) {
  const { id } = request.params;
  const { password } = request.body;

  // Security check
  if (request.user.id !== parseInt(id)) {
    throw ForbiddenError("You can only disable 2FA for your own account");
  }

  if (!password) throw ValidationError("Password required to disable 2FA");

  // Verify password before disabling
  if (!UserService.verifyUserPassword(id, password)) {
    throw AuthenticationError("Invalid password");
  }

  UserService.disableTwoFactorAuth(id);
  return reply.code(200).send({ message: "2FA disabled successfully" });
}
```

---

## JWT Token System

### Configuration

```javascript
// server.js
fastify.register(jwt, {
  secret: process.env.JWT_SECRET,
});

// Authentication decorator
fastify.decorate("authenticate", async (req, reply) => {
  await req.jwtVerify();
});
```

### Token Structure

**Payload:**

```javascript
{
  id: user.id,           // User ID (integer)
  username: user.username, // Username (string)
  role: "user",          // User role (string)
  iat: 1234567890,       // Issued at (Unix timestamp)
  exp: 1234567890        // Expiration (Unix timestamp)
}
```

**Expiration:** 7 days from issuance

### Token Generation

```javascript
const jwtToken = request.server.jwt.sign(
  { id: user.id, username: user.username, role: "user" },
  { expiresIn: "7d" }
);
```

### Token Verification (Middleware)

**Protected Routes:**

```javascript
// UserRoutes.js
fastify.get(
  "/users",
  { preHandler: [fastify.authenticate] }, // JWT verification middleware
  controller.getAllUsers
);
```

**Frontend Token Usage:**

```typescript
// Frontend: api.ts
const response = await fetch(`${API_URL}/users/${userId}`, {
  method: "GET",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
});
```

### Token Storage

**Storage Location:** `localStorage`

```typescript
// Store token after login
localStorage.setItem("token", token);
localStorage.setItem("userId", userId);

// Retrieve token for API calls
const token = localStorage.getItem("token");
```

**Security Considerations:**

- Tokens stored in localStorage are accessible to JavaScript (XSS risk)
- HTTPS is enforced to prevent token interception
- Short expiration time (7 days) limits exposure window
- Content Security Policy headers prevent XSS attacks

---

## API Endpoints

### Public Endpoints (No Authentication Required)

#### 1. Register New User

```
POST /auth/register
```

**Rate Limit:** 20 requests/minute

**Request Body:**

```json
{
  "username": "johndoe",
  "password": "securePassword123",
  "email": "john@example.com"
}
```

**Response (201):**

```json
{
  "success": true
}
```

**Errors:**

- `409 Conflict` - Username or email already exists
- `400 Bad Request` - Invalid input (validation error)

---

#### 2. Login User

```
POST /auth/login
```

**Rate Limit:** 20 requests/minute

**Request Body:**

```json
{
  "username": "johndoe",
  "password": "securePassword123"
}
```

**Response (200) - No 2FA:**

```json
{
  "id": 1,
  "username": "johndoe",
  "email": "john@example.com",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "success": true
}
```

**Response (200) - 2FA Enabled:**

```json
{
  "id": 1,
  "success": true,
  "two_factor_required": true
}
```

**Errors:**

- `401 Unauthorized` - Invalid username or password

---

#### 3. Verify 2FA

```
POST /users/:id/2fa/verify
```

**Rate Limit:** 10 requests/minute

**Request Body:**

```json
{
  "token": "123456"
}
```

**Response (200):**

```json
{
  "code": "VERIFIED",
  "message": "Token is valid",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "success": true
}
```

**Errors:**

- `401 Unauthorized` - Invalid 2FA token
- `400 Bad Request` - 2FA not enabled

---

### OAuth2 Endpoints

#### 4. Google OAuth2 Start

```
GET /login/auth/google
```

**Action:** Redirects to Google authorization page

---

#### 5. Google OAuth2 Callback

```
GET /login/auth/google/callback?code=AUTHORIZATION_CODE
```

**Rate Limit:** 10 requests/minute

**Action:**

- Exchanges code for token
- Creates/updates user
- Redirects to frontend with JWT token

**Redirect URL (Success):**

```
http://localhost:5173/auth/callback#token=JWT_TOKEN&userId=USER_ID
```

**Redirect URL (2FA Required):**

```
http://localhost:5173/verify-2fa?tempUserId=USER_ID
```

---

#### 6. 42 Intra OAuth2 Start

```
GET /login/auth/42
```

**Action:** Redirects to 42 Intra authorization page

---

#### 7. 42 Intra OAuth2 Callback

```
GET /login/auth/42/callback?code=AUTHORIZATION_CODE
```

**Rate Limit:** 10 requests/minute

**Action:** Same as Google OAuth2 callback

---

#### 8. GitHub OAuth2 Start

```
GET /login/auth/github
```

**Action:** Redirects to GitHub authorization page

---

#### 9. GitHub OAuth2 Callback

```
GET /login/auth/github/callback?code=AUTHORIZATION_CODE
```

**Rate Limit:** 10 requests/minute

**Action:** Same as Google OAuth2 callback

---

### Protected Endpoints (Authentication Required)

#### 10. Get All Users

```
GET /users
```

**Headers:**

```
Authorization: Bearer JWT_TOKEN
```

**Response (200):**

```json
[
  {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    ...
  },
  ...
]
```

---

#### 11. Get User By ID

```
GET /users/:id
```

**Headers:**

```
Authorization: Bearer JWT_TOKEN
```

**Response (200):**

```json
{
  "id": 1,
  "username": "johndoe",
  "email": "john@example.com",
  "image_url": "/uploads/user_1_1234567890.jpg",
  "two_factor_enabled": false,
  ...
}
```

**Errors:**

- `404 Not Found` - User not found
- `401 Unauthorized` - Invalid or missing token

---

#### 12. Setup 2FA (Generate QR Code)

```
GET /users/:id/2fa/setup
```

**Headers:**

```
Authorization: Bearer JWT_TOKEN
```

**Rate Limit:** 20 requests/5 minutes

**Security:** User can only setup their own 2FA

**Response (200):**

```json
{
  "secret": "JBSWY3DPEHPK3PXP",
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
  "otpauth_url": "otpauth://totp/Ft_Transcendence%20(johndoe)?secret=JBSWY3DPEHPK3PXP"
}
```

**Errors:**

- `403 Forbidden` - User trying to setup 2FA for another account
- `200 OK` - 2FA already enabled (returns `already_enabled: true`)

---

#### 13. Enable 2FA

```
POST /users/:id/2fa/enable
```

**Headers:**

```
Authorization: Bearer JWT_TOKEN
```

**Rate Limit:** 20 requests/5 minutes

**Request Body:**

```json
{
  "code": "123456"
}
```

**Response (201):**

```json
{
  "message": "2FA enabled successfully",
  "backupCodes": ["code1", "code2", ...]
}
```

**Errors:**

- `403 Forbidden` - User trying to enable 2FA for another account
- `401 Unauthorized` - Invalid verification code
- `400 Bad Request` - 2FA already enabled or not setup yet

---

#### 14. Disable 2FA

```
POST /users/:id/2fa/disable
```

**Headers:**

```
Authorization: Bearer JWT_TOKEN
```

**Rate Limit:** 10 requests/5 minutes

**Request Body:**

```json
{
  "password": "securePassword123"
}
```

**Response (200):**

```json
{
  "message": "2FA disabled successfully"
}
```

**Errors:**

- `403 Forbidden` - User trying to disable 2FA for another account
- `401 Unauthorized` - Invalid password

---

#### 15. Update Password

```
PUT /users/:id/update-password
```

**Headers:**

```
Authorization: Bearer JWT_TOKEN
```

**Rate Limit:** 5 requests/minute

**Request Body:**

```json
{
  "oldPassword": "oldPassword123",
  "newPassword": "newSecurePassword123"
}
```

**Response (200):**

```json
{
  "message": "Password updated successfully",
  "success": true
}
```

---

#### 16. Update Username

```
PUT /users/:id/update-username
```

**Headers:**

```
Authorization: Bearer JWT_TOKEN
```

**Rate Limit:** 5 requests/minute

**Request Body:**

```json
{
  "newUsername": "newusername"
}
```

**Response (200):**

```json
{
  "message": "Username updated successfully",
  "success": true
}
```

**Errors:**

- `409 Conflict` - Username already taken

---

#### 17. Update Email

```
PUT /users/:id/update-email
```

**Headers:**

```
Authorization: Bearer JWT_TOKEN
```

**Rate Limit:** 5 requests/minute

**Request Body:**

```json
{
  "newEmail": "newemail@example.com"
}
```

**Response (200):**

```json
{
  "message": "Email updated successfully",
  "success": true
}
```

**Errors:**

- `409 Conflict` - Email already taken

---

## Frontend Integration

### Authentication Check

**File:** `src/Front-end/src/checkAuth.ts`

```typescript
export async function checkAuth(): Promise<boolean> {
  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");

  if (!token || !userId) {
    clearAuth();
    return false;
  }

  // Validate token by trying to fetch user data
  try {
    const response = await fetch(`${API_URL}/users/${userId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      clearAuth();
      return false;
    }

    return true;
  } catch (error) {
    clearAuth();
    return false;
  }
}

function clearAuth(): void {
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  localStorage.removeItem("cachedUser");
  localStorage.removeItem("user");
}
```

### OAuth Callback Handler

**File:** `src/Front-end/src/components/social Login Icons/AuthCallback.tsx`

```typescript
export function OAuthCallback() {
  // Get token from URL fragment (not query params)
  const fragment = window.location.hash.substring(1);
  const params = new URLSearchParams(fragment);
  const token = params.get("token");
  const userId = params.get("userId");

  if (token && userId) {
    // Save token to localStorage
    localStorage.setItem("token", token);
    localStorage.setItem("userId", userId);

    // Redirect to dashboard
    window.location.href = "/dashboard";
  } else {
    // No token found, redirect to login
    window.location.href = "/login";
  }

  return (<div>Authenticating...</div>) as HTMLElement;
}
```

**Why URL Fragment?**

- URL fragments (#token=...) are NOT sent to the server
- Prevents token exposure in server logs
- More secure than query parameters (?token=...)

### Login Form

**File:** `src/Front-end/src/components/forms/LoginForm.tsx`

```typescript
const handleSubmit = async (e: Event) => {
  e.preventDefault();

  const username = (document.getElementById("username") as HTMLInputElement)
    .value;
  const password = (document.getElementById("Password") as HTMLInputElement)
    .value;

  if (!username || !password) {
    showError("Please fill in all fields");
    return;
  }

  try {
    await loginCallback(username, password, "login");
  } catch (error: any) {
    let errorMessage = "Login failed";

    if (error.message) {
      if (
        error.message.includes("Invalid") ||
        error.message.includes("incorrect")
      ) {
        errorMessage = "Invalid username or password";
      } else if (error.message.includes("not found")) {
        errorMessage = "Account not found. Please sign up first.";
      } else {
        errorMessage = error.message;
      }
    }

    showError(errorMessage);
  }
};
```

**Social Login Buttons:**

```tsx
<FotitoLogin
  path="/media/assets/social-icons/google-icon.svg"
  link={`${API_URL}/login/auth/google`}
/>
<FotitoLogin
  path="/media/assets/social-icons/github-icon.svg"
  link={`${API_URL}/login/auth/github`}
/>
<FotitoLogin
  path="/media/assets/social-icons/42icon.svg"
  link={`${API_URL}/login/auth/42`}
/>
```

### Protected Routes

**File:** `src/Front-end/src/router.ts`

```typescript
import { checkAuth } from "@/checkAuth";

router.on("/dashboard", async () => {
  const isAuthenticated = await checkAuth();
  if (!isAuthenticated) {
    window.location.href = "/login";
    return;
  }

  // Render dashboard
  const { DashboardPage } = await import("@/pages/DashboardPage");
  app.innerHTML = "";
  app.appendChild(DashboardPage());
});
```

### API Helper Functions

**File:** `src/Front-end/src/utils/api.ts`

```typescript
export async function apiCall(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "API call failed");
  }

  return response.json();
}
```

---

## Security Features

### 1. HTTPS Enforcement

**Backend Configuration:**

```javascript
const fastify = require("fastify")({
  logger: false,
  https: {
    key: fs.readFileSync("./certs/void-space.test-key.pem"),
    cert: fs.readFileSync("./certs/void-space.test.pem"),
  },
});
```

**Headers:**

```javascript
reply.header(
  "Strict-Transport-Security",
  "max-age=31536000; includeSubDomains"
);
```

### 2. CORS Configuration

```javascript
fastify.register(cors, {
  origin: ["http://localhost:5173", "https://localhost:5173"],
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
});
```

**Restrictions:**

- Only localhost:5173 allowed (frontend)
- Specific HTTP methods whitelisted
- Specific headers whitelisted

### 3. Content Security Policy

```javascript
reply.header(
  "Content-Security-Policy",
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src 'self' ${process.env.WS_URL || "wss://localhost:3000"}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
  ].join("; ")
);
```

**Protection Against:**

- XSS attacks
- Clickjacking
- Data injection
- Unauthorized resource loading

### 4. Rate Limiting

**Global Rate Limit:**

```javascript
fastify.register(rateLimit, {
  max: 500,
  timeWindow: "1 minute",
  skipOnError: true,
  allowList: (req) => {
    // Exempt certain endpoints
    return req.url.includes("/image") || req.url.includes("/followers");
  },
});
```

**Endpoint-Specific Limits:**

```javascript
// Login: 20 requests/minute
fastify.post(
  "/auth/login",
  {
    config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
  },
  controller.loginUser
);

// 2FA Setup: 20 requests/5 minutes
fastify.get(
  "/users/:id/2fa/setup",
  {
    config: { rateLimit: { max: 20, timeWindow: "5 minutes" } },
  },
  controller.setupTwoFactorAuth
);
```

### 5. Input Validation & Sanitization

**Username/Email Validation:**

```javascript
const { validateUserId, sanitizeText } = require("../utils/validation");

function sanitizeOAuthData(text) {
  if (!text) return text;
  // Remove HTML special characters and limit length
  return sanitizeText(text).substring(0, 50);
}
```

**User ID Validation:**

```javascript
const validation = validateUserId(id, "User ID");
if (!validation.valid) throw ValidationError(validation.error);
```

### 6. Password Security

**Hashing:**

- bcrypt algorithm
- 10 salt rounds
- Passwords never stored in plaintext

**Requirements:**

- Minimum length enforced (validation in UserService)
- Old password required for updates
- Password required to disable 2FA

### 7. 2FA Security

**Clock Drift Tolerance:**

```javascript
function verify2FAToken(secret, token) {
  return speakeasy.totp.verify({
    secret: secret,
    encoding: "base32",
    token: token,
    window: 2, // Allow 2 time steps (60 seconds) tolerance
  });
}
```

**Authorization Checks:**

```javascript
// Users can only modify their own 2FA settings
if (request.user.id !== parseInt(id)) {
  throw ForbiddenError("You can only setup 2FA for your own account");
}
```

### 8. OAuth2 Security

**State Parameter:** Prevents CSRF attacks (handled by @fastify/oauth2)

**Token Transmission:**

- Access tokens never exposed to client
- Only JWT tokens sent to frontend
- Tokens sent via URL fragment (not query params)

**Profile Data Sanitization:**

```javascript
const sanitizedName = sanitizeOAuthData(profile.name);
const sanitizedEmail = sanitizeOAuthData(profile.email).toLowerCase();
```

### 9. JWT Security

**Secret Management:**

```javascript
if (!process.env.JWT_SECRET) {
  console.error("FATAL ERROR: JWT_SECRET is not defined!");
  process.exit(1);
}
```

**Short Expiration:**

- 7-day expiration limits exposure window
- Forces periodic re-authentication

**Signature Verification:**

```javascript
fastify.decorate("authenticate", async (req, reply) => {
  await req.jwtVerify(); // Verifies signature and expiration
});
```

---

## Environment Variables

### Required Variables

Create a `.env` file in `/home/ilyas/ft_transcendence/src/Back-end/`:

```bash
# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Google OAuth2
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# 42 Intra OAuth2
INTRA_CLIENT_ID=your-42-intra-client-id
INTRA_CLIENT_SECRET=your-42-intra-client-secret

# GitHub OAuth2
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# WebSocket Configuration (optional)
WS_URL=wss://localhost:3000
```

### Obtaining OAuth2 Credentials

#### Google OAuth2

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable "Google+ API"
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client ID"
5. Application type: "Web application"
6. Authorized redirect URIs:
   - `https://localhost:3000/login/auth/google/callback`
7. Copy Client ID and Client Secret

#### 42 Intra OAuth2

1. Go to [42 Intra API](https://profile.intra.42.fr/oauth/applications)
2. Create new application
3. Redirect URI:
   - `https://localhost:3000/login/auth/42/callback`
4. Scopes: `public`
5. Copy UID (Client ID) and Secret (Client Secret)

#### GitHub OAuth2

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Authorization callback URL:
   - `https://localhost:3000/login/auth/github/callback`
4. Copy Client ID and generate Client Secret

### Security Best Practices

1. **Never commit .env file to version control**

   ```bash
   # Add to .gitignore
   .env
   ```

2. **Use strong, random JWT_SECRET**

   ```bash
   # Generate secure random secret
   openssl rand -base64 32
   ```

3. **Rotate secrets regularly** (every 90 days recommended)

4. **Use different secrets for development/production**

5. **Limit OAuth2 redirect URIs** to exact URLs only

---

## Database Schema

### Users Table

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  image_url TEXT,
  bio TEXT,
  social_links TEXT, -- JSON string
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  two_factor_enabled BOOLEAN DEFAULT 0,
  two_factor_secret TEXT,
  pong_matches_played INTEGER DEFAULT 0,
  pong_matches_won INTEGER DEFAULT 0,
  scores_count INTEGER DEFAULT 0,
  tournament_wins INTEGER DEFAULT 0
);
```

**2FA Fields:**

- `two_factor_enabled`: Boolean flag indicating if 2FA is active
- `two_factor_secret`: Base32-encoded secret for TOTP generation

---

## Testing Authentication

### Manual Testing Steps

**1. Test Username/Password Login:**

```bash
curl -X POST https://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "password": "password123"}' \
  -k
```

**2. Test Protected Endpoint:**

```bash
curl -X GET https://localhost:3000/users/1 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -k
```

**3. Test OAuth2 Flow:**

- Navigate to `https://localhost:3000/login/auth/google`
- Complete Google authorization
- Verify redirect to frontend with token

**4. Test 2FA Setup:**

```bash
# Generate QR code
curl -X GET https://localhost:3000/users/1/2fa/setup \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -k

# Enable 2FA with code from authenticator app
curl -X POST https://localhost:3000/users/1/2fa/enable \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"code": "123456"}' \
  -k
```

**5. Test 2FA Login:**

```bash
# Step 1: Login (returns two_factor_required: true)
curl -X POST https://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "password": "password123"}' \
  -k

# Step 2: Verify 2FA code
curl -X POST https://localhost:3000/users/1/2fa/verify \
  -H "Content-Type: application/json" \
  -d '{"token": "123456"}' \
  -k
```

### Common Issues & Solutions

#### Issue: JWT_SECRET not defined

```
FATAL ERROR: JWT_SECRET is not defined in environment variables!
```

**Solution:** Add JWT_SECRET to `.env` file

---

#### Issue: OAuth2 redirect URI mismatch

```
Error: redirect_uri_mismatch
```

**Solution:** Ensure redirect URI in OAuth provider settings matches exactly:

- Google: `https://localhost:3000/login/auth/google/callback`
- 42 Intra: `https://localhost:3000/login/auth/42/callback`
- GitHub: `https://localhost:3000/login/auth/github/callback`

---

#### Issue: 2FA token always invalid

```
401 Unauthorized: Invalid 2FA token
```

**Possible Causes:**

1. **Clock drift:** Server and authenticator app clocks out of sync
   - **Solution:** Sync server time with NTP
2. **Wrong secret:** Secret not properly saved or retrieved
   - **Solution:** Check database `two_factor_secret` field
3. **Encoding issue:** Secret encoding mismatch
   - **Solution:** Verify secret is Base32 encoded

---

#### Issue: CORS errors in browser console

```
Access to fetch has been blocked by CORS policy
```

**Solution:** Verify CORS origin in server.js includes your frontend URL

---

## Conclusion

The ft_transcendence authentication system provides a robust, multi-layered security approach with:

✅ **Multiple authentication methods** (password, OAuth2, 2FA)  
✅ **Industry-standard security practices** (HTTPS, JWT, bcrypt)  
✅ **Protection against common attacks** (XSS, CSRF, injection)  
✅ **Rate limiting** to prevent brute force attacks  
✅ **Flexible OAuth2 integration** with major providers  
✅ **Optional 2FA** for enhanced security

**Key Files to Reference:**

- Backend: [server.js](src/Back-end/server.js)
- Routes: [UserRoutes.js](src/Back-end/routes/UserRoutes.js)
- Controllers: [UserController.js](src/Back-end/controllers/UserController.js)
- 2FA Utils: [2fa.js](src/Back-end/utils/2fa.js)
- Frontend Auth Check: [checkAuth.ts](src/Front-end/src/checkAuth.ts)
- OAuth Callback: [AuthCallback.tsx](src/Front-end/src/components/social Login Icons/AuthCallback.tsx)

For additional support or questions, refer to the [Fastify documentation](https://www.fastify.io/), [@fastify/oauth2 documentation](https://github.com/fastify/fastify-oauth2), and [speakeasy documentation](https://github.com/speakeasyjs/speakeasy).
