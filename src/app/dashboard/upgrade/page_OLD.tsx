'use client';

import { useState, useEffect } from 'react';
import { Check, X, Crown, Loader2, CreditCard, Lock } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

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
    limits: [
      'No SMS campaigns',
      'No advanced analytics',
      'No API access',
    ]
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
    limits: [
      'No white-label',
      'No API access',
    ]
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
    limits: []
  }
];

export default function UpgradePage() {
  const { showToast } = useToast();
  const [currentTier, setCurrentTier] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [myRequests, setMyRequests] = useState<any[]>([]);

  useEffect(() => {
    fetchCurrentTier();
    fetchMyRequests();
  }, []);

  const fetchCurrentTier = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/portal/billing/balance`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentTier(data.tier || 'tier1');
      } else {
        console.error('Failed to fetch tier');
        setCurrentTier('tier1'); // Default fallback
      }
    } catch (error) {
      console.error('Error fetching tier:', error);
      setCurrentTier('tier1');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyRequests = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/portal/upgrade-requests/my-requests`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setMyRequests(data.requests || []);
      }
    } catch (error) {
      console.error('Error fetching requests:', error);
    }
  };

  const handleSendRequest = async (tierName: string, tierId: string) => {
    setSubmitting(tierName);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/portal/upgrade-requests`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requestedTier: tierId,
          reason: `Upgrade to ${tierName} plan`
        })
      });

      if (response.ok) {
        const data = await response.json();
        showToast(`✓ Upgrade request sent! Platform owner will review your request.`, 'success');
        fetchMyRequests(); // Refresh requests list
      } else {
        const error = await response.json();
        if (error.error === 'You already have a pending upgrade request') {
          showToast('You already have a pending upgrade request', 'warning');
        } else {
          showToast(error.error || 'Failed to send request', 'error');
        }
      }
    } catch (error) {
      console.error('Error sending request:', error);
      showToast('Failed to send upgrade request', 'error');
    } finally {
      setSubmitting(null);
    }
  };

  const getCurrentPlanName = () => {
    const tier = PRICING_TIERS.find(t => t.tier === currentTier);
    return tier?.name || 'Starter';
  };

  const hasPendingRequest = () => {
    return myRequests.some(req => req.status === 'pending');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 dark:bg-amber-900/30 rounded-full text-amber-800 dark:text-amber-400 text-sm font-semibold">
          <Crown className="w-4 h-4" />
          Upgrade Your Plan
        </div>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">
          Choose Your Plan
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
          You are currently on the <span className="font-bold text-blue-600">{getCurrentPlanName()}</span> plan.
          {hasPendingRequest() && (
            <span className="block mt-2 text-amber-600 dark:text-amber-400 font-semibold">
              ⏳ You have a pending upgrade request. Please wait for approval.
            </span>
          )}
        </p>
      </div>

      {/* My Requests Section */}
      {myRequests.length > 0 && (
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
            My Upgrade Requests
          </h3>
          <div className="space-y-2">
            {myRequests.map((req) => (
              <div key={req.request_id} className="flex items-center justify-between p-3 bg-white dark:bg-slate-700 rounded-lg">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {PRICING_TIERS.find(t => t.tier === req.requested_tier)?.name || req.requested_tier}
                  </div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">
                    {new Date(req.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  req.status === 'pending' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                  req.status === 'approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                  'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                }`}>
                  {req.status.toUpperCase()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pricing Grid */}
      <div className="grid md:grid-cols-3 gap-6">
        {PRICING_TIERS.map((tier) => {
          const isCurrent = tier.tier === currentTier;
          const isDowngrade = currentTier && tier.tier < currentTier;

          return (
            <div
              key={tier.name}
              className={`relative rounded-2xl p-6 ${
                tier.popular
                  ? 'bg-gradient-to-br from-blue-600 to-purple-600 text-white ring-4 ring-blue-300 dark:ring-blue-700'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {tier.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-amber-400 text-slate-900 rounded-full text-xs font-black uppercase">
                  Most Popular
                </div>
              )}

              <div className="text-center mb-6">
                <h3 className={`text-2xl font-black mb-2 ${tier.popular ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                  {tier.name}
                </h3>
                <div className="mb-2">
                  <span className="text-4xl font-black">${tier.price}</span>
                  <span className={`text-sm ${tier.popular ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>/month</span>
                </div>
                <p className={`text-sm ${tier.popular ? 'text-blue-100' : 'text-slate-600 dark:text-slate-400'}`}>
                  {tier.description}
                </p>
              </div>

              {/* Current Plan Indicator */}
              {isCurrent && (
                <div className="mb-4 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 rounded-lg text-center text-sm font-semibold">
                  ✓ Your Current Plan
                </div>
              )}

              {/* Features */}
              <div className="space-y-3 mb-6">
                {tier.features.map((feature) => (
                  <div key={feature} className="flex items-start gap-2">
                    <Check className={`w-5 h-5 flex-shrink-0 ${tier.popular ? 'text-blue-200' : 'text-green-600 dark:text-green-400'}`} />
                    <span className={`text-sm ${tier.popular ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                      {feature}
                    </span>
                  </div>
                ))}
                {tier.limits.map((limit) => (
                  <div key={limit} className="flex items-start gap-2">
                    <X className={`w-5 h-5 flex-shrink-0 ${tier.popular ? 'text-blue-300' : 'text-slate-400 dark:text-slate-600'}`} />
                    <span className={`text-sm ${tier.popular ? 'text-blue-200' : 'text-slate-500 dark:text-slate-400'}`}>
                      {limit}
                    </span>
                  </div>
                ))}
              </div>

              {/* Action Button */}
              {isCurrent ? (
                <button
                  disabled
                  className={`w-full py-3 rounded-lg font-semibold ${
                    tier.popular
                      ? 'bg-white/20 text-white cursor-not-allowed'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Current Plan
                </button>
              ) : (
                <button
                  onClick={() => handleSendRequest(tier.name, tier.tier)}
                  disabled={submitting === tier.name || hasPendingRequest()}
                  className={`w-full py-3 rounded-lg font-semibold transition inline-flex items-center justify-center gap-2 ${
                    tier.popular
                      ? 'bg-white text-blue-600 hover:bg-blue-50 disabled:opacity-50'
                      : 'bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 disabled:opacity-50'
                  }`}
                >
                  {submitting === tier.name ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    `Request ${tier.name}`
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* FAQ / Info Section */}
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
          How Upgrades Work
        </h3>
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
          <p>• Click "Request" to send an upgrade request to your platform owner</p>
          <p>• The platform owner will review and approve your request</p>
          <p>• Once approved, your plan will be upgraded immediately</p>
          <p>• You can only have one pending request at a time</p>
          <p>• Contact support if you need help: support@kehi.ai</p>
        </div>
      </div>
    </div>
  );
}
