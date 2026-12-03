# ShieldForce Backend

Node.js / Express 5 / MongoDB API for bouncer and recruiter accounts.

## Requirements

- Node.js 22 LTS (Node 20.19+ should also work with the locked dependencies)
- MongoDB Atlas or a local MongoDB instance
- 2Factor account/API key for SMS OTP
- Cloudinary account for profile photos, certificates and private KYC documents

## Local setup

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Fill in every required value in `.env`. Generate a JWT secret with:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
   ```

   Never commit `.env` or send it in a ZIP.

4. Create MongoDB indexes once before deploying or using a production database:

   ```bash
   npm run db:indexes
   ```

   Review duplicate records first if this is an existing database. Unique indexes will fail if duplicate email, phone, GSTIN, or application records already exist.

5. Start the API:

   ```bash
   npm run dev
   ```

   Default port: `5080`.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | No | Use `production` in deployment |
| `PORT` | No | API port; default `5080` |
| `CLIENT_URL` | Yes in deployment | Allowed frontend origins; comma-separated if multiple |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Random secret, minimum 32 characters |
| `TWO_FACTOR_API_KEY` | Yes | SMS OTP provider API key |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary account |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `COOKIE_SAME_SITE` | No | `lax` by default; use `none` only for cross-site HTTPS deployments |
| `COOKIE_DOMAIN` | No | Cookie domain, only if your deployment requires it |
| `LOG_LEVEL` | No | Winston log level |
| `MONGO_MAX_POOL_SIZE` | No | MongoDB connection pool maximum |
| `MONGO_MIN_POOL_SIZE` | No | MongoDB connection pool minimum |

For a frontend hosted on a different site from the API, configure `COOKIE_SAME_SITE=none`, HTTPS, and the exact frontend origin in `CLIENT_URL`. Do not use wildcard CORS origins with credentialed cookies.

## Main API areas

- `/api/auth` — bouncer/recruiter registration, phone verification, login, refresh, logout and password reset
- `/api/bouncer` — bouncer profile, dashboard, jobs, applications, notifications, reviews and inquiries
- `/api/bouncer/kyc` — private Aadhaar document upload and management
- `/api/bouncer/availability` — availability management
- `/api/recruiter` — bouncer discovery, saved/contacted candidates, jobs and applicant pipeline
- `/health` — process liveness
- `/health/ready` — MongoDB readiness

## Job and application data consistency

Both sides now use the same collections:

- Recruiter jobs are stored in `Job` with `recruiterId`.
- Published jobs use `ACTIVE` in the database, which is what the bouncer job feed reads. The recruiter API presents that status as `PUBLISHED`.
- Applications are stored in `JobApplication` using `jobId` and `bouncerId`.
- Recruiter applicant review stages are stored in `pipelineStage`; bouncer application status remains in `status`.

This avoids maintaining two competing job and application collections.

## Security notes

- Passwords are hashed with bcrypt before storage.
- Access JWTs are short-lived; refresh tokens are stored as hashes and rotated.
- Phone OTP and password reset sessions expire and have attempt limits.
- Authentication and OTP endpoints have stricter rate limits than the general API.
- Request logs do not include bodies, cookies, authorization headers, OTPs or query strings.
- KYC files are uploaded as authenticated Cloudinary assets; only the last four Aadhaar digits are stored in MongoDB. The format check is not Aadhaar identity verification.
- The default rate-limit store is in-memory. Before running multiple API instances, configure a shared Redis-backed store so limits are consistent across instances.
- Production MongoDB indexes are created explicitly with `npm run db:indexes`; do not rely on automatic index creation at application startup.

## Checks

```bash
npm run check
npm test
```

The included automated tests cover JavaScript syntax, bouncer age validation, health endpoint behavior, validation responses and authentication route protection. They do not replace staging tests against a real MongoDB database, the live SMS provider and Cloudinary. Run registration, OTP, password reset, recruiter job publishing, bouncer application and recruiter applicant status flows in a staging environment before production launch.
