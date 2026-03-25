'use client'

import { useState, useEffect, useMemo, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  FileText,
  ArrowLeft,
  Search,
  Download,
  Filter,
  Loader2,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Calendar,
  User,
  Phone,
  Clock,
  Eye,
  Trash2,
  X,
  AlertTriangle,
  ChevronDown,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { apiClient } from '@/lib/api'

interface FormField {
  id: string
  type: string
  label: string
}

interface IntakeForm {
  form_id: string
  name: string
  fields: FormField[]
}

interface Submission {
  submission_id: string
  patient_id: string
  patient_name: string
  patient_phone: string
  created_at: string
  responses: Record<string, any>
}

type SortKey = 'patient_name' | 'created_at' | string
interface SortConfig {
  key: SortKey
  direction: 'asc' | 'desc'
}

function FormSubmissionsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const formId = searchParams.get('formId')

  const [loading, setLoading] = useState(true)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [form, setForm] = useState<IntakeForm | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('all') // all, today, 7d, 30d
  const [businessId, setBusinessId] = useState<string | null>(null)

  // Sorting State
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: 'created_at',
    direction: 'desc',
  })

  // UI States
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [viewingSub, setViewingSub] = useState<Submission | null>(null)
  const [deletingSub, setDeletingSub] = useState<Submission | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    if (!formId) {
      setLoading(false)
      return
    }

    const storedInfo = localStorage.getItem('business_info')
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo)
        const bizId = business.id || business._id || business.business_id
        if (bizId) {
          setBusinessId(bizId)
          fetchData(bizId, formId)
        }
      } catch (e) {
        console.error('Error parsing business info:', e)
      }
    }
  }, [formId])

  const fetchData = async (bizId: string, fId: string) => {
    setLoading(true)
    try {
      const formRes = await apiClient.get(`/forms/${fId}`)
      if (formRes.data.success) {
        setForm(formRes.data.data)
      }

      const subRes = await apiClient.get(
        `/businesses/${bizId}/forms/${fId}/submissions`
      )
      if (subRes.data.success) {
        setSubmissions(subRes.data.data)
      }
    } catch (err) {
      console.error('Error fetching submissions:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingSub) return
    setIsDeleting(true)
    try {
      const res = await apiClient.delete(
        `/forms/submissions/${deletingSub.submission_id}`
      )
      if (res.data.success) {
        setSubmissions((prev) =>
          prev.filter((s) => s.submission_id !== deletingSub.submission_id)
        )
        setDeletingSub(null)
      }
    } catch (err) {
      console.error('Delete error:', err)
      alert('Failed to delete submission')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleSort = (key: SortKey) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }

  const sortedAndFilteredSubmissions = useMemo(() => {
    let result = [...submissions]

    // Search filter
    if (searchQuery) {
      result = result.filter(
        (sub) =>
          (sub.patient_name || 'Anonymous')
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          (sub.patient_phone || '').includes(searchQuery)
      )
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date()
      const startOfDay = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      ).getTime()

      result = result.filter((sub) => {
        const subTime = new Date(sub.created_at).getTime()
        if (dateFilter === 'today') return subTime >= startOfDay
        if (dateFilter === '7d')
          return subTime >= now.getTime() - 7 * 24 * 60 * 60 * 1000
        if (dateFilter === '30d')
          return subTime >= now.getTime() - 30 * 24 * 60 * 60 * 1000
        return true
      })
    }

    // Sorting logic
    result.sort((a, b) => {
      let valA: any, valB: any

      if (sortConfig.key === 'patient_name') {
        valA = (a.patient_name || 'Anonymous').toLowerCase()
        valB = (b.patient_name || 'Anonymous').toLowerCase()
      } else if (sortConfig.key === 'created_at') {
        valA = new Date(a.created_at).getTime()
        valB = new Date(b.created_at).getTime()
      } else {
        // Sorting by dynamic response fields
        valA = a.responses?.[sortConfig.key] || ''
        valB = b.responses?.[sortConfig.key] || ''
        if (typeof valA === 'string') valA = valA.toLowerCase()
        if (typeof valB === 'string') valB = valB.toLowerCase()
      }

      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })

    return result
  }, [submissions, searchQuery, dateFilter, sortConfig])

  // Derived pagination
  const totalPages = Math.ceil(
    sortedAndFilteredSubmissions.length / itemsPerPage
  )
  const paginatedSubmissions = sortedAndFilteredSubmissions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const exportCSV = () => {
    if (!form || submissions.length === 0) return

    const headers = [
      'Patient',
      'Phone',
      'Submitted At',
      ...form.fields.map((f) => f.label),
    ]
    const rows = submissions.map((sub) => [
      sub.patient_name || 'Anonymous',
      sub.patient_phone || 'N/A',
      new Date(sub.created_at).toLocaleString(),
      ...form.fields.map((f) => {
        const val = sub.responses?.[f.id]
        return Array.isArray(val) ? val.join('; ') : val || ''
      }),
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map((r) => r.map((c) => `"${c}"`).join(',')),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute(
      'download',
      `submissions_${form.name.replace(/\s+/g, '_')}.csv`
    )
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const getSortIcon = (key: SortKey) => {
    if (sortConfig.key !== key)
      return <ArrowUpDown className="w-3 h-3 opacity-30" />
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-purple-500" />
    ) : (
      <ArrowDown className="w-3 h-3 text-purple-500" />
    )
  }

  // IDENTITY HELPERS - uses form.fields to map field IDs to labels
  const getSubmissionName = (sub: Submission) => {
    const officialName = sub.patient_name || 'Anonymous'
    if (officialName.toLowerCase() === 'anonymous' || !sub.patient_name) {
      // Find a field whose LABEL contains 'name'
      const nameField = form?.fields.find((f) =>
        f.label.toLowerCase().replace(/\s/g, '').includes('name')
      )
      if (nameField && sub.responses?.[nameField.id]) {
        return sub.responses[nameField.id]
      }
      return officialName
    }
    return officialName
  }

  const getSubmissionPhone = (sub: Submission) => {
    const officialPhone = sub.patient_phone
    if (!officialPhone || officialPhone === 'N/A' || officialPhone === null) {
      // Find a field whose LABEL contains 'phone' or 'mobile'
      const phoneField = form?.fields.find((f) => {
        const lbl = f.label.toLowerCase().replace(/\s/g, '')
        return (
          lbl.includes('phone') ||
          lbl.includes('mobile') ||
          lbl.includes('contact')
        )
      })
      if (phoneField && sub.responses?.[phoneField.id]) {
        return sub.responses[phoneField.id]
      }
      return 'N/A'
    }
    return officialPhone
  }

  // FORMAT DATE in local timezone (IST)
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }
  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }
  const formatFull = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-purple-600" />
        <p className="text-slate-500 font-medium animate-pulse">
          Loading responses...
        </p>
      </div>
    )
  }

  if (!form) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl shadow-sm">
        <p className="text-red-500 font-bold text-lg">
          Form not found or access denied.
        </p>
        <button
          onClick={() => router.back()}
          className="mt-4 px-4 py-2 text-blue-500 hover:underline"
        >
          Go Back
        </button>
      </div>
    )
  }

  return (
    <div
      className="space-y-6 animate-fadeIn pb-10"
      onClick={() => setActiveMenu(null)}
    >
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard/forms')}
            className="p-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm group"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-400 group-hover:-translate-x-1 transition-transform" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-6 h-6 text-purple-600" />
              {form.name} Responses
            </h1>
            <p className="text-sm text-slate-500 font-medium">
              Viewing {sortedAndFilteredSubmissions.length} of{' '}
              {submissions.length} total entries
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm font-bold text-xs uppercase tracking-widest"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-4 shadow-sm border border-slate-200/50 dark:border-slate-800 overflow-visible z-30 relative">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by client name or phone..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 transition-all outline-none dark:text-white"
            />
          </div>
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowFilters(!showFilters)
              }}
              className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all ${showFilters ? 'bg-purple-600 text-white border-purple-600 shadow-lg shadow-purple-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}
            >
              <Filter className="w-4 h-4" />
              {dateFilter === 'all' ? 'Time: All' : `Time: ${dateFilter}`}
              <ChevronDown
                className={`w-3 h-3 transition-transform ${showFilters ? 'rotate-180' : ''}`}
              />
            </button>

            {showFilters && (
              <div
                className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-700 py-2 z-[60] animate-slideDown"
                onClick={(e) => e.stopPropagation()}
              >
                {[
                  { id: 'all', label: 'All Time' },
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: 'Last 7 Days' },
                  { id: '30d', label: 'Last 30 Days' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setDateFilter(opt.id)
                      setShowFilters(false)
                      setCurrentPage(1)
                    }}
                    className={`w-full px-4 py-2 text-left text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${dateFilter === opt.id ? 'text-purple-600 bg-purple-50/50 dark:bg-purple-900/20' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-xl border border-slate-200/50 dark:border-slate-800 min-h-[500px] overflow-visible z-20 relative">
        <div className="overflow-x-auto rounded-[2.5rem] overflow-y-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                <th
                  onClick={() => handleSort('patient_name')}
                  className="px-6 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-700/30 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    Patient Details
                    {getSortIcon('patient_name')}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('created_at')}
                  className="px-6 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-700/30 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    Submitted At
                    {getSortIcon('created_at')}
                  </div>
                </th>
                {form.fields.slice(0, 3).map((field) => (
                  <th
                    key={field.id}
                    onClick={() => handleSort(field.id)}
                    className="px-6 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-700/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {field.label}
                      {getSortIcon(field.id)}
                    </div>
                  </th>
                ))}
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {paginatedSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={100} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <FileText className="w-12 h-12 mb-4 opacity-20" />
                      <p className="font-bold uppercase tracking-widest text-xs">
                        No responses found
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedSubmissions.map((sub, idx) => (
                  <tr
                    key={sub.submission_id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center border border-purple-100 dark:border-purple-500/20">
                          <User className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                          <p className="font-black text-slate-800 dark:text-white uppercase tracking-tight text-sm">
                            {getSubmissionName(sub)}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                            <Phone className="w-3 h-3" />{' '}
                            {getSubmissionPhone(sub)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                        <Calendar className="w-4 h-4 opacity-50" />
                        <div>
                          <p className="text-xs font-bold">
                            {formatDate(sub.created_at)}
                          </p>
                          <p className="text-[10px] font-black text-blue-500 opacity-80 flex items-center gap-1">
                            <Clock className="w-3 h-3" />{' '}
                            {formatTime(sub.created_at)}
                          </p>
                        </div>
                      </div>
                    </td>
                    {form.fields.slice(0, 3).map((field) => (
                      <td key={field.id} className="px-6 py-4">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 line-clamp-1 max-w-[200px]">
                          {Array.isArray(sub.responses?.[field.id])
                            ? sub.responses[field.id].join(', ')
                            : sub.responses?.[field.id] || (
                                <span className="opacity-30 italic">-</span>
                              )}
                        </p>
                      </td>
                    ))}
                    <td className="px-6 py-4 text-right">
                      <div className="relative inline-block text-left">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setActiveMenu(
                              activeMenu === sub.submission_id
                                ? null
                                : sub.submission_id
                            )
                          }}
                          className={`p-2 rounded-xl transition-all ${activeMenu === sub.submission_id ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600' : 'text-slate-400 hover:text-purple-600 hover:bg-purple-50'}`}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {activeMenu === sub.submission_id && (
                          <div
                            className={`absolute right-full mr-3 w-40 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-700 py-2 z-[70] animate-fadeIn ${
                              idx >= paginatedSubmissions.length - 2
                                ? 'bottom-0'
                                : 'top-0'
                            }`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => {
                                setViewingSub(sub)
                                setActiveMenu(null)
                              }}
                              className="w-full px-4 py-2 text-left flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                            >
                              <Eye className="w-4 h-4 text-blue-500" />
                              View Detail
                            </button>
                            <button
                              onClick={() => {
                                setDeletingSub(sub)
                                setActiveMenu(null)
                              }}
                              className="w-full px-4 py-2 text-left flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between z-10 relative rounded-b-[2.5rem]">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
              Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
              {Math.min(
                currentPage * itemsPerPage,
                sortedAndFilteredSubmissions.length
              )}{' '}
              of {sortedAndFilteredSubmissions.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg disabled:opacity-30 shadow-sm"
              >
                <ChevronLeft className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              </button>
              <div className="flex items-center gap-1 px-4 py-1.5 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg shadow-sm">
                <span className="text-xs font-black text-purple-600 uppercase tracking-widest">
                  {currentPage}
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mx-1">
                  /
                </span>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  {totalPages}
                </span>
              </div>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="p-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg disabled:opacity-30 shadow-sm"
              >
                <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* VIEW MODAL */}
      {viewingSub && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="p-6 border-b dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/20">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tight">
                    {getSubmissionName(viewingSub)}
                  </h3>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    Submitted on {formatFull(viewingSub.created_at)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingSub(null)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
              >
                <X className="w-6 h-6 text-slate-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {form.fields.map((field) => (
                  <div key={field.id} className="space-y-2 group">
                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest group-hover:text-purple-500 transition-colors">
                      {field.label}
                    </p>
                    <div className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-700 group-hover:border-purple-500/30 transition-all">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {viewingSub.responses?.[field.id] !== undefined ? (
                          Array.isArray(viewingSub.responses[field.id]) ? (
                            viewingSub.responses[field.id].join(', ')
                          ) : (
                            viewingSub.responses[field.id]
                          )
                        ) : (
                          <span className="text-slate-400 italic font-medium">
                            No response provided
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 bg-slate-50/50 dark:bg-slate-900/20 border-t dark:border-slate-700 flex justify-end">
              <button
                onClick={() => setViewingSub(null)}
                className="px-8 py-3 bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800 rounded-2xl text-xs font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingSub && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[110] p-4 animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl border border-red-100 dark:border-red-900/20 text-center space-y-6">
            <div className="w-20 h-20 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto ring-8 ring-red-50/50">
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tight">
                Are you sure?
              </h3>
              <p className="text-sm text-slate-500 mt-2">
                You are about to delete the entry for{' '}
                <span className="font-bold text-slate-800 dark:text-white">
                  {getSubmissionName(deletingSub)}
                </span>
                . This action cannot be undone.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <button
                disabled={isDeleting}
                onClick={() => setDeletingSub(null)}
                className="px-6 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
              >
                Cancel
              </button>
              <button
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-6 py-4 bg-red-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-700 shadow-lg shadow-red-500/20 transition-all flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Delete Permanently'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function FormSubmissionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
        </div>
      }
    >
      <FormSubmissionsContent />
    </Suspense>
  )
}
