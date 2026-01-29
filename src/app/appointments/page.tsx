'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Calendar, Clock, MapPin, Phone, AlertCircle, Loader2 } from 'lucide-react';
import { type Appointment } from '@/lib/api';
import { appointmentService } from '@/lib/appointmentService';
import { formatAppointmentDateTime, getStatusColor, isUpcomingAppointment } from '@/lib/utils';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState('');
  const [patientId, setPatientId] = useState<string | null>(null);

  // Check if patient ID is stored
  useEffect(() => {
    const storedPatientId = localStorage.getItem('patient_id');
    const storedPhone = localStorage.getItem('patient_phone');

    if (storedPatientId && storedPhone) {
      setPatientId(storedPatientId);
      setPhoneInput(storedPhone);
      loadAppointments(storedPatientId);
    } else {
      setLoading(false);
    }
  }, []);

  const loadAppointments = async (pid: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await appointmentService.check(pid);
      setAppointments(result.appointments || []);
    } catch (err: any) {
      console.error('Load appointments error:', err);
      setError(' Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // For now, we'll need the backend to support phone-based lookup
    // TODO: Add endpoint to get patient ID by phone
    setError('Phone-based lookup not yet implemented. Please use your patient ID.');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your appointments...</p>
        </div>
      </div>
    );
  }

  if (!patientId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <Calendar className="w-16 h-16 text-blue-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              My Appointments
            </h1>
            <p className="text-gray-600">
              Enter your phone number to view your appointments
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6">
            <form onSubmit={handlePhoneSubmit}>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                placeholder="+1 (234) 567-8900"
                required
              />
              <button
                type="submit"
                className="w-full mt-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
              >
                View Appointments
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link href="/book" className="text-blue-600 font-semibold hover:underline">
                Book a new appointment →
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const upcomingAppointments = appointments.filter(apt =>
    isUpcomingAppointment(apt.scheduled_time) && apt.status !== 'cancelled'
  );

  const pastAppointments = appointments.filter(apt =>
    !isUpcomingAppointment(apt.scheduled_time) || apt.status === 'cancelled'
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4 pb-safe-bottom">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">
              My Appointments
            </h1>
            <p className="text-gray-600">
              {appointments.length} total appointment{appointments.length !== 1 ? 's' : ''}
            </p>
          </div>

          <Link
            href="/book"
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 flex items-center gap-2"
          >
            <Calendar className="w-5 h-5" />
            Book New
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 flex items-start gap-3 mb-6">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {appointments.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No Appointments Yet
            </h3>
            <p className="text-gray-600 mb-6">
              You haven't booked any appointments yet. Ready to get started?
            </p>
            <Link
              href="/book"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
            >
              <Calendar className="w-5 h-5" />
              Book Your First Appointment
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Upcoming Appointments */}
            {upcomingAppointments.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  Upcoming ({upcomingAppointments.length})
                </h2>
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment) => (
                    <AppointmentCard key={appointment.appointment_id} appointment={appointment} />
                  ))}
                </div>
              </div>
            )}

            {/* Past Appointments */}
            {pastAppointments.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  Past ({pastAppointments.length})
                </h2>
                <div className="space-y-4">
                  {pastAppointments.map((appointment) => (
                    <AppointmentCard key={appointment.appointment_id} appointment={appointment} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const { date, time, dayOfWeek } = formatAppointmentDateTime(appointment.scheduled_time);
  const isUpcoming = isUpcomingAppointment(appointment.scheduled_time);

  return (
    <Link href={`/appointments/${appointment.appointment_id}`}>
      <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all p-6 border-2 border-transparent hover:border-blue-200 cursor-pointer">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isUpcoming ? 'bg-blue-100' : 'bg-gray-100'
              }`}>
              <Calendar className={`w-6 h-6 ${isUpcoming ? 'text-blue-600' : 'text-gray-600'}`} />
            </div>

            <div>
              <h3 className="font-semibold text-lg text-gray-900 mb-1">
                {appointment.reason_for_visit}
              </h3>
              <p className="text-sm text-gray-600">
                {dayOfWeek}
              </p>
            </div>
          </div>

          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(appointment.status)}`}>
            {appointment.status}
          </span>
        </div>

        <div className="flex items-center gap-6 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {date}
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            {time}
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            {appointment.duration_minutes} min
          </div>
        </div>

        {appointment.symptoms && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-600">
              <span className="font-semibold">Notes:</span> {appointment.symptoms}
            </p>
          </div>
        )}
      </div>
    </Link>
  );
}
