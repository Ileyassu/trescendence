# Frontend Architecture Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Core Technologies](#core-technologies)
3. [Project Structure](#project-structure)
4. [Vite Build Tool](#vite-build-tool)
5. [TSX/JSX Implementation](#tsxjsx-implementation)
6. [Custom Routing System](#custom-routing-system)
7. [Application Entry Point](#application-entry-point)
8. [Development Workflow](#development-workflow)

---

## Project Overview

This is a **Single Page Application (SPA)** built from scratch using **vanilla TypeScript** with **TSX syntax** support. Unlike traditional frameworks (React, Vue, Angular), this project implements its own:
- Custom JSX runtime for DOM manipulation
- Client-side routing system
- Component architecture
- Build pipeline using Vite

**Key Philosophy**: Direct DOM manipulation with modern syntax (TSX) without the overhead of virtual DOM libraries.

---

## Core Technologies

### Technology Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| **TypeScript** | ~5.9.3 | Type-safe development |
| **Vite** | ^7.1.7 | Build tool and dev server |
| **Tailwind CSS** | ^4.1.16 | Utility-first styling |
| **Lucide** | ^0.552.0 | Icon library |
| **Babylon.js** | ^7.41.1 | 3D game engine (Pong) |

### Why These Technologies?

1. **TypeScript**: Provides type safety, better IDE support, and catches errors at compile time
2. **Vite**: Lightning-fast development server with Hot Module Replacement (HMR)
3. **Tailwind CSS**: Rapid UI development with utility classes
4. **No Framework**: Full control over the DOM and application lifecycle

---

## Project Structure

```
Front-end/
├── index.html                 # Entry HTML file
├── package.json              # Dependencies and scripts
├── vite.config.ts            # Vite configuration
├── tsconfig.json             # TypeScript configuration
├── tailwind.config.js        # Tailwind CSS configuration
├── public/                   # Static assets
│   └── media/
│       ├── assets/
│       ├── avatar/
│       └── logo/
└── src/
    ├── main.tsx              # Application entry point
    ├── router.ts             # Custom routing system
    ├── jsx-runtime.ts        # Custom JSX implementation
    ├── config.ts             # App configuration
    ├── checkAuth.ts          # Authentication checker
    ├── requiredAuth.ts       # Auth middleware
    ├── components/           # Reusable UI components
    │   ├── Header.tsx
    │   ├── Footer.tsx
    │   ├── afterLogin/       # Protected components
    │   ├── forms/            # Form components
    │   └── social Login Icons/
    ├── pages/                # Page components
    │   ├── HomePage.tsx
    │   ├── LoginPage.tsx
    │   ├── Dashboard.tsx
    │   ├── PongGame.tsx
    │   └── ...
    ├── hooks/                # Custom hooks/utilities
    ├── pong/                 # Pong game logic
    ├── styles/               # CSS styles
    └── utils/                # Utility functions
```

---

## Vite Build Tool

### What is Vite?

**Vite** (French for "fast") is a modern build tool that provides:
- ⚡ **Instant Server Start**: Uses native ES modules
- 🔥 **Hot Module Replacement**: Updates code without full reload
- 📦 **Optimized Builds**: Uses Rollup for production
- 🎯 **TypeScript Support**: Built-in, no extra config needed

### How Vite Works in Our Project

#### Development Mode (`npm run dev`)

```
┌─────────────────────────────────────────────────────────────┐
│                    Development Flow                         │
└─────────────────────────────────────────────────────────────┘

  1. Start Vite Dev Server (Port 5173)
           ↓
  2. Load index.html
           ↓
  3. Browser requests /src/main.tsx
           ↓
  4. Vite transforms TSX → JS on-the-fly
           ↓
  5. Browser executes JavaScript
           ↓
  6. DOM is rendered
           ↓
  7. Hot Module Replacement watches for changes
```

**Key Features in Dev Mode**:
- **No bundling**: Each file is served individually
- **Native ES modules**: Modern browsers understand `import/export`
- **Instant updates**: Only reloads changed modules

#### Production Mode (`npm run build`)

```
┌─────────────────────────────────────────────────────────────┐
│                    Production Build                          │
└─────────────────────────────────────────────────────────────┘

  1. TypeScript Compiler checks types
           ↓
  2. Vite bundles all files with Rollup
           ↓
  3. Code is minified and optimized
           ↓
  4. Output: dist/ folder
           ↓
  5. Ready to deploy!
```

### Vite Configuration (`vite.config.ts`)

```typescript
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/postcss";

export default defineConfig({
  // Development server configuration
  server: {
    host: "0.0.0.0",        // Listen on all network interfaces (Docker)
    port: 5173,             // Dev server port
    strictPort: true,       // Fail if port is in use
  },
  
  // Path aliases
  resolve: {
    alias: {
      "@": "/src",          // @/components = /src/components
    },
  },

  // ESBuild JSX transformation
  esbuild: {
    jsx: "transform",                           // Transform JSX
    jsxDev: false,                             // Production mode
    jsxImportSource: "@",                      // Import from @/
    jsxInject: `import { jsx } from '@/jsx-runtime'`,  // Auto-import
    jsxFactory: "jsx.component",               // Custom factory
  },
  
  // CSS processing with Tailwind
  css: {
    postcss: {
      plugins: [tailwindcss],
    },
  },
});
```

**What Each Setting Does**:

1. **`server.host: "0.0.0.0"`**: Allows Docker container to accept connections from outside
2. **`resolve.alias`**: Lets you write `@/components` instead of `../../../components`
3. **`esbuild.jsx`**: Transforms TSX syntax into JavaScript function calls
4. **`esbuild.jsxFactory`**: Uses our custom `jsx.component()` function
5. **`css.postcss`**: Processes Tailwind CSS utilities

---

## TSX/JSX Implementation

### How We Enabled TSX

TSX (TypeScript + JSX) is enabled through a combination of:
1. TypeScript configuration
2. Vite/ESBuild transformation
3. Custom JSX runtime

### Step 1: TypeScript Configuration (`tsconfig.json`)

```json
{
  "compilerOptions": {
    "jsx": "preserve",              // Keep JSX as-is for Vite
    "jsxImportSource": "@",         // Import JSX from @/ (our src/)
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]              // Path alias
    }
  }
}
```

### Step 2: Custom JSX Runtime (`jsx-runtime.ts`)

This is the **heart** of our TSX implementation. It converts JSX syntax into real DOM elements.

```typescript
declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: any;  // Allow all HTML elements
    }
  }
}

export const jsx = {
  component(
    component: string | ((props: any) => HTMLElement),
    props: any,
    ...children: any[]
  ) {
    // 1. Prepare props
    if (!props) props = {};
    props.children = children.flat();

    // 2. If component is a function, call it (functional component)
    if (typeof component === "function") {
      return component(props);
    }

    // 3. Create DOM element (string tag like "div", "button")
    const el = document.createElement(component);
    
    // 4. Set attributes
    for (const [key, val] of Object.entries(props)) {
      if (key === "children") continue;
      
      if (key === "className") {
        el.setAttribute("class", String(val));
      } else if (key.startsWith("on") && typeof val === "function") {
        // Event handlers (onClick, onSubmit, etc.)
        const eventName = key.substring(2).toLowerCase();
        el.addEventListener(eventName, val as EventListener);
      } else {
        el.setAttribute(key, String(val));
      }
    }

    // 5. Append children
    props.children.forEach((child: any) =>
      el.append(child instanceof Node ? child : document.createTextNode(child))
    );

    return el;  // Return actual DOM element
  },
};
```

### How TSX Transformation Works

**Your code**:
```tsx
function Button() {
  return <button className="btn" onClick={() => alert('Hi')}>Click Me</button>;
}
```

**After Vite transformation**:
```javascript
import { jsx } from '@/jsx-runtime';

function Button() {
  return jsx.component(
    "button",
    { 
      className: "btn", 
      onClick: () => alert('Hi') 
    },
    "Click Me"
  );
}
```

**Result**: A real DOM button element with event listener attached!

### TSX Component Examples

#### Simple Component
```tsx
export function HelloWorld() {
  return <div class="text-white">Hello World</div>;
}
```

#### Component with Props
```tsx
export function Card({ title, content }: { title: string; content: string }) {
  return (
    <div class="card">
      <h2>{title}</h2>
      <p>{content}</p>
    </div>
  );
}

// Usage
<Card title="Welcome" content="This is a card" />
```

#### Component with Events
```tsx
export function Counter() {
  let count = 0;
  const button = (
    <button onClick={() => {
      count++;
      span.textContent = String(count);
    }}>
      Increment
    </button>
  ) as HTMLButtonElement;
  
  const span = <span>0</span> as HTMLSpanElement;
  
  return (
    <div>
      {span}
      {button}
    </div>
  );
}
```

---

## Custom Routing System

### Why Build Our Own Router?

Instead of using libraries like React Router, we built a lightweight custom router that:
- ✅ Handles client-side navigation (no page reloads)
- ✅ Updates browser URL and history
- ✅ Supports browser back/forward buttons
- ✅ Intercepts link clicks automatically
- ✅ Under 200 lines of code!

### Router Architecture (`router.ts`)

```typescript
export class Router {
  private routes: Map<string, () => HTMLElement> = new Map();
  private container: HTMLElement;
  private notFoundComponent: () => HTMLElement;

  constructor(containerId: string) {
    // Find the container element
    const el = document.getElementById(containerId);
    if (!el) throw new Error(`Element #${containerId} not found`);
    
    this.container = el;
    
    // Listen for browser back/forward button
    window.addEventListener('popstate', () => {
      this.loadPage(window.location.pathname);
    });
  }
```

### Key Router Features

#### 1. Route Registration

```typescript
addRoute(path: string, component: () => HTMLElement) {
  const normalizedPath = this.normalizePath(path);
  this.routes.set(normalizedPath, component);
}
```

**Usage**:
```typescript
router.addRoute('/', HomePage);
router.addRoute('/login', LoginPage);
router.addRoute('/dashboard', Dashboard);
```

#### 2. Navigation

```typescript
navigate(path: string) {
  const normalizedPath = this.normalizePath(path);
  
  // Update URL without reload
  window.history.pushState({}, '', normalizedPath);
  
  // Render the page
  this.loadPage(normalizedPath);
}
```

#### 3. Link Interception

The router automatically intercepts `<a>` tag clicks:

```typescript
start() {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const anchor = target.closest('a') as HTMLAnchorElement;
    
    if (!anchor) return;
    
    const href = anchor.getAttribute('href');
    
    // Ignore external links, downloads, etc.
    if (
      !href ||
      anchor.target ||
      href.startsWith('http') ||
      href.startsWith('#')
    ) {
      return;
    }
    
    // Prevent default and use router
    e.preventDefault();
    this.navigate(href);
  });
  
  // Load initial page
  this.loadPage(window.location.pathname);
}
```

**What this means**: Any `<a href="/about">` link will navigate without page reload!

#### 4. Page Loading

```typescript
private loadPage(path: string) {
  const normalizedPath = this.normalizePath(path);
  const component = this.routes.get(normalizedPath);
  
  // Clear current content
  this.container.innerHTML = '';
  
  // Render component or 404
  if (component) {
    this.container.append(component());
  } else {
    this.container.append(this.notFoundComponent());
  }
}
```

### Router Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Router Workflow                          │
└─────────────────────────────────────────────────────────────┘

User clicks <a href="/dashboard">
         ↓
Router intercepts click event
         ↓
Prevent default browser navigation
         ↓
Update URL: window.history.pushState()
         ↓
Look up component: routes.get("/dashboard")
         ↓
Clear container: container.innerHTML = ''
         ↓
Render component: container.append(Dashboard())
         ↓
✅ Page changed without reload!
```

---

## Application Entry Point

### HTML Entry (`index.html`)

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/png" href="/media/logo/icon.png" />
    <link rel="stylesheet" href="src/styles/all.min.css">
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Void Space</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**Key Points**:
- `<div id="app">`: Where the entire application renders
- `type="module"`: Enables ES6 module syntax
- `src="/src/main.tsx"`: Vite processes this file

### JavaScript Entry (`main.tsx`)

```typescript
import { Router } from "./router";
import { SignupPage } from "./pages/SignupPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { Dashboard } from "./pages/Dashboard";
// ... more imports

// Initialize router
const router = new Router("app");

// Register all routes
router.addRoute("/", HomePage);
router.addRoute("/home", HomePage);
router.addRoute("login", LoginPage);
router.addRoute("/signup", SignupPage);
router.addRoute("/dashboard", Dashboard);
router.addRoute("/profile", Profile);
router.addRoute("/game", PongGame);
router.addRoute("/chat", Chat);
// ... more routes

// Make router globally accessible
(window as any).__router = router;

// Start the router (enables navigation)
router.start();

// Initialize global services
checkAndInitChatService();           // WebSocket for chat
initTournamentNotificationHandler(); // Tournament notifications

// Re-check services on navigation
window.addEventListener("popstate", () => {
  checkAndInitChatService();
});

// Cleanup on page unload
window.addEventListener("beforeunload", () => {
  disconnectGlobalChatService();
  cleanupBlobUrls();
});
```

### Application Bootstrap Flow

```
┌─────────────────────────────────────────────────────────────┐
│              Application Initialization                      │
└─────────────────────────────────────────────────────────────┘

1. Browser loads index.html
         ↓
2. Loads main.tsx (Vite transforms it)
         ↓
3. Create Router instance
         ↓
4. Register all routes (pages)
         ↓
5. Call router.start()
         ↓
6. Router intercepts all link clicks
         ↓
7. Load initial page based on URL
         ↓
8. Initialize global services (Chat, Notifications)
         ↓
✅ Application is ready!
```

---

## Development Workflow

### Starting Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Server starts at http://localhost:5173
```

### Hot Module Replacement (HMR)

When you save a file:

```
1. Vite detects file change
         ↓
2. Re-transforms the changed file
         ↓
3. Sends update to browser via WebSocket
         ↓
4. Browser hot-swaps the module
         ↓
5. Page updates WITHOUT full reload!
         ↓
✅ Your changes appear instantly
```

**What gets preserved**:
- Application state
- Form inputs
- Scroll position
- WebSocket connections

### Building for Production

```bash
# Build production bundle
npm run build

# Output: dist/ folder
```

**Build process**:
1. TypeScript compiler checks all types
2. Vite bundles all files with Rollup
3. Minifies JavaScript and CSS
4. Optimizes images and assets
5. Generates `dist/` folder ready for deployment

### Docker Integration

The frontend runs in a Docker container:

```dockerfile
# Development mode
FROM node:alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
CMD ["npm", "run", "dev"]
```

**Vite configuration for Docker**:
```typescript
server: {
  host: "0.0.0.0",    // Accept connections from outside container
  port: 5173,
  strictPort: true,
}
```

---

## Key Architectural Decisions

### 1. Why Vanilla TypeScript Instead of React?

**Advantages**:
- ✅ Smaller bundle size (no framework overhead)
- ✅ Direct DOM manipulation (faster)
- ✅ Full control over application lifecycle
- ✅ Learning opportunity (understand how frameworks work)
- ✅ No unnecessary re-renders

**Trade-offs**:
- ❌ Manual state management
- ❌ No component lifecycle methods out-of-the-box
- ❌ Less ecosystem/community support

### 2. Why Custom Router Instead of Library?

**Advantages**:
- ✅ Lightweight (< 200 lines)
- ✅ No external dependencies
- ✅ Tailored to our specific needs
- ✅ Educational value

### 3. Why Vite Instead of Webpack?

**Advantages**:
- ✅ 10-100x faster dev server startup
- ✅ Instant HMR
- ✅ Simpler configuration
- ✅ Better developer experience

---

## Summary

This frontend application is a modern SPA built with:

1. **Vite**: Lightning-fast build tool and dev server
2. **TypeScript**: Type-safe development
3. **Custom JSX Runtime**: Direct DOM manipulation with TSX syntax
4. **Custom Router**: Client-side navigation without page reloads
5. **Tailwind CSS**: Utility-first styling

**The foundation**:
- `vite.config.ts`: Configures build pipeline and JSX transformation
- `jsx-runtime.ts`: Converts TSX to DOM elements
- `router.ts`: Handles client-side navigation
- `main.tsx`: Application entry point

**The result**: A fast, modern, type-safe web application without the overhead of heavy frameworks.

---

## Additional Resources

For more detailed explanations:
- [JSX_EXPLAINED.md](./JSX_EXPLAINED.md) - Deep dive into JSX implementation
- [ROUTER_README.md](./ROUTER_README.md) - Complete router documentation
- [PROFILE_README.md](./PROFILE_README.md) - Profile system documentation
