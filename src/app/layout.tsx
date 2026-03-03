import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KEHi AI Secretary - Your Smart Appointment Assistant",
  description: "Book, manage, and never miss your appointments with our AI-powered secretary",
  manifest: "/manifest.json",
  icons: {
    icon: "/KEHi, Logo.png",
    apple: "/KEHi, Logo.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KEHi AI",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

import Providers from "@/components/Providers";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/KEHi%2C%20Logo%20(1).png" type="image/png" />
        <meta name="theme-color" content="#2563eb" />
      </head>
      <body suppressHydrationWarning={true} className="antialiased min-h-screen bg-background text-foreground transition-colors duration-300">
        <Providers>
          <div className="min-h-screen-safe bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
