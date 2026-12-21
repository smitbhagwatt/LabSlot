# LabSlot

A shared timetable for a college electronics lab. A coordinator can reserve an ESP32 rover kit, an oscilloscope or a thermal array for a team. If two people try to take the same hour, only one reservation succeeds. The other person can choose another hour without retyping their team name.

![LabSlot showing available and booked hours for three instruments](docs/screenshots/schedule.png)

[Booking dialog](docs/screenshots/reserve.png) · [Phone layout](docs/screenshots/mobile.png)

## Try it locally

Use **Node.js 22.16+** and npm. The project was tested with Node 24. Run the commands from the repository root. One lockfile covers both npm workspaces.

```sh
npm ci
npm run demo
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The demo builds the React client and starts Express alongside a temporary, real MongoDB process. On its first run the database helper downloads a MongoDB 7.0.24 binary for your platform. Internet access is needed for that download. If a compatible local binary is already available, set the environment variable `MONGOMS_SYSTEM_BINARY` to the full path to `mongod`.

The demo contains fictional reservations for today and tomorrow. Select tomorrow if the lab has closed. Stopping the demo with Ctrl+C discards its database.

### Keep reservations between runs

Start MongoDB Community locally or supply a MongoDB Atlas connection string. The default is `mongodb://127.0.0.1:27017/labslot`. For a custom database, copy `server/.env.example` to `server/.env` and set `MONGODB_URI` to a URI with a database name. Never commit credentials.

```sh
npm run seed
npm run build
npm start
```

The seed inserts each missing instrument once and preserves existing bookings. The server serves the built client on port 3000. For live editing, use `npm run dev` after seeding, then open the address printed by Vite (normally [http://127.0.0.1:5173](http://127.0.0.1:5173)). The development proxy expects the API on port 3000. If you change `PORT`, adjust the proxy in `client/vite.config.js` as well.

## A quick walkthrough

1. Open tomorrow in two browser tabs. Choose the rover at 11:00 in each tab.
2. Enter different team names. Confirm the first booking, then try the second.
3. The second tab reports a conflict, refreshes availability and keeps the team name. Pick another hour or close the form.
4. In the first tab, cancel the reservation. Check the Cancelled tab, then reserve the released hour for another team.
5. Reload the page and select tomorrow again to see both the new booking and the cancellation record.

## Design

The timetable covers today and six more days. The lab uses India Standard Time. Eight one-hour slots start between 09:00 and 16:00. Once an hour starts, it cannot be booked or cancelled.

| Layer | Responsibility |
| --- | --- |
| React, Vite, CSS | The date strip, equipment timetable, booking form and reservation history live in `client/src`. Mobile users can select one device at a time. |
| HTTP | `client/src/api.js` makes requests. `App.jsx` cancels stale reads and refreshes the selected day after changes. |
| Node.js and Express | `server/src/app.js` defines the routes. `bookings.js` validates input and applies booking rules. `labTime.js` defines the lab clock and permitted hours. |
| Mongoose and MongoDB | The two models in `server/src/models` represent physical instruments and reservations. Startup waits for indexes before accepting traffic. |

### Why two people cannot book the same hour

An availability check can become stale between reading and writing. The database enforces a unique index on `(equipmentId, labDate, startHour)` for records with `status: "confirmed"`. A duplicate insert on that index becomes a 409 response. The same time is still available on another instrument.

Cancellation uses one conditional update. It matches only a confirmed reservation that has yet to start, changes its status and records the cancellation time. The record drops out of the unique index, leaving the slot available while retaining its history. A second cancellation cannot overwrite the first timestamp.

A lab date is a calendar string in IST. Creation and cancellation timestamps are stored as dates. The API checks all inputs independently of the browser and rejects unexpected fields.

## API

| Method | Endpoint | Success |
| --- | --- | --- |
| GET | `/api/health` | 200, API process status |
| GET | `/api/schedule?date=YYYY-MM-DD` | 200, schedule, allowed dates, equipment, slot flags and reservations. Omit the date for today. |
| POST | `/api/bookings` | 201, saved reservation |
| PATCH | `/api/bookings/:id/cancel` | 200, updated reservation. No body required. |

For a POST, take `equipmentId` from a schedule item's `_id`, choose a returned `labDate` from `dates`, send an integer `startHour` and a `teamName` of 2–40 characters after trimming. Example request in the browser console while running the app, using tomorrow's first device and the 09:00 slot:

```js
const day = await fetch('/api/schedule').then(r => r.json());
const response = await fetch('/api/bookings', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    equipmentId: day.equipment[0]._id,
    labDate: day.dates[1],
    startHour: 9,
    teamName: 'Orbit'
  })
});
console.log(response.status, await response.json());
```

Errors include a machine-readable `code` and a human-readable `message`. Expect 400 for invalid inputs, 404 for missing records, 409 for a taken slot or a cancellation conflict, and 500 for an unexpected server error. A lost response may follow a successful save, so refresh the schedule before retrying.

## Verification

### Automated testing

Run the backend tests and code quality checks independently.

```sh
npm test
npm run lint
```

For the complete verification workflow, including the production build and browser tests, run the following commands.

```sh
npm run check
npx playwright install chromium
npm run test:ui
```

### Test results

| Test category | Result |
| --- | --- |
| Backend automated tests | 14/14 passed |
| ESLint | No reported issues |
| Playwright browser tests | 3/3 passed during development |
| Manual booking workflow | Passed |
| Double-booking prevention | Passed |
| Cancellation and rebooking | Passed |

The backend tests cover the following scenarios.

- Equipment seeding and database consistency
- Date validation and IST timezone boundaries
- Booking creation and persistence
- Invalid inputs and malformed requests
- Simultaneous booking requests
- Cancellation and rebooking
- Team name validation, including minimum and maximum lengths, punctuation and control characters

The test suites use disposable MongoDB instances to keep test data separate from persistent application data.

The simultaneous booking test verifies that two competing requests produce one successful response (201), one conflict response (409) and exactly one confirmed database record.

### Manual testing

I tested the booking workflow using two browser windows. Both windows initially displayed the same available equipment slot. After confirming a reservation in the first window, I attempted to reserve the same slot in the second window.

The application displayed a conflict message and refreshed the available hours. I then cancelled the original reservation, verified that it appeared in the cancellation history and successfully reserved the released slot for another team.

I also verified that reservations remained visible after refreshing the browser and tested invalid team names through the booking form.

## Known limitations

- The application assumes a trusted lab coordinator environment. Authentication and role-based permissions are outside the current scope.
- Schedule changes become visible after refreshing or completing a booking operation. Live updates across browser tabs are not implemented.
- Equipment reservations use fixed one-hour intervals.
- The demo database is temporary and resets when the demo server stops. Persistent MongoDB configuration is available through the setup instructions above.
- The built-in lab schedule follows IST and does not account for holidays or equipment maintenance periods.
- On my Windows machine, Application Control blocked Rollup's native binary during the frontend build. I tested the application locally using a frontend build generated from the same source in a separate environment.

## AI-assisted development

I used OpenAI Codex during the initial development of LabSlot for application design, frontend and backend implementation, testing and documentation.

I subsequently used the Code0 VS Code extension to investigate the implementation, review database behaviour, analyse validation rules and extend automated test coverage.

The following activities describe how I used Code0 and independently verified its suggestions.

### 1. Understanding the application architecture

**Task**

Trace the complete booking workflow and understand how the React frontend communicates with the Express backend and MongoDB.

**How Code0 helped**

Code0 identified the main application files, API endpoints, React components and database models. It explained the flow of a reservation from form submission to database storage.

**Independent verification**

I compared its explanation with the implementation in `client/src/api.js`, `server/src/app.js` and `server/src/bookings.js`.

Code0 initially described the communication as HTTP over WebSocket. Reviewing the API implementation confirmed that the application uses standard HTTP requests through the Fetch API. I also identified the health endpoint that was missing from its initial explanation.

**Outcome**

I established a clearer understanding of the application architecture and corrected inaccuracies in the generated explanation.

### 2. Reviewing double-booking prevention

**Task**

Understand how the application prevents multiple teams from reserving the same equipment at the same time.

**How Code0 helped**

Code0 explained the compound unique index, the partial filter applied to confirmed reservations and MongoDB duplicate key error handling.

**Independent verification**

I reviewed the booking model and tested competing reservations using two browser windows. I also ran the automated concurrency test, which verifies the HTTP responses and the number of confirmed records in MongoDB.

**Outcome**

I confirmed that the database enforces reservation uniqueness and that conflicting requests receive an HTTP 409 response. I also verified that cancelling a reservation releases the slot while preserving its history.

### 3. Investigating input validation

**Task**

Investigate team name restrictions and compare frontend, backend and database validation.

**How Code0 helped**

Code0 identified the validation rules in the booking form, API and Mongoose schema. It also highlighted differences in control character handling and gaps in positive test coverage.

**Independent verification**

I manually tested empty names, whitespace-only inputs, short names and long inputs. I reviewed the implementation to confirm the 2–40 character limit and checked that the frontend trims team names before submission.

**Outcome**

The investigation clarified the existing validation behaviour and identified additional test cases for valid punctuation, boundary lengths and embedded tab characters.

### 4. Extending automated test coverage

**Task**

Add three automated backend tests covering team name validation.

**How Code0 helped**

Code0 proposed and implemented additional tests in `server/test/api.test.js` using the existing Supertest and MongoDB testing setup.

**Independent verification**

During review, I identified several issues in the initial proposal.

- It used `assert.notNull()`, which is unavailable in Node's strict assertion module.
- It used a one-character name for the two-character minimum boundary test.
- It omitted verification of the `INVALID_TEAM` error code.
- It repeated booking fields already supplied by the existing test helper.

I requested corrections, reviewed the revised implementation and approved the changes.

I then independently executed `npm test` and `npm run lint` on my local machine.

**Outcome**

The backend test suite increased from 11 to 14 tests. All 14 tests passed, and ESLint reported no issues.

### Development takeaway

The most useful part of working with Code0 was identifying gaps in test coverage and reviewing the reasoning behind existing implementation decisions. Reviewing its generated code also demonstrated why suggestions need to be checked against the actual project dependencies, validation rules and expected behaviour before being accepted.