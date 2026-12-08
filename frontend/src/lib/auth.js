'use client'
<<<<<<< HEAD
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from './api'

const Ctx = createContext({ user: null, loading: true, error: null, refreshUser: async () => null })

=======
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api } from './api'
const Ctx = createContext(null)
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }) {
<<<<<<< HEAD
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refreshUser = useCallback(async () => {
    try {
      const { user: currentUser } = await api('/auth/me')
      setUser(currentUser)
      setError(null)
      return currentUser
    } catch (err) {
      if (err.status !== 401) setError(err.message)
      setUser(null)
      return null
    }
  }, [])

  useEffect(() => {
    refreshUser().finally(() => setLoading(false))
  }, [refreshUser])

  const login = useCallback(async credentials => {
    setError(null)
    const result = await api('/auth/login', { method: 'POST', body: credentials })
    setUser(result.user)
    return result.user
  }, [])

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    setError(null)
  }, [])

  return <Ctx.Provider value={{ user, loading, error, login, logout, refreshUser }}>{children}</Ctx.Provider>
=======
  const [user, setUser] = useState(null), [loading, setLoading] = useState(true)
  useEffect(() => { api('/auth/me').then(d => setUser(d.user)).catch(() => setUser(null)).finally(() => setLoading(false)) }, [])
  const login = useCallback(async (email, password) => { const d = await api('/auth/login', { method: 'POST', body: { email, password } }); setUser(d.user) }, [])
  const logout = useCallback(async () => { await api('/auth/logout', { method: 'POST' }); setUser(null) }, [])
  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
}
