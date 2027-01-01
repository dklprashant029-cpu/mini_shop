# Shop style

Chosen 2027-01-01 - a technology shop: navy panels, electric blue buttons, white cards on a cool grey page.
The owner's brief names Apple, Amazon, Best Buy, Samsung and Newegg as examples. Their artwork, names and words are not used.
Check both themes after each change.

## Colour tokens

A token gives a colour a job.
Define these CSS variables once in src/index.css.
Use :root for light mode and .dark for dark mode.

| Job | Variable | Light | Dark | Tailwind class |
| --- | --- | --- | --- | --- |
| Page | --background | #F8FAFC | #0B1220 | bg-background |
| Surface | --card | #FFFFFF | #131D30 | bg-card |
| Text | --foreground | #111827 | #F1F5F9 | text-foreground |
| Main button | --primary | #2563EB | #60A5FA | bg-primary |
| Button label | --primary-foreground | #FFFFFF | #0B1220 | text-primary-foreground |
| Links, stars, current page, focus ring | --brand | #1D4ED8 | #93C5FD | text-brand |
| Muted fill | --muted | #F1F5F9 | #1A2438 | bg-muted |
| Muted text | --muted-foreground | #56647A | #A9B6C9 | text-muted-foreground |
| Hairlines round cards | --border | #E2E8F0 | #2A3750 | border-border |
| Edges of fields | --input | #78869C | #73829B | border-input |
| Success text | --success | #166534 | #86EFAC | text-success |
| Warning text | --warning | #92400E | #FCD34D | text-warning |
| Error text | --destructive | #991B1B | #FCA5A5 | text-destructive |

Fields use --input, not --border: people must be able to see where to type.
Labels such as "In stock" are the text colour on a 10% tint of it, for example `bg-success/10 text-success`.

## Navy panels

- `bg-navy` with `text-on-navy`: the notice strip and the Dashboard banner. The same in both themes.
- Put the classes `dark bg-navy text-foreground` on one section for a navy panel whose buttons and links change too, as the introduction, the footer and `Picks` do.
- No gradients, glows or glass effects.

## Movement

- CSS only, no animation library. `reveal` lets a section rise a little as it is scrolled into view; browsers that can't do it just show the section.
- Photos grow slightly under the mouse, panels slide and the cart's bag pops when its number changes. Nothing moves for people who ask for reduced motion.

## Type and layout

- Everything uses Manrope, a free font (SIL Open Font License) kept in public/fonts/ with its licence, so it works offline. h1 and h2 are extra bold.
- Prices are bold with figures of equal width, so they can be compared down a list.
- Start body text at 16px and page titles at 24px, 36px on desktop.
- Use 4px for tiny gaps and multiples of 8px for larger spaces.
- Use gap-1, gap-2, gap-4, gap-6 and gap-8 for 4, 8, 16, 24 and 32px.
- --radius is 8px for rounded-lg cards; rounded-md controls and photos are 6px.
- Cards and buttons are flat (shadow-card and shadow-button are none); shadow-lift is for floating panels and cards under the mouse. A thin line above each part of a page separates them.

## Do

- Design at 360-412px first with one column and bottom navigation.
- At 768px (tablet), try two columns.
- At 1024px (desktop), move navigation to the top and try three columns.
- Keep tap targets at least 44 by 44px.
- Label inputs, describe product images and show a visible keyboard focus ring.
- Check contrast in both themes (4.5 to 1 for body text, 3 to 1 for large text).

## Don't

- Don't use raw colour codes or palette classes in components.
- Don't rely on colour alone to explain stock or errors.
- Don't hide actions behind hover or force sideways scrolling.
