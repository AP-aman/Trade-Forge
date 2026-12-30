process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'silent';

const http = require('http');
const assert = require('assert');
const jwt = require('jsonwebtoken');
const Decimal = require('decimal.js');

const env = require('../src/config/env');
const { app } = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { connectRedis, disconnectRedis, redis } = require('../src/config/redis');
const { closePostTradeWorker } = require('../src/workers/postTrade.worker');
const {
  User,
  Wallet,
  Asset,
  Order,
  Transaction,
  toDecimal128,
  decimalToString,
} = require('../src/models');
const { AUTH_COOKIE_NAME } = require('../src/middlewares/auth.middleware');
const pricingService = require('../src/services/pricing.service');
const tradeService = require('../src/services/trade.service');

const createTempTrader = async (label, initialBalance) => {
  const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const user = await User.create({
    name: `Concurrency ${label}`,
    email: `stress_${label.toLowerCase()}_${unique}@tradeforge.dev`,
    passwordHash: 'stress_test_placeholder_hash_not_used',
  });
  await Wallet.create({
    userId: user._id,
    balance: toDecimal128(initialBalance),
    lockedBalance: toDecimal128('0.00'),
  });
  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.JWT_SECRET,
    { expiresIn: '15m' }
  );
  return {
    user,
    cookie: `${AUTH_COOKIE_NAME}=${token}`,
  };
};

const postTrade = async (baseUrl, cookie, idempotencyKey, payload) => {
  const res = await fetch(`${baseUrl}/api/v1/trade`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  return {
    status: res.status,
    replayHeader: res.headers.get('x-idempotent-replay'),
    body: json,
  };
};

const percentile = (sorted, p) => {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1
  );
  return sorted[idx];
};

const run = async () => {
  const createdUserIds = [];
  const server = http.createServer(app);

  await connectDB();
  await connectRedis();

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    console.log('\n=== TradeForge Phase 10 Concurrency & Stress Harness ===');
    console.log(`Ephemeral API Server: ${baseUrl}`);

    const symbol = 'SOLUSDT';
    const liveTick = await pricingService.getCachedPrice(symbol);
    const livePrice = new Decimal(liveTick.price);

    // ------------------------------------------------------------------
    // Test 1: Same Idempotency-Key Burst (9 simultaneous hits + 1 replay = 10 within rate limit)
    // ------------------------------------------------------------------
    const userA = await createTempTrader('IdempotencyBurst', '50000.00');
    createdUserIds.push(userA.user._id);

    const buyQtyA = new Decimal('500').div(livePrice).toDecimalPlaces(6).toFixed();
    const sharedKey = `stress-idem-${Date.now()}`;

    const burstRes = await Promise.all(
      Array.from({ length: 9 }, () =>
        postTrade(baseUrl, userA.cookie, sharedKey, {
          symbol,
          side: 'BUY',
          orderType: 'MARKET',
          quantity: buyQtyA,
        })
      )
    );

    const createdCountA = burstRes.filter((r) => r.status === 201).length;
    const conflictOrReplayA = burstRes.filter(
      (r) => r.status === 409 || r.replayHeader === 'true'
    ).length;

    const txCountA = await Transaction.countDocuments({ userId: userA.user._id });
    const replayAfter = await postTrade(baseUrl, userA.cookie, sharedKey, {
      symbol,
      side: 'BUY',
      orderType: 'MARKET',
      quantity: buyQtyA,
    });

    assert.strictEqual(createdCountA, 1, 'Expected exactly 1 trade execution on burst');
    assert.strictEqual(conflictOrReplayA, 8, 'Expected remaining 8 requests blocked/replayed');
    assert.strictEqual(txCountA, 1, 'Expected exactly 1 immutable Transaction');
    assert.strictEqual(replayAfter.status, 201);
    assert.strictEqual(replayAfter.replayHeader, 'true');

    console.log(
      `[PASS] Test 1 — Idempotency Burst (9x concurrent + 1 replay): 201=${createdCountA}, 409/Replay=${conflictOrReplayA}, DB Tx=${txCountA}, Replay Header=${replayAfter.replayHeader}`
    );

    // ------------------------------------------------------------------
    // Test 2: HTTP Balance Exhaustion Race (8x Rs 6,000 BUY on Rs 10,000)
    // ------------------------------------------------------------------
    const userB = await createTempTrader('BalanceRaceHTTP', '10000.00');
    createdUserIds.push(userB.user._id);

    const buyQty6k = new Decimal('6000').div(livePrice).toDecimalPlaces(6).toFixed();
    const raceRes = await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        postTrade(baseUrl, userB.cookie, `stress-race-${Date.now()}-${idx}`, {
          symbol,
          side: 'BUY',
          orderType: 'MARKET',
          quantity: buyQty6k,
        })
      )
    );

    const passedB = raceRes.filter((r) => r.status === 201).length;
    const rejectedFundsB = raceRes.filter(
      (r) => r.status === 400 && r.body?.error?.code === 'INSUFFICIENT_FUNDS'
    ).length;

    const walletBAfter = await Wallet.findOne({ userId: userB.user._id });
    const balBDec = new Decimal(decimalToString(walletBAfter.balance));
    const txCountB = await Transaction.countDocuments({ userId: userB.user._id });

    assert.strictEqual(passedB, 1, 'Only 1 Rs 6,000 order can fit inside Rs 10,000 wallet');
    assert.strictEqual(rejectedFundsB, 7, 'Remaining 7 concurrent buys must reject INSUFFICIENT_FUNDS');
    assert.strictEqual(txCountB, 1);
    assert.ok(balBDec.gte(0), 'Balance must never go negative under race conditions');

    console.log(
      `[PASS] Test 2 — HTTP Race Condition (8x Rs 6k on Rs 10k): 201=${passedB}, 400 INSUFFICIENT_FUNDS=${rejectedFundsB}, Final Balance=${balBDec.toFixed(2)}`
    );

    // ------------------------------------------------------------------
    // Test 3: Direct ACID Contention Burst (20x parallel DB transactions)
    // ------------------------------------------------------------------
    const userC = await createTempTrader('AcidContention', '12500.00');
    createdUserIds.push(userC.user._id);

    const buyQty5k = new Decimal('5000').div(livePrice).toDecimalPlaces(6).toFixed();
    const acidResults = await Promise.allSettled(
      Array.from({ length: 20 }, (_, idx) =>
        tradeService.placeTrade({
          userId: userC.user._id,
          symbol,
          side: 'BUY',
          orderType: 'MARKET',
          quantity: buyQty5k,
          idempotencyKey: `acid-burst-${Date.now()}-${idx}`,
        })
      )
    );

    const acidSuccess = acidResults.filter((r) => r.status === 'fulfilled').length;
    const acidRejected = acidResults.filter((r) => r.status === 'rejected').length;
    const walletCAfter = await Wallet.findOne({ userId: userC.user._id });
    const balCDec = new Decimal(decimalToString(walletCAfter.balance));
    const txCountC = await Transaction.countDocuments({ userId: userC.user._id });

    assert.strictEqual(acidSuccess, 2, '20x Rs 5,000 on Rs 12,500 allows exactly 2 fills');
    assert.strictEqual(acidRejected, 18);
    assert.strictEqual(txCountC, 2);
    assert.ok(balCDec.gte(0) && balCDec.lt(5000));

    console.log(
      `[PASS] Test 3 — Heavy ACID Contention (20x parallel transactions on Rs 12.5k): Filled=${acidSuccess}, Rejected=${acidRejected}, Final Balance=${balCDec.toFixed(2)}`
    );

    // ------------------------------------------------------------------
    // Test 4: Rate Limiter Guard (11th trade request in 60s -> 429)
    // ------------------------------------------------------------------
    const userD = await createTempTrader('RateLimitCheck', '100000.00');
    createdUserIds.push(userD.user._id);

    const tinyQty = new Decimal('100').div(livePrice).toDecimalPlaces(6).toFixed();
    const statuses = [];
    for (let i = 0; i < 11; i += 1) {
      const r = await postTrade(baseUrl, userD.cookie, `rl-check-${Date.now()}-${i}`, {
        symbol,
        side: 'BUY',
        orderType: 'MARKET',
        quantity: tinyQty,
      });
      statuses.push(r.status);
    }

    assert.strictEqual(statuses.slice(0, 10).every((s) => s === 201), true);
    assert.strictEqual(statuses[10], 429, '11th trade within 60s must return 429 RATE_LIMIT_EXCEEDED');

    console.log(
      `[PASS] Test 4 — Trade Rate Limiter: First 10=201, 11th=${statuses[10]} RATE_LIMIT_EXCEEDED`
    );

    // ------------------------------------------------------------------
    // Test 5: Redis Cache Read Latency Benchmark (50 concurrent GET /prices)
    // ------------------------------------------------------------------
    await pricingService.getAllCachedPrices();
    const latencies = await Promise.all(
      Array.from({ length: 50 }, async () => {
        const start = performance.now();
        const res = await fetch(`${baseUrl}/api/v1/prices`);
        assert.strictEqual(res.status, 200);
        await res.json();
        return performance.now() - start;
      })
    );
    latencies.sort((a, b) => a - b);
    const avgMs =
      latencies.reduce((acc, v) => acc + v, 0) / latencies.length;
    const p95Ms = percentile(latencies, 95);

    console.log(
      `[PASS] Test 5 — Redis /prices Benchmark (50x concurrent): avg=${avgMs.toFixed(2)}ms, p95=${p95Ms.toFixed(2)}ms`
    );
    console.log('=== All 5 Concurrency & Resilience Assertions Passed ===\n');
  } finally {
    for (const uid of createdUserIds) {
      await Asset.deleteMany({ userId: uid });
      await Order.deleteMany({ userId: uid });
      await Wallet.deleteMany({ userId: uid });
      await User.deleteMany({ _id: uid });
      await redis.del(`rl:trade:user:${uid.toString()}`).catch(() => {});
      const keys = await redis.keys(`idempotency:${uid.toString()}:*`).catch(() => []);
      if (keys.length > 0) {
        await redis.del(...keys).catch(() => {});
      }
      // Note: Transaction collection enforces immutability pre-hooks in Mongoose model;
      // use raw collection delete only to purge temporary stress-test documents cleanly.
      await Transaction.collection.deleteMany({ userId: uid });
    }

    pricingService.shutdownPricingBreakers();
    await closePostTradeWorker();
    await new Promise((resolve) => server.close(resolve));
    await disconnectRedis();
    await disconnectDB();
  }
};

run().catch((err) => {
  console.error('\n[FAIL] Concurrency test failed:', err);
  process.exit(1);
});
