'use client'

import { useState, useEffect } from 'react'
import { Check, X, Crown, Loader2, CreditCard } from 'lucide-react'
import { useToast } from '@/components/ui/ToastProvider'
import { loadStripe } from '@stripe/stripe-js'
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js'

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
)

const PRICING_TIERS = [
  {
    name: 'Starter',
    tier: 'tier1',
    price: 49,
    description: 'Perfect for small practices getting started',
    features: [
      '100 calls per month',
      '1 campaign',
      '2 staff members',
      '1 location',
      'Email support',
      'Basic AI receptionist',
    ],
    limits: ['No SMS campaigns', 'No advanced analytics', 'No API access'],
  },
  {
    name: 'Professional',
    tier: 'tier2',
    price: 149,
    description: 'Most popular for growing practices',
    popular: true,
    features: [
      '1,000 calls per month',
      '5 campaigns',
      '5 staff members',
      '3 locations',
      'Priority support',
      'Advanced AI features',
      'SMS campaigns',
      'Advanced analytics',
      'Calendar integrations',
    ],
    limits: ['No white-label', 'No API access'],
  },
  {
    name: 'Enterprise',
    tier: 'tier3',
    price: 399,
    description: 'For large organizations with custom needs',
    features: [
      'Unlimited calls',
      'Unlimited campaigns',
      'Unlimited staff',
      'Unlimited locations',
      '24/7 dedicated support',
      'Custom AI training',
      'White-label options',
      'Full API access',
      'Custom integrations',
      'Dedicated account manager',
    ],
    limits: [],
  },
]

// Checkout Form Component (matches credits page UI)
function CheckoutForm({
  clientSecret,
  onSuccess,
  onCancel,
  tierDetails,
  amountDetails,
}: {
  clientSecret: string
  onSuccess: () => void
  onCancel: () => void
  tierDetails: any
  amountDetails: { subtotal: number; fee: number; total: number }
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
      showToast(confirmError.message || 'Payment failed', 'error')
      setLoading(false)
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      showToast('✓ Payment successful! Your tier has been upgraded.', 'success')
      onSuccess()
    } else {
      setError('Payment processing...')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="mb-4">
        <PaymentElement />
      </div>

      <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl space-y-2 text-sm border border-slate-200 dark:border-slate-700">
        <div className="flex justify-between text-slate-500 dark:text-slate-400">
          <span>Monthly Subscription</span>
          <span className="font-medium">
            ${amountDetails.subtotal.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between text-slate-500 dark:text-slate-400">
          <span>Processing Fee (Stripe)</span>
          <span className="font-medium">${amountDetails.fee.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-slate-900 dark:text-white font-black pt-2 border-t border-slate-200 dark:border-slate-700">
          <span>Total to Pay</span>
          <span>${amountDetails.total.toFixed(2)}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-200 dark:border-slate-700">
          Billed monthly. Cancel anytime by contacting support.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-600 dark:text-red-400 text-sm font-medium">
            {error}
          </p>
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors disabled:opacity-50"
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || !stripe}
          className="flex-1 px-4 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <CreditCard className="w-4 h-4" />
              Pay ${amountDetails.total.toFixed(2)}/mo
            </>
          )}
        </button>
      </div>
    </form>
  )
}

// Payment Modal Component
function PaymentModal({ tier, onClose, onSuccess }: any) {
  const { showToast } = useToast()
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [amountDetails, setAmountDetails] = useState<{
    subtotal: number
    fee: number
    total: number
  } | null>(null)
  const [initializing, setInitializing] = useState(true)

  useEffect(() => {
    createPaymentIntent()
  }, [])

  const createPaymentIntent = async () => {
    try {
      // Calculate Stripe fee (2.9% + $0.30)
      const subtotal = tier.price
      const fee = subtotal * 0.029 + 0.3
      const total = subtotal + fee
      setAmountDetails({ subtotal, fee, total })
      const token = localStorage.getItem('auth_token')
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/portal/tier/create-payment-intent`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ requestedTier: tier.tier, amount: total }),
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create payment intent')
      }

      const data = await response.json()
      setClientSecret(data.clientSecret)
    } catch (error: any) {
      showToast(error.message || 'Failed to initialize payment', 'error')
      onClose()
    } finally {
      setInitializing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-slate-800 z-10 px-6 pt-6 pb-4 border-b border-slate-200 dark:border-slate-700">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 mb-3">
              <CreditCard className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white mb-1">
              Upgrade to {tier.name}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Get access to all {tier.name} features
            </p>
          </div>
        </div>

        {/* Payment Form */}
        <div className="px-6 py-6">
          {initializing ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : clientSecret && amountDetails ? (
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <CheckoutForm
                clientSecret={clientSecret}
                onSuccess={onSuccess}
                onCancel={onClose}
                tierDetails={tier}
                amountDetails={amountDetails}
              />
            </Elements>
          ) : (
            <div className="text-center py-8">
              <p className="text-red-600 dark:text-red-400">
                Failed to initialize payment
              </p>
              <button
                onClick={onClose}
                className="mt-4 px-4 py-2 bg-slate-100 dark:bg-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function UpgradePage() {
  const { showToast } = useToast()
  const [currentTier, setCurrentTier] = useState<string | null>(null)
  const [tierExpiresAt, setTierExpiresAt] = useState<string | null>(null)
  const [isExpired, setIsExpired] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedTier, setSelectedTier] = useState<any | null>(null)

  useEffect(() => {
    fetchCurrentTier()
  }, [])

  const fetchCurrentTier = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/portal/billing/balance`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      if (response.ok) {
        const data = await response.json()
        setCurrentTier(data.tier || 'tier1')
        setTierExpiresAt(data.tier_expires_at)

        // Check if expired
        if (data.tier_expires_at) {
          const expiryDate = new Date(data.tier_expires_at)
          setIsExpired(new Date() > expiryDate)
        }
      } else {
        setCurrentTier('tier1')
      }
    } catch (error) {
      setCurrentTier('tier1')
    } finally {
      setLoading(false)
    }
  }

  const handleUpgradeClick = (tier: any) => {
    const tierLevels: any = { tier1: 1, tier2: 2, tier3: 3 }
    const currentLevel = tierLevels[currentTier || 'tier1']
    const targetLevel = tierLevels[tier.tier]

    // Allow same tier selection if expired (renewal)
    if (targetLevel === currentLevel) {
      if (isExpired) {
        showToast('Renewing your current plan', 'info')
      } else {
        showToast('This is your current active plan', 'info')
        return
      }
    }

    // Block downgrades only if not expired
    if (targetLevel < currentLevel && !isExpired) {
      const expiryDate = tierExpiresAt
        ? new Date(tierExpiresAt).toLocaleDateString()
        : 'unknown'
      showToast(
        `Cannot downgrade until your plan expires on ${expiryDate}`,
        'error'
      )
      return
    }

    setSelectedTier(tier)
  }

  const handlePaymentSuccess = () => {
    setSelectedTier(null)
    fetchCurrentTier()
    setTimeout(() => {
      window.location.href = '/dashboard/billing/invoices'
    }, 2000)
  }

  const getCurrentPlanName = () =>
    PRICING_TIERS.find((t) => t.tier === currentTier)?.name || 'Starter'

  if (loading)
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 dark:bg-amber-900/30 rounded-full text-amber-800 dark:text-amber-400 text-sm font-semibold">
          <Crown className="w-4 h-4" />
          Upgrade Your Plan
        </div>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">
          Choose Your Plan
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
          You are currently on the{' '}
          <span className="font-bold text-blue-600">
            {getCurrentPlanName()}
          </span>{' '}
          plan.
          {tierExpiresAt && (
            <span
              className={`block mt-2 text-sm ${isExpired ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}
            >
              {isExpired ? (
                <>
                  ⚠️ Your plan expired on{' '}
                  {new Date(tierExpiresAt).toLocaleDateString()}. Please renew
                  or select a new tier.
                </>
              ) : (
                <>Expires on {new Date(tierExpiresAt).toLocaleDateString()}</>
              )}
            </span>
          )}
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {PRICING_TIERS.map((tier) => {
          const isCurrent = tier.tier === currentTier
          const tierLevels: any = { tier1: 1, tier2: 2, tier3: 3 }
          const isDowngrade =
            tierLevels[tier.tier] < tierLevels[currentTier || 'tier1']

          return (
            <div
              key={tier.name}
              className={`relative rounded-2xl p-6 ${tier.popular ? 'bg-gradient-to-br from-blue-600 to-purple-600 text-white ring-4 ring-blue-300 dark:ring-blue-700' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'}`}
            >
              {tier.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-amber-400 text-slate-900 rounded-full text-xs font-black uppercase">
                  Most Popular
                </div>
              )}

              <div className="text-center mb-6">
                <h3
                  className={`text-2xl font-black mb-2 ${tier.popular ? 'text-white' : 'text-slate-900 dark:text-white'}`}
                >
                  {tier.name}
                </h3>
                <div className="mb-2">
                  <span className="text-4xl font-black">${tier.price}</span>
                  <span
                    className={`text-sm ${tier.popular ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    /month
                  </span>
                </div>
                <p
                  className={`text-sm ${tier.popular ? 'text-blue-100' : 'text-slate-600 dark:text-slate-400'}`}
                >
                  {tier.description}
                </p>
              </div>

              {isCurrent && !isExpired && (
                <div className="mb-4 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 rounded-lg text-center text-sm font-semibold">
                  ✓ Your Current Plan
                  {tierExpiresAt && (
                    <span className="block text-xs mt-1">
                      Auto-renews {new Date(tierExpiresAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              )}

              {isCurrent && isExpired && (
                <div className="mb-4 px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 rounded-lg text-center text-sm font-semibold">
                  ⚠️ Plan Expired - Renew Now
                </div>
              )}

              <div className="space-y-3 mb-6">
                {tier.features.map((feature) => (
                  <div key={feature} className="flex items-start gap-2">
                    <Check
                      className={`w-5 h-5 flex-shrink-0 ${tier.popular ? 'text-blue-200' : 'text-green-600 dark:text-green-400'}`}
                    />
                    <span
                      className={`text-sm ${tier.popular ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}
                    >
                      {feature}
                    </span>
                  </div>
                ))}
                {tier.limits.map((limit) => (
                  <div key={limit} className="flex items-start gap-2">
                    <X
                      className={`w-5 h-5 flex-shrink-0 ${tier.popular ? 'text-blue-300' : 'text-slate-400 dark:text-slate-600'}`}
                    />
                    <span
                      className={`text-sm ${tier.popular ? 'text-blue-200' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {limit}
                    </span>
                  </div>
                ))}
              </div>

              {isCurrent && !isExpired ? (
                <button
                  disabled
                  className={`w-full py-3 rounded-lg font-semibold ${tier.popular ? 'bg-white/20 text-white cursor-not-allowed' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'}`}
                >
                  Current Plan - Active
                </button>
              ) : isCurrent && isExpired ? (
                <button
                  onClick={() => handleUpgradeClick(tier)}
                  className={`w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 ${tier.popular ? 'bg-white text-blue-600 hover:bg-blue-50' : 'bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600'}`}
                >
                  <CreditCard className="w-4 h-4" />
                  Renew Plan - ${tier.price}/mo
                </button>
              ) : isDowngrade && !isExpired ? (
                <button
                  disabled
                  className="w-full py-3 rounded-lg font-semibold bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed"
                >
                  Downgrade After Expiry
                </button>
              ) : (
                <button
                  onClick={() => handleUpgradeClick(tier)}
                  className={`w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 ${tier.popular ? 'bg-white text-blue-600 hover:bg-blue-50' : 'bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600'}`}
                >
                  <CreditCard className="w-4 h-4" />
                  {isDowngrade
                    ? `Downgrade to ${tier.name} - $${tier.price}/mo`
                    : `Upgrade Now - $${tier.price}/mo`}
                </button>
              )}
            </div>
          )
        })}
      </div>

      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
          How Upgrades Work
        </h3>
        <ul className="space-y-2 text-slate-600 dark:text-slate-400">
          <li>
            • Click "Upgrade Now" to instantly upgrade with your credit card
          </li>
          <li>• Your tier will be updated immediately after payment</li>
          <li>• Plans automatically renew monthly until cancelled</li>
          <li>
            •{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Downgrades are allowed after your current plan expires
            </span>
          </li>
          <li>
            • Invoices are generated automatically and available in Billing
            History
          </li>
          <li>• All payments are securely processed by Stripe</li>
          <li>• For cancellations or questions, contact support@kehi.ai</li>
        </ul>
      </div>

      {selectedTier && (
        <PaymentModal
          tier={selectedTier}
          onClose={() => setSelectedTier(null)}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  )
}
