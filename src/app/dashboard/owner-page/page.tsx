'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Building2, Users, CalendarCheck, PhoneCall, TrendingUp, Activity } from 'lucide-react';
import { ownerService } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';

interface OwnerStats {
  totalBusinesses: number;
  totalAgents: number;
  totalStaff: number;
  totalAppointments: number;
  totalCallLogs: number;
  billingOverview: string;
  monthlyRevenue: number;
  recentActivity: Array<{ type: string; text: string; timestamp: string }>;
}

export default function OwnerDashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<OwnerStats | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    setIsLoading(true);
    try {
      const data = await ownerService.getOverview();
      setStats(data);
    } catch (err: any) {
      console.error('Failed to load owner overview:', err);
      showToast(
        err.response?.data?.error || 'Failed to load platform statistics',
        'error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner size="lg" text="Loading platform overview..." fullScreen />;
  }

  if (!stats) {
    return (
      <EmptyState
        icon={<Activity className="w-12 h-12" />}
        title="Unable to load statistics"
        description="There was an error loading the platform overview. Please try again."
        action={
          <button
            onClick={fetchOverview}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Platform Owner Dashboard</h1>
        <p className="text-slate-600 dark:text-slate-400">Manage your entire AI Secretary platform</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {/* Total Businesses */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all border border-slate-200/50 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Building2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stats.totalBusinesses}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Businesses</p>
        </div>

        {/* Total Agents */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all border border-slate-200/50 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
              <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stats.totalAgents}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Agents</p>
        </div>

        {/* Total Staff */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all border border-slate-200/50 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stats.totalStaff}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Staff Members</p>
        </div>

        {/* Total Appointments */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all border border-slate-200/50 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
              <CalendarCheck className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stats.totalAppointments}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Appointments</p>
        </div>

        {/* Total Call Logs */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all border border-slate-200/50 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center">
              <PhoneCall className="w-6 h-6 text-pink-600 dark:text-pink-400" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stats.totalCallLogs}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Call Logs</p>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-white/80" />
          </div>
          <h3 className="text-3xl font-bold mb-1">${stats.monthlyRevenue.toFixed(2)}</h3>
          <p className="text-sm text-white/80">This Month</p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-4 md:p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Recent Platform Activity</h2>
          <Activity className="w-5 h-5 text-slate-400 dark:text-slate-500" />
        </div>

        {stats.recentActivity.length === 0 ? (
          <EmptyState
            title="No recent activity"
            description="Platform activity will appear here as agents and businesses are added."
          />
        ) : (
          <div className="space-y-3">
            {stats.recentActivity.map((activity, index) => (
              <div
                key={index}
                className="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${activity.type === 'business' ? 'bg-blue-100 dark:bg-blue-900/30' :
                  activity.type === 'agent' ? 'bg-purple-100 dark:bg-purple-900/30' :
                    'bg-green-100 dark:bg-green-900/30'
                  }`}>
                  {activity.type === 'business' ? <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" /> :
                    activity.type === 'agent' ? <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" /> :
                      <CalendarCheck className="w-5 h-5 text-green-600 dark:text-green-400" />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{activity.text}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {new Date(activity.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <a
          href="/dashboard/owner-add-agent"
          className="block bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-xl p-6 shadow-md hover:shadow-lg transition-all border border-slate-200/50 dark:border-slate-800 group"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Add Agent & Business</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Onboard a new business with their agent</p>
        </a>

        <a
          href="/dashboard/owner-businesses"
          className="block bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-xl p-6 shadow-md hover:shadow-lg transition-all border border-slate-200/50 dark:border-slate-800 group"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Building2 className="w-6 h-6 text-purple-600 dark:text-purple-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Manage Businesses</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">View and edit all platform businesses</p>
        </a>

        <a
          href="/dashboard/owner-billing"
          className="block bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-xl p-6 shadow-md hover:shadow-lg transition-all border border-slate-200/50 dark:border-slate-800 group"
        >
          <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <BarChart3 className="w-6 h-6 text-green-600 dark:text-green-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Billing & Invoices</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Manage platform billing and payments</p>
        </a>
      </div>
    </div>
  );
}
