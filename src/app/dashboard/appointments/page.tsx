'use client';

import { useState, useEffect } from 'react';
import { Calendar, Grid, List, Search, Eye, Edit2, X, Loader2 } from 'lucide-react';
import { dashboardService } from '@/lib/api';

interface Appointment {
  id: string;
  patient: string;
  phone: string;
  email?: string;
  date: string;
  time: string;
  duration: number;
  reason: string;
  symptoms?: string;
  status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed';
}

export default function AppointmentsPage() {
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);

  const [canEdit, setCanEdit] = useState(false);

  // Fetch appointments on mount
  useEffect(() => {
    const loadAppointments = async () => {
      try {
        // Check permissions
        const role = localStorage.getItem('user_role');
        const userInfoStr = localStorage.getItem('user_info');

        if (role === 'owner' || role === 'agent') {
          setCanEdit(true);
        } else if (role === 'staff' && userInfoStr) {
          try {
            const user = JSON.parse(userInfoStr);
            // Check implicit permission object or explicit field
            // API returns permissions object in user object
            setCanEdit(!!user.permissions?.can_edit_appointments);
          } catch (e) {
            setCanEdit(false);
          }
        } else {
          setCanEdit(false);
        }


        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          const bizId = business.id || business._id || business.business_id;
          setBusinessId(bizId);

          if (!bizId) {
            console.error('No business ID found:', business);
            return;
          }

          const response = await dashboardService.getAppointments(bizId);

          // Handle different API response formats
          const data = Array.isArray(response) ? response : ((response as any)?.data || (response as any)?.appointments || []);

          if (Array.isArray(data)) {
            // Map API response to local format
            setAppointments(data.map((apt: any) => {
              const scheduledAt = apt.scheduled_time ? new Date(apt.scheduled_time) : null;
              return {
                id: apt.id,
                patient: apt.patient_name || 'Unknown',
                phone: apt.patient_phone || '',
                email: apt.patient_email,
                date: scheduledAt ? scheduledAt.toISOString().split('T')[0] : apt.date || '',
                time: scheduledAt ? scheduledAt.toTimeString().slice(0, 5) : apt.time || '',
                duration: apt.duration_minutes || 30,
                reason: apt.reason || apt.service_name || 'Appointment',
                symptoms: apt.symptoms,
                status: mapStatus(apt.status),
              };
            }));
          }
        }
      } catch (err) {
        console.error('Failed to load appointments:', err);
        // Fallback to dummy data
        setAppointments([
          { id: '1', patient: 'John Doe', phone: '+1 234 567 8900', date: '2026-01-22', time: '14:00', duration: 30, reason: 'Annual Checkup', status: 'Confirmed' },
          { id: '2', patient: 'Jane Smith', phone: '+1 234 567 8901', date: '2026-01-22', time: '15:30', duration: 45, reason: 'Teeth Cleaning', status: 'Pending' },
        ]);
      } finally {
        setIsLoading(false);
      }
    };
    loadAppointments();
  }, []);

  const mapStatus = (status: string): Appointment['status'] => {
    const mapping: Record<string, Appointment['status']> = {
      'scheduled': 'Pending',
      'confirmed': 'Confirmed',
      'cancelled': 'Cancelled',
      'completed': 'Completed',
    };
    return mapping[status?.toLowerCase()] || 'Pending';
  };

  const handleReschedule = async (id: string) => {
    if (!canEdit) return;
    // TODO: Open reschedule modal
    alert('Reschedule functionality - connect to API');
  };

  const handleCancel = async (id: string) => {
    if (!canEdit) return;
    if (!confirm('Are you sure you want to cancel this appointment?')) return;

    try {
      await dashboardService.cancelAppointment(id, 'Cancelled by user');
      setAppointments(appointments.map(apt =>
        apt.id === id ? { ...apt, status: 'Cancelled' } : apt
      ));
      setSelectedAppointment(null);
    } catch (err) {
      console.error('Failed to cancel:', err);
      alert('Failed to cancel appointment');
    }
  };

  const filteredAppointments = appointments.filter(apt =>
    apt.patient.toLowerCase().includes(searchQuery.toLowerCase()) ||
    apt.phone.includes(searchQuery) ||
    apt.reason.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-green-100 text-green-700';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'Cancelled':
        return 'bg-red-100 text-red-700';
      case 'Completed':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Appointments</h1>
          <p className="text-gray-600">View and manage appointments booked by your AI secretary</p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-2 bg-white rounded-xl p-1 shadow-lg">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${viewMode === 'list'
              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
              : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <List className="w-5 h-5" />
            List
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${viewMode === 'grid'
              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
              : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <Grid className="w-5 h-5" />
            Grid
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl p-4 shadow-lg">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by patient name, phone, or reason..."
            className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
          />
        </div>
      </div>

      {/* List View */}
      {viewMode === 'list' && (
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Patient</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Date & Time</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Reason</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Duration</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-900">{apt.patient}</p>
                        <p className="text-sm text-gray-500">{apt.phone}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-900">{formatDate(apt.date)}</p>
                        <p className="text-sm text-gray-500">{formatTime(apt.time)}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-900">{apt.reason}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-600">{apt.duration} min</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(apt.status)}`}>
                        {apt.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelectedAppointment(apt)}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg font-semibold hover:bg-blue-100 transition-all"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredAppointments.length === 0 && (
              <div className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No appointments found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAppointments.map((apt) => (
            <div key={apt.id} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(apt.status)}`}>
                  {apt.status}
                </span>
              </div>

              <h3 className="text-lg font-bold text-gray-900 mb-1">{apt.patient}</h3>
              <p className="text-sm text-gray-500 mb-4">{apt.phone}</p>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-700">{formatDate(apt.date)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-700">{formatTime(apt.time)} • {apt.duration} min</span>
                </div>
              </div>

              <p className="text-sm font-semibold text-gray-900 mb-1">Reason:</p>
              <p className="text-sm text-gray-600 mb-4">{apt.reason}</p>

              <button
                onClick={() => setSelectedAppointment(apt)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-xl font-semibold hover:bg-blue-100 transition-all"
              >
                <Eye className="w-4 h-4" />
                View Details
              </button>
            </div>
          ))}

          {filteredAppointments.length === 0 && (
            <div className="col-span-full text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No appointments found</p>
            </div>
          )}
        </div>
      )}

      {/* Appointment Detail Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900">Appointment Details</h3>
              <button
                onClick={() => setSelectedAppointment(null)}
                className="px-4 py-2 bg-gray-100 rounded-xl hover:bg-gray-200 transition-all flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Close
              </button>
            </div>

            <div className="space-y-6">
              {/* Patient Info */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Patient Name</p>
                  <p className="text-lg font-bold text-gray-900">{selectedAppointment.patient}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Status</p>
                  <span className={`inline-block px-4 py-2 rounded-xl text-sm font-semibold ${getStatusColor(selectedAppointment.status)}`}>
                    {selectedAppointment.status}
                  </span>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Phone Number</p>
                  <p className="text-gray-900">{selectedAppointment.phone}</p>
                </div>
                {selectedAppointment.email && (
                  <div>
                    <p className="text-sm font-semibold text-gray-600 mb-1">Email</p>
                    <p className="text-gray-900">{selectedAppointment.email}</p>
                  </div>
                )}
              </div>

              {/* Appointment Details */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Date</p>
                  <p className="text-gray-900">{formatDate(selectedAppointment.date)}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Time</p>
                  <p className="text-gray-900">{formatTime(selectedAppointment.time)}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Duration</p>
                <p className="text-gray-900">{selectedAppointment.duration} minutes</p>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Reason for Visit</p>
                <p className="text-gray-900">{selectedAppointment.reason}</p>
              </div>

              {selectedAppointment.symptoms && (
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Symptoms/Notes</p>
                  <div className="bg-gray-50 rounded-xl p-4 border-2 border-gray-200">
                    <p className="text-gray-700">{selectedAppointment.symptoms}</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              {canEdit && (
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => handleReschedule(selectedAppointment.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-100 text-blue-700 rounded-xl font-semibold hover:bg-blue-200 transition-all"
                  >
                    <Edit2 className="w-5 h-5" />
                    Reschedule
                  </button>
                  <button
                    onClick={() => handleCancel(selectedAppointment.id)}
                    className="flex-1 px-4 py-3 bg-red-100 text-red-700 rounded-xl font-semibold hover:bg-red-200 transition-all"
                  >
                    Cancel Appointment
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
