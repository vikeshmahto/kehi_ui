'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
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

export default function FormSubmissionsPage() {
  const params = useParams()
  const router = useRouter()
  const formId = params.formId as string

  const [loading, setLoading] = useState(true)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [form, setForm] = useState<IntakeForm | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [businessId, setBusinessId] = useState<string | null>(null)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info')
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo)
        const bizId = business.id || business._id || business.business_id
        if (bizId) {
          setBusinessId(bizId)
          fetchData(bizId)
        }
      } catch (e) {
        console.error('Error parsing business info:', e)
      }
    }
  }, [formId])

  const fetchData = async (bizId: string) => {
    setLoading(true)
    try {
      // Fetch form details to get fields
      const formRes = await apiClient.get(`/forms/${formId}`)
      if (formRes.data.success) {
        setForm(formRes.data.data)
      }

      // Fetch submissions
      const subRes = await apiClient.get(
        `/businesses/${bizId}/forms/${formId}/submissions`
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

  const filteredSubmissions = useMemo(() => {
    return submissions.filter(
      (sub) =>
        (sub.patient_name || 'Anonymous')
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        (sub.patient_phone || '').includes(searchQuery)
    )
  }, [submissions, searchQuery])

  // Derived pagination
  const totalPages = Math.ceil(filteredSubmissions.length / itemsPerPage)
  const paginatedSubmissions = filteredSubmissions.slice(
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
    <div className="space-y-6 animate-fadeIn pb-10">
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
              Viewing {submissions.length} total entries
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
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-4 shadow-sm border border-slate-200/50 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Client name or phone..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 transition-all outline-none dark:text-white"
            />
          </div>
          <button className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 transition-all">
            <Filter className="w-4 h-4" />
            More Filters
          </button>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-xl border border-slate-200/50 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                  Patient Details
                </th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                  Submitted At
                </th>
                {form.fields.slice(0, 3).map((field) => (
                  <th
                    key={field.id}
                    className="px-6 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest"
                  >
                    {field.label}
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
                paginatedSubmissions.map((sub) => (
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
                            {sub.patient_name || 'Anonymous'}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                            <Phone className="w-3 h-3" />{' '}
                            {sub.patient_phone || 'N/A'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                        <Calendar className="w-4 h-4 opacity-50" />
                        <div>
                          <p className="text-xs font-bold">
                            {new Date(sub.created_at).toLocaleDateString(
                              undefined,
                              {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              }
                            )}
                          </p>
                          <p className="text-[10px] font-black text-blue-500 opacity-80 flex items-center gap-1">
                            <Clock className="w-3 h-3" />{' '}
                            {new Date(sub.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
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
                      <button className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-xl transition-all">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
              Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
              {Math.min(currentPage * itemsPerPage, filteredSubmissions.length)}{' '}
              of {filteredSubmissions.length}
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
    </div>
  )
}
