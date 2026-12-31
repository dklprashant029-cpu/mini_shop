import { LayoutDashboard, Moon, ShoppingBag, Store, Sun, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { toast, Toaster } from 'sonner'
import { NotFoundPage } from '@/NotFoundPage'
import { UpdateNotice } from '@/components/UpdateNotice'
import { Button } from '@/components/ui/button'
import { AdminPage } from '@/features/admin/AdminPage'
import { RequireAdmin, useIsAdmin } from '@/features/admin/admin'
import { DashboardPage } from '@/features/admin/DashboardPage'
import { ProductFormPage } from '@/features/admin/ProductFormPage'
import { AccountPage } from '@/features/auth/AccountPage'
import { AuthProvider, RequireLogin, useAuth } from '@/features/auth/auth'
import { LoginPage } from '@/features/auth/LoginPage'
import { SignupPage } from '@/features/auth/SignupPage'
import { CartSheet } from '@/features/cart/CartSheet'
import { CartProvider, useCart } from '@/features/cart/cart'
import { CataloguePage } from '@/features/catalog/CataloguePage'
import { ProductPage } from '@/features/catalog/ProductPage'
import { OfflineNotice } from '@/features/catalog/components/OfflineNotice'
import { ProductsProvider } from '@/features/catalog/products'
import { isSample, shopName } from '@/features/catalog/shop-data'
import { CheckoutPage } from '@/features/checkout/CheckoutPage'
import { ReturnPage } from '@/features/checkout/ReturnPage'
import { OrderPage } from '@/features/orders/OrderPage'
import { OrdersPage } from '@/features/orders/OrdersPage'

export default function App() {
  return <AuthProvider><ProductsProvider><CartProvider><Shell /></CartProvider></ProductsProvider></AuthProvider>
}

function Shell() {
  const [cartOpen, setCartOpen] = useState(false)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const main = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const { count } = useCart()
  const { data: isAdmin = false } = useIsAdmin()
  const how = useNavigationType()
  const last = useRef(pathname)

  /* After a change of page, start at the top and tell screen readers. Back keeps its place. */
  useEffect(() => {
    if (last.current === pathname) return
    last.current = pathname
    if (how !== 'POP') scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname, how])

  /* The message sits where the cart's title and Close button appear, so clear it first */
  const openCart = () => {
    toast.dismiss()
    setCartOpen(true)
  }

  const flip = () => {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    try { localStorage.setItem('shop-theme', next ? 'dark' : 'light') } catch { /* storage can be unavailable */ }
    setDark(next)
  }

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:p-4">Skip to content</a>
      {isSample && (
        <p className="bg-muted px-4 py-2 text-center text-sm">Sample shop: the products, prices and stock are examples. Nothing here is for sale.</p>
      )}
      <header className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-2">
          <Link to="/" className="flex min-h-11 items-center font-heading text-xl font-bold">{shopName}</Link>
          <div className="flex items-center gap-2">
            <Nav className="hidden lg:flex" isAdmin={isAdmin} onCart={openCart} />
            <Button variant="ghost" size="icon" aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={flip}>
              {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </header>
      {/* Only the catalogue has nothing half-written on it */}
      <UpdateNotice safe={count === 0 && !cartOpen && pathname === '/'} />
      <OfflineNotice />
      <main id="main" ref={main} tabIndex={-1} className="mx-auto w-full max-w-6xl grow px-4 py-6 outline-none lg:py-8">
        <Routes>
          <Route index element={<CataloguePage />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="account" element={<RequireLogin><AccountPage /></RequireLogin>} />
          <Route path="checkout" element={<RequireLogin><CheckoutPage onCart={openCart} /></RequireLogin>} />
          <Route path="checkout/return" element={<RequireLogin><ReturnPage /></RequireLogin>} />
          <Route path="orders" element={<RequireLogin><OrdersPage /></RequireLogin>} />
          <Route path="orders/:id" element={<RequireLogin><OrderPage /></RequireLogin>} />
          <Route path="admin" element={<RequireLogin><RequireAdmin /></RequireLogin>}>
            <Route index element={<AdminPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="new" element={<ProductFormPage />} />
            <Route path="product/:id" element={<ProductFormPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Nav className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden" isAdmin={isAdmin} onCart={openCart} />
      <CartSheet open={cartOpen} onOpenChange={setCartOpen} />
      <Toaster
        position="top-center"
        theme={dark ? 'dark' : 'light'}
        style={{ '--normal-bg': 'var(--card)', '--normal-text': 'var(--foreground)', '--normal-border': 'var(--border)', '--border-radius': 'var(--radius)' } as React.CSSProperties}
      />
    </div>
  )
}

/** One set of links: a bar at the bottom on phones and tablets, in the header on desktop. */
function Nav({ className, isAdmin, onCart }: { className: string; isAdmin: boolean; onCart: () => void }) {
  const { count } = useCart()
  const { user } = useAuth()
  const { pathname, state } = useLocation()
  const signingIn = pathname === '/login' || pathname === '/signup'
  const item = 'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-sm lg:min-h-11 lg:flex-none lg:flex-row lg:gap-2 lg:px-4 lg:text-base hover:underline underline-offset-4'
  return (
    <nav aria-label="Main" className={className}>
      <NavLink to="/" end className={`${item} aria-[current=page]:font-bold aria-[current=page]:text-primary`}>
        <Store className="size-5" aria-hidden="true" />Shop
      </NavLink>
      <button type="button" className={item} aria-haspopup="dialog" onClick={onCart}>
        <ShoppingBag className="size-5" aria-hidden="true" />Cart ({count})
      </button>
      {isAdmin && (
        <NavLink to="/admin/dashboard" className={`${item} aria-[current=page]:font-bold aria-[current=page]:text-primary`}>
          <LayoutDashboard className="size-5" aria-hidden="true" />Dashboard
        </NavLink>
      )}
      <NavLink to={user ? '/account' : '/login'} state={user ? undefined : signingIn ? state : { from: pathname }} className={`${item} aria-[current=page]:font-bold aria-[current=page]:text-primary`}>
        <User className="size-5" aria-hidden="true" />{user ? 'Account' : 'Sign in'}
      </NavLink>
    </nav>
  )
}
