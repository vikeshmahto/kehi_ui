'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DollarSign, CreditCard, TrendingUp, History, Plus, Loader2, AlertCircle, Settings, Shield, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

// Initialize Stripe outside component to avoid recreation
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

function CheckoutForm({ clientSecret, onSuccess, onCancel }: { clientSecret: string, onSuccess: (paymentIntent?: any) => void, onCancel: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError(null);

    const { error: submitError } = await elements.submit();
    if (submitError) {
      setError(submitError.message || 'Payment failed');
      setLoading(false);
      return;
    }

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      clientSecret,
      confirmParams: {
        return_url: window.location.href, // This might reload the page, but acceptable for now
      },
      redirect: 'if_required'
    });

    if (confirmError) {
      setError(confirmError.message || 'Payment failed');
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      showToast('Payment successful!', 'success');
      onSuccess(paymentIntent);
    } else {
      setError('Payment processing...');
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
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
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Pay Now'}
        </button>
      </div>
    </form>
  );
}

export default function CreditsPage() {
  const [balance, setBalance] = useState<number>(0);
  const [tier, setTier] = useState<string>('tier1');
  const [transactions, setTransactions] = useState<any[]>([]);
  const [totalPaid, setTotalPaid] = useState<number>(0);
  const [usageData, setUsageData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Payment State
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('50');
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [initializingPayment, setInitializingPayment] = useState(false);

  // Auto-Recharge State
  const [showAutoRechargeModal, setShowAutoRechargeModal] = useState(false);
  const [autoRechargeEnabled, setAutoRechargeEnabled] = useState(false);
  const [autoRechargeThreshold, setAutoRechargeThreshold] = useState('10');
  const [autoRechargeAmount, setAutoRechargeAmount] = useState('50');

  const { showToast } = useToast();

  const businessInfo = typeof window !== 'undefined' ? localStorage.getItem('business_info') : null;
  const businessId = businessInfo ? JSON.parse(businessInfo).id || JSON.parse(businessInfo).business_id : null;

  useEffect(() => {
    if (businessId) fetchData();
  }, [businessId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [balRes, transRes, usageRes, bizRes] = await Promise.all([
        apiClient.get(`/billing/balance?business_id=${businessId}`),
        apiClient.get(`/billing/transactions?business_id=${businessId}`),
        apiClient.get(`/billing/usage?business_id=${businessId}`),
        apiClient.get(`/businesses/${businessId}`) // Check existing autorecharge settings
      ]);
      setTotalPaid(balRes.data.total_paid || 0);

      // Calculate real balance: Total Paid - Total Estimated Cost
      const realBalance = (balRes.data.total_paid || 0) - (usageRes.data.summary.total_estimated_cost || 0);
      setBalance(realBalance);

      setTier(balRes.data.tier || usageRes.data.summary.components.subscription.tier || 'tier1');
      setTransactions(transRes.data.transactions);
      setUsageData(usageRes.data);

      const biz = bizRes.data;
      if (biz.auto_recharge_enabled) {
        setAutoRechargeEnabled(true);
        setAutoRechargeThreshold(biz.auto_recharge_threshold);
        setAutoRechargeAmount(biz.auto_recharge_amount);
      }
    } catch (err: any) {
      console.error('Failed to load credits:', err);
      showToast('Failed to load credit info', 'error');
    } finally {
      setLoading(false);
    }
  };

  const initPayment = async () => {
    if (!topUpAmount || parseFloat(topUpAmount) < 5) {
      showToast('Minimum amount is $5', 'error');
      return;
    }
    setInitializingPayment(true);
    try {
      const { data } = await apiClient.post('/billing/create-payment-intent', { amount: parseFloat(topUpAmount) });
      setClientSecret(data.clientSecret);
    } catch (err) {
      console.error('Payment init failed', err);
      showToast('Failed to initialize payment', 'error');
    } finally {
      setInitializingPayment(false);
    }
  };

  const handlePaymentSuccess = async (paymentIntent: any) => {
    try {
      // Call backend to confirm and record transaction
      if (paymentIntent && paymentIntent.id) {
        await apiClient.post('/billing/confirm-payment', {
          paymentIntentId: paymentIntent.id
        });
        showToast('Payment confirmed and recorded', 'success');
      } else {
        showToast('Payment successful but verification pending', 'info');
      }
    } catch (err) {
      console.error('Payment confirmation error', err);
      showToast('Payment recorded but notification failed', 'warning');
    } finally {
      setShowTopUpModal(false);
      setClientSecret(null);
      fetchData(); // Refresh balance
    }
  };

  const saveAutoRecharge = async () => {
    try {
      await apiClient.post('/billing/auto-recharge', {
        enabled: autoRechargeEnabled,
        threshold: parseFloat(autoRechargeThreshold),
        amount: parseFloat(autoRechargeAmount)
      });
      showToast('Auto-recharge settings updated', 'success');
      setShowAutoRechargeModal(false);
    } catch (err) {
      showToast('Failed to save settings', 'error');
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20 animate-fadeIn relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">Credits & Billing</h1>
          <p className="text-sm sm:text-base text-slate-500 font-medium">Manage your usage credits and transaction history</p>
        </div>
      </div>

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 text-white shadow-xl shadow-blue-500/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 sm:p-8 opacity-10">
          <DollarSign className="w-32 h-32 sm:w-48 sm:h-48 md:w-64 md:h-64 rotate-12" />
        </div>
        <div className="relative z-10">
          <p className="text-blue-100 font-bold uppercase tracking-widest text-xs sm:text-sm mb-2">Current Balance</p>
          <h2 className="text-3xl sm:text-4xl md:text-6xl font-black mb-4 sm:mb-6 flex items-baseline gap-2">
            {balance.toFixed(2)}
            <span className="text-lg sm:text-xl md:text-2xl font-bold text-blue-200">credits</span>
          </h2>
          <div className="flex flex-wrap gap-3 sm:gap-4">
            <button
              onClick={() => setShowTopUpModal(true)}
              className="bg-white text-blue-700 px-4 py-2 rounded-xl font-black hover:bg-blue-50 transition shadow-lg flex items-center justify-center gap-2 text-sm sm:px-6 sm:text-base"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              Add Credits
            </button>
            <button
              onClick={() => setShowAutoRechargeModal(true)}
              className={`px-4 py-2 rounded-xl border backdrop-blur-sm flex items-center justify-center gap-2 transition text-sm sm:px-6 sm:text-base
                ${autoRechargeEnabled
                  ? 'bg-green-500/20 border-green-400/50 text-green-100'
                  : 'bg-blue-800/50 border-blue-400/30 text-blue-100'}`}
            >
              <Settings className="w-4 h-4" />
              <span className="font-medium">
                Auto-recharge: <span className="font-bold">{autoRechargeEnabled ? 'ON' : 'OFF'}</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Billing Logic Modals */}
      {showTopUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-4 sm:p-6 animate-scaleIn relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowTopUpModal(false)}
              className="absolute top-2 right-4 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 rounded-lg p-1 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
              <CreditCard className="w-5 h-5 text-blue-500" />
              Add Credits
            </h3>

            {!clientSecret ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-lg font-bold"
                    min="5"
                  />
                  <p className="text-xs text-slate-500 mt-1">Minimum amount: $5.00</p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowTopUpModal(false)}
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={initPayment}
                    disabled={initializingPayment}
                    className="flex-1 px-4 py-2 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition flex justify-center"
                  >
                    {initializingPayment ? <Loader2 className="animate-spin" /> : 'Proceed to Pay'}
                  </button>
                </div>
              </div>
            ) : (
              <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'stripe' } }}>
                <CheckoutForm
                  clientSecret={clientSecret}
                  onSuccess={handlePaymentSuccess}
                  onCancel={() => setClientSecret(null)}
                />
              </Elements>
            )}
          </div>
        </div>
      )}

      {showAutoRechargeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-sm w-full mx-4 p-4 sm:p-6 animate-scaleIn">
            <h3 className="text-xl font-bold mb-4 text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-500" />
              Auto-Recharge
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700 dark:text-slate-300">Enable</span>
                <button
                  onClick={() => setAutoRechargeEnabled(!autoRechargeEnabled)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${autoRechargeEnabled ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-700'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${autoRechargeEnabled ? 'left-7' : 'left-1'}`} />
                </button>
              </div>

              {autoRechargeEnabled && (
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 animate-fadeIn">
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-500">When balance falls below</label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-2.5 text-slate-400">$</span>
                      <input
                        type="number"
                        value={autoRechargeThreshold}
                        onChange={(e) => setAutoRechargeThreshold(e.target.value)}
                        className="w-full pl-7 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-500">Automatically add</label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-2.5 text-slate-400">$</span>
                      <input
                        type="number"
                        value={autoRechargeAmount}
                        onChange={(e) => setAutoRechargeAmount(e.target.value)}
                        className="w-full pl-7 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowAutoRechargeModal(false)}
                  className="flex-1 py-2 font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={saveAutoRecharge}
                  className="flex-1 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-lg"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Usage Breakdown (Existing Code) */}
      {usageData && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Usage & Cost Breakdown</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8">
            <div className="space-y-4">


              <div className="space-y-2">
                <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/30 rounded-lg">
                  <div>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Call Usage (Vapi + Twilio)</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest">{usageData.summary.components.calls.count} calls</p>
                  </div>
                  <p className="font-mono font-bold">${usageData.summary.components.calls.cost.toFixed(2)}</p>
                </div>

                <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/30 rounded-lg">
                  <div>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Locations</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest">{usageData.summary.components.locations.count} locs</p>
                  </div>
                  <p className="font-mono font-bold">${usageData.summary.components.locations.total.toFixed(2)}</p>
                </div>

                <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/30 rounded-lg">
                  <div>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Automation (n8n)</p>
                  </div>
                  <p className="font-mono font-bold">${usageData.summary.components.n8n.cost.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center items-center bg-slate-900 text-white rounded-xl sm:rounded-2xl p-4 sm:p-6 relative overflow-hidden h-full">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <TrendingUp className="w-32 h-32" />
              </div>

              <div className="relative z-10 w-full space-y-3 sm:space-y-4">
                <div className="flex justify-between items-center text-slate-300">
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">Total Cost</span>
                  <span className="text-base sm:text-xl font-bold">${usageData.summary.total_estimated_cost.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">Paid Amount</span>
                  <span className="text-base sm:text-xl font-bold text-green-400">-${totalPaid.toFixed(2)}</span>
                </div>

                <div className="h-px bg-slate-700 my-2" />

                <div className="text-center pt-2">
                  <p className="text-slate-400 text-[10px] sm:text-xs font-black uppercase tracking-widest mb-1">Total Due Cost till today:-</p>
                  <p className="text-3xl sm:text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400">
                    ${(usageData.summary.total_estimated_cost - totalPaid).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="relative z-10 w-full pt-4 sm:pt-6 border-t border-slate-700/50">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Current Plan</p>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <p className="font-bold text-white text-xs sm:text-sm">
                        {tier === 'tier1' ? 'Basic (Tier 1)' : 'Advanced (Tier 2)'}
                      </p>
                    </div>
                  </div>
                  <button className="w-full sm:w-auto py-2 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs sm:text-sm font-bold transition shadow-lg shadow-blue-500/20">
                    {tier === 'tier1' ? 'Upgrade to Tier 2' : 'Upgrade to Tier 1'}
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
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Transaction History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest">Date</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest">Type</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest">Description</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.map((tx) => (
                <tr key={tx.transaction_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">
                    {new Date(tx.created_at).toLocaleDateString()} <span className="text-[10px] sm:text-xs opacity-50 block sm:inline">{new Date(tx.created_at).toLocaleTimeString()}</span>
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4">
                    <span className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wide
                      ${tx.amount >= 0 ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                      {tx.type ? tx.type.replace('_', ' ') : 'TRANSACTION'}
                      {(tx.type || tx.status || 'payment').replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                    {tx.description || tx.invoice_description || 'Transaction'}
                  </td>
                  <td className={`px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-black text-right ${tx.amount >= 0 ? 'text-green-600' : 'text-slate-900 dark:text-white'}`}>
                    {tx.amount > 0 ? '+' : ''}{parseFloat(tx.amount).toFixed(2)}
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 sm:p-12 text-center text-slate-400 font-medium text-sm">
                    No transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
