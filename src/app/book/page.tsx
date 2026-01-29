'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Clock, User, Phone, Mail, FileText, AlertCircle } from 'lucide-react';
import { appointmentService, type BookAppointmentData } from '@/lib/appointmentService';
import { formatPhoneNumber } from '@/lib/utils';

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 mb-4 shadow-lg">
            <Calendar className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Book Your Appointment
          </h1>
          <p className="text-gray-600">
            Fill out the form below and we'll confirm your appointment via SMS and email
          </p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-3xl shadow-2xl p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            {/* Name */}
            <div>
              <label htmlFor="name" className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
                <User className="w-4 h-4 text-blue-600" />
                Full Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                placeholder="John Doe"
              />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
                <Phone className="w-4 h-4 text-blue-600" />
                Phone Number *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                placeholder="+1 (234) 567-8900"
              />
              <p className="text-xs text-gray-500 mt-1">
                We'll send appointment confirmation via SMS
              </p>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
                <Mail className="w-4 h-4 text-blue-600" />
                Email (Optional)
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                placeholder="john@example.com"
              />
            </div>

            {/* Date and Time Row */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* Date */}
              <div>
                <label htmlFor="preferred_date" className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
                  <Calendar className="w-4 h-4 text-blue-600" />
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
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                />
              </div>

              {/* Time */}
              <div>
                <label htmlFor="preferred_time" className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  Preferred Time *
                </label>
                <input
                  type="time"
                  id="preferred_time"
                  name="preferred_time"
                  value={formData.preferred_time}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                />
              </div>
            </div>

            {/* Duration */}
            <div>
              <label htmlFor="duration" className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
                <Clock className="w-4 h-4 text-blue-600" />
                Appointment Duration
              </label>
              <select
                id="duration"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>1 hour</option>
              </select>
            </div>

            {/* Reason */}
            <div>
              <label htmlFor="reason" className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
                <FileText className="w-4 h-4 text-blue-600" />
                Reason for Visit *
              </label>
              <input
                type="text"
                id="reason"
                name="reason"
                value={formData.reason}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                placeholder="Annual checkup, consultation, etc."
              />
            </div>

            {/* Symptoms */}
            <div>
              <label htmlFor="symptoms" className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
                <FileText className="w-4 h-4 text-blue-600" />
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
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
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
          <p className="text-gray-600 mb-4">
            Prefer to book by phone?
          </p>
          <a
            href="tel:+12702142250"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white text-gray-900 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 border-2 border-gray-200"
          >
            <Phone className="w-5 h-5" />
            Call AI Secretary
          </a>
        </div>
      </div>
    </div>
  );
}
