'use client';

import { useState, useEffect } from 'react';
import { Calendar, Filter, ChevronDown, X } from 'lucide-react';
import { ownerService } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';

interface Agent {
  user_id: string;
  name: string;
  email: string;
}

interface Appointment {
  appointment_id: string;
  patient_name: string;
  patient_phone: string;
  scheduled_time: string;
  status: string;
  reason_for_visit: string;
  business_name: string;
}

export default function OwnerAppointmentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchAgents();
  }, []);

  useEffect(() => {
    if (selectedAgent) {
      fetchAppointments();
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

  const fetchAppointments = async () => {
    if (!selectedAgent) return;

    setIsLoading(true);
    try {
      const data = await ownerService.getAppointmentsByAgent(selectedAgent, {
        status: statusFilter || undefined,
      });
      setAppointments(data.appointments);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to load appointments', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedAgentName = agents.find((a) => a.user_id === selectedAgent)?.name || 'Select Agent';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Appointments by Agent</h1>
        <p className="text-slate-600 dark:text-slate-400">View all appointments for any agent on the platform</p>
      </div>

      {/* Filters */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
        <div className="grid md:grid-cols-2 gap-4">
          {/* Agent Selector */}
          <div>
            <label className="block text-sm font-bold text-slate-900 dark:text-white mb-2">
              Select Agent
            </label>
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
            >
              <option value="" className="bg-white dark:bg-slate-800">-- Select an agent --</option>
              {agents.map((agent) => (
                <option key={agent.user_id} value={agent.user_id} className="bg-white dark:bg-slate-800">
                  {agent.name} ({agent.email})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-bold text-slate-900 dark:text-white mb-2">
              Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              disabled={!selectedAgent}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="" className="bg-white dark:bg-slate-800">All Statuses</option>
              <option value="scheduled" className="bg-white dark:bg-slate-800">Scheduled</option>
              <option value="confirmed" className="bg-white dark:bg-slate-800">Confirmed</option>
              <option value="completed" className="bg-white dark:bg-slate-800">Completed</option>
              <option value="cancelled" className="bg-white dark:bg-slate-800">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Appointments List */}
      {!selectedAgent ? (
        <EmptyState
          icon={<Calendar className="w-12 h-12" />}
          title="Select an agent"
          description="Choose an agent from the dropdown to view their appointments"
        />
      ) : isLoading ? (
        <LoadingSpinner size="lg" text="Loading appointments..." />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-12 h-12" />}
          title="No appointments found"
          description={`No appointments found for ${selectedAgentName}${statusFilter ? ` with status "${statusFilter}"` : ''}`}
        />
      ) : (
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {appointments.length} appointment{appointments.length !== 1 ? 's' : ''} for {selectedAgentName}
            </h3>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {appointments.map((apt) => (
              <div key={apt.appointment_id} className="p-6 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h4 className="font-semibold text-slate-900 dark:text-white text-lg">{apt.patient_name}</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{apt.patient_phone}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${apt.status === 'confirmed' || apt.status === 'completed'
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      : apt.status === 'cancelled'
                        ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                        : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                      }`}
                  >
                    {apt.status}
                  </span>
                </div>
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Business:</span>
                    <p className="font-medium text-slate-900 dark:text-white">{apt.business_name}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Date & Time:</span>
                    <p className="font-medium text-slate-900 dark:text-white">
                      {new Date(apt.scheduled_time).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Reason:</span>
                    <p className="font-medium text-slate-900 dark:text-white">{apt.reason_for_visit || 'N/A'}</p>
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
