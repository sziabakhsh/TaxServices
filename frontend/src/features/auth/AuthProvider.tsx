import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  getCurrentUser,
  login,
  register,
  verifyTwoFactor,
} from './auth.api'

import { useQueryClient } from '@tanstack/react-query'

import {
  SESSION_EXPIRED_EVENT,
  authStorage,
} from './auth.storage'

import type {
  CurrentUser,
  LoginRequest,
  LoginResult,
  RegisterRequest,
  TwoFactorCodeRequest,
} from './auth.types'

interface AuthContextValue {
  user: CurrentUser | null
  isLoading: boolean
  isAuthenticated: boolean

  login: (
    request: LoginRequest
  ) => Promise<LoginResult>

  verifyTwoFactor: (
    request: TwoFactorCodeRequest
  ) => Promise<CurrentUser>

  /** Creates the client account. The client signs in after confirming the email. */
  register: (
    request: RegisterRequest
  ) => Promise<void>

  logout: () => void
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined
  )

export function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [user, setUser] =
    useState<CurrentUser | null>(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const queryClient = useQueryClient()

  // A timed-out session drops the user: protected pages then send them
  // to the sign-in page, which brings them back after signing in.
  useEffect(() => {
    function handleExpired() {
      setUser(null)
      queryClient.clear()
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    return () =>
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired)
  }, [queryClient])

  // End the session when the token runs out, even if the page is idle,
  // and check again when the tab comes back (timers sleep in the background).
  useEffect(() => {
    if (!user) return

    const expiresAt = authStorage.getExpiresAt()
    if (expiresAt === null) return

    function checkExpiry() {
      if (authStorage.isExpired()) authStorage.expire()
    }

    // setTimeout holds at most about 24.8 days.
    const delay = Math.min(
      Math.max(expiresAt - Date.now(), 0),
      2_147_483_647
    )
    const timer = window.setTimeout(checkExpiry, delay)

    document.addEventListener('visibilitychange', checkExpiry)
    window.addEventListener('focus', checkExpiry)

    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', checkExpiry)
      window.removeEventListener('focus', checkExpiry)
    }
  }, [user])

  const loadUser = useCallback(async () => {
    const token = authStorage.getToken()

    if (!token) {
      setIsLoading(false)
      return
    }

    if (authStorage.isExpired()) {
      authStorage.expire()
      setIsLoading(false)
      return
    }

    try {
      const currentUser =
        await getCurrentUser()

      setUser(currentUser)
    } catch {
      authStorage.clear()
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUser()
  }, [loadUser])

  const signIn = useCallback(
    async (
      request: LoginRequest
    ): Promise<LoginResult> => {
      const response = await login(request)

      if (response.requiresTwoFactor) {
        return {
          requiresTwoFactor: true,
        }
      }

      if (
        !response.accessToken ||
        !response.expiresAt
      ) {
        throw new Error(
          'Authentication response did not contain an access token.'
        )
      }

      authStorage.setToken(
        response.accessToken,
        response.expiresAt
      )

      const currentUser =
        await getCurrentUser()

      setUser(currentUser)

      return {
        requiresTwoFactor: false,
        user: currentUser,
      }
    },
    []
  )

  const confirmTwoFactor = useCallback(
    async (
      request: TwoFactorCodeRequest
    ): Promise<CurrentUser> => {
      const response =
        await verifyTwoFactor(request)

      if (
        !response.accessToken ||
        !response.expiresAt
      ) {
        throw new Error(
          'Two-factor authentication did not return an access token.'
        )
      }

      authStorage.setToken(
        response.accessToken,
        response.expiresAt
      )

      const currentUser =
        await getCurrentUser()

      setUser(currentUser)

      return currentUser
    },
    []
  )

  const signUp = useCallback(
    async (
      request: RegisterRequest
    ): Promise<void> => {
      // No token comes back: the account is used only after the
      // client confirms the email address from the link we send.
      await register(request)
    },
    []
  )

  const signOut = useCallback(() => {
    authStorage.clear()
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login: signIn,
      verifyTwoFactor: confirmTwoFactor,
      register: signUp,
      logout: signOut,
    }),
    [
      user,
      isLoading,
      signIn,
      confirmTwoFactor,
      signUp,
      signOut,
    ]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}