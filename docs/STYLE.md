# Shop style

Chosen 2026-12-31 - ink black on white with elegant serif headings and a violet to teal gradient.
The idea comes from worksbuddy.ai. Its artwork, name, words and paid font are not used.
Check both themes after each change.

## Colour tokens

A token gives a colour a job.
Define these CSS variables once in src/index.css.
Use :root for light mode and .dark for dark mode.

| Job | Variable | Light | Dark | Tailwind class |
| --- | --- | --- | --- | --- |
| Page | --background | #FFFFFF | #0A0A0A | bg-background |
| Surface | --card | #FFFFFF | #161618 | bg-card |
| Text | --foreground | #171717 | #FAFAFA | text-foreground |
| Main button | --primary | #171717 | #FAFAFA | bg-primary |
| Button label | --primary-foreground | #FFFFFF | #171717 | text-primary-foreground |
| Links, stars, current page, focus ring | --brand | #6D28D9 | #C4B5FD | text-brand |
| Muted fill | --muted | #F6F6F9 | #1F1F23 | bg-muted |
| Muted text | --muted-foreground | #57575F | #B4B4BD | text-muted-foreground |
| Hairlines round cards | --border | #E2E2E9 | #303037 | border-border |
| Edges of fields | --input | #82828C | #7E7E89 | border-input |
| Success text | --success | #166534 | #86EFAC | text-success |
| Warning text | --warning | #92400E | #FCD34D | text-warning |
| Error text | --destructive | #991B1B | #FCA5A5 | text-destructive |

Fields use --input, not --border: people must be able to see where to type.
Labels such as "In stock" are the text colour on a 10% tint of it, for example `bg-success/10 text-success`.

## The gradient

- `bg-glow` with `text-on-glow`: the notice strip and the Dashboard banner. The same in both themes.
- `text-glow`: a few large words, once on a page. Never body text.
- `bg-dots`: the dots behind the introduction, from tablet size up.

Put the class `dark` on one section to keep it black in both themes, as `GoodToKnow` does.

## Type and layout

- h1 and h2 use --font-heading, DM Serif Display. It has one weight, so don't add font-bold. Everything else uses --font-sans, Manrope.
- Both fonts are free (SIL Open Font License) and kept in public/fonts/ with their licences, so they work offline.
- Small headings inside lists of orders or products use `font-sans font-bold`: the serif is hard to read at 16px.
- Start body text at 16px and page titles at 30px, 48px on desktop.
- Use 4px for tiny gaps and multiples of 8px for larger spaces.
- Use gap-1, gap-2, gap-4, gap-6 and gap-8 for 4, 8, 16, 24 and 32px.
- --radius is 16px for rounded-lg cards; rounded-md controls and photos are 10px.
- Use shadow-card on cards, shadow-lift on floating panels and shadow-button on the main button.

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
