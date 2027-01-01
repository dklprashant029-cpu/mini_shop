# Sellers

## Goal

Let people open their own shop on the site, like Daraz. Built in four steps: open a shop, list products, show shops to buyers, seller orders.

## Screens

`/sell`, `/sell/products` and its forms for the seller, `/admin/shops` for admins, and `/shops/:id` with "Sold by" on every product for customers

## Data used

The shops table, save_shop and decide_shop, products.shop_id and open_shops

## Rules

Each account has one shop. An admin approves it before it can sell, and can suspend it later.
An approved shop keeps its name.
Refusing and suspending need a reason, which the seller sees.
Phone numbers are for the seller and admins only.
Approved shops will list products without asking. Commission is 0% for now.

## Acceptance checklist

- [ ] The form and the list fit without sideways scrolling at 360px and on desktop.
- [ ] A customer cannot read, change or approve someone else's shop.
- [ ] A refused seller sees the reason and can send the shop again.
- [ ] A seller cannot see another shop's hidden products, or change any product or photo that isn't theirs.
- [ ] Suspending a shop hides its products and stops them being bought.
- [ ] A seller cannot review their own product.
- [ ] An approved seller cannot change the shop's name.
