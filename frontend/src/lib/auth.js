'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api } from './api'
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(true)
  useEffect(() => { 
    // Try to fetch user, but don't fail if backend is not available
    api('/auth/me')
      .then(d => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false)) 
  }, [])
  const login = useCallback(async (email, password) => { 
    try {
      const d = await api('/auth/login', { method: 'POST', body: { email, password } })
      setUser(d.user)
    } catch (err) {
      // Re-throw to show error in UI
      throw err
    }
  }, [])
  const logout = useCallback(async () => { 
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch (err) {
      // Ignore logout errors
    }
    setUser(null) 
  }, [])
  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>
}

