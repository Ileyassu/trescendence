# 🎮 ft_transcendence

<div align="center">

![VOID SPACE](https://img.shields.io/badge/VOID%20SPACE-Transcendence-00D9FF?style=for-the-badge)
![42 Project](https://img.shields.io/badge/42-Project-000000?style=for-the-badge&logo=42)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

**A real-time multiplayer Pong game platform with tournaments, chat, and social features**

[Features](#-features) • [Tech Stack](#-technology-stack) • [Architecture](#-architecture) • [Getting Started](#-getting-started) • [Documentation](#-documentation)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Technology Stack](#-technology-stack)
- [Architecture](#-architecture)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Documentation](#-documentation)
- [42 Subject Compliance](#-42-subject-compliance)
- [Authors](#-authors)

---

## 🎯 Overview

**ft_transcendence** is the final project of the 42 Common Core curriculum, focusing on building a full-stack web application. This project implements a modern, real-time multiplayer Pong game platform featuring:

- **Framework-free frontend** using TypeScript with custom JSX runtime
- **RESTful API backend** with WebSocket support for real-time features
- **3D Pong game** powered by Babylon.js
- **Tournament system** with bracket generation and matchmaking
- **Real-time chat** with direct messages and notifications
- **User authentication** supporting local accounts and OAuth (Google, GitHub, 42)
- **Social features** including friends, followers, and leaderboards

The project emphasizes **clean architecture**, **security**, and **user experience** while adhering to 42 School's strict requirements of minimal framework usage.

---

## ✨ Features

### 🎮 Game Features

- **Classic Pong gameplay** with smooth 3D graphics (Babylon.js)
- **Real-time multiplayer** with WebSocket synchronization
- **Multiple game modes**: 1v1 matches, tournaments
- **Tournament system** with automatic bracket generation
- **Matchmaking queue** for finding opponents
- **Game history** tracking wins, losses, and statistics
- **Live spectator mode** (watch ongoing matches)

### 👥 Social Features

- **User profiles** with avatars and statistics
- **Friends system**
- **Follower/Following** relationships
- **Leaderboard** with rankings and scores
- **User search** to find and connect with players

### 💬 Communication

- **Real-time chat** with WebSocket
- **Direct messages** between users
- **Typing indicators** and read receipts
- **Chat history** with pagination
- **System notifications** for game invites, etc.

### 🔐 Authentication & Security

- **Local authentication** with email/password
- **OAuth integration** (Google, GitHub, 42 Intra)
- **Two-Factor Authentication (2FA)** with TOTP
- **JWT-based sessions** for secure API access
- **HTTPS enforcement** with SSL certificates
- **Input validation** and sanitization

### 🎨 User Interface

- **Dark space theme** with modern design
- **Responsive layout** (works on desktop and mobile)
- **Smooth animations** and transitions
- **Real-time updates** without page refresh (SPA)
- **Toast notifications** for user feedback

---

## 🛠 Technology Stack

### Frontend

| Technology             | Version  | Purpose                         |
| ---------------------- | -------- | ------------------------------- |
| **TypeScript**         | ~5.9.3   | Type-safe development           |
| **Vite**               | ^7.1.7   | Build tool & dev server         |
| **Tailwind CSS**       | ^4.1.16  | Utility-first styling           |
| **Babylon.js**         | ^7.41.1  | 3D game engine                  |
| **Lucide**             | ^0.552.0 | Icon library                    |
| **Custom JSX Runtime** | -        | Framework-free DOM manipulation |
| **Custom Router**      | -        | Client-side SPA routing         |

### Backend

| Technology    | Version | Purpose                        |
| ------------- | ------- | ------------------------------ |
| **Node.js**   | 22      | JavaScript runtime             |
| **Fastify**   | Latest  | High-performance web framework |
| **SQLite**    | 3       | Lightweight database           |
| **JWT**       | Latest  | Authentication tokens          |
| **WebSocket** | Latest  | Real-time communication        |
| **bcrypt**    | Latest  | Password hashing               |
| **Multer**    | Latest  | File upload handling           |

### DevOps

| Technology         | Purpose                       |
| ------------------ | ----------------------------- |
| **Docker**         | Containerization              |
| **Docker Compose** | Multi-container orchestration |
| **Make**           | Build automation              |

---

## 🏗 Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Client Browser                       │
│  ┌────────────────┐  ┌────────────────┐  ┌──────────────┐  │
│  │   Vite SPA     │  │  WebSocket     │  │   Babylon.js │  │
│  │  (TypeScript)  │  │   Client       │  │  Game Engine │  │
│  └────────┬───────┘  └───────┬────────┘  └──────┬───────┘  │
└───────────┼──────────────────┼──────────────────┼───────────┘
            │ HTTPS            │ WSS              │
            │ (REST API)       │ (Real-time)      │
┌───────────┼──────────────────┼──────────────────┼───────────┐
│           ▼                  ▼                  ▼           │
│  ┌──────────────────────────────────────────────────────┐  │
│  │            Fastify Server (Node.js)                  │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │  │
│  │  │   REST   │  │ WebSocket│  │  Authentication  │  │  │
│  │  │   API    │  │  Server  │  │   Middleware     │  │  │
│  │  └────┬─────┘  └────┬─────┘  └────────┬─────────┘  │  │
│  │       │             │                  │            │  │
│  │  ┌────┴──────────────┴──────────────────┴────────┐  │  │
│  │  │            Service Layer                       │  │  │
│  │  │  (User, Game, Chat, Tournament, Notification)  │  │  │
│  │  └────────────────────┬───────────────────────────┘  │  │
│  │                       │                              │  │
│  │  ┌────────────────────▼───────────────────────────┐  │  │
│  │  │          SQLite Database                       │  │  │
│  │  │  (Users, Games, Chats, Tournaments, etc.)      │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
│                     Docker Container                       │
└─────────────────────────────────────────────────────────────┘
```

### Frontend Architecture

The frontend is a **Single Page Application (SPA)** built without traditional frameworks:

- **Custom JSX Runtime**: Converts TSX syntax to native DOM elements
- **Custom Router**: Handles client-side navigation with browser history API
- **Component-based**: Reusable UI components using functional patterns
- **Type-safe**: Full TypeScript with strict mode
- **Build Pipeline**: Vite for lightning-fast HMR and optimized production builds

### Backend Architecture

The backend follows a **layered architecture**:

1. **Routes Layer**: HTTP endpoint definitions and WebSocket handlers
2. **Controller Layer**: Request validation and response formatting
3. **Service Layer**: Business logic and data processing
4. **Database Layer**: SQL queries and data access

---

## 📁 Project Structure

```
ft_transcendence/
├── README.md                              # This file
├── Makefile                               # Build automation
├── docker-compose.yml                     # Docker orchestration (root)
│
├── src/
│   ├── docker-compose.yml                 # Service definitions
│   │
│   ├── Front-end/                         # Frontend application
│   │   ├── README.md                      # Frontend documentation
│   │   ├── FRONTEND_ARCHITECTURE.md       # Architecture deep-dive
│   │   ├── JSX_EXPLAINED.md              # JSX runtime explanation
│   │   ├── ROUTER_README.md              # Router documentation
│   │   ├── package.json
│   │   ├── vite.config.ts                # Vite configuration
│   │   ├── tsconfig.json                 # TypeScript config
│   │   ├── Dockerfile
│   │   ├── public/                       # Static assets
│   │   └── src/
│   │       ├── main.tsx                  # Application entry
│   │       ├── router.ts                 # Custom router
│   │       ├── jsx-runtime.ts            # Custom JSX runtime
│   │       ├── components/               # Reusable components
│   │       ├── pages/                    # Page components
│   │       ├── pong/                     # Pong game logic
│   │       ├── utils/                    # Utility functions
│   │       └── styles/                   # CSS styles
│   │
│   └── Back-end/                         # Backend application
│       ├── Back-end.md                   # API documentation
│       ├── package.json
│       ├── server.js                     # Server entry point
│       ├── Dockerfile
│       ├── controllers/                  # Request handlers
│       ├── services/                     # Business logic
│       ├── routes/                       # API endpoints
│       ├── db/                          # Database & schema
│       ├── game/                        # Pong game server logic
│       └── utils/                       # Helper functions
│
└── Documentation/                        # Additional docs
    ├── AUTHENTICATION_DOCUMENTATION.md
    ├── CHAT_SYSTEM_DOCUMENTATION.md
    ├── NOTIFICATION_SYSTEM_DOCUMENTATION.md
    ├── PONG_INTEGRATION_COMPLETE.md
    └── AUTH_TEST_GUIDE.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Docker** (20.10+)
- **Docker Compose** (2.0+)
- **Make** (optional, for convenience commands)
- **Modern browser** (Chrome, Firefox, Safari, Edge)

### Installation & Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd ft_transcendence
   ```

2. **Set up environment variables**

   Create a `.env` file in `src/Back-end/`:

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
   ```

3. **Build and run with Docker**

   ```bash
   # Using Make (recommended)
   make re

   # Or using Docker Compose directly
   cd src
   docker-compose up --build
   ```

4. **Access the application**

   - **Frontend**: https://localhost:5173
   - **Backend API**: https://localhost:3000

   > ⚠️ **Note**: You'll see a security warning about the self-signed SSL certificate. This is expected in development. Click "Advanced" → "Proceed to localhost".

### Development Commands

```bash
# Start services
make                    # or: make up
make re                 # Rebuild and restart all services

# Stop services
make down              # Stop containers
make clean             # Stop and remove containers
make fclean            # Remove containers, volumes, and images

# View logs
docker-compose logs -f frontend
docker-compose logs -f backend
```

---

## 📚 Documentation

### Core Documentation

- **[Frontend README](src/Front-end/README.md)** - Frontend architecture, components, and setup
- **[Frontend Architecture](src/Front-end/FRONTEND_ARCHITECTURE.md)** - Deep dive into Vite, TSX, and routing
- **[Backend API](src/Back-end/Back-end.md)** - Complete API reference with endpoints
- **[JSX Runtime Explained](src/Front-end/JSX_EXPLAINED.md)** - How our custom JSX works
- **[Router Documentation](src/Front-end/ROUTER_README.md)** - Client-side routing explained

### Feature Documentation

- **[Authentication System](AUTHENTICATION_DOCUMENTATION.md)** - JWT, OAuth, 2FA implementation
- **[Chat System](CHAT_SYSTEM_DOCUMENTATION.md)** - Real-time messaging architecture
- **[Notification System](NOTIFICATION_SYSTEM_DOCUMENTATION.md)** - Notification delivery
- **[Pong Game Integration](PONG_INTEGRATION_COMPLETE.md)** - 3D game implementation

### Testing & Guides

- **[Authentication Testing](AUTH_TEST_GUIDE.md)** - How to test auth features
- **[Notification Integration](NOTIFICATION_INTEGRATION_GUIDE.md)** - Setup guide

---

## ✅ 42 Subject Compliance

This project fully complies with the ft_transcendence subject requirements:

### Mandatory Requirements

| Requirement                  | Status | Implementation                                            |
| ---------------------------- | ------ | --------------------------------------------------------- |
| **No frontend frameworks**   | ✅     | Custom JSX runtime + custom router (no React/Vue/Angular) |
| **TypeScript for frontend**  | ✅     | 100% TypeScript with strict mode                          |
| **Single Page Application**  | ✅     | Custom router with History API                            |
| **Browser back/forward**     | ✅     | `popstate` event handling                                 |
| **Latest stable browsers**   | ✅     | Tested on Chrome, Firefox, Safari, Edge                   |
| **No errors/warnings**       | ✅     | Clean console, proper error handling                      |
| **Standard user management** | ✅     | Registration, login, profiles, avatars                    |
| **Matchmaking system**       | ✅     | Queue-based matchmaking                                   |
| **Remote players**           | ✅     | WebSocket-based real-time multiplayer                     |
| **Tournament system**        | ✅     | Bracket generation, match scheduling                      |
| **User stats dashboard**     | ✅     | Profile page with detailed statistics                     |
| **Live chat**                | ✅     | WebSocket-based real-time chat                            |
| **HTTPS/WSS connection**     | ✅     | SSL certificates configured                               |

### Major Modules Implemented

| Module                       | Status | Details                           |
| ---------------------------- | ------ | --------------------------------- |
| **Backend Framework**        | ✅     | Fastify (Node.js)                 |
| **Database**                 | ✅     | SQLite with comprehensive schema  |
| **Standard User Management** | ✅     | Full auth system with OAuth       |
| **Remote Authentication**    | ✅     | OAuth (Google, GitHub, 42)        |
| **3D Game Techniques**       | ✅     | Babylon.js for Pong               |
| **Live Chat**                | ✅     | Real-time messaging via WebSocket |

### Minor Modules Implemented

| Module               | Status | Details                    |
| -------------------- | ------ | -------------------------- |
| **Frontend Toolkit** | ✅     | Tailwind CSS               |
| **2FA & JWT**        | ✅     | TOTP-based 2FA, JWT tokens |

---

## 👥 Authors

- **26TOXIC26** - Frontend architecture, game integration, UI/UX
- **Nero** - Backend development, database design, WebSocket implementation

---

## 🎓 Learning Outcomes

This project demonstrates proficiency in:

- Building SPAs without frameworks (vanilla TS approach)
- Real-time web applications with WebSockets
- RESTful API design and implementation
- User authentication and authorization (OAuth, JWT, 2FA)
- Database design and SQL
- Docker containerization
- Security best practices (HTTPS, input validation, password hashing)
- 3D web graphics with Babylon.js
- Modern build tools (Vite, TypeScript)
- Git collaboration and project management

---

## 📝 License

This project is part of the **42 School curriculum** and is intended for educational purposes.

---

<div align="center">

**🚀 Built with passion at 42 School**

_© 2025 VOID SPACE - ft_transcendence_

</div>
