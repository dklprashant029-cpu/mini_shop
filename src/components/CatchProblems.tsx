import { Component, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

/** If a page breaks or can't be downloaded, the rest of the shop stays and the visitor can try again. */
export class CatchProblems extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidCatch(problem: unknown) { console.error('The page could not be shown:', problem) }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <div className="grid justify-items-start gap-4">
        <h1 className="text-2xl leading-tight lg:text-4xl">This page didn’t open</h1>
        <p role="alert">Check your internet connection, then try again. Your cart is safe.</p>
        <Button onClick={() => location.reload()}>Try again</Button>
      </div>
    )
  }
}
