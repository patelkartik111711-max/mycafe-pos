import { create } from 'zustand'

export const useCartStore = create((set, get) => ({
  items: [],
  isOpen: false,

  addItem: (menuItem) => {
    const items = get().items
    const existing = items.find(i => i._id === menuItem._id)
    if (existing) {
      set({ items: items.map(i => i._id === menuItem._id ? { ...i, qty: i.qty + 1 } : i) })
    } else {
      set({ items: [...items, { ...menuItem, qty: 1 }] })
    }
  },

  removeItem: (id) => set({ items: get().items.filter(i => i._id !== id) }),

  updateQty: (id, qty) => {
    if (qty <= 0) return get().removeItem(id)
    set({ items: get().items.map(i => i._id === id ? { ...i, qty } : i) })
  },

  clearCart: () => set({ items: [], isOpen: false }),

  toggleCart: () => set({ isOpen: !get().isOpen }),
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),

  get subtotal() {
    return get().items.reduce((s, i) => s + i.price * i.qty, 0)
  },
  get gstAmount() {
    return Math.round(get().items.reduce((s, i) => s + i.price * i.qty, 0) * 0.05)
  },
  get total() {
    const sub = get().items.reduce((s, i) => s + i.price * i.qty, 0)
    return sub + Math.round(sub * 0.05)
  },
  get itemCount() {
    return get().items.reduce((s, i) => s + i.qty, 0)
  }
}))
