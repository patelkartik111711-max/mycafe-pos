import { useState } from 'react'
import { useCartStore } from '../../store/cartStore'
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react'
import api from '../../lib/api'
import toast from 'react-hot-toast'

const PAYMENT_MODES = ['cash', 'online', 'split']
const ONLINE_METHODS = ['upi', 'gpay', 'phonepe', 'paytm', 'card']

export default function CartPanel({ cafeId, cafeName, onOrderPlaced, onClose, isMobile }) {
  const { items, updateQty, removeItem, clearCart } = useCartStore()
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
  const gstAmount = Math.round(subtotal * 0.05)
  const total = subtotal + gstAmount

  const [payMode, setPayMode] = useState('cash')
  const [onlineMethod, setOnlineMethod] = useState('upi')
  const [cashGiven, setCashGiven] = useState('')
  const [placing, setPlacing] = useState(false)

  const change = payMode === 'cash' ? Math.max(0, Number(cashGiven) - total) : 0
  const splitCash = Math.ceil(total / 2)
  const splitOnline = total - splitCash

  const handlePlace = async () => {
    if (items.length === 0) return toast.error('Cart is empty')
    if (payMode === 'cash' && Number(cashGiven) < total) return toast.error('Cash given is less than total')

    setPlacing(true)
    try {
      const payload = {
        items: items.map(i => ({ menuItemId: i._id, name: i.name, price: i.price, quantity: i.qty, emoji: i.emoji })),
        subtotal, gstAmount, gstRate: 5, total,
        paymentMode: payMode,
        onlineMethod: payMode === 'online' ? onlineMethod : null,
        cashGiven: payMode === 'cash' ? Number(cashGiven) : 0,
        changeReturned: payMode === 'cash' ? change : 0,
        splitCash: payMode === 'split' ? splitCash : 0,
        splitOnline: payMode === 'split' ? splitOnline : 0,
        cafeName,
      }
      await api.post(`/cafes/${cafeId}/orders`, payload)
      clearCart()
      setCashGiven('')
      toast.success('Order placed!', { icon: '✅' })
      onOrderPlaced?.()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to place order')
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/[0.06]">
        <h2 className="font-semibold text-white flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-brand-400" /> Cart
          {items.length > 0 && <span className="text-xs bg-brand-500 text-white rounded-full px-2 py-0.5">{items.length}</span>}
        </h2>
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button onClick={clearCart} className="text-white/30 hover:text-red-400 transition-colors p-1">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          {isMobile && <button onClick={onClose} className="text-white/40 hover:text-white p-1"><X className="w-5 h-5" /></button>}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-white/20 gap-3">
          <ShoppingBag className="w-12 h-12" />
          <p className="text-sm">Tap menu items to add</p>
        </div>
      ) : (
        <>
          {/* Items */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {items.map(item => (
              <div key={item._id} className="flex items-center gap-3 card p-3">
                <div className="text-xl shrink-0">{item.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white truncate">{item.name}</div>
                  <div className="text-xs text-white/40">₹{item.price} × {item.qty} = <span className="text-white/70">₹{item.price * item.qty}</span></div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => updateQty(item._id, item.qty - 1)} className="w-7 h-7 rounded-lg bg-surface-3 flex items-center justify-center hover:bg-surface-4 text-white/70 transition-colors">
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-5 text-center text-sm font-semibold text-white">{item.qty}</span>
                  <button onClick={() => updateQty(item._id, item.qty + 1)} className="w-7 h-7 rounded-lg bg-surface-3 flex items-center justify-center hover:bg-surface-4 text-white/70 transition-colors">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Totals + Payment */}
          <div className="p-4 border-t border-white/[0.06] space-y-4">
            {/* Totals */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-white/50"><span>Subtotal</span><span>₹{subtotal}</span></div>
              <div className="flex justify-between text-white/50"><span>GST (5%)</span><span>₹{gstAmount}</span></div>
              <div className="flex justify-between font-bold text-white text-base border-t border-white/10 pt-2 mt-2">
                <span>Total</span><span className="text-brand-400">₹{total}</span>
              </div>
            </div>

            {/* Payment mode */}
            <div className="flex gap-1.5">
              {PAYMENT_MODES.map(m => (
                <button key={m} onClick={() => setPayMode(m)}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold capitalize transition-all
                    ${payMode === m ? 'bg-brand-500 text-white' : 'bg-surface-3 text-white/50 hover:bg-surface-4'}`}>
                  {m}
                </button>
              ))}
            </div>

            {payMode === 'online' && (
              <div className="flex gap-1.5 flex-wrap">
                {ONLINE_METHODS.map(m => (
                  <button key={m} onClick={() => setOnlineMethod(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase transition-all
                      ${onlineMethod === m ? 'bg-brand-500/20 border-brand-500/50 text-brand-300 border' : 'bg-surface-3 text-white/40 border border-transparent'}`}>
                    {m}
                  </button>
                ))}
              </div>
            )}

            {payMode === 'cash' && (
              <div className="space-y-2">
                <input type="number" value={cashGiven} onChange={e => setCashGiven(e.target.value)}
                  placeholder={`Cash given (min ₹${total})`} className="input text-sm" />
                <div className="flex gap-2">
                  {[total, Math.ceil(total/10)*10+10, Math.ceil(total/50)*50, Math.ceil(total/100)*100].filter((v,i,a)=>a.indexOf(v)===i).slice(0,4).map(v => (
                    <button key={v} onClick={() => setCashGiven(String(v))}
                      className="flex-1 py-1.5 bg-surface-3 hover:bg-surface-4 rounded-lg text-xs text-white/60 transition-colors">
                      ₹{v}
                    </button>
                  ))}
                </div>
                {cashGiven && Number(cashGiven) >= total && (
                  <div className="text-sm text-green-400 font-medium">Change: ₹{change}</div>
                )}
              </div>
            )}

            {payMode === 'split' && (
              <div className="text-sm text-white/50 bg-surface-3 rounded-xl p-3 space-y-1">
                <div className="flex justify-between"><span>Cash</span><span className="text-white">₹{splitCash}</span></div>
                <div className="flex justify-between"><span>Online</span><span className="text-white">₹{splitOnline}</span></div>
              </div>
            )}

            <button onClick={handlePlace} disabled={placing || items.length === 0}
              className="btn-primary w-full text-base py-3">
              {placing ? 'Placing...' : `Place Order · ₹${total}`}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
