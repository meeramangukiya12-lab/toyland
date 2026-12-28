# 🧸 ToyLand: toy e-commerce store

A full-stack toy shop written in TypeScript.

| Folder | What it is | Tech | URL |
|---|---|---|---|
| `backend/` | REST API, auth, orders, uploads | Node.js, Express 5, Prisma 6, PostgreSQL, Zod, JWT | http://localhost:5000 |
| `frontend/` | Customer storefront | Next.js 16 (App Router), React 19 | http://localhost:4000 |
| `admin/` | Store admin dashboard | React 19, Vite 7, React Router 7 | http://localhost:3000 |

## Features

**Storefront:** a colorful home page (hero, categories, featured toys, deals, shop-by-age, reviews, newsletter), a shop page with search, category/age/price/stock/sale filters, sorting and pagination, product pages with reviews and related toys, cart with a free-shipping progress bar, checkout (cash or card on delivery, gift wrap, notes), order tracking with cancel, account page (orders, profile, password) and a wishlist.

**Admin:** a dashboard with revenue, orders, average order value, daily revenue chart, orders by status, best sellers, low stock and recent orders. You can also create, edit, hide, feature and delete products (with photo upload), manage categories, view orders and move them through their statuses, and promote or demote customers.

**API:** JWT auth with customer and admin roles. Prices are always calculated on the server. Stock is reserved safely inside a transaction and returned to the shelf when an order is cancelled. Inputs are validated with Zod, and image uploads accept image files only.

## Prerequisites

- **Node.js 20.19 or newer** (LTS recommended). Download it from https://nodejs.org or run `winget install OpenJS.NodeJS.LTS`.
- **PostgreSQL** running locally (PostgreSQL 18 on port 5432 works).

## Setup

1. **Point the API at your database.** Open `backend/.env` and replace `YOUR_PASSWORD` in `DATABASE_URL` with your `postgres` user's password:

   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/toyland?schema=public"
   ```

   The `toyland` database is created for you in step 3. `JWT_SECRET` already holds a random value.

2. **Install dependencies** for all three apps (run this from this folder):

   ```bash
   npm run install:all
   ```

3. **Create the tables and load the sample toys:**

   ```bash
   npm run db:setup
   ```

4. **Start everything:**

   ```bash
   npm run dev
   ```

   Then open the storefront at http://localhost:4000, the admin at http://localhost:3000 and the API at http://localhost:5000/api/health.

   The ports are fixed: admin **3000**, storefront **4000**, API **5000**. If one of them is already taken, that app stops with an error instead of moving to another port. Close whatever is using the port and start again.

5. **Run the built (live) version:**

   ```bash
   npm run build
   npm run start
   ```

   This uses the same ports: admin 3000, storefront 4000, API 5000.

6. **Or run it live in the background with PM2** (set up in [`ecosystem.config.js`](ecosystem.config.js)):

   ```bash
   npm run live
   ```

   This applies any new database migrations, builds all three apps and starts them with PM2 on the same ports. They keep running after you close the terminal. Stop `npm run dev` first, because it uses the same ports.

   | Command | What it does |
   |---|---|
   | `npm run live` | Build everything and start (or restart) all three |
   | `npm run live:status` | Show which apps are running |
   | `npm run live:logs` | Follow the logs (Ctrl+C stops watching, the apps keep running) |
   | `npm run live:restart` | Restart all three |
   | `npm run live:stop` | Stop all three and free the ports |

   If a port is taken, that app shows as `errored` in `live:status` and never moves to another port. Free the port, then run `npm run live` again.

### Demo logins (created by the seed)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@toyland.com` | `Admin@123` |
| Customer | `customer@toyland.com` | `Customer@123` |

Change these before deploying anywhere public. Re-running `npm run db:seed --prefix backend` **wipes the store data** and reloads the samples.

## Running apps individually

```bash
cd backend  && npm run dev   # API with auto-reload
cd frontend && npm run dev   # storefront
cd admin    && npm run dev   # admin panel
```

Useful backend scripts: `npm run db:studio` (browse the data in Prisma Studio), `npm run db:migrate` (after editing `prisma/schema.prisma`), `npm run db:reset` (drop, migrate and re-seed).

## Project structure

```
backend/
  prisma/schema.prisma     data model (users, categories, products, orders, reviews, subscribers)
  prisma/migrations/       SQL migrations
  prisma/seed.ts           32 sample toys, 8 categories, demo users, reviews and orders
  src/app.ts               Express app (helmet, CORS, JSON, static /uploads)
  src/routes/              auth, products, categories, orders, users, stats, uploads, misc
  src/middleware/          auth guards and error handler
frontend/src/
  app/                     pages: home, shop, product/[slug], cart, checkout, orders/[id], account, login, register, wishlist
  components/              header, footer, product card, filters, reviews and more
  context/                 auth, cart, wishlist and toast state (saved in localStorage)
  styles/                  theme CSS
admin/src/
  pages/                   dashboard, products, product form, categories, orders, order detail, customers
  components/              layout, charts, modal and table helpers
```

## API overview

All routes are under `/api`. Send the token from `/api/auth/login` as `Authorization: Bearer <token>`.

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | public |
| GET, PUT | `/auth/me` | signed in |
| GET | `/products?q=&category=&age=&minPrice=&maxPrice=&inStock=&onSale=&featured=&sort=&page=&limit=` | public |
| GET | `/products/:idOrSlug` | public (admins also see hidden products) |
| POST, PUT, DELETE | `/products`, `/products/:id` | admin |
| POST | `/products/:id/reviews` | signed in |
| GET | `/categories`, `/categories/:slug` | public |
| POST, PUT, DELETE | `/categories`, `/categories/:id` | admin |
| POST | `/orders` | signed in |
| GET | `/orders/mine`, `/orders/:id` | signed in (own orders) |
| POST | `/orders/:id/cancel` | signed in (pending orders only) |
| GET | `/orders` | admin |
| PATCH | `/orders/:id/status` | admin |
| GET | `/users`, PATCH `/users/:id/role` | admin |
| GET | `/stats` | admin |
| POST | `/uploads` (multipart field `images`) | admin |
| GET | `/reviews/highlights`; POST `/newsletter` | public |

## Configuration

- `backend/.env`: `DATABASE_URL`, `PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, `UPLOAD_DIR`
- `frontend/.env.local`: `NEXT_PUBLIC_API_URL`, `API_URL`, `NEXT_PUBLIC_ADMIN_URL`
- `admin/.env`: `VITE_API_URL`, `VITE_STORE_URL`

Each folder has a `.env.example` with comments. Free-shipping rules live in `backend/src/config.ts` (the API) and `frontend/src/lib/config.ts` (what the store displays). Currency formatting lives in the `format.ts` files.

## Notes

- Products without photos are shown as playful emoji illustrations on their own color. Upload real photos from the admin product form; they are stored in `backend/uploads/`.
- Recent npm versions may print `install-scripts` warnings for Prisma and esbuild. Everything still works because the backend runs `prisma generate` after install. If the Prisma client is ever missing, run `npm run prisma:generate --prefix backend`.
- Dependencies are pinned to stable major versions (Prisma 6, TypeScript 5.9, Vite 7). Upgrading Prisma to 7 or later needs code changes; see Prisma's upgrade guide.
