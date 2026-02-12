'use client';

import { useState, useEffect } from 'react';
import { PhoneCall, Filter } from 'lucide-react';
import { ownerService } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { useTheme } from '@/components/ThemeProvider';

interface Agent {
  user_id: string;
  name: string;
  email: string;
}

interface CallLog {
  call_id: string;
  patient_name: string;
  patient_phone: string;
  started_at: string;
  ended_at: string;
  call_status: string;
  call_duration: number;
  intent_summary: string;
  business_name: string;
}

export default function OwnerCallLogsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const { showToast } = useToast();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  useEffect(() => {
    fetchAgents();
  }, []);

  useEffect(() => {
    if (selectedAgent) {
      fetchCallLogs();
    }
  }, [selectedAgent, statusFilter]);

  const fetchAgents = async () => {
    try {
      const data = await ownerService.listAgents();
      setAgents(data.agents);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to load agents', 'error');
    }
  };

  const fetchCallLogs = async () => {
    if (!selectedAgent) return;

    setIsLoading(true);
    try {
      const data = await ownerService.getCallLogsByAgent(selectedAgent, {
        status: statusFilter || undefined,
      });
      setCallLogs(data.calls);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to load call logs', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // Helper function to format agent display text for mobile
  const formatAgentOption = (name: string | null, email: string) => {
    // Handle null or empty names
    const displayName = name && name.trim() !== '' ? name : email.split('@')[0];

    // Aggressive truncation to prevent overflow on mobile
    const maxWidth = 18; // Approx characters that fit on narrow mobile screens
    let display = `${displayName} (${email})`;

    if (display.length <= maxWidth) return display;

    // Try truncating email first
    const emailParts = email.split('@');
    const domain = emailParts[1] || '';
    const local = emailParts[0];

    // Keep very short abbreviated email: local(4)...@domain
    const shortEmail = `${local.substring(0, 4)}...@${domain}`;
    display = `${displayName} (${shortEmail})`;

    if (display.length <= maxWidth) return display;

    // If still too long (e.g. very long name), truncate the whole string
    return `${display.substring(0, maxWidth - 3)}...`;
  };

  const selectedAgentName = agents.find((a) => a.user_id === selectedAgent)?.name || 'Select Agent';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Call Logs by Agent</h1>
        <p className="text-slate-600 dark:text-slate-400">View all call logs for any agent on the platform</p>
      </div>

      {/* Filters */}
      <div className="relative z-20 bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-slate-900 dark:text-white mb-2">
              Select Agent
            </label>
            <SearchableSelect
              options={agents.map(agent => ({
                value: agent.user_id,
                label: agent.name && agent.name.trim() !== '' && agent.name.toLowerCase() !== 'null' ? agent.name : agent.email.split('@')[0],
                subLabel: agent.email
              }))}
              value={selectedAgent}
              onChange={setSelectedAgent}
              placeholder={`-- Select an agent (${agents.length} total) --`}
              searchPlaceholder="Search agents by name or email..."
              isDark={isDark}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-900 dark:text-white mb-2">
              Call Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              disabled={!selectedAgent}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="" className="bg-white dark:bg-slate-800">All Statuses</option>
              <option value="ended" className="bg-white dark:bg-slate-800">Ended</option>
              <option value="started" className="bg-white dark:bg-slate-800">In Progress</option>
              <option value="failed" className="bg-white dark:bg-slate-800">Failed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Call Logs List */}
      {!selectedAgent ? (
        <EmptyState
          icon={<PhoneCall className="w-12 h-12" />}
          title="Select an agent"
          description="Choose an agent from the dropdown to view their call logs"
        />
      ) : isLoading ? (
        <LoadingSpinner size="lg" text="Loading call logs..." />
      ) : callLogs.length === 0 ? (
        <EmptyState
          icon={<PhoneCall className="w-12 h-12" />}
          title="No call logs found"
          description={`No calls found for ${selectedAgentName}${statusFilter ? ` with status "${statusFilter}"` : ''}`}
        />
      ) : (
        <div className="relative z-10 bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {callLogs.length} call{callLogs.length !== 1 ? 's' : ''} for {selectedAgentName}
            </h3>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {callLogs.map((call) => (
              <div key={call.call_id} className="p-6 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h4 className="font-semibold text-slate-900 dark:text-white text-lg">
                      {call.patient_name || 'Unknown Caller'}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{call.patient_phone}</p>
                  </div>
                  <div className="flex gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${call.call_status === 'ended'
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                        : call.call_status === 'failed'
                          ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                          : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                        }`}
                    >
                      {call.call_status}
                    </span>
                    {call.call_duration > 0 && (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {formatDuration(call.call_duration)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Business:</span>
                    <p className="font-medium text-slate-900 dark:text-white">{call.business_name}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Started At:</span>
                    <p className="font-medium text-slate-900 dark:text-white">
                      {new Date(call.started_at).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Intent:</span>
                    <p className="font-medium text-slate-900 dark:text-white">{call.intent_summary || 'N/A'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
