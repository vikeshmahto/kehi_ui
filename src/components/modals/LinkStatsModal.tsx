/**
 * Link Stats Modal Component
 * Detailed analytics for a single tracking link
 */

'use client';

import { useLinkStats } from '@/lib/hooks/useLinkTracking';
import { X, Loader2, TrendingUp, Users, MousePointer } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, BarChart, Bar } from 'recharts';

interface LinkStatsModalProps {
  trackingId: string;
  onClose: () => void;
}

const DEVICE_COLORS = {
  mobile: '#3B82F6',
  desktop: '#10B981',
  tablet: '#F59E0B',
};

export default function LinkStatsModal({ trackingId, onClose }: LinkStatsModalProps) {
  const { data: stats, isLoading, error } = useLinkStats(trackingId);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Link Analytics
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <span className="ml-3 text-gray-600 dark:text-gray-400">Loading analytics...</span>
            </div>
          ) : error || !stats ? (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <p className="text-red-800 dark:text-red-300">Failed to load analytics</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Total Clicks</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                        {stats.total_clicks}
                      </p>
                    </div>
                    <MousePointer className="w-12 h-12 text-blue-600 opacity-20" />
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Unique Visitors</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                        {stats.unique_visitors}
                      </p>
                    </div>
                    <Users className="w-12 h-12 text-green-600 opacity-20" />
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Avg per Visitor</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                        {stats.unique_visitors > 0
                          ? (stats.total_clicks / stats.unique_visitors).toFixed(1)
                          : '0'}
                      </p>
                    </div>
                    <TrendingUp className="w-12 h-12 text-purple-600 opacity-20" />
                  </div>
                </div>
              </div>

              {/* Device Breakdown */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-6">
                <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Device Distribution
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Pie Chart */}
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Mobile', value: stats.device_distribution.mobile },
                            { name: 'Desktop', value: stats.device_distribution.desktop },
                            { name: 'Tablet', value: stats.device_distribution.tablet },
                          ]}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          <Cell fill={DEVICE_COLORS.mobile} />
                          <Cell fill={DEVICE_COLORS.desktop} />
                          <Cell fill={DEVICE_COLORS.tablet} />
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Device Stats */}
                  <div className="flex flex-col justify-center space-y-3">
                    <div className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: DEVICE_COLORS.mobile }}
                        ></div>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Mobile
                        </span>
                      </div>
                      <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        {stats.device_distribution.mobile}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: DEVICE_COLORS.desktop }}
                        ></div>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Desktop
                        </span>
                      </div>
                      <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        {stats.device_distribution.desktop}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: DEVICE_COLORS.tablet }}
                        ></div>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Tablet
                        </span>
                      </div>
                      <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        {stats.device_distribution.tablet}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hourly Distribution */}
              {stats.hourly_distribution.length > 0 && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                    Clicks by Hour
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.hourly_distribution}>
                        <XAxis
                          dataKey="hour"
                          tick={{ fill: '#9CA3AF', fontSize: 12 }}
                          label={{ value: 'Hour of Day', position: 'insideBottom', offset: -5 }}
                        />
                        <YAxis tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1F2937',
                            border: 'none',
                            borderRadius: '8px',
                            color: '#F3F4F6',
                          }}
                        />
                        <Bar dataKey="clicks" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
