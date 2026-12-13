import { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('cip-token')
    if (!token) { setLoading(false); return }
    api.get('/api/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => { localStorage.removeItem('cip-token'); setUser(null) })
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password })
    localStorage.setItem('cip-token', res.data.access_token)
    setUser(res.data.user)
    return res.data.user
  }

  const register = async (payload) => {
    const res = await api.post('/api/auth/register', payload)
    localStorage.setItem('cip-token', res.data.access_token)
    setUser(res.data.user)
    return res.data.user
  }

  const logout = () => {
    localStorage.removeItem('cip-token')
    setUser(null)
  }

  const refresh = async () => {
    const res = await api.get('/api/auth/me')
    setUser(res.data)
    return res.data
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh, setUser, isAuth: !!user }}>
      {children}
    </AuthContext.Provider>
  )
}
