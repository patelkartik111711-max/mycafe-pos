import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { Download, Printer, TrendingUp } from 'lucide-react'
import api from '../../lib/api'
import { downloadPDFReport, printReceipt } from '../../lib/print'

const PERIODS = ['daily', 'monthly', 'yearly']
const PAY_FILTERS = ['all', 'cash', 'online', 'split']

export default function HistoryTab({ cafeId, isOwner, crossCafe = false, availableCafes = [] }) {
  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('daily')
  const [payFilter, setPayFilter] = useState('all')
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()))
  const [cafeFilter, setCafeFilter] = useState('all')

  const fetchData = useCallback(async () => {
    if (!cafeId && !crossCafe) return
    setLoading(true)
    try {
      const params = new URLSearchParams({ period, paymentMode: payFilter })
      if (period === 'daily') params.set('date', selectedDate)
      if (period === 'monthly') { params.set('month', selectedMonth.split('-')[1]); params.set('year', selectedMonth.split('-')[0]) }
      if (period === 'yearly') params.set('year', selectedYear)
      if (crossCafe && cafeFilter !== 'all') params.set('cafeId', cafeFilter)

      const endpoint = crossCafe
        ? `/orders/all?${params}`
        : `/cafes/${cafeId}/orders?status=served&${params}`

      const [ordersRes, statsRes] = await Promise.all([
        api.get(endpoint),
        crossCafe ? null : api.get(`/cafes/${cafeId}/orders/stats?${params}`),
      ])

      setOrders(ordersRes.data.data)
      if (statsRes) setStats(statsRes.data.data)
      else {
        const ord = ordersRes.data.data
        const rev = ord.reduce((s, o) => s + o.total, 0)
        const bd = { cash: 0, online: 0, split: 0 }
        ord.forEach(o => { bd[o.paymentMode] = (bd[o.paymentMode] || 0) + o.total })
        setStats({ ordersServed: ord.length, revenue: rev, avgOrder: ord.length ? (rev / ord.length).toFixed(2) : 0, breakdown: bd })
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [cafeId, period, payFilter, selectedDate, selectedMonth, selectedYear, crossCafe, cafeFilter])

  useEffect(() => { fetchData() }, [fetchData])

  const years = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - i))

  return (
    <div className="p-4 space-y-4">
      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-all
                ${period === p ? 'bg-brand-500 text-white' : 'bg-surface-3 text-white/50 hover:bg-surface-4'}`}>
              {p}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {period === 'daily' && (
            <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
              className="input w-auto text-sm" max={format(new Date(), 'yyyy-MM-dd')} />
          )}
          {period === 'monthly' && (
            <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}
              className="input w-auto text-sm" />
          )}
          {period === 'yearly' && (
            <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className="input w-auto text-sm">
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          )}

          {crossCafe && availableCafes.length > 0 && (
            <select value={cafeFilter} onChange={e => setCafeFilter(e.target.value)} className="input w-auto text-sm">
              <option value="all">All Cafés</option>
              {availableCafes.map(c => <option key={c._id} value={c._id}>{c.emoji} {c.name}</option>)}
            </select>
          )}
        </div>

        <div className="flex gap-2">
          {PAY_FILTERS.map(f => (
            <button key={f} onClick={() => setPayFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all
                ${payFilter === f ? 'bg-brand-500/20 text-brand-300 border border-brand-500/30' : 'bg-surface-3 text-white/40'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Orders', value: stats.ordersServed, icon: '📋' },
            { label: 'Revenue', value: `₹${Number(stats.revenue).toFixed(0)}`, icon: '💰' },
            { label: 'Avg Order', value: `₹${stats.avgOrder}`, icon: '📊' },
            { label: 'Cash %', value: stats.revenue ? `${Math.round((stats.breakdown?.cash || 0) / stats.revenue * 100)}%` : '0%', icon: '💵' },
          ].map(s => (
            <div key={s.label} className="card p-4">
              <div className="text-2xl mb-1">{s.icon}</div>
              <div className="text-xl font-bold text-white">{s.value}</div>
              <div className="text-xs text-white/40">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Payment breakdown */}
      {stats?.breakdown && (
        <div className="card p-4 space-y-2">
          {['cash', 'online', 'split'].map(mode => {
            const val = stats.breakdown[mode] || 0
            const pct = stats.revenue ? Math.round(val / stats.revenue * 100) : 0
            return (
              <div key={mode}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-white/60 capitalize">{mode}</span>
                  <span className="text-white font-medium">₹{val.toFixed(0)} ({pct}%)</span>
                </div>
                <div className="h-1.5 bg-surface-3 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Header + export */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-white/40">{orders.length} orders</div>
        {isOwner && (
          <button onClick={() => downloadPDFReport({ orders, stats, period })}
            className="btn-ghost text-sm flex items-center gap-1.5">
            <Download className="w-4 h-4" /> Export PDF
          </button>
        )}
      </div>

      {/* Orders table */}
      {loading ? (
        <div className="text-center text-white/30 py-12 animate-pulse-soft">Loading...</div>
      ) : orders.length === 0 ? (
        <div className="text-center text-white/30 py-12">No orders found</div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {['Order ID', 'Time', 'Items', 'Payment', 'Total', ''].map(h => (
                    <th key={h} className="text-left text-white/40 font-medium px-4 py-3 text-xs uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-brand-400">{order.orderId}</td>
                    <td className="px-4 py-3 text-white/50 text-xs">{format(new Date(order.createdAt), 'HH:mm')}</td>
                    <td className="px-4 py-3 text-white/70 max-w-[180px] truncate">
                      {order.items.map(i => `${i.name} ×${i.quantity}`).join(', ')}
                    </td>
                    <td className="px-4 py-3">
                      <span className="capitalize text-xs px-2 py-1 rounded-full bg-surface-3 text-white/50">
                        {order.paymentMode}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">₹{order.total}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => printReceipt({ order })} className="text-white/30 hover:text-white transition-colors">
                        <Printer className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
