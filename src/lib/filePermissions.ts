import { Filesystem } from '@capacitor/filesystem'
import { Capacitor } from '@capacitor/core'

/**
 * File & Location Permissions Service for Capacitor Mobile Apps
 * Handles requesting and checking permissions for file access and location on mobile devices
 */

export interface PermissionResult {
  granted: boolean
  message?: string
}

/**
 * Check if the app is running on a native platform (iOS or Android)
 */
export const isNativePlatform = (): boolean => {
  return Capacitor.isNativePlatform()
}

/**
 * Get the current platform name
 */
export const getPlatform = (): string => {
  return Capacitor.getPlatform()
}

/**
 * Request file/storage permissions for file uploads
 * This is required before accessing files on mobile devices
 */
export const requestFilePermissions = async (): Promise<PermissionResult> => {
  // On web, no permissions needed
  if (!isNativePlatform()) {
    return { granted: true }
  }

  try {
    // Check current permission status
    const permission = await Filesystem.checkPermissions()

    if (permission.publicStorage === 'granted') {
      return { granted: true }
    }

    // If not granted, request permissions
    const requestResult = await Filesystem.requestPermissions()

    if (requestResult.publicStorage === 'granted') {
      return {
        granted: true,
        message: 'File access permission granted successfully',
      }
    } else if (requestResult.publicStorage === 'denied') {
      return {
        granted: false,
        message:
          'File access permission denied. Please enable it in your device settings.',
      }
    } else {
      return {
        granted: false,
        message:
          'File access permission is required to upload CSV files. Please enable it in Settings.',
      }
    }
  } catch (error) {
    console.error('Error requesting file permissions:', error)
    return {
      granted: false,
      message:
        'Failed to request file permissions. Please check your device settings.',
    }
  }
}

/**
 * Request location permissions
 * Useful for location-based services in your app
 */
export const requestLocationPermissions =
  async (): Promise<PermissionResult> => {
    if (!isNativePlatform()) {
      return { granted: true }
    }

    try {
      // Use browser's geolocation API wrapped for Capacitor
      const permission = await navigator.permissions.query({
        name: 'geolocation' as PermissionName,
      })

      if (permission.state === 'granted') {
        return { granted: true }
      }

      // Request location by attempting to get current position
      return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          () => {
            resolve({
              granted: true,
              message: 'Location access granted successfully',
            })
          },
          (error) => {
            console.error('Location permission error:', error)
            resolve({
              granted: false,
              message:
                'Location access denied. Please enable it in your device settings.',
            })
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        )
      })
    } catch (error) {
      console.error('Error requesting location permissions:', error)
      return {
        granted: false,
        message:
          'Failed to request location permissions. Please check your device settings.',
      }
    }
  }

/**
 * Check if file permissions are already granted
 */
export const hasFilePermissions = async (): Promise<boolean> => {
  if (!isNativePlatform()) {
    return true
  }

  try {
    const permission = await Filesystem.checkPermissions()
    return permission.publicStorage === 'granted'
  } catch (error) {
    console.error('Error checking file permissions:', error)
    return false
  }
}

/**
 * Check if location permissions are already granted
 */
export const hasLocationPermissions = async (): Promise<boolean> => {
  if (!isNativePlatform()) {
    return true
  }

  try {
    const permission = await navigator.permissions.query({
      name: 'geolocation' as PermissionName,
    })
    return permission.state === 'granted'
  } catch (error) {
    console.error('Error checking location permissions:', error)
    return false
  }
}

/**
 * Open device settings (useful when user needs to manually enable permissions)
 * This function guides users to enable permissions if they were previously denied
 */
export const promptUserToEnablePermissions = (
  permissionType: 'file' | 'location' | 'all' = 'file'
): string => {
  const platform = Capacitor.getPlatform()

  if (platform === 'android') {
    if (permissionType === 'file') {
      return 'To upload files, please enable Storage permissions:\n1. Go to Settings\n2. Apps → KEHi AI Secretary\n3. Permissions → Storage\n4. Allow access'
    } else if (permissionType === 'location') {
      return 'To enable location services:\n1. Go to Settings\n2. Apps → KEHi AI Secretary\n3. Permissions → Location\n4. Allow access'
    } else {
      return 'To enable all permissions:\n1. Go to Settings\n2. Apps → KEHi AI Secretary\n3. Permissions\n4. Enable Storage and Location'
    }
  } else if (platform === 'ios') {
    if (permissionType === 'file') {
      return 'To upload files, please enable Files & Folders permissions:\n1. Go to Settings\n2. KEHi AI Secretary\n3. Enable Files & Folders access'
    } else if (permissionType === 'location') {
      return 'To enable location services:\n1. Go to Settings\n2. KEHi AI Secretary\n3. Location\n4. Select "While Using App" or "Always"'
    } else {
      return 'To enable all permissions:\n1. Go to Settings\n2. KEHi AI Secretary\n3. Enable Files & Folders and Location'
    }
  }

  return 'Please enable required permissions in your device settings.'
}

/**
 * Request all necessary app permissions at once
 * Useful for onboarding or initial setup
 */
export const requestAllPermissions = async (): Promise<{
  file: PermissionResult
  location: PermissionResult
}> => {
  const [fileResult, locationResult] = await Promise.all([
    requestFilePermissions(),
    requestLocationPermissions(),
  ])

  return {
    file: fileResult,
    location: locationResult,
  }
}
