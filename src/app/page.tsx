'use client';

import { Phone, Settings, Calendar, BarChart3, Users, ArrowRight, Building2 } from 'lucide-react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300">
      {/* Theme Toggle - Fixed Top Right */}
      <div className="fixed top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Hero Section */}
      <header className="relative pt-safe-top px-6 py-20 md:py-32 text-center overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 opacity-30 dark:opacity-20 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[60%] bg-blue-400 blur-[120px] rounded-full animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[60%] bg-purple-400 blur-[120px] rounded-full animate-pulse" />
        </div>

        <div className="max-w-4xl mx-auto relative">
          <div className="inline-flex items-center justify-center w-28 h-28 sm:w-40 sm:h-40 md:w-64 md:h-64 rounded-3xl mb-2 transition-transform duration-500 overflow-hidden mx-auto">
            <img
              src="/KEHi, Logo.png"
              alt="KEHi Logo"
              className="w-full h-full object-contain"
            />
          </div>

          <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight uppercase text-transparent bg-clip-text bg-gradient-to-r from-[#151DBC] via-[#C040D0] to-[#FF4888]">
            KEHi AI Secretary
          </h1>

          <p className="text-xl md:text-2xl text-slate-600 dark:text-slate-400 mb-10 max-w-2xl mx-auto font-medium leading-relaxed italic">
            Configure and manage your AI-powered virtual receptionist with premium automation intelligence
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-3 px-10 py-5 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-[2rem] font-black text-lg shadow-xl shadow-blue-500/20 hover:shadow-2xl hover:scale-105 transition-all group"
            >
              Initialize Business Flow
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-3 px-10 py-5 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl border-2 border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white rounded-[2rem] font-black text-lg hover:bg-white dark:hover:bg-slate-800 transition-all hover:scale-105"
            >
              Member Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="flex-1 px-6 py-24 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-black text-slate-950 dark:text-white mb-6 uppercase tracking-tight">
              Operational Command Panel
            </h2>
            <div className="h-1.5 w-24 bg-gradient-to-r from-blue-600 to-purple-600 mx-auto rounded-full mb-6" />
            <p className="text-slate-600 dark:text-slate-400 text-lg max-w-2xl mx-auto font-medium italic">
              Advanced node-based configuration for your autonomous voice intelligence
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature Cards with Glassmorphism */}
            {[
              { icon: Building2, title: 'Identity Layer', desc: 'Secure repository for business metadata, credentials, and brand aesthetics.', color: 'blue' },
              { icon: Phone, title: 'Voice Processor', desc: 'Real-time customization of linguistic patterns, tone markers, and sonic personas.', color: 'purple' },
              { icon: Settings, title: 'Logic Protocols', desc: 'Define operational workflows and deterministic service management rules.', color: 'green' },
              { icon: Calendar, title: 'Temporal Engine', desc: 'Dynamic scheduling algorithms for availability, holidays, and micro-breaks.', color: 'orange' },
              { icon: BarChart3, title: 'Telemetry Data', desc: 'Insightful real-time analytics and behavioral logging for every interaction.', color: 'pink' },
              { icon: Users, title: 'Swarm Orchestration', desc: 'Manage multi-location node clusters with unified intelligence control.', color: 'indigo' },
            ].map((f, i) => (
              <div key={i} className="group bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-10 shadow-sm border border-slate-200/50 dark:border-slate-800 hover:border-blue-500/30 transition-all relative overflow-hidden">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-[1.5rem] bg-${f.color}-500/5 dark:bg-${f.color}-500/10 mb-8 border border-${f.color}-500/10 group-hover:scale-110 transition-transform duration-500`}>
                  <f.icon className={`w-8 h-8 text-${f.color}-600 dark:text-${f.color}-500`} />
                </div>
                <h3 className="text-xl font-black text-slate-950 dark:text-white mb-4 uppercase tracking-tight">
                  {f.title}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed font-medium">
                  {f.desc}
                </p>

                {/* Decoration */}
                <div className={`absolute -right-4 -bottom-4 w-24 h-24 bg-${f.color}-500/5 rounded-full blur-2xl group-hover:bg-${f.color}-500/10 transition-colors`} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="bg-slate-950 dark:bg-white rounded-[3rem] p-12 md:p-20 text-center relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 blur-[100px] -z-10" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/20 blur-[100px] -z-10" />

            <h2 className="text-4xl md:text-6xl font-black mb-8 text-white dark:text-slate-950 uppercase tracking-tighter">
              Activate AI Node
            </h2>
            <p className="text-blue-100 dark:text-slate-500 text-xl mb-12 max-w-2xl mx-auto font-medium italic">
              Join the future of autonomous business communication
            </p>

            <Link
              href="/signup"
              className="inline-flex items-center gap-3 px-10 py-5 bg-white dark:bg-slate-950 text-slate-950 dark:text-white rounded-[2rem] font-black text-lg shadow-xl hover:scale-105 transition-all group"
            >
              Initialize Account
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-8 py-12 text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600 flex items-center justify-center gap-4">
          <span className="w-8 h-px bg-slate-200 dark:bg-slate-800" />
          &copy; 2026 KEHi AI Intelligence Systems
          <span className="w-8 h-px bg-slate-200 dark:bg-slate-800" />
        </p>
      </footer>
    </div>
  );
}
