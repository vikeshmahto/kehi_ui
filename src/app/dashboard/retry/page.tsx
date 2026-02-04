'use client';

import { useState, useEffect } from 'react';
import { RefreshCw, Plus, Trash2, Clock, Play, Pause, Loader2, Settings, Calendar, X } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface RetryConfig {
  config_id: string;
  name: string;
  is_active: boolean;
  max_attempts: number;
  retry_intervals: { hours?: number; minutes?: number; days?: number }[];
  retry_statuses: string[];
  time_window_start: string;
  time_window_end: string;
  days_of_week: number[];
  pending_count?: string;
}

interface RetryQueueItem {
  queue_id: string;
  lead_id: string;
  phone_number: string;
  campaign_name: string;
  attempt_number: number;
  scheduled_at: string;
  status: string;
  last_attempt_result: string;
}

interface RetryStats {
  total: string;
  pending: string;
  processing: string;
  completed: string;
  cancelled: string;
  exhausted: string;
  due_now: string;
}

export default function RetryPage() {
  const [loading, setLoading] = useState(true);
  const [configs, setConfigs] = useState<RetryConfig[]>([]);
  const [queue, setQueue] = useState<RetryQueueItem[]>([]);
  const [stats, setStats] = useState<RetryStats | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'configs' | 'queue'>('configs');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    max_attempts: 3,
    retry_statuses: ['no_answer', 'busy', 'voicemail', 'failed'],
    time_window_start: '09:00',
    time_window_end: '18:00'
  });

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
      const [configsRes, queueRes, statsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/retry-configs`),
        apiClient.get(`/businesses/${bizId}/retry-queue/pending`),
        apiClient.get(`/businesses/${bizId}/retry-stats`)
      ]);
      if (configsRes.data.success) setConfigs(configsRes.data.data);
      if (queueRes.data.success) setQueue(queueRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handleCreate = async () => {
    if (!formData.name) return;
    try {
      await apiClient.post(`/businesses/${businessId}/retry-configs`, {
        ...formData,
        retry_intervals: [{ hours: 2 }, { hours: 24 }, { hours: 72 }],
        days_of_week: [1, 2, 3, 4, 5]
      });
      setShowModal(false);
      setFormData({ name: '', max_attempts: 3, retry_statuses: ['no_answer', 'busy', 'voicemail', 'failed'], time_window_start: '09:00', time_window_end: '18:00' });
      loadData(businessId!);
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  const handleToggleConfig = async (configId: string, isActive: boolean) => {
    try {
      await apiClient.patch(`/retry-configs/${configId}`, { is_active: !isActive });
      loadData(businessId!);
    } catch (err) {
      console.error('Toggle error:', err);
    }
  };

  const handleDeleteConfig = async (configId: string) => {
    if (!confirm('Delete this retry configuration?')) return;
    try {
      await apiClient.delete(`/retry-configs/${configId}`);
      loadData(businessId!);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleCancelRetry = async (queueId: string) => {
    try {
      await apiClient.patch(`/retry-queue/${queueId}/cancel`);
      loadData(businessId!);
    } catch (err) {
      console.error('Cancel error:', err);
    }
  };

  const formatInterval = (intervals: { hours?: number; minutes?: number; days?: number }[]) => {
    return intervals.map((i, idx) => {
      if (i.days) return `${i.days}d`;
      if (i.hours) return `${i.hours}h`;
      if (i.minutes) return `${i.minutes}m`;
      return '';
    }).join(' → ');
  };

  const formatDays = (days: number[]) => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days.map(d => dayNames[d]).join(', ');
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
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <RefreshCw className="w-7 h-7 text-indigo-600" />
            Retry Automation
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Configure automatic retry cadence for failed calls</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Config
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Pending</p>
            <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Due Now</p>
            <p className="text-2xl font-bold text-red-600">{stats.due_now}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Completed</p>
            <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Exhausted</p>
            <p className="text-2xl font-bold text-slate-600 dark:text-slate-400">{stats.exhausted}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('configs')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${activeTab === 'configs' ? 'text-indigo-600 border-indigo-600' : 'text-slate-500 border-transparent'
            }`}
        >
          <Settings className="w-4 h-4 inline mr-1" />
          Configurations ({configs.length})
        </button>
        <button
          onClick={() => setActiveTab('queue')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${activeTab === 'queue' ? 'text-indigo-600 border-indigo-600' : 'text-slate-500 border-transparent'
            }`}
        >
          <Clock className="w-4 h-4 inline mr-1" />
          Queue ({queue.length})
        </button>
      </div>

      {/* Configs Tab */}
      {activeTab === 'configs' && (
        <div className="space-y-4">
          {configs.length === 0 ? (
            <div className="bg-slate-50 dark:bg-slate-800 p-8 rounded-xl text-center border border-slate-200 dark:border-slate-700">
              <RefreshCw className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p className="text-slate-500">No retry configurations yet.</p>
              <p className="text-sm text-slate-400 mt-2">Create a config to automate lead retries.</p>
            </div>
          ) : (
            configs.map((config) => (
              <div key={config.config_id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium text-slate-800 dark:text-white">{config.name}</span>
                      {config.is_active ? (
                        <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">Active</span>
                      ) : (
                        <span className="px-2 py-0.5 text-xs bg-slate-100 text-slate-500 rounded-full">Paused</span>
                      )}
                      {parseInt(config.pending_count || '0') > 0 && (
                        <span className="px-2 py-0.5 text-xs bg-amber-100 text-amber-700 rounded-full">
                          {config.pending_count} pending
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-slate-500 dark:text-slate-400">
                      <div>
                        <p className="text-xs text-slate-400">Max Attempts</p>
                        <p>{config.max_attempts}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Intervals</p>
                        <p>{formatInterval(config.retry_intervals)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Hours</p>
                        <p>{config.time_window_start} - {config.time_window_end}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Days</p>
                        <p>{formatDays(config.days_of_week)}</p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <p className="text-xs text-slate-400">Retry on: {config.retry_statuses.join(', ')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleConfig(config.config_id, config.is_active)}
                      className={`p-2 rounded transition-colors ${config.is_active ? 'text-amber-500 hover:bg-amber-50' : 'text-green-500 hover:bg-green-50'}`}
                    >
                      {config.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => handleDeleteConfig(config.config_id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Queue Tab */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          {queue.length === 0 ? (
            <div className="bg-green-50 dark:bg-green-900/20 p-8 rounded-xl text-center border border-green-200 dark:border-green-800">
              <Clock className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <p className="text-green-700 dark:text-green-400">No pending retries. All clear!</p>
            </div>
          ) : (
            queue.map((item) => (
              <div key={item.queue_id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-4">
                <div className="w-10 h-10 flex items-center justify-center bg-indigo-100 dark:bg-indigo-900/30 rounded-lg text-indigo-600">
                  <span className="font-bold">#{item.attempt_number}</span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-800 dark:text-white">{item.phone_number}</p>
                  <p className="text-sm text-slate-500">{item.campaign_name}</p>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    <Calendar className="w-3 h-3" />
                    <span>Scheduled: {new Date(item.scheduled_at).toLocaleString()}</span>
                    {item.last_attempt_result && (
                      <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded">
                        Last: {item.last_attempt_result}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleCancelRetry(item.queue_id)}
                  className="px-3 py-1 text-red-500 border border-red-200 rounded-lg hover:bg-red-50 text-sm"
                >
                  Cancel
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 w-full max-w-md mx-4 shadow-xl relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 pr-12">New Retry Configuration</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Config Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                  placeholder="e.g., Default Retry"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Max Attempts</label>
                <input
                  type="number"
                  value={formData.max_attempts}
                  onChange={(e) => setFormData({ ...formData, max_attempts: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                  min={1}
                  max={10}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={formData.time_window_start}
                    onChange={(e) => setFormData({ ...formData, time_window_start: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">End Time</label>
                  <input
                    type="time"
                    value={formData.time_window_end}
                    onChange={(e) => setFormData({ ...formData, time_window_end: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-400">
                Default intervals: 2h → 24h → 72h (configurable via API)
              </p>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
