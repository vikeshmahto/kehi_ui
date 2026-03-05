'use client';

import { useState, useEffect } from 'react';
import { CheckCircle, AlertTriangle, Calendar as CalendarIcon, RefreshCw, BarChart2, PhoneCall, Loader2 } from 'lucide-react';
import { leadsService, Campaign, CampaignStats } from '@/lib/leadsService';
import { useRouter } from 'next/navigation';

export default function AppointmentSetterPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [statsMap, setStatsMap] = useState<Record<string, CampaignStats>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Global Leads State
  const [globalLeads, setGlobalLeads] = useState<any[]>([]);
  const [globalTotal, setGlobalTotal] = useState(0);
  const [globalPage, setGlobalPage] = useState(1);
  const [isLeadsLoading, setIsLeadsLoading] = useState(false);
  const [globalFilter, setGlobalFilter] = useState({ status: 'all', search: '' });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await leadsService.getCampaigns();
      setCampaigns(data);

      // Fetch stats for all campaigns to show a dashboard override
      const statsPromises = data.map(c =>
        leadsService.getCampaignStatistics(c.campaign_id)
          .then(s => ({ id: c.campaign_id, stats: s }))
          .catch(() => null)
      );

      const results = await Promise.all(statsPromises);
      const newMap: Record<string, CampaignStats> = {};
      results.forEach(r => {
        if (r) newMap[r.id] = r.stats;
      });
      setStatsMap(newMap);

    } catch (err) {
      console.error('Failed to load campaigns', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Fetch Global Leads on filter/page change
  useEffect(() => {
    const fetchGlobalLeads = async () => {
      setIsLeadsLoading(true);
      try {
        // Debounce search slightly in real app, but direct call here is fine for now
        const res = await leadsService.getAllLeads(globalPage, 50, globalFilter.status, globalFilter.search);
        setGlobalLeads(res.leads);
        setGlobalTotal(res.total);
      } catch (e) {
        console.error("Failed to fetch global leads", e);
      } finally {
        setIsLeadsLoading(false);
      }
    };
    const timeoutId = setTimeout(() => fetchGlobalLeads(), 300); // Simple debounce
    return () => clearTimeout(timeoutId);
  }, [globalPage, globalFilter]);

  // Aggregated Stats
  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter(c => c.status === 'active').length;
  // Calculate total calls made (completed + failed) across all campaigns
  const totalCallsMade = Object.values(statsMap).reduce((acc, curr) => {
    return acc + (curr.stats.completed || 0) + (curr.stats.failed || 0);
  }, 0);

  return (
    <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-screen dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Appointment Setter</h1>
          <p className="text-gray-600 dark:text-slate-400">Performance overview of your AI calling campaigns.</p>
        </div>
        <button
          onClick={loadData}
          className="p-2 text-gray-500 dark:text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-all"
          title="Refresh Results"
        >
          <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <PhoneCall className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{totalCampaigns}</p>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Total Campaigns</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <span className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase">Active</span>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{activeCampaigns}</p>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Running Campaigns</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
              <BarChart2 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{totalCallsMade}</p>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Total Calls Processed</p>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800">
          <h3 className="font-bold text-gray-900 dark:text-white text-lg">Campaign Performance</h3>
        </div>

        {isLoading && campaigns.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
            <p>Loading data...</p>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center">
            <p className="mb-4">No campaigns found.</p>
            <button
              onClick={() => router.push('/dashboard/leads')}
              className="text-blue-600 hover:underline text-sm font-semibold"
            >
              Create your first campaign
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50/50 dark:bg-slate-950/50 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Campaign Name</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Pending</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Completed</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Failed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaigns.map((campaign) => {
                  const s = statsMap[campaign.campaign_id]?.stats || { pending: 0, completed: 0, failed: 0 };
                  return (
                    <tr key={campaign.campaign_id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                        {campaign.name}
                        <div className="text-xs text-gray-400 dark:text-slate-500 font-normal mt-0.5">{new Date(campaign.created_at).toLocaleDateString()}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border
                          ${campaign.status === 'active' ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800' :
                            campaign.status === 'completed' ? 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-slate-700' :
                              'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800'}
                        `}>
                          {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-slate-400">{s.pending}</td>
                      <td className="px-6 py-4 text-green-600 dark:text-green-400 font-medium">{s.completed}</td>
                      <td className="px-6 py-4 text-red-600 dark:text-red-400 font-medium">{s.failed}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Global Leads Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white text-lg">Global Leads Data</h3>
            <p className="text-sm text-gray-500 dark:text-slate-400">View and manage leads across all campaigns.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search phone or campaign..."
                className="pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white w-full md:w-64"
                onChange={(e) => setGlobalFilter(prev => ({ ...prev, search: e.target.value }))}
              />
              <div className="absolute left-3 top-2.5 text-gray-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </div>
            </div>

            {/* Status Filter */}
            <select
              className="px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
              onChange={(e) => setGlobalFilter(prev => ({ ...prev, status: e.target.value }))}
              value={globalFilter.status}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="initiated">Initiated</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        {isLeadsLoading ? (
          <div className="p-12 text-center text-gray-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
            <p>Loading leads...</p>
          </div>
        ) : globalLeads.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p>No leads found matching your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50/50 dark:bg-slate-950/50 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Phone Number</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Campaign</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Summary / Response</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Created At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {globalLeads.map((lead: any) => (
                  <tr key={lead.lead_id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">{lead.phone_number}</td>
                    <td className="px-6 py-4 text-gray-600 dark:text-slate-300 font-medium bg-gray-50 dark:bg-slate-800 rounded-lg text-xs inline-block my-3 ml-4">{lead.campaign_name}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize
                          ${lead.status === 'completed' ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800' :
                          lead.status === 'failed' ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800' :
                            lead.status === 'initiated' ? 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800' :
                              'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800'}
                        `}>
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-slate-400 max-w-xs truncate" title={lead.response_summary || 'No summary'}>
                      {lead.response_summary || '-'}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-400 dark:text-slate-500">
                      {new Date(lead.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Pagination */}
            <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-slate-400">
                Showing {((globalPage - 1) * 50) + 1} to {Math.min(globalPage * 50, globalTotal)} of {globalTotal} results
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setGlobalPage(p => Math.max(1, p - 1))}
                  disabled={globalPage === 1}
                  className="px-3 py-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded text-sm dark:text-white disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Previous
                </button>
                <button
                  onClick={() => setGlobalPage(p => p + 1)}
                  disabled={globalPage * 50 >= globalTotal}
                  className="px-3 py-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded text-sm dark:text-white disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
