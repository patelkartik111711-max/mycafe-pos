import { useState, useEffect, useCallback, useRef } from 'react'
import api from '../lib/api'
import { getSocket } from '../lib/socket'
import toast from 'react-hot-toast'

// ── Real-time orders hook ─────────────────────────────────────────────────────
export function useOrders(cafeId) {
  const [activeOrders, setActiveOrders] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchActive = useCallback(async () => {
    if (!cafeId) return
    try {
      const res = await api.get(`/cafes/${cafeId}/orders/active`)
      setActiveOrders(res.data.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [cafeId])

  useEffect(() => {
    fetchActive()
    const socket = getSocket()

    const onNew = (order) => {
      if (order.cafeId === cafeId || order.cafeId?._id === cafeId) {
        setActiveOrders(prev => {
          const exists = prev.find(o => o._id === order._id)
          return exists ? prev : [order, ...prev]
        })
        toast.success(`New order ${order.orderId}!`, { icon: '🛎️' })
      }
    }

    const onUpdated = (order) => {
      if (order.cafeId === cafeId || order.cafeId?._id === cafeId) {
        if (order.status === 'served') {
          setActiveOrders(prev => prev.filter(o => o._id !== order._id))
        } else {
          setActiveOrders(prev => prev.map(o => o._id === order._id ? order : o))
        }
      }
    }

    socket.on('order:new', onNew)
    socket.on('order:updated', onUpdated)
    return () => { socket.off('order:new', onNew); socket.off('order:updated', onUpdated) }
  }, [cafeId, fetchActive])

  const updateStatus = useCallback(async (orderId, status, version) => {
    try {
      const res = await api.put(`/cafes/${cafeId}/orders/${orderId}/status`, { status, version })
      return res.data
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error('Order was updated by another device. Refreshing...')
        fetchActive()
      } else {
        toast.error(err.response?.data?.message || 'Failed to update order')
      }
      throw err
    }
  }, [cafeId, fetchActive])

  return { activeOrders, loading, refetch: fetchActive, updateStatus }
}

// ── Menu hook ─────────────────────────────────────────────────────────────────
export function useMenu(cafeId) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!cafeId) return
    try {
      const res = await api.get(`/cafes/${cafeId}/menu`)
      setItems(res.data.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [cafeId])

  useEffect(() => {
    fetch()
    const socket = getSocket()
    const onMenuUpdate = ({ action, item, itemId }) => {
      if (action === 'created') setItems(p => [...p, item])
      else if (action === 'updated') setItems(p => p.map(i => i._id === item._id ? item : i))
      else if (action === 'deleted') setItems(p => p.filter(i => i._id !== itemId))
    }
    socket.on('menu:updated', onMenuUpdate)
    return () => socket.off('menu:updated', onMenuUpdate)
  }, [cafeId, fetch])

  const categories = [...new Set(items.map(i => i.category))].sort()

  return { items, loading, refetch: fetch, categories }
}

// ── Window size hook ──────────────────────────────────────────────────────────
export function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight })
  useEffect(() => {
    const handler = () => setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  const isMobile = size.width < 640
  const isTablet = size.width >= 640 && size.width < 1024
  const isDesktop = size.width >= 1024
  return { ...size, isMobile, isTablet, isDesktop }
}
