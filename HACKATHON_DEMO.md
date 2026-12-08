# 🏆 Hackathon Demo Guide

## 🚀 Quick Demo Access

Your SolarFlow OS now has a **one-click demo login** perfect for hackathon judges and evaluators!

## For Judges/Evaluators

1. **Visit the app:** [Your Vercel URL]/login
2. **Look for the amber box** with 🚀 icon at the top
3. **Click:** "⚡ Demo Login as Admin" button
4. **Done!** You're in the admin dashboard

No credentials needed - instant access!

## What You'll See After Login

### Dashboard Overview
- **Project statistics** (active, completed, delayed)
- **Financial metrics** (total contract value, payments)
- **Recent activity** timeline
- **Quick actions** menu

### Main Features to Explore

#### 1. Projects Management
- View all solar installation projects
- Filter by status (Planning, Permitting, Installation, etc.)
- See project details, timelines, and progress
- Track customer information

#### 2. Permits & Approvals
- Monitor permit checklist items
- Track submission and approval status
- View overdue items
- Manage permit documentation

#### 3. Net Metering Applications
- Track utility applications
- Monitor approval progress
- See status history
- Identify stuck applications

#### 4. Contractor Milestones
- Review milestone submissions
- View photo evidence with locations
- Approve payments
- Track payout status

#### 5. Users & Roles
- Manage system users
- Assign roles (Admin, Project Manager, Engineer, etc.)
- Approve new registrations
- View user activity

#### 6. Contractors
- Browse contractor companies
- View specializations
- Track company projects
- Manage contractor details

## Demo Data Included

The seeded database includes:
- ✅ 1 Admin user (you're logged in as this)
- ✅ 1 Sample contractor company
- ✅ 2 Active projects
- ✅ Permit items in various stages
- ✅ Net metering application
- ✅ Contractor milestone with payment flow

## Key User Flows to Demo

### 1. Project Creation & Management
1. Click "Projects" → "New Project"
2. Fill in project details
3. Assign project manager and engineer
4. View project dashboard

### 2. Permit Tracking
1. Open any project
2. Go to "Permits & Approvals" tab
3. See checklist items
4. Update statuses
5. Add notes

### 3. Milestone Approval (Finance Flow)
1. Go to "Payments" → "Finance payout queue"
2. Review pending milestone
3. Check uploaded evidence
4. Verify invoice
5. Approve for payment

### 4. User Management
1. Go to "Users & Roles"
2. See pending registrations
3. Approve new users
4. Assign appropriate roles

## Technical Architecture

### Stack
- **Frontend:** Next.js 15, React 18, TailwindCSS
- **Backend:** Node.js, Express, MongoDB
- **Auth:** JWT with httpOnly cookies
- **Storage:** File uploads with metadata

### Security Features
- ✅ Bcrypt password hashing
- ✅ JWT token authentication
- ✅ Role-based access control (RBAC)
- ✅ Rate limiting on auth endpoints
- ✅ Helmet security headers
- ✅ CORS configuration
- ✅ Input validation (Zod schemas)

### Authorization Matrix
| Feature | Admin | PM | Engineer | Contractor | Finance |
|---------|-------|----|---------|-----------|----|
| Projects | All | Assigned | Assigned | Own only | View all |
| Permits | All | Assigned | Assigned | None | None |
| Milestones | All | Assigned | None | Own only | Approve |
| Users | Full | None | None | None | None |

## Presentation Tips

### Opening (30 seconds)
> "SolarFlow OS streamlines solar installation management from permit to grid connection. It handles permits, net metering, contractor payments - all in one place."

### Live Demo (2-3 minutes)
1. **Login** - "One-click demo access for easy evaluation"
2. **Dashboard** - "Real-time overview of all projects"
3. **Projects** - "Complete project lifecycle management"
4. **Permits** - "Automated permit tracking with reminders"
5. **Payments** - "Full contractor milestone and payment workflow"

### Technical Highlight (1 minute)
> "Built with Next.js and Express, MongoDB database, JWT auth, and comprehensive role-based access control. Everything you'd expect in an enterprise system."

### Business Value (30 seconds)
> "Reduces admin overhead, ensures compliance, speeds up projects, and provides complete audit trails - critical for solar installation businesses."

## Troubleshooting

### "Request failed (500)" Error
**Issue:** Backend not running  
**Fix:** 
```powershell
cd backend
npm install
npm run seed:demo
npm run dev
```

### Demo Button Not Visible
**Issue:** Old code version  
**Fix:** Refresh the page (Ctrl+Shift+R or Cmd+Shift+R)

### "Wrong email or password"
**Issue:** Database not seeded  
**Fix:**
```powershell
cd backend
npm run seed:demo
```

## URLs

- **Local:** http://localhost:3000/login
- **Demo:** [Your Vercel URL]/login
- **Backend API:** [Your Backend URL]/api/health

## Demo Credentials (Backup)

If the button doesn't work, manual login:
- **Email:** admin@example.com
- **Password:** ChangeMe-123

## Questions Judges Might Ask

### "Is this production-ready?"
✅ Yes - includes security best practices, error handling, validation, and audit logging.

### "Can it scale?"
✅ Yes - MongoDB for horizontal scaling, stateless JWT auth, and async job processing.

### "What about mobile?"
✅ Responsive design works on tablets and phones.

### "How do you handle real payments?"
"Currently manual recording. Integration points ready for Razorpay/Stripe/UPI APIs."

### "What's the deployment process?"
"Frontend on Vercel, backend on Render/Railway, database on MongoDB Atlas. All automated through Git push."

## Next Steps After Hackathon

1. **Add payment gateway** integration (Razorpay/Stripe)
2. **WhatsApp notifications** for contractors
3. **Mobile app** (React Native)
4. **Document OCR** for automatic data extraction
5. **AI assistant** for project predictions
6. **Calendar integration** for scheduling
7. **Multi-language** support (Hindi, Marathi, etc.)

## Support

For issues during judging:
1. Try refreshing the page
2. Check browser console for errors
3. Try the manual login with credentials above
4. Contact: [Your email/phone]

---

## 🎯 Goal

Make it **effortless** for judges to:
1. Access the system (✅ one-click button)
2. Understand the features (✅ intuitive UI)
3. See the technical quality (✅ clean code, security)
4. Appreciate the business value (✅ real-world solution)

Good luck with your hackathon! 🏆
