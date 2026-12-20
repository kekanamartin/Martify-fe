# Martify frontend

The website and dashboards for Martify, an online marketplace for South Africa: the shop for customers, and portals for vendors,
administrators, warehouse staff, distribution centres, Retail Points (pick-up shops) and delivery drivers.
It talks to the API in the separate `backend` repository. Design: mobile first, Royal Blue and Red, Inter font, 44 px touch targets.

## Tech stack

Vite, React 19, react-router-dom 7, Tailwind CSS 3, plain JavaScript (JSX). Lint with oxlint. No test runner is set up yet; the backend has the automated tests.
Production: a static build served by nginx (Docker).

## What you need

- Node.js 20 or newer and npm.
- The backend running locally (see its README). Use only a local database.

## Set up and run (Windows PowerShell)

```powershell
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Open the site as `localhost`, not `127.0.0.1`: the mock PayFast page returns to `http://localhost:5173`.
Other scripts: `npm run lint`, `npm run build` (output in `dist/`), `npm run preview` (serve the build).
Test accounts (password `Martify#Test2026`) are listed in the backend README, for example `customer@martify.test`, `vendor.ubuntu@martify.test`, `superadmin@martify.test`. Staff sign-in asks for an emailed code, which the backend shows at `http://localhost:4000/api/v1/dev/outbox?to=<email>` while `DEV_OUTBOX=true`.

## How it talks to the backend

All calls go to `VITE_API_URL` (default `/api/v1`, a relative address).
- In development, Vite forwards `/api` and `/files` to `http://localhost:4000` (change it with `VITE_API_PROXY`). The browser only ever sees one address, so there are no cross-site problems.
- In production the nginx image forwards `/api` and `/files` to the API (`API_UPSTREAM`).
- If you put the API on a different domain, set `VITE_API_URL=https://your-api-domain.example/api/v1` at build time and add the website address to the backend's `CORS_ORIGINS`.
Sign-in uses a bearer token kept by the app; the backend checks every call. Hiding a menu item is only convenience, the permission is always checked on the server.
Never put secrets in `.env` files of this repo: everything starting with `VITE_` ends up in the browser. See `.env.example`.

## Build and Docker

`npm run build` makes the static site. The `Dockerfile` builds it and serves it with nginx:

```powershell
docker build -t martify-web --build-arg VITE_API_URL=/api/v1 .
docker run -p 8080:80 -e API_UPSTREAM=http://host.docker.internal:4000 martify-web
```
`nginx.conf.template` sends unknown addresses to `index.html` (so the router works), proxies `/api/` and `/files/` to `API_UPSTREAM`, allows uploads up to 12 MB and caches `/assets/` for a year. CI (`.github/workflows/ci.yml`) runs lint, build and an image build. Staging steps are in the backend repo: `docs/staging-deployment.md`.

## Folder structure

- `src/main.jsx`, `src/app/`: start-up, the router (`router.jsx`, `routeManifest.js`, `extraRoutes.js`), who may open which page (`access.js`) and the menu of each portal (`portals.js`).
- `src/pages/`: one folder per area: `store`, `auth`, `account`, `vendor`, `admin`, `warehouse`, `dc`, `retail`, `delivery`, `shared`.
- `src/components/`: shared pieces (`ui`, `portal`, `finance`, `ecommerce`, and so on). `src/context/`: sign-in, cart, saved items, toasts. `src/hooks/`, `src/utils/`.
- `src/services/`: calls to the API (`http.js`, `shopApi.js`, `vendorApi.js`, `logisticsApi.js`, `financeApi.js`, ...). A few older files (`adminApi.js`, `opsApi.js`, `stubClient.js`) still hold sample data for screens that are not yet connected.
- `public/`, `index.html`, `tailwind.config.js`: static files and styling.

## Main routes by role

| Who | Start page | Main pages |
| --- | --- | --- |
| Visitor / customer | `/` | `/shop`, `/category/:slug`, `/product/:id`, `/search`, `/cart`, `/checkout`, `/payment/result`, `/track-order`, `/retail-points`, `/login`, `/register`, `/vendor/register` |
| Customer account | `/account` | `/account/orders`, `/account/returns`, `/account/refunds`, `/account/wallet`, `/account/invoices`, `/account/addresses`, `/account/wishlist`, `/account/tickets`, `/account/profile` (download my data, delete my account) |
| Vendor | `/vendor` | `/vendor/products`, `/inventory`, `/orders`, `/inbound-shipments`, `/returns`, `/wallet`, `/commissions`, `/payouts`, `/refunds`, `/reports`, `/reports/all` |
| Administrator (Super, Marketplace, Finance) | `/admin` | `/admin/orders`, `/vendors`, `/products`, `/returns`, `/logistics`, `/finance`, `/payments`, `/refunds`, `/ledger`, `/payouts`, `/commissions`, `/settings`, `/reports/all`, `/retention`, `/integrations`, `/staff`, `/audit-logs` |
| Warehouse | `/warehouse` | `/warehouse/picking`, `/packing`, `/dispatch`, `/manifests`, `/incoming`, `/inventory`, `/adjustments`, `/transfers`, `/returns`, `/reports` |
| Distribution centre | `/dc` | `/dc/incoming`, `/dc/scanning`, `/dc/manifests`, `/dc/returns`, `/dc/discrepancies`, `/dc/reports` |
| Retail Point | `/retail-point` | `/retail-point/incoming`, `/ready`, `/collection`, `/outgoing`, `/returns`, `/transactions`, `/earnings` |
| Delivery driver | `/delivery` | `/delivery` (tasks), `/delivery/task/:id`, `/delivery/earnings` |
| Staff (all) | `/staff/login` | `/staff/profile`, `/staff/notifications` |

Staff and vendors see only the menu items their permissions allow.
