import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'

export interface User {
  id: string
  name: string
  username: string
  email: string
  workshopName: string
  workshopAddress: string
  gstin?: string
  workshopId?: string
  mobile?: string
  alternativeMobile?: string
  phone?: string
  city?: string
  state?: string
  pinCode?: string
  workshopPhone?: string
  workshopEmail?: string
  workshopType?: string
  specialization?: string
  yearEstablished?: number | null
  companyName?: string
  companyAddress?: string
  officialPhone?: string
  officialEmail?: string
  industryType?: string
  avatar: string
  role: string
  accountType?: 'workshop' | 'industry'
  authProvider: 'local' | 'google'
  googleId?: string
  profileImage?: string
  createdAt?: string
  updatedAt?: string
}

export type AccountType = 'workshop' | 'industry'

export const getAccountType = (user: Pick<User, 'accountType' | 'role'> | null | undefined): AccountType | null => {
  if (user?.accountType === 'industry' || user?.accountType === 'workshop') return user.accountType
  const legacyRole = user?.role?.trim().toLowerCase()
  if (legacyRole === 'industry') return 'industry'
  if (['owner', 'manager', 'workshop owner', 'workshop supervisor'].includes(legacyRole || '')) return 'workshop'
  return null
}

export const getDashboardPath = (user: Pick<User, 'accountType' | 'role'> | null | undefined) =>
  getAccountType(user) === 'industry' ? '/industry/dashboard' : '/workshop/dashboard'

export interface SignupData {
  name: string
  username: string
  email: string
  workshopName: string
  workshopAddress: string
  password: string
  accountType?: 'workshop' | 'industry'
  mobile?: string
  city?: string
  state?: string
  pinCode?: string
  workshopType?: string
  specialization?: string
  yearEstablished?: string
  gstin?: string
  businessRegistrationNumber?: string
  website?: string
  alternativeMobile?: string
  logo?: string
  businessDescription?: string
}

export interface GoogleProfileData {
  credential: string
  googleId: string
  email: string
  name: string
  profileImage?: string
  username: string
  workshopName: string
  workshopAddress: string
  accountType?: 'workshop' | 'industry'
}

export interface GoogleDetails {
  credential: string
  googleId: string
  email: string
  name: string
  profileImage?: string
  accountType?: 'workshop' | 'industry'
}

interface AuthApiResponse {
  token?: string
  user?: User
  isNewUser?: boolean
  googleId?: string
  email?: string
  name?: string
  profileImage?: string
  error?: string
}

interface AuthContextType {
  user: User | null
  login: (usernameOrEmail: string, password: string) => Promise<{ success: boolean; redirectTo?: string; error?: string }>
  signup: (userData: SignupData) => Promise<{ success: boolean; redirectTo?: string; error?: string }>
  loginWithGoogle: (credential: string, accountType?: AccountType) => Promise<{ success: boolean; redirectTo?: string; isNewUser?: boolean; googleDetails?: GoogleDetails; error?: string }>
  completeGoogleProfile: (profileData: GoogleProfileData) => Promise<{ success: boolean; redirectTo?: string; error?: string }>
  refreshProfile: () => Promise<User | null>
  updateProfile: (profileData: Partial<User> & { mode?: 'account-settings' }) => Promise<{ success: boolean; user?: User; error?: string }>
  logout: () => void
  isAuthenticated: boolean
  isSessionReady: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const AUTH_KEY = 'mistry-auth'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      // Clear any legacy persistent localStorage session so closing the site expires login
      localStorage.removeItem(AUTH_KEY)
      const stored = sessionStorage.getItem(AUTH_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        return parsed?.user || null
      }
      return null
    } catch {
      return null
    }
  })
  const [isSessionReady, setIsSessionReady] = useState(false)

  useEffect(() => {
    let active = true

    const validateSavedSession = async () => {
      const saved = sessionStorage.getItem(AUTH_KEY)
      if (!saved) {
        if (active) setIsSessionReady(true)
        return
      }

      try {
        const parsed = JSON.parse(saved)
        if (!parsed?.token) throw new Error('Missing authentication token.')
        const response = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${parsed.token}` },
          body: JSON.stringify({ action: 'session' }),
        })
        const result = await response.json() as AuthApiResponse
        if (!response.ok || !result.user) throw new Error(result.error || 'Session expired.')
        if (!active) return
        const sessionData = { token: parsed.token, user: result.user, id: result.user.id }
        sessionStorage.setItem(AUTH_KEY, JSON.stringify(sessionData))
        setUser(result.user)
      } catch {
        sessionStorage.removeItem(AUTH_KEY)
        localStorage.removeItem(AUTH_KEY)
        if (active) setUser(null)
      } finally {
        if (active) setIsSessionReady(true)
      }
    }

    void validateSavedSession()
    return () => { active = false }
  }, [])

  const login = useCallback(async (usernameOrEmail: string, password: string) => {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', username: usernameOrEmail, password }),
      })
      const result = await response.json() as AuthApiResponse
      if (!response.ok) {
        return { success: false, error: result.error || 'Invalid credentials.' }
      }
      if (!result.token || !result.user) {
        return { success: false, error: 'Authentication service returned an invalid response.' }
      }

      const sessionData = {
        token: result.token,
        user: result.user,
        id: result.user.id
      }
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(sessionData))
      setUser(result.user)
      return { success: true, redirectTo: getDashboardPath(result.user) }
    } catch (err: unknown) {
      console.error('Login error:', err)
      return { success: false, error: err instanceof Error ? err.message : 'Authentication service is unavailable.' }
    }
  }, [])

  const signup = useCallback(async (userData: SignupData) => {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'signup', ...userData }),
      })
      const result = await response.json() as AuthApiResponse
      if (!response.ok) {
        return { success: false, error: result.error || 'Unable to create account.' }
      }
      if (!result.token || !result.user) {
        return { success: false, error: 'Authentication service returned an invalid response.' }
      }

      const sessionData = {
        token: result.token,
        user: result.user,
        id: result.user.id
      }
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(sessionData))
      setUser(result.user)
      return { success: true, redirectTo: getDashboardPath(result.user) }
    } catch (err: unknown) {
      console.error('Signup error:', err)
      return { success: false, error: err instanceof Error ? err.message : 'Authentication service is unavailable.' }
    }
  }, [])

  const loginWithGoogle = useCallback(async (credential: string, accountType: 'workshop' | 'industry' = 'workshop') => {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'google', credential, accountType }),
      })
      const result = await response.json() as AuthApiResponse
      if (!response.ok) {
        return { success: false, error: result.error || 'Google sign-in failed.' }
      }

      if (result.isNewUser && result.googleId && result.email && result.name !== undefined) {
        return {
          success: true,
          isNewUser: true,
          googleDetails: {
            credential,
            googleId: result.googleId,
            email: result.email,
            name: result.name,
            profileImage: result.profileImage,
            accountType,
          }
        }
      }
      if (!result.token || !result.user) {
        return { success: false, error: 'Authentication service returned an invalid response.' }
      }

      const sessionData = {
        token: result.token,
        user: result.user,
        id: result.user.id
      }
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(sessionData))
      setUser(result.user)
      return { success: true, redirectTo: getDashboardPath(result.user) }
    } catch (err: unknown) {
      console.error('Google login error:', err)
      return { success: false, error: err instanceof Error ? err.message : 'Google authentication is currently unavailable.' }
    }
  }, [])

  const completeGoogleProfile = useCallback(async (profileData: GoogleProfileData) => {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'complete-profile', ...profileData }),
      })
      const result = await response.json() as AuthApiResponse
      if (!response.ok) {
        return { success: false, error: result.error || 'Unable to complete profile registration.' }
      }
      if (!result.token || !result.user) {
        return { success: false, error: 'Authentication service returned an invalid response.' }
      }

      const sessionData = {
        token: result.token,
        user: result.user,
        id: result.user.id
      }
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(sessionData))
      setUser(result.user)
      return { success: true, redirectTo: getDashboardPath(result.user) }
    } catch (err: unknown) {
      console.error('Complete profile error:', err)
      return { success: false, error: err instanceof Error ? err.message : 'Profile completion service failed.' }
    }
  }, [])

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    try {
      const saved = sessionStorage.getItem(AUTH_KEY)
      const parsed = saved ? JSON.parse(saved) : null
      const token = parsed?.token
      if (!token) return null
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'get-profile' }),
      })
      const result = await response.json() as AuthApiResponse
      if (!response.ok || !result.user) return null
      const sessionData = { token, user: result.user, id: result.user.id }
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(sessionData))
      setUser(result.user)
      return result.user
    } catch {
      return null
    }
  }, [])

  const updateProfile = useCallback(async (profileData: Partial<User> & { mode?: 'account-settings' }) => {
    try {
      const saved = sessionStorage.getItem(AUTH_KEY)
      const token = saved ? JSON.parse(saved)?.token : undefined
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ action: 'update-profile', ...profileData }),
      })
      const result = await response.json() as AuthApiResponse
      if (!response.ok || !result.user) return { success: false, error: result.error || 'Unable to update account profile.' }
      const nextToken = result.token || token
      const sessionData = { token: nextToken, user: result.user, id: result.user.id }
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(sessionData))
      setUser(result.user)
      return { success: true, user: result.user }
    } catch (error: unknown) {
      return { success: false, error: error instanceof Error ? error.message : 'Unable to update account profile.' }
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    sessionStorage.removeItem(AUTH_KEY)
    localStorage.removeItem(AUTH_KEY)
    setIsSessionReady(true)
  }, [])

  return (
    <AuthContext.Provider value={{
      user,
      login,
      signup,
      loginWithGoogle,
      completeGoogleProfile,
      refreshProfile,
      updateProfile,
      logout,
      isAuthenticated: !!user,
      isSessionReady
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
