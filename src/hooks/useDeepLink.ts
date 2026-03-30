'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { App as CapacitorApp } from '@capacitor/app'

/**
 * Deep Link Handler Hook
 * Handles incoming deep links from email notifications (e.g., account recovery)
 *
 * Supported URLs:
 * - kehiapp://app/account-recovery/verify?token=xxx
 * - kehiapp://app/login
 * - https://yourdomain.com/account-recovery/verify?token=xxx (App Links)
 *
 * Usage: Add to root layout or main app component
 * ```tsx
 * import { useDeepLink } from '@/hooks/useDeepLink'
 *
 * export default function RootLayout() {
 *   useDeepLink()
 *   return <html>...</html>
 * }
 * ```
 */
export function useDeepLink() {
  const router = useRouter()

  useEffect(() => {
    // Check if running in Capacitor (mobile app)
    if (typeof window === 'undefined') return

    let mounted = true

    // Handle app URL open events (deep links)
    const handleAppUrlOpen = async () => {
      try {
        const listener = await CapacitorApp.addListener(
          'appUrlOpen',
          (event: any) => {
            if (!mounted) return

            const url = event.url
            console.log('[Deep Link] App opened with URL:', url)

            // Parse the URL
            let path = ''

            if (url.startsWith('kehiapp://app')) {
              // Custom scheme: kehiapp://app/account-recovery/verify?token=xxx
              path = url.replace('kehiapp://app', '')
            } else if (url.startsWith('https://')) {
              // HTTPS App Link: https://yourdomain.com/account-recovery/verify?token=xxx
              const urlObj = new URL(url)
              path = urlObj.pathname + urlObj.search
            }

            console.log('[Deep Link] Navigating to:', path)

            // Navigate to the extracted path
            if (path) {
              router.push(path)
            }
          }
        )

        return () => {
          mounted = false
          listener.remove()
        }
      } catch (error) {
        console.error('[Deep Link] Error setting up listener:', error)
      }
    }

    handleAppUrlOpen()

    // Cleanup
    return () => {
      mounted = false
    }
  }, [router])
}
