import { useState, useEffect } from 'react'
import { useAuthStore } from '../../store/authStore'
import api from '../../lib/api'
import toast from 'react-hot-toast'
import { Delete } from 'lucide-react'

export default function LoginScreen() {
  const [accounts, setAccounts] = useState([])
  const [selected, setSelected] = useState(null)
  const [pin, setPin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const login = useAuthStore(s => s.login)

  useEffect(() => {
    api.get('/auth/accounts').then(r => setAccounts(r.data.data)).catch(() => {})
  }, [])

  const handleKey = (k) => {
    setError('')
    if (k === 'del') return setPin(p => p.slice(0, -1))
    if (pin.length >= 4) return
    const next = pin + k
    setPin(next)
    if (next.length === 4) handleLogin(next)
  }

  const handleLogin = async (finalPin) => {
    setLoading(true)
    try {
      await login(selected._id, finalPin)
    } catch (err) {
      setError(err.response?.data?.message || 'Wrong PIN')
      setPin('')
    } finally {
      setLoading(false)
    }
  }

  const keys = ['1','2','3','4','5','6','7','8','9','','0','del']

  return (
    <div className="min-h-screen bg-surface-0 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="text-5xl mb-3">☕</div>
          <h1 className="font-display text-3xl font-bold text-white">MyCafe POS</h1>
          <p className="text-white/40 text-sm mt-1">Point of Sale System</p>
        </div>

        {!selected ? (
          /* Account Selection */
          <div className="space-y-3">
            <p className="text-white/50 text-sm text-center mb-6">Select your account to continue</p>
            {accounts.map(acc => (
              <button key={acc._id} onClick={() => setSelected(acc)}
                className="w-full card p-4 flex items-center gap-4 glass-hover transition-all duration-200 active:scale-[0.98] text-left">
                <div className="w-12 h-12 rounded-xl bg-surface-3 flex items-center justify-center text-2xl">
                  {acc.emoji || (acc.role === 'owner' ? '👑' : '🏪')}
                </div>
                <div>
                  <div className="font-semibold text-white">{acc.name}</div>
                  <div className="text-xs text-white/40 capitalize">{acc.role === 'owner' ? '👑 Owner' : `🏪 ${acc.cafeId?.name || 'Staff'}`}</div>
                </div>
                <div className="ml-auto text-white/20">›</div>
              </button>
            ))}
          </div>
        ) : (
          /* PIN Entry */
          <div className="animate-scale-in">
            <button onClick={() => { setSelected(null); setPin(''); setError('') }}
              className="flex items-center gap-2 text-white/40 hover:text-white/70 text-sm mb-8 transition-colors">
              ← Back
            </button>

            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-surface-3 flex items-center justify-center text-3xl mx-auto mb-3">
                {selected.emoji || '☕'}
              </div>
              <div className="font-semibold text-white text-lg">{selected.name}</div>
              <div className="text-white/40 text-sm capitalize">{selected.role}</div>
            </div>

            {/* PIN dots */}
            <div className="flex justify-center gap-4 mb-8">
              {[0,1,2,3].map(i => (
                <div key={i} className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                  pin.length > i ? 'bg-brand-500 border-brand-500 scale-110' : 'bg-transparent border-white/30'
                }`} />
              ))}
            </div>

            {error && (
              <div className="text-red-400 text-sm text-center mb-4 animate-slide-down">{error}</div>
            )}

            {/* Numpad */}
            <div className="grid grid-cols-3 gap-3 max-w-[280px] mx-auto">
              {keys.map((k, i) => (
                k === '' ? <div key={i} /> :
                <button key={i} onClick={() => handleKey(k)} disabled={loading}
                  className={`h-16 rounded-2xl font-semibold text-xl transition-all duration-150 active:scale-90 disabled:opacity-50
                    ${k === 'del' ? 'bg-surface-3 text-white/50 hover:bg-surface-4' : 'bg-surface-3 text-white hover:bg-surface-4 hover:border-brand-500/30 border border-white/[0.06]'}`}>
                  {k === 'del' ? <Delete className="w-5 h-5 mx-auto" /> : k}
                </button>
              ))}
            </div>

            {loading && (
              <div className="text-center mt-6 text-white/40 text-sm animate-pulse-soft">Verifying...</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
