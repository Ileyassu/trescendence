# 🎮 ft_transcendence - Frontend

> A modern, framework-free Single Page Application (SPA) built with enhanced TypeScript and a custom JSX runtime.

## 📋 Table of Contents

- [Overview](#overview)
- [Project Requirements Compliance](#project-requirements-compliance)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Features](#features)
- [Project Structure](#project-structure)
- [Custom JSX Runtime](#custom-jsx-runtime)
- [Custom Router](#custom-router)
- [API Layer](#api-layer)
- [Components](#components)
- [Pages](#pages)
- [Styling](#styling)
- [Authentication Flow](#authentication-flow)
- [Getting Started](#getting-started)

---

## 🎯 Overview

This is the frontend for **ft_transcendence**, a web application that allows users to play the classic Pong game online. The project adheres to the 42 School subject requirements by implementing a **framework-free SPA** using only **TypeScript** with a custom JSX runtime as an enhancement.

The frontend provides:

- User authentication (local + OAuth with Google, GitHub, 42)
- User profile management
- Real-time Pong game interface
- Leaderboard and statistics
- Friend/follower system
- Modern, responsive UI with dark space theme

---

## ✅ Project Requirements Compliance

| Requirement                     | Status | Implementation                                               |
| ------------------------------- | ------ | ------------------------------------------------------------ |
| **No Frontend Frameworks**      | ✅     | Custom JSX runtime (`jsx-runtime.ts`) - no React/Vue/Angular |
| **TypeScript Base Code**        | ✅     | 100% TypeScript with strict mode enabled                     |
| **Single Page Application**     | ✅     | Custom Router with browser history API                       |
| **Back/Forward Buttons**        | ✅     | `popstate` event handling in Router                          |
| **Firefox Compatible**          | ✅     | Standard Web APIs used                                       |
| **Tailwind CSS (Minor Module)** | ✅     | Tailwind v4 for styling                                      |
| **HTTPS Connection**            | ✅     | Configured for `https://localhost:3000`                      |
| **Form Validation**             | ✅     | Client-side validation in forms                              |
| **No Unhandled Errors**         | ✅     | Try-catch blocks and error handling throughout               |

### Key Compliance Note

> **No frameworks used!** The JSX syntax is handled by a lightweight **custom runtime** (`jsx-runtime.ts`) that transforms JSX into native DOM elements. This is **not React** - it's a custom implementation that provides syntactic sugar for DOM manipulation.

---

## 🛠 Technology Stack

| Technology             | Purpose                 | Why Allowed                               |
| ---------------------- | ----------------------- | ----------------------------------------- |
| **TypeScript**         | Type-safe JavaScript    | ✅ Required by subject                    |
| **Tailwind CSS**       | Utility-first CSS       | ✅ Minor module: frontend toolkit         |
| **Vite**               | Build tool & dev server | ✅ Build tool, not a framework            |
| **Lucide Icons**       | Icon library            | ✅ Small utility library for icons        |
| **Custom JSX Runtime** | DOM manipulation        | ✅ Custom implementation, not a framework |
| **Custom Router**      | SPA navigation          | ✅ Custom implementation                  |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser                                   │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐         │
│  │   Router    │───▶│   Pages     │───▶│ Components  │         │
│  │ (router.ts) │    │  (*.tsx)    │    │  (*.tsx)    │         │
│  └─────────────┘    └─────────────┘    └─────────────┘         │
│         │                  │                  │                 │
│         ▼                  ▼                  ▼                 │
│  ┌─────────────────────────────────────────────────┐           │
│  │              Custom JSX Runtime                  │           │
│  │            (jsx-runtime.ts)                      │           │
│  └─────────────────────────────────────────────────┘           │
│                          │                                      │
│                          ▼                                      │
│  ┌─────────────────────────────────────────────────┐           │
│  │              Native DOM API                      │           │
│  └─────────────────────────────────────────────────┘           │
├─────────────────────────────────────────────────────────────────┤
│  API Layer (api.ts) ◀──────────▶ Backend (Node.js/Fastify)     │
└─────────────────────────────────────────────────────────────────┘
```

---

## ✨ Features

### 🔐 Authentication

- **Local Login/Signup** with username, email, password
- **OAuth Integration** with Google, GitHub, and 42
- **JWT Token** management in localStorage
- **2FA Support** (Two-Factor Authentication ready)
- **Protected Routes** via `requireAuth()` guard

### 👤 User Management

- Profile viewing and editing
- Avatar upload with image preview
- Bio, username, email updates
- Password change functionality
- Followers/Following system

### 🎮 Pong Game

- Game canvas placeholder (ready for game logic integration)
- Player score tracking
- Game timer
- Start/Pause/Reset controls
- Keyboard controls support (W/S, Arrow keys, Space)
- Game rules display

### 📊 Leaderboard

- Full player rankings table
- Stats cards (Total Players, Active Players, Total Matches, Top Score)
- Top Champions display
- Real-time data from API

### 🎨 UI/UX

- Dark space theme with animated grid background
- Glassmorphism effects with backdrop blur
- Responsive sidebar navigation
- Profile dropdown menu
- Notification system (bell icon with badge)
- Search users functionality
- Loading states and error handling

---

## 📁 Project Structure

```
src/Front-end/
├── index.html              # Entry HTML file
├── package.json            # Dependencies & scripts
├── tsconfig.json           # TypeScript configuration
├── vite.config.ts          # Vite build configuration
├── tailwind.config.js      # Tailwind CSS configuration
│
├── public/                 # Static assets
│   └── media/
│       ├── assets/         # Icons, social icons
│       ├── avatar/         # User avatars
│       └── logo/           # App logo
│
└── src/
    ├── main.tsx            # App entry point & route definitions
    ├── router.ts           # Custom SPA router (207 lines)
    ├── jsx-runtime.ts      # Custom JSX runtime (38 lines)
    ├── config.ts           # API URL configuration
    ├── checkAuth.ts        # Auth check utility
    ├── requiredAuth.ts     # Route protection guard
    │
    ├── components/         # Reusable UI components
    │   ├── Header.tsx      # Landing page header
    │   ├── footer.tsx      # Landing page footer
    │   ├── BgContainer.tsx # Hero background
    │   ├── forms/          # Login & Signup forms
    │   │   ├── LoginForm.tsx
    │   │   ├── SignupForm.tsx
    │   │   ├── LoginBtn.tsx
    │   │   └── SignUpBtn.tsx
    │   ├── afterLogin/     # Authenticated user components
    │   │   ├── Header.tsx          # Dashboard header with search
    │   │   ├── Sidebar.tsx         # Navigation sidebar
    │   │   ├── ProfileIcon.tsx     # User profile dropdown
    │   │   ├── WelcomeCard.tsx     # Dashboard welcome slider
    │   │   ├── LeaderboardTable.tsx # Rankings table
    │   │   ├── StatsCard.tsx       # Statistics card
    │   │   ├── TopChampionsCard.tsx # Top players display
    │   │   ├── NotificationDropdown.tsx # Notifications
    │   │   └── Logout.tsx          # Logout functionality
    │   └── social Login Icons/
    │       ├── AuthCallback.tsx    # OAuth callback handler
    │       └── fotitoLogin.tsx     # OAuth button component
    │
    ├── pages/              # Page components
    │   ├── HomePage.tsx    # Landing page
    │   ├── LoginPage.tsx   # Login page
    │   ├── SignupPage.tsx  # Registration page
    │   ├── Dashboard.tsx   # Main dashboard
    │   ├── Profile.tsx     # User profile page
    │   ├── ProfileSettings.tsx # Settings page
    │   ├── Leaderboard.tsx # Leaderboard page
    │   ├── PongGame.tsx    # Game page
    │   └── UserProfile.tsx # View other users' profiles
    │
    ├── utils/
    │   └── api.ts          # API client with caching & rate limiting
    │
    └── styles/
        └── index.css       # Global styles & Tailwind imports
```

---

## ⚙️ Custom JSX Runtime

The heart of the "enhanced TypeScript" approach. Located at `src/jsx-runtime.ts`:

```typescript
export const jsx = {
  component(
    component: string | ((props: any) => HTMLElement),
    props: any,
    ...children: any[]
  ) {
    // If component is a function, call it (functional component)
    if (typeof component === "function") return component(props);

    // Otherwise, create a DOM element
    const el = document.createElement(component);

    // Handle props/attributes
    for (const [key, val] of Object.entries(props)) {
      if (key === "className") {
        el.setAttribute("class", String(val));
      } else if (key.startsWith("on") && typeof val === "function") {
        // Event handlers (onClick, onSubmit, etc.)
        el.addEventListener(key.substring(2).toLowerCase(), val);
      } else {
        el.setAttribute(key, String(val));
      }
    }

    // Append children
    props.children.forEach((child) =>
      el.append(child instanceof Node ? child : document.createTextNode(child))
    );

    return el;
  },
};
```

### How It Works

1. **Write JSX:**

   ```tsx
   <div className="container" onClick={handleClick}>
     Hello
   </div>
   ```

2. **Vite/ESBuild transforms it to:**

   ```javascript
   jsx.component(
     "div",
     { className: "container", onClick: handleClick },
     "Hello"
   );
   ```

3. **The runtime creates a real DOM element:**
   ```javascript
   document.createElement("div"); // with class and event listener attached
   ```

---

## 🧭 Custom Router

The SPA router (`src/router.ts`) provides:

### Features

- **Route Registration** - Map URL paths to component functions
- **Navigation** - Programmatic navigation without page reload
- **Browser History** - Back/forward button support
- **Link Interception** - Automatically intercepts `<a>` tag clicks
- **404 Handling** - Custom not-found page support
- **Path Normalization** - Handles trailing slashes consistently

### Usage

```typescript
// main.tsx
const router = new Router("app");

// Register routes
router.addRoute("/", HomePage);
router.addRoute("/login", LoginPage);
router.addRoute("/dashboard", Dashboard);

// Start the router
router.start();
```

### Link Navigation

```tsx
// Links work automatically (no special component needed)
<a href="/dashboard">Go to Dashboard</a>
```

---

## 🌐 API Layer

Located at `src/utils/api.ts`, provides a comprehensive API client:

### Features

- **Caching Layer** - 30-second cache for API responses
- **Rate Limiting** - Minimum 1 second between same requests
- **Auth Headers** - Automatic JWT token injection
- **Error Handling** - Consistent error responses
- **TypeScript Interfaces** - Full type safety

### Key Functions

| Function               | Description                   |
| ---------------------- | ----------------------------- |
| `login()`              | Authenticate user             |
| `register()`           | Create new account            |
| `getCurrentUser()`     | Get logged-in user data       |
| `getUserById()`        | Fetch user by ID              |
| `getAllUsers()`        | Get all users for leaderboard |
| `updateUserImage()`    | Upload avatar                 |
| `updateUserBio()`      | Update bio                    |
| `updateUserPassword()` | Change password               |
| `followUser()`         | Follow another user           |
| `unfollowUser()`       | Unfollow user                 |
| `searchUsers()`        | Search users by username      |

### Caching Example

```typescript
// First call: Fetches from API
const users = await getAllUsers();

// Second call within 30s: Returns cached data
const users2 = await getAllUsers(); // No API request!
```

---

## 🧩 Components

### Landing Page Components

| Component        | Description                                  |
| ---------------- | -------------------------------------------- |
| `Header`         | Navigation bar with logo, signup/login links |
| `HeroBackground` | Animated background with grid pattern        |
| `Footer`         | Site footer                                  |

### Authenticated Components

| Component              | Description                                 |
| ---------------------- | ------------------------------------------- |
| `Sidebar`              | Left navigation with menu items             |
| `Header`               | Top bar with search, notifications, profile |
| `ProfileIcon`          | User avatar with dropdown menu              |
| `WelcomeCard`          | Dashboard slider with welcome message       |
| `StatsCard`            | Display statistics with icons               |
| `LeaderboardTable`     | Full rankings table                         |
| `TopChampionsCard`     | Top 3 players showcase                      |
| `NotificationDropdown` | Notification list                           |

### Form Components

| Component     | Description                        |
| ------------- | ---------------------------------- |
| `LoginForm`   | Username/password login with OAuth |
| `SignupForm`  | Registration form with validation  |
| `FotitoLogin` | OAuth provider button              |

---

## 📄 Pages

| Page              | Route            | Description                        |
| ----------------- | ---------------- | ---------------------------------- |
| `HomePage`        | `/`, `/home`     | Landing page with hero section     |
| `LoginPage`       | `/login`         | User login                         |
| `SignupPage`      | `/signup`        | User registration                  |
| `Dashboard`       | `/dashboard`     | Main dashboard (protected)         |
| `Profile`         | `/profile`       | Current user's profile (protected) |
| `ProfileSettings` | `/settings`      | Account settings (protected)       |
| `Leaderboard`     | `/leaderboard`   | Player rankings                    |
| `PongGame`        | `/game`          | Pong game interface (protected)    |
| `OAuthCallback`   | `/auth/callback` | OAuth return handler               |

---

## 🎨 Styling

### Tailwind CSS Configuration

```css
/* src/styles/index.css */
@import "tailwindcss";

@theme {
  --color-primary: #00d9ff; /* Cyan accent */
  --color-secondary: #f0f0f0; /* Light text */
  --color-primary-background: #000000;
  --color-secondary-background: #121212;
  --color-primary-text: #1d1d1d;
  --color-secondary-text: #878787;
}
```

### Design System

- **Primary Color:** Cyan (`#00d9ff`)
- **Background:** Dark/Black theme
- **Font:** Poppins (Google Fonts)
- **Effects:** Glassmorphism, backdrop blur, animated grid
- **Icons:** Lucide icons library

---

## 🔐 Authentication Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Authentication Flow                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────┐   Submit    ┌─────────────┐   JWT Token       │
│  │  Login   │────────────▶│   Backend   │──────────────┐    │
│  │  Form    │             │  /auth/login│              │    │
│  └──────────┘             └─────────────┘              │    │
│                                                        ▼    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                   localStorage                        │  │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────────┐  │  │
│  │  │   token    │  │   userId   │  │  cachedUser    │  │  │
│  │  └────────────┘  └────────────┘  └────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
│                           │                                  │
│                           ▼                                  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │               Protected Route Access                  │  │
│  │   checkAuth() → Validates token → Allow/Redirect     │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### OAuth Flow (Google/GitHub/42)

1. User clicks OAuth button
2. Redirected to provider (e.g., `https://localhost:3000/login/auth/google`)
3. After authentication, redirected to `/auth/callback?token=...`
4. `OAuthCallback` component extracts token and stores it
5. User redirected to `/dashboard`

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn

### Installation

```bash
# Navigate to frontend directory
cd src/Front-end

# Install dependencies
npm install

# Start development server
npm run dev
```

### Available Scripts

| Script    | Command             | Description                         |
| --------- | ------------------- | ----------------------------------- |
| `dev`     | `vite`              | Start dev server with HMR           |
| `build`   | `tsc && vite build` | Type-check and build for production |
| `preview` | `vite preview`      | Preview production build            |

### Docker

The project is designed to run in Docker. From the root directory:

```bash
# Build and run with docker-compose
cd src
docker-compose up --build
```

---

## 📚 Additional Documentation

- [ROUTER_README.md](./ROUTER_README.md) - Detailed router documentation
- [JSX_EXPLAINED.md](./JSX_EXPLAINED.md) - Custom JSX runtime explanation
- [PROFILE_README.md](./PROFILE_README.md) - Profile component documentation

---

## 👥 Authors

- **26TOXIC26** & **Nero**

---

## 📝 License

This project is part of the 42 School curriculum.

---

_© 2026 VOID SPACE - ft_transcendence_
