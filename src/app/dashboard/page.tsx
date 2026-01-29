'use client';

import { useState, useEffect } from 'react';
import { PhoneCall, Calendar, CheckCircle, TrendingUp, Phone, Clock, Users, AlertCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { dashboardService } from '@/lib/api';

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [businessName, setBusinessName] = useState('');

  const [stats, setStats] = useState({
    callsToday: 0,
    callsChange: '+0%',
    appointmentsToday: 0,
    appointmentsChange: '+0%',
    totalPatients: 0,
    patientsChange: '+0%',
    avgCallDuration: '0m 0s',
    durationChange: '0%',
  });

  const [recentCalls, setRecentCalls] = useState<any[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<any[]>([]);

  // Fetch dashboard data on mount
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          const bizId = business.id || business._id || business.business_id;
          setBusinessName(business.name || 'Your Business');

          if (!bizId) {
            console.error('No business ID found:', business);
            return;
          }

          // Fetch analytics for stats
          try {
            const analytics = await dashboardService.getAnalytics(bizId, '7d');
            const data = analytics?.summary || analytics || {};

            setStats({
              callsToday: data.total_calls || 0,
              callsChange: data.calls_change || '0%',
              appointmentsToday: data.appointments_booked || 0,
              appointmentsChange: data.appointments_change || '0%',
              totalPatients: data.total_patients || 0,
              patientsChange: data.patients_change || '0%',
              avgCallDuration: data.avg_call_duration_seconds
                ? `${Math.floor(data.avg_call_duration_seconds / 60)}m ${data.avg_call_duration_seconds % 60}s`
                : '0m 0s',
              durationChange: data.duration_change || '0%',
            });
          } catch (e) {
            console.log('Analytics API failed', e);
          }

          // Fetch recent calls
          try {
            const callsResponse = await dashboardService.getCalls(bizId, { limit: 4 });
            const calls = Array.isArray(callsResponse) ? callsResponse : ((callsResponse as any)?.data || (callsResponse as any)?.calls || []);

            if (Array.isArray(calls)) {
              setRecentCalls(calls.map((c: any) => ({
                id: c.id,
                // Prioritize patient_name from backend, then phone
                caller: c.patient_name || c.phone_number || c.caller_phone || 'Unknown Caller',
                time: c.started_at ? formatTimeAgo(new Date(c.started_at)) : 'Unknown',
                outcome: mapOutcome(c.call_status || c.outcome),
                duration: formatDuration(c.duration_seconds || c.call_duration || 0),
              })));
            }
          } catch (e) {
            console.log('Calls API failed', e);
          }

          // Fetch upcoming appointments
          try {
            const aptsResponse = await dashboardService.getAppointments(bizId);
            const apts = Array.isArray(aptsResponse) ? aptsResponse : ((aptsResponse as any)?.data || (aptsResponse as any)?.appointments || []);

            if (Array.isArray(apts)) {
              setUpcomingAppointments(apts.slice(0, 3).map((apt: any) => ({
                id: apt.id,
                // Prioritize patient_name from backend, then phone
                patient: apt.patient_name || apt.phone_number || apt.patient_phone || 'Unknown Patient',
                time: apt.scheduled_time ? formatAppointmentTime(new Date(apt.scheduled_time)) : 'Unknown',
                reason: apt.reason_for_visit || apt.reason || apt.service_name || 'Appointment',
                status: (apt.status === 'confirmed' || apt.status === 'scheduled') ? 'Confirmed' : 'Pending',
              })));
            }
          } catch (e) {
            console.log('Appointments API failed', e);
          }
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadDashboardData();
  }, []);

  // Helper functions
  const formatTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) return `${diffMins} mins ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)} hours ago`;
    return `${Math.floor(diffMins / 1440)} days ago`;
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const formatAppointmentTime = (date: Date): string => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    if (date.toDateString() === today.toDateString()) {
      return `Today, ${timeStr}`;
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow, ${timeStr}`;
    }
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + `, ${timeStr}`;
  };

  const mapOutcome = (outcome: string): string => {
    const mapping: Record<string, string> = {
      'booked': 'Booked',
      'voicemail': 'Voicemail',
      'transferred': 'Transferred',
      'faq': 'FAQ',
    };
    return mapping[outcome?.toLowerCase()] || outcome || 'Unknown';
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome Back{businessName ? `, ${businessName}` : ''}!
        </h1>
        <p className="text-gray-600">Here's what's happening with your AI Secretary today</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Calls Today */}
        <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <PhoneCall className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-sm font-semibold text-green-600">{stats.callsChange}</span>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-1">{stats.callsToday}</h3>
          <p className="text-sm text-gray-600">Calls Today</p>
        </div>

        {/* Appointments */}
        <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-purple-600" />
            </div>
            <span className="text-sm font-semibold text-green-600">{stats.appointmentsChange}</span>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-1">{stats.appointmentsToday}</h3>
          <p className="text-sm text-gray-600">Appointments Booked</p>
        </div>

        {/* Total Patients */}
        <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
              <Users className="w-6 h-6 text-green-600" />
            </div>
            <span className="text-sm font-semibold text-green-600">{stats.patientsChange}</span>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-1">{stats.totalPatients}</h3>
          <p className="text-sm text-gray-600">Total Patients</p>
        </div>

        {/* Avg Call Duration */}
        <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
            <span className="text-sm font-semibold text-red-600">{stats.durationChange}</span>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-1">{stats.avgCallDuration}</h3>
          <p className="text-sm text-gray-600">Avg Call Duration</p>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Calls */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Recent Calls</h2>
            <Link href="/dashboard/calls" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
              View All
            </Link>
          </div>

          <div className="space-y-4">
            {recentCalls.map((call) => (
              <div key={call.id} className="flex items-center justify-between p-4 rounded-xl hover:bg-gray-50 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <Phone className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{call.caller}</p>
                    <p className="text-sm text-gray-500">{call.time} • {call.duration}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${call.outcome === 'Booked' ? 'bg-green-100 text-green-700' :
                  call.outcome === 'Transferred' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                  {call.outcome}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Upcoming Appointments</h2>
            <Link href="/dashboard/appointments" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
              View All
            </Link>
          </div>

          <div className="space-y-4">
            {upcomingAppointments.map((apt) => (
              <div key={apt.id} className="flex items-center justify-between p-4 rounded-xl hover:bg-gray-50 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{apt.patient}</p>
                    <p className="text-sm text-gray-500">{apt.time}</p>
                    <p className="text-xs text-gray-400">{apt.reason}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${apt.status === 'Confirmed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                  }`}>
                  {apt.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white shadow-xl">
        <h2 className="text-2xl font-bold mb-4">Quick Actions</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <Link
            href="/dashboard/ai-config"
            className="bg-white/10 backdrop-blur-sm hover:bg-white/20 rounded-xl p-4 transition-all flex items-center gap-3"
          >
            <Phone className="w-6 h-6" />
            <span className="font-semibold">Configure AI Voice</span>
          </Link>
          <Link
            href="/dashboard/services"
            className="bg-white/10 backdrop-blur-sm hover:bg-white/20 rounded-xl p-4 transition-all flex items-center gap-3"
          >
            <CheckCircle className="w-6 h-6" />
            <span className="font-semibold">Manage Services</span>
          </Link>
          <Link
            href="/dashboard/schedule"
            className="bg-white/10 backdrop-blur-sm hover:bg-white/20 rounded-xl p-4 transition-all flex items-center gap-3"
          >
            <Clock className="w-6 h-6" />
            <span className="font-semibold">Update Schedule</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
