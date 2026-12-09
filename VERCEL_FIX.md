# 🔧 Fix Vercel Deployment Error

## ❌ Error You're Getting

```
sh: line 1: cd: frontend: No such file or directory
Error: [BUILD_UTILS_SPAWN_1] Command "cd frontend && npm install" exited with 1
```

## ✅ Solution: Set Root Directory

Vercel needs to know your Next.js app is in the `frontend/` folder.

---

## 📋 Step-by-Step Fix

### 1. Go to Vercel Dashboard
👉 **https://vercel.com/dashboard**

### 2. Select Your Project
Click on your deployed project name

### 3. Open Settings
- Click **"Settings"** tab at the top
- Click **"General"** in the left sidebar

### 4. Find Root Directory Setting
Scroll down until you see **"Root Directory"**

### 5. Edit Root Directory
- Click **"Edit"** button
- In the text field, type: `frontend`
- Click **"Save"**

### 6. Redeploy
- Click **"Deployments"** tab at the top
- Find the latest deployment
- Click the **⋯** (three dots) menu
- Click **"Redeploy"**

---

## ✅ Expected Result

After redeploy, you should see:
```
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages (18/18)
✓ Finalizing page optimization
Build Completed
```

Then your site will be live! 🎉

---

## 🎯 Visual Guide

```
Vercel Dashboard
  └─ Your Project
      └─ Settings
          └─ General
              └─ Root Directory
                  └─ Edit → Type: frontend → Save
      └─ Deployments
          └─ Latest Deployment
              └─ ⋯ → Redeploy
```

---

## 🚨 Common Mistakes

### ❌ Wrong:
- Leaving Root Directory blank
- Setting it to `/frontend` (with slash)
- Setting it to `frontend/` (with trailing slash)

### ✅ Correct:
- Just type: `frontend`
- No slashes, no spaces

---

## 📱 Alternative: Create New Project

If you can't find the settings, create a fresh project:

1. **Delete current Vercel project**
2. **Go to:** https://vercel.com/new
3. **Import repo again**
4. **During import, expand "Build and Output Settings"**
5. **Set Root Directory:** `frontend`
6. **Click Deploy**

---

## ✅ Verification

After successful deployment, test:

**Visit:** `https://your-app.vercel.app/login`

You should see:
- ✅ Beautiful login page
- ✅ Demo button visible
- ✅ No build errors

---

## 🆘 Still Having Issues?

### Check These:
1. Root Directory is set to exactly `frontend` (no slashes)
2. Framework Preset is set to "Next.js" (should be auto-detected)
3. Build Command is left as default (`npm run build`)
4. Install Command is left as default (`npm install`)

### If Build Still Fails:
```powershell
# Test locally first
cd frontend
npm install
npm run build

# If that works, the issue is with Vercel config
# If that fails, there's a code issue to fix
```

---

## 🎯 Bottom Line

**The fix is simple:**
1. Set Root Directory to `frontend` in Vercel Settings
2. Redeploy
3. Done! ✅

Your frontend will deploy successfully! 🚀
