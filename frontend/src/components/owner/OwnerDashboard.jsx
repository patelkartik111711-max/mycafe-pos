import { useState, useEffect, useCallback } from 'react'
import { useAuthStore } from '../../store/authStore'
import api from '../../lib/api'
import toast from 'react-hot-toast'
import {
  LayoutDashboard, Store, History, LogOut, Crown,
  Plus, Trash2, Edit2, ExternalLink, Download, Upload,
  Key, TrendingUp, ShoppingBag, Users, X, Check, Eye, EyeOff
} from 'lucide-react'
import HistoryTab from '../pos/HistoryTab'

const OWNER_TABS = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'cafes', label: 'My Cafés', Icon: Store },
  { id: 'history', label: 'All History', Icon: History },
]

export default function OwnerDashboard() {
  const { user, logout, setActiveCafe } = useAuthStore()
  const [activeTab, setActiveTab] = useState('overview')
  const [overview, setOverview] = useState(null)
  const [cafes, setCafes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddCafe, setShowAddCafe] = useState(false)
  const [showPinModal, setShowPinModal] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [overviewRes, cafesRes] = await Promise.all([
        api.get('/cafes/overview'),
        api.get('/cafes'),
      ])
      setOverview(overviewRes.data.data)
      setCafes(cafesRes.data.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  return (
    <div className="flex flex-col h-screen bg-surface-0 overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 md:px-6 py-3.5 bg-surface-1 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-500/20 flex items-center justify-center">
            <Crown className="w-5 h-5 text-brand-400" />
          </div>
          <div>
            <div className="font-display font-bold text-white leading-none">MyCafe POS</div>
            <div className="text-xs text-brand-400">Owner Dashboard</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowPinModal(true)} className="btn-ghost text-sm flex items-center gap-1.5 hidden sm:flex">
            <Key className="w-4 h-4" /> PIN
          </button>
          <BackupButtons onRefresh={fetchData} />
          <button onClick={logout} className="btn-ghost text-sm flex items-center gap-1.5">
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Tab bar */}
      <div className="flex bg-surface-1 border-b border-white/[0.06] px-4 shrink-0">
        {OWNER_TABS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium transition-colors border-b-2 -mb-px
              ${activeTab === id ? 'text-brand-400 border-brand-400' : 'text-white/40 border-transparent hover:text-white/70'}`}>
            <Icon className="w-4 h-4" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'overview' && (
          <OverviewTab overview={overview} cafes={cafes} loading={loading} onOpenCafe={setActiveCafe} />
        )}
        {activeTab === 'cafes' && (
          <CafesTab cafes={cafes} onRefresh={fetchData} onOpenCafe={setActiveCafe} />
        )}
        {activeTab === 'history' && (
          <HistoryTab cafeId={null} isOwner crossCafe availableCafes={cafes} />
        )}
      </div>

      {showPinModal && <PinModal cafes={cafes} onClose={() => setShowPinModal(false)} />}
    </div>
  )
}

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab({ overview, cafes, loading, onOpenCafe }) {
  if (loading) return <div className="flex items-center justify-center h-64 text-white/30 animate-pulse-soft">Loading...</div>
  if (!overview) return null

  const statCards = [
    { label: 'Total Cafés', value: overview.totalCafes, icon: '🏪' },
    { label: 'Total Revenue', value: `₹${Number(overview.totalRevenue).toLocaleString('en-IN')}`, icon: '💰' },
    { label: 'Orders Served', value: overview.totalOrders, icon: '📋' },
    { label: 'Avg Order', value: `₹${overview.avgOrderValue}`, icon: '📊' },
    { label: 'Active Now', value: overview.activeOrders, icon: '🔥' },
  ]

  return (
    <div className="p-4 space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {statCards.map(s => (
          <div key={s.label} className="card p-4 animate-fade-in">
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="text-xl font-bold text-white">{s.value}</div>
            <div className="text-xs text-white/40 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Revenue breakdown */}
      <div className="card p-4">
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-brand-400" /> Revenue by Payment Mode
        </h3>
        <div className="space-y-3">
          {['cash', 'online', 'split'].map(mode => {
            const val = overview.breakdown?.[mode] || 0
            const pct = overview.totalRevenue ? Math.round(val / overview.totalRevenue * 100) : 0
            return (
              <div key={mode}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-white/60 capitalize">{mode}</span>
                  <span className="text-white font-medium">₹{val.toFixed(0)} <span className="text-white/30">({pct}%)</span></span>
                </div>
                <div className="h-2 bg-surface-3 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-full transition-all duration-1000"
                    style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Per-cafe cards */}
      <div>
        <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
          <Store className="w-4 h-4 text-brand-400" /> Café Performance
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cafes.map(cafe => (
            <div key={cafe._id} className="card p-4 space-y-3 hover:border-brand-500/20 transition-colors">
              <div className="flex items-center gap-3">
                <div className="text-2xl">{cafe.emoji}</div>
                <div>
                  <div className="font-semibold text-white">{cafe.name}</div>
                  <div className="text-xs text-white/30">{cafe.stats?.activeOrders || 0} active orders</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="bg-surface-3 rounded-xl p-3">
                  <div className="text-white font-semibold">₹{(cafe.stats?.revenue || 0).toLocaleString('en-IN')}</div>
                  <div className="text-white/30 text-xs">Revenue</div>
                </div>
                <div className="bg-surface-3 rounded-xl p-3">
                  <div className="text-white font-semibold">{cafe.stats?.ordersServed || 0}</div>
                  <div className="text-white/30 text-xs">Orders</div>
                </div>
              </div>
              <button onClick={() => onOpenCafe(cafe._id)}
                className="w-full btn-primary py-2 text-sm flex items-center justify-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5" /> Open POS
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Cafes Tab ─────────────────────────────────────────────────────────────────
function CafesTab({ cafes, onRefresh, onOpenCafe }) {
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', pin: '', emoji: '🏪' })
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState(null)
  const [editName, setEditName] = useState('')

  const handleAdd = async () => {
    if (!form.name || !form.pin) return toast.error('Name and PIN required')
    if (!/^\d{4}$/.test(form.pin)) return toast.error('PIN must be 4 digits')
    setSaving(true)
    try {
      await api.post('/cafes', form)
      toast.success('Café added!')
      setForm({ name: '', pin: '', emoji: '🏪' })
      setShowAdd(false)
      onRefresh()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleRename = async (cafe) => {
    if (!editName.trim()) return
    await api.put(`/cafes/${cafe._id}`, { name: editName, emoji: cafe.emoji })
    toast.success('Renamed')
    setEditId(null)
    onRefresh()
  }

  const handleDelete = async (cafe) => {
    if (!confirm(`Delete "${cafe.name}" and ALL its orders? This cannot be undone.`)) return
    await api.delete(`/cafes/${cafe._id}`)
    toast.success('Café removed')
    onRefresh()
  }

  return (
    <div className="p-4 space-y-4 pb-24">
      <button onClick={() => setShowAdd(!showAdd)} className="btn-primary flex items-center gap-2">
        <Plus className="w-4 h-4" /> Add New Café
      </button>

      {showAdd && (
        <div className="card p-4 space-y-3 animate-slide-down">
          <h3 className="font-semibold text-white">New Café</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Café name *" className="input sm:col-span-1" />
            <input value={form.pin} onChange={e => setForm(f => ({ ...f, pin: e.target.value }))}
              placeholder="4-digit PIN *" className="input" maxLength={4} type="password" />
            <input value={form.emoji} onChange={e => setForm(f => ({ ...f, emoji: e.target.value }))}
              placeholder="Emoji" className="input" maxLength={4} />
          </div>
          <div className="flex gap-2">
            <button onClick={handleAdd} disabled={saving} className="btn-primary flex items-center gap-1.5">
              <Check className="w-4 h-4" /> {saving ? 'Adding...' : 'Add Café'}
            </button>
            <button onClick={() => setShowAdd(false)} className="btn-ghost">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {cafes.map(cafe => (
          <div key={cafe._id} className="card p-4 flex items-center gap-4">
            <div className="text-2xl shrink-0">{cafe.emoji}</div>
            <div className="flex-1 min-w-0">
              {editId === cafe._id ? (
                <div className="flex gap-2">
                  <input value={editName} onChange={e => setEditName(e.target.value)}
                    className="input text-sm py-1.5 h-8 flex-1" autoFocus onKeyDown={e => e.key === 'Enter' && handleRename(cafe)} />
                  <button onClick={() => handleRename(cafe)} className="p-1.5 rounded-lg bg-brand-500/20 text-brand-400 hover:bg-brand-500/30"><Check className="w-4 h-4" /></button>
                  <button onClick={() => setEditId(null)} className="p-1.5 rounded-lg bg-surface-3 text-white/40"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <>
                  <div className="font-semibold text-white">{cafe.name}</div>
                  <div className="text-xs text-white/30 flex gap-3 mt-0.5">
                    <span>₹{(cafe.stats?.revenue || 0).toLocaleString('en-IN')}</span>
                    <span>{cafe.stats?.ordersServed || 0} orders</span>
                    {cafe.stats?.activeOrders > 0 && <span className="text-amber-400">{cafe.stats.activeOrders} active</span>}
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => onOpenCafe(cafe._id)} className="btn-ghost text-xs py-1.5 px-3 flex items-center gap-1">
                <ExternalLink className="w-3.5 h-3.5" /> Open
              </button>
              <button onClick={() => { setEditId(cafe._id); setEditName(cafe.name) }}
                className="p-2 rounded-xl hover:bg-surface-3 text-white/30 hover:text-white transition-colors">
                <Edit2 className="w-4 h-4" />
              </button>
              <button onClick={() => handleDelete(cafe)}
                className="p-2 rounded-xl hover:bg-red-500/20 text-white/30 hover:text-red-400 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Backup Buttons ─────────────────────────────────────────────────────────────
function BackupButtons({ onRefresh }) {
  const handleBackup = async () => {
    try {
      const res = await api.get('/backup', { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url; a.download = `mycafepos-backup-${Date.now()}.json`; a.click()
      URL.revokeObjectURL(url)
      toast.success('Backup downloaded')
    } catch (e) { toast.error('Backup failed') }
  }

  const handleRestore = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      await api.post('/backup/restore', data)
      toast.success('Restore complete!')
      onRefresh()
    } catch (e) { toast.error('Restore failed — invalid backup file') }
    e.target.value = ''
  }

  return (
    <div className="flex items-center gap-1">
      <button onClick={handleBackup} title="Backup" className="btn-ghost p-2"><Download className="w-4 h-4" /></button>
      <label title="Restore" className="btn-ghost p-2 cursor-pointer">
        <Upload className="w-4 h-4" />
        <input type="file" accept=".json" className="hidden" onChange={handleRestore} />
      </label>
    </div>
  )
}

// ── PIN Modal ─────────────────────────────────────────────────────────────────
function PinModal({ cafes, onClose }) {
  const [step, setStep] = useState('verify') // verify | change
  const [currentPin, setCurrentPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [targetUserId, setTargetUserId] = useState('')
  const [users, setUsers] = useState([])
  const [saving, setSaving] = useState(false)
  const [showCurrent, setShowCurrent] = useState(false)

  useEffect(() => {
    api.get('/auth/accounts').then(r => setUsers(r.data.data)).catch(() => {})
  }, [])

  const handleChange = async () => {
    if (!currentPin || !newPin || !confirmPin) return toast.error('All fields required')
    if (newPin !== confirmPin) return toast.error('New PINs do not match')
    if (!/^\d{4}$/.test(newPin)) return toast.error('PIN must be 4 digits')
    setSaving(true)
    try {
      await api.put('/auth/change-pin', { currentPin, newPin, targetUserId: targetUserId || undefined })
      toast.success('PIN changed successfully!')
      onClose()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card w-full max-w-md p-6 space-y-4 animate-scale-in">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-white flex items-center gap-2"><Key className="w-4 h-4 text-brand-400" /> Change PIN</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-white/40" /></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-white/40 mb-1 block">Change PIN for</label>
            <select value={targetUserId} onChange={e => setTargetUserId(e.target.value)} className="input text-sm">
              <option value="">My PIN (Owner)</option>
              {users.filter(u => u.role === 'staff').map(u => (
                <option key={u._id} value={u._id}>{u.emoji} {u.name}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <label className="text-xs text-white/40 mb-1 block">Your Current PIN (verification)</label>
            <input type={showCurrent ? 'text' : 'password'} value={currentPin} onChange={e => setCurrentPin(e.target.value)}
              placeholder="Current PIN" className="input pr-10" maxLength={4} />
            <button onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-8 text-white/30 hover:text-white">
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div>
            <label className="text-xs text-white/40 mb-1 block">New PIN</label>
            <input type="password" value={newPin} onChange={e => setNewPin(e.target.value)}
              placeholder="New 4-digit PIN" className="input" maxLength={4} />
          </div>
          <div>
            <label className="text-xs text-white/40 mb-1 block">Confirm New PIN</label>
            <input type="password" value={confirmPin} onChange={e => setConfirmPin(e.target.value)}
              placeholder="Confirm new PIN" className="input" maxLength={4} onKeyDown={e => e.key === 'Enter' && handleChange()} />
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={handleChange} disabled={saving} className="btn-primary flex-1">
            {saving ? 'Changing...' : 'Change PIN'}
          </button>
          <button onClick={onClose} className="btn-ghost">Cancel</button>
        </div>
      </div>
    </div>
  )
}
