# ⚡ Quick Start - Fix Login Issue NOW

## 🔴 Current Problem
You're seeing **"Request failed (500)"** on the login page because the backend server is not running.

## ✅ Solution (Choose One)

### Option A: Automated Start (Easiest)
```powershell
.\start-dev.ps1
```
Then go to: http://localhost:3000/login

### Option B: Manual Start (3 Steps)

#### Step 1: Check/Start MongoDB
```powershell
Get-Process -Name "mongod"  # Check if running
# If not: Start-Service MongoDB
```

#### Step 2: Start Backend
```powershell
cd backend
npm install
npm run seed:demo  # Creates admin user + demo data
npm run dev  # Keep this terminal open
```

#### Step 3: Start Frontend (New Terminal)
```powershell
cd frontend
npm install
npm run dev  # Keep this terminal open
```

## 🔑 Login Credentials
- **Email:** `admin@example.com`
- **Password:** `ChangeMe-123`

**OR** just click the **"🔑 Demo Login as Admin"** button on the login page!

## 🌐 URLs
- Frontend: http://localhost:3000
- Backend: http://localhost:4000
- Login: http://localhost:3000/login

---

## 📊 Check System Status
```powershell
.\check-status.ps1
```

## 🚀 For Vercel Deployment
See: **VERCEL_SETUP.md** or **DEPLOYMENT.md**

Quick fix:
1. Vercel Dashboard → Settings → General
2. Set Root Directory to: `frontend`
3. Redeploy

## 📚 Full Guides
- **STARTUP.md** - Complete local setup
- **DEPLOYMENT.md** - Production deployment
- **README.md** - Full project documentation
