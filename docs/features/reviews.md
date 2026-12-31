# Reviews

## Goal

Help buyers choose, using other customers' experience.

## Screens

Stars on the product cards, and a reviews section on each product page

## Data used

The reviews table and the product_ratings view

## Rules

Anyone can read reviews. Customers sign in to write one, and have one for each product.
Show "Bought here" only when the database found a paid order.
Never show a customer's email or account.
Customers can change or delete their own review. Admins can delete any review.
Never add made-up reviews.

## Acceptance checklist

- [ ] The form and the list fit without sideways scrolling at 360px and on desktop.
- [ ] A visitor can read reviews and is asked to sign in to write one.
- [ ] Posting again changes the first review.
- [ ] A customer cannot change or delete someone else's review.
- [ ] A product still opens if its reviews can't be loaded.
