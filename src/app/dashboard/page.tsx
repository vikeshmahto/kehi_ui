'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  PhoneCall,
  Calendar,
  CheckCircle,
  TrendingUp,
  Phone,
  Clock,
  Users,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import Link from 'next/link'
import { dashboardService } from '@/lib/api'
import TierLimitsCard from '@/components/dashboard/TierLimitsCard'

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)
  const [businessName, setBusinessName] = useState('')
  const [businessId, setBusinessId] = useState<string>('')

  const handleSync = async () => {
    try {
      setIsSyncing(true)
      const storedInfo = localStorage.getItem('business_info')
      if (storedInfo) {
        const business = JSON.parse(storedInfo)
        const bizId = business.id || business._id || business.business_id
        await dashboardService.syncCalls(bizId, 168) // Sync last 7 days

        // Refresh data instead of reloading the entire page (mobile-friendly)
        await loadDashboardData()
        setIsSyncing(false)
      }
    } catch (err) {
      console.error('Sync failed', err)
      alert('Failed to sync data. Please try again.')
      setIsSyncing(false)
    }
  }

  const [stats, setStats] = useState({
    callsToday: 0,
    callsChange: '+0%',
    appointmentsToday: 0,
    appointmentsChange: '+0%',
    totalPatients: 0,
    patientsChange: '+0%',
    avgCallDuration: '0m 0s',
    durationChange: '0%',
  })

  const [recentCalls, setRecentCalls] = useState<any[]>([])
  const [upcomingAppointments, setUpcomingAppointments] = useState<any[]>([])

  // Load dashboard data function (can be called on mount and after sync)
  const loadDashboardData = async () => {
    try {
      const storedInfo = localStorage.getItem('business_info')
      if (storedInfo) {
        const business = JSON.parse(storedInfo)
        const bizId = business.id || business._id || business.business_id
        setBusinessName(business.name || 'Your Business')
        setBusinessId(bizId)

        if (!bizId) {
          console.error('No business ID found:', business)
          return
        }

        // Fetch analytics for stats
        try {
          const analytics = await dashboardService.getAnalytics(bizId, '7d')
          const data = analytics?.summary || analytics || {}

          setStats({
            callsToday: data.total_calls || 0,
            callsChange: data.calls_change || '0%',
            appointmentsToday: data.appointments_booked || 0,
            appointmentsChange: data.appointments_change || '0%',
            totalPatients: data.total_patients || 0,
            patientsChange: data.patients_change || '0%',
            avgCallDuration: data.avg_call_duration_seconds
              ? `${Math.floor(data.avg_call_duration_seconds / 60)}m ${data.avg_call_duration_seconds % 60}s`
              : '0m 0s',
            durationChange: data.duration_change || '0%',
          })
        } catch (e) {
          console.log('Analytics API failed', e)
        }

        // Fetch recent calls
        try {
          const callsResponse = await dashboardService.getCalls(bizId, {
            limit: 4,
          })
          const calls = Array.isArray(callsResponse)
            ? callsResponse
            : (callsResponse as any)?.data ||
              (callsResponse as any)?.calls ||
              []

          if (Array.isArray(calls)) {
            setRecentCalls(
              calls.map((c: any) => ({
                id: c.id,
                // Prioritize patient_name from backend, then phone
                caller:
                  c.patient_name ||
                  c.phone_number ||
                  c.caller_phone ||
                  'Unknown Caller',
                time: c.started_at
                  ? formatTimeAgo(new Date(c.started_at))
                  : 'Unknown',
                outcome: mapOutcome(c.call_status || c.outcome),
                duration: formatDuration(
                  c.duration_seconds || c.call_duration || 0
                ),
              }))
            )
          }
        } catch (e) {
          console.log('Calls API failed', e)
        }

        // Fetch upcoming appointments
        try {
          const aptsResponse = await dashboardService.getAppointments(bizId)
          const apts = Array.isArray(aptsResponse)
            ? aptsResponse
            : (aptsResponse as any)?.data ||
              (aptsResponse as any)?.appointments ||
              []

          if (Array.isArray(apts)) {
            setUpcomingAppointments(
              apts.slice(0, 3).map((apt: any) => ({
                id: apt.id,
                // Prioritize patient_name from backend, then phone
                patient:
                  apt.patient_name ||
                  apt.phone_number ||
                  apt.patient_phone ||
                  'Unknown Patient',
                time: apt.scheduled_time
                  ? formatAppointmentTime(new Date(apt.scheduled_time))
                  : 'Unknown',
                reason:
                  apt.reason_for_visit ||
                  apt.reason ||
                  apt.service_name ||
                  'Appointment',
                status:
                  apt.status === 'confirmed' || apt.status === 'scheduled'
                    ? 'Confirmed'
                    : 'Pending',
              }))
            )
          }
        } catch (e) {
          console.log('Appointments API failed', e)
        }
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch dashboard data on mount
  useEffect(() => {
    loadDashboardData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Helper functions
  const formatTimeAgo = (date: Date): string => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 60) return `${diffMins} mins ago`
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)} hours ago`
    return `${Math.floor(diffMins / 1440)} days ago`
  }

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const formatAppointmentTime = (date: Date): string => {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const timeStr = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })

    if (date.toDateString() === today.toDateString()) {
      return timeStr
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow, ${timeStr}`
    }
    return (
      date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }) + `, ${timeStr}`
    )
  }

  const mapOutcome = (outcome: string): string => {
    const mapping: Record<string, string> = {
      booked: 'Booked',
      voicemail: 'Voicemail',
      transferred: 'Transferred',
      faq: 'FAQ',
    }
    return mapping[outcome?.toLowerCase()] || outcome || 'Unknown'
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight">
            Welcome Back{businessName ? `, ${businessName}` : ''}!
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium">
            Here's your business activity at a glance
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-2xl transition-all shadow-lg hover:shadow-blue-500/30 disabled:opacity-70 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95 duration-200"
          >
            <RefreshCw
              className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`}
            />
            <span className="font-bold text-sm">
              {isSyncing ? 'Syncing...' : 'Sync Data'}
            </span>
          </button>

          <div className="flex items-center gap-3 bg-white/50 dark:bg-slate-800/50 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Live Dashboard
            </span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Calls Today */}
        <div className="group relative overflow-hidden bg-card dark:bg-slate-900/40 backdrop-blur-xl rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
            <PhoneCall className="w-20 h-20 -rotate-12" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center border border-blue-100 dark:border-blue-800">
                <PhoneCall className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-green-50 dark:bg-green-900/20 text-xs font-bold text-green-600 dark:text-green-400 border border-green-100 dark:border-green-800">
                {stats.callsChange}
              </span>
            </div>
            <h3 className="text-4xl font-black text-slate-900 dark:text-white mb-1">
              {stats.callsToday}
            </h3>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Calls
            </p>
          </div>
        </div>

        {/* Appointments */}
        <div className="group relative overflow-hidden bg-card dark:bg-slate-900/40 backdrop-blur-xl rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
            <Calendar className="w-20 h-20 -rotate-12" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center border border-purple-100 dark:border-purple-800">
                <Calendar className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-green-50 dark:bg-green-900/20 text-xs font-bold text-green-600 dark:text-green-400 border border-green-100 dark:border-green-800">
                {stats.appointmentsChange}
              </span>
            </div>
            <h3 className="text-4xl font-black text-slate-900 dark:text-white mb-1">
              {stats.appointmentsToday}
            </h3>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Appointments
            </p>
          </div>
        </div>

        {/* Total Patients */}
        <div className="group relative overflow-hidden bg-card dark:bg-slate-900/40 backdrop-blur-xl rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
            <Users className="w-20 h-20 -rotate-12" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center border border-emerald-100 dark:border-emerald-800">
                <Users className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-green-50 dark:bg-green-900/20 text-xs font-bold text-green-600 dark:text-green-400 border border-green-100 dark:border-green-800">
                {stats.patientsChange}
              </span>
            </div>
            <h3 className="text-4xl font-black text-slate-900 dark:text-white mb-1">
              {stats.totalPatients}
            </h3>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Total Clients
            </p>
          </div>
        </div>

        {/* Avg Call Duration */}
        <div className="group relative overflow-hidden bg-card dark:bg-slate-900/40 backdrop-blur-xl rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
            <Clock className="w-20 h-20 -rotate-12" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center border border-orange-100 dark:border-orange-800">
                <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-900/20 text-xs font-bold text-red-600 dark:text-red-400 border border-red-100 dark:border-red-800">
                {stats.durationChange}
              </span>
            </div>
            <h3 className="text-4xl font-black text-slate-900 dark:text-white mb-1">
              {stats.avgCallDuration}
            </h3>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Avg Duration
            </p>
          </div>
        </div>
      </div>

      {/* Tier Limits */}
      {businessId && (
        <div className="animate-fadeIn">
          <TierLimitsCard businessId={businessId} />
        </div>
      )}

      {/* Two Column Layout */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Recent Calls */}
        <div className="bg-card dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200 dark:border-slate-800 shadow-sm w-[95%] mx-auto lg:w-full">
          <div className="flex flex-row items-center justify-between mb-8 gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Recent Activity
            </h2>
            <Link
              href="/dashboard/calls"
              className="px-3 sm:px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:scale-105 transition-transform whitespace-nowrap flex items-center justify-center"
            >
              View All
            </Link>
          </div>

          <div className="space-y-4">
            {recentCalls.map((call, index) => (
              <div
                key={call.id || index}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-all group gap-3 sm:gap-0"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-100/50 dark:bg-blue-900/20 flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                    <Phone className="w-6 h-6 text-blue-600 dark:text-blue-400 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {call.caller}
                    </p>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      {call.time} • {call.duration}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto mt-2 sm:mt-0">
                  <span
                    className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-widest border w-full sm:w-auto text-center ${
                      call.outcome === 'Booked'
                        ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-100 dark:border-green-800'
                        : call.outcome === 'Transferred'
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-800'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {call.outcome}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-card dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200 dark:border-slate-800 shadow-sm w-[95%] mx-auto lg:w-full">
          <div className="flex flex-row items-center justify-between mb-8 gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Timeline
            </h2>
            <Link
              href="/dashboard/appointments"
              className="px-3 sm:px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:scale-105 transition-transform whitespace-nowrap flex items-center justify-center"
            >
              Full Schedule
            </Link>
          </div>

          <div className="space-y-4">
            {upcomingAppointments.map((apt, index) => (
              <div
                key={apt.id || index}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-all group gap-3 sm:gap-0"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100/50 dark:bg-purple-900/20 flex items-center justify-center group-hover:bg-purple-600 transition-colors">
                    <Calendar className="w-6 h-6 text-purple-600 dark:text-purple-400 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {apt.patient}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {apt.time}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="w-full sm:w-auto mt-2 sm:mt-0">
                  <span
                    className={`block px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-widest border text-center ${
                      apt.status === 'Confirmed'
                        ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-100 dark:border-green-800'
                        : 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 border-yellow-100 dark:border-yellow-800'
                    }`}
                  >
                    {apt.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modern CTA Section */}
      <div className="relative group overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 rounded-[2.5rem] p-10 text-white shadow-2xl border border-white/10 transition-all duration-500 hover:shadow-blue-500/20">
        {/* Animated Background blobs */}
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-80 h-80 bg-white/10 rounded-full blur-[80px] group-hover:scale-110 transition-transform duration-700"></div>
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-80 h-80 bg-blue-400/20 rounded-full blur-[80px] group-hover:scale-110 transition-transform duration-700"></div>

        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-4xl font-black mb-4 flex items-center gap-4">
                <TrendingUp className="w-10 h-10" />
                Power Up Your Business
              </h2>
              <p className="text-lg text-blue-100 font-medium">
                Optimize your AI receptionist, add new services, or fine-tune
                your schedule to maximize efficiency and customer satisfaction.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/dashboard/ai-config"
                className="bg-white/20 hover:bg-white/30 backdrop-blur-xl px-6 py-4 rounded-2xl transition-all flex items-center gap-3 font-black uppercase tracking-wider text-sm border border-white/20 whitespace-nowrap"
              >
                <Phone className="w-5 h-5" />
                Configure AI
              </Link>
              <Link
                href="/dashboard/services"
                className="bg-white text-blue-700 hover:bg-blue-50 px-6 py-4 rounded-2xl transition-all flex items-center gap-3 font-black uppercase tracking-wider text-sm shadow-xl whitespace-nowrap"
              >
                <CheckCircle className="w-5 h-5" />
                Add Services
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
