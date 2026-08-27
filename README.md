# PDF Report Generator

## Overview

The project queries SQLite data, aggregates it with real SQL queries, renders an HTML report, converts it to PDF with Playwright, stores the artifact on disk, and serves it through a file link.

## Tech Stack

- Node.js
- Express
- SQLite (using Node's built-in `node:sqlite`)
- Playwright
- Chromium

## Dataset

The shop dataset contains approximately 200 seeded orders.
- 5–6 products are randomly distributed among the orders.
- Random amounts are generated between 5 and 200.
- Dates are randomly generated within the last 30 days.
- The seed script clears old rows before inserting fresh data, so it's safe to run repeatedly.

## Project Structure

```
pdf-report-generator/
├── src/
│   ├── server.js    # Express API endpoints
│   ├── db.js        # SQLite database connection and initialization
│   ├── seed.js      # Seed script to populate the dataset
│   ├── report.js    # SQL aggregation functions
│   └── pdf.js       # Playwright HTML to PDF conversion
├── reports/         # Directory where generated PDFs are stored
├── report.db        # SQLite database file
├── package.json
├── .gitignore
└── README.md
```

## Installation

Ensure you have Node.js 22+ installed. Run the following commands to install dependencies and Chromium:

```bash
npm install
npx playwright install chromium
```

## Running the Project

First, generate the seed data (this ensures you have exactly ~200 rows):
```bash
npm run seed
```

Then, start the server:
```bash
npm start
```

## API Endpoints

### `GET /health`
Returns the status of the API.
**Example Request:**
```bash
curl http://localhost:3000/health
```
**Example Response:**
```json
{
  "status": "ok"
}
```

### `POST /reports`
Generates a new PDF report or returns the one already generated today.
**Example Request:**
```bash
curl -X POST http://localhost:3000/reports
```
**Example Response:**
```json
{
  "id": 1,
  "file": "/reports/1/file"
}
```

### `GET /reports/:id`
Retrieves metadata and the link for an existing report.
**Example Request:**
```bash
curl http://localhost:3000/reports/1
```
**Example Response:**
```json
{
  "id": 1,
  "created_at": "2026-08-27 15:30:00",
  "file": "/reports/1/file"
}
```

### `GET /reports/:id/file`
Downloads the actual PDF report file.
**Example Request:**
```bash
curl -o my-report.pdf http://localhost:3000/reports/1/file
```

## SQL Aggregation

Here are the actual aggregation queries used in the project (from `src/report.js`):

**Total Orders:**
```sql
SELECT COUNT(*) as total FROM orders
```

**Total Revenue:**
```sql
SELECT SUM(amount) as revenue FROM orders
```

**Top 5 Products by Revenue:**
```sql
SELECT product, SUM(amount) as revenue 
FROM orders 
GROUP BY product 
ORDER BY revenue DESC 
LIMIT 5
```

**Orders per day (last 7 days):**
```sql
SELECT date(created_at) as day, COUNT(*) as count 
FROM orders 
WHERE created_at >= date('now', '-7 days')
GROUP BY day 
ORDER BY day ASC
```

## PDF Generation

The flow of PDF Generation is:
SQLite data → SQL aggregation → HTML template → Playwright → PDF → disk → file link.
The system uses Chromium to render HTML string (using `page.setContent`) and convert it directly into a standard A4 PDF format (with `page.pdf`).

## Download Proof

You can download a generated PDF using the link returned by the POST `/reports` endpoint. For example:
```bash
curl -o my-report.pdf http://localhost:3000/reports/1/file
```

## Stage 4 — Why a background job would eventually help

The synchronous endpoint is acceptable for this assignment, but large reports or many concurrent users would make the request too slow and fragile, so background jobs would become appropriate.

## Stage 5 — Idempotency

The once-per-day check protects against accidental double-clicks or repeated API calls, preventing unnecessary CPU-heavy Playwright generation on the server. Without idempotency, users continuously refreshing a dashboard might trigger the expensive PDF generation repeatedly or receive duplicate expensive operations (like double-billing or multiple identical emails sent).

## Verification

The following tests were successfully performed during implementation:
- `/health` → 200 OK.
- `npm run seed` → inserted exactly 200 rows.
- Aggregation query output verified for correct formats and logic.
- PDF generation completes and stores correctly in `reports/`.
- Generated PDF opens correctly, is at least 2 pages, has repeating table headers due to `<thead>` + CSS print rules, and handles page-breaks cleanly (`break-inside: avoid;`).
- `POST /reports` → returns 201 with `{ id, file }`.
- `GET /reports/:id` → returns metadata.
- `GET /reports/:id/file` → downloads the raw PDF.
- Unknown report → returns 404 correctly.
- Duplicate POST request in the same day → returns 200 with the exact same ID (Idempotency works).
- POST request with `{"force": true}` body → returns 201 and creates a new report.

## Generated PDF

![Generated PDF First Page](./screenshot.png)
*(Note: Please manually add `screenshot.png` to this directory and update the path above if necessary)*
