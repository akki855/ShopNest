<div align="center">
  <img src="frontend/public/ShopNestLogo.png" width="84" alt="ShopNest shopping bag" />
  <h1>ShopNest</h1>
  <p>A MERN storefront for browsing products, placing cash-on-delivery orders and managing inventory.</p>
  <p><strong>React 18 · Vite 8 · Redux Toolkit · Express 5 · MongoDB</strong></p>
</div>

## How it works

A shopper can search for a phone within a budget, compare two models, check a delivery PIN and place an order. The server checks product prices and stock at checkout. The shopper can follow the order from their profile while an administrator manages fulfillment.

| Area | Features |
| --- | --- |
| Discovery | Category filters, sorting, wishlist, image zoom and recently viewed products |
| Ask ShopNest | Rule-based catalogue search and product comparison. Try “Phones under 20000” or “Compare Oppo A57 vs Realme C35”. |
| Checkout | Saved addresses, Indian PIN lookup, delivery estimates, coupon pricing and cash on delivery |
| Orders | Status notifications, eligible cancellations, stock restoration and printable demo invoices |
| Account | JWT login, profile editing, password recovery by email OTP and product reviews |
| Administration | Product and order management, customer directory and inventory metrics |

Delivery estimates are illustrative. Online payments require separate Razorpay test credentials and verification. Use cash on delivery for the demo.

## Project layout

| Path | Responsibility |
| --- | --- |
| `frontend/src/pages` | Shopping, checkout and customer account screens |
| `frontend/src/components` | Navigation, order notifications, product cards and shopping assistant |
| `frontend/src/admin` | Dashboard and administration screens |
| `frontend/src/redux` and `frontend/src/context` | Cart state and user sessions |
| `backend/server.js` | Express entry point, API routes and production frontend |
| `backend/routes` and `backend/controllers` | Authentication, catalogue, checkout, payments, orders and analytics |
| `backend/models` and `backend/middleware` | MongoDB schemas and access checks |

## Run locally

Use Node.js 22.18 or a compatible release, npm and a MongoDB database that supports transactions. Use an isolated development database. Run commands from the repository root.

1. Install dependencies with `npm run install-all`.
2. Create `backend/.env` using the settings below. Keep existing local values if already configured.
3. Run `npm run dev`. Open [the storefront](http://localhost:3000). Vite proxies API requests to Express on port 5000.
4. For an empty database, register a test user. The database administrator can promote that specific account to the admin role in the users collection. Sign in again and add products through Admin.

**Data warning** — The legacy seed script deletes users and products and creates a predictable admin login. Never run it against a database you want to keep. Review all admin accounts before exposing the service.

### Environment settings

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string with database name |
| `JWT_SECRET` | Strong, private, randomly generated value unique to the environment |
| `NODE_ENV`, `PORT` | Use development and 5000 locally. In production use production and the host-provided port. |
| `FRONTEND_URL` | Exact site origin including scheme, without a trailing slash |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads |
| `GMAIL_USER`, `GMAIL_PASS` | Gmail sender and app password for OTP delivery on SMTP-capable hosts |
| `SHOPNEST_EMAIL` | Set to `true` to enable automatic order confirmations |
| `SHOPNEST_PINS` | Optional comma-separated serviceable PIN codes. Blank allows all recognized PINs. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Optional test payment credentials |

Keep credentials in server environment variables. Check that the tracked example file contains placeholders only. PIN verification uses a third-party postal lookup and can temporarily block checkout during outages.

## Production

Deploy one Node web service from the repository root. Express serves the Vite output from `frontend/build` and handles the API on the same origin.

| Setting | Value |
| --- | --- |
| Build | `npm run render-build` |
| Start | `npm start` |
| Environment | `NODE_ENV=production` plus the backend settings above |
| Read-only smoke test | `npm run smoke` against a running local production service |

Stop development servers before testing production locally. In PowerShell run `npm run render-build`, then `$env:NODE_ENV="production"` and `npm start`. Run the smoke test from a second terminal. After stopping the server, remove the temporary setting with `Remove-Item Env:NODE_ENV`.

The build uses clean installs and omits backend development tools. Run `npm --prefix backend ci --include=dev` before returning to development.

[Render Free web services](https://render.com/docs/free) block outbound SMTP ports 465 and 587. For Gmail OTP and confirmations, use SMTP-capable hosting or integrate an HTTPS email provider. Verify email delivery and checkout on the deployed service.

## Project history

This edition extends an existing MERN storefront. The Git history records the original contributions and subsequent upgrades. Review upstream permissions and asset credits before public distribution.
