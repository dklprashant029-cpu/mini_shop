import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { allowsGuests, supabase } from '@/lib/supabase'

export type User = { id: string; email: string }

/** `user` has an account. `who` is also set for a guest: a nameless user who has ordered without one, and can only see those orders. */
type Auth = { user: User | null; who: User | null; loading: boolean }

/* A link from an email comes back with its kind, or the reason it no longer works, after the #. Supabase clears it, so read it first */
const arrived = new URLSearchParams(location.hash.slice(1))
export const badLink = arrived.has('error_code')
export const resetLink = !badLink && arrived.get('type') === 'recovery'

const RESET = 'shop-reset'
let used = false
/** Whether this tab was opened from a "forgot password" link. Kept for the tab, so a refresh doesn't waste the link. */
export const recovery = {
  active: () => { try { return !used && (resetLink || sessionStorage.getItem(RESET) === 'yes') } catch { return !used && resetLink } },
  done: () => { used = true; try { sessionStorage.removeItem(RESET) } catch { /* storage can be unavailable */ } },
}
if (resetLink) try { sessionStorage.setItem(RESET, 'yes') } catch { /* storage can be unavailable */ }

const AuthContext = createContext<Auth | null>(null)

export function useAuth() {
  const auth = use(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}

/** Supabase keeps the session and refreshes it; this only follows who is signed in. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth>({ user: null, who: null, loading: !!supabase })
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const who = session && { id: session.user.id, email: session.user.email ?? '' }
      /* It also fires when the tab is looked at again: keep the same user, so nothing repaints */
      setAuth((was) => (!was.loading && was.who?.id === who?.id && was.who?.email === who?.email ? was : { user: session?.user.is_anonymous ? null : who, who, loading: false }))
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return <AuthContext value={auth}>{children}</AuthContext>
}

/**
 * Wraps a private page. This only decides what to show: what a customer
 * can really read is enforced by the database's rules. `guests` lets in people without an account.
 */
export function RequireLogin({ guests, children }: { guests?: boolean; children: ReactNode }) {
  const { user, who, loading } = useAuth()
  const { pathname, search } = useLocation()
  if (loading) return <p role="status">Checking your account…</p>
  return (guests ? who : user) ? children : <Navigate to="/login" replace state={{ from: pathname + search }} />
}

/** Whether this shop takes orders without an account. Switched on in Supabase, so the page asks. */
export const guestsAllowed = () => allowsGuests().catch(() => false)

/** Gives this device a user without a name or email. Returns the error, if any. */
export async function beGuest() {
  return supabase ? (await supabase.auth.signInAnonymously()).error : {}
}

/** Turns an error into something a customer can act on, without saying whether an account exists. */
export function explain(error: { code?: string; name?: string }): string {
  switch (error.code) {
    case 'invalid_credentials': return 'That email and password don’t match. Check both and try again.'
    case 'email_not_confirmed': return 'Please confirm your email first, using the link we sent you.'
    case 'weak_password': return 'That password is too easy to guess. Try a longer one.'
    case 'same_password': return 'That’s the password you already have. Choose a different one.'
    case 'session_not_found':
    case 'reauthentication_needed': return 'Your link has run out. Ask for a new one, then try again.'
    case 'email_address_invalid': return 'That email address doesn’t look right. Check it and try again.'
    case 'email_address_not_authorized': return 'This shop can’t send emails to that address yet, so it can’t open an account for it.'
    case 'over_email_send_rate_limit': return 'We’ve sent too many emails just now. Please try again in an hour.'
    case 'over_request_rate_limit': return 'Too many tries. Wait a few minutes, then try again.'
  }
  if (error.name === 'AuthSessionMissingError') return 'Your link has run out. Ask for a new one, then try again.'
  if (error.name === 'AuthRetryableFetchError') return 'We couldn’t reach the shop. Check your internet connection, then try again.'
  return 'Something went wrong. Please try again.'
}

/** Where links in emails bring people back to. Must be allowed in Supabase: Authentication, URL Configuration. */
export const confirmUrl = () => `${location.origin}/account`
