/**
 * Mobile-friendly CSV Export Utility
 * Works on both web browsers and Capacitor Android/iOS apps
 */

import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

/**
 * Export CSV content with mobile compatibility
 *
 * @param csvContent - The CSV string content to export
 * @param filename - The desired filename (without extension)
 * @param showToast - Optional toast notification function
 */
export async function exportCSV(
  csvContent: string,
  filename: string,
  showToast?: (message: string, type: 'success' | 'error') => void
): Promise<void> {
  try {
    const fullFilename = filename.endsWith('.csv')
      ? filename
      : `${filename}.csv`

    // Check if running in Capacitor (mobile app)
    const isMobile = Capacitor.isNativePlatform()

    if (isMobile) {
      // Mobile: Use Filesystem + Share plugins
      console.log('[CSV Export] Running on mobile platform')

      // Write file to temporary directory
      const result = await Filesystem.writeFile({
        path: fullFilename,
        data: csvContent,
        directory: Directory.Cache, // Use cache directory for temporary files
        encoding: Encoding.UTF8,
      })

      console.log('[CSV Export] File written:', result.uri)

      // Share the file using the native share dialog
      await Share.share({
        title: 'Export CSV',
        text: `Export: ${fullFilename}`,
        url: result.uri,
        dialogTitle: 'Save or Share CSV',
      })

      showToast?.(
        'CSV exported successfully! Choose where to save it.',
        'success'
      )
    } else {
      // Web: Use traditional blob download
      console.log('[CSV Export] Running on web platform')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', fullFilename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      showToast?.('CSV downloaded successfully!', 'success')
    }
  } catch (error) {
    console.error('[CSV Export] Error:', error)
    showToast?.('Failed to export CSV. Please try again.', 'error')
    throw error
  }
}

/**
 * Export blob data (like from API response) with mobile compatibility
 *
 * @param blob - Blob data from API response
 * @param filename - The desired filename (without extension)
 * @param showToast - Optional toast notification function
 */
export async function exportBlobAsCSV(
  blob: Blob,
  filename: string,
  showToast?: (message: string, type: 'success' | 'error') => void
): Promise<void> {
  try {
    const fullFilename = filename.endsWith('.csv')
      ? filename
      : `${filename}.csv`
    const isMobile = Capacitor.isNativePlatform()

    if (isMobile) {
      // Mobile: Convert blob to base64 and use Filesystem
      console.log('[CSV Export] Converting blob for mobile')

      const reader = new FileReader()

      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onloadend = () => {
          const result = reader.result as string
          // Remove data URL prefix to get just the base64 data
          const base64 = result.split(',')[1]
          resolve(base64)
        }
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })

      // Write file to cache directory
      const result = await Filesystem.writeFile({
        path: fullFilename,
        data: base64Data,
        directory: Directory.Cache,
      })

      console.log('[CSV Export] Blob file written:', result.uri)

      // Share the file
      await Share.share({
        title: 'Export CSV',
        text: `Export: ${fullFilename}`,
        url: result.uri,
        dialogTitle: 'Save or Share CSV',
      })

      showToast?.(
        'CSV exported successfully! Choose where to save it.',
        'success'
      )
    } else {
      // Web: Use traditional blob download
      console.log('[CSV Export] Downloading blob on web')

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', fullFilename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      showToast?.('CSV downloaded successfully!', 'success')
    }
  } catch (error) {
    console.error('[CSV Export] Blob export error:', error)
    showToast?.('Failed to export CSV. Please try again.', 'error')
    throw error
  }
}

/**
 * Helper to convert array of objects to CSV string
 */
export function arrayToCSV(data: any[], headers?: string[]): string {
  if (data.length === 0) return ''

  // Generate headers from first object keys if not provided
  const csvHeaders = headers || Object.keys(data[0])

  // Create CSV rows
  const rows = data.map((row) => {
    return csvHeaders.map((header) => {
      const value = row[header]
      // Escape quotes and wrap in quotes if contains comma, quote, or newline
      const stringValue = String(value ?? '')
      if (
        stringValue.includes(',') ||
        stringValue.includes('"') ||
        stringValue.includes('\n')
      ) {
        return `"${stringValue.replace(/"/g, '""')}"`
      }
      return stringValue
    })
  })

  // Combine headers and rows
  return [csvHeaders.join(','), ...rows.map((row) => row.join(','))].join('\n')
}
