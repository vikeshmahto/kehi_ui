'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
  Calendar, Phone, Clock, AlertCircle, TrendingUp, CheckCircle,
  XCircle, ArrowUpRight, ArrowDownRight, Loader2
} from 'lucide-react';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

export default function AnalyticsDashboard() {
  const [dateRange, setDateRange] = useState('30'); // '7', '30', '90'

  // Calculate start/end dates
  const endDate = endOfDay(new Date()).toISOString();
  const startDate = startOfDay(subDays(new Date(), parseInt(dateRange))).toISOString();

  const { data: analytics, isLoading, error } = useQuery({
    queryKey: ['analytics', dateRange],
    queryFn: async () => {
      // In a real app, you'd get businessId from context or auth
      // Here we assume the interceptor or backend handles "my business" context
      // or we fetch one of the user's businesses.
      // For now, let's try to get profile first to get businessId
      const profile = await apiClient.get('/auth/me'); // Or business context
      const businessId = profile.data.business?.business_id || profile.data.user?.businesses?.[0]?.business_id;

      if (!businessId) throw new Error("No business context found");

      const response = await apiClient.get(`/businesses/${businessId}/analytics/dashboard`, {
        params: { startDate, endDate }
      });
      return response.data.data;
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <span className="ml-3 text-gray-600">Loading analytics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-red-600 bg-red-50 rounded-lg">
        <AlertCircle className="w-12 h-12 mx-auto mb-2" />
        <h3 className="text-lg font-medium">Failed to load analytics</h3>
        <p>{(error as Error).message}</p>
      </div>
    );
  }

  const { volume, duration, status, intents, agentPerformance } = analytics;

  const handleExport = async () => {
    try {
      const profile = await apiClient.get('/auth/me');
      const businessId = profile.data.business?.business_id || profile.data.user?.businesses?.[0]?.business_id;

      const response = await apiClient.get(`/businesses/${businessId}/analytics/export`, {
        params: { time_range: `${dateRange}d` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analytics_report_${dateRange}d.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  // Transform data for charts
  const volumeData = volume.map((v: any) => ({
    date: format(new Date(v.date), 'MMM dd'),
    total: parseInt(v.total_calls),
    completed: parseInt(v.completed_calls),
    missed: parseInt(v.missed_calls)
  }));

  const statusData = status.map((s: any) => ({
    name: s.call_status.replace('-', ' '),
    value: parseInt(s.count)
  }));

  const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#6366F1'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:flex-col sm:flex-row justify-between items-start sm:items-center gap-4 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Call Analytics</h1>
          <p className="text-gray-500 dark:text-gray-400">Insights into your AI receptionist performance</p>
        </div>

        <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-full md:w-auto">
          {['7', '30', '90'].map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`flex-1 md:flex-none px-4 py-2 text-sm font-medium rounded-md transition-all ${dateRange === range
                ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              Last {range} Days
            </button>
          ))}
          <button
            onClick={handleExport}
            className="ml-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-md flex items-center transition-colors"
          >
            <ArrowDownRight className="w-4 h-4 mr-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Calls"
          value={duration.summary?.total_minutes ? volume.reduce((acc: any, curr: any) => acc + parseInt(curr.total_calls), 0) : 0}
          icon={Phone}
          trend="+12%" // Placeholder
          color="blue"
        />
        <MetricCard
          title="Avg Duration"
          value={`${Math.round(duration.summary?.avg_duration || 0)}s`}
          icon={Clock}
          trend="+5%"
          color="indigo"
        />
        <MetricCard
          title="Completion Rate"
          value={`${Math.round((parseInt(duration.summary?.total_minutes || 0) > 0 ? 95 : 0))}%`} // Mock calc
          icon={CheckCircle}
          trend="+2%"
          color="green"
        />
        <MetricCard
          title="Missed Calls"
          value={volume.reduce((acc: any, curr: any) => acc + parseInt(curr.missed_calls), 0)}
          icon={XCircle}
          trend="-0%"
          color="red"
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Volume Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-6 text-gray-900 dark:text-white">Call Volume Trends</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volumeData}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#6B7280' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="total" stroke="#6366F1" fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Chart */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-6 text-gray-900 dark:text-white">Call Status</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Intents & Duration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Intents */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-6 text-gray-900 dark:text-white">Top Intents</h3>
          <div className="space-y-4">
            {intents.map((intent: any, index: number) => (
              <div key={index} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-gray-700 dark:text-gray-300 capitalize">{intent.intent?.replace(/_/g, ' ') || 'Unknown'}</span>
                  <span className="text-gray-500">{intent.count} calls</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${(parseInt(intent.count) / Math.max(...intents.map((i: any) => parseInt(i.count)))) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {intents.length === 0 && (
              <p className="text-center text-gray-500 py-10">No intent data available</p>
            )}
          </div>
        </div>

        {/* Duration Distribution */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-6 text-gray-900 dark:text-white">Duration Distribution</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={duration.distribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="duration_bucket" axisLine={false} tickLine={false} tick={{ fill: '#6B7280' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280' }} />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                />
                <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, trend, color }: any) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400',
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400',
    green: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400',
  };

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
        {trend && (
          <span className={`text-sm font-medium ${trend.startsWith('+') ? 'text-green-600' : 'text-red-600'} flex items-center`}>
            {trend.startsWith('+') ? <ArrowUpRight className="w-4 h-4 mr-1" /> : <ArrowDownRight className="w-4 h-4 mr-1" />}
            {trend}
          </span>
        )}
      </div>
      <div className="mt-4">
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</h3>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
      </div>
    </div>
  );
}
