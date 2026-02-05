/**
 * Campaign Funnel Chart Component
 * Visualizes conversion funnel from dialed to booked
 */

'use client';

import { useCampaignFunnel } from '@/lib/hooks/useAnalytics';
import { Loader2, TrendingDown, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface CampaignFunnelProps {
  businessId: string;
  campaignId?: string;
  startDate?: string;
  endDate?: string;
}

export default function CampaignFunnel({
  businessId,
  campaignId,
  startDate,
  endDate,
}: CampaignFunnelProps) {
  const { data: funnelData, isLoading, error } = useCampaignFunnel(businessId, {
    campaign_id: campaignId,
    start_date: startDate,
    end_date: endDate,
  });

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <div className="flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="ml-3 text-gray-600 dark:text-gray-400">Loading funnel data...</span>
        </div>
      </div>
    );
  }

  if (error || !funnelData) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-300">Failed to load campaign funnel data</p>
      </div>
    );
  }

  // Prepare chart data
  const chartData = [
    { stage: 'Dialed', value: funnelData.stages.dialed, color: '#3B82F6' },
    { stage: 'Connected', value: funnelData.stages.connected, color: '#10B981' },
    { stage: 'Engaged', value: funnelData.stages.engaged, color: '#F59E0B' },
    { stage: 'Qualified', value: funnelData.stages.qualified, color: '#8B5CF6' },
    { stage: 'Booked', value: funnelData.stages.booked, color: '#EF4444' },
  ];

  // Conversion rates for arrows
  const conversions = [
    { label: 'Dial → Connect', rate: funnelData.conversion_rates.dial_to_connect },
    { label: 'Connect → Engage', rate: funnelData.conversion_rates.connect_to_engage },
    { label: 'Engage → Qualify', rate: funnelData.conversion_rates.engage_to_qualify },
    { label: 'Qualify → Book', rate: funnelData.conversion_rates.qualify_to_book },
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Campaign Conversion Funnel
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Track performance from dial to booking
          </p>
        </div>
        <div className="bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 px-4 py-2 rounded-lg">
          <p className="text-xs text-gray-600 dark:text-gray-400">Overall Conversion</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {funnelData.conversion_rates.overall_booking_rate.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Funnel Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Funnel Stages */}
        <div className="space-y-4">
          {chartData.map((stage, index) => {
            const prevValue = index > 0 ? chartData[index - 1].value : stage.value;
            const dropOff = prevValue - stage.value;
            const dropOffPercent = prevValue > 0 ? ((dropOff / prevValue) * 100).toFixed(1) : '0';

            return (
              <div key={stage.stage}>
                {/* Stage Bar */}
                <div className="relative">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {stage.stage}
                    </span>
                    <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {stage.value.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-12 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden relative">
                    <div
                      className="h-full flex items-center justify-center text-white font-semibold transition-all duration-500"
                      style={{
                        width: `${(stage.value / chartData[0].value) * 100}%`,
                        backgroundColor: stage.color,
                      }}
                    >
                      {stage.value > 0 && (
                        <span className="text-sm">
                          {((stage.value / chartData[0].value) * 100).toFixed(0)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Conversion Arrow */}
                {index < chartData.length - 1 && (
                  <div className="flex items-center justify-center py-2">
                    <div className="flex items-center gap-2 px-3 py-1 bg-gray-50 dark:bg-gray-700 rounded-full">
                      {dropOff > 0 ? (
                        <TrendingDown className="w-4 h-4 text-red-500" />
                      ) : (
                        <TrendingUp className="w-4 h-4 text-green-500" />
                      )}
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        {conversions[index].rate.toFixed(1)}% converted
                      </span>
                      {dropOff > 0 && (
                        <span className="text-xs text-red-600 dark:text-red-400">
                          (-{dropOffPercent}%)
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Bar Chart */}
        <div>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData}>
              <XAxis
                dataKey="stage"
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                axisLine={{ stroke: '#E5E7EB' }}
              />
              <YAxis
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                axisLine={{ stroke: '#E5E7EB' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#F3F4F6',
                }}
                labelStyle={{ color: '#F3F4F6' }}
              />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">Dial-to-Connect</p>
          <p className="text-xl font-bold text-blue-600">
            {funnelData.conversion_rates.dial_to_connect.toFixed(1)}%
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">Connect-to-Engage</p>
          <p className="text-xl font-bold text-green-600">
            {funnelData.conversion_rates.connect_to_engage.toFixed(1)}%
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">Engage-to-Qualify</p>
          <p className="text-xl font-bold text-yellow-600">
            {funnelData.conversion_rates.engage_to_qualify.toFixed(1)}%
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">Qualify-to-Book</p>
          <p className="text-xl font-bold text-purple-600">
            {funnelData.conversion_rates.qualify_to_book.toFixed(1)}%
          </p>
        </div>
      </div>
    </div>
  );
}
