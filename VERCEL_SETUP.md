# ⚡ Quick Vercel Setup

## The Issue You're Facing

Vercel can't find your Next.js app because this is a monorepo with separate `frontend/` and `backend/` folders.

## ✅ Solution: Configure Root Directory in Vercel

### Method 1: Vercel Dashboard (Easiest)

1. **Go to your Vercel project settings:**
   - Visit https://vercel.com/dashboard
   - Click on your project
   - Go to **Settings** → **General**

2. **Update Root Directory:**
   - Find "Root Directory" setting
   - Click **Edit**
   - Enter: `frontend`
   - Click **Save**

3. **Redeploy:**
   - Go to **Deployments** tab
   - Click the ⋯ menu on the latest deployment
   - Click **Redeploy**

### Method 2: Using vercel.json (Already configured)

The `vercel.json` file in the root is already set up to handle the monorepo structure. If Method 1 doesn't work, this will be used automatically on next push.

## After Successful Frontend Deployment

1. **Get your Vercel URL** (e.g., `https://solarflow-os.vercel.app`)

2. **Deploy the Backend** (see DEPLOYMENT.md for full guide):
   - Go to https://render.com or https://railway.app
   - Deploy the `backend` folder
   - Set environment variable: `CLIENT_ORIGIN=https://your-vercel-url.vercel.app`

3. **Update Frontend Environment Variable in Vercel:**
   - Go to Vercel → Settings → Environment Variables
   - Add: `BACKEND_URL=https://your-backend-url.onrender.com`
   - Redeploy

## Quick Test

After deployment, your app should be live at:
```
https://your-project.vercel.app/login
```

Default login (after seeding backend database):
- **Email:** admin@example.com
- **Password:** ChangeMe-123

---

## If You Still See Errors

### Error: "No Next.js version detected"
✅ **Fix:** Root Directory must be set to `frontend` in Vercel settings

### Error: "cd frontend: No such file or directory"
✅ **Fix:** Remove any custom install command. Use default or leave empty.

### Error: Request failed (500) after login
✅ **Fix:** Backend is not deployed yet. Follow backend deployment guide.

---

## Need More Help?

See the complete deployment guide: **DEPLOYMENT.md**
