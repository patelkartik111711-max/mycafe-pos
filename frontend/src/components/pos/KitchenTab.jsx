import { useState } from 'react'
import { ChefHat, Printer, CheckCircle2, Clock } from 'lucide-react'
import { printReceipt } from '../../lib/print'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export default function KitchenTab({ cafeId, activeOrders }) {
  const [updating, setUpdating] = useState({})

  // We receive activeOrders + updateStatus from parent via useOrders
  // But we need the updateStatus fn — let's import it here
  const handleStatus = async (order, newStatus, updateFn) => {
    setUpdating(p => ({ ...p, [order._id]: true }))
    try {
      await updateFn(order._id, newStatus, order.version)
    } finally {
      setUpdating(p => ({ ...p, [order._id]: false }))
    }
  }

  return (
    <KitchenTabInner cafeId={cafeId} activeOrders={activeOrders} updating={updating} handleStatus={handleStatus} />
  )
}

import { useOrders } from '../../hooks'

function KitchenTabInner({ cafeId }) {
  const { activeOrders, loading, updateStatus } = useOrders(cafeId)
  const [updating, setUpdating] = useState({})

  const handleStatus = async (order, newStatus) => {
    setUpdating(p => ({ ...p, [order._id]: true }))
    try {
      await updateStatus(order._id, newStatus, order.version)
    } finally {
      setUpdating(p => ({ ...p, [order._id]: false }))
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-white/30 animate-pulse-soft">Loading orders...</div>

  if (activeOrders.length === 0) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3 text-white/20">
      <ChefHat className="w-12 h-12" />
      <p className="text-sm">No active orders</p>
    </div>
  )

  return (
    <div className="p-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {activeOrders.map(order => (
          <div key={order._id} className={`card overflow-hidden flex flex-col border-t-4 animate-slide-up
            ${order.status === 'ready' ? 'border-t-green-500' : 'border-t-amber-500'}`}>
            {/* Card header */}
            <div className="p-3 border-b border-white/[0.06] flex items-start justify-between">
              <div>
                <div className="font-mono text-sm font-semibold text-white">{order.orderId}</div>
                <div className="text-xs text-white/40 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3" />
                  {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                </div>
              </div>
              <div className={order.status === 'ready' ? 'badge-status-ready' : 'badge-status-preparing'}>
                {order.status === 'ready' ? '✅ Ready' : '🔥 Preparing'}
              </div>
            </div>

            {/* Items */}
            <div className="p-3 flex-1 space-y-1.5">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-white/80">{item.emoji} {item.name}</span>
                  <span className="text-white/50 font-mono">×{item.quantity}</span>
                </div>
              ))}
            </div>

            {/* Source badge for delivery */}
            {(order.source === 'zomato' || order.source === 'swiggy') && (
              <div className={`mx-3 mb-2 text-xs font-semibold px-2.5 py-1 rounded-lg text-center
                ${order.source === 'zomato' ? 'bg-red-500/20 text-red-400' : 'bg-orange-500/20 text-orange-400'}`}>
                📦 {order.source.charAt(0).toUpperCase() + order.source.slice(1)} Delivery
              </div>
            )}

            {/* Actions */}
            <div className="p-3 pt-0 flex gap-2">
              <button onClick={() => printReceipt({ order })}
                className="p-2 rounded-xl bg-surface-3 hover:bg-surface-4 text-white/50 hover:text-white transition-colors">
                <Printer className="w-4 h-4" />
              </button>
              {order.status === 'preparing' && (
                <button onClick={() => handleStatus(order, 'ready')} disabled={updating[order._id]}
                  className="flex-1 btn-primary py-2 text-sm flex items-center justify-center gap-1.5 disabled:opacity-50">
                  {updating[order._id] ? '...' : '✓ Mark Ready'}
                </button>
              )}
              {order.status === 'ready' && (
                <button onClick={() => handleStatus(order, 'served')} disabled={updating[order._id]}
                  className="flex-1 bg-green-600 hover:bg-green-500 text-white font-semibold py-2 rounded-xl text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50">
                  <CheckCircle2 className="w-4 h-4" />
                  {updating[order._id] ? '...' : 'Served'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
