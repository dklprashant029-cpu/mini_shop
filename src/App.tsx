import { Heart, LayoutDashboard, Moon, ShoppingBag, Store, Sun, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import { toast, Toaster } from 'sonner'
import { NotFoundPage } from '@/NotFoundPage'
import { UpdateNotice } from '@/components/UpdateNotice'
import { Button } from '@/components/ui/button'
import { AdminPage } from '@/features/admin/AdminPage'
import { RequireAdmin, useIsAdmin } from '@/features/admin/admin'
import { DashboardPage } from '@/features/admin/DashboardPage'
import { ProductFormPage } from '@/features/admin/ProductFormPage'
import { OurOrdersPage } from '@/features/admin/OurOrdersPage'
import { SellerMoneyPage } from '@/features/admin/SellerMoneyPage'
import { ShopsPage } from '@/features/admin/ShopsPage'
import { AccountPage } from '@/features/auth/AccountPage'
import { AuthProvider, RequireLogin, resetLink, useAuth } from '@/features/auth/auth'
import { ForgotPage } from '@/features/auth/ForgotPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { ResetPage } from '@/features/auth/ResetPage'
import { SignupPage } from '@/features/auth/SignupPage'
import { CartSheet } from '@/features/cart/CartSheet'
import { CartProvider, useCart } from '@/features/cart/cart'
import { CataloguePage } from '@/features/catalog/CataloguePage'
import { shopUrl } from '@/features/catalog/filters'
import { ProductPage } from '@/features/catalog/ProductPage'
import { SellerPage } from '@/features/catalog/SellerPage'
import { ShopPage } from '@/features/catalog/ShopPage'
import { SearchBox } from '@/features/catalog/components/SearchBox'
import { OfflineNotice } from '@/features/catalog/components/OfflineNotice'
import { pick, ProductsProvider, useProducts } from '@/features/catalog/products'
import { categories, isSample, shopName } from '@/features/catalog/shop-data'
import { CheckoutPage } from '@/features/checkout/CheckoutPage'
import { ReturnPage } from '@/features/checkout/ReturnPage'
import { RequireShop, SellerProductForm, SellerProducts } from '@/features/seller/RequireShop'
import { SellerOrdersPage } from '@/features/seller/SellerOrdersPage'
import { SavedProvider, useSaved } from '@/features/saved/saved'
import { SavedPage } from '@/features/saved/SavedPage'
import { SellPage } from '@/features/seller/SellPage'
import { useWaiting, WaitingCount, WaitingProvider } from '@/features/seller/waiting'
import { OrderPage } from '@/features/orders/OrderPage'
import { OrdersPage } from '@/features/orders/OrdersPage'

export default function App() {
  return <AuthProvider><ProductsProvider><CartProvider><SavedProvider><WaitingProvider><Shell /></WaitingProvider></SavedProvider></CartProvider></ProductsProvider></AuthProvider>
}

function Shell() {
  const [cartOpen, setCartOpen] = useState(false)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const main = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const { count } = useCart()
  const { products } = useProducts()
  const saved = pick(products, useSaved().saved).length
  const { data: isAdmin = false } = useIsAdmin()
  const how = useNavigationType()
  const { user } = useAuth()
  const go = useNavigate()
  /* A reset link opens the account page, or the home page. Once Supabase has read it, go on to the new password */
  const resetting = useRef(resetLink)
  useEffect(() => {
    if (!resetting.current || !user) return
    resetting.current = false
    go('/reset', { replace: true })
  }, [user, go])
  const last = useRef(pathname)
  /* Finding products has no place on the sign-in, checkout and admin pages of a small screen */
  const browsing = pathname === '/' || pathname === '/shop' || pathname.startsWith('/product/') || pathname.startsWith('/shops/')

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
        <p className="mx-auto w-full max-w-4xl bg-glow px-4 py-2 text-center text-sm font-semibold text-on-glow md:rounded-b-lg">Sample shop: the products, prices and stock are examples. Nothing here is for sale.</p>
      )}
      {/* Stays in view on desktop only: phones already have the bar at the bottom */}
      <header className="mx-auto w-full max-w-6xl px-2 pt-2 lg:sticky lg:top-0 lg:z-40 lg:px-4 lg:pt-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-lg border bg-muted py-1.5 pr-1.5 pl-3 lg:flex-nowrap lg:shadow-card">
          <Link to="/" className="flex min-h-11 items-center gap-2 font-bold tracking-tight lg:shrink-0 lg:text-lg">
            <img src="/favicon.svg" alt="" width={28} height={28} className="size-7" />{shopName}
          </Link>
          <SearchBox className={`order-last w-full pt-1.5 pr-1.5 pb-1 lg:order-none lg:w-auto lg:max-w-xs lg:grow lg:p-0 ${browsing ? '' : 'hidden lg:block'}`} />
          <div className="flex items-center gap-1">
            <Nav className="hidden lg:flex" isAdmin={isAdmin} onCart={openCart} />
            <Button asChild variant="ghost" size="icon">
              <Link to="/saved" aria-label={`Saved products (${saved})`} className="relative">
                <Heart aria-hidden="true" />
                {saved > 0 && <span aria-hidden="true" className="absolute top-0 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">{saved}</span>}
              </Link>
            </Button>
            <Button variant="ghost" size="icon" aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={flip}>
              {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </header>
      {browsing && <Categories />}
      {/* Only the catalogue has nothing half-written on it */}
      <UpdateNotice safe={count === 0 && !cartOpen && pathname === '/'} />
      <OfflineNotice />
      <main id="main" ref={main} tabIndex={-1} className="mx-auto w-full max-w-6xl grow px-4 py-6 outline-none lg:py-8">
        <Routes>
          <Route index element={<CataloguePage />} />
          <Route path="shop" element={<ShopPage />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="shops/:id" element={<SellerPage />} />
          <Route path="saved" element={<SavedPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="forgot" element={<ForgotPage />} />
          <Route path="reset" element={<ResetPage />} />
          <Route path="account" element={<RequireLogin><AccountPage /></RequireLogin>} />
          <Route path="checkout" element={<RequireLogin><CheckoutPage onCart={openCart} /></RequireLogin>} />
          <Route path="checkout/return" element={<RequireLogin><ReturnPage /></RequireLogin>} />
          <Route path="orders" element={<RequireLogin><OrdersPage /></RequireLogin>} />
          <Route path="orders/:id" element={<RequireLogin><OrderPage /></RequireLogin>} />
          <Route path="sell" element={<RequireLogin><SellPage /></RequireLogin>} />
          <Route path="sell/orders" element={<RequireLogin><SellerOrdersPage /></RequireLogin>} />
          <Route path="sell" element={<RequireLogin><RequireShop /></RequireLogin>}>
            <Route path="products" element={<SellerProducts />} />
            <Route path="new" element={<SellerProductForm />} />
            <Route path="product/:id" element={<SellerProductForm />} />
          </Route>
          <Route path="admin" element={<RequireLogin><RequireAdmin /></RequireLogin>}>
            <Route index element={<AdminPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="shops" element={<ShopsPage />} />
            <Route path="orders" element={<OurOrdersPage />} />
            <Route path="payments" element={<SellerMoneyPage />} />
            <Route path="new" element={<ProductFormPage />} />
            <Route path="product/:id" element={<ProductFormPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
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

/** Desktop only; phones have the same choices on the home page and under Filters. */
function Categories() {
  const { products } = useProducts()
  const { search } = useLocation()
  const link = 'flex min-h-11 items-center rounded-md px-3 text-sm font-semibold hover:bg-muted aria-[current=page]:text-brand'
  const kinds = categories.filter((c) => products.some((p) => p.category === c.id))
  if (kinds.length === 0) return null
  return (
    <nav aria-label="Categories" className="mx-auto hidden w-full max-w-6xl flex-wrap justify-center px-4 pt-1 lg:flex">
      {kinds.map((c) => {
        const to = shopUrl({ category: [c.id] })
        return <Link key={c.id} to={to} aria-current={to === `/shop${search}` ? 'page' : undefined} className={link}>{c.label}</Link>
      })}
    </nav>
  )
}

function Footer() {
  const link = 'inline-flex min-h-11 items-center underline-offset-4 hover:underline'
  return (
    <footer className="mt-8 border-t bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 md:flex-row md:items-end md:justify-between">
        <div className="grid gap-2">
          <p className="font-heading text-2xl">{shopName}</p>
          <p className="max-w-sm text-muted-foreground">Phone and laptop accessories, priced in Nepali rupees.</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 font-semibold">
          <li><Link to="/" className={link}>Browse the shop</Link></li>
          <li><Link to="/saved" className={link}>Saved products</Link></li>
          <li><Link to="/orders" className={link}>Your orders</Link></li>
          <li><Link to="/account" className={link}>Your account</Link></li>
          <li><Link to="/sell" className={link}>Open your shop</Link></li>
        </ul>
      </div>
    </footer>
  )
}

/** One set of links: a bar at the bottom on phones and tablets, in the header on desktop. */
function Nav({ className, isAdmin, onCart }: { className: string; isAdmin: boolean; onCart: () => void }) {
  const { count } = useCart()
  const { user } = useAuth()
  const { shop, ours } = useWaiting()
  const { pathname, state } = useLocation()
  const signingIn = pathname === '/login' || pathname === '/signup' || pathname === '/forgot'
  const item = 'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-sm lg:min-h-11 lg:flex-none lg:flex-row lg:gap-2 lg:rounded-md lg:px-4 lg:font-semibold hover:underline underline-offset-4 aria-[current=page]:font-bold aria-[current=page]:text-brand lg:aria-[current=page]:bg-card lg:aria-[current=page]:shadow-xs'
  const badge = 'absolute -top-2 left-3 lg:static'
  return (
    <nav aria-label="Main" className={className}>
      <NavLink to="/" end className={item}>
        <Store className="size-5" aria-hidden="true" />Shop
      </NavLink>
      <button type="button" className={item} aria-haspopup="dialog" onClick={onCart}>
        <ShoppingBag className="size-5" aria-hidden="true" />Cart ({count})
      </button>
      {isAdmin && (
        <NavLink to="/admin/dashboard" className={item}>
          <span className="relative inline-flex items-center gap-1"><LayoutDashboard className="size-5" aria-hidden="true" /><WaitingCount count={ours} className={badge} /></span>Dashboard
        </NavLink>
      )}
      <NavLink to={user ? '/account' : '/login'} state={user ? undefined : signingIn ? state : { from: pathname }} className={item}>
        <span className="relative inline-flex items-center gap-1"><User className="size-5" aria-hidden="true" /><WaitingCount count={shop} className={badge} /></span>{user ? 'Account' : 'Sign in'}
      </NavLink>
    </nav>
  )
}
