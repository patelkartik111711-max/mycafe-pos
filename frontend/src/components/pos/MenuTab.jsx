import { useState } from 'react'
import { useMenu } from '../../hooks'
import { Plus, Edit2, Trash2, Eye, EyeOff, X, Check } from 'lucide-react'
import api from '../../lib/api'
import toast from 'react-hot-toast'

export default function MenuTab({ cafeId }) {
  const { items, loading, refetch, categories } = useMenu(cafeId)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({ name: '', price: '', category: '', emoji: '🍽️', photo: null })
  const [saving, setSaving] = useState(false)
  const [newCategory, setNewCategory] = useState('')

  const handleSave = async () => {
    if (!form.name || !form.price || !form.category) return toast.error('Fill all required fields')
    setSaving(true)
    try {
      if (editItem) {
        await api.put(`/cafes/${cafeId}/menu/${editItem._id}`, { ...form, price: Number(form.price) })
        toast.success('Item updated')
      } else {
        await api.post(`/cafes/${cafeId}/menu`, { ...form, price: Number(form.price) })
        toast.success('Item added')
      }
      refetch()
      resetForm()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleToggle = async (item) => {
    await api.put(`/cafes/${cafeId}/menu/${item._id}`, { isAvailable: !item.isAvailable })
    refetch()
  }

  const handleDelete = async (item) => {
    if (!confirm(`Delete "${item.name}"?`)) return
    await api.delete(`/cafes/${cafeId}/menu/${item._id}`)
    toast.success('Item deleted')
    refetch()
  }

  const resetForm = () => { setForm({ name: '', price: '', category: '', emoji: '🍽️', photo: null }); setShowAddForm(false); setEditItem(null) }

  const openEdit = (item) => {
    setEditItem(item)
    setForm({ name: item.name, price: String(item.price), category: item.category, emoji: item.emoji, photo: item.photo })
    setShowAddForm(true)
  }

  const handlePhoto = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 500000) return toast.error('Image too large (max 500KB)')
    const reader = new FileReader()
    reader.onload = (ev) => setForm(f => ({ ...f, photo: ev.target.result }))
    reader.readAsDataURL(file)
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-white/30 animate-pulse-soft">Loading menu...</div>

  const byCategory = categories.reduce((acc, cat) => {
    acc[cat] = items.filter(i => i.category === cat)
    return acc
  }, {})

  return (
    <div className="p-4 space-y-4 pb-24">
      {/* Add button */}
      <button onClick={() => setShowAddForm(true)} className="btn-primary flex items-center gap-2 w-full sm:w-auto">
        <Plus className="w-4 h-4" /> Add Menu Item
      </button>

      {/* Add/Edit form */}
      {showAddForm && (
        <div className="card p-4 space-y-3 animate-slide-down">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white">{editItem ? 'Edit Item' : 'New Item'}</h3>
            <button onClick={resetForm}><X className="w-5 h-5 text-white/40" /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Item name *" className="input col-span-2 sm:col-span-1" />
            <input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
              placeholder="Price (₹) *" className="input" />
            <input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
              placeholder="Category *" list="categories" className="input" />
            <datalist id="categories">{categories.map(c => <option key={c} value={c} />)}</datalist>
            <input value={form.emoji} onChange={e => setForm(f => ({ ...f, emoji: e.target.value }))}
              placeholder="Emoji" className="input" maxLength={4} />
            <div className="col-span-2">
              <label className="text-xs text-white/40 mb-1 block">Photo (optional, max 500KB)</label>
              <input type="file" accept="image/*" onChange={handlePhoto} className="input text-sm" />
              {form.photo && <img src={form.photo} className="w-20 h-20 object-cover rounded-xl mt-2" alt="" />}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-1.5">
              <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
            </button>
            <button onClick={resetForm} className="btn-ghost">Cancel</button>
          </div>
        </div>
      )}

      {/* Menu by category */}
      {Object.entries(byCategory).map(([cat, catItems]) => (
        <div key={cat}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-white/80 text-sm">{cat}
              <span className="text-white/30 ml-1.5 text-xs">({catItems.length})</span>
            </h3>
          </div>
          <div className="space-y-2">
            {catItems.map(item => (
              <div key={item._id} className={`card p-3 flex items-center gap-3 transition-opacity ${!item.isAvailable ? 'opacity-50' : ''}`}>
                <div className="w-12 h-12 rounded-xl bg-surface-3 flex items-center justify-center text-xl shrink-0 overflow-hidden">
                  {item.photo ? <img src={item.photo} className="w-full h-full object-cover" alt="" /> : item.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white text-sm">{item.name}</div>
                  <div className="text-brand-400 text-sm font-semibold">₹{item.price}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => handleToggle(item)} className="p-1.5 rounded-lg hover:bg-surface-3 transition-colors text-white/40 hover:text-white">
                    {item.isAvailable ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-surface-3 transition-colors text-white/40 hover:text-white">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(item)} className="p-1.5 rounded-lg hover:bg-red-500/20 transition-colors text-white/40 hover:text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
