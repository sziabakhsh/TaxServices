const TOKEN_KEY = 'taxservices_access_token'
const EXPIRES_KEY = 'taxservices_access_token_expires_at'
const EXPIRED_FLAG_KEY = 'taxservices_session_expired'

/** Fired on window when the session ends without the user signing out. */
export const SESSION_EXPIRED_EVENT = 'taxservices:session-expired'

export const authStorage = {
  getToken() {
    return localStorage.getItem(TOKEN_KEY)
  },
  setToken(token: string, expiresAt?: string) {
    localStorage.setItem(TOKEN_KEY, token)
    if (expiresAt) localStorage.setItem(EXPIRES_KEY, expiresAt)
  },
  /** When the token stops working, in ms since epoch; null when unknown. */
  getExpiresAt(): number | null {
    const value = localStorage.getItem(EXPIRES_KEY)
    if (!value) return null
    const time = Date.parse(value)
    return Number.isNaN(time) ? null : time
  },
  isExpired() {
    const expiresAt = authStorage.getExpiresAt()
    return expiresAt !== null && expiresAt <= Date.now()
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EXPIRES_KEY)
  },
  /**
   * Ends the session because it timed out: the sign-in page then says so,
   * and every open page reacts through SESSION_EXPIRED_EVENT.
   */
  expire() {
    if (!authStorage.getToken()) return
    authStorage.clear()
    sessionStorage.setItem(EXPIRED_FLAG_KEY, '1')
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  },
  /** True after a timeout, until the sign-in page has shown its notice. */
  wasExpired() {
    return sessionStorage.getItem(EXPIRED_FLAG_KEY) === '1'
  },
  clearExpiredFlag() {
    sessionStorage.removeItem(EXPIRED_FLAG_KEY)
  },
}
