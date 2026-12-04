# odd fit

Frontend for the odd fit clothing store — React 18 + Vite, React Router, Framer Motion.
Owned & Developed by ODD®. *Think Further.*

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # production build in dist/

## Demo accounts
- Customer: customer@oddfit.com / customer123
- Seller (Street Store): seller@oddfit.com / seller123

## Structure
```
src/
  App.jsx               routes + layout shell
  main.jsx              router + theme provider
  theme.jsx             light/dark theme (light by default, saved in localStorage "oddfit-theme")
  store.jsx             existing data layer (auth, cart, orders, products) — LocalStorage based
  data.js, ai.js        existing catalogue + local assistant matcher (unchanged)
  lib/format.js         prices, swatches, categories, validators
  components/           layout (header, footer, bag drawer), product card/image, UI primitives, assistant
  pages/                Home, Shop, Product, Cart, Checkout, Order, Auth, Account, Seller, Stores, 404
  test-data/            TEMPORARY test artwork (see below)
  styles.css            design system (tokens for both themes, mobile-first)
```

## Routes
`/` home · `/shop` collection (`?q= cat= type= store= color= size= price= tag= sort=`) · `/product/:id` ·
`/cart` · `/checkout` · `/order/:id` · `/wishlist` · `/account` (`?tab=orders|details|wishlist`) ·
`/login` · `/register` · `/forgot-password` · `/stores` · `/seller` (seller accounts).

## Test data
`src/test-data/` holds the artwork from `odd-fit-images.json` (copied to `src/test-data/source/`).
`scripts/gen-test-images.mjs` regenerates `src/test-data/images.js` from it. Artwork is matched to
products by id and only read at render time — nothing is written into the catalogue or LocalStorage.
Set `TEST_DATA_ENABLED = false` in `src/test-data/index.js` to switch it off. Real photos set on
`product.img` always take priority.

## Backend status
The project has no server. `store.jsx` keeps users, orders and products in the browser's LocalStorage;
its auth/order logic was left as is. See `INTEGRATION.md` for what still needs a real backend.
