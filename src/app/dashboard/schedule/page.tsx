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
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Schedule Configuration</h1>
        <p className="text-gray-600 text-sm md:text-base">Configure business hours, breaks, holidays, and buffer times</p>
      </div>

      {success && (
        <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-green-800 font-semibold">Schedule saved successfully!</p>
        </div>
      )}

      {/* Weekly Schedule */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-blue-600" />
          Weekly Business Hours
        </h2>

        <div className="space-y-6">
          {Object.entries(schedule).map(([day, times]) => (
            <div key={day} className="border-b border-gray-100 pb-6 last:border-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-3">
                <div className="min-w-[100px]">
                  <p className="font-bold text-gray-900 capitalize">{day}</p>
                </div>

                {times.closed ? (
                  <div className="flex-1">
                    <span className="text-gray-500">Closed</span>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                    <input
                      type="time"
                      value={times.open}
                      onChange={(e) => setSchedule({ ...schedule, [day]: { ...times, open: e.target.value } })}
                      className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm"
                    />
                    <span className="text-gray-500 hidden sm:inline">to</span>
                    <input
                      type="time"
                      value={times.close}
                      onChange={(e) => setSchedule({ ...schedule, [day]: { ...times, close: e.target.value } })}
                      className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm"
                    />
                  </div>
                )}

                <button
                  onClick={() => setSchedule({ ...schedule, [day]: { ...times, closed: !times.closed } })}
                  className={`w-full sm:w-auto px-4 py-2 rounded-xl font-semibold transition-all text-sm ${times.closed
                    ? 'bg-green-100 text-green-700 hover:bg-green-200'
                    : 'bg-red-100 text-red-700 hover:bg-red-200'
                    }`}
                >
                  {times.closed ? 'Open' : 'Close'}
                </button>
              </div>

              {/* Breaks */}
              {!times.closed && (
                <div className="ml-0 sm:ml-[116px] space-y-2 mt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-2">Break Times</p>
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
                        className="w-full sm:w-auto px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                      />
                      <span className="text-sm text-gray-500 hidden sm:inline">to</span>
                      <input
                        type="time"
                        value={brk.end}
                        onChange={(e) => {
                          const newBreaks = [...times.breaks];
                          newBreaks[index].end = e.target.value;
                          setSchedule({ ...schedule, [day]: { ...times, breaks: newBreaks } });
                        }}
                        className="w-full sm:w-auto px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                      />
                      <button
                        onClick={() => removeBreak(day, index)}
                        className="w-full sm:w-auto px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all"
                      >
                        <Trash2 className="w-4 h-4 mx-auto sm:mx-0" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => addBreak(day)}
                    className="flex items-center justify-center gap-2 w-full sm:w-auto px-3 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-semibold hover:bg-blue-100 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    Add Break
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Holidays */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Holidays</h2>
          <button
            onClick={addHoliday}
            className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-xl font-semibold hover:bg-blue-200 transition-all"
          >
            <Plus className="w-5 h-5" />
            Add Holiday
          </button>
        </div>

        <div className="space-y-3">
          {holidays.map((holiday) => (
            <div key={holiday.id} className="flex items-center gap-4">
              <input
                type="date"
                value={holiday.date}
                onChange={(e) => setHolidays(holidays.map(h => h.id === holiday.id ? { ...h, date: e.target.value } : h))}
                className="px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
              <input
                type="text"
                value={holiday.name}
                onChange={(e) => setHolidays(holidays.map(h => h.id === holiday.id ? { ...h, name: e.target.value } : h))}
                placeholder="Holiday name"
                className="flex-1 px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
              <button
                onClick={() => removeHoliday(holiday.id)}
                className="px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Buffer Time */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Buffer Time Between Appointments</h2>
        <p className="text-sm text-gray-600 mb-4">Add buffer time between appointments for preparation and cleanup</p>
        <select
          value={bufferTime}
          onChange={(e) => setBufferTime(parseInt(e.target.value))}
          className="w-full max-w-xs px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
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
