# How the shop fits together

## Pages

| Page | Address | Who can open it |
| --- | --- | --- |
| Catalogue | / | Everyone |
| Product details | /product/:id | Everyone |
| A seller's shop | /shops/:id | Everyone |
| Sign in and sign up | /login and /signup | Everyone |
| Account | /account | Signed-in users |
| Order review | /checkout | Signed-in users |
| Payment return | /checkout/return | Signed-in users, their own orders only |
| My orders | /orders | Signed-in users, their own orders only |
| Order or receipt | /orders/:id | The customer who made it |
| Open a shop | /sell | Signed-in users, their own shop only |
| A seller's products | /sell/products, /sell/new and /sell/product/:id | Owners of an approved shop, their own products only |
| A seller's orders and money | /sell/orders | Shop owners, their own items only |
| Admin dashboard | /admin/dashboard | Admins |
| Orders for our own products | /admin/orders | Admins |
| What sellers are owed | /admin/payments | Admins |
| Approve or suspend shops | /admin/shops | Admins |
| Admin product list | /admin | Admins |
| Add or edit a product | /admin/new and /admin/product/:id | Admins |

The cart is a side panel that opens from every page.

Extra product field - image_alt, the words that describe the picture.

## Planned folders

```text
src/
  features/
    catalog/     Product list and details
    cart/        Cart state and side panel
    auth/        Sign-up and login
    admin/       Products and images
    checkout/    Review and payment return
    orders/      Customer receipts
    reviews/     Star ratings and comments
    seller/      Opening a shop
  components/ui/ Shared shadcn controls
  lib/           Supabase client and money helpers
api/
  payment.ts     One Vercel function for starting and verifying payment
```

Keep each feature's screens, components and data helpers together.

## One React app for web and mobile

- Step 9 uses `vite-plugin-pwa` in `vite.config.ts` and icons in `public/icons/`.
  The plugin generates `dist/manifest.webmanifest` and the service worker `dist/sw.js`.
  The service worker keeps only the shop's files and product photos. `src/features/catalog/offline.ts` saves the public catalogue.
  Never save accounts, orders or payments. Offline mode works in the built shop, not in `npm run dev`.
- Optional step 10 adds `capacitor.config.ts` and native project folders `android/` and `ios/`.
  Capacitor copies the React build from `dist/`.
  Keep the API on Vercel and call its HTTPS address from the native app.

## Supabase tables

The setup file is [supabase/schema.sql](../supabase/schema.sql).
Run it once in the Supabase SQL Editor, then [002-delete-products.sql](../supabase/002-delete-products.sql), [003-checkout.sql](../supabase/003-checkout.sql) and [006-reviews-and-dashboard.sql](../supabase/006-reviews-and-dashboard.sql).

Use UUIDs for IDs and timestamps for created_at.
Store money as whole paisa (100 paisa = NPR 1).

| Table | Columns |
| --- | --- |
| products | id, name, description, price_paisa, stock, image_path, image_alt, more_photos (up to four, uploaded files only), active, category, brand, works_with, shop_id (empty for our own) |
| profiles | id (Auth user ID), role (customer or admin) |
| orders | id, user_id, total_paisa, status, pidx (unique), transaction_id (unique), needs_review, recipient, phone, email, address, request_key, created_at |
| reviews | id, product_id, user_id, name, rating (1 to 5), comment, verified, created_at |
| shops | id, owner_id (unique), name, description, phone, status (pending, approved, refused or suspended), reason, version, created_at |
| order_items | id, order_id, product_id, product_name, unit_price_paisa, quantity, shop_id, commission_percent, state (open, delivered or cancelled), by_customer, sent_at |
| payouts | id, shop_id, paisa, note, created_at |

Link orders.user_id to profiles.id.
Link order_items to orders and products by their IDs.
Save the name and price at purchase so receipts stay accurate.
Require positive prices and quantities, and nonnegative stock.
Leave payment IDs empty until Khalti supplies them.

Enable Row Level Security (RLS) on every table.
These rules decide which rows a user can read or change.

- Everyone can read active products.
- Admins can add, edit or delete any product and photo. Sellers with an approved shop can do so only with their own, and their photos go in a folder named after the shop's ID.
- A suspended shop's products can't be seen or bought.
- Allow public reads of shop photos only.
- Create customer profiles automatically on signup with a database trigger.
- Users can read their own profile but cannot change roles.
- Only the project owner assigns admins in Supabase.
- Customers can read only their orders and those orders' items.
- Only trusted server code can write orders and items.
- Everyone can read reviews, but not which account wrote one. A customer has one review per product, written through save_review.
- Customers can delete their own review and admins can delete any.
- A person can read only their own shop, and admins can read all. Writing goes through save_shop (the owner) and decide_shop (admins).
- open_shops gives everyone the names and descriptions of approved shops, never their phone numbers.
- my_shop_orders gives a seller the paid and cash orders holding their items, without anyone else's items, and our_orders gives admins the same for our own products. Nobody else gets a customer's address.
- finish_order marks a shop's own items in a cash order delivered or cancelled.
- cancel_order lets a customer cancel whatever hasn't been sent in their own cash order.
- send_order marks a shop's own items in a cash order as sent.
- Each sale keeps the commission it was made with. payouts is only a record of money sent by the owner, written through record_payout and remove_payout.
- admin_dashboard gives admins totals without customer names or emails.

## Browser and server

React displays data, keeps the cart and uses Supabase Auth.
Supabase stores rows and images and enforces access rules.
The Vercel function checks the user, prices, stock and Khalti result.
See [Checkout](features/checkout.md) for the payment sequence.

## Run later

1. Ask the coding tool to set up a React + TypeScript Vite app in a separate empty folder.
2. Bring the app files into your copy without replacing guides, .gitignore or src/features/.
3. Approve needed packages first, then run `npm install` in the shop folder.
4. Configure Tailwind CSS and shadcn/ui using [Style](STYLE.md).
5. Run `npm run dev` and open the local address printed in the terminal.
6. At milestone 4, copy .env.example to .env.local and add the public Supabase values.
7. Restart after changing variables.
8. At milestone 7, `npm run dev` also runs api/payment.ts (see vite.config.ts), so `vercel dev` is not needed.
9. Follow [Deployment](DEPLOY.md) for a public test URL and your domain.
