'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  CreditCard,
  TrendingUp,
  History,
  Plus,
  Loader2,
  AlertCircle,
  Settings,
  Shield,
  X,
  AlertTriangle,
  Info,
} from 'lucide-react'
import { apiClient } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'
import { loadStripe } from '@stripe/stripe-js'
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js'

// Conversion Constant: $1.00 = 100 Credits
const DOLLAR_TO_CREDIT = 100

// Initialize Stripe outside component to avoid recreation
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
)

function CheckoutForm({
  clientSecret,
  onSuccess,
  onCancel,
  amountDetails,
}: {
  clientSecret: string
  onSuccess: (paymentIntent?: any) => void
  onCancel: () => void
  amountDetails?: { subtotal: number; fee: number; total: number }
}) {
  const stripe = useStripe()
  const elements = useElements()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setLoading(true)
    setError(null)

    const { error: submitError } = await elements.submit()
    if (submitError) {
      setError(submitError.message || 'Payment failed')
      setLoading(false)
      return
    }

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      clientSecret,
      confirmParams: {
        return_url: window.location.href,
      },
      redirect: 'if_required',
    })

    if (confirmError) {
      setError(confirmError.message || 'Payment failed')
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      showToast('Payment successful!', 'success')
      onSuccess(paymentIntent)
    } else {
      setError('Payment processing...')
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {amountDetails && (
        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl space-y-2 mt-4 text-sm">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal</span>
            <span className="font-medium">
              ${amountDetails.subtotal.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Processing Fee (Stripe)</span>
            <span className="font-medium">${amountDetails.fee.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-900 dark:text-white font-black pt-2 border-t border-slate-200 dark:border-slate-700">
            <span>Total to Pay</span>
            <span>${amountDetails.total.toFixed(2)}</span>
          </div>
        </div>
      )}
      {error && <div className="text-red-500 text-sm font-medium">{error}</div>}
      <div className="flex gap-3 mt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition"
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || !stripe}
          className="flex-1 px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition flex justify-center items-center gap-2"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            'Confirm Order'
          )}
        </button>
      </div>
    </form>
  )
}

export default function CreditsPage() {
  const [rawBalance, setRawBalance] = useState<number>(0)
  const [tier, setTier] = useState<string>('tier1')
  const [transactions, setTransactions] = useState<any[]>([])
  const [totalPaid, setTotalPaid] = useState<number>(0)
  const [usageData, setUsageData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  // Derived Values
  const balanceCredits = useMemo(
    () => Math.max(0, rawBalance * DOLLAR_TO_CREDIT),
    [rawBalance]
  )
  const isAccountPaused = rawBalance <= 0
  const isLowBalance = rawBalance > 0 && rawBalance < 5 // < 500 Credits

  // Payment State
  const [showTopUpModal, setShowTopUpModal] = useState(false)
  const [topUpCredits, setTopUpCredits] = useState('5000')
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [initializingPayment, setInitializingPayment] = useState(false)
  const [amountDetails, setAmountDetails] = useState<{
    subtotal: number
    fee: number
    total: number
  } | null>(null)

  // Auto-Recharge State
  const [showAutoRechargeModal, setShowAutoRechargeModal] = useState(false)
  const [autoRechargeEnabled, setAutoRechargeEnabled] = useState(false)
  const [autoRechargeThreshold, setAutoRechargeThreshold] = useState('1000')
  const [autoRechargeAmount, setAutoRechargeAmount] = useState('5000')

  const { showToast } = useToast()

  const businessInfo =
    typeof window !== 'undefined' ? localStorage.getItem('business_info') : null
  const businessId = businessInfo
    ? JSON.parse(businessInfo).id || JSON.parse(businessInfo).business_id
    : null

  useEffect(() => {
    if (businessId) fetchData()
  }, [businessId])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [balRes, transRes, usageRes, bizRes] = await Promise.all([
        apiClient.get(`/billing/balance?business_id=${businessId}`),
        apiClient.get(`/billing/transactions?business_id=${businessId}`),
        apiClient.get(`/billing/usage?business_id=${businessId}`),
        apiClient.get(`/businesses/${businessId}`),
      ])
      setTotalPaid(balRes.data.total_paid || 0)

      const realBalance =
        (balRes.data.total_paid || 0) -
        (usageRes.data.summary?.total_estimated_cost || 0)
      setRawBalance(realBalance)

      setTier(
        balRes.data.tier ||
          usageRes.data.summary?.components?.subscription?.tier ||
          'tier1'
      )
      setTransactions(transRes.data.transactions)
      setUsageData(usageRes.data)

      const biz = bizRes.data
      if (biz.auto_recharge_enabled) {
        setAutoRechargeEnabled(true)
        setAutoRechargeThreshold(
          (biz.auto_recharge_threshold * DOLLAR_TO_CREDIT).toString()
        )
        setAutoRechargeAmount(
          (biz.auto_recharge_amount * DOLLAR_TO_CREDIT).toString()
        )
      }
    } catch (err: any) {
      console.error('Failed to load credits:', err)
      showToast('Failed to load credit info', 'error')
    } finally {
      setLoading(false)
    }
  }

  const initPayment = async () => {
    const amountDollars = parseFloat(topUpCredits) / DOLLAR_TO_CREDIT
    if (!topUpCredits || amountDollars < 5) {
      showToast('Minimum purchase is 500 credits', 'error')
      return
    }

    const fee = amountDollars * 0.029 + 0.3
    const totalAmount = amountDollars + fee
    setAmountDetails({ subtotal: amountDollars, fee, total: totalAmount })

    setInitializingPayment(true)
    try {
      const { data } = await apiClient.post('/billing/create-payment-intent', {
        amount: totalAmount,
        baseAmount: amountDollars,
      })
      setClientSecret(data.clientSecret)
    } catch (err) {
      console.error('Payment init failed', err)
      showToast('Failed to initialize payment', 'error')
    } finally {
      setInitializingPayment(false)
    }
  }

  const handlePaymentSuccess = async (paymentIntent: any) => {
    try {
      // Manual confirmation as fallback - works even if webhook is not configured
      // The backend endpoint is idempotent, so calling it won't cause double-crediting
      if (paymentIntent && paymentIntent.id) {
        console.log('Payment succeeded:', paymentIntent.id)

        // Call manual confirmation endpoint (idempotent - safe even if webhook already processed)
        try {
          await apiClient.post('/billing/confirm-payment', {
            paymentIntentId: paymentIntent.id,
          })
          console.log('Manual confirmation successful')
        } catch (confirmErr: any) {
          console.warn(
            'Manual confirmation failed (webhook may have processed it):',
            confirmErr
          )
          // Don't throw - webhook might have already processed it
        }

        showToast('Credits added successfully', 'success')
      } else {
        showToast('Processing payment...', 'info')
      }
    } catch (err) {
      console.error('Payment success handler error', err)
      showToast('Payment successful - credits will appear shortly', 'warning')
    } finally {
      setShowTopUpModal(false)
      setClientSecret(null)
      // Refresh data immediately to show updated balance
      setTimeout(() => fetchData(), 500)
    }
  }

  const saveAutoRecharge = async () => {
    try {
      await apiClient.post('/billing/auto-recharge', {
        enabled: autoRechargeEnabled,
        threshold: parseFloat(autoRechargeThreshold) / DOLLAR_TO_CREDIT,
        amount: parseFloat(autoRechargeAmount) / DOLLAR_TO_CREDIT,
      })
      showToast('Settings saved', 'success')
      setShowAutoRechargeModal(false)
    } catch (err) {
      showToast('Failed to save settings', 'error')
    }
  }

  if (loading)
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    )

  return (
    <>
      <div className="max-w-6xl mx-auto space-y-8 pb-20 animate-fadeIn relative">
        {/* Paused/Low Balance Alerts */}
        {isAccountPaused && (
          <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl flex items-center gap-3 text-red-600 dark:text-red-400 animate-pulse">
            <AlertCircle className="w-6 h-6 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-black uppercase tracking-tight text-sm">
                Communication Services Paused
              </p>
              <p className="text-xs font-medium opacity-80">
                Your credit balance has run out. Outbound calls and automated
                follow-ups are currently disabled.
              </p>
            </div>
            <button
              onClick={() => setShowTopUpModal(true)}
              className="bg-red-600 text-white px-4 py-1.5 rounded-lg text-xs font-black hover:bg-red-700 transition"
            >
              Add Credits Now
            </button>
          </div>
        )}

        {isLowBalance && !isAccountPaused && (
          <div className="bg-amber-500/10 border border-amber-500/50 p-4 rounded-xl flex items-center gap-3 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-6 h-6 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-black uppercase tracking-tight text-sm">
                Low Credit Balance
              </p>
              <p className="text-xs font-medium opacity-80">
                Your credits are running low. Top up soon to prevent service
                interruption.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">
              Usage & Credits
            </h1>
            <p className="text-sm sm:text-base text-slate-500 font-medium">
              Manage your communication credits and track usage history
            </p>
          </div>
        </div>

        {/* Balance Card */}
        <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 text-white shadow-xl shadow-blue-500/30 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 sm:p-8 opacity-10">
            <Shield className="w-32 h-32" />
          </div>
          <div className="relative z-10">
            <p className="text-blue-100 font-bold uppercase tracking-widest text-xs sm:text-sm mb-2">
              Available Credits
            </p>
            <h2 className="text-3xl sm:text-4xl md:text-6xl font-black mb-4 sm:mb-6 flex items-baseline gap-2">
              {Math.floor(balanceCredits).toLocaleString()}
              <span className="text-lg sm:text-xl md:text-2xl font-bold text-blue-200">
                credits
              </span>
            </h2>
            <div className="flex flex-wrap gap-3 sm:gap-4">
              <button
                onClick={() => setShowTopUpModal(true)}
                className="bg-white text-indigo-700 px-4 py-2 rounded-xl font-black hover:bg-blue-50 transition shadow-lg flex items-center justify-center gap-2 text-sm sm:px-6 sm:text-base"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                Add Credits
              </button>
              <button
                onClick={() => setShowAutoRechargeModal(true)}
                className={`px-4 py-2 rounded-xl border backdrop-blur-sm flex items-center justify-center gap-2 transition text-sm sm:px-6 sm:text-base
                ${
                  autoRechargeEnabled
                    ? 'bg-green-500/20 border-green-400/50 text-green-100'
                    : 'bg-white/10 border-white/20 text-blue-50'
                }`}
              >
                <Settings className="w-4 h-4" />
                <span className="font-medium">
                  Auto-recharge:{' '}
                  <span className="font-bold">
                    {autoRechargeEnabled ? 'ON' : 'OFF'}
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Usage Breakdown */}
        {usageData && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Usage Statistics
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8">
              <div className="space-y-4">
                <div className="space-y-2">
                  {/* AI Communication */}
                  <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/30 rounded-lg">
                    <div>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        AI Communication
                      </p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                        {usageData.usage?.calls_total || 0} successful units
                      </p>
                    </div>
                    <p className="font-mono font-bold">
                      {(
                        (usageData.summary?.components?.calls?.cost || 0) *
                        DOLLAR_TO_CREDIT
                      ).toFixed(0)}
                    </p>
                  </div>

                  {/* Active Phone Lines */}
                  <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/30 rounded-lg">
                    <div>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        Active Phone Services
                      </p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                        {usageData.usage?.locations || 0} active lines
                      </p>
                    </div>
                    <p className="font-mono font-bold">
                      {(
                        (usageData.summary?.components?.locations?.total || 0) *
                        DOLLAR_TO_CREDIT
                      ).toFixed(0)}
                    </p>
                  </div>

                  {/* Automated Tasks */}
                  <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/30 rounded-lg">
                    <div>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        Automated Follow-ups
                      </p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                        System automations
                      </p>
                    </div>
                    <p className="font-mono font-bold">
                      {(
                        (usageData.summary?.components?.automation?.cost || 0) *
                        DOLLAR_TO_CREDIT
                      ).toFixed(0)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center items-center bg-slate-900 text-white rounded-xl sm:rounded-2xl p-4 sm:p-6 relative overflow-hidden h-full">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <TrendingUp className="w-32 h-32" />
                </div>

                <div className="relative z-10 w-full space-y-3 sm:space-y-4 text-center">
                  <p className="text-slate-400 text-[10px] sm:text-xs font-black uppercase tracking-widest mb-1">
                    Total Lifetime Usage
                  </p>
                  <p className="text-3xl sm:text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400">
                    {Math.floor(
                      (usageData.summary?.total_estimated_cost || 0) *
                        DOLLAR_TO_CREDIT
                    ).toLocaleString()}
                  </p>
                  <div className="flex justify-center gap-4 text-xs font-bold text-slate-500 uppercase tracking-tighter">
                    <div className="flex flex-col">
                      <span className="text-white text-base">
                        {(totalPaid * DOLLAR_TO_CREDIT).toLocaleString()}
                      </span>
                      <span>Total Purchased</span>
                    </div>
                    <div className="w-px bg-slate-800 h-8 self-center" />
                    <div className="flex flex-col">
                      <span className="text-white text-base">
                        {(
                          (usageData.summary?.total_estimated_cost || 0) *
                          DOLLAR_TO_CREDIT
                        ).toLocaleString()}
                      </span>
                      <span>Total Consumed</span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 w-full pt-4 sm:pt-6 border-t border-slate-700/50 mt-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">
                        Account Status
                      </p>
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full animate-pulse ${isAccountPaused ? 'bg-red-500' : 'bg-green-500'}`}
                        />
                        <p className="font-bold text-white text-xs sm:text-sm">
                          {isAccountPaused
                            ? 'Service Paused'
                            : 'Service Active'}
                        </p>
                      </div>
                    </div>
                    <button className="w-full sm:w-auto py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs sm:text-sm font-bold transition">
                      View Plan Limits
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Transactions */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 sm:gap-3">
            <History className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Transaction History
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest">
                    Date
                  </th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest">
                    Type
                  </th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest">
                    Description
                  </th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest">
                    Credits
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((tx) => (
                  <tr
                    key={tx.transaction_id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                  >
                    <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4">
                      <span
                        className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wide
                      ${tx.amount >= 0 ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}
                      >
                        {tx.amount >= 0 ? 'Purchase' : 'Consumption'}
                      </span>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                      {tx.description?.replace(/n8n|Vapi|Twilio/gi, 'System') ||
                        'Credit Transaction'}
                    </td>
                    <td
                      className={`px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-black text-right ${tx.amount >= 0 ? 'text-green-600' : 'text-slate-900 dark:text-white'}`}
                    >
                      {tx.amount > 0 ? '+' : ''}
                      {(Math.abs(tx.amount) * DOLLAR_TO_CREDIT).toFixed(0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Credit Modals */}
      {showTopUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-4 sm:p-6 animate-scaleIn relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowTopUpModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
              <Plus className="w-5 h-5 text-blue-500" />
              Purchase Credits
            </h3>

            {!clientSecret ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[500, 1000, 5000, 10000].map((val) => (
                    <button
                      key={val}
                      onClick={() => setTopUpCredits(val.toString())}
                      className={`p-3 rounded-xl border-2 transition font-bold text-center
                        ${topUpCredits === val.toString() ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-600' : 'border-slate-100 dark:border-slate-800 text-slate-500'}`}
                    >
                      {val.toLocaleString()}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    Custom Amount
                  </label>
                  <input
                    type="number"
                    value={topUpCredits}
                    onChange={(e) => setTopUpCredits(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xl font-black text-slate-900 dark:text-white"
                    placeholder="Enter credits..."
                  />
                  {/* <p className="text-[10px] text-slate-400 mt-1 font-bold">1 credit ≈ 15 seconds of AI communication</p> */}
                  <p className="text-[10px] text-blue-500 mt-0.5 font-bold">
                    Pricing: $1 = 100 Credits
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl mt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal</span>
                    <span className="font-medium">
                      $
                      {(
                        parseFloat(topUpCredits || '0') / DOLLAR_TO_CREDIT
                      ).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Processing Fee (Stripe)</span>
                    <span className="font-medium">
                      $
                      {(
                        (parseFloat(topUpCredits || '0') / DOLLAR_TO_CREDIT) *
                          0.029 +
                        0.3
                      ).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-900 dark:text-white font-black pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span>Total Charge</span>
                    <span>
                      $
                      {(
                        (parseFloat(topUpCredits || '0') / DOLLAR_TO_CREDIT) *
                          1.029 +
                        0.3
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={initPayment}
                    disabled={initializingPayment}
                    className="w-full py-4 rounded-xl font-black bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition flex justify-center items-center gap-2"
                  >
                    {initializingPayment ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      'Continue to Payment'
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <Elements
                stripe={stripePromise}
                options={{ clientSecret, appearance: { theme: 'stripe' } }}
              >
                <CheckoutForm
                  clientSecret={clientSecret}
                  onSuccess={handlePaymentSuccess}
                  onCancel={() => setClientSecret(null)}
                  amountDetails={amountDetails || undefined}
                />
              </Elements>
            )}
          </div>
        </div>
      )}

      {showAutoRechargeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-sm w-full mx-4 p-4 sm:p-6 animate-scaleIn relative">
            <button
              onClick={() => setShowAutoRechargeModal(false)}
              className="absolute top-4 right-4 text-slate-400"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold mb-4 text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-500" />
              Auto-Recharge
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/30 rounded-xl">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Status
                </span>
                <button
                  onClick={() => setAutoRechargeEnabled(!autoRechargeEnabled)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${autoRechargeEnabled ? 'bg-green-500' : 'bg-slate-300 dark:bg-slate-700'}`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${autoRechargeEnabled ? 'left-7' : 'left-1'}`}
                  />
                </button>
              </div>

              {autoRechargeEnabled && (
                <div className="space-y-4 animate-fadeIn">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                      When balance falls below
                    </label>
                    <input
                      type="number"
                      value={autoRechargeThreshold}
                      onChange={(e) => setAutoRechargeThreshold(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                      Automatically purchase
                    </label>
                    <input
                      type="number"
                      value={autoRechargeAmount}
                      onChange={(e) => setAutoRechargeAmount(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-bold"
                    />
                  </div>
                </div>
              )}

              <button
                onClick={saveAutoRecharge}
                className="w-full py-3 bg-indigo-600 text-white font-black rounded-xl hover:bg-indigo-700 transition"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
