# Test checkout

## Goal

Pay for a cart with Khalti sandbox and confirm the result safely.

## Screens

Review, payment return and pending or failed payment

## Data used

Signed-in user, products, orders, order_items and Khalti sandbox lookup

## Rules

The return page is /checkout/return and the review page is /checkout.
Use one Vercel function at /api/payment with start and verify actions.

1. Verify the Supabase session on both actions and use its user ID.
2. For start, accept product IDs and positive whole quantities.
3. Combine duplicates and reload active products, stock and prices on the server.
4. Calculate the total in paisa and ask for review if the quote changed.
5. Save a pending order and its item snapshots together.
6. Start a sandbox payment for that order and amount from the server.
   Use fixed Khalti endpoints and build the return URL from SHOP_URL.
7. Save Khalti's payment ID (pidx) before sending the buyer to pay.
8. On return, verify order ownership and look up the saved pidx with Khalti.
   Never trust the browser's success message.
9. Require Completed, matching pidx, exact amount and a unique transaction ID.
10. In one database transaction, mark a pending order paid and reduce stock once.
    Recheck stock under lock and flag any paid stock conflict for manual review.
    Keep uncertain results pending and mark only confirmed failures failed.

## Cash on delivery

This is how customers pay for now. Checkout asks for a name, mobile number, email and address.
The order is placed and the stock taken at once, with the same price and stock checks as above.
Each order carries a key from the browser, so sending it twice makes one order. An account can have 5 cash orders waiting.
Each shop delivers its own items and keeps the cash. It marks them delivered, or cancels them, which puts them back in stock.
Nobody needs an account. A guest gets a nameless Supabase user when the order is sent, and sees the order on that device only. Guests can't write reviews or open a shop. One mobile number can have 5 cash orders waiting.
The customer can cancel too, from the order's page, until the shop marks it as sent. Parts already sent or delivered stay. The shop sees who cancelled.
Khalti is offered as well when VITE_ONLINE_PAYMENT is on and KHALTI_SECRET_KEY is set.

## Acceptance checklist

- [ ] Review and payment return screens work at 360px and on desktop.
- [ ] Changing a browser price cannot lower the payment amount.
- [ ] A cancelled or mismatched payment never shows paid.
- [ ] A successful sandbox payment shows one paid receipt.
- [ ] Refreshing the return page does not deduct stock twice.

## Prompt to give the AI

> Read AGENTS.md and plan the server checks before the payment screen.
> Use Khalti sandbox only and show how to test duplicate returns.
