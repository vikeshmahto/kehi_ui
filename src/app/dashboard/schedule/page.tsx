'use client';

import { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, Save, Loader2, CheckCircle } from 'lucide-react';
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
              if (!normalizedSchedule[day as keyof typeof schedule].breaks) {
                (normalizedSchedule[day as keyof typeof schedule] as any).breaks = [];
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
        ...daySchedule,
        breaks: daySchedule.breaks.filter((_, i) => i !== index),
      },
    });
  };

  const addHoliday = () => {
    setHolidays([...holidays, { id: Date.now().toString(), date: '', name: '' }]);
  };

  const removeHoliday = (id: string) => {
    setHolidays(holidays.filter(h => h.id !== id));
  };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-2 uppercase tracking-tight">Schedule Configuration</h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base font-medium">Configure business hours, breaks, holidays, and buffer times</p>
      </div>

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-200 dark:border-green-800/50 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
          <p className="text-green-800 dark:text-green-200 font-bold">Schedule saved successfully!</p>
        </div>
      )}

      {/* Weekly Schedule */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm">
        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-3 uppercase tracking-wider">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          Weekly Business Hours
        </h2>

        <div className="space-y-6">
          {Object.entries(schedule).map(([day, times]) => (
            <div key={day} className="border-b border-slate-100 dark:border-slate-800/50 pb-6 last:border-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-3">
                <div className="min-w-[100px]">
                  <p className="font-black text-slate-900 dark:text-white capitalize tracking-tight">{day}</p>
                </div>

                {times.closed ? (
                  <div className="flex-1">
                    <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-xs">Closed</span>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                    <input
                      type="time"
                      value={times.open}
                      onChange={(e) => setSchedule({ ...schedule, [day]: { ...times, open: e.target.value } })}
                      className="w-full sm:w-auto px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm font-bold dark:text-white"
                    />
                    <span className="text-slate-500 dark:text-slate-400 hidden sm:inline font-bold text-xs uppercase tracking-widest">to</span>
                    <input
                      type="time"
                      value={times.close}
                      onChange={(e) => setSchedule({ ...schedule, [day]: { ...times, close: e.target.value } })}
                      className="w-full sm:w-auto px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm font-bold dark:text-white"
                    />
                  </div>
                )}

                <button
                  onClick={() => setSchedule({ ...schedule, [day]: { ...times, closed: !times.closed } })}
                  className={`w-full sm:w-auto px-4 py-2 rounded-xl font-black uppercase tracking-wider text-[10px] transition-all ${times.closed
                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/50'
                    : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50'
                    }`}
                >
                  {times.closed ? 'Open' : 'Close'}
                </button>
              </div>

              {/* Breaks */}
              {!times.closed && (
                <div className="ml-0 sm:ml-[116px] space-y-3 mt-4 p-4 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Break Times</p>
                  {times.breaks?.map((brk: any, index: number) => (
                    <div key={index} className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                      <input
                        type="time"
                        value={brk.start}
                        onChange={(e) => {
                          const newBreaks = [...times.breaks];
                          newBreaks[index].start = e.target.value;
                          setSchedule({ ...schedule, [day]: { ...times, breaks: newBreaks } });
                        }}
                        className="w-full sm:w-auto px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none dark:text-white font-bold"
                      />
                      <span className="text-slate-500 dark:text-slate-400 hidden sm:inline text-xs font-bold uppercase tracking-widest">to</span>
                      <input
                        type="time"
                        value={brk.end}
                        onChange={(e) => {
                          const newBreaks = [...times.breaks];
                          newBreaks[index].end = e.target.value;
                          setSchedule({ ...schedule, [day]: { ...times, breaks: newBreaks } });
                        }}
                        className="w-full sm:w-auto px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none dark:text-white font-bold"
                      />
                      <button
                        onClick={() => removeBreak(day, index)}
                        className="w-full sm:w-auto px-3 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/30 transition-all border border-red-100 dark:border-red-800/30"
                      >
                        <Trash2 className="w-4 h-4 mx-auto sm:mx-0" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => addBreak(day)}
                    className="flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-all border border-blue-100 dark:border-blue-800/30"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Break
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Holidays */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-wider">Holidays</h2>
          <button
            onClick={addHoliday}
            className="flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-xl font-black uppercase tracking-wider text-xs hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-all border border-blue-200 dark:border-blue-800"
          >
            <Plus className="w-4 h-4" />
            Add Holiday
          </button>
        </div>

        <div className="space-y-4">
          {holidays.map((holiday) => (
            <div key={holiday.id} className="flex flex-col sm:flex-row items-center gap-4">
              <input
                type="date"
                value={holiday.date}
                onChange={(e) => setHolidays(holidays.map(h => h.id === holiday.id ? { ...h, date: e.target.value } : h))}
                className="w-full sm:w-auto px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
              />
              <input
                type="text"
                value={holiday.name}
                onChange={(e) => setHolidays(holidays.map(h => h.id === holiday.id ? { ...h, name: e.target.value } : h))}
                placeholder="Holiday name"
                className="flex-1 w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
              />
              <button
                onClick={() => removeHoliday(holiday.id)}
                className="w-full sm:w-auto px-4 py-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/30 transition-all border border-red-100 dark:border-red-800/30"
              >
                <Trash2 className="w-5 h-5 mx-auto" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Buffer Time */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm">
        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2 uppercase tracking-wider">Buffer Time Between Appointments</h2>
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-6 italic">Add buffer time between appointments for preparation and cleanup</p>
        <select
          value={bufferTime}
          onChange={(e) => setBufferTime(parseInt(e.target.value))}
          className="w-full max-w-xs px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
        >
          <option value={0}>No buffer</option>
          <option value={5}>5 minutes</option>
          <option value={10}>10 minutes</option>
          <option value={15}>15 minutes</option>
          <option value={30}>30 minutes</option>
        </select>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={loading}
          className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Save Schedule
            </>
          )}
        </button>
      </div>
    </div>
  );
}
