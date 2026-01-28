'use client';

import { useState, useEffect } from 'react';
import { PhoneCall, Filter } from 'lucide-react';
import { ownerService } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';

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

  const selectedAgentName = agents.find((a) => a.user_id === selectedAgent)?.name || 'Select Agent';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Call Logs by Agent</h1>
        <p className="text-gray-600">View all call logs for any agent on the platform</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Agent
            </label>
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">-- Select an agent --</option>
              {agents.map((agent) => (
                <option key={agent.user_id} value={agent.user_id}>
                  {agent.name} ({agent.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Call Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              disabled={!selectedAgent}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
            >
              <option value="">All Statuses</option>
              <option value="ended">Ended</option>
              <option value="started">In Progress</option>
              <option value="failed">Failed</option>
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
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">
              {callLogs.length} call{callLogs.length !== 1 ? 's' : ''} for {selectedAgentName}
            </h3>
          </div>
          <div className="divide-y divide-gray-200">
            {callLogs.map((call) => (
              <div key={call.call_id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 text-lg">
                      {call.patient_name || 'Unknown Caller'}
                    </h4>
                    <p className="text-sm text-gray-500">{call.patient_phone}</p>
                  </div>
                  <div className="flex gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${call.call_status === 'ended'
                          ? 'bg-green-100 text-green-700'
                          : call.call_status === 'failed'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                    >
                      {call.call_status}
                    </span>
                    {call.call_duration > 0 && (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                        {formatDuration(call.call_duration)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Business:</span>
                    <p className="font-medium text-gray-900">{call.business_name}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Started At:</span>
                    <p className="font-medium text-gray-900">
                      {new Date(call.started_at).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">Intent:</span>
                    <p className="font-medium text-gray-900">{call.intent_summary || 'N/A'}</p>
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
