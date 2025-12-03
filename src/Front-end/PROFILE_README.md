# Profile Page Implementation

## Overview

A comprehensive profile page that displays user information, game statistics, followers/following counts, and social media links.

## Features

### ✅ User Information

- **Profile Picture**: Displays user avatar with trophy badge
- **Username & Email**: Shows user credentials
- **Bio**: Displays user bio (or prompts to add one)
- **Edit Profile Button**: Quick access to settings page

### ✅ Stats & Metrics

- **Followers Count**: Shows number of users following the current user
- **Following Count**: Shows number of users the current user follows
- **Game Stats**:
  - Matches Played
  - Matches Won
  - Win Rate (automatically calculated)
  - Total Score

### ✅ Social Links

Users can add and save their social media profiles:

- **GitHub**: Link to GitHub profile
- **LinkedIn**: Link to LinkedIn profile
- **Instagram**: Link to Instagram profile

Social links are saved in localStorage (backend doesn't have these fields yet).

### ✅ Followers List

- Displays all users who follow the current user
- Shows follower avatars and usernames
- Fetched from backend API: `GET /users/:id/followers`

## Backend API Integration

### Working Endpoints

```typescript
// Get user followers
GET /users/:id/followers
Authorization: Bearer {token}
Response: [{ id: number, username: string }]

// Get all users (used to calculate following count)
GET /users
Authorization: Bearer {token}
Response: User[]
```

### User Schema Fields

From `schema.sql`, the following fields are available:

- `id`, `username`, `email`, `image_url`
- `bio` (TEXT, nullable)
- `matches_played` (INTEGER, default 0)
- `matches_won` (INTEGER, default 0)
- `scores_count` (INTEGER, default 0)

## Route Configuration

- **Path**: `/profile`
- **Access**: Protected (requires authentication)
- **Navigation**:
  - Sidebar → Profile
  - Profile Icon dropdown → My Profile
  - Edit Profile button → redirects to `/settings`

## Component Structure

```
Profile.tsx
├── Header (top navigation)
├── Sidebar (left navigation)
└── Main Content
    ├── Profile Header Card
    │   ├── Avatar with trophy badge
    │   ├── Username, email, bio
    │   ├── Followers/Following counts
    │   └── Edit Profile button
    ├── Stats & Social Grid
    │   ├── Game Stats Card
    │   │   ├── Matches Played
    │   │   ├── Matches Won
    │   │   ├── Win Rate
    │   │   └── Total Score
    │   └── Social Links Card
    │       ├── GitHub input
    │       ├── LinkedIn input
    │       ├── Instagram input
    │       └── Save button
    └── Followers List Card
        └── Grid of follower avatars
```

## Design Features

- **Animated Grid Background**: Matching Dashboard design
- **Glass-morphism Cards**: Backdrop blur effects
- **Color Theme**: Primary purple with cyan/pink accents
- **Responsive Layout**: 2-column grid for stats/social
- **Hover Effects**: Smooth transitions on interactive elements

## Data Flow

### On Page Load

1. Get cached user from localStorage
2. Calculate win rate from matches_played/matches_won
3. Load followers via API (`GET /users/:id/followers`)
4. Load following count (checks all users' followers)
5. Load saved social links from localStorage

### User Actions

1. **Edit Profile**: Redirects to `/settings`
2. **Save Social Links**: Stores in localStorage as `socialLinks_{userId}`

## Technical Notes

### Following Count Calculation

Since the backend doesn't have a dedicated `/users/:id/following` endpoint, the following count is calculated by:

1. Fetching all users
2. Checking each user's followers list
3. Counting instances where current user appears

This is not optimal for performance but works with existing backend API.

### Social Links Storage

Social links are stored in localStorage because the backend database doesn't have fields for them. If you want to persist these in the database, you'll need to:

1. Add columns to `users` table: `github_url`, `linkedin_url`, `instagram_url`
2. Create backend endpoint: `PUT /users/:id/social-links`
3. Update frontend to use the API instead of localStorage

## Future Enhancements

### Backend Required

- [ ] Add `GET /users/:id/following` endpoint for better performance
- [ ] Add social links fields to database schema
- [ ] Add `PUT /users/:id` endpoint for bio updates
- [ ] Add friends/blocking integration

### Frontend Enhancements

- [ ] Make social links clickable (open in new tab)
- [ ] Add validation for social link URLs
- [ ] Show recent matches history
- [ ] Add achievements/badges section
- [ ] Implement follow/unfollow buttons for viewing other profiles
- [ ] Add profile privacy settings
- [ ] Make followers list interactive (click to view their profile)
- [ ] Add loading states and skeletons

## Usage

### Accessing the Profile Page

1. User must be logged in
2. Navigate via:
   - Sidebar → Profile
   - Profile dropdown → My Profile
   - Direct URL: `https://localhost:5173/profile`

### Viewing Your Stats

All stats are automatically loaded from the database. Win rate is calculated client-side.

### Adding Social Links

1. Enter your social media URLs in the inputs
2. Click "Save Social Links"
3. Links are saved and persist across sessions

### Editing Profile

Click "Edit Profile" to go to settings where you can:

- Change avatar
- Update username/email
- Change password
- Manage preferences

## File Locations

- **Page Component**: `/src/Front-end/src/pages/Profile.tsx`
- **Route Config**: `/src/Front-end/src/main.tsx`
- **Sidebar Link**: `/src/Front-end/src/components/afterLogin/Sidebar.tsx`
- **User Type**: `/src/Front-end/src/utils/api.ts`
