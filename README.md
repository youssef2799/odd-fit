# odd fit

Frontend-only React prototype of the odd fit multi-store fashion marketplace.

## Run
    npm install
    npm run dev

## Demo accounts
- Customer: customer@oddfit.com / customer123
- Seller (Street Store): seller@oddfit.com / seller123

## What is simulated
- AI assistant: `src/ai.js` parses text (type, color, gender, style, store, max price) and scores mock products. Swap the body of `askAI` for a real API later.
- Voice: browser Web Speech API (Chrome/Edge/Safari). The transcript lands in the input so you can edit it before sending.
- Auth, carts, favorites, orders and products live in LocalStorage (`cart_<userId>`, `favorites_<userId>`, shared `orders`/`products`). Passwords are SHA-256 hashed for the demo only. This is not production security.
- Payments (Visa, Apple Pay, Cash on Delivery) are simulated; no card data is collected.

## Logo
`public/logo-mark.png` (transparent, navbar/footer/favicon) and `public/logo.png` (hero tile) come from your ODD logo.
