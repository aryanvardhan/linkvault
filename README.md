Aryan Vardhan, 25CS60R52

Tech Stack

  > Frontend: React + Vite + Tailwind CSS
  > Backend: Node.js + Express.js
  > Database: SQLite 
  > Auth: JWT
  > File Upload: Multer (stored locally)

Repository Structure

  > `frontend/`: React application
  > `backend/`: Express API, SQLite schema/initiation, and storage of files

Setup Instructions

  Prerequisites
    > Node.js v18.20.8
    > npm v10.8.2

  i) Backend Setup

    1. `cd backend`
    2. `cp .env_sample .env` 
    2. `Set a good jwt secret in .env`
    2. `npm install`
    3. `npm run dev`

  By default backend runs on `http://localhost:4000`.

  Backend Environment Variables:

    > `PORT`: backend port (default `4000`)
    > `JWT_SECRET`: secret used to sign JWT tokens
    > `FRONTEND_URL`: allowed frontend origin for CORS and share URL generation
    > `DB_PATH`: SQLite file path (default `./data/linkvault.db`)
    > `DEFAULT_EXPIRY_MINUTES`: default share expiry in minutes (default `10`)
    > `MAX_FILE_SIZE_MB`: max upload size in MB (default `10`)
    > `CLEANUP_INTERVAL_SECONDS`: cleanup scheduler interval in seconds (default `60`)

  (Note: I did not put the frontend .env file in .gitignore as it does not contain confidential info like the jwt secret in backend)

  ii) Frontend Setup

    1. Open a new terminal.  
    2. `cd frontend`
    3. `npm install`
    4. `npm run dev`

    By default frontend runs on `http://localhost:5173`.


API Overview

  Base URL: `http://localhost:4000`

  Authentication APIs

  > `POST /api/auth/register`
    Creates a new user account.

    Request body:
    json
    {
      "email": "user@example.com",
      "password": "password"
    }
    

    Responses:
      > `201`: account created, returns JWT + user
      > `400`: invalid input
      > `409`: email already exists

  > `POST /api/auth/login`
    Logs in an existing user.

    Request body:
    json
    {
      "email": "user@example.com",
      "password": "password"
    }
    

    Responses:
      > `200`: login success, returns JWT + user
      > `400`: missing credentials
      > `401`: invalid credentials

  > `GET /api/me`
    Returns current user if `Authorization: Bearer <token>` is valid.

    Responses:
      > `200`: `{ "user": <user object or null> }`

  Share APIs

  > `POST /api/shares/upload`
    Creates a share from either text or file.

    Request type: `multipart/form-data`

    Accepted fields:
    > `textContent` (string) OR `file` (binary), exactly one required
    > `expiresAt` (optional, datetime)
    > `password` (optional)
    > `oneTimeView` (optional boolean)
    > `maxViews` (optional positive integer)
    > `maxDownloads` (optional positive integer)
    > `ownerOnly` (optional boolean, requires authenticated user)

    Responses:
      > `201`: share created with `token`, `shareUrl`, `deleteToken`, expiry metadata
      > `400`: invalid input, invalid expiry, invalid upload, unsupported file type, etc.
      > `401`: owner-only requested without login

  > `GET /api/shares/:token/meta`
    Fetches metadata and current counters for a share.

    Optional query:
    > `password=...` for password-protected links

    Responses:
      > `200`: metadata returned
      > `401`: incorrect/missing password where required
      > `403`: invalid link / expired / owner-only violation / policy rejection

  > `POST /api/shares/:token/resolve`
    Resolves the link content.
    > For text shares: returns text payload
    > For file shares: returns download path

    Request body:
    json
    {
      "password": "optional-if-protected"
    }
    

    Responses:
      > `200`: content resolution success
      > `401`: password required or incorrect password
      > `403`: invalid link, expired, view limit reached, owner-only violation

  > `GET /api/shares/:token/download`
    Downloads file for file-based share.

    Optional query:
    > `password=...` for password-protected file links

    Responses:
      > `200`: file stream starts
      > `400`: share is not file type
      > `401`: password required or incorrect password
      > `403`: invalid link / expired / owner-only violation / download limit reached
      > `404`: file missing on disk

  > `DELETE /api/shares/:token`
    Deletes share (soft delete, then cleanup job removes permanently).

    Authorization options:
    > owner authenticated via JWT, OR
    > correct `deleteToken` in query/body

    Responses:
      > `200`: deleted
      > `403`: invalid share or not authorized to delete

  > `POST /api/shares/admin/run-cleanup`
    Manual cleanup trigger for expired/deleted shares.

    Response:
      > `200`: `{ "removedCount": number }`

  Health API

  > `GET /api/health`
    Returns API health status.

  Response:
    > `200`: `{ "status": "ok", "service": "linkvault-backend" }`

Functional Requirements that I implemented:

  > Upload plain text or file (one at a time)

  > Unique hard-to-guess share token generation

  > Access only through tokenized URL

  > No public listing/search endpoint

  > Optional custom expiry + default 10-minute expiry

  > Graceful denial for invalid/expired access

  > Text display and copy-to-clipboard support

  > File download support

  > Frontend and backend validation

Bonus Features that I implemented:

  > Password-protected links

  > One-time view links

  > Maximum view count

  > Maximum download count

  > Manual delete option via delete token

  > Authentication and user accounts

  > User-based access control (`ownerOnly` links)

  > File size limit and file type validation

  > Background cleanup job for expired/deleted records

Design Decisions

  > SQLite was selected for ease of use, lower overhead, and familiarity with it.

  > Tokens are generated using cryptographically secure randomness and stored uniquely.

  > Share passwords are never stored in plain text as a standard security measures; bcrypt hashes are used.

  > Expiry is enforced in two layers: request-time validation and scheduled cleanup, thus ensuring no expired links are accessible.

  > File contents are stored on disk while metadata/textdata is stored in DB.

Assumptions and Limitations

  > Storage backend for files is done locally (`backend/src/uploads`), only suitable for local usage, a proper production environment would have to use cloud based storage

  > File validation uses only a blocklist and size checks, thus it can be vulnerable to malware.

  > There is no global rate-limiting or anti-abuse mechanism in current implementation.

  > Cleanup job runs periodically; expired/deleted items persist until next cycle.

  > There is no email verification, password reset, or account recovery flow.

  > `POST /api/shares/admin/run-cleanup` is not access-restricted in current implementation which is unsuitable for a production deployment.
  
  > Session handling is basic JWT-on-client storage, there is no proper session lifecycle management such as inactivity timeout or automatic logout across tabs/devices.
