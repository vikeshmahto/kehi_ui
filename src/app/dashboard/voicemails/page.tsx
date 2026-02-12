'use client';

import { useState, useEffect } from 'react';
import { Voicemail, Play, Pause, Phone, Clock, Loader2, Trash2, PhoneCall, Flag, CheckCircle } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface VoicemailItem {
  voicemail_id: string;
  caller_phone: string;
  patient_name: string | null;
  recording_url: string;
  duration_seconds: number;
  transcript: string | null;
  transcription_status: string;
  status: string;
  priority: string;
  callback_required: boolean;
  callback_completed: boolean;
  created_at: string;
}

interface VoicemailStats {
  total: string;
  new_count: string;
  listened: string;
  pending_callbacks: string;
  urgent: string;
  avg_duration: string;
}

const PRIORITY_COLORS: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  normal: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
  low: 'bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-500'
};

export default function VoicemailsPage() {
  const [loading, setLoading] = useState(true);
  const [voicemails, setVoicemails] = useState<VoicemailItem[]>([]);
  const [stats, setStats] = useState<VoicemailStats | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');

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

  const loadData = async (bizId: string, statusFilter?: string) => {
    try {
      const params = statusFilter && statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const [vmRes, statsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/voicemails${params}`),
        apiClient.get(`/businesses/${bizId}/voicemail-stats`)
      ]);
      if (vmRes.data.success) setVoicemails(vmRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handlePlay = (voicemailId: string) => {
    setPlayingId(playingId === voicemailId ? null : voicemailId);
  };

  const handleDelete = async (voicemailId: string) => {
    if (!confirm('Delete this voicemail?')) return;
    try {
      await apiClient.delete(`/voicemails/${voicemailId}`);
      loadData(businessId!, filter);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleMarkCallback = async (voicemailId: string, required: boolean) => {
    try {
      await apiClient.post(`/voicemails/${voicemailId}/callback-required`, { required });
      loadData(businessId!, filter);
    } catch (err) {
      console.error('Mark callback error:', err);
    }
  };

  const handleCompleteCallback = async (voicemailId: string) => {
    try {
      await apiClient.post(`/voicemails/${voicemailId}/callback-completed`);
      loadData(businessId!, filter);
    } catch (err) {
      console.error('Complete callback error:', err);
    }
  };

  const handleRequestTranscription = async (voicemailId: string) => {
    try {
      await apiClient.post(`/voicemails/${voicemailId}/transcribe`);
      loadData(businessId!, filter);
    } catch (err) {
      console.error('Transcription error:', err);
    }
  };

  const handleFilterChange = (newFilter: string) => {
    setFilter(newFilter);
    if (businessId) loadData(businessId, newFilter);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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
          <Voicemail className="w-7 h-7 text-purple-600" />
          Voicemails
        </h1>
        <p className="text-slate-500 dark:text-slate-400">Listen and manage voicemail messages</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Total</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{stats.total}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">New</p>
            <p className="text-2xl font-bold text-blue-600">{stats.new_count}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Listened</p>
            <p className="text-2xl font-bold text-green-600">{stats.listened}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Pending Callbacks</p>
            <p className="text-2xl font-bold text-orange-600">{stats.pending_callbacks}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Urgent</p>
            <p className="text-2xl font-bold text-red-600">{stats.urgent}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Avg Duration</p>
            <p className="text-2xl font-bold text-slate-600 dark:text-slate-300">
              {Math.round(parseFloat(stats.avg_duration) || 0)}s
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {['all', 'new', 'listened', 'archived'].map((f) => (
          <button
            key={f}
            onClick={() => handleFilterChange(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === f ? 'bg-purple-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Voicemail List */}
      <div className="space-y-3">
        {voicemails.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-8 rounded-xl text-center text-slate-500 border border-slate-200 dark:border-slate-700">
            <Voicemail className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <p>No voicemails yet.</p>
          </div>
        ) : (
          voicemails.map((vm) => (
            <div key={vm.voicemail_id} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex flex-wrap sm:flex-nowrap items-start gap-4">
                {/* Play Button */}
                <button
                  onClick={() => handlePlay(vm.voicemail_id)}
                  className="w-12 h-12 flex items-center justify-center bg-purple-100 dark:bg-purple-900/30 rounded-full text-purple-600 hover:bg-purple-200 transition-colors"
                >
                  {playingId === vm.voicemail_id ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                </button>

                {/* Content */}
                <div className="flex-1 min-w-[200px]">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span className="font-medium text-slate-800 dark:text-white">{vm.caller_phone}</span>
                    {vm.patient_name && <span className="text-slate-500">({vm.patient_name})</span>}
                    {vm.status === 'new' && (
                      <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full">New</span>
                    )}
                    <span className={`px-2 py-0.5 text-xs rounded-full ${PRIORITY_COLORS[vm.priority]}`}>
                      {vm.priority}
                    </span>
                  </div>

                  {/* Transcript */}
                  {vm.transcript ? (
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">{vm.transcript}</p>
                  ) : (
                    <button
                      onClick={() => handleRequestTranscription(vm.voicemail_id)}
                      className="text-sm text-purple-600 hover:underline mb-2"
                    >
                      {vm.transcription_status === 'processing' ? 'Transcribing...' : 'Request Transcription'}
                    </button>
                  )}

                  {/* Meta */}
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDuration(vm.duration_seconds)}
                    </span>
                    <span>{new Date(vm.created_at).toLocaleString()}</span>
                    {vm.callback_required && !vm.callback_completed && (
                      <span className="flex items-center gap-1 text-orange-500">
                        <PhoneCall className="w-3 h-3" />
                        Callback Required
                      </span>
                    )}
                    {vm.callback_completed && (
                      <span className="flex items-center gap-1 text-green-500">
                        <CheckCircle className="w-3 h-3" />
                        Callback Done
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end sm:justify-start">
                  {!vm.callback_required ? (
                    <button
                      onClick={() => handleMarkCallback(vm.voicemail_id, true)}
                      className="p-2 text-orange-500 hover:bg-orange-50 rounded"
                      title="Mark Callback Required"
                    >
                      <Flag className="w-4 h-4" />
                    </button>
                  ) : !vm.callback_completed && (
                    <button
                      onClick={() => handleCompleteCallback(vm.voicemail_id)}
                      className="p-2 text-green-500 hover:bg-green-50 rounded"
                      title="Mark Callback Complete"
                    >
                      <CheckCircle className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(vm.voicemail_id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Audio Player */}
              {playingId === vm.voicemail_id && vm.recording_url && (
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                  <audio controls autoPlay className="w-full">
                    <source src={vm.recording_url} type="audio/mpeg" />
                  </audio>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
