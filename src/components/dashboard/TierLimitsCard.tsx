/**
 * Tier Limits Card Component
 * Displays current usage vs tier limits with progress bars
 */

'use client'

import { useTierLimits } from '@/lib/hooks/useTierLimits'
import { ArrowUpCircle, Loader2, AlertCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface UsageProgressBarProps {
  label: string
  current: number
  limit: number | null
  unit?: string
}

function UsageProgressBar({
  label,
  current,
  limit,
  unit = '',
}: UsageProgressBarProps) {
  // Calculate percentage
  const percentage = limit === null ? 0 : Math.min((current / limit) * 100, 100)
  const isUnlimited = limit === null
  const isNearLimit = percentage >= 80
  const isAtLimit = percentage >= 100

  // Determine color
  const getColor = () => {
    if (isUnlimited) return 'bg-blue-500'
    if (isAtLimit) return 'bg-red-500'
    if (isNearLimit) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </span>
        <span
          className={`text-sm font-semibold ${isAtLimit ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-400'}`}
        >
          {current} / {isUnlimited ? '∞' : limit} {unit}
        </span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
        <div
          className={`h-2.5 rounded-full transition-all duration-300 ${getColor()}`}
          style={{ width: isUnlimited ? '100%' : `${percentage}%` }}
        ></div>
      </div>
      {isAtLimit && !isUnlimited && (
        <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          Limit reached
        </p>
      )}
      {isNearLimit && !isAtLimit && !isUnlimited && (
        <p className="text-xs text-yellow-600 dark:text-yellow-400">
          Approaching limit
        </p>
      )}
    </div>
  )
}

interface TierLimitsCardProps {
  businessId: string
  compact?: boolean
}

export default function TierLimitsCard({
  businessId,
  compact = false,
}: TierLimitsCardProps) {
  const { limits, loading, error } = useTierLimits(businessId)
  const router = useRouter()

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="ml-2 text-gray-600 dark:text-gray-400">
            Loading usage...
          </span>
        </div>
      </div>
    )
  }

  if (error || !limits) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <p className="text-red-600 dark:text-red-400">
          Failed to load tier limits
        </p>
      </div>
    )
  }

  const getTierDisplay = (tier: string) => {
    const tierNames: Record<string, string> = {
      free: 'Free',
      tier1: 'Professional',
      tier2: 'Business',
      enterprise: 'Enterprise',
    }
    return tierNames[tier] || tier.toUpperCase()
  }

  const getTierBadgeColor = (tier: string) => {
    switch (tier) {
      case 'free':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'tier1':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
      case 'tier2':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300'
      case 'enterprise':
        return 'bg-gradient-to-r from-yellow-100 to-orange-100 text-orange-800 dark:from-yellow-900 dark:to-orange-900 dark:text-orange-300'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const shouldShowUpgrade = limits.tier !== 'enterprise'

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Usage & Limits
            </h3>
            <span
              className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-medium ${getTierBadgeColor(limits.tier)}`}
            >
              {getTierDisplay(limits.tier)} Plan
            </span>
          </div>
          {shouldShowUpgrade && (
            <button
              onClick={() => router.push('/dashboard/upgrade')}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 text-sm font-medium shadow-md hover:shadow-lg"
            >
              <ArrowUpCircle className="w-4 h-4" />
              Upgrade
            </button>
          )}
        </div>

        {/* Usage Metrics */}
        <div className={`space-y-${compact ? '3' : '4'}`}>
          {limits.limits.calls_per_month !== null && (
            <UsageProgressBar
              label="Calls This Month"
              current={limits.usage.calls_this_month}
              limit={limits.limits.calls_per_month}
            />
          )}

          <UsageProgressBar
            label="Campaigns"
            current={limits.usage.campaigns}
            limit={limits.limits.campaigns}
          />

          <UsageProgressBar
            label="Staff Members"
            current={limits.usage.staff_members}
            limit={limits.limits.staff_members}
          />

          {!compact && (
            <UsageProgressBar
              label="Locations"
              current={limits.usage.locations}
              limit={limits.limits.locations}
            />
          )}
        </div>

        {/* Bottom info */}
        {shouldShowUpgrade && !compact && (
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Upgrade to unlock higher limits and premium features
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
