'use client';

import { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, Save, Loader2, CheckCircle, Clock, Info, Copy, Globe } from 'lucide-react';
import { scheduleService } from '@/lib/api';

export default function SchedulePage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);

  const [schedule, setSchedule] = useState({
    monday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    tuesday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    wednesday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    thursday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    friday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    saturday: { open: '10:00', close: '14:00', closed: false, breaks: [] },
    sunday: { open: '00:00', close: '00:00', closed: true, breaks: [] },
  });

  const [holidays, setHolidays] = useState([
    { id: '1', date: '2026-12-25', name: 'Christmas Day' },
    { id: '2', date: '2026-01-01', name: 'New Year\'s Day' },
  ]);

  const [bufferTime, setBufferTime] = useState(15);

  // Fetch schedule on mount
  useEffect(() => {
    const loadSchedule = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          const bizId = business.id || business._id || business.business_id;
          setBusinessId(bizId);

          if (!bizId) {
            console.error('No business ID found:', business);
            return;
          }

          const response = await scheduleService.get(bizId);

          // Handle different API response formats
          const data = (response as any)?.data || (response as any)?.schedule || response || {};
          console.log('Schedule loaded:', data);

          const weeklyHours = data.weekly_hours || data.weeklyHours || data.business_hours || {};
          const holidaysList = data.holidays || [];
          const settings = data.settings || {};

          if (Object.keys(weeklyHours).length > 0) {
            // Normalize valid schedule data to ensure structure
            const normalizedSchedule = { ...weeklyHours };
            Object.keys(normalizedSchedule).forEach(day => {
              if (!(normalizedSchedule as any)[day].breaks) {
                (normalizedSchedule as any)[day].breaks = [];
              }
            });
            setSchedule(normalizedSchedule as any);
          }
          if (Array.isArray(holidaysList)) {
            setHolidays(holidaysList);
          }
          if (settings.buffer_time_minutes || data.buffer_time_minutes) {
            setBufferTime(settings.buffer_time_minutes || data.buffer_time_minutes);
          }
        }
      } catch (err) {
        console.error('Failed to load schedule:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadSchedule();
  }, []);

  const handleCopyToAll = () => {
    const mondayHours = schedule.monday;
    const newSchedule = { ...schedule };

    // Copy to Tue-Fri
    ['tuesday', 'wednesday', 'thursday', 'friday'].forEach(day => {
      (newSchedule as any)[day] = JSON.parse(JSON.stringify(mondayHours));
    });

    setSchedule(newSchedule);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 2000);
  };

  const handleSave = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.');
      return;
    }

    setLoading(true);
    setSuccess(false);
    setError(null);

    try {
      await scheduleService.update(businessId, {
        weekly_hours: schedule,
        holidays: holidays,
        settings: { buffer_time_minutes: bufferTime }
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Save Error:', err);
      setError(err.response?.data?.message || 'Failed to save schedule.');
    } finally {
      setLoading(false);
    }
  };

  const addBreak = (day: string) => {
    setSchedule({
      ...schedule,
      [day]: {
        ...schedule[day as keyof typeof schedule],
        breaks: [...schedule[day as keyof typeof schedule].breaks, { start: '12:00', end: '13:00' }],
      },
    });
  };

  const removeBreak = (day: string, index: number) => {
    const daySchedule = schedule[day as keyof typeof schedule];
    setSchedule({
      ...schedule,
      [day]: {
        ...schedule,
        [day]: {
          ...daySchedule,
          breaks: daySchedule.breaks.filter((_, i) => i !== index),
        },
      } as any
    });
  };

  const addHoliday = () => {
    setHolidays([...holidays, { id: Date.now().toString(), date: '', name: '' }]);
  };

  const removeHoliday = (id: string) => {
    setHolidays(holidays.filter(h => h.id !== id));
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 pb-24">
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-[2.5rem] p-8 md:p-12 text-white shadow-2xl transition-all duration-500">
        <div className="relative z-10">
          <h1 className="text-3xl md:text-5xl font-black mb-4 uppercase tracking-tighter flex items-center gap-4">
            <Clock className="w-10 h-10 md:w-14 h-14" />
            Schedule
          </h1>
          <p className="text-blue-100 text-lg md:text-xl font-medium max-w-2xl leading-relaxed">
            Manage your business availability, set breaks, and configure holidays. Your AI secretary will book appointments within these windows.
          </p>
        </div>
        {/* Background blobs */}
        <div className="absolute top-[-50%] right-[-10%] w-[60%] h-[150%] bg-white/10 blur-[100px] rounded-full rotate-12" />
        <div className="absolute bottom-[-50%] left-[-10%] w-[40%] h-[100%] bg-blue-400/20 blur-[80px] rounded-full" />
      </div>

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-200 dark:border-green-800/50 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
          <p className="text-green-800 dark:text-green-200 font-bold">Schedule saved successfully!</p>
        </div>
      )}

      {/* Weekly Schedule */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 md:p-10 border border-slate-200/50 dark:border-slate-800 shadow-xl overflow-hidden relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3 uppercase tracking-tight">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              Business Hours
            </h2>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-1">Define when you are open and accepting appointments</p>
          </div>

          <button
            onClick={handleCopyToAll}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm hover:shadow group"
          >
            <Copy className="w-4 h-4 text-blue-500 group-hover:scale-110 transition-transform" />
            Apply Monday to Weekdays
          </button>
        </div>

        <div className="space-y-6">
          {Object.entries(schedule).map(([day, times]) => (
            <div key={day} className="group relative bg-slate-50/50 dark:bg-slate-800/20 p-6 rounded-3xl border border-transparent hover:border-blue-100 dark:hover:border-blue-900/30 transition-all">
              <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                <div className="min-w-[140px]">
                  <p className="text-lg font-black text-slate-900 dark:text-white capitalize tracking-tight">{day}</p>
                  <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${times.closed ? 'text-red-500' : 'text-emerald-500'}`}>
                    {times.closed ? 'Closed' : 'Accepting Appointments'}
                  </p>
                </div>

                <div className={`flex-1 flex flex-wrap items-center gap-4 transition-all duration-300 ${times.closed ? 'opacity-30 grayscale pointer-events-none' : 'opacity-100'}`}>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="time"
                        value={times.open}
                        onChange={(e) => setSchedule({ ...schedule, [day]: { ...times, open: e.target.value } })}
                        className="pl-10 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm font-bold dark:text-white"
                      />
                    </div>
                    <span className="text-slate-400 font-black text-[10px] uppercase tracking-widest px-2">TO</span>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="time"
                        value={times.close}
                        onChange={(e) => setSchedule({ ...schedule, [day]: { ...times, close: e.target.value } })}
                        className="pl-10 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm font-bold dark:text-white"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => addBreak(day)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800/50 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all ml-auto lg:ml-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Break
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSchedule({ ...schedule, [day]: { ...times, closed: !times.closed } })}
                    className={`px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-[11px] transition-all shadow-sm ${times.closed
                      ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-emerald-200 dark:shadow-none'
                      : 'bg-white dark:bg-slate-800 text-red-500 border-2 border-red-50 dark:border-red-900/20 hover:bg-red-50 dark:hover:bg-red-900/30'
                      }`}
                  >
                    {times.closed ? 'Set as Open' : 'Mark as Closed'}
                  </button>
                </div>
              </div>

              {/* Breaks Grid */}
              {!times.closed && times.breaks?.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-200/50 dark:border-slate-700/50">
                  <div className="flex items-center gap-2 mb-4">
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Scheduled Breaks (Lunch, Meetings, etc.)</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {times.breaks.map((brk: any, index: number) => (
                      <div key={index} className="flex items-center gap-2 p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-sm group/break">
                        <div className="flex-1 flex items-center gap-2">
                          <input
                            type="time"
                            value={brk.start}
                            onChange={(e) => {
                              const newBreaks = [...times.breaks];
                              newBreaks[index].start = e.target.value;
                              setSchedule({ ...schedule, [day]: { ...times, breaks: newBreaks } });
                            }}
                            className="w-full bg-transparent text-xs font-bold dark:text-white outline-none"
                          />
                          <span className="text-[10px] text-slate-300">→</span>
                          <input
                            type="time"
                            value={brk.end}
                            onChange={(e) => {
                              const newBreaks = [...times.breaks];
                              newBreaks[index].end = e.target.value;
                              setSchedule({ ...schedule, [day]: { ...times, breaks: newBreaks } });
                            }}
                            className="w-full bg-transparent text-xs font-bold dark:text-white outline-none"
                          />
                        </div>
                        <button
                          onClick={() => removeBreak(day, index)}
                          className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Holidays */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-xl overflow-hidden relative">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Holiday Exceptions</h2>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">AI will mark these as closed</p>
            </div>
            <button
              onClick={addHoliday}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Holiday
            </button>
          </div>

          <div className="space-y-4">
            {holidays.length === 0 ? (
              <div className="py-12 text-center bg-slate-50/50 dark:bg-slate-800/20 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
                <Globe className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-400 uppercase tracking-widest">No holidays configured</p>
              </div>
            ) : (
              holidays.map((holiday) => (
                <div key={holiday.id} className="flex flex-col lg:flex-row items-center gap-4 bg-slate-50/50 dark:bg-slate-800/20 p-4 rounded-2xl border border-transparent hover:border-indigo-100 transition-all">
                  <input
                    type="date"
                    value={holiday.date}
                    onChange={(e) => setHolidays(holidays.map(h => h.id === holiday.id ? { ...h, date: e.target.value } : h))}
                    className="w-full lg:w-auto px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold dark:text-white focus:ring-4 focus:ring-indigo-500/10"
                  />
                  <input
                    type="text"
                    value={holiday.name}
                    onChange={(e) => setHolidays(holidays.map(h => h.id === holiday.id ? { ...h, name: e.target.value } : h))}
                    placeholder="Holiday name"
                    className="flex-1 w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold dark:text-white focus:ring-4 focus:ring-indigo-500/10 placeholder:text-slate-400"
                  />
                  <button
                    onClick={() => removeHoliday(holiday.id)}
                    className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/30 transition-all"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Buffer Time & Advanced */}
        <div className="space-y-6">
          <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-xl overflow-hidden relative">
            <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2 uppercase tracking-tight">Appointment Buffer</h2>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-8 uppercase tracking-widest leading-relaxed italic">
              Gap between bookings for cleanup or prep.
            </p>

            <div className="relative">
              <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-500" />
              <select
                value={bufferTime}
                onChange={(e) => setBufferTime(parseInt(e.target.value))}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-black uppercase tracking-widest text-[11px] appearance-none"
              >
                <option value={0}>No buffer</option>
                <option value={5}>5 minutes</option>
                <option value={10}>10 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
              </select>
            </div>
          </div>

          <div className="p-8 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-100 dark:border-indigo-900/30 rounded-[2.5rem] relative overflow-hidden group">
            <div className="flex flex-col gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm">
                  <Save className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <p className="font-black text-slate-900 dark:text-white uppercase tracking-tight leading-none">Ready to Save?</p>
                  <p className="text-xs font-medium text-slate-500 mt-1 italic">Applied globally to all AI calls</p>
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-200 dark:shadow-none transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </>
                ) : (
                  <>
                    Update AI Schedule
                  </>
                )}
              </button>
            </div>
            {/* Gradient flare */}
            <div className="absolute top-[-20%] right-[-20%] w-32 h-32 bg-indigo-500/20 blur-3xl group-hover:scale-150 transition-transform duration-700" />
          </div>
        </div>
      </div>
    </div>
  );
}
