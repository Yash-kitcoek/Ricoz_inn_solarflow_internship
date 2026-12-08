# 🚀 Backend Deployment to Render - Complete Guide

## Issue You're Facing

Your backend deployment is failing with:
```
Error: Production uploads require a private bucket with an HTTPS S3 endpoint
```

This is because the app requires S3 for file storage in production mode.

## ✅ Solution: Two Options

### Option 1: Deploy with Local Uploads (Quickest for Demo)

Add this environment variable in Render to bypass S3 requirement:

```
ALLOW_LOCAL_UPLOADS=true
```

**Pros:** Quick, works immediately  
**Cons:** Files stored on server (not recommended for production scale)

### Option 2: Set Up S3 Storage (Production-Ready)

Configure AWS S3 or compatible storage (Cloudflare R2, MinIO, etc.)

---

## 📋 Step-by-Step: Render Deployment

### Step 1: Create MongoDB Atlas Database

1. **Go to** https://cloud.mongodb.com
2. **Sign up/Login**
3. **Create New Project** → Name it "SolarFlow"
4. **Build a Database** → Choose FREE tier (M0)
5. **Cloud Provider:** AWS, Region: Closest to you
6. **Create Cluster**
7. **Security:**
   - Database Access → Add User (username + password)
   - Network Access → Add IP Address → `0.0.0.0/0` (allow all)
8. **Connect:**
   - Click "Connect" → "Connect your application"
   - Copy connection string
   - Replace `<password>` with your password
   - Example: `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/solarflow?retryWrites=true&w=majority`

### Step 2: Deploy to Render

1. **Go to** https://dashboard.render.com
2. **Sign up/Login** (use GitHub)
3. **Click** "New +" → "Web Service"
4. **Connect** your GitHub repository: `Yash-kitcoek/Ricoz_inn_solarflow_internship`

### Step 3: Configure Web Service

**Basic Settings:**
```
Name: solarflow-backend
Region: Oregon (or closest to you)
Branch: main
Root Directory: backend
Runtime: Node
Build Command: npm install
Start Command: npm start
```

**Instance Type:**
```
Free (for demo/testing)
```

### Step 4: Environment Variables

Click "Advanced" → Add these environment variables:

#### Required Variables

```env
NODE_ENV=production
PORT=4000
```

```env
MONGODB_URI=mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/solarflow?retryWrites=true&w=majority
```
*(Use your MongoDB Atlas connection string from Step 1)*

```env
JWT_SECRET=your-very-secure-random-string-of-at-least-32-characters-here
```
*(Generate a random 32+ character string)*

```env
CLIENT_ORIGIN=https://your-vercel-app.vercel.app
```
*(Your Vercel frontend URL - you'll update this after frontend deploys)*

```env
COOKIE_SAMESITE=none
```
*(Required for cross-origin cookies)*

#### Admin Credentials

```env
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe-123!Demo
```
*(Change password for real deployment)*

#### File Upload Setting (Choose One)

**Option A: Local Uploads (Quick Demo)**
```env
ALLOW_LOCAL_UPLOADS=true
```

**Option B: S3 Storage (Production)**
```env
S3_BUCKET=your-bucket-name
S3_ENDPOINT=https://s3.amazonaws.com
S3_REGION=us-east-1
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
```

### Step 5: Create Web Service

1. **Click** "Create Web Service"
2. **Wait** for deployment (3-5 minutes)
3. **Watch logs** for any errors

### Step 6: Seed the Database

After deployment succeeds:

1. **Go to** your service page in Render
2. **Click** "Shell" tab (top right)
3. **Run** this command:
   ```bash
   npm run seed:demo
   ```
4. **Verify** output shows:
   ```
   Admin ready: admin@example.com
   Demo data created
   ```

### Step 7: Get Backend URL

1. **Copy** the URL from Render dashboard
2. **Example:** `https://solarflow-backend.onrender.com`
3. **Test** health check:
   ```
   https://your-backend.onrender.com/api/health
   ```
   Should return: `{"ok":true}`

---

## 🔗 Connect Frontend to Backend

### Step 1: Update Vercel Environment Variable

1. **Go to** https://vercel.com/dashboard
2. **Select** your project
3. **Settings** → "Environment Variables"
4. **Add new variable:**
   ```
   Name: BACKEND_URL
   Value: https://your-backend-url.onrender.com
   ```
5. **Apply to:** Production, Preview, Development
6. **Save**

### Step 2: Update Backend CLIENT_ORIGIN

1. **Go to** Render dashboard → Your service
2. **Environment** → Find `CLIENT_ORIGIN`
3. **Update** to your Vercel URL:
   ```
   https://your-frontend-app.vercel.app
   ```
4. **Save Changes** (auto-redeploys)

### Step 3: Redeploy Frontend

1. **Go to** Vercel → Deployments
2. **Click** ⋯ on latest deployment
3. **Click** "Redeploy"
4. **Wait** for completion

---

## ✅ Testing Your Deployment

### 1. Test Backend Health
```
https://your-backend.onrender.com/api/health
```
Should return: `{"ok":true}`

### 2. Test Frontend
Visit: `https://your-frontend.vercel.app/login`

### 3. Test Demo Login
1. See the amber "Quick Demo Access" box
2. Click "🔑 Demo Login as Admin"
3. Should redirect to dashboard

### 4. If Login Fails
Check these:
- Backend URL is correct in Vercel env variables
- CLIENT_ORIGIN is correct in Render env variables
- Both services are running (green status)
- Database is seeded (run seed command)

---

## 🔧 Troubleshooting

### Error: "Production uploads require S3"
**Fix:** Add `ALLOW_LOCAL_UPLOADS=true` to Render environment variables

### Error: "Cannot connect to MongoDB"
**Fix:** 
- Verify MongoDB Atlas connection string is correct
- Check password has no special characters needing URL encoding
- Verify IP whitelist includes `0.0.0.0/0`

### Error: "CORS error" or "Origin not allowed"
**Fix:**
- Verify `CLIENT_ORIGIN` in Render exactly matches Vercel URL
- Must be HTTPS
- No trailing slash
- Example: `https://solarflow-abc123.vercel.app`

### Error: "JWT_SECRET must be at least 32 characters"
**Fix:** Generate longer secret:
```bash
# PowerShell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 40 | % {[char]$_})
```

### Backend Status: "Exited with status 1"
**Fix:** Check logs for specific error, usually missing environment variable

### "Request failed (500)" on login
**Fix:**
- Check backend logs in Render
- Verify database is seeded
- Check all required env vars are set

---

## 📊 Environment Variables Summary

### Minimal Setup (Demo)
```env
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-32-char-secret
CLIENT_ORIGIN=https://your-frontend.vercel.app
COOKIE_SAMESITE=none
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=YourPassword123!
ALLOW_LOCAL_UPLOADS=true
```

### Production Setup
Same as above, but replace:
```env
ALLOW_LOCAL_UPLOADS=true
```
with:
```env
S3_BUCKET=your-bucket
S3_ENDPOINT=https://s3.amazonaws.com
S3_REGION=us-east-1
S3_ACCESS_KEY=your-key
S3_SECRET_KEY=your-secret
```

---

## 💰 Cost (Free Tier)

- **Render Free Tier:**
  - 750 hours/month (always running)
  - 512 MB RAM
  - Spins down after 15 min of inactivity
  - Spins up on first request (10-30 seconds)

- **MongoDB Atlas Free:**
  - 512 MB storage
  - Shared RAM
  - Good for demos/small apps

- **Vercel Free:**
  - 100 GB bandwidth
  - Unlimited sites
  - Fast global CDN

**Total: $0/month** ✅

---

## 🚨 Important Notes

### Free Tier Limitations
- **Render:** Service sleeps after 15 min inactivity
- **First request:** Takes 10-30 seconds to wake up
- **Solution:** Keep-alive ping or upgrade to paid plan ($7/month)

### Security for Production
- Change admin password from default
- Use strong JWT_SECRET (32+ random chars)
- Set up proper S3 storage
- Restrict MongoDB IPs to Render's IPs
- Enable monitoring and alerts

---

## 📚 Next Steps

1. ✅ Deploy backend to Render
2. ✅ Seed database
3. ✅ Connect frontend to backend
4. ✅ Test demo login
5. ✅ Share URLs with reviewers

## 🎉 Success Checklist

- [ ] MongoDB Atlas cluster running
- [ ] Backend deployed on Render
- [ ] Database seeded with demo data
- [ ] Frontend deployed on Vercel
- [ ] Environment variables configured
- [ ] Demo login button works
- [ ] Can access dashboard
- [ ] All features functional

---

## Support

If you get stuck:
1. Check Render logs for errors
2. Verify all environment variables
3. Test backend health endpoint
4. Check browser console for errors
5. Review this guide step-by-step

Your backend should now be deployed and working! 🚀
