import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './store/authStore'
import { connectSocket } from './lib/socket'
import LoginScreen from './components/auth/LoginScreen'
import POSLayout from './components/pos/POSLayout'
import OwnerDashboard from './components/owner/OwnerDashboard'

export default function App() {
  const { user, token, activeCafeId } = useAuthStore()

  // Re-connect socket on app load if already logged in
  useEffect(() => {
    if (user && token) {
      connectSocket(user, user.cafeId?._id || user.cafeId)
    }
  }, [])

  // Not logged in
  if (!user || !token) {
    return (
      <>
        <LoginScreen />
        <Toaster position="top-center" toastOptions={toastOptions} />
      </>
    )
  }

  // Owner viewing a specific cafe
  if (user.role === 'owner' && activeCafeId) {
    // Find cafe name
    return (
      <>
        <POSLayoutWithCafe cafeId={activeCafeId} isOwnerView />
        <Toaster position="top-center" toastOptions={toastOptions} />
      </>
    )
  }

  // Owner on dashboard
  if (user.role === 'owner') {
    return (
      <>
        <OwnerDashboard />
        <Toaster position="top-center" toastOptions={toastOptions} />
      </>
    )
  }

  // Staff on POS
  const cafeId = user.cafeId?._id || user.cafeId
  const cafeName = user.cafeId?.name || user.name || 'My Café'
  return (
    <>
      <POSLayout cafeId={cafeId} cafeName={cafeName} />
      <Toaster position="top-center" toastOptions={toastOptions} />
    </>
  )
}

import api from './lib/api'

// Fetches cafe name for owner view
function POSLayoutWithCafe({ cafeId, isOwnerView }) {
  const [cafeName, setCafeName] = useState('')
  useEffect(() => {
    api.get('/cafes').then(r => {
      const cafe = r.data.data?.find(c => c._id === cafeId)
      if (cafe) setCafeName(cafe.name)
    }).catch(() => {})
  }, [cafeId])
  return <POSLayout cafeId={cafeId} cafeName={cafeName || 'Café'} isOwnerView={isOwnerView} />
}

const toastOptions = {
  style: {
    background: '#1e1e1e',
    color: '#f5f5f5',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '12px',
    fontSize: '13px',
  },
  success: { iconTheme: { primary: '#f07d00', secondary: '#1e1e1e' } },
  error: { iconTheme: { primary: '#ef4444', secondary: '#1e1e1e' } },
}
