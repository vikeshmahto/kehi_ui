'use client';

import { useState, useEffect } from 'react';
import { DollarSign, CreditCard, TrendingUp, FileText, Calendar, Filter, Plus } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';

interface Invoice {
  invoice_id: string;
  business_id: string;
  business_name: string;
  invoice_number: string;
  amount: number;
  status: string;
  billing_period_start: string;
  billing_period_end: string;
  due_date: string;
  created_at: string;
}

interface Payment {
  payment_id: string;
  invoice_id: string;
  invoice_number: string;
  business_name: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  status: string;
}

interface BillingSummary {
  totalRevenue: number;
  totalOutstanding: number;
  paidInvoices: number;
  unpaidInvoices: number;
}

export default function OwnerBillingPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<BillingSummary>({
    totalRevenue: 0,
    totalOutstanding: 0,
    paidInvoices: 0,
    unpaidInvoices: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [comingSoon, setComingSoon] = useState(false);
  const [activeTab, setActiveTab] = useState<'invoices' | 'payments'>('invoices');
  const [statusFilter, setStatusFilter] = useState('');
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    fetchBillingData();
  }, [statusFilter]);

  const fetchBillingData = async () => {
    setIsLoading(true);
    try {
      // Fetch invoices
      const invoicesRes = await apiClient.get('/owner/invoices', {
        params: { status: statusFilter || undefined },
      });
      setInvoices(invoicesRes.data.invoices || []);

      // Fetch payments
      const paymentsRes = await apiClient.get('/owner/payments');
      setPayments(paymentsRes.data.payments || []);

      // Calculate summary
      const allInvoices = invoicesRes.data.invoices || [];
      const totalRev = allInvoices
        .filter((inv: Invoice) => inv.status === 'paid')
        .reduce((sum: number, inv: Invoice) => sum + parseFloat(inv.amount as any), 0);
      const totalOut = allInvoices
        .filter((inv: Invoice) => inv.status === 'unpaid' || inv.status === 'overdue')
        .reduce((sum: number, inv: Invoice) => sum + parseFloat(inv.amount as any), 0);

      setSummary({
        totalRevenue: totalRev,
        totalOutstanding: totalOut,
        paidInvoices: allInvoices.filter((inv: Invoice) => inv.status === 'paid').length,
        unpaidInvoices: allInvoices.filter((inv: Invoice) => inv.status !== 'paid').length,
      });
    } catch (err: any) {
      setComingSoon(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    // Implementation would go here
    showToast('Invoice creation coming soon', 'info');
    setIsCreateInvoiceOpen(false);
  };

  if (comingSoon) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
          <CreditCard className="w-10 h-10 text-blue-600" />
        </div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Billing Management</h2>
        <p className="text-slate-500 dark:text-slate-400 font-medium">This functionality is <span className="text-blue-600 font-black">coming soon</span>.</p>
        <p className="text-sm text-slate-400 dark:text-slate-500">We&apos;re working on it. Check back later!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Billing Management</h1>
          <p className="text-gray-600 dark:text-slate-400">Manage platform invoices and payments</p>
        </div>
        <button
          onClick={() => setIsCreateInvoiceOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium"
        >
          <Plus className="w-5 h-5" />
          Create Invoice
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
            ${summary.totalRevenue.toFixed(2)}
          </h3>
          <p className="text-sm text-gray-600 dark:text-slate-400">Total Revenue</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
              <FileText className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
            ${summary.totalOutstanding.toFixed(2)}
          </h3>
          <p className="text-sm text-gray-600 dark:text-slate-400">Outstanding</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <CreditCard className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{summary.paidInvoices}</h3>
          <p className="text-sm text-gray-600 dark:text-slate-400">Paid Invoices</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{summary.unpaidInvoices}</h3>
          <p className="text-sm text-gray-600 dark:text-slate-400">Unpaid Invoices</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="flex border-b border-gray-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${activeTab === 'invoices'
              ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
              }`}
          >
            <FileText className="w-5 h-5 inline mr-2" />
            Invoices
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${activeTab === 'payments'
              ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
              }`}
          >
            <CreditCard className="w-5 h-5 inline mr-2" />
            Payments
          </button>
        </div>

        {/* Filters */}
        {activeTab === 'invoices' && (
          <div className="p-4 bg-gray-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700">
            <div className="flex items-center gap-4">
              <Filter className="w-5 h-5 text-gray-400 dark:text-slate-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="p-6">
          {isLoading ? (
            <LoadingSpinner size="lg" text={`Loading ${activeTab}...`} />
          ) : activeTab === 'invoices' ? (
            invoices.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-12 h-12" />}
                title="No invoices found"
                description="Create your first invoice to get started"
                action={
                  <button
                    onClick={() => setIsCreateInvoiceOpen(true)}
                    className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium"
                  >
                    Create Invoice
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Invoice #
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Business
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Period
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Due Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                    {invoices.map((invoice) => (
                      <tr key={invoice.invoice_id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                          {invoice.invoice_number}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-400">
                          {invoice.business_name}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-900 dark:text-white">
                          ${parseFloat(invoice.amount as any).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-400">
                          {new Date(invoice.billing_period_start).toLocaleDateString()} -{' '}
                          {new Date(invoice.billing_period_end).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-400">
                          {new Date(invoice.due_date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${invoice.status === 'paid'
                              ? 'bg-green-100 text-green-700'
                              : invoice.status === 'overdue'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-yellow-100 text-yellow-700'
                              }`}
                          >
                            {invoice.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            // Payments tab
            payments.length === 0 ? (
              <EmptyState
                icon={<CreditCard className="w-12 h-12" />}
                title="No payments recorded"
                description="Payment history will appear here"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Invoice #
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Business
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Method
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                    {payments.map((payment) => (
                      <tr key={payment.payment_id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                          {payment.invoice_number}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-400">
                          {payment.business_name}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-green-600">
                          ${parseFloat(payment.amount as any).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-400">
                          {payment.payment_method}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-400">
                          {new Date(payment.payment_date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                            {payment.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </div>

      {/* Create Invoice Modal */}
      <Modal
        isOpen={isCreateInvoiceOpen}
        onClose={() => setIsCreateInvoiceOpen(false)}
        title="Create New Invoice"
        size="md"
      >
        <form onSubmit={handleCreateInvoice} className="p-6 space-y-4">
          <p className="text-gray-600">Invoice creation form coming soon...</p>
          <button
            type="button"
            onClick={() => setIsCreateInvoiceOpen(false)}
            className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
          >
            Close
          </button>
        </form>
      </Modal>
    </div>
  );
}
