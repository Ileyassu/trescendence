# Quick Test Guide - Auth Fix

## 🧪 How to Test the Fix

### **Test 1: The Original Problem**

This is exactly what you experienced:

```bash
# Terminal 1: Reset backend
cd src
docker-compose down -v
docker-compose up --build
```

**Before the fix**: Infinite redirect loop 🔁  
**After the fix**: Should redirect to login and work normally ✅

---

### **Test 2: Normal Login Flow**

```bash
# 1. Open browser
http://localhost:5173/login

# 2. Login with any credentials
# Should redirect to /dashboard ✅

# 3. Refresh page
# Should stay on /dashboard ✅

# 4. Navigate to /login manually
# Should redirect back to /dashboard ✅
```

---

### **Test 3: Clear Browser Storage**

```bash
# While logged in:

# 1. Open DevTools (F12)
# 2. Go to: Application → Local Storage → localhost:5173
# 3. Click "Clear All"
# 4. Refresh page
# Should redirect to /login ✅
```

---

### **Test 4: Invalid Token After DB Reset**

This simulates the exact issue you had:

```bash
# Terminal 1: While logged in and on /dashboard
cd src
docker-compose down -v
docker-compose up --build

# Browser:
# 1. Refresh the page
# 2. Should redirect to /login (not loop) ✅
# 3. Login again
# 4. Should work normally ✅
```

---

## 🔍 What to Look For

### ✅ **Success Indicators**:

- No infinite redirects
- Login page → Dashboard works
- Dashboard → Login (when logged out) works
- Invalid tokens are cleared automatically
- Console shows: `Token validation failed` (when appropriate)

### ❌ **Failure Indicators**:

- Page keeps redirecting back and forth
- Console error: `Too many redirects`
- Browser shows: "This page isn't working"
- localStorage still has old data after failed auth

---

## 📊 Browser Console Checks

### **Valid Token**:

```javascript
// Should see:
✅ Connected to notification WebSocket
```

### **Invalid Token (after DB reset)**:

```javascript
// Should see:
Token validation failed: ...
// Then automatic redirect to /login
```

---

## 🛠️ Manual Testing Commands

### **Check localStorage**:

```javascript
// In browser console:
localStorage.getItem("token");
localStorage.getItem("userId");
localStorage.getItem("cachedUser");

// After failed auth, all should be null:
null;
```

### **Test Token Manually**:

```javascript
// In browser console:
const token = localStorage.getItem("token");
const userId = localStorage.getItem("userId");

fetch(`https://localhost:3000/users/${userId}`, {
  headers: { Authorization: `Bearer ${token}` },
})
  .then((r) => r.json())
  .then((d) => console.log("Valid token:", d))
  .catch((e) => console.log("Invalid token:", e));
```

---

## 🚨 Common Issues

### **Issue**: Still getting redirect loop

**Solution**:

```bash
# Clear everything:
1. Browser: DevTools → Application → Clear all storage
2. Backend: docker-compose down -v && docker-compose up
3. Browser: Hard refresh (Ctrl+Shift+R)
```

### **Issue**: "CORS error"

**Solution**:

```bash
# Check backend CORS settings in server.js
# Should allow: https://localhost:5173
```

### **Issue**: "Failed to fetch"

**Solution**:

```bash
# Check backend is running:
curl https://localhost:3000/
# Should return: Yo, server is up!
```

---

## ✅ Expected Flow After Fix

```
User opens /dashboard
         ↓
    checkAuth() async
         ↓
Validate token with backend
         ↓
    ┌─────────┴─────────┐
    ↓                   ↓
  Valid              Invalid
    ↓                   ↓
Show dashboard     clearAuth()
                       ↓
              Redirect to /login
                  (only once)
```

---

## 🎯 Success Criteria

- ✅ No infinite redirects
- ✅ Invalid tokens cleared automatically
- ✅ Fresh database doesn't break login
- ✅ Normal login flow works
- ✅ Logout works
- ✅ Protected pages require auth
- ✅ Public pages accessible without auth

**All tests passing? You're good to go! 🎉**
