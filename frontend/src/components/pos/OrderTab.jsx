import { useState } from 'react'
import { useMenu } from '../../hooks'
import { useCartStore } from '../../store/cartStore'
import { Search } from 'lucide-react'

export default function OrderTab({ cafeId }) {
  const { items, loading, categories } = useMenu(cafeId)
  const { addItem, items: cartItems } = useCartStore()
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')

  const filtered = items.filter(item => {
    const inCategory = activeCategory === 'All' || item.category === activeCategory
    const inSearch = !search || item.name.toLowerCase().includes(search.toLowerCase())
    return inCategory && inSearch && item.isAvailable
  })

  const getQtyInCart = (id) => cartItems.find(i => i._id === id)?.qty || 0

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-white/30 animate-pulse-soft">Loading menu...</div>
    </div>
  )

  return (
    <div className="p-4 pb-24">
      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search menu..." className="input pl-9" />
      </div>

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-none">
        {['All', ...categories].map(cat => (
          <button key={cat} onClick={() => setActiveCategory(cat)}
            className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200
              ${activeCategory === cat ? 'bg-brand-500 text-white' : 'bg-surface-3 text-white/60 hover:bg-surface-4'}`}>
            {cat}
          </button>
        ))}
      </div>

      {/* Menu grid */}
      {filtered.length === 0 ? (
        <div className="text-center text-white/30 py-12">No items found</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map(item => {
            const qty = getQtyInCart(item._id)
            return (
              <button key={item._id} onClick={() => addItem(item)}
                className={`card p-3 text-left transition-all duration-200 active:scale-95 hover:border-brand-500/30 relative
                  ${qty > 0 ? 'border-brand-500/40 bg-brand-500/10' : ''}`}>
                {item.photo ? (
                  <img src={item.photo} alt={item.name} className="w-full h-24 object-cover rounded-xl mb-2" />
                ) : (
                  <div className="w-full h-24 bg-surface-3 rounded-xl mb-2 flex items-center justify-center text-3xl">
                    {item.emoji}
                  </div>
                )}
                <div className="font-medium text-white text-sm leading-tight">{item.name}</div>
                <div className="text-brand-400 font-semibold text-sm mt-0.5">₹{item.price}</div>
                {qty > 0 && (
                  <div className="absolute top-2 right-2 w-5 h-5 bg-brand-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center">
                    {qty}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
