import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.kehi.secretary',
  appName: 'KEHi AI Secretary',
  webDir: 'out', // Next.js static export directory
  server: {
    // Use HTTPS scheme for better compatibility with web features
    androidScheme: 'https',
    iosScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#2563EB',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      androidSpinnerStyle: 'large',
      iosSpinnerStyle: 'small',
      spinnerColor: '#FFFFFF',
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#2563EB',
      overlaysWebView: true,
    },
    Geolocation: {
      // Location services configuration
      iosLocationUsageDescription:
        'We need your location to provide location-based services',
      androidLocationUsageDescription:
        'We need your location to provide location-based services',
    },
    Geolocation: {
      // Location services configuration
      iosLocationUsageDescription:
        'We need your location to provide location-based services',
      androidLocationUsageDescription:
        'We need your location to provide location-based services',
    },
  },
}

export default config
