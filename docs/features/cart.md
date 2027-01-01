# Cart

## Goal

Let buyers change their selection before paying.

## Screens

Cart Sheet, which opens by itself after something is added, and the full page at /cart

## Data used

Product IDs and quantities in React state, kept on this device in localStorage by the owner's choice (2027-01-01), plus current catalogue data

## Rules

A refresh keeps the cart. Signing out and a finished order empty it.
Combine repeated additions into one line.
Use QuantityStepper for whole numbers from one to available stock.
Provide a separate Remove button.
Calculate the estimated total in paisa.
TODO - Pick a short message for an empty cart.

## Acceptance checklist

- [ ] Quantity, Remove and Close controls work at 360px and on desktop.
- [ ] Adding the same item twice increases its quantity if stock allows.
- [ ] Sold-out items cannot be added.
- [ ] Changing a quantity updates CartSummary immediately.
- [ ] Removing the last item shows the empty state.
- [ ] Closing and reopening the Sheet keeps the items.
- [ ] After a lost answer and a refresh, the checkout says to look at My orders first.

## Prompt to give the AI

> Read AGENTS.md and plan a cart Sheet for the catalogue.
> Use React state and stop before checkout.
