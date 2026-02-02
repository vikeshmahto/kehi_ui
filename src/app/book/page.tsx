'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Calendar, Clock, User, Phone, Mail, FileText, AlertCircle, ArrowLeft } from 'lucide-react';
import { appointmentService, type BookAppointmentData } from '@/lib/appointmentService';
import { formatPhoneNumber } from '@/lib/utils';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function BookAppointmentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<BookAppointmentData>({
    business_id: '00000000-0000-0000-0000-000000000000', // TODO: Get from selection or default
    name: '',
    phone: '',
    email: '',
    preferred_date: '',
    preferred_time: '',
    reason: '',
    symptoms: '',
    duration: 30,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Format phone number
      const formattedPhone = formatPhoneNumber(formData.phone);

      // Submit booking
      const result = await appointmentService.book({
        ...formData,
        phone: formattedPhone,
      });

      if (result.success) {
        // Redirect to success page
        router.push(`/appointments/${result.appointment_id}?new=true`);
      } else {
        setError('Failed to book appointment. Please try again.');
      }
    } catch (err: any) {
      console.error('Booking error:', err);
      setError(err.response?.data?.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Get min date (today)
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="min-h-screen py-8 px-4 relative transition-colors duration-300">
      {/* Theme Toggle */}
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Back to Dashboard */}
      <Link
        href="/dashboard"
        className="absolute top-6 left-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Dashboard
      </Link>

      {/* Decorative Background */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full animate-pulse -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full animate-pulse -z-10" />

      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-[2rem] bg-gradient-to-br from-blue-500 to-purple-600 mb-4 shadow-2xl rotate-3 hover:rotate-0 transition-transform duration-500">
            <Calendar className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-950 dark:text-white mb-2 uppercase tracking-tight">
            Book Your Appointment
          </h1>
          <p className="text-slate-600 dark:text-slate-400 font-medium">
            Fill out the form below and we'll confirm your appointment via SMS and email
          </p>
        </div>

        {/* Form */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-6 md:p-8 border border-slate-200/50 dark:border-slate-800">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-800 dark:text-red-300 text-sm">{error}</p>
              </div>
            )}

            {/* Name */}
            <div>
              <label htmlFor="name" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
                <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Full Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
                placeholder="John Doe"
              />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
                <Phone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Phone Number *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
                placeholder="+1 (234) 567-8900"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                We'll send appointment confirmation via SMS
              </p>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
                <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Email (Optional)
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
                placeholder="john@example.com"
              />
            </div>

            {/* Date and Time Row */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* Date */}
              <div>
                <label htmlFor="preferred_date" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
                  <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Preferred Date *
                </label>
                <input
                  type="date"
                  id="preferred_date"
                  name="preferred_date"
                  value={formData.preferred_date}
                  onChange={handleChange}
                  min={today}
                  required
                  className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
                />
              </div>

              {/* Time */}
              <div>
                <label htmlFor="preferred_time" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
                  <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Preferred Time *
                </label>
                <input
                  type="time"
                  id="preferred_time"
                  name="preferred_time"
                  value={formData.preferred_time}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Duration */}
            <div>
              <label htmlFor="duration" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Appointment Duration
              </label>
              <select
                id="duration"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>1 hour</option>
              </select>
            </div>

            {/* Reason */}
            <div>
              <label htmlFor="reason" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Reason for Visit *
              </label>
              <input
                type="text"
                id="reason"
                name="reason"
                value={formData.reason}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
                placeholder="Annual checkup, consultation, etc."
              />
            </div>

            {/* Symptoms */}
            <div>
              <label htmlFor="symptoms" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Symptoms or Additional Notes (Optional)
              </label>
              <textarea
                id="symptoms"
                name="symptoms"
                value={formData.symptoms}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                placeholder="Describe any symptoms or additional information..."
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-2xl font-black text-lg shadow-xl hover:shadow-2xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2 uppercase tracking-wide"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Booking...
                </>
              ) : (
                <>
                  <Calendar className="w-5 h-5" />
                  Confirm Appointment
                </>
              )}
            </button>
          </form>
        </div>

        {/* Alternative: Call AI */}
        <div className="mt-8 text-center">
          <p className="text-slate-600 dark:text-slate-400 mb-4 font-medium">
            Prefer to book by phone?
          </p>
          <a
            href="tel:+12702142250"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all hover:scale-105 border-2 border-slate-200 dark:border-slate-700"
          >
            <Phone className="w-5 h-5" />
            Call AI Secretary
          </a>
        </div>
      </div>
    </div>
  );
}
