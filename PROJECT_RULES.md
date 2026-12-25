# Project Rules

Stack: Node.js, Express.js, MongoDB Atlas (Decimal128), Redis, BullMQ, WebSockets, Zod, decimal.js, React/Next.js, TradingView Lightweight Charts.

Financial Rule: Paise, balance, price aur quantity ke liye kabhi JavaScript Number use na karein—hamesha mongoose.Schema.Types.Decimal128 aur decimal.js.

Safety Rule: Har trade mongoose.startSession() + session.withTransaction() mein ho. POST /api/v1/trade par Idempotency-Key header required ho.

Architecture: Strict Layered (Route → Controller → Service → Model).

API Format: Har response { "success": boolean, "data": any, "error": null | { code, message } } mein ho.

## Workflow

Plan First: Prompt dene se pehle likhein "First show me your implementation plan and files you will create. Do not write code until I approve."

Execute (Chhote Batch Mein): Ek time par sirf 1 phase ya 1 module banwayein.

Verify (Terminal + Postman): Antigravity ke built-in terminal mein server chalayein, error aaye toh usko fix karwayein, aur Postman/Thunder Client se API khud test karein.

Git Checkpoint: Jaise hi ek step kaam karne lage, git add . && git commit -m "feat: ..." kar dein taaki agar aage agent kuch tod de toh aap turant wapas aa sakein.
