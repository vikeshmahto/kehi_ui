'use client'

import { useState, useEffect } from 'react'
import {
  Clock,
  Plus,
  Search,
  User,
  Calendar,
  AlertCircle,
  Bell,
  Trash2,
  Edit,
  Loader2,
  TrendingUp,
  X,
} from 'lucide-react'
import {
  getWaitlist,
  addToWaitlist,
  updateWaitlistEntry,
  removeFromWaitlist,
  notifyWaitlistMember,
  getWaitlistStats,
  WaitlistEntry,
  WaitlistStats,
} from '@/lib/waitlistService'

export default function WaitlistPage() {
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([])
  const [stats, setStats] = useState<WaitlistStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState<any>(null)

  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingEntry, setEditingEntry] = useState<WaitlistEntry | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState({
    patient_name: '',
    patient_phone: '',
    patient_email: '',
    preferred_date: '',
    preferred_time: '',
    preferred_time_range: 'any',
    service_requested: '',
    priority: 0,
    notes: '',
  })

  useEffect(() => {
    loadWaitlist()
    loadStats()
  }, [currentPage, searchQuery, filterStatus])

  const loadWaitlist = async () => {
    try {
      setIsLoading(true)
      const response = await getWaitlist({
        page: currentPage,
        limit: 10,
        status: filterStatus !== 'all' ? filterStatus : undefined,
        search: searchQuery || undefined,
        sortBy: 'priority',
        sortOrder: 'DESC',
      })
      setWaitlist(response.data)
      setPagination(response.pagination)
    } catch (error) {
      console.error('Failed to load waitlist:', error)
      setWaitlist([])
    } finally {
      setIsLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const data = await getWaitlistStats()
      setStats(data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const handleAddToWaitlist = async () => {
    try {
      setIsSubmitting(true)
      await addToWaitlist({
        patient_name: formData.patient_name,
        patient_phone: formData.patient_phone,
        patient_email: formData.patient_email,
        preferred_date: formData.preferred_date,
        preferred_time: formData.preferred_time || undefined,
        preferred_time_range: formData.preferred_time_range,
        service_requested: formData.service_requested,
        priority: formData.priority,
        notes: formData.notes || undefined,
      })
      setShowAddModal(false)
      resetForm()
      await loadWaitlist()
      await loadStats()
    } catch (error: any) {
      console.error('Failed to add to waitlist:', error)
      alert(error.response?.data?.error || 'Failed to add to waitlist')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateEntry = async () => {
    if (!editingEntry) return

    try {
      setIsSubmitting(true)
      await updateWaitlistEntry(editingEntry.id, {
        patient_name: formData.patient_name,
        patient_phone: formData.patient_phone,
        patient_email: formData.patient_email,
        preferred_date: formData.preferred_date,
        preferred_time: formData.preferred_time || undefined,
        preferred_time_range: formData.preferred_time_range,
        service_requested: formData.service_requested,
        priority: formData.priority,
        notes: formData.notes || undefined,
      })
      setShowEditModal(false)
      setEditingEntry(null)
      resetForm()
      await loadWaitlist()
    } catch (error: any) {
      console.error('Failed to update entry:', error)
      alert(error.response?.data?.error || 'Failed to update entry')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteEntry = async (id: number) => {
    if (!confirm('Remove this patient from the waitlist?')) return

    try {
      await removeFromWaitlist(id)
      await loadWaitlist()
      await loadStats()
    } catch (error: any) {
      console.error('Failed to remove entry:', error)
      alert(error.response?.data?.error || 'Failed to remove entry')
    }
  }

  const handleNotify = async (id: number) => {
    if (!confirm('Send notification to this patient?')) return

    try {
      await notifyWaitlistMember(id)
      await loadWaitlist()
    } catch (error: any) {
      console.error('Failed to send notification:', error)
      alert(error.response?.data?.error || 'Failed to send notification')
    }
  }

  const openEditModal = (entry: WaitlistEntry) => {
    setEditingEntry(entry)

    // Format date for input type="date" (YYYY-MM-DD)
    let formattedDate = ''
    if (entry.preferred_date) {
      formattedDate = new Date(entry.preferred_date).toISOString().split('T')[0]
    }

    setFormData({
      patient_name: entry.patient_name,
      patient_phone: entry.patient_phone,
      patient_email: entry.patient_email || '',
      preferred_date: formattedDate,
      preferred_time: entry.preferred_time || '',
      preferred_time_range: entry.preferred_time_range,
      service_requested: entry.service_requested,
      priority: entry.priority,
      notes: entry.notes || '',
    })
    setShowEditModal(true)
  }

  const resetForm = () => {
    setFormData({
      patient_name: '',
      patient_phone: '',
      patient_email: '',
      preferred_date: '',
      preferred_time: '',
      preferred_time_range: 'any',
      service_requested: '',
      priority: 0,
      notes: '',
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting':
        return 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20'
      case 'notified':
        return 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-500/20'
      case 'claimed':
        return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'
      case 'expired':
        return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
      case 'cancelled':
        return 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-100 dark:border-red-500/20'
      default:
        return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return null
    const [hours, minutes] = timeStr.split(':')
    const h = parseInt(hours)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const hour12 = h % 12 || 12
    return `${hour12}:${minutes} ${ampm}`
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">
            Waitlist
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium italic">
            Manage patients waiting for appointments
          </p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowAddModal(true)
          }}
          className="flex items-center gap-3 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs border border-blue-700 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
        >
          <Plus className="w-4 h-4" />
          Add to Waitlist
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-500/10 dark:to-blue-600/10 rounded-2xl p-6 border border-blue-200 dark:border-blue-500/20">
            <div className="flex items-center justify-between mb-2">
              <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
                {stats.total_waiting}
              </span>
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-blue-600/70 dark:text-blue-400/70">
              Waiting
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-500/10 dark:to-purple-600/10 rounded-2xl p-6 border border-purple-200 dark:border-purple-500/20">
            <div className="flex items-center justify-between mb-2">
              <Bell className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <span className="text-2xl font-black text-purple-600 dark:text-purple-400">
                {stats.total_notified}
              </span>
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-purple-600/70 dark:text-purple-400/70">
              Notified
            </p>
          </div>

          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-500/10 dark:to-emerald-600/10 rounded-2xl p-6 border border-emerald-200 dark:border-emerald-500/20">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {stats.claimed_today}
              </span>
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600/70 dark:text-emerald-400/70">
              Claimed Today
            </p>
          </div>

          <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-700 rounded-2xl p-6 border border-slate-200 dark:border-slate-600">
            <div className="flex items-center justify-between mb-2">
              <Calendar className="w-5 h-5 text-slate-600 dark:text-slate-400" />
              <span className="text-2xl font-black text-slate-600 dark:text-slate-400">
                {stats.avg_wait_hours ? Math.round(stats.avg_wait_hours) : 0}h
              </span>
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-600/70 dark:text-slate-400/70">
              Avg Wait Time
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-4 shadow-sm border border-slate-200/50 dark:border-slate-800">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or phone..."
              className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="waiting">Waiting</option>
            <option value="notified">Notified</option>
            <option value="claimed">Claimed</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Waitlist Table */}
      {isLoading ? (
        <div className="text-center py-24">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
          <p className="text-sm font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mt-4">
            Loading waitlist...
          </p>
        </div>
      ) : waitlist.length === 0 ? (
        <div className="text-center py-24 border-2 border-dashed border-slate-200 dark:border-slate-800/50 rounded-[2.5rem]">
          <Clock className="w-16 h-16 text-slate-200 dark:text-slate-800 mx-auto mb-6" />
          <p className="text-sm font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">
            No entries found
          </p>
          <p className="text-xs font-bold text-slate-300 dark:text-slate-700 italic mt-2">
            Add patients to the waitlist
          </p>
        </div>
      ) : (
        <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Patient
                  </th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Preferred Date
                  </th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Service
                  </th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Priority
                  </th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {waitlist.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {entry.patient_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                          {entry.patient_phone}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        {formatDate(entry.preferred_date)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {entry.preferred_time
                          ? formatTime(entry.preferred_time)
                          : entry.preferred_time_range}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-400 italic">
                        {entry.service_requested}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-lg text-[10px] font-black ${entry.priority > 5 ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                      >
                        {entry.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase border ${getStatusColor(entry.status)}`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {entry.status === 'waiting' && (
                          <button
                            onClick={() => handleNotify(entry.id)}
                            className="p-2 bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-500/20 transition-all"
                            title="Notify patient"
                          >
                            <Bell className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(entry)}
                          className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="p-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/20 transition-all"
                          title="Remove"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            Previous
          </button>
          <div className="px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] border border-blue-500/30 dark:border-blue-500/20 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400">
            Page {currentPage} of {pagination.totalPages}
          </div>
          <button
            onClick={() =>
              setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))
            }
            disabled={currentPage >= pagination.totalPages}
            className="px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            Next
          </button>
        </div>
      )}

      {/* Add/Edit Modal */}
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200 relative">
            <button
              onClick={() => {
                showAddModal ? setShowAddModal(false) : setShowEditModal(false)
                resetForm()
              }}
              className="absolute top-4 right-4 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-2xl font-black text-slate-950 dark:text-white uppercase tracking-tight mb-6 pr-12">
              {showEditModal ? 'Edit Entry' : 'Add to Waitlist'}
            </h3>

            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    value={formData.patient_name}
                    onChange={(e) =>
                      setFormData({ ...formData, patient_name: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    value={formData.patient_phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        patient_phone: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.patient_email}
                  onChange={(e) =>
                    setFormData({ ...formData, patient_email: e.target.value })
                  }
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    Preferred Date *
                  </label>
                  <input
                    type="date"
                    value={formData.preferred_date}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferred_date: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    Preferred Time
                  </label>
                  <input
                    type="time"
                    value={formData.preferred_time}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferred_time: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    Time Range
                  </label>
                  <select
                    value={formData.preferred_time_range}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferred_time_range: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  >
                    <option value="any">Any Time</option>
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    Priority (0-10)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        priority: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                  Service Requested *
                </label>
                <input
                  type="text"
                  value={formData.service_requested}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      service_requested: e.target.value,
                    })
                  }
                  placeholder="e.g., Adjustment, Consultation"
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white resize-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => {
                  showAddModal
                    ? setShowAddModal(false)
                    : setShowEditModal(false)
                  resetForm()
                }}
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={
                  showEditModal ? handleUpdateEntry : handleAddToWaitlist
                }
                disabled={
                  isSubmitting ||
                  !formData.patient_name ||
                  !formData.patient_phone ||
                  !formData.preferred_date ||
                  !formData.service_requested
                }
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest border border-blue-700 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Saving...' : showEditModal ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
