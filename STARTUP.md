# Local setup and acceptance check

Run from the repository root with Node 18.17+ and MongoDB running. To start only MongoDB with Docker, run `docker compose up -d mongo` after copying the backend environment example.

```powershell
Copy-Item backend/.env.example backend/.env
```

Set a random JWT_SECRET (at least 16 characters), your ADMIN_EMAIL and a unique ADMIN_PASSWORD (8 to 72 characters) in backend/.env. Set MONGODB_URI if using a different database. Use development mode for local HTTP.

For a local demo, optionally set `DEMO_EMAIL` and `DEMO_PASSWORD` (8+ characters) in `backend/.env`, run `npm --prefix backend run seed:demo`, and put the same values in `frontend/.env.local` as `NEXT_PUBLIC_DEMO_EMAIL` and `NEXT_PUBLIC_DEMO_PASSWORD`. This adds a one-click demo login without bypassing API authentication. Do not use this in production.

```powershell
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix backend run seed
npm --prefix backend test
npm --prefix backend run dev
```

In another terminal at the repository root, run `npm --prefix frontend run dev`. Next proxies requests to http://localhost:4000 by default. For a different backend, set BACKEND_URL in frontend/.env.local before starting or building Next.

## Manual test

1. Open http://localhost:3000/login in a private window. Create an account and try to sign in. Expect the pending-approval message.
2. In a separate browser session, sign in with the seeded admin credentials. Open Users & Roles, choose project_manager for the new user, then check Approved.
3. Sign in as the new user. In Projects, create a project with a distinctive name, a customer and a positive capacity. Note its SF code.
4. Hard-refresh Projects. Open the same project and verify its code and details. In DevTools, confirm the project list came from GET /api/projects on port 3000.
5. Sign out. Opening /api/projects in that session should return 401. Sign back in and confirm the project is still present.
