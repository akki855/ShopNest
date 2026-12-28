<div align="center">
  <img src="frontend/public/ShopNestLogo.png" width="84" alt="ShopNest shopping bag" />
  <h1>ShopNest</h1>
  <p>A MERN storefront for browsing products, placing cash-on-delivery orders and managing inventory.</p>
  <p><strong>React 18 · Vite 8 · Redux Toolkit · Express 5 · MongoDB</strong></p>
  <p><a href="https://shopnest-akki.onrender.com"><strong>Open live demo</strong></a> · <a href="https://shopnest-akki.onrender.com/shop">Browse products</a></p>
</div>

## Try the demo

Open **Ask ShopNest** and type “Phones under 20000”. Compare two products, add one to your cart and check a delivery PIN. You can explore checkout without placing an order. Submitting a cash-on-delivery order saves it and changes inventory.

The first request after inactivity can take a minute. Email OTP and order confirmations need separate email setup.

## How it works

A shopper can search for a phone within a budget, compare two models, check a delivery PIN and place an order. The server checks product prices and stock at checkout. The shopper can follow the order from their profile while an administrator manages fulfillment.

| Area | Features |
| --- | --- |
| Discovery | Category filters, sorting, wishlist, image zoom and recently viewed products |
| Ask ShopNest | Rule-based budget search and product comparison. Try “Compare Oppo A57 vs Realme C35”. |
| Checkout | Saved addresses, Indian PIN lookup, delivery estimates, coupon pricing and cash on delivery |
| Orders | Status notifications, eligible cancellations, stock restoration and printable demo invoices |
| Account | JWT login, profile editing, password recovery by email OTP and product reviews |
| Administration | Product editing with live image previews, consistent category names, order management, customer directory and inventory metrics |

Delivery estimates are illustrative. Online payments require separate Razorpay test credentials and verification. Use cash on delivery for the demo.

## Product images and categories

In **Admin → Add Product**, paste a direct HTTPS image link or use a bundled image. For example, if you add `frontend/public/shopnest-demo/headphones.webp` to the repository, enter `/shopnest-demo/headphones.webp` in the editor. Include the file in your next deployment. The editor previews the image and saves its path without requiring Cloudinary credentials.

The editor and shop treat `electronics` and `Electronics` as the same category. To preview changes to existing records without writing to MongoDB, run `node backend/normalizeCategories.cjs`.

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
| `GMAIL_USER`, `GMAIL_PASS` | Gmail sender and app password for OTP delivery on SMTP-capable hosts |
| `SHOPNEST_EMAIL` | Set to `true` to enable automatic order confirmations |
| `SHOPNEST_PINS` | Optional comma-separated serviceable PIN codes. Blank allows all recognized PINs. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Optional test payment credentials |

Keep credentials in server environment variables. Check that the tracked example file contains placeholders only. PIN verification uses a third-party postal lookup and can temporarily block checkout during outages.

## Deploy on Render

Deploy one Node web service from the repository root. Express serves the Vite output from `frontend/build` and handles the API on the same origin.

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Build | `npm run render-build` |
| Start | `npm start` |
| Environment | `NODE_ENV=production` plus the backend settings above |
| Read-only smoke test | `npm run smoke` against a running local production service |

Set `FRONTEND_URL` to your deployed origin. For this demo, use `https://shopnest-akki.onrender.com`.

### Check the live deployment

```sh
node shopnest-smoke.cjs https://shopnest-akki.onrender.com
```

The script checks the app HTML at `/` and `/shop`, then prints the product count from `/api/products`. If the service is waking up and the 15-second check times out, open the demo, wait for it to load and rerun the command.

### Test production locally

Stop development servers before testing production locally. In PowerShell run `npm run render-build`, then `$env:NODE_ENV="production"` and `npm start`. Run the smoke test from a second terminal. After stopping the server, remove the temporary setting with `Remove-Item Env:NODE_ENV`.

The build uses clean installs and omits backend development tools. Run `npm --prefix backend ci --include=dev` before returning to development.

[Render Free web services](https://render.com/docs/free) block outbound SMTP ports 465 and 587. For Gmail OTP and confirmations, use SMTP-capable hosting or integrate an HTTPS email provider. Verify email delivery and checkout on the deployed service.

## Project history

This edition extends an existing MERN storefront. The Git history records the original contributions and subsequent upgrades. Review upstream permissions and asset credits before public distribution.
