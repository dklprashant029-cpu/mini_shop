import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useTitle } from '@/lib/use-title'

export function NotFoundPage() {
  useTitle('Page not found')
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-2xl leading-tight lg:text-4xl">We can’t find that page</h1>
      <p>The link may be wrong, or the product is no longer sold.</p>
      <Button asChild><Link to="/shop">See all products</Link></Button>
    </div>
  )
}
