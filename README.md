# Martify frontend

Vite + React 19 + react-router-dom 7 + Tailwind. Mobile first, Royal Blue and Red, Inter, 44px touch targets
(see `DESIGN.md` and `design/stitch`).

## Run the full flow locally

You need Node 20+ and PostgreSQL. Use only a local database.

1. Backend (in `backend/`): copy `.env.example` to `.env` and set the local `DATABASE_URL`.
   Keep `PAYFAST_MODE=mock` and `DEV_OUTBOX=true`.
   Then run `npm install`, `npx prisma migrate deploy`, `npm run db:seed`, `npm run dev`. The API runs on port 4000.
2. Frontend (in `frontend/`): `npm install`, `npm run dev`. The site runs on `http://localhost:5173`
   (the dev server proxies `/api` to port 4000).
   Open the site as `localhost`, not `127.0.0.1`, because the mock PayFast page returns to `http://localhost:5173`.
3. Test accounts use the password `Martify#Test2026`: `customer@martify.test`, `vendor.karoo@martify.test`,
   `vendor.ubuntu@martify.test`, `vendor.coastal@martify.test`, `superadmin@martify.test`.
   Staff sign-in asks for an emailed code; read it at `http://localhost:4000/api/v1/dev/outbox?to=<email>`.
4. Try the flow: add a product from each of the three vendors, sign in, go to the cart, check out, press "Pay now" on the mock
   PayFast page, and watch the result page change to "Payment successful". Then sign in as the vendors and the admin to process it.
   The step-by-step tests are in `backend/docs/module-2-test-checklist.md`.

Checks: `npm run lint`, `npm run build`. Backend: `npm test` in `backend/`.

## Module 2 screens

Storefront: cart and cart drawer (guest cart in the browser, merged at sign-in), wishlist (signed-in customers only),
checkout (address, home delivery or Retail Point, server-calculated totals, Terms, PayFast redirect), payment result,
order confirmation, Today's Deals, One Day Only, Special Offers, Home page deal sections, Track Order, Retail Points,
product page (stock, variants, reviews).

Customer account (`/account`): dashboard, orders and order detail (parcels, history, cancel, invoice), invoices,
notifications, support tickets, my reviews, wishlist, delivery addresses, profile (password, download or delete my data).
Wallet, Returns and Refund History say "Coming later (Module 4)".

Vendor portal (`/vendor`): dashboard, incoming orders and order detail (processing steps, out-of-stock cancel),
pricing and promotions, customer reviews, sales reports with CSV.

Admin portal (`/admin`): orders, payments, promotions and coupons, review moderation, customer support,
notification templates, Retail Points, sales reports with CSV.

## How the code is laid out

- `src/services/shopApi.js`: every Module 2 API call, file downloads, the PayFast redirect form.
- `src/context/CartContext.jsx` and `SavedContext.jsx`: cart and wishlist state (server driven).
- `src/components/ui/AsyncState.jsx`: shared loading, error and empty handling.
- `src/components/portal/ServerTable.jsx`: tables with server paging and filters.
- Money is never calculated in the browser. Totals, VAT, fees and discounts always come from the server.
