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

# Optional local MongoDB
docker compose up -d mongo

# 1. backend  (http://localhost:4000)
cd backend
<<<<<<< HEAD
Copy-Item .env.example .env # set a unique JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD
=======
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
npm install
npm run seed:demo           # creates the admin plus sample data (use `npm run seed` for the admin only)
npm run dev

# 2. frontend (http://localhost:3000), in a second terminal
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```
Set `NODE_ENV=development` for local work. Sign in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set before running `npm run seed:demo`. Customers are created by an admin in **Customers & Requests** and get an approved customer account; existing customer-name-only projects remain unchanged until an admin links an account. Other accounts created through registration still require approval and role assignment. The frontend now uses the Express API; it no longer supplies mock data or a hardcoded admin. Existing browser `localStorage` data is left untouched and is not automatically imported into MongoDB. Run backend tests with `npm test` inside `backend`.

<<<<<<< HEAD
The browser talks to Next.js; `/api/*` is proxied to Express by `frontend/next.config.mjs`, so the login cookie is same-origin. For local development, `BACKEND_URL` defaults to `http://localhost:4000`. Docker builds use `http://backend:4000`; when building an image for another backend URL, set the frontend Docker build argument `BACKEND_URL` to that URL.
=======
The browser only talks to Next.js; `/api/*` is proxied to Express (see `frontend/next.config.mjs`), so the login cookie is same-origin and no CORS setup is needed. For Vercel, select `frontend` as the project Root Directory and set `BACKEND_URL` to the deployed Express origin before building. See [STARTUP.md](STARTUP.md) for the approval and persistence check.
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)

## What is built (MVP core)
- **Auth:** register, login, logout; bcrypt passwords; JWT in an httpOnly cookie; admin approval for new accounts; roles `admin`, `project_manager`, `engineer`, `contractor`, `finance`. The user is re-checked in the database on every request.
- **Projects:** create, list, search, filter, detail with workflow and activity log, status change, archive.
- **Permits:** checklist items per project, status changes, a reason is required for Rejected or Blocked, overdue flags, completion %.
- **Net metering:** applications with status history, a "why is it stuck" view (who it is waiting on, days waiting, next action), authority scorecard from your own history.
- **Contractor milestones:** the flow is evidence and invoice, then verification, then approval, then recording payment. A milestone cannot be submitted without a photo that carries a location for every required kind plus an invoice. The person who verified cannot also approve. Payment needs a transaction reference. No money is moved.
- **Dashboard:** counts scoped to what the signed-in user may see.
- **Operations tasks:** persistent assigned work with project links, priority, due date, status history, filters, summary counts, and overdue indicators. Admins and project managers create and edit; assignees can update their own task status.
- **Daily reports:** date-based status snapshots derived from saved task history, scoped to the signed-in user; staff can add operational notes and download CSV or print.
- **In-app notifications:** task assignment and status-change events plus deduplicated approaching-deadline and overdue reminders. The hourly reminder scheduler runs in the long-lived Express server process and sends no email or SMS.
- **Customer dashboard:** linked customers see only their own project progress, estimated completion, permit/net-metering status, milestones, customer actions, required documents, and support requests. Sensitive contract values, internal project notes, payment references, and private permit reasons are not returned to customer APIs.
- **Customer and admin operations:** admins create/edit customer accounts and link them to projects and project teams. Customers can submit support requests; admins and assigned project teams can update the status and customer-visible response.
- **Near-real-time refresh:** authenticated pages poll the backend every 10 seconds while visible and refresh when a browser tab becomes visible again. Project, permit, net-metering, milestone, and support-request changes are stored in MongoDB and surfaced as scoped in-app notifications. This avoids new infrastructure and works with the existing serverless-compatible API, but updates are polling-based rather than push/WebSocket delivery.

## Authorization (enforced by the API, not just hidden in the UI)
| Area | admin | project_manager | engineer | contractor | finance | customer |
|---|---|---|---|---|---|---|
| Projects | all | assigned | assigned | only those with their milestones | all (read) | linked projects |
| Permits, net metering | yes | assigned | assigned | no | no | no |
| Milestones | all | assigned projects | no | own company only | read; approve, record payment | no |
| Users and roles | yes | no | no | no | no | no |
| Operations tasks | all | create/edit; assigned projects | assigned projects; own status | own assigned tasks; status only | own assigned tasks; read | no |
| Daily reports | all | assigned projects | assigned projects | own assigned tasks | own assigned tasks | no |
| Notifications | own | own | own | own | own | own |
| Customer dashboard and requests | no | no | no | no | no | linked projects only |
| Customer account management and assignment | yes | no | no | no | no | no |

"Assigned" means the user is the project's manager or engineer. Out-of-scope records return 404.

## API (all under /api)
`POST /auth/register|login|logout`, `GET /auth/me` · `GET|PATCH /users` (admin) · `GET|POST /projects`, `GET|PATCH /projects/:id` · `GET|POST /permits`, `PATCH|DELETE /permits/:id` · `GET|POST /net-metering`, `PATCH /net-metering/:id/status` · `GET|POST /contractors` · `GET|POST /milestones`, `POST /milestones/:id/evidence` (multipart, field `photo`), `GET /milestones/:id/evidence/:eid/file`, `PUT /milestones/:id/invoice`, `POST /milestones/:id/transition`, `POST /milestones/:id/pay` · `GET /dashboard`

Operations additions: `GET|POST /tasks`, `GET /tasks/assignees`, `PATCH /tasks/:id` · `GET /reports/daily?date=YYYY-MM-DD`, `GET /reports/daily.csv?date=YYYY-MM-DD`, `POST /reports/daily/notes` · `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`.

Customer additions: `GET /customer/overview`, `POST /customer/requests` · admin customer accounts: `GET|POST /users/customers`, `PATCH /users/:id` · customer support inbox: `GET /support-requests`, `PATCH /support-requests/:id` · project assignment options: `GET /projects/assignments`.

## Security notes
<<<<<<< HEAD
Inputs are validated with zod; errors go through one handler; helmet, rate limiting on login and register, JSON body limit, uploads checked by size, type and file signature and stored outside any public folder, served only through an authenticated route. API requests now require a valid approved-user session; there is no anonymous administrator fallback. Customer project linkage is an optional additive `Project.customerAccount` reference; old project records remain readable and are not automatically assigned. Before production: set a strong `JWT_SECRET`, use HTTPS (cookies become `secure` when `NODE_ENV=production`), add CSRF protection if you ever serve the API from a different site than the frontend (`COOKIE_SAMESITE=none`), and move uploads to object storage. The deadline scheduler requires a continuously running `backend/src/server.js` process and MongoDB; exporting `backend/index.js` alone in a serverless host does not run it. Polling requires no new service or environment variable.

## Not ported from the earlier Vite/Supabase prototype
Documents and CAD files, Google sign-in, password reset, the Python AI helper, WhatsApp, weather, forecast, equipment registry, languages, offline mode. The data model leaves room for them; say which to bring over next.
=======
Helmet sets response headers on the API. Credentialed CORS uses the exact frontend origins in `CLIENT_ORIGIN`. With `COOKIE_SAMESITE=none`, unsafe browser requests require an allowed Origin, including login. Signed payment callbacks authenticate independently. Multipart uploads and CSV exports are limited per IP per Express process to 90 and 30 requests respectively per 15 minutes. Authentication endpoints have their own limits.

## Not ported from the earlier Vite/Supabase prototype
Tasks, Google sign-in, the Python AI helper, WhatsApp, weather, forecast, equipment registry, languages, offline mode. The data model leaves room for them; say which to bring over next.

## Permit checklist automation

Run `npm --prefix backend run seed` to install the Residential rooftop and Commercial templates. An admin can manage templates through `/api/permit-templates` (GET, POST, or GET/PATCH/DELETE by ID). Project managers and admins can apply active templates of the matching type from the project page. Set the project start date in the picker if it is missing. Applying again skips existing checklist titles.

In **Permits & Approvals**, choose an approved admin or a permit staff member assigned to the project. Attach PDF, JPEG or PNG documents up to 10 MiB each. Approving the final open item advances a Permitting project to Design.

The long-running Express server checks reminders at 08:00 UTC daily. An admin can run the same job immediately with `POST /api/notifications/run-reminders`. The assignee sees a bell notification for items due through the third upcoming UTC date and a separate reminder once overdue. Repeated runs preserve the existing reminder and its read state. A serverless deployment needs an external scheduler to invoke the trigger.

To run the database-backed workflow test, set `TEST_MONGODB_URI` to a test MongoDB server and run `npm --prefix backend test`. The test creates and drops a uniquely named database.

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
| `TEST_MONGODB_URI` | Isolated MongoDB server for integration tests. Use a separate test bucket when testing S3. |

## Production checklist

1. Provision authenticated MongoDB and a private S3-compatible bucket with encryption and versioning. Inject secrets through the deployment environment. If migrating existing uploads, pause uploads, copy the **contents** of the old upload directory to the bucket root preserving relative paths, compare object counts and sizes, and verify representative downloads before switching the backend. Retain the original until verification finishes.
2. Configure the environment table. Terminate TLS at the trusted ingress, forward to the loopback-bound frontend, and restrict direct access to Express. Have the ingress overwrite forwarded headers. For multiple backend replicas, enforce aggregate rate limits at ingress as well.
3. Build and start the application with `docker compose up -d --build backend frontend`. Use a managed production MongoDB. The bundled Mongo service is for local development. Bootstrap once with `docker compose exec backend npm run seed`. Check the proxied `/api/health` endpoint; it returns 503 if the database ping fails.
4. Run a persistent backend process for the daily reminders and the email worker, which polls once per minute. Each queued message has a retry schedule and provider idempotency key. After eight failed attempts the worker records a failure in the audit log. Users can turn email reminders off in the bell while continuing to receive in-app notifications. Verify a real delivery to an authorized test mailbox when commissioning the sender.
5. Test login, an admin reset, a restricted report, an uploaded-file download and a denied out-of-scope request. The GitHub Actions workflow runs the backend tests with MongoDB and private S3-compatible storage and builds the frontend on pushes and pull requests.

**Backup and restore.** Schedule encrypted MongoDB backups or provider snapshots with retention and restricted access. Keep bucket versions and the contractor encryption key independently recoverable. Restore a MongoDB backup into an isolated database with the matching bucket snapshot and keys, disable notification delivery there, and verify historical downloads, audit events and payout records before relying on the backup.
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)

## Git
```bash
git init && git add . && git commit -m "Initial SolarFlow OS (Next.js, Express, MongoDB)"
git branch -M main && git remote add origin <your GitHub repo URL> && git push -u origin main
```
`.env` files and uploads are git-ignored; commit only the `.env.example` files.
