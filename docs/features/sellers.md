# Sellers

## Goal

Let people open their own shop on the site, like Daraz. Built in four steps: open a shop, list products, show shops to buyers, seller orders.

## Screens

`/sell`, `/sell/products` and its forms for the seller, `/admin/shops` for admins, and `/shops/:id` with "Sold by" on every product for customers

## Data used

The shops table, save_shop and decide_shop, products.shop_id, open_shops, and the functions in 011-seller-orders.sql

## Rules

Each account has one shop. An admin approves it before it can sell, and can suspend it later.
An approved shop keeps its name.
A number on Account (sellers) and Dashboard (admins) counts the cash orders still to be delivered, from waiting_orders(). It is checked every minute while the page is open.
Refusing and suspending need a reason, which the seller sees.
Phone numbers are for the seller and admins only.
Approved shops list products without asking. Commission is 0% for now and is set on `/admin/payments`.
Customers pay the owner, who pays the sellers and records it. Paid orders marked needs_review aren't counted as owed until the owner sorts them out in the Table Editor.

Customers can ask once to return a delivered item, within 15 days. The shop accepts, or refuses with a reason, and ends an accepted return once the money is back. Returned items no longer count as sales; the shop corrects the stock itself.

## Acceptance checklist

- [ ] The form and the list fit without sideways scrolling at 360px and on desktop.
- [ ] A customer cannot read, change or approve someone else's shop.
- [ ] A refused seller sees the reason and can send the shop again.
- [ ] A seller cannot see another shop's hidden products, or change any product or photo that isn't theirs.
- [ ] Suspending a shop hides its products and stops them being bought.
- [ ] A seller cannot review their own product.
- [ ] A seller sees only their own items in a shared order, and no order without their items.
- [ ] A payment to a seller cannot be recorded twice or be more than is owed.
- [ ] Only the buyer can ask for a return, and only the shop that sold the item can answer it.
- [ ] An approved seller cannot change the shop's name.
