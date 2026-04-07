/**
 * Example: Using Location Permissions in a Component
 *
 * This example shows how to request and use location permissions
 * in your React components with proper error handling.
 */

'use client'

import { useState } from 'react'
import { MapPin, Loader2, AlertTriangle } from 'lucide-react'
import {
  requestLocationPermissions,
  isNativePlatform,
  promptUserToEnablePermissions,
} from '@/lib/filePermissions'
import { useToast } from '@/components/ui/ToastProvider'

interface LocationData {
  latitude: number
  longitude: number
  accuracy: number
  timestamp: number
}

export default function LocationExample() {
  const { showToast } = useToast()
  const [location, setLocation] = useState<LocationData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGetLocation = async () => {
    setLoading(true)
    setError(null)

    try {
      // Step 1: Request permissions (only on mobile)
      if (isNativePlatform()) {
        const permissionResult = await requestLocationPermissions()

        if (!permissionResult.granted) {
          setError(permissionResult.message || 'Location permission denied')
          showToast(promptUserToEnablePermissions('location'), 'error')
          setLoading(false)
          return
        }
      }

      // Step 2: Get location using Capacitor Geolocation
      // Import dynamically to avoid loading on web if not needed
      const { Geolocation } = await import('@capacitor/geolocation')

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      })

      // Step 3: Store location data
      setLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp,
      })

      showToast('Location retrieved successfully', 'success')
    } catch (err: any) {
      console.error('Location error:', err)
      setError(err.message || 'Failed to get location')
      showToast('Could not retrieve location. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleWatchLocation = async () => {
    try {
      // Request permissions first
      if (isNativePlatform()) {
        const permissionResult = await requestLocationPermissions()
        if (!permissionResult.granted) {
          showToast('Location permission required', 'error')
          return
        }
      }

      // Watch position changes
      const { Geolocation } = await import('@capacitor/geolocation')

      const watchId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        },
        (position, err) => {
          if (err) {
            console.error('Watch position error:', err)
            return
          }

          if (position) {
            setLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: position.timestamp,
            })
          }
        }
      )

      // To stop watching:
      // await Geolocation.clearWatch({ id: watchId });
    } catch (err) {
      console.error('Watch location error:', err)
      showToast('Failed to watch location', 'error')
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-lg">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-3">
          <MapPin className="w-6 h-6 text-blue-500" />
          Location Services
        </h2>

        {/* Get Current Location Button */}
        <button
          onClick={handleGetLocation}
          disabled={loading}
          className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-2xl font-bold uppercase tracking-wider text-sm shadow-lg transition-all flex items-center justify-center gap-3 mb-4"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Getting Location...
            </>
          ) : (
            <>
              <MapPin className="w-5 h-5" />
              Get My Location
            </>
          )}
        </button>

        {/* Watch Location Button */}
        <button
          onClick={handleWatchLocation}
          className="w-full py-4 bg-slate-600 hover:bg-slate-700 text-white rounded-2xl font-bold uppercase tracking-wider text-sm shadow-lg transition-all flex items-center justify-center gap-3"
        >
          <MapPin className="w-5 h-5" />
          Start Tracking Location
        </button>

        {/* Error Display */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-2xl border border-red-200 dark:border-red-800 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-900 dark:text-red-100 text-sm">
                Location Error
              </p>
              <p className="text-red-700 dark:text-red-300 text-xs mt-1">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* Location Display */}
        {location && (
          <div className="mt-6 p-6 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-200 dark:border-emerald-800">
            <h3 className="font-black text-emerald-900 dark:text-emerald-100 text-lg mb-4">
              📍 Current Location
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                  Latitude:
                </span>
                <span className="text-emerald-900 dark:text-emerald-100 font-mono">
                  {location.latitude.toFixed(6)}°
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                  Longitude:
                </span>
                <span className="text-emerald-900 dark:text-emerald-100 font-mono">
                  {location.longitude.toFixed(6)}°
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                  Accuracy:
                </span>
                <span className="text-emerald-900 dark:text-emerald-100 font-mono">
                  ±{location.accuracy.toFixed(1)}m
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                  Timestamp:
                </span>
                <span className="text-emerald-900 dark:text-emerald-100 text-xs">
                  {new Date(location.timestamp).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Google Maps Link */}
            <a
              href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 block w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-center rounded-xl font-bold text-sm transition-all"
            >
              View on Google Maps
            </a>
          </div>
        )}

        {/* Platform Info */}
        <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Platform:{' '}
            {isNativePlatform() ? '📱 Native Mobile' : '🌐 Web Browser'}
          </p>
        </div>
      </div>

      {/* Additional Information */}
      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-6 border border-blue-200 dark:border-blue-800">
        <h3 className="font-black text-blue-900 dark:text-blue-100 text-lg mb-3">
          💡 Location Features
        </h3>
        <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
          <li>✅ Automatic permission requests on mobile</li>
          <li>✅ High-accuracy GPS positioning</li>
          <li>✅ Real-time location tracking</li>
          <li>✅ Works on iOS, Android, and Web</li>
          <li>✅ Graceful error handling</li>
          <li>✅ User-friendly permission prompts</li>
        </ul>
      </div>
    </div>
  )
}
