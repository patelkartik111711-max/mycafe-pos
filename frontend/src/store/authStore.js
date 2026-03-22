import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../lib/api'
import { connectSocket, disconnectSocket } from '../lib/socket'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      activeCafeId: null, // for owner viewing a specific cafe

      login: async (userId, pin) => {
        const res = await api.post('/auth/login', { userId, pin })
        const { token, user } = res.data
        localStorage.setItem('cafe_token', token)
        set({ user, token })
        connectSocket(user, user.cafeId?._id || user.cafeId)
        return user
      },

      logout: () => {
        localStorage.removeItem('cafe_token')
        localStorage.removeItem('cafe_user')
        disconnectSocket()
        set({ user: null, token: null, activeCafeId: null })
      },

      setActiveCafe: (cafeId) => set({ activeCafeId: cafeId }),

      // Returns the cafe ID relevant to current session
      getCurrentCafeId: () => {
        const { user, activeCafeId } = get()
        if (user?.role === 'owner') return activeCafeId
        return user?.cafeId?._id || user?.cafeId
      },
    }),
    {
      name: 'cafe-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
)
