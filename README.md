# LapZone Frontend

LapZone is a responsive laptop e-commerce storefront and staff administration web application built for a university project. It connects to the hosted ASP.NET Core (.NET 8) LapZone REST API for catalog browsing, authentication, cart synchronization, checkout, order tracking, account management, and admin operations.

## Main Features

### Customer Storefront
- **Home & Catalog**: Featured deals (lowest-priced catalog items), popular laptops, category and brand browsing, debounced search, price/category/brand/stock/RAM/GPU/rating filters, sorting, and pagination.
- **Product Details**: Image gallery with broken-image SVG fallback, hardware specifications, variant selection (color/size/price/stock), stock-bounded quantity selector, customer reviews, and related laptops.
- **Wishlist & Comparison**: Save favorite laptops and compare up to 3 laptops side by side (persisted locally on the device).
- **Cart & Guest Sync**: Guest cart stored in `localStorage` with stock enforcement, plus automatic synchronization to the authenticated server cart upon sign-in (preserving any failed items without duplicating synced items).
- **Checkout, Orders & Invoices**: Delivery address selection or creation, Standard/Express shipping, coupon code entry, Cash on Delivery (`COD`) or Mock Online Payment (`MockOnline`), order confirmation, order history, cancellation, and PDF invoice download.
- **Account & Security**: Sign up, sign in, forgot/reset password, profile editing, saved delivery addresses with default selection, password change, JWT expiration checks, and role-gated access.
- **Informational Pages**: About, Contact, Help Center (FAQ), and API-backed Legal documents (`terms-and-conditions`, `privacy-policy`, `return-refund-policy`).

### Admin Panel
- **Dashboard**: Server-backed store metrics with localized formatting and low-stock summary.
- **Catalog Management**: Searchable, paginated product list, product creation/editing, multi-image upload and main-image selection, product variants CRUD with delete confirmation dialogs, and brand/category management with automatic storefront cache invalidation.
- **Orders & Coupons**: Status-filtered order management, order history, refund confirmation, and percentage/fixed coupon management.
- **Stock Management**: Low-stock product overview, catalog-wide product search/selection, stock quantity adjustments, threshold updates, and per-product/per-variant stock history.

## Technologies

- **Framework**: React 18, TypeScript (strict mode)
- **Build Tool**: Vite 6
- **Routing**: React Router v6 (`HashRouter` for static/GitHub Pages compatibility)
- **Styling**: Tailwind CSS v3
- **Backend Integration**: Fetch-based REST client targeting the LapZone ASP.NET Core Web API

## Project Structure

```text
├── .github/workflows/pages.yml   # GitHub Pages build & deployment workflow
├── public/favicon.svg            # Application icon
├── src/
│   ├── components/               # Header, Footer, ProductCard, ProductFilters, LaptopArt, UI primitives
│   ├── context/                  # AuthContext, CartContext, SavedContext, ToastContext
│   ├── hooks/                    # useDebouncedValue, useTitle
│   ├── layouts/                  # StoreLayout, CheckoutLayout, AdminLayout
│   ├── pages/                    # Customer storefront, auth, account, and legal pages
│   │   └── admin/                # Admin dashboard, products, orders, brands, categories, coupons, stock
│   ├── routes/                   # AppRoutes with route guards and React.lazy code splitting
│   ├── services/                 # http.ts, catalog.ts, commerce.ts, admin.ts
│   ├── styles/                   # Tailwind entry and CSS theme variables
│   ├── types/                    # Shared TypeScript domain interfaces
│   └── utils/                    # session.ts (JWT/storage), parse.ts, format.ts, errors.ts
├── .env.example                  # Environment variable template
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Prerequisites

- **Node.js**: v20+ recommended (matches `.github/workflows/pages.yml`)
- **npm**: v10+ (bundled with Node.js)

## Installation

```bash
npm install
```

## Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env` or secrets):

```env
VITE_API_BASE_URL=https://lapzone-api.runasp.net
```

If `VITE_API_BASE_URL` is omitted, `src/services/http.ts` defaults to `https://lapzone-api.runasp.net`.

## Local Development

Start the development server on port `3000`:

```bash
npm run dev
```

Type-check without emitting build files:

```bash
npm run typecheck
```

## Production Build

Run TypeScript type checking and build the production bundle into `dist/`:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## GitHub Pages Deployment

- `vite.config.ts` sets `base: './'` and `src/App.tsx` uses `HashRouter` so relative asset paths and client routes resolve cleanly on GitHub Pages subpaths.
- `.github/workflows/pages.yml` builds on pushes to `main` or `master` (or manual dispatch) using `npm ci` and `npm run build` with `VITE_API_BASE_URL: https://lapzone-api.runasp.net`, then deploys `dist/` via `actions/deploy-pages`.
- Ensure `package-lock.json` is committed in the GitHub repository when using the `npm ci` workflow step.

## Backend API Configuration

- **Hosted API Base URL**: `https://lapzone-api.runasp.net`
- **Swagger UI**: `https://lapzone-api.runasp.net/swagger`
- **OpenAPI Spec**: `https://lapzone-api.runasp.net/swagger/v1/swagger.json`

All product, category, brand, review, legal, cart, address, account, order, coupon, and stock operations communicate directly with the backend API using `Authorization: Bearer <token>` headers for authenticated endpoints.

## Mock Payment Explanation

Online payment (`MockOnline`) is intentionally mocked for university evaluation:
- No real payment processor (Stripe, PayPal, etc.) is integrated.
- Cardholder name, 16-digit card number, expiry (`MM/YY`), and 3-digit CVV are validated **only in browser component state** on `PaymentPage` and are **never stored in `localStorage`/`sessionStorage` or sent to the backend**.
- Submitting the mock payment sends only `{ orderId, transactionID, status }` (`Paid` or `Failed`) to `POST /api/Payments/mock-confirm`.
