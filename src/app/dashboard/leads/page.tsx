'use client';

import { useState, useEffect } from 'react';
import { Upload, FileUp, CheckCircle, AlertTriangle, Loader2, Play, Trash2, BarChart2, RefreshCw, Search, Filter, ChevronLeft, ChevronRight, Tag, Check, Plus, X, Users } from 'lucide-react';
import { leadsService, Campaign, CampaignStats } from '@/lib/leadsService';
import { getStoredBusinessId, apiClient } from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/components/ui/ToastProvider';

interface TagItem {
  tag_id: string;
  name: string;
  color: string;
}

interface SegmentItem {
  segment_id: string;
  name: string;
  patient_count: number;
}

export default function LeadsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState<Record<string, CampaignStats | null>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Upload State
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [campaignName, setCampaignName] = useState('');
  const [csvPhase, setCsvPhase] = useState('Phase 1');

  // Leads Data View State
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [leadsData, setLeadsData] = useState<any[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [totalLeads, setTotalLeads] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({ search: '', status: 'all' });
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedSegment, setSelectedSegment] = useState<string | null>(null);
  const [segments, setSegments] = useState<SegmentItem[]>([]);
  const [metadataKeys, setMetadataKeys] = useState<string[]>([]); // Dynamic columns

  // Load campaigns & tags on mount
  useEffect(() => {
    fetchCampaigns();
    fetchTags();
    fetchSegments();
  }, []);

  // Parse URL params for filters
  useEffect(() => {
    const tagParam = searchParams.get('tags');
    const segmentParam = searchParams.get('segment_id');

    if (tagParam) {
      setSelectedTags(tagParam.split(','));
    }
    if (segmentParam) {
      setSelectedSegment(segmentParam);
      // Auto-select "All Leads" if viewing a specific segment from Tags page
      if (!selectedCampaignId) setSelectedCampaignId('all');
    }
  }, [searchParams]);

  const [allTags, setAllTags] = useState<TagItem[]>([]);
  const [taggingLeadId, setTaggingLeadId] = useState<string | null>(null);

  const fetchTags = async () => {
    const bizId = getStoredBusinessId();
    if (!bizId) return;
    try {
      const res = await apiClient.get(`/businesses/${bizId}/tags`);
      if (res.data.success) setAllTags(res.data.data);
    } catch (err) {
      console.error('Failed to fetch tags', err);
    }
  };

  const fetchSegments = async () => {
    const bizId = getStoredBusinessId();
    if (!bizId) return;
    try {
      const res = await apiClient.get(`/businesses/${bizId}/segments`);
      if (res.data.success) setSegments(res.data.data);
    } catch (err) {
      console.error('Failed to fetch segments', err);
    }
  };

  const handleTagLead = async (leadId: string, tagId: string) => {
    try {
      await leadsService.tagLead(leadId, tagId);
      // Optional: Refresh leads to show the new tag if we store tags on lead object
      // For now, just show success
      setTaggingLeadId(null);
      alert('Lead tagged and promoted to patient successfully!');
    } catch (err) {
      console.error('Failed to tag lead', err);
      alert('Failed to tag lead');
    }
  };

  // Fetch leads when campaign or filters change
  useEffect(() => {
    if (selectedCampaignId) {
      fetchLeads(selectedCampaignId);
    }
  }, [selectedCampaignId, currentPage, filters, selectedTags, selectedSegment]);

  const fetchCampaigns = async () => {
    try {
      setIsLoading(true);
      const data = await leadsService.getCampaigns();
      setCampaigns(data);
    } catch (err) {
      console.error('Failed to load campaigns', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLeads = async (campaignId: string) => {
    setLeadsLoading(true);
    try {
      let data;
      if (campaignId === 'all') {
        data = await leadsService.getAllLeads(
          currentPage,
          10,
          filters.status,
          filters.search,
          selectedTags,
          selectedSegment || undefined
        );
      } else {
        data = await leadsService.getCampaignLeads(
          campaignId,
          currentPage,
          10,
          filters.status,
          filters.search,
          selectedTags,
          selectedSegment || undefined
        );
      }

      setLeadsData(data.leads);
      setTotalLeads(data.total);

      // Extract metadata keys for dynamic table headers from the first few rows
      if (data.leads.length > 0) {
        const keys = new Set<string>();
        const phoneVariations = ['phone', 'phone_number', 'phonenumber', 'mobile', 'cell', 'contact_number', 'phone number', 'mobile number'];

        data.leads.forEach((l: any) => {
          if (l.meta_data) {
            Object.keys(l.meta_data).forEach(k => {
              const lowerK = k.toLowerCase().trim().replace(/['"]/g, '');
              if (!phoneVariations.includes(lowerK)) {
                keys.add(k);
              }
            });
          }
        });
        setMetadataKeys(Array.from(keys));
      }
    } catch (err) {
      console.error('Failed to load leads', err);
    } finally {
      setLeadsLoading(false);
    }
  };

  // Drag & Drop Handlers
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length > 0) validateAndSetFile(e.dataTransfer.files[0]);
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      setUploadError('Please upload a valid CSV file.');
      return;
    }
    setUploadError(null);
    setFile(file);
    if (!campaignName) setCampaignName(file.name.replace('.csv', ''));
  };

  const handleUpload = async () => {
    if (!file || !campaignName) return;

    const businessId = getStoredBusinessId();
    if (!businessId) {
      setUploadError('Business ID not found directly. Please check your login.');
      return;
    }

    setUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', campaignName);
      formData.append('business_id', businessId);
      formData.append('csv_phase', csvPhase);

      const res = await leadsService.uploadCampaign(formData);

      // Reset and refresh
      setFile(null);
      setCampaignName('');
      await fetchCampaigns();

      // Auto-select the new campaign to show its data immediately
      if (res.campaign_id) { // Corrected from res.campaignId to res.campaign_id based on typical API response
        setSelectedCampaignId(res.campaign_id);
      }
    } catch (err: any) {
      setUploadError(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this campaign? This cannot be undone.')) return;
    try {
      await leadsService.deleteCampaign(id);
      setCampaigns(prev => prev.filter(c => c.campaign_id !== id));
      if (selectedCampaignId === id) setSelectedCampaignId(null);
    } catch (err) {
      alert('Failed to delete campaign');
    }
  };

  const handleStart = async (id: string) => {
    try {
      await leadsService.startCampaign(id);
      showToast('Campaign started successfully!', 'success');
      fetchCampaigns();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to start campaign', 'error');
    }
  };

  const toggleStats = async (id: string) => {
    if (stats[id]) {
      const newStats = { ...stats };
      delete newStats[id];
      setStats(newStats);
    } else {
      try {
        const data = await leadsService.getCampaignStatistics(id);
        setStats(prev => ({ ...prev, [id]: data }));
      } catch (err) {
        console.error('Failed to fetch stats', err);
      }
    }
  };

  // Pagination Logic
  const totalPages = Math.ceil(totalLeads / 10);
  const handlePageChange = (p: number) => {
    if (p >= 1 && p <= totalPages) setCurrentPage(p);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn pb-20 min-h-screen dark:bg-slate-950">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Lead Qualifier</h1>
        <p className="text-gray-600 dark:text-slate-400">Upload CSV leads to create campaigns. Manage and track their progress here.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Upload Section */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800 sticky top-8">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <FileUp className="w-5 h-5 text-blue-600" />
              New Campaign
            </h2>

            {/* Inputs */}
            <div className="space-y-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-400 mb-1">Campaign Name</label>
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="e.g. Summer Outreach"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-400 mb-1">Phase Tag (Optional)</label>
                <input
                  type="text"
                  value={csvPhase}
                  onChange={(e) => setCsvPhase(e.target.value)}
                  placeholder="e.g. Phase 1"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
              </div>
            </div>

            {/* Dropzone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-all
                ${isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-slate-700 hover:border-blue-300 hover:bg-gray-50 dark:hover:bg-slate-800/50'}
                ${file ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : ''}
              `}
            >
              {file ? (
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 mx-auto flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="text-sm">
                    <p className="font-semibold text-gray-900 dark:text-white truncate max-w-[200px] mx-auto">{file.name}</p>
                    <p className="text-xs text-gray-500 dark:text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button
                    onClick={() => setFile(null)}
                    className="text-xs text-red-500 hover:text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <input type="file" id="file-upload" className="hidden" accept=".csv" onChange={handleFileSelect} />
                  <label htmlFor="file-upload" className="cursor-pointer space-y-2 block">
                    <div className="w-10 h-10 rounded-full bg-blue-100 mx-auto flex items-center justify-center">
                      <Upload className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <span className="text-blue-600 font-semibold hover:underline text-sm">Click to upload</span>
                      <p className="text-xs text-gray-500">or drag and drop CSV</p>
                    </div>
                  </label>
                </>
              )}
            </div>

            {uploadError && (
              <div className="mt-3 p-3 bg-red-50 rounded-lg flex items-center gap-2 text-xs text-red-600">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {uploadError}
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={!file || !campaignName || uploading}
              className="mt-6 w-full py-2.5 bg-[#2463eb] hover:bg-[#1d4ed8] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold shadow-md transition-all flex items-center justify-center gap-2"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Create Campaign'
              )}
            </button>
          </div>
        </div>

        {/* Campaign List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-gray-900 dark:text-white text-base sm:text-lg">Your Campaigns</h3>
              <button
                onClick={fetchCampaigns}
                className="p-2 text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 active:bg-gray-200 rounded-full transition-colors"
                title="Refresh List"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {isLoading && campaigns.length === 0 ? (
              <div className="p-8 sm:p-12 text-center text-gray-400 dark:text-slate-500">
                <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin mx-auto mb-2" />
                <p className="text-sm sm:text-base">Loading campaigns...</p>
              </div>
            ) : campaigns.length === 0 ? (
              <div className="p-8 sm:p-12 text-center text-gray-400">
                <FileUp className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 text-gray-200" />
                <p className="text-sm sm:text-base">No campaigns found.</p>
                <p className="text-xs sm:text-sm">Upload a CSV to get started.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-800">
                {/* All Leads Option */}
                <div
                  onClick={() => setSelectedCampaignId('all')}
                  className={`group transition-all border-l-2 sm:border-l-4 cursor-pointer ${selectedCampaignId === 'all' ? 'border-l-purple-600 bg-purple-50/30 dark:bg-purple-900/10' : 'border-l-transparent hover:bg-gray-50 dark:hover:bg-slate-800/50'}`}
                >
                  <div className="p-4 sm:p-6 flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${selectedCampaignId === 'all' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className={`font-semibold ${selectedCampaignId === 'all' ? 'text-purple-700 dark:text-purple-400' : 'text-gray-900 dark:text-white'}`}>All Leads</h4>
                      <p className="text-xs text-gray-500 dark:text-slate-400">View all patients & leads</p>
                    </div>
                  </div>
                </div>

                {campaigns.map((campaign) => (
                  <div key={campaign.campaign_id} className={`group transition-all border-l-2 sm:border-l-4 ${selectedCampaignId === campaign.campaign_id ? 'border-l-blue-600 bg-blue-50/30 dark:bg-blue-900/10' : 'border-l-transparent hover:bg-gray-50 dark:hover:bg-slate-800/50'} `}>
                    <div className="p-4 sm:p-6 flex flex-col gap-3 sm:gap-4">

                      {/* Campaign Info */}
                      <div className="flex-1 cursor-pointer" onClick={() => setSelectedCampaignId(campaign.campaign_id)}>
                        <div className="flex items-start sm:items-center gap-2 sm:gap-3 mb-1 flex-wrap">
                          <h4 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base truncate max-w-[180px] sm:max-w-none">{campaign.name}</h4>
                          <span className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-medium border whitespace-nowrap
                            ${campaign.status === 'active' ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800' :
                              campaign.status === 'completed' ? 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-slate-700' :
                                campaign.status === 'paused' ? 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800' :
                                  'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800'
                            }
                          `}>
                            {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-[10px] sm:text-xs text-gray-500 dark:text-slate-400">
                          <span>Phase: {campaign.csv_phase || 'N/A'}</span>
                          <span className="hidden sm:inline">•</span>
                          <span>Created: {new Date(campaign.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        {campaign.status === 'pending' && (
                          <button
                            onClick={() => handleStart(campaign.campaign_id)}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-lg text-[10px] sm:text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
                          >
                            <Play className="w-3 h-3" />
                            <span className="hidden xs:inline">Start</span>
                          </button>
                        )}
                        <button
                          onClick={() => toggleStats(campaign.campaign_id)}
                          className={`p-2 rounded-lg transition-all active:scale-95 ${stats[campaign.campaign_id] ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50 active:bg-blue-100'}`}
                          title="View Statistics"
                        >
                          <BarChart2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(campaign.campaign_id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 active:bg-red-100 rounded-lg transition-all active:scale-95"
                          title="Delete Campaign"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setSelectedCampaignId(campaign.campaign_id)}
                          className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border transition-all active:scale-95 ${selectedCampaignId === campaign.campaign_id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}
                        >
                          {selectedCampaignId === campaign.campaign_id ? 'Viewing' : 'View'}
                        </button>
                      </div>
                    </div>

                    {/* Stats View */}
                    {stats[campaign.campaign_id] && (
                      <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-2 bg-gray-50/50 dark:bg-slate-800/30 border-t border-gray-100 dark:border-slate-800 animate-fadeIn">
                        <div className="grid grid-cols-3 gap-2 sm:gap-4">
                          <div className="bg-white dark:bg-slate-900 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
                            <p className="text-[9px] sm:text-xs text-gray-500 dark:text-slate-400 mb-0.5 sm:mb-1">Pending</p>
                            <p className="text-sm sm:text-lg font-bold text-blue-600 dark:text-blue-400">{stats[campaign.campaign_id]?.stats.pending || 0}</p>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
                            <p className="text-[9px] sm:text-xs text-gray-500 dark:text-slate-400 mb-0.5 sm:mb-1">Completed</p>
                            <p className="text-sm sm:text-lg font-bold text-green-600 dark:text-green-400">{stats[campaign.campaign_id]?.stats.completed || 0}</p>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
                            <p className="text-[9px] sm:text-xs text-gray-500 dark:text-slate-400 mb-0.5 sm:mb-1">Failed</p>
                            <p className="text-sm sm:text-lg font-bold text-red-600 dark:text-red-400">{stats[campaign.campaign_id]?.stats.failed || 0}</p>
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
        <div className="mt-8 animate-slideUp">
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            {/* Header & Filters */}
            <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Campaign Leads Data</h3>
                <p className="text-sm text-gray-500">Viewing data for selected campaign</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={filters.search}
                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm w-full sm:w-48 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Status Filter */}
                <div className="relative">
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                    className="pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>

                {/* Tags Filter */}
                <div className="relative">
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value && !selectedTags.includes(e.target.value)) {
                        setSelectedTags([...selectedTags, e.target.value]);
                      }
                    }}
                    className="pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[140px]"
                  >
                    <option value="">Filter Tags...</option>
                    {allTags.map(t => (
                      <option key={t.tag_id} value={t.tag_id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                {/* Segment Filter */}
                <div className="relative">
                  <select
                    value={selectedSegment || ''}
                    onChange={(e) => setSelectedSegment(e.target.value || null)}
                    className="pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[140px]"
                  >
                    <option value="">No Segment</option>
                    {segments.map(s => (
                      <option key={s.segment_id} value={s.segment_id}>{s.name} ({s.patient_count})</option>
                    ))}
                  </select>
                </div>

                {/* Clear Filters */}
                {(selectedTags.length > 0 || selectedSegment || filters.search || filters.status !== 'all') && (
                  <button
                    onClick={() => {
                      setFilters({ search: '', status: 'all' });
                      setSelectedTags([]);
                      setSelectedSegment(null);
                    }}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Clear All Filters"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Active Tags Display */}
            {selectedTags.length > 0 && (
              <div className="px-6 pb-4 flex flex-wrap gap-2">
                {selectedTags.map(tagId => {
                  const tag = allTags.find(t => t.tag_id === tagId);
                  if (!tag) return null;
                  return (
                    <span key={tagId} className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tag.color }} />
                      {tag.name}
                      <button onClick={() => setSelectedTags(prev => prev.filter(t => t !== tagId))} className="hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Table Content */}
            <div className="overflow-x-auto">
              {leadsLoading ? (
                <div className="p-12 flex justify-center items-center text-gray-400">
                  <Loader2 className="w-8 h-8 animate-spin mr-2" />
                  Loading leads...
                </div>
              ) : leadsData.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                  No leads found matching your criteria.
                </div>
              ) : (
                <table className="w-full text-left">
                  <thead className="bg-gray-50/50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800">
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">Phone Number</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">Status</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">Tags</th>
                      {metadataKeys.map(key => (
                        <th key={key} className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                          {key.charAt(0).toUpperCase() + key.slice(1)}
                        </th>
                      ))}
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">Created At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {leadsData.map((lead: any, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{lead.phone_number}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border
                                                ${lead.status === 'completed' ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800' :
                              lead.status === 'failed' ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800' :
                                'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-slate-700'}
                                            `}>
                            {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="relative">
                            <button
                              onClick={() => setTaggingLeadId(taggingLeadId === lead.lead_id ? null : lead.lead_id)}
                              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                            >
                              <Plus className="w-3 h-3" />
                              Add Tag
                            </button>

                            {taggingLeadId === lead.lead_id && (
                              <div className="absolute left-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-slate-800 py-2 z-50 animate-fadeIn">
                                <p className="px-3 py-1 text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">Select Tag</p>
                                <div className="max-h-48 overflow-y-auto">
                                  {allTags.length === 0 ? (
                                    <p className="px-3 py-2 text-xs text-gray-500 italic">No tags created yet</p>
                                  ) : (
                                    allTags.map(tag => (
                                      <button
                                        key={tag.tag_id}
                                        onClick={() => handleTagLead(lead.lead_id, tag.tag_id)}
                                        className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center gap-2 transition-colors"
                                      >
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: tag.color }} />
                                        <span className="text-sm text-gray-700">{tag.name}</span>
                                      </button>
                                    ))
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                        {metadataKeys.map(key => (
                          <td key={key} className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                            {lead.meta_data?.[key] || '-'}
                          </td>
                        ))}
                        <td className="px-6 py-4 text-xs text-gray-400 whitespace-nowrap">
                          {new Date(lead.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Footer / Pagination */}
            <div className="p-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between bg-gray-50/30 dark:bg-slate-800/10">
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Showing results <span className="font-medium text-gray-900 dark:text-white">{(currentPage - 1) * 10 + 1}</span> to <span className="font-medium text-gray-900 dark:text-white">{Math.min(currentPage * 10, totalLeads)}</span> of <span className="font-medium text-gray-900 dark:text-white">{totalLeads}</span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm border border-transparent hover:border-gray-200 dark:hover:border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-slate-400" />
                </button>
                <span className="text-sm font-medium text-gray-700 dark:text-slate-300 px-2">Page {currentPage}</span>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm border border-transparent hover:border-gray-200 dark:hover:border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight className="w-4 h-4 text-gray-600 dark:text-slate-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
