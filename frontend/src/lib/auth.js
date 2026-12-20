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
  const loginAs = useCallback(async role => setUser((await api('/auth/demo', { method: 'POST', body: { role } })).user), [])
  const logout = useCallback(async () => { 
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch (err) {
      // Ignore logout errors
    }
    setUser(null) 
  }, [])
  return <Ctx.Provider value={{ user, loading, loginAs, logout }}>{children}</Ctx.Provider>
}

