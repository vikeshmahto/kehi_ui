'use client';

import { useState, useEffect } from 'react';
import { Calendar, Grid, List, Search, Eye, CheckCircle, X, Loader2 } from 'lucide-react';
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
  status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed' | 'No Show';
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
                id: apt.appointment_id || apt.id,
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
        // Fallback to empty array on error
        setAppointments([]);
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
      'no_show': 'No Show',
    };
    return mapping[status?.toLowerCase()] || 'Pending';
  };

  const handleConfirm = async (id: string) => {
    if (!canEdit) return;
    try {
      await dashboardService.updateAppointmentStatus(id, 'confirmed');
      setAppointments(appointments.map(apt =>
        apt.id === id ? { ...apt, status: 'Confirmed' } : apt
      ));
      setSelectedAppointment(null); // Close the modal
    } catch (err) {
      console.error('Failed to confirm:', err);
      alert('Failed to confirm appointment');
    }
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
        return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20';
      case 'Pending':
        return 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-500/20';
      case 'Cancelled':
        return 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-100 dark:border-red-500/20';
      case 'Completed':
        return 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20';
      case 'No Show':
        return 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-100 dark:border-orange-500/20';
      default:
        return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700';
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">Appointments</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium italic">Monitor and manage bookings handled by your AI receptionist</p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-2 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md rounded-2xl p-1.5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'list'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800'
              }`}
          >
            <List className="w-4 h-4" />
            List
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'grid'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800'
              }`}
          >
            <Grid className="w-4 h-4" />
            Grid
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-4 shadow-sm border border-slate-200/50 dark:border-slate-800">
        <div className="relative">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bookings by patient name, phone, or reason..."
            className="w-full pl-12 sm:pl-14 pr-4 sm:pr-6 py-3 sm:py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] sm:text-[11px] font-black uppercase tracking-normal sm:tracking-widest leading-relaxed focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* List View */}
      {viewMode === 'list' && (
        <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Patient</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Schedule</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Service</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Duration</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Status</th>
                  <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {filteredAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="px-8 py-5">
                      <div>
                        <p className="font-black text-slate-950 dark:text-white uppercase tracking-tight">{apt.patient}</p>
                        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{apt.phone}</p>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div>
                        <p className="font-bold text-slate-700 dark:text-slate-300">{formatDate(apt.date)}</p>
                        <p className="text-[10px] font-black text-blue-500 dark:text-blue-400 uppercase tracking-widest">{formatTime(apt.time)}</p>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">{apt.reason}</p>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">{apt.duration} min</p>
                    </td>
                    <td className="px-8 py-5">
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${getStatusColor(apt.status)}`}>
                        {apt.status}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button
                        onClick={() => setSelectedAppointment(apt)}
                        className="inline-flex items-center gap-2 px-6 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 transition-all hover:scale-105"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredAppointments.length === 0 && (
              <div className="text-center py-24 border-2 border-dashed border-slate-50 dark:border-slate-800/50 rounded-[2.5rem] m-8">
                <Calendar className="w-16 h-16 text-slate-100 dark:text-slate-800 mx-auto mb-6" />
                <p className="text-sm font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">No matching bookings found</p>
                <p className="text-xs font-bold text-slate-300 dark:text-slate-700 italic mt-2">Try adjusting your search criteria</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredAppointments.map((apt) => (
            <div key={apt.id} className="group relative bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl transition-all border border-slate-200/50 dark:border-slate-800 hover:border-blue-500/50 dark:hover:border-blue-500/50 overflow-hidden">
              <div className="flex items-start justify-between mb-8">
                <div className="w-14 h-14 rounded-2xl bg-blue-500/5 dark:bg-blue-500/10 flex items-center justify-center border border-blue-500/10 dark:border-blue-500/20 transition-transform group-hover:scale-110">
                  <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <span className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border ${getStatusColor(apt.status)}`}>
                  {apt.status}
                </span>
              </div>

              <div className="space-y-1 mb-6">
                <h3 className="text-xl font-black text-slate-950 dark:text-white uppercase tracking-tight">{apt.patient}</h3>
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{apt.phone}</p>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-4 text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                  <Calendar className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                  <span>{formatDate(apt.date)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300">
                  <span>{formatTime(apt.time)} • {apt.duration} min</span>
                </div>
              </div>

              <p className="text-sm font-black text-slate-900 dark:text-white mb-1 uppercase tracking-wider">Reason:</p>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-6 line-clamp-2">{apt.reason}</p>

              <button
                onClick={() => setSelectedAppointment(apt)}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-xl font-bold uppercase tracking-wider hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-all text-xs"
              >
                <Eye className="w-4 h-4" />
                View Details
              </button>
            </div>
          ))}

          {filteredAppointments.length === 0 && (
            <div className="col-span-full text-center py-12">
              <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-4" />
              <p className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">No appointments found</p>
            </div>
          )}
        </div>
      )}

      {/* Appointment Detail Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-8 max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[85vh] overflow-y-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 sm:gap-0">
              <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Appointment Details</h3>
              <button
                onClick={() => setSelectedAppointment(null)}
                className="w-auto px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wider"
              >
                <X className="w-4 h-4" />
                Close
              </button>
            </div>

            <div className="space-y-8">
              {/* Patient Info */}
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Patient Name</p>
                  <p className="text-xl font-bold text-slate-900 dark:text-white">{selectedAppointment.patient}</p>
                </div>
                <div>
                  <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Status</p>
                  <span className={`inline-block px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border ${getStatusColor(selectedAppointment.status)}`}>
                    {selectedAppointment.status}
                  </span>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Phone Number</p>
                  <p className="text-base font-bold text-slate-700 dark:text-slate-300">{selectedAppointment.phone}</p>
                </div>
                {selectedAppointment.email && (
                  <div>
                    <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Email</p>
                    <p className="text-base font-bold text-slate-700 dark:text-slate-300">{selectedAppointment.email}</p>
                  </div>
                )}
              </div>

              <div className="h-px bg-slate-100 dark:bg-slate-800" />

              {/* Appointment Details */}
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Date</p>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-500" />
                    <p className="text-base font-bold text-slate-900 dark:text-white">{formatDate(selectedAppointment.date)}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Time</p>
                  <div className="flex items-center gap-2">
                    <Grid className="w-4 h-4 text-blue-500" />
                    <p className="text-base font-bold text-slate-900 dark:text-white">{formatTime(selectedAppointment.time)}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Duration</p>
                <div className="flex items-center gap-2">
                  <Grid className="w-4 h-4 text-slate-400" />
                  <p className="text-base font-bold text-slate-900 dark:text-white">{selectedAppointment.duration} minutes</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Reason for Visit</p>
                <p className="text-base font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                  {selectedAppointment.reason}
                </p>
              </div>

              {selectedAppointment.symptoms && (
                <div>
                  <p className="text-xs font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">Symptoms/Notes</p>
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                    <p className="text-slate-700 dark:text-slate-300 italic">{selectedAppointment.symptoms}</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              {canEdit && (
                <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => handleConfirm(selectedAppointment.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 rounded-2xl font-black uppercase tracking-wider hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-all text-xs"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Confirm
                  </button>
                  <button
                    onClick={() => handleCancel(selectedAppointment.id)}
                    className="flex-1 px-6 py-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-2xl font-black uppercase tracking-wider hover:bg-red-100 dark:hover:bg-red-900/30 transition-all text-xs"
                  >
                    Cancel Booking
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
