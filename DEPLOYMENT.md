# 🚀 SolarFlow OS - Deployment Guide

## Vercel Deployment (Frontend)

### Option 1: Using Vercel Dashboard (Recommended)

1. **Go to Vercel Dashboard**
   - Visit https://vercel.com/new
   - Import your GitHub repository

2. **Configure Project Settings**
   - **Framework Preset:** Next.js
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build` (default)
   - **Output Directory:** `.next` (default)
   - **Install Command:** `npm install` (default)

3. **Environment Variables**
   Add these in Vercel Dashboard → Settings → Environment Variables:
   ```
   BACKEND_URL=https://your-backend-url.com
   ```
   (You'll get this after deploying backend)

4. **Deploy**
   - Click "Deploy"
   - Vercel will automatically build and deploy

### Option 2: Using Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy from project root
vercel --cwd frontend

# Follow the prompts:
# - Set up and deploy? Yes
# - Which scope? (Select your account)
# - Link to existing project? No
# - Project name? solarflow-os
# - Directory? ./
# - Override settings? No
```

### Option 3: Using vercel.json (Current Setup)

The `vercel.json` at the project root is configured to:
- Build the frontend folder
- Deploy as a Next.js application

Just push to your GitHub repo and Vercel will auto-deploy if connected.

---

## Backend Deployment

### Option 1: Render.com (Recommended - Free Tier Available)

1. **Create New Web Service**
   - Go to https://render.com
   - Click "New +" → "Web Service"
   - Connect your GitHub repo

2. **Configure Service**
   - **Name:** solarflow-backend
   - **Region:** Choose closest to you
   - **Branch:** main
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free (or paid for production)

3. **Environment Variables**
   Add in Render Dashboard:
   ```
   NODE_ENV=production
   PORT=4000
   MONGODB_URI=your-mongodb-atlas-uri
   JWT_SECRET=your-secure-random-string-min-32-chars
   SESSION_HOURS=8
   CLIENT_ORIGIN=https://your-vercel-app.vercel.app
   COOKIE_SAMESITE=none
   ADMIN_NAME=Admin
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=YourSecurePassword123!
   ```

4. **Deploy**
   - Click "Create Web Service"
   - After deployment, copy the service URL (e.g., https://solarflow-backend.onrender.com)

5. **Seed Database**
   - Go to Shell tab in Render dashboard
   - Run: `npm run seed:demo`

### Option 2: Railway.app

1. **Create New Project**
   - Go to https://railway.app
   - Click "New Project" → "Deploy from GitHub repo"

2. **Configure**
   - Select your repository
   - **Root Directory:** `/backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`

3. **Add Environment Variables** (same as above)

4. **Deploy and generate domain**
   - Railway will auto-deploy
   - Generate a public domain in Settings

### Option 3: Heroku

```bash
# Install Heroku CLI
npm install -g heroku

# Login
heroku login

# Create app
heroku create solarflow-backend

# Set buildpack for monorepo
heroku buildpacks:add heroku-community/multi-procfile
heroku buildpacks:add heroku/nodejs

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set MONGODB_URI=your-mongodb-uri
heroku config:set JWT_SECRET=your-secret
heroku config:set CLIENT_ORIGIN=https://your-frontend.vercel.app
heroku config:set COOKIE_SAMESITE=none

# Deploy
git subtree push --prefix backend heroku main

# Seed database
heroku run npm run seed:demo
```

---

## MongoDB Atlas Setup (Database)

1. **Create Account**
   - Go to https://www.mongodb.com/cloud/atlas/register
   - Sign up for free

2. **Create Cluster**
   - Choose Free tier (M0)
   - Select region closest to your backend hosting
   - Click "Create Cluster"

3. **Configure Access**
   - **Database Access:** Create user with password
   - **Network Access:** Add IP `0.0.0.0/0` (allow from anywhere) for development
     - For production, add specific IPs of your backend hosting

4. **Get Connection String**
   - Click "Connect" → "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your user password
   - Example: `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/solarflow?retryWrites=true&w=majority`

5. **Use in Backend**
   - Set as `MONGODB_URI` environment variable in your backend hosting

---

## Complete Deployment Flow

### 1. Deploy MongoDB Atlas
- Create cluster (see above)
- Get connection string

### 2. Deploy Backend First
- Choose platform (Render/Railway/Heroku)
- Set environment variables (use MongoDB URI from step 1)
- Deploy
- Run seed command to create admin user
- Copy backend URL

### 3. Deploy Frontend
- Go to Vercel
- Set `BACKEND_URL` to your backend URL from step 2
- Deploy

### 4. Update Backend CORS
- Go back to backend hosting
- Update `CLIENT_ORIGIN` environment variable with your Vercel URL
- Restart backend service

### 5. Test
- Visit your Vercel URL
- Try logging in with admin credentials
- Check if API calls work

---

## Environment Variables Summary

### Frontend (.env or Vercel Environment Variables)
```env
BACKEND_URL=https://your-backend.onrender.com
```

### Backend (Render/Railway/Heroku Environment Variables)
```env
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/solarflow
JWT_SECRET=your-very-long-secure-random-string-min-32-characters
SESSION_HOURS=8
CLIENT_ORIGIN=https://your-app.vercel.app
COOKIE_SAMESITE=none
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=YourSecurePassword123!
```

**Important Notes:**
- `COOKIE_SAMESITE` must be `none` for cross-origin cookies
- `JWT_SECRET` should be at least 32 random characters in production
- `CLIENT_ORIGIN` must match your exact Vercel URL (no trailing slash)
- `MONGODB_URI` must be your MongoDB Atlas connection string

---

## Troubleshooting

### "Request failed (500)" on login
- **Check:** Backend is running
- **Check:** MongoDB is accessible
- **Check:** Environment variables are set correctly
- **Check:** Backend logs for specific error

### "CORS error"
- **Fix:** Ensure `CLIENT_ORIGIN` in backend matches your frontend URL exactly
- **Fix:** Ensure `COOKIE_SAMESITE=none` in backend for cross-origin

### "Wrong email or password" (but credentials are correct)
- **Check:** Database is seeded
- **Fix:** Run seed command on backend: `npm run seed:demo`

### Vercel: "No Next.js version detected"
- **Fix:** Set Root Directory to `frontend` in Vercel project settings
- **Or:** Use the `vercel.json` configuration provided

### Backend: "Cannot connect to MongoDB"
- **Check:** MongoDB Atlas cluster is running
- **Check:** Network access is configured (0.0.0.0/0 for testing)
- **Check:** Connection string is correct with password

---

## GitHub Actions CI/CD (Optional)

The repository includes a test workflow in `.github/workflows/test.yml`. To enable auto-deployment:

### For Vercel (Auto-deploys on push if connected)
1. Connect your GitHub repo in Vercel dashboard
2. Enable auto-deploy on push to main branch

### For Backend
Add these secrets to GitHub repo → Settings → Secrets:
- `RENDER_API_KEY` (if using Render)
- Or configure Railway/Heroku GitHub integration

---

## Security Checklist

Before going to production:

- [ ] Change `ADMIN_PASSWORD` to a strong password
- [ ] Generate a new `JWT_SECRET` (32+ random characters)
- [ ] Update MongoDB Atlas network access to specific IPs
- [ ] Enable MongoDB Atlas backup
- [ ] Set up monitoring and alerts
- [ ] Review and update CORS settings
- [ ] Enable rate limiting (already configured)
- [ ] Set up SSL/TLS (automatic with Vercel/Render)
- [ ] Review and audit user permissions

---

## Costs (Free Tier Options)

- **Frontend (Vercel):** Free tier includes:
  - 100 GB bandwidth/month
  - Unlimited sites
  - Automatic HTTPS

- **Backend (Render):** Free tier includes:
  - 750 hours/month (stays running)
  - 512 MB RAM
  - Automatic HTTPS

- **Database (MongoDB Atlas):** Free tier includes:
  - 512 MB storage
  - Shared RAM
  - Suitable for development/small apps

**Total Cost:** $0/month for small projects on free tiers!

---

## Support

If you encounter issues:
1. Check backend logs in your hosting dashboard
2. Check browser console for frontend errors
3. Verify all environment variables are set correctly
4. Ensure MongoDB Atlas is accessible
5. Review this deployment guide step-by-step
