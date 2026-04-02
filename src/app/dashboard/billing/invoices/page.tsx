'use client'

import { useState, useEffect } from 'react'
import {
  FileText,
  Download,
  Loader2,
  Receipt,
  CalendarDays,
} from 'lucide-react'
import { useToast } from '@/components/ui/ToastProvider'

interface Invoice {
  invoice_id: string
  invoice_number: string
  amount: number
  status: string
  invoice_type: string
  tier: string
  period_start: string
  period_end: string
  due_date: string
  created_at: string
  notes: string
}

export default function BillingInvoicesPage() {
  const { showToast } = useToast()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all') // all, subscription, usage

  useEffect(() => {
    fetchInvoices()
  }, [filter])

  const fetchInvoices = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('auth_token')
      const typeParam = filter !== 'all' ? `?type=${filter}` : ''

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/portal/invoices/my-invoices${typeParam}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (response.ok) {
        const data = await response.json()
        setInvoices(data.invoices || [])
      } else {
        throw new Error('Failed to fetch invoices')
      }
    } catch (error: any) {
      console.error('Error fetching invoices:', error)
      showToast('Failed to load invoices', 'error')
    } finally {
      setLoading(false)
    }
  }

  const getTierName = (tier: string) => {
    const tierNames: any = {
      tier1: 'Starter',
      tier2: 'Professional',
      tier3: 'Enterprise',
    }
    return tierNames[tier] || tier
  }

  const getInvoiceTypeLabel = (type: string) => {
    const labels: any = {
      subscription: 'Subscription',
      usage: 'Usage',
      manual: 'Manual',
    }
    return labels[type] || type
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: any = {
      paid: {
        bg: 'bg-green-100 dark:bg-green-900/30',
        text: 'text-green-800 dark:text-green-400',
        label: 'Paid',
      },
      pending: {
        bg: 'bg-yellow-100 dark:bg-yellow-900/30',
        text: 'text-yellow-800 dark:text-yellow-400',
        label: 'Pending',
      },
      overdue: {
        bg: 'bg-red-100 dark:bg-red-900/30',
        text: 'text-red-800 dark:text-red-400',
        label: 'Overdue',
      },
    }

    const config = statusConfig[status.toLowerCase()] || statusConfig.pending
    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text}`}
      >
        {config.label}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">
            Billing History
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            View and manage your subscription invoices
          </p>
        </div>

        {/* Filter */}
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('subscription')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              filter === 'subscription'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Subscription
          </button>
          <button
            onClick={() => setFilter('usage')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              filter === 'usage'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Usage
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Receipt className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Total Invoices
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">
            {invoices.length}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <FileText className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Paid
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">
            {invoices.filter((inv) => inv.status === 'paid').length}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
              <CalendarDays className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Total Spent
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">
            $
            {invoices
              .filter((inv) => inv.status === 'paid')
              .reduce((sum, inv) => sum + parseFloat(inv.amount.toString()), 0)
              .toFixed(2)}
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        {invoices.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              No Invoices Yet
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Your subscription and usage invoices will appear here
            </p>
            <a
              href="/dashboard/upgrade"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
            >
              Explore Plans
            </a>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-900/50">
                <tr>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Invoice
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {invoices.map((invoice) => (
                  <tr
                    key={invoice.invoice_id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {invoice.invoice_number}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-700 dark:text-slate-300">
                        {invoice.notes ||
                          (invoice.tier
                            ? `${getTierName(invoice.tier)} Plan`
                            : 'Invoice')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-slate-600 dark:text-slate-400 text-sm">
                        {getInvoiceTypeLabel(invoice.invoice_type)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400 text-sm">
                      {formatDate(invoice.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        ${parseFloat(invoice.amount.toString()).toFixed(2)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(invoice.status)}
                    </td>
                    <td className="px-6 py-4">
                      <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400">
                        <Download className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Help Section */}
      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
        <h3 className="text-lg font-bold text-blue-900 dark:text-blue-200 mb-2">
          Need Help?
        </h3>
        <p className="text-blue-700 dark:text-blue-300 mb-4">
          Have questions about your invoices or billing? We're here to help.
        </p>
        <a
          href="mailto:support@kehi.ai"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
        >
          Contact Support
        </a>
      </div>
    </div>
  )
}
