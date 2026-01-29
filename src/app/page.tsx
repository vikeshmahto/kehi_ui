'use client';

import { Building2, Phone, Settings, Calendar, BarChart3, Users } from 'lucide-react';
import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <header className="pt-safe-top px-6 py-12 text-center bg-gradient-to-br from-blue-600 via-purple-600 to-blue-700 text-white">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm mb-6 shadow-xl">
            <Building2 className="w-10 h-10 text-white" />
          </div>

          <h1 className="text-4xl md:text-6xl font-bold mb-4">
            KEHi AI Secretary
          </h1>

          <p className="text-xl md:text-2xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Configure and manage your AI-powered virtual receptionist from your mobile device
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {/* <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all hover:scale-105"
            >
              <Building2 className="w-5 h-5" />
              Create Business Account
            </Link> */}

            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-lg hover:bg-white hover:text-blue-600 transition-all hover:scale-105"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="flex-1 px-6 py-16 bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-4">
            Business Configuration Panel
          </h2>
          <p className="text-center text-gray-600 mb-12 text-lg max-w-2xl mx-auto">
            Everything you need to configure and manage your AI voice assistant
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature 1: Business Profile */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-blue-100 mb-4">
                <Building2 className="w-7h-7 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Business Profile
              </h3>
              <p className="text-gray-600">
                Setup your business details, contact information, and branding
              </p>
            </div>

            {/* Feature 2: AI Voice Setup */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-purple-100 mb-4">
                <Phone className="w-7 h-7 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                AI Voice Configuration
              </h3>
              <p className="text-gray-600">
                Customize greetings, pronunciation, tone, and voice persona
              </p>
            </div>

            {/* Feature 3: Services Management */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-green-100 mb-4">
                <Settings className="w-7 h-7 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Services Management
              </h3>
              <p className="text-gray-600">
                Add and manage services your business offers
              </p>
            </div>

            {/* Feature 4: Schedule Configuration */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-orange-100 mb-4">
                <Calendar className="w-7 h-7 text-orange-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Availability & Hours
              </h3>
              <p className="text-gray-600">
                Configure business hours, holidays, and break times
              </p>
            </div>

            {/* Feature 5: Analytics */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-pink-100 mb-4">
                <BarChart3 className="w-7 h-7 text-pink-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Analytics & Reports
              </h3>
              <p className="text-gray-600">
                View call logs, appointment stats, and AI performance
              </p>
            </div>

            {/* Feature 6: Multi-Location */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-indigo-100 mb-4">
                <Users className="w-7 h-7 text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Multi-Location Support
              </h3>
              <p className="text-gray-600">
                Manage multiple locations with separate configurations
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-12 bg-gradient-to-r from-blue-600 to-purple-600 text-white pb-safe-bottom">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-blue-100 text-lg mb-8">
            Join businesses using KEHi AI Secretary
          </p>

          {/* <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all hover:scale-105"
          >
            <Building2 className="w-5 h-5" />
            Create Your Business Account
          </Link> */}
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-6 text-center text-gray-600 border-t border-gray-200 bg-white">
        <p className="text-sm">&copy; 2026 KEHi AI Secretary. All rights reserved.</p>
      </footer>
    </div>
  );
}
