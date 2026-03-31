'use client'

import { useState, useEffect } from 'react'
import {
  Phone,
  Search,
  Filter,
  Download,
  Eye,
  PhoneCall,
  Clock,
  User,
  Loader2,
  CheckCircle,
  X,
} from 'lucide-react'
import { dashboardService } from '@/lib/api'
import { exportCSV } from '@/lib/csvExport'

interface Call {
  id: string
  caller: string
  callerName?: string
  time: string
  duration: string
  outcome: 'Booked' | 'Voicemail' | 'Transferred' | 'FAQ' | 'Failed'
  transcript?: string
  appointmentBooked?: boolean
}

export default function CallLogsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterOutcome, setFilterOutcome] = useState('all')
  const [selectedCall, setSelectedCall] = useState<Call | null>(null)
  const [calls, setCalls] = useState<Call[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isTranscriptExpanded, setIsTranscriptExpanded] = useState(false)

  const [pagination, setPagination] = useState<{
    total: number
    totalPages: number
  } | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  // Fetch calls on mount
  useEffect(() => {
    const loadCalls = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info')
        if (storedInfo) {
          const business = JSON.parse(storedInfo)
          const bizId = business.id || business._id || business.business_id

          if (!bizId) {
            console.error('No business ID found:', business)
            return
          }

          setIsLoading(true)
          const response = await dashboardService.getCalls(bizId, {
            limit: 10,
            page: currentPage,
            search: searchQuery || undefined,
          })

          // Handle new paginated response format
          let data = []

          if (response && response.calls && Array.isArray(response.calls)) {
            // New Format
            data = response.calls
            setPagination({
              total: response.pagination.total,
              totalPages: response.pagination.totalPages,
            })
          } else if (Array.isArray(response)) {
            // Old Format/Fallback
            data = response
          } else if ((response as any)?.data || (response as any)?.calls) {
            data = (response as any).data || (response as any).calls || []
          }

          if (Array.isArray(data)) {
            // Map API response to local format
            setCalls(
              data.map((c: any) => ({
                id: c.id,
                // Prioritize phone number for display
                caller: c.phone_number || c.caller_phone || '',
                // Prioritize patient name, then fallback
                callerName:
                  c.patient_name ||
                  c.caller_name ||
                  c.caller_phone ||
                  'Unknown Caller',
                time:
                  c.started_at || c.start_time
                    ? new Date(c.started_at || c.start_time).toLocaleString()
                    : 'Unknown',
                duration: formatDuration(
                  c.duration_seconds || c.call_duration || 0
                ),
                outcome: mapOutcome(c.outcome),
                transcript: c.transcript || c.summary,
                appointmentBooked: c.outcome === 'booked',
              }))
            )
          }
        }
      } catch (err) {
        console.error('Failed to load calls:', err)
        // Fallback to empty array
        setCalls([])
      } finally {
        setIsLoading(false)
      }
    }
    loadCalls()
  }, [searchQuery, currentPage])

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const mapOutcome = (outcome: string): Call['outcome'] => {
    const mapping: Record<string, Call['outcome']> = {
      booked: 'Booked',
      voicemail: 'Voicemail',
      transferred: 'Transferred',
      faq: 'FAQ',
      failed: 'Failed',
    }
    return mapping[outcome?.toLowerCase()] || 'FAQ'
  }

  const filteredCalls = calls.filter((call) => {
    const matchesSearch =
      call.caller.includes(searchQuery) ||
      call.callerName?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter =
      filterOutcome === 'all' || call.outcome === filterOutcome
    return matchesSearch && matchesFilter
  })

  const getOutcomeColor = (outcome: string) => {
    switch (outcome) {
      case 'Booked':
        return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'
      case 'Transferred':
        return 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20'
      case 'FAQ':
        return 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-500/20'
      case 'Voicemail':
        return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
      case 'Failed':
        return 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-100 dark:border-red-500/20'
      default:
        return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
    }
  }

  const handleExport = async () => {
    try {
      // Convert filtered calls to CSV
      const headers = [
        'Client Name',
        'Phone Number',
        'Call Timestamp',
        'Duration',
        'Outcome',
        'Transcript',
      ]
      const csvRows = [headers.join(',')]

      filteredCalls.forEach((call) => {
        const row = [
          `"${call.callerName || 'Unknown Caller'}"`,
          `"${call.caller}"`,
          `"${call.time}"`,
          `"${call.duration}"`,
          `"${call.outcome}"`,
          `"${(call.transcript || '').replace(/"/g, '""')}"`, // Escape quotes in transcript
        ]
        csvRows.push(row.join(','))
      })

      const csvContent = csvRows.join('\n')
      const today = new Date().toISOString().split('T')[0]

      // Use mobile-friendly export
      await exportCSV(csvContent, `call-logs-${today}`, (message, type) => {
        console.log(`[Export] ${type}: ${message}`)
        // You can add a toast notification here if you have a toast system
      })
    } catch (error) {
      console.error('[Export] Failed to export call logs:', error)
      alert('Failed to export call logs. Please try again.')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">
            Call logs
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium italic">
            Review conversations and outcomes handled by your AI agent
          </p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-3 px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
        >
          <Download className="w-5 h-5" />
          Export Dataset
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-4 shadow-sm border border-slate-200/50 dark:border-slate-800">
        <div className="grid md:grid-cols-2 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by phone, name or transcript..."
              className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
            />
          </div>

          {/* Filter by Outcome */}
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Filter className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
              <select
                value={filterOutcome}
                onChange={(e) => setFilterOutcome(e.target.value)}
                className="w-full pl-14 pr-10 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white cursor-pointer"
              >
                <option value="all">Global Outcomes</option>
                <option value="Booked">Confirmed Bookings</option>
                <option value="Transferred">Live Transfers</option>
                <option value="FAQ">AI Information Assistance</option>
                <option value="Voicemail">Voicemail Capture</option>
                <option value="Failed">Technical Failure</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Calls List */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                  Client Identity
                </th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                  Call Timestamp
                </th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                  Duration
                </th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                  Outcome
                </th>
                <th className="px-8 py-5 text-right text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                  Insight
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {filteredCalls.map((call) => (
                <tr
                  key={call.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group"
                >
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-blue-500/5 flex items-center justify-center border border-blue-500/10 group-hover:scale-110 transition-transform">
                        <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="font-black text-slate-950 dark:text-white uppercase tracking-tight">
                          {call.callerName || 'Unknown Caller'}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                          {call.caller}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2.5 text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      {call.time}
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className="text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                      {call.duration}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <span
                      className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${getOutcomeColor(call.outcome)}`}
                    >
                      {call.outcome}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <button
                      onClick={() => {
                        setSelectedCall(call)
                        setIsTranscriptExpanded(false)
                      }}
                      className="inline-flex items-center gap-2 px-6 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 transition-all hover:scale-105"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Record
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredCalls.length === 0 && (
            <div className="text-center py-24 border-2 border-dashed border-slate-50 dark:border-slate-800/50 rounded-[2.5rem] m-8">
              <PhoneCall className="w-16 h-16 text-slate-100 dark:text-slate-800 mx-auto mb-6" />
              <p className="text-sm font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">
                No matching call records found
              </p>
              <p className="text-xs font-bold text-slate-300 dark:text-slate-700 italic mt-2">
                Historical data may still be processing
              </p>
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        <div className="px-8 py-6 flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40 backdrop-blur-md gap-6">
          <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] text-center sm:text-left">
            Found{' '}
            <span className="text-slate-900 dark:text-white">
              {calls.length}
            </span>{' '}
            datasets in{' '}
            <span className="text-slate-900 dark:text-white">
              {pagination?.total || 0}
            </span>{' '}
            logs
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto justify-center">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-full sm:w-auto px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm flex justify-center"
            >
              Previous
            </button>
            <div className="px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] border border-blue-500/30 dark:border-blue-500/20 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)] min-w-[120px] text-center whitespace-nowrap">
              Page {currentPage} of {pagination?.totalPages || 1}
            </div>
            <button
              onClick={() =>
                setCurrentPage((p) =>
                  Math.min(pagination?.totalPages || 1, p + 1)
                )
              }
              disabled={currentPage >= (pagination?.totalPages || 1)}
              className="w-full sm:w-auto px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm flex justify-center"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Call Detail Modal */}
      {selectedCall && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200 relative">
            <button
              onClick={() => setSelectedCall(null)}
              className="absolute top-6 right-6 p-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="mb-8">
              <h3 className="text-2xl font-black text-slate-950 dark:text-white uppercase tracking-tight">
                Call Insight
              </h3>
            </div>

            <div className="space-y-8">
              {/* Caller Info */}
              <div className="grid md:grid-cols-2 gap-8 p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                    Subject
                  </p>
                  <p className="text-xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
                    {selectedCall.callerName || 'Unknown Identity'}
                  </p>
                  <p className="text-xs font-bold text-blue-600 dark:text-blue-400 mt-1">
                    {selectedCall.caller}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                    Operation Result
                  </p>
                  <span
                    className={`inline-block px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border ${getOutcomeColor(selectedCall.outcome)}`}
                  >
                    {selectedCall.outcome}
                  </span>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                    Session Start
                  </p>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300 italic">
                    {selectedCall.time}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                    Duration
                  </p>
                  <p className="text-sm font-black text-slate-900 dark:text-slate-100 uppercase tracking-widest">
                    {selectedCall.duration}
                  </p>
                </div>
              </div>

              {/* Transcript */}
              {selectedCall.transcript && (
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">
                    Communication Log
                  </p>
                  <div className="bg-slate-50 dark:bg-slate-950/50 rounded-3xl p-6 border border-slate-100 dark:border-slate-800">
                    <p className="text-sm text-slate-700 dark:text-slate-400 leading-relaxed font-semibold italic">
                      {isTranscriptExpanded ||
                      selectedCall.transcript.length <= 200
                        ? selectedCall.transcript
                        : `${selectedCall.transcript.substring(0, 200)}...`}
                    </p>
                    {selectedCall.transcript.length > 200 && (
                      <button
                        onClick={() =>
                          setIsTranscriptExpanded(!isTranscriptExpanded)
                        }
                        className="mt-4 px-6 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                      >
                        {isTranscriptExpanded ? 'See Less' : 'See More'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Appointment Info */}
              {selectedCall.appointmentBooked && (
                <div className="bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 rounded-3xl p-6 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                    <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-[11px] font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest">
                      Appointment Confirmed
                    </p>
                    <p className="text-[10px] font-bold text-emerald-600/70 dark:text-emerald-500/60 uppercase tracking-tight mt-0.5">
                      Automated conversion successful via AI Agent
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
