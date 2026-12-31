const facts = [
  { title: 'Priced in rupees', text: 'Every price is in NPR, and every product says whether it’s in stock.' },
  { title: 'Reviews from customers', text: 'Sign in to rate a product. A label shows who bought it here.' },
  { title: 'Opens without internet', text: 'After your first visit you can still look through the products offline. Add the shop to your home screen to keep it close.' },
]

/** Black in both themes: the dark class changes the colours for everything inside. */
export function GoodToKnow() {
  return (
    <section aria-labelledby="good-to-know" className="dark mt-12 rounded-lg border bg-background p-6 text-foreground md:p-10 lg:mt-20">
      <h2 id="good-to-know" className="text-3xl leading-tight lg:text-5xl lg:leading-tight">Good to know.<br /><span className="text-muted-foreground">Before you buy.</span></h2>
      <div className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
        {facts.map(({ title, text }, i) => (
          <div key={title} className="grid content-start gap-2 border-t pt-6">
            <p aria-hidden="true" className="w-fit font-heading text-2xl text-glow">0{i + 1}</p>
            <h3 className="text-lg font-bold">{title}</h3>
            <p className="text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
