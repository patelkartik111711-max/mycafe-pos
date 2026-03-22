import { io } from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin

let socket = null

export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    })
  }
  return socket
}

export const connectSocket = (user, cafeId) => {
  const s = getSocket()
  if (!s.connected) s.connect()
  if (user?.role === 'owner') s.emit('join:owner')
  if (cafeId) s.emit('join:cafe', cafeId)
}

export const disconnectSocket = () => {
  if (socket?.connected) socket.disconnect()
}
