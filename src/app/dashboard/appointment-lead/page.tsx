'use client'

import { useState, useEffect } from 'react'
import {
  CheckCircle,
  AlertTriangle,
  Calendar as CalendarIcon,
  RefreshCw,
  BarChart2,
  PhoneCall,
  Loader2,
  Search,
  Filter,
  Download,
  ChevronDown,
} from 'lucide-react'
import { leadsService, Campaign, CampaignStats } from '@/lib/leadsService'
import { useRouter } from 'next/navigation'
import { getStoredUserRole } from '@/lib/role'

export default function AppointmentLeadPage() {
  const router = useRouter()
  const [hasAccess, setHasAccess] = useState<boolean | null>(null)

  // Role-based access control - only agents can access this page
  useEffect(() => {
    const userRole = getStoredUserRole()
    if (userRole !== 'agent') {
      // Redirect to appropriate dashboard based on role
      if (userRole === 'owner') {
        router.push('/dashboard/owner-page')
      } else if (userRole === 'staff') {
        router.push('/dashboard/staff-dashboard')
      } else {
        router.push('/dashboard')
      }
    } else {
      setHasAccess(true)
    }
  }, [router])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [statsMap, setStatsMap] = useState<Record<string, CampaignStats>>({})
  const [isLoading, setIsLoading] = useState(true)

  // Global Leads State
  const [globalLeads, setGlobalLeads] = useState<any[]>([])
  const [globalTotal, setGlobalTotal] = useState(0)
  const [globalPage, setGlobalPage] = useState(1)
  const [isLeadsLoading, setIsLeadsLoading] = useState(false)
  const [globalFilter, setGlobalFilter] = useState({
    status: 'all',
    search: '',
  })

  // Export Modal State
  const [showExportModal, setShowExportModal] = useState(false)
  const [exportingCampaign, setExportingCampaign] = useState<Campaign | null>(
    null
  )
  const [exportFilters, setExportFilters] = useState({
    lead_quality: [] as string[],
    call_status: [] as string[],
    appointment_booked: 'any',
    date_from: '',
    date_to: '',
  })

  const loadData = async () => {
    setIsLoading(true)
    try {
      const data = await leadsService.getCampaigns()
      setCampaigns(data)

      // Fetch stats for all campaigns to show a dashboard override
      const statsPromises = data.map((c) =>
        leadsService
          .getCampaignStatistics(c.campaign_id)
          .then((s) => ({ id: c.campaign_id, stats: s }))
          .catch(() => null)
      )

      const results = await Promise.all(statsPromises)
      const newMap: Record<string, CampaignStats> = {}
      results.forEach((r) => {
        if (r) newMap[r.id] = r.stats
      })
      setStatsMap(newMap)
    } catch (err) {
      console.error('Failed to load campaigns', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Fetch Global Leads function
  const fetchGlobalLeads = async () => {
    setIsLeadsLoading(true)
    try {
      const res = await leadsService.getAllLeads(
        globalPage,
        50,
        globalFilter.status,
        globalFilter.search
      )
      setGlobalLeads(res.leads)
      setGlobalTotal(res.total)
    } catch (e) {
      console.error('Failed to fetch global leads', e)
    } finally {
      setIsLeadsLoading(false)
    }
  }

  // Fetch Global Leads on filter/page change
  useEffect(() => {
    const timeoutId = setTimeout(() => fetchGlobalLeads(), 300) // Simple debounce
    return () => clearTimeout(timeoutId)
  }, [globalPage, globalFilter])

  // Aggregated Stats
  const totalCampaigns = campaigns.length
  const activeCampaigns = campaigns.filter((c) => c.status === 'active').length
  // Calculate total calls made (completed + failed) across all campaigns
  const totalCallsMade = Object.values(statsMap).reduce((acc, curr) => {
    return acc + (curr.stats.completed || 0) + (curr.stats.failed || 0)
  }, 0)

  const handleManualClassification = async (leadId: string, score: string) => {
    let statusText = 'Awaiting Call'
    if (score === 'green') statusText = 'Real, reachable, valuable lead'
    else if (score === 'yellow') statusText = 'Correct contact'
    else if (score === 'red')
      statusText = 'Fake, wrong, disconnected, or invalid'

    try {
      await leadsService.updateLeadClassification(leadId, score, statusText)
      setGlobalLeads((prev) =>
        prev.map((l) =>
          l.lead_id === leadId
            ? { ...l, lead_score: score, lead_status: statusText }
            : l
        )
      )
    } catch (err) {
      console.error('Manual classification failed', err)
    }
  }

  // Show loading while checking access
  if (hasAccess === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // If no access, don't render (will redirect)
  if (!hasAccess) {
    return null
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 animate-fadeIn space-y-4 sm:space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 md:gap-6">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white mb-1 sm:mb-2 tracking-tight uppercase">
            Campaign Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium italic">
            Performance overview of your AI autonomous calling operations
          </p>
        </div>
        <button
          onClick={loadData}
          className="p-2 sm:p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-blue-600 hover:bg-blue-50 active:bg-blue-100 dark:hover:bg-slate-800 rounded-xl transition-all shadow-sm group self-start md:self-auto"
          title="Refresh Global Data"
        >
          <RefreshCw
            className={`w-4 h-4 sm:w-5 sm:h-5 group-hover:rotate-180 transition-transform duration-500 ${isLoading ? 'animate-spin text-blue-500' : ''}`}
          />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2.5rem] shadow-sm border border-slate-200/50 dark:border-slate-800 group hover:border-blue-500/30 transition-all">
          <div className="flex justify-between items-start mb-3 sm:mb-4 lg:mb-6">
            <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-xl sm:rounded-2xl bg-blue-500/5 flex items-center justify-center border border-blue-500/10 group-hover:scale-110 transition-transform">
              <PhoneCall className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Total Footprint
            </span>
          </div>
          <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 dark:text-white tracking-tighter">
            {totalCampaigns}
          </p>
          <p className="text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 mt-1 sm:mt-2 uppercase tracking-widest leading-relaxed">
            Active & Historical Campaigns
          </p>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2.5rem] shadow-sm border border-slate-200/50 dark:border-slate-800 group hover:border-emerald-500/30 transition-all">
          <div className="flex justify-between items-start mb-3 sm:mb-4 lg:mb-6">
            <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-xl sm:rounded-2xl bg-emerald-500/5 flex items-center justify-center border border-emerald-500/10 group-hover:scale-110 transition-transform">
              <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-[8px] sm:text-[9px] lg:text-[10px] font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10 px-2 sm:px-2.5 lg:px-3 py-0.5 sm:py-1 rounded-lg border border-emerald-100 dark:border-emerald-500/20">
              Operational
            </span>
          </div>
          <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 dark:text-white tracking-tighter">
            {activeCampaigns}
          </p>
          <p className="text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 mt-1 sm:mt-2 uppercase tracking-widest leading-relaxed">
            Live Processing Streams
          </p>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2.5rem] shadow-sm border border-slate-200/50 dark:border-slate-800 group hover:border-purple-500/30 transition-all">
          <div className="flex justify-between items-start mb-3 sm:mb-4 lg:mb-6">
            <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-xl sm:rounded-2xl bg-purple-500/5 flex items-center justify-center border border-purple-500/10 group-hover:scale-110 transition-transform">
              <BarChart2 className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <span className="text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Global Activity
            </span>
          </div>
          <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-purple-600 dark:text-purple-500 tracking-tighter">
            {totalCallsMade}
          </p>
          <p className="text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 mt-1 sm:mt-2 uppercase tracking-widest leading-relaxed">
            Cumulative Automated Dialouts
          </p>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl sm:rounded-[2.5rem] shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
        <div className="p-4 sm:p-6 lg:p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <h3 className="font-black text-slate-950 dark:text-white text-sm sm:text-base lg:text-lg uppercase tracking-tight">
            Campaign Intelligence
          </h3>
        </div>

        {isLoading && campaigns.length === 0 ? (
          <div className="p-12 sm:p-16 lg:p-24 text-center">
            <Loader2 className="w-8 h-8 sm:w-10 sm:h-10 animate-spin mx-auto mb-4 text-blue-500" />
            <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Synchronizing Campaign Data...
            </p>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-12 sm:p-16 lg:p-24 text-center flex flex-col items-center border-2 border-dashed border-slate-50 dark:border-slate-800/50 rounded-2xl sm:rounded-[2.5rem] m-4 sm:m-6 lg:m-8">
            <p className="text-xs sm:text-sm font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 sm:mb-6">
              No historical campaigns detected
            </p>
            <button
              onClick={() => router.push('/dashboard/appointment-qualifier')}
              className="px-6 sm:px-8 py-2.5 sm:py-3 bg-blue-600 text-white rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all"
            >
              Initialize Lead Flow
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                    Campaign Reference
                  </th>
                  <th className="px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                    Status
                  </th>
                  <th className="hidden sm:table-cell px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">
                    Queue
                  </th>
                  <th className="hidden md:table-cell px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest text-emerald-600 dark:text-emerald-500">
                    Success
                  </th>
                  <th className="hidden md:table-cell px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest text-red-600 dark:text-red-500">
                    Loss
                  </th>
                  <th className="px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest text-right">
                    Export
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {campaigns.map((campaign) => {
                  const s = statsMap[campaign.campaign_id]?.stats || {
                    pending: 0,
                    completed: 0,
                    failed: 0,
                  }
                  return (
                    <tr
                      key={campaign.campaign_id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group"
                    >
                      <td className="px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 rounded-lg bg-blue-500/5 flex items-center justify-center border border-blue-500/10">
                            <PhoneCall className="w-3 h-3 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4 text-blue-500" />
                          </div>
                          <div>
                            <p className="font-black text-slate-950 dark:text-white uppercase tracking-tight text-xs sm:text-sm">
                              {campaign.name}
                            </p>
                            <div className="text-[8px] sm:text-[9px] lg:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5 sm:mt-1 italic">
                              {new Date(
                                campaign.created_at
                              ).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5">
                        <span
                          className={`inline-flex items-center px-2 sm:px-3 lg:px-4 py-0.5 sm:py-1 rounded-lg text-[8px] sm:text-[9px] lg:text-[10px] font-black uppercase tracking-widest border
                          ${
                            campaign.status === 'active'
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'
                              : campaign.status === 'completed'
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 font-bold'
                                : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20'
                          }
                        `}
                        >
                          {campaign.status}
                        </span>
                      </td>
                      <td className="hidden sm:table-cell px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[10px] sm:text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">
                        {s.pending}
                      </td>
                      <td className="hidden md:table-cell px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[10px] sm:text-[11px] font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-widest font-black underline decoration-emerald-500/20 underline-offset-4">
                        {s.score_green ?? s.completed}
                      </td>
                      <td className="hidden md:table-cell px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-[10px] sm:text-[11px] font-black text-red-600 dark:text-red-500 uppercase tracking-widest font-black underline decoration-red-500/20 underline-offset-4">
                        {s.score_red ?? s.failed}
                      </td>
                      <td className="px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 text-right">
                        <button
                          onClick={() => {
                            setExportingCampaign(campaign)
                            setShowExportModal(true)
                          }}
                          className="p-2 sm:p-2.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl hover:bg-blue-100 active:bg-blue-200 dark:hover:bg-blue-500/20 transition-all border border-blue-100 dark:border-blue-500/20 group"
                          title="Export with filters"
                        >
                          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:scale-110 transition-transform" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Global Leads Table */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl sm:rounded-[2.5rem] shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
        <div className="p-4 sm:p-6 lg:p-8 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 sm:gap-6">
          <div className="w-full xl:w-auto">
            <h3 className="font-black text-slate-950 dark:text-white text-sm sm:text-base lg:text-lg uppercase tracking-tight">
              Global Leads Dataset
            </h3>

            {/* Classification Legend */}
            <div className="flex flex-wrap gap-2 sm:gap-3 lg:gap-4 mt-2 sm:mt-3 lg:mt-4">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]"></div>
                <span className="text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-widest">
                  Green: Real business Lead
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.3)]"></div>
                <span className="text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-widest">
                  Yellow: Correct Contact
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.3)]"></div>
                <span className="text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-widest">
                  Red: Invalid / Disconnected
                </span>
              </div>
            </div>

            <p className="text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1 sm:mt-2 italic">
              Cross-campaign lead intelligence monitoring
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 lg:gap-4 w-full xl:w-auto">
            {/* Search */}
            <div className="relative flex-1 xl:w-80">
              <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 dark:text-slate-600" />
              <input
                type="text"
                placeholder="Search phone or campaign..."
                className="w-full pl-9 sm:pl-12 pr-3 sm:pr-4 py-2 sm:py-2.5 lg:py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-[8px] sm:text-[9px] lg:text-[10px] font-black uppercase tracking-widest focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
                onChange={(e) =>
                  setGlobalFilter((prev) => ({
                    ...prev,
                    search: e.target.value,
                  }))
                }
              />
            </div>

            {/* Status Filter */}
            <div className="relative min-w-[140px] sm:min-w-[160px] lg:min-w-[180px]">
              <Filter className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 dark:text-slate-600" />
              <select
                className="w-full pl-9 sm:pl-12 pr-8 sm:pr-10 py-2 sm:py-2.5 lg:py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-[8px] sm:text-[9px] lg:text-[10px] font-black uppercase tracking-widest focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white appearance-none cursor-pointer"
                onChange={(e) =>
                  setGlobalFilter((prev) => ({
                    ...prev,
                    status: e.target.value,
                  }))
                }
                value={globalFilter.status}
              >
                <option value="all">Every Status</option>
                <option value="green">Real Business Lead</option>
                <option value="yellow">Correct Contact</option>
                <option value="red">Disconnected / Invalid</option>
                <option value="pending">Awaiting Call</option>
              </select>
            </div>

            <button
              onClick={() => fetchGlobalLeads()}
              disabled={isLeadsLoading}
              className="px-3 sm:px-4 py-2 sm:py-2.5 lg:py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[8px] sm:text-[9px] lg:text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-slate-700 transition-all flex items-center justify-center gap-1.5 sm:gap-2 group whitespace-nowrap shadow-sm"
            >
              <RefreshCw
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${isLeadsLoading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`}
              />
              <span className="hidden sm:inline">Refresh Telemetry</span>
              <span className="sm:hidden">Refresh</span>
            </button>
          </div>
        </div>

        {isLeadsLoading ? (
          <div className="p-24 text-center">
            <Loader2 className="w-10 h-10 animate-spin mx-auto mb-4 text-blue-500" />
            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Parsing Global Leads Dataset...
            </p>
          </div>
        ) : globalLeads.length === 0 ? (
          <div className="p-24 text-center">
            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest italic">
              No matching lead telemetry found
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto max-h-[65vh] overflow-y-auto no-scrollbar scroll-smooth">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shadow-sm">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest bg-slate-50 dark:bg-slate-900 whitespace-nowrap">
                      Protocol Address
                    </th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest bg-slate-50 dark:bg-slate-900 whitespace-nowrap">
                      Source Stream
                    </th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest bg-slate-50 dark:bg-slate-900 whitespace-nowrap">
                      Classification
                    </th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest bg-slate-50 dark:bg-slate-900 whitespace-nowrap">
                      Intelligent Summary
                    </th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest bg-slate-50 dark:bg-slate-900 whitespace-nowrap text-right">
                      Timestamp
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {globalLeads.map((lead: any) => (
                    <tr
                      key={lead.lead_id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group"
                    >
                      <td className="px-8 py-5">
                        <p className="font-black text-slate-950 dark:text-white uppercase tracking-tight">
                          {lead.phone_number}
                        </p>
                      </td>
                      <td className="px-8 py-5">
                        <span className="inline-block px-4 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg text-[10px] font-black uppercase tracking-widest italic border border-slate-200/50 dark:border-slate-700">
                          {lead.campaign_name}
                        </span>
                      </td>
                      <td className="px-8 py-5 whitespace-nowrap">
                        <div
                          className={`inline-flex items-center px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border shadow-sm transition-all
                        ${
                          lead.lead_score === 'green'
                            ? 'bg-emerald-50 dark:bg-emerald-400/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'
                            : lead.lead_score === 'red'
                              ? 'bg-red-50 dark:bg-red-400/10 text-red-600 dark:text-red-400 border-red-100 dark:border-red-500/20'
                              : lead.lead_score === 'yellow'
                                ? 'bg-amber-50 dark:bg-amber-400/10 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-500/20'
                                : 'bg-blue-50 dark:bg-blue-400/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20'
                        }
                      `}
                        >
                          {lead.lead_score === 'green'
                            ? 'Real Business Lead'
                            : lead.lead_score === 'yellow'
                              ? 'Correct Contact'
                              : lead.lead_score === 'red'
                                ? 'Disconnected / Invalid'
                                : lead.status === 'initiated'
                                  ? 'Calling...'
                                  : lead.status === 'ringing'
                                    ? 'Ringing...'
                                    : lead.status === 'failed'
                                      ? 'Call Failed'
                                      : lead.status === 'no-answer'
                                        ? 'No Answer'
                                        : lead.status === 'busy'
                                          ? 'Busy'
                                          : lead.status === 'voicemail'
                                            ? 'Voicemail'
                                            : lead.status &&
                                                lead.status !== 'unclassified'
                                              ? lead.status.replace(/_/g, ' ')
                                              : 'Awaiting Call'}
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <p
                          className="text-[11px] font-bold text-slate-500 dark:text-slate-500 max-w-xs truncate italic"
                          title={
                            lead.response_summary || 'No summary available'
                          }
                        >
                          {lead.response_summary || '---'}
                        </p>
                      </td>
                      <td className="px-8 py-5 text-right font-black text-slate-400 dark:text-slate-600 text-[10px] uppercase tracking-widest">
                        {new Date(lead.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            <div className="px-8 py-6 flex flex-col md:flex-row items-center justify-between border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40 backdrop-blur-md gap-6 md:gap-0">
              <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] text-center md:text-left mb-2 md:mb-0">
                Telemetry{' '}
                <span className="text-slate-950 dark:text-white font-black">
                  {(globalPage - 1) * 50 + 1}
                </span>{' '}
                to{' '}
                <span className="text-slate-950 dark:text-white font-black">
                  {Math.min(globalPage * 50, globalTotal)}
                </span>{' '}
                of{' '}
                <span className="text-slate-950 dark:text-white font-black">
                  {globalTotal}
                </span>{' '}
                signals
              </div>
              <div className="flex flex-col md:flex-row items-center gap-3 md:gap-4 w-full md:w-auto">
                <button
                  onClick={() => setGlobalPage((p) => Math.max(1, p - 1))}
                  disabled={globalPage === 1}
                  className="w-full md:w-auto px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  Previous
                </button>
                <div className="w-full md:w-auto px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] border border-blue-500/30 dark:border-blue-500/20 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)] min-w-[120px] text-center">
                  Page {globalPage}
                </div>
                <button
                  onClick={() => setGlobalPage((p) => p + 1)}
                  disabled={globalPage * 50 >= globalTotal}
                  className="w-full md:w-auto px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Export Modal */}
      {showExportModal && exportingCampaign && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-[2.5rem] p-5 sm:p-8 max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
            <h3 className="text-2xl font-black text-slate-950 dark:text-white uppercase tracking-tight mb-2">
              Export Campaign Results
            </h3>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-6 italic">
              {exportingCampaign?.name}
            </p>

            <div className="space-y-6">
              {/* Lead Quality Filter */}
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">
                  Lead Quality
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['green', 'yellow', 'red', 'unclassified'].map((quality) => (
                    <label
                      key={quality}
                      className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={exportFilters.lead_quality.includes(quality)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setExportFilters((f) => ({
                              ...f,
                              lead_quality: [...f.lead_quality, quality],
                            }))
                          } else {
                            setExportFilters((f) => ({
                              ...f,
                              lead_quality: f.lead_quality.filter(
                                (q) => q !== quality
                              ),
                            }))
                          }
                        }}
                        className="w-4 h-4 text-blue-600 rounded scale-50"
                      />
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 capitalize">
                        {quality}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Call Status Filter */}
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">
                  Call Status
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['completed', 'failed', 'pending', 'initiated'].map(
                    (status) => (
                      <label
                        key={status}
                        className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={exportFilters.call_status.includes(status)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setExportFilters((f) => ({
                                ...f,
                                call_status: [...f.call_status, status],
                              }))
                            } else {
                              setExportFilters((f) => ({
                                ...f,
                                call_status: f.call_status.filter(
                                  (s) => s !== status
                                ),
                              }))
                            }
                          }}
                          className="w-4 h-4 text-blue-600 rounded scale-50"
                        />
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 capitalize">
                          {status}
                        </span>
                      </label>
                    )
                  )}
                </div>
              </div>

              {/* Appointment Booked Filter */}
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">
                  Appointment Status
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  {[
                    { value: 'any', label: 'All' },
                    { value: 'yes', label: 'Booked Only' },
                    { value: 'no', label: 'Not Booked' },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700 flex-1"
                    >
                      <input
                        type="radio"
                        name="appointment_booked"
                        value={opt.value}
                        checked={exportFilters.appointment_booked === opt.value}
                        onChange={(e) =>
                          setExportFilters((f) => ({
                            ...f,
                            appointment_booked: e.target.value,
                          }))
                        }
                        className="w-4 h-4 text-blue-600 scale-50"
                      />
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {opt.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Date Range Filter */}
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">
                  Date Range
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 mb-2 uppercase">
                      From
                    </label>
                    <input
                      type="date"
                      value={exportFilters.date_from}
                      onChange={(e) =>
                        setExportFilters((f) => ({
                          ...f,
                          date_from: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 mb-2 uppercase">
                      To
                    </label>
                    <input
                      type="date"
                      value={exportFilters.date_to}
                      onChange={(e) =>
                        setExportFilters((f) => ({
                          ...f,
                          date_to: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 mt-8">
              <button
                onClick={() => {
                  setShowExportModal(false)
                  setExportingCampaign(null)
                }}
                className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    const params = new URLSearchParams()
                    if (exportFilters.lead_quality.length > 0) {
                      params.append(
                        'lead_quality',
                        exportFilters.lead_quality.join(',')
                      )
                    }
                    if (exportFilters.call_status.length > 0) {
                      params.append(
                        'call_status',
                        exportFilters.call_status.join(',')
                      )
                    }
                    if (exportFilters.appointment_booked !== 'any') {
                      params.append(
                        'appointment_booked',
                        exportFilters.appointment_booked
                      )
                    }
                    if (exportFilters.date_from)
                      params.append('date_from', exportFilters.date_from)
                    if (exportFilters.date_to)
                      params.append('date_to', exportFilters.date_to)

                    const API_BASE =
                      process.env.NEXT_PUBLIC_API_URL ||
                      'https://makayla-nonaromatic-claribel.ngrok-free.dev'
                    const token = localStorage.getItem('auth_token')

                    const response = await fetch(
                      `${API_BASE}/api/campaigns/${exportingCampaign?.campaign_id}/export?${params.toString()}`,
                      {
                        headers: {
                          Authorization: `Bearer ${token}`,
                          'ngrok-skip-browser-warning': 'true',
                        },
                      }
                    )

                    if (!response.ok) {
                      throw new Error('Failed to export CSV')
                    }

                    // Get the CSV content
                    const blob = await response.blob()

                    // Create download link
                    const url = window.URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = `${exportingCampaign?.name || 'campaign'}_export_${Date.now()}.csv`
                    document.body.appendChild(a)
                    a.click()
                    document.body.removeChild(a)
                    window.URL.revokeObjectURL(url)

                    setShowExportModal(false)
                    setExportingCampaign(null)
                    setExportFilters({
                      lead_quality: [],
                      call_status: [],
                      appointment_booked: 'any',
                      date_from: '',
                      date_to: '',
                    })
                  } catch (error) {
                    console.error('Export error:', error)
                    alert('Failed to export CSV. Please try again.')
                  }
                }}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest border border-blue-700 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
