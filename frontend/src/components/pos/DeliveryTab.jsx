import { useState, useEffect, useCallback } from 'react'
import { Bike, Link2, Link2Off, RefreshCw, CheckCircle2, Clock, Truck } from 'lucide-react'
import api from '../../lib/api'
import toast from 'react-hot-toast'
import { formatDistanceToNow } from 'date-fns'
import { useOrders } from '../../hooks'

const PLATFORMS = [
  { id: 'zomato', label: 'Zomato', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', dot: 'bg-red-500', emoji: '🔴' },
  { id: 'swiggy', label: 'Swiggy', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20', dot: 'bg-orange-500', emoji: '🟠' },
]

export default function DeliveryTab({ cafeId }) {
  const [accounts, setAccounts] = useState([])
  const [deliveryOrders, setDeliveryOrders] = useState([])
  const [loadingAccounts, setLoadingAccounts] = useState(true)
  const [connectForm, setConnectForm] = useState(null) // platform id
  const [formData, setFormData] = useState({ restaurantId: '', apiKey: '', secretKey: '' })
  const [saving, setSaving] = useState(false)
  const [updating, setUpdating] = useState({})

  const fetchAccounts = useCallback(async () => {
    try {
      const res = await api.get(`/cafes/${cafeId}/delivery/accounts`)
      setAccounts(res.data.data)
    } catch (e) { console.error(e) }
    finally { setLoadingAccounts(false) }
  }, [cafeId])

  const fetchDeliveryOrders = useCallback(async () => {
    try {
      const res = await api.get(`/cafes/${cafeId}/delivery/orders`)
      setDeliveryOrders(res.data.data)
    } catch (e) { console.error(e) }
  }, [cafeId])

  useEffect(() => {
    fetchAccounts()
    fetchDeliveryOrders()
    const interval = setInterval(fetchDeliveryOrders, 30000)
    return () => clearInterval(interval)
  }, [fetchAccounts, fetchDeliveryOrders])

  const handleConnect = async (platform) => {
    if (!formData.restaurantId || !formData.apiKey) return toast.error('Restaurant ID and API Key required')
    setSaving(true)
    try {
      const res = await api.post(`/cafes/${cafeId}/delivery/accounts`, { platform, ...formData })
      toast.success(`${platform} connected!`)
      setConnectForm(null)
      setFormData({ restaurantId: '', apiKey: '', secretKey: '' })
      fetchAccounts()
      // Show webhook URL
      if (res.data.data?.webhookUrl) {
        toast((t) => (
          <div className="text-xs max-w-xs">
            <div className="font-semibold mb-1">Register this webhook in your {platform} dashboard:</div>
            <div className="font-mono bg-black/30 p-2 rounded break-all">{res.data.data.webhookUrl}</div>
          </div>
        ), { duration: 15000, icon: '🔗' })
      }
    } catch (e) { toast.error(e.response?.data?.message || 'Connection failed') }
    finally { setSaving(false) }
  }

  const handleDisconnect = async (platform) => {
    if (!confirm(`Disconnect ${platform}?`)) return
    await api.delete(`/cafes/${cafeId}/delivery/accounts/${platform}`)
    toast.success(`${platform} disconnected`)
    fetchAccounts()
  }

  const handleStatusUpdate = async (order, status) => {
    setUpdating(p => ({ ...p, [order._id]: true }))
    try {
      await api.put(`/cafes/${cafeId}/delivery/orders/${order._id}/status`, { status })
      fetchDeliveryOrders()
      toast.success(`Order marked ${status}`)
    } catch (e) { toast.error('Failed to update') }
    finally { setUpdating(p => ({ ...p, [order._id]: false })) }
  }

  const isConnected = (platform) => accounts.find(a => a.platform === platform && a.isActive)

  return (
    <div className="p-4 space-y-6 pb-24">

      {/* Platform connection cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider">Platform Connections</h2>
        {PLATFORMS.map(platform => {
          const account = isConnected(platform.id)
          const isExpanded = connectForm === platform.id
          return (
            <div key={platform.id} className={`card border ${account ? platform.bg : 'border-white/[0.06]'} overflow-hidden`}>
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${account ? platform.bg : 'bg-surface-3'}`}>
                    {platform.emoji}
                  </div>
                  <div>
                    <div className="font-semibold text-white">{platform.label}</div>
                    {account ? (
                      <div className="text-xs text-white/40 flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${platform.dot}`} />
                        Connected · ID: {account.restaurantId}
                      </div>
                    ) : (
                      <div className="text-xs text-white/30">Not connected</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {account ? (
                    <button onClick={() => handleDisconnect(platform.id)}
                      className="flex items-center gap-1.5 text-xs text-red-400/70 hover:text-red-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-500/10">
                      <Link2Off className="w-3.5 h-3.5" /> Disconnect
                    </button>
                  ) : (
                    <button onClick={() => setConnectForm(isExpanded ? null : platform.id)}
                      className="flex items-center gap-1.5 btn-primary text-xs py-2 px-3">
                      <Link2 className="w-3.5 h-3.5" />
                      {isExpanded ? 'Cancel' : 'Connect'}
                    </button>
                  )}
                </div>
              </div>

              {/* Connect form */}
              {isExpanded && !account && (
                <div className="px-4 pb-4 border-t border-white/[0.06] pt-4 space-y-3 animate-slide-down">
                  <p className="text-xs text-white/40">
                    Enter your {platform.label} Partner API credentials. After connecting, register the webhook URL in your {platform.label} partner dashboard to receive live orders.
                  </p>
                  <input value={formData.restaurantId} onChange={e => setFormData(f => ({ ...f, restaurantId: e.target.value }))}
                    placeholder="Restaurant ID *" className="input text-sm" />
                  <input value={formData.apiKey} onChange={e => setFormData(f => ({ ...f, apiKey: e.target.value }))}
                    placeholder="API Key *" className="input text-sm" type="password" />
                  <input value={formData.secretKey} onChange={e => setFormData(f => ({ ...f, secretKey: e.target.value }))}
                    placeholder="Secret Key (optional)" className="input text-sm" type="password" />
                  <div className="flex gap-2">
                    <button onClick={() => handleConnect(platform.id)} disabled={saving}
                      className="btn-primary text-sm py-2 flex items-center gap-1.5">
                      <Link2 className="w-4 h-4" /> {saving ? 'Connecting...' : `Connect ${platform.label}`}
                    </button>
                    <button onClick={() => setConnectForm(null)} className="btn-ghost text-sm">Cancel</button>
                  </div>
                </div>
              )}

              {/* Webhook info for connected */}
              {account?.webhookUrl && (
                <div className="px-4 pb-3 border-t border-white/[0.06] pt-3">
                  <div className="text-xs text-white/40 mb-1">Webhook URL (register in {platform.label} dashboard):</div>
                  <div className="font-mono text-xs bg-surface-3 p-2 rounded-lg break-all text-white/60 flex items-start gap-2">
                    <span className="flex-1">{account.webhookUrl}</span>
                    <button onClick={() => { navigator.clipboard.writeText(account.webhookUrl); toast.success('Copied!') }}
                      className="shrink-0 text-brand-400 hover:text-brand-300">Copy</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Live delivery orders */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider">Live Delivery Orders</h2>
          <button onClick={fetchDeliveryOrders} className="text-white/30 hover:text-white transition-colors p-1">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {deliveryOrders.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-16 gap-3 text-white/20">
            <Truck className="w-12 h-12" />
            <p className="text-sm">No active delivery orders</p>
            {accounts.length === 0 && <p className="text-xs text-center max-w-xs">Connect Zomato or Swiggy above to start receiving orders automatically</p>}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {deliveryOrders.map(order => {
              const platform = PLATFORMS.find(p => p.id === order.source)
              return (
                <div key={order._id} className={`card border-t-4 overflow-hidden
                  ${order.source === 'zomato' ? 'border-t-red-500' : 'border-t-orange-500'}`}>
                  <div className="p-3 border-b border-white/[0.06] flex items-center justify-between">
                    <div>
                      <div className="font-mono text-sm font-semibold text-white">{order.orderId}</div>
                      <div className="text-xs text-white/40 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full border ${platform?.bg} ${platform?.color}`}>
                        {platform?.emoji} {platform?.label}
                      </span>
                      <div className={order.status === 'ready' ? 'badge-status-ready' : 'badge-status-preparing'}>
                        {order.status}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 space-y-1.5">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="text-white/70">{item.emoji} {item.name}</span>
                        <span className="text-white/40 font-mono">×{item.quantity}</span>
                      </div>
                    ))}
                    <div className="border-t border-white/[0.06] pt-2 flex justify-between text-sm font-semibold">
                      <span className="text-white/50">Total</span>
                      <span className="text-brand-400">₹{order.total}</span>
                    </div>
                  </div>

                  <div className="p-3 pt-0 flex gap-2">
                    {order.status === 'preparing' && (
                      <button onClick={() => handleStatusUpdate(order, 'ready')} disabled={updating[order._id]}
                        className="flex-1 btn-primary py-2 text-sm disabled:opacity-50">
                        {updating[order._id] ? '...' : '✓ Ready for Pickup'}
                      </button>
                    )}
                    {order.status === 'ready' && (
                      <button onClick={() => handleStatusUpdate(order, 'served')} disabled={updating[order._id]}
                        className="flex-1 bg-green-600 hover:bg-green-500 text-white font-semibold py-2 rounded-xl text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50">
                        <CheckCircle2 className="w-4 h-4" />
                        {updating[order._id] ? '...' : 'Picked Up'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
