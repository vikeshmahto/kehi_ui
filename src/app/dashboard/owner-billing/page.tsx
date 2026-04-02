'use client'

import { useState, useEffect } from 'react'
import {
  DollarSign,
  CreditCard,
  TrendingUp,
  FileText,
  Calendar,
  Filter,
  Plus,
} from 'lucide-react'
import { apiClient } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'

interface Invoice {
  invoice_id: string
  business_id: string
  business_name: string
  invoice_number: string
  amount: number
  status: string
  billing_period_start: string
  billing_period_end: string
  due_date: string
  created_at: string
}

interface Payment {
  payment_id: string
  invoice_id: string
  invoice_number: string
  business_name: string
  amount: number
  payment_method: string
  payment_date: string
  status: string
}

interface BillingSummary {
  totalRevenue: number
  totalOutstanding: number
  paidInvoices: number
  unpaidInvoices: number
}

export default function OwnerBillingPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [summary, setSummary] = useState<BillingSummary>({
    totalRevenue: 0,
    totalOutstanding: 0,
    paidInvoices: 0,
    unpaidInvoices: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [comingSoon, setComingSoon] = useState(false)
  const [activeTab, setActiveTab] = useState<
    'invoices' | 'payments' | 'upgrade-requests'
  >('invoices')
  const [statusFilter, setStatusFilter] = useState('')
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false)
  const { showToast } = useToast()
  const [upgradeRequests, setUpgradeRequests] = useState<any[]>([])
  const [processingRequest, setProcessingRequest] = useState<string | null>(
    null
  )

  // Create invoice form state
  const [invoiceForm, setInvoiceForm] = useState({
    businessId: '',
    amount: '',
    periodStart: '',
    periodEnd: '',
    dueDate: '',
    notes: '',
  })
  const [businessesList, setBusinessesList] = useState<
    Array<{ business_id: string; name: string }>
  >([])

  useEffect(() => {
    fetchBillingData()
    fetchBusinesses()
    fetchUpgradeRequests()
  }, [statusFilter])

  const fetchBillingData = async () => {
    setIsLoading(true)
    try {
      // Fetch invoices
      const invoicesRes = await apiClient.get('/owner/invoices', {
        params: { status: statusFilter || undefined },
      })
      setInvoices(invoicesRes.data.invoices || [])

      // Fetch payments
      const paymentsRes = await apiClient.get('/owner/payments')
      setPayments(paymentsRes.data.payments || [])

      // Calculate summary
      const allInvoices = invoicesRes.data.invoices || []
      const totalRev = allInvoices
        .filter((inv: Invoice) => inv.status === 'paid')
        .reduce(
          (sum: number, inv: Invoice) => sum + parseFloat(inv.amount as any),
          0
        )
      const totalOut = allInvoices
        .filter(
          (inv: Invoice) => inv.status === 'unpaid' || inv.status === 'overdue'
        )
        .reduce(
          (sum: number, inv: Invoice) => sum + parseFloat(inv.amount as any),
          0
        )

      setSummary({
        totalRevenue: totalRev,
        totalOutstanding: totalOut,
        paidInvoices: allInvoices.filter(
          (inv: Invoice) => inv.status === 'paid'
        ).length,
        unpaidInvoices: allInvoices.filter(
          (inv: Invoice) => inv.status !== 'paid'
        ).length,
      })
    } catch (err: any) {
      console.error('Failed to load billing data:', err)
      // Check if it's a permission error
      if (err.response?.status === 403) {
        showToast('Access denied: Owner role required', 'error')
      } else if (err.response?.status === 500) {
        showToast('Server error: Check if database is running', 'error')
      } else {
        showToast('Failed to load billing data', 'error')
      }
      setComingSoon(true)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchBusinesses = async () => {
    try {
      const res = await apiClient.get('/owner/businesses')
      setBusinessesList(res.data.businesses || [])
    } catch (err: any) {
      console.error('Failed to fetch businesses:', err)
      // Don't block the page if businesses can't be loaded
      // User can still view invoices/payments
      if (err.response?.status === 403) {
        console.warn(
          'No permission to fetch businesses - user may not be owner'
        )
      }
    }
  }

  const fetchUpgradeRequests = async () => {
    try {
      const res = await apiClient.get('/owner/upgrade-requests', {
        params: { status: statusFilter || undefined },
      })
      setUpgradeRequests(res.data.requests || [])
    } catch (err: any) {
      console.error('Failed to fetch upgrade requests:', err)
    }
  }

  const handleApproveRequest = async (requestId: string) => {
    setProcessingRequest(requestId)
    try {
      await apiClient.patch(`/owner/upgrade-requests/${requestId}`, {
        status: 'approved',
        notes: 'Approved by platform owner',
      })
      showToast('Upgrade request approved successfully', 'success')
      fetchUpgradeRequests()
    } catch (err: any) {
      showToast(
        err.response?.data?.error || 'Failed to approve request',
        'error'
      )
    } finally {
      setProcessingRequest(null)
    }
  }

  const handleRejectRequest = async (requestId: string) => {
    setProcessingRequest(requestId)
    try {
      await apiClient.patch(`/owner/upgrade-requests/${requestId}`, {
        status: 'rejected',
        notes: 'Rejected by platform owner',
      })
      showToast('Upgrade request rejected', 'warning')
      fetchUpgradeRequests()
    } catch (err: any) {
      showToast(
        err.response?.data?.error || 'Failed to reject request',
        'error'
      )
    } finally {
      setProcessingRequest(null)
    }
  }

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!invoiceForm.businessId || !invoiceForm.amount) {
      showToast('Please fill in required fields', 'error')
      return
    }

    if (parseFloat(invoiceForm.amount) <= 0) {
      showToast('Amount must be greater than 0', 'error')
      return
    }

    try {
      await apiClient.post('/owner/invoices', {
        businessId: invoiceForm.businessId,
        amount: parseFloat(invoiceForm.amount),
        periodStart: invoiceForm.periodStart || null,
        periodEnd: invoiceForm.periodEnd || null,
        dueDate: invoiceForm.dueDate || null,
        notes: invoiceForm.notes || null,
      })

      showToast('Invoice created successfully', 'success')
      setIsCreateInvoiceOpen(false)
      setInvoiceForm({
        businessId: '',
        amount: '',
        periodStart: '',
        periodEnd: '',
        dueDate: '',
        notes: '',
      })
      fetchBillingData()
    } catch (err: any) {
      showToast(
        err.response?.data?.error || 'Failed to create invoice',
        'error'
      )
    }
  }

  if (comingSoon) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
          <CreditCard className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
          Access Denied
        </h2>
        <p className="text-slate-500 dark:text-slate-400 font-medium">
          You need <span className="text-red-600 font-black">OWNER</span> role
          to access billing management.
        </p>
        <div className="text-sm text-slate-400 dark:text-slate-500 space-y-1">
          <p>Possible issues:</p>
          <ul className="list-disc list-inside text-left">
            <li>Your account doesn&apos;t have owner permissions</li>
            <li>Database is not running</li>
            <li>Backend API server is not running</li>
          </ul>
        </div>
        <button
          onClick={() => {
            setComingSoon(false)
            fetchBillingData()
            fetchBusinesses()
          }}
          className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold"
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Billing Management
          </h1>
          <p className="text-gray-600 dark:text-slate-400">
            Manage platform invoices and payments
          </p>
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
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Total Revenue
          </p>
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
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Outstanding
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <CreditCard className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
            {summary.paidInvoices}
          </h3>
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Paid Invoices
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
            {summary.unpaidInvoices}
          </h3>
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Unpaid Invoices
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="flex border-b border-gray-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${
              activeTab === 'invoices'
                ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="w-5 h-5 inline mr-2" />
            Invoices
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${
              activeTab === 'payments'
                ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
            }`}
          >
            <CreditCard className="w-5 h-5 inline mr-2" />
            Payments
          </button>
          <button
            onClick={() => setActiveTab('upgrade-requests')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${
              activeTab === 'upgrade-requests'
                ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-5 h-5 inline mr-2" />
            Upgrade Requests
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
                      <tr
                        key={invoice.invoice_id}
                        className="hover:bg-gray-50 dark:hover:bg-slate-800/50"
                      >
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
                          {new Date(
                            invoice.billing_period_start
                          ).toLocaleDateString()}{' '}
                          -{' '}
                          {new Date(
                            invoice.billing_period_end
                          ).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-400">
                          {new Date(invoice.due_date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              invoice.status === 'paid'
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
          ) : activeTab === 'payments' ? (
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
                      <tr
                        key={payment.payment_id}
                        className="hover:bg-gray-50 dark:hover:bg-slate-800/50"
                      >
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
          ) : // Upgrade Requests tab
          upgradeRequests.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="w-12 h-12" />}
              title="No upgrade requests"
              description="Business upgrade requests will appear here"
            />
          ) : (
            <div className="space-y-4">
              {upgradeRequests.map((request) => (
                <div
                  key={request.request_id}
                  className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <h4 className="text-lg font-bold text-gray-900 dark:text-white">
                          {request.business_name}
                        </h4>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            request.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                              : request.status === 'approved'
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          }`}
                        >
                          {request.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                        <div>
                          <span className="text-gray-500 dark:text-slate-400">
                            Current Plan:
                          </span>
                          <span className="ml-2 font-semibold text-gray-900 dark:text-white">
                            {request.current_tier}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-slate-400">
                            Requested Plan:
                          </span>
                          <span className="ml-2 font-semibold text-blue-600">
                            {request.requested_tier}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-slate-400">
                            Requester:
                          </span>
                          <span className="ml-2 font-medium text-gray-900 dark:text-white">
                            {request.requester_email}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-slate-400">
                            Date:
                          </span>
                          <span className="ml-2 font-medium text-gray-900 dark:text-white">
                            {new Date(request.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      {request.reason && (
                        <div className="text-sm text-gray-600 dark:text-slate-400 bg-gray-50 dark:bg-slate-900/50 rounded-lg p-3">
                          <span className="font-semibold">Reason: </span>
                          {request.reason}
                        </div>
                      )}
                    </div>
                    {request.status === 'pending' && (
                      <div className="flex gap-2 ml-4">
                        <button
                          onClick={() =>
                            handleApproveRequest(request.request_id)
                          }
                          disabled={processingRequest === request.request_id}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold text-sm disabled:opacity-50"
                        >
                          {processingRequest === request.request_id
                            ? 'Processing...'
                            : 'Approve'}
                        </button>
                        <button
                          onClick={() =>
                            handleRejectRequest(request.request_id)
                          }
                          disabled={processingRequest === request.request_id}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-semibold text-sm disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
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
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
              Business <span className="text-red-500">*</span>
            </label>
            <select
              value={invoiceForm.businessId}
              onChange={(e) =>
                setInvoiceForm({ ...invoiceForm, businessId: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
              required
            >
              <option value="">Select a business...</option>
              {businessesList.map((biz) => (
                <option key={biz.business_id} value={biz.business_id}>
                  {biz.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
              Amount <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-gray-500 dark:text-slate-400">
                $
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={invoiceForm.amount}
                onChange={(e) =>
                  setInvoiceForm({ ...invoiceForm, amount: e.target.value })
                }
                className="w-full pl-8 pr-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                placeholder="0.00"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
                Period Start
              </label>
              <input
                type="date"
                value={invoiceForm.periodStart}
                onChange={(e) =>
                  setInvoiceForm({
                    ...invoiceForm,
                    periodStart: e.target.value,
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
                Period End
              </label>
              <input
                type="date"
                value={invoiceForm.periodEnd}
                onChange={(e) =>
                  setInvoiceForm({ ...invoiceForm, periodEnd: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
              Due Date
            </label>
            <input
              type="date"
              value={invoiceForm.dueDate}
              onChange={(e) =>
                setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
              Notes
            </label>
            <textarea
              value={invoiceForm.notes}
              onChange={(e) =>
                setInvoiceForm({ ...invoiceForm, notes: e.target.value })
              }
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white resize-none"
              placeholder="Optional notes..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsCreateInvoiceOpen(false)}
              className="flex-1 px-4 py-2 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              Create Invoice
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
