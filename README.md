# TradeForge — Real-Time Algorithmic Paper Trading & Backtesting Platform

**TradeForge** is a full-stack paper-trading terminal and quantitative backtesting platform built with **Node.js (Express 5)**, **MongoDB Atlas (ACID Transactions + `Decimal128`)**, **Redis + BullMQ**, **WebSockets**, **Next.js 15**, and **TradingView Lightweight Charts**.

---

## Core Engineering Highlights

- **Exact Financial Precision:** Zero JavaScript `Number` arithmetic on balances, prices, quantities, or technical indicators—every calculation uses **`mongoose.Schema.Types.Decimal128`** and **`decimal.js`**.
- **ACID Trade Execution & Double-Spend Prevention:**
  - Every `MARKET`, `LIMIT`, `STOP_LOSS`, and `TAKE_PROFIT` order executes inside **`mongoose.startSession()` + `session.withTransaction()`** with atomic `$inc` + `$gte` balance/holding guards.
  - Redis-backed **`Idempotency-Key`** (`NX` lock + 24h response replay) prevents duplicate debits on double-clicks or network retries.
  - Per-user Redis **`express-rate-limit`** (10 trades/min) prevents abusive API bursts.
- **Resilient Market Data Pipeline:**
  - Live crypto feeds (**Binance REST `/ticker/24hr` & `/klines`**) + optional Indian equities (**Finnhub** & **Alpha Vantage**), protected by **`opossum` Circuit Breakers** with automatic `Decimal.js` random-walk fallback.
  - 3-second shared poller caches ticks in Redis and broadcasts via Redis Pub/Sub to **`/ws/prices` WebSockets**.
- **Automated Order Matching & Post-Trade Workers:**
  - Pending Limit / Stop-Loss / Take-Profit orders unlock surplus cash accurately when triggered live.
  - **BullMQ (`trade-post-processing`)** processes execution notifications asynchronously in Redis.
- **Quantitative Backtesting & Live Algo Bots:**
  - `Decimal.js` engines for **`SMA`**, **`EMA`**, **Wilder's `RSI`**, and **`BOLLINGER`** bands.
  - Computes **ROI %**, **Win Rate %**, **Max Drawdown %**, **Sharpe Ratio**, **Profit Factor**, and **Equity Curve** points, then runs strategies live via Redis `NX` cooldown locks.
- **RBAC Governance (`user` vs `admin`):**
  - HttpOnly JWT cookies + live MongoDB role checks (`401` vs `403`).
  - Admin Console provides system health telemetry (MongoDB, Redis, BullMQ counts, Opossum breakers, active bots) and fair ACID wallet resets (`₹1,00,000`).

---

## Architecture Overview

```text
  [ Next.js 15 + TradingView Lightweight Charts (:3000) ]
            │                               ▲
   REST (HttpOnly Cookie + Idempotency)     │ WebSocket (/ws/prices)
            ▼                               │
  [ Express 5 API (:5000) — Route → Controller → Service → Model ]
       │                  │                      │
       ▼                  ▼                      ▼
  MongoDB Atlas       Redis Cache &         Market Poller (3s)
  (ACID + Decimal128) BullMQ Worker         (Binance / Circuit Breaker)
```

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js `>= 22.0.0`
- MongoDB Atlas Replica Set URI (`MONGODB_URI`)
- Docker Desktop (or Redis `7+` on port `6379`)

### 2. Backend Setup
```bash
cd backend
cp .env.example .env    # Fill MONGODB_URI and JWT_SECRET (32+ chars)
npm install
docker run -d --name tradeforge-redis -p 6379:6379 redis:7-alpine
npm test                # Runs full Jest unit & integration suite
npm run dev             # Starts API + BullMQ + WebSocket + Poller on :5000
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev             # Starts Next.js UI on http://localhost:3000
```

### 4. Promote an Admin User (Optional RBAC Console)
```bash
cd backend
node scripts/setAdmin.js <registered-email> admin
```

---

## Full-Stack Docker Compose

Make sure `backend/.env` is configured (with `MONGODB_URI` & `JWT_SECRET`), then run from repository root:
```bash
docker compose up --build
```
- **Frontend:** `http://localhost:3000`
- **Backend Health:** `http://localhost:5000/health`

---

## Verification & Concurrency Stress Harness

Run Jest test suites (9 suites, 72 tests):
```bash
cd backend && npm test
```

Run live race-condition, idempotency burst, rate-limit, and Redis latency benchmarks against MongoDB Atlas + Redis:
```bash
cd backend && npm run test:concurrency
```
