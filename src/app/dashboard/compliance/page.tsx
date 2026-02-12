'use client';

import { useState, useEffect } from 'react';
import { Shield, Save, History, AlertTriangle, CheckCircle, Clock, MapPin, Loader2, Info } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface ComplianceRules {
  rule_id: string;
  max_calls_per_lead_day: number;
  max_calls_per_lead_week: number;
  allowed_start_time: string;
  allowed_end_time: string;
  respect_lead_timezone: boolean;
  is_active: boolean;
  state_rules: any;
}

interface ComplianceLog {
  log_id: string;
  lead_id: string;
  lead_name: string;
  phone_number: string;
  action: string;
  reason: string;
  details: any;
  created_at: string;
}

interface ComplianceStats {
  total_checks: string;
  total_blocked: string;
  total_allowed: string;
  dnc_blocks: string;
  hour_blocks: string;
  freq_blocks: string;
}

export default function CompliancePage() {
  const [loading, setLoading] = useState(true);
  const [rules, setRules] = useState<ComplianceRules | null>(null);
  const [logs, setLogs] = useState<ComplianceLog[]>([]);
  const [stats, setStats] = useState<ComplianceStats | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'rules' | 'logs'>('rules');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadData(bizId);
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
    setLoading(false);
  }, []);

  const loadData = async (bizId: string) => {
    try {
      const [rulesRes, logsRes, statsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/compliance/rules`),
        apiClient.get(`/businesses/${bizId}/compliance/logs`),
        apiClient.get(`/businesses/${bizId}/compliance/stats`)
      ]);
      if (rulesRes.data.success) setRules(rulesRes.data.data);
      if (logsRes.data.success) setLogs(logsRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handleUpdateRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rules || !businessId) return;
    try {
      setSaving(true);
      await apiClient.patch(`/businesses/${businessId}/compliance/rules`, rules);
      loadData(businessId);
    } catch (err) {
      console.error('Update error:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <Shield className="w-7 h-7 text-indigo-600" />
          Dialing Rules & Compliance
        </h1>
        <p className="text-slate-500 dark:text-slate-400">Manage TCPA compliance and automated dialing restrictions</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p className="text-xs text-slate-400 uppercase font-semibold">Total Checks</p>
            <p className="text-2xl font-bold text-slate-700 dark:text-white">{stats.total_checks}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p className="text-xs text-red-400 uppercase font-semibold">Blocked</p>
            <p className="text-2xl font-bold text-red-600">{stats.total_blocked}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p className="text-xs text-slate-400 uppercase font-semibold">DNC Hits</p>
            <p className="text-2xl font-bold text-slate-700 dark:text-white">{stats.dnc_blocks}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p className="text-xs text-slate-400 uppercase font-semibold">Hour Blocks</p>
            <p className="text-2xl font-bold text-slate-700 dark:text-white">{stats.hour_blocks}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p className="text-xs text-slate-400 uppercase font-semibold">Freq Blocks</p>
            <p className="text-2xl font-bold text-slate-700 dark:text-white">{stats.freq_blocks}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('rules')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${activeTab === 'rules' ? 'text-indigo-600 border-indigo-600' : 'text-slate-500 border-transparent'
            }`}
        >
          <SettingsIcon className="w-4 h-4 inline mr-1" />
          Calling Rules
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${activeTab === 'logs' ? 'text-indigo-600 border-indigo-600' : 'text-slate-500 border-transparent'
            }`}
        >
          <History className="w-4 h-4 inline mr-1" />
          Compliance Audit
        </button>
      </div>

      {activeTab === 'rules' && rules && (
        <form onSubmit={handleUpdateRules} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Frequency Rules */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-indigo-500" />
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Dialing Limits</h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Max Calls / Lead / Day
                </label>
                <input
                  type="number"
                  value={rules.max_calls_per_lead_day}
                  onChange={(e) => setRules({ ...rules, max_calls_per_lead_day: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Max Calls / Lead / Week
                </label>
                <input
                  type="number"
                  value={rules.max_calls_per_lead_week}
                  onChange={(e) => setRules({ ...rules, max_calls_per_lead_week: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-white">Active Status</p>
                <p className="text-xs text-slate-500">Enable/disable all compliance checking</p>
              </div>
              <button
                type="button"
                onClick={() => setRules({ ...rules, is_active: !rules.is_active })}
                className={`w-12 h-6 rounded-full transition-colors ${rules.is_active ? 'bg-indigo-600' : 'bg-slate-300'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full transition-transform ${rules.is_active ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>

          {/* Time Window Rules */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-indigo-500" />
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Calling Window</h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Start Time
                </label>
                <input
                  type="time"
                  value={rules.allowed_start_time}
                  onChange={(e) => setRules({ ...rules, allowed_start_time: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  End Time
                </label>
                <input
                  type="time"
                  value={rules.allowed_end_time}
                  onChange={(e) => setRules({ ...rules, allowed_end_time: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl">
              <MapPin className="w-5 h-5 text-blue-500 shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Timezone Intelligence</p>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="checkbox"
                    checked={rules.respect_lead_timezone}
                    onChange={(e) => setRules({ ...rules, respect_lead_timezone: e.target.checked })}
                    className="scale-50 rounded border-blue-300 text-blue-600 focus:ring-blue-500 scale-50"
                  />
                  <span className="text-xs text-blue-600 dark:text-blue-400">Respect lead's local timezone (recommended)</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Changes
              </button>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 p-4 rounded-xl flex gap-3">
              <Info className="w-5 h-5 text-amber-500 shrink-0" />
              <p className="text-sm text-amber-700 dark:text-amber-400">
                <strong>TCPA Guidance:</strong> National dialing laws generally prohibit calling before 8:00 AM or after 9:00 PM in the consumer's local time. Some states like Florida and Alabama have more restrictive rules.
              </p>
            </div>
          </div>
        </form>
      )}

      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Timestamp</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Lead</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Action</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Reason</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">No compliance logs found</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors">
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{log.lead_name || 'Unknown'}</p>
                      <p className="text-xs text-slate-400">{log.phone_number}</p>
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold">
                      <span className={`px-2 py-1 rounded-full text-xs ${log.action === 'blocked' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {log.action.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300 font-medium">
                      {log.reason.replace(/_/g, ' ')}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400 max-w-xs truncate">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}
