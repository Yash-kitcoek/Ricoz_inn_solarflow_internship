# SolarFlow OS (Next.js + Express + MongoDB)

Standard team stack: **Next.js** frontend, **Node.js + Express.js** backend, **MongoDB** database.

```
solarflow-os/
  backend/    Express API, Mongoose models, JWT auth, tests
  frontend/   Next.js (App Router) UI
  docker-compose.yml   optional local MongoDB
```

## Run it
Needs Node.js 18+ and a MongoDB (local, Docker below, or a free Atlas cluster).

```bash
cp backend/.env.example backend/.env  # set JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD
# For a local demo only, also set DEMO_EMAIL/DEMO_PASSWORD in backend/.env

# Optional local MongoDB
docker compose up -d mongo

# 1. backend  (http://localhost:4000)
cd backend
npm install
npm run seed:demo           # creates the admin plus sample data (use `npm run seed` for the admin only)
npm run dev

# 2. frontend (http://localhost:3000), in a second terminal
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Run `npm run seed:demo` after setting `DEMO_EMAIL` and `DEMO_PASSWORD` to create the optional demo admin. Copy the same values into `frontend/.env.local` as `NEXT_PUBLIC_DEMO_EMAIL` and `NEXT_PUBLIC_DEMO_PASSWORD`; the sign-in screen will then show a **Use demo account** button. Never enable those public demo credentials for a production deployment. New sign-ups see nothing until an admin approves them under **Users & Roles** and gives them a role. Run the backend tests with `npm test` (inside `backend`).

The browser only talks to Next.js; `/api/*` is proxied to Express (see `frontend/next.config.mjs`), so the login cookie is same-origin and no CORS setup is needed. For Vercel, select `frontend` as the project Root Directory and set `BACKEND_URL` to the deployed Express origin before building. See [STARTUP.md](STARTUP.md) for the approval and persistence check.

## What is built (MVP core)
- **Auth:** register, login, logout; bcrypt passwords; JWT in an httpOnly cookie; admin approval for new accounts; roles `admin`, `project_manager`, `engineer`, `contractor`, `finance`. The user is re-checked in the database on every request.
- **Projects:** create, list, search, filter, detail with workflow and activity log, status change, archive.
- **Permits:** checklist items per project, status changes, a reason is required for Rejected or Blocked, overdue flags, completion %.
- **Net metering:** applications with status history, a "why is it stuck" view (who it is waiting on, days waiting, next action), authority scorecard from your own history.
- **Contractor milestones:** the flow is evidence and invoice, then verification, then approval, then recording payment. A milestone cannot be submitted without a photo that carries a location for every required kind plus an invoice. The person who verified cannot also approve. Payment needs a transaction reference. No money is moved.
- **Dashboard:** counts scoped to what the signed-in user may see.

## Authorization (enforced by the API, not just hidden in the UI)
| Area | admin | project_manager | engineer | contractor | finance |
|---|---|---|---|---|---|
| Projects | all | assigned | assigned | only those with their milestones | all (read) |
| Permits, net metering | yes | assigned | assigned | no | no |
| Milestones | all | assigned projects | no | own company only | read; approve, record payment |
| Users and roles | yes | no | no | no | no |

"Assigned" means the user is the project's manager or engineer. Out-of-scope records return 404.

## API (all under /api)
`POST /auth/register|login|logout`, `GET /auth/me` · `GET|PATCH /users` (admin) · `GET|POST /projects`, `GET|PATCH /projects/:id` · `GET|POST /permits`, `PATCH|DELETE /permits/:id` · `GET|POST /net-metering`, `PATCH /net-metering/:id/status` · `GET|POST /contractors` · `GET|POST /milestones`, `POST /milestones/:id/evidence` (multipart, field `photo`), `GET /milestones/:id/evidence/:eid/file`, `PUT /milestones/:id/invoice`, `POST /milestones/:id/transition`, `POST /milestones/:id/pay` · `GET /dashboard`

## Security notes
Helmet sets response headers on the API. Credentialed CORS uses the exact frontend origins in `CLIENT_ORIGIN`. With `COOKIE_SAMESITE=none`, unsafe browser requests require an allowed Origin, including login. Signed payment callbacks authenticate independently. Multipart uploads and CSV exports are limited per IP per Express process to 90 and 30 requests respectively per 15 minutes. Authentication endpoints have their own limits.

## Not ported from the earlier Vite/Supabase prototype
Google sign-in, the Python AI helper, WhatsApp, weather, forecast, equipment registry, languages, offline mode. The data model leaves room for them; say which to bring over next.

## Permit checklist automation

Run `npm --prefix backend run seed` to install the Residential rooftop and Commercial templates. An admin can manage templates through `/api/permit-templates` (GET, POST, or GET/PATCH/DELETE by ID). Project managers and admins can apply active templates of the matching type from the project page. Set the project start date in the picker if it is missing. Applying again skips existing checklist titles.

In **Permits & Approvals**, choose an approved admin or a permit staff member assigned to the project. Attach PDF, JPEG or PNG documents up to 10 MiB each. Approving the final open item advances a Permitting project to Design.

The long-running Express server checks reminders at 08:00 UTC daily. An admin can run the same job immediately with `POST /api/notifications/run-reminders`. The assignee sees a bell notification for items due through the third upcoming UTC date and a separate reminder once overdue. Repeated runs preserve the existing reminder and its read state. A serverless deployment needs an external scheduler to invoke the trigger.

To run the database-backed workflow test, set `TEST_MONGODB_URI` to a test MongoDB server and run `npm --prefix backend test`. The test creates and drops a uniquely named database. The task/report and customer-portal suites also need `MONGODB_TEST_URI` and `MONGODB_CUSTOMER_TEST_URI` (full database URIs, e.g. `mongodb://127.0.0.1:27017/sf_features_test`).

## Design layouts

Open **Designs** from a project or the sidebar. Project staff upload DWG, DXF, PDF, PNG or JPEG files up to 50 MiB. Each revision keeps the previous download and starts a new Draft. Select a version to preview its image or PDF, see its CAD metadata, download it or comment.

Project managers and admins can approve or reject the current revision after submission for review. Rejection requires a comment. The sharing panel grants file-level access to an individual or a contractor company and optionally enables comments. A recipient can open the shared file from the Designs sidebar without gaining access to other project data. External links download one selected version and stop working at expiry or revocation.

Production serves objects from the private S3 bucket through the original authorized URLs. `UPLOAD_DIR` provides temporary staging space. Local development without S3 keeps uploads there. The MongoDB-backed design tests run with the existing `TEST_MONGODB_URI` setting.

## Manual contractor payouts

Finance and admins use **Payments → Finance payout queue**. Enter accountant-confirmed rules for each applicable TDS section. Each policy specifies retention and TDS percentages and bases, and GST handling (inclusive, exclusive or none). Explicit zero rates are supported. Calculations use INR paise and round each component half up. Net payable equals the GST-inclusive gross less retention and TDS.

Review the quote before approval. Approval freezes the rates, bases and amounts on the milestone. A previously approved milestone requires a reviewed breakdown before release. Historical paid milestones retain their original records and have blank calculation columns in the CSV when no snapshot exists.

Release creates a manual processing attempt. Make the payment externally and record its transaction reference, or record a failure reason. Retry creates a new attempt linked to the failed one. Finance can export the accounting CSV from the queue. Each payout state change and its actor are stored atomically on the milestone.

Set `CONTRACTOR_ENCRYPTION_KEY` in the backend environment to 32 random bytes encoded as 64 hex characters before entering optional contractor identifiers. Store the key in your secret manager. Finance and admins can replace identifiers under **Contractors** and see their last four characters. Entering a bank account clears the UPI ID and vice versa.

The manual provider works without callback configuration. To enable a trusted reconciliation integration, configure `PAYOUT_WEBHOOK_SECRET` (at least 32 characters) and send JSON to `POST /api/payouts/webhook`. Include `milestone` and a `result` containing the released attempt's UUID `key`, `status` (paid or failed), and its external `reference` or failure `reason`. Send a Unix-seconds timestamp in `X-Payout-Timestamp` and the lowercase hex HMAC-SHA256 of the timestamp, a literal period, and the exact request bytes in `X-Payout-Signature`. The acceptance window is five minutes. Identical results can be replayed safely. No bank or UPI transfer is initiated.

## Administration and reports

**Users & Roles** supports identity edits, deactivation, reactivation and password resets. Give the reset link to the intended user through a private channel. It expires in 30 minutes, is single-use and supersedes earlier links. Deactivation, email changes and password resets invalidate earlier sessions. The last active approved admin is protected. Under **Contractors**, admins and project managers can edit or deactivate a company while preserving its milestone history.

Admins can filter **Audit log** by project, actor, exact action and UTC date range. The JSON endpoint `GET /api/audit` accepts `project`, `user`, `action`, inclusive `from`, exclusive `to`, `page` and `limit` (default 25, maximum 100). Its CSV export uses the same filters. Admin dashboard totals use frozen net amounts and identify legacy records without a breakdown.

The dashboard links to role-scoped CSVs at `/api/reports/projects.csv`, `permits.csv` and `payments.csv`. Project access matches the project list. Permit reports are for project staff. Payment reports cover the manager's projects, the contractor's own company, or all projects for finance and admins. The detailed accounting CSV remains restricted to finance and admins.

## Deploy: Render (backend) + Vercel (frontend)

1. **Database:** create a free MongoDB Atlas cluster, a database user, and allow network access from `0.0.0.0/0` (Render's free tier has no fixed IPs). Copy the `mongodb+srv://…/solarflow` connection string.
2. **Backend:** in Render choose **New → Blueprint**, pick this repo and branch. [render.yaml](render.yaml) creates `solarflow-backend`. Fill `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CONTRACTOR_ENCRYPTION_KEY` (64 hex characters) and, for now, `CLIENT_ORIGIN=https://placeholder.invalid`. Each start seeds the admin and permit templates if missing. Check `https://<service>.onrender.com/api/health`.
3. **Frontend:** in Vercel import the repo with Root Directory `frontend` and set `BACKEND_URL=https://<service>.onrender.com`. Do not set `NEXT_PUBLIC_DEMO_*` on a public deployment.
4. Set Render's `CLIENT_ORIGIN` to the exact Vercel URL (no trailing slash). Render restarts the service.

Free-tier limits: Render sleeps after 15 idle minutes, so the first request can take about a minute, and uploaded files are lost on restart because `ALLOW_LOCAL_UPLOADS=true` uses the ephemeral disk. Configure the `S3_*` variables (for example Cloudflare R2) for durable files.

## Deployment environment

| Variable | Purpose |
|---|---|
| `NODE_ENV`, `PORT` | Use production for deployment. Express defaults to 4000. |
| `MONGODB_URI` | Authenticated MongoDB connection string for the application database. A container needs a reachable database hostname. |
| `JWT_SECRET`, `SESSION_HOURS` | Random signing secret of at least 32 characters in production. Session lifetime defaults to eight hours. |
| `CLIENT_ORIGIN` | Comma-separated exact HTTPS frontend origins, without trailing slashes. Reminder links use the first origin. |
| `BACKEND_URL` | Express origin reachable by Next.js. Set at frontend build time. Compose uses the internal backend service. |
| `COOKIE_SAMESITE` | Defaults to lax. Production cookies are Secure and httpOnly. Use none only when cross-site cookies are needed. |
| `TRUST_PROXY_HOPS` | Number of trusted reverse proxy hops to Express, default zero. Configure to match the actual network path. |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION` | Production requires a private bucket and HTTPS endpoint. Region defaults to us-east-1. |
| `S3_ACCESS_KEY`, `S3_SECRET_KEY` | Application credentials for reading, writing and removing objects in that bucket. |
| `UPLOAD_DIR` | Private writable staging directory. Defaults to uploads, or /tmp/uploads on Vercel. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Configure together to deliver new reminders through Resend using a verified sender. Omit both for in-app delivery only. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | First-admin seed inputs. Use an unused email and a unique password. |
| `CONTRACTOR_ENCRYPTION_KEY`, `PAYOUT_WEBHOOK_SECRET` | Contractor encryption and optional signed payout reconciliation, described above. |
| `DEMO_LOGIN` | Set to true for a public demo: the sign-in page's role buttons open one demo account per staff role, and an empty database gets sample data. Anyone who can reach the site gets that role. The backend Docker image sets it to true because the sign-in page has no password form; set `DEMO_LOGIN=false` to switch it off. |
| `ALLOW_LOCAL_UPLOADS` | Set to true to run production without S3. Files are stored on the local disk. |
| `NEXT_PUBLIC_DEMO_FALLBACK` | Frontend only. True switches to the in-memory demo API when no backend answers. Leave unset with a real backend. |
| `TEST_MONGODB_URI` | Isolated MongoDB server for integration tests. Use a separate test bucket when testing S3. |

## Production checklist

1. Provision authenticated MongoDB and a private S3-compatible bucket with encryption and versioning. Inject secrets through the deployment environment. If migrating existing uploads, pause uploads, copy the **contents** of the old upload directory to the bucket root preserving relative paths, compare object counts and sizes, and verify representative downloads before switching the backend. Retain the original until verification finishes.
2. Configure the environment table. Terminate TLS at the trusted ingress, forward to the loopback-bound frontend, and restrict direct access to Express. Have the ingress overwrite forwarded headers. For multiple backend replicas, enforce aggregate rate limits at ingress as well.
3. Build and start the application with `docker compose up -d --build backend frontend`. Use a managed production MongoDB. The bundled Mongo service is for local development. Bootstrap once with `docker compose exec backend npm run seed`. Check the proxied `/api/health` endpoint; it returns 503 if the database ping fails.
4. Run a persistent backend process for the daily reminders and the email worker, which polls once per minute. Each queued message has a retry schedule and provider idempotency key. After eight failed attempts the worker records a failure in the audit log. Users can turn email reminders off in the bell while continuing to receive in-app notifications. Verify a real delivery to an authorized test mailbox when commissioning the sender.
5. Test login, an admin reset, a restricted report, an uploaded-file download and a denied out-of-scope request. The GitHub Actions workflow runs the backend tests with MongoDB and private S3-compatible storage and builds the frontend on pushes and pull requests.

**Backup and restore.** Schedule encrypted MongoDB backups or provider snapshots with retention and restricted access. Keep bucket versions and the contractor encryption key independently recoverable. Restore a MongoDB backup into an isolated database with the matching bucket snapshot and keys, disable notification delivery there, and verify historical downloads, audit events and payout records before relying on the backup.

## Git
```bash
git init && git add . && git commit -m "Initial SolarFlow OS (Next.js, Express, MongoDB)"
git branch -M main && git remote add origin <your GitHub repo URL> && git push -u origin main
```
`.env` files and uploads are git-ignored; commit only the `.env.example` files.

