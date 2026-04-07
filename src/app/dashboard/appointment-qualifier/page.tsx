'use client'

import { useState, useEffect } from 'react'
import {
  Upload,
  FileUp,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Play,
  Trash2,
  BarChart2,
  RefreshCw,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react'
import { leadsService, Campaign, CampaignStats } from '@/lib/leadsService'
import { getStoredBusinessId } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { getStoredUserRole } from '@/lib/role'
import { Template, getTemplates } from '@/lib/templateService'
import { useToast } from '@/components/ui/ToastProvider'
import {
  requestFilePermissions,
  isNativePlatform,
  promptUserToEnablePermissions,
} from '@/lib/filePermissions'

export default function AppointmentQualifierPage() {
  const router = useRouter()
  const { showToast } = useToast()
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
  const [stats, setStats] = useState<Record<string, CampaignStats | null>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [templates, setTemplates] = useState<Template[]>([])
  const [selectedTemplateForCampaign, setSelectedTemplateForCampaign] =
    useState<Record<string, number>>({})
  const [selectedChannel, setSelectedChannel] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState<string>('')

  // Upload State
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [campaignName, setCampaignName] = useState('')
  const [csvPhase, setCsvPhase] = useState('Phase 1')

  // Leads Data View State
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    null
  )
  const [leadsData, setLeadsData] = useState<any[]>([])
  const [leadsLoading, setLeadsLoading] = useState(false)
  const [totalLeads, setTotalLeads] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [filters, setFilters] = useState({ search: '', status: 'all' })
  const [metadataKeys, setMetadataKeys] = useState<string[]>([]) // Dynamic columns

  // Load campaigns & templates on mount
  useEffect(() => {
    fetchCampaigns()
    fetchTemplates()
  }, [])

  const fetchTemplates = async () => {
    try {
      const data = await getTemplates({ isActive: true, limit: 100 })
      // Include both voice and sms templates so user can choose channel
      setTemplates(data.data || [])
    } catch (err) {
      console.error('Failed to load templates', err)
    }
  }

  // Fetch leads when campaign or filters change
  useEffect(() => {
    if (selectedCampaignId) {
      fetchLeads(selectedCampaignId)
    }
  }, [selectedCampaignId, currentPage, filters])

  const fetchCampaigns = async () => {
    try {
      setIsLoading(true)
      const data = await leadsService.getCampaigns()
      setCampaigns(data)
    } catch (err) {
      console.error('Failed to load campaigns', err)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchLeads = async (campaignId: string) => {
    setLeadsLoading(true)
    try {
      const data = await leadsService.getCampaignLeads(
        campaignId,
        currentPage,
        10,
        filters.status,
        filters.search
      )
      setLeadsData(data.leads)
      setTotalLeads(data.total)

      // Extract metadata keys for dynamic table headers from the first few rows
      if (data.leads.length > 0) {
        const keys = new Set<string>()
        const phoneVariations = [
          'phone',
          'phone_number',
          'phonenumber',
          'mobile',
          'cell',
          'contact_number',
          'phone number',
          'mobile number',
        ]

        data.leads.forEach((l: any) => {
          if (l.meta_data) {
            Object.keys(l.meta_data).forEach((k) => {
              const lowerK = k.toLowerCase().trim().replace(/['"]/g, '')
              if (!phoneVariations.includes(lowerK)) {
                keys.add(k)
              }
            })
          }
        })
        setMetadataKeys(Array.from(keys))
      }
    } catch (err) {
      console.error('Failed to load leads', err)
    } finally {
      setLeadsLoading(false)
    }
  }

  const handleManualClassification = async (leadId: string, score: string) => {
    let statusText = 'Awaiting Call'
    if (score === 'green') statusText = 'Real, reachable, valuable lead'
    else if (score === 'yellow') statusText = 'Correct contact'
    else if (score === 'red')
      statusText = 'Fake, wrong, disconnected, or invalid'

    try {
      await leadsService.updateLeadClassification(leadId, score, statusText)
      setLeadsData((prev) =>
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

  // Drag & Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files?.length > 0)
      validateAndSetFile(e.dataTransfer.files[0])
  }
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0])
    }
  }

  // Handle file picker click - request permissions first on mobile
  const handleFilePickerClick = async (
    e: React.MouseEvent<HTMLLabelElement>
  ) => {
    // Only check permissions on native platforms
    if (isNativePlatform()) {
      e.preventDefault() // Prevent default file picker from opening

      // Request permissions first
      const permissionResult = await requestFilePermissions()

      if (!permissionResult.granted) {
        setUploadError(
          permissionResult.message || 'File access permission required'
        )

        // Show detailed guidance
        showToast(promptUserToEnablePermissions(), 'error')
        return
      }

      // If permissions granted, trigger the file input
      const fileInput = document.getElementById(
        'file-upload'
      ) as HTMLInputElement
      if (fileInput) {
        fileInput.click()
      }
    }
    // On web, let the default behavior handle it
  }

  const validateAndSetFile = (file: File) => {
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      setUploadError('Please upload a valid CSV file.')
      return
    }
    setUploadError(null)
    setFile(file)
    if (!campaignName) setCampaignName(file.name.replace('.csv', ''))
  }

  const handleUpload = async () => {
    if (!file || !campaignName) return

    const businessId = getStoredBusinessId()
    if (!businessId) {
      setUploadError('Business ID not found directly. Please check your login.')
      return
    }

    setUploading(true)
    setUploadError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('name', campaignName)
      formData.append('business_id', businessId)
      formData.append('csv_phase', csvPhase)

      const res = await leadsService.uploadCampaign(formData)

      // Reset and refresh
      setFile(null)
      setCampaignName('')
      await fetchCampaigns()

      // Auto-select the new campaign to show its data immediately
      if (res.campaign_id) {
        // Corrected from res.campaignId to res.campaign_id based on typical API response
        setSelectedCampaignId(res.campaign_id)
      }
    } catch (err: any) {
      setUploadError(
        err.response?.data?.message || 'Upload failed. Please try again.'
      )
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        'Are you sure you want to delete this campaign? This cannot be undone.'
      )
    )
      return
    try {
      await leadsService.deleteCampaign(id)
      setCampaigns((prev) => prev.filter((c) => c.campaign_id !== id))
      if (selectedCampaignId === id) setSelectedCampaignId(null)
    } catch (err) {
      alert('Failed to delete campaign')
    }
  }

  const handleStart = async (id: string) => {
    try {
      const templateId = selectedTemplateForCampaign[id]
      await leadsService.startCampaign(id, templateId)
      showToast('Campaign started successfully!', 'success')
      fetchCampaigns()
    } catch (err: any) {
      showToast(
        err.response?.data?.error || 'Failed to start campaign',
        'error'
      )
    }
  }

  const toggleStats = async (id: string) => {
    if (stats[id]) {
      const newStats = { ...stats }
      delete newStats[id]
      setStats(newStats)
    } else {
      try {
        const data = await leadsService.getCampaignStatistics(id)
        setStats((prev) => ({ ...prev, [id]: data }))
      } catch (err) {
        console.error('Failed to fetch stats', err)
      }
    }
  }

  // Pagination Logic
  const totalPages = Math.ceil(totalLeads / 10)
  const handlePageChange = (p: number) => {
    if (p >= 1 && p <= totalPages) setCurrentPage(p)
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
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">
            Appointment Qualifier
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium italic">
            Upload lead CSVs and manage your appointment qualification campaigns
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white/50 dark:bg-slate-800/50 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
          <span className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest">
            System Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Section */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl sm:rounded-3xl p-3 sm:p-6 border border-slate-200/50 dark:border-slate-800 shadow-sm lg:sticky lg:top-8">
            <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white mb-3 sm:mb-6 flex items-center gap-2 sm:gap-3 tracking-tight uppercase">
              <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-blue-500/10 flex items-center justify-center">
                <FileUp className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-blue-500" />
              </div>
              <span className="text-sm sm:text-xl">New Campaign</span>
            </h2>

            {/* Inputs */}
            <div className="space-y-3 sm:space-y-6 mb-3 sm:mb-6">
              <div>
                <label className="block text-[9px] sm:text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 sm:mb-2 uppercase tracking-widest">
                  Campaign Name
                </label>
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="e.g. Summer Outreach"
                  className="w-full px-2.5 sm:px-4 py-2 sm:py-3 text-sm sm:text-base bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl sm:rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="block text-[9px] sm:text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 sm:mb-2 uppercase tracking-widest">
                  Phase Tag <span className="text-slate-400">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={csvPhase}
                  onChange={(e) => setCsvPhase(e.target.value)}
                  placeholder="e.g. Phase 1"
                  className="w-full px-2.5 sm:px-4 py-2 sm:py-3 text-sm sm:text-base bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl sm:rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Dropzone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl sm:rounded-[2rem] p-4 sm:p-8 text-center transition-all duration-300
                ${isDragging ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-500/10' : 'border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500/50 hover:bg-slate-50 dark:hover:bg-slate-800/30'}
                ${file ? 'bg-emerald-50 dark:bg-emerald-500/5 border-emerald-200 dark:border-emerald-500/30' : ''}
              `}
            >
              {file ? (
                <div className="space-y-1.5 sm:space-y-3">
                  <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-green-100 mx-auto flex items-center justify-center">
                    <CheckCircle className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-green-600" />
                  </div>
                  <div className="text-xs sm:text-sm">
                    <p className="font-semibold text-gray-900 truncate max-w-[160px] sm:max-w-[200px] mx-auto text-[11px] sm:text-sm">
                      {file.name}
                    </p>
                    <p className="text-[9px] sm:text-xs text-gray-500">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    onClick={() => setFile(null)}
                    className="text-[9px] sm:text-xs text-red-500 hover:text-red-700 underline active:text-red-800"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    accept=".csv"
                    onChange={handleFileSelect}
                  />
                  <label
                    htmlFor={isNativePlatform() ? undefined : 'file-upload'}
                    onClick={handleFilePickerClick}
                    className="cursor-pointer space-y-1 sm:space-y-2 block"
                  >
                    <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-blue-100 mx-auto flex items-center justify-center">
                      <Upload className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-blue-600" />
                    </div>
                    <div>
                      <span className="text-blue-600 font-semibold hover:underline text-[11px] sm:text-sm">
                        Click to upload
                      </span>
                      <p className="text-[9px] sm:text-xs text-gray-500">
                        or drag and drop CSV
                      </p>
                    </div>
                  </label>
                </>
              )}
            </div>

            {uploadError && (
              <div className="mt-2.5 sm:mt-4 p-2.5 sm:p-4 bg-red-50 dark:bg-red-500/10 rounded-xl sm:rounded-2xl flex items-center gap-1.5 sm:gap-3 text-[9px] sm:text-xs text-red-600 dark:text-red-400 border border-red-100 dark:border-red-500/20 font-bold uppercase tracking-tight">
                <AlertTriangle className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                {uploadError}
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={!file || !campaignName || uploading}
              className="mt-4 sm:mt-8 w-full py-2.5 sm:py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed text-white rounded-xl sm:rounded-2xl font-black uppercase tracking-widest text-[9px] sm:text-xs shadow-xl shadow-blue-500/30 transition-all flex items-center justify-center gap-1.5 sm:gap-3 group active:scale-95"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 sm:w-5 sm:h-5 animate-spin" />
                  <span className="hidden xs:inline">Processing...</span>
                  <span className="xs:hidden">...</span>
                </>
              ) : (
                <>
                  Create Campaign
                  <ChevronRight className="w-3.5 h-3.5 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Campaign List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white/70 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] shadow-sm border border-slate-200/50 dark:border-slate-800 overflow-hidden">
            <div className="p-8 border-b border-slate-100 dark:border-slate-800/50 flex justify-between items-center">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-xl uppercase tracking-tight">
                  Campaign History
                </h3>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 italic">
                  Manage your lead qualification workflows
                </p>
              </div>
              <button
                onClick={fetchCampaigns}
                className="p-3 bg-slate-50 dark:bg-slate-800/50 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all border border-slate-200 dark:border-slate-700"
                title="Refresh List"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            {isLoading && campaigns.length === 0 ? (
              <div className="p-12 text-center text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                <p>Loading campaigns...</p>
              </div>
            ) : campaigns.length === 0 ? (
              <div className="p-12 text-center text-gray-400">
                <FileUp className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                <p>No campaigns found.</p>
                <p className="text-sm">Upload a CSV to get started.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {campaigns.map((campaign) => (
                  <div
                    key={campaign.campaign_id}
                    className={`group transition-all ${selectedCampaignId === campaign.campaign_id ? 'bg-blue-50/30 dark:bg-blue-500/5 shadow-inner' : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/10'} `}
                  >
                    <div className="p-6 md:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
                      {/* Campaign Info */}
                      <div
                        className="flex-1 cursor-pointer"
                        onClick={() =>
                          setSelectedCampaignId(campaign.campaign_id)
                        }
                      >
                        <div className="flex items-center gap-4 mb-3">
                          <h4 className="font-black text-slate-950 dark:text-white text-lg tracking-tight uppercase break-words line-clamp-2">
                            {campaign.name.replace(/_/g, ' ')}
                          </h4>
                          <span
                            className={`inline-flex items-center justify-center px-3 py-3 rounded-lg text-[10px] font-black uppercase tracking-widest border translate-y-[1px]
                            ${
                              campaign.status === 'active'
                                ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/50'
                                : campaign.status === 'completed'
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                  : campaign.status === 'paused'
                                    ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/50'
                                    : 'bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800/50'
                            }
                          `}
                          >
                            {campaign.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                          <div className="flex items-center gap-1.5 bg-slate-100/50 dark:bg-slate-800/50 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                            Phase: {campaign.csv_phase || 'N/A'}
                          </div>
                          <span>
                            Created:{' '}
                            {new Date(campaign.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-3">
                        {campaign.status === 'pending' && (
                          <button
                            onClick={() => handleStart(campaign.campaign_id)}
                            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all hover:scale-105"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            Start
                          </button>
                        )}
                        <button
                          onClick={() => toggleStats(campaign.campaign_id)}
                          className={`p-3 rounded-xl transition-all border ${stats[campaign.campaign_id] ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800/50 text-slate-400 hover:text-blue-500 hover:border-blue-500/30 dark:border-slate-700'}`}
                          title="View Statistics"
                        >
                          <BarChart2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(campaign.campaign_id)}
                          className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all border border-red-100 dark:border-red-500/10"
                          title="Delete Campaign"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() =>
                            setSelectedCampaignId(campaign.campaign_id)
                          }
                          className={`px-5 py-2.5 rounded-xl font-black uppercase tracking-widest text-[10px] border transition-all ${selectedCampaignId === campaign.campaign_id ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-lg' : 'bg-white dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-blue-500'}`}
                        >
                          {selectedCampaignId === campaign.campaign_id
                            ? 'Active View'
                            : 'View Leads'}
                        </button>
                      </div>
                    </div>

                    {/* Stats View */}
                    {stats[campaign.campaign_id] && (
                      <div className="px-8 pb-8 pt-2 bg-slate-50/50 dark:bg-slate-800/20 border-t border-slate-100 dark:border-slate-800/50 animate-fadeIn">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                          <div className="bg-white dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:scale-110 transition-transform">
                              <RefreshCw className="w-12 h-12" />
                            </div>
                            <p className="text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-[0.2em] mb-1">
                              Pending
                            </p>
                            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
                              {stats[campaign.campaign_id]?.stats.pending || 0}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:scale-110 transition-transform">
                              <CheckCircle className="w-12 h-12" />
                            </div>
                            <p className="text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-[0.2em] mb-1">
                              Completed
                            </p>
                            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                              {stats[campaign.campaign_id]?.stats.completed ||
                                0}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:scale-110 transition-transform">
                              <AlertTriangle className="w-12 h-12 text-red-500" />
                            </div>
                            <p className="text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-[0.2em] mb-1">
                              Failed
                            </p>
                            <p className="text-2xl font-black text-red-600 dark:text-red-400">
                              {stats[campaign.campaign_id]?.stats.failed || 0}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Leads Table Section */}
      {selectedCampaignId && (
        <div className="mt-12 animate-slideUp">
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
            {/* Header & Filters */}
            <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800/50 flex flex-col gap-6">
              <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                <div>
                  <h3 className="font-black text-slate-950 dark:text-white text-xl uppercase tracking-tight">
                    Campaign Data
                  </h3>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 italic">
                    Global lead information for this campaign
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-6 w-full">
                {/* Selection Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 bg-slate-50/50 dark:bg-slate-800/20 rounded-[2rem] border border-slate-100 dark:border-slate-800/40">
                  {/* Channel Selector */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 ml-1 flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[8px]">
                        1
                      </span>
                      Choose Channel
                    </label>
                    <div className="relative">
                      <select
                        value={selectedChannel}
                        onChange={(e) => {
                          setSelectedChannel(e.target.value)
                          setSelectedCategory('')
                          if (selectedCampaignId) {
                            setSelectedTemplateForCampaign((prev) => {
                              const next = { ...prev }
                              delete next[selectedCampaignId]
                              return next
                            })
                          }
                        }}
                        className="w-full pl-5 pr-12 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 transition-all dark:text-white cursor-pointer"
                      >
                        <option value="">All Channels</option>
                        <option value="voice">Voice Call</option>
                        <option value="sms">SMS Text</option>
                        <option value="email">Email</option>
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none opacity-50" />
                    </div>
                  </div>

                  {/* Category Selector */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 ml-1 flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[8px]">
                        2
                      </span>
                      Select Category
                    </label>
                    <div className="relative">
                      <select
                        value={selectedCategory}
                        disabled={!selectedChannel}
                        onChange={(e) => {
                          setSelectedCategory(e.target.value)
                          if (selectedCampaignId) {
                            setSelectedTemplateForCampaign((prev) => {
                              const next = { ...prev }
                              delete next[selectedCampaignId]
                              return next
                            })
                          }
                        }}
                        className="w-full pl-5 pr-12 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 transition-all dark:text-white cursor-pointer disabled:opacity-50 disabled:bg-slate-50/50"
                      >
                        <option value="">
                          {selectedChannel
                            ? 'Choose Category'
                            : 'Pick Channel First'}
                        </option>
                        {Array.from(
                          new Set(
                            templates
                              .filter(
                                (t) =>
                                  !selectedChannel ||
                                  t.channel === selectedChannel
                              )
                              .map((t) => t.category)
                          )
                        ).map((cat) => (
                          <option key={cat} value={cat}>
                            {cat.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none opacity-50" />
                    </div>
                  </div>

                  {/* Template Selector */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 ml-1 flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[8px]">
                        3
                      </span>
                      Pick Template
                    </label>
                    <div className="relative">
                      <Play
                        className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${selectedCategory ? 'text-blue-500' : 'text-slate-400 opacity-20'}`}
                      />
                      <select
                        value={
                          selectedTemplateForCampaign[
                            selectedCampaignId || ''
                          ] || ''
                        }
                        disabled={!selectedCategory}
                        onChange={(e) =>
                          setSelectedTemplateForCampaign((prev) => ({
                            ...prev,
                            [selectedCampaignId || '']: parseInt(
                              e.target.value
                            ),
                          }))
                        }
                        className="w-full pl-11 pr-12 py-3 bg-blue-50/30 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-900/30 rounded-2xl text-[10px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all dark:text-white cursor-pointer disabled:opacity-50"
                      >
                        <option value="">
                          {selectedCategory
                            ? 'Default Message'
                            : 'Pick Category First'}
                        </option>
                        {templates
                          .filter(
                            (t) =>
                              t.channel === selectedChannel &&
                              t.category === selectedCategory
                          )
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none opacity-50" />
                    </div>
                  </div>
                </div>

                {/* Filter & Search Section */}
                <div className="flex flex-col md:flex-row gap-4 items-center">
                  <div className="relative flex-1 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      type="text"
                      placeholder="Search leads..."
                      value={filters.search}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          search: e.target.value,
                        }))
                      }
                      className="w-full pl-11 pr-5 py-3.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 transition-all dark:text-white outline-none"
                    />
                  </div>

                  <div className="relative min-w-[200px]">
                    <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <select
                      value={filters.status}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          status: e.target.value,
                        }))
                      }
                      className="w-full pl-11 pr-12 py-3.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 transition-all dark:text-white cursor-pointer"
                    >
                      <option value="all">Every Classification</option>
                      <option value="green">Real Business Lead</option>
                      <option value="yellow">Correct Contact</option>
                      <option value="red">Disconnected / Invalid</option>
                      <option value="pending">Awaiting Call</option>
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none opacity-50" />
                  </div>

                  <button
                    onClick={() =>
                      selectedCampaignId && fetchLeads(selectedCampaignId)
                    }
                    disabled={leadsLoading}
                    className="flex items-center gap-2 px-8 py-3.5 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-black/5 dark:shadow-white/5"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${leadsLoading ? 'animate-spin' : ''}`}
                    />
                    Refresh Results
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Table Content */}
          <div className="overflow-x-auto">
            {leadsLoading ? (
              <div className="p-20 flex flex-col justify-center items-center text-slate-400 dark:text-slate-600">
                <Loader2 className="w-10 h-10 animate-spin mb-4" />
                <p className="text-[10px] font-black uppercase tracking-widest">
                  Loading Leads...
                </p>
              </div>
            ) : leadsData.length === 0 ? (
              <div className="p-20 text-center text-slate-400 dark:text-slate-600">
                <Filter className="w-12 h-12 mx-auto mb-4 opacity-10" />
                <p className="text-[10px] font-black uppercase tracking-widest">
                  No entries match your search
                </p>
              </div>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                      Phone Number
                    </th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                      Classification
                    </th>
                    {metadataKeys.map((key) => (
                      <th
                        key={key}
                        className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap"
                      >
                        {key}
                      </th>
                    ))}
                    <th className="px-8 py-5 text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                      Timestamp
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {leadsData.map((lead: any, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group"
                    >
                      <td className="px-8 py-5 font-black text-slate-950 dark:text-white whitespace-nowrap group-hover:text-blue-600 transition-colors">
                        {lead.phone_number}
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
                      {metadataKeys.map((key) => (
                        <td
                          key={key}
                          className="px-8 py-5 text-sm font-bold text-slate-600 dark:text-slate-400 whitespace-nowrap"
                        >
                          {lead.meta_data?.[key] || '-'}
                        </td>
                      ))}
                      <td className="px-8 py-5 text-[10px] font-black text-slate-400 dark:text-slate-600 whitespace-nowrap uppercase tracking-widest">
                        {new Date(lead.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Footer / Pagination */}
          <div className="p-6 border-t border-slate-100 dark:border-slate-800/50 flex flex-col sm:flex-row items-center justify-between bg-slate-50/30 dark:bg-slate-800/10 gap-4">
            <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              Showing entries{' '}
              <span className="text-slate-900 dark:text-white">
                {(currentPage - 1) * 10 + 1}
              </span>{' '}
              to{' '}
              <span className="text-slate-900 dark:text-white">
                {Math.min(currentPage * 10, totalLeads)}
              </span>{' '}
              of{' '}
              <span className="text-slate-900 dark:text-white">
                {totalLeads}
              </span>
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto mt-4 sm:mt-0">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-3 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm w-full sm:w-auto flex justify-center"
              >
                <span className="sr-only sm:not-sr-only sm:mr-2">Previous</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[10px] font-black text-slate-900 dark:text-white uppercase tracking-widest px-2 whitespace-nowrap">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
                className="p-3 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm w-full sm:w-auto flex justify-center"
              >
                <span className="sr-only sm:not-sr-only sm:mr-2">Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
