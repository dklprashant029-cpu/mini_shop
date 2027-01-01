# Saved products and suggestions

## Goal

Help people come back to products they liked and find similar ones, as the large shops do.

## Screens

A heart on every product, `/saved`, `/compare`, the last searches under the search box, and "You may also like" and "Recently viewed" rows

## Data used

Product IDs and the last five searches in localStorage on this device. Names, prices and stock always come from the catalogue.

## Rules

Saving needs no account.
Signing out empties all the lists, because someone else may use the device next.
Products no longer sold are left out.
Up to four products can be compared. A fact that none of them has is left out, and one that is missing says "Not stated": never guess it.
On phones the comparison is one block for each fact, so nothing scrolls sideways.
Suggestions are the same category first, then the same devices, with sold out ones last.
Don't add countdowns, crossed-out prices or trust badges unless a real sale or guarantee is behind them.

## Acceptance checklist

- [ ] The heart saves without opening the product, and stays after a refresh.
- [ ] Buy now opens the checkout with the number chosen, and never more than the stock.
- [ ] The new rows fit without sideways scrolling at 360px and on desktop.
