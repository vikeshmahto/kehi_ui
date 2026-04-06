'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  Calendar,
  Grid,
  List,
  Search,
  Eye,
  CheckCircle,
  X,
  Loader2,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Phone,
  Clock,
  User,
} from 'lucide-react'
import { dashboardService } from '@/lib/api'

interface Appointment {
  id: string
  patient: string
  phone: string
  email?: string
  date: string
  time: string
  duration: number
  reason: string
  symptoms?: string
  status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed' | 'No Show'
}

type SortKey = 'patient' | 'date' | 'status' | 'duration' | 'reason'
interface SortConfig {
  key: SortKey
  direction: 'asc' | 'desc'
}

const ITEMS_PER_PAGE = 10

export default function AppointmentsPage() {
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [canEdit, setCanEdit] = useState(false)

  // Sort & Pagination
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: 'date',
    direction: 'desc',
  })
  const [currentPage, setCurrentPage] = useState(1)

  // Delete modal
  const [deletingAppt, setDeletingAppt] = useState<Appointment | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const role = localStorage.getItem('user_role')
        const userInfoStr = localStorage.getItem('user_info')
        if (role === 'owner' || role === 'agent') {
          setCanEdit(true)
        } else if (role === 'staff' && userInfoStr) {
          try {
            const user = JSON.parse(userInfoStr)
            setCanEdit(!!user.permissions?.can_edit_appointments)
          } catch {
            setCanEdit(false)
          }
        }

        const storedInfo = localStorage.getItem('business_info')
        if (!storedInfo) return
        const business = JSON.parse(storedInfo)
        const bizId = business.id || business._id || business.business_id
        if (!bizId) return

        const response = await dashboardService.getAppointments(bizId)
        const data = Array.isArray(response)
          ? response
          : (response as any)?.data || (response as any)?.appointments || []

        if (Array.isArray(data)) {
          setAppointments(
            data.map((apt: any) => {
              const scheduledAt = apt.scheduled_time
                ? new Date(apt.scheduled_time)
                : null
              return {
                id: apt.appointment_id || apt.id,
                patient: apt.patient_name || 'Unknown',
                phone: apt.patient_phone || '',
                email: apt.patient_email,
                date: scheduledAt
                  ? scheduledAt.toISOString().split('T')[0]
                  : apt.date || '',
                time: scheduledAt
                  ? scheduledAt.toTimeString().slice(0, 5)
                  : apt.time || '',
                duration: apt.duration_minutes || 30,
                reason: apt.reason || apt.service_name || 'Appointment',
                symptoms: apt.symptoms,
                status: mapStatus(apt.status),
              }
            })
          )
        }
      } catch (err) {
        console.error('Failed to load appointments:', err)
        setAppointments([])
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

  const mapStatus = (status: string): Appointment['status'] => {
    const m: Record<string, Appointment['status']> = {
      scheduled: 'Pending',
      confirmed: 'Confirmed',
      cancelled: 'Cancelled',
      completed: 'Completed',
      no_show: 'No Show',
    }
    return m[status?.toLowerCase()] || 'Pending'
  }

  const handleConfirm = async (id: string) => {
    if (!canEdit) return
    try {
      await dashboardService.updateAppointmentStatus(id, 'confirmed')
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'Confirmed' } : a))
      )
      setSelectedAppointment(null)
    } catch {
      alert('Failed to confirm appointment')
    }
  }

  const handleNoShow = async (id: string) => {
    if (!canEdit) return
    if (!confirm('Mark this appointment as No Show?')) return
    try {
      await dashboardService.updateAppointmentStatus(id, 'no_show')
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'No Show' } : a))
      )
      setSelectedAppointment(null)
    } catch {
      alert('Failed to mark appointment as no show')
    }
  }

  const handleCancel = async (id: string) => {
    if (!canEdit) return
    if (!confirm('Cancel this appointment?')) return
    try {
      await dashboardService.cancelAppointment(id, 'Cancelled by user')
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'Cancelled' } : a))
      )
      setSelectedAppointment(null)
    } catch {
      alert('Failed to cancel appointment')
    }
  }

  const handleDelete = async () => {
    if (!deletingAppt) return
    setIsDeleting(true)
    try {
      await dashboardService.deleteAppointment(deletingAppt.id)
      setAppointments((prev) => prev.filter((a) => a.id !== deletingAppt.id))
      setDeletingAppt(null)
    } catch {
      alert('Failed to delete appointment')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleSort = (key: SortKey) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
    setCurrentPage(1)
  }

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortConfig.key !== col)
      return <ArrowUpDown className="w-3 h-3 opacity-30 ml-1 inline" />
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-blue-500 ml-1 inline" />
    ) : (
      <ArrowDown className="w-3 h-3 text-blue-500 ml-1 inline" />
    )
  }

  const sortedFiltered = useMemo(() => {
    let result = appointments.filter(
      (apt) =>
        apt.patient.toLowerCase().includes(searchQuery.toLowerCase()) ||
        apt.phone.includes(searchQuery) ||
        apt.reason.toLowerCase().includes(searchQuery.toLowerCase())
    )
    result = [...result].sort((a, b) => {
      let va: any, vb: any
      if (sortConfig.key === 'date') {
        va = new Date(`${a.date}T${a.time}`).getTime()
        vb = new Date(`${b.date}T${b.time}`).getTime()
      } else if (sortConfig.key === 'duration') {
        va = a.duration
        vb = b.duration
      } else {
        va = (a[sortConfig.key] || '').toLowerCase()
        vb = (b[sortConfig.key] || '').toLowerCase()
      }
      if (va < vb) return sortConfig.direction === 'asc' ? -1 : 1
      if (va > vb) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return result
  }, [appointments, searchQuery, sortConfig])

  const totalPages = Math.ceil(sortedFiltered.length / ITEMS_PER_PAGE)
  const paginated = sortedFiltered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'
      case 'Pending':
        return 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-500/20'
      case 'Cancelled':
        return 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-100 dark:border-red-500/20'
      case 'Completed':
        return 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20'
      case 'No Show':
        return 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-100 dark:border-orange-500/20'
      default:
        return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
    }
  }

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':')
    const h = parseInt(hours)
    return `${h % 12 || 12}:${minutes} ${h >= 12 ? 'PM' : 'AM'}`
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
        <p className="text-slate-500 font-medium animate-pulse">
          Loading appointments...
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 animate-fadeIn flex flex-col gap-5 sm:gap-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
            Appointments
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
            Monitor and manage bookings — {sortedFiltered.length} total
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 p-1.5 shadow-sm w-full md:w-auto md:min-w-[220px]">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wide transition-all ${viewMode === 'list' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'}`}
          >
            <List className="w-4 h-4" /> List
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wide transition-all ${viewMode === 'grid' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'}`}
          >
            <Grid className="w-4 h-4" /> Grid
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[1.5rem] sm:rounded-[2rem] p-3 sm:p-4 shadow-sm border border-slate-200/60 dark:border-slate-800">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setCurrentPage(1)
            }}
            placeholder="Search bookings by client name, phone, or reason..."
            className="w-full pl-11 sm:pl-14 pr-4 sm:pr-6 py-3.5 sm:py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-[11px] font-bold uppercase tracking-wide focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* List View */}
      {/* List View */}
      {viewMode === 'list' && (
        <div className="space-y-6">
          {/* Mobile minimal card list */}
          <div className="md:hidden space-y-3">
            {paginated.length === 0 ? (
              <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-12 text-center border border-slate-200/50 dark:border-slate-800">
                <Calendar className="w-12 h-12 text-slate-200 dark:text-slate-800 mx-auto mb-4" />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">
                  No appointments found
                </p>
              </div>
            ) : (
              paginated.map((apt) => (
                <div
                  key={apt.id}
                  onClick={() => setSelectedAppointment(apt)}
                  className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-4 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-4 active:scale-[0.98] transition-all"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-black text-slate-950 dark:text-white uppercase tracking-tight text-[13px] truncate">
                        {apt.patient}
                      </h3>
                      <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider border ${getStatusColor(apt.status)}`}>
                        {apt.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {formatTime(apt.time)}
                      </span>
                      <span>{formatDate(apt.date).split(',')[0]}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </div>
              ))
            )}
          </div>

          {/* Desktop minimal table view */}
          <div className="hidden md:block bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] shadow-sm border border-slate-200/50 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    {(
                      [
                        { key: 'patient', label: 'Patient' },
                        { key: 'date', label: 'Schedule' },
                        { key: 'reason', label: 'Service' },
                        { key: 'status', label: 'Status' },
                      ] as { key: SortKey; label: string }[]
                    ).map((col) => (
                      <th
                        key={col.key}
                        onClick={() => handleSort(col.key)}
                        className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-700/30 transition-colors select-none"
                      >
                        {col.label}
                        <SortIcon col={col.key} />
                      </th>
                    ))}
                    <th className="px-8 py-5 text-right text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {paginated.map((apt) => (
                    <tr
                      key={apt.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group"
                    >
                      <td className="px-8 py-5">
                        <p className="font-black text-slate-950 dark:text-white uppercase tracking-tight text-sm">
                          {apt.patient}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                          {apt.phone}
                        </p>
                      </td>
                      <td className="px-8 py-5">
                        <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">
                          {formatDate(apt.date)}
                        </p>
                        <p className="text-[10px] font-black text-blue-500 dark:text-blue-400 uppercase tracking-widest mt-0.5">
                          {formatTime(apt.time)} · {apt.duration} min
                        </p>
                      </td>
                      <td className="px-8 py-5">
                        <p className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest truncate max-w-[150px]">
                          {apt.reason}
                        </p>
                      </td>
                      <td className="px-8 py-5">
                        <span
                          className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${getStatusColor(apt.status)}`}
                        >
                          {apt.status}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedAppointment(apt)}
                            className="inline-flex items-center gap-2 px-5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 transition-all shadow-sm"
                          >
                            Details
                          </button>
                          {canEdit && (
                            <button
                              onClick={() => setDeletingAppt(apt)}
                              className="inline-flex items-center gap-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-[10px] font-black uppercase tracking-widest border border-red-100 dark:border-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/30 transition-all shadow-sm"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination for List View (Mobile & Desktop) */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest order-2 sm:order-1">
                Page {currentPage} of {totalPages} — {sortedFiltered.length} total
              </p>
              <div className="flex items-center gap-2 order-1 sm:order-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 sm:px-4 py-2 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Prev</span>
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                    const page = i + 1
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-9 h-9 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${currentPage === page ? 'bg-blue-600 text-white shadow-sm' : 'bg-white dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                      >
                        {page}
                      </button>
                    )
                  })}
                  {totalPages > 3 && <span className="text-slate-400 px-1">...</span>}
                </div>
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="p-2 sm:px-4 py-2 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Grid View */}
      {viewMode === 'grid' && (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {paginated.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-4" />
                <p className="text-slate-500 font-bold uppercase tracking-wider">
                  No appointments found
                </p>
              </div>
            ) : (
              paginated.map((apt) => (
                <div
                  key={apt.id}
                  className="group relative bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[1.75rem] sm:rounded-[2rem] p-5 sm:p-6 shadow-sm hover:shadow-lg transition-all border border-slate-200/50 dark:border-slate-800 hover:border-blue-500/30 overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-blue-500/5 dark:bg-blue-500/10 flex items-center justify-center border border-blue-500/10 dark:border-blue-500/20">
                      <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <span
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wide border ${getStatusColor(apt.status)}`}
                    >
                      {apt.status}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white uppercase tracking-tight mb-1 leading-tight">
                    {apt.patient}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-5 break-all">
                    {apt.phone}
                  </p>
                  <div className="space-y-2.5 mb-5">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />{' '}
                      {formatDate(apt.date)}
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />{' '}
                      {formatTime(apt.time)} · {apt.duration} min
                    </div>
                  </div>
                  <p className="text-[11px] font-black text-slate-900 dark:text-white mb-1 uppercase tracking-wide">
                    Reason:
                  </p>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-5 line-clamp-2 leading-6">
                    {apt.reason}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedAppointment(apt)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-xl font-bold uppercase tracking-wide hover:bg-blue-100 transition-all text-[11px]"
                    >
                      <Eye className="w-4 h-4" /> Details
                    </button>
                    {canEdit && (
                      <button
                        onClick={() => setDeletingAppt(apt)}
                        className="px-3.5 py-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl hover:bg-red-100 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-xl disabled:opacity-30 shadow-sm"
              >
                <ChevronLeft className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => (
                <button
                  key={i + 1}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`w-9 h-9 rounded-xl text-[10px] font-black transition-all ${currentPage === i + 1 ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-500 border dark:border-slate-700'}`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="p-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-xl disabled:opacity-30 shadow-sm"
              >
                <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] sm:rounded-[2.25rem] p-4 sm:p-8 w-[calc(100vw-1rem)] sm:w-full sm:max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs font-black text-blue-500 uppercase tracking-[0.28em] mb-1">
                  Appointment
                </p>
                <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-tight truncate">
                  {selectedAppointment.patient}
                </h3>
              </div>
              <button
                onClick={() => setSelectedAppointment(null)}
                className="shrink-0 h-10 w-10 sm:h-auto sm:w-auto sm:px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl hover:bg-slate-200 transition-all flex items-center justify-center gap-2 font-bold text-[10px] sm:text-xs uppercase tracking-wider"
                aria-label="Close appointment details"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">Close</span>
              </button>
            </div>
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 sm:p-5">
                  <p className="text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">
                    Status
                  </p>
                  <span
                    className={`inline-block px-3 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest border ${getStatusColor(selectedAppointment.status)}`}
                  >
                    {selectedAppointment.status}
                  </span>
                </div>
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 sm:p-5">
                  <p className="text-sm sm:text-base leading-relaxed text-slate-900 dark:text-white">
                    <span className="font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px] sm:text-xs mr-2">
                      Date:
                    </span>
                    <span className="font-bold">
                      {formatDate(selectedAppointment.date)}
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 sm:p-5">
                  <p className="text-sm sm:text-base leading-relaxed text-slate-900 dark:text-white">
                    <span className="font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px] sm:text-xs mr-2">
                      Time:
                    </span>
                    <span className="font-bold">
                      {formatTime(selectedAppointment.time)}
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 sm:p-5">
                  <p className="text-sm sm:text-base leading-relaxed text-slate-900 dark:text-white">
                    <span className="font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px] sm:text-xs mr-2">
                      Duration:
                    </span>
                    <span className="font-bold">
                      {selectedAppointment.duration} min
                    </span>
                  </p>
                </div>
                <div className="col-span-2 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 sm:p-5">
                  <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 break-all">
                    <span className="font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px] sm:text-xs mr-2">
                      Phone Number:
                    </span>
                    <span className="font-bold">
                      {selectedAppointment.phone || 'Not provided'}
                    </span>
                  </p>
                </div>
                {selectedAppointment.email && (
                  <div className="col-span-2 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 sm:p-5">
                    <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 break-all">
                      <span className="font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px] sm:text-xs mr-2">
                        Email:
                      </span>
                      <span className="font-bold">
                        {selectedAppointment.email}
                      </span>
                    </p>
                  </div>
                )}
              </div>
              <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5">
                <p className="text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                  Reason for Visit
                </p>
                <p className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-300 bg-white/70 dark:bg-slate-900/40 p-3 sm:p-4 rounded-2xl border border-slate-100 dark:border-slate-800 leading-relaxed break-words">
                  {selectedAppointment.reason}
                </p>
              </div>
              {selectedAppointment.symptoms && (
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5">
                  <p className="text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    Symptoms/Notes
                  </p>
                  <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 italic bg-white/70 dark:bg-slate-900/40 p-3 sm:p-4 rounded-2xl border border-slate-100 dark:border-slate-800 leading-relaxed break-words">
                    {selectedAppointment.symptoms}
                  </p>
                </div>
              )}
              {canEdit && (
                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => handleConfirm(selectedAppointment.id)}
                    className="min-w-0 flex items-center justify-center gap-2 px-3 sm:px-4 py-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 rounded-2xl font-black uppercase tracking-wide hover:bg-emerald-100 transition-all text-[10px] sm:text-xs leading-tight text-center"
                  >
                    <CheckCircle className="w-4 h-4" /> Confirm
                  </button>
                  <button
                    onClick={() => handleNoShow(selectedAppointment.id)}
                    className="min-w-0 flex items-center justify-center gap-2 px-3 sm:px-4 py-3 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 rounded-2xl font-black uppercase tracking-wide hover:bg-orange-100 transition-all text-[10px] sm:text-xs leading-tight text-center"
                  >
                    No Show
                  </button>
                  <button
                    onClick={() => handleCancel(selectedAppointment.id)}
                    className="min-w-0 flex items-center justify-center gap-2 px-3 sm:px-4 py-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-2xl font-black uppercase tracking-wide hover:bg-red-100 transition-all text-[10px] sm:text-xs leading-tight text-center"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setDeletingAppt(selectedAppointment)
                      setSelectedAppointment(null)
                    }}
                    className="min-w-0 flex items-center justify-center gap-2 px-3 sm:px-4 py-3 bg-slate-800 dark:bg-slate-700 text-white rounded-2xl font-black uppercase tracking-wide hover:bg-slate-900 transition-all text-[10px] sm:text-xs leading-tight text-center"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deletingAppt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl border border-red-100 dark:border-red-900/20 text-center space-y-6">
            <div className="w-20 h-20 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto ring-8 ring-red-50/50">
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tight">
                Delete Appointment?
              </h3>
              <p className="text-sm text-slate-500 mt-2">
                You are permanently deleting{' '}
                <span className="font-bold text-slate-800 dark:text-white">
                  {deletingAppt.patient}
                </span>
                's appointment on{' '}
                <span className="font-bold">
                  {formatDate(deletingAppt.date)}
                </span>
                . This cannot be undone.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <button
                disabled={isDeleting}
                onClick={() => setDeletingAppt(null)}
                className="px-6 py-4 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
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
                  <>
                    <Trash2 className="w-4 h-4" /> Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
