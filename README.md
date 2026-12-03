# Menswear store – Next.js + NestJS + Supabase

```
supabase/schema.sql   tables, stock-safe order function, RLS, image bucket
backend/              NestJS API (auth guard, products, orders, emails)
frontend/             Next.js storefront, customer portal, admin panel
```

## How it works
- **Sign-up / login**: Supabase Auth. Email verification is on; the API also rejects unverified users.
- **Roles**: `profiles.role` = `customer` | `admin`. The NestJS `AuthGuard` + `@Roles('admin')` enforce it on every admin route.
- **Admin panel** (`/admin`): add products with photos (Supabase Storage), set stock per size, hide products, view all orders, move each order forward.
- **Checkout**: name, 10-digit mobile, address, pincode. Only Hyderabad pincodes (500001–500100, extendable via `EXTRA_PINCODES`) are accepted, checked on both frontend and backend. Payment is COD only.
- **Orders**: placed through the SQL function `place_order`, which locks rows, checks stock and decrements it atomically (no overselling). Cancelling an order restores stock.
- **Emails** (Nodemailer/SMTP):
  - new order → `ADMIN_EMAIL`
  - order confirmation → customer
  - every admin status change (Packed → Picked up → Out for delivery → Delivered / Cancelled) → customer
- **Customer portal** (`/orders`): live timeline; refreshes every 15 s so admin changes show up automatically.

## Setup

### 1. Supabase
1. Create a project. Open **SQL Editor**, paste and run `supabase/schema.sql`.
2. **Authentication → Providers → Email**: keep *Confirm email* ON.
3. **Authentication → URL Configuration**: Site URL = your frontend URL (`http://localhost:3000` locally); add it to Redirect URLs.
4. **Authentication → SMTP Settings**: configure your own SMTP. Supabase's built-in mailer is limited to a few emails per hour and is only for testing.
5. **Project Settings → API**: copy the URL, `anon` key and `service_role` key.

### 2. Backend
```bash
cd backend && cp .env.example .env   # fill in values
npm install
npm run start:dev                    # http://localhost:4000
```
Leave `SMTP_HOST` empty in dev to just log emails to the console.

### 3. Frontend
```bash
cd frontend && cp .env.example .env.local   # fill in values
npm install
npm run dev                                  # http://localhost:3000
```

### 4. Create the admin user
Sign up in the app with the owner's email, click the verification link, then run in the SQL editor:
```sql
update public.profiles set role = 'admin'
  where id = (select id from auth.users where email = 'owner@example.com');
```
Reload the site: an **Admin** link appears in the header.

## API summary
| Method | Path | Who |
|---|---|---|
| GET | `/products`, `/products/:id` | public |
| POST | `/orders` | signed-in, verified |
| GET | `/orders`, `/orders/:id` | own orders |
| GET/POST | `/admin/products` | admin |
| PATCH/DELETE | `/admin/products/:id` | admin |
| PUT | `/admin/products/:id/stock` | admin |
| POST/DELETE | `/admin/products/:id/images` | admin |
| GET | `/admin/orders?status=` | admin |
| PATCH | `/admin/orders/:id/status` | admin (emails the customer) |

## Before going live
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the frontend.
- Set `FRONTEND_URL` to your real domain (CORS + email links); deploy the frontend to Vercel and the API to Railway/Render/Fly.
- Use a verified sending domain for SMTP so emails don't land in spam.
- Confirm your delivery pincode list (`backend/src/common/delivery-area.ts`, `frontend/src/lib/api.ts`).
- Later: online payments (Razorpay), returns/refunds, admin product editing of name/price, order search.
