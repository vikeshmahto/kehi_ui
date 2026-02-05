'use client';

import { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, Repeat, Sun, Moon, Loader2, Gift, PartyPopper, X } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface Holiday {
  holiday_id: string;
  name: string;
  date: string;
  recurring: boolean;
  is_closed: boolean;
  greeting_message: string | null;
  auto_reply_enabled: boolean;
  auto_reply_message: string | null;
  created_at: string;
}

interface HolidayStats {
  total: string;
  recurring: string;
  closed_days: string;
  upcoming_30_days: string;
}

export default function HolidaysPage() {
  const [loading, setLoading] = useState(true);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [stats, setStats] = useState<HolidayStats | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    recurring: false,
    is_closed: true,
    greeting_message: '',
    auto_reply_message: ''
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
      const [holidaysRes, statsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/holidays`),
        apiClient.get(`/businesses/${bizId}/holiday-stats`)
      ]);
      if (holidaysRes.data.success) setHolidays(holidaysRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handleCreate = async () => {
    if (!formData.name || !formData.date) return;
    try {
      await apiClient.post(`/businesses/${businessId}/holidays`, formData);
      setShowModal(false);
      setFormData({ name: '', date: '', recurring: false, is_closed: true, greeting_message: '', auto_reply_message: '' });
      loadData(businessId!);
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  const handleDelete = async (holidayId: string) => {
    if (!confirm('Delete this holiday?')) return;
    try {
      await apiClient.delete(`/holidays/${holidayId}`);
      loadData(businessId!);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleAddPresets = async () => {
    if (!confirm('Add common US holidays for the current year?')) return;
    try {
      await apiClient.post(`/businesses/${businessId}/holidays/add-presets`, {});
      loadData(businessId!);
    } catch (err) {
      console.error('Add presets error:', err);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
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
<<<<<<< HEAD
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
=======
>>>>>>> 8a96b1b7b3d53eec9afa73db682b2736a0d902ad
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Calendar className="w-7 h-7 text-orange-600" />
            Holiday Schedule
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Manage office holidays and custom greetings</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <button
            onClick={handleAddPresets}
            className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-lg hover:bg-amber-200 transition-colors"
          >
            <Gift className="w-4 h-4" />
            Add US Holidays
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Holiday
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Total Holidays</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{stats.total}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Recurring</p>
            <p className="text-2xl font-bold text-purple-600">{stats.recurring}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Office Closed</p>
            <p className="text-2xl font-bold text-red-600">{stats.closed_days}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Next 30 Days</p>
            <p className="text-2xl font-bold text-orange-600">{stats.upcoming_30_days}</p>
          </div>
        </div>
      )}

      {/* Holiday List */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="font-semibold text-slate-800 dark:text-white">Upcoming Holidays</h2>
        </div>
        {holidays.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <PartyPopper className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <p>No holidays scheduled yet.</p>
            <p className="text-sm mt-2">Click "Add US Holidays" to quickly add common holidays.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {holidays.map((h) => (
              <div key={h.holiday_id} className="p-4 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-orange-100 dark:bg-orange-900/30 rounded-lg text-orange-600">
                  <Calendar className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-800 dark:text-white break-words">{h.name}</span>
                    {h.recurring && (
                      <span className="px-2 py-0.5 text-xs bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 rounded-full flex items-center gap-1 whitespace-nowrap">
                        <Repeat className="w-2 h-2" /> Yearly
                      </span>
                    )}
                    {h.is_closed ? (
                      <span className="px-2 py-0.5 text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full flex items-center gap-1 whitespace-nowrap">
<<<<<<< HEAD
                      <span className="px-2 py-0.5 text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full flex items-center gap-1 whitespace-nowrap">
=======
>>>>>>> 8a96b1b7b3d53eec9afa73db682b2736a0d902ad
                        <Moon className="w-3 h-3" /> Closed
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full flex items-center gap-1 whitespace-nowrap">
<<<<<<< HEAD
                      <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full flex items-center gap-1 whitespace-nowrap">
=======
>>>>>>> 8a96b1b7b3d53eec9afa73db682b2736a0d902ad
                        <Sun className="w-3 h-3" /> Open
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 mt-1">{formatDate(h.date)}</p>
                  {h.greeting_message && (
                    <p className="text-sm text-slate-400 mt-1 line-clamp-2 break-words">{h.greeting_message}</p>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(h.holiday_id)}
                  className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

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
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 pr-12">Add Holiday</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Holiday Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                  placeholder="e.g., Christmas Day"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={formData.recurring}
                    onChange={(e) => setFormData({ ...formData, recurring: e.target.checked })}
                    className="scale-50 text-orange-600 rounded focus:ring-orange-500 border-gray-300"
                  />
                  Recurring yearly
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={formData.is_closed}
                    onChange={(e) => setFormData({ ...formData, is_closed: e.target.checked })}
                    className="scale-50 text-orange-600 rounded focus:ring-orange-500 border-gray-300"
                  />
                  Office closed
                </label>
              </div>
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Greeting Message (optional)</label>
                <textarea
                  value={formData.greeting_message}
                  onChange={(e) => setFormData({ ...formData, greeting_message: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                  rows={2}
                  placeholder="Custom voice greeting for callers"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Auto-Reply Message (optional)</label>
                <textarea
                  value={formData.auto_reply_message}
                  onChange={(e) => setFormData({ ...formData, auto_reply_message: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                  rows={2}
                  placeholder="Auto-reply for SMS/email on this day"
                />
              </div>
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
                className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                Add Holiday
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
