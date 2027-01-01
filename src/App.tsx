import { Heart, LayoutDashboard, Moon, ShoppingBag, Store, Sun, User } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import { Toaster } from 'sonner'
import { NotFoundPage } from '@/NotFoundPage'
import { CatchProblems } from '@/components/CatchProblems'
import { Footer } from '@/components/Footer'
import { UpdateNotice } from '@/components/UpdateNotice'
import { Button } from '@/components/ui/button'
import { PhoneMenu } from '@/components/PhoneMenu'
import { MegaMenu } from '@/features/catalog/components/MegaMenu'
import { RequireAdmin, useIsAdmin } from '@/features/admin/admin'
import { AuthProvider, RequireLogin, resetLink, useAuth } from '@/features/auth/auth'
import { CartSheet } from '@/features/cart/CartSheet'
import { CartProvider, useCart } from '@/features/cart/cart'
import { CataloguePage } from '@/features/catalog/CataloguePage'
import { shopUrl } from '@/features/catalog/filters'
import { ProductPage } from '@/features/catalog/ProductPage'
import { ShopPage } from '@/features/catalog/ShopPage'
import { SearchBox } from '@/features/catalog/components/SearchBox'
import { OfflineNotice } from '@/features/catalog/components/OfflineNotice'
import { isDeal } from '@/features/catalog/details'
import { CheckoutDoor } from '@/features/checkout/CheckoutDoor'
import { pick, ProductsProvider, useProducts } from '@/features/catalog/products'
import { isSample, shopName } from '@/features/catalog/shop-data'
import { SavedProvider, useSaved } from '@/features/saved/saved'
import { SavedPage } from '@/features/saved/SavedPage'
import { useWaiting, WaitingCount, WaitingProvider } from '@/features/seller/waiting'

/* Most visitors only shop, so every other screen is downloaded when it is opened */
const page = <P extends object>(load: () => Promise<ComponentType<P>>) => lazy(() => load().then((found) => ({ default: found })))
const ForgotPage = page(() => import('@/features/auth/ForgotPage').then((m) => m.ForgotPage))
const LoginPage = page(() => import('@/features/auth/LoginPage').then((m) => m.LoginPage))
const ResetPage = page(() => import('@/features/auth/ResetPage').then((m) => m.ResetPage))
const SignupPage = page(() => import('@/features/auth/SignupPage').then((m) => m.SignupPage))
const AccountPage = page(() => import('@/features/auth/AccountPage').then((m) => m.AccountPage))
const ComparePage = page(() => import('@/features/saved/ComparePage').then((m) => m.ComparePage))
const OrderPage = page(() => import('@/features/orders/OrderPage').then((m) => m.OrderPage))
const OrdersPage = page(() => import('@/features/orders/OrdersPage').then((m) => m.OrdersPage))
const SellerPage = page(() => import('@/features/catalog/SellerPage').then((m) => m.SellerPage))
const CartPage = page(() => import('@/features/cart/CartPage').then((m) => m.CartPage))
const HelpPage = page(() => import('@/HelpPage').then((m) => m.HelpPage))
const AdminPage = page(() => import('@/features/admin/AdminPage').then((m) => m.AdminPage))
const DashboardPage = page(() => import('@/features/admin/DashboardPage').then((m) => m.DashboardPage))
const ProductFormPage = page(() => import('@/features/admin/ProductFormPage').then((m) => m.ProductFormPage))
const OurOrdersPage = page(() => import('@/features/admin/OurOrdersPage').then((m) => m.OurOrdersPage))
const SellerMoneyPage = page(() => import('@/features/admin/SellerMoneyPage').then((m) => m.SellerMoneyPage))
const ShopsPage = page(() => import('@/features/admin/ShopsPage').then((m) => m.ShopsPage))
const ReadersPage = page(() => import('@/features/newsletter/ReadersPage').then((m) => m.ReadersPage))
const CheckoutPage = page(() => import('@/features/checkout/CheckoutPage').then((m) => m.CheckoutPage))
const ReturnPage = page(() => import('@/features/checkout/ReturnPage').then((m) => m.ReturnPage))
const SellerOrdersPage = page(() => import('@/features/seller/SellerOrdersPage').then((m) => m.SellerOrdersPage))
const SellPage = page(() => import('@/features/seller/SellPage').then((m) => m.SellPage))
const RequireShop = page(() => import('@/features/seller/RequireShop').then((m) => m.RequireShop))
const SellerProductForm = page(() => import('@/features/seller/RequireShop').then((m) => m.SellerProductForm))
const SellerProducts = page(() => import('@/features/seller/RequireShop').then((m) => m.SellerProducts))

export default function App() {
  return <AuthProvider><ProductsProvider><CartProvider><SavedProvider><WaitingProvider><Shell /></WaitingProvider></SavedProvider></CartProvider></ProductsProvider></AuthProvider>
}

function Shell() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const main = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const { count, open: cartOpen, openCart } = useCart()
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
        <p className="bg-navy px-4 py-2 text-center text-sm font-semibold text-on-navy">Sample shop: the products, prices and stock are examples. Nothing here is for sale.</p>
      )}
      {browsing && <Promotion />}
      {/* Stays in view on desktop only: phones already have the bar at the bottom */}
      <header className="border-b bg-card lg:sticky lg:top-0 lg:z-40">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-2 lg:flex-nowrap">
          <div className="flex items-center gap-1 lg:shrink-0">
          <PhoneMenu className="-ml-2 lg:hidden" />
          <Link to="/" className="flex min-h-11 items-center gap-2 font-bold tracking-tight lg:text-lg">
            <img src="/favicon.svg" alt="" width={28} height={28} className="size-7 max-[22rem]:hidden" />{shopName}
          </Link>
          </div>
          <SearchBox className={`order-last w-full pt-1 pb-1 lg:order-none lg:w-auto lg:max-w-xl lg:grow lg:p-0 ${browsing ? '' : 'hidden lg:block'}`} />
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
      {browsing && <MegaMenu />}
      {/* Only the catalogue has nothing half-written on it */}
      <UpdateNotice safe={count === 0 && !cartOpen && pathname === '/'} />
      <OfflineNotice />
      <main id="main" ref={main} tabIndex={-1} className="mx-auto w-full max-w-7xl grow px-4 py-4 outline-none lg:py-6">
        <CatchProblems key={pathname}>
        <Suspense fallback={<p role="status">Loading…</p>}>
        <div className="animate-in duration-200 fade-in">
        <Routes>
          <Route index element={<CataloguePage />} />
          <Route path="shop" element={<ShopPage />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="shops/:id" element={<SellerPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="saved" element={<SavedPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="forgot" element={<ForgotPage />} />
          <Route path="reset" element={<ResetPage />} />
          <Route path="account" element={<RequireLogin><AccountPage /></RequireLogin>} />
          <Route path="checkout" element={<CheckoutDoor><CheckoutPage onCart={openCart} /></CheckoutDoor>} />
          <Route path="checkout/return" element={<RequireLogin guests><ReturnPage /></RequireLogin>} />
          <Route path="orders" element={<RequireLogin guests><OrdersPage /></RequireLogin>} />
          <Route path="orders/:id" element={<RequireLogin guests><OrderPage /></RequireLogin>} />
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
            <Route path="newsletter" element={<ReadersPage />} />
            <Route path="new" element={<ProductFormPage />} />
            <Route path="product/:id" element={<ProductFormPage />} />
          </Route>
          <Route path="help" element={<HelpPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </div>
        </Suspense>
        </CatchProblems>
      </main>
      <Footer />
      <Nav className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden" isAdmin={isAdmin} onCart={openCart} />
      <CartSheet />
      <Toaster
        position="top-center"
        theme={dark ? 'dark' : 'light'}
        style={{ '--normal-bg': 'var(--card)', '--normal-text': 'var(--foreground)', '--normal-border': 'var(--border)', '--border-radius': 'var(--radius)' } as React.CSSProperties}
      />
    </div>
  )
}

/** Says so when prices have really come down. Nothing otherwise. */
function Promotion() {
  const { products } = useProducts()
  const deals = products.filter((p) => isDeal(p) && p.stock > 0).length
  if (deals === 0) return null
  return <Link to={shopUrl({ deal: true })} className="flex min-h-11 items-center justify-center bg-primary px-4 text-center text-sm font-semibold text-primary-foreground underline-offset-4 hover:underline">{deals === 1 ? 'One price has' : `${deals} prices have`} come down. See what’s cheaper</Link>
}

/** One set of links: a bar at the bottom on phones and tablets, in the header on desktop. */
function Nav({ className, isAdmin, onCart }: { className: string; isAdmin: boolean; onCart: () => void }) {
  const { count } = useCart()
  const { user } = useAuth()
  const { shop, ours } = useWaiting()
  const { pathname, state } = useLocation()
  const signingIn = pathname === '/login' || pathname === '/signup' || pathname === '/forgot'
  const item = 'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-sm lg:min-h-11 lg:flex-none lg:flex-row lg:gap-2 lg:rounded-md lg:px-4 lg:font-semibold hover:underline underline-offset-4 aria-[current=page]:font-bold aria-[current=page]:text-brand lg:aria-[current=page]:bg-brand/10'
  const badge = 'absolute -top-2 left-3 lg:static'
  return (
    <nav aria-label="Main" className={className}>
      <NavLink to="/" end className={item}>
        <Store className="size-5" aria-hidden="true" />Shop
      </NavLink>
      <button type="button" className={item} aria-haspopup="dialog" onClick={onCart}>
        <ShoppingBag key={count} className="size-5 animate-in duration-300 zoom-in-50" aria-hidden="true" />Cart ({count})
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
