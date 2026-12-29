import { io } from 'socket.io-client'
import { restoreSession, setAccessToken } from './api.js'

const origin = (import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')
let socket
let currentToken

export function openSocket(token) {
  if (socket && currentToken === token) return socket
  if (socket) socket.disconnect()
  currentToken = token
  socket = io(origin, { auth: { token }, transports: ['websocket', 'polling'], reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 700, reconnectionDelayMax: 6000 })
  socket.on('connect', () => { socket.auth = { token: currentToken } })
  let refreshing = false
  socket.on('connect_error', async (error) => {
    if (refreshing || !/authentication|required|expired/i.test(error.message)) return
    refreshing = true
    try { const result = await restoreSession(); currentToken = result.accessToken; setAccessToken(currentToken); socket.auth = { token: currentToken }; socket.connect() } catch { socket.disconnect() } finally { refreshing = false }
  })
  return socket
}
export function closeSocket() { socket?.disconnect(); socket = undefined; currentToken = undefined }
export function getSocket() { return socket }
