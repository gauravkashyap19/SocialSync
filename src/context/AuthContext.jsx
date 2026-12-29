import { useEffect, useMemo, useState } from 'react'
import { api, authenticate, restoreSession, setAccessToken } from '../services/api.js'
import { closeSocket, getSocket, openSocket } from '../services/socket.js'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tokenVersion, setTokenVersion] = useState(0)
  const [socket, setSocket] = useState(null)

  useEffect(() => {
    restoreSession().then((result) => { setAccessToken(result.accessToken); setSocket(openSocket(result.accessToken)); setUser(result.user); setTokenVersion((value) => value + 1) }).catch(() => setAccessToken(null)).finally(() => setLoading(false))
  }, [])
  useEffect(() => () => closeSocket(), [])
  useEffect(() => {
    if (!user) return undefined
    const timer = setInterval(() => {
      api('/auth/refresh', { method: 'POST', authenticated: false }).then((result) => {
        setAccessToken(result.accessToken)
        const activeSocket = getSocket()
        if (activeSocket) { activeSocket.auth = { token: result.accessToken }; if (!activeSocket.connected) activeSocket.connect() }
      }).catch(() => { setAccessToken(null); setUser(null); closeSocket(); setSocket(null) })
    }, 12 * 60 * 1000)
    return () => clearInterval(timer)
  }, [user])

  const value = useMemo(() => ({ user, loading, tokenVersion, socket, async login(credentials) { const result = await authenticate('/auth/login', credentials); setSocket(openSocket(result.accessToken)); setUser(result.user); setTokenVersion((version) => version + 1); return result }, async register(details) { return authenticate('/auth/register', details) }, async logout() { try { await api('/auth/logout', { method: 'POST', authenticated: false }) } finally { setAccessToken(null); setUser(null); closeSocket(); setSocket(null) } }, async updateUser() { const result = await api('/users/me'); setUser(result.user); return result.user }, setUser }), [user, loading, tokenVersion, socket])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
