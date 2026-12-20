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

```sh
npm run check
npx playwright install chromium
npm run test:ui
```

- `npm run check` runs ESLint, the Node test runner with Supertest, and a production build. The 11 tests cover IST boundaries, repeated seeding, rejected inputs, conflicting writes, independent slots, cancellation, rebooking and persistence across Express app instances.
- The three Playwright tests cover a complete booking cycle, a conflict across two tabs, and mobile interaction with keyboard dismissal and network recovery. The browser suite starts its own isolated demo on port 3101. A system Chromium executable can be selected with `CHROMIUM_PATH`.
- The test suites start disposable MongoDB instances. They do not use the persistent database URI. The simultaneous-write test checks both HTTP status codes **and** the database record count.

## Limitations

This is a local coordinator tool. Anyone with access to the running app can change reservations. It has no accounts, roles or audit of the person taking an action. Use sample team names. Other tabs see changes after refresh or a write, with no live push. The grid has fixed hours and no holiday calendar. Variable-length reservations would need a different overlap rule.

## AI development

OpenAI Codex assisted with the application design, client and server implementation, automated tests and documentation. The tests above are reproducible checks of the resulting behaviour. The Code0 VS Code extension has not yet been used in this revision.
