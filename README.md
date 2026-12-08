# itue301-exam-24DCE137-set-B

## MediSlot - Set B

ITUE301 exam practical for roll number **24DCE137**. This project uses React, Express, and MongoDB with Mongoose. MongoDB is a NoSQL document database; this project does not use SQL.

## Requirements and setup

- Node.js 20 or newer and npm
- MongoDB Community Server (or a MongoDB Atlas database)
- Optional: enter `SEED_DOCTOR_*` details in `backend/.env` to create a doctor login for local route testing

Open three terminals:

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edit .env and set MONGO_URI and a long random JWT_SECRET. The optional SEED_DOCTOR_* values create a doctor login for local verification.
npm run seed
npm start
```

```powershell
cd backend
npm run verify
```

In a third terminal, start the frontend:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The API starts at `http://localhost:5000`; Vite prints the frontend URL (normally `http://localhost:5173`). The seed script adds three doctors and marks one unavailable. If `SEED_DOCTOR_EMAIL`, `SEED_DOCTOR_PASSWORD`, and `SEED_DOCTOR_PHONE` are set in the private `.env`, it also creates a doctor login. Otherwise, create that user in MongoDB with a bcrypt-hashed password and `role: "doctor"`. Public registration always creates patients.

## API

All application routes start with `/api/v1`.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET | `/doctors` | Public; 60-second cache |
| PATCH | `/doctors/:id` | Doctor |
| POST | `/appointments` | Patient |
| GET | `/appointments/my` | Patient |
| PATCH | `/appointments/:id/cancel` | Appointment owner |
| PATCH | `/appointments/:id/status` | Doctor |

The User, Doctor, and Appointment Mongoose models use those exact MongoDB collection names. Appointment dates are stored at UTC midnight. A video visit costs 80% of the doctor's fee, rounded to the nearest rupee. The API checks for an existing non-cancelled booking before saving and returns 409 when a slot is occupied.

## Postman

Import `postman/MediSlot.postman_collection.json`. Run requests in collection order: register and log in a patient, log in the seeded doctor, list doctors, toggle availability and observe the invalidating MISS, then book, repeat the same request for a 409, view appointments, cancel, rebook, and advance status. The collection creates a unique test patient. Enter the doctor credentials from your private `.env` in the collection variables; do not export saved tokens or passwords.

## Richardson Maturity Model

The API reaches **Level 2**: it exposes resource-oriented URLs and uses HTTP methods and status codes for CRUD-style actions. It does not provide hypermedia controls that guide clients through next actions, so it does not reach Level 3.

## Performance evidence to record during the practical

Run `npm run build` from `frontend` before and after temporarily loading DoctorPanel eagerly, and record the main JavaScript asset size. Then restore the lazy import and run the build again. The after build should list a separate DoctorPanel chunk. Use the browser Network panel with Slow 3G to capture that chunk loading only on `/doctor`.

| Build | Main JS asset | DoctorPanel chunk |
|---|---:|---|
| Before lazy loading | 175,003 bytes | Not split |
| After lazy loading | 175,620 bytes | 475 bytes |

These are the raw sizes from `dist/assets` using the installed project dependencies. The DoctorPanel chunk is fetched only on its lazy route; because this practical's panel is only a placeholder, the lazy-loading runtime increases the main bundle by 617 bytes while moving 475 bytes into the separate chunk. Capture the build and Network evidence for the report on the exam machine.

## Cache timing evidence

The `npm run verify` script exercises the API against the configured local server, checks the 401/403/409/201 cases, verifies the status flow and rebooking, and records six local doctor-list samples. For the exam screenshot, repeat these calls in Postman and capture the `X-Cache` header. A doctor availability toggle clears the cache.

| Call | Cache | Response time (ms) |
|---|---|---:|
| 1 | MISS | 15 |
| 2 | HIT | 2 |
| 3 | HIT | 2 |
| 4 | MISS (after invalidation) | 5 |
| 5 | HIT | 2 |
| 6 | HIT | 2 |
| Average MISS |  | 10 |
| Average HIT |  | 2 |

In this local run, HIT reads averaged 2 ms versus 10 ms for MISS reads; actual times vary with the database location, network, and machine.

## Event listener evidence

After a successful booking, the API sends its 201 response and emits `appointment-booked` asynchronously. The listener waits two seconds to simulate a reminder. In the local verification run, the logger printed the POST 201 response in 9 ms; `[REMINDER] done` appeared about two seconds later.

## Scaling analysis

With three backend instances, each `node-cache` only knows its local values; doctor updates can leave stale doctor lists in the other instances. Replace it with a shared cache such as Redis and publish invalidations. An in-process EventEmitter delivers only inside the instance that emits it; use a shared queue or message broker for reminders. A read-then-write slot check can race across instances; enforce booking uniqueness atomically in MongoDB with a unique active-slot index or a transaction and handle duplicate-key errors. Stateless instances keep session and shared state outside the process.

## Screenshots and report

The exam report is `[RollNo]_SetB_Report.pdf` (use `24DCE137_SetB_Report.pdf`). It needs evidence of appointment cards and filters, 201 booking, 409 duplicate booking, the lazy chunk/build and Slow 3G network request, cache MISS/HIT headers, request log before reminder completion, and an Appointment document in MongoDB Compass or Atlas. The local API and build were verified; those exam-tool screenshots still need to be captured and inserted.

## GitHub submission

The GitHub URL supplied for upload is `https://github.com/charmi0701/itue301-exam-24DCE137-set-B`. The paper's naming example would be `itue301-exam-24dce137-B`, so the supplied repository name does not exactly match that pattern. The supplied URL is the push destination unless you change it. Submit the public URL and final commit SHA with the PDF through the faculty Google Form.
