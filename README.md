# PaperTrade

![Tests](https://github.com/sowndaryacrgowda-wq/papertrade/actions/workflows/tests.yml/badge.svg)

A full-stack **paper trading** app inspired by Zerodha. Users practice buying and selling stocks with **₹10,00,000 of virtual money**. No real money is involved, and stock prices are simulated.

## Features

- Sign up and log in (passwords hashed with bcrypt, sessions with JWT)
- Stock list with prices
- Buy and sell orders with safety checks (not enough cash, not enough shares)
- Portfolio with holdings, average buy price, current value and profit or loss
- Order history

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite) |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Auth | JWT, bcryptjs |
| Testing | Playwright (API and browser tests) |
| CI | GitHub Actions |

## Key design decisions

- **Database transactions.** A buy or sell changes three things at once: the user's cash, their holdings and the order record. They run inside one transaction (`BEGIN` / `COMMIT` / `ROLLBACK`), so either all of them happen or none do.
- **Row locking.** The user's row is locked (`SELECT ... FOR UPDATE`) while an order is processed, so two orders at the same moment cannot spend the same cash twice.
- **Database constraints.** `CHECK` rules in the schema reject a negative balance or a zero quantity, even if the application code has a bug.
- **Tests run on every push.** GitHub Actions starts a PostgreSQL database, the backend and the frontend, then runs all the tests.

## Tests

17 automated tests, all running in CI:

- **10 API tests:** registration, duplicate email, wrong password, missing login token, buying, selling, insufficient balance, selling more than owned, and a check that net worth stays at ₹10 lakh after trading.
- **7 browser tests:** login page, wrong credentials, sign-up, buying shares, error messages on the page, and logging out.

Run them locally (the backend and frontend must be running):

```bash
cd e2e
npm install
npx playwright install chromium
npx playwright test
```

## Run it locally

You need Node.js and PostgreSQL.

1. Create a database named `papertrade`, then run the tables file:

   ```bash
   psql -U postgres -d papertrade -f server/schema.sql
   ```

2. Create `server/.env`:

   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_NAME=papertrade
   JWT_SECRET=any_long_random_text
   ```

3. Start the backend:

   ```bash
   cd server
   npm install
   node index.js
   ```

4. Start the frontend in a second terminal:

   ```bash
   cd client
   npm install
   npm run dev
   ```

5. Open http://localhost:5173

## Project structure

```
papertrade/
  client/   React frontend
  server/   Express API, database connection, routes, schema.sql
  e2e/      Playwright tests
  .github/  GitHub Actions workflow
```

## API overview

| Method | Path | What it does | Login needed |
|---|---|---|---|
| POST | /auth/register | Create an account | No |
| POST | /auth/login | Log in and get a token | No |
| GET | /stocks | List stocks | No |
| GET | /portfolio | Cash, holdings and profit or loss | Yes |
| POST | /orders | Place a BUY or SELL order | Yes |
| GET | /orders | Order history | Yes |

## Author

Sowndarya C R