import { useState, useEffect } from 'react'
import { useAuthStore } from '../../store/authStore'
import { useOrders } from '../../hooks'
import { ShoppingCart, ChefHat, Clock, UtensilsCrossed, Bike, LogOut, Crown } from 'lucide-react'
import OrderTab from './OrderTab'
import KitchenTab from './KitchenTab'
import HistoryTab from './HistoryTab'
import MenuTab from './MenuTab'
import DeliveryTab from './DeliveryTab'
import CartPanel from './CartPanel'
import { useCartStore } from '../../store/cartStore'
import { useWindowSize } from '../../hooks'

const TABS = [
  { id: 'order',    label: 'Order',    Icon: ShoppingCart },
  { id: 'kitchen',  label: 'Kitchen',  Icon: ChefHat },
  { id: 'history',  label: 'History',  Icon: Clock },
  { id: 'menu',     label: 'Menu',     Icon: UtensilsCrossed },
  { id: 'delivery', label: 'Delivery', Icon: Bike },
]

export default function POSLayout({ cafeId, cafeName, isOwnerView = false }) {
  const [activeTab, setActiveTab] = useState('order')
  const { user, logout, setActiveCafe } = useAuthStore()
  const { activeOrders } = useOrders(cafeId)
  const { itemCount, isOpen, toggleCart, closeCart } = useCartStore()
  const { isMobile } = useWindowSize()
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const kitchenBadge = activeOrders.filter(o => o.status === 'preparing' || o.status === 'ready').length
  const deliveryBadge = activeOrders.filter(o => (o.source === 'zomato' || o.source === 'swiggy') && o.status === 'preparing').length

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    if (tab !== 'order') closeCart()
  }

  return (
    <div className="flex flex-col h-screen bg-surface-0 overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 md:px-6 py-3 bg-surface-1 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-xl">☕</span>
          <div>
            <div className="font-display font-bold text-white leading-none">{cafeName}</div>
            {isOwnerView && <div className="text-xs text-brand-400 flex items-center gap-1"><Crown className="w-3 h-3" /> Owner View</div>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {!isMobile && (
            <div className="font-mono text-white/40 text-sm">
              {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
          )}
          {isOwnerView ? (
            <button onClick={() => setActiveCafe(null)}
              className="btn-ghost text-sm flex items-center gap-1.5">
              <Crown className="w-4 h-4" /> Dashboard
            </button>
          ) : (
            <button onClick={logout} className="btn-ghost text-sm flex items-center gap-1.5">
              <LogOut className="w-4 h-4" />
              {!isMobile && 'Logout'}
            </button>
          )}
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden relative">
        <main className="flex-1 overflow-y-auto">
          {activeTab === 'order' && <OrderTab cafeId={cafeId} />}
          {activeTab === 'kitchen' && <KitchenTab cafeId={cafeId} activeOrders={activeOrders} />}
          {activeTab === 'history' && <HistoryTab cafeId={cafeId} isOwner={user?.role === 'owner'} />}
          {activeTab === 'menu' && <MenuTab cafeId={cafeId} />}
          {activeTab === 'delivery' && <DeliveryTab cafeId={cafeId} />}
        </main>

        {/* Desktop cart panel */}
        {activeTab === 'order' && !isMobile && (
          <aside className="w-[340px] lg:w-[380px] border-l border-white/[0.06] bg-surface-1 overflow-y-auto">
            <CartPanel cafeId={cafeId} cafeName={cafeName} onOrderPlaced={() => handleTabChange('kitchen')} />
          </aside>
        )}

        {/* Mobile cart overlay */}
        {isMobile && isOpen && activeTab === 'order' && (
          <div className="absolute inset-0 z-50 bg-surface-0 animate-slide-up overflow-y-auto">
            <CartPanel cafeId={cafeId} cafeName={cafeName} onOrderPlaced={() => { handleTabChange('kitchen'); closeCart() }} onClose={closeCart} isMobile />
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <nav className="flex bg-surface-1 border-t border-white/[0.06] shrink-0">
        {TABS.map(({ id, label, Icon }) => {
          const badge = id === 'kitchen' ? kitchenBadge : id === 'delivery' ? deliveryBadge : 0
          const isActive = activeTab === id
          return (
            <button key={id} onClick={() => handleTabChange(id)}
              className={`flex-1 flex flex-col items-center justify-center py-2.5 gap-1 relative transition-colors duration-200
                ${isActive ? 'text-brand-400' : 'text-white/40 hover:text-white/70'}`}>
              <div className="relative">
                <Icon className="w-5 h-5" />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-brand-500 rounded-full text-white text-[9px] font-bold flex items-center justify-center animate-badge-bounce">
                    {badge}
                  </span>
                )}
                {/* Cart badge */}
                {id === 'order' && isMobile && itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-brand-500 rounded-full text-white text-[9px] font-bold flex items-center justify-center">
                    {itemCount}
                  </span>
                )}
              </div>
              {(isActive || !isMobile) && (
                <span className="text-[10px] font-medium">{label}</span>
              )}
              {isActive && <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-brand-400 rounded-full" />}
            </button>
          )
        })}
      </nav>

      {/* Mobile FAB cart button on order tab */}
      {isMobile && activeTab === 'order' && !isOpen && itemCount > 0 && (
        <button onClick={toggleCart}
          className="fixed bottom-20 right-4 w-14 h-14 bg-brand-500 hover:bg-brand-400 rounded-2xl shadow-2xl flex items-center justify-center z-40 active:scale-95 transition-all">
          <ShoppingCart className="w-6 h-6 text-white" />
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-white rounded-full text-brand-600 text-[10px] font-bold flex items-center justify-center">
            {itemCount}
          </span>
        </button>
      )}
    </div>
  )
}
