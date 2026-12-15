# Team Capacity Planner

A small MERN application that shows weekday capacity and prevents new allocations from over-booking a team member.

## Requirements

- Node.js 20+ and npm
- MongoDB running as a **replica set** (MongoDB Atlas works too). Transactions are used to make concurrent allocation requests safe.

## 1. Start MongoDB locally (Docker)

From the project root:

```bash
docker compose up -d
```

Wait a few seconds, then initialise the single-node replica set once:

```bash
docker exec team-capacity-mongo mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"
```

If it says the replica set is already initialised, continue. Alternatively, use a MongoDB Atlas connection string whose cluster supports transactions.

## 2. Backend install, seed and run

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

Backend: `http://localhost:5000/api/health`

For Atlas, replace `MONGODB_URI` in `backend/.env` with your own connection string. Do not commit `.env`.

## 3. Frontend install and run

Open a second terminal from the project root:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## 4. Tests

```bash
cd backend
npm test
```

The tests run with one command. `legacy/dateUtils.test.js` reproduces the old helper bugs; `src/utils/allocationRules.test.js` covers the core capacity rules.

## API summary

- `GET/POST /api/members`
- `GET/POST /api/projects`
- `GET/POST /api/leaves`
- `GET/POST /api/allocations`
- `PUT/DELETE /api/allocations/:id`
- `GET /api/members/:id/availability?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET /api/reports/utilization?weekStart=YYYY-MM-DD` (weekStart must be Monday)

A rejected allocation returns HTTP `409` and a `conflicts` array containing `date`, `capacity`, `alreadyBooked`, and `requested` for **every** conflicting working day.

## Design decisions and trade-offs

- **Data model:** Members, Projects, Allocations and Leaves are separate Mongoose collections. Allocation stores date-only strings (`YYYY-MM-DD`) rather than JavaScript timestamps. Since this format is fixed-width ISO, lexical range comparisons are chronological and are not affected by server timezone. `capacityVersion` is an internal member field used to serialise writes.
- **Working days:** Date helpers parse date-only values using UTC calendar components. Monday-Friday are counted; weekends are skipped. Both endpoints of a date range are inclusive. Weekend-only ranges are rejected.
- **Conflict check:** The authoritative check lives in `allocationService.js`, on the server, not in React. It loads overlapping allocations and leaves, calculates each weekday separately, and treats leave capacity as zero. PUT excludes the allocation being edited.
- **Concurrency:** Create/update operations run in a MongoDB transaction and increment the member's `capacityVersion` document in that same transaction before reading bookings. Concurrent transactions for the same member therefore contend on the same member document; MongoDB aborts/retries a write-conflicting transaction, and the retried check sees the committed booking. This requires a replica set or Atlas (standalone MongoDB does not support transactions). This is a single-member serialization strategy, not a distributed lock service.
- **Leave creation:** A leave request is also serialized against allocation writes and rejected with 409 if existing bookings overlap the requested leave. This avoids making already-booked hours silently exceed zero leave-day capacity.
- **Utilization:** `availableHours` is the sum of weekday capacity after leave. `bookedHours` is the sum of weekday allocations. Utilization is `bookedHours / availableHours * 100`, rounded to a whole percent. If available hours are zero, utilization is shown as `0%` and status is `on leave` (no division by zero).
- **Frontend:** The weekly grid is intentionally simple. It refreshes data after a successful allocation and displays the server's per-date 409 details. It includes loading, API-down and retry states.

## Part B — legacy date utility bug table

| Bug | How found | Root cause | Fix |
|---|---|---|---|
| Last date was excluded | Mon-Fri test expected 5 but returned 4 | Loop used `d < last` although range is inclusive | Iterate through `d <= last` |
| Saturday was counted as a weekday | Mon-Sun test expected 5 but returned 6 | `getDay() !== 0 && !== 7`; JavaScript uses 6 for Saturday and 0 for Sunday | Use UTC weekday and accept only 1 through 5 |
| Ranges touching at an endpoint did not overlap | Shared-end-date test failed | Strict `<` comparisons excluded equal endpoints | Use inclusive `<=` comparisons |
| Empty allocations threw an error | Empty-array test failed | `reduce` had no initial accumulator | Add initial value `0` |
| Conflict helper considered weekend days and used timezone conversion | Endpoint conflict regression and code inspection | Loop checked every calendar day and `toISOString()` converted local dates to UTC | Parse date-only values in UTC, skip Saturday/Sunday, compare ISO date strings |

The corrected legacy helper remains in `legacy/dateUtils.js` and its tests are kept as regression tests. Part A uses the newer shared date-only helpers in `src/utils/dateUtils.js`; it does not depend on the legacy module, keeping the API logic separate from the debugging exercise.

## Assumptions

- Allocation `hoursPerDay` applies to every working day in its inclusive date range; it does not apply on weekends.
- A date range must contain at least one Monday-Friday date.
- Leave makes capacity zero. To preserve that invariant, leave creation is rejected if any allocation already exists on one of its working days.
- Utilization denominator is available capacity hours after leave, not the member's theoretical full-week hours.
- The UI's week navigation moves by seven calendar days and displays Monday-Friday.

## What I would improve with another day

- Add pagination, search and richer member/project/leave management screens.
- Add integration tests using a disposable replica-set MongoDB, including simultaneous requests from two clients.
- Add authentication/authorisation, request rate limits, structured logging and API schema documentation.
- Add stronger validation for duplicate leave ranges and audit history for allocation changes.

## Known limitations

- The UI does not include member/project creation or allocation editing/deletion; those backend endpoints are available where required.
- The seed script clears the four collections before inserting demo data. Run it only against a development database.
- Transactions need MongoDB replica-set support. A plain standalone MongoDB server will fail transaction operations.
- The capacity check serialises allocations per member; broader multi-document workflows may need additional retry/error handling in a production deployment.

## AI usage and time spent

- AI assistance was used to help draft the project structure, implementation, tests and documentation. The implementation should be reviewed and explained by the author before submission.
- Actual time spent: **replace this line with your real measured time before submitting.** Do not claim an estimate as actual time.

## Git history

Part B is intentionally split into two commits: one adds regression tests while the legacy helper is still buggy; the next fixes the helper. See `git log --oneline`.
