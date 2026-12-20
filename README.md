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
Wallet (balance, statement, top-up screen that stays closed while the switch is off), Returns and Refund History (with dispute button) are built in Module 4A. Checkout can use wallet credit.

Vendor portal (`/vendor`): dashboard, incoming orders and order detail (processing steps, out-of-stock cancel),
pricing and promotions, customer reviews, sales reports with CSV.

Admin portal (`/admin`): orders, payments, promotions and coupons, review moderation, customer support,
notification templates, Retail Points, sales reports with CSV.

## Module 3 screens

Everything below uses the real API (`services/logisticsApi.js`); no sample data is shown.

| Area | Address | Roles |
|---|---|---|
| Warehouse | `/warehouse` (dashboard, picking, packing, dispatch, manifests, incoming, receiving, inventory, adjustments, transfers, returns, reports) | warehouse manager, picker, receiver |
| Distribution centre | `/dc` (incoming, scanning = sorting and allocation, manifests, discrepancies, reports = performance) | DC manager |
| Retail Point | `/retail-point` (incoming, ready, collection, outgoing = parcels to return, returns, transactions = fee records) | Retail Point operator |
| Driver | `/delivery`, `/delivery/task/:id` | delivery partner |
| Vendor | `/vendor/inbound-shipments`, `/new`, `/:id`, `/vendor/warehouses` | vendor |
| Customer | order detail (tracking, collection code and QR, Return an item), `/account/returns`, `/account/returns/new?parcel=<sub order>`, `/account/returns/:reference`, public `/track-order` | customer |
| Admin | `/admin/logistics`, `warehouses`, `distribution-centres`, `retail-points`, `transfers`, `inventory`, `shipments`, `delivery-partners` (drivers), `shipday`, `returns`, `settings` | marketplace admin, finance (inventory reports only) |

Notes: the existing prefixes `/retail-point` and `/delivery` were kept. Menus come from `app/portals.js`; who may open which page is in `app/access.js` (`PORTAL_ACCESS`, `ADMIN_ITEM_ACCESS`, `STAFF_PAGE_ACCESS`). Staff screens use `components/ops/ScanBox` (a handheld scanner types the code and presses Enter; typing works too). Barcodes are drawn in the browser (`ops/Barcode`), QR codes with the small `qrcode-generator` package (run `npm install`). Camera scanning is not included; use a handheld scanner or type the code. Tables turn into cards on phones (`ServerTable`, `OpsList`).

## How the code is laid out

- `src/services/shopApi.js`: every Module 2 API call, file downloads, the PayFast redirect form.
- `src/context/CartContext.jsx` and `SavedContext.jsx`: cart and wishlist state (server driven).
- `src/components/ui/AsyncState.jsx`: shared loading, error and empty handling.
- `src/components/portal/ServerTable.jsx`: tables with server paging and filters.
- Money is never calculated in the browser. Totals, VAT, fees and discounts always come from the server.
